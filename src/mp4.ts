import {bells} from './sound.js'
import type {Output,Progress} from './film'

// Narrow ISO BMFF writer for a single constant-rate AVC stream and optional
// AAC-LC. AVC baseline has no reordered pictures. Reject gaps or reordering.
const fps=30,seconds=22,rate=48000
const bytes=(...n:number[])=>new Uint8Array(n)
const short=(n:number)=>bytes(n>>>8,n)
const int=(n:number)=>bytes(n>>>24,n>>>16,n>>>8,n)
const zero=(n:number)=>new Uint8Array(n)
const ascii=(s:string)=>new TextEncoder().encode(s)
type Data=Uint8Array<ArrayBuffer>
function join(...items:Data[]){
 const data=zero(items.reduce((n,i)=>n+i.length,0))
 let offset=0
 for(const item of items){data.set(item,offset);offset+=item.length}
 return data
}
function box(name:string,...items:Data[]){
 const payload=join(ascii(name),...items)
 return join(int(payload.length+4),payload)
}
const full=(name:string,...items:Data[])=>box(name,int(0),...items)
const matrix=join(int(65536),zero(12),int(65536),zero(12),int(1<<30))
const descriptor=(tag:number,data:Data)=>join(bytes(tag,data.length),data)
function track(samples:Data[],offsets:number[],config:Data,w=0,h=0,keys:number[]=[]){
 const video=!!w,timescale=video?fps:rate,delta=video?1:1024
 const tkhd=box('tkhd',int(7),zero(8),int(video?1:2),int(0),int(seconds*1000),zero(12),short(video?0:256),short(0),matrix,int(w*65536),int(h*65536))
 const mdhd=full('mdhd',zero(8),int(timescale),int(samples.length*delta),short(0x55c4),short(0))
 const handler=full('hdlr',int(0),ascii(video?'vide':'soun'),zero(13))
 const header=video?box('vmhd',int(1),zero(8)):full('smhd',int(0))
 const dinf=box('dinf',full('dref',int(1),box('url ',int(1))))
 const common=join(zero(6),short(1))
 const entry=video?
   box('avc1',common,zero(16),short(w),short(h),int(72<<16),int(72<<16),int(0),short(1),zero(32),short(24),short(65535),box('avcC',config)):
   box('mp4a',common,zero(8),short(2),short(16),zero(4),int(rate<<16),
     full('esds',descriptor(3,join(short(2),bytes(0),
       descriptor(4,join(bytes(64,21,0,24,0),int(192000),int(128000),descriptor(5,config))),
       descriptor(6,bytes(2))))))
 const table=box('stbl',full('stsd',int(1),entry),full('stts',int(1),int(samples.length),int(delta)),
   full('stsc',int(1),int(1),int(1),int(1)),
   full('stsz',int(0),int(samples.length),...samples.map(s=>int(s.length))),
   full('stco',int(offsets.length),...offsets.map(int)),video?full('stss',int(keys.length),...keys.map(int)):zero(0))
 return box('trak',tkhd,box('mdia',mdhd,handler,box('minf',header,dinf,table)))
}
function copy(chunk:EncodedAudioChunk|EncodedVideoChunk){
 const data=zero(chunk.byteLength);chunk.copyTo(data);return data
}
function description(source:AllowSharedBufferSource){
 return new Uint8Array(ArrayBuffer.isView(source)?new Uint8Array(source.buffer,source.byteOffset,source.byteLength):new Uint8Array(source))
}
const audioConfig={codec:'mp4a.40.2',sampleRate:rate,numberOfChannels:2,bitrate:128000}
const settings=(width:number,height:number,bitrate:number):VideoEncoderConfig=>({
 codec:'avc1.420028',width,height,bitrate,framerate:fps,latencyMode:'quality',avc:{format:'avc'}
})
export async function supported(w:number,h:number,bitrate:number,music:boolean){
 try{
   return !!(window.VideoEncoder&&window.VideoFrame&&
     (await VideoEncoder.isConfigSupported(settings(w,h,bitrate))).supported&&
     (!music||(window.OfflineAudioContext&&window.AudioEncoder&&(await AudioEncoder.isConfigSupported(audioConfig)).supported)))
 }catch{return false}
}
const yieldTask=()=>new Promise(done=>setTimeout(done,0))
export async function encode(output:Output,bitrate:number,music:boolean,signal:AbortSignal,progress:Progress){
 const {canvas,draw}=output,{width:w,height:h}=canvas
 const frames:Data[]=[],keys:number[]=[],audio:Data[]=[]
 let avc:Data,aac:Data,error:Error
 function check(){signal.throwIfAborted();if(error)throw error}
 const encoder=new VideoEncoder({error:e=>error=e,output:(chunk,meta)=>{
   // A hardware clock may round to a different timebase. Every encoded
   // sample must still belong to its own consecutive 30 Hz slot.
   const expected=Math.round(frames.length*1e6/fps)
   if(Math.abs(chunk.timestamp-expected)>1000||!chunk.byteLength)
     error=Error('Video timing was inconsistent. Select Compatibility mode to record in real time.')
   if(chunk.type==='key')keys.push(frames.length+1)
   if(meta?.decoderConfig?.description)avc=description(meta.decoderConfig.description)
   frames.push(copy(chunk))
 }})
 try{
   encoder.configure(settings(w,h,bitrate))
   for(let i=0;i<seconds*fps;i++){
     check()
     draw(i/fps)
     const frame=new VideoFrame(canvas,{timestamp:Math.round(i*1e6/fps),duration:Math.round((i+1)*1e6/fps)-Math.round(i*1e6/fps)})
     try{encoder.encode(frame,{keyFrame:i%60===0})}finally{frame.close()}
     if(i%3===0)await yieldTask()
     while(encoder.encodeQueueSize>4){check();await yieldTask()}
     progress((i+1)/(seconds*fps)*.96)
   }
   await encoder.flush();check()
   if(!avc||frames.length!==seconds*fps||keys[0]!==1)throw Error('Incomplete H.264 stream. Try another browser.')
 }finally{if(encoder.state!=='closed')encoder.close()}
 if(music){
   const ctx=new OfflineAudioContext(2,seconds*rate,rate)
   bells(ctx,ctx.destination)
   const buffer=await ctx.startRendering()
   const enc=new AudioEncoder({error:e=>error=e,output:(chunk,meta)=>{
     if(meta?.decoderConfig?.description)aac=description(meta.decoderConfig.description)
     audio.push(copy(chunk))
   }})
   try{
     enc.configure(audioConfig)
     for(let i=0;i<buffer.length;i+=1024){
       check()
       const data=new Float32Array(2048)
       for(let ch=0;ch<2;ch++)data.set(buffer.getChannelData(ch).subarray(i,i+1024),ch*1024)
       const block=new AudioData({format:'f32-planar',sampleRate:rate,numberOfFrames:1024,numberOfChannels:2,timestamp:Math.round(i*1e6/rate),data})
       try{enc.encode(block)}finally{block.close()}
       while(enc.encodeQueueSize>20){check();await yieldTask()}
     }
     await enc.flush();check()
     if(!aac||audio.length*1024<buffer.length||audio.length*1024>buffer.length+4096)throw Error('AAC encoding failed. Try without music.')
   }finally{if(enc.state!=='closed')enc.close()}
 }
 const type=box('ftyp',ascii('isom'),int(512),ascii('isomiso2avc1mp41'))
 const header=full('mvhd',zero(8),int(1000),int(seconds*1000),int(65536),short(256),zero(10),matrix,zero(24),int(3))

 // Keep AAC near its corresponding video frame so sequential players can
 // read both tracks with a small buffer. One sample per chunk, no recoding.
 const vOffsets:number[]=[],aOffsets:number[]=[],payload:Data[]=[]
 let size=0
 while(vOffsets.length<frames.length||aOffsets.length<audio.length){
   const video=aOffsets.length>=audio.length||
     (vOffsets.length<frames.length&&vOffsets.length*rate<=aOffsets.length*1024*fps)
   const offsets=video?vOffsets:aOffsets
   const sample=(video?frames:audio)[offsets.length]
   offsets.push(size);size+=sample.length;payload.push(sample)
 }
 function movie(start:number){
   return box('moov',header,track(frames,vOffsets.map(n=>start+n),avc,w,h,keys),
     music?track(audio,aOffsets.map(n=>start+n),aac):zero(0))
 }
 const offset=type.length+movie(0).length+8
 progress(1)
 return new Blob([type,movie(offset),int(8+size),ascii('mdat'),...payload],{type:'video/mp4'})
}
