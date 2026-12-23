// The route to a pin on the city map: always on the roads, never against a one-way street without need, and it leads a car there.  node scripts/route-check.mjs [more runs]
import fs from 'node:fs'
import {plan,near,guide,roads} from '../dist/zone/route.js'
const Z=JSON.parse(fs.readFileSync(new URL('../dist/zone/zone.json',import.meta.url),'utf8')),{E}=roads(Z),runs=+process.argv[2]||600,[X0,Z0,X1,Z1]=Z.box
let seed=20261222;const dice=()=>(seed=seed*16807%2147483647)/2147483647
const bad=[],fail=(...a)=>bad.push(a.join(' '));let most=0,ms=0,against=0,long=0,noway=0,shown=0
// The pieces of the roads in squares of 20 m: how far a point is from the nearest road line, and which lines run right there.
const cells=new Map,key=(i,j)=>i*4096+j
E.forEach((q,i)=>{for(let k=1;k<q.p.length;k++){const [a,b]=[q.p[k-1],q.p[k]],l=Math.hypot(b[0]-a[0],b[1]-a[1]),in_=new Set;for(let s=0;s<=l+4;s+=4){const f=Math.min(1,s/(l||1)),x=Math.floor((a[0]+(b[0]-a[0])*f)/20)+2000,z=Math.floor((a[1]+(b[1]-a[1])*f)/20)+2000;for(let u=-1;u<2;u++)for(let v=-1;v<2;v++)in_.add(key(x+u,z+v))}for(const c of in_){if(!cells.has(c))cells.set(c,[]);cells.get(c).push([a[0],a[1],b[0],b[1],i,Math.atan2(b[0]-a[0],a[1]-b[1])])}}})
const lines=(x,z)=>(cells.get(key(Math.floor(x/20)+2000,Math.floor(z/20)+2000))||[]).map(([a,b,c,d,i,h])=>{const ux=c-a,uz=d-b,t=Math.max(0,Math.min(1,((x-a)*ux+(z-b)*uz)/(ux*ux+uz*uz||1e-6)));return {d:Math.hypot(x-a-ux*t,z-b-uz*t),i,a:h}})
const onRoad=(x,z)=>Math.min(99,...lines(x,z).map(q=>q.d))
// Can one get from here to there without going against an arrow? (from the streets near the start to the streets near the pin)
const out=Z.graph.n.map(()=>[]);E.forEach(q=>{out[q.a].push(q.b);if(!q.ow)out[q.b].push(q.a)})
const lawful=(from,to)=>{const S=near(Z,from.x,from.z,7),T=near(Z,to.x,to.z,14),seen=new Set,st=[];for(const s of S){for(const t of T)if(t.i===s.i&&(!E[s.i].ow||t.s>=s.s))return true;st.push(E[s.i].b);if(!E[s.i].ow)st.push(E[s.i].a)}while(st.length){const n=st.pop();if(seen.has(n))continue;seen.add(n);st.push(...out[n])}return T.some(t=>seen.has(E[t.i].a)||!E[t.i].ow&&seen.has(E[t.i].b))}
// The shortest lawful way there is, corners for free: what plan() gives may be only a little longer.
const shortest=(from,to)=>{const S=near(Z,from.x,from.z,7),G=near(Z,to.x,to.z,14),D=new Float64Array(Z.graph.n.length).fill(1e9),open=[];let best=1e9
 for(const s of S){for(const g of G)if(g.i===s.i&&(!E[s.i].ow||g.s>=s.s))best=Math.min(best,Math.abs(g.s-s.s));const q=E[s.i];open.push([q.len-s.s,q.b]);if(!q.ow)open.push([s.s,q.a])}
 while(open.length){let m=0;for(let k=1;k<open.length;k++)if(open[k][0]<open[m][0])m=k;const [c,n]=open.splice(m,1)[0];if(c>=D[n])continue;D[n]=c;E.forEach(q=>{if(q.a===n)open.push([c+q.len,q.b]);else if(q.b===n&&!q.ow)open.push([c+q.len,q.a])})}
 for(const g of G){const q=E[g.i];best=Math.min(best,D[q.a]+g.s,q.ow?1e9:D[q.b]+q.len-g.s)}return best}
let more=0,worst=0,looked=0
for(let r=0;r<runs;r++){
 const a=dice()*6.283,from={x:X0+dice()*(X1-X0),z:Z0+dice()*(Z1-Z0),a},to={x:X0+dice()*(X1-X0),z:Z0+dice()*(Z1-Z0)},t0=performance.now(),w=plan(Z,from,to),t=performance.now()-t0
 ms+=t;most=Math.max(most,t);if(!w){noway++;fail('no way',JSON.stringify([from,to]));continue}
 long+=w.len
 if(r%5===0){const k=shortest(from,to);if(k<1e8){looked++;const d=w.len-k;more+=Math.max(0,d);worst=Math.max(worst,d);if(d>150)fail('a detour of',d.toFixed(0),'m',JSON.stringify([from.x,from.z,to.x,to.z].map(Math.round)))}}
 // every few metres of it lie on a road line
 for(let s=0,k=1;s<w.len;s+=4){while(w.S[k]<s)k++;const f=(s-w.S[k-1])/(w.S[k]-w.S[k-1]),x=w.p[k-1][0]+(w.p[k][0]-w.p[k-1][0])*f,z=w.p[k-1][1]+(w.p[k][1]-w.p[k-1][1])*f,d=onRoad(x,z);if(d>.3){fail('off the road by',d.toFixed(2),'at',x.toFixed(1),z.toFixed(1));break}}
 // it ends at the road nearest to the pin, or on one hardly further away
 const [p]=near(Z,to.x,to.z);if(w.off>p.d+14.1)fail('ends',w.off.toFixed(1),'m off, the nearest road is at',p.d.toFixed(1))
 // metres against a one-way street, away from the first and the last piece
 let wrong=0;for(let k=1;k<w.p.length;k++){const l=w.S[k]-w.S[k-1];if(l<1)continue;const mx=(w.p[k][0]+w.p[k-1][0])/2,mz=(w.p[k][1]+w.p[k-1][1])/2,h=Math.atan2(w.p[k][0]-w.p[k-1][0],w.p[k-1][1]-w.p[k][1]),here=lines(mx,mz).filter(q=>q.d<.3);if(here.length&&here.every(q=>E[q.i].ow&&Math.cos(h-q.a)<-.5))wrong+=l}
 if(wrong>1){against++;if(wrong>30&&lawful(from,to))fail('against a one-way street for',wrong.toFixed(0),'m although there is a lawful way',JSON.stringify([from.x,from.z,to.x,to.z].map(Math.round)))}
 // turns come in order and lie on the line
 if(w.turns.some((q,i)=>q.s<0||q.s>w.len||i&&q.s<=w.turns[i-1].s))fail('turns out of order')
}
// A car that keeps to the line arrives; one that leaves it gets a new line.
const gap=(a,b,q)=>{const ux=b[0]-a[0],uz=b[1]-a[1],t=Math.max(0,Math.min(1,((q.x-a[0])*ux+(q.z-a[1])*uz)/(ux*ux+uz*uz||1e-6)));return Math.hypot(q.x-a[0]-ux*t,q.z-a[1]-uz*t)}
for(let r=0;r<Math.min(80,runs);r++){
 const G=guide(Z),car={x:X0+dice()*(X1-X0),z:Z0+dice()*(Z1-Z0),a:dice()*6.283,v:14},to={x:X0+dice()*(X1-X0),z:Z0+dice()*(Z1-Z0)};let w=G.set(to.x,to.z,car),now=1e6,there=false,news=0
 if(!w)continue
 const strayAt=r%2?w.len*.4:1e9;let strayed=false,hold=0
 for(let i=0;i<60*400;i++){
  now+=1000/60;const q=G.follow(car,now);if(q==='there'){there=true;break}
  if(!q){fail('the guide lost its way');break}
  if(G.way!==w){news++;w=G.way;hold=0}
  if(hold-->0)continue   // it stands in the other street until the guide has seen it
  if(!strayed&&w.len*.4<G.s&&G.s>strayAt*.5){const n=near(Z,car.x+(dice()-.5)*260,car.z+(dice()-.5)*260)[0];if(w.p.some((q,k)=>k&&gap(w.p[k-1],q,n)<30))continue;strayed=true;hold=108;car.x=n.x;car.z=n.z;continue}   // onto another street, well away from the line
  let s=G.s+car.v/60+.4,k=1;while(k<w.p.length-1&&w.S[k]<s)k++;const f=Math.min(1,(s-w.S[k-1])/(w.S[k]-w.S[k-1]||1)),x=w.p[k-1][0]+(w.p[k][0]-w.p[k-1][0])*f,z=w.p[k-1][1]+(w.p[k][1]-w.p[k-1][1])*f;if(Math.hypot(x-car.x,z-car.z)>.01)car.a=Math.atan2(x-car.x,car.z-z);car.x=x;car.z=z
 }
 if(!there)fail('did not arrive',JSON.stringify(to));if(strayed&&!news)fail('strayed and got no new line');shown+=news;G.clear()
}
console.log(`route check: ${runs} ways, mean ${(long/runs).toFixed(0)} m, ${(ms/runs).toFixed(2)} ms each (most ${most.toFixed(1)}), ${against} with a piece against a one-way street, ${noway} without a way, ${shown} new lines for cars that left theirs, ${(more/looked).toFixed(1)} m longer than the shortest on the whole (most ${worst.toFixed(0)})`)
if(bad.length){console.log([...new Set(bad)].slice(0,12).join('\n'));console.log(bad.length,'faults');process.exit(1)}
