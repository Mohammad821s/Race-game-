import * as T from 'three'
import {HDRLoader} from './HDRLoader.js'
import {ShaderPass} from './post/postprocessing/ShaderPass.js'

let other,blend=0,hdr,source,loading,moonTex,moonLoad
export function loadMoon(){
 return moonLoad??=new T.TextureLoader().loadAsync('tour/moon.jpg').then(t=>{t.colorSpace=T.SRGBColorSpace;t.wrapS=T.RepeatWrapping;moonTex=t},()=>{moonLoad=null})
}
// The town has sharp skies of its own (tools: sky.mjs, from CC0 panoramas of Poly Haven): the upper half only, colour = sqrt(light / PEAK).
// sunU: where the sun stands in the picture; low: its light just above the horizon.
const PEAK=3,OWN={day:{sunU:.5951,low:[.547,.659,.789]},eve:{sunU:.6084,low:[.851,.437,.389]}}
const ownSky=(name,small)=>new T.TextureLoader().loadAsync('zone/sky_'+name+(small?'_s':'')+'.webp').then(t=>{t.generateMipmaps=false;t.minFilter=T.LinearFilter;t.userData={peak:PEAK,...OWN[name]};return t})
export function loadSky(file,second,mix,own=null,small=false){
 const key=file+second+mix+own
 if(source===key&&loading)return loading
 hdr?.dispose();hdr=null
 other?.dispose();other=null
 source=key
 // The race waits for the moon too, or a slow download leaves a plain disc for the whole race.
 loadMoon()
 const request=async()=>{
  const extra=mix?new HDRLoader().loadAsync('tour/'+second+'.hdr').catch(()=>null):null
  let t
  if(own)try{t=await ownSky(own,small)}catch(e){console.warn('sky',own,e)}
  if(!t)for(const name of [file,'sunflowers_puresky']){
   try{t=await new HDRLoader().loadAsync('tour/'+name+'.hdr');break}
   catch(e){console.warn('sky',name,e)}
  }
  await moonLoad
  const next=await extra
  if(source!==key){t?.dispose();next?.dispose();return}
  other=next
  if(other)other.wrapS=T.RepeatWrapping
  blend=other?mix:0
  hdr=t
  if(t)t.wrapS=T.RepeatWrapping
  else loading=null
  return t
 }
 return loading=request()
}
export const skyReady=()=>hdr

// Where the sun stands in the photo (u along the panorama), so the light can match it.
const PHOTO_SUN_U=.6
const v3=(x,y,z)=>new T.Vector3(x,y,z)
const c3=(r,g,b)=>new T.Vector3(r,g,b)

// The mean colour of a sky photo just above the horizon.
const lows=new WeakMap()
function low(t){
 if(t.userData.low)return c3(...t.userData.low)
 if(lows.has(t))return lows.get(t)
 const {data,width:w,height:h}=t.image,sum=c3(0,0,0),half=t.type===T.HalfFloatType
 let n=0
 // The first row of the data is the top of the photo.
 for(const e of [4,7,10]){const y=Math.round((.5-e/180)*h)
  for(let x=0;x<w;x+=8){const i=(y*w+x)*4,v=k=>half?T.DataUtils.fromHalfFloat(data[i+k]):data[i+k];sum.add(c3(v(0),v(1),v(2)));n++}}
 sum.divideScalar(n);lows.set(t,sum);return sum
}
// How far the air and the sky melt into one another at the horizon: fully under clouds, mostly on a clear night,
// when nothing lights the air but the sky itself.
export const airBlend=look=>Math.max(T.MathUtils.smoothstep(look.cloud??0,0,.35),look.sky.night?.8:0)
// The colour far things fade into. On a clear day the look's own, else what the sky shows at the horizon.
export function airColour(look,clear,out){
 const under=airBlend(look)
 out.copy(clear)
 if(!under||!hdr?.image?.data&&!hdr?.userData?.low)return out
 const s=look.sky,grade=s.horizon.clone().lerp(s.zenith,.35),c=low(hdr).clone();if(!hdr.userData.low)c.multiply(grade)
 if(other?.image?.data)c.lerp(low(other).clone().multiply(grade),blend)
 c.multiplyScalar(s.gain)
 // A lit city keeps a faint glow in the air at night.
 const glow=s.night?.22:.04
 return out.lerp(new T.Color(c.x+clear.r*glow,c.y+clear.g*glow,c.z+clear.b*glow),under)
}

// Each look: sky grade, sun, fill light, fog, exposure and the post chain.
export const LOOKS={
 day:{
  elevation:48,sunColor:0xfff1dc,sunPower:3.3,hemiSky:0xe9f4ff,hemiGround:0x8d8778,hemi:1.45,
  exposure:1,env:1.1,fog:0xb3c9e2,fogDensity:.0022,wet:1,
  sky:{gain:1,clampTop:60,zenith:c3(.8,.95,1.2),horizon:c3(1.02,1.02,1.03),glow:c3(.55,.5,.42),glowPow:48,disc:.99955,discGain:60,sunTint:c3(1,.96,.9),night:0,photoSun:1},
  bloom:[.22,.45,1.65],lens:.55,
  grade:{sat:1.14,contrast:1.1,shadow:c3(.97,1,1.04),high:c3(1.03,1.01,.97),vig:.28,grain:.012,ca:.0025}
 },
 // Clean Paris daylight: a southern sun at 44 degrees, light air, a little warmer.
 paris:{
  elevation:44,azimuth:[.5,.866],sunColor:0xfff0d8,sunPower:3.7,hemiSky:0xf2eee6,hemiGround:0xb3a68e,hemi:1.4,
  exposure:1.06,env:.84,fog:0xbccfe2,fogDensity:.0006,wet:1,
  sky:{gain:1,clampTop:60,zenith:c3(.8,.95,1.2),horizon:c3(1.02,1.02,1.03),glow:c3(.55,.5,.42),glowPow:48,disc:.99955,discGain:60,sunTint:c3(1,.96,.9),night:0,photoSun:1},
  bloom:[.16,.45,1.75],lens:.4,
  grade:{sat:1.1,contrast:1.08,shadow:c3(1.02,1,.97),high:c3(1.02,1.01,.98),vig:.22,grain:.01,ca:.0015}
 },
 // Tokyo. The sun stands where it stands over Shibuya, and the light baked into the town was worked out for just these two (tools: light.mjs):
 // late morning from the south-south-east, evening from the west-south-west.
 tokyo:{
  elevation:44,azimuth:[.4226,.9063],sunColor:0xfff0da,sunPower:4.6,hemiSky:0xdfeaf8,hemiGround:0xc9bca6,hemi:1.25,
  exposure:.88,env:1.65,fog:0xb7cde4,fogDensity:.00085,haze:[1.25,1.2,1.08,.55],eye:.8,wet:1,
  sky:{gain:1,clampTop:60,zenith:c3(.8,.95,1.2),horizon:c3(1.02,1.02,1.03),glow:c3(.4,.38,.32),glowPow:60,disc:.99962,discGain:60,sunTint:c3(1,.96,.88),night:0,photoSun:1},
  bloom:[.2,.5,1.55],lens:.5,
  grade:{sat:1.12,contrast:1.1,shadow:c3(.97,1,1.05),high:c3(1.03,1.01,.97),vig:.24,grain:.01,ca:.0015}
 },
 tokyoEve:{
  elevation:9,azimuth:[-.9397,.342],sunColor:0xff9448,sunPower:6.2,hemiSky:0xb9a3d6,hemiGround:0x9a6a5a,hemi:1.05,
  exposure:.96,env:1.3,fog:0xb58a93,fogDensity:.0013,haze:[2.1,.98,.42,.95],eye:.5,wet:.6,
  sky:{gain:.8,clampTop:3,zenith:c3(.42,.5,.82),horizon:c3(1.75,.86,.5),glow:c3(1.3,.55,.2),glowPow:26,disc:.99945,discGain:46,sunTint:c3(1,.62,.32),night:0,photoSun:0},
  bloom:[.4,.6,1.2],lens:.9,
  grade:{sat:1.12,contrast:1.12,shadow:c3(.93,.96,1.09),high:c3(1.06,1,.91),vig:.32,grain:.013,ca:.0022}
 },
 sunset:{
  elevation:7,sunColor:0xffa660,sunPower:3.1,hemiSky:0xffc9a6,hemiGround:0x5d4a63,hemi:1.05,
  exposure:.9,env:1.1,fog:0xd99a7a,fogDensity:.0038,wet:.42,
  sky:{gain:.62,clampTop:3,zenith:c3(.42,.5,.82),horizon:c3(1.75,.86,.5),glow:c3(2.1,.95,.42),glowPow:10,disc:.99935,discGain:55,sunTint:c3(1,.62,.32),night:0,photoSun:0},
  bloom:[.42,.55,1.15],lens:1,
  grade:{sat:1.14,contrast:1.1,shadow:c3(.9,.96,1.1),high:c3(1.08,.99,.88),vig:.36,grain:.016,ca:.0032}
 },
 night:{
  elevation:40,moon:14,sunColor:0xc8d6ff,sunPower:2.7,hemiSky:0xa8bbf2,hemiGround:0x433c5c,hemi:1.75,
  exposure:1.06,env:1.05,fog:0x2f3359,fogDensity:.0034,wet:.3,
  sky:{gain:.22,clampTop:2.4,zenith:c3(.25,.36,.78),horizon:c3(.62,.58,.92),glow:c3(.26,.34,.62),glowPow:60,disc:.9996,discGain:16,sunTint:c3(.9,.94,1),night:1,photoSun:0},
  bloom:[.55,.5,1.25],lens:.25,
  grade:{sat:1.05,contrast:1.04,shadow:c3(.9,.97,1.12),high:c3(1.04,1,.96),vig:.32,grain:.018,ca:.0032}
 }
}
LOOKS.tokyoNight={...LOOKS.night,sunPower:1.35,hemi:1.25,env:.9,exposure:1.12,haze:[.12,.13,.24,0],eye:.35}

// Sun direction for a look: the same side of the road as before, at the look's height.
export function sunDirection(look){
 const flat=(look.azimuth?v3(look.azimuth[0],0,look.azimuth[1]):v3(-35,0,-68)).normalize(),e=look.elevation*Math.PI/180
 return flat.multiplyScalar(Math.cos(e)).setY(Math.sin(e)).normalize()
}

const skyVertex=`varying vec3 vDir;
void main(){vDir=(modelMatrix*vec4(position,0.)).xyz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`
const skyFragment=`varying vec3 vDir;
uniform sampler2D map,moonMap,secondMap;uniform float skyBlend;uniform float hasMoon,haze;uniform float rot,gain,clampTop,glowPow,disc,discGain,night,photoSun,hasMap;
uniform vec3 zenith,horizon,glow,sunDir,sunTint,air;uniform float thick,pack;
#ifdef CLOSE
uniform sampler2D closeMap;uniform float hasClose;
#endif
float hash(vec3 p){return fract(sin(dot(p,vec3(12.9898,78.233,45.164)))*43758.5453);}
void main(){
 vec3 d=normalize(vDir);
 float u=atan(d.z,d.x)/6.2831853+.5+rot;
 float v=asin(clamp(d.y,-1.,1.))/3.14159265+.5;
 vec3 photo=hasMap>.5?texture2D(map,vec2(u,pack>0.?max(v*2.-1.,.001):max(v,.502))).rgb:vec3(.6,.7,.85);
 if(pack>0.)photo=(photo*photo+(hash(d*913.)-.5)*.012*photo)*pack;
 else if(skyBlend>0.)photo=mix(photo,texture2D(secondMap,vec2(u,max(v,.502))).rgb,skyBlend);
 #ifdef CLOSE
 // Straight ahead, the same photo from its 8K original: the garage lens is too long for the 1K one.
 vec2 near=vec2(atan(d.x,-d.z)/1.66+.5,asin(clamp(d.y,-1.,1.))/.424);
 float rim=smoothstep(0.,.14,near.x)*smoothstep(1.,.86,near.x);
 photo=mix(photo,texture2D(closeMap,vec2(near.x,max(near.y,.004))).rgb*4.,hasClose*rim*smoothstep(1.,.75,near.y));
 #endif
 float cloud=clamp(dot(photo,vec3(.33))*.9,0.,1.);
 vec3 c=min(photo,vec3(clampTop));
 float h=clamp(d.y,0.,1.);
 vec3 tint=mix(horizon,zenith,pow(h,.42))*gain;
 if(pack>0.){c=photo*gain;if(skyBlend>0.)c=mix(c,min(texture2D(secondMap,vec2(u,max(v,.502))).rgb,vec3(clampTop))*tint,skyBlend);}
 else c*=tint;
 float s=max(dot(d,sunDir),0.);
 c+=glow*(pow(s,glowPow)+.25*pow(s,glowPow*.12))*(1.-photoSun*.6)*(1.-.4*night);
 if(night>.5&&hasMoon>.5){
  vec3 rr0=normalize(cross(vec3(0.,1.,0.),sunDir)),uu0=cross(sunDir,rr0);
  vec2 q=vec2(dot(d,rr0),dot(d,uu0))/.036;float r=length(q);
  if(s>.9){
   // Soft halo and two thin rings around the disc.
   float out1=smoothstep(.96,1.06,r);
   float halo=.3*exp(-max(r-1.,0.)*1.7)+.05*exp(-pow((r-2.9)/.28,2.))+.025*exp(-pow((r-4.6)/.5,2.));
   c+=sunTint*halo*out1*discGain/16.*(1.-cloud*.4);
   if(r<1.04){
    // The disc replaces the glow behind it: adding on top washed the craters out.
    vec3 n=vec3(q,sqrt(max(0.,1.-r*r)));
    vec3 m=texture2D(moonMap,vec2(atan(n.x,n.z)/6.2831853+.5,asin(clamp(n.y,-1.,1.))/3.14159265+.5)).rgb;
    m=pow(m,vec3(1.55))*1.9*mix(.72,1.,n.z);
    float k=(1.-smoothstep(.97,1.03,r))*(1.-cloud*.25);
    c=c*(1.-.9*k*min(discGain/16.,1.))+m*discGain*.095*k;
   }
  }
 }else c+=sunTint*smoothstep(disc,1.,s)*discGain*(1.-cloud*.55);
 if(night>.5){
  vec3 p=floor(d*520.);
  float star=smoothstep(.9972,1.,hash(p))*smoothstep(.04,.3,d.y)*(1.-smoothstep(.12,.45,cloud));
  c+=vec3(.9,.95,1.)*star*1.6*(1.-haze);
 }
 if(d.y<0.)c=mix(c,horizon*gain*.55,clamp(-d.y*7.,0.,1.));
 // Under clouds the sky sinks into the same air that hides the far land and sea, so no line is left between them.
 c=mix(c,air,thick*exp(-max(d.y,0.)*17.));
 gl_FragColor=vec4(c,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`

export function skyMaterial(close=false){
 return new T.ShaderMaterial({defines:close?{CLOSE:1}:{},
  uniforms:{pack:{value:0},air:{value:new T.Color(0)},thick:{value:0},closeMap:{value:null},hasClose:{value:0},secondMap:{value:null},skyBlend:{value:0},haze:{value:0},map:{value:null},moonMap:{value:null},hasMoon:{value:0},hasMap:{value:0},rot:{value:0},gain:{value:1},clampTop:{value:60},glowPow:{value:48},disc:{value:.9995},discGain:{value:60},night:{value:0},photoSun:{value:1},
   zenith:{value:c3(1,1,1)},horizon:{value:c3(1,1,1)},glow:{value:c3(0,0,0)},sunDir:{value:v3(0,1,0)},sunTint:{value:c3(1,1,1)}},
  vertexShader:skyVertex,fragmentShader:skyFragment,side:T.BackSide,depthWrite:false,fog:false
 })
}

// Fill the sky uniforms for a look. The photo is turned so its sun sits behind ours by day,
// and away from it at sunset and night, where the light comes from our own low sun or moon.
export function gradeSky(material,look,dir,photo=hdr){
 const u=material.uniforms,s=look.sky
 u.secondMap.value=photo===hdr?other??hdr:photo;u.skyBlend.value=photo===hdr?blend:0
 u.haze.value=look.cloud??0;u.map.value=photo;u.hasMap.value=photo?1:0;u.moonMap.value=s.night?moonTex:null;u.hasMoon.value=s.night&&moonTex?1:0
 for(const k of ['gain','clampTop','glowPow','disc','discGain','night','photoSun'])u[k].value=s[k]
 for(const k of ['zenith','horizon','glow','sunTint'])u[k].value.copy(s[k])
 u.sunDir.value.copy(look.moon?sunDirection({elevation:look.moon}):dir)
 const sunU=Math.atan2(dir.z,dir.x)/(2*Math.PI)+.5,own=photo?.userData.sunU // same side of the road for light and moon
 u.pack.value=photo?.userData.peak||0
 u.rot.value=(own??PHOTO_SUN_U)-sunU+(s.photoSun||own?0:.5)
}

// Reflections for cars and road come from the same graded sky.
export function skyEnvironment(pm,look,dir){
 const scene=new T.Scene(),m=skyMaterial()
 gradeSky(m,look,dir)
 m.uniforms.discGain.value*=.12
 const sphere=new T.Mesh(new T.SphereGeometry(50,48,24),m);scene.add(sphere)
 const rt=pm.fromScene(scene,0,.1,200)
 sphere.geometry.dispose();m.dispose()
 return rt
}

// Lens: flare ghosts, halo and a streak from the sun, only when the sky around it is actually seen.
const quadVertex='varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}'
export function lensPass(){
 return new ShaderPass({
  uniforms:{tDiffuse:{value:null},sun:{value:new T.Vector2(.5,.5)},front:{value:0},power:{value:0},tint:{value:c3(1,.8,.6)},aspect:{value:1}},
  vertexShader:quadVertex,
  fragmentShader:`varying vec2 vUv;uniform sampler2D tDiffuse;uniform vec2 sun;uniform float front,power,aspect;uniform vec3 tint;
  float disk(vec2 p,vec2 c,float r,float soft){vec2 d=p-c;d.x*=aspect;return 1.-smoothstep(r*(1.-soft),r,length(d));}
  void main(){
   vec3 c=texture2D(tDiffuse,vUv).rgb;
   if(power>0.&&front>.5){
    float seen=0.;
    for(int i=0;i<5;i++){vec2 o=vec2(float(i-2)*.006,float((i*7)%5-2)*.006);seen+=dot(texture2D(tDiffuse,sun+o).rgb,vec3(.2126,.7152,.0722));}
    seen=smoothstep(1.2,5.,seen/5.);
    vec2 edge=smoothstep(vec2(-.15),vec2(.08),sun)*smoothstep(vec2(1.15),vec2(.92),sun);
    float vis=seen*edge.x*edge.y*power;
    if(vis>.001){
     vec2 axis=vec2(.5)-sun;vec3 f=vec3(0.);
     f+=vec3(1.,.55,.3)*disk(vUv,sun+axis*.55,.035,.7)*.22;
     f+=vec3(.45,.8,1.)*disk(vUv,sun+axis*.85,.06,.5)*.12;
     f+=vec3(.8,1.,.55)*disk(vUv,sun+axis*1.25,.018,.6)*.3;
     f+=vec3(1.,.45,.75)*disk(vUv,sun+axis*1.6,.09,.25)*.08;
     f+=vec3(.5,.7,1.)*disk(vUv,sun+axis*2.,.14,.15)*.06;
     vec2 d=vUv-sun;d.x*=aspect;float r=length(d);
     f+=vec3(.7,.85,1.)*smoothstep(.03,0.,abs(r-.24))*.05;
     f+=tint*exp(-abs(d.y)*260.)*exp(-abs(d.x)*3.)*.9;
     f+=tint*exp(-r*9.)*.35;
     c+=f*tint*vis;
    }
   }
   gl_FragColor=vec4(c,1.);
  }`
 })
}

// Colour grade after tone mapping: saturation, contrast, split toning, vignette, a little fringe and grain.
export function gradePass(){
 return new ShaderPass({
  uniforms:{tDiffuse:{value:null},sat:{value:1},contrast:{value:1},shadow:{value:c3(1,1,1)},high:{value:c3(1,1,1)},vig:{value:0},grain:{value:0},ca:{value:0},time:{value:0},res:{value:new T.Vector2(1,1)}},
  vertexShader:quadVertex,
  fragmentShader:`varying vec2 vUv;uniform sampler2D tDiffuse;uniform float sat,contrast,vig,grain,ca,time;uniform vec3 shadow,high;uniform vec2 res;
  float hash(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
  void main(){
   vec2 o=vUv-.5;float r2=dot(o,o);vec3 c;
   if(ca>0.){vec2 s=o*ca*r2*4.;c=vec3(texture2D(tDiffuse,vUv+s).r,texture2D(tDiffuse,vUv).g,texture2D(tDiffuse,vUv-s).b);}
   else c=texture2D(tDiffuse,vUv).rgb;
   float l=dot(c,vec3(.2126,.7152,.0722));
   c=mix(vec3(l),c,sat);
   c=(c-.5)*contrast+.5;
   c*=mix(shadow,high,smoothstep(0.,.85,l));
   c*=1.-vig*smoothstep(.08,.6,r2*1.6);
   c+=(hash(floor(vUv*res)+fract(time)*91.)-.5)*grain;
   gl_FragColor=vec4(clamp(c,0.,1.),1.);
  }`
 })
}

export function applyGrade(pass,look,w,h){
 const u=pass.uniforms,g=look.grade
 u.sat.value=g.sat;u.contrast.value=g.contrast;u.shadow.value.copy(g.shadow);u.high.value.copy(g.high)
 u.vig.value=g.vig;u.grain.value=g.grain;u.ca.value=g.ca;u.res.value.set(w,h);u.time.value=performance.now()/1000%100
}
