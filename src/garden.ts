import * as T from 'three'
import {Kit,mesh,texture,material,type XYZ} from './model'
import {wings} from './bloom.js'
import {botanical,romance as crimson,redTones,roseTones} from './arrangement'
import {Sheets,tissue,blossom,lily,rose} from './petals'
import {rng,ease} from './art.js'
import {sample} from './card.js'
const {sin,cos,PI,pow}=Math,tau=2*PI
const V=T.Vector3
export function garden(root:T.Group,card:typeof sample){
 const romance=card.design===4
 // Warm light through the thin edges, without a per-fragment glass layer.
 const bounce=new T.DirectionalLight(0xffd1bd,romance?.74:.47)
 bounce.position.set(-210,170,-470)
 root.add(bounce)
 const samples=romance?crimson:botanical,colors=(romance?redTones:roseTones)[card.palette]
 const rand=rng(romance?477:906)
 const foliage=new Sheets(),stems=new Sheets(),kit=new Kit()
 const petal=tissue('rose'),ivory=tissue('lily'),pink=tissue('pink'),green=romance?0x193d2b:0x335441
 const stem=(end:T.Vector3,bend:number,r:number)=>{
   const base=new V(end.x*.15,2,end.z*.55)
   const middle=new V(end.x*.43+bend,end.y*.55,end.z*.91)
   const line=new T.QuadraticBezierCurve3(base,middle,end)
   const up=new V(0,0,1)
   stems.add(6,9,(u,v)=>{
     const axis=line.getTangent(v),side=axis.clone().cross(up).normalize()
     const front=side.clone().cross(axis)
     const p=line.getPoint(v).addScaledVector(side,cos(PI*u)*r).addScaledVector(front,sin(PI*u)*r)
     return [p.toArray(),new T.Color(green)]
   })
   return line
 }
 function leaf(base:T.Vector3,angle:number,len:number,w:number,roll:number){
   const blade=new V(cos(angle),sin(angle),sin(angle*6+roll)*.56).normalize()
   const side=new V(-sin(angle),cos(angle),0).applyAxisAngle(blade,roll)
   const normal=blade.clone().cross(side)
   const col=new T.Color(green).lerp(new T.Color(romance?0x517749:0x92ac77),rand()*.62)
   const bend=rand()*.43-.1
   foliage.add(6,12,(u,v)=>{
     const radius=w*pow(sin(PI*v),.84)*(1+.027*sin(v*58))
     const p=base.clone().addScaledVector(blade,v*len)
       .addScaledVector(side,u*radius+v*v*len*.12)
       .addScaledVector(normal,len*(.13*sin(PI*v)-v*v*bend)+radius*.27*Math.abs(u))
     const light=col.clone().multiplyScalar(.49+.59*v+(u<0?.18:0))
     if(Math.abs(u)<.01)light.lerp(new T.Color(0xb4d478),.23)
     return [p.toArray(),light]
   })
 }
 const flowers=samples.map(([x,y,z,r,kind,dx,dy,maturity],i)=>{
   const base=new V(x,y,z)
   const normal=new V(dx,dy,1).normalize()
   const line=stem(base,sin(i)*31,r>55?2.6:1.43)
   const bud=maturity<.4
   const geo=kind===3?lily(r,rand):kind===4?blossom(r,rand):rose(r,colors[kind],rand,bud)
   const head=mesh(root,geo,kind===3?ivory:kind===4?pink:petal,...base.toArray())
   head.quaternion.setFromUnitVectors(new V(0,0,1),normal)
   head.rotateZ(rand()*tau)
   if(kind<3)for(let j=0;j<5;j++){
     const a=tau*j/5+i
     foliage.add(4,7,(u,v)=>{
       const reach=r*(.025+(bud?.21:.39)*v+.065*sin(v*PI))
       const p=new V(reach*cos(a)-r*.073*u*sin(a)*sin(v*PI),reach*sin(a)+r*.073*u*cos(a)*sin(v*PI),
         r*(-.085+v*(bud?.64:.08)+.032*u*u)).applyQuaternion(head.quaternion).add(base)
       return [p.toArray(),new T.Color(green).multiplyScalar(.67+v)]
     })
   }
   for(let j=0;j<3;j++){
     const angle=Math.atan2(y-85,x)+(j%2?.83:-.87)
     leaf(line.getPoint(.41+.134*j),angle,33+rand()*31,10+rand()*11,rand()-.42)
   }
   return {head,r,maturity,hit:-10,delay:rand()*.8,normal}
 })
 // Arching stems of paired leaflets and small branched sprays of baby's breath.
 const branches=romance?24:32
 for(let j=0;j<branches;j++){
   const a=j*2.4,x=(274+rand()*52)*cos(a),y=161+sin(a)*(sin(a)>0?151:88)
   const end=new V(x,y,-155+rand()*81),line=stem(end,rand()*76-38,1.32)
   const angle=Math.atan2(y-94,x)
   if(!romance&&j%3===0){
     for(let m=0;m<12;m++){
       const b=angle+rand()*3-1.5,len=14+rand()*40
       const q=line.getPoint(.77+.21*rand()),tip=q.clone().add(new V(cos(b)*len,sin(b)*len,rand()*42))
       kit.beam(q.toArray(),tip.toArray(),.81,0x7c8859,'')
       const s=1.4+rand()*2.9
       for(let n=0;n<5;n++){
         const l=tau*n/5
         kit.part('ball',tip.x+s*.62*cos(l),tip.y+s*.62*sin(l),tip.z+sin(n),s*1.19,s*1.41,s*.91,0xfff3df)
       }
     }
   }else{
     for(let i=0;i<5;i++){
       const q=line.getPoint(.46+.132*i)
       for(const s of [-1,1]){
         const len=(romance?39:33)+rand()*30
         leaf(q,angle+s*(.46+rand()*.61),len,(.14+rand()*.18)*len,rand()*2.4-1.2)
       }
     }
   }
 }
 for(let j=0;j<14;j++){
   const s=j%2?1:-1
   leaf(new V(s*(49+rand()*148),28+rand()*25,21+rand()*25),s>0?-.28:3.41,65+rand()*47,12+rand()*11,-.7+rand()*1.4)
 }

 const leaves=mesh(root,foliage.geometry(),tissue('leaf'))
 mesh(root,stems.geometry(),material(0xffffff)).material.vertexColors=true
 kit.build(root)
 // Pleats converge where the satin is gathered through the knot.
 const bow=new Sheets()
 const satin=(u:number,v:number)=>new T.Color(Math.abs(u)>.96?0xffd18d:romance?0x651433:0xd8887a).multiplyScalar(.81+.18*cos(u*7+v*3))
 for(const s of [-1,1]){
   bow.add(16,34,(u,v)=>{
     const w=9+16*sin(v*PI),fold=cos(u*8+v*4)
     return [[s*(9+(95+u*6)*sin(PI*v)),29+u*w+sin(v*tau)*14+v*5+s*6*sin(PI*v),96+cos(v*PI)*19+fold*5],satin(u,v)]
   })
   bow.add(16,18,(u,v)=>[[s*(10+v*102+u*v*9),22-15*v+6*sin(6*v)+u*8,95+v*48+u*13+cos(8*u+v*4)*5],satin(u,v)])
 }
 bow.add(28,16,(u,v)=>[[(18-4*sin(PI*v))*sin(PI*u),13+30*v+sin(u*7)*2,110+(12+cos(12*v)*2)*cos(PI*u)],new T.Color(0xebaa58)])
 mesh(root,bow.geometry(),tissue('silk'))

 const insects=new T.Group()
 root.add(insects)
 const wingMaterials=Array.from({length:5},(_,j)=>new T.MeshStandardMaterial({map:texture(wings(j)),side:T.DoubleSide,alphaTest:.42,roughness:.54}))
 const wing=new T.PlaneGeometry(96,110,9,9)
 wing.translate(48,0,0)
 const pos=wing.attributes.position
 for(let j=0;j<pos.count;j++)pos.setZ(j,11*sin(pos.getX(j)*.043)+pos.getY(j)*.08)
 wing.computeVertexNormals()
 const bodyGeo=new T.SphereGeometry(1,9,7),bodyMat=material(0x271427)
 const antenna=new T.CylinderGeometry(.85,.65,26,5)
 const bugs=Array.from({length:10},(_,i)=>{
   const body=new T.Group()
   insects.add(body)
   mesh(body,bodyGeo,bodyMat).scale.set(4.4,23,4.5)
   const pair=[-1,1].map(s=>{
     mesh(body,antenna,bodyMat,s*6,29,0).rotation.z=-s*.51
     const o=mesh(body,wing,wingMaterials[i%5])
     o.scale.x=s
     o.castShadow=false
     return o
   })
   body.traverse(o=>{o.castShadow=false;o.receiveShadow=false})
   return {body,pair,anchor:flowers[[4,2,0,11,1,8,9,5,6,7][i]],since:i*.66,period:11+rand()*7,size:.27+rand()*.22,beat:17+rand()*10,away:false}
 })
 const drift=new T.InstancedMesh(new T.SphereGeometry(1,7,4),material(colors[0][1]),13)
 const tmp=new T.Object3D()
 drift.frustumCulled=false
 root.add(drift)
 let flight=0,changing=false
 return {
   get changing(){return changing},
   frame(camera:T.Camera){
     // Project just the ten thoraxes into a safe flight volume. Move along the camera plane
     // so wing tips stay in view without changing depth, perspective or occlusion.
     if(!insects.visible||(camera as T.PerspectiveCamera).zoom>1.7)return
     for(const {body} of bugs){
       if(!body.visible)continue
       const projected=tmp.position.copy(body.position).project(camera)
       const radius=body.scale.x*105*camera.projectionMatrix.elements[5]/Math.max(1,body.position.distanceTo(camera.position))
       const mx=Math.min(.85,.95-radius*camera.projectionMatrix.elements[0]/camera.projectionMatrix.elements[5])
       const my=Math.min(.79,.94-radius)
       if(Math.abs(projected.x)>mx)projected.x=Math.sign(projected.x)*(mx+.042*Math.tanh((Math.abs(projected.x)-mx)*7))
       if(projected.y>my)projected.y=my+.04*Math.tanh((projected.y-my)*8)
       body.position.copy(projected.unproject(camera))
     }
   },
   update(time:number,t:number,rise:number,still:boolean){
     flight=t
     changing=false
     leaves.rotation.z=still?0:.008*sin(time*1.08)
     for(const f of flowers){
       const opening=still?1:ease((t+1.57-f.delay)/1.75)
       const pulse=still&&f.hit>=0?1:sin(PI*ease((time-f.hit)/1.7))
       const size=.81+.19*opening+.16*pulse
       f.head.scale.setScalar(size)
       f.head.morphTargetInfluences[0]=Math.max(0,1-opening*f.maturity-.46*pulse)
       if(opening<1||pulse>.001)changing=true
     }
     insects.visible=drift.visible=t>=0
     if(t<0)return
     for(const [i,bug] of bugs.entries()){
       const {body,anchor,period,pair}=bug
       const age=t-bug.since,s=i%2?1:-1
       body.visible=still||age>=0
       if(!body.visible)continue
       const phase=still?(bug.away?.39:i<6?.19+i*.063:.86):(age%period)/period
       const u=ease(phase/.18)*(1-ease((phase-.62)/.2))
       const angle=t*(.61+.035*i)+i*2.38
       const near=!still&&(i===1||i===6)?Math.exp(-(((phase-.43)*14)**2)):0
       const from=tmp.position.copy(anchor.head.position).addScaledVector(anchor.normal,anchor.r*(.86-.14*anchor.maturity)+4)
       const emerge=still?1:ease(age/.86)
       const x=s*(229+146*sin(angle))+32*sin(2*angle)
       const y=264+95*cos(angle*1.43)+37*sin(i*8+t*.83)
       body.position.set(x,y,124+174*cos(angle)+near*298).lerp(from,1-u)
       body.position.z-=96*(1-emerge)
       body.position.y+=sin(phase*tau)*49*u
       body.scale.setScalar(bug.size*(.74+.36*u+near*.34))
       body.rotation.set(-.5+.21*u+.39*cos(angle)*u,.71*sin(angle*.87)*u,.69*sin(angle*1.2)*u+.22*s)
       const beat=t*bug.beat+i*9+sin(angle*3)
       pair[0].rotation.y=1.01-.36*u+(.09+.58*u)*sin(beat)
       pair[1].rotation.y=-pair[0].rotation.y
     }
     for(let i=0;i<drift.count;i++){
       const u=(i*.38+t*.068)%1
       tmp.position.set(347*sin(i*32)+43*sin(t+i),424-u*421,180*sin(i*2+t*.42))
       tmp.rotation.set(t+i,t*.91+i,i)
       tmp.scale.set(6,11,1).multiplyScalar(sin(u*PI))
       tmp.updateMatrix();drift.setMatrixAt(i,tmp.matrix)
     }
     drift.instanceMatrix.needsUpdate=true
   },
   tap(ray:T.Raycaster,time:number){
     const insect=ray.intersectObject(insects,true)[0]
     const hit=ray.intersectObjects(flowers.map(f=>f.head),false)[0]
     if(insect&&(!hit||hit.distance>insect.distance)){
       const bug=bugs.find(b=>b.body===insect.object.parent)
       if(bug){bug.since=flight-.49;bug.away=true;return true}
     }
     if(!hit)return false
     flowers.find(f=>f.head===hit.object).hit=time
     return true
   }
 }
}
