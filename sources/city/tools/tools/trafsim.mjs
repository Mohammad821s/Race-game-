// trafsim.mjs [minutes] [count] [seed] [player 0|1] : the town's cars without a picture: do they touch, run a red light, get stuck?
import {readFileSync} from 'fs'
const D=process.env.DIST||'D:/Projects/Race-game-/dist',{network,traffic,light,point,way}=await import('file:///'+D+'/zone/traffic.js')
const J=JSON.parse(readFileSync(D+'/zone/lanes.json')),N=network(J),[min_=5,count=28,seed=1,pl=0]=process.argv.slice(2).map(Number)
const types=[{name:'kei',len:3.4,wide:1.48,base:2.45,nose:.6,radius:.28,share:3},{name:'saloon',len:4.6,wide:1.75,base:2.7,nose:.85,radius:.32,share:5},{name:'van',len:4.8,wide:1.7,base:2.57,nose:.95,radius:.32,share:3},{name:'truck',len:6.4,wide:2.1,base:3.4,nose:1.1,radius:.38,share:1.5,turn:7},{name:'bus',len:9,wide:2.3,base:4.4,nose:2,radius:.45,share:.8,turn:10}]
const T=traffic(N,types,{count,seed,hidden:()=>true,reach:pl?[60,330]:[0,900]})
const box=c=>{const m=c.nose-c.len/2;return {x:c.x+Math.sin(c.a)*m,z:c.z-Math.cos(c.a)*m,a:c.a,w:c.hw-.05,h:c.len/2-.05}}
const over=(a,b)=>{const dx=b.x-a.x,dz=b.z-a.z;for(const t of[a.a,a.a+Math.PI/2,b.a,b.a+Math.PI/2]){const ux=Math.sin(t),uz=-Math.cos(t),r=q=>Math.abs(Math.sin(q.a)*ux-Math.cos(q.a)*uz)*q.h+Math.abs(Math.cos(q.a)*ux+Math.sin(q.a)*uz)*q.w;if(Math.abs(dx*ux+dz*uz)>r(a)+r(b))return false}return true}
const stuck=[];let time=0,touch=new Map,red=[],speed=0,n=0,waits=0,jump=0,acc=0,trips=new Set,ms=0;const dt=1/30,steps=min_*60/dt,last=new Map
let player=null,pc=null
if(pl){player={x:0,z:0,a:0,vx:0,vz:0,w:.95,h:2.2}}
T.fill(player,0)
for(let i=0;i<steps;i++){
 time+=dt
 if(pl){ // the player: a ghost that moves on along lanes at 14 m/s, with stops
  if(!pc||!pc.g){pc={g:N.lanes[(seed*37)%N.lanes.length],s:0}}
  const v=(time%40)<9?0:13;pc.s+=v*dt;while(pc.s>pc.g.len){pc.s-=pc.g.len;pc.g=pc.g.lane?(pc.g.outs[Math.floor(Math.random()*pc.g.outs.length)]||N.lanes[Math.floor(Math.random()*N.lanes.length)]):pc.g.b}
  const o=point(pc.g,pc.s,[0,0]),a=way(pc.g,pc.s);Object.assign(player,{x:o[0],z:o[1],a,vx:Math.sin(a)*v,vz:-Math.cos(a)*v})}
 const before=T.cars.map(c=>c.g);const t0=performance.now();T.step(dt,time,player);ms+=performance.now()-t0
 T.cars.forEach((c,k)=>{if(c.off)return;const b=before[k];if(b&&b!==c.g&&b.lane&&!c.g?.lane&&b.sig>=0&&c.g){const l=light(N,b.sig,time),u=((time-N.sig[b.sig][0])%44+44)%44-N.sig[b.sig][1]-3;if(l===2&&u>.4)red.push([Math.round(time),k,Math.round(c.x),Math.round(c.z),+u.toFixed(1),+c.v.toFixed(1)])}
  if(c.g&&!c.g.lane)trips.add(c.g.i);speed+=c.v;n++;if(c.wait>10)waits++;if(c.wait>24&&!c.told){c.told=1;stuck.push(T.why(c))}else if(c.wait<1)c.told=0
  const p=last.get(k);if(p&&p.b===c.born&&Math.hypot(c.x-p.x,c.z-p.z)>1.2)jump++;last.set(k,{x:c.x,z:c.z,b:c.born})})
 if(i%3===0){const L=T.cars.filter(c=>!c.off).map(c=>[c,box(c)]);for(let a=0;a<L.length;a++)for(let b=a+1;b<L.length;b++){if(Math.hypot(L[a][1].x-L[b][1].x,L[a][1].z-L[b][1].z)>12)continue;if(over(L[a][1],L[b][1])){const k=L[a][0].i+'-'+L[b][0].i,w=touch.get(k);if(!w||time-w.t>4)touch.set(k,{t:time,first:Math.round(time),x:Math.round(L[a][0].x),z:Math.round(L[a][0].z),a:L[a][0],b:L[b][0],n:(w?.n||0)+1,d:[L[a][0].g?.lane?'lane':L[a][0].g?.turn,L[b][0].g?.lane?'lane':L[b][0].g?.turn,L[a][0].t.name,L[b][0].t.name,+L[a][0].v.toFixed(1),+L[b][0].v.toFixed(1)]});else w.t=time}}}
}
console.log(`${min_} min, ${count} cars, seed ${seed}: touching pairs ${touch.size}, red lights ${red.length}, hopeless ${T.stuck}, waits>10s ${(waits/n*100).toFixed(1)} %, mean speed ${(speed/n*3.6).toFixed(1)} km/h, links used ${trips.size} of ${N.links.length}, jumps ${jump}, ${(ms/steps).toFixed(3)} ms a step, places ${T.moved}`)
for(const w of [...touch.values()].slice(0,14))console.log('  touch',w.first,'s at',w.x,w.z,w.d.join(' '))
if(red.length)console.log('  red',JSON.stringify(red.slice(0,8)))

const G={};for(const w of stuck){const k=[w.on,w.lane?'lane':'way',w.turn,'go',w.go,'light',w.light,'room',w.room,'bar',w.bar>1e8?'-':Math.sign(w.bar),'must',w.must,'at',w.x,w.z].join(' ');G[k]=(G[k]||0)+1}
for(const [k,n] of Object.entries(G).sort((a,b)=>b[1]-a[1]).slice(0,22))console.log('  stuck',n,k)
