import assert from 'node:assert/strict'
import {test} from 'node:test'
import {byteRange} from '../scripts/ranges.mjs'
import {groupFor} from '../scripts/offline.mjs'
import {readFile} from 'node:fs/promises'

test('Optional downloads are separated from the app and spoken quiz instructions',()=>{
  for(const name of ['assets/editor.js','media/trailer.vtt','audio/3.5.json','audio/choose-1.mp3','audio/correct.mp3','images/depot.webp','mark.svg']) assert.equal(groupFor(name),'core')
  for(const name of ['audio/3.5.mp3','audio/4.3-2-prompt.mp3','media/swap.mp4']) assert.equal(groupFor(name),'media')
  for(const name of ['assets/runtime.wasm','audio/voice.onnx','audio/heart-v1.bin']) assert.equal(groupFor(name),'voice')
})
test('Recorded audio and video support start, middle, suffix, open and clamped ranges',()=>{
  const length=1024
  for(const [range,from,to] of [
    ['bytes=0-0',0,0],['bytes=0-1',0,1],['bytes=14-17',14,17],['bytes=-1',1023,1023],
    ['bytes=-1025',0,1023],['BYTES=10-',10,1023],['bytes=991-5000',991,1023],['bytes=100-100',100,100]
  ]) assert.deepEqual(byteRange(range,length),{status:206,from,to,length:to-from+1})
  for(const range of ['bytes=-0','bytes=2048-','bytes=1024-1026','bytes=30-1','bytes=9999999999999999999999999-']) assert.deepEqual(byteRange(range,length),{status:416})
  for(const range of ['','bytes=-','items=3-5','bytes=12-20,44-66','octets=0-1']) assert.equal(byteRange(range,length),null)
})
test('Mobile install metadata contains real 192 and 512 px icons and a relative start and scope',async()=>{
  const raw=await readFile(new URL('../public/site.webmanifest',import.meta.url),'utf8')
  const manifest=JSON.parse(raw)
  assert.equal(manifest.scope,'./')
  assert.equal(manifest.start_url,'./')
  assert.equal(manifest.display,'standalone')
  assert.ok(manifest.icons.some(i=>i.purpose==='maskable'))
  for(const n of [192,512]) {
    const file=manifest.icons.find(x=>x.type==='image/png'&&x.purpose==='any'&&x.sizes===n+'x'+n)
    const data=await readFile(new URL('../public/'+file.src,import.meta.url))
    assert.equal(data.readUInt32BE(16),n)
    assert.equal(data.readUInt32BE(20),n)
  }
})
