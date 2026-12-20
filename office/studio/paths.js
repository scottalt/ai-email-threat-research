import './paths.css'
import {goal} from './journal.js'
import {relay} from './relay.js'

export function choosePath(){
 const box=document.createElement('dialog')
 box.id='paths'
 box.setAttribute('aria-labelledby','paths-title')
 box.innerHTML=`<header>TT-86 &nbsp; / &nbsp; NIGHT DESK <span>DEV PREVIEW</span></header>
 <h1 id="paths-title">THREAT <strong>TERMINAL</strong></h1>
 <p>Optional mystery</p>
 <button data-route="desk"><small>01 &nbsp; / &nbsp; AT THE DESK</small><b>Back to the terminal</b>Play without exploring. Your case progress stays saved.</button>
 <button data-route="story"><small>02 &nbsp; / &nbsp; CASE 06</small><b>${relay.closed?'Revisit the Mystery':relay.started?'Continue Mystery':'Play the Mystery'}</b>${relay.started?'Current objective &middot; '+goal():'Explore the office, investigate a forged email and finish a round to find M.'}</button>
 ${relay.started?'<button class="secondary" data-reset>New Mystery</button>':''}
 ${relay.legacy?'<button class="secondary" data-import>Import previous save from this browser</button>':''}
 <footer>${relay.synced?'Mystery saves to your account.':'Cloud unavailable. Progress saves on this device when possible.'}</footer>`
 document.body.append(box)
 box.oncancel=e=>{e.preventDefault();box.querySelector('[data-route=desk]').click()}
 box.showModal()
 return new Promise(resolve=>box.onclick=async e=>{
  const button=e.target.closest('button')
  if(!button)return
  let route=button.dataset.route
  if(button.hasAttribute('data-reset')||button.hasAttribute('data-import')){
   const reset=button.hasAttribute('data-reset')
   const confirm=document.createElement('dialog')
   confirm.id='case-confirm'
   confirm.setAttribute('aria-labelledby','confirm-title')
   confirm.innerHTML=`<h2 id="confirm-title">${reset?'Start a new mystery?':'Is this your investigation?'}</h2>
    <p>${reset?'This replaces your Case 06 clues and objectives on all devices. Your XP, scores and research progress stay intact. This cannot be undone.':'This browser has an older save without an account name. Import it only if it belongs to you.'}</p>
    <p role="alert"></p>
    <button autofocus data-cancel>Cancel</button><button data-yes>${reset?'Start new mystery':'Import and continue'}</button>`
   document.body.append(confirm)
   confirm.showModal()
   const accepted=await new Promise(finish=>{
    confirm.oncancel=event=>{event.preventDefault();finish(false)}
    confirm.querySelector('[data-cancel]').onclick=()=>finish(false)
    confirm.querySelector('[data-yes]').onclick=async()=>{
     confirm.oncancel=event=>event.preventDefault()
     for(const b of confirm.querySelectorAll('button'))b.disabled=true
     try{
      if(reset)await relay.reset()
      else relay.importLocal()
      finish(true)
     }catch{
      confirm.querySelector('[role=alert]').textContent='Could not confirm the new save. Reconnect and reload before trying again.'
      confirm.querySelector('[data-cancel]').disabled=false
      confirm.oncancel=()=>finish(false)
     }
    }
   })
   confirm.close();confirm.remove()
   if(!accepted)return
   route='story'
  }
  if(!route)return
  box.onclick=null
  const note=document.createElement('div')
  note.id='shift-transition'
  note.setAttribute('role','status')
  note.textContent=route==='story'?'Entering the office...':'Connecting to the inbox...'
  document.body.append(note)
  box.close();box.remove();document.body.dataset.route=route
  // Present the selection before construction of the walkable room.
  requestAnimationFrame(()=>requestAnimationFrame(()=>resolve(route==='story')))
 })
}
