import {entrances} from './entrances.js'
// The full map of the zone. It opens over a paused game and is drawn only when something on it moves; while driving it does not exist.
// A tap (or a click, Enter, A on a controller) puts a pin; the line to it runs along the roads (route.js) and is drawn on both maps, with its length.
// With a controller or the arrow keys a sight moves over the map; at the rim it takes the map along. How far it is to the place under it, along the roads, is said at once.
// Moving and zooming slide the picture the small map already has; when the fingers rest, the visible part is drawn once more, sharp.
import {zoneData} from './data.js'
import {whole,sheet,wayLine,pinMark} from './minimap.js'
import {guide,metres,plan} from './route.js'
const icon=n=>`<svg class="i" aria-hidden="true"><use href="icons/ui.svg#${n}"/></svg>`
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v))
export function bigMap({small=()=>false,closed}){
 const box=document.createElement('dialog');box.id='cityMap';box.setAttribute('aria-label','City map')
 box.innerHTML=`<canvas tabindex="-1"></canvas><h2>Shibuya</h2><button class="icon" data-do="close" aria-label="Close map" title="Close map">${icon('close')}</button><div class="mapTools"><button class="icon" data-do="in" aria-label="Zoom in" title="Zoom in">${icon('plus')}</button><button class="icon" data-do="out" aria-label="Zoom out" title="Zoom out">${icon('minus')}</button><button class="icon" data-do="me" aria-label="Show my car" title="Show my car"><i></i></button></div><div class="goal"><p role="status"></p><button data-do="off">Remove pin</button><button class="primary" data-do="close">Drive</button></div><small>© OpenStreetMap contributors</small>`
 document.body.append(box)
 const cv=box.querySelector('canvas'),g=cv.getContext('2d'),fingers=new Map,goal=box.querySelector('.goal')
 let Z=null,car=null,x=0,z=0,s=1,least=.3,most=7,W=1,H=1,dpr=1,sharp=null,asked=0,rest=0,tap=null,before=null,tapped={x:0,y:0,t:-1e9},aim=0,held=true,cx0=0,cy0=0,ahead=null,due=0,asking=0,lately=0
 // the sight: where on the screen, and how far the place under it is
 const place=()=>[x+(cx0-W/2)/s,z+(cy0-H/2)/s]
 const sight=k=>{if(aim===k)return;aim=k;cx0=clamp(W/2+(car.x-x)*s,40,W-40);cy0=clamp(H/2+(car.z-z)*s,40,H-40);reckon();say();ask()}
 const reckon=()=>{if(asking)return;asking=setTimeout(()=>{asking=0;due=performance.now()+110;if(!box.open||!aim||!Z)return;const [a,b]=place(),[u,v,c,d]=Z.box;ahead=plan(Z,car,{x:clamp(a,u,c),z:clamp(b,v,d)});say()},Math.max(0,due-performance.now()))}
 function steer(dx,dy){const m=Math.min(90,W*.16,H*.2);cx0+=dx;cy0+=dy
  const l=Math.min(0,cx0-m)+Math.max(0,cx0-W+m),t=Math.min(0,cy0-m)+Math.max(0,cy0-H+m),ox=x,oz=z;if(l||t){x+=l/s;z+=t/s;hold();cx0-=(x-ox)*s;cy0-=(z-oz)*s}
  bound();reckon();ask()}
 // it stays on the screen and on the map
 function bound(){const [a,b,c,d]=Z.box,X=v=>W/2+(v-x)*s,Y=v=>H/2+(v-z)*s;cx0=clamp(cx0,Math.max(14,X(a)),Math.min(W-14,X(c)));cy0=clamp(cy0,Math.max(14,Y(b)),Math.min(H-14,Y(d)))}
 const ask=()=>{asked||=requestAnimationFrame(()=>{asked=0;if(box.open)draw()})}
 const settle=()=>{clearTimeout(rest);rest=setTimeout(()=>{if(!box.open||fingers.size||!Z)return;const m=whole(Z);if(s*dpr<m.ppm*1.1){sharp=null;return}
  sharp??={c:document.createElement('canvas')};sharp.c.width=cv.width;sharp.c.height=cv.height;sharp.ppm=s*dpr;sharp.ox=x-W/2/s;sharp.oz=z-H/2/s;sheet(Z,sharp.c,sharp.ppm,sharp.ox,sharp.oz);ask()},140)}
 // Zoom about a point of the screen: the ground under it stays where it is.
 function look(k,px=W/2,py=H/2){const n=clamp(s*k,least,most),wx=x+(px-W/2)/s,wz=z+(py-H/2)/s;s=n;x=wx-(px-W/2)/s;z=wz-(py-H/2)/s;hold()}
 function hold(){const [a,b,c,d]=Z.box,hx=W/2/s,hz=H/2/s,e=30;x=c-a+e*2<hx*2?(a+c)/2:clamp(x,a-e+hx,c+e-hx);z=d-b+e*2<hz*2?(b+d)/2:clamp(z,b-e+hz,d+e-hz);ask();settle()}
 function fit(){
  if(!Z)return
  const old=W;W=box.clientWidth;H=box.clientHeight;dpr=Math.min(devicePixelRatio||1,small()?1.5:2);cv.width=Math.round(W*dpr);cv.height=Math.round(H*dpr)
  const [a,b,c,d]=Z.box,all=Math.min(W/(c-a+30),H/(d-b+30));if(old===1||s<=least*1.001)s=all;least=all;s=clamp(s,least,most);sharp=null;hold()
 }
 function draw(){
  const X=v=>W/2+(v-x)*s,Y=v=>H/2+(v-z)*s,m=whole(Z,small()?1.1:1.6),{pin,way,s:gone}=guide(Z)
  g.setTransform(dpr,0,0,dpr,0,0);g.fillStyle='#0c0f16';g.fillRect(0,0,W,H);g.imageSmoothingQuality='high'
  for(const q of[m,sharp])if(q)g.drawImage(q.c,X(q.ox),Y(q.oz),q.c.width/q.ppm*s,q.c.height/q.ppm*s)
  if(way){
   g.save();g.translate(X(0),Y(0));g.scale(s,s);wayLine(g,way,gone,Math.max(5.5,Math.min(9,4*s))/s);g.restore()
   const e=way.p[way.p.length-1];if(way.off>7){g.save();g.setLineDash([2,7]);g.lineCap='round';g.lineWidth=4;g.strokeStyle='#8fcbff';g.beginPath();g.moveTo(X(e[0]),Y(e[1]));g.lineTo(X(pin.x),Y(pin.z));g.stroke();g.restore()}
  }
  // Names: the important ones first, each only where it covers no other. The markers' places are kept free.
  const used=[],free=r=>used.every(u=>r[2]<u[0]||r[0]>u[2]||r[3]<u[1]||r[1]>u[3]),home=Z.garage||[Z.spots?.cross?.[0]||0,Z.spots?.cross?.[1]||0]
  const cx=X(car.x),cy=Y(car.z),hx=clamp(X(home[0]),24,W-24),hy=clamp(Y(home[1]),24,H-24);used.push([cx-15,cy-15,cx+15,cy+15],[hx-14,hy-14,hx+14,hy+14],[W-74,0,W,H],[0,0,150,58],[goal.offsetLeft,goal.offsetTop,goal.offsetLeft+goal.offsetWidth,H]);if(pin)used.push([X(pin.x)-15,Y(pin.z)-40,X(pin.x)+15,Y(pin.z)+4],[X(pin.x)-40,Y(pin.z)-72,X(pin.x)+40,Y(pin.z)-42])
  g.textAlign='center';g.textBaseline='middle';g.lineJoin='round'
  for(const n of Z.names||[]){
   if(n.p>(s>1.15?3:s>.75?2:1))continue
   const big=n.p===0,a=big?15:13,b=big?13:12;g.font=`700 ${a}px system-ui,sans-serif`;const w=Math.max(g.measureText(n.t).width,n.e.length*b*.56)/2+5
   for(const dy of big?[0,-27,27]:[0,-13,13]){const px=X(n.x),py=Y(n.z)+dy,r=[px-w,py-17,px+w,py+17];if(r[2]<0||r[0]>W||r[3]<0||r[1]>H)break;if(!free(r))continue
    used.push(r);g.strokeStyle='#0b0e15e0';g.lineWidth=4;g.fillStyle=big?'#ffe08a':'#ffffff';g.strokeText(n.t,px,py-7);g.fillText(n.t,px,py-7);g.font=`600 ${b}px system-ui,sans-serif`;g.fillStyle=big?'#ffeec0':'#dfe5f0';g.strokeText(n.e,px,py+8);g.fillText(n.e,px,py+8);break}
  }
  g.save();g.translate(hx,hy);g.fillStyle='#d4ff36';g.strokeStyle='#10131a';g.lineWidth=2;g.beginPath();g.roundRect(-11,-11,22,22,5);g.fill();g.stroke();g.fillStyle='#10131a';g.font='900 15px system-ui,sans-serif';g.fillText('G',0,1);g.restore()
  g.save();g.translate(cx,cy);g.fillStyle='#d4ff3630';g.beginPath();g.arc(0,0,22,0,7);g.fill();g.rotate(car.a);g.fillStyle='#d4ff36';g.strokeStyle='#10131a';g.lineWidth=2.5;g.beginPath();g.moveTo(0,-15);g.lineTo(11,11);g.lineTo(0,6);g.lineTo(-11,11);g.closePath();g.fill();g.stroke();g.restore()
  if(pin){g.save();g.translate(X(pin.x),Y(pin.z));pinMark(g,38);if(way){const l=metres(Math.max(0,way.len-gone)+way.off);g.font='700 17px system-ui,sans-serif';const w=g.measureText(l).width/2+9;g.fillStyle='#0b1428f0';g.strokeStyle='#37a2ff';g.lineWidth=2;g.beginPath();g.roundRect(-w,-70,w*2,26,8);g.fill();g.stroke();g.fillStyle='#ffffff';g.fillText(l,0,-56.5)}g.restore()}
  if(aim){g.save();g.translate(cx0,cy0);for(const [c,w] of[['#10131acc',6],['#ffffff',2.5]]){g.strokeStyle=c;g.lineWidth=w;g.beginPath();g.arc(0,0,15,0,7);g.stroke()}for(const [c,w] of[['#10131acc',6],['#ffffff',2.5]]){g.strokeStyle=c;g.lineWidth=w;g.lineCap='round';g.beginPath();for(const [u,v] of[[0,-1],[1,0],[0,1],[-1,0]]){g.moveTo(u*8,v*8);g.lineTo(u*24,v*24)}g.stroke()}g.restore()}
  if(new URLSearchParams(location.search).has('entrances')){
   g.fillStyle='#35ffdb';g.strokeStyle='#13182a';g.lineWidth=2
   for(const {position:[a,,b],facing:[u,v],type} of entrances(Z)){
    const px=X(a),py=Y(b)
    g.beginPath();g.arc(px,py,4,0,Math.PI*2);g.fill();g.stroke()
    g.beginPath();g.moveTo(px,py);g.lineTo(px+10*u,py+10*v);g.stroke()
    if(s>2){g.font='bold 12px system-ui';g.strokeText(type,px,py-12);g.fillText(type,px,py-12)}
   }
  }
 }
 const at=e=>[e.clientX,e.clientY]
 // The pin. A tap on the pin itself, Delete, X on a controller or the button takes it away again.
 function say(){
  const {pin,way,s:gone}=guide(Z),line=goal.firstChild;goal.classList.toggle('set',!!pin);line.replaceChildren()
  if(aim){const b=document.createElement('b');b.textContent=ahead?metres(ahead.len+ahead.off):'';line.append(b,aim===2?' A sets the pin here':' Enter sets the pin here');return}
  if(!pin){line.textContent=matchMedia('(pointer:coarse)').matches?'Tap a place to set a pin':'Click a place to set a pin';return}
  const b=document.createElement('b');b.textContent=pin.name||'Pin';line.append(b,way?' '+metres(Math.max(0,way.len-gone)+way.off)+' along the roads':'')
 }
 function mark(px,py){
  const wx=x+(px-W/2)/s,wz=z+(py-H/2)/s,[a,b,c,d]=Z.box,out=25/s;if(wx<a-out||wx>c+out||wz<b-out||wz>d+out)return
  const G=guide(Z),p=G.pin;if(p&&!aim&&Math.hypot(W/2+(p.x-x)*s-px,H/2+(p.z-z)*s-24-py)<19)G.clear()
  else{const [d2,n]=(Z.names||[]).map(n=>[Math.hypot(n.x-wx,n.z-wz),n]).sort((a,b)=>a[0]-b[0])[0]||[1e9];G.set(wx,wz,car,d2<Math.max(26,20/s)?n.e:'')}
  say();ask()
 }
 function unpin(){guide(Z).clear();say();ask()}
 cv.onpointerdown=e=>{if(e.button)return;cv.setPointerCapture(e.pointerId);fingers.set(e.pointerId,at(e));tap=fingers.size===1?{x:e.clientX,y:e.clientY,t:e.timeStamp}:null;if(aim&&Z){aim=0;say();ask()}}
 cv.onpointermove=e=>{
  const old=fingers.get(e.pointerId);if(!old||!Z)return
  if(tap&&Math.hypot(e.clientX-tap.x,e.clientY-tap.y)>9)tap=null
  const now=at(e),other=[...fingers].find(([i])=>i!==e.pointerId)?.[1];fingers.set(e.pointerId,now)
  if(!other){x-=(now[0]-old[0])/s;z-=(now[1]-old[1])/s;return hold()}
  const mid=p=>[(p[0]+other[0])/2,(p[1]+other[1])/2],far=p=>Math.max(20,Math.hypot(p[0]-other[0],p[1]-other[1])),a=mid(old),b=mid(now)
  x-=(b[0]-a[0])/s;z-=(b[1]-a[1])/s;look(far(now)/far(old),...b)
 }
 cv.onpointercancel=cv.onlostpointercapture=e=>{tap=null;if(fingers.delete(e.pointerId)&&Z)settle()}
 cv.onpointerup=e=>{
  const t=tap,first=e.timeStamp-tapped.t>450||Math.hypot(e.clientX-tapped.x,e.clientY-tapped.y)>30;cv.onlostpointercapture(e);if(!t||!Z||e.timeStamp-t.t>600)return
  tapped={x:e.clientX,y:e.clientY,t:e.timeStamp};if(first){before=guide(Z).pin;mark(t.x,t.y)}      // the second tap of two only zooms
 }
 cv.onwheel=e=>{e.preventDefault();if(Z)look(Math.exp(-clamp(e.deltaY*(e.deltaMode?30:1),-240,240)*.0022),e.clientX,e.clientY)}
 cv.ondblclick=e=>{if(!Z)return;const G=guide(Z);if(before)G.set(before.x,before.z,car,before.name);else G.clear();say();look(1.8,e.clientX,e.clientY)}
 const me=()=>{x=car.x;z=car.z;s=Math.max(s,Math.min(most,1.6));hold()}
 box.onclick=e=>{const d=e.target.closest('[data-do]')?.dataset.do;if(d==='close')box.close();else if(!Z)return;else if(d==='off')unpin();else if(d==='in')look(1.5);else if(d==='out')look(1/1.5);else if(d==='me')me()}
 box.onkeydown=e=>{
  if(e.code==='KeyM'&&!e.repeat){e.preventDefault();return box.close()}
  const k={ArrowLeft:[-60,0],ArrowRight:[60,0],ArrowUp:[0,-60],ArrowDown:[0,60]}[e.code];if(!Z)return
  if(k){e.preventDefault();sight(1);steer(k[0]*.6,k[1]*.6)}else if(e.code==='Enter'&&aim&&document.activeElement===cv)mark(cx0,cy0);else if(e.code==='Delete'||e.code==='Backspace')unpin();else if(e.key==='+'||e.key==='=')look(1.4);else if(e.key==='-')look(1/1.4)
 }
 box.onclose=()=>{clearTimeout(rest);fingers.clear();sharp=null;cv.width=cv.height=1;W=1;closed()}
 addEventListener('resize',()=>{if(box.open)fit()})
 return {box,get view(){return {x,z,s,least,sharp:!!sharp,W,H}},
  // The left stick or the D-pad moves the sight, the right stick the map, the triggers zoom, A (or a press on the left stick) sets the pin under the sight, X takes it away.
  // The button that opened the map has to be let go first.
  pad(c,p,tap=()=>false){
   const now=performance.now(),dt=Math.min(.05,Math.max(0,(now-lately)/1000));lately=now
   if(!box.open||!Z)return;if(held){held=p.some(Boolean);return}
   const soft=v=>{const a=Math.abs(v||0);return a<.16?0:Math.sign(v)*((a-.16)/.84)**1.5}
   if(p.some(Boolean)||soft(c.axes[0])||soft(c.axes[1]))sight(2)
   if(tap(0)||tap(10))mark(cx0,cy0);else if(tap(2))unpin()
   const ax=soft(c.axes[0])+(Number(!!p[15])-Number(!!p[14]))*.6,ay=soft(c.axes[1])+(Number(!!p[13])-Number(!!p[12]))*.6,k=Number(!!p[7])-Number(!!p[6]),fast=Math.min(900,Math.max(420,W*.62))
   if(ax||ay)steer(ax*fast*dt,ay*fast*dt)
   const rx=soft(c.axes[2]),ry=soft(c.axes[3]);if(rx||ry){x+=rx*fast*dt/s;z+=ry*fast*dt/s;hold();if(aim){bound();reckon()}}
   if(k&&aim){look(1+k*1.6*dt,cx0,cy0);bound();reckon()}
  },
  open(who){car=who;aim=0;ahead=null;held=true;box.showModal();cv.focus();zoneData().then(d=>{Z=d;if(!box.open)return;W=1;x=car.x;z=car.z;fit();say()}).catch(e=>{console.warn('city map',e);box.close()})}}
}
