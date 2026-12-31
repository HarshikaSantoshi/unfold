import * as T from 'three'
import {explore} from './explore'
import {mumbai} from './mumbai'
import {winter} from './winter'
import {away} from './away'
import {contact as groundShade} from './craft'
import {architecture} from './architecture'
import {garden} from './garden'
import {material,mesh,texture,release} from './model'
import {salute,river} from './salute'
import {paper,envelope,seal} from './paper.js'
import {cue} from './sound.js'
import {ease,surface} from './art.js'
import {sample,floral,lightPaper} from './card.js'
import {scene as fallback} from './scene.js'

let shared:T.WebGLRenderer
const clamp=T.MathUtils.clamp,mix=T.MathUtils.lerp
const finish=12.5
type Stage='open'|'sealed'|'opening'

export function scene(host:HTMLCanvasElement,card:typeof sample,mode:string,sound:()=>boolean,onStage:(value:Stage)=>void,realtime=false){
 const output=mode==='print'||mode==='film'
 let renderer=output?null:shared
 if(!renderer){
   const gl=host.getContext('webgl2',{alpha:true,antialias:true,powerPreference:'high-performance'})
   if(!gl&&output)throw Error('3D exports need WebGL 2. Open the studio in a browser with hardware acceleration enabled.')
   if(!gl)return fallback(host,card,mode,sound,onStage)
   renderer=new T.WebGLRenderer({canvas:host,context:gl,alpha:true,antialias:true})
   renderer.shadowMap.enabled=true
   renderer.shadowMap.type=T.PCFShadowMap
   renderer.shadowMap.autoUpdate=false
 }
 if(!output)shared=renderer
 const canvas=renderer.domElement
 if(canvas!==host){
   canvas.setAttribute('aria-label',host.getAttribute('aria-label')||'Card')
   host.replaceWith(canvas)
 }
 const city=card.design===7||card.design<2||card.design===3,snow=card.design===5,air=card.design===6
 const bloom=lightPaper(card.design),recipient=output||mode==='receive'
 const reduced=mode==='print'||(!output&&matchMedia('(prefers-reduced-motion: reduce)').matches)
 const gold=(snow?['#d4e7ff','#ebc68c','#ffdaa1']:['#edbd68','#ffad95','#b2ddff'])[card.palette]
 const play=(name:string)=>{if(sound())cue(name)}
 const world=new T.Scene(),camera=new T.PerspectiveCamera(32,1,25,5500)
 const corner=new T.Vector3(),focus=new T.Vector3(),ray=new T.Raycaster()
 const model=new T.Group(),book=new T.Group(),hinge=new T.Group()
 world.add(model,book)
 model.matrixAutoUpdate=false
 book.add(hinge)
 const key=new T.DirectionalLight(air?0xffd79c:snow?0xffefda:0xffe1bb,bloom?2.13:2.32)
 key.position.set(-430,air?345:640,air?196:358)
 key.castShadow=true
 key.shadow.mapSize.setScalar(output?(host.width>2200?3072:2048):innerWidth<700?1024:1536)
 Object.assign(key.shadow.camera,{left:-505,right:505,top:490,bottom:-435,near:80,far:1600})
 key.shadow.camera.updateProjectionMatrix()
 key.shadow.radius=bloom?3.45:2.2
 key.shadow.normalBias=.72
 key.shadow.bias=-.00035
 const rim=new T.DirectionalLight(air?0xffba83:bloom?0xffd1bf:0x9fceff,air?3.35:2.48)
 rim.position.set(300,265,-500)
 const fill=new T.HemisphereLight(bloom?0xfff9f8:0xc6deff,bloom?0xe1bec1:0x8795bd,bloom?1.87:1.13)
 world.add(key,rim,fill)
 const images=paper(card,gold,false,output?Math.min(5,Math.max(3,Math.ceil(host.width/800))):2)
 const maps=images.map(texture)
 if(output)for(const map of maps)map.anisotropy=Math.min(16,renderer.capabilities.getMaxAnisotropy())
 const edge=material(bloom?0xc69f77:0x102145),foil=material(gold,.47,.32)
 function page(parent:T.Group,sign:number){
   const z=sign*160
   mesh(parent,new T.BoxGeometry(800,7,320),edge,0,-4,z)
   mesh(parent,new T.BoxGeometry(801,1.2,321),foil,0,-3,z)
   const face=mesh(parent,new T.PlaneGeometry(800,320),new T.MeshBasicMaterial({map:maps[sign>0?1:0]}),0,0,z)
   face.rotation.x=-Math.PI/2
   face.castShadow=false
   const shade=mesh(parent,face.geometry,new T.ShadowMaterial({opacity:bloom?.215:.44,color:0x170d19}),0,.18,z)
   shade.rotation.x=-Math.PI/2
   shade.castShadow=false
 }
 page(book,-1);page(hinge,1)
 const cover=mesh(hinge,new T.PlaneGeometry(800,320),new T.MeshBasicMaterial({map:maps[2]}),0,-7.7,160)
 cover.rotation.x=Math.PI/2
 cover.castShadow=false
 const shade=surface(512,448)
 shade.shadowColor='#130914';shade.shadowBlur=22;shade.fillStyle='#03050a';shade.fillRect(42,50,428,348)
 const contact=new T.Mesh(new T.PlaneGeometry(950,808),new T.MeshBasicMaterial({map:texture(shade.canvas),transparent:true,opacity:.62,depthWrite:false}))
 contact.rotation.x=-Math.PI/2
 contact.position.set(0,-14,7)
 book.add(contact)
 const plants=floral(card.design)?garden(model,card):null
 const globe=snow?winter(model,card.palette):null
 const flight=air?away(model,card.palette):null
 const ambient=groundShade(model,0,.44,city?-74:-18,city?808:586,city?362:245,city?.78:.51)
 ambient.visible=!air&&!snow
 const harbour=card.design===7?mumbai(model,gold):null
 const lamps=city&&!harbour?architecture(model,card.design,gold):null
 const rockets=city?salute(world,()=>play('boom')):null
 const water=rockets?river(world,rockets,output?(host.width>2200?2048:1536):768):null
 const letter=recipient?document.createElement('canvas'):null
 if(letter){
   letter.className='mail-layer'
   canvas.after(letter)
 }
 let stationery:HTMLCanvasElement
 const ctx=letter?.getContext('2d')
 let width=0,height=0,ratio=1,cap=1
 let stage:Stage=recipient?'sealed':'open',elapsed=0,raf=0,start=performance.now()
 let yaw=-.26,targetYaw=yaw,tilt=0,targetTilt=0,last=0,avg=16,frames=0
 let drag:{x:number,y:number,a:number,b:number,lastX:number,lastY:number,at:number,moved:boolean}|undefined
 let shadowReady=false,dirty=true,disposed=false,zoomIn=0,inspecting=false,lastShake=-5
 const lens=recipient&&!output?explore(canvas,card.design,reduced,()=>{
   dirty=true;draw(performance.now())
 }):null
 const soundtrack=(t:number)=>recipient?t-11.3:t
 function resolution(){
   renderer.setSize(Math.round(width*ratio),Math.round(height*ratio),false)
   dirty=true
 }
 function resize(){
   width=output?host.width:canvas.clientWidth;height=output?host.height:canvas.clientHeight
   if(!width||!height)return
   cap=Math.min(Math.max(devicePixelRatio,1),width<660?1.85:1.6,Math.sqrt(2200000/(width*height)))
   ratio=output?1:cap
   resolution()
   if(letter&&!output){letter.width=width*ratio;letter.height=height*ratio}
   if(!output)draw(performance.now())
 }
 function draw(stamp:number,warm=false){
   if(disposed||!width||!height)return
   const t=warm?finish:stage==='sealed'?0:stage==='opening'?elapsed:finish
   const unit=Math.min(width/1010,height/760)*1.11
   const extracting=letter&&t<3.58
   if(letter&&!warm){
     letter.hidden=!extracting
     canvas.style.opacity=extracting?'0':'1'
   }
   if(extracting){
     if(output&&(letter.width!==width||letter.height!==height)){letter.width=width;letter.height=height}
     const s=letter.width/width*unit,slide=ease((t-1.54)/2.04)
     ctx.resetTransform();ctx.clearRect(0,0,letter.width,letter.height)
     ctx.setTransform(s,0,0,s,letter.width/2,letter.height/2)
     const flap=ease((t-.32)/1.41)
     const drawCard=()=>{
       ctx.save();ctx.shadowBlur=24*s;ctx.shadowOffsetY=11*s;ctx.shadowColor='#0007'
       ctx.drawImage(images[2],-376,-150-44*Math.sin(Math.PI*slide),752,300)
       ctx.restore()
     }
     if(realtime&&!flap){
       // The grain, lettering and flap stay fixed until the seal parts.
       // Cache this layer once, at the same backing resolution.
       if(!stationery){
         envelope(ctx,card,gold,0,0,1,drawCard)
         const base=surface(letter.width,letter.height)
         base.drawImage(letter,0,0)
         stationery=base.canvas
       }else{
         ctx.save();ctx.resetTransform();ctx.drawImage(stationery,0,0);ctx.restore()
       }
       seal(ctx,ease(t/.57))
     }else{
       if(stationery){stationery.width=stationery.height=1;stationery=null}
       envelope(ctx,card,gold,flap,slide,ease(t/.57),drawCard)
     }
     record(stamp,0,0);return
   }
   if(output&&!warm&&letter.width>1)letter.width=letter.height=1
   const turn=ease((t-3.58)/2.38),fold=ease((t-4.94)/2.92),rise=ease((t-6.72)/2.67)
   const advance=ease((t-8.2)/4.3)
   hinge.rotation.x=-Math.PI*(1-fold)
   const extension=Math.max(0,-Math.cos(fold*Math.PI))
   contact.scale.y=.51+.49*extension
   contact.position.z=-160*(1-extension)+7
   model.visible=rise>.001
   // Keep foundations on the paper as the collapsed model unpacks along the spine.
   if(snow){
     const size=Math.max(.002,rise)
     model.matrix.makeScale(size,size,size)
   }else model.matrix.set(.96+.04*rise,0,0,0, 0,Math.max(.002,rise),0,0,
     0,-.63*(1-rise),.56+.44*rise,0, 0,0,0,1)
   model.matrixWorldNeedsUpdate=true
   if(water)water.surface.visible=rise>.01
   const skyTime=reduced?0:soundtrack(elapsed)
   const light=ease((t-8.26)/1.9)
   if(lamps){lamps.windows.color.setScalar(.013+light*.98);lamps.glow.uniforms.brightness.value=light}
   plants?.update(elapsed,warm?7:recipient?elapsed-9.42:elapsed+5,rise,reduced)
   const close=ease(zoomIn)
   const angle=yaw*turn
   const pitch=mix(1.5707,.62,turn)-advance*(recipient?clamp(.334+(width/height-1.86)*.16,.304,.387):.217)+tilt
   const wide=recipient?Math.min(width/1068,height/589):Math.min(width/1060,height/763)
   const zoom=mix(.94*unit,wide*(.76+.24*advance),turn)
   const distance=mix(1770,recipient?1370:1560,advance)-close*215
   focus.set(0,((recipient?(snow?150:air?139:108):snow?152:air?140:bloom?106:123)+close*(snow?52:air?72:67))*turn*fold,-160*(1-fold)-close*38)
   camera.position.set(Math.sin(angle)*Math.cos(pitch),Math.sin(pitch),Math.cos(angle)*Math.cos(pitch)).multiplyScalar(distance).add(focus)
   camera.zoom=1
   camera.aspect=width/height
   camera.fov=2*Math.atan(height/(2*zoom*distance))*180/Math.PI
   camera.lookAt(focus)
   camera.updateProjectionMatrix()
   camera.updateMatrixWorld()
   // Maintain a safe border as the front corner approaches the lens.
   if(fold>.99){
     let fit=1
     for(const x of [-401,401])for(const z of [-321,321]){
       const v=corner.set(x,-9,z).project(camera)
       fit=Math.max(fit,Math.abs(v.x)/.971,-v.y/.965)
     }
     fit=mix(fit,1,close)
     if(fit>1){
       camera.fov=2*Math.atan(fit*height/(2*zoom*distance))*180/Math.PI
       camera.updateProjectionMatrix()
     }
   }
   if(snow||air){
     const v=corner.set(0,snow?427:424,-24).project(camera)
     if(v.y>.934&&advance>.1){
       camera.fov=2*Math.atan(Math.tan(camera.fov*Math.PI/360)*mix(v.y/.934,1,close))*180/Math.PI
       camera.updateProjectionMatrix()
     }
   }
   if(close>0){
     camera.zoom=1+close*Math.max(snow?.22:air?.23:.34,width<630?.66:0)
     camera.updateProjectionMatrix()
   }
   if(stage==='open')lens?.apply(camera,focus,distance)
   if(harbour){
     harbour.windows.color.setScalar(.013+light*.98)
     harbour.move(elapsed,light,zoom*ratio*camera.zoom)
   }
   lamps?.sparkle?.(recipient?elapsed-8:elapsed+1.3,light,zoom*ratio*camera.zoom,reduced)
   lamps?.fog?.(elapsed,zoom*ratio*camera.zoom)
   const shaking=globe?.update(elapsed,reduced,zoom*ratio*camera.zoom)
   flight?.(elapsed,warm?7:recipient?elapsed-9.42:elapsed+5,zoom*ratio*camera.zoom,reduced)
   plants?.frame(camera)
   rockets?.animate(skyTime,zoom*ratio*camera.zoom,reduced)
   const moving=dirty||stage==='opening'
   // Orbit changes the reflection camera, but city shadows live in light
   // space. Cache the fully unfolded map until another opening.
   const fixedCity=city&&!output&&stage==='open'&&!warm
   renderer.shadowMap.needsUpdate=fixedCity?!shadowReady:moving||!!plants?.changing||!!shaking
   shadowReady=fixedCity
   if(water&&rise>.01){
     book.visible=false
     water.update(renderer,world,camera,focus,skyTime,moving)
     book.visible=true
   }
   renderer.render(world,camera)
   dirty=false
   record(stamp,renderer.info.render.calls,renderer.info.render.triangles)
 }
 function record(time:number,calls:number,triangles:number){
   Object.assign(stats,{time,calls,triangles,ratio,stage,points:renderer.info.render.points,geometries:renderer.info.memory.geometries,textures:renderer.info.memory.textures})
 }
 const stats={}
 if(!output)Object.assign(window,{unfoldStats:stats})
 function loop(now:number){
   if(disposed)return
   const dt=now-last
   if(zoomIn!==Number(inspecting)){
     zoomIn=clamp(zoomIn+(inspecting?1:-1)*dt/860,0,1)
     dirty=true
   }
   if(stage==='open'&&lens?.advance(dt))dirty=true
   const prev=elapsed
   elapsed=(now-start)/1000
   if(stage==='opening'){
     if(prev<1.42&&elapsed>=1.42)play('paper')
     if(elapsed>=finish){dirty=true;stage='open';onStage(stage);play('chime')}
   }
   if(Math.abs(targetYaw-yaw)+Math.abs(targetTilt-tilt)>.0001){
     const u=1-Math.exp(-Math.min(65,dt)*.013)
     yaw=mix(yaw,targetYaw,u);tilt=mix(tilt,targetTilt,u)
     dirty=true
   }
   if(dt>0&&dt<250&&!document.hidden&&(!recipient||elapsed>3.58)){
     avg=.92*avg+.08*dt
     if(++frames>45){
       const next=avg>23?Math.max(Math.min(.74,cap),ratio*.84):avg<17.9?Math.min(cap,ratio*1.09):ratio
       if(Math.abs(next-ratio)>.035){ratio=next;resolution()}
       frames=0
     }
   }
   last=now
   draw(now)
   raf=requestAnimationFrame(loop)
 }
 function open(skip=false){
   cancelAnimationFrame(raf)
   dirty=true
   stage=skip||reduced?'open':'opening'
   elapsed=stage==='open'?finish:0
   start=performance.now()-elapsed*1000
   onStage(stage)
   play(stage==='open'?'chime':'seal')
   draw(performance.now())
   if(!reduced)raf=requestAnimationFrame(loop)
 }
 function shake(){
   if(!globe||stage!=='open'||(!reduced&&elapsed-lastShake<.24))return
   lastShake=elapsed;globe.shake(elapsed,reduced);play('paper')
   dirty=true
   if(reduced)draw(performance.now())
 }
 function reset(){
   inspecting=true
   targetYaw=-.26;targetTilt=0
   if(reduced){yaw=targetYaw;tilt=0;zoomIn=1}
   lens?.reset()
 }
 function inspect(){
   inspecting=!inspecting
   if(reduced)zoomIn=Number(inspecting)
   lens?.reset()
   return inspecting
 }
 const exploring=()=>!!lens&&stage==='open'
 function wheel(e:WheelEvent){
   if(!exploring())return
   e.preventDefault()
   const dy=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?height:1)
   lens.zoom(Math.exp(-clamp(dy*(e.ctrlKey?.009:.002),-.49,.49)),e.offsetX,e.offsetY)
 }
 if(lens){
   canvas.addEventListener('wheel',wheel,{passive:false})
   canvas.oncontextmenu=e=>{if(exploring())e.preventDefault()}
 }
 canvas.onpointerdown=e=>{
   canvas.setPointerCapture(e.pointerId)
   if(exploring()&&lens.down(e)){drag=undefined;return}
   drag={x:e.clientX,y:e.clientY,a:targetYaw,b:targetTilt,lastX:e.clientX,lastY:e.clientY,at:e.timeStamp,moved:false}
 }
 canvas.onpointermove=e=>{
   if(exploring()&&lens.move(e))return
   if(!drag||stage!=='open')return
   if(Math.hypot(e.clientX-drag.x,e.clientY-drag.y)>=7)drag.moved=true
   if(globe){
     // Touch pointer events can report zero movementX even during a swipe.
     const dx=e.clientX-drag.lastX,dy=e.clientY-drag.lastY
     const travel=Math.hypot(dx,dy)
     if(travel>=14){
       if(travel/Math.max(1,e.timeStamp-drag.at)>.47)shake()
       drag.lastX=e.clientX;drag.lastY=e.clientY;drag.at=e.timeStamp
     }
   }
   targetYaw=clamp(drag.a+(e.clientX-drag.x)*2.1/width,-.94,.94)
   targetTilt=clamp(drag.b+(e.clientY-drag.y)/height,-.115,.31)
   if(reduced){yaw=targetYaw;tilt=targetTilt;dirty=true;draw(performance.now())}
 }
 canvas.onpointercancel=e=>{lens?.end(e);drag=undefined}
 canvas.onpointerup=e=>{
   if(lens?.end(e))return
   if(!drag)return
   const tap=!drag.moved&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<7
   drag=undefined
   if(!tap)return
   if(stage==='sealed'){open();return}
   if(stage!=='open')return
   ray.setFromCamera(new T.Vector2(2*e.offsetX/width-1,1-2*e.offsetY/height),camera)
   if(globe)shake()
   if(plants?.tap(ray,elapsed))play('chime')
   if(rockets&&e.offsetY<height*.72){
     const p=ray.ray.at(camera.position.distanceTo(focus)+245,new T.Vector3())
     rockets.launch(clamp(p.x,-384,384),clamp(p.y,143,361),reduced?-.55:soundtrack(elapsed)+.93)
   }
   dirty=true
   draw(performance.now())
 }
 const observer=new ResizeObserver(resize)
 if(!output)observer.observe(canvas)
 resize()
 if(recipient){
   // Warm the same material and morph variants used in flight while the seal is waiting.
   model.visible=true
   renderer.compile(world,camera)
   draw(-1,true)
   dirty=true
 }
 else if(!reduced){start=performance.now();raf=requestAnimationFrame(loop)}
 return {open,inspect,reset,
   pause(value:boolean){
     if(disposed||reduced||recipient)return
     cancelAnimationFrame(raf)
     if(!value){last=performance.now();start=last-elapsed*1000;raf=requestAnimationFrame(loop)}
   },
   frame(seconds:number,orbit:number,push:number){
     elapsed=seconds
     stage=seconds>=finish?'open':'opening'
     if(yaw!==orbit||zoomIn!==push||elapsed<=finish+.2)dirty=true
     yaw=orbit;zoomIn=push
     draw(seconds*1000)
     const gl=renderer.getContext()
     if(gl.isContextLost()||gl.drawingBufferWidth!==width||gl.drawingBufferHeight!==height)throw Error("This device could not render the selected resolution. Try Standard quality.")
     return seconds<3.58?letter:canvas
   },zoom:(factor:number)=>lens?.zoom(factor),shake,reprint(){
   maps[1].image=paper(card,gold,true)[1]
   maps[1].needsUpdate=true
   draw(performance.now())
 },dispose(){
   disposed=true;cancelAnimationFrame(raf)
   observer.disconnect()
   letter?.remove()
   canvas.removeEventListener('wheel',wheel)
   canvas.oncontextmenu=null
   canvas.style.opacity=''
   canvas.onpointerdown=canvas.onpointermove=canvas.onpointerup=canvas.onpointercancel=null
   water?.dispose();release(world)
   renderer.renderLists.dispose()
   if(output){
     renderer.dispose();renderer.forceContextLoss()
     for(const el of [canvas,letter,stationery,...images])if(el)el.width=el.height=1
   }
 }}
}
