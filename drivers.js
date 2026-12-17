// Drivers in suits and helmets, seated in every car.
// "Race Car Driver - Low Poly" by tomkart and "Racer Girl" by Peter_D (Sketchfab, CC BY 4.0).
// The male model is rigid parts: limbs are turned about their joints. The female model
// is skinned: her bones are aimed into a seated, hands-on-wheel pose.
import * as T from 'three'
import {GLTFLoader} from './GLTFLoader.js'
import {MeshoptDecoder} from './meshopt_decoder.module.js'
import {clone as cloneSkinned} from './SkeletonUtils.js'
import {mergeGeometries} from './BufferGeometryUtils.js'

const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
const load=url=>new Promise((ok,fail)=>loader.load(url,g=>ok(g.scene),undefined,fail))
const v=(x,y,z)=>new T.Vector3(x,y,z)

function turn(geometries,pivot,q){
 for(const g of geometries){g.translate(-pivot.x,-pivot.y,-pivot.z);g.applyQuaternion(q);g.translate(pivot.x,pivot.y,pivot.z)}
}
// Male: bake every part into model space, hide the legs (they sit in the footwell),
// then swing each arm forward onto the wheel about shoulder and elbow.
function poseMale(scene){
 scene.updateMatrixWorld(true)
 const parts=[]
 // Compressed meshes store positions as normalised integers; baking would clamp them, so
 // expand to floats first.
 const floats=g=>{for(const name of Object.keys(g.attributes)){const a=g.attributes[name];if(a.array instanceof Float32Array&&!a.normalized&&!a.isInterleavedBufferAttribute)continue
  const f=new Float32Array(a.count*a.itemSize);for(let i=0;i<a.count;i++)for(let k=0;k<a.itemSize;k++)f[i*a.itemSize+k]=a.getComponent(i,k)
  g.setAttribute(name,new T.BufferAttribute(f,a.itemSize))};return g}
 scene.traverse(o=>{if(o.isMesh){o.geometry=floats(o.geometry.clone());o.geometry.applyMatrix4(o.matrixWorld);parts.push(o)}})
 for(const o of parts){o.position.set(0,0,0);o.rotation.set(0,0,0);o.scale.set(1,1,1);o.updateMatrix()}
 const root=new T.Group()
 for(const o of parts){
  o.removeFromParent();o.geometry.computeBoundingBox()
  const c=o.geometry.boundingBox.getCenter(new T.Vector3())
  o.userData.c=c
  if(c.y<-.3)continue
  root.add(o)
 }
 for(const side of [1,-1]){
  const arm=root.children.filter(o=>Math.sign(o.userData.c.x)===side&&Math.abs(o.userData.c.x)>.25&&o.userData.c.y<1.4)
  const upper=arm.filter(o=>o.userData.c.y>=.7),fore=arm.filter(o=>o.userData.c.y<.7&&!/glove/i.test(o.material.name)),hand=arm.filter(o=>/glove/i.test(o.material.name))
  const shoulder=v(.36*side,1.3,.17),elbow=v(.75*side,.55,.16),wrist=v(.93*side,.28,.2)
  const q1=new T.Quaternion().setFromUnitVectors(elbow.clone().sub(shoulder).normalize(),v(-.16*side,-.55,.82).normalize())
  turn([...upper,...fore,...hand].map(o=>o.geometry),shoulder,q1)
  const elbow2=elbow.clone().sub(shoulder).applyQuaternion(q1).add(shoulder)
  const foreDir=wrist.clone().sub(elbow).applyQuaternion(q1).normalize()
  const q2=new T.Quaternion().setFromUnitVectors(foreDir,v(-.32*side,.22,.92).normalize())
  turn([...fore,...hand].map(o=>o.geometry),elbow2,q2)
 }
 for(const o of root.children)o.geometry.computeBoundingSphere()
 return {root,hip:v(0,0,.15),forward:1}
}
// Female: aim each bone at a direction in model space, keeping the rest of the chain attached.
function aim(bone,child,dir){
 bone.updateWorldMatrix(true,true)
 const a=bone.getWorldPosition(new T.Vector3()),b=child.getWorldPosition(new T.Vector3())
 const q=new T.Quaternion().setFromUnitVectors(b.sub(a).normalize(),dir.clone().normalize())
 const parent=bone.parent.getWorldQuaternion(new T.Quaternion())
 bone.quaternion.premultiply(parent.clone().invert().multiply(q).multiply(parent))
 bone.updateWorldMatrix(false,true)
}
function poseFemale(scene){
 scene.updateMatrixWorld(true)
 const bones={}
 scene.traverse(o=>{if(o.isBone)bones[o.name.replace(/_\d+$/,'').replace(/^Bip001[ _]?/,'').replace(/_/g,' ')]=o})
 const P=n=>bones[n].getWorldPosition(new T.Vector3())
 const fwd=P('L Toe0').sub(P('L Foot')).setY(0).normalize(),up=v(0,1,0)
 for(const [s,side] of [['L',1],['R',-1]]){
  const lateral=new T.Vector3().crossVectors(up,fwd).multiplyScalar(side)
  aim(bones[s+' Thigh'],bones[s+' Calf'],fwd.clone().addScaledVector(up,.12).addScaledVector(lateral,.08))
  aim(bones[s+' Calf'],bones[s+' Foot'],up.clone().multiplyScalar(-.55).addScaledVector(fwd,.85))
  aim(bones[s+' UpperArm'],bones[s+' Forearm'],fwd.clone().multiplyScalar(.75).addScaledVector(up,-.55).addScaledVector(lateral,-.12))
  aim(bones[s+' Forearm'],bones[s+' Hand'],fwd.clone().multiplyScalar(.9).addScaledVector(up,.22).addScaledVector(lateral,-.3))
 }
 scene.updateMatrixWorld(true)
 const hip=P('Pelvis'),forward=Math.sign(fwd.z)||1
 return {root:scene,hip,forward,skinned:true}
}

let ready=null
export function driversReady(){
 return ready??=Promise.all([load('tour/driver_m.glb').then(poseMale),load('tour/driver_f.glb').then(poseFemale)])
}

// Seated height: hip to helmet top of the posed template.
function measure(t){
 const box=new T.Box3()
 t.root.updateMatrixWorld(true)
 t.root.traverse(o=>{
  if(!o.isMesh)return
  if(o.isSkinnedMesh){o.computeBoundingBox();box.union(o.boundingBox.clone().applyMatrix4(o.matrixWorld))}
  else box.union(new T.Box3().setFromObject(o))
 })
 return {top:box.max.y-t.hip.y}
}

// Find the seat: the roof's underside (closed cars) or the cockpit opening (open cars).
function findSeat(car,b){
 const ray=new T.Raycaster(),meshes=[]
 car.obj.updateMatrixWorld(true)
 car.obj.traverse(o=>{if(o.isMesh&&o.visible)meshes.push(o)})
 const open=(b.feel?.mass||1500)<900,len=b.h*2;let x=open?0:-.36
 const inv=new T.Matrix4().copy(car.obj.parent?car.obj.parent.matrixWorld:new T.Matrix4()).invert()
 const local=p=>p.applyMatrix4(inv)
 const cast=(o,d,far=4)=>{ray.set(o,d);ray.far=far;const h=ray.intersectObjects(meshes,false)[0];return h?local(h.point.clone()):null}
 const base=car.obj.parent?car.obj.parent.matrixWorld:new T.Matrix4()
 const W=(x,y,z)=>new T.Vector3(x,y,z).applyMatrix4(base)
 const dirW=(x,y,z)=>new T.Vector3(x,y,z).transformDirection(base)
 let best=null
 // Formula cars have no roof, only the halo bar, which must not count as one.
 for(let z=-.3*len;z<=.25*len&&!open;z+=len/24){
  const roof=cast(W(x,.42,z),dirW(0,1,0),2)
  if(roof&&roof.y<1.6&&(!best||roof.y>best.roof))best={z,roof:roof.y}
 }
 if(!best){
  // Open cockpit: the run of lowest surface along the car; the driver sits at its rear end,
  // reclined, with the legs running forward under the nose.
  const prof=[]
  for(let z=-.35*len;z<=.25*len;z+=len/40){const s=cast(W(x,3,z),dirW(0,-1,0),3.2);if(s)prof.push({z,y:s.y})}
  if(!prof.length)return {x,z:0,seat:.3,roof:1.15,open:true}
  const min=Math.min(...prof.map(p=>p.y)),run=prof.filter(p=>p.y<min+.12)
  const back=run.length?Math.max(...run.map(p=>p.z)):0
  return {x,z:back-.12,seat:Math.max(.12,min-.22),roof:min-.22+.88,open:true}
 }
 const from=xx=>cast(W(xx,Math.min(best.roof-.05,1.1),best.z),dirW(0,-1,0),1.2)
 let seat=from(x)
 // A centre-seat car has its cushion on the middle line and only floor at the left-hand spot.
 const mid=from(0),right=from(-x)
 // Centre seat only when the middle cushion stands above BOTH side spots (a two-seater is symmetric).
 const side=Math.max(seat?seat.y:-9,right?right.y:-9),rise=mid?mid.y-side:0
 if(mid&&!open&&rise>.08&&rise<.35&&mid.y<.7){seat=mid;x=0;best.z-=.2
  // Canopy height over the middle line (the left-hand roof scan can hit a low side rail).
  const top=cast(W(0,2.5,best.z),dirW(0,-1,0),2.5);if(top&&top.y<1.6&&top.y>best.roof)best.roof=top.y}
 return {x,z:best.z,seat:Math.max(.12,seat?seat.y:.3),roof:best.roof}
}

// Suit colour per rival: shift saturated reds to another hue, everything else untouched.
const hues=[0,.58,.33,.12,.78,.5,.9,.2]
function tint(material,hue){
 if(!hue)return material
 const m=material.clone()
 m.onBeforeCompile=s=>{
  s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
   {vec3 c=diffuseColor.rgb;float mx=max(c.r,max(c.g,c.b)),mn=min(c.r,min(c.g,c.b)),sat=(mx-mn)/(mx+1e-4);
   if(sat>.35&&c.r>=mx-1e-4&&c.r>c.b*1.3){
    float k=${hue.toFixed(3)}*6.2831853,cs=cos(k),sn=sin(k);
    mat3 r=mat3(.299+.701*cs+.168*sn,.299-.299*cs-.328*sn,.299-.3*cs+1.25*sn,.587-.587*cs+.33*sn,.587+.413*cs+.035*sn,.587-.588*cs-1.05*sn,.114-.114*cs-.497*sn,.114-.114*cs+.292*sn,.114+.886*cs-.203*sn);
    diffuseColor.rgb=clamp(r*c,0.,1.);}}`)
 }
 m.customProgramCacheKey=()=>'suit'+hue
 return m
}

// The same driver as one small mesh with a flat colour per part, for cars further away. Man or woman, at that
// size only the helmet and suit show.
let figure=null
function figureParts(t){
 const context=Object.assign(document.createElement('canvas'),{width:1,height:1}).getContext('2d',{willReadFrequently:true}),mean=new Map()
 return t.root.children.filter(o=>o.isMesh).map(o=>{
  const m=o.material
  if(!mean.has(m)){
   const c=m.color.clone()
   try{context.drawImage(m.map.image,0,0,1,1);const [r,g,b]=context.getImageData(0,0,1,1).data;c.multiply(new T.Color().setRGB(r/255,g/255,b/255,T.SRGBColorSpace))}catch{}
   mean.set(m,c)
  }
  const g=o.geometry.index?o.geometry.toNonIndexed():o.geometry,out=new T.BufferGeometry()
  out.setAttribute('position',g.attributes.position);out.setAttribute('normal',g.attributes.normal)
  return {g:out,c:mean.get(m)}
 })
}
const figureMaterial=new T.MeshStandardMaterial({vertexColors:true,roughness:.7})
export function seatFigure(templates,rig,b){
 const t=templates[0];if(!rig.seat)return null
 figure??=figureParts(t)
 const hue=b.i?hues[b.i%hues.length]:0,hsl={}
 const g=mergeGeometries(figure.map(({g,c})=>{
  const tone=c.clone(),n=g.attributes.position.count,a=new Float32Array(n*3);tone.getHSL(hsl)
  if(hue&&hsl.s>.35&&(hsl.h<.08||hsl.h>.92))tone.setHSL((hsl.h+hue)%1,hsl.s,hsl.l)
  for(let i=0;i<n;i++)tone.toArray(a,i*3)
  const part=g.clone();part.setAttribute('color',new T.BufferAttribute(a,3));return part
 }))
 const mesh=new T.Mesh(g,figureMaterial);mesh.visible=false
 return mount(mesh,t,measure(t),rig.seat,rig)
}
export function seatDriver(templates,rig,b,female){
 const t=templates[female?1:0]
 const seat=findSeat(rig.car,b),size=measure(t)
 // Never place a driver from bad measurements: a non-finite seat or size skips this car.
 if(![seat.x,seat.z,seat.seat,seat.roof,size.top].every(Number.isFinite)||size.top<=0)return null
 const body=t.skinned?cloneSkinned(t.root):t.root.clone()
 const hue=b.i?hues[b.i%hues.length]:0
 rig.seat=seat
 body.traverse(o=>{if(o.isMesh){o.material=tint(o.material,hue);o.castShadow=false;o.frustumCulled=!o.isSkinnedMesh}})
 return mount(body,t,size,seat,rig)
}
function mount(body,t,size,seat,rig){
 // Real seated height is about 0.92 m; shrink further only if the roof is lower.
 const room=seat.roof-seat.seat-.1
 const scale=Math.max(.2,Math.min(.92,room))/size.top
 const holder=new T.Group()
 holder.add(body)
 body.position.copy(t.hip).multiplyScalar(-1)
 holder.scale.setScalar(scale)
 // Model forward is +z or -z; the car's forward is -z.
 holder.rotation.y=t.forward>0?Math.PI:0
 holder.position.set(seat.x,seat.seat+.03,seat.z)
 holder.userData.driver=true
 rig.group.add(holder)
 return holder
}
