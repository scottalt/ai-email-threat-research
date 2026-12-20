// Only case milestones enter the save. No mail, choices, scores or study data.
const legacyKey='tt.office.relay.1'
let owner,key,run='initial',flags=0,dirty=false,online=false,obsolete=false
let queued=Promise.resolve(),timer,retry
const status=document.createElement('div')
status.id='case-save'
status.setAttribute('role','status')
status.hidden=true
function notify(message){
 if(document.body.dataset.route!=='story')return
 if(!status.isConnected)document.body.append(status)
 status.textContent=message
 status.hidden=false
 clearTimeout(timer)
 timer=setTimeout(()=>status.hidden=true,3200)
}
function local(){
 if(!key)return false
 try{localStorage.setItem(key,JSON.stringify({run,flags,dirty}));return true}catch{return false}
}
async function request(body){
 const headers={'x-office-owner':owner}
 if(body)headers['Content-Type']='application/json'
 const controller=new AbortController()
 const timeout=setTimeout(()=>controller.abort(),body?8000:2500)
 try{
  const response=await fetch('/api/player/mystery',{
   method:body?'POST':'GET',headers,cache:'no-store',signal:controller.signal,
   keepalive:!!body,body:body?JSON.stringify(body):undefined
  })
  if(response.status===409)obsolete=true
  if(!response.ok)throw Error('Save unavailable')
  const data=await response.json()
  if(typeof data.run!=='string'||!Number.isInteger(data.flags)||data.flags<0||data.flags>255)throw Error('Invalid save')
  return data
 }finally{clearTimeout(timeout)}
}
function queueSave(){
 clearTimeout(retry)
 queued=queued.then(async()=>{
  if(!dirty||obsolete||!owner)return
  try{
   const saved=await request({run,flags,reset:false})
   if(saved.run!==run){obsolete=true;throw Error('New case')}
   online=true
   const changed=!!(saved.flags&~flags)
   flags|=saved.flags
   dirty=flags!==saved.flags
   local()
   if(changed)window.dispatchEvent(new Event('relay-update'))
   if(!dirty)notify('Game saved')
  }catch{
   online=false
   if(obsolete){notify('Case restarted elsewhere. Reload to continue.');return}
   notify(local()?'Saved on this device. Sync pending.':'Unable to save')
   retry=setTimeout(queueSave,30000)
  }
 })
}
function mark(bit){
 if(flags&bit)return
 flags|=bit
 dirty=true
 const stored=local()
 notify(owner?'Saving...':stored?'Saved on this device':'Unable to save')
 queueSave()
 window.dispatchEvent(new Event('relay-update'))
}
export async function loadCase(id){
 if(!id)return
 owner=id
 key='tt.office.case06.'+id
 try{
  const saved=JSON.parse(localStorage.getItem(key))
  if(typeof saved?.run==='string'&&Number.isInteger(saved.flags)){
   run=saved.run;flags=saved.flags&255;dirty=!!saved.dirty
  }
 }catch{}
 try{
  const remote=await request()
  online=true
  if(remote.run!==run)flags=0
  run=remote.run
  flags|=remote.flags
  dirty=flags!==remote.flags
  local()
 }catch{online=false}
 if(dirty)queueSave()
 window.addEventListener('online',()=>{if(dirty)queueSave()})
}
export const relay={
 get started(){return !!flags},
 get briefed(){return !!(flags&64)},
 get synced(){return online&&!dirty},
 get legacy(){try{return run==='initial'&&!flags&&(Number(localStorage.getItem(legacyKey))&63)}catch{return 0}},
 importLocal(){
  const old=this.legacy
  if(!old)return
  flags=old
  mark(128)
  if(local())try{localStorage.removeItem(legacyKey)}catch{}
 },
 async reset(){
  await queued
  const fresh=await request({run,flags:128,reset:true})
  run=fresh.run;flags=fresh.flags;dirty=false;online=true;obsolete=false
  clearTimeout(retry)
  local()
  window.dispatchEvent(new Event('relay-update'))
 },
 get closed(){return !!(flags&32)},
 get tape(){return !!(flags&8)},
 get ending(){return !!(flags&16)},
 get paper(){return !!(flags&1)},
 get card(){return !!(flags&2)},
 get complete(){return !!(flags&4)},
 get both(){return (flags&3)===3},
 mark
}

export function evidence(c,kind,back){
 c.scale(2,2)
 const paper=kind==='paper'
 const ink='#252d2b',red='#9f3929',teal='#204f51'
 const rect=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h)}
 const line=(str,y,size=34,color=ink,font='bold '+size+'px monospace')=>{
  c.font=font;c.fillStyle=color;c.fillText(str,42,y,636)
 }
 rect(0,0,720,920,paper?'#eee0bd':'#e7e4ce')
 let seed=154
 const rand=()=>((seed=Math.imul(16807,seed)>>>0)/4294967296)
 for(let i=0;i<46000;i++)rect(rand()*720,rand()*920,rand()*3+1,2,i%2?'#682b0913':'#ffffff49')
 if(paper){
  for(let i=0;i<28;i++)for(const x of [12,706]){
   c.fillStyle='#5b4b3b';c.beginPath();c.arc(x,16+i*33,6,0,7);c.fill()
  }
  line('RELAY 06   /   MESSAGE COPY',60,32,red)
  rect(40,86,640,4,red)
  if(!back){
   line('03:12    PRIORITY',160,48)
   line('FROM     Night Operations',237)
   line('ops@relay.test',294,42,teal)
   line('REPLY TO',384,26,red)
   line('ops@relay-desk.test',447,45)
   rect(40,490,640,2,ink)
   line('The link is down. Send the',568)
   line('shift code by reply before',621)
   line('03:15 or we lose the feed.',674)
   line('Do not call the switchboard.',782,34,red)
  }else{
   line('Why would Operations',222,43,teal,'italic 44px Georgia')
   line('ask me not to call?',288,44,teal,'italic 44px Georgia')
   line('I kept the directory card',463,43,teal,'italic 44px Georgia')
   line('in my coat pocket.',528,43,teal,'italic 44px Georgia')
   line('M.',690,57,teal,'italic 57px Georgia')
  }
  for(let i=0;i<42;i++){
   c.save();c.translate(rand()*720,rand()*920);c.rotate(rand()*Math.PI)
   const g=c.createLinearGradient(0,-12,0,12)
   for(const [at,col] of [[0,'#71340700'],[.45,'#44220920'],[.54,'#ffffff66'],[1,'#ffffff00']])g.addColorStop(at,col)
   rect(-165,-12,330,24,g);c.restore()
  }
 }else{
  rect(0,0,720,165,teal)
  line('NIGHT OPERATIONS',74,52,'#fff4d4')
  line('STAFF DIRECTORY    /    06',130,30,'#cfdbc6')
  if(!back){
   line('CONTROL ROOM',256,33,red)
   line('ops@relay.test',333,55)
   line('EXTENSION  06',436,48,teal)
   rect(42,500,631,3,teal)
   line('Shift codes stay on site.',592)
   line('We never ask for a code',655)
   line('by email.',718)
  }else{
   line('03:13    REMINDER',261,47)
   line('Who gets the reply?',375)
   line('Check the second address.',428)
   line('Use the directory to call.',542,34,red)
   line('The printout is in the bin.',677)
   line('M.',783,46,teal,'italic 50px Georgia')
  }
  rect(0,843,720,77,teal);line('KEEP THIS CARD WITH YOU',894,29,'#fff4d4')
 }
}

export function caseScreen({text,key,rect,green,ice,muted,gold,red,speak,close},view,set){
 if(view===6||view===7){
  text('CASE 06   /   THE LAST CALL',54,154,34,ice)
  text('03:16   /   RECOVERED FROM THE MAIL QUEUE',55,202,20,gold)
  text('A voice like M says, "Send me the shift code."',55,265,25,ice)
  text('The reply goes to ops@relay-desk.test.',55,311,25,ice)
  text(view===7?'A familiar voice can be copied. Check the directory.':'How do you reach the real M?',55,374,23,view===7?gold:green)
  key('TRUST THE VOICE',54,443,425,69,()=>set(7),red)
  key('CALL THE DIRECTORY',495,443,449,69,()=>{relay.mark(32);set(8);speak("She's safe. I can hear her stirring the coffee.")},green)
  key('BACK TO TERMINAL',54,546,890,58,close,muted)
  return
 }
 if(view===8){
  text('CASE 06   /   CLOSED',54,152,36,green)
  text('03:17   /   OPERATIONS   /   EXT. 06',55,204,21,gold)
  text('M answers from the rooftop relay room. She is safe.',55,265,24,ice)
  text('Someone copied her voice and forged the email',55,311,24,ice)
  text('to steal the shift code. M cut the line to stop them.',55,348,24,ice)
  text('You called a trusted number. The code stayed private.',55,410,23,green)
  text('SIGINT   /   Three stirs. That is her.',55,476,23,gold)
  key('BACK TO TERMINAL',54,546,890,58,close,muted)
  return
 }
 const ready=relay.both
 text('CASE 06   /   THE 03:12 MESSAGE',54,161,35,ice)
 text('OPTIONAL   /   NO SCORE',55,200,19,gold)
 if(!ready){
  text(!relay.paper&&!relay.card?'Someone tried to steal the night shift code.':relay.paper?'Found the message. Where should a reply go?':'Found the directory. What happened at 03:12?',55,287,25,ice)
  text(!relay.paper&&!relay.card?'Check the wastebasket and the coat by the door.':relay.paper?'Check the coat pocket by the door.':'Check the wastebasket under the desk.',55,351,24,green)
  text('Use WASD or STAND UP. Look close and use E or tap.',55,421,22,muted)
 }else if(view===1){
  text('FROM       Night Operations  <ops@relay.test>',55,263,24,green)
  text('REPLY TO   ops@relay-desk.test',55,309,24,gold)
  text('Send your shift code by 03:15. Do not call.',55,366,25,ice)
  text('Directory   /   ops@relay.test   /   Ext. 06',55,424,23,muted)
  key('REPLY WITH CODE',54,459,427,64,()=>{set(2);speak('Check where your reply would go.')},red)
  key('CALL EXT. 06',498,459,446,64,()=>{relay.mark(4);set(3);speak('Operations never sent it. M called too. That is why we are still here.')},green)
 }else{
  text(view===3?'03:14   /   FORGERY CONFIRMED':'NO CODE SENT   /   TRY AGAIN',55,274,28,view===3?green:gold)
  text('Reply goes to relay-desk.test. Our domain is relay.test.',55,335,24,ice)
  text('M called the number on her directory card.',55,383,24,ice)
  text('Operations confirmed the request was fake.',55,431,24,ice)
  if(view===2)key('REVIEW MESSAGE',54,465,890,55,()=>set(1),gold)
  else text(relay.ending?'Recording restored. Open THE LAST CALL.':'Finish a mail round. Then open THE LAST CALL.',55,495,22,green)
 }
 key('BACK TO TERMINAL',54,549,890,58,close,muted)
}


// Only the menu reads the profile count. Never inspect Research cards or answers.
export function shiftLog({text,key,green,ice,muted,gold,close,speak},progress,archive,set){
 const final=relay.ending&&!archive
 const n=Math.min(30,Math.max(0,progress))
 text('SHIFT LOG   /   RELAY 06',54,155,36,ice)
 text('RESEARCH   '+n+' / 30',940,152,21,gold,'right')
 const lines=[
  [0,'03:11','M left her coat. Her chair was still warm.'],
  [10,'03:12','The relay went dark. One message got through.'],
  [20,'03:13','I heard M dial two digits. Then the line went dead.'],
  [30,'03:14','A copy survived. Check the bin and her coat pocket.']
 ]
 for(const [i,[at,time,line]] of lines.entries()){
  const y=211+i*48
  text(time,55,y,22,n>=at?green:muted)
  text(n>=at?line:'Signal lost   /   Research '+at,160,y,23,n>=at?ice:muted,'left',780)
 }
 const clip=final?'I cut the relay myself. They had my voice. I never asked for that code.':relay.tape?'Six. I dialled six. Operations told me someone had copied my voice.':null
 text(final?'03:16   /   M   /   FINAL RECORDING':relay.tape?'03:15   /   M   /   RECOVERED AUDIO':'RECORDER   /   NO SIGNAL',55,409,21,gold)
 if(clip){
  const split=clip.indexOf('. ',10)+1
  text(clip.slice(0,split),55,452,23,ice)
  text(clip.slice(split+1),55,489,23,ice)
  key('PLAY TAPE',637,539,305,64,()=>speak(clip),green)
 }else{
  text(relay.complete?'Finish a mail round to unlock The Last Call.':'A completed Research round restores a recording.',55,460,23,ice)
 }
 const both=relay.ending&&relay.tape
 if(both)key(final?'EARLIER TAPE':'FINAL TAPE',378,539,242,64,()=>set(final?5:4),gold)
 key('BACK TO TERMINAL',54,539,both?307:clip?559:888,64,close,muted)
}
