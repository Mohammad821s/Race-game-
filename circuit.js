import {course,difficulty,drivers} from './tour.js'
import {cars,acceleration,heavyCarId} from './cars.js'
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
  if(b.picked[p.i]>0){b.picked[p.i]-=dt;continue}
  if(b.charge<.999&&(p.x-b.x)**2+(p.z-b.z)**2<2.45**2){
   b.charge=1;b.wait=0;b.locked=false;b.flash=1.05;b.picked[p.i]=18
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
  if(speed>2){b.hit=.23;b.vx*=.985;b.vz*=.985}
  b.yaw-=side*Math.min(.38,speed*.027)
 }
}
export function grid(id){
 const tier=cars[id][4],list=[id]
 const legal=cars.map((_,i)=>i).filter(i=>i!==id&&cars[i][0]!==heavyCarId&&(cars[i][4]===6)===(tier===6))
 while(list.length<drivers){
  const n=list.length
  const higher=difficulty===3&&tier<5&&n===1&&Math.random()<.85
  let target=higher?tier+1:Math.random()<[.18,.47,.77,1][difficulty]?tier:Math.max(1,tier-1-(difficulty===0&&Math.random()<.5?1:0))
  if(tier===6)target=6
  const pool=legal.filter(i=>cars[i][4]===target)
  const unique=pool.filter(i=>!list.includes(i))
  const options=unique.length?unique:pool.length?pool:legal
  list.push(options[Math.floor(Math.random()*options.length)])
 }
 return list.map((id,i)=>{
  const line=(i%2?1:-1)*3.5,start=-Math.floor(i/2)*8
  return {...at(start,line),i,id,line,charge:1,picked:new Float32Array(18),flash:0,wait:0,locked:false,lane:line,w:.98,h:cars[id][5]/2,inv:1,vx:0,vz:0,yaw:0,v:0,time:0,s:start,valid:start,gate:1,off:false,wrong:false,miss:false,hit:0,cool:0,stuck:0,steer:0,passLane:null,avoidUntil:0}
 })
}
// Oriented footprints. Resolve the shallowest separating axis, then normal and friction impulses.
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
  const j=1.075*closing/mass,k=clamp((x*nz-z*nx)/mass,-j*.31,j*.31)
  for(const [b,sign] of [[A,-1],[B,1]])if(b.inv){
   b.vx+=sign*(nx*j-nz*k);b.vz+=sign*(nz*j+nx*k)
   b.yaw+=sign*clamp((nx*Math.cos(b.a)+nz*Math.sin(b.a))*j*.012,-.48,.48)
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
   lostFor:0,returned:automatic?1:0,cameraSpeed:speed,stuck:0,miss:false,off:false,wrong:false,steer:0,cool:1})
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
 const target=at(b.s+look,clamp(lane,-8,8))
 const err=wrap(Math.atan2(target.x-b.x,b.z-target.z)-b.a)
 let limit=cars[b.id][3]/3.6*([.8,.93,1.06,1.18][difficulty]-.009*(b.i%4))
 for(let j=0;j<145;j+=16){
  const curve=Math.abs(wrap(at(b.s+j+26).a-at(b.s+j).a))/26
  limit=Math.min(limit,Math.sqrt([400,570,820,1080][difficulty]/(curve*26+.00001)+j*[34,42,48,52][difficulty]))
 }
 if(Math.abs(err)>.6)limit=15
 return {turn:clamp(err*[2.45,2.8,3.2,3.6][difficulty],-1,1),gas:sp<limit,brake:sp>limit+2,nitro:limit>[75,63,53,40][difficulty]&&sp<limit-3&&Math.abs(err)<.24}
}
// Wheel shaping only. No racing line, target lane, speed limit or pedal commands.
export function wheelInput(b,raw){
 const v=Math.max(0,b.v)
 const x=clamp((Math.abs(raw)-.04)/.96,0,1)
 const gain=clamp(v/90,0,1)
 const hand=Math.sign(raw)*x*(1-(.23+.43*gain)*(1-x))
 if(v<5||b.off||b.wrong||b.miss)return hand
 // Trim outward drift close to the shoulder. A deliberate turn always wins.
 const error=wrap(b.a-at(b.s).a)
 const side=Math.sign(b.lane)
 const risk=clamp((Math.abs(b.lane)+Math.max(0,side*Math.sin(error))*v*.21-6)/4,0,1)
 const trim=clamp(error*1.5+side*.24,-.5,.5)*risk
 return clamp(hand-trim*(1-x),-1,1)
}
export function simulate(all,keys,dt,clock){
 for(const b of all){
  if(b.time)continue
  const input=b.i?pilot(b,all):keys
  const soft=!b.i&&keys.assist!==false
  const turn=soft?wheelInput(b,keys.turn||0):input.turn
  const {gas,brake,nitro}=input
  b.hit=Math.max(0,b.hit-dt);b.cool=Math.max(0,b.cool-dt)
  b.steer+=(turn-b.steer)*(1-Math.exp(-dt*(soft?(Math.abs(turn)<Math.abs(b.steer)?17:10):b.i?11:15)))
  const forward=b.vx*Math.sin(b.a)-b.vz*Math.cos(b.a),speed=Math.abs(forward)
  const rate=soft?clamp(forward*.16,-1.56,1.56)/(1+speed*.003):b.i?clamp(forward*.18,-1.7,1.7)/(1+speed*.005):clamp(forward*.185,-1.66,1.66)/(1+speed*.013)
  b.a=wrap(b.a+dt*(b.yaw+b.steer*rate))
  b.yaw*=Math.exp(-dt*5)
  const s=Math.sin(b.a),c=Math.cos(b.a)
  let v=b.vx*s-b.vz*c,side=(b.vx*c+b.vz*s)*Math.exp(-dt*(b.off?3.6:soft?19:b.i?14+difficulty*3:12))
  nitrous(b,nitro&&!brake,dt);b.brake=brake
  const top=cars[b.id][3]/3.6*(b.boost?1.19:1),acc=acceleration(cars[b.id][4])
  if(brake)v=b.i?Math.max(0,v-31*dt):Math.max(-11,v-(v>0?35:7)*dt)
  else if(gas||b.boost){
   const thrust=acc*(1-.55*Math.max(0,v)/top)+(b.boost?12:0)
   v=v<top?Math.min(top,v+dt*thrust):Math.max(top,v-dt*12)
  }
  else v=Math.sign(v)*Math.max(0,Math.abs(v)-dt*(2+.0009*v*v))
  if(b.off)v*=Math.exp(-dt*.72)
  b.vx=s*v+c*side;b.vz=-c*v+s*side;b.v=v
  b.x+=dt*b.vx;b.z+=dt*b.vz
 }
 for(let iter=0;iter<2;iter++)for(const b of all)if(!b.time){
  for(let a of buildings)collide(b,a)
  for(let o of all)if(o.i>b.i&&!o.time)collide(b,o)
 }
 for(const b of all)if(!b.time){
  const n=nearest(b.x,b.z),prev=b.s
  wallContact(b,n)
  b.s=n.d+length*Math.round((prev-n.d)/length);b.lane=n.l;b.off=n.dist>road
  b.wrong=Math.cos(b.a-n.a)<-.15&&b.v>1
  if(!b.i&&b.lostFor>0&&!b.off&&Math.abs(b.s-b.valid)>gap){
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
   if(b.gate>90*laps){b.time=clock-dt*clamp((b.s-gate)/(b.s-prev),0,1);b.s=length*laps}
  }
  b.miss=!b.time&&b.s>=b.gate*gap
  if(!b.off&&!b.miss&&b.s>=(b.gate-1)*gap)b.valid=b.s
  if(!b.i&&!b.time){
   b.returned=Math.max(0,(b.returned||0)-dt)
   b.lostFor=b.off||b.miss?(b.lostFor||0)+dt:0
   if(b.lostFor>=1.1||b.miss&&(!b.off||b.lostFor>=.55))recover(b,all,true)
  }
  if(b.i){
   b.stuck=b.off||b.wrong||b.miss||clock>3&&b.v<2?b.stuck+dt:0
   if(b.stuck>1.6-difficulty*.3)recover(b,all)
  }
 }
}
function progress(b){
 // Freeze progress on an excursion, including when another stretch is closer.
 return b.off||b.miss?b.valid:b.s
}
export const order=all=>all.slice().sort((a,b)=>{
 if(a.time||b.time)return (a.time||Infinity)-(b.time||Infinity)
 return progress(b)-progress(a)
})
