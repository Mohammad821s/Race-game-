import {briefing,pollBrief} from './briefing.js'
import {localRace} from './split.js'
import {soundtrack} from './soundtrack.js'
import {menuPad} from './menu-pad.js'
import {lobby,award,roster} from './lobby.js'
import {drivers,course,difficulty,prize} from './tour.js'
import {finishes} from './finishes.js'
import {appControls} from './app.js'
import {distanceControl,profiles,resolution,adaptiveQuality} from './quality.js'
import {chase,draftMeter,wind,stickView,orbitView} from './chase.js'
import {record,replay,resetFilm,duration} from './replay.js'
import {handling,cars,tiers,acceleration} from './cars.js'
import {loadCar,setCarQuality,carQuality} from './vehicles.js'
import {graphics} from './scene.js'
import {software} from './software.js'
import {marina,canvas,lighting,day} from './art.js'
import {length,points,rebuildCircuit,grid,simulate,order,recover,clamp,wrap} from './circuit.js'
import {createMotor,transmission} from './motor.js'
const $=id=>document.getElementById(id)
const air=wind($('streaks'))
let view=0, cameraDrag=null, rearPointer=null
const el=canvas(1,1);$('stage').append(el)
let gpu=!!el.getContext('webgl2',{alpha:true,antialias:true,powerPreference:'high-performance'})
const display=gpu?graphics(el):software(el)
const auto=adaptiveQuality(gpu?(matchMedia('(pointer: coarse)').matches?1:2):0)
let quality='Auto',nextHud=0,nextAudio=0,gpuLost=false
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

const modes=['Auto','Ultra','High','Balanced','Performance']
try{if(modes.includes(localStorage.marinaQuality))quality=localStorage.marinaQuality}catch{}
setCarQuality(quality==='Ultra')
// One place applies a graphics setting, from the settings panel or the overload popup.
function setQuality(mode){
 quality=mode;auto.reset();resetFps()
 for(const option of document.querySelectorAll('button[data-quality]'))option.setAttribute('aria-pressed',String(option.dataset.quality===mode))
 try{localStorage.marinaQuality=quality}catch{}
 // Switching in or out of Ultra swaps the garage car for its other model.
 const hq=quality==='Ultra'
 if(hq!==carQuality()){setCarQuality(hq);if(state==='garage')choose(id)}
}
function currentProfile(){
 return quality==='Auto'?profiles[auto.level]:profiles.find(p=>p.label===quality)
}
function qualityControl(target){
 const row=document.createElement('div')
 row.className='quality'
 row.setAttribute('role','group')
 row.setAttribute('aria-label','Graphics quality')
 const label=document.createElement('b')
 label.textContent='Graphics quality'
 row.append(label)
 for(const mode of modes){
  const button=document.createElement('button')
  button.textContent=mode
  button.dataset.quality=mode
  button.setAttribute('aria-pressed',String(mode===quality))
  button.onclick=()=>setQuality(mode)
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
 target.append(row)
}
function drawRace(dt,film,drivers=all){
 const p=currentProfile(),[w,h]=resolution(innerWidth,innerHeight,devicePixelRatio,p,gpu)
 display.drive(drivers,dt,w,h,film,p,film?0:view)
}
const palette=[
 ['Signature','#38232a'],['Copper','#763819'],['Garnet','#611729'],
 ['Olive','#43492e'],['Petrol','#14464a'],['Sapphire','#223d6c'],
 ['Titanium','#565d68'],['Obsidian','#1b1e26'],['Gold','#967143']
]
const signature=cars.map((_,i)=>[
 '#793819','#731924','#444e54','#304568','#243731','#45182b','#14392c',
 '#551625','#681a22','#1a2a49','#69301a','#65261c','#152943','#423247','#3c3d43'
][i]??null)
const specialIndex=palette.length
palette.push(['Metallic','#222634'])
const finishFor=i=>finishes[cars[i][0]]
const defaultPaint=i=>finishFor(i)&&!finishFor(i).factoryLivery?specialIndex:0
let lastHit=0,lastImpact=-9,state='garage',id=0,seq=0,active,angle=2.37,paints=cars.map((_,i)=>defaultPaint(i)),ctx,motor,muted=false,mode='',all=[],keys={},down={},clock=0,delay=0,accum=0,last=0,wheel=0,grip=null,drag=null,dirty=true,starting=false
try{let saved=JSON.parse(localStorage.marinaGarage);if(cars[saved.id]&&saved.paints.length<=cars.length&&saved.paints.every(i=>palette[i])){id=saved.id;saved.paints.forEach((value,i)=>{
 if(saved.finishVersion===2||!finishFor(i)||value!==0)paints[i]=value
})}}catch{}
if(!roster.includes(id))id=roster[0]
let winnings, gameVolume = .85, lastLapMusic = false
const music = soundtrack({
 onGameVolume(value) {
  gameVolume = value
  motor?.volume(muted ? 0 : gameVolume)
 },
 onMasterMute(value) {
  muted = value
  motor?.volume(muted ? 0 : gameVolume)
  $('sound').classList.toggle('muted', muted)
  $('sound').setAttribute('aria-label', muted ? 'Unmute game audio' : 'Mute game audio')
  $('sound').setAttribute('aria-pressed', String(muted))
 }
})
document.addEventListener('pointerdown', audio, {capture:true, once:true})
document.addEventListener('keydown', audio, {capture:true, once:true})
function audio(){
 const AudioContext = window.AudioContext || window.webkitAudioContext
 if(!AudioContext)return
 if(!ctx){
  ctx=new AudioContext()
  motor=createMotor(ctx)
  motor.setCar(cars[id][0])
  motor.volume(muted ? 0 : gameVolume)
  music.connect(ctx)
 }
 if(ctx.state==='suspended')ctx.resume().catch(()=>{})
}
function resize(){
 const c=$('bay'),r=Math.min(2,devicePixelRatio)
 if(state==='garage'){c.width=innerWidth*r;c.height=innerHeight*r;marina(c)}
 dirty=true
}
window.addEventListener('resize',resize)
// Three times of day: day, sunset (a day race with a low sun) and night.
function setLight(mode,save=true){
 const v=mode!=='night'
 lighting(v,mode==='sunset');document.body.classList.toggle('day',v);document.body.classList.toggle('sunset',mode==='sunset')
 for(let k of ['day','sunset','night'])$(k).setAttribute('aria-pressed',String(k===mode))
 if(save)try{localStorage.marinaLight=mode}catch{}
 resize()
}
let savedLight='night'
try{if(['day','sunset','night'].includes(localStorage.marinaLight))savedLight=localStorage.marinaLight}catch{}
setLight(savedLight)
for(let k of ['day','sunset','night'])$(k).onclick=()=>setLight(k)
let x0,z0,dx,dz
function updateMap(){
 const xs=points.map(p=>p.x),zs=points.map(p=>p.z)
 x0=Math.min(...xs);z0=Math.min(...zs)
 dx=Math.max(...xs)-x0;dz=Math.max(...zs)-z0
 map($('route'))
}
function map(c,drivers){
 const g=c.getContext('2d'),w=c.width,h=c.height,scale=drivers?w*.86/Math.hypot(dx,dz):Math.min(w/dx,h/dz)*.86
 const xy=p=>[w/2+(p.x-x0-dx/2)*scale,h/2+(p.z-z0-dz/2)*scale]
 g.clearRect(0,0,w,h);g.lineJoin='round';g.beginPath()
 for(let p of points)g.lineTo(...xy(p))
 g.closePath();g.lineWidth=w*.044;g.strokeStyle='#10111ea8';g.stroke();g.lineWidth=w*.019;g.strokeStyle='#fff';g.stroke()
 const [x,y]=xy(points[0]);g.fillStyle=drivers?'#d4ff36':'#ff393d';g.fillRect(x-7,y-4,14,8)
 if(drivers)for(let p of [...drivers].reverse()){
  const pos=xy(p)
  const local=c.classList.contains('localMap')
  if(local&&Math.hypot(...xy(drivers[0]).map((n,i)=>n-xy(drivers[1])[i]))<20)pos[0]+=p.i?10:-10
  g.save();g.translate(...pos);g.rotate(p.a);g.fillStyle=local?(p.i?'#55baff':'#ff625a'):p.i?'#ff744e':'#d4ff36';g.strokeStyle='#181322';g.lineWidth=3;g.beginPath()
  if(p.i)g.arc(0,0,8,0,7);else{g.moveTo(0,-17);g.lineTo(13,13);g.lineTo(0,8);g.lineTo(-13,13);g.closePath()}
  g.fill();g.stroke();g.restore()
 }
}
function updatePrize(){
 $('earn').textContent='$'+prize(cars[id][4],course,difficulty,drivers,1).toLocaleString('en-US')
}
lobby(()=>id, previous=>{
 if(previous!==course){
  display.clearTrack?.()
  rebuildCircuit()
  updateMap()
 }
 if(!roster.includes(id))choose(roster[0])
 else updatePrize()
 ;($('start').disabled?$('setup'):$('start')).focus()
},()=>state==='garage'&&!starting)
updateMap()
function finishColor(){
 const index=active.paints.length?paints[id]:0
 const special=finishFor(id)
 const selected=index===specialIndex&&special?[special.name,special.color]:palette[index]
 active.paint(index?selected[1]:signature[id])
 const extra=$('paints').children[specialIndex]
 extra.hidden=!special
 extra.classList.toggle('after-original',!!special?.factoryLivery)
 if(special){
  extra.title=special.name
  extra.setAttribute('aria-label',special.name)
  extra.style.setProperty('--p',special.color)
 }
 const original=signature[id]===null
 const label=special?.factoryLivery?'Original Livery':original?'Original':'Signature'
 const first=$('paints').firstElementChild
 for(const button of Array.from($('paints').children).slice(1,specialIndex))button.hidden=!active.paints.length
 first.title=label;first.setAttribute('aria-label',label)
 first.style.setProperty('--p',special?.factoryLivery?'linear-gradient(125deg,#b28a38 0% 35%,#1e3514 36% 100%)':original?'linear-gradient(125deg,#0d1015 38%,#46505d 39%,#131518 44%,#'+(active.paints[0]?.m.color.getHexString()??'b4bdcc')+' 45%)':signature[id])
 $('paintname').textContent=index?selected[0]:label
 Array.from($('paints').children).forEach((n,j)=>n.setAttribute('aria-pressed',index===j))
 try{localStorage.marinaGarage=JSON.stringify({id,paints,finishVersion:2})}catch{}
 dirty=true
}
palette.forEach(([name,color],i)=>{
 const btn=document.createElement('button');btn.title=name;btn.setAttribute('aria-label',name);btn.style.setProperty('--p',color)
 btn.onclick=()=>{if(!active||starting)return;paints[id]=i;finishColor()};$('paints').append(btn)
})
// Loading ring: a real progress arc where the share is known, a slow sweep where it isn't.
const ringMarkup='<span class="ring" aria-hidden="true"><svg viewBox="0 0 36 36"><circle class="track" cx="18" cy="18" r="15"/><circle class="arc" cx="18" cy="18" r="15" pathLength="100"/></svg></span>'
function ring(host,p){
 let r=host.querySelector('.ring')
 if(!r){host.insertAdjacentHTML('afterbegin',ringMarkup);r=host.querySelector('.ring')}
 r.classList.toggle('spin',p==null)
 r.querySelector('.arc').style.strokeDasharray=p==null?'26 100':Math.max(4,Math.min(100,p*100))+' 100'
}
function busy(button,label,p){
 if(!button.classList.contains('loading')){button.classList.add('loading');button.setAttribute('aria-busy','true');button.replaceChildren();const l=document.createElement('span');l.className='busy-label';button.append(l)}
 ring(button,p);button.querySelector('.busy-label').textContent=label
}
function idle(button,text){button.classList.remove('loading');button.removeAttribute('aria-busy');button.textContent=text}
// A rival's colour: mostly a garage colour, sometimes its own signature or special finish.
function rivalPaint(i){
 const r=Math.random(),special=finishFor(i)
 if(special&&r<.18)return special.color
 if(r<.38)return signature[i]
 return palette[1+Math.floor(Math.random()*(palette.length-1))][1]
}
async function choose(n){
 if(starting||state!=='garage')return
 const token=++seq
 id=roster.includes(n)?n:roster[0];angle=2.37
 if(active){active.obj.removeFromParent();active.release();active=null}
 const [,make,name,top,tier]=cars[id]
 updatePrize()
 $('garage').style.setProperty('--speed',top/580*100+'%')
 $('garage').style.setProperty('--power',acceleration(tier)/21*100+'%')
 $('tier').classList.toggle('divine',tier===5)
 $('tier').textContent=tiers[tier];$('count').textContent=String(roster.indexOf(id)+1).padStart(2,'0')+' / '+roster.length
 $('model').textContent=name;$('model').style.setProperty('--size',Math.min(7.1,57/name.length)+'vw');$('model').style.setProperty('--portraitSize',Math.min(13,122/name.length)+'vw')
 $('make').textContent=make;$('top').textContent=top
 {const f=handling(id);$('driftStat').textContent=(f.drift*10).toFixed(1);$('mass').textContent=f.mass.toLocaleString('en-US')}
 $('acc').textContent=(-Math.log(1-.55*100/top)*top/3.6/(.55*acceleration(tier))).toFixed(1)
 $('start').disabled=true;busy($('start'),'Loading car',null);el.style.opacity=0
 // The ring sits where the car will appear; it only shows if loading takes a moment.
 const holder=$('carLoad');ring(holder,null);holder.classList.remove('shown');holder.hidden=false
 const reveal=setTimeout(()=>holder.classList.add('shown'),160)
 try{
  let car=await loadCar(id,p=>{if(token===seq)ring(holder,p)})
  if(token!==seq){car.release();return}
  active=car;finishColor();el.style.opacity=1;$('start').disabled=false;idle($('start'),'Start race')
 }catch(e){console.error(e);if(token===seq){$('start').disabled=false;idle($('start'),'Retry')}}
 finally{if(token===seq){clearTimeout(reveal);holder.hidden=true;holder.classList.remove('shown')}}
}
const step=d=>roster[(roster.indexOf(id)+d+roster.length)%roster.length]
$('prev').onclick=()=>choose(step(-1));$('next').onclick=()=>choose(step(1))
el.onpointerdown=e=>{if(state==='garage'){drag={id:e.pointerId,x:e.clientX,angle};el.setPointerCapture(e.pointerId)}}
el.onpointermove=e=>{if(drag?.id===e.pointerId){angle=drag.angle-(e.clientX-drag.x)*6.28/el.clientWidth;dirty=true}}
el.onlostpointercapture=()=>{drag=null;dirty=true}
$('sound').onclick=()=>{audio();music.toggleMute()}
if(!document.fullscreenEnabled)$('full').style.display='none'
$('full').onclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()
function dialog(type,title){
 mode=type;$('title').textContent=title;$('info').replaceChildren();$('overlay').hidden=false
 const menu=type==='help'||type==='cars'
 $('back').hidden=$('resume').hidden=menu;$('close').hidden=type==='finish'
 // Restart only from the pause menu; after the finish "Race again" does the same.
 $('restart').hidden=type!=='pause'
 $('resume').textContent=type==='finish'?'Race again':'Resume'
 if(!menu)$('resume').focus()
}
$('roster').onclick=()=>{
 dialog('cars','All cars')
 const list=roster.slice().sort((a,b)=>cars[b][3]-cars[a][3])
 list.forEach(i=>{
  const [,make,name,top,tier]=cars[i]
  const b=document.createElement('button');b.innerHTML=make+' '+name+'<span>'+tiers[tier]+' · '+top+' km/h</span>'
  if(tier===5)b.classList.add('divine')
  if(i===id)b.style.borderColor='#d4ff36'
  b.onclick=()=>{$('overlay').hidden=true;choose(i)};$('info').append(b)
 })
}
let cameraMode='normal'
try{if(localStorage.marinaCamera==='immersive')cameraMode='immersive'}catch{}
display.camera?.(cameraMode)
function setCamera(mode){
 cameraMode=mode;display.camera?.(mode)
 try{localStorage.marinaCamera=mode}catch{}
}
function cameraControl(target){
 const button=document.createElement('button')
 const sync=()=>{button.innerHTML='Camera <span>'+(cameraMode==='immersive'?'IMMERSIVE':'NORMAL')+'</span>';button.setAttribute('aria-pressed',String(cameraMode==='immersive'));button.title='Switch in a race with V'}
 button.onclick=()=>{setCamera(cameraMode==='immersive'?'normal':'immersive');sync()}
 sync();target.append(button)
}
let assist=true
try{assist=localStorage.marinaAssist!=='off'}catch{}
function assistControl(target){
 const button=document.createElement('button')
 const sync=()=>{button.innerHTML='Steering assist <span>'+(assist?'ON':'OFF')+'</span>';button.setAttribute('aria-pressed',String(assist))}
 button.onclick=()=>{
  assist=!assist;sync()
  try{localStorage.marinaAssist=assist?'on':'off'}catch{}
 }
 sync();target.append(button)
}
function switchSettings(section) {
 const isAudio = section === 'audio'
 $('audioTab').setAttribute('aria-pressed', String(isAudio))
 $('graphicsTab').setAttribute('aria-pressed', String(!isAudio))
 const options = $('settingsOptions')
 options.replaceChildren()
 if (isAudio) music.settings(options)
 else {
  qualityControl(options)
  distanceControl(options)
  cameraControl(options)
  assistControl(options)
 }
}
$('audioTab').onclick = () => switchSettings('audio')
$('graphicsTab').onclick = () => switchSettings('graphics')
switchSettings('audio')
appControls($('settingsApp'))
function openPanel(panel) {
 if (starting || document.querySelector('dialog[open]')) return
 if (state === 'run' || state === 'count') pause()
 panel.showModal()
}
$('help').onclick = () => openPanel($('settingsPanel'))
$('music').onclick = () => openPanel($('musicPanel'))
$('settingsClose').onclick = () => $('settingsPanel').close()
// Your driver: the choice applies from the next race.
{const pick=$('driverPick'),sync=()=>{let d='m';try{d=localStorage.rushDriver==='f'?'f':'m'}catch{}
 for(const b of pick.querySelectorAll('button'))b.setAttribute('aria-pressed',String(b.dataset.d===d))}
 for(const b of pick.querySelectorAll('button'))b.onclick=()=>{try{localStorage.rushDriver=b.dataset.d}catch{};sync()}
 sync()}
$('musicClose').onclick = () => $('musicPanel').close()
function center(){grip=null;wheel=0}
function clear(){
 keys={};down={};center()
 view=0;cameraDrag=null;rearPointer=null
 $('lookBack').classList.remove('held')
 for(let n of $('pedals').children)n.classList.remove('held')
}
function pause(){
 if(!['run','count'].includes(state))return
 state='pause';motor?.weather(false);motor?.(false,0,false,false);clear();dialog('pause','Paused');$('info').textContent=course.name+'   /   '+time(clock)+'   /   '+Math.max(0,all[0].s/1000).toFixed(2)+' km'
 for (const [label,id] of [['Music','music'],['Settings','help']]) {
  const button=document.createElement('button')
  button.textContent=label
  button.onclick=()=>$(id).click()
  $('info').append(button)
 }
}
$('pause').onclick=pause
function resume(){
 if(starting)return
 if(state==='finish')return rerun($('resume'),'Race again')
 $('overlay').hidden=true
 if(state==='pause'){auto.reset();resetFps();last=performance.now();state=delay>0?'count':'run'}
}
$('close').onclick=$('resume').onclick=resume
$('restart').onclick=()=>{if(state!=='pause'||starting)return;rerun($('restart'),'Restart')}
// Race again and Restart: a new field of rivals, loaded behind a ring on the button pressed.
async function rerun(button,text){
 starting=true
 for(const b of $('overlay').querySelectorAll('button'))b.disabled=true
 try{
  await prepareRace(button)
  $('overlay').hidden=true;begin()
 }catch(e){console.error(e);idle(button,'Try again')}
 finally{starting=false;for(const b of $('overlay').querySelectorAll('button'))b.disabled=false;if(button.classList.contains('loading'))idle(button,text)}
}
// Picks the field, loads each rival in its own colour, then readies the track and the GPU.
async function prepareRace(button){
 const rivals=drivers-1,total=rivals+1
 busy(button,'Rivals 0 / '+rivals,0)
 for(const b of all.slice(1)){b.car?.obj.removeFromParent();b.car?.release()}
 display.clearCars?.()
 const slots=grid(id);slots[0].car=active
 let done=0
 await Promise.all(slots.slice(1).map(async b=>{
  b.car=await loadCar(b.id);b.car.paint(rivalPaint(b.id))
  done++;busy(button,'Rivals '+done+' / '+rivals,done/total)
 }))
 all=slots
 busy(button,'Preparing track',rivals/total+.5/total)
 await display.prepare(all,currentProfile())
 busy(button,'Ready',1)
}
$('back').onclick=()=>{
 motor?.stop()
 $('overlay').hidden=true;state='garage';document.body.classList.remove('play');$('race').hidden=true;$('garage').hidden=false
 display.clearCars?.()
 for(let b of all.slice(1)){b.car.obj.removeFromParent();b.car.release()}
 active.restore?.();active.restore=null;all=[];active.obj.rotation.z=0;for(let m of active.lamps)if(m.emissive)m.emissive.set(0)
 resize();clear();music.setTheme('garage');$('start').focus()
}
let introElapsed=0
const skipIntro=document.createElement('button')
skipIntro.id='skipIntro'
skipIntro.hidden=true
skipIntro.textContent='Skip'
document.body.append(skipIntro)
function countdown(){
 skipIntro.hidden=true
 display.intro?.(null)
 clear()
 state='count'
 delay=3
 last=performance.now()
 $('race').hidden=false
 hud()
 drawRace(0)
}
function startIntro(){
 if(!display.intro)return countdown()
 state='intro'
 introElapsed=0
 last=performance.now()
 $('race').hidden=true
 skipIntro.hidden=false
}
skipIntro.onclick=countdown
function begin(){
 resetFps();auto.reset();nextHud=nextAudio=0
 motor?.stop();motor?.setCar(cars[id][0]);lastHit=0
 resetFilm()
 lastLapMusic=false
 music.setTheme(course.theme)
 clear();document.body.classList.add('play');$('garage').hidden=true;$('race').hidden=true;state='brief';delay=3;clock=accum=0
 drawRace(0)
 briefing(all,music,false,startIntro)
 last=performance.now();hud()
}
$('start').onclick=async()=>{
 if(!active)return choose(id)
 if(starting)return
 starting=true;document.querySelector('.collection').inert=true;audio()
 $('start').disabled=true;$('garage').inert=true
 // The garage stops drawing while the grid is built, so it never takes the car back.
 state='loading'
 try{
  all=[]
  await prepareRace($('start'))
  begin();idle($('start'),'Start race')
 }catch(e){console.error(e);state='garage';dirty=true;idle($('start'),'Retry race')}
 finally{document.querySelector('.collection').inert=false;starting=false;$('start').disabled=false;$('garage').inert=false}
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
const isDriving = () => state==='run'||state==='count'
const raceSurface = $('race')
raceSurface.onpointerdown = event => {
 if (!isDriving() || cameraDrag || event.button!==0 || event.target.closest('button,#wheel,#hud,#speedo,#map')) return
 cameraDrag={id:event.pointerId,x:event.clientX,angle:view}
 raceSurface.setPointerCapture(event.pointerId)
}
raceSurface.onpointermove = event => {
 if(cameraDrag?.id!==event.pointerId)return
 const travel=Math.max(280,raceSurface.clientWidth*.9)
 cameraDrag.angle=wrap(cameraDrag.angle+(event.clientX-cameraDrag.x)*2*Math.PI/travel)
 cameraDrag.x=event.clientX
}
function stopCameraDrag(event){
 if(cameraDrag?.id===event.pointerId)cameraDrag=null
}
raceSurface.onpointerup=raceSurface.onpointercancel=raceSurface.onlostpointercapture=stopCameraDrag

const rearButton=$('lookBack')
rearButton.onpointerdown=event=>{
 if(!isDriving()||event.button!==0||rearPointer!==null)return
 event.preventDefault()
 rearPointer=event.pointerId
 rearButton.setPointerCapture(rearPointer)
}
function releaseRear(event){
 if(rearPointer===event.pointerId)rearPointer=null
}
rearButton.onpointerup=rearButton.onpointercancel=rearButton.onlostpointercapture=releaseRear

let pad = {}, was = []
const external = value => document.body.classList.toggle('external', value)
const activeModal = () => document.querySelector('dialog[open]')
const navigate = menuPad(() => activeModal() || ($('overlay').hidden ? document : $('overlay')))
window.addEventListener('pointerdown', event => {
 document.body.classList.remove('pad-nav')
 if (event.pointerType === 'touch') external(false)
}, true)
window.addEventListener('gamepaddisconnected', () => {
 pad = {}
 was = []
 external(false)
 document.body.classList.remove('pad-nav')
 pause()
})

function poll() {
 let controller
 // Prefer a standard-mapped pad, but accept any connected one: many Bluetooth
 // controllers on Android tablets report no standard mapping.
 try {
  const pads = Array.from(navigator.getGamepads?.() || []).filter(p => p && p.connected !== false)
  controller = pads.find(p => p.mapping === 'standard') || pads.find(p => p.buttons.length >= 4)
 } catch {}
 if (!controller) { pad = {}; was = []; return }
 const pressed = controller.buttons.map(button => button.pressed || button.value > .14)
 if (controller.mapping !== 'standard') {
  // Generic HID pads often send triggers as axes (resting at -1 or 0) and the D-pad as a hat.
  const ax = controller.axes
  const trig = i => ax.length > i && ax[i] > .3
  pressed[6] = pressed[6] || trig(4) || trig(6)
  pressed[7] = pressed[7] || trig(5) || trig(7)
 }
 const tap = index => pressed[index] && !was[index]
 const steering = controller.axes[0] || 0
 const modal = activeModal()
 const driving = !modal && (state === 'run' || state === 'count')
 pad = driving ? {
  turn: Math.abs(steering) > .13 ? Math.sign(steering) * (Math.abs(steering)-.13)/.87 : Number(pressed[15])-Number(pressed[14]),
  // Triggers, or the left stick pushed forward / back, for pads without analog triggers.
  gas: pressed[7] || (controller.axes[1] ?? 0) < -.55, brake: pressed[6] || (controller.axes[1] ?? 0) > .55, nitro: pressed[0] && was[0],
  look: stickView(controller.axes[2],controller.axes[3]), rear: pressed[11]
 } : {}
 if (pressed.some(Boolean) || controller.axes.some(axis => Math.abs(axis) > .2)) {
  external(true)
  document.body.classList.add('pad-nav')
 }
 if (pressed.some((value,index) => value && !was[index])) {
  audio()
  music.unlock()
 }
 if (modal===$('tour') && tap(3)) $('apply').click()
 else if (modal && tap(1)) modal.close()
 else if (driving) {
  if (tap(9)) pause()
  if (tap(3)) reset()
 } else if (state === 'film') {
  if (tap(0) || tap(1)) end()
 } else if (!modal && !$('overlay').hidden && tap(1)) {
  if (state === 'finish') $('back').click()
  else resume()
 } else if (!modal && state === 'pause' && tap(9)) resume()
 else {
  if (!modal && state === 'garage' && $('overlay').hidden) {
   if (tap(4)) choose(step(-1))
   if (tap(5)) choose(step(1))
   const rotation = controller.axes[2] || 0
   if (Math.abs(rotation) > .2) { angle -= rotation * .065; dirty = true }
   if (tap(9)) $('help').click()
  }
  navigate(controller, pressed, tap, state === 'garage' && $('overlay').hidden && !modal ? '#start' : '')
 }
 was = pressed
}

window.onkeydown = event => {
 const code = event.code
 if(state==='intro'){
  event.preventDefault()
  if(!event.repeat&&['Enter','Escape','Space'].includes(code))countdown()
  return
 }
 if (activeModal()) return
 if (state === 'film') {
  if (['Space','Enter','Escape'].includes(code) && !event.repeat) end()
  return
 }
 if (!$('overlay').hidden) {
  if (code === 'Escape') state === 'finish' ? $('back').click() : resume()
  if (state === 'pause' && code === 'KeyP') resume()
  return
 }
 if (state === 'garage') {
  if (event.target instanceof HTMLButtonElement || event.target instanceof HTMLInputElement) return
  if (code === 'ArrowLeft') choose(step(-1))
  if (code === 'ArrowRight') choose(step(1))
  if (code === 'Enter' && event.target === document.body) $('start').click()
  return
 }
 if (/^(Arrow|Key[ASDWQECV]|Space)/.test(code)) external(true)
 if (['Space','ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(code)) event.preventDefault()
 keys[code] = true
 if (event.repeat) return
 if (code === 'KeyP' || code === 'Escape') pause()
 if (code === 'KeyR') reset()
 if (code === 'KeyV') setCamera(cameraMode==='immersive'?'normal':'immersive')
}
window.onkeyup = event => keys[event.code] = false
window.onblur = pause
document.onvisibilitychange = () => { if (document.hidden) pause() }
function input(){
 const k={assist,turn:grip?wheel:Number(!!(keys.KeyD||keys.ArrowRight))-Number(!!(keys.KeyA||keys.ArrowLeft)),gas:down.gas||keys.KeyW||keys.ArrowUp,brake:down.brake||keys.KeyS||keys.ArrowDown,nitro:down.boost||keys.Space}
 if(!k.turn)k.turn=pad.turn||0
 k.gas||=pad.gas;k.brake||=pad.brake;k.nitro||=pad.nitro
 for(let b of $('pedals').children)b.classList.toggle('held',!!k[b.id==='boost'?'nitro':b.id])
 return k
}
function time(t){return Math.floor(t/60)+':'+(t%60).toFixed(2).padStart(5,'0')}
function hud(){
 const p=all[0]
 if (!lastLapMusic && course.laps > 1 && p.gate > (course.laps-1)*90) {
  lastLapMusic=true
  music.setTheme('final')
 }
 const v=Math.round(Math.abs(p.v)*3.6),q=grip?wheel:p.steer
 $('rank').textContent=order(all).indexOf(p)+1
 $('lap').textContent=Math.min(course.laps,Math.floor((p.gate-1)/90)+1)
 $('time').textContent=time(clock);$('speed').textContent=v;$('gear').textContent=p.v<-.05?'R':p.boost?'N₂O':'G'+transmission(v).gear
 $('speedo').style.setProperty('--v',Math.min(280,280*v/(cars[id][3]*1.19))+'deg')
 $('speedo').style.setProperty('--accent',p.boost?'#55eaff':'#d4ff36')
 $('wheel').setAttribute('aria-valuenow',Math.round(q*100))
 $('signal').textContent=delay>0?Math.ceil(delay):clock<.66?'GO':''
 $('tank').style.width=(p.charge*100)+'%'
 $('fuel').textContent=Math.round(p.charge*100)+'%'
 $('padGauge').textContent='N₂O '+Math.round(p.charge*100)+'%'
 $('boost').classList.toggle('empty',p.locked)
 $('notice').textContent=p.miss?'Returning to track':p.off?'Off road · Return to track':p.returned>0?'Back on track':p.wrong?'Wrong way':p.flash>0?'Nitro full':p.hit>.15?'Contact':p.burn>.5?'Burnout':p.drift&&Math.abs(p.v)>8?'Drift':''
 map($('map'),all)
}
let elapsed=0
function showFinish(){
 motor?.finish()
 state='film';clear();elapsed=0
 document.body.classList.add('cinema');$('film').hidden=false
 const place=order(all).indexOf(all[0])+1
 winnings=award(id,place)
 $('placing').textContent=(place===1?'Victory':'P'+place)+'   /   '+time(all[0].time)+'  /  +'+winnings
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
 dialog('finish','Finish  /  '+(sorted.indexOf(all[0])+1)+' of '+drivers)
 $('info').innerHTML='<div class="money"><img src="tour/cash.webp" alt=""> +'+winnings+'</div>'
 for(const [j,b] of sorted.entries()){
  let p=document.createElement('p');p.innerHTML=(j+1)+' &nbsp; '+cars[b.id][2]+(b.i?'':' · YOU')+' <span>'+(b.time?time(b.time):'Racing')+'</span>'
  $('info').append(p)
 }
}
function gpuPopup(){
 const row=$('gpuModes');row.replaceChildren()
 for(const mode of modes){
  const b=document.createElement('button');b.textContent=mode;b.dataset.quality=mode
  b.setAttribute('aria-pressed',String(mode===quality))
  b.onclick=()=>{setQuality(mode);$('gpuPopup').hidden=true}
  row.append(b)
 }
 $('gpuNow').textContent=quality
 $('gpuPopup').hidden=false
 row.querySelector('[data-quality="'+(quality==='Ultra'?'High':quality==='High'?'Balanced':'Performance')+'"]')?.focus()
}
$('gpuKeep').onclick=()=>{$('gpuPopup').hidden=true}
const tickLocal=localRace({
 palette,fpsCounter,resetFps,
 display,engine:index=>motor?.setCar(cars[index][0]),assist:()=>assist,map,updateMap,setLight,music,defaults:()=>({camera:cameraMode,quality:profiles.indexOf(currentProfile()),light:document.querySelector('#light [aria-pressed="true"]').id}),
 enter(){
  if(state!=='garage'||starting||activeModal())return null
  state='local';clear();audio()
  document.body.classList.add('play')
  el.style.opacity=1
  return id
 },
 sound(on,field){
  const [p,q]=field
  motor?.(on&&!p.time,Math.abs(p.v)*3.6,p.throttle,p.boost)
  motor?.weather(on&&(!p.time||!q.time),p)
  motor?.wind(on&&!p.time?p.airflow:0,on&&!q.time?q.airflow:0)
  motor?.rivals(on&&!q.time?[{id:cars[q.id][0],kmh:Math.abs(q.v)*3.6,dist:3,pan:.6}]:[])
 },
 leave(){
  state='garage';clear();motor?.stop();music.setTheme('garage')
  document.body.classList.remove('play')
  resize();$('splitStart').focus()
 }
})
function frame(ms){
 requestAnimationFrame(frame)
 if(state==='brief'){pollBrief();return}
 if(state==='intro'){
  if(document.hidden||display.lost?.()){motor?.weather(false);last=ms;return}
  if(pollBrief()){countdown();return}
  const step=Math.max(0,Math.min(.18,(ms-last)/1000))
  introElapsed+=step
  last=ms
  if(introElapsed>=10){countdown();return}
  display.intro(introElapsed/10)
  motor?.weather(true,all[0])
  drawRace(step)
  return
 }
 if(state==='local'){
  const dt=Math.max(0,Math.min(.18,(ms-last)/1000));last=ms
  tickLocal(dt);if(fpsCounter.parentElement?.classList.contains('racing'))sampleFps(ms);return
 }
 poll()
 const dt=Math.min(.18,Math.max(0,(ms-last)/1000));last=ms
 if(state==='garage'){
  if(dirty&&active){dirty=false;const k=Math.min(devicePixelRatio*1.2,2.5,2400/el.clientWidth)
   display.showroom(active,angle,Math.round(el.clientWidth*k),Math.round(el.clientHeight*k),!!drag)}
  return
 }
 if(state==='film')return playFinish(dt)
 if(state==='pause'||state==='finish'||state==='loading')return
 if(display.lost?.()||!$('gpuPopup').hidden){
  // Graphics dropped out: hold the race still while the screen is frozen, then ask
  // which setting to continue with.
  if(display.lost?.()){gpuLost=true;$('notice').textContent='Graphics restarting…'}
  else $('notice').textContent=''
  last=ms;return
 }
 if(gpuLost){gpuLost=false;gpuPopup();last=ms;return}
 const k=input()
 if(state==='count'){delay-=dt;if(delay<=0)state='run'}
 else{
  accum+=dt
  while(accum>=1/120){clock+=1/120;simulate(all,k,1/120,clock);record(all,clock);accum-=1/120;if(all[0].time)break}
 }
 if(state==='run'&&quality==='Auto'&&clock>1)auto.sample(dt)
 const p=all[0];chase(p,dt)
 const rear=Boolean(pad.rear||keys.KeyC||rearPointer!==null)
 const side=(Number(!!keys.KeyE)-Number(!!keys.KeyQ))*Math.PI/2
 view=orbitView(view,cameraDrag?.angle??(side||pad.look||0),rear,dt)
 rearButton.classList.toggle('held',rear)
 const steer=grip?wheel:p.steer
 $('wheel').style.transform='rotate('+steer*94+'deg)'
 if(ms>=nextHud){nextHud=ms+40;hud();draftMeter($('draftMeter'),p)}
 // A failure in the 2D overlay must never stop the 3D picture from drawing.
 try{air(p,dt,currentProfile().trails,view)}catch(e){console.warn('trails',e)}
 drawRace(dt)
 sampleFps(ms)
 if(ms>=nextAudio||p.time){
  nextAudio=ms+30
  motor?.(state==='run',Math.abs(p.v)*3.6,k.gas||p.boost,p.boost)
  motor?.weather(state==='run'||state==='count',p)
  motor?.wind(state==='run'?p.airflow:0)
  const rolling=Math.abs(p.v)>2||p.burn>.3
  motor?.tyres(state==='run'&&rolling?Math.max(p.burn,(p.slip-.4)/.6):0,Math.abs(p.v))
  motor?.rivals(state==='run'?all.filter(b=>b.i&&!b.time).map(b=>({id:cars[b.id][0],kmh:Math.abs(b.v)*3.6,dist:Math.hypot(b.x-p.x,b.z-p.z),pan:Math.sin(Math.atan2(b.x-p.x,p.z-b.z)-p.a)})).filter(r=>r.dist<90).sort((a,b)=>a.dist-b.dist).slice(0,2):[])
 }
 if(motor&&state==='run'){
  // Only a fresh, real impact makes a sound, at most every 0.6 s; rubbing a wall stays quiet.
  if(p.hit>lastHit+.08&&clock-lastImpact>.6){lastImpact=clock;motor.play('impact'+(1+Math.floor(Math.random()*4)),Math.min(.7,.12+p.hit*1.3),.9+Math.random()*.2)}
  lastHit=p.hit
  for(const e of display.takeEvents?.()??[]){
   const d=Math.hypot(e.x-p.x,e.z-p.z);if(d>40)continue
   const g=(e.i===0?1:.45)*(1-d/40),pan=Math.sin(Math.atan2(e.x-p.x,p.z-e.z)-p.a)
   motor.play('pop'+(1+Math.floor(Math.random()*4)),(e.type==='backfire'?.45:.25)*g,.92+Math.random()*.16,e.i?pan:0)
  }
 }else display.takeEvents?.()
 if(p.time)showFinish()
}
choose(id);requestAnimationFrame(frame)
