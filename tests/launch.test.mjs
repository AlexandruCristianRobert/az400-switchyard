import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {formatDay} from '../src/core/dates.mjs'
import {scenes} from '../src/core/route.mjs'
import {groupFor} from '../scripts/offline.mjs'

const file=name=>readFile(new URL('../'+name,import.meta.url))
test('All four calendar label styles preserve the civil day when reused',()=>{
  const examples=[
    ['2026-12-19','19 Dec','Sat'],
    ['2026-12-31','31 Dec','Thu'],
    ['2027-01-01','1 Jan','Fri'],
    ['2024-02-29','29 Feb','Thu'],
    ['2026-10-25','25 Oct','Sun']
  ]
  for(const [date,short,weekday] of examples){
    const original=new Date(date+'T12:00:00Z')
    const expected=options=>original.toLocaleDateString('en-GB',{...options,day:'numeric',month:'short',timeZone:'UTC'})
    assert.equal(formatDay(date),short)
    assert.equal(formatDay(date,true),expected({weekday:'short'}))
    assert.ok(formatDay(date,true).startsWith(weekday))
    assert.equal(formatDay(date,false,true),expected({year:'numeric'}))
    assert.equal(formatDay(date,true,true),expected({weekday:'short',year:'numeric'}))
  }
  assert.equal(formatDay('not-a-date'),'Invalid Date')
})
test('The opening screen preloads only the two local text faces it uses before the first question',async()=>{
  const html=String(await file('index.html'))
  const css=String(await file('src/base/system.css'))
  const fonts=[...html.matchAll(/<link[^>]+rel="preload"[^>]+href="\.\/node_modules\/([^"]+)"[^>]+as="font"[^>]*>/g)]
  assert.equal(fonts.length,2)
  assert.equal(new Set(fonts.map(x=>x[1])).size,2)
  for(const [link,path] of fonts){
    assert.ok(css.includes(path))
    assert.match(link,/crossorigin/)
    assert.equal((await file('node_modules/'+path)).toString('ascii',0,4),'wOF2')
  }
})
test('Every travel poster has a lighter phone rendition and a full-size version in the offline core',async()=>{
  const dimensions=bytes=>{
    assert.equal(bytes.toString('ascii',8,16),'WEBPVP8X')
    return [bytes.readUIntLE(24,3)+1,bytes.readUIntLE(27,3)+1]
  }
  const names=new Set([...scenes.map(scene=>scene.art),'viaduct','lake','snow','night','depot'])
  for(const art of names){
    const path='images/'+art
    const [normal,small]=await Promise.all(['.webp','-1120.webp'].map(suffix=>{
      assert.equal(groupFor(path+suffix),'core')
      return file('public/'+path+suffix)
    }))
    const [w,h]=dimensions(normal),[sw,sh]=dimensions(small)
    assert.equal(w,art==='viaduct'?2098:2100)
    assert.equal(sw,1120)
    assert.equal(sh,Math.round(h*sw/w))
    assert.ok(small.length<normal.length)
  }
})
