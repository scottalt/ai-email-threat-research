// A stereo rain bed with individual resonant drops, synthesized once per session.
export function ambience(ctx) {
 const rate=ctx.sampleRate, buffer=ctx.createBuffer(2,rate*11,rate)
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
 toggle.blinds=amount=>pane.frequency.setTargetAtTime(1600+15400*amount,ctx.currentTime,.08)
 toggle.dispose=()=>{
  toggle(false)
  rain.stop()
  sill.stop()
  volume.disconnect()
 }
 return toggle
}

// Studio's mechanical switch transient.
export function switchSound(ctx,kind){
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
