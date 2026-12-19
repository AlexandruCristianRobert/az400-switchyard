import {library} from './library.mjs'

// A deliberately small index of the exercise sources. Ranking uses titles,
// page headings and the verified search terms. No learner query leaves the app.
const clean=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,' ').trim()
const stop=new Set(['to','in','on','of','a','the','is','how','use','with','an','for','or','at'])
const stem=t=>t.length>4&&t.endsWith('s')?t.slice(0,-1):t
function words(s){
  return [...new Set(clean(s).split(' ').filter(x=>x&&!stop.has(x)).map(stem))]
}
const tokenScore=(query,tokens)=>tokens.includes(query)?1:query.length>2&&tokens.some(t=>t.startsWith(query))?0.6:0
const aliases={
  'audit-cache':'artifact Cache@2 cache file build dependency restore',
  'stage-verdict':'outputs isOutput dependencies stageDependencies pipeline stage condition',
  'hourly-overlap':'schedule cron batch trigger',
  'queue-input':'runtime parameters queue boolean variable',
  'pending-review':'approver approval check pause pending gate',
  'retry-scope':'rolling strategy retry deployment failed targets',
  'review-votes':'git pr pull requests policy invalidate changes approval rejection pusher reviewers',
  'slot-identity':'appservice application web apps slot sticky swap deployment identity settings',
  'board-state':'backlog work item category categories agile kanban boards resolved process workflow status',
  'vault-names':'secrets mapping variable group Azure DevOps library rotate rotation KeyVault',
  'availability-probe':'insights ApplicationInsights HTTP endpoint TLS SSL certificate header availability probe URL ping',
  'time-bucket':'Azure Monitor KQL kusto aggregate timestamp summarize bin datetime chart log analytics'
}
const byPage=library.map(x=>({x,
  title:words(x.page+' '+x.heading+' '+x.query),
  detail:words(x.summary+' '+x.find+' '+(aliases[x.id]||''))}))
export function searchLibrary(input=''){
  const tokens=words(input.slice(0,120))
  const hits=byPage.map(({x,title,detail})=>{
    const score=tokens.reduce((s,t)=>s+Math.max(tokenScore(t,title)*3,tokenScore(t,detail)),0)
    return {x,score}
  }).filter(x=>!tokens.length||x.score>0)
  return hits.sort((a,b)=>b.score-a.score||a.x.page.localeCompare(b.x.page)).map(h=>h.x)
}
