import * as T from 'three'

export const finishes = {
 'lamborghini-v12-vision': {name:'Verde Bosco', color:'#154d3e', factoryLivery:true},
 'ferrari-vision-gt': {name:'Rosso Rubino', color:'#741722'},
 'dodge-srt-tomahawk': {name:'Midnight Blue', color:'#1c345c'}
}

const satin = {
 metalness:.62,
 roughness:.48,
 clearcoat:.19,
 clearcoatRoughness:.41,
 envMapIntensity:.62
}

export function satinPaint(material){
 return new T.MeshPhysicalMaterial({...satin,side:material.side})
}

export function softenOriginalPaint(material){
 // Keep the underlying tint and decals and widen bright specular highlights.
 material.metalness=Math.min(.8,Math.max(.48,material.metalness))
 material.roughness=Math.max(satin.roughness,material.roughness)
 material.envMapIntensity=Math.min(satin.envMapIntensity,material.envMapIntensity)
 if(material.isMeshPhysicalMaterial){
  material.clearcoat=Math.min(satin.clearcoat,material.clearcoat)
  material.clearcoatRoughness=Math.max(satin.clearcoatRoughness,material.clearcoatRoughness)
 }
}

function surface(m,color,metalness,roughness){
 m.color.set(color)
 m.metalness=metalness
 m.roughness=roughness
 m.envMapIntensity=.68
 if(m.isMeshPhysicalMaterial)m.clearcoat=0
}

export function refineTrim(m,id){
 const name=m.name
 if(/^glass[1]?_lambo|^d_glass$|^glass$|^WINDOW_EXT$/.test(name)){
  surface(m,0x0b1825,.18,.16)
  m.transparent=true
  // The V12 Vision GT canopy is clear, so its driver shows through.
  m.opacity=/lambo/.test(name)?.14:name==='glass'?.38:.78
  m.forceSinglePass=true
  m.depthWrite=false
  m.envMapIntensity=.48
 }else if(/^rim_|^material$|^chrome$/.test(name)&&id==='dodge-srt-tomahawk'){
  surface(m,0x595d66,.84,.315)
 }else if(name==='Rim_3'||name==='material_37'){
  surface(m,name==='Rim_3'?0x373940:0x791320,.62,.32)

 }else if(/^(Body_carbon|Carbon\.001|carbon$|EXT_Chassis|barbon_lambo|black_shiny)/.test(name)){
  surface(m,0x1a1c20,.23,name==='black_shiny'?.23:.44)
 }else if(name==='Wheel1A'){
  surface(m,0x17161a,.02,.8)
 }
}

// Bake long softboxes once. No extra lights or reflection passes during racing.
export function studioEnvironment(pm){
 const studio=new T.Scene()
 studio.background=new T.Color(0x232735)
 const plane=new T.PlaneGeometry(1,1)
 function panel(x,y,z,w,h,tint,intensity,roll=0){
  const material=new T.MeshBasicMaterial({color:new T.Color(tint).multiplyScalar(intensity),toneMapped:false})
  const mesh=new T.Mesh(plane,material)
  mesh.position.set(x,y,z)
  mesh.lookAt(0,0,0)
  mesh.rotateZ(roll)
  mesh.scale.set(w,h,1)
  studio.add(mesh)
 }
 panel(-4,5,2,11,2.6,0xfff5e7,4.2,-.12)
 panel(4,3,-3,12,1.4,0xb6d4ff,5,.05)
 panel(0,6,-2,9,5,0xe6ecff,1.55)
 panel(-6,.8,-3,10,.42,0xfbc5a0,2.6)
 panel(5,.45,3,9,.38,0xb3c9ff,2.1)
 panel(0,-5,0,20,18,0x696274,.46)
 const target=pm.fromScene(studio,.045)
 plane.dispose()
 for(const card of studio.children)card.material.dispose()
 return target
}
