// Learners report their own reason. A low score or an elapsed interval
// alone is not enough evidence for the app to assign a cause.
export const causes={
  clue:{label:'Missed a constraint',action:'Before comparing options, say which requirement would make an otherwise good answer fail.'},
  product:{label:'Mixed up tools',action:'Name the platform and the resource that owns the setting. Then explain why the closest alternative cannot enforce it.'},
  rule:{label:'Forgot the rule',action:'Close the explanation. State the condition, the expected behavior and one exception. Check again tomorrow.'},
  yaml:{label:'Misread YAML',action:'Trace one path at a time. Mark the trigger, which jobs can start, and when each expression gets its value.'},
  time:{label:'Ran out of time',action:'Try a first pass with the pace guide. Flag a slow decision and return to it after every question has an answer.'}
}
export const validCause=id=>typeof id==='string'&&Object.hasOwn(causes,id)
export const reflective=row=>!row.right||row.flag||(row.confidence!=null&&row.confidence<2)
export function setCause(s,report,id,cause){
  const result=s.history.find(h=>h.id===report&&h.deadline)
  const row=result?.rows.find(r=>r.id===id)
  if(!row||!reflective(row)||cause!==null&&!validCause(cause))return s
  const next={...row}
  if(cause===null)delete next.cause
  else next.cause=cause
  const updated={...result,rows:result.rows.map(r=>r===row?next:r)}
  return {...s,history:s.history.map(h=>h===result?updated:h)}
}
