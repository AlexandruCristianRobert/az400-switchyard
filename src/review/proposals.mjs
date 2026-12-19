import {peer} from '../assessment/peer.mjs'
import {mark,setDraft} from '../core/state.mjs'
export {peer}
export const proposals=Object.fromEntries(peer.map(p=>[p.id,p]))
export const peerKey=p=>'peer/'+p.id
export const peerURL=id=>'#/review/peer/'+id
export const newPeer=()=>({verdict:null,pick:null,checked:false,note:''})
export function peerScore(x,d) {
  const verdict=d.verdict===x.agreed
  const reason=d.pick===x.correct
  return {verdict,reason,hits:Number(verdict)+Number(reason)}
}
export function updatePeer(s,x,a) {
  const key=peerKey(x)
  const d=s.drafts[key]||newPeer()
  const {type,value}=a
  let next=d
  if(type==='reset'&&d.checked) next=newPeer()
  if(!d.checked){
    if(type==='verdict'&&typeof value==='boolean') next={...d,verdict:value}
    if(type==='reason'&&d.verdict!==null&&Number.isInteger(value)&&x.choices[value]) next={...d,pick:value}
    if(type==='note'&&typeof value==='string') next={...d,note:value.slice(0,1200)}
    if(type==='check'&&d.verdict!==null&&d.pick!==null) {
      next={...d,checked:true}
      const {hits,verdict,reason}=peerScore(x,d)
      s=mark(s,key,{topic:x.topic,count:2,hits,verdict,reason,firstHits:s.done[key]?.firstHits??hits})
    }
  }
  if(next===d) return s
  return setDraft(s,key,next,{title:x.subject,url:peerURL(x.id)},type==='reset')
}
export function openPeer(s,topic) {
  const matching=peer.filter(x=>x.topic===topic)
  return matching.find(x=>!s.done[peerKey(x)])||matching.sort((a,b)=>{
    const l=s.done[peerKey(a)],r=s.done[peerKey(b)]
    return l.hits-r.hits||l.day.localeCompare(r.day)
  })[0]
}
