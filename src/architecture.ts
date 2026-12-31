import * as T from 'three'
import {Kit,material,mesh,type XYZ} from './model'
import {rng} from './art.js'
import {tower} from './eiffel'
import {hills,promenade,tank,oneWorld} from './districts'
import {monuments} from './monuments'
const {PI,sin,cos}=Math
const ink=0x101e36,slate=0x314866,ivory=0xffe5ac

export function architecture(root:T.Group,design:number,gold:string){
 const k=new Kit(),rand=rng(773+design)
 const box=k.box.bind(k),beam=k.beam.bind(k),part=k.part.bind(k)
 const paris=design===3,sf=design===1
 const halos:number[]=[]
 const lamp=()=>[0xffc66e,0xffe7ae,0xb26f33,0xffdeb6,0xe99b4e,0x8b9db2,0xf9af62][Math.floor(rand()*7)]
 const blues=[0x1a3766,0x365071,0x233657,0x506585,0x162949,0x685254,0x335465]
 function block(x:number,z:number,w:number,d:number,h:number,base=0,style=0,roof=true){
   const mid=base+h/2,top=base+h,paint=paris?[0xc1a47b,0xb8a17f,0x938c87,0x947261,0x847c75][Math.floor(rand()*5)]:blues[Math.floor(rand()*7)]
   box(x,mid,z,w-1,h,d-1,ink,'glass')
   const floors=Math.max(1,Math.floor(h/(paris?14:style===2?13:style===0?8.6:11))),step=h/floors
   for(let f=0;f<=floors;f++){
     const trim=f===floors||f===0||f%5===0
     box(x,base+step*f,z,w+(trim?2:0),trim?2.3:style===2?3.75:1.38,d+(trim?2:0),trim&&f===floors?gold:paint,trim?'metal':'')
   }
   // Separate projecting mullions and floor slabs leave lit panes set back into the walls.
   for(let wall=0;wall<4;wall++){
     const side=wall%2,sign=wall<2?1:-1
     const span=side?d:w,cols=Math.max(2,Math.floor(span/(paris?10:style===1?6:8)))
     const width=span/cols
     const facet=(u:number,y:number,a:number,b:number,recess:number,thick:number,color:any,finish='')=>{
       box(x+(side?sign*(w/2-recess):u),y,z+(side?u:sign*(d/2-recess)),side?thick:a,b,side?a:thick,color,finish)
     }
     for(let i=0;i<=cols;i++){
       const u=-span/2+i*width
       facet(u,mid,paris?3.75:style===1?1.45:style===2?3.3:1.95,h,0,2.6,i===0||i===cols?slate:paint)
       if((style===1&&i%3===0)||i===0)facet(u,mid,.85,h,-1.45,.5,gold,'metal')
       if(i===cols||wall===2)continue
       for(let j=0;j<floors;j++){
         if(rand()<(style===0?.47:.31)+.14*sin(x+j*.36))continue
         if(wall===0&&(i+3*j+Math.round(x))%7===0)halos.push(x+u+width/2,base+(j+.51)*step,z+d/2+1.7,19)
         facet(u+width/2,base+(j+.51)*step,width-(paris?4:3.1),step*(paris?.6:.51),.23,.58,lamp(),'light')
         if(paris&&wall===0){
           facet(u+width/2,base+(j+.51)*step,.64,step*.7,-.35,.9,paint)
           facet(u+width/2,base+(j+.66)*step,width-2,.71,-.35,.84,paint)
         }
       }
     }
     if(paris)for(const y of [top-13,top-39])if(y>4){
       facet(0,y,span,1.3,-2,5,ivory)
       facet(0,y+4,span,.85,-4,1,ink)
       for(let a=-span/2;a<span/2;a+=3.5)facet(a,y+2,.62,4,-4,.65,ink)
     }
   }
   if(!roof)return
   if(paris){
     box(x,top-2,z,w+3,2,d+3,paint)
     const geo=new T.CylinderGeometry(.48,.71,18,4,1,false,PI/4)
     geo.scale(w,1,d)
     mesh(root,geo,material(ink),x,top+9,z)
     box(x,top+18,z,w*.7,1.4,d*.7,slate)
     for(let a=-w/2+9;a<w/2-5;a+=14){
       box(x+a,top+6,z+d*.44,7,11,7,paint)
       box(x+a,top+6,z+d*.44+3.6,4,7,1,lamp(),'light')
       box(x+a,top+12,z+d*.44,9,1.7,8,paint)
       for(const s of [-1,1])beam([x+a+s*5,top+12,z+d*.44+4],[x+a,top+16,z+d*.44+4],1.3,gold)
     }
     for(let j=0;j<3;j++){
       const h=16+rand()*10
       box(x-w*.35+j*6,top+16,z-6,4,h,6,0x78493e)
       box(x-w*.35+j*6,top+16+h/2,z-6,5,2,7,0xc2a68e)
     }
   }else{
     box(x,top+1.5,z,w-1,2,d-1,slate)
     if(rand()>.15)box(x-w*.1,top+4,z,w*.45,5+rand()*9,d*.5,ink)
     for(let i=0;i<3;i++){
       const a=x+w*.24
       box(a,top+4,z-d*.22+i*5,5,4,4,paint)
       box(a,top+6,z-d*.22+i*5,4,.8,3,gold,'metal')
     }
     if(h>115){
       for(const s of [-1,1]){
         box(x,top+4,z+s*(d*.5-1),w,5,2,paint)
         box(x+s*(w*.5-1),top+4,z,2,5,d,paint)
         box(x,top+7,z+s*(d*.5-1),w,1,2,gold,'metal')
       }
       box(x,top+9,z,w*.41,8,d*.36,paint)
       box(x,top+14,z,w*.42,1,d*.39,gold,'metal')
     }
     if(!sf&&style===2&&w>31)tank(k,x+w*.16,z+8,top,w)
     if(rand()>.65)beam([x,top,z],[x,top+24,z],1.1,gold)
   }
 }
 // Stepped quays leave a clear channel in front for the reflecting water.
 box(0,3,-87,719,6,290,ink)
 box(0,6,-87,716,3,286,slate)
 const sparkle=paris?tower(k,root,gold):null
 const fog=sf?hills(root,k,halos):null
 for(let row=0;row<3;row++){
   const z=-195+row*66
   for(let left=sf?12:-352;left<332;){
     const w=Math.min(354-left,(paris?51:29)+rand()*30),x=left+w/2
     const h=paris?31+rand()*37+(2-row)*13:(24+rand()*91+(2-row)*37)*(1-.4*Math.abs(x)/355)*(sf&&x<0?.45:1)
     if(!(row===2&&((!sf&&!paris&&Math.abs(x+34)<94)||(sf&&Math.abs(x-146)<102)))){
       const d=35+rand()*16
       if(!paris&&h>91&&rand()<.49){
         block(x,z,w-4,d,h*.7,7,2,false)
         block(x,z,(w-4)*.76,d*.77,h*.3,7+h*.7,1)
       }else block(x,z,w-3,d,h,7,Math.floor(rand()*3))
     }
     left+=w
   }
 }
 if(paris)monuments(k,root,gold)
 else if(sf){
   // Transamerica Pyramid: four tapered faces and the outrigger shafts.
   const x=64,z=-57
   const pyramid=new T.CylinderGeometry(.8,32,247,4,1,false,PI/4)
   mesh(root,pyramid,material(0xcdbb90,.16),x,131,z)
   for(let i=0;i<29;i++){
     const r=45*(1-i/31)
     box(x,9+i*8,z,r+1,2,r+1,slate)
   }
   for(const s of [-1,1])box(x+s*14,115,z,7,127,13,ivory)
   for(let i=0;i<27;i++){
     const r=56-12*(i/27)**4
     part('cylinder',161,11+i*8,-71,r,8,r,0x213960,'glass')
     part('cylinder',161,15+i*8,-71,r+2,1.8,r+2,i%6===0?gold:0x7b96aa,'metal')
     for(let j=0;j<15;j++)if(rand()<.68){
       const a=(j-7)*.24
       box(161+sin(a)*r/2,11+i*8,-71+cos(a)*r/2,3.4,4,.9,lamp(),'light',a)
     }
   }
   part('ball',161,221,-71,44,27,44,0x88a5b6,'glass')
   block(230,-65,41,49,170,7,1)
 }else{
   const x=-47,z=-57
   for(const [b,h,w] of [[7,79,87],[86,65,69],[151,38,54],[189,89,43],[278,16,32],[294,13,21]])block(x,z,w,w*.81,h,b,1,false)
   for(let j=0;j<5;j++)part('cylinder',x,308+j*5,z,17-j*2,5,17-j*2,gold,'metal')
   part('cone',x,351,z,5,46,5,gold,'light')
   part('ball',x,373,z,4,4,4,ivory,'light')
   oneWorld(k,root,gold,halos)
   block(66,-50,45,50,183,7,1,false)
   for(let i=0;i<7;i++){
     const r=23-i*2.6,y=191+i*8
     part('ball',66,y,-50,r*2,r*2.2,r*2,0x889aae,'metal')
     for(let j=0;j<12;j++){
       const a=PI*j/6
       beam([66+r*sin(a),y,-50+r*cos(a)],[66+r*.65*sin(a+.23),y+12,-50+r*.65*cos(a+.23)],1.35,gold,'light')
     }
   }
   beam([66,232,-50],[66,282,-50],2,gold)
   block(159,-93,44,46,158,7)
   block(-231,-107,43,49,159,7)
   part('cone',-231,190,-107,43,52,43,slate)
   beam([-231,212,-107],[-231,237,-107],1.5,gold)
   liberty(k,root,gold)
 }
 for(let x=-332;x<348;x+=47){
   if(paris&&(Math.abs(x)<110||Math.abs(x-210)<72))continue
   if(sf&&x<8)continue
   const height=paris?34+rand()*15:16+rand()*40
   block(x,6,42,37,height,7,Math.floor(rand()*3))
   if(design===0){
     // Brick piers, lintels and exterior stairs along the warehouse frontage.
     const brick=x%3?0x974f37:0x935c4d
     for(const a of [-20,-12,-4,4,12,20])box(x+a,7+height/2,26,3.2,height,2.4,brick)
     for(let j=0;j<height-2;j+=10){
       box(x,7+j,26,43,2.6,2.3,brick)
       if(x%2===0&&j<height-10){
         box(x,7+j,29,21,1.4,6,ink)
         beam([x-9,7+j,32],[x+9,17+j,32],1.7,slate)
         beam([x-9,11+j,32],[x+9,21+j,32],.87,slate)
       }
     }
     box(x,8+height,25,44,2,6,0xd8b489)
   }
 }
 promenade(k,design,halos,gold)
 if(!paris)bridge(k,sf,gold)
 if(design===0)halos.push(-269,182,71,46,-47,373,-57,23)
 if(paris)halos.push(-12,361,3,27)
 const geo=new T.BufferGeometry()
 const data=new T.InterleavedBuffer(new Float32Array(halos),4)
 geo.setAttribute('position',new T.InterleavedBufferAttribute(data,3,0))
 geo.setAttribute('size',new T.InterleavedBufferAttribute(data,1,3))
 const glow=new T.ShaderMaterial({
   uniforms:{brightness:{value:1}},transparent:true,depthWrite:false,blending:T.AdditiveBlending,
   vertexShader:`
     attribute float size;
     void main(){
       gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
       gl_PointSize=clamp(size*1050./gl_Position.w,3.,65.);
     }`,
   fragmentShader:`
     uniform float brightness;
     void main(){
       vec2 d=gl_PointCoord-.5;
       gl_FragColor=vec4(1.,.58,.18,.31*exp(-17.*dot(d,d))*brightness);
     }`
 })
 const haze=new T.Points(geo,glow)
 haze.renderOrder=2
 root.add(haze)
 k.build(root)
 return {windows:k.lamps,glow,sparkle,fog}
}

function bridge(k:Kit,sf:boolean,gold:string){
 const [l,a,b,r]=sf?[-357,-297,-31,63]:[24,97,264,353],H=sf?151:105
 const paint=sf?0xe8512b:0xb89356,shadow=sf?0x8e2919:0x756046
 const box=k.box.bind(k),beam=k.beam.bind(k)
 box((l+r)/2,34,87,r-l,4,29,ink)
 for(let x=l+4;x<r-4;x+=8){
   box(x,36.3,87,4,.34,.85,ivory)
   for(const side of [-1,1])beam([x,30,87+side*13],[x+4,35,87+side*13],1.25,paint)
   if(Math.round(x)%3===0){
     const z=87+Math.sin(x)*8
     box(x,37,z,5,2,3,ivory)
     box(x+2,37,z,1,1,3,gold,'light')
   }
 }
 for(const z of [75,99])box((l+r)/2,31,z,r-l,1.5,2,paint)
 for(const x of [a,b]){
   box(x,6,87,30,12,39,slate)
   for(const z of [74,100]){
     box(x,H/2+4,z,10,H,9,paint)
     for(const s of [-4,0,4])box(x+s,H/2+4,z+5,1.3,H,1.5,s===-4?gold:shadow)
     box(x,H+5,z,11,3,10,gold,'metal')
   }
   if(!sf){
     for(const side of [-1,1]){
       const z=87+side*13
       for(let j=0;j<11;j++)box(x,10+j*8,z,13,1.4,10,0xc3a379)
       beam([x,67,z],[x,87,87],6,paint,'',true)
       box(x,105,z,15,7,13,0xc9aa74)
       box(x,110,z,16,3,14,gold,'metal')
     }
   }
   for(let i=0;i<(sf?5:2);i++){
     const y=H-i*(sf?24:19)
     box(x,y,87,9,6,30,paint)
     if(sf){
       for(let j=0;j<4;j++)box(x+5,y-3+j*2,87,1,1,24,shadow)
     }else box(x,y-3,87,11,1,33,gold)
   }
 }
 for(const z of [74,100]){
   box((l+r)/2,33,z,r-l,4,2,paint)
   for(const [s,e] of [[l,a],[a,b],[b,r]]){
     let prev:XYZ
     const count=Math.floor((e-s)/(sf?4.1:6))
     for(let i=0;i<=count;i++){
       const t=i/count,x=s+(e-s)*t
       const y=s===a?H-(H-49)*4*t*(1-t):s===l?39+(H-39)*t*t:39+(H-39)*(1-t)**2
       const pt:XYZ=[x,y,z]
       if(prev)beam(prev,pt,sf?3:2,paint)
       beam([x,35,z],pt,.91,sf?paint:gold)
       if(!sf&&i%3===0&&s===a)beam([x,36,z],[t<.5?a:b,H-6,z],.82,gold)
       if(sf&&i%3===0)k.part('ball',x,y+1,z,1.75,1.75,1.75,ivory,'light')
       k.part('ball',x,38,z,1.65,1.65,1.65,ivory,'light')
       prev=pt
     }
   }
 }
}

function liberty(k:Kit,root:T.Group,gold:string){
 const green=0x5ab2a1,x=-244,z=71
 for(const [y,w,h] of [[5,62,10],[13,48,7],[30,39,30],[47,49,5],[53,41,6]])k.box(x,y,z,w,h,w,0xa39276)
 for(let j=-2;j<=2;j++)k.box(x+j*7,31,z+20,4,19,2,ink)
 const robe=new T.LatheGeometry([[21,55],[15,82],[12,108],[16,124],[7,131]].map(([a,b])=>new T.Vector2(a,b)),48)
 const v=robe.attributes.position
 for(let i=0;i<v.count;i++){
   const u=v.getY(i),r=1+.135*sin(i*.87+u*.1)
   v.setXYZ(i,v.getX(i)*r+sin(u*.08)*3,u,v.getZ(i)*r)
 }
 robe.computeVertexNormals()
 mesh(root,robe,material(green,.34),x,0,z)
 k.part('ball',x,138,z,16,23,16,green)
 k.part('ball',x,139,z-4,19,21,15,0x428679)
 k.part('ball',x,137,z+7,3,4,5,green)
 for(let j=-1;j<=1;j+=2)k.box(x+j*3,139,z+7,4,1.2,1.2,0x347460)
 for(let i=-2;i<=2;i++){
   k.beam([x+12,118+i*4,z+6],[x-9,103+i*3,z+11],2.2,0x71c9ad)
   k.beam([x-9,103+i*3,z+11],[x-13+i*4,60,z+14],2.3,green)
 }
 k.part('cylinder',x,144,z,23,4,22,green)
 for(let i=0;i<=6;i++){
   const a=i*PI/6
   k.beam([x+8*cos(a),144+8*sin(a),z],[x+23*cos(a),144+22*sin(a),z],2,green)
 }
 k.beam([x-10,119,z],[x-18,139,z],12,green)
 k.beam([x-18,139,z],[x-25,164,z],8,green)
 k.part('cylinder',x-25,170,z,14,10,14,gold,'metal')
 k.part('ball',x-25,182,z,10,20,10,0xffae28,'light')
 k.beam([x+11,119,z],[x+18,98,z+7],12,green)
 k.box(x+17,110,z+11,14,23,6,0x378577,'metal',-.36)
}
