import React,{useEffect} from 'react'
import {ArrowRight,Check,CloudDownload,Download,Headphones,MonitorDown,Video,WifiOff,RotateCcw} from 'lucide-react'
import {Button,Meter,Note,useApp} from './ui'
import {useOffline,changePack,inspectOffline,updateApp,installApp} from './offline.js'

const size=bytes=>bytes>=1000000?(bytes/1000000).toFixed(1)+' MB':Math.ceil(bytes/1000)+' KB'
const packs=[
  ['media','Recordings','Narrated guides, recall prompts and videos.',Video],
  ['voice','Read-aloud voice','Local speech for questions, short lessons, proposals and investigations.',Headphones]
]

export function OfflineNotice() {
  const {s,storageError}=useApp()
  const {online,status,update,busy}=useOffline()
  if(!online) return <Note role="status" title="You’re offline" type="hint">
    {status==='ready'?'Lessons, labs and practice are available. Use a device voice or your saved media.':'Some lessons or media may need a connection.'}
    {' '}<a href="#/settings">Offline study</a>
  </Note>
  if(update&&!s.active&&!busy&&!storageError) return <div className="following split wrap">
    <strong>A new version of Switchyard is ready.</strong>
    <button className="link" onClick={updateApp}><RotateCcw size={17}/>Reload to update</button>
  </div>
  return null
}

function Pack({item:[name,title,description,Icon]}) {
  const {modal}=useApp()
  const {online,info,busy,progress,status}=useOffline()
  const pack=info[name]
  const current=busy===name
  const running=current||pack.loading
  const count=current&&progress?progress.count:pack.count
  function remove() {
    modal({title:'Remove '+title.toLowerCase()+'?',message:'This removes the offline files on this device. Your notes, answers and progress stay in place.',
      action:'Remove files',ok:()=>changePack('REMOVE',name)})
  }
  return <article className="pack stack tight" data-pack={name}>
    <div className="split wrap"><h3 className="row"><Icon size={18}/>{title}</h3>
      <span className={'tag '+(pack.ready?'':'neutral')}>{pack.ready&&<Check size={15}/>}{pack.ready?'Saved · ':''}{size(pack.size)}</span>
    </div>
    <p>{description}</p>
    {running&&<>
      <Meter value={count} total={pack.total} label={title+' saved'}/>
      <small>Saving {count} of {pack.total} files. Keep this tab open.</small>
    </>}
    {count>0&&!pack.ready&&!running&&<small>Partially saved · {count} of {pack.total} files</small>}
    <div className="wrap">
      {running&&current?<button className="link" onClick={()=>changePack('CANCEL',name)}>Pause download</button>:
        running?<button className="link" onClick={inspectOffline}>Check progress</button>:
        status==='ready'&&!pack.ready?<Button variant="secondary" disabled={!online||!!busy} onClick={()=>changePack('SAVE',name)}>
          <Download size={16}/>{count?'Finish download':name==='media'?'Save recordings':'Save voice'}
        </Button>:null}
      {!running&&!!count&&<button className="link" disabled={!!busy} onClick={remove}>Remove files</button>}
    </div>
  </article>
}

export default function Offline() {
  const {status,info,error,installable,online,busy,progress}=useOffline()
  useEffect(()=>{inspectOffline()},[])
  return <section className="panel stack offline-panel">
    <h2 className="row"><CloudDownload size={23}/>Offline study</h2>
    <div role="status">
      {status==='ready'?<Note title="Lessons and labs saved" type="good">
        The study plan, practice, simulations and both rehearsals work offline on this device. Core files use about {size(info.core.size)}.
      </Note>:status==='partial'&&info?<Note title="Some offline lessons need to be restored" type="hint">
        <div className="stack tight">
          <p>Saved {progress?.count??info.core.count} of {info.core.total} files. {online?'Download just the missing files to study offline again.':'Reconnect before repairing this copy.'}</p>
          {busy==='core'?<Meter value={progress?.count??info.core.count} total={info.core.total} label="Restoring lessons"/>:
            info.core.loading?<button className="link" onClick={inspectOffline}>Check progress</button>:
            <Button disabled={!online||!!busy} variant="secondary" onClick={()=>changePack('SAVE','core')}>Repair offline lessons</Button>}
        </div>
      </Note>:status==='preparing'?<p>Saving essential lessons and labs for offline use. Stay connected until this finishes.</p>:
        <Note type="hint">Offline study is unavailable or incomplete. Open Switchyard in a regular browser window with a connection and allow site storage.</Note>}
    </div>
    {error&&<Note type="hint" role="alert">{error}</Note>}
    {status==='partial'&&info&&packs.some(([name])=>info[name]?.count>0)&&<>
      <small>If your device is full, remove optional downloads to make space. Your progress stays on this device.</small>
      {packs.filter(([name])=>info[name]?.count>0).map(item=><Pack item={item} key={item[0]}/>)}
    </>}
    {status==='ready'&&<>
      {packs.map(item=><Pack item={item} key={item[0]}/>)}
      <small>Optional downloads may take a few minutes. Browsers can remove cached files when storage is low. Microsoft links still need a connection.</small>
      {installable?<Button variant="secondary" onClick={installApp}><MonitorDown size={18}/>Install Switchyard</Button>:
        <details><summary>Open from your home screen</summary><p>In a supported browser, use the browser’s install option. On iPhone or iPad, use Share and then Add to Home Screen. Check your saved progress in that window before going offline.</p></details>}
    </>}
  </section>
}
