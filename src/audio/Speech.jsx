import React,{useEffect,useRef,useState} from 'react'
import {Pause,Play,Square,Volume2,SlidersHorizontal} from 'lucide-react'
import {createNarrator} from './narrator'
import {createDeviceReader,localEnglish,spokenParts} from './device.mjs'
import {useOffline} from '../base/offline'
import {IconButton,useApp} from '../base/ui'

// Only a positive selection starts speech synthesis. Keep the chosen option
// warm within a study session. Never send text, notes or recorded audio away.
const readers={}
let owner,currentClient,disposeAfter,preference
function instance(choice) {
  clearTimeout(disposeAfter)
  const hooks={
    say:value=>currentClient?.say(value),
    report:status=>currentClient?.report(status)
  }
  readers[choice]??=choice==='device'?createDeviceReader(hooks):createNarrator(hooks)
  return readers[choice]
}
function release(token) {
  if(owner!==token) return
  currentClient?.reader.cancel()
  owner=currentClient=null
}
function scheduleDisposal() {
  clearTimeout(disposeAfter)
  disposeAfter=setTimeout(()=>{
    if(owner) return
    for(const [id,player] of Object.entries(readers)) {
      player.dispose()
      delete readers[id]
    }
  },120000)
}
export default function Speech(props) {
  const {q,row,explain=false,story,passage}=props
  const {s}=useApp()
  const {info,online}=useOffline()
  const cached=!!info?.voice?.ready
  const ref=useRef(null)
  const [playing,say]=useState(false)
  const [paused,pause]=useState(false)
  const [message,report]=useState('')
  const [consent,show]=useState(false)
  const [voice,choose]=useState(null)
  const key=passage?.id||story?.id||q.id
  function stop(){
    release(ref.current)
    say(false)
    pause(false)
    report('')
    show(false)
    if(!owner) scheduleDisposal()
  }
  useEffect(()=>{
    const token=ref.current={}
    const listen=e=>{if(e.detail!==token)stop()}
    const load=()=>choose(localEnglish())
    load()
    show(false)
    report('')
    say(false)
    pause(false)
    window.addEventListener('sy:play',listen)
    window.speechSynthesis?.addEventListener?.('voiceschanged',load)
    return ()=>{
      window.removeEventListener('sy:play',listen)
      window.speechSynthesis?.removeEventListener?.('voiceschanged',load)
      release(token)
      scheduleDisposal()
    }
  },[key,explain])
  const label=passage?explain?'Listen to rule':passage.label:story?(explain?'Listen to takeaway':'Listen to brief'):explain?'Listen to explanation':'Read aloud'
  function run(choice) {
    show(false)
    pause(false)
    window.dispatchEvent(new CustomEvent('sy:play',{detail:ref.current}))
    if(currentClient) release(owner)
    const reader=instance(choice)
    const token=owner=ref.current
    preference=choice
    currentClient={say:value=>{
      say(value)
      if(!value) {
        owner=null
        pause(false)
        scheduleDisposal()
      }
    },report:text=>{
      if(!text||owner===token||!owner) report(text)
      if(!owner&&text) {preference=null;show(true)}
    },reader}
    const rate=s.profile.rate||1
    if(choice==='device') return reader.play(spokenParts(props),voice,rate)
    const clips=story||passage?[]:explain?[row.right?'correct':'incorrect']:['match','sequence'].includes(q.kind)?[]:['choose-'+q.correct.length]
    reader.play({clips,quiz:{id:key,theme:passage?.theme||(story?'briefings':q.form?'assessment-'+q.form:q.original?'extensions':q.topic),
      order:row?.order||[],selected:row?.answer?.filter(Number.isInteger)||[],explain}},rate)
  }
  function toggle() {
    if(playing) {
      if(paused) currentClient?.reader.resume()
      else currentClient?.reader.pause()
      pause(!paused)
      return
    }
    if(consent) {show(false);return}
    if(preference&&(preference!=='device'||voice)) run(preference)
    else show(true)
  }
  return <div className="speech">
    <div className="row wrap">
      <button className="link" onClick={toggle} aria-expanded={!playing?consent:undefined}>
        {playing?paused?<Play size={16}/>:<Pause size={16}/>:<Volume2 size={17}/>}{playing?paused?'Resume audio':'Pause audio':label}
      </button>
      {playing?<IconButton label="Stop audio" onClick={stop}><Square size={15}/></IconButton>:
        preference&&voice&&!consent?<IconButton label="Change voice" onClick={()=>show(true)}><SlidersHorizontal size={15}/></IconButton>:null}
    </div>
    {consent&&<div className="speech-consent stack tight">
      {voice&&<div><button className="link" onClick={()=>run('device')}>Use device voice</button>
        <small>{voice.name} · No download</small></div>}
      <div>
        <button className="link" disabled={!cached&&!online&&!readers.model} onClick={()=>run('model')}>Load voice and play</button>
        <small>{cached?'Voice saved on this device.':online?'Downloads about 108 MB for local narration.':'Save the voice in Settings while online.'} The first line can take a minute. Read any code on screen.</small>
      </div>
    </div>}
    {(message||paused)&&<small role="status">{paused?'Audio paused':message}</small>}
  </div>
}
