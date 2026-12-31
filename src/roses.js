import {pi,tau,sin,cos,path,oval} from './art.js'

// Broad, low garden roses framing a taller diagonal spray of half-open buds.
export const crimson=[
 [-236,205,-81,43,1,3],[-154,273,-63,58,0,3],[-63,325,-64,66,2,3],[94,318,-76,48,0,3],
 [193,292,-76,34,1,3],[246,232,-41,46,2,3],[151,225,-22,77,0,3],[-266,137,1,51,0,3],
 [-151,175,0,81,2,3],[30,242,5,89,1,3],[250,135,32,49,1,3],[175,122,51,55,2,3],
 [-210,96,78,42,1,3],[-58,145,64,85,0,3],[68,136,83,79,2,3],[-123,78,105,38,1,3],
 [17,75,110,42,0,3],[-211,319,-61,23,0,3],[151,362,-52,25,2,3],[287,180,10,24,0,3]
]
export const velvet=[
 [['#350518','#a5072b','#f64b50'],['#520313','#c00a2d','#ff6661'],['#310118','#8d0928','#ef364d']],
 [['#27061a','#770c31','#d3325d'],['#44041d','#9a1137','#ec566e'],['#270317','#680326','#ce3053']],
 [['#520610','#c41320','#ff7951'],['#490512','#ae081b','#f44839'],['#590511','#d42027','#ff855e']]
]

// Each overlapping petal winds from the dark throat to a rolled, light-catching lip.
export function rose(c,pos,size,seed,open,pulse,colors,bud){
 const [dark,red,rim]=colors
 const cup=bud?.55:.31
 const n=bud?24:34
 for(let i=0;i<n;i++){
   const u=i/n,r=size*(1-u*.91)*(1+.095*sin(i*7+seed)),a=seed+i*2.398+sin(seed+i)*.19+pulse*.24
   const sweep=1.02+u*.59+.22*sin(i*4+seed)
   const height=size*(cup*(.55+u)+.085*cos(a*4)+.25*(1-open))
   const point=(angle,d,h)=>{
     const b=a+sweep*angle
     return pos(cos(b)*d*r,sin(b)*d*r,height+h*r)
   }
   const left=point(-.89,.48,-.1),right=point(.92,.69,.03)
   const peak=point(-.09,1.04,.12),bottom=point(.25,.08,-.26)
   const fill=c.createLinearGradient(...bottom,...peak)
   fill.addColorStop(0,dark)
   fill.addColorStop(.33,dark)
   fill.addColorStop(.77,red)
   fill.addColorStop(1,sin(a)>.1?rim:red)
   c.beginPath();c.moveTo(...left)
   c.bezierCurveTo(...point(-.68,1.25,.14),...point(-.39,1.08,.24),...peak)
   c.bezierCurveTo(...point(.39,1.17,.15),...point(.62,1.21,.11),...right)
   c.bezierCurveTo(...point(.59,.24,-.16),...bottom,...left)
   c.fillStyle=fill;c.fill()
   const shade=c.createLinearGradient(...left,...right)
   shade.addColorStop(0,dark+'9c')
   shade.addColorStop(.44,dark+'00')
   shade.addColorStop(1,dark+'b0')
   c.fillStyle=shade;c.fill()
   c.strokeStyle=dark+'7a';c.lineWidth=.7;c.stroke()
   c.beginPath();c.moveTo(...left)
   c.bezierCurveTo(...point(-.68,1.25,.14),...point(-.39,1.08,.24),...peak)
   c.bezierCurveTo(...point(.39,1.17,.15),...point(.62,1.21,.11),...right)
   c.bezierCurveTo(...point(.56,1.09,.15),...point(.17,.96,.17),...peak)
   c.bezierCurveTo(...point(-.32,1.03,.17),...point(-.64,1.06,.14),...left)
   c.fillStyle=rim+'72';c.fill()
   c.strokeStyle=rim+'b0';c.lineWidth=.55;c.stroke()
 }
}
