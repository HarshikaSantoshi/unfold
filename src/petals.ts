import * as T from 'three'
import {type XYZ} from './model'
import {ease} from './art.js'
const {sin,cos,PI,pow}=Math,tau=2*PI
export class Sheets{
 uv:number[]=[]
 positions:number[]=[]
 colors:number[]=[]
 indices:number[]=[]
 folded:number[]=[]
 add(cols:number,rows:number,point:(u:number,v:number)=>[XYZ,T.Color,XYZ?]){
   const start=this.positions.length/3
   for(let row=0;row<=rows;row++)for(let col=0;col<=cols;col++){
     const [p,color,bud]=point(col/cols*2-1,row/rows)
     this.uv.push(col/cols,row/rows)
     this.positions.push(...p)
     this.colors.push(color.r,color.g,color.b)
     if(bud)this.folded.push(...bud)
     if(!col||!row)continue
     const i=start+row*(cols+1)+col
     this.indices.push(i-cols-2,i-cols-1,i,i-cols-2,i,i-1)
   }
 }
 geometry(){
   const g=new T.BufferGeometry()
   g.setAttribute('uv',new T.Float32BufferAttribute(this.uv,2))
   g.setAttribute('position',new T.Float32BufferAttribute(this.positions,3))
   g.setAttribute('color',new T.Float32BufferAttribute(this.colors,3))
   g.setIndex(this.indices)
   g.computeVertexNormals()
   if(this.folded.length)g.morphAttributes.position=[new T.Float32BufferAttribute(this.folded,3)]
   return g
 }

}
type Random=()=>number
const rgb=(s:string)=>new T.Color(s)
const polar=(a:number,r:number,h:number):XYZ=>[cos(a)*r,sin(a)*r,h]

// Local +Z follows the stem. Petal margins unroll from a nested spiral,
// with the trailing corner tucked underneath the next guard petal.
export function rose(size:number,colors:string[],rand:Random,bud=false){
 const out=new Sheets(),[heart,body,margin]=colors.map(rgb)
 const count=bud?13:29
 let bearing=rand()*tau
 for(let i=0;i<count;i++){
   const p=bud?.079+i*.055:i<22?(i/22)*.755:.86+.02*(i-22),core=1-p
   const loosen=ease((p-.24)/.76)
   const arc=(.92+1.02*core*core)*(1+rand()*.21)
   bearing+=arc*(.89+rand()*.17)
   const a=bearing,twist=.14+.54*core,bias=(rand()-.5)*.19
   const tinge=body.clone().lerp(heart,.56*core**2).multiplyScalar(.81+rand()*.3)
   const breadth=(.037+.79*p**1.38)*(.96+.085*rand())
   const drop=.155*loosen**2
   const crown=.58+.127*sin(p*PI)-drop+rand()*.078
   const turn=(.012+.086*loosen)*(.61+rand()*.8)
   out.add(bud?10:18,bud?7:11,(u,v)=>{
     u=sin(u*1.42)
     const e=u*u,f=sin(v*PI),edge=v**5
     const fluting=.021*sin(7*u+a)+.009*cos(13*u+2*a)+.004*sin(23*u-a)
     const bend=turn*(.74+.49*cos(u*4+a)+.27*u)
     const radial=breadth*(1-.26*e*loosen+u*(.085+.27*core)+bias*u)
     const r=radial*(.09+.91*v+(.29+.035*loosen)*f)
       +bend*edge+fluting*v*v*(.24+p)+.022*sin(u*5+a)*f*p
     const h=crown*v-.083*(1-v)+.036*f*loosen-.07*e**6*v
       -e*v*(.145+.014*p)+u*bias*v+fluting*edge*(.48+.6*p)
       -bend*v**6+.029*sin(u*3+a)*v*v
     const angle=a+arc*u*(.7+.3*v-.12*edge*loosen)+twist*v+.12*f*sin(a)
     const c=heart.clone().lerp(tinge,ease(v*1.1))
       .lerp(margin,(.085*v+.22*v**7)*(.89+.11*sin(u*10+a)))
       .multiplyScalar((.51+.54*v)*(.55+.53*ease(p*2.4))*(1-.23*e))
     return [polar(angle,r*size,h*size),c,polar(angle,size*r*(.38+.31*core+.29*f),size*(h*.79+.83*r))]
   })
 }
 // Receptacle and backs of the overlapping guards. Keep the calyx and
 // foliage occluded even where a petal is strongly recurved.
 out.add(42,9,(u,v)=>{
   const a=u*PI,r=(bud?.42:.699)*size*sin(v*1.58)
   const h=size*(-.077+.407*v**1.47)
   const color=heart.clone().lerp(body,.47*v)
   return [polar(a,r,h),color,polar(a,r*.49,.79*h+.83*r)]
 })
 out.add(20,4,(u,v)=>[polar(PI*u,size*v*.24,size*.35*v),heart,polar(PI*u,size*v*.12,size*.42*v)])
 return out.geometry()
}

// Six recurved tepals, a recessed nectary, six slender filaments with
// transverse pollen sacs and a taller central style.
export function lily(size:number,rand:Random){
 const out=new Sheets(),rot=rand()*tau
 for(let j=0;j<6;j++){
   const a=rot+PI*j/3+rand()*.09
   const reach=.88+rand()*.19,flare=.8+rand()*.36
   const width=j%2?.173:.229
   out.add(14,20,(u,v)=>{
     const hump=sin(v*PI),e=u*u
     const d=reach*(.036+.93*(1-cos(v*PI))*.5+.09*hump+.12*v**4-.06*v**7)
     const w=width*(.058*(1-v)+hump**.78)*u*(1+.052*sin(v*17+a))
     const z=.47*sin(PI*v*.94)+v*.14-.34*v**4*flare
       +hump*(.139*e-.05*Math.exp(-u*u*24)+.072*u*sin(v*6+a))
       +.031*e*hump*sin(v*27+a)+.03*v*sin(a)
     const x=size*(d*cos(a)-w*sin(a)),y=size*(d*sin(a)+w*cos(a))
     const c=rgb('#779439').lerp(rgb('#fadb83'),ease(v*3.8)).lerp(rgb('#fff5e6'),ease(v*2-.18+e*.34))
     c.multiplyScalar(.73+.28*ease(v*2)+.089*e+.04*cos(u*21))
     return [[x,y,size*z],c,[x*.24,y*.24,size*(d+.33*sin(PI*v))]]
   })
 }
 for(let j=0;j<7;j++){
   const a=rot+2.4+j*PI/3,d=j===6?.026:.15+rand()*.093,h=j===6?.86:.67+rand()*.12
   for(const tip of [false,true])out.add(8,tip?7:11,(u,v)=>{
     const t=tip?1:v
     const radius=tip?(j===6?.025:.023)*sin(PI*v):.008+.005*(1-v)
     const off=tip?(v-.5)*(j===6?.062:.143):0
     const x=d*t*t+radius*cos(PI*u),y=off+(tip?0:radius*sin(PI*u))
     const z=t*h+(tip?radius*sin(PI*u)+off*.28:0)
     const p:XYZ=[size*(x*cos(a)-y*sin(a)),size*(x*sin(a)+y*cos(a)),size*z]
     return [p,rgb(tip?j===6?'#9a923c':'#983c1b':'#e6d577'),p]
   })
 }
 return out.geometry()
}

export function blossom(size:number,rand:Random){
 const out=new Sheets()
 const turn=rand()*tau
 for(let j=0;j<5;j++){
   const a=j*tau/5+turn,l=.81+rand()*.21
   out.add(10,8,(u,v)=>{
     const r=l*v*(1-.36*u*u-.097*Math.exp(-u*u*42)*v)
     const z=.35*v+.19*u*u*v+.046*sin(5*u+a)*v
     const color=rgb('#892441').lerp(rgb('#ee8495'),v).lerp(rgb('#ffded8'),v**3)
     return [polar(a+u*.74,size*r,size*z),color,polar(a+u*.74,size*r*.41,size*(z+.54*r))]
   })
 }
 for(let j=0;j<14;j++){
   const a=tau*j/14,z=.36+rand()*.123
   out.add(4,5,(u,v)=>{
     const d=.052+.205*v*v,rad=v>.62?.036:.012
     const p:XYZ=[size*(d*cos(a)+rad*cos(PI*u)),size*(d*sin(a)+rad*sin(PI*u)),size*v*z]
     return [p,rgb(v>.62?'#ed9e2f':'#ffde94'),p]
   })
 }
 out.add(12,6,(u,v)=>{
   const p=polar(u*PI,.134*size*sin(v*PI),size*(.21-.15*cos(v*PI)))
   return [p,rgb('#fec860'),p]
 })
 return out.geometry()
}

export function tissue(mode:'rose'|'lily'|'leaf'|'silk'|'pink'){
 const m=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:mode==='silk'?.52:.97,metalness:0})
 m.customProgramCacheKey=()=>mode
 m.onBeforeCompile=program=>{
   program.vertexShader='varying vec2 fiber;\n'+program.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n fiber=uv;')
   program.fragmentShader='varying vec2 fiber;\n'+program.fragmentShader.replace('#include <opaque_fragment>',`
     float facing=clamp(abs(dot(normal,normalize(vViewPosition))),0.,1.);
     float rim=pow(1.-facing,2.3);
     float u=fiber.x*2.-1.,v=fiber.y;
     vec2 cell=floor(fiber*vec2(323.,183.));
     float fleck=fract(sin(dot(cell,vec2(12.1,61.3)))*4532.81);
     ${mode==='leaf'?`
       float rib=1.-smoothstep(.0,.048,abs(u));
       float branch=pow(abs(cos((v-.23*abs(u)+.08*u*u)*30.)),33.);
       outgoingLight*=.96+.09*fleck+.44*rib+.17*branch;
       outgoingLight+=diffuseColor.rgb*vec3(.72,1.,.45)*(.11+.24*rim);
     `:mode==='silk'?`
       outgoingLight*=.93+fleck*.14;
       outgoingLight+=vec3(.22,.109,.063)*rim;
     `:`
       float line=u*(1.13-.19*v)+.022*sin(7.*v+u*18.);
       float vein=pow(abs(sin(line*47.+sin(line*15.))),17.);
       float diffuse=clamp(dot(normal,normalize(vec3(.72,.45,.4))),0.,1.);
       outgoingLight*=.925+.076*fleck+.069*vein;
       outgoingLight+=diffuseColor.rgb*(.055+.158*diffuse+.22*rim)*(.27+.73*v);
       ${mode==='rose'?`
          outgoingLight+=vec3(.035,.011,.012)*rim*(.25+.75*v);
          outgoingLight*=.93+.08*sin(3.14*v);
       `:mode==='lily'?`
          float speck=fract(sin(dot(floor(fiber*vec2(31.,66.)),vec2(78.13,34.4)))*7653.9);
          if(speck>.965 && abs(u)<.71 && v>.21 && v<.49 && diffuseColor.g>.48)
            outgoingLight*=vec3(.86,.53,.34);
       `:''}
     `}
     #include <opaque_fragment>`)
 }
 return m
}
