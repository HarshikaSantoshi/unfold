import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {mkdirSync} from 'node:fs'

mkdirSync('.qa',{recursive:true})
const browser=await chromium.launch({channel:'chrome',args:['--in-process-gpu']})
try{
 const p=await browser.newPage({viewport:{width:390,height:844},hasTouch:true})
 await p.addInitScript(()=>{
   // Exercise a real fragmented MP4 with unavailable programmatic seeking.
   const proto=HTMLMediaElement.prototype
   const time=Object.getOwnPropertyDescriptor(proto,'currentTime')
   Object.defineProperty(proto,'currentTime',{...time,set(value){
     if(value===21)throw new DOMException('Random access unavailable')
     time.set.call(this,value)
   }})
   Object.defineProperty(navigator,'clipboard',{value:{writeText:async value=>window.copied=value}})
 })
 await p.goto(new URL('../dist/index.html',import.meta.url).href)
 await p.click('#edit')
 for(const id of ['to','from','message','greeting'])await p.fill('#'+id,'Secret'+id)
 await p.click('#export')
 await p.selectOption('#format','video')
 await p.selectOption('#layout',{index:1})
 await p.selectOption('#quality',{index:0})
 await p.check('#compat')
 await p.click('#generate')
 await p.waitForSelector('#try-preview',{timeout:50000})
 await p.screenshot({path:'.qa/verify-report.jpg'})
 assert.ok(await p.isHidden('#result'))
 await p.click('#copy-report')
 const trace=await p.evaluate(()=>window.copied)
 assert.doesNotMatch(trace,/Secret|blob:|#card=/)
 assert.match(trace,/dataavailable [1-9]\d*B[^\n]*\nstop /)
 for(const field of ['signature=mp4','moof=','duration=','720x1280','readyState=','error=','FAIL end seek refused'])assert.ok(trace.includes(field),trace)
 console.log(trace)
 const src=await p.locator('#verification video').getAttribute('src')
 await p.click('#try-preview')
 await p.waitForFunction(()=>!document.querySelector('#cancel-export').hidden)
 await p.waitForSelector('#generate',{timeout:50000})
 assert.match(await p.textContent('#export-status'),/Ready/)
 assert.equal(await p.evaluate(async url=>{
   try{await fetch(url);return true}catch{return false}
 },src),false)
 assert.ok(await p.isVisible('#download'))
 console.log('Gesture playback verified the original recording')
}finally{await browser.close()}
