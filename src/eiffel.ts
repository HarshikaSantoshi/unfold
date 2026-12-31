import * as T from 'three'
import {Kit,type XYZ} from './model'
import {rng,ease} from './art.js'
import {halos,tau} from './craft'

export function tower(k:Kit,root:T.Group,gold:string){
 const box=k.box.bind(k),beam=k.beam.bind(k),rand=rng(1889)
 const bronze=0xb47737,bronzed=0x704125,shine=0xffb039
 const origin=-17
 const stars:number[]=[],warm:number[]=[]
 const width=(y:number)=>7.4+83*Math.exp(-.0096*(y-6))-2.2*y/318
 const beamWidth=(y:number)=>5+20*Math.exp(-.0095*y)
 const levels=[7,19,32,45,58,69,80,91,103,114,125,136,147,157,168,180,192,204,216,228,240,252,264,276,288,300,311,321]
 for(const sx of [-1,1])for(const sz of [-1,1]){
   const pt=(y:number,u:number,v:number):XYZ=>[origin+sx*(width(y)-u*beamWidth(y)),y,sz*(width(y)-v*beamWidth(y))]
   box(...pt(9,.5,.5),33,11,33,0xc4965c)
   box(...pt(14,.5,.5),36,3,36,gold,'metal')
   for(let i=1;i<levels.length;i++){
     const y=levels[i-1],h=levels[i]
     for(const u of [0,1])for(const v of [0,1]){
       beam(pt(y,u,v),pt(h,u,v),y<147?2.45:1.69,u===v?gold:bronze,'metal',true)
     }
     beam(pt(y,.51,.51),pt(h,.51,.51),beamWidth(y)*.19,shine,'light')
     for(const flip of [false,true]){
       const point=(b:number,j:number)=>pt(b,flip?0:j,flip?j:0)
       const a=point(y,0),b=point(y,1),c=point(h,0),d=point(h,1)
       beam(a,d,1.19,gold)
       beam(b,c,1.12,bronze)
       beam(a,b,1.34,bronzed)
       if(h<150){
         beam(point(y,.49),point(h,.49),.84,bronze)
         beam(point((y+h)*.5,0),point((y+h)*.5,1),.86,shine,'light')
       }
       for(let j=0;j<2;j++)stars.push(...point(y+(h-y)*rand(),rand()),rand())
     }
     if(h>159){
       beam(pt(y,0,1),[pt(y,0,1)[0],y,0],1.32,bronze)
       beam(pt(h,0,1),[pt(y,0,1)[0],y,0],1.07,gold)
       beam(pt(h,1,0),[origin,y,pt(y,1,0)[2]],1.07,gold)
     }
     warm.push(...pt(h,-.1,-.12),h>140?29:37)
   }
 }
 for(const side of [-1,1])for(const flip of [false,true]){
   let last:XYZ
   for(let i=0;i<=40;i++){
     const a=Math.PI*i/40,x=61*Math.cos(a),y=10+58*Math.sin(a),z=side*(width(y)-3)
     const point=(x:number,y:number,z:number):XYZ=>flip?[origin+x,y,z]:[origin+z,y,x]
     const p=point(x,y,z)
     if(last)beam(last,p,3.1,gold)
     beam(p,point(x,79,side*(width(79)-3)),.85,bronze)
     if(i%2===0)stars.push(...p,rand())
     last=p
   }
 }
 for(const [y,w,h] of [[80,111,10],[147,66,9],[321,26,11]]){
   box(origin,y,0,w,h,w,bronzed,'metal')
   for(const j of [-1,1]){
     box(origin,y+j*h*.5,0,w+4,1.7,w+4,shine,'light')
     box(origin,y+7.6,0,w+3,1,w+3,bronze,'metal')
     for(let x=-w/2+1.9;x<w/2;x+=3.8){
       box(origin+x,y,j*w*.5,2.2,h*.6,1,0xffcc65,'light')
       box(origin+j*w*.5,y,x,1,h*.6,2.2,shine,'light')
       box(origin+x,y+6,j*w*.5,.6,4,1,bronze)
       stars.push(origin+x,y+6,j*(w*.5+1),rand())
     }
   }
 }
 k.part('cylinder',origin,332,0,15,12,15,bronze,'metal')
 k.part('cone',origin,354,0,6,42,6,gold,'metal')
 k.part('ball',origin,375,0,4,4,4,0xfff7c8,'light')
 const ambient=halos(root,warm,0xff951d,.32)
 const geo=new T.BufferGeometry(),data=new T.InterleavedBuffer(new Float32Array(stars),4)
 geo.setAttribute('position',new T.InterleavedBufferAttribute(data,3,0))
 geo.setAttribute('phase',new T.InterleavedBufferAttribute(data,1,3))
 const mat=new T.ShaderMaterial({transparent:true,blending:T.AdditiveBlending,depthWrite:false,
   uniforms:{time:{value:0},density:{value:1},glitter:{value:1}},
   vertexShader:`
    uniform float time,density;attribute float phase;varying float sparkle;
    void main(){
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      sparkle=pow(.5+.5*sin(phase*460.+time*(4.+phase*10.)),21.);
      gl_PointSize=density*(4.+sparkle*(9.+phase*11.))*1300./gl_Position.w;
    }`,
   fragmentShader:`
    varying float sparkle;uniform float glitter;
    void main(){
      vec2 p=abs(gl_PointCoord-.5)*2.;
      float star=exp(-dot(p,p)*8.)+exp(-min(p.x,p.y)*29.)*max(0.,1.-length(p));
      gl_FragColor=vec4(1.,.93,.78,glitter*sparkle*star);
    }`
 })
 const lights=new T.Points(geo,mat); lights.renderOrder=6;root.add(lights)
 // The rotating lens and its narrow, fading cone travel together.
 const beacon=new T.Group();root.add(beacon);beacon.position.set(origin,337,0)
 const cone=new T.ConeGeometry(23,255,24,1,true)
 cone.translate(0,-127.5,0);cone.rotateZ(Math.PI/2+.12)
 const lens=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,
   uniforms:{on:{value:1}},
   vertexShader:`varying float fade;void main(){fade=uv.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
   fragmentShader:`uniform float on;varying float fade;void main(){gl_FragColor=vec4(.98,.87,.66,.137*on*fade*fade);}`})
 beacon.add(new T.Mesh(cone,lens))
 const bulb=halos(beacon,[0,0,0,51],0xffdf99,.7)
 return (time:number,lit:number,density:number,still:boolean)=>{
   const t=still?2.62:time
   const phase=((t%16)+16)%16
   mat.uniforms.time.value=t
   mat.uniforms.glitter.value=lit*ease(phase/.77)*(1-ease((phase-6.8)/1.84))
   mat.uniforms.density.value=density
   ambient.uniforms.intensity.value= .22*lit
   ambient.uniforms.pixelScale.value=bulb.uniforms.pixelScale.value=density
   lens.uniforms.on.value=lit
   bulb.uniforms.intensity.value=lit*(.64+.29*Math.sin(1.73*t))
   beacon.rotation.y=t*.67
 }
}
