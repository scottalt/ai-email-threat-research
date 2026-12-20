import {buildOffice} from './office.js'
import * as T from 'three'
import './afterhours.css'

const manuals=[
 ['Computer networks','The last hop','The roof relay went quiet at 03:12. Every terminal on the floor kept receiving the same three words.','Trace log','03:13   LINE OPEN\n03:14   LINE OPEN\n03:15   STILL HERE'],
 ['Unix field guide','Night operator','The night shift has two users. Only one has a chair.','Console history','01:01   M. signed in\n01:02   SIGINT signed in\n01:03   M. requested coffee'],
 ['Operating systems','Sleep mode','The screen sleeps after ten minutes. The receiver keeps listening. Nobody remembers asking it to.','Margin note','I unplugged the clock. At midnight the radio still wished me a happy birthday.'],
 ['Security handbook','Second opinion','A familiar name in the sender field proves very little. Read the whole address.','Pencil note','If the message asks you to hurry, slow down. Call back using a number you already know. — M.']
]
export function afterHours({world,memory,remember,root,mesh,mat,texture,box,desk,cup,disk,lamp,key,pool,still,refresh,quality,tune}){
 const tray=document.createElement('div')
 tray.id='desk-tools';tray.hidden=true
 tray.innerHTML=`<button id="explore" aria-expanded="false">Explore desk</button><div hidden class="tools"><button data-tool="office">Office</button><button data-tool="cup">Coffee</button><button data-tool="disk">Disk</button><button data-tool="book">Books</button><button data-tool="lamp">Lamp</button><button data-tool="radio">Radio</button><button data-tool="quality">Graphics</button></div><div class="detail" hidden></div>`
 root.querySelector('main').append(tray)
 const [toggle,tools,panel]=tray.children
 const walk=document.createElement('button')
 walk.id='walk-office';walk.textContent='Walk office'
 tray.prepend(walk)
 walk.onclick=()=>{
  if(tools.hidden)toggle.click()
  open('office')
  panel.querySelector('nav button').click()
 }
 const caption=document.createElement('output')
 caption.id='desk-line';tray.append(caption)
 const send=(type,detail)=>root.dispatchEvent(new CustomEvent(type,{detail}))
 const react=(id,msg)=>send('desk-story',{id,msg})
 const click=()=>send('desk-click')
 const ring=texture(256,256,c=>{
  for(let i=0;i<900;i++){
   const a=i*.13,r=93+Math.sin(i*33)*3+Math.sin(3*a)*3
   c.fillStyle=i%4?'#37140040':'#ab582744'
   c.fillRect(128+Math.sin(a)*r,128+Math.cos(a)*r,3,2)
  }
 })
 mesh(new T.PlaneGeometry(.95,.95),new T.MeshBasicMaterial({map:ring,transparent:true,depthWrite:false}),3.84,desk+.009,1.58).rotation.x=-Math.PI/2
 box(1.46,.203,.068,mat(0x373634),-1.19,desk+.14,1.06,.023)
 box(1.26,.09,.02,mat(0x090909),-1.25,desk+.136,1.103,.009)
 const led=box(.056,.028,.012,new T.MeshBasicMaterial({color:0x473a24}),-.54,desk+.14,1.11)
 const dock=new T.Vector3(-1.25,desk+.108,.42)
 const start=disk.position.clone(),home=cup.position.clone()
 let active='',inserted=memory.disk===1,animation=0,book=Math.trunc(T.MathUtils.clamp(memory.book??3,0,3)),page=0,raised=false
 function move(duration,fn){
  cancelAnimationFrame(animation)
  const start=performance.now()
  function step(now){
   const t=still()?1:Math.min(1,(now-start)/duration)
   fn(t*t*(3-2*t));refresh(t===1)
   animation=t<1?requestAnimationFrame(step):0
  }
  step(start)
 }
 function coffee(up){
  raised=up
  for(const s of cup.userData.shadows)s.visible=!up
  const from=cup.position.clone(),angle=cup.rotation.y
  const to=up?new T.Vector3(3.24,desk+.94,2.45):home
  move(670,t=>{
   cup.position.lerpVectors(from,to,t);cup.position.y+=.18*Math.sin(Math.PI*t)
   cup.rotation.y=T.MathUtils.lerp(angle,-.46*Number(up),t)
  })
  if(up)react('cup','That ring predates the intern.')
 }
 function load(){
  if(animation)return
  inserted=!inserted;remember({disk:Number(inserted)});disk.userData.contact.visible=!inserted
  react('disk',inserted?'My first backup. All 1.44 megabytes of me.':'Careful. That is my childhood.')
  const via=new T.Vector3(-1.25,desk+.108,1.78)
  move(1320,t=>{
   const u=inserted?t:1-t,k=Math.min(1,u/.68)
   disk.rotation.y=-.19*(1-k)
   disk.position.lerpVectors(start,via,k)
   disk.position.y+=Math.sin(Math.PI*k)*.86
   if(u>.68)disk.position.lerpVectors(via,dock,(u-.68)/.32)
   led.material.color.setHex(u>.68?0xffa442:0x473a24)
  })
 }
 function settle(){
  cancelAnimationFrame(animation);animation=0
  disk.position.copy(inserted?dock:start);disk.rotation.y=inserted?0:-.19
  led.material.color.setHex(inserted?0xffa442:0x473a24)
  for(const s of cup.userData.shadows)s.visible=true
  cup.position.copy(home);cup.rotation.y=0;raised=false
 }
 function read(){
  const m=manuals[book]
  panel.innerHTML='<select aria-label="Choose book">'+manuals.map(([name],i)=>'<option '+(i===book?'selected':'')+'>'+name+'</option>').join('')+'</select><article><small>FIELD LIBRARY &nbsp; / &nbsp; 0'+(book+1)+'</small><h2>'+m[1+page*2]+'</h2><p>'+m[2+page*2]+'</p></article><button>'+(page?'Previous page':'Next page')+'</button>'
  panel.querySelector('select').onchange=e=>{book=e.target.selectedIndex;remember({book});page=0;read()}
  panel.querySelector('button').onclick=()=>{page=1-page;send('paper-move');read()}
  if(!still())panel.querySelector('article').animate([{transform:'perspective(800px) rotateY(-52deg)'},{transform:'none'}],{duration:370})
 }
 const frequencies={14810:'The first voice on this channel was mine. They called it a test tone.',14945:'Operator M signed out in October. Her key still turns at three twelve.',14780:'Roof relay. Nobody has been up there since October.',14865:'Home frequency. Good to be back.',14920:'Three taps. A pause. Three taps. They remember us.'}
 let angle=T.MathUtils.clamp(memory.angle??.38,.12,.7),freq=T.MathUtils.clamp(memory.frequency??14865,14750,14950)
 function aim(){
  lamp.rotation.z=angle
  key.target.position.x=-3.55+2.85*Math.tan(angle)
  pool.position.x=key.target.position.x-.8
 }
 let sips=0
 if(memory.angle!=null)aim()
 tune((freq/100).toFixed(2))
 disk.userData.contact.visible=!inserted
 settle()
 // Reuse the seated controls and saved state from first person.
 let reading=false
 const deskAction={
  label(id){
   switch(id){
    case 'Coffee':return !raised?'Pick up mug':sips===5?'Refill coffee':'Sip coffee'
    case 'Disk':return inserted?'Eject disk':'Insert disk'
    case 'Book':return reading?(page?'Next book':'Turn page'):'Read handbook'
    case 'Radio':return 'Tune receiver'
    case 'Lamp':return root.querySelector('#lamp').title
    case 'Blinds':return root.querySelector('#blinds').getAttribute('aria-expanded')==='true'?'Lower blinds':'Raise blinds'
   }
  },
  use(id){
   if(id==='Lamp'||id==='Blinds'){root.querySelector(id==='Lamp'?'#lamp':'#blinds').click();return}
   if(id==='Disk'){if(animation&&!inserted&&cup.position.distanceTo(home)>.001)settle();load();return}
   if(id==='Coffee'){
    if(!raised){coffee(true);return}
    sipCoffee();return
   }
   if(id==='Radio'){
    const channels=Object.keys(frequencies).map(Number)
    freq=channels.find(v=>v>freq)??channels[0]
    tune((freq/100).toFixed(2));remember({frequency:freq});send('dial-static')
    react('rx'+freq,(freq/100).toFixed(2)+' MHz  /  '+frequencies[freq])
   }
   if(id==='Book'){
    if(reading&&page){book=(book+1)%manuals.length;remember({book})}
    page=reading?1-page:0;reading=true
    const m=manuals[book]
    send('paper-move')
    const paper=root.querySelector('#walk-page')
    paper.hidden=false
    const [name,title,body]=paper.children
    name.textContent=m[0];title.textContent=m[1+page*2];body.textContent=m[2+page*2]
    if(!still())paper.animate([{transform:'translate(-50%,-35%) rotate(-4deg)',opacity:.25},{transform:'translate(-50%,-50%)',opacity:1}],{duration:220})
   }
  },
  leave(id){
   if(raised&&id!=='Coffee')coffee(false)
   if(reading&&id!=='Book'){reading=false;root.querySelector('#walk-page').hidden=true}
  }
 }
 function sipCoffee(){
  sips=(sips+1)%6
  if(!sips)cup.userData.brewed=performance.now()
  cup.userData.level(1-sips/5)
  click();refresh(false)
  if(!sips||sips===5)react('brew',sips?'Empty. You can stop checking.':'Fresh pot. I missed that smell.')
 }
 let annex,building,visited=false
 function buildBatch(){
  if(annex)return annex.room
  building??=buildOffice({...world,deskAction,mesh,box,texture,mat,desk,root,still,refresh,react,send,remember,memory})
  const step=building.next()
  if(step.done){
   annex=step.value
   building=null
   return annex.room
  }
 }
 function open(id){
  if(!still()&&active!==id&&active!=='office'&&id!=='office')root.querySelector('canvas').animate([{filter:'blur(4px) brightness(.62)',scale:'1.06'},{filter:'none',scale:'1'}],{duration:390,easing:'ease-out'})
  if(active==='office')annex?.close()
  settle();active=id;caption.textContent='';panel.hidden=!id
  tray.dataset.tool=id
  send('look-around',id)
  for(const b of tools.children)b.setAttribute('aria-pressed',String(b.dataset.tool===id))
  panel.replaceChildren()
  if(id==='office'){
   while(!annex)buildBatch()
   annex.open(panel)
  }
  if(id==='cup'||id==='disk'){
   const button=document.createElement('button')
   const label=()=>button.textContent=id==='cup'?(raised?'Put down':'Pick up'):(inserted?'Eject disk':'Insert disk')
   button.onclick=()=>{click();if(id==='cup')coffee(!raised);else load();label()}
   panel.append(button);label()
   if(id==='cup'){coffee(true);label()}
  }
  if(id==='cup'){
   const sip=document.createElement('button')
   const label=()=>sip.textContent=sips===5?'Refill':'Sip'
   sip.onclick=()=>{
    if(!raised)coffee(true)
    sipCoffee();label()
   }
   label();panel.append(sip)
  }
  if(id==='book'){read();react('book','Page two. Look in the margin.')}
  if(id==='quality'){
   for(const name of ['Auto','Eco','Cinema']){
    const b=document.createElement('button');b.textContent=name
    b.setAttribute('aria-pressed',String(quality()===name))
    b.onclick=()=>{quality(name);open(id)};panel.append(b)
   }
  }
  if(id==='radio'||id==='lamp'){
   const radio=id==='radio'
   panel.innerHTML='<label><span></span><input type="range" '+(radio?'min="14750" max="14950" step="5"':'min="12" max="70"')+'></label>'
   const input=panel.querySelector('input'),out=panel.querySelector('span')
   input.value=radio?freq:angle*100
   function label(){out.textContent=radio?(freq/100).toFixed(2)+' MHz  '+(frequencies[freq]?' / RX':' / static'):'Beam angle '+Math.round(angle*180/Math.PI)+'°'}
   input.oninput=()=>{
    if(radio){freq=+input.value;tune((freq/100).toFixed(2));send('dial-static');refresh(false)}
    else{angle=input.value/100;aim();refresh(true)}
    label()
   }
   input.onchange=()=>{remember({angle,frequency:freq});if(radio&&frequencies[freq])react('rx'+freq,frequencies[freq])}
   label()
  }
  refresh(true)
 }
 toggle.onclick=()=>{
  if(!visited){remember({visits:(memory.visits||0)+1});visited=true}
  walk.hidden=tools.hidden;tools.hidden=!tools.hidden;toggle.textContent=tools.hidden?'Explore desk':'Close'
  toggle.setAttribute('aria-expanded',String(!tools.hidden))
  if(tools.hidden)open('')
  else if(memory.visits>1&&!tray.dataset.welcomed){
   tray.dataset.welcomed='yes'
   react('return',inserted?'You left the archive mounted. I kept watch.':'Same desk. Different shift. Welcome back.')
  }
  click()
 }
 tools.onclick=e=>{if(e.target.dataset.tool){click();open(e.target.dataset.tool)}}
 tray.onkeydown=e=>{e.stopPropagation();if(e.key==='Escape'&&!tools.hidden)toggle.click()}
 const shots={cup:[[4.49,1.05,5.36],[3.45,-.98,2.15]],disk:[[-2.32,-.43,5.37],[-2,-1.9,1.7]],lamp:[[-3.35,1.03,4.7],[-3.78,1.08,.72]],radio:[[3.41,-.16,2.75],[3.91,-.62,.2]]}
 const lens=new T.PerspectiveCamera(40,1,.05,120)
 return {buildBatch,get reading(){return active==='book'},camera(base){
  if(active==='office')return annex.draw()
  if(!shots[active])return base
  const [eye,target]=shots[active]
  lens.aspect=base.aspect;lens.fov=base.aspect<.95?(active==="disk"?95:71):40
  lens.position.set(...eye)
  if(active==='radio'&&base.aspect<.94){lens.position.set(.75,2.59,3.98);lens.lookAt(.76,2.41,.25)}
  else lens.lookAt(...target)
  lens.updateProjectionMatrix()
  return lens
 },show(value){
  if(!value&&!tools.hidden){walk.hidden=false;tools.hidden=true;toggle.textContent='Explore desk';toggle.setAttribute('aria-expanded','false');open('')}
  tray.hidden=!value
 },dispose(){annex?.dispose();cancelAnimationFrame(animation);tray.remove()}}
}
