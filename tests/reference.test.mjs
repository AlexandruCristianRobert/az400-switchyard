import test from 'node:test'
import assert from 'node:assert/strict'
import {drills,library,emptyLookup,elapsedMs,elapsedLabel,lookupURL,lookupKey,lookupResult,
  nextReference,validLookup,referenceSummary,experience,learnSearch} from '../src/reference/library.mjs'
import {updateLookup} from '../src/reference/update.mjs'
import {searchLibrary} from '../src/reference/search.mjs'
import {initial,ready} from '../src/core/state.mjs'
import {practiceQueue,practical} from '../src/core/practicals.mjs'
import {topicBy} from '../src/core/questions.mjs'
import {pack,readBackup,validateState} from '../src/core/backup.mjs'
import {modeNames,plan,route} from '../src/core/route.mjs'
import {catalog} from '../src/core/catalog.mjs'
import {notebookEntry} from '../src/review/desk.mjs'
import {appliedPrompt} from '../src/review/applied.mjs'
import {findActivities} from '../src/base/find.mjs'

const date='2026-12-19'
const later='2026-12-20'
const now=Date.parse('2026-12-19T13:00:00Z')
const fresh=()=>JSON.parse(JSON.stringify(ready(initial(date),date,now)))
const saved=s=>{
  const copy=readBackup(pack(s)).state
  assert.deepEqual(copy,JSON.parse(JSON.stringify(s)))
  return copy
}
const entry=(s,x)=>s.drafts[lookupKey(x.id)]||emptyLookup()
function change(s,x,type,sec=0,info={},day=date){
  const current=entry(s,x)
  return updateLookup(s,x.id,{type,phase:current.phase,choice:current.selected,...info},day,now+sec*1000)
}
const choose=(s,x,choice=x.correct)=>change(s,x,'pick',1,{choice})

test('All twelve source notes lead to specific English Learn articles and are searchable with the page hints',()=>{
  assert.equal(drills.length,4)
  assert.ok(drills.every(d=>d.length===3))
  assert.equal(new Set(library.map(x=>x.url)).size,12)
  assert.equal(new Set(library.map(x=>x.id)).size,12)
  assert.equal(new URL(experience).hostname,'learn.microsoft.com')
  assert.deepEqual([0,1,2,3].map(i=>library.filter(x=>x.correct===i).length),[3,3,3,3])
  for(const x of library) {
    assert.ok(topicBy[x.topic])
    assert.equal(x.options.length,4)
    assert.equal(x.why.length,4)
    assert.equal(new Set(x.options).size,4)
    assert.ok(x.options[x.correct])
    for(const text of [x.title,x.scenario,x.recall,x.rule,x.heading,x.summary,x.trap,x.find,...x.options,...x.why]){
      assert.ok(typeof text==='string'&&text.trim()&&text.length<=400,x.id)
    }
    const url=new URL(x.url)
    assert.equal(url.origin,'https://learn.microsoft.com')
    assert.ok(url.pathname.startsWith('/en-us/'))
    assert.equal(new URL(learnSearch(x.query)).searchParams.get('terms'),x.query)
    for(const query of [x.page,x.query,x.find])assert.equal(searchLibrary(query)[0]?.id,x.id,query)
    const key=lookupKey(x.id)
    assert.deepEqual(notebookEntry(key),{title:x.title,topic:x.topic,url:lookupURL(x.id)})
    assert.equal(practical(key).url,lookupURL(x.id))
    assert.ok(findActivities(x.title,'Practice').some(y=>y.path===(lookupURL(x.id).slice(2))))
  }
  assert.ok(modeNames.lookup)
  assert.equal(searchLibrary(' ').length,12)
  assert.equal(searchLibrary('somethingwewouldneverexpect123').length,0)
})
test('Important everyday search terms also find the related study notes',()=>{
  for(const [text,expected] of [
    ['cron','hourly-overlap'],['isOutput','stage-verdict'],['stageDependencies','stage-verdict'],['host parameter boolean','queue-input'],
    ['approver','pending-review'],['retry rolling','retry-scope'],['swap sticky','slot-identity'],['pull request votes','review-votes'],
    ['URL ping','availability-probe'],['bin KQL','time-bucket'],['KeyVault','vault-names'],['board categories','board-state']
  ])assert.equal(searchLibrary(text)[0]?.id,expected,text)
})
test('A soft target survives a refresh, a pause and an unrelated reference. It never submits an answer.',()=>{
  const [a,b,c]=drills[0]
  const before=fresh()
  let s=change(before,a,'start')
  assert.equal(s.last.url,lookupURL(a.id))
  assert.equal(change(s,a,'check',91),s)
  assert.equal(change(s,a,'start',2),s)
  const long=elapsedMs(entry(s,a),now+111000)
  assert.equal(elapsedLabel(long),'1:51')
  assert.equal(elapsedLabel(long*100),'60+ min')
  assert.equal(elapsedMs(entry(s,a),now-30000),0)
  assert.equal(s.done[lookupKey(a.id)],undefined)
  s=change(choose(s,a),a,'hint',112)
  s=change(s,a,'pause',114)
  assert.equal(entry(s,a).elapsed,114000)
  assert.equal(change(s,a,'pick',116,{choice:3}),s)
  s=change(saved(s),a,'start',120)
  s=change(s,b,'start',125)
  assert.equal(entry(s,a).phase,'paused')
  assert.equal(entry(s,a).elapsed,119000)
  assert.equal(referenceSummary(s).resume,b)
  s=change(s,b,'hold',130)
  assert.equal(nextReference(s,a.id),c)
  assert.equal(nextReference(s,c.id),a)
  assert.equal(referenceSummary(s).held,1)
  s=change(s,a,'start',140)
  s=saved(change(s,a,'check',150))
  const k=lookupKey(a.id)
  assert.equal(s.done[k].elapsed,129000)
  assert.equal(s.done[k].used,true)
  assert.equal(s.done[k].clue,true)
  assert.equal(s.done[k].hits,1)
  assert.equal(entry(s,a).started,null)
  assert.equal(change(s,a,'check',166),s)
  assert.equal(lookupResult(s,a).label,'Correct with reference')
  assert.equal(practiceQueue(s).length,0)
  assert.equal(referenceSummary(s).found,1)
  assert.equal(referenceSummary(s).recalled,0)
})
test('Another tab cannot submit a changed answer from a stale button or change a graded decision',()=>{
  const item=library[3]
  let s=change(fresh(),item,'start')
  s=choose(s,item,0)
  const submit={type:'check',choice:0,phase:'open'}
  s=choose(s,item,1)
  assert.equal(updateLookup(s,item.id,submit,date,now),s)
  assert.equal(choose(s,item,5),s)
  assert.equal(choose(s,item,-1),s)
  s=change(s,item,'check',60)
  assert.equal(choose(s,item,2),s)
  assert.equal(change(s,item,'hint'),s)
  assert.equal(change(s,item,'pause'),s)
  assert.equal(updateLookup(s,'wrong',submit,date,now),s)
})
test('A missed reference result schedules a small practical retry with a changed recap and its original page',()=>{
  const item=library[0],key=lookupKey(item.id)
  let s=change(fresh(),item,'start')
  s=change(s,item,'reference',1)
  s=change(choose(s,item,(item.correct+2)%4),item,'check',46)
  let [retry]=practiceQueue(s)
  assert.equal(retry.key,key)
  assert.equal(retry.retry,'#/retry/'+key)
  const cue=appliedPrompt(s,retry)
  assert.equal(cue.prompt,item.recall)
  assert.equal(cue.answer,item.rule)
  assert.equal(cue.source.url,item.url)
  s=saved(ready(s,later,now+86400000))
  assert.equal(s.plans[later].retry,key)
  assert.ok(plan(s,route(s.profile,later),catalog).tasks.some(t=>t.url===retry.retry))
  s=change(s,item,'retry',86400,{},later)
  assert.equal(s.done[key].hits,0)
  assert.equal(lookupResult(s,item).active,true)
  s=change(s,item,'start',86401,{},later)
  s=change(choose(s,item),item,'check',86411,{},later)
  s=saved(s)
  const r=s.done[key]
  assert.deepEqual([r.hits,r.used,r.elapsed,r.firstHits,r.firstUsed,r.firstElapsed],[1,false,10000,0,true,46000])
  assert.equal(practiceQueue(s).length,0)
  assert.equal(referenceSummary(s).recalled,1)
})
test('All twelve drills retain separate reference and recall results without touching held-out practice questions',()=>{
  let s=fresh()
  for(const [i,x] of library.entries()){
    s=change(s,x,'start',i*100)
    if(i%2)s=change(s,x,'reference',i*100+10)
    s=saved(change(choose(s,x),x,'check',i*100+47))
    assert.equal(s.last,null)
    if(i%3===2)assert.equal(nextReference(s,x.id),null)
  }
  assert.deepEqual(referenceSummary(s),{total:12,tried:12,correct:12,used:6,found:6,recalled:6,held:0,resume:null})
  assert.deepEqual(s.records,{})
  assert.deepEqual(s.history,[])
  assert.deepEqual(s.log[date],library.map(x=>lookupKey(x.id)))
  assert.deepEqual(practiceQueue(s),[])
})
test('Restoring an invalid drill is blocked. Search text never appears in a saved response.',()=>{
  const x=library[0],s=change(fresh(),x,'start')
  const d=entry(s,x)
  for(const patch of [{phase:'other'},{started:null},{selected:8},{elapsed:-1},{elapsed:'100'}, {clue:true},
    {selected:-1},{phase:'checked',started:null},{phase:'held'},{query:'never store this'}]){
    const bad={...d,...patch}
    assert.equal(validLookup(x.id,bad),false)
    assert.throws(()=>validateState({...s,drafts:{[lookupKey(x.id)]:bad}}))
  }
  assert.equal(validLookup('unknown',d),false)
  for(const k of ['lookup','lookup/'+x.id+'/extra','lookup/constructor'])assert.throws(()=>validateState({...s,drafts:{[k]:d}}))
})
