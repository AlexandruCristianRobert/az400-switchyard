import assert from 'node:assert/strict'
import {harness,button,state,route,replaceCode,shot,widthOk} from './qa.mjs'
import {pack,readBackup} from '../src/core/backup.mjs'
import {storageKey} from '../src/core/state.mjs'
import {practiceQueue} from '../src/core/practicals.mjs'
import {exercises} from '../src/author/content.mjs'

const env=await harness({port:4881})
const time='2026-12-19T13:00:00+02:00'
const check=s=>assert.deepEqual(readBackup(pack(s)).state,s)
let p
const click=text=>button(p,text).click()
try {
  for(const mobile of [false,true]){
    const width=mobile?320:1380
    p=await env.tab({width,height:mobile?714:990,mobile,time})
    await env.open(p,'labs/write','.write-lead')
    if(mobile){
      await p.evaluate(k=>{
        const s=JSON.parse(localStorage.getItem(k))
        s.profile.large=true
        localStorage.setItem(k,JSON.stringify(s))
      },storageKey)
      await p.reload()
      await p.locator('.write-lead').waitFor()
    }
    await widthOk(p,'writing menu')
    for(const lesson of exercises){
      const {id,guided,independent}=lesson
      const key='write/'+id
      await route(p,'labs/write','.write-lead')
      await p.locator('.lab-list a[href="#/'+key+'"]').click()
      for(let i=0;i<3;i++){
        await p.locator('.write-goal[aria-pressed=true]').waitFor()
        const step=lesson.example.walk[i]
        assert.ok((await p.locator('.write-tip').textContent()).includes(step.body.replace(/\x60/g,'')))
        assert.equal(await p.locator('.code-line.highlighted').count(),step.lines.length)
        await widthOk(p,id+' tour '+i)
        await click(i===2?'Complete the file':'Next part')
      }
      await p.locator('.cm-content').waitFor()
      await click('Show code above the editor')
      await p.locator('.writing-example .code-line').first().waitFor()
      await widthOk(p,id+' inline example')
      await click('Hide code example')
      await click('Check YAML')
      await p.locator('.write-error').waitFor()
      await p.locator('.write-error button').click()
      assert.equal(await p.locator('.cm-content').evaluate(el=>document.activeElement===el),true)
      const cursor=()=>p.locator('.cm-content').evaluate(el=>{
        const range=document.createRange()
        range.selectNodeContents(el)
        const {focusNode,focusOffset}=window.getSelection()
        if(!focusNode||!el.contains(focusNode))return -1
        range.setEnd(focusNode,focusOffset)
        return range.toString().length
      })
      const before=await cursor()
      assert.ok(before>=0)
      await click('Read example')
      await p.locator('.writing-guide summary').click()
      assert.equal(await p.locator('.writing-guide .write-tip').count(),3)
      for(const part of lesson.example.walk){
        assert.ok((await p.locator('.writing-guide').textContent()).includes(part.body.replace(/\x60/g,'')))
      }
      await widthOk(p,id+' example walkthrough')
      await click('Return to my file')
      await p.waitForFunction(()=>{
        const el=document.querySelector('.cm-content')
        const {top,bottom}=el.getBoundingClientRect()
        return document.activeElement===el&&bottom>40&&top<innerHeight-100
      })
      assert.equal(await cursor(),before)
      await click(/Get a hint/)
      await widthOk(p,id+' first error')
      if(id==='environment'||id==='pool')await shot(p,'write-'+id+'-'+width)
      await replaceCode(p,guided.solution)
      await p.keyboard.press('Control+Enter')
      await p.locator('.writing-guided-done').waitFor()
      await click('Open a blank editor')
      await p.locator('.cm-content').waitFor()
      assert.equal(await p.locator('.writing-example').count(),0)
      const current=await state(p)
      assert.equal(current.drafts[key].independent.text,'')
      assert.equal(current.done[key],undefined)
      await click('Insert -')
      assert.equal((await state(p)).drafts[key].independent.text,'- ')
      await click('Undo last edit')
      assert.equal((await state(p)).drafts[key].independent.text,'')
      if(id==='rolling'){
        const example='    postRouteTraffic:'
        await replaceCode(p,example)
        await p.keyboard.press('Enter')
        const keyboard=(await state(p)).drafts[key].independent.text
        assert.ok(keyboard.startsWith(example+'\n    '))
        await replaceCode(p,example)
        await click('Insert New line')
        assert.equal((await state(p)).drafts[key].independent.text,keyboard)
      }
      await replaceCode(p,guided.solution)
      await click('Check YAML')
      await p.locator('.write-error').waitFor()
      await widthOk(p,id+' independent error')
      const failed=await state(p)
      check(failed)
      if(id==='environment'){
        await p.reload()
        await p.locator('.write-error').waitFor()
        assert.deepEqual((await state(p)).drafts,failed.drafts)
        await click('Read example')
        await click('Show example')
        await click('Return to my file')
        await click('View a working answer')
        await click('Show answer')
        await click('Return to my file')
        await click('Clear file')
        await button(p.locator('dialog'),'Clear file').click()
      }
      await replaceCode(p,independent.solution)
      await click('Check YAML')
      await p.locator('.writing-complete .next').waitFor()
      const s=await state(p)
      check(s)
      assert.equal(s.done[key].assisted,id==='environment')
      assert.equal(s.done[key].guidedHelp,true)
      if(!s.done[key].assisted&&s.done[key].attempts>1)await p.getByText('You fixed the file after feedback',{exact:true}).waitFor()
      await widthOk(p,key+' done')
      if(id==='environment'){
        assert.equal(practiceQueue(s)[0].key,key)
        await click('Try the blank file again')
        await click('Try from memory')
        await p.locator('.cm-content').waitFor()
        assert.equal((await state(p)).drafts[key].independent.text,'')
        await replaceCode(p,independent.solution)
        await click('Check YAML')
        await p.locator('.writing-complete').waitFor()
        const retry=await state(p)
        assert.equal(retry.done[key].firstAssisted,true)
        assert.equal(retry.done[key].assisted,false)
        assert.deepEqual(practiceQueue(retry),[])
        check(retry)
      }
      console.log(width,id,'PASS, partial and blank, targeted line feedback plus keyboard and touch edits')
      env.clean()
    }
    await p.context().close()
  }
} catch(e) {
  if(p&&!p.isClosed())await shot(p,'writing-failure',false)
  throw e
} finally {
  await env.close()
}
