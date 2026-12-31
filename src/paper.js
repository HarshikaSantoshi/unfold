import {surface,rng,path,star,grain,gradient,pi,sin,cos,oval} from './art.js'
import {occasions,lightPaper} from './card.js'

// Fit type by measuring the actual glyphs, keeping grapheme clusters intact.
function inscription(c,text,x,y,width,maxSize){
 const parts=typeof Intl.Segmenter==='function'
   ?Array.from(new Intl.Segmenter(undefined,{granularity:'grapheme'}).segment(text),v=>v.segment)
   :Array.from(text)
 c.font='italic '+maxSize+'px Georgia'
 const measure=s=>c.measureText(s).width
 let lines=[text]
 if(measure(text)>width*1.24){
   let best=Infinity
   for(let i=1;i<parts.length;i++){
     const a=parts.slice(0,i).join(''),b=parts.slice(i).join('')
     const score=Math.max(measure(a),measure(b))+(/\s$/.test(a)?0:width*.22)
     if(score<best){lines=[a.trim(),b.trim()];best=score}
   }
 }
 const size=Math.min(maxSize,lines.length===2?47:maxSize,maxSize*width/Math.max(...lines.map(measure),1))
 c.font='italic '+size+'px Georgia'
 c.textBaseline='middle'
 lines.forEach((line,i)=>c.fillText(line,x,y+(i-(lines.length-1)/2)*size*1.12,width))
 c.textBaseline='alphabetic'
}
export function paper(card,gold,frontOnly=false,scale=2){
 const bloom=lightPaper(card.design)
 function sheet(front,cover=false){
  const c=surface(800,320,scale),r=rng(92)
  c.fillStyle=bloom?gradient(c,800,170,'#d8b998','#fff8e7','#eed5b8'):gradient(c,800,170,'#070e24','#1e3964','#081530','#182b4b')
  c.fillRect(0,0,800,320)
  grain(c,800,320)
  const foil=gradient(c,790,60,'#a57338',gold,'#fff5c3',gold,'#aa723d',gold)
  c.strokeStyle=foil
  for(const [m,w] of [[3,3],[12,1.4],[18,1]]){
    c.lineWidth=w;c.strokeRect(m,m,800-m*2,320-m*2)
  }
  for(let x of [0,800])for(let y of [0,320]){
    c.save();c.translate(x,y);c.scale(x?-1:1,y?-1:1)
    for(let j=0;j<11;j++)path(c,[[18,100-j*8],[32+j*7,18]],null,foil,.9)
    star(c,51,51,10,gold)
    path(c,[[18,94],[65,65],[94,18]],null,foil,1.6)
    c.restore()
  }
  if(front&&!cover&&!bloom&&card.design!==5){
    for(let i=0;i<1800;i++){
      const x=28+r()*730,y=24+r()**1.6*162
      c.fillStyle=r()<.38?gold:'#73baff'
      c.globalAlpha=r()*.65*(1-y/200)
      c.fillRect(x,y,r()*15+1,r()*2+1)
    }
    c.globalAlpha=1
  }
  for(let i=0;i<55;i++){
    const x=r()*730+35,y=r()*250+35
    if(Math.abs(x-400)>212||cover)star(c,x,y,r()*5,bloom?'#ba844f':gold)
  }
  c.textAlign='center'
  c.fillStyle=bloom?'#81432d':foil
  if(cover){
    c.font='italic 84px Georgia'
    c.fillText('Unfold',400,188)
  }else if(front){
    if(card.greeting.trim())inscription(c,card.greeting.trim(),400,211,628,68)
    else{
    c.font='italic 68px Georgia'
    c.fillText(occasions[card.occasion],400,card.occasion?230:193,540)
    if(!card.occasion){
      c.font='82px Georgia'
      c.fillText('2 0 2 7',400,274)
      for(const x of [240,560]){
        star(c,x,248,11,gold)
        path(c,[[x,248],[x+(x<400?-121:121),248]],null,foil,2)
      }
    }
  }
  }
  return c.canvas
 }
 if(frontOnly)return [null,sheet(true)]
 return [sheet(false),sheet(true),sheet(false,true)]
}
export function envelope(c,card,gold,flap,slide,crack,drawCard){
 const light=lightPaper(card.design)
 if(light)gold="#b58447"
 const colors=light?['#ffefda','#ead0b2','#fff9e8']:['#102547','#274671','#0b1b37']
 const w=400,h=200
 c.save()
 c.translate(0,slide*830)
 c.shadowColor='#0009';c.shadowBlur=36;c.shadowOffsetY=22
 c.fillStyle=colors[0];c.fillRect(-w,-h,800,400)
 c.shadowOffsetY=0;c.shadowBlur=0
 const lid=()=>{
  const end=-200+254*cos(pi*flap)
  c.save()
  c.shadowColor='#0009';c.shadowBlur=16;c.shadowOffsetY=7
  path(c,[[-w,-200],[0,end],[w,-200]],gradient(c,0,end,colors[1],colors[0]),gold,2)
  c.restore()
  path(c,[[-w+15,-200],[0,end-(end+200)*.055],[w-15,-200]],null,gold)
 }
 if(flap>.5)lid()
 c.save()
 c.translate(0,-slide*830)
 drawCard()
 c.restore()
 const paint=gradient(c,400,230,...colors)
 path(c,[[-400,-200],[0,48],[400,-200],[400,200],[-400,200]],paint,gold,1)
 path(c,[[-400,200],[0,-34],[400,200]],gradient(c,10,250,colors[1],colors[0]),gold,1)
 c.font='italic 46px Georgia';c.textAlign='center';c.fillStyle=light?'#81432d':gold
 inscription(c,'For '+(card.to||'you'),0,138,620,39)
 if(flap<=.5)lid()
 if(!flap){
   c.save();c.translate(-400,-200)
   grain(c,800,400,26000)
   c.restore()
   for(const s of [-1,1]){
     path(c,[[s*390,-172],[s*390,189],[s*347,189]],null,gold,.85)
     for(let j=0;j<8;j++)path(c,[[s*(389-7*j),188],[s*389,134+7*j]],null,gold,.74)
     star(c,s*351,160,7,gold)
   }
 }
 seal(c,crack)
 c.restore()
}
export function seal(c,crack){
 if(crack<1)for(const side of crack===0?[0]:[-1,1]){
  c.save();c.globalAlpha=1-crack
  c.translate(side*crack*76,33+crack*47)
  c.beginPath()
  if(side){c.moveTo(0,-66);c.lineTo(-6,-12);c.lineTo(6,4);c.lineTo(0,66);c.lineTo(side*72,66);c.lineTo(side*72,-66);c.clip()}
  const wax=c.createRadialGradient(-18,-25,1,3,5,57)
  ;['#fff3ba','#bf813c','#9f5e23','#f3c577','#a45f25'].forEach((v,i)=>wax.addColorStop(i/4,v))
  c.shadowColor='#0009';c.shadowBlur=9;c.shadowOffsetY=6
  path(c,Array.from({length:90},(_,i)=>{const a=i*pi/45,r=54+2*sin(7*a)+sin(13*a);return [cos(a)*r,sin(a)*r]}),wax)
  c.shadowBlur=0;c.shadowOffsetY=1
  c.beginPath();c.arc(0,0,42,0,2*pi);c.strokeStyle='#ffe4a0';c.lineWidth=2;c.stroke()
  c.font='italic 58px Georgia';c.fillStyle='#ffe3a0';c.fillText('U',-2,18)
  c.restore()
 }
}
