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
export async function record(canvas:HTMLCanvasElement,mime:string,audio:AudioContext|null,signal:AbortSignal,progress:Progress,draw?:(t:number)=>void,bitrate=5500000,trace:string[]=[]){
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
   trace.push(`request=${mime} ${canvas.width}x${canvas.height} music=${!!audio}`)
   if(draw){
     const [track]=stream.getVideoTracks()
     const settings=track.getSettings()
     trace.push(`track=${settings.width||'?'}x${settings.height||'?'} fps=${settings.frameRate||'?'} requested=30fps ${bitrate}bps`)
     // Paint the complete sealed frame through the capture stream before
     // asking the encoder to start. No animation time elapses during warmup.
     for(let i=0;i<2;i++){
       signal.throwIfAborted()
       if(document.hidden)throw Error('Keep this tab visible while recording.')
       draw(0)
       await new Promise<void>(resolve=>{
         const timer=setTimeout(resolve,120)
         requestAnimationFrame(()=>{clearTimeout(timer);resolve()})
       })
     }
   }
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
     recorder.ondataavailable=e=>{
       trace.push('dataavailable '+e.data.size+'B '+(e.data.type||'unknown'))
       if(e.data.size)chunks.push(e.data)
     }
     recorder.onerror=()=>fail(Error('Recording failed. Try a different browser or download a photo.'))
     // The final dataavailable precedes stop. Assemble only after both.
     recorder.onstop=()=>{trace.push('stop '+recorder.mimeType);cleanup();resolve()}
     signal.throwIfAborted()
     let started=0
     const request=performance.now()
     recorder.onstart=()=>{started=performance.now();trace.push(`start +${Math.round(started-request)}ms recorder=${recorder.videoBitsPerSecond||'?'}bps`)}
     recorder.start()
     signal.addEventListener('abort',cancel)
     document.addEventListener('visibilitychange',hidden)
     let start=0,audioStart=0,last=0,previous=0,hold=0,maxGap=0,submitted=0
     let frameNumber=0
     function frame(){
       try{
         const now=performance.now()
         // Keep submitting the sealed envelope while the hardware starts.
         // Start the music and the 22-second timeline together once ready.
         if(draw&&(!started||now-request<80)){
           if(now-request>4500)throw Error('Recorder did not start. Try PNG or a desktop browser.')
           draw(0);tick=window.setTimeout(frame,33);return
         }
         if(!start){
           previous=start=now;audioStart=audio?.currentTime||0
           trace.push(`timeline zero +${Math.round(start-request)}ms`)
           if(audio&&draw)bells(audio,dest)
         }
         const gap=now-previous,wall=(now-start)/1000
         previous=now
         // Don't jump over the seal or flap after a slow first paint.
         // Retain the offset for the whole movie rather than racing to catch up.
         if(draw&&last<3.58){
           maxGap=Math.max(maxGap,gap)
           if(gap>90)hold=Math.min(250,hold+gap-90)
         }
         const t=wall-hold/1000
         if(draw&&(gap>1250||audio&&(audio.state!=='running'||Math.abs(audio.currentTime-audioStart-t)>.65)))
           throw Error('Recording stalled. Keep this tab active or try Standard quality.')
         last=t
         // Hardware initialization can take longer than a probe on a cold tab.
         if(draw?t>=duration:(started&&performance.now()-started>=duration*1000)||t>=2.6){
           if(draw)draw(duration)
           if(draw)trace.push(`submitted=${submitted} wall=${wall.toFixed(3)}s openingMaxGap=${Math.round(maxGap)}ms held=${Math.round(hold)}ms`)
           trace.push('stop requested '+t.toFixed(2)+'s');recorder.stop();return
         }
         if(draw){draw(t);submitted++}
         else {
           const c=canvas.getContext('2d')
           c.fillStyle=frameNumber%2?'#974234':'#ac9356'
           c.fillRect(0,0,canvas.width,canvas.height)
         }
         frameNumber=Math.max(frameNumber+1,Math.ceil(wall*30))
         progress(t/duration)
         tick=window.setTimeout(frame,Math.max(1,start+frameNumber*1000/30-performance.now()))
       }catch(e){fail(e)}
     }
     frame()
   })
   const ext=container(mime)
   const blob=new Blob(chunks,{type:'video/'+ext})
   const bytes=new Uint8Array(await blob.slice(0,16).arrayBuffer())
   const actual=String.fromCharCode(...bytes.slice(4,8))==='ftyp'?'mp4':
     bytes[0]===26&&bytes[1]===69&&bytes[2]===223&&bytes[3]===163?'webm':'unknown'
   trace.push(`blob=${blob.size}B ${blob.type} signature=${actual}`)
   if(actual!==ext||blob.size<512)throw Error('Empty, undersized or mismatched recording.')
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
