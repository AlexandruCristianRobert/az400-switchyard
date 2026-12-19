import test from 'node:test'
import assert from 'node:assert/strict'
import {parse} from 'yaml'
import {missions,stages,simulate,validRun} from '../src/release/index.mjs'

const refund=['automatic','strict','pinned','grant','defer','unsuccessful','rollback']
const exchange=['positive','status','current','role','iris','server','advance']
const rightChoices={refunds:refund,exchange}
const cost=[6,8,6,8,6,6,4]
const part=(time)=>{
  const [hours,minutes]=time.split(':').map(Number)
  return (hours-14)*60+minutes
}
const ids=items=>items.map(x=>x.id)

test('Both release briefs are distinct and the seven ideal decisions all change between shifts',()=>{
  assert.deepEqual(ids(missions),['refunds','exchange'])
  assert.deepEqual(ids(stages),['policy','jobs','artifact','identity','approval','signal','action'])
  assert.ok(Object.isFrozen(missions)&&Object.isFrozen(stages))
  for(const [i,key] of refund.entries())assert.notEqual(key,exchange[i])
  for(const m of missions) {
    assert.equal(m.topic,'3.5')
    assert.equal(m.time,22)
    const start=simulate(m.id)
    assert.equal(start.count,7)
    assert.equal(start.step.id,'policy')
    assert.equal(start.board.run,'Pending')
    assert.equal(start.mission.title,m.title)
    const last=simulate(m.id,rightChoices[m.id])
    assert.equal(last.hits,7)
    assert.equal(last.board.delay,0)
    assert.deepEqual(last.history.map(row=>row.step.correct),rightChoices[m.id])
    assert.equal(last.history[4].board.traffic,10)
    assert.equal(last.history[5].board.traffic,10)
    assert.equal(last.board.traffic,m.id==='refunds'?0:25)
    assert.match(last.summary.body,m.id==='refunds'?/2\.00%/:/0\.30%/)
    assert.match(last.summary.answer,m.id==='refunds'?/0\.30%/:/2\.00%/)
  }
})

test('All 4,374 paths preserve prior decisions, derive a safe state and always terminate',()=>{
  const lengthHistogram=[0,0,0,0,0,0,0,0]
  const endings={}
  const scores=new Map()
  const check=(id,picks,previous)=>{
    const run=simulate(id,picks)
    const i=picks.length
    lengthHistogram[i]++
    assert.equal(run.complete,i===7)
    assert.equal(run.history.length,i)
    assert.equal(run.count,7)
    assert.equal(run.hits,run.history.filter(r=>r.right).length)
    assert.equal(run.board.delay,run.history.reduce((total,row,n)=>total+(row.right?0:cost[n]),0))
    if(i>0) {
      const row=run.history.at(-1)
      assert.deepEqual(row.step,previous.step)
      assert.deepEqual(row.board,run.board)
      assert.deepEqual(run.history.slice(0,-1),previous.history)
      assert.equal(row.pick,picks.at(-1))
      assert.equal(row.right,row.pick===row.step.correct)
      assert.equal(row.right,run.hits===previous.hits+1)
      assert.equal(row.right,run.board.delay===previous.board.delay)
      assert.equal(row.right,!row.feedback.includes('minutes of rework'))
      assert.ok(part(row.board.clock)>part(previous.board.clock))
      assert.match(row.source.url,/^https:\/\/learn\.microsoft\.com\/en-us\//)
      for(const field of [row.feedback,row.rule,row.source.label])assert.ok(field.trim().length>10)
    }
    const b=run.board
    assert.match(b.clock,/^(14|15|16|17):[0-5]\d$/)
    assert.match(b.commit,/^[a-f\d]{7}$/)
    assert.equal(b.branch,i<2?'pr/'+id:'main')
    assert.equal(b.live,id==='refunds'?'6.4.0':'6.5.0')
    assert.equal(b.candidate,b.traffic===0?'None':b.artifact)
    if(i<2)assert.equal(b.artifact,'Pending')
    else {
      assert.match(b.run,/^#\d{4}$/)
      assert.equal(b.artifact,id==='refunds'?'6.4.1':'6.5.1')
      assert.equal(b.commit,run.history[1].board.commit)
      assert.equal(b.run,run.history[1].board.run)
    }
    if(i===7) {
      assert.equal(run.step,null)
      assert.ok(run.summary.body.includes(b.run)&&run.summary.body.includes(b.commit))
      assert.match(run.summary.recall,/\?$/)
      assert.match(run.summary.answer,/%/)
      const expected=run.history.at(-1).step.correct
      const traffic={advance:25,hold:10,rollback:0}[expected]
      assert.equal(b.traffic,traffic)
      endings[id].add(expected)
      scores.set(run.hits,(scores.get(run.hits)||0)+1)
      return run
    }
    assert.equal(run.summary,null)
    assert.equal(run.board.traffic,i<5?0:10)
    const q=run.step
    assert.equal(q.id,stages[i].id)
    assert.equal(q.title,stages[i].title)
    if(q.id==='approval') {
      const start=part(b.clock)-(id==='refunds'?0:9)
      const early=start<30
      assert.equal(q.correct,id==='refunds'?(early?'defer':'approve'):(early?'iris':'noah'))
    }
    if(q.id==='signal') {
      assert.equal(b.traffic,10)
      assert.ok(part(b.clock)>=32&&part(b.clock)<120)
      assert.ok(q.exhibits[0].body.includes(b.clock))
    }
    if(q.id==='action') {
      const started=part(run.history[4].board.clock)
      assert.equal(part(b.clock)-started,120)
      assert.equal(q.correct,started>=50?'hold':id==='refunds'?'rollback':'advance')
    }
    assert.ok(['2.1','3.4','3.1','3.6','3.5','4.1','5.2'].includes(q.topic))
    assert.ok(q.brief.length>40)
    assert.equal(q.options.length,3)
    assert.equal(new Set(ids(q.options)).size,3)
    assert.equal(new Set(q.options.map(x=>x.label)).size,3)
    assert.equal(q.options.filter(x=>x.id===q.correct).length,1)
    assert.match(q.question,/\?$/)
    assert.equal(q.exhibits.length,2)
    for(const e of q.exhibits){
      assert.ok(['log','yaml','kql','text'].includes(e.kind))
      assert.ok(e.title&&e.body)
    }
    const feedback=new Set()
    for(const x of q.options) {
      assert.match(x.id,/^[a-z]+$/)
      assert.ok(x.label&&!Object.hasOwn(x,'feedback'))
      const next=picks.concat(x.id)
      assert.ok(validRun(id,next))
      const after=check(id,next,run)
      feedback.add(after.history[i].feedback)
    }
    assert.equal(feedback.size,3)
    return run
  }
  for(const m of missions){
    endings[m.id]=new Set()
    check(m.id,[])
  }
  assert.deepEqual(lengthHistogram,[2,6,18,54,162,486,1458,4374])
  assert.deepEqual(endings.refunds,new Set(['rollback','hold']))
  assert.deepEqual(endings.exchange,new Set(['advance','hold']))
  // Each question has one right and two wrong options, even after a branch.
  assert.deepEqual(Array.from({length:8},(_,n)=>scores.get(n)),[256,896,1344,1120,560,168,28,2])
})

test('Earlier review corrections change the evidence rather than the previous score',()=>{
  for(const id of ids(missions)){
    const [p,j,a,r]=rightChoices[id]
    const wrongP=id==='refunds'?'manual':'last'
    const wrongJ='signal'
    const paths=[[p,j],[wrongP,j],[p,wrongJ],[wrongP,wrongJ]]
    const receipts=paths.map(path=>simulate(id,path))
    assert.equal(new Set(receipts.map(r=>r.board.run)).size,4)
    assert.equal(new Set(receipts.map(r=>r.board.commit)).size,4)
    for(const route of receipts){
      const text=route.step.exhibits.map(e=>e.body).join('\n')
      assert.ok(text.includes(route.board.run.slice(1)))
      assert.ok(text.includes(route.board.commit))
      assert.ok(text.includes('Approved'))
    }
    const clean=simulate(id,[p,j,a,r])
    const early=simulate(id,[wrongP,j,a,r])
    const late=simulate(id,[p,wrongJ,a,r])
    const key=id==='refunds'?['defer','approve']:['iris','noah']
    assert.equal(clean.step.correct,key[0])
    assert.equal(early.step.correct,key[0])
    assert.equal(late.step.correct,key[1])
    assert.equal(clean.hits,4)
    assert.equal(late.hits,3)
    assert.match(early.step.exhibits[0].body,/14:29/)
    assert.match(late.step.exhibits[0].body,/14:31/)
    if(id==='exchange') {
      assert.ok(early.step.exhibits[0].body.indexOf('14:29')<early.step.exhibits[0].body.indexOf('14:30'))
      assert.ok(late.step.exhibits[0].body.indexOf('14:31')>late.step.exhibits[0].body.indexOf('14:30'))
    }
  }
})

test('YAML choices fit the displayed jobs, with one clear contract for partial success',()=>{
  for(const id of ids(missions)) {
    const s=simulate(id,rightChoices[id].slice(0,1))
    const [snippet,expectations]=s.step.exhibits
    const accepted=[]
    for(const o of s.step.options) {
      const document=snippet.body.replace('# condition goes here',o.code.replaceAll('\n','\n  '))
      const [verify,bundle]=parse(document)
      assert.equal(bundle.dependsOn,verify.job)
      assert.ok(bundle.condition.includes("dependencies.Verify.outputs['"+verify.steps[0].name+".clear']"))
      const success=bundle.condition.includes('succeeded()')
      const exact=bundle.condition.includes("eq(dependencies.Verify.result, 'Succeeded')")
      if(exact)assert.ok(bundle.condition.includes('not(canceled())'))
      const required=/SucceededWithIssues\s+Publish/.test(expectations.body)
      if((success||exact)&&success===required)accepted.push(o.id)
    }
    assert.deepEqual(accepted,[s.step.correct])
  }
})

test('Artifact inputs resolve to the receipt after each plausible merge and build delay',()=>{
  for(const id of ids(missions)){
    const [p,j]=rightChoices[id]
    for(const first of [p,id==='refunds'?'manual':'last'])for(const second of [j,'signal']) {
      const {step,board}=simulate(id,[first,second])
      const definition=Number(step.exhibits[0].body.match(/Definition\s+(\d+)/)[1])
      const approved=Number(board.run.slice(1))
      const outputs=step.options.map(o=>{
        const data=parse(o.code)
        assert.equal(data.artifactName,'booking')
        if(data.buildType==='current')return id==='exchange'?approved:null
        assert.equal(data.project,'Switchyard')
        assert.equal(Number(data.definition),definition)
        if(data.buildVersionToDownload==='specific')return Number(data.pipelineId)
        assert.equal(data.buildVersionToDownload,'latestFromBranch')
        assert.equal(data.branchName,'refs/heads/main')
        return approved+1
      })
      assert.equal(outputs.filter(v=>v===approved).length,1)
      assert.equal(step.options[outputs.indexOf(approved)].id,step.correct)
    }
  }
})

test('KQL splits the two-hour window by version, counts represented requests and uses the stated numerator',()=>{
  for(const id of ids(missions)) {
    const picks=rightChoices[id].slice(0,5)
    const before=simulate(id,picks)
    const selected=before.step.options.find(x=>x.id===before.step.correct)
    const sample=before.step.exhibits[0].body
    const stamps=[...sample.matchAll(/datetime\(([^)]+)\)/g)].map(m=>Date.parse(m[1]))
    assert.equal(stamps.length,2)
    assert.equal(stamps[1]-stamps[0],7200000)
    assert.ok(sample.includes(before.board.clock))
    assert.match(sample,/TimeGenerated >=/)
    assert.match(sample,/TimeGenerated < /)
    for(const option of before.step.options)assert.match(option.code,/by AppVersion$/)
    assert.match(selected.code,/Requests=sum\(ItemCount\)/)
    assert.match(selected.code,/Failures=sumif\(ItemCount,/)
    assert.match(selected.code,id==='refunds'?/Success == false/:/ResultCode startswith "5"/)
    const right=simulate(id,[...picks,before.step.correct])
    const wrong=simulate(id,[...picks,'rows'])
    assert.equal(part(right.board.clock)-part(before.board.clock),120)
    assert.equal(wrong.board.clock,right.board.clock)
    assert.ok(wrong.board.delay>right.board.delay)
    assert.deepEqual(wrong.step,right.step)
    assert.notEqual(wrong.hits,right.hits)
  }
})

test('Version-specific estimates decide the rollout even where the aggregate looks healthy',()=>{
  for(const [id,picks] of [
    ['refunds',refund.slice(0,6)],
    ['exchange',exchange.slice(0,6)],
    ['refunds',['optional','signal','branch','trust','later','rows']],
    ['exchange',['everyone','signal','branch','trust','vera','rows']]
  ]) {
    const run=simulate(id,picks)
    const {board,step}=run
    const ledger=step.exhibits[0].body
    const versions=[...ledger.matchAll(/^(\d+\.\d+\.\d+)\s+(\d+)\s+(\d+)$/gm)]
    assert.deepEqual(versions.map(row=>row[1]),[board.live,board.candidate])
    const [total,failures]=versions[1].slice(2).map(Number)
    const early=board.delay===0
    assert.equal(total,early?1000:600)
    assert.equal(failures,id==='refunds'?early?20:5:early?3:2)
    const expected=total<900?'hold':failures/total>.01?'rollback':'advance'
    assert.equal(step.correct,expected)
    const blended=Number(ledger.match(/All versions\s+([\d.]+)%/)[1])
    assert.ok(blended<1)
    assert.equal(Number(versions[0][2]),9*total)
    assert.equal(blended,Number((((Number(versions[0][3])+failures)/(10*total))*100).toFixed(2)))
  }
})

test('An exchange that misses the rush by exactly the cutoff waits for evidence',()=>{
  const early=simulate('exchange',['last','signal','current','role','noah','server'])
  const boundary=simulate('exchange',['positive','signal','current','trust','noah','server'])
  assert.equal(early.history[4].board.clock,'14:48')
  assert.equal(boundary.history[4].board.clock,'14:50')
  assert.equal(early.step.correct,'advance')
  assert.equal(boundary.step.correct,'hold')
  assert.equal(early.hits,boundary.hits)
  assert.ok(early.step.exhibits[0].body.includes('1000'))
  assert.ok(boundary.step.exhibits[0].body.includes('600'))
})

test('Replay accepts only complete prefixes and does not trust or share the caller’s objects',()=>{
  for(const id of [null,'','__proto__','valueOf','Refunds',[],{id:'refunds'}]) {
    assert.equal(validRun(id,[]),false)
    assert.throws(()=>simulate(id,[]),TypeError)
  }
  assert.equal(validRun('refunds'),false)
  for(const bad of [null,'automatic',{},false,[undefined],[0],['approve'],['automatic','automatic'],
    [new String('automatic')],['positive'],Array(5),['__proto__'],refund.concat('rollback')]) {
    assert.equal(validRun('refunds',bad),false)
    assert.throws(()=>simulate('refunds',bad),TypeError)
  }
  for(const [id,picks] of Object.entries(rightChoices)) {
    assert.ok(validRun(id,[]))
    for(let i=0;i<=7;i++) {
      const prefix=Object.freeze(picks.slice(0,i))
      const result=simulate(id,prefix)
      const copy=JSON.parse(JSON.stringify(result))
      assert.deepEqual(result,copy)
      result.board.clock='Changed'
      result.mission.id='Changed'
      if(!result.complete)result.step.options[0].label='Changed'
      if(i)result.history[0].source.label='Changed'
      assert.deepEqual(simulate(id,prefix),copy)
    }
  }
})
