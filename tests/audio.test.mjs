import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,statSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {items} from '../src/assessment/index.mjs'
import {extensions} from '../src/extensions/index.mjs'
import {incidents} from '../src/incidents/index.mjs'
import {peer} from '../src/assessment/peer.mjs'
import {shorts} from '../src/learn/objectives.mjs'
import {topics,lessonBy,questions,extra} from '../src/core/questions.mjs'
const data=k=>JSON.parse(readFileSync('public/audio/'+k+'.json','utf8'))
const digest=value=>createHash('sha256').update(JSON.stringify(value)).digest('hex')
const terms=x=>Array.isArray(x)&&x.length>0&&x.every(y=>typeof y==='string'&&Buffer.from(y,'base64').length>0&&Buffer.from(y,'base64').length<510)
test('Generated narration matches all current authored assessment, briefing and lesson text',()=>{
  const index=data('voice-index')
  assert.equal(digest(items),index.assessment,'Run scripts/phonemes.py to realign the voice with changed assessment text')
  assert.equal(digest(extensions),index.extensions,'Run scripts/phonemes.py to align matched practice with the recording script')
  assert.equal(digest(incidents.map(s=>[s.id,s.brief,s.stakes,s.rule])),index.briefings)
  assert.equal(digest(shorts.map(x=>[x.id,x.example,x.rule])),index.shorts)
  assert.equal(digest(peer.map(x=>[x.id,x.comment,x.rule])),index.proposals)
})
test('Every exercise supports a prompt and explanation as well as a unique voice for shuffled choices',()=>{
  let total=0
  for(const name of ['briefings','short-lessons','proposals','assessment-placement','assessment-a','assessment-b','extensions',...topics.map(t=>t.id)]) {
    const group=data(name)
    for(const [id,q] of Object.entries(group)) {
      assert.ok(terms(q.q)&&terms(q.e),id)
      if(!['briefings','proposals','short-lessons'].includes(name)) {
        const original=questions[id]
        assert.ok(original,id)
        assert.equal(q.o.length,original.options.length,id)
        assert.ok(q.o.every(terms),id)
        assert.equal(new Set(q.o.map(x=>JSON.stringify(x))).size,q.o.length,id)
        total++
      }
    }
  }
  assert.equal(total,Object.keys(questions).length)
})
test('All 19 guides and 77 recall cards have a local audio file for each part',()=>{
  const file=stem=>assert.ok(statSync('public/audio/'+stem+'.mp3').size>350,stem)
  let n=0
  for(const l of Object.values(lessonBy)) {
    file(l.theme)
    for(const [i,card] of l.recall.entries()){
      file(l.theme+'-'+i+'-prompt')
      file(l.theme+'-'+i+'-answer')
      n++
    }
  }
  assert.equal(n,77)
  for(const stem of ['correct','incorrect','choose-1','choose-2','choose-3',...'ABCDEF'.split('').map(l=>'option-'+l)]) file(stem)
})
