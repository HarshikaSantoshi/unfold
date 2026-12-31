import * as T from 'three'
import {Kit,material,mesh,type XYZ} from './model'

export function monuments(k:Kit,root:T.Group,gold:string){
 const box=k.box.bind(k),beam=k.beam.bind(k)
 const bronze=0xb07132,stone=0xe9c885
 // Extruded vaulted opening. A real cut-out keeps the view through the arch open at grazing angles.
 const profile=new T.Shape()
 profile.moveTo(-59,0);profile.lineTo(-59,110);profile.lineTo(59,110);profile.lineTo(59,0)
 profile.lineTo(25,0);profile.lineTo(25,49);profile.absarc(0,49,25,0,Math.PI,false);profile.lineTo(-25,0);profile.closePath()
 mesh(root,new T.ExtrudeGeometry(profile,{depth:47,bevelSize:1.4,bevelThickness:1.2,bevelSegments:2}),material(stone),200,6,36)
 for(const [h,w] of [[96,124],[103,121],[115,128],[122,119],[130,123]]){
   box(200,h,60,w,h===122?15:4,57,h===122?0xb39260:stone)
 }
 for(let x=-54;x<=54;x+=9)box(x+200,122,89,6,8,2,bronze)
 for(const s of [-1,1]){
   const x=200+s*42
   for(const h of [10,22,60,84])box(x,h,85,29,4,7,0xbf9f69)
   for(let i=0;i<5;i++){
     k.part('ball',x+7*Math.sin(i*3),32+i*9,86,9,14,7,0xa68154)
     k.part('ball',x+7*Math.sin(i*3),38+i*9,86,5,5,6,stone)
   }
   for(let i=0;i<3;i++)box(x+i*8-8,44,86,2,39,2,stone)
 }
 for(let i=0;i<20;i++){
   const arc=(a:number):XYZ=>[200+29*Math.cos(a),55+29*Math.sin(a),85]
   beam(arc(i*Math.PI/20),arc((i+1)*Math.PI/20),4,gold,'metal',true)
 }
 for(const [x,r,h] of [[-193,33,135],[-241,16,110],[-146,16,111],[225,29,126]]){
   k.part('cylinder',x,h/2,-123,r*2,h,r*2,0x9990a0)
   k.part('ball',x,h,-123,2*r,2.36*r,2*r,bronze,'metal')
   for(let j=0;j<15;j++){
     const a=j*2*Math.PI/15
     const p=(b:number):XYZ=>[x+r*Math.sin(a)*Math.cos(b),h+r*1.18*Math.sin(b),-123+r*Math.cos(a)*Math.cos(b)]
     for(let n=0;n<7;n++)beam(p(n*.22),p((n+1)*.22),1.35,gold)
     beam(p(0),[p(0)[0],h-26,p(0)[2]],3,stone)
   }
   for(const y of [h-30,h-6,h]){
     k.part('cylinder',x,y,-123,r*2+5,3,r*2+5,gold,'metal')
   }
   for(let j=0;j<18;j++){
     const a=j*Math.PI/9
     box(x+r*Math.sin(a),h-17,-123+r*Math.cos(a),3,13,2,stone,'light',a)
   }
   beam([x,h+r,-123],[x,h+r+27,-123],2,gold)
   beam([x-6,h+r+20,-123],[x+6,h+r+20,-123],2,gold)
 }
}
