// Check the fixed December 2026 worksheet with a clean Chrome profile.
// Use the actual PDF links offline, substituting only the preview origin.
import {readFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
import {harness,link,route,shot,widthOk} from './qa.mjs'

const file='december-practice.pdf'
const expected=await readFile('public/'+file)
const raw=expected.toString('latin1')
assert.ok(raw.startsWith('%PDF-'))
assert.equal(raw.match(/\/FT \/Btn/g)?.length,13)
assert.equal(raw.match(/\/FT \/Tx/g)?.length,4)
// This edition uses plain literal strings for its annotation URLs.
const links=Array.from(raw.matchAll(/\/URI \(([^)]+)\)/g),m=>m[1])
const root='https://alexandrucristianrobert.github.io/az400-switchyard/#/'
assert.equal(links.length,24)
assert.ok(links.every(u=>u.startsWith(root)||u.startsWith('https://learn.microsoft.com/en-us/')))
const paths=new Set(links.filter(u=>u.startsWith(root)).map(u=>u.slice(root.length)))
assert.equal(paths.size,16)
const env=await harness({port:4907})
try {
  const p=await env.tab({width:320,height:703,mobile:true,serviceWorkers:'allow'})
  await env.open(p,'settings','.offline-panel')
  await p.locator('.offline-panel .note.good').waitFor({timeout:180000})
  await p.waitForFunction(()=>navigator.serviceWorker.controller?.state==='activated')
  await p.getByRole('checkbox',{name:'Larger text'}).check()
  const response=await p.request.get(new URL(file,env.url).href)
  assert.equal(response.status(),200)
  assert.match(response.headers()['content-type'],/application\/pdf/)
  assert.equal(Buffer.compare(await response.body(),expected),0,'Online worksheet differs from source')
  await p.context().setOffline(true)
  await route(p,'route','.landscape')
  const download=link(p,'December worksheet (PDF)')
  await download.scrollIntoViewIfNeeded()
  await widthOk(p,'date plan on a narrow phone')
  await shot(p,'worksheet-download',false)
  const [dl]=await Promise.all([p.waitForEvent('download'),download.click()])
  assert.equal(await dl.failure(),null)
  assert.equal(dl.suggestedFilename(),'Switchyard-December.pdf')
  assert.equal(Buffer.compare(await readFile(await dl.path()),expected),0,'Different worksheet downloaded offline')
  console.log('Online and offline copies match · '+expected.length+' bytes')
  for(const path of paths){
    await p.goto('about:blank')
    await env.open(p,path)
    const title=(await p.locator('main h1').first().innerText()).trim()
    assert.ok(title&&!/unavailable|not found|could not open|page missing|reopen switchyard/i.test(title),path+' · '+title)
    await widthOk(p,path)
    console.log('#/'+path+' · '+title.replaceAll('\n',' '))
  }
  env.clean()
  console.log('PASS 17 fields, 24 links, 16 unique in-app destinations with the network disabled.')
} finally {
  await env.close()
}
