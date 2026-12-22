// The trains of the town out of one real model ("Semi-Modern Train" by Yarek212, CC BY 4.0), cut into lengths and put together again as the real ones are: four doors a side.   node trainconv.mjs
// in: cars/train/scene.gltf (the file with our own ads, notices and displays in it: trainart.mjs)
// The file has three doors a side, .85 of its units apart, and is the same again from one middle between two doors to the next.  Cut there it gives an end (A), a middle (B) and the front with its cab (C).
// head: A B B C.  middle: A B and the same turned round.  The box on the roof goes to the middle of the car, the pantograph is a thing of its own.
// Out: cars/full/train_h.json/.bin, train_m.json/.bin, one set of pictures for both (train_c, _a, _d, _m.png).  To the game: trainfile.mjs
// SMALL=1: the same for weak phones, about 34,000 triangles a car, its pictures 2048 and 1024 points wide: train_sh, train_sm, train_s_c.png ...  To the game: trainfile.mjs
// LIGHT=1: the same for further away, about 12,500 triangles a car, its picture 1408 points wide: train_lh, train_lm, train_l_c.png, _a.png.  To the game: trainlight.mjs
import fs from 'node:fs'
import {Worker,isMainThread,parentPort,workerData} from 'node:worker_threads'
import {model,enc,lin,Pic} from './kitlib.mjs'
import {OUT,visible,weld,thin,pages,skyOf,savePages,flat,depths,through} from './fleetfull.mjs'
import {KIND} from './fleetconv.mjs'
const t0=Date.now(),say=(...a)=>console.log(((Date.now()-t0)/1000).toFixed(1).padStart(6),...a),SCALE=5.67,Y0=.009,X1=-1.025,X2=-.175,STEP=.85,LIGHT=!!process.env.LIGHT,SMALL=!!process.env.SMALL,TAG=LIGHT?'l':SMALL?'s':'',PAGE=+process.env.PAGE||(LIGHT?1408:SMALL?2048:3520),FULL=+process.env.FULL||(LIGHT?12300:SMALL?31000:110000)
const place=(x,y,z)=>[z*SCALE,(y-Y0)*SCALE,-x*SCALE]
export const LIT=4                                                                                   // a kind of its own: shines by itself (lamps under the ceiling, signs, displays)
if(isMainThread){
model.fine=true;model.big=4096
const M=await model('file:D:/Projects/_shibuya/cars/train/scene.gltf'),matOf=n=>M.parts.find(p=>p.mat.name===n).mat,[K,O,B,T]=['Korpus1','Other','Bot1','Kabina_Tok'].map(matOf);say('read',M.parts.reduce((s,p)=>s+p.ix.length/3,0),'triangles')
// ---- the green of the body becomes the colour of its line: how much of it is there goes into the alpha of the picture
const soft=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t)}
const painted=m=>{const {d,w,h}=m.pic.l[0],o=new Float32Array(d.length);let s=0,n=0;for(let i=0;i<d.length;i+=4){const [r,g,b]=[d[i],d[i+1],d[i+2]],t=soft(1.7,2.6,g/Math.max(1e-4,r))*soft(1.7,2.6,g/Math.max(1e-4,b)),y=Math.min(1,g/.125*.8);if(t>.9){s+=g;n++}o[i]=r*(1-t);o[i+1]=g*(1-t);o[i+2]=b*(1-t);o[i+3]=t*y}say(m.name,'green points',n,'mean',(s/n).toFixed(4));return new Pic(o,w,h)}
const opaque=m=>({...m,mode:'OPAQUE',kind:KIND.plain}),MAT={K:opaque(K),O:opaque(O),B:opaque(B),T:opaque(T),Kp:{...K,name:'body',mode:'OPAQUE',kind:KIND.mask,pic:painted(K)},Op:{...O,name:'doors',mode:'OPAQUE',kind:KIND.mask,pic:painted(O)}}
const bare={mrm:null,nrm:null,glow:null,mode:'OPAQUE'},own=(name,kind,f,rough,metal,o={})=>({name,kind,f,rough,metal,mrf:[rough,metal],pic:null,...bare,...o})
MAT.turn={...MAT.B,name:'wheels',turn:true};MAT.pane=own('window',KIND.glass,[.014,.02,.018,.2],.05,0,{mode:'BLEND'});MAT.front=own('windscreen',KIND.glass,[.01,.012,.012,.24],.05,0,{mode:'BLEND'});MAT.tube=own('tube',LIT,[1,.97,.9,1],.5,.8);MAT.rib=own('rib',KIND.plain,[.05,.055,.066,1],.6,0)
MAT.sign={...K,name:'sign',...bare,kind:LIT,rough:.3,metal:.45,mrf:[.3,.45]};MAT.show={...T,name:'display',...bare,kind:LIT,rough:.15,metal:.3,mrf:[.15,.3]};MAT.head={...K,name:'head lamp',...bare,kind:KIND.head,rough:.1,metal:0,mrf:[.1,0]};MAT.tail=own('tail lamp',KIND.tail,[.55,.012,.014,1],.2,0)
// ---- triangles as they are: three corners of place, direction, place in the picture
const W=8,TRI=W*3
const soupOf=(p,tris)=>{const o=new Float32Array(tris.length*TRI);let q=0;for(const t of tris)for(let j=0;j<3;j++){const v=p.ix[t*3+j];for(let c=0;c<3;c++){o[q+c]=p.pos[v*3+c];o[q+3+c]=p.nor[v*3+c]}o[q+6]=p.uv[v*2];o[q+7]=p.uv[v*2+1];q+=W}return o}
const boxOf=s=>{const b=[1e9,1e9,1e9,-1e9,-1e9,-1e9];for(let i=0;i<s.length;i+=W)for(let c=0;c<3;c++){b[c]=Math.min(b[c],s[i+c]);b[c+3]=Math.max(b[c+3],s[i+c])}return b}
function loose(p){const n=p.pos.length/3,at=new Map(),id=new Int32Array(n),up=new Int32Array(n);for(let i=0;i<n;i++){const k=Math.round(p.pos[i*3]*2e4)+','+Math.round(p.pos[i*3+1]*2e4)+','+Math.round(p.pos[i*3+2]*2e4);if(!at.has(k))at.set(k,i);id[i]=at.get(k);up[i]=i}
 const f=i=>{while(up[i]!==i)i=up[i]=up[up[i]];return i};for(let i=0;i<p.ix.length;i+=3){const a=f(id[p.ix[i]]);up[f(id[p.ix[i+1]])]=a;up[f(id[p.ix[i+2]])]=f(a)}
 const by=new Map();for(let i=0;i<p.ix.length;i+=3){const r=f(id[p.ix[i]]);if(!by.has(r))by.set(r,[]);by.get(r).push(i/3)}return [...by.values()].map(t=>soupOf(p,t))}
// cut along f(corner)=0: [where it is >= 0, the rest]
function cut(s,f){const A=[],R=[],out=(l,q)=>{for(let i=2;i<q.length;i++)l.push(...q[0],...q[i-1],...q[i])}
 for(let i=0;i<s.length;i+=TRI){const v=[0,1,2].map(j=>s.subarray(i+j*W,i+j*W+W)),d=v.map(f);if(d.every(x=>x>=-1e-7)){A.push(...s.subarray(i,i+TRI));continue}if(d.every(x=>x<=1e-7)){R.push(...s.subarray(i,i+TRI));continue}
  const a=[],b=[];for(let j=0;j<3;j++){const k=(j+1)%3;(d[j]>=0?a:b).push([...v[j]]);if(d[j]>=0!==d[k]>=0){const t=d[j]/(d[j]-d[k]),m=Array.from(v[j],(x,c)=>x+(v[k][c]-x)*t);a.push(m);b.push(m)}}out(A,a);out(R,b)}
 return [Float32Array.from(A),Float32Array.from(R)]}
const S4=4096,rectOf=(s,[x0,y0,x1,y1])=>{let rest=[],q=s;for(const f of[v=>v[6]*S4-x0,v=>x1-v[6]*S4,v=>v[7]*S4-y0,v=>y1-v[7]*S4]){const [a,b]=cut(q,f);if(b.length)rest.push(b);q=a;if(!q.length)break}return [q,rest]}
const many=l=>{const o=new Float32Array(l.reduce((s,q)=>s+q.length,0));let n=0;for(const q of l){o.set(q,n);n+=q.length}return o}
const pick=(s,f)=>{const a=[],b=[];for(let i=0;i<s.length;i+=TRI)(f(s.subarray(i,i+TRI))?a:b).push(s.subarray(i,i+TRI));return [many(a),many(b)]}
const uvIn=(t,[x0,y0,x1,y1])=>{const u=(t[6]+t[6+W]+t[6+2*W])/3*S4,v=(t[7]+t[7+W]+t[7+2*W])/3*S4;return u>=x0&&u<=x1&&v>=y0&&v<=y1}
const alphaAt=(m,t)=>{let s=0;for(const [a,b]of[[.33,.33],[.6,.2],[.2,.6],[.2,.2]]){const c=1-a-b;s+=m.pic.at(t[6]*a+t[6+W]*b+t[6+2*W]*c,t[7]*a+t[7+W]*b+t[7+2*W]*c,0)[3]/4}return s}
// ---- what is what.  G: region -> list of [material, triangles]
const G={A:[],B:[],C:[],roof:[],arm:[]},put=(r,m,s)=>{if(s.length)G[r].push([m,s])}
const ADS=[[3278,3109,3632,3405],[3366,3441,3720,3737],[1596,3016,1950,3312],[2449,2817,2803,3113]],LAMPS=[[98,3823,142,3866],[556,3823,600,3866]],TAILS=[[62,3829,82,3862],[618,3829,638,3862]],SIGNS=[[2836,364,3019,407],[3087,364,3159,407]],SHOW=[[1735,1160,2310,1345],[775,3552,1100,3702]],TUBE=[720,3960,1885,4036]
const spots={head:[],tail:[]},glassy={n:0}
for(const p of M.parts)for(let s of loose(p)){const b=boxOf(s),w=b[3]-b[0],cx=(b[0]+b[3])/2,name=p.mat.name;let m={Korpus1:'K',Other:'O',Bot1:'B',Kabina_Tok:'T'}[name]
 // the box on the roof with its rails, and the pantograph on it
 let where=null;if(b[0]>-.66&&b[3]<.03&&b[4]>.655&&b[1]>.62)where=name==='Kabina_Tok'?'arm':/Korpus/.test(name)?'roof':null
 // wheels: to the gauge of our rails, and what brakes them with them
 if(name==='Bot1'){const z=Math.min(Math.abs(b[2]),Math.abs(b[5])),Z=Math.max(Math.abs(b[2]),Math.abs(b[5]));if(b[2]*b[5]>0&&z>.128&&Z<.17){const by=-.0462*Math.sign(b[2]);for(let i=0;i<s.length;i+=W)s[i+2]+=by}if(b[1]<.02&&b[4]>.15)m='turn'}
 // the ads read the right way round on both sides of the car, and the notices at its rear end
 if(name==='Kabina_Tok')for(let i=0;i<s.length;i+=TRI){const t=s.subarray(i,i+TRI),z=t[2]+t[2+W]+t[2+2*W],x=t[0]+t[W]+t[2*W];if(z>0)for(const r of ADS)if(uvIn(t,r)){for(let j=0;j<3;j++)t[7+j*W]=(r[1]+r[3])/S4-t[7+j*W];break}if(x<-5)for(const r of[[1267,1948,1948,2778],[1993,1948,2673,2778]])if(uvIn(t,r)){for(let j=0;j<3;j++)t[6+j*W]=(r[0]+r[2])/S4-t[6+j*W];break}}
 const inside=Math.max(Math.abs(b[2]),Math.abs(b[5]))<.2512&&b[0]>-1.779&&b[3]<.572,sets=[]
 if(m==='K'){let rest=s,q;const take=(r,to,f)=>{const [a,l]=rectOf(rest,r);if(a.length){sets.push([to,a]);f?.(boxOf(a))}rest=many(l.concat(a.length?[]:[new Float32Array(0)]))}
  if(b[3]>.79){for(const r of LAMPS)take(r,'head',b=>spots.head.push(b));for(const r of TAILS)take(r,'tail',b=>spots.tail.push(b));for(const r of SIGNS)take(r,'sign')
   // the windscreen: from the edge of the dark band up.  Its glass is cut out of the front along the picture
   // (the file has it twice, 7 mm behind each other: the one inside goes)
   for(const [r,out]of[[[2700,199.5,3200,342.5],true],[[2700,2797.5,3220,2939.5],false]]){const [gl,r1]=rectOf(rest,r);if(!gl.length)continue;if(out){sets.push(['front',gl]);glassy.n+=gl.length/TRI}else glassy.in=(glassy.in||0)+gl.length/TRI;rest=many(r1)}}
  [q,rest]=pick(rest,t=>uvIn(t,TUBE));if(q.length)sets.push(['tube',q]);
  if(b[1]>.6)[q,rest]=pick(rest,t=>Math.min(t[7],t[7+W],t[7+2*W])*S4>4036&&t[6]*S4>715&&t[6]*S4<3150);else q=[];if(q.length)sets.push(['rib',q]);sets.push([inside?'K':'Kp',rest])}
 else if(m==='O'){const [g,r]=pick(s,t=>alphaAt(O,t)<.6);if(g.length)sets.push(['pane',pick(g,t=>{const n=[0,1,2].map(c=>t[3+c]+t[3+W+c]+t[3+2*W+c]);return Math.abs(n[2])>Math.abs(n[0])?n[2]*(t[2]+t[2+W]+t[2+2*W])>0:n[0]>=0})[0]]);sets.push([inside?'O':'Op',r])}
 else if(m==='T'){let rest=s;for(const r of SHOW){const [a,l]=pick(rest,t=>uvIn(t,r)&&b[3]>.6);if(a.length)sets.push(['show',a]);rest=l}sets.push(['T',rest])}
 else sets.push([m,s])
 for(const [k,q]of sets){if(!q.length)continue;if(where){put(where,k,q);continue}
  const whole=w<.3||b[4]<.18||cx<-1.6||cx>.4;if(whole){put(cx<X1?'A':cx<X2?'B':'C',k,q);continue}
  const [r,a]=cut(q,v=>v[0]-X1),[c,m2]=cut(r,v=>v[0]-X2);put('A',k,a);put('B',k,m2);put('C',k,c)}}
for(const r in G)say('region',r,G[r].reduce((s,q)=>s+q[1].length/TRI,0)|0,'triangles');say('windscreen',glassy.n,'behind it',glassy.in,'lamps',spots.head.length,spots.tail.length)
// ---- as parts in metres: x to the right of the driver, y up from the rail, z back (the front looks to -z)
const parts=[],ARM=[4,.81]      // the pantograph reaches just up to our wire, 5.05 m over the rail
for(const r in G){const by=new Map();for(const [k,s]of G[r]){if(!by.has(k))by.set(k,[]);by.get(k).push(s)}for(const [k,l]of by){const s=many(l),n=s.length/W,p={region:r,mat:MAT[k],pos:new Float32Array(n*3),nor:new Float32Array(n*3),uv:new Float32Array(n*2),col:new Float32Array(n*3).fill(1),ix:Uint32Array.from({length:n},(_,i)=>i)}
 for(let i=0;i<n;i++){p.pos.set(place(s[i*W],s[i*W+1],s[i*W+2]),i*3);if(r==='arm'&&p.pos[i*3+1]>ARM[0])p.pos[i*3+1]=ARM[0]+(p.pos[i*3+1]-ARM[0])*ARM[1];p.nor.set([s[i*W+5],s[i*W+4],-s[i*W+3]],i*3);p.uv.set([s[i*W+6],s[i*W+7]],i*2)}parts.push(p)}}
// ---- what can be seen from outside: also from far below, the lines run high above the streets
const ring=(l,e,n,o=0)=>{for(let i=0;i<n;i++){const a=(i+o)/n*Math.PI*2,c=Math.cos(e*Math.PI/180);l.push([Math.sin(a)*c,Math.sin(e*Math.PI/180),Math.cos(a)*c])}},EYES=(()=>{const l=[];for(const [e,n,o]of[[1,16,0],[11,14,.5],[24,12,0],[42,10,.5],[66,6,0],[-9,14,.5],[-20,14,0],[-33,12,.5],[-50,8,0]])ring(l,e,n,o);l.push([.02,1,.02]);return l.map((d,i)=>[i*.618034%1,d]).sort((a,b)=>a[0]-b[0]).map(q=>q[1])})()
// (slow: kept in cars/train/seen.bin; SEEN=1 does it again)
const KEEP='D:/Projects/_shibuya/cars/train/seen.bin',nameOf=new Map(Object.entries(MAT).map(([k,m])=>[m,k]));let seen
if(process.env.SEEN||!fs.existsSync(KEEP)){const up=p=>p.region==='roof'||p.region==='arm';seen=[...visible(parts.filter(p=>!up(p)),{eyes:EYES,px:120,need:2}),...visible(parts.filter(up),{eyes:EYES,px:120,need:2})];const h=[],bufs=[];for(const p of seen){const a={region:p.region,mat:nameOf.get(p.mat),all:p.mat.all,open:p.mat.open};for(const n of['pos','nor','uv','col','ix']){const v=p[n];a[n]=v.length;bufs.push(Buffer.from(v.buffer,v.byteOffset,v.byteLength))}h.push(a)}const j=Buffer.from(JSON.stringify(h).padEnd(16384));fs.writeFileSync(KEEP,Buffer.concat([j,...bufs]))}
else{const b=fs.readFileSync(KEEP);let at=16384;seen=JSON.parse(b.subarray(0,16384).toString()).map(h=>{const p={region:h.region,mat:MAT[h.mat]};Object.assign(p.mat,{all:h.all,open:h.open});for(const n of['pos','nor','uv','col','ix']){const A=n==='ix'?Uint32Array:Float32Array;p[n]=new A(b.buffer.slice(b.byteOffset+at,b.byteOffset+at+h[n]*4));at+=h[n]*4}return p})}
say('seen from outside',seen.reduce((s,p)=>s+p.ix.length/3,0)|0)
// ---- each region one mesh, thinned; what lies on a cut keeps its place, so that the lengths fit together
const cuts=[X1,X2].map(x=>-x*SCALE),E=LIGHT||SMALL?[[.002],[.004,['Prune']],[.007,['Prune','Permissive']],[.011,['Prune','Permissive']],[.016,['Prune','Permissive']],[.024,['Prune','Permissive']],[.035,['Prune','Permissive']],[.05,['Prune','Permissive']],[.07,['Prune','Permissive']]]:[[.0005],[.001],[.0018],[.003],[.003,['Prune']],[.005,['Prune']],[.004,['Prune','Permissive']],[.007,['Prune','Permissive']],[.011,['Prune','Permissive']],[.016,['Prune','Permissive']]]
const R={},USE={A:1.5,B:2,C:.5,roof:1,arm:.2};let sum=0;for(const r in G){const w=weld(seen.filter(p=>p.region===r));R[r]={k:{gloss:.2,cap:900},mats:w.mats,W:w.M,r};sum+=w.M.ix.length/3*({A:1,B:2,C:1,roof:1,arm:0})[r]}
say('a head would have',sum|0,'triangles');for(const r in R){const t=R[r],n=t.W.ix.length/3,lock=new Uint8Array(t.W.pos.length/3);for(let i=0;i<lock.length;i++)if(cuts.some(c=>Math.abs(t.W.pos[i*3+2]-c)<2e-3))lock[i]=1;
 // so does the edge of what was cut out along the picture, or there are cracks round it
 {const at=i=>[0,1,2].map(c=>Math.round(t.W.pos[i*3+c]*5e3)).join(),out=new Set(),is=t.mats.map(m=>/^(windscreen|head lamp|tail lamp|sign)$/.test(m.name));for(let i=0;i<lock.length;i++)if(is[t.W.m[i]])out.add(at(i));if(out.size)for(let i=0;i<lock.length;i++)if(out.has(at(i)))lock[i]=1}
 t.M=thin(t.W,t.mats,Math.round(n*Math.min(1,FULL/sum)),E,lock);say('  region',r,n|0,'->',t.M.ix.length/3)}
const CAP={body:177,doors:177,Korpus1:80,Other:105,Bot1:80,wheels:90,Kabina_Tok:260,sign:260,'head lamp':260,display:260},pg=pages({capOf:m=>(CAP[m.name]||120)*(LIGHT?.5:SMALL?.64:1),tiny:LIGHT?10:SMALL?11:14,scale0:+process.env.S0||.8},Object.values(R),PAGE);say('page',(pg.used*100).toFixed(0)+' % used, scale',pg.scale.toFixed(2))
// ---- put together: every car in a worker of its own
const thinMat=m=>({name:m.name,kind:m.kind,mode:m.mode,f:m.f,turn:m.turn,pic:m.pic?1:null}),send={spots,R:Object.fromEntries(Object.entries(R).map(([r,t])=>[r,{r,mats:t.mats.map(thinMat),M:t.M,tone:t.tone}])),G:pg.G.map(g=>({r:g.t.r,tris:g.tris,lost:g.lost,uv:g.uv,at:g.at})),fine:!!pg.fine}
await Promise.all(['train_h','train_m'].map(id=>new Promise((ok,no)=>{const w=new Worker(new URL(import.meta.url),{workerData:{...send,id,file:id.replace('_','_'+TAG)}});w.on('message',m=>say(...m));w.on('error',no);w.on('exit',ok)})).concat(savePages({id:LIGHT?'train_l':SMALL?'train_s':'train'},pg)));say('done')
}else{const {spots,R,G:pieces,fine,id,file}=workerData,pg={fine,G:pieces.map(g=>({...g,t:R[g.r]}))},say=(...a)=>parentPort.postMessage(a)
const mid=(A,B)=>(A+B)/2,BOGIE=[-1.3105,.2555],HX=mid(BOGIE[0],BOGIE[1]+STEP),AC=-.312
const CARS={train_h:{x0:HX,set:[['A',0],['B',0],['B',STEP],['C',STEP],['roof',HX+.02-AC]],axles:[-1.4935,-1.127,.072+STEP,.4385+STEP],inner:[-1.768,.558+STEP],ends:[-1.797,.845+STEP]},
 train_m:{x0:X2,set:[['A',0],['B',0],['A',0,1],['B',0,1],['roof',X2-AC]],arm:X2-AC,axles:[-1.4935,-1.127,2*X2+1.127,2*X2+1.4935],inner:[-1.768,2*X2+1.768],ends:[-1.797,2*X2+1.797]}}
// a region at its place: dx along the car in units of the file, turned: round the middle of the car
const put2=(t,dx,x0,turned)=>{const p=t.M.pos.slice(),n=t.M.nor.slice(),z0=-x0*SCALE,d=-dx*SCALE;for(let i=0;i<p.length;i+=3){p[i+2]+=d-z0;if(turned){p[i]=-p[i];p[i+2]=-p[i+2];n[i]=-n[i];n[i+2]=-n[i+2]}}return {...t,from:t,M:{...t.M,pos:p,nor:n}}}
// the folds between two cars: half of the way to the next one
function folds(z,out){const P=[],N=[],ix=[],w=.63,y0=1.05,y1=3.06,L=.31,n=5,q=(a,b,c,d,m)=>{const o=P.length/3;for(const v of[a,b,c,d])P.push(...v);for(let i=0;i<4;i++)N.push(...m);ix.push(o,o+1,o+2,o,o+2,o+3)}
 for(let i=0;i<n;i++)for(const h of[0,1]){const za=z+out*L*(i+h/2)/n,zb=z+out*L*(i+(h+1)/2)/n,a=h?0:.05,b=h?.05:0,s=(h?1:-1)*.72*out;q([w-a,y0+a,za],[w-b,y0+b,zb],[w-b,y1-b,zb],[w-a,y1-a,za],[.69,0,s]);q([-w+a,y0+a,za],[-w+b,y0+b,zb],[-w+b,y1-b,zb],[-w+a,y1-a,za],[-.69,0,s]);q([-w+a,y1-a,za],[w-a,y1-a,za],[w-b,y1-b,zb],[-w+b,y1-b,zb],[0,.69,s]);q([-w+a,y0+a,za],[w-a,y0+a,za],[w-b,y0+b,zb],[-w+b,y0+b,zb],[0,-.69,s])}
 return {P,N,ix}}
// how much light of the lamps under the ceiling reaches a point: the ceiling as a sky of its own, seats, straps and racks stand in the way
const UP=(()=>{const l=[],n=130;for(let i=0;i<n;i++){const y=1-(i+.5)/n*2,r=Math.sqrt(1-y*y),a=i*2.399963;if(y>.12)l.push([Math.cos(a)*r,y,Math.sin(a)*r])}return l})()
function lampOf(list,room){const P=[],ix=[];let n=0;for(const {M,mats}of list){for(let i=0;i<M.ix.length;i+=3){const v=[M.ix[i],M.ix[i+1],M.ix[i+2]],m=mats[M.m[v[0]]];if(through(m)||m.kind===LIT)continue;const y=(M.pos[v[0]*3+1]+M.pos[v[1]*3+1]+M.pos[v[2]*3+1])/3;if(y>room.top-.12)continue;ix.push(v[0]+n,v[1]+n,v[2]+n)}for(const v of M.pos)P.push(v);n+=M.pos.length/3}
 const Q=Float32Array.from(P),I=Uint32Array.from(ix),px=90,sum=list.map(t=>new Float32Array(t.M.pos.length/3)),all=list.map(t=>new Float32Array(t.M.pos.length/3))
 for(const d of UP){const f=flat(Q,d,px),Bf=depths(f,I),{D,U,V,W,H}=f;list.forEach(({M},l)=>{const p=M.pos,q=M.nor;for(let i=0;i<sum[l].length;i++){const c=D[0]*q[i*3]+D[1]*q[i*3+1]+D[2]*q[i*3+2];if(c<=0)continue;all[l][i]+=c;const o=.025,x=p[i*3]+q[i*3]*o,y=p[i*3+1]+q[i*3+1]*o,z=p[i*3+2]+q[i*3+2]*o,X=((U[0]*x+U[1]*y+U[2]*z)*px-f.x0)|0,Y=((V[0]*x+V[1]*y+V[2]*z)*px-f.y0)|0;if(X<0||Y<0||X>=W||Y>=H||D[0]*x+D[1]*y+D[2]*z>Bf[Y*W+X]-.008)sum[l][i]+=c}})}
 return list.map(({M},l)=>sum[l].map((s,i)=>{const p=M.pos,q=M.nor,ny=q[i*3+1],x=p[i*3]+q[i*3]*.03,y=p[i*3+1]+ny*.03,z=p[i*3+2]+q[i*3+2]*.03;if(Math.abs(x)>room.half||y<room.floor||y>room.top||z<room.z0||z>room.z1)return 0
  const open=all[l][i]>.4?s/all[l][i]:.5;return Math.max(.05,Math.min(1,open*(1+ny)/2+.34*(1-ny)/2))}))}
// points as the game reads them.  lamp: goes where a car has how solid it is (full there: no light of its own)
function points(t,ao,lamp,want,to){const {M,mats,from}=t,{P,N,U,Tn,Kn,ix,key}=to,n=M.ix.length/3,pic=t.from.pict2||=(()=>{const m=new Map();for(const g of pg.G)if(g.t===from)g.tris.forEach((q,i)=>{if(!g.lost.has(i))m.set(q,[g,i])});return m})()
 for(let q=0;q<n;q++){const mat=mats[M.m[M.ix[q*3]]];if(!want(mat))continue;const e=pic.get(q),c=from.tone[q],flatMask=mat.kind===KIND.mask&&!e,kd=flatMask?(c[3]>.4?KIND.paint:KIND.plain):mat.kind,f1=Math.min(1,c[3]),tn=flatMask&&c[3]>.4?[f1,f1,f1]:c
  for(let j=0;j<3;j++){const v=e?e[0].at[e[1]*3+j]:M.ix[q*3+j],uv=e?[e[0].uv[(e[1]*3+j)*2],e[0].uv[(e[1]*3+j)*2+1]]:[0,0],tone=e?[1,1,1]:tn.slice(0,3),glass=through(mat)
   const k=[kd+(e?64:0)+(mat.turn?128:0),Math.round(255*Math.max(.04,Math.min(1,kd===KIND.paint?.2:glass?.05:c[4]))),Math.round(255*Math.max(0,Math.min(1,kd===KIND.paint||glass?0:c[5]))),glass?Math.round(255*c[3]):255-Math.round(255*(kd===LIT?0:lamp[v]))],s=t.no+'|'+v+'|'+uv[0].toFixed(5)+','+uv[1].toFixed(5)+'|'+tone.map(x=>Math.round(Math.sqrt(Math.max(0,x))*255)).join()+'|'+k.join()
   let o=key.get(s);if(o===undefined){o=P.length/3;key.set(s,o);for(let a=0;a<3;a++){P.push(M.pos[v*3+a]);N.push(M.nor[v*3+a])}U.push(...uv);Tn.push(...tone.map(x=>Math.sqrt(Math.max(0,Math.min(1,x)))),ao[v]);Kn.push(...k)}ix.push(o)}}}
const fresh=()=>({P:[],N:[],U:[],Tn:[],Kn:[],ix:[],key:new Map()}),made=o=>({pos:Float32Array.from(o.P),nor:Float32Array.from(o.N),uv:Float32Array.from(o.U),tone:Float32Array.from(o.Tn),make:Uint8Array.from(o.Kn),ix:Uint32Array.from(o.ix)})
const spot=b=>place((b[0]+b[3])/2,(b[1]+b[4])/2,Math.abs((b[2]+b[5])/2)),lampPlace=l=>{const q=l.map(spot),m=[0,1,2].map(c=>q.reduce((s,v)=>s+v[c],0)/q.length);return [m[0],m[1],m[2]-STEP*SCALE+HX*SCALE].map(v=>+v.toFixed(3))}
{const c=CARS[id],list=c.set.map(([r,dx,turned],no)=>({...put2(R[r],dx,c.x0,turned),no})),Z=x=>-(x-c.x0)*SCALE,ends=c.ends.map(Z),room={half:.2535*SCALE,floor:(.19-Y0)*SCALE,top:(.636-Y0)*SCALE,z0:Z(c.inner[1]),z1:Z(c.inner[0])},say2=(...a)=>say(id,...a)
 // folds at the ends that meet another car (the front has none)
 const more=[folds(ends[0],1),...id==='train_m'?[folds(ends[1],-1)]:[]],plates=more.flatMap(f=>{const l=[];for(let i=0;i<f.ix.length;i+=3)l.push([0,1,2].map(j=>f.P.slice(f.ix[i+j]*3,f.ix[i+j]*3+3)));return l})
 const ao=skyOf(list.map(t=>t.M),list,plates,95),lamp=lampOf(list,room),body=fresh(),glass=fresh();for(const [i,t]of list.entries()){points(t,ao[i],lamp[i],m=>!through(m),body);points(t,ao[i],lamp[i],through,glass)}
 for(const f of more){const o=body.P.length/3;body.P.push(...f.P);body.N.push(...f.N);for(let i=0;i<f.P.length/3;i++){body.U.push(0,0);body.Tn.push(.36,.36,.37,.6);body.Kn.push(0,225,0,255)}body.ix.push(...f.ix.map(i=>i+o))}
 const out={body:made(body),glass:made(glass)};if(c.arm!==undefined){const t={...put2(R.arm,c.arm,c.x0),no:99},[a]=skyOf([t.M],[t],[]),o=fresh();points(t,a,new Float32Array(a.length),()=>true,o);out.extra=made(o)}
 const box=boxAll([out.body,out.glass]),info={base:+(Math.abs(Z(mid(c.axles[0],c.axles[1]))-Z(mid(c.axles[2],c.axles[3])))).toFixed(3),front:+(-Math.min(...ends)).toFixed(3),rear:+Math.max(...ends).toFixed(3),half:+(.26*SCALE).toFixed(3),high:+box[4].toFixed(3),axles:c.axles.map(x=>+Z(x).toFixed(3)),radius:+(.0765*SCALE).toFixed(3),...id==='train_h'?{head:lampPlace(spots.head),tail:lampPlace(spots.tail)}:{}}
 const head={id,info,picture:true,fine:!!pg.fine,parts:{}},bufs=[];let at=0;for(const n in out){const h=head.parts[n]={};for(const a of['pos','nor','uv','tone','make','ix']){const v=out[n][a],b=Buffer.from(v.buffer,v.byteOffset,v.byteLength);h[a]=[at,v.length];const pad=(4-b.length%4)%4;bufs.push(b,Buffer.alloc(pad));at+=b.length+pad}}fs.writeFileSync(OUT+file+'.bin',Buffer.concat(bufs));fs.writeFileSync(OUT+file+'.json',JSON.stringify(head))
 say2(Object.entries(out).map(([n,o])=>n+' '+o.ix.length/3+' of '+o.pos.length/3+' points').join(', '),JSON.stringify(info))}
function boxAll(l){const b=[1e9,1e9,1e9,-1e9,-1e9,-1e9];for(const o of l)for(let i=0;i<o.pos.length;i++){b[i%3]=Math.min(b[i%3],o.pos[i]);b[i%3+3]=Math.max(b[i%3+3],o.pos[i])}return b}
}
