// The city's map in the HUD: drawn once from the zone's own OpenStreetMap data, then turned under the car every frame.
// North-up picture of the whole zone -> a round window that follows the car and keeps its nose pointing up.
import {zoneData} from './data.js'
import {guide} from './route.js'
const ROAD={motorway:['#f2a23a','#7a4a10',1],trunk:['#f7d368','#7d6420',1],primary:['#f7e08e','#7d6c2c',1],secondary:['#ffffff','#5d6470',1],tertiary:['#f1f3f6','#5d6470',1],minor:['#cfd4dc','#4a505c',.9],service:['#a9afb9','#3f4550',.7],ped:['#d9c7a3','#00000000',.8]}
const ORDER=['ped','service','minor','tertiary','secondary','primary','trunk','motorway']
let made=null
const PAD=70
function paint(Z,ppm){
 const [x0,z0,x1,z1]=Z.box,w=Math.ceil((x1-x0+PAD*2)*ppm),h=Math.ceil((z1-z0+PAD*2)*ppm),c=document.createElement('canvas');c.width=w;c.height=h
 return sheet(Z,c,ppm,x0-PAD,z0-PAD)
}
// Draws the part of the zone that falls on the canvas, whose top left corner is at (ox, oz) in metres, ppm pixels to the metre.
export function sheet(Z,c,ppm,ox,oz){
 const [x0,z0,x1,z1]=Z.box,w=c.width,h=c.height
 const g=c.getContext('2d'),X=x=>(x-ox)*ppm,Y=z=>(z-oz)*ppm
 const seen=(r,k=1)=>{let a=r.bb;if(!a){a=[1e9,1e9,-1e9,-1e9];for(const p of r.c){a[0]=Math.min(a[0],p[0]*k);a[1]=Math.min(a[1],p[1]*k);a[2]=Math.max(a[2],p[0]*k);a[3]=Math.max(a[3],p[1]*k)}r.bb=a}return X(a[2]+15)>0&&X(a[0]-15)<w&&Y(a[3]+15)>0&&Y(a[1]-15)<h}
 const line=(pts,k=1)=>{g.beginPath();pts.forEach((p,i)=>i?g.lineTo(X(p[0]*k),Y(p[1]*k)):g.moveTo(X(p[0]*k),Y(p[1]*k)))}
 // Outside the zone: nothing to drive on.
 g.fillStyle='#0c0f16';g.fillRect(0,0,w,h)
 g.fillStyle='#252a34';g.fillRect(X(x0),Y(z0),(x1-x0)*ppm,(z1-z0)*ppm)
 g.save();g.beginPath();g.rect(X(x0),Y(z0),(x1-x0)*ppm,(z1-z0)*ppm);g.clip()
 for(const p of Z.green||[]){line(p.c);g.closePath();g.fillStyle='#2f5a3a';g.fill()}
 // Water: closed shapes are filled, a river given as a line is drawn as a band. Covered stretches (layer below 0) stay hidden.
 for(const p of Z.waterp||[]){if(p.ly<0)continue;const c=p.c,shut=c.length>3&&Math.hypot(c[0][0]-c.at(-1)[0],c[0][1]-c.at(-1)[1])<1;line(c);if(shut){g.closePath();g.fillStyle='#2b5f8e';g.fill()}else{g.strokeStyle='#2b5f8e';g.lineWidth=Math.max(2,(p.w||8)*ppm);g.stroke()}}
 // Building blocks
 g.fillStyle='#3d4452';g.strokeStyle='#525a6a';g.lineWidth=Math.max(.5,ppm*.35)
 for(const b of Z.buildings){if(b.far)continue;for(const r of b.rings){if(!seen(r,.01))continue;line(r.c,.01);g.closePath();g.fill();g.stroke()}}
 g.lineCap='round';g.lineJoin='round'
 // Railways: a dark bed with sleepers
 for(const r of Z.rail||[]){line(r.c);g.strokeStyle='#161a22';g.lineWidth=Math.max(2,5*ppm);g.setLineDash([]);g.stroke();g.strokeStyle='#8b93a2';g.lineWidth=Math.max(1,1.4*ppm);g.setLineDash([4*ppm,3*ppm]);g.stroke();g.setLineDash([])}
 // Roads on the ground first, casing under fill, small classes under big ones; then what flies above them.
 const net=(Z.net||[]).filter(r=>seen(r)),wide=r=>Math.max(r.k==='ped'?1.2:1.6,r.w*ppm*ROAD[r.k][2])
 for(const up of[0,1]){
  const set=net.filter(r=>(r.ly>0)==!!up)
  for(const k of ORDER)for(const r of set){if(r.k!==k||k==='ped')continue;line(r.c);g.strokeStyle=up?'#20242c':ROAD[k][1];g.lineWidth=wide(r)+Math.max(1.5,ppm*1.6);g.stroke()}
  for(const k of ORDER)for(const r of set){if(r.k!==k)continue;line(r.c);g.strokeStyle=ROAD[k][0];g.lineWidth=wide(r);if(k==='ped')g.setLineDash([2.5*ppm,2.5*ppm]);g.stroke();g.setLineDash([])}
 }
 g.restore()
 // The edge of the zone
 g.strokeStyle='#ff5a4e';g.lineWidth=Math.max(2,ppm*2.5);g.setLineDash([9*ppm,6*ppm]);g.strokeRect(X(x0),Y(z0),(x1-x0)*ppm,(z1-z0)*ppm);g.setLineDash([])
 return {c,X,Y,ppm}
}
// The route: a blue band with a dark edge. from: metres of it that are driven already; w: width in the units of the canvas. The caller has set the scale to metres.
const lines=new WeakMap
export function wayLine(g,way,from,w){
 let k=1;while(k<way.p.length-1&&way.S[k]<=from)k++
 let l=lines.get(way);if(l?.k!==k){l={k,rest:new Path2D()};way.p.slice(k).forEach((q,i)=>i?l.rest.lineTo(q[0],q[1]):l.rest.moveTo(q[0],q[1]));lines.set(way,l)}
 const a=way.p[k-1],b=way.p[k],f=Math.max(0,Math.min(1,(from-way.S[k-1])/(way.S[k]-way.S[k-1]||1)))
 g.beginPath();g.moveTo(a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f);g.lineTo(b[0],b[1])
 g.lineCap=g.lineJoin='round';for(const [c,t] of[['#08152b',1.6],['#37a2ff',1]]){g.strokeStyle=c;g.lineWidth=w*t;g.stroke();if(k<way.p.length-1)g.stroke(l.rest)}
}
// The pin stands on its tip at (0, 0), h high.
export function pinMark(g,h=30){
 const r=h*.36;g.beginPath();g.moveTo(0,0);g.bezierCurveTo(-h*.12,-h*.22,-r,-h*.4,-r,-h+r);g.arc(0,-h+r,r,Math.PI,0);g.bezierCurveTo(r,-h*.4,h*.12,-h*.22,0,0);g.closePath()
 g.fillStyle='#ff3b45';g.strokeStyle='#10131a';g.lineWidth=h*.085;g.lineJoin='round';g.stroke();g.fill();g.beginPath();g.arc(0,-h+r,r*.42,0,7);g.fillStyle='#fff';g.fill()
}
// The whole zone as one picture, painted once and shared by the small map and the full one.
export const whole=(Z,ppm=1.6)=>made?.Z===Z?made:made={Z,ox:Z.box[0]-PAD,oz:Z.box[1]-PAD,...paint(Z,ppm)}
// reach: metres from the car to the rim of the window.
export function cityMap(Z,{ppm=1.6,reach=150}={}){
 const m=whole(Z,ppm),G=guide(Z),home=Z.garage||[Z.spots?.cross?.[0]||0,Z.spots?.cross?.[1]||0]
 return function draw(canvas,car){
  const tell=G.follow(car)
  const g=canvas.getContext('2d'),w=canvas.width,h=canvas.height,k=w/2/reach,s=Math.sin(-car.a),c=Math.cos(-car.a)
  g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,w,h)
  g.save();g.beginPath();g.arc(w/2,h/2,w/2,0,7);g.clip()
  g.fillStyle='#0c0f16';g.fillRect(0,0,w,h)
  // The car sits a little below the middle, so more of the road ahead shows.
  const cy=h*.6
  g.translate(w/2,cy);g.rotate(-car.a);g.scale(k/m.ppm,k/m.ppm);g.translate(-m.X(car.x),-m.Y(car.z))
  g.imageSmoothingQuality='high';g.drawImage(m.c,0,0)
  if(G.way){g.scale(m.ppm,m.ppm);g.translate(-m.ox,-m.oz);wayLine(g,G.way,G.s,10/k)}
  g.restore()
  // Markers keep their size and stay upright. Outside the window they wait on the rim.
  const mark=(x,z,fn)=>{let dx=(x-car.x)*k,dy=(z-car.z)*k,px=dx*c-dy*s,py=dx*s+dy*c+(cy-h/2);const d=Math.hypot(px,py),lim=w/2-15;if(d>lim){px*=lim/d;py*=lim/d}g.save();g.translate(w/2+px,h/2+py);fn(d>lim);g.restore()}
  mark(home[0],home[1],far=>{g.globalAlpha=far?.8:1;g.fillStyle='#d4ff36';g.strokeStyle='#10131a';g.lineWidth=2.5;g.beginPath();g.roundRect(-11,-11,22,22,5);g.fill();g.stroke();g.fillStyle='#10131a';g.font='900 16px system-ui,sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText('G',0,1)})
  if(G.pin)mark(G.pin.x,G.pin.z,far=>{g.translate(0,far?12:0);pinMark(g,far?27:36)})
  // North
  mark(car.x,car.z-1e5,()=>{g.fillStyle='#ffffff';g.strokeStyle='#10131a';g.lineWidth=3;g.font='900 17px system-ui,sans-serif';g.textAlign='center';g.textBaseline='middle';g.strokeText('N',0,1);g.fillText('N',0,1)})
  // The car
  g.save();g.translate(w/2,cy);g.fillStyle='#d4ff36';g.strokeStyle='#181322';g.lineWidth=3;g.beginPath();g.moveTo(0,-17);g.lineTo(12,12);g.lineTo(0,7);g.lineTo(-12,12);g.closePath();g.fill();g.stroke();g.restore()
  return tell
 }
}
// For the HUD: the first call fetches the zone (it is already in memory while the city runs) and paints the map. Gives back what the route has to say (route.js, follow).
let draw=null,wait=null
export function cityHud(canvas,car,small=false){
 if(draw)return draw(canvas,car)
 wait??=zoneData().then(Z=>{draw=cityMap(Z,{ppm:small?1.1:1.6})}).catch(e=>console.warn('city map',e))
}
