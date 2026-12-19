import {test} from 'node:test'
import assert from 'node:assert/strict'
import {ready,mark,initial,begin,finish,editSession,saveNote,toggleSaved,setDraft,defer,reviewRows} from '../src/core/state.mjs'
import {questions,extra,forms} from '../src/core/questions.mjs'
import {route,plan,assign} from '../src/core/route.mjs'
import {catalog} from '../src/core/catalog.mjs'
import {choices,newProfile,plus,localDay} from '../src/core/dates.mjs'

const date='2026-12-19'
const now=Date.parse(date+'T09:00:00')
const fresh=()=>ready(initial(date),date,now)
test('First day opens with an original placement set and two pipeline topics',()=>{
  const s=fresh(),r=route(s.profile,date)
  const p=plan(s,r,catalog)
  assert.equal(r.left,12)
  assert.equal(r.days.length,12)
  assert.deepEqual(r.today.topics,['3.4','3.2'])
  assert.deepEqual(r.days.slice(-4).map(d=>d.id),['a','repair','b','final'])
  assert.equal(p.next.key,'test/placement')
  assert.ok(p.tasks.some(t=>t.key==='incident/3.4'))
  assert.ok(p.tasks.some(t=>t.key==='lab/join'))
  assert.equal(p.groups[0].items[0],p.next)
  assert.equal(p.groups.flatMap(g=>g.items).length,p.tasks.length)
  assert.equal(p.total,p.tasks.reduce((n,t)=>n+t.time,0)+p.breaks)
})
test('Calendar covers compressed and extended dates with budget limits, including rest',()=>{
  const s=fresh()
  for(let n=1;n<=40;n++) {
    s.profile.goal=plus(date,n)
    for(const priority of ['pipelines','balanced']) {
      s.profile.priority=priority
      const r=route(s.profile,date)
      assert.equal(r.days.length,n)
      assert.equal(r.days.at(-1).date,plus(date,n-1))
      assert.equal(new Set(r.days.flatMap(d=>d.topics)).size,19)
      for(const d of r.days.slice(0,Math.min(n,12))) {
        for(const minutes of choices) {
          s.profile.minutes=minutes
          const p=plan(s,r,catalog,d)
          assert.ok(p.total<=minutes,d.date+' '+minutes+' budget '+p.total)
          assert.equal(new Set(p.tasks.map(t=>t.key)).size,p.tasks.length)
          assert.ok(p.next,d.id+' '+minutes+' empty')
          if(d.id==='final') assert.ok(p.total<=45)
          if(['a','b'].includes(d.id)&&minutes>=90) assert.equal(p.next.kind,'paper')
        }
      }
    }
  }
})
test('Target, past date and no date remain usable',()=>{
  const p=newProfile(date)
  assert.equal(route(p,p.goal).today.id,'exam')
  assert.equal(route(p,plus(p.goal,1)).today.id,'past')
  const later=route({...p,goal:''},plus(date,39))
  assert.equal(later.today.date,plus(date,39))
  assert.equal(later.days.length,12)
  assert.equal(later.today.index,3)
})
test('Completing practice twice cannot generate duplicate records from stale actions',()=>{
  let s=begin(fresh(),{form:'placement'},now)
  const id=s.active.id
  assert.deepEqual(s.active.rows.map(row=>row.id),forms.placement)
  assert.throws(()=>begin(s,{limit:5},now))
  assert.strictEqual(finish(s,id,now),s)
  for(const [i,row] of s.active.rows.entries()){
    s=editSession(s,id,{jump:i},now)
    const update={question:row.id,check:true,answer:questions[row.id].correct,confidence:2}
    s=editSession(s,id,update,now)
    s=editSession(s,id,update,now)
    assert.equal(s.records[row.id].tries,1)
  }
  s=finish(s,id,now)
  assert.equal(s.done['test/placement'].hits,10)
  assert.equal(s.history[0].hits,10)
  assert.equal(s.active,null)
  assert.strictEqual(finish(s,id,now),s)
  assert.equal(plan(s,route(s.profile,date),catalog).next.key,'incident/3.4')
})
test('Question edits and flags survive serialization. Saving one answer cannot leak into a new question',()=>{
  const ids=extra.slice(0,3).map(x=>x.id)
  let s=begin(fresh(),{ordered:ids},now)
  const id=s.active.id
  s=editSession(s,id,{question:ids[0],toggle:true,answer:[1],confidence:2},now)
  s=editSession(s,id,{jump:2},now)
  assert.equal(s.active.index,0)
  s=editSession(s,id,{question:ids[0],check:true},now)
  s=editSession(s,id,{jump:1},now)
  s=editSession(s,id,{question:ids[0],answer:[3]},now)
  assert.deepEqual(s.active.rows[1].answer,[])
  const next=ready(JSON.parse(JSON.stringify(s)),date,now)
  assert.equal(next.active.rows[0].flag,true)
  assert.equal(next.active.rows[0].confidence,2)
  assert.deepEqual(next.active.rows[0].answer,[1])
})
test('Plan pins one missed investigation and keeps due decisions after progress changes',()=>{
  let s=fresh()
  const day=plus(date,2)
  const q=extra[0]
  s.records[q.id]={day:date,due:date,right:false}
  s=ready(s,day,now)
  const r=route(s.profile,day)
  assert.deepEqual(assign(s,r).due,[q.id])
  assert.equal(s.plans[day].carry,'3.4')
  s=mark(s,'incident/3.4',{},day)
  assert.equal(s.plans[day].carry,'3.4')
  assert.equal(assign(s,r).carry,'3.2')
  const p=plan(s,r,catalog)
  const def=defer(s,p.next.key,day)
  assert.notEqual(plan(def,r,catalog).next.key,p.next.key)
  assert.equal(plan(defer(def,p.next.key,day),r,catalog).next.key,p.next.key)
})
test('A timed rehearsal never discloses answers before submission and expires at its original deadline',()=>{
  // The compact fixture substitutes one practice decision for the mock rows.
  const id='sample',deadline=now+80000
  const q=extra[0]
  const s={...fresh(),active:{id,form:'a',deadline,key:'paper/a',index:0,rows:[
    {id:q.id,order:[1,0,2,3],answer:[],flag:false},
    {id:extra[1].id,answer:[],flag:true}
  ]}}
  const during=editSession(s,id,{question:q.id,answer:q.correct,confidence:2,check:true},now)
  assert.equal(during.active.rows[0].right,undefined)
  assert.deepEqual(during.records,{})
  const done=ready(during,date,deadline+5000)
  assert.equal(done.expired,id)
  assert.equal(done.history[0].finished,deadline)
  assert.equal(done.history[0].hits,1)
  assert.equal(reviewRows(done.history[0]).length,1)
  assert.equal(done.active,null)
  assert.equal(done.done['paper/a'].count,2)
  assert.equal(editSession(during,id,{question:q.id,answer:[]},deadline).history[0].hits,1)
  assert.equal(finish(s,id,now).done['paper/a'],undefined)
})
test('Draft completion, notes and saved questions are explicit',()=>{
  const q=extra[0].id
  let s=setDraft(fresh(),'lab/join','x',{url:'#/lab/join'})
  assert.equal(s.last.key,'lab/join')
  s=toggleSaved(saveNote(s,q,'  Key detail. '),q)
  assert.equal(s.notes[q],'Key detail.')
  assert.deepEqual(s.saved,[q])
  s=mark(s,'lab/join',{},date)
  assert.equal(s.last,null)
  assert.equal(s.drafts['lab/join'],'x')
  assert.deepEqual(toggleSaved(saveNote(s,q,''),q).saved,[])
})
