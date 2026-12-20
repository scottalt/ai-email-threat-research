import {CircleGeometry,PlaneGeometry,TorusGeometry} from 'three'

// Original print work, drawn once. The same ink speckle survives every visit.
function stock(c,count){
 let seed=312
 const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
 for(let i=0;i<count;i++){
  c.fillStyle=i%2?'#28170722':'#fff4c625'
  c.fillRect(rand()*c.canvas.width,rand()*c.canvas.height,rand()*3+.6,rand()*2+.5)
 }
}
function poster(c){
 c.fillStyle='#eadab3';c.fillRect(0,0,768,1080)
 c.fillStyle='#153640';c.fillRect(32,32,704,1016)
 const type=(text,x,y,size,color='#ffeac1')=>{
  c.fillStyle=color;c.font='bold '+size+'px monospace';c.fillText(text,x,y)
 }
 type('NORTH RELAY',66,147,94)
 type('METROPOLITAN BROADCAST SERVICE',70,192,26,'#93c6ba')
 c.save();c.beginPath();c.rect(58,223,652,598);c.clip()
 c.fillStyle='#ec7748';c.beginPath();c.arc(455,512,248,0,Math.PI*2);c.fill()
 for(let i=0;i<48;i++){
  const y=509+i*7
  c.fillStyle='#153640';c.fillRect(86,y,630,i*.18)
 }
 for(let i=0;i<22;i++){
  const y=632+Math.cos(i*9)*82,x=56+i*31
  c.fillStyle='#0a242e';c.fillRect(x,y,33,270)
  if(i%3===0)c.fillRect(x+7,y-27,2,28)
  for(let j=0;j<12;j+=2)if((i+j)%3){c.fillStyle='#ffd282';c.fillRect(x+5,y+j*12,6,5)}
 }
 c.strokeStyle='#ffebc3';c.lineWidth=7
 for(let i=0;i<6;i++){
  const d=18+i*12,y=365+i*74
  c.beginPath();c.moveTo(303-d,y);c.lineTo(303+d+12,y+74);c.moveTo(303+d,y);c.lineTo(303-d-12,y+74);c.stroke()
 }
 for(const side of [-1,1]){
  c.beginPath();c.moveTo(303,342);c.lineTo(303+side*90,813);c.stroke()
  for(const r of [36,64,92]){
   const a=side>0?0:Math.PI
   c.beginPath();c.arc(303,331,r,a-.86,a+.86);c.stroke()
  }
 }
 c.beginPath();c.arc(303,331,14,0,7);c.fillStyle='#ffeac1';c.fill()
 c.restore()
 type('AFTER MIDNIGHT',67,916,70)
 type('AM  860    /    ON AIR SINCE 1968',70,988,27,'#ebab6e')
 stock(c,46000)
}

export function nightShift({back,right,left,coat,texture,mat,mesh,group,box,rod,dark,brass,wood,cloth,shade}){
 const ink=(map,strength=.32)=>mat(0xffffff,{map,emissive:0xffffff,emissiveMap:map,emissiveIntensity:strength,roughness:.79})
 const print=group(6.33,1.06,.24,0,back)
 print.rotation.z=-.019
 shade(back,6.36,.98,.136,5.3,7.11,0xffffff,.68,false,true)
 box(print,dark,0,0,0,4.34,6,.19,.046)
 box(print,brass,0,0,.097,4.13,5.81,.018,.008)
 const art=texture(768,1080,poster)
 mesh(new PlaneGeometry(4.03,5.67),ink(art,.49),0,0,.112,print)

 // M's clock caught at the minute of the last transmission.
 const clock=group(-3.46,2.41,.25,0,right)
 shade(right,-3.44,2.33,.138,4.25,4.25,0xffffff,.62,false,true)
 rod(clock,dark,0,0,.13,1.56,.28).rotation.x=Math.PI/2
 mesh(new TorusGeometry(1.405,.158,18,96),dark,0,0,.29,clock)
 mesh(new TorusGeometry(1.282,.028,10,96),brass,0,0,.334,clock)
 const dial=texture(768,768,c=>{
  c.fillStyle='#eadbb5';c.fillRect(0,0,768,768)
  c.save();c.translate(384,384)
  c.fillStyle='#272922';c.textAlign='center'
  for(let i=0;i<60;i++){
   c.fillRect(i%5?-2:-5,-365,i%5?4:10,i%5?15:34)
   c.rotate(Math.PI/30)
  }
  c.font='bold 74px Arial'
  for(let i=1;i<=12;i++)c.fillText(i+'',270*Math.sin(i*Math.PI/6),26-270*Math.cos(i*Math.PI/6))
  c.font='bold 24px monospace';c.fillText('MERIDIAN',0,-124)
  c.font='19px monospace';c.fillText('SYNCHRONOUS',0,156)
  c.restore();stock(c,16000)
 })
 mesh(new CircleGeometry(1.29,96),ink(dial,.46),0,0,.321,clock)
 function hand(angle,length,width,depth,material){
  const pivot=group(0,0,depth,0,clock)
  pivot.rotation.z=-angle
  box(pivot,material,0,length*.42,0,width,length*1.16,.018,.008)
  return pivot
 }
 const hour=hand(3.2*Math.PI/6,.71,.081,.354,dark)
 const minute=hand(12*Math.PI/30,1.04,.054,.38,dark)
 const second=hand(0,1.11,.019,.407,mat(0xe34222,{emissive:0x6f1304}))
 rod(clock,brass,0,0,.438,.067,.062).rotation.x=Math.PI/2

 // Worn archive boxes, lids, finger pulls and individually printed labels.
 const board=texture(768,512,c=>{
  const gradient=c.createLinearGradient(0,0,0,512)
  for(const [y,color] of [[0,'#765335'],[.14,'#ad814d'],[.16,'#604527'],[.27,'#ba965f'],[.9,'#c09c63'],[1,'#936941']])gradient.addColorStop(y,color)
  c.fillStyle=gradient;c.fillRect(0,0,768,512)
  for(let x=0;x<768;x+=7){
   c.fillStyle='#60402216';c.fillRect(x,0,3,512)
   c.fillStyle='#ffe5b213';c.fillRect(x+3,0,2,512)
  }
  c.strokeStyle='#775932';c.lineWidth=4;c.strokeRect(6,5,755,500)
  stock(c,32000)
 })
 const kraft=mat(0xffffff,{map:board,bumpMap:board,bumpScale:.027,roughness:.94})
 const lid=mat(0xdfc18e,{...cloth,roughness:.87})
 const tape=mat(0xbf9049,{roughness:.4,transparent:true,opacity:.67})
 for(const [i,title] of ['NIGHT LOGS','AIR CHECKS'].entries()){
  const carton=group(-4.54+i*2.1,-1.721,1.91,i ? .11 : -.07,left)
  box(carton,kraft,0,.626,0,1.89,1.25,1.72,.035)
  box(carton,lid,0,1.234,0,1.968,.216,1.8,.031)
  box(carton,tape,-.617,1.347,0,.245,.005,1.79)
  box(carton,tape,-.617,1.223,.905,.245,.242,.006)
  box(carton,dark,0,.857,.864,.62,.148,.016,.007)
  box(carton,wood,0,.777,.876,.62,.019,.019)
  const label=texture(512,192,c=>{
   c.fillStyle='#e8dcbd';c.fillRect(0,0,512,192)
   c.strokeStyle='#853f2c';c.lineWidth=4;c.strokeRect(10,10,492,172)
   c.fillStyle='#763425';c.font='bold 26px monospace';c.fillText('NORTH RELAY    /    ARCHIVE 0'+(i+1),27,53)
   c.fillStyle='#2e3431';c.font='bold 61px monospace';c.fillText(title,27,123)
   c.font='25px monospace';c.fillText(i?'OCT - DEC    /   1986':'JUL - SEP    /   1986',30,161)
   stock(c,3200)
  })
  mesh(new PlaneGeometry(1.41,.529),ink(label),0,.397,.867,carton)
  shade(carton,0,.004,0,2.27,2.03,0xffffff,.63,true,true)
 }
 // Enamel station pin with a raised brass rim on the left lapel.
 const badge=group(-.435,1.581,.589,0,coat)
 badge.rotation.z=.12
 rod(badge,brass,0,0,0,.146,.045).rotation.x=Math.PI/2
 const insignia=texture(256,256,c=>{
  c.fillStyle='#155456';c.fillRect(0,0,256,256)
  c.fillStyle='#ffe3a1';c.font='bold 89px monospace';c.fillText('06',74,180)
  for(let i=0;i<9;i++)c.fillRect(62+i*16,95,8,-12-42*Math.abs(Math.sin(i*2.7)))
  stock(c,1200)
 })
 mesh(new CircleGeometry(.128,48),ink(insignia,.7),0,0,.025,badge)
 let last=-1
 return (time,closed)=>{
  const phase=time%1
  if(closed){
   // Sync with the receiver once the relay is restored.
   const stamp=Math.floor(Date.now()/1000)
   if(stamp===last)return false
   const now=new Date(stamp*1000)
   const minutes=now.getMinutes()+now.getSeconds()/60
   hour.rotation.z=-(now.getHours()+minutes/60)*Math.PI/6
   minute.rotation.z=-minutes*Math.PI/30
   second.rotation.z=-now.getSeconds()*Math.PI/30
   const tick=stamp===last+1
   last=stamp
   return tick
  }
  if(last!==-1){
   last=-1
   hour.rotation.z=-3.2*Math.PI/6
   minute.rotation.z=-12*Math.PI/30
  }
  second.rotation.z=-Math.PI*1.47-Math.sin(phase*23)*Math.exp(-phase*8)*.083
 }
}
