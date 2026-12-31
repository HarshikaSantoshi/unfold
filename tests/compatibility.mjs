import {mkdirSync} from 'node:fs'
import {chromium} from 'playwright-core'
import {sample,example} from '../src/card.js'
import assert from 'node:assert/strict'
mkdirSync('.qa',{recursive:true})
const b=await chromium.launch({channel:'chrome',args:['--in-process-gpu','--enable-unsafe-swiftshader']})
const url=new URL('../dist/index.html',import.meta.url).href
const errors=[]
try{
for(const simple of [false,true]){
 const p=await b.newPage({reducedMotion:'reduce',hasTouch:true,viewport:{width:390,height:844}})
 p.on('pageerror',e=>errors.push(e.message))
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 if(simple)await p.addInitScript(()=>{
   const get=HTMLCanvasElement.prototype.getContext
   HTMLCanvasElement.prototype.getContext=function(kind,...args){return kind==='webgl2'?null:get.call(this,kind,...args)}
 })
 for(const design of simple?[5,6]:[0,5,6]){
   const card=example(design)
   if(design===0)delete card.greeting
   await p.goto(url+'#card='+encodeURIComponent(JSON.stringify(card)))
   await p.click('#begin')
   await p.waitForSelector('.note',{timeout:2000})
   if(design===0){
     await p.click('#read')
     assert.equal(await p.textContent('dialog p'),sample.message)
     await p.click('dialog button')
   }
   if(!simple){
     await p.click('#inspect')
     if(design===5){
       const art=()=>p.locator('#art').screenshot()
       const before=await art()
       await p.evaluate(()=>{
         const canvas=document.querySelector('#art')
         canvas.setPointerCapture=()=>{}
         for(const [type,x] of [['pointerdown',170],['pointermove',245],['pointermove',170],['pointerup',170]]){
            canvas.dispatchEvent(new PointerEvent(type,{pointerType:'touch',clientX:x,clientY:354,movementX:0}))
         }
       })
       assert.ok(!before.equals(await art()))
       await p.focus('#shake')
       await p.keyboard.press('Enter')
     }
   }else if(design===5)await p.click('#shake')
   await p.screenshot({path:'.qa/edge'+Number(simple)+design+'.jpg'})
 }
 await p.close()
}
assert.deepEqual(errors,[])
console.log('Legacy, touch-like swipe, keyboard activation and Canvas routes passed.')
}finally{await b.close()}
