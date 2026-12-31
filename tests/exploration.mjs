import {chromium} from 'playwright-core'
import {strict as assert} from 'node:assert'
import {example} from '../src/card.js'
import {mkdirSync} from 'node:fs'
mkdirSync('.qa',{recursive:true})
const b=await chromium.launch({channel:'chrome',args:['--in-process-gpu','--enable-unsafe-swiftshader']})
try{
 const p=await b.newPage({viewport:{width:1160,height:770},reducedMotion:'reduce',hasTouch:true})
 const session=await p.context().newCDPSession(p)
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 p.on('console',e=>{if(e.type()==='error')errors.push(e.text())})
 const url=new URL('../dist/index.html',import.meta.url).href
 const art=()=>p.screenshot({clip:{x:70,y:200,width:245,height:280}})
 // Additive lights can round to adjacent 8-bit values after an orbit.
 // Check every channel in the selected region, without a spatial tolerance.
 const matches=(a,b)=>a.equals(b)||p.evaluate(async pair=>{
   const c=document.createElement('canvas')
   const ctx=c.getContext('2d',{willReadFrequently:true})
   const [left,right]=await Promise.all(pair.map(async src=>{
     const image=new Image();image.src='data:image/png;base64,'+src;await image.decode()
     c.width=image.width;c.height=image.height;ctx.drawImage(image,0,0)
     return ctx.getImageData(0,0,c.width,c.height).data
   }))
   return left.length===right.length&&left.every((value,i)=>Math.abs(value-right[i])<=1)
 },[a.toString('base64'),b.toString('base64')])
 const touch=(type,coords)=>session.send('Input.dispatchTouchEvent',{type,touchPoints:coords.map(([x,y],id)=>({x,y,id}))})
 const testWheel=()=>p.evaluate(()=>document.querySelector('#art').dispatchEvent(new WheelEvent('wheel',{deltaY:-110,cancelable:true,clientX:171,clientY:284})))
 for(const design of (process.argv.length>2?process.argv.slice(2).map(Number):[0,1,2,3,4,5,6,7])){
   await p.setViewportSize({width:1160,height:770})
   await p.goto(url+'#card='+encodeURIComponent(JSON.stringify(example(design))))
   await p.waitForSelector('#begin')
   assert.ok(await testWheel(),'Sealed envelope permits default wheel')
   await p.click('#begin')
   await p.click('#inspect')
   const original=await art()
   await p.mouse.move(556,303);await p.mouse.wheel(0,-209)
   await p.waitForTimeout(140)
   const closer=await art()
   assert.ok(!original.equals(closer),'Wheel '+design)
   await p.mouse.down({button:'right'});await p.mouse.move(688,365,{steps:4});await p.mouse.up({button:'right'})
   const pan=await art()
   assert.ok(!pan.equals(closer),'Right drag '+design)
   await p.mouse.down();await p.mouse.move(533,325,{steps:3});await p.mouse.up()
   assert.ok(!(await art()).equals(pan),'Orbit '+design)
   await p.click('#reset-view')
   const restored=await art()
   assert.ok(await matches(original,restored),'Desktop reset '+design)
   await p.click('#zoom-in')
   assert.ok(!(await art()).equals(original),'Button '+design)
   await p.click('#zoom-out')
   assert.ok(await matches(original,await art()),'Out '+design)
   await p.setViewportSize({width:390,height:844})
   await p.waitForFunction(()=>document.querySelector('#art').width===390)
   await p.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done))))
   const mobile=await art()
   await touch('touchStart',[[143,345],[247,345]])
   await touch('touchMove',[[85,345],[305,345]])
   const pinch=await art()
   assert.ok(!mobile.equals(pinch),'Pinch '+design)
   await touch('touchMove',[[132,391],[352,391]])
   await touch('touchEnd',[])
   assert.ok(!(await art()).equals(pinch),'Two finger pan '+design)
   await p.screenshot({path:'.qa/pinch'+design+'.jpg'})
   await p.click('#reset-view')
   const reset=await art()
   assert.ok(await matches(mobile,reset),'Mobile reset '+design)
   assert.ok(!(await testWheel()),'Open viewport owns wheel')
   console.log('Desktop and touch passed',design)
 }
 assert.deepEqual(errors,[])
}finally{await b.close()}
