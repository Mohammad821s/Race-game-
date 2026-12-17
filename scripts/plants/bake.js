// Rebuilds a scanned plant as light geometry: a simplified trunk plus leaf cards whose pictures are taken from the scan
// itself. Runs in a browser page (see build.mjs), because the cards are drawn by the graphics card.
import * as T from 'three'
import {MeshoptSimplifier} from '/node_modules/meshoptimizer/meshopt_simplifier.js'
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
const random=s=>()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}
const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v))
const smooth=(a,b,x)=>{x=clamp((x-a)/(b-a));return x*x*(3-2*x)}

// Every triangle of the scan in one list per material, in metres, standing on the ground.
function read(scene,{pick,scale=1,place}){
 scene.updateMatrixWorld(true);const sets=[]
 const add=(o,extra)=>{
  const g=o.geometry,p=g.attributes.position,u=g.attributes.uv,n=g.attributes.normal,ix=g.index,N=ix?ix.count:p.count
  const m=(extra||new T.Matrix4()).clone().multiply(new T.Matrix4().makeScale(scale,scale,scale)).multiply(o.matrixWorld),nm=new T.Matrix3().getNormalMatrix(m)
  const pos=new Float32Array(N*3),uv=new Float32Array(N*2),nor=new Float32Array(N*3),v=V()
  for(let i=0;i<N;i++){const k=ix?ix.getX(i):i
   v.fromBufferAttribute(p,k).applyMatrix4(m);pos[i*3]=v.x;pos[i*3+1]=v.y;pos[i*3+2]=v.z
   if(u){uv[i*2]=u.getX(k);uv[i*2+1]=u.getY(k)}
   if(n){v.fromBufferAttribute(n,k).applyMatrix3(nm).normalize();nor[i*3]=v.x;nor[i*3+1]=v.y;nor[i*3+2]=v.z}}
  sets.push({name:o.material.name,mat:o.material,pos,uv,nor,n:N/3})
 }
 const meshes=[];scene.traverse(o=>{if(o.isMesh&&(!pick||new RegExp(pick,'i').test(o.name+' '+o.parent?.name)))meshes.push(o)})
 if(place)place(meshes,add);else for(const o of meshes)add(o)
 return sets
}
const join=sets=>{const n=sets.reduce((s,q)=>s+q.n,0),o={pos:new Float32Array(n*9),uv:new Float32Array(n*6),nor:new Float32Array(n*9),n,groups:[]};let k=0
 for(const s of sets){o.pos.set(s.pos,k*9);o.uv.set(s.uv,k*6);o.nor.set(s.nor,k*9);o.groups.push({start:k,n:s.n,mat:s.mat});k+=s.n}return o}

// ---- Pictures ---------------------------------------------------------------------------------------------------------
// One atlas of square or long cells. Each picture is drawn four times larger and averaged.
class Atlas{
 constructor(R,w,h){this.R=R;this.w=w;this.h=h;this.data=new Float32Array(w*h*4)}
 // soup: {pos (already in card space, x -1..1, y 0..1 or -1..1), uv, n, groups}; cell in pixels; box: [x0,x1,y0,y1,z0,z1]
 draw(soup,[cx,cy,cw,ch],box,look={}){
  const S=4,W=cw*S,H=ch*S,{R}=this,scene=new T.Scene(),cam=new T.OrthographicCamera(box[0],box[1],box[3],box[2],0,box[5]-box[4]+.02)
  cam.position.z=box[5]+.01;cam.updateMatrixWorld()
  const made=[]
  for(const g of soup.groups){if(!g.n)continue
   const geo=new T.BufferGeometry();geo.setAttribute('position',new T.BufferAttribute(soup.pos.subarray(g.start*9,(g.start+g.n)*9),3));geo.setAttribute('uv',new T.BufferAttribute(soup.uv.subarray(g.start*6,(g.start+g.n)*6),2))
   const map=g.mat.map,cut=g.mat.transparent||g.mat.alphaTest>0||g.cut
   const m=new T.ShaderMaterial({side:T.DoubleSide,uniforms:{map:{value:map},has:{value:map?1:0},tint:{value:g.mat.color},cut:{value:cut?.42:-1},deep:{value:new T.Vector2(box[4],box[5])},shadeLow:{value:look.low??.45},relief:{value:look.relief??.8}},
    vertexShader:'varying vec2 u;varying float z;varying vec3 q;void main(){u=uv;z=position.z;q=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:'uniform sampler2D map;uniform float has,cut,shadeLow,relief;uniform vec3 tint;uniform vec2 deep;varying vec2 u;varying float z;varying vec3 q;void main(){vec3 n=normalize(cross(dFdx(q),dFdy(q)));if(n.z<0.)n=-n;float lit=clamp(dot(n,normalize(vec3(-.45,.6,.65))),0.,1.);vec4 c=has>.5?texture2D(map,u):vec4(1.);if(c.a<cut)discard;vec3 k=c.rgb*tint;k*=mix(shadeLow,1.,smoothstep(deep.x,mix(deep.x,deep.y,.7),z))*mix(1.,.5+.72*lit,relief);gl_FragColor=vec4(pow(k,vec3(1./2.2)),1.);}'})
   const o=new T.Mesh(geo,m);o.frustumCulled=false;scene.add(o);made.push(geo,m)}
  const rt=new T.WebGLRenderTarget(W,H);R.setRenderTarget(rt);R.setClearColor(0,0);R.clear();R.render(scene,cam)
  const px=new Uint8Array(W*H*4);R.readRenderTargetPixels(rt,0,0,W,H,px);R.setRenderTarget(null);rt.dispose();for(const m of made)m.dispose()
  let cover=0
  for(let y=0;y<ch;y++)for(let x=0;x<cw;x++){let r=0,g=0,b=0,a=0
   for(let j=0;j<S;j++)for(let i=0;i<S;i++){const k=((y*S+j)*W+x*S+i)*4;if(px[k+3]>127){r+=px[k];g+=px[k+1];b+=px[k+2];a++}}
   // Row 0 of the atlas is its top, as in an image file.
   const o=((cy+ch-1-y)*this.w+cx+x)*4;if(a){this.data[o]=r/a;this.data[o+1]=g/a;this.data[o+2]=b/a}this.data[o+3]=a/(S*S)*255;cover+=a/(S*S)}
  return cover/(cw*ch)
 }
 // Colour spreads into the empty parts, so no dark rim shows where a card ends.
 finish(){
  const {w,h,data}=this;let todo=true
  const full=new Uint8Array(w*h);for(let i=0;i<w*h;i++)full[i]=data[i*4+3]>0?1:0
  for(let pass=0;pass<48&&todo;pass++){todo=false;const next=[]
   for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=y*w+x;if(full[i])continue;let r=0,g=0,b=0,n=0
    for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){const X=x+dx,Y=y+dy;if(X<0||Y<0||X>=w||Y>=h)continue;const k=Y*w+X;if(full[k]){r+=data[k*4];g+=data[k*4+1];b+=data[k*4+2];n++}}
    if(n)next.push([i,r/n,g/n,b/n])}
   for(const [i,r,g,b] of next){data[i*4]=r;data[i*4+1]=g;data[i*4+2]=b;full[i]=1;todo=true}}
  return new Uint8ClampedArray(data)
 }
}
// ---- Geometry ---------------------------------------------------------------------------------------------------------
class Mesh{
 constructor(){this.pos=[];this.nor=[];this.uv=[];this.col=[];this.mix=[];this.idx=[]}
 vert(p,n,u,v,c,flutter,phase,kind){this.pos.push(p.x,p.y,p.z);this.nor.push(n.x,n.y,n.z);this.uv.push(u,v);this.col.push(c,c,c);this.mix.push(flutter,phase,kind);return this.pos.length/3-1}
 get tris(){return this.idx.length/3}
}
function simplify(soup,target,error=.6){
 // Weld by place and texture spot, then collapse.
 const map=new Map(),pos=[],uv=[],nor=[],idx=new Uint32Array(soup.n*3),b=new T.Box3().setFromArray(soup.pos),q=Math.max(...b.getSize(V()).toArray())/40000
 for(let i=0;i<soup.n*3;i++){const k=Math.round(soup.pos[i*3]/q)+','+Math.round(soup.pos[i*3+1]/q)+','+Math.round(soup.pos[i*3+2]/q)+','+Math.round(soup.uv[i*2]*400)+','+Math.round(soup.uv[i*2+1]*400)
  let j=map.get(k);if(j===undefined){j=pos.length/3;map.set(k,j);pos.push(soup.pos[i*3],soup.pos[i*3+1],soup.pos[i*3+2]);uv.push(soup.uv[i*2],soup.uv[i*2+1]);nor.push(soup.nor[i*3],soup.nor[i*3+1],soup.nor[i*3+2])}idx[i]=j}
 const P=new Float32Array(pos),A=new Float32Array(pos.length/3*5);for(let i=0;i<P.length/3;i++)A.set([nor[i*3],nor[i*3+1],nor[i*3+2],uv[i*2],uv[i*2+1]],i*5)
 let [out]=MeshoptSimplifier.simplifyWithAttributes(idx,P,3,A,5,[.15,.15,.15,.08,.08],null,target*3,error,['Prune','Permissive'])
 if(out.length>target*3*1.25)[out]=MeshoptSimplifier.simplifySloppy(idx,P,3,null,target*3,.2)
 return {idx:out,pos:P,uv,nor}
}
// ---- Parts of a plant -------------------------------------------------------------------------------------------------
function addWood(out,soup,tris,H,error){
 if(!soup.n)return
 const s=simplify(soup,tris,error),seen=new Map()
 for(const i of s.idx){let j=seen.get(i);if(j===undefined){
  const p=V(s.pos[i*3],s.pos[i*3+1],s.pos[i*3+2]),n=V(s.nor[i*3],s.nor[i*3+1],s.nor[i*3+2]).normalize()
  j=out.vert(p,n,s.uv[i*2],s.uv[i*2+1],.55+.45*smooth(0,H*.05,p.y),0,0,1);seen.set(i,j)}out.idx.push(j)}
}
// Separate pieces of a soup, by touching corners.
function pieces(soup){
 const N=soup.n*3,parent=new Int32Array(soup.n).map((_,i)=>i),find=i=>{while(parent[i]!==i)i=parent[i]=parent[parent[i]];return i},map=new Map()
 for(let i=0;i<N;i++){const k=soup.pos[i*3].toFixed(3)+','+soup.pos[i*3+1].toFixed(3)+','+soup.pos[i*3+2].toFixed(3),t=i/3|0,o=map.get(k);if(o===undefined)map.set(k,t);else parent[find(t)]=find(o)}
 const sets=new Map();for(let t=0;t<soup.n;t++){const r=find(t);if(!sets.has(r))sets.set(r,[]);sets.get(r).push(t)}return [...sets.values()]
}
const centre=(soup,t)=>V((soup.pos[t*9]+soup.pos[t*9+3]+soup.pos[t*9+6])/3,(soup.pos[t*9+1]+soup.pos[t*9+4]+soup.pos[t*9+7])/3,(soup.pos[t*9+2]+soup.pos[t*9+5]+soup.pos[t*9+8])/3)
const area=(soup,t)=>{const a=soup.pos,k=t*9,x=a[k+3]-a[k],y=a[k+4]-a[k+1],z=a[k+5]-a[k+2],X=a[k+6]-a[k],Y=a[k+7]-a[k+1],Z=a[k+8]-a[k+2];return Math.hypot(y*Z-z*Y,z*X-x*Z,x*Y-y*X)/2}
// Picks triangles and moves them into card space.
function cut(soup,tris,to){
 const pos=new Float32Array(tris.length*9),uv=new Float32Array(tris.length*6),groups=[],p=V();let k=0
 for(const g of soup.groups){const start=k;for(const t of tris){if(t<g.start||t>=g.start+g.n)continue
   for(let c=0;c<3;c++){p.set(soup.pos[t*9+c*3],soup.pos[t*9+c*3+1],soup.pos[t*9+c*3+2]);to(p);pos[k*9+c*3]=p.x;pos[k*9+c*3+1]=p.y;pos[k*9+c*3+2]=p.z}
   if(g.lift)for(let c=0;c<3;c++)pos[k*9+c*3+2]=Math.min(pos[k*9+c*3+2]+g.lift,g.most);
   uv.set(soup.uv.subarray(t*6,t*6+6),k*6);k++}
  groups.push({start,n:k-start,mat:g.mat,cut:g.cut})}
 return {pos,uv,n:k,groups}
}
// Palm fronds: each one is unrolled along its stalk, photographed flat, and laid back on a bent strip.
function fronds(R,cfg,leaf,stalk,size,rand){
 const list=[]
 for(const tris of pieces(stalk)){
  let a=V(),far=0;const pts=[];for(const t of tris)pts.push(centre(stalk,t))
  const b=new T.Box3().setFromPoints(pts);if(b.getSize(V()).length()<size*(cfg.least||.12))continue
  const axis=cfg.axis(pts)
  // The end beside the trunk is the base.
  let base=pts[0],tip=pts[0];for(const p of pts){const d=p.distanceTo(axis);if(d<base.distanceTo(axis))base=p;if(d>tip.distanceTo(axis))tip=p}
  if(base.distanceTo(tip)<size*(cfg.least||.12))continue
  const dir=tip.clone().sub(base),L=dir.length();dir.normalize()
  const n=6,bins=Array.from({length:n+1},()=>[V(),0]);for(const p of pts){const k=Math.round(clamp(p.clone().sub(base).dot(dir)/L)*n);bins[k][0].add(p);bins[k][1]++}
  const line=bins.map(([s,c],k)=>c?s.divideScalar(c):base.clone().addScaledVector(dir,L*k/n));list.push({line,tris:[]})
 }
 // Every leaflet goes to the nearest stalk.
 const pts=list.map(f=>f.line)
 for(const g of pieces(leaf)){const c=V();for(const t of g)c.add(centre(leaf,t));c.divideScalar(g.length);let best=1e9,w=null
  for(const f of list)for(let k=0;k<f.line.length-1;k++){const a=f.line[k],b=f.line[k+1],ab=b.clone().sub(a),u=clamp(c.clone().sub(a).dot(ab)/ab.lengthSq(),0,k===f.line.length-2?3:1),d=a.clone().addScaledVector(ab,u).distanceToSquared(c);if(d<best){best=d;w=f}}
  if(w)w.tris.push(...g)}
 const usual=list.map(f=>f.tris.length).sort((a,b)=>a-b)[list.length>>1],good=list.filter(f=>f.tris.length>Math.max(8,usual*.3))
 for(const f of good){
  // The stalk goes on to the last leaflet.
  const a=f.line.at(-2),b=f.line.at(-1),d=b.clone().sub(a).normalize();let more=0;for(const t of f.tris)more=Math.max(more,centre(leaf,t).sub(b).dot(d));if(more>.02)f.line.push(b.clone().addScaledVector(d,more))
  const crv=new T.CatmullRomCurve3(f.line);f.L=crv.getLength();f.at=crv.getSpacedPoints(24)
  const mean=V();for(const p of f.at)mean.add(p);mean.divideScalar(25);f.mid=mean
  // Sideways is across the stalk and level.
  f.frame=f.at.map((p,i)=>{const t=f.at[Math.min(24,i+1)].clone().sub(f.at[Math.max(0,i-1)]).normalize();return {p,t,s:null,n:null}})
  const c=V();let best=null
  // The flat side: least spread of the leaflets.
  let sxx=0,sxy=0,syy=0;const t0=f.at[24].clone().sub(f.at[0]).normalize(),e1=V(0,1,0).cross(t0);if(e1.lengthSq()<1e-4)e1.set(1,0,0);e1.normalize();const e2=t0.clone().cross(e1).normalize()
  for(const t of f.tris){const q=centre(leaf,t);let k=0,bd=1e9;for(let i=0;i<25;i++){const d=f.at[i].distanceToSquared(q);if(d<bd){bd=d;k=i}}q.sub(f.at[k]);const x=q.dot(e1),y=q.dot(e2);sxx+=x*x;sxy+=x*y;syy+=y*y}
  const ang=.5*Math.atan2(2*sxy,sxx-syy);f.side=e1.clone().multiplyScalar(Math.cos(ang)).addScaledVector(e2,Math.sin(ang)).normalize()
  for(const q of f.frame){q.s=f.side.clone().addScaledVector(q.t,-f.side.dot(q.t)).normalize();q.n=q.t.clone().cross(q.s).normalize();if(q.n.y<0){q.n.negate();q.s.negate()}}
  const to=p=>{let k=0,bd=1e9;for(let i=0;i<25;i++){const d=f.at[i].distanceToSquared(p);if(d<bd){bd=d;k=i}}const q=f.frame[k],v=p.clone().sub(q.p);const y=(k/24*f.L+v.dot(q.t))/f.L;p.set(v.dot(q.s),y,v.dot(q.n));return p}
  f.to=to
  // Half width, and how far the leaflets fold up or down.
  const ws=[];let fold=0,fw=0;for(const t of f.tris){const q=to(centre(leaf,t));ws.push(Math.abs(q.x));fold+=q.z*Math.abs(q.x);fw+=q.x*q.x}ws.sort((a,b)=>a-b)
  f.W=ws[ws.length*.985|0]*1.06+.02;f.fold=clamp(fold/fw,-1.2,1.2)
 }
 return good
}
// Leaves in balls: each ball becomes a few crossed cards.
function balls(soup,K,rand){
 const S=Math.min(90000,soup.n*2),acc=new Float64Array(soup.n);let sum=0;for(let t=0;t<soup.n;t++)acc[t]=sum+=area(soup,t)
 const pts=[];for(let i=0;i<S;i++){const r=(i+rand())/S*sum;let a=0,b=soup.n-1;while(a<b){const m=a+b>>1;acc[m]<r?a=m+1:b=m}pts.push(centre(soup,a))}
 const cs=Array.from({length:K},()=>pts[rand()*S|0].clone()),own=new Int32Array(S)
 for(let it=0;it<9;it++){
  const cell=new Map(),box=new T.Box3().setFromPoints(cs),sz=box.getSize(V()),h=Math.cbrt(Math.max(1e-6,sz.x*sz.y*sz.z)/K)*1.3+1e-6,key=(x,y,z)=>x*73856093^y*19349663^z*83492791
  cs.forEach((c,i)=>{const k=key(Math.floor(c.x/h),Math.floor(c.y/h),Math.floor(c.z/h));if(!cell.has(k))cell.set(k,[]);cell.get(k).push(i)})
  const s=cs.map(()=>[0,0,0,0])
  pts.forEach((p,i)=>{let best=1e9,w=-1;const X=Math.floor(p.x/h),Y=Math.floor(p.y/h),Z=Math.floor(p.z/h)
   for(let x=-1;x<2;x++)for(let y=-1;y<2;y++)for(let z=-1;z<2;z++)for(const j of cell.get(key(X+x,Y+y,Z+z))||[]){const d=cs[j].distanceToSquared(p);if(d<best){best=d;w=j}}
   if(w<0)for(let j=0;j<K;j++){const d=cs[j].distanceToSquared(p);if(d<best){best=d;w=j}}
   own[i]=w;const q=s[w];q[0]+=p.x;q[1]+=p.y;q[2]+=p.z;q[3]++})
  s.forEach((q,j)=>{if(q[3])cs[j].set(q[0]/q[3],q[1]/q[3],q[2]/q[3])})
 }
 const r2=new Float64Array(K),n=new Int32Array(K);pts.forEach((p,i)=>{r2[own[i]]+=p.distanceToSquared(cs[own[i]]);n[own[i]]++})
 return cs.map((c,i)=>({c,r:Math.sqrt(r2[i]/Math.max(1,n[i])),n:n[i]})).filter(b=>b.n>S/K*.12)
}

export async function bake(R,scene,cfg){
 await MeshoptSimplifier.ready
 const rand=random(cfg.seed||7),wood=new RegExp(cfg.wood||'^$','i'),stalk=new RegExp(cfg.stalk||'^$','i'),skip=new RegExp(cfg.skip||'^$','i')
 const place=cfg.patch&&((meshes,add)=>{ // Small plants are planted in a round patch first.
  const {n,radius,size=[1,1]}=cfg.patch,m=new T.Matrix4(),q=new T.Quaternion()
  for(let i=0;i<n;i++){const o=meshes[i%meshes.length],b=new T.Box3().setFromObject(o),c=b.getCenter(V()),a=rand()*6.28,r=Math.sqrt(rand())*radius,k=size[0]+rand()*(size[1]-size[0])
   m.compose(V(Math.cos(a)*r,0,Math.sin(a)*r),q.setFromAxisAngle(V(0,1,0),rand()*6.28),V(k,k,k)).multiply(new T.Matrix4().makeTranslation(-c.x,-b.min.y,-c.z));add(o,m)}})
 const all0=read(scene,{...cfg,place}),fruit=new RegExp(cfg.fruit||'^$','i'),isFruit=all0.filter(s=>fruit.test(s.name)),sets=all0.filter(s=>!skip.test(s.name)&&!fruit.test(s.name))
 const isWood=sets.filter(s=>wood.test(s.name)),isStalk=sets.filter(s=>stalk.test(s.name)),rest=sets.filter(s=>!wood.test(s.name)&&!stalk.test(s.name))
 // Stand it on the ground with its foot in the middle.
 const ground=new T.Box3();for(const s of sets)ground.union(new T.Box3().setFromArray(s.pos))
 const foot=V();{let n=0;for(const s of isWood.length?isWood:sets)for(let i=0;i<s.pos.length;i+=3)if(s.pos[i+1]<ground.min.y+(ground.max.y-ground.min.y)*.03){foot.x+=s.pos[i];foot.z+=s.pos[i+2];n++}foot.divideScalar(n||1);foot.y=ground.min.y+(cfg.sink||0)}
 for(const s of [...sets,...isFruit])for(let i=0;i<s.pos.length;i+=3){s.pos[i]-=foot.x;s.pos[i+1]-=foot.y;s.pos[i+2]-=foot.z}
 const H=ground.max.y-foot.y,W=join(isWood),near=new Mesh(),mid=new Mesh(),A=cfg.atlas||1024,atlas=new Atlas(R,A,A),info={height:H}
 addWood(near,W,cfg.trunk||0,H,cfg.error);addWood(mid,W,cfg.trunkFar||0,H,cfg.error*2||1)
 const leaf=join(rest),sway=p=>clamp(p.y/H)
 if(cfg.mode==='palm'){
  const st=join(isStalk);for(const g of st.groups)g.cut=false
  const top=new T.Box3().setFromArray(st.pos),size=Math.max(top.max.x-top.min.x,top.max.z-top.min.z)
  // The trunk's middle line near the crown.
  const heart=V();{let n=0;for(let i=0;i<W.pos.length;i+=3)if(W.pos[i+1]>H*(cfg.heart||.6)){heart.x+=W.pos[i];heart.z+=W.pos[i+2];n++}if(n)heart.divideScalar(n);else top.getCenter(heart)}
  heart.y=top.min.y+(top.max.y-top.min.y)*.35
  const fs=fronds(R,{...cfg,axis:()=>heart},leaf,st,size,rand);info.fronds=fs.length
  const all=join([...rest,...isStalk]);all.groups.forEach((g,i)=>{if(i>=rest.length)g.cut=false})
  // Which stalk triangles belong to which frond is found by nearness as well.
  const sc=[];for(let t=leaf.n;t<all.n;t++)sc.push(centre(all,t))
  // Pictures: the fronds that differ most in length and place, long cells side by side.
  const T0=cfg.pictures||6,cw=A/(T0+(isFruit.length?1:0))|0,ranked=fs.slice().sort((a,b)=>a.mid.y-b.mid.y),shots=[]
  for(let i=0;i<T0;i++){
   const pool=ranked.slice(Math.floor(i/T0*ranked.length),Math.max(1,Math.floor((i+1)/T0*ranked.length)));const f=pool.sort((a,b)=>b.tris.length-a.tris.length)[pool.length>>2]
   const own=f.tris.slice();sc.forEach((c,k)=>{let d=1e9;for(const p of f.at)d=Math.min(d,p.distanceToSquared(c));if(d<(f.L*.045)**2)own.push(leaf.n+k)})
   const s=cut(all,own,f.to);atlas.draw(s,[i*cw+2,2,cw-4,A-4],[-f.W,f.W,0,1,-f.W,f.W],{low:.8,relief:.0});shots.push(f)}
  const strip=(out,f,seg,halves,phase)=>{
   let i=Math.min(T0-1,Math.floor(ranked.indexOf(f)/ranked.length*T0));const u0=(i*cw+3)/A,u1=((i+1)*cw-3)/A,flip=rand()<.5,rows=[]
   for(let k=0;k<=seg;k++){const q=f.frame[Math.round(k/seg*24)],v=k/seg,row=[]
    for(const h of halves){const w=h*f.W,p=q.p.clone().addScaledVector(q.s,w*Math.cos(f.fold*.9)).addScaledVector(q.n,Math.abs(w)*Math.sin(f.fold*.9))
     const n=q.n.clone().addScaledVector(q.s,-h*.45).addScaledVector(p.clone().sub(heart).normalize(),.55).normalize()
     const u=(flip?-h:h)*.5+.5,depth=smooth(0,.35,v)
     row.push(out.vert(p,n,u0+(u1-u0)*u,1-(3+v*(A-6))/A,(.5+.5*depth)*(.72+.28*smooth(top.min.y,top.max.y,p.y)),.25+v*v*.9,phase,0))}
    rows.push(row)}
   for(let k=0;k<seg;k++)for(let h=0;h<halves.length-1;h++){const a=rows[k][h],b=rows[k][h+1],c=rows[k+1][h],d=rows[k+1][h+1];out.idx.push(a,b,d,a,d,c)}
  }
  if(isFruit.length){ // Bunches of dates: one photo, three crossed cards each.
   const soup=join(isFruit),bunch=balls(soup,cfg.bunches||9,rand),own=bunch.map(()=>[]);for(let t=0;t<soup.n;t++){const c=centre(soup,t);let b=1e9,w=0;bunch.forEach((q,i)=>{const d=q.c.distanceToSquared(c);if(d<b){b=d;w=i}});own[w].push(t)}
   const box=own.map(o=>{const b=new T.Box3();for(const t of o)b.expandByPoint(centre(soup,t));return b}),best=own.map((o,i)=>[o.length,i]).sort((a,b)=>b[0]-a[0])[own.length>>2][1],size=box[best].getSize(V()),r=Math.max(size.x,size.z)/2+.03,h=size.y/2+.03,c=box[best].getCenter(V())
   atlas.draw(cut(soup,own[best],p=>p.sub(c)),[T0*cw+2,2,cw-4,A/4-4],[-r,r,-h,h,-r,r],{low:.6,relief:.5})
   for(const b of box){const m=b.getCenter(V()),s=b.getSize(V()),w=Math.max(s.x,s.z)/2+.03,y=s.y/2+.03;for(const [out,n] of [[near,3],[mid,2]])for(let k=0;k<n;k++){const a=k/n*Math.PI+rand(),X=V(Math.cos(a),0,Math.sin(a)),N=m.clone().sub(heart).setY(.3).normalize()
    const q=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([x,v])=>out.vert(m.clone().addScaledVector(X,x*w).add(V(0,v*y,0)),N,(T0*cw+3+(x*.5+.5)*(cw-6))/A,(3+(.5-v*.5)*(A/4-6))/A,v<0?.42:.66,.1,.5,0));out.idx.push(q[0],q[1],q[2],q[0],q[2],q[3])}}}
  for(const f of fs){const ph=rand();strip(near,f,cfg.bend||6,[-1,0,1],ph)}
  fs.forEach((f,i)=>{strip(mid,f,2,fs.length>90?[-1,1]:[-1,0,1],rand())})
 }else if(cfg.mode==='slab'){
  // Grass and flowers: upright cards through the patch and one lying card.
  const b=new T.Box3().setFromArray(leaf.pos),r=Math.max(b.max.x,-b.min.x,b.max.z,-b.min.z),h=b.max.y,n=cfg.cards||3,tall=h>r*.9,g=tall?Math.ceil(Math.sqrt(n+1)):1,ch=tall?A/g|0:A/(n+1)|0,cell=i=>tall?[i%g*ch+2,(i/g|0)*ch+2,ch-4,ch-4]:[2,i*ch+2,i<n?A-4:ch-4,ch-4]
  const all=Array.from({length:leaf.n},(_,i)=>i)
  for(let i=0;i<n;i++){const a=i/n*Math.PI+.3,c=Math.cos(a),s=Math.sin(a),off=(i%2?1:-1)*r*.12
   const own=all.filter(t=>{const p=centre(leaf,t);return Math.abs(-p.x*s+p.z*c-off)<r*(cfg.slab||.42)})
   atlas.draw(cut(leaf,own,p=>p.set(p.x*c+p.z*s,p.y,-p.x*s+p.z*c-off)),cell(i),[-r,r,0,h,-r,r])
   const [X0,Y0,W0,H0]=cell(i),N=V(-s,0,c),v0=(Y0+1)/A,v1=(Y0+H0-1)/A,q=[[-1,0],[1,0],[1,1],[-1,1]].map(([x,y])=>near.vert(V(x*r*c-s*off,y*h,x*r*s+c*off),V(N.x*.25+x*c*.2,1,N.z*.25+x*s*.2).normalize(),(X0+1+(x*.5+.5)*(W0-2))/A,y?v0:v1,.6+.4*y,y*.8,rand(),0))
   near.idx.push(q[0],q[1],q[2],q[0],q[2],q[3])}
  if(cfg.lying!==false){atlas.draw(cut(leaf,all,p=>p.set(p.x,p.z,p.y)),cell(n),[-r,r,-r,r,0,h]);const q=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([x,y])=>near.vert(V(x*r,h*(cfg.lying||.3),y*r),V(0,1,0),(cell(n)[0]+1+(x*.5+.5)*(ch-6))/A,(cell(n)[1]+1+(.5-y*.5)*(ch-6))/A,.85,.3,rand(),0));near.idx.push(q[0],q[2],q[1],q[0],q[3],q[2])}
  info.radius=r
 }else if(leaf.n){
  const b=new T.Box3().setFromArray(leaf.pos),mean=V(),list=balls(leaf,cfg.balls||300,rand);for(const q of list)mean.add(q.c);mean.divideScalar(list.length);info.balls=list.length
  const half=b.getSize(V()).multiplyScalar(.5),core=mean.clone();core.y=b.min.y+(mean.y-b.min.y)*(cfg.core??.55)
  // Cells: side views on the first rows, views from outside on the last.
  const g=cfg.grid||4,cell=A/g|0,count=g*g,faces=Math.round(count*.3),radii=list.map(q=>q.r).sort((a,b)=>a-b),rr=radii[radii.length>>1],reach=rr*(cfg.reach||1.75)
  const bloom=new RegExp(cfg.bloom||'^$','i');leaf.groups.forEach((q,i)=>{if(bloom.test(rest[i].name)){q.mat.color.multiplyScalar(cfg.glow||1.2);q.lift=reach*.8;q.most=reach*.99}})
  const tops=list.filter(q=>q.n>=list.map(q=>q.n).sort((a,b)=>a-b)[list.length>>1]),step=tops.length/count
  const out=c=>{const o=V((c.x-core.x)/half.x,(c.y-core.y)/half.y*1.1,(c.z-core.z)/half.z);const l=o.length();o.set(c.x-core.x,(c.y-core.y)*1.15,c.z-core.z).normalize();return {o,l}}
  const basis=(o,turn)=>{const n=V(0,1,0).addScaledVector(o,-o.y);if(n.lengthSq()<.02)n.set(1,0,0).addScaledVector(o,-o.x);n.normalize().applyAxisAngle(o,turn);return {y:o,z:n,x:o.clone().cross(n).normalize()}}
  const grid=new Map(),gs=reach*1.5,gk=(x,y,z)=>x+','+y+','+z;for(let t=0;t<leaf.n;t++){const c=centre(leaf,t),k=gk(Math.floor(c.x/gs),Math.floor(c.y/gs),Math.floor(c.z/gs));if(!grid.has(k))grid.set(k,[]);grid.get(k).push(t)}
  const ragged=cfg.ragged??.6
  const around=c=>{const r=[];for(let x=-1;x<2;x++)for(let y=-1;y<2;y++)for(let z=-1;z<2;z++)for(const t of grid.get(gk(Math.floor(c.x/gs)+x,Math.floor(c.y/gs)+y,Math.floor(c.z/gs)+z))||[]){const d=centre(leaf,t).distanceTo(c);if(d<reach*(ragged+(1-ragged)*rand()))r.push(t)}return r}
  let cover=0
  for(let i=0;i<count;i++){
   const face=i>=count-faces,c=tops[Math.min(tops.length-1,(i+.5)*step|0)].c,{o}=out(c),f=basis(o,0),own=around(c)
   const to=face?p=>{p.sub(c);const x=p.dot(f.x),y=p.dot(f.z),z=p.dot(f.y);p.set(x,y,z)}:p=>{p.sub(c);const x=p.dot(f.x),y=p.dot(f.y),z=p.dot(f.z);p.set(x,y,z)}
   cover+=atlas.draw(cut(leaf,own,to),[i%g*cell+2,(i/g|0)*cell+2,cell-4,cell-4],[-reach,reach,-reach,reach,-reach,reach])/count}
  info.cover=+cover.toFixed(2)
  const card=(m,c,X,Y,Z,s,i,o,light,phase,flutter)=>{
   const u0=(i%g*cell+3)/A,v0=((i/g|0)*cell+3)/A,w=(cell-6)/A,flip=rand()<.5,q=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([x,y])=>{
    const p=c.clone().addScaledVector(X,x*s).addScaledVector(Y,y*s);const n=p.clone().sub(core);n.y*=1.2;n.normalize().addScaledVector(Z,.22).add(V(0,.25,0)).normalize()
    return m.vert(p,n,u0+w*((flip?-x:x)*.5+.5),v0+w*(.5-y*.5),light,flutter*(.6+.4*(y*.5+.5)),phase,0)})
   m.idx.push(q[0],q[1],q[2],q[0],q[2],q[3])}
  const lay=(m,list,s0,cards)=>{for(const b of list){
   const {o,l}=out(b.c),phase=rand(),s=s0*clamp(b.r/rr,.75,1.35),light=clamp(.5+.5*smooth(.25,.95,l))*(.78+.22*smooth(core.y-half.y,core.y+half.y,b.c.y)),fl=.35+.65*sway(b.c)
   const tilt=o.clone().add(V(rand()-.5,rand()-.5,rand()-.5).multiplyScalar(.7)).normalize()
   for(let k=0;k<cards;k++){
    if(k===1){const f=basis(tilt,rand()*6.28);card(m,b.c,f.x,f.z,f.y,s,count-faces+(rand()*faces|0),o,light,phase,fl)}
    else{const f=basis(tilt,k*.8+(rand()-.5)*.9);card(m,b.c,f.x,f.y,f.z,s,rand()*(count-faces)|0,o,light,phase,fl)}}}}
  lay(near,list,reach*(cfg.puff||1),cfg.cards||3)
  const far=balls(leaf,cfg.ballsFar||Math.round((cfg.balls||300)*.3),rand),r2=far.map(q=>q.r).sort((a,b)=>a-b)[far.length>>1];for(const q of far)q.r*=rr/r2
  lay(mid,far,reach*(cfg.puff||1)*Math.min(1.75,r2/rr*1.08),2)
 }
 const pixels=atlas.finish();info.near=near.tris;info.mid=mid.tris
 // The bark keeps the scan's own tiling picture.
 const bark=isWood.map(s=>s.mat).find(m=>m.map),picture=(src,w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;c.getContext('2d').drawImage(src,0,0,w,h);return c.toDataURL('image/png')}
 const c=document.createElement('canvas');c.width=c.height=A;c.getContext('2d').putImageData(new ImageData(pixels,A,A),0,0)
 return {info,near:pack(near),mid:pack(mid),raw:b64(pixels),size:A,bark:bark?picture(bark.map.image,Math.min(cfg.bark||512,bark.map.image.width),Math.min(1024,bark.map.image.height)):null,barkFlip:bark?.map.flipY}
}
const b64=a=>{const u=new Uint8Array(a.buffer,a.byteOffset,a.byteLength);let s='';for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode(...u.subarray(i,i+32768));return btoa(s)}
const pack=m=>({pos:b64(new Float32Array(m.pos)),nor:b64(new Float32Array(m.nor)),uv:b64(new Float32Array(m.uv)),col:b64(new Float32Array(m.col)),mix:b64(new Float32Array(m.mix)),idx:b64(new Uint32Array(m.idx)),tris:m.tris})
