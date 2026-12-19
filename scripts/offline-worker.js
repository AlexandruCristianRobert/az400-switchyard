// scripts/offline.mjs embeds the release manifest and range parser above this worker.
// Never intercept CloudPrep, unrelated Pages projects, analytics, or external links.
const scope=self.registration.scope
const prefix='switchyard-offline:'+scope+':'
const address=path=>new URL(path,scope).href
const bucket=name=>prefix+name+'-'+shelf.groups[name].version
const core=address('index.html')
const index=new Map()
for(const [name,group] of Object.entries(shelf.groups)) {
  for(const [path,size,hash] of group.files) index.set(address(path),{name,size,hash})
}
const downloads=new Map()

// An update installed from Settings can take control of a second window
// while it is still running older JS. Remember that window's core until it
// reloads. A worker can be stopped between two fetches, so the table also
// lives in Cache Storage. Only fingerprinted assets get this fallback.
const handoff=prefix+'tabs'
const tabKey=address('.tab-releases')
const coreName=name=>typeof name==='string'&&name.startsWith(prefix+'core-')
const alive=async()=>(await self.clients.matchAll({type:'window',includeUncontrolled:true}))
  .filter(c=>c.url.startsWith(scope)).map(c=>c.id)
const isModule=key=>/^assets\/[\w.-]+-[\w-]{8}\.(?:js|css|woff2)$/.test(key.slice(scope.length))
async function table(){
  try {
    const saved=await caches.match(tabKey,{cacheName:handoff})
    if(saved)return await saved.json()
  } catch {}
  return {}
}
async function activateRelease() {
  const keep=new Set([handoff,...Object.keys(shelf.groups).map(bucket)])
  const names=await caches.keys()
  const before=await table()
  const active=bucket('core')
  // The first update from an older worker has no record of clients. That
  // worker purged older cores on activation. Later caches can be failed
  // installs which never took control, so fall back to the earliest one.
  const previous=before.active||names.find(k=>coreName(k)&&k!==active)
  const tabs={}
  for(const id of await alive()) {
    const owner=before.tabs?.[id]||previous
    if(coreName(owner)&&owner!==active&&names.includes(owner)) {
      tabs[id]=owner
      keep.add(owner)
    }
  }
  try {
    const cache=await caches.open(handoff)
    await cache.put(tabKey,new Response(JSON.stringify({active,tabs})))
  } catch {}
  for(const key of names) if(key.startsWith(prefix)&&!keep.has(key)) await caches.delete(key)
  await self.clients.claim()
}
async function priorModule(req,key,clientId) {
  const {tabs}=await table()
  const owner=tabs?.[clientId]
  if(coreName(owner)){
    const hit=await caches.match(key,{cacheName:owner})
    if(hit)return hit
  }
  return fetch(req)
}

async function inventory(name) {
  const cache=await caches.open(bucket(name))
  const files=(await cache.keys()).map(x=>x.url)
  const stored=new Set(files)
  const group=shelf.groups[name]
  const saved=group.files.filter(([path])=>stored.has(address(path)))
  return {count:saved.length,total:group.files.length,size:group.bytes,
    bytes:saved.reduce((n,x)=>n+x[1],0),ready:saved.length===group.files.length,loading:downloads.has(name)}
}

async function readStatus() {
  const result={release:shelf.release}
  for(const group of Object.keys(shelf.groups)) result[group]=await inventory(group)
  return result
}

// A returning learner already has most static lessons and illustrations.
// Copy a file only from the active release and only if its decoded bytes
// match the incoming manifest. Never use an interrupted installation here.
async function reuseCore(source,key,size,expected) {
  try {
    const saved=await caches.match(key,{cacheName:source})
    if(saved?.status!==200||saved.redirected||saved.url!==key)return
    const bytes=await saved.clone().arrayBuffer()
    if(bytes.byteLength!==size)return
    const hash=await crypto.subtle.digest('SHA-256',bytes)
    if(btoa(String.fromCharCode(...new Uint8Array(hash)))===expected)return saved
  } catch {
    // Cache eviction and unreadable files fall back to a checked download.
  }
}

// Fetch whole files even for audio. Media players later request single byte
// ranges, which can be satisfied from these copies in airplane mode.
async function install(name,progress=()=>{},signal) {
  const cache=await caches.open(bucket(name))
  const active=name==='core'?(await table()).active:null
  const reuse=coreName(active)&&active!==bucket(name)
  const stored=new Set((await cache.keys()).map(x=>x.url))
  const queue=shelf.groups[name].files.filter(([path])=>!stored.has(address(path)))
  const total=shelf.groups[name].files.length
  let count=total-queue.length
  const load=async()=>{
    while(queue.length&&!signal?.aborted) {
      const [path,size,hash]=queue.shift()
      const key=address(path)
      const previous=reuse&&await reuseCore(active,key,size,hash)
      const res=previous||await fetch(key,{cache:'reload',signal,integrity:'sha256-'+hash})
      if(res.status!==200||res.redirected) throw Error('Incomplete file')
      await cache.put(key,res)
      progress({count:++count,total})
    }
  }
  const results=await Promise.allSettled(Array.from({length:name==='voice'?1:5},load))
  const failure=results.find(r=>r.status==='rejected')
  if(failure) throw failure.reason
  if(!signal?.aborted&&count!==total) throw Error('Incomplete download')
}

self.addEventListener('install',event=>{
  // Keep the old worker active until all its tabs close or a learner opts in.
  event.waitUntil(install('core'))
})
self.addEventListener('activate',event=>{
  event.waitUntil(activateRelease())
})

async function servePart(res,range,size) {
  const spec=byteRange(range,size)
  if(!spec) return res
  const headers=new Headers(res.headers)
  headers.delete('content-encoding')
  headers.set('accept-ranges','bytes')
  if(spec.status===416) {
    headers.set('content-range','bytes */'+size)
    headers.set('content-length','0')
    return new Response(null,{status:416,headers})
  }
  const data=await res.blob()
  headers.set('content-length',String(spec.length))
  headers.set('content-range','bytes '+spec.from+'-'+spec.to+'/'+size)
  return new Response(data.slice(spec.from,spec.to+1),{status:206,headers})
}
async function fromShelf(request,key,file) {
  let cache,hit
  try {
    cache=await caches.open(bucket(file.name))
    hit=await cache.match(key)
  } catch {}
  if(hit) {
    const range=request.headers.get('range')
    if(range&&file.name!=='voice') return servePart(hit,range,file.size)
    return hit
  }
  if(file.name==='voice'&&cache&&!request.headers.get('range')) {
    // Voice downloads are always initiated by the learner. Save them once
    // under the same name used by the optional download in Settings.
    const res=await fetch(request,{integrity:'sha256-'+file.hash})
    if(res.status===200) {
      try {await cache.put(key,res.clone())} catch {}
    }
    return res
  }
  return fetch(request)
}

self.addEventListener('fetch',event=>{
  const req=event.request
  if(req.method!=='GET'||!req.url.startsWith(scope)) return
  const url=new URL(req.url)
  url.hash=''
  if(req.mode==='navigate') url.search=''
  const key=url.href===scope?core:url.href
  const file=index.get(key)
  if(!file) {
    if(event.clientId&&req.mode!=='navigate'&&isModule(key))
      event.respondWith(priorModule(req,key,event.clientId))
    return
  }
  event.respondWith(fromShelf(req,key,file))
})

self.addEventListener('message',event=>{
  if(!event.source?.url?.startsWith(scope)) return
  const {type,name}=event.data||{}
  if(type==='UPDATE') {event.waitUntil(self.skipWaiting());return}
  const port=event.ports[0]
  if(!port) return
  event.waitUntil((async()=>{
    const send=data=>{try {port.postMessage(data)} catch {}}
    try {
      const optional=['voice','media'].includes(name)
      if(optional||name==='core'&&type==='SAVE') {
        if(type==='SAVE'&&!downloads.has(name)) {
          const controller=new AbortController()
          downloads.set(name,controller)
          try {
            await install(name,step=>send({progress:step}),controller.signal)
          } catch(e) {
            if(!controller.signal.aborted) throw e
          } finally {
            downloads.delete(name)
          }
        }
        if(type==='CANCEL') downloads.get(name)?.abort()
        if(optional&&type==='REMOVE'&&!downloads.has(name)) await caches.delete(bucket(name))
      }
      send({state:await readStatus()})
    } catch (e) {
      send({error:e?.name==='QuotaExceededError'?'There is not enough browser storage. Free some space and try again.':
        'Download interrupted. Check your connection or storage and retry to finish saving the files.'})
    } finally {port.close()}
  })())
})
