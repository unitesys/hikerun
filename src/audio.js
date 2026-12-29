let ctx,music,fx,noise,ambient,theme,part=-1,prev={},vol=.38,sound=.7,silent=false
const clips={}
function mix(){
 if(!ctx)return
 music.gain.cancelScheduledValues(ctx.currentTime)
 music.gain.setTargetAtTime(silent?0:vol,ctx.currentTime,.03)
 fx.gain.setTargetAtTime(silent?0:sound,ctx.currentTime,.03)
}
export function volume(a,b,c){vol=a;sound=b;silent=c;mix()}
export function listen(enabled){
 try{
  if(!enabled){ctx?.suspend().catch(()=>{});return}
  if(!ctx){
   ctx=new AudioContext()
   music=ctx.createGain();fx=ctx.createGain()
   music.connect(ctx.destination);fx.connect(ctx.destination);mix()
   noise=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate)
   const data=noise.getChannelData(0)
   for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1
   for(const key of ['trail','forest','wild'])fetch('./audio/'+key+'.mp3').then(r=>r.arrayBuffer()).then(b=>ctx.decodeAudioData(b)).then(b=>clips[key]=b).catch(()=>{})
  }
  ctx.resume().catch(()=>{})
 }catch{ctx=null}
}
function play(buffer,out,gain,offset=0,length=0,loop=false){
 const src=ctx.createBufferSource(),g=ctx.createGain()
 src.buffer=buffer;src.connect(g);g.connect(out);g.gain.value=gain
 if(loop){src.loop=true;src.loopStart=offset;src.loopEnd=Math.min(buffer.duration,offset+length);src.start(0,offset)}
 else src.start(0,offset,length)
 return {src,g}
}
function soundAt(hz,length,gain,pan=0,tone=false){
 const t=ctx.currentTime,g=ctx.createGain(),p=ctx.createStereoPanner()
 p.pan.value=pan;g.connect(p);p.connect(fx)
 g.gain.setValueAtTime(gain,t);g.gain.exponentialRampToValueAtTime(.0001,t+length)
 if(tone){
  const s=ctx.createOscillator();s.frequency.value=hz;s.connect(g);s.start();s.stop(t+length)
 }else{
  const f=ctx.createBiquadFilter();f.frequency.value=hz;f.connect(g);play(noise,f,1,0,length)
 }
}
export function soundtrack(r){
 if(!ctx||!ctx.createStereoPanner)return
 const t=ctx.currentTime,zone=r.zone(),c=r.chase,o=r.target
 if(prev.run!==r)prev={run:r,fruit:0}
 const next=c&&!c.finish?2:r.velocity>13?1:0
 if(clips.trail&&part!==next){
  if(theme){theme.g.gain.setTargetAtTime(0,t,.18);theme.src.stop(t+.8)}
  part=next;theme=play(clips.trail,music,0,16*part,16,true)
  theme.g.gain.setTargetAtTime(.76,t,.22)
 }
 if(!ambient&&clips.forest)ambient=play(clips.forest,fx,.3,0,18,true)
 ambient?.g.gain.setTargetAtTime(zone===3?.72:zone===6?.13:.35,t,.5)
 if(c&&prev.chase!==c){
  if(clips.wild&&[0,3,4].includes(c.kind))play(clips.wild,fx,.85,c.kind===3?3:0,c.kind===3?4:2)
  soundAt(127,.72,.4,0,true)
 }
 if(o!==prev.warned&&r.eta(o.s)<2.32){
  prev.warned=o
  if([11,12,13].includes(o.type)&&clips.wild)play(clips.wild,fx,.53,3,1.45)
  const pan=[8,9].includes(o.type)?-o.direction:-o.lane
  soundAt(490,.21,.11,pan*.85,true)
  music.gain.cancelScheduledValues(t);music.gain.setTargetAtTime(silent?0:vol*.33,t,.03);music.gain.setTargetAtTime(silent?0:vol,t+.5,.09)
 }
 const step=Math.floor(r.stride/Math.PI)
 if(c&&!c.finish&&step!==prev.step){
  if(c.kind===2)soundAt(185+step%4*11,.34,.065,Math.sin(step),true)
  else if(c.kind===1||c.kind===0)soundAt(250,.26,c.kind===0?1.12-.045*c.distance:.75,step%2?.7:-.7)
 }
 if(step!==prev.step&&!r.air&&!r.slide&&!r.swing){
  const wood=r.objects.some(a=>[13,15,20].includes(a.type)&&a.s-3<=r.s&&a.s+a.width+3>=r.s)
  soundAt(wood?1020:[720,400,540,1300,860,620,470][zone],.116,.35,step%2?.19:-.19)
  if(wood)soundAt(195,.091,.08,0,true)
 }
 if(r.fruit>prev.fruit)soundAt(960+r.fruit%4*120,.14,.095,0,true)
 if(!prev.air&&r.air)soundAt(1650,.27,.17)
 if(!prev.slide&&r.slide)soundAt(2200,.73,.26)
 if(!prev.swing&&r.swing)soundAt(650,.34,.58)
 if(r.over||prev.air&&!r.air&&!r.swing)soundAt(380,.32,r.over?1.5:.75)
 if(r.over?.type===7||prev.target!==o&&prev.target?.type===17)soundAt(3050,.4,.31)
 if(r.perfect>(prev.perfect||0))soundAt(1440,.21,.14,0,true)
 if(r.stumble&&!prev.stumble)soundAt(175,.31,.82)
 Object.assign(prev,{perfect:r.perfect,stumble:r.stumble,step,fruit:r.fruit,air:r.air,slide:r.slide,swing:r.swing,chase:c,target:o})
}
