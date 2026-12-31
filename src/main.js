import {exportsDialog} from './export'
import {mountStudio} from './Studio'
import {sample,decode,link,editions,headline,floral,title,subtitle,lightPaper,example,validate} from './card.js'
import {scene} from './world'
import {rng,star,glow,oval,grain} from './art.js'
import {enable} from './sound.js'
const $=q=>document.querySelector(q),app=$('#app')
let unmountStudio,active,card={...sample},audio=false,mode='home',preview=false
const icons={
 mark:'<path d="M2 8 20 17 38 8 33 29 20 36 7 29Z M2 8 20 36 38 8 M20 17V36 M10 12 8 3 20 12 32 3 30 12"/>',
 mail:'<rect x="2" y="4.5" width="20" height="15" rx="2"/><path d="m3 6 9 7 9-7"/>',
 pen:'<path d="m3 21 4-12 11-5 2 2-5 11Z M3 21l7-7 M14 6l4 4"/><circle cx="11" cy="13" r="1.4"/>',
 next:'<path d="m9 5 7 7-7 7"/>',prev:'<path d="m15 5-7 7 7 7"/>',
 arrow:'<path d="M3 12h18m-7-7 7 7-7 7"/>',
 off:'<path d="M3 9h4l5-4v14l-5-4H3Z M16 10l5 5m-5 0 5-5"/>',
 on:'<path d="M3 9h4l5-4v14l-5-4H3Z M16 8q4 4 0 8m3-11q7 7 0 14"/>'
}
function icon(name){return '<svg aria-hidden="true" viewBox="0 0 '+(name==='mark'?'40 40':'24 24')+'">'+icons[name]+'</svg>'}
function background(){
 const d=$('#dust'),c=d.getContext('2d'),r=rng(769)
 const w=d.width=innerWidth,h=d.height=innerHeight
 grain(c,w,h,w*h*.15)
 for(let i=0;i<w*h/1700;i++){
   const x=r()*w,y=r()*h,k=r()
   c.globalAlpha=(x<w*.4?.53:.92)*r()
   if(k>.964){glow(c,x,y,11,'#ffac423b');star(c,x,y,2+r()*4,'#ffdb87')}
   else oval(c,x,y,.28+k,.28+k,k>.78?'#ffc568':'#fff4d7')
 }
}
window.addEventListener('resize',background)
background()
const theme=()=>card.design===6?'light sunrise ':card.design===5?'winter ':lightPaper(card.design)?'light ':''
function page(body,action=''){
 unmountStudio?.()
 unmountStudio=undefined
 active?.dispose()
 document.body.className=theme()+mode
 app.innerHTML='<header><button class="logo" aria-label="Unfold home">'+icon('mark')+'Unfold</button><div class="actions"><button class="round" id="audio" aria-label="Toggle sound" aria-pressed="'+audio+'">'+icon(audio?'on':'off')+'</button>'+action+'</div></header>'+body
 $('.logo').onclick=()=>{history.replaceState(null,'',location.href.split('#')[0]);preview=false;card=example(card.design);home()}
 $('#audio').onclick=()=>{
   audio=!audio&&enable()
   $('#audio').innerHTML=icon(audio?'on':'off')
   $('#audio').setAttribute('aria-pressed',audio)
 }
}
function mount(callback){active=scene($('#art'),card,mode,()=>audio,callback)}
function home(){
 mode='home'
 page(`<main><section class="intro">
 <div class="kicker"><i></i>Interactive pop-up cards</div>
 <h1>Some wishes<br>deserve more<br><em>than a message.</em></h1>
 <button class="primary" id="open">${icon('mail')}Open a card${icon('arrow')}</button>
 </section>
 <div class="exhibit"><canvas id="art" aria-label="Interactive ${editions[card.design]} pop-up"></canvas>
 <div class="picker"><button class="round" id="prev" aria-label="Previous design">${icon('prev')}</button>
 <div><span>${title(card.design)}</span><small>${subtitle(card.design)}</small></div>
 <button class="round" id="next" aria-label="Next design">${icon('next')}</button></div></div></main>`,
 '<button id="edit">'+icon('pen')+'Create your own</button>')
 mount()
 $('#open').onclick=receive
 $('#edit').onclick=()=>studio()
 for(const dir of [-1,1])$(dir===1?'#next':'#prev').onclick=()=>{
   card=example((card.design+dir+editions.length)%editions.length)
   home()
 }
}
function receive(){
 mode='receive'
 page('<main><canvas id="art" aria-label="Greeting card"></canvas><section id="controls"></section></main>',preview?'<button id="back">Back to studio</button>':'')
 if(preview)$('#back').onclick=()=>studio()
 function stage(value){
   const panel=$('#controls')
   panel.innerHTML=value==='open'?'<button id="read">Read message</button><button id="replay">Replay</button>':'<button id="begin">'+(value==='sealed'?'Break the seal':'Skip opening')+'</button>'
   if(value==='open'){
     $('#read').onclick=letter
     $('#replay').onclick=receive
     const note=document.createElement('button')
     note.className='note'
     note.textContent=[card.to?card.to+',':'',card.message,card.from?'\u2014 '+card.from:''].filter(Boolean).join('  ')
     note.onclick=letter
     panel.prepend(note)
     if(active?.inspect){
       const inspect=document.createElement('button')
       inspect.id='inspect';inspect.textContent='Closer look'
       inspect.setAttribute('aria-pressed','false')
       inspect.onclick=()=>{
         const close=active.inspect()
         inspect.textContent=close?'Full view':'Closer look'
         inspect.setAttribute('aria-pressed',String(close))
       }
       panel.insertBefore(inspect,$('#replay'))
       const tools=document.createElement('div')
       tools.className='lens'
       tools.setAttribute('role','group')
       tools.setAttribute('aria-label','Camera controls')
       tools.innerHTML='<button id="zoom-out" aria-label="Zoom out" title="Zoom out">−</button><button id="reset-view" aria-label="Reset view" title="Reset closer view">↺</button><button id="zoom-in" aria-label="Zoom in" title="Zoom in">+</button>'
       panel.before(tools)
       $('#zoom-in').onclick=()=>active.zoom(1.35)
       $('#zoom-out').onclick=()=>active.zoom(1/1.35)
       $('#reset-view').onclick=()=>{
         active.reset()
         inspect.textContent='Full view'
         inspect.setAttribute('aria-pressed','true')
       }
     }
     if(card.design===5&&active?.shake){
       const shake=document.createElement('button')
       shake.id='shake';shake.textContent='Shake'
       shake.onclick=()=>active.shake()
       panel.insertBefore(shake,$('#replay'))
     }
     const hint=document.createElement('small')
     hint.textContent=card.design===5?'Drag to turn · Tap the globe to shake':card.design===6?'Drag to turn · Look up to follow the balloons':floral(card.design)?'Drag to turn \u00b7 Tap a flower or butterfly':'Drag to turn \u00b7 Tap the sky for fireworks'
     if(active?.zoom)hint.textContent+=matchMedia('(pointer: coarse)').matches?' · Pinch to zoom · Two fingers to pan':' · Scroll to zoom · Right-drag to pan'
     panel.append(hint)
   }else $('#begin').onclick=()=>active.open(value==='opening')
 }
 stage('sealed');mount(stage)
}
function letter(){
 const dialog=document.createElement('dialog')
 dialog.innerHTML='<div class="kicker"></div><h2></h2><p></p><em></em><button autofocus>Explore card</button>'
 dialog.querySelector('.kicker').textContent=headline(card)
 dialog.querySelector('h2').textContent=card.to
 dialog.querySelector('p').textContent=card.message
 dialog.querySelector('em').textContent=card.from?'— '+card.from:''
 dialog.querySelector('button').onclick=()=>dialog.close()
 dialog.onclose=()=>dialog.remove()
 app.append(dialog);dialog.showModal()
}
function studio(){
 mode='studio'
 preview=false
 page(`<main>
 <section class="editor">
 <div class="kicker"><i></i>Card studio</div>
 <h2>Make it yours</h2>
 <div class="fields"></div>
 <div class="tools"><button id="preview">Preview</button><button class="primary" id="share">Copy card link ${icon('arrow')}</button></div>
 <p class="privacy">Anyone with the link can read this card.</p>
 <div class="tools"><button id="save">Save draft</button><button id="restore">Load draft</button><button id="export">Share &amp; download</button></div>
 <div role="status"></div>
 <input id="manual" hidden readonly aria-label="Card link">
 </section>
 <canvas id="art" aria-label="Live preview"></canvas>
 </main>`,'<button id="close">Collection</button>')
 const status=text=>$('[role=status]').textContent=text
 const clear=()=>{status('');$('#manual').hidden=true}
 unmountStudio=mountStudio($('.fields'),{card,clear,reprint:()=>active.reprint(),redraw(){
   document.body.className=theme()+mode
   clear()
   active.dispose()
   mount()
 }})
 $('#close').onclick=()=>{card=example(card.design);home()}
 $('#preview').onclick=()=>{preview=true;receive()}
 $('#save').onclick=()=>{
   try{localStorage.setItem('unfold:v1',JSON.stringify(card));status('Draft saved on this device.')}
   catch{status('This browser blocked local storage. Copy a link to keep your card.')}
 }
 $('#restore').onclick=()=>{
   try{
     const saved=validate(JSON.parse(localStorage.getItem('unfold:v1')))
     if(!saved)return status('No saved draft on this device.')
     card=saved;studio();status('Draft loaded.')
   }catch{status('Could not load your draft.')}
 }
 $('#export').onclick=()=>{
   const live=active
   live.pause?.(true)
   exportsDialog({...card},!!live.frame,()=>live.pause?.(false))
 }
 $('#share').onclick=async()=>{
   const url=link(card)
   const local=location.protocol==='file:'||['localhost','127.0.0.1'].includes(location.hostname)
   try{
     await navigator.clipboard.writeText(url)
     status(local?'Copied. This local link only works with the same app address.':'Card link copied.')
   }catch{
     const field=$('#manual')
     field.hidden=false;field.value=url;field.select()
     status('Copy the selected '+(local?'local ':'')+'link manually.')
   }
 }
 mount()
}
function route(){
 preview=false
 if(!location.hash){card={...sample};home();return}
 const decoded=decode(location.hash)
 if(decoded){card=decoded;receive();return}
 mode='invalid';card={...sample}
 page('<main><section><h2>This card link is incomplete</h2><p>Check the link or open a sample card.</p><button id="sample">Open a sample</button></section></main>')
 $('#sample').onclick=()=>$('.logo').click()
}
window.addEventListener('hashchange',route)
route()
