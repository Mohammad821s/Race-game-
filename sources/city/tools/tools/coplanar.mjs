// Faces of the built town that lie in one plane and cover each other: they flicker. No browser.   node tools/coplanar.mjs [low] [tolerance m=.004] [smallest m2=.02]     env DIST
import fs from 'node:fs'
const DIST=(process.env.DIST||'D:/Projects/Race-game-/dist/').replace(/([^/])$/,'$1/'),low=process.argv.includes('low'),num=process.argv.slice(2).filter(a=>/^[\d.]+$/.test(a)).map(Number),TOL=num[0]??.004,MIN=num[1]??.02
const {zoneIndex,buildChunk}=await import('file:///'+DIST+'zone/tokyo-build.js'),Z=JSON.parse(fs.readFileSync(DIST+'zone/zone.json','utf8')),cells=zoneIndex(Z,{size:250}).cells
const T=[],names=[]
for(const [key,cell]of cells){const g=buildChunk(Z,cell,{detail:!low,step:low?14:9,want:{walls:true,ground:true,extra:true,signs:true}});let r;do r=g.next();while(!r.done);const o=r.value
 for(const k in o){const m=o[k];if(!m?.position)continue;const id=names.push(key+' '+k)-1,p=m.position,ix=m.index,to=m.tone,uv=m.uv
  for(let i=0;i<ix.length;i+=3){const a=ix[i]*3,b=ix[i+1]*3,c=ix[i+2]*3,A=[p[a],p[a+1],p[a+2]],B=[p[b],p[b+1],p[b+2]],C=[p[c],p[c+1],p[c+2]],u=[B[0]-A[0],B[1]-A[1],B[2]-A[2]],v=[C[0]-A[0],C[1]-A[1],C[2]-A[2]],n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],l=Math.hypot(...n);if(l<1e-6)continue
   n[0]/=l;n[1]/=l;n[2]/=l;T.push({A,B,C,n,d:n[0]*A[0]+n[1]*A[1]+n[2]*A[2],id,tone:to?[...to.slice(ix[i]*4,ix[i]*4+4)]:null,uv:uv?[uv[ix[i]*2],uv[ix[i]*2+1]]:null,area:l/2})}}}
console.log('triangles',T.length,'groups',names.length)
// what is looked at together: same direction, same distance from the origin, same place
const G=new Map(),S=6,put=(k,i)=>{const g=G.get(k);if(g)g.push(i);else G.set(k,[i])}
T.forEach((t,i)=>{const lo=[0,1,2].map(q=>Math.floor((Math.min(t.A[q],t.B[q],t.C[q])-.01)/S)),hi=[0,1,2].map(q=>Math.floor((Math.max(t.A[q],t.B[q],t.C[q])+.01)/S)),q=t.n.map(v=>Math.round(v*(+process.env.BIN||24))).join()
 if((hi[0]-lo[0]+1)*(hi[1]-lo[1]+1)*(hi[2]-lo[2]+1)>4000)return;for(let x=lo[0];x<=hi[0];x++)for(let y=lo[1];y<=hi[1];y++)for(let z=lo[2];z<=hi[2];z++){ // only the cells the plane really crosses
  const m=[(x+.5)*S,(y+.5)*S,(z+.5)*S];if(Math.abs(t.n[0]*m[0]+t.n[1]*m[1]+t.n[2]*m[2]-t.d)>S*.9)continue;put(x+','+y+','+z+'|'+q,i)}})
const clip=(P,a,b,inside)=>{const out=[],s=q=>((b[0]-a[0])*(q[1]-a[1])-(b[1]-a[1])*(q[0]-a[0]))*inside;for(let i=0;i<P.length;i++){const p=P[i],q=P[(i+1)%P.length],u=s(p),v=s(q);if(u>=0)out.push(p);if(u>=0!==v>=0){const t=u/(u-v);out.push([p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t])}}return out}
const seen=new Set(),hits=new Map()
for(const g of G.values())for(let i=0;i<g.length;i++)for(let j=i+1;j<g.length;j++){const a=T[g[i]],b=T[g[j]],off=p=>p[0]*b.n[0]+p[1]*b.n[1]+p[2]*b.n[2]-b.d,q0=off(a.A),q1=off(a.B),q2=off(a.C);if(Math.min(q0,q1,q2)>TOL||Math.max(q0,q1,q2)<-TOL||a.n[0]*b.n[0]+a.n[1]*b.n[1]+a.n[2]*b.n[2]<+(process.env.DOT||.99995))continue
 // no corner of one farther from the other's plane than the tolerance, where they meet
 const k=g[i]*1e7+g[j];if(seen.has(k))continue;seen.add(k)
 const u=Math.abs(a.n[1])>.9?[1,0,0]:[a.n[2],0,-a.n[0]],ul=Math.hypot(...u);u[0]/=ul;u[2]/=ul;const v=[a.n[1]*u[2]-a.n[2]*u[1],a.n[2]*u[0]-a.n[0]*u[2],a.n[0]*u[1]-a.n[1]*u[0]],f=p=>[p[0]*u[0]+p[1]*u[1]+p[2]*u[2],p[0]*v[0]+p[1]*v[1]+p[2]*v[2]]
 const pa=[a.A,a.B,a.C].map(f),pb=[b.A,b.B,b.C].map(f),w=(pb[1][0]-pb[0][0])*(pb[2][1]-pb[0][1])-(pb[1][1]-pb[0][1])*(pb[2][0]-pb[0][0])>0?1:-1;let P=pa;for(let e=0;e<3&&P.length;e++)P=clip(P,pb[e],pb[(e+1)%3],w);if(P.length<3)continue
 // of that only the strip where they are closer than the tolerance (measured there: two walls a hair apart in angle are metres apart at the origin)
 const at3=q=>[u[0]*q[0]+v[0]*q[1]+a.n[0]*a.d,u[1]*q[0]+v[1]*q[1]+a.n[1]*a.d,u[2]*q[0]+v[2]*q[1]+a.n[2]*a.d];for(const s of [1,-1]){const O=[];for(let e=0;e<P.length;e++){const p=P[e],q=P[(e+1)%P.length],x=TOL-s*off(at3(p)),y=TOL-s*off(at3(q));if(x>=0)O.push(p);if(x>=0!==y>=0){const t=x/(x-y);O.push([p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t])}}P=O}if(P.length<3)continue
 let ar=0,cx=0,cy=0;for(let q=0;q<P.length;q++){const s=P[q],t=P[(q+1)%P.length];ar+=s[0]*t[1]-s[1]*t[0];cx+=s[0];cy+=s[1]}ar=Math.abs(ar)/2;if(ar<1e-4)continue;cx/=P.length;cy/=P.length
 const at=at3([cx,cy]),gap=Math.abs(off(at))
 const la=(names[a.id].split(' ')[1]+':'+(a.tone?.[3]??'')),lb=(names[b.id].split(' ')[1]+':'+(b.tone?.[3]??'')),same=la===lb&&a.tone?.every((q,z)=>Math.abs(q-b.tone[z])<3)
 const key=[...[la,lb].sort(),Math.round(at[0]/3),Math.round(at[2]/3),Math.round(a.n[0]*4),Math.round(a.n[2]*4)].join('|'),h=hits.get(key)||{ar:0,at,la,lb,n:a.n,y0:1e9,y1:-1e9,same,gap:0,ta:a.tone,tb:b.tone,a:[a.A,a.B,a.C],b:[b.A,b.B,b.C],ua:a.uv,ub:b.uv};h.ar+=ar;h.gap=Math.max(h.gap,gap);h.y0=Math.min(h.y0,at[1]);h.y1=Math.max(h.y1,at[1]);hits.set(key,h)}
const L=[...hits.values()].filter(h=>h.ar>MIN).sort((a,b)=>b.ar-a.ar),by={};for(const h of L){const k=[h.la,h.lb].sort().join(' + ')+(h.same?' (same colour)':'');(by[k]??={n:0,ar:0,first:[]}).n++;by[k].ar+=h.ar;if(by[k].first.length<4)by[k].first.push(h.at.map(v=>v.toFixed(1)).join(',')+' n '+h.n.map(v=>v.toFixed(1)).join(',')+' '+h.ar.toFixed(2)+'m2 gap '+(h.gap*1000).toFixed(1))}
console.log('places',L.length,'area',L.reduce((s,h)=>s+h.ar,0).toFixed(1));for(const [k,v]of Object.entries(by).sort((a,b)=>b[1].ar-a[1].ar).slice(0,40))console.log(k,'x'+v.n,v.ar.toFixed(1)+'m2 |',v.first.join(' | '))
if(process.env.OUT)fs.writeFileSync(process.env.OUT,JSON.stringify(L))
