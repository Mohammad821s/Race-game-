import {briefing,pollBrief} from './briefing.js'
import {soundtrack} from './soundtrack.js'
import {menuPad} from './menu-pad.js'
import {lobby,award,roster,usd,refreshGarageSummary} from './lobby.js'
import {cityHud} from './zone/minimap.js'
import {bigMap} from './zone/bigmap.js'
import {metres} from './zone/route.js'
import {GRADES,driftScore} from './drift.js'
import {driftShow} from './driftshow.js'
import {photoMode} from './photo.js'
import {drivers,course,difficulty,prize,enterCity,leaveCity} from './tour.js'
import {SECONDS} from './zone/flight.js'
import {finishes} from './finishes.js'
import {choices,kinds,swatch,paintOf,readPaint,defaultPaint,isLivery} from './paints.js'
import {appControls,startUpdates,keepFiles} from './app.js'
import {icon,field,segmented,toggle,ring} from './controls.js'
import {distanceOptions,renderDistance,setRenderDistance,profiles,resolution,adaptiveQuality} from './quality.js'
import {chase,draftMeter,wind,stickView,orbitView} from './chase.js'
import {record,replay,resetFilm,duration} from './replay.js'
import {handling,cars,tiers,acceleration} from './cars.js'
import {mobileWeather,forecast,nextWeather,weatherKind} from './weather.js'
import {thrifty,trackFiles,skyFiles,carFiles,fetchFiles} from './ahead.js'
import {loadCar,loadRacer,fetchAhead,setCarQuality,carQuality} from './vehicles.js'
import {graphics} from './scene.js'
import {IMPACT_LEVELS} from './impact.js'
import {software} from './software.js'
import {inApp,browserName,context,keepFailure,lastFailure,browserNotice,failureNotice} from './startup.js'
import {marina,canvas,lighting,day} from './art.js'
import {recordKey,bestLap,recordsReady,lapWatch} from './ghost.js'
import {length,points,rebuildCircuit,grid,simulate,order,recover,clamp,wrap} from './circuit.js'
import {createMotor,transmission} from './motor.js'
import * as perf from './perf.js'
import {perfPanel} from './perfpanel.js'
const $=id=>document.getElementById(id)
const air=wind($('streaks'))
let view=0, cameraDrag=null, rearPointer=null
const el=canvas(1,1);$('stage').append(el)
const gpu=!!context(el),app=inApp()
const display=gpu?graphics(el):software(el)
// Without 3D graphics the garage is only a painting and no race can start, so the button says what helps.
const READY=gpu?'Start race':'Open in browser'
// The software renderer cannot draw the 3D terrace, so it keeps the painted backdrop.
document.body.classList.toggle('flat',!gpu)
const auto=adaptiveQuality(gpu?(matchMedia('(pointer: coarse)').matches?1:2):0)
let quality='Auto',nextHud=0,nextAudio=0,gpuLost=false
let showFps=false,steady=false,fpsStart=null,fpsFrames=0
const fpsCounter=$('fps-counter'),fpsValue=$('fps-value')
try{showFps=localStorage.marinaShowFps==='on';steady=localStorage.rushSteady==='on'}catch{}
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
const sharp=()=>quality==='Auto'?auto.sharp:1
// LB and RB on a controller
function settingsTab(step){
 const tabs=[...$('settingsPanel').querySelectorAll('[data-tab]')]
 const next=tabs[(tabs.findIndex(b=>b.getAttribute('aria-pressed')==='true')+step+tabs.length)%tabs.length]
 next.click();next.focus()
}
// Off from the start for anyone who asked their device for less motion.
let shaken=!matchMedia('(prefers-reduced-motion: reduce)').matches
try{if(localStorage.rushShake)shaken=localStorage.rushShake==='on';$('driftTest').hidden=localStorage.rushDriftTest!=='on'}catch{}
// The view's lunge in a crash follows the same wish until the player picks a strength of their own.
let jolt=shaken?'medium':'off',handsMove=true,traffic='normal'
try{if(IMPACT_LEVELS.some(([k])=>k===localStorage.rushImpact))jolt=localStorage.rushImpact;handsMove=localStorage.rushHands!=='off';if(['off','few'].includes(localStorage.rushTraffic))traffic=localStorage.rushTraffic}catch{}
display.impact?.(jolt);display.hands?.(handsMove)
for(const [i,g] of GRADES.entries()){
 const b=document.createElement('button');b.type='button';b.textContent=g.key;b.tabIndex=-1
 b.setAttribute('aria-label','Test grade '+g.key)
 b.onclick=()=>{b.blur();if(state==='run')driftFx.grade(i,true)}
 $('driftTest').append(b)
}
function settingsPanels(){
 music.settings($('setSound'))
 const auto='Auto follows your frame rate. '+(matchMedia('(pointer: coarse)').matches?'Ultra needs a strong phone.':'Ultra loads the full size cars.')
 const quality_=segmented('Graphics quality',modes.map(m=>[m,m]),()=>quality,setQuality)
 for(const b of quality_.children)b.dataset.quality=b.dataset.value
 $('setGraphics').append(
  field('Quality',auto,quality_),
  field('Render distance','Longer views lower the frame rate',segmented('Render distance',distanceOptions.map(d=>[d,d]),renderDistance,setRenderDistance)),
  field('Steady 30 FPS','For phones that run hot or cannot hold 60. The race itself is the same',toggle('Steady 30 FPS',()=>steady,on=>{
   steady=on;auto.reset();resetFps();try{localStorage.rushSteady=on?'on':'off'}catch{}
  })),
  field('Show FPS','A small counter during the race',toggle('Show FPS',()=>showFps,on=>{
   showFps=on;fpsCounter.hidden=!on;resetFps()
   try{localStorage.marinaShowFps=on?'on':'off'}catch{}
  }))
 )
 cameraPick=segmented('Camera',[['normal','Normal'],['immersive','Immersive'],['cockpit','Cockpit']],()=>cameraMode,setCamera)
 const driver=()=>{try{return localStorage.rushDriver==='f'?'f':'m'}catch{return 'm'}}
 $('setDriving').append(
  field('Camera','Immersive sits low and close. Cockpit puts you in the driver\'s seat. V switches it in a race',cameraPick),
  field('Steering assist','Helps hold the line, never brakes for you',toggle('Steering assist',()=>assist,on=>{
   assist=on;try{localStorage.marinaAssist=on?'on':'off'}catch{}
  })),
  field('Shake and screen break','Moves the picture on big drift grades',toggle('Shake and screen break',()=>shaken,on=>{
   shaken=on;try{localStorage.rushShake=on?'on':'off'}catch{}
   if(!on)display.effects?.clear()
  })),
  field('City traffic','Other cars in Shibuya. They keep left and wait at red lights',segmented('City traffic',[['off','Off'],['few','Few'],['normal','Normal']],()=>traffic,level=>{
   traffic=level;try{localStorage.rushTraffic=level}catch{}display.traffic?.(level)
  })),
  field('Impact camera','The view lunges when you hit something. The car drives the same',segmented('Impact camera',IMPACT_LEVELS,()=>jolt,level=>{
   jolt=level;display.impact?.(level);try{localStorage.rushImpact=level}catch{}
  })),
  field('Hand motion','The driver takes new holds on the wheel in tight turns. Off keeps both hands fixed',toggle('Hand motion',()=>handsMove,on=>{
   handsMove=on;display.hands?.(on);try{localStorage.rushHands=on?'on':'off'}catch{}
  })),
  field('Drift test buttons','One button per grade during a race. They pay nothing',toggle('Drift test buttons',()=>!$('driftTest').hidden,on=>{
   $('driftTest').hidden=!on;try{localStorage.rushDriftTest=on?'on':'off'}catch{}
  })),
  field('Driver','Applies from the next race',segmented('Driver',[['m','Male'],['f','Female']],driver,d=>{try{localStorage.rushDriver=d}catch{}}))
 )
 const tabs=[...$('settingsPanel').querySelectorAll('[data-tab]')]
 const open=tab=>{
  for(const b of tabs)b.setAttribute('aria-pressed',String(b.dataset.tab===tab))
  for(const s of $('settingsPanel').querySelectorAll('[data-panel]'))s.hidden=s.dataset.panel!==tab
 }
 for(const b of tabs)b.onclick=()=>open(b.dataset.tab)
 open('sound')
 $('aboutBuild').textContent=$('build').textContent
 showPerf=perfPanel($('setPerformance'),$('settingsPanel'),perfSource)
 appControls($('settingsApp'))
}
let cameraPick,showPerf=()=>{}
// What the performance report says about the game. Read only when it is asked for.
const perfSource={canvas:el,scenes:display.holdings,browser:()=>({name:browserName(),inApp:app,webgl2:gpu}),failure:lastFailure,game:()=>{
 const p=currentProfile(),[w]=resolution(innerWidth,innerHeight,devicePixelRatio,p,gpu,sharp()),light=document.querySelector('#light [aria-pressed="true"]')
 return {version:$('build').textContent,quality,tier:p.label,steady30:steady,scale:Math.round(w/innerWidth*100)/100,distance:renderDistance(),
  car:cars[id].slice(1,3).join(' '),track:course.name,mode:state==='garage'?'garage':'race, '+drivers+' cars',
  weather:forecast?.name??'not chosen yet',time:light?.id??'',camera:cameraMode}
}}
let drawnView=0
function drawRace(dt,film,drivers=all){
 drawnView=film?0:view
 const p=currentProfile(),[w,h]=resolution(innerWidth,innerHeight,devicePixelRatio,p,gpu,sharp())
 display.drive(drivers,dt,w,h,film,p,film?0:view)
}
const carId=i=>cars[i][0]
let lastHit=0,lastImpact=-9,state='garage',id=0,seq=0,active,angle=2.37,paints=cars.map(c=>defaultPaint(c[0])),ctx,motor,muted=false,mode='',all=[],keys={},down={},clock=0,delay=0,accum=0,last=0,wheel=0,grip=null,drag=null,dirty=true,starting=false
// Saved as names since v16.19. Older garages stored list positions, readPaint translates them.
try{const saved=JSON.parse(localStorage.marinaGarage);if(cars[saved.id]){id=saved.id;saved.paints.slice(0,cars.length).forEach((value,i)=>{paints[i]=readPaint(carId(i),value,saved.finishVersion)})}}catch{}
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
 if(state==='garage'&&!gpu){c.width=innerWidth*r;c.height=innerHeight*r;marina(c)}
 dirty=true
}
window.addEventListener('resize',()=>{resize();photo?.resize()})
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
let x0,z0,dx,dz,turnIn=0
const still=matchMedia('(prefers-reduced-motion: reduce)')
function updateMap(){
 const xs=points.map(p=>p.x),zs=points.map(p=>p.z)
 x0=Math.min(...xs);z0=Math.min(...zs)
 dx=Math.max(...xs)-x0;dz=Math.max(...zs)-z0
 map($('route'))
}
const routes=new WeakMap()
function map(c,drivers){
 const g=c.getContext('2d'),w=c.width,h=c.height,scale=drivers?w*.86/Math.hypot(dx,dz):Math.min(w/dx,h/dz)*.86
 const xy=p=>[w/2+(p.x-x0-dx/2)*scale,h/2+(p.z-z0-dz/2)*scale]
 // The road itself never changes during a race: drawn once, then copied.
 let route=routes.get(c)
 if(route?.points!==points||route.w!==w||route.h!==h||route.race!==!!drivers){
  const own=document.createElement('canvas'),g=own.getContext('2d');own.width=w;own.height=h
  g.lineJoin='round';g.beginPath()
  for(let p of points)g.lineTo(...xy(p))
  g.closePath();g.lineWidth=w*.044;g.strokeStyle='#10111ea8';g.stroke();g.lineWidth=w*.019;g.strokeStyle='#fff';g.stroke()
  const [x,y]=xy(points[0]);g.fillStyle=drivers?'#d4ff36':'#ff393d';g.fillRect(x-7,y-4,14,8)
  routes.set(c,route={own,points,w,h,race:!!drivers})
 }
 g.clearRect(0,0,w,h);g.lineJoin='round';g.drawImage(route.own,0,0)
 if(drivers)for(let p of [...drivers].reverse()){
  const pos=xy(p)
  g.save();g.translate(...pos);g.rotate(p.a);g.fillStyle=p.i?'#ff744e':'#d4ff36';g.strokeStyle='#181322';g.lineWidth=3;g.beginPath()
  if(p.i)g.arc(0,0,8,0,7);else{g.moveTo(0,-17);g.lineTo(13,13);g.lineTo(0,8);g.lineTo(-13,13);g.closePath()}
  g.fill();g.stroke();g.restore()
 }
}
// Best laps of this car on this track, under the track name.
function updateRecord(){
 const own=wet=>bestLap(course.name,carId(id),wet),dry=own(false),wet=own(true)
 $('lapRecord').textContent=dry||wet?'Best lap: '+[dry&&time(dry)+' dry',wet&&time(wet)+' wet'].filter(Boolean).join(', '):'No lap record yet'
}
recordsReady.then(updateRecord)
function updatePrize(){
 updateRecord()
 $('earn').textContent='$'+prize(cars[id][4],course,difficulty,drivers,1).toLocaleString('en-US')
}
lobby(()=>id, previous=>{
 if(previous!==course){
  display.clearTrack?.()
  rebuildCircuit()
  updateMap()
 }
 if(!roster.includes(id))choose(roster[0])
 else{updatePrize();const now=seq;setTimeout(()=>{const idle=()=>now===seq&&state==='garage'&&!starting;if(active&&idle())fetchRace(idle)},1500)}
 ;($('start').disabled?$('setup'):$('start')).focus()
},()=>state==='garage'&&!starting)
updateMap()
function finishColor(){
 const own=carId(id),paint=paintOf(own,paints[id]),row=$('paints')
 active.paint(paint.color?paint:null)
 const finishOf=c=>kinds[c.kind]?.label||'Factory finish'
 if(row.dataset.car!==own){
  row.dataset.car=own;row.replaceChildren()
  const groups=new Map()
  for(const choice of choices(own)){
   // This car's own looks come first, then the shared paints by finish.
   const kind=['original','signature'].includes(choice.key)?'This car':finishOf(choice)
   if(!groups.has(kind)){
    const g=document.createElement('div');g.className='chips';g.setAttribute('role','group');g.setAttribute('aria-label',kind)
    groups.set(kind,g);row.append(g)
   }
   const b=document.createElement('button')
   b.type='button';b.dataset.paint=choice.key;b.title=choice.name+', '+finishOf(choice).toLowerCase()
   b.setAttribute('aria-label',b.title);b.style.setProperty('--p',swatch(choice))
   b.onclick=()=>{if(!active||starting)return;paints[id]=choice.key;finishColor()}
   groups.get(kind).append(b)
  }
  row.scrollLeft=0
 }
 $('paintname').textContent=paint.name;$('paintkind').textContent=finishOf(paint)
 for(const b of row.querySelectorAll('button'))b.setAttribute('aria-pressed',String(b.dataset.paint===paint.key))
 try{localStorage.marinaGarage=JSON.stringify({id,paints,finishVersion:3})}catch{}
 dirty=true
}
function busy(button,label,p){
 if(!button.classList.contains('loading')){button.classList.add('loading');button.setAttribute('aria-busy','true');button.replaceChildren();const l=document.createElement('span');l.className='busy-label';button.append(l)}
 ring(button,p);button.querySelector('.busy-label').textContent=label
}
function idle(button,text){button.classList.remove('loading');button.removeAttribute('aria-busy');button.textContent=text}
// A rival's colour: often its own signature or factory look, otherwise any garage paint.
function rivalPaint(i){
 const own=carId(i),list=choices(own)
 if(isLivery(own)||finishes[own]?.factoryLivery)return null
 const paint=Math.random()<.35?paintOf(own,defaultPaint(own)):list[Math.floor(Math.random()*list.length)]
 return paint.color?paint:null
}
async function choose(n){
 if(starting||state!=='garage')return
 const token=++seq,asked=performance.now()
 id=roster.includes(n)?n:roster[0];angle=2.37;turnIn=performance.now()
 if(active){active.obj.removeFromParent();active.release();active=null}
 const [,make,name,top,tier]=cars[id]
 updatePrize()
 $('garage').style.setProperty('--speed',top/580*100+'%')
 $('garage').style.setProperty('--power',acceleration(tier)/21*100+'%')
 $('tier').classList.toggle('divine',tier===5)
 $('tier').textContent=tiers[tier];$('count').textContent=(roster.indexOf(id)+1)+' of '+roster.length
 $('model').textContent=name;$('model').style.setProperty('--letters',Math.max(5,name.length))
 $('make').textContent=make;$('top').textContent=top
 {const f=handling(id);$('driftStat').textContent=(f.drift*10).toFixed(1);$('mass').textContent=f.mass.toLocaleString('en-US')}
 $('acc').textContent=(-Math.log(1-.55*100/top)*top/3.6/(.55*acceleration(tier))).toFixed(1)
 // Only the car is new: the terrace stays in view, the ring stands where the car will.
 $('start').disabled=true;busy($('start'),'Loading car',null);dirty=true
 if(!gpu)el.style.opacity=0
 // It only shows if loading takes a moment.
 const holder=$('carLoad');ring(holder,null,true);holder.querySelector('.load-name').textContent=terrace||!gpu?make+' '+name:'Opening the garage';holder.classList.remove('shown');holder.hidden=false
 const reveal=setTimeout(()=>holder.classList.add('shown'),160)
 try{
  let car=await loadCar(id,p=>{if(token===seq)ring(holder,p,true)})
  if(token!==seq){car.release();return}
  // Shaders are built before the car shows, so the ring keeps moving instead of freezing.
  ring(holder,null,true);await display.warm?.(car)
  if(token!==seq){car.release();return}
  active=car;finishColor();if(!gpu)el.style.opacity=1;turnIn=performance.now();$('start').disabled=false;idle($('start'),READY)
  await opened
  await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))
  if(token===seq){if(!firstShown){firstShown=true;perf.noteOnce('firstFrame',performance.now());perf.loaded('garage',0);startUpdates();setTimeout(keepFiles,4000)};perf.note('car',performance.now()-asked)
   // Once this one stands, the files of the race and the cars on either side come down quietly.
   const idle=()=>token===seq&&state==='garage'&&!starting
   setTimeout(()=>{if(idle())fetchRace(idle)},1500)}
 }catch(e){console.error(e);if(token===seq){$('start').disabled=false;idle($('start'),'Retry')}}
 finally{if(token===seq){clearTimeout(reveal);holder.hidden=true;holder.classList.remove('shown')}}
}
let firstShown=false
// The terrace fades in once, when all of it has arrived. After that it never leaves the screen.
let terrace=false
if(gpu)el.style.opacity=0
const opened=gpu&&display.openGarage?Promise.race([display.openGarage(),new Promise(r=>setTimeout(r,10000))]).catch(e=>console.warn('garage',e)).then(()=>{
 terrace=true;dirty=true;turnIn=performance.now()
 requestAnimationFrame(()=>requestAnimationFrame(()=>{el.style.opacity=1}))
}):Promise.resolve()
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
 const menu=type==='cars',box=$('overlay').firstElementChild
 box.className='win '+({cars:'wide',finish:'results'}[type]||'');$('subtitle').textContent=''
 box.querySelector('.win-foot').hidden=menu;$('close').hidden=type==='finish'
 // Restart only from the pause menu; after the finish "Race again" does the same.
 $('restart').hidden=type!=='pause'
 $('resume').textContent=type==='finish'?'Race again':'Resume'
 if(!menu)$('resume').focus()
}
$('roster').onclick=()=>{
 dialog('cars','Choose a car')
 $('subtitle').textContent=roster.length+' cars, fastest first'
 const list=roster.slice().sort((a,b)=>cars[b][3]-cars[a][3]),grid_=document.createElement('div')
 grid_.className='cargrid';$('info').append(grid_)
 list.forEach(i=>{
  const [,make,name,top,tier]=cars[i]
  const b=document.createElement('button')
  b.innerHTML='<small>'+make+'</small><b>'+name+'</b><span>'+top+' km/h</span><em>'+tiers[tier]+'</em>'
  b.style.setProperty('--fill',Math.round(top/6)+'%')
  if(tier===5)b.classList.add('divine')
  b.setAttribute('aria-pressed',String(i===id))
  b.onclick=()=>{$('overlay').hidden=true;choose(i);$('start').focus()};grid_.append(b)
 })
 ;(grid_.querySelector('[aria-pressed=true]')||grid_.firstElementChild)?.focus()
}
// Normal, Immersive or Cockpit (first person, in every car with a cabin: hands.mjs checks the hands on the wheel).
const CAMERAS=['normal','immersive','cockpit']
let cameraMode='normal'
try{if(CAMERAS.includes(localStorage.marinaCamera))cameraMode=localStorage.marinaCamera}catch{}
display.camera?.(cameraMode)
function setCamera(mode){
 cameraMode=mode;display.camera?.(mode);cameraPick?.sync()
 try{localStorage.marinaCamera=mode}catch{}
}
let assist=true
try{assist=localStorage.marinaAssist!=='off'}catch{}
function openPanel(panel) {
 if (starting || document.querySelector('dialog[open]')) return
 if (state === 'run' || state === 'count') pause()
 panel.showModal()
}
$('help').onclick = () => openPanel($('settingsPanel'))
$('music').onclick = () => openPanel($('musicPanel'))
$('settingsClose').onclick = () => $('settingsPanel').close()
settingsPanels()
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
 state='pause';motor?.weather(false);motor?.(false,0,false,false);clear();dialog('pause','Paused');$('subtitle').textContent=course.name
 $('info').innerHTML='<dl class="facts"><div><dt>Time</dt><dd>'+time(clock)+'</dd></div><div><dt>Position</dt><dd>'+(order(all).indexOf(all[0])+1)+' of '+drivers+'</dd></div><div><dt>Driven</dt><dd>'+Math.max(0,all[0].s/1000).toFixed(2)+' km</dd></div></dl><div class="row"></div>'
 for (const [label,id,mark] of [...(canPhoto()?[['Photo','photo','camera']]:[]),['Music','music','music'],['Settings','help','gear']]) {
  const button=document.createElement('button')
  button.innerHTML=icon(mark)+label
  button.onclick=()=>$(id).click()
  $('info').lastElementChild.append(button)
 }
}
$('pause').onclick=pause
// Photo Mode. The race is not touched: no step, no clock, no sound. Leaving goes back to the state it came from.
const canPhoto=()=>!!photo&&!!all[0]&&!starting
let photoFrom=null,asleep=[]
const photo=display.photo?photoMode({display,track:()=>course.name,car:()=>all[0],exit:closePhoto,
 mood:m=>course.free?display.photo.light()===m||veil(SKY[m],SKY[weatherKind()],()=>display.photo.mood(m)):display.photo.mood(m),
 size:()=>resolution(innerWidth,innerHeight,devicePixelRatio,profiles[mobileWeather?2:3],gpu),
 shutter:()=>{audio();motor?.play('shutter',.9)}}):null
$('photo').hidden=!photo
function openPhoto(){
 if(!canPhoto()||!['run','count','pause'].includes(state)||activeModal()||display.lost?.()||gpuLost||!$('gpuPopup').hidden)return
 photoFrom={state,view:drawnView}
 if(state!=='pause'){motor?.weather(false);motor?.(false,0,false,false)}
 clear();view=photoFrom.view
 state='photo';$('overlay').hidden=true
 // Letters and money that are moving on the HUD hold still too.
 asleep=document.getAnimations().filter(a=>a.playState==='running');for(const a of asleep)a.pause()
 document.body.classList.add('photo')
 photo.enter(all)
}
function closePhoto(){
 if(state!=='photo')return
 const turning=photo.leave();document.body.classList.remove('photo')
 // The city was photographed at another hour: it goes back to its own behind a cover, the race waits.
 if(turning?.then){state='sky';veil('Shibuya','Back to the race',()=>turning.then(backFromPhoto))}
 else backFromPhoto()
}
function backFromPhoto(){
 view=photoFrom.view;state=photoFrom.state
 if(!display.lost?.())drawRace(0)
 for(const a of asleep)try{a.play()}catch{}
 asleep=[];keys={};pad={}
 if(state==='pause'){view=0;$('overlay').hidden=false;$('resume').focus()}
 auto.reset();resetFps();last=performance.now()
}
$('photo').onclick=openPhoto
// The full map of the city: a tap on the small one, or M. The game stands still behind it and goes on from the same moment.
let cityMapBox=null
function openMap(){
 if(!course.free||!['run','count'].includes(state)||activeModal()||display.lost?.()||gpuLost||!$('gpuPopup').hidden)return
 motor?.weather(false);motor?.(false,0,false,false);clear();state='map'
 cityMapBox??=bigMap({small:()=>mobileWeather,closed(){
  if(state!=='map')return
  keys={};pad={};auto.reset();resetFps();last=performance.now();state=delay>0?'count':'run'
 }})
 cityMapBox.open(all[0])
}
{let from=null;const small=$('map');small.onpointerdown=e=>{from=course.free&&!e.button?{x:e.clientX,y:e.clientY,t:e.timeStamp}:null}
 small.onpointerup=e=>{if(from&&Math.hypot(e.clientX-from.x,e.clientY-from.y)<14&&e.timeStamp-from.t<600){e.preventDefault();openMap()}from=null}}
// A cover over the picture while the city changes its light. `job` starts once the cover is dark.
const SKY={day:'Day',sunset:'Sunset',night:'Night',clear:'Clear sky',cloudy:'Clouds',rain:'Rain',storm:'Storm'}
let veiled=false
async function veil(title,line,job){
 if(veiled)return
 veiled=true
 const cover=$('cityLoad'),[a,b]=cover.children,old=[a.textContent,b.textContent]
 a.textContent=title;b.textContent=line;cover.classList.add('turn');cover.hidden=false
 try{await new Promise(r=>setTimeout(r,300));await job()}
 finally{
  cover.classList.add('out')
  setTimeout(()=>{cover.hidden=true;cover.classList.remove('turn','out');a.textContent=old[0];b.textContent=old[1];veiled=false},420)
 }
}
// Time of day and weather of the city, changed on the spot: the Sky button, T, or the pause window.
{const box=$('citySky'),want={}
 const show=()=>{for(const [id,k]of[['skyHour','hour'],['skyWeather','weather']])for(const b of $(id).children)b.setAttribute('aria-pressed',String(b.dataset.is===want[k]))}
 const now=()=>({hour:document.body.classList.contains('sunset')?'sunset':document.body.classList.contains('day')?'day':'night',weather:weatherKind()})
 const drive=()=>{keys={};pad={};auto.reset();resetFps();last=performance.now();if(state==='sky')state='run'}
 function openSky(){
  if(!course.free||!display.sky||state!=='run'||veiled||activeModal()||display.lost?.()||gpuLost||!$('gpuPopup').hidden)return
  motor?.weather(false);motor?.(false,0,false,false);clear();state='sky';Object.assign(want,now());show();box.showModal();$('skyGo').focus()
 }
 for(const [id,k]of[['skyHour','hour'],['skyWeather','weather']])$(id).onclick=e=>{const b=e.target.closest('button');if(b){want[k]=b.dataset.is;show()}}
 $('skyClose').onclick=()=>box.close()
 let going=false
 box.addEventListener('close',()=>{if(!going)drive()})
 $('skyGo').onclick=()=>{
  const was=now(),{hour,weather}=want
  if(hour===was.hour&&weather===was.weather)return box.close()
  going=true;box.close()
  veil(SKY[hour],SKY[weather],async()=>{
   try{setLight(hour);await display.sky(hour,weather===was.weather?null:weather)}
   finally{going=false;drive()}
  })
 }
 $('toSky').onclick=openSky;$('pauseSky').onclick=()=>{resume();openSky()}
 window.addEventListener('keydown',e=>{if(e.code==='KeyT'&&!e.repeat&&!e.ctrlKey&&!e.metaKey&&!e.altKey)openSky()})
}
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
  await readyRace(button)
  $('overlay').hidden=true;begin()
 }catch(e){
  // The old race is gone and the new one is not there, so the garage is the only place that works.
  idle(button,text);lined=null;$('back').onclick();raceFailed(e,()=>$('start').click())
 }
 finally{starting=false;for(const b of $('overlay').querySelectorAll('button'))b.disabled=false;if(button.classList.contains('loading'))idle(button,text)}
}
// Once more by itself with the same settings and the same rivals: a dropped line or a graphics reset is often over a moment later.
async function readyRace(button){
 for(let go=1;;go++)try{return await prepareRace(button)}
 catch(e){
  failed(e,go)
  if(go===2)throw e
  busy(button,'Trying again',null)
 }
}
// What went wrong, where and when. Stays on the device for the Performance report.
function failed(e,tries){
 console.error('race start',tries,e);e.kept=true
 keepFailure({message:String(e?.message||e).slice(0,300),step:tries>1&&/are gone/.test(e?.message)?lastFailure().step:perf.stepNow('raceStart'),tries,time:new Date().toISOString().slice(0,19).replace('T',' ')+' UTC',quality,track:course.name,version:$('build').textContent})
}
function raceFailed(e,again){if(!e.kept)failed(e,1);failureNotice(lastFailure(),again)}
let lined=null
// The next race while the player is in the garage or reads the results: its rivals and weather are drawn, its files come down quietly.
let drawn=null
const raceKey=()=>[id,course.name,difficulty,drivers].join()
const sceneFiles=drivers=>trackFiles(course,profiles.indexOf(currentProfile())<2,drivers)
// The cars next to this one come before the rivals, and no more than three rivals: another car or track draws others.
async function fetchRace(on){
 if(!gpu||thrifty()||carQuality())return
 if(drawn?.key!==raceKey())drawn={key:raceKey(),slots:grid(id)}
 const key=drawn.key
 const rivals=carFiles(drawn.slots.slice(1,4).map(b=>cars[b.id][0])),same=()=>on()&&key===raceKey()
 await fetchFiles([...skyFiles(nextWeather(),currentProfile().reflection>0),...sceneFiles()],{on:same})
 if(state==='garage')for(const d of [1,-1])if(same())await fetchAhead(step(d))
 if(same())await fetchFiles(rivals,{on:same})
}
// Picks the field, loads each rival in its own colour, then readies the track and the GPU.
async function prepareRace(button){
 const rivals=drivers-1,total=rivals+1,asked=performance.now();perf.loading('raceStart')
 // After a graphics reset everything that lived on the card is made again first.
 await display.recover?.()
 if(display.lost?.())throw Error('The graphics of this device are gone (WebGL context lost)')
 busy(button,'Rivals 0 / '+rivals,0)
 for(const b of all.slice(1)){b.car?.obj.removeFromParent();b.car?.release()}
 display.clearCars?.()
 const slots=lined||(drawn?.key===raceKey()?drawn.slots:grid(id));lined=slots;drawn=null;slots[0].car=active
 // Sky and scenery come down next to the rivals, not after them.
 fetchFiles([...(thrifty()?[]:skyFiles(nextWeather(),currentProfile().reflection>0)),...sceneFiles(false)],{many:6,priority:'auto'})
 let done=0
 const came=await Promise.allSettled(slots.slice(1).map(async b=>{
  b.car=await loadRacer(b.id);b.car.paint(rivalPaint(b.id))
  done++;busy(button,'Rivals '+done+' / '+rivals,done/total/2)
 }))
 all=slots;const missing=came.find(r=>r.status==='rejected');if(missing)throw missing.reason
 perf.stage('raceStart','rivals')
 // The ring on the button is the only sign of loading: the garage stays as it is.
 busy(button,'Preparing track',.5)
 await display.prepare(all,currentProfile(),(part,p)=>busy(button,'Preparing track',part===3?null:.5+(part-1+(p??0))*.2))
 lined=null;busy(button,'Ready',1);perf.note('race',performance.now()-asked);perf.loaded('raceStart');setTimeout(keepFiles,20000)
}
$('back').onclick=()=>{
 motor?.stop();watch.stop();updateRecord();drift.reset();driftFx.clear(true)
 $('overlay').hidden=true;state='garage';document.body.classList.remove('play');$('race').hidden=true;$('garage').hidden=false
 display.clearCars?.()
 for(let b of all.slice(1)){b.car?.obj.removeFromParent();b.car?.release()}
 active.restore?.();active.restore=null;all=[];active.obj.rotation.z=0;
 if(course.free){leaveCity();swapCourse();refreshGarageSummary();updatePrize()}
 document.body.classList.remove('city')
 resize();clear();music.setTheme('garage');$('start').focus()
}
function swapCourse(){display.clearTrack?.();rebuildCircuit();updateMap()}
// The city is home: from the garage, from a paused or finished race, and by itself when the game opens.
async function goCity(button=$('toCity')){
 if(!gpu||starting)return
 if(state!=='garage')$('back').onclick()
 if(!active)return
 const text=button.textContent
 enterCity();swapCourse()
 starting=true;document.querySelector('.collection').inert=true;audio()
 $('start').disabled=true;$('garage').inert=true;state='loading'
 try{all=[];await readyRace(button);begin();idle(button,text)}
 catch(e){
  document.body.classList.remove('play','city');$('garage').hidden=false
  display.clearCars?.();active.restore?.();active.restore=null;all=[];lined=null;state='garage';dirty=true;idle(button,text)
  leaveCity();swapCourse();refreshGarageSummary();raceFailed(e,()=>goCity())
 }
 finally{document.querySelector('.collection').inert=false;starting=false;$('start').disabled=false;$('garage').inert=false;$('cityLoad').hidden=true}
}
$('toCity').onclick=()=>goCity($('toCity'))
$('cityBack').onclick=()=>{if(!starting&&(state==='pause'||state==='finish'))goCity($('toCity'))}
$('toGarage').onclick=()=>{if(state==='run'&&course.free)$('back').onclick()}
const watch=lapWatch()
const drift=driftScore(),driftFx=driftShow({display,motor:()=>motor,shaken:()=>shaken})
let introElapsed=0
const skipIntro=document.createElement('button')
skipIntro.id='skipIntro'
skipIntro.hidden=true
skipIntro.innerHTML='Skip'+icon('next')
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
// The flight over (or left early): on the tracks the lights count down, in the city the car is there at once.
function arrive(){countdown();if(course.free){delay=0;state='run'}}
function startIntro(){
 if(!display.intro)return countdown()
 state='intro'
 introElapsed=0
 last=performance.now()
 $('race').hidden=true
 skipIntro.hidden=false
}
skipIntro.onclick=arrive
// The first look at the city: a flight over the crossing, once a visit. A tap or any key and the wheel is yours.
let flown=new URLSearchParams(location.search).has('noflight')
window.addEventListener('pointerdown',e=>{if(state==='intro'&&course.free&&introElapsed>.4&&!skipIntro.contains(e.target))arrive()})
function begin(){
 resetFps();auto.reset();nextHud=nextAudio=0
 motor?.stop();motor?.setCar(cars[id][0]);lastHit=0
 resetFilm()
 lastLapMusic=false
 drift.reset();driftFx.clear(true)
 watch.start(recordKey(course.name,carId(id),forecast.rain>0))
 music.setTheme(course.theme)
 clear();document.body.classList.add('play');$('garage').hidden=true;$('race').hidden=true;state='brief';delay=3;clock=accum=0
 document.body.classList.toggle('city',!!course.free)
 const fly=course.free&&!flown&&!still.matches&&!!display.intro
 if(fly)display.intro(0)
 drawRace(0)
 // The city has no grid, no briefing and no lights: the car just stands there, ready.
 if(course.free){flown=true;fly?startIntro():arrive();return}
 briefing(all,music,startIntro)
 last=performance.now();hud()
}
$('start').onclick=async()=>{
 if(!gpu)return browserNotice(app,gpu)
 if(!active)return choose(id)
 if(starting)return
 starting=true;document.querySelector('.collection').inert=true;audio()
 $('start').disabled=true;$('garage').inert=true
 // The garage stops drawing while the grid is built, so it never takes the car back.
 state='loading'
 try{
  all=[]
  await readyRace($('start'))
  begin();idle($('start'),READY)
 }catch(e){
  // Back to a garage that works: the rivals that came are let go, the player's car gets its own parts back.
  document.body.classList.remove('play');$('garage').hidden=false
  display.clearCars?.();for(const b of all.slice(1)){b.car?.obj.removeFromParent();b.car?.release()}
  active.restore?.();active.restore=null;all=[];lined=null;state='garage';dirty=true;idle($('start'),'Retry race')
  raceFailed(e,()=>$('start').click())
 }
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
const navigate = menuPad(() => activeModal() || (state === 'photo' && photo.scope) || ($('overlay').hidden ? document : $('overlay')))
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
 if (!controller) { pad = {}; was = []; photo?.noPad(); return }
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
 if (state !== 'photo') photo?.noPad()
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
 if (state === 'photo') photo.pad(controller, pressed, tap, navigate)
 else if (modal===$('tour') && tap(3)) $('apply').click()
 else if (modal===$('settingsPanel') && (tap(4) || tap(5))) settingsTab(tap(5) ? 1 : -1)
 else if (modal && (tap(1) || state === 'map' && (tap(9) || tap(8)))) modal.close()
 else if (state === 'map') cityMapBox.pad(controller, pressed, tap)
 else if (driving) {
  if (tap(9)) pause()
  else if (tap(8)) openPhoto()
  else if (tap(12)) openMap()
  if (tap(3)) reset()
 } else if (state === 'film') {
  if (tap(0) || tap(1)) end()
 } else if (!modal && !$('overlay').hidden && tap(1)) {
  if (state === 'finish') $('back').click()
  else resume()
 } else if (!modal && state === 'pause' && tap(9)) resume()
 else if (!modal && state === 'pause' && tap(8)) openPhoto()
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
 if(state==='photo')return photo.key(event)
 if(state==='intro'){
  event.preventDefault()
  if(!event.repeat&&(course.free||['Enter','Escape','Space'].includes(code)))arrive()
  if(state!=='run'||!/^(Arrow|Key[WASD])/.test(code))return      // in the city the key that ends the flight drives at once
 }
 if (activeModal()) return
 if (state === 'film') {
  if (['Space','Enter','Escape'].includes(code) && !event.repeat) end()
  return
 }
 if (!$('overlay').hidden) {
  if (code === 'Escape') state === 'finish' ? $('back').click() : resume()
  if (state === 'pause' && code === 'KeyP') photo ? openPhoto() : resume()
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
 if (code === 'KeyP' && photo) openPhoto()
 else if (code === 'KeyP' || code === 'Escape') pause()
 if (code === 'KeyR') reset()
 if (code === 'KeyM') openMap()
 if (code === 'KeyV') setCamera(CAMERAS[(CAMERAS.indexOf(cameraMode)+1)%CAMERAS.length])
}
window.onkeyup = event => { if (state === 'photo') photo.key(event); keys[event.code] = false }
window.onblur = () => { photo?.release(); pause() }
document.onvisibilitychange = () => { if (document.hidden) pause() }
function input(){
 const k={assist,turn:grip?wheel:Number(!!(keys.KeyD||keys.ArrowRight))-Number(!!(keys.KeyA||keys.ArrowLeft)),gas:down.gas||keys.KeyW||keys.ArrowUp,brake:down.brake||keys.KeyS||keys.ArrowDown,nitro:down.boost||keys.Space}
 if(!k.turn)k.turn=pad.turn||0
 k.gas||=pad.gas;k.brake||=pad.brake;k.nitro||=pad.nitro
 for(let b of $('pedals').children)b.classList.toggle('held',!!k[b.id==='boost'?'nitro':b.id])
 return k
}
function time(t){const c=Math.round(t*100);return Math.floor(c/6000)+':'+(c%6000/100).toFixed(2).padStart(5,'0')}
function ghostGap(){
 const gap=state==='run'?watch.gap(clock):null,box=$('ghostGap')
 box.hidden=gap===null
 if(gap===null)return
 box.classList.toggle('ahead',gap<0)
 $('gap').textContent=(gap<0?'-':'+')+Math.abs(gap).toFixed(2)
}
// Slip angle: between where a car points and where it travels (radians; 0 below walking pace).
function slideAngle(b){
 const s=Math.sin(b.a),c=Math.cos(b.a),u=b.vx*s-b.vz*c,v=b.vx*c+b.vz*s
 return Math.atan2(v,Math.max(1,Math.abs(u)))
}
function hud(){
 const p=all[0]
 if (!lastLapMusic && course.laps > 1 && p.gate > (course.laps-1)*90) {
  lastLapMusic=true
  music.setTheme('final')
 }
 // Speed over the ground: in a donut or a drift the car moves sideways, so the forward speed alone reads low.
 const v=Math.round(Math.hypot(p.vx,p.vz)*3.6),q=grip?wheel:p.steer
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
 ghostGap()
 const lapNews=watch.news(clock)
 $('notice').textContent=course.free?(p.flash>0?'Nitro full':p.hit>.15?'Contact':p.burn>.5?'Burnout':p.drift&&Math.abs(p.v)>8?'Drift':''):p.miss?'Returning to track':p.off?'Off road · Return to track':p.returned>0?'Back on track':p.wrong?'Wrong way':lapNews?(lapNews.old?'New best lap ':'Lap saved ')+time(lapNews.time):p.flash>0?'Nitro full':p.hit>.15?'Contact':p.burn>.5?'Burnout':p.drift&&Math.abs(p.v)>8?'Drift':''
 if(course.free)tellWay(cityHud($('map'),p,mobileWeather));else{map($('map'),all);tellWay(null)}
}
// The next turn on the way to the pin on the city map, top left.
let told=''
function tellWay(q){
 const line=!q?'':q==='there'?'there':[q.way,metres(q.to),metres(q.left),q.fresh?1:''].join('|')
 if(line===told)return
 told=line;const box=$('way');box.hidden=!line
 if(!line)return
 const [way,to,left,fresh]=line.split('|');box.classList.toggle('fresh',!!fresh)
 box.querySelector('use').setAttribute('href','icons/ui.svg#'+({left:'turnleft',right:'turnright',back:'turnback',round:'turnback'}[way]||'pin'))
 box.querySelector('strong').textContent=way==='there'?'Arrived':way==='round'?'Turn round':to
 box.querySelector('small').textContent=way==='there'?'':(fresh?way==='end'?'New route':'New route · ':'')+(way==='end'?fresh?'':'to the pin':left+(fresh?'':' to go'))
}
let elapsed=0
function showFinish(){
 // A drift across the line still pays.
 driftFx.event(drift.bank(),cars[id][4]);driftFx.clear()
 motor?.finish()
 state='film';clear();elapsed=0
 document.body.classList.add('cinema');$('film').hidden=false
 const place=order(all).indexOf(all[0])+1
 winnings=award(id,place)
 $('placing').textContent=(place===1?'Victory':'P'+place)+'   /   '+time(all[0].time)+'   /   +'+winnings
}
$('skip').onclick=()=>{if(state==='film')end()}
function playFinish(dt){
 elapsed+=dt
 if(elapsed>=duration)return end()
 const film=replay(all,elapsed)
 $('shot').textContent='Finish replay'
 drawRace(dt*film.rate,film,film.cars)
}
function end(){
 motor?.stop()
 document.body.classList.remove('cinema');$('film').hidden=true
 state='finish';clear()
 fetchRace(()=>state==='finish'&&!starting)
 const sorted=order(all)
 const place=sorted.indexOf(all[0])+1,best=sorted[0].time
 dialog('finish',place===1?'Victory':['','','Second','Third'][place]||'Finished '+place+'th')
 $('subtitle').textContent=course.name+', '+course.laps+' lap'+(course.laps>1?'s':'')
 $('info').innerHTML='<div class="purse"><span>Prize money</span><strong>+'+winnings+'</strong>'+(driftFx.total?'<span>Drift</span><strong>+'+usd(driftFx.total)+'</strong>':'')+'</div><ol class="standings"></ol>'
 for(const [j,b] of sorted.entries()){
  const li=document.createElement('li')
  li.innerHTML='<b>'+(j+1)+'</b><span>'+cars[b.id][1]+' '+cars[b.id][2]+'</span><time>'+(!b.time?'Still racing':j?'+'+(b.time-best).toFixed(2):time(b.time))+'</time>'
  if(!b.i)li.className='you'
  $('info').lastElementChild.append(li)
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
function frame(ms){
 requestAnimationFrame(frame)
 // Steady 30: leave out the screen's refreshes in between. The race counts its own time, so nothing else changes.
 if(steady&&ms-last<28&&ms>=last&&(state==='run'||state==='count'||state==='intro'||state==='film'))return
 if(state==='brief'){pollBrief();return}
 if(state==='intro'){
  if(document.hidden||display.lost?.()){motor?.weather(false);last=ms;return}
  if(pollBrief()||course.free&&introElapsed>.4&&[...navigator.getGamepads?.()||[]].some(p=>p?.buttons.some(b=>b.pressed))){arrive();return}
  const step=Math.max(0,Math.min(.18,(ms-last)/1000))
  introElapsed+=step
  last=ms
  const length=course.free?SECONDS:10
  if(introElapsed>=length){arrive();return}
  display.intro(introElapsed/length)
  motor?.weather(true,all[0])
  drawRace(step)
  return
 }
 poll()
 const dt=Math.min(.18,Math.max(0,(ms-last)/1000));last=ms
 if(state!=='run')perf.rest()
 if(state==='garage'){
  // Off phones the garage always gets the race's bloom, sun flare and grade: it draws one frame per change.
  // A short turn onto its mark when a car arrives. Otherwise the garage only draws when something changes.
  const t=still.matches?1:Math.min(1,(ms-turnIn)/850),ease=1-(1-t)**4
  if((active||gpu)&&(terrace||!gpu)&&(dirty||t<1)){
   dirty=!!active&&t<1
   const p=currentProfile(),[w,h]=gpu?resolution(innerWidth,innerHeight,devicePixelRatio,p,gpu):[0,1].map(i=>Math.round([el.clientWidth,el.clientHeight][i]*Math.min(devicePixelRatio*1.2,2.5,2400/el.clientWidth)))
   const tall=innerWidth<innerHeight,flat=innerHeight<520,tier=Math.max(profiles.indexOf(p),mobileWeather?0:2)
   display.showroom(active,angle-(1-ease)*.55,w,h,!gpu?!!drag:tall?{x:.5,y:.43,free:1.02,tier}:{x:.665,y:flat?.5:.53,free:flat?.56:.62,tier})
  }
  return
 }
 if(state==='photo'){
  // A lost graphics context ends Photo Mode. The race then asks for a lighter setting as usual.
  if(display.lost?.())gpuLost=true
  else if(gpuLost)closePhoto()
  else photo.frame(dt)
  return
 }
 if(state==='film')return playFinish(dt)
 if(state==='pause'||state==='map'||state==='sky'||state==='finish'||state==='loading')return
 if(display.lost?.()||!$('gpuPopup').hidden){
  // Graphics dropped out: hold the race still while the screen is frozen, then ask
  // which setting to continue with.
  if(display.lost?.()){gpuLost=true;$('notice').textContent='Graphics restarting…'}
  else $('notice').textContent=''
  last=ms;return
 }
 if(gpuLost){gpuLost=false;gpuPopup();last=ms;return}
 if(state==='run')perf.frame(ms)
 showPerf(ms)
 const k=input()
 if(state==='count'){delay-=dt;if(delay<=0)state='run'}
 else{
  accum+=dt
  perf.begin('physics')
  while(accum>=1/120){clock+=1/120;simulate(all,k,1/120,clock);watch.step(all[0],clock);driftFx.event(drift.step(all[0]),cars[id][4]);record(all,clock);accum-=1/120;if(all[0].time)break}
  perf.end()
 }
 if(state==='run'&&quality==='Auto'&&clock>1){const was=auto.level,now=auto.sample(dt,steady);if(now!==was)perf.tierChanged(profiles[was].label,profiles[now].label)}
 const p=all[0];chase(p,dt)
 p.ghost=p.time?null:watch.pose(clock)
 const rear=Boolean(pad.rear||keys.KeyC||rearPointer!==null)
 const side=(Number(!!keys.KeyE)-Number(!!keys.KeyQ))*Math.PI/2
 view=orbitView(view,cameraDrag?.angle??(side||pad.look||0),rear,dt)
 rearButton.classList.toggle('held',rear)
 perf.begin('hud')
 const steer=grip?wheel:p.steer
 $('wheel').style.transform='rotate('+steer*94+'deg)'
 if(ms>=nextHud){nextHud=ms+40;hud();draftMeter($('draftMeter'),p)}
 // A failure in the 2D overlay must never stop the 3D picture from drawing.
 try{air(p,dt,currentProfile().trails,view)}catch(e){console.warn('trails',e)}
 driftFx.update(dt,drift.live)
 perf.end()
 drawRace(dt)
 perf.begin('audio')
 sampleFps(ms)
 if(ms>=nextAudio||p.time){
  nextAudio=ms+30
  motor?.(state==='run',Math.abs(p.v)*3.6,k.gas||p.boost,p.boost,p.sm?{rev:p.rev,limit:p.limit}:null)
  motor?.weather(state==='run'||state==='count',p)
  motor?.wind(state==='run'?p.airflow:0)
  const rolling=Math.abs(p.v)>2||p.burn>.3
  // Burnouts, donuts and drifts (slide model) have their own tyre loop; normal driving keeps the old squeal.
  motor?.tyres(state==='run'&&rolling&&!p.sm?Math.max(p.burn,(p.slip-.4)/.6):0,Math.abs(p.v))
  motor?.skid(state==='run'&&p.sm?p.spin:0,p.sm?slideAngle(p):0,Math.hypot(p.vx,p.vz),!!forecast.rain)
  motor?.rivals(state==='run'?all.filter(b=>b.i&&!b.time).map(b=>({id:cars[b.id][0],kmh:Math.abs(b.v)*3.6,dist:Math.hypot(b.x-p.x,b.z-p.z),pan:Math.sin(Math.atan2(b.x-p.x,p.z-b.z)-p.a)})).filter(r=>r.dist<90).sort((a,b)=>a.dist-b.dist).slice(0,2):[])
 }
 if(motor&&state==='run'){
  // Only a fresh, real impact makes a sound, at most every 0.6 s; rubbing a wall stays quiet.
  if(p.hit>lastHit+.08&&clock-lastImpact>.6){lastImpact=clock;motor.play('impact'+(1+Math.floor(Math.random()*4)),Math.min(.7,.12+p.hit*1.3),.9+Math.random()*.2)}
  lastHit=p.hit
  // Exhaust pops, each heard with its own flame.
  for(const e of display.takeEvents?.()??[]){
   const d=Math.hypot(e.x-p.x,e.z-p.z);if(d>40)continue
   const g=(e.i===0?1:.45)*(1-d/40),pan=Math.sin(Math.atan2(e.x-p.x,p.z-e.z)-p.a)
   motor.play(e.sample,e.gain*g,e.rate,e.i?pan:0,e.cut)
  }
 }else display.takeEvents?.()
 perf.end()
 if(p.time)showFinish()
}
// The game opens in the city. ?garage, a browser without the graphics, or a failed load open the garage as before.
const home=gpu&&!app&&!new URLSearchParams(location.search).has('garage')
if(home)$('cityLoad').hidden=false
choose(id).then(()=>{if(home&&active&&state==='garage'&&!starting)return goCity();$('cityLoad').hidden=true},()=>{$('cityLoad').hidden=true});requestAnimationFrame(frame)
if(!gpu||app)browserNotice(app,gpu)
