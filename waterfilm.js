import * as T from 'three'
import {forecast,mobileWeather} from './weather.js'

// Existing planar reflector provides the sharp lobe. Wet areas trade the
// blurred asphalt reflection for this sharp sample as roughness decreases.
let atlas
export function waterFilm(mat){
 const cars=Array.from({length:10},()=>new T.Vector3(0,0,0))
 const u=mat.uniforms
 Object.assign(u,{wetRoad:{value:0},rainfall:{value:0},rippleMap:{value:null},
  clockWet:{value:0},tyres:{value:cars},detailWet:{value:0}})
 mat.vertexShader='varying vec2 worldRoad;\n'+mat.vertexShader.replace('roadUV = uv;', 'worldRoad = vec2(position.x,-position.y);roadUV = uv;')
 mat.fragmentShader=`
 varying vec2 worldRoad;
 uniform sampler2D rippleMap;
 uniform float wetRoad,rainfall,clockWet,detailWet;
 uniform vec3 tyres[10];
 float rippleHeight(vec2 p){
  float f=mod(floor(clockWet*24.),30.);
  vec2 tile=vec2(mod(f,5.),floor(f/5.));
  return texture2D(rippleMap,(tile+clamp(fract(p),.002,.998))/vec2(5.,6.)).r;
 }
 `+mat.fragmentShader.replace('vec2 screenUV=vUv.xy/vUv.w;',`
  vec2 screenUV=vUv.xy/max(.001,vUv.w);
  vec2 p=worldRoad;
  // Mirror puddleDepth in weather.js, in world metres even across lap seams.
  float depth=0.;
  if(rainfall>0.){
   float basin=.45*sin(.51*p.x+.13*p.y)+.35*cos(.41*p.y-.17*p.x)+.20*sin(.93*p.x+.66*p.y);
   depth=rainfall*smoothstep(${mobileWeather?".74":".58"}-.38*rainfall,.94,basin);
  }
  float pool=smoothstep(.01,.29,depth);
  vec2 normalOffset=vec2(0.);
  if(pool>0. && detailWet>.5){
   vec2 q=p*.27;
   float h=rippleHeight(q);
   normalOffset=vec2(rippleHeight(q+vec2(.006,0.)),rippleHeight(q+vec2(0.,.006)))-h;
   normalOffset+=.13*(texture2D(tTar,q*.38+clockWet*.045).rg-texture2D(tTar,q*.63-clockWet*.03).gr);
   for(int i=0;i<10;i++){
    vec2 delta=p-tyres[i].xy;
    float d=length(delta);
    normalOffset+=delta/max(.01,d)*sin(10.*d-clockWet*17.)*(1.-smoothstep(1.,5.,d))*tyres[i].z*.18;
   }
   screenUV+=normalOffset*.039;
  }
 `).replace('screenUV+=vec2(.009,.04)*n;', 'screenUV+=vec2(.009,.04)*n*(1.-.92*pool);')
 .replace('vec3 reflection=vec3(0.);','vec3 sharp=vec3(.12,.16,.21)*(.38+daylight),reflection=vec3(0.);')
 .replace('reflection=texture2D(tDiffuse,screenUV).rgb*.4;',`
  sharp=texture2D(tDiffuse,screenUV).rgb;
  reflection=sharp*.4;`)
 .replace('vec2 delta=vec2(.00085,.004)*float(j);','vec2 delta=vec2(.00085,.004)*float(j)*(1.-.62*wetRoad);')

 .replace('pavement+reflection*wetness',`pavement*(1.-.3*wetRoad-.22*pool)
   +mix(reflection,sharp,pool)
    *mix(wetness*min(1.,1.35*wetRoad),.66,pool)
   +vec3(.38,.47,.55)*length(normalOffset)*pool`)
 return (all,time,tier)=>{
  u.rainfall.value=forecast.rain
  u.wetRoad.value=forecast.rain||forecast.cloud*.27
  u.clockWet.value=time
  if(mobileWeather)tier=0
  if(forecast.rain&&tier>0&&!atlas){
   atlas=new T.TextureLoader().load('tour/ripples.png')
   atlas.flipY=false;atlas.generateMipmaps=false;atlas.minFilter=T.LinearFilter
  }
  u.rippleMap.value=atlas??null
  u.detailWet.value=Number(tier>0&&!!atlas?.image)
  for(let i=0;i<cars.length;i++){
   const b=all[i]
   if(b)cars[i].set(b.x,b.z,Math.min(1,Math.abs(b.v)/25))
   else cars[i].z=0
  }
 }
}
