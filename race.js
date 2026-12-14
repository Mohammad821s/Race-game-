import {appControls} from './app.js'
import {profiles,resolution,adaptiveQuality} from './quality.js'
import {chase,wind} from './chase.js'
import {record,replay,resetFilm,duration} from './replay.js'
import {cars,tiers,acceleration} from './cars.js'
import {loadCar} from './vehicles.js'
import {graphics} from './scene.js'
import {software} from './software.js'
import {marina,canvas,lighting,day} from './art.js'
import {length,points,grid,simulate,order,recover,clamp,wrap} from './circuit.js'
import {createMotor,transmission} from './motor.js'
const $=id=>document.getElementById(id)
const air=wind($('streaks'))
const el=canvas(1,1);$('stage').append(el)
let gpu=!!el.getContext('webgl2',{alpha:true,antialias:true,powerPreference:'high-performance'})
const display=gpu?graphics(el):software(el)
const auto=adaptiveQuality(gpu?(matchMedia('(pointer: coarse)').matches?1:2):0)
let quality='Auto',nextHud=0,nextAudio=0
let showFps=false,fpsStart=null,fpsFrames=0
const fpsCounter=$('fps-counter'),fpsValue=$('fps-value')
try{showFps=localStorage.marinaShowFps==='on'}catch{}
fpsCounter.hidden=!showFps
function resetFps(){
 fpsStart=null;fpsFrames=0
 fpsValue.textContent='—'
}
function sampleFps(ms){
 if(!showFps)return
 if(fpsStart===null){fpsStart=ms;return}
 fpsFrames++
 const elapsed=ms-fpsStart
 if(elapsed<500)return
 fpsValue.textContent=Math.round(fpsFrames*1000/elapsed)
 fpsStart=ms;fpsFrames=0
}

const modes=['Auto','High','Balanced','Performance']
try{if(modes.includes(localStorage.marinaQuality))quality=localStorage.marinaQuality}catch{}
function currentProfile(){
 return quality==='Auto'?profiles[auto.level]:profiles.find(p=>p.label===quality)
}
function qualityControl(){
 const row=document.createElement('div')
 row.className='quality'
 row.setAttribute('role','group')
 row.setAttribute('aria-label','Graphics quality')
 const label=document.createElement('b')
 label.textContent='Graphics'
 row.append(label)
 for(const mode of modes){
  const button=document.createElement('button')
  button.textContent=mode
  button.dataset.quality=mode
  button.setAttribute('aria-pressed',String(mode===quality))
  button.onclick=()=>{
   quality=mode;auto.reset();resetFps()
   for(const option of row.querySelectorAll('button[data-quality]'))option.setAttribute('aria-pressed',String(option===button))
   try{localStorage.marinaQuality=quality}catch{}
  }
  row.append(button)
 }
 const toggle=document.createElement('button')
 toggle.className='fps-toggle'
 toggle.type='button'
 toggle.textContent='Show FPS'
 toggle.setAttribute('aria-pressed',String(showFps))
 toggle.onclick=()=>{
  showFps=!showFps
  toggle.setAttribute('aria-pressed',String(showFps))
  fpsCounter.hidden=!showFps
  resetFps()
  try{localStorage.marinaShowFps=showFps?'on':'off'}catch{}
 }
 row.append(toggle)
 $('info').prepend(row)
}
function drawRace(dt,film,drivers=all){
 const p=currentProfile(),[w,h]=resolution(innerWidth,innerHeight,devicePixelRatio,p,gpu)
 display.drive(drivers,dt,w,h,film,p)
}
const palette=[['Signature','conic-gradient(#c49461,#283449,#aaa,#16171f,#c49461)'],['Copper','#a44116'],['Garnet','#850f27'],['Olive','#586136'],['Petrol','#056265'],['Sapphire','#163d92'],['Titanium','#777985'],['Obsidian','#222634'],['Gold','#d5a143']]
const signature=['#a9491d','#970d1d','#526367','#3d567e','#28433e','#511931','#124239','#74112e','#8a2317','#172e5a','#8c3817','#823124','#123058','#51415f','#525154',null,null,null,null]
let state='garage',id=0,seq=0,active,angle=2.37,paints=cars.map(()=>0),ctx,motor,muted=false,mode='',all=[],keys={},down={},clock=0,delay=0,accum=0,last=0,wheel=0,grip=null,drag=null,dirty=true,starting=false
try{let saved=JSON.parse(localStorage.marinaGarage);if(cars[saved.id]&&saved.paints.length<=cars.length&&saved.paints.every(i=>palette[i])){id=saved.id;paints.splice(0,saved.paints.length,...saved.paints)}}catch{}
function audio(){
 if(!window.AudioContext)return
 if(!ctx){ctx=new AudioContext();motor=createMotor(ctx)}
 ctx.resume()
}
function resize(){
 const c=$('bay'),r=Math.min(2,devicePixelRatio)
 if(state==='garage'){c.width=innerWidth*r;c.height=innerHeight*r;marina(c)}
 dirty=true
}
window.addEventListener('resize',resize)
function setLight(v){
 lighting(v);document.body.classList.toggle('day',v)
 for(let k of ['day','night'])$(k).setAttribute('aria-pressed',String((k==='day')===v))
 try{localStorage.marinaLight=v?'day':'night'}catch{}
 resize()
}
let savedDay=false
try{savedDay=localStorage.marinaLight==='day'}catch{}
setLight(savedDay)
$('day').onclick=()=>setLight(true);$('night').onclick=()=>setLight(false)
function map(c,drivers){
 const g=c.getContext('2d'),w=c.width,h=c.height,scale=Math.min(w/970,h/1190)
 const xy=p=>[w/2+(p.x-380)*scale,h/2+(p.z+40)*scale]
 g.clearRect(0,0,w,h);g.lineJoin='round';g.beginPath()
 for(let p of points)g.lineTo(...xy(p))
 g.closePath();g.lineWidth=w*.044;g.strokeStyle='#10111ea8';g.stroke();g.lineWidth=w*.019;g.strokeStyle='#fff';g.stroke()
 const [x,y]=xy(points[0]);g.fillStyle='#d4ff36';g.fillRect(x-7,y-4,14,8)
 if(drivers)for(let p of [...drivers].reverse()){
  g.save();g.translate(...xy(p));g.rotate(p.a);g.fillStyle=p.i?'#ff744e':'#d4ff36';g.strokeStyle='#181322';g.lineWidth=3;g.beginPath()
  if(p.i)g.arc(0,0,8,0,7);else{g.moveTo(0,-17);g.lineTo(13,13);g.lineTo(0,8);g.lineTo(-13,13);g.closePath()}
  g.fill();g.stroke();g.restore()
 }
}
map($('route'))
function finishColor(){
 const index=paints[id]
 active.paint(index?palette[index][1]:signature[id])
 const original=signature[id]===null
 const label=original?'Original':'Signature'
 const first=$('paints').firstElementChild
 first.title=label;first.setAttribute('aria-label',label)
 first.style.setProperty('--p',original?'linear-gradient(125deg,#0d1015 38%,#46505d 39%,#131518 44%,#'+active.paints[0].m.color.getHexString()+' 45%)':palette[0][1])
 $('paintname').textContent=index?palette[index][0]:label
 Array.from($('paints').children).forEach((n,j)=>n.setAttribute('aria-pressed',index===j))
 try{localStorage.marinaGarage=JSON.stringify({id,paints})}catch{}
 dirty=true
}
palette.forEach(([name,color],i)=>{
 const btn=document.createElement('button');btn.title=name;btn.setAttribute('aria-label',name);btn.style.setProperty('--p',color)
 btn.onclick=()=>{if(!active||starting)return;paints[id]=i;finishColor()};$('paints').append(btn)
})
async function choose(n){
 if(starting||state!=='garage')return
 const token=++seq
 id=(n+cars.length)%cars.length;angle=2.37
 if(active){active.obj.removeFromParent();active.release();active=null}
 const [,make,name,top,tier]=cars[id]
 $('tier').classList.toggle('divine',tier===5)
 $('tier').textContent=tiers[tier];$('count').textContent=String(id+1).padStart(2,'0')+' / '+cars.length
 $('model').textContent=name;$('model').style.fontSize='min('+Math.min(8,62/name.length)+'vw,13vh)'
 $('make').textContent=make;$('top').textContent=top
 $('acc').textContent=(-Math.log(1-.55*100/top)*top/3.6/(.55*acceleration(tier))).toFixed(1)
 $('start').disabled=true;$('start').textContent='Loading';el.style.opacity=0
 try{
  let car=await loadCar(id)
  if(token!==seq){car.release();return}
  active=car;finishColor();el.style.opacity=1;$('start').disabled=false;$('start').textContent='Start race'
 }catch(e){console.error(e);if(token===seq){$('start').disabled=false;$('start').textContent='Retry'}}
}
$('prev').onclick=()=>choose(id-1);$('next').onclick=()=>choose(id+1)
el.onpointerdown=e=>{if(state==='garage'){drag={id:e.pointerId,x:e.clientX,angle};el.setPointerCapture(e.pointerId)}}
el.onpointermove=e=>{if(drag?.id===e.pointerId){angle=drag.angle-(e.clientX-drag.x)*6.28/el.clientWidth;dirty=true}}
el.onlostpointercapture=()=>{drag=null;dirty=true}
$('sound').onclick=()=>{muted=!muted;$('sound').classList.toggle('muted',muted);audio()}
if(!document.fullscreenEnabled)$('full').style.display='none'
$('full').onclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()
function dialog(type,title){
 mode=type;$('title').textContent=title;$('info').replaceChildren();$('overlay').hidden=false
 const menu=type==='help'||type==='cars'
 $('back').hidden=$('resume').hidden=menu;$('close').hidden=type==='finish'
 $('resume').textContent=type==='finish'?'Race again':'Resume'
}
$('roster').onclick=()=>{
 dialog('cars','All cars')
 const list=cars.map((car,i)=>i).sort((a,b)=>cars[b][3]-cars[a][3])
 list.forEach(i=>{
  const [,make,name,top,tier]=cars[i]
  const b=document.createElement('button');b.innerHTML=make+' '+name+'<span>'+tiers[tier]+' · '+top+' km/h</span>'
  if(tier===5)b.classList.add('divine')
  if(i===id)b.style.borderColor='#d4ff36'
  b.onclick=()=>{$('overlay').hidden=true;choose(i)};$('info').append(b)
 })
}
let assist=true
try{assist=localStorage.marinaAssist!=='off'}catch{}
function assistControl(){
 const button=document.createElement('button')
 const sync=()=>{button.innerHTML='Steering assist <span>'+(assist?'ON':'OFF')+'</span>';button.setAttribute('aria-pressed',String(assist))}
 button.onclick=()=>{
  assist=!assist;sync()
  try{localStorage.marinaAssist=assist?'on':'off'}catch{}
 }
 sync();$('info').prepend(button)
}
$('help').onclick=()=>{
 dialog('help','Controls')
 $('info').innerHTML='Drag the car sideways for a full view. All cars are unlocked.<br><br>Turn the wheel with your thumb or use A / D and the arrow keys. Steering assist smooths small turns and softens drift near the edge. You steer through bends and control all braking, gas and nitro. W accelerates. Hold S to brake and reverse. Hold Space for a five-second nitro boost. Drive through cyan bottles to refill instantly or let the tank recharge while idle.<br><br>Complete two laps in order. Stay on the asphalt at checkpoints. Tap Reset or press R to return to the last valid section. P pauses the race.'
 assistControl()
 qualityControl()
 appControls($('info'))
}
function center(){grip=null;wheel=0}
function clear(){keys={};down={};center();for(let n of $('pedals').children)n.classList.remove('held')}
function pause(){
 if(!['run','count'].includes(state))return
 state='pause';motor?.(false,0,false,false);clear();dialog('pause','Paused');$('info').textContent='Dusk Marina   /   '+time(clock)+'   /   '+Math.max(0,all[0].s/1000).toFixed(2)+' km'
 assistControl()
 qualityControl()
}
$('pause').onclick=pause
function resume(){
 $('overlay').hidden=true
 if(state==='pause'){auto.reset();resetFps();last=performance.now();state=delay>0?'count':'run'}
 else if(state==='finish')begin()
}
$('close').onclick=$('resume').onclick=resume
$('back').onclick=()=>{
 motor?.stop()
 $('overlay').hidden=true;state='garage';document.body.classList.remove('play');$('race').hidden=true;$('garage').hidden=false
 for(let b of all.slice(1)){b.car.obj.removeFromParent();b.car.release()}
 active.restore?.();active.restore=null;all=[];active.obj.rotation.z=0;for(let m of active.lamps)if(m.emissive)m.emissive.set(0)
 resize();clear()
}
function begin(){
 resetFps();auto.reset();nextHud=nextAudio=0
 motor?.stop()
 resetFilm()
 all=gridForRestart()
 clear();document.body.classList.add('play');$('garage').hidden=true;$('race').hidden=false;state='count';delay=3;clock=accum=0
 display.lineup(all);last=performance.now();hud()
}
function gridForRestart(){
 const fresh=grid(id)
 return all.map((b,i)=>({...fresh[i],id:b.id,h:b.h,car:b.car}))
}
$('start').onclick=async()=>{
 if(!active)return choose(id)
 if(starting)return
 starting=true;audio()
 const current=id,slots=grid(current);slots[0].car=active
 $('start').disabled=true;$('start').textContent='Grid 1 / 6'
 $('garage').inert=true
 try{
  let count=1
  await Promise.all(slots.slice(1).map(async b=>{
   b.car=await loadCar(b.id);b.car.paint(signature[b.id])
   $('start').textContent='Grid '+(++count)+' / 6'
  }))
  all=slots;begin();$('start').textContent='Start race'
 }catch(e){console.error(e);$('start').textContent='Retry race'}
 finally{starting=false;$('start').disabled=false;$('garage').inert=false}
}
function reset(){if(state==='run'&&all[0].cool===0)recover(all[0],all)}
$('recover').onclick=reset
function angleOf(e){
 const b=$('wheel').getBoundingClientRect()
 return Math.atan2(e.clientY-b.top-b.height/2,e.clientX-b.left-b.width/2)
}
$('wheel').onpointerdown=e=>{
 const b=$('wheel').getBoundingClientRect();wheel=0;grip={id:e.pointerId,angle:angleOf(e),x:e.clientX,slide:Math.hypot(e.clientX-b.left-b.width/2,e.clientY-b.top-b.height/2)<b.width*.25}
 $('wheel').setPointerCapture(e.pointerId)
}
$('wheel').onpointermove=e=>{
 if(grip?.id!==e.pointerId)return
 const a=angleOf(e)
 wheel=clamp(wheel+(grip.slide?(e.clientX-grip.x)/($('wheel').clientWidth*.5):wrap(a-grip.angle)/1.62),-1,1)
 grip.angle=a;grip.x=e.clientX
}
$('wheel').onlostpointercapture=center
for(let b of $('pedals').children){
 b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);down[b.id]=true}
 b.onlostpointercapture=b.onpointercancel=b.onpointerup=()=>down[b.id]=false
 b.oncontextmenu=e=>e.preventDefault()
}
window.onkeydown=e=>{
 if(state==='film'){if(['Space','Enter','Escape'].includes(e.code)&&!e.repeat)end();return}
 if(e.code==='Escape'&&!$('overlay').hidden){if(state!=='finish')resume();return}
 if(state==='garage'){
  if(!$('overlay').hidden)return
  if(e.code==='ArrowLeft')choose(id-1);if(e.code==='ArrowRight')choose(id+1)
  if(e.code==='Enter'&&e.target===document.body)$('start').click()
  return
 }
 if(['Space','ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.code))e.preventDefault()
 keys[e.code]=true;if(e.repeat)return
 if(e.code==='KeyP'||e.code==='Escape')state==='pause'?resume():pause()
 if(e.code==='KeyR')reset()
}
window.onkeyup=e=>keys[e.code]=false;window.onblur=pause;document.onvisibilitychange=()=>{if(document.hidden)pause()}
function input(){
 const k={assist,turn:grip?wheel:Number(!!(keys.KeyD||keys.ArrowRight))-Number(!!(keys.KeyA||keys.ArrowLeft)),gas:down.gas||keys.KeyW||keys.ArrowUp,brake:down.brake||keys.KeyS||keys.ArrowDown,nitro:down.boost||keys.Space}
 for(let b of $('pedals').children)b.classList.toggle('held',!!k[b.id==='boost'?'nitro':b.id])
 return k
}
function time(t){return Math.floor(t/60)+':'+(t%60).toFixed(2).padStart(5,'0')}
function hud(){
 const p=all[0],v=Math.round(Math.abs(p.v)*3.6),q=grip?wheel:p.steer
 $('rank').textContent=order(all).indexOf(p)+1
 $('lap').textContent=Math.min(2,Math.floor((p.gate-1)/90)+1)
 $('time').textContent=time(clock);$('speed').textContent=v;$('gear').textContent=p.v<-.05?'R':p.boost?'N₂O':'G'+transmission(v).gear
 $('speedo').style.setProperty('--v',Math.min(280,280*v/(cars[id][3]*1.19))+'deg')
 $('speedo').style.setProperty('--accent',p.boost?'#55eaff':'#d4ff36')
 $('wheel').setAttribute('aria-valuenow',Math.round(q*100))
 $('signal').textContent=delay>0?Math.ceil(delay):clock<.66?'GO':''
 $('tank').style.width=(p.charge*100)+'%'
 $('fuel').textContent=Math.round(p.charge*100)+'%'
 $('boost').classList.toggle('empty',p.locked)
 $('notice').textContent=p.miss?'Missed gate · Reset':p.off?'Off road · Return to track':p.wrong?'Wrong way':p.flash>0?'Nitro full':p.hit>.15?'Contact':''
 map($('map'),all)
}
let elapsed=0
function showFinish(){
 motor?.finish()
 state='film';clear();elapsed=0
 document.body.classList.add('cinema');$('film').hidden=false
 const place=order(all).indexOf(all[0])+1
 $('placing').textContent=(place===1?'Victory':'P'+place)+'   /   '+time(all[0].time)
}
$('skip').onclick=()=>{if(state==='film')end()}
function playFinish(dt){
 elapsed+=dt
 if(elapsed>=duration)return end()
 const film=replay(all,elapsed)
 $('shot').textContent='FINISH REPLAY   /   0'+(film.shot+1)
 drawRace(dt*film.rate,film,film.cars)
}
function end(){
 motor?.stop()
 document.body.classList.remove('cinema');$('film').hidden=true
 state='finish';clear()
 const sorted=order(all)
 dialog('finish','Finish  /  '+(sorted.indexOf(all[0])+1)+' of 6')
 for(const [j,b] of sorted.entries()){
  let p=document.createElement('p');p.innerHTML=(j+1)+' &nbsp; '+cars[b.id][2]+(b.i?'':' · YOU')+' <span>'+(b.time?time(b.time):'Racing')+'</span>'
  $('info').append(p)
 }
}
function frame(ms){
 requestAnimationFrame(frame)
 const dt=Math.min(.18,Math.max(0,(ms-last)/1000));last=ms
 if(state==='garage'){
  if(dirty&&active){dirty=false;const k=Math.min(devicePixelRatio*1.2,2.5,2400/el.clientWidth)
   display.showroom(active,angle,Math.round(el.clientWidth*k),Math.round(el.clientHeight*k),!!drag)}
  return
 }
 if(state==='film')return playFinish(dt)
 if(state==='pause'||state==='finish')return
 const k=input()
 if(state==='count'){delay-=dt;if(delay<=0)state='run'}
 else{
  accum+=dt
  while(accum>=1/120){clock+=1/120;simulate(all,k,1/120,clock);record(all,clock);accum-=1/120;if(all[0].time)break}
 }
 if(state==='run'&&quality==='Auto'&&clock>1)auto.sample(dt)
 const p=all[0];chase(p,dt)
 const steer=grip?wheel:p.steer
 $('wheel').style.transform='rotate('+steer*94+'deg)'
 if(ms>=nextHud){nextHud=ms+40;hud()}
 air(p,dt,currentProfile().trails)
 drawRace(dt)
 sampleFps(ms)
 if(ms>=nextAudio||p.time){
  nextAudio=ms+30
  motor?.(state==='run'&&!muted,Math.min(320,Math.abs(p.v)*3.6),k.gas||p.boost,p.boost)
 }
 if(p.time)showFinish()
}
choose(id);requestAnimationFrame(frame)
