import * as T from 'three'
import {HDRLoader} from 'three/addons/loaders/HDRLoader.js'
import studio from './materials/studio_small_08-hdri.hdr?url'

// Local CC0 scans from polyhaven.com. Match the rotation of the normal map
// with the grain and use a low fill so the desk lamp still defines the room.
const maps=import.meta.glob('./materials/*-*.jpg',{eager:true,query:'?url',import:'default'})
const compact=import.meta.glob('./materials/compact/*.webp',{eager:true,query:'?url',import:'default'})
export const limited=navigator.connection?.saveData||['slow-2g','2g','3g'].includes(navigator.connection?.effectiveType)
const detail=import.meta.glob('./materials/*-*.webp',{eager:true,query:'?url',import:'default'})
const bakes=import.meta.glob('./materials/bounce-*.png',{eager:true,query:'?url',import:'default'})
export function surfaces(scene,refresh){
 const manager=new T.LoadingManager(refresh)
 const loader=new T.TextureLoader(manager)
 const textures=[]
 const high=!limited && innerWidth>=800 && (navigator.deviceMemory||8)>=4
 function material(name,x,y,strength,rotation=0){
  const m={normalScale:new T.Vector2(strength,strength)}
  for(const [suffix,key] of [['Diffuse','map'],['nor_gl','normalMap'],['Rough','roughnessMap']]){
   const file=name+'-'+suffix
   const url=(high?detail['./materials/'+file+'.webp']:compact['./materials/compact/'+file+'.webp'])||maps['./materials/'+file+'.jpg']
   if(!url)continue
   const t=loader.load(url)
   textures.push(t)
   if(key==='map')t.colorSpace=T.SRGBColorSpace
   t.wrapS=t.wrapT=T.RepeatWrapping
   t.repeat.set(x,y);t.rotation=rotation;t.anisotropy=8
   m[key]=t
  }
  return m
 }
 function bounce(face){
  const lightMap=loader.load(bakes['./materials/bounce-'+face+'.png'])
  textures.push(lightMap)
  return {lightMap,lightMapIntensity:.5}
 }
 let timber, plaster, paint, carpet, hide
 function wornWood(){
  return timber??=high?material('walnut',1,1,.46,Math.PI/2):materialFallback
 }
 const materialFallback=material('wood_table_001',1.35,2.8,.75,Math.PI/2)
 // The seated camera sees none of these. Start their downloads with
 // the walkable room so they cannot delay the initial loading manager.
 function paintedWall(){
  return paint??=material('painted_plaster_wall',3,2,.62)
 }
 function scannedPlaster(){
  return plaster??=high?material('Plaster007',1.85,1.08,.55):paintedWall()
 }
 scene.environmentIntensity=.16
 // Keep the modeled lamp and window lights on constrained connections.
 // Avoid holding the login screen behind the 1.5 MB studio reflection map.
 const env=limited?null:new HDRLoader(manager).load(studio,t=>{t.mapping=T.EquirectangularReflectionMapping;scene.environment=t})
 const city=loader.load(new URL('./materials/manhattan.jpg',import.meta.url).href)
 city.colorSpace=T.SRGBColorSpace
 textures.push(city)
 // Fabric Pattern 07, Poly Haven, CC0 https://polyhaven.com/a/fabric_pattern_07
 return {city,
  get carpet(){return carpet??=material('dirty_carpet',3.5,3.5,.88)},
  panel:material('blue_metal_plate',1,1,.39),
  get hide(){return hide??=material('fabric_leather_02',1,1,.55)},
  get plaster(){return paintedWall()},scannedPlaster,
  cloth:material('fabric_pattern_07',3,3,.48),wood:materialFallback,wornWood,bounce,
  wall:material('grey_plaster_02',5,3,.56),
  leather:material('brown_leather',1,1,.54),
  alloy:material('metal_plate_02',1.3,1,.22),
  dispose(){env?.dispose();textures.forEach(t=>t.dispose())}}
}
