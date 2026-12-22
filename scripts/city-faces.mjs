// Two faces in one plane fight for the same points of the picture and flicker while driving. Builds the town as the game does and finds walls and signs
// that lie on each other (closer than 4 mm) with different pictures. Used by city-check.mjs, part 8. The full tool with every kind of face: sources/city/tools/tools/coplanar.mjs
import fs from 'node:fs'
import path from 'node:path'
import {pathToFileURL} from 'node:url'
const S=6,sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
// keeps the part of a polygon where f is not negative (f is linear along its edges)
const cut=(P,f)=>{const out=[];for(let i=0;i<P.length;i++){const p=P[i],q=P[(i+1)%P.length],u=f(p),v=f(q);if(u>=0)out.push(p);if(u>=0!==v>=0){const t=u/(u-v);out.push([p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t])}}return out}
export async function faces(DIST,Z,{kinds=['walls','signs'],near=.004,least=.5}={}){
 const {zoneIndex,buildChunk}=await import(pathToFileURL(path.resolve(DIST,'zone/tokyo-build.js')).href),T=[],grid=new Map(),pairs=new Set(),spots=new Map()
 for(const [,cell] of zoneIndex(Z,{size:250}).cells){const g=buildChunk(Z,cell,{detail:true,step:9,want:{walls:true,ground:true,extra:true,signs:true}});let r;do r=g.next();while(!r.done)
  for(const kind of kinds){const m=r.value[kind];if(!m?.position)continue;const p=m.position,at=i=>[p[i*3],p[i*3+1],p[i*3+2]]
   for(let i=0;i<m.index.length;i+=3){const A=at(m.index[i]),B=at(m.index[i+1]),C=at(m.index[i+2]),n=cross(sub(B,A),sub(C,A)),l=Math.hypot(...n);if(l<1e-6)continue
    const v=n.map(q=>q/l),t={A,B,C,n:v,d:dot(v,A),kind,tone:m.tone?[...m.tone.slice(m.index[i]*4,m.index[i]*4+4)]:[0,0,0,0]},id=T.push(t)-1
    // every cell the triangle's plane crosses, together with the way it looks
    const lo=[0,1,2].map(q=>Math.floor((Math.min(A[q],B[q],C[q])-.01)/S)),hi=[0,1,2].map(q=>Math.floor((Math.max(A[q],B[q],C[q])+.01)/S)),way=v.map(q=>Math.round(q*24)).join()
    for(let x=lo[0];x<=hi[0];x++)for(let y=lo[1];y<=hi[1];y++)for(let z=lo[2];z<=hi[2];z++){if(Math.abs(dot(v,[(x+.5)*S,(y+.5)*S,(z+.5)*S])-t.d)>S*.9)continue;const k=x+','+y+','+z+'|'+way,l=grid.get(k);if(l)l.push(id);else grid.set(k,[id])}}}}
 for(const l of grid.values())for(let i=0;i<l.length;i++)for(let j=i+1;j<l.length;j++){const a=T[l[i]],b=T[l[j]],off=p=>dot(p,b.n)-b.d,q=[off(a.A),off(a.B),off(a.C)]
  if(Math.min(...q)>near||Math.max(...q)<-near||dot(a.n,b.n)<.99995||a.kind===b.kind&&a.tone.every((v,k)=>Math.abs(v-b.tone[k])<3))continue
  const key=l[i]*1e7+l[j];if(pairs.has(key))continue;pairs.add(key)
  // both flat in the plane of the first: what they share, and of that only where they are closer than the limit
  const u=Math.abs(a.n[1])>.9?[1,0,0]:[a.n[2],0,-a.n[0]],ul=Math.hypot(...u),U=u.map(v=>v/ul),V=cross(a.n,U),flat=p=>[dot(p,U),dot(p,V)],back=([x,y])=>[0,1,2].map(k=>U[k]*x+V[k]*y+a.n[k]*a.d)
  const pb=[b.A,b.B,b.C].map(flat),side=(p,q,r)=>(q[0]-p[0])*(r[1]-p[1])-(q[1]-p[1])*(r[0]-p[0]),w=Math.sign(side(...pb));let P=[a.A,a.B,a.C].map(flat)
  for(let e=0;e<3&&P.length;e++)P=cut(P,r=>side(pb[e],pb[(e+1)%3],r)*w);for(const s of[1,-1])if(P.length)P=cut(P,r=>near-s*off(back(r)));if(P.length<3)continue
  let area=0;for(let e=0;e<P.length;e++){const p=P[e],q=P[(e+1)%P.length];area+=(p[0]*q[1]-p[1]*q[0])/2}
  const at=back(P[0].map((_,k)=>P.reduce((s,p)=>s+p[k],0)/P.length)),spot=[a.kind,b.kind].sort().join('+')+' '+Math.round(at[0]/3)+','+Math.round(at[2]/3),h=spots.get(spot)||{kinds:a.kind+'+'+b.kind,at,area:0};h.area+=Math.abs(area);spots.set(spot,h)}
 return {triangles:T.length,spots:[...spots.values()].filter(h=>h.area>least).sort((a,b)=>b.area-a.area)}}
