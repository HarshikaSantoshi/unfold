import * as T from 'three'
const {clamp,lerp}=T.MathUtils
type Point={x:number,y:number}
type Frame=Point & {span:number}

// Translate the eye and focus in the image plane. Use optical magnification
// to keep the near plane outside the sculpture, even at maximum zoom.
export function explore(canvas:HTMLCanvasElement,design:number,still:boolean,refresh:()=>void){
 const winter=design===5,air=design===6,flowers=design===2||design===4
 const max=winter?6.7:air?5.9:flowers?4.8:6.2
 const origin={scale:1,x:0,y:0},goal={...origin},pose={...origin}
 // Content samples in model space keep the upper corners reachable only
 // where there is a tower, balloon or flower, including after orbiting.
 const anchors:number[][]=air?[[-75,310,-28,75],[153,257,-85,62],[-249,200,-121,50],[277,291,-174,39],[50,161,-149,38]]:
   flowers?[[-218,167,0,103],[-132,223,-44,98],[-22,255,-86,102],[122,216,-40,114],[218,175,-12,95]]:
   winter?[[0,209,-57,197]]:design===3?[[-17,277,0,58],[-17,170,0,75],[-208,125,-145,71],[205,126,-124,74]]:
   design===0?[[-47,290,-57,57],[-153,232,-90,62],[66,218,-50,56]]:[[64,176,-57,65],[161,182,-71,48],[-204,121,-131,89]]
 for(let x=-300;x<=300;x+=75){
   for(const z of [-195,0,194])anchors.push([x,0,z,96])
   if(!winter)anchors.push([x,air?36:flowers?94:99,air?-50:flowers?15:-88,air?51:78])
 }
 const point=new T.Vector3()
 function limit(camera:T.Camera){
   let best=Infinity,x=0,y=0
   const margin=.38*Math.min(canvas.clientHeight,canvas.clientWidth)/(pixels*pose.scale)
   for(const [a,b,c,r] of anchors){
     point.set(a,b,c).applyMatrix4(camera.matrixWorldInverse)
     const dx=point.x-pose.x,dy=point.y-pose.y
     const d=Math.hypot(dx,dy),outside=d-r-margin
     if(outside<=0)return
     if(outside<best){best=outside;x=dx*outside/d;y=dy*outside/d}
   }
   pose.x+=x;pose.y+=y
   goal.x=pose.x;goal.y=pose.y
 }
 const right=new T.Vector3(),up=new T.Vector3()
 let pixels=1
 const touches=new Map<number,Point>()
 let previous:Frame|null=null
 function update(){
   if(still){Object.assign(pose,goal);refresh()}
 }
 function zoom(multiplier:number,x=canvas.clientWidth/2,y=canvas.clientHeight/2){
   const old=goal.scale
   goal.scale=clamp(old*multiplier,.8,max)
   const change=(1/old-1/goal.scale)/pixels
   goal.x+=(x-canvas.clientWidth/2)*change
   goal.y-=(y-canvas.clientHeight/2)*change
   const spread=clamp(goal.scale-.71,.24,1)
   const dx=(winter?194:flowers?310:346)*spread
   const dy=(winter?196:air?246:212)*spread
   goal.x=clamp(goal.x,-dx,dx)
   goal.y=clamp(goal.y,-dy,dy)
   if(winter){
     const d=Math.hypot(goal.x,goal.y)
     if(d>194){goal.x*=194/d;goal.y*=194/d}
   }
   update()
 }
 function frame():Frame{
   const [a,b]=touches.values()
   return b?{x:(a.x+b.x)/2,y:(a.y+b.y)/2,span:Math.max(5,Math.hypot(a.x-b.x,a.y-b.y))}:{...a,span:0}
 }
 return {
   zoom,
   reset(){Object.assign(goal,origin);update()},
   advance(dt:number){
     const weight=1-Math.exp(-Math.min(dt,66)*.019)
     let moved=false
     for(const key of ['scale','x','y'] as const){
       if(pose[key]===goal[key])continue
       moved=true
       pose[key]=Math.abs(pose[key]-goal[key])<.0001?goal[key]:lerp(pose[key],goal[key],weight)
     }
     return moved
   },
   apply(camera:T.PerspectiveCamera,focus:T.Vector3,distance:number){
     pixels=canvas.clientHeight*camera.zoom/(2*distance*Math.tan(camera.fov*Math.PI/360))
     if(pose.scale===1&&!pose.x&&!pose.y)return
     if(pose.scale>1.3)limit(camera)
     right.setFromMatrixColumn(camera.matrixWorld,0).multiplyScalar(pose.x)
     up.setFromMatrixColumn(camera.matrixWorld,1).multiplyScalar(pose.y)
     camera.position.add(right).add(up);focus.add(right).add(up)
     camera.zoom*=pose.scale
     camera.updateProjectionMatrix();camera.updateMatrixWorld()
   },
   down(e:PointerEvent){
     touches.set(e.pointerId,{x:e.clientX,y:e.clientY})
     if(touches.size>1||e.button===2||previous){previous=frame();return true}
     return false
   },
   move(e:PointerEvent){
     if(!touches.has(e.pointerId))return false
     touches.set(e.pointerId,{x:e.clientX,y:e.clientY})
     if(!previous)return false
     const next=frame(),last=previous
     previous=next
     if(next.span||e.pointerType!=='touch'){
       goal.x-=(next.x-last.x)/(pixels*goal.scale)
       goal.y+=(next.y-last.y)/(pixels*goal.scale)
       const rect=canvas.getBoundingClientRect()
       zoom(next.span&&last.span?next.span/last.span:1,next.x-rect.left,next.y-rect.top)
     }
     return true
   },
   end(e:PointerEvent){
     touches.delete(e.pointerId)
     if(!previous)return false
     previous=touches.size?frame():null
     return true
   }
 }
}
