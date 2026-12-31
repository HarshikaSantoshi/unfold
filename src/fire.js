import {rng,pi,tau,cos,sin,glow,star,ease,path} from './art.js'
export function fireworks(){
  const rand=rng(214),shells=[]
  function launch(x,y,time,size,kind=Math.floor(rand()*4),color=0){
    const sparks=[],z=-120-rand()*100
    const n=kind===1?102:kind===4?92:138
    for(let i=0;i<n;i++){
      const a=tau*i*.61803399,b=1-2*(i+.5)/n,r=Math.sqrt(1-b*b)*(.82+.23*rand())
      if(kind===4){
        const theta=tau*i/n
        sparks.push([cos(theta),sin(theta)*.82,cos(theta)*.32,1,rand()])
        continue
      }
      const speed=i%5===0?.54:1
      sparks.push([cos(a)*r*speed,b*speed,sin(a)*r*speed,.74+rand()*.46,rand()])
    }
    shells.push({x,y,z,time,size,kind,color,sparks,bend:(rand()-.5)*172,drift:(rand()-.5)*27,flight:.64+rand()*.41})
    if(shells.length>12)shells.shift()
  }
  launch(-213,263,-.94,166,1)
  launch(178,320,-.73,157,0,1)
  launch(288,216,-.52,84,2)
  launch(-47,389,-.45,65,3)
  let next=.16,finale=15,side=1
  function draw(c,p,t,boom,still){
    if(!still&&t>finale){
      // A fan of paired salutes, followed by a crown of gold.
      for(const sign of [-1,1]){
        launch(sign*303,184,t+.95,109,2,2)
        launch(sign*220,274,t+1.35,152,0,1)
        launch(sign*126,319,t+1.81,164,1,0)
      }
      launch(0,332,t+2.25,191,4,3)
      launch(0,324,t+2.45,180,0,0)
      next=t+3.15
      finale=t+22+rand()*8
    }else if(t>next&&!still){
      side*=-1
      const style=Math.floor(rand()*5)
      launch(side*(72+rand()*233),235+rand()*107,t+1.05,108+rand()*75,style,style===1||rand()<.3?0:1+Math.floor(rand()*5))
      next=t+.52+rand()*.32
    }
    c.save()
    c.globalCompositeOperation='lighter'
    for(const shell of shells){
      const {x,y,z,time,size,kind,color,sparks}=shell,age=t-time
      const {flight,bend,drift}=shell
      if(age< -flight||age>(kind===1?4.3:2.4))continue
      const tone=['#ffc365','#ff7886','#7dbaff','#c695ff','#65efdf','#ff87ca'][color]
      const point=p(x,y,z)
      if(age<0){
        for(let j=0;j<28;j++){
          const u=1+age/flight-j*.012
          if(u<0)break
          const [a,b]=p(x-bend*(1-u)+sin(pi*u)*drift+rand()*2,y*(1-(1-u)**1.6),z+80*(1-u))
          c.globalAlpha=1-j/28
          star(c,a,b,j?1.5:4,'#ffe48a')
          if(!j)glow(c,a,b,16,'#ffaf46')
        }
        continue
      }
      if(!shell.fired){shell.fired=true;if(age<.15)boom()}
      c.globalAlpha=.125*Math.exp(-age)+.48*Math.exp(-age*6)
      glow(c,...point,size,tone)
      const willow=kind===1
      for(const [dx,dy,dz,life,f] of sparks){
        const duration=life*(willow?3.62:2.06)
        if(age>duration)continue
        const alpha=(1-ease((age/duration-.35)/.65))
        const pos=u=>{
          const d=size*(1-Math.exp(-u*(willow?1.65:2.3)))
          return p(x+dx*d+drift*u*u*.22,Math.max(-12,y+dy*d-(willow?28:17)*u*u),z+dz*d)
        }
        const head=pos(age)
        c.globalAlpha=alpha*(.55+.45*cos(f*300+t*10)**2)
        const col=willow&&f<.8?'#ffbc4c':f>.8?'#ffedbb':tone
        const length=(willow?1.12:kind===3?.23:.46)*(.95+f*.83)
        if(willow&&head[1]>22)continue
        let prev=head
        for(let i=1;i<=7;i++){
          const u=age-length*i/7
          if(age-length*(i-1)/7<0)break
          const tail=pos(Math.max(0,u))
          c.globalAlpha=alpha*(1-i/8)*(kind===2&&i%2?.08:.76)
          path(c,[prev,tail],null,col,(1-i/9)*(f+1.28))
          prev=tail
        }
        c.globalAlpha=alpha
        if(f>.55)glow(c,...head,5.1,col+'99')
        star(c,...head,1.1+f*1.65,'#ffefce')
      }
    }
    c.restore()
    return shells.filter(s=>t>s.time&&t<s.time+1.9)
  }
  return {launch,draw}
}
