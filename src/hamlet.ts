import * as T from 'three'
import {Kit,mesh,type XYZ} from './model'
import {halos,lamp,tau} from './craft'
import {forest,Surfaces} from './evergreen'
import {rng} from './art.js'
const {sin,cos,PI,exp,abs}=Math
const snow=0xe8f2ff,wood=0x452832,gold=0xe8ae51
const color=(hex:number)=>new T.Color(hex)

export function hamlet(root:T.Group,k:Kit,roof:number){
 const r=rng(384),surfaces=new Surfaces()
 const lights:number[]=[],glints:number[]=[],chimneys:XYZ[]=[]
 const pools:XYZ[]=[],shadows:XYZ[]=[]
 const ornamentColors:T.Color[]=[],ornamentMatrices:T.Matrix4[]=[]
 const tree=forest(k,surfaces,glints,lights)
 const path=(z:number)=>-13+14*sin(z*.058)
 const track=(x:number,z:number)=>Math.min(Math.abs(x-path(z)),Math.hypot(x*.36,(z-51-x*.36)*1.16),Math.hypot((x-67)*.33,z-67+.24*(x-67)))
 function height(x:number,z:number){
   const lane=exp(-(track(x,z)**2)/74)
   const rise=Math.max(0,-z)*.092
   return 65+rise+1.34*sin(.059*x+.037*z)+1.77*cos(.064*z-.05*x)
     +(1-lane)*(2.1*sin(.092*x)*cos(.135*z)+.7*sin(.24*z+.13*x))+2.6*(1-lane)
 }

 function lodge(x:number,z:number,s:number,tint:number,yaw:number,church=false){
   const y=height(x,z)-1
   const at=(u:number,h:number,v:number):XYZ=>[x+s*(u*cos(yaw)+v*sin(yaw)),y+h*s,z+s*(v*cos(yaw)-u*sin(yaw))]
   const box=(u:number,h:number,v:number,w:number,b:number,d:number,col:T.ColorRepresentation,finish='')=>
     k.box(...at(u,h,v),w*s,b*s,d*s,col,finish,yaw)
   const bead=(a:number,b:number,c:number,d:number,col:number,lit=false)=>{
     const p=at(a,b,c)
     if(lit)k.part('rod',...p,s*d,s*d,s*d,col,'light')
     else{
       ornamentMatrices.push(new T.Matrix4().makeScale(d*s,d*s,d*s).setPosition(...p))
       ornamentColors.push(color(col))
     }
     if(lit)glints.push(...p,s*8)
   }
   const pool=(a:number,b:number,size:number)=>{
     const p=at(a,0,b);pools.push([p[0],p[2],size*s])
   }
   shadows.push([x,z,s*22])
   pool(0,22,15)
   for(const side of [-1,1]){
     pool(18*side,2,11)
     pool(12*side,18,10)
   }
   box(0,8,0,34,26,29,tint)
   for(let j=0;j<3;j++){
     for(let i=0;i<6;i++)box(-15+i*6,1+j*1.8,15,5.81,1.69,1.5,color(0x675859).multiplyScalar(.77+.44*r()))
   }
   // Stained boards have individual grain and shaded joints.
   for(let j=0;j<18;j++){
     const h=5+j*1.91,w=h<24?17:Math.max(.5,17-(h-24)*1.01)
     const stain=color(tint).multiplyScalar(.7+r()*.47)
     box(0,h,0,2*w,1.88,30,stain)
     surfaces.patch(18,3,(u,v)=>{
       const g=sin(u*4+j*2+sin(8*v+3*u))
       return [at(w*u,h+(v-.5)*1.83,15.13+.033*g),stain.clone().multiplyScalar(.88+.19*v+.14*g)]
     })
   }
   for(const side of [-1,1]){
     const trim=(v:number)=>k.beam(at(side*21,21,v),at(0,42,v),2.33*s,wood,'',true)
     trim(18);trim(-18)
     k.beam(at(side*21,21,-19),at(side*21,21,19),2.3*s,wood,'',true)
     const seed=r()*tau
     // Fold the snow blanket down both verges and over the eave.
     surfaces.patch(24,14,(u,v)=>{
       const a=abs(u),edge=v**10,drip=sin(u*13+seed)+.41*sin(u*32+seed)
       const fall=1.95*edge+1.32*a**16
       const depth=3.71+.43*sin(u*9+v*4)+.36*cos(v*13+seed)+.51*edge*drip-fall
       return [at(side*(21.68*v-.37*edge*drip),42.3-21.1*v+depth,19.7*u),
         color(snow).multiplyScalar(.97-.121*fall+.042*r())]
     })
     surfaces.patch(1,1,(u,v)=>[at(side*21.5*v,42-21*v,19*u),color(roof)])
     // Rounded snow lip along the gable, draping over the fascia.
     surfaces.patch(4,22,(u,v)=>{
       const edge=abs(v-.5)*2,depth=2.6+.48*sin(16*v+seed)
       return [at(side*21.5*v,42.17-21*v+(u+1)*depth*.46,19.37+.52*cos(u*PI*.5)-.41*edge),
         color(snow).multiplyScalar(.78+.19*u)]
     })
     for(const a of [0,1]){
       const b=10+a*9,u=side*10
       box(u,b,15.4,8.4,7.7,1.2,wood)
       box(u,b,16,6.4,6.2,1,0xffad34,'light')
       box(u,b+.98,16.52,6.2,3.82,.18,0xffdb81,'light')
       box(u,b,16.88,.61,6.6,.69,wood)
       box(u,b+.78,16.9,6.92,.59,.62,wood)
       box(u,b-3.82,16.59,9,.88,2.71,snow)
       box(side*17.31,13,6-a*12,1.3,10,8,wood)
       box(side*18.12,13,6-a*12,.62,8,6,0xffbe56,'light')
       box(side*18.6,13,6-a*12,.7,9,.61,wood)
       box(side*18.6,14,6-a*12,.7,.68,7,wood)
       lights.push(...at(u,b,18),16*s)
       lights.push(...at(side*19,13,6-a*12),17*s)
     }
     box(side*16.11,13,15.6,1.74,24,2.43,wood)
     for(let i=0;i<12;i++){
       const a=side*(i+.47)*1.67,b=41-abs(a)
       k.part('ball',...at(a,b,19.25),3.2*s,2.55*s,2.83*s,i%3?0x154330:0x28613f)
       if(i%2===0)bead(a,b-.63,20.64,1.23,0xffdd76,true)
       if(i%4===1)bead(a,b-.93,20.42,1.76,0xb62424)
     }
   }
   box(0,9,15.5,9.1,17,1.91,wood)
   box(0,9,16.55,6.9,14,1.06,church?0x593320:0x762f24)
   box(0,11,17.14,4.6,6,.35,0xffc35b,'light')
   box(0,11,17.42,.6,6,.45,wood)
   box(0,11,17.42,5,.5,.45,wood)
   box(0,18,17,10,2,5,snow)
   for(let i=0;i<3;i++)box(0,3-i,18+i*1.52,10,2,3,0x867069)
   for(let i=0;i<14;i++){
     const a=i*tau/14
     bead(2.42*cos(a),11+2.51*sin(a),17.93,1.53,0x155235)
     if(i%3===1)bead(2.42*cos(a),11+2.51*sin(a),18.68,.92,0xc32a1b)
   }
   lights.push(...at(0,10,19),19*s)
   box(0,29,15.5,7,8,1.33,wood)
   box(0,29,16.41,5.69,6.49,.72,0xffd079,'light')
   box(0,29,17,.72,7,1,wood);box(0,30,17,6,.71,1,wood)
   lights.push(...at(0,29,18),14*s)
   if(!church){
     box(11,38,-6,5,16,6,0x794131)
     for(let j=0;j<5;j++)box(11,37+j*1.8,-6,5.3,.34,6.2,0xaf7962)
     box(11,46,-6,7.5,2,7.9,snow)
     box(11,47,-6,4,.76,5,wood)
     chimneys.push(at(11,47,-6))
   }
 }
 lodge(-76,38,1.42,0x873f27,.51)
 lodge(91,31,1.26,0x874439,-.56)
 lodge(-84,-39,1.23,0x9c6042,.29)
 lodge(70,-47,1.13,0x475b70,-.22)
 lodge(-7,-63,1.69,0xe2bb88,-.08,true)


 // Bell tower and clock, with tall divided lancets on all four sides.
 const tx=-9,tz=-60
 k.box(tx,139,tz,26,86,25,0xdab680)
 for(const [base,w,h,col] of [[142,29,3,wood],[144,31,2,snow],[163,28,2,gold],[181,31,4,wood],[184,35,3,snow]])
   k.box(tx,base,tz,w,h,w,col)
 for(let j=0;j<4;j++){
   const a=j*PI/2
   const face=(u:number,h:number,d:number,w:number,b:number,thick:number,col:number,finish='')=>
     k.box(tx+cos(a)*u+sin(a)*d,h,tz+cos(a)*d-sin(a)*u,w,b,thick,col,finish,a)
   for(const u of [-8,0,8]){
     face(u,154,13,6.1,13,1.6,wood)
     face(u,154,14,4.51,11.3,1,0xffc466,'light')
     face(u,154,14.7,.64,11.3,.61,wood)
     face(u,156,14.7,5,.69,.64,wood)
     face(u,160,14,3,2,.52,0xffda79,'light')
   }
   lights.push(tx+sin(a)*15,155,tz+cos(a)*15,37)
   for(let i=0;i<24;i++){
     const b=i*tau/24
     face(7*sin(b),172+7*cos(b),13,2,1.8,1.2,gold,'metal')
   }
   face(0,172,12.98,12,12,.84,0xffd478,'light')
   face(0,174.2,13.53,.98,5,1,wood)
   face(2.2,172,13.57,5,1,1,wood)
 }
 const spire=new T.CylinderGeometry(.38,24,55,4,1,false,PI/4)
 mesh(root,spire,new T.MeshStandardMaterial({color:roof,metalness:.24}),tx,212,tz)
 for(const sx of [-1,1])for(const sz of [-1,1]){
   k.beam([tx+sx*17,185,tz+sz*17],[tx,239,tz],1.65,snow,'')
 }
 k.part('ball',tx,240,tz,6,6,6,gold,'metal')
 k.beam([tx,240,tz],[tx,255,tz],1.83,gold)
 k.beam([tx-5,249,tz],[tx+5,249,tz],1.74,gold)
 const pine=(x:number,z:number,h:number,w:number,lit=false)=>{
   tree(x,height(x,z)-2,z,h,w,lit)
   shadows.push([x,z,w*.98])
   if(lit)pools.push([x,z,w*1.26])
 }
 // Tall outer crescent, smaller irregular ranks behind the houses,
 // then flank the open square with a pair of small decorated firs.
 for(let i=0;i<15;i++){
   const a=(i/14-.5)*3.66+.069*r(),d=129+8*r()
   const x=d*sin(a),z=-d*cos(a)
   const h=119+r()*85+22*cos(a)
   pine(x,z,h,Math.min(35,h*(.128+.071*r())))
 }
 for(const [x,z,h,w] of [[-93,-76,136,22],[-55,-97,191,30],[11,-112,123,24],[59,-95,143,28],
   [92,-73,195,29],[113,-27,153,25],[-113,-21,135,23],[-107,14,119,25],[-50,-10,92,20],
   [112,56,88,17],[-114,63,108,20],[-99,89,62,14],[81,100,51,11],[-88,102,35,9],[104,85,40,10]])pine(x,z,h,w)
 pine(-46,-33,99,23,true)
 pine(110,9,88,22,true)
 pine(30,24,147,36,true)
 for(const [x,z] of [[-25,116],[9,95],[-40,75],[25,62],[-29,42],[63,61],[-37,4]]){
   const y=height(x,z),h=17+r()*4
   lamp(k,x,y-.5,z,h,lights)
   k.part('cylinder',x,y+.38,z,5,2.4,5,0x29283f,'metal')
   k.part('rod',x,y+2,z,2.9,5.6,2.9,0x403338,'metal')
   for(const sign of [-1,1])for(const side of [-1,1])
     k.part('rod',x+sign*1.55,y+h-.4,z+side*1.55,.49,6.8,.49,0x3f2927,'metal')
   k.part('cylinder',x,y+h-3.57,z,5,.9,5,0x3f2927,'metal')
   pools.push([x,z,15]);shadows.push([x,z,4])
 }
 // A continuous, wind-rippled snow surface. Bake warm light spill and
 // occlusion into the drifts, with a shallow path between the lamps.
 surfaces.patch(180,65,(u,v)=>{
   const a=u*PI,d=v*149,x=d*sin(a),z=d*cos(a)
   const h=height(x,z)
   const f=exp(-(track(x,z)**2)/44)
   const c=color(0xb2cbed).lerp(color(0xe0edff),.5+.46*sin(x*.04+z*.061)).lerp(color(0x647393),f*.93)
   let shadow=1,spill=0
   for(const [px,pz,w] of shadows){
     const q=((px-x)**2+(pz-z)**2)/(w*w)
     if(q<2)shadow*=.53+.47*T.MathUtils.smoothstep(q,0,2)
   }
   for(const [px,pz,w] of pools){
     const q=((px-x)**2+(pz-z)**2)/(w*w)
     if(q<4)spill+=exp(-1.18*q)
   }
   c.multiplyScalar(shadow*(.82+r()*.029))
   c.lerp(color(0xffb452).multiplyScalar(1.8),Math.min(.78,spill*.82)*(1-.32*f))
   return [[x,h,z],c]
 })
 surfaces.patch(180,3,(u,v)=>{
   const x=149*sin(u*PI),z=149*cos(u*PI)
   return [[x,56+(height(x,z)-56)*v,z],color(0x9db8d9).multiplyScalar(.65+.49*v)]
 })
 surfaces.build(root)
 const decor=new T.InstancedMesh(new T.IcosahedronGeometry(.5),new T.MeshStandardMaterial({roughness:.73}),ornamentColors.length)
 ornamentMatrices.forEach((matrix,i)=>{
   decor.setMatrixAt(i,matrix);decor.setColorAt(i,ornamentColors[i])
 })
 decor.receiveShadow=true
 root.add(decor)
 const lamps=halos(root,lights,0xff9a2c,.42),fairy=halos(root,glints,0xffba43,.5)
 const smoke=plumes(root,chimneys)
 return (time:number,still:boolean,scale:number)=>{
   fairy.uniforms.pixelScale.value=lamps.uniforms.pixelScale.value=scale
   smoke.clock.value=still?0:time
   smoke.density.value=scale
 }
}

function plumes(root:T.Group,stacks:XYZ[]){
 const geo=new T.BufferGeometry(),p=[],seeds=[]
 for(const [i,stack] of stacks.entries())for(let j=0;j<19;j++){
   p.push(...stack);seeds.push(i+j/19)
 }
 geo.setAttribute('position',new T.Float32BufferAttribute(p,3))
 geo.setAttribute('phase',new T.Float32BufferAttribute(seeds,1))
 const m=new T.ShaderMaterial({
   uniforms:{clock:{value:0},density:{value:1}},transparent:true,depthWrite:false,
   vertexShader:`uniform float clock,density;attribute float phase;varying float alpha;
     void main(){
       float t=fract(clock*.146+phase),w=clock*.67+floor(phase)*2.;
       vec3 q=position+vec3(t*(13.*t+5.*sin(w+t*9.)),t*51.,4.*t*cos(w+t*7.));
       gl_Position=projectionMatrix*modelViewMatrix*vec4(q,1.);
       gl_PointSize=(8.+t*27.)*density*1220./gl_Position.w;
       alpha=.29*(1.-t)*smoothstep(0.,.09,t);
     }`,
   fragmentShader:`varying float alpha;void main(){
     vec2 q=gl_PointCoord-.5;
     gl_FragColor=vec4(.94,.88,.83,alpha*exp(-dot(q,q)*16.));
   }`
 })
 const smoke=new T.Points(geo,m)
 smoke.renderOrder=5;root.add(smoke)
 return m.uniforms
}
