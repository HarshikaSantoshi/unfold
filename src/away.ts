import * as T from 'three'
import {Kit,mesh,texture,material,type XYZ} from './model'
import {terrain,tau,grid,contact,cottage,weave} from './craft'
import {surface,rng,ease} from './art.js'

const {sin,cos,PI,pow}=Math
const ivory='#ffecc7',gold='#dfa846'
const strips=[
 ['#ad4056','#288381','#685888','#d18248','#943849'],
 ['#685284','#bb6b94','#425990','#a84962','#8261a0'],
 ['#2a7779','#c16657','#577a93','#c38c4a','#286163']
]
// Printed silk panels with gilt borders, embroidered stars and scalloped bunting.
function fabric(ink:string,style:number){
 const c=surface(512,768),r=rng(43)
 for(let j=0;j<4;j++){
   const x=j*128,accent=j%2?ivory:ink
   c.fillStyle=accent;c.fillRect(x,0,128,768)
   c.fillStyle=j%2?ink:ivory
   c.beginPath();c.moveTo(x+8,20)
   c.bezierCurveTo(x+29,168,x+41,212,x+64,268)
   c.bezierCurveTo(x+92,212,x+98,147,x+120,20);c.fill()
   c.lineWidth=5;c.strokeStyle=gold;c.stroke()
   c.fillStyle=gold;c.fillRect(x,0,4,768)
   for(const y of [303,344,567,621]){
     c.fillStyle=gold;c.fillRect(x,y,128,6)
     c.fillStyle='#fff3bc';c.fillRect(x,y,128,1)
   }
   c.strokeStyle='#ae752b';c.lineWidth=2
   c.beginPath();c.moveTo(x,349);c.quadraticCurveTo(x+64,533,x+128,349);c.stroke()
   for(let i=0;i<=12;i++){
     const t=i/12
     c.beginPath();c.arc(x+t*128,350+368*t*(1-t),3.4,0,tau);c.fill()
   }
   c.beginPath()
   for(let i=0;i<16;i++){
     const a=i*PI/8
     c.lineTo(x+64+cos(a)*(i%2?10:36),506+sin(a)*(i%2?10:46))
   }
   c.fillStyle=j%2?ink:ivory;c.fill();c.stroke()
   c.fillStyle=gold;c.fillRect(x,591,128,3)
   c.fillStyle='#45212e33';c.fillRect(x+124,0,4,768)
 }
 for(let j=0;j<20000;j++){
   c.fillStyle=j%2?'#12072112':'#fffaed11'
   c.fillRect(r()*512,r()*768,1,2)
 }
 const map=texture(c.canvas);map.wrapS=T.RepeatWrapping;map.repeat.set(4,1)
 return map
}
function balloon(parent:T.Group,ink:string,id:number){
 const root=new T.Group();parent.add(root)
 const k=new Kit(),brass=0xcc8e35
 const profile=new T.CatmullRomCurve3([[13,0],[23,18],[52,59],[66,98],[59,132],[35,155],[0,163]].map(([x,y])=>new T.Vector3(x,y,0)))
 const points=profile.getPoints(52)
 const geo=grid(16*9,52,(u,v)=>{
   const a=tau*u,b=tau*16*u
   const p=points[Math.round(v*52)]
   const radius=p.x*(.923+.077*pow(Math.abs(sin(b*.5)),.58))
   return [radius*sin(a),p.y,radius*cos(a)]
 })
 const silk=material(0xffffff,.045,.8)
 silk.map=fabric(ink,id);silk.bumpMap=weave();silk.bumpMap.repeat.set(9,3);silk.bumpScale=.11
 silk.side=T.DoubleSide
 mesh(root,geo,silk)
 k.part('cylinder',0,162,0,20,3,20,brass,'metal')
 k.part('cylinder',0,0,0,28,8,28,brass,'metal')
 k.part('rod',0,-9,0,6,13,6,0xffce67,'light')
 for(let j=0;j<16;j++){
   const a=j*tau/16
   const at=(r:number,y:number):XYZ=>[r*sin(a),y,r*cos(a)]
   k.beam(at(13,0),at(11,-34),.74,0x613c24,'')
   if(j%2===0){
     k.beam(at(53,64),at(12,-32),.53,brass)
     k.part('ball',...at(53,64),3.5,4,3.5,brass,'metal')
   }
 }
 // Wicker ribs around a tapered gondola.
 for(let j=0;j<10;j++){
   k.part('cylinder',0,-50+j*1.8,0,19+j*.56,2,19+j*.56,j%2?0x9d5325:0xb87a42)
 }
 for(let j=0;j<14;j++){
   const a=j*tau/14
   k.beam([9*sin(a),-51,9*cos(a)],[12*sin(a),-33,12*cos(a)],1,0x663b21,'')
 }
 k.part('cylinder',0,-32,0,27,3,27,0x6b391d)
 k.build(root)
 return root
}

// Overlapping sunlit vapor lobes, with smooth internal density and soft silhouettes.
export function vapor(parent:T.Group,clusters:XYZ[],fog:boolean){
 const r=rng(373),geo=new T.BufferGeometry(),points=[],puffs=[]
 for(const [x,y,z] of clusters)for(let i=0;i<34;i++){
   const t=r()*2-1
   points.push(x+t*(fog?165:66),y+(r()-.3)*(fog?12:47)*(1-Math.abs(t)),z+(r()-.5)*58)
   puffs.push((fog?57:34)+r()*51, r(), t)
 }
 geo.setAttribute('position',new T.Float32BufferAttribute(points,3))
 geo.setAttribute('puff',new T.Float32BufferAttribute(puffs,3))
 const mat=new T.ShaderMaterial({
   uniforms:{scale:{value:1},mist:{value:fog?1:0},clock:{value:0}},transparent:true,depthWrite:false,
   vertexShader:`attribute vec3 puff;uniform float scale,clock;
     varying float seed;
     void main(){
       vec3 p=position;p.x+=sin(clock*.13+puff.y)*15.;
       seed=puff.y;
       gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
       gl_PointSize=puff.x*scale*1350./gl_Position.w;
     }`,
   fragmentShader:`uniform float mist;varying float seed;
     void main(){
       vec2 p=gl_PointCoord-.5;p.y*=1.22+mist*1.12;
       float d=dot(p,p);
       float edge=1.-smoothstep(.012,.25,d);
       vec3 col=mix(vec3(1.,.98,.91),vec3(.85,.73,.83),clamp(p.y+.15+seed*.21,0.,1.));
       col=mix(col,vec3(.71,.8,.92),mist);
       gl_FragColor=vec4(col,edge*(.33-.253*mist));
     }`
 })
 const haze=new T.Points(geo,mat);haze.renderOrder=2
 parent.add(haze)
 return (t:number,scale:number)=>{mat.uniforms.scale.value=scale;mat.uniforms.clock.value=t}
}

export function away(root:T.Group,palette:number){
 const world=new T.Group();world.position.z=-50;root.add(world)
 const land=terrain(world,false,351,169,714),k=new Kit(),r=rng(614)
 const c=land.height
 contact(world,0,.52,0,798,410,.65)
 const villages:XYZ[]=[[-217,25,.82],[-172,51,.59],[-124,2,.62],[108,-75,.65],[154,-55,.88],[190,-23,.73],[221,-48,.5],[234,40,.58],[120,55,.61]]
 for(const [x,z,s] of villages){
   cottage(k,[x,c(x,z),z],s,0xffdfab,r()<.5?0x983e39:0x453654,false,[],r()-.55)
   land.spots.push([x,z,23*s])
 }
 for(let j=0;j<123;j++){
   const a=r()*tau,d=Math.sqrt(r())*.94,x=346*d*sin(a),z=168*d*cos(a)
   if(Math.abs(land.pathX(z)-x)<18||villages.some(([a,b])=>Math.hypot(x-a,z-b)<24))continue
   const h=10+r()*39,y=c(x,z),olive=r()<.38
   k.part('rod',x,y+h*.29,z,h*.11,h*.72,h*.11,0x604530)
   const leaf=[0x426444,0x527842,0x2b5945,0x849049,0xa38b41][j%5]
   k.part('ball',x,y+h*.71,z,h*(olive?.47:.28),h*(olive?.68:1.08),h*.36,leaf)
   if(olive)for(let m=0;m<5;m++)k.part('ball',x+h*.16*sin(m*2),y+h*(.6+.25*r()),z+h*.15*cos(m*2),h*.41,h*.45,h*.4,leaf)
   land.spots.push([x,z,h*.33])
 }
 for(let i=0;i<70;i++){
   const a=r()*PI,b=r()*.91,x=340*b*cos(a),z=158*b*sin(a)
   if(Math.abs(land.pathX(z)-x)<17)continue
   for(let j=0;j<6;j++){
     const X=x+17*r(),Z=z+9*r()
     k.part('ball',X,c(X,Z)+2,Z,2+r()*2,4,3,[0xff9f74,0xffec8b,0xfff8df,0xf26686][i%4])
   }
 }
 land.recolor()
 k.build(world)
 const haze=vapor(world,[[-276,181,-75],[251,157,-122],[84,243,-135],[-105,111,-100],[303,123,-44]],false)
 const fleet:XYZ[]=[[-75,208,22],[153,179,-35],[-249,135,-71],[277,247,-124],[50,124,-99]]
 const balloons=fleet.map(([x,y,z],i)=>{
   const object=balloon(world,strips[palette][i],i)
   const scale=[1.19,.93,.72,.54,.43][i]
   return {object,scale,x,y,z}
 })
 return (time:number,sky:number,density:number,still:boolean)=>{
   haze(time,density)
   balloons.forEach(({object,scale,x,y,z},i)=>{
     const t=still?1:ease((sky+2.54-i*.24)/3.46)
     object.visible=t>0
     object.scale.setScalar(scale*(.12+.88*t))
     object.position.set(x+sin(time*.36+i)*12,c(x,z)*(1-t)+(y+sin(time*.73+i*.9)*9)*t,z+cos(time*.28+i)*13)
     object.rotation.set(.043*sin(time*.5+i),i+time*.048,.057*cos(time*.63+i))
   })
 }
}
