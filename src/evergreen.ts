import * as T from 'three'
import {Kit,mesh,material,type XYZ} from './model'
import {tau} from './craft'
import {rng} from './art.js'
const {sin,cos,PI,pow}=Math

// Batch the irregular boughs and their snow into one indexed surface.
// The two sides share a material but have different baked occlusion.
export class Surfaces{
 private points:number[]=[]
 private colors:number[]=[]
 private indices:number[]=[]
 patch(cols:number,rows:number,sample:(u:number,v:number)=>[XYZ,T.Color]){
   for(let i=0;i<=rows;i++)for(let j=0;j<=cols;j++){
     const index=this.points.length/3
     const [p,c]=sample(2*j/cols-1,i/rows)
     this.points.push(...p);this.colors.push(c.r,c.g,c.b)
     if(i&&j)this.indices.push(index-cols-2,index-cols-1,index,index-cols-2,index,index-1)
   }
 }
 build(root:T.Group){
   const g=new T.BufferGeometry()
   g.setAttribute('position',new T.Float32BufferAttribute(this.points,3))
   g.setAttribute('color',new T.Float32BufferAttribute(this.colors,3))
   g.setIndex(this.indices);g.computeVertexNormals()
   this.points=[];this.colors=[];this.indices=[]
   const m=material(0xffffff,0,.96)
   m.vertexColors=true;m.side=T.DoubleSide
   return mesh(root,g,m)
 }
}

export function forest(k:Kit,surfaces:Surfaces,glints:number[],light:number[]){
 const r=rng(14891)
 function star(x:number,y:number,z:number,size:number){
   const tip=(i:number):XYZ=>{
     const t=i*PI/5,r=size*(i%2?.44:1)
     return [x+sin(t)*r,y+cos(t)*r,z]
   }
   for(let i=0;i<10;i++){
     const a=tip(i),b=tip(i+1)
     for(const s of [-1,1])surfaces.patch(1,1,(u,v)=>{
       const t=(u+1)/2
       return [[x+(a[0]*(1-t)+b[0]*t-x)*v,y+(a[1]*(1-t)+b[1]*t-y)*v,z+s*size*.32*(1-v)],
         new T.Color(i%2?0xffa129:0xffef87).multiplyScalar(i%2?1.8:3.4)]
     })
     k.beam(a,b,size*.083,0xffdf77,'light')
   }
   light.push(x,y,z+size*.38,size*3.56)
 }
 return (x:number,y:number,z:number,h:number,width:number,festive=false)=>{
   const lean=(r()-.5)*h*.067
   const levels=festive?13:Math.round(6+h/35)
   const at=(t:number,angle:number,length:number,dy:number,off=0):XYZ=>[
     x+lean*t*t+sin(angle)*length+cos(angle)*off,y+t*h+dy,z+cos(angle)*length-sin(angle)*off]
   k.beam([x,y-2,z],at(.967,0,0,0),width*.105,0x49333a,'')
   const foliage=new T.Color([0x164244,0x164441,0x12383b,0x285348][Math.floor(r()*4)])
   const radius=(t:number)=>width*pow(Math.max(0,1.011-t),.635)
   const density=festive?.43:.8+r()*.17
   // Short interior shoots fill the spaces between whorls. A cluster
   // of upright branch tips carries the last snow over the leader.
   surfaces.patch(16,18,(u,v)=>{
     const a=u*PI,t=.135+v*.846
     const d=radius(t)*(.39+.092*sin(a*7+v*8)+.113*cos(v*53+a*3))
     return [at(t,a,d,0),foliage.clone().multiplyScalar(.42+.24*v)]
   })
   for(let j=0;j<21;j++){
     const a=2.4*j,t=.694+.0146*j
     const length=radius(t)*(1.07+.21*cos(2*a))
     surfaces.patch(4,3,(u,v)=>{
       const d=length*v*(1-u*u*.36)
       const hTip=h*((t-.827)*.15+.025*sin(a))*v-h*.027*u*u+.018*h*sin(PI*v)
       return [at(t,a,d,hTip,u*length*(.55-.42*v)),new T.Color(j%3?0xcfe4fa:0x225659).multiplyScalar(.61+.51*v)]
     })
   }
   let phase=r()*tau
   for(let tier=0;tier<levels;tier++){
     const t=.15+.815*tier/(levels-1)
     const n=Math.round((festive?14:10)-5*t+r()*2)
     phase+=2.4
     for(let j=0;j<n;j++){
       const a=phase+(j+r()*.31)*tau/n
       const reach=radius(t)*(.79+r()*.36)
       const span=reach*(.32+.12*r())+width*.048
       const sag=(.15+r()*.29)*reach,hook=reach*(.09+.21*r())
       const lift=(r()-.47)*h*.073*(1-t*.53)
       const drift=span*(.23+r()*.28)
       const bough=(u:number,v:number,snow:boolean):[XYZ,T.Color]=>{
         const f=sin(v*PI),e=Math.abs(u)
         const w=(.28+.73*f**.73)*(1-.76*v**6)
         const d=v*reach*(1-.26*e*e)
         const flank=u*w*span
         const rise=lift-sag*v+hook*v**4+.013*h*v*t**5-.024*h*t*t*e*e*v
         const ridge=drift*w*(1-u*u)
         const shade=.4+.59*v+.21*t-.15*e
         const c=snow?new T.Color(0xd8e8ff).multiplyScalar(.56+.39*v+.18*t-.16*e+.074*r()):
             foliage.clone().multiplyScalar(shade*(.78+r()*.42))
         return [at(t,a,d,rise+ridge+(snow?drift*(.21+.57*w+.14*r()):0),flank),c]
       }
       surfaces.patch(2,4,(u,v)=>bough(u,v,false))
       // Side sprays droop away from each central shoot.
       for(const side of [-1,1])for(const q of [.28,.54,.73]){
         const l=.17+r()*.18
         surfaces.patch(1,1,(u,v)=>{
           const b=.82+q*.33
           const d=(q+l*v+u*.14*(1-v))*reach
           const dy=lift-sag*q+hook*q**4-drift*v*(1.2+.74*q)
           return [at(t,a,d,dy,side*span*((.17+v*b*(1-q*.62))*(1-.81*v*u*u))),foliage.clone().multiplyScalar(.46+.69*v)]
         })
       }
       if(r()<density)surfaces.patch(4,4,(u,v)=>bough(u*.92,.07+v*.894,true))
       if(festive&&j%2===0&&tier%2===0&&t<.88){
         const p=at(t,a,.95*reach,lift-sag+hook-1.25)
         const d=width*(.074+.053*r())
         k.part('ball',...p,d,d,d,r()>.44?0xb61925:0xffb23c,'metal')
         k.part('rod',p[0],p[1]+d*.54,p[2],d*.35,d*.3,d*.35,0xe7b352,'metal')
       }
     }
   }
   if(festive){
     let prev:XYZ
     const count=Math.ceil(h*.98)
     for(let i=0;i<count;i++){
       const u=1-(1-i/count)**.71,a=u*tau*5.5
       const t=.16+u*.78+.017*sin(a*3.1)
       const p=at(t,a,radius(t)*1.03,0)
       if(prev)k.beam(prev,p,.43,0xb48439)
       prev=p
       k.part('rod',...p,1.3,1.58,1.3,i%3?0xffca4b:0xfff3bc,'light')
       glints.push(...p,6+r()*4)
     }
     star(x+lean,y+h*1.03,z,h*.074)
   }
 }
}
