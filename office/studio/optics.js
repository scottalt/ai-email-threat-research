// Bake the reflected room once. Coordinates run from -1 to 1 on the tube.
export function faceplate(screen) {
 const plate=document.createElement('canvas')
 const w=plate.width=1024,h=plate.height=670
 const ctx=plate.getContext('2d'), pixels=ctx.createImageData(w,h)
 const night=plate.cloneNode(),dark=night.getContext('2d'),unlit=dark.createImageData(w,h)
 const fade=t=>Math.min(1,Math.max(0,t))
 const bell=t=>Math.exp(-t*t)
 let seed=314
 for(let j=0,k=0;j<h;j++)for(let i=0;i<w;i++,k+=4){
  const x=2*i/w-1,y=2*j/h-1
  // Reflect the axial viewing ray about the ellipsoid normal.
  const nx=.34*x,ny=.27*y,nz=Math.sqrt(1-nx*nx-ny*ny)
  const rz=2*nz*nz-1,u=2*nz*nx/rz,v=2*nz*ny/rz
  const dx=u+.934,dy=v+.56+.32*dx
  const lamp=Math.hypot(dx/.177,dy/.049)
  const warm=.12*bell(dx/.32)*bell(dy/.27)+.22*bell(lamp*.72)+.22*fade((1.2-lamp)*3)
  const slat=v-.23*u+.82
  const blinds=fade((u-.34)*4)*fade((.46-v)*1.4)*fade(slat*30)
  const cool=blinds*(.027+.059*fade(1.2+2*Math.cos(slat*61)))*(1-.89*bell((u-.73)/.022))
  const sky=.12*bell((v+.64)/.09)*bell((u+.24)/.45)
  const edge=Math.min((1-Math.abs(x)-.023*y*y)*w,(1-Math.abs(y)-.036*x*x)*h)/2
  const lip=fade((edge+2)/4)*bell((edge-2)/1.05)*(.16+.36*bell((x+.68)/.34)+.22*bell((x-.8)/.27))
  seed=(Math.imul(seed,1664525)+1013904223)>>>0
  const haze=.026*(x*x+y*y)+(seed>>>24)/16000
  const white=lip+sky+haze,alpha=warm+cool+white
  pixels.data[k]=(255*warm+134*cool+210*white)/alpha
  pixels.data[k+1]=(216*warm+208*cool+238*white)/alpha
  pixels.data[k+2]=(151*warm+255*cool+242*white)/alpha
  pixels.data[k+3]=255*alpha
  const base=white+cool
  unlit.data[k]=(134*cool+210*white)/base
  unlit.data[k+1]=(208*cool+238*white)/base
  unlit.data[k+2]=(255*cool+242*white)/base
  unlit.data[k+3]=255*base
 }
 ctx.putImageData(pixels,0,0)
 dark.putImageData(unlit,0,0)
 // Faint ridges and cleaning marks around the glass perimeter.
 for(const c of [ctx,dark]){
  c.save();c.translate(943,531);c.rotate(-.53);c.scale(.69,1)
  c.strokeStyle='rgba(224,238,233,.083)';c.lineWidth=1.2
  for(let i=6;i<48;i+=3){
   c.beginPath();c.arc(0,0,i,.7+i*.011,5.2-i*.013);c.stroke()
  }
  c.restore()
  for(let i=0;i<420;i++){
   c.fillStyle='rgba(220,224,203,.14)'
   c.fillRect(i*317%1024,i%2?642-i%18:22+i%20,i%8?1:4,1)
  }
 }
 const urls=[]
 let disposed=false,lit=true
 function select(on){
  lit=on
  const url=urls[+on]
  if(url)screen.style.setProperty('--optics','url('+url+')')
 }
 ;[night,plate].forEach((c,i)=>c.toBlob(blob=>{
  if(disposed||!blob)return
  urls[i]=URL.createObjectURL(blob)
  select(lit)
 }))
 return {plate,night,select,dispose(){
  disposed=true
  urls.forEach(url=>URL.revokeObjectURL(url))
  screen.style.removeProperty('--optics')
 }}
}

// Warp only the phosphor layer. A fixed map keeps the glass, reflections,
// bezel and hit targets stationary, with less than 1% travel at the edges.
export function tube(screen,root){
 const ns='http://www.w3.org/2000/svg'
 const svg=document.createElementNS(ns,'svg')
 svg.setAttribute('width','0');svg.setAttribute('height','0')
 svg.style.position='absolute';svg.setAttribute('aria-hidden','true')
 const map=document.createElement('canvas')
 map.width=256;map.height=168
 const ctx=map.getContext('2d'),img=ctx.createImageData(256,168)
 for(let j=0,k=0;j<168;j++)for(let i=0;i<256;i++,k+=4){
  const x=i/127.5-1,y=j/83.5-1
  img.data[k]=128+121*x*(.33*x*x+.67*y*y)
  img.data[k+1]=128+103*y*(.72*x*x+.28*y*y)
  img.data[k+3]=255
 }
 ctx.putImageData(img,0,0)
 svg.innerHTML='<defs><filter id="tube-lens" color-interpolation-filters="sRGB" x="0" y="0" width="100%" height="100%"><feImage width="100%" height="100%" preserveAspectRatio="none" result="lens"/><feDisplacementMap in="SourceGraphic" in2="lens" scale="14" xChannelSelector="R" yChannelSelector="G"/></filter></defs>'
 const lens='tube-lens-'+Math.random().toString(36).slice(2)
 svg.querySelector('filter').id=lens
 screen.style.setProperty('--tube-filter','url(#'+lens+')')
 svg.querySelector('feImage').setAttribute('href',map.toDataURL())
 root.append(svg)
 // Rare deflection drift belongs to the tube, independent of page changes.
 const raster=screen.querySelector('.raster')
 const reduced=matchMedia('(prefers-reduced-motion: reduce)')
 let timer,motion,trail
 // Only retain display pixels as inert decoration. Never duplicate form controls.
 const persistence=new MutationObserver(changes=>{
  if(screen.inert||document.hidden||reduced.matches||root.matches('.flat,.reduce')||innerWidth<760)return
  const old=changes[0]?.removedNodes[0]
  if(old?.tagName!=='SECTION')return
  const source=old.querySelector('header strong,h1,.sigint')
  if(!source)return
  trail?.remove()
  const echo=document.createElement('div')
  trail=echo;echo.className='phosphor-tail';echo.setAttribute('aria-hidden','true')
  echo.textContent=source.textContent.slice(0,44)
  screen.append(echo)
  echo.animate([{opacity:.16},{opacity:0}],{duration:170,easing:'ease-out'}).onfinish=()=>echo.remove()
 })
 if(raster&&root===document.body)persistence.observe(raster,{childList:true})
 function drift(){
  timer=setTimeout(drift,1900+Math.random()*5800)
  if(!raster||screen.inert||document.hidden||reduced.matches||root.matches('.flat,.reduce'))return
  const x=(Math.random()-.5)*.28,y=(Math.random()-.5)*.12
  motion=raster.animate([{translate:'0px 0px'},{translate:x+'px '+y+'px',offset:.37},{translate:'0px 0px'}],
   {duration:240+Math.random()*490,easing:'ease-in-out'})
 }
 drift()
 const observer=new ResizeObserver(([entry])=>{
  svg.querySelector('feDisplacementMap').setAttribute('scale',Math.min(24,entry.contentRect.width*.025))
 })
 observer.observe(screen)
 return ()=>{persistence.disconnect();trail?.remove();clearTimeout(timer);motion?.cancel();observer.disconnect();screen.style.removeProperty('--tube-filter');svg.remove()}
}
