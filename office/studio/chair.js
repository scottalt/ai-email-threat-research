import {BoxGeometry, Group, Mesh, MeshStandardMaterial, MeshBasicMaterial, CatmullRomCurve3, TubeGeometry, Vector3, PlaneGeometry, CylinderGeometry, TorusGeometry} from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'

// A low-backed swivel chair pulled away from the keyboard. All heights
// are measured from the carpet, including the contact patches below each wheel.
export const seat = {x:2.6,z:7.65,radius:1.83}

export function deskChair(parent,texture,finish) {
 const chair=new Group()
 parent.add(chair)
 chair.position.set(seat.x,-7.006,seat.z)
 const add=(group,geo,material,x,y,z)=>{
  const obj=new Mesh(geo,material)
  obj.position.set(x,y,z);group.add(obj)
  return obj
 }
 const part=(group,material,x,y,z,w,h,d,r=.035)=>add(group,new RoundedBoxGeometry(w,h,d,r>.15?9:4,r),material,x,y,z)
 const rod=(group,material,x,y,z,r,h)=>add(group,new CylinderGeometry(r,r,h,48),material,x,y,z)
 const pipe=(group,mat,r,points,closed=false)=>{
  const curve=new CatmullRomCurve3(points.map(p=>new Vector3(...p)),closed)
  return add(group,new TubeGeometry(curve,closed?160:64,r,12,closed),mat,0,0,0)
 }
 const metal=new MeshStandardMaterial({color:0x999582,metalness:.72,roughness:.38})
 const dark=new MeshStandardMaterial({color:0x262b2b,metalness:.45,roughness:.49})
 const rubber=new MeshStandardMaterial({color:0x151818,roughness:.9})
 const trim=new MeshStandardMaterial({...finish.hide,color:0x905248,roughness:.98})
 const leather=new MeshStandardMaterial({...finish.hide,color:0xb5938e,roughness:.99})
 const stitch=new MeshStandardMaterial({color:0xc5925e,roughness:.92})
 // Give the back a continuous bowed shell and roll the seat edges down.

 function cushion(group,material,x,y,z,w,h,d,r,bend){
  const g=new BoxGeometry(w,h,d,48,bend?24:14,bend?14:36)
  const obj=add(group,g,material,x,y,z)
  const p=g.attributes.position,n=g.attributes.normal
  // Round an indexed grid, retaining enough face vertices for a subtle crown,
  // lumbar curve and pinched stitching on the ends of the cushions.
  const limit=new Vector3(w/2-r,h/2-r,d/2-r),lo=limit.clone().negate()
  const v=new Vector3(),base=new Vector3(),normal=new Vector3()
  for(let j=0;j<p.count;j++){
   v.fromBufferAttribute(p,j)
   base.copy(v).clamp(lo,limit)
   normal.subVectors(v,base).normalize()
   v.copy(base).addScaledVector(normal,r)
   const u=v.x/(w*.5),t=bend?v.y/(h*.5):v.z/(d*.5)
   const crown=(1-u*u)*(1-t*t)
   const crease=Math.exp(-(((Math.abs(u)-.84)/.032)**2))*.024*(1-t*t)
   if(bend){
    v.z-=.104*v.x*v.x
    v.z+=normal.z*(.081*crown-crease)
    normal.x+=(.208*v.x+.09*u*(1-t*t))*normal.z
    normal.y+=.22*t*(1-u*u)*Math.abs(normal.z)
   }else{
    v.y+=normal.y*(.101*crown-crease)-.036*v.x*v.x-.029*v.z*v.z
    normal.x+=.072*v.x*normal.y+.094*u*(1-t*t)*Math.abs(normal.y)
    normal.z+=.058*v.z*normal.y+.11*t*(1-u*u)*Math.abs(normal.y)
   }
   normal.normalize();n.setXYZ(j,normal.x,normal.y,normal.z)
   p.setXYZ(j,v.x,v.y,v.z)
  }
  return obj
 }
 const shade=texture(128,128,c=>{
  const g=c.createRadialGradient(64,64,0,64,64,64)
  g.addColorStop(0,'#080606f2');g.addColorStop(.54,'#0906058c');g.addColorStop(1,'#09060500')
  c.fillStyle=g;c.fillRect(0,0,128,128)
 })
 const occlusion=new MeshBasicMaterial({map:shade,transparent:true,depthWrite:false})
 const shadow=(group,x,z,w,d)=>{add(group,new PlaneGeometry(w,d),occlusion,x,.003,z).rotation.x=-Math.PI/2}
 shadow(chair,0,0,5.45,5.1)
 for(let i=0;i<5;i++){
  const spoke=new Group();chair.add(spoke);spoke.rotation.y=i*Math.PI*.4+.36
  const bar=part(spoke,dark,0,.71,.92,.26,.195,1.85,.07)
  bar.rotation.x=.135
  part(spoke,metal,0,.815,.95,.153,.025,1.65,.012).rotation.x=.135
  rod(spoke,metal,0,.49,1.76,.105,.24)
  for(const side of [-1,1]){
   rod(spoke,rubber,.103*side,.227,1.81,.224,.16).rotation.z=Math.PI/2
   rod(spoke,dark,.191*side,.227,1.81,.123,.025).rotation.z=Math.PI/2
  }
  for(const sign of [-1,1]){
   add(spoke,new TorusGeometry(.189,.035,10,40),rubber,.161*sign,.227,1.81).rotation.y=Math.PI/2
   rod(spoke,metal,.21*sign,.227,1.81,.056,.025).rotation.z=Math.PI/2
  }
  shadow(spoke,0,1.81,.84,.9)
 }
 rod(chair,dark,0,1.23,0,.225,1.34)
 rod(chair,metal,0,2.02,0,.144,.68)
 rod(chair,rubber,0,1.82,0,.25,.16)
 const upper=new Group();chair.add(upper);upper.rotation.y=1.12
 part(upper,dark,0,2.33,0,1.53,.28,1.66,.12)
 part(upper,dark,0,2.52,0,3.12,.24,2.85,.12)
 cushion(upper,leather,0,2.84,0,3.26,.61,3.02,.29)
 const seam=[]
 for(let i=0;i<56;i++){
  const t=i*Math.PI/28
  const edge=v=>Math.sign(v)*Math.pow(Math.abs(v),.27)
  const x=1.625*edge(Math.cos(t)),z=1.50*edge(Math.sin(t))
  seam.push([x,2.86-.036*x*x-.029*z*z,z])
 }
 pipe(upper,trim,.023,seam,true)
 for(const sign of [-1,1]){
  const x=sign*1.67
  pipe(upper,metal,.082,[[x*.61,2.43,-.8],[x,2.55,-.8],[x,3.82,-.86],[x,4.02,-.7],[x,4.03,.92],[x,3.85,1.03],[x,2.61,.91],[x*.59,2.43,.87]])
  part(upper,dark,x,4.09,.04,.405,.18,2.19,.089)
  part(upper,leather,x,4.18,.04,.42,.211,2.21,.105)
  for(const end of [-.79,.85])rod(upper,metal,x,3.99,end,.105,.12)
  pipe(upper,dark,.094,[[sign*.88,2.42,.76],[sign*.88,2.45,1.5],[sign*.88,2.73,1.66],[sign*.88,4.77,1.93]])
 }
 const back=new Group();upper.add(back);back.position.set(0,4.47,1.36);back.rotation.x=.125
 cushion(back,trim,0,0,.095,3.15,2.65,.44,.21,true)
 const welt=[]
 for(let i=0;i<120;i++){
  const t=i*Math.PI/60
  const edge=v=>Math.sign(v)*Math.pow(Math.abs(v),.215)
  const x=1.493*edge(Math.cos(t)),y=1.246*edge(Math.sin(t))
  welt.push([x,y,.267-.104*x*x])
 }
 pipe(back,leather,.028,welt,true)
 pipe(back,stitch,.007,welt.map(([x,y,z])=>[x*.978,y*.974,z+.036]),true)
 for(let i=-2;i<=2;i++){
  cushion(back,leather,0,i*.512,-.085-.07*(i/2)**2,3.08-.055*i*i,.556,.47,.205,true)
 }
 for(const side of [-1,1]){
  part(back,dark,side*.88,-.33,.309,.287,1.52,.162,.063)
  for(const y of [-.85,.16]){
   rod(back,rubber,side*.88,y,.396,.078,.026).rotation.x=Math.PI/2
   rod(back,metal,side*.88,y,.421,.055,.038).rotation.x=Math.PI/2
   part(back,dark,side*.88,y,.441,.07,.011,.007,.002).rotation.z=side*.42
  }
 }
 for(let i=0;i<7;i++)rod(chair,rubber,0,1.14+i*.088,0,.252,.058)
 pipe(upper,metal,.037,[[.5,2.34,0],[1,2.21,-.41],[1.55,2.25,-.58]])
 part(upper,rubber,1.59,2.25,-.58,.41,.12,.29,.055)
 return chair
}
