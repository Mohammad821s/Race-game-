// node laneout.mjs [lanes.json] : the ways of the cars beyond the edge of the map.  Every lane that leaves goes on along its road (zone.json, net) for up to 90 m, every one that comes in begins there.
// Writes them into the lanes as `e` (after the last point) and `b` (before the first one): cm, from the lane's end outwards, each point as the step from the one before.  Can run again and again.
import fs from 'node:fs'
const OUT=process.env.ZONE||'D:/Projects/_shibuya/wt/dist/zone/',F=process.argv[2]||OUT+'lanes.json',J=JSON.parse(fs.readFileSync(F,'utf8')),Z=JSON.parse(fs.readFileSync(OUT+'zone.json','utf8')),{hypot,sin,cos,atan2,abs,min,max,round,floor,PI}=Math
const FAR=+process.env.FAR||90,wrap=a=>atan2(sin(a),cos(a)),head=(a,b)=>atan2(b[0]-a[0],a[1]-b[1])
const pts=p=>{const q=[];let a=0,b=0;for(let i=0;i<p.length;i+=2){a+=p[i];b+=p[i+1];q.push([a/100,b/100])}return q}
const roads=Z.net.filter(r=>r.k!=='ped'&&!(r.ly>0)).map(r=>r.c)
const outer=Z.buildings.filter(b=>b.far).flatMap(b=>b.rings.map(r=>r.c.map(p=>[p[0]/100,p[1]/100])))
const inside=(p,c)=>{let o=false;for(let i=0,j=c.length-1;i<c.length;j=i++)if(c[i][1]>p[1]!==c[j][1]>p[1]&&p[0]<(c[j][0]-c[i][0])*(p[1]-c[i][1])/(c[j][1]-c[i][1])+c[i][0])o=!o;return o}
// from q (a point near a road, looking along a) on: the points of the road's middle, and on to the road that follows it best
function follow(q,a){
 let best=null;for(const c of roads)for(let k=1;k<c.length;k++){const [ax,az]=c[k-1],[bx,bz]=c[k],ux=bx-ax,uz=bz-az,L=hypot(ux,uz);if(L<.01)continue;const t=max(0,min(1,((q[0]-ax)*ux+(q[1]-az)*uz)/(L*L))),px=ax+ux*t,pz=az+uz*t,d=hypot(q[0]-px,q[1]-pz),al=(ux*sin(a)-uz*cos(a))/L;if(abs(al)<.8||d>7)continue;if(!best||d<best.d)best={d,c,k,dir:Math.sign(al),p:[px,pz]}}
 if(!best)return null
 const line=[best.p];let {c,k,dir}=best,len=0;const add=p=>{const l=line.at(-1),d=hypot(p[0]-l[0],p[1]-l[1]);if(d>.05){line.push(p);len+=d}}
 for(let i=dir>0?k:k-1;i>=0&&i<c.length;i+=dir)add(c[i])
 for(let n=0;n<6&&len<FAR+20;n++){const e=line.at(-1),h=line.length>1?head(line.at(-2),e):a;let nx=null
  for(const o of roads)for(const [i,d] of o.map((p,i)=>hypot(p[0]-e[0],p[1]-e[1])<.6?[[i,1],[i,-1]]:[]).flat()){const p=o[i+d];if(!p||hypot(p[0]-line.at(-2)?.[0],p[1]-line.at(-2)?.[1])<.6)continue;const t=abs(wrap(head(o[i],p)-h));if(t<.75&&(!nx||t<nx.t))nx={t,o,i,d}}
  if(!nx)break;for(let i=nx.i+nx.d;i>=0&&i<nx.o.length;i+=nx.d)add(nx.o[i])}
 return line}
const soft=l=>{const q=[];for(let i=0;i<l.length;i++){if(!i||i===l.length-1){q.push(l[i]);continue}const a=l[i-1],p=l[i],b=l[i+1],la=hypot(p[0]-a[0],p[1]-a[1]),lb=hypot(b[0]-p[0],b[1]-p[1]),r=min(9,la*.48,lb*.48),A=[p[0]+(a[0]-p[0])*r/la,p[1]+(a[1]-p[1])*r/la],B=[p[0]+(b[0]-p[0])*r/lb,p[1]+(b[1]-p[1])*r/lb];for(let k=0;k<=6;k++){const t=k/6,u=1-t;q.push([u*u*A[0]+2*u*t*p[0]+t*t*B[0],u*u*A[1]+2*u*t*p[1]+t*t*B[1]])}}return q}
let n=0,short=[],hit=0,met=0,rows=0;const lens=[]
// every way inside the map, and the ways beyond it that are laid already: a new one ends before it meets one of them
const cells=new Map,ck=(x,z)=>floor(x/3)+','+floor(z/3),note=(x,z,who)=>{const k=ck(x,z);(cells.get(k)||cells.set(k,[]).get(k)).push([x,z,who])},meets=(p,who,r)=>{const i=floor(p[0]/3),j=floor(p[1]/3);for(let a=-1;a<2;a++)for(let b=-1;b<2;b++)for(const q of cells.get((i+a)+','+(j+b))||[])if(q[2]!==who&&hypot(q[0]-p[0],q[1]-p[1])<r)return true;return false}
const lay=(q,who)=>{for(let i=1;i<q.length;i++){const l=hypot(q[i][0]-q[i-1][0],q[i][1]-q[i-1][1]);for(let s=0;s<=l;s+=.7){const f=s/(l||1);note(q[i-1][0]+(q[i][0]-q[i-1][0])*f,q[i-1][1]+(q[i][1]-q[i-1][1])*f,who)}}}
J.lanes.forEach((l,i)=>lay(pts(l.p),i));J.links.forEach((k,i)=>lay(pts(k.p),'k'+i))
J.lanes.forEach((l,i)=>{delete l.e;delete l.b;const q=pts(l.p)
 for(const end of['e','b']){if(!(end==='e'?l.out:l.in))continue
  const o=end==='e'?q:[...q].reverse(),E=o.at(-1),a=head(o.at(-2),E),road=follow(E,a);if(!road){short.push([i,end,0]);continue}
  const R=soft(road),side=(E[0]-R[0][0])*cos(a)+(E[1]-R[0][1])*sin(a),out=[E];let s=0,last=E
  // every 2 m beside the middle of the road, as far from it as the lane was
  const S=[0];for(let k=1;k<R.length;k++)S.push(S[k-1]+hypot(R[k][0]-R[k-1][0],R[k][1]-R[k-1][1]))
  const at=s=>{let k=1;while(k<R.length-1&&S[k]<s)k++;const f=(s-S[k-1])/(S[k]-S[k-1]||1);return [R[k-1][0]+(R[k][0]-R[k-1][0])*f,R[k-1][1]+(R[k][1]-R[k-1][1])*f]}
  for(s=2;s<=min(FAR,S.at(-1));s+=2){const p=at(s),h=head(at(max(0,s-1.5)),at(min(S.at(-1),s+1.5))),w=[p[0]+cos(h)*side,p[1]+sin(h)*side];if(outer.some(c=>inside(w,c))){hit++;break}if(meets(w,i,s>6?2.35:1.9)){met++;break}out.push(w);last=w}
  // it goes through a row of barriers, also aslant (fleet.js lowers those before a car), never along one
  {const near=p=>Z.blocks.some(b=>hypot(b[0]-p[0],b[1]-p[1])<1.62);let h=-1,k=0;for(let s=0,j=1;j<out.length&&!k;j++){const l=hypot(out[j][0]-out[j-1][0],out[j][1]-out[j-1][1]);for(let f=.25;f<=1;f+=.25)if(near([out[j-1][0]+(out[j][0]-out[j-1][0])*f,out[j-1][1]+(out[j][1]-out[j-1][1])*f])){if(h<0)h=s+l*f;else if(s+l*f>h+7){k=j;break}}s+=l}const all=new Set;Z.blocks.forEach((b,n)=>{if(out.some(p=>hypot(b[0]-p[0],b[1]-p[1])<1.9))all.add(n)});if(k&&all.size>9){rows++;out.length=max(1,k-2)}}
  const L=out.slice(1).reduce((v,p,k)=>v+hypot(p[0]-out[k][0],p[1]-out[k][1]),0);lens.push(L);if(L<45)short.push([i,end,Math.round(L)])
  const cm=out.map(p=>[round(p[0]*100),round(p[1]*100)]);lay(out.slice(1),i);l[end]=cm.slice(1).flatMap((p,k)=>[p[0]-cm[k][0],p[1]-cm[k][1]]);n++}})
fs.writeFileSync(F,JSON.stringify(J));console.log(n,'ways beyond the edge, mean',(lens.reduce((a,b)=>a+b,0)/lens.length).toFixed(0),'m; shorter than 45 m:',JSON.stringify(short),'; stopped by a house',hit,'by another way',met,'by barriers',rows)
