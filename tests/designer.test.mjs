import test from 'node:test'
import assert from 'node:assert/strict'
import {designs,designKey,validDesign} from '../src/designer/draft.mjs'
import {blueprint} from '../src/designer/lessons.mjs'
import {alter,generate,grade,passed,designState,storeDesign,assessDesign,previewRun} from '../src/designer/model.mjs'
import {network} from '../src/designer/layout.mjs'
import {initial,ready,saveNote} from '../src/core/state.mjs'
import {pack,readBackup,validateState} from '../src/core/backup.mjs'
import {beginRetry,practiceQueue,practical} from '../src/core/practicals.mjs'
import {notebookEntry} from '../src/review/desk.mjs'
import {appliedPrompt} from '../src/review/applied.mjs'
import {findActivities} from '../src/base/find.mjs'

const date='2026-12-19',next='2026-12-20'
// Mirror first load from a browser. Unset optional day assignments have no JSON value.
const fresh=()=>JSON.parse(JSON.stringify(ready(initial(date),date)))
const check=d=>({...d,checked:true,attempts:d.attempts+1})
const times={join:[7,9],parallel:[15,11],capacity:[14,9],cleanup:[8,7],create:[5,11]}
function restore(s){
  const copy=readBackup(pack(s)).state
  assert.deepEqual(copy,s)
  return copy
}
for(const {id,title,topic,minutes} of designs){
  const key=designKey(id)
  const {initial:starter,solution,correct,rule,recall}=blueprint(id)
  test(id+' must repair the defect, survive faults and then predict a change',()=>{
    assert.deepEqual([previewRun(starter).total,previewRun(solution).total],times[id])
    assert.equal(passed(grade(id,starter)),false)
    for(const platform of ['github','azure']){
      const edit=alter(id,{...starter,platform},{type:'yaml',text:generate({...solution,platform})})
      assert.equal(edit.ok,true)
      const imported={...edit.value,slots:solution.slots}
      assert.deepEqual(imported,{...solution,platform})
      for(const fail of [null,...solution.jobs.map(j=>j.id)]){
        const d={...imported,fail}
        assert.equal(previewRun(d).ok,true)
        assert.equal(passed(grade(id,d)),true)
      }
    }
    const before=fresh()
    assert.equal(assessDesign(before,id,correct,date),before)
    const pending=restore(storeDesign(before,id,check(starter),date))
    assert.equal(assessDesign(pending,id,correct,date),pending)
    assert.equal(pending.last.url,'#/'+key)
    const untested=storeDesign(pending,id,solution,date)
    assert.equal(assessDesign(untested,id,correct,date),untested)
    const ready=storeDesign(pending,id,check(solution),date)
    for(const bad of [undefined,null,-1,3,'0',1.4])assert.equal(assessDesign(ready,id,bad,date),ready)
    const completed=restore(assessDesign(ready,id,correct,date))
    assert.equal(completed.last,null)
    assert.equal(completed.done[key].hits,1)
    assert.equal(completed.done[key].assisted,false)
    assert.equal(completed.done[key].topic,topic)
    assert.equal(assessDesign(completed,id,(correct+1)%3,date),completed)
    assert.deepEqual(practiceQueue(completed),[])
  })
  test(id+' rejects every single missing or extra link, unsafe condition and excess resource',()=>{
    const cases=[]
    for(const job of solution.jobs){
      cases.push({type:'condition',key:job.id,always:!job.always})
      for(const other of solution.jobs)if(job!==other)cases.push({type:'edge',key:job.id,dependency:other.id})
    }
    for(const slots of [1,2,3,4])if(slots!==solution.slots)cases.push({type:'slots',slots})
    for(const c of cases){
      const result=alter(id,check(solution),c)
      if(!result.ok){
        assert.equal(c.type,'edge')
        assert.match(result.error,/cycle/i)
        continue
      }
      assert.equal(result.value.checked,false)
      assert.equal(result.value.attempts,1)
      assert.equal(passed(grade(id,result.value)),false,JSON.stringify(c))
    }
    assert.equal(alter(id,starter,{type:'add',key:'Production'}).ok,false)
    assert.equal(alter(id,solution,{type:'remove',key:starter.jobs[0].id}).ok,false)
    assert.equal(alter(id,solution,{type:'duration',minutes:1,key:starter.jobs[0].id}).ok,false)
    const reordered={...solution,jobs:solution.jobs.slice().reverse()}
    assert.equal(passed(grade(id,reordered)),id!=='capacity')
  })
  test(id+' keeps the first result and note after an independent retry',()=>{
    const s=storeDesign(fresh(),id,{...check(solution),help:2,attempts:4},date)
    const guided=restore(assessDesign(s,id,correct,date))
    assert.equal(practiceQueue(guided)[0].risk,1)
    const miss=restore(saveNote(assessDesign(s,id,(correct+1)%3,date),key,'Recall the key condition.'))
    const [item]=practiceQueue(miss)
    assert.equal(item.risk,4)
    assert.equal(item.time,minutes)
    assert.equal(item.title,title)
    assert.deepEqual(notebookEntry(key),{title,topic,url:'#/'+key})
    assert.equal(appliedPrompt(miss,item).answer,rule)
    const pending=restore(beginRetry(miss,key,next))
    assert.ok(pending.redo[key])
    assert.deepEqual(designState(pending,id),starter)
    assert.equal(pending.done[key].hits,0)
    assert.equal(appliedPrompt(pending,practiceQueue(pending)[0]).prompt,recall)
    const independent=restore(assessDesign(storeDesign(pending,id,check(solution),next),id,correct,next))
    const record=independent.done[key]
    assert.equal(record.firstAttempts,4)
    assert.equal(record.firstHits,0)
    assert.equal(record.firstAssisted,true)
    assert.equal(record.attempts,1)
    assert.equal(record.hits,1)
    assert.equal(record.assisted,false)
    assert.equal(record.first,date)
    assert.equal(record.day,next)
    assert.equal(practiceQueue(independent).length,0)
    assert.equal(independent.notes[key],'Recall the key condition.')
    assert.ok(findActivities(title,'Labs').some(x=>x.path===key))
    const locked=designState(independent,id)
    assert.ok(alter(id,locked,{type:'fail',key:locked.jobs[0].id}).ok)
    assert.ok(alter(id,locked,{type:'platform',key:'azure'}).ok)
    assert.ok(!alter(id,locked,{type:'condition',key:locked.jobs[0].id,always:true}).ok)
    assert.ok(!alter(id,locked,{type:'yaml',text:generate(starter)}).ok)
  })
}

test('Time does not establish safety. Drop a prerequisite, then inject the failure it was guarding',()=>{
  const d=blueprint('free').initial
  const wrong=alter('free',d,{type:'edge',key:'Package',dependency:'Scan'}).value
  assert.equal(previewRun(d).total,11)
  assert.equal(previewRun(wrong).total,11)
  const outcome=g=>Object.fromEntries(previewRun(g,'Scan').jobs.map(j=>[j.id,j.status]))
  assert.equal(outcome(d).Package,'skipped')
  assert.equal(outcome(wrong).Package,'succeeded')
  for(const g of [d,wrong])assert.equal(outcome(g).Summary,'succeeded')
})
test('Free design adds and removes a job with its time, fault and incident links. No credit or last pointer changes.',()=>{
  const id='free'
  let d=blueprint(id).initial
  const modify=(type,fields)=>{const change=alter(id,d,{type,...fields});assert.ok(change.ok,change.error);d=change.value}
  modify('add',{key:'Audit'})
  modify('duration',{key:'Audit',minutes:12})
  modify('edge',{key:'Audit',dependency:'Build'})
  modify('edge',{key:'Scan',dependency:'Audit'})
  modify('fail',{key:'Audit'})
  assert.equal(previewRun(d).jobs.find(j=>j.id==='Scan').status,'skipped')
  assert.equal(d.minutes.Audit,12)
  const t=storeDesign(fresh(),'join',blueprint('join').initial,date)
  const s=restore(storeDesign(t,id,d,date))
  assert.equal(practical(designKey(id)),null)
  assert.deepEqual(s.last,t.last)
  assert.equal(assessDesign(s,id,0,date),s)
  assert.deepEqual(grade(id,d),[])
  modify('remove',{key:'Audit'})
  assert.deepEqual(d,blueprint(id).initial)
  assert.equal(findActivities('Pipeline designer','Labs')[0].path,'designer/free')
})
test('Backups reject invalid designer files before they reach the editor',()=>{
  const d=blueprint('free').initial
  const invalid=[
    {...d,jobs:[]},{...d,jobs:Array(9).fill(d.jobs[0])},{...d,jobs:[{...d.jobs[0],needs:['Build']},...d.jobs.slice(1)]},
    {...d,jobs:[{...d.jobs[0],id:'constructor'},...d.jobs.slice(1)]},
    {...d,jobs:[{...d.jobs[0],id:5},...d.jobs.slice(1)]},{...d,jobs:[{...d.jobs[0],needs:['Summary']},...d.jobs.slice(1)]},
    {...d,jobs:[{...d.jobs[0],hidden:'text'},...d.jobs.slice(1)]},
    {...d,slots:0},{...d,slots:1.9},{...d,slots:9},{...d,fail:'Unknown'},
    {...d,minutes:{...d.minutes,Build:0}},{...d,minutes:{...d.minutes,Build:'3'}},
    {...d,minutes:{...d.minutes,new:3}},{...d,minutes:{}},{...d,minutes:null},
    {...d,platform:'other'},{...d,raw:'ignored'},{...d,checked:true},{...d,help:1},{...d,attempts:1},{...d,answer:0}
  ]
  for(const bad of invalid){
    assert.equal(validDesign('free',bad),false)
    assert.throws(()=>validateState({...fresh(),drafts:{'designer/free':bad}}))
  }
  for(const key of ['designer','designer/free/tail','designer/constructor','designer/invalid']) {
    assert.throws(()=>validateState({...fresh(),drafts:{[key]:d}}))
  }
})
test('Every dependency diagram fits its canvas and leaves space between adjacent keyboard targets',()=>{
  const sample=(n,needs)=>Array.from({length:n},(_,i)=>({id:'J'+i,needs:needs(i).map(x=>'J'+x),always:false}))
  const fixtures=[...designs.flatMap(({id})=>{const l=blueprint(id);return [l.initial.jobs,l.solution.jobs]}),
    blueprint('free').initial.jobs,sample(1,()=>[]),sample(8,()=>[]),sample(8,i=>i?[i-1]:[]),
    sample(8,i=>Array.from({length:i},(_,n)=>n)),sample(8,i=>i===7?[1,2,3,4,5,6]:i?[0]:[])]
  for(const jobs of fixtures)for(const w of [100,212,267,318,362,545,619,620,740,945,1100])for(const large of [false,true]){
    const rect=network(jobs,w,large)
    assert.equal(rect.edges.length,jobs.reduce((t,j)=>t+j.needs.length,0))
    assert.equal(rect.boxes.length,jobs.length)
    for(const a of rect.boxes){
      assert.ok(a.x>=5&&a.y>=5&&a.x+a.width<rect.width&&a.y+a.height<rect.height)
      for(const b of rect.boxes)if(a!==b){
        assert.ok(a.x+a.width+8<=b.x||b.x+b.width+8<=a.x||a.y+a.height+8<=b.y||b.y+b.height+8<=a.y)
        if(a.job.needs.includes(b.job.id))assert.ok(a.rank>b.rank)
      }
    }
  }
})
