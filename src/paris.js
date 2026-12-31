import {rng,path,oval,glow,star,pi,cos,sin} from './art.js'

export function paris(gold){
 const rand=rng(187)
 const houses=[]
 for(let row=0;row<3;row++){
   for(let x=-350;x<336;){
     const width=Math.min(350-x,39+rand()*38)
     const floors=Math.floor(2+rand()*3)+(2-row)*2
     houses.push({x,width,floors,row,lights:Array.from({length:72},()=>rand())})
     x+=width
   }
 }
 return function draw(c,p,yaw,lit){
   const slate='#162e52',ink='#07172e',stone='#bd864b',cream='#ffedb0'
   const join=(a,b,col=gold,w=1)=>path(c,[a,b],null,col,w)
   const face=(points,fill,edge=gold,w=.85)=>path(c,points,fill,edge,w)
   const line=(at,x,y,u,v,col=gold,w=1)=>join(at(x,y),at(u,v),col,w)
   const rect=(at,x,y,w,h,fill,edge=gold,weight=.7)=>face([at(x,y),at(x+w,y),at(x+w,y+h),at(x,y+h)],fill,edge,weight)
   const arch=(at,x,y,r,h)=>Array.from({length:25},(_,i)=>at(x+r*cos(pi*i/24),y+h*sin(pi*i/24)))
   function dome(x,h,r){
     const at=(a,b)=>p(x+a,b,-136)
     rect(at,-r,0,2*r,h,slate)
     for(let i=-r+2;i<r;i+=6)line(at,i,h-24,i,h)
     face(arch(at,0,h,r,r*1.2),'#956333',gold,2)
     for(let k=-4;k<=4;k++)path(c,Array.from({length:14},(_,i)=>at(r*k/4*cos(i*pi/26),h+r*1.2*sin(i*pi/26))),null,gold,1.35)
     rect(at,-5,h+r*1.18,10,12,stone)
     line(at,0,h+r*1.18,0,h+r*1.18+30,gold,2)
     line(at,-5,h+r*1.18+24,5,h+r*1.18+24)
   }
   dome(-230,110,18);dome(-152,110,18);dome(-191,135,32)
   dome(224,111,31)
   for(const {x,width:w,floors,row,lights} of houses){
     const z=-128+row*57,h=floors*12+6
     const at=(a,b)=>p(x+a,b,z)
     const corner=yaw<0?0:w
     face([at(corner,0),at(corner,h),p(x+corner,h,-170+row*57),p(x+corner,0,-170+row*57)],ink)
     rect(at,0,0,w,h,row===2?'#324569':'#263455')
     face([at(-2,h),at(5,h+17),p(x+6,h+21,z-23),p(x+w-4,h+21,z-23),at(w-4,h+17),at(w+2,h)],'#0d213c')
     line(at,4,h+17,w-4,h+17)
     for(let j=0;j<2;j++)rect(at,7+j*8,h+14,4,8+lights[j]*12,slate)
     const n=Math.floor(w/10),step=w/n
     for(let j=0;j<n;j++){
       const u=(j+.5)*step
       if(j%2){
         rect(at,u-3,h+2,6,8,ink)
         face([at(u-4,h+10),at(u,h+14),at(u+4,h+10)],slate)
       }
       for(let f=0;f<floors;f++){
         const v=4+f*12
         const light=lights[f*n+j]
         rect(at,u-2.8,v,5.6,8,light<lit*.62?(light<.3?cream:gold):ink,'#947855',.55)
         line(at,u,v,u,v+8,slate,.85)
       }
     }
     for(const v of [15,h-16,h]){
       line(at,-1,v,w+1,v,gold,1.6)
       line(at,0,v+4,w,v+4,stone)
       for(let i=0;i<w;i+=3)line(at,i,v,i,v+4,stone,.6)
     }
   }

   // Four iron legs, paired diagonal braces and three projecting observation decks.
   const tower=(x,y,d=0)=>p(x-18,y,d)
   const stations=[[0,96,66],[32,79,54],[71,61,40],[105,44,28],[142,32,17],[187,23,9],[235,16,5],[310,10,2]]
   for(const side of [-1,1]){
     const leg=(x,y,d)=>tower(side*x,y,d)
     for(let i=1;i<stations.length;i++){
       const [y,a,b]=stations[i-1],[v,m,n]=stations[i]
       for(const depth of [-1,1]){
         const at=(x,h)=>leg(x,h,24+depth*x*.43)
         face([at(a,y),at(b,y),at(n,v),at(m,v)],depth===1?'#613f2c':'#2e3040',gold,1.8)
         const count=Math.ceil((v-y)/(i>4?10:13))
         for(let j=0;j<count;j++){
           const q=(x,d,t)=>at(x+(d-x)*t/count,y+(v-y)*t/count)
           join(q(a,m,j),q(b,n,j+1),gold,1.25)
           join(q(b,n,j),q(a,m,j+1),gold,1.25)
           join(q(a,m,j),q(b,n,j),stone,1.2)
           if(lit>.5)oval(c,...q(a,m,j),1.45,1.45,cream)
         }
       }
       join(leg(a,y,24+a*.43),leg(a,y,24-a*.43),gold,1.4)
     }
     rect(tower,side*81-19,0,38,9,stone)
   }
   for(const [y,w,h] of [[70,69,11],[142,39,9],[309,16,12]]){
     rect(tower,-w,y,2*w,h,'#9a6235',gold,2)
     line(tower,-w-3,y+h,w+3,y+h,cream,2.3)
     for(let x=-w+3;x<w;x+=5)line(tower,x,y+2,x,y+h-2,lit>.45?cream:ink,2)
   }
   for(const r of [58,64])path(c,arch(tower,0,10,r,56),null,gold,2.6)
   for(let x=-47;x<=47;x+=4)line(tower,x,10+56*Math.sqrt(1-(x/60)**2),x,70,gold,.8)
   rect(tower,-7,321,14,14,stone)
   line(tower,0,335,0,365,gold,2.4)
   glow(c,...tower(0,363),16,'#ffba4299');star(c,...tower(0,364),6,cream)

   // Arc de Triomphe with recessed vault, carved piers and attic frieze.
   const arc=(x,y)=>p(207+x,y,57)
   const back=(x,y)=>p(207+x,y,8)
   for(const at of [back,arc]){
     const outer=[at(-61,0),at(-61,128),at(61,128),at(61,0),at(26,0),...arch(at,0,52,26,29),at(-26,0)]
     face(outer,at===arc?'#b27b48':'#533c38',gold,2)
   }
   const side=yaw<0?-61:61
   face([arc(side,0),back(side,0),back(side,128),arc(side,128)],'#795339')
   face([arc(-61,128),back(-61,128),back(61,128),arc(61,128)],'#c79555')
   for(let i=0;i<4;i++)path(c,arch(arc,0,52,26+i*2,29+i*2),null,i%2?gold:stone,1.5)
   for(const y of [93,99,110,124,130])line(arc,-64,y,64,y,cream,2)
   for(let x=-56;x<61;x+=8)rect(arc,x,113,5,7,'#714332')
   for(let x=-57;x<60;x+=4)line(arc,x,102,x+2,107,gold,1.5)
   for(const s of [-1,1]){
     const a=44*s
     rect(arc,a-12,8,24,74,'#905d38')
     for(let j=0;j<6;j++){
       const x=a+sin(j*2)*7,y=19+j*8
       oval(c,...arc(x,y+9),3,3,gold)
       face([arc(x-5,y-7),arc(x,y+7),arc(x+5,y-6)],stone)
     }
     for(const y of [3,9,54,82])line(arc,a-18,y,a+18,y,gold,2)
   }
   for(let i=-350;i<350;i+=18){
     join(p(i,6,74),p(i+18,6,74),stone,4)
     if(Math.abs(i+18)<102||Math.abs(i-207)<70)continue
     join(p(i,5,74),p(i,21,74))
     oval(c,...p(i,21,74),2,2,cream)
     glow(c,...p(i,21,74),8,'#ffba4288')
   }
 }
}
