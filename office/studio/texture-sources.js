import studio from './materials/studio_small_08-hdri.hdr?url'
import city from './materials/manhattan.jpg?url'

// The entry script and the renderer must pick the same file for each scan,
// otherwise a preload turns into a second download.
const maps=import.meta.glob('./materials/*-*.jpg',{eager:true,query:'?url',import:'default'})
const compact=import.meta.glob('./materials/compact/*.webp',{eager:true,query:'?url',import:'default'})
const detail=import.meta.glob('./materials/*-*.webp',{eager:true,query:'?url',import:'default'})
const smallStudio=import.meta.glob('./materials/compact/*.hdr',{eager:true,query:'?url',import:'default'})
export {city}
export const limited=navigator.connection?.saveData||['slow-2g','2g','3g'].includes(navigator.connection?.effectiveType)
export const highDetail=()=>!limited && innerWidth>=800 && (navigator.deviceMemory||8)>=4
export const scan=(file,high)=>(high?detail['./materials/'+file+'.webp']:compact['./materials/compact/'+file+'.webp'])||maps['./materials/'+file+'.jpg']
export const reflection=high=>!high&&smallStudio['./materials/compact/studio_small_08-hdri.hdr']||studio

// Every file here is requested by surfaces() before the desk opens, but only
// after the scene has been built on the main thread. Fetch them meanwhile.
export function preloadTextures(){
 const high=highDetail()
 const names=['wood_table_001','blue_metal_plate','fabric_pattern_07','grey_plaster_02','brown_leather','metal_plate_02',
  ...(high?['Plaster007','walnut']:[]),'painted_plaster_wall','dirty_carpet','fabric_leather_02']
 const files=names.flatMap(name=>['Diffuse','nor_gl','Rough'].map(suffix=>scan(name+'-'+suffix,high)))
 function hint(href,as){
  if(!href||href.startsWith('data:'))return
  const link=document.createElement('link')
  // Match the CORS mode of the Three.js loaders so the response is reused.
  Object.assign(link,{rel:'preload',as,crossOrigin:'anonymous',href})
  document.head.append(link)
 }
 if(!limited)hint(reflection(high),'fetch')
 for(const file of [city,...files])hint(file,'image')
}
