// How a car of the town gets somewhere by hand: from any place and any bearing back into a lane, or past what stands in it, forwards and in reverse, as tight as its wheels turn.
// Plain numbers, no page: traffic.js asks for a way and drives it, scripts/traffic-check.mjs runs both in node.
// 0 = north, clockwise; ahead = (sin a, -cos a).  A pose is the middle of the rear axle and the bearing: that point runs on the circle when the car turns.
const {hypot,sin,cos,atan2,min,max,abs,floor,round,PI}=Math
const wrap=a=>atan2(sin(a),cos(a)),STEP=.9,CELL=.5,HEADS=32
export const TIGHT=4.3          // metres: the circle of the rear axle at full lock
// The body as four round spots along its middle: how far each lies before the rear axle.
export const spots=c=>{const lo=c.base-c.tail+c.hw*.8,hi=c.base+c.nose-c.hw*.8;return [lo,lo+(hi-lo)/3,lo+(hi-lo)*2/3,hi]}
// from {x, z, a}; c {base, nose, tail, hw}; goals [{x, z, a, g, s, w}]: places of the front axle where it may join, w: what choosing it costs more; free(x, z, first): what a spot of the body costs there (0 road, more beside it, 1e9 taken).
// A generator: it works on for `slice` steps, then lets the page go on.  Its value: {path: [[x, z, a, gear, bend]...], goal}, or null.
export function* seek(from,c,goals,free,{most=4200,slice=140,reverse=true}={}){
 if(!goals.length)return null
 const off=spots(c),grid=new Map,key=(x,z)=>(floor(x)+4000)*10000+floor(z)+4000
 for(const g of goals)for(let i=-1;i<2;i++)for(let j=-1;j<2;j++){const k=key(g.x+i,g.z+j),l=grid.get(k);l?l.push(g):grid.set(k,[g])}
 const few=goals.filter((_,i)=>i%3===0||i===goals.length-1)
 const guess=(x,z,a)=>{const fx=x+sin(a)*c.base,fz=z-cos(a)*c.base;let b=1e9;for(const g of few){const d=hypot(g.x-fx,g.z-fz),t=abs(wrap(g.a-a))*TIGHT*.8,v=max(d,t)+min(d,t)*.25+g.w;if(v<b)b=v}return b*1.8}
 const cost=(x,z,a)=>{let v=0;const s=sin(a),n=-cos(a);for(const o of off){const f=free(x+s*o,z+n*o);if(f>=1e9)return 1e9;v=max(v,f)}return v}
 // where it stands now it may touch something: the first steps only have to lead away from it
 const best=new Map,id=(x,z,a,r)=>((floor(x/CELL)+9000)*18000+floor(z/CELL)+9000)*(HEADS*2)+(((round(a/(2*PI)*HEADS)%HEADS)+HEADS)%HEADS)*2+(r<0?1:0)
 const heap=[],push=n=>{let k=heap.push(n)-1;while(k){const u=k-1>>1;if(heap[u].f<=heap[k].f)break;const t=heap[u];heap[u]=heap[k];heap[k]=t;k=u}}
 const pop=()=>{const o=heap[0],l=heap.pop();if(heap.length){heap[0]=l;let k=0;for(;;){let m=k;for(const q of[2*k+1,2*k+2])if(q<heap.length&&heap[q].f<heap[m].f)m=q;if(m===k)break;const t=heap[m];heap[m]=heap[k];heap[k]=t;k=m}}return o}
 push({x:from.x,z:from.z,a:from.a,r:0,k:0,c:0,f:guess(from.x,from.z,from.a),up:null,n:0});let done=0
 while(heap.length&&done<most){
  const n=pop(),q=id(n.x,n.z,n.a,n.r);if(best.has(q)&&best.get(q)<n.c-1e-6)continue
  if(n.r>=0&&(n.up||done)){const fx=n.x+sin(n.a)*c.base,fz=n.z-cos(n.a)*c.base;let hit=null
   for(const g of grid.get(key(fx,fz))||[]){const dx=fx-g.x,dz=fz-g.z,lat=dx*cos(g.a)+dz*sin(g.a),al=dx*sin(g.a)-dz*cos(g.a);if(abs(al)<.55&&abs(lat)<.45&&abs(wrap(n.a-g.a))<.3&&(!hit||abs(al)<abs(hit.al)))hit={al,g}}
   if(hit){const l=[];for(let m=n;m.up;m=m.up)l.push(m);l.reverse();const path=[[from.x,from.z,from.a,l[0]?.r||1,l[0]?.k||0]]
    for(const m of l){const u=m.up;for(let i=1;i<=3;i++){const p=roll(u.x,u.z,u.a,m.r*STEP*i/3,m.k);path.push([p[0],p[1],p[2],m.r,m.k])}}
    return {path,goal:hit.g,steps:done}}}
  if(++done%slice===0)yield
  for(const r of reverse?[1,-1]:[1])for(const t of[0,1,-1,.5,-.5]){
   const k=t/TIGHT,h=roll(n.x,n.z,n.a,r*STEP*.5,k),p=roll(n.x,n.z,n.a,r*STEP,k),a=cost(...p),b=a<1e9?cost(...h):1e9;let w=max(a,b)
   if(w>=1e9){if(n.n>3)continue;const was=near(free,off,n.x,n.z,n.a),is=near(free,off,...p);if(is>was-.004)continue;w=1.5}      // near(): how deep it stands in something
   const v=n.c+STEP*(r>0?1:1.8)+(n.r&&r!==n.r?2.6:0)+abs(t-n.k*TIGHT)*.12+abs(t)*.08+w*STEP,i=id(p[0],p[1],p[2],r);if(best.has(i)&&best.get(i)<=v+1e-6)continue
   best.set(i,v);push({x:p[0],z:p[1],a:p[2],r,k,c:v,f:v+guess(...p),up:n,n:n.n+1})}}
 return null}
const near=(free,off,x,z,a)=>{let v=0;const s=sin(a),n=-cos(a);for(const o of off)v+=max(0,free.deep(x+s*o,z+n*o));return v}
// d metres along a circle of the bend k (0: straight)
export const roll=(x,z,a,d,k)=>{if(abs(k)<1e-4)return [x+sin(a)*d,z-cos(a)*d,a];const b=a+d*k;return [x+(cos(a)-cos(b))/k,z+(sin(a)-sin(b))/k,b]}
