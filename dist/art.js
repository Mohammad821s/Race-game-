import {unpack} from './river/world.js'
import {towers} from './circuit.js'
import {day,changeLight} from './mode.js';export {day}
export const decals=new Image();decals.src='sponsor.png'
export const slices=[[3,204],[214,261],[486,233]]
export function stripe(b,side){return side*b.bend<-.18&&Math.floor(b.d/11)%3===0?2:b.style}
export function lighting(v,s=false){changeLight(v,s);skyArt()}
export const icons=[],meshes=[]
export const cityReady=Promise.allSettled(towers.map(async (name,i)=>{
 icons[i]=[]
 for(let light of [0,1]){
  const im=new Image()
  im.onload=()=>{icons[i][light]=im;window.dispatchEvent(new Event('resize'))}
  im.src='river/'+name+light+'.webp'
 }
 meshes[i]=await unpack(name)
}))
export function canvas(w,h){let c=document.createElement('canvas');c.width=w;c.height=h;return c}
export function seed(n){return ()=>((n=n*16807%2147483647)/2147483647)}
export function glow(g,x,y,r,c,h=r){
 g.save();g.translate(x,y);g.scale(1,h/r)
 const a=g.createRadialGradient(0,0,0,0,0,r);a.addColorStop(0,c);a.addColorStop(1,'transparent')
 g.fillStyle=a;g.fillRect(-r,-r,2*r,2*r);g.restore()
}
export function fade(g,y,h,...colors){
 const a=g.createLinearGradient(0,y,0,h);colors.forEach((c,i)=>a.addColorStop(i/(colors.length-1),c));g.fillStyle=a
}
export const sky=canvas(3072,768),palm=canvas(440,720),wall=canvas(512,768)
const photo=new Image();photo.src='river/sky.jpg'
export function skyArt(){
 let g=sky.getContext('2d'),r=seed(55)
 day?fade(g,0,768,'#327cc3','#75b7ea','#c0e1ee','#ffedcf'):fade(g,0,768,'#020719','#0a1437','#221c4b','#553053','#b45b60');g.fillRect(0,0,3072,768)
 if(photo.naturalWidth){g.globalCompositeOperation='soft-light';g.globalAlpha=day?.95:.52;g.drawImage(photo,0,0,3072,910);g.globalAlpha=1;g.globalCompositeOperation='source-over'}
 let y=day?375:544
 glow(g,1660,y,day?360:205,day?'#fff4c7':'#a9caff80',195);g.fillStyle=day?'#fff9e5':'#d7e6ff';g.beginPath();g.arc(1660,y,day?54:32,0,7);g.fill()
 if(!day)for(let j=0;j<300;j++){g.fillStyle='#b9dbff9a';g.fillRect(r()*3072,r()*530,r()*2,1)}
 for(let j=0;j<3;j++){
  g.fillStyle=day?['#98b7c7','#7596af','#597786'][j]:['#813c6f99','#492951cb','#201437'][j];g.beginPath();g.moveTo(0,770)
  for(let i=0;i<=3100;i+=20)g.lineTo(i,733+j*14+Math.sin(i*.013+j)*16-r()*13)
  g.lineTo(3100,770);g.fill()
 }
 for(let i=0;i<85;i++){
  let x=r()*3072,h=8+68*r()**3
  if(Math.abs(x-1710)<183)continue
  g.fillStyle=day?'#536a84':'#17172d';g.fillRect(x,769-h,27,h)
  if(day)continue;g.fillStyle='#ffb976';for(let y=0;y<h-5;y+=6)if(r()>.5)g.fillRect(x+3,770-h+y,10*r(),2)
 }
}
skyArt();photo.onload=()=>{skyArt();window.dispatchEvent(new Event('resize'))}
{
 const r=seed(456),tree=new Image()
 tree.onload=()=>{
  palm.getContext('2d').drawImage(tree,0,0,440,720)
  window.dispatchEvent(new Event('resize'))
 }
 tree.src='date-palm.webp'
 const a=wall.getContext('2d')
 a.fillStyle='#191831';a.fillRect(0,0,512,768)
 for(let y=0;y<768;y+=64){
  for(let x=0;x<512;x+=32){
   const c=r();a.fillStyle=c>.78?'#ffcd93':c>.62?'#a4cfff':c>.48?'#62456c':'#292340'
   a.fillRect(x+2,y+4,29,46);a.fillStyle='#100b242e';a.fillRect(x+3,y+4,12,46)
  }
  a.fillStyle=y%192===0?'#ffd8b8':'#777389';a.fillRect(0,y+55,512,3)
 }
}
export function marina(c){
 const w=c.width,h=c.height,g=c.getContext('2d'),mobile=h>w,r=seed(47),y=h*(mobile?.41:.48)
 g.drawImage(sky,1710-Math.min(2500,768*w/y)*.64,0,Math.min(2500,768*w/y),768,0,0,w,y)
 day?fade(g,y,h,'#6dacc6','#577a8b','#244259'):fade(g,y,h,'#503658','#24213e','#111322','#070713');g.fillRect(0,y,w,h-y)
 for(let j=0;j<620;j++){
  g.fillStyle=r()>.52?'#ffad7844':'#27193955';g.fillRect(w*r(),y+r()*h*.065,w*r()*.13,1)
 }
 for(let [i,x0,h0] of [[1,.824,.238],[3,.888,.165],[5,.949,.326]]){
  let H=h*h0,W=H*1.26,icon=icons[i]?.[+day]
  if(icon)g.drawImage(icon,w*x0-W*.5,y-H,W,H)
 }
 for(let j=0;j<4;j++){
  let x=w*(.84+j*.05),H=h*(.22+j*.053)
  g.save();g.filter=day?'none':'brightness(.58) saturate(.8)';g.drawImage(palm,x-H*.375,y-H,H*.75,H);g.restore()
 }
 for(let j=0;j<3;j++){
  let x=w*(.4+j*.087),H=h*(.024+j*.008)
  g.fillStyle='#ffe7db';g.beginPath();g.moveTo(x,y);g.lineTo(x,y-H);g.lineTo(x-H*.42,y);g.fill();g.fillStyle='#251c3b';g.fillRect(x-H*.5,y+1,H*.68,3)
 }
 // Steel roof of the open viewing gallery.
 const beam=(a,b,c,d,t,color)=>{
  g.strokeStyle=color;g.lineWidth=t;g.beginPath();g.moveTo(a*w,b*h);g.lineTo(c*w,d*h);g.stroke()
 }
 g.save()
 if(!mobile){
  g.fillStyle=day?'#202634':'#090d18'
  g.beginPath();g.moveTo(0,0);g.lineTo(w,0);g.lineTo(w,h*.124);g.lineTo(0,h*.27);g.fill()
  for(let i=0;i<11;i++){
   const x=.1*i
   beam(x,.27-.146*x,x-.045,.54,w*.009,'#151922')
   beam(x,.27-.146*x,x+.1,.2554-.146*x,h*.012,'#323b4b')
   beam(x+.011,.258-.146*x,x+.087,.247-.146*x,h*.004,'#e9effc')
  }
  beam(0,.518,1,.518,h*.012,'#15161e')
  beam(0,.516,1,.516,h*.0028,'#ff4b54')
 }
 g.restore()
 let floor=y+.044*h
 day?fade(g,floor,h,'#aebcc0','#677787','#334151','#182439'):fade(g,floor,h,'#393046','#24233a','#141525','#060915');g.fillRect(0,floor,w,h)
 glow(g,w*.63,floor,w*.32,day?'#fff4d66b':'#ce858759',h*.29)
 glow(g,w*.93,floor,w*.19,'#7b9dfc50',h*.38)
 for(let i=0;i<5100;i++){g.fillStyle=i%2?'#fff1':'#10102526';g.fillRect(w*r(),floor+r()*(h-floor),r()*w*.027,r()*1.3)}
 for(let i=-3;i<=6;i++){
  g.strokeStyle='#0b0a1e80';g.beginPath();g.moveTo(w*.63+w*i*.165,floor);g.lineTo(w*.63+w*i*.62,h);g.stroke()
 }
 g.fillStyle='#ff8b78';g.fillRect(0,floor,w,2)
 g.save()
 g.beginPath();g.ellipse(w*(mobile?.5:.645),h*(mobile?.535:.665),w*(mobile?.53:.375),h*(mobile?.068:.135),0,0,Math.PI*2)
 g.fillStyle=day?'#2a32444f':'#03071452';g.fill();g.lineWidth=Math.max(1,w*.0014)
 g.strokeStyle=day?'#e1f2ffb0':'#ff4654c9';g.shadowColor='#fc3447';g.shadowBlur=10;g.stroke()
 g.restore()
 const shade=g.createLinearGradient(0,0,w,0)
 shade.addColorStop(0,'#090919fa');shade.addColorStop(.25,'#0a091ae8');shade.addColorStop(.62,'#08092200');shade.addColorStop(1,'#0e092746')
 g.fillStyle=shade;g.globalAlpha=mobile?.56:1;g.fillRect(0,0,w,h);g.globalAlpha=1
 fade(g,0,h,'#06051b94','transparent','transparent','#0a0916b0','#070712');g.fillRect(0,0,w,h)
 if(mobile){fade(g,h*.53,h*.65,'transparent','#09091b');g.fillRect(0,h*.53,w,h*.47)}
}
