import {sample,editions,link} from './card.js'
import {compose,ratios,size} from './print'
import {supported,encode} from './mp4'
import {animated} from './loop'
import {probe,formats,container,record,type Output} from './film'

export function exportsDialog(card:typeof sample,available:boolean,resume:()=>void){
 const dialog=document.createElement('dialog')
 dialog.className='export'
 dialog.setAttribute('aria-labelledby','export-title')
 dialog.innerHTML=`
   <button id="dismiss" aria-label="Close sharing options">×</button>
   <div class="kicker">Unfold &nbsp; ✧ &nbsp; Share</div>
   <h2 id="export-title">Send a little magic</h2>
   <button id="copy-again">Copy interactive link <span>↗</span></button>
   <input hidden readonly aria-label="Interactive link" id="fallback-link">
   <p id="link-help">Anyone with the link can read your card.</p>
   <fieldset><legend>Or save a file</legend>
   <label>Layout<select id="layout">${ratios.map(label=>'<option>'+label+'</option>').join('')}</select></label>
   <label>Format<select id="format"></select></label>
   <label>Quality<select id="quality"><option>Standard</option><option selected>High</option><option>Ultra</option></select></label>
   <label id="music-row" hidden><input id="music" type="checkbox"> Include bell music</label>
   <p id="description"></p>
   </fieldset>
   <progress max="1" value="0" hidden></progress>
   <div role="status" id="export-status"></div>
   <button id="generate" class="primary">Create photo</button>
   <button id="cancel-export" hidden>Cancel export</button>
   <div id="result" hidden>
     <a id="download">Download</a><button id="send" hidden>Share file</button>
   </div>`
 document.body.append(dialog)
 const el=<T extends HTMLElement=HTMLButtonElement>(s:string)=>dialog.querySelector<T>(s)
 const shape=el<HTMLSelectElement>('#layout'),format=el<HTMLSelectElement>('#format')
 const quality=el<HTMLSelectElement>('#quality')
 const memory=(navigator as Navigator & {deviceMemory?:number}).deviceMemory
 const ultra=!!memory&&memory>=8&&navigator.hardwareConcurrency>=4&&!matchMedia('(pointer: coarse)').matches
 function length(){
   const square=shape.selectedIndex===2
   return (format.value==='png'?[square?1080:1920,2560,3840]:format.value==='video'?[square?720:1280,square?1080:1920]:[640,960,1280])[quality.selectedIndex]
 }
 const music=el<HTMLInputElement>('#music'),status=el('#export-status'),result=el('#result')
 const action=el('#generate'),cancel=el('#cancel-export'),progress=el<HTMLProgressElement>('progress')
 const download=el<HTMLAnchorElement>('#download'),send=el('#send'),help=el('#link-help')
 const life=new AbortController()
 let task:AbortController,url='',video='',busy=false
 const local=location.protocol==='file:'||['localhost','127.0.0.1','[::1]'].includes(location.hostname)
 if(local)help.textContent='This local link needs the same app address. Send a file to other devices.'
 el('#copy-again').onclick=async()=>{
   try{
     await navigator.clipboard.writeText(link(card))
     help.textContent=local?'Copied local link. Send a file to other devices.':'Copied. Anyone with the link can read your card.'
   }catch{
     const field=el<HTMLInputElement>('#fallback-link')
     field.hidden=false;field.value=link(card);field.select()
     help.textContent='Copy the selected link manually.'
   }
 }
 function clear(){
   if(url)URL.revokeObjectURL(url)
   url='';result.hidden=true;send.onclick=null;download.removeAttribute('href')
 }
 function description(){
   clear();status.textContent=''
   const type=format.value,movie=type==='video',photo=type==='png'
   const ext=movie?container(video):type
   const allowUltra=ultra&&!movie
   if(!allowUltra&&quality.length>2)quality.remove(2)
   if(allowUltra&&quality.length===2)quality.add(new Option('Ultra'))
   const [w,h]=size(shape.selectedIndex,length())
   el('#music-row').hidden=!movie||!window.AudioContext||!AudioContext.prototype.createMediaStreamDestination||!formats(true).some(m=>container(m)===ext)
   const details=movie?'22 s · Target 30 fps · '+(quality.selectedIndex?'14 Mbps':'5 Mbps')+' target · Keep this tab visible':photo?'Lossless · '+['Smaller file','Fine detail','Largest file · More memory'][quality.selectedIndex]:'6 s · 16.7 fps · Limited colors. Choose MP4 for finer detail.'
   el('#description').textContent=w+' × '+h+' px · '+details
   action.textContent=photo?'Create photo':movie?'Record '+ext.toUpperCase():'Create animated GIF'
 }
 const panel=el<HTMLFieldSetElement>('fieldset')
 if(available&&HTMLCanvasElement.prototype.toBlob){
   format.add(new Option('Photo · PNG','png'))
   if(typeof Blob!=='undefined')format.add(new Option('Animated loop · GIF','gif'))
   description()
   status.textContent='Checking video support…'
   probe(life.signal).then(mime=>{
     if(life.signal.aborted)return
     video=mime
     if(video)format.add(new Option('Video · '+(container(video)==='mp4'?'MP4 (H.264)':'WebM (VP8)'),'video'))
     if(status.textContent==='Checking video support…')status.textContent=video?'':'No supported video encoder found. Try Chrome or Edge.'
   }).catch(()=>{})
 }else{
   panel.hidden=action.hidden=true
   status.textContent='File exports require WebGL 2 and canvas support. You can still copy the interactive link.'
 }
 quality.onchange=shape.onchange=music.onchange=description
 format.onchange=()=>{quality.selectedIndex=1;description()}
 function close(){dialog.close()}
 el('#dismiss').onclick=close
 cancel.onclick=()=>task?.abort()
 window.addEventListener('hashchange',close,{signal:life.signal})
 dialog.onclose=()=>{life.abort();task?.abort();clear();dialog.remove();resume()}
 action.onclick=async()=>{
   if(busy)return
   clear();busy=true
   panel.disabled=action.hidden=true
   progress.hidden=cancel.hidden=false;progress.value=0
   task=new AbortController()
   const {signal}=task
   const type=format.value,movie=type==='video',photo=type==='png'
   const withMusic=movie&&!el('#music-row').hidden&&music.checked
   let output:Output,audio:AudioContext
   const report=(fraction:number)=>{
     progress.value=fraction
     status.textContent=(movie?'Recording':'Creating')+' · '+Math.round(fraction*100)+'%'
   }
   try{
     status.textContent='Preparing your miniature…'
     const [w,h]=size(shape.selectedIndex,length()),bitrate=quality.selectedIndex?14000000:5000000
     const offline=movie&&container(video)==='mp4'&&await supported(w,h,bitrate,withMusic)
     if(movie&&!offline)status.textContent='Real-time recording · Frame rate depends on device speed.'
     if(withMusic&&!offline){audio=new AudioContext();await audio.resume()}
     await new Promise(done=>setTimeout(done,36))
     signal.throwIfAborted()
     output=compose(card,shape.selectedIndex,length(),photo,type==='gif',movie&&!offline)
     let blob:Blob
     if(photo){
       output.draw(14)
       report(.78)
       blob=await new Promise((resolve,reject)=>output.canvas.toBlob(value=>value?resolve(value):reject(Error('Photo encoding failed. Try a smaller layout.')),'image/png'))
     }else if(offline){
       blob=await encode(output,bitrate,withMusic,signal,report)
     }else if(movie){
       const mime=withMusic?formats(true).find(m=>container(m)===container(video)):video
       output.draw(0)
       blob=await record(output.canvas,mime,audio,signal,report,output.draw,bitrate)
     }else blob=await animated(output,signal,report)
     signal.throwIfAborted()
     const ext=blob.type.split('/')[1]
     const name='Unfold-'+editions[card.design].replaceAll(' ','-')+'.'+ext
     const summary=ext.toUpperCase()+' · '+(blob.size/1e6).toFixed(2)+' MB'
     url=URL.createObjectURL(blob)
     download.href=url;download.download=name;download.textContent='Download '+ext.toUpperCase()
     download.onclick=()=>{status.textContent='Download requested · '+summary}
     send.hidden=true
     if(navigator.share&&navigator.canShare&&window.File){
       const files=[new File([blob],name,{type:blob.type})]
       if(navigator.canShare({files})){
         send.hidden=false
         send.onclick=async()=>{
           try{await navigator.share({files})}
           catch(e){if(e.name!=='AbortError')status.textContent='Sharing failed. Download the file instead.'}
         }
       }
     }
     status.textContent='Ready · '+summary
     result.hidden=false
   }catch(error){
     status.textContent=signal.aborted?'Export canceled.':error.name==='Error'?error.message:'Could not encode at this quality. Try Standard, disable music or use another browser.'
   }finally{
     output?.dispose()
     audio?.close()
     busy=false;panel.disabled=action.hidden=false;progress.hidden=cancel.hidden=true
   }
 }
 dialog.showModal()
}