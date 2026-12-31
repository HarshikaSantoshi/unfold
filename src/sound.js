let ctx
export function enable(){
  if(!window.AudioContext)return false
  ctx??=new AudioContext()
  ctx.resume()
  cue('chime')
  return true
}
export function cue(kind){
  if(!ctx||ctx.state!=='running')return
  const t=ctx.currentTime
  if(kind==='chime'){
    for(const [i,f] of [880,1320,1760].entries()){
      const o=ctx.createOscillator(),g=ctx.createGain(),start=t+i*.085
      o.frequency.value=f
      g.gain.setValueAtTime(.032,start)
      g.gain.exponentialRampToValueAtTime(.0001,start+1.3)
      o.connect(g).connect(ctx.destination)
      o.start(start)
      o.stop(start+1.31)
    }
    return
  }
  const dur=kind==='seal'?.14:kind==='paper'?.85:.65
  const buf=ctx.createBuffer(1,Math.ceil(dur*ctx.sampleRate),ctx.sampleRate)
  const data=buf.getChannelData(0)
  for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1
  const src=ctx.createBufferSource(),g=ctx.createGain(),filter=ctx.createBiquadFilter()
  src.buffer=buf
  filter.frequency.value=kind==='boom'?260:kind==='seal'?2900:1150
  g.gain.setValueAtTime(kind==='paper'?.001:.19,t)
  if(kind==='paper')g.gain.linearRampToValueAtTime(.053,t+.3)
  g.gain.exponentialRampToValueAtTime(.0001,t+dur)
  src.connect(filter).connect(g).connect(ctx.destination)
  src.start()
}

// An optional original bell accompaniment for the saved film. Route only
// to the encoder so recording never captures the user's microphone or tabs.
export function bells(audio,destination){
 const chords=[[50,57,64,69],[46,53,62,65],[48,55,60,67],[43,50,58,65],[46,53,60,65],[50,57,62,69]]
 const time=audio.currentTime
 chords.forEach((chord,i)=>{
   for(const [j,n] of [0,2,1,3,2,1].entries()){
     const start=time+i*3.49+j*.498
     for(const harmonic of [1,2,3.01]){
       const tone=audio.createOscillator(),level=audio.createGain()
       tone.frequency.value=440*2**((chord[n]+(j===4?12:0)-69)/12)*harmonic
       level.gain.setValueAtTime(0,start)
       level.gain.linearRampToValueAtTime(.081/harmonic**2,start+.033)
       // Let the last bell ring into the final second, then fade to zero.
       if(i===chords.length-1&&j===5){
         level.gain.exponentialRampToValueAtTime(.014/harmonic**2,time+21.5)
         level.gain.linearRampToValueAtTime(0,time+21.98)
       }else level.gain.exponentialRampToValueAtTime(.0001,start+1.95)
       tone.connect(level).connect(destination)
       tone.start(start);tone.stop(start+2.05)
     }
   }
 })
}
