import test from 'node:test'
import assert from 'node:assert/strict'
import {localEnglish,spokenParts,createDeviceReader} from '../src/audio/device.mjs'
import {questions} from '../src/core/questions.mjs'
import {incidents} from '../src/incidents/index.mjs'
import {peer} from '../src/assessment/peer.mjs'
import {shorts} from '../src/learn/objectives.mjs'

const voice={localService:true,name:'Supported voice',lang:'en-US'}
function fake(voices=[voice]) {
  const spoken=[],reports=[]
  class Utterance {constructor(text) {this.text=text}}
  const api={
    getVoices:()=>voices,speak(x){spoken.push(x);x.onstart()},
    paused:false,resume(){this.paused=false},pause(){this.paused=true},cancel(){this.canceled=true}
  }
  const browser={speechSynthesis:api,SpeechSynthesisUtterance:Utterance}
  const reader=createDeviceReader({say:v=>reports.push(v),report:text=>reports.push(text)},browser)
  return {api,spoken,reports,browser,reader}
}
test('Only an explicitly local English voice can be chosen',()=>{
  const unsupported=[{...voice,localService:false,default:true},{...voice,lang:'fr-FR'},{lang:'en-GB'},{...voice,lang:'enochian'}]
  assert.equal(localEnglish({}),null)
  assert.equal(localEnglish(fake(unsupported).browser),null)
  assert.equal(localEnglish(fake([...unsupported,voice]).browser),voice)
  const {reader,spoken,reports}=fake()
  reader.play(['Sample'],unsupported[0],1)
  assert.equal(spoken.length,0)
  assert.match(reports.at(-1),/unavailable/)
})
test('Pausing with a pending utterance does not skip or replay it',()=>{
  const {reader,spoken,api,reports}=fake()
  reader.play(['First','Second','Third'],voice,.8)
  assert.ok(reports.includes('Device voice · 1 of 3'))
  assert.equal(spoken[0].rate,.8)
  assert.equal(spoken[0].voice,voice)
  reader.pause()
  assert.equal(api.paused,true)
  spoken[0].onend()
  assert.equal(spoken.length,1)
  reader.resume()
  assert.equal(spoken[1].text,'Second')
  spoken[1].onend()
  const pending=spoken[2].onend
  reader.cancel()
  pending()
  assert.equal(spoken.length,3)
  assert.equal(api.canceled,true)
  reader.play(['Replacement'],voice,1)
  pending()
  spoken.at(-1).onend()
  assert.equal(spoken.length,4)
  assert.deepEqual(reports.slice(-2),[false,''])
})
test('All questions and prompts fit short device-voice utterances',()=>{
  function check(parts) {
    assert.ok(parts.length>0)
    assert.ok(parts.every(s=>s.trim()===s&&s.length>0&&s.length<=145),parts.join(' '))
  }
  for(const q of Object.values(questions)) {
    const row={answer:[],order:q.options.map((o,i)=>i).reverse(),right:false}
    check(spokenParts({q,row}))
    check(spokenParts({q,row,explain:true}))
  }
  for(const story of incidents) {
    check(spokenParts({story}))
    check(spokenParts({story,explain:true}))
  }
  for(const text of [...shorts.flatMap(s=>[s.example,s.rule]),...peer.flatMap(s=>[s.comment,s.rule])]) check(spokenParts({passage:{text}}))
})
test('No key or feedback is spoken before a learner asks for the explanation',()=>{
  const q={kind:'single',context:'A remote repository.',prompt:'Choose the tool.',rule:'Solution.',options:[{label:'Pine'},{label:'Frost',feedback:'Wrong because…'}],correct:[0]}
  const row={order:[1,0],answer:[1]}
  const audio=spokenParts({q,row}).join(' ')
  assert.match(audio,/A\. Frost B\. Pine/)
  assert.doesNotMatch(audio,/Solution|Wrong/)
  assert.match(spokenParts({q,row,explain:true}).join(' '),/Solution.*A\. Wrong/)
})
