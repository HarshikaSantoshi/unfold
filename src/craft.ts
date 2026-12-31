import * as T from 'three'
import {mesh,material,texture,Kit,type XYZ} from './model'
import {surface,rng} from './art.js'

const {PI,sin,cos}=Math
export const tau=PI*2
// Small, soft occlusion footprints under pieces that meet the paper.
export function contact(root:T.Object3D,x:number,y:number,z:number,w:number,d:number,strength=.45){
 const geo=new T.PlaneGeometry(w,d)
 const mat=new T.ShaderMaterial({
   uniforms:{strength:{value:strength}},transparent:true,depthWrite:false,
   vertexShader:`varying vec2 q;
    void main(){q=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
   fragmentShader:`varying vec2 q;uniform float strength;
    void main(){gl_FragColor=vec4(.049,.023,.04,strength*(1.-smoothstep(.18,1.,dot(q,q))));}`
 })
 const o=new T.Mesh(geo,mat)
 o.rotation.x=-PI/2;o.position.set(x,y,z)
 o.renderOrder=1
 root.add(o)
 return o
}
// Parametric grids keep neighboring panels watertight without per-triangle mesh objects.
export function grid(nx:number,ny:number,evalPoint:(u:number,v:number)=>XYZ){
 const positions=[],uv=[],indices=[]
 for(let i=0;i<=ny;i++)for(let j=0;j<=nx;j++){
   const u=j/nx,v=i/ny
   positions.push(...evalPoint(u,v))
   uv.push(u,v)
   const k=i*(nx+1)+j
   if(i&&j)indices.push(k-nx-2,k-nx-1,k,k-nx-2,k,k-1)
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(positions,3))
 geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 geo.setIndex(indices)
 geo.computeVertexNormals()
 return geo
}
export function halos(root:T.Object3D,points:number[],color:number,opacity:number){
 const geo=new T.BufferGeometry(),data=new T.InterleavedBuffer(new Float32Array(points),4)
 geo.setAttribute('position',new T.InterleavedBufferAttribute(data,3,0))
 geo.setAttribute('diameter',new T.InterleavedBufferAttribute(data,1,3))
 const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,
   uniforms:{pixelScale:{value:Math.min(1.7,window.devicePixelRatio,window.innerWidth/1050*window.devicePixelRatio)},tint:{value:new T.Color(color)},intensity:{value:opacity}},
   vertexShader:`attribute float diameter;uniform float pixelScale;
    void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    gl_PointSize=clamp(diameter*pixelScale*1350./gl_Position.w,1.,96.);}`,
   fragmentShader:`uniform vec3 tint;uniform float intensity;
    void main(){vec2 p=gl_PointCoord-.5;gl_FragColor=vec4(tint,intensity*exp(-dot(p,p)*16.));}`
 })
 const lights=new T.Points(geo,mat);lights.renderOrder=3;root.add(lights)
 return mat
}

export function terrain(root:T.Object3D,winter:boolean,radius:number,length:number,seed:number){
 const rand=rng(seed),base=winter?56:8
 const height=(x:number,z:number)=>{
   const h=sin(.021*x+.012*z)+cos(.042*z-.009*x)+.44*cos(.055*x+.037*z)
   return base+(winter?7+2.15*h:28+h*7-z*.048+11*sin(.028*x))
 }
 const surfaceAt=(a:number,r:number):XYZ=>{
   const x=radius*r*cos(a),z=length*r*sin(a)
   return [x,height(x,z),z]
 }
 const geo=grid(144,48,(u,v)=>surfaceAt(u*tau,v))
 const top=material(0xffffff,0,.95)
 top.vertexColors=true
 const pos=geo.attributes.position,colors=[]
 const pathX=(z:number)=>sin(z*(winter?.044:.036))*(winter?20:57)+(winter?3:23)
 const spots:XYZ[]=[]
 const recolor=()=>{
   colors.length=0
   for(let i=0;i<pos.count;i++){
     const x=pos.getX(i),z=pos.getZ(i),y=pos.getY(i)
     const c=new T.Color(winter?0xc1d5ef:0x547e5b)
     c.lerp(new T.Color(winter?0xfffcf0:0xd7c876),T.MathUtils.clamp((y-base)/(winter?13:59)+rand()*.18-.12,0,1))
     let ao=1
     for(const [a,b,r] of spots){
       const t=((x-a)**2+(z-b)**2)/(r*r)
       if(t<2)ao*=.47+.53*T.MathUtils.smoothstep(t,0,2)
     }
     c.multiplyScalar(ao*(.94+.09*rand()))
     colors.push(c.r,c.g,c.b)
   }
   geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 }
 mesh(root,geo,top)
 const skirt=grid(144,1,(u,v)=>{
   const [x,y,z]=surfaceAt(u*tau,1)
   return [x,v?y:base-5,z]
 })
 const soil=material(winter?0xcddef1:0x876747);soil.side=T.DoubleSide
 if(!winter){
   const layers=surface(512,96)
   for(let i=0;i<96;i++){
     layers.fillStyle=i<4||i===9||i===83?'#edbc68':i>85?'#8e974f':'hsl(24,38%,'+(27+rand()*12)+'%)'
     layers.fillRect(0,i,512,1)
   }
   soil.map=texture(layers.canvas);soil.color.set(0xffffff)
 }
 mesh(root,skirt,soil)
 const path=grid(4,128,(u,v)=>{
   const z=(v*2-1)*length*.953,x=pathX(z)+(u-.5)*(winter?10:17)*(.67+v*.45)
   return [x,height(x,z)+.94,z]
 })
 const sand=material(winter?0xa2afc5:0xe9c99a)
 sand.side=T.DoubleSide
 mesh(root,path,sand)
 return {height,pathX,recolor,spots}
}

export function cottage(k:Kit,position:XYZ,s:number,wall:number,roof:number,snow:boolean,light:number[],yaw=0){
 const [x,y,z]=position
 const at=(a:number,b:number,c:number):XYZ=>[x+s*(a*cos(yaw)+c*sin(yaw)),y+b*s,z+s*(c*cos(yaw)-a*sin(yaw))]
 const block=(a:number,b:number,c:number,w:number,h:number,d:number,color:number,finish='')=>k.box(...at(a,b,c),w*s,h*s,d*s,color,finish,yaw)
 const eaves=snow?0xf1f8ff:0xffe5bc,wood=snow?0x472432:0x734142
 block(0,10,0,34,27,28,wall)
 for(let i=0;i<9;i++)block(0,23+i*1.72,0,34-i*3.7,2,28,wall)
 for(const side of [-1,1]){
   for(let j=0;j<16;j++){
     const a=side*(j+1)*1.29,b=40-j*1.21
     block(a,b,0,2.3,2.4,35,roof)
     if(snow)block(a,b+2.2,0,3,3,36,eaves)
   }
   k.beam(at(side*21,21,17.5),at(0,41,17.5),2*s,wood,'',true)
   for(let i=0;i<2;i++){
     const a=side*10,b=10.3+i*9
     block(a,b,14,8,7,1.4,wood)
     block(a,b,15,6,5,1,0xffbf52,'light')
     block(a,b,15.7,.7,6,.6,wood)
     block(a,b,15.7,7,.65,.6,wood)
     block(a,b-3.5,15,10,1.5,3,eaves)
     block(side*17.2,14,(i-.5)*13,1.4,8,7,wood)
     block(side*18,14,(i-.5)*13,.4,6,5,0xffc361,'light')
     if(i===0)light.push(...at(a,b+2,17),23*s)
   }
   block(side*16,12,14,1.8,24,2,wood)
 }
 block(0,7,15,7,14,2,wood)
 block(0,14,16,11,1.7,6,eaves)
 block(0,29,15,6,6,1,0xffc25c,'light')
 block(0,29,16,.8,7,1,wood)
 block(10,36,-6,5,17,6,0x874738)
 block(10,45,-6,7,2,8,eaves)
}

export function lamp(k:Kit,x:number,y:number,z:number,h:number,lights:number[]){
 k.part('rod',x,y+h*.5,z,1.55,h,1.55,0x323342,'metal')
 k.part('cylinder',x,y+h,z,4.5,6,4.5,0xffd96f,'light')
 k.part('cone',x,y+h+4.6,z,7.5,4,7.5,0x41445a,'metal')
 k.part('ball',x,y+h+7,z,2,2,2,0xe0ba7e,'metal')
 lights.push(x,y+h,z,34)
}

// A small tile shared by all fabric panels in a scene.
export function weave(){
 const c=surface(128,128),r=rng(442)
 c.fillStyle='#888';c.fillRect(0,0,128,128)
 for(let y=0;y<128;y+=2)for(let x=0;x<128;x+=2){
   const b=104+r()*56
   c.fillStyle='rgb('+b+','+b+','+b+')'
   c.fillRect(x,y,(x+y)%4?1:2,(x+y)%4?2:1)
 }
 const map=new T.CanvasTexture(c.canvas)
 map.wrapS=map.wrapT=T.RepeatWrapping
 return map
}
