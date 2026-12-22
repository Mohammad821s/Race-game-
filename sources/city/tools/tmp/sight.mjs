// lane points that see a place of a kind at a distance: node tmp/sight.mjs <kind> <min m> <max m> <how many> [group size]
import fs from 'node:fs'
const Z=JSON.parse(fs.readFileSync('next/dist/zone/zone.json','utf8')),P=JSON.parse(fs.readFileSync('next/dist/zone/kit.json','utf8')),[,,kind,lo,hi,n,grp='1']=process.argv
const E=[];for(const b of Z.buildings){if(b.gone||b.mn>300)continue;for(const r of b.rings)for(let i=0;i<r.c.length;i++){const a=r.c[i],c=r.c[(i+1)%r.c.length];E.push([a[0]/100,a[1]/100,c[0]/100,c[1]/100])}}
const cross=(p,q,e)=>{const s=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]),a=[e[0],e[1]],b=[e[2],e[3]];return s(p,q,a)*s(p,q,b)<0&&s(a,b,p)*s(a,b,q)<0}
const V=Z.graph.e.flatMap(e=>{const p=e[4],o=[];for(let i=1;i<p.length;i++){const l=Math.hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1]);for(let s=0;s<l;s+=9)o.push([p[i-1][0]+(p[i][0]-p[i-1][0])*s/l,p[i-1][1]+(p[i][1]-p[i-1][1])*s/l])}return o})
const Q=P[kind].map(b=>[b[0]/100,b[1]/100,b[3]/100]).filter(b=>P[kind].filter(c=>Math.hypot(c[0]/100-b[0],c[1]/100-b[1])<3).length>=+grp),out=[]
for(let i=0;i<Q.length&&out.length<+n;i+=Math.max(1,Q.length/40|0)){const b=Q[i];for(const v of V){const d=Math.hypot(v[0]-b[0],v[1]-b[1]);if(d<+lo||d>+hi)continue;const u=[(b[0]-v[0])/d,(b[1]-v[1])/d],t=[b[0]-u[0]*1.2,b[1]-u[1]*1.2];const near=E.filter(e=>Math.min(Math.hypot(e[0]-v[0],e[1]-v[1]),Math.hypot(e[2]-v[0],e[3]-v[1]))<90);const side=Math.abs(Math.cos(b[2])*u[0]+Math.sin(b[2])*u[1]);if(kind==='bike'&&side<.75)continue;if(near.some(e=>cross(v,t,e)))continue;out.push([[+v[0].toFixed(1),2.4,+v[1].toFixed(1)],[+b[0].toFixed(1),.6,+b[1].toFixed(1)]]);break}}
console.log(JSON.stringify(out))
