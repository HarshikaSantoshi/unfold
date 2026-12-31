import * as T from 'three'
import {rng} from './art.js'
const count=12,colors=[0xffbf59,0xff4b70,0x55aeff,0xb578ff,0x4effcc,0xff83cc]

// Each point is one sample on a ballistic trail. Only shell uniforms change per frame.
export function salute(scene:T.Scene,ring:()=>void){
 const rand=rng(904),params=[],tails=[],positions=[]
 const shells=Array.from({length:count},()=>new T.Vector4(0,0,0,-100))
 const tones=Array.from({length:count},()=>new T.Vector4())
 const twists=Array.from({length:count},()=>new T.Vector4())
 const fired=new Uint8Array(count)
 for(let i=0;i<count;i++)for(let j=-1;j<140;j++){
   const a=j*2.39996,y=1-2*(j+.5)/140,r=Math.sqrt(Math.max(0,1-y*y)),speed=(j%6?.89:.54)+.17*rand()
   const life=.75+rand()*.49
   for(let k=0;k<32;k++){
     positions.push(Math.sin(a)*r*speed,y*speed,Math.cos(a)*r*speed)
     params.push(i,k/32,life,j)
     tails.push(rand())
   }
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(positions,3))
 geo.setAttribute('info',new T.Float32BufferAttribute(params,4))
 geo.setAttribute('randomSeed',new T.Float32BufferAttribute(tails,1))
 const mat=new T.ShaderMaterial({
   blending:T.AdditiveBlending,transparent:true,depthWrite:false,
   uniforms:{shell:{value:shells},tone:{value:tones},motion:{value:twists},now:{value:0},pixels:{value:1}},
   vertexShader:`
    uniform vec4 shell[12],tone[12],motion[12];
    uniform float now,pixels;
    attribute vec4 info;
    attribute float randomSeed;
    varying vec3 tint;
    varying float light;
    void main(){
     int i=int(info.x);
     vec4 destination=shell[i],m=motion[i];
     float age=now-destination.w, trail=info.y;
     bool willow=m.x==1., rocket=info.w<0.;
     gl_Position=vec4(2.,2.,2.,1.);
     gl_PointSize=1.;
     if(age<-.95||age>4.3||rocket!=(age<0.))return;
     vec3 p=destination.xyz;
     float size=1.;
     tint=tone[i].rgb;
     if(rocket){
       float f=1.+age/.95-trail*.32;
       if(f<0.)return;
       p.x+=m.y*(1.-f)+sin(f*3.14159)*m.z;
       p.y*=1.-pow(1.-f,1.65);
       p.z+=80.*(1.-f);
       light=1.-trail;size=trail==0.?14.:5.;
       tint=vec3(1.,.73,.29);
     }else{
       float duration=info.z*(willow?3.52:2.1);
       float u=age-trail*(willow?1.28:m.x==3.?.23:.53)*(.77+info.z*.24)-.07*(info.z-.75);
       if(u<0.||age>duration)return;
       vec3 direction=position;
       if(m.x==4.&&mod(info.w,4.)!=0.){
         float a=info.w*2.4;
         direction=vec3(sin(a),cos(a)*.88,sin(a)*.36+position.z*.19)*(.73+.24*info.z);
       }
       p+=direction*tone[i].w*(1.-exp(-u*(willow?1.52:2.35)));
       p.y-=(willow?27.:16.)*u*u;
       p.x+=m.z*u*u*.14;
       if(p.y<0.)return;
       if(mod(info.w,5.)==0.)tint=vec3(1.,.81,.47);
       light=(1.-smoothstep(.29,1.,age/duration))*pow(1.-trail,1.45);
       light*=trail==0.?1.45:.89;
       light*=.79+.21*sin(info.w*7.+age*12.+randomSeed);
       if(m.x==2.&&randomSeed<.42&&trail>0.)light*=.08;
       size=trail==0.?15.+randomSeed*6.:7.5-trail*2.6;
     }
     gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
     vec4 center=projectionMatrix*modelViewMatrix*vec4(destination.xyz,1.);
     float radius=tone[i].w*projectionMatrix[1][1]/center.w;
     float overflow=max(0.,center.y/center.w+.86*radius-.97);
     gl_Position.y-=overflow*gl_Position.w*(rocket?smoothstep(-.95,0.,age):1.);
     gl_PointSize=max(1.25,size*pixels*1300./gl_Position.w);
    }`,
   fragmentShader:`
    varying vec3 tint;
    varying float light;
    void main(){
      float r=length(gl_PointCoord-.5)*2.;
      float glow=exp(-r*r*3.6)*.23+exp(-r*r*14.)*.48+exp(-r*r*64.)*1.8;
      gl_FragColor=vec4(tint,light*glow);
      #include <colorspace_fragment>
    }`
 })
 const points=new T.Points(geo,mat)
 points.frustumCulled=false
 points.renderOrder=5
 scene.add(points)
 let index=0,next=-.59,finale=15,side=1
 function launch(x:number,y:number,t:number,size=150,kind=Math.floor(rand()*5),color=Math.floor(rand()*colors.length)){
   const i=index++%count,col=new T.Color(colors[kind===1?0:color])
   shells[i].set(x,y,-180-rand()*240,t)
   tones[i].set(col.r,col.g,col.b,size)
   twists[i].set(kind,(rand()-.5)*170,(rand()-.5)*50,0)
   fired[i]=0
 }
 launch(-222,246,-.93,164,1,0)
 launch(181,296,-.71,161,0,1)
 launch(293,208,-.55,91,2,0)
 launch(-54,350,-.46,76,0,0)
 function animate(time:number,scale:number,still:boolean){
   // Shells occupy contiguous, fixed-size blocks. Unused slots cannot contribute.
   points.visible=time>=-1.9
   if(!points.visible)return
   mat.uniforms.now.value=time
   mat.uniforms.pixels.value=scale
   if(!still&&time>finale){
     for(const s of [-1,1]){
       launch(s*299,189,time+1,116,2,2)
       launch(s*213,254,time+1.36,151,0,1)
       launch(s*125,286,time+1.76,167,1,0)
     }
     launch(0,307,time+2.14,190,4,3)
     launch(0,316,time+2.4,185,0,0)
     next=time+3.3;finale=time+22+rand()*7
   }else if(!still&&time>next){
     launch((side*=-1)*(80+rand()*216),212+rand()*107,time+.95,117+rand()*73)
     next=time+.54+rand()*.33
   }
   geo.setDrawRange(0,Math.min(index,count)*141*32)
   for(let i=0;i<count;i++)if(!fired[i]&&time>=shells[i].w){
     fired[i]=1
     if(!still&&time-shells[i].w<.1)ring()
   }
 }
 return {launch,animate,shells,tones}
}

export function river(root:T.Scene,show:ReturnType<typeof salute>,resolution=768){
 const target=new T.WebGLRenderTarget(resolution,resolution/2,{generateMipmaps:false})
 const reflected=new T.PerspectiveCamera()
 const reflection=new T.Matrix4()
 const mat=new T.ShaderMaterial({
   uniforms:{mirror:{value:target.texture},reflection:{value:reflection},clock:{value:0},shell:{value:show.shells},tone:{value:show.tones}},
   vertexShader:`
     uniform mat4 reflection;
     varying vec4 mirrorCoord;
     varying vec3 world;
     void main(){
       vec4 p=modelMatrix*vec4(position,1.);
       world=p.xyz;
       mirrorCoord=reflection*p;
       gl_Position=projectionMatrix*viewMatrix*p;
     }`,
   fragmentShader:`
     uniform sampler2D mirror;
     uniform float clock;
     uniform vec4 shell[12],tone[12];
     varying vec4 mirrorCoord;
     varying vec3 world;
     void main(){
       vec2 uv=mirrorCoord.xy/mirrorCoord.w*.5+.5;
       float noise=fract(sin(dot(floor(vec2(world.x*.07,world.z*.73)),vec2(13.22,42.62)))*4782.);
       float wave=sin(world.z*1.5+clock*1.3+world.x*.06)*.32+noise*.61-.32;
       wave+=.22*cos(world.z*.56+world.x*.19-clock*1.12);
       uv+=vec2(.003*wave,.018*wave);
       vec3 reflected=texture2D(mirror,uv).rgb*.52+
         texture2D(mirror,uv+vec2(.002,.007)).rgb*.24+
         texture2D(mirror,uv-vec2(.002,.007)).rgb*.24;
       float edge=smoothstep(56.,75.,world.z)*(1.-smoothstep(112.,128.,world.z));
       vec3 col=reflected*(.64-.2*wave)+vec3(.004,.014,.042);
       col+=.017*vec3(1.,1.7,2.4)*pow(abs(wave),3.);
       col+=.076*vec3(1.,.54,.17)*pow(.5+.5*cos((world.x+346.)*.1745+wave*1.4),7.)*edge;
       for(int i=0;i<12;i++){
         float age=clock-shell[i].w;
         float dx=(world.x-shell[i].x*.88+wave*23.)*.023;
         if(age>0.&&age<2.)col+=tone[i].rgb*exp(-dx*dx-age*1.75)*pow(noise,4.)*.62;
       }
       gl_FragColor=vec4(col,1.);
       #include <colorspace_fragment>
     }`
 })
 const water=new T.Mesh(new T.PlaneGeometry(714,72),mat)
 water.rotation.x=-Math.PI/2
 water.position.set(0,1.3,91)
 root.add(water)
 return {
   surface:water,
   update(renderer:T.WebGLRenderer,scene:T.Scene,camera:T.PerspectiveCamera,focus:T.Vector3,clock:number,dirty:boolean){
     mat.uniforms.clock.value=clock
     if(!dirty)return
     reflected.copy(camera)
     reflected.position.y=2.6-camera.position.y
     reflected.lookAt(focus.x,2.6-focus.y,focus.z)
     reflected.updateMatrixWorld()
     reflection.multiplyMatrices(reflected.projectionMatrix,reflected.matrixWorldInverse)
     water.visible=false
     renderer.setRenderTarget(target)
     renderer.render(scene,reflected)
     renderer.setRenderTarget(null)
     water.visible=true
   },
   dispose(){target.dispose()}
 }
}
