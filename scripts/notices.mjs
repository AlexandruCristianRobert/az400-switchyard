// Rebuild the static notice served alongside the app after updating npm.
// Include all non-development packages in the lock, even if a particular
// bundler version removes them. Keep third-party wording and attribution.
import {readFile,writeFile} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
const root=new URL('../',import.meta.url)
const read=path=>readFile(new URL(path,root),'utf8')
const clean=s=>s.replace(/^\uFEFF/,'').replace(/\r\n/g,'\n').replace(/[ \t]+$/gm,'').trim()
export async function notices(){
  const {packages}=JSON.parse(await read('package-lock.json'))
  const groups=new Map()
  for(const [path,v] of Object.entries(packages)){
    if(!path||v.dev)continue
    const name=path.split('node_modules/').at(-1)
    let license
    if(name==='onnxruntime-web'||name==='onnxruntime-common'){
      license=await read('public/licenses/onnxruntime.txt')
    }else if(name==='guid-typescript'){
      const pkg=JSON.parse(await read(path+'/package.json'))
      license=['Author listed in the package metadata: '+pkg.author,
        'License identifier: '+pkg.license,'Package: https://www.npmjs.com/package/guid-typescript/v/'+v.version,
        'License text: https://spdx.org/licenses/ISC.html'].join('\n')
    }else{
      license=await read(path+'/LICENSE')
    }
    const body=clean(license)
    if(!groups.has(body))groups.set(body,[])
    groups.get(body).push(name+' '+v.version+' ('+v.license+')')
  }
  const header=['Switchyard · Third-party software notices',
    'This file covers the production dependency tree. Individual builds may use only a subset.',
    'For the separate Kokoro model and voice, see kokoro.txt and apache-2.0.txt in this directory.']
  const result=[header.join('\n')]
  for(const [body,lines] of groups)result.push(lines.join('\n')+'\n\n'+body)
  return result.join('\n\n'+'='.repeat(72)+'\n\n')+'\n'
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
  await writeFile(new URL('public/licenses/dependencies.txt',root),await notices())
}
