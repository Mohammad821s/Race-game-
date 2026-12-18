// Impact camera: when the car hits something, the view lunges the way the driver's head would and comes back.
// One damped spring per view, kicked by the change of the car's velocity in the hit, seen from the car:
// offset = -k * (velocity change), so a wall ahead throws the view forwards and a shove from the left throws it left.
// It only reads the car (position, velocity, heading and the physics' own hit mark). Nothing here goes back into
// the simulation: the car, the lap and the rivals are the same with the setting on or off.
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x))
// K: metres of head speed per m/s of velocity change. OMEGA, DAMP: the spring (about 2.2 Hz, comes back in half a
// second with one small swing). LEAST: velocity change in m/s below which a touch is not felt.
// FORE, AFT, SIDE: how far the head can travel, in metres, before any camera scales it.
const K=.42,OMEGA=14,DAMP=.55,LEAST=1.2,MOST=22,FORE=.12,AFT=.05,SIDE=.06
export const IMPACT_LEVELS=[['off','Off'],['low','Low'],['medium','Medium'],['high','High']]
const GAIN={off:0,low:.55,medium:1,high:1.5}
let gain=1
// Screenshots and checks: ?lunge=x,z holds the head at that share of its full travel (right, forwards).
let held=null
try{const q=new URLSearchParams(location.search).get('lunge');if(q){const [x,z]=q.split(',').map(Number);held={x:clamp(x||0,-1,1),z:clamp(z||0,-1,1)}}}catch{}
export function impactLevel(name){gain=GAIN[name]??1}
const views=new WeakMap(),still={x:0,z:0}
// The head's offset for this car's view, in car space: x to the driver's right, z forwards, metres.
// live false (replay, flyover, garage) lets the spring settle without new hits.
export function impact(p,dt,live=true){
 let s=views.get(p)
 if(!s){s={x:0,z:0,vx:0,vz:0,px:p.x,pz:p.z,ux:p.vx||0,uz:p.vz||0,ax:0,az:0,hit:p.hit||0,out:{x:0,z:0}};views.set(p,s)}
 if(held){s.out.x=held.x*SIDE;s.out.z=held.z*(held.z>0?FORE:AFT);return s.out}
 if(!gain){s.x=s.z=s.vx=s.vz=0;s.hit=p.hit||0;s.ux=p.vx||0;s.uz=p.vz||0;return still}
 const t=Math.min(dt||0,.05),ux=p.vx||0,uz=p.vz||0,hit=p.hit||0
 if(t>0){
  // A car put back on the road has moved further than it could have driven: that is not a hit.
  const moved=Math.hypot(p.x-s.px,p.z-s.pz)<=(Math.hypot(ux,uz)+Math.hypot(s.ux,s.uz)+30)*t*1.5
  let dx=ux-s.ux,dz=uz-s.uz
  if(live&&moved&&hit>s.hit+.02){
   // What the hit added on top of the driving of that moment (engine, brakes, cornering).
   dx-=s.ax*t;dz-=s.az*t
   const size=Math.hypot(dx,dz)
   if(size>LEAST){
    const k=-K*gain*Math.min(1,MOST/size)*(1-LEAST/size),sa=Math.sin(p.a),ca=Math.cos(p.a)
    // World to car: the car's right is (cos a, sin a), its nose (sin a, -cos a).
    s.vx+=k*(dx*ca+dz*sa);s.vz+=k*(dx*sa-dz*ca)
   }
  }else if(moved){const e=1-Math.exp(-t*6);s.ax+=(dx/t-s.ax)*e;s.az+=(dz/t-s.az)*e}
  for(let n=Math.ceil(t*240),h=t/n,i=0;i<n;i++){
   s.vx+=(-OMEGA*OMEGA*s.x-2*DAMP*OMEGA*s.vx)*h;s.vz+=(-OMEGA*OMEGA*s.z-2*DAMP*OMEGA*s.vz)*h
   s.x+=s.vx*h;s.z+=s.vz*h
  }
  // At rest again: exactly still, so the cameras skip it.
  if(Math.abs(s.x)+Math.abs(s.z)<1e-5&&Math.abs(s.vx)+Math.abs(s.vz)<1e-4)s.x=s.z=s.vx=s.vz=0
 }
 s.px=p.x;s.pz=p.z;s.ux=ux;s.uz=uz;s.hit=hit
 // A soft stop: the travel flattens out towards its limit and never jumps.
 s.out.x=SIDE*Math.tanh(s.x/SIDE);s.out.z=s.z>0?FORE*Math.tanh(s.z/FORE):AFT*Math.tanh(s.z/AFT)
 return s.out
}
export const IMPACT={FORE,AFT,SIDE}
