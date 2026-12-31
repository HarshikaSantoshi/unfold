import {bells} from './sound.js'
import {compose} from './print'
export type Output=ReturnType<typeof compose>
export type Progress=(fraction:number)=>void
export function formats(music:boolean){
 if(!window.MediaRecorder||!HTMLCanvasElement.prototype.captureStream)return []
 const types=music?
   ['video/mp4;codecs=avc1.420028,mp4a.40.2','video/webm;codecs=vp8,opus']:
   ['video/mp4;codecs=avc1.420028','video/webm;codecs=vp8']
 return types.filter(m=>MediaRecorder.isTypeSupported(m)&&document.createElement('video').canPlayType(m))
}
export function container(mime:string){return mime.startsWith('video/mp4')?'mp4':'webm'}
export async function record(canvas:HTMLCanvasElement,mime:string,audio:AudioContext|null,signal:AbortSignal,progress:Progress,draw?:(t:number)=>void,bitrate=5500000){
 const stream=canvas.captureStream(30)
 const duration=draw?22:.65
 const dest=audio?.createMediaStreamDestination()
 if(dest)stream.addTrack(dest.stream.getAudioTracks()[0])
 const chunks:Blob[]=[]
 let recorder:MediaRecorder
 try{
   if(audio&&audio.state!=='running')throw Error('Music could not start. Try recording without music.')
   recorder=new MediaRecorder(stream,{mimeType:mime,videoBitsPerSecond:bitrate})
   await new Promise<void>((resolve,reject)=>{
     let tick=0
     const cleanup=()=>{
       clearTimeout(tick)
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
     const start=performance.now()
     try{if(audio&&draw)bells(audio,dest)}catch{fail(Error('Try recording without music.'));return}
     let frameNumber=0
     function frame(){
       try{
         const t=(performance.now()-start)/1000
         // Hardware initialization can take longer than a probe on a cold tab.
         if(draw?t>=duration:(started&&performance.now()-started>=duration*1000)||t>=2.6){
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
   dest?.disconnect()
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