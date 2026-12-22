// The lighter versions of a car: a closed skin round the real one, and the real one photographed onto it.
// 1. photos(): the car from about 85 sides, how deep and which triangle.  2. field(): a grid of 2.5 cm; what no photo looks through is inside, how far = depth of the nearest visible face
// 3. net(): the skin of that solid (surface nets).  4. level(): the skin cut down, laid flat, and every point of its picture looked up in the photo that sees it straightest
import {cut,tri,fill} from './kitlib.mjs'
import {MeshoptSimplifier} from 'file:///D:/Projects/_lod-tools/node_modules/meshoptimizer/index.js'
const watlas=await import('file:///D:/Projects/_shibuya/npm/node_modules/watlas/dist/watlas.js');await watlas.Initialize()
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],unit=a=>{const l=Math.hypot(...a)||1;return a.map(v=>v/l)}
export const ROUND=(()=>{const l=[],add=(e,n,o=0)=>{for(let i=0;i<n;i++){const a=(i+o)/n*Math.PI*2,c=Math.cos(e*Math.PI/180);l.push([Math.sin(a)*c,Math.sin(e*Math.PI/180),Math.cos(a)*c])}};add(1,20);add(18,18,.5);add(40,16);add(64,8,.5);add(-12,12,.5);add(-40,8);l.push([.01,1,.01],[.01,-1,.01]);return l})()
export function photos(P,ix,{dirs=ROUND,px=120,solid=[]}={}){
 const N=P.length/3,n=ix.length/3,X=new Float32Array(N),Y=new Float32Array(N),Q=new Float32Array(N)
 return dirs.map(d=>{const D=unit(d),U=unit(cross(Math.abs(D[1])>.97?[0,0,1]:[0,1,0],D)),V=cross(D,U);let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9
  for(let i=0;i<N;i++){const a=P[i*3],b=P[i*3+1],c=P[i*3+2],x=X[i]=(U[0]*a+U[1]*b+U[2]*c)*px,y=Y[i]=(V[0]*a+V[1]*b+V[2]*c)*px;Q[i]=D[0]*a+D[1]*b+D[2]*c;if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y}
  x0-=2;y0-=2;const W=Math.ceil(x1-x0)+3,H=Math.ceil(y1-y0)+3,Z=new Float32Array(W*H).fill(-1e9),I=new Int32Array(W*H).fill(-1)
  const draw=(ax,ay,az,bx,by,bz,cx,cy,cz,id)=>{const D2=(bx-ax)*(cy-ay)-(cx-ax)*(by-ay);if(Math.abs(D2)<1e-6)return;const l=Math.max(0,Math.floor(Math.min(ax,bx,cx)-.5)),r=Math.min(W-1,Math.ceil(Math.max(ax,bx,cx)-.5)),t=Math.max(0,Math.floor(Math.min(ay,by,cy)-.5)),u=Math.min(H-1,Math.ceil(Math.max(ay,by,cy)-.5))
   for(let y=t;y<=u;y++)for(let x=l;x<=r;x++){const q=x+.5,w=y+.5,a=((bx-q)*(cy-w)-(cx-q)*(by-w))/D2;if(a<-1e-4)continue;const b=((cx-q)*(ay-w)-(ax-q)*(cy-w))/D2;if(b<-1e-4)continue;const c=1-a-b;if(c<-1e-4)continue;const z=a*az+b*bz+c*cz,o=y*W+x;if(z>Z[o]){Z[o]=z;I[o]=id}}}
  for(let i=0;i<n;i++){const a=ix[i*3],b=ix[i*3+1],c=ix[i*3+2];draw(X[a]-x0,Y[a]-y0,Q[a],X[b]-x0,Y[b]-y0,Q[b],X[c]-x0,Y[c]-y0,Q[c],i)}
  for(const t of solid){const q=t.map(p=>[(U[0]*p[0]+U[1]*p[1]+U[2]*p[2])*px-x0,(V[0]*p[0]+V[1]*p[1]+V[2]*p[2])*px-y0,D[0]*p[0]+D[1]*p[1]+D[2]*p[2]]);draw(...q[0],...q[1],...q[2],-2)}
  return {D,U,V,x0,y0,W,H,Z,I,px}})}
// a depth photo without its narrow cracks (panel gaps, places between two triangles): highest of the neighbours, then lowest of those
function closed(Z,W,H,r){const run=(A,f)=>{const B=new Float32Array(W*H),C=new Float32Array(W*H);for(let y=0;y<H;y++)for(let x=0;x<W;x++){let v=A[y*W+x];for(let d=Math.max(0,x-r);d<=Math.min(W-1,x+r);d++)v=f(v,A[y*W+d]);B[y*W+x]=v}for(let y=0;y<H;y++)for(let x=0;x<W;x++){let v=B[y*W+x];for(let d=Math.max(0,y-r);d<=Math.min(H-1,y+r);d++)v=f(v,B[d*W+x]);C[y*W+x]=v}return C};return run(run(Z,(a,b)=>a>b?a:b),(a,b)=>a<b?a:b)}
// how far inside (+) or outside (-) every point of a grid is.  Outside only where two photos say so
export function field(F,box,h,gap=3){
 const n=[0,1,2].map(c=>Math.ceil((box[c+3]-box[c])/h)+5),o=[0,1,2].map(c=>box[c]-2*h),[nx,ny,nz]=n,ins=new Float32Array(nx*ny*nz).fill(1e9),out=new Float32Array(nx*ny*nz).fill(1e9),votes=new Uint8Array(nx*ny*nz)
 for(const f of F){const {D,U,V,W,H,px}=f,Z=closed(f.Z,W,H,gap),T=new Float32Array(W*H);for(let y=1;y<H-1;y++)for(let x=1;x<W-1;x++){const i=y*W+x;T[i]=Math.min(.05,.75*Math.max(Math.abs(Z[i+1]-Z[i-1])/2,Math.abs(Z[i+W]-Z[i-W])/2))}
  for(let k=0;k<nz;k++)for(let j=0;j<ny;j++){const a=o[1]+j*h,b=o[2]+k*h;let x=(U[0]*o[0]+U[1]*a+U[2]*b)*px-f.x0,y=(V[0]*o[0]+V[1]*a+V[2]*b)*px-f.y0,z=D[0]*o[0]+D[1]*a+D[2]*b;const dx=U[0]*h*px,dy=V[0]*h*px,dz=D[0]*h;let q=(k*ny+j)*nx
   for(let i=0;i<nx;i++,q++,x+=dx,y+=dy,z+=dz){const X=x|0,Y=y|0;if(x<0||y<0||X>=W||Y>=H){votes[q]=Math.min(9,votes[q]+1);if(out[q]>1)out[q]=1;continue}const p=Y*W+X;if(Z[p]<-1e8){votes[q]=Math.min(9,votes[q]+1);if(out[q]>1)out[q]=1;continue}const d=Z[p]-z;if(d<-T[p]-1e-3){votes[q]=Math.min(9,votes[q]+1);if(-d<out[q])out[q]=-d}else{const e=d>0?d:0;if(e<ins[q])ins[q]=e}}}}
 const s=new Float32Array(ins.length);for(let i=0;i<s.length;i++)s[i]=votes[i]>1?-Math.min(out[i],2*h):Math.max(1e-4,Math.min(ins[i],2*h))
 tight(s,nx,ny,nz,h);return {s,n,o,h}}
// Outside is only what the open air reaches through places wider than about 2 grid steps each way: the air is flooded round a solid that is one step fatter, then given that step back.
function tight(s,nx,ny,nz,h){const N=s.length,fat=new Uint8Array(N),air=new Uint8Array(N),st=[],step=[1,-1,nx,-nx,nx*ny,-nx*ny]
 for(let k=1;k<nz-1;k++)for(let j=1;j<ny-1;j++)for(let i=1;i<nx-1;i++){const q=(k*ny+j)*nx+i;if(s[q]>0){fat[q]=1;for(const d of step)fat[q+d]=1}}
 st.push(0);air[0]=1;while(st.length){const q=st.pop(),i=q%nx,j=((q/nx)|0)%ny,k=(q/(nx*ny))|0;for(const [d,ok]of[[1,i<nx-1],[-1,i>0],[nx,j<ny-1],[-nx,j>0],[nx*ny,k<nz-1],[-nx*ny,k>0]]){const r=q+d;if(ok&&!air[r]&&!fat[r]){air[r]=1;st.push(r)}}}
 const back=air.slice();for(let q=0;q<N;q++)if(air[q])for(const d of step){const r=q+d;if(r>=0&&r<N&&s[r]<=0)back[r]=1}
 for(let q=0;q<N;q++)if(s[q]<=0&&!back[q])s[q]=h*.5}
// the skin
export function net({s,n:[nx,ny,nz],o,h}){
 const at=new Int32Array(nx*ny*nz).fill(-1),P=[],ix=[],C=[[0,0,0],[1,0,0],[0,1,0],[1,1,0],[0,0,1],[1,0,1],[0,1,1],[1,1,1]],E=[[0,1],[2,3],[4,5],[6,7],[0,2],[1,3],[4,6],[5,7],[0,4],[1,5],[2,6],[3,7]],id=(i,j,k)=>(k*ny+j)*nx+i,v=new Float32Array(8)
 for(let k=0;k<nz-1;k++)for(let j=0;j<ny-1;j++)for(let i=0;i<nx-1;i++){let m=0;for(let c=0;c<8;c++){v[c]=s[id(i+C[c][0],j+C[c][1],k+C[c][2])];if(v[c]>0)m|=1<<c}if(m===0||m===255)continue;let x=0,y=0,z=0,q=0;for(const [a,b]of E){if(v[a]>0===v[b]>0)continue;const t=v[a]/(v[a]-v[b]);x+=C[a][0]+(C[b][0]-C[a][0])*t;y+=C[a][1]+(C[b][1]-C[a][1])*t;z+=C[a][2]+(C[b][2]-C[a][2])*t;q++}at[id(i,j,k)]=P.length/3;P.push(o[0]+(i+x/q)*h,o[1]+(j+y/q)*h,o[2]+(k+z/q)*h)}
 const quad=(a,b,c,d,f)=>{if(a<0||b<0||c<0||d<0)return;f?ix.push(a,b,c,a,c,d):ix.push(a,c,b,a,d,c)}
 for(let k=1;k<nz-1;k++)for(let j=1;j<ny-1;j++)for(let i=1;i<nx-1;i++){const a=s[id(i,j,k)]>0;if(a!==s[id(i+1,j,k)]>0)quad(at[id(i,j-1,k-1)],at[id(i,j,k-1)],at[id(i,j,k)],at[id(i,j-1,k)],a);if(a!==s[id(i,j+1,k)]>0)quad(at[id(i-1,j,k-1)],at[id(i-1,j,k)],at[id(i,j,k)],at[id(i,j,k-1)],a);if(a!==s[id(i,j,k+1)]>0)quad(at[id(i-1,j-1,k)],at[id(i,j-1,k)],at[id(i,j,k)],at[id(i-1,j,k)],a)}
 const pos=Float32Array.from(P),I=Uint32Array.from(ix);return {pos,ix:I,nor:normals(pos,I)}}
export function normals(P,ix){const N=new Float32Array(P.length);for(let i=0;i<ix.length;i+=3){const [a,b,c]=[ix[i]*3,ix[i+1]*3,ix[i+2]*3],w=cross([P[b]-P[a],P[b+1]-P[a+1],P[b+2]-P[a+2]],[P[c]-P[a],P[c+1]-P[a+1],P[c+2]-P[a+2]]);for(const q of[a,b,c])for(let j=0;j<3;j++)N[q+j]+=w[j]}for(let i=0;i<N.length;i+=3){const l=Math.hypot(N[i],N[i+1],N[i+2])||1;N[i]/=l;N[i+1]/=l;N[i+2]/=l}return N}
// the photo that sees this point straightest: which triangle, where in it, how much deeper it lies
export function finder(F,P,ix,reach=.06){const R=12,best=new Map(),order=n=>{const m=Math.max(Math.abs(n[0]),Math.abs(n[1]),Math.abs(n[2]))||1,a=Math.round(n[0]/m*R),b=Math.round(n[1]/m*R),c=Math.round(n[2]/m*R),key=(a+R)*676+(b+R)*26+c+R;let l=best.get(key);if(!l){const q=unit([a,b,c]);l=F.map((f,i)=>[f.D[0]*q[0]+f.D[1]*q[1]+f.D[2]*q[2],i]).filter(v=>v[0]>.25).sort((a,b)=>b[0]-a[0]).slice(0,12).map(v=>v[1]);best.set(key,l)}return l}
 return (p,n)=>{const l=order(n)
 for(let q=0;q<l.length;q++){const f=F[l[q]],x=(f.U[0]*p[0]+f.U[1]*p[1]+f.U[2]*p[2])*f.px-f.x0,y=(f.V[0]*p[0]+f.V[1]*p[1]+f.V[2]*p[2])*f.px-f.y0,X=x|0,Y=y|0;if(x<0||y<0||X>=f.W||Y>=f.H)continue;const o=Y*f.W+X,t=f.I[o],d=f.D[0]*p[0]+f.D[1]*p[1]+f.D[2]*p[2]-f.Z[o];if(t===-1||Math.abs(d)>reach)continue;if(t===-2)return {t,deep:d}
  const {U,V}=f,v0=ix[t*3]*3,v1=ix[t*3+1]*3,v2=ix[t*3+2]*3,k=f.px,ax=(U[0]*P[v0]+U[1]*P[v0+1]+U[2]*P[v0+2])*k-f.x0,ay=(V[0]*P[v0]+V[1]*P[v0+1]+V[2]*P[v0+2])*k-f.y0,bx=(U[0]*P[v1]+U[1]*P[v1+1]+U[2]*P[v1+2])*k-f.x0,by=(V[0]*P[v1]+V[1]*P[v1+1]+V[2]*P[v1+2])*k-f.y0,cx=(U[0]*P[v2]+U[1]*P[v2+1]+U[2]*P[v2+2])*k-f.x0,cy=(V[0]*P[v2]+V[1]*P[v2+1]+V[2]*P[v2+2])*k-f.y0,D2=(bx-ax)*(cy-ay)-(cx-ax)*(by-ay);let a=1/3,b=1/3;if(Math.abs(D2)>1e-6){a=((bx-x)*(cy-y)-(cx-x)*(by-y))/D2;b=((cx-x)*(ay-y)-(ax-x)*(cy-y))/D2}
  a=Math.max(0,Math.min(1,a));b=Math.max(0,Math.min(1-a,b));return {t,a,b,c:1-a-b,deep:d}}
 return null}}
// kinds of the skin: what each of its small triangles shows (kindOf: triangle of the car -> kind or 0), spots smoothed away
export function areas(M,find,kindOf){
 const n=M.ix.length/3,g=new Uint8Array(n);for(let i=0;i<n;i++){const [a,b,c]=[0,1,2].map(j=>M.ix[i*3+j]*3),p=[0,1,2].map(j=>(M.pos[a+j]+M.pos[b+j]+M.pos[c+j])/3),m=unit([0,1,2].map(j=>M.nor[a+j]+M.nor[b+j]+M.nor[c+j])),r=find(p,m);g[i]=r&&r.t>=0?kindOf(r.t):0}
 const edge=new Map(),near=Array.from({length:n},()=>[]);for(let i=0;i<n;i++)for(let j=0;j<3;j++){const a=M.ix[i*3+j],b=M.ix[i*3+(j+1)%3],k=a<b?a*1e7+b:b*1e7+a,o=edge.get(k);if(o===undefined)edge.set(k,i);else{near[i].push(o);near[o].push(i)}}
 for(let r=0;r<6;r++){const was=g.slice();let m=0;for(let i=0;i<n;i++){const c={};for(const o of near[i])c[was[o]]=(c[was[o]]||0)+1;for(const k in c)if(+k!==was[i]&&c[k]>=2){g[i]=+k;m++}}if(!m)break}
 return g}
// one level: at most about n triangles, px points a metre in its picture.  group: kind of each small triangle.  shade(find result, p) -> [r,g,b,a] linear
const TIME=process.env.TIME?(t=>(...a)=>console.log('   ',((Date.now()-t)/1000).toFixed(1),...a))(Date.now()):()=>{}
function lean(W,n,max){let best=W.ix;const N=W.pos.length/3,A=W.nor,w=[.05,.05,.05],go=(e,flags)=>{if(best.length/3<=n*1.05)return;const [ix]=MeshoptSimplifier.simplifyWithAttributes(best,W.pos,3,A,3,w,null,Math.floor(n)*3,e,flags);if(ix.length>=12&&ix.length<best.length)best=ix};go(max*.25,[]);go(max*.5,['Prune']);go(max,['Prune']);go(max*2,['Prune']);const map=new Int32Array(N).fill(-1);let q=0;const ix=best.map(i=>map[i]<0?(map[i]=q++):map[i]),o={pos:new Float32Array(q*3),nor:new Float32Array(q*3),m:new Float32Array(q),ix};for(let i=0;i<N;i++)if(map[i]>=0){for(let c=0;c<3;c++){o.pos[map[i]*3+c]=W.pos[i*3+c];o.nor[map[i]*3+c]=W.nor[i*3+c]}o.m[map[i]]=W.m[i]}return o}
export function level(M,group,n,px,find,shade,{max=.03}={}){
 const key=new Map(),pos=[],nor=[],m=[],ix=new Uint32Array(M.ix.length);for(let i=0;i<M.ix.length;i++){const v=M.ix[i],g=group[(i/3)|0],k=v*16+g;let j=key.get(k);if(j===undefined){j=m.length;key.set(k,j);for(let c=0;c<3;c++){pos.push(M.pos[v*3+c]);nor.push(M.nor[v*3+c])}m.push(g)}ix[i]=j}
 const W0={pos:Float32Array.from(pos),nor:Float32Array.from(nor),m:Float32Array.from(m),ix},ext=MeshoptSimplifier.getScale(W0.pos,3)||1,L=lean(W0,n,max/ext)
 TIME('lean',L.ix.length/3);const atlas=new watlas.Atlas(),N=L.pos.length/3,fm=new Uint32Array(L.ix.length/3);for(let i=0;i<fm.length;i++)fm[i]=L.m[L.ix[i*3]]
 atlas.addMesh({vertexPositionData:L.pos.map(v=>v*px),vertexCount:N,vertexPositionStride:12,vertexNormalData:L.nor,vertexNormalStride:12,indexData:L.ix,indexCount:L.ix.length,faceMaterialData:fm})
 atlas.generate({maxCost:4,maxIterations:2},{padding:3,resolution:0,texelsPerUnit:1,bilinear:true,blockAlign:false,rotateCharts:true,rotateChartsToAxis:true,bruteForce:false})
 TIME('flat',atlas.width,atlas.height,'charts',atlas.chartCount);if(atlas.atlasCount!==1)throw Error('skin on '+atlas.atlasCount+' pages');const W=Math.ceil(atlas.width/4)*4,H=Math.ceil(atlas.height/4)*4,G={c:new Float32Array(W*H*3),a:new Float32Array(W*H),m:new Uint8Array(W*H)},g=atlas.getMesh(0),I=new Uint32Array(g.indexCount);g.getIndexArray(I);const V=Array.from({length:g.vertexCount},(_,i)=>g.getVertex(i))
 const F={pos:new Float32Array(V.length*3),nor:new Float32Array(V.length*3),uv:new Float32Array(V.length*2),m:new Uint8Array(V.length),ix:I};V.forEach((v,i)=>{for(let c=0;c<3;c++){F.pos[i*3+c]=L.pos[v.xref*3+c];F.nor[i*3+c]=L.nor[v.xref*3+c]}F.uv[i*2]=v.uv[0];F.uv[i*2+1]=v.uv[1];F.m[i]=L.m[v.xref]})
 const SUB=[[-.25,-.25],[.25,-.25],[-.25,.25],[.25,.25]]
 for(let i=0;i<I.length;i+=3){const t=[I[i],I[i+1],I[i+2]],q=t.map(v=>[F.uv[v*2],F.uv[v*2+1]]),D2=(q[1][0]-q[0][0])*(q[2][1]-q[0][1])-(q[2][0]-q[0][0])*(q[1][1]-q[0][1]);if(Math.abs(D2)<1e-7||V[t[0]].atlasIndex<0)continue
  tri(W,H,...q,1.6,(x,y,A,B,C,inside)=>{const o=y*W+x;if(G.m[o]===2||G.m[o]===1&&!inside)return;const s=[0,0,0,0];let k=0;for(const [dx,dy]of SUB){const X=x+.5+dx,Y=y+.5+dy;let a=((q[1][0]-X)*(q[2][1]-Y)-(q[2][0]-X)*(q[1][1]-Y))/D2,b=((q[2][0]-X)*(q[0][1]-Y)-(q[0][0]-X)*(q[2][1]-Y))/D2;a=Math.max(0,Math.min(1,a));b=Math.max(0,Math.min(1-a,b));const c=1-a-b,p=[0,0,0],n=[0,0,0];for(let j=0;j<3;j++){p[j]=F.pos[t[0]*3+j]*a+F.pos[t[1]*3+j]*b+F.pos[t[2]*3+j]*c;n[j]=F.nor[t[0]*3+j]*a+F.nor[t[1]*3+j]*b+F.nor[t[2]*3+j]*c}
    const r=find(p,unit(n));if(!r)continue;const e=shade(r,p,F.m[t[0]]);if(!e)continue;for(let j=0;j<4;j++)s[j]+=e[j];k++}
   if(!k)return;for(let j=0;j<3;j++)G.c[o*3+j]=s[j]/k;G.a[o]=s[3]/k;G.m[o]=inside?2:1})}
 TIME('baked')
 // what was found nowhere takes the colour next to it, the mask too
 const A3=new Float32Array(W*H*3);for(let i=0;i<W*H;i++)A3[i*3]=G.a[i];fill(A3,G.m.map(v=>v?1:0),W,H);fill(G.c,G.m.map(v=>v?1:0),W,H);for(let i=0;i<W*H;i++)G.a[i]=A3[i*3]
 return {F,pic:{W,H,c:G.c,a:G.a}}}
