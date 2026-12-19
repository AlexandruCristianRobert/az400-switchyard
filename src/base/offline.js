import {useSyncExternalStore} from 'react'

const listeners=new Set()
const supported='serviceWorker' in navigator&&window.isSecureContext
const scope=new URL('./',document.baseURI).href
let registration,installPrompt,reloading=false
let view={online:navigator.onLine,status:supported&&import.meta.env.PROD?'preparing':'unavailable',update:false,info:null,
  installing:false,busy:'',progress:null,error:'',installable:false}
const send=patch=>{
  view={...view,...patch}
  for(const listener of listeners) listener()
}
function subscribe(fn) {listeners.add(fn);return ()=>listeners.delete(fn)}
export const useOffline=()=>useSyncExternalStore(subscribe,()=>view)
const enabled=worker=>worker?.scriptURL===scope+'sw.js'
function ask(type,name,onProgress) {
  return new Promise((resolve,reject)=>{
    const worker=registration?.active
    if(!enabled(worker)) return reject(Error('Offline study is not ready yet.'))
    const channel=new MessageChannel()
    let timeout
    const end=()=>{clearTimeout(timeout);channel.port1.close()}
    function count() {
      clearTimeout(timeout)
      timeout=setTimeout(()=>{end();reject(Error('The download is taking a long time. Check progress again.'))},type==='SAVE'?600000:20000)
    }
    count()
    channel.port1.onmessage=({data})=>{
      if(data.progress) {count();onProgress?.(data.progress);return}
      end()
      if(data.error) reject(Error(data.error))
      else resolve(data.state)
    }
    worker.postMessage({type,name},[channel.port2])
  })
}

export async function inspectOffline() {
  if(!enabled(registration?.active)) return
  try {
    const info=await ask('STATUS')
    send({info,status:info.core.ready?'ready':'partial',update:!!registration.waiting})
  } catch {send({status:'unavailable'})}
}

export async function changePack(type,name) {
  if(type==='CANCEL') {
    try {await ask(type,name)}catch {}
    return
  }
  if(view.busy) return
  send({busy:name,progress:null,error:''})
  try {
    const info=await ask(type,name,progress=>send({progress}))
    send({info,status:info.core.ready?'ready':'partial'})
  } catch(e) {
    send({error:e.message})
    await inspectOffline()
  } finally {send({busy:'',progress:null})}
}

function watch(worker) {
  if(!worker||!enabled(worker)) return
  const change=()=>{
    if(worker.state==='installed'&&registration?.active) send({update:true})
    if(worker.state==='activated') inspectOffline()
    if(worker.state==='redundant'&&!registration?.active) send({status:'unavailable'})
  }
  worker.addEventListener('statechange',change)
  change()
}
export async function prepareOffline() {
  if(view.status==='unavailable') return
  try {
    registration=await navigator.serviceWorker.register('./sw.js',{scope:'./',updateViaCache:'none'})
    if(registration.scope!==scope) return send({status:'unavailable'})
    watch(registration.installing)
    registration.addEventListener('updatefound',()=>watch(registration.installing))
    if(registration.waiting) send({update:true})
    if(registration.active) await inspectOffline()
    navigator.serviceWorker.addEventListener('controllerchange',()=>{
      if(reloading) location.reload()
      else inspectOffline()
    })
    setTimeout(()=>{if(view.status==='preparing')inspectOffline()},15000)
  } catch {send({status:'unavailable'})}
}
export function updateApp() {
  if(registration?.waiting) {
    reloading=true
    registration.waiting.postMessage({type:'UPDATE'})
  } else location.reload()
}
export async function installApp() {
  if(!installPrompt) return
  const prompt=installPrompt
  installPrompt=null
  send({installable:false})
  try {await prompt.prompt()}catch {}
}
function online() {
  send({online:navigator.onLine})
  if(navigator.onLine&&registration) {
    registration.update().catch(()=>{})
    inspectOffline()
  }
}
window.addEventListener('online',online)
window.addEventListener('offline',online)
window.addEventListener('beforeinstallprompt',event=>{
  event.preventDefault()
  installPrompt=event
  send({installable:true})
})
window.addEventListener('appinstalled',()=>{installPrompt=null;send({installable:false})})
