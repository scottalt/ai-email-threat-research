import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'

const rows=[
 'Escape 1 2 3 4 5 6 7 8 9 0 Minus Equal Backspace Numpad7 Numpad8 Numpad9',
 'Tab Q W E R T Y U I O P BracketLeft BracketRight Backslash Numpad4 Numpad5 Numpad6',
 'CapsLock A S D F G H J K L Semicolon Quote Enter Home Numpad1 Numpad2 Numpad3',
 'ShiftLeft Z X C V B N M Comma Period Slash ShiftRight ArrowUp End Numpad0 NumpadDecimal NumpadAdd',
 'ControlLeft MetaLeft AltLeft Backquote Space AltRight ArrowLeft ArrowDown ArrowRight Insert Delete'
]
const labels=[
 'ESC 1 2 3 4 5 6 7 8 9 0 − = BKSP 7 8 9',
 'TAB Q W E R T Y U I O P [ ] \\ 4 5 6',
 "CAP A S D F G H J K L ; ' ENTER HOME 1 2 3",
 'SHIFT Z X C V B N M , . / SHIFT ↑ END 0 . +',
 'CTRL OS ALT ~ _ ALT ← ↓ → INS DEL'
]
const aliases={NumpadEnter:'Enter',ControlRight:'ControlLeft',MetaRight:'MetaLeft',NumpadSubtract:'Minus',NumpadDivide:'Slash',NumpadEqual:'Equal'}

export function keyboard({scene,desk,texture,mat,box,mesh,shadow,finish,black,red,active,render,still}){
 shadow(0,2.61,6.8,2.6)
 const grain=texture(256,256,c=>{
  const im=c.createImageData(256,256)
  let seed=4191
  for(let i=0;i<im.data.length;i+=4){
   seed=seed*16807%2147483647
   const v=seed%32+224
   im.data[i]=im.data[i+1]=im.data[i+2]=v
   im.data[i+3]=255
  }
  c.putImageData(im,0,0)
  // Finger-polished key centres against coarser moulded shoulders.
  const edge=c.createRadialGradient(116,136,12,128,128,166)
  edge.addColorStop(0,'#fffaeb30');edge.addColorStop(.64,'#d5bb8609');edge.addColorStop(1,'#6c533542')
  c.fillStyle=edge;c.fillRect(0,0,256,256)
 })
 const wear=texture(128,128,c=>{
  const polish=c.createRadialGradient(60,72,8,64,64,76)
  polish.addColorStop(0,'#aaa');polish.addColorStop(.72,'#e7e7e7');polish.addColorStop(1,'#fff')
  c.fillStyle=polish;c.fillRect(0,0,128,128)
  c.strokeStyle='#473c3260';c.lineWidth=.86
  for(let i=1;i<16;i++){
   c.beginPath();c.ellipse(58,69,2*i,2.7*i,-.56,.19*i,4.7);c.stroke()
  }
 })
 const plastic={map:grain,roughnessMap:wear,normalMap:finish.alloy.normalMap,normalScale:new T.Vector2(.095,.095),roughness:.7}
 box(4.88,.208,1.52,mat(0xb6ab92,plastic),0,desk+.124,2.61,.069)
 box(4.73,.034,1.417,black,0,desk+.223,2.61,.016)
 box(4.867,.022,1.512,mat(0x34312b),0,desk+.081,2.61,.01)
 const badge=texture(2048,48,c=>{
  c.fillStyle='#342f26';c.font='bold 34px monospace';c.fillText('TT  /  MODEL 86',92,37)
  for(let i=0;i<3;i++){c.fillStyle=['#b64d21','#514c41','#514c41'][i];c.fillRect(20+i*20,8,13,29)}
  for(let i=0;i<20;i++){
   c.fillStyle='#372f25';c.fillRect(1680+i*16,9,6,26)
   c.fillStyle='#fff7d6';c.fillRect(1686+i*16,9,2,26)
  }
 })
 mesh(new T.PlaneGeometry(4.65,.094),new T.MeshBasicMaterial({map:badge,transparent:true}),0,desk+.146,3.371)
 const geo=new RoundedBoxGeometry(.249,.167,.238,3,.029)
 const pos=geo.attributes.position
 const tones=[]
 for(let i=0;i<pos.count;i++){
  const y=pos.getY(i),scale=.921-y*.94
  pos.setXYZ(i,pos.getX(i)*scale,y,pos.getZ(i)*scale)
  const shade=.35+.65*T.MathUtils.smoothstep(y,-.08,.078)
  tones.push(shade,shade,shade)
 }
 geo.setAttribute('color',new T.Float32BufferAttribute(tones,3))
 geo.computeVertexNormals()
 const caps=new T.InstancedMesh(geo,mat(0xffffff,{...plastic,vertexColors:true}),79)
 caps.instanceMatrix.setUsage(T.DynamicDrawUsage)
 const keys=new Map(),vertices=[],uv=[],indices=[]
 const atlas=texture(2048,1024,c=>{
  c.scale(2,2);c.textAlign='center';c.textBaseline='middle'
  rows.forEach((line,row)=>{
   const words=labels[row].split(' ')
   line.split(' ').forEach((code,i)=>{
    const label=words[i],space=code==='Space',id=keys.size
    const col=row===4&&i>4?i+6:i
    const x=(col-8)*.272+(space?.816:0),y=desk+.304+(4-row)*.018,z=2.07+row*.27
    const dark=col>13||!col||row===4||code==='ShiftRight'||code==='Backspace'
    const color=code==='Escape'?red.color:new T.Color(code==='Enter'?0x37726e:dark?0x394249:0xeadaba)
    if(['Space','Enter','E','A','S','Backspace'].includes(code))color.multiplyScalar(.91)
    const matrix=new T.Matrix4().makeScale(space?7.62:1,1,1).setPosition(x,y,z)
    caps.setMatrixAt(id,matrix)
    caps.setColorAt(id,color.clone().multiplyScalar(.96+.04*Math.sin(id*128)))
    const physical=/^[A-Z]$/.test(code)?'Key'+code:/^[0-9]$/.test(code)?'Digit'+code:code
    keys.set(physical,{id,matrix,y,depth:0,held:new Set()})
    const u=id%16,v=Math.floor(id/16)
    c.fillStyle=dark||code==='Enter'?'#f0e8d2':'#292420'
    c.font='bold '+(label.length>2?26:47)+'px monospace'
    if(!space)c.fillText(label,u*64+32,v*64+33,61)
    const k=id*4
    for(const [a,b] of [[0,0],[1,0],[1,1],[0,1]]){
     vertices.push(x+(a-.5)*.171,y+.0845,z+(b-.5)*.153)
     uv.push((u+a)/16,1-(v+b)/8)
    }
    indices.push(k,k+2,k+1,k,k+3,k+2)
   })
  })
 })
 scene.add(caps)
 const legends=new T.BufferGeometry()
 const points=new T.Float32BufferAttribute(vertices,3).setUsage(T.DynamicDrawUsage)
 legends.setAttribute('position',points)
 legends.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 legends.setIndex(indices)
 legends.computeVertexNormals()
 mesh(legends,mat(0xffffff,{map:atlas,emissiveMap:atlas,emissive:0x686358,transparent:true,depthWrite:false,roughness:.78}),0,0,0)
 const moving=new Set()
 let frame=0
 function setDepth(k,d){
  k.depth=d
  k.matrix.elements[13]=k.y-d*.084
  caps.setMatrixAt(k.id,k.matrix)
  for(let i=0;i<4;i++)points.setY(k.id*4+i,k.y+.0845-d*.084)
  caps.instanceMatrix.needsUpdate=points.needsUpdate=true
 }
 function tick(now){
  frame=0
  for(const k of moving){
   const down=k.held.size||now<k.until
   const t=still()?1:Math.min(1,Math.max(0,(now-k.start)/(down?40:90)))
   setDepth(k,T.MathUtils.lerp(k.from,down?1:0,1-(1-t)**3))
   if(t===1&&(!down||k.held.size))moving.delete(k)
  }
  if(active())render()
  if(moving.size)frame=requestAnimationFrame(tick)
 }
 function key(code,down){
  const k=keys.get(aliases[code]||code)
  if(!k||down&&(!active()||k.held.has(code)))return
  const now=performance.now()
  if(down){
   k.held.add(code)
   k.until=now+76
  }else{
   if(!k.held.delete(code)||k.held.size)return
   k.until=Math.max(k.until,now)
  }
  k.from=down?k.depth:1
  k.start=down?now-12:k.until
  moving.add(k)
  if(!frame)frame=requestAnimationFrame(tick)
 }
 function reset(){
  cancelAnimationFrame(frame);frame=0;moving.clear()
  let changed=false
  for(const k of keys.values()){
   k.held.clear()
   if(k.depth){setDepth(k,0);changed=true}
  }
  if(changed&&active())render()
 }
 return {key,reset,dispose(){cancelAnimationFrame(frame)}}
}
