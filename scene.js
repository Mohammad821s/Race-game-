import {landscape,isCoastal} from './seasons.js'
import {course} from './tour.js'
import {createBay} from './bay.js'
import {waterFilm} from './waterfilm.js'
import {createWake} from './wake.js'
import {precipitation} from './rain.js'
import {forecast,weatherLook,randomWeather,pickWeather,mobileWeather} from './weather.js'
import * as T from 'three'
import {batchCar,ghostShape,SHADOW_LAYER} from './vehicles.js'
import {useRenderer} from './packed.js'
import {Reflector} from './Reflector.js'
import {RoomEnvironment} from './RoomEnvironment.js'
import {points,N,step,length,road,at,buildings,clamp,wrap,nearest} from './circuit.js'
import {canvas,sky,wall,glow,lighting} from './art.js'
import {raceDecor} from './track.js'
import {scenery as plantTrack} from './planting.js'
import {breeze} from './flora.js'
import {day,sunset,onGround} from './mode.js'
import {LOOKS,loadSky,skyReady,skyMaterial,gradeSky,skyEnvironment,sunDirection,airColour,airBlend,lensPass,gradePass,applyGrade} from './look.js'
import {createFx,SMOKE_DAY,SMOKE_NIGHT} from './fx.js'
import {createScreen} from './shatter.js'
import {createGhost,GHOST_LAYER} from './ghostcar.js'
import {driversReady,seatDriver,seatFigure,steerCar,restCar,handMotion} from './drivers.js'
import {impact,impactLevel} from './impact.js'
import {cars} from './cars.js'
import {EffectComposer} from './post/postprocessing/EffectComposer.js'
import {RenderPass} from './post/postprocessing/RenderPass.js'
import {UnrealBloomPass} from './post/postprocessing/UnrealBloomPass.js'
import {OutputPass} from './post/postprocessing/OutputPass.js'
import {HDRLoader} from './HDRLoader.js'
import {widen} from './lean.js'
import {createSea} from './sea.js'
import {profiles,distanceScale} from './quality.js'
import {D,applyDistances,photoDistances,measureView,look as lookAhead} from './distances.js'
import {town,cityEye,cityMood} from './zone/tokyo.js'
import {flight} from './zone/flight.js'
import {townLit,thrift} from './zone/walls.js'
import {skyPicture} from './zone/light.js'
let freeLift=0
// The arm the race camera hangs on (solid.js).
const arm=boom(),aimAt=new T.Vector3(),NONE=[]
import {loadZone,ride,height} from './zone/collide.js'
import {createDarkroom} from './darkroom.js'
import {obstacles} from './obstacles.js'
import {Solids,boom} from './solid.js'
import {createLamps,shineOn,headlight} from './lamps.js'
import {begin,end,watch,gpuBegin,gpuEnd,tallyStart,tallyEnd,stage,problem} from './perf.js'
const basic=(color,opt)=>new T.MeshBasicMaterial({color,...opt})
function tex(c){let m=new T.CanvasTexture(c);m.colorSpace=T.SRGBColorSpace;return m}
const blob=canvas(128,128)
glow(blob.getContext('2d'),64,64,64,'#ffffff')
const pool=tex(blob)
function plane(group,width,height,x,y,z,color,opacity){
 const mat=basic(color,{map:pool,transparent:true,depthWrite:false,opacity})
 let o=new T.Mesh(new T.PlaneGeometry(width,height),mat);o.rotation.x=-Math.PI/2;o.position.set(x,y,z);group.add(o);return o
}
export function graphics(el){
 const R=new T.WebGLRenderer({canvas:el,alpha:true,antialias:true,powerPreference:'high-performance'})
 useRenderer(R);watch(R)
 const cast=R.shadowMap.render;let shaping=false
 R.shadowMap.render=(lights,S,camera)=>{begin('shadows');if(shaping)camera.layers.enable(0);camera.layers.enable(SHADOW_LAYER);try{cast.call(R.shadowMap,lights,S,camera)}finally{camera.layers.disable(SHADOW_LAYER);end()}}
 // When the GPU runs out of memory or resets, the browser drops the WebGL context:
 // the picture freezes. Keep it restorable and let the game pause meanwhile.
 let lost=false,revive=false
 // Mobile GPUs stall for seconds when a big texture or a new shader is first needed
 // mid-race: the picture freezes while the race carries on. Upload textures and
 // compile shaders up front, before anything comes into view.
 let warmed=new WeakSet()
 // A shader built for the screen is not the one the bloom buffer or the road mirror needs, so build for what the race
 // will really draw into.
 const buffer=new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType});let targets=[null]
 function aimed(profile){
  const bloomed=profiles.indexOf(profile)>=2||!day&&profile.reflection>0
  // The road's mirror, and the sea's, which every tier has.
  return bloomed?[buffer]:profile.reflection>0&&!(mobileWeather&&forecast.rain)||sea||seaPending?[null,buffer]:[null]
 }
 const into=(target,run)=>{const was=R.getRenderTarget();R.setRenderTarget(target);try{return run()}finally{R.setRenderTarget(was)}}
 // Shows what is hidden, for a shader build. Not the lamps that are out: how many lights shine is part of every shader, and a
 // build with one too many is a build for nothing.
 function uncover(root){
  const hidden=[],out=[]
  root.traverse(o=>{if(o.isLight&&o.visible){let a=o;while(a&&a.visible)a=a.parent;if(a)out.push(o)}})
  root.traverse(o=>{if(!o.visible&&!o.isLight){hidden.push(o);o.visible=true}})
  for(const o of out)o.visible=false
  return ()=>{for(const o of hidden)o.visible=false;for(const o of out)o.visible=true}
 }
 function warm(root,cam){
  if(!root||lost)return
  const cover=uncover(root)
  root.traverse(o=>{
   const mats=o.material?(Array.isArray(o.material)?o.material:[o.material]):[]
   for(const m of mats)for(const k in m){const t=m[k];if(t?.isTexture&&!warmed.has(t)&&(t.image||t.isRenderTargetTexture)){try{R.initTexture(t)}catch{}warmed.add(t)}}
  })
  try{for(const target of targets)into(target,()=>R.compile(root,cam||C,scene))}catch(e){console.warn('warm',e)}
  cover()
 }
 el.addEventListener('webglcontextlost',e=>{e.preventDefault();lost=revive=true;console.warn('WebGL context lost')})
 el.addEventListener('webglcontextrestored',()=>{lost=false;screen?.restored();try{relight();for(const bake of scene?.userData.rebake||[])bake()}catch(e){console.warn('rebake',e)};console.warn('WebGL context restored')})
 R.toneMapping=T.ACESFilmicToneMapping;R.toneMappingExposure=.85
 R.shadowMap.enabled=true;R.shadowMap.type=T.PCFSoftShadowMap
 const room=new RoomEnvironment(),pm=new T.PMREMGenerator(R);let env=pm.fromScene(room,.03);room.dispose()
 const C=new T.PerspectiveCamera(20,1,.12,1400)
 C.layers.enable(GHOST_LAYER)
 let ghost=null,screen=null
 let bay
 const waveTime={value:0}
 let seaPending=null,sea=null,fx,weather,scene,rigs=[],yaw=0,skybox,sun,decor,rim,hemi,postLight,wetMat,wet,drawReflection,activeQuality
 function draw(S,w,h){
  if(el.width!==w||el.height!==h)R.setSize(w,h,false)
  C.aspect=w/h;C.updateProjectionMatrix();begin('draw');R.render(S,C);end()
 }
 // Night races go through a half-resolution bloom so neon, tail lights and flames glow.
 // On High and Ultra every race goes through the full look: bloom, sun flare and a colour grade.
 let composer,renderPass,bloom,lens,grade
 // Flare and grade for the camera as it stands now.
 function tune(look,lens,grade,w,h){
  applyGrade(grade,look,w,h)
  sunScreen.copy(C.position).addScaledVector(sunDir,500).project(C)
  C.getWorldDirection(view)
  const u=lens.uniforms
  u.sun.value.set(sunScreen.x*.5+.5,sunScreen.y*.5+.5);u.front.value=Number(view.dot(sunDir)>.05)
  u.power.value=look.lens;u.aspect.value=w/h;u.tint.value.set(...new T.Color(look.sunColor).toArray())
 }
 const view3=new T.Vector3(),sunScreen=new T.Vector3(),view=new T.Vector3(),spot=new T.Vector3()
 function glowDraw(S,w,h,look=null){
  if(el.width!==w||el.height!==h)R.setSize(w,h,false)
  C.aspect=w/h;C.updateProjectionMatrix()
  if(!composer){
   composer=new EffectComposer(R,new T.WebGLRenderTarget(w,h,{type:T.HalfFloatType,samples:4}));composer.setPixelRatio(1)
   renderPass=new RenderPass(S,C);bloom=new UnrealBloomPass(new T.Vector2(w/2,h/2),.55,.4,1.7)
   lens=lensPass();grade=gradePass()
   const pass=renderPass.render
   renderPass.render=function(...args){begin('draw');pass.apply(this,args);end()}
   composer.addPass(renderPass);composer.addPass(bloom);composer.addPass(lens);composer.addPass(new OutputPass());composer.addPass(grade)
  }
  renderPass.scene=S
  if(composer.width!==w||composer.height!==h){composer.setSize(w,h);bloom.resolution.set(w/2,h/2);composer.width=w;composer.height=h}
  const [strength,radius,threshold]=look?look.bloom:[.55,.4,1.7]
  bloom.strength=strength;bloom.radius=radius;bloom.threshold=threshold
  lens.enabled=grade.enabled=!!look
  if(look)tune(look,lens,grade,w,h)
  begin('post');composer.render();end()
 }
 // The sky photo and the light that matches it.
 let film,rain,fade=0,baseLook,legacySky
 let dome=null,look=LOOKS.night,camMode='normal'
 const light={ambient:new T.Color(),sun:new T.Color()},skyFill=new T.Color()
 let nightTone=1,wetFrame=null
 const farAir=new T.Color()
 // The wake field, made on the first wet race with a mirror-capable tier.
 let wakes=null
 const wakeFor=tier=>mobileWeather||tier<1?0:[0,256,320,384][tier]
 function wake(texels){
  if(wakes?.texels!==texels){wakes?.dispose();wakes=texels?createWake(R,texels):null}
  return wakes
 }
 const imm={ready:false}
 const sunDir=new T.Vector3(0,1,0),skyLight=new Map()
 // Lamps of the car in the garage, and the real headlights of the drivers in front of this screen.
 let parked=null,headlights=[]
 // Real night-city light (Shanghai Bund, Poly Haven, CC0) for reflections in the city at night.
 let nightCity=null
 // Only the marina shows it, so it comes with the first race there.
 const lightNight=()=>new HDRLoader().loadAsync('tour/night_city.hdr').then(t=>{nightCity=pm.fromEquirectangular(t).texture;t.dispose()}).catch(e=>console.warn('night city',e))
 // centre: where the car stands on screen, 0 to 1. free: the share of the width left for it.
 function showroom(car,angle,w,h,{x=.5,y=.5,free=1,tier=2}={}){
  bay??=createBay(pm)
  const {platform}=bay
  // No car yet: the same terrace, empty.
  platform.visible=!!car
  if(car&&car.obj.parent!==platform){platform.children.filter(o=>o.userData.car).forEach(o=>platform.remove(o));car.obj.userData.car=true;platform.add(car.obj)}
  if(car&&parked?.car!==car){parked?.dispose();parked={car,...createLamps(car.id,'garage')};platform.add(parked.mesh)}
  parked?.set({night:!day||sunset})
  bay.set(day?(sunset?'sunset':'day'):'night')
  const look=bay.look
  R.toneMappingExposure=look.exposure
  platform.rotation.y=-angle
  const half=Math.max(1.72,2.62*h/(w*free))
  C.position.set(0,1.32,9.84);C.lookAt(0,.86,0);C.fov=2*Math.atan(half/9.84)*180/Math.PI
  C.setViewOffset(w,h,(.5-x)*w,(.5-y)*h,w,h)
  try{
   if(tier>=2){sunDir.copy(look.sun);glowDraw(bay.scene,w,h,look)}
   else draw(bay.scene,w,h)
  }finally{C.clearViewOffset()}
 }
 const openGarage=()=>(bay??=createBay(pm)).ready
 // Build a car's shaders for the terrace before it is shown.
 async function warmCar(car){
  bay??=createBay(pm)
  bay.set(day?(sunset?'sunset':'day'):'night')
  let built
  const before=R.getRenderTarget()
  if(composer)R.setRenderTarget(composer.renderTarget1)
  try{built=R.compileAsync(car.obj,C,bay.scene)}catch(e){console.warn('warm',e)}finally{R.setRenderTarget(before)}
  await Promise.race([built,new Promise(r=>setTimeout(r,3000))]).catch(()=>{})
 }
 const wetFinish=new Map(),stormFill={value:0}
 function fillCar(obj){
  const amount=stormFill.value=forecast.rain
  if(!amount&&!course.free)return
  obj.traverse(mesh=>{
   for(const m of [].concat(mesh.material||[])){
    if(!m.isMeshStandardMaterial||wetFinish.has(m))continue
    wetFinish.set(m,[m.onBeforeCompile,m.customProgramCacheKey])
    if(course.free&&!m.transparent)townLit(m,{out:'.5'})
    if(!amount&&!course.free)continue             // the city's weather can change while the car stands in it
    const key=m.customProgramCacheKey()
    const original=m.onBeforeCompile
    m.customProgramCacheKey=()=>key+'-wet-car'
    m.onBeforeCompile=function(shader,renderer){
     original.call(this,shader,renderer)
     shader.uniforms.stormFill=stormFill
     shader.fragmentShader='uniform float stormFill;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
      float rimWet=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.);
      outgoingLight+=stormFill*(diffuseColor.rgb*.38+vec3(.032,.043,.062)*(.48+rimWet*3.));
      #include <opaque_fragment>`)
    }
    m.needsUpdate=true
   }
  })
 }
 function clearCars(){
  for(const [material,[compile,key]] of wetFinish){
   material.onBeforeCompile=compile
   material.customProgramCacheKey=key
   delete material.userData.town
   material.needsUpdate=true
  }
  wetFinish.clear()
  onlyAhead(cutAway,false);cutAway=null
  activeQuality=null
  ghost?.dispose();ghost=null
  for(const {light} of headlights){light.target.removeFromParent();light.removeFromParent();light.dispose()}
  headlights=[]
  for(const rig of rigs){
   const {group,car,figure}=rig
   restCar(rig)
   figure?.children[0].geometry.dispose()
   if(car.obj.parent===group)group.remove(car.obj)
   car.obj.visible=true;for(const light of car.lods||[])light.removeFromParent()
   group.removeFromParent()
   for(const object of group.children){
    if(object.userData.driver)continue
    object.geometry?.dispose()
    object.material?.dispose()
   }
  }
  rigs=[]
 }
 function clearTrack(){
  if(!scene)return
  clearCars()
  scene.userData.disposed=true
  for(const t of scene.userData.impostorTargets||[])t.dispose()
  fx?.dispose();fx=null
  wake(0)
  const geometries=new Set(),materials=new Set(),textures=new Set()
  scene.traverse(object=>{
   if(object.isReflector)object.dispose()
   if(object.isInstancedMesh||object.isBatchedMesh)object.dispose()
   if(object.isLight)object.shadow?.dispose()
   if(object.userData.sharedTrackAsset)return
   if(object.geometry&&!object.userData.sharedTrackGeometry)geometries.add(object.geometry)
   for(const material of [].concat(object.material||[])){
    materials.add(material)
    for(const value of Object.values(material))if(value?.isTexture&&value!==pool)textures.add(value)
   }
  })
  for(const geometry of geometries)geometry.dispose()
  for(const material of materials)material.dispose()
  for(const texture of textures)texture.dispose()
  sea?.dispose();sea=null;seaPending=null
  scene.clear()
  scene=weather=decor=skybox=dome=sun=rim=hemi=postLight=wetMat=wet=drawReflection=null
 }
 // Places everything in the scene like three.js does, but leaves out what is hidden (far models of near cars, near models of far
 // cars, drivers nobody sees). What comes into view again is placed then.
 const placing=T.Object3D.prototype.updateMatrixWorld
 function arrange(o,force){
  if(o.matrixAutoUpdate)o.updateMatrix()
  if(o.matrixWorldNeedsUpdate||force){
   if(o.parent===null)o.matrixWorld.copy(o.matrix);else o.matrixWorld.multiplyMatrices(o.parent.matrixWorld,o.matrix)
   o.matrixWorldNeedsUpdate=false;force=true
  }
  const list=o.children
  for(let i=0;i<list.length;i++){
   const c=list[i]
   if(!c.visible){if(force)c.matrixWorldNeedsUpdate=true}
   else if(c.updateMatrixWorld!==placing)c.updateMatrixWorld(force)
   else arrange(c,force)
  }
 }
 function setup(tier){
  onGround(course.free?height:null)
  const coast=isCoastal(course.theme)
  activeQuality=null
  let S=scene=new T.Scene()
  S.userData.small=tier<2
  S.updateMatrixWorld=function(force){arrange(this,force)}
  // Scenery that streams in after the start warms itself up as it arrives.
  S.userData.warm=o=>warm(o)
  // What no camera may pass through (solid.js). Scenery writes itself in; the race fills the rest in while it runs.
  S.userData.space=new Solids()
  S.userData.eye=C
  S.userData.mirrorCars=mirrorCars
  S.environment=env.texture;S.environmentIntensity=.91
  S.fog=new T.FogExp2(0x754678,.0042)
  hemi=new T.HemisphereLight(0xffdbf9,0x7376d0,1.36);S.add(hemi)
  sun=new T.DirectionalLight(0xffb16b,2.55);sun.castShadow=true;sun.shadow.mapSize.setScalar(innerWidth<800?1024:2048)
  Object.assign(sun.shadow.camera,{left:-42,right:42,top:32,bottom:-32,far:202});sun.shadow.camera.updateProjectionMatrix()
  sun.shadow.normalBias=.035;sun.shadow.bias=-.00045;S.add(sun,sun.target)
  rim=new T.PointLight(0x609bff,170,25);S.add(rim)
  let skyTex=tex(sky);skyTex.wrapS=T.RepeatWrapping;skyTex.repeat.x=1;skyTex.offset.x=.25
  skybox=new T.Mesh(new T.CylinderGeometry(780,780,1300,96,1,true),basic(0xffffff,{side:T.BackSide,map:skyTex,fog:false,toneMapped:false}))
  S.add(skybox)
  dome=new T.Mesh(new T.SphereGeometry(650,64,32),skyMaterial());dome.renderOrder=-1;dome.frustumCulled=false;dome.visible=false;S.add(dome)
  const asphalt=new T.TextureLoader().load('asphalt_02_diff_1k.jpg')
  asphalt.wrapS=asphalt.wrapT=T.RepeatWrapping;asphalt.anisotropy=8
  const grass=new T.Mesh(tier<2&&!coast?new T.PlaneGeometry(4000,4000,10,10):new T.PlaneGeometry(4000,4000,80,80));grass.rotation.x=-Math.PI/2;grass.position.y=-.18;grass.receiveShadow=true;S.add(grass)
  function strip(l,r,y,mat,span=1,skip=0,selector=()=>true){
   let vertices=[],indices=[],uv=[],heading=[]
   for(let i=0;i<N;i+=span+skip){
    if(!selector(i))continue
    let k=vertices.length/3
    for(let n of [i,i+span])for(let x of [l,r]){
     const p=at(n*step,x);vertices.push(p.x,-p.z,0);uv.push(x/4,n*step/4);if(!mat)heading.push(Math.sin(p.a),Math.cos(p.a))
    }
    indices.push(k,k+1,k+2,k+2,k+1,k+3)
   }
   let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(indices);g.computeVertexNormals()
   if(!mat)g.setAttribute('heading',new T.Float32BufferAttribute(heading,2))
   let m=mat?new T.Mesh(g,mat):new Reflector(g,{textureWidth:mobileWeather?2:innerWidth<800?448:768,textureHeight:mobileWeather?2:384,multisample:0,clipBias:.0001})
   m.rotation.x=-Math.PI/2;m.position.y=y;S.add(m);return m
  }
  wet=strip(-road,road,0,null)
  const wetDraw=wet.onBeforeRender
  // The sea's mirror pass must not trigger the road's own mirror again.
  drawReflection=function(...args){
   if(S.userData.mirroring)return
   begin('reflection');try{mirrorCars(wet.getRenderTarget().width,()=>mirrorRoad.apply(this,args))}finally{end()}
  }
  function mirrorRoad(...args){
   if(forecast.name!=='Clear'||!dome.visible||course.free)return wetDraw.apply(this,args)
   // In clear weather the mirror sees the v16.10 panorama and grade, so the road keeps its old shine.
   const u=dome.material.uniforms,old=baseLook.sky,keep={}
   for(const k of ['map','skyBlend','haze','gain','clampTop','discGain'])keep[k]=u[k].value
   if(!day&&course.theme==='marina'){dome.visible=false;skybox.visible=true;skybox.updateMatrixWorld(true)}
   else{
    if(legacySky?.image){u.map.value=legacySky;u.skyBlend.value=0}
    u.haze.value=0;u.gain.value=old.gain;u.clampTop.value=old.clampTop;u.discGain.value=old.discGain
   }
   try{return wetDraw.apply(this,args)}
   finally{
    dome.visible=true;skybox.visible=false
    for(const k in keep)u[k].value=keep[k]
   }
  }
  wetMat=wet.material
  film=waterFilm(wetMat,asphalt)
  if(course.free){
   // The zone brings its own streets: no circuit, no road mirror.
   // The carriageways are the track's own mirror road (same material, same mirror), laid on the hills by the zone.
   // The strip itself shrinks to a speck that only keeps the mirror running; the mirror plane rides at the car's height.
   {const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute([0,0,-60,.01,0,-60,0,.01,-60],3));g.setAttribute('uv',new T.Float32BufferAttribute(6,2));g.setAttribute('heading',new T.Float32BufferAttribute(6,2));wet.geometry.dispose();wet.geometry=g;wet.frustumCulled=false;wet.renderOrder=-10}
   const streets=new T.Group();streets.name='zone streets';S.add(streets)
   {const run=drawReflection,was=new T.Matrix4(),lift=new T.Matrix4()
    drawReflection=function(...args){
     if(S.userData.mirroring)return
     const tm=wetMat.uniforms.textureMatrix.value;was.copy(tm);streets.visible=false
     // Wherever a mirror is drawn (all but Performance) the town itself stands in it, by day too, as on the race tracks. Without the houses
     // land.js shows their light instead. What lies on the ground is never in the mirror.
     const all=tier>0||!day||forecast.rain,plain=S.children.filter(o=>o.visible&&(all?/^zone (ground|paint|prop|wires|shade|trim|extra)/:/^(zone |flora |oak_)/).test(o.name));cityEye.houses(all)
     for(const o of plain)o.visible=false
     try{run.apply(this,args)}finally{streets.visible=true;for(const o of plain)o.visible=true}
     // The mirror thinks the road lies at its own height: taken out again, so every street point looks up its own reflection.
     if(!tm.equals(was))tm.multiply(lift.makeTranslation(0,0,-wet.position.y))
    }}
   grass.position.y-=9;postLight=basic(0xffedce);decor=()=>{}
   grass.material.dispose();grass.material=new T.MeshStandardMaterial({color:0x98a0a4,roughness:1})
   const detail=mobileWeather?{phone:true,frames:12,tree:128,bush:64}:{frames:[16,16,24,24][tier],tree:[128,192,256,256][tier],bush:64};let move=()=>{}
   thrift(!!detail.phone||tier<2)
   ;(S.userData.loads||=[]).push(loadZone(),town(S,R,tier,detail,()=>sunDir,{night:!day,road:{material:wetMat,group:streets}}).then(f=>{move=f}))
   weather=(x,z,t,y,car,dt)=>move(x,z,car,dt);rain=precipitation(S,true);return
  }
  for(let side of [-1,1]){
   strip(side*11.45,side*11.64,.015,basic(0xffefc9,{side:T.DoubleSide}))
   strip(side*4,side*4+.12,.017,basic(0xffeeda,{side:T.DoubleSide}),1,2)
   for(let j=0;j<2;j++)strip(side*11.87,side*12.69,.02,basic(j?0xee3851:0xfff8ee,{side:T.DoubleSide}),1,0,i=>i%2===j)
  }
  const metal=basic(0x211e34),lit=basic(0xffedce,{toneMapped:false}),neon=basic(0x8eeaff,{toneMapped:false})
  postLight=lit
  // Landmarks, grandstands and mountains first; the land, plants and houses go around them.
  const detail=mobileWeather?{phone:true,frames:12,tree:128,bush:64}:{frames:[16,16,24,24][tier],tree:[128,192,256,256][tier],bush:[64,96,96,128][tier]}
  const marks=landscape(S,R,mobileWeather?{sharp:.8,frames:16,most:192}:{sharp:[.7,.8,.9,1.1][tier],frames:24,most:512})
  const planted=plantTrack(S,R,tier,detail,lit,marks.taken),land=planted.ground
  ;(S.userData.impostorTargets||=[]).push(asphalt);grass.material.dispose();grass.material=land
  for(const side of [-1,1]){
   strip(side*12.7,side*19.3,.013,land).receiveShadow=true
   strip(side*19.3,side*23.5,.008,land).receiveShadow=true
   if(coast)strip(side*18.9,side*19.08,.03,basic(0xc4a474,{side:T.DoubleSide}))
  }
  const tile=canvas(1024,128),g=tile.getContext('2d')
  for(let i=0;i<32;i++)for(let j=0;j<4;j++){g.fillStyle=(i+j)%2?'white':'#101325';g.fillRect(i*32,j*32,32,32)}
  const line=new T.Mesh(new T.PlaneGeometry(24,3),basic(0xffffff,{map:tex(tile)}));line.rotation.x=-Math.PI/2;line.position.y=.025;S.add(line)
  const banner=canvas(1536,128),ctx=banner.getContext('2d')
  ctx.fillStyle='#100e25';ctx.fillRect(0,0,1536,128);ctx.fillStyle='#d6ff31';ctx.font='italic 900 93px Arial';ctx.textAlign='center';ctx.fillText('///   '+course.name.toUpperCase()+'   ///',768,99)
  let sign=new T.Mesh(new T.BoxGeometry(28,2.35,.48),basic(0xffffff,{map:tex(banner)}));sign.position.set(0,8,-26);S.add(sign)
  const templates=new Map(),cube=new T.BoxGeometry(),flat=new T.PlaneGeometry()
  function add(k,geo,m,x,y,z,a,w,h,l,rx=0){
   if(!templates.has(k))templates.set(k,{geo,m,ms:[]})
   const t=new T.Object3D();t.position.set(x,y,z);t.rotation.set(rx,-a,0,'YXZ');t.scale.set(w,h,l);t.updateMatrix();templates.get(k).ms.push(t.matrix)
  }
  for(let s of [-1,1]){
   add('pole',cube,metal,s*13.5,4,-26,0,.6,8,.6)
   for(let d=0;d<length;d+=24){
    const {x,z,a}=at(d,s*14.1)
    add('post',cube,metal,x,4.3,z,a,.16,8.6,.16)
    const light=at(d,s*12.65)
    add('light',cube,lit,light.x,8.55,light.z,a,3.3,.14,.38)
   }
  }
  decor=raceDecor(S,pool)
  for(const {geo,m,ms} of templates.values()){
   let mesh=new T.InstancedMesh(geo,m,ms.length);ms.forEach((q,i)=>mesh.setMatrixAt(i,q));S.add(mesh)
  }
  if(coast){
   seaPending={S,night:!day,summer:course.theme==="summer"}
  }
  weather=(x,z,t,y)=>{marks(x,z,t,y);planted.update(x,z)}
  rain=precipitation(S)
 }
 // Sky, sun, fill, fog and road for the time of day in mode.js.
 function setMood(){
  R.toneMappingExposure=day?1.02:.79
  skybox.material.map.needsUpdate=true
  scene.fog.color.set(day?0xb6cfe1:0x362e58)
  scene.environmentIntensity=day?.96:.59
  const neonCity=course.theme==='marina'&&!day
  scene.environment=neonCity&&nightCity?nightCity:env.texture
  if(neonCity){scene.environmentIntensity=.8;scene.fog.color.set(0x1a0f33)}
  skybox.material.color.set(neonCity?0x5a4a8a:0xffffff)
  hemi.color.set(day?0xeefaff:0xffdcff);hemi.intensity=day?1.72:.85
  sun.color.set(day?0xffefd2:0xf8ad93);sun.intensity=day?3.15:1.26
  postLight.color.set(day?0x424756:course.theme==='marina'?0x9ef3ff:0xe2ceae)
  rim.intensity=day?0:98
  for(const {light} of headlights)light.visible=!day
  wetMat.uniforms.daylight.value=Number(day)
  if(course.theme!=='marina'){
   scene.fog.color.set(course.color).lerp(new T.Color(day?0xe1e8ef:0x15132e),day?.65:.84)
   sun.color.set(course.color).lerp(new T.Color(0xfff6ed),.72)
  }
  // The photographed sky graded for the time of day; the old painted sky stays as the fallback.
  baseLook=LOOKS[course.free?(day?(sunset?'tokyoEve':'tokyo'):'tokyoNight'):day?(sunset?'sunset':'day'):'night']
  look=weatherLook(baseLook)
  sunDir.copy(sunDirection(look))
  if(skyReady()){
   gradeSky(dome.material,look,sunDir);dome.visible=true;skybox.visible=false
   const key=skyReady().uuid+':'+(day?(sunset?'sunset':'day'):'night')
   if(!skyLight.has(key)){
    // One for each time of day Photo Mode has shown, all of this race's sky.
    for(const [old,target] of skyLight)if(!old.startsWith(skyReady().uuid)){target.dispose();skyLight.delete(old)}
    skyLight.set(key,skyEnvironment(pm,look,sunDir))
   }
   scene.environment=skyLight.get(key).texture;scene.environmentIntensity=look.env
   R.toneMappingExposure=look.exposure
   hemi.color.set(look.hemiSky);hemi.groundColor.set(look.hemiGround);hemi.intensity=look.hemi
   sun.color.set(look.sunColor);sun.intensity=look.sunPower
   const tint=course.theme==='marina'?0:.18
   if(tint)sun.color.lerp(new T.Color(course.color),tint*.6)
   scene.fog.color.set(look.fog).lerp(new T.Color(course.color),day?tint*(1-.6*forecast.cloud):tint*.25);scene.fog.density=look.fogDensity
   airColour(look,scene.fog.color,scene.fog.color);farAir.copy(scene.fog.color)
   dome.material.uniforms.thick.value=airBlend(look)
   if(course.free){cityMood(look,sunDir,forecast.cloud);skyPicture(R,scene.environment)}
   // Marina nights moved to the photo sky with a brighter exposure. The dry road keeps its
   // v16.10 tone there; the wet look takes over as rain builds.
   const wetNight=T.MathUtils.smoothstep(forecast.rain,0,.45)
   // The city road is the circuits own road, dry or wet (drawReflection above).
   wetMat.uniforms.daylight.value=neonCity?look.wet*wetNight:look.wet
   nightTone=neonCity?T.MathUtils.lerp(.79/look.exposure,1,wetNight):1
   if(!day&&course.theme!=='marina')rim.intensity=150
  }else{dome.visible=false;skybox.visible=true}
  film.sky(dome.material,{palms:isCoastal(course.theme),hedge:{spring:[0xf0b4cf,11],autumn:[0xc8682c,11],winter:[0xa9b9c6,10],desert:[0xb87745,9],italy:[0x77706a,10],uk:[0x6c7a52,9]}[course.theme],night:!day,lamp:postLight.color.clone().multiplyScalar(day||course.free?0:.5)})
 }
 // Phones and the two lower tiers get the ghost from the light model: the full one is drawn twice and was the heaviest thing in a race.
 let outline=null
 const lighter=profile=>profiles.indexOf(profile)<2&&!!outline
 function makeGhost(car,profile){
  ghost?.dispose();ghost=createGhost(car.obj,lighter(profile)?outline:null);ghost.group.userData.isCar=true;scene.add(ghost.group)
 }
 function lineup(all,startTier=profiles[1]){
  const small=profiles.indexOf(startTier)<2
  bay?.rest(small,t=>warmed.delete(t))
  // High and Ultra never race on a track that was built for the lower tiers, nor the other way round.
  if(scene&&scene.userData.small!==small)clearTrack()
  if(!scene)setup(Math.max(0,profiles.indexOf(startTier)))
  // Shadows and mirrors are part of every shader too, so they stand before the first one is built.
  sun.castShadow=startTier.shadows>0;targets=aimed(startTier);built.clear();for(const t of targets)built.add(sun.castShadow+' '+!!t);moving=null
  fade=0
  clearCars()
  // Made before the mood, which puts them out by day: a light that is off costs nothing.
  headlights=all.slice(0,1).map(b=>Object.assign(headlight(course.free?28:95),{b})      /* dipped in the town, which is bright enough */)
  for(const l of headlights)l.add(scene)
  setMood()
  yaw=all[0].a
  rigs=all.map(b=>{
   let group=new T.Group();group.userData.isCar=true;scene.add(group)
   b.car.obj.removeFromParent();b.car.obj.rotation.set(0,0,0)
   if(!b.car.restore)batchCar(b.car,{ahead:b.i===0&&b.car.helm?b.car.helm.position.z+REACH:null})
   fillCar(b.car.obj)
   group.add(b.car.obj)
   for(const light of b.car.lods||[]){fillCar(light);group.add(light)}
   const ground=[plane(group,3.8,7,0,.05,0,0x090415,.95),plane(group,3.6,6,0,.055,0,0x090415,.9)]
   const lamps=createLamps(cars[b.id][0]);group.add(lamps.mesh)
   return {group,car:b.car,id:cars[b.id][0],lamps,ground,level:[0,0]}
  })
  // The ghost stays hidden until a saved lap gives it a place.
  makeGhost(all[0].car,startTier)
  fx??=createFx(scene,day)
  fx.reset()
  wake(0)
  if(forecast.rain)fx.wetReady(!wakeFor(Math.max(0,profiles.indexOf(startTier))))
  rigs.forEach((r,i)=>fx.attach(r,all[i]))
  // Every car's textures and shaders, and the light trails, go to the GPU now,
  // while the grid is still loading.
  for(const r of rigs)warm(r.group)
  warm(fx.streakBatch)
  // Smoke and tyre marks are hidden until there are any, but their shaders are ready.
  for(const o of fx.hidden)warm(o)
  // Drivers: you in the chosen suit, rivals alternating men and women in their own colours.
  const current=rigs
  let you='m';try{you=localStorage.rushDriver==='f'?'f':'m'}catch{}
  driversReady().then(templates=>{
   if(rigs!==current||!scene)return
   rigs.forEach((r,i)=>{try{r.driver=seatDriver(templates,r,all[i],i?i%3===1:you==='f');if(r.car.lods&&r.driver)r.figure=seatFigure(templates,r,all[i])}catch(e){console.warn('driver',e)}})
   for(const r of rigs)warm(r.group)
  }).catch(e=>console.warn('drivers',e))
 }
 // The shaders of the shadows are only built when something casts one for the first time, and three.js cannot be asked for
 // them. So everything casts once behind the loading ring, one triangle each, seen by a camera that sees nothing else.
 const blind=new T.PerspectiveCamera();blind.layers.set(31)
 // Another tier means other shaders for everything in sight: with or without shadows, for the screen or for the bloom. Built in
 // one go that stands still for seconds, just when Auto wants to help a slow phone. So the race goes on in the old tier while
 // the new shaders are built, a few each frame, and the tier changes when the last one is ready.
 const built=new Set();let moving=null
 function settled(profile){
  // Also straight away after Photo Mode, which has a tier of its own.
  if(!activeQuality||profile===activeQuality||lost||!profiles.includes(activeQuality)){moving=null;return profile}
  if(moving?.profile!==profile||moving.scene!==scene){
   const cast=profile.shadows>0,want=aimed(profile),list=[],seen=new Set()
   const fresh=want.filter(t=>!built.has(cast+' '+!!t))
   if(fresh.length)scene.traverse(o=>{
    if(!o.material||!(o.isMesh||o.isPoints||o.isLine||o.isSprite))return
    const a=o.geometry?.attributes||{},key=[].concat(o.material).map(m=>m.id)+' '+[o.isInstancedMesh,o.isBatchedMesh,o.isSkinnedMesh,!!o.instanceColor,!!a.color,!!a.tangent,!!a.normal,!!a.uv,!!a.uv1,!!a.uv2,o.receiveShadow]
    if(!seen.has(key)){seen.add(key);list.push(o)}
   })
   moving={profile,scene,cast,want,work:fresh.flatMap(target=>list.map(o=>[target,o])),next:0,had:new Set(R.info.programs),programs:null}
  }
  const m=moving,began=performance.now()
  if(m.next<m.work.length){
   const was=sun.castShadow;sun.castShadow=m.cast
   try{for(let n=0;n<10&&m.next<m.work.length&&performance.now()-began<4;n++){const [target,o]=m.work[m.next++];if(o.parent)into(target,()=>R.compile({traverse:f=>f(o),traverseVisible(){}},C,scene))}}
   catch(e){console.warn('tier',e)}finally{sun.castShadow=was}
   return activeQuality
  }
  // Built. Now each one is finished, which is a wait for the graphics driver of its own.
  m.programs??=R.info.programs.filter(p=>!m.had.has(p))
  for(let n=0;n<4&&m.programs.length&&performance.now()-began<4;n++){
   const p=m.programs.at(-1);if(!p.isReady())return activeQuality
   p.getUniforms();p.getAttributes();m.programs.pop()
  }
  if(m.programs.length)return activeQuality
  if(m.cast&&!sun.castShadow&&!built.has('shapes')){sun.castShadow=true;warmShadows();return activeQuality}
  for(const t of m.want)built.add(m.cast+' '+!!t)
  targets=m.want;moving=null
  return profile
 }
 function warmShadows(){
  if(!sun.castShadow||lost)return
  built.add('shapes')
  const draw=R.renderBufferDirect,bit={start:0,count:3,materialIndex:0},culled=[],lamps=[]
  // The number of lights is part of every shader, so all of them shine here too.
  scene.traverse(o=>{if(o.isLight){lamps.push([o,o.layers.mask]);o.layers.enable(31)}if(o.castShadow&&o.frustumCulled){o.frustumCulled=false;culled.push(o)}})
  R.renderBufferDirect=(camera,S,geometry,material,o)=>draw.call(R,camera,S,geometry,material,o,bit)
  shaping=true
  try{into(buffer,()=>R.render(scene,blind))}catch(e){console.warn('shadows',e)}
  finally{R.renderBufferDirect=draw;shaping=false;for(const [o,mask] of lamps)o.layers.mask=mask;blind.layers.set(31);for(const o of culled)o.frustumCulled=true}
 }
 // Everything a race needs, done behind the loading ring before the countdown:
 // cars on the grid, scenery models, the sea, every texture and shader on the GPU.
 // The panorama the road's mirror shows in clear weather, 5.6 MB.
 const ownSkyName=()=>course.free&&day&&forecast.file==='kloofendal_43d_clear'?(sunset?'eve':'day'):null     // the city's own clear skies (look.js)
 const mirrorSky=()=>forecast.name==='Clear'&&!course.free&&!legacySky?.image?new HDRLoader().loadAsync('tour/sunflowers_puresky.hdr').then(t=>{t.wrapS=T.RepeatWrapping;legacySky=t}).catch(()=>{}):null
 async function prepare(all,profile,step=()=>{}){
  randomWeather()
  step(1,null)
  // Performance has no mirror: its panorama only comes when the quality goes up in the race (applyQuality).
  const oldSky=profile.reflection>0?mirrorSky():null,cityLight=course.theme==='marina'&&!nightCity?lightNight():null
  outline=profiles.indexOf(profile)<2?await ghostShape(cars[all[0].id][0]).catch(()=>null):null
  await Promise.race([Promise.all([loadSky(forecast.file,forecast.second,forecast.mix,ownSkyName(),mobileWeather||profiles.indexOf(profile)<1),oldSky,cityLight]),new Promise(r=>setTimeout(r,8000))])
  step(1,1);step(2,null);stage('raceStart','sky')
  lineup(all,profile)
  const S=scene,loads=S.userData.loads||[]
  let placed=0,news=performance.now(),seen=0;stage('raceStart','line-up')
  // The plants of a track are only asked for once its houses are known, so the list grows while it is being waited for. A slow line
  // gets its time: the race goes ahead without the rest after ten seconds without anything new, or after 45 in all.
  const done=()=>{news=performance.now();if(scene===S)step(2,++placed/loads.length,placed+' / '+loads.length)}
  // What the cameras may not pass through is read while the pictures are on their way, so it is all there from the first picture on.
  const solids=ms=>{if(scene===S&&!lost)S.userData.space?.read(S,course.free?NONE:buildings,ms)},pump=setInterval(()=>scene===S?solids(6):clearInterval(pump),20)
  const follow=()=>{for(;seen<loads.length;seen++)loads[seen].then(done,e=>{done();problem('scenery: '+String(e?.message||e).slice(0,160))})}
  for(const began=news;scene===S&&!lost;){
   follow();const n=loads.length
   await Promise.race([Promise.allSettled(loads),new Promise(r=>setTimeout(r,500))])
   if(placed>=loads.length&&n===loads.length)break
   const now=performance.now();if(now-news>(course.free?30000:10000)||now-began>(course.free?60000:45000))break
  }
  check(S)
  if(placed<loads.length)problem(loads.length-placed+' of '+loads.length+' pieces of scenery not there at the start')
  step(2,1);step(3,null);stage('raceStart','scenery')
  // Let the rings paint once before the long shader build.
  await new Promise(r=>setTimeout(r,30))
  check(S)
  applyQuality(profile)
  if(seaPending&&seaPending.S===scene){
   sea=createSea(scene,R,{tier:Math.max(0,profiles.indexOf(profile)),night:seaPending.night,summer:seaPending.summer});seaPending=null
  }
  if(sea)await Promise.race([sea.ready,new Promise(r=>setTimeout(r,6000))])
  stage('raceStart','sea')
  check(S)
  const player=all[0],small=scene.userData.small
  C.position.set(player.x,3,player.z+7);C.lookAt(player.x,.9,player.z-7)
  // The painted sky is only a stand-in, or the mirror's sky over the marina at night. Hidden, it stays off the card (12 MB).
  if(small&&dome.visible&&(day||course.theme!=='marina'||!profile.reflection))warmed.add(skybox.material.map)
  const cover=uncover(scene)
  scene.traverse(o=>{
   const mats=o.material?(Array.isArray(o.material)?o.material:[o.material]):[]
   for(const m of mats)for(const k in m){const t=m[k];if(t?.isTexture&&!warmed.has(t)&&(t.image||t.isRenderTargetTexture)){try{R.initTexture(t)}catch{}warmed.add(t)}}
  })
  try{for(const target of targets)await into(target,()=>R.compileAsync?R.compileAsync(scene,C):R.compile(scene,C))}catch(e){console.warn('prepare',e)}
  for(const p of R.info.programs)if(p.isReady()){p.getUniforms();p.getAttributes()}
  warmShadows();cover();stage('raceStart','shaders and pictures')
  screen??=createScreen(R)
  await Promise.race([screen.warm().catch(e=>console.warn('screen',e)),new Promise(r=>setTimeout(r,5000))])
  clearInterval(pump);solids(500);check(S);stage('raceStart','effects');step(3,1)
 }
 // A race is never begun on graphics that went away while it was loading.
 function check(S){
  if(lost||R.getContext().isContextLost())throw Error('The graphics were reset while the race was loading (WebGL context lost)')
  if(scene!==S)throw Error('The track was changed while it was loading')
 }
 // A reset in the middle of a drive: the light of the sky lives on the card only, so it is made again on the spot.
 function relight(){
  if(!scene||!skyReady())return
  env.dispose();const room=new RoomEnvironment();env=pm.fromScene(room,.03);room.dispose()
  for(const t of skyLight.values())t.dispose();skyLight.clear()
  if(nightCity){const S=scene;nightCity=null;lightNight().then(()=>{if(scene===S&&!lost)setMood()})}
  setMood()
 }
 // After a reset: waits until the device gives the graphics back, then everything that was drawn on the card itself (light from
 // the sky, the garage, the track) is made again. Pictures from files go back by themselves.
 async function recover(){
  const began=performance.now();let gone=lost||R.getContext().isContextLost()||revive
  while((lost||R.getContext().isContextLost())&&performance.now()-began<8000)await new Promise(r=>setTimeout(r,200))
  if(!gone||lost)return
  revive=false;clearTrack();warmed=new WeakSet()
  env.dispose();const room=new RoomEnvironment();env=pm.fromScene(room,.03);room.dispose()
  for(const t of skyLight.values())t.dispose();skyLight.clear();nightCity=null
  bay=null;parked=null
 }
 function applyQuality(profile,photo=false){
  if(!profile||profile===activeQuality)return
  if(photo||profiles.indexOf(profile)>1)widen(scene)
  if(activeQuality&&profile.reflection>0)mirrorSky()
  activeQuality=profile
  // Phones drop the second scene pass only in rain, when drops and spray need the time.
  // Without the mirror the shader draws a cheap reflection of sky, towers, palms and lamps.
  const mirror=profile.reflection>0&&(photo||!(mobileWeather&&forecast.rain))
  wetMat.uniforms.reflected.value=Number(mirror)
  wet.onBeforeRender=mirror?drawReflection:()=>{}
  if(mirror&&profile.reflection)wet.getRenderTarget().setSize(profile.reflection,profile.reflection/2)
  sun.castShadow=profile.shadows>0
  if(profile.shadows&&sun.shadow.mapSize.x!==profile.shadows){
   sun.shadow.map?.dispose();sun.shadow.map=null
   sun.shadow.mapSize.setScalar(profile.shadows)
  }
 }
 // Immersive camera: low and close behind the car. Distance, height, lens and look-ahead all
 // open up with speed and are fully open near 200 km/h, so the number on the dial is felt.
 // The view leans into a slide, sinks back under acceleration and trembles on nitro.
 function immersive(p,heading,zoom,dt,w,h,imm){
  const t=Math.min(dt,.05),ease=r=>1-Math.exp(-r*t)
  const v=Math.max(0,p.cameraSpeed??0),f=clamp(v*3.6/200,0,1),e=f*f*(3-2*f)
  if(!imm.ready){Object.assign(imm,{ready:true,slip:0,back:5.4,up:1.9,fov:58,lag:0,speed:v,time:0})}
  const vx=p.vx??0,vz=p.vz??0
  let slip=0
  if(Math.hypot(vx,vz)>4)slip=clamp(wrap(Math.atan2(vx,-vz)-p.a),-.8,.8)*.45*(1-.6*e)
  imm.slip+=(slip-imm.slip)*ease(3)
  const accel=(v-imm.speed)/Math.max(t,1e-3);imm.speed=v
  imm.lag+=(clamp(accel*.035,-.45,.7)-imm.lag)*ease(3.5)
  const portrait=w<h?1.3:1
  imm.back+=((5.4+1.2*e+zoom*.9)*portrait-imm.back)*ease(3)
  imm.up+=((1.9+.4*e+zoom*.12)*(portrait>1?1.15:1)-imm.up)*ease(3)
  const a=heading+imm.slip,s=Math.sin(a),c=Math.cos(a),d=imm.back+imm.lag,ahead=3+3.5*e
  C.position.set(p.x-s*d,imm.up,p.z+c*d)
  C.lookAt(p.x+Math.sin(heading)*ahead,1.05,p.z-Math.cos(heading)*ahead)
  imm.time+=t
  const shake=zoom*.0045+Math.max(0,f-.75)*.004
  if(shake>1e-4){const k=imm.time
   C.rotateX((Math.sin(k*37.3)+Math.sin(k*21.1))*shake*.5)
   C.rotateY((Math.sin(k*29.7)+Math.sin(k*15.3))*shake*.35)
   C.rotateZ(Math.sin(k*25.9)*shake*.4)}
  C.rotateZ(-imm.slip*.08)
  imm.fov+=((portrait>1?66:58)+14*f*f+zoom*7-imm.fov)*ease(2.5)
  C.fov=imm.fov
 }
 // Cockpit: the camera sits at the eyes of the player's own driver and rides with the car, so the hands on the
 // turning wheel are in view. The head leans a little against the corner and the throttle and looks into the turn.
 // Nothing extra is drawn: the same scene, one pass, and the driver's own head folded away while it draws.
 const cabin=new T.Euler(0,0,0,'YXZ')
 function cockpit(p,rig,view,zoom,dt,w,h,cab,jolt){
  const t=Math.min(dt,.05),ease=r=>1-Math.exp(-r*t)
  const v=Math.max(0,p.cameraSpeed??0),f=clamp(v*3.6/260,0,1)
  if(!cab.ready)Object.assign(cab,{ready:true,a:p.a,speed:v,lat:0,lon:0,look:0,fov:w<h?78:64})
  const yawRate=wrap(p.a-cab.a)/Math.max(t,1e-3);cab.a=p.a
  const accel=(v-cab.speed)/Math.max(t,1e-3);cab.speed=v
  const g=clamp(v*yawRate/9.81,-3,3)
  cab.lat+=(clamp(-g*.01,-.03,.03)-cab.lat)*ease(5)
  cab.lon+=(clamp(accel*.003,-.025,.025)-cab.lon)*ease(4.5)
  cab.look+=(clamp((p.steer||0)*.1,-.16,.16)-cab.look)*ease(3)
  // Car space to the world: the car rolls a little with the steering, then turns to its heading.
  // A hit throws the head (impact.js): forwards no more than a quarter of the way to this car's steering wheel.
  const room=clamp((rig.eye.z-rig.car.helm.position.z)*.25,.03,.12)/.12,nod=jolt.z*room
  const roll=(p.steer||0)*.025+jolt.x*.5,e=rig.eye,ex=e.x+cab.lat+jolt.x,ez=e.z+cab.lon-nod
  const x=ex*Math.cos(roll)-e.y*Math.sin(roll),y=ex*Math.sin(roll)+e.y*Math.cos(roll),sa=Math.sin(p.a),ca=Math.cos(p.a)
  C.position.set(p.x+x*ca-ez*sa,.04+y,p.z+x*sa+ez*ca)
  C.quaternion.setFromEuler(cabin.set(-.1-nod*.5,-p.a-clamp(view,-1.85,1.85)-cab.look,roll))
  cab.fov+=((w<h?78:64)+8*f+zoom*5-cab.fov)*ease(3)
  C.fov=cab.fov
 }
 // The player's own car without what is behind the seat, while the Cockpit camera looks ahead. Mirrors still see all of it.
 const REACH=.68
 let cutAway=null
 function onlyAhead(car,on){
  if(!car?.ahead||(cutAway===car)===on)return
  for(const {geometry:g,count} of car.ahead)on?g.setDrawRange(g.userData.full,count):g.setDrawRange(0,g.userData.full)
  cutAway=on?car:null
 }
 let introTime=null
 function flyover(field,t){
  const player=field[0]
  const last=field.reduce((a,b)=>a.gridSlot>b.gridSlot?a:b)
  const first=field.find(b=>b.gridSlot===0)||player
  const position=(car,back,height)=>new T.Vector3(car.x-Math.sin(car.a)*back,height,car.z+Math.cos(car.a)*back)
  const ease=(start,end)=>T.MathUtils.smoothstep(t,start,end)
  const finish=C.position.clone(),rotation=C.quaternion.clone()
  const start=position(first,-12+3*t,34-t)
  const tail=position(last,10,6)
  const end=position(player,8,4.5)
  C.position.copy(start).lerp(tail,ease(.09,.59)).lerp(end,ease(.57,.87))
  C.position.y+=Math.sin(t*Math.PI)*1.3
  const sweep=4*Math.sin(Math.PI*ease(.08,.59))
  C.position.x+=Math.cos(last.a)*sweep
  C.position.z+=Math.sin(last.a)*sweep
  const target=position(last,0,1).lerp(position(player,-1,1),ease(.58,.88))
  // Keep a forward component through the overhead pass so lookAt never flips.
  const ahead=(target.x-C.position.x)*Math.sin(last.a)-(target.z-C.position.z)*Math.cos(last.a)
  const correction=Math.max(0,6-ahead)
  target.x+=Math.sin(last.a)*correction
  target.z-=Math.cos(last.a)*correction
  C.lookAt(target)
  const down=C.quaternion.clone()
  C.lookAt(C.position.clone().add(dome.material.uniforms.sunDir.value))
  C.quaternion.slerp(down,ease(.08,.44))
  C.position.lerp(finish,ease(.83,1))
  C.quaternion.slerp(rotation,ease(.83,1))
  C.fov=T.MathUtils.lerp(64,C.fov,ease(.75,1))
 }
 // Full model, light, very light or gone. A little slack stops a car that keeps its distance from flickering.
 function carLevel(r,dist,was=0){
  if(!r.car.lods)return dist<D.carPlain?0:3
  return dist<D.carLod1*(was>0?.95:1.05)?0:dist<D.carLod2*(was>1?.95:1.05)?1:dist<D.carCull*(was>2?.95:1)?2:3
 }
 function showLevel(r,level){
  const {car,ground,driver,figure}=r
  car.obj.visible=level===0
  car.lods?.forEach((light,i)=>{light.visible=level===i+1})
  if(driver)driver.visible=level===0
  // Very light cars have dark solid glass, so only an open cockpit still shows its driver.
  if(figure)figure.visible=level===1||level===2&&!!r.seat?.open
  // Shadow and light pools on the road are under a pixel tall out there.
  for(const o of ground)o.visible=level<2
 }
 // A mirror is a smaller picture than the screen, so a car is worth its full model there from nearer only: light models start
 // where the car stands as small in the mirror as it does on the screen at the usual distance.
 const swapped=[]
 function mirrorCars(width,draw){
  const cut=cutAway;if(cut)onlyAhead(cut,false)
  const near=D.carLod1*Math.min(1,width/el.width)
  if(!D.full)for(const r of rigs){
   if(!r.group.visible||!r.car.lods||!r.car.obj.visible)continue
   const p=r.group.position;if(Math.hypot(p.x-C.position.x,p.z-C.position.z)<near)continue
   r.car.lods[0].rotation.z=r.car.obj.rotation.z;showLevel(r,1);swapped.push(r)
   r.car.lods[0].updateWorldMatrix(false,true);r.figure?.updateWorldMatrix(false,true)
  }
  try{return draw()}finally{for(const r of swapped)showLevel(r,0);swapped.length=0;if(cut)onlyAhead(cut,true)}
 }
 // The scene's own clock. Photo Mode stops it, and the next race frame goes on from the same moment.
 let behind=0,stopped=null,drawn=0
 const seconds=()=>performance.now()/1000-behind
 // Light, fog and sky for this moment of the weather.
 function air(flash,scale){
  if(!dome.visible)return
  const blend=fade*fade*(3-2*fade)
  sun.intensity=T.MathUtils.lerp(baseLook.sunPower,look.sunPower,blend)
  sun.intensity+=flash*3
  sun.shadow.radius=1+forecast.cloud*3
  hemi.intensity=T.MathUtils.lerp(baseLook.hemi,look.hemi,blend)+flash*1.8
  scene.fog.density=T.MathUtils.lerp(baseLook.fogDensity,look.fogDensity,blend)/Math.sqrt(scale)
  // The haze lies on the streets: from above, the town is clear to the horizon.
  if(course.free)scene.fog.density*=1-(day?.35:.62)*T.MathUtils.smoothstep(C.position.y,28,120)
  const lit=1+flash*2.2+.38*forecast.cloud*(1-blend),u=dome.material.uniforms
  u.gain.value=look.sky.gain*lit
  sea?.weather(T.MathUtils.smoothstep(forecast.cloud,.2,.8)*blend)
  // Lightning and the fade at the start light the far air with the sky.
  scene.fog.color.copy(farAir).multiplyScalar(u.thick.value?lit:1);u.air.value.copy(scene.fog.color)
 }
 // What falls on water and spray: sky fill plus sun, dim at night.
 function fillLight(){
  light.ambient.copy(sun.color).multiplyScalar(sun.intensity*sunDir.y).add(skyFill.copy(hemi.color).multiplyScalar(hemi.intensity)).multiplyScalar(day?.255:.075)
  light.sun.copy(sun.color).multiplyScalar(sun.intensity*(day?1.2:.5))
 }
 // Every car at the level of detail for a camera at x, z. slot: whose levels these are, the race's (0) or Photo Mode's (1).
 function showCars(all,x,z,dt,slot=0){
  const lit=[],lampTime=dt?seconds():stopped??0
  for(let b of all){
   let r=rigs[b.i],dist=Math.hypot(x-b.x,z-b.z)
   const level=r.level[slot]=carLevel(r,dist,r.level[slot])
   r.group.visible=level<3&&(!b.time||!b.i)
   if(!r.group.visible)continue
   showLevel(r,level)
   r.group.position.set(b.x,.04+(course.free?ride(b.x,b.z,b.a)+height(b.x,b.z):0),b.z);r.group.rotation.y=-b.a
   if(course.free){const s=Math.sin(b.a),c=Math.cos(b.a);r.group.rotation.order='YXZ';r.group.rotation.x=Math.atan2(height(b.x+s*1.4,b.z-c*1.4)-height(b.x-s*1.4,b.z+c*1.4),2.8);r.group.rotation.z=Math.atan2(height(b.x-c*.8,b.z-s*.8)-height(b.x+c*.8,b.z+s*.8),1.6)}
   b.car.obj.rotation.z=b.steer*.025
   if(level===1)b.car.lods[0].rotation.z=b.steer*.025
   if(dt&&level===0)for(let wheel of b.car.wheels){
    // In a burnout, donut or drift each axle turns at its own speed (slide.js).
    if(b.sm&&wheel.userData.front===undefined){wheel.getWorldPosition(spot);r.group.worldToLocal(spot);wheel.userData.front=spot.z<0}
    wheel.rotateX(-(b.sm?wheel.userData.front?b.wf:b.wr:b.v)*dt/(wheel.userData.radius||.34))
   }
   if(level===0){begin('drivers');steerCar(r,b,dt);end()}
   if(r.driver)r.driver.rotation.z=b.steer*.025
   lit.push({b,...r.lamps.set({brake:!!b.brake,night:!day,rain:forecast.rain,t:lampTime+b.i*.13,haze:scene.fog.density})})
  }
  begin('lights');shineOn(lit,x,z,!day)
  for(const l of headlights)l.aim(l.b,!day&&!!rigs[l.b.i]?.lamps.own.head)
  end()
 }
 function drive(all,dt,w,h,replay,profile,view=0){
  if(stopped!==null){behind=performance.now()/1000-stopped;stopped=null}
  const now=drawn=seconds()
  tallyStart();gpuBegin()
  profile=settled(profile)
  applyQuality(profile)
  const scale=distanceScale()
  applyDistances(profiles.indexOf(profile))
  C.far=1400*scale
  const player=all[0]
  yaw+=wrap(player.a-yaw)*(1-Math.exp(-dt*7))
  const heading=yaw+view
  const s=Math.sin(heading),c=Math.cos(heading),{x,z}=player
  const zoom=replay?0:player.zoom??0,back=(w/h<1?9:7.4)+zoom*1.04
  const cab=imm.cab??={ready:false}
  const mode=camMode,rig=rigs[player.i]
  // Looking back from the seat would only show the seat, so the rear view stays the chase camera's.
  const inCar=mode==='cockpit'&&!replay&&introTime===null&&!!rig?.eye&&!!rig.body&&Math.abs(view)<2.3
  if(!inCar)cab.ready=false
  C.near=inCar?.05:.12
  // The view's own lunge in a crash: read from the car, never written back to it.
  const jolt=impact(player,dt,!replay&&introTime===null)
  if(inCar)cockpit(player,rig,view,zoom,dt,w,h,cab,jolt)
  else if(mode==='immersive'&&!replay)immersive(player,heading,zoom,dt,w,h,imm)
  else{
  C.position.set(x-s*back,3.04+zoom*.19+.35*Math.abs(Math.sin(view*.5)),z+c*back);C.lookAt(x+s*7,.91,z-c*7)
  C.fov=54+(player.cameraSpeed??0)*.085+zoom*3.35
  imm.ready=false
  }
  if(!inCar&&!replay&&(jolt.x||jolt.z)){
   // Behind the car the camera carries on the way the car was going: close and low it is felt, from further up
   // only a little. It stays well behind the tail (0.84 m of 5.4 at most).
   const k=mode==='immersive'?7:3,l=mode==='immersive'?5:2,sa=Math.sin(player.a),ca=Math.cos(player.a)
   C.position.x+=jolt.x*l*ca+jolt.z*k*sa;C.position.z+=jolt.x*l*sa-jolt.z*k*ca
  }
  if(!replay)C.fov+=4*(player.airflow??0)
  if(replay){
   const {shot,u,side}=replay
   if(shot===0)C.position.set(x+side*(5-u*2),1.04+u*.55,z-7.6)
   if(shot===1)C.position.set(all[0].x+side*8,2.6+u*1.65,0)
   if(shot===2)C.position.set(x+side*(4+u*4),5+u*6,z+6+u*7)
   C.lookAt(x,.66,z);C.fov=(w<h?68:42)+[2,-2,6][shot]
  }
  if(course.free&&all[0])freeLift+=(height(all[0].x,all[0].z)-freeLift)*Math.min(1,dt*8)
  // On the opening flight the town is shown from where the camera is, not from the car.
  const flies=introTime!==null&&!!course.free
  if(flies)flight(C,introTime,freeLift)
  else if(introTime!==null)flyover(all,introTime)
  const ex=flies?C.position.x:x,ez=flies?C.position.z:z
  if(course.free&&all[0]){C.position.y+=freeLift;C.updateMatrixWorld();if(wet){wet.position.y=height(all[0].x,all[0].z);wet.updateMatrixWorld()}}
  // No camera of the race goes through a wall, a bridge, a tree or a lamp.
  {const space=scene.userData.space.read(scene,course.free?NONE:buildings,introTime===null?1.2:4)
   if(!inCar&&introTime===null){const lift=course.free?freeLift:0;if(replay)aimAt.set(x,.66+lift,z);else aimAt.set(x+s*(mode==='immersive'?5:7),.95+lift,z-c*(mode==='immersive'?5:7));arm(space,C,x,1.2+lift,z,dt,aimAt)&&C.updateMatrixWorld()}}
  if(dome.visible){
   fade=Math.min(1,fade+dt/1.25)
   air(replay?0:all[0].lightning??0,scale)
   if(course.free)R.toneMappingExposure=look.exposure*cityEye(ex,ez,s,c,dt,look.eye??0)
  }
  waveTime.value=now%600
  if(seaPending&&seaPending.S===scene){
   // The sea is built on the first frame, sized to the device's quality tier.
   sea=createSea(scene,R,{tier:Math.max(0,profiles.indexOf(profile)),night:seaPending.night,summer:seaPending.summer});seaPending=null
  }
  begin('ocean');sea?.update(now,dt,C);end()
  begin('particles')
  fx?.setScale(h,C.fov)
  fx?.update(all,dt,now,player,D.effects)
  rain(C,waveTime.value,profiles.indexOf(profile),scale);end()
  measureView(h,C.fov)
  C.getWorldDirection(view3)
  lookAhead(profiles.indexOf(profile)<2&&!replay&&introTime===null,C.position,view3.x,view3.z,profile.shadows>0)
  begin('scenery');breeze(now);weather(ex,ez,now,0,player,dt);end()
  if(!wetMat.uniforms.reflected.value){
   const near=buildings.filter(b=>Math.hypot(b.x-x,b.z-z)<420&&(b.x-x)*s-(b.z-z)*c>-20).sort((p,q)=>Math.hypot(p.x-x,p.z-z)-Math.hypot(q.x-x,q.z-z))
   wetMat.uniforms.blocks.value.forEach((v,i)=>{const b=near[i];b?v.set(b.x,b.z,b.w,b.height):v.set(0,0,0,0)})
  }
  fillLight()
  begin('particles')
  if(fx){
   const tier=Math.max(0,profiles.indexOf(profile)),texels=wakeFor(tier)
   light.rain=forecast.rain;light.night=day?0:1;light.dir=sunDir
   wetFrame=fx.water(all,dt,player,tier,light,!texels)
   fx.viewWater(replay?{}:player,h,C.fov)
   if(wetFrame)wake(texels)?.update(wetFrame.rolled,wetFrame.drops,player,Math.min(dt,.066))
  }
  end()
  // High and Ultra grade Marina nights with more contrast, so the road needs less dimming there.
  film.update(waveTime.value,profiles.indexOf(profile),dome.material.uniforms.gain.value,forecast.rain?wakes:null,light)
  wetMat.uniforms.match.value=Math.min(1,nightTone*(profiles.indexOf(profile)>=2?1.2:1))
  skybox.position.set(x,628,z)
  dome.position.set(x,0,z)
  sun.position.set(x+sunDir.x*112,sunDir.y*112,z+sunDir.z*112);sun.target.position.set(x,0,z);rim.position.set(x+6,7,z-3)
  decor(player,now)
  showCars(all,x,z,dt)
  ghost?.place(replay?null:player.ghost,player)
  const tier=profiles.indexOf(profile)
  if(ghost?.light&&tier>=2)makeGhost(player.car,profile)
  // Ahead of the seat: the widest the picture reaches to a side, with the head's turn, stays short of a right angle.
  const sideways=Math.atan(Math.tan(C.fov*Math.PI/360)*w/h)+Math.abs(view)+Math.abs(cab.look||0)+.12
  onlyAhead(player.car,inCar&&tier<2&&sideways<1.5&&rig.eye.z+.2<rig.car.helm.position.z+REACH)
  // In the cockpit the camera is inside the helmet: fold the head away for this picture only.
  const head=inCar?rig.body.bone[rig.body.t.head]:null
  if(head)head.scale.setScalar(1e-3)
  if(tier>=2&&dome.visible)glowDraw(scene,w,h,look)
  else if(!day&&profile?.reflection>0)glowDraw(scene,w,h);else draw(scene,w,h)
  if(head)head.scale.setScalar(1)
  begin('post');screen?.render(dt,w,h);end()
  gpuEnd();tallyEnd()
 }
 // ---- Photo Mode -------------------------------------------------------------
 // The race stands still and a drone looks at it. Everything that follows the player's car in a race (levels of detail,
 // far pictures, draw distances, shadows, flakes, sky) follows the drone here. Nothing below moves a car, a particle or the clock.
 const PHOTO=mobileWeather?{...profiles[2]}:{...profiles[3]},PHOTO_TIER=mobileWeather?2:3
 const euler=new T.Euler(0,0,0,'YXZ'),forward=new T.Vector3(),SHADOW={across:42,down:32,far:202,away:112}
 let dark=null,shoot=null
 function shadowBox({across,down,far}){
  const c=sun.shadow.camera
  if(c.right===across&&c.top===down&&c.far===far)return
  Object.assign(c,{left:-across,right:across,top:down,bottom:-down,far});c.updateProjectionMatrix()
 }
 // The city in another light or weather, while it stands (the Sky window, and Photo Mode in the city). The caller covers the picture meanwhile.
 let skyTurn=Promise.resolve()
 const tierNow=()=>{const i=profiles.indexOf(activeQuality);return i<0?(mobileWeather?0:2):i}
 async function turnSky(hour,weather){
  const wasDry=!forecast.rain
  if(weather)pickWeather(weather)
  lighting(hour!=='night',hour==='sunset')
  const stage=scene,late=ms=>new Promise(r=>setTimeout(r,ms))
  await Promise.race([Promise.all([loadSky(forecast.file,forecast.second,forecast.mix,ownSkyName(),mobileWeather||tierNow()<1),stage.userData.retime?.(hour)]),late(15000)]).catch(e=>console.warn('sky',e))
  if(stage!==scene)return
  stormFill.value=forecast.rain
  setMood();stage.userData.reshade?.()
  fx?.shade(day?SMOKE_DAY:SMOKE_NIGHT);fx?.trailsNight(!day)
  if(forecast.rain&&wasDry)fx?.wetReady(!wakeFor(tierNow()))
  for(const t of targets)await Promise.race([into(t,()=>R.compileAsync(scene,C)).catch(e=>console.warn('sky',e)),late(8000)])      // lamps that go on or out are part of every shader
 }
 const changeSky=(hour,weather)=>skyTurn=skyTurn.then(()=>turnSky(hour,weather)).catch(e=>console.warn('sky',e))
 // The look of another time of day, or of the race again. Only light and colour change.
 function photoMood(name){
  if(!shoot||shoot.now===name)return
  shoot.now=name
  if(course.free)return changeSky(name)
  lighting(name!=='night',name==='sunset');setMood()
  const own=name===shoot.light
  if(sea)sea.mood(own?shoot.sea:!day)
  fx?.shade(own?shoot.smoke:day?SMOKE_DAY:SMOKE_NIGHT)
  fx?.trailsNight(!day)
 }
 const photo={
  // Returns the camera of the last race picture.
  open(all){
   stopped=drawn
   shoot={all,light:day?(sunset?'sunset':'day'):'night'}
   shoot.now=shoot.light
   shoot.sea=sea?.mood(!day);if(sea&&shoot.sea!==!day)sea.mood(shoot.sea)
   shoot.smoke=fx?.shade(0);fx?.shade(shoot.smoke)
   shoot.mirror=sea?.mirror(mobileWeather?512:1024)
   shoot.space=obstacles(scene,[...all,...scene.userData.traffic?.bodies()||[],...scene.userData.trains?.bodies()||[]])
   dark??=createDarkroom(R)
   C.getWorldDirection(forward)
   return {x:C.position.x,y:C.position.y,z:C.position.z,yaw:Math.atan2(forward.x,-forward.z),pitch:Math.asin(clamp(forward.y,-1,1)),fov:C.fov}
  },
  // Builds the shaders of the sharper tier before the first picture, so the screen does not freeze on it.
  async ready(){
   applyQuality(PHOTO,true)
   await Promise.race([Promise.all([widen(scene),mirrorSky()]),new Promise(r=>setTimeout(r,8000))])
   try{await Promise.race([into(buffer,()=>R.compileAsync(scene,C)),new Promise(r=>setTimeout(r,5000))])}catch(e){console.warn('photo',e)}
  },
  // Houses, cars or trains near the drone still on their way: they come in with the pictures that are drawn.
  loading:()=>!lost&&!!scene?.userData.loading?.some(f=>f()),
  light:()=>shoot?.now,mood:photoMood,
  blocked:(x,y,z)=>shoot.space.blocked(x,y,z),floor:(x,z)=>shoot.space.floor(x,z),over:(x,z)=>shoot?.space.over(x,z)??0,
  // shot: x, y, z, yaw, pitch, roll, fov, focus, power, exposure, filter, subject (metres to what the photo is about).
  render(shot,w,h,more={}){
   const {all}=shoot,player=all[0],t=stopped,{x,y,z}=shot,tier=PHOTO_TIER,scale=distanceScale()
   applyQuality(PHOTO,true)
   const zoom=Math.max(1,Math.tan(27*Math.PI/180)/Math.tan(shot.fov*Math.PI/360))
   lookAhead(false)
   onlyAhead(player.car,false)
   photoDistances(Math.min(zoom,mobileWeather?2:4),mobileWeather?1.2:2)
   C.position.set(x,y,z);C.quaternion.setFromEuler(euler.set(shot.pitch,-shot.yaw,-shot.roll,'YXZ'))
   C.fov=shot.fov;C.far=2800;C.aspect=w/h;C.updateProjectionMatrix();C.updateMatrixWorld()
   air(player.lightning??0,scale)
   waveTime.value=t%600
   sea?.update(t,0,C,true)
   fx?.setScale(h,C.fov);fx?.viewWater(player,h,C.fov)
   rain(C,waveTime.value,tier,scale,true)
   breeze(t);weather(x,z,t,Math.max(0,y-9))
   fillLight()
   light.rain=forecast.rain;light.night=day?0:1;light.dir=sunDir
   film.update(waveTime.value,tier,dome.material.uniforms.gain.value,forecast.rain?wakes:null,light)
   wetMat.uniforms.match.value=Math.min(1,nightTone*1.2)
   skybox.position.set(x,628,z);dome.position.set(x,Math.max(0,y-3),z)
   // Shadows cover the ground in front of the drone, or around the subject when the lens is long.
   const across=clamp(46+y*.7,46,mobileWeather?70:105),tele=clamp((zoom-1)/1.2,0,1)
   const ahead=T.MathUtils.lerp(across*.72,clamp(shot.subject,0,320),tele),sx=x+Math.sin(shot.yaw)*ahead,sz=z-Math.cos(shot.yaw)*ahead,away=170
   shadowBox({across,down:across,far:away+across+40})
   sun.position.set(sx+sunDir.x*away,sunDir.y*away,sz+sunDir.z*away);sun.target.position.set(sx,0,sz);rim.position.set(player.x+6,7,player.z-3)
   decor({x,z,picked:player.picked},t)
   showCars(all,x,z,0,1)
   dark.render(scene,C,{near:C.near,far:C.far,focus:shot.focus,power:shot.power,exposure:shot.exposure,filter:shot.filter},{w,h,steps:mobileWeather?28:56,...more,look:dome.visible?look:null,
    tune:(lens,grade)=>{if(!dome.visible)return false;tune(look,lens,grade,...(more.view??[w,h]));return true}})
  },
  draw(shot,w,h){
   if(lost)return
   if(el.width!==w||el.height!==h)R.setSize(w,h,false)
   this.render(shot,w,h)
  },
  // Metres to what is drawn at a share of the screen (0, 0 is the top left corner).
  depthAt:(u,v)=>dark.depthAt(u,1-v,C.near,C.far),
  // The photo itself, as a canvas. Falls back to a smaller one when the graphics card has no room.
  async capture(shot,w,h,view){
   const gl=R.getContext(),most=Math.min(gl.getParameter(gl.MAX_RENDERBUFFER_SIZE),gl.getParameter(gl.MAX_TEXTURE_SIZE))
   const sharp=mobileWeather?null:{...PHOTO,reflection:2048}
   for(let k=Math.min(1,most/w,most/h);k>.2&&!lost;k*=.7){
    const W=Math.round(w*k),H=Math.round(h*k),out=new T.WebGLRenderTarget(W,H,{depthBuffer:false})
    while(gl.getError());
    try{
     if(sharp)wet.getRenderTarget().setSize(2048,1024)
     this.render(shot,W,H,{out,view,samples:W*H>12e6?2:4,steps:mobileWeather?72:180})
     const status=gl.getError()
     if(status||lost){console.warn('photo size',W,H,status);continue}
     const pixels=new Uint8Array(W*H*4)
     await R.readRenderTargetPixelsAsync(out,0,0,W,H,pixels)
     const c=canvas(W,H);c.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(pixels.buffer),W,H),0,0)
     return c
    }catch(e){console.warn('photo',e)}
    finally{out.dispose();if(sharp&&wet)wet.getRenderTarget().setSize(PHOTO.reflection,PHOTO.reflection/2)}
   }
   return null
  },
  // Puts back what the race does not set every frame. The next race frame sets the rest.
  close(){
   if(!shoot)return
   const back=photoMood(shoot.light)
   if(sea&&shoot.mirror)sea.mirror(shoot.mirror)
   shadowBox(SHADOW);dark?.dispose();dark=null;shoot=null
   return back
  }
 }
 const effects={hit:o=>screen?.hit(o),smash:()=>screen?.smash(),broken:()=>!!screen?.broken(),clear:()=>screen?.clear()}
 return {photo,effects,openGarage,sky:changeSky,warm:warmCar,intro:t=>{introTime=t},camera:m=>{camMode=m},impact:impactLevel,hands:handMotion,traffic:level=>scene?.userData.traffic?.set(level),showroom,lineup,prepare,recover,drive,clearCars,clearTrack,takeEvents:()=>{const l=fx?.takeEvents()??[],n=scene?.userData.noises;if(n?.length)l.push(...n.splice(0));return l},lost:()=>lost,info:()=>R.info,
  // Everything that holds graphics memory, for the performance report.
  holdings:()=>({held:t=>!!R.properties.get(t).__webglTexture,roots:[scene,bay?.scene],targets:[wet?.getRenderTarget(),composer?.renderTarget1,composer?.renderTarget2,sun?.shadow.map,...(scene?.userData.impostorTargets||[])]})}
}
