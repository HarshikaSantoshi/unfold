import * as T from 'three'
import {Kit,material,mesh,type XYZ} from './model'
import {contact,tau} from './craft'
import {hamlet} from './hamlet'
import {rng} from './art.js'

const {sin,cos,PI}=Math
// Studio softboxes reflected by the outside and the inside of a thin blown shell.
function glass(root:T.Group,radius:number){
 const shell=new T.SphereGeometry(radius,96,64,0,tau,0,2.39)
 const glass=new T.ShaderMaterial({
   transparent:true,depthWrite:false,side:T.FrontSide,
   vertexShader:`varying vec3 N;varying vec3 ray; varying vec3 local;
     void main(){
       vec4 eye=modelViewMatrix*vec4(position,1.);
       N=normalMatrix*normal;ray=-eye.xyz;local=normal;
       gl_Position=projectionMatrix*eye;
     }`,
   fragmentShader:`
     varying vec3 N; varying vec3 ray; varying vec3 local;
     float strip(vec2 uv,vec2 p,vec2 size,float angle,float blur){
       float a=sin(angle),b=cos(angle);
       vec2 q=abs(mat2(b,a,-a,b)*(uv-p))-size;
       return 1.-smoothstep(-blur,blur,max(q.x,q.y));
     }
     void main(){
       vec3 n=normalize(N),v=normalize(ray),r=reflect(-v,n);
       float f=clamp(dot(n,v),0.,1.);
       float fresnel=.028+.972*pow(1.-f,4.7);
       vec2 uv=vec2(atan(r.x,r.z),asin(clamp(r.y,-1.,1.)));
       float left=strip(uv,vec2(-1.48,.54),vec2(.125,.37),-.16,.028);
       left+=.68*strip(uv,vec2(-1.21,.54),vec2(.049,.37),-.16,.018);
       float fill=strip(uv,vec2(1.92,.09),vec2(.052,.69),.11,.043);
       float top=strip(uv,vec2(.28,1.12),vec2(1.17,.065),-.055,.071);
       float horizon=exp(-abs(r.y+.28)*11.)*.16;
       float rim=exp(-pow(abs(f-.188)*35.,2.))*.72+exp(-pow(abs(f-.29)*18.,2.))*.18;
       float broad=pow(max(0.,dot(r,normalize(vec3(-1.,1.,.36)))),4.)*.17;
       float sparkle=pow(max(0.,dot(r,normalize(vec3(-1.5,1.45,.61)))),280.);
       float sheen=left*.56+fill*.55+top*.43+sparkle+broad;
       vec3 color=mix(vec3(.24,.44,.67),vec3(.83,.94,1.),clamp(2.*sheen+rim+fresnel,0.,1.));
       gl_FragColor=vec4(color,min(.96,sheen+fresnel*.73+rim*.68+horizon*(1.-f)));
       #include <colorspace_fragment>
     }`
 })
 const outer=mesh(root,shell,glass,0,209,0)
 outer.castShadow=outer.receiveShadow=false
 outer.renderOrder=9
 const inside=mesh(root,shell,new T.ShaderMaterial({
   side:T.BackSide,transparent:true,depthWrite:false,
   vertexShader:`varying vec3 q;void main(){
     q=normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
   }`,
   fragmentShader:`varying vec3 q;void main(){
     float dusk=clamp(.42+q.y,0.,1.);
     gl_FragColor=vec4(mix(vec3(.51,.75,.96),vec3(.025,.116,.29),dusk),.5-.32*dusk);
   }`
 }),0,209,0)
 inside.castShadow=inside.receiveShadow=false
 inside.scale.setScalar(.993);inside.renderOrder=1
}

function snow(root:T.Group){
 const positions=[],r=rng(2509)
 for(let j=0;j<1320;j++)positions.push(r(),r(),r())
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(positions,3))
 const material=new T.ShaderMaterial({
   transparent:true,depthWrite:false,uniforms:{clock:{value:0},swirl:{value:0},power:{value:0},density:{value:1}},
   vertexShader:`
     uniform float clock,swirl,power,density;
     varying float opacity;
     void main(){
       float id=position.z;
       float fall=fract(position.y-clock*(.036+.047*id)+swirl*(.11+.03*id));
       float y=67.+fall*335.;
       float radius=min(198.,sqrt(max(0.,40401.-(y-209.)*(y-209.))));
       float a=position.x*6.283185+.11*clock+sin(clock*.88+id*49.)*.16+swirl*(1.5+.72*id)+power*fall*2.;
       float r=radius*(.15+.81*sqrt(id));
       vec3 p=vec3(sin(a)*r,y,cos(a)*r);
       gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
       gl_PointSize=clamp((1.5+pow(fract(id*43.),4.)*4.1)*density*1100./gl_Position.w,1.15,8.);
       opacity=smoothstep(0.,.12,fall)*smoothstep(0.,.15,1.-fall)*(.47+.45*id);
       if(fract(id*345.)>.48)opacity*=power;
     }`,
   fragmentShader:`varying float opacity;
     void main(){
       float a=1.-smoothstep(.14,.5,length(gl_PointCoord-.5));
       gl_FragColor=vec4(.97,.99,1.,a*opacity);
     }`
 })
 const flakes=new T.Points(geo,material);flakes.frustumCulled=false;flakes.renderOrder=6
 root.add(flakes)
 return material.uniforms
}

export function winter(root:T.Group,palette:number){
 const village=new T.Group();village.position.z=-57;root.add(village)
 const k=new Kit()
 const silver=[0xb1c4da,0xe2bf7d,0xf3d29c][palette],brass=0xd8ad62
 const enamel=[0x102546,0x13493e,0x772e37][palette]
 const body=material(enamel,.28,.32),trim=material(silver,.72,.27)
 contact(root,0,.42,-57,468,461,.81)
 const ring=(y:number,r:number,size:number,metal=trim)=>{
   const roll=mesh(village,new T.TorusGeometry(r,size,8,100),metal,0,y,0)
   roll.rotation.x=PI/2
 }
 const profile=[[0,1],[151,1],[159,4],[161,8],[158,14],[146,19],[144,36],[147,42],[163,47],[164,53],[156,58],[0,58]]
 mesh(village,new T.LatheGeometry(profile.map(([r,y])=>new T.Vector2(r,y)),110),body)
 for(const [y,r,w] of [[7,160,2.1],[14,156,1.3],[21,145,1.5],[39,146,1.4],[49,163,2],[55,158,2]])ring(y,r,w)
 for(let i=0;i<120;i++){
   const a=i*tau/120,at=(b:number,y:number):XYZ=>[145*sin(b),y,145*cos(b)]
   k.beam(at(a,30+7*cos(i*PI/3)),at(a+tau/120,30+7*cos((i+1)*PI/3)),1.1,brass)
   k.beam(at(a,30-7*cos(i*PI/3)),at(a+tau/120,30-7*cos((i+1)*PI/3)),1.1,silver)
   if(i%3===0)k.part('ball',...at(a,30),4,4,4,silver,'metal')
 }
 const atmosphere=hamlet(village,k,enamel)
 k.build(village)
 glass(village,213)
 const uniforms=snow(village)
 let kicked=-20,last=0,phase=0
 return {
   shake(time:number,still:boolean){kicked=time;phase+=still?1.44:.07},
   update(t:number,still:boolean,scale:number){
     atmosphere(t,still,scale)
     const age=t-kicked,power=age<0?0:Math.exp(-age*.62)
     phase+=Math.max(0,Math.min(.08,t-last))*power*5
     last=t
     uniforms.clock.value=still?0:t
     uniforms.power.value=power
     uniforms.swirl.value=phase
     uniforms.density.value=scale
     village.rotation.z=still?0:.047*power**3*sin(age*22)
     village.position.x=still?0:7*power**3*sin(age*24)
     return !still&&power>.25
   }
 }
}
