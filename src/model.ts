import * as T from 'three'

export type XYZ=[number,number,number]
type Paint=T.ColorRepresentation
const up=new T.Vector3(0,1,0)
export const vec=(a:XYZ)=>new T.Vector3(...a)
export const material=(color:Paint,metalness=.05,roughness=.72)=>new T.MeshStandardMaterial({color,metalness,roughness})
export function texture(canvas:HTMLCanvasElement){
 const map=new T.CanvasTexture(canvas)
 map.colorSpace=T.SRGBColorSpace
 map.anisotropy=4
 return map
}
export function mesh(parent:T.Object3D,geo:T.BufferGeometry,mat:T.Material,x=0,y=0,z=0){
 const object=new T.Mesh(geo,mat)
 object.position.set(x,y,z)
 object.castShadow=object.receiveShadow=true
 parent.add(object)
 return object
}

// Accumulate architectural parts by reusable geometry and finish, then upload once.
export class Kit{
 private bins=new Map<string,{mat:T.Material,geo:T.BufferGeometry,items:[T.Matrix4,T.Color][]}>()
 private tmp=new T.Object3D()
 readonly lamps=new T.MeshBasicMaterial({color:0xffffff})
 private brass=material(0xffffff,.48,.34)
 private stock=material(0xffffff)
 private glass=new T.MeshStandardMaterial({color:0xffffff,roughness:.25,metalness:.24})
 private item(kind:string,color:Paint,finish:string){
   let bin=this.bins.get(kind+finish)
   if(!bin){
     const mat=finish==='light'?this.lamps:finish==='metal'?this.brass:finish==='glass'?this.glass:this.stock
     const geo=kind==='ball'?new T.SphereGeometry(.5,10,7):kind==='rod'?new T.CylinderGeometry(.5,.5,1,8):kind==='box'?new T.BoxGeometry():kind==='cone'?new T.ConeGeometry(.5,1,16):new T.CylinderGeometry(.5,.5,1,24)
     if(mat!==this.lamps){
       // Bake a cool grounding gradient into each reusable piece.
       const p=geo.attributes.position,tones=[]
       for(let i=0;i<p.count;i++){
         const lift=.5+p.getY(i)
         tones.push(.61+.45*lift,.66+.38*lift,.76+.27*lift)
       }
       geo.setAttribute('color',new T.Float32BufferAttribute(tones,3))
       mat.vertexColors=true
     }
     bin={mat,geo,items:[]}
     this.bins.set(kind+finish,bin)
   }
   this.tmp.updateMatrix()
   bin.items.push([this.tmp.matrix.clone(),new T.Color(color)])
 }
 part(kind:string,x:number,y:number,z:number,w:number,h:number,d:number,color:Paint,finish='',yaw=0){
   this.tmp.position.set(x,y,z)
   this.tmp.rotation.set(0,yaw,0)
   this.tmp.scale.set(w,h,d)
   this.item(kind,color,finish)
 }
 box(x:number,y:number,z:number,w:number,h:number,d:number,color:Paint,finish='',yaw=0){
   this.part('box',x,y,z,w,h,d,color,finish,yaw)
 }
 beam(a:XYZ,b:XYZ,width:number,color:Paint,finish='metal',square=false){
   const dir=vec(b).sub(vec(a))
   this.tmp.position.copy(vec(a)).addScaledVector(dir,.5)
   this.tmp.scale.set(width,dir.length(),width)
   this.tmp.quaternion.setFromUnitVectors(up,dir.normalize())
   this.item(square?'box':'rod',color,finish)
 }
 build(parent:T.Object3D){
   for(const {geo,mat,items} of this.bins.values()){
     const batch=new T.InstancedMesh(geo,mat,items.length)
     items.forEach(([matrix,color],i)=>{batch.setMatrixAt(i,matrix);batch.setColorAt(i,color)})
     batch.castShadow=batch.receiveShadow=mat!==this.lamps
     parent.add(batch)
   }
   this.bins.clear()
 }
}
export function release(root:T.Object3D){
 const resources=new Set<{dispose():void}>()
 root.traverse((o:any)=>{
   if(o.isInstancedMesh)resources.add(o)
   if(o.geometry)resources.add(o.geometry)
   if(o.shadow)resources.add(o.shadow)
   if(o.material)for(const m of [o.material].flat()){
     resources.add(m)
     for(const map of Object.values(m))if(map instanceof T.Texture)resources.add(map)
   }
 })
 resources.forEach(res=>res.dispose())
}
