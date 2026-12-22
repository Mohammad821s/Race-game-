// The cars of the town without a picture: they keep to their lanes and to the left, stop at red lights and stop signs, do not touch each other, do not get stuck, do not jump,
// and there are never more of them than ordered.  node scripts/traffic-check.mjs [minutes] [count] [seed]   (no numbers: the four runs of npm test)
import fs from 'node:fs'
import {network,traffic,light,point,way} from '../dist/zone/traffic.js'
const read=f=>JSON.parse(fs.readFileSync(new URL('../dist/zone/'+f,import.meta.url),'utf8')),J=read('lanes.json'),Z=read('zone.json'),N=network(J),args=process.argv.slice(2).map(Number),{hypot,sin,cos,abs,PI,round}=Math,bad=[]
const fail=(...a)=>bad.push(a.join(' ')),wrap=a=>Math.atan2(sin(a),cos(a))
// the cars themselves, as the game reads them: the table at the head of fleet.bin
const file=new URL('../dist/zone/fleet.bin',import.meta.url),types=fs.existsSync(file)?(b=>Object.entries(JSON.parse(b.toString('utf8',8,8+b.readUInt32LE(4))).things).filter(([,t])=>t.info).map(([id,t])=>({name:id,...t.info})))(fs.readFileSync(file)):[{name:'kei',len:3.4,wide:1.48,base:2.45,nose:.6,radius:.28,share:3},{name:'saloon',len:4.6,wide:1.75,base:2.7,nose:.85,radius:.32,share:5},{name:'van',len:4.8,wide:1.7,base:2.57,nose:.95,radius:.32,share:3},{name:'truck',len:6.4,wide:2.1,base:3.4,nose:1.1,radius:.38,share:1.5,turn:8},{name:'bus',len:9,wide:2.3,base:4.4,nose:2,radius:.45,share:.8,turn:15}]
// ---- the plan itself: lines without holes, two-way streets driven on the left, every signal with its lanes
{let hole=0,right=0,both=0
 for(const k of N.links){const e=k.a.x.length-1;const d=hypot(k.x[0]-k.a.x[e],k.z[0]-k.a.z[e]),f=k.x.length-1,g=hypot(k.x[f]-k.b.x[0],k.z[f]-k.b.z[0]);if(d>.12||g>.12){hole++;fail('a way with a hole of',d.toFixed(2),g.toFixed(2),'m at',round(k.x[0]),round(k.z[0]))}}
 // the lane next to it that comes the other way lies on its right
 for(const l of N.lanes){const s=l.len/2,p=[...point(l,s,[0,0])],a=way(l,s);for(const o of N.lanes){if(o===l||p[0]<o.x0-7||p[0]>o.x1+7||p[1]<o.z0-7||p[1]>o.z1+7)continue;for(let q=0;q<=o.len;q+=3){const u=point(o,q,[0,0]),dx=u[0]-p[0],dz=u[1]-p[1];if(hypot(dx,dz)>4.4||abs(dx*sin(a)-dz*cos(a))>1.6||cos(way(o,q)-a)>-.9)continue;both++;if(dx*cos(a)+dz*sin(a)<0){right++;fail('the other direction lies on the left at',round(p[0]),round(p[1]))}break}}}
 for(const l of N.lanes)if(l.sig>=N.sig.length)fail('a lane without its signal',l.i)
 if(J.heads.length!==Z.props.signal.length)fail('signals in the town',Z.props.signal.length,'signals in the plan',J.heads.length)
 console.log('lanes',N.lanes.length,'ways',N.links.length,'| beside the other direction',both,'| signals',J.heads.length,'| stop signs',N.lanes.filter(l=>l.must).length)}
const box=c=>{const m=c.nose-c.len/2;return {x:c.x+sin(c.a)*m,z:c.z-cos(c.a)*m,a:c.a,w:c.hw-.05,h:c.len/2-.05}}
const over=(a,b)=>{const dx=b.x-a.x,dz=b.z-a.z;for(const t of[a.a,a.a+PI/2,b.a,b.a+PI/2]){const ux=sin(t),uz=-cos(t),r=q=>abs(sin(q.a)*ux-cos(q.a)*uz)*q.h+abs(cos(q.a)*ux+sin(q.a)*uz)*q.w;if(abs(dx*ux+dz*uz)>r(a)+r(b))return false}return true}
// ---- minutes of driving.  how: a player who drives along, one who stands in the way, one who rams what comes near
function run(minutes,count,seed,how){
 const N=network(J);let sd=seed*7919%2147483647;const dice=()=>(sd=sd*16807%2147483647)/2147483647
 const T=traffic(N,types,{count,seed,hidden:()=>true,clear:()=>true,reach:how?[60,330]:[0,900]}),dt=1/60,steps=minutes*3600,last=new Map,nose=new Map,touch=new Map,used=new Set
 let time=0,ms=0,speed=0,n=0,most=0,red=0,jumps=0,ran=0,stood=0,stops=0,hits=0,off=0,calm=0,g=N.lanes[floorOf(dice()*N.lanes.length)],s=0
 const player=how?{x:0,z:0,a:0,vx:0,vz:0,w:.95,h:2.2}:null,go=v=>{s+=v*dt;while(s>g.len){s-=g.len;g=g.lane?g.outs[floorOf(dice()*g.outs.length)]||N.lanes[floorOf(dice()*N.lanes.length)]:g.b}const o=point(g,s,[0,0]),a=way(g,s);Object.assign(player,{x:o[0],z:o[1],a,vx:sin(a)*v,vz:-cos(a)*v})}
 if(how)go(0);T.fill(player,0)
 for(let i=0;i<steps;i++){
  time+=dt;if(how==='drives')go(time%40<9?0:13);else if(how==='stands')go(time%90<60?0:16);else if(how==='rams'){go(12);if(i%20===0){const c=T.cars.find(c=>!c.off&&hypot(c.x-player.x,c.z-player.z)<9);if(c&&dice()<.4){T.strike(c,(dice()-.5)*16,(dice()-.5)*16,(dice()-.5)*4);hits++}}}
  const was=T.cars.map(c=>[c.g,c.stood,c.loose]),t0=performance.now();T.step(dt,time,player);ms+=performance.now()-t0
  most=Math.max(most,T.cars.filter(c=>!c.off).length)
  T.cars.forEach((c,k)=>{if(c.off){last.delete(k);return}const [b,ok,loose]=was[k]||[]
   if(![c.x,c.z,c.a,c.v,c.rx,c.rz].every(Number.isFinite)){fail('a car without a place',k,time.toFixed(1));c.off=true;return}
   if(b&&b!==c.g&&b.lane&&c.g&&!c.g.lane&&!loose){used.add(c.g.i);if(b.sig>=0){const at=nose.get(k)??time,u=((at-N.sig[b.sig][0])%44+44)%44-N.sig[b.sig][1]-3;if(light(N,b.sig,at)===2&&u>.4){red++;fail('red light run',u.toFixed(1),'s late at',round(c.x),round(c.z),'seed',seed)}}
    if(b.must){stops++;if(!ok){ran++;fail('a stop sign passed at',round(c.x),round(c.z))}}}
   // when its nose went over the line: who turns right goes in at green, waits for those who come and leaves when it is red already
   if(c.g?.lane&&c.g.sig>=0&&c.s+c.nose>c.g.len+.1){if(!nose.has(k))nose.set(k,time)}else nose.delete(k)
   speed+=c.v;n++;if(c.g&&!c.loose&&abs(c.lat)<.05&&i%15===0){calm++;const d=c.g;if(cos(c.a-way(d,c.s))<.2)off++}
   const p=last.get(k);if(p&&p.b===c.born&&!c.loose&&!loose&&hypot(c.x-p.x,c.z-p.z)>max(.6,c.v*dt+.35)){jumps++;fail('a jump of',hypot(c.x-p.x,c.z-p.z).toFixed(2),'m at',round(c.x),round(c.z),'speed',c.v.toFixed(1),'side',c.lat.toFixed(2),'was',b?.lane?'lane':b?.turn,b?.i,'is',c.g?.lane?'lane':c.g?.turn,c.g?.i,'seed',seed)}last.set(k,{x:c.x,z:c.z,b:c.born})})
  if(i%6===0){const L=T.cars.filter(c=>!c.off&&!c.loose&&!c.hazard).map(c=>[c,box(c)]);for(let a=0;a<L.length;a++)for(let b=a+1;b<L.length;b++){if(hypot(L[a][1].x-L[b][1].x,L[a][1].z-L[b][1].z)>10)continue;if(over(L[a][1],L[b][1])){const k=L[a][0].i+'-'+L[b][0].i,w=touch.get(k);if(!w||time-w>4)fail('two cars in one another at',round(L[a][1].x),round(L[a][1].z),L[a][0].t.name,L[b][0].t.name,L[a][0].g?.lane?'lane':L[a][0].g?.turn,L[b][0].g?.lane?'lane':L[b][0].g?.turn,'second',round(time),'seed',seed);touch.set(k,time)}}}
 }
 if(most>count)fail('more cars than ordered',most,'of',count);if(off/calm>.002)fail('cars across their lane',off,'of',calm);if(T.stuck>minutes*count/200+1)fail('stuck cars',T.stuck,'seed',seed)
 if(!how&&used.size<N.links.length*.35)fail('they always drive the same ways',used.size)
 console.log(`${minutes} min, ${count} cars${how?', the player '+how:''}: touched ${touch.size}, red ${red}, stop signs ${stops-ran} of ${stops}, jumps ${jumps}, stuck ${T.stuck}, ways used ${used.size} of ${N.links.length}, ${(speed/n*3.6).toFixed(0)} km/h, ${(ms/steps).toFixed(3)} ms a step${hits?', hit '+hits:''}`)}
const floorOf=Math.floor,max=Math.max
if(args.length)run(args[0]||5,args[1]||28,args[2]||1,process.argv[5]);else{run(12,28,1);run(8,28,3,'drives');run(6,20,5,'stands');run(6,28,7,'rams')}
// ---- a smaller number is kept as well, and none is none
{const T=traffic(network(J),types,{count:20,seed:4,hidden:()=>true});let t=0;const p={x:0,z:0,a:0,vx:0,vz:0,w:.95,h:2.2};T.fill(p,0);T.limit=6;for(let i=0;i<60*20;i++)T.step(1/60,t+=1/60,p);const n=T.cars.filter(c=>!c.off).length;if(n>6)fail('asked for 6 cars, there are',n)}
if(bad.length){console.error(bad.length+' faults in the traffic\n  '+bad.slice(0,16).join('\n  '));process.exit(1)}console.log('traffic check passed')
