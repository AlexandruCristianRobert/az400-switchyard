import assert from 'node:assert/strict'
import {test} from 'node:test'
import {bridgeTeams} from '../src/assessment/bridge-teams.mjs'
import {objectives} from '../src/assessment/objectives.mjs'

// Preserve this scope even when the map removes its gap notes after integration.
const ids=[
  '1.1-02','1.2-03','1.2-04','1.2-05','1.2-06','1.2-07','1.3-01','1.3-03',
  '1.3-04','1.3-06','1.3-07','2.2-02','2.2-03','2.2-04','2.2-05','2.2-08'
]
const rows=new Map(bridgeTeams.map(item=>[item.id,item]))
const answers=id=>rows.get(id).fields.map(field=>field.options[field.correct])
const exhibit=id=>rows.get(id).exhibit
const minutes=time=>{
  const [hour,minute]=time.split(':').map(Number)
  return hour*60+minute
}
const firstParty=new Set(['docs.github.com','learn.microsoft.com','git-scm.com','dora.dev','github.com'])

test('each requested teams or source-control objective has one applied exercise',()=>{
  assert.equal(bridgeTeams.length,ids.length)
  assert.deepEqual([...rows.keys()].sort(),ids)
  const relevant=objectives.filter(o=>ids.includes(o.id))
  assert.deepEqual(relevant.map(o=>o.id).sort(),ids)
  for(const o of relevant) assert.equal(o.id.split('-')[0],o.topic)
  for(const key of ['title','example','task','exhibit','rule'])
    assert.equal(new Set(bridgeTeams.map(row=>row[key])).size,ids.length)
})

test('worked examples teach before two independent fields with diagnostic feedback',()=>{
  const counts=[0,0,0],pairs=new Set(),feedback=new Set()
  let longest=0
  for(const item of bridgeTeams) {
    const {id,fields,example,task,exhibit,rule,source}=item
    assert.deepEqual(Object.keys(item).sort(),['example','exhibit','fields','id','rule','source','task','title'])
    assert.ok(example.length>=100&&example.length<400&&task!==example,id)
    assert.ok(task.length>=60&&task.length<260,id)
    assert.ok(exhibit.split('\n').filter(Boolean).length>=4,id)
    assert.ok(rule.endsWith('.')&&rule.length<=170,id)
    assert.doesNotMatch([example,task,rule].join(' '),/;|TODO|FIXME|\bundefined\b/)
    assert.equal(fields.length,2,id)
    assert.notEqual(fields[0].label,fields[1].label)
    pairs.add(fields.map(f=>f.correct).join(','))
    const url=new URL(source.url)
    assert.equal(url.protocol,'https:')
    assert.ok(firstParty.has(url.hostname),id)
    assert.ok(source.label.trim().length>10)
    if(url.hostname==='github.com') assert.equal(url.pathname,'/jedbrown/git-fat/blob/master/README.md')
    for(const f of fields) {
      assert.ok(f.label.endsWith('?'),id)
      assert.ok(Number.isInteger(f.correct)&&f.correct>=0&&f.correct<3,id)
      assert.equal(f.options.length,3,id)
      assert.equal(new Set(f.options).size,3,id)
      assert.equal(f.feedback.length,3,id)
      assert.ok(f.options.every(t=>t.trim()===t&&t.length>0&&t.length<=80),id)
      assert.ok(f.feedback.every(t=>t.trim()===t&&t.length>=30&&!t.includes(';')),id)
      for(const why of f.feedback) feedback.add(why)
      const right=f.options[f.correct]
      assert.ok(!example.includes(right),'worked example copies the answer for '+id)
      if(f.options.every(o=>o===right||o.length<right.length)) longest++
      counts[f.correct]++
    }
  }
  assert.equal(feedback.size,96)
  assert.equal(pairs.size,9)
  assert.ok(Math.max(...counts)-Math.min(...counts)<=1)
  assert.ok(longest<16,'avoid a longest-answer shortcut')
})

test('mention filter and subscription effects distinguish direct, team and untagged replies',()=>{
  const [filter,reply]=answers('1.1-02')
  assert.equal(filter,'reason:mention')
  assert.doesNotMatch(reply,/@/)
  assert.equal(rows.get('1.1-02').fields[1].options.filter(t=>/@/.test(t)).length,2)
  assert.match(exhibit('1.1-02'),/@mira/)
})

test('review wait runs from request to now while a bot is the only responder',()=>{
  const data=exhibit('1.2-03')
  const [filter,elapsed]=answers('1.2-03')
  const [,start,person]=data.match(/(\d\d:\d\d)\s+Reviewer (\S+) added/)
  const [,now]=data.match(/Current time\s+(\d\d:\d\d)/)
  const wait=minutes(now)-minutes(start)
  assert.equal(filter,'--reviewer '+person)
  assert.equal(elapsed,Math.floor(wait/60)+' h '+wait%60+' min')
  assert.match(data,/Human reviews\s+none/)
})

test('November test filter and rate use the sample’s distinct count rules',()=>{
  const [filter,rate]=answers('1.2-04')
  const data=exhibit('1.2-04')
  const slots=filter.split(' / ')
  const query=data.replaceAll('___',()=>slots.shift())
  assert.equal(slots.length,0)
  assert.match(query,/Pipeline\/PipelineName eq 'Tickets CI'/)
  assert.match(query,/Test\/TestName eq 'FareLock'/)
  assert.match(query,/Date\/Date ge 2026-11-01Z and Date\/Date lt 2026-12-01Z/)
  const [,total,pass,fail,unaffected,skipped]=data.match(/Total (\d+) · Pass (\d+) · Fail (\d+)\nNotImpacted (\d+) · NotExecuted (\d+)/).map(Number)
  assert.equal(total,pass+fail+unaffected+skipped)
  const a=pass+unaffected,b=total-skipped
  assert.equal(rate,a+' / '+b+' = '+(100*a/b)+'%')
})

test('security report counts repositories after state, tool and period filters',()=>{
  const [tool,answer]=answers('1.2-05')
  assert.equal(tool,'Dependabot / 1–30 Nov')
  const active=exhibit('1.2-05').split('\n').slice(2).map(s=>s.split(/\s{2,}/)).filter(row=>row[3]==='Open')
  const selected=active.filter(([,tool,day])=>tool==='Dependabot'&&day.startsWith('Nov'))
  const count=items=>new Set(items.map(([repo])=>repo)).size
  assert.ok(selected.length>count(selected))
  assert.equal(answer,count(active)+' before, '+count(selected)+' after')
})

test('production rollouts are deduplicated before computing failure rate',()=>{
  const [query,answer]=answers('1.2-06')
  const events=exhibit('1.2-06').split('\n').filter(s=>/^prod\s/.test(s))
  const ids=new Map()
  for(const line of events) {
    const [,id,,flag]=line.split(/\s+/)
    ids.set(id,Math.max(ids.get(id)||0,Number(flag)))
  }
  const incidents=[...ids.values()].reduce((sum,n)=>sum+n,0)
  assert.ok(events.length>ids.size)
  assert.equal(query,'summarize hit=max(urgent) by deploy')
  assert.equal(answer,ids.size+' deployments, '+(100*incidents/ids.size)+'% failure rate')
})

test('recovery means group one detection-to-restoration duration per incident',()=>{
  const [interval,summary]=answers('1.2-07')
  const durations={}
  for(const line of exhibit('1.2-07').split('\n').filter(l=>/^\d/.test(l))) {
    const [,service,start,,end]=line.split(/\s+/)
    durations[service]??=[]
    durations[service].push(minutes(end)-minutes(start))
  }
  const means=Object.entries(durations).map(([name,v])=>name+' '+v.reduce((a,b)=>a+b)/v.length+' min')
  assert.equal(interval,'Restored minus Detected')
  assert.equal(summary,'Mean by service · '+means.join(', '))
})

test('wiki completions link an existing document and branch from a single decision',()=>{
  const [link,format]=answers('1.3-01')
  const data=exhibit('1.3-01')
  const [,file]=link.match(/^\[Rollback\]\(([^)]+\.md)\)$/)
  assert.ok(data.split('\n').some(line=>line.trim()===file))
  const filled=data.replace('___',link).replace('___',format)
  assert.match(filled,/::: mermaid\ngraph LR\n/)
  assert.match(filled,/Check\{Tests pass\} -->\|Yes\| Ship/)
  assert.match(filled,/Check -->\|No\| Repair\n:::/)
})

test('generator and release artifact use the project and document in the exhibit',()=>{
  const [build,file]=answers('1.3-03')
  const data=exhibit('1.3-03')
  const [,project]=data.match(/(\w+)\.csproj/)
  assert.match(data,/Microsoft\.Extensions\.ApiDescription\.Server/)
  assert.match(data,/AddOpenApi\(\), v1/)
  assert.equal(build,'dotnet build '+project+'.csproj')
  assert.equal(file,'obj/'+project+'.json')
  assert.match(data,/publish: ___\n  artifact: contract/)
})

test('the release range includes exactly the tagged subjects before the later main change',()=>{
  const [range,command]=answers('1.3-04')
  const commits=exhibit('1.3-04').split('\n').filter(l=>/^[a-z]\d\s/.test(l))
  const positions=range.split('..').map(tag=>commits.findIndex(row=>row.endsWith('tag '+tag)))
  assert.deepEqual(commits.slice(positions[0]+1,positions[1]+1).map(l=>l.slice(0,2)),['b1','c2'])
  assert.equal(command,'git shortlog "$RANGE"')
  assert.match(exhibit('1.3-04'),/___ > notes\.md$/)
})

test('the connection preserves the previous grant and excludes payroll',()=>{
  const [operator,scope]=answers('1.3-06')
  const data=exhibit('1.3-06')
  const admins=data.split('\n').filter(l=>/Project Collection Administrators\s+Admin$/.test(l))
  assert.equal(admins.length,1)
  assert.equal(admins[0].split(/\s+/)[0],operator)
  assert.match(scope,/passes and guide/)
  assert.doesNotMatch(scope,/payroll|all repositories/i)
})

test('the channel subscription selects only updates to existing Tickets bugs',()=>{
  const [event,filters]=answers('1.3-07')
  const [,area]=filters.split(' / ')[0].split('\\')
  const [,type]=filters.split(' / ')
  const matching=exhibit('1.3-07').split('\n').filter(line=>
    line.includes(type+' ')&&line.endsWith('edited in '+area))
  assert.equal(event,'Work item updated')
  assert.equal(matching.length,1)
  assert.match(matching[0],/^Wanted\s+Bug 204/)
})

test('git-fat selection matches the attribute pattern and fresh clone workflow',()=>{
  const [file,steps]=answers('2.2-02')
  const data=exhibit('2.2-02')
  const [,extension]=data.match(/\*(\.\w+) filter=fat/)
  assert.ok(file.endsWith(extension)&&data.includes(file))
  assert.match(data,/\.gitfat\n\[rsync\]\nremote = /)
  assert.deepEqual(steps.split(', then '),['git fat init','git fat pull'])
})

test('Scalar and the sparse extension leave the prior directory selected',()=>{
  const [registration,paths]=answers('2.2-03')
  assert.equal(registration,'scalar register')
  const [,requested]=paths.match(/^git sparse-checkout add (\S+)$/)
  const [,existing]=exhibit('2.2-03').match(/git sparse-checkout list\n(\S+)/)
  assert.deepEqual([existing,requested],['apps/planner','apps/refunds'])
})

test('parent commit and package upgrade are separate changes',()=>{
  const [parent,dependency]=answers('2.2-04')
  const data=exhibit('2.2-04')
  const [,path]=data.match(/Path\s+(\S+)/)
  const [,release]=data.match(/Requested version\s+renderer (\S+)/)
  assert.ok(parent.includes(path)&&parent.includes('commit in Guide'))
  assert.ok(dependency.includes(release)&&dependency.includes('manifest and lockfile'))
})

test('inherited read remains intact while contribution is scoped to one repository',()=>{
  const [before,grant]=answers('2.2-05')
  assert.match(exhibit('2.2-05'),/Read\s+Allow\n\s+Contribute\s+Not set/)
  assert.match(before,/Read both.*push to neither/)
  assert.equal(grant,'Contribute on Guide')
})

test('the exposed-token response starts with invalidation and covers other copies',()=>{
  const [contain,cleanup]=answers('2.2-08')
  assert.match(contain,/^Revoke/)
  assert.match(cleanup,/history cleanup.*copies/)
  assert.match(exhibit('2.2-08'),/issuer reports token active/)
  assert.match(exhibit('2.2-08'),/managed forks and local clones/)
})
