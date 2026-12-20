import * as T from 'three'

import {midtown} from './midtown.js'
export function wetWindow({mesh,city}){
 const frame=midtown(mesh,city)
 const glass=new T.ShaderMaterial({
  transparent:true,depthWrite:false,
  uniforms:{photo:{value:city},view:{value:new T.Vector3()},time:{value:0}},
  vertexShader:`varying vec2 pane;
   void main(){pane=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`
  uniform float time;uniform sampler2D photo;uniform vec3 view;
  varying vec2 pane;
  float hash(vec2 p){
    vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
    q+=dot(q,q.yzx+33.33);
    return fract((q.x+q.y)*q.z);
  }
  vec3 bead(vec2 p,float amount){
    vec2 id=floor(p);
    float h=hash(id);
    vec2 d=fract(p)-.5-(vec2(h,hash(id+4.3))-.5)*.65;
    d.y*=.82;
    float r=.032+.096*h*h;
    float wet=1.-smoothstep(r*.64,r,length(d));
    return vec3(d*wet,wet*(.11-d.y*3.))*amount;
  }
  void main(){
    vec2 p=pane*vec2(1.5,1.);
    vec3 lens=bead(p*34.,1.)+bead(p*79.,.52);
    float lane=floor(p.x*35.);
    float r=hash(vec2(lane,12.));
    float t=time*(.12+.24*r)+r*65.;
    float slide=t+.082*sin(t*9.+r*5.)+.02*sin(t*4.);
    vec2 d=fract(vec2(p.x*35.,p.y*3.4+slide))-.5;
    d.x+=.25*sin(lane*52.)+.036*sin(p.y*72.+lane)+.025*sin(p.y*155.);
    float tail=(1.-smoothstep(.008,.037,abs(d.x)))*smoothstep(.0,.05,d.y)*(1.-smoothstep(.08,.47,d.y));
    d.y*=5.4;
    float join=1.-smoothstep(.01,.092,length(d));
    float drop=1.-smoothstep(.078,.146+.045*join+.029*tail,length(d));
    lens*=1.-.83*max(drop,tail);
    lens+=vec3(d*drop,drop*(.14-d.y*3.));
    float glint=max(0.,lens.z)*.76+tail*.065;
    vec2 skyline=(vec2(-2.,-2.5)+pane*vec2(12.,9.)+vec2(0.,.23))*view.z;
    vec2 uv=(skyline+vec2(view.x,653.-view.y))/vec2(2048.,653.);
    vec3 refracted=texture2D(photo,uv-lens.xy*vec2(.105,.28)).rgb;
    float wetness=.78+.22*sin(time*.029);
    vec2 edge=min(pane,1.-pane);
    float mist=exp(-17.*min(edge.x,edge.y))*(.19+.16*hash(floor(p*650.)))*(1.-tail);
    float cold=min(edge.x,min(edge.y,abs(fract((pane.x+.085)*3.)-.005)*.36));
    float fog=(1.-smoothstep(.0,.078,cold+.009*sin(p.y*85.+sin(p.x*74.))))*(1.-max(drop,tail));
    mist+=fog*(.06+.04*hash(floor(p*440.)));
    refracted=mix(refracted,vec3(.16,.22,.26),fog*.38);
    gl_FragColor=vec4(refracted*.85+vec3(.19,.44,.68)*smoothstep(.0,.12,glint),mist+wetness*(.022+abs(lens.z)*.65+glint+drop*.26));
    #include <colorspace_fragment>
  }`
 })
 mesh(new T.PlaneGeometry(12,9),glass,4,2,-4.83)
 return (t,aspect,strike)=>{glass.uniforms.view.value.set(...(aspect<.94?[710,672,99]:[624,365,62]));glass.uniforms.time.value=t;frame(aspect,t,strike)}
}
