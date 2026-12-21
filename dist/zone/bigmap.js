import {entrances} from './entrances.js'
// The full map of the zone. It opens over a paused game and is drawn only when something on it moves; while driving it does not exist.
// Moving and zooming slide the picture the small map already has; when the fingers rest, the visible part is drawn once more, sharp.
import {zoneData} from './data.js'
import {whole,sheet} from './minimap.js'
const icon=n=>`<svg class="i" aria-hidden="true"><use href="icons/ui.svg#${n}"/></svg>`
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v))
export function bigMap({small=()=>false,closed}){
 const box=document.createElement('dialog');box.id='cityMap';box.setAttribute('aria-label','City map')
 box.innerHTML=`<canvas tabindex="-1"></canvas><h2>Shibuya</h2><button class="icon" data-do="close" aria-label="Close map" title="Close map">${icon('close')}</button><div class="mapTools"><button class="icon" data-do="in" aria-label="Zoom in" title="Zoom in">${icon('plus')}</button><button class="icon" data-do="out" aria-label="Zoom out" title="Zoom out">${icon('minus')}</button><button class="icon" data-do="me" aria-label="Show my car" title="Show my car"><i></i></button></div><small>© OpenStreetMap contributors</small>`
 document.body.append(box)
 const cv=box.querySelector('canvas'),g=cv.getContext('2d'),fingers=new Map
 let Z=null,car=null,x=0,z=0,s=1,least=.3,most=7,W=1,H=1,dpr=1,sharp=null,asked=0,rest=0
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
  const X=v=>W/2+(v-x)*s,Y=v=>H/2+(v-z)*s,m=whole(Z,small()?1.1:1.6)
  g.setTransform(dpr,0,0,dpr,0,0);g.fillStyle='#0c0f16';g.fillRect(0,0,W,H);g.imageSmoothingQuality='high'
  for(const q of[m,sharp])if(q)g.drawImage(q.c,X(q.ox),Y(q.oz),q.c.width/q.ppm*s,q.c.height/q.ppm*s)
  // Names: the important ones first, each only where it covers no other. The markers' places are kept free.
  const used=[],free=r=>used.every(u=>r[2]<u[0]||r[0]>u[2]||r[3]<u[1]||r[1]>u[3]),home=Z.garage||[Z.spots?.cross?.[0]||0,Z.spots?.cross?.[1]||0]
  const cx=X(car.x),cy=Y(car.z),hx=clamp(X(home[0]),24,W-24),hy=clamp(Y(home[1]),24,H-24);used.push([cx-15,cy-15,cx+15,cy+15],[hx-14,hy-14,hx+14,hy+14],[W-74,0,W,H],[0,0,150,58])
  g.textAlign='center';g.textBaseline='middle';g.lineJoin='round'
  for(const n of Z.names||[]){
   if(n.p>(s>1.15?3:s>.75?2:1))continue
   const big=n.p===0,a=big?15:13,b=big?13:12;g.font=`700 ${a}px system-ui,sans-serif`;const w=Math.max(g.measureText(n.t).width,n.e.length*b*.56)/2+5
   for(const dy of big?[0,-27,27]:[0,-13,13]){const px=X(n.x),py=Y(n.z)+dy,r=[px-w,py-17,px+w,py+17];if(r[2]<0||r[0]>W||r[3]<0||r[1]>H)break;if(!free(r))continue
    used.push(r);g.strokeStyle='#0b0e15e0';g.lineWidth=4;g.fillStyle=big?'#ffe08a':'#ffffff';g.strokeText(n.t,px,py-7);g.fillText(n.t,px,py-7);g.font=`600 ${b}px system-ui,sans-serif`;g.fillStyle=big?'#ffeec0':'#dfe5f0';g.strokeText(n.e,px,py+8);g.fillText(n.e,px,py+8);break}
  }
  g.save();g.translate(hx,hy);g.fillStyle='#d4ff36';g.strokeStyle='#10131a';g.lineWidth=2;g.beginPath();g.roundRect(-11,-11,22,22,5);g.fill();g.stroke();g.fillStyle='#10131a';g.font='900 15px system-ui,sans-serif';g.fillText('G',0,1);g.restore()
  g.save();g.translate(cx,cy);g.fillStyle='#d4ff3630';g.beginPath();g.arc(0,0,22,0,7);g.fill();g.rotate(car.a);g.fillStyle='#d4ff36';g.strokeStyle='#10131a';g.lineWidth=2.5;g.beginPath();g.moveTo(0,-15);g.lineTo(11,11);g.lineTo(0,6);g.lineTo(-11,11);g.closePath();g.fill();g.stroke();g.restore()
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
 cv.onpointerdown=e=>{if(e.button)return;cv.setPointerCapture(e.pointerId);fingers.set(e.pointerId,at(e))}
 cv.onpointermove=e=>{
  const old=fingers.get(e.pointerId);if(!old||!Z)return
  const now=at(e),other=[...fingers].find(([i])=>i!==e.pointerId)?.[1];fingers.set(e.pointerId,now)
  if(!other){x-=(now[0]-old[0])/s;z-=(now[1]-old[1])/s;return hold()}
  const mid=p=>[(p[0]+other[0])/2,(p[1]+other[1])/2],far=p=>Math.max(20,Math.hypot(p[0]-other[0],p[1]-other[1])),a=mid(old),b=mid(now)
  x-=(b[0]-a[0])/s;z-=(b[1]-a[1])/s;look(far(now)/far(old),...b)
 }
 cv.onpointerup=cv.onpointercancel=cv.onlostpointercapture=e=>{if(fingers.delete(e.pointerId)&&Z)settle()}
 cv.onwheel=e=>{e.preventDefault();if(Z)look(Math.exp(-clamp(e.deltaY*(e.deltaMode?30:1),-240,240)*.0022),e.clientX,e.clientY)}
 cv.ondblclick=e=>{if(Z)look(1.8,e.clientX,e.clientY)}
 const me=()=>{x=car.x;z=car.z;s=Math.max(s,Math.min(most,1.6));hold()}
 box.onclick=e=>{const d=e.target.closest('[data-do]')?.dataset.do;if(d==='close')box.close();else if(!Z)return;else if(d==='in')look(1.5);else if(d==='out')look(1/1.5);else if(d==='me')me()}
 box.onkeydown=e=>{
  if(e.code==='KeyM'&&!e.repeat){e.preventDefault();return box.close()}
  const k={ArrowLeft:[-60,0],ArrowRight:[60,0],ArrowUp:[0,-60],ArrowDown:[0,60]}[e.code];if(!Z)return
  if(k){e.preventDefault();x+=k[0]/s;z+=k[1]/s;hold()}else if(e.key==='+'||e.key==='=')look(1.4);else if(e.key==='-')look(1/1.4)
 }
 box.onclose=()=>{clearTimeout(rest);fingers.clear();sharp=null;cv.width=cv.height=1;W=1;closed()}
 addEventListener('resize',()=>{if(box.open)fit()})
 return {box,get view(){return {x,z,s,least,sharp:!!sharp,W,H}},
  // The left stick or the D-pad moves, the triggers zoom.
  pad(c,p,dt=1/60){if(!box.open||!Z)return;const ax=(c.axes[0]||0)+Number(!!p[15])-Number(!!p[14]),ay=(c.axes[1]||0)+Number(!!p[13])-Number(!!p[12]),k=Number(!!p[7])-Number(!!p[6]);if(Math.abs(ax)>.15||Math.abs(ay)>.15){x+=ax*700*dt/s;z+=ay*700*dt/s;hold()}if(k)look(1+k*1.6*dt)},
  open(who){car=who;box.showModal();cv.focus();zoneData().then(d=>{Z=d;if(!box.open)return;W=1;x=car.x;z=car.z;fit()}).catch(e=>{console.warn('city map',e);box.close()})}}
}
