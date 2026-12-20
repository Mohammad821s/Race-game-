import {forecast,puddleDepth,wetGrip,stormClock} from './weather.js'
import {course,difficulty,drivers} from './tour.js'
import {cars,acceleration,heavyCarId,handling} from './cars.js'
import {zone,contact,ground,height} from './zone/collide.js'
import {enterSlide,slideStep} from './slide.js'
export const clamp=(v,l,h)=>Math.min(h,Math.max(l,v)),wrap=a=>Math.atan2(Math.sin(a),Math.cos(a))
export const road=12
export let laps,length,N,step,points,panel,bottles
let gap,sections
export function at(d,l=0){
 let j=(d%length+length)%length/step,i=Math.floor(j)%N,p=points[i],h=(j-Math.floor(j))*step
 return {x:p.x+h*p.s+l*p.c,z:p.z-h*p.c+l*p.s,a:p.a}
}
// A cell contains every segment that might be within 32 m of a query.
const cellSize=64, searchMargin=32, nearby=new Map()
export function nearest(x,z){
 const candidates=nearby.get(Math.floor(x/cellSize)+','+Math.floor(z/cellSize))
 const local=searchTrack(x,z,candidates)
 return candidates&&local.dist>=searchMargin?searchTrack(x,z):local
}
function searchTrack(x,z,candidates){
 let best=Infinity,d,l,a
 for(let j=0;j<(candidates?.length??N);j++){
  const i=candidates?candidates[j]:j
  const p=points[i],u=x-p.x,v=z-p.z
  const h=clamp(u*p.s-v*p.c,0,step),r=(u-h*p.s)**2+(v+h*p.c)**2
  if(r<best){best=r;d=i*step+h;l=u*p.c+v*p.s;a=p.a}
 }
 return {d,l,a,dist:Math.sqrt(best)}
}
// Each row is a district: station, bank, setback, tower archetype and height.
export const buildings=[],barriers=[]
export const towers=['absolute-world-mississauga', 'the-shard', 'telus-sky', 'the-gherkin', '122-leadenhall-street', '20-fenchurch-street', 'salesforce-tower', 'bella-sky-copenhagen', 'marina-city']
export function guard(d){
 const i=Math.floor(((d%length+length)%length)/panel)
 return barriers[i%sections]
}
export function rebuildCircuit(){
 const spline=course.curve
 laps=course.laps
 length=spline.getLength()
 N=Math.ceil(length/4)
 step=length/N
 gap=length/90
 points=spline.getSpacedPoints(N).slice(0,-1)
 nearby.clear()
 buildings.length=0
 barriers.length=0
 sections=Math.ceil(length/11)
 panel=length/sections
 for(let i=0;i<N;i++){
  const p=points[i],q=points[(i+1)%N],a=Math.atan2(q.x-p.x,p.z-q.z)
  Object.assign(p,{a,s:Math.sin(a),c:Math.cos(a)})
 }
 for(let i=0;i<N;i++){
  const p=points[i],x2=p.x+p.s*step,z2=p.z-p.c*step
  for(let x=Math.floor((Math.min(p.x,x2)-searchMargin)/cellSize);x<=Math.floor((Math.max(p.x,x2)+searchMargin)/cellSize);x++){
   for(let z=Math.floor((Math.min(p.z,z2)-searchMargin)/cellSize);z<=Math.floor((Math.max(p.z,z2)+searchMargin)/cellSize);z++){
    const key=x+','+z
    if(!nearby.has(key))nearby.set(key,[])
    nearby.get(key).push(i)
   }
  }
 }
 for(const [station,side,pattern] of [
  [40,1,[8,1,0]],[265,1,[4,2]],[440,-1,[8,1,3]],[694,1,[7,6,4]],
  [900,-1,[5,2]],[1180,1,[0,8,6]],[1510,-1,[3,1,5]],[1680,1,[2,4]],
  [1940,-1,[8,0,7]],[2160,1,[4,1]],[2450,-1,[6,5,7]],[2580,1,[0,2]],
  [2800,-1,[1,3,8]],[3090,1,[5,6,0]]
 ]){
  if(course.theme!=='marina')continue
  pattern.forEach((type,i)=>{
   const height=[54,116,90,82,110,66,128,26,60][type]
   const b={...at(station+i*56,side*(44+(i%2)*17+type%3*3)),type,w:14,h:13,height,side,inv:0}
   if(nearest(b.x,b.z).dist>=31&&!buildings.some(q=>Math.hypot(q.x-b.x,q.z-b.z)<36))buildings.push(b)
  })
 }
 for(let i=0;i<sections;i++){
  const d=(i+.5)*panel
  const bend=wrap(at(d+36).a-at(d-36).a)
  const protectedZone=course.formula||d<186||d>length-90||Math.abs(bend)>.189||[d-44,d+44].some(k=>Math.abs(wrap(at(k+32).a-at(k-32).a))>.29)
  barriers.push(protectedZone?{d,bend,style:i%5===2?1:0}:null)
 }
 bottles=Array.from({length:18},(_,i)=>({...at(105+i*length/18,[0,-5,4,0,6,-4][i%6]),i}))
}

rebuildCircuit()

export function nitrous(b,held,dt){
 b.flash=Math.max(0,b.flash-dt)
 if(b.charge>=.15)b.locked=false
 b.boost=held&&!b.locked&&!b.off&&b.charge>0
 if(b.boost){
  b.charge=Math.max(0,b.charge-dt/5)
  b.wait=1.5
  if(b.charge<.00001){b.charge=0;b.locked=true}
 }else if(b.wait>0)b.wait-=dt
 else b.charge=Math.min(1,b.charge+dt/20)
 for(const p of bottles){
  if(b.picked[p.i])continue
  if(b.charge<.999&&(p.x-b.x)**2+(p.z-b.z)**2<2.45**2){
   b.charge=1;b.wait=0;b.locked=false;b.flash=1.05;b.picked[p.i]=1
  }
 }
}
export function wallContact(b,n){
 if(!guard(n.d)||n.dist>15.6)return
 const side=Math.sign(n.l),nx=Math.cos(n.a)*side,nz=Math.sin(n.a)*side
 const extent=b.w*Math.abs(Math.cos(b.a-n.a))+b.h*Math.abs(Math.sin(b.a-n.a))
 const penetration=Math.abs(n.l)+extent-12.23
 if(penetration<=0)return
 b.x-=nx*penetration;b.z-=nz*penetration
 const speed=b.vx*nx+b.vz*nz
 if(speed>0){
  b.vx-=nx*speed*1.18;b.vz-=nz*speed*1.18
  if(speed>2){b.walls=(b.walls||0)+1;b.hit=.23;b.vx*=.985;b.vz*=.985}
  if(speed>7)b.loose=Math.max(b.loose||0,Math.min(.6,speed*.035))
  b.yaw-=side*Math.min(.38,speed*.027)
 }
}
export function grid(id,second=null){
 const duel=second!==null
 const free=course.free
 const tier=cars[id][4],list=duel?[id,second]:[id]
 const legal=cars.map((_,i)=>i).filter(i=>i!==id&&cars[i][0]!==heavyCarId&&(cars[i][4]===6)===(tier===6))
 while(!duel&&list.length<(free?1:drivers)){
  const n=list.length
  // Rivals come from your class. Hard adds the odd faster car, Impossible puts two above you.
  const higher=tier<5&&(difficulty===3&&n<=2||difficulty===2&&Math.random()<.35)
  let target=higher?tier+1:Math.random()<[.6,1,1,1][difficulty]?tier:Math.max(1,tier-1)
  if(tier===6)target=6
  const pool=legal.filter(i=>cars[i][4]===target)
  const unique=pool.filter(i=>!list.includes(i))
  const options=unique.length?unique:pool.length?pool:legal
  list.push(options[Math.floor(Math.random()*options.length)])
 }
 // Rival nitro rights: Hard gives half the field nitro, Impossible gives everyone.
 const rivals=list.length-1,armed=new Set([0])
 const share=Math.round([0,.3,.5,1][difficulty]*rivals)
 const order=Array.from({length:rivals},(_,i)=>i+1).sort(()=>Math.random()-.5)
 for(const i of order.slice(0,share))armed.add(i)
 // Grid slots stay in order for the rivals; you drop into a random slot each race.
 const mine=duel?0:Math.floor(Math.random()*list.length)
 const slotOf=i=>i===0?mine:i<=mine?i-1:i
 // Each validated lap has one shared set, including for lapped racers.
 const pickups=Array.from({length:laps},()=>new Uint8Array(bottles.length))
 return list.map((id,i)=>{
  const k=slotOf(i),line=(k%2?1:-1)*3.5,start=-Math.floor(k/2)*8,feel=handling(id)
  return {...at(start,line),gridSlot:k,i,id,line,charge:1,pickups,picked:pickups[0],flash:0,wait:0,locked:false,lane:line,w:.98,h:cars[id][5]/2,inv:1500/feel.mass,feel,canNitro:duel||armed.has(i),loose:0,drift:false,burn:0,slip:0,draft:0,draftCharge:0,draftBoost:0,throttle:false,mistake:0,mistakeKind:0,mistakeSide:1,vx:0,vz:0,yaw:0,v:0,time:0,s:start,valid:start,gate:1,off:false,wrong:false,miss:false,hit:0,cool:0,stuck:0,steer:0,passLane:null,avoidUntil:0}
 })
}
// Oriented footprints. Resolve the shallowest separating axis, then normal and friction impulses.
// Streets are not a circuit: 250 km/h is the most any car reaches in the city, nitro included.
const CITY_TOP=250/3.6
export function collide(A,B){
 const dx=B.x-A.x,dz=B.z-A.z
 if(Math.abs(dx)>A.h+A.w+B.h+B.w||Math.abs(dz)>A.h+A.w+B.h+B.w)return false
 const u=Math.cos(A.a),v=Math.sin(A.a),p=Math.cos(B.a),q=Math.sin(B.a)
 let depth=Infinity,nx,nz
 for(let [x,z] of [[u,v],[-v,u],[p,q],[-q,p]]){
  const sep=x*dx+z*dz
  const overlap=A.w*Math.abs(x*u+z*v)+A.h*Math.abs(z*u-x*v)+B.w*Math.abs(x*p+z*q)+B.h*Math.abs(z*p-x*q)-Math.abs(sep)
  if(overlap<=0)return false
  if(overlap<depth){depth=overlap;nx=x*(sep<0?-1:1);nz=z*(sep<0?-1:1)}
 }
 const mass=A.inv+B.inv
 A.x-=nx*depth*A.inv/mass;A.z-=nz*depth*A.inv/mass
 if(B.inv){B.x+=nx*depth*B.inv/mass;B.z+=nz*depth*B.inv/mass}
 const x=(B.vx||0)-A.vx,z=(B.vz||0)-A.vz,closing=-(x*nx+z*nz)
 if(closing>0){
  // Restitution is low: cars shove rather than bounce. A rub transfers little.
  const j=1.08*closing/mass,k=clamp((x*nz-z*nx)/mass,-j*.31,j*.31)
  // Contact point: on A's face along the normal, midway between the cars along the face.
  const reach=A.w*Math.abs(nx*u+nz*v)+A.h*Math.abs(nz*u-nx*v),along=(dx*-nz+dz*nx)/2
  const contactX=A.x+nx*reach-nz*along,contactZ=A.z+nz*reach+nx*along
  for(const [b,sign] of [[A,-1],[B,1]])if(b.inv){
   const px=sign*(nx*j-nz*k),pz=sign*(nz*j+nx*k)
   b.vx+=px*b.inv;b.vz+=pz*b.inv
   const cx=contactX-b.x,cz=contactZ-b.z
   // A hit behind the axle line turns the car: the PIT manoeuvre works.
   const torque=cx*pz-cz*px
   b.yaw+=clamp(torque*b.inv*.085/Math.max(1.6,b.h),-1.25,1.25)
   const share=b.inv/mass*2
   if(closing>5)b.loose=Math.max(b.loose,clamp((closing-5)*.05*share,0,.85))
   if(closing>4)b.hit=Math.min(.42,closing*.018)
  }
 }
 return true
}
export function recover(b,all,automatic=false){
 const where=clamp(b.valid,(b.gate-1)*gap,b.gate*gap-2)
 const speed=automatic?clamp(b.v,0,42):0
 for(let l of [0,b.line,4,-4,8,-8]){
  const r=at(where,l)
  if(all.some(o=>o!==b&&!o.time&&Math.hypot(o.x-r.x,o.z-r.z)<4.8))continue
  Object.assign(b,r,{lane:l,s:where,valid:where,v:speed,
   vx:speed*Math.sin(r.a),vz:-speed*Math.cos(r.a),yaw:0,
   draftCharge:0,draftBoost:0,airflow:0,lostFor:0,returned:automatic?1:0,cameraSpeed:speed,stuck:0,miss:false,off:false,wrong:false,steer:0,cool:1,sm:false,spin:0,launch:0})
  return true
 }
 return false
}
function pilot(b,all){
 const sp=Math.max(0,b.v),look=11+sp*[.44,.39,.34,.31][difficulty]
 let lane=b.line*(1-.64*clamp((b.s-100)/220,0,1))
 for(let other of all)if(other!==b&&!other.time&&(other.s-b.s+length*3)%length<Math.max(24,sp*[.56,.76,.96,1.1][difficulty])&&Math.hypot(other.x-b.x,other.z-b.z)<65&&Math.abs(other.lane-lane)<2.8)lane+=lane>6?-3.4:lane< -6?3.4:lane>other.lane?3.4:-3.4
 if(b.s>b.avoidUntil)b.passLane=null
 for(const o of all){
  const ahead=(o.s-b.s+3*length)%length
  if(sp<10||o===b||o.time||o.v>sp*.46||ahead>Math.max(25,sp*1.32)||Math.abs(o.lane)>12)continue
  if(b.passLane==null){
   b.passLane=o.lane+(o.lane>5||o.lane>=-5&&b.lane<o.lane?-5:5)
   b.avoidUntil=b.s+ahead+15
  }
 }
 if(b.passLane!=null)lane=b.passLane
 // Human errors. Easy drivers misjudge often; Impossible drivers almost never do.
 if(b.mistake>0)b.mistake-=1/120
 else if(sp>24&&Math.random()<[.06,.03,.01,.002][difficulty]/120){
  b.mistake=.55+Math.random()*.9;b.mistakeKind=Math.floor(Math.random()*3);b.mistakeSide=Math.random()<.5?-1:1
 }
 const erring=b.mistake>0
 if(erring&&b.mistakeKind===1)lane+=b.mistakeSide*7
 const target=at(b.s+look,clamp(lane,erring&&b.mistakeKind===1?-11:-8,erring&&b.mistakeKind===1?11:8))
 const err=wrap(Math.atan2(target.x-b.x,b.z-target.z)-b.a)
 const you0=all.find(o=>!o.i),baseTop=Math.max(cars[b.id][3],you0?cars[you0.id][3]*[.9,.96,1,1.04][difficulty]:0)
 let limit=baseTop/3.6*([.92,1,1.09,1.18][difficulty]-.009*(b.i%4))
 // Catch-up: a rival that falls behind you pushes harder; one far ahead eases off on easier levels.
 const you=all.find(o=>!o.i)
 if(you){
  const gap=(you.off||you.miss?you.valid:you.s)-b.s
  // The push raises the car's real pace in simulate, not just the target speed.
  b.push=gap>20?1+clamp((gap-20)/400,0,1)*[.05,.08,.11,.14][difficulty]:gap<-120?1-clamp((-gap-120)/700,0,1)*[.1,.06,.02,0][difficulty]:1
  limit*=b.push
 }
 // Corner speed from what the car can actually turn: the yaw rate the physics allows at speed v,
 // against the curvature ahead, plus the braking distance to reach it. Higher levels drive
 // closer to the true limit; the margin is the only thing that makes a rival cautious.
 const margin=[.75,.93,1.1,1.25][difficulty]
 for(let j=0;j<200;j+=10){
  // Curvature over 60 m, as a racing line sees a corner rather than the centre line's kinks.
  const curve=Math.abs(wrap(at(b.s+j+60).a-at(b.s+j).a))/60
  if(curve<1e-4)continue
  // Same model as the player: yaw rate 1.56/(1+0.003v) above 9.75 m/s.
  const v=Math.max(9,(-1+Math.sqrt(1+.012*1.56*margin/curve))/.006)
  limit=Math.min(limit,Math.sqrt(v*v+2*27*Math.max(0,j-6)))
 }
 if(erring&&b.mistakeKind===0)limit*=1.32
 if(Math.abs(err)>.6)limit=15
 let turn=clamp(err*[2.45,2.8,3.2,3.6][difficulty],-1,1)
 if(erring&&b.mistakeKind===2)turn=clamp(turn+Math.sin(b.mistake*11)*.45,-1,1)
 return {turn,gas:sp<limit,brake:sp>limit+2,nitro:b.canNitro&&limit>[75,63,53,40][difficulty]&&sp<limit-3&&Math.abs(err)<.24}
}
// Wheel shaping only. No racing line, target lane, speed limit or pedal commands.
export function wheelInput(b,raw){
 const v=Math.max(0,b.v)
 const x=clamp((Math.abs(raw)-.04)/.96,0,1)
 const gain=clamp(v/90,0,1)
 const hand=Math.sign(raw)*x*(1-(.23+.43*gain)*(1-x))
 if(course.free||v<5||b.off||b.wrong||b.miss||b.loose>.2)return hand
 // Trim outward drift close to the shoulder. A deliberate turn always wins.
 const error=wrap(b.a-at(b.s).a)
 const side=Math.sign(b.lane)
 const risk=clamp((Math.abs(b.lane)+Math.max(0,side*Math.sin(error))*v*.21-6)/4,0,1)
 const trim=clamp(error*1.5+side*.24,-.5,.5)*risk
 return clamp(hand-trim*(1-x),-1,1)
}
// Slipstream: a car tucked in behind another meets less air and gains pace.
function slipstream(b,all){
 if(b.v<18)return 0
 const s=Math.sin(b.a),c=Math.cos(b.a)
 let best=0
 for(const o of all){
  if(o===b||o.time||o.v<15||Math.cos(o.a-b.a)<.9)continue
  const dx=o.x-b.x,dz=o.z-b.z,along=dx*s-dz*c,side=Math.abs(dx*c+dz*s)
  if(along<3.5||along>32||side>1.9)continue
  best=Math.max(best,(1-(along-3.5)/28.5)*(1-side/1.9))
 }
 return best
}
export function simulate(all,keys,dt,clock){
 stormClock(all[0],clock)
 const local=Array.isArray(keys)
 const you=all.find(o=>!o.i)
 for(const b of all){
  if(b.time)continue
  const ai=!!b.i&&!local
  const input=ai?pilot(b,all):local?keys[b.i]:keys
  const soft=!ai&&input.assist!==false
  const feel=b.feel||handling(b.id)
  const {gas,nitro}=input
  // Gas and brake together is the drift input: a handbrake slide when moving, a burnout when still.
  const sliding=!ai&&gas&&input.brake
  const brake=input.brake&&!sliding
  let turn=soft&&!sliding?wheelInput(b,input.turn||0):input.turn||0
  b.hit=Math.max(0,b.hit-dt);b.cool=Math.max(0,b.cool-dt)
  b.steer+=(turn-b.steer)*(1-Math.exp(-dt*(soft?(Math.abs(turn)<Math.abs(b.steer)?17:10):ai?11:15)))
  const forward=b.vx*Math.sin(b.a)-b.vz*Math.cos(b.a),speed=Math.abs(forward)
  const depth=b.off?0:puddleDepth(b.x,b.z)
  b.splash=depth>.14&&!(b.water>.14)?.19:Math.max(0,(b.splash??0)-dt)
  b.water=depth
  const grip=forecast.rain&&!b.off?wetGrip(speed,depth,b.lane):1
  const lift=depth*clamp((speed-28)/38,0,1)
  // Burnouts, donuts and drifts run on the slide model (slide.js), and so does the launch out of a
  // straight burnout while the driven wheels still spin. Everything else stays on the model below.
  b.launch=sliding?0:b.sm&&gas&&!input.brake&&speed<14&&Math.abs(b.steer)<.5&&b.spin>.2?(b.launch||0)+dt:0
  if(sliding||b.launch>0&&b.launch<1.5){
   if(!b.sm)enterSlide(b)
   const {beta}=slideStep(b,{gas,brake:input.brake,assist:input.assist},dt,{grip,off:b.off,wet:!!forecast.rain})
   const moving=Math.hypot(b.vx,b.vz)
   b.drift=sliding&&speed>=6
   b.turnRate=b.r
   b.burn+=((moving<8?clamp(b.spin*1.3,0,1):0)-b.burn)*(1-Math.exp(-dt*4))
   b.loose=Math.max(b.drift?1:0,clamp(Math.abs(beta)/.3,0,1))
   b.slip=Math.max(b.burn,b.spin,clamp((Math.abs(beta)-.09)/(b.drift?.22:.3),0,1))
   nitrous(b,nitro&&(!ai||b.canNitro),dt);b.brake=!!input.brake;b.throttle=!!(gas||b.boost)
   const wake=slipstream(b,all)
   if(b.draftBoost>0)b.draftBoost=b.draftBoost<=dt+1e-9?0:b.draftBoost-dt
   else{
    b.draftCharge=Math.max(0,b.draftCharge+dt*(wake>0?Math.min(.5,.2+.45*wake):-.65))
    if(b.draftCharge>=1-1e-9){b.draftBoost=1.5;b.draftCharge=0}
   }
   b.draft+=(wake-b.draft)*(1-Math.exp(-dt*4))
   continue
  }
  const handBack=b.sm
  if(handBack){
   // Back from the slide model: its slide angle becomes looseness, so grip returns the familiar way.
   b.sm=false;b.spin=0
   b.loose=Math.max(b.loose,clamp(Math.atan2(Math.abs(b.vx*Math.cos(b.a)+b.vz*Math.sin(b.a)),Math.max(1,speed))/.35,0,1))
  }
  const burnout=sliding&&speed<6
  if(sliding&&!burnout&&!b.drift&&speed>8)b.yaw+=Math.sign(b.steer||turn||1)*(.3+.55*feel.drift)
  b.drift=sliding&&!burnout
  b.burn=burnout?Math.min(1,b.burn+dt*3):Math.max(0,b.burn-dt*2)
  b.loose=b.drift?Math.min(1,b.loose+dt*6):Math.max(0,b.loose-dt*(1.4+2.2*(1-feel.drift)))
  // Rivals drive the same car physics as an assisted player: same turn rate and grip.
  let rate=soft||ai?clamp(forward*.16,-1.56,1.56)/(1+speed*.003):clamp(forward*.185,-1.66,1.66)/(1+speed*.013)
  rate*=1+b.loose*(.35+.6*feel.drift)
  rate*=1-.24*(1-grip)-.18*lift
  if(burnout)rate=1.7*b.burn
  if(handBack)b.yaw=b.r-b.steer*rate
  // Self-aligning limit: past the car's best slide angle the rear bites and pulls the nose back.
  let align=0
  if(b.loose>.05&&speed>4){
   const slipAngle=Math.atan2(b.vx*Math.cos(b.a)+b.vz*Math.sin(b.a),Math.max(1,forward))
   const limitAngle=.42+.4*feel.drift
   const over=Math.max(0,Math.abs(slipAngle)-limitAngle)
   align=Math.sign(slipAngle)*over*(16-6*feel.drift)*b.loose
   // Steering into a slide that is already at its limit has little left to give.
   if(over>0&&Math.sign(b.steer)===-Math.sign(slipAngle))rate*=Math.max(.15,1-over*3)
  }
  b.turnRate=b.yaw+b.steer*rate+align
  b.a=wrap(b.a+dt*(b.yaw+b.steer*rate+align))
  b.yaw*=Math.exp(-dt*(b.loose>.3?2.6:5))
  const s=Math.sin(b.a),c=Math.cos(b.a)
  // Lateral grip. A loose car keeps its sideways momentum, longer for natural drifters.
  const hold=(b.off?3.6:soft||ai?19:12)*feel.grip*grip
  const slide=.85+2.8*(1-feel.drift)
  const side0=b.vx*c+b.vz*s
  const v0=b.vx*s-b.vz*c
  let v=v0,side=side0*Math.exp(-dt*(hold+(slide-hold)*b.loose))
  // Unequal water under the wheels adds a small lateral pull.
  if(lift>0){
   const imbalance=puddleDepth(b.x+.8*c,b.z+.8*s)-puddleDepth(b.x-.8*c,b.z-.8*s)
   side+=dt*lift*imbalance*9
  }
  // Tyres squeal by slip angle, not by raw sideways speed: a 0.5 m/s correction at 100 m/s is silent.
  const slipAngle=Math.atan2(Math.abs(side),Math.max(4,Math.abs(v)))
  b.slip=Math.max(b.burn,clamp((slipAngle-.09)/(b.drift?.22:.3),0,1))
  nitrous(b,nitro&&!brake&&(!ai||b.canNitro),dt);b.brake=brake||sliding;b.throttle=!!(gas||b.boost)
  const wake=slipstream(b,all)
  if(!ai){
   if(b.draftBoost>0)b.draftBoost=b.draftBoost<=dt+1e-9?0:b.draftBoost-dt
   else{
    b.draftCharge=Math.max(0,b.draftCharge+dt*(wake>0?Math.min(.5,.2+.45*wake):-.65))
    if(b.draftCharge>=1-1e-9){b.draftBoost=1.5;b.draftCharge=0}
   }
  }
  b.draft+=(wake-b.draft)*(1-Math.exp(-dt*4))
  // Rival pace: Hard and Impossible rivals run a tuned car slightly beyond showroom top speed.
  // Performance balance: a rival's top speed is at least a share of yours, so the fastest
  // car in a class still meets real opposition.
  const pace=ai?[.95,1,1.04,1.08][difficulty]*(b.push||1):1
  const floor=ai&&you?cars[you.id][3]*[.9,.96,1,1.04][difficulty]:0
  const top=Math.max(cars[b.id][3],floor)/3.6*(b.boost?1.19:1)*(b.draftBoost>0?1.15:1+.07*b.draft)*pace*(course.free?0:1)+(course.free?Math.min(CITY_TOP,cars[b.id][3]/3.6*(b.boost?1.19:1)):0),acc=acceleration(cars[b.id][4])*(ai?[.95,1,1.05,1.1][difficulty]:1)
  if(burnout)v=Math.max(0,Math.abs(v)-dt*9)*Math.sign(v)
  else if(brake)v=ai?Math.max(0,v-31*dt):Math.max(-11,v-(v>0?35:7)*dt)
  else if(gas||b.boost){
   const thrust=(acc*(1-.55*Math.max(0,v)/top)+(b.boost?12:0)+(b.draftBoost>0?12:5*b.draft))*(b.drift?.62:1)
   v=v<top?Math.min(top,v+dt*thrust):Math.max(top,v-dt*12)
  }
  else v=Math.sign(v)*Math.max(0,Math.abs(v)-dt*(2+.0009*v*v*(1-.35*b.draft)))
  if(b.loose>.05&&v>0){
   // Momentum carries through the slide: the scrubbed sideways speed swings into the new heading.
   // Natural drifters keep more of it; tyre scrub always takes a little.
   const before=Math.hypot(v0,side0),keep=b.loose*(.5+.42*feel.drift)
   const carried=Math.sqrt(Math.max(0,before*before-side*side))*(1-dt*(.35+1.4*(1-feel.drift)))
   if(carried>v)v+=(Math.min(top,carried)-v)*keep
  }
  // The city has hills: gravity pulls along the road's grade (never on a circuit, they are flat).
  if(course.free&&(Math.abs(v)>.3||gas||b.boost)){const grade=(height(b.x+s*1.4,b.z-c*1.4)-height(b.x-s*1.4,b.z+c*1.4))/2.8;v-=dt*9.81*Math.max(-.3,Math.min(.3,grade));b.grade=grade;if(v>CITY_TOP)v=Math.max(CITY_TOP,v-dt*12)}
  if(b.off)v*=Math.exp(-dt*.72)
  b.vx=s*v+c*side;b.vz=-c*v+s*side;b.v=v
  b.x+=dt*b.vx;b.z+=dt*b.vz
 }
 for(let iter=0;iter<2;iter++)for(const b of all)if(!b.time){
  if(!course.free)for(let a of buildings)if(collide(b,a))b.walls=(b.walls||0)+1
  for(let o of all)if(o.i>b.i&&!o.time)collide(b,o)
 }
 for(const b of all)if(!b.time){
  const ai=!!b.i&&!local
  if(course.free){if(zone.ready)contact(b);const g=ground(b.x,b.z);b.off=g===2;b.lane=0;b.s=b.valid=0;b.wrong=b.miss=false;continue}
  const n=nearest(b.x,b.z),prev=b.s
  wallContact(b,n)
  b.s=n.d+length*Math.round((prev-n.d)/length);b.lane=n.l;b.off=n.dist>road
  b.wrong=Math.cos(b.a-n.a)<-.15&&b.v>1
  if(!ai&&b.lostFor>0&&!b.off&&Math.abs(b.s-b.valid)>gap){
   b.miss=true
   recover(b,all,true)
   continue
  }
  const gate=b.gate*gap
  // Crossing is a swept interval. A narrow window can skip a gate after a contact.
  const advance=b.s-prev
  const crossed=prev<gate&&b.s>=gate&&advance<gap/2
  const rejoined=b.miss&&b.s>=gate&&b.s<=gate+4&&advance>0
  if(!b.off&&!b.wrong&&(crossed||rejoined)){
   b.gate++
   if(b.gate%90===1&&b.gate<=90*laps)b.picked=b.pickups[(b.gate-1)/90]
   if(b.gate>90*laps){b.time=clock-dt*clamp((b.s-gate)/(b.s-prev),0,1);b.s=length*laps}
  }
  b.miss=!b.time&&b.s>=b.gate*gap
  if(!b.off&&!b.miss&&b.s>=(b.gate-1)*gap)b.valid=b.s
  if(!ai&&!b.time){
   b.returned=Math.max(0,(b.returned||0)-dt)
   b.lostFor=b.off||b.miss?(b.lostFor||0)+dt:0
   if(b.lostFor>=1.1||b.miss&&(!b.off||b.lostFor>=.55))recover(b,all,true)
  }
  if(ai){
   b.stuck=b.off||b.wrong||b.miss||clock>3&&b.v<2?b.stuck+dt:0
   if(b.stuck>1.6-difficulty*.3)recover(b,all)
  }
 }
}
export function progress(b){
 // Freeze progress on an excursion, including when another stretch is closer.
 return b.off||b.miss?b.valid:b.s
}
export const order=all=>all.slice().sort((a,b)=>{
 if(a.time||b.time)return (a.time||Infinity)-(b.time||Infinity)
 return progress(b)-progress(a)
})
