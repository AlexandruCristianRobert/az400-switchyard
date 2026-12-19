import React,{useEffect,useRef,useState} from 'react'
import {ArrowRight,ArrowUpRight,BookOpen,CalendarDays,Check,CloudDownload,Download,FileUp,FolderSync,HardDrive,Headphones,Settings2,SlidersHorizontal,ShieldCheck,Sun,Trash2,Volume2,X} from 'lucide-react'
import {useApp,Button,Heading,Note,Source,Dialog,Segments,AudioClip} from './ui'
import {formatDay,duration} from '../core/dates.mjs'
import {initial} from '../core/state.mjs'
import {official} from '../core/route.mjs'
import {rates,readBackup,previewImport,previousKey,maxBackup} from '../core/backup.mjs'
import {downloadProgress} from './download'
import './settings.css'
import Offline from './Offline.jsx'
const v1='https://alexandrucristianrobert.github.io/az400-cloudprep/'
function DataControls() {
  const {s,change,day,pace,recovery}=useApp()
  const ref=useRef(null)
  const expected=useRef(null)
  const [backup,preview]=useState(null)
  const [note,message]=useState(null)
  const [reading,load]=useState(false)
  const [erase,show]=useState(false)
  const [word,type]=useState('')
  function error(e) {
    message({type:'bad',text:e?.message||'Could not open this file. Your current progress has not changed.'})
  }
  function save(original=false) {
    try {
      downloadProgress(s,day,original?recovery:null)
      message({type:'good',text:original?'The unreadable file was copied as it was found. Keep it private for recovery.':'Backup prepared. Keep the downloaded JSON file private. It includes your notes, drafts and answers.'})
    }catch(e){error(e)}
  }
  async function inspect(file,local=false) {
    if(!file&&!local) return
    message(null)
    load(true)
    try{
      if(file&&file.size>maxBackup) throw Error('This file is larger than a Switchyard progress backup. Choose a progress JSON file under 5 MB.')
      const data=local?localStorage.getItem(previousKey):await file.text()
      if(local&&!data) throw Error('No CloudPrep progress found in this browser on this site. You can also use its exported JSON file.')
      const backup=readBackup(data,{browser:local,today:day})
      expected.current=s
      preview(backup)
    } catch (e){error(e)}
    finally{load(false);if(ref.current) ref.current.value=''}
  }
  const plan=backup?previewImport(s,backup,day):null
  function confirm() {
    const restore=plan.replace
    try {
      change(prev=>previewImport(prev,backup,day).state,{replace:restore,durable:true,expected:expected.current})
      if(restore)pace.stop()
      preview(null)
      message({type:'good',text:restore?'Restored the selected Switchyard backup.':'Imported missing CloudPrep results. Earlier Switchyard answers and the original app are unchanged.'})
    } catch(e){preview(null);change();error(e)}
  }
  const reset=()=>{
    if(word!=='RESET') return
    try {change(()=>initial(day),{replace:true,expected:expected.current})}
    catch(e){show(false);type('');change();error(e);return}
    pace.stop()
    show(false)
    type('')
    message({type:'good',text:'Cleared Switchyard progress in this browser.'})
  }
  return <section className="panel stack backups">
    <h2 className="row"><HardDrive size={23}/>Progress &amp; backups</h2>
    <p>Progress is stored in this browser on this site. Download a backup before moving to another device or clearing browsing data.</p>
    {recovery!==null&&<Note type="hint" title="Save the original file first">
      Restoring a Switchyard backup or clearing local progress will overwrite the unreadable file.
      <button className="link" onClick={()=>save(true)}><Download size={17}/>Download original file</button>
    </Note>}
    <div className="wrap">
      <Button onClick={()=>save()}><Download size={17}/>Download backup</Button>
      <input type="file" ref={ref} hidden accept=".json,application/json" aria-label="Study backup" onChange={e=>inspect(e.target.files[0])}/>
      <Button variant="secondary" disabled={reading} onClick={()=>ref.current.click()}><FileUp size={17}/>Import JSON</Button>
    </div>
    <hr/>
    <h3>Bring your CloudPrep progress</h3>
    <p>Preview matching question attempts, bookmarks, guides and recall cards. Only missing records are added. New investigations, rehearsals and labs stay independent.</p>
    <div className="wrap">
      <Button variant="secondary" disabled={reading} onClick={()=>inspect(null,true)}>Check this browser</Button>
      <Source url={v1}>Open CloudPrep</Source>
    </div>
    <small>Use the same browser and site as the earlier app, or import an exported CloudPrep progress file. Looking for data here never changes the original.</small>
    {note&&<Note type={note.type} role={note.type==='bad'?'alert':'status'}>{note.text}</Note>}
    {!!plan&&<Dialog title={plan.replace?'Restore Switchyard?':'Import from CloudPrep?'} close={()=>preview(null)}>
      <p>{plan.replace?'This will replace Switchyard progress in this browser, including drafts, the current plan and any unfinished session. Download your current backup first if you need it.':
        'Only missing entries are listed. Existing Switchyard answers, goals and notes will stay in place.'}</p>
      <dl className="import-summary">{plan.summary.map(([label,n])=>
        <div className="split" key={label}><dt>{label}</dt><dd>{n}</dd></div>)}</dl>
      {plan.replace&&plan.state.active?.deadline&&<Note type="hint">A timed paper keeps its original deadline. If time has expired it will be scored on restore.</Note>}
      {plan.replace&&s.active&&<Note type="hint">The open session “{s.active.title}” will be replaced.</Note>}
      {!plan.replace&&!plan.total&&<Note>No new compatible results were found.</Note>}
      <div className="wrap">
        <Button onClick={confirm} disabled={!plan.replace&&!plan.total}>{plan.replace?'Restore and replace':'Import missing results'}</Button>
        <Button variant="plain" onClick={()=>preview(null)}>Cancel</Button>
      </div>
    </Dialog>}
    <details className="clear-local">
      <summary>Clear local progress</summary>
      <p>Remove Switchyard results, notes, drafts, settings and the open session in this browser. Download a backup first if you may want them later.</p>
      <Button variant="negative" onClick={()=>{expected.current=s;type('');show(true)}}><Trash2 size={16}/>Reset Switchyard</Button>
    </details>
    {erase&&<Dialog title="Clear Switchyard progress?" close={()=>show(false)}>
      <p>This clears only Switchyard data in this browser. CloudPrep is separate. This cannot be undone without a backup.</p>
      <label>Type RESET to continue
        <input value={word} autoComplete="off" onChange={e=>type(e.target.value)}/>
      </label>
      <div className="wrap"><Button variant="negative" disabled={word!=='RESET'} onClick={reset}>Clear my progress</Button>
        <Button variant="plain" onClick={()=>show(false)}>Cancel</Button></div>
    </Dialog>}
  </section>
}

function Preferences(){
  const {s,change}=useApp()
  const update=patch=>change(prev=>({...prev,profile:{...prev.profile,...patch}}))
  return <section className="panel stack">
    <h2 className="row"><SlidersHorizontal size={22}/>Reading &amp; audio</h2>
    <label>Narration speed<select value={s.profile.rate} onChange={e=>update({rate:+e.target.value})}>
      {rates.map(n=><option value={n} key={n}>{n}×{n===1?' · Normal':''}</option>)}
    </select></label>
    <AudioClip label="Preview a recall card" src="./audio/3.4-0-prompt.mp3"/>
    <small>Speed applies when you start a clip. Guides and recall cards use recordings. For practice, choose a local English voice if your browser offers one or load the Switchyard voice (about 108 MB). Use the sliders beside Read aloud to switch voices.</small>
    <hr/>
    <label><input type="checkbox" checked={s.profile.large===true} onChange={e=>update({large:e.target.checked})}/>Larger text</label>
    <label><input type="checkbox" checked={s.profile.shortcuts!==false} onChange={e=>update({shortcuts:e.target.checked})}/>Single-key shortcuts</label>
    <small>Press <kbd>/</kbd> for search. In a question, use <kbd>1</kbd>–<kbd>6</kbd> to pick an option or <kbd>F</kbd> to flag it. Shortcuts pause inside editable fields.</small>
  </section>
}
export default function Settings(){
  const {s,modal,calendar}=useApp()
  return <>
    <Heading title="Settings" description="Adjust your goal, reading preferences and saved progress."/>
    <div className="wide-narrow">
      <div className="stack loose">
        <section className="panel stack">
          <h2 className="row"><CalendarDays size={23}/>Study plan</h2>
          <div className="stack tight">
            <div className="split wrap"><span>Exam target</span><strong>{s.profile.goal?formatDay(s.profile.goal,true,true):'Open schedule'}</strong></div>
            <div className="split wrap"><span>Daily time</span><strong>{duration(s.profile.minutes)}</strong></div>
            <div className="split wrap"><span>First topics</span><strong>{s.profile.priority==='pipelines'?'Pipelines, YAML and deployments':'Alternating domains'}</strong></div>
          </div>
          <div className="wrap">
            <Button onClick={()=>modal({kind:'date'})}>Edit study plan</Button>
            <Button href="#/route" variant="plain">View schedule<ArrowRight size={16}/></Button>
          </div>
        </section>
        <DataControls/>
        <Offline/>
      </div>
      <aside className="stack loose">
        <Preferences/>
        <section className="panel stack">
          <h3>Switchyard · AZ-400</h3>
          <p>Independent exam preparation. The study map uses the July 2026 skills outline. Confirm the current exam date and requirements with Microsoft.</p>
          <div className="stack tight">
            <Source url={official.guide}>Skills measured</Source>
            <Source url={official.exam}>Exam and scheduling</Source>
            <Source url={official.assessment}>Official practice assessment</Source>
          </div>
          <details>
            <summary>Privacy and credits</summary>
            <p>Answers, practice code and notes stay in browser storage unless you export them. Keep real secrets and customer data out of practice files.</p>
            <p>GitHub Pages serves the app files. External reference links open their own sites. No microphone or sign-in is needed to practise.</p>
            <p>Switchyard uses original exercises, illustrations created with OpenAI image generation, CodeMirror, Lucide icons, locally hosted typefaces and Kokoro speech. Some guides and practice material also appear in CloudPrep.</p>
            <div className="wrap">
              <Source url="./licenses/dependencies.txt">Software notices</Source>
              <Source url="./licenses/kokoro.txt">Kokoro and voice credits</Source>
              <Source url="./licenses/apache-2.0.txt">Apache license</Source>
            </div>
          </details>
        </section>
      </aside>
    </div>
  </>
}
