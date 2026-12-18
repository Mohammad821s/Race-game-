// Hands on the steering wheel, for every car and both drivers. node hands.mjs
// Every steering wheel a car can come with (standard and Ultra models) turns from full left to full right in
// one-degree steps (70 degrees, the full lock donuts and drift counter-steer use), then flicks left and right at
// game speed. Checked at every step: no bone of the arm changes length (chest, collarbone, upper arm, forearm, hand,
// fist), the fist stays on the wheel's grip, the arm's skin keeps its shape (what one bone carries stays rigid, joints
// stretch only as the model's own weights make them, and the few triangles steering folds over in the elbow crease
// stay out of sight), the elbows stay outside and below the arm and never jump, and the collarbones, chest lean and
// twist only help a little. Exits with 1 when something fails.
import fs from 'node:fs'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
import * as T from 'three'
const DIST=fileURLToPath(new URL('./dist/',import.meta.url))
// The game's own files from dist/, fetched the way the browser would.
globalThis.self=globalThis;globalThis.createImageBitmap=async()=>({width:1,height:1,close(){}})
globalThis.ProgressEvent??=class{constructor(type,o){Object.assign(this,o);this.type=type}}
const web=globalThis.fetch
globalThis.Request=class{constructor(url,o={}){Object.assign(this,o);this.url=String(url)}}
globalThis.fetch=async(q,o)=>{
 const url=typeof q==='string'?q:q.url??String(q)
 if(/^(blob|data):/.test(url))return web(url,o)
 return new Response(fs.readFileSync(url.startsWith('file:')?fileURLToPath(url):path.join(DIST,url.split(/[?#]/)[0])))
}
const {driversReady,seatDriver,steerCar,handMotion}=await import('./dist/drivers.js')
const {seats}=await import('./dist/seats.js')
const {helms}=await import('./dist/helms.js')
const {cars}=await import('./dist/cars.js')

// bone: length change. grip: metres. rigid: change of what one bone carries alone. stretch: joint skin against the longer
// of its model and centred length (the female model's own shoulder blend gives 2.9, as before this check existed).
// seen: share of a picture. jump: metres of elbow travel per degree of wheel. clav, lean, twist: degrees, as drivers.js.
const LIMIT={bone:.01,grip:.002,rigid:.002,stretch:3,seen:.001,jump:.015,clav:20.01,lean:6.01,twist:10.01}
const rad=Math.PI/180,v=()=>new T.Vector3()
const templates=await driversReady()

// The steering wheel pivots exactly as vehicles.js mounts them; the Scuderia borrows the MCL60 wheel.
function pivot(x,y,z,rake,radius,grips,yaw=0){
 const h=new T.Group();h.position.set(x,y,z);h.rotation.set(-rake*rad,yaw*rad,0)
 h.userData={rest:h.quaternion.clone(),radius,grips};return h
}
function wheels(id){
 // Standard and Ultra models often share one wheel: each different wheel once.
 const seen=new Set(),out=[]
 for(const [key,[x,y,z,rake,radius,grips,,yaw=0,pull=0]] of Object.entries(helms[id]||{})){
  const same=JSON.stringify([x,y,z,rake,radius,grips,yaw,pull]);if(seen.has(same))continue;seen.add(same)
  const h=pivot(x,y,z,rake,radius,grips,yaw);if(pull)h.translateZ(pull);out.push([key,h])
 }
 if(id==='ferrari-scuderia-f1'){const [x,y,z,rake,grip]=seats[id].helm;out.push(['MCL60 wheel',pivot(x,y,z,rake,.104*grip/.09,[[-grip,0,0],[grip,0,0]])])}
 return out.length?out:[['no wheel',null]]
}

// Chest, collarbone (where the model has one), upper arm, forearm and hand.
const chain=(t,l)=>{const c=l.clav??t.root.getObjectByName(l.upper).parent.name;return [t.chest,...(c===t.chest?[]:[c]),l.upper,l.fore,l.hand]}
// What the template says before any posing: joint distances (in metres once seated) and the fist in the hand's frame.
function reference(d){
 const t=d.t,at=n=>t.root.worldToLocal(t.root.getObjectByName(n).getWorldPosition(v()))
 t.root.updateMatrixWorld(true)
 return t.arms.map(l=>{
  const pts=chain(t,l).map(at),hand=t.root.getObjectByName(l.hand)
  const fist=hand.worldToLocal(t.root.localToWorld(l.at[3].clone()))
  pts.push(l.at[3].clone())
  return {fist,len:pts.slice(1).map((p,k)=>p.distanceTo(pts[k])*d.scale)}
 })
}
// The skin: what one arm bone carries alone, the arm's edges with their length in the model, and the head, which the
// cockpit camera does not see.
function skinOf(d){
 const arm=new Set(),head=new Set();for(const a of d.arms){arm.add(a.clav??a.upper.parent);a.upper.traverse(o=>{if(o.isBone)arm.add(o)})}
 d.bone[d.t.head].traverse(o=>{if(o.isBone)head.add(o)})
 const meshes=[],model=new Map();d.root.traverse(o=>{if(o.isSkinnedMesh)meshes.push(o)})
 d.t.root.updateMatrixWorld(true);d.t.root.traverse(o=>{if(o.isSkinnedMesh)model.set(o.geometry,o)})
 return meshes.map(o=>{
  const g=o.geometry,n=g.attributes.position.count,si=g.attributes.skinIndex,sw=g.attributes.skinWeight,rigid=[],isArm=new Uint8Array(n),isHead=new Uint8Array(n)
  for(let i=0;i<n;i++){let h=0;for(let k=0;k<4;k++){const b=o.skeleton.bones[si.getComponent(i,k)],w=sw.getComponent(i,k)
   if(w>=.999&&arm.has(b))rigid.push([i,b]);if(w>.05&&arm.has(b))isArm[i]=1;if(head.has(b))h+=w}isHead[i]=h>.5}
  const idx=g.index?.array,tris=idx?idx.length/3:n/3,at=k=>idx?idx[k]:k,m=model.get(g),edges=new Map(),top=new Uint8Array(tris)
  for(let f=0;f<tris;f++){top[f]=isHead[at(f*3)]&&isHead[at(f*3+1)]&&isHead[at(f*3+2)]
   for(let j=0;j<3;j++){const p=at(f*3+j),q=at(f*3+(j+1)%3);if(!isArm[p]&&!isArm[q])continue
    const key=p<q?p*1e6+q:q*1e6+p;if(!edges.has(key))edges.set(key,[p,q,m.getVertexPosition(p,v()).applyMatrix4(m.matrixWorld).distanceTo(m.getVertexPosition(q,v()).applyMatrix4(m.matrixWorld))*d.scale])}}
  return {o,rigid,at,tris,top,edges:[...edges.values()].filter(e=>e[2]>=.005),far:null,centre:null,long:null}
 })
}
// A triangle is folded when its normal points against the one its bones' blended turn would give it.
const A=new T.Matrix3(),M=new T.Matrix3(),W=new T.Matrix3(),B=new T.Matrix3(),Bi=new T.Matrix3()
const pa=v(),pb=v(),pc=v(),n0=v(),n1=v(),e1=v(),e2=v()
function folds(s){
 const g=s.o.geometry,pos=g.attributes.position,si=g.attributes.skinIndex,sw=g.attributes.skinWeight,sk=s.o.skeleton,n=pos.count
 sk.update();const bm=sk.boneMatrices,L=new Float64Array(n*9),P=new Float64Array(n*3)
 for(let i=0;i<n;i++){
  for(let k=0;k<4;k++){const w=sw.getComponent(i,k);if(!w)continue;const b=si.getComponent(i,k)*16
   for(let c=0;c<3;c++)for(let r=0;r<3;r++)L[i*9+c*3+r]+=w*bm[b+c*4+r]}
  s.o.getVertexPosition(i,pa).applyMatrix4(s.o.matrixWorld);P[i*3]=pa.x;P[i*3+1]=pa.y;P[i*3+2]=pa.z
 }
 W.setFromMatrix4(s.o.matrixWorld);B.setFromMatrix4(s.o.bindMatrix);Bi.setFromMatrix4(s.o.bindMatrixInverse)
 const idx=g.index?.array,tris=idx?idx.length/3:n/3,at=k=>idx?idx[k]:k,out=new Uint8Array(tris)
 for(let f=0;f<tris;f++){
  const a=at(f*3),b=at(f*3+1),c=at(f*3+2)
  pa.fromBufferAttribute(pos,a);pb.fromBufferAttribute(pos,b);pc.fromBufferAttribute(pos,c)
  n0.crossVectors(e1.subVectors(pb,pa),e2.subVectors(pc,pa));if(n0.lengthSq()<1e-14)continue
  e1.set(P[b*3]-P[a*3],P[b*3+1]-P[a*3+1],P[b*3+2]-P[a*3+2]);e2.set(P[c*3]-P[a*3],P[c*3+1]-P[a*3+1],P[c*3+2]-P[a*3+2])
  if(n1.crossVectors(e1,e2).lengthSq()<4e-12)continue
  for(let k=0;k<9;k++)A.elements[k]=(L[a*9+k]+L[b*9+k]+L[c*9+k])/3
  M.copy(W).multiply(Bi).multiply(A).multiply(B);const det=M.determinant();M.invert().transpose().multiplyScalar(det)
  if(n0.applyMatrix3(M).dot(n1)<0)out[f]=1
 }
 return {out,P}
}

// What can be seen from a point: a depth buffer of every triangle of the driver that three.js would draw (faces culled
// as their material says), its own body the only cover (the car hides more). Returns the triangle (offset by each
// mesh's base) that owns each pixel.
const zbuf=new Float32Array(1600*1024),own=new Int32Array(1600*1024)
function view(skin,from,f,fov,cockpit,WI,HE){
 const r=v().crossVectors(f,v().set(0,1,0)).normalize(),u=v().crossVectors(r,f),k=HE/2/Math.tan(fov*rad/2),size=WI*HE
 const X=[0,0,0],Y=[0,0,0],Z=[0,0,0];zbuf.fill(Infinity,0,size);own.fill(-1,0,size)
 let base=0
 for(const s of skin){
  const P=s.P,side=s.o.material.side,mirror=s.o.matrixWorld.determinant()<0
  for(let t=0;t<s.tris;t++){
   if(cockpit&&s.top[t])continue
   if(side!==T.DoubleSide){
    const a=s.at(t*3),b=s.at(t*3+1),c=s.at(t*3+2),ux=P[b*3]-P[a*3],uy=P[b*3+1]-P[a*3+1],uz=P[b*3+2]-P[a*3+2],wx=P[c*3]-P[a*3],wy=P[c*3+1]-P[a*3+1],wz=P[c*3+2]-P[a*3+2]
    const facing=((uy*wz-uz*wy)*(from.x-P[a*3])+(uz*wx-ux*wz)*(from.y-P[a*3+1])+(ux*wy-uy*wx)*(from.z-P[a*3+2])>0)!==mirror
    if(facing!==(side===T.FrontSide))continue
   }
   let near=false
   for(let j=0;j<3;j++){const i=s.at(t*3+j),dx=P[i*3]-from.x,dy=P[i*3+1]-from.y,dz=P[i*3+2]-from.z,z=dx*f.x+dy*f.y+dz*f.z
    if(z<.05){near=true;break}
    X[j]=WI/2+k*(dx*r.x+dy*r.y+dz*r.z)/z;Y[j]=HE/2-k*(dx*u.x+dy*u.y+dz*u.z)/z;Z[j]=z}
   if(near)continue
   const area=(X[1]-X[0])*(Y[2]-Y[0])-(X[2]-X[0])*(Y[1]-Y[0]);if(Math.abs(area)<1e-9)continue
   const x0=Math.max(0,Math.floor(Math.min(...X))),x1=Math.min(WI-1,Math.ceil(Math.max(...X))),y0=Math.max(0,Math.floor(Math.min(...Y))),y1=Math.min(HE-1,Math.ceil(Math.max(...Y)))
   for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
    const px=x+.5,py=y+.5,w0=((X[1]-px)*(Y[2]-py)-(X[2]-px)*(Y[1]-py))/area,w1=((X[2]-px)*(Y[0]-py)-(X[0]-px)*(Y[2]-py))/area,w2=1-w0-w1
    if(w0<0||w1<0||w2<0)continue
    const z=w0*Z[0]+w1*Z[1]+w2*Z[2],p=y*WI+x
    if(z<zbuf[p]){zbuf[p]=z;own[p]=base+t}
   }
  }
  base+=s.tris
 }
 return own.subarray(0,size)
}
// The share of the picture that triangles folded by steering take: from the cockpit camera as scene.js aims it
// (eyes, 77 degrees high at full speed and zoom, 16:9, tipped down a little and turned with the wheel), and from nine
// places around the car two metres out (the car itself left out, so this sees more than any game camera).
const AROUND=[[0,.35,-1],[-.7,.35,-.7],[-1,.35,0],[-.7,.6,.7],[0,.6,1],[.7,.6,.7],[1,.35,0],[.7,.35,-.7],[0,1,-.15]].map(([x,y,z])=>v().set(x,y,z).normalize())
function seen(skin,rig,centre,steer){
 const folded=new Set();let base=0
 for(const s of skin){for(let t=0;t<s.tris;t++)if(s.now[t]&&!s.centre[t])folded.add(base+t);base+=s.tris}
 if(!folded.size)return 0
 const share=own=>{let n=0;for(let p=0;p<own.length;p++)if(own[p]>=0&&folded.has(own[p]))n++;return n/own.length}
 let most=0
 if(rig.eye){const look=T.MathUtils.clamp(steer*.1,-.16,.16)
  most=share(view(skin,rig.eye,v().set(Math.sin(look),-Math.tan(.1),-Math.cos(look)).normalize(),77,true,1600,900))}
 for(const d of AROUND)most=Math.max(most,share(view(skin,v().copy(centre).addScaledVector(d,2),v().copy(d).negate(),45,false,1024,1024)))
 return most
}

const fails=[],rows=[]
let time=0,calls=0
// ---- 1. Hand motion off: both hands on the wheel's own grips, 70 degrees each way, as in v16.32 ------------------
handMotion(false)
const still={steer:0}
// node hands.mjs motion: only the second half.
for(const [i,[id]] of process.argv.includes('motion')?[]:cars.entries())for(const [key,helm] of wheels(id))for(const who of ['m','f']){
 const group=new T.Group(),obj=new T.Group();group.add(obj);if(helm)obj.add(helm)
 const rig={id,i,car:{helm},group}
 if(!seatDriver(templates,rig,{i:0,steer:0},who==='f')){fails.push(`${id} ${who}: no seat`);continue}
 const d=rig.body,ref=reference(d),skin=skinOf(d),name=`${id} ${who}${helm?' '+key:''}`
 const worst={bone:0,grip:0,rigid:0,stretch:0,folds:0,seen:0,centre:0,jump:0,clav:0,lean:0,twist:0,wrist:0,elbow:180,out:1}
 const grip=(k,out)=>{const [x,y,z=0]=helm.userData.grips[k],t=(rig.seat.grip||0)*rad*Math.sign(x)
  return out.set(x*Math.cos(t)-y*Math.sin(t),x*Math.sin(t)+y*Math.cos(t),z).applyMatrix4(helm.matrixWorld)}
 const last=[null,null]
 // Bones, fist on the grip, elbows, wrists, and how far the chest and collarbones went.
 function check(fine){
  group.updateMatrixWorld(true)
  d.arms.forEach((a,k)=>{
   const p=chain(d.t,d.t.arms[k]).map(n=>d.bone[n].getWorldPosition(v()))
   p.push(a.hand.localToWorld(ref[k].fist.clone()))
   for(let j=1;j<p.length;j++)worst.bone=Math.max(worst.bone,Math.abs(p[j].distanceTo(p[j-1])/ref[k].len[j-1]-1))
   const [S,E,Wr,F]=p.slice(-4)
   if(helm)worst.grip=Math.max(worst.grip,F.distanceTo(grip(k,v())))
   const u=E.clone().sub(S).normalize(),f=Wr.clone().sub(E).normalize(),h=F.clone().sub(Wr).normalize()
   worst.elbow=Math.min(worst.elbow,180-Math.acos(T.MathUtils.clamp(u.dot(f),-1,1))/rad)
   worst.wrist=Math.max(worst.wrist,Math.acos(T.MathUtils.clamp(f.dot(h),-1,1))/rad)
   // The elbow sits outside and below the line from shoulder to wrist (x: the driver's right).
   const line=Wr.clone().sub(S),off=E.clone().sub(S).addScaledVector(line,-E.clone().sub(S).dot(line)/line.lengthSq()).normalize()
   worst.out=Math.min(worst.out,off.dot(v().set(k?1:-1,-1,0).normalize()))
   if(fine&&last[k])worst.jump=Math.max(worst.jump,E.distanceTo(last[k]))
   last[k]=E
   worst.clav=Math.max(worst.clav,(a.turn||0)/rad)
  })
  worst.lean=Math.max(worst.lean,Math.abs(d.lean||0)/rad);worst.twist=Math.max(worst.twist,Math.abs(d.twist||0)/rad)
 }
 // The skin: rigid parts against the centred wheel, joint skin against the longer of its model and centred length,
 // and triangles steering folds over: how many, and how many of them can be seen.
 const middle=v()
 function skinCheck(centre,look){
  group.updateMatrixWorld(true)
  let added=0
  for(const s of skin){
   const {out,P}=folds(s),dist=s.rigid.map(([i,b])=>s.o.getVertexPosition(i,v()).applyMatrix4(s.o.matrixWorld).distanceTo(b.getWorldPosition(v())))
   const len=([p,q])=>Math.hypot(P[p*3]-P[q*3],P[p*3+1]-P[q*3+1],P[p*3+2]-P[q*3+2])
   s.now=out;s.P=P
   if(centre){s.centre=out;s.far=dist;s.long=s.edges.map(e=>Math.max(len(e),e[2]));worst.centre+=out.reduce((x,y)=>x+y,0);continue}
   dist.forEach((x,j)=>{if(s.far[j]>.01)worst.rigid=Math.max(worst.rigid,Math.abs(x/s.far[j]-1))})
   s.edges.forEach((e,j)=>{worst.stretch=Math.max(worst.stretch,len(e)/s.long[j])})
   for(let t=0;t<out.length;t++)if(out[t]&&!s.centre[t])added++
  }
  if(centre){middle.copy(d.arms[0].upper.getWorldPosition(v())).add(d.arms[1].upper.getWorldPosition(v())).multiplyScalar(.5);return}
  worst.folds=Math.max(worst.folds,added)
  if(look&&added)worst.seen=Math.max(worst.seen,seen(skin,rig,middle,rig.turned/(70*rad)))
 }
 if(helm){
  steerCar(rig,still,10);skinCheck(true)
  for(let a=-70;a<=70;a++){
   rig.turned=a*rad;steerCar(rig,still,0);check(true)
   if(a%5===0)skinCheck(false,a%10===0)
  }
  // Flicked at game speed: full left, full right, every quarter second, 60 frames a second.
  rig.turned=0
  const b={steer:0};for(let f=0;f<240;f++){b.steer=Math.floor(f/15)%2?1:-1;const t0=performance.now();steerCar(rig,b,1/60);time+=performance.now()-t0;calls++;check(false)}
 }else{skinCheck(true);check(false)} // no wheel (One:1): hands rest on an imagined one, bones still checked
 const bad=[]
 if(worst.bone>LIMIT.bone)bad.push(`bone length ${(worst.bone*100).toFixed(2)}%`)
 if(worst.grip>LIMIT.grip)bad.push(`fist ${(worst.grip*1000).toFixed(1)} mm off the grip`)
 if(worst.rigid>LIMIT.rigid)bad.push(`rigid skin ${(worst.rigid*100).toFixed(2)}%`)
 if(worst.stretch>LIMIT.stretch)bad.push(`joint skin stretched ${worst.stretch.toFixed(2)} times`)
 if(worst.seen>LIMIT.seen)bad.push(`triangles folded by steering fill ${(worst.seen*100).toFixed(3)}% of a view`)
 if(worst.out<=0)bad.push('elbow inside or above the arm')
 if(worst.jump>LIMIT.jump)bad.push(`elbow jumps ${(worst.jump*1000).toFixed(0)} mm in one degree`)
 if(worst.clav>LIMIT.clav||worst.lean>LIMIT.lean||worst.twist>LIMIT.twist)bad.push('collarbone or chest beyond its limit')
 if(bad.length)fails.push(`${name}: ${bad.join(', ')}`)
 rows.push(`${bad.length?'FAIL':'ok  '} ${name.padEnd(48)} bone ${(worst.bone*100).toFixed(3)}%  grip ${(worst.grip*1000).toFixed(1)} mm  rigid ${(worst.rigid*100).toFixed(3)}%  stretch ${worst.stretch.toFixed(2)}  folds +${worst.folds} seen ${(worst.seen*100).toFixed(3)}% (${worst.centre} seated)  elbow ${worst.elbow.toFixed(0)}° out ${worst.out.toFixed(2)} jump ${(worst.jump*1000).toFixed(1)} mm  wrist ${worst.wrist.toFixed(0)}°  collar ${worst.clav.toFixed(1)}° lean ${worst.lean.toFixed(1)}° twist ${worst.twist.toFixed(1)}°`)
 d.skeleton.dispose()
}
console.log(rows.join('\n'))
if(calls)console.log(`Arms: ${(time/calls*1000).toFixed(1)} µs per driver per frame (${calls} frames)`)
const legacy=rows.length

// ---- 2. Hand motion on: the hands hold, slide and take new holds (round wheels) ----------------------------------
// Every round wheel and both drivers, 60 frames a second: a slow turn from lock to lock at walking pace, the keys
// thrown from side to side, the same at speed, a slide with counter-steer, and 40 s of steering at random.
// Checked at every frame: no arm bone changes length; a hand that holds or slides sits on the rim (a hand on its way
// to a new hold is the only one off it); no wrist or elbow jumps; the forearms stay clear of each other and of the
// chest, and on the driver's side of the wheel; collarbones, lean and twist within their limits.
// pop: metres a wrist or elbow may move in one frame (6 m/s). apart: metres between the two forearms' centre lines.
const NEW={pop:.1,apart:.045,chest:.1,plane:-.001}
handMotion(true)
const seg=(p1,q1,p2,q2)=>{ // closest distance between two segments
 const d1=q1.clone().sub(p1),d2=q2.clone().sub(p2),r=p1.clone().sub(p2),a=d1.dot(d1),e=d2.dot(d2),f=d2.dot(r),c=d1.dot(r),b=d1.dot(d2),den=a*e-b*b
 let s=den>1e-12?T.MathUtils.clamp((b*f-c*e)/den,0,1):0,t=(b*s+f)/e
 if(t<0){t=0;s=T.MathUtils.clamp(-c/a,0,1)}else if(t>1){t=1;s=T.MathUtils.clamp((b-c)/a,0,1)}
 return p1.clone().addScaledVector(d1,s).distanceTo(p2.clone().addScaledVector(d2,t))
}
let seed=12345
const rnd=()=>(seed=(seed*1664525+1013904223)>>>0)/4294967296
const rows2=[],totals={busy:0,moving:0,holds:0,slides:0,frames:0,off:0,both:0,time:0,calls:0,turn:0}
for(const [i,[id]] of cars.entries())for(const [key,helm] of wheels(id))for(const who of ['m','f']){
 if(!helm)continue
 const group=new T.Group(),obj=new T.Group();group.add(obj);obj.add(helm)
 const rig={id,i,car:{helm},group}
 if(!seatDriver(templates,rig,{i:0,steer:0},who==='f'))continue
 const H=rig.hands;if(!H)continue
 const d=rig.body,ref=reference(d),name=`${id} ${who} ${key}`
 const worst={bone:0,grip:0,pop:0,apart:9,chest:9,plane:9,clav:0,lean:0,twist:0,turn:0,holds:0,off:0,both:0,wrist:0,elbow:180,stretch:0,legs:9}
 const at=(k,out)=>{const [x,y,z=0]=helm.userData.grips[k],t=(rig.seat.grip||0)*rad*Math.sign(x)+(-H[k].at)
  return out.set(x*Math.cos(t)-y*Math.sin(t),x*Math.sin(t)+y*Math.cos(t),z).applyMatrix4(helm.matrixWorld)}
 const last=[null,null,null,null],was=[0,0],axis=v(),centre=v(),spine=[v(),v(),v()]
 function check(dt){
  group.updateMatrixWorld(true)
  axis.set(0,0,1).transformDirection(helm.matrixWorld);centre.setFromMatrixPosition(helm.matrixWorld)
  spine[0].setFromMatrixPosition(d.bone[d.t.pelvis].matrixWorld);spine[1].setFromMatrixPosition(d.bone[d.t.chest].matrixWorld);spine[2].setFromMatrixPosition(d.bone[d.t.head].matrixWorld)
  const fore=[]
  d.arms.forEach((a,k)=>{
   const p=chain(d.t,d.t.arms[k]).map(n=>d.bone[n].getWorldPosition(v()))
   p.push(a.hand.localToWorld(ref[k].fist.clone()))
   for(let j=1;j<p.length;j++)worst.bone=Math.max(worst.bone,Math.abs(p[j].distanceTo(p[j-1])/ref[k].len[j-1]-1))
   const [S,E,Wr,F]=p.slice(-4)
   if(H[k].mode!==2)worst.grip=Math.max(worst.grip,F.distanceTo(at(k,v())))
   else worst.off++
   if(H[k].mode===2&&was[k]!==2)worst.holds++
   was[k]=H[k].mode
   if(dt){for(const [n,q] of [[k*2,Wr],[k*2+1,E]])if(last[n])worst.pop=Math.max(worst.pop,q.distanceTo(last[n])*(1/60)/dt)}
   last[k*2]=Wr;last[k*2+1]=E
   fore.push([E,Wr,F])
   // Forearm and hand on the driver's side of the wheel: neither wrist nor elbow closer to the wheel's plane than the fist.
   worst.plane=Math.min(worst.plane,Wr.clone().sub(centre).dot(axis)-F.clone().sub(centre).dot(axis),E.clone().sub(centre).dot(axis)-F.clone().sub(centre).dot(axis))
   worst.chest=Math.min(worst.chest,seg(E,Wr,spine[0],spine[1]),seg(E,Wr,spine[1],spine[2]))
   const u=E.clone().sub(S).normalize(),f=Wr.clone().sub(E).normalize(),h=F.clone().sub(Wr).normalize()
   worst.elbow=Math.min(worst.elbow,180-Math.acos(T.MathUtils.clamp(u.dot(f),-1,1))/rad)
   worst.wrist=Math.max(worst.wrist,Math.acos(T.MathUtils.clamp(f.dot(h),-1,1))/rad)
   worst.clav=Math.max(worst.clav,(a.turn||0)/rad)
   worst.stretch=Math.max(worst.stretch,d.stretch[k?'armR':'armL'])
  })
  if(H[0].mode===2&&H[1].mode===2)worst.both++
  worst.apart=Math.min(worst.apart,seg(fore[0][0],fore[0][1],fore[1][0],fore[1][1]),seg(fore[0][1],fore[0][2],fore[1][0],fore[1][1]),seg(fore[0][0],fore[0][1],fore[1][1],fore[1][2]),seg(fore[0][1],fore[0][2],fore[1][1],fore[1][2]))
  worst.lean=Math.max(worst.lean,Math.abs(d.lean||0)/rad);worst.twist=Math.max(worst.twist,Math.abs(d.twist||0)/rad)
  worst.turn=Math.max(worst.turn,Math.abs(rig.turned)/rad)
 }
 const b={steer:0,vx:0,vz:0,sm:false,wheel:0},dt=1/60
 seed=12345+rows2.length
 const run=(frames,drive)=>{for(let f=0;f<frames;f++){drive(f/60,f);const before=rig.turned,t0=performance.now();steerCar(rig,b,dt);const took=performance.now()-t0;totals.time+=took;totals.calls++;if(rig.turned!==before||H[0].mode||H[1].mode){totals.busy+=took;totals.moving++}check(dt)}}
 steerCar(rig,b,10);check(0)
 // Slow, lock to lock at walking pace and back to straight.
 run(900,t=>{b.steer=t<3?t/3:t<9?1-(t-3)/3:t<12?-1+(t-9)/3:0})
 // The keys thrown from side to side at a standstill: every quarter second, then held for a second each way.
 run(240,(t,f)=>{b.steer=Math.floor(f/15)%2?1:-1});run(240,(t,f)=>{b.steer=Math.floor(f/60)%2?1:-1});run(60,()=>{b.steer=0})
 // The same at 180 km/h.
 b.vz=-50;run(240,(t,f)=>{b.steer=Math.floor(f/15)%2?1:-1});run(60,()=>{b.steer=0})
 // A slide: the front wheels swing to counter-steer and back, faster and faster.
 b.sm=true;b.vz=-20;run(600,t=>{b.wheel=.8*Math.sin(t*t*.9)});b.sm=false;b.wheel=0;run(60,()=>{b.steer=0})
 // Forty seconds of steering at random: a new aim every 0.1 to 1.2 s, at any speed, sliding now and then.
 let until=0,aim=0
 run(2400,(t,f)=>{if(f>=until){until=f+6+Math.floor(rnd()*66);aim=rnd()<.25?0:rnd()*2-1;b.vz=-rnd()*rnd()*90;b.sm=rnd()<.2}
  b.steer=aim;b.wheel=aim*.8})
 b.sm=false;b.steer=0;b.vz=0;run(120,()=>{})
 const bad=[]
 if(worst.bone>LIMIT.bone)bad.push(`bone length ${(worst.bone*100).toFixed(2)}%`)
 if(worst.grip>LIMIT.grip)bad.push(`fist ${(worst.grip*1000).toFixed(1)} mm off the rim while holding`)
 if(worst.pop>NEW.pop)bad.push(`wrist or elbow jumps ${(worst.pop*1000).toFixed(0)} mm in a frame`)
 if(worst.apart<NEW.apart)bad.push(`forearms ${(worst.apart*1000).toFixed(0)} mm apart`)
 if(worst.chest<NEW.chest)bad.push(`forearm ${(worst.chest*1000).toFixed(0)} mm from the spine`)
 if(worst.plane<NEW.plane)bad.push(`arm through the wheel's plane by ${(-worst.plane*1000).toFixed(0)} mm`)
 if(worst.clav>LIMIT.clav||worst.lean>LIMIT.lean||worst.twist>LIMIT.twist)bad.push('collarbone or chest beyond its limit')
 if(H[0].mode||H[1].mode||Math.abs(H[0].at)>1e-6||Math.abs(H[1].at)>1e-6)bad.push('hands not back on their grips at the end')
 if(bad.length)fails.push(`${name}: ${bad.join(', ')}`)
 totals.holds+=worst.holds;totals.off+=worst.off;totals.both+=worst.both;totals.turn=Math.max(totals.turn,worst.turn)
 rows2.push(`${bad.length?'FAIL':'ok  '} ${name.padEnd(44)} bone ${(worst.bone*100).toFixed(3)}%  grip ${(worst.grip*1000).toFixed(1)} mm  new holds ${String(worst.holds).padStart(3)}  arcs L ${((H.mid[0]-H.half[0])/rad).toFixed(0)}..${((H.mid[0]+H.half[0])/rad).toFixed(0)}° R ${((H.mid[1]-H.half[1])/rad).toFixed(0)}..${((H.mid[1]+H.half[1])/rad).toFixed(0)}°  wheel ${worst.turn.toFixed(0)}°  step ${(worst.pop*1000).toFixed(0)} mm  forearms ${(worst.apart*1000).toFixed(0)} mm  spine ${(worst.chest*1000).toFixed(0)} mm  plane ${(worst.plane*1000).toFixed(0)} mm  elbow ${worst.elbow.toFixed(0)}°  wrist ${worst.wrist.toFixed(0)}°  reach ${worst.stretch.toFixed(3)}  collar ${worst.clav.toFixed(1)}° lean ${worst.lean.toFixed(1)}° twist ${worst.twist.toFixed(1)}°`)
 d.skeleton.dispose()
}
console.log(rows2.join('\n'))
console.log(`Hand motion: ${(totals.busy/totals.moving*1000).toFixed(1)} µs per driver per frame while the wheel turns (${totals.moving} frames), ${(totals.time/totals.calls*1000).toFixed(1)} µs over all ${totals.calls} frames, ${totals.holds} new holds, both hands off the rim in ${totals.both} frames, wheel up to ${totals.turn.toFixed(0)}°`)
if(fails.length){console.error('FAILED\n'+fails.join('\n'));process.exit(1)}
console.log(`Hands on the wheel passed: ${legacy} car, wheel and driver combinations with the hands fixed, ${rows2.length} with hand motion`)
