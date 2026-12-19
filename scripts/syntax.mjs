import assert from 'node:assert/strict'
import {harness,state,button,link,route,shot,widthOk} from './qa.mjs'
import {contrasts} from '../src/dialect/examples.mjs'
import {draftFor} from '../src/dialect/progress.mjs'
import {side,syntaxKey,syntaxSummary,decks} from '../src/dialect/model.mjs'
import {readBackup,pack} from '../src/core/backup.mjs'

const date='2026-12-19',time=date+'T07:15:00Z'
const env=await harness({port:4855})
const restore=s=>readBackup(pack(s)).state
let p
async function scenario(width){
  p=await env.tab({width,height:width>500?922:680,time,mobile:width<500})
  await env.open(p,'labs/syntax','.dialect-lead')
  if(width<500){
    await route(p,'settings')
    await p.getByLabel('Larger text',{exact:false}).check()
    await route(p,'labs/syntax','.dialect-lead')
  }
  await widthOk(p,'pair menu')
  const search=p.getByLabel('Find a YAML pair')
  await search.fill('dependsOn')
  const single=p.locator('.dialect-entries a')
  assert.equal(await single.count(),1)
  await single.click()
  await p.locator('.dialect-guide').waitFor()
  assert.equal(await p.locator('.dialect-file mark').count(),2)
  assert.equal(Object.keys((await state(p)).syntax).length,0)
  for(const item of contrasts){
    await route(p,'syntax/see/'+item.id,'.dialect-guide')
    assert.equal(await p.locator('h1').innerText(),item.title,item.id)
    assert.equal(await p.locator('.dialect-guide a').count(),2)
    assert.deepEqual(await p.locator('.dialect-file mark').allTextContents(),[item.azure.answer,item.github.answer])
    await widthOk(p,item.id+' reference')
  }
  const seen=new Set()
  for(const deck of decks){
    await route(p,'labs/syntax','.dialect-lead')
    await p.locator('a[href="#/syntax/'+deck.id+'"]').last().click()
    for(let n=0;n<(deck.id==='mix'?1:2);n++){
      if(n)await button(p,'Practise another round').click()
      for(let i=0;i<6;i++){
        const input=p.locator('#missing')
        await input.waitFor()
        const d=draftFor(restore(await state(p)),deck.id,date)
        assert.equal(d.index,i)
        const key=d.order[i]
        if(deck.id!=='mix')assert.ok(!seen.has(key),key)
        if(deck.id==='mix'&&i<3)assert.ok(seen.has(key))
        seen.add(key)
        const {item,dest,source}=side(key)
        const other=item[source][0]
        const problem=deck.id==='jobs'&&!n&&i<3
        assert.equal(await p.locator('.dialect-file mark').innerText(),other)
        assert.equal(await p.locator('.yaml-hole').count(),1)
        await widthOk(p,key+' before')
        if(problem&&i===1)await button(p,'First character').click()
        const target=item[dest]
        const expected=target[width>500&&target.length>1?1:0]
        if(problem&&i===2)await button(p,'Show me').click()
        else{
          await input.fill(problem&&i===0?other:expected)
          if(i===1){
            const saved=restore(await state(p))
            await p.reload()
            await input.waitFor()
            assert.equal(await input.inputValue(),expected)
            assert.deepEqual((await state(p)).drafts[syntaxKey(deck.id)],saved.drafts[syntaxKey(deck.id)])
          }
          if(i%2===0)await input.press('Enter')
          else await button(p,'Check answer').click()
        }
        await p.locator('.spelling-feedback').waitFor()
        if(i===0&&deck.id==='jobs'&&!n){
          await p.reload()
          await p.locator('.spelling-feedback').waitFor()
          assert.match(await p.locator('.syntax-verdict').innerText(),/spelling/)
          await shot(p,'syntax-response-'+width)
        }
        assert.equal(await p.locator('.yaml-hole').count(),0)
        assert.equal(restore(await state(p)).syntax[key].right,!problem,key)
        assert.equal(await p.locator('.dialect-file mark').count(),2)
        await widthOk(p,key+' after')
        await button(p,i===5?'See round results':'Next pair').click()
      }
      await p.locator('.syntax-record').first().waitFor()
      await widthOk(p,'results')
      const score=restore(await state(p)).done['syntax/'+deck.id]
      assert.equal(score.hits,deck.id==='jobs'&&!n?3:6)
      assert.equal(score.rounds,n+1)
      if(deck.id==='jobs'&&!n){
        await shot(p,'syntax-score-'+width)
        await route(p,'review')
        await p.getByText('3 YAML entries due',{exact:true}).waitFor()
        await widthOk(p,'YAML review')
        await route(p,'recap')
        await p.getByText('YAML entries',{exact:true}).waitFor()
        await p.getByText(/YAML to revisit/).first().waitFor()
        await widthOk(p,'YAML recap')
        await route(p,'progress','.progress-overview')
        await p.getByText('YAML pairs · 3 of 48 correct without help',{exact:true}).waitFor()
        await widthOk(p,'YAML progress')
        await route(p,'syntax/jobs','.syntax-record')
      }
    }
  }
  const saved=restore(await state(p))
  assert.equal(syntaxSummary(saved,date).tried,48)
  assert.equal(syntaxSummary(saved,date).retained,0)
  assert.equal(syntaxSummary(saved,date).missed,0)
  assert.equal(saved.done['syntax/jobs'].firstHits,3)
  assert.equal(saved.history.length,0)
  assert.equal(Object.keys(saved.records).length,0)
  assert.equal(seen.size,48)
  env.clean()
  console.log('PASS '+width+' all 24 pairs, both directions, 3 misses, mixed repair, resumed input, 54 scored answers with separate records')
  await p.context().close()
}
try{
  for(const w of [1350,320])await scenario(w)
}catch(e){
  if(p&&!p.isClosed()){
    console.log(p.url(),(await p.locator('main').innerText({timeout:1500}).catch(()=>'' )).slice(0,600),env.errors)
    await shot(p,'syntax-error',false)
  }
  throw e
} finally{await env.close()}
