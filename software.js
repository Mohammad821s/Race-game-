import {course} from './tour.js'
import {day,icons,decals,slices,stripe} from './art.js'
import {barriers,panel,bottles} from './circuit.js'
import {bottleReady} from './track.js'
import {useRenderer} from './packed.js'
const cans=[]
// Only when this fallback really draws: it takes a second on a slow phone.
const drawCans=()=>bottleReady.then(model=>{
 const obj=model.clone()
 obj.scale.setScalar(1.53);obj.position.y=.63;obj.updateMatrixWorld()
 const draw=bake(obj)
 for(let j=0;j<8;j++){
  let c=canvas(420,214)
  c.getContext('2d').putImageData(new ImageData(draw(j*Math.PI/16,420,214,.05),420,214),0,0)
  cans.push(c)
 }
})
import {canvas,sky,palm,wall,glow,fade} from './art.js'
import {bake} from './raster.js'
import {at,length,buildings,points,step,road,wrap} from './circuit.js'
const tar=new Image();tar.src='asphalt_02_diff_1k.jpg'
function sprite(car,angle,w,h,elev){
 const c=canvas(w,h);car.render??=bake(car.obj)
 c.getContext('2d').putImageData(new ImageData(car.render(angle,w,h,elev),w,h),0,0)
 return c
}
export function software(el){
 useRenderer(null);drawCans()
 let g=el.getContext('2d'),yaw=0,asphalt
 function size(w,h){
  if(w!==el.width||h!==el.height){el.width=w;el.height=h}
  g.clearRect(0,0,w,h)
 }
 function showroom(car,angle,w,h,moving){
  size(w,h)
  const scale=Math.min(moving?.53:1.45,(moving?510:2100)/w)
  const pic=sprite(car,angle,Math.ceil(w*scale),Math.ceil(h*scale),.218)
  const span=Math.min(w/5.95,h/2.94)
  glow(g,w/2,h/2+span*.7,span*(1.66+Math.abs(Math.sin(angle))),'#040212f8',span*.62)
  g.save();g.translate(0,h+span*1.46);g.scale(1,-1);g.globalAlpha=.10;g.drawImage(pic,0,0,w,h);g.restore()
  g.drawImage(pic,0,0,w,h)
 }
 function lineup(all){
  yaw=all[0].a
  for(let b of all){
   b.pic=sprite(b.car,0,b.i?520:950,b.i?448:815,.267)
   delete b.car.render;delete b.car.angles
  }
 }
 function drive(all,dt,w,h,film,profile,view=0){
  size(w,h)
  const b=all[0]
  yaw+=wrap(b.a-yaw)*(1-Math.exp(-dt*7))
  const heading=film?film.side*[2.62,1.57,.67][film.shot]:yaw+view
  const zoom=film?0:b.zoom??0
  const s=Math.sin(heading),c=Math.cos(heading),f=h*(.99-(film?Math.max(0,b.v):b.cameraSpeed??0)*.0016-zoom*.044),horizon=h*(film?.shot===2?.15:film?.34:.359),back=film?(w<h?13:8)+film.u*1.35:(w/h<1?10:7.55)+zoom*1.06
  const P=(x,z,y=0)=>{
   let a=x-b.x,d=z-b.z,depth=back+a*s-d*c,k=f/Math.max(.1,depth)
   return [w/2+(a*c+d*s)*k,horizon+((film?[1.7,1.95,4.3][film.shot]:3.05)-y)*k,depth,k]
  }
  const poly=(col,...p)=>{
   g.fillStyle=col;g.beginPath();for(let q of p)g.lineTo(q[0],q[1]);g.closePath();g.fill()
  }
  let skyW=Math.max(w*1.4,h*4.1),left=w*.5-skyW*(.5+heading/(Math.PI*2)%1)
  for(let j=-1;j<=1;j++)g.drawImage(sky,left+skyW*j,0,skyW+1,horizon+2)
  day?fade(g,horizon,h,'#88acc4','#577489','#51606d'):fade(g,horizon,h,'#3b344e','#212033','#121424');g.fillRect(0,horizon,w,h)
  const objects=[],vehicles=[],t=performance.now()*.001
  const mask=new Path2D()
  for(let j=0;j<130;j++){
   const y=horizon+(j/130)**2*h*.42
   g.fillStyle=j%3?day?'#fffed32e':'#b4bbdf1a':'#2f205733';g.fillRect(0,y,w,.4+j*.008)
  }
  for(let o of buildings){
   const [x,y,d,k]=P(o.x,o.z),H=k*o.height,W=H*1.23
   if(d<2||d>480||x+W<0||x-W>w)continue
   const pic=icons[o.type]?.[+day];if(!pic)continue
   objects.push({d,draw(){
    g.globalAlpha=Math.exp(-d*.0026);g.drawImage(pic,x-W*.5,y-H,W,H)
    g.save();g.translate(x,y);g.scale(1,-.68);g.globalAlpha*=day?.14:.32;g.drawImage(pic,-W*.5,-H,W,H);g.restore()
    g.globalAlpha=1
   }})
  }
  for(let i=0;i<length;i+=24)for(let sign of [-1,1]){
   let p=at(i+8,sign*15.8),[x,y,d,k]=P(p.x,p.z)
   if(d<1||d>320||x+k*5<0||x-k*5>w)continue
   objects.push({d,draw(){
    if(!['marina','summer'].includes(course.theme)){
     g.fillStyle=course.color;g.beginPath();g.arc(x,y-k*6,3*k,0,7);g.fill()
    }else g.drawImage(palm,x-k*4.9,y-k*13,k*9.75,k*13)
    g.fillStyle='#131124';g.fillRect(x,y-k*8,Math.max(.7,k*.14),k*8)
    g.fillStyle=day?'#292a35':'#e1d2af';g.fillRect(x-k,y-k*8,k*2,k*.16)
    if(!day)glow(g,x,y-k*8,k*1.9,'#ffb46663')
   }})
  }
  if(!asphalt&&tar.naturalWidth)asphalt=g.createPattern(tar,'repeat')
  for(let i=0;i<points.length;i++){
   const p=points[i],D=P(p.x,p.z)[2]
   if(D< -5||D>390||Math.hypot(p.x-b.x,p.z-b.z)>430)continue
   const L=(n,l)=>{let a=at((i+n)*step,l);return P(a.x,a.z)}
   const a=L(0,-12),u=L(1,-12),v=L(1,12),q=L(0,12)
   if(Math.max(a[0],u[0],v[0],q[0])<0||Math.min(a[0],u[0],v[0],q[0])>w)continue
   function band(x1,x2,color){poly(color,L(0,x1),L(1,x1),L(1,x2),L(0,x2))}
   objects.push({d:D+.8,draw(){
    mask.moveTo(a[0],a[1]);mask.lineTo(u[0],u[1]);mask.lineTo(v[0],v[1]);mask.lineTo(q[0],q[1]);mask.closePath()
    for(let j of [-1,1])band(j*12,j*19,day?'#938d85':'#333240')
    poly(day?'#595f6a':'#14152b',a,u,v,q);g.strokeStyle=day?'#59616b':'#171b31';g.stroke()
    if(asphalt&&profile?.reflection!==0){g.globalAlpha=.17;g.fillStyle=asphalt;g.fill();g.globalAlpha=1}
    for(let j of [-1,1]){
     band(j*11.45,j*11.68,'#fce5d3');band(j*11.9,j*12.7,i%2?'#dd375b':'#fff8f3')
     if(!(i%3))band(j*4,j*4+.15,'#f7efde')
    }
    if(i===0)for(let j=-12;j<12;j++)for(let k=0;k<2;k++)poly((j+k)%2?'white':'#171526',L(k*.23,j),L(k*.23,j+1),L((k+1)*.23,j+1),L((k+1)*.23,j))
   }})
  }
  if(decals.naturalWidth)for(const seg of barriers){
   if(!seg)continue
   for(const side of [-1,1]){
    const start=at(seg.d-panel*.5,side*12.23),end=at(seg.d+panel*.5,side*12.23)
    let A=P(start.x,start.z),B=P(end.x,end.z)
    if(Math.max(A[2],B[2])<.3||Math.min(A[2],B[2])>230||Math.min(A[0],B[0])>w||Math.max(A[0],B[0])<0)continue
    const style=stripe(seg,side),[sy,sh]=slices[style]
    if(style===2?seg.bend<0:A[0]>B[0])[A,B]=[B,A]
    const d=(A[2]+B[2])*.5
    vehicles.push({d,draw(){
     const n=Math.min(profile?.reflection===0?28:100,Math.max(4,Math.ceil(Math.abs(B[0]-A[0])/4)))
     for(let j=0;j<n;j++){
      const f=j/n,x=A[0]+(B[0]-A[0])*f,y=A[1]+(B[1]-A[1])*f,k=A[3]+(B[3]-A[3])*f
      const u=f*A[2]/Math.max(.01,(1-f)*B[2]+f*A[2])
      const width=(B[0]-A[0])/n
      if(x< -50||x>w+50||u<0||u>1)continue
      g.drawImage(decals,Math.min(2169,u*2172),sy,Math.min(2172/n,2172-u*2172),sh,x,y-1.21*k,width+Math.sign(width),1.24*k)
     }
    }})
   }
  }
  if(cans.length)for(const p of bottles){
   if(b.picked[p.i]>0)continue
   const [x,y,d,k]=P(p.x,p.z,1.46+.2*Math.sin(p.i+3*t))
   if(d<1||d>225||x< -3*k||x>w+3*k)continue
   vehicles.push({d,draw(){
    glow(g,x,y,1.26*k,'#0be6ffc7',k*1.64)
    g.drawImage(cans[Math.floor(t*8)%8],x-2*k,y-k,4*k,2*k)
    g.strokeStyle='#64efff';g.lineWidth=Math.max(1,k*.046);g.beginPath();g.ellipse(x,horizon+2.99*k,.86*k,2.4*k/d,0,0,7);g.stroke()
   }})
  }
  for(const a of all){
   if(a.time&&a.i)continue
   const [x,y,d,k]=P(a.x,a.z)
   if(d<1||d>290)continue
   vehicles.push({d:a.i?d-2.6:-99,draw(){
    let pic=a.pic
    if(film){
     const key=film.shot+':'+film.side
     a.car.angles??={}
     pic=a.car.angles[key]??=sprite(a.car,-heading,a.i?400:820,a.i?260:530,[.12,.17,.47][film.shot])
    }
    if(!film&&!a.i&&Math.abs(wrap(view))>.18){
     const step=Math.PI/6
     const angle=Math.round(wrap(view)/step)*step
     const key=Math.abs(angle)===Math.PI?'rear':'orbit:'+angle
     a.car.angles??={}
     pic=a.car.angles[key]??=sprite(a.car,-angle,480,408,.267)
    }
    const W=k*5.95,H=W*pic.height/pic.width
    g.save();g.translate(x,y);g.rotate(-a.steer*.025)
    glow(g,0,0,k*1.82,'#070716',k*.68)
    g.globalAlpha=.17;g.scale(1,-.68);g.drawImage(pic,-W/2,-H*.74,W,H);g.scale(1,-1/.68);g.globalAlpha=1
    if((!film&&Math.abs(wrap(view))<1.1)||film?.shot===2)for(let sign of [-1,1])glow(g,sign*k*.7,k*.62,k*.64,a.brake?'#ff0923':'#fa003a9a',k*1.15)
    g.globalAlpha=a.i||film?Number(!!a.boost):zoom
    if(g.globalAlpha>.01)glow(g,0,k*.64,k*.68,'#36dfff',k)
    g.globalAlpha=1
    g.drawImage(pic,-W/2,-H*.74,W,H)
    g.restore()
   }})
  }
  objects.sort((a,b)=>b.d-a.d)
  for(const o of objects)o.draw()
  if(profile?.reflection!==0){
  g.save();g.clip(mask)
  g.translate(0,horizon*2);g.scale(1,-1)
  g.globalAlpha=day?.115:.28;g.drawImage(el,0,0,w,horizon,0,0,w,horizon)
  g.globalAlpha=day?.04:.09;g.drawImage(el,0,0,w,horizon,3,5,w,horizon)
  g.restore()
  }
  const gate=P(0,-26,7)
  if(!film&&gate[2]>1&&gate[2]<210){
   const [x,y,d,k]=gate;g.fillStyle='#19172b'
   for(let a of [-13,13])g.fillRect(x+k*a,y,k*.44,7.2*k)
   g.fillRect(x-13*k,y-2.1*k,k*26,2.2*k)
   g.fillStyle='#d4ff36';g.textAlign='center';g.font='italic 900 '+1.46*k+'px Arial';g.fillText(course.name.toUpperCase(),x,y-.49*k)
  }
  for(const o of vehicles.sort((a,b)=>b.d-a.d))o.draw()
  glow(g,w*.56,horizon,h*.46,'#bb58b01c')
 }
 return {showroom,lineup,drive}
}
