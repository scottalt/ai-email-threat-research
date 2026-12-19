import * as T from 'three'

// Book units are CSS pixels. Keep the live writing selectable above the page mesh.
export function notebook(box,reduce){
 const spread=box.querySelector('.spread')
 const base=document.createElement('canvas'),layer=document.createElement('canvas')
 base.className='binding';layer.className='turning'
 for(const el of [base,layer])el.setAttribute('aria-hidden','true')
 spread.append(base,layer)
 let renderer,frame,w,h,mobile,camera,failed=false
 const scene=new T.Scene(),light=new T.DirectionalLight(0xfff5df,1.6)
 light.position.set(-.35,.68,1)
 scene.add(light,new T.AmbientLight(0xfffaff,1.65))
 const group=new T.Group()
 scene.add(group)
 function clear(){
  cancelAnimationFrame(frame)
  layer.style.visibility='hidden'
  for(const obj of group.children){
   obj.geometry.dispose()
   obj.material.map?.dispose()
   obj.material.dispose()
  }
  group.clear()
 }
 function mesh(geometry,color,map=null){
  const m=new T.Mesh(geometry,new T.MeshStandardMaterial({color,map,side:T.DoubleSide,roughness:.86}))
  group.add(m);return m
 }
 function paper(width,height,side,copy){
  const c=document.createElement('canvas'),scale=Math.min(2,1900/height)
  c.width=width*scale;c.height=height*scale
  const g=c.getContext('2d');g.scale(scale,scale)
  if(side<0){g.translate(width,0);g.scale(-1,1)}
  const grad=g.createLinearGradient(0,0,width,0)
  for(const [x,col] of [[0,'#948061'],[.024,'#c8b893'],[.09,'#eee1bd'],[.3,'#fff5d8'],[.9,'#f4e9cb'],[1,'#decaa1']])grad.addColorStop(x,col)
  g.fillStyle=grad;g.fillRect(0,0,width,height)
  g.fillStyle='#55789945'
  for(let y=31;y<height;y+=32)g.fillRect(0,y,width,1)
  g.fillStyle='#a73f354f';g.fillRect(side<0?width-24:24,0,1,height)
  if(side<0){g.translate(width,0);g.scale(-1,1)}
  const pixels=g.getImageData(0,0,c.width,c.height),data=pixels.data
  for(let i=0;i<data.length;i+=4){
   const n=Math.random()*14-7
   data[i]+=n;data[i+1]+=n;data[i+2]+=n
  }
  g.putImageData(pixels,0,0)
  if(copy){
   const origin=spread.getBoundingClientRect(),offset=side>0&&!mobile?width:0
   const leaf=mobile?spread:spread.querySelectorAll('.leaf')[side>0?1:0]
   const note=leaf.querySelector('aside')
   if(note){
    const r=note.getBoundingClientRect()
    g.fillStyle='#f2db8c';g.fillRect(r.left-origin.left-offset,r.top-origin.top,r.width,r.height)
   }
   const range=document.createRange()
   const walker=document.createTreeWalker(leaf,NodeFilter.SHOW_TEXT)
   for(let node;node=walker.nextNode();){
    const style=getComputedStyle(node.parentElement)
    g.fillStyle=style.color;g.font=style.fontSize+' '+style.fontFamily;g.textBaseline='middle'
    for(const match of node.data.matchAll(/\S+/g)){
     range.setStart(node,match.index);range.setEnd(node,match.index+match[0].length)
     const r=range.getBoundingClientRect()
     g.fillText(match[0],r.left-origin.left-offset,r.top-origin.top+r.height/2)
    }
   }
   const card=leaf.querySelector('.sample canvas')
   if(card){const r=card.getBoundingClientRect();g.drawImage(card,r.left-origin.left-offset,r.top-origin.top,r.width,r.height)}
  }
  const texture=new T.CanvasTexture(c);texture.colorSpace=T.SRGBColorSpace
  return texture
 }
 function build(){
  if(failed||!box.open)return
  if(renderer&&w===spread.clientWidth&&h===spread.clientHeight&&mobile===matchMedia("(max-width:800px)").matches)return
  clear()
  try{
   renderer??=new T.WebGLRenderer({canvas:layer,alpha:true,antialias:true})
   w=spread.clientWidth;h=spread.clientHeight;mobile=matchMedia('(max-width:800px)').matches
   const width=mobile?w:w/2
   renderer.setPixelRatio(Math.min(devicePixelRatio,1.6))
   renderer.setSize(w,h,false)
   camera=new T.OrthographicCamera(-w/2,w/2,h/2,-h/2,1,4000)
   camera.position.z=2000
   for(const side of mobile?[1]:[-1,1]){
    const x=mobile?0:side*w/4
    for(let i=4;i>0;i--){
     const stack=mesh(new T.BoxGeometry(width, h,1),i%2?0xac9167:0xf4dfb8)
     stack.position.set(x+side*i, -i*1.4,-i*3)
    }
    const page=mesh(new T.PlaneGeometry(width,h,64,1),0xffffff,paper(width,h,side))
    const pos=page.geometry.attributes.position
    for(let i=0;i<pos.count;i++){
     const u=.5+side*pos.getX(i)/width
     pos.setZ(i,12*Math.sin(Math.PI*u)+7*(1-Math.exp(-u*28)))
    }
    page.geometry.computeVertexNormals()
    page.position.x=x
   }
   if(!mobile)for(let y=26;y<h-10;y+=54){
    for(const x of [-16,16]){
     const hole=mesh(new T.CircleGeometry(5,24),0x45341f)
     hole.position.set(x,y-h/2,14)
    }
    const ring=mesh(new T.TorusGeometry(16,2.7,12,40,Math.PI),0xc4bfb4)
    ring.rotation.x=1.28;ring.position.set(0,y-h/2,14)
    ring.material.roughness=.24
   }
   renderer.render(scene,camera)
   base.width=layer.width;base.height=layer.height
   base.getContext('2d').drawImage(layer,0,0)
   spread.classList.add('bound')
   clear()
  }catch{failed=true;spread.classList.remove('bound');clear()}
 }
 function turn(direction,change){
  if(!renderer||failed||reduce()){change();return}
  clear()
  const width=mobile?w:w/2
  const texture=paper(width,h,mobile?1:direction,true)
  const under=mobile?null:paper(width,h,-direction,true)
  change()
  if(w!==spread.clientWidth||h!==spread.clientHeight)build()
  if(failed){texture.dispose();under?.dispose();return}
  const returning=mobile&&direction<0
  if(under||returning){
   const previous=mesh(new T.PlaneGeometry(width,h),0xffffff,under||texture)
   previous.position.x=mobile?0:-direction*width/2
   previous.material.transparent=true
  }
  const sheet=mesh(new T.PlaneGeometry(width,h,56,16),0xffffff,returning?paper(width,h,1,true):texture)
  sheet.material.transparent=true
  sheet.renderOrder=1
  if(!mobile){
   const reverse=mesh(sheet.geometry,0xffffff,paper(width,h,-direction,true))
   reverse.material.map.repeat.x=-1
   reverse.material.map.offset.x=1
   reverse.material.side=direction>0?T.BackSide:T.FrontSide
   sheet.material.side=direction>0?T.FrontSide:T.BackSide
   reverse.material.transparent=true
   reverse.renderOrder=2
   reverse.frustumCulled=false
  }
  sheet.frustumCulled=false
  const pos=sheet.geometry.attributes.position,uv=sheet.geometry.attributes.uv
  const start=performance.now()
  layer.style.visibility='visible'
  function animate(now){
   const t=Math.min(1,(now-start)/580),ease=t*t*(3-2*t),p=mobile?(returning?1-ease:ease)*.57:ease,lift=Math.sin(Math.PI*p)
   if(t>=1||!box.open){clear();return}
   for(let j=0;j<=16;j++){
    let x=0,z=0
    for(let i=0;i<=56;i++){
     const k=j*57+i,u=i/56
     const a=p*Math.PI+lift*(.93*(.56-u)+.22*(j/16-.5))
     if(i){x+=Math.cos(a)*width/56;z+=Math.sin(a)*width/56}
     pos.setXYZ(k,(mobile?-w/2:0)+x*(mobile?1:direction),(.5-j/16)*h+lift*u*u*14,z+12)
     uv.setX(k,direction<0&&!mobile?1-u:u)
    }
   }
   pos.needsUpdate=true;uv.needsUpdate=true;sheet.geometry.computeVertexNormals()
   if(!mobile||returning){
    const fade=Math.min(1,(1-t)*9)
    for(const obj of group.children)obj.material.opacity=fade
   }
   renderer.render(scene,camera)
   frame=requestAnimationFrame(animate)
  }
  animate(start)
 }
 const observer=new ResizeObserver(()=>{if(box.open&&(w!==spread.clientWidth||h!==spread.clientHeight))build()})
 observer.observe(spread)
 return {build,turn,clear}
}
