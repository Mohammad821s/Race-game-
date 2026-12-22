// What stands where in the town: node furnish.mjs   -> dist/zone/kit.json (places), dist/zone/collide.png (the solid ones added), tmp/furnish.png (map)
// It hears from the house builder which shop is where, and reads pavements, kerbs and free widths from the collision picture.
// Run again after any change of building.js, zone.json or the kit (first kit.mjs).
import fs from 'node:fs'
import {createRequire} from 'node:module'
const sharp=createRequire('D:/Projects/_lod-tools/x.js')('sharp'),G='D:/Projects/Race-game-/dist/zone/',W0='D:/Projects/_shibuya/',B=await import('file:///'+G+'tokyo-build.js'),Z=JSON.parse(fs.readFileSync(G+'zone.json','utf8')),K=JSON.parse(fs.readFileSync(W0+'pack/kit_table.json','utf8')),{district}=await import('file:///'+G+'building.js')
const {data:px,info}=await sharp(W0+'base/collide.png').raw().toBuffer({resolveWithObject:true}),C=info.channels,{x:X0,z:Z0,cell:CL,w:RW,h:RH}=Z.raster,dist=new Uint8Array(RW*RH),kind=new Uint8Array(RW*RH);for(let i=0;i<RW*RH;i++){dist[i]=px[i*C];kind[i]=Math.round(px[i*C+2]/60)}
const cells=B.zoneIndex(Z,{size:250}).cells,H=B.terrain(Z.terrain)
const gap=(x,z)=>{const i=Math.floor((x-X0)/CL),j=Math.floor((z-Z0)/CL);return i<0||j<0||i>=RW||j>=RH?-5:(dist[j*RW+i]-80)/12},ground=(x,z)=>{const i=Math.floor((x-X0)/CL),j=Math.floor((z-Z0)/CL);return i<0||j<0||i>=RW||j>=RH?9:kind[j*RW+i]}
let sd=20261222;const r=()=>(sd=(sd*16807)%2147483647)/2147483647,seed=n=>{sd=((Math.abs(Math.round(n))*48271+977)%2147483646)+1},pick=a=>a[Math.floor(r()*a.length)],TAU=Math.PI*2
// ---- the book of places
const out={},solids=[],hash=new Map(),key=(x,z)=>Math.floor(x/4)+','+Math.floor(z/4),count={}
const mark=(x,z,rad,y=0)=>{const k=key(x,z);if(!hash.has(k))hash.set(k,[]);hash.get(k).push([x,z,rad,y])}
const clear=(x,z,rad,y=0)=>{for(let i=-1;i<2;i++)for(let j=-1;j<2;j++)for(const q of hash.get((Math.floor(x/4)+i)+','+(Math.floor(z/4)+j))||[])if(Math.abs(q[3]-y)<3&&Math.hypot(q[0]-x,q[1]-z)<rad+q[2])return false;return true}
const PAVE=.13
// heading a: the front looks to (sin a, -cos a).  solid: a car stops at it.  on: the kinds of ground its corners may stand on
function put(name,x,z,a,{y=null,s=1,tint=0,solid=false,on=[1],rad,check=true,pad=.08,look=true}={}){
 const b=K[name]?.box;if(!b)throw Error('kit has no '+name);const hx=(b[3]-b[0])/2*s,hz=(b[5]-b[2])/2*s,c=Math.cos(a),q=Math.sin(a),R=rad??Math.max(hx,hz)*.92
 if(check){if(!clear(x,z,R+pad,y??H(x,z)+PAVE))return false;if(y===null)for(const [u,v]of[[0,0],[hx,hz],[-hx,hz],[hx,-hz],[-hx,-hz]]){const X=x+c*u-q*v,Zz=z+q*u+c*v;if(!on.includes(ground(X,Zz))||gap(X,Zz)<-.12)return false}}
 const Y=y??H(x,z)+PAVE;mark(x,z,R,Y);(out[name]||=[]).push([Math.round(x*100),Math.round(z*100),Math.round(Y*100),Math.round(((a%TAU)+TAU)%TAU*100),Math.round(s*100),tint]);count[name]=(count[name]||0)+1
 if(solid)solids.push([x,z,a,hx,hz]);return true}
// how far one can go from a wall until something solid stands there, and until the pavement ends
const width=(x,z,nx,nz,m=26)=>{for(let t=.7;t<m;t+=.25)if(gap(x+nx*t,z+nz*t)<.05)return t;return m},pave=(x,z,nx,nz,m=14)=>{for(let t=.3;t<m;t+=.25)if(ground(x+nx*t,z+nz*t)!==1)return t;return m}
// everything that already stands there
for(const [n,rad]of[['signal',.8],['lamp',.6],['bus',2.6],['metro',3.4],['bench',1.1],['bin',.6]])for(const p of Z.props[n]||[])mark(p[0],p[1],rad,H(p[0],p[1])+PAVE)
for(const p of Z.trees)mark(p[0],p[1],.75,H(p[0],p[1])+PAVE);for(const p of Z.poles)mark(p[0],p[1],.45,H(p[0],p[1])+PAVE);for(const p of Z.blocks)mark(p[0],p[1],.8,H(p[0],p[1]));for(const p of Z.signs||[])mark(p[0],p[1],.4,H(p[0],p[1])+PAVE);for(const p of Z.pill||[])mark(p[0],p[1],1.6,H(p[0],p[1])+PAVE)
for(const [w,c]of Z.stairs)for(const p of c)mark(p[0]/100,p[1]/100,w/150,p[2]/100)
// ---- vending machines where the map already has them (they are in the collision picture)
// A machine with a wall close by stands with its back against it; where there is none, something that belongs on an open pavement stands instead.
{const E=[];for(const b of Z.buildings){if(b.gone||b.mn>50)continue;for(const g of b.rings){const c=g.c,N=c.length;for(let i=0;i<N;i++){const A=c[i],B=c[(i+1)%N],l=Math.hypot(B[0]-A[0],B[1]-A[1])/100;if(l>1.2)E.push([A[0]/100,A[1]/100,B[0]/100,B[1]/100,l])}}}
 let stay=0,other=0;Z.vend.forEach(([x,z,a],i)=>{seed(x*31+z);let best=null;for(const [ax,az,bx,bz,l]of E){if(Math.min(ax,bx)>x+3||Math.max(ax,bx)<x-3||Math.min(az,bz)>z+3||Math.max(az,bz)<z-3)continue;const ux=(bx-ax)/l,uz=(bz-az)/l,nx=uz,nz=-ux,t=(x-ax)*ux+(z-az)*uz,d=(x-ax)*nx+(z-az)*nz;if(t<.55||t>l-.55||d<-.2||d>1.5)continue;if(!best||d<best[0])best=[d,ax+ux*t,az+uz*t,nx,nz]}
  if(best){const [d,wx,wz,nx,nz]=best;put(pick(['vend_a','vend_b','vend_c','vend_d','vend_b','vend_c']),wx+nx*.45,wz+nz*.45,Math.atan2(nx,-nz),{check:false,solid:Math.abs(d-.45)>.3});stay++;return}
  const free=[0,1,2,3].map(q=>a+q*Math.PI/2).map(b=>[[1.1,1.7,2.4,3.2].reduce((s,t)=>s+(ground(x+Math.sin(b)*t,z-Math.cos(b)*t)===1?1:0)+Math.min(1,gap(x+Math.sin(b)*t,z-Math.cos(b)*t)),0),b]).sort((p,q)=>q[0]-p[0])[0][1];put(pick(['ubox_b','ubox_a','booth','post','ubox_b','booth']),x,z,free,{check:false});other++});console.log('machines against a wall',stay,'other things on open ground',other)}
// ---- signs, benches and the bin of the map
for(const [x,z,a,k]of Z.signs||[])put(k?'sign_b':'sign_a',x,z,a,{check:false,y:H(x,z)+(k?PAVE:0)});for(const [x,z,a]of Z.props.bench||[])put('bench',x,z,a,{check:false});for(const [x,z,a]of Z.props.bin||[])put('bin',x,z,a,{check:false})
// ---- bus shelters, open to the road
for(const [x,z,a]of Z.props.bus||[]){const f=b=>pave(x+Math.sin(b)*.9,z-Math.cos(b)*.9,Math.sin(b),-Math.cos(b)),b=f(a)<=f(a+Math.PI)?a:a+Math.PI,bx=K.shelter.box,c=Math.cos(b),q=Math.sin(b);let d=0;   // back from the kerb until no corner hangs over the road
 while(d<1.2&&[[0,2],[0,5],[3,2],[3,5]].some(([i,j])=>ground(x-q*d+c*bx[i]-q*bx[j],z+c*d+q*bx[i]+c*bx[j])===0))d+=.1;put('shelter',x-q*d,z+c*d,b,{check:false,solid:true});if(d)console.log('shelter back',d.toFixed(1),x,z)}
// ---- the hand-made places first, so that what is strewn later keeps clear of them
const {sites}=await import('./sites.mjs'),grown=[],strung=[];sites({clear,line:(a,b,sag)=>strung.push([...a,...b,sag].map(v=>Math.round(v*100))),put,H,gap,ground,r,seed,solid:(x,z,q)=>solids.push([x,z,0,q,q]),trees:(x,z,h,k)=>{if(!clear(x,z,.8,H(x,z)+PAVE)&&!(out.bed||[]).some(q=>q[0]===Math.round(x*100)&&q[1]===Math.round(z*100))||gap(x,z)<.5){console.log('no room for a tree at',x,z);return}mark(x,z,1,H(x,z)+PAVE);grown.push([Math.round(x*100),Math.round(z*100),Math.round(h*10),k]);solids.push([x,z,0,.24,.24])}});for(const [x,z,h,k]of JSON.parse(fs.readFileSync('D:/Projects/_shibuya/tools/ringtrees.json','utf8')))grown.push([Math.round(x*100),Math.round(z*100),Math.round(h*10),k]);      // the bare ground around the map (py/ringtrees.py)
 out['+trees']=grown;out['+lines']=strung
// ---- masts of the railway: at both sides of the outer tracks, and between the two in the middle
{const line=list=>{const p=[];for(const i of list){const c=Z.tracks[Math.abs(i)],q=i<0?[...c].reverse():c;for(const [x,z,y]of q){const l=p.at(-1),X=x/100,W=z/100;if(l&&Math.hypot(l[0]-X,l[2]-W)<.3)continue;p.push([X,y/100,W,l?l[3]+Math.hypot(X-l[0],W-l[2]):0])}}return p}
 const at=(p,s)=>{let k=0;while(k<p.length-2&&p[k+1][3]<s)k++;const a=p[k],b=p[k+1],f=(s-a[3])/(b[3]-a[3]),l=Math.hypot(b[0]-a[0],b[2]-a[2]);return {x:a[0]+(b[0]-a[0])*f,y:a[1]+(b[1]-a[1])*f,z:a[2]+(b[2]-a[2])*f,dx:(b[0]-a[0])/l,dz:(b[2]-a[2])/l}},near=(p,q)=>{let m=[1e9];for(let s=0;s<p.at(-1)[3];s+=.5){const e=at(p,s),d=Math.hypot(e.x-q.x,e.z-q.z);if(d<m[0])m=[d,e]}return m[1]}
 const set=(ps)=>{const L=ps[0].at(-1)[3];for(let s=6;s<L-3;s+=45){const a=at(ps[0],s),c=ps.map((p,i)=>i?near(p,a):a),z=c.at(-1);let rx=z.x-a.x,rz=z.z-a.z,l=Math.hypot(rx,rz);if(l<.5){rx=-a.dz;rz=a.dx;l=1}rx/=l;rz/=l;put('mast_a',a.x-rx*2.6,a.z-rz*2.6,Math.atan2(rx,-rz),{y:a.y,check:false});put('mast_a',z.x+rx*2.6,z.z+rz*2.6,Math.atan2(-rx,rz),{y:z.y,check:false});if(c.length===4){const m=[(c[1].x+c[2].x)/2,(c[1].z+c[2].z)/2];put('mast_b',...m,Math.atan2(rx,-rz),{y:c[1].y,check:false})}}}
 set([[-4,-2,-5,-3],[8,7,9,6],[-14,-11,-16,-13],[15,12,17,10]].map(line));set([[-19],[18]].map(line))}
// ---- crossings and corners stay free
const busy=[];{const deg=new Map();for(const e of Z.graph.e){for(const k of[e[0],e[1]])deg.set(k,(deg.get(k)||0)+1)}Z.graph.n.forEach((p,i)=>{if((deg.get(i)||0)>2)busy.push([Array.isArray(p)?p[0]:p.x,Array.isArray(p)?p[1]:p.z])})}
const junction=(x,z,m)=>busy.some(p=>Math.abs(p[0]-x)<m&&Math.abs(p[1]-z)<m&&Math.hypot(p[0]-x,p[1]-z)<m)
// ---- what the houses say
const shops=[],yards=[],halls=[],roofs=[];for(const c of cells.values()){const g=B.buildChunk(Z,c,{note:(k,o)=>({shop:shops,yard:yards,hall:halls,roof:roofs})[k].push(o)});while(!g.next().done);}
const EAT=['izakaya','tavern','ramen','curry','grill'],lit={izakaya:['v0','v25','v41','s3','v43'],tavern:['v0','v25','v43','s3','s19'],ramen:['v16','s11'],curry:['v23'],grill:['v2','v25','v18'],cafe:['v35','v26','s6'],bakery:['v35','s6'],barber:['s7'],stairs:['v5','v18','s19','s9','v26'],game:['s9'],prize:['s9'],old:['v26','s20','s6']}
for(const q of shops){if(q.far)continue;const {b,key:k,a:A,d:D,n:[nx,nz],l}=q;seed(b.seed*7+A[0]*13+A[1]*17);const at=(f,o)=>[A[0]+(D[0]-A[0])*f+nx*o,A[1]+(D[1]-A[1])*f+nz*o],face=Math.atan2(nx,-nz),m=at(.5,0),w=width(...at(.5,0),nx,nz),pw=pave(...at(.5,0),nx,nz),zone=district(...m),y=H(...at(.5,.7))+PAVE,end=r()<.5?0:1,f=(u)=>end?1-u/l:u/l
 if(w<3)continue;const lane=pw>=w-.5,ok=lane?w>=4.6:pw>=1.7,roomy=lane?w>=6.8:pw>=2.6
 // lanterns under the board of a place to eat
 if((k==='izakaya'&&r()<.85||k==='tavern'&&r()<.6||k==='ramen'&&r()<.6||k==='old'&&r()<.2)&&l>2.4&&w>3.4){const n=k==='ramen'?1+Math.floor(r()*2):Math.min(5,2+Math.floor(l*.5)),big=k==='ramen'?1.25:.95,o=k==='tavern'?1.02:.42,top=k==='tavern'?q.g-1.78:q.g-1.1,step=Math.min(.95,(l-.8)/Math.max(1,n));for(let i=0;i<n;i++){const p=at(.5+(i-(n-1)/2)*step/l,o);put(r()<.1?'lantern_w':'lantern',...p,face,{y:top,s:big,check:false})}}
 if((k==='old'||k==='izakaya'||k==='grill')&&r()<.22&&l>3){const p=at(f(.35),.42);put('blade',...p,face,{y:q.g-.95-1.9*.9,s:.9,check:false})}
 if(!ok)continue
 // a lit sign on the pavement, turned to those who walk along the street
 if(lit[k]&&r()<(zone==='night'?.62:.4)){const p=at(f(.5),.62+r()*.2);put(pick(lit[k]),...p,face+Math.PI/2+(r()-.5)*.3)}
 else if(['cafe','bakery','curry','grill','wear','street','barber','old','izakaya','tavern'].includes(k)&&r()<.5){const p=at(f(.75),.75);put('board',...p,face+(r()-.5)*.7)}
 if(['wear','street','luxA','luxB','game','prize'].includes(k)&&roomy&&r()<.22){const p=at(f(.6),.8);put(pick(['p0','p2','p4','p5','p6','p8']),...p,face+Math.PI/2+(r()-.5)*.3)}
 if(['cafe','bakery','old','barber','wear'].includes(k)&&r()<.6){const n=1+Math.floor(r()*3);for(let i=0;i<n;i++){const p=at(end?.06+i*.62/l:1-(.06+i*.62/l),.34);put(pick(['pot_a','pot_b','pot_d','pot_a']),...p,r()*TAU,{s:.75+r()*.35,pad:-.12})}if(r()<.4)put('pot_c',...at(.5,.42),face,{s:.95,pad:-.1})}
 if((k==='luxA'||k==='luxB'||k==='wear')&&roomy&&r()<.6)for(const u of[.05,.95])put('tub',...at(u,.62),r()*TAU,{solid:true})
 if((k==='izakaya'||k==='tavern'||k==='ramen'||k==='hyaku'||k==='drug')&&r()<.55){const p=at(f(1.05),.36);if(k==='hyaku'||k==='drug')put('boxes',...at(f(1.1),.55),face);else{const n=1+Math.floor(r()*3);for(let i=0;i<n;i++)if(put('crate',p[0],p[1],face+(r()-.5)*.2,{y:i?y+i*.33:null,check:!i})===false)break}}
 if(k==='cafe'&&roomy&&(lane?w>=8.4:pw>=3.6)&&r()<.6){const n=1+(l>5?1:0);for(let i=0;i<n;i++)put('tables',...at(n>1?.28+i*.44:.5,1.35),face+(r()-.5)*.3)}
 if(roomy&&['shut','shut2','roll','old','barber','stairs','mobile','konbini','drug'].includes(k)&&r()<.62){const n=1+Math.floor(r()*3);for(let i=0;i<n;i++)if(!put(pick(['vend_a','vend_b','vend_c','vend_d']),...at(f(.62+i*1.09),.5),face,{solid:true,pad:-.09}))break;if(r()<.6)put('bin',...at(f(.62+n*1.09-.1),.42),face,{pad:-.1})}
 if(['konbini','drug'].includes(k)&&r()<.75){for(let i=0;i<3;i++)put('bin',...at(f(.4+i*.56),.42),face,{pad:-.12})}
 if((k==='konbini'||k==='shut'||k==='stairs'||k==='gate'||k==='street')&&(lane?w>=7.4:pw>=3)&&r()<.42){const n=2+Math.floor(r()*4),u0=.25+r()*.2;for(let i=0;i<n;i++)put('bike',...at(end?1-u0-i*.56/l:u0+i*.56/l,1.12),face+Math.PI+(r()-.5)*.16,{tint:1+Math.floor(r()*8),rad:.26,pad:0})}
 if((k==='shut'||k==='shut2'||EAT.includes(k))&&zone==='night'&&r()<.16)put(pick(['bags','bag','boxes']),...at(f(1.4),.6),r()*TAU)
 if(k==='gate'&&r()<.3)for(const u of[.12,.88])put('cone',...at(u,.7),r()*TAU)}
// ---- entrance halls: green on both sides
for(const q of halls){const {b,a:A,d:D,n:[nx,nz],l,st}=q;if(b.far||l<5)continue;seed(b.seed*11+A[0]*7);const at=(f,o)=>[A[0]+(D[0]-A[0])*f+nx*o,A[1]+(D[1]-A[1])*f+nz*o],w=width(...at(.5,0),nx,nz),pw=pave(...at(.5,0),nx,nz);if(w<6||pw<2.4)continue
 const f=q.door??.5;if(r()<.7)for(const s of[-1,1])put('tub',...at(f+s*1.9/l,.7),r()*TAU,{solid:true});if(st==='apart'&&l>9&&r()<.55)for(let i=0,n=1+Math.floor(r()*2);i<n;i++)put(pick(['vend_a','vend_b','vend_c','vend_d']),...at(f+(3.6+i*1.1)/l<.95?f+(3.6+i*1.1)/l:f-(3.6+i*1.1)/l,.47),Math.atan2(nx,-nz),{solid:true,pad:-.09});if(st==='apart'&&pw>2.8&&r()<.6){const n=3+Math.floor(r()*4);for(let i=0;i<n;i++)put('bike',...at(.1+i*.56/l,1.12),Math.atan2(-nx,nz)+(r()-.5)*.14,{tint:1+Math.floor(r()*8),rad:.26,pad:0})}
 if((st==='tower'||st==='office')&&pw>4.5&&l>14)for(let u=.12;u<.9;u+=3.4/l)if(Math.abs(u-f)>3.2/l&&r()<.6)put(r()<.7?'tub':'bench',...at(u,1.1),Math.atan2(nx,-nz),{solid:true})}
// ---- the backs of the houses: machines on the wall, stairs, bags
for(const q of yards){const {b,a:A,d:D,n:[nx,nz],l,st,tall}=q;if(b.far||l<2.6)continue;seed(b.seed*13+A[0]*5+A[1]);const at=(f,o)=>[A[0]+(D[0]-A[0])*f+nx*o,A[1]+(D[1]-A[1])*f+nz*o],w=width(...at(.5,0),nx,nz),face=Math.atan2(nx,-nz),y=H(...at(.5,.7))+PAVE;if(w<1.6)continue
 const row=q.rows?.[0],lev=row?Math.max(1,Math.round((row[2]-row[1])/3.3)):0,sh=row?(row[2]-row[1])/lev:0
 let stairs=false
 if(!tall&&w>4.2&&l>6.4&&q.top-y>9&&r()<.34&&gap(...at(.5,1.3))>-.2){const u=.3+r()*.4,n=Math.min(6,Math.floor((q.top-y)/8.71));let good=true;for(let t=-2.4;t<=2.4;t+=.8)if(gap(...at(u+t/l,1.6))<.2)good=false;if(good&&clear(...at(u,1.3),2.2,y)){stairs=true;for(let i=0;i<n;i++)put('stairs',...at(u,1.24),face+Math.PI/2,{y:y+i*8.71,check:false,solid:!i})}}
 if(!stairs&&!tall&&st!=='retail'&&w>3.4)for(let e=0;e<Math.min(4,lev);e++)for(let u=1;u<l-.8;u+=2.4+r()*3)if(r()<.3)put('ac',...at(u/l,.24),face,{y:row[1]+e*sh+.35+r()*.2,check:false})
 if(w>2.4&&r()<.5){const n=1+Math.floor(r()*3);for(let i=0;i<n;i++)put('ac',...at((.7+i*.98)/l,.26),face,{on:[1,0,3],pad:-.2,s:1.05})}
 if(w>3.4&&r()<.3)put(pick(['bags','boxes','bag']),...at(.8,.62),r()*TAU,{on:[1,0]})
 if(w>4&&r()<.12)put('ubox_a',...at(.3,.42),face,{solid:true})}
// ---- along the kerbs
let runs=0;for(const c of Z.kerbs){let walk=6+r()*8;for(let i=0;i+1<c.length;i++){const a=[c[i][0]/100,c[i][1]/100],b=[c[i+1][0]/100,c[i+1][1]/100],l=Math.hypot(b[0]-a[0],b[1]-a[1]);if(l<.05)continue;const t=[(b[0]-a[0])/l,(b[1]-a[1])/l];walk-=l;if(walk>0)continue
  const f=.5,x=a[0]+(b[0]-a[0])*f,z=a[1]+(b[1]-a[1])*f;let n=[-t[1],t[0]];const p1=ground(x+n[0]*.8,z+n[1]*.8),p2=ground(x-n[0]*.8,z-n[1]*.8);if(p1===1&&p2===0);else if(p2===1&&p1===0)n=[-n[0],-n[1]];else{walk=2;continue}
  seed(x*37+z*53);walk=9+r()*11;const zone=district(x,z),pw=pave(x,z,n[0],n[1]);if(pw<2.2||junction(x,z,11)||Math.hypot(x,z)<34){walk=4;continue}
  // is the kerb straight here
  const probe=d=>ground(x+t[0]*d-n[0]*.7,z+t[1]*d-n[1]*.7)===0&&ground(x+t[0]*d+n[0]*.8,z+t[1]*d+n[1]*.8)===1;if(!probe(-3.4)||!probe(3.4)){walk=3;continue}
  const at=(u,o)=>[x+t[0]*u+n[0]*o,z+t[1]*u+n[1]*o],face=Math.atan2(n[0],-n[1]),road=Math.atan2(-n[0],n[1]),q=r();runs++
  if(q<.26&&pw>3.9){const k=3+Math.floor(r()*6);for(let j=0;j<k;j++)put('bike',...at((j-(k-1)/2)*.55,1.3),road+(r()-.5)*.12,{tint:1+Math.floor(r()*8),rad:.25,pad:0})}
  else if(q<.4){const k=1+Math.floor(r()*3);for(let j=0;j<k;j++)put('bike',...at((j-(k-1)/2)*1.85,.72),Math.atan2(t[0],-t[1])+(r()<.5?Math.PI:0)+(r()-.5)*.1,{tint:1+Math.floor(r()*8),rad:.5,pad:0})}
  else if(q<.56){const two=r()<.4;put(two?'ubox_b':r()<.5?'ubox_a':'ubox_b',...at(0,.72),face,{solid:true});if(two)put('ubox_a',...at(1.05,.72),face,{solid:true,pad:-.1})}
  else if(q<.56+(zone==='chic'||zone==='shop'?.24:.13)){const k=pw>3.4?3:2;for(let j=0;j<k;j++)put('tub',...at((j-(k-1)/2)*2.1,.78),r()*TAU,{solid:true})}
  else if(q<.84&&pw>3.4)put('bench',...at(0,1),face,{solid:true})
  else if(q<.875)put('meter',...at(0,.5),face,{solid:true})
  else if(q<.905&&pw>2.8)put('post',...at(0,.75),face,{solid:true})
  else if(q<.93&&pw>3.2){const k=2+Math.floor(r()*3);for(let j=0;j<k;j++)put('scooter',...at(j*.62,.9),road+(r()-.5)*.1,{rad:.28,pad:0})}
  else if(q<.945&&pw>3.4)put('booth',...at(0,1.1),face,{solid:true})
  else if(q<.965)for(let j=0;j<3;j++)put('cone',...at(j*1.6,.5),r()*TAU)
  else if(zone==='night'||zone==='work')put('bags',...at(0,.6),r()*TAU)}}
// ---- road works at closed ends
Z.closures.forEach(([x,z,a,w],i)=>{seed(x*3+z*7);if(r()<.45){const s=Math.sin(a),c=Math.cos(a);for(let u=-w/2+.6;u<w/2;u+=1.7)put('panel',x+c*u-s*1.6,z+s*u+c*1.6,a,{y:H(x+c*u-s*1.6,z+s*u+c*1.6)+(ground(x+c*u-s*1.6,z+s*u+c*1.6)===0?0:PAVE),pad:-.3})}})
// ---- roofs
const inside=(p,x,z)=>{let i=false;for(let a=0,b=p.length-1;a<p.length;b=a++)if(p[a][1]>z!==p[b][1]>z&&x<(p[b][0]-p[a][0])*(z-p[a][1])/(p[b][1]-p[a][1])+p[a][0])i=!i;return i},edge=(p,x,z)=>{let m=1e9;for(let a=0;a<p.length;a++){const A=p[a],D=p[(a+1)%p.length],dx=D[0]-A[0],dz=D[1]-A[1],t=Math.max(0,Math.min(1,((x-A[0])*dx+(z-A[1])*dz)/(dx*dx+dz*dz||1)));m=Math.min(m,Math.hypot(A[0]+dx*t-x,A[1]+dz*t-z))}return m}
let cranes=0;for(const q of roofs){const {b,y,span,st,tall,h,out:P,busy:M}=q;if(b.far||b.lm)continue;seed(b.seed*17+b.x);let xs=P.map(p=>p[0]),zs=P.map(p=>p[1]);const lo=[Math.min(...xs),Math.min(...zs)],hi=[Math.max(...xs),Math.max(...zs)];let li=0,ll=0;P.forEach((p,i)=>{const d=P[(i+1)%P.length],l=Math.hypot(d[0]-p[0],d[1]-p[1]);if(l>ll){ll=l;li=i}});const d=P[(li+1)%P.length],al=Math.atan2(d[1]-P[li][1],d[0]-P[li][0])   // machines stand along the longest side
 const mine=M.map(([x,z,u,v])=>[x,z,Math.hypot(u,v)*.95]);const drop=(name,rad,m,a,o={})=>{for(let t=0;t<14;t++){const x=lo[0]+r()*(hi[0]-lo[0]),z=lo[1]+r()*(hi[1]-lo[1]);if(!inside(P,x,z)||edge(P,x,z)<m||mine.some(e=>Math.hypot(e[0]-x,e[1]-z)<e[2]+rad+.15))continue;mine.push([x,z,rad]);put(name,x,z,a,{y,check:false,...o});return [x,z]}return null}
 const area=span*span
 if(area>150&&r()<.8)drop('fans',2.6,2.9,al);if(area>90&&r()<.6)drop('hvac',1.8,2.1,al+(r()<.5?0:Math.PI));if(area>420)for(let i=0;i<Math.min(5,area/420);i++)drop(r()<.5?'hvac':'fans',2.4,2.8,al)
 if(area>220&&r()<.4)drop('duct',2.5,2.8,al+Math.PI/2)
 if(!tall&&h>9&&r()<(st==='apart'||st==='pencil'?.42:.25))drop('tank',1.15,1.4,0,{s:.85+r()*.35})
 // a row of small machines
 if(r()<.55){const n=2+Math.floor(r()*3),p=drop('ac',.5,.8,al+(r()<.5?0:Math.PI));if(p)for(let i=1;i<n;i++){const x=p[0]+Math.cos(al)*i*.98,z=p[1]+Math.sin(al)*i*.98;if(inside(P,x,z)&&edge(P,x,z)>.6&&!mine.slice(0,-1).some(e=>Math.hypot(e[0]-x,e[1]-z)<e[2]+.4))put('ac',x,z,al,{y,check:false})}}
 if(h>12&&r()<.12)drop('dish',1.3,1.5,r()*TAU,{s:.6+r()*.5});if(h>22&&h<150&&r()<.17)drop('mast',.5,.9,r()*TAU,{s:.6+r()*.7})
 if(h>95&&area>500&&cranes<3&&r()<.5){if(drop('crane',2,7,r()*TAU,{s:.62}))cranes++}}
// ---- the square by the station, the shrine in the trees: places of their own
const place=JSON.parse(fs.existsSync(W0+'tools/places.json')?fs.readFileSync(W0+'tools/places.json','utf8'):'[]');for(const [n,x,z,a,o={}]of place)if(!put(n,x,z,a,{on:[1,2,3],...o}))console.log('no room for',n,x,z)
// ---- out
const all=Object.values(out).reduce((s,a)=>s+a.length,0);fs.writeFileSync(G+'kit.json',JSON.stringify(out));console.log('things',all,'solid',solids.length,'kerb stops',runs,'file',(fs.statSync(G+'kit.json').size/1024|0)+' KB');console.log(Object.entries(count).sort((a,b)=>b[1]-a[1]).map(([k,v])=>k+' '+v).join(', '))
// the collision picture: how far to the nearest solid thing, these included
let changed=0;for(const [x,z,a,hx,hz]of solids){const R=14.7+Math.hypot(hx,hz),i0=Math.max(0,Math.floor((x-R-X0)/CL)),i1=Math.min(RW-1,Math.ceil((x+R-X0)/CL)),j0=Math.max(0,Math.floor((z-R-Z0)/CL)),j1=Math.min(RH-1,Math.ceil((z+R-Z0)/CL)),c=Math.cos(a),s=Math.sin(a);for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){const dx=X0+(i+.5)*CL-x,dz=Z0+(j+.5)*CL-z,u=Math.abs(dx*c+dz*s)-hx,v=Math.abs(-dx*s+dz*c)-hz,d=u>0||v>0?Math.hypot(Math.max(u,0),Math.max(v,0)):Math.max(u,v),e=Math.max(0,Math.min(255,Math.round(d*12+80))),k=j*RW+i;if(e<dist[k]){dist[k]=e;changed++}}}
const o=Buffer.from(px);for(let i=0;i<RW*RH;i++)o[i*C]=dist[i];await sharp(o,{raw:{width:RW,height:RH,channels:C}}).png({compressionLevel:9,effort:10}).toFile(G+'collide.png');console.log('collision cells',changed,(fs.statSync(G+'collide.png').size/1024|0)+' KB')
// a map to look at
{const S=Buffer.alloc(RW*RH*3);for(let i=0;i<RW*RH;i++){const g=(px[i*C]-80)/12<0,k=kind[i],c=g?[60,60,66]:k===0?[105,105,110]:k===1?[196,190,180]:[150,180,130];S.set(c,i*3)}const col={vend_a:[255,0,0],vend_b:[255,0,0],vend_c:[255,0,0],vend_d:[255,0,0],bike:[0,90,255],tub:[0,140,0],bench:[150,80,0],ubox_a:[120,0,160],ubox_b:[120,0,160],stairs:[255,140,0],tables:[255,0,200],kiosk:[255,255,0],torii:[255,60,0],shrine:[255,60,0],booth:[0,220,220],post:[230,0,60]};for(const n in out)for(const [x,z]of n==='+lines'?[]:out[n]){const c=col[n]||[250,220,0],i=Math.round((x/100-X0)/CL),j=Math.round((z/100-Z0)/CL);for(let v=-1;v<2;v++)for(let u=-1;u<2;u++){const k=((j+v)*RW+i+u)*3;if(k>=0&&k<S.length)S.set(c,k)}}await sharp(S,{raw:{width:RW,height:RH,channels:3}}).png().toFile(W0+'tmp/furnish.png')}
