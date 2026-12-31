import {bells} from './sound.js'
import {compose} from './print'
export type Output=ReturnType<typeof compose>
export type Progress=(fraction:number)=>void
export function formats(music:boolean){
 if(!window.MediaRecorder||!HTMLCanvasElement.prototype.captureStream)return []
 const types=music?
   ['video/mp4;codecs=avc1.420028,mp4a.40.2','video/mp4','video/webm;codecs=vp8,opus']:
   ['video/mp4;codecs=avc1.420028','video/mp4','video/webm;codecs=vp8']
 return types.filter(m=>MediaRecorder.isTypeSupported(m)&&document.createElement('video').canPlayType(m))
}
export function container(mime:string){return mime.startsWith('video/mp4')?'mp4':'webm'}
export async function record(canvas:HTMLCanvasElement,mime:string,audio:AudioContext|null,signal:AbortSignal,progress:Progress,draw?:(t:number)=>void,bitrate=5500000){
 const stream=canvas.captureStream(30)
 const duration=draw?22:.65
 const dest=audio?.createMediaStreamDestination()
 if(dest)stream.addTrack(dest.stream.getAudioTracks()[0])
 // Some recorders wait for the first audio sample before firing start.
 // Prime the stream with silence so the bells can begin on the video clock.
 const lead=audio?.createConstantSource()
 if(lead){lead.offset.value=0;lead.connect(dest);lead.start()}
 const chunks:Blob[]=[]
 let recorder:MediaRecorder
 try{
   if(audio&&audio.state!=='running')throw Error('Music could not start. Try recording without music.')
   recorder=new MediaRecorder(stream,{mimeType:mime,videoBitsPerSecond:bitrate})
   await new Promise<void>((resolve,reject)=>{
     let tick=0
     const timeout=setTimeout(()=>fail(Error('Recorder timed out. Try desktop video or a GIF.')),draw?35000:5000)
     const cleanup=()=>{
       clearTimeout(tick);clearTimeout(timeout)
       signal.removeEventListener('abort',cancel)
       document.removeEventListener('visibilitychange',hidden)
     }
     function fail(error:Error){cleanup();reject(error)}
     function cancel(){fail(new Error('Export canceled.'))}
     function hidden(){if(document.hidden)fail(new Error('Recording paused by the browser. Keep this tab visible and try again.'))}
     recorder.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)}
     recorder.onerror=()=>fail(Error('Recording failed. Try a different browser or download a photo.'))
     recorder.onstop=()=>{cleanup();resolve()}
     signal.throwIfAborted()
     let started=0
     recorder.onstart=()=>{started=performance.now()}
     recorder.start()
     signal.addEventListener('abort',cancel)
     document.addEventListener('visibilitychange',hidden)
     const request=performance.now()
     let start=0,audioStart=0,last=0
     let frameNumber=0
     function frame(){
       try{
         const now=performance.now()
         // Keep submitting the sealed envelope while the hardware starts.
         // Start the music and the 22-second timeline together once ready.
         if(draw&&!started){
           if(now-request>4500)throw Error('Recorder did not start. Try PNG or a desktop browser.')
           draw(Math.min(.045,(now-request)/10000));tick=window.setTimeout(frame,50);return
         }
         if(!start){
           start=now;audioStart=audio?.currentTime||0
           if(audio&&draw)bells(audio,dest)
         }
         const t=(now-start)/1000
         if(draw&&(t-last>1.25||audio&&(audio.state!=='running'||Math.abs(audio.currentTime-audioStart-t)>.65)))
           throw Error('Recording stalled. Keep this tab active or try Standard quality.')
         last=t
         // Hardware initialization can take longer than a probe on a cold tab.
         if(draw?t>=duration:(started&&performance.now()-started>=duration*1000)||t>=2.6){
           if(draw)draw(duration)
           recorder.stop();return
         }
         if(draw)draw(t)
         else {
           const c=canvas.getContext('2d')
           c.fillStyle=frameNumber%2?'#974234':'#ac9356'
           c.fillRect(0,0,canvas.width,canvas.height)
         }
         frameNumber=Math.max(frameNumber+1,Math.ceil(t*30))
         progress(t/duration)
         tick=window.setTimeout(frame,Math.max(1,start+frameNumber*1000/30-performance.now()))
       }catch(e){fail(e)}
     }
     frame()
   })
   const ext=container(mime)
   const blob=new Blob(chunks,{type:'video/'+ext})
   const bytes=new Uint8Array(await blob.slice(0,16).arrayBuffer())
   const signature=ext==='mp4'?String.fromCharCode(...bytes.slice(4,8))==='ftyp':
     bytes[0]===26&&bytes[1]===69&&bytes[2]===223&&bytes[3]===163
   if(!signature||blob.size<512)throw Error('No usable video was returned by the encoder.')
   return blob
 }finally{
   if(recorder&&recorder.state!=='inactive')recorder.stop()
   stream.getTracks().forEach(t=>t.stop())
   lead?.stop();lead?.disconnect();dest?.disconnect()
 }
}
// Some browsers advertise profiles which their installed encoders reject.
export async function probe(signal:AbortSignal){
 for(const mime of formats(false)){
   const canvas=document.createElement('canvas')
   canvas.width=320;canvas.height=180
   // Chromium can return an empty first recording if capture starts before paint.
   canvas.getContext('2d').fillRect(0,0,1280,720)
   for(let i=0;i<2;i++){
     try{await record(canvas,mime,null,signal,()=>{});return mime}
     catch{signal.throwIfAborted()}
   }
 }
 return ''
}

// Reject recordings with the wrong dimensions or duration, or that cannot
// decode near the opening and the personalized ending. Never publish a probe.
export async function checkRecording(blob:Blob,w:number,h:number,signal:AbortSignal){
 const video=document.createElement('video'),url=URL.createObjectURL(blob)
 video.preload='auto';video.muted=true;video.playsInline=true
 try{
   await new Promise<void>((resolve,reject)=>{
     let step=0
     const timer=setTimeout(fail,14000)
     function done(error?:Error){
       clearTimeout(timer);signal.removeEventListener('abort',fail)
       video.onloadedmetadata=video.onseeked=video.onerror=null
       if(error)reject(error);else resolve()
     }
     function fail(){done(Error('The recording could not be verified. Try Standard, a GIF or desktop MP4.'))}
     signal.addEventListener('abort',fail,{once:true})
     video.onerror=fail
     video.onloadedmetadata=()=>{
       if(video.videoWidth!==w||video.videoHeight!==h)return fail()
       video.currentTime=.25
     }
     video.onseeked=()=>{
       if(video.readyState<2)return fail()
       if(step++===0){video.currentTime=21;return}
       if(!Number.isFinite(video.duration)||video.duration<21.25||video.duration>23.5||
          Math.abs(video.currentTime-21)>.3)return fail()
       done()
     }
     if(signal.aborted)return fail()
     video.src=url
   })
 }finally{
   video.removeAttribute('src');video.load();URL.revokeObjectURL(url)
 }
}
