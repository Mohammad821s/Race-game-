// The same cars for further away:   node fleetlight.mjs <id> [id ..]      after fleetfull.mjs, which makes them for close by
// near: the full car thinned out to about 12,000 triangles with its wheels, its windows still clear, its picture small.  This is what a car is from the distance table's light model on
// mid, far: a closed skin round it with the car photographed onto it (fleetskin.mjs), its windows dark: from the very light model on.  far has its wheels in it
// Out: cars/out/<id>.json (points, sizes) and its pictures <id>_<n>_c.png, _a.png.  All of them together: fleetpack.mjs
import fs from 'node:fs'
import {enc,lin,sharp} from './kitlib.mjs'
import {FLEET} from './fleetlist.mjs'
import {sorted,seenOnly,boxOf,KIND,joined,disc,drum,faceOf,soup,colourOf,shifted,solidOf,plateMesh} from './fleetconv.mjs'
import {stand} from './fleetfull.mjs'
import {read,lighter} from './fleetfile.mjs'
import {photos,field,net,finder,areas,level} from './fleetskin.mjs'
const IN='D:/Projects/_shibuya/cars/full/',OUT='D:/Projects/_shibuya/cars/out/',t0=Date.now(),say=(...a)=>console.log(((Date.now()-t0)/1000).toFixed(1).padStart(6),...a),count=F=>F.ix.length/3
fs.mkdirSync(OUT,{recursive:true})
// ---- near: out of the full car
const S={pos:3,nor:3,uv:2,tone:4,make:4},LAMPS=[KIND.head,KIND.tail,KIND.stop,KIND.left,KIND.right],both=['Prune','Permissive']
const STEPS=[[.002],[.004,['Prune']],[.006,both,.7],[.009,both,.45],[.013,both,.3],[.018,both,.2],[.025,both,.14],[.035,both,.1],[.05,both,.07]]
const some=(F,f)=>{const map=new Int32Array(F.pos.length/3).fill(-1),ix=[];let n=0;for(let i=0;i<F.ix.length;i+=3)if(f(F.ix[i],F.ix[i+1],F.ix[i+2]))for(let j=0;j<3;j++){const v=F.ix[i+j];ix.push(map[v]<0?(map[v]=n++):map[v])}const o={ix:Uint32Array.from(ix)};for(const k in S){const s=S[k],a=new F[k].constructor(n*s);for(let i=0;i<map.length;i++)if(map[i]>=0)for(let c=0;c<s;c++)a[map[i]*s+c]=F[k][i*s+c];o[k]=a}return o}
const both_=l=>{const o={};for(const k in S){const n=l.reduce((s,F)=>s+F[k].length,0),a=new l[0][k].constructor(n);let at=0;for(const F of l){a.set(F[k],at);at+=F[k].length}o[k]=a}let b=0;o.ix=Uint32Array.from(l.flatMap(F=>{const r=Array.from(F.ix,i=>i+b);b+=F.pos.length/3;return r}));return o}
// how many points of its page lie on a metre (the middle of all triangles)
function density(F,w){const l=[];for(let i=0;i<F.ix.length;i+=3){const v=[F.ix[i],F.ix[i+1],F.ix[i+2]];if(F.make[v[0]*4]<64||F.make[v[0]*4]-64===KIND.plate)continue;const P=v.map(j=>F.pos.subarray(j*3,j*3+3)),U=v.map(j=>F.uv.subarray(j*2,j*2+2)),u=[0,1,2].map(c=>P[1][c]-P[0][c]),q=[0,1,2].map(c=>P[2][c]-P[0][c]),a=Math.hypot(u[1]*q[2]-u[2]*q[1],u[2]*q[0]-u[0]*q[2],u[0]*q[1]-u[1]*q[0]),b=Math.abs((U[1][0]-U[0][0])*(U[2][1]-U[0][1])-(U[2][0]-U[0][0])*(U[1][1]-U[0][1]))*w*w;if(a>1e-7)l.push([Math.sqrt(b/a),a])}l.sort((a,b)=>a[0]-b[0]);let s=0;const all=l.reduce((s,q)=>s+q[1],0);for(const q of l)if((s+=q[1])>all/2)return q[0];return 0}
// as fleetpack.mjs reads it.  own: number of its picture (1 ..), W x H its size there; clear: how solid instead of how much metal
const points=(F,own,W,H,clear=false)=>{const n=F.pos.length/3,uv=new Float32Array(n*2),x=new Float32Array(n*4),col=new Float32Array(n*3),sky=new Float32Array(n);for(let i=0;i<n;i++){const kind=F.make[i*4]&63,pic=F.make[i*4]>63&&own;uv[i*2]=pic?F.uv[i*2]*W:kind===KIND.plate?F.uv[i*2]:-1;uv[i*2+1]=pic?F.uv[i*2+1]*H:kind===KIND.plate?F.uv[i*2+1]:-1;x.set([kind,F.make[i*4+1]/255,(clear?F.make[i*4+3]:F.make[i*4+2])/255,pic?own:0],i*4);for(let c=0;c<3;c++)col[i*3+c]=F.tone[i*4+c];sky[i]=F.tone[i*4+3]}return {pos:F.pos,nor:F.nor,uv,col,x,sky,ix:F.ix}}
async function nearOf(k){
 const h=JSON.parse(fs.readFileSync(IN+k.id+'.json','utf8')),F=read(h,fs.readFileSync(IN+k.id+'.bin')),kind=v=>F.body.make[v*4]&63,G=F.glass
 // lamps of coloured glass belong to what is solid; clear glass over lamps is left out
 const lens=some(G,a=>LAMPS.includes(G.make[a*4]&63)),panes=some(G,a=>(G.make[a*4]&63)===KIND.glass),film=some(G,a=>(G.make[a*4]&63)===KIND.film);for(let i=0;i<film.make.length;i+=4)film.make[i]=KIND.cut+(film.make[i]&64)
 const body=both_([F.body,lens,film]),B=body.make,T=body.tone,inside=(a,b,c)=>{const q=B[a*4]&63;return (q===0||q===2)&&T[a*4+3]+T[b*4+3]+T[c*4+3]<1.3},outer=some(body,(...t)=>!inside(...t)),inner=some(body,inside)
 const n=k.light||7000,a=lighter(outer,n,STEPS),b=lighter(inner,n*.25,STEPS),g=lighter(panes,480,STEPS),w=lighter(F.wheel,900,STEPS)
 // its picture
 let pic=null;if(h.picture){const W0=2048,d=Math.max(density(body,W0),density(F.wheel,W0)*.6)||400,f=Math.max(.11,Math.min(.5,(k.px||105)/d)),size=Math.round(W0*f/4)*4;let U=0,V=0;for(const q of[F.body,F.wheel,F.glass])for(let i=0;i<q.make.length;i+=4)if(q.make[i]>63){U=Math.max(U,q.uv[i/2]);V=Math.max(V,q.uv[i/2+1])}
  const W=Math.min(size,Math.ceil(U*size/4+1)*4),H=Math.min(size,Math.ceil(V*size/4+1)*4),c=await sharp(IN+k.id+'_c.png').removeAlpha().resize(size,size,{kernel:'linear'}).extract({left:0,top:0,width:W,height:H}).raw().toBuffer(),m=await sharp(IN+k.id+'_a.png').extractChannel(0).resize(size,size,{kernel:'linear'}).extract({left:0,top:0,width:W,height:H}).raw().toBuffer();pic={W,H,c,a:m,ready:true,size}}
 const put=(q,clear)=>points(q,pic?1:0,pic?.size||0,pic?.size||0,clear);return {info:h.info,body:put(both_([some(a,()=>true),some(b,()=>true)])),glass:put(some(g,()=>true),true),wheel:put(some(w,()=>true)),pic,had:[count(outer),count(inner),count(panes),count(F.wheel)],film:count(film)}}
// ---- mid and far: the skin
async function build(k){
 const N=await nearOf(k);say(k.id,'near',N.had.join('/'),'->',count(N.body),'glass',count(N.glass),'wheel',count(N.wheel),N.film?'films '+N.film:'','picture',N.pic?N.pic.W+'x'+N.pic.H:'-')
 const {hit,w,wheel,d,plates:tags}=await stand(k),arches=w.drums.map(d=>{const x=d.x>0?d.lo-.03:d.hi+.03;return disc(Math.sign(x)*Math.max(.2,Math.abs(x)),d.y+.03,d.z,d.h/2*1.16,Math.sign(d.x),[.1,.1,.1],14)}),solid=arches.flatMap(m=>{const o=[];for(let i=0;i<m.ix.length;i+=3)o.push([0,1,2].map(j=>Array.from(m.pos.slice(m.ix[i+j]*3,m.ix[i+j]*3+3))));return o})
 const A=sorted(k,seenOnly(w.body,{solid,need:k.need??2}),hit),Aw=sorted({...k,zones:[],head:null,tail:null,left:null,right:null,signal:null,paint:k.rimPaint||null,mask:null,glass:null,noGlass:true},wheel,hit);if(k.look)for(const m of[...A.mats,...Aw.mats])m.look=k.look(m)
 const pics=[N.pic],info=N.info,all=boxOf(A.parts),fl=k.floor??Math.max(.12,all[1]+.02),fx=info.wide/2-.14,z1=all[2]+.3,z2=all[5]-.3,floor=[[[-fx,fl,z1],[fx,fl,z1],[fx,fl,z2]],[[-fx,fl,z1],[fx,fl,z2],[-fx,fl,z2]]],Q=soup(A.parts),F0=photos(Q.P,Q.ix,{solid:[...solid,...floor]}),skin=net(field(F0,all,k.cell||.025)),find=finder(F0,Q.P,Q.ix)
 const soft=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t)},shade=(r,p,g)=>{if(r.t===-2)return [.006,.006,.006,0];const m=Q.tri[r.t][0].mat,q=m.kind===KIND.paint?[0,0,0,1]:m.kind===KIND.glass?[.012,.014,.015,0]:colourOf(Q.tri,r,84),d=1-.72*soft(.007,.024,r.deep);return [q[0]*d,q[1]*d,q[2]*d,(m.kind===KIND.paint?1:m.kind===KIND.mask?q[3]:0)*d]}
 const kindOf=t=>{const q=Q.tri[t][0].mat.kind;return q===KIND.stop?KIND.tail:q},skins=[[k.midTris||1700,84,t=>[...LAMPS,KIND.glass].includes(kindOf(t))?kindOf(t):KIND.mask],[k.farTris||420,26,t=>kindOf(t)===KIND.head||kindOf(t)===KIND.tail?kindOf(t):KIND.mask]].map(([n,px,g],i)=>{const {F,pic}=level(skin,areas(skin,find,g),n,px,find,shade,{max:i?.09:.03}),no=pics.push(pic),l=F.m.length;return {pos:F.pos,nor:F.nor,uv:F.uv,col:new Float32Array(l*3).fill(1),x:Float32Array.from({length:l*4},(_,j)=>{const g=F.m[j>>2];return [g,g===KIND.mask?k.gloss??.24:g===KIND.glass?.08:.3,0,no][j&3]}),ix:F.ix}})
 // number plates, and the picture of a wheel from its side
 const tag=tags.map(t=>{const q=plateMesh(t),n=q.face.length;return {pos:Float32Array.from(q.P),nor:Float32Array.from(q.N),uv:Float32Array.from(q.U),col:Float32Array.from({length:n*3},(_,i)=>q.face[i/3|0]?1:.5),x:Float32Array.from({length:n*4},(_,i)=>[q.face[i>>2]?KIND.plate:0,.43,0,0][i&3]),ix:Uint32Array.from(q.ix)}})
 const R=info.radius,ww=Math.min(.3,d.box[3]-d.box[0]),face=faceOf(Aw.parts,R),no=pics.push(face),tyre=[.17,.17,.17],wmid=drum(R,ww,tyre,face,16,no),small=drum(R,ww,tyre,face,9,no),mid=joined([skins[0],joined(arches),...tag]),far=joined([skins[1],...w.drums.map(q=>shifted(small,Math.sign(q.x)*info.track,R,Math.sign(q.z)*info.base/2,q.x<0))])
 const arr=F=>({pos:Array.from(F.pos,v=>+v.toFixed(4)),nor:Array.from(F.nor,v=>+v.toFixed(3)),uv:Array.from(F.uv,v=>+v.toFixed(3)),col:Array.from(F.col,v=>+v.toFixed(3)),x:Array.from(F.x,v=>+v.toFixed(3)),...F.sky?{sky:Array.from(F.sky,v=>+v.toFixed(3))}:{},ix:Array.from(F.ix)})
 for(const f of fs.readdirSync(OUT))if(f.startsWith(k.id+'_')&&/^_\d_[ca]\.png$/.test(f.slice(k.id.length)))fs.rmSync(OUT+f)
 fs.writeFileSync(OUT+k.id+'.json',JSON.stringify({id:k.id,info,pics:pics.map(p=>p&&{W:p.W,H:p.H}),body:{near:arr(N.body),mid:arr(mid),far:arr(far)},glass:{near:arr(N.glass)},wheel:{near:arr(N.wheel),mid:arr(wmid)}}))
 for(const [n,pic]of pics.entries())if(pic){const {W,H}=pic;let c=pic.c,a=pic.a;if(!pic.ready){c=Buffer.alloc(W*H*3);a=Buffer.alloc(W*H);for(let i=0;i<W*H;i++){for(let j=0;j<3;j++)c[i*3+j]=Math.round(enc(Math.max(0,Math.min(1,pic.c[i*3+j])))*255);a[i]=Math.round(Math.max(0,Math.min(1,pic.a[i]))*255)}}await sharp(c,{raw:{width:W,height:H,channels:3}}).png().toFile(OUT+k.id+'_'+n+'_c.png');await sharp(a,{raw:{width:W,height:H,channels:1}}).png().toFile(OUT+k.id+'_'+n+'_a.png')}
 say(k.id,'light: near',count(N.body)+'+'+count(N.glass)+'+4x'+count(N.wheel),'=',count(N.body)+count(N.glass)+4*count(N.wheel),'mid',count(mid)+'+4x'+count(wmid),'far',count(far),'pictures',pics.map(p=>p?p.W+'x'+p.H:'-').join(' '))
}
if(process.argv[1]?.endsWith('fleetlight.mjs'))for(const id of process.argv.slice(2)){const k=FLEET.find(k=>k.id===id);if(!k){console.log('unknown',id);continue}try{await build(k)}catch(e){console.log('FAILED',id,e.stack.slice(0,900));process.exitCode=1}}
