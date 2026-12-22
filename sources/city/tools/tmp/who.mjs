// which houses have an edge through this place?   node tmp/who.mjs x,z [x,z ...]
import fs from 'node:fs'
const Z=JSON.parse(fs.readFileSync('next/dist/zone/zone.json','utf8'));console.log('building record',JSON.stringify(Z.buildings[0]).slice(0,400))
for(const a of process.argv.slice(2)){const [x,z]=a.split(',').map(Number);console.log('---',a)
 Z.buildings.forEach((b,n)=>{for(const ring of b.rings){const P=ring.c;let best=1e9,e=0;for(let i=0;i<P.length;i++){const p=P[i].map(v=>v/100),q=P[(i+1)%P.length].map(v=>v/100),l=Math.hypot(q[0]-p[0],q[1]-p[1])||1,t=Math.max(0,Math.min(1,((x-p[0])*(q[0]-p[0])+(z-p[1])*(q[1]-p[1]))/l/l)),d=Math.hypot(p[0]+(q[0]-p[0])*t-x,p[1]+(q[1]-p[1])*t-z);if(d<best){best=d;e=i}}
  if(best<.6)console.log(n,JSON.stringify({...b,rings:undefined,cap:undefined}).slice(0,260),'edge',e,'of',P.length,best.toFixed(3),JSON.stringify(P[e]),JSON.stringify(P[(e+1)%P.length]),'kind/base',JSON.stringify(ring.e[e]))}})}
