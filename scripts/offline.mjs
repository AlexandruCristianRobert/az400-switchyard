import {createHash} from 'node:crypto'
import {readdir,readFile,writeFile} from 'node:fs/promises'
import {relative,join,resolve,sep} from 'node:path'

const digest=data=>createHash('sha256').update(data).digest('hex').slice(0,20)
export function groupFor(path) {
  if(/^audio\/[a-zA-Z].*\.mp3$/.test(path)) return 'core'
  if(/\.(mp4|mp3)$/i.test(path)) return 'media'
  if(/\.(onnx|bin|wasm)$/i.test(path)) return 'voice'
  return 'core'
}

export async function makeOffline(root,outDir) {
  const dest=resolve(root,outDir)
  const files=(await readdir(dest,{recursive:true,withFileTypes:true})).filter(x=>x.isFile())
    .map(x=>relative(dest,join(x.parentPath,x.name)).split(sep).join('/')).filter(x=>!['sw.js','offline.json'].includes(x)).sort()
  const assets={core:[],media:[],voice:[]}
  for(const path of files) {
    const data=await readFile(join(dest,path))
    assets[groupFor(path)].push([path,data.length,createHash('sha256').update(data).digest('base64')])
  }
  if(!files.includes('index.html')||!assets.media.length||!assets.voice.length) throw Error('Could not index a complete Switchyard release.')
  const sw=await readFile(join(root,'scripts','offline-worker.js'),'utf8')
  const ranges=(await readFile(join(root,'scripts','ranges.mjs'),'utf8')).replace('export function byteRange','function byteRange')
  const manifest=Object.fromEntries(Object.entries(assets).map(([name,items])=>[name,{
    version:digest(JSON.stringify(items)),bytes:items.reduce((n,x)=>n+x[1],0),
    files:items
  }]))
  const release=digest(JSON.stringify(manifest)+sw+ranges)
  const data={release,groups:manifest}
  await writeFile(join(dest,'offline.json'),JSON.stringify(data))
  await writeFile(join(dest,'sw.js'),"'use strict'\nconst shelf="+JSON.stringify(data)+"\n"+ranges+"\n"+sw)
  return data
}
export function offlineBuild() {
  let project
  return {
    name:'switchyard-offline',apply:'build',
    configResolved(config){project=config},
    async writeBundle(options,bundle){
      if(bundle['index.html']) await makeOffline(project.root,options.dir||project.build.outDir)
    }
  }
}
