/** The browser must positively identify a local English voice. There is no
 * fallback to an unspecified service, and arbitrary user text is never read. */
export function localEnglish(browser=globalThis) {
  try {
    if(!browser.SpeechSynthesisUtterance) return null
    const voices=browser.speechSynthesis?.getVoices().filter(v=>v.localService===true&&/^en([-_]|$)/i.test(v.lang))||[]
    return voices.find(v=>v.default)||voices.find(v=>/^en[-_]US/i.test(v.lang))||voices[0]||null
  } catch {return null}
}

const speakable=text=>text.replaceAll(String.fromCharCode(96),'').replace(/→/g,', then ')
  .replace(/\bYAML\b/gi,'yammel').replace(/\bCI\/CD\b/g,'C I and C D').replace(/\b(PR|CI|CD|KQL|OIDC|SDK|AKS|PAT|JWT|API|VM|CLI|LFS|HTTP|SLA)\b/g,x=>x.split('').join(' '))
  .replace(/\bDevOps\b/g,'Dev Ops').replace(/\bGitHub\b/g,'Git Hub').replace(/\bdependsOn\b/g,'depends on')
  .replace(/\s+/g,' ').trim()

function phrase(text) {
  // Many engines truncate long utterances. Prefer real sentence breaks.
  const parts=[]
  let words=speakable(text)
  while(words.length>145) {
    const prefix=words.slice(0,141)
    let split=Math.max(...['. ','? ','! ', ', '].map(c=>prefix.lastIndexOf(c)))
    if(split<25) split=prefix.lastIndexOf(' ')
    const at=split>0?split+1:140
    parts.push(words.slice(0,at).trim())
    words=words.slice(at).trim()
  }
  if(words) parts.push(words)
  return parts
}

export function spokenParts({q,row,story,passage,explain}) {
  if(story) return (explain?[story.rule]:[story.brief,story.stakes]).flatMap(phrase)
  if(passage) return phrase(passage.text)
  const {order,answer}=row
  const label=i=>String.fromCharCode(65+i)+'. '
  if(explain) {
    const parts=[row.right?'Correct.':'Review this one.',q.rule]
    order.forEach((value,i)=>{
      const option=q.options[value]
      if(answer.includes(value)&&!q.correct.includes(value)&&option.feedback) parts.push(label(i)+option.feedback)
    })
    return parts.flatMap(phrase)
  }
  const action=q.kind==='sequence'?'Put the steps in order.':q.kind==='match'?'Match each prompt to one option.':'Choose '+q.correct.length+'.'
  const parts=[q.context,q.prompt,q.exhibit?'Use the exhibit on screen.':'',action]
  if(q.kind==='match') parts.push(...q.rows.map((r,i)=>'Prompt '+(i+1)+'. '+r))
  order.forEach((value,i)=>parts.push(label(i)+q.options[value].label))
  return parts.filter(Boolean).flatMap(phrase)
}

export function createDeviceReader({say,report},browser=globalThis) {
  const synth=browser.speechSynthesis
  let stopped=true,paused=false,token,active,resumeNext
  function cancel(){
    if(stopped) return
    token=null
    if(active) active.onend=active.onerror=active.onstart=null
    stopped=true
    resumeNext=null
    active=null
    synth?.cancel()
    if(paused&&synth?.paused) synth.resume()
    paused=false
  }
  function play(parts,voice,rate) {
    cancel()
    const serial=token={}
    stopped=false
    let index=0
    const fail=()=>{
      if(token!==serial) return
      cancel()
      say(false)
      report('Your device voice is unavailable. Try the downloaded voice instead.')
    }
    function next(){
      if(serial!==token||stopped) return
      if(index===parts.length) {
        active=null
        stopped=true
        token=null
        say(false)
        report('')
        return
      }
      if(paused) {resumeNext=next;return}
      if(!voice?.localService||!synth) return fail()
      try {
        const part=new browser.SpeechSynthesisUtterance(parts[index++])
        part.voice=voice
        part.lang=voice.lang
        part.rate=rate
        part.onend=()=>{if(token===serial&&active===part) {active=null;next()}}
        part.onerror=event=>{if(token===serial&&active===part)fail()}
        part.onstart=()=>{if(token===serial&&active===part)report('Device voice · '+index+' of '+parts.length)}
        active=part
        synth.speak(part)
      } catch {fail()}
    }
    say(true)
    report('Starting your device voice…')
    next()
  }
  return {play,cancel,pause(){
    if(stopped) return
    paused=true
    synth.pause()
  },resume(){
    if(stopped) return
    paused=false
    const next=resumeNext
    resumeNext=null
    synth.resume()
    next?.()
  },dispose:cancel}
}
