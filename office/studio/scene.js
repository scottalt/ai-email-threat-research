import {atmosphere} from './atmosphere.js'
import {cinema} from './cinema.js'
import {afterHours} from './afterhours.js'
import {keepsakes} from './keepsakes.js'
import {storm} from './storm.js'
import {stillLife} from './still-life.js'
import {diskettes} from './diskettes.js'
import {keyboard} from './keyboard.js'
import {deskMouse,pullSwitch} from './desk-parts.js'
import {surfaces} from './surfaces.js'
import {receiver} from './receiver.js'
import {room} from './room.js'
import {faceplate,tube} from './optics.js'
import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {buildMonitor} from './monitor.js'

export function createScene(canvas,screen,root=document.body){
 const interactive=root===document.body||root.hasAttribute('data-devices')
 const control=id=>(interactive||id==='crt-power')&&root.querySelector('#'+id)
 const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false})
 const memory={}
 if(root===document.body){
  try{const saved=JSON.parse(localStorage.getItem('tt.room.v1'))
   for(const key of ['x','z','angle','open','disk','frequency','book','visits','found']){
    if(Number.isFinite(saved?.[key]))memory[key]=saved[key]
   }
  }catch{}
 }
 function remember(changes){
  if(root!==document.body)return
  Object.assign(memory,changes)
  try{localStorage.setItem('tt.room.v1',JSON.stringify(memory))}catch{}
 }
 let tools,qualityMode='Auto'
 let fx
 // Sample the visible lamp and window at the curved edges of the tube.
 // Refresh on lighting changes rather than reading the framebuffer every frame.
 const mirror=document.createElement('canvas')
 mirror.width=384;mirror.height=250;mirror.className='room-reflection'
 mirror.setAttribute('aria-hidden','true')
 if(root===document.body)screen.append(mirror)
 const ink=mirror.getContext('2d')
 let reflected=''
 function reflectRoom(lens){
  mirror.hidden=qualityMode==='Eco'||lens!==camera||view!=='title'||w/h<1.32||!powered
  if(mirror.hidden||!mirror.isConnected)return
  const state=[w,h,lit,opening>.5,qualityMode,lamp.rotation.z].join('/')
  if(state===reflected)return
  reflected=state
  ink.clearRect(0,0,384,250)
  const sample=document.createElement('canvas')
  sample.width=384;sample.height=250
  sample.getContext('2d').drawImage(canvas,0,0,384,250)
  for(let y=0;y<250;y+=2){
   const bow=12*((y-125)/125)**2
   ink.drawImage(sample,0,y,86,2,bow,y,88,2)
   ink.drawImage(sample,294,y,90,2,296-bow,y,88,2)
  }
 }
 let switching=false, pendingFrame=null
 const gpu=renderer.getContext()
 // Do not queue multiple camera frames behind a GPU that is still drawing.
 function busy(){
  if(!pendingFrame)return false
  if(gpu.clientWaitSync(pendingFrame,0,0)===gpu.TIMEOUT_EXPIRED)return true
  gpu.deleteSync(pendingFrame);pendingFrame=null
  return false
 }
 function paintRoom(){
  if(switching)return
  const lens=tools?.camera(camera)??camera
  const held=stormShadow&&!renderer.shadowMap.needsUpdate?holdShadows():[]
  stormShadow=false
  if(qualityMode==='Cinema'){fx??=cinema(renderer);fx.draw(scene,lens)}
  else renderer.render(scene,lens)
  for(const light of held)light.shadow.autoUpdate=true
  reflectRoom(lens)
  if(pendingFrame)gpu.deleteSync(pendingFrame)
  pendingFrame=gpu.fenceSync(gpu.SYNC_GPU_COMMANDS_COMPLETE,0)
 }
 // A strike only moves the storm light. Keep the lamp and ceiling maps, which
 // refresh through their own requests, instead of redrawing every caster.
 let stormShadow=false
 function holdShadows(){
  const held=[]
  scene.traverseVisible(o=>{if(o.isLight&&o.castShadow&&o!==lightning&&o.shadow.autoUpdate)held.push(o)})
  for(const light of held)light.shadow.autoUpdate=false
  renderer.shadowMap.needsUpdate=true
  return held
 }
 const scene=new T.Scene(), camera=new T.PerspectiveCamera(34,1,.1,120)
 scene.background=new T.Color(0x08141a)
 const V=T.Vector3, pi=Math.PI, desk=-2.24
 const mat=(color,opts)=>new T.MeshStandardMaterial({color,...opts})
 const black=mat(0x171c21), brass=mat(0xbd8950,{metalness:.53,roughness:.29}), teal=mat(0x235155,{roughness:.23,metalness:.19}), red=mat(0xcb5329)
 function put(o,x,y,z,parent=scene){o.position.set(x,y,z);parent.add(o);return o}
 const mesh=(geo,m,...args)=>put(new T.Mesh(geo,m),...args)
 const box=(w,h,d,m,x,y,z,r=0,p)=>mesh(r?new RoundedBoxGeometry(w,h,d,2,r):new T.BoxGeometry(w,h,d),m,x,y,z,p)
 const cyl=(a,b,h,m,...args)=>mesh(new T.CylinderGeometry(a,b,h,48),m,...args)
 const line=(points,r,m)=>mesh(new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p=>new V(...p))),Math.max(28,points.length*2),r,7),m,0,0,0)
 function texture(w,h,paint){
  const c=document.createElement('canvas');c.width=w;c.height=h;paint(c.getContext('2d'))
  const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t
 }
 let disposed=false
 let loaded
 const assets=new Promise(resolve=>{loaded=resolve})
 const finish=surfaces(scene,()=>{loaded();if(!disposed)resume()})
 const desktop=box(20,.25,9,new T.MeshPhysicalMaterial({...finish.wood,...finish.bounce("desktop"),roughness:.77,clearcoat:.26,clearcoatRoughness:.41,clearcoatNormalMap:finish.wood.normalMap,clearcoatNormalScale:new T.Vector2(.26,.26)}),0,desk-.125,.45,.06)
 Object.assign(brass,{normalMap:finish.alloy.normalMap,normalScale:new T.Vector2(.12,.12)})
 Object.assign(teal,{roughnessMap:finish.alloy.roughnessMap,roughness:.57})
 const patina=texture(1024,128,c=>{
  for(let i=0;i<580;i++){
   const x=(i*293)%1024,y=i%2?3+i%11:115+i%9
   c.fillStyle=i%3?'#2e1d1359':'#f2d39866';c.fillRect(x,y,1+i%9,1.3)
  }
  c.strokeStyle='#ddcaaa55'
  for(let i=0;i<24;i++){
   const a=i*3.7
   c.beginPath();c.moveTo(87+50*Math.cos(a),64+48*Math.sin(a))
   c.lineTo(87+57*Math.cos(a),64+55*Math.sin(a));c.stroke()
  }
 })
 mesh(new T.PlaneGeometry(5.03,.49),new T.MeshBasicMaterial({map:patina,transparent:true,depthWrite:false}),0,-1.39,1.096)
 const shade=texture(128,128,c=>{
  const g=c.createRadialGradient(64,64,0,64,64,64)
  g.addColorStop(0,'#000');g.addColorStop(.53,'#000c');g.addColorStop(1,'#0000');c.fillStyle=g;c.fillRect(0,0,128,128)
 })
 function shadow(x,z,w,d,y=desk){
  const plane=mesh(new T.PlaneGeometry(w,d),new T.MeshBasicMaterial({map:shade,transparent:true,depthWrite:false}),x,y+.004,z)
  plane.rotation.x=-pi/2
  return plane
 }
 shadow(0,.1,8,4);shadow(0,.1,6,3)
 // Close contact at the feet and in the narrow gap behind the keyboard.
 shadow(0,.83,6.5,.92)
 shadow(0,1.95,5.9,.54)
 shadow(3.96,.52,3.3,.68)
 shadow(-3.65,2.65,2.9,1.65)
 const poolMap=texture(128,128,c=>{
  const g=c.createRadialGradient(64,64,0,64,64,64)
  g.addColorStop(0,'white');g.addColorStop(.55,'#ffffff66');g.addColorStop(1,'#ffffff00')
  c.fillStyle=g;c.fillRect(0,0,128,128)
 })
 const pool=mesh(new T.PlaneGeometry(7,5.6),new T.MeshBasicMaterial({
  map:poolMap,color:0xff9037,opacity:.18,transparent:true,depthWrite:false,blending:T.AdditiveBlending
 }),-3.65,desk+.002,1.5)
 pool.rotation.x=-pi/2
 pool.renderOrder=-1
 // Curved window and ceiling reflections in the smoked faceplate.
 const optics=faceplate(screen),removeTube=tube(screen,root)
 const reflection=texture(1024,670,c=>{
  c.fillStyle='#091111';c.fillRect(0,0,1024,670)
  c.drawImage(optics.plate,0,0)
 })
 const nightReflection=texture(1024,670,c=>{
  c.fillStyle='#091111';c.fillRect(0,0,1024,670);c.drawImage(optics.night,0,0)
 })
 const glass=mat(0xffffff,{map:reflection,roughness:.34,emissive:0x12443d})
 const {group,led,knob,power:cap,crt}=buildMonitor(glass,finish.alloy);scene.add(group)
 let powered=true,level=2,lit=true,voice=true,pulseNow=0,expression='plain'
 function align(id,part,depth,diameter){
  const button=control(id)
  if(!button)return
  const center=part.localToWorld(new V(0,0,depth)).project(camera)
  const depthInView=-part.localToWorld(new V(0,0,depth)).applyMatrix4(camera.matrixWorldInverse).z
  const size=Math.max(44,diameter*h*camera.projectionMatrix.elements[5]/(2*depthInView))
  if(id==='crt-power'){
   root.style.setProperty('--px',(1+center.x)*w/2+'px')
   root.style.setProperty('--py',(1-center.y)*h/2+'px')
   root.style.setProperty('--pr',size/2+'px')
  }
  if(button.classList.contains('device')){
   const x=(1+center.x)*w/2,y=(1-center.y)*h/2
   const dock=id==='lamp'?x<5||x>w-5:y<20||x<21||x>w-21
   button.classList.toggle('dock',dock)
  }
  Object.assign(button.style,{left:(1+center.x)*w/2+'px',top:(1-center.y)*h/2+'px',width:size+'px',height:size+'px'})
 }
 box(4.91,.27,2.04,black,0,-2.107,0,.09)
 box(4.84,.04,2.04,brass,0,-2.14,0,.014)
 const {rain,lift,grip}=room({finish,texture,mat,mesh,box,black,brass,line,cyl,desk,scene})
 // Pivoting task light
 const lx=-4.22
 shadow(lx,.1,2,1.7)
 cyl(.63,.69,.15,black,lx,desk+.08,.1)
 cyl(.49,.54,.07,brass,lx,desk+.18,.1)
 for(const dx of [-.08,.08])line([[lx+dx,-2,.1],[-5+dx,.3,.1],[-3.85+dx,1.55,.65]],.045,black)
 for(const p of [[-5,.3,.1],[-3.85,1.55,.65]])cyl(.14,.14,.29,brass,...p).rotation.x=pi/2
 const lamp=put(new T.Group(),-3.78,1.13,.72);lamp.rotation.z=.38;lamp.rotation.x=-.25
 // Light leaking through the punched shade vents.
 const vents=mat(0x30271b,{emissive:0xffbb62})
 const spun=new T.LatheGeometry([[.25,.36],[.32,.33],[.44,.24],[.55,.09],[.67,-.16],[.75,-.36]].map(v=>new T.Vector2(...v)).reverse(),64)
 mesh(spun,new T.MeshPhysicalMaterial({color:0x1d534e,metalness:.27,clearcoat:.78,clearcoatRoughness:.19,roughness:.36,roughnessMap:finish.alloy.roughnessMap,normalMap:finish.alloy.normalMap,normalScale:new T.Vector2(.12,.12)}),0,0,0,lamp)
 for(const y of [.36,.41,.53])cyl(.245,.245,.024,brass,0,y,0,lamp)
 for(const [x,y,z] of [[-5,.3,.1],[-3.85,1.55,.65]]){
  cyl(.085,.085,.04,black,x,y,z+.152).rotation.x=pi/2
  cyl(.047,.047,.047,brass,x,y,z+.16).rotation.x=pi/2
 }
 cyl(.23,.23,.28,black,0,.46,0,lamp)
 // Open rolled lip, enamel liner and a frosted A-shaped bulb seated in a ceramic socket.
 const lathe=(profile,material)=>mesh(new T.LatheGeometry(profile.map(p=>new T.Vector2(...p)),80),material,0,0,0,lamp)
 const liner=texture(256,512,c=>{
  const g=c.createLinearGradient(0,0,0,512)
  for(const [t,col] of [[0,'#423c34'],[.16,'#796f61'],[.5,'#c3b9a4'],[.9,'#e2dacc'],[1,'#a99e89']])g.addColorStop(t,col)
  c.fillStyle=g;c.fillRect(0,0,256,512)
 })
 const bounceMap=texture(64,256,c=>{
  const g=c.createLinearGradient(0,0,0,256)
  for(const [t,col] of [[0,'#2d1507'],[.34,'#fff0af'],[.65,'#ffd594'],[.89,'#bd6026'],[1,'#56290f']])g.addColorStop(t,col)
  c.fillStyle=g;c.fillRect(0,0,64,256)
 })
 const reflector=lathe([[.731,-.367],[.65,-.17],[.523,.079],[.42,.215],[.305,.303],[.19,.318],[0,.318]],
  mat(0xfff4dc,{map:liner,side:T.BackSide,roughness:.43,emissive:0xffb454,emissiveMap:bounceMap}))
 lathe([[.728,-.364],[.732,-.383],[.746,-.39],[.76,-.383],[.766,-.369],[.752,-.338]],brass)
 cyl(.161,.144,.175,mat(0xafa58f),0,.22,0,lamp)
 for(let j=0;j<5;j++)cyl(.123,.125,.018,j%2?black:brass,0,.129-j*.021,0,lamp)
 const bulb=lathe(new T.SplineCurve([[0,-.5],[.057,-.495],[.114,-.476],[.166,-.442],[.21,-.392],[.238,-.331],[.247,-.275],[.241,-.218],[.218,-.165],[.17,-.104],[.125,-.041],[.108,.02],[.106,.073]].map(v=>new T.Vector2(...v))).getPoints(56).map(v=>v.toArray()),
  mat(0xebeae0,{emissive:0xffedb8,roughness:.33}))
 bulb.geometry.computeVertexNormals()
 const lampAim=put(new T.Object3D(),0,-.36,0,lamp)
 const chain=pullSwitch({put,mesh,cyl,brass,mat,control,still:()=>still(),render:()=>paintRoom()})
 const pullTarget=put(new T.Object3D(),-4.226,-.36,.87)

 for(let i=0;i<24;i++){
  const a=i*pi/12
  const slot=box(.041,.086,.024,vents,.254*Math.sin(a),.49,.254*Math.cos(a),.01,lamp)
  slot.rotation.y=a
 }
 renderer.shadowMap.enabled=true
 renderer.shadowMap.type=T.PCFShadowMap
 renderer.shadowMap.autoUpdate=false
 renderer.shadowMap.needsUpdate=true
 const key=put(new T.SpotLight(0xffc17d,39,10,1.13,.79),-3.55,.62,1.18)
 key.target=put(new T.Object3D(),-2,desk,2)
 key.castShadow=true
 const shadowSize=Math.min(innerWidth,innerHeight)<540?1024:2048
 key.shadow.mapSize.set(shadowSize,shadowSize)
 key.shadow.camera.near=.18
 key.shadow.normalBias=.012
 key.shadow.bias=-.0002
 key.shadow.radius=3
 const spill=put(new T.PointLight(0xffc389,8,5),-3.3,1.1,2.1)
 const carColor=new T.Color(0xffdea8)
 const skyFill=put(new T.PointLight(0x8bcaff,40,10),3.6,2.8,-.8)
 const moon=put(new T.DirectionalLight(0xbdeaff,.8),4,5,6)
 const bounce=put(new T.PointLight(0xffa469,4,4),-3.28,-1.11,.48)
 const skylight=new T.HemisphereLight(0xc1dfff,0x614334,.62)
 scene.add(skylight)
 const lightning=put(new T.DirectionalLight(0xc4d8ff,0),4,5,-5)
 lightning.castShadow=true
 lightning.shadow.mapSize.set(1024,1024)
 lightning.shadow.normalBias=.015
 lightning.shadow.bias=-.0003
 const weatherClock=storm(range=>root.dispatchEvent(new CustomEvent('studio-thunder',{detail:range})))
 function halo(x,y,z,size,color,opacity){
  const sprite=put(new T.Sprite(new T.SpriteMaterial({map:bloom,color,opacity,transparent:true,depthWrite:false,blending:T.AdditiveBlending})),x,y,z)
  sprite.scale.setScalar(size)
  return sprite
 }
 const bloom=texture(128,128,c=>{
  const g=c.createRadialGradient(64,64,0,64,64,64)
  g.addColorStop(0,'white');g.addColorStop(.24,'#ffffff65');g.addColorStop(1,'#ffffff00')
  c.fillStyle=g;c.fillRect(0,0,128,128)
 })
 const aureole=halo(-3.62,.69,1.52,3.7,0xff9d45,.42)
 const core=halo(-3.62,.74,1.46,1.65,0xffdd8e,.5)
 function lighting(on){
  if(lit!==on&&!root.classList.contains('reduce')&&!matchMedia('(prefers-reduced-motion: reduce)').matches)
   canvas.animate([{filter:on?'brightness(1.18)':'brightness(.68)'},{filter:'none'}],{duration:on?490:1260,easing:'ease-out'})
  lit=on
  key.intensity=on?41:0;spill.intensity=on?7.5:0;bounce.intensity=on?1.65:0
  moon.intensity=on?.83:.35
  scene.environmentIntensity=on?.15:.065
  vents.emissiveIntensity=on?.8:0
  reflector.material.emissiveIntensity=on?1.18:0
  bulb.material.emissiveIntensity=on?2:0
  bulb.material.color.setHex(on?0xdbd8c1:0xdedfd8)
  pool.visible=core.visible=aureole.visible=on
  glass.map=on?reflection:nightReflection
  optics.select(on)
  root.classList.toggle('night',!on)
 }
 lighting(true)
 const indicator=halo(1.69,-1.39,1.16,.51,0xff7711,.7)
 const glow=put(new T.PointLight(0x76ffac,0,4.8),0,-.81,1.74)
 // Broad phosphor spill across the keys, with a softer falloff at each end.
 const spillMap=texture(512,128,c=>{
  const img=c.createImageData(512,128)
  for(let y=0;y<128;y++)for(let x=0;x<512;x++){
   const edge=Math.max(0,Math.abs(x-256)-127)/126
   const a=Math.exp(-4*edge*edge-3*((y-46)/65)**2)
   img.data.set([255,255,255,Math.round(a*255)],4*(y*512+x))
  }
  c.putImageData(img,0,0)
 })
 const wash=mesh(new T.PlaneGeometry(6.7,3.6),new T.MeshBasicMaterial({
  map:spillMap,transparent:true,depthWrite:false,blending:T.AdditiveBlending
 }),0,desk+.003,2.13)
 wash.rotation.x=-pi/2
 // Estimate luminous coverage on a content change, never read page text into storage.
 let coverage=1
 const lightMeter=new MutationObserver(()=>{
  const raster=screen.querySelector('.raster')
  coverage=.75+Math.min(.53,(raster?.textContent.length||0)/940+(raster?.querySelectorAll('button').length||0)*.023)
  if(view&&view!=='intro')phosphor(Number(powered))
 })
 if(root===document.body)lightMeter.observe(screen,{childList:true,subtree:true})
 function phosphor(power){
  power*=coverage
  const tint=root.style.getPropertyValue('--g').trim()
  if(/^#[0-9a-f]{6}$/i.test(tint))glow.color.set(tint)
  glow.intensity=power*(lit?2.05:2.85)
  wash.material.color.copy(glow.color)
  wash.material.opacity=power*(lit?.057:.095)
 }
 const seated=()=>!root.matches('[data-walk],[data-paused]')&&!root.querySelector('#explore[aria-expanded=true]')
 const board=keyboard({scene,desk,texture,mat,box,mesh,shadow,finish,black,red,still:()=>still(),
  active:()=>seated()&&!!view&&!disposed&&!document.hidden&&!root.classList.contains('flat'),
  render:()=>paintRoom()})
 line(Array.from({length:300},(_,i)=>[-1.4+.1*Math.cos(i*.46),-2+.095*Math.sin(i*.46),.87+i*.0035]),.022,black)
 let mouseDirty=false
 const mouse=deskMouse({memory,remember,put,mesh,mat,box,line,texture,desk,shadow,black,finish,
  active:()=>seated()&&!!view&&view!=='intro'&&!disposed&&!document.hidden&&!root.classList.contains('flat'),
  still:()=>still(),
  render:()=>{if(still())paintRoom();else mouseDirty=true}})
 // Manuals and diskettes
 const {signal,place,buttons,tune}=receiver({finish,put,box,cyl,mesh,line,texture,mat,black,brass,desk,shadow})
 const pressEvents=new AbortController()
 // Only Studio and opted-in interactive desks observe input. No text is stored.
 if(interactive){
  const options={signal:pressEvents.signal,capture:true,passive:true}
  const resetDesk=()=>{board.reset();mouse.release()}
  window.addEventListener('shift-pause',resetDesk,options)
  root.addEventListener('look-around',resetDesk,options)
  let controlDrag=false
  const track=e=>{
   if(!seated()||!root.isConnected||root!==document.body&&!root.hasAttribute('data-live')||e.pointerType!=='mouse'||(e.type==='pointermove'&&!(e.buttons&1)))return
   if(e.type==='pointerdown')controlDrag=!!e.target.closest?.('#pan-room,#lamp-chain,#crt-dial,#blinds,#desk-tools,.paper-hit,#keepsake')
   if(!controlDrag)mouse.pointer(e.clientX/innerWidth,e.clientY/innerHeight,e.buttons)
   if(e.type==='pointerup')controlDrag=false
  }
  for(const type of ['pointermove','pointerdown','pointerup'])window.addEventListener(type,track,options)
  window.addEventListener('pointercancel',mouse.release,options)
  window.addEventListener('blur',mouse.release,{signal:pressEvents.signal})
  document.addEventListener('visibilitychange',mouse.release,options)
  document.documentElement.addEventListener('pointerleave',mouse.release,{signal:pressEvents.signal})
  window.addEventListener('keydown',e=>{if(seated()&&(root===document.body||root.hasAttribute('data-live'))&&!e.repeat&&e.target.type!=='password')board.key(e.code,true)},options)
  window.addEventListener('keyup',e=>board.key(e.code,false),options)
  window.addEventListener('blur',board.reset,{signal:pressEvents.signal})
  document.addEventListener('visibilitychange',board.reset,options)
 }
 buttons.forEach((cap,i)=>{
  const el=control(i?'rx-play':'rx-voice')
  if(!el)return
  const press=e=>{
   if(el.disabled&&e.type==='pointerdown')return
   cap.userData.down=e.type==='pointerdown'
   if(cap.userData.down)el.setPointerCapture(e.pointerId)
   cap.scale.z=cap.userData.down?.6:1
   resume()
  }
  for(const type of ['pointerdown','pointerup','pointercancel'])el.addEventListener(type,press,{signal:pressEvents.signal})
 })
 const cup=stillLife({mat,mesh,box,texture,put,finish,desk,shadow})
 const bars=texture(512,512,c=>{
  c.translate(256,256);c.rotate(-.41)
  const beam=c.createLinearGradient(-230,0,218,0)
  beam.addColorStop(0,'#a1d6ff00');beam.addColorStop(.62,'#a1d6ffbb');beam.addColorStop(1,'#a1d6ff00')
  c.fillStyle=beam;c.filter='blur(3px)'
  for(let y=-320;y<320;y+=28)c.fillRect(-242,y,464,14)
 })
 const bands=mesh(new T.PlaneGeometry(7,5),new T.MeshBasicMaterial({map:bars,transparent:true,opacity:0,depthWrite:false,blending:T.AdditiveBlending}),3,desk+.008,1.8)
 bands.rotation.x=-pi/2
 // The street beam crosses the wood through the window mullions. Reuse
 // the sky light for the corresponding highlights on metal and glass.
 const cast=texture(512,256,c=>{
  c.filter='blur(9px)'
  const fade=c.createRadialGradient(256,128,1,256,128,124)
  fade.addColorStop(0,'#ffe4b8');fade.addColorStop(1,'#fcb87600')
  c.translate(256,128);c.scale(2,1);c.translate(-256,-128)
  c.fillStyle=fade
  for(const x of [128,215,302])c.fillRect(x,0,76,256)
 })
 const passing=mesh(new T.PlaneGeometry(8,5.5),new T.MeshBasicMaterial({map:cast,transparent:true,depthWrite:false,blending:T.AdditiveBlending}),0,desk+.015,1.78)
 passing.rotation.set(-Math.PI/2,.0,-.44)
 passing.visible=false
 let passStart=-Infinity,nextPass=null
 const air=atmosphere({scene,cup,texture,mesh,desk})
 const disk=diskettes({put,mesh,mat,texture,desk,box,black,finish,shadow})
 shadow(0,2.61,5.9,2.1)
 scene.traverse(o=>{
  if(!o.isMesh||!o.material.isMeshStandardMaterial)return
  o.receiveShadow=true
  o.castShadow=o!==cap&&o!==knob&&o.parent!==cap&&o.parent!==knob&&o.material!==glass
 })
 // Dynamic contact shadow follows the mouse instead of baking it into the static lamp pass.
 mouse.body.traverse(o=>{o.castShadow=false})
 mouse.cable.castShadow=false
 let view,frame,start,from,zoom=0,w,h
 const mix=T.MathUtils.lerp,smooth=t=>t*t*(3-2*t)
 const reduced=matchMedia('(prefers-reduced-motion: reduce)')
 const still=()=>reduced.matches||root.classList.contains('reduce')
 if(root===document.body)tools=afterHours({world:{scene,group,glass,desktop,quality:()=>qualityMode,finish,put,cyl,black,brass,print:i=>papers?.print(i),powered:()=>powered,renderer},memory,remember,root,mesh,mat,texture,box,desk,cup,disk,lamp,key,pool,still,tune,
  refresh(shadows){
   if(shadows)renderer.shadowMap.needsUpdate=true
   if(root.hasAttribute('data-walk')&&!still()){
    if(!shadows&&busy())return
    lastWalkFrame=performance.now()
    if(lastWalkFrame-lastRain>=50){lastRain=lastWalkFrame;outside(lastWalkFrame*.001)}
    paintRoom();return
   }
   signal(powered,pulseNow,voice,0,expression);paintRoom()},
  quality(mode){if(mode){qualityMode=mode;if(mode!=='Cinema'){fx?.dispose();fx=null}resize()}return qualityMode}})
 const papers=root===document.body?keepsakes({mesh,mat,texture,city:finish.city,root,camera,still}):null
 root.addEventListener('paper-render',()=>paintRoom(),{signal:pressEvents.signal})
 const blinds=control('blinds')
 let opening=memory.open===0?0:1,open=!!opening,liftFrame=0,pull=null
 function positionGrip(){
  if(!blinds)return
  align('blinds',grip,0,.46)
  if(parseFloat(blinds.style.left)>w-28||(root===document.body&&w/h<1.42))blinds.classList.add('dock')
 }
 function moveBlinds(amount,stretch=0){
  if(opening!==amount)root.dispatchEvent(new CustomEvent('blinds-position',{detail:amount}))
  bands.material.opacity=(1-amount)*.065
  opening=amount;lift(amount,stretch,w/h<.94)
  skyFill.intensity=12+28*amount
  positionGrip()
  if(view&&!root.classList.contains('flat'))paintRoom()
 }
 function settleBlinds(){
  remember({open:Number(open)})
  cancelAnimationFrame(liftFrame)
  const start=performance.now(),from=opening,to=Number(open)
  blinds.setAttribute('aria-expanded',String(open))
  blinds.title=open?'Pull to lower blinds':'Pull to raise blinds'
  function step(now){
   const t=still()?1:Math.min(1,(now-start)/740)
   moveBlinds(mix(from,to,smooth(t)),.18*Math.sin(Math.PI*Math.min(1,t*4)))
   if(t<1)liftFrame=requestAnimationFrame(step)
  }
  step(start)
 }
 if(blinds){
  blinds.title=open?'Pull to lower blinds':'Pull to raise blinds'
  blinds.setAttribute('aria-expanded',String(open))
  if(!open)root.dispatchEvent(new CustomEvent('blinds-position',{detail:0}))
  blinds.onkeydown=e=>{
   if(e.key==='Enter'||e.key===' '){e.stopPropagation();if(e.repeat)e.preventDefault()}
  }
  blinds.onpointerdown=e=>{
   if(e.button!==0||pull)return
   blinds.setPointerCapture(e.pointerId)
   pull={id:e.pointerId,y:e.clientY}
  }
  blinds.onpointermove=e=>{
   if(pull?.id!==e.pointerId||blinds.classList.contains('dock'))return
   moveBlinds(opening,T.MathUtils.clamp((e.clientY-pull.y)/130,0,.44))
  }
  blinds.onpointerup=blinds.onpointercancel=blinds.onlostpointercapture=e=>{
   if(pull?.id!==e.pointerId)return
   if(e.type==='pointerup'&&e.clientY>=pull.y-8){open=!open;blinds.blur()}
   pull=null
   settleBlinds()
  }
  blinds.onclick=e=>{if(e.detail===0){open=!open;settleBlinds()}}
 }
 let lastRain=0,flight=[]
 function stopFlight(){
  for(const a of flight)a.cancel()
  flight=[]
 }
 function enterPhone(){
  const rect=screen.getBoundingClientRect()
  const origin=(rect.left+rect.width/2)+'px '+(rect.top+rect.height/2)+'px'
  const play=(node,keys)=>flight.push(node.animate(keys,{duration:820,easing:'cubic-bezier(.34,0,.17,1)'}))
  const title=screen.cloneNode(true)
  title.removeAttribute('id');title.className='flight-glass';title.inert=true;title.querySelectorAll('[data-k]').forEach(b=>b.removeAttribute('data-k'))
  title.style.cssText+=';position:absolute;pointer-events:none;container-type:size;overflow:hidden;border-radius:6%;background:#041612'
  title.querySelector('.boot')?.classList.remove('boot')
  canvas.after(title)
  for(const node of [canvas,title]){
   const transformOrigin=node===canvas?origin:'center'
   play(node,[{transformOrigin,transform:'scale(1)',opacity:1},{transformOrigin,transform:'scale(1.55)',opacity:1,offset:.56},{transformOrigin,transform:'scale(2.2)',opacity:0}])
  }
  flight.at(-1).finished.then(()=>title.remove(),()=>title.remove())
  const content=title.querySelector('.title')
  if(content)play(content,[{scale:1},{scale:.87,offset:.56},{scale:.66,opacity:0}])
  play(screen,[{clipPath:'inset(40% 15% round 6%)',opacity:0},{clipPath:'inset(31% 0 round 6%)',opacity:0,offset:.44},{clipPath:'inset(0 round 3%)',opacity:1}])
  for(const id of ['crt-power','crt-dial']){
   const button=control(id)
   if(button)play(button,[{opacity:0},{opacity:0,offset:.76},{opacity:1}])
  }
 }
 // Soft blue skylight through wet glass, with slow cloud-driven variation.
 function outside(time){
  if(view!=='intro')signal(powered||root.hasAttribute('data-walk')||expression!=='plain',pulseNow,voice,time,expression)
  air(time,lit,qualityMode==="Eco",lamp.rotation.z)
  if(view==='title'&&time>0){
   camera.position.y=-.23+.005*Math.sin(time*1.35)
   camera.rotation.x=-.00032*Math.sin(time*1.35)
  }
  const drift=.045*Math.sin(.127*time)+.029*Math.sin(.237*time)
  // A passing car sweeps the desk even before the player stands up.
  if(time>0&&view!=='intro'&&!root.hasAttribute('data-walk')){
   nextPass??=time+2
   if(time>=nextPass){
    if(time-passStart>9)passStart=time
    nextPass=time+15+Math.random()*24
   }
  }
  const u=(time-passStart)/6
  const crossing=u>0&&u<1&&!still()&&qualityMode!=='Eco'
  const beam=crossing?Math.sin(Math.PI*u)**2*(.14+.86*opening):0
  passing.visible=beam>.001
  passing.material.opacity=beam*.25
  if(crossing)passing.position.x=-7+15*u
  skyFill.position.x=3.6+(crossing?(u-.5)*9*beam:0)
  skyFill.intensity=12+28*opening*(1+drift)+beam*24
  // Reuse the window light so the beam travels over curved surfaces too.
  skyFill.color.setHex(0x8bcaff).lerp(carColor,beam*.72)
  bounce.intensity=lit?1.65+.38*beam:0
  const strike=weatherClock(time,!still()&&!document.hidden&&view!=='intro')
  const light=strike.light*(.055+.945*opening)
  if(light>.26&&lightning.intensity<.16&&!still()){
   canvas.animate([{filter:'brightness(1)'},{filter:'brightness(.86)',offset:.24},{filter:'brightness(1)'}],{duration:950})
  }
  if(light>.04&&lightning.intensity<.16){
   lightning.position.x=2+(strike.x-895)*.022
   stormShadow=true
  }
  // Reuse the initialized shadow map while the storm light is dark.
  // A new strike requests its own shadow pass above.
  lightning.shadow.autoUpdate=!lightning.shadow.map||light>0
  lightning.intensity=light*3.8
  if(light>.10&&qualityMode!=='Eco'){
   lightning.position.x=2+(strike.x-895)*.022+.22*Math.sin(time*11)
   stormShadow=true
  }
  const local=new Date()
  strike.day=Math.max(0,Math.cos((local.getHours()+local.getMinutes()/60-13)*Math.PI/13))
  bands.position.z=1.74+opening*.5+.027*Math.sin(time*.47)
  bands.material.opacity=(1-opening)*(.065+.052*strike.day+.38*strike.light)
  skylight.intensity=(root.hasAttribute("data-walk")?.36:.62)+.105*strike.day+light*1.52+opening*(drift+.13*beam)
  skyFill.intensity+=light*65
  strike.focus=view==='intro'?introFocus:1+zoom
  const sheen=(opening*(.045+drift*.18)+beam*.06+light*.19).toFixed(2)
  if(screen.style.getPropertyValue('--sheen')!==sheen)screen.style.setProperty('--sheen',sheen)
  rain(time,w/h,strike)
 }
 let slow=0,stable=0,adaptive=(navigator.deviceMemory<=4||navigator.hardwareConcurrency<=4) ? .7 : 1,lastWalkFrame=-Infinity
 function weather(now){
  if(document.hidden||root.hasAttribute('data-paused')||still()||root.classList.contains('flat'))return
  const idle=view==='access'||!!document.getElementById('paths')
  // Keep rendering through input. The idle cap and GPU fence limit work.
  const interval=idle?(w<h?125:83):50
  if(!switching&&!busy()&&now-lastWalkFrame>30&&!tools?.reading&&!papers?.reading&&(mouseDirty||now-lastRain>=interval)){
   // Keep a stable cadence on panels whose refresh period does not divide 50ms.
   const elapsed=now-lastRain
   if(!idle&&qualityMode==='Auto'&&elapsed>45&&elapsed<500){
    slow=elapsed>97?slow+1:Math.max(0,slow-1)
    stable=elapsed<69?stable+1:0
    if(slow>22||stable>340){
     adaptive=T.MathUtils.clamp(adaptive+(slow>22?-.15:.075),.5,1)
     slow=stable=0
     const ratio=autoRatio()
     if(Math.abs(renderer.getPixelRatio()-ratio)>.03)renderer.setPixelRatio(ratio)
    }
   }
   mouseDirty=false
   lastRain=elapsed>=interval?now-elapsed%interval:now;outside(now*.001);paintRoom()
  }
  frame=requestAnimationFrame(weather)
 }
 let lastIntro,elapsed=0,introFocus=0
 function draw(now,priming=false){
  const intro=view==='intro'
  // A slow frame or a background tab must never consume the whole camera move.
  if(intro&&!priming){
   if(lastIntro!=null)elapsed+=Math.max(0,Math.min(100,now-lastIntro))
   lastIntro=now
  }
  const t=intro?Math.min(1,elapsed/4050):Math.min(1,Math.max(0,(now-start)/720))
  if(!intro)zoom=mix(from,view==='app'?1:0,smooth(t))
  const a=w/h,flat=view==='app'&&a<1.1
  root.classList.toggle('flat',flat)
  if(blinds)blinds.hidden=intro&&t<1||flat
  tools?.show(view==="title"||(intro&&t===1))
  if(flat)papers?.place(false,w,h)
  if(flat){weatherClock(0,false);mouse.release();zoom=from=1;screen.style.visibility='visible';return}
  introFocus=intro?T.MathUtils.smoothstep(t,.18,.8):1
  const travel=Math.min(1,t*1.12)
  const s=intro?1-travel**3*(10-15*travel+6*travel**2):0
  // Keep the login surface on the glass. Portrait crops the sides of the
  // cabinet so the phone keyboard and six-digit code remain usable.
  const height=view==='access'?Math.max(4.1,Math.min(6.48,h*.0067)):mix(Math.max(6.48,(root.hasAttribute('data-devices')?10.55:5.95)/a),Math.max(4.63,5.93/a),zoom)
  const settle=intro?.13*Math.sin(t*pi*4)*Math.sin(t*pi)**2:0
  camera.position.set(-3*s,-.23+.11*zoom+2.55*s+settle,1.074+height/(2*Math.tan(17*pi/180))+2*s)
  camera.lookAt(2.15*s*T.MathUtils.smoothstep(a,.75,1.5),-.23+.11*zoom+.76*s+settle,0)
  camera.updateMatrixWorld()
  papers?.place(view==='title'||(intro&&t===1),w,h)
  const power=!powered?0:intro?smooth(Math.max(0,Math.min(1,(t-.77)*6))):1
  if(intro)signal(power,pulseNow,voice,still()?0:now*.001)
  indicator.material.opacity=power*.7;led.material.emissiveIntensity=power*3;glass.emissiveIntensity=power*.09;phosphor(power)
  knob.rotation.z=(2-level)*pi/3
  cap.position.z=powered?1.091:1.155
  led.material.color.setHex(power?0xffc17f:0x502619)
  outside(still()?0:now*.001)
  paintRoom()
  if(priming)return
  if(interactive&&(!intro||t===1)){
   positionGrip()
   align('lamp',lampAim,0,1.26)
   align('lamp-chain',pullTarget,0,.46)
   const pull=control('lamp-chain')
   if(pull){
    pull.hidden=pull.classList.contains('dock')||(root===document.body&&control('lamp').hidden)
    const bottom=parseFloat(pull.style.top)+parseFloat(pull.style.width)*.52
    const top=(1-new V(-4.226,.5,.87).project(camera).y)*h/2
    pull.style.top=(top+bottom)/2+'px'
    pull.style.height=Math.max(44,bottom-top)+'px'
   }
   align('rx-voice',buttons[0],.047,.43)
   align('rx-play',buttons[1],.047,.43)
   const a=control('rx-voice'),b=control('rx-play')
   if(a&&b){
    const dx=parseFloat(b.style.left)-parseFloat(a.style.left)
    if(dx<44||root===document.body&&(a.classList.contains('dock')||b.classList.contains('dock'))){
     a.classList.add('dock');b.classList.add('dock')
    }
   }
  }
  align('crt-power',cap,.04,.41)
  align('crt-dial',knob,.083,.46)
  if(!intro||t===1){
   const corner=new V(-2.0925,1.7085,1.074).project(camera)
   const scale=h/height
   Object.assign(screen.style,{left:(1+corner.x)*w/2+'px',top:(1-corner.y)*h/2+'px',width:4.185*scale+'px',height:2.737*scale+'px',visibility:'visible'})
  }
  if(view==='access'){
   screen.setAttribute('data-access-ready','')
   parent.dispatchEvent(new Event('office-glass'))
  }
  if(t<1)frame=requestAnimationFrame(draw)
  else if(intro){view='title';from=zoom;start=now-800;root.dispatchEvent(new Event('studio-ready',{bubbles:true}))}
  else if(!still())frame=requestAnimationFrame(weather)
 }
 function autoRatio(){
  const compact=w/h<.94||Math.min(w,h)<540
  return Math.max(.8,adaptive*Math.min(Math.max(compact?1.25:1.5,devicePixelRatio),compact?1.65:2,Math.sqrt((compact?1850000:7200000)/(w*h))))
 }
 function resize(){
  stopFlight()
  w=canvas.parentElement.clientWidth||innerWidth;h=canvas.parentElement.clientHeight||innerHeight
  place(w/h<.94);lift(opening,0,w/h<.94);renderer.shadowMap.needsUpdate=true
  const ratio=qualityMode==="Eco"?1:qualityMode==="Cinema"?Math.min(2,Math.sqrt(8300000/(w*h))):autoRatio()
  if(renderer.getPixelRatio()!==ratio)renderer.setPixelRatio(ratio)
  renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix()
  if(view){cancelAnimationFrame(frame);draw(performance.now())}
 }
 function resume(){
  if(document.hidden){lastIntro=null;weatherClock(0,false)}
  if(view&&!document.hidden){cancelAnimationFrame(frame);draw(performance.now())}
 }
 window.addEventListener('shift-resume',resume,{signal:pressEvents.signal})
 document.addEventListener('visibilitychange',resume)
 reduced.addEventListener('change',resume)
 resize();window.addEventListener('resize',resize)
 async function prepare(status){
  await assets
  if(disposed)return
  if(papers){
   status('Setting up the desk...')
   await new Promise(resolve=>requestAnimationFrame(resolve))
   if(disposed)return
   papers.build()
  }
  status('Warming up the display...')
  const paint=()=>new Promise(resolve=>requestAnimationFrame(resolve))
  await paint()
  if(disposed)return
  // Include the environment conversion and shadow pass in the pre-roll.
  powered=false
  camera.position.set(-3,4.77,14);camera.lookAt(0,-.78,0)
  await renderer.compileAsync(scene,camera)
  if(disposed)return
  const began=performance.now()
  view='intro'
  try{draw(performance.now(),true)}finally{view=null}
  const gl=renderer.getContext(),sync=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0)
  if(sync){
   gl.flush()
   try{
    while(!gl.isContextLost()&&gl.clientWaitSync(sync,0,0)===gl.TIMEOUT_EXPIRED)await paint()
   }finally{gl.deleteSync(sync)}
  }
  if(gl.isContextLost())throw Error('WebGL unavailable')
  // Seed Auto from the measured warm-up instead of starting every device
  // at supersampled resolution. Steady fast frames restore full quality.
  if(qualityMode==='Auto'&&performance.now()-began>450&&!document.hidden){
   adaptive=.5
   renderer.setPixelRatio(autoRatio())
  }
  await paint()
 }
 // Build hidden geometry alongside desk downloads. Never start the walker
 // or access case data here. Yield so loader paints and Classic still work.
 const yieldTask=()=>window.scheduler?.yield?.()??new Promise(r=>setTimeout(r,0))
 async function buildRoom(){
  if(!tools)return
  while(!disposed&&!gpu.isContextLost()){
   const room=tools.buildBatch()
   if(room){
    // The seated views hide more than a thousand office meshes. Skip their
    // matrices until the room is shown, when the next render updates them all.
    const update=room.updateMatrixWorld
    room.updateMatrixWorld=function(force){if(this.visible)update.call(this,force)}
    return room
   }
   await yieldTask()
  }
 }
 async function warmOffice(room,status){
  if(!room||disposed||gpu.isContextLost())return
  status('Preparing office lighting',86)
  // Compile the extra lighting variants, then hide the group again before
  // any visible frame. Three collects lights synchronously in compileAsync.
  let compiled
  room.visible=true
  try{compiled=renderer.compileAsync(scene,camera)}
  finally{room.visible=false}
  await compiled
  if(disposed||gpu.isContextLost())return
  status('Finishing the room',93)
  const maps=new Set()
  // Keep close-up evidence textures off the GPU until inspected.
  for(const child of room.children)child.traverseVisible(object=>{
   const material=object.material
   if(material)for(const value of Object.values(material)){
    if(value?.isCanvasTexture||(value?.isTexture&&value.image?.complete&&value.image.naturalWidth))maps.add(value)
   }
  })
  let start=performance.now()
  for(const map of maps){
   if(disposed||gpu.isContextLost())return
   renderer.initTexture(map)
   if(performance.now()-start>5){
    await yieldTask()
    start=performance.now()
   }
  }
  performance.mark('office-preloaded')
 }
 let display
 return {
  traffic(){if(!document.hidden&&!still())passStart=performance.now()*.001},
  buildRoom,warmOffice,
  async prepareDisplay(){
   const surface=document.createElement('canvas')
   surface.width=2000
   surface.height=1300
   const ctx=surface.getContext('2d',{alpha:false})
   ctx.fillStyle='#061513'
   ctx.fillRect(0,0,surface.width,surface.height)
   const tube=this.createDisplay(surface)
   display={surface,tube}
   renderer.initTexture(tube.image)
   const previous=crt.material
   let compiled
   try{
    crt.material=tube.material
    compiled=renderer.compileAsync(scene,camera)
   }finally{crt.material=previous}
   await compiled
  },
  mountDisplay(){
   display.tube.activate()
   return display
  },
  // Title, power, camera and tube updates used to submit separate full room
  // renders before the browser could show even one of those frames.
  beginShift(){switching=true;cancelAnimationFrame(frame)},
  endShift(){
   switching=false
   cancelAnimationFrame(frame)
   draw(performance.now())
  },
  createDisplay(surface){
  const ray=new T.Raycaster(),coords=new T.Vector2()
  const image=new T.CanvasTexture(surface)
  image.colorSpace=T.SRGBColorSpace
  image.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy())
  const material=new T.ShaderMaterial({
   uniforms:{image:{value:image},shine:{value:glass.map},roomProbe:{value:null},localMix:{value:0},glare:{value:.14}},
   vertexShader:`
    varying vec2 p;
    varying vec3 ray;
    void main(){
     p=uv;
     vec4 world=modelMatrix*vec4(position,1.);
     vec3 normalWorld=normalize(mat3(modelMatrix)*normal);
     ray=reflect(normalize(world.xyz-cameraPosition),normalWorld);
     gl_Position=projectionMatrix*viewMatrix*world;
    }`,
   fragmentShader:`
    uniform sampler2D image,shine;
    uniform samplerCube roomProbe;
    uniform float localMix,glare;
    varying vec3 ray;
    varying vec2 p;
    void main(){
     vec2 edge=abs(p-.5)*2.;
     vec3 pixel=texture2D(image,p).rgb;
     vec3 ghost=texture2D(image,p+vec2(.0017,0.)).rgb;
     float scan=1.-.065*cos(6.283185*p.y*275.)*(1.-smoothstep(.65,1.25,fwidth(p.y)*275.));
     vec3 reflection=texture2D(shine,p).rgb;
     if(localMix>0.){
      vec3 room=textureCube(roomProbe,normalize(ray+vec3((p-.5)*.23,0.)),1.7).rgb;
      reflection=mix(reflection,room,localMix*(.45+.24*dot(edge,edge)));
     }
     gl_FragColor=vec4((pixel+.046*ghost)*scan*(1.-.21*dot(edge,edge))+glare*min(reflection,vec3(.75)),1.);
     #include <colorspace_fragment>
    }`
  })
  material.onBeforeRender=()=>{
   // The lit tube should still read as phosphor across the room.
   // The separate, powered-off glass keeps its full reflections.
   material.uniforms.glare.value=root.hasAttribute('data-walk')?.022:view==='title'?.05:.14
   material.uniforms.roomProbe.value=glass.envMap
   material.uniforms.localMix.value=glass.envMap&&qualityMode!=='Eco'?.8:0
  }
  // The standing and seated cameras share the same live phosphor texture.
  const refresh=()=>{
    crt.material=powered?material:glass
    material.uniforms.shine.value=glass.map
    image.needsUpdate=true
    if(still()&&!root.classList.contains('flat'))paintRoom()
  }
  return {material,image,activate(){
   crt.userData.liveMaterial=material
   refresh()
  },refresh,hit(x,y){
   const r=canvas.getBoundingClientRect()
   coords.set(2*(x-r.left)/r.width-1,1-2*(y-r.top)/r.height)
   ray.setFromCamera(coords,tools?.camera(camera)??camera)
   const uv=ray.intersectObject(crt,false)[0]?.uv
   return uv&&[uv.x*1000,(1-uv.y)*650]
  },dispose(){delete crt.userData.liveMaterial;crt.material=glass;image.dispose();material.dispose()}}
 },prepare,resize,pointer:mouse.pointer,releaseMouse:mouse.release,key:board.key,resetKeys:board.reset,setRoom(on,enabled){
  if(lit!==on)lighting(on)
  voice=enabled;if(view)resume()
 },speak(pulse,mood='plain'){
  expression=mood
  pulseNow=pulse
  signal(powered||root.hasAttribute('data-walk')||mood!=='plain',pulse,voice,still()?0:performance.now()*.001,mood)
  if(still()&&!root.classList.contains("flat"))paintRoom()
 },setHardware(on,value){
  if(powered===on&&level===value)return
  powered=on;level=value
  if(view){cancelAnimationFrame(frame);draw(performance.now())}
 },setView(next,instant=false){
  cancelAnimationFrame(frame)
  stopFlight()
  if(root===document.body&&next==='app'&&view==='title'&&w/h<1.1&&!instant&&!still())enterPhone()
  if(next==='intro'){lastIntro=null;elapsed=0;zoom=0;screen.style.visibility='hidden'}
  view=next;from=zoom;start=performance.now()-(instant&&next!=='intro'?800:0);draw(performance.now())
 },dispose(){
  display?.tube.dispose()
  if(pendingFrame)gpu.deleteSync(pendingFrame)
  cancelAnimationFrame(liftFrame)
  if(blinds)blinds.onkeydown=blinds.onclick=blinds.onpointerdown=blinds.onpointermove=blinds.onpointerup=blinds.onpointercancel=blinds.onlostpointercapture=null
  disposed=true;lightMeter.disconnect();mirror.remove();fx?.dispose();tools?.dispose();papers?.dispose();mouse.dispose();board.dispose();bounceMap.dispose();chain.dispose();pressEvents.abort();finish.dispose();reflection.dispose();nightReflection.dispose()
  root.classList.remove('night')
  stopFlight();document.removeEventListener('visibilitychange',resume);reduced.removeEventListener('change',resume)
  cancelAnimationFrame(frame);window.removeEventListener('resize',resize)
  scene.traverse(o=>{if(o.isInstancedMesh)o.dispose();o.geometry?.dispose();o.material?.roughnessMap?.dispose();o.material?.aoMap?.dispose();o.material?.map?.dispose();o.material?.dispose()})
  removeTube();optics.dispose();key.shadow.dispose();lightning.shadow.dispose();renderer.dispose();root.classList.remove('flat')
 }}
}
