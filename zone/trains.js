// The trains of the town, on its real lines (tracks of zone.json).  One real model, credits in credits.html, cut into a carriage with a cab and one without (tools: trainconv, trainlight, trainfile.mjs).
// Which version of a carriage is drawn goes by the game's own distance table, as for the cars (fleet.js): the full one with its interior and wheels that turn, a light one with clear windows, and further off a plain
// hull with the real train photographed onto its sides.  A train is long and several can meet, so by tier only so many carriages, the nearest in view, are drawn as the first two.
// They run whatever the setting for the traffic says: nobody meets them, their lines are raised or fenced off.
import * as T from 'three'
import {carMaterial,glows,levelOf} from './fleet.js'
import {readCar,nearMaterial,crowd,sent,seedlings,once} from './nearcars.js'
import {linePath} from './life.js'
import {D} from '../distances.js'
// t: tracks, end to end, a minus: that one backwards.  n: how many carriages.  c: colour of the line.  every, at: timetable in seconds.  v: metres a second.  s: size.  rail: draws its power from a rail, not from the wire
const GREEN=[.24,.46,.07],TEAL=[.004,.36,.24],ORANGE=[.69,.1,.03],YELLOW=[.87,.51,.02],LINES=[
 {t:[-4,-2,-5,-3],n:11,c:GREEN,every:88,at:16,v:16.5},{t:[13,16,11,14],n:11,c:GREEN,every:88,at:60,v:17},      // round the city: into the station, out of it
 {t:[-10,-17,-12,-15],n:10,c:ORANGE,every:127,at:44,v:18},{t:[8,7,9,6],n:10,c:TEAL,every:143,at:104,v:18},
 {t:[18],n:11,c:GREEN,every:88,at:34,v:16.5},{t:[19],n:11,c:GREEN,every:88,at:72,v:16.5},
 {t:[-32,-31],n:6,c:YELLOW,every:67,at:12,v:11,s:.9,rail:1},{t:[36,-35],n:6,c:YELLOW,every:67,at:44,v:11,s:.9,rail:1}]
const GAP=.62,BRAKE=.72,PULL=.78,STATION=[110,140],MOST=[1,2,3,4],LIGHT=[3,8,16,99],ROOM=9     // between two carriages; metres a second, every second; where the platforms are; so many full ones and so many light ones at once, by tier
// file: what readKit made of trains.bin, and its picture.  picture(name, size, srgb): the pages of the full ones
export function trains(S,Z,{file:[kit,pages],tier=2,low=false,night=false,R,picture}){
 const H=kit.things.train_h,C=kit.things.train_m,hi=H.info,ci=C.info,cars=[]
 const runs=LINES.map(l=>{const r={s:1,...l,p:linePath(Z,l.t),k:0,cars:[]},far=q=>Math.hypot(q[0]-STATION[0],q[2]-STATION[1]);r.len=r.p[r.p.length-1][3];r.into=far(r.p[r.p.length-1])<far(r.p[0]);let at=hi.front
  for(let i=0;i<r.n;i++){const head=i===0||i===r.n-1,q=head?hi:ci;if(i)at+=(i===r.n-1?q.rear:q.front);const c={r,i,head,last:i===r.n-1,off:at*r.s,hb:q.base/2*r.s,half:(q.front+q.rear)/2*r.s,arm:!head&&!r.rail&&i%3===1?0:-1,M:new T.Matrix4(),level:-1,shape:1,o:0,state:-1,x:0,y:0,z:0,dx:0,dy:0,dz:-1,a:0,on:false,fade:0,turn:0,d:0,whole:false};r.cars.push(c);cars.push(c);at+=(i===0?q.rear:q.front)+GAP}
  r.long=at*r.s;return r})
 // how far its front has gone t seconds after it came in sight: into the station it brakes, from there it starts
 const front=(r,t)=>{if(r.into){const stop=r.len+r.long+3,t1=(stop-r.v*r.v/(2*BRAKE))/r.v;return t<t1?r.v*t:stop-.5*BRAKE*Math.max(0,t1+r.v/BRAKE-t)**2}const t1=r.v/PULL;return t<t1?.5*PULL*t*t:r.v*(t-t1/2)}
 // ---- the light ones: one draw for all bodies, one for their windows
 const panes=[kit.things.train_h_g,kit.things.train_m_g],arm=kit.things.train_p,shapes=[H.near,H.mid,C.near,C.mid,arm.near,arm.mid],sum=(l,f)=>l.reduce((s,g)=>s+f(g),0),pts=g=>g.attributes.position.count,cor=g=>g.index.count,arms=cars.filter(c=>c.arm===0)
 const full={value:0},B=new T.BatchedMesh(cars.length+arms.length,sum(shapes,pts),sum(shapes,cor),carMaterial(pages,{full}));B.name='zone lit trains';B.frustumCulled=false;B.sortObjects=false;B.castShadow=!low;B.receiveShadow=true
 const id=shapes.map(g=>B.addGeometry(g)),G=new T.BatchedMesh(cars.length,sum(panes,q=>pts(q.near)),sum(panes,q=>cor(q.near)),carMaterial(pages,{glass:true,full}));G.name='zone prop trains glass';G.frustumCulled=false;G.sortObjects=false;G.renderOrder=3
 const pid=panes.map(q=>G.addGeometry(q.near)),white=new T.Color(1,1,1),hide=(m,i)=>{m.setColorAt(i,white);m.setVisibleAt(i,false);return i}
 for(const c of cars){c.body=hide(B,B.addInstance(id[c.head?1:3]));c.glass=hide(G,G.addInstance(pid[c.head?0:1]));if(c.arm===0)c.arm=hide(B,B.addInstance(id[5]))}
 S.add(B,G);const write=(m,i,c,a)=>{const q=m._colorsTexture;q.image.data.set([c[0],c[1],c[2],a],i*4);q.needsUpdate=true}
 // ---- the full ones: fetched when a train comes near for the first time, one thing a frame goes to the graphics card
 const near=new T.Group(),seeds=seedlings({}),view=new T.Frustum(),VP=new T.Matrix4(),ball=new T.Sphere(new T.Vector3(),10.6),K=new T.Matrix4(),N=new T.Matrix4();near.name='zone prop trains near';near.add(...seeds);S.add(near)
 let whole=null,gone=false,seen=0,clock=0
 const drop=()=>{const w=whole;whole=null;if(!w)return;for(const q of w.meshes||[]){near.remove(q);q.geometry.dispose();q.dispose()}for(const m of w.mats||[])m.dispose();for(const t of w.pages||[])t?.dispose()}
 async function fetchFull(){const w=whole={ready:false,steps:[]},small=low,s=small?'_s':''      // the small one is a model of its own (the phone build): its shape and its pictures only fit together
  try{const [h,m,page,fine]=await Promise.all([readCar('zone/cars/train_h'+s+'.car'),readCar('zone/cars/train_m'+s+'.car'),picture('cars/train'+s,small?2048:3520,true),picture('cars/train'+(small?'_sd':'_d'),small?1024:1760,false)]);w.pages=[page,fine];w.mats=[];w.meshes=[]
   if(gone||whole!==w){page.dispose();fine.dispose();for(const c of[h,m])for(const g of Object.values(c.parts))g.dispose();return}
   const glass=nearMaterial(page,fine,{glass:true});w.mats.push(glass);w.kinds=[h,m].map(c=>{const body=nearMaterial(page,fine,{axles:c.info.axles.map(v=>v/c.size),hub:c.info.radius/c.size}),k={size:c.size,n:0,m:0};w.mats.push(body);for(const p of['body','glass','extra'])if(c.parts[p])w.meshes.push(k[p]=crowd(once(c.parts[p]),p==='glass'?glass:body,ROOM,p==='glass'));return k})
   w.steps=[...w.meshes.map(q=>()=>near.add(q)),...w.pages.map(t=>()=>R.initTexture(t)),()=>{w.ready=true}]
  }catch(e){console.warn('trains',e);w.lost=clock}}
 for(const m of[B,G]){const own=m.onBeforeRender;m.onBeforeRender=function(...a){full.value=near.visible?1:0;own.apply(this,a)}}      // the mirror hides the full ones by their name: there the light one stands
 ;(S.userData.impostorTargets||=[]).push({dispose(){gone=true;drop()}});(S.userData.rebake||=[]).push(drop)
 ;(S.userData.loading||=[]).push(()=>whole!==null&&!whole.ready&&whole.lost===undefined)
 const glow=glows(S,runs.length*4,'zone lit trainlamps')
 const FAR=1000,E=new T.Euler(0,0,0,'YXZ'),Q=new T.Quaternion(),V=new T.Vector3(),W=new T.Vector3(),P=[0,0,0],F=[0,0,0],line=[];let time=0,lit=night
 const at=(r,s,q)=>{const p=r.p;let k=r.k;while(k<p.length-2&&p[k+1][3]<s)k++;while(k>0&&p[k][3]>s)k--;r.k=k;const a=p[k],b=p[k+1],f=(s-a[3])/(b[3]-a[3]);for(let i=0;i<3;i++)q[i]=a[i]+(b[i]-a[i])*f}
 // where every carriage is.  Its two pairs of axles stand on the line; at the edge of the town it comes out of the haze
 const move=()=>{for(const r of runs){const go=front(r,(time+r.at)%r.every);for(const c of r.cars){const s=go-c.off,edge=r.into?s:r.len-s;c.on=edge>-7&&(r.into?s<r.len+c.half:s>-c.half);if(!c.on)continue;at(r,s-c.hb,P);at(r,s+c.hb,F);const dx=F[0]-P[0],dy=F[1]-P[1],dz=F[2]-P[2],l=Math.hypot(dx,dz),n=Math.hypot(l,dy);c.fade=Math.round(7*(1-Math.max(0,Math.min(1,(edge+7)/17))))
  c.x=(P[0]+F[0])/2;c.y=(P[1]+F[1])/2;c.z=(P[2]+F[2])/2;c.dx=dx/n;c.dy=dy/n;c.dz=dz/n;c.a=Math.atan2(dx,-dz);c.turn=s/(hi.radius*r.s)*(c.last?1:-1);E.set(Math.atan2(dy,l)*(c.last?-1:1),-c.a+(c.last?Math.PI:0),0);c.M.compose(V.set(c.x,c.y,c.z),Q.setFromEuler(E),W.setScalar(r.s))}}}
 const away=c=>{if(c.level<0)return;c.level=c.state=-1;c.shape=1;c.whole=false;B.setVisibleAt(c.body,false);G.setVisibleAt(c.glass,false);if(c.arm>=0)B.setVisibleAt(c.arm,false)}
 function put(c,i){const k=whole.kinds[c.head?0:1],n=k.n++,state=4096+(c.i===0?1:0)+(c.last?2:0)+c.fade*16+8192*(Math.floor(((c.turn/(Math.PI*2))%1+1)*128)&127);N.multiplyMatrices(c.M,K.makeScale(k.size,k.size,k.size))
  for(const q of[k.body,k.glass]){q.setMatrixAt(n,N);q.geometry.attributes.coat.setXYZW(n,...c.r.c,state)}if(c.arm>=0&&k.extra){k.extra.setMatrixAt(k.m,N);k.extra.geometry.attributes.coat.setXYZW(k.m++,...c.r.c,state)}}
 const show=c=>{const shape=c.shape,arm=c.arm>=0&&c.level<3,key=shape+(arm?2:0)+(c.whole?4:0)+c.fade*8
  if(key!==c.state){c.state=key;const st=4096+(c.i===0?1:0)+(c.last?2:0)+c.fade*16+(c.whole?2048:0),v=!(c.whole&&low);B.setGeometryIdAt(c.body,id[(c.head?0:2)+shape]);B.setVisibleAt(c.body,v);write(B,c.body,c.r.c,st);G.setVisibleAt(c.glass,v&&!shape);write(G,c.glass,c.r.c,st);if(c.arm>=0){B.setVisibleAt(c.arm,v&&arm);B.setGeometryIdAt(c.arm,id[4+shape]);write(B,c.arm,c.r.c,st)}}
  B.setMatrixAt(c.body,c.M);if(!shape)G.setMatrixAt(c.glass,c.M);if(arm)B.setMatrixAt(c.arm,c.M)}
 move()
 return {runs,cars,B,G,near,glow,get full(){return whole},mood(kind){lit=kind!=='day'},
  // for the drone of Photo Mode, which may fly under a line, but not through a train
  bodies:()=>cars.filter(c=>c.on&&c.fade<4).map(c=>({x:c.x,z:c.z,a:c.a,w:1.5*c.r.s,h:c.half,base:c.y,high:4.1*c.r.s})),
  update(x,z,scale,dt=0){clock+=dt;if(dt>0){time+=dt;move()}
   const eye=S.userData.eye;if(!eye)return;const ex=eye.position.x,ey=eye.position.y,ez=eye.position.z;view.setFromProjectionMatrix(VP.multiplyMatrices(eye.projectionMatrix,eye.matrixWorldInverse));line.length=0;let first=1e9
   for(const c of cars){if(!c.on){away(c);continue}const X=ex-c.x,Y=ey-c.y-1.9*c.r.s,Z_=ez-c.z,t=Math.max(-c.half,Math.min(c.half,X*c.dx+Y*c.dy+Z_*c.dz));c.d=Math.max(0,Math.hypot(X-c.dx*t,Y-c.dy*t,Z_-c.dz*t)-1.5);c.level=Math.min(3,levelOf(c.d,c.level<0?9:c.level));c.whole=false;if(c.d<first)first=c.d
    if(c.level>1){c.shape=1;continue}
    ball.center.set(c.x,c.y+1.9,c.z);c.o=c.d-(c.shape?0:3)+(view.intersectsSphere(ball)?0:FAR);let k=line.length;line.push(c);while(k>0&&line[k-1].o>c.o){line[k]=line[k-1];k--}line[k]=c}
   for(let i=0,n=D.full?99:LIGHT[tier];i<line.length;i++)line[i].shape=i<n?0:1
   if(first<D.carLod1*1.5&&(!whole||whole.lost!==undefined&&clock-whole.lost>20)&&picture)fetchFull()
   const w=whole?.kinds?whole:null;if(w){for(const k of w.kinds)k.n=k.m=0;if(w.ready)for(let i=0,n=Math.min(ROOM,MOST[tier]+(D.full?4:0));i<line.length&&n>0&&line[i].o<FAR-9;i++)if(line[i].level===0){line[i].whole=true;put(line[i]);n--}}
   for(const c of cars)if(c.on)show(c)
   if(w){w.steps.shift()?.();for(const k of w.kinds)for(const [q,n]of[[k.body,k.n],[k.glass,k.n],[k.extra,k.m]])if(q){q.visible=n>0||!w.ready;if(n)sent(q,n);else q.count=0}}
   if(seen<9&&++seen===9)for(const q of seeds)q.visible=false
   // lamps: white in front, red behind, also by day
   glow.begin();for(const r of runs)for(const c of[r.cars[0],r.cars[r.n-1]])if(c.on&&c.d<(low?260:700)*scale&&c.fade<4){const [w_,y,f]=c.last?hi.tail:hi.head,p=(c.last?.62:.95)*(lit?1:.5),k=(c.last?.3:.5)*r.s;for(const q of[-w_,w_])glow.add(c.M,q,y,f,c.last?c.a+Math.PI:c.a,p,k,c.last?1:0)}glow.end()}}
}
