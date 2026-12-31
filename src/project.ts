import {Matrix4,Vector3} from 'three'

// Orthographic camera in model units. Retain subpixel positions for foil and veins.
export function projection(yaw:number,pitch:number){
  const view=new Matrix4().makeRotationX(pitch)
  view.multiply(new Matrix4().makeRotationY(-yaw))
  // Camera looks toward the spine from above the front page.
  const point=new Vector3()
  return (x:number,y:number,z:number):[number,number]=>{
    point.set(x,y,z).applyMatrix4(view)
    return [point.x,-point.y]
  }
}
