import * as T from 'three'

export function diskettes({put,mesh,mat,texture,desk,box,black,finish,shadow}){
 let boot
 const brushed=texture(512,256,c=>{
  c.fillStyle='#b2b5b3';c.fillRect(0,0,512,256)
  for(let y=0;y<256;y++){
   c.fillStyle=y%3?'#27313128':'#fffef542'
   c.fillRect(0,y,512,1)
  }
  const g=c.createLinearGradient(0,0,510,100)
  for(const [x,col] of [[0,'#ffffff91'],[.23,'#252b3677'],[.44,'#fffefbb5'],[1,'#24373957']])g.addColorStop(x,col)
  c.fillStyle=g;c.fillRect(0,0,512,256)
  c.fillStyle='#373b38';c.font='bold italic 69px monospace';c.fillText('HD',31,194)
 })
 const steel=mat(0xeae9dc,{metalness:.5,roughness:.34,normalMap:finish.alloy.normalMap,normalScale:new T.Vector2(.09,.09)})
 for(let i=0;i<2;i++){
  const disk=put(new T.Group(),i?-3.46:-3.26,desk+.009+i*.067,i?2.59:2.73)
  if(i)boot=disk
  disk.rotation.y=i?-.19:.14
  const shape=new T.Shape()
  shape.moveTo(-.58,-.6);shape.lineTo(.58,-.6);shape.lineTo(.58,.47);shape.lineTo(.45,.6);shape.lineTo(-.58,.6);shape.closePath()
  function hole(outline,x,y,w,h){
   const cut=new T.Path()
   cut.moveTo(x,y);cut.lineTo(x,y+h);cut.lineTo(x+w,y+h);cut.lineTo(x+w,y);cut.closePath()
   outline.holes.push(cut)
  }
  for(const x of [-.554,.474])hole(shape,x,-.547,.08,.104)
  const shell=mat(i?0x314f61:0x363433,{roughness:.64,normalMap:finish.alloy.normalMap,normalScale:new T.Vector2(.17,.17)})
  const form=(outline,depth,y,m)=>{
   const geo=new T.ExtrudeGeometry(outline,{depth,bevelThickness:.004,bevelSize:.004,bevelSegments:2})
   mesh(geo,m,0,y,0,disk).rotation.x=-Math.PI/2
  }
  form(shape,.048,0,shell)
  box(.074,.03,.063,black,-.514,.028,.506,.004,disk)
  box(.72,.005,.403,black,0,.052,-.391,.002,disk)
  const slide=new T.Shape()
  slide.moveTo(-.33,.197);slide.lineTo(.33,.197);slide.lineTo(.33,.595);slide.lineTo(-.33,.595);slide.closePath()
  hole(slide,.094,.232,.126,.321)
  form(slide,.005,.055,steel)
  const surface=(w,h,z,y,map)=>{
   mesh(new T.PlaneGeometry(w,h),mat(0xffffff,{map,transparent:true,roughness:.81}),0,y,z,disk).rotation.x=-Math.PI/2
  }
  const metal=texture(512,256,c=>{
   c.drawImage(brushed.image,0,0)
   c.clearRect(327,15,105,223)
  })
  surface(.65,.388,-.396,.0645,metal)
  const paper=texture(1536,1072,c=>{
   c.scale(2,2)
   c.fillStyle='#e1d6b4';c.fillRect(0,0,768,536)
   c.fillStyle=i?'#bb4627':'#25716c';c.fillRect(0,0,768,96);c.fillRect(0,505,768,31)
   c.fillStyle='#fff7d9';c.font='bold 62px monospace';c.fillText(i?'01 / SYSTEM':'02 / BACKUP',21,68)
   c.font='bold 40px monospace';c.fillText('1.44 MB',563,64)
   c.fillStyle='#53647797'
   for(let j=0;j<3;j++)c.fillRect(29,268+j*107,710,4)
   c.save();c.translate(46,247);c.rotate(-.042)
   c.font='bold italic 150px Arial';c.fillStyle='#172239';c.fillText(i?'SIGINT':'ARCHIVE',0,0,673)
   c.font='bold 70px monospace';c.fillText(i?'BOOT DISK':'MAIL LOGS',16,110)
   c.restore()
   c.fillStyle='#302a24';for(let j=0;j<52;j++)c.fillRect(495+j*4,403,j%3+1,60)
   let seed=163
   for(let n=0;n<8500;n++){
    seed=seed*16807%2147483647
    c.fillStyle=n%4?'#5a3d261f':'#fffce443';c.fillRect(seed%768,(seed>>10)%536,2,2)
   }
  })
  surface(.889,.677,.236,.055,paper)
  box(.888,.038,.007,mat(i?0xaf4129:0x25675f),0,.028,.606,.003,disk)
  for(const side of [-1,1])for(let j=0;j<4;j++)box(.076,.006,.013,black,side*.513,.054,.297+j*.032,.002,disk)
  if(i)disk.userData.contact=shadow(-3.46,2.59,1.52,1.59,desk+.055)
 }
 brushed.dispose()
 return boot
}
