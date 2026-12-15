import * as T from 'three'
import {HDRLoader} from './HDRLoader.js'
import {ShaderPass} from './post/postprocessing/ShaderPass.js'

// One real sky for every time of day: "Sunflowers (Pure Sky)" from Poly Haven (CC0).
// Day, sunset and night are the same clouds, graded in the shader below.
let hdr=null,loading=null
export function loadSky(){
 return loading??=new Promise(done=>new HDRLoader().load('tour/sunflowers_puresky.hdr',t=>{hdr=t;done(t)},undefined,e=>{console.warn('sky',e);done(null)}))
}
export const skyReady=()=>hdr

// Where the sun stands in the photo (u along the panorama), so the light can match it.
const PHOTO_SUN_U=.6
const v3=(x,y,z)=>new T.Vector3(x,y,z)
const c3=(r,g,b)=>new T.Vector3(r,g,b)

// Each look: sky grade, sun, fill light, fog, exposure and the post chain.
export const LOOKS={
 day:{
  elevation:48,sunColor:0xfff1dc,sunPower:3.3,hemiSky:0xe9f4ff,hemiGround:0x8d8778,hemi:1.45,
  exposure:1,env:1.1,fog:0xb3c9e2,fogDensity:.0022,wet:1,
  sky:{gain:1,clampTop:60,zenith:c3(.8,.95,1.2),horizon:c3(1.02,1.02,1.03),glow:c3(.55,.5,.42),glowPow:48,disc:.99955,discGain:60,sunTint:c3(1,.96,.9),night:0,photoSun:1},
  bloom:[.22,.45,1.65],lens:.55,
  grade:{sat:1.14,contrast:1.1,shadow:c3(.97,1,1.04),high:c3(1.03,1.01,.97),vig:.28,grain:.012,ca:.0025}
 },
 sunset:{
  elevation:7,sunColor:0xffa660,sunPower:3.1,hemiSky:0xffc9a6,hemiGround:0x5d4a63,hemi:1.05,
  exposure:.9,env:1.1,fog:0xd99a7a,fogDensity:.0038,wet:.42,
  sky:{gain:.62,clampTop:3,zenith:c3(.42,.5,.82),horizon:c3(1.75,.86,.5),glow:c3(2.1,.95,.42),glowPow:10,disc:.99935,discGain:55,sunTint:c3(1,.62,.32),night:0,photoSun:0},
  bloom:[.42,.55,1.15],lens:1,
  grade:{sat:1.14,contrast:1.1,shadow:c3(.9,.96,1.1),high:c3(1.08,.99,.88),vig:.36,grain:.016,ca:.0032}
 },
 night:{
  elevation:32,sunColor:0x9fb6ff,sunPower:1.05,hemiSky:0x8a8fd6,hemiGround:0x2a2238,hemi:.95,
  exposure:.86,env:.65,fog:0x262444,fogDensity:.0042,wet:0,
  sky:{gain:.075,clampTop:1.4,zenith:c3(.2,.28,.62),horizon:c3(.55,.45,.85),glow:c3(.22,.3,.55),glowPow:180,disc:.99993,discGain:9,sunTint:c3(.85,.9,1),night:1,photoSun:0},
  bloom:[.62,.42,1.5],lens:.25,
  grade:{sat:1.06,contrast:1.12,shadow:c3(.86,.95,1.16),high:c3(1.05,1,.95),vig:.42,grain:.02,ca:.0035}
 }
}

// Sun direction for a look: the same side of the road as before, at the look's height.
export function sunDirection(look){
 const flat=v3(-35,0,-68).normalize(),e=look.elevation*Math.PI/180
 return flat.multiplyScalar(Math.cos(e)).setY(Math.sin(e)).normalize()
}

const skyVertex=`varying vec3 vDir;
void main(){vDir=(modelMatrix*vec4(position,0.)).xyz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`
const skyFragment=`varying vec3 vDir;
uniform sampler2D map;uniform float rot,gain,clampTop,glowPow,disc,discGain,night,photoSun,hasMap;
uniform vec3 zenith,horizon,glow,sunDir,sunTint;
float hash(vec3 p){return fract(sin(dot(p,vec3(12.9898,78.233,45.164)))*43758.5453);}
void main(){
 vec3 d=normalize(vDir);
 float u=atan(d.z,d.x)/6.2831853+.5+rot;
 float v=asin(clamp(d.y,-1.,1.))/3.14159265+.5;
 vec3 photo=hasMap>.5?texture2D(map,vec2(u,max(v,.502))).rgb:vec3(.6,.7,.85);
 float cloud=clamp(dot(photo,vec3(.33))*.9,0.,1.);
 vec3 c=min(photo,vec3(clampTop));
 float h=clamp(d.y,0.,1.);
 c*=mix(horizon,zenith,pow(h,.42))*gain;
 float s=max(dot(d,sunDir),0.);
 c+=glow*(pow(s,glowPow)+.25*pow(s,glowPow*.12))*(1.-photoSun*.6);
 c+=sunTint*smoothstep(disc,1.,s)*discGain*(1.-cloud*.55);
 if(night>.5){
  vec3 p=floor(d*520.);
  float star=smoothstep(.9972,1.,hash(p))*smoothstep(.04,.3,d.y)*(1.-smoothstep(.12,.45,cloud));
  c+=vec3(.9,.95,1.)*star*1.6;
 }
 if(d.y<0.)c=mix(c,horizon*gain*.55,clamp(-d.y*7.,0.,1.));
 gl_FragColor=vec4(c,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`

export function skyMaterial(){
 return new T.ShaderMaterial({
  uniforms:{map:{value:null},hasMap:{value:0},rot:{value:0},gain:{value:1},clampTop:{value:60},glowPow:{value:48},disc:{value:.9995},discGain:{value:60},night:{value:0},photoSun:{value:1},
   zenith:{value:c3(1,1,1)},horizon:{value:c3(1,1,1)},glow:{value:c3(0,0,0)},sunDir:{value:v3(0,1,0)},sunTint:{value:c3(1,1,1)}},
  vertexShader:skyVertex,fragmentShader:skyFragment,side:T.BackSide,depthWrite:false,fog:false
 })
}

// Fill the sky uniforms for a look. The photo is turned so its sun sits behind ours by day,
// and away from it at sunset and night, where the light comes from our own low sun or moon.
export function gradeSky(material,look,dir){
 const u=material.uniforms,s=look.sky
 u.map.value=hdr;u.hasMap.value=hdr?1:0
 for(const k of ['gain','clampTop','glowPow','disc','discGain','night','photoSun'])u[k].value=s[k]
 for(const k of ['zenith','horizon','glow','sunTint'])u[k].value.copy(s[k])
 u.sunDir.value.copy(dir)
 const sunU=Math.atan2(dir.z,dir.x)/(2*Math.PI)+.5
 u.rot.value=PHOTO_SUN_U-sunU+(s.photoSun?0:.5)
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
