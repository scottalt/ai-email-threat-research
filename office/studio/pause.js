import './pause.css'

// Keep the active scene, camera and current email mounted behind a native modal.
export function pauseMenu({sound,toggleSound,changeAudio}) {
 const menu=document.createElement('dialog')
 menu.id='shift-pause'
 menu.setAttribute('aria-labelledby','pause-heading')
 menu.innerHTML=`<header>TT-86 &nbsp; / &nbsp; NIGHT SHIFT <span>II</span></header>
 <h2 id="pause-heading">Paused</h2>
 <p></p>
 <button autofocus data-resume>Resume <kbd>ESC</kbd></button>
 <button data-desk>Sit at terminal</button>
 <button data-audio>Sound <strong></strong></button>
 <label>Look sensitivity <output>100%</output>
 <input type="range" min="35" max="180" step="5" value="100"></label>`
 document.body.append(menu)
 const root=document.body, slider=menu.querySelector('input')
 const resume=menu.querySelector('[data-resume]'),desk=menu.querySelector('[data-desk]')
 function sensitivity(){
  root.dataset.sensitivity=String(slider.valueAsNumber/100)
  menu.querySelector('output').textContent=slider.value+'%'
 }
 slider.oninput=sensitivity
 const sync=()=>menu.querySelector('strong').textContent=sound()?'ON':'OFF'
 window.addEventListener('sound-state',sync)
 menu.querySelector('[data-audio]').onclick=()=>{toggleSound();sync()}
 function open(){
  if(window.terminal?.latest?.[0]?.mode==="research"||menu.open||document.querySelector('#loader,dialog[open]'))return
  const walking=root.hasAttribute('data-walk')
  desk.hidden=!walking
  menu.querySelector('p').textContent=walking?'WASD to move   /   E to interact':'Your terminal is still open.'
  root.dataset.paused='true'
  window.dispatchEvent(new Event('shift-pause'))
  if(document.pointerLockElement)document.exitPointerLock()
  sync();changeAudio(true);menu.showModal()
 }
 function close(sit=false){
  if(!menu.open)return
  menu.close();delete root.dataset.paused
  if(sit)document.querySelector('#sit')?.click()
  changeAudio(false)
  window.dispatchEvent(new Event('shift-resume'))
 }
 resume.onclick=()=>close()
 desk.onclick=()=>close(true)
 menu.oncancel=e=>{e.preventDefault();close()}
 window.addEventListener('pause-request',open)
 window.addEventListener('keydown',e=>{
  if(window.terminal?.latest?.[0]?.mode==='research')return
  if(e.key==='Escape'&&!document.querySelector('#loader,dialog[open]:not(#shift-pause)')){
   e.preventDefault();e.stopImmediatePropagation()
   if(!e.repeat)menu.open?close():open()
  }else if(menu.open){
   // Let the native dialog handle focus, buttons, and the range input.
   e.stopImmediatePropagation()
  }
 },true)
}
