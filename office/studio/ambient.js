// A stereo rain bed with individual resonant drops, synthesized once per session.
let bed
export function prepareRain(){
 if(bed)return bed
 const rate=44100, buffer=new AudioBuffer({numberOfChannels:2,length:rate*11,sampleRate:rate})
 for(let channel=0;channel<2;channel++){
  const samples=buffer.getChannelData(channel)
  let slow=0,mid=0
  for(let i=0;i<samples.length;i++){
   const white=Math.random()*2-1
   slow+=(white-slow)*.025
   mid+=(white-mid)*.24
   samples[i]=slow*.66+mid*.17+white*.012
  }
  for(let j=0;j<550;j++){
   const start=Math.floor(Math.random()*samples.length)
   const pitch=360+Math.random()**2*3000,level=.025+Math.random()**4*.35
   for(let n=0;n<rate*.08;n++){
    const t=n/rate
    samples[(start+n)%samples.length]+=level*Math.exp(-t*96)*(.5*Math.sin(6.283*pitch*t*(1+4*t))+Math.random()-.5)
   }
  }
 }
 bed=buffer
 return bed
}
export function ambience(ctx,onTraffic) {
 const buffer=prepareRain()
 const rain=ctx.createBufferSource(),volume=ctx.createGain()
 rain.buffer=buffer;rain.loop=true
 volume.gain.value=0
 const pane=ctx.createBiquadFilter(),windowPan=ctx.createStereoPanner()
 pane.type='lowpass';pane.frequency.value=17000;pane.Q.value=-4
 windowPan.pan.value=.21
 rain.connect(volume).connect(pane).connect(windowPan).connect(ctx.destination);rain.start()
 let traffic,building,active=false
 // A second, much quieter layer of impacts on the metal sill.
 const sill=ctx.createBufferSource(),resonance=ctx.createBiquadFilter()
 sill.buffer=buffer;sill.loop=true;sill.playbackRate.value=.68
 resonance.type='bandpass';resonance.frequency.value=1260;resonance.Q.value=5
 sill.connect(resonance).connect(volume);sill.start(0,4)
 function corridor(){
  if(!active)return
  const now=ctx.currentTime,pan=ctx.createStereoPanner(),lift=Math.random()<.4
  pan.pan.value=-.64;pan.connect(volume)
  for(const [offset,hz] of lift?[[0,621],[.47,492]]:[[0,126],[.17,95],[.55,89]]){
   const o=ctx.createOscillator(),g=ctx.createGain(),start=now+offset
   o.frequency.setValueAtTime(hz,start)
   o.frequency.exponentialRampToValueAtTime(lift?hz:hz*.48,start+.36)
   g.gain.setValueAtTime(0,start);g.gain.linearRampToValueAtTime(lift?.055:.24,start+.012)
   g.gain.exponentialRampToValueAtTime(.0001,start+(lift?1.4:.38))
   o.connect(g).connect(pan);o.start(start);o.stop(start+1.5)
  }
  building=setTimeout(corridor,64000+Math.random()*78000)
 }
 function passBy(){
  if(!active)return
  onTraffic?.()
  const now=ctx.currentTime,pan=ctx.createStereoPanner(),level=ctx.createGain()
  const source=ctx.createBufferSource(),air=ctx.createBiquadFilter()
  source.buffer=buffer;air.frequency.value=510;air.Q.value=.4
  pan.pan.setValueAtTime(-.72,now);pan.pan.linearRampToValueAtTime(.83,now+6)
  level.gain.setValueAtTime(0,now);level.gain.linearRampToValueAtTime(.94,now+2.8)
  level.gain.exponentialRampToValueAtTime(.001,now+6)
  source.connect(air).connect(level).connect(pan).connect(volume)
  source.start(now,1,6.2)
  if(Math.random()<.27){
   const siren=ctx.createOscillator(),far=ctx.createGain()
   far.gain.value=.012
   for(let i=0;i<7;i++)siren.frequency.linearRampToValueAtTime((i%2?735:490)-i*9,now+i)
   siren.connect(far).connect(level);siren.start(now);siren.stop(now+6)
  }
  traffic=setTimeout(passBy,34000+Math.random()*66000)
 }
 const toggle=enabled=>{
  volume.gain.setTargetAtTime(enabled?.043:0,ctx.currentTime,.09)
  if(active===enabled)return
  active=enabled;clearTimeout(traffic);clearTimeout(building)
  if(enabled)building=setTimeout(corridor,39000+Math.random()*41000)
  if(enabled)traffic=setTimeout(passBy,21000+Math.random()*15000)
 }
 let openness=1,look=0
 toggle.look=direction=>{
  look=direction
  windowPan.pan.setTargetAtTime(Math.max(-.7,Math.min(.7,.08+.13*openness-look)),ctx.currentTime,.2)
 }
 toggle.blinds=amount=>{
  openness=amount
  const now=ctx.currentTime
  pane.frequency.setTargetAtTime(1250+15750*amount*amount,now,.12)
  toggle.look(look)
 }
 // Filter independent stretches of the stereo noise bed into a low rolling
 // wave and softer terrain echoes. Everything shares the rain mute bus.
 toggle.thunder=range=>{
  const now=ctx.currentTime
  for(const [delay,pitch,level,length] of [[0,690,1,2.9],[.31,340,.84,4.2],[1.18,155,.75,4.9]]){
   const source=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),gain=ctx.createGain()
   source.buffer=buffer
   const start=now+delay*(.8+Math.random()*.4)
   filter.type='lowpass';filter.Q.value=.6
   filter.frequency.setValueAtTime(pitch/range**.28,start)
   // Let the upper part of the crack carry on small speakers, then roll into bass.
   filter.frequency.exponentialRampToValueAtTime(delay?185:310,start+1.1)
   filter.frequency.exponentialRampToValueAtTime(65,start+length)
   const peak=level*9/range**.38
   gain.gain.setValueAtTime(0,start)
   gain.gain.linearRampToValueAtTime(peak,start+.028+delay*.23)
   gain.gain.exponentialRampToValueAtTime(peak*.38,start+length*.34)
   gain.gain.exponentialRampToValueAtTime(.0001,start+length)
   source.connect(filter).connect(gain).connect(volume)
   source.start(start,Math.random()*5,length)
  }
 }
 toggle.equipment=kind=>{
  if(!active)return
  if(kind==='knock'){
   // Three taps on wood, then an answer from the opposite wall.
   for(const delay of [0,.28,.56,1.7]){
    const t=ctx.currentTime+delay,o=ctx.createOscillator(),g=ctx.createGain(),p=ctx.createStereoPanner()
    p.pan.value=delay>1?.65:-.48
    o.frequency.setValueAtTime(delay>1?208:177,t)
    o.frequency.exponentialRampToValueAtTime(83,t+.095)
    g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.12,t+.004)
    g.gain.exponentialRampToValueAtTime(.0001,t+.17)
    o.connect(g).connect(p).connect(volume);o.start(t);o.stop(t+.18)
   }
   return
  }
  if(kind==='tick'){
   const t=ctx.currentTime,o=ctx.createOscillator(),g=ctx.createGain()
   o.frequency.setValueAtTime(1260,t);o.frequency.exponentialRampToValueAtTime(430,t+.018)
   g.gain.setValueAtTime(.048,t);g.gain.exponentialRampToValueAtTime(.0001,t+.036)
   o.connect(g).connect(volume);o.start(t);o.stop(t+.04)
   return
  }
  const ring=kind==='ring',fax=kind==='fax'
  const pan=ctx.createStereoPanner()
  pan.pan.value=ring?-.62:0;pan.connect(volume)
  for(let i=0;i<(ring?14:9);i++){
   const start=ctx.currentTime+i*(ring?.083:.125)
   const o=ctx.createOscillator(),g=ctx.createGain()
   o.frequency.value=ring?(i%2?984:738):fax?(i%3?1360:750):[442,620,520][i%3]
   g.gain.setValueAtTime(0,start);g.gain.linearRampToValueAtTime(ring?.32:.12,start+.008)
   g.gain.exponentialRampToValueAtTime(.0001,start+(ring?.32:.12))
   o.connect(g).connect(pan);o.start(start);o.stop(start+.36)
  }
 }
 return toggle
}

// A damped switch transient, with a second contact for the latching switch.
export function switchSound(ctx,kind){
 if(kind==='paper'||kind==='static'){
  const buf=ctx.createBuffer(1,Math.ceil(ctx.sampleRate*.32),ctx.sampleRate),data=buf.getChannelData(0)
  let low=0
  for(let i=0;i<data.length;i++){
   const t=i/data.length
   low+=.27*(Math.random()*2-1-low)
   data[i]=(kind==='static'?(Math.random()-.5)*.05:low*.093)*Math.sin(Math.PI*t)**2*(.6+.4*Math.cos(t*23))
  }
  const src=ctx.createBufferSource();src.buffer=buf;src.playbackRate.value=.84+.3*Math.random()
  src.connect(ctx.destination);src.start();return
 }
 if(kind==='degauss'){
  const source=ctx.createBufferSource(),buf=ctx.createBuffer(1,Math.ceil(ctx.sampleRate*.66),ctx.sampleRate)
  const data=buf.getChannelData(0)
  for(let i=0;i<data.length;i++){
   const t=i/ctx.sampleRate
   data[i]=Math.exp(-8*t)*(.054*Math.sin(6.283*t*(102-46*t))+.023*Math.sin(6.283*213*t)+(Math.random()-.5)*.032)
   if(Math.random()<.00028)data[i]+=.042*Math.exp(-3*t)
  }
  source.buffer=buf;source.connect(ctx.destination);source.start();return
 }
 if(kind==='chair'||kind==='key'||kind==='space'){
  const chair=kind==='chair',n=ctx.sampleRate,len=chair?.32:.098
  const buf=ctx.createBuffer(1,Math.ceil(n*len),n),samples=buf.getChannelData(0)
  const pitch=(chair?139:kind==='space'?307:514)*(.87+Math.random()*.24)
  for(let i=0;i<samples.length;i++){
   const t=i/n,u=t>.049?t-.049:t
   samples[i]=chair?.012*Math.sin(Math.PI*t/len)**2*Math.sin(t*6.283*pitch+3*Math.sin(t*85))*(.65+.35*Math.cos(148*t)):
    .026*Math.exp(-u*111)*(t>.049?.48:1)*(Math.sin(6.283*pitch*u)+Math.random()-.5)
  }
  const source=ctx.createBufferSource()
  source.buffer=buf;source.connect(ctx.destination);source.start();return
 }
 const power=kind==='power',dial=kind==='dial'
 const duration=power?.105:.046
 const buffer=ctx.createBuffer(1,Math.ceil(ctx.sampleRate*duration),ctx.sampleRate)
 const data=buffer.getChannelData(0)
 for(const offset of power?[0,.042]:[0]){
  const f=(power?215:dial?880:465)*(offset?1.8:1)
  for(let i=Math.floor(offset*ctx.sampleRate);i<data.length;i++){
   const t=i/ctx.sampleRate-offset
   data[i]+=(power?.082:.047)*Math.exp(-t*(power?85:148))*
    (Math.sin(6.283*f*t)+.42*Math.sin(14.32*f*t)+1.7*(Math.random()-.5))
  }
 }
 const src=ctx.createBufferSource()
 src.buffer=buffer;src.connect(ctx.destination);src.start()
}
// A small radio driver, shared across syllables. Keep the dry game sounds centred.
const receivers=new WeakMap()
function speaker(ctx){
 if(!receivers.has(ctx)){
  const high=ctx.createBiquadFilter(),low=ctx.createBiquadFilter()
  high.type='highpass';high.frequency.value=164
  low.type='lowpass';low.frequency.value=3580
  const cone=ctx.createWaveShaper(),pan=ctx.createStereoPanner()
  cone.curve=Float32Array.from({length:513},(_,i)=>Math.tanh((i-256)/128)*.58)
  high.connect(cone).connect(low).connect(pan).connect(ctx.destination)
  receivers.set(ctx,{high,pan})
 }
 const {high,pan}=receivers.get(ctx)
 pan.pan.setTargetAtTime(innerWidth/innerHeight<1.1?0:.32,ctx.currentTime,.025)
 return high
}
// A pitched carrier with two vowel resonances. Keep a dry fundamental
// so the voice carries on phone speakers even when a harmonic misses a band.
export function syllable(ctx,letter,n,t,tone=1,part='',question=false){
 const pitch=[215,245,202,261,228,193,181][n%7]*tone*(part.length===1?.95:1)
 const formants=({a:[800,1230],e:[530,1820],i:[360,2190],o:[510,940],u:[350,850]})[letter]||[660,1370]
 const voice=ctx.createOscillator(),env=ctx.createGain()
 voice.type='sawtooth'
 voice.frequency.setValueAtTime(pitch*.88,t)
 voice.frequency.linearRampToValueAtTime(pitch,t+.018)
 voice.frequency.exponentialRampToValueAtTime(pitch*(question?1.34:n%3?1.08:.76),t+.098)
 for(const frequency of formants){
  const band=ctx.createBiquadFilter()
  band.type='bandpass';band.frequency.value=frequency;band.Q.value=3
  voice.connect(band).connect(env)
 }
 const dry=ctx.createGain()
 dry.gain.value=.19;voice.connect(dry).connect(env)
 env.gain.setValueAtTime(0,t);env.gain.linearRampToValueAtTime(.16,t+.009)
 env.gain.linearRampToValueAtTime(.115,t+.058)
 env.gain.exponentialRampToValueAtTime(.0001,t+.11)
 env.connect(speaker(ctx));voice.start(t);voice.stop(t+.115)
 return voice
}
