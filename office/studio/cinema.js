import * as T from 'three'

// A single optional pass, confined to the room buffer. DOM text stays sharp.
export function cinema(renderer){
 const target=new T.WebGLRenderTarget(1,1,{depthTexture:new T.DepthTexture(1,1),type:T.UnsignedByteType})
 // Two jittered samples accumulate only when the inspection lens is stationary.
 const history=new T.WebGLRenderTarget(1,1,{depthBuffer:false})
 const prior=new T.Matrix4()
 let valid=false,index=0
 const quad=new T.Scene(),ortho=new T.OrthographicCamera(-1,1,1,-1,0,2)
 const size=new T.Vector2()
 const uniforms={history:{value:history.texture},weight:{value:0},focus:{value:0},frame:{value:target.texture},depth:{value:target.depthTexture},size:{value:size},
  inv:{value:new T.Matrix4()},vp:{value:new T.Matrix4()},eye:{value:new T.Vector3()}}
 const pass=new T.ShaderMaterial({uniforms,depthWrite:false,depthTest:false,
  vertexShader:`varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}`,
  fragmentShader:`varying vec2 v;uniform sampler2D frame,depth,history;uniform float weight,focus;uniform vec2 size;uniform mat4 inv,vp;uniform vec3 eye;
  vec3 world(vec2 uv){
   vec4 q=inv*vec4(vec3(uv,texture2D(depth,uv).r)*2.-1.,1.);
   return q.xyz/q.w;
  }
  void main(){
   vec3 p=world(v),col=texture2D(frame,v).rgb;
   vec3 n=normalize(cross(dFdx(p),dFdy(p)));
   float ao=0.;vec3 halo=vec3(0.);
   for(int i=0;i<12;i++){
    float t=float(i)*2.4;
    vec2 uv=v+vec2(cos(t),sin(t))*(2.+float(i)*1.4)/size;
    vec3 d=world(uv)-p;
    ao+=max(0.,dot(d,n)-.004)/(length(d)+.001)*(1.-smoothstep(.02,.38,length(d)));
    vec3 sampleCol=texture2D(frame,uv).rgb;
    halo+=sampleCol*smoothstep(.65,.98,max(max(sampleCol.r,sampleCol.g),sampleCol.b));
   }
   col=col*(1.-min(.32,ao*.055))+halo*.008;
   // March the reflected desk ray up through the depth buffer.
   if(abs(p.y+2.24)<.008&&n.y>.94){
    vec3 ray=reflect(normalize(p-eye),vec3(0.,1.,0.));
    for(int i=1;i<=30;i++){
     vec3 q=p+ray*float(i)*.28;
     vec4 clip=vp*vec4(q,1.);
     vec2 uv=clip.xy/clip.w*.5+.5;
     if(any(lessThan(uv,vec2(0.)))||any(greaterThan(uv,vec2(1.))))break;
     float diff=length(q-eye)-length(world(uv)-eye);
     if(diff>0.&&diff<.45){
      vec3 reflection=texture2D(frame,uv).rgb;
      col+=reflection*.095*(1.-smoothstep(0.,.45,diff));break;
     }
    }
   }
   if(focus>0.){
    float blur=smoothstep(.12,.86,abs(length(p-eye)-focus)/focus);
    vec3 ring=vec3(0.);
    for(int i=0;i<8;i++){
     float angle=float(i)*.7854;
     ring+=texture2D(frame,v+vec2(cos(angle),sin(angle))*blur*3.2/size).rgb;
    }
    col=mix(col,ring*.125,.67*blur);
    vec2 edge=v-.5;
    col*=1.-.31*dot(edge,edge);
    vec3 prev=texture2D(history,v).rgb;
    col=mix(col,clamp(prev,col-.08,col+.08),weight);
   }
   gl_FragColor=vec4(col,1.);
   #include <colorspace_fragment>
  }`})
 const plane=new T.Mesh(new T.PlaneGeometry(2,2),pass);quad.add(plane)
 return {draw(scene,camera){
  renderer.getDrawingBufferSize(size)
  size.multiplyScalar(Math.min(1,Math.sqrt(2400000/(size.x*size.y)))).floor()
  target.setSize(size.x,size.y)
  const focus=camera.userData.focus||0
  uniforms.focus.value=focus
  const reuse=valid&&focus&&prior.equals(camera.matrixWorldInverse)&&history.width===size.x&&history.height===size.y
  uniforms.weight.value=reuse?.38:0
  if(focus){
   camera.updateMatrixWorld()
   prior.copy(camera.matrixWorldInverse)
   const offset=(++index%2?1:-1)*.24
   camera.setViewOffset(size.x,size.y,offset,-offset,size.x,size.y)
  }
  renderer.setRenderTarget(target)
  try{renderer.render(scene,camera)}finally{renderer.setRenderTarget(null)}
  uniforms.vp.value.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
  uniforms.inv.value.copy(uniforms.vp.value).invert()
  uniforms.eye.value.copy(camera.position)
  if(focus){
   camera.clearViewOffset()
   history.setSize(size.x,size.y)
   // The old sample is copied after composition to avoid framebuffer feedback.
  }
  renderer.render(quad,ortho)
  if(focus){
   renderer.copyTextureToTexture(target.texture,history.texture)
  }
  valid=!!focus
 },dispose(){history.dispose();target.dispose();plane.geometry.dispose();pass.dispose()}}
}
