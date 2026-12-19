import {chromium} from 'playwright-core'
import {readFile} from 'node:fs/promises'

// Raster fallbacks for launchers that do not support the original SVG logo.
const mark=await readFile(new URL('../public/mark.svg',import.meta.url),'utf8')
const browser=await chromium.launch({channel:process.env.CHROME_CHANNEL||'chrome',headless:true})
try {
  const page=await browser.newPage()
  for(const [name,size,scale,bg] of [['app-192',192,1,'transparent'],['app-512',512,1,'transparent'],['apple-touch-icon',180,.94,'#00665a'],['app-mask',512,.76,'#00665a']]) {
    await page.setViewportSize({width:size,height:size})
    await page.setContent('<style>body{display:grid;place-items:center;margin:0;height:100dvh;background:'+bg+'}svg{width:'+scale*100+'%}</style>'+mark)
    await page.screenshot({path:'public/'+name+'.png',omitBackground:true})
  }
} finally {
  await browser.close()
}
