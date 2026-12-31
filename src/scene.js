import {keepsake} from './keepsake.js'
import {floral} from './card.js'
import {projection} from './project'
import {rng,surface,glow,star,ease,path,oval,pi,cos,sin} from './art.js'
import {bouquet} from './bloom.js'
import {city} from './city.js'
import {fireworks} from './fire.js'
import {paper,envelope} from './paper.js'
import {cue} from './sound.js'

export function scene(canvas,card,mode,sound,onStage){
 const magicAt=7.68,finish=9.15
 const bloom=floral(card.design),gold=['#f4cd80','#ffad95','#b2ddff'][card.palette]
 const extra=card.design>=5
 let kicked=-30,phase=0
 function shake(){kicked=clock;phase+=.17;play('paper');render()}
 const garden=bloom?bouquet(card.palette,card.design===4):null
 const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches
 const c=canvas.getContext('2d'),sheets=paper(card,gold),town=bloom||extra?null:city(card.design===1,gold,card.design===3)
 // Butterflies share the model origin but can leave the card canvas.
 const overlay=bloom?document.createElement('canvas'):null
 if(overlay){
   overlay.style.cssText='position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:1'
   overlay.setAttribute('aria-hidden','true')
   document.body.append(overlay)
 }
 const sky=overlay?.getContext('2d')
 const fire=fireworks()
 // Keep the first salvo's flight visible on delivery, while samples start in full burst.
 const openingLead=mode==='receive'&&!reduce?1.85:0
 let stage=mode==='receive'?'sealed':'open',start=performance.now(),last=-100
 let angle=-.23,drag,raf,scale,centerX,centerY,cache,cacheKey,clock=0
 const play=name=>{if(sound())cue(name)}
 function resize(){
   const dpr=Math.max(canvas.clientWidth<600?2:1.35,Math.min(devicePixelRatio,2))
   if(overlay){
     overlay.width=innerWidth*Math.min(1.5,dpr)
     overlay.height=innerHeight*Math.min(1.5,dpr)
   }
   canvas.width=canvas.clientWidth*dpr
   canvas.height=canvas.clientHeight*dpr
   centerX=canvas.width/2;centerY=canvas.height/2
   scale=Math.min(canvas.width/1010,canvas.height/760)
   cache=null
   render()
 }
 function render(){
   const time=stage==='sealed'?0:stage==='open'?finish:clock
   const slide=ease((time-1.49)/1.97),turn=ease((time-3.02)/1.97)
   const fold=ease((time-4.12)/2.62),rise=ease((time-5.64)/2.12)
   const yaw=angle*turn,pitch=1.54-1.105*turn
   const project=projection(yaw,pitch)
   const zoom=mode==="receive"?1+.11*(1-turn):1
   c.setTransform(scale*zoom,0,0,scale*zoom,centerX,centerY+scale*132*turn)
   c.save();c.resetTransform();c.clearRect(0,0,canvas.width,canvas.height);c.restore()
   const fx=reduce&&stage==="open"?0:clock-(mode==='receive'?magicAt:0)
   let shells=[]
   if(!extra&&!bloom&&fx>=-.14&&stage!=='sealed'){
     shells=fire.draw(c,project,fx-openingLead,()=>play('boom'),reduce)
   }
   c.save()
   
   const pg=project
   function drawCard(){
     c.translate(0,160*sin(pitch)*(1-fold)-44*sin(pi*slide));c.scale(.94+.06*turn,.94+.06*turn)
     const theta=pi*(1-fold)
     const layer=(front,offset,img)=>{
       const a=pg(-400,offset,0),b=pg(400,offset,0)
       const d=front?pg(-400,offset+320*sin(theta),320*cos(theta)):pg(-400,offset,-320)
       c.save()
       c.transform((b[0]-a[0])/800,(b[1]-a[1])/800,(d[0]-a[0])/320,(d[1]-a[1])/320,...a)
       if(img){
         if(front&&theta>pitch){c.translate(0,320);c.scale(1,-1)}
         c.drawImage(img,0,0,800,320)
       }else{
         c.fillStyle=offset%3===0?gold:bloom?'#c8a680':'#172338'
         c.fillRect(0,0,800,320)
       }
       c.restore()
     }
     c.save()
     c.shadowColor='#000a';c.shadowBlur=32*scale;c.shadowOffsetY=24*scale
     path(c,[pg(-400,-8,-320),pg(400,-8,-320),pg(400,-8,320*Math.max(0,cos(theta))),pg(-400,-8,320*Math.max(0,cos(theta)))],bloom?'#c5a786':'#060919')
     c.restore()
     for(let i=-10;i<0;i++)layer(false,i)
     layer(false,0,sheets[0])
     function front(){
       for(let i=-10;i<0;i++)layer(true,i)
       layer(true,0,sheets[theta>pitch?2:1])
     }
     if(theta<=pitch)front()
     if(rise>0){
       if(extra){
         c.save();c.translate(...pg(0,0,-28));c.scale(rise,rise)
         keepsake(c,card,reduce?0:clock,phase+Math.exp(-(clock-kicked)))
         c.restore()
       }
       if(garden){
         const rect=canvas.getBoundingClientRect()
         const ratio=overlay.width/innerWidth,unit=scale*rect.width/canvas.width
         const x=rect.left+rect.width/2,y=rect.top+rect.height/2+132*unit
         sky.resetTransform()
         sky.clearRect(0,0,overlay.width,overlay.height)
         sky.setTransform(ratio*unit,0,0,ratio*unit,x*ratio,y*ratio)
         const margin=mode==='receive'?0:rect.left
         const top=mode==='home'&&rect.left<20?rect.top+12:mode==='studio'?Math.max(rect.top,74):96
         garden.draw(c,pg,rise,mode==='receive'?fx:fx+4,reduce,{
           ctx:sky,width:Math.min(840,(x-margin*.91)/unit,(innerWidth-x)/unit),
           height:Math.max(160,Math.min(790,(y-top)/unit))
         })
       }
       if(town){
         const key=[angle,scale].join('/')
         if(rise<1||time<8.31||drag){
           town(c,(x,y,z)=>pg(x,y*rise,z*rise-y*(1-rise)),yaw,ease((time-6.53)/1.76))
         }else{
           if(!cache||key!==cacheKey){
             cache=surface(1000,620,Math.min(2,Math.max(1.25,scale*1.28)))
             cache.translate(500,470)
             town(cache,project,yaw,1)
             cacheKey=key
           }
           c.drawImage(cache.canvas,-500,-470,1000,620)
         }
         const r=rng(486)
         for(const shell of shells){
           c.globalAlpha=.36*Math.max(0,1-(fx-openingLead-shell.time)/1.9)
           for(let j=0;j<55;j++){
             const z=100+r()*146,x=shell.x+(r()-.5)*64
             path(c,[pg(x,1,z),pg(x+r()*17,1,z)],null,['#ffe486','#ff8588','#94baff','#bc96ff','#65efdf','#ff87ca'][shell.color],1)
           }
         }
         c.globalAlpha=1
       }
     }
     if(theta>pitch)front()
   }
   if(slide<1)envelope(c,card,gold,ease((time-.34)/1.36),slide,ease(time/.56),()=>{
     c.save();drawCard();c.restore()
   })
   else drawCard()
   c.restore()
 }
 function frame(now){
   if(now-last>32){
     const before=clock
     clock=(now-start)/1000
     if(stage==='opening'){
       if(before<1.33&&clock>=1.33)play('paper')
       if(clock>=finish){stage='open';onStage(stage);play('chime')}
     }
     render()
     last=now
   }
   if(stage==='opening'||(stage==='open'&&!reduce))raf=requestAnimationFrame(frame)
 }
 function open(skip=false){
   cancelAnimationFrame(raf)
   play(skip||reduce?'chime':'seal')
   stage=skip||reduce?'open':'opening'
   clock=stage==='open'?magicAt+(bloom?1.5:openingLead):0
   start=performance.now()-clock*1000
   onStage(stage);render()
   if(!reduce)raf=requestAnimationFrame(frame)
 }
 canvas.onpointerdown=e=>{
   canvas.setPointerCapture(e.pointerId)
   drag={x:e.clientX,y:e.clientY,angle}
 }
 canvas.onpointermove=e=>{
   if(drag&&stage==='open'){
     angle=Math.max(-.64,Math.min(.64,drag.angle+(e.clientX-drag.x)/350))
     if(reduce)render()
   }
 }
 canvas.onpointercancel=()=>drag=null
 canvas.onpointerup=e=>{
   if(!drag)return
   const tap=Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<7
   drag=null
   if(!tap)return
   if(stage==='sealed'){
     const x=(e.offsetX*canvas.width/canvas.clientWidth-centerX)/scale
     const y=(e.offsetY*canvas.height/canvas.clientHeight-centerY)/scale
     if(Math.abs(x)<450&&Math.abs(y)<230)open()
     return
   }
   if(stage!=='open')return
   const x=(e.offsetX*canvas.width/canvas.clientWidth-centerX)/scale
   const y=(e.offsetY*canvas.height/canvas.clientHeight-centerY)/scale-132
   if(card.design===5)shake()
   if(garden?.tap(x,y,reduce?(mode==="receive"?0:4):clock+(mode==="receive"?-magicAt:4))){play('chime');render()}
   if(!extra&&!bloom&&y<0){
     fire.launch((x-sin(angle)*155)/cos(angle),Math.min(367,Math.max(125,-y-50)),reduce?-.65:clock-(mode==='receive'?magicAt:0)-openingLead+.9,158,undefined,Math.floor(Math.random()*4))
     render()
   }
 }
 const observer=new ResizeObserver(resize)
 observer.observe(canvas)
 const reposition=()=>{if(reduce)render()}
 if(bloom){
   window.addEventListener('scroll',reposition)
   window.addEventListener('resize',resize)
 }
 resize()
 if(stage==='open'&&!reduce)raf=requestAnimationFrame(frame)
 return {open,shake,reprint(){sheets[1]=paper(card,gold,true)[1];render()},dispose(){
   overlay?.remove()
   window.removeEventListener('scroll',reposition)
   window.removeEventListener('resize',resize)
   observer.disconnect();cancelAnimationFrame(raf);canvas.onpointerdown=canvas.onpointermove=canvas.onpointerup=canvas.onpointercancel=null}}
}
