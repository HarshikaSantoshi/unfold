export const pi=Math.PI, tau=pi*2, {sin,cos}=Math
export function rng(seed){
  return ()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
}
export function surface(w,h,scale=1){
  const canvas=document.createElement('canvas')
  canvas.width=w*scale
  canvas.height=h*scale
  const c=canvas.getContext('2d')
  c.scale(scale,scale)
  return c
}
export function path(c,pts,fill,stroke,width=1){
  c.beginPath()
  for(const p of pts)c.lineTo(...p)
  if(fill){c.closePath();c.fillStyle=fill;c.fill()}
  if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke()}
}
export function oval(c,x,y,w,h,color){
  c.fillStyle=color
  c.beginPath()
  c.ellipse(x,y,w,h,0,0,tau)
  c.fill()
}
export function glow(c,x,y,r,col){
  const g=c.createRadialGradient(x,y,0,x,y,r)
  g.addColorStop(0,col);g.addColorStop(1,col.slice(0,7)+'00')
  c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r)
}
export function star(c,x,y,r,color){
  path(c,Array.from({length:8},(_,i)=>[x+cos(i*pi/4)*r*(i%2?.2:.78),y+sin(i*pi/4)*r*(i%2?.2:1.2)]),color)
}
export function gradient(c,x,y,...colors){
  const g=c.createLinearGradient(0,0,x,y)
  colors.forEach((col,i)=>g.addColorStop(i/(colors.length-1),col))
  return g
}
export function ease(t){
  t=Math.max(0,Math.min(1,t))
  return t*t*(3-2*t)
}
export function grain(c,w,h,n=40000){
  const rand=rng(523)
  for(let i=0;i<n;i++){
    c.fillStyle=i%2?'#ffffff0e':'#00000012'
    c.fillRect(rand()*w,rand()*h,1.1,.8)
  }
}
