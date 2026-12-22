// Reads a real car model for the traffic (what each one is: fleetlist.mjs).  Used by fleetfull.mjs (the full model) and fleetlight.mjs (the lighter ones); all of it in order: bash conv.sh <id ..>, fleetlight, fleetpack, fleetfile
// 1. turned with its front to the north (-z), brought to its real length, standing on its tyres, the origin half way between the axles
// 2. its wheels taken off (by name, or as the round things at the four corners), turning about their own axle (x)
// 3. every material gets its kind: paint, glass, lamp, plate ...; holes in a model are mended, number plates found
import {model,cut,compact,tri,fill,enc,lin,sharp} from './kitlib.mjs'
import {FLEET} from './fleetlist.mjs'
import {photos,finder,level} from './fleetskin.mjs'
const KIND={plain:0,paint:1,cut:2,glass:5,head:6,tail:7,left:8,right:9,mask:10,film:11,cover:12,stop:13,plate:14}
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],unit=a=>{const l=Math.hypot(...a)||1;return a.map(v=>v/l)}
const boxOf=(parts,f)=>{const b=[1e9,1e9,1e9,-1e9,-1e9,-1e9];for(const p of parts)for(let i=0;i<p.pos.length;i+=3){if(f&&!f(p.pos[i],p.pos[i+1],p.pos[i+2]))continue;for(let c=0;c<3;c++){const v=p.pos[i+c];if(v<b[c])b[c]=v;if(v>b[c+3])b[c+3]=v}}return b}
// a part with only some of its triangles
const only=(p,ix)=>({...p,...compact({pos:p.pos,nor:p.nor,uv:p.uv,col:p.col,ix:Uint32Array.from(ix)},{pos:3,nor:3,uv:2,col:3})})
const split=(p,f)=>{const a=[],b=[];for(let i=0;i<p.ix.length;i+=3){const t=[p.ix[i],p.ix[i+1],p.ix[i+2]];(f(t)?a:b).push(...t)}return [a.length?only(p,a):null,b.length?only(p,b):null]}
// ---- 1
async function load(k){
 const M=await model(k.src.includes(':')?k.src:'car:'+k.src),hit=(re,p)=>!!re&&(re.test(p.path)||re.test(p.mat.name))
 let parts=M.parts.filter(p=>!hit(k.drop,p)&&(!k.keep||hit(k.keep,p)));if(!parts.length)throw Error('no parts')
 const a=(k.turn||0)*Math.PI/180,c=Math.cos(a),n=Math.sin(a)
 parts=parts.map(p=>{const pos=new Float32Array(p.pos.length),nor=new Float32Array(p.nor.length);for(let i=0;i<pos.length;i+=3){const [x,y,z]=[p.pos[i],p.pos[i+1],p.pos[i+2]],[X,Y,Z]=[p.nor[i],p.nor[i+1],p.nor[i+2]];pos[i]=c*x+n*z;pos[i+1]=y;pos[i+2]=-n*x+c*z;nor[i]=c*X+n*Z;nor[i+1]=Y;nor[i+2]=-n*X+c*Z}return {...p,pos,nor}})
 const b=boxOf(parts.filter(p=>!hit(k.noSize,p))),s=k.len/(b[5]-b[2]),o=[(b[0]+b[3])/2,b[1],(b[2]+b[5])/2];const wx=k.across||1;for(const p of parts)for(let i=0;i<p.pos.length;i++)p.pos[i]=(p.pos[i]-o[i%3])*(i%3?s:s*wx)
 const from=parts.reduce((s,p)=>s+p.ix.length/3,0),plates=platesOf(k,parts,hit);if(k.plate)parts=parts.filter(p=>!hit(k.plate,p));parts=mended(k,parts,hit)
 return {parts,hit,from,plates}
}
// k.mirror: a car with its wheel on the left becomes one with its wheel on the right, as in Japan.  What can be read is moved, not mirrored (rule 'read').
// k.fix: [names, {box:[x0,y0,z0,x1,y1,z1], as, rgb, alpha, rough, metal, keep, solid, read}]: a part, or what of it lies in a box (metres as fleetmats.mjs prints them, x without its sign; side:-1 / 1 only there),
// (the first rule that fits a piece counts; again:true: also on what was repaired already; pieces: only loose pieces that lie wholly in the box; even: directions new from the shape; where: only triangles whose picture has such a colour, 0 .. 1)
// becomes another kind (as; 'drop' takes it away) or gets another colour (0 .. 255; keep: its picture stays, tinted)
const boxIn=(p,r)=>t=>{const c=[0,1,2].map(j=>(p.pos[t[0]*3+j]+p.pos[t[1]*3+j]+p.pos[t[2]*3+j])/3);if(r.side&&Math.sign(c[0])!==r.side)return false;c[0]=Math.abs(c[0]);return c.every((v,j)=>v>=r.box[j]&&v<=r.box[j+3])}
// cut: [[x,y], ..] a convex shape as seen along z (x without its sign), between z0 and z1 (zs): the triangles are cut along its edges.  Gives what lies inside and the rest
function cutOut(p,r){let inside=[],rest=[];const [z0,z1]=r.zs,S=r.cut,V=[];const at=v=>({pos:[...p.pos.subarray(v*3,v*3+3)],nor:[...p.nor.subarray(v*3,v*3+3)],uv:[...p.uv.subarray(v*2,v*2+2)],col:[...p.col.subarray(v*3,v*3+3)]}),mix=(a,b,t)=>{const o={};for(const k in a)o[k]=a[k].map((v,i)=>v+(b[k][i]-v)*t);return o}
 let area=0;S.forEach((q,i)=>{const n=S[(i+1)%S.length];area+=q[0]*n[1]-n[0]*q[1]});const turn=Math.sign(area),sides=[...S.map(([ax,ay],e)=>{const [bx,by]=S[(e+1)%S.length];return (v,sx)=>((bx-ax)*(v.pos[1]-ay)-(by-ay)*(v.pos[0]*sx-ax))*turn}),v=>v.pos[2]-z0,v=>z1-v.pos[2]]
 for(let i=0;i<p.ix.length;i+=3){const t=[at(p.ix[i]),at(p.ix[i+1]),at(p.ix[i+2])],sx=Math.sign(t[0].pos[0]+t[1].pos[0]+t[2].pos[0])||1;let poly=t;const out=[]
  for(let e=0;e<sides.length&&poly.length;e++){const side=v=>sides[e](v,sx),A=[],B=[];for(let j=0;j<poly.length;j++){const u=poly[j],v=poly[(j+1)%poly.length],su=side(u),sv=side(v);(su>=0?A:B).push(u);if(su>=0!==sv>=0){const m=mix(u,v,su/(su-sv));A.push(m);B.push(m)}}if(B.length>2)out.push(B);poly=A}
  if(poly.length<3){rest.push(t);continue}const fan=q=>{const l=[];for(let j=2;j<q.length;j++)l.push([q[0],q[j-1],q[j]]);return l};inside.push(...fan(poly));for(const q of out)rest.push(...fan(q))}
 const make=l=>{if(!l.length)return null;const v=l.flat(),o={...p};for(const k of['pos','nor','uv','col'])o[k]=Float32Array.from(v.flatMap(q=>q[k]));o.ix=Uint32Array.from(v,(_,i)=>i);return o};return [make(inside),make(rest)]}
const joinedPart=(a,b)=>{const o={...a};for(const k of['pos','nor','uv','col']){o[k]=new Float32Array(a[k].length+b[k].length);o[k].set(a[k]);o[k].set(b[k],a[k].length)}const n=a.pos.length/3;o.ix=new Uint32Array(a.ix.length+b.ix.length);o.ix.set(a.ix);for(let i=0;i<b.ix.length;i++)o.ix[a.ix.length+i]=b.ix[i]+n;return o}
// directions made new from the shape (a file with broken ones): every triangle for itself
function evened(p){const n=p.ix.length,o={...p,pos:new Float32Array(n*3),nor:new Float32Array(n*3),uv:new Float32Array(n*2),col:new Float32Array(n*3),ix:Uint32Array.from({length:n},(_,i)=>i)};for(let i=0;i<n;i++){const v=p.ix[i];for(let c=0;c<3;c++){o.pos[i*3+c]=p.pos[v*3+c];o.col[i*3+c]=p.col[v*3+c]}o.uv[i*2]=p.uv[v*2];o.uv[i*2+1]=p.uv[v*2+1]}
 for(let i=0;i<n;i+=3){const P=j=>[0,1,2].map(c=>o.pos[(i+j)*3+c]),[a,b,c]=[P(0),P(1),P(2)],g=unit(cross([0,1,2].map(j=>b[j]-a[j]),[0,1,2].map(j=>c[j]-a[j])));for(let j=0;j<3;j++)o.nor.set(g,(i+j)*3)}return o}
function mended(k,parts,hit){
 for(const [re,r]of k.fix||[]){const made=new Map(),out=[]
  for(const p of parts){if(p.done&&!r.again||re&&!re.test(p.path)&&!re.test(p.mat.name)){out.push(p);continue}let [a,b]=[p,null];if(r.cut)[a,b]=cutOut(p,r);else if(r.box&&r.pieces){const set=new Set();for(const q of loose([p],r.pieces===true?0:r.pieces)){const c=q.box,x0=c[0]>0?c[0]:c[3]<0?-c[3]:0,x1=Math.max(-c[0],c[3]);if(x0>=r.box[0]&&x1<=r.box[3]&&c[1]>=r.box[1]&&c[4]<=r.box[4]&&c[2]>=r.box[2]&&c[5]<=r.box[5])for(const i of q.tris)set.add(i)}const l=[[],[]];for(let i=0;i<p.ix.length;i+=3)l[set.has(i)?0:1].push(p.ix[i],p.ix[i+1],p.ix[i+2]);[a,b]=l.map(q=>q.length?only(p,q):null)}else if(r.box)[a,b]=split(p,boxIn(p,r));
   if(r.where&&a){const c=a,ok=t=>{const s=[0,0,0];for(const [u,v]of[[.33,.33],[.6,.2],[.2,.6],[.2,.2],[.45,.45],[.8,.1],[.1,.8],[.1,.1]]){const w=1-u-v,q=c.mat.pic?c.mat.pic.at(c.uv[t[0]*2]*u+c.uv[t[1]*2]*v+c.uv[t[2]*2]*w,c.uv[t[0]*2+1]*u+c.uv[t[1]*2+1]*v+c.uv[t[2]*2+1]*w,1):c.mat.f;for(let j=0;j<3;j++)s[j]+=q[j]/8}return r.where(srgb(s))},[y,no]=split(c,ok);if(no)b=b?joinedPart(b,no):no;a=y}if(b)out.push(b);if(!a||r.as==='drop')continue
   let m=made.get(p.mat);if(!m){const c=r.rgb?r.rgb.map(v=>lin(v/255)):p.mat.f.slice(0,3),pic=p.mat.pic&&(!r.rgb||r.keep)?p.mat.pic:null;m={...p.mat,most:undefined,as:r.as||p.mat.as,f:[...c,r.alpha??p.mat.f[3]],pic,rough:r.rough??p.mat.rough,metal:r.metal??p.mat.metal,mode:r.solid?'OPAQUE':r.alpha<1?'BLEND':p.mat.mode}
     if(r.rough!==undefined||r.metal!==undefined||r.bare)m.mrm=null;if(r.bare)m.nrm=null;if(r.keep&&r.rgb&&pic){const w=c;m.wash=w}if(r.look)m.look0=r.look;made.set(p.mat,m)}
   if(r.even)a=evened(a);if(r.move){a={...a,pos:a.pos.map((v,i)=>v+r.move[i%3])}}out.push({...a,mat:m,read:r.read||a.read,done:a.done||Object.keys(r).some(n=>!['read','box','side','pieces','even','move','cut','zs'].includes(n))})}
  parts=out}
 if(k.mirror){const all=[];for(const p of parts){const pos=p.pos.slice(),nor=p.nor.slice(),ix=p.ix.slice();for(let i=0;i<pos.length;i+=3){pos[i]=-pos[i];nor[i]=-nor[i]}for(let i=0;i<ix.length;i+=3){const t=ix[i+1];ix[i+1]=ix[i+2];ix[i+2]=t}all.push({...p,pos,nor,ix})}parts=all
  // words and dials: turned over once more along the face they lie on, left and right side of the car (front, rear) for themselves
  parts=parts.flatMap(p=>{if(!p.read)return [p];const by=new Map();for(const q of loose([p])){const x=(q.box[0]+q.box[3])/2,key=(p.read==='all'?0:Math.abs(x)<.06?0:Math.sign(x))+'|'+Math.sign(q.box[2]+q.box[5]);if(!by.has(key))by.set(key,[]);by.get(key).push(...q.tris)}
   return [...by.values()].map(l=>{const o=only(p,l.flatMap(i=>[p.ix[i],p.ix[i+1],p.ix[i+2]])),b=boxOf([o]),c=[0,1,2].map(j=>(b[j]+b[j+3])/2),t=along(o.pos)
    for(let i=0;i<o.pos.length;i+=3){const d=(o.pos[i]-c[0])*t[0]+(o.pos[i+2]-c[2])*t[2],e=o.nor[i]*t[0]+o.nor[i+2]*t[2];o.pos[i]-=2*d*t[0];o.pos[i+2]-=2*d*t[2];o.nor[i]-=2*e*t[0];o.nor[i+2]-=2*e*t[2]}
    for(let i=0;i<o.ix.length;i+=3){const v=o.ix[i+1];o.ix[i+1]=o.ix[i+2];o.ix[i+2]=v}return o})})}
 return parts}
// the level direction in which some points reach furthest: the line that letters stand on
function along(P){let n=P.length/3,x=0,z=0,a=0,b=0,d=0;for(let i=0;i<P.length;i+=3){x+=P[i]/n;z+=P[i+2]/n}for(let i=0;i<P.length;i+=3){const u=P[i]-x,v=P[i+2]-z;a+=u*u;b+=v*v;d+=u*v}const w=.5*Math.atan2(2*d,a-b);return [Math.cos(w),0,Math.sin(w)]}
// how a plate of 330 x 165 mm lies on the car at x, y: the outermost of what is there, row by row, a straight line through it
function seat(parts,x,y,way){const NX=15,NY=9,D=new Float64Array(NX*NY).fill(-1e9),X=i=>x-.16+.32*i/(NX-1),Y=j=>y-.08+.16*j/(NY-1)
 for(const p of parts)for(let t=0;t<p.ix.length;t+=3){const a=p.ix[t]*3,b=p.ix[t+1]*3,c=p.ix[t+2]*3,P=p.pos,ax=P[a],ay=P[a+1],bx=P[b],by=P[b+1],cx=P[c],cy=P[c+1];if(Math.max(ay,by,cy)<y-.09||Math.min(ay,by,cy)>y+.09||Math.max(ax,bx,cx)<x-.17||Math.min(ax,bx,cx)>x+.17)continue;const d=(bx-ax)*(cy-ay)-(cx-ax)*(by-ay);if(Math.abs(d)<1e-9)continue
  for(let j=0;j<NY;j++)for(let i=0;i<NX;i++){const q=X(i),w=Y(j),u=((bx-q)*(cy-w)-(cx-q)*(by-w))/d;if(u<-1e-6)continue;const v=((cx-q)*(ay-w)-(ax-q)*(cy-w))/d;if(v<-1e-6||u+v>1+1e-6)continue;const z=(u*P[a+2]+v*P[b+2]+(1-u-v)*P[c+2])*way,o=j*NX+i;if(z>D[o])D[o]=z}}
 const best=Math.max(...D),ok=v=>v>best-.35,rows=[];for(let j=0;j<NY;j++){const l=[...D.subarray(j*NX,(j+1)*NX)].filter(ok).sort((a,b)=>a-b);if(l.length>3)rows.push([Y(j)-y,l[Math.floor(l.length*.85)]])}
 if(rows.length<2)return {z:best*way,up:0};const n=rows.length,my=rows.reduce((s,r)=>s+r[0],0)/n,mz=rows.reduce((s,r)=>s+r[1],0)/n;let k=rows.reduce((s,r)=>s+(r[0]-my)*(r[1]-mz),0)/rows.reduce((s,r)=>s+(r[0]-my)**2,0);k=Math.max(-.32,Math.min(.2,k))
 const over=[];for(let j=0;j<NY;j++)for(let i=0;i<NX;i++){const v=D[j*NX+i];if(ok(v))over.push(v-k*(Y(j)-y))}over.sort((a,b)=>a-b);return {z:over[Math.floor(over.length*.94)]*way,up:Math.atan(-k)}}
// where the number plates are: [{at:[x,y,z], up: how far it leans back (radians), way:-1 front, 1 rear}].  k.plates gives [y] or [y,z,lean in degrees,x]; without z it lies on what is there
function platesOf(k,parts,hit){const out=[]
 for(const [name,way]of[['front',-1],['rear',1]]){const g=k.plates?.[name];if(g===false)continue;if(g){const [y,z,lean=0,x=0]=g;if(z==null){const s=seat(parts.filter(p=>!hit(k.plate,p)),x,y,way);out.push({at:[k.mirror?-x:x,y,s.z],up:lean?lean*Math.PI/180:s.up,way})}else out.push({at:[k.mirror?-x:x,y,z],up:lean*Math.PI/180,way});continue}if(!k.plate)continue
  const b=[1e9,1e9,1e9,-1e9,-1e9,-1e9],n=[0,0,0];let any=false;for(const p of parts)if(hit(k.plate,p))for(let i=0;i<p.ix.length;i+=3){const t=[p.ix[i],p.ix[i+1],p.ix[i+2]],z=(p.pos[t[0]*3+2]+p.pos[t[1]*3+2]+p.pos[t[2]*3+2])/3;if(Math.sign(z)!==way)continue;any=true;const P=t.map(v=>p.pos.subarray(v*3,v*3+3)),c=cross([0,1,2].map(j=>P[1][j]-P[0][j]),[0,1,2].map(j=>P[2][j]-P[0][j])),s=Math.sign(c[2])||1;for(let j=0;j<3;j++)n[j]+=c[j]*s*way;for(const q of P)for(let j=0;j<3;j++){if(q[j]<b[j])b[j]=q[j];if(q[j]>b[j+3])b[j+3]=q[j]}}
  if(any){const x=(b[0]+b[3])/2,y=(b[1]+b[4])/2+(k.plateUp?.[name]||0),s=seat(parts.filter(p=>!hit(k.plate,p)),x,y,way);out.push({at:[k.mirror?-x:x,y,s.z],up:s.up,way,was:[b[3]-b[0],b[4]-b[1],b[5]-b[2]]})}}
 return out}
// a number plate of Japan (330 x 165 mm): its face shows a plate of the sheet (kind 14, place in it 0 .. 1), its edge is grey
export function plateMesh({at:[x,y,z],up,way}){const w=.165,h=.0825,d=.004,off=.006,c=Math.cos(up),s=Math.sin(up),n=[0,s,way*c],t=[-way,0,0],v=[0,c,-way*s],P=[],N=[],U=[],face=[],ix=[],pt=(a,b,e)=>[0,1,2].map(i=>[x,y,z][i]+t[i]*-a+v[i]*b+n[i]*(off+e))
 const quad=(q,m,uv,f)=>{const o=P.length/3;for(let i=0;i<4;i++){P.push(...q[i]);N.push(...m);U.push(...uv[i]);face.push(f)}ix.push(o,o+1,o+2,o,o+2,o+3)},Z=[[0,0],[0,0],[0,0],[0,0]]
 quad([pt(-w,-h,d),pt(w,-h,d),pt(w,h,d),pt(-w,h,d)],n,[[0,1],[1,1],[1,0],[0,0]],1);quad([pt(-w,h,d),pt(w,h,d),pt(w,h,-off),pt(-w,h,-off)],v,Z,0);quad([pt(-w,-h,-off),pt(w,-h,-off),pt(w,-h,d),pt(-w,-h,d)],v.map(q=>-q),Z,0);for(const s2 of[-1,1])quad([pt(s2*w,-h,-off),pt(s2*w,-h,d),pt(s2*w,h,d),pt(s2*w,h,-off)],t.map(q=>-q*s2),Z,0)
 return {P,N,U,face,ix}}
// ---- 2
function loose(parts,near=0){                                    // connected pieces over all parts: [{p, tris, box}]
 const out=[];for(const p of parts){const n=p.pos.length/3,par=new Uint32Array(n).map((_,i)=>i),find=i=>{while(par[i]!==i)i=par[i]=par[par[i]];return i},at=new Map()
  for(let i=0;i<n;i++){const G=near?1/near:2e3,key=Math.round(p.pos[i*3]*G)+','+Math.round(p.pos[i*3+1]*G)+','+Math.round(p.pos[i*3+2]*G);if(at.has(key))par[find(i)]=find(at.get(key));else at.set(key,i)}
  for(let i=0;i<p.ix.length;i+=3){par[find(p.ix[i])]=find(p.ix[i+1]);par[find(p.ix[i+1])]=find(p.ix[i+2])}
  const by=new Map();for(let i=0;i<p.ix.length;i+=3){const r=find(p.ix[i]);let q=by.get(r);if(!q)by.set(r,q={p,tris:[],box:[1e9,1e9,1e9,-1e9,-1e9,-1e9]});q.tris.push(i);for(let j=0;j<3;j++)for(let c=0;c<3;c++){const v=p.pos[p.ix[i+j]*3+c];if(v<q.box[c])q.box[c]=v;if(v>q.box[c+3])q.box[c+3]=v}}
  out.push(...by.values())}return out}
function wheels(k,parts,hit){
 const named=k.wheel?parts.filter(p=>hit(k.wheel,p)&&!hit(k.notWheel,p)):[],pool=loose(named.length?named:parts,k.wheelNear||0),all=boxOf(parts),half=(all[3]-all[0])/2
 // tyres: round seen from the side, at the edge of the car, near the ground
 const round=pool.filter(q=>{const [w,h,d]=[0,1,2].map(c=>q.box[c+3]-q.box[c]),x=Math.abs((q.box[0]+q.box[3])/2);return h>.4&&h<1.25&&Math.abs(h-d)<h*.09&&w<h*.75&&w>.05&&x>half*.45&&q.box[1]<all[1]+h*.3})
 if(!round.length)throw Error('no round things found, '+pool.length+' pieces of '+(named.length?'named parts':'everything'))
 const corner=(x,z)=>(x>0?1:0)+(z>0?2:0),big=[null,null,null,null];const mid=k.mid??0
 for(const q of round){const x=(q.box[0]+q.box[3])/2,z=(q.box[2]+q.box[5])/2,h=q.box[4]-q.box[1],c=corner(x,z-mid);const o=big[c];if(!o||h>o.h+.01||Math.abs(h-o.h)<=.01&&Math.abs(x)>Math.abs(o.x))big[c]={x,z,y:(q.box[1]+q.box[4])/2,h,box:q.box}}
 // the full width of each tyre: everything round with the same axle
 for(const [c,o] of big.entries()){if(!o)continue;o.lo=o.box[0];o.hi=o.box[3];for(const q of round){const x=(q.box[0]+q.box[3])/2,z=(q.box[2]+q.box[5])/2;if(corner(x,z-mid)===c&&Math.hypot(z-o.z,(q.box[1]+q.box[4])/2-o.y)<.04&&(k.twin?false:Math.abs(x-o.x)<.2)){o.lo=Math.min(o.lo,q.box[0]);o.hi=Math.max(o.hi,q.box[3])}}}
 const have=big.filter(Boolean);if(!big[1]&&!big[0]||!big[3]&&!big[2])throw Error('axle missing: '+have.map(o=>[o.x,o.z].map(v=>v.toFixed(2))).join(' | '))
 const front=[big[0],big[1]].filter(Boolean),rear=[big[2],big[3]].filter(Boolean),mean=(l,f)=>l.reduce((s,o)=>s+f(o),0)/l.length
 const R=Math.max(...have.map(o=>o.h))/2,zf=mean(front,o=>o.z),zr=mean(rear,o=>o.z),ground=Math.min(...have.map(o=>o.y-o.h/2))
 // everything inside the four drums goes with the wheels
 const drums=have.map(o=>({...o,r:o.h/2*1.015,lo:o.lo-(o.x<0?.05:.01),hi:o.hi+(o.x>0?.05:.01)})),inside=(x,y,z)=>drums.findIndex(o=>x>o.lo&&x<o.hi&&(y-o.y)**2+(z-o.z)**2<o.r*o.r)
 const body=[],sets=drums.map(()=>[])
 for(const p of parts){const of=new Int8Array(p.pos.length/3);for(let i=0;i<of.length;i++)of[i]=inside(p.pos[i*3],p.pos[i*3+1],p.pos[i*3+2]);const stay=hit(k.notWheel,p);let rest=p
  if(!stay)for(let d=0;d<drums.length;d++){if(!rest)break;const o2=rest===p?of:null,f=t=>t.every(i=>o2?o2[i]===d:inside(rest.pos[i*3],rest.pos[i*3+1],rest.pos[i*3+2])===d),[w,b]=split(rest,f);if(w)sets[d].push(w);rest=b}
  if(rest)body.push(rest)}
 return {body,sets,drums,R,zf,zr,ground}
}
// ---- 3
const VIEWS=(()=>{const l=[],add=(e,n,o=0)=>{for(let i=0;i<n;i++){const a=(i+o)/n*Math.PI*2,c=Math.cos(e*Math.PI/180);l.push([Math.sin(a)*c,Math.sin(e*Math.PI/180),Math.cos(a)*c])}};add(2,18);add(18,18,.5);add(40,18);add(66,8,.5);add(-9,12,.5);l.push([.02,1,.02]);return l})()
// which triangles are seen from outside; solid: extra triangles that only stand in the way
function outside(P,ix,{views=VIEWS,px=190,eps=.007,need=2,solid=[]}={}){
 const N=P.length/3,n=ix.length/3,hits=new Uint8Array(n),X=new Float32Array(N),Y=new Float32Array(N),Z=new Float32Array(N)
 for(const d of views){const D=unit(d),U=unit(cross(Math.abs(D[1])>.97?[0,0,1]:[0,1,0],D)),V=cross(D,U);let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9
  for(let i=0;i<N;i++){const a=P[i*3],b=P[i*3+1],c=P[i*3+2],x=X[i]=(U[0]*a+U[1]*b+U[2]*c)*px,y=Y[i]=(V[0]*a+V[1]*b+V[2]*c)*px;Z[i]=D[0]*a+D[1]*b+D[2]*c;if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y}
  const W=Math.ceil(x1-x0)+3,H=Math.ceil(y1-y0)+3,B=new Float32Array(W*H).fill(-1e9)
  const draw=(ax,ay,az,bx,by,bz,cx,cy,cz)=>{const D2=(bx-ax)*(cy-ay)-(cx-ax)*(by-ay);if(Math.abs(D2)<1e-6)return;const l=Math.max(0,Math.floor(Math.min(ax,bx,cx))),r=Math.min(W-1,Math.ceil(Math.max(ax,bx,cx))),t=Math.max(0,Math.floor(Math.min(ay,by,cy))),u=Math.min(H-1,Math.ceil(Math.max(ay,by,cy)))
   for(let y=t;y<=u;y++)for(let x=l;x<=r;x++){const q=x+.5,w=y+.5,a=((bx-q)*(cy-w)-(cx-q)*(by-w))/D2;if(a<-1e-4)continue;const b=((cx-q)*(ay-w)-(ax-q)*(cy-w))/D2;if(b<-1e-4)continue;const c=1-a-b;if(c<-1e-4)continue;const z=a*az+b*bz+c*cz,o=y*W+x;if(z>B[o])B[o]=z}}
  for(let i=0;i<n;i++){const a=ix[i*3],b=ix[i*3+1],c=ix[i*3+2];draw(X[a]-x0+1,Y[a]-y0+1,Z[a],X[b]-x0+1,Y[b]-y0+1,Z[b],X[c]-x0+1,Y[c]-y0+1,Z[c])}
  for(const t of solid){const q=t.map(p=>[(U[0]*p[0]+U[1]*p[1]+U[2]*p[2])*px-x0+1,(V[0]*p[0]+V[1]*p[1]+V[2]*p[2])*px-y0+1,D[0]*p[0]+D[1]*p[1]+D[2]*p[2]]);draw(...q[0],...q[1],...q[2])}
  const S=[[1/3,1/3],[.6,.2],[.2,.6],[.2,.2],[.46,.46],[.46,.08],[.08,.46]]
  for(let i=0;i<n;i++){if(hits[i]>=need)continue;const a=ix[i*3],b=ix[i*3+1],c=ix[i*3+2];for(const [u,v]of S){const w=1-u-v,x=(u*X[a]+v*X[b]+w*X[c]-x0+1)|0,y=(u*Y[a]+v*Y[b]+w*Y[c]-y0+1)|0,z=u*Z[a]+v*Z[b]+w*Z[c];if(z>=B[y*W+x]-eps){hits[i]++;break}}}}
 return i=>hits[i]>=need}
const seenOnly=(parts,opt)=>{let nv=0,ni=0;for(const p of parts){nv+=p.pos.length;ni+=p.ix.length}const P=new Float32Array(nv),ix=new Uint32Array(ni);let v=0,q=0;for(const p of parts){P.set(p.pos,v);for(let i=0;i<p.ix.length;i++)ix[q+i]=p.ix[i]+v/3;p.at=q/3;v+=p.pos.length;q+=p.ix.length}
 const ok=outside(P,ix,opt),out=[];for(const p of parts){const l=[];for(let i=0;i<p.ix.length;i+=3)if(ok(p.at+i/3))l.push(p.ix[i],p.ix[i+1],p.ix[i+2]);if(l.length)out.push(only(p,l))}return out}
// ---- what each triangle is: by the name of its material or part, by a box of the car (zones, x is taken without its sign)
const strong=m=>{if(m.most===undefined){const d=m.pic.l[0].d;let v=0;for(let i=3;i<d.length;i+=4)if(d[i]>v)v=d[i];m.most=v}return m.most}
// cover: clear glass over lamps, film: a see-through picture (only in the full car, fleetfull.mjs)
function sorted(k,parts,hit,{full=false}={}){
 const mats=[],out=[],of=(m,kind)=>{const f=mats.find(q=>q.from===m&&q.kind===kind);if(f)return f;const o={...m,from:m,kind};mats.push(o);return o}
 const guess=p=>{if(p.mat.as)return full||!['film','cover'].includes(p.mat.as)?p.mat.as:p.mat.as==='film'?'cut':'drop';if(p.mat.mode==='BLEND'&&!p.mat.pic&&p.mat.f[3]<=.03&&!k.keepClear)return 'drop';if(hit(k.cover,p))return full?'cover':'drop';for(const n of['head','tail','stop','left','right','glass','paint','mask','cut'])if(hit(k[n],p))return n==='cut'&&full&&p.mat.mode==='BLEND'?'film':n;if(k.signal&&hit(k.signal,p))return 'signal';if(p.mat.mode==='BLEND'&&p.mat.pic&&strong(p.mat)>.6)return full?'film':'cut';if(!k.noGlass&&(p.mat.mode==='BLEND'&&(p.mat.pic?strong(p.mat):p.mat.f[3])<.92||p.mat.trans>.3))return 'glass';return p.mat.mode==='MASK'?'cut':'plain'}
 for(const p of parts){const base=guess(p);let rest=p
  for(const z of k.zones||[]){if(!rest)break;const [kind,a,b,re]=z;if(re&&!hit(re,p))continue;const [w,r]=split(rest,t=>{const c=[0,1,2].map(j=>(rest.pos[t[0]*3+j]+rest.pos[t[1]*3+j]+rest.pos[t[2]*3+j])/3);c[0]=Math.abs(c[0]);return c.every((v,j)=>v>=a[j]&&v<=b[j])});if(w&&kind!=='drop')side(w,kind);rest=r}
  if(rest&&base!=='drop')side(rest,base)}
 function side(p,kind){if(kind==='signal'){const [l,r]=split(p,t=>(p.pos[t[0]*3]+p.pos[t[1]*3]+p.pos[t[2]*3])<0);if(l)out.push({...l,mat:of(p.mat,KIND.left)});if(r)out.push({...r,mat:of(p.mat,KIND.right)})}else out.push({...p,mat:of(p.mat,KIND[kind])})}
 return {parts:out,mats}}
// ---- 4. one mesh, cut, with a place in the picture of this car
const srgb=c=>c.map(v=>enc(Math.max(0,Math.min(1,v))))
function seen(mat,u,v,lod){const c=mat.pic?mat.pic.at(u,v,lod):[mat.f[0],mat.f[1],mat.f[2],mat.kind===KIND.cut?mat.f[3]:1];if(mat.wash&&mat.pic)for(let j=0;j<3;j++)c[j]*=mat.wash[j];const L=mat.look0||mat.look;if(L){const r=L(srgb(c.slice(0,3)),u,v);if(r)return [lin(r[0]),lin(r[1]),lin(r[2]),r[3]??c[3]]}return c}
const FS={pos:3,nor:3,uv:2,col:3,x:4}
const joined=l=>{const o={};for(const k in FS)o[k]=Float32Array.from(l.flatMap(m=>Array.from(m[k])));let b=0;o.ix=Uint32Array.from(l.flatMap(m=>{const r=Array.from(m.ix,i=>i+b);b+=m.pos.length/3;return r}));return o}
const solidOf=(P,N,ix,tone,rough=.9,kind=0,metal=0)=>({pos:Float32Array.from(P),nor:Float32Array.from(N),uv:new Float32Array(P.length/3*2).fill(-1),col:Float32Array.from({length:P.length},(_,i)=>tone[i%3]),x:Float32Array.from({length:P.length/3*4},(_,i)=>[kind,rough,metal,0][i%4]),ix:Uint32Array.from(ix)})
// a dark disc behind a wheel, and a plain wheel for far away
const disc=(x,y,z,r,s,tone,n=12)=>{const P=[x,y,z],N=[s,0,0],ix=[];for(let i=0;i<n;i++){const a=i/n*Math.PI*2;P.push(x,y+Math.cos(a)*r,z+Math.sin(a)*r);N.push(s,0,0);ix.push(0,1+i,1+(i+1)%n)}return solidOf(P,N,ix,tone)}
// a wheel for far away: its tread, and its outer side as a picture (u: towards the back, v: down)
function drum(R,w,tyre,face,n,no){const P=[],N=[],ix=[];for(let i=0;i<=n;i++){const a=i/n*Math.PI*2,c=Math.cos(a),s=Math.sin(a);for(const x of[-w/2,w/2]){P.push(x,c*R,s*R);N.push(0,c,s)}}for(let i=0;i<n;i++){const a=i*2;ix.push(a,a+1,a+2,a+1,a+3,a+2)}
 const F=disc(w/2,0,0,R,1,[1,1,1],n),uv=new Float32Array(F.pos.length/3*2);for(let i=0;i<uv.length/2;i++){uv[i*2]=face.W/2-F.pos[i*3+2]/R*(face.W/2-1.5);uv[i*2+1]=face.H/2-F.pos[i*3+1]/R*(face.H/2-1.5);F.x[i*4+3]=no}F.uv=uv
 return joined([solidOf(P,N,ix,tyre),F,disc(-w/2,0,0,R*.98,-1,[.1,.1,.1],Math.max(6,n>>1))])}
// the outer side of a wheel, seen along its axle
function faceOf(parts,R,S=96){const {P,ix,tri:of}=soup(parts),[f]=photos(P,ix,{dirs:[[1,0,0]],px:S*2/(2*R)}),c=new Float32Array(S*S*3),a=new Float32Array(S*S),look=finder([f],P,ix,9)
 for(let y=0;y<S;y++)for(let x=0;x<S;x++){let k=0;const q=[0,0,0];for(const [dx,dy]of[[.25,.25],[.75,.25],[.25,.75],[.75,.75]]){const z=-(x+dx-S/2)/(S/2-1.5)*R,h=-(y+dy-S/2)/(S/2-1.5)*R;if(z*z+h*h>R*R)continue;const r=look([0,h,z],[1,0,0]);if(!r||r.t<0)continue;const e=colourOf(of,r),n=normalOf(of,r);const l=.5+.5*Math.abs(n);for(let j=0;j<3;j++)q[j]+=e[j]*l;k++}for(let j=0;j<3;j++)c[(y*S+x)*3+j]=k?q[j]/k:.004}
 return {W:S,H:S,c,a}}
// all triangles of some parts in one list, and what a point of one of them looks like
function soup(parts){let nv=0,ni=0;for(const p of parts){nv+=p.pos.length;ni+=p.ix.length}const P=new Float32Array(nv),ix=new Uint32Array(ni),of=new Array(ni/3);let v=0,q=0;for(const p of parts){P.set(p.pos,v);for(let i=0;i<p.ix.length;i+=3){for(let j=0;j<3;j++)ix[q+i+j]=p.ix[i+j]+v/3;of[(q+i)/3]=[p,i]}v+=p.pos.length;q+=p.ix.length}return {P,ix,tri:of}}
const normalOf=(of,r)=>{const [p,i]=of[r.t];return p.nor[p.ix[i]*3]*r.a+p.nor[p.ix[i+1]*3]*r.b+p.nor[p.ix[i+2]*3]*r.c}
function colourOf(of,r,px=100){const [p,i]=of[r.t],m=p.mat,[a,b,c]=[p.ix[i],p.ix[i+1],p.ix[i+2]];if(!m.pic){const q=seen(m,0,0,0),v=[0,1,2].map(j=>p.col[a*3+j]*r.a+p.col[b*3+j]*r.b+p.col[c*3+j]*r.c);return [q[0]*v[0],q[1]*v[1],q[2]*v[2],q[3]]}
 const U=p.uv,w=m.pic.l[0],P=p.pos,ua=Math.abs((U[b*2]-U[a*2])*(U[c*2+1]-U[a*2+1])-(U[c*2]-U[a*2])*(U[b*2+1]-U[a*2+1]))*w.w*w.h,ar=Math.hypot(...cross([0,1,2].map(j=>P[b*3+j]-P[a*3+j]),[0,1,2].map(j=>P[c*3+j]-P[a*3+j]))),lod=Math.max(0,.5*Math.log2(Math.max(1e-9,ua/Math.max(1e-9,ar)))-Math.log2(px))
 return seen(m,U[a*2]*r.a+U[b*2]*r.b+U[c*2]*r.c,U[a*2+1]*r.a+U[b*2+1]*r.b+U[c*2+1]*r.c,lod)}
const shifted=(F,x,y,z,turn=false)=>{const o={...F,pos:F.pos.slice(),nor:F.nor.slice()};for(let i=0;i<o.pos.length;i+=3){if(turn){o.pos[i]*=-1;o.pos[i+2]*=-1;o.nor[i]*=-1;o.nor[i+2]*=-1}o.pos[i]+=x;o.pos[i+1]+=y;o.pos[i+2]+=z}return o}
// on its axles: the origin on the ground half way between them.  sink: the body is let down by so much; wheelSize: its wheels that much smaller (files that stand too high)
export function settle(k,w,plates=[]){const y0=w.ground,z0=(w.zf+w.zr)/2,f=k.wheelSize||1;for(const p of w.body)for(let i=0;i<p.pos.length;i+=3){p.pos[i+1]-=y0+(k.sink||0);p.pos[i+2]-=z0}
 w.sets.forEach((l,n)=>{const d=w.drums[n];for(const p of l)for(let i=0;i<p.pos.length;i+=3){p.pos[i+1]=(p.pos[i+1]-d.y)*f+d.h/2*f;p.pos[i+2]=(p.pos[i+2]-d.z)*f+d.z-z0}});for(const d of w.drums){d.h*=f;d.y=d.h/2;d.z-=z0}w.R*=f
 for(const q of plates){q.at[1]-=y0+(k.sink||0);q.at[2]-=z0}}
// how long, wide and high it is, where its axles, head and tail lamps are
export function measure(k,parts,w,base){const b=boxOf(parts),d=w.drums[0],low=boxOf(parts,(x,y)=>y>.25&&y<.75*Math.min(1,(b[4]-b[1])/1.45)),spot=kinds=>{let s=[0,0,0],n=0;for(const p of parts)if(kinds.includes(p.mat.kind))for(let i=0;i<p.ix.length;i+=3){const [q,r,t]=[0,1,2].map(j=>Array.from(p.pos.slice(p.ix[i+j]*3,p.ix[i+j]*3+3))),a=Math.hypot(...cross([0,1,2].map(c=>r[c]-q[c]),[0,1,2].map(c=>t[c]-q[c])));n+=a;for(let c=0;c<3;c++)s[c]+=a*Math.abs(q[c]+r[c]+t[c])/3*(c===2?Math.sign(q[2]):1)}return n?s.map(v=>+(v/n).toFixed(3)):null}
 const track=Math.abs(w.drums.reduce((s,q)=>s+Math.abs((q.box[0]+q.box[3])/2),0))/w.drums.length
 return {len:+(b[5]-b[2]).toFixed(3),wide:+(k.wide||low[3]-low[0]).toFixed(3),high:+(k.high||b[4]).toFixed(3),base:+base.toFixed(3),nose:+(-base/2-b[2]).toFixed(3),radius:+(d.h/2).toFixed(4),track:+track.toFixed(3),head:k.headAt||spot([KIND.head]),tail:k.tailAt||spot([KIND.tail])||spot([KIND.stop]),mass:k.mass,share:k.share,...k.turnR?{turn:k.turnR}:{},...k.box?{box:true}:{},...k.colors?{colors:k.colors}:{},...k.tag?{tag:k.tag}:{},name:k.name}}
export {loose,load,wheels,seenOnly,seen,srgb,boxOf,FLEET,sharp,KIND,sorted,outside,only,joined,solidOf,disc,drum,faceOf,soup,colourOf,shifted}
