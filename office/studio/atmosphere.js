import * as T from 'three'
export function atmosphere({scene,cup,texture,mesh,desk}){
 const mist=texture(128,128,c=>{
  const g=c.createRadialGradient(64,64,0,64,64,64)
  g.addColorStop(0,'white');g.addColorStop(.46,'#fff6');g.addColorStop(1,'#fff0')
  c.fillStyle=g;c.fillRect(0,0,128,128)
 })
 const motes=new T.BufferGeometry(),coords=new Float32Array(84*3)
 motes.setAttribute('position',new T.BufferAttribute(coords,3))
 const dust=new T.Points(motes,new T.PointsMaterial({color:0xffdd97,map:mist,transparent:true,size:.027,opacity:.52,depthWrite:false,blending:T.AdditiveBlending}))
 dust.frustumCulled=false;scene.add(dust)
 const steam=new T.Points(new T.BufferGeometry(),new T.ShaderMaterial({
  transparent:true,depthWrite:false,blending:T.AdditiveBlending,
  uniforms:{clock:{value:0},heat:{value:1}},
  vertexShader:`uniform float clock,heat;varying float a;
   void main(){
    float t=fract(position.x+clock*.285),s=position.y;
    vec3 p=vec3(.105*sin(s+4.*t)+.19*t*t+.044*sin(12.*t-clock),.86+t*.94,.072*cos(s+t*6.));
    vec4 v=modelViewMatrix*vec4(p,1.);
    gl_Position=projectionMatrix*v;gl_PointSize=(36.+t*240.)/-v.z;
    a=.055*heat*sin(3.14159*t)*(1.-t);
   }`,
  fragmentShader:`varying float a;void main(){vec2 q=gl_PointCoord-.5;
    gl_FragColor=vec4(.85,.9,1.,a*exp(-dot(q,q)*22.));}`
 }))
 const plume=[]
 for(let i=0;i<128;i++)plume.push(i/128,(i%3)*2.08,0)
 steam.geometry.setAttribute('position',new T.Float32BufferAttribute(plume,3))
 steam.frustumCulled=false;cup.add(steam)
 const wear=texture(2048,256,c=>{
  for(let i=0;i<560;i++){
   const x=(i*139.41)%2048,y=(i*89.77)%256
   c.fillStyle=i%2?'#c9996860':'#180e0b80';c.fillRect(x,y,1+i%12,1)
   if(i%9===0){c.fillStyle='#c89b6a57';c.fillRect(x,250,2+i%25,3)}
  }
 })
 mesh(new T.PlaneGeometry(12,1.35),new T.MeshBasicMaterial({map:wear,transparent:true,depthWrite:false}),0,desk+.006,4.18).rotation.x=-Math.PI/2
 // A second, older coffee ring, rubbed away where the keyboard slides.
 const stains=texture(512,512,c=>{
  for(let i=0;i<2800;i++){
   const a=i*2.39996,r=176+Math.sin(i*25)*6+Math.cos(7*a)*3
   if(Math.sin(a)>.82||Math.sin(a*4+i)>.75)continue
   c.fillStyle=i%4?'#48190438':'#ab58272a'
   c.fillRect(255+r*Math.sin(a),256+r*Math.cos(a),3+i%4,2)
  }
  for(const [x,y,r] of [[410,95,12],[387,82,4],[178,457,7],[202,463,3]]){
   c.beginPath();c.arc(x,y,r,0,7);c.fillStyle='#42160058';c.fill()
  }
 })
 mesh(new T.PlaneGeometry(1.41,1.41),new T.MeshBasicMaterial({map:stains,transparent:true,depthWrite:false}),-3.45,desk+.009,3.68).rotation.x=-Math.PI/2
 return (t,lit,eco,angle)=>{
  dust.visible=lit&&!eco
  if(dust.visible){
   for(let i=0;i<84;i++){
    const h=(i*.618+t*.043)%1
    coords[i*3]=-3.49+2.1*Math.tan(angle)*h+(.22+h)*Math.sin(i*52+t*.18)
    coords[i*3+1]=.56-h*2.7
    coords[i*3+2]=1.3+.7*Math.cos(i*37+t*.31)
   }
   dust.material.opacity=.61+.09*Math.sin(t*.73)
   motes.attributes.position.needsUpdate=true
  }
  steam.material.uniforms.clock.value=t
  steam.material.uniforms.heat.value=(cup.userData.remaining??1)*Math.exp(-(performance.now()-cup.userData.brewed)/420000)
 }
}
