import {chromium} from 'playwright-core'
import {sample} from '../src/card.js'
const version=process.argv[2]||'dist'
const mobile=process.argv.includes('--mobile')
const browser=await chromium.launch({channel:'chrome',args:['--in-process-gpu','--enable-unsafe-swiftshader']})
try{
const page=await browser.newPage({viewport:mobile?{width:390,height:844}:{width:1280,height:800},deviceScaleFactor:mobile?3:1})
page.on('pageerror',e=>console.log(e.message))
console.log(await page.evaluate(()=>{const gl=document.createElement('canvas').getContext('webgl2');return gl?.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)}))
await page.addInitScript(()=>{
  const request=window.requestAnimationFrame.bind(window)
  window.framesLog=[]
  let submissions=0,gradients=0
  for(const key of ['clearRect','createLinearGradient','createRadialGradient']){
    const fn=CanvasRenderingContext2D.prototype[key]
    CanvasRenderingContext2D.prototype[key]=function(...args){
      if(key==='clearRect'){if(this.canvas.id==='art')submissions++}else gradients++
      return fn.apply(this,args)
    }
  }
  window.requestAnimationFrame=fn=>request(t=>{
    const a=performance.now(),n=submissions,g=gradients
    fn(t)
    if(n!==submissions||window.unfoldStats?.time===t)framesLog.push([a,performance.now()-a,gradients-g,window.unfoldStats?.calls,window.unfoldStats?.triangles,document.querySelector('#art').width])
  })
})
for(const design of (process.argv.includes('--flowers')?[2,4]:process.argv.includes('--ny')?[0]:mobile?[3,2,5,6]:[0,4])){
 const url=new URL('../'+version+'/index.html',import.meta.url).href+'#card='+encodeURIComponent(JSON.stringify({...sample,design}))
 await page.goto(url)
 await page.waitForSelector('#begin')
 await page.waitForTimeout(400)
 await page.evaluate(skip=>{
   framesLog.length=0;window.zero=performance.now()
   document.querySelector('#begin').click()
   if(skip)document.querySelector('#begin').click()
 },mobile)
 const end=mobile?0:version==='v2'?9150:12500
 await page.waitForTimeout(end+3600)
 const {log,zero,heap,stats}=await page.evaluate(()=>({log:framesLog,zero,heap:performance.memory?.usedJSHeapSize,stats:window.unfoldStats}))
 console.log(version,design,'heapMB',Math.round(heap/1e6),stats)
 for(const [start,stop] of (mobile?[[0,3500]]:[[0,3400],[3400,end],[end,end+3500]])){
   const rows=log.filter(([a])=>a-zero>=start&&a-zero<stop)
   const mean=a=>Math.round(a.reduce((s,v)=>s+v,0)/a.length*10)/10
   const intervals=rows.slice(1).map(([t],i)=>t-rows[i][0]).sort((a,b)=>a-b)
   console.log(start,'fps',Math.round(1000/mean(intervals)*10)/10,'ms',mean(intervals),'p95',Math.round(intervals[Math.floor(intervals.length*.95)]),'cpu',mean(rows.map(r=>r[1])),'gradients',mean(rows.map(r=>r[2])),'px',rows.at(-1)?.[5])
 }
}
}finally{await browser.close()}
