// The cars of the town without a picture: they keep to their lanes and to the left, stop at red lights and stop signs, do not touch each other, do not get stuck, do not jump,
// and there are never more of them than ordered. Who is hit drives back into a lane, who meets a parked car passes it, nobody waits at the edge of the map.
// node scripts/traffic-check.mjs [minutes] [count] [seed]   (no numbers: the four runs of npm test)
import fs from 'node:fs'
import zlib from 'node:zlib'
import {network,traffic,light,point,way} from '../dist/zone/traffic.js'
import {collide} from '../dist/circuit.js'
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
// ---- the same with the walls and pavements of the town (collide.png, read here without a library)
const {data,ch,B}=(()=>{const b=fs.readFileSync(new URL('../dist/zone/collide.png',import.meta.url)),B=Z.raster,parts=[];let i=8,w=0,h=0,ch=3,palette=null;while(i<b.length){const n=b.readUInt32BE(i),k=b.toString('latin1',i+4,i+8);if(k==='IHDR'){w=b.readUInt32BE(i+8);h=b.readUInt32BE(i+12);ch={0:1,2:3,3:1,4:2,6:4}[b[i+17]];if(b[i+16]!==8||!ch||b[i+20])throw Error('collide.png is stored in another way')}else if(k==='PLTE')palette=b.subarray(i+8,i+8+n);else if(k==='IDAT')parts.push(b.subarray(i+8,i+8+n));i+=n+12}
 const raw=zlib.inflateSync(Buffer.concat(parts)),row=w*ch,o=Buffer.alloc(row*h);for(let y=0;y<h;y++){const f=raw[y*(row+1)];for(let x=0;x<row;x++){const l=x>=ch?o[y*row+x-ch]:0,u=y?o[(y-1)*row+x]:0,c=x>=ch&&y?o[(y-1)*row+x-ch]:0,p=l+u-c,pl=abs(p-l),pu=abs(p-u),pc=abs(p-c);o[y*row+x]=raw[y*(row+1)+1+x]+[0,l,u,l+u>>1,pl<=pu&&pl<=pc?l:pu<=pc?u:c][f]}}
 if(w!==B.w||h!==B.h)throw Error('collide.png has another size than zone.json says')
 if(palette){const p=Buffer.alloc(w*h*3);for(let j=0;j<w*h;j++){p[j*3]=palette[o[j]*3];p[j*3+2]=palette[o[j]*3+2]}return {data:p,ch:3,B}}return {data:o,ch,B}})()
const R=(i,j)=>data[(j*B.w+i)*ch],gap=(x,z)=>{const u=(x-B.x)/B.cell-.5,v=(z-B.z)/B.cell-.5,i=floorOf(u),j=floorOf(v);if(i<0||j<0||i>=B.w-1||j>=B.h-1)return -5;const a=u-i,b=v-j;return ((R(i,j)*(1-a)+R(i+1,j)*a)*(1-b)+(R(i,j+1)*(1-a)+R(i+1,j+1)*a)*b-80)/12}
const soil=(x,z)=>{const i=floorOf((x-B.x)/B.cell),j=floorOf((z-B.z)/B.cell);return i<0||j<0||i>=B.w||j>=B.h?1:round(data[(j*B.w+i)*ch+2]/60)}
const wall=(b,c)=>{const g=gap(b.x,b.z),need=c.hw+.15;if(g>=need||g<-1.2)return;const n=.6,ax=gap(b.x+n,b.z)-gap(b.x-n,b.z),az=gap(b.x,b.z+n)-gap(b.x,b.z-n),l=hypot(ax,az);if(l<1e-3)return;const ux=ax/l,uz=az/l,into=b.vx*ux+b.vz*uz,m=Math.min(.25,need-g);b.x+=ux*m;b.z+=uz*m;if(into<0){b.vx-=ux*into*1.3;b.vz-=uz*into*1.3;b.yaw*=.6}}
const town=(seed,seen=false)=>{let sd=seed*7919%2147483647;const dice=()=>(sd=sd*16807%2147483647)/2147483647,N=network(J),p={x:0,z:0,a:0,vx:0,vz:0,w:.98,h:2.25},T=traffic(N,types,{count:28,seed,hidden:(x,z)=>!seen&&hypot(x-p.x,z-p.z)>60,gap,soil,reach:[90,290]}),stand=(g,s,side=0,turn=0)=>{const o=point(g,s,[0,0]),a=way(g,s);p.x=o[0]+cos(a)*side;p.z=o[1]+sin(a)*side;p.a=a+turn};return {N,T,p,dice,stand,time:0,step(){T.step(1/60,this.time+=1/60,p)}}}
// blows of every strength: a light one only shoves the car, after a strong one it drives back into a lane by itself
{const w=town(3),{T,N,p,dice}=w,blows=[];w.stand(N.lanes[60],10);T.fill(p,0)
 for(let i=0;i<60*60*8;i++){if(i%240===0){const near=T.cars.filter(c=>!c.off&&!c.loose&&!c.hand&&hypot(c.x-p.x,c.z-p.z)<130),c=near[floorOf(dice()*near.length)];if(c){const a=dice()*6.283,v=dice()<.4?dice()*2:2+dice()*12;T.strike(c,sin(a)*v,-cos(a)*v,(dice()-.5)*v*.5,wall);blows.push({c,born:c.born,t:w.time,light:!c.loose,end:c.loose?null:0})}}
  if(i%3600===3599){const g=N.lanes[floorOf(dice()*N.lanes.length)];w.stand(g,(g.s0+g.s1)/2)}
  w.step();for(const h of blows)if(h.end===null){if(h.c.off||h.c.born!==h.born)h.end=-1;else if(h.c.g)h.end=w.time-h.t}}
 const back=blows.filter(h=>h.end>0).map(h=>h.end).sort((a,b)=>a-b),q=f=>back[floorOf((back.length-1)*f)],gone=blows.filter(h=>h.end===-1).length,out=blows.filter(h=>h.end===null&&w.time-h.t>60).length
 if(q(.5)>9||q(.9)>20)fail('cars that were hit come back late: half within',q(.5).toFixed(1),'s, nine of ten within',q(.9).toFixed(1),'s');if(gone>blows.length*.12)fail('cars that were hit and never came back',gone,'of',blows.length);if(out)fail('cars that were hit stand there after a minute',out)
 console.log(`${blows.length} blows: ${blows.filter(h=>h.light).length} only shoved, ${back.length} back in a lane, half within ${q(.5).toFixed(1)} s, nine of ten within ${q(.9).toFixed(1)} s, ${gone} gone`)}
// the player's car stands in the lane before one that comes: that one passes it and is on its way (where the street is too narrow for two, or at a red light, it may wait)
{let tried=0,gone=0;const took=[],left=[];for(const seed of[5,6]){const w=town(seed),{T,N,p}=w,done=new Set;w.stand(N.lanes[60],10);T.fill(p,0);for(let i=0;i<300;i++)w.step()
  for(let n=0;n<24&&w.time<2400;){const c=T.cars.find(c=>!c.off&&!c.passing&&c.g?.lane&&c.v>3&&!done.has(c.g.i)&&Math.min(c.g.s1,c.g.len)-c.s>58&&c.s>c.g.s0+4);if(!c){if(done.size>40)done.clear();w.step();continue}
   const g=c.g,s=c.s+32,o=point(g,s,[0,0]),u=way(g,s);done.add(g.i);if(gap(o[0],o[1])<1.2||T.cars.some(q=>!q.off&&q!==c&&hypot(q.x-o[0],q.z-o[1])<9)){w.step();continue}
   // room beside it for a car: on one side at least 4.6 m of road from the middle of the player's car
   const wide=q=>{let d=0;while(d<7&&gap(o[0]+cos(u)*q*d,o[1]+sin(u)*q*d)>.5)d+=.25;return d};if(max(wide(1),wide(-1))<4.6)continue
   n++;tried++;w.stand(g,s,0,((n*7)%5-2)*.09);const born=c.born,t0=w.time;let ok=false
   while(w.time-t0<45){w.step();if(c.off||c.born!==born)break;if((c.x-p.x)*sin(u)-(c.z-p.z)*cos(u)>6||hypot(c.x-p.x,c.z-p.z)>48){ok=true;break}}
   if(ok){took.push(w.time-t0)}else{gone++;left.push([round(p.x),round(p.z),c.off?'gone':'waits'].join(' '))}}}
 took.sort((a,b)=>a-b);if(tried<30||gone>tried*.1)fail('the parked player is in the way:',gone,'of',tried,'cars did not get past at',left.join(', '));if(!(took[took.length>>1]<16))fail('they need too long to get past the parked player',took[took.length>>1],'s')
 console.log(`parked before ${tried} cars: ${took.length} got past, half within ${took[took.length>>1]?.toFixed(0)} s, nine of ten within ${took[floorOf(took.length*.9)]?.toFixed(0)} s, ${gone} waited${left.length?' ('+left.join(', ')+')':''}`)}
// the player drives into a car and stays there, touching it: it gets away from him all the same (the blow is the game's own, as in fleet.js)
{let tried=0,again=0;const took=[],left=[];for(const seed of[1,4]){const w=town(seed),{T,N,p,dice}=w,o2=[0,0],b={};Object.assign(p,{yaw:0,inv:1,loose:0,hit:0});w.stand(N.lanes[60],10);T.fill(p,0)
  const step=()=>{p.x+=p.vx/60;p.z+=p.vz/60;p.a+=p.yaw/60;p.yaw*=.93;wall(p,{hw:.98});for(const c of T.cars){if(c.off||abs(c.x-p.x)>9||abs(c.z-p.z)>9)continue;T.middle(c,o2);const l=c.loose;Object.assign(b,{x:o2[0],z:o2[1],a:c.a,w:c.hw,h:c.len/2,vx:l?l.vx:sin(c.a)*c.v*c.gear,vz:l?l.vz:-cos(c.a)*c.v*c.gear,yaw:0,inv:1500/c.t.mass,loose:0,hit:0})
     const vx=b.vx,vz=b.vz,stands=hypot(p.vx,p.vz)<.4,still=c.hand&&!l&&stands&&c.v<2.2;if(!collide(still?{x:p.x,z:p.z,a:p.a,w:p.w,h:p.h,vx:0,vz:0,yaw:0,inv:.02,loose:0,hit:0}:p,b))continue;T.strike(c,b.vx-vx,b.vz-vz,b.yaw*1.6,wall,b.x-o2[0],b.z-o2[1]);if(!l&&c.loose&&stands)again++}w.step()}
  for(let n=0;n<20&&w.time<2400;){for(let i=0;i<120;i++){p.vx=p.vz=0;step()}
   const list=T.cars.filter(c=>!c.off&&c.g?.lane&&!c.hand&&c.s>c.g.s0+5&&c.s<c.g.s1-4),c=list[floorOf(dice()*list.length)];if(!c)continue;const how=floorOf(dice()*4),a=c.a+[0,1.57,2.9,.6][how]*(dice()<.5?-1:1),v=4+dice()*14+c.v,d=how===1?4.2:5.4,x=c.x-sin(c.a)*1.2-sin(a)*d,z=c.z+cos(c.a)*1.2+cos(a)*d;if(gap(x,z)<1)continue
   Object.assign(p,{x,z,a,vx:sin(a)*v,vz:-cos(a)*v,yaw:0});const born=c.born;let hit=0,ok=false;for(let i=0;i<45*60;i++){step();if(!hit&&(c.loose||c.shock>w.time))hit=w.time;if(hit||i>40){p.vx*=.93;p.vz*=.93;if(hypot(p.vx,p.vz)<.1)p.vx=p.vz=0}if(c.off||c.born!==born)break;if(hit&&c.g&&hypot(c.x-p.x,c.z-p.z)>12){ok=true;break}}
   if(!hit)continue;n++;tried++;if(ok)took.push(w.time-hit);else left.push([round(c.x),round(c.z)].join(' '))}}
 took.sort((a,b)=>a-b);if(tried<30||left.length>tried*.12)fail('cars that were hit do not get away from the player:',left.length,'of',tried,'at',left.join(', '));if(again>4)fail('cars that were hit run into the standing player again and again:',again,'times')
 console.log(`${tried} crashes, the player stays there: ${took.length} got away, half within ${took[took.length>>1]?.toFixed(0)} s, nine of ten within ${took[floorOf(took.length*.9)]?.toFixed(0)} s${left.length?', '+left.length+' waited ('+left.join(', ')+')':''}`)}
// a player who looks on at the edge of the map: the cars drive out and others come in, none stands there
{let out=0,came=0,still=0;for(const seed of[1,4,7]){const w=town(seed,true),{T,N,p}=w,l=N.lanes.filter(l=>l.leave&&l.rank>=2),g=l[seed*5%l.length],held=new Map;w.stand(g,g.s1-14,g.left<0?-3.4:3.4);T.fill(p,0)
  for(let i=0;i<60*60*3;i++){w.step();for(const c of T.cars){if(!c.off&&c.v<.2&&!(c.g?.sig>=0)&&(abs(c.x)>575||abs(c.z)>350)){const t=(held.get(c.born)||0)+1/60;held.set(c.born,t);if(t>12&&t-1/60<=12)still++}}}
  out+=T.went;came+=T.came}
 if(out<12||!came)fail('at the edge only',out,'cars went out and',came,'came in');if(still)fail(still,'cars stand at the edge of the map');console.log('at the edge:',out,'drove out,',came,'came in,',still,'stood there')}
// ---- a smaller number is kept as well, and none is none
{const T=traffic(network(J),types,{count:20,seed:4,hidden:()=>true});let t=0;const p={x:0,z:0,a:0,vx:0,vz:0,w:.95,h:2.2};T.fill(p,0);T.limit=6;for(let i=0;i<60*20;i++)T.step(1/60,t+=1/60,p);const n=T.cars.filter(c=>!c.off).length;if(n>6)fail('asked for 6 cars, there are',n)}
if(bad.length){console.error(bad.length+' faults in the traffic\n  '+bad.slice(0,16).join('\n  '));process.exit(1)}console.log('traffic check passed')
