import type {Output,Progress} from './film'
import {surface} from './art.js'

// One adaptive palette across the whole animation. Split the highest
// weighted variance first, keeping rare bright sparks and lettering.
function quantizer(samples:Uint32Array){
 const bins:number[]=[]
 for(let i=0;i<samples.length;i++)if(samples[i])bins.push(i)
 const channel=(k:number,shift:number)=>((k>>shift)&63)*4+2
 const weights=[.86,1.32,1]
 function group(colors:number[]){
   let mass=0
   const sum=[0,0,0],square=[0,0,0]
   for(const k of colors){
     const w=Math.sqrt(samples[k])
     mass+=w
     for(let i=0;i<3;i++){
       const v=channel(k,12-i*6)
       sum[i]+=w*v;square[i]+=w*v*v
     }
   }
   const mean=sum.map(x=>x/mass)
   const variance=square.map((x,i)=>weights[i]*(x-sum[i]*mean[i]))
   const score=colors.length<2?0:Math.max(...variance)
   return {colors,mean,score,shift:12-6*variance.indexOf(score)}
 }
 const groups=[group(bins)]
 while(groups.length<255){
   let index=0
   for(let j=1;j<groups.length;j++)if(groups[j].score>groups[index].score)index=j
   const {colors,mean,shift,score}=groups[index]
   if(!score)break
   const low:number[]=[],high:number[]=[]
   for(const k of colors)(channel(k,shift)<mean[(12-shift)/6]?low:high).push(k)
   groups[index]=group(low);groups.push(group(high))
 }
 const palette=groups.flatMap(g=>g.mean.map(Math.round))
 const count=palette.length
 while(palette.length<768)palette.push(0)
 const table=new Int16Array(262144).fill(-1)
 // Small ordered perturbation, anchored to paper coordinates. No temporal noise.
 const matrix=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5].map(n=>(n-7.5)*.42)
 const clamp=(n:number)=>Math.max(0,Math.min(255,n+.5))>>2
 return {palette,lookup:(d:Uint8ClampedArray,i:number,w:number)=>{
   const p=i>>2,bias=matrix[(p&3)+(((p/w)&3)<<2)]
   const k=clamp(d[i]+bias)*4096+clamp(d[i+1]+bias)*64+clamp(d[i+2]+bias)
   if(table[k]<0){
     let best=Infinity
     const r=channel(k,12),g=channel(k,6),b=channel(k,0)
     for(let n=0;n<count;n+=3){
       const diff=.86*(palette[n]-r)**2+1.32*(palette[n+1]-g)**2+(palette[n+2]-b)**2
       if(diff<best){best=diff;table[k]=n/3}
     }
   }
   return table[k]
 }}
}

export async function animated(output:Output,signal:AbortSignal,progress:Progress){
 const {canvas,draw}=output,{width:w,height:h}=canvas
 const first=surface(w,h),c=canvas.getContext('2d')
 draw(13,true)
 first.drawImage(canvas,0,0)
 const bins=new Uint32Array(262144)
 for(let j=0;j<7;j++){
   signal.throwIfAborted()
   if(j)draw(13+j*.82,true)
   const data=c.getImageData(0,0,w,h).data
   for(let i=0;i<data.length;i+=12)bins[(data[i]>>2)*4096+(data[i+1]>>2)*64+(data[i+2]>>2)]++
   progress((j+1)/107)
   await new Promise(done=>setTimeout(done,0))
 }
 const {palette,lookup}=quantizer(bins)
 const parts:BlobPart[]=[]
 const word=(n:number)=>[n&255,n>>8]
 const write=(...bytes:number[])=>parts.push(new Uint8Array(bytes))
 parts.push('GIF89a')
 write(...word(w),...word(h),247,0,0,...palette,33,255,11)
 parts.push('NETSCAPE2.0');write(3,1,0,0,0)
 const previous=new Uint8Array(w*h)
 for(let frame=0;frame<100;frame++){
   signal.throwIfAborted()
   draw(13+frame*.06,true)
   if(frame>89){c.globalAlpha=(frame-89)/11;c.drawImage(first.canvas,0,0);c.globalAlpha=1}
   const d=c.getImageData(0,0,w,h).data
   write(33,249,4,5,6,0,255,0,44,0,0,0,0,...word(w),...word(h),0,8)
   const bytes:number[]=[],dict=new Map<number,number>()
   let width=9,buffer=0,bits=0,next=258
   const emit=(code:number)=>{
     buffer|=code<<bits;bits+=width
     while(bits>=8){bytes.push(buffer&255);buffer>>>=8;bits-=8}
     if(next===1<<width&&width<12)width++
   }
   emit(256)
   // Reuse stationary pixels from the preceding frame (disposal 1).
   function pixel(i:number){
     const value=lookup(d,i,w)
     if(frame&&previous[i/4]===value)return 255
     previous[i/4]=value
     return value
   }
   let prefix=pixel(0)
   for(let i=4;i<d.length;i+=4){
     const v=pixel(i),key=prefix*256+v,match=dict.get(key)
     if(match!==undefined){prefix=match;continue}
     emit(prefix);prefix=v
     if(next<4096)dict.set(key,next++)
     else{emit(256);width=9;next=258;dict.clear()}
   }
   emit(prefix);emit(257)
   if(bits)bytes.push(buffer&255)
   for(let i=0;i<bytes.length;i+=255){
     const block=bytes.slice(i,i+255);write(block.length,...block)
   }
   write(0);progress((frame+8)/107)
   await new Promise(done=>setTimeout(done,0))
 }
 write(59)
 return new Blob(parts,{type:'image/gif'})
}