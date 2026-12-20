import {notebook} from './notebook.js'
import {relay,evidence} from './relay.js'
import './journal.css'
import fontLicense from './Caveat-LICENSE.txt?url'

function goals(){
 return [
  [relay.paper,'Recover the printout','Search the floor by the desk or check the wastebasket.','Look down beside the chair. M missed the bin. For once, I am glad she did.'],
  [relay.card,'Find the directory card','Search the coat by the door.','Turn away from the monitor. Look for the coat beside the rack. Try the pocket.'],
  [relay.complete,'Verify the message','Open Case 06 at the terminal or use the desk phone.','Compare the reply address with the card. Which one did M have before that email arrived?'],
  [relay.ending,'Finish a mail round','Complete a round of Freeplay, Daily or Research and return to the terminal.','Reach the debrief. A perfect score is optional. I need the queue cleared, not a miracle.'],
  [relay.closed,'Find M','Open The Last Call on the terminal.','Voices can be copied. Use the number on the card you found.'],
  [false,'Case closed','M is safe. Revisit the ending at the terminal.','Three stirs. Two sugars. I missed that sound.']
 ]
}
export function goal(){return goals().find(row=>!row[0])[1]}
export function journal({speak,silence,endRadio,radioPanel,reduce,rustle}){
 const root=document.body
 const launch=document.createElement('button')
 launch.id='field-goal'
 const box=document.createElement('dialog')
 box.id='casebook'
 box.setAttribute('aria-label','Case 06 notebook')
 box.innerHTML=`<header><nav><button data-tab="quest">Quest Log</button><button data-tab="items">Inventory</button></nav><button data-close>Close &times;</button></header>
 <div class="spread"><section class="leaf"><div class="folio">NIGHT OPERATIONS <span>06 / A</span></div><div class="pages"></div></section>
 <section class="leaf"><div class="folio">FIELD NOTES <span>06 / B</span></div><div class="memo"></div>
 <footer><b>ASK SIGINT</b>
 <div class="questions"><button data-q="goal">What's next?</button><button data-q="hint">Give me a hint</button><button data-q="recap">What do we know?</button></div></footer></section></div>`
 const license=document.createElement('link')
 license.rel='license';license.href=fontLicense;license.title='Caveat font license'
 document.head.append(license)
 root.append(launch,box)
 const book=notebook(box,reduce)
 const pages=box.querySelector('.pages')
 let panel,expiry
 function dismiss(){
  clearTimeout(expiry)
  if(!panel)return
  silence()
  panel.remove()
  panel=null
 }
 function receive(reply,mood){
  dismiss()
  panel=radioPanel()
  const line=panel.querySelector('div')
  line.setAttribute('role','status')
  if(panel.showPopover){
   panel.popover='manual'
   box.append(panel)
   panel.showPopover()
  }else box.querySelector('header').append(panel)
  speak(reply,line,mood)
  expiry=setTimeout(dismiss,Math.max(6500,reply.length*95+2800))
 }
 let selected='',back=false,tab='quest',recapture=false
 const items=()=>[
  ['paper','03:12 printout',relay.paper,'The sender and reply addresses are different. The message demands a shift code.'],
  ['card','Directory card',relay.card,'Operations / Ext. 06. Shift codes stay on site.'],
  ['tape','Recovered tape',relay.tape,'Six. I dialled six. Operations told me someone had copied my voice.'],
  ['final','Final tape',relay.ending,'I cut the relay myself. They had my voice. I never asked for that code.']
 ]
 const next=()=>goals().find(row=>!row[0])
 function update(){
  launch.innerHTML='<small>'+(matchMedia('(pointer:coarse)').matches?'QUEST LOG / INVENTORY':'[J] QUEST LOG &nbsp; [I] INVENTORY')+'</small><strong>'+goal()+'</strong>'
  box.querySelector('[data-tab=items]').textContent='Inventory ('+items().filter(i=>i[2]).length+')'
 }
 function recap(){
  if(relay.closed)return 'M cut the relay to protect the shift code. We reached her on the roof. She is safe.'
  if(relay.ending)return 'The mail queue is clear. One last voice message turned up. It sounds like M.'
  if(relay.complete)return 'Operations confirmed the forgery. Whoever sent it wanted the shift code. M never sent it.'
  if(relay.both)return 'We have the message and an independent directory. Enough to check the request.'
  if(relay.paper)return 'Someone wanted a shift code in a hurry. M kept this printout. Why?'
  if(relay.card)return 'Her coat is still here. So is the card she carried on every shift.'
  return 'M never signed out. At 03:12 the relay went dark. One message got through.'
 }
 const memo=box.querySelector('.memo')
 function draw(){
  box.dataset.page=tab
  memo.innerHTML=''
  for(const b of box.querySelectorAll('[data-tab]'))b.setAttribute('aria-pressed',String(b.dataset.tab===tab))
  if(tab==='quest'){
   const rows=goals().slice(0,5)
   memo.innerHTML='<aside><small>'+(relay.closed?'FILED':'NEXT STEP')+'</small><h2>'+goal()+'</h2><p>'+next()[2]+'</p></aside>'
   pages.innerHTML='<h2>The missing operator</h2><p>M never signed out. At 03:12 the relay went dark.</p><small>'+rows.filter(r=>r[0]).length+' / 5 COMPLETE</small>'+
    rows.map(([done,title],i)=>'<div class="task '+(done?'done':goal()===title?'current':'')+'"><span>'+(done?'&#10003;':'')+'</span>'+title+'</div>').join('')
  }else{
   const list=items(),item=list.find(i=>i[0]===selected&&i[2])||list.find(i=>i[2])
   pages.innerHTML='<h2>'+(item?item[1]:'Evidence pocket')+'</h2>'
   memo.innerHTML='<div class="evidence">'+list.map(([id,label,found])=>'<button data-item="'+id+'" aria-pressed="'+(item?.[0]===id)+'" '+(found?'':'disabled')+'>'+(found?label:'&#8212; '+(id==='tape'?'Optional tape':id==='final'?'Mail queue':label))+'</button>').join('')+'</div>'
   if(!item){pages.insertAdjacentHTML('beforeend','<p>Examine a clue in the office to keep a copy here.</p>');return}
   selected=item[0]
   memo.insertAdjacentHTML('beforeend','<button data-q="item">Ask SIGINT about this</button>')
   memo.insertAdjacentHTML('beforeend','<p>'+item[3]+'</p>')
   if(['card','paper'].includes(selected)){
    pages.insertAdjacentHTML('beforeend','<div class="sample"><canvas width="1440" height="1840"></canvas></div><button data-flip>Turn over &#8635;</button>')
    const sheet=pages.querySelector('canvas')
    sheet.setAttribute('aria-label',item[1]+(back?' back':' front'))
    evidence(sheet.getContext('2d'),selected,back)
   }else pages.insertAdjacentHTML('beforeend','<div class="cassette" aria-hidden="true"><span>RELAY 06</span></div><button data-play>&#9654; Play recording</button>')
  }
 }
 function open(which='quest'){
  if(box.open||document.querySelector('#loader,dialog[open]')||window.terminal?.latest?.[0]?.phase!=='start')return
  endRadio();silence()
  recapture=!!document.pointerLockElement
  root.dataset.paused='true'
  window.dispatchEvent(new Event('shift-pause'))
  if(document.pointerLockElement)document.exitPointerLock()
  tab=which;back=false;update();draw()
  box.showModal();box.scrollTop=0;rustle("cover");book.build()
 }
 function close(){
  if(!box.open)return
  dismiss();book.clear();rustle("cover");silence();box.close();delete root.dataset.paused
  window.dispatchEvent(new CustomEvent('shift-resume',{detail:{recapture}}))
 }
 box.oncancel=e=>{e.preventDefault();close()}
 box.onclick=e=>{
  const b=e.target.closest('button')
  if(!b)return
  const d=b.dataset
  if('close' in d)return close()
  if(d.q||'play' in d){
   const comment={
    paper:'That second address is where a reply goes. M kept the printout for a reason.',
    card:'She kept this card before the message arrived. I trust the number printed here.',
    tape:'That voice fooled me too. I have heard her on this frequency for years.',
    final:relay.closed?'She shut down the relay herself. She saved us.':'I know that voice. But I would still call the number on the card.'
   }
   const reply=d.q==='item'?comment[selected]:d.q==='goal'?next()[2]:d.q==='hint'?next()[3]:d.q==='recap'?recap():items().find(i=>i[0]===selected)[3]
   receive(reply,d.q==='goal'?'plain':'quiet')
   return
  }
  if(d.tab===tab||d.item===selected&&!back)return
  dismiss()
  if(d.tab||d.item){
   const order=items().map(i=>i[0])
   const forward=d.tab?d.tab==='items':order.indexOf(d.item)>order.indexOf(selected)
   rustle('turn')
   book.turn(forward?1:-1,()=>{
    if(d.tab)tab=d.tab
    if(d.item)selected=d.item
    back=false;draw();box.scrollTop=0
   })
  }else if('flip' in d){
   dismiss();book.clear();rustle('flip')
   back=!back;draw()
   if(!reduce())pages.querySelector('.sample').animate([{transform:'perspective(800px) rotateY(88deg)'},{transform:'perspective(800px) rotateY(0deg)'}],{duration:320,easing:'ease-out'})
  }
  if(d.item||'flip' in d)box.querySelector(d.item?'[data-item="'+selected+'"]':'[data-flip]')?.focus({preventScroll:true})
 }
 launch.onclick=()=>open()
 window.addEventListener('case-notes',()=>open())
 window.addEventListener('relay-update',update)
 window.addEventListener('keydown',e=>{
  if(root.dataset.route!=='story'||e.altKey||e.ctrlKey||e.metaKey||e.repeat)return
  const key=e.key.toLowerCase()
  if(box.open){
   if(key==='escape'){e.preventDefault();close()}
   if(key==='j'||key==='i'){
    e.preventDefault()
    const target=key==='j'?'quest':'items'
    if(tab===target)close()
    else box.querySelector('[data-tab="'+target+'"]').click()
   }
   e.stopImmediatePropagation();return
  }
  if(!['j','i'].includes(key)||window.terminal?.latest?.[0]?.phase!=='start'||document.querySelector('dialog[open]'))return
  e.preventDefault();e.stopImmediatePropagation();open(key==='i'?'items':'quest')
 },true)
 update()
}
