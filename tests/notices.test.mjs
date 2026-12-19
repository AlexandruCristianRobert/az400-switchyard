import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {notices} from '../scripts/notices.mjs'

test('Credits match all pinned runtime packages and are shipped with the app',async()=>{
  const read=f=>readFile(new URL('../public/licenses/'+f,import.meta.url),'utf8')
  const bundle=await read('dependencies.txt')
  assert.equal(bundle.replace(/\r\n/g,'\n'),await notices(),'Run node scripts/notices.mjs after updating dependencies')
  for(const name of ['react-dom','onnxruntime-web','yaml','@codemirror/view','@lezer/yaml','@fontsource-variable/dm-sans','lucide-react']){
    assert.ok(bundle.includes(name+' '),name)
  }
  assert.ok((await read('kokoro.txt')).includes('af_heart'))
  assert.ok((await read('apache-2.0.txt')).includes('Apache License'))
})
