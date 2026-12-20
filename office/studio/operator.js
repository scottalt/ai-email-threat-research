import {seat} from './chair.js'
import { MathUtils, Vector3 } from 'three'
import './operator.css'

// Keep the player's position across object close-ups. Units are room units.
export function operator({root,refresh,still,interact}) {
 const pos=new Vector3(-1.05,1.05,12.15)
 const hud=document.createElement('section')
 hud.id='operator'
 hud.innerHTML='<div class="walkHelp">WASD &nbsp; Move &nbsp; / &nbsp; Mouse &nbsp; Look &nbsp; / &nbsp; E &nbsp; Use &nbsp; / &nbsp; Esc &nbsp; Pause</div><div class="stick"><i></i></div><div class="walkActions"><button id="use-object" hidden></button><button id="sit">Sit down</button></div>'
 if(window.terminal)hud.firstChild.innerHTML+=' &nbsp; / &nbsp; H &nbsp; Ask SIGINT'
 root.append(hud)
 const [help,stick,actions]=hud.children
 const [use,sit]=actions.children
 const enlarge=document.createElement('button')
 enlarge.id='read-detail';enlarge.hidden=true
 const reader=document.createElement('canvas')
 reader.id='detail-sheet';reader.hidden=true
 hud.append(reader);actions.append(enlarge)
 let currentPage=null
 function showPage(source,expanded){
  currentPage=source
  hud.toggleAttribute('data-reading',!!source)
  enlarge.hidden=!source
  reader.hidden=!expanded
  enlarge.textContent=(touch.matches?'':'[ Z ]   ')+(expanded?'Zoom out':'Enlarge')
  enlarge.setAttribute('aria-pressed',String(expanded))
  if(expanded){
   reader.width=source.width;reader.height=source.height
   reader.getContext('2d').drawImage(source,0,0)
  }else reader.width=reader.height=1
 }
 enlarge.onclick=()=>{if(currentPage)showPage(currentPage,reader.hidden)}
 const page=document.createElement('article')
 page.hidden=true;page.id='walk-page';page.innerHTML='<small></small><h2></h2><p></p>'
 hud.append(page)
 const abort=new AbortController(),keys=new Set(),{clamp,damp}=MathUtils
 const listen=(el,event,fn)=>el.addEventListener(event,fn,{capture:true,signal:abort.signal})
 const pan=root.querySelector('#pan-room')
 const touch=matchMedia('(pointer:coarse)')
 let yaw=-.104,pitch=.255,aimX=yaw,aimY=pitch,last=0,gait=0,dx=0,dz=0,vx=0,vz=0
 let inspectRack=false,zoom=0
 let locked=false,paused=false
 let drag,mouse,active=false,raf,near='',motion=0,lockPending=false
 const reset=()=>{keys.clear();drag=mouse=null;dx=dz=vx=vz=0;stick.firstChild.style.transform=''}
 const stop=()=>{
  showPage(null,false)
  near='';use.hidden=true;sit.hidden=false
  if(active)interact.reset()
  inspectRack=false;zoom=0;active=false;hud.hidden=true;root.removeAttribute('data-walk');cancelAnimationFrame(raf);reset()
  if(document.pointerLockElement===pan)document.exitPointerLock()
 }
 stop()
 const exit=()=>root.querySelector('#explore').click()
 sit.onclick=exit
 use.onclick=()=>{
  if(near==='Rack'){inspectRack=!inspectRack;return}
  if(near==='Desk')exit()
  else if(near)interact.use(near)
 }
 listen(window,'blur',reset)
 listen(window,'shift-pause',()=>{
  paused=true;reset();aimX=yaw;aimY=pitch;motion=0
  cancelAnimationFrame(raf)
 })
 listen(window,'shift-resume',event=>{
  paused=false
  if(active){last=performance.now();tick(last);pan.focus({preventScroll:true});if(event.detail?.recapture!==false)capture()}
 })
 listen(document,'pointerlockchange',()=>{
  lockPending=false;mouse=null
  const released=locked&&!document.pointerLockElement
  locked=document.pointerLockElement===pan
  if((paused||!active)&&locked)document.exitPointerLock()
  if(active&&!paused&&released)window.dispatchEvent(new Event('pause-request'))
 })
 listen(document,'pointerlockerror',()=>{lockPending=false})
 // Pointer lock needs a gesture. Movement works without it from the first frame.
 function capture(){
  if(touch.matches||lockPending||document.pointerLockElement||!pan.requestPointerLock)return
  try{
   lockPending=true
   pan.requestPointerLock()?.catch(()=>{lockPending=false})
  }catch{lockPending=false}
 }
 function keydown(e){
  if(paused||!active||e.ctrlKey||e.metaKey||e.altKey)return
  const key=e.key.toLowerCase()
  if(key==='z'&&currentPage){
   e.preventDefault();e.stopImmediatePropagation()
   if(!e.repeat)enlarge.click()
   return
  }
  if(!['w','a','s','d','e','escape','shift','enter'].includes(key))return
  e.preventDefault();e.stopImmediatePropagation()
  if(e.repeat)return
  if(key==='enter')return exit()
  if(key==='e')return use.click()
  if(!keys.size)capture()
  keys.add(key)
 }
 listen(window,'keydown',keydown)
 listen(window,'walk-key',e=>{if(active){capture();keys.add(e.detail)}})
 listen(window,'keyup',e=>keys.delete(e.key.toLowerCase()))
 listen(window,'pointerdown',e=>{
  if(paused||!active||e.target.closest?.('#operator,#field-goal'))return
  e.stopImmediatePropagation()
  if(e.pointerType==='mouse'){
   if(e.button===0){if(near)use.click();else capture()}
   return
  }
  pan.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY,e.pointerId]
 })
 listen(document.documentElement,'pointerleave',()=>{mouse=null})
 listen(pan,'lostpointercapture',()=>{drag=null})
 function look(x,y){
  if(currentPage)return
  const gain=Number(root.dataset.sensitivity)||1
  aimX-=x*gain
  aimY=clamp(aimY+y*gain,-1.38,1.4)
 }
 listen(window,'pointermove',e=>{
  if(paused||!active||e.target.closest?.('#operator,#field-goal'))return
  e.stopImmediatePropagation()
  if(e.pointerType==='mouse'){
   if(document.pointerLockElement===pan)return
   if(mouse)look((e.clientX-mouse[0])*.0035,(e.clientY-mouse[1])*.0035)
   mouse=[e.clientX,e.clientY]
  }else if(drag&&drag[2]===e.pointerId){
   look((e.clientX-drag[0])*3/innerWidth,(e.clientY-drag[1])*2.2/innerHeight)
   drag=[e.clientX,e.clientY,e.pointerId]
  }
 })
 listen(document,'mousemove',e=>{
  if(active&&!paused&&document.pointerLockElement===pan)look(e.movementX*.00255,e.movementY*.00255)
 })
 stick.onpointerdown=e=>{stick.setPointerCapture(e.pointerId);stick.onpointermove(e)}
 stick.onpointermove=e=>{
  if(!stick.hasPointerCapture(e.pointerId))return
  const b=stick.getBoundingClientRect(),x=e.clientX-b.left-b.width/2,z=e.clientY-b.top-b.height/2,d=Math.max(37,Math.hypot(x,z))
  dx=x/d;dz=z/d;stick.firstChild.style.transform='translate('+dx*32+'px,'+dz*32+'px)'
 }
 stick.onlostpointercapture=()=>{dx=dz=0;stick.firstChild.style.transform=''}
 const places=[['Desk',seat.x,seat.z,'Sit at terminal'],['Desk',0,5.6,'Sit at terminal'],['Tape',6.6,5.35,'Tape recorder'],['Phone',-7,5.4,'Telephone'],['Files',-9,10,'Case files'],['Coat',4.91,16.23,'Search coat'],['Door',0,17.5,'Door'],['Rack',9,10,'Relay rack'],['Floor',-4.9,5.15,'Desk drawer']]
 // Small props require deliberate aim. Proximity remains enough for furniture.
 const props=[
  ['Lamp',-3.75,.65,1.12,.93],['Blinds',4,3.1,-4.9,2.5],
  ['Radio',3.91,-.64,.3,.66],['Coffee',3.84,-1.76,1.58,.51],
  ['Book',3.91,-1.56,.78,.61],['Disk',-3.4,-2.13,2.55,.62],
  ['Trash',-3.24,-5.7,4.4,1.08],['Toss',-1,-6.8,5.28,.54],['Fax',-6.95,-1.02,1.8,.61],
  ['Photo',-5.18,3.44,-4.38,.89],['Memo',-2.92,-.65,1.19,.47]
 ]
 function tick(now){
  if(!active||paused)return
  const dt=clamp((now-last)/1000,0,.066);last=now
  const turning=Math.abs(aimX-yaw)+Math.abs(aimY-pitch)>.00005
  yaw=damp(yaw,aimX,78,dt);pitch=damp(pitch,aimY,78,dt)
  const cs=Math.cos(yaw),sn=Math.sin(yaw)
  const x=dx+Number(keys.has('d'))-Number(keys.has('a')),z=dz+Number(keys.has('s'))-Number(keys.has('w'))
  const length=Math.hypot(x,z),speed=(keys.has('shift')?7:4.65)/Math.max(1,length)
  const response=length?15:21
  vx=damp(vx,(x*cs+z*sn)*speed,response,dt)
  vz=damp(vz,(z*cs-x*sn)*speed,response,dt)
  const ox=pos.x,oz=pos.z
  pos.x=clamp(ox+vx*dt,-7.65,oz>13.05?2.55:7.65)
  pos.z=clamp(oz+vz*dt,6.35,pos.x>2.55?13.05:16.24)
  // Slide around the seat without taking control away from the player.
  const cx=pos.x-seat.x,cz=pos.z-seat.z,distance=Math.hypot(cx,cz)
  if(distance<seat.radius && distance>0){
   pos.x=seat.x+seat.radius*cx/distance
   pos.z=Math.max(6.35,seat.z+seat.radius*cz/distance)
  }
  const travel=Math.hypot(pos.x-ox,pos.z-oz)
  motion=damp(motion,Math.min(1,travel/Math.max(dt*4.65,.001)),14,dt)
  const step=Math.floor(gait/Math.PI)
  gait+=travel*1.58
  if(step!==Math.floor(gait/Math.PI))root.dispatchEvent(new Event('footstep'))
  let next='',best=4.5,label=''
  for(const [id,px,pz,title] of places){
   const ax=px-pos.x,az=pz-pos.z,d=Math.hypot(ax,az)
   const facing=-(ax*sn+az*cs)/Math.max(.01,d)
   const rank=d+(1-facing)*1.9
   if(facing>.46&&rank<best){next=id;best=rank;label=title}
  }
  if(pos.z<9.7&&!interact.busy()){
   const cp=Math.cos(pitch),sp=Math.sin(pitch)
   let score=1
   for(const [id,x,y,z,r] of props){
    if(!interact.available(id))continue
    const a=x-pos.x,b=y-pos.y,c=z-pos.z
    const along=-cp*(a*sn+c*cs)-sp*b
    if(along<=0||along>15)continue
    const off=Math.max(0,a*a+b*b+c*c-along*along)/(r*r)
    if(off<score){score=off;next=id}
   }
  }
  if(next!=='Rack'||length>0)inspectRack=false
  const prevZoom=zoom,target=Number(inspectRack)
  zoom=still()||Math.abs(zoom-target)<.002?target:damp(zoom,target,12,dt)
  if(inspectRack)label='Step back'
  const changed=interact.tick(dt,next,length>0)||zoom!==prevZoom
  const sheet=interact.page()
  if(sheet!==currentPage)showPage(sheet,!!sheet&&!reader.hidden)
  if(next!==near||changed){
   if(next&&next!=='Rack'&&next!=='Desk')label=interact.label(next)
   near=next;use.hidden=!near;sit.hidden=!!near&&(!touch.matches||near==='Desk')
   use.textContent=(touch.matches?'':'[ E ]   ')+label
  }
  if(changed||turning||travel>.00005||motion>.002)refresh()
  raf=requestAnimationFrame(tick)
 }
 return {
  start(){
   if(active)return
   active=true;window.focus();pan.tabIndex=-1;pan.setAttribute('aria-label','First person office');pan.focus({preventScroll:true})
   help.getAnimations().forEach(a=>a.cancel())
   if(!still())help.animate([{opacity:1,offset:0},{opacity:1,offset:.72},{opacity:0}],{duration:5600,fill:'forwards'})
   hud.hidden=false;root.dataset.walk='on';last=performance.now();tick(last);refresh()
  },
  stop,
  camera(cam){
   if(!active)return
   cam.fov=(cam.aspect<.91?78:65)-zoom*23
   const sway=still()?0:motion*.017*Math.sin(gait)
   cam.position.set(pos.x+Math.cos(yaw)*sway,pos.y+(still()?0:.018*motion*Math.cos(2*gait)),pos.z-Math.sin(yaw)*sway)
   cam.rotation.set(-pitch,yaw,0,'YXZ')
   cam.userData.focus=7
   cam.updateProjectionMatrix();cam.updateMatrixWorld()
  },
  dispose(){stop();abort.abort();hud.remove()}
 }
}
