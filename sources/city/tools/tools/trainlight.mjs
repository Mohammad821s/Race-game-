// The trains for further away, like the light cars (fleetlight.mjs, fleetpack.mjs):   node trainlight.mjs [test]      after trainconv.mjs and LIGHT=1 trainconv.mjs
// near: the light build of the converter, its windows clear, seats and straps in it.  mid: about 200 triangles, a plain hull with the real train photographed straight onto each side; its windows are sheets of their own that show
// what is behind them and how much light falls there, so that they glow at night; wheels and boxes under the floor are cut out of their picture
// out: zone/trains.bin (as fleet.bin), zone/trains.0.ktx2 (2048) and trains_s.0.ktx2 (1024).   test: cars/test/, the picture as PNG
import fs from 'node:fs'
import {enc,lin,fill,sharp} from './kitlib.mjs'
import {read,lighter,best,half} from './fleetfile.mjs'
import {photos} from './fleetskin.mjs'
import {MeshoptEncoder} from 'file:///D:/Projects/_lod-tools/node_modules/meshoptimizer/index.js'
await MeshoptEncoder.ready
const IN='D:/Projects/_shibuya/cars/full/',test=process.argv.includes('test'),Z=test?'D:/Projects/_shibuya/cars/test/':process.env.OUT||'D:/Projects/_shibuya/wt/dist/zone/',t0=Date.now(),say=(...a)=>console.log(((Date.now()-t0)/1000).toFixed(1).padStart(6),...a),S=2048,NEAR=1408,PX=34
fs.mkdirSync(Z,{recursive:true})
const load=id=>{const h=JSON.parse(fs.readFileSync(IN+id+'.json','utf8'));return {h,F:read(h,fs.readFileSync(IN+id+'.bin'))}},count=F=>F.ix.length/3,PLAIN=0,PAINT=1,CUT=2,INSIDE=3,LIT=4,HEAD=6,TAIL=7,MASK=10,SHEET=11,SEAT=15
// ---- near: points as they are packed.  What the lamps under the ceiling reach is a kind of its own (SEAT where it has the colour of the line): there the fourth number of its colour says how much of their light, not how much sky
function near(F,clear=false){const o={pos:[],nor:[],uv:[],col:[],x:[],sky:[],ix:[]},key=new Map();let inside=0
 for(let i=0;i<F.ix.length;i+=3){const v=[F.ix[i],F.ix[i+1],F.ix[i+2]],kind=F.make[v[0]*4]&63,pic=(F.make[v[0]*4]&64)!==0,lamp=clear?[0,0,0]:v.map(j=>1-F.make[j*4+3]/255),ins=!clear&&kind!==LIT&&kind!==HEAD&&kind!==TAIL&&(lamp[0]+lamp[1]+lamp[2])/3>.03;if(ins)inside++
  v.forEach((j,c)=>{const k=j*2+(ins?1:0);let q=key.get(k);if(q===undefined){q=o.sky.length;key.set(k,q);o.pos.push(...F.pos.subarray(j*3,j*3+3));o.nor.push(...F.nor.subarray(j*3,j*3+3));o.uv.push(...pic?[F.uv[j*2]*NEAR,F.uv[j*2+1]*NEAR]:[-1,-1]);o.col.push(...F.tone.subarray(j*4,j*4+3));o.x.push(ins?kind===MASK||kind===PAINT?SEAT:INSIDE:kind,F.make[j*4+1]/255,(clear?F.make[j*4+3]:F.make[j*4+2])/255,0);o.sky.push(ins?lamp[c]:F.tone[j*4+3])}o.ix.push(q)})}
 o.inside=inside;return o}
// ---- the picture of the full train at half its size: what the sides are photographed from
const W2=2048,PIC=await Promise.all([sharp(IN+'train_c.png').removeAlpha().resize(W2,W2,{kernel:'linear'}).raw().toBuffer(),sharp(IN+'train_a.png').extractChannel(0).resize(W2,W2,{kernel:'linear'}).raw().toBuffer()])
const at=(u,v)=>{const [c,a]=PIC,x=Math.max(0,Math.min(W2-1.01,u*W2-.5)),y=Math.max(0,Math.min(W2-1.01,v*W2-.5)),X=x|0,Y=y|0,f=x-X,g=y-Y,o=[0,0,0,0];for(const [dx,dy,k]of[[0,0,(1-f)*(1-g)],[1,0,f*(1-g)],[0,1,(1-f)*g],[1,1,f*g]]){const i=(Y+dy)*W2+X+dx;for(let j=0;j<3;j++)o[j]+=lin(c[i*3+j]/255)*k;o[3]+=a[i]/255*k}return o}
// ---- mid
const OUTLINE=[[1.476,.98],[1.476,3.2],[1.44,3.33],[1.36,3.42],[1.13,3.51],[.75,3.565],[0,3.61]],BOX=[[1.04,3.4],[1.04,3.78],[.62,3.98],[0,4.045]],FLOOR=1
function hull(id,F,info,page,X0,Y0,XT){
 const B=F.body,G=F.glass,nb=B.pos.length/3,tb=count(B),P=new Float32Array(B.pos.length+G.pos.length),ix=new Uint32Array(B.ix.length+G.ix.length);P.set(B.pos);P.set(G.pos,B.pos.length);ix.set(B.ix);ix.set(G.ix.map(i=>i+nb),B.ix.length)
 const head=id==='train_h',zf=-info.front+(head?.03:0),zr=info.rear,ends=[zf-.04,zr+.04]
 // the six sides: which way one looks at it, and how much of it
 const SIDE={L:{d:[-1,0,0],box:[[-9,0,zf-.3],[9,4.1,zr+.4]]},R:{d:[1,0,0],box:[[-9,0,zf-.3],[9,4.1,zr+.4]]},T:{d:[0,1,0],box:[[-1.52,0,zf-.3],[1.52,0,zr+.4]]},D:{d:[0,-1,0],box:[[-1.52,0,zf-.3],[1.52,0,zr+.4]]},F:{d:[0,0,-1],box:[[-1.52,0,0],[1.52,4.1,0]]},Z:{d:[0,0,1],box:[[-1.52,0,0],[1.52,4.1,0]]}}
 const hit=(f,I3,PP,x,y)=>{const X=Math.floor(x*f.px-f.x0),Y=Math.floor(y*f.px-f.y0);if(X<0||Y<0||X>=f.W||Y>=f.H)return null;const t=f.I[Y*f.W+X];if(t<0)return null;const q=[0,1,2].map(j=>{const v=I3[t*3+j]*3;return [f.U[0]*PP[v]+f.U[1]*PP[v+1]+f.U[2]*PP[v+2],f.V[0]*PP[v]+f.V[1]*PP[v+1]+f.V[2]*PP[v+2]]}),D2=(q[1][0]-q[0][0])*(q[2][1]-q[0][1])-(q[2][0]-q[0][0])*(q[1][1]-q[0][1]);let a=1/3,b=1/3;if(Math.abs(D2)>1e-9){a=((q[1][0]-x)*(q[2][1]-y)-(q[2][0]-x)*(q[1][1]-y))/D2;b=((q[2][0]-x)*(q[0][1]-y)-(q[0][0]-x)*(q[2][1]-y))/D2}a=Math.max(0,Math.min(1,a));b=Math.max(0,Math.min(1-a,b));return {t,a,b,c:1-a-b,z:f.Z[Y*f.W+X]}}
 const colour=r=>{const v=[0,1,2].map(j=>B.ix[r.t*3+j]),w=[r.a,r.b,r.c],mix=(A,s,c)=>A[v[0]*s+c]*w[0]+A[v[1]*s+c]*w[1]+A[v[2]*s+c]*w[2],code=B.make[v[0]*4],kind=code&63,q=[0,1,2].map(c=>mix(B.tone,4,c)**2),pic=code&64?at(mix(B.uv,2,0),mix(B.uv,2,1)):[1,1,1,1];return {kind,c:[0,1,2].map(j=>kind===PAINT?0:pic[j]*q[j]),paint:kind===PAINT?1:kind===MASK?pic[3]:0,sky:mix(B.tone,4,3),lamp:1-mix(B.make,4,3)/255}}
 let y0=Y0;const used=[0,0]
 for(const k in SIDE){const s=SIDE[k],[f]=photos(P,ix,{dirs:[s.d],px:PX*2}),[g]=photos(B.pos,B.ix,{dirs:[s.d],px:PX*2}),ab=q=>[f.U[0]*q[0]+f.U[1]*q[1]+f.U[2]*q[2],f.V[0]*q[0]+f.V[1]*q[1]+f.V[2]*q[2]],[p,q]=s.box.map(ab);s.a0=Math.min(p[0],q[0]);s.b1=Math.max(p[1],q[1]);s.W=Math.ceil(Math.abs(q[0]-p[0])*PX);s.H=Math.ceil(Math.abs(q[1]-p[1])*PX);s.ab=ab
  const face=k==='L'||k==='R'?1.47:k==='F'?-zf:k==='Z'?zr:9
  if(k==='F'){s.x=X0;s.y=y0}else if(k==='Z'){s.x=X0+SIDE.F.W+6;s.y=y0;y0+=s.H+6}else if(k==='T'||k==='D'){s.x=XT+(k==='D'?s.W+6:0);s.y=52}else{s.x=X0;s.y=y0;y0+=s.H+6}used[0]=Math.max(used[0],s.x+s.W);used[1]=Math.max(used[1],s.y+s.H);if(s.x+s.W>S||s.y+s.H>S)throw Error(id+' '+k+' runs off the page: '+[s.x,s.y,s.W,s.H])
  for(let j=0;j<s.H;j++)for(let i=0;i<s.W;i++){const o=[0,0,0,0];let n=0,c0=0;for(const [dx,dy]of[[.25,.25],[.75,.25],[.25,.75],[.75,.75]]){const a=s.a0+(i+dx)/PX,b=s.b1-(j+dy)/PX,y=k==='T'||k==='D'?null:b,h=hit(f,ix,P,a,b);let e
     if(!h)e=null
     else if(k==='D'){const q=h.t<tb?colour(h):{c:[.02,.02,.02],sky:.3,paint:0};const d=.25+.75*q.sky;e=[...q.c.map(v=>v*d),1]}
     else if(y!==null&&y<FLOOR){if(h.t>=tb||h.z<(k==='F'||k==='Z'?face-1.6:.15))e=null;else{const q=colour(h),d=.3+.7*q.sky;e=[...q.c.map((v,j)=>v*d+[.24,.46,.07][j]*q.paint*d*.6),1]}}
     else if(h.t>=tb||k!=='T'&&!((k==='L'||k==='R')&&b>3.12)&&face-h.z>.3){const q0=hit(g,B.ix,B.pos,a,b);if(!q0)e=[.2,.23,.26,.25];else{const q=colour(q0),l=Math.max(q.lamp,.05);e=[...q.c.map((v,j)=>(v+[.24,.46,.07][j]*q.paint)*.86),l*.86]}}
     else{const q=colour(h),d=k==='T'?1:.35+.65*q.sky;e=[...q.c.map(v=>v*d),q.paint*(.35+.65*d)]}
     if(e){for(let c=0;c<3;c++)o[c]+=e[c];o[3]+=e[3];c0++}n++}
   const at_=(s.y+j)*S+s.x+i;if(!c0){page.a[at_]=0;page.m[at_]=2;continue}for(let c=0;c<3;c++)page.c[at_*3+c]=o[c]/c0;page.a[at_]=o[3]/n;page.m[at_]=1}}
 // ---- the hull itself
 const M={pos:[],nor:[],uv:[],col:[],x:[],sky:[],ix:[]},poly=(pts,n,k,kind,{rough=.34,metal=0,sky=1,col=[1,1,1],nors}={})=>{const o=M.sky.length,s=k&&SIDE[k];pts.forEach((p,i)=>{M.pos.push(...p);M.nor.push(...(nors?.[i]||n));if(s){const [a,b]=s.ab(p);M.uv.push(s.x+Math.max(.5,Math.min(s.W-.5,(a-s.a0)*PX)),s.y+Math.max(.5,Math.min(s.H-.5,(s.b1-b)*PX)))}else M.uv.push(-1,-1);M.col.push(...col);M.x.push(kind,rough,metal,0);M.sky.push(sky)});for(let i=2;i<pts.length;i++)M.ix.push(o,o+i-1,o+i)}
 const shell=(line,z0,z1,smooth)=>{const N=[];for(let i=1;i<line.length;i++){const dx=line[i][0]-line[i-1][0],dy=line[i][1]-line[i-1][1],l=Math.hypot(dx,dy);N.push([dy/l,-dx/l])}
  const at=(i,seg)=>{if(!smooth)return N[seg];const a=N[i-1]||N[0],b=N[i]||[0,1],l=Math.hypot(a[0]+b[0],a[1]+b[1]);return i===1?N[seg]:[(a[0]+b[0])/l,(a[1]+b[1])/l]}
  for(const s of[1,-1])for(let i=1;i<line.length;i++){const [x0,y0]=line[i-1],[x1,y1]=line[i],a=at(i-1,i-1),b=at(i,i-1),k=Math.abs(N[i-1][0])>.75?s>0?'R':'L':'T';poly([[s*x0,y0,z0],[s*x0,y0,z1],[s*x1,y1,z1],[s*x1,y1,z0]],null,k,MASK,{nors:[[s*a[0],a[1],0],[s*a[0],a[1],0],[s*b[0],b[1],0],[s*b[0],b[1],0]]})}
  for(const [z,k]of[[z0,'F'],[z1,'Z']])poly([...line.map(([x,y])=>[x,y,z]),...line.slice(0,-1).reverse().map(([x,y])=>[-x,y,z])],[0,0,k==='F'?-1:1],k,MASK)}
 shell(OUTLINE,zf,zr,true);const ac=head?-.11:0;shell(BOX,ac-1.96,ac+1.96,false)
 // windows: the panes of the full one, the two halves of a window as one sheet
 const panes=[],up=Int32Array.from({length:G.pos.length/3},(_,i)=>i),root=i=>{while(up[i]!==i)i=up[i]=up[up[i]];return i};for(let i=0;i<G.ix.length;i+=3){up[root(G.ix[i+1])]=root(G.ix[i]);up[root(G.ix[i+2])]=root(G.ix[i])}
 const by=new Map();for(let i=0;i<up.length;i++){const k=root(i);let b=by.get(k);if(!b)by.set(k,b=[1e9,1e9,1e9,-1e9,-1e9,-1e9]);for(let c=0;c<3;c++){b[c]=Math.min(b[c],G.pos[i*3+c]);b[c+3]=Math.max(b[c+3],G.pos[i*3+c])}}
 for(const b of by.values())if(Math.abs(b[0])>1.4&&b[3]-b[0]<.1){const s=Math.sign(b[0]),wide=b[5]-b[2]>.8,o=panes.find(q=>q.s===s&&Math.abs(q.z0-b[2])<.05);if(o){o.y0=Math.min(o.y0,b[1]);o.y1=Math.max(o.y1,b[4])}else panes.push({s,z0:b[2],z1:b[5],y0:wide?1.86:b[1],y1:b[4]})}
 for(const w of panes)poly([[w.s*1.488,w.y0,w.z0],[w.s*1.488,w.y0,w.z1],[w.s*1.488,w.y1,w.z1],[w.s*1.488,w.y1,w.z0]],[w.s,0,0],w.s>0?'R':'L',SHEET,{rough:.12})
 // what lies under the floor: a cut-out at each side, a sheet below, the ends
 for(const s of[1,-1])poly([[s*1.3,0,zf],[s*1.3,0,zr],[s*1.3,FLOOR,zr],[s*1.3,FLOOR,zf]],[s,0,0],s>0?'R':'L',CUT,{rough:.7,sky:.45})
 poly([[-1.3,.6,zf],[1.3,.6,zf],[1.3,.6,zr],[-1.3,.6,zr]],[0,-1,0],'D',PLAIN,{rough:.8,sky:.35});for(const [z,k]of[[ends[0],'F'],[ends[1],'Z']])poly([[-1.35,.1,z],[1.35,.1,z],[1.35,FLOOR+.02,z],[-1.35,FLOOR+.02,z]],[0,0,k==='F'?-1:1],k,CUT,{rough:.7,sky:.6})
 for(const [z,out]of[[zr,1],...head?[]:[[zf,-1]]]){const e=z+out*.31,dark={rough:.9,sky:.6,col:[.36,.36,.37]};for(const s of[1,-1])poly([[s*.63,1.05,z],[s*.63,1.05,e],[s*.63,3.06,e],[s*.63,3.06,z]],[s,0,0],null,PLAIN,dark);poly([[-.63,3.06,z],[.63,3.06,z],[.63,3.06,e],[-.63,3.06,e]],[0,1,0],null,PLAIN,dark)}
 // the front: windscreen, signs, lamps
 if(head){poly([[-1.36,2.05,zf-.012],[1.36,2.05,zf-.012],[1.36,2.86,zf-.012],[-1.36,2.86,zf-.012]],[0,0,-1],'F',SHEET,{rough:.1})
  const spot=new Map();for(let i=0;i<B.ix.length;i+=3){const v=B.ix[i],k=B.make[v*4]&63;if((k===LIT||k===HEAD||k===TAIL)&&B.pos[v*3+2]<zf+.4&&B.nor[v*3+2]<-.5){const m=[0,1,2].map(j=>B.ix[i+j]*3),x=(B.pos[m[0]]+B.pos[m[1]]+B.pos[m[2]])/3,key=k+(k===LIT?x<-.4||x>.62?'b':'a':x<0?'b':'a');let b=spot.get(key);if(!b)spot.set(key,b=[1e9,1e9,-1e9,-1e9,k]);for(const j of m){b[0]=Math.min(b[0],B.pos[j]);b[1]=Math.min(b[1],B.pos[j+1]);b[2]=Math.max(b[2],B.pos[j]);b[3]=Math.max(b[3],B.pos[j+1])}}}
  say(id,'on the front',[...spot].map(([k,b])=>k+' '+b.slice(0,4).map(v=>v.toFixed(2)).join(' ')).join(' | '));for(const b of spot.values())poly([[b[0],b[1],zf-.02],[b[2],b[1],zf-.02],[b[2],b[3],zf-.02],[b[0],b[3],zf-.02]],[0,0,-1],'F',b[4],{rough:.2,metal:b[4]===LIT?.45:0})}
 say(id,'mid',M.ix.length/3,'triangles, windows',panes.length,'picture up to',used.join(' '));return M}
// ---- one page: the near picture at the top left, the sides beside and below it
const page={c:new Float32Array(S*S*3),a:new Float32Array(S*S),m:new Uint8Array(S*S)},lay=(W,H,x0,y0,f)=>{for(let y=0;y<H;y++)for(let x=0;x<W;x++){const o=(y0+y)*S+x0+x,q=f(y*W+x);page.c.set(q.slice(0,3),o*3);page.a[o]=q[3];page.m[o]=1}}
{const [c,a]=await Promise.all([sharp(IN+'train_l_c.png').removeAlpha().raw().toBuffer(),sharp(IN+'train_l_a.png').extractChannel(0).raw().toBuffer()]);lay(NEAR,NEAR,0,0,i=>[lin(c[i*3]/255),lin(c[i*3+1]/255),lin(c[i*3+2]/255),a[i]/255])}
lay(44,44,S-48,0,()=>[1,1,1,1]);const WHITE=[S-26,22],T={}                                          // plain faces look there
for(const id of['train_h','train_m']){
 const {h,F:L}=load(id.replace('_','_l')),B=lighter(L.body,12300,[[.02,['Prune']],[.03,['Prune']],[.05,['Prune']],[.08,['Prune']]]),n=near(B);say(id,'near',count(L.body),'->',count(B),'inside',n.inside,'glass',count(L.glass))
 T[id]={info:h.info,near:n,mid:hull(id,load(id).F,h.info,page,id==='train_h'?4:4+Math.ceil(20.6*PX)+10,NEAR+6,id==='train_h'?NEAR+6:NEAR+6+2*(Math.ceil(3.04*PX)+6))};T[id+'_g']={near:near(L.glass,true),clear:true}
 if(L.extra){const e=L.extra,m=lighter(e,130,[[.01],[.02,['Prune']],[.03,['Prune','Permissive'],.5],[.05,['Prune','Permissive'],.2],[.09,['Prune','Permissive'],.1]]);T.train_p={near:near(e),mid:near(m)};say('pantograph',count(e),count(m))}}
// ---- points: as fleetpack.mjs
const TABLE={},parts=[],b8=v=>Math.round(Math.max(0,Math.min(1,v))*255)
const pack=(F,R,clear)=>{const n=F.pos.length/3,b=Buffer.alloc(n*20);for(let i=0;i<n;i++){for(let c=0;c<3;c++)b.writeInt16LE(Math.round(F.pos[i*3+c]/R*32767),i*20+c*2);const l=Math.hypot(F.nor[i*3],F.nor[i*3+1],F.nor[i*3+2])||1,pic=F.uv[i*2]>=0
  b[i*20+6]=clear?0:Math.round(Math.max(0,Math.min(1,F.x[i*4+2]))*15)<<4;b[i*20+7]=clear?b8(F.x[i*4+2]):b8(F.sky[i]);for(let c=0;c<3;c++)b.writeInt8(Math.round(F.nor[i*3+c]/l*127),i*20+8+c);b[i*20+11]=b8(F.x[i*4+1]);const [u,v]=pic?[F.uv[i*2],F.uv[i*2+1]]:WHITE
  b.writeUInt16LE(Math.round(Math.max(0,Math.min(1,u/S))*65535),i*20+12);b.writeUInt16LE(Math.round(Math.max(0,Math.min(1,v/S))*65535),i*20+14);for(let c=0;c<3;c++)b[i*20+16+c]=b8(F.col[i*3+c]);b[i*20+19]=F.x[i*4]}
 const ix=Uint32Array.from(F.ix),[re,un]=MeshoptEncoder.reorderMesh(ix,true,true),out=new Uint8Array(un*20);for(let i=0;i<n;i++)if(re[i]!==0xffffffff)out.set(b.subarray(i*20,i*20+20),re[i]*20)
 const ev=MeshoptEncoder.encodeVertexBufferLevel(out,un,20,2,0),ei=MeshoptEncoder.encodeIndexBuffer(new Uint8Array(ix.buffer),ix.length,4);parts.push(ev,ei);return [un,ix.length,ev.length,ei.length]}
for(const id in T){const o=T[id],box=[1e9,1e9,1e9,-1e9,-1e9,-1e9];let R=0;for(const l of['near','mid'])if(o[l])for(let i=0;i<o[l].pos.length;i++){const v=o[l].pos[i];R=Math.max(R,Math.abs(v));box[i%3]=Math.min(box[i%3],v);box[i%3+3]=Math.max(box[i%3+3],v)}
 const q=TABLE[id]={k:+(R*1.0001).toFixed(5),box:box.map(v=>+v.toFixed(3)),...o.info?{info:o.info}:{},...o.clear?{clear:true}:{}};for(const l of['near','mid'])if(o[l])q[l]=pack(o[l],q.k,o.clear)}
const head=Buffer.from(JSON.stringify({layers:1,size:S,sky:true,things:TABLE})),pad=(4-head.length%4)%4,h8=Buffer.alloc(8);h8.writeUInt32LE(0x3154494b,0);h8.writeUInt32LE(head.length+pad,4)
const bin=Buffer.concat([h8,head,Buffer.alloc(pad,32),...parts.map(p=>Buffer.from(p))]);fs.writeFileSync(Z+'trains.bin',bin);say('trains.bin',(bin.length/1024|0)+' KB')
// what no picture covers takes the colour beside it; what is cut out keeps an alpha of 0
fill(page.c,page.m.map(v=>v===1?1:0),S,S);const d=Buffer.alloc(S*S*4);for(let i=0;i<S*S;i++){for(let j=0;j<3;j++)d[i*4+j]=b8(enc(Math.max(0,Math.min(1,page.c[i*3+j]))));d[i*4+3]=Math.round(page.m[i]?Math.max(0,Math.min(1,page.a[i]))*255:255)}
if(test){await sharp(d,{raw:{width:S,height:S,channels:4}}).removeAlpha().png().toFile(Z+'trains_c.png');await sharp(d,{raw:{width:S,height:S,channels:4}}).extractChannel(3).png().toFile(Z+'trains_a.png')}
else if(!process.env.NOPICS)for(const [n,q,w]of[['trains',d,S],['trains_s',half(d,S),S/2]]){const [o,r]=best(q,w,[200,255]);fs.writeFileSync(Z+n+'.0.ktx2',o);say(n,o.length>>10,'KB apart',r.map(v=>v.toFixed(1)).join('/'))}
