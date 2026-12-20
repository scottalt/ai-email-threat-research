import {relay,loadCase} from './relay.js'
import {journal} from './journal.js'
import {choosePath} from './paths.js'
const exploreOffice = new URLSearchParams(location.search).get('explore') === '1'
let mystery=false
import {notice} from './companion.js'
import {pauseMenu} from './pause.js'
import {bootOffice} from './phosphor-ui.js'
const hosted=parent!==window && new URLSearchParams(location.search).get('host')==='1'
if(!hosted){location.replace('/play?room=1&office=1');throw new Error('Office requires the game host')}
let station,warmRoom,caseReady,changing=false
if(hosted)window.terminal={draw:(data,c)=>{
 window.terminal.latest=[data,c]
 window.dispatchEvent(new Event('office-frame'))
 const audible=data.mode!=='research'&&data.sound
 if(s.ambient!==audible){
  s.ambient=s.clicks=audible
  if(!audible)silence()
  syncSound()
  window.dispatchEvent(new Event('sound-state'))
 }
 station?.draw(data,c)
}}
import './glass.css'
import {bindDevices} from './devices.js'
import {ambience,prepareRain,switchSound,syllable} from './ambient.js'
import {hardware} from './controls.js'
// This build receives only the current card from Game.
const mail=[]
const el=document.querySelector('#screen'),skip=document.querySelector('#skip'),key='tt.studio.1'
let s={name:'ROOKIE',credits:0,owned:[0],theme:0,intro:true,reduce:matchMedia('(prefers-reduced-motion: reduce)').matches,runs:0,total:0,hits:0,miss:[],best:null,mode:'Freeplay'},saved=true
const ids=list=>Array.isArray(list)&&list.every(i=>Number.isInteger(i)&&i>=0&&i<mail.length)
const modes=['Freeplay','Daily','Practice']
Object.assign(s,{lamp:true,voice:true,clicks:true,sound:false,chain:0,longest:0,perfect:false})
try{
 const raw=localStorage.getItem(key)
 const v=raw===null?{}:JSON.parse(raw)
 if(!v||typeof v!=='object'||Array.isArray(v))throw Error()
 const next={...s,...v}
 for(const k of ['credits','runs','total','hits','chain','longest'])if(!Number.isSafeInteger(next[k])||next[k]<0)throw Error()
 if(!modes.includes(next.mode)||!ids(next.miss)||!Array.isArray(next.owned)||!next.owned.every(i=>[0,1,2].includes(i))||!next.owned.includes(next.theme)||typeof next.name!=='string'||!/^[A-Z0-9_]{1,12}$/.test(next.name)||next.best!==null&&!Number.isInteger(next.best))throw Error()
 for(const mode of modes){
 const r=next[mode]
 if(r===undefined)continue
 if(!r||!ids(r.order)||!ids(r.wrong)||r.wrong.some(id=>!r.order.includes(id))||r.hits<0||new Set(r.order).size!==r.order.length||r.order.length!==(mode==='Practice'?Math.min(10,r.order.length):10)||!Number.isInteger(r.i)||r.i<0||r.i>=r.order.length||![1,2,3].includes(r.c)||!Number.isInteger(r.points)||!Number.isInteger(r.hits)||(![undefined,0,10,20,30].includes(r.delta)&&![-10,-20,-30].includes(r.delta))||r.hits+r.wrong.length!==r.i+Number(!!r.delta))throw Error()
 if(r.done&&mode!=='Practice'&&r.hits===10)next.perfect=true
 }
 next.ambient=next.ambient===true
 next.lamp=next.lamp!==false
 next.voice=next.voice!==false
 next.clicks=next.clicks!==false
 next.sound=next.sound===true
 s=next
}catch{saved=false}
if(hosted)Object.assign(s,{ambient:true,clicks:true,intro:true,reduce:matchMedia('(prefers-reduced-motion: reduce)').matches,theme:0})
function save(){if(!hosted&&saved)try{localStorage.setItem(key,JSON.stringify(s))}catch{saved=false}}
let audio,roomSound,weatherRemark=false
pauseMenu({
 sound:()=>s.ambient,
 toggleSound(){
  s.ambient=s.clicks=!s.ambient
  if(!s.ambient)silence()
  if(hosted)window.command?.('audio')
  else save()
 },
 changeAudio(paused){
  if(paused)audio?.suspend().catch(()=>{})
  else syncSound()
 }
})
document.body.addEventListener('studio-thunder',event=>{
 if(document.querySelector("#keepsake[open]")||!s.ambient||document.hidden||audio?.state!=='running')return
 roomSound?.thunder(event.detail)
 if(s.voice&&crt.on&&event.detail<1.7){
  interference=performance.now()+3200
  clickFx('static')
 }
 if(!weatherRemark&&!document.querySelector('#explore[aria-expanded=true]')&&s.voice&&page==='Title'&&crt.on&&!typing){
  weatherRemark=true
  const comment=event.detail<1.5?'That was close. I felt it in my aerial.':'Relax. That one was outside.'
  setTimeout(()=>{
   if(!document.hidden&&s.ambient&&s.voice&&page==='Title'&&crt.on&&!typing&&!s.reduce)speak(comment)
  },2400)
 }
})
document.body.addEventListener('office-sfx',({detail})=>{
 if(!s.ambient||document.hidden)return
 if(detail!=='tick')syncSound()
 roomSound?.equipment(detail)
})
let aside=0
setInterval(()=>{
 if(document.hidden||page!=='Title'||!crt.on||!s.voice||typing||s.reduce||
  matchMedia('(prefers-reduced-motion: reduce)').matches||
  document.querySelector('#explore[aria-expanded=true],#keepsake[open]'))return
 const lines=[s.lamp?'The shade throws a perfect circle on the archive.':'Lights out. Easier to see the roof relay now.',
  windowOpen?'Third window from the left. Somebody else is working late.':'I can still hear the city through those blinds.',
  'One forty-eight point ten. That was my first assignment.']
 if(aside<lines.length&&!document.querySelector('#explore[aria-expanded=true]'))speak(lines[aside++])
},105000)
let windowOpen=1,look=0,unmuteTimer,interference=0
document.body.addEventListener('look-around',e=>{
 look=({lamp:-.48,disk:-.32,cup:.39,radio:.42})[e.detail]||0
 roomSound?.look(look)
 if(look&&s.ambient&&!s.reduce)clickFx('chair')
})
window.addEventListener('keydown',e=>{
 if(!document.body.dataset.walk&&!document.body.dataset.paused&&!document.querySelector('#explore[aria-expanded=true]')&&!e.repeat&&crt.on&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&e.target.type!=='password'&&/^(Key[A-Z]|Digit[0-9]|Space|Backspace|Enter)$/.test(e.code))
  clickFx(e.code==='Space'?'space':'key')
})
document.body.addEventListener('blinds-position',e=>{
 windowOpen=e.detail
 roomSound?.blinds(windowOpen)
})
function syncSound(){
 if(document.body.dataset.paused)return
 if(!s.ambient&&!roomSound)return
 try{
  if(s.ambient&&!document.hidden){
   audio??=new AudioContext()
   if(audio.state!=='running')audio.resume().catch(()=>{})
   roomSound??=ambience(audio,()=>scene?.traffic())
   roomSound.blinds(windowOpen);roomSound.look(look)
  }
  roomSound?.(s.ambient&&!document.hidden)
 }catch{ s.ambient=false }
}
for(const event of ['click','keydown'])window.addEventListener(event,()=>{
 if(s.ambient&&audio?.state!=='running')syncSound()
},true)
document.addEventListener('visibilitychange',()=>{
 syncSound()
 if(document.hidden&&typing){
  const target=el.querySelector('.sigint')
  silence()
  if(target){target.textContent=target.dataset.line;delete target.parentElement.dataset.pulse}
 }
})
document.querySelector('#crt-power').addEventListener('click',()=>queueMicrotask(syncSound))
function clickFx(kind){
 if(!s.clicks||document.body.dataset.paused)return
 try{
  audio??=new AudioContext()
  if(audio.state!=='running')audio.resume().catch(()=>{})
  switchSound(audio,kind)
 }catch{}
}
document.body.addEventListener('paper-move',()=>clickFx('paper'))

let lineTimer
function deskLine(msg){
 const line=document.getElementById('desk-line')
 if(!line)return
 line.textContent='SIGINT / '+msg
 clearTimeout(lineTimer);lineTimer=setTimeout(()=>line.textContent='',Math.max(4200,msg.length*75+1800))
}
document.body.addEventListener('desk-story',e=>{
 const {id,msg}=e.detail
 if(page!=='Title'&&!document.body.dataset.walk)return
 const text=notice(id,msg)
 deskLine(text)
 if(document.body.hasAttribute('data-walk')){
  if(s.voice)speak(text,document.getElementById('desk-line'),id==='relay-clock'?'bright':id==='wire'||id.startsWith('relay')||id==='recorder'?'quiet':'wry')
 }else if(crt.on&&s.voice)speak(text,null,id==='cup'||id==='disk'?'wry':id.startsWith('relay')||id==='recorder'?'quiet':'plain')
})
document.body.addEventListener('desk-click',()=>clickFx('dial'))
document.body.addEventListener('footstep',()=>{
 if(!s.clicks||audio?.state!=='running')return
 const thud=audio.createOscillator(),volume=audio.createGain(),t=audio.currentTime
 thud.type='triangle'
 thud.frequency.setValueAtTime(124+Math.random()*18,t)
 thud.frequency.exponentialRampToValueAtTime(53,t+.095)
 volume.gain.setValueAtTime(.0001,t)
 volume.gain.exponentialRampToValueAtTime(.048,t+.012)
 volume.gain.exponentialRampToValueAtTime(.0001,t+.13)
 thud.connect(volume).connect(audio.destination)
 thud.start(t);thud.stop(t+.14)
})
let lastNoise=-Infinity
document.body.addEventListener('dial-static',()=>{
 if(performance.now()-lastNoise<105)return
 lastNoise=performance.now();clickFx('static')
})
function tick(freq=510){
 if(!s.sound)return
 try{
 audio??=new AudioContext()
 const o=audio.createOscillator(),g=audio.createGain(),t=audio.currentTime
 o.frequency.value=freq;g.gain.value=.035;g.gain.exponentialRampToValueAtTime(.0001,t+.075)
 o.connect(g).connect(audio.destination);o.start();o.stop(t+.08)
 }catch{}
}
const colors=['#76ffac','#ffbf66','#86ebff'],themes=['Phosphor','Amber','Ice blue']
let scene,page='intro',panel=''
const glyph={T:'vv444444',H:'hhhvhhhh',R:'uhhukihh',E:'vggugggv',A:'ehhvhhhh',M:'hrllhhhh',I:'v444444v',N:'hplljjhh',L:'gggggggv'}
let level=1
const crt=hardware(el,()=>scene,()=>s.reduce,value=>{
 level=value
 if(station){window.command?.('dial',value);return}
 const r=s[s.mode]
 if(page!=='Inbox'||r.delta)return
 r.c=value
 save()
 const row=el.querySelector('.row')
 row.firstChild.textContent='Risk ±'+value*10+' '
 for(const button of row.querySelectorAll('button')){
  button.classList.toggle('on',+button.dataset.k===value)
  button.setAttribute('aria-pressed',+button.dataset.k===value)
 }
},clickFx)
const prompt=document.querySelector('#start-pc'),power=document.querySelector('#crt-power')
let firstShift=hosted

let radioGuide,guideTimer
function endRadio(){
 clearTimeout(guideTimer)
 if(!radioGuide)return
 silence();radioGuide.remove();radioGuide=null
}
function radioPanel(){
 const guide=document.createElement('aside')
 guide.id='incoming-radio'
 guide.innerHTML='<b>SIGINT &nbsp; / &nbsp; NIGHT DESK</b><div></div><small></small>'
 return guide
}
function guideRadio(seated=false){
 if(!firstShift||(!cold&&seated))return
 endRadio()
 const touch=matchMedia('(pointer:coarse)').matches
 const guide=radioGuide=radioPanel()
 document.body.append(guide)
 const line=guide.querySelector('div')
 guide.querySelector('small').textContent=seated?(touch?'Tap the power button below the screen.':'Press Enter or click the power button.'):(touch?'Aim at an object and tap its action. Sit down to begin.':'E to use an object   /   Enter to sit down')
 const say=message=>{
  line.setAttribute('aria-label',message)
  speak(message,line,message.startsWith('M ')?'quiet':'wry')
 }
 if(seated)return say('That’s M’s desk. Let’s see what she left on the terminal.')
 say('I’m SIGINT. The voice in the radio. You’re early. Or she’s late.')
 guideTimer=setTimeout(()=>{
  if(guide===radioGuide&&!document.hidden&&!document.body.dataset.paused)
   say('M took the night shift. Her coat’s here. She isn’t. Try her computer.')
 },6100)
}
document.body.addEventListener('look-around',e=>{
 if(radioGuide&&!e.detail){if(cold)guideRadio(true);else endRadio()}
 else if(radioGuide&&e.detail)endRadio()
})
document.body.addEventListener('desk-story',endRadio,true)
window.addEventListener('keydown',e=>{
 if(!hosted||!document.body.dataset.walk||document.body.dataset.paused||e.repeat||e.ctrlKey||e.altKey||e.metaKey||e.key.toLowerCase()!=='h')return
 e.preventDefault()
 endRadio()
 const hint=station?.lead()||'Enter sits you at the computer. Press Enter again to switch it on.'
 deskLine(hint)
 if(crt.on)speak(hint)
})
let cold=true,typing,lastMessage='Radio check. Still in here.'
const syncDevices=bindDevices(document,{
 lamp(){clickFx('power');s.lamp=!s.lamp;save();refreshRoom()},
 voice(){
  clickFx('dial')
  s.voice=!s.voice
  clearTimeout(unmuteTimer)
  if(!s.voice){
   unmuteTimer=setTimeout(()=>{
    if(page==='Title'&&!document.hidden&&crt.on&&!s.voice)deskLine('Still muted. I counted every drop.')
   },60000)
   if(page==='Title')deskLine('Right. I will just read your lips.')
   silence()
   const text=el.querySelector('.sigint')
   if(text?.dataset.line){text.textContent=text.dataset.line;delete text.parentElement.dataset.pulse}
  }
  save();refreshRoom()
 },
 play(){
  if(!crt.on)return
  clickFx()
  const line=el.querySelector('.sigint')?.dataset.line||el.querySelector('.sigint')?.textContent||lastMessage
  if(!s.voice){s.voice=true;save();refreshRoom()}
  speak(line)
 }
})
function refreshRoom(){
 syncDevices({intro:page==='intro',lit:s.lamp,enabled:s.voice,powered:crt.on,hasRoom:!!scene})
 scene?.setRoom(s.lamp,s.voice)
 const toggle=el.querySelector('[data-k="voice"]')
 if(toggle)toggle.textContent='SIGINT '+(s.voice?'ON':'OFF')
 const replay=el.querySelector('[data-k="listen"]')
 if(replay){
  replay.lastChild.textContent=s.voice?' SIGINT '+String.fromCharCode(9654):' SIGINT OFF'
  replay.setAttribute('aria-label',s.voice?'Replay SIGINT':'Enable SIGINT voice and play')
 }
}

function silence(){
 document.getElementById("rx-message").hidden=true
 if(typing){
  cancelAnimationFrame(typing.frame)
  for(const source of typing.sources)source.stop()
  typing=null
 }
 delete document.getElementById("rx-message").parentElement.dataset.pulse
 document.querySelector("#caption").textContent=""
 scene?.speak(0)
}
function speak(line,radio=null,mood='plain'){
 silence()
 if(!crt.on&&!radio)return
 if(mood==='plain'&&/\bM\b|her last tape|03:12/.test(line))mood='quiet'
 lastMessage=line
 const target=radio||el.querySelector('.sigint')||document.getElementById('rx-message')
 if(target.id==='rx-message'){
  target.hidden=false
  clearTimeout(target.expiry)
  target.expiry=setTimeout(()=>target.hidden=true,Math.max(4200,line.length*75+2100))
 }
 const still=s.reduce||matchMedia('(prefers-reduced-motion: reduce)').matches
 target.dataset.mood=mood
 target.dataset.line=line
 target.setAttribute('aria-label','SIGINT: '+line)
 const caption=document.querySelector('#caption')
 const show=text=>{
  target.textContent=target.id==='desk-line'?'SIGINT / '+text:text
  if(!radio&&page==='Title')caption.textContent='SIGINT  /  '+text
 }
 show('')
 if(still)show(line)
 if(s.voice&&(!hosted||s.ambient)){
  try{audio??=new AudioContext()}catch{}
 }
 // Build one score for the audio, typewriter and receiver. Each group
 // starts with a voiced attack and the remaining letters follow that beat.
 const response=page==='Inbox'?s[s.mode]?.delta:0
 const uneasy=/relay|October|test tone|taps|quiet|outside/i.test(line)
 const [tone,tempo]=({bright:[1.12,.91],wry:[1.025,.97],soft:[.94,1.07],quiet:[.83,1.16]})[mood]||
  [response>0?1.085:response<0?.89:uneasy?.84:1,uneasy?1.25:response>0?.91:response<0?1.14:1]
 const run=typing={sources:[],frame:0}
 function begin(ctx){
  if(typing!==run)return
  const wall=performance.now(),start=ctx?ctx.currentTime+.065:0
  const events=[]
  let time=0,index=0,beat=0
  for(const part of line.match(/[a-z0-9']{1,3}|./gi)||[]){
   const voiced=/[a-z0-9]/i.test(part)
   const duration=mood==='wry'&&part==='.'?.36:voiced?tempo*[.119,.099,.133,.108][beat%4]:/[.!?]/.test(part)?.215:part===','?.15:.047
   if(voiced){
    beat++
    const vowel=part.toLowerCase().match(/[aeiou]/)?.[0]||part[0]
    if(ctx)run.sources.push(syllable(ctx,vowel,beat,start+time,tone*(mood==='wry'&&beat%5===0?1.12:1)*(performance.now()<interference&&beat%3===0?.79:1),part,/[?]/.test(line[index+part.length]||'')))
   }
   for(let j=0;j<part.length;j++)events.push({at:time+j*duration/part.length,end:++index,pulse:voiced?beat:0})
   time+=duration
  }
  let cursor=0
  function update(){
   if(typing!==run)return
   if(!target.isConnected||(!crt.on&&!radio)||document.hidden){silence();show(line);return}
   const stamp=ctx?.getOutputTimestamp?.()
   const audible=stamp?.contextTime||ctx?.currentTime
   const elapsed=ctx&&ctx.state==='running'?audible-start:(performance.now()-wall)/1000-.065
   let event
   while(cursor<events.length&&events[cursor].at<=elapsed)event=events[cursor++]
   if(event&&!still){
    show(line.slice(0,event.end))
    scene?.speak(event.pulse,mood)
    if(event.pulse)target.parentElement.dataset.pulse=event.pulse%3
    else delete target.parentElement.dataset.pulse
   }
   if(elapsed>=time){
    show(line);delete target.parentElement.dataset.pulse;scene?.speak(0);typing=null;return
   }
   run.frame=requestAnimationFrame(update)
  }
  update()
 }
 if(s.voice&&(!hosted||s.ambient)&&audio&&audio.state!=='running'){
  Promise.race([audio.resume(),new Promise(resolve=>setTimeout(resolve,350))])
   .then(()=>begin(audio.state==='running'?audio:null),()=>begin(null))
 }else begin(s.voice&&(!hosted||s.ambient)?audio:null)
}

function standby(){
 const waiting=cold&&page==='Title'
 document.body.classList.toggle('standby',waiting)
 prompt.hidden=!waiting
}
prompt.onclick=()=>power.click()
power.addEventListener('click',()=>{
 station?.power()
 refreshRoom()
 if(!crt.on){endRadio();silence();const text=el.querySelector('.sigint');if(text?.dataset.line){text.textContent=text.dataset.line;delete text.parentElement.dataset.pulse}}
 else if(!cold&&page==='Title')speak('Back online. Again.')
 if(cold&&crt.on){
  cold=false;standby()
  if(hosted&&firstShift){
   endRadio()
   if(innerWidth/innerHeight<1.1){
    const hint=document.createElement('aside')
    hint.id='incoming-radio'
    hint.innerHTML='<b>SIGINT &nbsp; / &nbsp; NIGHT SHIFT</b><div>Read each email. Set your confidence, then choose PHISHING or LEGIT.</div><small>Tap PRESS ENTER to open the terminal.</small>'
    radioGuide=hint
    document.body.append(hint)
   }
  }
  speak(hosted&&firstShift?'M was our night operator. She never signed out. Open the terminal.':s.chain>=5?'Still on a '+s.chain+' streak. No pressure.':s.perfect?'That perfect ten? I kept the tape.':s.runs?'You again. Miss me?':'SIGINT online. Oh, good. A human.')
  el.querySelector('[data-k=enter]')?.focus({preventScroll:true})
 }
})
function logo(){
let path=''
for(const [j,word] of ['THREAT','TERMINAL'].entries()){
 const w=48/word.length
 Array.from(word).forEach((ch,i)=>Array.from(glyph[ch]).forEach((n,y)=>{
 for(let x=0;x<5;x++)if(parseInt(n,32)&(16>>x))path+='M'+(i*w+x*w/6)+' '+(y+j*10)+'h'+(w/6+.01)+'v1.02h-'+(w/6+.01)+'Z'
 }))
}
return '<svg role="img" aria-label="Threat Terminal" viewBox="0 0 47 19"><defs><linearGradient id="phosphor" x2="0" y2="1"><stop stop-color="#e0fff2"/><stop offset=".29" stop-color="currentColor"/><stop offset=".54" stop-color="currentColor"/><stop offset=".55" stop-color="#ebfff9"/><stop offset=".86" stop-color="currentColor"/><stop offset="1" stop-color="currentColor" stop-opacity=".8"/></linearGradient></defs><path fill="currentColor" opacity=".25" transform="translate(0 .78)" d="'+path+'"/><path fill="url(#phosphor)" d="'+path+'"/></svg>'
}
const art=`<svg aria-hidden="true" viewBox="0 0 44 22" fill="currentColor"><path d="M6 4h32v16H6zM8 6v12h28V6z" fill-rule="evenodd"/><path stroke="currentColor" fill="none" stroke-width="1.6" d="M7 5l15 10L37 5M7 19l10-8m10 0 10 8"/><path fill="var(--a)" stroke="#081910" d="M17 1h10v2h2v9h-3v4h-8v-4h-3V3h2z"/><path fill="#081910" d="M17 6h4v4h-4zm6 0h4v4h-4zm-2 4h2v2h-2zm-1 4h1v2h-1zm3 0h1v2h-1z"/><path d="M0 8h4v1H0zm2 4h2v1H2zm38-2h4v1h-4zm0 4h2v1h-2z"/></svg>`
const btn=(k,t=k,on=false)=>`<button data-k="${k}" class="${on?'on':''}">${t}</button>`
const date=()=>new Date().toISOString().slice(0,10)
function start(mode,replay=false){
 s.mode=mode
 if(replay||!s[mode]||mode==='Daily'&&s.Daily.done&&s.Daily.date!==date()){
 let seed=+date().replaceAll('-','')
 function shuffle(a){
 for(let i=a.length-1;i;i--){
 const random=mode==='Daily'?(seed=seed*16807%2147483647)/2147483647:Math.random()
 const j=Math.floor(random*(i+1));[a[i],a[j]]=[a[j],a[i]]
 }
 return a
 }
 const pool=mail.map((_,i)=>i)
 const order=mode==='Practice'?shuffle([...new Set(s.miss)].slice(0,10)):shuffle([0,1].flatMap(b=>shuffle(pool.filter(i=>mail[i][6]===b)).slice(0,5)))
 if(!order.length)return go('Dashboard')
 s[mode]={order,date:date(),i:0,c:level,points:0,hits:0,wrong:[]}
 }
 go(s[mode].done?'Debrief':'Inbox')
}
function go(to){page=to;panel='';save();render(true)}
function radioLine(r){
 const drill=s.mode==='Practice'
 if(!r.delta){
  if(!r.i)return drill?'I saved the tricky ones. Take your time.':s.mode==='Daily'?'Daily dispatch. One shot at this.':'Inbox live. I brought the static.'
  if(r.i===5)return 'Halfway. Still with me?'
  return ['Standing by.','Your call.','Channel clear.','Still listening.'][r.i%4]
 }
 if(drill)return r.delta>0?'Got it this time. Filed.':'Keep that one on the board.'
 if(r.delta>0){
  if(s.chain===3)return 'Three straight. Getting comfortable?'
  if(s.chain>=5&&s.chain%5===0)return s.chain+' in a row. I checked twice.'
  if(r.c===3)return 'You sounded sure. You were right.'
  return ['Nice catch. I saw nothing.','Right again. How inconvenient.','Clean call. Logging it.','Correct. I checked twice.'][(s.runs+r.i)%4]
 }
 if(r.c===3)return 'Bold call. Time to check the evidence.'
 return ['That one got through. Reset.','Ouch. Still on your side.','Logged. We keep going.','One for the archives.'][(s.runs+r.i)%4]
}
function render(incoming=false){
 if(typing)silence()
 document.getElementById('rx-message').hidden=true
 document.body.style.setProperty('--g',colors[s.theme])
 document.body.style.setProperty('--a',s.theme===1?'#9cffe6':'#ffc262')
 document.body.classList.toggle('reduce',s.reduce)
 if(page==='Inbox'&&!s[s.mode].delta)level=s[s.mode].c
 crt.sync(page==='intro',level)
 standby()
 syncDevices({intro:page==='intro',lit:s.lamp,enabled:s.voice,powered:crt.on,hasRoom:!!scene})
 skip.hidden=page!=='intro'
 if(page==='intro'){el.querySelector('.raster').innerHTML='';return}
 if(page==='Title'){el.querySelector('.raster').innerHTML=`<section class="title boot"><small>★ &nbsp; MAIL DEFENSE ARCADE &nbsp; ★</small><div style="width:min(40cqw,38cqh)">${art.replace('<svg','<svg style="width:100%"')}</div>${logo()}${btn('enter','▶ PRESS ENTER',true)}<small class="sigint">Click to start</small></section>`;return}
 let line=''
 let r=s[s.mode],body='',controls='',heading=page,stats=`${s.hits} / ${s.total} correct · ${s.runs} rounds · Best ${s.best??'—'} pts`
 const resume=r&&!r.done?s.mode:s.Freeplay&&!s.Freeplay.done?'Freeplay':null
 const practice=s.mode==='Practice',n=r?.order.length
 const badges=[s.runs&&'First shift',s.longest>=5&&'Sharp eye',s.perfect&&'Clean sweep'].filter(Boolean)
 const drill=s.miss.length||s.Practice&&!s.Practice.done?btn('Practice',s.Practice&&!s.Practice.done?'Resume practice':'Practice misses'):''
 const mistakes=ids=>[...new Set(ids)].map(i=>`<h2>${mail[i][2]}</h2><b>${mail[i][6]?'MISSED PHISH':'FALSE ALARM'}</b><p>${mail[i][7]}</p>`).join('')||'No mistakes recorded.'
 switch(page){
 case 'Dashboard':
 body=`<div class="hero">${art}<div><small>OPERATOR / ${s.name}</small><h1>Command desk</h1>${btn('continue',resume?'▶ Resume '+resume+' · '+(s[resume].i+1)+'/'+s[resume].order.length:'▶ Start Freeplay',true)}</div></div><div class="record">${s.total?Math.round(s.hits/s.total*100)+"% accuracy":"No calls"} · ${s.chain} streak · ★ ${badges.length}/3</div><div class="menu">${['Modes','Intel','Profile','Inventory','Shop','Settings','Field guide','Title'].map((x,i)=>btn(x,'0'+(i+1)+' / '+x)).join('')}</div>`;break
 case 'Modes':body=drill+['Freeplay','Daily'].map((x,i)=>`<h1>${x}</h1><p>${i?'Shared shuffle · '+date()+' UTC':'Random shuffle · Unlimited practice'}</p>${btn(x,s[x]&&(!i||!s[x].done||s[x].date===date())?(s[x].done?'View results':'Resume round'):'Start '+x)}<br>`).join('');break
 case 'Inbox':{
 line=radioLine(r)
 const [from,address,title,text,label,url,bad,why]=mail[r.order[r.i]]
 heading=s.mode+' '+(r.i+1)+'/'+n+(practice?'':' · '+r.points+' pts')
 body=`<small>TRUSTED / northstar.example</small><h2>${title}</h2>${from} &lt;${address}&gt; ${btn('h','Headers [H]',panel==='h')}
 ${panel==='h'?'<aside>To: alex@northstar.example<br>Reply-To: '+(from==='Payroll'?'transfer@pay-desk.example':address)+'<br>SPF / DKIM pass for '+address.split('@')[1]+'</aside>':''}
 ${r.delta?`<h2><b>${r.delta>0?'CORRECT':'INCORRECT'}${practice?'':' '+(r.delta>0?'+':'')+r.delta}</b> / ${bad?'PHISHING':'LEGIT'}</h2><p>${why}</p>`:`<p>${text}</p>${url?btn('i',label+' ↗ Inspect [I]',panel==='i'):''}${panel==='i'?'<aside>https://'+url+'</aside>':''}`}`
 controls=r.delta?btn('enter',r.i===n-1?'Debrief [Enter]':'Next email [Enter]',true):`<div class="row" ${practice?"hidden":""}>Risk ±${r.c*10} ${['Guess','Likely','Certain'].map((x,i)=>btn(i+1,x+' '+(i+1)+'×',r.c===i+1)).join('')}</div><nav>${btn('p','[P] Phishing')}${btn('l','[L] Legit')}</nav>`
 break}
 case 'Debrief':{
 line=r.hits===n?'Perfect. Checking my math.':r.hits>=7?'Not bad. I ran the numbers twice.':'Still here. So am I.'
 const missed=r.wrong.filter(i=>mail[i][6]).length
 const bars=[1,0].map(b=>{
 const count=r.order.filter(i=>mail[i][6]===b).length
 const right=count-(b?missed:r.wrong.length-missed)
 return count?`<div class="meter">${b?'Phish':'Legit'} <span style="--fill:${100*right/count}%"></span> ${right}/${count}</div>`:''
 }).join('')
 body=`<h1>${r.hits}/${n} correct ${practice?'':'· '+r.points+' pts'}</h1>${bars}<p>${practice?'Practice · Unscored':'+'+r.hits*5+' CR · '+badges.join(' / ')}</p>${drill} ${practice||s.mode==='Daily'?'':btn('again','Replay Freeplay',true)} ${btn('Modes')}<h2>${missed} missed · ${r.wrong.length-missed} false alarms</h2>${mistakes(r.wrong)}`
 break}
 case 'Intel':body='<h1>Local record</h1>'+stats+'<p>Best streak '+s.longest+' · '+(badges.join(' / ')||'No badges yet')+'</p>'+drill+'<h2>Latest misses</h2>'+mistakes(s.miss);break
 case 'Profile':body=`<h1>Callsign / ${s.name}</h1><form><input aria-label="Callsign" maxlength=12 required pattern="[A-Za-z0-9_]{1,12}" value="${s.name}"> <button>Save</button></form><p>1–12 letters, numbers or underscores</p>${stats}`;break
 case 'Inventory':case 'Shop':body='<h1>Display themes</h1>Earn 5 CR per correct call.'+themes.map((x,i)=>page==='Inventory'&&!s.owned.includes(i)?'':`<p style="color:${colors[i]}">▰▰▰ ${x} ${s.theme===i?'✓ Active':s.owned.includes(i)?btn('equip'+i,'Equip'):s.credits>=25?btn('buy'+i,'Buy · 25 CR'):'25 CR'}</p>`).join('')+btn(page==='Shop'?'Inventory':'Shop');break
 case 'Settings':line='Radio check. Still in here.';body=`<h1>Sound & display</h1>${btn('voice','SIGINT '+(s.voice?'ON':'OFF'))} ${btn('clicks','Buttons '+(s.clicks?'ON':'OFF'))} ${btn('ambient','Rain & thunder '+(s.ambient?'ON':'OFF'))} ${btn('sound','Game tones '+(s.sound?'ON':'OFF'))} ${btn('intro','Opening scene '+(s.intro?'ON':'OFF'))} ${btn('reduce','Reduced motion '+(s.reduce?'ON':'OFF'))}<p>Reduced motion skips the intro and stops lightning, thunder, rain movement and screen motion.</p>${btn('replay','Return to title'+(s.reduce?'':' with intro'))}`;break
 case 'Field guide':body='<h1>Read the domain first</h1><p>Northstar uses northstar.example and its subdomains. Inspect links [I] and headers [H]. Compare Reply-To with From. A signature can pass for a lookalike domain.</p><p>Watch for requests for codes or payment changes, even from familiar senders.</p>Choose confidence [1–3], then phishing [P] or legit [L]. Gain or lose 10 × confidence. Enter advances. Esc returns to the desk.<p>Each round draws 10 of 30 fictional emails. Daily changes at midnight UTC. Practice clears misses without rewards. Earn badges for finishing a round, five straight correct calls and a perfect round. Links never open. Progress stays on this device.</p>';break
 }
 const radio=line?`<div class="radio"><button data-k="listen" aria-label="${s.voice?'Replay SIGINT':'Enable SIGINT voice and play'}"><i aria-hidden="true"></i> SIGINT ${s.voice?'&#9654;':'OFF'}</button><span class="sigint">${line}</span></div>`:''
 el.querySelector('.raster').innerHTML=`<section><header><strong>TT / ${heading.toUpperCase()}</strong><b>${s.credits} CR</b></header>${radio}<article>${body}</article>${controls}<footer>${page==='Dashboard'?'THREAT TERMINAL':btn('Dashboard','← Desk [Esc]')}<span>● ${saved?'LOCAL':'UNSAVED'}</span></footer></section>`
 if(line&&incoming&&page!=='Settings')speak(line)
 if(panel)el.querySelector('aside')?.scrollIntoView({block:'nearest'})
}
function title(){scene?.setView('title',true);go('Title')}
function intro(){if(crt.on){cold=true;power.click()}if(!scene||s.reduce)return title();go('intro');scene.setView('intro')}
function act(k){
 if(!crt.on)return
 if(k!=='clicks'&&!['1','2','3'].includes(k))clickFx()
 const r=s[s.mode]
 if(page==='intro')return title()
 if(page==='Title'&&hosted){
  if(!scene){
   endRadio()
   if(mystery)relay.mark(64)
   return window.command?.('reader')
  }
  endRadio();silence();page='Workstation';scene.setView('app',s.reduce||innerWidth/innerHeight<=1.1)
  station=bootOffice({scene,el,speak,silence,crt,clickFx,reduced:s.reduce,firstShift,mystery,changeShift})
  if(window.terminal.latest)station.draw(...window.terminal.latest)
  return
 }
 if(page==='Title'){scene?.setView('app',s.reduce);return go('Dashboard')}
 if(k==='Title')return title()
 if(k==='replay')return intro()
 if(k==='continue')return r&&!r.done?start(s.mode):start('Freeplay',!!s.Freeplay?.done)
 if(k==='again')return start(s.mode,true)
 if(modes.includes(k))return start(k,k==='Practice'&&s.Practice?.done)
 if(k==='listen'){
  const line=el.querySelector('.sigint').dataset.line||el.querySelector('.sigint').textContent
  if(!s.voice){s.voice=true;save();render();refreshRoom()}
  speak(line);return
 }
 if(k==='voice'){s.voice=!s.voice;save();render();refreshRoom();if(s.voice)speak('Radio check. Still in here.');return}
 else if(k==='clicks'){s.clicks=!s.clicks;clickFx()}
 else if(k==='ambient'){s.ambient=!s.ambient;syncSound()}
 else if(k==='sound'){s.sound=!s.sound;tick()}
 else if(k==='intro'||k==='reduce')s[k]=!s[k]
 else if(k.startsWith('buy')){s.owned.push(+k.at(-1));s.credits-=25}
 else if(k.startsWith('equip'))s.theme=+k.at(-1)
 else if(page==='Inbox'&&k!=='Dashboard'){
 if(k==='h'||k==='i')panel=panel===k?'':k
 else if(k==='enter'&&r.delta){
 if(r.i===r.order.length-1){r.done=true;if(s.mode==="Practice")return go("Debrief");if(r.hits===10)s.perfect=true;s.runs++;s.best=Math.max(s.best??-300,r.points);return go('Debrief')}
 r.i++;r.delta=0;r.c=level;panel=''
 }else if(!r.delta&&+k)return crt.set(+k)
 else if(!r.delta&&(k==='p'||k==='l')){
 const id=r.order[r.i],hit=mail[id][6]===+(k==='p')
 r.delta=r.c*(hit?10:-10);panel='';tick(hit?720:205)
 if(s.mode==='Practice'){
 if(hit){r.hits++;s.miss=s.miss.filter(x=>x!==id)}else r.wrong.push(id)
 save();return render(true)
 }
 r.points+=r.delta;s.total++;s.chain=hit?s.chain+1:0;s.longest=Math.max(s.chain,s.longest)
 if(hit){r.hits++;s.hits++;s.credits+=5}
 else{r.wrong.push(id);s.miss=[id,...s.miss.filter(x=>x!==id)]}
 }
 }else return go(k)
 save();render(page==='Inbox'&&(k==='p'||k==='l'||(k==='enter'&&r.i===5)))
}
el.onsubmit=e=>{clickFx();e.preventDefault();if(!crt.on)return;s.name=e.target.querySelector('input').value.toUpperCase();go('Dashboard')}
el.onclick=e=>{const k=e.target.closest('[data-k]')?.dataset.k;if(k||page==='Title')act(k)}
skip.onclick=()=>{clickFx();title()}
window.addEventListener('keydown',e=>{
 if(document.getElementById('paths')||!mystery||!scene||e.repeat||e.ctrlKey||e.metaKey||e.altKey||document.body.dataset.walk||document.querySelector('#loader,#keepsake[open]')||e.target.closest?.('input,textarea,dialog'))return
 if(!['KeyW','KeyA','KeyS','KeyD'].includes(e.code))return
 if(page!=='Title'&&!(station&&window.terminal?.latest?.[0]?.phase==='start'))return
 const explore=document.querySelector('#explore')
 if(explore?.getAttribute('aria-expanded')==='true'){
  const resume=document.querySelector('#desk-tools nav button')
  if(!resume)return
  resume.click()
 }else if(station)window.dispatchEvent(new Event('leave-seat'))
 else document.getElementById('walk-office')?.click()
 if(document.body.dataset.walk){
  e.preventDefault()
  window.dispatchEvent(new CustomEvent('walk-key',{detail:e.key.toLowerCase()}))
 }
},true)
window.onkeydown=e=>{
 if(station||document.getElementById('paths'))return
 if(document.querySelector('#explore[aria-expanded="true"]')){
  if(e.key==='Escape')document.getElementById('explore').click()
  if(!e.target.closest?.('#desk-tools')&&e.key==='Enter')e.preventDefault()
  return
 }
 if(e.target.closest?.('#desk-tools')||document.getElementById('loader')||document.getElementById('keepsake')?.open)return
 if(!e.repeat&&e.key==='Enter'&&cold){
  e.preventDefault()
  if(page==='intro')title()
  else if(page==='Title')power.click()
  return
 }
 if(!crt.on)return
 if(e.altKey||e.ctrlKey||e.metaKey)return
 if(e.repeat){if(e.key==='Enter')e.preventDefault();return}
 if(e.key==='Escape'&&!['Title','intro'].includes(page))return go('Dashboard')
 if(e.target.matches('input')||e.target.matches('button')&&e.key==='Enter')return
 let k=e.key.toLowerCase()
 if(page==='intro'&&k==='enter')return title()
 if(/^(enter|[123phil])$/.test(k)&&el.querySelector('[data-k="'+k+'"]')){e.preventDefault();act(k)}
}
window.addEventListener('studio-ready',()=>{if(page==='intro')go('Title')})
const loader=document.getElementById('loader')
const entry=new URLSearchParams(location.search).has('entry')
const main=document.querySelector('main')
document.body.classList.toggle('entry',entry)
document.body.classList.toggle('reduce',s.reduce)
loader.querySelectorAll('.emblem').forEach(node=>node.innerHTML=art)
const signal=loader.querySelector('.signal')
function progress(text,amount){
 if(hosted){
  document.body.dataset.bootText=text
  document.body.dataset.bootAmount=amount
  parent.dispatchEvent(new Event('office-progress'))
 }
 loader.querySelector('.startup span').textContent=signal.textContent=text
 loader.style.setProperty('--progress',amount+'%')
}
const launch=loader.querySelector('#launch')
const briefing=loader.querySelector('#briefing')
const startRequested=new Promise(resolve=>{
 launch.onclick=()=>{
  launch.disabled=true
  launch.textContent='Starting...'
  resolve()
 }
})
function explain(title,text){
 briefing.querySelector('h2').textContent=title
 briefing.querySelector('p').textContent=text
 briefing.showModal()
}
loader.querySelector('#instructions').onclick=()=>explain('How it works','Read each email and inspect the sender and link destinations. Choose your confidence, then mark the email as phishing or legitimate. Higher confidence puts more points at stake. After each call, SIGINT explains what gave the message away.')
loader.querySelector('#about-study').onclick=()=>explain('About the research','Threat Terminal studies how people recognize AI-generated phishing. Which clues do you trust when the spelling and grammar look right? This preview uses practice emails. Your answers stay on this device and are excluded from the study.')
try{
 const paint=()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))
 progress('Loading the workstation',15)
 const writing=document.fonts.load('600 24px Field').catch(()=>{})
 const workstation=import('./scene.js')
 await paint()
 try{prepareRain()}catch{}
 progress('Preparing the desk',24)
 const {createScene}=await workstation
 progress('Building the room',35)
 await paint()
 scene=createScene(document.querySelector('canvas'),el)
 progress('Loading textures and reflections',44)
 await scene.prepare(text=>progress(text,text.startsWith('Setting')?53:61))
 progress('Calibrating the monitor',68)
 await paint()
 await scene.prepareDisplay()
 await Promise.race([writing,new Promise(resolve=>setTimeout(resolve,300))])
}catch(error){
 console.warn('Using compact display',error)
 scene?.dispose();scene=null;document.body.classList.add('flat')
}
refreshRoom()
progress(scene?'Workstation ready':'Compact display ready',98)
if(entry){
 if(scene){
  el.querySelector('.raster').innerHTML='<div class="station">'+art+'<strong>INCOMING MAIL</strong><small>10 MESSAGES WAITING</small></div>'
  scene.setHardware(true,1)
  scene.setView('title',true)
 }
 await startRequested
 if(briefing.open)briefing.close()
 document.body.classList.remove('entry')
 el.querySelector('.raster').replaceChildren()
 scene?.setHardware(false,1)
 scene?.resize()
}
if(hosted&&scene&&new URLSearchParams(location.search).has('access')&&!window.terminal.latest){
 loader.remove()
 document.body.dataset.access=''
 scene.setHardware(true,1)
 scene.setView('access',true)
 progress('Sign in',100)
 const lost=()=>{
  el.removeAttribute('data-access-ready')
  parent.dispatchEvent(new Event('office-glass'))
  window.command?.('reader')
 }
 const canvas=document.querySelector('canvas')
 canvas.addEventListener('webglcontextlost',lost,{once:true})
 await new Promise(resolve=>window.addEventListener('office-frame',resolve,{once:true}))
 canvas.removeEventListener('webglcontextlost',lost)
 delete document.body.dataset.access
 scene.setHardware(false,1)
}
function setupShift(){
 firstShift=mystery&&!relay.briefed
 if(mystery)relay.mark(128)
 if(mystery&&!document.getElementById("casebook"))journal({speak,silence,endRadio,radioPanel,reduce:()=>s.reduce||matchMedia('(prefers-reduced-motion: reduce)').matches,
  rustle(kind){
   if(!s.clicks||document.hidden)return
   try{
    audio??=new AudioContext()
    if(audio.state!=='running')audio.resume().catch(()=>{})
    switchSound(audio,'paper')
    if(kind==='cover')switchSound(audio,'key')
    if(kind==='turn')setTimeout(()=>{if(s.clicks&&!document.hidden)switchSound(audio,'paper')},270)
   }catch{}
  }
 })
}
function readCase(){
 return caseReady??=loadCase(window.terminal.latest[0].owner)
}
// Keep the canvas, game bridge and input listeners alive across shifts.
async function changeShift(explore){
 if(changing||window.terminal.latest?.[0]?.phase!=='start')return
 changing=true
 const wait=document.createElement('dialog')
 wait.id='office-wait'
 wait.textContent='Checking case progress...'
 try{
  if(explore){
   document.body.append(wait)
   wait.showModal()
   await readCase()
   if(!wait.open)return
   wait.close()
   if(!await choosePath())return
   await warmRoom
  }
  endRadio()
  silence()
  mystery=explore
  document.body.dataset.route=mystery?'story':'desk'
  setupShift()
  station.shift(mystery,firstShift)
  if(mystery){
   window.dispatchEvent(new Event('leave-seat'))
   if(document.body.dataset.walk)guideRadio()
  }
 }finally{
  wait.remove()
  document.getElementById('shift-transition')?.remove()
  changing=false
 }
}
const resumeShift = new URLSearchParams(location.search).get('resume')
if(hosted&&scene){
 // Wait for the first signed-in frame. Idle callbacks can still run heavy
 // geometry and shader work between keystrokes in the parent login form.
 warmRoom=new Promise(resolve=>scene.preloadOffice(()=>{},resolve))
 if(resumeShift==='story'||exploreOffice){
  if(!window.terminal.latest)await new Promise(resolve=>window.addEventListener('office-frame',resolve,{once:true}))
  await readCase()
 }
 scene.setView('title',true)
 loader.remove()
 if(exploreOffice){
  progress('Office options',100)
  mystery=await choosePath()
 }else{
  mystery=resumeShift==='story'
  document.body.dataset.route=mystery?'story':'desk'
 }
 if(mystery&&exploreOffice)await warmRoom
 scene.beginShift()
 setupShift()
}
main.inert=false
if(hosted)document.querySelector('canvas').addEventListener('webglcontextlost',()=>window.command?.('reader'))
if(hosted&&!scene){
 loader.remove();window.command?.('reader')
}else if(hosted&&(!mystery||resumeShift==='story')){
 loader.remove();go('Title')
 if(!crt.on)power.click()
 act('enter')
}else if(scene && !entry && !new URLSearchParams(location.search).has('seated')){
 progress('Entering the office...',100)
 go('Title')
 document.getElementById('walk-office')?.click()
 loader.remove()
 if(document.body.dataset.walk)guideRadio()
}else{
 loader.remove()
 if(s.intro)intro();else title()
}

if(hosted&&scene){
 scene.endShift()
 progress('Workstation ready',100)
 await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))
 document.getElementById('shift-transition')?.remove()
}
