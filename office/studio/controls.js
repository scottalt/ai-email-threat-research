export function hardware(screen,getScene,reduced,change,click){
 const power=document.querySelector('#crt-power'),dial=document.querySelector('#crt-dial')
 const feedback=document.querySelector('#dial-value')
 let on=false,level=1,drag,timer,animation
 screen.inert=true;screen.style.opacity=0
 function sync(intro,value){
  power.hidden=dial.hidden=intro
  if(intro||!on)feedback.hidden=true
  level=value
  dial.disabled=!on
  dial.querySelector('span').textContent=value+'×'
  dial.setAttribute('aria-label','Confidence '+value+' of 3')
  power.setAttribute('aria-pressed',on)
  getScene()?.setHardware?.(on,value)
 }
 function set(value){
  if(!on||dial.hidden)return
  value=Math.max(1,Math.min(3,value))
  if(value!==level)click("dial")
  change(value)
  sync(false,value)
  feedback.textContent='CONF. '+value+'×'
  feedback.hidden=false
  clearTimeout(timer)
  timer=setTimeout(()=>feedback.hidden=true,850)
 }
 power.onclick=e=>{
  if(e.detail)power.blur()
  click("power")
  on=!on
  if(on)click("degauss")
  screen.inert=!on
  screen.style.opacity=on?'1':'0'
  sync(false,level)
  animation?.cancel()
  if(!reduced()&&!matchMedia('(prefers-reduced-motion: reduce)').matches)
   animation=on?screen.animate([
    {scale:'.02 .012',opacity:0,filter:'brightness(3)'},
    {scale:'1 .014',opacity:1,filter:'brightness(3)',offset:.13},
    {scale:'1.014 .98',opacity:.79,filter:'brightness(.6) hue-rotate(22deg)',offset:.36},
    {scale:'.997 1.006',opacity:.93,filter:'brightness(1.14) hue-rotate(-8deg)',offset:.61},
    {scale:'1 1',opacity:1,filter:'none'}
   ],{duration:680,easing:'ease-out'}):screen.animate([
    {scale:'1 1',opacity:1,filter:'brightness(1)'},
    {scale:'1 .012',opacity:1,filter:'brightness(5)',offset:.65},
    {scale:'.02 .012',opacity:0,filter:'brightness(6)'}
   ],{duration:230,direction:on?'reverse':'normal'})
 }
 dial.onkeydown=e=>{
  if(e.altKey||e.ctrlKey||e.metaKey)return
  const step={ArrowUp:1,ArrowRight:1,ArrowDown:-1,ArrowLeft:-1}[e.key]
  if(step){e.preventDefault();set(level+step)}
 }
 dial.addEventListener('wheel',e=>{
  if(e.ctrlKey||!e.deltaY||!on)return
  e.preventDefault()
  set(level-Math.sign(e.deltaY))
 },{passive:false})
 dial.onpointerdown=e=>{
  if(!on||!e.isPrimary||e.button!==0)return
  if(e.pointerType==="mouse")dial.blur()
  dial.setPointerCapture(e.pointerId)
  drag={id:e.pointerId,x:e.clientX,y:e.clientY,start:level,moved:false}
 }
 dial.onpointermove=e=>{
  if(drag?.id!==e.pointerId||!dial.hasPointerCapture(e.pointerId))return
  const x=e.clientX-drag.x,y=drag.y-e.clientY
  const steps=Math.round((Math.abs(x)>Math.abs(y)?x:y)/22)
  if(steps)drag.moved=true
  if(drag.moved&&steps!==drag.steps){drag.steps=steps;set(drag.start+steps)}
 }
 dial.onclick=e=>{
  if(e.detail)dial.blur()
  if(!e.detail||!drag?.moved)set(level%3+1)
  drag=null
 }
 function connect(){
  on=true
  screen.inert=false
  screen.style.opacity='1'
  sync(false,level)
 }
 return {sync,set,connect,get on(){return on}}
}
