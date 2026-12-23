// The cars of the town: they keep left in their lanes, stop at the lines, wait for the lights and for each other, and choose their way as they go.
// No pictures and no page here: fleet.js draws them, scripts/traffic-check.mjs drives them for half an hour.  Lanes and signals: lanes.json (sources/city/tools/py/lane*.py).
// Whatever throws one out of its lane, it finds back by hand (weave.js); whoever stands in the way is passed on the other side; at the edge of the map they drive on, out of sight, and others come in.
// 0 = north, clockwise; ahead = (sin a, -cos a).  A car's place is the middle of its front axle on its line; the rear axle is pulled along behind it.
import {seek,spots,TIGHT} from './weave.js'
const {hypot,sin,cos,atan2,min,max,abs,floor,sqrt,PI}=Math
export const ROUND=44
const wrap=a=>atan2(sin(a),cos(a)),SIDE=2.1,EASY=1.9          // m/s2: across in a bend, braking before one
// ---- lanes.json as lines: where each point is, how fast a car may be there
export function network(J){
 const seg=[]
 const line=(p,before=[],after=[])=>{const q=[];let a=0,b=0;for(let i=0;i<p.length;i+=2){a+=p[i];b+=p[i+1];q.push([a,b])}
  const out=(o,l)=>{let [a,b]=o;const r=[];for(let i=0;i<l.length;i+=2)r.push([a+=l[i],b+=l[i+1]]);return r},head=out(q[0],before).reverse(),tail=out(q[q.length-1],after),all=[...head,...q,...tail],n=all.length,x=new Float32Array(n),z=new Float32Array(n),s=new Float32Array(n)
  for(let i=0;i<n;i++){x[i]=all[i][0]/100;z[i]=all[i][1]/100;if(i)s[i]=s[i-1]+hypot(x[i]-x[i-1],z[i]-z[i-1])}return {x,z,s,len:s[n-1],s0:s[head.length],s1:s[n-1-tail.length],on:[],meets:[]}}
 // s0, s1: where a lane comes in over the edge of the map and where it goes out; the rest of it lies beyond (lanes.json: b, e; tools: laneout.mjs)
 for(const l of J.lanes){const g=line(l.p,l.b,l.e);seg.push(Object.assign(g,{i:seg.length,lane:true,top:l.v/3.6,rank:l.k,left:l.l,right:l.r,sig:l.s,must:!!l.m,gates:(l.g||[]).map(([s,q])=>[s/100+g.s0,q]),enter:!!l.in,leave:!!l.out,outs:[],ins:[]}))}
 const first=seg.length
 for(const k of J.links){const g=Object.assign(line(k.p),{i:seg.length,lane:false,a:seg[k.a],b:seg[k.b],turn:k.t,junction:k.j,top:min(seg[k.a].top,seg[k.b].top)});seg.push(g);g.a.outs.push(g);g.b.ins.push(g)}
 for(let i=0;i<J.meet.length;i+=7){const a=seg[first+J.meet[i]],b=seg[first+J.meet[i+1]],[a0,a1,b0,b1]=[2,3,4,5].map(k=>J.meet[i+k]/10),f=J.meet[i+6],kind=a.a===b.a?1:a.b===b.b?2:0   // 1 they part, 2 they join, 0 they cross
  a.meets.push({o:b,a0,a1,b0,b1,kind,give:f===1?1:f===2?-1:0});b.meets.push({o:a,a0:b0,a1:b1,b0:a0,b1:a1,kind,give:f===2?1:f===1?-1:0})}
 // two lanes that turn side by side: room for two cars, but not for a long one beside another
 for(const g of seg.slice(first)){const r=seg[g.a.right];if(!r||g.turn==='s')continue;for(const k of r.outs)if(k.turn===g.turn){const m={a0:0,a1:g.len+3,b0:0,b1:k.len+3,kind:0,give:0,long:true};g.meets.push({o:k,...m});k.meets.push({o:g,...m,a1:k.len+3,b1:g.len+3})}}
 // where a way crosses the beginning of a lane that is not its own: the lane knows the way, and the ways into that lane know how far the crossing reaches
 for(let i=0,l=J.over||[];i<l.length;i+=6){const k=seg[first+l[i]],g=seg[l[i+1]],[k0,k1,s0,s1]=[2,3,4,5].map(j=>l[i+j]/10+(j>3?g.s0:0));g.meets.push({o:k,a0:s0,a1:s1,b0:k0,b1:k1,kind:0,give:-1})
  for(const B of g.ins){for(const m of k.meets)if(m.o===B){m.a0=min(m.a0,k0);m.a1=max(m.a1,k1);m.b1=max(m.b1,B.len+s1)}for(const m of B.meets)if(m.o===k){m.a1=max(m.a1,B.len+s1);m.b0=min(m.b0,k0);m.b1=max(m.b1,k1)}}}
 // every 2 m: the speed the bend allows, and already the braking for what comes behind it
 for(const g of seg){const n=max(2,Math.ceil(g.len/2)+1),v=g.v=new Float32Array(n),bend=g.bend=new Uint8Array(n);g.r=1e3
  for(let i=0;i<n;i++){const s=min(g.len,i*2),h0=way(g,s-1.7),h1=way(g,s+1.7),turn=wrap(h1-h0)/(min(g.len,s+1.7)-max(0,s-1.7)||1),k=abs(turn);bend[i]=k>.016?1:0;if(k>.002)g.r=min(g.r,1/k);v[i]=min(g.top,sqrt(SIDE/max(k,1e-3)))}
  for(let i=n-2;i>=0;i--)v[i]=min(v[i],sqrt(v[i+1]**2+2*EASY*2))
  g.x0=min(...g.x);g.x1=max(...g.x);g.z0=min(...g.z);g.z1=max(...g.z)}
 // who waits at the end of a lane leaves room for those who turn across in front of it, their rear wheels cut the corner: so many metres before the line it stops
 for(const l of seg.slice(0,first)){l.back=0;if(!l.outs.length)continue;const h=way(l,l.len),sn=sin(h),cs=cos(h),ex=l.x[l.x.length-1],ez=l.z[l.z.length-1]
  for(const k of seg.slice(first)){if(k.a===l||k.junction!==l.outs[0].junction)continue;const R=k.turn==='s'?1.2:1.6;for(let s=0;s<=k.len;s+=.4){const p=point(k,s),dx=p[0]-ex,dz=p[1]-ez,b=dz*cs-dx*sn,w=max(0,abs(dx*cs+dz*sn)-.95);if(b<2&&w<R)l.back=max(l.back,b+sqrt(R*R-w*w)-.5)}}
  l.back=min(l.back,3)}
 const beyond=new Set,cell=(x,z)=>(floor(x)+2000)*4096+floor(z)+2000
 for(const l of seg.slice(0,first))for(const [a,b]of[[0,l.enter?l.s0+8:-1],[l.leave?l.s1-8:1,l.leave?l.len:0]])for(let s=max(0,a);s<=b;s+=.5){point(l,s);for(let i=-2;i<3;i++)for(let j=-2;j<3;j++)beyond.add(cell(O[0]+i,O[1]+j))}
 return {seg,lanes:seg.slice(0,first),links:seg.slice(first),sig:J.sig,beyond:(x,z)=>beyond.has(cell(x,z))}
}
const O=[0,0]
function slot(g,s){let i=g.hint|0;const S=g.s,n=S.length;if(i>n-2)i=0;while(i>0&&S[i]>s)i--;while(i<n-2&&S[i+1]<s)i++;return g.hint=i}
export function point(g,s,o=O){const i=slot(g,s),d=g.s[i+1]-g.s[i]||1,f=(s-g.s[i])/d;o[0]=g.x[i]+(g.x[i+1]-g.x[i])*f;o[1]=g.z[i]+(g.z[i+1]-g.z[i])*f;return o}
export function way(g,s){const i=slot(g,max(0,min(g.len,s)));return atan2(g.x[i+1]-g.x[i],g.z[i]-g.z[i+1])}
// ---- signals: 0 green, 1 yellow, 2 red
export function light(N,q,t){const [a,n]=N.sig[q],u=((t-a)%ROUND+ROUND)%ROUND;return u<n?0:u<n+3?1:2}
const RARE=.006      // of all cars that come: a sports car
const SURE=6         // a car that has stood this long at a place where nothing moves goes on carefully
// types: {len, wide, base (between the axles), nose (front axle to bumper), radius (wheel), turn (a big one: the tightest bend it takes, main streets only), share, rare (hardly ever, and never two of these at a time)}
// hidden(x, z): nobody sees that place; gap(x, z): metres to the nearest wall or post; soil(x, z): 0 road, else something beside it
export function traffic(N,types,{count=24,seed=1,hidden=()=>false,gap=()=>9,soil=()=>0,reach=[110,330],bite=140}={}){
 const room_=(x,z)=>{const g=gap(x,z);return g<1.6&&N.beyond(x,z)?1.6:g},road=(x,z)=>soil(x,z)===0||N.beyond(x,z),clear=(x,z,r)=>room_(x,z)>r&&road(x,z)
 let sd=seed*7919%2147483647||1;const dice=()=>(sd=sd*16807%2147483647)/2147483647
 const cars=[],lanes=N.lanes.filter(l=>l.s1-l.s0>6),gates=N.lanes.filter(l=>l.enter&&l.s0>18),weigh=l=>(l.s1-l.s0)*(l.rank>=4?1.9:l.rank>=2?1.6:.5),T={cars,time:0,moved:0,hits:0,nudged:0,stuck:0,lost:0,back:0,passed:0,came:0,went:0,idle:0,far:reach[1],count,limit:count},daily=types.filter(t=>!t.rare),rare=types.filter(t=>t.rare),left=daily.map(t=>t.share??1)
 // dealt like cards: a kind that is on the road is five times less likely to be the next one, so few cars are still many kinds.  Who leaves gives the card back and comes again as another
 const kind=()=>{if(rare.length&&dice()<RARE&&!cars.some(c=>c.t.rare))return rare[floor(dice()*rare.length)];let r=dice()*left.reduce((s,v)=>s+v,0),i=0;while(i<left.length-1&&(r-=left[i])>0)i++;left[i]*=.2;return daily[i]}
 const as=(c,t)=>Object.assign(c,{t,len:t.len,hw:t.wide/2,nose:t.nose,tail:t.len-t.nose,base:t.base,paint:dice()})
 const make=i=>as({i,g:null,s:0,v:0,acc:0,lat:0,goal:0,link:null,go:false,goAt:0,wait:0,still:0,held:0,stood:false,mood:.86+dice()*.22,gapT:1.15+dice()*.7,x:0,z:0,rx:0,rz:0,a:0,steer:0,roll:0,lean:0,dip:0,brake:0,signal:0,hazard:false,loose:null,body:null,round:null,off:true,born:0,near:1e9,passing:0,shift:0,hand:null,job:null,idea:null,home:null,gear:1,fade:1,shock:0,tryAt:0,fails:0,jam:0,merge:0,blockAt:99},kind())
 // ---- which way next
 const choose=c=>{const l=c.g;c.link=null;c.go=false;c.stood=false;if(!l.lane||!l.outs.length)return
  let sum=0,pick=null;for(const k of l.outs){const b=k.b;let w=k.turn==='s'?1:k.turn==='l'?.5:.42;if(b.rank>=2)w*=1.5;if(c.t.turn&&(b.rank<2||k.r<c.t.turn))w*=.0004;if(b.leave&&b.len-b.s1<34&&player&&hypot(b.x[b.x.length-1]-player.x,b.z[b.z.length-1]-player.z)<190&&!hidden(b.x[b.x.length-1],b.z[b.z.length-1]))w*=.004;if(b.on.length*7>b.len)w*=.2;sum+=w;if(dice()*sum<w)pick=k}
  c.link=pick}
 const enter=(c,g,s)=>{if(c.g){const l=c.g.on,i=l.indexOf(c);if(i>=0)l.splice(i,1)}c.g=g;c.s=s;if(g){g.on.push(c);if(g.lane)choose(c)}}
 let player=null
 // ---- a place for a car that nobody sees coming
 const spot=[0,0]
 const clean=()=>({acc:0,lat:0,goal:0,shift:0,passing:0,wait:0,still:0,held:0,steer:0,lean:0,dip:0,brake:0,signal:0,hazard:false,loose:null,hand:null,job:null,idea:null,home:null,gear:1,shock:0,tryAt:0,fails:0,jam:0,merge:0,askew:false,off:false,born:T.time})
 const arrive=c=>{const l=gates[floor(dice()*gates.length)];if(!l||!player||c.t.turn&&l.rank<2)return false;const s=c.tail+.4;point(l,s,spot);const d=hypot(spot[0]-player.x,spot[1]-player.z)
  if(d<46||d>reach[1]*.95||l.on.some(o=>o.s-o.tail<s+c.nose+9)||cars.some(o=>!o.off&&hypot(o.x-spot[0],o.z-spot[1])<11))return false
  const a=way(l,s);enter(c,l,s);Object.assign(c,clean(),{v:l.top*.7,x:spot[0],z:spot[1],rx:spot[0]-sin(a)*c.base,rz:spot[1]+cos(a)*c.base,a,fade:0});T.moved++;T.came++;return true}
 const place=(c,first)=>{const px=player?.x??0,pz=player?.z??0,[r0,r1]=reach,fast=player?hypot(player.vx,player.vz):0
  if(!first&&dice()<.35&&arrive(c))return true
  for(let k=0;k<26;k++){
   let r=0,l=null,sum=0;for(let j=0;j<6;j++){const q=lanes[floor(dice()*lanes.length)],dx=max(q.x0-px,0,px-q.x1),dz=max(q.z0-pz,0,pz-q.z1),w=hypot(dx,dz)>r1?0:weigh(q);sum+=w;if(dice()*sum<w)l=q}
   if(!l||c.t.turn&&l.rank<2)continue
   const low=max(l.s0,c.len),s=low+dice()*max(0,l.s1-low-7);if(s>l.s1-2)continue
   point(l,s,spot);const d=hypot(spot[0]-px,spot[1]-pz);if(d>r1||d<(first?26:r0))continue
   if(fast>12&&((spot[0]-px)*player.vx+(spot[1]-pz)*player.vz)/d/fast<-.2&&dice()<.75)continue            // who drives fast meets those ahead, not those behind
   if(!first&&!(hidden(spot[0],spot[1])||d>300))continue
   if(cars.some(o=>o!==c&&!o.off&&hypot(o.x-spot[0],o.z-spot[1])<13+max(0,o.v)))continue
   const a=way(l,s);enter(c,l,s);Object.assign(c,clean(),{v:min(l.v[floor(s/2)]||0,l.top)*.75,x:spot[0],z:spot[1],rx:spot[0]-sin(a)*c.base,rz:spot[1]+cos(a)*c.base,a,fade:1})
   if(c.link){const D=l.len-s-c.nose;if(D<c.v*c.v/3)c.v=sqrt(max(0,D-1)*2)}
   T.moved++;return true}
  return false}
 const leave=c=>{if(c.g){const l=c.g.on,i=l.indexOf(c);if(i>=0)l.splice(i,1)}c.g=null}
 const drop=c=>{leave(c);c.off=true;c.loose=c.hand=c.job=c.idea=null;c.near=1e9;const i=daily.indexOf(c.t);if(i>=0)left[i]*=5;as(c,kind())}
 // ---- how hard to press the pedal: free road, a car ahead, a line to stop at
 const press=(v,v0,gap,dv,s0,tm)=>{const want=s0+max(0,v*tm+v*dv/(2*sqrt(1.7*2.2))),r=want/max(.05,gap);return 1.7*(1-r*r)}
 const free=(v,v0)=>v<=v0?1.7*(1-(v/max(.1,v0))**4):-min(3.5,(v-v0)*1.6+.3)
 // seconds to cover d metres from speed v, gathering speed up to top
 const reachIn=(d,v,top)=>{if(d<=0)return 0;const a=1.5,t1=max(0,(top-v)/a),d1=v*t1+a*t1*t1/2;return d<=d1?(sqrt(v*v+2*a*d)-v)/a:t1+(d-d1)/max(.5,top)}
 const wayTo=(c,g)=>g===c.g?-c.s:c.g.len-c.s          // from the car's axle to the start of link g
 let best=0
 const least=a=>{if(a<best)best=a}
 // ---- what a car has to wait for on a way through a junction.  D: from its nose to the start of the way.  Answers how far it may drive on.
 const barred=(c,g,D)=>{let stop=1e9;const bold=c.wait>SURE
  for(const m of g.meets){const da0=D+m.a0,da1=D+m.a1+c.len;if(da1<=0)continue
   const B=m.o,inside=da0<0
   const look=(o,p)=>{        // p: where its axle is on B
    if(o===c||o.off||m.long&&!c.t.turn&&!o.t.turn)return
    const nose=p+o.nose,rear=p-o.tail;if(rear>m.b1)return
    if(m.kind===1){if(p>=0&&rear<m.b1){const gap=D+rear;if(gap>-c.len)least(press(c.v,0,max(.05,gap),c.v-o.v,1.6,c.gapT))}return}
    const taken=nose>m.b0
    if(m.kind===2&&taken){const mine=D+m.a1,his=m.b1-nose;if(inside&&(his>mine||his===mine&&o.i>c.i))return;least(press(c.v,0,max(.05,mine-his-o.len),c.v-o.v,1.8,c.gapT*.8));return}
    if(taken){if(!inside)stop=min(stop,da0-.7);return}
    if(inside)return
    // he has not reached the place yet: who goes first
    let mine=m.give===-1;if(m.give===0)mine=c.go&&(!o.go||c.goAt<o.goAt||c.goAt===o.goAt&&c.i<o.i)
    if(mine)return
    if(!o.go&&(o.g!==B)&&(o.stood||o.v<.4||B.a.must))return                      // he waits at his line himself
    if(bold&&o.v<.3)return
    const t0=reachIn(m.b0-nose,o.v,max(3,min(B.top,B.r<1e3?sqrt(SIDE*B.r):99))),t1=reachIn(da1,c.v,max(2.5,min(g.top,sqrt(SIDE*g.r))))
    if(t1+(c.g===g?.4:1)<t0)return
    if(reachIn(m.b1-nose+o.len,o.v,B.top)+.3<reachIn(da0,c.v,g.top))return        // he is gone before the car comes
    stop=min(stop,da0-.7)}
   for(const o of B.on)look(o,o.s)
   if(m.kind!==1){const l=B.a;for(const o of l.on)if(o.link===B&&l.len-o.s<46){if(l.sig>=0&&!o.go)continue;look(o,o.s-l.len)}}
   for(const o of B.b.on)if(o.s-o.tail<m.b1-B.len)look(o,o.s+B.len)}
  return stop}
 // is there room behind the junction?
 const room=(c,g)=>{const l=g.b;let r=l.len+(l.leave?20:4),v=9;for(const o of l.on){const q=o.s-o.tail;if(q<r){r=q;v=o.v}}for(const k of l.ins)for(const o of k.on)if(o!==c)r-=o.len+1.8;return r>c.len+1.2||v>4.5&&r>-2}
 // ---- what keeps to no lane: the player, a car that was hit, a car that goes round something
 const Q=[0,0],things=[],SWING=.6                         // metres aside for every metre ahead
 const thing=(c,b)=>{const m=c.nose-c.len/2,p=c.body||={car:c,x:0,z:0,a:0,vx:0,vz:0,w:c.hw,h:c.len/2};p.w=c.hw;p.h=c.len/2;p.a=c.a;p.x=c.x+sin(c.a)*m;p.z=c.z-cos(c.a)*m;p.vx=b?b.vx:sin(c.a)*c.v*c.gear;p.vz=b?b.vz:-cos(c.a)*c.v*c.gear;return p}
 const aside=(c,d)=>{const q=c.goal-c.lat;return c.lat+Math.sign(q)*min(abs(q),max(0,d)*SWING)}
 const along=(c,d,o)=>{let g=c.g,s=c.s+d;if(s>g.len&&g.lane){if(!c.link)return false;s-=g.len;g=c.link}if(s>g.len&&!g.lane){s-=g.len;g=g.b}if(s>g.len)return false;point(g,max(0,s),o);const w=aside(c,d);if(w){const a=way(g,s);o[0]+=cos(a)*w;o[1]+=sin(a)*w}return true}
 const near=(x,z,ax,az,bx,bz)=>{const dx=bx-ax,dz=bz-az,l=dx*dx+dz*dz,t=l?max(0,min(1,((x-ax)*dx+(z-az)*dz)/l)):0;return hypot(x-ax-dx*t,z-az-dz*t)}
 // how far a spot lies from the outline of something that stands there, its corners included; inside it less than nothing
 const outline=(p,r)=>({x:p.x,z:p.z,s:sin(p.a),c:cos(p.a),w:p.w,h:p.h,r}),off=(x,z,q)=>{const dx=x-q.x,dz=z-q.z,u=abs(dx*q.c+dz*q.s)-q.w,v=abs(dx*q.s-dz*q.c)-q.h;return u>0&&v>0?hypot(u,v):max(u,v)}
 // the player waits for the light like anyone: they wait behind him until it is green and a moment longer
 const lawful=c=>{const g=c.g,p=player;if(!p||!g.lane||g.sig<0||g.len-c.s>60||light(N,g.sig,T.time)===0)return false;const u=way(g,g.len),dx=p.x-g.x[g.x.length-1],dz=p.z-g.z[g.z.length-1],f=dx*sin(u)-dz*cos(u);return cos(p.a-u)>.7&&abs(dx*cos(u)+dz*sin(u))<1.5&&f<1.5&&f>-34}
 // slows the car for them; answers the one that stands in its way
 const everyone=()=>{const l=player?[player]:[];for(const o of cars)if(!o.off)l.push(thing(o,o.loose));return l}
 const mind=c=>{let stands=null;c.blockAt=99;const law=player&&T.idle>.8&&lawful(c)
  for(const p of c.passing||abs(c.lat)>.5?everyone():things){if(p.car&&(p.car===c||p.car.g===c.g&&!p.car.loose))continue;const d0=hypot(p.x-c.x,p.z-c.z);if(!p.car)c.near=d0;if(d0>(p.car?30:62)+c.v+p.h)continue
   const sn=sin(p.a),cs=cos(p.a),h=max(.3,p.h-p.w*.7),ax=p.x+sn*h,az=p.z-cs*h,bx=p.x-sn*h,bz=p.z+cs*h,sp=hypot(p.vx,p.vz),wide=p.w+c.hw+.22,L=min(48,8+c.v*3.2),fx=p.x+p.vx*1.1,fz=p.z+p.vz*1.1
   for(let d=c.nose;d<L;d+=1.1){if(!along(c,d,Q))break;const gap=d-c.nose-.4
    if(near(Q[0],Q[1],ax,az,bx,bz)<wide){along(c,d+1,O);const ux=O[0]-Q[0],uz=O[1]-Q[1],l=hypot(ux,uz)||1,v=max(0,(p.vx*ux+p.vz*uz)/l);least(press(c.v,0,max(.05,gap),c.v-v,v<.6&&!c.passing?p.car||law||T.idle<.8?3.4:5.8:1.8,1.1));if(gap<1.2&&v<c.v)least(-7);if(v<.6&&gap<c.blockAt){stands=p;c.blockAt=gap}break}
    if(sp>2.5&&d<6+c.v*2.2&&near(Q[0],Q[1],p.x,p.z,fx,fz)<wide){const u=way(c.g,c.s);if(sin(u)*p.vx/sp-cos(u)*p.vz/sp>.75&&(p.x-c.x)*sin(u)-(p.z-c.z)*cos(u)<4)continue;least(press(c.v,0,max(.05,gap-1),c.v,1.5,.8));break}}}
  return stands}
 // ---- lane beside: is there a gap?
 const beside=(c,i)=>{if(i<0)return null;const l=N.seg[i];let bestD=1e9,at=0;const seek=(a,b,step)=>{for(let q=max(0,a);q<=min(l.len,b);q+=step){point(l,q,O);const d=hypot(O[0]-c.x,O[1]-c.z);if(d<bestD){bestD=d;at=q}}};seek(0,l.len,3);seek(at-3,at+3,.5);seek(at-.5,at+.5,.05);if(bestD>4.6)return null
  point(l,at,O);const h=way(l,at);if(abs((c.x-O[0])*sin(h)-(c.z-O[1])*cos(h))>.15||cos(h-way(c.g,c.s))<.97)return null            // the lane beside begins or ends here, or leads elsewhere
  for(const o of l.on){const d=o.s-at;if(d>=0?d-o.tail-c.nose<3+c.v*.9:-d-c.tail-o.nose<3+max(0,o.v-c.v)*2.5+o.v*.35)return null}
  for(const k of l.ins)for(const o of k.on)if(k.len-o.s+at-c.tail-o.nose<4+o.v)return null
  if(player){const u=way(l,at),dx=player.x-O[0],dz=player.z-O[1],f=dx*sin(u)-dz*cos(u),b=dx*cos(u)+dz*sin(u);if(abs(b)<2.4&&f>-14-max(0,hypot(player.vx,player.vz)-c.v)*2&&f<9)return null}
  return [l,at,bestD]}
 const change=(c,side)=>{const q=beside(c,side>0?c.g.right:c.g.left);if(!q||q[0].len-q[1]<34)return false;const x=c.x,z=c.z;enter(c,q[0],q[1]);point(c.g,c.s,Q);const u=way(c.g,c.s);c.lat=(x-Q[0])*cos(u)+(z-Q[1])*sin(u);c.goal=0;c.shift=side;c.held=0;return true}
 // ---- does somebody come that way?  P: poses of the rear axle, step metres apart, driven at pace; from the i-th, n of them.  Everyone is taken where he will be by then.
 const W=[0,0],Y=[0,0]
 const clash=(c,P,i0,n,pace,step=.3)=>{const m=c.base/2,off=spots(c),R=hypot(c.len/2,c.hw)+2
  for(const o of player?[player,...cars]:cars){if(o===c||o.off)continue;const you=o===player,l=o.loose,free=you||!o.g,vx=you?o.vx:l?l.vx:sin(o.a)*o.v*o.gear,vz=you?o.vz:l?l.vz:-cos(o.a)*o.v*o.gear,sp=hypot(vx,vz);if(hypot(o.x-c.x,o.z-c.z)>n*step+R+sp*4+3||!free&&o.go&&o.v<.1)continue
   let w=(you?o.w:o.hw)+c.hw+(sp<.3?c.fails>1||c.hand?.tries>=2?-.02:.03:.28)
   // it stands against that one already: away from there is no clash
   if(free&&sp<.3&&P[i0]){const fo=you?o.h-o.w*.7:o.nose*.4,ba=you?fo:o.base+.2,sn=sin(o.a),cs=-cos(o.a),q=P[i0];for(const f of off)w=min(w,near(q[0]+sin(q[2])*f,q[1]-cos(q[2])*f,o.x+sn*fo,o.z+cs*fo,o.x-sn*ba,o.z-cs*ba)-.03)}
   for(let i=i0;i<min(P.length,i0+n);i+=2){const q=P[i],t=(i-i0)*step/pace,s=sin(q[2]),k=-cos(q[2]);let ax,az,bx,bz
    if(free){const sn=sin(o.a),cs=-cos(o.a),g=min(t,you?2:1.2),fo=you?o.h-o.w*.7:o.nose*.4,ba=you?o.h-o.w*.7:o.base+.2;ax=o.x+vx*g+sn*fo;az=o.z+vz*g+cs*fo;bx=o.x+vx*g-sn*ba;bz=o.z+vz*g-cs*ba}
    else{const g=min(o.v*t,o.g.lane&&o.link&&!o.go&&o.g.sig>=0&&light(N,o.g.sig,T.time)===2?max(0,o.g.len-o.s-o.nose):1e9);if(!along(o,g+o.nose*.4,W)){ax=o.x;az=o.z}else{ax=W[0];az=W[1]}if(g<o.base){bx=o.rx;bz=o.rz}else if(along(o,g-o.base,Y)){bx=Y[0];bz=Y[1]}else{bx=ax;bz=az}}
    const x=q[0]+s*m,z=q[1]+k*m;if(hypot((ax+bx)/2-x,(az+bz)/2-z)>R+4)continue
    for(const f of off)if(near(q[0]+s*f,q[1]+k*f,ax,az,bx,bz)<w)return o}}
  return null}
 // ---- past a thing that stands in the only lane: out to the right, as far as it takes, if nothing comes and the road is wide enough
 const around=(c,p)=>{const g=c.g,u=way(g,c.s),f=(p.x-c.x)*sin(u)-(p.z-c.z)*cos(u),q=abs(sin(p.a-u)),e=abs(cos(p.a-u)),ext=p.h*e+p.w*q,wide=p.w*e+p.h*q,end=f+ext+c.base+1
  if(g.len-c.s<end+3)return false
  const line=outline(p,c.hw+.15)
  for(const side of[1,-1]){const out=side*(wide+c.hw+.55)+lateral(c,p.x,p.z);if(abs(out)>4.6||side*(out-c.lat)<0)continue;let ok=true,rx=c.rx,rz=c.rz;const P=[],body=spots(c)
   for(let d=0;d<end+abs(out)/SWING+2&&ok;d+=.6){const s=c.s+d;if(s>g.len)break;point(g,s,Q);const v=way(g,s),back=d>end?max(0,abs(out)-(d-end)*SWING)*Math.sign(out):out,w=d>end?back:c.lat+Math.sign(out-c.lat)*min(abs(out-c.lat),d*SWING),x=Q[0]+cos(v)*w,z=Q[1]+sin(v)*w;const dx=x-rx,dz=z-rz,l=hypot(dx,dz)||1,sn=dx/l,cn=dz/l;rx=x-sn*c.base;rz=z-cn*c.base;P.push([rx,rz,atan2(sn,-cn)])
    if(d>c.nose)ok=clear(x,z,c.hw+.25);for(const o of body)if(ok&&off(rx+sn*o,rz+cn*o,line)<line.r)ok=false}
   if(ok&&!clash(c,P,0,P.length,max(2.6,min(4.4,c.v)),.6)){c.goal=out;c.passing=1;c.askew=true;c.round=p;c.shift=side;c.jam=0;T.passed++;return true}}
  return false}
 const lateral=(c,x,z)=>{point(c.g,c.s,Q);const u=way(c.g,c.s);return (x-Q[0])*cos(u)+(z-Q[1])*sin(u)}
 // ---- one look at the road
 // the line at the end of the lane that comes next: a car that has to stop there knows it before it is on that lane
 const next=(c,l,d)=>{if(d>c.v*c.v/3.2+8)return;const w=l.sig>=0?light(N,l.sig,T.time):0;if(w===2||w===1&&d>c.v*c.v/6.4||l.must)least(press(c.v,0,max(.05,d),c.v,.35,.55))}
 const think=(c,dt)=>{const g=c.g,t=T.time;let v0=c.mood*g.top;const i=min(g.v.length-1,floor(c.s/2));v0=min(v0,g.v[i])
  if(c.passing)v0=min(v0,4.6)
  best=free(c.v,v0);let red=false
  // the next car on the same line, then on the lines that follow
  let ahead=null,gap=1e9;for(const o of g.on)if(o!==c&&o.s>=c.s&&(o.s>c.s||o.i>c.i)){const d=o.s-o.tail-c.s-c.nose;if(d<gap){gap=d;ahead=o}}
  let k=g.lane?c.link:null,D=g.len-c.s
  // one that waits in the junction, on whatever way, with its tail still in this lane
  if(g.lane&&D<40)for(const q of g.outs)for(const o of q.on){const d=D+o.s-o.tail-c.nose;if(o.s<o.tail+.6&&d<gap){gap=d;ahead=o}}
  if(!ahead||ahead.g!==g){let q=k||(g.lane?null:g.b),far=D;for(let n=0;q&&n<2&&far<55;n++){for(const o of q.on){if(o===c)continue;const d=far+o.s-o.tail-c.nose;if(d<gap){gap=d;ahead=o}}if(ahead&&ahead.g===q)break;far+=q.len
   // behind a short lane one may stand just beyond its end: seen before it is too late
   if(q.lane&&q.len<12)for(const w of q.outs)for(const o of w.on){const d=far+o.s-o.tail-c.nose;if(o!==c&&o.s<o.tail+4&&d<gap){gap=d;ahead=o}};q=q.lane?null:q.b}}
  if(ahead&&gap<70)least(press(c.v,0,max(.05,gap),c.v-ahead.v,2,c.gapT))
  // in a bend a long car needs more than its lane: nobody goes beside it there
  if(g.lane&&(g.left>=0||g.right>=0)){let far=false;for(let j=i;j<i+8&&j<g.bend.length;j++)if(g.bend[j]){far=true;break}
   if(far)for(const n of[g.left,g.right])if(n>=0)for(const o of N.seg[n].on){if(!c.t.turn&&!o.t.turn)continue;const u=way(g,c.s),f=(o.x-c.x)*sin(u)-(o.z-c.z)*cos(u);if(f<=0||f>40||f<1&&o.i>c.i)continue;least(max(-3,press(c.v,0,max(.05,f-o.tail-c.nose),c.v-o.v,.6,.5)))}}
  if(g.lane){const A=D-c.nose           // from the nose to the line
   if(g.meets.length){const b=barred(c,g,-c.s-c.nose);if(b<1e8)least(press(c.v,0,max(.05,b),c.v,.3,.55))}
   // a signal of a crossing on the way
   for(const [s,q] of g.gates){const d=s-c.s-c.nose;if(d<-.5)continue;const w=light(N,q,t);if(w===2||w===1&&d>c.v*c.v/6.4){least(press(c.v,0,max(.05,d),c.v,.35,.55));if(d<3)red=true}break}
   if(k){const e=k.v[0];if(c.v>e)least(free(c.v,sqrt(e*e+2*EASY*max(0,A))))
    if(A<c.v*c.v/3.4+7){let ok=true;const w=g.sig>=0?light(N,g.sig,t):0
     if(w===2||w===1&&A>c.v*c.v/6.4){ok=false;red=true;if(c.go&&A>c.v*c.v/6.4)c.go=false}
     if(ok&&g.must&&!c.stood){if(c.v<.25&&A<1.8+g.back){if((c.held+=dt)>.7)c.stood=true}ok=false}
     if(ok&&!c.go){const x=room(c,k);if(!x)ok=false
      else{const b=barred(c,k,A);if(b<1e8&&!(k.turn==='r'&&g.sig>=0&&b>A+4.5))ok=false}
      if(ok){c.go=true;c.goAt=t}}
     if(!ok&&!c.go)least(press(c.v,0,max(.05,A-.15-g.back),c.v,.35,.55))
     else if(c.go){next(c,k.b,A+k.len+k.b.len-k.b.back);const b=barred(c,k,A);if(b<1e8)least(press(c.v,0,max(.05,b),c.v,.3,.55))}}}
   else if(!g.outs.length){if(!g.leave)least(press(c.v,0,max(.05,A-1),c.v,.5,.8))}      // out over the edge: it drives on until it is gone from sight
   else choose(c)}
  else{next(c,g.b,g.len-c.s-c.nose+g.b.len-g.b.back);const b=barred(c,g,-c.s-c.nose);if(b<1e8)least(press(c.v,0,max(.05,b),c.v,.3,.55))}
  // the player
  const block=mind(c)
  // waiting
  if(c.v<.3){c.still+=dt;if(!red&&!(ahead&&gap<4))c.wait+=dt;else if(red)c.wait=0}else{c.still=0;if(c.v>1.5)c.wait=0}
  if(t<c.shock)least(-2.6)
  if(block&&!c.passing){
   const o=block.car,you=!o
   if(you&&lawful(c)){c.held=0;c.idea=null}
   else{c.held+=dt
    const calm=you?T.idle>5&&!(g.lane&&g.sig>=0)?.3:1.7:o.hand||o.loose?o.v>.2||o.hand?.path?9:4.5:o.passing?6:3
    if(c.idea){const i=c.idea;if(t>i.until||c.v>.4)c.idea=null;else if(c.v<.15&&(!i.cross||g.lane&&c.link&&(g.sig<0||light(N,g.sig,t)===0)&&barred(c,c.link,g.len-c.s-c.nose)>1e8&&room(c,c.link))&&!clash(c,i.path,0,i.path.length,2.4)){c.home=g;leave(c);c.hand={path:i.path,goal:i.goal,i:0,tries:0,rest:0,wait:0,since:t,quiet:true,stop:null,pause:0};c.idea=null;c.fails=0;c.held=0;T.passed++;return}}
    else if(c.held>calm&&t>c.tryAt&&c.blockAt<14){c.tryAt=t+.3
     if(g.lane&&(change(c,1)||change(c,-1)||around(c,block)))c.fails=0
     else if(c.v<.15&&!c.job&&!busy()){c.job=seek({x:c.rx,z:c.rz,a:c.a},c,c.fails>1?[...goalsPast(c,block),...goalsTurn(c).map(g=>({...g,w:g.w+7}))]:goalsPast(c,block),freely(c,c.fails>1),{slice:bite,most:c.fails>1?LONG:4200});c.jobPast=true;asked=c}}}}
  else{c.idea=null;if(!block){c.fails=0;if(!g.must&&c.held)c.held=max(0,c.held-dt)}}
  // out beside a thing and somebody came all the same: after a while back by hand
  if(c.passing&&c.v<.15){if((c.jam+=dt)>3.5){c.home=g;leave(c);c.passing=0;c.goal=0;c.lat=0;c.hand=anew();return}}else c.jam=0
  if(c.passing){const p=c.round,u=way(c.g,c.s),f=(p.x-c.x)*sin(u)-(p.z-c.z)*cos(u);if(f<-p.h-c.base-.8||f>34||!things.includes(p)&&!p.car||p.car?.off){c.goal=0;c.passing=0}}
  // a slow one ahead and a lane beside: out to the right, back to the left
  if(g.lane&&!c.passing&&c.v>3&&abs(c.lat)<.2&&D>60&&t-c.born>4&&dice()<dt*.5){if(ahead&&gap<16+c.v&&ahead.v<v0*.72)change(c,dice()<.7?1:-1);else if(dice()<.05)change(c,dice()<.5?1:-1)}
  c.acc=max(-8,best)}
 // ---- by hand: a car that is in no lane looks for a way back into one (weave.js) and drives it, forwards and in reverse, slowly, and waits for whoever comes
 // LONG: who found nothing at first thinks harder, over a few seconds: back a good way, over the pavement
 const LONG=28000;let asked=null;const busy=()=>asked&&asked.job&&!asked.off,anew=(rest=.1)=>({path:null,goal:null,i:0,tries:0,rest,wait:0,since:T.time,quiet:false,stop:null,pause:0})
 // what a spot of its body may touch: walls, posts, whoever stands about.  Off the road costs more.  tight: it has tried in vain and squeezes through
 const freely=(c,tight)=>{const r=c.hw+(tight?.06:.12),l=[];for(const p of everyone()){if(p.car===c||hypot(p.x-c.x,p.z-c.z)>42||hypot(p.vx,p.vz)>1.2)continue;l.push(outline(p,r+(tight?.07:.12)))}
  const f=(x,z)=>{if(room_(x,z)<r)return 1e9;for(const q of l)if(off(x,z,q)<q.r)return 1e9;return road(x,z)?0:2.4}
  f.deep=(x,z)=>{let v=max(0,r-room_(x,z));for(const q of l)v+=max(0,q.r-off(x,z,q));return v};return f}
 // the places where it may join a lane, or a way through a junction: its own first
 const goalsBack=(c,R=20,not)=>{const l=[],h=c.home;for(const g of N.seg){if(c.x<g.x0-R||c.x>g.x1+R||c.z<g.z0-R||c.z>g.z1+R||not?.(g))continue
   const own=h&&(g===h||(h.lane?h.outs.includes(g):h.b===g)),w=own?0:g.lane?2.5:6,to=g.lane?g.leave?max(g.s1-1,min(g.len-8,g.s1+16)):g.len-c.nose-.7:g.len-.4
   for(let s=max(.4,(g.s0||0)-13.6);s<=to;s+=.9){point(g,s,Q);if(hypot(Q[0]-c.x,Q[1]-c.z)<R)l.push({x:Q[0],z:Q[1],a:way(g,s),g,s,w})}}return l}
 const goalsTurn=c=>goalsBack(c,26,g=>g===c.g||g===c.link||!g.lane)
 // beyond what stands there, along its own way; over the line only while that is allowed
 const goalsPast=(c,p)=>{const l=[],u=way(c.g,c.s),f=(p.x-c.x)*sin(u)-(p.z-c.z)*cos(u),from=max(3,f+p.h*abs(cos(p.a-u))+p.w*abs(sin(p.a-u))+(c.fails?.4:c.base+.2)),go=c.g.lane&&c.link&&(c.g.sig<0||light(N,c.g.sig,T.time)===0);let g=c.g,s=c.s+from,d=from
  for(;d<from+24;d+=.9,s+=.9){while(s>g.len){s-=g.len;g=g.lane?c.link:g.b;if(!g)return l}if(g!==c.g&&c.g.lane&&!go)return l;if(g===c.g&&g.lane&&g.outs.length&&s>g.len-c.nose-.4)continue;point(g,s,Q);l.push({x:Q[0],z:Q[1],a:way(g,s),g,s,w:0})}return l}
 const join=(c,l,s)=>{let at=s;for(let n=0;n<5;n++){point(l,at,Q);const u=way(l,at);at=max(0,min(l.len-.01,at+(c.x-Q[0])*sin(u)-(c.z-Q[1])*cos(u)))}
  c.hand=null;c.loose=null;c.job=null;c.idea=null;enter(c,l,at);if(!l.lane){c.go=true;c.goAt=T.time;c.merge=T.time+4}point(l,at,Q);const h=way(l,at);c.lat=(c.x-Q[0])*cos(h)+(c.z-Q[1])*sin(h);c.goal=0;c.gear=1;c.askew=true;c.hazard=false;c.shift=0;c.passing=0;c.wait=0;c.held=0;c.fails=0;T.back++}
 const byHand=(c,dt)=>{const h=c.hand;c.hazard=!h.quiet;c.signal=h.quiet?1:0;c.near=player?hypot(player.x-c.x,player.z-c.z):1e9
  const stand=()=>{c.v=0;c.brake=1;c.dip*=.9;c.lean*=.9}
  if(!h.path){stand();if((h.rest-=dt)>0)return
   if(!c.job){if(busy())return;asked=c;c.jobPast=false;c.job=seek({x:c.rx,z:c.rz,a:c.a},c,goalsBack(c,h.tries>1?34:20),freely(c,h.tries>=2),{slice:bite,most:h.tries>=2?LONG:4200})}
   return}
  const P=h.path,n=P.length-1;let k=min(n,floor(h.i+1e-6)+1),e=k;const gear=P[k][3];while(e<n&&P[e+1][3]===gear)e++
  const left=(e-h.i)*.3,end=e===n;let v0=min(gear>0?3.6:1.9,sqrt(3.2*max(0,left)+(end&&gear>0?6:.02)))
  if((h.pause-=dt)>0)v0=0
  if((turn+c.i)%3===0){const first=h.i<.5,o=clash(c,P,floor(h.i)+1,first?max(14,46-h.tries*9):floor(8+c.v*9),first?2.2:max(1.2,c.v));h.stop=o}
  if(h.stop){v0=0;if(c.v<.05)h.wait+=dt}else h.wait=max(0,h.wait-dt)
  if(h.wait>(h.i<.5?6:2.6)){h.path=null;h.wait=0;h.rest=.1;h.tries+=.4;stand();return}
  c.gear=gear;const was=c.v;c.v=max(0,c.v+max(-5*dt,min(1.7*dt,v0-c.v)));c.brake+=((c.v<was-.02||c.v<.08?1:0)-c.brake)*min(1,dt*9)
  h.i=min(e,h.i+c.v*dt/.3);if(!end&&e-h.i<.03){h.i=e;c.v=0;h.pause=.35}
  k=min(n-1,floor(h.i));const a=P[k],b=P[k+1],f=h.i-k;c.rx=a[0]+(b[0]-a[0])*f;c.rz=a[1]+(b[1]-a[1])*f;c.a=wrap(a[2]+wrap(b[2]-a[2])*f);c.x=c.rx+sin(c.a)*c.base;c.z=c.rz-cos(c.a)*c.base
  const w=Math.atan(b[4]*c.base);c.steer+=(w-c.steer)*min(1,dt*6);c.roll=((c.roll+gear*c.v*dt/c.t.radius)%(2*PI)+2*PI)%(2*PI);c.lean*=.95;c.dip+=(max(-.02,min(.014,(c.v-was)/(dt||1)*.0055*gear))-c.dip)*min(1,dt*6)
  if(end&&n-h.i<.02)join(c,h.goal.g,h.goal.s)}
 // one car thinks its way out, a little in every step
 const ponder=()=>{const c=asked;if(!busy()){asked=null;return}const r=c.job.next();if(!r.done)return;c.job=null;asked=null;const o=r.value
  if(c.jobPast){if(!c.g||c.v>.4)return;if(o)c.idea={...o,until:T.time+5,cross:c.g.lane&&o.goal.g!==c.g&&o.goal.g===c.link};else{c.fails++;c.tryAt=T.time+(c.fails>2?5:.6)}return}
  const h=c.hand;if(!h)return;if(o){h.path=o.path;h.goal=o.goal;h.i=0;h.wait=0}else{h.tries++;h.rest=.6+h.tries*.7}}
 // ---- a car that was hit: it slides, turns, comes to rest, and looks for its way back
 // and it does not slide through the others: what it meets is pushed as well
 const bump=(c,b)=>{for(const o of cars){if(o===c||o.off||abs(o.x-b.x)>8||abs(o.z-b.z)>8)continue;const p=thing(o,o.loose),h=max(.3,p.h-p.w*.7),hc=c.len/2-c.hw,w=p.w+c.hw+.04;let d=1e9,qx=0,qz=0
   for(const k of[-1,-.33,.33,1]){const x=b.x+sin(c.a)*hc*k,z=b.z-cos(c.a)*hc*k,ax=p.x-sin(p.a)*h,az=p.z+cos(p.a)*h,dx=sin(p.a)*2*h,dz=-cos(p.a)*2*h,f=max(0,min(1,((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz))),e=hypot(x-ax-dx*f,z-az-dz*f);if(e<d){d=e;qx=x-ax-dx*f;qz=z-az-dz*f}}
   if(d>=w||d<1e-3)continue;const nx=qx/d,nz=qz/d,into=(b.vx-p.vx)*nx+(b.vz-p.vz)*nz,out=min(.12,w-d);b.x+=nx*out;b.z+=nz*out;if(into>=0)continue
   const j=-into*.55;b.vx+=nx*j;b.vz+=nz*j;b.yaw*=.8;T.strike(o,-nx*j,-nz*j,(nx*cos(p.a)+nz*sin(p.a))*j*.12*((qx*sin(p.a)-qz*cos(p.a))>0?-1:1),b.wall)}}
 const slide=(c,dt)=>{const b=c.loose,sp=hypot(b.vx,b.vz),u=sin(c.a),w=-cos(c.a),f=b.vx*u+b.vz*w,sx=b.vx-f*u,sz=b.vz-f*w,ss=hypot(sx,sz),k=ss>0?max(0,ss-7.5*dt)/ss:0,ff=f-Math.sign(f)*min(abs(f),(b.t<.4?1.4:6.2)*dt)
  b.vx=ff*u+sx*k;b.vz=ff*w+sz*k;b.yaw*=Math.exp(-dt*(sp>1?1.7:5));b.x+=b.vx*dt;b.z+=b.vz*dt;c.a=wrap(c.a+b.yaw*dt);b.t+=dt
  b.wall?.(b,c);bump(c,b)
  const m=c.nose-c.len/2;c.x=b.x-sin(c.a)*m;c.z=b.z+cos(c.a)*m;c.rx=c.x-sin(c.a)*c.base;c.rz=c.z+cos(c.a)*c.base;c.v=abs(ff);c.gear=ff<0?-1:1;c.brake=1;c.roll=((c.roll+ff*dt/c.t.radius)%(2*PI)+2*PI)%(2*PI)
  if(sp<.15&&abs(b.yaw)<.05){if((b.rest+=dt)>b.need){c.loose=null;c.v=0;c.gear=1;c.hand=anew()}}
  else b.rest=0}
 // hit by the player: speed, turn, and how far it was pushed.  A light touch only shoves it in its lane; a blow throws it out.  wall(b,c) keeps it off houses and posts
 T.strike=(c,vx,vz,yaw,wall,dx=0,dz=0)=>{const dv=hypot(vx,vz)
  if(c.loose&&dv<.25&&abs(yaw)<.05){c.loose.x+=dx;c.loose.z+=dz;return}
  if(c.g&&dv<1.6&&abs(yaw)<.5){const u=way(c.g,c.s),f=dx*sin(u)-dz*cos(u),l=dx*cos(u)+dz*sin(u);if(abs(c.lat+l)<.8&&c.s+f>.1&&c.s+f<c.g.len-.1){c.s+=f;c.lat+=l;c.x+=dx;c.z+=dz;c.rx+=dx;c.rz+=dz;c.v=max(0,c.v+vx*sin(u)-vz*cos(u));c.askew=true;if(dv>.12)c.shock=T.time+.7;T.nudged++;return}}
  const h=c.hand;if(h&&dv<1.6&&abs(yaw)<.6&&!c.loose){const far=hypot(dx,dz);c.x+=dx;c.z+=dz;c.rx+=dx;c.rz+=dz;if(dv>.5)c.v*=.4
   if(h.path){for(let k=floor(h.i);k<h.path.length;k++){h.path[k][0]+=dx;h.path[k][1]+=dz}if((h.rub=(h.rub||0)+far)>.4){h.path=null;h.rub=0;h.rest=.5;h.tries+=.5}}
   else if(c.job&&far>.03){c.job=null;if(asked===c)asked=null;h.rest=.3}
   return}
  const m=c.nose-c.len/2;if(!c.loose){const v=c.v*c.gear;c.loose={x:c.x+sin(c.a)*m,z:c.z-cos(c.a)*m,vx:sin(c.a)*v,vz:-cos(c.a)*v,yaw:0,t:0,rest:0,need:.5,wall}}
  const b=c.loose;if(c.g){c.home=c.g;leave(c)}c.hand=c.job=c.idea=null;b.x+=dx;b.z+=dz;b.vx+=vx;b.vz+=vz;b.yaw=max(-4,min(4,b.yaw+yaw));b.t=0;b.rest=0;b.need=max(b.need,min(1.7,.4+dv*.16));c.hazard=true;c.go=true;c.goAt=T.time;c.passing=0;c.lat=0;c.goal=0;T.hits++}
 // the middle of a car's body
 T.middle=(c,o)=>{const m=c.nose-c.len/2;o[0]=c.x+sin(c.a)*m;o[1]=c.z-cos(c.a)*m;return o}
 // after a blow it stands across its lane, its tail in the next one: the others have to see that until it is straight again
 const askew=c=>{const u=way(c.g,c.s);return c.askew=abs((c.rx-c.x)*cos(u)+(c.rz-c.z)*sin(u))>.3||abs(c.lat)>.3}
 const drive=(c,dt)=>{
  c.v=max(0,c.v+c.acc*dt);if(c.v<.03&&c.acc<=0)c.v=0
  c.brake+=((c.acc<-.55||c.v<.1?1:0)-c.brake)*min(1,dt*9)
  let d=c.v*dt;c.s+=d
  if(c.s>=c.g.len){
   if(c.g.lane){if(!c.link){c.s=c.g.len;c.v=0}else{const k=c.link,go=c.goAt;enter(c,k,c.s-c.g.len);c.go=true;c.goAt=go}}
   else enter(c,c.g.b,c.s-c.g.len)}
  // sideways: out of the line and back into it
  if(c.lat!==c.goal){const step=min(abs(c.goal-c.lat),min(1.4,.05+c.v*(c.passing?SWING:.26))*min(1,.25+abs(c.goal-c.lat))*dt);c.lat+=Math.sign(c.goal-c.lat)*step;if(abs(c.goal-c.lat)<.004)c.lat=c.goal}
  else if(!c.passing)c.shift=0
  const g=c.g;point(g,c.s,Q);const u=way(g,c.s);if(c.lat){Q[0]+=cos(u)*c.lat;Q[1]+=sin(u)*c.lat}
  const mx=Q[0]-c.x,mz=Q[1]-c.z,ml=hypot(mx,mz);c.x=Q[0];c.z=Q[1]
  // the rear axle rolls after the front one
  let dx=c.x-c.rx,dz=c.z-c.rz,l=hypot(dx,dz)||1;c.rx=c.x-dx/l*c.base;c.rz=c.z-dz/l*c.base;const a=atan2(dx,-dz),turn=wrap(a-c.a);c.a=a
  if(ml>1e-4){const w=max(-.62,min(.62,wrap(atan2(mx,-mz)-a)));c.steer+=(w-c.steer)*min(1,ml*1.4)}
  c.roll=(c.roll+c.v*dt/c.t.radius)%(2*PI)
  if(dt>0){c.lean+=(max(-.03,min(.03,turn/dt*c.v*.0065))-c.lean)*min(1,dt*5);c.dip+=(max(-.022,min(.014,c.acc*.0055))*(c.v>.05?1:.0)-c.dip)*min(1,dt*6)}
  c.fade=g.lane?min(1,g.s0>0&&c.s<g.s0?c.s/min(15,g.s0):1,g.leave?max(0,g.len-c.s)/max(6,min(15,g.len-g.s1)):1):1
  // indicators: 30 m before a turn and until it is done; beside for a change of lane
  const k=g.lane?c.link:g;c.signal=c.shift?c.shift:k&&k.turn!=='s'&&(!g.lane||g.len-c.s<32)?(k.turn==='l'?-1:1):0}
 let turn=0
 T.step=(dt,time,p)=>{if(!(dt>0))return;player=p||null;T.time=time;dt=min(dt,.1);turn++;T.idle=player&&hypot(player.vx,player.vz)<.6?T.idle+dt:0
  things.length=0;if(player)things.push(player);for(const c of cars)if(!c.off&&(c.loose||c.hand||c.passing||c.merge>T.time||abs(c.lat)>.7||c.askew&&askew(c)))things.push(thing(c,c.loose))
  while(cars.length<T.limit&&cars.length<count){const c=make(cars.length);cars.push(c)}
  for(let i=0;i<cars.length;i++){const c=cars[i]
   if(c.off){if(i<T.limit&&(turn+i)%5===0)place(c,T.time<1.5&&turn<40);continue}
   if(c.loose){c.near=player?hypot(player.x-c.x,player.z-c.z):0;slide(c,dt);if(c.near>T.far)drop(c);continue}
   if(c.hand){byHand(c,dt)
    // no way back, for a long time (it lies between walls): it goes when nobody looks, at last also when somebody does
    if(c.hand&&c.hand.tries>4&&(hidden(c.x,c.z)&&c.near>30||T.time-c.hand.since>50&&c.near>14)){c.fade-=dt;if(c.fade<=0){T.lost++;drop(c)}}else if(c.near>T.far*1.2)drop(c)
    continue}
   if((turn+i)%3===0){think(c,dt*3);if(!c.g)continue}
   drive(c,dt);if(c.g.leave&&c.s>c.g.len-.5){T.went++;drop(c);continue}
   if((turn+i)%16===0){c.near=player?hypot(player.x-c.x,player.z-c.z):0
    // far away, more than there should be, or hopelessly stuck: away, if nobody sees it
    const lost=c.wait>38;if(i>=T.limit||c.near>T.far*1.08||lost)if(c.near>T.far*1.6||hidden(c.x,c.z)&&c.near>40||!player){if(lost)T.stuck++;drop(c)}}}
  ponder()
 }
 T.clear=()=>{for(const c of cars)if(!c.off)drop(c)}
 // for the checks: what keeps a car waiting
 T.why=c=>{const g=c.g;if(!g)return 'none';const k=g.lane?c.link:g,A=g.len-c.s-c.nose;return {on:g.i,lane:g.lane,left:+(g.len-c.s).toFixed(1),turn:k?.turn,to:k?.b?.i,go:c.go,stood:c.stood,must:g.must,light:g.lane&&g.sig>=0?light(N,g.sig,T.time):-1,room:k?room(c,k):null,bar:k?+barred(c,k,g.lane?A:-c.s-c.nose).toFixed(1):null,wait:+c.wait.toFixed(0),v:+c.v.toFixed(1),x:Math.round(c.x),z:Math.round(c.z)}}
 // all at their places before the first picture
 T.fill=(p,time=0)=>{player=p||null;T.time=time;while(cars.length<count){const c=make(cars.length);cars.push(c)}for(let i=0;i<T.limit;i++)if(cars[i].off)for(let k=0;k<4&&!place(cars[i],true);k++);}
 return T
}
