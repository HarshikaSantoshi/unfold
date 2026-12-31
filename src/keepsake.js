import {rng,oval,path,glow,star,pi} from './art.js'

// A small ink illustration for browsers that decline a WebGL2 context.
export function keepsake(c,card,t,shake){
 const random=rng(400)
 c.save()
 if(card.design===7){
   for(let i=0;i<17;i++){
     const x=i*41-347,h=98+random()*195
     c.fillStyle='#273958';c.fillRect(x,-h,38,h)
     for(let j=8;j<h;j+=11)for(let m=4;m<37;m+=8){
       c.fillStyle=random()<.5?'#ffce76':'#182444';c.fillRect(x+m,-j,5,6)
     }
   }
   c.fillStyle='#a5422a';c.fillRect(-300,-165,198,165)
   for(const x of [-276,-200,-130]){
     oval(c,x,-165,x===-200?42:22,x===-200?54:27,'#c02b32')
     c.fillStyle='#ffe3a3';c.fillRect(x-23,-165,46,165)
     for(let j=0;j<7;j++)for(let m=-1;m<=1;m++){
       c.fillStyle='#8e4324';c.fillRect(x-6+14*m,-154+22*j,10,17)
     }
   }
   c.lineWidth=25;c.strokeStyle='#e0ac66';c.beginPath();c.moveTo(-39,0);c.lineTo(-39,-85);c.arc(0,-85,39,pi,2*pi);c.lineTo(39,0);c.stroke()
   c.fillStyle='#e0ac66';c.fillRect(-61,-156,122,29)
   for(const x of [-54,54]){c.fillRect(x-9,-172,18,172);oval(c,x,-172,13,15,'#ffdf99')}
   for(const x of [147,274]){
     for(let i=-7;i<=7;i++)path(c,[[x,-151],[x+i*9,-36]],null,'#ffe1aa',1)
     c.fillRect(x-3,-163,6,163)
   }
   c.fillRect(83,-40,260,9)
   c.restore();return
 }
 const winter=card.design===5
 const accent=(winter?['#213961','#185451','#775054']:['#9b4255','#6f5184','#21665e'])[card.palette]
 if(winter){
   const glass=c.createRadialGradient(0,-206,120,0,-206,197)
   glass.addColorStop(0,'#7eacdf41');glass.addColorStop(.93,'#bce4ff89');glass.addColorStop(1,'#e8f6ff')
   oval(c,0,-206,197,197,glass)
   c.beginPath();c.arc(0,-206,172,3.52,4.18);c.strokeStyle='#ffffffad';c.lineWidth=12;c.stroke()
   for(const y of [-12,-22,-32,-42])oval(c,0,y,147,35,accent)
   oval(c,0,-48,151,33,'#c8ddfe')
   for(let i=0;i<16;i++)star(c,132-i*17,-17-i*(15-i)*.21,4,'#ffdda1')
 }else{
   oval(c,0,-27,346,72,'#8d9259')
   oval(c,-65,-47,230,55,'#b2b46b')
   for(const [x,y,s,color] of [[-209,-238,.81,'#a08094'],[171,-287,.91,'#387570'],[-40,-335,1,accent]]){
     c.save();c.translate(x,Number(y)+Math.sin(t+Number(x))*7);c.scale(s,s)
     for(const d of [-1,1])path(c,[[d*72,28],[d*14,129]],null,'#78552d',2)
     oval(c,0,0,78,94,color)
     oval(c,0,0,62,94,'#ffeaca');oval(c,0,0,44,94,color);oval(c,0,0,17,94,'#ffeaca')
     path(c,[[-76,17],[0,32],[76,17]],null,'#ce9244',5)
     c.fillStyle='#825333';c.fillRect(-16,117,32,22)
     c.restore()
   }
 }
 for(let i=0;i<24;i++){
   const x=(random()-.5)*(winter?274:567),y=-62+random()*29,h=25+random()*(winter?96:39)
   path(c,[[x,y-h],[x-14,y],[x+14,y]],'#254941')
   if(winter)path(c,[[x,y-h],[x-12,y-10],[x+11,y-17]],'#eef8ff')
 }
 for(const x of [-71,0,64]){
   const y=x?-52:-81
   c.fillStyle='#885345';c.fillRect(x-24,y-38,48,41)
   path(c,[[x-31,y-33],[x,y-67],[x+31,y-33]],winter?'#fffaff':'#982e34')
   for(const dx of [-15,7]){
     c.fillStyle='#ffc56a';c.fillRect(x+dx,y-26,9,16)
     glow(c,x+dx,y-21,21,'#ffaa3355')
   }
 }
 if(winter)for(let i=0;i<250;i++){
   const y=((random()*390+t*24+shake*310)%390)-195
   oval(c,(random()*2-1)*Math.sqrt(195**2-y*y),y-206,1.4,1.4,'#fff')
 }
 c.restore()
}
