import {paris} from './paris.js'
import {rng,surface,gradient,grain,glow,path,oval,star,tau,pi,sin,cos} from './art.js'

function facade(w,h,style,seed,ink,gold){
  const c=surface(w,h,2),r=rng(seed)
  c.fillStyle=gradient(c,w,h*.16,ink,'#102548','#071429')
  c.fillRect(0,0,w,h)
  const cols=Math.max(3,Math.floor(w/(style===1?5:7))),dx=(w-4)/cols
  for(let j=0;j<cols;j++){
    const x=2+j*dx
    c.fillStyle=style===2?'#ebc47f66':'#718da850'
    c.fillRect(x,0,.85,h)
    for(let y=5;y<h-4;y+=style===2?9:7){
      const u=r()
      c.fillStyle=u<.34?'#051129':u<.46?'#547097':u<.75?gold:u<.87?'#fff4cd':'#d48941'
      c.fillRect(x+1.4,y,dx-2.3,style===2?5:3.6)
      if(u>.74)glow(c,x+dx/2,y+1,5,'#ffb73655')
    }
  }
  c.fillStyle=gold
  c.fillRect(0,0,w,1.6)
  c.fillRect(0,3,w,.6)
  c.fillRect(0,0,.8,h)
  if(style===2)for(let j=0;j<4;j++)c.fillRect(w*j/3,0,1.2,h)
  grain(c,w,h,w*h/7)
  return c.canvas
}
export function city(sf,gold,isParis=false){
  if(isParis)return paris(gold)
  const r=rng(913),blocks=[]
  function tower(x,z,w,h,style=0,base=0,type=''){
    const ink=['#2c4973','#234674','#45597c','#11315a'][Math.floor(r()*4)]
    const d=Math.round(w*.64)
    blocks.push({x,z,w,d,h,base,type,ink,front:facade(w,h,style,r()*1e6,ink,gold),side:facade(d,h,style,r()*1e6,ink,gold)})
  }
  for(let row=0;row<3;row++){
    for(let x=-348;x<339;){
      const w=Math.round(17+r()*31),h=Math.round(33+(2-row)*24+r()*(100-row*34)*(1-Math.abs(x)/510))
      tower(x+w/2,-140+row*53+r()*13,w,sf&&x<20?Math.round(h*.54):h,Math.floor(r()*3))
      x+=w+2
    }
  }
  if(!sf){
    tower(-195,-74,46,182,1,0,'spire')
    tower(-112,-54,42,220,2,0,'twins')
    tower(-42,-9,78,138,2)
    tower(-42,-9,60,44,2,138)
    tower(-42,-9,46,83,2,182)
    tower(-42,-9,35,19,1,265)
    tower(-42,-9,23,16,1,284,'empire')
    tower(66,-46,48,196,1,0,'chrysler')
    tower(147,-90,40,168,2,0,'twins')
    tower(225,-50,35,130,0,0,'spire')
  }else{
    tower(76,-97,46,113,1,0,'pyramid')
    tower(174,-94,58,212,1,0,'dome')
    tower(254,-60,37,164,2,0,'twins')
    tower(119,-40,42,142,0)
  }
  for(let x=-340;x<326;x+=33)tower(x,39,30,Math.round(21+r()*37),0)
  return function draw(c,p,yaw,lit){
    const line=(a,b,col=gold,w=1)=>path(c,[a,b],null,col,w)
    const poly=(arr,col,edge=gold,width=.9)=>path(c,arr,col,edge,width)
    const sorted=blocks.slice().sort((a,b)=>(a.z-b.z)+(a.x-b.x)*Math.tan(yaw)||a.base-b.base)
    for(const b of sorted){
      const {x,z,w,d,h,base,type}=b,Y=h+base,Z=z+d/2,X=x+(yaw>0?w:-w)/2
      const roof=[p(x-w/2,Y,Z),p(x+w/2,Y,Z),p(x+w/2,Y,Z-d),p(x-w/2,Y,Z-d)]
      poly(roof,'#495677')
      function face(a,b,img,shadow){
        const end=p(x,Y,z),down=p(x,base,z)
        c.save()
        c.transform(b[0]-a[0],b[1]-a[1],down[0]-end[0],down[1]-end[1],...a)
        c.drawImage(img,0,0,1,1)
        c.fillStyle='rgba(3,13,35,'+(1-lit*(shadow?.54:1))+')'
        c.fillRect(0,0,1,1)
        c.restore()
      }
      face(roof[0],roof[1],b.front,false)
      face(p(X,Y,Z-d),p(X,Y,Z),b.side,true)
      line(p(X,Y,Z),p(X,base,Z),'#e5b572aa',.9)
      const at=(a,b)=>p(x+a,Y+b,z)
      if(type==='empire'||type==='spire'){
        poly([at(-w*.32,0),at(-4,18),at(-2,36),at(2,36),at(4,18),at(w*.32,0)],'#f5cf81')
        line(at(0,0),at(0,62),gold,2)
        glow(c,...at(0,60),10,'#ffb638aa')
        star(c,...at(0,62),4,'#fffcd3')
      }
      if(type==='twins')for(const j of [-1,1])line(at(j*14,0),at(j*14,24),gold,1.5)
      if(type==='pyramid'){
        poly([at(-26,0),at(0,146),at(26,0)],'#365070')
        for(let i=-20;i<26;i+=5)line(at(i,0),at(0,146))
        for(let i=0;i<28;i++)line(at(-26+i*.9,i*5),at(26-i*.9,i*5))
      }
      if(type==='chrysler'||type==='dome'){
        const chrys=type==='chrysler'
        for(let i=chrys?5:3;i>=0;i--){
          const rad=w/2-i*(chrys?3.4:2),y=i*(chrys?10:4)
          const arch=Array.from({length:21},(_,k)=>at(rad*cos(k*pi/20),y+rad*1.14*sin(k*pi/20)))
          poly(arch,'#30486a',gold,2)
          for(let j=1;j<10;j++)line(arch[j*2],at(rad*.78*cos(j*pi/10),y+rad*.8*sin(j*pi/10)),gold,1.7)
        }
        if(chrys)line(at(0,40),at(0,89),gold,1.8)
      }
    }
    // Waterfront quays and promenade lamps
    for(let j=-352;j<352;j+=8){
      line(p(j,0,58),p(j,8,58),'#172035',9)
      if(j%16===0){
        line(p(j,5,58),p(j,15,58),gold)
        glow(c,...p(j,15,58),6,'#fbb133')
        oval(c,...p(j,15,58),1.7,1.7,'#fffadd')
      }
    }
    line(p(-355,9,58),p(355,9,58),gold,2)
    bridge(c,p,sf,gold)
    if(!sf)liberty(c,p,gold)
  }
}
function bridge(c,p,sf,gold){
  const l=sf?-275:42,r=sf?3:353,a=sf?-224:108,b=sf?-46:272,H=sf?195:100
  const color=sf?'#ec683b':'#dba462'
  for(let z of [65,87]){
    const at=(x,y)=>p(x,y,z)
    const line=(x,y,u,v,col=color,w=1)=>path(c,[at(x,y),at(u,v)],null,col,w)
    for(const [start,end,h1,h2] of [[l,a,37,H],[a,b,H,H],[b,r,H,39]]){
      let prev
      for(let i=0;i<=40;i++){
        const t=i/40,x=start+t*(end-start),y=h1+(h2-h1)*t-(h1===h2?H-49:12)*4*t*(1-t)
        if(prev)line(prev[0],prev[1],x,y,color,2.4)
        if(i%1===0)line(x,30,x,y,gold,.64)
        prev=[x,y]
      }
    }
    line(l,29,r,29,'#291e29',8)
    line(l,31,r,31,color,3)
    line(l,26,r,26,gold,1)
    for(let i=l;i<r;i+=6)oval(c,...at(i,34),1,1,'#fff6ad')
    for(const x of [a,b]){
      for(const j of [-1,1]){
        line(x+9*j,0,x+9*j,H+5,'#351e2b',sf?9:7)
        line(x+9*j,0,x+9*j,H+5,color,sf?6:4)
        line(x+9*j-2,0,x+9*j-2,H+5,gold)
      }
      for(let i=0;i<(sf?6:3);i++)line(x-10,H-i*H*.14,x+10,H-i*H*.14,color,5)
      line(x,1,x,16,'#4a4051',32)
      line(x-17,16,x+17,16,gold,2)
      if(!sf)for(let i=-2;i<=2;i+=2)line(x+i*4,38,x+i*4,H-15,'#c99860',2)
    }
  }
}
function liberty(c,p,gold){
  const at=(x,y)=>p(-257+x,y,91)
  const shape=(pts,col)=>path(c,pts.map(q=>at(...q)),col,gold,1.2)
  shape([[-34,0],[-34,12],[-24,16],[-20,43],[-25,47],[-25,51],[24,51],[24,46],[20,43],[25,14],[34,11],[34,0]],'#595363')
  for(let i=-16;i<=16;i+=6)path(c,[at(i,20),at(i,40)],null,gold,2)
  shape([[-24,52],[-15,74],[-17,91],[-14,119],[-22,137],[-28,163],[-21,164],[-11,139],[-3,136],[-7,150],[6,150],[5,135],[15,127],[22,109],[17,92],[23,53]],'#63a89e')
  shape([[12,101],[17,122],[29,125],[24,103]],'#336573')
  for(let i=0;i<7;i++)shape([[-4,148],[20*cos(i*pi/6),148+18*sin(i*pi/6)],[5,148]],'#448f8f')
  for(let i=-14;i<19;i+=6)path(c,[at(i,54),at(i*.6-5,92),at(13,125)],null,'#eee8b4',1.6)
  shape([[-28,160],[-33,172],[-17,172],[-22,160]],'#48807e')
  shape([[-30,173],[-29,181],[-24,189],[-20,175]],gold)
  glow(c,...at(-25,178),15,'#ffaf46')
}
