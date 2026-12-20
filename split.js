import {icon,ring} from './controls.js'
import {briefing,pollBrief} from './briefing.js'
import {cars} from './cars.js'
import {fleet} from './lobby.js'
import {course,events,localCourse} from './tour.js'
import {rebuildCircuit,grid,simulate,recover,order,laps} from './circuit.js'
import {loadRacer} from './vehicles.js'
import {choices,paintOf} from './paints.js'
import {chase,wind,draftMeter} from './chase.js'
import {profiles,resolution} from './quality.js'

import {transmission} from './motor.js'
const icons=['keyboard','pad'].map(icon)
const keyboard='keys'
const name=d=>d===keyboard?'Keyboard + mouse':'Controller '+(d+1)
const device=d=>'<span class="device">'+icons[Number(d!==keyboard)]+'<strong>'+name(d)+'</strong></span>'
const pads=()=>Array.from(navigator.getGamepads?.()||[]).filter(p=>p&&p.connected!==false&&p.buttons.length>=4)
const time=t=>Math.floor(t/60)+':'+(t%60).toFixed(2).padStart(5,'0')
// Normal, Immersive and Cockpit in turn, as V does in a solo race.
const CAMERAS=['normal','immersive','cockpit'],nextCamera=(c,dir)=>CAMERAS[(CAMERAS.indexOf(c)+dir+CAMERAS.length)%CAMERAS.length]
export function localRace({garagePaint,fpsCounter,resetFps,display,enter,leave,assist,sound,map,updateMap,setLight,music,defaults,engine}){
 const button=document.getElementById('splitStart')
 if(!display.split||!matchMedia('(any-pointer:fine)').matches||navigator.userAgentData?.mobile||
    /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent)||navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1)return
 button.hidden=false
 const root=document.createElement('div')
 const trails=[]
 root.id='duel';root.hidden=true;document.body.append(root)
 let phase='',seats,field,held,previous,clock,delay,accum,paused,missing,initial,notice,devices,closing
 const owner=d=>seats.findIndex(s=>s?.d===d)
 const full=()=>seats.every(Boolean)
 const votes=()=>seats.filter(s=>s?.exit).length
 function action(label,key){return '<button type="button" tabindex="-1" data-action="'+key+'">'+label+'</button>'}
 let original,track,light,settings,volume
 // Each seat starts with the paint this car wears in the garage.
 const paintFor=s=>paintOf(cars[s.id][0],s.colors[s.id]??garagePaint(s.id))
 const wear=s=>{const paint=paintFor(s);s.car.paint(paint.color?paint:null)}
 function switchTrack(next){
  if(course===next)return
  display.clearTrack()
  localCourse(next)
  rebuildCircuit()
  updateMap()
 }
 function release(s){
  s?.car?.release()
  if(s)s.car=null
 }
 async function preview(s){
  s.failed=false
  const token=++s.token
  release(s)
  s.image=null
  try{
   s.share=null
   const car=await loadRacer(s.id,p=>{
    if(token!==s.token||phase!=='select')return
    s.share=p;const view=root.querySelectorAll('.slot')[seats.indexOf(s)]?.querySelector('.carView')
    if(view&&!s.image)ring(view,p,true)
   },s.quality===3)
   if(!seats.includes(s)||phase!=='select'||token!==s.token){car.release();return}
   s.car=car
   wear(s)
   const canvas=document.createElement('canvas')
   canvas.width=720;canvas.height=310
   display.preview(car,canvas)
   s.image=canvas
  }catch(e){
   if(token!==s.token||!seats.includes(s))return
   console.error(e)
   s.failed=true
   release(s)
   notice='This car did not load. Change car or press Ready to retry.'
  }
  if(phase==='select')lobby()
 }
 function options(s,i){
  const rows=[['car','Car',cars[s.id].slice(1,3).join(' ')],['camera','Camera',s.camera],['quality','Graphics',profiles[s.quality].label]]
  if(s.car?.paints.length)rows.splice(1,0,['color','Paint',paintFor(s).name])
  if(!i)rows.push(['series','Series',track.formula?'Formula':'Road cars'],['track','Track',track.name],['light','Time',light],['game','Engine',volume.game.value+'%'],['music','Music',volume.music.value+'%'])
  return rows
 }
 function adjust(s,i,row,dir){
  const cycle=(list,v)=>list[(list.indexOf(v)+dir+list.length)%list.length]
  if(row==='music'||row==='game'){
   const slider=volume[row]
   slider.value=Number(slider.value)+dir*5
   slider.oninput()
   return
  }
  if(row==='color'){
   const list=choices(cars[s.id][0])
   s.colors[s.id]=list[(list.findIndex(c=>c.key===paintFor(s).key)+dir+list.length)%list.length].key
   wear(s)
   display.preview(s.car,s.image)
  }
  if(row==='camera')s.camera=nextCamera(s.camera,dir)
  if(row==='quality')s.quality=cycle([0,1,2,3],s.quality)
  if(row==='car')s.id=cycle(fleet(track.formula),s.id)
  if(row==='quality'||row==='car')preview(s)
  if(i||!['series','track','light'].includes(row))return
  if(row==='light')light=cycle(['day','sunset','night'],light)
  if(row==='track')track=cycle(events.filter(t=>t.formula===track.formula&&!t.free),track)
  if(row==='series')track=events.find(t=>t.formula!==track.formula&&!t.free)
  for(const seat of seats){
   if(!seat)continue
   seat.ready=false
   if(row==='series'){
    seat.menu=null;seat.cursor=0;seat.id=fleet(track.formula)[0]
    preview(seat)
   }
  }
 }
 function lobby(){
  root.className='selecting'
  root.innerHTML='<div class="duelTitle"><h2>Split screen</h2><p>'+track.name+', '+track.laps+' laps, '+light+', '+(track.formula?'Formula':'road cars')+'</p></div><div class="duelSlots">'+seats.map((s,i)=>{
   const label=i?'Right side':'Left side, host'
   const heading='<small>'+label+'</small>'
   if(!s)return '<div class="slot empty">'+heading+action(i?'Join right':'Join left',i?'right':'left')+'<p>Move '+(i?'right':'left')+' to join</p></div>'
   return '<div class="slot"><div class="playerHead">'+heading+device(s.d)+'</div><div class="carView"></div>'+
    options(s,i).map(([key,title,value],index)=>'<div class="setting '+(index===s.cursor?'chosen':'')+'"><span>'+title+'</span>'+action('‹','minus'+index)+(key==='car'?action(value+' ▾','list'):'<b>'+value+'</b>')+action('›','plus'+index)+'</div>').join('')+
    (s.menu!=null?'<div class="carList">'+fleet(track.formula).map((id,n)=>action(cars[id].slice(1,3).join(' '),'pick'+n)).join('')+'</div>':'')+
    '<div class="duelActions">'+action(s.ready?'Ready ✓':'Ready','ready')+action(s.exit?'Cancel exit':'Exit','exit')+'</div><p>'+(s.d===keyboard?'Arrows pick and change, L lists cars, Enter is ready, Esc leaves':'D-pad picks and changes, X lists cars, A is ready, B leaves')+'</p></div>'
  }).join('')+'</div><div class="duelHint">'+(missing?'Reconnect controller':votes()?'Waiting for both exit votes':notice|| (full()?'Both players press Ready to race':'Use keyboard and mouse with a controller, or two controllers. Press a button to connect one.'))+
   (!seats.some(Boolean)?action('Back','exit'):'')+'</div>'
  seats.forEach((s,i)=>{
   if(s?.menu!=null){
    const item=root.querySelectorAll('.slot')[i].querySelector('.carList').children[s.menu]
    item.className='highlight'
    item.scrollIntoView({block:'nearest'})
   }
   if(s?.image)root.querySelectorAll('.slot')[i].querySelector('.carView').replaceChildren(s.image)
   else if(s&&!s.failed)ring(root.querySelectorAll('.slot')[i].querySelector('.carView'),s.share??null,true)
  })
  if(!full()){
   const bench=document.createElement('div')
   bench.className='bench'
   bench.innerHTML=[keyboard,...devices].filter(d=>owner(d)<0).map(device).join('')
   root.querySelector('.empty').append(bench)
  }
 }
 function finish(){
  if(phase==='loading'){closing=true;wait('Returning to the garage',null);return}
  if(field.length)display.clearCars()
  for(const seat of seats)release(seat)
  switchTrack(original)
  setLight(settings.light,false)
  document.getElementById('hud').append(fpsCounter)
  field=[];phase='';root.hidden=true;root.replaceChildren()
  document.body.classList.remove('dueling')
  leave()
 }
 // The lobby stays on screen, the line under it carries the ring.
 function wait(text,p){
  const line=root.querySelector('.duelHint');if(!line)return
  let label=line.querySelector('span:not(.ring)')
  if(!label||p===0){line.innerHTML='<span></span>';label=line.firstChild}
  if(text)label.textContent=text
  if(p!==undefined)ring(line,p)
 }
 async function start(){
  phase='loading';lobby();wait('Preparing '+track.name+'. Esc or B votes to leave',0)
  try{
   switchTrack(track)
   setLight(light,false)
   engine(seats[0].id)
   music.setTheme(track.theme)
   field=grid(seats[0].id,seats[1].id)
   for(const b of field){
    const seat=seats[b.i]
    b.car=seat.car
    b.profile=profiles[seat.quality]
    b.camera=seat.camera
   }
   await display.prepare(field,field[0].profile,(part,p)=>wait('',part===3?null:.1+(part-1+(p??0))*.4))
   draw(0)
   await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))
  }catch(e){
   console.error(e);display.clearCars()
   for(const seat of seats)seat.car?.restore?.()
   field=[];phase='select'
   if(closing)return finish()
   seats.forEach(s=>s.ready=false);notice='Loading failed. Ready up to retry.';lobby();return
  }
  phase='race'
  if(closing)return finish()
  clock=accum=0;delay=3
  root.className='racing'
  root.innerHTML=seats.map((s,i)=>'<div class="lane"><div class="draftMeter" hidden></div><div class="laneTop"><small></small>'+action('Exit','exit')+'</div><div class="message"></div><div class="local-speedo"><strong class="local-speed"></strong><label>KM/H</label><div class="local-gear"></div><small class="local-padGauge"></small></div></div>').join('')+
   '<canvas class="localMap" width="320" height="320"></canvas>'
  root.querySelectorAll('.lane').forEach((lane,i)=>{
   const canvas=document.createElement('canvas')
   canvas.className='splitWind'
   lane.prepend(canvas)
   trails[i]=wind(canvas,true)
  })
  resetFps();root.append(fpsCounter)
  phase='brief'
  briefing(field,music,true,()=>{phase='race';held={}})
 }
 function draw(dt){
  const profile=profiles[Math.max(...seats.map(s=>s.quality))]
  display.split(field,dt,...resolution(innerWidth,innerHeight,devicePixelRatio,profile,true))
 }
 function command(d,key,pad){
  if(!phase||closing)return
  const i=owner(d),s=seats[i]
  if(!s){
   if(phase!=='select'||full())return
   if(key==='exit'&&!seats.some(Boolean))return finish()
   if(key!=='left'&&key!=='right')return
   const j=Number(key==='right')
   if(seats[j])notice='That side is taken. Choose the other one.'
   else{
    seats[j]={d,padId:pad?.id,id:track.formula===original.formula?initial:fleet(track.formula)[0],ready:false,exit:false,colors:{},cursor:0,token:0,...settings}
    preview(seats[j])
    notice=''
   }
   lobby();return
  }
  if(phase==='select'&&!s.ready&&!missing){
   const ids=fleet(track.formula)
   if(s.menu!=null){
    if(key==='ready'||/^pick\d+$/.test(key)){
     s.id=ids[key==='ready'?s.menu:Number(key.slice(4))]
     s.menu=null;preview(s)
    }else if(key==='exit'||key==='list')s.menu=null
    else if(['up','down','left','right'].includes(key))s.menu=(s.menu+ids.length+(['up','left'].includes(key)?-1:1))%ids.length
    lobby();return
   }
   if(key==='list'||key==='camera'&&d!==keyboard){
    s.cursor=0;s.menu=ids.indexOf(s.id);lobby();return
   }
  }
  if(key==='exit'){
   s.exit=!s.exit
   if(!full()||votes()===2)return finish()
   if(phase==='loading')wait(votes()?'Waiting for the other player to agree to leave':'Preparing '+track.name+'. Esc or B votes to leave')
  }
  if(phase==='select'){
   if(missing&&key!=='exit')return
   notice=''
   const rows=options(s,i)
   s.cursor=Math.min(s.cursor,rows.length-1)
   if(!s.ready){
    if(key==='up'||key==='down')s.cursor=(s.cursor+rows.length+(key==='up'?-1:1))%rows.length
    const click=/^(minus|plus)(\d+)$/.exec(key)
    if(click&&rows[+click[2]])s.cursor=+click[2]
    if(click||key==='left'||key==='right')adjust(s,i,rows[s.cursor][0],key==='left'||click?.[1]==='minus'?-1:1)
   }
   if(key==='ready'){
    if(s.image)s.ready=!s.ready
    else if(s.failed)preview(s)
    else notice='Wait for the car preview'
   }
   if(full()&&!votes()&&seats.every(x=>x.ready)&&!missing)return start()
   lobby()
  }else if(phase==='race'){
   if(key==='camera')field[i].camera=nextCamera(field[i].camera,1)
   if(key==='ready'&&paused&&!missing)paused=false
   if(key==='reset'&&!paused&&!votes()&&!missing&&delay<=0&&!field[i].time&&!field[i].cool)recover(field[i],field)
  }
 }
 function key(e){
  if(!phase)return
  e.stopImmediatePropagation()
  if(e.ctrlKey||e.metaKey||e.altKey)return
  e.preventDefault()
  held[e.code]=e.type==='keydown'
  if(!held[e.code]||e.repeat)return
  const k={KeyL:'list',KeyV:'camera',ArrowUp:'up',ArrowDown:'down',KeyW:'up',KeyS:'down',KeyA:'left',ArrowLeft:'left',KeyD:'right',ArrowRight:'right',Enter:'ready',Escape:'exit',KeyR:'reset'}[e.code]
  if(k)command(keyboard,k)
 }
 for(const type of ['keydown','keyup'])window.addEventListener(type,key,true)
 function pointer(e){
  if(phase==='brief')return
  if(!phase)return
  const i=owner(keyboard),j=Number(e.clientX>=innerWidth/2)
  if(!root.contains(e.target)||(i>=0?i!==j:full()||!!seats[j]&&!!e.target.closest?.('.slot'))||e.pointerType==='touch'){
   e.stopImmediatePropagation();e.preventDefault();return
  }
  if(e.type!=='click')return
  e.preventDefault();e.stopImmediatePropagation()
  const target=e.target.closest('[data-action]')
  if(!target||!e.detail)return
  const lane=target.closest('.slot,.lane')
  if(i<0&&lane&&seats[j])return
  if(lane&&[...lane.parentNode.children].indexOf(lane)!==j)return
  command(keyboard,target.dataset.action)
 }
 for(const t of ['pointerdown','pointerup','mousedown','mouseup','click','dblclick','contextmenu','auxclick','wheel'])window.addEventListener(t,pointer,{capture:true,passive:false})
 window.addEventListener('blur',()=>{if(phase){held={};if(phase!=='select')paused=true}})
 function poll(){
  const connected=pads(),ids=connected.map(p=>p.index)
  let changed=String(ids)!==String(devices)
  devices=ids
  const lost=seats.filter(s=>s&&s.d!==keyboard&&!connected.some(p=>p.index===s.d&&p.id===s.padId))
  if(missing!==!!lost.length)changed=true
  missing=lost.length>0
  if(missing&&phase==='select'&&!full()){
   for(const s of lost){release(s);seats[owner(s.d)]=null}
   notice='Controller disconnected. Join again.';changed=true;missing=false
  }
  if(missing&&phase!=='select')paused=true
  if(changed&&phase==='select')lobby()
  const inputs=new Map()
  for(const p of connected){
   const d=p.index,s=seats[owner(d)]
   if(s&&p.id!==s.padId)continue
   const b=p.buttons.map(t=>t.pressed||t.value>.14),x=p.axes[0]||0
   const now={camera:b[2],up:b[12]||p.axes[1]<-.55,down:b[13]||p.axes[1]>.55,left:b[14]||x<-.55,right:b[15]||x>.55,ready:b[0]||b[9],exit:b[1],reset:b[3]}
   const before=previous.get(d)
   previous.set(d,now)
   if(before)for(const k in now)if(now[k]&&!before[k]){command(d,k,p);break}
   if(!phase)return
   inputs.set(d,{turn:Math.abs(x)>.13?Math.sign(x)*(Math.abs(x)-.13)/.87:+!!b[15]-+!!b[14],
    gas:b[7]||p.axes[1]<-.55,brake:b[6]||p.axes[1]>.55,nitro:b[0],rear:b[11]})
  }
  for(const d of previous.keys())if(!ids.includes(d))previous.delete(d)
  inputs.set(keyboard,{turn:+!!(held.KeyD||held.ArrowRight)-+!!(held.KeyA||held.ArrowLeft),
   gas:held.KeyW||held.ArrowUp,brake:held.KeyS||held.ArrowDown,nitro:held.Space,rear:held.KeyC})
  return seats.map(s=>({...inputs.get(s?.d),assist:assist()}))
 }
 function tick(dt){
  if(phase==='brief'){pollBrief();return}
  const inputs=poll()
  if(phase!=='race')return
  const done=field.every(b=>b.time)
  const frozen=paused||missing||votes()||done||display.lost()
  if(!frozen){
   if(delay>0)delay-=dt
   else{
    accum+=dt
    while(accum>=1/120){
     clock+=1/120;simulate(field,inputs,1/120,clock);accum-=1/120
    }
   }
  }
  const running=!frozen&&delay<=0
  sound(running,field)
  const leader=order(field)[0]
  for(const b of field){
   const lane=root.children[b.i],s=seats[b.i]
   lane.querySelector('button').textContent=s.exit?'Cancel exit':'Exit'
   lane.querySelector('.message').textContent=missing?'Reconnect controller':
    votes()?s.exit?'Waiting for exit vote':'Exit? Esc / B to agree':
    paused?'Enter / A to resume':display.lost()?'Restarting graphics':
    b.time?(leader===b?'Winner':'2nd place')+' · '+time(b.time):
    delay>0?Math.ceil(delay):b.wrong?'Wrong way':b.off?'Off track':''
   lane.querySelector('small').textContent=(leader===b?'1st':'2nd')+' / 2 · Lap '+Math.min(laps,Math.ceil(b.gate/90))+'/'+laps+' · '+time(b.time||clock)
   // Speed over the ground (a sliding car moves partly sideways).
   const dial=lane.querySelector('.local-speedo'),v=Math.round(Math.hypot(b.vx,b.vz)*3.6)
   dial.querySelector('strong').textContent=v
   dial.querySelector('.local-gear').textContent=b.v<-.05?'R':b.boost?'N₂O':'G'+transmission(v).gear
   dial.querySelector('small').textContent='N₂O '+Math.round(b.charge*100)+'%'
   dial.style.setProperty('--v',Math.min(280,280*v/(cars[b.id][3]*1.19))+'deg')
   dial.style.setProperty('--accent',b.boost?'#55eaff':'#d4ff36')
   chase(b,frozen?0:dt);b.view=inputs[b.i].rear?Math.PI:0
   draftMeter(lane.querySelector('.draftMeter'),b)
   trails[b.i](b,frozen?0:dt,profiles[s.quality].trails,b.view)
  }
  if(!display.lost()&&(!frozen||!field[0].drawn)){
   map(root.querySelector('.localMap'),field)
   draw(dt)
   display.takeEvents();field[0].drawn=true
  }
 }
 button.onclick=()=>{
  if(phase)return
  initial=enter()
  if(initial==null)return
  original=track=course
  settings=defaults()
  light=settings.light
  const panel=document.createElement('div')
  music.settings(panel)
  const [game,song]=panel.querySelectorAll('input')
  volume={game,music:song}
  phase='select';field=[];seats=[null,null];held={};previous=new Map()
  paused=missing=closing=false;devices=pads().map(p=>p.index);notice=''
  document.body.classList.add('dueling');root.hidden=false
  lobby()
 }
 return tick
}
