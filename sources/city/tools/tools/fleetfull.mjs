// A car of the traffic in full, for close by:   node fleetfull.mjs <id> [id ..]      (what each one is: fleetlist.mjs; its light versions: fleetconv.mjs)
// The whole model with its interior.  Left out is only what nobody can see from outside, windows open to the eye; thinned out only above the budget (200,000 triangles with its wheels).
// Every point knows how much of the sky it sees (ao): dark wheel arches, dark footwells.  All its pictures go on one page (2048), roughness, metal and small dents on a second (1024).
// Out: cars/full/<id>.json (sizes), <id>.bin (points), <id>_c.png, _a.png, _d.png (pages).  To the game: fleetfile.mjs
import fs from 'node:fs'
import {model,sharp,enc,lin,tri,fill} from './kitlib.mjs'
import {FLEET} from './fleetlist.mjs'
import {load,wheels,sorted,seen,srgb,boxOf,KIND,plateMesh,measure,settle} from './fleetconv.mjs'
import {MeshoptSimplifier} from 'file:///D:/Projects/_lod-tools/node_modules/meshoptimizer/index.js'
const watlas=await import('file:///D:/Projects/_shibuya/npm/node_modules/watlas/dist/watlas.js');await watlas.Initialize();await MeshoptSimplifier.ready
model.fine=true
export const OUT='D:/Projects/_shibuya/cars/full/';fs.mkdirSync(OUT,{recursive:true})
const t0=Date.now(),say=(...a)=>console.log(((Date.now()-t0)/1000).toFixed(1).padStart(6),...a)
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],unit=a=>{const l=Math.hypot(...a)||1;return a.map(v=>v/l)}
const CLEAR=new Set([KIND.glass,KIND.cover,KIND.film]),LAMP=new Set([KIND.head,KIND.tail,KIND.left,KIND.right,KIND.stop]),through=m=>CLEAR.has(m.kind)||LAMP.has(m.kind)&&m.mode==='BLEND'&&!m.pic&&m.f[3]<.95
// ---- all parts as one list of triangles
function soup(parts){let nv=0,ni=0;for(const p of parts){nv+=p.pos.length;ni+=p.ix.length}const P=new Float32Array(nv),N=new Float32Array(nv),ix=new Uint32Array(ni),of=new Uint16Array(ni/3);let v=0,q=0;parts.forEach((p,n)=>{P.set(p.pos,v);N.set(p.nor,v);for(let i=0;i<p.ix.length;i++)ix[q+i]=p.ix[i]+v/3;of.fill(n,q/3,(q+p.ix.length)/3);v+=p.pos.length;q+=p.ix.length});return {P,N,ix,of}}
// ---- depth pictures from many sides
const ring=(l,e,n,o=0)=>{for(let i=0;i<n;i++){const a=(i+o)/n*Math.PI*2,c=Math.cos(e*Math.PI/180);l.push([Math.sin(a)*c,Math.sin(e*Math.PI/180),Math.cos(a)*c])}}
const EYES=(()=>{const l=[];ring(l,1,24);ring(l,9,24,.5);ring(l,19,24);ring(l,31,20,.5);ring(l,47,16);ring(l,68,8,.5);ring(l,-8,12);l.push([.02,1,.02]);return l.map((d,i)=>[i*.618034%1,d]).sort((a,b)=>a[0]-b[0]).map(q=>q[1])})()
const SKY=(()=>{const l=[],n=180;for(let i=0;i<n;i++){const y=1-(i+.5)/n*2,r=Math.sqrt(1-y*y),a=i*2.399963;if(y>-.75)l.push([Math.cos(a)*r,y,Math.sin(a)*r])}return l})()
function flat(P,d,px){const D=unit(d),U=unit(cross(Math.abs(D[1])>.97?[0,0,1]:[0,1,0],D)),V=cross(D,U),n=P.length/3,X=new Float32Array(n),Y=new Float32Array(n),Z=new Float32Array(n);let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9
 for(let i=0;i<n;i++){const a=P[i*3],b=P[i*3+1],c=P[i*3+2],x=X[i]=(U[0]*a+U[1]*b+U[2]*c)*px,y=Y[i]=(V[0]*a+V[1]*b+V[2]*c)*px;Z[i]=D[0]*a+D[1]*b+D[2]*c;if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y}
 x0-=2;y0-=2;for(let i=0;i<n;i++){X[i]-=x0;Y[i]-=y0}return {D,U,V,x0,y0,X,Y,Z,W:Math.ceil(x1-x0)+3,H:Math.ceil(y1-y0)+3}}
function depths({X,Y,Z,W,H},ix,solid){const B=new Float32Array(W*H).fill(-1e9)
 for(let i=0;i<ix.length;i+=3){if(solid&&!solid[i/3])continue;const a=ix[i],b=ix[i+1],c=ix[i+2],ax=X[a],ay=Y[a],bx=X[b],by=Y[b],cx=X[c],cy=Y[c],D=(bx-ax)*(cy-ay)-(cx-ax)*(by-ay);if(D<1e-7&&D>-1e-7)continue
  const l=Math.ceil(Math.min(ax,bx,cx)-.5),r=Math.floor(Math.max(ax,bx,cx)-.5),t=Math.ceil(Math.min(ay,by,cy)-.5),u=Math.floor(Math.max(ay,by,cy)-.5);if(l>r||t>u)continue;const k=1/D,az=Z[a],bz=Z[b],cz=Z[c]
  for(let y=t;y<=u;y++)for(let x=l,o=y*W+l;x<=r;x++,o++){const q=x+.5,w=y+.5,A=((bx-q)*(cy-w)-(cx-q)*(by-w))*k;if(A<-1e-5)continue;const C=((ax-q)*(by-w)-(bx-q)*(ay-w))*k;if(C<-1e-5)continue;const E=1-A-C;if(E<-1e-5)continue;const z=A*az+E*bz+C*cz;if(z>B[o])B[o]=z}}
 return B}
// which triangles the eye reaches from outside (at least from `need` sides); what is clear or cut out hides nothing
const S7=[[1/3,1/3],[.6,.2],[.2,.6],[.2,.2],[.46,.46],[.46,.08],[.08,.46]]
function reached({P,ix,of},solid,{eyes=EYES,px=230,need=2,extra=null,shut=null}={}){
 const n=ix.length/3,hits=new Uint8Array(n),side=new Float32Array(n),sum=new Float32Array(n),out=new Float32Array(n),sumOut=new Float32Array(n);let Q=P,I=ix,F=solid,G=shut;if(extra){Q=new Float32Array(P.length+extra.length*3);Q.set(P);extra.forEach((p,i)=>Q.set(p,P.length+i*3));I=new Uint32Array(ix.length+extra.length);I.set(ix);for(let i=0;i<extra.length;i++)I[ix.length+i]=P.length/3+i;F=new Uint8Array(I.length/3).fill(1);F.set(solid);if(shut){G=new Uint8Array(I.length/3).fill(1);G.set(shut)}}
 for(const d of eyes){const f=flat(Q,d,px),B=depths(f,I,F),C=G?depths(f,I,G):null,{X,Y,Z,W,D}=f
  for(let i=0;i<n;i++){if(hits[i]>=need&&(sumOut[i]>=2.5||sum[i]>=6))continue;const a=ix[i*3],b=ix[i*3+1],c=ix[i*3+2],ux=P[b*3]-P[a*3],uy=P[b*3+1]-P[a*3+1],uz=P[b*3+2]-P[a*3+2],vx=P[c*3]-P[a*3],vy=P[c*3+1]-P[a*3+1],vz=P[c*3+2]-P[a*3+2],nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx,l=Math.sqrt(nx*nx+ny*ny+nz*nz)||1,dot=nx*D[0]+ny*D[1]+nz*D[2],s=Math.abs(dot)/l;if(s<.06)continue;const eps=.004+Math.min(.02,.8/px*Math.sqrt(1-s*s)/s)
   let hit=false;for(let q=0;q<7;q++){const u=S7[q][0],v=S7[q][1],w=1-u-v,x=(u*X[a]+v*X[b]+w*X[c])|0,y=(u*Y[a]+v*Y[b]+w*Y[c])|0,z=u*Z[a]+v*Z[b]+w*Z[c]+eps;if(z<B[y*W+x])continue;if(!hit){hit=true;if(hits[i]<250)hits[i]++;side[i]+=dot/l;sum[i]+=s;if(!C)break}if(C&&z>=C[y*W+x]){out[i]+=dot/l;sumOut[i]+=s;break}}}}
 // from which side a sheet is seen (all of it together, as far as it goes on without a sharp edge): from outside with shut windows, else through them; steep looks count more than flat ones; seen about as much from both sides: as the file has it
 const ok=i=>hits[i]>=need;ok.open=i=>!shut||sumOut[i]>.2;const {root,turn,area}=sheets(P,ix,of),S=new Float64Array(n*5);for(let i=0;i<n;i++){const r=root[i]*5,g=turn[i]?-1:1,a=area[i];S[r]+=a;S[r+1]+=out[i]*g*a;S[r+2]+=sumOut[i]*a;S[r+3]+=side[i]*g*a;S[r+4]+=sum[i]*a}
 ok.side=side.map((_,i)=>{const r=root[i]*5,g=turn[i]?-1:1,[a,o,so,v,s]=S.subarray(r,r+5);return g*(so>.25*a&&Math.abs(o)>.25*so?o:Math.abs(v)<.25*s||s<.15*a?0:v)/(a||1)});return ok}
// which triangles belong to one sheet: neighbours of one part over an edge that is not sharp.  turn: it is wound the other way round than the first of its sheet
function sheets(P,ix,of){const n=ix.length/3,nv=P.length/3,id=new Int32Array(nv),size=1<<Math.ceil(Math.log2(nv*2+16)),tab=new Int32Array(size).fill(-1),K=new Int32Array(nv*3);for(let i=0;i<nv;i++){const a=K[i*3]=Math.round(P[i*3]*5e3),b=K[i*3+1]=Math.round(P[i*3+1]*5e3),c=K[i*3+2]=Math.round(P[i*3+2]*5e3);let h=(Math.imul(a,73856093)^Math.imul(b,19349663)^Math.imul(c,83492791));h=(h^h>>>15)&size-1;for(;;h=(h+1)&size-1){const t=tab[h];if(t<0){tab[h]=i;id[i]=i;break}if(K[t*3]===a&&K[t*3+1]===b&&K[t*3+2]===c){id[i]=t;break}}}
 const N=new Float32Array(n*3),area=new Float32Array(n);for(let i=0;i<n;i++){const a=ix[i*3]*3,b=ix[i*3+1]*3,c=ix[i*3+2]*3,ux=P[b]-P[a],uy=P[b+1]-P[a+1],uz=P[b+2]-P[a+2],vx=P[c]-P[a],vy=P[c+1]-P[a+1],vz=P[c+2]-P[a+2],x=uy*vz-uz*vy,y=uz*vx-ux*vz,z=ux*vy-uy*vx,l=Math.hypot(x,y,z)||1e-12;N[i*3]=x/l;N[i*3+1]=y/l;N[i*3+2]=z/l;area[i]=l/2}
 const root=Int32Array.from({length:n},(_,i)=>i),odd=new Uint8Array(n),find=i=>{let r=i,p=0;while(root[r]!==r){p^=odd[r];r=root[r]}let q=i,o=p;while(root[q]!==r&&q!==r){const next=root[q],w=odd[q];root[q]=r;odd[q]=o;o^=w;q=next}return [r,p]}
 const m=n*3,E=1<<Math.ceil(Math.log2(m*2+16)),slot=new Int32Array(E).fill(-1),count=new Uint8Array(m),other=new Int32Array(m).fill(-1),from=e=>id[ix[e]],to=e=>id[ix[e-e%3+(e+1)%3]]
 for(let e=0;e<m;e++){const a=from(e),b=to(e);if(a===b)continue;const lo=a<b?a:b,hi=a<b?b:a,p=of[(e/3)|0];let h=Math.imul(lo,73856093)^Math.imul(hi,19349663)^Math.imul(p+1,83492791);h=(h^h>>>15)&E-1;for(;;h=(h+1)&E-1){const t=slot[h];if(t<0){slot[h]=e;count[e]=1;break}const a2=from(t),b2=to(t);if((a2<b2?a2:b2)===lo&&(a2<b2?b2:a2)===hi&&of[(t/3)|0]===p){if(count[t]<9)count[t]++;other[t]=e;break}}}
 for(let e=0;e<m;e++){if(count[e]!==2)continue;const f=other[e],s=(e/3)|0,t=(f/3)|0;if(s===t)continue;const same=from(e)===from(f)?1:0,dot=(N[s*3]*N[t*3]+N[s*3+1]*N[t*3+1]+N[s*3+2]*N[t*3+2])*(same?-1:1);if(dot<.82)continue;const [r,p]=find(s),[q,w]=find(t);if(r!==q){root[q]=r;odd[q]=p^w^same}}
 const turn=new Uint8Array(n);for(let i=0;i<n;i++){const [r,p]=find(i);turn[i]=p;if(root[i]!==r&&i!==r){root[i]=r;odd[i]=p}}
 for(let i=0;i<n;i++)root[i]=find(i)[0];return {root,turn,area}}
const keep=(p,f)=>{const map=new Int32Array(p.pos.length/3).fill(-1),ix=[];let n=0;for(let i=0;i<p.ix.length;i+=3)if(f(i/3))for(let j=0;j<3;j++){const v=p.ix[i+j];ix.push(map[v]<0?(map[v]=n++):map[v])}if(!ix.length)return null;const o={...p,ix:Uint32Array.from(ix)};for(const [k,s]of[['pos',3],['nor',3],['uv',2],['col',3]]){const a=new Float32Array(n*s);for(let i=0;i<map.length;i++)if(map[i]>=0)for(let c=0;c<s;c++)a[map[i]*s+c]=p[k][i*s+c];o[k]=a}return o}
// the same triangles, each turned so that its front and its directions look to where it is seen from (files with mirrored halves have them the wrong way round: dark, with false shadows)
function facing(p,side,s){const P=p.pos,N=p.nor,nt=p.ix.length/3,turn=new Uint8Array(nt),neg=new Uint8Array(nt);let any=false
 for(let i=0;i<nt;i++){const [a,b,c]=[p.ix[i*3]*3,p.ix[i*3+1]*3,p.ix[i*3+2]*3],ux=P[b]-P[a],uy=P[b+1]-P[a+1],uz=P[b+2]-P[a+2],vx=P[c]-P[a],vy=P[c+1]-P[a+1],vz=P[c+2]-P[a+2],k=side[s+i]<0?-1:1,gx=(uy*vz-uz*vy)*k,gy=(uz*vx-ux*vz)*k,gz=(ux*vy-uy*vx)*k;turn[i]=k<0?1:0;neg[i]=gx*(N[a]+N[b]+N[c])+gy*(N[a+1]+N[b+1]+N[c+1])+gz*(N[a+2]+N[b+2]+N[c+2])<0?1:0;if(turn[i]||neg[i])any=true}
 if(!any)return p;const n=P.length/3,twin=new Int32Array(n).fill(-1),ix=p.ix.slice(),more=[];let m=n;for(let i=0;i<nt;i++){if(neg[i])for(let j=0;j<3;j++){const v=ix[i*3+j];if(twin[v]<0){twin[v]=m++;more.push(v)}ix[i*3+j]=twin[v]}if(turn[i]){const t=ix[i*3+1];ix[i*3+1]=ix[i*3+2];ix[i*3+2]=t}}
 const o={...p,ix};for(const [k,s2]of[['pos',3],['nor',3],['uv',2],['col',3]]){const a=new Float32Array(m*s2);a.set(p[k]);more.forEach((v,i)=>{for(let c=0;c<s2;c++)a[(n+i)*s2+c]=p[k][v*s2+c]*(k==='nor'?-1:1)});o[k]=a}return o}
export function visible(parts,opt){const A=soup(parts),solid=Uint8Array.from(A.of,n=>{const m=parts[n].mat;return through(m)||m.kind===KIND.cut?0:1}),shut=Uint8Array.from(A.of,n=>parts[n].mat.kind===KIND.cut||parts[n].mat.kind===KIND.film?0:1),ok=reached(A,solid,{...opt,shut:shut.some((v,i)=>v!==solid[i])?shut:null}),out=[];let at=0;for(const p of parts){const s=at,n=p.ix.length/3,q=keep(facing(p,ok.side,s),i=>ok(s+i));at+=n;if(q)out.push(q);for(let i=0;i<n;i++)if(ok(s+i)){p.mat.all=(p.mat.all||0)+1;if(ok.open(s+i))p.mat.open=(p.mat.open||0)+1}}return out}
// ---- one mesh: points that are the same become one
export function weld(parts){const mats=[];let n=0,m=0;for(const p of parts){n+=p.pos.length/3;m+=p.ix.length}
 const K=8,key=new Int32Array(n*K),pos=new Float32Array(n*3),nor=new Float32Array(n*3),uv=new Float32Array(n*2),col=new Float32Array(n*3),mi=new Float32Array(n),ix=new Uint32Array(m),size=1<<Math.ceil(Math.log2(n*2+16)),tab=new Int32Array(size).fill(-1);let c=0,q=0;const k=new Int32Array(K)
 for(const p of parts){let i0=mats.indexOf(p.mat);if(i0<0)i0=mats.push(p.mat)-1;const pic=!!(p.mat.pic||p.mat.mrm||p.mat.nrm),N=p.pos.length/3,map=new Uint32Array(N)
  for(let i=0;i<N;i++){k[0]=Math.round(p.pos[i*3]*2e4);k[1]=Math.round(p.pos[i*3+1]*2e4);k[2]=Math.round(p.pos[i*3+2]*2e4);k[3]=(Math.round(p.nor[i*3]*60)+64)|(Math.round(p.nor[i*3+1]*60)+64)<<8|(Math.round(p.nor[i*3+2]*60)+64)<<16;k[4]=pic?Math.round(p.uv[i*2]*16384):0;k[5]=pic?Math.round(p.uv[i*2+1]*16384):0;k[6]=Math.round(p.col[i*3]*63)|Math.round(p.col[i*3+1]*63)<<8|Math.round(p.col[i*3+2]*63)<<16;k[7]=i0
   let h=2166136261;for(let j=0;j<K;j++){h^=k[j];h=Math.imul(h,16777619);h^=h>>>13}h&=size-1;let r=-1;for(;;h=(h+1)&size-1){const t=tab[h];if(t<0)break;let eq=true;for(let j=0;j<K;j++)if(key[t*K+j]!==k[j]){eq=false;break}if(eq){r=t;break}}
   if(r<0){r=c++;tab[h]=r;key.set(k,r*K);for(let j=0;j<3;j++){pos[r*3+j]=p.pos[i*3+j];nor[r*3+j]=p.nor[i*3+j];col[r*3+j]=p.col[i*3+j]}if(pic){uv[r*2]=p.uv[i*2];uv[r*2+1]=p.uv[i*2+1]}mi[r]=i0}map[i]=r}
  for(let i=0;i<p.ix.length;i+=3){const a=map[p.ix[i]],b=map[p.ix[i+1]],d=map[p.ix[i+2]];if(a!==b&&b!==d&&a!==d){ix[q++]=a;ix[q++]=b;ix[q++]=d}}}
 return {mats,M:{pos:pos.slice(0,c*3),nor:nor.slice(0,c*3),uv:uv.slice(0,c*2),col:col.slice(0,c*3),m:mi.slice(0,c),ix:ix.slice(0,q)}}}
const SZ={pos:3,nor:3,uv:2,col:3,m:1}
const packed=M=>{const map=new Int32Array(M.pos.length/3).fill(-1);let n=0;const ix=Uint32Array.from(M.ix,i=>map[i]<0?(map[i]=n++):map[i]),o={ix};for(const k in SZ){const s=SZ[k],a=new Float32Array(n*s);for(let i=0;i<map.length;i++)if(map[i]>=0)for(let c=0;c<s;c++)a[map[i]*s+c]=M[k][i*s+c];o[k]=a}return o}
// thinned out until n triangles are reached, never further than the last of the errors (metres).  The skin of the car keeps its shape longest, then the rest of its outside, last what is seen through the windows
export function thin(M,mats,n,errors,lock=null){if(M.ix.length/3<=n)return packed(M)
 // the length of a picture step in metres, so that all pictures weigh the same
 const A=new Float32Array(mats.length),B=new Float32Array(mats.length),P=M.pos,U=M.uv;for(let i=0;i<M.ix.length;i+=3){const [a,b,c]=[M.ix[i],M.ix[i+1],M.ix[i+2]],u=[0,1,2].map(j=>P[b*3+j]-P[a*3+j]),v=[0,1,2].map(j=>P[c*3+j]-P[a*3+j]);A[M.m[a]]+=Math.hypot(...cross(u,v));B[M.m[a]]+=Math.abs((U[b*2]-U[a*2])*(U[c*2+1]-U[a*2+1])-(U[c*2]-U[a*2])*(U[b*2+1]-U[a*2+1]))}
 const N=P.length/3,ext=MeshoptSimplifier.getScale(P,3)||1,W=8,a=new Float32Array(N*W),care=mats.map(m=>m.kind===KIND.paint||m.kind===KIND.mask?3:(m.open||0)>.5*(m.all||1)?1.8:1);for(let i=0;i<N;i++){const g=care[M.m[i]],r=(B[M.m[i]]>1e-9?Math.sqrt(A[M.m[i]]/B[M.m[i]]):0)*g;for(let c=0;c<3;c++){a[i*W+c]=M.nor[i*3+c]*g;a[i*W+5+c]=M.col[i*3+c]*g}a[i*W+3]=U[i*2]*r;a[i*W+4]=U[i*2+1]*r}
 const w=[.08,.08,.08,.5/ext,.5/ext,.2,.2,.2];let best=M.ix;for(const [e,flags]of errors){if(best.length/3<=n*1.03)break;const [ix]=MeshoptSimplifier.simplifyWithAttributes(best,P,3,a,W,w,lock,Math.floor(n)*3,e/ext,flags||[]);if(ix.length>=12&&ix.length<best.length)best=ix}
 return packed({...M,ix:best})}
// ---- how much of the sky each point sees (0 .. 1), against what a free point facing the same way would see
function skyOf(list,solidParts,plates,px=130){const P=[],ix=[];let n=0;for(const {M,mats}of solidParts){for(let i=0;i<M.ix.length;i+=3){const m=mats[M.m[M.ix[i]]];if(through(m)||m.kind===KIND.cut)continue;ix.push(M.ix[i]+n,M.ix[i+1]+n,M.ix[i+2]+n)}for(const v of M.pos)P.push(v);n+=M.pos.length/3}for(const t of plates)for(const p of t){P.push(...p);ix.push(n++)}
 const Q=Float32Array.from(P),I=Uint32Array.from(ix),sum=list.map(M=>new Float32Array(M.pos.length/3)),all=list.map(M=>new Float32Array(M.pos.length/3))
 for(const d of SKY){const f=flat(Q,d,px),B=depths(f,I),{D,U,V,W,H}=f,down=D[1]<0?.35:1;list.forEach((M,l)=>{const p=M.pos,q=M.nor,s=sum[l],a=all[l];for(let i=0;i<s.length;i++){let c=D[0]*q[i*3]+D[1]*q[i*3+1]+D[2]*q[i*3+2],t=1;if(c<0){if(!M.two)continue;c=-c;t=-1}const g=c*down;a[i]+=g;const o=.022*t,x=p[i*3]+q[i*3]*o,y=p[i*3+1]+q[i*3+1]*o,z=p[i*3+2]+q[i*3+2]*o,X=((U[0]*x+U[1]*y+U[2]*z)*px-f.x0)|0,Y=((V[0]*x+V[1]*y+V[2]*z)*px-f.y0)|0;if(X<0||Y<0||X>=W||Y>=H||D[0]*x+D[1]*y+D[2]*z>B[Y*W+X]-.006)s[i]+=g}})}
 return sum.map((s,l)=>s.map((v,i)=>all[l][i]>0?v/all[l][i]:1))}
// ---- the pages
const R=16
function pages(k,list,S=2048){
 const groups=new Map()
 for(const t of list){const {M,mats}=t,n=M.ix.length/3;t.pict=new Uint8Array(n);t.tone=new Array(n)
  for(let q=0;q<n;q++){const I=[M.ix[q*3],M.ix[q*3+1],M.ix[q*3+2]],mat=mats[M.m[I[0]]],U=I.map(j=>[M.uv[j*2],M.uv[j*2+1]]),paint=mat.kind===KIND.paint,glass=mat.kind===KIND.glass||mat.kind===KIND.cover;const r0=mat.rough,m0=mat.metal;let need=false,mean=[0,0,0,0],rough=r0,metal=m0
   const maps=paint&&!k.finePaint?[]:[mat.pic&&['pic',mat.pic,mat.pic.l[0]],mat.mrm&&!glass&&['mrm',mat.mrm,mat.mrm.l[0]],mat.nrm&&!glass&&['nrm',mat.nrm,mat.nrm.l[0]]].filter(Boolean)
   if(!maps.length){const c=mat.pic&&paint?[1,1,1,1]:mat.pic?seen(mat,U[0][0],U[0][1],0):[mat.f[0],mat.f[1],mat.f[2],mat.f[3]];const v=[0,1,2].map(j=>(M.col[I[0]*3+j]+M.col[I[1]*3+j]+M.col[I[2]*3+j])/3);t.tone[q]=[...[0,1,2].map(j=>paint?1:c[j]*v[j]),paint?1:c[3],rough,metal];continue}
   const e=(a,b)=>[0,1,2].map(j=>M.pos[I[b]*3+j]-M.pos[I[a]*3+j]),area=Math.hypot(...cross(e(0,1),e(0,2)))/2,ua=Math.abs((U[1][0]-U[0][0])*(U[2][1]-U[0][1])-(U[2][0]-U[0][0])*(U[1][1]-U[0][1]))/2
   const big=Math.max(...maps.map(m=>m[2].w*m[2].h)),own=Math.sqrt(ua*big/Math.max(1e-9,area))            // points of its picture on a metre
   const lod=Math.max(0,.5*Math.log2(Math.max(1e-6,ua*big/Math.max(1,area*350*350)))),lo=[9,9,9,9,9,9,9,9],hi=[-9,-9,-9,-9,-9,-9,-9,-9]
   for(let s=0;s<R;s++){const r1=Math.sqrt((s+.5)/R),r2=(s*.618034)%1,a=1-r1,b=r1*(1-r2),c=r1*r2,u=U[0][0]*a+U[1][0]*b+U[2][0]*c,v=U[0][1]*a+U[1][1]*b+U[2][1]*c,C=mat.pic?seen(mat,u,v,lod):[mat.f[0],mat.f[1],mat.f[2],mat.f[3]],w=mat.mrm&&!glass?mat.mrm.at(u,v,lod):null,g=mat.nrm&&!glass?mat.nrm.at(u,v,lod):null,x=[...srgb(C.slice(0,3)),C[3],w?w[1]*mat.mrf[0]:r0,w?w[2]*mat.mrf[1]:m0,g?g[0]:.5,g?g[1]:.5];for(let j=0;j<8;j++){lo[j]=Math.min(lo[j],x[j]);hi[j]=Math.max(hi[j],x[j])}for(let j=0;j<4;j++)mean[j]+=C[j]/R;if(s===0){rough=metal=0}rough+=x[4]/R;metal+=x[5]/R}
   const dc=Math.max(hi[0]-lo[0],hi[1]-lo[1],hi[2]-lo[2]),px2=area*300*300
   need=dc>(px2>300?.022:.045)||hi[3]-lo[3]>.06||hi[4]-lo[4]>.12||hi[5]-lo[5]>.15||Math.max(hi[6],1-lo[6],hi[7],1-lo[7])>.5+(px2>60?.035:.07)
   if(mat.kind===KIND.mask&&mat.pic)need=true;if(px2<(k.tiny||2.5))need=false
   const v=[0,1,2].map(j=>(M.col[I[0]*3+j]+M.col[I[1]*3+j]+M.col[I[2]*3+j])/3);t.tone[q]=[mean[0]*v[0],mean[1]*v[1],mean[2]*v[2],mean[3],rough,metal]
   if(need){t.pict[q]=1;const cls=Math.round(Math.log2(Math.max(40,Math.min(k.capOf?.(mat)||k.cap||900,own*(k.sharper?.(mat)||1))))*2),key=list.indexOf(t)+'|'+M.m[I[0]]+'|'+cls;let g=groups.get(key);if(!g)groups.set(key,g={t,mat,px:2**(cls/2),tris:[]});g.tris.push(q)}}
  t.out={}}
 const G=[...groups.values()];if(!G.length)return null
 let s=k.scale0||1,atlas;for(let run=0;;run++){atlas?.delete?.();atlas=new watlas.Atlas()
  for(const g of G){const {M}=g.t,map=new Map(),own=[],ix=[];for(const q of g.tris)for(let j=0;j<3;j++){const v=M.ix[q*3+j];if(!map.has(v)){map.set(v,own.length);own.push(v)}ix.push(map.get(v))}g.own=own;const px=g.px*s,P=new Float32Array(own.length*3),U=new Float32Array(own.length*2),N=new Float32Array(own.length*3);own.forEach((v,i)=>{for(let c=0;c<3;c++){P[i*3+c]=M.pos[v*3+c]*px;N[i*3+c]=M.nor[v*3+c]}U[i*2]=M.uv[v*2];U[i*2+1]=M.uv[v*2+1]})
   atlas.addMesh({vertexPositionData:P,vertexCount:own.length,vertexPositionStride:12,vertexUvData:U,vertexUvStride:8,vertexNormalData:N,vertexNormalStride:12,indexData:Uint32Array.from(ix),indexCount:ix.length})}
  atlas.generate({useInputMeshUvs:true,maxIterations:1},{padding:3,resolution:0,texelsPerUnit:1,bilinear:true,blockAlign:false,rotateCharts:true,rotateChartsToAxis:false,bruteForce:false})
  const big=Math.max(atlas.width,atlas.height);say('  page try',run,'scale',s.toFixed(3),atlas.width+'x'+atlas.height,'charts',atlas.chartCount,'pages',atlas.atlasCount);if(big<=S&&atlas.atlasCount===1)break;if(run>9)throw Error('does not fit');s*=Math.min(.97,S/big*1.01)}
 const W=S,H=S,C=new Float32Array(W*H*3),A=new Float32Array(W*H).fill(1),m=new Uint8Array(W*H),h=S/2,D=new Uint8Array(h*h*4),dm=new Uint8Array(h*h);for(let i=0;i<h*h;i++){D[i*4]=D[i*4+1]=128;D[i*4+2]=153;D[i*4+3]=0}let fine=false
 G.forEach((g,n)=>{const q=atlas.getMesh(n),cnt=q.indexCount,ix=new Uint32Array(cnt);q.getIndexArray(ix);const V=Array.from({length:q.vertexCount},(_,i)=>q.getVertex(i)),{M}=g.t,{mat}=g,big=Math.max(...[mat.pic,mat.mrm,mat.nrm].filter(Boolean).map(p=>p.l[0].w*p.l[0].h)),detail=!!(mat.mrm||mat.nrm);g.uv=new Float32Array(cnt*2);g.at=new Uint32Array(cnt);g.lost=new Set()
  for(let i=0;i<cnt;i+=3){const v=[0,1,2].map(j=>V[ix[i+j]]),o=v.map(e=>g.own[e.xref]);if(v[0].atlasIndex<0){g.lost.add(i/3);continue}const p=v.map(e=>[e.uv[0],e.uv[1]]),U=o.map(e=>[M.uv[e*2],M.uv[e*2+1]]),du=(U[1][0]-U[0][0])*(U[2][1]-U[0][1])-(U[2][0]-U[0][0])*(U[1][1]-U[0][1]),dp=(p[1][0]-p[0][0])*(p[2][1]-p[0][1])-(p[2][0]-p[0][0])*(p[1][1]-p[0][1]),lod=Math.max(0,.5*Math.log2(Math.max(1e-6,Math.abs(du)*big/Math.max(1e-6,Math.abs(dp))))-.3)
   for(let j=0;j<3;j++){g.uv[(i+j)*2]=p[j][0]/W;g.uv[(i+j)*2+1]=p[j][1]/H;g.at[i+j]=o[j]}
   tri(W,H,...p,2.2,(x,y,a,b,c,inside,ra,rb,rc)=>{const z=y*W+x;if(m[z]===2||m[z]===1&&!inside)return;const e=mat.pic?seen(mat,U[0][0]*ra+U[1][0]*rb+U[2][0]*rc,U[0][1]*ra+U[1][1]*rb+U[2][1]*rc,lod):[mat.f[0],mat.f[1],mat.f[2],1];C[z*3]=e[0];C[z*3+1]=e[1];C[z*3+2]=e[2];A[z]=e[3];m[z]=inside?2:1})
   {fine||=detail;// the way a dent leans is told along the picture: it turns with the picture's new place
    const det=du||1e-12,xx=((p[1][0]-p[0][0])*(U[2][1]-U[0][1])-(p[2][0]-p[0][0])*(U[1][1]-U[0][1]))/det,xy=((p[2][0]-p[0][0])*(U[1][0]-U[0][0])-(p[1][0]-p[0][0])*(U[2][0]-U[0][0]))/det,yx=((p[1][1]-p[0][1])*(U[2][1]-U[0][1])-(p[2][1]-p[0][1])*(U[1][1]-U[0][1]))/det,yy=((p[2][1]-p[0][1])*(U[1][0]-U[0][0])-(p[1][1]-p[0][1])*(U[2][0]-U[0][0]))/det,lx=Math.hypot(xx,yx)||1,ly=Math.hypot(xy,yy)||1,p2=p.map(e=>[e[0]/2,e[1]/2])
    tri(h,h,...p2,1.6,(x,y,a,b,c,inside,ra,rb,rc)=>{const z=y*h+x;if(dm[z]===2||dm[z]===1&&!inside)return;const u=U[0][0]*ra+U[1][0]*rb+U[2][0]*rc,v=U[0][1]*ra+U[1][1]*rb+U[2][1]*rc,w=mat.mrm?mat.mrm.at(u,v,lod+1):null,e=mat.nrm?mat.nrm.at(u,v,lod+.6):null;let nx=0,ny=0;if(e){const a=(e[0]*2-1)*mat.nup,b=-(e[1]*2-1)*mat.nup;nx=a*xx/lx+b*xy/ly;ny=a*yx/lx+b*yy/ly}D[z*4]=Math.max(0,Math.min(255,Math.round(nx*127+128)));D[z*4+1]=Math.max(0,Math.min(255,Math.round(ny*127+128)));D[z*4+2]=Math.round(255*Math.max(.04,Math.min(1,w?w[1]*mat.mrf[0]:mat.rough)));D[z*4+3]=Math.round(255*Math.max(0,Math.min(1,w?w[2]*mat.mrf[1]:mat.metal)));dm[z]=inside?2:1})}}
 })
 let used=0;for(const v of m)used+=v?1:0;fill(C,m.map(v=>v?1:0),W,H);{const d=new Float32Array(h*h*3),e=new Float32Array(h*h*3),k1=dm.map(v=>v?1:0),k2=k1.slice();for(let i=0;i<h*h;i++){d[i*3]=D[i*4];d[i*3+1]=D[i*4+1];d[i*3+2]=D[i*4+2];e[i*3]=D[i*4+3]}fill(d,k1,h,h);fill(e,k2,h,h);for(let i=0;i<h*h;i++){for(let j=0;j<3;j++)D[i*4+j]=Math.round(d[i*3+j]);D[i*4+3]=Math.round(e[i*3])}}
 return {S,C,A,D,h,G,fine,scale:s,used:used/(W*H)}}
// ---- points as the game reads them (fleetfile.mjs packs them): position, direction, place in the picture, tone with ao, what it is
function points(t,ao,pg,want){const {M,mats}=t,P=[],N=[],U=[],T=[],K=[],ix=[],key=new Map(),n=M.ix.length/3,pic=new Map()
 if(pg)for(const g of pg.G)if(g.t===t)g.tris.forEach((q,i)=>{if(!g.lost.has(i))pic.set(q,[g,i])})
 for(let q=0;q<n;q++){const mat=mats[M.m[M.ix[q*3]]];if(!want(mat))continue;const e=pic.get(q),c=t.tone[q]
  const flatMask=mat.kind===KIND.mask&&!e,kd=flatMask?(c[3]>.4?KIND.paint:KIND.plain):mat.kind,full1=Math.min(1,c[3]),tn=flatMask&&c[3]>.4?[full1,full1,full1]:c
  for(let j=0;j<3;j++){const v=M.ix[q*3+j],uv=e?[e[0].uv[(e[1]*3+j)*2],e[0].uv[(e[1]*3+j)*2+1]]:[0,0],vv=e?e[0].at[e[1]*3+j]:v,tone=e?[M.col[vv*3],M.col[vv*3+1],M.col[vv*3+2]]:tn.slice(0,3)
   const k=[kd+(e?64:0),Math.round(255*Math.max(.04,Math.min(1,kd===KIND.paint?t.k.gloss??.22:mat.kind===KIND.glass||mat.kind===KIND.cover?.05:c[4]))),Math.round(255*Math.max(0,Math.min(1,kd===KIND.paint||through(mat)?0:c[5]))),Math.round(255*Math.max(0,Math.min(1,e||flatMask?1:c[3])))],s=vv+'|'+uv[0].toFixed(5)+','+uv[1].toFixed(5)+'|'+tone.map(x=>Math.round(Math.sqrt(Math.max(0,x))*255)).join()+'|'+k.join()
   let o=key.get(s);if(o===undefined){o=P.length/3;key.set(s,o);for(let a=0;a<3;a++){P.push(M.pos[vv*3+a]);N.push(M.nor[vv*3+a])}U.push(...uv);T.push(...tone.map(x=>Math.sqrt(Math.max(0,Math.min(1,x)))),ao[vv]);K.push(...k)}ix.push(o)}}
 return {pos:Float32Array.from(P),nor:Float32Array.from(N),uv:Float32Array.from(U),tone:Float32Array.from(T),make:Uint8Array.from(K),ix:Uint32Array.from(ix)}}
export {pages,skyOf,savePages,flat,depths,through}
const disc=(x,y,z,r,lo=0,n=20)=>{const l=[];for(let i=0;i<n;i++){const a=i/n*Math.PI*2,b=(i+1)/n*Math.PI*2;const h=v=>Math.max(lo,v);l.push([[x,h(y),z],[x,h(y+Math.cos(a)*r),z+Math.sin(a)*r],[x,h(y+Math.cos(b)*r),z+Math.sin(b)*r]])}return l}
// the car on its axles, its wheel apart: shared with the light versions
// A wheel that is steered or leans in its file would wobble as it turns.  It stands upright where its tread takes up the least room across the car
function straighten(parts){const P=[];let R=0;for(const p of parts)for(let i=0;i<p.pos.length;i+=3)R=Math.max(R,Math.hypot(p.pos[i],p.pos[i+1],p.pos[i+2]))
 for(const p of parts)for(let i=0;i<p.pos.length;i+=3)if(Math.hypot(p.pos[i],p.pos[i+1],p.pos[i+2])>R*.9)P.push(p.pos[i],p.pos[i+1],p.pos[i+2])
 // yaw a, then lean b
 const across=(a,b)=>{const ca=Math.cos(a),sa=Math.sin(a),cb=Math.cos(b),sb=Math.sin(b);let lo=9,hi=-9;for(let i=0;i<P.length;i+=3){const x=(P[i]*ca+P[i+2]*sa)*cb+P[i+1]*sb;if(x<lo)lo=x;if(x>hi)hi=x}return hi-lo}
 let a=0,b=0,w=across(0,0);const first=w;for(let step=.12;step>.0008;step*=.6)for(let go=true;go;){go=false;for(const [i,j]of[[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]]){const v=across(a+i*step,b+j*step);if(v<w-1e-6){w=v;a+=i*step;b+=j*step;go=true;break}}}
 if(Math.hypot(a,b)<.012||w>first*.96)return
 const ca=Math.cos(a),sa=Math.sin(a),cb=Math.cos(b),sb=Math.sin(b),turn=v=>{for(let i=0;i<v.length;i+=3){const x=v[i]*ca+v[i+2]*sa,z=v[i+2]*ca-v[i]*sa,y=v[i+1];v[i]=x*cb+y*sb;v[i+1]=y*cb-x*sb;v[i+2]=z}};for(const p of parts){turn(p.pos);turn(p.nor)}
 console.log('  wheel straightened: yaw',(a*57.3).toFixed(1),'lean',(b*57.3).toFixed(1),'degrees, tread',first.toFixed(3),'->',w.toFixed(3))}
export async function stand(k){const {parts,hit,from,plates}=await load(k),w=wheels(k,parts,hit);settle(k,w,plates)
 const pick=k.pick??w.drums.map((d,i)=>[(d.z<0?1.5:1)*(w.sets[i].length?1:0)*(d.x>0?1.01:1),i]).sort((a,b)=>b[0]-a[0])[0][1],d=w.drums[pick],flip=d.x<0?-1:1,xm=(d.box[0]+d.box[3])/2
 const wheel=w.sets[pick].map(p=>({...p,pos:p.pos.map((v,i)=>i%3===0?(v-xm)*flip:i%3===1?v-d.y:(v-d.z)*flip),nor:p.nor.map((v,i)=>i%3===1?v:v*flip)}));straighten(wheel);return {hit,from,w,wheel,d,plates,base:w.zr-w.zf}}
// the inner face of a wheel: dark, whatever its picture says there
function backs(parts){let x0=1e9,x1=-1e9;for(const p of parts)for(let i=0;i<p.pos.length;i+=3){x0=Math.min(x0,p.pos[i]);x1=Math.max(x1,p.pos[i])}const lim=x0+(x1-x0)*.3,dark={name:'inside',mode:'OPAQUE',f:[.02,.02,.021,1],rough:.9,metal:0,pic:null,mrm:null,nrm:null,kind:0}
 return parts.flatMap(p=>{const is=i=>{const [a,b,c]=[p.ix[i*3]*3,p.ix[i*3+1]*3,p.ix[i*3+2]*3],P=p.pos,ux=P[b]-P[a],uy=P[b+1]-P[a+1],uz=P[b+2]-P[a+2],vx=P[c]-P[a],vy=P[c+1]-P[a+1],vz=P[c+2]-P[a+2],gx=uy*vz-uz*vy,l=Math.hypot(gx,uz*vx-ux*vz,ux*vy-uy*vx)||1;return gx/l<-.4&&(P[a]+P[b]+P[c])/3<lim};const a=keep(p,i=>!is(i)),b=keep(p,is);return [a,b&&{...b,mat:dark,col:new Float32Array(b.col.length).fill(1)}].filter(Boolean)})}
async function build(k){
 const {hit,from,w,wheel,d,base,plates:tags}=await stand(k);say(k.id,from|0,'triangles, wheels at',w.drums.map((d,i)=>`${d.x.toFixed(2)},${d.z.toFixed(2)} r ${(d.h/2).toFixed(3)} n ${w.sets[i].reduce((s,p)=>s+p.ix.length/3,0)}`).join(' | '))
 const S=sorted(k,w.body,hit,{full:true}),Sw=sorted({...k,zones:[],head:null,tail:null,left:null,right:null,signal:null,cover:null,paint:k.rimPaint||null,mask:null,glass:null,noGlass:true},wheel,hit);if(k.look)for(const m of[...S.mats,...Sw.mats])m.look=k.look(m)
 // what the wheels hide: a dark plate inside each arch (only for the eye that looks for hidden things, and drawn too)
 const plates=k.noPlates?[]:w.drums.map(d=>disc(Math.sign(d.x)*Math.max(.2,Math.abs(d.x>0?d.lo-.03:d.hi+.03)),d.y+.03,d.z,d.h/2*1.12,k.archLow??.2)),solid=plates.flat()
 const body=visible(S.parts,{extra:solid.flat(),need:k.need??(S.parts.reduce((s,p)=>s+p.ix.length/3,0)<170000?1:2)}),n1=body.reduce((s,p)=>s+p.ix.length/3,0)
 const wv=[[1,.01,.01]];for(const e of[72,45,18,-8])for(let i=0;i<14;i++){const a=(i+(e>30?.5:0))/14*Math.PI*2,c=Math.cos(e*Math.PI/180);wv.push([Math.sin(e*Math.PI/180),Math.cos(a)*c,Math.sin(a)*c])}
 const rim=backs(visible(Sw.parts,{eyes:wv,px:520,need:2})),n2=rim.reduce((s,p)=>s+p.ix.length/3,0);say(k.id,'seen from outside',n1|0,'+ wheel',n2|0)
 const E=[[.0003],[.0006],[.001],[.0015],[.0022],[.0022,['Prune']],[.0035,['Prune']],[.005,['Prune']],[.004,['Prune','Permissive']],[.006,['Prune','Permissive']],[.009,['Prune','Permissive']]],bw=weld(body),ww=weld(rim)
 const tw={k,M:thin(ww.M,ww.mats,k.wheelFull||9000,[...E,[.012,['Prune','Permissive']],[.018,['Prune','Permissive']],[.026,['Prune','Permissive']]]),mats:ww.mats},tb={k,M:thin(bw.M,bw.mats,k.full||150000,E),mats:bw.mats};say(k.id,'thinned',tb.M.ix.length/3,'+ wheel',tw.M.ix.length/3)
 // small: the same car for a weak phone
 const [aoB]=skyOf([tb.M],[tb],solid),aoW=new Float32Array(tw.M.pos.length/3).fill(1);{// a wheel turns: its darkness depends only on how deep it lies behind the face of the tyre
  let x1=-1e9;for(let i=0;i<tw.M.pos.length;i+=3)x1=Math.max(x1,tw.M.pos[i]);for(let i=0;i<aoW.length;i++){const deep=x1-tw.M.pos[i*3];aoW[i]=1-.6*Math.min(1,Math.max(0,(deep-.03)/.12))}}
 const pg=pages(k,[tb,tw]);say(k.id,'page',pg?`${(pg.used*100).toFixed(0)} % used, scale ${pg.scale.toFixed(2)}, second page ${pg.fine}`:'none')
 const out={body:points(tb,aoB,pg,m=>!through(m)),glass:points(tb,aoB,pg,through),wheel:points(tw,aoW,pg,()=>true)}
 // the plates themselves
 {const b=out.body,P=[...b.pos],N=[...b.nor],U=[...b.uv],T=[...b.tone],K=[...b.make],ix=[...b.ix];for(const t of solid){const s=Math.sign(t[0][0]);for(const p of t){ix.push(P.length/3);P.push(...p);N.push(s,0,0);U.push(0,0);T.push(.09,.09,.09,.3);K.push(0,235,0,255)}}out.body={pos:Float32Array.from(P),nor:Float32Array.from(N),uv:Float32Array.from(U),tone:Float32Array.from(T),make:Uint8Array.from(K),ix:Uint32Array.from(ix)}}
 for(const t of tags){const q=plateMesh(t),b=out.body,o=b.pos.length/3,n=q.face.length;out.body={pos:Float32Array.from([...b.pos,...q.P]),nor:Float32Array.from([...b.nor,...q.N]),uv:Float32Array.from([...b.uv,...q.U]),tone:Float32Array.from([...b.tone,...q.face.flatMap(f=>f?[1,1,1,1]:[.5,.5,.5,.8])]),make:Uint8Array.from([...b.make,...q.face.flatMap(f=>f?[KIND.plate,110,0,255]:[0,120,0,255])]),ix:Uint32Array.from([...b.ix,...q.ix.map(i=>i+o)])}}
 save(k,out,pg,measure(k,S.parts,w,base));say(k.id,'full: body',out.body.ix.length/3,'glass',out.glass.ix.length/3,'wheel',out.wheel.ix.length/3,'points',out.body.pos.length/3,out.glass.pos.length/3,out.wheel.pos.length/3);return pg&&savePages(k,pg)}
function save(k,out,pg,info){const head={id:k.id,info,picture:!!pg,fine:!!pg?.fine,parts:{}},bufs=[];let at=0;for(const n in out){const h=head.parts[n]={};for(const a of['pos','nor','uv','tone','make','ix']){const v=out[n][a],b=Buffer.from(v.buffer,v.byteOffset,v.byteLength);h[a]=[at,v.length];const pad=(4-b.length%4)%4;bufs.push(b,Buffer.alloc(pad));at+=b.length+pad}}fs.writeFileSync(OUT+k.id+'.bin',Buffer.concat(bufs));fs.writeFileSync(OUT+k.id+'.json',JSON.stringify(head))}
async function savePages(k,{S,C,A,D,h}){const c=Buffer.alloc(S*S*3),a=Buffer.alloc(S*S);for(let i=0;i<S*S;i++){for(let j=0;j<3;j++)c[i*3+j]=Math.round(enc(Math.max(0,Math.min(1,C[i*3+j])))*255);a[i]=Math.round(Math.max(0,Math.min(1,A[i]))*255)}
 await Promise.all([sharp(c,{raw:{width:S,height:S,channels:3}}).png({compressionLevel:4}).toFile(OUT+k.id+'_c.png'),sharp(a,{raw:{width:S,height:S,channels:1}}).png({compressionLevel:4}).toFile(OUT+k.id+'_a.png'),sharp(Buffer.from(D.buffer),{raw:{width:h,height:h,channels:4}}).removeAlpha().png({compressionLevel:4}).toFile(OUT+k.id+'_d.png'),sharp(Buffer.from(D.buffer),{raw:{width:h,height:h,channels:4}}).extractChannel(3).png({compressionLevel:4}).toFile(OUT+k.id+'_m.png')])}
if(process.argv[1]?.endsWith('fleetfull.mjs'))for(const id of process.argv.slice(2)){const k=FLEET.find(k=>k.id===id);if(!k){console.log('unknown',id);continue}try{await build(k)}catch(e){console.log('FAILED',id,e.stack.slice(0,900));process.exitCode=1}}
