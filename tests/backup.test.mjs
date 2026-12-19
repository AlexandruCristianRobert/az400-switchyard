import test from 'node:test'
import assert from 'node:assert/strict'
import {initial,ready,begin,finish,editSession,saveNote,toggleSaved,setDraft,mark} from '../src/core/state.mjs'
import {extra,questions,forms,topics} from '../src/core/questions.mjs'
import {pack,readBackup,previewImport,previousFormat,format,validateState} from '../src/core/backup.mjs'
import {catalog} from '../src/core/catalog.mjs'
import {updateStory} from '../src/learn/investigation.mjs'
import {updateLab} from '../src/labs/exercise.mjs'
import {updateTrace} from '../src/labs/paired.mjs'
import {updateCanary} from '../src/labs/canary.mjs'
import {builds,comparisons,updatePuzzle} from '../src/labs/fragment.mjs'
import {updatePeer,peer} from '../src/review/proposals.mjs'
import {shorts,updateBrief} from '../src/learn/objectives.mjs'
import {openTiming} from '../src/timing/model.mjs'
const day='2026-12-19'
const t=new Date(day+'T11:00:00').getTime()
const base=()=>ready(initial(day),day,t)
const persist=s=>readBackup(pack(s,t)).state
test('Backups round-trip answers, random order, matching blanks and active timed deadlines',()=>{
  let s=base()
  for(const kind of ['single','multiple','match','sequence']){
    const q=extra.find(x=>x.kind===kind)
    s=begin(s,{ordered:[q.id],title:'New questions'},t+s.history.length)
    const id=s.active.id
    const answer=kind==='match'?q.correct.map((x,i)=>i?null:x):q.correct
    s=editSession(s,id,{question:q.id,confidence:2,toggle:true,answer},t+5)
    s=persist(s)
    assert.deepEqual(s.active.rows[0].answer,answer)
    s=editSession(s,id,{question:q.id,answer:q.correct,check:true},t+8)
    s=finish(persist(s),id,t+500)
    s=persist(s)
    assert.equal(s.history[0].hits,1)
  }
  s=begin(s,{form:'a'},t+9000)
  const d=persist(s)
  assert.equal(d.active.deadline,t+9000+80*60000)
  const late=ready(d,day,d.active.deadline+3)
  assert.ok(persist(late).history[0].automatic)
  assert.equal(late.active,null)
})
test('Every exercise draft type can be packed without executable data or links',()=>{
  let s=base()
  const x=catalog.stories['3.4']
  s=updateStory(s,x,{type:'open'},day)
  s=persist(s)
  for(const step of x.steps) {
    for(const action of [{type:'read',id:step.evidence},{type:'cite'},{type:'pick',index:step.correct},{type:'check'},{type:'next'}]){
      s=persist(updateStory(s,x,action,day))
    }
  }
  for(const action of [{type:'explanation',text:'My rule.'},{type:'reveal'},{type:'rubric',index:0},{type:'transfer'},{type:'pick',index:2},{type:'finish'}])
    s=persist(updateStory(s,x,action,day))
  assert.equal(s.done['incident/3.4'].hits,3)
  const lab=catalog.labs.join
  s=updateLab(s,lab,{type:'edit',text:lab.solution})
  s=updateLab(s,lab,{type:'run'})
  s=updateTrace(s,{type:'experiment'})
  s=updateCanary(s,{type:'reason',value:'short'})
  s=updatePuzzle(s,builds[0],{type:'toggle',index:1})
  s=updatePuzzle(s,comparisons[0],{type:'pick',index:1,group:0})
  s=updatePeer(s,peer[0],{type:'note',value:'One note'})
  s=updateBrief(s,shorts[0],{type:'begin'})
  s=setDraft(s,'guide/3.4',{index:1})
  s=setDraft(s,'spark/'+day+'/flow',{variant:0,answers:[0]})
  s=setDraft(s,'timing',openTiming())
  s=setDraft(s,'recall/3.4/'+day,{order:[0,1,2,3,4],index:0,rights:0,text:'An idea'})
  s=saveNote(s,'incident/3.4','Preserve both checks.')
  assert.deepEqual(persist(s).drafts,JSON.parse(JSON.stringify(s.drafts)))
})
test('CloudPrep transfer is additive, opt-in and does not award new exercises',()=>{
  const [a,b]=extra
  const record={right:true,level:2,tries:4,hits:3,day,due:'2026-12-21',firstRight:true,retained:1}
  const text=JSON.stringify({format:previousFormat,records:{[a.id]:record,[b.id]:record},learned:['3.4'],saved:[a.id,b.id],
    oral:{'3.4-0':t,'3.4-1':-1},workshops:['some'],fieldwork:['3.4'],challenges:['1'],checks:{},cases:{}})
  const backup=readBackup(text,{today:day})
  const s=toggleSaved(base(),a.id)
  s.records[b.id]={...record,first:true,uncertain:false,hits:4}
  const {state:merged,total}=previewImport(s,backup,day)
  assert.equal(total,5)
  assert.equal(merged.done['guide/3.4'].imported,true)
  assert.equal(merged.done['incident/3.4'],undefined)
  assert.equal(merged.records[b.id].hits,4)
  assert.equal(merged.records[a.id].confidence,null)
  assert.equal(merged.oral['3.4-0'].right,true)
  assert.deepEqual(merged.saved,[a.id,b.id])
  assert.deepEqual(s.saved,[a.id])
  assert.equal(s.records[a.id],undefined)
  assert.equal(previewImport(persist(merged),backup,day).total,0)
  const raw={...JSON.parse(text),format:undefined}
  assert.throws(()=>readBackup(JSON.stringify(raw)))
  assert.equal(readBackup(JSON.stringify(raw),{browser:true,today:day}).kind,'previous')
})
test('Refuse unsafe file contents, invalid timers, unknown records and malformed drafts',()=>{
  const bad=[
    s=>{s.profile.goal='2026-02-31'},
    s=>{s.profile.minutes=-1},
    s=>{s.profile.rate=[]},
    s=>{s.notes.timing={}},
    s=>{s.saved=['unknown']},
    s=>{s.plans[day].due=['unknown']},
    s=>{s.last={key:'guide/3.4',url:'https://example.invalid/',title:'Fake'}},
    s=>{s.last={key:'guide/3.4',url:'javascript:void(0)',title:'Fake'}},
    s=>{s.records['unexpected']={}},
    s=>{s.drafts['incident/3.4']={phase:'unknown'}},
    s=>{s.drafts['recall/3.4/'+day]={index:99,order:[]}},
    s=>{s.drafts['guide/3.4']={index:99}},
    s=>{s.active.rows[0].id='xx'},
    s=>{s.active.rows[1].order[0]=s.active.rows[1].order[1]},
    s=>{s.active.rows[2].checked=true},
    s=>{s.active.deadline+=60000},
    s=>{s.pins=['3.4-500']},
    s=>{s.drafts.constructor=new Object()}
  ]
  for(const edit of bad){
    const s=begin(base(),{form:'a'},t)
    edit(s)
    assert.throws(()=>readBackup(JSON.stringify({format,state:s})),String(edit))
  }
  assert.throws(()=>readBackup('malformed'))
  assert.throws(()=>readBackup('{"format":"cloudprep.az400.progress.v1","records":{"__proto__":{}}}'))
  assert.throws(()=>readBackup(' '.repeat(5*1024*1024+1)))
})
