// The things that stand in the town, all in one: node kit.mjs [id,id..]   (with ids: only a test sheet of those)
// Every model is brought to its real size with its front to the north (-z), cut to two levels, and painted into one shared picture.
// Out: dist/zone/kit.bin (points of all things), kit.<n>.ktx2 (the picture), kit_s.<n>.ktx2 (half size), pack/kit.json (sizes, report)
import fs from 'node:fs'
import path from 'node:path'
import {createRequire} from 'node:module'
import {pathToFileURL} from 'node:url'
import {model,weld,cut,compact,count,tri,fill,Pic,enc,lin,sharp} from './kitlib.mjs'
import {KIT} from './kitlist.mjs'
import {MeshoptEncoder,MeshoptSimplifier} from 'file:///D:/Projects/_lod-tools/node_modules/meshoptimizer/index.js'
const watlas=await import('file:///D:/Projects/_shibuya/npm/node_modules/watlas/dist/watlas.js');await watlas.Initialize();await MeshoptEncoder.ready
const only=process.argv[2]?.split(','),Z=process.env.OUT||'D:/Projects/Race-game-/dist/zone/',SIZE=+process.env.SIZE||2048,list=only?KIT.filter(k=>only.includes(k.id)):KIT,t0=Date.now(),say=(...a)=>console.log(((Date.now()-t0)/1000).toFixed(1).padStart(6),...a)
const SZ={pos:3,nor:3,uv:2,col:3,m:1},srgb=c=>c.map(v=>enc(Math.max(0,Math.min(1,v))))
// ---- 1. each thing: parts chosen, turned, sized
async function build(k){
 const mats=[],all=[]
 for(const q of[k,...k.add||[]]){const M=await model(q.src);let parts=M.parts.map((p,i)=>({...p,i}));if(q.keep)parts=parts.filter(p=>Array.isArray(q.keep)?q.keep.includes(p.i):q.keep.test(p.name)||q.keep.test(p.mat.name));if(q.drop)parts=parts.filter(p=>!(Array.isArray(q.drop)?q.drop.includes(p.i):q.drop.test(p.name)||q.drop.test(p.mat.name)))
  if(!parts.length)throw Error(k.id+': no parts')
  if(q.shell)parts=parts.map(p=>({...p,...pieces(p,q.shell)}))
  const lo=[1e9,1e9,1e9],hi=[-1e9,-1e9,-1e9];for(const p of parts)for(let i=0;i<p.pos.length;i++){const c=i%3;if(p.pos[i]<lo[c])lo[c]=p.pos[i];if(p.pos[i]>hi[c])hi[c]=p.pos[i]}
  const d=hi.map((v,c)=>v-lo[c]),s=q.h?q.h/d[1]:q.w?q.w/Math.max(d[0],d[2]):q.s||1,a=(q.turn||0)*Math.PI/180,c=Math.cos(a),n=Math.sin(a),o=q.keepAt?[0,0,0]:q.foot?foot(parts,lo,d):[(lo[0]+hi[0])/2,q.hang?hi[1]:lo[1],(lo[2]+hi[2])/2],at=q.at||[0,0,0],K=q.k||[1,1,1]
  for(const p of parts){const pos=new Float32Array(p.pos.length),nor=new Float32Array(p.nor.length),mat=q.look?look(p.mat,q.look):p.mat;for(let i=0;i<pos.length;i+=3){const x=(p.pos[i]-o[0])*s*K[0],y=(p.pos[i+1]-o[1])*s*K[1],z=(p.pos[i+2]-o[2])*s*K[2];pos[i]=c*x+n*z+at[0];pos[i+1]=y+at[1];pos[i+2]=-n*x+c*z+at[2];const X=p.nor[i],Y=p.nor[i+1],Z=p.nor[i+2];nor[i]=c*X+n*Z;nor[i+1]=Y;nor[i+2]=-n*X+c*Z}
   all.push({...p,pos,nor,mat,cutOut:q.leaves?.test(p.mat.name)||p.mat.mode==='MASK'&&!q.solid?.test(p.mat.name),paint:!!q.paint?.test(p.mat.name),lamp:!!q.lamp?.test(p.mat.name)})}}
 // what a material is for: 0 plain, 1 painted in the colour of the single thing, 2 cut out, 3 a lamp of one colour
 for(const p of all){p.mat={...p.mat,kind:p.cutOut?2:p.paint?1:p.lamp?3:0};const same=mats.find(m=>m.name===p.mat.name&&m.pic===p.mat.pic&&m.kind===p.mat.kind&&m.f.join()===p.mat.f.join());if(same)p.mat=same;else mats.push(p.mat)}
 let W=weld(all,mats);const from=count(W)
 // the picture points in metres, so that the cut knows what a shift of the picture costs
 const A=new Float32Array(mats.length),B=new Float32Array(mats.length);for(let i=0;i<W.ix.length;i+=3){const [a,b,c]=[W.ix[i],W.ix[i+1],W.ix[i+2]],P=W.pos,U=W.uv,u=[0,1,2].map(j=>P[b*3+j]-P[a*3+j]),v=[0,1,2].map(j=>P[c*3+j]-P[a*3+j]);A[W.m[a]]+=Math.hypot(u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]);B[W.m[a]]+=Math.abs((U[b*2]-U[a*2])*(U[c*2+1]-U[a*2+1])-(U[c*2]-U[a*2])*(U[b*2+1]-U[a*2+1]))}
 const um=new Float32Array(W.uv.length);for(let i=0;i<W.m.length;i++){const r=B[W.m[i]]>1e-9?Math.sqrt(A[W.m[i]]/B[W.m[i]]):0;um[i*2]=W.uv[i*2]*r;um[i*2+1]=W.uv[i*2+1]*r}
 const ext=MeshoptSimplifier.getScale(W.pos,3)||1;W.um=um
 // leaves are never cut into, the rest is
 const leaf=W.ix.filter((_,i)=>mats[W.m[W.ix[i-i%3]]].kind===2),hard=W.ix.filter((_,i)=>mats[W.m[W.ix[i-i%3]]].kind!==2),S={...SZ,um:2}
 const near=cut({...W,ix:hard},S,Math.max(8,k.near-leaf.length/3),[[W.nor,3,k.sharp??.12],[W.um,2,(k.uvw??.6)/ext],[W.col,3,.3]],{loose:k.loose,max:k.max??.12,whole:k.whole})
 // a part of the picture is seen through (spokes): once the shape is cut, the faces painted from there are cut out, the rest of the material stays solid
 if(k.holes){let n=0;const own=new Map();for(let i=0;i<near.m.length;i++)if(k.holes(near.uv[i*2],near.uv[i*2+1])){const m=near.m[i];if(!own.has(m))own.set(m,mats.push({...mats[m],name:mats[m].name+' holes',kind:2})-1);near.m[i]=own.get(m);n++}say(k.id,'seen through',n,'points')}
 const M=leaf.length?join(near,compact({...W,ix:leaf},S)):near
 return {k,mats,M,from,ext}}
const foot=(parts,lo,d)=>{const l=[1e9,1e9],h=[-1e9,-1e9];for(const p of parts)for(let i=0;i<p.pos.length;i+=3)if(p.pos[i+1]<lo[1]+d[1]*.05){l[0]=Math.min(l[0],p.pos[i]);h[0]=Math.max(h[0],p.pos[i]);l[1]=Math.min(l[1],p.pos[i+2]);h[1]=Math.max(h[1],p.pos[i+2])}return [(l[0]+h[0])/2,lo[1],(l[1]+h[1])/2]}
const join=(a,b)=>{const o={ix:new Uint32Array(a.ix.length+b.ix.length)},n=a.pos.length/3;for(const q of['pos','nor','uv','col','m','um']){o[q]=new a[q].constructor(a[q].length+b[q].length);o[q].set(a[q]);o[q].set(b[q],a[q].length)}o.ix.set(a.ix);o.ix.set(b.ix.map(i=>i+n),a.ix.length);return o}
// loose pieces of a mesh that lie inside a box (model units, before turning): f(centre,size)
function pieces(p,f){const n=p.pos.length/3,par=new Uint32Array(n).map((_,i)=>i),find=i=>{while(par[i]!==i)i=par[i]=par[par[i]];return i},at=new Map();for(let i=0;i<n;i++){const key=p.pos.subarray(i*3,i*3+3).join();if(at.has(key))par[find(i)]=find(at.get(key));else at.set(key,i)}for(let i=0;i<p.ix.length;i+=3){par[find(p.ix[i])]=find(p.ix[i+1]);par[find(p.ix[i+1])]=find(p.ix[i+2])}
 const box=new Map();for(let i=0;i<n;i++){const r=find(i),b=box.get(r)||box.set(r,[1e9,1e9,1e9,-1e9,-1e9,-1e9]).get(r);for(let c=0;c<3;c++){b[c]=Math.min(b[c],p.pos[i*3+c]);b[c+3]=Math.max(b[c+3],p.pos[i*3+c])}}
 const ok=new Set([...box].filter(([,b])=>f([(b[0]+b[3])/2,(b[1]+b[4])/2,(b[2]+b[5])/2],[b[3]-b[0],b[4]-b[1],b[5]-b[2]])).map(([r])=>r)),ix=[];for(let i=0;i<p.ix.length;i+=3)if(ok.has(find(p.ix[i])))ix.push(p.ix[i],p.ix[i+1],p.ix[i+2])
 const M=compact({pos:p.pos,nor:p.nor,uv:p.uv,col:p.col,ix:Uint32Array.from(ix)},{pos:3,nor:3,uv:2,col:3});return M}
// a material seen through a function of its colour: f([r,g,b] 0-1 as painted, u, v) -> [r,g,b] or null
const looks=new Map();function look(m,f){const key=f;if(!looks.has(key))looks.set(key,new Map());const c=looks.get(key);if(c.has(m))return c.get(m);const o={...m};if(m.pic){const s=m.pic.l[0],d=new Float32Array(s.d);for(let y=0;y<s.h;y++)for(let x=0;x<s.w;x++){const i=(y*s.w+x)*4,r=f(srgb([d[i],d[i+1],d[i+2]]),(x+.5)/s.w,(y+.5)/s.h,m.name);if(r){d[i]=lin(r[0]);d[i+1]=lin(r[1]);d[i+2]=lin(r[2]);if(r.length>3)d[i+3]=r[3]}}o.pic=new Pic(d,s.w,s.h)}else{const r=f(srgb(m.f.slice(0,3)),0,0,m.name);if(r)o.f=[lin(r[0]),lin(r[1]),lin(r[2]),1]}c.set(m,o);return o}
// what a point of a triangle looks like: linear colour, cover, glow
function seen(mat,u,v,lod){const c=mat.pic?mat.pic.at(u,v,lod):[mat.f[0],mat.f[1],mat.f[2],1];let g=0;if(mat.glow){const e=mat.glow.at(u,v,lod);g=Math.min(1,Math.max(e[0],e[1],e[2])*(mat.gain||1));if(g>.02&&!mat.pic){c[0]=e[0];c[1]=e[1];c[2]=e[2]}}return [c[0],c[1],c[2],c[3],g]}
const T=[];for(const k of list){try{const b=await build(k);T.push(b);say(k.id.padEnd(10),String(b.from|0).padStart(7),'->',count(b.M))}catch(e){console.log('FAILED',k.id,e.message)}}
// ---- 2. flat faces take their colour in their points; faces with a picture get a place in the shared one
const WHITE=[24,24]   // the middle of the white field
for(const t of T){const {M,mats,k}=t,px=(k.px||90)*(+process.env.FINE||.95),flat=[],pict=[],R=20,tone=[],kinds=[],twin=new Map(),twins=[]
 for(let i=0;i<M.ix.length;i+=3){const I=[M.ix[i],M.ix[i+1],M.ix[i+2]],mat=mats[M.m[I[0]]],P=I.map(j=>M.pos.subarray(j*3,j*3+3)),U=I.map(j=>M.uv.subarray(j*2,j*2+2)),e=(a,b)=>[b[0]-a[0],b[1]-a[1],b[2]-a[2]],a=e(P[0],P[1]),b=e(P[0],P[2]),area=Math.hypot(a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0])/2*px*px
  const lo=[1,1,1],hi=[0,0,0],mean=[0,0,0];let gl=0,gh=0
  if(mat.pic||mat.glow){const w=mat.pic?.l[0]||mat.glow.l[0],ua=Math.abs((U[1][0]-U[0][0])*(U[2][1]-U[0][1])-(U[2][0]-U[0][0])*(U[1][1]-U[0][1]))/2*w.w*w.h,lod=Math.max(0,.5*Math.log2(Math.max(1e-6,ua/Math.max(1,area))));for(let s=0;s<R;s++){const r1=Math.sqrt((s+.5)/R),r2=(s*.618034)%1,A=1-r1,B=r1*(1-r2),C=r1*r2,c=seen(mat,U[0][0]*A+U[1][0]*B+U[2][0]*C,U[0][1]*A+U[1][1]*B+U[2][1]*C,lod),q=srgb(c);gl=Math.max(gl,c[4]);for(let j=0;j<3;j++){lo[j]=Math.min(lo[j],q[j]);hi[j]=Math.max(hi[j],q[j]);mean[j]+=q[j]/R}}}
  else{const c=srgb(mat.f.slice(0,3)),v=[0,1,2].map(j=>(M.col[I[0]*3+j]+M.col[I[1]*3+j]+M.col[I[2]*3+j])/3);for(let j=0;j<3;j++)mean[j]=lo[j]=hi[j]=c[j]*Math.sqrt(v[j])}
  const plain=mat.kind!==2&&gl<.05&&(Math.max(hi[0]-lo[0],hi[1]-lo[1],hi[2]-lo[2])<(area>160&&mat.pic?.02:k.plain??.07)||area<(k.small??14))
  if(plain||mat.kind===3||!(mat.pic||mat.glow)){const own=plain&&mat.kind===0?k.paintIf?.(mean):null;flat.push(i);tone.push((own||mean).map(v=>Math.round(v*20)/20));kinds.push(own?1:mat.kind)}else{const w=/^sign:/.test(k.src)?M.m[I[0]]+'|'+I.map(j=>M.uv[j*2].toFixed(4)+','+M.uv[j*2+1].toFixed(4)).join():0;if(w&&twin.has(w))twins.push([i,twin.get(w)]);else{if(w)twin.set(w,pict.length);pict.push(i)}}}
 Object.assign(t,{flat,tone,kinds,pict,px,twins})}
// ---- 3. pictures of things from the side, for far away.  x, z: a plane through the middle seen from there, cut out; b: a box with the five sides painted on
const SIDES={x:{u:[0,0,1],d:[-1,0,0]},z:{u:[-1,0,0],d:[0,0,-1]},f:{u:[-1,0,0],d:[0,0,-1],box:1},r:{u:[1,0,0],d:[0,0,1],box:1},l:{u:[0,0,1],d:[-1,0,0],box:1},m:{u:[0,0,-1],d:[1,0,0],box:1},t:{u:[1,0,0],d:[0,1,0],up:[0,0,-1],box:1}}
for(const t of T)for(const face of (t.k.card||'').replace('b','frlmt')){const {M,mats,k}=t,q0=SIDES[face],S=4,q=(k.cardPx||t.px*.75)*S,up=q0.up||[0,1,0],dot=(v,i)=>v[0]*M.pos[i]+v[1]*M.pos[i+1]+v[2]*M.pos[i+2],lo=[1e9,1e9,1e9],hi=[-1e9,-1e9,-1e9]
 for(let i=0;i<M.pos.length;i+=3)for(const [c,v]of[q0.u,up,q0.d].entries()){const e=dot(v,i);lo[c]=Math.min(lo[c],e);hi[c]=Math.max(hi[c],e)}
 const pad=q0.box?0:S,w=Math.max(S*4,Math.ceil((hi[0]-lo[0])*q/S)*S+pad*2),h=Math.max(S*4,Math.ceil((hi[1]-lo[1])*q/S)*S+pad*2),d=new Float32Array(w*h*5),z=new Float32Array(w*h).fill(-1e9)
 for(let i=0;i<M.ix.length;i+=3){const I=[0,1,2].map(j=>M.ix[i+j]),mat=mats[M.m[I[0]]],P=I.map(j=>[(dot(q0.u,j*3)-lo[0])*q+pad,(hi[1]-dot(up,j*3))*q+pad]),D=I.map(j=>dot(q0.d,j*3)),U=I.map(j=>[M.uv[j*2],M.uv[j*2+1]]),n=I.reduce((s,j)=>s+M.nor[j*3+1],0)/3,f=t.flat.indexOf(i)
  tri(w,h,...P,.35,(x,y,a,b,c)=>{const o=y*w+x,de=D[0]*a+D[1]*b+D[2]*c;if(de<z[o])return;let p=seen(mat,U[0][0]*a+U[1][0]*b+U[2][0]*c,U[0][1]*a+U[1][1]*b+U[2][1]*c,1);if(mat.kind===2&&p[3]<.4)return;if(f>=0&&t.kinds[f]===1)p=[...t.tone[f].map(v=>v*v*.42),1,0];z[o]=de;const s=q0.box?1:.74+.16*n;d[o*5]=p[0]*s;d[o*5+1]=p[1]*s;d[o*5+2]=p[2]*s;d[o*5+3]=1;d[o*5+4]=p[4]})}
 // cover, colour and light apart
 const W=w/S|0,H=h/S|0,o=new Float32Array(W*H*4),c3=new Float32Array(W*H*3),m=new Uint8Array(W*H);for(let y=0;y<H;y++)for(let x=0;x<W;x++){let s=0,g=0;const c=[0,0,0];for(let j=0;j<S;j++)for(let i=0;i<S;i++){const e=((y*S+j)*w+x*S+i)*5;if(d[e+3]){s++;g+=d[e+4];for(let v=0;v<3;v++)c[v]+=d[e+v]}}const e=y*W+x;if(s){m[e]=1;for(let v=0;v<3;v++)c3[e*3+v]=c[v]/s}o[e*4+3]=q0.box?(s?g/s:0):Math.min(1,s/(S*S)*1.7)}
 fill(c3,m,W,H);for(let i=0;i<W*H;i++)for(let v=0;v<3;v++)o[i*4+v]=c3[i*3+v]
  let full=0;for(const v of m)full+=v;const holes=q0.box&&full<W*H*.9;if(holes)for(let i=0;i<W*H;i++)o[i*4+3]=m[i]
 ;(t.cards||=[]).push({pic:new Pic(o,W,H),W,H,lo,hi,q0,up,q:q/S,pad:pad/S,holes})}
// ---- 4. the shared picture
const atlas=new watlas.Atlas(),slots=[]
{const f=new Float32Array([0,0,0,48,0,0,48,48,0,0,48,0]);atlas.addMesh({vertexPositionData:f,vertexCount:4,vertexPositionStride:12,vertexUvData:new Float32Array([0,0,1,0,1,1,0,1]),vertexUvStride:8,indexData:new Uint32Array([0,1,2,0,2,3]),indexCount:6});slots.push({white:true})}
for(const t of T){if(t.pict.length){const {M,px}=t,map=new Map(),own=[],ix=[];for(const i of t.pict)for(let j=0;j<3;j++){const v=M.ix[i+j];if(!map.has(v)){map.set(v,own.length);own.push(v)}ix.push(map.get(v))}
  const P=new Float32Array(own.length*3),U=new Float32Array(own.length*2),N=new Float32Array(own.length*3),fm=new Uint32Array(ix.length/3);own.forEach((v,i)=>{for(let c=0;c<3;c++){P[i*3+c]=M.pos[v*3+c]*px;N[i*3+c]=M.nor[v*3+c]}U[i*2]=M.uv[v*2];U[i*2+1]=M.uv[v*2+1]});for(let i=0;i<fm.length;i++)fm[i]=M.m[own[ix[i*3]]]
  atlas.addMesh({vertexPositionData:P,vertexCount:own.length,vertexPositionStride:12,vertexUvData:U,vertexUvStride:8,vertexNormalData:N,vertexNormalStride:12,indexData:Uint32Array.from(ix),indexCount:ix.length,faceMaterialData:fm});slots.push({t,own,ix})}
 for(const c of t.cards||[]){const f=new Float32Array([0,0,0,c.W,0,0,c.W,c.H,0,0,c.H,0]);atlas.addMesh({vertexPositionData:f,vertexCount:4,vertexPositionStride:12,vertexUvData:new Float32Array([0,0,c.W,0,c.W,c.H,0,c.H]),vertexUvStride:8,indexData:new Uint32Array([0,1,2,0,2,3]),indexCount:6});slots.push({t,card:c})}}
say('charts for',slots.length,'meshes')
atlas.generate({useInputMeshUvs:true,maxIterations:1},{padding:3,resolution:SIZE,texelsPerUnit:1,bilinear:true,blockAlign:false,rotateCharts:true,rotateChartsToAxis:false,bruteForce:false})
const pages=atlas.atlasCount;say('pages',pages,atlas.width+'x'+atlas.height,'charts',atlas.chartCount,'at',atlas.texelsPerUnit)
const page=Array.from({length:pages},()=>({c:new Float32Array(SIZE*SIZE*3),a:new Float32Array(SIZE*SIZE),m:new Uint8Array(SIZE*SIZE)}))
for(let s=0;s<slots.length;s++){const q=slots[s],g=atlas.getMesh(s),n=g.indexCount,ix=new Uint32Array(n);g.getIndexArray(ix);const V=Array.from({length:g.vertexCount},(_,i)=>g.getVertex(i));q.V=V;q.out=ix
 {let lost=0;for(let i=0;i<n;i+=3)if(V[ix[i]].atlasIndex<0)lost++;if(lost){say('LOST',q.t?.k.id||'white',q.card?'card':'','triangles without a place:',lost,'of',n/3);q.lost=lost}}
 for(let i=0;i<n;i+=3){const v=[V[ix[i]],V[ix[i+1]],V[ix[i+2]]];if(v[0].atlasIndex<0)continue;const G=page[v[0].atlasIndex],p=v.map(e=>e.uv)
  if(q.white){tri(SIZE,SIZE,...p,2,(x,y)=>{const o=y*SIZE+x;G.c.fill(1,o*3,o*3+3);G.m[o]=1});continue}
  const {t}=q;let mat,U,lod=0;if(q.card){const c=q.card,L=[[0,0],[1,0],[1,1],[0,1]];mat={pic:c.pic,kind:c.q0.box?9:2};U=v.map(e=>L[e.xref])}else{const o=v.map(e=>q.own[e.xref]);mat=t.mats[t.M.m[o[0]]];U=o.map(e=>[t.M.uv[e*2],t.M.uv[e*2+1]]);const w=(mat.pic||mat.glow).l[0],ua=Math.abs((U[1][0]-U[0][0])*(U[2][1]-U[0][1])-(U[2][0]-U[0][0])*(U[1][1]-U[0][1]))*w.w*w.h,pa=Math.abs((p[1][0]-p[0][0])*(p[2][1]-p[0][1])-(p[2][0]-p[0][0])*(p[1][1]-p[0][1]));lod=Math.max(0,.5*Math.log2(Math.max(1e-6,ua/Math.max(1e-6,pa)))-.35)}
  tri(SIZE,SIZE,...p,1.6,(x,y,a,b,c,inside,ra,rb,rc)=>{const o=y*SIZE+x;if(G.m[o]===2||G.m[o]===1&&!inside)return;const u=q.card?Math.min(.999,Math.max(.001,U[0][0]*a+U[1][0]*b+U[2][0]*c)):U[0][0]*ra+U[1][0]*rb+U[2][0]*rc,w=q.card?Math.min(.999,Math.max(.001,U[0][1]*a+U[1][1]*b+U[2][1]*c)):U[0][1]*ra+U[1][1]*rb+U[2][1]*rc,k=seen(mat,u,w,lod);G.c[o*3]=k[0];G.c[o*3+1]=k[1];G.c[o*3+2]=k[2];G.a[o]=mat.kind===2||mat.kind===9?k[3]:k[4];G.m[o]=inside?2:1})}}
for(const g of page){let n=0;for(const v of g.m)if(v)n++;say('page filled',(n/g.m.length*100).toFixed(1)+' %');fill(g.c,g.m.map(v=>v?1:0),SIZE,SIZE)}
// ---- 5. points: near from the charts, far cut from near (or the card)
const V=[],I=[],TABLE={},uvw=SIZE,w0=slots[0].V.reduce((a,v)=>[a[0]+v.uv[0]/4,a[1]+v.uv[1]/4],[0,0]),wl=slots[0].V[0].atlasIndex
for(const t of T){const {M,mats,k}=t,P=[],N=[],U=[],C=[],X=[],ix=[],key=new Map(),put=(v,uv,layer,tone,mat,kind=mat.kind)=>{const q=v+'|'+uv[0].toFixed(1)+','+uv[1].toFixed(1)+'|'+tone.join()+kind+layer;let j=key.get(q);if(j===undefined){j=P.length/3;key.set(q,j);for(let c=0;c<3;c++){P.push(M.pos[v*3+c]);N.push(M.nor[v*3+c])}U.push(uv[0]/uvw,uv[1]/uvw);C.push(...tone);X.push(kind,Math.max(.12,Math.min(1,k.rough??mat.rough)),k.metal??mat.metal,layer)}return j}
 t.flat.forEach((i,n)=>{for(let j=0;j<3;j++){const v=M.ix[i+j];ix.push(put(v,w0,wl,t.tone[n],mats[M.m[v]],t.kinds[n]))}})
 const s=slots.find(q=>q.t===t&&!q.card);if(s)for(let i=0;i<s.out.length;i++){const e=s.V[s.out[i]],v=s.own[e.xref];if(e.atlasIndex<0){const o=[0,1,2].map(j=>s.own[s.V[s.out[i-i%3+j]].xref]),c=srgb(seen(mats[M.m[v]],(M.uv[o[0]*2]+M.uv[o[1]*2]+M.uv[o[2]*2])/3,(M.uv[o[0]*2+1]+M.uv[o[1]*2+1]+M.uv[o[2]*2+1])/3,2));ix.push(put(v,w0,wl,c.slice(0,3),mats[M.m[v]],0));continue}ix.push(put(v,e.uv,e.atlasIndex,[1,1,1],mats[M.m[v]]))}
 for(const [i,q]of t.twins)for(let j=0;j<3;j++){const e=s.V[s.out[q*3+j]],v=M.ix[i+j];ix.push(put(v,e.uv,e.atlasIndex,[1,1,1],mats[M.m[v]]))}
 const F={pos:Float32Array.from(P),nor:Float32Array.from(N),uv:Float32Array.from(U),col:Float32Array.from(C),x:Float32Array.from(X),ix:Uint32Array.from(ix)},S={pos:3,nor:3,uv:2,col:3,x:4},ext=t.ext;let far
 if(t.cards){const o={pos:[],nor:[],uv:[],col:[],x:[],ix:[]};for(const c of t.cards){const q=slots.find(q=>q.card===c),{q0,up}=c,x0=c.lo[0]-c.pad/c.q,x1=x0+c.W/c.q,y1=c.hi[1]+c.pad/c.q,y0=y1-c.H/c.q,dp=q0.box?c.hi[2]:(c.lo[2]+c.hi[2])/2,at=[[x0,y1],[x1,y1],[x1,y0],[x0,y0]],n0=o.pos.length/3;o.ix.push(n0,n0+2,n0+1,n0,n0+3,n0+2)
   for(let j=0;j<4;j++){const e=q.V.find(v=>v.xref===j);for(let v=0;v<3;v++)o.pos.push(q0.u[v]*at[j][0]+up[v]*at[j][1]+q0.d[v]*dp);o.nor.push(...(q0.box?q0.d:q0.d.map((v,i)=>v*.8+(i===1?.6:0))));o.uv.push(e.uv[0]/uvw,e.uv[1]/uvw);o.col.push(1,1,1);o.x.push(q0.box&&!c.holes?0:2,q0.box?.55:1,0,e.atlasIndex)}}
  far={pos:Float32Array.from(o.pos),nor:Float32Array.from(o.nor),uv:Float32Array.from(o.uv),col:Float32Array.from(o.col),x:Float32Array.from(o.x),ix:Uint32Array.from(o.ix)}}
 else{const um=Float32Array.from(F.uv,v=>v*uvw/t.px),leaf=F.ix.filter((_,i)=>F.x[F.ix[i-i%3]*4]===2),hard=F.ix.filter((_,i)=>F.x[F.ix[i-i%3]*4]!==2),S2={...S,um:2};far=cut({...F,um,ix:hard},S2,Math.max(12,k.far-leaf.length/3),[[F.nor,3,.05],[um,2,.35/ext],[F.col,3,.2],[F.x,1,1]],{loose:!s||k.loose,max:.4,whole:k.whole});if(leaf.length){const L=compact({...F,um,ix:leaf},S2),n=far.pos.length/3,o={ix:new Uint32Array(far.ix.length+L.ix.length)};for(const q in S2){o[q]=new Float32Array(far[q].length+L[q].length);o[q].set(far[q]);o[q].set(L[q],far[q].length)}o.ix.set(far.ix);o.ix.set(L.ix.map(i=>i+n),far.ix.length);far=o}}
 const box=[1e9,1e9,1e9,-1e9,-1e9,-1e9];for(let i=0;i<F.pos.length;i++){box[i%3]=Math.min(box[i%3],F.pos[i]);box[i%3+3]=Math.max(box[i%3+3],F.pos[i])}
 let R=Math.max(...box.map(Math.abs));for(const v of far.pos)R=Math.max(R,Math.abs(v));const lv=[F,far].map(q=>{const v0=V.length/20,i0=I.length;const n=q.pos.length/3,b=Buffer.alloc(n*20);for(let i=0;i<n;i++){for(let c=0;c<3;c++)b.writeInt16LE(Math.round(q.pos[i*3+c]/R*32767),i*20+c*2);b[i*20+6]=q.x[i*4+3];b[i*20+7]=Math.round(q.x[i*4+2]*255);const l=Math.hypot(q.nor[i*3],q.nor[i*3+1],q.nor[i*3+2])||1;for(let c=0;c<3;c++)b.writeInt8(Math.round(q.nor[i*3+c]/l*127),i*20+8+c);b[i*20+11]=Math.round(q.x[i*4+1]*255);b.writeUInt16LE(Math.round(Math.max(0,Math.min(1,q.uv[i*2]))*65535),i*20+12);b.writeUInt16LE(Math.round(Math.max(0,Math.min(1,q.uv[i*2+1]))*65535),i*20+14);for(let c=0;c<3;c++)b[i*20+16+c]=Math.round(Math.max(0,Math.min(1,q.col[i*3+c]))*255);b[i*20+19]=q.x[i*4]}
  for(const v of b)V.push(v);for(const v of q.ix)I.push(v);return [v0,n,i0,q.ix.length]})
 TABLE[k.id]={k:+R.toFixed(4),box:box.map(v=>+v.toFixed(2)),near:lv[0],far:lv[1]};say(k.id.padEnd(10),'near',count(F),'tris',F.pos.length/3,'points; far',count(far),'  flat',t.flat.length,'  size',[0,1,2].map(c=>(box[c+3]-box[c]).toFixed(2)).join(' x '))}
// ---- 6. out
const png=async(f,g)=>{const b=Buffer.alloc(SIZE*SIZE*3),a=Buffer.alloc(SIZE*SIZE);for(let i=0;i<SIZE*SIZE;i++){for(let c=0;c<3;c++)b[i*3+c]=Math.round(enc(Math.max(0,Math.min(1,g.c[i*3+c])))*255);a[i]=Math.round(Math.max(0,Math.min(1,g.a[i]))*255)}await sharp(b,{raw:{width:SIZE,height:SIZE,channels:3}}).png().toFile(f+'_c.png');await sharp(a,{raw:{width:SIZE,height:SIZE,channels:1}}).png().toFile(f+'_a.png');return [b,a]}
fs.mkdirSync('D:/Projects/_shibuya/pack',{recursive:true});const DIR='D:/Projects/_shibuya/pack/'+(only?'test_':'kit_'),raws=[];for(let i=0;i<page.length;i++)raws.push(await png(DIR+i,page[i]))
// points: packed as the game's other models are (meshopt)
const vb=Uint8Array.from(V),parts=[],where={};for(const id in TABLE)for(const l of['near','far']){const q=TABLE[id][l],ix=Uint32Array.from(I.slice(q[2],q[2]+q[3])),[re,un]=MeshoptEncoder.reorderMesh(ix,true,true),out=new Uint8Array(un*20);for(let i=0;i<q[1];i++)if(re[i]!==0xffffffff)out.set(vb.subarray((q[0]+i)*20,(q[0]+i)*20+20),re[i]*20)
 const ev=MeshoptEncoder.encodeVertexBufferLevel(out,un,20,2,0),ei=MeshoptEncoder.encodeIndexBuffer(new Uint8Array(ix.buffer),ix.length,4);TABLE[id][l]=[un,ix.length,ev.length,ei.length];parts.push(ev,ei)}
const head=Buffer.from(JSON.stringify({layers:pages,size:SIZE,things:TABLE})),pad=(4-head.length%4)%4,h8=Buffer.alloc(8);h8.writeUInt32LE(0x3154494b,0);h8.writeUInt32LE(head.length+pad,4);const bin=Buffer.concat([h8,head,Buffer.alloc(pad,32),...parts.map(p=>Buffer.from(p))]);fs.writeFileSync(only?DIR+'kit.bin':Z+'kit.bin',bin);fs.writeFileSync(DIR+'table.json',JSON.stringify(TABLE,null,1))
say('kit.bin',(bin.length/1024|0)+' KB',Object.keys(TABLE).length,'things')
if(only)process.exit(0)
// the two sizes of the picture are packed side by side
const {spawn}=await import('node:child_process');await Promise.all(['kit','kit_s'].map(n=>new Promise((ok,no)=>{const c=spawn(process.execPath,['D:/Projects/_shibuya/tools/kitpack.mjs',n,String(raws.length)],{stdio:['ignore','ignore','inherit']});c.on('exit',v=>v?no(Error(n)):ok())})));say('packed')
