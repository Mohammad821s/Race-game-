// Drivers in suits and helmets, seated in every car with both hands on the turning steering wheel.
// "Race Car Driver - Low Poly" by tomkart and "Racer Girl" by Peter_D (Sketchfab, CC BY 4.0).
// Where each car's driver sits, leans and puts the feet is saved in seats.js, per car and per driver.
// The female model comes with bones. The male one is loose parts, so it gets a small skeleton here. From
// there both are posed the same way: legs once, arms every frame from the collarbone to the rim.
// No bone is ever moved or stretched, only turned: hands.mjs checks every car from full left to full right.
// On a round wheel the hands steer the way drivers do in the footage we measured (docs/hand-motion.md): they hold
// their grips while the wheel carries them, let it slide through when it is thrown, and lift off, reach across and
// take a new hold when it has carried them too far.
import * as T from 'three'
import {models} from './packed.js'
import {clone as cloneSkinned} from './SkeletonUtils.js'
import {mergeGeometries} from './BufferGeometryUtils.js'
import {seatOf} from './seats.js'

const loader=models()
const load=url=>new Promise((ok,fail)=>loader.load(url,g=>ok(g.scene),undefined,fail))
const v=(x,y,z)=>new T.Vector3(x,y,z),rad=Math.PI/180
const ramp=(a,b,x)=>T.MathUtils.smoothstep(x,a,b)

// ---- the two templates ------------------------------------------------------
// Both face +z with the arms hanging, left side at +x. parts: bone, its joint, the joint it points at and, for the
// hands, the middle of the closed fist. unit: metres per model unit.
// clav: where the collarbone turns, at the base of the neck.
const MALE={chest:v(0,.55,.2),head:v(0,1.5,.12),clav:v(.08,1.2,.2),shoulder:v(.42,1.2,.16),elbow:v(.755,.54,.16),wrist:v(.905,.14,.23),
 hold:v(1.02,-.17,.235),hip:v(.23,-.22,.2),knee:v(.255,-1.07,.16),ankle:v(.28,-1.98,.1),toe:v(.31,-2.12,.5)}
const side=(p,s)=>v(p.x*s,p.y,p.z)

function rigMale(scene){
 scene.updateMatrixWorld(true)
 const root=new T.Group(),bones={},list=[]
 const joint=(name,at,parent)=>{const b=new T.Bone();b.name=name;b.userData.at=at;b.position.copy(at);if(parent){b.position.sub(parent.userData.at);parent.add(b)}else root.add(b);bones[name]=b;list.push(b);return b}
 const pelvis=joint('pelvis',v(0,-.22,.2)),chest=joint('chest',MALE.chest,pelvis);joint('head',MALE.head,chest)
 for(const [n,s] of [['L',1],['R',-1]]){
  const clav=joint(n+'clav',side(MALE.clav,s),chest),up=joint(n+'upper',side(MALE.shoulder,s),clav),fore=joint(n+'fore',side(MALE.elbow,s),up);joint(n+'hand',side(MALE.wrist,s),fore)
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
   // m: share of the point that goes with its collarbone (the shoulders of the suit and the edge of the collar).
   let a,b,k=0,m=0
   if(/face|hel[em]/i.test(name))a='head'
   else if(/hans/i.test(name)){a='chest';m=.6*ramp(.22,.38,Math.abs(p.x))}
   else if(/glove/i.test(name)){a=S+'fore';b=S+'hand';k=past(p,J('wrist'),J('hold'),-.1,.08)}
   else if(Math.abs(c.x)>.5){a=S+'upper';b=S+'fore';k=past(p,J('elbow'),J('wrist'),-.12,.12)}
   else if(c.y<-1.9)a=S+'foot'
   else if(c.y<-.35){a=S+'thigh';b=S+'calf';k=past(p,J('knee'),J('ankle'),-.12,.12)}
   else{a='pelvis';b='chest';k=ramp(.3,.85,p.y);m=ramp(.2,.42,Math.abs(p.x))*ramp(.95,1.1,p.y)}
   ids[i*4]=index(a);w[i*4]=(1-k)*(1-m);if(b){ids[i*4+1]=index(b);w[i*4+1]=k*(1-m)}
   if(m>0){ids[i*4+2]=index((p.x>0?'L':'R')+'clav');w[i*4+2]=m}
  }
  g.setAttribute('skinIndex',new T.BufferAttribute(ids,4));g.setAttribute('skinWeight',new T.BufferAttribute(w,4))
  if(!groups.has(o.material))groups.set(o.material,[]);groups.get(o.material).push(g)
 })
 const skeleton=new T.Skeleton(list)
 for(const [m,gs] of groups){const mesh=new T.SkinnedMesh(mergeGeometries(gs),m);root.add(mesh);mesh.bind(skeleton,new T.Matrix4())}
 const arm=(n,s)=>({clav:n+'clav',upper:n+'upper',fore:n+'fore',hand:n+'hand',at:['shoulder','elbow','wrist','hold'].map(k=>side(MALE[k],s))})
 const leg=(n,s)=>({thigh:n+'thigh',calf:n+'calf',foot:n+'foot',at:['hip','knee','ankle','toe'].map(k=>side(MALE[k],s))})
 return {root,unit:.405,hip:v(0,-.22,.2),pelvis:'pelvis',chest:'chest',head:'head',arms:[arm('L',1),arm('R',-1)],legs:[leg('L',1),leg('R',-1)]}
}
function rigFemale(scene){
 const root=new T.Group();root.add(scene);root.updateMatrixWorld(true)
 const bones={}
 scene.traverse(o=>{if(o.isBone)bones[o.name.replace(/_\d+$/,'').replace(/^Bip001[ _]?/,'').replace(/_/g,' ')]=o})
 const P=n=>bones[n].getWorldPosition(v(0,0,0)),N=n=>bones[n].name
 // Close the fingers around the rim. fingers: every finger bone as the model has it (open) and closed, per hand.
 const fingers=[[],[]]
 for(const [n,s,i] of [['L',1,0],['R',-1,1]])for(const f of [1,2,3,4])for(const [k,turn] of [['',48],['1',62],['2',40]]){
  const b=bones[n+' Finger'+f+k];if(!b)continue
  const q=b.parent.getWorldQuaternion(new T.Quaternion()),open=b.quaternion.clone()
  b.quaternion.premultiply(q.clone().invert().multiply(new T.Quaternion().setFromAxisAngle(v(0,0,-s),turn*rad)).multiply(q))
  b.updateWorldMatrix(false,true)
  fingers[i].push({name:b.name,open,closed:b.quaternion.clone()})
 }
 const arm=(n,s)=>{const w=P(n+' Hand'),k=P(n+' Finger2').add(P(n+' Finger3')).multiplyScalar(.5);k.x-=s*.085;k.y-=.02;return {clav:N(n+' Clavicle'),upper:N(n+' UpperArm'),fore:N(n+' Forearm'),hand:N(n+' Hand'),at:[P(n+' UpperArm'),P(n+' Forearm'),w,k]}}
 const leg=n=>({thigh:N(n+' Thigh'),calf:N(n+' Calf'),foot:N(n+' Foot'),at:[P(n+' Thigh'),P(n+' Calf'),P(n+' Foot'),P(n+' Toe0')]})
 const hip=P('L Thigh').add(P('R Thigh')).multiplyScalar(.5)
 return {root,unit:.365,hip,pelvis:N('Pelvis'),chest:N('Spine1'),head:N('Head'),arms:[arm('L',1),arm('R',-1)],legs:[leg('L'),leg('R')],fingers}
}

// The eyes, inside the helmet: a third of the way back from its front, halfway up. Template units.
function eyes(t){
 t.root.updateMatrixWorld(true)
 const head=t.root.getObjectByName(t.head),box=new T.Box3(),p=v(0,0,0)
 t.root.traverse(o=>{
  if(!o.isSkinnedMesh)return
  const g=o.geometry,si=g.attributes.skinIndex,sw=g.attributes.skinWeight,hb=o.skeleton.bones.indexOf(head)
  for(let i=0;i<g.attributes.position.count;i++){let w=0;for(let k=0;k<4;k++)if(si.getComponent(i,k)===hb)w+=sw.getComponent(i,k);if(w>.6)box.expandByPoint(o.getVertexPosition(i,p).applyMatrix4(o.matrixWorld))}
 })
 t.eye=v((box.min.x+box.max.x)/2,(box.min.y+box.max.y)/2,box.max.z-(box.max.z-box.min.z)*.33);t.headAt=head.getWorldPosition(v(0,0,0))
 return t
}
let ready=null
export function driversReady(){
 return ready??=Promise.all([load('tour/driver_m.glb').then(rigMale).then(eyes),load('tour/driver_f.glb').then(rigFemale).then(eyes)])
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
 const d={t,root,bone,rest,skeleton,at:v(...seat.hip),scale:t.unit*seat.scale,arms:[],legs:[],stretch:{}}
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
  // Hip, knee and ankle as seated: a hand low on the rim keeps clear of them.
  d.legs.push([hip,knee,ankle])
 })
 // Where the eyes are with the head tipped as seated, for the cockpit camera.
 d.eye=t.eye.clone().sub(t.headAt).applyQuaternion(bone[t.head].getWorldQuaternion(new T.Quaternion()).multiply(rest[t.head].clone().invert())).add(p(t.head))
 // Seated: what the chest and the collarbones look like before the hands reach for the rim.
 const world=b=>b.getWorldQuaternion(new T.Quaternion()),chest=bone[t.chest]
 d.chest={bone:chest,at:p(t.chest),up:world(chest.parent).invert(),q:world(chest),spine:v(0,1,0).applyQuaternion(world(chest).multiply(rest[t.chest].clone().invert()))}
 for(const l of t.arms){
  const [s,e,w,h]=l.at,clav=bone[l.clav]
  d.arms.push({clav,upper:bone[l.upper],fore:bone[l.fore],hand:bone[l.hand],neck:p(l.clav),shoulder:p(l.upper),hung:world(clav.parent).invert(),q:world(clav),
   rest:[rest[l.upper],rest[l.fore],rest[l.hand]],d:[e.clone().sub(s),w.clone().sub(e),h.clone().sub(w)],len:[s.distanceTo(e),e.distanceTo(w),w.distanceTo(h)],
   grip:v(0,0,0),thumb:v(0,0,0),reach:v(0,0,0),wrist:v(0,0,0),from:v(0,0,0),turn:0,need:0,g:[0,0],
   fingers:(t.fingers?.[d.arms.length]||[]).map(f=>({bone:bone[f.name],open:f.open,closed:f.closed})),open:0})
 }
 root.scale.setScalar(d.scale);root.rotation.y=Math.PI
 root.position.copy(outward(d,v(0,0,0),v(0,0,0)))
 return d
}

// ---- reaching for the rim -----------------------------------------------------
// Bones only turn. A far grip is reached by the collarbone swinging its shoulder forwards (comfortably up to EASY,
// at most CLAV); past that the chest leans forwards and turns towards the far hand, at most LEAN and TWIST.
const CLAV=20*rad,EASY=10*rad,LEAN=6*rad,TWIST=10*rad
// An arm past EASE of its length gets its shoulder brought closer, more and more, so it is never straighter than FULL.
const EASE=.9,FULL=.975,ease=x=>x<=EASE?x:EASE+(FULL-EASE)*(1-Math.exp(-(x-EASE)/(FULL-EASE)))
// Swing of the shoulder S around the collarbone joint C towards the wrist W, until S is want away from W, at most max.
// Leaves the plane of the swing in e1 (towards S) and e2. Forwards and up only: a collarbone hardly goes down.
const e1=v(0,0,0),e2=v(0,0,0),cw=v(0,0,0)
function collar(C,S,W,want,max){
 e1.copy(S).sub(C);const c=e1.length();e1.divideScalar(c)
 cw.copy(W).sub(C);e2.copy(cw);e2.y=Math.max(e2.y,-.25*Math.hypot(e2.x,e2.z))
 e2.addScaledVector(e1,-e2.dot(e1));const n=e2.length();if(n<1e-6)return [0,c]
 e2.divideScalar(n)
 const A=cw.dot(e1),B=cw.dot(e2),R=Math.hypot(A,B),top=Math.atan2(B,A),k=(cw.lengthSq()+c*c-want*want)/(2*c*R)
 return [T.MathUtils.clamp(k>=1?top:top-Math.acos(Math.max(-1,k)),0,Math.min(top,max)),c]
}
// The least lean and twist, as shares of LEAN and TWIST, that shorten every arm by what it still needs:
// need[i] <= p[i]*lean + q[i]*twist. Two arms, two unknowns: the nearest point that satisfies both.
const ask=[],share=[0,0]
// 0 while a driver's reach is measured: the chest can turn to one hand only, so no hold may count on it.
let turning=1
function least(){
 share[0]=share[1]=0;let best=Infinity
 const fits=(x,y)=>ask.every(([p,q,e])=>p*x+q*y>=e-1e-9)
 for(const [p,q,e] of ask){const n=p*p+q*q;if(n<1e-12)continue;const x=p*e/n,y=q*e/n;if(x*x+y*y<best&&fits(x,y)){best=x*x+y*y;share[0]=x;share[1]=y}}
 if(best===Infinity&&ask.length===2){const [[p1,q1,e1],[p2,q2,e2]]=ask,det=p1*q2-p2*q1;if(Math.abs(det)>1e-12){share[0]=(e1*q2-e2*q1)/det;share[1]=(p1*e2-p2*e1)/det}}
 share[0]=T.MathUtils.clamp(share[0],0,1);share[1]=T.MathUtils.clamp(share[1],-1,1)
}
// Both hands at the rim, wherever the wheel has turned to. H: where each hand is on a round wheel (below); without
// it both hold the grips the wheel came with.
const elbow=v(0,0,0),out=v(0,0,0),pole=v(0,0,0),back=v(0,0,0),d1=v(0,0,0),C=v(0,0,0),S=v(0,0,0),r=v(0,0,0),g=v(0,0,0),across=v(1,0,0)
const Q=[new T.Quaternion(),new T.Quaternion(),new T.Quaternion()],helmQ=new T.Quaternion(),body=new T.Quaternion(),unbody=new T.Quaternion(),collarQ=new T.Quaternion(),lean=v(0,0,0)
// Directions: the helm faces the driver with +z. Body space is turned half round.
const dir=(x,y,z,o)=>{o.set(x,y,z).applyQuaternion(helmQ);o.x*=-1;o.z*=-1;return o}
function hold(d,helm,seat,H){
 const {grips}=helm.userData,c=d.chest,J=c.at
 helmQ.copy(helm.quaternion)
 ask.length=0
 d.arms.forEach((a,i)=>{
  const s=i?1:-1,[gx,gy,z=0]=grips[i],t=(seat.grip||0)*rad*Math.sign(gx)
  // seat.grip: degrees above (or below) the grips the wheel came with, where this car's wheel sits better that way.
  let x=gx*Math.cos(t)-gy*Math.sin(t),y=gx*Math.sin(t)+gy*Math.cos(t),off=0
  const rr=Math.hypot(x,y)||1
  // ux, uy: the way out from the hub at the hand, which sets how the hand is turned.
  let ux=x/rr,uy=y/rr
  if(H){
   // In the wheel's own frame: a hold is a point of the rim, clockwise from the grip by `at`. A hand on its way to a
   // new hold crosses the wheel's face in a straight line between the two rim points and lifts off towards the driver.
   const h=H[i]
   if(h.mode===REACH){
    const ca=Math.cos(h.from),sa=Math.sin(h.from),cb=Math.cos(h.to),sb=Math.sin(h.to),k=h.from+(h.to-h.from)*h.s,ck=Math.cos(k),sk=Math.sin(k)
    const ax=x*ca+y*sa,ay=y*ca-x*sa
    ux=(x*ck+y*sk)/rr;uy=(y*ck-x*sk)/rr
    const bx=x*cb+y*sb,by=y*cb-x*sb
    x=ax+(bx-ax)*h.s;y=ay+(by-ay)*h.s;off=h.lift*rr*Math.sin(Math.PI*h.u)
   }else if(h.at){const ck=Math.cos(h.at),sk=Math.sin(h.at),px=x*ck+y*sk;y=y*ck-x*sk;x=px;ux=x/rr;uy=y/rr}
  }
  a.grip.set(x,y,z+off).applyQuaternion(helmQ).add(helm.position);inward(d,a.grip,a.grip)
  // Thumb along the rim, knuckles forward and a little inwards.
  dir(-uy*s,ux*s,0,a.thumb)
  dir(-ux*seat.wrap,-uy*seat.wrap,-1,a.reach).normalize()
  a.wrist.copy(a.grip).addScaledVector(a.reach,-a.len[2])
  // What the chest has to give once the collarbone has swung comfortably, and how lean and twist would give it.
  const L=a.len[0]+a.len[1],want=ease(a.wrist.distanceTo(a.shoulder)/L)*L,[turn,cl]=collar(a.neck,a.shoulder,a.wrist,want,EASY)
  S.copy(a.neck).addScaledVector(e1,cl*Math.cos(turn)).addScaledVector(e2,cl*Math.sin(turn))
  a.need=S.distanceTo(a.wrist)-want
  if(a.need>0){
   g.copy(a.wrist).sub(S).normalize().crossVectors(r.copy(S).sub(J),g)
   ask.push([g.x*LEAN,g.dot(c.spine)*TWIST*turning,a.need])
  }
 })
 least()
 lean.copy(across).multiplyScalar(share[0]*LEAN).addScaledVector(c.spine,share[1]*TWIST)
 const angle=lean.length();if(angle>1e-9)body.setFromAxisAngle(lean.divideScalar(angle),angle);else body.identity()
 unbody.copy(body).invert()
 d.lean=share[0]*LEAN;d.twist=share[1]*TWIST
 c.bone.quaternion.copy(c.up).multiply(body).multiply(c.q)
 d.arms.forEach((a,i)=>{
  const s=i?1:-1,L=a.len[0]+a.len[1]
  // Collarbone and shoulder as the chest has carried them, then the collarbone swings the rest of the way.
  C.copy(a.neck).sub(J).applyQuaternion(body).add(J)
  a.from.copy(a.shoulder).sub(J).applyQuaternion(body).add(J)
  const want=ease(a.wrist.distanceTo(a.from)/L)*L,[turn,cl]=collar(C,a.from,a.wrist,want,CLAV)
  a.from.copy(C).addScaledVector(e1,cl*Math.cos(turn)).addScaledVector(e2,cl*Math.sin(turn))
  collarQ.setFromAxisAngle(d1.crossVectors(e1,e2).normalize(),turn).multiply(body)
  a.turn=turn
  pole.set(-s*seat.elbows,-1,-.15)
  d.stretch[i?'armR':'armL']=bend(a.from,a.wrist,a.len[0],a.len[1],pole,elbow,out)
  back.copy(out).negate()
  swing(a.d[0],front,d1.copy(elbow).sub(a.from),back,Q[0])
  // The forearm rolls half of the way from the elbow to the hand.
  d1.copy(a.wrist).sub(elbow).normalize()
  back.addScaledVector(d1,-back.dot(d1)).normalize().add(out.copy(a.thumb).addScaledVector(d1,-a.thumb.dot(d1)).normalize())
  if(back.lengthSq()<.01)back.copy(a.thumb)
  swing(a.d[1],front,d1,back,Q[1])
  swing(a.d[2],front,a.reach,a.thumb,Q[2])
  // World turns to local ones: each bone hangs on the one before it.
  a.clav.quaternion.copy(a.hung).multiply(unbody).multiply(collarQ).multiply(a.q)
  a.upper.quaternion.copy(collarQ.multiply(a.q).invert()).multiply(Q[0]).multiply(a.rest[0])
  a.fore.quaternion.copy(helmLocal(Q[0],a.rest[0])).multiply(Q[1]).multiply(a.rest[1])
  a.hand.quaternion.copy(helmLocal(Q[1],a.rest[1])).multiply(Q[2]).multiply(a.rest[2])
 })
}
const hung=new T.Quaternion(),helmLocal=(q,rest)=>hung.copy(q).multiply(rest).invert()

// ---- hands that steer ---------------------------------------------------------
// Measured on a drift onboard, both gloves and the wheel in view, 25 pictures a second (docs/hand-motion.md):
//  - the hands keep their hold while the wheel carries them, through sweeps of 133 to 215 degrees, one over the top
//    and the other down to the bottom of the rim, at up to 650 degrees a second;
//  - a thrown wheel is not let go of: the hand stays on it and the rim slides through;
//  - a hand takes a new hold when the wheel is nearly still: off the rim within two pictures, straight across the
//    face of the wheel in 0.20 to 0.24 s for 140 degrees of rim, 0.3 rim radii clear of it half way, sliding on for a
//    picture before it closes, and back on its usual grip;
//  - the wheel itself turned 170 degrees each way at most.
// Written sources agree: hands fixed up to about 90 degrees, a new hold beyond, never both hands off.
// A hand is carried within its own arc of the rim (as seen from the seat, clockwise from 12 o'clock, radians):
// the left from the bottom up the left side and over the top, the right the same mirrored. Each driver's own reach
// and knees can shorten the arc (reach()).
const HOLD=0,SLIDE=1,REACH=2,ROUND=.17
// The upper half of the wheel and a little more: where two forearms can cross.
const UPPER=110*rad
const DOWN=180*rad,OVER=55*rad
// SEP: closest two hands come. FAST: above this wheel speed no hand lifts off. SPIN: the fastest the wheel is seen
// to turn. HOP: seconds for a new hold, plus RUN for every rim radius crossed. CLEAR: lift per rim radius crossed.
// SETTLE: how far a resting hand may sit from where it would rather be. OPEN, SHUT: seconds for the fingers.
// FAR: a hand this far from where it would rest at the end of a turn takes a new hold on the way.
// SHUFFLE: how fast a resting hand slides the last few degrees along the rim to where it would rather be.
const SEP=50*rad,FAST=300*rad,SPIN=650*rad,HOP=.1,RUN=.065,CLEAR=.16,SETTLE=20*rad,FAR=60*rad,PAD=14*rad,OPEN=.06,SHUT=.08,OVERARM=.8,SHUFFLE=45*rad
// How far the wheel turns at full steering: wide at walking pace (hairpins, donuts), 80 degrees at speed, where no
// driver takes a hand off. A slide (slide.js) shows its real front wheels, counter-steer included.
const TURN=70*rad,WIDE=180*rad,SWIFT=80*rad
const lock=speed=>speed<8?WIDE:SWIFT+(WIDE-SWIFT)/(1+((speed-8)/9)**2)
const wrapTo=x=>x-Math.round(x/(2*Math.PI))*2*Math.PI
let lively=true
// Off: both hands stay on the wheel's own grips and the wheel turns 70 degrees each way, as before v16.34.
export function handMotion(on){lively=on}
// Where the hand is as the driver sees it, clockwise from 12 o'clock.
const seen=(H,i,w)=>H.home[i]+H[i].at+w
// How far along its arc a hand is: 0 in the middle, 1 at either end.
const within=(H,i,angle)=>wrapTo(angle-H.mid[i])/H.half[i]
// Each driver's arcs. A point of the rim is in a hand's arc when the arm reaches it without straightening and the
// fist stays clear of the legs; the arc stops at the first point that fails, going out from the grip both ways.
const leg=v(0,0,0)
function clearOfLegs(d,p){
 let near=Infinity
 for(const [h,k,a] of d.legs)for(const [from,to] of [[h,k],[k,a]]){
  leg.copy(to).sub(from);const t=T.MathUtils.clamp(leg.dot(d1.copy(p).sub(from))/leg.lengthSq(),0,1)
  near=Math.min(near,d1.copy(from).addScaledVector(leg,t).distanceTo(p))
 }
 return near*d.scale
}
function reach(rig,helm){
 const d=rig.body,seat=rig.seat,{grips}=helm.userData
 const H=[0,1].map(()=>({mode:HOLD,at:0,from:0,to:0,u:0,s:0,time:1,lift:0,pin:0,open:0}))
 H.home=grips.map(([gx,gy])=>{const t=(seat.grip||0)*rad*Math.sign(gx);return Math.atan2(gx*Math.cos(t)-gy*Math.sin(t),gx*Math.sin(t)+gy*Math.cos(t))})
 H.mid=[0,0];H.half=[0,0];H.quiet=0;H.still=true;H.moved=true
 const keep=helm.quaternion.clone();helm.quaternion.copy(helm.userData.rest)
 turning=0
 // The legs give as much room as the old 70 degrees of lock had, or 11 cm.
 let room=.11
 for(const i of [0,1]){H[i].at=(i?1:-1)*TURN;hold(d,helm,seat,H);room=Math.min(room,clearOfLegs(d,d.arms[i].grip));H[i].at=0}
 for(const i of [0,1]){
  const span=[0,0],limit=i?[OVER+H.home[i],DOWN-H.home[i]]:[DOWN+H.home[i],OVER-H.home[i]]
  for(const side of [0,1])for(let at=5*rad;at<=limit[side]+1e-6;at+=5*rad){
   H[i].at=side?at:-at;hold(d,helm,seat,H)
   if(d.stretch[i?'armR':'armL']>.99||clearOfLegs(d,d.arms[i].grip)<room-1e-4)break
   span[side]=at
  }
  H[i].at=0
  // The wheel's own grip is a hold of its own: the old 70 degrees of lock carried the hand well past it both ways.
  span[0]=Math.max(span[0],PAD+rad);span[1]=Math.max(span[1],PAD+rad)
  H.mid[i]=H.home[i]+(span[1]-span[0])/2;H.half[i]=(span[0]+span[1])/2
 }
 turning=1
 helm.quaternion.copy(keep)
 return H
}
// Where a hand would take a new hold, as an angle in the wheel's own frame, or NaN when there is nowhere better.
// w: the wheel when the hand lands, rest: what the wheel still turns after that.
function choose(H,i,w,rest,other){
 // The wheel's own grip, when it is in the arc now and stays there for the rest of the turn.
 let angle=H.home[i]+w
 const a=within(H,i,angle),b=within(H,i,angle+rest),margin=1-PAD/H.half[i]
 if(Math.abs(a)>margin||Math.abs(b)>margin||Math.abs(wrapTo(angle+rest-H.mid[i])-wrapTo(angle-H.mid[i])-rest)>1e-6){
  // Otherwise the place that the rest of the turn carries to where the hand sits at rest.
  angle=H.mid[i]+T.MathUtils.clamp(wrapTo(H.home[i]-rest-H.mid[i]),-H.half[i]+PAD,H.half[i]-PAD)
 }
 // Never onto the other hand, and never past it while it is in the upper half of the wheel: crossed forearms would
 // go through each other. The left hand stays left of the right one there. (No other hand to mind: NaN.)
 const gap=wrapTo(angle-other),side=i?1:-1
 if(Math.abs(gap)<SEP||Math.abs(wrapTo(other))<UPPER&&(Math.sin(angle)-Math.sin(other))*side<0&&Math.abs(wrapTo(angle))<UPPER){
  angle=other+side*SEP
  if(Math.abs(within(H,i,angle))>margin)return NaN
 }
 return wrapTo(angle-H.home[i]-w)
}
// w: the wheel now. A hand whose way crosses the other forearm (seen from the seat: from that hand down and out
// to its elbow) goes over it, higher and a little slower.
function lift(H,i,to,w){
 const h=H[i],turn=wrapTo(to-h.at),chord=2*Math.abs(Math.sin(turn/2))
 h.mode=REACH;h.from=h.at;h.to=h.at+turn;h.u=0;h.s=0;h.time=Math.max(.12,HOP+RUN*chord);h.lift=.06+CLEAR*chord
 const a=seen(H,i,w),b=a+turn,o=seen(H,1-i,w),ax=Math.sin(a),ay=Math.cos(a),bx=Math.sin(b)-ax,by=Math.cos(b)-ay
 const ox=Math.sin(o),oy=Math.cos(o),ex=(i?-1.3:1.3)-ox,ey=-1.5-oy,den=bx*ey-by*ex
 if(Math.abs(den)>1e-6){
  const t=((ox-ax)*ey-(oy-ay)*ex)/den,u=((ox-ax)*by-(oy-ay)*bx)/den
  if(t>-.1&&t<1.1&&u>-.1&&u<1.1){h.lift=Math.max(h.lift,OVERARM);h.time*=1.3}
 }
}
// The end of an arc is soft: over the last EDGE of it the hand gives way more and more, and stops at the end.
const EDGE=12*rad
const soft=(e,half)=>{const free=half-EDGE,past=Math.abs(e)-free;return past<=0?e:Math.sign(e)*(free+EDGE*(1-Math.exp(-past/EDGE)))}
// Where the rim would have to carry a hand for it to give way to e.
const firm=(e,half)=>{const free=half-EDGE,past=Math.abs(e)-free;return past<=0?e:Math.sign(e)*(free-EDGE*Math.log(Math.max(1e-3,1-past/EDGE)))}
// One frame of both hands. w: the wheel, speed: how fast it turns, rest: what it still has to turn.
// A hand on the far side of the wheel (the left right of the hub, the right left of it) has its arm across the
// driver: it is the first to take a new hold.
const crossed=(H,i,w)=>Math.sin(seen(H,i,w))*(i?1:-1)<-.2
function hands(H,w,speed,rest,dt){
 const fast=Math.abs(speed)>FAST,way=Math.abs(speed)>1e-4?Math.sign(speed):Math.sign(rest),step=speed*dt
 H.still=true
 H.quiet=Math.abs(speed)<40*rad&&Math.abs(rest)<6*rad?H.quiet+dt:0
 let busy=H[0].mode===REACH||H[1].mode===REACH
 for(let i=0;i<2;i++){
  const h=H[i],half=H.half[i]
  if(h.mode===REACH){
   h.u+=dt/h.time
   // A hand in the air is not carried by the wheel: it left from where it was, as the driver sees it. The wheel goes
   // on turning under it, and where it lands stays inside its arc.
   h.from-=step
   const e=wrapTo(H.home[i]+h.to+w-H.mid[i]),free=half-EDGE
   if(Math.abs(e)>free)h.to+=Math.sign(e)*free-e
   if(h.u>=1){h.mode=HOLD;h.at=wrapTo(h.to);h.u=h.s=0}
   else h.s=h.u*h.u*(3-2*h.u)
   continue
  }
  // Carried towards the end of its arc, the hand lets the rim slide through: pin is where the rim would have taken it.
  // The moment the wheel comes back, it holds again.
  if(h.mode===SLIDE){
   if(h.pin*way<0||Math.abs(h.pin+step)<=half-EDGE)h.mode=HOLD
   else{h.pin+=step;h.at=wrapTo(H.mid[i]+soft(h.pin,half)-H.home[i]-w)}
  }
  if(h.mode===HOLD){
   const e=wrapTo(seen(H,i,w)-H.mid[i])
   if(e*way>half-EDGE){h.mode=SLIDE;h.pin=firm(e,half)}
  }
 }
 if(!fast&&!busy){
  const land=T.MathUtils.clamp(speed*(HOP+RUN),-Math.abs(rest),Math.abs(rest))
  // The hand with its arm across goes first.
  const first=crossed(H,1,w)&&!crossed(H,0,w)?1:0
  for(let n=0;n<2;n++){
   const i=n?1-first:first,h=H[i],o=H[1-i]
   if(busy||o.mode!==HOLD)continue
   if(h.mode===SLIDE){
    // A sliding hand takes a new hold as soon as the other one has the wheel.
    const to=choose(H,i,w+land,rest-land,seen(H,1-i,w)+land)
    if(to===to&&Math.abs(wrapTo(to-h.at))>SETTLE/2){lift(H,i,to,w);busy=true}
   }else if(Math.abs(rest)>FAR){
    // A long turn that would leave the hand far from where it rests: a new hold now.
    const end=seen(H,i,w)+rest,stay=choose(H,i,w+rest,0,NaN)
    if(stay===stay&&Math.abs(wrapTo(H.home[i]+stay+w+rest-end))>FAR){
     const to=choose(H,i,w+land,rest-land,seen(H,1-i,w)+land)
     if(to===to&&Math.abs(wrapTo(to-h.at))>FAR){lift(H,i,to,w);busy=true}
    }
   }
  }
  // At rest a sliding hand closes where it is, then each hand goes back to where it would rather be: the one with
  // its arm across first, then the one further away.
  if(H.quiet>.12&&!busy){
   for(let i=0;i<2;i++)if(H[i].mode===SLIDE)H[i].mode=HOLD
   let far=SETTLE,who=-1,where=0
   for(let n=0;n<2;n++){
    const i=n?1-first:first,to=choose(H,i,w,0,seen(H,1-i,w)),gap=to===to?wrapTo(to-H[i].at):0,off=Math.abs(gap)
    if(off>far&&!(who>=0&&crossed(H,who,w))){far=off;who=i;where=to}
    // A little off: the hand shuffles along the rim to it.
    else if(off>1e-9&&off<=SETTLE){H[i].at+=T.MathUtils.clamp(gap,-SHUFFLE*dt,SHUFFLE*dt);H.still=false}
   }
   if(who>=0)lift(H,who,where,w)
  }
 }
 // Fingers: open off the rim and while it slides through, closed on a hold.
 for(let i=0;i<2;i++){
  const h=H[i],want=h.mode===SLIDE?.6:h.mode===REACH&&h.u<.7?1:0
  h.open+=T.MathUtils.clamp(want-h.open,-dt/SHUT,dt/OPEN)
 }
}
function fingers(d,H){
 for(let i=0;i<2;i++){
  const a=d.arms[i];if(a.open===H[i].open)continue
  a.open=H[i].open
  for(let n=0;n<a.fingers.length;n++){const f=a.fingers[n];f.bone.quaternion.copy(f.closed).slerp(f.open,a.open*.7)}
 }
}

// ---- in the car ---------------------------------------------------------------
const spin=new T.Quaternion(),axis=v(0,0,1)
// Turns the car's steering wheel to where b steers (b.steer: -1 left, 1 right) and lets the hands follow. dt 0 keeps
// it still.
export function steerCar(rig,b,dt){
 const helm=rig.car.helm;if(!helm)return
 const H=lively?rig.hands:null
 if(rig.lively!==!!H){
  // Switched in the settings: the hands start from the wheel's own grips again.
  rig.lively=!!H
  if(rig.hands){for(const h of rig.hands){h.mode=HOLD;h.at=0;h.open=0}rig.hands.moved=true;if(rig.body)fingers(rig.body,rig.hands)}
 }
 let speed=0,to=rig.turned??0
 if(dt||rig.turned===undefined){
  const steer=T.MathUtils.clamp(b.steer||0,-1,1)
  to=H?b.sm?T.MathUtils.clamp((b.wheel||0)/.8,-1,1)*WIDE:steer*lock(Math.hypot(b.vx||0,b.vz||0)):steer*TURN
  let now=rig.turned===undefined?to:rig.turned+(to-rig.turned)*(1-Math.exp(-dt*14))
  if(H&&dt&&rig.turned!==undefined)now=rig.turned+T.MathUtils.clamp(now-rig.turned,-SPIN*dt,SPIN*dt)
  const same=rig.turned!==undefined&&Math.abs(now-rig.turned)<1e-5
  if(same&&!H)return
  if(!same){if(dt&&rig.turned!==undefined)speed=(now-rig.turned)/dt;rig.turned=now}
 }
 if(H&&dt){
  hands(H,rig.turned,speed,to-rig.turned,dt)
  // Nothing moved and nothing is about to: the pose of the last frame still stands.
  const idle=!speed&&H.still&&H[0].mode===HOLD&&H[1].mode===HOLD&&!H[0].open&&!H[1].open
  if(idle&&!H.moved)return
  H.moved=!idle
 }
 helm.quaternion.copy(helm.userData.rest).multiply(spin.setFromAxisAngle(axis,-rig.turned))
 if(rig.body){hold(rig.body,helm,rig.seat,H);if(H)fingers(rig.body,H)}
}
// Wheel straight again, for the garage.
export function restCar(rig){const h=rig.car.helm;if(h)h.quaternion.copy(h.userData.rest);rig.body?.skeleton.dispose();rig.body=null;rig.eye=null;rig.turned=undefined;rig.hands=null;rig.lively=undefined}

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
  // Packed pictures bring their mean tone along (scripts/pack-textures.mjs).
  const own=m.userData.mean
  if(own)c.multiply(new T.Color().setRGB(own[0]/255,own[1]/255,own[2]/255,T.SRGBColorSpace))
  else try{context.drawImage(m.map.image,0,0,1,1);const [r,g,b]=context.getImageData(0,0,1,1).data;c.multiply(new T.Color().setRGB(r/255,g/255,b/255,T.SRGBColorSpace))}catch{}
  mean.set(m,c)
 }
 return mean.get(m).clone()
}
const figureMaterial=new T.MeshStandardMaterial({vertexColors:true,roughness:.7})
// A car without a wheel of its own (the One:1 shell) gets one where its seat says, for the hands only.
function helmOf(rig,seat){
 if(rig.car.helm)return rig.car.helm
 const h=new T.Object3D();h.position.set(...seat.helm.slice(0,3));h.quaternion.setFromAxisAngle(v(1,0,0),-seat.helm[3]*rad);h.userData.grips=[[-.16,.02],[.16,.02]]
 return h
}
export function seatFigure(templates,rig,b){
 const seat=seatOf(rig.id,'m',rig.car.helm);if(!seat)return null
 const d=pose(templates[0],seat);hold(d,helmOf(rig,seat),seat,null)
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
 rig.seat=seat;rig.body=body;rig.turned=undefined;rig.lively=undefined
 // Hands that take new holds need a round rim: road cars. Yokes and formula wheels keep both hands on their grips.
 rig.hands=rig.car.helm&&rig.car.helm.userData.radius>=ROUND?reach(rig,rig.car.helm):null
 // The cockpit camera sits at the driver's eyes, in cars with a cabin and a wheel of their own.
 rig.eye=rig.car.helm&&seat.cockpit!==false?outward(body,body.eye,v(0,0,0)):null
 const holder=new T.Group();holder.userData.driver=true;holder.add(body.root);rig.group.add(holder)
 if(rig.car.helm)steerCar(rig,b,0);else hold(body,helmOf(rig,seat),seat,null)
 return holder
}
