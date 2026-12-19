import * as T from 'three'

// A shared set of silkscreened, milled faceplates. Model the parts that
// stand proud of the rack in 3D and keep the etched detail on the panels.
export function rackParts(texture,mat,finish){
 let seed=1193
 const random=()=>((seed=Math.imul(seed,16807)>>>0)/4294967296)
 const plates=['LINE RECEIVER','CHANNEL SELECT','CARRIER SYNC','POWER SUPPLY'].map((name,type)=>{
  const map=texture(1536,336,c=>{
   const g=c.createLinearGradient(0,0,0,336)
   const base=['#485962','#2d393d','#445455','#645e52'][type]
   for(const [p,color] of [[0,'#adb2a7'],[.034,base],[.84,base],[1,'#151e20']])g.addColorStop(p,color)
   c.fillStyle=g;c.fillRect(0,0,1536,336)
   const rect=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h)}
   const text=(str,x,y,size,color='#dedac2')=>{c.font='bold '+size+'px monospace';c.fillStyle=color;c.fillText(str,x,y)}
   for(let y=0;y<336;y++)rect(0,y,1536,1,random()>.5?'#fff7da0d':'#080d1219')
   for(let i=0;i<2400;i++)rect(random()*1536,random()*336,random()*5,random()*2,random()>.5?'#00000029':'#fffac329')
   rect(79,40,19,34,type===3?'#de894c':'#97cab7')
   text(name,115,68,31)
   rect(78,85,413,2,'#1c2223')
   text('TT  /  PCM-86',80,293,23)
   for(let j=0;j<8;j++){
    const x=623+j*105
    rect(x-33,44,68,43,'#758382');rect(x-34,39,68,44,'#11191b')
    text(['PWR','RX','TX','CLK','AUX','DSP','SYN','ERR'][j],x-21,30,17)
   }
   for(let j=0;j<5;j++){
    rect(314+j*35,267,21,26,'#162023')
    rect(316+j*35,270,16,6,'#0a0f11')
   }
   for(let j=0;j<120;j++){
    const x=random()*1520
    rect(x,random()<.5?7:324,random()*12,2,'#fff8c861')
   }
  })
  return mat(0xffffff,{map,metalness:.29,roughness:.58,normalMap:finish.panel.normalMap,normalScale:new T.Vector2(.26,.26)})
 })
 const side=texture(512,1024,c=>{
  c.fillStyle='#243039';c.fillRect(0,0,512,1024)
  for(let i=0;i<3;i++)for(let j=0;j<18;j++){
   const y=60+i*342+j*11
   for(let x=35;x<470;x+=148){
    c.fillStyle='#647378';c.fillRect(x,y+2,136,7)
    c.fillStyle='#0c1417';c.fillRect(x,y,136,7)
   }
  }
  c.fillStyle='#b1aa91';c.fillRect(45,867,196,85)
  c.fillStyle='#1b2121';c.font='bold 19px monospace';c.fillText('RELAY  /  TT-86',54,892)
  for(let i=0;i<42;i++)c.fillRect(55+4*i,902,1+random()*2,34)
 })
 const sideMat=mat(0xffffff,{map:side,bumpMap:side,bumpScale:.09,roughness:.55,metalness:.31})
 // The top channel monitors are backlit moving-coil meters. Lower
 // supply modules have intake guards instead of another bank of louvers.
 const meters=texture(1024,216,c=>{
  c.fillStyle='#0e1316';c.fillRect(0,0,1024,216)
  for(let i=0;i<3;i++){
   c.save();c.translate(172+i*340,0)
   const fill=c.createRadialGradient(0,159,3,0,135,191)
   fill.addColorStop(0,'#fff1c3');fill.addColorStop(.68,'#ecc17c');fill.addColorStop(1,'#814821')
   c.fillStyle=fill;c.fillRect(-150,14,300,187)
   c.fillStyle='#382113';c.textAlign='center';c.font='bold 21px monospace'
   c.fillText(['LINE  A','LINE  B','VU'][i],0,153)
   for(let j=-15;j<=15;j++){
    c.save();c.translate(0,216);c.rotate(j*.049)
    c.fillStyle=j>8?'#af3b15':'#362519';c.fillRect(-1.5,-169,3,j%5?12:26)
    if(j%5===0)c.fillText(String(j-5),0,-120)
    c.restore()
   }
   c.restore()
  }
 })
 const dial=new T.MeshStandardMaterial({map:meters,emissiveMap:meters,emissive:0xffcb88,emissiveIntensity:.78,roughness:.38})
 const dialHands=[]
 const supply=texture(1024,216,c=>{
  c.fillStyle='#0a0f12';c.fillRect(0,0,1024,216)
  for(let i=0;i<4;i++){
   const x=128+256*i
   c.strokeStyle='#657075';c.lineWidth=5
   for(let r=20;r<105;r+=15){c.beginPath();c.arc(x,108,r,0,7);c.stroke()}
   c.beginPath();c.moveTo(x-72,36);c.lineTo(x+72,180);c.moveTo(x+72,36);c.lineTo(x-72,180);c.stroke()
  }
 })
 const guard=new T.MeshStandardMaterial({map:supply,bumpMap:supply,bumpScale:.12,roughness:.59})
 return {plates,
  update(time){
   dialHands.forEach((arm,i)=>arm.rotation.z=.19+.17*Math.sin(time*2.8+i*4)+.065*Math.sin(time*8+i))
  },
  face(group,row,y,vent,black){
   const plate=new T.Mesh(new T.BoxGeometry(1.83,.34,.046),row===0?dial:row===12?guard:vent)
   plate.position.set(.48,y-.067,1.85);plate.receiveShadow=true;group.add(plate)
   if(row===0)for(let i=-1;i<=1;i++){
    const arm=new T.Group()
    arm.position.set(.48+i*.61,y-.219,1.878)
    const needle=new T.Mesh(new T.BoxGeometry(.009,.246,.008),black)
    needle.position.y=.121;arm.add(needle);group.add(arm);dialHands.push(arm)
   }
  },
  fit(group,nickel,black){
  for(const sign of [-1,1]){
   const panel=new T.Mesh(new T.PlaneGeometry(3.12,9.97),sideMat)
   panel.rotation.y=sign*Math.PI/2;panel.position.x=sign*1.741;group.add(panel)
  }
  const parts=[]
  for(const sign of [-1,1]){
   for(let i=0;i<13;i++){
    const y=4.78-i*.79
    for(const offset of [-.207,.207])parts.push([sign*1.479,y+offset,1.915,.061,.064,.215])
    parts.push([sign*1.479,y,2.009,.061,.47,.065])
   }
  }
  const bars=new T.InstancedMesh(new T.BoxGeometry(),nickel,parts.length)
  parts.forEach(([x,y,z,w,h,d],i)=>bars.setMatrixAt(i,new T.Matrix4().makeScale(w,h,d).setPosition(x,y,z)))
  bars.castShadow=bars.receiveShadow=true
  group.add(bars)
  const rims=new T.InstancedMesh(new T.TorusGeometry(.082,.018,8,24),black,26)
  for(let i=0;i<26;i++)rims.setMatrixAt(i,new T.Matrix4().makeTranslation(i%2?1.48:-1.48,4.78-Math.floor(i/2)*.79,1.857))
  group.add(rims)
 }}
}
