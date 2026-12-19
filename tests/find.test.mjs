import test from 'node:test'
import assert from 'node:assert/strict'
import {index,findActivities,groups} from '../src/base/find.mjs'
import {glossary} from '../src/incidents/glossary.mjs'
import {termBySlug,termSlug} from '../src/learn/term-links.mjs'
import {objectives} from '../src/assessment/objectives.mjs'
import {questions,topics,forms} from '../src/core/planner.mjs'

test('Search links cover the entire standalone collection without exposing fresh papers, starting questions, cases or reserved examples',()=>{
  const links=index.map(row=>row.path)
  assert.equal(links.length,new Set(links).size)
  assert.ok(links.length>=730)
  assert.ok(index.every(x=>x.title&&x.category&&groups.includes(x.group)&&!x.all.includes('undefined')))
  assert.ok(index.every(x=>/^[a-z0-9._/-]+$/.test(x.path)))
  for(const q of Object.values(questions)){
    const path='practice/item/'+q.id
    assert.equal(links.includes(path),q.group==='library',q.id)
    if(q.group==='library')assert.ok(findActivities(q.concept,'Practice').slice(0,3).some(x=>x.path===path),q.id)
  }
  for(const id of Object.values(forms).flat())assert.ok(!links.includes('practice/item/'+id))
  for(const group of groups.slice(1)){
    assert.ok(findActivities('',group).length)
    assert.ok(findActivities('',group).every(r=>r.group===group))
  }
  assert.equal(findActivities().length,10)
})
test('Every name, alias, numeric objective ID and vocabulary link returns its own item',()=>{
  assert.equal(termBySlug.size,glossary.length)
  for(const entry of glossary){
    const path='learn/terms/'+termSlug(entry.term)
    assert.equal(termBySlug.get(termSlug(entry.term)),entry)
    assert.equal(findActivities(entry.term)[0]?.path,path,entry.term)
    for(const alias of entry.aliases){
      assert.ok(findActivities(alias,'Terms').slice(0,3).some(x=>x.path===path),alias)
    }
  }
  for(const objective of objectives)assert.ok(findActivities(objective.id).some(x=>x.path==='objectives/'+objective.id))
  for(const t of topics)assert.equal(findActivities(t.id)[0].path,'guide/'+t.id)
  assert.ok(findActivities('3.4').every(x=>x.category.includes('3.4')))
  assert.equal(findActivities('3.4-08')[0].path,'objectives/3.4-08')
})
test('Practical queries include syntax, acronyms, punctuation and ordinary words',()=>{
  for(const [phrase,path,filter] of [
    ['${{ variables.name }}','learn/terms/term-template-expression'],
    ['$(Build.BuildId)','learn/terms/term-macro-syntax'],
    ["$[variables['key']]","learn/terms/term-runtime-expression"],
    ['KQL','learn/terms/term-kusto-query-language'],['OIDC','learn/terms/term-workload-identity-federation'],
    ['RBAC','learn/terms/term-role-based-access-control'],['Matrix','practice/item/cp-matrix-finish'],
    ['needs','lab/gh-needs'],['depends on','lab/join','Labs'],['GITHUB_OUTPUT','lab/gh-output','Labs'],
    ['fail-fast','practice/item/cp-matrix-finish'],['download current','write/download'],
    ['slot swap','slot','Labs'],['canary','rollout','Labs'],['video KQL','video/failed-requests','Learn']
  ])assert.equal(findActivities(phrase,filter)[0]?.path,path,phrase)
  assert.deepEqual(findActivities('🐇!'),[])
  assert.deepEqual(findActivities('  GÍTHUB  ACTions '),findActivities('gh actions'))
  assert.deepEqual(findActivities('x'.repeat(100000)),[])
})
