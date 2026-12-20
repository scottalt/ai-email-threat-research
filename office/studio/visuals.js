// Optional visual enhancement for a host-owned persistent game subtree.
// No routes, input handlers, scoring, audio, game timers or player storage.
import {createScene} from './scene.js'
import './room-host.css'

export async function attachRoom(root,{signal,lit=true,voice=true,reduced=false,opening=false,powered=true,onFallback=()=>{}}={}){
 const screen=root.querySelector(':scope > [data-display]')
 if(!screen||!screen.querySelector(':scope > .raster'))throw Error('Missing display wrapper')
 if(root.hasAttribute('data-room'))throw Error('Room already attached')
 const canvas=document.createElement('canvas')
 canvas.setAttribute('aria-hidden','true')
 canvas.dataset.roomCanvas=''
 const original=screen.getAttribute('style')
 const flags=['flat','night','reduce'].map(k=>[k,root.classList.contains(k)])
 let scene,observer,closed=false
 function dispose(){
  if(closed)return
  closed=true
  signal?.removeEventListener('abort',dispose)
  canvas.removeEventListener('webglcontextlost',lost)
  observer?.disconnect()
  scene?.dispose()
  canvas.remove()
  delete root.dataset.room
  for(const [key,value] of flags)root.classList.toggle(key,value)
  if(original===null)screen.removeAttribute('style')
  else screen.setAttribute('style',original)
 }
 function lost(){dispose();onFallback('WebGL context lost')}
 if(signal?.aborted)return null
 root.dataset.room='preparing'
 root.prepend(canvas)
 root.classList.toggle('reduce',reduced)
 canvas.addEventListener('webglcontextlost',lost)
 signal?.addEventListener('abort',dispose,{once:true})
 try{
  scene=createScene(canvas,screen,root)
  await scene.prepare(()=>{})
  if(closed)return null
  scene.setRoom(lit,voice)
  scene.setHardware(powered,1)
  scene.setView(opening ? 'intro' : 'app',true)
  root.dataset.room='ready'
  observer=new ResizeObserver(()=>{if(!closed)scene.resize()})
  observer.observe(root)
  return {
   power:(on,level=1)=>{if(!closed)scene.setHardware(on,level)},
   wide:()=>{if(!closed)scene.setView('title',reduced)},
   focus:()=>{if(!closed)scene.setView('app',reduced)},
   setRoom:(lamp,enabled)=>{if(!closed)scene.setRoom(lamp,enabled)},
   setConfidence:value=>{if(!closed)scene.setHardware(true,value)},
   // Normalized coordinates within the host, and the standard PointerEvent buttons mask.
   pointer:(x,y,buttons)=>{if(!closed)scene.pointer(x,y,buttons)},
   releaseMouse:()=>{if(!closed)scene.releaseMouse()},
   key:(code,down)=>{if(!closed)scene.key(code,down)},
   resetKeys:()=>{if(!closed)scene.resetKeys()},
   pulse:beat=>{if(!closed)scene.speak(beat)},
   dispose
  }
 }catch(error){
  if(!closed){dispose();onFallback(error)}
  return null
 }
}
