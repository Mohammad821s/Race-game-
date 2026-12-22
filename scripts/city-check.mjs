// City (Tokyo zone) checks on the baked files. Fails the build on a regression.   node scripts/city-check.mjs [dist folder] [--json out.json]
//  1. on the road, in 3D: every building, raised part, shop front, pier, post, signal, vending machine, tree, rail and box against the
//     drivable polygon, with heights: nothing stands in a lane, an overhang clears 4.5 m and stands on columns;
//  2. connectivity: one network, a car fits everywhere (car width + 0.5 m), every dead end is closed, nothing is trapped;
//  3. heights: streets do not tilt sideways, gradient capped, the Scramble is level;
//  5. raised ways: barriers only on outer edges and never through another deck, room between crossing decks, headroom over streets, a support in
//     reach of every point, stairs that end on the ground or on a deck;
//  6. the ground as drawn (city-ground.mjs): no slit along any kerb, every tree on the ground or on a roof;
//  4. models: source file in the repo, author, licence and link in both credit lists, for the single models, for every part of the kit and for the cars and trains of the traffic;
//  7. the kit (kit.json): nothing that stands on the pavement reaches over the asphalt, everything has a place inside the town, the trees are turned away from the lanes;
//  8. no wall and no sign lies in one plane with another (city-faces.mjs): such a pair flickers while driving.
import fs from 'node:fs'
import path from 'node:path'
import sharp from 'sharp'
const args=process.argv.slice(2),DIST=args.find(a=>!a.startsWith('--')&&!a.endsWith('.json'))||path.join(path.dirname(new URL(import.meta.url).pathname.replace(/^\/(\w:)/,'$1')),'..','dist')
const jsonOut=args.includes('--json')?args[args.indexOf('--json')+1]:null
const Z=JSON.parse(fs.readFileSync(path.join(DIST,'zone/zone.json'),'utf8'))
const {data:px,info}=await sharp(path.join(DIST,'zone/collide.png')).raw().toBuffer({resolveWithObject:true}),CH=info.channels,R=Z.raster
// ---- the picture the game drives on: red = distance to the nearest solid thing, blue = kind of ground (0 asphalt)
const gap=(x,z)=>{const u=(x-R.x)/R.cell-.5,v=(z-R.z)/R.cell-.5,i=Math.floor(u),j=Math.floor(v);if(i<0||j<0||i>=R.w-1||j>=R.h-1)return -5
 const a=u-i,b=v-j,d=k=>px[k*CH];return ((d(j*R.w+i)*(1-a)+d(j*R.w+i+1)*a)*(1-b)+(d((j+1)*R.w+i)*(1-a)+d((j+1)*R.w+i+1)*a)*b-80)/12}
// ---- the drivable polygon: kerb rings, even-odd; distance to its edge from a grid of segments
const rings=Z.kerbs.map(r=>r.map(([x,z])=>[x/100,z/100])),G=6,grid=new Map(),rows=new Map()
for(const r of rings)for(let i=0;i+1<r.length;i++){const [x0,z0]=r[i],[x1,z1]=r[i+1],s=[x0,z0,x1,z1]
 for(let a=Math.floor(Math.min(x0,x1)/G);a<=Math.floor(Math.max(x0,x1)/G);a++)for(let b=Math.floor(Math.min(z0,z1)/G);b<=Math.floor(Math.max(z0,z1)/G);b++){const k=a+','+b;let l=grid.get(k);if(!l)grid.set(k,l=[]);l.push(s)}
 for(let b=Math.floor(Math.min(z0,z1)/G);b<=Math.floor(Math.max(z0,z1)/G);b++){let l=rows.get(b);if(!l)rows.set(b,l=[]);l.push(s)}}
const inside=(x,z)=>{let c=false;for(const [x0,z0,x1,z1] of rows.get(Math.floor(z/G))||[])if((z0>z)!==(z1>z)&&x<x0+(z-z0)*(x1-x0)/(z1-z0))c=!c;return c}
const edge=(x,z,reach=6)=>{let best=reach;const n=Math.ceil(reach/G);for(let a=Math.floor(x/G)-n;a<=Math.floor(x/G)+n;a++)for(let b=Math.floor(z/G)-n;b<=Math.floor(z/G)+n;b++)for(const [x0,z0,x1,z1] of grid.get(a+','+b)||[]){
  const dx=x1-x0,dz=z1-z0,t=Math.max(0,Math.min(1,((x-x0)*dx+(z-z0)*dz)/(dx*dx+dz*dz||1))),d=Math.hypot(x-x0-t*dx,z-z0-t*dz);if(d<best)best=d}return best}
// metres off the asphalt: positive outside, negative inside
const off=(x,z)=>{const d=edge(x,z);return inside(x,z)?-d:d}
// ---- heights exactly as the game reads them
const T=Z.terrain;let D=T.d;if(T.enc==='mm-delta'){D=new Float32Array(T.d.length);let a=0;for(let i=0;i<D.length;i++){a+=T.d[i];D[i]=a/10}}
const H=(x,z)=>{const X=Math.min(Math.max((x-T.x)/T.cell,0),T.w-1.001),Y=Math.min(Math.max((z-T.z)/T.cell,0),T.h-1.001),i=X|0,j=Y|0,a=X-i,b=Y-j,k=j*T.w+i;return ((D[k]*(1-a)+D[k+1]*a)*(1-b)+(D[k+T.w]*(1-a)+D[k+T.w+1]*a)*b)/100}
const [bx0,bz0,bx1,bz1]=Z.box,PLAY=9,inPlay=(x,z,m=0)=>x>bx0+PLAY+m&&x<bx1-PLAY-m&&z>bz0+PLAY+m&&z<bz1-PLAY-m
const closures=(Z.closures||[]).map(([x,z,a,w,kind])=>({x,z,a,w,kind})),shut=closures.filter(c=>c.kind!=='edge')
const nearClosure=(x,z,r)=>closures.some(c=>{const vx=Math.cos(c.a),vz=Math.sin(c.a),t=Math.max(-c.w/2,Math.min(c.w/2,(x-c.x)*vx+(z-c.z)*vz));return Math.hypot(x-c.x-vx*t,z-c.z-vz*t)<r})
const fails=[],notes={},bad=(group,msg,x,z)=>{(notes[group]||=[]).push(x===undefined?msg:`${msg} at (${x.toFixed(0)},${z.toFixed(0)})`)}
const LIMIT={carWidth:1.96,clear:(1.96+.5)/2,post:.5,overhang:4.5,buildingOnAsphalt:1,crossP95:2,crossOver5:80,gradientMax:10,scrambleRange:.1}
// ================= 1. on the road, in 3D
const sizes={lamp:.15,signal:.15,bus:null,metro:1.1,bench:.3,bin:.3,bollard:.1,column:.4,poster:.3,flag:.1}   // radius of the foot; null = a box, below
let nb=0,area=0,low=0,noCol=0,over=0,shop=0
const cols=(Z.pill||[]).filter(p=>p[5]==='col'||p[5]==='ad')   // plain columns and round ones with posters
for(const b of Z.buildings){if(b.far||b.gone||b.st==='roof')continue
 const c=b.rings[0].c.map(([x,z])=>[x/100,z/100]);if(c.length<3)continue
 let x0=1e9,z0=1e9,x1=-1e9,z1=-1e9;for(const [x,z] of c){x0=Math.min(x0,x);z0=Math.min(z0,z);x1=Math.max(x1,x);z1=Math.max(z1,z)}
 const inB=(x,z)=>{let k=false;for(let i=0,j=c.length-1;i<c.length;j=i++)if((c[i][1]>z)!==(c[j][1]>z)&&x<c[i][0]+(z-c[i][1])*(c[j][0]-c[i][0])/(c[j][1]-c[i][1]))k=!k;return k}
 let on=0,ox=0,oz=0;for(let x=x0+.25;x<x1;x+=.5)for(let z=z0+.25;z<z1;z+=.5)if(inB(x,z)&&inside(x,z)&&edge(x,z,1)>.3){on++;ox=x;oz=z}
 const m2=on*.25,mn=b.mn/100
 if(mn<=0){if(m2>LIMIT.buildingOnAsphalt){nb++;area+=m2;bad('building on asphalt',`building ${b.id}: ${m2.toFixed(1)} m2 of its ground floor`,ox,oz)}
  // shop fronts sit on the street edges of ground buildings: the strip 0.6 m in front of such an edge is not a lane
  b.rings[0].e.forEach((e,i)=>{if(e[0]!==0)return;const p=c[i],q=c[(i+1)%c.length],L=Math.hypot(q[0]-p[0],q[1]-p[1]);if(L<2)return;const nx=(q[1]-p[1])/L,nz=-(q[0]-p[0])/L
   for(let s=1;s<L-1;s+=1){const x=p[0]+(q[0]-p[0])*s/L+nx*.3,z=p[1]+(q[1]-p[1])*s/L+nz*.3;if(inside(x,z)&&edge(x,z,1)>.15){shop++;bad('shop front in a lane',`building ${b.id}`,x,z);break}}})}
 else if(m2>1){over++   // a raised part over asphalt: a real overhang needs headroom and columns
  if(mn<LIMIT.overhang){low++;bad('overhang too low',`building ${b.id}: ${mn.toFixed(1)} m over the street (needs ${LIMIT.overhang})`,ox,oz)}
  if(!cols.some(p=>p[0]>x0-2&&p[0]<x1+2&&p[1]>z0-2&&p[1]<z1+2)){noCol++;bad('overhang without columns',`building ${b.id}`,ox,oz)}}}
if(nb)fails.push(`${nb} ground buildings stand on asphalt (${area.toFixed(0)} m2)`);if(shop)fails.push(`${shop} shop fronts reach into a lane`);if(low)fails.push(`${low} overhangs lower than ${LIMIT.overhang} m`);if(noCol)fails.push(`${noCol} overhangs without columns`)
const propCount={}
const point=(name,list,need,r=0)=>{let n=0;for(const p of list||[]){if(!inPlay(p[0],p[1]))continue;const d=off(p[0],p[1])-r;if(d<need-.02){n++;bad(name+' too close to the lane',`${d.toFixed(2)} m (needs ${need})`,p[0],p[1])}}propCount[name]=[(list||[]).length,n];if(n)fails.push(`${n} of ${(list||[]).length} ${name} closer than ${need} m to the asphalt`)}
point('signals',Z.props.signal,LIMIT.post);point('street lamps',Z.props.lamp,LIMIT.post);point('utility poles',Z.poles,LIMIT.post);point('trees',Z.trees,LIMIT.post)
point('bollards',Z.props.bollard,.1);point('benches',Z.props.bench,.3,.3);point('bins',Z.props.bin,.3,.3);point('subway entrances',Z.props.metro,.3,1.1);point('piers',(Z.pill||[]).filter(p=>p[5]!=='foot'&&p[5]!=='col'),0,.5);point('columns',cols,0,.35)
// boxes: every corner behind the kerb
const boxy=(name,list,w,d,turn=0)=>{let n=0;for(const p of list||[]){if(!inPlay(p[0],p[1]))continue;const a=(p[2]||0)+turn,c=Math.cos(a),s=Math.sin(a);let worst=9
  for(const [u,v] of[[-w/2,-d/2],[w/2,-d/2],[w/2,d/2],[-w/2,d/2],[0,0]])worst=Math.min(worst,off(p[0]+c*u+s*v,p[1]+s*u-c*v))
  if(worst<0){n++;bad(name+' over the lane',`${(-worst).toFixed(2)} m inside`,p[0],p[1])}}propCount[name]=[(list||[]).length,n];if(n)fails.push(`${n} of ${(list||[]).length} ${name} stick out over the asphalt`)}
boxy('vending machines',(Z.vend||[]).map(([x,z,a,sd])=>[x,z,a+(sd>0?Math.PI/2:-Math.PI/2)]),1.41,.68);point('signs',(Z.signs||[]).filter(q=>q[3]===1),LIMIT.post);boxy('bus stops',Z.props.bus,4,1.6)
{let n=0;for(const l of Z.guard||[])for(let i=0;i+1<l.length;i++){const L=Math.hypot(l[i+1][0]-l[i][0],l[i+1][1]-l[i][1]);for(let s=0;s<=L;s+=1){const x=l[i][0]+(l[i+1][0]-l[i][0])*s/(L||1),z=l[i][1]+(l[i+1][1]-l[i][1])*s/(L||1);if(inPlay(x,z)&&off(x,z)<0.05){n++;bad('guard rail in a lane','',x,z)}}}
 propCount['guard rail points']=[(Z.guard||[]).length,n];if(n)fails.push(`${n} guard rail points on the asphalt`)}
{let n=0;for(const b of[...(Z.boxes||[]),...(Z.blocks||[]),...(Z.signs||[]).filter(q=>q[3]===0)]){if(!inPlay(b[0],b[1])||nearClosure(b[0],b[1],9))continue;if(off(b[0],b[1])<0){n++;bad('barrier in a lane','',b[0],b[1])}}propCount['closure barriers']=[(Z.blocks||[]).length,n];if(n)fails.push(`${n} barrier pieces stand in a lane away from any closure`)}
// ================= 2. connectivity
const g=Z.graph;let conn=null
if(!g)fails.push('zone.json has no road graph')
else{const N=g.n.length,adj=Array.from({length:N},()=>[]),out=Array.from({length:N+1},()=>[]),inn=Array.from({length:N+1},()=>[]),SRC=N
 let blocked=0,noGate=0;const deg=new Int32Array(N),stubEnd=[]
 for(const [a,b,ow,w,pts] of g.e){
  // walk the piece metre by metre: inside the play area a car must fit
  const st=[],xy=[];for(let i=0;i+1<pts.length;i++){const L=Math.hypot(pts[i+1][0]-pts[i][0],pts[i+1][1]-pts[i][1]),n=Math.max(1,Math.ceil(L));for(let k=0;k<(i+2===pts.length?n+1:n);k++){const x=pts[i][0]+(pts[i+1][0]-pts[i][0])*k/n,z=pts[i][1]+(pts[i+1][1]-pts[i][1])*k/n
    xy.push([x,z]);st.push(!inPlay(x,z,LIMIT.clear+.4)?'out':nearClosure(x,z,2.2)&&shut.some(c=>Math.hypot(c.x-x,c.z-z)<c.w/2+2.5)?'shut':!inside(x,z)||gap(x,z)<LIMIT.clear?[x,z]:'ok')}}
  const block=st.find(s=>Array.isArray(s));if(block){blocked++;bad('lane blocked',`car does not fit (room ${gap(block[0],block[1]).toFixed(2)} m each side, needs ${LIMIT.clear.toFixed(2)})`,block[0],block[1]);continue}
  if(st.every(s=>s==='out'))continue
  const A=st[0]==='ok',B=st[st.length-1]==='ok',whole=st.every(s=>s==='ok')
  if(whole){adj[a].push(b);adj[b].push(a);out[a].push(b);inn[b].push(a);if(!ow){out[b].push(a);inn[a].push(b)};deg[a]++;deg[b]++;continue}
  // the piece leaves the play area or ends at a closure: each open end is a stub
  for(const [n,open,cut,fwd] of[[a,A,st.findIndex(s=>s!=='ok'),true],[b,B,st.length-1-[...st].reverse().findIndex(s=>s!=='ok'),false]]){if(!open)continue;deg[n]++
   if(st[cut]==='out'){out[SRC].push(n);inn[SRC].push(n);if(fwd||!ow){out[n].push(SRC)}if(!fwd||!ow){inn[n].push(SRC)}
    const at=xy[fwd?cut-1:cut+1]||xy[cut]   // the last metre still inside the play area: an edge barrier must stand just beyond it
    if(!closures.some(c=>c.kind==='edge'&&Math.hypot(at[0]-c.x,at[1]-c.z)<c.w/2+8)){const p=at;noGate++;bad('border without a barrier','',p[0],p[1])}}}
 }
 const spawn=(()=>{const [sx,sz]=Z.spots.cross;let k=0,d=1e9;g.n.forEach(([x,z],i)=>{const q=Math.hypot(x-sx,z-sz);if(q<d&&adj[i].length){d=q;k=i}});return k})()
 const comp=new Int32Array(N).fill(-1);let nc=0;const live=[...Array(N).keys()].filter(i=>deg[i]>0)
 for(const s of live){if(comp[s]>=0)continue;const q=[s];comp[s]=nc;while(q.length)for(const m of adj[q.pop()])if(comp[m]<0){comp[m]=nc;q.push(m)}nc++}
 const reach=(nb,from)=>{const seen=new Uint8Array(N+1);seen[from]=1;const q=[from];while(q.length)for(const m of nb[q.pop()])if(!seen[m]){seen[m]=1;q.push(m)}return seen}
 out[SRC].push(spawn);inn[SRC].push(spawn);const fw=reach(out,SRC),bw=reach(inn,SRC)
 const unreach=live.filter(i=>comp[i]===comp[spawn]&&!fw[i]),twoWay=new Uint8Array(N);for(const [a,b,ow] of g.e)if(!ow){twoWay[a]=1;twoWay[b]=1}
 const trapped=live.filter(i=>comp[i]===comp[spawn]&&twoWay[i]&&!bw[i])
 // dead ends: a point with one way out inside the play area must have a closure
 let open=0,dead=0;for(const i of live){if(adj[i].length+0!==1||deg[i]!==1)continue;const [x,z]=g.n[i];if(!inPlay(x,z))continue;dead++;if(!shut.some(c=>Math.hypot(c.x-x,c.z-z)<8)){open++;bad('dead end not closed','',x,z)}}
 conn={components:nc,nodes:live.length,blocked,deadEnds:shut.length,deadEndsOpen:open,borderWithoutBarrier:noGate,unreachable:unreach.length,trapped:trapped.length}
 if(nc!==1)fails.push(`road network in ${nc} pieces`);if(blocked)fails.push(`${blocked} lanes a car does not fit through`);if(open)fails.push(`${open} dead ends without a closure`)
 if(noGate)fails.push(`${noGate} roads cross the border without a barrier`);if(unreach.length)fails.push(`${unreach.length} points cannot be reached from the spawn or a border entry`);if(trapped.length)fails.push(`${trapped.length} two-way points with no way out`)}
// ================= 3. heights
let heights=null;const heightsAt=[]
if(g){const cross=[],grad=[];for(const [a,b,ow,w,pts] of g.e)for(let i=0;i+1<pts.length;i++){const dx=pts[i+1][0]-pts[i][0],dz=pts[i+1][1]-pts[i][1],L=Math.hypot(dx,dz);if(L<3)continue;const ux=dx/L,uz=dz/L,d=Math.max(.8,w/2-.3)
   for(let s=1.5;s<L-1.5;s+=2){const x=pts[i][0]+ux*s,z=pts[i][1]+uz*s;if(!inPlay(x,z))continue
    grad.push(Math.abs(H(x+ux*1.4,z+uz*1.4)-H(x-ux*1.4,z-uz*1.4))/2.8*100);cross.push(Math.abs(H(x-uz*d,z+ux*d)-H(x+uz*d,z-ux*d))/(2*d)*100)}}
 cross.sort((a,b)=>a-b);const p95=cross[Math.floor(cross.length*.95)],over5=cross.filter(v=>v>5).length,gmax=Math.max(...grad)
 let lo=9,hi=-9;for(let x=-22;x<=22;x+=2)for(let z=-22;z<=22;z+=2)if(Math.hypot(x,z)<22&&inside(x,z)){const h=H(x,z);if(h<lo){lo=h;heightsAt[0]=[x,z,h]}if(h>hi){hi=h;heightsAt[1]=[x,z,h]}}
 heights={points:cross.length,crossP95:+p95.toFixed(2),crossOver5:over5,gradientMax:+gmax.toFixed(2),scrambleRange:+(hi-lo).toFixed(3)}
 if(p95>LIMIT.crossP95)fails.push(`streets tilt sideways: 95 % of points within ${p95.toFixed(2)} % (limit ${LIMIT.crossP95})`);if(over5>LIMIT.crossOver5)fails.push(`${over5} points with more than 5 % cross-slope (limit ${LIMIT.crossOver5})`)
 if(gmax>LIMIT.gradientMax)fails.push(`gradient ${gmax.toFixed(1)} % (limit ${LIMIT.gradientMax})`);if(hi-lo>LIMIT.scrambleRange)fails.push(`the Scramble is not level: ${(hi-lo).toFixed(2)} m`)}
// ================= 5. raised ways: decks, stairs, tracks (to look at only, in no graph)
{const D=(Z.decks||[]).map((d,n)=>{const tri=[],g=new Map(),v=d.v
  for(let i=0;i<d.i.length;i+=3){const p=[0,1,2].map(j=>{const a=d.i[i+j]*3;return [v[a]/100,v[a+1]/100,v[a+2]/100]});tri.push(p)
   const xs=p.map(q=>q[0]),zs=p.map(q=>q[1]);for(let a=Math.floor(Math.min(...xs)/8);a<=Math.floor(Math.max(...xs)/8);a++)for(let b=Math.floor(Math.min(...zs)/8);b<=Math.floor(Math.max(...zs)/8);b++){const k=a+','+b;if(!g.has(k))g.set(k,[]);g.get(k).push(p)}}
  const e=[];for(let i=0;i<d.e.length;i+=7)e.push([d.e[i]/100,d.e[i+1]/100,d.e[i+2]/100,d.e[i+3]/100,d.e[i+4]/100,d.e[i+5]/100,d.e[i+6]])
  return {n,k:d.k,gd:d.gd/100,par:d.par/100,tri,e,g,at(x,z){for(const [a,b,c] of g.get(Math.floor(x/8)+','+Math.floor(z/8))||[]){const q=(b[1]-c[1])*(a[0]-c[0])+(c[0]-b[0])*(a[1]-c[1]),s=((b[1]-c[1])*(x-c[0])+(c[0]-b[0])*(z-c[1]))/q,u=((c[1]-a[1])*(x-c[0])+(a[0]-c[0])*(z-c[1]))/q;if(s>-1e-3&&u>-1e-3&&s+u<1.001)return s*a[2]+u*b[2]+(1-s-u)*c[2]}return null}}})
 // well inside a deck: the point and four points 0.3 m around it
 const deep=(d,x,z)=>{const y=d.at(x,z);return y!==null&&[[.3,0],[-.3,0],[0,.3],[0,-.3]].every(([a,b])=>d.at(x+a,z+b)!==null)?y:null}
 const cut={},hitAt=(m,x,z)=>{cut[m]=(cut[m]||0)+1;bad(m,'',x,z)},rail=(x,z,y,par,own,name)=>{for(const d of D){const t=deep(d,x,z);if(t===null)continue;if(d.n===own){hitAt('barrier inside its own deck',x,z);return}if(y<t+.1&&y+par>t-d.gd){hitAt('barrier through another deck',x,z);return}}}
 let nr=0;for(const d of D)for(const [ax,az,ay,bx,bz,by,f] of d.e)if(f===1||f===2){const l=Math.hypot(bx-ax,bz-az),n=Math.max(1,Math.ceil(l*2));for(let i=0;i<n;i++){const s=(i+.5)/n;nr++;rail(ax+(bx-ax)*s,az+(bz-az)*s,ay+(by-ay)*s,d.par,d.n)}}
 const free=(x,z)=>inPlay(x,z,-140),sup=[...(Z.pill||[]).filter(p=>p[5]!=='col'),...(Z.bents||[])].map(p=>[p[0],p[1]]),stairEnd=[]
 for(const [w,c] of Z.stairs||[]){const h=w/200
  for(let i=0;i+1<c.length;i++){const [ax,az,ay]=c[i].map(v=>v/100),[bx,bz,by]=c[i+1].map(v=>v/100),l=Math.hypot(bx-ax,bz-az)||1,nx=(bz-az)/l,nz=-(bx-ax)/l,n=Math.max(1,Math.ceil(l*2))
   for(let j=0;j<n;j++){const s=(j+.5)/n,x=ax+(bx-ax)*s,z=az+(bz-az)*s,y=ay+(by-ay)*s;for(const o of[-h,h]){nr++;rail(x+nx*o,z+nz*o,y,1.1,-1)}
    for(const o of[-h+.2,0,h-.2])if(inside(x+nx*o,z+nz*o)&&edge(x+nx*o,z+nz*o,1)>.25&&y-.42-H(x+nx*o,z+nz*o)<LIMIT.overhang){hitAt('stair low over the street',x,z);break}}}
  const a=c[0],b=c[c.length-1],lo=a[2]<b[2]?a:b;stairEnd.push([a[0]/100,a[1]/100],[b[0]/100,b[1]/100])
  const x=lo[0]/100,z=lo[1]/100,y=lo[2]/100;if(Math.abs(y-H(x,z))>.6&&!D.some(d=>[-.4,0,.4].some(p=>[-.4,0,.4].some(q=>{const t=d.at(x+p,z+q);return t!==null&&Math.abs(t-y)<.6})))&&gap(x,z)>1.5)hitAt('stair that ends in the air',x,z)}
 // room between decks, over the street, and a support within reach of every point
 let clear=99,room=99,far={};const REACH={foot:26,metro:26,rail:26,road:42}
 for(const d of D){const hold=[...sup.filter(([x,z])=>d.at(x,z)!==null||[...Array(8).keys()].some(i=>d.at(x+7*Math.cos(i*.785),z+7*Math.sin(i*.785))!==null)),...(d.k==='foot'?stairEnd:[]),...d.e.filter(e=>e[6]!==1).flatMap(e=>[[(e[0]+e[3])/2,(e[1]+e[4])/2]])]
  const seen=new Set();for(const t of d.tri){const xs=t.map(q=>q[0]),zs=t.map(q=>q[1]);for(let x=Math.ceil(Math.min(...xs)/2)*2;x<=Math.max(...xs);x+=2)for(let z=Math.ceil(Math.min(...zs)/2)*2;z<=Math.max(...zs);z+=2){const k=x+','+z;if(seen.has(k))continue;const y=d.at(x,z);if(y===null)continue;seen.add(k);if(!free(x,z))continue
   if(inside(x,z)){const c=y-d.gd-H(x,z);clear=Math.min(clear,c);if(c<LIMIT.overhang)hitAt('deck too low over the street',x,z)}
   for(const o of D)if(o.n!==d.n){const u=deep(o,x,z);if(u===null||u>y)continue;const r=y-d.gd-u;room=Math.min(room,r);if(r<(o.k==='foot'?2.2:4))hitAt('no room between two decks',x,z)}
   if(!inPlay(x,z))continue;let m=1e9;for(const h of hold)m=Math.min(m,Math.hypot(h[0]-x,h[1]-z));far[d.k]=Math.max(far[d.k]||0,m);if(m>REACH[d.k])hitAt('deck without a support in reach',x,z)}}}
 point('deck columns',(Z.pill||[]).filter(p=>p[5]==='foot'),0,.35)
 for(const [m,n] of Object.entries(cut))fails.push(`${m}: ${n} points`)
 console.log('city decks',JSON.stringify({decks:D.length,stairs:(Z.stairs||[]).length,barrierPoints:nr,lowestOverStreet:+clear.toFixed(2),leastRoomBetween:+room.toFixed(2),farthestFromSupport:Object.fromEntries(Object.entries(far).map(([k,v])=>[k,+v.toFixed(1)])),faults:cut}))}
// ================= 4. models: every tk_*.glb has its source file, a row in docs/city-credits.md and a line in the credits page
const ROOT=path.join(path.dirname(new URL(import.meta.url).pathname.replace(/^\/(\w:)/,'$1')),'..'),MD=fs.readFileSync(path.join(ROOT,'docs/city-credits.md'),'utf8').split('\n'),PAGE=fs.readFileSync(path.join(ROOT,'dist/credits.html'),'utf8')
const models=fs.readdirSync(path.join(DIST,'zone')).filter(f=>/^tk_.*\.glb$/.test(f)),lost=[]
for(const f of models){const row=MD.find(l=>l.startsWith('|')&&l.includes('`'+f+'`'))?.split('|').map(c=>c.trim());if(!row){lost.push(f+': no row in docs/city-credits.md');continue}
 const [,,,src,,author,licence,link]=row,uid=/[0-9a-f]{32}/.exec(link||'')?.[0];if(!fs.existsSync(path.join(ROOT,'sources/city',(src||'').replaceAll('`',''))))lost.push(f+': no source file '+src)
 if(!author||!/^CC (0|BY 4\.0)$/.test(licence||''))lost.push(f+': author or licence missing');if(!uid||!PAGE.includes(uid)||!PAGE.includes(author))lost.push(f+': not in the credits page')}
// the kit: every part named in kit.json has a row; a row from Sketchfab has its source file, licence and a line in the credits page
const KIT=JSON.parse(fs.readFileSync(path.join(DIST,'zone/kit.json'),'utf8')),named=new Set();let kitRows=0
// the trees are turned so that no branch hangs low over a lane: the turns count through Z.trees and then the kit's own, so they are out of date once a tree comes or goes
{const n=Z.trees.length+(KIT['+trees']||[]).length;if(Z.turnOf!==n||(Z.turn||[]).some(q=>q[0]<1||q[0]>n))fails.push(`${n} trees, but their turns were worked out for ${Z.turnOf}: run sources/city/tools/tools/treeturn.mjs write`)}
for(const l of MD.slice(MD.findIndex(l=>l.startsWith('## The kit')),MD.findIndex(l=>l.startsWith('## Cars and trains')))){const c=l.split('|').map(v=>v.trim());if(c.length<9||!/^`/.test(c[2]))continue
 const parts=[...c[2].matchAll(/`([^`]+)`/g)].map(m=>m[1]).slice(1);parts.forEach(v=>named.add(v));kitRows++;const [,what,,src,model,author,licence,link]=c,uid=/[0-9a-f]{32}/.exec(link)?.[0]
 if(licence==='own')continue
 if(licence==='CC0'){if(!link.startsWith('https://polyhaven.com/a/')||!PAGE.includes(link))lost.push('kit '+what+': not in the credits page');continue}
 if(licence!=='CC BY 4.0'||!author)lost.push('kit '+what+': author or licence missing');if(!fs.existsSync(path.join(ROOT,'sources/city',src.replaceAll('`',''))))lost.push('kit '+what+': no source file '+src)
 if(!uid||!PAGE.includes(uid)||!PAGE.includes(author.replaceAll('&','&amp;')))lost.push('kit '+what+': not in the credits page')}
for(const id in KIT)if(!/^\+/.test(id)&&!named.has(id))lost.push('kit '+id+': no row in docs/city-credits.md')
// the traffic: every kind of car and the train has its full models, a row with author and licence, and a line in the credits page; nothing lies in zone/cars that no row names
let trafficRows=0
{const head=f=>{const b=fs.readFileSync(path.join(DIST,'zone',f));return JSON.parse(b.subarray(8,8+b.readUInt32LE(4)))},CARS=path.join(DIST,'zone/cars'),there=fs.readdirSync(CARS),rows=MD.slice(MD.findIndex(l=>l.startsWith('## Cars and trains')),MD.findIndex(l=>l.startsWith('## Pictures'))).map(l=>l.split('|').map(c=>c.trim())).filter(c=>c.length>7&&c[2].startsWith('`')),known=new Set()
 for(const c of rows){const [,what,files,model,author,licence,link]=c,uid=/[0-9a-f]{32}/.exec(link)?.[0],ids=[...files.matchAll(/`cars\/([a-z0-9]+)\*`/g)].map(m=>m[1]);trafficRows++;ids.forEach(i=>known.add(i))
  if(licence!=='CC BY 4.0'||!author)lost.push('traffic '+what+': author or licence missing')
  if(/credits\.html/.test(author)){for(const m of what.matchAll(/(?:Porsche|BMW|Audi|Ford|Mercedes|Lexus|Nissan|Toyota)[^,]*/g))if(!PAGE.includes(m[0].split(' ').slice(1,3).join(' ')))lost.push('traffic '+m[0]+': not in the credits page')}
  else if(!uid||!PAGE.includes(uid)||!PAGE.includes(author.replaceAll('&','&amp;')))lost.push('traffic '+what+': '+model+' not in the credits page')}
 const kinds=[...new Set(Object.keys(head('fleet.bin').things).map(n=>n.replace(/_.*/,'')))];if(kinds.length<10)lost.push('traffic: only '+kinds.length+' kinds of cars')
 for(const id of [...kinds,'train'])if(!known.has(id))lost.push('traffic '+id+': no row in docs/city-credits.md')
 for(const id of [...kinds,'train_h','train_m'])for(const t of['.car','_s.car'])if(!there.includes(id+t))lost.push('traffic '+id+t+': missing')
 for(const n of there)if(![...known].some(id=>n===id||n.startsWith(id+'.')||n.startsWith(id+'_')))lost.push('zone/cars/'+n+': nobody names it')}
if(lost.length)fails.push(...lost);console.log('city models',models.length,'and',kitRows,'rows of the kit,',trafficRows,'of the traffic, faults',lost.length)
// ================= 7. the kit on the ground: heights in cm, the same places the game reads
{const FLOOR=/^(vend_|bike|scooter|booth|post|ubox_|bench|bin|bollard|shelter|board|tables|crate|box|bag|pot_|tub|bed|meter|kiosk|stall|clock|lpost|pboard|sign_|[vsp]\d)/,R0={shelter:.9,kiosk:1.4,tables:.6,bed:.8,bench:.5},cut=[];let n=0,far=0
 for(const id in KIT)for(const q of KIT[id]){const x=q[0]/100,z=q[1]/100,y=q[2]/100;if(![x,z,y].every(Number.isFinite)||Math.abs(x)>764||Math.abs(z)>543){far++;continue}
  if(!FLOOR.test(id)||!inPlay(x,z)||Math.abs(y-H(x,z))>1||/^sign_/.test(id)&&nearClosure(x,z,9))continue;n++;const d=off(x,z)-(R0[id]??.2);if(d<-.12)cut.push([id,x,z,d])}
 for(const [id,x,z,d]of cut)bad('kit over the lane',`${id} ${(-d).toFixed(2)} m`,x,z);if(cut.length)fails.push(`${cut.length} things of the kit reach over the asphalt`);if(far)fails.push(`${far} things of the kit lie outside the town`)
 console.log('city kit',JSON.stringify({parts:Object.keys(KIT).length,things:Object.values(KIT).reduce((s,l)=>s+l.length,0),onPavement:n,overTheLane:cut.length}))}
const {ground}=await import('./city-ground.mjs'),laid=await ground(DIST,Z);fails.push(...laid.fails);console.log('city ground',JSON.stringify(laid.out))
{const {faces}=await import('./city-faces.mjs'),{triangles,spots}=await faces(DIST,Z);for(const s of spots)bad('two faces in one plane',`${s.kinds} ${s.area.toFixed(1)} m2, ${s.at[1].toFixed(0)} m up`,s.at[0],s.at[2])
 if(spots.length)fails.push(`${spots.length} places where walls or signs lie on each other and flicker`);console.log('city faces',JSON.stringify({triangles,twoInOnePlane:spots.length}))}

{
 // Each visible, ground-level street frontage needs a stable portal and clear approach.
 const {entrances}=await import('../dist/zone/entrances.js')
 const required=new Set(),ids=new Set()
 Z.buildings.forEach((b,i)=>{
  if(!b.far&&!b.gone&&b.st!=='roof'&&b.mn<50&&!(b.st==='kiosk'&&Math.hypot(b.x,b.z)<70)&&b.rings[0].e.some(([k])=>k===0))required.add(i)
 })
 const obstacles=[...Object.values(Z.props).flat(),...Z.trees,...Z.vend,...Z.poles,...Z.blocks,...Z.signs,...Z.pill]
 const doors=entrances(Z)
 for(const e of doors){
  const [x,y,z]=e.position,[nx,nz]=e.facing
  if(!required.delete(e.index)||ids.has(e.id)||!Number.isFinite(y)||Z.buildings[e.index].rings[0].e[e.edge][0]!==0)fails.push('Invalid entrance '+e.id)
  ids.add(e.id)
  const local=obstacles.filter(([u,v])=>Math.abs(x-u)<4&&Math.abs(z-v)<4)
  let road=10,prop=10
  for(let i=-10;i<=10;i++)for(let j=0;j<=10;j++){
   const a=x+i*nz*e.width/20+j*nx*(e.depth-.04)/10,b=z-i*nx*e.width/20+j*nz*(e.depth-.04)/10
   road=Math.min(road,inside(a,b)?-1:edge(a,b,1))
   for(const [u,v] of local)prop=Math.min(prop,Math.hypot(a-u,b-v))
  }
  if(!(road>0&&prop>.235))fails.push(e.id+' blocked: '+[road,prop])
 }
 if(required.size)fails.push('Missing entrance '+[...required])
 console.log('Street entrances',doors.length,'unique IDs',ids.size)
}
const report={ok:!fails.length,fails,onRoad:{buildingsOnAsphalt:nb,m2:+area.toFixed(1),overhangs:over,overhangsTooLow:low,overhangsWithoutColumns:noCol,shopFrontsInLane:shop,props:propCount},connectivity:conn,heights,examples:Object.fromEntries(Object.entries(notes).map(([k,v])=>[k,v.slice(0,6)]))}
if(jsonOut)fs.writeFileSync(jsonOut,JSON.stringify({...report,all:notes},null,1))
console.log('city on-road',JSON.stringify(report.onRoad));console.log('city connectivity',JSON.stringify(conn));console.log('city heights',JSON.stringify(heights),JSON.stringify(heightsAt))
if(fails.length){console.log('CITY CHECK FAILED\n - '+fails.join('\n - '));for(const [k,v] of Object.entries(notes))console.log(`   ${k}: ${v.slice(0,+process.env.SHOW||4).join('; ')}`);process.exit(1)}
console.log('city check passed')
