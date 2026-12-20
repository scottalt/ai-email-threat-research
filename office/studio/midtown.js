import * as T from 'three'

// Perspective projection from the seated viewpoint. Coordinates below
// are pixels of the original 2048 x 653 Manhattan panorama, measured from top left.
export function midtown(mesh,city){
 const pieces=[]
 // Tileable weather field. Interpolate in hardware and reuse it for both cloud decks.
 const bytes=new Uint8Array(256*256)
 let seed=586
 for(let i=0;i<bytes.length;i++){
  seed=seed*16807%2147483647
  bytes[i]=seed%256
 }
 const noise=new T.DataTexture(bytes,256,256,T.RedFormat)
 noise.wrapS=noise.wrapT=T.RepeatWrapping
 noise.minFilter=noise.magFilter=T.LinearFilter
 noise.needsUpdate=true
 const material=new T.ShaderMaterial({
  uniforms:{day:{value:0},focus:{value:0},flash:{value:new T.Vector2()},photo:{value:city},weather:{value:noise},seconds:{value:0}},
  vertexShader:`varying vec2 px;varying float shade;
   attribute float exposure;
   void main(){
    px=uv;shade=exposure;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
   }`,
  fragmentShader:`varying vec2 px; varying float shade;
   uniform sampler2D photo,weather;
   uniform float seconds,focus,day;
   uniform vec2 flash;
   float field(vec2 p){
    vec2 f=fract(p);
    return texture2D(weather,(floor(p)+f*f*(3.-2.*f)+.5)/256.).r;
   }
   float clouds(vec2 q){
    float sum=0.,weight=.49;
    mat2 turn=mat2(1.68,1.21,-1.21,1.68);
    for(int i=0;i<6;i++){
     sum+=weight*field(q);
     q=turn*q+13.3;
     weight*=.52;
    }
    return sum;
   }
   vec3 storm(vec2 p,float haze){
    // Foreshorten the lower cloud deck as it approaches the horizon.
    float perspective=330./max(82.,390.-p.y);
    vec2 q=vec2((p.x-980.)*.0055,3.3)*perspective;
    vec2 wind=vec2(-.027,.003)*seconds;
    float high=clouds(q*.74+wind*.43+5.1);
    float low=clouds(q*1.66+wind+high*.47);
    float cover=smoothstep(.31,.69,low);
    float bounce=exp(-abs(309.-p.y)*.008);
    vec3 sky=mix(vec3(.011,.025,.055),vec3(.064,.10,.15),smoothstep(.24,.77,high));
    vec3 glow=vec3(.106,.078,.051)*bounce*(.65+.35*sin(p.x*.023));
    vec3 base=vec3(.006,.013,.026)+glow*.49;
    vec2 delta=(p-vec2(flash.x,178.))/vec2(145.,100.);
    vec3 sheet=vec3(.47,.61,.94)*flash.y*(.16+.84*exp(-dot(delta,delta)));
    return sheet*(1.04-.63*cover)+mix(sky+glow,base,cover*.93)+vec3(.036,.038,.042)*haze;
   }
   vec3 offices(vec3 lamps,vec2 p){
    // Gate only existing light sources. Each suite has a separate irregular
    // schedule, with long holds and a brief transition for fluorescent lamps.
    vec2 cell=floor(p/vec2(9.,4.));
    vec3 key;
    key.x=texture2D(weather,(cell+.5)/256.).r;
    key.y=texture2D(weather,(cell.yx+37.5)/256.).r;
    key.z=texture2D(weather,(cell+81.5)/256.).r;
    float cycle=17.+key.y*54.;
    float clock=seconds+key.z*cycle;
    float phase=mod(clock,cycle);
    float hold=texture2D(weather,(cell+floor(clock/cycle)*17.+7.5)/256.).r;
    float off=smoothstep(0.,.34,phase)*(1.-smoothstep(0.,.43,phase-cycle*(.21+.52*hold)));
    float source=smoothstep(.034,.15,max(lamps.r,lamps.g));
    float walker=mod(clock*1.52,32.)-4.;
    vec2 local=mod(p,vec2(9.,4.))-vec2(walker,2.4);
    float silhouette=(1.-smoothstep(.38,.94,length(local*vec2(1.,.39))))*step(.91,key.y);
    return lamps*(1.-silhouette*.84)*(1.-.94*source*off*step(.65,key.x));
   }
   void main(){
    vec2 p=px;
    // Continue the neighboring blocks into the areas revealed behind the towers.
    if(shade>1.5){
     if(p.x>960.&&p.x<1019.&&p.y>151.&&p.y<487.)p.x-=109.;
     if(p.x>1070.&&p.x<1193.&&p.y>410.)p.x+=125.;
     if(p.x>836.&&p.x<887.&&p.y>345.)p.x-=60.;
     if(p.x>481.&&p.x<552.&&p.y>375.)p.x+=79.;
    }
    // Continue the lower facades into the city haze when looking down from the window.
    float below=max(0.,p.y-588.);
    if(below>0.){
     p.y=588.-abs(mod(below+56.,112.)-56.);
     p.x+=min(1.,below*.014)*sin(floor(p.x/41.))*17.;
    }
    vec2 uv=vec2(p.x/2048.,1.-p.y/653.);
    vec3 lights=texture2D(photo,uv,focus).rgb;
    float haze=exp(-abs(p.y-319.)*.012);
    vec3 scatter=texture2D(photo,uv,3.2).rgb;
    if(px.y>312. && px.y<625.)lights=offices(lights,px);
    vec3 col=lights*vec3(.73,.85,1.)*min(shade,1.);
    col+=scatter*vec3(.19,.155,.12);
    col+=vec3(.003,.012,.029)+vec3(.009,.018,.035)*haze;
    if(shade>1.5 && px.y<322.){
     float mask=(1.-smoothstep(305.,322.,px.y))*(1.-smoothstep(.035,.11,lights.r));
     col=mix(col,storm(px,haze)+day*vec3(.042,.067,.094),mask);
    }
    if(shade>1.5){
     vec2 flight=vec2(mod(seconds*5.7+903.,1720.)+100.,132.+20.*sin(seconds*.018));
     float wing=length((px-flight)*vec2(.54,1.));
     col+=vec3(1.,.39,.21)*exp(-wing*1.3)*(.22+.75*pow(max(0.,cos(seconds*4.2)),14.));
     float road=abs(px.y-323.-.009*(px.x-990.));
     float car=mod(px.x-seconds*8.,87.);
     float lane=mod(px.x+seconds*11.,117.)-58.;
     col+=vec3(.65,.32,.105)*exp(-road*road-.43*car*car);
     col+=vec3(.86,.88,.73)*exp(-.56*lane*lane)*(exp(-pow(abs(road-3.),2.))+.18*exp(-road*.23));
     // A lit commuter train slides along the distant elevated line.
     float train=mod(seconds*32.+360.,2840.)-260.;
     float carriage=px.x-train;
     if(carriage>0.&&carriage<167.&&px.x>460.&&px.x<1400.){
      float rail=px.y-336.-.008*(px.x-910.);
      float windowLight=1.-smoothstep(1.1,2.1,abs(mod(carriage,6.)-3.));
      float gap=smoothstep(0.,2.,mod(carriage,28.));
      col+=vec3(.49,.31,.15)*exp(-rail*rail*.64)*gap*windowLight;
     }
     vec2 fan=px-vec2(1148.,407.);
     if(length(fan)<3.)col*=.32+.68*smoothstep(-.5,.3,cos(5.*atan(fan.y,fan.x)+seconds*8.));
     vec2 smoke=(px-vec2(1113.,415.))/vec2(17.,70.);
     if(smoke.y<0.&&smoke.y> -1.){
      smoke.x+=smoke.y*.8+.16*sin(seconds+smoke.y*9.);
      col+=vec3(.043,.052,.063)*exp(-smoke.x*smoke.x*3.)*(1.+smoke.y)*field(smoke*5.+vec2(0.,seconds*.7));
     }
    }
    // Obstruction light on the actual mast, with a soft halo in the rain.
    float radius=length(px-vec2(992.,163.));
    float beacon=pow(.5+.5*cos(seconds*2.62),8.);
    if(shade==1.)col+=vec3(.88,.053,.015)*beacon*exp(-radius*.71);
    col+=vec3(.038,.024,.014)*exp(-abs(px.y-321.)*.032)*smoothstep(1.,2.,shade);
    col+=flash.y*(.35+1.1*exp(-abs(px.x-flash.x)*.009))*vec3(.029,.047,.078)*(.5+haze)*min(1.,shade);
    col=mix(col,vec3(.003,.008,.013),.96*(1.-exp(-below*.008)));
    gl_FragColor=vec4(col,1.);
    #include <colorspace_fragment>
   }`
 })
 // Outline each roof, extrude its footprint away from the viewer and wrap
 // a narrow portion of the facade around the returns.
 function building(z,depth,roof,background=false){
  const shape=new T.Shape()
  shape.moveTo(roof[0][0],-3000)
  for(const [x,y] of roof)shape.lineTo(x,-y)
  shape.lineTo(roof.at(-1)[0],-3000);shape.closePath()
  const geo=new T.ExtrudeGeometry(shape,{depth,bevelEnabled:false})
  geo.translate(0,0,-depth)
  const {position,normal,uv}=geo.attributes
  const exposure=[]
  for(let i=0;i<position.count;i++){
   const x=position.getX(i),y=-position.getY(i),side=normal.getX(i),top=normal.getY(i)
   // The antenna is much narrower than the tower footprint.
   if(z===-37)position.setZ(i,position.getZ(i)*(.024+.35*T.MathUtils.smoothstep(y,249,254)+.28*T.MathUtils.smoothstep(y,300,306)))
   if(z===-25)position.setZ(i,position.getZ(i)*(.03+.97*T.MathUtils.smoothstep(y,345,385)))
   uv.setXY(i,x+side*position.getZ(i)*8,y-top*position.getZ(i)*5)
   exposure.push(background?2:normal.getZ(i)>.9?1:top>.6?.27:.53)
  }
  geo.setAttribute('exposure',new T.Float32BufferAttribute(exposure,1))
  pieces.push(mesh(geo,material,0,0,z))
 }
 building(-60,.1,[[-3000,-3100],[5000,-3100]],true)
 building(-37,1.9,[[960,303],[971,300],[974,254],[982,249],[985,213],[988,161],[996,161],[1000,214],[1003,249],[1011,255],[1015,299],[1018,300]])
 building(-30,1.6,[[480,380],[508,374],[550,380]])
 building(-25,1.9,[[837,376],[840,370],[848,345],[856,374],[880,375],[886,386]])
 building(-19,2.5,[[1070,417],[1086,409],[1189,410],[1193,653]])
 building(-17,2,[[622,436],[651,426],[700,425],[718,434]])
 building(-13,1.8,[[353,555],[408,534],[477,548],[491,574]])
 building(-11,1.3,[[932,609],[959,601],[1019,607]])
 building(-10,1.5,[[568,587],[600,578],[644,587]])
 material.addEventListener("dispose",()=>noise.dispose())
 let lastAspect
 return (aspect,time,strike)=>{
  material.uniforms.flash.value.set(strike?.x??0,strike?.light??0)
  material.uniforms.focus.value=(strike?.focus??0)*.66
  material.uniforms.seconds.value=time
  material.uniforms.day.value=strike?.day??0
  if(lastAspect===aspect)return
  lastAspect=aspect
  const portrait=aspect<.94
  const distance=1.074+Math.max(6.48,5.95/aspect)/(2*Math.tan(17*Math.PI/180))
  const density=portrait?99:62
  for(const part of pieces){
   const k=(distance-part.position.z)/(distance+4.83)/density
   part.scale.set(k,k,1)
   part.position.x=-(portrait?710:624)*k
   part.position.y=-.23+(portrait?672:365)*k
  }
 }
}
