import * as T from 'three'

export function receiver({put,box,cyl,mesh,texture,mat,black,brass,desk,shadow,finish}){
 const unit=put(new T.Group(),3.91,desk+1.59,-.06)
 shadow(3.91,-.06,2.15,1.23,desk+1.16)
 const alloy=(color,metalness=.36)=>mat(color,{normalMap:finish.panel.normalMap,normalScale:new T.Vector2(.38,.38),roughnessMap:finish.panel.roughnessMap,roughness:.64,metalness})
 const enamel=mat(0xd5e2ca,{...finish.panel,metalness:.28,roughness:.77}),trim=alloy(0xc5b797,.61),charcoal=alloy(0x252d30)
 const ink=(color)=>new T.MeshBasicMaterial({color})
 const plane=(w,h,map,x,y,z,parent=unit)=>mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map,transparent:true}),x,y,z,parent)
 box(1.69,.811,.902,enamel,0,0,0,.076,unit)
 box(1.637,.761,.096,trim,0,0,.427,.045,unit)
 box(1.608,.734,.083,black,0,0,.448,.037,unit)
 const louvers=texture(1024,384,c=>{
  for(let y=18;y<380;y+=38)for(let x=20;x<990;x+=166){
   c.fillStyle='#b9bca77a';c.fillRect(x,y+4,141,17)
   c.fillStyle='#070f12';c.fillRect(x,y,141,17)
  }
 })
 const lid=mesh(new T.PlaneGeometry(1.23,.51),mat(0xffffff,{map:louvers,transparent:true,bumpMap:louvers,bumpScale:.08}),-.085,.4065,-.036,unit)
 lid.rotation.x=-Math.PI/2
 for(const side of [-1,1]){
  const grille=mesh(new T.PlaneGeometry(.606,.384),lid.material,side*.846,0,0,unit)
  grille.rotation.y=side*Math.PI/2
 }
 const plate=texture(2048,960,c=>{
  c.scale(2,2)
  const g=c.createLinearGradient(0,0,0,480)
  for(const [t,v] of [[0,'#727b7b'],[.026,'#364043'],[.66,'#20272a'],[1,'#141819']])g.addColorStop(t,v)
  c.fillStyle=g;c.fillRect(0,0,1024,480)
  for(let j=0;j<480;j++){
   c.fillStyle=j%3?'#b2c3c310':'#00000027'
   c.fillRect(0,j,1024,1)
  }
  c.fillStyle='#0a1012';c.fillRect(731,37,243,250)
  for(let j=0;j<13;j++)for(let i=0;i<12;i++){
   const x=743+i*19+(j%2)*8,y=49+j*19
   for(const [dy,color] of [[3,'#526063'],[0,'#040709']]){
    c.fillStyle=color;c.beginPath();c.arc(x,y+dy,7.6,0,7);c.fill()
   }
  }
  c.fillStyle='#f5e6c8';c.font='bold 58px monospace';c.fillText('SIGINT',748,423)
  c.fillStyle='#efad60';c.font='bold 31px monospace';c.fillText('RX-86',823,350)
 })
 mesh(new T.PlaneGeometry(1.565,.694),mat(0xffffff,{map:plate,emissiveMap:plate,emissive:0x494949,normalMap:finish.panel.normalMap,roughness:.48,metalness:.27}),0,0,.491,unit)
 for(const side of [-1,1]){
  box(.2,.07,.56,black,side*.55,-.399,0,.024,unit)
  for(const y of [-.313,.313]){
   const x=.749*side
   cyl(.026,.026,.018,trim,x,y,.496,unit).rotation.x=Math.PI/2
   box(.04,.007,.004,black,x,y,.506,0,unit).rotation.z=side*.64
  }
 }
 box(1.035,.365,.052,trim,-.218,.133,.498,.024,unit)
 box(1.007,.343,.059,charcoal,-.218,.133,.507,.021,unit)
 const screen=texture(1536,480,()=>{})
 const colors={plain:'#92ffce',wry:'#ffc071',quiet:'#88d5ff',soft:'#a1e6fb',bright:'#c2ff83'}
 const ctx=screen.image.getContext('2d')
 plane(.964,.302,screen,-.218,.133,.538)
 ctx.scale(2,2)
 let last='',frequency='148.65'
 function display(on,voice,pulse,time,mood){
  const blink=voice&&time>0&&!pulse&&((time%7.31)<.14||(time%11.7)<.11)
  const glance=voice&&!pulse&&time%9.8>8.4?18:0
  const local=new Date(),clock=[local.getHours(),local.getMinutes()].map(n=>String(n).padStart(2,'0')).join(':')
  const pose=mood+(blink?'blink':glance?'side':'forward')+clock
  const state=on?(voice?'RX':'MUTE'):''
  if(last===state+pose&&screen.userData.pulse===pulse)return
  last=state+pose;screen.userData.pulse=pulse
  const c=ctx
  const g=c.createRadialGradient(390,140,10,390,125,412)
  g.addColorStop(0,on?'#11483c':'#14201f');g.addColorStop(1,'#020d0f')
  c.fillStyle=g;c.fillRect(0,0,768,240)
  if(on){
   const color=voice?(colors[mood]||colors.plain):'#ffb457'
   c.fillStyle=color;c.shadowColor=color;c.shadowBlur=12
   if(voice){
    // Two phosphor eyes and a tiny segmented mouth in the receiver's left channel.
    const wry=mood==='wry', happy=mood==='bright', low=mood==='quiet'||mood==='soft'
    for(const x of [46,145]){
     const left=x===46
     const height=blink?10:low?39:wry&&left?24:happy?72:pulse?71+9*(pulse%3):60
     const y=low?105:wry&&left?98:89
     c.fillRect(x+glance+(low?-10:0),y-height/2,42,height)
     if(!blink&&wry&&!left)c.fillRect(x+glance-6,25,56,10)
     if(!blink&&low)c.fillRect(x+glance+(left?10:-15),59,27,8)
    }
    const gap=pulse?(low?9:15)+(low?7:14)*(pulse%4):8
    c.fillRect(76,169-gap/2,83,gap)
    if(!low){
     if(!wry)c.fillRect(62,151-gap/2,15,23)
     c.fillRect(159,151-gap/2,15,23)
     if(happy){c.fillRect(48,135-gap/2,15,19);c.fillRect(173,135-gap/2,15,19)}
    }
    c.fillStyle='#4b9584';c.fillRect(225,24,4,192);c.fillStyle=color
   }else{c.font='bold 74px monospace';c.fillText(state,16,133)}
   c.font='bold 94px monospace';c.fillText(frequency,248,99)
   c.font='bold 53px monospace';c.fillText('MHz',622,94)
   c.fillStyle='#69b39b'
   for(let i=0;i<49;i++)c.fillRect(248+i*10,119,3,i%5?10:21)
   c.shadowBlur=0
   c.font='bold 41px monospace';c.fillText(clock,623,202)
   for(let i=0;i<24;i++){
    const v=voice?(pulse?Math.sin(i*.48+pulse)**2*Math.sin(i*Math.PI/23):.045+.12*Math.sin(i*.23)**6):0
    c.fillStyle=voice?color:'#b97744'
    c.fillRect(248+i*15,184-v*37,10,7+v*74)
   }
   if(pulse&&voice){
    c.strokeStyle=color;c.lineWidth=3;c.shadowBlur=6;c.beginPath()
    for(let i=0;i<=94;i++){
     const v=Math.sin(Math.PI*i/94)*(Math.sin(i*.53+pulse)*22+Math.sin(i*.21+pulse*2)*12)
     c.lineTo(248+i*3.8,185+v)
    }
    c.stroke();c.shadowBlur=0
   }
   c.fillStyle='#ffac52';c.fillRect(448,109,9,43)
  }
  c.fillStyle='#00101238'
  for(let y=0;y<240;y+=6)c.fillRect(0,y,768,2)
  const glass=c.createLinearGradient(0,0,58,245)
  for(const [t,col] of [[0,'#d2f6ff49'],[.48,'#c5eaff10'],[.49,'#00000000'],[1,'#01050352']])glass.addColorStop(t,col)
  c.fillStyle=glass;c.fillRect(0,0,768,240)
  screen.needsUpdate=true
 }
 const buttons=['VOICE','PLAY'].map((text,i)=>{
  const x=i?.04:-.47
  box(.479,.227,.049,trim,x,-.189,.5,.023,unit)
  box(.465,.218,.064,black,x,-.189,.505,.022,unit)
  const cap=put(new T.Group(),x,-.189,.551,unit)
  box(.427,.187,.09,alloy(i?0x708580:0xcf612d,.14),0,0,0,.031,cap)
  const decal=texture(512,192,c=>{
   const g=c.createLinearGradient(0,0,0,192)
   for(const [t,col] of [[0,'#ffffff63'],[.1,'#ffffff1e'],[.48,'#00000008'],[1,'#00000056']])g.addColorStop(t,col)
   c.fillStyle=g;c.fillRect(0,0,512,192)
   c.font='bold 116px monospace';c.textAlign='center'
   c.fillStyle='#151b19';c.fillText(text,256,139)
   c.fillStyle='#fff4d9';c.fillText(text,256,134)
   for(const x of [15,476])for(let j=0;j<4;j++){
    c.fillStyle='#15181977';c.fillRect(x,58+j*26,22,9)
    c.fillStyle='#ffffff59';c.fillRect(x,67+j*26,22,4)
   }
  })
  plane(.389,.151,decal,0,0,.046,cap)
  return cap
 })
 cyl(.047,.047,.033,black,.414,-.14,.506,unit).rotation.x=Math.PI/2
 const cone=mesh(new T.CircleGeometry(.162,40),alloy(0x24292b),.522,.114,.495,unit)
 const surround=mesh(new T.TorusGeometry(.159,.013,10,48),charcoal,.522,.114,.498,unit)
 const driver=mesh(new T.SphereGeometry(.065,24,14),alloy(0x45494a),.522,.114,.499,unit)
 const grille=texture(768,768,c=>{
  c.scale(3,3)
  c.fillStyle='#191d20';c.fillRect(0,0,256,256);c.globalCompositeOperation='destination-out'
  for(let y=0;y<25;y++)for(let x=0;x<24;x++){
   c.beginPath();c.arc(x*11+y%2*5,y*11,4.1,0,7);c.fill()
  }
 })
 mesh(new T.PlaneGeometry(.364,.364),mat(0xbfc7c4,{map:grille,alphaTest:.48,metalness:.42,roughness:.5}),.522,.114,.532,unit)
 for(const x of [.328,.716])box(.012,.396,.024,trim,x,.114,.525,.005,unit)
 for(const y of [-.078,.306])box(.398,.012,.024,trim,.522,y,.525,.005,unit)
 const pilot=mesh(new T.SphereGeometry(.032,20,12),ink(0x7bffc4),.414,-.14,.523,unit)
 const aerial=put(new T.Group(),.49,.42,-.28,unit)
 aerial.rotation.z=-.23
 cyl(.013,.022,1.063,trim,0,.535,0,aerial)
 for(const y of [.15,.59,1.055])cyl(.024,.024,.037,brass,0,y,0,aerial)
 cyl(.05,.069,.128,black,0,.04,0,aerial)
 const place=portrait=>{
  unit.position.set(...(portrait?[.76,2.413,.25]:[3.91,desk+1.59,-.06]))
  unit.rotation.y=portrait?-.055:-.16
 }
 const rxLight=put(new T.PointLight(0x72ffbc,0,1.16),-.22,.09,.78,unit)
 function signal(on,pulse,voice=true,time=0,mood='plain'){
  const excursion=on&&pulse&&voice&&time?.006*Math.sin(time*38+pulse):0
  driver.scale.z=.31+excursion*12
  cone.position.z=.501+excursion
  rxLight.intensity=on&&voice?(pulse?.053+.018*(pulse%3):.014):0
  pilot.scale.setScalar(on&&voice&&pulse?1.47:1)
  pilot.material.color.set(!on?0x281903:voice?(colors[mood]||colors.plain):0xff713f)
  rxLight.color.copy(pilot.material.color)
  buttons[0].position.z=voice?.546:.568
  buttons[1].position.z=buttons[1].userData.down?.539:.565
  display(on,voice,on&&voice?pulse:0,time,mood)
 }
 return {signal,place,buttons,tune(value){frequency=value;last=''}}
}
