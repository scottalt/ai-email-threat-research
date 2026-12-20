import * as T from 'three'

export function stillLife({mat,mesh,box,texture,put,finish,desk,shadow}){
 let seed=451
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const specks=(c,w,h,n)=>{
  for(let i=0;i<n;i++){
   c.fillStyle=i%4?'#110a0636':'#fff6d452'
   c.fillRect(rand()*w,rand()*h,1+rand()*2,1+rand())
  }
 }
 shadow(4.24,-.2,3.9,3)
 const names=['COMPUTER NETWORKS','UNIX FIELD GUIDE','OPERATING SYSTEMS','SECURITY HANDBOOK']
 const colors=['#304557','#803e28','#1e5149','#644033']
 const gold=mat(0xe6b368,{metalness:.32,roughness:.48})
 for(let i=0;i<4;i++){
  const book=put(new T.Group(),4.19+.072*Math.sin(i*5),desk+.145+i*.29,-.3)
  book.rotation.y=.16*Math.sin(i*3.5)
  const pages=texture(1024,256,c=>{
   c.scale(2,2)
   for(let j=0;j<128;j++){
    c.fillStyle='hsl(38 37% '+(56+rand()*25)+'%)'
    c.fillRect(0,j,512,1)
   }
   const g=c.createLinearGradient(0,0,0,128)
   for(const [x,v] of [[0,'#311803a8'],[.19,'#68432000'],[.86,'#65341710'],[1,'#170a00b9']])g.addColorStop(x,v)
   c.fillStyle=g;c.fillRect(0,0,512,128);specks(c,512,128,800)
  })
  box(2.08,.238,1.62,mat(0xffffff,{map:pages}),0,0,0,.015,book)
  const leather=mat(colors[i],{normalMap:finish.leather.normalMap,normalScale:new T.Vector2(.65,.65),roughnessMap:finish.leather.roughnessMap,roughness:.86})
  for(const y of [-.13,.13])box(2.16,.03,1.68,leather,0,y,0,.012,book)
  const spine=texture(2048,288,c=>{
   c.scale(2,2)
   c.fillStyle=colors[i];c.fillRect(0,0,1024,144)
   for(let j=0;j<144;j++){
    c.fillStyle=j%2?'#fff7da10':'#10080512';c.fillRect(0,j,1024,1)
   }
   const g=c.createLinearGradient(0,0,0,144)
   for(const [x,v] of [[0,'#190b06b0'],[.12,'#ffd79548'],[.36,'#e7ac6810'],[.76,'#260e0a22'],[1,'#130600ba']])g.addColorStop(x,v)
   c.fillStyle=g;c.fillRect(0,0,1024,144)
   c.fillStyle='#e9bf79'
   for(const y of [19,122])c.fillRect(27,y,970,3)
   for(const x of [120,134,884,898])c.fillRect(x,17,5,109)
   c.font='bold 57px Georgia,serif';c.textAlign='center';c.textBaseline='middle'
   c.fillStyle='#160903';c.fillText(names[i],512,80,705)
   c.fillStyle='#ffe0a1';c.fillText(names[i],512,76,705)
   c.font='bold 51px Georgia';c.fillText(['IV','III','II','I'][i],70,76)
   c.save();c.translate(950,73);c.rotate(.7854);c.strokeStyle='#f6d089';c.lineWidth=5
   c.strokeRect(-19,-19,38,38);c.fillRect(-8,-8,16,16);c.restore()
   specks(c,1024,144,7800)
   for(let j=0;j<180;j++){
    c.fillStyle='#ffd8a34d';c.fillRect(rand()*1024,rand()*7+(j%2?132:2),rand()*15,2)
   }
  })
  box(2.16,.28,.073,leather,0,0,.815,.032,book)
  const face=new T.PlaneGeometry(2.115,.259,16,24)
  const v=face.attributes.position
  for(let j=0;j<v.count;j++)v.setZ(j,.018*(1-(v.getY(j)/.13)**2))
  face.computeVertexNormals()
  mesh(face,mat(0xffffff,{map:spine,normalMap:finish.leather.normalMap,normalScale:new T.Vector2(.22,.22),roughness:.65}),0,0,.853,book)
  for(const x of [-.78,.78])box(.013,.205,.018,gold,x,0,.867,.006,book)
 }
 const cup=put(new T.Group(),3.84,desk,1.58)
 cup.userData.shadows=[shadow(3.84,1.58,1.34,1.18),shadow(3.84,1.58,.96,.96)]
 const paint=texture(1536,576,c=>{
  c.fillStyle='#efe2c5';c.fillRect(0,0,1536,576)
  for(let i=0;i<7500;i++){
   const r=.4+rand()**5*2.5
   c.fillStyle=i%5?'#824f2d36':'#4a251685'
   c.beginPath();c.arc(rand()*1536,rand()*576,r,0,7);c.fill()
  }
  for(const [y,width,color] of [[17,14,'#123f48'],[44,5,'#356069'],[459,6,'#284e4d'],[481,21,'#12414a'],[507,6,'#a25c35']]){
   c.strokeStyle=color;c.lineWidth=width;c.beginPath()
   for(let x=0;x<=1536;x+=4)c.lineTo(x,y+1.6*Math.sin(x*Math.PI/192)+.6*Math.cos(x*Math.PI/48))
   c.stroke()
  }
  // The lathe seam faces away from the player after the half-turn below.
  c.save();c.translate(676,213)
  c.fillStyle='#113f47';c.beginPath();c.arc(0,0,111,0,7);c.fill()
  c.strokeStyle='#113f47';c.lineWidth=5;c.beginPath();c.arc(0,0,124,0,7);c.stroke()
  for(let i=0;i<38;i++){
   const t=rand()*6.28,r=rand()*98
   c.fillStyle='#fbebbb';c.fillRect(Math.cos(t)*r,Math.sin(t)*r,4,4)
  }
  c.rotate(-.39);c.fillStyle='#e7a054';c.beginPath();c.arc(0,0,57,0,7);c.fill()
  c.strokeStyle='#f4deb4';c.lineWidth=10;c.beginPath();c.ellipse(0,0,101,19,0,0,Math.PI);c.stroke()
  c.fillStyle='#ffeabd';c.fillRect(54,-64,34,6);c.fillRect(68,-78,6,34)
  c.restore()
  c.textAlign='center';c.font='bold 43px monospace';c.fillStyle='#163f46';c.fillText('NIGHT SHIFT',676,391)
  specks(c,1536,576,4200)
 })
 const profile=[[.295,0],[.335,.007],[.356,.031],[.365,.067],[.408,.76],[.413,.874],[.42,.901],[.418,.916],[.409,.925],[.392,.925],[.382,.914],[.379,.9],[.372,.77],[.33,.13],[0,.12]]
 const glaze={clearcoat:.83,clearcoatRoughness:.13,roughness:.34}
 const ceramic=new T.MeshPhysicalMaterial({color:0xffeed7,...glaze})
 const shell=new T.LatheGeometry(profile.map(v=>new T.Vector2(...v)),96)
 const uv=shell.attributes.uv,xyz=shell.attributes.position
 for(let j=0;j<uv.count;j++)uv.setY(j,j%profile.length>=9?.994:xyz.getY(j)/.925)
 mesh(shell,new T.MeshPhysicalMaterial({...glaze,map:paint,normalMap:finish.alloy.normalMap,normalScale:new T.Vector2(.033,.033)}),0,0,0,cup).rotation.y=Math.PI
 const handle=new T.CatmullRomCurve3([[.355,.764,0],[.57,.773,0],[.694,.674,0],[.7,.484,0],[.595,.315,0],[.341,.203,0]].map(v=>new T.Vector3(...v)))
 mesh(new T.TubeGeometry(handle,56,.061,20),ceramic,0,0,0,cup)
 const coffee=texture(512,512,c=>{
   c.scale(2,2)
  const g=c.createRadialGradient(128,128,72,128,128,127)
  g.addColorStop(0,'#170904');g.addColorStop(.91,'#45220d');g.addColorStop(1,'#b36d36')
  c.fillStyle=g;c.fillRect(0,0,256,256)
  for(let j=0;j<120;j++){
   const t=rand()*3.1,r=116+rand()*10
   c.strokeStyle='#e0b071a8';c.beginPath();c.arc(128+r*Math.cos(t),128+r*Math.sin(t),rand()*2.5,0,7);c.stroke()
  }
 })
 const surface=mesh(new T.CircleGeometry(.378,80),mat(0xffffff,{map:coffee,roughness:.09}),0,.857,0,cup)
 surface.rotation.x=-Math.PI/2
 mesh(new T.TorusGeometry(.375,.006,8,80),mat(0x82502a),0,.86,0,cup).rotation.x=Math.PI/2
 cup.userData.brewed=performance.now()
 cup.userData.level=amount=>{
  surface.position.y=.14+.717*amount
  surface.scale.setScalar(.88+.12*amount)
  surface.visible=amount>0
  cup.userData.remaining=amount
 }
 for(let i=0;i<7;i++){
  const stain=mesh(new T.TorusGeometry(.375-i*.00038,.0018,4,80,3.7+i*.26),mat(0x804422,{transparent:true,opacity:.17}),0,.854-i*.005,0,cup)
  stain.rotation.set(Math.PI/2,0,i*1.27)
 }
 return cup
}
