// Rank by dependency depth. The secondary axis is centered on each rank,
// so branches line up and changes to duration never move the job buttons.
export function network(jobs,available=800,large=false) {
  const scale=large?1.12:1
  const byId=new Map(jobs.map(j=>[j.id,j]))
  const depth=new Map()
  function layer(job){
    if(depth.has(job.id))return depth.get(job.id)
    const n=job.needs.length?1+Math.max(...job.needs.map(id=>layer(byId.get(id)))):0
    depth.set(job.id,n)
    return n
  }
  const rank=Math.max(...jobs.map(layer))
  const levels=Array.from({length:rank+1},(_,i)=>jobs.filter(j=>depth.get(j.id)===i))
  const lanes=Math.max(...levels.map(list=>list.length))
  const wide=available>=620&&lanes<=5
  const jump=jobs.some(j=>j.needs.some(id=>layer(j)-depth.get(id)>1))
  const head=jump?38:14
  const gap=wide?49:38
  const row=wide?21:12
  const pad=wide?19:16
  const nodeH=Math.round((wide?89:82)*scale)
  const columns=wide?levels.length:lanes
  const taken=(columns-1)*(wide?gap:row)+(wide?2*pad:head+16)
  const minimum=wide?124:101
  const nodeW=Math.min(168,Math.max(Math.round(minimum*scale),Math.floor((available-taken)/columns)))
  const extent=Math.max(available,nodeW*columns+taken)
  const height=wide?Math.max(240,lanes*nodeH+(lanes-1)*row+head+18):2*pad+nodeH*levels.length+gap*rank
  const center=wide?(height+head-16)/2:(extent+head-16)/2
  const offset=wide?(extent-nodeW*columns-gap*rank)/2:pad
  const boxes=levels.flatMap((list,i)=>list.map((j,lane)=>{
    const main=offset+i*((wide?nodeW:nodeH)+gap)
    const across=wide?nodeH:nodeW
    const cross=center+(lane-(list.length-1)/2)*(across+row)-across/2
    const x=Math.round(wide?main:cross)
    const y=Math.round(wide?cross:main)
    return {job:j,rank:i,x,y,width:nodeW,height:nodeH}
  }))
  const pos=new Map(boxes.map(b=>[b.job.id,b]))
  const pt=(u,v)=>wide?[u,v].join(' '):[v,u].join(' ')
  const edges=[]
  let long=0
  for(const dest of boxes){
    for(const id of dest.job.needs){
      const src=pos.get(id)
      const u1=wide?src.x+nodeW:src.y+nodeH
      const u2=(wide?dest.x:dest.y)-5
      const v1=wide?src.y+nodeH/2:src.x+nodeW/2
      const v2=wide?dest.y+nodeH/2:dest.x+nodeW/2
      const h=(u2-u1)*.52
      let d='M'+pt(u1,v1)
      if(dest.rank-src.rank>1){
        // Keep links across intermediate ranks in a separate outer gutter.
        const level=12+5*(long++%4)
        const lead=wide?14:10
        d+=' L'+pt(u1+lead,v1)+' L'+pt(u1+lead,level)+' L'+pt(u2-lead,level)+' L'+pt(u2-lead,v2)+' L'+pt(u2,v2)
      } else d+=' C'+pt(u1+h,v1)+' '+pt(u2-h,v2)+' '+pt(u2,v2)
      edges.push({from:id,to:dest.job.id,path:d})
    }
  }
  return {width:extent,height,boxes,edges,wide,scroll:extent>available+1}
}
