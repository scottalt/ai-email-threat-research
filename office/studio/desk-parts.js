import * as T from 'three'

// A continuous mould contour, split at the key gaps so the caps have real edges.
export function deskMouse({memory={},remember=()=>{},put,mesh,mat,box,line,texture,desk,shadow,black,finish,active,still,render}){
 box(1.89,.026,1.86,mat(0x293435,{...finish.cloth,roughness:.94}),3.45,desk+.014,2.97,.012)
 desk+=.028
 const body=put(new T.Group(),3.27,desk,2.81)
 body.rotation.y=-.38
 const contact=shadow(3.27,2.81,1.47,1.55)
 const stipple=texture(512,512,c=>{
  const im=c.createImageData(512,512)
  let seed=4528
  for(let i=0;i<im.data.length;i+=4){
   seed=16807*seed%2147483647
   const v=seed%31+224
   im.data.set([v,v,v,255],i)
  }
  c.putImageData(im,0,0)
  // Warm oxidation collects around the perimeter. Contact areas stay lighter.
  const patina=c.createRadialGradient(250,236,66,250,245,337)
  patina.addColorStop(0,'#fff9df18');patina.addColorStop(.68,'#9974440b');patina.addColorStop(1,'#673e2152')
  c.fillStyle=patina;c.fillRect(0,0,512,512)
  for(let i=0;i<820;i++){
   seed=seed*16807%2147483647
   c.fillStyle=i%4?'#5c473333':'#fff9ea70'
   c.fillRect(seed%512,(seed>>10)%512,i%21?1.6:8,1.2)
  }
 })
 const resin=(color)=>mat(color,{map:stipple,roughnessMap:stipple,roughness:.64,normalMap:finish.alloy.normalMap,normalScale:new T.Vector2(.075,.075)})
 const shell=resin(0xddd1b6),keys=resin(0xb5b2a6),edge=resin(0x847b6b)
 // The base and the moving caps share one planform, including the rounded heel.
 function outline(u,z){
  const heel=Math.max(0,z/.527),nose=Math.max(0,-z/.526)
  return [.344*u*(1-.26*heel**3-.12*nose**7-.035*Math.exp(-((z+.1)**2)/.022)),
   z-(.115*u*u+.062*u**6)*heel**2+.069*u**4*nose**4]
 }
 const rim=[]
 for(let i=0;i<48;i++){
  const t=i/48
  rim.push(outline(-1+2*t,-.526))
 }
 for(let i=0;i<48;i++)rim.push(outline(1,-.526+1.053*i/48))
 for(let i=0;i<48;i++)rim.push(outline(1-i/24,.527))
 for(let i=0;i<48;i++)rim.push(outline(-1,.527-1.053*i/48))
 function band(profile,material){
  const p=[],uv=[],ix=[],n=rim.length
  profile.forEach(([y,r],j)=>{
   for(let i=0;i<=n;i++){
    const [x,z]=rim[i%n],k=p.length/3
    p.push(x*r,y,z*r);uv.push(i/n,j/(profile.length-1))
    if(i&&j)ix.push(k-n-2,k,k-n-1,k,k-n-2,k-1)
   }
  })
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(p,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setIndex(ix);g.computeVertexNormals()
  mesh(g,material,0,0,0,body)
 }
 band([[.008,.79],[.041,.88],[.055,.91]],black)
 band([[.05,.91],[.067,.95],[.092,.98],[.128,.995],[.14,.987]],edge)
 band([[.14,.977],[.158,.982],[.19,.96],[.205,0]],black)
 const top=(u,z)=>.267+.091*Math.exp(-((z+.135)**2)/.14)-.063*u**4-.071*Math.max(0,z/.527)**4-.009*Math.max(0,-z/.526)**3
 function section(a,b,l,r,m){
  const p=[],uv=[],ix=[],n=32
  for(let j=0;j<=n;j++)for(let i=0;i<=n;i++){
   const u=l+(r-l)*i/n,z=a+(b-a)*j/n
   const [x,depth]=outline(u,z)
   p.push(x,Math.max(.16,top(u,z))-(m===keys?.013*Math.exp(-((Math.abs(u)-.5)**2)/.09):0),depth);uv.push((u+1)/2,(z+.53)/1.06)
   let k=j*(n+1)+i
   if(i&&j)ix.push(k-n-2,k-1,k,k,k-n-1,k-n-2)
  }
  for(const [start,step] of [[0,1],[n,n+1],[n*(n+2),-1],[n*(n+1),-n-1]]){
   for(let i=0;i<=n;i++){
    const k=start+step*i,t=p.length/3
    p.push(p[k*3]*.99,.153,p[k*3+2]*.99);uv.push(i/n,0)
    if(i)ix.push(k-step,k,t,t,t-1,k-step)
   }
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(p,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geo.setIndex(ix);geo.computeVertexNormals()
  return mesh(geo,m,0,0,0,body)
 }
 section(-.058,.527,-1,1,shell)
 // Viewed from the chair, the lead runs toward the monitor and -X is left.
 const caps=[section(-.526,-.073,-1,-.034,keys),section(-.526,-.073,.034,1,keys)]
 for(const cap of caps){
  cap.geometry.translate(0,-.32,.073)
  cap.position.set(0,.32,-.073)
  cap.rotation.x=.153
 }
 box(.027,.117,.448,black,0,.232,-.295,.012,body).rotation.x=-.155
 const rubber=mat(0x424242,{map:stipple,roughness:.76})
 for(let i=0;i<6;i++)box(.089-i*.006,.09-i*.006,.016,rubber,0,.179,-.527-i*.018,.007,body)
 // Split strain-relief fibres at the cord entrance.
 for(let i=0;i<7;i++){
  const strand=new T.CatmullRomCurve3([new T.Vector3(0,.195,-.56),new T.Vector3(.026*Math.sin(i),.22,-.61),new T.Vector3(.042*Math.cos(i*6),.18+.045*Math.sin(i*5),-.645)])
  mesh(new T.TubeGeometry(strand,6,.0028,4),i%2?edge:rubber,0,0,0,body)
 }
 const lead=body.localToWorld(new T.Vector3(0,.177,-.61))
 const cable=line([lead.toArray(),[3.42,desk+.08,1.92],[2.97,desk+.036,1.83],[2.68,desk+.038,1.55],[2.7,desk+.033,.97],[2.32,desk+.04,.63]],.023,rubber)
 for(let i=0;i<3;i++)box(.048,.007,.106,i===0?resin(0xc75b29):edge,(i-1)*.065,top(0,.328)+.005,.328,.003,body).rotation.x=.36

 // Bend the existing tube, leaving its last section anchored behind the keyboard.
 const points=cable.geometry.attributes.position
 points.setUsage(T.DynamicDrawUsage)
 const rest=points.array.slice()
 const tip=new T.Vector3()
 const weights=Array.from({length:points.count},(_,i)=>
  1-T.MathUtils.smoothstep(Math.floor(i/8),0,12))
 cable.frustumCulled=false
 function follow(){
  contact.position.x=body.position.x
  contact.position.z=body.position.z
  body.localToWorld(tip.set(0,.177,-.61)).sub(lead)
  for(let i=0;i<points.count;i++){
   points.setXYZ(i,rest[i*3]+tip.x*weights[i],rest[i*3+1],rest[i*3+2]+tip.z*weights[i])
  }
  points.needsUpdate=true
 }
 body.position.x=T.MathUtils.clamp(memory.x??3.27,3.15,3.49)
 body.position.z=T.MathUtils.clamp(memory.z??2.81,2.68,3.18)
 follow()
 const goal=body.position.clone()
 let drag=null,buttons=0,frame=0,last=0
 const until=[0,0]
 function schedule(){
  if(!frame&&active())frame=requestAnimationFrame(update)
 }
 function update(now){
  frame=0
  if(!active())return
  const dt=last?Math.min(64,now-last):16
  last=now
  const ease=still()?1:1-Math.exp(-dt/52)
  body.position.lerp(goal,ease)

  let moving=body.position.distanceToSquared(goal)>.000001
  if(!moving)body.position.copy(goal)
  follow()
  caps.forEach((cap,i)=>{
   const held=buttons&(1<<i)
   const target=held||now<until[i]?-.015:.153
   cap.rotation.x+=(target-cap.rotation.x)*(still()?1:1-Math.exp(-dt/16))
   if(Math.abs(target-cap.rotation.x)<.002)cap.rotation.x=target
   else moving=true
   if(!held&&now<until[i])moving=true
  })
  render()
  if(moving)schedule()
  else last=0
 }
 function pointer(x,y,mask){
  if(!active()||!Number.isFinite(x)||!Number.isFinite(y))return
  if(!(mask&1)&&drag?.moved)remember({x:goal.x,z:goal.z})
  if(!(mask&1))drag=null
  else if(!(buttons&1)){
   drag={x,y,startX:body.position.x,startZ:body.position.z}
  }else if(drag){
   const dx=x-drag.x,dy=y-drag.y
   if(drag.moved||Math.hypot(dx,dy)>.008){
    drag.moved=true
    goal.z=T.MathUtils.clamp(drag.startZ+dy*.82,2.68,3.18)
    // Counter the perspective shift as the mouse moves toward the player.
    const projectedX=drag.startX*(11.67-goal.z)/(11.67-drag.startZ)
    goal.x=T.MathUtils.clamp(projectedX+dx*.68,3.15,3.49)
   }
  }
  if(!(mask&3)&&!buttons)return
  const pressed=mask&~buttons
  for(let i=0;i<2;i++)if(pressed&(1<<i))until[i]=performance.now()+95
  buttons=mask&3
  schedule()
 }
 function release(){
  cancelAnimationFrame(frame)
  frame=last=buttons=0
  until.fill(0)
  goal.copy(body.position);drag=null
  for(const cap of caps)cap.rotation.x=.153
  if(active())render()
 }
 return {pointer,release,body,cable,dispose(){cancelAnimationFrame(frame)}}

}

export function pullSwitch({put,mesh,cyl,brass,mat,control,still,render}){
 const pivot=put(new T.Group(),-4.226,.531,.87)
 const metal=mat(0xe6b05c,{roughness:.26,metalness:.58,emissive:0x422306})
 const cord=cyl(.009,.009,.85,brass,0,-.425,0,pivot)
 const beads=new T.InstancedMesh(new T.SphereGeometry(.021,12,8),metal,17)
 pivot.add(beads)
 const grip=put(new T.Group(),0,-.93,0,pivot)
 const profile=[[0,-.135],[.066,-.135],[.081,-.114],[.082,-.086],[.066,-.071],[.041,.053],[.052,.063],[.052,.091],[.029,.115],[0,.115]]
 mesh(new T.LatheGeometry(profile.map(p=>new T.Vector2(...p)),36),metal,0,0,0,grip)
 for(const y of [-.095,-.074,.066])cyl(.002-y*.19+.054,.002-y*.19+.054,.012,mat(0x39271d),0,y,0,grip)
 const matrix=new T.Matrix4()
 function pose(drop,angle){
  pivot.rotation.z=angle
  grip.position.y=-.93-drop
  cord.scale.y=1+drop/.85;cord.position.y=-(.85+drop)/2
  for(let i=0;i<17;i++)beads.setMatrixAt(i,matrix.makeTranslation(0,-(.85+drop)*(i+.5)/17,0))
  beads.instanceMatrix.needsUpdate=true
 }
 pose(0,0)
 const el=control('lamp-chain')
 let frame,drag
 if(el){
  el.onpointerdown=e=>{
   if(e.button!==0||drag)return
   cancelAnimationFrame(frame)
   el.setPointerCapture(e.pointerId)
   drag={id:e.pointerId,x:e.clientX,y:e.clientY,drop:0,angle:0}
  }
  el.onpointermove=e=>{
   if(e.pointerId!==drag?.id)return
   drag.drop=T.MathUtils.clamp((e.clientY-drag.y)/155,0,.27)
   drag.angle=T.MathUtils.clamp((e.clientX-drag.x)/205,-.22,.22)
   pose(drag.drop,drag.angle);render()
  }
  const release=e=>{
   if(e.pointerId!==drag?.id)return
   const {drop,angle,x,y}=drag
   drag=null
   if(e.type==='pointerup'&&(drop>=.09||Math.hypot(e.clientX-x,e.clientY-y)<8))control('lamp').click()
   const t0=performance.now()
   function swing(now){
    const t=(now-t0)/1000
    if(still()||t>1.15)pose(0,0)
    else{
     pose((drop||.125)*Math.exp(-12*t)*Math.cos(24*t),Math.exp(-3.7*t)*(angle*Math.cos(10*t)+.085*Math.sin(10*t)))
     frame=requestAnimationFrame(swing)
    }
    render()
   }
   swing(t0)
  }
  el.onpointerup=el.onpointercancel=el.onlostpointercapture=release
  el.onclick=e=>{if(e.detail===0)control('lamp').click()}
 }
 return {grip,dispose(){cancelAnimationFrame(frame);if(el)el.onpointerdown=el.onpointermove=el.onpointerup=el.onpointercancel=el.onlostpointercapture=el.onclick=null}}
}
