import * as T from 'three'
import {forecast,mobileWeather} from './weather.js'

// Existing planar reflector provides the sharp lobe. Wet areas trade the
// blurred asphalt reflection for this sharp sample as roughness decreases.
let atlas
export function waterFilm(mat){
 const cars=Array.from({length:10},()=>new T.Vector4())
 const path=Array.from({length:40},()=>new T.Vector2())
 const frames=new WeakMap()
 const u=mat.uniforms
 Object.assign(u,{wetRoad:{value:0},rainfall:{value:0},rippleMap:{value:null},
  clockWet:{value:0},tyres:{value:cars},path:{value:path},detailWet:{value:0}})
 mat.vertexShader='varying vec2 worldRoad;\n'+mat.vertexShader.replace('roadUV = uv;', 'worldRoad = vec2(position.x,-position.y);roadUV = uv;')
 mat.fragmentShader=`
 varying vec2 worldRoad;
 uniform sampler2D rippleMap;
 uniform float wetRoad,rainfall,clockWet,detailWet;
 uniform vec4 tyres[10]; uniform vec2 path[40];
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
    vec4 car=tyres[i];
    vec2 offset=p-car.xy;
    if(car.w<.01 || dot(offset,offset)>1800.)continue;
    vec2 forward=vec2(sin(car.z),-cos(car.z));
    vec2 side=vec2(-forward.y,forward.x);
    float x=dot(offset,side),z=dot(offset,forward);
    float bow=length(vec2(abs(x)-.82,z-1.55));
    float wave=.34*exp(-5.*abs(bow-.54))*step(1.5,z);
    wave-=.21*exp(-3.*abs(abs(x)-.82)-abs(z+2.));
    vec2 prev=car.xy;
    for(int j=0;j<4;j++){
     vec2 endPoint=path[i*4+j],seg=endPoint-prev;
     float t=clamp(dot(p-prev,seg)/max(.001,dot(seg,seg)),0.,1.);
     float age=(float(j)+t)*.25;
     float width=length(p-prev-t*seg)-.82-3.4*age;
     wave+=.32*cos(width*5.)*exp(-abs(width)*1.8)*(1.-age)*step(z,0.)*step(.001,dot(seg,seg));
     prev=endPoint;
    }
    normalOffset+=wave*car.w*(side*sign(x)+forward*.3);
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
    *mix(wetness*(wetRoad==0.?1.:min(1.,1.35*wetRoad)),.66,pool)
   +vec3(.38,.47,.55)*length(normalOffset)*pool`)
 return (all,time,tier)=>{
  u.rainfall.value=forecast.rain
  u.wetRoad.value=forecast.name==="Clear"?0:Math.max(forecast.rain,forecast.cloud*.27)
  u.clockWet.value=time
  if(mobileWeather)tier=0
  if(forecast.rain&&tier>0&&!atlas){
   atlas=new T.TextureLoader().load('tour/ripples.png')
   atlas.flipY=false;atlas.generateMipmaps=false;atlas.minFilter=T.LinearFilter
  }
  u.rippleMap.value=atlas??null
  u.detailWet.value=Number(tier>0&&!!atlas?.image)
  if(!u.detailWet.value||!forecast.rain)return
  for(let i=0;i<cars.length;i++){
   const b=all[i],start=i*4
   if(!b){cars[i].w=0;continue}
   cars[i].set(b.x,b.z,b.a,Math.min(1,Math.abs(b.v)/42))
   const last=frames.get(b)
   if(last==null||time<last||time-last>.45||Math.hypot(b.x-path[start].x,b.z-path[start].y)>45){
    for(let j=0;j<4;j++)path[start+j].set(b.x,b.z)
   }else if(time-last<.08)continue
   else{
    for(let j=3;j>0;j--)path[start+j].copy(path[start+j-1])
    path[start].set(b.x,b.z)
   }
   frames.set(b,time)
  }
 }
}
