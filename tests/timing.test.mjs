import {test} from 'node:test'
import assert from 'node:assert/strict'
import {parse} from 'yaml'
import {lessons,transfers,timingSources} from '../src/timing/content.mjs'
import {openTiming,timingDraft,timingPosition,timingScore,validTimingDraft,
  timingTransition,isRevealed,predictionIndex} from '../src/timing/model.mjs'

const step=(d,type,index)=>timingTransition(d,{type,index})
const selected=item=>item.choices[item.correct].label
const choiceIndexes=item=>item.choices.map((_,i)=>i)

function assertQuestion(item,yaml) {
  assert.ok(item.prompt.endsWith('?'))
  assert.equal(item.choices.length,3)
  assert.ok(item.choices[item.correct])
  assert.equal(new Set(item.choices.map(c=>c.label)).size,item.choices.length)
  assert.equal(new Set(item.choices.map(c=>c.feedback)).size,item.choices.length)
  assert.ok(item.choices.every(c=>c.feedback.length>=40&&!c.feedback.includes(';')))
  assert.ok(item.lines.length>0&&item.lines.every(n=>yaml.split('\n')[n-1]?.trim()))
  for(const s of [item.prompt,...item.choices.map(c=>c.feedback)]) {
    assert.equal(s.split('`').length%2,1,'inline code has paired delimiters')
    assert.doesNotMatch(s,/undefined|NaN|TODO|FIXME/)
  }
}

test('every displayed answer and highlighted edit agrees with the authored trace',()=>{
  assert.equal(lessons.length,2)
  assert.equal(transfers.length,3)
  for(const lesson of lessons) {
    assert.equal(lesson.steps.length,3)
    assert.equal(lesson.compare.variants.length,2)
    assert.ok(lesson.primer.text.length>=2)
    for(const item of lesson.steps) assertQuestion(item,lesson.base.yaml)
    assert.deepEqual(lesson.steps.map(selected),lesson.base.values)
    const source=lesson.base.yaml.split('\n')
    for(const variant of lesson.compare.variants) {
      const updated=variant.yaml.split('\n')
      const diff=updated.flatMap((s,i)=>s===source[i]?[]:[i+1])
      assert.equal(source.length,updated.length)
      assert.deepEqual(variant.changed,diff)
      assert.equal(diff.length,1)
      assert.notDeepEqual(variant.values,lesson.base.values)
    }
  }
  for(const item of transfers) assertQuestion(item,item.yaml)
  assert.equal(new Set(timingSources.map(s=>s.url)).size,4)
  for(const {url} of timingSources) {
    assert.match(url,/^https:\/\/learn\.microsoft\.com\/en-us\/azure\/devops\/pipelines\/process\/[a-z-]+\?view=azure-devops$/)
  }
})

test('the first edit moves a task boundary, the second removes a template',()=>{
  const [local]=lessons
  const [initial,split,live]=[local.base,...local.compare.variants]
  const [a,b,c]=[initial,split,live].map(t=>parse(t.yaml))
  const write="echo '##vso[task.setvariable variable=cover]snow'"
  const read="echo '$(cover)'"
  const last="echo '${{ variables.cover }} / $(cover)'"
  assert.equal(a.variables.cover,'pine')
  assert.deepEqual(a.steps.map(s=>s.bash),[write+'\n'+read+'\n',last])
  assert.deepEqual(b.steps.map(s=>s.bash),[write+'\n',read,last])
  assert.deepEqual(c.steps.map(s=>s.bash),[a.steps[0].bash,"echo '$(cover) / $(cover)'"])
  assert.deepEqual(initial.values,["echo 'pine / $(cover)'",'pine','pine / snow'])
  assert.deepEqual(split.values,["echo 'pine / $(cover)'",'snow','pine / snow'])
  assert.deepEqual(live.values,["echo '$(cover) / $(cover)'",'pine','snow / snow'])
})

test('different faulty two-job edits cause the same output through different paths',()=>{
  const {base,compare}=lessons[1]
  const [freeze,own]=compare.variants
  for(const trace of [base,freeze,own]) {
    const {variables,jobs}=parse(trace.yaml)
    const [proof,print]=jobs
    assert.equal(variables.cover,'pine')
    assert.equal(print.dependsOn,proof.job)
    assert.equal(proof.steps[0].bash,"echo '##vso[task.setvariable variable=cover]snow'")
    const writer=proof.steps[1]
    const value=trace===freeze?'${{ variables.cover }}':'$(cover)'
    assert.equal(writer.bash,"echo '##vso[task.setvariable variable=tone;isOutput=true]"+value+"'")
    assert.equal(writer.name,'pick')
    const lookup=trace===own?'variables.cover':"dependencies."+proof.job+".outputs['"+writer.name+".tone']"
    assert.equal(print.variables.issued,'$[ '+lookup+' ]')
    assert.equal(print.steps[0].bash,"echo '$(cover) / $(issued)'")
  }
  assert.deepEqual(base.values,['tone = snow','issued = snow','pine / snow'])
  assert.deepEqual(freeze.values,['tone = pine','issued = pine','pine / pine'])
  assert.deepEqual(own.values,['tone = snow','issued = pine','pine / pine'])
})

test('fresh transfer solutions preserve the right step, dependency and timing',()=>{
  const [planner,art,guide]=transfers
  const y=parse(planner.yaml)
  assert.equal(y.variables.batch,'early')
  assert.equal(y.steps[0].bash,"echo '##vso[task.setvariable variable=batch]late'\necho '$(batch)'\n")
  assert.equal(y.steps[1].bash,"echo '$(batch) / ${{ variables.batch }}'")
  assert.equal(selected(planner),'early\nlate / early')
  const [writer,reader]=parse(art.yaml.replace('___',selected(art))).steps
  assert.match(writer.bash,/variable=edition;isOutput=true\]winter/)
  assert.notEqual(writer.displayName,writer.name)
  assert.equal(reader.bash,"echo '$("+writer.name+".edition)'")
  const [tag,upload]=parse(guide.yaml.replace('___',selected(guide))).jobs
  assert.equal(upload.dependsOn,tag.job)
  assert.match(tag.steps[0].bash,/variable=slug;isOutput=true\]atlas/)
  assert.equal(upload.variables.folder,"$[ dependencies."+tag.job+".outputs['"+tag.steps[0].name+".slug'] ]")
  assert.equal(upload.steps[0].bash,"echo 'guide/$(folder)'")
})

function visit(d,count) {
  if(!validTimingDraft(d)) assert.fail('invalid reachable draft '+JSON.stringify(d))
  if(d.phase==='trace') {
    for(const i of choiceIndexes(lessons[d.lesson].steps[d.step])) {
      const pick=step(d,'choose',i)
      const checked=step(pick,'reveal')
      assert.ok(validTimingDraft(pick)&&validTimingDraft(checked)&&isRevealed(checked))
      assert.equal(checked.answers[predictionIndex(checked)],i)
      visit(step(checked,'advance'),count)
    }
  } else if(d.phase==='compare') {
    for(const [i] of lessons[d.lesson].compare.variants.entries()) {
      const changed=step(d,'edit',i)
      assert.ok(validTimingDraft(changed))
      visit(step(changed,'advance'),count)
    }
  } else if(d.phase==='transfer') {
    for(const i of choiceIndexes(transfers[d.step])) {
      const pick=step(d,'choose',i)
      if(!validTimingDraft(pick)) assert.fail('invalid transfer selection')
      visit(step(pick,d.step===transfers.length-1?'finish':'advance'),count)
    }
  } else {
    const score=timingScore(d)
    if(score.count!==3||score.predictions!==6) assert.fail('wrong denominator')
    count[score.guided][score.hits]++
  }
}

test('all 78,732 forward paths score only the three independent questions',()=>{
  const totals=Array.from({length:7},()=>Array(4).fill(0))
  visit(openTiming(),totals)
  // Six three-option predictions and two two-way edits, then three independent items.
  const predictionCounts=[64,192,240,160,60,12,1]
  for(const [i,n] of predictionCounts.entries())
    assert.deepEqual(totals[i],[8,12,6,1].map(x=>4*n*x))
})

function trace(d=openTiming()) {
  for(let i=0;i<3;i++) d=step(step(step(d,'choose',1),'reveal'),'advance')
  return d
}
const compare=d=>step(step(d,'edit',1),'advance')
const apply=()=>compare(trace(compare(trace())))

test('unanswered steps, stale events, in-place changes and skipped edits cannot advance',()=>{
  const d=openTiming()
  const pristine=structuredClone(d)
  const pick=step(d,'choose',0)
  const shown=step(pick,'reveal')
  assert.deepEqual(d,pristine)
  assert.equal(step(d,'choose',NaN),d)
  assert.equal(step(d,'choose','1'),d)
  assert.equal(step(d,'choose',3),d)
  assert.equal(step(d,'advance'),d)
  assert.equal(step(d,'reveal'),d)
  assert.equal(step(pick,'advance'),pick)
  assert.equal(step(shown,'choose',1),shown)
  assert.equal(step(shown,'reveal'),shown)
  assert.equal(timingTransition(shown,{at:timingPosition(pick),type:'advance'}),shown)
  const c=trace()
  assert.equal(step(c,'advance'),c)
  assert.equal(step(c,'edit',2),c)
  assert.equal(step(c,'finish'),c)
  const first=step(c,'edit',0)
  const second=step(first,'edit',1)
  assert.deepEqual(first.variants,[1,0])
  assert.deepEqual(second.variants,[2,0])
  assert.equal(step(second,'advance').lesson,1)
  assert.equal(timingScore(second),null)
})

test('backtracking in the independent check keeps each choice until changed',()=>{
  let d=apply()
  assert.equal(step(d,'back'),d)
  assert.equal(step(d,'advance'),d)
  for(let i=0;i<3;i++) {
    assert.equal(step(d,'finish'),d)
    d=step(d,'choose',i)
    if(i<2) d=step(d,'advance')
  }
  assert.deepEqual(d.transfer,[0,1,2])
  const back=step(step(d,'back'),'back')
  assert.ok(validTimingDraft(back))
  assert.equal(step(back,'finish'),back)
  const revised=step(back,'choose',2)
  assert.deepEqual(revised.transfer,[2,1,2])
  const last=step(step(revised,'advance'),'advance')
  const final=step(last,'finish')
  assert.ok(validTimingDraft(final))
  assert.equal(step(final,'finish'),final)
  assert.equal(step(final,'back'),final)
  assert.deepEqual(step(final,'replay'),openTiming())
})

test('malformed or out-of-sequence imports reset safely',()=>{
  const d=openTiming(),c=trace(),t=apply()
  for(const bad of [
    null,undefined,'trace',true,1,[],{},Object.create(d),{...d,version:2},{...d,phase:'finished'},
    {...d,phase:'review'},{...d,extra:1},{...d,step:1},{...d,step:-1},{...d,step:0.1},
    {...d,lesson:1},{...d,lesson:2},{...d,pick:3},{...d,pick:false},{...d,answers:[0],pick:1},
    {...d,answers:[1,2]},{...d,answers:[undefined]},{...d,variants:[-1,0]},{...d,variants:[0,1]},
    {...d,variants:[0]},{...d,variants:null},{...c,step:1},{...c,variants:[3,0]},{...c,transfer:[2]},
    {...t,transfer:[3]},{...t,transfer:Array(3)},{...t,step:2,transfer:[0]},{...t,variants:[1,0]},
    {...t,answers:[0]},{...t,pick:2},{...t,phase:'review',step:2,transfer:[1,1]}
  ]) {
    assert.equal(validTimingDraft(bad),false)
    assert.equal(timingScore(bad),null)
    assert.deepEqual(timingDraft(bad),openTiming())
  }
  for(const ok of [d,c,t]) {
    assert.equal(timingDraft(ok),ok)
    assert.ok(validTimingDraft(JSON.parse(JSON.stringify(ok))))
  }
})
