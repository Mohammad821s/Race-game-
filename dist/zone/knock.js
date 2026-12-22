// Light things on the pavement are really there: a car that meets a cone, a board, a bin, a bicycle or a pile of boxes sends it flying.
// It flies, lands, slides, rolls out and stays where it fell until the car is far away; then it stands in its old place again.
import * as T from 'three'
import {gap,height,ground} from './collide.js'
// how heavy (1 = a full bin), how it sounds
const KINDS=[[/^cone$/,.25,1.9],[/^(box|boxes)$/,.5,1.25],[/^bags?$/,.6,.8],[/^crate$/,.7,1.5],[/^pot_/,.8,1.6],[/^board$/,.55,1.45],[/^bin$/,1,1.1],[/^(bike|scooter)$/,1.3,1.7],[/^tables$/,1.6,1.3],[/^[vsp]\d+$/,.9,1.35]]
export const light=id=>KINDS.find(k=>k[0].test(id))
const CELL=6,MOST=26,FAR=95,key=(x,z)=>(Math.floor(x/CELL)+600)*2000+Math.floor(z/CELL)+600
export function knocking(S,all){
 const E=[],I=[],cells=new Map()
 for(const e of all){const k=light(e.id);if(!k)continue;e.kind=k;e.busy=new Uint8Array(e.n);const b=e.t.box;e.half=new T.Vector3((b[3]-b[0])/2,(b[4]-b[1])/2,(b[5]-b[2])/2);e.mid=new T.Vector3((b[3]+b[0])/2,(b[4]+b[1])/2,(b[5]+b[2])/2);e.round=Math.min(.85,Math.max(.2,Math.min(e.half.x,e.half.z)*.8+Math.max(e.half.x,e.half.z)*.2))
  for(let i=0;i<e.n;i++){const n=E.length;E.push(e);I.push(i);const q=key(e.x[i],e.z[i]);cells.has(q)?cells.get(q).push(n):cells.set(q,[n])}}
 const bodies=[],noises=S.userData.noises||=[]
 const R=new T.Matrix4(),O=new T.Vector3(),W=new T.Vector3(),dq=new T.Quaternion(),tq=new T.Quaternion(),AX=new T.Vector3(),UP=new T.Vector3(0,1,0)
 const free=()=>{let b=bodies.find(b=>!b.e);if(!b){if(bodies.length<MOST){b={e:null,i:0,p:new T.Vector3(),v:new T.Vector3(),w:new T.Vector3(),q:new T.Quaternion(),s:1,home:new T.Matrix4(),still:0,age:0};bodies.push(b)}else{b=bodies.reduce((a,c)=>c.still>a.still||c.still===a.still&&c.age>a.age?c:a);back(b)}}return b}
 // the picture of a thing follows its body
 const show=b=>{const {e,i}=b,M=e.M[i];O.copy(e.mid).multiplyScalar(-b.s).applyQuaternion(b.q).add(b.p);M.compose(O,b.q,W.setScalar(b.s));
  if(e.levels){const at=e.at?.[i]??-1;if(at>=0){e.levels[0].setMatrixAt(at,M);e.levels[0].instanceMatrix.needsUpdate=true}}
  else for(let l=0;l<2;l++)e.mesh[l].setMatrixAt(e.ids[l][i],M)}
 const back=b=>{const {e,i}=b;e.M[i].copy(b.home);e.x[i]=b.x0;e.z[i]=b.z0;e.busy[i]=0;if(e.M[i].solid)e.M[i].solid.off=false;if(e.levels)e.fresh=true;else for(let l=0;l<2;l++)e.mesh[l].setMatrixAt(e.ids[l][i],e.M[i]);b.e=null}
 const kick=(b,car,nx,nz,sp)=>{const [,m,rate]=b.e.kind,s=1/(.75+m*.35),up=1.1+Math.min(5.2,sp*.17)*(.6+Math.random()*.7)
  b.v.set((car.vx*1.02+nx*(1+sp*.16))*s,up*s,(car.vz*1.02+nz*(1+sp*.16))*s);const t=Math.min(13,1.5+sp*.34)*s;b.w.set(-car.vz/(sp||1)*-t+(Math.random()-.5)*t*.7,(Math.random()-.5)*t*.9,-car.vx/(sp||1)*t+(Math.random()-.5)*t*.7);b.still=0
  const k=1-Math.min(.02,m*.006);car.vx*=k;car.vz*=k;car.v*=k
  noises.push({sample:'impact'+(1+Math.floor(Math.random()*4)),gain:Math.min(.42,.07+sp*.011)*(.55+m*.4),rate:rate*(.9+Math.random()*.25),x:b.p.x,z:b.p.z,i:1})}
 // the nearest point of the car's outline: true when the thing is touched; the way out is left in O.x, O.z
 const touch=(car,s,c,x,z,r)=>{const dx=x-car.x,dz=z-car.z,u=dx*c+dz*s,v=dx*s-dz*c,w=car.w,h=car.h,cu=Math.max(-w,Math.min(w,u)),cv=Math.max(-h,Math.min(h,v)),a=u-cu,b=v-cv,d=a*a+b*b;if(d>r*r)return false;let nu=a,nv=b;if(d<1e-6){nu=w-Math.abs(u)<h-Math.abs(v)?Math.sign(u):0;nv=nu?0:Math.sign(v)}const l=Math.hypot(nu,nv)||1;nu/=l;nv/=l;O.set(nu*c+nv*s,0,nu*s-nv*c);return true}
 const step=(car,dt)=>{if(!car||!(dt>0))return;dt=Math.min(dt,.04);const sp=Math.hypot(car.vx||0,car.vz||0),s=Math.sin(car.a),c=Math.cos(car.a)
  if(sp>.7){const reach=car.h+1.2,x0=Math.floor((car.x-reach)/CELL),x1=Math.floor((car.x+reach)/CELL),z0=Math.floor((car.z-reach)/CELL),z1=Math.floor((car.z+reach)/CELL)
   for(let i=x0;i<=x1;i++)for(let j=z0;j<=z1;j++){const l=cells.get((i+600)*2000+j+600);if(!l)continue
    for(const n of l){const e=E[n],k=I[n];if(e.busy[k]||!touch(car,s,c,e.x[k],e.z[k],e.round))continue
     const nx=O.x,nz=O.z,b=free();b.e=e;b.i=k;b.x0=e.x[k];b.z0=e.z[k];b.age=0;b.home.copy(e.M[k]);b.home.decompose(b.p,b.q,W);b.s=W.x;b.p.add(O.copy(e.mid).multiplyScalar(b.s).applyQuaternion(b.q));e.busy[k]=1;if(e.M[k].solid)e.M[k].solid.off=true
     if(!e.levels){e.mesh[0].setVisibleAt(e.ids[0][k],true);e.mesh[1].setVisibleAt(e.ids[1][k],false);e.was[k]=1}
     kick(b,car,nx,nz,sp)}}}
  for(const b of bodies){if(!b.e)continue;const {e}=b;b.age+=dt;const far=Math.hypot(b.x0-car.x,b.z0-car.z)
   if(far>FAR&&Math.hypot(b.p.x-car.x,b.p.z-car.z)>FAR){back(b);continue}
   if(sp>.7&&b.age>.35&&b.p.y-height(b.p.x,b.p.z)<1.1&&touch(car,s,c,b.p.x,b.p.z,e.round*.9)){b.age=0;kick(b,car,O.x,O.z,sp)}
   if(b.still>.5)continue
   b.v.y-=9.8*dt;const drag=1-.3*dt;b.v.x*=drag;b.v.z*=drag;b.p.addScaledVector(b.v,dt)
   const wl=b.w.length();if(wl>1e-3)b.q.premultiply(dq.setFromAxisAngle(AX.copy(b.w).divideScalar(wl),wl*dt)).normalize()
   // walls and posts throw it back
   const g=gap(b.p.x,b.p.z);if(g<.22){const n=.5,ax=gap(b.p.x+n,b.p.z)-gap(b.p.x-n,b.p.z),az=gap(b.p.x,b.p.z+n)-gap(b.p.x,b.p.z-n),l=Math.hypot(ax,az);if(l>1e-3){const ux=ax/l,uz=az/l,into=b.v.x*ux+b.v.z*uz;b.p.x+=ux*(.22-g);b.p.z+=uz*(.22-g);if(into<0){b.v.x-=ux*into*1.4;b.v.z-=uz*into*1.4;b.w.multiplyScalar(.7)}}}
   // the ground: how low its box hangs, turned as it is
   R.makeRotationFromQuaternion(b.q);const m=R.elements,H=e.half,low=(H.x*Math.abs(m[1])+H.y*Math.abs(m[5])+H.z*Math.abs(m[9]))*b.s,floor=height(b.p.x,b.p.z)+(ground(b.p.x,b.p.z)?.13:0),deep=floor+low-b.p.y
   if(deep>0){b.p.y+=deep;if(b.v.y<0)b.v.y=b.v.y<-1.3?-b.v.y*.3:0
    const f=Math.exp(-dt*(3.2+b.age*.8));b.v.x*=f;b.v.z*=f;b.w.multiplyScalar(Math.exp(-dt*5))
    // it comes to lie on the side that is nearest to the ground
    const a=Math.abs(m[1]),bb=e.half.x<e.half.y*.42?0:Math.abs(m[5]),cc=Math.abs(m[9]),k=a>=bb&&a>=cc?0:bb>cc?4:8,   // a bicycle does not stay on its wheels
     sg=Math.sign(m[k+1])||1;AX.set(m[k]*sg,m[k+1]*sg,m[k+2]*sg);tq.setFromUnitVectors(AX,UP);dq.identity().slerp(tq,Math.min(1,dt*(2.5+b.age*2)));b.q.premultiply(dq).normalize()
    if(b.v.lengthSq()<.03&&b.w.lengthSq()<.06&&m[k+1]*sg>.998)b.still+=dt;else b.still=0
   }
   e.x[b.i]=b.p.x;e.z[b.i]=b.p.z;show(b)}
 }
 return {step,bodies,cells,things:E.length}
}
