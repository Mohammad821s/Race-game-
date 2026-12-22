// The cars of the town: they keep left in their lanes, stop at the lines, wait for the lights and for each other, and choose their way as they go.
// No pictures and no page here: fleet.js draws them, scripts/traffic-check.mjs drives them for half an hour.  Lanes and signals: lanes.json (sources/city/tools/py/lane*.py).
// 0 = north, clockwise; ahead = (sin a, -cos a).  A car's place is the middle of its front axle on its line; the rear axle is pulled along behind it.
const {hypot,sin,cos,atan2,min,max,abs,floor,sqrt,PI}=Math
export const ROUND=44
const wrap=a=>atan2(sin(a),cos(a)),SIDE=2.1,EASY=1.9          // m/s2: across in a bend, braking before one
// ---- lanes.json as lines: where each point is, how fast a car may be there
export function network(J){
 const seg=[]
 const line=p=>{const n=p.length/2,x=new Float32Array(n),z=new Float32Array(n),s=new Float32Array(n);let a=0,b=0;for(let i=0;i<n;i++){a+=p[i*2];b+=p[i*2+1];x[i]=a/100;z[i]=b/100;if(i)s[i]=s[i-1]+hypot(x[i]-x[i-1],z[i]-z[i-1])}return {x,z,s,len:s[n-1],on:[],meets:[]}}
 for(const l of J.lanes)seg.push(Object.assign(line(l.p),{i:seg.length,lane:true,top:l.v/3.6,rank:l.k,left:l.l,right:l.r,sig:l.s,must:!!l.m,gates:(l.g||[]).map(([s,q])=>[s/100,q]),enter:!!l.in,leave:!!l.out,outs:[],ins:[]}))
 const first=seg.length
 for(const k of J.links){const g=Object.assign(line(k.p),{i:seg.length,lane:false,a:seg[k.a],b:seg[k.b],turn:k.t,junction:k.j,top:min(seg[k.a].top,seg[k.b].top)});seg.push(g);g.a.outs.push(g);g.b.ins.push(g)}
 for(let i=0;i<J.meet.length;i+=7){const a=seg[first+J.meet[i]],b=seg[first+J.meet[i+1]],[a0,a1,b0,b1]=[2,3,4,5].map(k=>J.meet[i+k]/10),f=J.meet[i+6],kind=a.a===b.a?1:a.b===b.b?2:0   // 1 they part, 2 they join, 0 they cross
  a.meets.push({o:b,a0,a1,b0,b1,kind,give:f===1?1:f===2?-1:0});b.meets.push({o:a,a0:b0,a1:b1,b0:a0,b1:a1,kind,give:f===2?1:f===1?-1:0})}
 // two lanes that turn side by side: room for two cars, but not for a long one beside another
 for(const g of seg.slice(first)){const r=seg[g.a.right];if(!r||g.turn==='s')continue;for(const k of r.outs)if(k.turn===g.turn){const m={a0:0,a1:g.len+3,b0:0,b1:k.len+3,kind:0,give:0,long:true};g.meets.push({o:k,...m});k.meets.push({o:g,...m,a1:k.len+3,b1:g.len+3})}}
 // where a way crosses the beginning of a lane that is not its own: the lane knows the way, and the ways into that lane know how far the crossing reaches
 for(let i=0,l=J.over||[];i<l.length;i+=6){const k=seg[first+l[i]],g=seg[l[i+1]],[k0,k1,s0,s1]=[2,3,4,5].map(j=>l[i+j]/10);g.meets.push({o:k,a0:s0,a1:s1,b0:k0,b1:k1,kind:0,give:-1})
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
 return {seg,lanes:seg.slice(0,first),links:seg.slice(first),sig:J.sig}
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
export function traffic(N,types,{count=24,seed=1,hidden=()=>false,clear=()=>true,reach=[110,330]}={}){
 let sd=seed*7919%2147483647||1;const dice=()=>(sd=sd*16807%2147483647)/2147483647
 const cars=[],lanes=N.lanes.filter(l=>l.len>6),weigh=l=>l.len*(l.rank>=4?1.9:l.rank>=2?1.6:.5),T={cars,time:0,moved:0,hits:0,stuck:0,far:reach[1],count,limit:count},daily=types.filter(t=>!t.rare),rare=types.filter(t=>t.rare),left=daily.map(t=>t.share??1)
 // dealt like cards: a kind that is on the road is five times less likely to be the next one, so few cars are still many kinds.  Who leaves gives the card back and comes again as another
 const kind=()=>{if(rare.length&&dice()<RARE&&!cars.some(c=>c.t.rare))return rare[floor(dice()*rare.length)];let r=dice()*left.reduce((s,v)=>s+v,0),i=0;while(i<left.length-1&&(r-=left[i])>0)i++;left[i]*=.2;return daily[i]}
 const as=(c,t)=>Object.assign(c,{t,len:t.len,hw:t.wide/2,nose:t.nose,tail:t.len-t.nose,base:t.base,paint:dice()})
 const make=i=>as({i,g:null,s:0,v:0,acc:0,lat:0,goal:0,link:null,go:false,goAt:0,wait:0,still:0,held:0,stood:false,mood:.86+dice()*.22,gapT:1.15+dice()*.7,x:0,z:0,rx:0,rz:0,a:0,steer:0,roll:0,lean:0,dip:0,brake:0,signal:0,hazard:false,loose:null,body:null,round:null,off:true,born:0,near:1e9,passing:0,shift:0},kind())
 // ---- which way next
 const choose=c=>{const l=c.g;c.link=null;c.go=false;c.stood=false;if(!l.lane||!l.outs.length)return
  let sum=0,pick=null;for(const k of l.outs){const b=k.b;let w=k.turn==='s'?1:k.turn==='l'?.5:.42;if(b.rank>=2)w*=1.5;if(c.t.turn&&(b.rank<2||k.r<c.t.turn))w*=.0004;if(b.leave&&player&&hypot(b.x[b.x.length-1]-player.x,b.z[b.z.length-1]-player.z)<190&&!hidden(b.x[b.x.length-1],b.z[b.z.length-1]))w*=.004;if(b.on.length*7>b.len)w*=.2;sum+=w;if(dice()*sum<w)pick=k}
  c.link=pick}
 const enter=(c,g,s)=>{if(c.g){const l=c.g.on,i=l.indexOf(c);if(i>=0)l.splice(i,1)}c.g=g;c.s=s;if(g){g.on.push(c);if(g.lane)choose(c)}}
 let player=null
 // ---- a place for a car that nobody sees coming
 const spot=[0,0]
 const place=(c,first)=>{const px=player?.x??0,pz=player?.z??0,[r0,r1]=reach,fast=player?hypot(player.vx,player.vz):0
  for(let k=0;k<26;k++){
   let r=0,l=null,sum=0;for(let j=0;j<6;j++){const q=lanes[floor(dice()*lanes.length)],dx=max(q.x0-px,0,px-q.x1),dz=max(q.z0-pz,0,pz-q.z1),w=hypot(dx,dz)>r1?0:weigh(q);sum+=w;if(dice()*sum<w)l=q}
   if(!l||c.t.turn&&l.rank<2)continue
   const s=c.len+dice()*max(0,l.len-c.len-7);if(s>l.len-2)continue
   point(l,s,spot);const d=hypot(spot[0]-px,spot[1]-pz);if(d>r1||d<(first?26:r0))continue
   if(fast>12&&((spot[0]-px)*player.vx+(spot[1]-pz)*player.vz)/d/fast<-.2&&dice()<.75)continue            // who drives fast meets those ahead, not those behind
   if(!first&&!(hidden(spot[0],spot[1])||d>300))continue
   if(cars.some(o=>o!==c&&!o.off&&hypot(o.x-spot[0],o.z-spot[1])<13+max(0,o.v)))continue
   const a=way(l,s);enter(c,l,s);Object.assign(c,{v:min(l.v[floor(s/2)]||0,l.top)*.75,acc:0,lat:0,goal:0,shift:0,passing:0,wait:0,still:0,held:0,x:spot[0],z:spot[1],rx:spot[0]-sin(a)*c.base,rz:spot[1]+cos(a)*c.base,a,steer:0,lean:0,dip:0,brake:0,signal:0,hazard:false,loose:null,askew:false,off:false,born:T.time})
   if(c.link){const D=l.len-s-c.nose;if(D<c.v*c.v/3)c.v=sqrt(max(0,D-1)*2)}
   T.moved++;return true}
  return false}
 const leave=c=>{if(c.g){const l=c.g.on,i=l.indexOf(c);if(i>=0)l.splice(i,1)}c.g=null}
 const drop=c=>{leave(c);c.off=true;c.near=1e9;const i=daily.indexOf(c.t);if(i>=0)left[i]*=5;as(c,kind())}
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
 const thing=(c,b)=>{const m=c.nose-c.len/2,p=c.body||={car:c,x:0,z:0,a:0,vx:0,vz:0,w:c.hw,h:c.len/2};p.w=c.hw;p.h=c.len/2;p.a=c.a;p.x=c.x+sin(c.a)*m;p.z=c.z-cos(c.a)*m;p.vx=b?b.vx:sin(c.a)*c.v;p.vz=b?b.vz:-cos(c.a)*c.v;return p}
 const aside=(c,d)=>{const q=c.goal-c.lat;return c.lat+Math.sign(q)*min(abs(q),max(0,d)*SWING)}
 const along=(c,d,o)=>{let g=c.g,s=c.s+d;if(s>g.len&&g.lane){if(!c.link)return false;s-=g.len;g=c.link}if(s>g.len&&!g.lane){s-=g.len;g=g.b}if(s>g.len)return false;point(g,max(0,s),o);const w=aside(c,d);if(w){const a=way(g,s);o[0]+=cos(a)*w;o[1]+=sin(a)*w}return true}
 const near=(x,z,ax,az,bx,bz)=>{const dx=bx-ax,dz=bz-az,l=dx*dx+dz*dz,t=l?max(0,min(1,((x-ax)*dx+(z-az)*dz)/l)):0;return hypot(x-ax-dx*t,z-az-dz*t)}
 // slows the car for them; answers the one that stands in its way
 const mind=c=>{let stands=null
  for(const p of things){if(p.car&&(p.car===c||p.car.g===c.g&&!p.car.loose))continue;const d0=hypot(p.x-c.x,p.z-c.z);if(!p.car)c.near=d0;if(d0>(p.car?30:62)+c.v+p.h)continue
   const sn=sin(p.a),cs=cos(p.a),h=max(.3,p.h-p.w),ax=p.x+sn*h,az=p.z-cs*h,bx=p.x-sn*h,bz=p.z+cs*h,sp=hypot(p.vx,p.vz),wide=p.w+c.hw+.22,L=min(48,8+c.v*3.2),fx=p.x+p.vx*1.1,fz=p.z+p.vz*1.1
   for(let d=c.nose;d<L;d+=1.1){if(!along(c,d,Q))break;const gap=d-c.nose-.4
    if(near(Q[0],Q[1],ax,az,bx,bz)<wide){along(c,d+1,O);const ux=O[0]-Q[0],uz=O[1]-Q[1],l=hypot(ux,uz)||1,v=max(0,(p.vx*ux+p.vz*uz)/l);least(press(c.v,0,max(.05,gap),c.v-v,v<.6&&!c.passing?3.4:1.8,1.1));if(gap<1.2&&v<c.v)least(-7);if(v<.6)stands=p;break}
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
 // past a thing that stands in the only lane: out to the right, as far as it takes, if nothing comes and the road is wide enough
 const around=(c,p)=>{if(c.g.len-c.s<9)return
  const h=max(.3,p.h-p.w),ax=p.x+sin(p.a)*h,az=p.z-cos(p.a)*h,bx=p.x-sin(p.a)*h,bz=p.z+cos(p.a)*h
  for(const side of[1,-1]){const u=way(c.g,c.s),wide=p.w*abs(cos(p.a-u))+p.h*abs(sin(p.a-u)),off=side*(wide+c.hw+.55)+lateral(c,p.x,p.z);if(abs(off)>4.6)continue;let ok=true
   for(let d=c.nose;d<26&&ok;d+=1.5){const s=c.s+d;if(s>c.g.len)break;point(c.g,s,Q);const u=way(c.g,s),w=c.lat+Math.sign(off-c.lat)*min(abs(off-c.lat),d*SWING),x=Q[0]+cos(u)*w,z=Q[1]+sin(u)*w;ok=clear(x,z,c.hw+.3)&&near(x,z,ax,az,bx,bz)>p.w+c.hw+.12
    if(ok)for(const o of cars){if(o===c||o.off||o===p.car)continue;const t=1+d*.35;if(hypot(o.x-x,o.z-z)<3.4||o.v>1&&near(x,z,o.x,o.z,o.x+sin(o.a)*o.v*t,o.z-cos(o.a)*o.v*t)<2.2){ok=false;break}}}
   if(ok){c.goal=off;c.passing=1;c.round=p;c.shift=side;return true}}
  return false}
 const lateral=(c,x,z)=>{point(c.g,c.s,Q);const u=way(c.g,c.s);return (x-Q[0])*cos(u)+(z-Q[1])*sin(u)}
 // ---- one look at the road
 // the line at the end of the lane that comes next: a car that has to stop there knows it before it is on that lane
 const next=(c,l,d)=>{if(d>c.v*c.v/3.2+8)return;const w=l.sig>=0?light(N,l.sig,T.time):0;if(w===2||w===1&&d>c.v*c.v/6.4||l.must)least(press(c.v,0,max(.05,d),c.v,.35,.55))}
 const think=(c,dt)=>{const g=c.g,t=T.time;let v0=c.mood*g.top;const i=min(g.v.length-1,floor(c.s/2));v0=min(v0,g.v[i])
  if(c.passing)v0=min(v0,4.2)
  best=free(c.v,v0);let red=false
  // the next car on the same line, then on the lines that follow
  let ahead=null,gap=1e9;for(const o of g.on)if(o!==c&&o.s>=c.s&&(o.s>c.s||o.i>c.i)){const d=o.s-o.tail-c.s-c.nose;if(d<gap){gap=d;ahead=o}}
  let k=g.lane?c.link:null,D=g.len-c.s
  // one that waits in the junction, on whatever way, with its tail still in this lane
  if(g.lane&&D<40)for(const q of g.outs)for(const o of q.on){const d=D+o.s-o.tail-c.nose;if(o.s<o.tail+.6&&d<gap){gap=d;ahead=o}}
  if(!ahead||ahead.g!==g){let q=k||(g.lane?null:g.b),far=D;for(let n=0;q&&n<2&&far<55;n++){for(const o of q.on){if(o===c)continue;const d=far+o.s-o.tail-c.nose;if(d<gap){gap=d;ahead=o}}if(ahead&&ahead.g===q)break;far+=q.len;q=q.lane?null:q.b}}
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
   else if(!g.outs.length){if(D<16)c.gone=true;least(press(c.v,0,max(.05,A-1),c.v,.5,.8))}
   else choose(c)}
  else{next(c,g.b,g.len-c.s-c.nose+g.b.len-g.b.back);const b=barred(c,g,-c.s-c.nose);if(b<1e8)least(press(c.v,0,max(.05,b),c.v,.3,.55))}
  // the player
  const block=mind(c)
  // waiting
  if(c.v<.3){c.still+=dt;if(!red&&!(ahead&&gap<4))c.wait+=dt;else if(red)c.wait=0}else{c.still=0;if(c.v>1.5)c.wait=0}
  if(block&&c.v<.5&&g.lane&&!c.passing){c.held+=dt;if(c.held>3.2&&!change(c,1)&&!change(c,-1)&&c.held>5)around(c,block)}
  else if(!block&&!g.must&&c.held)c.held=max(0,c.held-dt)
  if(c.passing){const p=c.round,u=way(c.g,c.s),f=(p.x-c.x)*sin(u)-(p.z-c.z)*cos(u);if(f<-p.h-c.base-.8||f>30||!things.includes(p)){c.goal=0;c.passing=0}}
  // a slow one ahead and a lane beside: out to the right, back to the left
  if(g.lane&&!c.passing&&c.v>3&&abs(c.lat)<.2&&D>60&&t-c.born>4&&dice()<dt*.5){if(ahead&&gap<16+c.v&&ahead.v<v0*.72)change(c,dice()<.7?1:-1);else if(dice()<.05)change(c,dice()<.5?1:-1)}
  c.acc=max(-8,best)}
 // ---- a car that was hit: it slides, turns, comes to rest and drives on if it stands well enough; else it puts its hazard lights on until nobody looks
 const slide=(c,dt)=>{const b=c.loose,sp=hypot(b.vx,b.vz),u=sin(c.a),w=-cos(c.a),f=b.vx*u+b.vz*w,sx=b.vx-f*u,sz=b.vz-f*w,ss=hypot(sx,sz),k=ss>0?max(0,ss-7.5*dt)/ss:0,ff=f-Math.sign(f)*min(abs(f),(b.t<.4?1.4:6.2)*dt)
  b.vx=ff*u+sx*k;b.vz=ff*w+sz*k;b.yaw*=Math.exp(-dt*(sp>1?1.7:5));b.x+=b.vx*dt;b.z+=b.vz*dt;c.a=wrap(c.a+b.yaw*dt);b.t+=dt
  const hit=b.wall?.(b,c);const m=c.nose-c.len/2;c.x=b.x-sin(c.a)*m;c.z=b.z+cos(c.a)*m;c.rx=c.x-sin(c.a)*c.base;c.rz=c.z+cos(c.a)*c.base;c.v=max(0,ff);c.brake=1
  if(sp<.15&&abs(b.yaw)<.05){b.rest+=dt
   if(b.rest>1.6&&!b.gone){const l=b.home;let bd=1e9,at=0;if(l)for(let s=max(0,b.s-12);s<min(l.len,b.s+45);s+=.5){point(l,s,Q);const d=hypot(Q[0]-c.x,Q[1]-c.z);if(d<bd){bd=d;at=s}}
    let off=9;if(l&&bd<2.6)for(let n=0;n<3;n++){point(l,at,Q);const h=way(l,at);off=(c.x-Q[0])*sin(h)-(c.z-Q[1])*cos(h);at=max(0,min(l.len,at+off))}      // exactly beside where it stands
    if(l&&bd<2.6&&abs(off)<.05&&abs(wrap(way(l,at)-c.a))<.6&&at<l.len-1){
     if(!cars.some(o=>o!==c&&!o.off&&hypot(o.x-c.x,o.z-c.z)<(o.len+c.len)/2+.5+o.v)){c.loose=null;c.askew=true;enter(c,l,at);if(!l.lane)c.go=true;point(l,at,Q);const h=way(l,at);c.lat=(c.x-Q[0])*cos(h)+(c.z-Q[1])*sin(h);c.goal=0;c.hazard=false;c.v=0;c.wait=0;c.held=0;return}
     if(b.rest<9)return}
    b.gone=true;c.hazard=true}}
  else b.rest=0}
 // hit by the player: speed, turn, and the way of the blow.  wall(b,c) keeps it off houses and posts
 T.strike=(c,vx,vz,yaw,wall)=>{const m=c.nose-c.len/2;if(!c.loose)c.loose={x:c.x+sin(c.a)*m,z:c.z-cos(c.a)*m,vx:sin(c.a)*c.v,vz:-cos(c.a)*c.v,yaw:0,t:0,rest:0,gone:false,wall};const b=c.loose;if(c.g){b.home=c.g;b.s=c.s;leave(c)}b.vx+=vx;b.vz+=vz;b.yaw=max(-4,min(4,b.yaw+yaw));b.t=0;b.rest=0;c.hazard=true;c.go=true;c.goAt=T.time;c.passing=0;T.hits++}
 // the middle of a car's body
 T.middle=(c,o)=>{const m=c.nose-c.len/2;o[0]=c.x+sin(c.a)*m;o[1]=c.z-cos(c.a)*m;return o}
 // after a blow it stands across its lane, its tail in the next one: the others have to see that until it is straight again
 const askew=c=>{const u=way(c.g,c.s);return c.askew=abs((c.rx-c.x)*cos(u)+(c.rz-c.z)*sin(u))>.3||abs(c.lat)>.3}
 const drive=(c,dt)=>{
  c.v=max(0,c.v+c.acc*dt);if(c.v<.03&&c.acc<=0)c.v=0
  c.brake+=((c.acc<-.55||c.v<.1?1:0)-c.brake)*min(1,dt*9)
  let d=c.v*dt;c.s+=d
  if(c.s>=c.g.len){
   if(c.g.lane){if(!c.link){if(c.g.leave)c.gone=true;c.s=c.g.len;c.v=0}else{const k=c.link,go=c.goAt;enter(c,k,c.s-c.g.len);c.go=true;c.goAt=go}}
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
  // indicators: 30 m before a turn and until it is done; beside for a change of lane
  const k=g.lane?c.link:g;c.signal=c.shift?c.shift:k&&k.turn!=='s'&&(!g.lane||g.len-c.s<32)?(k.turn==='l'?-1:1):0}
 let turn=0
 T.step=(dt,time,p)=>{if(!(dt>0))return;player=p||null;T.time=time;dt=min(dt,.1);turn++
  things.length=0;if(player)things.push(player);for(const c of cars)if(!c.off&&(c.loose||c.passing||abs(c.lat)>.7||c.askew&&askew(c)))things.push(thing(c,c.loose))
  while(cars.length<T.limit&&cars.length<count){const c=make(cars.length);cars.push(c)}
  for(let i=0;i<cars.length;i++){const c=cars[i]
   if(c.off){if(i<T.limit&&(turn+i)%5===0)place(c,T.time<1.5&&turn<40);continue}
   if(c.loose){c.near=player?hypot(player.x-c.x,player.z-c.z):0;slide(c,dt);if(c.loose?.gone&&c.near>45&&hidden(c.x,c.z)||c.near>T.far)drop(c);continue}
   if((turn+i)%3===0)think(c,dt*3)
   drive(c,dt)
   if((turn+i)%16===0){c.near=player?hypot(player.x-c.x,player.z-c.z):0
    // off the map, far away, more than there should be, or hopelessly stuck: away, if nobody sees it
    const lost=c.wait>38;if(c.gone||i>=T.limit||c.near>T.far*1.08||lost)if(c.near>T.far*1.6||hidden(c.x,c.z)&&c.near>40||!player){if(lost)T.stuck++;c.gone=false;drop(c)}}}
 }
 T.clear=()=>{for(const c of cars)if(!c.off)drop(c)}
 // for the checks: what keeps a car waiting
 T.why=c=>{const g=c.g;if(!g)return 'none';const k=g.lane?c.link:g,A=g.len-c.s-c.nose;return {on:g.i,lane:g.lane,left:+(g.len-c.s).toFixed(1),turn:k?.turn,to:k?.b?.i,go:c.go,stood:c.stood,must:g.must,light:g.lane&&g.sig>=0?light(N,g.sig,T.time):-1,room:k?room(c,k):null,bar:k?+barred(c,k,g.lane?A:-c.s-c.nose).toFixed(1):null,wait:+c.wait.toFixed(0),v:+c.v.toFixed(1),x:Math.round(c.x),z:Math.round(c.z)}}
 // all at their places before the first picture
 T.fill=(p,time=0)=>{player=p||null;T.time=time;while(cars.length<count){const c=make(cars.length);cars.push(c)}for(let i=0;i<T.limit;i++)if(cars[i].off)for(let k=0;k<4&&!place(cars[i],true);k++);}
 return T
}
