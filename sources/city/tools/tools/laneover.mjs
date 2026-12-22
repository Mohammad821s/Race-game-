// After py/laned.py: ways through a junction that cross the beginning of a lane that is not their own.   node laneover.mjs [lanes.json]
// lanes.json gets  over: [way, lane, from, to on the way, from, to on the lane, ...]  (dm)
import fs from 'node:fs'
import {network,point} from 'file:///D:/Projects/_shibuya/wt/dist/zone/traffic.js'
const f=process.argv[2]||'D:/Projects/_shibuya/wt/dist/zone/lanes.json',J=JSON.parse(fs.readFileSync(f,'utf8'));delete J.over
const N=network(J),over=[],P=[0,0],Q=[0,0],WIDE=1.95,{min,max,hypot,round}=Math
for(const k of N.links)for(const l of N.lanes){if(l===k.a||l===k.b||l.x0>k.x1+3||l.x1<k.x0-3||l.z0>k.z1+3||l.z1<k.z0-3)continue
 let k0=1e9,k1=-1,s0=1e9,s1=-1
 for(let s=0;s<=l.len;s+=.5){point(l,s,P);if(P[0]<k.x0-3||P[0]>k.x1+3||P[1]<k.z0-3||P[1]>k.z1+3)continue;for(let q=0;q<=k.len;q+=.5){point(k,q,Q);if(hypot(P[0]-Q[0],P[1]-Q[1])<WIDE){k0=min(k0,q);k1=max(k1,q);s0=min(s0,s);s1=max(s1,s)}}}
 if(s1>=0)over.push(k.i-N.lanes.length,l.i,round(k0*10),round(k1*10),round(s0*10),round(s1*10))}
J.over=over;fs.writeFileSync(f,JSON.stringify(J));console.log(over.length/6,'places,',(fs.statSync(f).size/1024).toFixed(0),'KB')
