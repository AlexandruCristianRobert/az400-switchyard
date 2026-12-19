// Exercise the actual skill links and date ownership in two fresh profiles.
import assert from 'node:assert/strict'
import {harness,button,link,state,route,shot,widthOk} from './qa.mjs'
import {peer} from './journey.mjs'
import {topics,catalog} from '../src/core/planner.mjs'
import {plan,route as calendar} from '../src/core/route.mjs'

const env=await harness({port:4907})
const time='2026-12-19T10:00:00+02:00'
const today='2026-12-19'
async function check(p,width) {
  const small=width===320
  const visit=async id=>{
    if(small)await p.getByRole('combobox',{name:'Choose a skill'}).selectOption(id)
    else{
      const container=p.locator('.skill-menu details').filter({has:p.locator('a[href="#/route/skills/'+id+'"]')})
      if(!(await container.evaluate(d=>d.open)))await container.locator('summary').click()
      await container.locator('a[href="#/route/skills/'+id+'"]').click()
    }
    await p.getByRole('heading',{name:topics.find(x=>x.id===id).name,exact:true}).waitFor()
    await widthOk(p,'skill '+id)
  }
  await env.open(p,'settings','.backups')
  if(small)await p.getByRole('checkbox',{name:'Larger text'}).check()
  await link(p,'Study plan').click()
  await link(p,'By skill').click()
  await p.locator('.skill-atlas').waitFor()
  assert.equal(await p.locator('.skill-main h2').innerText(),'Pipeline authoring in YAML')
  await shot(p,'skill-plan-'+width)
  const s=await state(p),r=calendar(s.profile,today)
  const rows=r.days.map(day=>plan(s,r,catalog,day))
  let count=0
  for(const t of topics){
    await visit(t.id)
    assert.equal(await p.locator('.skill-cell').count(),12)
    for(const [i,row] of rows.entries()){
      const main=row.tasks.filter(x=>x.topic===t.id)
      const extra=row.optional.filter(x=>x.topic===t.id)
      if(!main.length&&!extra.length)continue
      const cell=p.locator('.skill-cell').nth(i)
      await cell.click()
      await p.locator('.skill-tasks a[href="#/route/'+row.date+'"]').waitFor()
      assert.equal(await cell.getAttribute('aria-pressed'),'true')
      const keys=await p.locator('.skill-tasks [data-task]').evaluateAll(nodes=>nodes.map(el=>el.dataset.task))
      assert.deepEqual(keys,[...main,...extra].map(x=>x.key))
      if(extra.length){
        const more=p.locator('.skill-tasks .optional')
        if(!await more.evaluate(e=>e.open))await more.locator('summary').click()
        await more.locator('.task').first().waitFor()
      }
      await widthOk(p,t.id+' '+row.date)
      count++
    }
  }
  await visit('3.5')
  await link(p,'Full day').click()
  await p.locator('.station[aria-pressed=true]').filter({hasText:'Release without downtime'}).waitFor()
  assert.equal(await p.locator('.day-picker select').inputValue(),'2026-12-21')
  await link(p,'By skill').click()
  await p.locator('.skill-main h2').waitFor()
  await p.locator('.skill-days button').nth(1).click()
  await p.locator('.skill-tasks [data-task="peer/peer-3.4-b"] .task').click()
  await p.locator('.following').waitFor()
  await peer(p,'peer-3.4-b')
  await p.locator('.following a[href="#/day/2026-12-20"]').click()
  await p.locator('.station-list').waitFor({state:'hidden'})
  await p.locator('.agenda').waitFor()
  assert.equal((await state(p)).done['peer/peer-3.4-b'].day,today)
  await route(p,'route/skills/3.4','.skill-main')
  await p.locator('.skill-days button').nth(1).click()
  await p.locator('.skill-tasks .complete[data-task="peer/peer-3.4-b"]').waitFor()
  await p.locator('.skill-evidence').getByText(/1 practical activity tried/).waitFor()
  await p.reload()
  await p.locator('.skill-main').waitFor()
  await link(p,'Pin an objective').click()
  await p.locator('.objectives-group').waitFor()
  await link(p,'See study days').first().click()
  await p.locator('.skill-main h2').waitFor()
  assert.equal(p.url().split('#/')[1],'route/skills/3.4')
  await link(p,'Read guide').click()
  await p.waitForURL(/#\/guide\/3\.4/)
  await widthOk(p,'linked guide')
  await route(p,'progress','.progress-overview')
  const topic=p.locator('.topic-detail').filter({hasText:'Pipeline authoring in YAML'})
  await topic.locator('summary').first().click()
  await topic.getByRole('link',{name:'See study days'}).click()
  await p.locator('.skill-main h2').waitFor()
  assert.equal(p.url().split('#/')[1],'route/skills/3.4')
  await p.clock.setSystemTime(new Date('2026-12-31T08:30:00+02:00'))
  await p.reload()
  await p.locator('.skill-main .note').getByText(/clear for the exam/).waitFor()
  assert.equal(await p.locator('.skill-days button').count(),0)
  await p.locator('.skill-evidence').getByText(/1 practical activity tried/).waitFor()
  await widthOk(p,'exam day')
  console.log(width+'px · '+topics.length+' skills · '+count+' dates · optional lists, ahead-of-plan activity, recall of progress, objective, guide, exam day')
}
try{
  for(const width of [1380,320]){
    const p=await env.tab({width,height:width===320?690:900,mobile:width===320,time})
    try{await check(p,width)}
    catch(e){await shot(p,'skills-problem-'+width,false);console.log(p.url());throw e}
    finally{await p.context().close()}
  }
  env.clean()
} finally{await env.close()}
