import * as T from 'three'
import {atlas,lampmap} from './lampmap.js'
import {mobileWeather} from './weather.js'

// Real head and tail lights. The lit parts of every car were photographed from its own model (scripts/lampmap), so
// the light has the exact shape of the lamp and lies on its surface: a thin relief a few millimetres in front of it.
// Around it stands a soft glow. Both are one draw per car and both are hidden by anything in front of them.
// Cars are never given a lamp they do not have.
// The garage only draws when something changes, so a picture that arrives late asks for one more drawing.
const texture=file=>{const t=new T.TextureLoader().load(file,()=>window.dispatchEvent(new Event('resize')));t.anisotropy=4;return t}
let maps=null
const load=()=>maps??={shape:texture('lampmap.webp'),race:texture('spotlight_1.webp'),garage:texture('spotlight_2.webp')}
// Lamps that shone by themselves in the model files. Their light comes from here now, so they are never lit twice.
const OLD=/^(Taillights|Chrome|red_light|break_lights.*|tail_lights|M4xNME_highbeam|brakelight|Drl1Mtl|LicensePlateDefaultA|LightA|GlassAmber|Day_Lights|Headlights|rearlight|orange|light|senna_headlamp|senna__tail|Meshpart(182|256)Mtl|amdb11_signal_.*|Bugatti_X16Gold_2024LightA_Material\.002|remit|emit|CSR2_Light|Red_light|Gress|SM_Light_Front.*|Body_emisive|LIGT_.*|Light0021Mtl)$/
export function unlight(m){if(m.emissive&&OLD.test(m.name))m.emissive.setRGB(0,0,0)}
export const lampsOf=id=>lampmap[id]??{}

const KINDS=['tail','head','rain'],shapes=new Map()
function shape(id){
 if(shapes.has(id))return shapes.get(id)
 const car=lampsOf(id),at=[],uv=[],what=[],index=[],[AW,AH]=atlas
 KINDS.forEach((kind,k)=>{
  const lamp=car[kind];if(!lamp)return
  const rear=kind==='head'?-1:1
  for(const [px,py,pw,ph,x0,y0,gw,gh,z0,depth,relief] of lamp.patches){
   const z=atob(relief),start=at.length/3
   for(let j=0;j<=gh;j++)for(let i=0;i<=gw;i++){
    at.push(x0+i/gw*pw*.003,y0+j/gh*ph*.003,z0+z.charCodeAt(j*(gw+1)+i)/255*depth+rear*.004)
    uv.push((px+i/gw*pw)/AW,(py+j/gh*ph)/AH);what.push(k,0,rear,0)
   }
   for(let j=0;j<gh;j++)for(let i=0;i<gw;i++){const a=start+j*(gw+1)+i,b=a+gw+1;index.push(a,a+1,b,b,a+1,b+1)}
  }
 })
 KINDS.forEach((kind,k)=>{
  for(const [x,y,z,side,area] of car[kind]?.glows??[]){
   const start=at.length/3
   for(const [p,q] of [[-1,-1],[1,-1],[-1,1],[1,1]]){at.push(x,y,z);uv.push(p,q);what.push(k,Math.sqrt(area),kind==='head'?-1:1,side)}
   index.push(start,start+1,start+2,start+2,start+1,start+3)
  }
 })
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(at,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setAttribute('what',new T.Float32BufferAttribute(what,4));g.setIndex(index)
 g.userData.shared=true;shapes.set(id,g);return g
}
const vertexShader=`
 attribute vec4 what;uniform vec3 power;uniform float spread,haze;varying vec2 q;varying float level,kind,glow;
 void main(){
  kind=what.x;glow=step(.001,what.y);q=uv;
  vec4 p=modelMatrix*vec4(position,1.);
  vec3 eye=cameraPosition-p.xyz;float far=length(eye);eye/=far;
  // A lamp shines backwards (or forwards) and a little to its own side. Past the corner of the car it is gone.
  float face=dot(eye,normalize(mat3(modelMatrix)*vec3(what.w,.06,what.z)));
  level=kind<.5?power.x:kind<1.5?power.y:power.z;
  level*=exp(-far*far*haze*haze*.4);
  vec4 v=viewMatrix*p;float pull=.004+far*.0022;
  if(glow>.5){
   level*=smoothstep(.06,.62,face)*clamp(.26+.045*what.y,.36,.72);
   v.xy+=uv*max((.17+.024*what.y)*spread*(.8+.2*min(level,2.)),far*.0042);
   // Only its depth comes towards the eye: the glow lies over its own lamp and stays behind everything else.
   pull=.34;
  }else level*=smoothstep(-.06,.2,dot(eye,normalize(mat3(modelMatrix)*vec3(0.,0.,what.z))));
  gl_Position=projectionMatrix*v;
  vec4 near=projectionMatrix*vec4(v.xyz*(1.-min(.6,pull/far)),1.);
  gl_Position.z=near.z/near.w*gl_Position.w;
  if(level<.004)gl_Position=vec4(2.,2.,2.,1.);
 }`
const fragmentShader=`
 uniform sampler2D shape,halo;uniform float hot;varying vec2 q;varying float level,kind,glow;
 void main(){
  vec3 c;
  if(glow>.5){
   float a=texture2D(halo,q*.5+.5).r;a*=smoothstep(1.,.8,max(abs(q.x),abs(q.y)));
   // Straight to the screen there is no later colour pass, and a faint edge would show as a hard disc.
   #ifdef TONE_MAPPING
   a*=mix(a,1.,.42);
   #endif
   c=(kind>.5&&kind<1.5?vec3(.62,.74,1.)*.95:mix(vec3(1.,.035,.012),vec3(1.,.11,.035),a*a*hot))*a*level;
  }else{
   float m=texture2D(shape,q).r;
   // The lamp itself: nearly white headlights, red tail lights that turn orange in the middle when they are bright.
   c=(kind>.5&&kind<1.5?vec3(4.2,4.6,5.4):mix(vec3(2.1,.07,.03),vec3(3.6,.62,.2),hot*m))*m*level;
  }
  gl_FragColor=vec4(c,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
 }`
// The lights of one car, in car space. Put .mesh beside the car model.
export function createLamps(id,style='race'){
 const m=load(),own=lampsOf(id)
 const uniforms={shape:{value:m.shape},halo:{value:m[style]},power:{value:new T.Vector3()},hot:{value:0},spread:{value:style==='garage'?1.75:1.25},haze:{value:0}}
 const mesh=new T.Mesh(shape(id),new T.ShaderMaterial({vertexShader,fragmentShader,uniforms,transparent:true,depthWrite:false,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneFactor,blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor,side:T.DoubleSide,forceSinglePass:true}))
 mesh.frustumCulled=false;mesh.renderOrder=6;mesh.visible=false
 return {mesh,own,
  // brake: foot on the pedal. night: dark outside. rain and t: the rain light of an F1 car blinks in the wet.
  set({brake=false,night=false,rain=0,t=0,haze=0}){
   const tail=own.tail?(brake?1.7:night?.62:0):0,head=own.head&&night?1:0
   const blink=own.rain?(rain>0?(t%.5<.28?1.9:0):night?.8:0):0
   uniforms.power.value.set(tail,head,blink);uniforms.hot.value=brake||blink>1?1:.35;uniforms.haze.value=haze
   mesh.visible=tail+head+blink>0
   return {tail:tail||blink,head}
  },
  dispose(){mesh.removeFromParent();mesh.material.dispose()}
 }
}

// ---- What the lamps light up -------------------------------------------------
// The road has its own shader and the boards beside it take no light, so they work it out themselves from this list
// of the nearest cars. Everything else gets a real spotlight from the player's car.
const MOST=mobileWeather?2:6
export const beams={pop:{value:new T.Vector4()},popTint:{value:new T.Color()},count:{value:0},cars:{value:Array.from({length:MOST},()=>new T.Vector4())},strength:{value:Array.from({length:MOST},()=>new T.Vector2())}}
export const beamShader=`
 uniform int beamCount;uniform vec4 beamCars[${MOST}];uniform vec2 beamStrength[${MOST}];uniform vec4 beamPop;uniform vec3 beamPopTint;
 // Light of the nearest cars on a spot of the world, seen from above.
 vec3 carLight(vec2 p){
  vec3 sum=vec3(0.);
  for(int i=0;i<${MOST};i++){
   if(i>=beamCount)break;
   vec2 d=p-beamCars[i].xy,way=beamCars[i].zw;
   float f=dot(d,vec2(way.x,-way.y)),s=dot(d,vec2(way.y,way.x));
   if(f>1.8&&beamStrength[i].x>0.){
    float w=.75+.2*f,l=s+.66,r=s-.66;
    float cone=exp(-l*l/(w*w))+exp(-r*r/(w*w));
    sum+=vec3(.93,.97,1.)*beamStrength[i].x*cone*smoothstep(1.8,6.5,f)*smoothstep(82.,26.,f)/(1.+f*f*.0016);
   }else if(f<-1.6&&beamStrength[i].y>0.){
    float b=-f-2.2;
    sum+=vec3(1.,.045,.02)*beamStrength[i].y*smoothstep(-.6,.7,b)*exp(-max(0.,b)*.62-s*s*.42);
   }
  }
  // An exhaust burst: a short warm patch behind the car.
  vec2 dp=p-beamPop.xy;sum+=beamPopTint*beamPop.z*exp(-dot(dp,dp)*1.1);
  return sum/(1.+.32*sum.g);
 }`
export const beamUniforms=()=>({beamPop:beams.pop,beamPopTint:beams.popTint,beamCount:beams.count,beamCars:beams.cars,beamStrength:beams.strength})
// Boards and kerbs: unlit materials that still answer to headlights.
export function catchBeams(m,amount=.5){
 m.onBeforeCompile=sh=>{
  Object.assign(sh.uniforms,beamUniforms())
  sh.vertexShader='varying vec2 beamAt;\n'+sh.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\n beamAt=(modelMatrix*vec4(transformed,1.)).xz;')
  sh.fragmentShader='varying vec2 beamAt;\n'+beamShader+'\n'+sh.fragmentShader.replace('#include <opaque_fragment>',`outgoingLight*=1.+${amount.toFixed(2)}*carLight(beamAt);\n#include <opaque_fragment>`)
 }
 m.customProgramCacheKey=()=>'beams'+amount
 return m
}
// lit: [{b, tail, head}] of this frame. x, z: the camera.
export function shineOn(lit,x,z,night){
 let n=0
 if(night){
  lit.sort((p,q)=>Math.hypot(p.b.x-x,p.b.z-z)-Math.hypot(q.b.x-x,q.b.z-z))
  for(const {b,tail,head} of lit){
   if(n===MOST)break
   if(!tail&&!head)continue
   beams.cars.value[n].set(b.x,b.z,Math.sin(b.a),Math.cos(b.a));beams.strength.value[n++].set(head*.8,tail*.22)
  }
 }
 beams.count.value=n
}
// One real light for a driver at home: it falls on cars, plants, houses and the land ahead.
export function headlight(power=95){
 const light=new T.SpotLight(0xeaf2ff,0,130,.5,.95,1)
 light.castShadow=false
 return {light,
  add(scene){scene.add(light,light.target)},
  aim(b,on){
   const s=Math.sin(b.a),c=Math.cos(b.a)
   light.position.set(b.x+s*2.2,.72,b.z-c*2.2);light.target.position.set(b.x+s*32,.35,b.z-c*32);light.target.updateMatrixWorld()
   light.intensity=on?power:0
  }}
}
