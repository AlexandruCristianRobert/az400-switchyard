import {pack} from '../core/backup.mjs'

// Also available to the error boundary if a route cannot be opened.
export function downloadProgress(state,day,original=null){
  const source=original!==null
  downloadFile((source?'Switchyard-original-':'Switchyard-')+day+'.json',source?original:pack(state),'application/json;charset=utf-8')
}
export function downloadFile(name,body,type){
  const file=new Blob([body],{type})
  const url=URL.createObjectURL(file)
  const link=document.createElement('a')
  link.href=url
  link.download=name
  document.body.appendChild(link)
  link.click()
  link.remove()
  setTimeout(()=>URL.revokeObjectURL(url),2000)
}
