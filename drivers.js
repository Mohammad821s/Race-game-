// Drivers in suits and helmets, seated in every car with both hands on the turning steering wheel.
// "Race Car Driver - Low Poly" by tomkart and "Racer Girl" by Peter_D (Sketchfab, CC BY 4.0).
// Where each car's driver sits, leans and puts the feet is saved in seats.js, per car and per driver.
// The female model comes with bones. The male one is loose parts, so it gets a small skeleton here. From
// there both are posed the same way: legs once, arms every frame from shoulder to the rim (two-bone IK).
import * as T from 'three'
import {GLTFLoader} from './GLTFLoader.js'
import {MeshoptDecoder} from './meshopt_decoder.module.js'
import {clone as cloneSkinned} from './SkeletonUtils.js'
import {mergeGeometries} from './BufferGeometryUtils.js'
import {seatOf} from './seats.js'

const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
const load=url=>new Promise((ok,fail)=>loader.load(url,g=>ok(g.scene),undefined,fail))
const v=(x,y,z)=>new T.Vector3(x,y,z),rad=Math.PI/180
const ramp=(a,b,x)=>T.MathUtils.smoothstep(x,a,b)

// ---- the two templates ------------------------------------------------------
// Both face +z with the arms hanging, left side at +x. parts: bone, its joint, the joint it points at and, for the
// hands, the middle of the closed fist. unit: metres per model unit.
const MALE={chest:v(0,.55,.2),head:v(0,1.5,.12),shoulder:v(.42,1.2,.16),elbow:v(.755,.54,.16),wrist:v(.905,.14,.23),
 hold:v(1.02,-.17,.235),hip:v(.23,-.22,.2),knee:v(.255,-1.07,.16),ankle:v(.28,-1.98,.1),toe:v(.31,-2.12,.5)}
const side=(p,s)=>v(p.x*s,p.y,p.z)

function rigMale(scene){
 scene.updateMatrixWorld(true)
 const root=new T.Group(),bones={},list=[]
 const joint=(name,at,parent)=>{const b=new T.Bone();b.name=name;b.userData.at=at;b.position.copy(at);if(parent){b.position.sub(parent.userData.at);parent.add(b)}else root.add(b);bones[name]=b;list.push(b);return b}
 const pelvis=joint('pelvis',v(0,-.22,.2)),chest=joint('chest',MALE.chest,pelvis);joint('head',MALE.head,chest)
 for(const [n,s] of [['L',1],['R',-1]]){
  const up=joint(n+'upper',side(MALE.shoulder,s),chest),fore=joint(n+'fore',side(MALE.elbow,s),up);joint(n+'hand',side(MALE.wrist,s),fore)
  const th=joint(n+'thigh',side(MALE.hip,s),pelvis),calf=joint(n+'calf',side(MALE.knee,s),th);joint(n+'foot',side(MALE.ankle,s),calf)
 }
 root.updateMatrixWorld(true)
 const index=n=>list.indexOf(bones[n])
 // How much of a point follows the next bone along, from the joint between them.
 const past=(p,j,next,a,b)=>ramp(a,b,p.clone().sub(j).dot(next.clone().sub(j).normalize()))
 const groups=new Map(),p=v(0,0,0)
 scene.traverse(o=>{
  if(!o.isMesh)return
  const from=o.geometry.index?o.geometry.toNonIndexed():o.geometry,g=new T.BufferGeometry(),n=from.attributes.position.count
  for(const name of ['position','normal','uv']){
   // Packed meshes store small integers: unpack them before anything moves.
   const a=from.attributes[name],out=new Float32Array(n*a.itemSize);for(let i=0;i<n;i++)for(let k=0;k<a.itemSize;k++)out[i*a.itemSize+k]=a.getComponent(i,k)
   g.setAttribute(name,new T.BufferAttribute(out,a.itemSize))
  }
  g.applyMatrix4(o.matrixWorld);g.computeBoundingBox()
  const c=g.boundingBox.getCenter(v(0,0,0)),name=o.material.name,s=Math.sign(c.x),S=s>0?'L':'R',J=k=>side(MALE[k],s)
  const ids=new Uint16Array(n*4),w=new Float32Array(n*4)
  for(let i=0;i<n;i++){
   p.fromBufferAttribute(g.attributes.position,i)
   let a,b,k=0
   if(/face|hel[em]/i.test(name))a='head'
   else if(/hans/i.test(name))a='chest'
   else if(/glove/i.test(name)){a=S+'fore';b=S+'hand';k=past(p,J('wrist'),J('hold'),-.1,.08)}
   else if(Math.abs(c.x)>.5){a=S+'upper';b=S+'fore';k=past(p,J('elbow'),J('wrist'),-.12,.12)}
   else if(c.y<-1.9)a=S+'foot'
   else if(c.y<-.35){a=S+'thigh';b=S+'calf';k=past(p,J('knee'),J('ankle'),-.12,.12)}
   else{a='pelvis';b='chest';k=ramp(.3,.85,p.y)}
   ids[i*4]=index(a);w[i*4]=1-k;if(b){ids[i*4+1]=index(b);w[i*4+1]=k}
  }
  g.setAttribute('skinIndex',new T.BufferAttribute(ids,4));g.setAttribute('skinWeight',new T.BufferAttribute(w,4))
  if(!groups.has(o.material))groups.set(o.material,[]);groups.get(o.material).push(g)
 })
 const skeleton=new T.Skeleton(list)
 for(const [m,gs] of groups){const mesh=new T.SkinnedMesh(mergeGeometries(gs),m);root.add(mesh);mesh.bind(skeleton,new T.Matrix4())}
 const arm=(n,s)=>({upper:n+'upper',fore:n+'fore',hand:n+'hand',at:['shoulder','elbow','wrist','hold'].map(k=>side(MALE[k],s))})
 const leg=(n,s)=>({thigh:n+'thigh',calf:n+'calf',foot:n+'foot',at:['hip','knee','ankle','toe'].map(k=>side(MALE[k],s))})
 return {root,unit:.405,hip:v(0,-.22,.2),pelvis:'pelvis',chest:'chest',head:'head',arms:[arm('L',1),arm('R',-1)],legs:[leg('L',1),leg('R',-1)]}
}
function rigFemale(scene){
 const root=new T.Group();root.add(scene);root.updateMatrixWorld(true)
 const bones={}
 scene.traverse(o=>{if(o.isBone)bones[o.name.replace(/_\d+$/,'').replace(/^Bip001[ _]?/,'').replace(/_/g,' ')]=o})
 const P=n=>bones[n].getWorldPosition(v(0,0,0)),N=n=>bones[n].name
 // Close the fingers around the rim.
 for(const [n,s] of [['L',1],['R',-1]])for(const f of [1,2,3,4])for(const [k,turn] of [['',48],['1',62],['2',40]]){
  const b=bones[n+' Finger'+f+k];if(!b)continue
  const q=b.parent.getWorldQuaternion(new T.Quaternion())
  b.quaternion.premultiply(q.clone().invert().multiply(new T.Quaternion().setFromAxisAngle(v(0,0,-s),turn*rad)).multiply(q))
  b.updateWorldMatrix(false,true)
 }
 const arm=(n,s)=>{const w=P(n+' Hand'),k=P(n+' Finger2').add(P(n+' Finger3')).multiplyScalar(.5);k.x-=s*.085;k.y-=.02;return {upper:N(n+' UpperArm'),fore:N(n+' Forearm'),hand:N(n+' Hand'),at:[P(n+' UpperArm'),P(n+' Forearm'),w,k]}}
 const leg=n=>({thigh:N(n+' Thigh'),calf:N(n+' Calf'),foot:N(n+' Foot'),at:[P(n+' Thigh'),P(n+' Calf'),P(n+' Foot'),P(n+' Toe0')]})
 const hip=P('L Thigh').add(P('R Thigh')).multiplyScalar(.5)
 return {root,unit:.365,hip,pelvis:N('Pelvis'),chest:N('Spine1'),head:N('Head'),arms:[arm('L',1),arm('R',-1)],legs:[leg('L'),leg('R')]}
}

let ready=null
export function driversReady(){
 return ready??=Promise.all([load('tour/driver_m.glb').then(rigMale),load('tour/driver_f.glb').then(rigFemale)])
}

// ---- posing -----------------------------------------------------------------
const mat=new T.Matrix4(),X=v(0,0,0),Y=v(0,0,0),Z=v(0,0,0)
// The turn that points a limb along d with its marked side towards s.
function frame(d,s,out){
 Z.copy(d).normalize();X.copy(s).addScaledVector(Z,-s.dot(Z)).normalize();Y.crossVectors(Z,X)
 return out.setFromRotationMatrix(mat.makeBasis(X,Y,Z))
}
const qa=new T.Quaternion(),qb=new T.Quaternion()
const swing=(d0,s0,d1,s1,out)=>out.copy(frame(d1,s1,qa)).multiply(frame(d0,s0,qb).invert())
const front=v(0,0,1)
// Elbow or knee between two joints: lengths a and b, bending towards pole. Returns how stretched the limb is (1 = straight).
const along=v(0,0,0)
function bend(from,to,a,b,pole,mid,out){
 along.copy(to).sub(from);const far=along.length(),d=Math.min(far,(a+b)*.995);along.normalize()
 out.copy(pole).addScaledVector(along,-pole.dot(along)).normalize()
 const x=(a*a-b*b+d*d)/(2*d)
 mid.copy(from).addScaledVector(along,x).addScaledVector(out,Math.sqrt(Math.max(0,a*a-x*x)))
 return far/(a+b)
}
// Car space (metres, forward -z) to the body's own space (model units, forward +z) and back.
const inward=(d,p,out)=>out.set(-(p.x-d.at.x)/d.scale,(p.y-d.at.y)/d.scale,-(p.z-d.at.z)/d.scale).add(d.t.hip)
const outward=(d,p,out)=>out.set(-(p.x-d.t.hip.x),p.y-d.t.hip.y,-(p.z-d.t.hip.z)).multiplyScalar(d.scale).add(d.at)

function pose(t,seat){
 const root=cloneSkinned(t.root),bone={}
 let skeleton=null
 root.traverse(o=>{if(o.isBone)bone[o.name]=o;if(o.isSkinnedMesh){if(skeleton)o.bind(skeleton,o.bindMatrix);else skeleton=o.skeleton;o.frustumCulled=false;o.castShadow=false}})
 root.updateMatrixWorld(true)
 const rest={};for(const n in bone)rest[n]=bone[n].getWorldQuaternion(new T.Quaternion())
 const d={t,root,bone,rest,skeleton,at:v(...seat.hip),scale:t.unit*seat.scale,arms:[],stretch:{}}
 const q=new T.Quaternion(),set=(n,q)=>{const b=bone[n];b.quaternion.copy(b.parent.getWorldQuaternion(new T.Quaternion()).invert()).multiply(q).multiply(rest[n]);b.updateWorldMatrix(false,true)}
 const tip=(n,deg)=>set(n,q.setFromAxisAngle(v(1,0,0),-deg*rad))
 // The joints between the hips stay put, so undo what tipping the pelvis does to them.
 const b=bone[t.pelvis],mid=()=>{const p=v(0,0,0);for(const l of t.legs)p.add(bone[l.thigh].getWorldPosition(v(0,0,0)));return p.multiplyScalar(.5)}
 tip(t.pelvis,seat.lean)
 b.position.add(t.hip.clone().sub(mid()).applyQuaternion(b.parent.getWorldQuaternion(new T.Quaternion()).invert()).divide(b.parent.getWorldScale(v(0,0,0))));b.updateWorldMatrix(false,true)
 tip(t.chest,seat.lean-seat.curl);tip(t.head,seat.head)
 const p=k=>bone[k].getWorldPosition(v(0,0,0))
 t.legs.forEach((l,i)=>{
  const s=i?1:-1,[h,k,a,toe]=l.at,hip=p(l.thigh),ankle=inward(d,v(seat.feet[0]+s*seat.feet[3],seat.feet[1],seat.feet[2]),v(0,0,0)),knee=v(0,0,0),out=v(0,0,0)
  d.stretch[i?'legR':'legL']=bend(hip,ankle,h.distanceTo(k),k.distanceTo(a),v(-s*seat.knees,1,.25),knee,out)
  set(l.thigh,swing(k.clone().sub(h),front,knee.clone().sub(hip),out,q))
  set(l.calf,swing(a.clone().sub(k),front,ankle.clone().sub(knee),out,q))
  const up=seat.feet[4]*rad
  set(l.foot,swing(toe.clone().sub(a),v(0,1,0),v(-s*.12,Math.sin(up),Math.cos(up)),v(0,Math.cos(up),-Math.sin(up)),q))
 })
 for(const l of t.arms){
  const [s,e,w,h]=l.at,parent=bone[l.upper].parent.getWorldQuaternion(new T.Quaternion()).invert()
  d.arms.push({shoulder:p(l.upper),reached:v(0,0,0),home:bone[l.upper].position.clone(),shrink:bone[l.upper].parent.getWorldScale(v(0,0,0)).x,parent,upper:bone[l.upper],fore:bone[l.fore],hand:bone[l.hand],rest:[rest[l.upper],rest[l.fore],rest[l.hand]],
   d:[e.clone().sub(s),w.clone().sub(e),h.clone().sub(w)],len:[s.distanceTo(e),e.distanceTo(w),w.distanceTo(h)]})
 }
 root.scale.setScalar(d.scale);root.rotation.y=Math.PI
 root.position.copy(outward(d,v(0,0,0),v(0,0,0)))
 return d
}

// Both hands on the rim, wherever the wheel has turned to.
const grip=v(0,0,0),thumb=v(0,0,0),reach=v(0,0,0),wrist=v(0,0,0),elbow=v(0,0,0),out=v(0,0,0),pole=v(0,0,0),back=v(0,0,0),d1=v(0,0,0)
const Q=[new T.Quaternion(),new T.Quaternion(),new T.Quaternion()],helmQ=new T.Quaternion()
function hold(d,helm,seat){
 const {grips}=helm.userData
 helmQ.copy(helm.quaternion)
 // Directions: the helm faces the driver with +z. Body space is turned half round.
 const dir=(x,y,z,o)=>{o.set(x,y,z).applyQuaternion(helmQ);o.x*=-1;o.z*=-1;return o}
 d.arms.forEach((a,i)=>{
  const s=i?1:-1,[x,y,z=0]=grips[i],r=Math.hypot(x,y)||1
  grip.set(x,y,z).applyQuaternion(helmQ).add(helm.position);inward(d,grip,grip)
  // Thumb along the rim, knuckles forward and a little inwards.
  dir(-y/r*s,x/r*s,0,thumb)
  dir(-x/r*seat.wrap,-y/r*seat.wrap,-1,reach).normalize()
  wrist.copy(grip).addScaledVector(reach,-a.len[2])
  pole.set(-s*seat.elbows,-1,-.15)
  // A far hand takes its shoulder along, up to seat.reach metres, before the elbow goes straight.
  const from=a.reached.copy(a.shoulder),full=(a.len[0]+a.len[1])*.93,short=along.copy(wrist).sub(from).length()-full
  if(short>0){along.normalize().multiplyScalar(Math.min(short,(seat.reach??.07)/d.scale));from.add(along)}
  a.upper.position.copy(a.home);if(short>0)a.upper.position.add(along.applyQuaternion(a.parent).divideScalar(a.shrink))
  d.stretch[i?'armR':'armL']=bend(from,wrist,a.len[0],a.len[1],pole,elbow,out)
  back.copy(out).negate()
  swing(a.d[0],front,d1.copy(elbow).sub(from),back,Q[0])
  // The forearm rolls half of the way from the elbow to the hand.
  d1.copy(wrist).sub(elbow).normalize()
  back.addScaledVector(d1,-back.dot(d1)).normalize().add(out.copy(thumb).addScaledVector(d1,-thumb.dot(d1)).normalize())
  if(back.lengthSq()<.01)back.copy(thumb)
  swing(a.d[1],front,d1,back,Q[1])
  swing(a.d[2],front,reach,thumb,Q[2])
  // World turns to local ones: each bone hangs on the one before it.
  a.upper.quaternion.copy(a.parent).multiply(Q[0]).multiply(a.rest[0])
  a.fore.quaternion.copy(helmLocal(Q[0],a.rest[0])).multiply(Q[1]).multiply(a.rest[1])
  a.hand.quaternion.copy(helmLocal(Q[1],a.rest[1])).multiply(Q[2]).multiply(a.rest[2])
 })
}
const hung=new T.Quaternion(),helmLocal=(q,rest)=>hung.copy(q).multiply(rest).invert()

// ---- in the car ---------------------------------------------------------------
const TURN=70*rad,spin=new T.Quaternion(),axis=v(0,0,1)
// Turns the car's steering wheel towards steer (-1 left, 1 right) and lets the hands follow. dt 0 keeps it still.
export function steerCar(rig,steer,dt){
 const helm=rig.car.helm;if(!helm)return
 if(dt||rig.turned===undefined){
  const to=T.MathUtils.clamp(steer||0,-1,1)*TURN
  const now=rig.turned===undefined?to:rig.turned+(to-rig.turned)*(1-Math.exp(-dt*14))
  if(rig.turned!==undefined&&Math.abs(now-rig.turned)<1e-5)return
  rig.turned=now
 }
 helm.quaternion.copy(helm.userData.rest).multiply(spin.setFromAxisAngle(axis,-rig.turned))
 if(rig.body)hold(rig.body,helm,rig.seat)
}
// Wheel straight again, for the garage.
export function restCar(rig){const h=rig.car.helm;if(h)h.quaternion.copy(h.userData.rest);rig.body?.skeleton.dispose();rig.body=null;rig.turned=undefined}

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
const mean=new Map()
function tone(m){
 if(!mean.has(m)){
  const context=Object.assign(document.createElement('canvas'),{width:1,height:1}).getContext('2d',{willReadFrequently:true}),c=m.color.clone()
  try{context.drawImage(m.map.image,0,0,1,1);const [r,g,b]=context.getImageData(0,0,1,1).data;c.multiply(new T.Color().setRGB(r/255,g/255,b/255,T.SRGBColorSpace))}catch{}
  mean.set(m,c)
 }
 return mean.get(m).clone()
}
const figureMaterial=new T.MeshStandardMaterial({vertexColors:true,roughness:.7})
const helmOf=(rig,seat)=>rig.car.helm||Object.assign(new T.Object3D(),{position:v(...seat.helm.slice(0,3)),quaternion:new T.Quaternion().setFromAxisAngle(v(1,0,0),-seat.helm[3]*rad),userData:{grips:[[-.16,.02],[.16,.02]]}})
export function seatFigure(templates,rig,b){
 const seat=seatOf(rig.id,'m',rig.car.helm);if(!seat)return null
 const d=pose(templates[0],seat);hold(d,helmOf(rig,seat),seat)
 const holder=new T.Group();holder.add(d.root);holder.updateMatrixWorld(true)
 const hue=b.i?hues[b.i%hues.length]:0,hsl={},parts=[],p=v(0,0,0)
 d.root.traverse(o=>{
  if(!o.isSkinnedMesh)return
  const n=o.geometry.attributes.position.count,at=new Float32Array(n*3),colour=new Float32Array(n*3),c=tone(o.material);c.getHSL(hsl)
  if(hue&&hsl.s>.35&&(hsl.h<.08||hsl.h>.92))c.setHSL((hsl.h+hue)%1,hsl.s,hsl.l)
  for(let i=0;i<n;i++){o.getVertexPosition(i,p).applyMatrix4(o.matrixWorld).toArray(at,i*3);c.toArray(colour,i*3)}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(at,3));g.setAttribute('color',new T.BufferAttribute(colour,3));g.computeVertexNormals();parts.push(g)
 })
 d.skeleton.dispose()
 const figure=new T.Group();figure.add(new T.Mesh(mergeGeometries(parts),figureMaterial))
 figure.userData.driver=true;figure.visible=false;rig.group.add(figure)
 return figure
}
export function seatDriver(templates,rig,b,female){
 const seat=seatOf(rig.id,female?'f':'m',rig.car.helm);if(!seat)return null
 const body=pose(templates[female?1:0],seat),hue=b.i?hues[b.i%hues.length]:0
 body.root.traverse(o=>{if(o.isMesh)o.material=tint(o.material,hue)})
 rig.seat=seat;rig.body=body;rig.turned=undefined
 const holder=new T.Group();holder.userData.driver=true;holder.add(body.root);rig.group.add(holder)
 if(rig.car.helm)steerCar(rig,b.steer,0);else hold(body,helmOf(rig,seat),seat)
 return holder
}
