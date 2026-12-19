import {wetWindow} from './window.js'
import * as T from 'three'

// Bake the room once. Keep the night outside slightly out of focus.
export function room({finish,texture,mat,mesh,box,black,brass,line,cyl,desk,scene}){
 let seed=783
 const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
 const grain=(c,n,amount)=>{
  const im=c.getImageData(0,0,n,n),d=im.data
  for(let i=0;i<d.length;i+=4){
   const a=(rand()-.5)*amount
   for(let j=0;j<3;j++)d[i+j]+=a
  }
  c.putImageData(im,0,0)
 }
 const wall=mat(0x636970,{...finish.wall,roughness:1})
 for(const [w,h,x,y] of [[18,24,-11,1],[10,24,15,1],[12,6.5,4,9.75],[12,8.5,4,-6.75]])box(w,h,.2,wall,x,y,-5)
 const chart=texture(768,1024,c=>{
  c.fillStyle='#c7b890';c.fillRect(0,0,768,1024)
  c.fillStyle='#202e32';c.fillRect(22,22,724,980)
  c.fillStyle='#e2cf9f';c.font='bold 43px monospace';c.fillText('LUNAR   ORBITER',64,100)
  c.font='21px monospace';c.fillText('PHOTOGRAPHIC ATLAS    /    1967',65,145)
  const g=c.createRadialGradient(237,369,20,280,485,350)
  g.addColorStop(0,'#eee3bf');g.addColorStop(.65,'#9f9a84');g.addColorStop(1,'#1d2a30')
  c.save();c.beginPath();c.arc(384,510,286,0,7);c.clip();c.fillStyle=g;c.fillRect(0,0,768,1024)
  for(let i=0;i<3500;i++){
   const x=rand()*768,y=rand()*900,r=rand()**6*19+1
   c.fillStyle='#18232324';c.beginPath();c.arc(x,y,r,0,7);c.fill()
   c.strokeStyle='#fff4c84a';c.beginPath();c.arc(x,y,r,.4,2.4);c.stroke()
  }
  c.restore();c.strokeStyle='#eee0bb38'
  for(let i=64;i<740;i+=64){c.beginPath();c.moveTo(i,195);c.lineTo(i,830);c.moveTo(54,i+130);c.lineTo(713,i+130);c.stroke()}
  c.fillText('PLATE  04       NEAR SIDE',64,923);grain(c,768,27)
 })
 box(3.61,4.74,.13,black,-5.38,2.4,-4.8,.04)
 mesh(new T.PlaneGeometry(3.42,4.55),mat(0xffffff,{map:chart}),-5.38,2.4,-4.725)
 const glassTime=wetWindow({mesh,city:finish.city})
 const enamel=texture(128,128,c=>{
  const g=c.createLinearGradient(0,0,0,128)
  for(const [t,v] of [[0,'#78919a'],[.07,'#344451'],[.55,'#1f303b'],[.94,'#121e29'],[1,'#465662']])g.addColorStop(t,v)
  c.fillStyle=g;c.fillRect(0,0,128,128);grain(c,128,11)
 })
 const slats=new T.InstancedMesh(new T.BoxGeometry(12,.316,.025),mat(0xffffff,{map:enamel,roughness:.48}),30)
 const transforms=new T.Matrix4()
 for(let i=0;i<30;i++)slats.setColorAt(i,new T.Color().setScalar(.68+.24*rand()))
 scene.add(slats)
 slats.frustumCulled=false
 const rail=box(12,.096,.325,black,4,0,-4.49,.02)
 box(12,.6,.12,black,4,-2.25,-4.68)
 box(12,.12,.43,black,4,-1.94,-4.51,.022)
 for(const x of [-2,1,5,9]){
  box(.16,10,.13,black,x,2,-4.7)
  box(.024,10,.02,brass,x-.068,2,-4.63)
 }
 const cords=[3.18,7.45].map(x=>cyl(.011,.011,1,mat(0xa89d80),x,0,-4.35))
 const cord=cyl(.013,.013,1,mat(0xe3c789),7.28,0,-4.26)
 const grip=cyl(.051,.085,.265,brass,7.28,1.53,-4.26)
 const trim=cyl(.088,.084,.035,black,7.28,1.43,-4.26)
 const ring=mesh(new T.TorusGeometry(.086,.018,8,24),brass,7.28,1.3,-4.26)
 function lift(open,pull=0,portrait=false){
  const low=-1.86+open*7.7
  rail.position.y=low
  // Lift from below. The rail collects the slats into a stack as it rises.
  for(let i=0;i<30;i++){
   const y=Math.max(-1.68+i*.298,low+.079+i*.039)
   transforms.makeRotationX(-.34-1.21*T.MathUtils.smoothstep(open,0,.12)).setPosition(4,y,-4.55)
   slats.setMatrixAt(i,transforms)
  }
  slats.instanceMatrix.needsUpdate=true
  for(const thread of cords){thread.scale.y=7.4-low;thread.position.y=(7.4+low)/2}
  const y=1.83-.30*open-pull
  cord.scale.y=7.4-y;cord.position.y=(7.4+y)/2
  grip.position.y=y;trim.position.y=y-.10;ring.position.y=y-.23
 }
 lift(1)
 // Tension springs and the power lead for the articulated task light.
 for(const dx of [-.075,.075])line(Array.from({length:180},(_,i)=>{
  const t=i/179
  return [-4.29-.35*t+dx+.036*Math.cos(i*.62),-1.78+1.09*t,.235+.036*Math.sin(i*.62)]
 }),.009,brass)
 line([[-4.2,desk+.1,0],[-4.85,desk+.04,-.22],[-5.52,desk+.032,-1.3],[-6.5,desk+.03,-1.6]],.03,black)

 // One batch behind the blinds, occluded by the actual room geometry.
 const count=1550,colors=new Float32Array(count*6)
 const drops=Array.from({length:count},(_,i)=>{
  const speed=3.7+rand()*6.2, a=.13+rand()*.7
  colors.set([.26*a,.67*a,a,.02,.07,.1],i*6)
  return {x:rand()*11.9,y:rand()*8.7,speed,len:speed*(.014+rand()*.028)}
 })
 const geo=new T.BufferGeometry()
 const pos=new T.BufferAttribute(new Float32Array(count*6),3).setUsage(T.DynamicDrawUsage)
 geo.setAttribute('position',pos);geo.setAttribute('color',new T.BufferAttribute(colors,3))
 const rain=new T.LineSegments(geo,new T.LineBasicMaterial({vertexColors:true,transparent:true,opacity:.32,depthWrite:false,blending:T.AdditiveBlending}))
 rain.frustumCulled=false;scene.add(rain)
 function rainFrame(time,aspect,strike){
  glassTime(time,aspect,strike)
  const gust=.5+.5*Math.sin(time*.47)
  const squall=Math.pow(.5+.5*Math.sin(time*.172),14)
  rail.rotation.x=slats.rotation.x=.008*squall*Math.sin(time*21)
  rail.rotation.z=slats.rotation.z=.0022*gust*gust*Math.sin(time*1.34)
  grip.rotation.z=ring.rotation.z=.04*gust*Math.sin(time*2.1)
  rain.material.opacity=.22+.136*Math.sin(time*.041)+.07*squall+.34*strike.light
  const wind=.143+.038*Math.sin(time*.82)+.017*Math.sin(time*2.3)
  for(let i=0;i<count;i++){
   const d=drops[i],fall=(d.y+time*d.speed)%8.7
   const x=-1.95+(d.x+fall*.143+.05*Math.sin(time*.82+d.y))%11.9,y=6.45-fall
   pos.setXYZ(i*2,x,y,-4.78)
   pos.setXYZ(i*2+1,x-wind*d.len,y+d.len,-4.78)
  }
  pos.needsUpdate=true
 }
 return {rain:rainFrame,lift,grip}
}
