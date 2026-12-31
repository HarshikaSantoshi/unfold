import {rose,crimson,velvet} from './roses.js'
import {rng,pi,tau,cos,sin,gradient,path,oval,ease,surface} from './art.js'

export const varieties=[
 [['#8e2136','#ec5965','#ffb29c'],['#bb512a','#ff9870','#ffdfac'],['#d39967','#ffebbc','#fffdf0'],['#712354','#c84078','#ffa6b3']],
 [['#ac4018','#fa772c','#ffd887'],['#c87527','#ffbe43','#fff6bd'],['#c88154','#ffe3ad','#fff7d6'],['#902e1a','#ea5944','#ffb78b']],
 [['#532c7f','#9d6bcc','#e4c5ff'],['#873477','#de70aa','#ffd3ee'],['#aa94cc','#eee1ff','#fffafa'],['#342560','#6248ac','#bcabff']]
]
const patterns=[
 ['#ffb341','#dc4c14','#ff9645'],['#d8ffff','#087381','#4cccd4'],
 ['#ffd4c2','#ae2860','#ff8897'],['#fff8c0','#ca8831','#ffefa0'],
 ['#cbccff','#583486','#a580ea']
]
export function wings(style){
 const c=surface(96,110,2)
 for(let i=0;i<2;i++){
  c.save()
  if(i){c.translate(4,38);c.rotate(.82);c.scale(.73,.82)}
  c.translate(0,54)
  c.beginPath()
  c.moveTo(1,1)
  c.bezierCurveTo(8,-25,54,-56,80,-52)
  c.bezierCurveTo(95,-42,73,-10,68,-4)
  c.bezierCurveTo(55,12,22,16,1,1)
  c.fillStyle='#231822';c.fill()
  c.clip()
  for(let j=0;j<7;j++){
    const a=-.94+j*.17,x=cos(a)*(j<4?82:63),y=sin(a)*(j<4?71:52)
    c.beginPath();c.moveTo(2,1)
    c.quadraticCurveTo(x*.8,y*.78-7,x,y)
    c.quadraticCurveTo(x+1,y+11,2,2)
    c.fillStyle=gradient(c,62,-30,...patterns[style]);c.fill()
  }
  if(style%2){
    for(let k=0;k<4;k++)oval(c,35+6*k,-30+k*8,5,2.1,'#fffcda')
  }else if(style>0){
    oval(c,56,-22,10,9,'#201426')
    oval(c,56,-22,7,6,patterns[style][0])
    oval(c,54,-23,4,4,'#342042')
  }
  for(let j=0;j<13;j++){
    oval(c,76-j*1.2,-47+j*4,1.8,1.4,'#ffeec1')
    oval(c,82-j*1.3,-47+j*4,1,1,'#fff6ef')
  }
  c.restore()
 }
 return c.canvas
}

export const pastel=[
 [-165,263,-64,56,1,1],[-49,327,-60,69,0,0],[103,291,-58,60,2,1],[212,218,-55,55,3,0],
 [-253,169,-10,44,2,1],[-104,225,6,69,2,0],[28,242,18,59,3,1],[143,190,16,72,1,0],
 [-184,146,54,65,0,0],[-51,143,76,66,1,1],[69,134,69,75,0,0],[232,115,51,44,2,1],
 [-134,85,99,36,2,2],[160,90,88,41,3,2],[1,78,95,39,2,2],
 [-238,246,-40,27,3,2],[55,354,-46,28,1,2],[177,291,-65,27,0,2]
 ]
export function bouquet(palette,romance=false){
 const colors=(romance?velvet:varieties)[palette],rand=rng(romance?1967:881),wingsByColor=patterns.map((_,i)=>wings(i))
 const flowers=(romance?crimson:pastel).map(([x,y,z,r,h,k],i)=>({x,y,z,r,h,k,i,seed:rand()*6,hit:-10}))
 const branches=Array.from({length:42},(_,i)=>{
   const a=i*2.4,rx=romance?294+rand()*72:270+rand()*118
   return {x:cos(a)*rx,y:175+sin(a)*(sin(a)>0?185+rand()*72:115),z:-60+rand()*130,bend:(rand()-.5)*158,seed:rand()*3}
 })
 const bugs=Array.from({length:10},(_,id)=>({
   id,since:id*.66+.16,cycle:10.7+rand()*6.2,beat:16+rand()*8,
   size:[.46,.38,.28,.33,.51,.37,.26,.32,.41,.28][id],selected:false
 }))
 let targets=[]
 function draw(c,project,rise,t,still,sky){
   targets=[]
   const p=(x,y,z)=>project(x*(.45+.55*rise),y*rise,z*rise-y*(1-rise)*.68)
   const sw=(y,s)=>y*.014*sin(t*1.24+s)
   const at=f=>p(f.x+sw(f.y,f.seed),f.y,f.z)
   const curve=(a,b,d,col,w)=>{
     c.beginPath();c.moveTo(...a);c.quadraticCurveTo(...b,...d)
     c.strokeStyle=col;c.lineWidth=w;c.stroke()
   }
   function leaf(x,y,z,a,len,wide,i){
     const o=p(x,y,z),tip=p(x+cos(a)*len,y+sin(a)*len,z+cos(i)*len*.46)
     const L=Math.hypot(tip[0]-o[0],tip[1]-o[1])
     c.save();c.translate(...o);c.rotate(Math.atan2(tip[1]-o[1],tip[0]-o[0]))
     for(let side of [-1,1]){
       const w=wide*side*(.85+.3*cos(i))+side*len*.02
       c.beginPath();c.moveTo(0,0)
       const curl=sin(i*.76)*wide*.33
       c.bezierCurveTo(L*.28,w+curl,L*.74,w*.62+curl,L,0)
       c.quadraticCurveTo(L*.48,-wide*.17,0,0)
       c.fillStyle=romance
         ?(side===1?gradient(c,L,w,'#052c25','#115839','#729043'):gradient(c,L,w,'#062319','#0a3d30','#357657'))
         :side===1?gradient(c,L,w,'#193e31','#487555','#84a865'):gradient(c,L,w,'#376852','#699673','#b7c887')
       c.fill()
       c.strokeStyle=romance?'#d7af5c77':'#e5cf8c99';c.lineWidth=.65;c.stroke()
       for(let j=1;j<6;j++)curve([L*j*.118,-wide*.05],[L*(j+.5)*.118,w*.12],[L*(j+1.8)*.118,w*sin(j*.46)*.42],'#ebdca455',.68)
     }
     c.restore()
   }
   c.save()
   c.translate(...p(0,0,1));c.scale(1,.24)
   const shade=c.createRadialGradient(0,0,2,0,0,325)
   shade.addColorStop(0,'#492310b0');shade.addColorStop(1,'#71330700')
   oval(c,0,0,325,325,shade);c.restore()
   for(const [i,b] of branches.entries()){
     const {x,y,z,bend,seed}=b
     const branch=u=>[x*(.14+.86*u)+bend*2*u*(1-u)+sw(y*u,seed),y*u,z*u]
     curve(p(...branch(0)),p(x*.57+bend/2,y*.5,z*.5),p(...branch(1)),'#577048',2.8)
     for(let j=3;j<=9;j++){
       const loc=branch(j/9)
       if(i%4===0){
         const q=p(...loc)
         for(let k=-1;k<2;k++){
           const e=p(loc[0]+k*16,loc[1]+10,loc[2])
           path(c,[q,e],null,'#867440',1)
           oval(c,...e,5,5,romance?'#cc9138':i%8?'#f8eacc':'#d5763b')
           oval(c,e[0]-1,e[1]-2,2,2,'#fff0b6')
         }
       }else leaf(...loc,Math.atan2(y,x)+(j===9?0:(j%2?1:-1)*.86+.31*sin(j+i)),(i%3?46:72)*(1+.28*sin(j*5+i)),i%3?14:26,j+i)
     }
   }
   for(const f of flowers){
     curve(p(f.x*.25,0,0),p(f.x*.42,110,12),at(f),'#48603a',5)
     curve(p(f.x*.25-2,0,0),p(f.x*.42-2,110,12),at(f),'#b4b661',1.2)
   }
   // Petals are cupped around the local normal. Project both rims and the raised central crease.
   function flower(f){
     const {x,y,z,r,h,k,seed}=f
     const open=still?1:ease((t+1.2-seed*.135)/1.45)
     const pulse=still&&f.hit>=0?.5:Math.max(0,1-(t-f.hit)/1.55)
     const size=r*(.45+.55*open+.23*sin(pulse*pi))
     const center=at(f),[shadow,mid,edge]=colors[h]
     const ax=x*.0021+.19*sin(seed*3)+.077*sin(seed+t)
     const tilt=.54+.52*sin(seed)+(y-200)*.0014
     const origin=x+sw(y,seed)
     const pos=(u,v,w)=>p(origin+u*cos(ax)+(w*cos(tilt)-v*sin(tilt))*sin(ax),y+v*cos(tilt)+w*sin(tilt),z-u*sin(ax)+(w*cos(tilt)-v*sin(tilt))*cos(ax))
     targets.push({f,center,r:size})
     c.save()
     c.translate(center[0]+size*.09,center[1]+size*.18)
     const cast=c.createRadialGradient(0,0,size*.32,0,0,size*1.13)
     cast.addColorStop(0,'#30121bb0');cast.addColorStop(1,'#54161b00')
     oval(c,0,0,size*1.13,size*1.13,cast)
     c.restore()
     if(romance){
       rose(c,pos,size,seed,open,pulse,colors[h],r<40)
       return
     }
     const layers=k===0?5:k===1?2:1
     for(let l=0;l<layers;l++){
       const n=k===0?9-l:k===1?8:13,R=size*(1-l*(k===0?.17:.22))
       for(let j=0;j<n;j++){
         const a=j*tau/n+seed+l*1.83+sin(j*16)*.057+pulse*.38
         const width=R*(1+.11*cos(a*5))*(k===0?.61+l*.086:k===1?.56:.22)
         const A=(u,v,w)=>pos(R*u*cos(a)-width*v*sin(a),R*u*sin(a)+width*v*cos(a),size*(l*.13+w+u*(1-open)*.8))
         const base=A(.01,0,0),tip=A(.97+.09*cos(j*4.4+seed),.11,.22+.1*sin(j))
         const fill=c.createLinearGradient(...A(-.07,.27,-.05),...tip)
         fill.addColorStop(0,shadow);fill.addColorStop(.31,shadow);fill.addColorStop(.76,mid);fill.addColorStop(1,edge)
         c.beginPath();c.moveTo(...base)
         c.bezierCurveTo(...A(.25,-.47,-.06),...A(1.08,-1.22,.35),...A(.98,-.34,.24))
         c.quadraticCurveTo(...A(.93,-.07,.26),...tip)
         c.bezierCurveTo(...A(1.12,1.03,.37),...A(.44,.82,-.16),...base)
         c.fillStyle=fill;c.fill();c.lineWidth=.72;c.strokeStyle=edge+'cb';c.stroke()
         c.beginPath();c.moveTo(...tip)
         c.quadraticCurveTo(...A(1.07,.62,.33),...A(.7,.63,.17))
         c.quadraticCurveTo(...A(.96,.48,.24),...tip)
         c.fillStyle=edge+'b0';c.fill()
         curve(A(.08,0,.01),A(.68,.23,-.08),tip,edge+'75',1)
         curve(A(.24,-.04,.02),A(.72,-.35,.05),A(.96,-.17,.23),shadow+'40',.84)
         curve(A(.22,.04,.02),A(.72,.48,.09),A(.92,.24,.22),edge+'99',.86)
       }
     }
     const q=pos(0,0,size*(k===0?.62:.24)),rad=size*(k===0?.115:.214)
     oval(c,...q,rad,rad,k===1?'#421c37':shadow)
     for(let i=0;i<42;i++){
       const a=i*2.4,d=rad*Math.sqrt((i+1)/42)
       oval(c,q[0]+cos(a)*d,q[1]+sin(a)*d,1.6,1.7,i%3?'#ffca50':'#fff3a2')
     }
   }
   for(const f of flowers)flower(f)
   for(let i=0;i<9;i++)leaf((i%2?-1:1)*(113+i*14),52,95,i%2?3.2:-.08,71,23,i)
   // Ribbon loops on the folded paper collar.
   for(let j of [-1,1]){
     const points=[[0,18],[65,55],[82,50],[83,27],[66,14],[0,13],[105,15],[128,4],[105,4],[106,-3]]
     path(c,[[0,18],[70,57],[88,50],[87,23],[64,10]].map(([x,y])=>p(j*x,y,108)),colors[0][0],'#eeb370',1)
     path(c,points.map(([x,y])=>p(j*x,y,108)),colors[0][1],'#f2bb7b',2)
   }
   path(c,[[-14,27],[13,27],[15,8],[-11,8]].map(([x,y])=>p(x,y,109)),colors[0][0],'#ffd48e',2)
   if(t<0)return
   for(let i=0;i<15;i++){
     const u=(t*.079+i*.389)%1
     c.save();c.globalAlpha=Math.sin(pi*u)
     c.translate(...p(sin(i*42)*390+sin(u*9+i)*49,430-485*u,130*cos(i)))
     c.rotate(u*9+i)
     oval(c,0,0,5+3*cos(t+i),11,colors[i%colors.length][1]);c.restore()
   }
   for(const bug of bugs){
     const i=bug.id,elapsed=t-bug.since
     if(!still&&elapsed<0)continue
     const phase=still?(bug.selected?3.5:i<5?2+i*.7:bug.cycle*.86):elapsed%bug.cycle
     const anchor=at(flowers[[4,2,0,11,1,8,9,5,6,7][i]])
     const flight=phase/bug.cycle
     const u=ease(flight/.14)*(1-ease((flight-.57)/.2))
     const s=i%2?1:-1,offset=i*2.38
     const angle=t*(.64+.023*i)+offset
     const arch=sin(pi*flight)
     const travel=i%3===0?.94:i%3===1?.68:.5
     const x=s*travel*(sky.width-48)*(1-.24*(1+cos(angle)))+sin(t*1.84+i)*38
     const y=-sky.height*(.28+.55*arch)+sin(angle*1.7)*97+cos(i*4)*74
     const center=[anchor[0]+(x-anchor[0])*u,anchor[1]+(y-anchor[1])*u-64*sin(pi*u)]
     const near=!still&&(i===1||i===6)?Math.exp(-(((flight-.41)*13)**2)):0
     const scale=bug.size*(.64+.36*u+near*1.65)
     // Ease back into the available sky before crossing the stationery controls.
     const ceiling=-sky.height+58*scale
     if(center[1]<ceiling+65)center[1]=ceiling+65*Math.exp((center[1]-ceiling-65)/65)
     for(const other of targets){
       if(!other.bug)continue
       const dx=center[0]-other.center[0],dy=center[1]-other.center[1]
       const gap=Math.hypot(dx,dy)
       if(gap<85)center[0]+=s*(85-gap)*.6
     }
     targets.push({bug,center,r:Math.max(19,57*scale)})
     const c=sky.ctx
     c.save();c.translate(...center);c.rotate(sin(angle*1.64)*.62+cos(angle)*.27)
     c.globalAlpha=still?1:ease(elapsed/.42)
     c.scale(scale,scale)
     for(const side of [-1,1]){
       c.save()
       const wingPhase=t*bug.beat+offset+1.5*sin(angle*3)
       const flap=cos(.66+(.08+u*.56)*sin(wingPhase)+.08*sin(2*wingPhase))
       c.transform(side*flap,side*.14+.25*(1-flap),-.12,.92,0,0)
       c.drawImage(wingsByColor[i%5],0,-54,96,110);c.restore()
       path(c,[[0,-15],[side*5,-32],[side*16,-39]],null,'#362126',1.8)
     }
     oval(c,0,0,4.6,25,'#271c22')
     c.restore()
   }
 }
 function tap(x,y,t){
   const hit=targets.slice().reverse().find(({center,r})=>Math.hypot(x-center[0],y-center[1])<r)
   if(hit?.bug){hit.bug.since=t;hit.bug.selected=!hit.bug.selected}
   if(hit?.f)hit.f.hit=t
   return !!hit
 }
 return {draw,tap}
}
