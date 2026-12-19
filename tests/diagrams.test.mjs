import test from 'node:test'
import assert from 'node:assert/strict'
import {shorts} from '../src/learn/objectives.mjs'
import {pipelineScenes,batches} from '../src/diagrams/pipelines.mjs'
import {combinations,readScene,worked} from '../src/diagrams/examples.mjs'
const run=(id,...selections)=>readScene(worked(id),selections)
const value=(id,...selections)=>run(id,...selections).rows.at(-1)[1]
const badge=(id,...selections)=>run(id,...selections).rows.at(-1)[2]
test('Each short lesson has a working model that can be changed without grading',()=>{
  let paths=0
  assert.equal(Object.keys(pipelineScenes).length,17)
  assert.equal(shorts.length,54)
  for(const x of shorts) {
    const scene=worked(x.id)
    assert.ok(scene?.context&&scene?.prompt,x.id)
    const inputs=combinations(scene)
    assert.ok(inputs.length>=2)
    const results=inputs.map(selection=>readScene(scene,selection))
    const result=results[0]
    assert.deepEqual(readScene(scene),result)
    assert.deepEqual(readScene(scene,['0',-1]),result)
    assert.deepEqual(readScene(scene,[37,NaN]),result)
    assert.ok(new Set(results.map(r=>JSON.stringify(r))).size>=2,x.id)
    for(const outcome of results) {
      assert.equal(outcome.type,result.type)
      assert.ok(['batches','version','gates','bars','path','list'].includes(outcome.type))
      assert.ok(outcome.consequence?.length>20,x.id+' '+outcome.consequence)
      paths++
      if(['bars','path','list'].includes(outcome.type)) {
        assert.ok(outcome.rows.length>=2)
        for(const [name,value,tone] of outcome.rows) {
          assert.ok(name?.length&&['quiet','active','warn','neutral'].includes(tone),x.id)
          assert.ok(outcome.type==='bars'?Number.isFinite(value)&&value>=0&&value<=outcome.max:typeof value==='string'&&value.length,x.id)
        }
      }
    }
  }
  assert.equal(worked('constructor'),null)
  assert.ok(paths>=160)
  console.log('Verified '+paths+' combinations across '+shorts.length+' worked lessons')
})
test('Two batches use the maximum job time and preserve every test',()=>{
  assert.equal(batches(8,2).minutes,17)
  assert.equal(batches(2,2).minutes,11)
  assert.equal(batches(1,2).minutes,10)
  assert.equal(batches(8,2).idle,14)
  for(const state of combinations(worked('3.2-04'))) {
    const result=run('3.2-04',...state)
    assert.deepEqual(result.teams.flat().sort(),[1,2,8,9])
    assert.equal(result.teams.length,state[1]===0?2:1)
    assert.equal(result.minutes*result.teams.length,result.idle+20)
    if(state[1]===1)assert.equal(result.minutes,20)
  }
})
test('A common gate sample is required and future samples are left unevaluated',()=>{
  for(const flag of [0,1]) {
    const r=run('3.2-01',flag)
    assert.equal(r.columns[r.stop],flag?'12:10':'12:05')
    assert.ok(r.rows.every(row=>row[1+r.stop]))
    for(let i=0;i<r.stop;i++)assert.ok(r.rows.some(row=>!row[1+i]))
  }
})
test('Calendar reset preserves zero padding, month and year boundaries',()=>{
  assert.deepEqual([0,1,2].map(n=>run('3.1-04',n).next.join('.')),['2025.08.3','2025.09.0','2026.01.0'])
})
test('Upstream access is required for a first restore and the app checks target branches',()=>{
  for(const role of [0,1]) for(const existing of [0,1]) {
    assert.equal(badge('3.1-01',role,existing),role||existing?'active':'warn')
    assert.equal(badge('3.3-01',role,existing),role!==existing?'active':'warn')
  }
  for(const target of [0,1])for(const filter of [0,1,2])assert.equal(badge('3.3-03',target,filter),filter===target+1?'active':'warn')
  assert.equal(run('3.3-04',0).rows[2][1],'Still present')
  assert.equal(run('3.3-04',1).rows[2][1],'Removed')
})
test('Sharing a variable group authorizes only the selected pipelines unless access is open',()=>{
  for(const choice of [0,1,2]){
    const rows=run('3.4-07',choice).rows
    assert.equal(rows.filter(row=>row[1]==='Authorized').length,1+choice)
    assert.equal(rows.at(-1)[2],choice===2?'warn':'quiet')
  }
  assert.equal(value('3.4-08',0,1),'refunds/receipt')
  assert.equal(value('3.4-08',1,0),'invoices/receipt')
})
test('A failed branch retest, moved tag, stale marker or unchecked schema can block a release',()=>{
  for(const [to,pass] of combinations(worked('3.5-06'))) assert.equal(badge('3.5-06',to,pass),to===2&&pass?'active':'warn')
  for(const i of [0,1]){
    for(const j of [0,1]){
      assert.equal(badge('3.6-02',i,j),!i&&j?'warn':'active')
      assert.equal(run('3.6-04',i,j).rows[2][2],i&&!j?'active':'warn')
    }
    for(const j of [0,1,2]) assert.equal(badge('3.6-03',i,j),i&&!j?'active':'warn')
  }
})
test('Audit leaves the machine unchanged and a project environment type supplies the target',()=>{
  for(const input of [0,1,2]) assert.equal(value('3.7-04',input),'Unchanged')
  const [a,b]=[0,1].map(n=>run('3.7-05',n).rows)
  assert.deepEqual(a.slice(0,2),b.slice(0,2))
  assert.notDeepEqual(a[2],b[2])
  assert.notDeepEqual(a[3],b[3])
})
test('A view protects old packages and handoff states reveal zero or two release attempts',()=>{
  for(const a of [0,1])for(const b of [0,1]){
    assert.equal(badge('3.8-05',a,b),a&&!b?'warn':'active')
    assert.equal(value('3.8-06',a,b),String(1-a+b))
  }
})
