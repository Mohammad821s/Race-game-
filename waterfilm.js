import * as T from 'three'
import {forecast,mobileWeather} from './weather.js'
import {beamShader,beamUniforms} from './lamps.js'

// The whole road surface in one shader: the v16.10 mirror road, the wet film and puddles on
// top of it, the wake field from wake.js and a cheap reflection for when the mirror is off.
// With no rain every wet term is zero and the result is the v16.10 road, whatever the clouds do.
let atlas
export const basin=`
 float puddle(vec2 p,float rain){
  // Mirror puddleDepth in weather.js, in world metres even across lap seams.
  float basin=.45*sin(.51*p.x+.13*p.y)+.35*cos(.41*p.y-.17*p.x)+.20*sin(.93*p.x+.66*p.y);
  return rain*smoothstep(${mobileWeather?'.74':'.58'}-.38*rain,.94,basin);
 }`
export function waterFilm(mat,asphalt){
 const u=Object.assign(mat.uniforms,{
  tTar:{value:asphalt},daylight:{value:0},reflected:{value:1},match:{value:1},
  wetRoad:{value:0},rainfall:{value:0},rippleMap:{value:null},clockWet:{value:0},detailWet:{value:0},
  wakeMap:{value:null},wakeArea:{value:new T.Vector4(0,0,1,0)},
  foamLight:{value:new T.Color()},glint:{value:new T.Color()},sunDir:{value:new T.Vector3(0,1,0)},
  // Cheap reflection: the graded sky photo plus roadside shapes, no second scene pass.
  skyMap:{value:null},skySecond:{value:null},skyBlend:{value:0},hasSky:{value:0},skyRot:{value:0},skyHaze:{value:0},
  skyGain:{value:1},skyTop:{value:60},skyZenith:{value:new T.Vector3(1,1,1)},skyHorizon:{value:new T.Vector3(1,1,1)},
  skyGlow:{value:new T.Vector3()},skyGlowPow:{value:40},night:{value:0},lampTone:{value:new T.Color()},
  skyPack:{value:0},palmMap:{value:null},palms:{value:0},hedge:{value:new T.Vector4()},blocks:{value:Array.from({length:4},()=>new T.Vector4())},
  ...beamUniforms()
 })
 mat.vertexShader=`
  uniform mat4 textureMatrix;
  attribute vec2 heading;
  varying vec4 vUv; varying vec2 roadUV,worldRoad,ahead; varying float roadTop;
  void main(){
   vUv=textureMatrix*vec4(position,1.);
   // Height of the road: 0 on every circuit, the hill in the city.
   roadUV=uv;worldRoad=vec2(position.x,-position.y);ahead=heading;roadTop=position.z;
   gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
  }`
 mat.fragmentShader=`
 uniform sampler2D tDiffuse,tTar,rippleMap,wakeMap,skyMap,skySecond,palmMap;
 uniform float daylight,reflected,match,wetRoad,rainfall,clockWet,detailWet;
 uniform vec4 wakeArea,blocks[4],hedge;
 uniform vec3 foamLight,glint,sunDir,skyZenith,skyHorizon,skyGlow,lampTone;
 uniform float skyBlend,hasSky,skyRot,skyHaze,skyGain,skyTop,skyGlowPow,night,palms;
 varying vec4 vUv; varying vec2 roadUV,worldRoad,ahead; varying float roadTop;
 ${basin}
 ${beamShader}
 float rippleHeight(vec2 p){
  float f=mod(floor(clockWet*24.),30.);
  vec2 tile=vec2(mod(f,5.),floor(f/5.));
  return texture2D(rippleMap,(tile+clamp(fract(p),.002,.998))/vec2(5.,6.)).r;
 }
 float hash1(float x){return fract(sin(x*91.17)*4375.85);}
 float soft(float x){float i=floor(x),f=fract(x);return mix(hash1(i),hash1(i+1.),f*f*(3.-2.*f));}
 vec3 skyTone(vec3 d){
  vec2 q=vec2(atan(d.z,d.x)/6.2831853+.5+skyRot,max(asin(clamp(d.y,-1.,1.))/3.14159265+.5,.502));
  vec3 photo=vec3(.6,.7,.85);
  if(hasSky>.5){photo=texture2D(skyMap,q).rgb;if(skyBlend>0.)photo=mix(photo,texture2D(skySecond,q).rgb,skyBlend);}
  vec3 c=min(photo,vec3(min(skyTop,6.)))*mix(skyHorizon,skyZenith,pow(clamp(d.y,0.,1.),.42))*skyGain;
  return c+skyGlow*pow(max(dot(d,sunDir),0.),skyGlowPow)*.6;
 }
 // What a mirror would see here: sky, the nearest towers, the palm rows and the lamp lines.
 vec3 cheapMirror(vec2 p,vec3 ray){
  vec3 c=skyTone(ray);
  for(int i=0;i<4;i++){
   vec4 b=blocks[i];
   if(b.w<1.)continue;
   vec2 flat_=normalize(ray.xz),o=b.xy-p;
   float along=dot(o,flat_),across=dot(o,vec2(-flat_.y,flat_.x));
   if(along<0.)continue;
   float y=ray.y/max(.02,length(ray.xz))*along;
   float cover=smoothstep(b.z,b.z*.8,abs(across))*smoothstep(b.w,b.w*.9,y)*exp(-along*.0032);
   // Lit storeys smear into broken vertical columns on tar, as they do in the real mirror.
   float column=soft(across*.55+b.x),rows=soft(y*.16+b.x*.3);
   vec3 neon=mix(vec3(.1,.75,.9),vec3(.75,.16,.8),smoothstep(.35,.65,soft(across*.2+b.y*.31)));
   vec3 lit=vec3(.02,.017,.05)+neon*smoothstep(.35,.95,column)*(.12+.75*rows)*.7;
   c=mix(c,mix(c*.8+vec3(.02,.03,.04),lit,night),cover);
  }
  vec2 sideways=vec2(ahead.y,ahead.x);
  float x=roadUV.x*4.,d=roadUV.y*4.,rx=dot(ray.xz,sideways),rd=dot(ray.xz,vec2(ahead.x,-ahead.y));
  float reach=(17.-x*sign(rx))/max(.004,abs(rx)),y=ray.y*reach;
  if(hedge.w>0.&&reach<320.){
   // Blossom, forest or rock lining the road: a soft, uneven band in the colour of the season.
   float along=d+rd*reach,top=hedge.w*(.62+.5*soft(along*.11+sign(rx)*9.)+.16*soft(along*.43));
   c=mix(c,hedge.rgb*foamLight*(.55+.4*soft(along*.31)),smoothstep(top,top*.62,y)*.8*(1.-reach/320.));
  }
  if(palms>.5&&reach<260.){
   float along=d+rd*reach-8.,cell=floor(along/24.+.5),tall=10.+6.*hash1(cell*sign(rx)+.3);
   // Cards turn to the eye, so distant crowns keep their width and close up into a row.
   float step_=(along-cell*24.)*abs(rx)/max(.02,length(ray.xz));
   vec2 q=vec2(step_/(tall*.75)+.5,y/tall);
   if(q.x>0.&&q.x<1.&&q.y>0.&&q.y<1.){
    vec4 tree=textureLod(palmMap,q,1.6+reach*.02);
    c=mix(c,tree.rgb*mix(vec3(.5),vec3(.07,.1,.1),night),tree.a*(1.-reach/260.)*smoothstep(12.,10.5,abs(along-cell*24.)));
   }
  }
  // Lamp heads stand every 24 m, 8.55 m up. Rough tar stretches them into streaks.
  float t=8.55/max(.02,ray.y),lampX=abs(x+rx*t)-12.65,lampD=d+rd*t;
  lampD-=24.*floor(lampD/24.+.5);
  float wide=1.1+.012*t,deep=2.2+.05*t;
  c+=lampTone*exp(-lampX*lampX/(wide*wide)-lampD*lampD/(deep*deep))*(1.-smoothstep(120.,330.,t));
  return c;
 }
 void main(){
  vec3 tar=texture2D(tTar,roadUV).rgb;
  vec2 screenUV=vUv.xy/vUv.w,p=worldRoad;
  float n=texture2D(tTar,roadUV*vec2(.32,1.3)).r-.32;
  float pool=0.,foam=0.,speck=0.,facing=0.,crest=0.;
  vec2 ripple=vec2(0.),slope=vec2(0.);
  vec3 eye=vec3(p.x,roadTop,p.y)-cameraPosition;
  vec2 toward=-normalize(eye.xz+vec2(1e-4));
  if(rainfall>0.){
   pool=smoothstep(.01,.29,puddle(p,rainfall));
   if(pool>0.&&detailWet>.5){
    vec2 q=p*.46;
    float h=rippleHeight(q);
    ripple=(vec2(rippleHeight(q+vec2(.006,0.)),rippleHeight(q+vec2(0.,.006)))-h)*.6;
    ripple+=.13*(texture2D(tTar,q*.38+clockWet*.045).rg-texture2D(tTar,q*.63-clockWet*.03).gr);
   }
   vec2 w=(p-wakeArea.xy)/wakeArea.z+.5;
   if(wakeArea.w>0.&&w.x>0.&&w.x<1.&&w.y>0.&&w.y<1.){
    float e=1./wakeArea.w,rim=smoothstep(0.,.06,min(min(w.x,1.-w.x),min(w.y,1.-w.y)));
    vec4 here=texture2D(wakeMap,w);
    // Central differences in metres. The field holds centimetres of water.
    slope=vec2(texture2D(wakeMap,w+vec2(e,0.)).r-texture2D(wakeMap,w-vec2(e,0.)).r,
     texture2D(wakeMap,w+vec2(0.,e)).r-texture2D(wakeMap,w-vec2(0.,e)).r)*.04/(2.*e*wakeArea.z)*rim*pool;
    slope/=1.+length(slope)*1.5;
    foam=here.b*rim*pool;crest=here.r*rim*pool;speck=min(1.,here.a)*rim;
   }
   facing=-dot(slope,toward);
   screenUV+=ripple*.039;
   // A crest tilted at the camera mirrors higher sky, one tilted away mirrors the horizon.
   screenUV+=vec2(dot(slope,vec2(-toward.y,toward.x))*.11,-facing*.15);
  }
  screenUV+=vec2(.009,.04)*n*(1.-.92*pool);
  vec3 sharp,reflection;
  if(reflected>.5){
   sharp=texture2D(tDiffuse,screenUV).rgb;
   reflection=sharp*.4;
   for(int j=1;j<=3;j++){
    vec2 delta=vec2(.00085,.004)*float(j)*(1.-.62*wetRoad);
    reflection+=.1*(texture2D(tDiffuse,screenUV+delta).rgb+texture2D(tDiffuse,screenUV-delta).rgb);
   }
  }else{
   vec3 ray=normalize(vec3(eye.x,-eye.y,eye.z)+length(eye)*vec3(n*.022*(1.-.9*pool)-slope.x*.8-ripple.x*.3,n*.022*(1.-.9*pool),-slope.y*.8-ripple.y*.3));
   ray.y=max(ray.y,.004);
   sharp=reflection=cheapMirror(p,ray);
  }
  float wetness=clamp(.31+n*.8+min(.38,vUv.w*.004),.14,.8);
  vec3 pavement=mix(vec3(.043,.049,.087),vec3(.24,.26,.29),daylight)*tar*1.7;
  wetness*=1.-daylight*.58;
  // Rain only ever adds shine to the dry road, it never takes the mirror away.
  wetness=min(.8,wetness*(1.+.35*wetRoad));
  float mirror=mix(wetness,.66*(1.-clamp(facing*2.4,-.45,.8)),pool);
  vec3 color=pavement*(1.-.3*wetRoad-.22*pool)*(1.-.42*speck*(1.-pool))+mix(reflection,sharp,pool)*mirror;
  if(pool>0.){
   // Churned water behind the tyres: broken, dull strands lit by the scene, not a white ring.
   float strand=texture2D(tTar,p*vec2(.9,.9)).r*.6+texture2D(tTar,p*2.7).g*.55;
   float churn=smoothstep(.95-.75*min(1.,foam),1.15-.5*min(1.,foam),strand+.22)*min(1.,foam*1.4);
   color=mix(color,foamLight*(.45+strand*.5),churn*.5);
   // Crests thin out and catch the sky, troughs show the tar.
   color*=1.-.34*clamp(-crest*.8,0.,1.);
   color+=foamLight*.36*smoothstep(.06,.9,crest);
   vec3 normal=normalize(vec3(-slope.x,1.,-slope.y));
   color+=glint*pow(max(dot(reflect(normalize(eye),normal),sunDir),0.),260.)*pool;
  }
  // Headlights and tail lights on the tar. Standing water throws most of the light on, so it stays darker.
  if(beamCount>0||beamPop.z>0.)color+=carLight(p)*(tar*.85+.012)*(1.-.35*wetRoad-.4*pool);
  gl_FragColor=vec4(color*match,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
 }`
 mat.needsUpdate=true
 let palm
 return {
  uniforms:u,
  // The sky the cheap reflection samples is the one on the dome right now.
  sky(dome,{palms,lamp,night,hedge}){
   hedge?u.hedge.value.set(...new T.Color(hedge[0]).toArray(),hedge[1]):u.hedge.value.set(0,0,0,0)
   const s=dome.uniforms
   u.skyMap.value=s.map.value;u.skySecond.value=s.secondMap.value;u.hasSky.value=s.hasMap.value
   u.skyBlend.value=s.skyBlend.value;u.skyPack.value=s.pack.value;u.skyRot.value=s.rot.value;u.skyHaze.value=s.haze.value
   u.skyTop.value=s.clampTop.value;u.skyGlowPow.value=s.glowPow.value
   u.skyZenith.value.copy(s.zenith.value);u.skyHorizon.value.copy(s.horizon.value)
   u.skyGlow.value.copy(s.glow.value);u.sunDir.value.copy(s.sunDir.value)
   u.palms.value=Number(palms);u.night.value=Number(night);u.lampTone.value.copy(lamp)
   if(palms){palm??=new T.TextureLoader().load('date-palm.webp',t=>{t.colorSpace=T.SRGBColorSpace});palm.colorSpace=T.SRGBColorSpace;u.palmMap.value=palm}
  },
  update(time,tier,gain,field,light){
   u.rainfall.value=forecast.rain
   u.wetRoad.value=T.MathUtils.smoothstep(forecast.rain,0,.45)
   u.clockWet.value=time;u.skyGain.value=gain
   if(mobileWeather)tier=0
   if(forecast.rain&&tier>0&&!atlas){
    atlas=new T.TextureLoader().load('tour/ripples.png')
    atlas.flipY=false;atlas.generateMipmaps=false;atlas.minFilter=T.LinearFilter
   }
   u.rippleMap.value=atlas??null
   u.detailWet.value=Number(tier>0&&!!atlas?.image)
   u.wakeMap.value=field?.texture??null
   if(field)u.wakeArea.value.set(field.x,field.z,field.size,field.texels)
   else u.wakeArea.value.w=0
   u.foamLight.value.copy(light.ambient);u.glint.value.copy(light.sun)
  }
 }
}
