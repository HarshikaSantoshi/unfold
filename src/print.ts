import {scene} from './world'
import {sample,lightPaper} from './card.js'
import {ease,surface,star,grain,rng} from './art.js'

type Card=typeof sample
type Pen=CanvasRenderingContext2D
export const ratios=['Landscape · 16:9','Portrait · 9:16','Square · 1:1']
export function size(shape:number,long:number):[number,number]{
 const short=Math.round(long*9/16)
 return shape===2?[long,long]:shape?[short,long]:[long,short]
}
function lettering(c:Pen,text:string,x:number,y:number,width:number,height:number,font:number,ink:string,italic=false){
 if(!text.trim())return
 const graphemes=(s:string)=>typeof Intl.Segmenter==='function'?
   Array.from(new Intl.Segmenter(undefined,{granularity:'grapheme'}).segment(s),g=>g.segment):Array.from(s)
 function wrap(pt:number){
   c.font=(italic?'italic ':'')+pt+'px Georgia, "Times New Roman", serif'
   const lines:string[]=[]
   for(const paragraph of text.trim().split(/\r?\n/)){
     let row=''
     for(const word of paragraph.trim().split(/\s+/)){
       const next=row?row+' '+word:word
       if(c.measureText(next).width<=width){row=next;continue}
       if(row)lines.push(row)
       row=''
       if(c.measureText(word).width<=width){row=word;continue}
       for(const g of graphemes(word)){
         if(row&&c.measureText(row+g).width>width){lines.push(row);row=''}
         row+=g
       }
     }
     lines.push(row)
   }
   return lines
 }
 // Honour paragraphs but compact pathological runs of empty lines.
 text=text.replace(/(\r?\n\s*){3,}/g,'\n\n')
 let lines=wrap(font)
 if(lines.length*font*1.35>height*2.5&&lines.length>12){
   text=text.replace(/\s*\n\s*/g,'  ')
   lines=wrap(font)
 }
 while(lines.length*font*1.35>height&&font>1){font*=.959;lines=wrap(font)}
 c.textBaseline='middle';c.textAlign='center';c.fillStyle=ink
 lines.forEach((line,i)=>c.fillText(line,x,y+(i-(lines.length-1)/2)*font*1.35,width))
}

function stationery(card:Card,w:number,h:number,side:boolean){
 const paper=surface(w,h),note=surface(w,h),light=lightPaper(card.design)
 const ink=light?'#512c28':'#fff1da',foil=light?'#9b552e':['#f4c778','#ffb799','#cee8ff'][card.palette]
 const g=paper.createRadialGradient(w*.41,h*.39,0,w*.5,h*.5,Math.max(w,h)*.77)
 g.addColorStop(0,light?'#fff8e7':card.design===5?'#294968':'#203c61')
 g.addColorStop(1,light?card.design===6?'#e3cddd':'#ecd0ba':'#050b1c')
 paper.fillStyle=g;paper.fillRect(0,0,w,h)
 const r=rng(86),unit=Math.min(w,h)
 grain(paper,w,h,w*h*.025)
 for(let i=0;i<Math.min(w*h/1650,1550);i++){
   const x=r()*w,y=r()*h
   paper.globalAlpha=r()*.63
   star(paper,x,y,unit*(r()>.978?.0047:.0011),foil)
 }
 paper.globalAlpha=1
 for(const d of [.026,.032]){
   paper.lineWidth=unit*(d===.026?.0013:.00054);paper.strokeStyle=foil;paper.globalAlpha=.71
   paper.strokeRect(d*unit,d*unit,w-2*d*unit,h-2*d*unit)
 }
 paper.globalAlpha=1
 for(const x of [.052*unit,w-.052*unit])for(const y of [.052*unit,h-.052*unit])star(paper,x,y,unit*.011,foil)
 const square=w===h
 const x=w*(side?.788:.5),top=h*(side?.16:square?.622:.55)
 const bw=w*(side?.327:.824),bh=h*(side?.68:square?.31:.384)
 const gap=bh*.043
 for(const s of [-1,1]){
   note.strokeStyle=foil;note.lineWidth=unit*.001
   note.beginPath();note.moveTo(x+s*unit*.024,top);note.lineTo(x+s*bw*.25,top);note.stroke()
 }
 star(note,x,top,unit*.013,foil)
 const head=card.to?bh*.224:0,foot=card.from?bh*.19:0
 lettering(note,card.to,x,top+gap+head/2,bw,head,unit*(side?.065:.058),foil,true)
 lettering(note,card.message,x,top+(bh+head-foot)/2+gap,bw,bh-head-foot-2*gap,unit*(side?.038:.036),ink)
 lettering(note,card.from?'— '+card.from:'',x,top+bh-foot/2+gap,bw,foot,unit*.042,foil,true)
 return {paper:paper.canvas,note:note.canvas}
}

// Render only the envelope or the actual WebGL surface into an independent
// stationary composition. No browser UI or document capture is involved.
export function compose(card:Card,shape:number,long:number,photo:boolean,gif=false,realtime=false){
 const [w,h]=size(shape,long),c=surface(w,h),side=shape===0
 const hasNote=!!(card.to+card.from+card.message).trim()
 const {paper,note}=stationery(card,w,h,side)
 const source=document.createElement('canvas')
 const full=Math.min(w*.94,h*1.37)
 // Supersample the largest placement, independent of viewport DPR.
 const extent=(photo||gif)&&hasNote?side?w*.651:shape===1?w*.931:w*.85:full
 // Give High real-time capture more subpixel coverage, bounded to about
 // 2.2 MP for the scene. Standard keeps its native sampling budget.
 const factor=realtime?(Math.min(w,h)>=1080?1.2:1):photo||gif?2:1.32
 source.width=Math.max(Math.ceil(extent),Math.min(3840,Math.ceil(extent*factor)))
 const aspect=side?1.44:1.16
 source.height=Math.ceil(source.width/aspect)
 const model=scene(source,card,photo?'print':'film',()=>false,()=>{},realtime)
 if(!('frame' in model)||typeof model.frame!=='function'){model.dispose();throw Error('The 3D renderer is unavailable.')}
 const render=model.frame
 const canvas=c.canvas
 c.imageSmoothingQuality='high'
 function metrics(){
   const gl=source.getContext('webgl2')
   return `canvas=${w}x${h} scene=${gl.drawingBufferWidth}x${gl.drawingBufferHeight} maxPlacement=${Math.ceil(extent)}x${Math.ceil(extent/aspect)} MSAA=${gl.getParameter(gl.SAMPLES)} smoothing=${c.imageSmoothingQuality||'default'}`
 }
 return {canvas,metrics,dispose:()=>{model.dispose();for(const el of [paper,note,canvas])el.width=el.height=1},draw(t:number,loop=false){
   const finish=!hasNote?0:photo||loop?1:ease((t-15.25)/2.55)
   const drift=photo||loop?0:ease((t-12.5)/3.7)
   const push=photo||loop?0:.353*drift*(1-ease((t-15.68)/1.87))
   const art=render(t,-.26+.41*drift-.31*finish*drift,push)
   const width=full+finish*((side?w*.651:shape===1?w*.931:w*.85)-full)
   const x=w*(.5-(side?.169:0)*finish)
   const y=h*(.5-(side?0:shape===1?.209:.18)*finish)
   c.drawImage(paper,0,0)
   c.drawImage(art,x-width/2,y-width/(2*aspect),width,width/aspect)
   if(c.isContextLost?.())throw Error("Canvas memory exhausted. Try Standard quality.")
   if(finish>.975){
     c.globalAlpha=photo||loop?1:ease((t-17.65)/.79)
     c.drawImage(note,0,(1-finish)*h*.043)
     c.globalAlpha=1
   }
 }}
}
