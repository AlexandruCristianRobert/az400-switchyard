import test from 'node:test'
import assert from 'node:assert/strict'
import {createStore} from '../src/core/store.mjs'
import {initial,begin,editSession,saveNote,storageKey,ready} from '../src/core/state.mjs'
import {questions} from '../src/core/questions.mjs'
import {pack,readBackup} from '../src/core/backup.mjs'
const day='2026-12-19'
const now=Date.parse(day+'T14:00:00')
const data=()=>ready(initial(day),day,now)
function memory(raw=null){
  let current=raw,write=true,read=true
  return {
    getItem(key){
      assert.equal(key,storageKey)
      if(!read)throw Error('Storage disabled')
      return current
    },
    setItem(key,value){
      assert.equal(key,storageKey)
      if(!write)throw Error('Quota exceeded')
      current=value
    },
    contents:()=>current,
    write:on=>{write=on},read:on=>{read=on},
    set:value=>{current=value}
  }
}
const open=(disk,clock=()=>now)=>createStore(disk,clock)
test('The same automatic score committed by another tab permits continued saves',()=>{
  const disk=memory()
  let t=now
  const a=open(disk,()=>t),b=open(disk,()=>t)
  a.change(s=>begin(s,{form:'a'},now))
  b.change()
  t=a.get().state.active.deadline+1000
  let reads=0
  const get=disk.getItem
  disk.getItem=k=>{
    if(++reads===2)b.change()
    return get(k)
  }
  a.change()
  assert.equal(a.get().error,'')
  a.change(s=>saveNote(s,'p01','after scoring'))
  assert.equal(b.change().notes.p01,'after scoring')
  assert.equal(a.get().state.history.length,1)
  assert.equal(b.get().state.history.length,1)
})
test('A first temporary note can save when previously unavailable empty storage appears',()=>{
  const disk=memory()
  disk.read(false)
  const a=open(disk)
  a.change(s=>saveNote(s,'p01','initial draft'))
  disk.read(true)
  a.change()
  assert.equal(a.get().error,'')
  assert.equal(JSON.parse(disk.contents()).notes.p01,'initial draft')
})
test('Rejecting a duplicate session does not acknowledge the unseen paper or erase it on sync',()=>{
  const disk=memory(),a=open(disk),b=open(disk)
  const original=a.change(s=>begin(s,{form:'a'},now+10))
  const before=disk.contents()
  assert.throws(()=>b.change(s=>begin(s,{form:'b'},now+20)),/open session/)
  assert.equal(disk.contents(),before)
  assert.equal(b.change().active.id,original.active.id)
  assert.equal(a.change().active.id,original.active.id)
  assert.equal(disk.contents(),before)
})
test('A conflicting disk change during an edit leaves the newer paper intact and the draft available',()=>{
  const disk=memory(),a=open(disk),b=open(disk)
  a.change(s=>{
    b.change(v=>begin(v,{form:'a'},now+10))
    return saveNote(s,'p01','my draft')
  })
  assert.match(a.get().error,/Another tab/)
  assert.equal(a.change().notes.p01,'my draft')
  assert.equal(JSON.parse(disk.contents()).active.form,'a')
  assert.equal(readBackup(pack(a.get().state)).state.notes.p01,'my draft')
  assert.equal(b.change().active.form,'a')
})
test('Recoverable damaged data is never overwritten by a normal edit or read',()=>{
  const examples=['', 'unreadable','null','[1]',JSON.stringify({version:1}),
    JSON.stringify({...data(),records:{p01:null}}),
    JSON.stringify({...data(),active:{deadline:now-1}}),
    JSON.stringify({...data(),drafts:{'lab/join':{}}}),
    JSON.stringify({...data(),profile:{...data().profile,overrides:'no'}})]
  for(const raw of examples){
    const disk=memory(raw)
    const tab=open(disk)
    assert.equal(tab.get().recovery,raw)
    assert.match(tab.get().error,/untouched|could not be opened/)
    tab.change(s=>saveNote(s,'p01','a useful clue'))
    assert.equal(tab.get().state.notes.p01,'a useful clue')
    assert.equal(tab.get().recovery,raw)
    assert.equal(disk.contents(),raw)
    assert.throws(()=>tab.change(s=>s,{durable:true}))
    tab.change(()=>data(),{replace:true,expected:tab.get().state})
    assert.equal(tab.get().error,'')
    assert.equal(tab.get().recovery,null)
    assert.deepEqual(JSON.parse(disk.contents()),JSON.parse(JSON.stringify(data())))
  }
})
test('A stale confirmation never replaces a newer rehearsal, note or saved answer',()=>{
  const disk=memory()
  const a=open(disk),b=open(disk)
  let expected=b.get().state
  a.change(s=>begin(s,{form:'a'},now))
  const before=disk.contents()
  assert.throws(()=>b.change(()=>data(),{replace:true,expected}),/changed/i)
  assert.equal(disk.contents(),before)
  assert.ok(b.change().active)
  expected=b.get().state
  const q=questions.a01
  a.change(s=>editSession(s,s.active.id,{question:q.id,answer:q.correct},now+1000))
  b.change()
  assert.throws(()=>b.change(()=>data(),{replace:true,expected}),/changed/i)
  assert.deepEqual(JSON.parse(disk.contents()).active.rows[0].answer,q.correct)
  const openBefore=b.get().state
  a.change(s=>saveNote(s,'p01','important'))
  assert.throws(()=>b.change(()=>data(),{durable:true,expected:openBefore}),/changed/i)
  assert.equal(JSON.parse(disk.contents()).notes.p01,'important')
})
test('A failed durable restore or reset does not publish a success state',()=>{
  const disk=memory()
  const tab=open(disk)
  tab.change(s=>saveNote(s,'p01','keep me'))
  const prev=tab.get().state
  disk.write(false)
  for(const flags of [{replace:true},{durable:true}]) {
    assert.throws(()=>tab.change(()=>data(),{...flags,expected:prev}),/save|write|storage/i)
    assert.equal(tab.get().state,prev)
    assert.equal(JSON.parse(disk.contents()).notes.p01,'keep me')
  }
  disk.read(false)
  disk.write(true)
  assert.throws(()=>tab.change(()=>data(),{replace:true,expected:prev}),/read|storage/i)
  assert.equal(JSON.parse(disk.contents()).notes.p01,'keep me')
})
test('Ordinary study continues in memory on a full disk and persists when space returns',()=>{
  const disk=memory()
  const tab=open(disk)
  disk.write(false)
  tab.change(s=>saveNote(s,'p02','answer'))
  tab.change(s=>saveNote(s,'p01','same tab'))
  assert.ok(tab.get().error)
  assert.equal(tab.get().state.notes.p02,'answer')
  assert.deepEqual(JSON.parse(disk.contents()).notes,{})
  disk.write(true)
  tab.change()
  assert.equal(tab.get().error,'')
  assert.deepEqual(JSON.parse(disk.contents()).notes,{p02:'answer',p01:'same tab'})
  assert.deepEqual(open(disk).get().state.notes,tab.get().state.notes)
})
test('Recovering access to a newer disk copy preserves both the unsaved tab and disk copy',()=>{
  const disk=memory()
  const a=open(disk),b=open(disk)
  disk.write(false)
  a.change(s=>saveNote(s,'p01','unsaved'))
  disk.write(true)
  b.change(s=>saveNote(s,'p02','other tab'))
  a.change()
  assert.ok(a.get().error)
  assert.deepEqual(a.get().state.notes,{p01:'unsaved'})
  assert.deepEqual(readBackup(pack(a.get().state)).state.notes,{p01:'unsaved'})
  assert.deepEqual(JSON.parse(disk.contents()).notes,{p02:'other tab'})
})
test('A transient read failure does not issue a replacement write',()=>{
  const disk=memory(JSON.stringify({...data(),notes:{p01:'existing'}}))
  const before=disk.contents()
  disk.read(false)
  const tab=open(disk)
  assert.ok(tab.get().error)
  assert.equal(disk.contents(),before)
  disk.read(true)
  tab.change()
  assert.equal(tab.get().state.notes.p01,'existing')
  assert.equal(tab.get().error,'')
})
test('A deadline survives another tab, scores once and invalidates a prior confirmation',()=>{
  let t=now
  const disk=memory()
  const a=open(disk,()=>t),b=open(disk,()=>t)
  a.change(s=>begin(s,{form:'a'},t))
  const prior=b.change()
  t=prior.active.deadline+2000
  assert.throws(()=>b.change(()=>data(),{replace:true,expected:prior}),/changed/i)
  a.change()
  b.change()
  assert.equal(a.get().state.history.length,1)
  assert.equal(b.get().state.history.length,1)
  assert.equal(b.get().state.expired,prior.active.id)
  assert.equal(JSON.parse(disk.contents()).history[0].finished,prior.active.deadline)
})
