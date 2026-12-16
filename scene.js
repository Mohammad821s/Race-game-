import {landscape,isCoastal,groundColor} from './seasons.js'
import {course} from './tour.js'
import {studioEnvironment} from './finishes.js'
import * as T from 'three'
import {batchCar,useRenderer} from './vehicles.js'
import {Reflector} from './Reflector.js'
import {RoomEnvironment} from './RoomEnvironment.js'
import {points,N,step,length,road,at,buildings,clamp,wrap,nearest} from './circuit.js'
import {canvas,sky,wall,glow,seed} from './art.js'
import {raceDecor} from './track.js'
import {day,sunset} from './mode.js'
import {LOOKS,loadSky,skyReady,skyMaterial,gradeSky,skyEnvironment,sunDirection,lensPass,gradePass,applyGrade} from './look.js'
import {createFx} from './fx.js'
import {driversReady,seatDriver,updateDriver,firstPerson} from './drivers.js'
import {EffectComposer} from './post/postprocessing/EffectComposer.js'
import {RenderPass} from './post/postprocessing/RenderPass.js'
import {UnrealBloomPass} from './post/postprocessing/UnrealBloomPass.js'
import {OutputPass} from './post/postprocessing/OutputPass.js'
import {HDRLoader} from './HDRLoader.js'
import {createSea} from './sea.js'
import {profiles} from './quality.js'
const basic=(color,opt)=>new T.MeshBasicMaterial({color,...opt})
function tex(c){let m=new T.CanvasTexture(c);m.colorSpace=T.SRGBColorSpace;return m}
const blob=canvas(128,128)
glow(blob.getContext('2d'),64,64,64,'#ffffff')
const pool=tex(blob)
function plane(group,width,height,x,y,z,color,opacity,add=false){
 const mat=basic(color,{map:pool,transparent:true,depthWrite:false,opacity,blending:add?T.AdditiveBlending:T.NormalBlending})
 let o=new T.Mesh(new T.PlaneGeometry(width,height),mat);o.rotation.x=-Math.PI/2;o.position.set(x,y,z);group.add(o);return o
}
export function graphics(el){
 const R=new T.WebGLRenderer({canvas:el,alpha:true,antialias:true,powerPreference:'high-performance'})
 useRenderer(R)
 // When the GPU runs out of memory or resets, the browser drops the WebGL context:
 // the picture freezes. Keep it restorable and let the game pause meanwhile.
 let lost=false
 // Mobile GPUs stall for seconds when a big texture or a new shader is first needed
 // mid-race: the picture freezes while the race carries on. Upload textures and
 // compile shaders up front, before anything comes into view.
 const warmed=new WeakSet()
 function warm(root,cam){
  if(!root||lost)return
  const hidden=[]
  root.traverse(o=>{
   if(!o.visible){hidden.push(o);o.visible=true}
   const mats=o.material?(Array.isArray(o.material)?o.material:[o.material]):[]
   for(const m of mats)for(const k in m){const t=m[k];if(t?.isTexture&&!warmed.has(t)&&(t.image||t.isRenderTargetTexture)){try{R.initTexture(t)}catch{}warmed.add(t)}}
  })
  try{R.compile(root,cam||C,scene)}catch(e){console.warn('warm',e)}
  for(const o of hidden)o.visible=false
 }
 el.addEventListener('webglcontextlost',e=>{e.preventDefault();lost=true;console.warn('WebGL context lost')})
 el.addEventListener('webglcontextrestored',()=>{lost=false;console.warn('WebGL context restored')})
 R.toneMapping=T.ACESFilmicToneMapping;R.toneMappingExposure=.85
 R.shadowMap.enabled=true;R.shadowMap.type=T.PCFSoftShadowMap
 const room=new RoomEnvironment(),pm=new T.PMREMGenerator(R),env=pm.fromScene(room,.03);room.dispose()
 let studio
 const garage=new T.Scene(),C=new T.PerspectiveCamera(20,1,.12,1400)
 garage.environment=env.texture;garage.environmentIntensity=.93
 garage.add(new T.HemisphereLight(0xfff6e9,0x9d85d0,.53))
 for(let [x,y,z,col,pow] of [[4,6,4,0xffe6cd,2.3],[-5,2,-4,0x93c2ff,2.2],[0,3,4,0xff8559,1.3]]){
  const l=new T.DirectionalLight(col,pow);l.position.set(x,y,z);garage.add(l)
 }
 const platform=new T.Group();garage.add(platform)
 for(let j=0;j<3;j++)plane(platform,3.84,7,0,.001,0,0x04030b,.96)
 const floor=new Reflector(new T.PlaneGeometry(25,25),{textureWidth:640,textureHeight:320,multisample:0})
 floor.rotation.x=-Math.PI/2;floor.position.y=-.009;floor.material.transparent=true;floor.material.depthWrite=false
 floor.material.fragmentShader=floor.material.fragmentShader.replace('vec4( blendOverlay( base.rgb, color ), 1.0 )','vec4(base.rgb,base.a*.21)')
 garage.add(floor)
 const waveTime={value:0}
 let seaPending=null,sea=null,fx,weather,scene,rigs=[],yaw=0,skybox,sun,decor,rim,hemi,postLight,asphaltMat,wetMat,wet,drawReflection,activeQuality
 function draw(S,w,h){
  if(el.width!==w||el.height!==h)R.setSize(w,h,false)
  C.aspect=w/h;C.updateProjectionMatrix();R.render(S,C)
 }
 // Night races go through a half-resolution bloom so neon, tail lights and flames glow.
 // On High and Ultra every race goes through the full look: bloom, sun flare and a colour grade.
 let composer,renderPass,bloom,lens,grade
 const sunScreen=new T.Vector3(),view=new T.Vector3()
 function glowDraw(S,w,h,look=null){
  if(el.width!==w||el.height!==h)R.setSize(w,h,false)
  C.aspect=w/h;C.updateProjectionMatrix()
  if(!composer){
   composer=new EffectComposer(R,new T.WebGLRenderTarget(w,h,{type:T.HalfFloatType,samples:4}));composer.setPixelRatio(1)
   renderPass=new RenderPass(S,C);bloom=new UnrealBloomPass(new T.Vector2(w/2,h/2),.55,.4,1.7)
   lens=lensPass();grade=gradePass()
   composer.addPass(renderPass);composer.addPass(bloom);composer.addPass(lens);composer.addPass(new OutputPass());composer.addPass(grade)
  }
  renderPass.scene=S
  if(composer.width!==w||composer.height!==h){composer.setSize(w,h);bloom.resolution.set(w/2,h/2);composer.width=w;composer.height=h}
  const [strength,radius,threshold]=look?look.bloom:[.55,.4,1.7]
  bloom.strength=strength;bloom.radius=radius;bloom.threshold=threshold
  lens.enabled=grade.enabled=!!look
  if(look){
   applyGrade(grade,look,w,h)
   sunScreen.copy(C.position).addScaledVector(sunDir,500).project(C)
   C.getWorldDirection(view)
   const u=lens.uniforms
   u.sun.value.set(sunScreen.x*.5+.5,sunScreen.y*.5+.5);u.front.value=Number(view.dot(sunDir)>.05)
   u.power.value=look.lens;u.aspect.value=w/h;u.tint.value.set(...new T.Color(look.sunColor).toArray())
  }
  composer.render()
 }
 // The sky photo and the light that matches it.
 loadSky()
 let dome=null,look=LOOKS.night,camMode='normal'
 const imm={ready:false},fp={ready:false,rig:null}
 const sunDir=new T.Vector3(0,1,0),skyLight=new Map()
 // Real night-city light (Shanghai Bund, Poly Haven, CC0) for reflections in the city at night.
 let nightCity=null
 new HDRLoader().load('tour/night_city.hdr',t=>{nightCity=pm.fromEquirectangular(t).texture;t.dispose()})
 function showroom(car,angle,w,h){
  if(car.obj.parent!==platform){platform.children.filter(a=>a.isGroup).forEach(a=>platform.remove(a));platform.add(car.obj)}
  // The transmission pass may leave its white half-alpha clear on a model switch.
  R.setClearColor(0x000000,0)
  if(car.finish)studio??=studioEnvironment(pm)
  garage.environment=car.finish?studio.texture:env.texture
  garage.environmentIntensity=car.finish?(day?1.25:1.04):.93
  R.toneMappingExposure=day?.89:.78
  platform.rotation.y=-angle
  C.position.set(0,2.95,9.84);C.lookAt(0,.75,0);C.fov=2*Math.atan(Math.max(2.94,5.94*h/w)/20)*180/Math.PI
  draw(garage,w,h)
 }
 function clearCars(){
  cockpitOff()
  for(const r of rigs)for(const m of r.cockpit?.hidden||[])m.visible=true
  for(const {group,car} of rigs){
   if(car.obj.parent===group)group.remove(car.obj)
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
  const geometries=new Set(),materials=new Set(),textures=new Set()
  scene.traverse(object=>{
   if(object.isReflector)object.dispose()
   if(object.isInstancedMesh)object.dispose()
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
  scene=weather=decor=skybox=dome=sun=rim=hemi=postLight=asphaltMat=wetMat=wet=drawReflection=null
 }
 function setup(){
  const coast=isCoastal(course.theme)
  const ground=groundColor(course.theme)
  activeQuality=null
  let S=scene=new T.Scene()
  // Scenery that streams in after the start warms itself up as it arrives.
  S.userData.warm=o=>warm(o)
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
  const asphalt=new T.TextureLoader().load('asphalt_02_diff_1k.jpg',()=>{if(!S.userData.disposed)asphaltMat.map.needsUpdate=true})
  asphalt.wrapS=asphalt.wrapT=T.RepeatWrapping;asphalt.anisotropy=8
  const grass=new T.Mesh(new T.PlaneGeometry(4000,4000,80,80),new T.MeshStandardMaterial({color:0x493f50,map:asphalt.clone(),roughness:.8}))
  asphaltMat=grass.material;grass.material.map.repeat.set(390,390);grass.rotation.x=-Math.PI/2;grass.position.y=-.18;grass.receiveShadow=true;S.add(grass)
  function strip(l,r,y,mat,span=1,skip=0,selector=()=>true){
   let vertices=[],indices=[],uv=[]
   for(let i=0;i<N;i+=span+skip){
    if(!selector(i))continue
    let k=vertices.length/3
    for(let n of [i,i+span])for(let x of [l,r]){
     const p=at(n*step,x);vertices.push(p.x,-p.z,0);uv.push(x/4,n*step/4)
    }
    indices.push(k,k+1,k+2,k+2,k+1,k+3)
   }
   let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(indices);g.computeVertexNormals()
   let m=mat?new T.Mesh(g,mat):new Reflector(g,{textureWidth:innerWidth<800?448:768,textureHeight:384,multisample:0,clipBias:.0001})
   m.rotation.x=-Math.PI/2;m.position.y=y;S.add(m);return m
  }
  wet=strip(-road,road,0,null)
  const wetDraw=wet.onBeforeRender
  // The sea's mirror pass must not trigger the road's own mirror again.
  drawReflection=function(...a){if(S.userData.mirroring)return;return wetDraw.apply(this,a)}
  let mat=wetMat=wet.material
  mat.uniforms.daylight={value:0}
  mat.uniforms.reflected={value:1}
  mat.uniforms.tTar={value:asphalt}
  mat.vertexShader='varying vec2 roadUV;\n'+mat.vertexShader.replace('vUv = textureMatrix','roadUV = uv;vUv = textureMatrix')
  mat.fragmentShader='varying vec2 roadUV;uniform sampler2D tTar;uniform float daylight, reflected;\n'+mat.fragmentShader.replace('vec4 base = texture2DProj( tDiffuse, vUv );',`
   vec3 tar=texture2D(tTar,roadUV).rgb;
   vec2 screenUV=vUv.xy/vUv.w;
   float n=texture2D(tTar,roadUV*vec2(.32,1.3)).r-.32;
   screenUV+=vec2(.009,.04)*n;
   vec3 reflection=vec3(0.);
   if(reflected>.5){
   reflection=texture2D(tDiffuse,screenUV).rgb*.4;
   for(int j=1;j<=3;j++){
    vec2 delta=vec2(.00085,.004)*float(j);
    reflection+=.1*(texture2D(tDiffuse,screenUV+delta).rgb+texture2D(tDiffuse,screenUV-delta).rgb);
   }
   }
   float wetness=clamp(.31+n*.8+min(.38,vUv.w*.004),.14,.8);
   vec3 pavement=mix(vec3(.043,.049,.087),vec3(.24,.26,.29),daylight)*tar*1.7; wetness*=1.-daylight*.58;
  `).replace('blendOverlay( base.rgb, color )','pavement+reflection*wetness')
  for(let side of [-1,1]){
   strip(side*11.45,side*11.64,.015,basic(0xffefc9,{side:T.DoubleSide}))
   strip(side*4,side*4+.12,.017,basic(0xffeeda,{side:T.DoubleSide}),1,2)
   for(let j=0;j<2;j++)strip(side*11.87,side*12.69,.02,basic(j?0xee3851:0xfff8ee,{side:T.DoubleSide}),1,0,i=>i%2===j)
  }
  const walk=new T.MeshStandardMaterial({color:0x827e81,roughness:.76,side:T.DoubleSide,map:asphalt})
  const verge=new T.MeshStandardMaterial({color:coast?0x244139:ground,roughness:.96,side:T.DoubleSide})
  for(const side of [-1,1]){
   strip(side*12.7,side*19.3,.013,walk).receiveShadow=true
   strip(side*19.3,side*23.5,.008,verge).receiveShadow=true
   strip(side*18.9,side*19.08,.03,basic(0xc4a474,{side:T.DoubleSide}))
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
  const metal=basic(0x211e34),lit=basic(0xffedce,{toneMapped:false}),neon=basic(0x8eeaff,{toneMapped:false})
  postLight=lit
  const rand=seed(2701)
  const trees=[]
  for(let s of [-1,1]){
   add('pole',cube,metal,s*13.5,4,-26,0,.6,8,.6)
   for(let d=0;d<length;d+=24){
    const {x,z,a}=at(d,s*14.1)
    add('post',cube,metal,x,4.3,z,a,.16,8.6,.16)
    const light=at(d,s*12.65)
    add('light',cube,lit,light.x,8.55,light.z,a,3.3,.14,.38)
    if(!coast)continue
    const pos=at(d+8,s*(16+rand()*2)),h=10+rand()*6
    const tree=new T.Object3D()
    tree.position.set(pos.x,0,pos.z);tree.rotation.y=rand()*6.28;tree.scale.setScalar(h/12);tree.updateMatrix();trees.push(tree)
    add('planter',cube,metal,pos.x,.14,pos.z,pos.a,2.4,.36,2.4)
    add('inlay',cube,lit,pos.x,.34,pos.z,pos.a,2.22,.04,2.22)
   }
  }
  decor=raceDecor(S,pool,trees,R)
  for(const {geo,m,ms} of templates.values()){
   let mesh=new T.InstancedMesh(geo,m,ms.length);ms.forEach((q,i)=>mesh.setMatrixAt(i,q));S.add(mesh)
  }
  if(coast){
   seaPending={S,night:!day,summer:course.theme==="summer"}
  }
  weather=landscape(S)
 }
 function lineup(all){
  if(!scene)setup()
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
  wetMat.uniforms.daylight.value=Number(day)
  asphaltMat.color.set(day?0xb4ae9e:0x493f50)
  if(course.theme!=='marina'){
   asphaltMat.color.set(groundColor(course.theme)).multiplyScalar(day?1.65:.72)
   scene.fog.color.set(course.color).lerp(new T.Color(day?0xe1e8ef:0x15132e),day?.65:.84)
   sun.color.set(course.color).lerp(new T.Color(0xfff6ed),.72)
  }
  // The photographed sky graded for the time of day; the old painted sky stays as the fallback.
  look=LOOKS[day?(sunset?'sunset':'day'):'night']
  sunDir.copy(sunDirection(look))
  if(skyReady()&&!neonCity){
   gradeSky(dome.material,look,sunDir);dome.visible=true;skybox.visible=false
   const key=day?(sunset?'sunset':'day'):'night'
   if(!skyLight.has(key))skyLight.set(key,skyEnvironment(pm,look,sunDir))
   scene.environment=skyLight.get(key).texture;scene.environmentIntensity=look.env
   R.toneMappingExposure=look.exposure
   hemi.color.set(look.hemiSky);hemi.groundColor.set(look.hemiGround);hemi.intensity=look.hemi
   sun.color.set(look.sunColor);sun.intensity=look.sunPower
   const tint=course.theme==='marina'?0:.18
   if(tint)sun.color.lerp(new T.Color(course.color),tint*.6)
   scene.fog.color.set(look.fog).lerp(new T.Color(course.color),tint);scene.fog.density=look.fogDensity
   wetMat.uniforms.daylight.value=look.wet
   if(!day&&course.theme!=='marina'){asphaltMat.color.set(groundColor(course.theme)).multiplyScalar(1.15);rim.intensity=150}
  }else{dome.visible=false;skybox.visible=true}
  clearCars()
  yaw=all[0].a
  rigs=all.map(b=>{
   let group=new T.Group();scene.add(group)
   b.car.obj.removeFromParent();b.car.obj.rotation.set(0,0,0)
   if(!b.car.restore)batchCar(b.car)
   group.add(b.car.obj)
   plane(group,3.8,7,0,.05,0,0x090415,.95);plane(group,3.6,6,0,.055,0,0x090415,.9)
   let tails=[],flares=[]
   for(let side of [-1,1]){
    tails.push(plane(group,1.7,5.8,side*.69,.065,b.h+1.1,0xff1233,.6,true))
    plane(group,4.4,15,side*.7,.044,-6,0x6dcaff,day?0:.23,true)
    let flare=new T.Sprite(new T.SpriteMaterial({map:pool,color:0xff1628,transparent:true,opacity:.68,blending:T.AdditiveBlending,depthWrite:false}))
    flare.position.set(side*.69,.66,b.h+.02);group.add(flare);flares.push(flare)
   }
   const boost=plane(group,1.8,6,0,.087,b.h+1.8,0x20bfff,1,true)
   return {group,car:b.car,tails,flares,boost}
  })
  fx??=createFx(scene,day)
  fx.reset()
  rigs.forEach((r,i)=>fx.attach(r,all[i]))
  // Every car's textures and shaders, and the nitro particles, go to the GPU now,
  // while the grid is still loading.
  for(const r of rigs)warm(r.group)
  warm(fx.nitroBatch)
  // Drivers: you in the chosen suit, rivals alternating men and women in their own colours.
  const current=rigs
  let you='m';try{you=localStorage.rushDriver==='f'?'f':'m'}catch{}
  driversReady().then(templates=>{
   if(rigs!==current||!scene)return
   rigs.forEach((r,i)=>{try{seatDriver(templates,r,all[i],i?i%3===1:you==='f')}catch(e){console.warn('driver',e)}})
   fp.rig=null
   for(const r of rigs)warm(r.group)
  }).catch(e=>console.warn('drivers',e))
 }
 // Everything a race needs, done behind the loading ring before the countdown:
 // cars on the grid, scenery models, the sea, every texture and shader on the GPU.
 async function prepare(all,profile){
  await Promise.race([loadSky(),new Promise(r=>setTimeout(r,8000))])
  lineup(all)
  const S=scene
  await Promise.race([Promise.allSettled(S.userData.loads||[]),new Promise(r=>setTimeout(r,15000))])
  if(scene!==S||lost)return
  applyQuality(profile)
  if(seaPending&&seaPending.S===scene){
   sea=createSea(scene,R,{tier:Math.max(0,profiles.indexOf(profile)),night:seaPending.night,summer:seaPending.summer});seaPending=null
  }
  const player=all[0]
  C.position.set(player.x,3,player.z+7);C.lookAt(player.x,.9,player.z-7)
  const hidden=[]
  scene.traverse(o=>{
   if(!o.visible){hidden.push(o);o.visible=true}
   const mats=o.material?(Array.isArray(o.material)?o.material:[o.material]):[]
   for(const m of mats)for(const k in m){const t=m[k];if(t?.isTexture&&!warmed.has(t)&&(t.image||t.isRenderTargetTexture)){try{R.initTexture(t)}catch{}warmed.add(t)}}
  })
  try{R.compileAsync?await R.compileAsync(scene,C):R.compile(scene,C)}catch(e){console.warn('prepare',e)}
  for(const o of hidden)o.visible=false
 }
 function applyQuality(profile){
  if(!profile||profile===activeQuality)return
  activeQuality=profile
  wetMat.uniforms.reflected.value=Number(profile.reflection>0)
  wet.onBeforeRender=profile.reflection?drawReflection:()=>{}
  if(profile.reflection)wet.getRenderTarget().setSize(profile.reflection,profile.reflection/2)
  sun.castShadow=profile.shadows>0
  if(profile.shadows&&sun.shadow.mapSize.x!==profile.shadows){
   sun.shadow.map?.dispose();sun.shadow.map=null
   sun.shadow.mapSize.setScalar(profile.shadows)
  }
 }
 // Immersive camera: low and close behind the car. Distance, height, lens and look-ahead all
 // open up with speed and are fully open near 200 km/h, so the number on the dial is felt.
 // The view leans into a slide, sinks back under acceleration and trembles on nitro.
 function immersive(p,heading,zoom,dt,w,h){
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

 // First person: the camera sits in the driver's helmet. The head rides the car: it shifts
 // against the corner and the throttle, nods under braking, looks into the turn and shakes
 // with the road, the kerbs, the nitro and every hit. Q / E, a drag or the right stick turn
 // the head to the side windows; holding look-back shows the rear.
 const glassTest=/glass|window|windscreen|windshield|wind_|visor|scheib|vetro/i
 function cockpitOn(rig){
  if(fp.rig===rig)return
  cockpitOff()
  fp.rig=rig;fp.ready=false
  firstPerson(rig,true)
  // Glass goes nearly clear and every surface shows both faces, so nothing vanishes from inside.
  fp.saved=[]
  rig.car.obj.traverse(o=>{
   if(!o.isMesh)return
   for(const m of Array.isArray(o.material)?o.material:[o.material]){
    if(!m||fp.saved.some(s=>s.m===m))continue
    const glass=glassTest.test(m.name||'')||(m.transparent&&m.opacity<.9&&!m.map)||m.transmission>0
    fp.saved.push({m,side:m.side,opacity:m.opacity,transparent:m.transparent,depthWrite:m.depthWrite})
    if(glass){m.transparent=true;m.opacity=Math.min(m.opacity,.12);m.depthWrite=false}
    if(m.side!==T.DoubleSide){m.side=T.DoubleSide;m.needsUpdate=true}
   }
  })
  fpMirror(true)
 }
 function cockpitOff(){
  if(!fp.rig)return
  firstPerson(fp.rig,false)
  for(const s of fp.saved||[]){Object.assign(s.m,{side:s.side,opacity:s.opacity,transparent:s.transparent,depthWrite:s.depthWrite});s.m.needsUpdate=true}
  fp.saved=[];fp.rig=null;fp.ready=false
  C.near=.12
  fpMirror(false)
 }
 const V3=new T.Vector3(),Q4=new T.Quaternion()
 function cockpit(p,rig,view,zoom,dt,w,h){
  cockpitOn(rig)
  const t=Math.min(dt,.05),ease=r=>1-Math.exp(-r*t),ck=rig.cockpit
  const v=Math.abs(p.cameraSpeed??p.v??0),f=clamp(v*3.6/260,0,1)
  if(!fp.ready)Object.assign(fp,{ready:true,a:p.a,speed:v,lat:0,lon:0,nod:0,look:0,time:0,kick:0,hit:p.hit||0,fov:72})
  const yawRate=wrap(p.a-fp.a)/Math.max(t,1e-3);fp.a=p.a
  const accel=(v-fp.speed)/Math.max(t,1e-3);fp.speed=v
  fp.time+=t
  // g-forces move the head (metres): out of the turn, back on throttle, forward on the brakes.
  const latG=clamp(v*yawRate/9.81,-3,3)
  fp.lat+=(clamp(-latG*.016,-.045,.045)-fp.lat)*ease(5)
  fp.lon+=(clamp(accel*.0045,-.05,.045)-fp.lon)*ease(4.5)
  fp.nod+=(clamp(-accel*.006,-.03,.09)-fp.nod)*ease(4)
  fp.look+=(clamp((p.steer||0)*.16+latG*.02,-.3,.3)-fp.look)*ease(3)
  if((p.hit||0)>fp.hit+.05)fp.kick=Math.min(1.4,fp.kick+.6+(p.hit-fp.hit)*3)
  fp.hit=p.hit||0;fp.kick*=Math.exp(-t*6)
  const k=fp.time,rough=(p.off?3.2:1)*(.25+f)+(p.boost?1.4:0)+zoom*.8
  const amp=.0011*rough+.012*fp.kick
  const jx=(Math.sin(k*41.7)+Math.sin(k*23.3)*.6)*amp,jy=(Math.sin(k*53.1)+Math.sin(k*31.9)*.7+Math.sin(k*7.3)*.4)*amp*1.3
  const rear=Math.abs(view)>2.3
  const local=V3.copy(ck.eye)
  if(rear)local.set(0,ck.eye.y+.16,(p.h||2.3)*.92)
  else local.add(new T.Vector3(fp.lat+jx,jy-Math.abs(fp.lat)*.2,fp.lon))
  rig.group.updateWorldMatrix(true,false)
  C.position.copy(rig.group.localToWorld(local))
  rig.group.getWorldQuaternion(Q4);C.quaternion.copy(Q4)
  C.rotateZ(rig.car.obj.rotation.z)
  if(rear){C.rotateY(Math.PI);C.rotateX(-.05)}
  else{
   C.rotateY(-clamp(view,-1.85,1.85)-fp.look)
   C.rotateX(-.045-fp.nod+jy*2.2)
   C.rotateZ(fp.lat*1.6+jx*1.4)
  }
  C.near=.03
  fp.fov+=((w<h?80:64)+8*f+zoom*7+fp.kick*2-fp.fov)*ease(3)
  C.fov=fp.fov
 }
 // Rear-view mirror and both door mirrors, fed by one small wide picture of the road behind.
 // Its low resolution is the blur.
 let mirror=null,mirrorTick=0
 function fpMirror(on){
  if(on&&!mirror){
   const target=new T.WebGLRenderTarget(320,96,{depthBuffer:true})
   const cam=new T.PerspectiveCamera(30,320/96,.5,320)
   const frame=new T.MeshBasicMaterial({color:0x050508,depthTest:false,depthWrite:false,toneMapped:false})
   const pane=(u0,u1,wd,ht)=>{
    const geo=new T.PlaneGeometry(wd,ht),uv=geo.attributes.uv
    // Mirrored: the left of the picture shows on the right.
    for(let i=0;i<uv.count;i++)uv.setX(i,u1+(u0-u1)*uv.getX(i))
    const m=new T.Mesh(geo,new T.MeshBasicMaterial({map:target.texture,depthTest:false,depthWrite:false,color:0xbfc4cc}))
    const back=new T.Mesh(new T.PlaneGeometry(wd+.012,ht+.012),frame)
    back.renderOrder=998;m.renderOrder=999;back.position.z=-.001
    const g=new T.Group();g.add(back,m);return g
   }
   const center=pane(.32,.68,.2,.055),left=pane(.76,1,.11,.07),right=pane(0,.24,.11,.07)
   const all=new T.Group();all.add(center,left,right)
   all.traverse(o=>{o.frustumCulled=false})
   mirror={target,cam,center,left,right,all}
  }
  if(!mirror)return
  if(on&&scene)scene.add(mirror.all);else mirror.all.removeFromParent()
 }
 function mirrorDraw(p,rig){
  if(!mirror||!scene)return
  const ck=rig.cockpit,g=rig.group
  // Mirrors are fixed to the car: one at the top of the windscreen, one on each door.
  const place=(o,x,y,z,yaw)=>{o.position.copy(g.localToWorld(V3.set(x,y,z)));g.getWorldQuaternion(o.quaternion);o.rotateY(yaw);o.rotateX(.05)}
  const e=ck.eye
  mirror.center.visible=!ck.open
  place(mirror.center,ck.mirror.x,ck.mirror.y,ck.mirror.z,-Math.atan2(ck.mirror.x-e.x,e.z-ck.mirror.z)*.5)
  place(mirror.left,-.95,e.y-.13,e.z-.55,.5)
  place(mirror.right,.95,e.y-.13,e.z-.55,-.5)
  if(++mirrorTick%2)return
  const cam=mirror.cam
  cam.position.copy(g.localToWorld(V3.set(0,e.y+.12,(p.h||2.3)*.95)))
  g.getWorldQuaternion(cam.quaternion);cam.rotateY(Math.PI);cam.rotateX(-.03)
  cam.fov=30;cam.aspect=320/96;cam.updateProjectionMatrix()
  const was=g.visible,before=wet?.onBeforeRender
  g.visible=false;mirror.all.visible=false
  if(wet)wet.onBeforeRender=()=>{}
  const old=R.getRenderTarget()
  R.setRenderTarget(mirror.target);R.render(scene,cam);R.setRenderTarget(old)
  if(wet)wet.onBeforeRender=before
  g.visible=was;mirror.all.visible=true
 }
 function drive(all,dt,w,h,film,profile,view=0){
  applyQuality(profile)
  const player=all[0]
  yaw+=wrap(player.a-yaw)*(1-Math.exp(-dt*7))
  const heading=yaw+view
  const s=Math.sin(heading),c=Math.cos(heading),{x,z}=player
  const zoom=film?0:player.zoom??0,back=(w/h<1?9:7.4)+zoom*1.04
  const inCar=camMode==='cockpit'&&!film&&rigs[0]?.cockpit
  if(!inCar)cockpitOff()
  if(inCar){}
  else if(camMode==='immersive'&&!film)immersive(player,heading,zoom,dt,w,h)
  else{
  C.position.set(x-s*back,3.04+zoom*.19+.35*Math.abs(Math.sin(view*.5)),z+c*back);C.lookAt(x+s*7,.91,z-c*7)
  C.fov=54+(player.cameraSpeed??0)*.085+zoom*3.35
  imm.ready=false
  }
  if(film){
   const {shot,u,side}=film
   if(shot===0)C.position.set(x+side*(5-u*2),1.04+u*.55,z-7.6)
   if(shot===1)C.position.set(all[0].x+side*8,2.6+u*1.65,0)
   if(shot===2)C.position.set(x+side*(4+u*4),5+u*6,z+6+u*7)
   C.lookAt(x,.66,z);C.fov=(w<h?68:42)+[2,-2,6][shot]
  }
  waveTime.value=performance.now()/1000%600
  if(seaPending&&seaPending.S===scene){
   // The sea is built on the first frame, sized to the device's quality tier.
   sea=createSea(scene,R,{tier:Math.max(0,profiles.indexOf(profile)),night:seaPending.night,summer:seaPending.summer});seaPending=null
  }
  sea?.update(performance.now()/1000,dt,C)
  fx?.setScale(h,C.fov)
  fx?.update(all,dt,performance.now()/1000,player,profile?.range??245)
  weather(x,z,performance.now()/1000,profile?.range??350)
  skybox.position.set(x,628,z)
  dome.position.set(x,0,z)
  sun.position.set(x+sunDir.x*112,sunDir.y*112,z+sunDir.z*112);sun.target.position.set(x,0,z);rim.position.set(x+6,7,z-3)
  decor(player,performance.now()/1000,profile?.range??405)
  for(let b of all){
   let r=rigs[b.i],dist=Math.hypot(x-b.x,z-b.z)
   r.group.visible=dist<245&&(!b.time||!b.i)
   if(!r.group.visible)continue
   r.group.position.set(b.x,.04,b.z);r.group.rotation.y=-b.a
   b.car.obj.rotation.z=b.steer*.025
   if(r.cockpit&&dist<70)updateDriver(r,b.steer)
   for(let wheel of b.car.wheels)wheel.rotateX(-b.v*dt/(wheel.userData.radius||.34))
   for(let m of b.car.lamps)if(m.emissive)m.emissive.set(b.brake?0xff1010:0x800109)
   for(let t of r.tails)t.material.opacity=b.brake?.94:day?.06:.41
   for(let t of r.flares)t.scale.setScalar(b.brake?1.35:day?.26:.76)
   r.boost.visible=b.i||film?!!b.boost:zoom>.01
   r.boost.material.opacity=b.i||film?1:zoom
  }
  const tier=profiles.indexOf(profile)
  if(inCar){cockpit(player,rigs[0],view,zoom,dt,w,h);if(tier>=1)mirrorDraw(player,rigs[0])}
  if(tier>=2&&dome.visible)glowDraw(scene,w,h,look)
  else if(!day&&profile?.reflection>0)glowDraw(scene,w,h);else draw(scene,w,h)
 }
 if(typeof window!=='undefined')window.__race={get scene(){return scene},C,R,get rigs(){return rigs}}
 return {camera:m=>{camMode=m},showroom,lineup,prepare,drive,clearCars,clearTrack,takeEvents:()=>fx?.takeEvents()??[],lost:()=>lost,info:()=>R.info}
}
