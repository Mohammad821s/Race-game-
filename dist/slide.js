// Slide physics for burnouts, donuts and drifts. Written for this game (2026-12-18), no outside code.
// Targets come from real footage, measured frame by frame: docs/reference-motion.md.
// Normal driving stays on the arcade model in circuit.js. This model runs only for a player's car
// while it slides (gas and brake together, plus the launch out of a burnout), then hands the state back.
//
// The model:
// - A flat rigid body on four tyres: position, heading, velocity and yaw rate.
// - Each tyre has a contact patch that deflects with its slip velocity and relaxes as rubber rolls
//   through (relaxation length). At speed the slip equals the kinematic slip. Near standstill it acts
//   like a damped spring, so a car with spinning wheels and held brakes stays put without jitter.
// - Combined slip: slip along over its peak and slip across over its peak form one vector, and one
//   curve gives the force. Grip is shared between driving and cornering (friction ellipse). A fully
//   sliding tyre pushes against its sliding direction, so spinning rear tyres lose their side grip.
// - Load: static axle split, transfer under acceleration and cornering, load-sensitive friction.
// - Sliding grip is set so the steady drift and donut pull the sideways acceleration measured in the footage
//   (0.73-0.78 g). A tyre spinning on the spot grips less: it sits on its own molten rubber. Once its patch
//   moves over fresh road (0.5 to 3 m/s) it has the full sliding grip. This keeps a standing burnout in place,
//   also for mid-engined cars, whose front axle carries less weight to hold the car with.
// - Every wheel spins on its own. The driven pair is coupled by a limited-slip differential.
//   Engine force by drive layout, with a rev limiter that cuts the fuel (the bounce is heard in
//   motor.js). Brakes and the handbrake lock wheels.
// - A driver model plays the expert for players with the assist on: it holds the donut and the
//   drift with countersteer and throttle, the way the drivers in the reference footage do.
// - Eight substeps inside each 1/120 s physics step.
import {cars,handling,acceleration} from './cars.js'
import {transmission} from './motor.js'

const G=9.81,SUB=8,clamp=(v,l,h)=>Math.min(h,Math.max(l,v))
// Drive layout. Rear-wheel drive unless listed. The number is the share of drive on the front axle.
const AWD={'audi-r8':.4,'ferrari-sf90-xx':.35,'bugatti-chiron':.45,'bugatti-bolide':.45,'bugatti-tourbillon':.4,
 'lamborghini-v12-vision':.4,'ferrari-vision-gt':.35,'dodge-srt-tomahawk':.4,'lamborghini-centenario-roadster':.35,'porsche-mission':.45}
const ELECTRIC=new Set(['porsche-mission'])
// Front-engined cars carry a little more weight on the front axle than mid-engined ones.
const FRONT_ENGINE=new Set(['bmw-m4-csl','bmw-g82-m4','ford-mustang-shelby','aston-martin-vantage','aston-martin-db11','dodge-viper-srt'])
export function layout(index){
 const id=cars[index][0],front=AWD[id]??0
 return {id,drive:front?'awd':'rwd',front,electric:ELECTRIC.has(id)}
}
// Tyre: peak slip along and across, relaxation length (m), load sensitivity.
const KAPPA=.12,ALPHA=.13,SIGMA=.32,LOAD=.14,LOCK=.8,DONUT=1.55
// Sliding share on fresh road above the car's own share, sliding share on molten rubber (dry, wet), and the patch
// speeds over which the road under a tyre turns from molten to fresh.
const FRESH=.13,SPOT=.62,SPOT_WET=.55,MELT=[.5,3]
// Assisted drift throttle: wheel slip added per radian of missing angle, and taken away per share of extra speed
// (times the car's drift feel); DTAU looks ahead at the angle's growth (s), so a fast swing gets no more slip.
// Found by search over ten cars, four entry speeds, both directions, dry and wet.
const DKP=3,DKV=2.5,DTAU=.4
// Gear tops in km/h at the tread (motor.js transmission()).
const LIMITS=[0,68,113,163,209,264,320]
const shareAt=(shares,vx,vy)=>shares[0]+(shares[1]-shares[0])*clamp((Math.hypot(vx,vy)-MELT[0])/(MELT[1]-MELT[0]),0,1)
// Normalised force against normalised slip: rises to 1 at the peak, then falls toward the sliding share.
export function curve(u,slideShare){
 return u<1?u*(2-u):slideShare+(1-slideShare)*Math.exp(-(u-1)/1.4)
}
// Force of one tyre along and across its own heading, from its slip over its rolling speed (ex along, ey across).
// Past the peak the force turns toward the sliding direction. stick: static friction share of a patch at rest.
const force=[0,0]
function tyre(m,N,ex,ey,share,stick){
 const nx=ex/KAPPA,ny=ey/ALPHA,un=Math.hypot(nx,ny)
 force[0]=0;force[1]=0
 if(un<1e-9)return force
 const f=m*N*Math.max(curve(Math.min(un,12),share),stick*Math.min(1.1,un)),w=clamp(un-1,0,1),sl=Math.hypot(ex,ey)
 const qx=(nx/un)*(1-w)+(ex/sl)*w,qy=(ny/un)*(1-w)+(ey/sl)*w,ql=Math.hypot(qx,qy)||1
 force[0]=-f*qx/ql*1.04;force[1]=-f*qy/ql
 return force
}
function geometry(b){
 if(b.rig&&b.rig.id===b.id&&b.rig.lay===(b.layout||b.rig.lay))return b.rig
 const lay=b.layout||layout(b.id),feel=b.feel||handling(b.id),len=cars[b.id][5],formula=cars[b.id][4]===6
 const L=clamp(len*(formula?.66:.59),2.4,3.6),front=formula?.45:FRONT_ENGINE.has(lay.id)?.52:.43
 const a=L*(1-front),r=L*front,m=feel.mass
 // Wheel inertia as mass at the tread. A driven wheel carries the engine through first gear.
 const driven=lay.electric?60:130,free=17
 return b.rig={id:b.id,lay,m,L,a,b:r,half:(formula?1.6:1.62)/2,h:formula?.3:.46,Iz:.95*m*a*r,
  mw:[lay.front>0?driven:free,lay.front>0?driven:free,lay.front<1?driven:free,lay.front<1?driven:free],
  top:cars[b.id][3]/3.6,acc:acceleration(cars[b.id][4])}
}
// Donut target, from the reference donut (docs/reference-motion.md): slip angle 55 degrees on a 3.5 m circle.
// Solved once per car and grip with this model's own tyres: the speed, rear wheel speed and front wheel angle at
// which the car holds that circle by itself. A driver has to hold it there, because the circle is not stable alone.
const DONUTS=[[55,3.5],[50,4.2],[45,5]]
const targets=new Map()
function donutTarget(g,mu,shares){
 // Grip changes with puddles and the rubbered line: solve for steps of 0.02.
 const q=Math.round(mu*50)/50,key=g.id+'|'+q+'|'+shares
 if(!targets.has(key)){
  if(targets.size>256)targets.clear()
  targets.set(key,DONUTS.map(([deg,R])=>solveDonut(g,q,shares,deg/57.3,R)).find(Boolean)||null)
 }
 return targets.get(key)
}
// Net acceleration and turning of the car on a steady circle (u, v, r): all zero when the circle holds.
function steady(g,mu,shares,u,v,r,W,d){
 const nF=g.m*G*g.b/g.L/2,nR=g.m*G*g.a/g.L/2,dLong=g.m*-r*v*g.h/g.L/2,dLat=g.m*r*u*g.h/(2*g.half)/2
 let Fx=0,Fy=0,M=0
 for(let i=0;i<4;i++){
  const isF=i<2,px=isF?g.a:-g.b,py=i%2?g.half:-g.half,n0=isF?nF:nR
  const N=Math.max(50,n0+(isF?-dLong:dLong)+(py<0?dLat:-dLat)),m=mu*(1-LOAD*(N/n0-1))
  const cs=Math.cos(isF?d:0),sn=Math.sin(isF?d:0),vcx=u-r*py,vcy=v+r*px
  const vx=vcx*cs+vcy*sn,vy=-vcx*sn+vcy*cs,Wi=isF?vx:W,roll=Math.max(Math.abs(vx),Math.abs(Wi),.3)
  const F=tyre(m,N,(vx-Wi)/roll,vy/roll,shareAt(shares,vcx,vcy),0),Fcx=F[0]*cs-F[1]*sn,Fcy=F[0]*sn+F[1]*cs
  Fx+=Fcx;Fy+=Fcy;M+=px*Fcy-py*Fcx
 }
 const sp=Math.hypot(u,v),drag=sp>.05?g.m*(.15+.0009*sp*sp)/sp:0
 return [(Fx-drag*u)/g.m+r*v,(Fy-drag*v)/g.m-r*u,M/(g.m*g.a*g.b)]
}
// Newton's method on speed V, rear wheel speed W and front wheel angle d (a left donut: velocity right of the nose).
function solveDonut(g,mu,shares,beta,R){
 const res=x=>steady(g,mu,shares,x[0]*Math.cos(beta),x[0]*Math.sin(beta),-x[0]/R,x[1],x[2])
 const x=newton(res,[4,16,.45])
 if(!x)return null
 const [V,W,d]=x
 if(V<1.5||W<4||W>20.5||d<0||d>LOCK*.95)return null
 return {V,W,d,r:V/R,beta}
}
// Steady drift at slip angle beta and speed V (a left drift): the curvature k of the path, the rear wheel speed W
// and the front wheel angle d. Cached per car, grip, angle and speed.
const drifts=new Map()
function driftTarget(g,mu,shares,beta,V){
 const q=Math.round(mu*50)/50,qb=Math.round(beta*50)/50,qv=Math.round(V*2)/2,key=g.id+'|'+q+'|'+shares+'|'+qb+'|'+qv
 if(!drifts.has(key)){
  if(drifts.size>256)drifts.clear()
  const res=x=>steady(g,q,shares,qv*Math.cos(qb),qv*Math.sin(qb),-qv*x[0],x[1],x[2])
  const x=newton(res,[7.5/(qv*qv),qv*Math.cos(qb)*(1+Math.tan(qb)),.4])
  drifts.set(key,x&&x[0]>0&&x[1]>qv*Math.cos(qb)&&Math.abs(x[2])<LOCK*.95?{k:x[0],W:x[1],d:x[2]}:null)
 }
 return drifts.get(key)
}
function newton(res,x){
 for(let it=0;it<40;it++){
  const f=res(x),n=Math.hypot(...f)
  if(n<1e-8)break
  const J=[0,1,2].map(j=>{const y=x.slice();y[j]+=1e-5;const h=res(y);return h.map((v,i)=>(v-f[i])/1e-5)})
  const step=solve3([[J[0][0],J[1][0],J[2][0]],[J[0][1],J[1][1],J[2][1]],[J[0][2],J[1][2],J[2][2]]],f.map(v=>-v))
  if(!step)return null
  let s=1
  for(let k=0;k<12;k++,s/=2){const y=x.map((v,i)=>v+s*step[i]);if(Math.hypot(...res(y))<n){x=y;break}}
 }
 return Math.hypot(...res(x))>1e-5?null:x
}
function solve3(A,b){
 const M=A.map((r,i)=>[...r,b[i]])
 for(let i=0;i<3;i++){
  let p=i
  for(let k=i+1;k<3;k++)if(Math.abs(M[k][i])>Math.abs(M[p][i]))p=k
  ;[M[i],M[p]]=[M[p],M[i]]
  if(Math.abs(M[i][i])<1e-12)return null
  for(let k=i+1;k<3;k++){const f=M[k][i]/M[i][i];for(let j=i;j<=3;j++)M[k][j]-=f*M[i][j]}
 }
 const x=[0,0,0]
 for(let i=2;i>=0;i--){let s=M[i][3];for(let j=i+1;j<3;j++)s-=M[i][j]*x[j];x[i]=s/M[i][i]}
 return x
}
// The car enters the slide model with the arcade state: velocity, heading and turn rate are kept.
export function enterSlide(b){
 const s=Math.sin(b.a),c=Math.cos(b.a),u=b.vx*s-b.vz*c
 b.sm=true;b.r=b.turnRate||0;b.W=[u,u,u,u];b.dx=[0,0,0,0];b.dy=[0,0,0,0];b.kick=0;b.cut=false
 b.ax=0;b.ay=0;b.since=0;b.spin=0;b.gasCut=1;b.tyreSlip=[0,0,0,0];b.wheel=0;b.limit=0
 geometry(b)
 b.wf=u;b.wr=u
}
// Engine force at the driven wheels: the arcade thrust curve, so power matches normal driving.
function driveForce(g,W,boost){
 return g.m*(g.acc*Math.max(.12,1-.55*Math.max(0,W)/g.top)+(boost?12:0))
}
// Highest driven wheel speed in the gear in use (engine at the redline).
// An electric motor has no gears and no fuel cut: its ceiling simply rises with speed.
function limiter(g,speed,slow,gear){
 // Burnouts and donuts: the wheels may reach 76 km/h at the tread (the measured donut needs this much spin).
 if(slow)return 21
 if(g.lay.electric)return Math.max(22,speed*1.35+8)
 return LIMITS[gear]/3.6
}
// One physics step (1/120 s) in eight substeps. input: {gas, brake, assist}; b.steer is the smoothed
// wheel input. env: {grip, off, wet}.
// Engine speed for the sound, 0 to 1.04 like transmission(): the driven wheels turn the engine in the gear
// in use. Burnouts and donuts use the burnout ceiling as the redline.
function engineRev(Wd,gear,lim,slow){
 if(slow)return clamp(Wd/lim,0,1.04)
 const w=Wd*3.6
 return clamp(gear===1?w/68:.57+.43*(w-LIMITS[gear-1])/(LIMITS[gear]-LIMITS[gear-1]),0,1.04)
}
export function slideStep(b,input,dt,env){
 const g=geometry(b),feel=b.feel||handling(b.id),h=dt/SUB
 const lay=g.lay,front=lay.front
 const mu=1.12*feel.grip*env.grip*(env.off?.55:1)
 // Sliding share on the spot and on fresh road. Natural drifters let go a little more.
 const shares=[env.wet?SPOT_WET:SPOT,(env.wet?.7:.8-.08*feel.drift)+FRESH]
 const sliding=input.gas&&input.brake
 if(b.yaw){b.r+=b.yaw;b.yaw=0}
 b.since+=dt
 const st=Math.sin(b.a),ct=Math.cos(b.a)
 const u0=b.vx*st-b.vz*ct,v0=b.vx*ct+b.vz*st,speed=Math.hypot(u0,v0)
 const beta=Math.atan2(v0,Math.max(.5,Math.abs(u0)))
 const frontDir=Math.atan2(v0+b.r*g.a,Math.max(.3,u0))
 const assist=input.assist!==false
 const side=Math.sign(b.steer),turned=Math.abs(b.steer)>.4
 b.slow=speed<5.5?true:speed>7?false:b.slow??true
 const slow=b.slow
 // Pedals. Gas and brake together: line lock (front brake) when slow and straight, nothing when the
 // wheel is turned (donut), a short handbrake kick on the rear when moving (drift entry).
 let brakeF=0,brakeR=0,gas=input.gas?1:0,split=front
 // A donut stays a donut while it spins up past walking pace.
 b.donut=sliding&&turned&&(b.donut?speed<11:slow)
 const donut=b.donut
 if(sliding){
  if(slow){
   // Straight: the line lock holds the front axle. Turned: the fronts roll and the rear swings round.
   const hold=clamp(1-(Math.abs(b.steer)-.15)/.25,0,1)
   if(front<1)brakeF=hold*3*g.m*G;else brakeR=3*g.m*G
  }else if(!b.drift&&!b.kick&&Math.abs(beta)<.2)b.kick=front>=1?.6:front>0?.42:.28
 }else if(input.brake){brakeF=.6*g.m*G;brakeR=.4*g.m*G}
 if(b.kick>0){b.kick=Math.max(-1,b.kick-dt);if(b.kick>0)brakeR=Math.max(brakeR,1.2*g.m*G)}
 if(!sliding)b.kick=0
 // Front wheel angle.

 let wheel,want=null,fixed=null,Wt=0
 b.gasCut=1
 // An all-wheel-drive car sends most of its drive to the rear while it slides, and nearly all of it in a donut
 // or with the assist on (drift mode, as on real all-wheel-drive performance cars).
 if(sliding&&front>0&&front<1)split=front*(donut||assist?.1:.3)
 b.donutTime=donut?(b.donutTime||0)+dt:0
 if(assist&&donut){
  // The expert driver: first swing the tail round at full throttle, then hold the measured circle. Steering
  // holds the slip angle and the turn rate, throttle (rear wheel speed) holds the speed. Every number below
  // was found by search in the lab: all 34 cars settle in 2 to 3 s from a standstill, a burnout or rolling.
  const T=donutTarget(g,mu,shares)
  if(b.donutTime<=dt)b.held=false
  if(T&&!b.held&&((-side*beta>T.beta-.62&&speed>1.5)||b.donutTime>=1.94))b.held=true
  if(!T||!b.held)want=side*(T?2.1:DONUT)
  else{
   const e0=-side*beta-T.beta,e1=speed-T.V,e2=side*b.r-T.r
   fixed=-side*clamp(T.d+6.18*e0+.127*e1+2.99*e2,-LOCK,LOCK)
   const Wt=clamp(T.W-11.3*e0-13.2*e1-4.82*e2,3,21)
   b.gasCut=clamp(.5+(Wt-Math.max(b.W[2],b.W[3]))/2,0,1)
  }
 }
 else if(assist&&sliding&&!slow&&!donut){
  // Drift: the steering picks the side and the angle. The course turns at the rate the sideways
  // acceleration gives; the yaw rate is set so the drift angle closes on its target.
  const aim=-b.steer*(.42+.22*feel.drift),V=Math.max(1,speed)
  const course=(-b.ax*Math.sin(beta)+b.ay*Math.cos(beta))/V
  want=course+2.2*(beta-aim)
  // Throttle: the rear wheels turn as much faster than the road as a steady drift at this angle needs (solved
  // with this model's tyres at the speed the drift started with). Missing angle adds slip at once. Extra speed
  // takes slip away: firmly in a car that drifts easily, so the drift keeps its speed like the reference drift,
  // gently in a grippy car, which would otherwise grip up and straighten.
  if(b.hold==null){b.hold=speed;b.lastBeta=beta}
  const grow=(Math.abs(beta)-Math.abs(b.lastBeta))/dt;b.lastBeta=beta
  const T=driftTarget(g,mu,shares,Math.abs(aim),b.hold),e=Math.abs(aim)-Math.abs(beta)-DTAU*grow
  const k0=T?T.W/(b.hold*Math.cos(Math.abs(aim)))-1:Math.tan(Math.abs(aim))
  Wt=Math.max(1,u0)*(1+clamp(k0+DKP*e-DKV*feel.drift*(speed-b.hold)/Math.max(4,b.hold),0,2.5))
  b.gasCut=clamp(.5+(Wt-Math.max(b.W[2],b.W[3]))/2,0,1)
 }
 if(!Wt)b.hold=null
 if(want!==null){
  // The expert driver: steer the fronts so their side force gives the yaw the car needs, against
  // what the rear tyres are doing right now.
  const need=(g.Iz*7*(want-b.r)-(b.Mr||0))/g.a
  const most=mu*g.m*G*g.b/g.L*.98
  const q=clamp(need/(most*Math.cos(b.wheel)),-.97,.97)
  wheel=frontDir+Math.sign(q)*ALPHA*(1-Math.sqrt(1-Math.abs(q)))
 }else wheel=b.steer*(slow?LOCK:LOCK/(1+Math.max(0,speed-8)/30))
 if(fixed!==null)wheel=fixed
 wheel=clamp(wheel,-LOCK,LOCK)
 b.wheel+=(wheel-b.wheel)*(1-Math.exp(-dt*14))
 gas*=b.gasCut
 // Tyre positions: forward, right.
 const P=[[g.a,-g.half],[g.a,g.half],[-g.b,-g.half],[-g.b,g.half]]
 const nF=g.m*G*g.b/g.L/2,nR=g.m*G*g.a/g.L/2
 // Gear: by road speed, as in normal driving. In an assisted drift the expert holds the gear that lets the
 // rear wheels spin as fast as the slip needs: up near the redline, down well below the lower gear's top.
 let gear=transmission(speed*3.6).gear
 if(Wt){const low=gear;gear=Math.max(gear,b.gear||1);while(gear<6&&Wt*3.6>LIMITS[gear]*.97)gear++;while(gear>low&&Wt*3.6<LIMITS[gear-1]*.75)gear--}
 b.gear=gear
 const lim=limiter(g,speed,slow||donut,gear),W=b.W,slip=[0,0,0,0]
 let cuts=0,Wd=0
 for(let k=0;k<SUB;k++){
  const s=Math.sin(b.a),c=Math.cos(b.a)
  const u=b.vx*s-b.vz*c,v=b.vx*c+b.vz*s,r=b.r
  // Load transfer from the last substep's acceleration.
  const dLong=g.m*b.ax*g.h/g.L/2,dLat=g.m*b.ay*g.h/(2*g.half)/2
  let Fx=0,Fy=0,M=0,Mr=0
  const fx=[0,0,0,0]
  for(let i=0;i<4;i++){
   const [px,py]=P[i],isF=i<2
   const n0=isF?nF:nR,N=Math.max(50,n0+(isF?-dLong:dLong)+(py<0?dLat:-dLat))
   const m=mu*(1-LOAD*(N/n0-1))
   const steer=isF?b.wheel:0,cs=Math.cos(steer),sn=Math.sin(steer)
   const vcx=u-r*py,vcy=v+r*px
   const vx=vcx*cs+vcy*sn,vy=-vcx*sn+vcy*cs
   const sx=vx-W[i],sy=vy,roll=Math.max(Math.abs(vx),Math.abs(W[i]))
   // Contact patch deflection: grows with slip velocity, relaxes as rubber rolls through.
   const keep=1/(1+h*roll/SIGMA)
   let dx=(b.dx[i]+h*sx)*keep,dy=(b.dy[i]+h*sy)*keep
   // Past full sliding the patch cannot deflect further.
   const un=Math.hypot(dx/SIGMA/KAPPA,dy/SIGMA/ALPHA)
   if(un>12){dx*=12/un;dy*=12/un}
   // A patch that is not moving holds with static friction, a little above the sliding peak.
   const F=tyre(m,N,dx/SIGMA,dy/SIGMA,shareAt(shares,vcx,vcy),clamp(1-roll/1.5,0,1))
   let Fw=F[0],Fl=F[1]
   // Low-speed damping keeps a held or barely moving tyre from ringing.
   if(roll<3){
    const d=(1-roll/3)*N*2.2
    Fw-=d*sx*.25;Fl-=d*sy
    const cap=1.15*m*N,mag=Math.hypot(Fw,Fl)
    if(mag>cap){Fw*=cap/mag;Fl*=cap/mag}
   }
   b.dx[i]=dx;b.dy[i]=dy
   const Fcx=Fw*cs-Fl*sn,Fcy=Fw*sn+Fl*cs
   Fx+=Fcx;Fy+=Fcy;M+=px*Fcy-py*Fcx
   if(!isF)Mr+=px*Fcy-py*Fcx
   fx[i]=Fw;slip[i]+=Math.hypot(sx,sy)/SUB
  }
  // Rolling resistance and air.
  const sp=Math.hypot(u,v)
  if(sp>.05){const drag=g.m*(.15+.0009*sp*sp)/sp;Fx-=drag*u;Fy-=drag*v}
  // Engine with a fuel-cut limiter on the driven wheels.
  Wd=Math.max(front>0?Math.max(W[0],W[1]):-Infinity,front<1?Math.max(W[2],W[3]):-Infinity)
  // Petrol engines cut the fuel at the limiter and bounce; an electric motor tapers smoothly.
  if(Wd>=lim)b.cut=true;else if(Wd<lim*.965)b.cut=false
  if(b.cut&&gas&&!lay.electric)cuts++
  const D=!gas?0:lay.electric?gas*driveForce(g,Wd,b.boost)*clamp((lim-Wd)/(lim*.04),0,1):b.cut?0:gas*driveForce(g,Wd,b.boost)
  for(let i=0;i<4;i++){
   const isF=i<2,share=(isF?split:1-split)/2
   W[i]=spin(W[i],share*D-fx[i],isF?brakeF/2:brakeR/2,g.mw[i],h)
  }
  // Limited-slip differential on each driven axle.
  if(front<1){const m2=(W[2]+W[3])/2;W[2]+=(m2-W[2])*.6;W[3]+=(m2-W[3])*.6}
  if(front>0){const m2=(W[0]+W[1])/2;W[0]+=(m2-W[0])*.3;W[1]+=(m2-W[1])*.3}
  // Body.
  const ax=Fx/g.m,ay=Fy/g.m
  b.vx+=h*(ax*s+ay*c);b.vz+=h*(-ax*c+ay*s)
  b.r+=h*M/g.Iz
  b.a+=h*b.r
  b.x+=h*b.vx;b.z+=h*b.vz
  b.ax+=(ax-b.ax)*.2;b.ay+=(ay-b.ay)*.2;b.Mr=Mr
 }
 b.a=Math.atan2(Math.sin(b.a),Math.cos(b.a))
 const s=Math.sin(b.a),c=Math.cos(b.a)
 b.v=b.vx*s-b.vz*c
 b.wf=(W[0]+W[1])/2;b.wr=(W[2]+W[3])/2
 b.tyreSlip=slip
 // For the engine sound: revs, and how much of the time the fuel cut is bouncing off the limiter.
 b.rev=engineRev(Math.max(0,Wd),gear,lim,slow||donut)
 b.limit=(b.limit||0)+(cuts/SUB-(b.limit||0))*(1-Math.exp(-dt*12))
 // Wheelspin of the driven wheels, 0 to 1 (1 at 6 m/s of slip at the tread).
 const ds=front>=1?(slip[0]+slip[1])/2:front>0?Math.max((slip[0]+slip[1])/2,(slip[2]+slip[3])/2):(slip[2]+slip[3])/2
 b.spin=clamp(Math.abs((front>=1?b.wf:b.wr)-b.v)/6,0,1)*clamp(ds/2,0,1)
 return {speed,beta}
}
// Wheel spin: drive and tyre force, then brake friction that can lock the wheel.
function spin(W,net,brake,mass,h){
 W+=h*net/mass
 if(brake>0){const stop=h*brake/mass;W=Math.abs(W)<=stop?0:W-Math.sign(W)*stop}
 return W
}
