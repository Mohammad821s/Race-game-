import * as T from 'three'
import {Reflector} from './Reflector.js'
import {HDRLoader} from './HDRLoader.js'
import {models} from './packed.js'
import {cityReady,meshes} from './art.js'
import {towerGlass} from './track.js'
import {LOOKS,loadMoon,skyMaterial,gradeSky} from './look.js'
import {studioEnvironment} from './finishes.js'
import {mobileWeather} from './weather.js'
import {plant,plantMaterial} from './flora.js'

// The garage: an open terrace on the marina. Everything in view is the game's own 3D scenery:
// track towers, palms, the race mountains in three ranges, the race's cloudy sky and its sun or
// NASA moon, mirrored in wet tarmac and sea.
const v=(x,y,z)=>new T.Vector3(x,y,z),c=h=>new T.Color(h)
const QUAY=-15
// Low suns on purpose: they have to stand behind the car, inside the frame.
const MOODS={
 day:{sun:v(.145,.132,-1),exposure:.86,env:.92,studio:.5,key:[0xfff0da,1.2],fill:[0xcfe2ff,.9],front:[0xffffff,.55],hemi:[0xe6f1ff,0x8d8778,.5],
  tar:.62,sea:0x0d4560,fog:0x9dbfdd,lamp:0x59616b,palm:1,rock:0xb5aa98,quay:0x8b8d8c,bloom:[.17,.4,1.7],lens:.5,
  sky:{gain:.66,clampTop:2.6,zenith:v(.4,.8,1.5),horizon:v(.74,.96,1.28),glow:v(4.6,4.1,3.1),glowPow:2600,disc:.99985,discGain:60,night:0,photoSun:0}},
 sunset:{sun:v(.15,.1,-1),exposure:.88,env:.85,studio:.42,key:[0xff9a55,1.4],fill:[0x8f7cc4,.9],front:[0xffc9a0,.65],hemi:[0xffc3a0,0x4d3d58,.42],
  tar:.32,sea:0x2a2038,fog:0xd08a6c,lamp:0xffb877,palm:.62,rock:0x8a7a78,quay:0x3a2d38,bloom:[.34,.5,1.2],lens:.45,
  sky:{gain:.62,clampTop:2.2,zenith:v(.42,.5,.82),horizon:v(1.75,.86,.5),glow:v(1.3,.55,.22),glowPow:22,disc:.99935,discGain:55,night:0,photoSun:0}},
 night:{sun:v(.15,.122,-1),exposure:1,env:.8,studio:.62,key:[0xb9ccff,.35],fill:[0x4f7dff,.8],front:[0xffe2c4,.75],hemi:[0xa4b6f0,0x2c2640,.4],
  tar:.16,sea:0x070d22,fog:0x343c68,lamp:0xffd9a0,palm:.34,rock:0x8b90a8,quay:0x14131f,bloom:[.42,.5,1.2],lens:.2,
  sky:{gain:.2,clampTop:2.2,zenith:v(.25,.36,.78),horizon:v(.66,.58,.95),glow:v(.26,.34,.62),glowPow:60,disc:.9996,discGain:16,night:1,photoSun:0}}
}
// type in art.js meshes, x, z, width, height. A gap stays open for the sun and the moon.
const SKYLINE=[
 [6,-205,-260,30,66],[1,-168,-246,26,78],[4,-139,-258,24,52],[2,-112,-240,24,60],[0,-86,-232,17,56],[8,-63,-246,18,43],[5,-39,-236,17,50],[3,-15,-254,17,44],
 [7,5,-238,22,24],[5,72,-244,19,42],[3,96,-236,18,57],[6,124,-256,26,70],[1,155,-240,24,62],[8,186,-250,22,48],[0,214,-240,17,58],[2,-238,-250,24,50],[4,262,-256,24,56]
]
// The race's photoscanned mountains, near to far: model, x, z, width, height.
// Each range is higher and paler than the one before it, and dips where the sun and moon stand.
const RANGES=[
 [0,-330,-400,210,40],[1,-215,-390,190,34],[0,-95,-405,200,31],[1,20,-395,170,22],[0,120,-400,190,25],[1,235,-390,210,38],[0,350,-405,220,44],
 [1,-470,-590,240,92],[0,-330,-600,210,70],[1,-215,-585,220,82],[0,-95,-600,190,62],[1,10,-590,180,50],[0,120,-610,190,40],[1,225,-595,200,56],[0,330,-590,220,78],[1,470,-600,250,96],
 [0,-690,-800,330,160],[1,-500,-810,300,132],[0,-340,-800,280,150],[1,-190,-815,260,112],[0,-60,-805,250,122],[1,70,-820,230,78],[0,195,-820,240,64],[1,320,-805,260,104],[0,460,-800,290,140],[1,650,-800,330,158]
]
const PALMS=[[-7.6,-12.4,9.6],[-12.8,-10.6,11],[-19.5,-12.8,9.2],[-27,-11.4,11.4],[11.2,-12.6,10.8],[16.8,-10.8,9.1],[23.6,-12.6,11.6],[31,-11.2,9.8]]

export function createBay(pm){
 const scene=new T.Scene(),platform=new T.Group();scene.add(platform)
 const hemi=new T.HemisphereLight(),key=new T.DirectionalLight(),fill=new T.DirectionalLight(),front=new T.DirectionalLight()
 fill.position.set(-6,2.5,1);front.position.set(2.5,4.5,7);scene.add(hemi,key,fill,front)
 // Contact shadow, turns with the car.
 const ink=document.createElement('canvas');ink.width=ink.height=128
 const pen=ink.getContext('2d'),fadeOut=pen.createRadialGradient(64,64,0,64,64,64)
 for(const [at,a] of [[0,1],[.45,.92],[.72,.5],[1,0]])fadeOut.addColorStop(at,'rgba(0,0,0,'+a+')')
 pen.fillStyle=fadeOut;pen.fillRect(0,0,128,128)
 const shade=new T.MeshBasicMaterial({map:new T.CanvasTexture(ink),transparent:true,depthWrite:false})
 for(const [w,l] of [[3.1,6.1],[2.5,5.3]]){const o=new T.Mesh(new T.PlaneGeometry(w,l),shade);o.rotation.x=-Math.PI/2;o.position.y=.002;o.renderOrder=1;platform.add(o)}
 const dome=new T.Mesh(new T.SphereGeometry(900,64,32),skyMaterial(true));dome.renderOrder=-1;dome.frustumCulled=false;scene.add(dome)

 const texture=(file,srgb=true)=>{const t=new T.TextureLoader().load(file,changed);t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=8;if(srgb)t.colorSpace=T.SRGBColorSpace;return t}
 const size=mobileWeather?512:1024
 const ground=new Reflector(new T.PlaneGeometry(1800,1800),{textureWidth:size,textureHeight:size/2,multisample:mobileWeather?0:4,clipBias:.0005,shader:{
  name:'terrace',uniforms:{tDiffuse:{value:null},color:{value:null},textureMatrix:{value:null},tar:{value:null},waves:{value:null},sun:{value:v(0,1,0)},sunTint:{value:c(0)},
   seaTone:{value:c(0)},haze:{value:c(0)},tarTone:{value:.3}},
  vertexShader:`uniform mat4 textureMatrix;varying vec4 mirrorAt;varying vec3 at;
   void main(){mirrorAt=textureMatrix*vec4(position,1.);at=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`uniform sampler2D tDiffuse,tar,waves;uniform vec3 sun,sunTint,seaTone,haze;uniform float tarTone;varying vec4 mirrorAt;varying vec3 at;
   vec3 mirror(vec2 q){return texture2D(tDiffuse,q).rgb;}
   void main(){
    vec3 eye=at-cameraPosition;float far=length(eye);eye/=far;
    vec2 q=mirrorAt.xy/mirrorAt.w;
    vec3 color;
    float edge=${QUAY.toFixed(1)};
    if(at.z>edge){
     vec3 rock=texture2D(tar,at.xz*.31).rgb;
     float n=rock.r-.3;
     // Damp patches mirror sharply, dry tarmac only glows.
     float damp=smoothstep(.22,.5,texture2D(tar,at.xz*.021+.37).r+.12*sin(at.x*.31+at.z*.17));
     vec2 rough=vec2(.0016,.0065)*(1.3-damp*.95);
     vec3 soft=mirror(q+n*.016*(1.2-damp))*.3;
     for(int i=1;i<=4;i++){vec2 d=rough*float(i);soft+=.0875*(mirror(q+d)+mirror(q-vec2(-d.x,d.y)));}
     float graze=pow(1.-clamp(-eye.y,0.,1.),3.);
     color=rock*tarTone*(1.-.35*damp)+soft*mix(.2,.62,graze)*(.55+.45*damp);
    }else{
     vec2 p=at.xz*.055;
     vec2 w=texture2D(waves,p).rg+texture2D(waves,p*.37+.21).rg-1.;
     w*=.5/(1.+far*.006);
     vec3 bounce=mirror(q+vec2(w.x*.05,-abs(w.y)*.085));
     bounce=(bounce+mirror(q+vec2(-w.x*.04,-.012-abs(w.x)*.06)))*.5;
     vec3 normal=normalize(vec3(w.x*.55,1.,w.y*.55));
     float face=.06+.94*pow(1.-clamp(dot(-eye,normal),0.,1.),4.);
     color=mix(seaTone,bounce,clamp(face,.1,.86));
     color+=sunTint*pow(max(dot(reflect(eye,normal),sun),0.),420.);
    }
    color=mix(color,haze,(1.-exp(-max(0.,far-60.)*.0021))*.55);
    gl_FragColor=vec4(color,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`}})
 ground.rotation.x=-Math.PI/2;ground.position.y=-.006;scene.add(ground)
 const g=ground.material.uniforms;g.tar.value=texture('asphalt_02_diff_1k.jpg');g.waves.value=texture('tour/tex/waternormals.webp',false)

 const stone=new T.MeshStandardMaterial({roughness:.8}),lamp=new T.MeshBasicMaterial({toneMapped:false}),shore=new T.MeshBasicMaterial()
 const box=(w,h,l,x,y,z,m)=>{const o=new T.Mesh(new T.BoxGeometry(w,h,l),m);o.position.set(x,y,z);scene.add(o);return o}
 box(400,.34,.7,0,.17,QUAY,stone);box(400,.045,.06,0,.2,QUAY+.38,lamp)
 box(1100,1.1,40,0,.4,-240,shore)
 for(const [x,z] of PALMS)box(1.7,.36,1.7,x,.18,z,stone),box(1.76,.035,1.76,x,.3,z,lamp)

 const evening={value:0},glass=towerGlass(evening),foliage=[]
 const late=[]
 cityReady.then(()=>{
  for(const [type,x,z,w,h] of SKYLINE){
   const geo=meshes[type];if(!geo)continue
   const d=geo.boundingBox.getSize(v(0,0,0)),o=new T.Mesh(geo,glass),k=w/Math.max(d.x,d.z)
   o.scale.set(k,h/d.y,k);o.position.set(x,.8,z);o.rotation.y=x*.7;scene.add(o)
  }
  changed()
 })
 // The date palms of the tracks. They stand still here: the garage only draws when something changes.
 late.push(Promise.all(['date_tall','date_fruit'].map(plant)).then(trees=>trees.forEach((p,kind)=>{
  const spots=PALMS.filter((_,i)=>i%2===kind),g=new T.BufferGeometry(),near=p.levels.near,m=plantMaterial(p.map,p.bark,p.height)
  g.setIndex(near.index);for(const k in near.attributes)g.setAttribute(k,near.attributes[k])
  g.setAttribute('fade',new T.InstancedBufferAttribute(new Float32Array(spots.flatMap(()=>[0,1])),2));foliage.push(m)
  const many=new T.InstancedMesh(g,m,spots.length),o=new T.Object3D()
  spots.forEach(([x,z,h],i)=>{o.position.set(x,.3,z);o.rotation.y=i*2.1+kind;o.scale.setScalar(h*.62/p.height*(kind?1.25:1));o.updateMatrix();many.setMatrixAt(i,o.matrix)})
  many.frustumCulled=false;scene.add(many)
 })))
 const granite=[]
 for(const kind of [0,1])late.push(models().loadAsync('tour/namaqualand_boulder_0'+(3+kind)+'.glb').then(({scene:rock})=>{
  rock.updateMatrixWorld(true)
  const bounds=new T.Box3().setFromObject(rock),mid=bounds.getCenter(v(0,0,0)),size=bounds.getSize(v(0,0,0)),spots=RANGES.filter(r=>r[0]===kind)
  rock.traverse(node=>{
   if(!node.isMesh)return
   const m=node.material,many=new T.InstancedMesh(node.geometry,m,spots.length),o=new T.Object3D()
   // Same weathered granite as on the tracks.
   m.onBeforeCompile=sh=>{sh.fragmentShader=sh.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\n float l=dot(diffuseColor.rgb,vec3(.3,.59,.11));\n diffuseColor.rgb=mix(diffuseColor.rgb,vec3(l),.7);')}
   spots.forEach(([,x,z,w,h],i)=>{
    const k=w/Math.max(size.x,size.z)
    o.position.set(x,-h*.12,z);o.rotation.set(0,i*2.4+kind,(i%2?.2:-.17));o.scale.set(k,h*1.12/size.y,k);o.updateMatrix()
    many.setMatrixAt(i,o.matrix.clone().multiply(new T.Matrix4().makeTranslation(-mid.x,-bounds.min.y,-mid.z)).multiply(node.matrixWorld))
   })
   many.frustumCulled=false;granite.push(m);scene.add(many)
  })
 }))
 let lightOf=null,photo=null,closeup=null,mood='',light=null
 late.push(new T.TextureLoader().loadAsync('tour/quarry_cloudy_low.webp').then(t=>{t.colorSpace=T.SRGBColorSpace;closeup=t}))
 const paintSky=(m,sun)=>{gradeSky(m,light,sun,photo);m.uniforms.closeMap.value=closeup;m.uniforms.hasClose.value=closeup?1:0}
 late.push(new HDRLoader().loadAsync('tour/quarry_cloudy.hdr').then(t=>{t.wrapS=T.RepeatWrapping;photo=t}),loadMoon())
 for(const p of late)p.then(()=>{mood='';changed()},e=>console.warn('garage',e))
 function changed(){window.dispatchEvent(new Event('resize'))}

 return {scene,platform,ready:Promise.allSettled([cityReady,...late]),
  get look(){return light},
  // Relight the terrace for a time of day. Cheap when nothing changed.
  set(next){
   if(mood===next)return
   mood=next
   const m=MOODS[next],base=LOOKS[next],sun=m.sun.clone().normalize()
   light={...base,bloom:m.bloom,lens:m.lens,exposure:m.exposure,sunColor:m.key[0],sun,moon:0,cloud:.3,
    grade:{...base.grade,grain:.008,ca:.0012,vig:.2},sky:{...m.sky,sunTint:base.sky.sunTint}}
   paintSky(dome.material,sun)
   const old=lightOf
   const probe=new T.Mesh(new T.SphereGeometry(60,48,24),skyMaterial(true))
   paintSky(probe.material,sun);probe.material.uniforms.discGain.value*=.1
   lightOf=studioEnvironment(pm,{sky:probe,power:m.studio});scene.environment=lightOf.texture;scene.environmentIntensity=m.env
   old?.dispose();probe.geometry.dispose();probe.material.dispose()
   hemi.color.set(m.hemi[0]);hemi.groundColor.set(m.hemi[1]);hemi.intensity=m.hemi[2]
   for(const [l,[tone,power]] of [[key,m.key],[fill,m.fill],[front,m.front]]){l.color.set(tone);l.intensity=power}
   key.position.copy(sun).multiplyScalar(20).setY(7)
   g.sun.value.copy(sun);g.sunTint.value.set(m.key[0]).multiplyScalar(next==='night'?1.1:3);g.seaTone.value.set(m.sea);g.haze.value.set(m.fog);g.tarTone.value=m.tar
   lamp.color.set(m.lamp);stone.color.set(m.quay);shore.color.set(m.quay).multiplyScalar(next==='day'?.8:.35)
   scene.fog=new T.FogExp2(m.fog,next==='sunset'?.0014:.0016)
   evening.value=next==='day'?0:next==='sunset'?.62:1
   glass.envMapIntensity=next==='day'?1:.5
   for(const r of granite){r.color.set(m.rock);r.envMapIntensity=.6}
   for(const f of foliage)f.color.setScalar(m.palm)
  },
  // While a race runs the sky photo leaves the GPU. Three.js uploads it again on the next garage frame.
  // all: the phones' tiers, where everything else of the garage leaves too (some 60 MB).
  rest(all,gone=()=>{}){
   photo?.dispose();closeup?.dispose()
   if(!all)return
   const off=t=>{if(t?.isTexture&&!t.isRenderTargetTexture){t.dispose();gone(t)}}
   const walk=o=>{if(o===platform)return;for(const m of [].concat(o.material||[])){for(const k in m)off(m[k]);for(const k in m.uniforms||{})off(m.uniforms[k]?.value)}o.children.forEach(walk)}
   walk(scene)
   lightOf?.dispose();lightOf=scene.environment=null;mood=''
  }
 }
}
