// Drivers in suits and helmets, seated in every car.
// "Race Car Driver - Low Poly" by tomkart and "Racer Girl" by Peter_D (Sketchfab, CC BY 4.0).
// The male model is rigid parts: limbs are turned about their joints. The female model
// is skinned: her bones are aimed into a seated, hands-on-wheel pose.
import * as T from 'three'
import {cars} from './cars.js'
import {GLTFLoader} from './GLTFLoader.js'
import {MeshoptDecoder} from './meshopt_decoder.module.js'
import {clone as cloneSkinned} from './SkeletonUtils.js'

const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
const load=url=>new Promise((ok,fail)=>loader.load(url,g=>ok(g.scene),undefined,fail))
const v=(x,y,z)=>new T.Vector3(x,y,z)

function turn(geometries,pivot,q){
 for(const g of geometries){g.translate(-pivot.x,-pivot.y,-pivot.z);g.applyQuaternion(q);g.translate(pivot.x,pivot.y,pivot.z)}
}
// Male: bake every part into model space and hide the legs (they sit in the footwell).
// Each arm becomes a shoulder joint holding the upper arm and an elbow joint holding the
// forearm and glove, so the hands can follow the steering wheel every frame.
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
  // Face, helmet, visor and neck brace: hidden in the first-person view.
  if(/face|hele?mt|helmet|hans/i.test(o.material.name))o.userData.head=true
  root.add(o)
 }
 for(const side of [1,-1]){
  const arm=root.children.filter(o=>o.isMesh&&Math.sign(o.userData.c.x)===side&&Math.abs(o.userData.c.x)>.25&&o.userData.c.y<1.4)
  const upper=arm.filter(o=>o.userData.c.y>=.7),lower=arm.filter(o=>o.userData.c.y<.7)
  const shoulder=v(.36*side,1.3,.17),elbow=v(.75*side,.55,.16),grip=v(.97*side,.02,.24)
  const S=new T.Group(),E=new T.Group(),G=new T.Object3D()
  S.name='armS'+side;E.name='armE'+side;G.name='armG'+side
  S.position.copy(shoulder);E.position.copy(elbow).sub(shoulder);G.position.copy(grip).sub(elbow)
  root.add(S);S.add(E);E.add(G)
  for(const o of upper){o.geometry.translate(-shoulder.x,-shoulder.y,-shoulder.z);S.add(o)}
  for(const o of lower){o.geometry.translate(-elbow.x,-elbow.y,-elbow.z);E.add(o)}
 }
 root.traverse(o=>{if(o.isMesh)o.geometry.computeBoundingSphere()})
 return {root,hip:v(0,0,.15),forward:1,head:v(0,1.77,.28),headTop:v(0,2.12,.28),
  arms:[1,-1].map(s=>({shoulder:'armS'+s,elbow:'armE'+s,hand:'armG'+s}))}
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
 const name=n=>bones[n].name
 const top=new T.Box3();scene.traverse(o=>{if(o.isSkinnedMesh){o.computeBoundingBox();top.union(o.boundingBox.clone().applyMatrix4(o.matrixWorld))}})
 return {root:scene,hip,forward,skinned:true,headBone:name('Head'),headTop:v(0,top.max.y,P('Head').z),
  legs:['L','R'].map(s=>({thigh:name(s+' Thigh'),calf:name(s+' Calf'),foot:name(s+' Foot')})),
  arms:['L','R'].map(s=>({shoulder:name(s+' UpperArm'),elbow:name(s+' Forearm'),hand:name(s+' Hand'),finger:name(s+' Finger2')}))}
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
const seatX={'lamborghini-v12-vision':0,'ferrari-vision-gt':0,'dodge-srt-tomahawk':0,'ferrari-499p':-.17,
 'kralzfiller-gtr':-.3,'bugatti-bolide':-.4,'bugatti-chiron':-.33,'porsche-mission':-.32}
function findSeat(car,b,wheelX,wheelZ){
 const ray=new T.Raycaster(),meshes=[]
 car.obj.updateMatrixWorld(true)
 car.obj.traverse(o=>{if(o.isMesh&&o.visible)meshes.push(o)})
 const open=(b.feel?.mass||1500)<900,len=b.h*2
 // Where the driver sits across the car, read from top-down cutaways of every model:
 // most are left-hand-drive two-seaters; a few are single-seaters.
 const id=cars[b.id]?.[0]
 const x=open?0:seatX[id]??wheelX??-.36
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
 // With the car's own wheel known, the hip sits a natural reach behind it.
 if(wheelZ!==undefined&&Math.abs((wheelX??x)-x)<.12){const z=wheelZ+.62,roof=cast(W(x,.42,z),dirW(0,1,0),2);if(roof&&roof.y<1.6)best={z,roof:roof.y}}
 const from=xx=>cast(W(xx,Math.min(best.roof-.05,1.1),best.z),dirW(0,-1,0),1.2)
 const seat=from(x)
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

// A sports steering wheel: leather rim, three spokes, a hub, a column and a top marker.
// It sits in a group whose +z faces the driver; the inner "spin" group turns with the steering.
let wheelMats=null
function makeWheel(R){
 wheelMats??={rim:new T.MeshStandardMaterial({color:0x141518,roughness:.7,metalness:.02}),
  metal:new T.MeshStandardMaterial({color:0x3a3d45,roughness:.3,metalness:.85}),
  mark:new T.MeshStandardMaterial({color:0xd4ff36,roughness:.5,emissive:0x2c3600})}
 const t=R*.12,spin=new T.Group(),group=new T.Group()
 spin.add(new T.Mesh(new T.TorusGeometry(R,t,10,44),wheelMats.rim))
 const mark=new T.Mesh(new T.TorusGeometry(R,t*1.08,10,4,.2),wheelMats.mark);mark.rotation.z=Math.PI/2-.1;spin.add(mark)
 for(const a of [0,Math.PI,-Math.PI/2]){
  const spoke=new T.Mesh(new T.BoxGeometry(R*.78,t*1.5,t*.8),wheelMats.metal)
  spoke.position.set(Math.cos(a)*R*.52,Math.sin(a)*R*.52,-t*.35);spoke.rotation.z=a;spin.add(spoke)
 }
 const hub=new T.Mesh(new T.CylinderGeometry(R*.3,R*.34,t*2.6,20),wheelMats.metal);hub.rotation.x=Math.PI/2;hub.position.z=-t*.7;spin.add(hub)
 const column=new T.Mesh(new T.CylinderGeometry(t*1.1,t*1.4,R*1.8,12),wheelMats.rim);column.rotation.x=Math.PI/2;column.position.z=-t*1.5-R*.9
 group.add(spin,column)
 group.traverse(o=>{if(o.isMesh){o.castShadow=false;o.userData.driver=true}})
 return {group,spin}
}

// The car's own steering wheel, found by name; ours takes its place and turns.
const steerName=/steer|(^|[\s_|])sw_|lenkrad|volant/i,notWheel=/box|column|rack|knuckle|arm|link/i
function ownWheel(car,group){
 const found=[],box=new T.Box3()
 car.obj.updateMatrixWorld(true)
 car.obj.traverse(o=>{
  if(!o.isMesh||!o.visible)return
  const names=[o.name,o.parent?.name,...(Array.isArray(o.material)?o.material:[o.material]).map(m=>m?.name)].filter(Boolean).join(' ')
  if(steerName.test(names)&&!notWheel.test(names)){found.push(o);box.union(new T.Box3().setFromObject(o))}
 })
 if(!found.length)return null
 const inv=group.matrixWorld.clone().invert()
 const local=box.clone().applyMatrix4(inv),size=local.getSize(new T.Vector3())
 if(Math.max(size.x,size.y)>.6||Math.max(size.x,size.y)<.15)return null
 return {meshes:found,center:local.getCenter(new T.Vector3()),R:Math.min(.2,Math.max(.13,Math.max(size.x,size.y)*.46))}
}

// Two-bone reach: where the elbow goes so the hand lands on the target.
function elbowAt(S,G,a,b,pole){
 const d=G.clone().sub(S),n=d.clone().normalize()
 const L=Math.min(Math.max(d.length(),Math.abs(a-b)+1e-3),(a+b)*.999)
 const x=(a*a-b*b+L*L)/(2*L),h=Math.sqrt(Math.max(0,a*a-x*x))
 const p=pole.clone().addScaledVector(n,-pole.dot(n)).normalize()
 return S.clone().addScaledVector(n,x).addScaledVector(p,h)
}

const W=new T.Vector3(),W2=new T.Vector3(),Q=new T.Quaternion()
export function seatDriver(templates,rig,b,female){
 const t=templates[female?1:0]
 // The car's own steering wheel, when the model names it, says which seat is the driver's.
 rig.group.updateMatrixWorld(true)
 const own=ownWheel(rig.car,rig.group)
 const seat=findSeat(rig.car,b,own&&Math.abs(own.center.x)<.6?own.center.x:undefined,own&&Math.abs(own.center.x)<.6?own.center.z:undefined),size=measure(t)
 // Never place a driver from bad measurements: a non-finite seat or size skips this car.
 if(![seat.x,seat.z,seat.seat,seat.roof,size.top].every(Number.isFinite)||size.top<=0)return null
 const body=t.skinned?cloneSkinned(t.root):t.root.clone()
 const hue=b.i?hues[b.i%hues.length]:0
 body.traverse(o=>{if(o.isMesh){o.material=tint(o.material,hue);o.castShadow=false;o.frustumCulled=!o.isSkinnedMesh}})
 // Real size for everyone: about 0.9 m from hip to helmet top seated, a little less for the
 // woman. A low roof reclines the seat back instead of shrinking the driver.
 const tall=female?.85:.9,scale=tall/size.top
 const room=seat.roof-seat.seat-.06
 const recline=seat.open?.62:Math.min(.62,Math.max(.22,Math.acos(Math.min(1,Math.max(.55,room/tall)))))
 const holder=new T.Group()
 holder.add(body)
 body.position.copy(t.hip).multiplyScalar(-1)
 holder.scale.setScalar(scale)
 // Model forward is +z or -z; the car's forward is -z. Then lean back about the hip.
 holder.userData.driver=true
 rig.group.add(holder)
 // Reclining swings the head back; slide the hip forward so the head stays under the roof.
 const place=(r,drop)=>{
  holder.rotation.set(r,t.forward>0?Math.PI:0,0)
  holder.position.set(seat.x,seat.seat+.03-drop,seat.z-Math.sin(r)*tall*.45)
  holder.updateMatrixWorld(true)
 }
 // The helmet must stay inside: if it touches the roof or canopy, lie back further, then
 // sink the seat a little.
 const meshes=[];rig.car.obj.traverse(o=>{if(o.isMesh&&o.visible)meshes.push(o)})
 const ray=new T.Raycaster(),down=new T.Vector3(0,-1,0)
 const clear=()=>{
  const top=body.localToWorld(t.headTop.clone())
  // Never above the roof line measured over the seat.
  if(rig.group.worldToLocal(top.clone()).y>seat.roof-.03)return false
  for(const dz of [-.1,0]){
   const p=top.clone().add(new T.Vector3(0,0,dz).transformDirection(rig.group.matrixWorld))
   ray.set(p.clone().addScaledVector(down,-2),down);ray.far=2.3
   const roof=ray.intersectObjects(meshes,false).filter(h=>h.point.y>p.y-.12&&h.point.y<p.y+.4).pop()
   if(roof&&roof.point.y<p.y+.025)return false
  }
  return true
 }
 let r=recline,drop=seat.open?.08:0
 place(r,drop)
 if(!seat.open){
  while(!clear()&&r<.86){r+=.06;place(r,drop)}
  while(!clear()&&drop<.15){drop+=.03;place(r,drop)}
 }
 // Legs run forward into the footwell whatever the seat angle.
 if(t.legs){
  const fwd=new T.Vector3(0,0,-1).transformDirection(rig.group.matrixWorld),dn=new T.Vector3(0,-1,0)
  for(const l of t.legs){
   const th=body.getObjectByName(l.thigh),ca=body.getObjectByName(l.calf),fo=body.getObjectByName(l.foot)
   aim(th,ca,fwd.clone().addScaledVector(dn,.1))
   aim(ca,fo,fwd.clone().multiplyScalar(.9).addScaledVector(dn,.42))
  }
 }
 try{fitWheel(rig,t,body,holder,seat,female)}catch(e){console.warn('wheel',e)}
 return holder
}

function fitWheel(rig,t,body,holder,seat,female){
 const group=rig.group
 group.updateMatrixWorld(true)
 const toLocal=p=>group.worldToLocal(p.clone())
 const arms=t.arms.map(a=>{
  const S=body.getObjectByName(a.shoulder),E=body.getObjectByName(a.elbow),H=body.getObjectByName(a.hand)
  const s=S.getWorldPosition(new T.Vector3()),e=E.getWorldPosition(new T.Vector3()),h=H.getWorldPosition(new T.Vector3())
  let palm=0
  if(a.finger){const f=body.getObjectByName(a.finger).getWorldPosition(new T.Vector3());palm=f.distanceTo(h)*.55}
  return {S,E,H,a:s.distanceTo(e),b:e.distanceTo(h),palm,restS:S.quaternion.clone(),restE:E.quaternion.clone(),restH:H.quaternion.clone(),local:toLocal(s)}
 })
 const mid=arms[0].local.clone().add(arms[1].local).multiplyScalar(.5)
 const reach=Math.min(...arms.map(a=>a.a+a.b+a.palm))
 for(const a of arms)a.side=Math.sign(a.local.x-mid.x)||1
 // Default place: in front of the chest, slightly low, at a comfortable bend of the elbows.
 let R=seat.open?.135:.175
 const center=mid.clone().addScaledVector(new T.Vector3(0,-.45,-1).normalize(),reach*.78)
 center.x=mid.x;center.y=Math.max(center.y,seat.seat+.26)
 const own=seat.open?null:ownWheel(rig.car,group)
 rig.cockpit={hidden:[]}
 if(own){
  const d=own.center.distanceTo(mid)
  // The car's own wheel always goes; ours takes its place when it sits in front of the driver.
  for(const m of own.meshes){m.visible=false;rig.cockpit.hidden.push(m)}
  if(d>reach*.45&&d<reach*1.02&&Math.abs(own.center.x-mid.x)<.2){center.copy(own.center);R=own.R}
 }else{
  // Models often merge the wheel into the dashboard. Look from the chest towards the wheel
  // and cover whatever is hit first (the car's own hub) with ours.
  const meshes=[];rig.car.obj.traverse(o=>{if(o.isMesh&&o.visible)meshes.push(o)})
  const dir=new T.Vector3(0,-.42,-1).normalize(),from=group.localToWorld(mid.clone())
  const ray=new T.Raycaster(from,dir.clone().transformDirection(group.matrixWorld),.2,reach*1.05)
  const hit=ray.intersectObjects(meshes,false)[0]
  if(hit){
   const p=group.worldToLocal(hit.point.clone()).addScaledVector(dir,-.035)
   if(p.distanceTo(mid)>reach*.5&&p.y>seat.seat+.18){center.copy(p);center.x=mid.x;R=seat.open?.135:.185}
  }
 }
 // The eye: just in front of the helmet centre. A reclined driver looks out from higher up,
 // close under the roof, and the wheel stays below the line of sight.
 let head
 if(t.headBone){const hb=body.getObjectByName(t.headBone);head=toLocal(hb.getWorldPosition(new T.Vector3())).add(new T.Vector3(0,.1,0));rig.headBone=hb}
 else head=toLocal(body.localToWorld(t.head.clone()))
 const eye=head.add(new T.Vector3(0,female?-.01:-.05,female?-.25:-.15))
 {
  const meshes=[];rig.car.obj.traverse(o=>{if(o.isMesh&&o.visible)meshes.push(o)})
  const up=new T.Vector3(0,1,0).transformDirection(group.matrixWorld)
  const hit=new T.Raycaster(group.localToWorld(eye.clone()),up,0,.8).intersectObjects(meshes,false)[0]
  const roof=hit?toLocal(hit.point).y:eye.y+.3
  eye.y=Math.max(eye.y,Math.min(roof-.1,eye.y+.16))
  if(seat.open)eye.y+=.04
 }
 center.y=Math.min(center.y,eye.y-.13-R)
 // The car's own rear-view mirror: ours goes exactly over it, so nothing new blocks the road.
 let mirror=new T.Vector3(0,eye.y+.13,eye.z-.55)
 {
  const meshes=[];rig.car.obj.traverse(o=>{if(o.isMesh&&o.visible)meshes.push(o)})
  // A fan of rays up the windscreen: the mirror is the nearest thing there, nearer than glass or roof.
  const from=group.localToWorld(eye.clone()),ray=new T.Raycaster()
  let best=null
  for(const dy of [.1,.07,.04,.01,-.02])for(const dx of [0,.5,1]){
   const to=group.localToWorld(new T.Vector3(eye.x*(1-dx),eye.y+dy,eye.z-.55))
   ray.set(from,to.sub(from).normalize());ray.near=.2;ray.far=.85
   const h=ray.intersectObjects(meshes,false)[0]
   if(h&&(!best||h.distance<best.distance))best=h
  }
  if(best){const p=toLocal(best.point),e=eye.clone();mirror=p.add(e.sub(p).normalize().multiplyScalar(.03))}
 }
 const wheel=makeWheel(R)
 const toDriver=mid.clone().sub(center).normalize()
 const n=toDriver.lerp(new T.Vector3(0,.42,1).normalize(),.5).normalize()
 wheel.group.position.copy(center)
 wheel.group.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),n)
 group.add(wheel.group)
 rig.cockpit={holder,body,wheel,R,arms,eye,mirror,female,open:!!seat.open,steer:0,hidden:rig.cockpit.hidden}
 updateDriver(rig,0)
}

// Every frame: turn the wheel and put both hands back on the rim.
export function updateDriver(rig,steer){
 const c=rig.cockpit;if(!c)return
 c.wheel.spin.rotation.z=-steer*1.75
 rig.group.updateWorldMatrix(true,false)
 c.wheel.group.updateWorldMatrix(false,true)
 rig.group.getWorldQuaternion(Q)
 for(const a of c.arms){
  a.S.quaternion.copy(a.restS);a.E.quaternion.copy(a.restE);a.H.quaternion.copy(a.restH)
  a.S.updateWorldMatrix(true,true)
  const S=a.S.getWorldPosition(W)
  // Right hand at a quarter past (3 o'clock), left at a quarter to (9), slightly high.
  const ang=a.side>0?.2:Math.PI-.2
  const G=c.wheel.spin.localToWorld(W2.set(Math.cos(ang)*c.R,Math.sin(ang)*c.R,c.R*.1))
  if(a.palm)G.addScaledVector(G.clone().sub(S).normalize(),-a.palm)
  const pole=new T.Vector3(a.side,-1.2,.4).normalize().applyQuaternion(Q)
  const E=elbowAt(S.clone(),G.clone(),a.a,a.b,pole)
  aim(a.S,a.E,E.clone().sub(S))
  aim(a.E,a.H,G.clone().sub(E))
 }
}

// First person: hide the driver's own head so the camera can sit inside the helmet.
export function firstPerson(rig,on){
 const c=rig.cockpit;if(!c)return
 if(rig.headBone)rig.headBone.scale.setScalar(on?1e-3:1)
 else c.body.traverse(o=>{if(o.userData.head)o.visible=!on})
}
