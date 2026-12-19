import './paths.css'
import {relay} from './relay.js'

export function choosePath(){
 const box=document.createElement('dialog')
 box.id='paths'
 box.setAttribute('aria-labelledby','paths-title')
 box.innerHTML=`<header>TT-86 &nbsp; / &nbsp; NIGHT DESK <span>DEV PREVIEW</span></header>
 <h1 id="paths-title">THREAT <strong>TERMINAL</strong></h1>
 <p>Choose your shift</p>
 <button data-route="desk"><small>01 &nbsp; / &nbsp; AT THE DESK</small><b>Just Play</b>Go straight to the inbox. All your usual modes, without the story.</button>
 <button data-route="story"><small>02 &nbsp; / &nbsp; CASE 06</small><b>${relay.closed?'Revisit the Mystery':relay.card||relay.paper||relay.tape?'Continue the Mystery':'Play the Mystery'}</b>Explore the office, investigate a forged email and finish a round to find M.</button>
 <footer>Same rules and scores. Mystery progress stays in this browser.</footer>`
 document.body.append(box)
 box.oncancel=e=>e.preventDefault()
 box.showModal()
 return new Promise(resolve=>box.onclick=e=>{
  const route=e.target.closest('button')?.dataset.route
  if(!route)return
  box.close();box.remove();document.body.dataset.route=route
  resolve(route==='story')
 })
}
