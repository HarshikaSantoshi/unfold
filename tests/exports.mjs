import {chromium} from 'playwright-core'
import {mkdirSync,statSync} from 'node:fs'
import assert from 'node:assert/strict'
const url=new URL('../dist/index.html',import.meta.url).href
mkdirSync('.qa',{recursive:true})
const b=await chromium.launch({channel:process.env.CHANNEL||'chrome',args:['--in-process-gpu','--enable-unsafe-swiftshader']})
const p=await b.newPage({viewport:{width:1360,height:840},hasTouch:!process.argv.some(a=>a.includes('ultra'))})
const errors=[]
p.on('pageerror',e=>{console.log(e.message);errors.push(e.message)})
p.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(-340))})
if(process.env.WEBM)await p.addInitScript(()=>{const supported=MediaRecorder.isTypeSupported.bind(MediaRecorder);MediaRecorder.isTypeSupported=t=>t.includes('webm')&&supported(t)})
// Exercise the iOS routing and activation contract in installed Chromium.
if(process.env.IOS_ROUTE)await p.addInitScript(()=>{
 Object.defineProperty(navigator,'platform',{value:'iPhone'})
 Object.defineProperty(navigator,'userAgent',{value:'Mozilla/5.0 (iPhone; CPU iPhone OS) AppleWebKit Safari'})
})
if(process.env.SHARE_TEST)await p.addInitScript(()=>{
 const shares=[]
 Object.defineProperty(navigator,'canShare',{value:({files})=>files?.length===1&&files[0] instanceof File})
 Object.defineProperty(navigator,'share',{value:async({files:[file]})=>{
   shares.push({file,active:navigator.userActivation.isActive})
   if(shares.length%2===1)throw new DOMException('Dismissed','AbortError')
 }})
 window.shares=shares
})
const click=s=>p.locator(s).click({timeout:12000})
try{
await p.goto(url);await click('#edit')
for(const arg of (process.argv.length>2?process.argv.slice(2):['70png','71png','72png','70video','21video','52gif'])){
 const [id,shape]=arg
 const format=arg.slice(2).replace(/-.*$/,'')
 await p.selectOption('#design',id)
 await p.fill('#to',arg.includes('empty')?'':'Asha & Zoë')
 await p.fill('#from',arg.includes('empty')?'':'Maya · मुंबई')
 await p.fill('#message',arg.includes('empty')?'':arg.includes('long')?('Wishing you joy, laughter & love. 🌺 雪\n'+ 'Happy new beginnings! '.repeat(12)+'X'.repeat(80)).slice(0,320):'Here’s to the memories we made, the adventures ahead, and a little magic along the way. ✨')
 await p.fill('#greeting','Wishing you wonder')
 if(arg.includes('mobile'))await p.setViewportSize({width:390,height:844})
 await click('#export')
 await p.waitForFunction(()=>!document.querySelector('#export-status').textContent.startsWith('Checking'),null,{timeout:12000})
 console.log(arg,await p.textContent('#format'),await p.textContent('#export-status'))
 await p.selectOption('#layout',{index:+shape})
 await p.selectOption('#format',format,{timeout:3000})
 if(arg.includes('std')||arg.includes('ultra'))await p.selectOption('#quality',{index:arg.includes('std')?0:2},{timeout:4000})
 if(format==='video'&&process.env.IOS_ROUTE)assert.ok(await p.isChecked('#compat'))
 if(arg.includes('music'))await p.check('#music',{timeout:3000})
 await p.screenshot({path:'.qa/dialog-quality.jpg',quality:89})
 const expected=(await p.textContent('#description')).match(/(\d+) × (\d+)/).slice(1).map(Number)
 const start=Date.now()
 await click('#generate')
 if(arg.includes('cancel')){
   await p.waitForTimeout(850);await click('#cancel-export')
   await p.waitForSelector('#generate');assert.match(await p.textContent('#export-status'),/canceled/)
 }else{
   await p.waitForFunction(()=>document.querySelector('#cancel-export').hidden,null,{timeout:240000})
   const ready=await p.textContent('#export-status')
   assert.match(ready,/Ready/)
   const elapsed=Date.now()-start
   if(format==='video'&&await p.isChecked('#compat')){
     const report=await p.inputValue('#diagnostics textarea')
     assert.match(report,/openingMaxGap=.*ms/)
     assert.ok(report.includes('decoded='+expected.join('x')))
     assert.doesNotMatch(report,/Asha|Maya|Wishing you/)
     console.log(report)
   }
   if(process.env.SHARE_TEST){
     await click('#send')
     assert.match(await p.textContent('#export-status'),/Ready/)
     await click('#send')
     const valid=await p.evaluate(async()=>{
       const [a,b]=shares.slice(-2),link=document.querySelector('#download')
       const blob=await (await fetch(link.href)).blob()
       const hash=async data=>new Uint8Array(await crypto.subtle.digest('SHA-256',await data.arrayBuffer())).join(',')
       return a.active&&b.active&&a.file===b.file&&a.file.name===link.download&&
         a.file.type===blob.type&&a.file.type.endsWith('/'+link.download.split('.').pop())&&
         await hash(a.file)===await hash(blob)
     })
     assert.ok(valid)
     await p.evaluate(()=>shares.length=0)
   }else if(await p.isHidden('#send'))assert.match(ready,/Download/)
   const [file]=await Promise.all([p.waitForEvent('download',{timeout:4000}),click('#download')])
   const path='.qa/'+arg+(arg.includes('-')?'':'-current')+'.'+file.suggestedFilename().split('.').pop()
   await file.saveAs(path)
   const dimensions=await p.evaluate(async format=>{
     const el=document.createElement(format==='video'?'video':'img')
     el.src=document.querySelector('#download').href
     if(format==='video'){
       await new Promise((ok,fail)=>{el.onloadedmetadata=ok;el.onerror=fail})
       return [el.videoWidth,el.videoHeight]
     }
     await el.decode()
     return [el.naturalWidth,el.naturalHeight]
   },format)
   assert.deepEqual(dimensions,expected)
   console.log(path,statSync(path).size,elapsed,'ms',await p.evaluate(()=>performance.memory?.usedJSHeapSize))
 }
 await click('#dismiss')
 assert.equal(await p.inputValue('#greeting'),'Wishing you wonder')
}
await click('#preview');await click('#begin');await click('#begin');await p.waitForSelector('#inspect')
assert.deepEqual(errors,[])
}finally{await b.close()}
