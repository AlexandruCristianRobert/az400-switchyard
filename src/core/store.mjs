import {initial,ready,storageKey} from './state.mjs'
import {localDay} from './dates.mjs'
import {validateState} from './backup.mjs'

const keep=s=>s
const changed='Your progress changed. Check the latest results and reopen the confirmation before trying again.'
const unreadable='The existing progress file could not be opened. It has been left untouched. You can save the original file in Settings. New work in this tab is temporary.'
const conflict='Another tab changed progress while this tab had unsaved work. Download a backup in Settings before reloading. Saving is paused to protect both copies.'
const unavailable='Storage is unavailable. Progress may be lost when this tab closes.'
const full='Could not save your work on this device. Download a backup in Settings before closing.'

// Read the latest disk revision before a functional edit. Routine study can
// continue in memory. Confirmed imports and resets require a successful write
// and the same revision that the learner saw when the dialog was opened.
export function createStore(storage, now=Date.now) {
  const listeners=new Set()
  let snapshot,revision=null,recovery=null,dirty=false
  const get=()=>snapshot
  const subscribe=fn=>{listeners.add(fn);return ()=>listeners.delete(fn)}
  function show(state,error,day) {
    snapshot={state,error,day,recovery}
    for(const fn of listeners)fn()
  }
  function change(fn=keep,{replace=false,durable=false,expected}={}) {
    const time=now(),day=localDay(time)
    const transaction=replace||durable
    let s=snapshot?.state,raw,error=''
    try {raw=storage.getItem(storageKey)}
    catch {
      if(transaction)throw Error('Could not read local storage. Progress has not changed.')
      error=unavailable
    }
    const external=!error&&raw!==revision
    if(transaction&&snapshot&&(external||(expected&&expected!==s)))throw Error(changed)
    if(external&&dirty)error=conflict
    let damaged=recovery
    const loading=!error&&(external||!s)
    if(loading) {
      try {
        const data=raw===null?initial(day):validateState(JSON.parse(raw))
        const loaded=ready({...initial(day),...data},day,time)
        s=loaded
        damaged=null
      }catch{damaged=raw}
    }
    s??=initial(day)
    if(damaged!==null&&!replace) {
      if(transaction)throw Error('Save the unreadable file first. Restore a Switchyard backup or clear local progress before importing another file.')
      error=unreadable
    }
    const current=ready(s,day,time)
    if(transaction&&expected&&current!==expected)throw Error(changed)
    const next=ready(fn(current),day,time)
    // A rejected edit must not acknowledge a version the UI never received.
    if(loading) {
      revision=raw
      recovery=damaged
    }
    if(!error) {
      const encoded=JSON.stringify(next)
      if(transaction)validateState(JSON.parse(encoded))
      if(transaction||encoded!==raw) {
        try {
          const latest=storage.getItem(storageKey)
          if(!transaction&&latest===encoded)raw=latest
          else if(latest!==raw)error=conflict
        } catch {
          if(transaction)throw Error('Could not read local storage. Progress has not changed.')
          error=unavailable
        }
        if(error&&transaction)throw Error(changed)
      }
      if(error) dirty=true
      else try {
        if(encoded!==raw)storage.setItem(storageKey,encoded)
        revision=encoded
        recovery=null
        dirty=false
      } catch {
        if(transaction)throw Error('Could not save the change in this browser. Your previous progress is still in place.')
        dirty=true
        error=full
      }
    } else if(fn!==keep&&next!==s)dirty=true
    if(next!==snapshot?.state||snapshot?.error!==error||snapshot?.day!==day||snapshot?.recovery!==recovery)
      show(next,error,day)
    return next
  }
  change()
  return {change,get,subscribe}
}
export const storage={
  getItem:key=>window.localStorage.getItem(key),
  setItem:(key,value)=>window.localStorage.setItem(key,value)
}
