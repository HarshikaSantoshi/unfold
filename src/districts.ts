import * as T from 'three'
import {Kit,mesh,material,type XYZ} from './model'
import {grid,lamp} from './craft'
import {rng} from './art.js'
import {vapor} from './away'

export function hills(root:T.Group,k:Kit,lights:number[]){
 const r=rng(619),ivory=0xffe7b8
 const hill=(x:number,z:number)=>12+Math.exp(-((x+222)**2/13500+(z+173)**2/19600))*93+(3*Math.sin(x*.042)+4*Math.cos(z*.04))
 const bank=grid(60,32,(u,v)=>{
   const x=-355+366*u,z=37-v*265
   return [x,hill(x,z),z]
 })
 const land=material(0x254349);land.side=T.DoubleSide
 mesh(root,bank,land)
 for(const axis of [0,1]){
   const side=grid(54,1,(u,v)=>{
    const x=axis?-355:-355+366*u,z=axis?37-265*u:37
    return [x,v?hill(x,z):7,z]
   })
   mesh(root,side,land)
 }
 // Stepped Queen Anne facades with a polygonal bay, painted trim, stair and steep gable.
 const paints=[0xc08372,0x649c98,0xc2a175,0x8b87ae,0xb56d54,0x7d97b5,0xe2b594]
 for(let row=0;row<3;row++)for(let j=0;j<9;j++){
   const x=-333+j*36+row*4,z=-170+row*68,base=hill(x,z)
   const color=paints[(j+row*4)%paints.length],roof=0x27304b
   const h=29+r()*12
   const block=(a:number,y:number,b:number,w:number,v:number,d:number,paint:number,finish='')=>k.box(x+a,base+y,z+b,w,v,d,paint,finish)
   block(0,h*.5-7,0,30,h+14,36,color)
   block(0,h,0,34,3,39,ivory)
   for(let i=0;i<8;i++){
     const dx=2*i
     block(0,h+i*2,0,31-dx*1.95,2.6,36,color)
     for(const s of [-1,1])block(s*(16-dx),h+i*2+2,0,3,3.2,39,roof)
   }
   for(const s of [-1,1])k.beam([x+s*17,base+h,z+20],[x,base+h+18,z+20],1.6,ivory)
   block(0,h+6,19,6,6,1,ivory,'light')
   block(7,10,19,7,16,2,roof)
   block(8,22,20,12,2,8,ivory)
   block(-6,h*.5,20,14,h-3,8,color)
   for(const y of [11,h-9]){
     for(const a of [-10,-5,0]){
       block(a,y,24,5,11,1,ivory)
       block(a,y,24.7,3.2,9,.8,r()>.24?0xffaf47:roof,'light')
       block(a,y,25,4,.75,1,ivory)
     }
     block(-5,y-6,24,17,1.7,5,ivory)
     block(8,y+1,19,6,8,1,0xffba65,'light')
   }
   for(let n=0;n<5;n++)block(8,1-n,20+n*2,9,4,3,ivory)
   block(9,h+7,-7,4,13,5,0x8c4832)
   lights.push(x-5,base+h-9,z+26,21)
 }
 for(let i=0;i<56;i++){
   const x=-342+r()*310,z=-213+r()*243
   if(Math.abs(z+170)<23||Math.abs(z+102)<23||Math.abs(z+34)<22)continue
   const y=hill(x,z)
   k.part('ball',x,y+7,z,10+r()*9,15+r()*24,12,0x225044)
 }
 return vapor(root,[[-244,68,-115],[-72,44,-59],[160,60,-210]],true)
}

export function promenade(k:Kit,design:number,lights:number[],gold:string){
 const r=rng(918)
 for(let x=-346;x<351;x+=12){
   k.box(x,5,56,11.7,6,6,0x485065)
   k.box(x,9,56,12,1.4,7,0x978569)
   if(design===3&&Math.abs(x+17)<95)continue
   if((x+346)%36===0)lamp(k,x,9,56,12,lights)
   else{
     k.box(x,11,56,1,6,1,0x97784f)
     k.box(x,14,56,12,1,1,0xab8150)
   }
   if(design===3&&Math.abs(x)>88&&x<140){
     k.part('rod',x,16,40,2,19,2,0x563835)
     k.part('ball',x,28,40,14,22+r()*10,14,r()<.46?0x4e5c43:0x817342)
   }
 }
 // A low excursion launch with a stepped gunwale, warm cabin and navigation lights.
 const cx=design===3?-181:design===1?201:-99
 for(let i=0;i<4;i++)k.box(cx,2+i,94,48+4*i,1.9,12+2*i,0xe3d7bc)
 k.box(cx,7,94,52,3,16,0x193049)
 k.box(cx,10,94,40,4,12,0xffb654,'light')
 for(let j=-20;j<=20;j+=5)k.box(cx+j,10,94,1,5,14,0x362521)
 k.box(cx,13,94,44,1,14,ivory)
 k.box(cx-9,16,94,10,6,11,0x152949)
 k.beam([cx-9,17,94],[cx-9,24,94],1,gold)
 lights.push(cx,10,101,25)
}
const ivory=0xffedcc
export function tank(k:Kit,x:number,z:number,y:number,w:number){
 const d=Math.min(15,w*.37)
 for(const a of [-1,1])for(const b of [-1,1]){
   k.beam([x+a*d*.46,y,z+b*d*.4],[x+a*d*.32,y+10,z+b*d*.32],1.3,0x1d2533)
 }
 k.part('cylinder',x,y+15,z,d,13,d,0x885436)
 for(let j=0;j<4;j++)k.part('cylinder',x,y+10+j*3,z,d+.8,.7,d+.8,0x2f3543,'metal')
 k.part('cone',x,y+25,z,d+2,7,d+2,0x485368,'metal')
}

// Square base and a diamond crown joined by eight tapering glass facets.
export function oneWorld(k:Kit,root:T.Group,gold:string,lights:number[]){
 const x=-153,z=-90,r=rng(143)
 const ring=(i:number):XYZ=>{
   const angle=i*Math.PI/4
   const w=i%2?40:23
   return [x+w*Math.sin(angle),i%2?42:264,z+w*Math.cos(angle)]
 }
 const geo=new T.BufferGeometry(),p:number[]=[],colors:number[]=[]
 for(let i=0;i<8;i++){
   const a=ring(i),b=ring(i+1),c=ring(i+2)
   const tone=new T.Color(i%2?0x548baf:0x20365c)
   for(const v of [a,b,c]){
     p.push(...v)
     colors.push(...tone.clone().multiplyScalar(v[1]>200?1.75:.56).toArray())
   }
   k.beam(a,b,1.32,0xa5cada)
   if(i%2===0)k.beam(a,c,2.1,gold,'light')
   const edge=(v:XYZ,t:number):XYZ=>[x+((v[0]-x)*t+(b[0]-x)*(1-t))*1.015,b[1]+(v[1]-b[1])*t,z+((v[2]-z)*t+(b[2]-z)*(1-t))*1.015]
   for(let j=1;j<43;j++){
     const t=j/43,A=edge(a,t),B=edge(c,t)
     k.beam(A,B,.86,j%8===0?0x98b9ca:0x152444,'',true)
     if(r()>.52&&j>6){
       const u=r()*.68
       const pane=(f:number):XYZ=>[A[0]+(B[0]-A[0])*f,A[1]+1.5,A[2]+(B[2]-A[2])*f]
       k.beam(pane(u),pane(u+.09+r()*.22),1.69,r()<.6?0x9ad6ee:ivory,'light',true)
     }
   }
 }
 geo.setAttribute('position',new T.Float32BufferAttribute(p,3))
 geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 geo.computeVertexNormals()
 const glass=material(0xffffff,.26,.3);glass.side=T.DoubleSide;glass.vertexColors=true
 mesh(root,geo,glass)
 k.box(x,24,z,57,38,57,0x243961,'glass')
 k.box(x,264,z,32,2,32,0x9ab7c9,'metal',Math.PI/4)
 for(let i=0;i<4;i++)k.part('cylinder',x,267+i*3,z,24-i*5,2,24-i*5,0x9bb5cc,'metal')
 k.beam([x,271,z],[x,329,z],2,gold)
 for(let j=0;j<5;j++)k.part('rod',x,279+j*8,z,3,3,3,j%2?ivory:0xd46d42,'light')
 k.part('ball',x,329,z,3.6,4,3.6,ivory,'light')
 lights.push(x,329,z,32)
}
