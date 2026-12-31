import * as T from 'three'
import {Kit,mesh,material,type XYZ} from './model'
import {rng} from './art.js'
import {halos,tau} from './craft'
const {sin,cos,PI}=Math

export function mumbai(root:T.Group,gold:string){
 const k=new Kit(),rand=rng(1973),lights:number[]=[]
 const box=k.box.bind(k),part=k.part.bind(k),beam=k.beam.bind(k)
 const wood=0x57372c,sand=0xc89052,cream=0xffdd9d,stone=0x91502b,brick=0x99432d,crimson=0xb91c23,navy=0x192f46
 const bulb=()=>[0xffbd60,0xffedba,0xe39943,0xffcc75,0x99603b][Math.floor(rand()*5)]
 const point=(x:number,y:number,z:number,d:number)=>lights.push(x,y,z,d)
 const ledge=(x:number,y:number,z:number,w:number,d:number)=>{
   box(x,y,z,w,3,d,sand)
   box(x,y+2,z,w+2,1.52,d+2,cream)
   box(x,y-2,z,w+1,1.18,d+1,stone)
 }
 // Ribbed onion domes with projecting drum galleries, lanterns and finials.
 function dome(x:number,y:number,z:number,r:number,paint:number){
   const profile=paint===crimson?[[1,0],[.99,.19],[.91,.44],[.75,.69],[.52,.88],[.27,1],[.17,1.03]]:[[.97,0],[1,.11],[.94,.4],[.84,.64],[.68,.85],[.48,1.02],[.2,1.2],[.09,1.31]]
   const geo=new T.LatheGeometry(profile.map(([w,h])=>new T.Vector2(w*r,h*r)),36)
   mesh(root,geo,material(paint,.16,.52),x,y,z)
   for(let j=0;j<16;j++){
     const a=j*tau/16
     const at=(p:number[]):XYZ=>[x+r*p[0]*sin(a),y+r*p[1],z+r*p[0]*cos(a)]
     for(let i=1;i<profile.length;i++)beam(at(profile[i-1]),at(profile[i]),r*.022,paint===crimson?0xf78345:gold)
     box(x+r*.897*sin(a),y-.23*r,z+r*.897*cos(a),r*.13,r*.26,r*.064,bulb(),'light',a)
   }
   for(const [h,w,col] of [[-.42,2.18,cream],[-.2,1.79,brick],[-.05,2.06,gold],[.06,2.03,stone],[1.3,.42,gold]] as [number,number,T.ColorRepresentation][])
     part('cylinder',x,y+r*h,z,w*r,r*(h===-.2?.38:.096),w*r,col,'metal')
   if(paint===crimson){
     part('cylinder',x,y+r*1.065,z,r*.46,r*.09,r*.46,trim)
     for(let j=0;j<8;j++)part('rod',x+r*.141*sin(j*PI/4),y+r*1.22,z+r*.141*cos(j*PI/4),r*.046,r*.3,r*.046,cream)
     part('ball',x,y+r*1.4,z,r*.38,r*.33,r*.38,crimson)
     part('rod',x,y+r*1.65,z,r*.04,r*.36,r*.04,gold)
     return
   }
   part('ball',x,y+r*1.44,z,r*.24,r*.24,r*.24,gold,'metal')
   part('cone',x,y+r*1.68,z,r*.102,r*.58,r*.102,gold,'metal')
 }
 // The main chhajja projects over a deep row of brackets. The smaller
 // portals sit inside blind pointed arches with pierced screens above.
 const basalt=0xb8895a,trim=0xe3b77c,recess=0x794c32
 const curve=(r:number,h:number,t:number):[number,number]=>[
   r*Math.sign(t)*(sin(Math.abs(t)*PI/2)),
   h*(.69*cos(t*PI/2)+.31*(1-Math.abs(t)))]
 function mould(x:number,y:number,z:number,r:number,h:number,d:number,color:number){
   for(let j=-12;j<12;j++){
     const [a,b]=curve(r,h,j/12),[c,e]=curve(r,h,(j+1)/12)
     beam([x+a,y+b,z],[x+c,y+e,z],d,color,'',true)
   }
 }
 function gate(x:number,w:number,d:number,h:number,r:number,spring:number,rise:number){
   const wall=new T.Shape()
   wall.moveTo(-w/2,0);wall.lineTo(-r,0)
   for(let j=-12;j<=12;j++){
     const [a,b]=curve(r,rise,j/12)
     wall.lineTo(a,b+spring)
   }
   wall.lineTo(r,0);wall.lineTo(w/2,0);wall.lineTo(w/2,h);wall.lineTo(-w/2,h);wall.closePath()
   mesh(root,new T.ExtrudeGeometry(wall,{depth:d,bevelEnabled:false}),material(basalt),x,10,7-d/2)
   const main=r>10,lip=main?92:73
   ledge(x,lip,7,w+6,d+10)
   ledge(x,h+10,7,w+1,d+2)
   box(x,h+13,7,w,.65,d,0x916542)
   for(const a of [-1,1])box(x+a*(w/2-1),h+14,7,2,3,d,basalt)
   for(const side of [-1,1]){
     const z=7+side*d/2
     mould(x,10+spring,z,r+.6,rise+.6,1.7,trim)
     mould(x,10+spring,z,r+2,rise+2,.67,recess)
     for(const sign of [-1,1]){
       box(x+sign*(r+.84),10+spring/2,z,1.7,spring,2,trim)
       box(x+sign*(r+.84),10+spring,z,3,2,3,trim)
       part('cylinder',x+sign*(r+.8),13,z,3.4,4,3.4,stone)
       part('ball',x+sign*(main?20:8),main?66:37,z,3,3,1.6,stone)
     }
     const span=4
     for(let j=-span;j<=span;j++){
       const u=x+j*(main?6.5:4.8)
       box(u,lip-5,z,2,9,5,trim)
       box(u,lip-3,z,2.6,3,8,basalt)
       box(u,lip-9,z,2.4,2,3,stone)
     }
     box(x,lip-11,z,w,1,2,stone)
     box(x,lip-10,z,w,1,2,trim)
     for(let j=-10;j<=10;j++)box(x+j*w/21,h+14.6,z,w/25,3.9,2,basalt)
     if(!main){
       const u=x-Math.sign(x)*4
       // Framed jali tympanum.
       mould(x,43,z,12,14,1.4,trim)
       mould(x,43,z,13.3,15,.7,recess)
       for(const sign of [-1,1]){
         box(x+sign*12,26,z,1.5,33,2,trim)
         box(x+sign*14,34,z,.78,49,1.2,stone)
       }
       for(let j=-4;j<=4;j++){
         const ht=13-.43*j*j
         box(x+j*2.42,43+ht/2,z,2,ht,.95,recess)
         box(x+j*2.42,43+ht/2,z+side*.5,1.22,ht,.45,0xd09a57,'light')
       }
       for(let j=0;j<5;j++)box(x,43+j*2.6,z+side,24-j*j*.8,.65,.8,trim)
       for(const y of [40,58,77,85])box(x,y,z,y===40?21:y===58?28:w,1,2,trim)
       for(let j=-6;j<=6;j++)part('ball',u+j*2.7,81,z,2,3,1.6,trim)
       for(let j=0;j<9;j++)box(x+Math.sign(x)*19,14+j*5.4,z,10,.38,.7,0x956942)
     }else{
       for(const y of [72,75,97,107])box(x,y,z,w,1,2,trim)
       for(let j=-1;j<=1;j++)box(x,102+j*2,z,39-Math.abs(j)*6,.7,.6,0x96653b)
     }
   }
 }
 box(-3,7,5,197,9,100,0xaf7e50)
 gate(-3,76,70,101,19,31,26)
 for(const s of [-1,1]){
   gate(-3+s*65,54,53,78,5.1,17,7)
   for(const v of [-1,1]){
     const x=-3+s*37,z=7+v*34
     const oct=(y:number,w:number,h:number,tone:number)=>part('rod',x,y,z,w,h,w,tone,'',PI/8)
     oct(47,19,74,basalt);oct(98,16,34,basalt);oct(122,12,16,trim)
     for(const [y,w] of [[12,26],[15,24],[18,23],[21,22],[71,20],[76,21],[88,18],[92,20],[111,17],[114,16],[130,14]]){
       oct(y,w,2,trim);oct(y-1.45,w-.6,1,recess)
     }
     for(let j=0;j<8;j++){
       const a=j*PI/4
       box(x+5.6*sin(a),122,z+5.6*cos(a),1.74,8,1,stone,'',a)
       box(x+8.9*sin(a),88,z+8.9*cos(a),1.5,5,2,trim,'',a)
       box(x+9.7*sin(a),73,z+9.7*cos(a),1.8,4,2,trim,'',a)
     }
     for(let j=0;j<5;j++)oct(132+j*1.6,13-j**1.45,1.85,j%2?stone:basalt)
     oct(141,1,6,trim)
     point(x,20,z+v*10,35)
   }
   for(const a of [22,53,75])point(-3+s*a,20,43,27)
 }
 for(let i=-3;i<=3;i++)box(-3,3+i,58-i*2,54,1.1,3,cream)
 // Shaded Indo-Deco colonnades along the inner sweep of the bay.
 for(let i=0;i<10;i++){
   const x=-61+42*i,z=-88+10*cos(i*.61),h=31+8*cos(2*i)
   box(x,9+h/2,z,40,h,45,0xaa7550)
   for(let j=0;j<4;j++){
     const u=x-15+j*10
     box(u,19,z+23,6,14,2,bulb(),'light')
     box(u,12+h*.65,z+23,6,6,2,bulb(),'light')
     part('rod',u-4.6,9+h/2,z+25,2.7,h,2.7,cream)
   }
   ledge(x,9+h,z,42,51)
   if(i%2===0)dome(x,17+h,z,11,0x539187)
 }
 // Waterfront arcade, projecting oriels and gabled dormers.
 const slate=0x705045
 for(let j=-3;j<=3;j++){
   const end=Math.abs(j)===3,middle=j===0
   const x=-198+35*j,z=-49+(middle?14:end?9:0),h=middle?111:end?92:78
   box(x,9+h/2,z,35,h,68,slate)
   for(const side of [-1,1]){
     const face=z+side*34
     for(let floor=0;floor<Math.floor(h/13);floor++){
       const y=16+floor*13,bays=floor===0?2:3
       box(x,y-6,z,35.2,1.8,71,trim)
       for(let col=0;col<bays;col++){
         const u=x+(col-(bays-1)/2)*35/bays
         const bay=!middle&&!end&&floor>=2&&floor<=4
         const f=face+side*(bay?4:1)
         const w=floor===0?13:7.5
         if(bay)box(u,y,face,9,13,7,brick)
         box(u,y-1,f,w,9,1,rand()<.16?navy:bulb(),'light')
         box(u,y-1,f+side,.63,9,.6,wood)
         box(u,y+1,f+side,w,.76,.63,wood)
         for(const a of [-1,1])box(u+a*w*.57,y-1.4,f,1.3,10,2,cream)
         if(!bay){
           part('ball',u,y+2,f,w,6,1.3,0xffb960,'light')
           mould(u,y+2,f+side,w*.56,3.6,1.16,cream)
         }else{
           box(u,y-5,f,11,1.4,5,cream)
           for(const a of [-1,1])box(u+a*2.4,y,f+side,.6,10,1,cream)
           if(floor===4)for(const a of [-1,1])
             beam([u+a*5.7,y+5,f+side],[u,y+11,f+side],1.52,trim,'',true)
         }
         if(side===1&&col===1)point(u,y,f+2,17)
       }
       box(x,y-3,face+side*(floor>=2&&floor<=4?6:2),35,1,1,trim)
     }
     for(const u of [-16,16])box(x+u,h/2+9,face,2.4,h+3,4,cream)
     if(end||middle)for(let i=-3;i<=3;i++)for(let y=16;y<h+7;y+=13){
       box(x+side*18,y,z+9*i,1,8,5,bulb(),'light')
       box(x+side*18,y,z+9*i+4,2,12,1.35,cream)
     }
   }
   ledge(x,h+9,z,36,73)
   box(x,h+12,z,34,1,70,0x853c32)
   if(middle){
     part('cylinder',x,121,z,43,21,43,slate)
     dome(x,139,z,23,crimson)
     for(const a of [-1,1]){
       part('rod',x+a*17,119,z+19,10,28,10,trim)
       dome(x+a*17,134,z+19,5.8,crimson)
       beam([x+a*17,109,z+38],[x,122,z+38],2,cream,'',true)
     }
   }else if(end){
     for(const a of [-1,1]){
       const u=x+Math.sign(j)*10,f=z+a*25
       part('rod',u,71,f,20,70,20,slate)
       for(let y=44;y<=98;y+=13){
         part('rod',u,y-6,f,22,2,22,trim)
         for(let i=0;i<8;i++)box(u+9.55*sin(i*PI/4),y,f+9.55*cos(i*PI/4),4,8,1,bulb(),'light',i*PI/4)
       }
       dome(u,112,f,11,crimson)
     }
   }else{
     for(let i=0;i<7;i++)box(x,89+i,z,35,1.1,65-i*9,0x873038)
     for(const u of [-9,9])for(const a of [-1,1])
       beam([x+u+a*6,87,z+34],[x+u,93,z+34],1.5,cream,'',true)
   }
 }

 // Rounded sea-facing residential towers with shaded balcony ribbons.
 const skyline=rng(414)
 for(let i=0;i<19;i++){
   const x=-332+i*37,z=-197+(i%2)*47
   const h=(i<7?81:109)+skyline()*79+111*Math.exp(-(((i-12)/2.6)**2))
   const w=28+skyline()*16,round=i%3===1
   const pane=[0x173c56,0x254a6f,0x485475,0x1c3b60][i%4]
   const kind=round?'cylinder':'box'
   part(kind,x,h/2,z,w,h,w,pane,'glass')
   const floors=Math.floor(h/9)
   for(let j=0;j<floors;j++){
     const y=j*9+6
     part(kind,x,y-3,z,w+3,j%4?1.63:2.75,w+3,j%4?0x688597:0xb2997a,'metal')
     for(let a=-4;a<=4;a++){
       if(skyline()<.36)continue
       const angle=round?a*.44:Math.sign(a)*(Math.abs(a)>2?PI/2:0)
       const shift=round?0:Math.abs(a)>2?Math.sign(a)*(Math.abs(a)-3.5)*w*.42:a*w*.18
       box(x+sin(angle)*w*.5+cos(angle)*shift,y,z+cos(angle)*w*.5-sin(angle)*shift,w*.114,4.45,.81,skyline()<.24?0xa2cbe3:bulb(),'light',angle)
     }
   }
   const top=floors*9+6
   part(kind,x,top,z,w+3,2,w+3,i%3?gold:0x80dcff,'light')
   part(kind,x,top+6,z,w*.75,10,w*.72,pane)
   for(const u of [-1,1])beam([x+u*9,top,z],[x+u*9,top+13+i%5*3,z],1.03,gold)
 }
 // Crescent promenade and its double row of lamps.
 box(0,3,-114,716,7,244,navy)
 const road=(t:number):XYZ=>[-352+t*704,9,55-47*sin(t*PI)**2]
 let prev:XYZ
 for(let j=0;j<=78;j++){
   const p=road(j/78),[x,y,z]=p
   box(x,4,z-30,10,7,58,0x39495a)
   if(prev)beam(prev,p,5.5,0xd8ab67,'',true)
   prev=p
   if(Math.abs(x)<96)continue
   part('rod',x,y+6,z,1,13,1,stone)
   part('ball',x,y+13,z,3.1,3.1,3.1,0xffd78c,'light')
   point(x,y+13,z,17)
   if(j%4===0&&x<0){
     beam([x,9,z-9],[x+3,36,z-9],2,0x614831)
     for(let i=0;i<9;i++){
       const a=i*2.4
       beam([x+3,36,z-9],[x+3+9*cos(a),40,z-9+9*sin(a)],3,0x467247,'')
       beam([x+3+9*cos(a),40,z-9+9*sin(a)],[x+3+14*cos(a),32,z-9+14*sin(a)],3.7,0x305c38,'')
     }
   }
 }
 // Twin decks with diamond legs converging into parallel anchor heads.
 for(const side of [-1,1]){
   const z=59+side*10
   box(223,38,z,268,4,19,0x71829a)
   box(223,40,z,268,1,18,navy)
   for(const a of [-1,1]){
     box(223,41,z+a*9,268,1.7,1.1,cream)
     box(223,41.8,z+a*9,268,.72,1.2,gold,'light')
   }
   for(let x=92;x<355;x+=8)box(x,40.6,z,4,.15,.47,cream)
   for(let x=97;x<357;x+=20){
     part('rod',x,44,z+side*8,.64,7,.64,cream)
     part('ball',x,48,z+side*8,1.55,1.55,1.55,0xffde8f,'light')
     point(x,48,z+side*8,8)
   }
   for(const x of [100,221,346]){
     box(x,18,z,5,36,8,0x95a2aa)
     box(x,34,z,9,4,16,trim)
   }
   for(const x of [157,289]){
     box(x,5,z,32,7,20,0x738499)
     for(const sign of [-1,1]){
       for(const a of [-1,1]){
         beam([x+sign*9,8,z+a*6],[x+sign*12,38,z+a*10],4.4,0xbacbcd,'',true)
         beam([x+sign*12,38,z+a*10],[x+sign*1.3,109,z+a*1.2],3.85,0xd2d8da,'',true)
       }
       for(let j=0;j<13;j++){
         const u=x+sign*(16+j*3.89),v=109+j*2.74
         beam([x+sign*2.3,v,z],[u,41,z],.94,j%4?side>0?0xffdda5:0xb3b4ba:0xffbf64,'light')
         box(u,41,z,1.85,1.6,1.4,trim)
       }
     }
     box(x,126,z,5.9,40,5.6,0xd7d9cf)
     box(x,126,z+2.84,1.2,38,.4,0x8896a0)
     part('ball',x,147,z,2.3,2.3,2.3,0xff6d31,'light')
   }
 }
 k.build(root)
 const glow=halos(root,lights,0xffb84b,.38)
 const launches=[-221,-55,199].map((x,i)=>{
   const hull=new T.Group(),b=new Kit()
   root.add(hull)
   for(let n=0;n<4;n++)b.box(0,n+1,0,27+3*n,1.5,8+n,cream)
   b.box(0,6,0,31,2,11,navy)
   b.box(-2,9,0,21,4,9,0xffcd70,'light')
   for(let n=-12;n<=8;n+=5)b.box(n,9,0,1,4,10,stone)
   b.box(-2,12,0,25,2,11,cream)
   b.part('rod',0,16,0,1,9,1,gold)
   b.build(hull)
   return {x,hull,i}
 })
 return {windows:k.lamps,glow,move(t:number,light:number,scale:number){
   glow.uniforms.intensity.value=light*.47;glow.uniforms.pixelScale.value=scale
   for(const {x,hull,i} of launches){
     hull.position.set(x+56*sin(.153*t+i*3),1+.55*sin(t*2.3+i),87+i*7+10*sin(.27*t+i))
     hull.rotation.set(0,.24*cos(t*.18+i),.03*sin(2.4*t+i))
   }
 }}
}