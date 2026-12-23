// The cars of the town without a picture, with walls and pavements as in the game: what becomes of those that are hit, that meet a parked car, that reach the edge.
// node trafplay.mjs <hits|parks|edge|calm> [minutes] [seed] [count]
import fs from 'node:fs'
import {createRequire} from 'node:module'
const D=(process.env.DIST||'D:/Projects/_shibuya/wt/dist')+'/zone/',sharp=createRequire('file:///D:/Projects/_lod-tools/')('sharp')
const {network,traffic,light,point,way}=await import('file:///'+D+'traffic.js'),{hypot,sin,cos,abs,PI,round,floor,max,min}=Math
const J=JSON.parse(fs.readFileSync(D+'lanes.json')),Z=JSON.parse(fs.readFileSync(D+'zone.json')),{data,info}=await sharp(D+'collide.png').ensureAlpha().raw().toBuffer({resolveWithObject:true}),B=Z.raster
const R=(i,j)=>data[(j*B.w+i)*4],gap=(x,z)=>{const u=(x-B.x)/B.cell-.5,v=(z-B.z)/B.cell-.5,i=floor(u),j=floor(v);if(i<0||j<0||i>=B.w-1||j>=B.h-1)return -5;const a=u-i,b=v-j;return ((R(i,j)*(1-a)+R(i+1,j)*a)*(1-b)+(R(i,j+1)*(1-a)+R(i+1,j+1)*a)*b-80)/12}
const soil=(x,z)=>{const i=floor((x-B.x)/B.cell),j=floor((z-B.z)/B.cell);return i<0||j<0||i>=B.w||j>=B.h?1:round(data[(j*B.w+i)*4+2]/60)}
const b=fs.readFileSync(D+'fleet.bin'),types=Object.entries(JSON.parse(b.toString('utf8',8,8+b.readUInt32LE(4))).things).filter(([,t])=>t.info).map(([id,t])=>({name:id,...t.info}))
const [what='hits',min_='4',seed='1',cnt='28']=process.argv.slice(2),count=+cnt;let sd=(+seed*7919)%2147483647;const dice=()=>(sd=sd*16807%2147483647)/2147483647
const N=network(J),seen=what==='edge',T=traffic(N,types,{count,seed:+seed,hidden:(x,z)=>!seen&&hypot(x-player.x,z-player.z)>60,gap,soil,reach:[90,290]}),dt=1/60
const player={x:0,z:0,a:0,vx:0,vz:0,w:.98,h:2.25}
const wall=(b,c)=>{const g=gap(b.x,b.z),need=c.hw+.15;if(g>=need||g<-1.2)return;const n=.6,ax=gap(b.x+n,b.z)-gap(b.x-n,b.z),az=gap(b.x,b.z+n)-gap(b.x,b.z-n),l=hypot(ax,az);if(l<1e-3)return;const ux=ax/l,uz=az/l,into=b.vx*ux+b.vz*uz,m=min(.25,need-g);b.x+=ux*m;b.z+=uz*m;if(into<0){b.vx-=ux*into*1.3;b.vz-=uz*into*1.3;b.yaw*=.6}}
const box=c=>{const m=c.nose-c.len/2;return {x:c.x+sin(c.a)*m,z:c.z-cos(c.a)*m,a:c.a,w:c.hw-.04,h:c.len/2-.04}}
const over=(a,b)=>{const dx=b.x-a.x,dz=b.z-a.z;for(const t of[a.a,a.a+PI/2,b.a,b.a+PI/2]){const ux=sin(t),uz=-cos(t),r=q=>abs(sin(q.a)*ux-cos(q.a)*uz)*q.h+abs(cos(q.a)*ux+sin(q.a)*uz)*q.w;if(abs(dx*ux+dz*uz)>r(a)+r(b))return false}return true}
let time=0,n=0,ms=0,worst=0;const touch=new Map,log=[]
const put=(g,s,side=0,turn=0,v=0)=>{const o=point(g,s,[0,0]),a=way(g,s);Object.assign(player,{x:o[0]+cos(a)*side,z:o[1]+sin(a)*side,a:a+turn,vx:sin(a)*v,vz:-cos(a)*v})}
const pick=()=>{for(;;){const g=N.lanes[floor(dice()*N.lanes.length)];if(g.s1-g.s0>30&&g.x0>-560&&g.x1<560||dice()<.02)return g}}
const hits=[];let parks=[],spell=null
const start=()=>{const g=pick();if(what==='parks'){const s=g.s0+8+dice()*max(1,g.s1-g.s0-14);spell={g:g.i,s:+s.toFixed(1),side:(dice()-.5)*1.2,turn:dice()<.7?(dice()-.5)*.3:(dice()-.5)*3,t:time,wait:new Map,past:0,rank:g.rank};put(g,s,spell.side,spell.turn);parks.push(spell)}else put(g,g.s0+(g.s1-g.s0)*dice())}
if(seen){const l=N.lanes.filter(l=>l.leave&&(process.env.LANE?l.i===+process.env.LANE:l.rank>=2));const g=l[(+seed)%l.length];point(g,g.s1-14);put(g,g.s1-14,g.left<0?-3.4:3.4);console.log('player beside lane',g.i,'rank',g.rank)}else start()
T.fill(player,0)
for(let i=0;i<+min_*3600;i++){
 time+=dt
 if(what==='parks'&&time-spell.t>75){start()}
 if(what==='hits'){if(i%240===0){const near=T.cars.filter(c=>!c.off&&!c.loose&&!c.hand&&hypot(c.x-player.x,c.z-player.z)<130);const c=near[floor(dice()*near.length)];if(c){const a=dice()*6.283,v=dice()<.4?dice()*2:2+dice()*12;T.strike(c,sin(a)*v,-cos(a)*v,(dice()-.5)*v*.5,wall);if(c.loose){hits.push({c,b:c.born,t:time,v:+v.toFixed(1),end:null,x:c.x,z:c.z})}else hits.push({c,b:c.born,t:time,v:+v.toFixed(1),end:0,nudge:1})}}
  if(i%3600===3599)start()
  for(const h of hits)if(h.end===null){if(h.c.off||h.c.born!==h.b)h.end=-1;else if(h.c.g){h.end=time-h.t}else h.why=[h.c.loose?'slides':h.c.hand?.path?h.c.hand.stop?'waits':'drives':'thinks',h.c.hand?.tries.toFixed(1)]}}
 const t0=performance.now();T.step(dt,time,player);const m=performance.now()-t0;ms+=m;worst=max(worst,m);n++
 if(i%6===0){const L=T.cars.filter(c=>!c.off&&c.fade>.3).map(c=>[c,box(c)]);const P={x:player.x,z:player.z,a:player.a,w:player.w-.04,h:player.h-.04}
  for(let a=0;a<L.length;a++){if((what==='parks'||seen)&&hypot(L[a][1].x-P.x,L[a][1].z-P.z)<8&&over(L[a][1],P)){const k='P'+L[a][0].i,w=touch.get(k);if((!w||time-w>4)&&!(spell&&time-spell.t<6))log.push(`touches the player ${time.toFixed(0)} s  ${L[a][0].t.name} ${L[a][0].hand?'by hand':L[a][0].passing?'passing':'lane'} v ${L[a][0].v.toFixed(1)}`);touch.set(k,time)}
   for(let b=a+1;b<L.length;b++){if(hypot(L[a][1].x-L[b][1].x,L[a][1].z-L[b][1].z)>10||L[a][0].loose||L[b][0].loose)continue;if(over(L[a][1],L[b][1])){const k=L[a][0].i+'-'+L[b][0].i,w=touch.get(k),q=c=>c.hand?c.hand.path?'hand':'thinks':c.passing?'passing':(c.g?.lane?'lane':c.g?.turn)+c.g?.i;if(!w||time-w>4)log.push(`touch ${time.toFixed(0)} s at ${round(L[a][1].x)} ${round(L[a][1].z)}  ${q(L[a][0])} v${L[a][0].v.toFixed(1)} lat ${L[a][0].lat.toFixed(1)} / ${q(L[b][0])} v${L[b][0].v.toFixed(1)} lat ${L[b][0].lat.toFixed(1)}`);touch.set(k,time)}}}}
 if(what==='parks')for(const c of T.cars){if(c.off)continue;const d=hypot(c.x-player.x,c.z-player.z);if(d<14&&c.v<.3&&c.blockAt<14){const w=(spell.wait.get(c.i)||0)+dt;spell.wait.set(c.i,w);if(w>12)(spell.why||={})[c.i]=`${c.t.name} at ${c.x.toFixed(0)} ${c.z.toFixed(0)} held ${c.held.toFixed(0)} fails ${c.fails} idea ${c.idea?(c.idea.cross?'cross':'yes'):'no'} left ${(c.g?c.g.len-c.s:0).toFixed(0)} light ${c.g?.lane&&c.g.sig>=0?light(N,c.g.sig,time):'-'} must ${c.g?.must} link ${c.link?.turn} hand ${c.hand?.tries} gaps ${[-3,-2,-1,1,2,3].map(o=>gap(player.x+cos(way(c.g||N.lanes[spell.g],c.g?c.s:spell.s))*o,player.z+sin(way(c.g||N.lanes[spell.g],c.g?c.s:spell.s))*o).toFixed(1)).join(' ')}`}}
}
console.log(`${what} ${min_} min seed ${seed}: strikes ${T.hits} nudged ${T.nudged} back ${T.back} passed ${T.passed} lost ${T.lost} stuck ${T.stuck} came ${T.came} went ${T.went}; ${(ms/n).toFixed(3)} ms a step, worst ${worst.toFixed(1)}`)
if(what==='hits'){const d=hits.filter(h=>h.end>0).map(h=>h.end).sort((a,b)=>a-b),q=p=>d[floor((d.length-1)*p)]?.toFixed(1);console.log(`blows ${hits.length}, only shoved ${hits.filter(h=>h.nudge).length}, back in a lane ${d.length}: half within ${q(.5)} s, 90 % within ${q(.9)}, last ${q(1)}; gone ${hits.filter(h=>h.end===-1).length}; still out ${hits.filter(h=>h.end===null).length}`);for(const h of hits)if(h.end===null&&time-h.t>20||h.end>25)console.log('  slow',h.v,'m/s',h.end?.toFixed(0),h.why?.join(' '),round(h.c.x),round(h.c.z),'gap',gap(h.c.x,h.c.z).toFixed(1),'soil',soil(h.c.x,h.c.z))}
if(what==='parks')for(const s of parks){const w=[...s.wait.values()].sort((a,b)=>b-a);console.log(`  lane ${s.g} k${s.rank} s ${s.s} side ${s.side.toFixed(1)} turn ${s.turn.toFixed(2)}: ${w.length} waited, longest ${w.slice(0,4).map(v=>v.toFixed(0)).join(' ')||0} s${s.why?'\n      '+Object.values(s.why).join('\n      '):''}`)}
if(seen){const near=T.cars.filter(c=>!c.off&&c.v<.3&&hypot(c.x-player.x,c.z-player.z)<60);console.log('standing near the edge now',near.length,near.map(c=>JSON.stringify(T.why(c))).join('\n '))}
console.log(log.slice(0,14).join('\n'));if(log.length>14)console.log(log.length,'in all')
