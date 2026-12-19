import {InferenceSession, Tensor, env} from 'onnxruntime-web/wasm'
import runtime from 'onnxruntime-web/ort-wasm-simd-threaded.wasm?url'

// GitHub Pages does not require cross-origin isolation for a single WASM thread.
env.wasm.numThreads = 1

let model, current
const modelFile = 'kokoro-v1.0.int8.onnx'
const modelSize = 92361271
const recent = new Map()

async function request(url) {
  const response = await fetch(url)
  if (!response.ok) throw new Error('Narration file unavailable ('+response.status+')')
  return response
}

async function weights(url) {
  // The app-scoped service worker handles storage for all voice files. It
  // also serves the optional download in Settings, avoiding a second copy.
  self.postMessage({status:'Opening the voice file…'})
  const response = await request(url)
  let bytes
  if(response.body) {
    const stream=response.body.getReader()
    const buffer=new Uint8Array(modelSize)
    let loaded=0,previous=-1
    while(true) {
      const {done,value}=await stream.read()
      if(done) break
      buffer.set(value,loaded)
      loaded+=value.byteLength
      const step=Math.floor(loaded*10/modelSize)
      if(step!==previous) {
        previous=step
        self.postMessage({status:'Loading voice · '+(step*10)+'%'})
      }
    }
    if(loaded!==modelSize) throw new Error('Incomplete voice download')
    bytes=buffer.buffer
  } else bytes=await response.arrayBuffer()
  if(bytes.byteLength!==modelSize) throw new Error('Incomplete voice download')
  return bytes
}

async function setup(base) {
  const [bytes, style, wasm] = await Promise.all([
    weights(base+modelFile),
    request(base+'heart-v1.bin').then(res=>res.arrayBuffer()),
    request(runtime).then(res=>res.arrayBuffer())
  ])
  self.postMessage({status:'Starting the voice on this device…'})
  env.wasm.wasmBinary = wasm
  const session = await InferenceSession.create(new Uint8Array(bytes), {executionProviders:['wasm']})
  return {session,voice:new Float32Array(style)}
}

// A small PCM Wave segment works with native playbackRate and pitch preservation.
function wave(samples) {
  let start=0, end=samples.length, peak=0
  while(start<end && Math.abs(samples[start])<.003) start++
  while(end>start && Math.abs(samples[end-1])<.003) end--
  start=Math.max(0,start-1440)
  end=Math.min(samples.length,end+2400)
  for(let i=start;i<end;i++) peak=Math.max(peak,Math.abs(samples[i]))
  if(!Number.isFinite(peak)||peak<.01) throw new Error('Silent audio')
  const size=2*(end-start)
  const view=new DataView(new ArrayBuffer(44+size))
  function label(at,text) { for(const c of text) view.setUint8(at++,c.charCodeAt(0)) }
  label(0,'RIFF')
  view.setUint32(4,size+36,true)
  label(8,'WAVEfmt ')
  view.setUint32(16,16,true)
  view.setUint16(20,1,true)
  view.setUint16(22,1,true)
  view.setUint32(24,24000,true)
  view.setUint32(28,48000,true)
  view.setUint16(32,2,true)
  view.setUint16(34,16,true)
  label(36,'data')
  view.setUint32(40,size,true)
  for(let i=start;i<end;i++) view.setInt16(44+2*(i-start),samples[i]*30000/peak,true)
  return new Blob([view.buffer],{type:'audio/wav'})
}

async function synthesize({session,voice}, encoded) {
  if(recent.has(encoded)) return recent.get(encoded)
  const tokens=Array.from(atob(encoded),c=>c.charCodeAt(0))
  const offset=tokens.length*256
  const {audio}=await session.run({
    tokens:new Tensor('int64',BigInt64Array.from([0,...tokens,0],BigInt),[1,tokens.length+2]),
    style:new Tensor('float32',voice.slice(offset,offset+256),[1,256]),
    speed:new Tensor('float32',Float32Array.of(.94),[1])
  })
  const clip=wave(audio.data)
  // Keep the last few questions in memory, including their shuffled options.
  if(recent.size>=40) recent.delete(recent.keys().next().value)
  recent.set(encoded,clip)
  return clip
}

async function read(job) {
  const {base,id,theme,order,explain,selected=[]}=job
  model ??= setup(base).catch(error=>{model=null;throw error})
  const [speaker,bank]=await Promise.all([model,request(base+theme+'.json').then(r=>r.json())])
  if(job!==current) return
  self.postMessage({ready:true,job:job.key})
  const question=bank[id]
  const parts=[...(explain?question.e:question.q)]
  for(const [i,n] of order.entries()) {
    const sounds=explain?(selected.includes(n)&&question.why?.[n]):question.o[n]
    if(sounds) parts.push({clip:'option-'+String.fromCharCode(65+i)},...sounds)
  }
  for(const [index,part] of parts.entries()) {
    if(job!==current) return
    if(!part.clip) self.postMessage({status:'Preparing part '+(index+1)+' of '+parts.length+'…',job:job.key})
    const source=part.clip ? part.clip : await synthesize(speaker,part)
    if(job!==current) return
    self.postMessage({source,index:index+1,total:parts.length,job:job.key})
    // Let cancellation and new questions interrupt long read-aloud sessions.
    await new Promise(resolve=>setTimeout(resolve,0))
  }
  if(job===current) self.postMessage({done:true,job:job.key})
}

self.onmessage=({data})=>{
  current=data
  if(data) read(data).catch(error=>{
    if(current===data) self.postMessage({error:error.message,job:data.key})
  })
}
