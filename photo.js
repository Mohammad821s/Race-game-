import {icon,segmented,toggle,ring} from './controls.js'
import {clamp,wrap} from './circuit.js'
import {mobileWeather} from './weather.js'
import {FILTERS} from './darkroom.js'
// Photo Mode: the race stands still while the player flies a drone around it and takes pictures.
// This file flies the drone, draws the controls and saves the photo. The picture itself is display.photo in scene.js.
const LEASH=300 // metres from the player's car
const LENS=[100,8] // widest and longest lens, vertical degrees
const SPEED=[1.5,70] // metres a second at both ends of the slider
const scaled=([a,b],p)=>a*(b/a)**p,share=([a,b],v)=>Math.log(v/a)/Math.log(b/a)
const still=matchMedia('(prefers-reduced-motion: reduce)')

export function photoMode({display,size,track,car,shutter,exit,mood}){
 const root=document.createElement('section');root.id='photoMode';root.hidden=true
 root.setAttribute('aria-label','Photo Mode')
 root.innerHTML=`<div id="photoView"></div><div id="photoGrid" aria-hidden="true" hidden></div><div id="photoFocus" aria-hidden="true" hidden></div>
 <button id="photoExit">${icon('left')}Race</button>
 <div id="photoPanel" class="win"><button id="photoFold" aria-expanded="true" aria-controls="photoTools"><span>Camera</span>${icon('down')}</button><div id="photoTools"></div></div>
 <div id="photoStick" aria-label="Move the drone" role="application"><i></i></div>
 <div id="photoLift"><button class="icon" data-lift="1" aria-label="Up">${icon('up')}</button><button class="icon" data-lift="-1" aria-label="Down">${icon('down')}</button></div>
 <button id="photoShoot" aria-label="Take the photo"><span></span></button>
 <p id="photoNote" role="status" hidden></p><button id="photoShare" hidden>${icon('share')}Share photo</button><div id="photoWait" hidden></div><div id="photoFlash" hidden></div>`
 document.body.append(root)
 const $=id=>root.querySelector('#'+id),view=$('photoView'),stick=$('photoStick'),panel=$('photoPanel')

 // ---- what the camera is set to ----
 const cam={x:0,y:0,z:0,yaw:0,pitch:0,roll:0,fov:54},goal={yaw:0,pitch:0,roll:0,fov:54},speed={x:0,y:0,z:0}
 const keep={filter:'none',grid:false,pace:.5,aperture:.55} // stays from one visit to the next
 let exposure=0,blur=false,lock=false,orbit=null,focus={x:0,y:0,z:0},focusNow=10
 let open=false,ready=false,busy=false,dirty=true,start=null,held={},lift=0,push=[0,0],pad=null,waiting=null,noteTimer=0,finger=false

 // ---- panel ----
 const row=(label,control,out)=>{const r=document.createElement('div');r.className='photo-row';const b=document.createElement('b');b.textContent=label;r.append(b,control);if(out)r.append(out);return r}
 const syncs=[]
 // Every slider runs from 0 to 100, as menu-pad.js expects. Double click puts it back.
 function slider(label,get,set,text,home){
  const input=document.createElement('input'),out=document.createElement('output')
  input.type='range';input.min=0;input.max=100;input.step=.5;input.setAttribute('aria-label',label)
  const sync=()=>{
   const p=get()*100
   if(document.activeElement!==input||Math.abs(input.value-p)>2)input.value=p
   input.style.setProperty('--at',p+'%')
   const t=text();if(out.textContent!==t){out.textContent=t;input.setAttribute('aria-valuetext',t)}
  }
  input.oninput=()=>{set(input.value/100);dirty=true;sync()}
  input.onpointerup=()=>input.blur()
  input.ondblclick=()=>{set(home());dirty=true;sync()}
  syncs.push(sync)
  return row(label,input,out)
 }
 const onoff=(label,get,set)=>{const t=toggle(label,get,v=>{set(v);dirty=true;sync()});syncs.push(t.sync);return row(label,t)}
 const choice=(label,options,get,set)=>{const s=segmented(label,options,get,v=>{set(v);dirty=true});syncs.push(s.sync);return s}
 // The middle of the slider is zero and holds on to it a little.
 const middle=(p,reach)=>{const v=(p-.5)*2*reach;return Math.abs(v)<reach*.03?0:v}
 const filters=choice('Colour filter',Object.entries(FILTERS).map(([k,f])=>[k,f.label]),()=>keep.filter,k=>{keep.filter=k});filters.id='photoFilters'
 const pages={
  Lens:[
   slider('Zoom',()=>share(LENS,goal.fov),p=>{goal.fov=scaled(LENS,p)},()=>Math.round(12/Math.tan(goal.fov*Math.PI/360))+' mm',()=>share(LENS,start?.fov??54)),
   slider('Roll',()=>goal.roll/180+.5,p=>{goal.roll=middle(p,90)},()=>Math.round(goal.roll)+'°',()=>.5),
   onoff('Blur background',()=>blur,v=>{blur=v;if(v)aim();if(v)say(finger?'Tap the picture to focus':'Click the picture to focus')}),
   slider('Blur amount',()=>keep.aperture,p=>{keep.aperture=p},()=>Math.round(keep.aperture*100)+'%',()=>.55)],
  Light:[
   slider('Exposure',()=>exposure/4+.5,p=>{exposure=Math.round(middle(p,2)*10)/10},()=>(exposure>0?'+':'')+exposure.toFixed(1)+' EV',()=>.5),
   choice('Time of day, only for the photo',[['day','Day'],['sunset','Sunset'],['night','Night']],()=>open&&display.photo.light(),m=>Promise.resolve(mood(m)).then(()=>{dirty=true;sync()}))],
  Filter:[filters],
  Drone:[
   slider('Speed',()=>keep.pace,p=>{keep.pace=p},()=>{const v=scaled(SPEED,keep.pace);return (v<10?v.toFixed(1):Math.round(v))+' m/s'},()=>.5),
   onoff('Look at my car',()=>lock,setLock),
   onoff('Grid',()=>keep.grid,v=>{keep.grid=v})]
 }
 const tabs=document.createElement('div');tabs.className='seg';tabs.setAttribute('role','group');tabs.setAttribute('aria-label','Camera settings');$('photoTools').append(tabs)
 for(const [name,rows] of Object.entries(pages)){
  const b=document.createElement('button'),page=document.createElement('div');b.type='button';b.textContent=name;page.className='photo-page';page.append(...rows)
  b.onclick=()=>{for(const o of tabs.children)o.setAttribute('aria-pressed',String(o===b));for(const o of root.querySelectorAll('.photo-page'))o.hidden=o!==page}
  tabs.append(b);$('photoTools').append(page)
 }
 tabs.firstChild.click()
 function fold(shut){panel.classList.toggle('shut',shut);$('photoFold').setAttribute('aria-expanded',String(!shut))}
 $('photoFold').onclick=()=>fold(!panel.classList.contains('shut'))
 function sync(){for(const s of syncs)s();$('photoGrid').hidden=!keep.grid}
 // A clicked button gives the keyboard back to the drone. A controller keeps its place.
 root.addEventListener('click',e=>{if(e.detail)e.target.closest('button')?.blur();sync()})
 function say(text,seconds=4){
  clearTimeout(noteTimer);$('photoNote').textContent=text;$('photoNote').hidden=!text
  if(text)noteTimer=setTimeout(()=>{$('photoNote').hidden=true},seconds*1000)
 }

 // ---- look: mouse, finger, pinch ----
 const touches=new Map();let pinch=0,tap=null
 const hands=touch=>{finger=touch;root.classList.toggle('touch',touch)}
 root.addEventListener('pointerdown',e=>hands(e.pointerType==='touch'),true)
 function turn(dx,dy){
  // The same swipe turns a long lens less.
  const k=.0044*Math.min(1.3,goal.fov/54)*(finger?1.35:1)
  if(lock&&orbit){orbit.around=wrap(orbit.around+dx*k*1.4);orbit.up=clamp(orbit.up+dy*k*1.2,-.1,1.5)}
  else{goal.yaw+=dx*k;goal.pitch=clamp(goal.pitch-dy*k,-1.55,1.55)}
  dirty=true
 }
 view.onpointerdown=e=>{
  if(!ready)return
  view.setPointerCapture(e.pointerId);touches.set(e.pointerId,[e.clientX,e.clientY])
  tap=touches.size===1&&e.button===0?{x:e.clientX,y:e.clientY,at:e.timeStamp,far:0}:null;pinch=0
 }
 view.onpointermove=e=>{
  const was=touches.get(e.pointerId);if(!was)return
  const dx=e.clientX-was[0],dy=e.clientY-was[1];touches.set(e.pointerId,[e.clientX,e.clientY])
  if(tap)tap.far=Math.max(tap.far,Math.hypot(e.clientX-tap.x,e.clientY-tap.y))
  if(touches.size===1)return turn(dx,dy)
  const [a,b]=[...touches.values()],gap=Math.hypot(a[0]-b[0],a[1]-b[1])
  if(pinch&&gap)zoom(pinch/gap)
  pinch=gap
 }
 view.onpointerup=view.onpointercancel=view.onlostpointercapture=e=>{
  if(!touches.delete(e.pointerId))return
  pinch=0
  if(tap&&e.type==='pointerup'&&tap.far<9&&e.timeStamp-tap.at<450)focusAt(e.clientX,e.clientY)
  tap=null
 }
 view.oncontextmenu=e=>e.preventDefault()
 root.addEventListener('wheel',e=>{if(!e.target.closest('#photoPanel'))zoom(Math.exp(clamp(e.deltaY,-240,240)*.0011))},{passive:true})
 function zoom(k){goal.fov=clamp(goal.fov*k,LENS[1],LENS[0]);dirty=true;sync()}
 const way=()=>({x:Math.sin(cam.yaw)*Math.cos(cam.pitch),y:Math.sin(cam.pitch),z:-Math.cos(cam.yaw)*Math.cos(cam.pitch)})
 function focusAt(px,py){
  if(!blur||!ready||busy)return
  // Depth is measured along the view, so the point lies on the ray through the tap.
  const depth=Math.min(display.photo.depthAt(px/innerWidth,py/innerHeight),1500)
  if(!(depth>0))return
  const t=Math.tan(cam.fov*Math.PI/360),u=(px/innerWidth*2-1)*t*innerWidth/innerHeight,v=(1-py/innerHeight*2)*t,r=-cam.roll*Math.PI/180
  // Roll turns the picture around its middle.
  const a=u*Math.cos(r)-v*Math.sin(r),b=u*Math.sin(r)+v*Math.cos(r),f=way(),s=Math.sin(cam.yaw),c=Math.cos(cam.yaw),sp=Math.sin(cam.pitch),cp=Math.cos(cam.pitch)
  focus={x:cam.x+depth*(f.x+a*c-b*s*sp),y:cam.y+depth*(f.y+b*cp),z:cam.z+depth*(f.z+a*s+b*c*sp)}
  const m=$('photoFocus');m.hidden=false;m.style.left=px+'px';m.style.top=py+'px'
  m.getAnimations().forEach(x=>x.cancel())
  m.animate([{transform:'scale(1.5)',opacity:0},{transform:'none',opacity:1,offset:.2},{opacity:1,offset:.7},{opacity:0}],{duration:1100,easing:'ease-out'}).onfinish=()=>{m.hidden=true}
  dirty=true
 }

 // First focus: the car when it is in the picture, otherwise whatever is in the middle.
 function aim(){
  const s=subject(),f=way(),x=s.x-cam.x,y=s.y-cam.y,z=s.z-cam.z,depth=x*f.x+y*f.y+z*f.z,reach=depth*Math.tan(cam.fov*Math.PI/360)
  if(depth>.5&&Math.sqrt(Math.max(0,x*x+y*y+z*z-depth*depth))<reach*Math.max(1,innerWidth/innerHeight))focus=s
  else focusAt(innerWidth/2,innerHeight/2)
 }

 // ---- fly: stick, buttons, keys, controller ----
 const thumb=stick.firstElementChild
 let grab=null
 function steer(e){
  const b=stick.getBoundingClientRect(),r=b.width/2
  let x=(e.clientX-b.left-r)/(r*.72),y=(e.clientY-b.top-r)/(r*.72);const l=Math.hypot(x,y);if(l>1){x/=l;y/=l}
  push=[x,-y];thumb.style.transform=`translate(${x*r*.62}px,${y*r*.62}px)`
 }
 stick.onpointerdown=e=>{grab=e.pointerId;stick.setPointerCapture(grab);steer(e)}
 stick.onpointermove=e=>{if(e.pointerId===grab)steer(e)}
 stick.onlostpointercapture=()=>{grab=null;push=[0,0];thumb.style.transform=''}
 for(const b of $('photoLift').children){
  b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);lift=+b.dataset.lift;b.classList.add('held')}
  b.onlostpointercapture=()=>{lift=0;b.classList.remove('held')}
  b.oncontextmenu=e=>e.preventDefault()
 }
 const subject=()=>({x:car().x,y:.7+display.photo.over(car().x,car().z),z:car().z})
 function setLock(on){
  lock=on;orbit=null;dirty=true
  if(on)measure();else{goal.yaw=cam.yaw;goal.pitch=cam.pitch}
 }
 // Where the drone is, seen from the car.
 function measure(){
  const s=subject(),dx=cam.x-s.x,dy=cam.y-s.y,dz=cam.z-s.z,r=Math.max(2,Math.hypot(dx,dy,dz))
  orbit={r,around:Math.atan2(-dx,dz),up:Math.asin(clamp(dy/r,-1,1))}
 }
 const allowed=(x,y,z)=>Math.hypot(x-car().x,y-display.photo.over(car().x,car().z),z-car().z)<=LEASH&&!display.photo.blocked(x,y,z)
 // Small steps, one axis at a time, so the drone slides along whatever it meets.
 function travel(dx,dy,dz){
  const n=Math.max(1,Math.ceil(Math.hypot(dx,dy,dz)/.35)),free={x:true,y:true,z:true}
  for(let i=0;i<n;i++)for(const [k,d] of [['x',dx/n],['z',dz/n],['y',dy/n]]){
   if(!d||!free[k])continue
   const next={x:cam.x,y:cam.y,z:cam.z};next[k]+=d
   if(allowed(next.x,next.y,next.z))cam[k]=next[k]
   else{free[k]=false;if(!lock)speed[k]=0}
  }
 }
 function fly(dt){
  const k=c=>Number(!!held[c])
  let right=k('KeyD')-k('KeyA')+push[0],ahead=k('KeyW')-k('KeyS')+push[1],up=k('KeyE')-k('KeyQ')+lift
  const look=[k('ArrowRight')-k('ArrowLeft'),k('ArrowDown')-k('ArrowUp')]
  if(pad){right+=pad.x;ahead-=pad.y;up+=pad.up;look[0]+=pad.lx;look[1]+=pad.ly;if(pad.zoom)zoom(Math.exp(pad.zoom*dt*1.1))}
  if(look[0]||look[1])turn(look[0]*dt*430,look[1]*dt*330)
  right=clamp(right,-1,1);ahead=clamp(ahead,-1,1);up=clamp(up,-1,1)
  const fast=scaled(SPEED,keep.pace)*(held.ShiftLeft||held.ShiftRight?4:1),ease=r=>1-Math.exp(-r*dt)
  const s=Math.sin(cam.yaw),c=Math.cos(cam.yaw)
  // Held on the car, x circles it and z closes in. Free, they are the world's own axes.
  const want=lock?{x:right*fast,y:up*fast,z:ahead*fast}:{x:(right*c+ahead*s)*fast,y:up*fast,z:(right*s-ahead*c)*fast}
  for(const a in speed){speed[a]+=(want[a]-speed[a])*ease(4.5);if(Math.abs(speed[a])<.004&&!want[a])speed[a]=0}
  const moving=speed.x||speed.y||speed.z
  if(lock){
   const o=orbit,at=subject()
   o.r=clamp(o.r-speed.z*dt,2.2,LEASH-2);o.around=wrap(o.around-speed.x*dt/o.r);o.up=clamp(o.up+speed.y*dt/o.r,-.1,1.5)
   const tx=at.x-Math.sin(o.around)*Math.cos(o.up)*o.r,ty=Math.max(display.photo.floor(cam.x,cam.z)+.02,at.y+Math.sin(o.up)*o.r),tz=at.z+Math.cos(o.around)*Math.cos(o.up)*o.r
   const dx=tx-cam.x,dy=ty-cam.y,dz=tz-cam.z,gap=Math.hypot(dx,dy,dz)
   if(gap>.002){
    const e=ease(9);travel(dx*e,dy*e,dz*e);dirty=true
    // Something is in the way: go on from where the drone really is.
    if(!touches.size&&!look[0]&&!look[1]&&Math.hypot(tx-cam.x,ty-cam.y,tz-cam.z)>gap*.995){measure();speed.x=speed.y=speed.z=0}
   }
   const x=at.x-cam.x,y=at.y-cam.y,z=at.z-cam.z
   goal.yaw=cam.yaw+wrap(Math.atan2(x,-z)-cam.yaw);goal.pitch=Math.atan2(y,Math.hypot(x,z))
  }else if(moving){travel(speed.x*dt,speed.y*dt,speed.z*dt);dirty=true}
  for(const [a,r] of [['yaw',16],['pitch',16],['roll',12],['fov',10]]){
   const d=goal[a]-cam[a]
   if(d){cam[a]=Math.abs(d)<3e-5?goal[a]:cam[a]+d*ease(r);dirty=true}
  }
  // The focus stays on the point that was tapped, wherever the drone goes. Turned away from it, the lens stays as it was.
  const f=way(),along=(focus.x-cam.x)*f.x+(focus.y-cam.y)*f.y+(focus.z-cam.z)*f.z,depth=along>.3?along:focusNow,d=depth-focusNow
  if(Math.abs(d)>.002*depth){focusNow+=d*ease(11);if(blur)dirty=true}else focusNow=depth
 }
 function shot(){
  const s=subject(),lens=Math.tan(cam.fov*Math.PI/360)
  return {...cam,roll:cam.roll*Math.PI/180,exposure,filter:keep.filter,focus:focusNow,subject:Math.hypot(s.x-cam.x,s.z-cam.z),
   // A wide aperture blurs more up close and through a long lens, as in a real camera. Softened for far subjects.
   power:blur?(.006+.16*keep.aperture**2)/(2*lens*Math.max(.5,focusNow)**.8):0}
 }

 // ---- the photo ----
 async function shoot(){
  if(!ready||busy)return
  busy=true;$('photoShare').hidden=true;waiting=null;say('')
  shutter();root.classList.add('shooting')
  const flash=$('photoFlash');flash.hidden=false
  flash.animate([{opacity:still.matches?.25:.9},{opacity:0}],{duration:260,easing:'ease-out'}).onfinish=()=>{flash.hidden=true}
  // Let the flash reach the screen before the large picture is drawn.
  await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))
  try{
   const k=devicePixelRatio*(mobileWeather?1:2),picture=await display.photo.capture(shot(),Math.round(innerWidth*k),Math.round(innerHeight*k),size())
   if(!picture)throw new Error('no picture')
   const blob=await new Promise(r=>picture.toBlob(r,'image/png'));if(!blob)throw new Error('no file')
   const d=new Date(),two=n=>String(n).padStart(2,'0'),stamp=d.getFullYear()+two(d.getMonth()+1)+two(d.getDate())+'-'+two(d.getHours())+two(d.getMinutes())+two(d.getSeconds())
   const file=new File([blob],'baghdad-rush-'+track().toLowerCase().replace(/[^a-z0-9]+/g,'-')+'-'+stamp+'.png',{type:'image/png'})
   const dimensions=picture.width+' × '+picture.height
   picture.width=picture.height=1
   root.classList.remove('shooting')
   // Not waited for: on some phones the sheet never reports back, and the drone has to fly on.
   if(mobileWeather&&navigator.canShare?.({files:[file]}))send(file,dimensions)
   else save(file,dimensions)
  }catch(e){console.warn('photo',e);if(open)say('The photo could not be saved. Try again.')}
  finally{busy=false;dirty=true;root.classList.remove('shooting')}
 }
 function save(file,dimensions){
  const a=document.createElement('a');a.href=URL.createObjectURL(file);a.download=file.name;a.click()
  setTimeout(()=>URL.revokeObjectURL(a.href),60000);if(open)say('Photo saved, '+dimensions)
 }
 async function send(file,dimensions){
  const asked=!!waiting
  try{await navigator.share({files:[file]});waiting=null;$('photoShare').hidden=true}
  catch(e){
   if(e.name==='AbortError')return
   // Some phones only open the share sheet straight from a tap. The photo waits behind a button.
   if(e.name==='NotAllowedError'&&!asked&&open){waiting=[file,dimensions];$('photoShare').hidden=false;say('Photo ready, '+dimensions)}
   else{waiting=null;$('photoShare').hidden=true;save(file,dimensions)}
  }
 }
 $('photoShare').onclick=()=>{if(waiting)send(...waiting)}
 $('photoShoot').onclick=shoot
 $('photoExit').onclick=()=>exit()

 return {
  async enter(all){
   open=true;ready=busy=false;dirty=true
   start=display.photo.open(all)
   for(const k of ['x','y','z','yaw','pitch','fov'])cam[k]=start[k]
   Object.assign(goal,{yaw:cam.yaw,pitch:cam.pitch,roll:0,fov:cam.fov});cam.roll=0
   for(const k in speed)speed[k]=0
   exposure=0;blur=lock=false;orbit=null;focus=subject();focusNow=10
   // The race camera can stand inside a rival or a rock. Rise out of it first.
   for(let i=0;i<400&&display.photo.blocked(cam.x,cam.y,cam.z);i++)cam.y+=.25
   held={};push=[0,0];lift=0;pad=null;touches.clear();waiting=null
   hands(matchMedia('(pointer: coarse)').matches&&!document.body.classList.contains('external'))
   fold(innerHeight<520||innerWidth<innerHeight);$('photoShare').hidden=true
   root.hidden=false;sync()
   const wait=$('photoWait');wait.hidden=false;ring(wait,null)
   const visit=start
   await display.photo.ready()
   if(!open||visit!==start)return
   wait.hidden=true;ready=true;dirty=true
   say(document.body.classList.contains('pad-nav')?'Sticks fly and look, triggers go down and up, A takes the photo, D-pad opens the settings, B goes back':
    finger?'Left stick flies, drag to look, pinch to zoom':'WASD flies, Q and E go down and up, Shift is fast. Drag to look, wheel zooms, Space takes the photo',7)
  },
  leave(){open=ready=false;root.hidden=true;root.classList.remove('shooting');say('');held={};touches.clear();document.activeElement?.blur?.();return display.photo.close()},
  resize(){dirty=true},
  frame(dt){
   if(!ready||busy)return
   fly(Math.min(dt,.05))
   if(!dirty&&!display.photo.loading())return
   dirty=false;display.photo.draw(shot(),...size());sync()
  },
  key(e){
   const down=e.type==='keydown',range=e.target instanceof HTMLInputElement
   if(range&&/^(Arrow|Home|End|Page)/.test(e.code))return
   if(e.ctrlKey||e.metaKey||e.altKey)return
   held[e.code]=down
   if(/^(Space|Arrow)/.test(e.code))e.preventDefault()
   if(!down||e.repeat)return
   hands(false)
   if(e.code==='Escape'||e.code==='KeyP')return exit()
   if(e.code==='Space')shoot()
   if(e.code==='KeyL')setLock(!lock)
   if(e.code==='KeyG')keep.grid=!keep.grid
   if(e.code==='KeyH')fold(!panel.classList.contains('shut'))
   sync()
  },
  release(){held={};push=[0,0];lift=0},
  // The sticks always fly. The D-pad and A work in the panel once the D-pad has opened it.
  pad(controller,pressed,tap,navigate){
   if(!ready||busy)return
   const ax=controller.axes,dead=v=>Math.abs(v||0)>.14?Math.sign(v)*(Math.abs(v)-.14)/.86:0,pull=i=>pressed[i]?controller.buttons[i]?.value||1:0
   pad={x:dead(ax[0]),y:dead(ax[1]),lx:dead(ax[2]),ly:dead(ax[3]),up:pull(7)-pull(6),zoom:Number(!!pressed[4])-Number(!!pressed[5])}
   if(pad.x||pad.y||pad.lx||pad.ly||pad.up)hands(false)
   if(tap(1)||tap(8))return exit()
   if(tap(2)){fold(!panel.classList.contains('shut'));document.activeElement?.blur();return}
   if(tap(3)){setLock(!lock);sync()}
   const inside=panel.contains(document.activeElement)
   if(!inside&&[12,13,14,15].some(tap)){fold(false);tabs.querySelector('[aria-pressed=true]').focus();return}
   if(inside){navigate({axes:[0,0]},pressed,tap);if(tap(0))sync()}
   else if(tap(0))shoot()
  },
  noPad(){pad=null},
  scope:panel
 }
}
