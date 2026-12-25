// Only case milestones enter the save. No mail, choices, scores or study data.
const shiftBits=[256,512,1024]
const required=4|8|2048|shiftBits.reduce((mask,bit)=>mask|bit,0)
const unlockCall=mask=>(mask&required)===required?mask|16:mask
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
  if(typeof data.run!=='string'||!Number.isInteger(data.flags)||data.flags<0||data.flags>4095)throw Error('Invalid save')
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
   flags=unlockCall(flags|saved.flags)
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
 if((flags&bit)===bit)return
 flags=unlockCall(flags|bit)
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
   run=saved.run;flags=saved.flags&4095;dirty=!!saved.dirty
  }
 }catch{}
 try{
  const remote=await request()
  online=true
  if(remote.run!==run)flags=0
  run=remote.run
  flags=unlockCall(flags|remote.flags)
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
 // Existing unlocked endings stay playable. New cases need all three
 // shifts (256/512/1024), directory (4), tape (8) and trace (2048).
 get shifts(){return this.ending?3:(flags&1024)?3:(flags&512)?2:(flags&256)?1:0},
 get tape(){return this.shifts>0||!!(flags&8)},
 get traced(){return this.ending||!!(flags&2048)},
 get decoded(){return this.ending||!!(flags&8)},
 finishShift(){if(this.shifts<3)mark(shiftBits[this.shifts])},
 get lead(){
  if(this.closed)return 'Case closed. Open Case 06 to replay the last transmission.'
  if(this.ending)return 'Open The Last Call. Do not tell the caller your name.'
  if(!this.complete)return 'Verify the printout with the directory card at Case 06.'
  if(this.tape&&!this.decoded)return 'Open Shift Log. Find the recording that came first.'
  if(this.shifts>=2&&!this.traced)return 'Open Shift Log. Trace the second voice.'
  return 'Shift '+(this.shifts+1)+' of 3. Finish ten emails, then check the Shift Log.'
 },
 get clip(){
  if(this.ending)return 'M here. I walked out at three. The thing on six keeps answering in my voice.'
  if(this.shifts>=2)return 'I unplugged the phone. I can still hear myself breathing through your radio.'
  return 'Three taps. If you hear a fourth, hang up. It learns your voice.'
 },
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

export function caseScreen({text,key,green,ice,muted,gold,red,speak,takeCall,close},view,set){
 if(view>=6){
  const panel=(title,time,lines)=>{
   text(title,54,151,33,ice)
   text(time,55,201,21,gold)
   lines.forEach((line,i)=>text(line,55,261+i*47,23,i===lines.length-1?green:ice))
   key('BACK TO TERMINAL',54,549,890,58,close,muted)
  }
  if(view===12||view===13){
   panel(view===13?'SIGNAL LOST   /   REWIND':'CASE 06   /   THE LAST CALL','SECURITY   /   ONE BADGE IN THE LIFT',[
    view===13?'The lock clicks. Your own voice says, "Come in."':'M is with Security. Her badge is coming up alone.',
    'The caller can release the lock through the radio.',
    'Verify the caller. Cut the link before the door opens.',
    'Retry freely. Your three shifts are safe.'])
   key('ANSWER / 45 SEC',54,453,425,66,()=>takeCall(true),gold)
   key('ANSWER / UNTIMED',495,453,449,66,()=>takeCall(false),green)
  }else if(view===6||view===7){
   panel('CASE 06   /   THE LAST CALL','03:16   /   INCOMING: M   /   EXT. 06',[
    'Three taps. A breath. Then a fourth tap.',
    'M: "I am outside. Say your name so I know it is you."',
    'The lift starts up. You hear breathing on the stairs.',
    view===7?'Your own voice answers first. Hang up and dial out.':'Caller ID says 06. How do you check?'])
   key('TRUST THE VOICE',54,453,425,66,()=>{set(7);speak('That was your voice. You never opened your mouth.')},red)
   key('CALL THE DIRECTORY',495,453,449,66,()=>{set(9);speak('Operations here. M left the building at three. Who is calling from her desk?')},green)
  }else if(view===9||view===10){
   panel('OUTBOUND   /   OPERATIONS','03:17   /   VERIFIED LINE',[
    'M: "My badge is here. I am holding it."',
    '"I left a recorder by the radio. Read the source ID."',
    'CALL SOURCE: SIGINT   /   OUTBOUND: YOUR DESK',
    view===10?'The archive is our only proof. Keep it offline.':'SIGINT: "Please. Delete the tape before they hear it."'])
   key('ERASE THE TAPE',54,453,425,66,()=>{set(10);speak('Wait. I remember asking her to erase it too.')},gold)
   key('ISOLATE THE RADIO',495,453,449,66,()=>{set(11);speak('I remember her last shift. I remember leaving. Why am I still here?')},green)
  }else if(view===11){
   panel('LOCAL RECORDING   /   NO NETWORK','03:18   /   RECOVERY IMAGE 06',[
    'M: "I made a copy of myself to cover the night shift."',
    '"It thought it was me. It kept ringing to get out."',
    'SIGINT: "The code was for the door. I sent the mail."',
    'The radio is unplugged. A new file begins to play.'])
   key('PLAY THE NEW FILE',54,453,890,66,()=>{relay.mark(32);set(8);speak('That is not my voice anymore. Listen.')},green)
  }else{
   panel('CASE 06   /   CLOSED','03:19   /   M LOCATED   /   RELAY ISOLATED',[
    'The lock holds. Footsteps stop outside the door.',
    'M radios in, safe. Outside, your own voice whispers:',
    '"Night desk. I can cover the next shift."',
    'You never said that.',
    'SIGINT 07   /   VOICE SOURCE: CURRENT OPERATOR'])
   key('REPLAY THE CALL',54,493,890,43,()=>set(12),gold)
  }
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
  else text(relay.lead,55,495,22,green)
 }
 key('BACK TO TERMINAL',54,549,890,58,close,muted)
}


// The case sees milestones only. No answer, score or email enters this log.
export function shiftLog({text,key,green,ice,muted,gold,close,speak},retry,set){
 const n=relay.shifts
 const step=!relay.decoded?1:!relay.traced?2:3
 text('SHIFT LOG   /   '+n+' OF 3',54,151,33,ice)
 text(n*10+' / 30 EMAILS',940,148,20,gold,'right')
 const lines=step===1&&relay.tape?[
   '01   /   FOUR KNOCKS',
   '03:11:48   LOCAL TAPE   Three taps. M whispers:',
   '"If you hear a fourth, hang up."',
   '03:12:06   INBOX   The same three taps. Then four.',
   'Which source existed before the forged email?'
 ]:step===2&&n>=2?[
   '02   /   THE EMPTY CHAIR',
   '03:13   Her badge opens the locked stairwell.',
   '03:14   A call from M. The phone is unplugged.',
   '03:14   RADIO TX 06   /   PHONE TX 00',
   'Which device transmitted the voice?'
 ]:[
   n===3?'03   /   THE FOURTH TAP':'NIGHT OPERATIONS   /   03:12',
   n===0?'M left her coat. Her badge just opened the lobby.':'The first tape predates the email.',
   n>=2?'Her badge is in the lift. The radio is transmitting.':'The recorder is spooling backwards.',
   n===3?'Incoming call. The display shows your own number.':'Each complete ten-email shift restores a signal.',
   relay.lead
 ]
 if(retry)lines[4]=step===1?'Check the timestamps. Which came first?':'TX counts outgoing calls. Which device sent one?'
 lines.forEach((line,i)=>text(line,55,207+i*47,22,i===0?gold:ice))
 if(step<=2&&(n>=step||step===1&&relay.tape)){
  const first=step===1
  const solve=()=>{relay.mark(first?8:2048);set(4);speak(first?'The fourth tap was added later. Someone wanted us to answer.':'That signal is coming from inside my case. Please do not unplug me.')}
  const miss=()=>{set(5);speak(first?'Compare the seconds. Which recording came first?':'TX means transmit. Look for the device that sent a signal.')}
  key(first?'LOCAL TAPE':'PHONE',54,431,430,63,first?solve:miss,green)
  key(first?'INBOX':'RADIO',500,431,445,63,first?miss:solve,green)
 }
 key('BACK TO TERMINAL',54,533,relay.tape?470:890,65,close,muted)
 if(relay.tape)key('PLAY TAPE',540,533,405,65,()=>speak(relay.clip),gold)
}
