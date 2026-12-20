import {Box3,Vector3,TextureLoader} from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import pads from './materials/office_notepads.glb?url'
import transceiver from './materials/vintage_radio_transceiver.glb?url'

// Fit the authored contact plane to each support, regardless of export pivot.
function place(model,parent,width,x,y,z,angle){
 model.rotation.y=angle
 const bounds=new Box3().setFromObject(model,true)
 model.scale.setScalar(width/bounds.getSize(new Vector3()).x)
 bounds.setFromObject(model,true)
 const center=bounds.getCenter(new Vector3())
 model.position.set(x-center.x,y-bounds.min.y,z-center.z)
 model.traverse(child=>{
  if(child.isMesh)child.receiveShadow=child.castShadow=true
 })
 parent.add(model)
}

export function furnish({cabinet,room,desk,fine,shade,disposed,ready}){
 // Decode the embedded JPEGs as images. The office permits blob: images,
 // while fetch (ImageBitmapLoader) is limited to approved network origins.
 const loader=new GLTFLoader().register(parser=>{
  parser.textureLoader=new TextureLoader(parser.options.manager)
  return {name:'OfficeEmbeddedImages'}
 })
 async function install(url,attach){
  const {scene}=await loader.loadAsync(url)
  if(disposed()){
   scene.traverse(o=>{
    if(!o.isMesh)return
    o.geometry.dispose()
    for(const t of Object.values(o.material))if(t?.isTexture)t.dispose()
    o.material.dispose()
   })
   return
  }
  attach(scene)
  ready()
 }
 const unavailable=()=>{} // Decorative only. The case must work without either file.
 install(pads,model=>{
  const pad=model.getObjectByName('office_notepads_yellow_pad')
  const stack=model.getObjectByName('office_notepads_sticky_stack')
  place(pad,room,1.31,-5.01,desk+.02,3.65,-.18)
  shade(room,-5.01,desk+.016,3.65,1.89,2.1,0xffffff,.74,true,true)
  place(stack,room,.61,-5.56,desk+.025,2.03,.16)
  shade(room,-5.56,desk+.015,2.03,.92,.86,0xffffff,.78,true,true)
 }).catch(unavailable)
 if(fine)install(transceiver,model=>{
  place(model,cabinet,2.44,.13,-1.726,1.86,-.09)
  shade(cabinet,.13,-1.729,1.86,2.91,2.06,0xffffff,.91,true,true)
 }).catch(unavailable)
}
