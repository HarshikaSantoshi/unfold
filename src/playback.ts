// Only log media state. No URLs, card fields, arbitrary error messages or file data.
const seconds=(n:number)=>Number.isFinite(n)?n.toFixed(2):String(n)
const inWindow=(n:number)=>n>=21.25&&n<=23.5
const end=(ranges:TimeRanges)=>ranges.length?ranges.end(ranges.length-1):0

// Optional sample counts for fragmented MP4. Never infer frame rate from
// draw calls. Unknown layouts leave the count unavailable, not a failed check.
function videoSamples(){
 let id=0,count=0,valid=true
 function scan(view:DataView,from:number,to:number,track=0){
   for(let p=from;p+8<=to;){
     const n=view.getUint32(p),k=view.getUint32(p+4)
     if(n<8||n>to-p){valid=false;return}
     if(k===0x7472616b||k===0x74726166||k===0x6d646961){ // trak, traf, mdia
       scan(view,p+8,p+n,track)
     }else if(k===0x746b6864)track=view.getUint32(p+(view.getUint8(p+8)?28:20)) // tkhd
     else if(k===0x68646c72&&view.getUint32(p+16)===0x76696465)id=track // hdlr vide
     else if(k===0x74666864)track=view.getUint32(p+12) // tfhd
     else if(k===0x7472756e&&id&&track===id)count+=view.getUint32(p+12) // trun
     p+=n
   }
 }
 return {
   async read(data:Blob,header:number){
     if(!valid||data.size>131072){valid=false;return}
     try{scan(new DataView(await data.arrayBuffer()),header,data.size)}catch{valid=false}
   },
   count:()=>valid?count:0
 }
}

// Read only box headers and bounded metadata. Fragmented recordings can lack an initial movie
// duration. The presence of moof boxes alone never proves playability.
export async function inspectMovie(blob:Blob,trace:string[],signal:AbortSignal){
 if(blob.type!=='video/mp4')return
 const samples=videoSamples()
 let offset=0,fragments=0,media=0,movie=false
 for(let i=0;i<256&&offset<blob.size;i++){
   signal.throwIfAborted()
   const header=new DataView(await blob.slice(offset,offset+16).arrayBuffer())
   if(header.byteLength<8)throw Error('Truncated MP4 box header.')
   const size=header.getUint32(0),type=header.getUint32(4)
   if(size===1&&header.byteLength<16)throw Error('Truncated large MP4 header.')
   const length=size===1?Number(header.getBigUint64(8)):size||blob.size-offset
   if(length<(size===1?16:8)||offset+length>blob.size)throw Error('Invalid MP4 box length.')
   if(type===0x6d6f6f76||type===0x6d6f6f66)
     await samples.read(blob.slice(offset,offset+length),size===1?16:8)
   if(type===0x6d6f6f76)movie=true // moov
   if(type===0x6d6f6f66)fragments++ // moof
   if(type===0x6d646174)media+=length-(size===1?16:8) // mdat
   offset+=length
 }
 trace.push(`moov=${movie} moof=${fragments} mdat=${media}B`+(offset<blob.size?' (partial scan)':''))
 if(offset===blob.size&&(!movie||!media))throw Error('Missing MP4 metadata or media payload.')
 return offset===blob.size?samples.count():0
}

export function checkRecording(video:HTMLVideoElement,url:string,w:number,h:number,
 signal:AbortSignal,trace:string[],manual=false,bytes=0,frames=0){
 const start=performance.now()
 const limit=manual?45000:12000
 video.preload='auto';video.muted=!manual;video.playsInline=true
 return new Promise<void>((resolve,reject)=>{
   let phase=manual?'play':'opening',sought=false,finished=false,last=0,samples=0
   let waiting='metadata'
   const events=['loadedmetadata','durationchange','resize','loadeddata','canplay','seeking','seeked',
     'playing','waiting','stalled','suspend','timeupdate','ended','error']
   const elapsed=()=>Math.round(performance.now()-start)
   const state=()=>`duration=${seconds(video.duration)} time=${seconds(video.currentTime)} ${video.videoWidth}x${video.videoHeight} readyState=${video.readyState} networkState=${video.networkState} error=${video.error?.code??0} seekEnd=${seconds(end(video.seekable))} bufferEnd=${seconds(end(video.buffered))}`
   const timer=setTimeout(()=>done('timeout waiting for '+waiting),limit)
   const poll=setInterval(()=>inspect(),250)
   function abort(){done('canceled')}
   function done(reason?:string){
     if(finished)return
     finished=true
     clearTimeout(timer);clearInterval(poll)
     signal.removeEventListener('abort',abort)
     for(const name of events)video.removeEventListener(name,inspect)
     if(reason){
       trace.push(`${phase} ${elapsed()}ms ${state()}\nFAIL ${reason}`)
       reject(Error(reason))
     }else{
       const duration=inWindow(video.duration)?video.duration:manual?video.currentTime:end(video.seekable)
       trace.push(`decoded=${w}x${h} duration=${duration.toFixed(3)}s file=${(bytes*8/duration/1e6).toFixed(2)}Mbps (total) samples=${frames||'?'} fps=${frames?(frames/duration).toFixed(2):'?'}`)
       resolve()
     }
   }
   let logged=0
   function inspect(e?:Event){
     if(finished)return
     const t=video.currentTime,d=video.duration
     if(e&&e.type!=='timeupdate'&&logged++<22)
       trace.push(`${elapsed()}ms ${e.type} r${video.readyState} t${seconds(t)} d${seconds(d)}`)
     if(video.error)return done('media error '+video.error.code)
     if(!video.videoWidth||!video.videoHeight){waiting='nonzero video dimensions';return}
     if(video.videoWidth!==w||video.videoHeight!==h)return done(`resolution mismatch, expected ${w}x${h}`)
     if(manual){
       // A gesture can unlock decoding when preload or random access fails.
       // Require continuous progress to a natural end, never a scrub to the end.
       if(e?.type==='seeking'||t-last>2||t<last-.1)return done('discontinuous preview playback')
       if(t>last&&video.readyState>=2){samples++;last=t}
       waiting='uninterrupted playback to end'
       if(e?.type==='ended'){
         if(!inWindow(t)||last<21||samples<20||elapsed()<20500)return done('incomplete preview timeline')
         if(Number.isFinite(d)&&d>0&&!inWindow(d))return done('duration outside 21.25–23.5 s')
         done()
       }
       return
     }
     if(video.seeking||video.readyState<2){waiting=phase+' frame data';return}
     if(!sought){
       if(t>.5)return done('missing opening frame')
       phase='ending';sought=true;waiting='seek to 21 s'
       try{video.currentTime=21}catch{done('end seek refused')}
       return
     }
     if(Math.abs(t-21)>.3){waiting='decoded frame at 21 s';return}
     // Metadata or seekable ranges can settle after seeked. A finite but
     // incorrect duration must not be overruled by a partial buffer.
     if(inWindow(d)||((!Number.isFinite(d)||d<=0)&&inWindow(end(video.seekable))))return done()
     waiting='duration or seekable end in 21.25–23.5 s'
   }
   trace.push(manual?'tap preview':'automatic')
   if(signal.aborted)return abort()
   signal.addEventListener('abort',abort,{once:true})
   for(const name of events)video.addEventListener(name,inspect)
   video.src=url
   video.load()
   if(manual)video.play().catch(e=>done(e.name==='NotAllowedError'?'play blocked by browser':'play rejected'))
 })
}
