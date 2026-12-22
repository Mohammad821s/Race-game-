// The light of the town, worked out once: how much sky every place sees and how much sun comes back from the walls and streets.
// node light.mjs            -> D:/Projects/_shibuya/light/{sky_a,sky_b,ground}.png + light.json
// node light.mjs neon f.json -> neon.png (the light of signs, lamps and shop windows at night; f = list [x,y,z,r,g,b,k,nx,nz])
import fs from 'node:fs'
import path from 'node:path'
import {Worker,isMainThread,parentPort,workerData} from 'node:worker_threads'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {createRequire} from 'node:module'
const REPO='D:/Projects/Race-game-/dist/zone/',OUT='D:/Projects/_shibuya/light/'
export const CELL=4,LV=20,A=8,TOPV=4.95                        // 20 levels, close together near the street:  t = log2(1+(h+1)/8)/4.95, h over the ground
const M=1,MARGIN=180                                           // height picture: 1 m, with a rim round the town
export const SUNS={day:[44,155],sunset:[9,250],morning:[17,112]}   // height over the horizon, bearing from north (degrees)
export const sunDir=([e,b])=>{e*=Math.PI/180;b*=Math.PI/180;return [Math.cos(e)*Math.sin(b),Math.sin(e),-Math.cos(e)*Math.cos(b)]}
const Z=JSON.parse(fs.readFileSync(REPO+'zone.json','utf8'))
const terrain=t=>{const q=new Float32Array(t.d.length);if(t.enc==='mm-delta'){let a=0;for(let i=0;i<q.length;i++){a+=t.d[i];q[i]=a/10}}else q.set(t.d);const {x,z,cell,w,h}=t;return (px,pz)=>{const X=Math.min(Math.max((px-x)/cell,0),w-1.001),Y=Math.min(Math.max((pz-z)/cell,0),h-1.001),i=X|0,j=Y|0,a=X-i,b=Y-j,k=j*w+i;return ((q[k]*(1-a)+q[k+1]*a)*(1-b)+(q[k+w]*(1-a)+q[k+w+1]*a)*b)/100}}
const H=terrain(Z.terrain),[bx0,bz0,bx1,bz1]=Z.box
const X0=bx0-MARGIN,Z0=bz0-MARGIN,NW=Math.ceil((bx1-bx0+2*MARGIN)/M),NH=Math.ceil((bz1-bz0+2*MARGIN)/M)
export const V={x:bx0-20,z:bz0-20,w:Math.ceil((bx1-bx0+40)/CELL),h:Math.ceil((bz1-bz0+40)/CELL)}
function fields(shared){
 const n=NW*NH,F=k=>new Float32Array(shared[k])
 return {g:F('g'),top:F('top'),d0:F('d0'),d1:F('d1'),t0:F('t0'),t1:F('t1'),lit:['day','sunset','morning'].map(k=>F('lit_'+k))}
}
const idx=(x,z)=>{const i=Math.floor((x-X0)/M),j=Math.floor((z-Z0)/M);return i<0||j<0||i>=NW||j>=NH?-1:j*NW+i}
function poly(rings,put){ // even-odd fill at cell centres
 let z0=1e9,z1=-1e9;for(const r of rings)for(const [,z]of r){z0=Math.min(z0,z);z1=Math.max(z1,z)}
 for(let j=Math.max(0,Math.floor((z0-Z0)/M));j<=Math.min(NH-1,Math.ceil((z1-Z0)/M));j++){const z=Z0+(j+.5)*M,xs=[];for(const r of rings)for(let i=0;i<r.length;i++){const a=r[i],b=r[(i+1)%r.length];if((a[1]>z)!==(b[1]>z))xs.push(a[0]+(z-a[1])*(b[0]-a[0])/(b[1]-a[1]))}
  xs.sort((a,b)=>a-b);for(let q=0;q+1<xs.length;q+=2)for(let i=Math.max(0,Math.ceil((xs[q]-X0)/M-.5));i<=Math.min(NW-1,Math.floor((xs[q+1]-X0)/M-.5));i++)put(j*NW+i)}
}
const NMAX=2,NEON=process.argv[2]==='neon'
if(isMainThread){
 const t0=Date.now(),sharp=createRequire('D:/Projects/_lod-tools/x.js')('sharp');fs.mkdirSync(OUT,{recursive:true})
 const n=NW*NH,shared={};for(const k of['g','top','d0','d1','t0','t1','lit_day','lit_sunset','lit_morning'])shared[k]=new SharedArrayBuffer(n*4)
 const f=fields(shared);f.d0.fill(1e6);f.d1.fill(-1e6);f.t0.fill(1e6);f.t1.fill(-1e6)
 for(let j=0;j<NH;j++)for(let i=0;i<NW;i++){const x=X0+(i+.5)*M,z=Z0+(j+.5)*M,k=j*NW+i;f.g[k]=H(x,z);f.top[k]=f.g[k];if(x<bx0-40||x>bx1+40||z<bz0-40||z>bz1+40){const c=Math.floor(x/38)*7+Math.floor(z/38)*13,s=Math.abs(Math.sin(c)*43758.5)%1;if((x%38+38)%38>8&&(z%38+38)%38>8)f.top[k]+=9+s*17}}
 for(const b of Z.buildings){if(b.gone)continue;const y=(b.yt??b.y??0)/100+b.h/100,mn=b.mn/100;poly(b.rings.map(r=>r.c.map(([x,z])=>[x/100,z/100])),k=>{if(b.st==='roof'||mn>.5){f.d1[k]=Math.max(f.d1[k],y);f.d0[k]=Math.min(f.d0[k],b.st==='roof'?y-.5:(b.yt??b.y??0)/100+mn)}else f.top[k]=Math.max(f.top[k],y)})}
 for(const d of Z.decks||[]){const v=d.v;for(let i=0;i<d.i.length;i+=3){const p=[0,1,2].map(j=>{const a=d.i[i+j]*3;return [v[a]/100,v[a+1]/100,v[a+2]/100]}),y=(p[0][2]+p[1][2]+p[2][2])/3;poly([p.map(q=>[q[0],q[1]])],k=>{f.d1[k]=Math.max(f.d1[k],y+(d.par||0)/100);f.d0[k]=Math.min(f.d0[k],y-(d.gd||60)/100)})}}
 for(const t of Z.trees){const [x,z,,h0]=t,h=Math.min(15,Math.max(6,h0||9)),y=t.length>5?t[5]:H(x,z),r=h*.34;for(let a=-r;a<=r;a+=M)for(let b=-r;b<=r;b+=M)if(a*a+b*b<r*r){const k=idx(x+a,z+b);if(k>=0){f.t0[k]=Math.min(f.t0[k],y+h*.32);f.t1[k]=Math.max(f.t1[k],y+h*.95)}}}
 if(NEON){await neon(shared,sharp);process.exit(0)}
 // from which height up a place stands in the sun
 ;['day','sunset','morning'].forEach((name,q)=>{const [lx,ly,lz]=sunDir(SUNS[name]),hl=Math.hypot(lx,lz),dx=lx/hl,dz=lz/hl,rise=ly/hl,L=f.lit[q],far=Math.min(1500,235/rise)
  for(let j=0;j<NH;j++)for(let i=0;i<NW;i++){let m=-1e3;for(let s=1;s<far;s+=s<60?1:s<250?2:4){const a=i+dx*s/M,b=j+dz*s/M;if(a<0||b<0||a>=NW||b>=NH)break;const k=(b|0)*NW+(a|0),y=Math.max(f.top[k],f.d1[k])-s*rise;if(y>m)m=y}L[j*NW+i]=m}})
 console.log('fields',Date.now()-t0,'ms',NW+'x'+NH,'volume',V.w+'x'+V.h+'x'+LV)
 const T=10,done=[];await Promise.all(Array.from({length:T},(_,t)=>new Promise((ok,no)=>{const w=new Worker(fileURLToPath(import.meta.url),{workerData:{shared,t,T}});w.on('message',m=>{if(m.p)return;done.push(m);ok()});w.on('error',no)})))
 console.log('rays',Date.now()-t0,'ms')
 const N=V.w*V.h*LV,sky=new Float32Array(N*4),sun=new Float32Array(N*3),ok=new Uint8Array(N),gl=new Float32Array(n);for(const m of done){for(const [z,row]of m.rows){sky.set(row.sky,z*V.w*LV*4);sun.set(row.sun,z*V.w*LV*3);ok.set(row.ok,z*V.w*LV)}for(const [j,row]of m.ground)gl.set(row,j*NW)}
 // places inside a building take the light of the nearest place outside
 for(let pass=0;pass<14;pass++){const was=ok.slice(),s=sky.slice(),u=sun.slice();for(let z=0;z<V.h;z++)for(let x=0;x<V.w;x++)for(let l=0;l<LV;l++){const k=(z*V.w+x)*LV+l;if(was[k])continue;let c=0;const a=[0,0,0,0],b=[0,0,0];for(const [p,q,r]of[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[1,1,0],[-1,1,0],[1,-1,0],[-1,-1,0]]){const X=x+p,Y=z+q,Q=l+r;if(X<0||Y<0||X>=V.w||Y>=V.h||Q>=LV)continue;const e=(Y*V.w+X)*LV+Q;if(!was[e])continue;c++;for(let i=0;i<4;i++)a[i]+=s[e*4+i];for(let i=0;i<3;i++)b[i]+=u[e*3+i]}
   if(c){ok[k]=1;for(let i=0;i<4;i++)sky[k*4+i]=a[i]/c;for(let i=0;i<3;i++)sun[k*3+i]=b[i]/c}}}
 const cols=5,W=V.w*cols,HH=V.h*Math.ceil(LV/cols),a=Buffer.alloc(W*HH*3),b=Buffer.alloc(W*HH*3),q=v=>Math.max(0,Math.min(255,Math.round(v*255)))
 let bm=0;for(let i=0;i<sun.length;i++)bm=Math.max(bm,sun[i]);console.log('strongest bounce',bm.toFixed(3))
 for(let l=0;l<LV;l++)for(let z=0;z<V.h;z++)for(let x=0;x<V.w;x++){const k=(z*V.w+x)*LV+l,o=((Math.floor(l/cols)*V.h+z)*W+(l%cols)*V.w+x)*3;a[o]=q(sky[k*4]);a[o+1]=q(sky[k*4+1]/1.5*.5+.5);a[o+2]=q(sky[k*4+3]/1.5*.5+.5);b[o]=q(sky[k*4+2]/1.5*.5+.5);b[o+1]=q(Math.sqrt(sun[k*3]*1.6));b[o+2]=q(Math.sqrt(sun[k*3+1]*1.6))}
 const png=(d,w,h,f)=>sharp(d,{raw:{width:w,height:h,channels:3}}).webp({lossless:true,effort:5}).toFile(OUT+f)
 console.log((await png(a,W,HH,'sky_a.webp')).size,(await png(b,W,HH,'sky_b.webp')).size)
 // the street itself, metre by metre: how much sky it sees
 const ix=MARGIN-20,gw=Math.floor(bx1-bx0+40),gh=Math.floor(bz1-bz0+40),g=Buffer.alloc(gw*gh*3);for(let j=0;j<gh;j++)for(let i=0;i<gw;i++){const k=(j+ix)*NW+i+ix;g[(j*gw+i)*3]=q(gl[k]);g[(j*gw+i)*3+1]=q((f.g[k]+9)/30);g[(j*gw+i)*3+2]=0}
 console.log((await sharp(g,{raw:{width:gw,height:gh,channels:3}}).webp({lossless:true,effort:5}).toFile(OUT+'ground.webp')).size)
 fs.writeFileSync(OUT+'light.json',JSON.stringify({x:V.x,z:V.z,w:V.w,h:V.h,cell:CELL,levels:LV,cols,y0:-1,a:A,top:TOPV,gw,gh,gx:bx0-20,gz:bz0-20,gy:[-9,30],suns:SUNS}));console.log('done',Date.now()-t0,'ms')
}
async function neon(shared,sharp){
 const T=10,t0=Date.now(),done=[];await Promise.all(Array.from({length:T},(_,t)=>new Promise((ok,no)=>{const w=new Worker(fileURLToPath(import.meta.url),{workerData:{shared,t,T,neon:1}});w.on('message',m=>{done.push(m);ok()});w.on('error',no)})))
 const cols=5,W=V.w*cols,HH=V.h*Math.ceil(LV/cols),o=Buffer.alloc(W*HH*3),all=new Float32Array(V.w*V.h*LV*3);for(const m of done)for(const [z,row]of m)all.set(row,z*V.w*LV*3)
 const s=[];for(let i=0;i<all.length;i+=97)s.push(all[i]);s.sort((a,b)=>a-b);console.log('p50',s[s.length>>1],'p95',s[Math.floor(s.length*.95)],'p99.5',s[Math.floor(s.length*.995)],'max',s.at(-1),Date.now()-t0,'ms')
 for(let l=0;l<LV;l++)for(let z=0;z<V.h;z++)for(let x=0;x<V.w;x++){const k=((z*V.w+x)*LV+l)*3,q=((Math.floor(l/cols)*V.h+z)*W+(l%cols)*V.w+x)*3;for(let e=0;e<3;e++)o[q+e]=Math.max(0,Math.min(255,Math.round(255*Math.sqrt(all[k+e]/NMAX))))}
 console.log((await sharp(o,{raw:{width:W,height:HH,channels:3}}).webp({lossless:true,effort:5}).toFile(OUT+'light_n.webp')).size,'bytes')
}

export const levelY=l=>-1+A*(2**((l+.5)/LV*TOPV)-1)
if(!isMainThread&&workerData?.neon){
 const {shared,t,T}=workerData,f=fields(shared),REACH=30,L=JSON.parse(fs.readFileSync(OUT+'lights.json')).map(([x,z,r,g,b,k,y,nx,nz])=>({x,z,y:y??H(x,z)+2,r:r*k,g:g*k,b:b*k,nx:nx||0,nz:nz||0})),rows=[]
 const grid=new Map(),C=REACH;for(const l of L){const k=Math.floor(l.x/C)+','+Math.floor(l.z/C);(grid.get(k)||grid.set(k,[]).get(k)).push(l)}
 for(let z=t;z<V.h;z+=T){const row=new Float32Array(V.w*LV*3);for(let x=0;x<V.w;x++){const px=V.x+(x+.5)*CELL,pz=V.z+(z+.5)*CELL,gy=H(px,pz),near=[];for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++)for(const l of grid.get((Math.floor(px/C)+a)+','+(Math.floor(pz/C)+b))||[])if(Math.hypot(l.x-px,l.z-pz)<REACH)near.push(l)
   // stand in the open part of the cell
   let P=[px,pz];const k0=idx(px,pz);if(k0>=0&&f.top[k0]>f.g[k0]+2)for(const [a,b]of[[1.7,0],[-1.7,0],[0,1.7],[0,-1.7],[1.7,1.7],[-1.7,1.7],[1.7,-1.7],[-1.7,-1.7],[3,0],[-3,0],[0,3],[0,-3]]){const k=idx(px+a,pz+b);if(k>=0&&f.top[k]<f.g[k]+2){P=[px+a,pz+b];break}}
   for(let q=0;q<LV;q++){const y=gy+levelY(q);if(y>gy+90)break;let R=0,G=0,B=0;for(const l of near){const dx=l.x-P[0],dy=l.y-y,dz=l.z-P[1],d2=dx*dx+dy*dy+dz*dz;if(d2>REACH*REACH)continue;const d=Math.sqrt(d2)||.1,c=l.nx||l.nz?Math.max(0,-(dx*l.nx+dz*l.nz)/d)*.85+.15:1,w=c/(d2+5)*(1-d/REACH);if(w*Math.max(l.r,l.g,l.b)<.0004)continue
     let vis=1;const n=Math.ceil(d/1.4);for(let i=1;i<n;i++){const s=i/n,k=idx(P[0]+dx*s,P[1]+dz*s);if(k>=0&&f.top[k]>y+dy*s+.2&&f.top[k]>f.g[k]+1){vis=0;break}}
     if(vis){R+=l.r*w;G+=l.g*w;B+=l.b*w}}
    const o=(x*LV+q)*3;row[o]=R;row[o+1]=G;row[o+2]=B}}
  rows.push([z,row])}
 parentPort.postMessage(rows);process.exit(0)
}
if(!isMainThread&&workerData?.shared&&!workerData.neon){
 const {shared,t,T}=workerData,f=fields(shared),ND=112,dirs=[];for(let i=0;i<ND;i++){const y=1-2*(i+.5)/ND,r=Math.sqrt(1-y*y),p=i*2.399963;dirs.push([Math.cos(p)*r,y,Math.sin(p)*r])}
 const SD=['day','sunset','morning'].map(k=>sunDir(SUNS[k])),rows=[],ground=[]
 // one ray: 1 = sky, or what the surface it meets sends back of the sun (three suns)
 const back=[0,0,0]
 const ray=(x,y,z,dx,dy,dz,jit)=>{const hl=Math.hypot(dx,dz);let s=.6+jit,tr=1;back[0]=back[1]=back[2]=0;const st=hl<.2?.5:1
  if(hl<.02&&dy>0){const k=idx(x,z);if(k<0)return 1;return f.d0[k]<1e5&&f.d1[k]>y?0:f.t1[k]>y?.5:1}
  let px=-1;for(let q=0;q<400;q++){const X=x+dx*s,Y=y+dy*s,ZZ=z+dz*s;if(Y>236)return tr;const k=idx(X,ZZ);if(k<0)return dy>0?tr:0
   if(Y<f.top[k]||Y<f.g[k]){const wall=f.top[k]>f.g[k]+1.5&&Y<f.top[k]-.6&&Y>f.g[k]+.1,alb=wall?.44:f.top[k]>f.g[k]+1.5?.32:.2;
     let nx=0,ny=1,nz=0;if(wall){ny=0;const kx=idx(X-Math.sign(dx)*1.2,ZZ),kz=idx(X,ZZ-Math.sign(dz)*1.2),ox=kx>=0&&f.top[kx]<Y,oz=kz>=0&&f.top[kz]<Y;if(ox&&(!oz||Math.abs(dx)>Math.abs(dz)))nx=-Math.sign(dx);else nz=-Math.sign(dz)}
     const kk=idx(X+nx*1.6,ZZ+nz*1.6);for(let e=0;e<3;e++){const L=SD[e],c=nx*L[0]+ny*L[1]+nz*L[2];back[e]=c>0&&kk>=0&&Y+.4>f.lit[e][kk]?c*alb*tr:0}return 0}
   if(Y>f.d0[k]&&Y<f.d1[k]){const up=dy<0;for(let e=0;e<3;e++)back[e]=up&&Y+1>f.lit[e][k]?Math.max(0,SD[e][1])*.25*tr:0;return 0}
   if(Y>f.t0[k]&&Y<f.t1[k]){tr*=Math.pow(.8,Math.max(.4,s<4?.5:1)*st);if(tr<.05)return 0}
   s+=st*(s<30?1:s<90?2:s<260?4:8)*(hl<.5?.7:1)}
  return dy>0?tr:0}
 for(let z=t;z<V.h;z+=T){const sky=new Float32Array(V.w*LV*4),sun=new Float32Array(V.w*LV*3),ok=new Uint8Array(V.w*LV)
  for(let x=0;x<V.w;x++)for(let l=0;l<LV;l++){const px=V.x+(x+.5)*CELL,pz=V.z+(z+.5)*CELL,py=H(px,pz)+levelY(l),o=x*LV+l
   // a place is usable when one of a few points of its cell is in the open
   let P=null;for(const [a,b,c]of[[0,0,0],[1,0,1],[-1,0,1],[1,0,-1],[-1,0,-1],[1.6,.5,0],[-1.6,.5,0],[0,.5,1.6],[0,.5,-1.6]]){const k=idx(px+a,pz+c),y=Math.max(py,k>=0?f.g[k]+.5:py);if(k>=0&&y>f.top[k]&&!(y>f.d0[k]&&y<f.d1[k])&&y-py<3.2){P=[px+a,y,pz+c];break}}
   if(!P)continue;ok[o]=1;let A0=0,bx=0,by=0,bz=0;const S=[0,0,0];for(let i=0;i<ND;i++){const d=dirs[i],v=ray(P[0],P[1],P[2],d[0],d[1],d[2],((x*7+z*13+l*5+i*3)%10)/10);A0+=v;bx+=v*d[0];by+=v*d[1];bz+=v*d[2];S[0]+=back[0];S[1]+=back[1];S[2]+=back[2]}
   sky[o*4]=A0/ND;sky[o*4+1]=bx/ND*3;sky[o*4+2]=by/ND*3;sky[o*4+3]=bz/ND*3;for(let e=0;e<3;e++)sun[o*3+e]=S[e]/ND}
  rows.push([z,{sky,sun,ok}])}
 const up=dirs.filter(d=>d[1]>.08),wsum=up.reduce((s,d)=>s+d[1],0)
 for(let j=t;j<NH;j+=T){if(j<MARGIN-22||j>NH-MARGIN+22)continue;const row=new Float32Array(NW);for(let i=MARGIN-22;i<NW-MARGIN+22;i++){const x=X0+(i+.5)*M,z=Z0+(j+.5)*M,k=j*NW+i,y=f.g[k]+.35;if(f.top[k]>f.g[k]+.5){row[i]=-1;continue}let s=0;for(const d of up)s+=d[1]*ray(x,y,z,d[0],d[1],d[2],((i*7+j*13)%10)/10);row[i]=s/wsum}
  for(let q=0;q<4;q++){const w=row.slice();for(let i=1;i<NW-1;i++)if(w[i]<0&&Math.max(w[i-1],w[i+1])>=0)row[i]=Math.max(w[i-1],w[i+1])}
  ground.push([j,row])}
 parentPort.postMessage({rows,ground})
}
