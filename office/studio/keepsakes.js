import * as T from 'three'
import './keepsakes.css'

// Both the prop and its close-up use the same printed artwork.
export function keepsakes({mesh,mat,texture,city,root,camera,still}){
 const viewer=document.createElement('dialog')
 viewer.id='keepsake'
 viewer.setAttribute('aria-label','Night shift keepsakes')
 viewer.innerHTML='<div class="print"></div><div class="paper-tools"><button>Turn over</button><button>Put back</button></div>'
 const card=viewer.firstChild,[flip,close]=viewer.querySelectorAll('button')
 root.append(viewer)
 const items=[]
 let active,closing=false
 const rustle=()=>root.dispatchEvent(new Event('paper-move'))
 function paper(i,back){
  return texture(1440,1680,c=>{
   c.scale(2,2)
   const grad=c.createLinearGradient(0,0,720,840)
   grad.addColorStop(0,i?'#fff1a8':'#fffdf0')
   grad.addColorStop(1,i?'#e8bc69':'#cfc5af')
   c.fillStyle=grad;c.fillRect(0,0,720,840)
   let seed=72
   for(let j=0;j<44000;j++){
    seed=seed*16807%2147483647
    c.fillStyle=j%2?'#79502612':'#fffdeb40'
    c.fillRect(seed%720,(seed>>9)%840,2,2)
   }
   for(const x of [0,720]){
    const edge=c.createLinearGradient(x,0,x?683:37,0)
    edge.addColorStop(0,'#79432248');edge.addColorStop(1,'#79432200')
    c.fillStyle=edge;c.fillRect(x?683:0,0,37,840)
   }
   if(i){
    c.save();c.translate(0,432);c.rotate(-.017)
    const fold=c.createLinearGradient(0,-26,0,26)
    for(const [t,col] of [[0,'#37200900'],[.47,'#8d531833'],[.51,'#fffaca88'],[1,'#ffefb000']])fold.addColorStop(t,col)
    c.fillStyle=fold;c.fillRect(0,-26,740,52);c.restore()
   }
   const text=(line,x,y,font,color='#263b54')=>{c.font=font;c.fillStyle=color;c.fillText(line,x,y,720-x-44)}
   if(!i&&!back){
    c.fillStyle='#192330';c.fillRect(39,39,642,630)
    c.filter='sepia(36%) contrast(110%)'
    if(city.image?.width)c.drawImage(city.image,638,0,675,653,44,44,632,620)
    c.filter='none'
    c.canvas.setAttribute('aria-label','Manhattan skyline. First night on the roof, October 17, 1994.')
    text('First night on the roof',52,758,'italic 49px "Segoe Print",cursive')
    text('OCT  17   94',474,638,'bold 26px monospace','#ffac62')
    return
   }
   if(i){
    c.fillStyle='#80602518';c.fillRect(0,0,720,86)
    c.fillStyle='#60584644'
    for(let y=246;y<800;y+=94)c.fillRect(28,y,664,2)
   }
   c.save();c.translate(57,74);c.rotate(-.026)
   const title=i?(back?'RECEIVER LOG   /   03:16':'NIGHT SHIFT   /   23:00'):'ROOFTOP RELAY   /   1994'
   text(title,0,26,'bold 34px monospace','#834127')
   const lines=i?(back?['Me: Radio check.','RX: I can hear you.','Me: Who is this?','RX: Who is THIS?','','I left it plugged in.','                       - M.']:['Coffee in the drawer.','Mug on the right.','','Leave 148.65 MHz on.','Even if it goes quiet.','','                       - M.']):['That little red light','above the tower?','','We aimed the aerial','right at it. Three hours','later the radio asked','for my name.']
   c.canvas.setAttribute("aria-label",title+" "+lines.join(" "))
   lines.forEach((line,j)=>text(line,0,152+j*94,'italic 45px "Segoe Print",cursive'))
   c.restore()
  })
 }
 function motion(back){
  if(still())return Promise.resolve()
  const a=active.button.getBoundingClientRect(),b=card.getBoundingClientRect()
  const from='translate('+(a.x+a.width/2-b.x-b.width/2)+'px,'+(a.y+a.height/2-b.y-b.height/2)+'px) scale('+a.width/b.width+') rotate(-8deg)'
  return card.animate([{transform:from},{transform:'translateY(-2%) rotate(2deg)',offset:.77},{transform:'none'}],{
   direction:back?'reverse':'normal',duration:back?335:490,easing:'cubic-bezier(.28,.65,.27,1)'
  }).finished.catch(()=>{})
 }
 async function putBack(){
  if(closing||!active)return
  closing=true;rustle()
  await motion(true)
  active.obj.visible=!active.button.classList.contains("small")
  viewer.close();active=null;closing=false
  root.dispatchEvent(new Event('paper-render'))
 }
 close.onclick=putBack
 viewer.oncancel=e=>{e.preventDefault();putBack()}
 viewer.onclick=e=>{if(e.target===viewer)putBack()}
 viewer.onkeydown=e=>{e.stopPropagation();if(e.key==='Escape'){e.preventDefault();putBack()}}
 flip.onclick=()=>{
  if(closing)return
  rustle();card.classList.toggle('reverse')
  flip.textContent=card.classList.contains('reverse')?'View front':'Turn over'
 }
 card.onclick=()=>flip.click()
 function build(){
  for(let i=0;i<2;i++){
   const front=paper(i,false),back=paper(i,true)
   const width=i?.77:1.24
   const obj=mesh(new T.PlaneGeometry(width,width*840/720,14,16),mat(0xffffff,{side:T.DoubleSide,map:front,roughness:i?.92:.51}),...(i?[-2.92,-.65,1.19]:[-5.18,3.44,-4.38]))
   obj.rotation.z=i?-.09:.12
   const pos=obj.geometry.attributes.position
   for(let j=0;j<pos.count;j++)pos.setZ(j,.052*(.5-pos.getY(j)/width)**3)
   obj.geometry.computeVertexNormals()
   const tape=mesh(new T.PlaneGeometry(.34,.12),mat(0xd4c493,{transparent:true,opacity:.77}),i?.265:0,width*.56,.015,obj)
   tape.rotation.z=-.06
   const button=document.createElement('button')
   button.className='paper-hit';button.hidden=true
   button.textContent=i?'Note':'Photo'
   button.title=i?'Read shift note':'Inspect rooftop photo'
   button.setAttribute('aria-label',button.title)
   root.querySelector('main').append(button)
   if(innerWidth/innerHeight<1.38)obj.visible=false
   const item={obj,button,width,front,back}
   items.push(item)
   button.onkeydown=e=>e.stopPropagation()
   button.onclick=()=>{
    if(active)return
    active=item;rustle();obj.visible=false
    card.className='print';flip.textContent='Turn over'
    card.replaceChildren(front.image,back.image)
    viewer.showModal();motion(false)
    root.dispatchEvent(new Event('paper-render'))
   }
  }
 }
 function place(show,w,h){
  for(const {obj,button,width} of items){
   button.hidden=!show
   if(!show)continue
   const p=obj.position.clone().project(camera)
   const size=width*h*camera.projectionMatrix.elements[5]/(2*(camera.position.z-obj.position.z))
   const x=(1+p.x)*w/2,y=(1-p.y)*h/2
   button.classList.toggle('small',w/h<1.38||x<size*.45||y<size*.4)
   obj.visible=active?.obj!==obj&&!button.classList.contains("small")
   Object.assign(button.style,{left:x+'px',top:y+'px',width:size+'px',height:size*1.17+'px'})
  }
 }
 return {build,place,print:index=>items[index],get reading(){return viewer.open},dispose(){viewer.remove();for(const item of items){item.button.remove();item.back.dispose()}}}
}
