// The way to a pin on the map, along the roads only (owner's order, 2026-12-22). Plain numbers, no page and no three.js: `scripts/route-check.mjs` runs it in node.
// One-way streets count: a metre against the arrow costs as much as 40 others, so it happens only for the last steps or where they leave no way at all.
const hyp=Math.hypot,AGAINST=40,wrap=a=>Math.atan2(Math.sin(a),Math.cos(a)),head=(a,b)=>Math.atan2(b[0]-a[0],a[1]-b[1])
const nets=new WeakMap,guides=new WeakMap
// The point s metres along a line whose points lie at the distances S.
function along(p,S,s){let k=1;while(k<p.length-1&&S[k]<s)k++;const f=Math.max(0,Math.min(1,(s-S[k-1])/(S[k]-S[k-1]||1)));return [p[k-1][0]+(p[k][0]-p[k-1][0])*f,p[k-1][1]+(p[k][1]-p[k-1][1])*f]}
const lengths=p=>{const S=[0];for(let k=1;k<p.length;k++)S.push(S[k-1]+hyp(p[k][0]-p[k-1][0],p[k][1]-p[k-1][1]));return S}
export function roads(Z){
 let net=nets.get(Z);if(net)return net
 const {n,e}=Z.graph,out=n.map(()=>[])
 const E=e.map(([a,b,ow,w,p],i)=>{
  const s=lengths(p),len=s[s.length-1],r=Math.min(8,len);out[a].push([i,1]);out[b].push([i,-1])
  return {a,b,ow:!!ow,w,p,s,len,slow:w<3.6?1.5:w<5?1.2:1,a0:head(p[0],along(p,s,r)),a1:head(along(p,s,len-r),p[p.length-1])}})
 nets.set(Z,net={E,out});return net
}
function onto(q,x,z){
 const o={d:1e9,s:0,x:0,z:0}
 for(let k=1;k<q.p.length;k++){
  const [ax,az]=q.p[k-1],ux=q.p[k][0]-ax,uz=q.p[k][1]-az,l=ux*ux+uz*uz||1e-6,t=Math.max(0,Math.min(1,((x-ax)*ux+(z-az)*uz)/l)),px=ax+ux*t,pz=az+uz*t,d=hyp(x-px,z-pz)
  if(d<o.d){o.d=d;o.s=q.s[k-1]+Math.sqrt(l)*t;o.x=px;o.z=pz;o.a=Math.atan2(ux,-uz)}
 }
 return o
}
// The nearest road to a place, and every other one at most `more` metres further away.
export function near(Z,x,z,more=0){
 const all=roads(Z).E.map((q,i)=>Object.assign(onto(q,x,z),{i})).sort((a,b)=>a.d-b.d);return all.filter(q=>q.d<=all[0].d+more)
}
// from: {x, z, a?} (a = heading, 0 north, clockwise), to: {x, z}. Gives the line {p, S, len, turns, off}: off = metres from its end to the place itself.
export function plan(Z,from,to){
 const {E,out}=roads(Z),N=E.length*2,cost=new Float64Array(N).fill(1e18),prev=new Int32Array(N).fill(-1),first=new Float64Array(N),heap=[]
 const enter=(i,d)=>d>0?E[i].a0:wrap(E[i].a1+Math.PI),leave=(i,d)=>d>0?E[i].a1:wrap(E[i].a0+Math.PI)
 const rate=(i,d)=>E[i].slow*(d<0&&E[i].ow?AGAINST:1),id=(i,d)=>i*2+(d<0?1:0)
 const push=(c,v)=>{let k=heap.push([c,v])-1;while(k){const u=k-1>>1;if(heap[u][0]<=heap[k][0])break;[heap[u],heap[k]]=[heap[k],heap[u]];k=u}}
 const pop=()=>{const o=heap[0],l=heap.pop();if(heap.length){heap[0]=l;let k=0;for(;;){let m=k;for(const c of[2*k+1,2*k+2])if(c<heap.length&&heap[c][0]<heap[m][0])m=c;if(m===k)break;[heap[m],heap[k]]=[heap[k],heap[m]];k=m}}return o}
 const goals=near(Z,to.x,to.z,14),g0=goals[0].d,goalAt=new Map(goals.map(g=>[g.i,g])),extra=g=>4*(g.d-g0)
 let best={c:1e18}
 for(const q of near(Z,from.x,from.z,7))for(const d of[1,-1]){
  const e=E[q.i],off=3*q.d+(from.a===undefined?0:9*(1-Math.cos(wrap(from.a-(d>0?q.a:q.a+Math.PI))))),v=id(q.i,d),g=goalAt.get(q.i)
  if(g&&(g.s-q.s)*d>=0){const c=off+Math.abs(g.s-q.s)*rate(q.i,d)+extra(g);if(c<best.c)best={c,v:-1,g,d,s:q.s}}
  const c=off+(d>0?e.len-q.s:q.s)*rate(q.i,d);if(c<cost[v]){cost[v]=c;prev[v]=-1;first[v]=q.s;push(c,v)}
 }
 while(heap.length){
  const [c,v]=pop();if(c>=best.c)break;if(c>cost[v])continue
  const i=v>>1,d=v&1?-1:1,a=leave(i,d)
  for(const [j,f] of out[d>0?E[i].b:E[i].a]){
   const t=Math.abs(wrap(enter(j,f)-a)),k=c+(j===i?120:t>2.4?90:t>.6?10:0),g=goalAt.get(j)
   if(g){const m=k+(f>0?g.s:E[j].len-g.s)*rate(j,f)+extra(g);if(m<best.c)best={c:m,v,g,d:f}}
   const m=k+E[j].len*rate(j,f),w=id(j,f);if(m<cost[w]){cost[w]=m;prev[w]=v;push(m,w)}
  }
 }
 if(best.c>1e17)return null
 // Back from the goal to the start, then the pieces in order. knots: the junctions on the way, as places in the line.
 const chain=[];for(let v=best.v;v>=0;v=prev[v])chain.unshift(v)
 const p=[],knots=[],add=q=>{const l=p[p.length-1];if(!l||hyp(l[0]-q[0],l[1]-q[1])>.05)p.push([q[0],q[1]])}
 const piece=(i,s0,s1)=>{const q=E[i],up=s1>=s0,r=[along(q.p,q.s,s0)];for(let k=0;k<q.p.length;k++){const j=up?k:q.p.length-1-k;if(up?q.s[j]>s0&&q.s[j]<s1:q.s[j]<s0&&q.s[j]>s1)r.push(q.p[j])}r.push(along(q.p,q.s,s1));r.forEach(add)}
 chain.forEach((v,k)=>{const i=v>>1,up=!(v&1);piece(i,k?(up?0:E[i].len):first[v],up?E[i].len:0);knots.push([p.length-1,up?E[i].b:E[i].a])})
 piece(best.g.i,best.v<0?best.s:best.d>0?0:E[best.g.i].len,best.g.s)
 if(p.length<2)p.push([p[0][0]+.01,p[0][1]])
 const S=lengths(p),len=S[S.length-1],raw=[]
 for(const [k,node] of knots){
  if(k>=p.length-1&&len-S[k]<1||new Set(out[node].map(o=>o[0])).size<3)continue
  const s=S[k],t=wrap(head(p[k],along(p,S,Math.min(len,s+9)))-head(along(p,S,Math.max(0,s-9)),p[k]))
  if(Math.abs(t)<.5)continue
  const l=raw[raw.length-1];if(l&&s-l.end<17){l.t+=t;l.end=s}else raw.push({s,end:s,t})
 }
 return {p,S,len,off:hyp(best.g.x-to.x,best.g.z-to.z),turns:raw.filter(q=>Math.abs(q.t)>.5).map(q=>({s:q.s,way:Math.abs(q.t)>2.5?'back':q.t>0?'right':'left'}))}
}
// One guide for the whole city: the pin, the line to it, and where on the line the car is.
export function guide(Z){
 let G=guides.get(Z);if(G)return G
 let pin=null,way=null,s=0,lost=0,rest=0,wrong=0,arrived=0,last=0
 const fresh=()=>{s=lost=wrong=0;rest=2}
 guides.set(Z,G={
  get pin(){return pin},get way(){return way},get s(){return s},
  set(x,z,car,name=''){const [a,b,c,d]=Z.box;pin={x:Math.max(a,Math.min(c,x)),z:Math.max(b,Math.min(d,z)),name};arrived=0;return G.plan(car)},
  clear(){pin=way=null;arrived=0},
  plan(car){way=pin?plan(Z,car,pin):null;fresh();return way},
  // Once a frame while driving. Gives null, 'there' for a few seconds after the arrival, or what to tell the driver: {way, to, left}.
  follow(car,now=performance.now()){
   const dt=Math.min(.1,Math.max(0,(now-last)/1000));last=now
   if(arrived>0){arrived-=dt;if(!pin)return 'there'}
   if(!way)return null
   rest-=dt
   let d=1e9,at=s,dir=0
   for(let k=1;k<way.p.length;k++){
    if(way.S[k]<s-15)continue;if(way.S[k-1]>s+90)break
    const [ax,az]=way.p[k-1],ux=way.p[k][0]-ax,uz=way.p[k][1]-az,l=ux*ux+uz*uz||1e-6,t=Math.max(0,Math.min(1,((car.x-ax)*ux+(car.z-az)*uz)/l)),q=hyp(car.x-ax-ux*t,car.z-az-uz*t)
    if(q<d-.01){d=q;at=way.S[k-1]+Math.sqrt(l)*t;dir=Math.atan2(ux,-uz)}
   }
   s=at
   if(way.len-s<9&&d<16||hyp(car.x-pin.x,car.z-pin.z)<9){pin=way=null;arrived=3.5;return 'there'}
   lost=d>18?lost+dt:0;wrong=d<18&&Math.abs(car.v||0)>3&&Math.cos((car.a||0)-dir)<-.4?wrong+dt:0
   if(rest<0&&(lost>.8||wrong>2.5)||d>70&&rest<1.5)G.plan(car)
   if(!way)return null
   const t=way.turns.find(q=>q.s>s-2);return {way:t?t.way:'end',to:Math.max(0,(t?t.s:way.len)-s),left:way.len-s}
  }})
 return G
}
export const metres=m=>m>=995?(m/1000).toFixed(1)+' km':(m<100?Math.round(m/5)*5:Math.round(m/10)*10)+' m'
