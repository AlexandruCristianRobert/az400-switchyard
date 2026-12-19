import {test} from 'node:test'
import assert from 'node:assert/strict'
import {initial} from '../src/core/state.mjs'
import {pack,readBackup} from '../src/core/backup.mjs'
import {slotBrief,slotNotes,slotSources,slotSteps,newSlot,slotDraft,stepSlot,validSlotDraft,
  firstPass,slotView,newSandbox,sandboxView,stepSandbox} from '../src/slots/model.mjs'
import {updateSlot} from '../src/slots/progress.mjs'

const date='2026-12-19'
const clone=value=>JSON.parse(JSON.stringify(value))
const act=(d,type)=>stepSlot(d,{type,index:d.index})
const pick=(d,field,value)=>stepSlot(d,{type:'select',field,value,index:d.index})
const choose=(d,answers)=>pick(pick(d,0,answers[0]),1,answers[1])
const correct=i=>slotSteps[i].fields.map(f=>f.correct)
const pairs=Array.from({length:9},(_,i)=>[Math.floor(i/3),i%3])
function restore(d) {
  const saved=clone(d)
  assert.ok(validSlotDraft(saved))
  assert.deepEqual(slotView(saved),slotView(d))
  return saved
}

test('Every slot exercise has two independent choices with specific explanations and an observable result',()=>{
  assert.equal(slotSteps.length,8)
  assert.equal(new Set(slotSteps.map(s=>s.id)).size,8)
  assert.match(slotBrief,/Windows/)
  assert.match(slotBrief,/Authentication is off/)
  assert.match(slotNotes.join(' '),/either slot/)
  assert.equal(new Set(slotSources.map(s=>s.url)).size,4)
  for(const s of slotSources) assert.equal(new URL(s.url).host,'learn.microsoft.com')
  for(const step of slotSteps) {
    assert.equal(step.fields.length,2)
    assert.ok(step.explain.length>65)
    assert.notDeepEqual(step.board,step.after)
    for(const f of step.fields) {
      assert.match(f.prompt,/\?$/)
      assert.equal(f.choices.length,3)
      assert.equal(new Set(f.choices).size,3)
      assert.equal(f.hints.length,3)
      assert.equal(f.hints[f.correct],'')
      assert.equal(new Set(f.hints).size,3)
      assert.ok(f.hints.every((h,i)=>i===f.correct||h.length>35))
    }
    for(const b of [step.board,step.after]) {
      assert.equal(b.production.identity,'id-live')
      assert.equal(b.staging.identity,'id-stage')
      assert.equal(b.production.traffic,'100%')
      assert.equal(b.staging.traffic,'0%')
      assert.ok(b.signal.rows.length>=2)
      assert.ok(b.signal.rows.every(r=>r.length===2&&r.every(x=>typeof x==='string'&&x.length)))
      assert.ok(['neutral','good','bad'].includes(b.signal.status))
      if(b.command) assert.match(b.command,/--slot staging --target-slot production --action (swap|reset|preview)$/)
    }
  }
})

test('The guided exercise pins one setting, pauses, cancels and then promotes a different build',()=>{
  const [settings,preview,probe,cancel,complete]=slotSteps
  assert.deepEqual(settings.board.sticky,{db:false,flag:false})
  assert.deepEqual(settings.after.sticky,{db:true,flag:false})
  assert.equal(preview.board.staging.db,'tickets-test')
  assert.equal(preview.after.preview,true)
  assert.match(preview.after.command,/--action preview$/)
  assert.equal(preview.after.staging.db,'tickets-live')
  assert.equal(preview.after.staging.flag,'flex')
  assert.deepEqual(preview.after.production,settings.board.production)
  assert.equal(probe.after.signal.status,'bad')
  assert.deepEqual(probe.after.signal.rows.at(-1),['GET /quote','€46'])
  assert.match(cancel.after.command,/--action reset$/)
  assert.equal(cancel.after.preview,false)
  assert.deepEqual(cancel.after.staging,settings.board.staging)
  assert.deepEqual(cancel.after.production,settings.board.production)
  assert.equal(complete.board.staging.build,'v43')
  assert.equal(complete.board.signal.status,'good')
  assert.deepEqual(complete.board.signal.rows.at(-1),['GET /quote','€24'])
  assert.match(complete.after.command,/--action swap$/)
  assert.equal(complete.after.production.build,'v43')
  assert.equal(complete.after.production.db,'tickets-live')
  assert.equal(complete.after.production.flag,'flex')
  assert.equal(complete.after.staging.build,'v41')
  assert.equal(complete.after.staging.db,'tickets-test')
  assert.equal(complete.after.staging.flag,'classic')
})

test('Live checkout failures justify reversal only in the compatible branch and receipts survive',()=>{
  const [rollback,verify,transfer]=slotSteps.slice(-3)
  const rate=board=>{
    const rows=Object.fromEntries(board.signal.rows)
    return 100*Number(rows.Failures)/Number(rows.Checkouts.replace(',',''))
  }
  assert.equal(rate(rollback.board),3.5)
  assert.equal(rollback.board.production.build,'v43')
  assert.equal(rollback.after.production.build,'v41')
  assert.match(rollback.after.command,/--action swap$/)
  assert.equal(rate(verify.board),.25)
  assert.equal(verify.board.production.build,'v41')
  assert.deepEqual(verify.board.receipts,{live:176,test:0})
  assert.deepEqual(verify.after.receipts,rollback.board.receipts)
  assert.equal(transfer.board.production.build,'v43')
  assert.equal(transfer.after.production.build,'v43')
  assert.equal(transfer.after.command,'')
  assert.match(transfer.explain,/compatible/)
})

test('All first choices and retries preserve the first submission while providing feedback for each error',()=>{
  let start=newSlot()
  for(let i=0;i<slotSteps.length;i++) {
    for(const answers of pairs) {
      const first=restore(choose(start,answers))
      assert.equal(slotView(first).feedback,'')
      assert.equal(slotView(first).after,null)
      const checked=restore(act(first,'check'))
      const right=answers.every((v,n)=>v===correct(i)[n])
      assert.equal(slotView(checked).right,right)
      assert.deepEqual(checked.log[i],{answers,correct:right})
      assert.equal(firstPass(checked),i+Number(right))
      assert.equal(checked.index,i)
      assert.equal(slotView(checked).after,right?slotSteps[i].after:null)
      assert.equal(act(checked,'check'),checked)
      assert.equal(pick(checked,0,0),checked)
      assert.equal(act(checked,'reset'),checked)
      assert.equal(act(checked,right?'retry':'next'),checked)
      if(right) continue
      for(const [field,n] of answers.entries()) {
        const f=slotSteps[i].fields[field]
        if(n!==f.correct) assert.ok(slotView(checked).feedback.includes(f.hints[n]))
      }
      const repeat=restore(act(checked,'retry'))
      assert.deepEqual(repeat.answers,[null,null])
      assert.equal(slotView(repeat).feedback,'')
      for(const attempt of pairs) {
        const second=restore(act(choose(repeat,attempt),'check'))
        assert.deepEqual(second.log,checked.log)
        assert.equal(firstPass(second),i)
        const ok=attempt.every((v,n)=>v===correct(i)[n])
        assert.equal(slotView(second).right,ok)
        assert.equal(restore(act(second,'next')).index,i+Number(ok))
      }
    }
    start=restore(act(act(choose(start,correct(i)),'check'),'next'))
  }
  assert.equal(slotView(start).step,undefined)
  assert.equal(slotView(start).board.production.build,'v41')
  assert.deepEqual(act(start,'reset'),newSlot())
})

test('All 256 first-pass hit patterns survive JSON recovery and produce the expected final score',()=>{
  for(let pattern=0;pattern<256;pattern++) {
    let d=newSlot(),hits=0
    for(const [i] of slotSteps.entries()) {
      if(pattern&(1<<i)) hits++
      else {
        const [left,right]=correct(i)
        d=act(choose(d,[(left+1)%3,right]),'check')
        d=act(d,'retry')
      }
      d=clone(act(act(choose(d,correct(i)),'check'),'next'))
      assert.ok(validSlotDraft(d))
    }
    assert.equal(firstPass(d),hits)
    assert.equal(d.index,8)
  }
})

test('A malformed saved decision, forged score or stale action cannot advance the trial',()=>{
  const fresh=newSlot()
  for(const x of [undefined,null,5,{},[],true,{...fresh,index:1},{...fresh,index:-1},
      {...fresh,answers:[0,,]},{...fresh,answers:[-1,2]},{...fresh,answers:[1,2,1]},
      {...fresh,answers:[0,'1']},{...fresh,checked:true},{...fresh,log:[null]},
      {...fresh,extra:1},{...fresh,log:[{answers:correct(0),correct:false}]},
      {...fresh,log:[{answers:correct(0),correct:true}]},
      {...fresh,log:[{answers:[0,0],correct:true}],answers:[0,0],checked:true},
      {...fresh,log:[{answers:[0,0],correct:false}],answers:[null,0],checked:true}]) {
    assert.equal(validSlotDraft(x),false)
    assert.deepEqual(slotDraft(x),fresh)
  }
  for(const a of [null,{type:'check'},{type:'reset'},{type:'next'},{type:'retry'},
      {type:'select',field:2,value:0},{type:'select',field:0,value:3},
      {type:'select',field:0,value:0,index:1}]) assert.equal(stepSlot(fresh,a),fresh)
  const half=pick(fresh,1,1)
  assert.equal(act(half,'check'),half)
  const next=act(act(choose(fresh,correct(0)),'check'),'next')
  assert.equal(stepSlot(next,{index:0,type:'select',field:0,value:2}),next)
  const s=initial(date)
  s.drafts.slot={index:7,answers:correct(7),checked:true,log:[]}
  assert.equal(updateSlot(s,{type:'next'},date),s)
  assert.equal(s.done.slot,undefined)
})

test('The last accepted pair earns completion, replays retain the first score, and only the simulator is affected',()=>{
  function finish(state,day,clean) {
    let s=state
    const fire=action=>{
      s=clone(updateSlot(s,action,day))
      assert.ok(validSlotDraft(s.drafts.slot))
    }
    const check=answers=>{
      for(const [field,value] of answers.entries()) fire({type:'select',field,value})
      fire({type:'check'})
    }
    for(const [i] of slotSteps.entries()) {
      if(!clean) {
        const [a,b]=correct(i)
        check([a,(b+2)%3])
        fire({type:'retry'})
      }
      check(correct(i))
      if(!state.done.slot) {
        assert.equal(s.done.slot,undefined)
        assert.match(s.last.day,/^\d{4}-\d{2}-\d{2}$/)
        assert.deepEqual(s.last,{title:'Swap the booking service',url:'#/slot',key:'slot',day:s.last.day})
      }
      fire({type:'next'})
    }
    assert.equal(s.last,null)
    assert.deepEqual(s.log[day],['slot'])
    assert.deepEqual(s.records,{})
    assert.deepEqual(s.history,[])
    assert.equal(updateSlot(s,{type:'next'},day),s)
    return s
  }
  const first=finish(initial(date),date,false)
  assert.deepEqual(first.done.slot,{topic:'3.5',day:date,first:date,count:8,hits:0,firstHits:0,solvedBefore:false})
  const again=finish(updateSlot(first,{type:'reset'},date),date,true)
  assert.equal(again.done.slot.firstHits,0)
  assert.equal(again.done.slot.hits,8)
  const later=finish(updateSlot(again,{type:'reset'},date),'2026-12-20',true)
  assert.deepEqual(later.done.slot,{topic:'3.5',day:'2026-12-20',first:date,count:8,hits:8,firstHits:0,solvedBefore:true})
})

test('Real backups recover pending choices, checked answers, retries and final evidence',()=>{
  let state=initial(date)
  function fire(action) {
    const changed=updateSlot(state,action,date)
    state=readBackup(pack(changed)).state
    assert.deepEqual(state,changed)
  }
  for(const [index] of slotSteps.entries()) {
    const [a,b]=correct(index)
    if(index===3) {
      fire({type:'select',field:0,value:(a+1)%3,index})
      fire({type:'select',field:1,value:b,index})
      fire({type:'check',index})
      fire({type:'retry',index})
    }
    fire({type:'select',field:0,value:a,index})
    fire({type:'select',field:1,value:b,index})
    fire({type:'check',index})
    fire({type:'next',index})
  }
  assert.equal(state.done.slot.firstHits,7)
  const file=JSON.parse(pack(state))
  file.state.drafts.slot.log[3].correct=true
  assert.throws(()=>readBackup(JSON.stringify(file)),/slot/)
})

const play=(box,...keys)=>keys.reduce(stepSandbox,box)
const board=box=>sandboxView(box).board
const settingView=box=>{
  const {production,staging,sticky,preview}=board(box)
  return {production,staging,sticky,preview}
}

test('All four setting combinations project a temporary preview, restore on cancel and round-trip on reversal',()=>{
  for(const db of [true,false]) for(const flag of [true,false]) {
    let box=newSandbox()
    if(!db) box=stepSandbox(box,'db')
    if(flag) box=stepSandbox(box,'flag')
    const before=clone(box)
    const preview=stepSandbox(box,'preview')
    assert.deepEqual(box,before)
    assert.equal(board(preview).staging.db,db?'tickets-live':'tickets-test')
    assert.equal(board(preview).staging.flag,flag?'classic':'flex')
    assert.equal(board(preview).staging.identity,'id-stage')
    assert.deepEqual(board(preview).production,board(box).production)
    assert.deepEqual(settingView(stepSandbox(preview,'cancel')),settingView(box))
    const probed=stepSandbox(preview,'probe')
    assert.equal(board(probed).signal.status,db&&!flag?'good':'bad')
    const swapped=stepSandbox(probed,'swap')
    assert.deepEqual(settingView(swapped),settingView(stepSandbox(box,'swap')))
    assert.equal(board(swapped).production.db,db?'tickets-live':'tickets-test')
    assert.equal(board(swapped).production.flag,flag?'classic':'flex')
    assert.equal(board(swapped).production.identity,'id-live')
    assert.deepEqual(settingView(stepSandbox(swapped,'swap')),settingView(box))
  }
})

test('Sales follow the effective production alias and persist across cancel, commit and rollback',()=>{
  let box=play(newSandbox(),'db','preview','sale','cancel')
  assert.deepEqual(board(box).receipts,{live:1,test:0})
  box=play(box,'preview','swap','sale','sale')
  assert.equal(board(box).production.db,'tickets-test')
  assert.match(sandboxView(box).warning,/test database/)
  assert.deepEqual(board(box).receipts,{live:1,test:2})
  box=play(box,'swap','sale')
  assert.equal(board(box).production.db,'tickets-live')
  assert.deepEqual(board(box).receipts,{live:2,test:2})
  assert.deepEqual(stepSandbox(box,'restart'),newSandbox())
})

test('Four optional sandbox discoveries can be earned in one experiment and reset together',()=>{
  const earned=box=>sandboxView(box).goals.filter(g=>g.done).map(g=>g.id)
  let box=newSandbox()
  assert.deepEqual(earned(box),[])
  box=play(box,'preview','probe','cancel')
  assert.deepEqual(earned(box),['check'])
  box=play(box,'flag','preview','probe','cancel','flag')
  assert.deepEqual(earned(box),['check','mode'])
  box=play(box,'db','swap','sale','swap')
  assert.deepEqual(earned(box),['check','mode'])
  box=stepSandbox(box,'db')
  assert.deepEqual(earned(box),['check','mode','ledger'])
  box=play(box,'preview','probe','sale','swap')
  assert.deepEqual(earned(box),['check','mode','ledger','ship'])
  assert.deepEqual(board(box).receipts,{live:1,test:1})
  assert.deepEqual(earned(stepSandbox(box,'restart')),[])
})

test('A direct promotion or a check in a cancelled preview cannot earn the verified release goal',()=>{
  const shipped=box=>sandboxView(box).goals.find(g=>g.id==='ship').done
  for(const actions of [
    ['swap'],['preview','swap'],['preview','probe','cancel','swap'],
    ['preview','probe','cancel','preview','swap'],['flag','preview','probe','swap']
  ]) assert.equal(shipped(play(newSandbox(),...actions)),false)
  assert.equal(shipped(play(newSandbox(),'preview','probe','swap')),true)
})

test('Explore all 64 reachable sandbox configurations and every control in each state',()=>{
  const queue=[newSandbox()],visited=new Set()
  for(const box of queue) {
    const {production,staging,sticky,preview}=box.state
    const fingerprint=JSON.stringify([production,staging,sticky,preview])
    if(visited.has(fingerprint)) continue
    visited.add(fingerprint)
    const view=sandboxView(box)
    assert.equal(view.board.preview,preview)
    assert.equal(view.board.production.traffic,'100%')
    assert.equal(view.board.production.identity,'id-live')
    assert.equal(view.board.staging.identity,'id-stage')
    assert.equal(view.board.staging.traffic,'0%')
    assert.notEqual(production.build,staging.build)
    assert.notEqual(production.db,staging.db)
    assert.notEqual(production.flag,staging.flag)
    for(const name of ['db','flag']) {
      assert.equal(view.board.staging[name],preview&&sticky[name]?production[name]:staging[name])
    }
    for(const key of ['constructor','toString','unknown',null]) assert.equal(stepSandbox(box,key),box)
    for(const c of view.controls) {
      const moved=stepSandbox(box,c.key)
      if(c.disabled) assert.equal(moved,box)
      else {
        assert.ok(moved.log.length<=6)
        assert.ok(moved.log[0])
        assert.equal(moved.log[0],board(moved).event)
        queue.push(moved)
      }
    }
    // Even learners who changed the wrong setting after promotion can finish without a reset.
    let experiment=box
    for(let i=0;i<32;i++) {
      const {goals,controls}=sandboxView(experiment)
      const next=goals.find(g=>!g.done)
      if(!next) break
      const action=controls.find(c=>c.key===next.action)
      assert.ok(action&&!action.disabled)
      assert.notEqual(action.key,'restart')
      assert.ok(next.hint.includes(action.title))
      experiment=stepSandbox(experiment,action.key)
    }
    assert.ok(sandboxView(experiment).goals.every(g=>g.done),fingerprint)
  }
  assert.equal(visited.size,64)
})
