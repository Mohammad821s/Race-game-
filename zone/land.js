// The ground of the town: pavements laid stone by stone along their street, tar with patches and wear, paint, lids and grates, and the road that mirrors the town.
// Pictures: land_col / land_nor, 18 layers (tools: landpack.mjs). Which stone lies where and how it is turned: blue of foot.webp (tools: pavemap.mjs).
import * as T from 'three'
import {U,sunlit,leaning} from './walls.js'
import {G,owns} from './light.js'
import {basin} from '../waterfilm.js'
import {beamShader} from '../lamps.js'
export const LAND=18
// ---- shared: noise, the paving map, the picture of all lights that reach the street
const COMMON=`precision highp sampler2DArray;uniform sampler2DArray landCol,landNor;uniform sampler2D glowMap;uniform vec4 glowBox;uniform float zNight,zWet,tarLift;
 // Dry tar by day (LIFT in tokyo.js): the road of the race tracks knows no shade, this one keeps its shadows, but lighter, by the light the pale houses throw back.  In the sun nothing changes.
 #define BACK(k) if(tarLift>0.)outgoingLight+=reflectedLight.indirectDiffuse*tarLift*(k)*(1.-zWet)*(1.-clamp(dot(reflectedLight.directDiffuse,vec3(1.))*3.1416/max(1e-4,dot(diffuseColor.rgb*directionalLights[0].color,vec3(1.))*max(.05,dot(directionalLights[0].direction,(viewMatrix*vec4(0.,1.,0.,0.)).xyz))),0.,1.));
 float hh(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
 float even(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}   // spreads blurred taps evenly over neighbouring pixels: a glow instead of grain
 float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hh(i),hh(i+vec2(1,0)),f.x),mix(hh(i+vec2(0,1)),hh(i+vec2(1,1)),f.x),f.y);}
 vec3 glow(vec2 p){return texture2D(glowMap,(p-glowBox.xy)*glowBox.zw).rgb;}
 // Maps with one metre cells and codes in them: the code most of the four cells round a place agree on, so borders come out smooth.
 float vote(vec4 c,vec2 f){vec4 v=floor(c*255.+.5),w=vec4((1.-f.x)*(1.-f.y),f.x*(1.-f.y),(1.-f.x)*f.y,f.x*f.y);float best=v.x,most=dot(w,vec4(equal(v,vec4(v.x)))),t=dot(w,vec4(equal(v,vec4(v.y))));if(t>most){best=v.y;most=t;}t=dot(w,vec4(equal(v,vec4(v.z))));if(t>most){best=v.z;most=t;}t=dot(w,vec4(equal(v,vec4(v.w))));if(t>most)best=v.w;return best;}
 // how old the tar of a street is and which way the street runs
 float tarAt(vec2 p){vec2 q=p-footBox.xy-.5;ivec2 i=ivec2(floor(q));return vote(vec4(texelFetch(footMap,i,0).b,texelFetch(footMap,i+ivec2(1,0),0).b,texelFetch(footMap,i+ivec2(0,1),0).b,texelFetch(footMap,i+ivec2(1,1),0).b),fract(q));}
 // the stone underfoot: a square or a car park has one paving inside a true edge (gEdge: distance to it in metres, gPlace 1 inside), a block of houses one for its pavements
 uniform sampler2D stoneMap;float gEdge,gPlace;
 float stoneAt(vec2 p){vec2 q=p-footBox.xy-.5;ivec2 i=ivec2(floor(q));float k;gEdge=texture2D(stoneMap,(p-footBox.xy)*footBox.zw).r*12.75-6.4;gPlace=step(0.,gEdge);
  if(gEdge>0.)k=floor(texelFetch(stoneMap,ivec2(floor(q+.5)),0).g*255.+.5);else k=vote(vec4(texelFetch(stoneMap,i,0).b,texelFetch(stoneMap,i+ivec2(1,0),0).b,texelFetch(stoneMap,i+ivec2(0,1),0).b,texelFetch(stoneMap,i+ivec2(1,1),0).b),fract(q));return k;}
 float openGround(vec2 p){return texture2D(footMap,(p-footBox.xy)*footBox.zw).r;}
 // on a deck the street map below says nothing: there the light in space counts
 float openHere(){return mix(openGround(vPlace.xz),zoneOpen(vec3(0.,1.,0.)),smoothstep(.7,2.2,vPlace.y-zoneFoot(vPlace.xz)));}
 // What wet or polished ground shows of the town where the sky is hidden: sunlit or lamp-lit walls, softly.
 vec3 streaks(vec2 p,vec2 away){return glow(p+away*3.)*.34+glow(p+away*7.)*.3+glow(p+away*13.)*.22+glow(p+away*22.)*.14;}
 // Without a mirror (small screens) wet ground still shows the signs: their light drawn towards the eye and broken into upright strands, as on real wet tar.
 vec3 strands(vec2 p,vec3 ray,float far_){vec2 away=normalize(ray.xz+vec2(1e-4));float turn=atan(ray.x,ray.z);vec3 c=glow(p+away*4.)*.3+glow(p+away*9.)*.4+glow(p+away*18.)*.45;float s=vn(vec2(turn*95.,far_*.09))*.6+vn(vec2(turn*41.+7.,far_*.05))*.55;float l=dot(c,vec3(.3,.5,.2));c=max(mix(vec3(l),c,2.1),0.)*(l*1.1+.2);c*=smoothstep(.22,.95,s)*1.75;return c/(1.+.8*max(c.r,max(c.g,c.b)));}
`
const LIT={out:'.5',open:'openHere()',occ:'gOcc'}
// ---- pavements, kerbs, grass, gravel; with paint: the marks and lids that lie on them
export function landMaterial(col,nor,{paint=false,fine=true,race=null}={}){
 const lean=leaning()?'L':''
 const m=new T.MeshStandardMaterial({roughness:1,metalness:0,...paint?{transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4}:{}});m.customProgramCacheKey=()=>'town-land'+lean+(paint?1:0)+(fine?1:0)+(race?1:0);owns(m,{col,nor})
 m.onBeforeCompile=sh=>{
  Object.assign(sh.uniforms,{stoneMap:G.stoneMap,landCol:{value:col},landNor:{value:nor},zNight:U.zNight,zWet:U.zWet,tarLift:U.lift,glowMap:U.glowMap,glowBox:U.glowBox})
  if(race)for(const k of['textureMatrix','tDiffuse','reflected'])sh.uniforms[k]=race.uniforms[k]   // the mirror of the road beside it
  sh.vertexShader=(race?'#define MIRROR\nuniform mat4 textureMatrix;varying vec4 vMir;\n':'')+'attribute vec4 tone;varying vec3 vInk;flat varying int vLay;varying vec2 vAt;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vInk=tone.rgb*1.275;vLay=int(tone.a*255.+.5);vAt=uv;'+(race?'vMir=textureMatrix*vec4(position.x,-position.z,position.y-.13,1.);':''))
  sh.fragmentShader=(fine?'#define FINE\n':'')+(race?'#define MIRROR\nvarying vec4 vMir;uniform sampler2D tDiffuse;uniform float reflected;\n':'')+COMMON+`varying vec3 vInk;flat varying int vLay;varying vec2 vAt;vec3 gNor;float gOcc,gPool,gRough,gTall;vec2 gU;
   const vec2 STONE[8]=vec2[8](vec2(4.,2.4),vec2(5.,2.2),vec2(6.,2.4),vec2(7.,2.),vec2(8.,3.4),vec2(9.,1.7),vec2(13.,1.5),vec2(3.,3.2));\n`+sh.fragmentShader
   .replace('#include <map_fragment>',paint?`
    vec2 p=vPlace.xz;gU=vec2(1.,0.);gOcc=1.;gPool=0.;bool rows=vLay==14||vLay==17;vec2 at=vLay==14?p/3.7:vLay==17?vAt/1.2:vAt;
    vec4 land=texture(landCol,vec3(at,float(vLay))),deep=texture(landNor,vec3(at,float(vLay)));gNor=vec3((deep.xy*2.-1.)*(vLay==14?.35:1.),0.);gRough=deep.z;
    if(vLay==14){float worn=vn(p*.23)*.6+vn(p*1.1)*.4;land.a=mix(1.,land.a,smoothstep(.28,.62,worn));land.rgb*=.86+.14*vn(p*.6);}
    if(vLay==16){float worn=vn(p*.6)*.55+vn(p*3.1)*.45;land.a*=(.35+.65*smoothstep(.2,.46,worn))*.62;}
    if(vLay==15&&vAt.y>.75)land.a*=mix(.72,.4,max(zNight,zWet));   // seams and patches of tar
    diffuseColor=vec4(land.rgb*min(vec3(1.),vInk)*(1.-.3*zWet),land.a);if(diffuseColor.a<.01)discard;`:`
    vec2 p=vPlace.xz,q=p,gx=dFdx(p),gy=dFdy(p);gOcc=1.;gPool=0.;gU=vec2(1.,0.);float layer=float(vLay),size=vLay==3?3.2:vLay==10?2.7:vLay==11?1.5:1.4;vec3 ink=min(vec3(1.),vInk);
    
    #ifdef LEAN
     float broad=vn(p*.12);
    #else
     float broad=vn(p*.07)*.6+vn(p*.31+9.)*.4;
    #endif
    bool slab=false,lot=false;float stoneMark=0.;
    if(vLay==4){float k=stoneAt(p);stoneMark=k;int v=int(k/32.);float a=mod(k,32.)*.09817477;gU=vec2(cos(a),sin(a));mat2 M=mat2(gU.x,-gU.y,gU.y,gU.x);q=M*p;gx=M*gx;gy=M*gy;layer=STONE[v].x;size=STONE[v].y;slab=v==6;lot=gPlace>.5&&v==7;if(lot){layer=1.;size=5.2;}}
    else if(vLay==10&&abs(vFace.y)<.5){q=vAt;gx=dFdx(q);gy=dFdy(q);}
    vec4 land=textureGrad(landCol,vec3(q/size,layer),gx/size,gy/size),deep=textureGrad(landNor,vec3(q/size,layer),gx/size,gy/size);gNor=vec3(deep.xy*2.-1.,0.);gRough=deep.z;gTall=deep.w;
    if(slab){ // granite slabs of 60 x 60: joints and a tone for each stone
     vec2 s=q/.6;s.x+=.5*mod(floor(s.y),2.);vec2 c=floor(s),e=abs(fract(s)-.5);float w=length(fwidth(q))/.6,j=smoothstep(.5,.488-w*.5,max(e.x,e.y)),t=hh(c);land.rgb*=(.6+.34*t)*mix(.42,1.,mix(j,1.,smoothstep(.12,.5,w)));land.rgb*=mix(vec3(1.),vec3(.8,.8,.84),step(.86,t));gRough=.55+.2*t;gTall=j;gNor.xy=gNor.xy*.3+(t-.5)*.02;}
    if(layer==8.)land.rgb=mix(vec3(dot(land.rgb,vec3(.3,.6,.1))),land.rgb,.42)*vec3(1.,.985,.95);   // sandstone, not a wooden floor
    if(vLay==4){ // a dark band along the edge of a square and across it, a pale one round a car park
     float w=clamp(length(fwidth(p)),.01,.6),line=1.-smoothstep(.13,.13+w,abs(gEdge));if(gPlace>.5&&!lot){vec2 c=.5-abs(fract(q/6.)-.5);float t=mod(floor(stoneMark/2.),3.);line=max(line,(1.-smoothstep(.13,.13+w,(t<.5?min(c.x,c.y):t<1.5?c.x:c.y)*6.))*smoothstep(.35,.6,gEdge));}
     if(lot)land.rgb*=mix(vec3(1.05,1.07,1.12),vec3(3.),line*step(.0,gEdge));else land.rgb*=mix(vec3(1.),vec3(.4,.41,.44),line);}
    if(vLay==10&&abs(vFace.y)<.5){float u=fract(vAt.x/.62),w=fwidth(vAt.x)/.62;land.rgb*=mix(1.,.5,smoothstep(.03+w,.0,min(u,1.-u))*smoothstep(.6,.1,w))*(.6+.55*smoothstep(-.04,.1,vAt.y));}
    if(vLay==12)land.rgb*=mix(vec3(.62,.6,.2),vec3(.34,.5,.2),vn(p*.8))*(.7+.6*vn(p*2.7));
    land.rgb*=.8+.4*broad;
    #ifdef FINE
     // dirt in the joints, chewing gum and spots where people stand
     float spot=vn(p*9.);if(vLay==4){land.rgb*=1.-.2*smoothstep(.62,.9,vn(p*1.7+3.))-.28*smoothstep(.86,.93,spot);land.rgb*=mix(.82,1.,smoothstep(.0,.35,gTall));}
    #endif
    if(zWet>.02)gPool=zWet*(vLay==4||vLay==3?smoothstep(.62-.3*zWet,.95,vn(p*.33+2.)*.7+vn(p*.9)*.3)*(1.-.5*gTall):0.);
    diffuseColor.rgb*=land.rgb*ink*(1.-.52*zWet-.12*gPool)*(vLay==11||vLay==12?1.:mix(.77,.96,zNight));`)
   .replace('#include <roughnessmap_fragment>','float roughnessFactor=mix(clamp(gRough,.3,1.),.24,zWet*(vLay==11||vLay==12?.25:.8));roughnessFactor=mix(roughnessFactor,.05,gPool);')
   .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
    if(abs(vFace.y)>.5){vec2 d=gNor.xy*(1.-.6*zWet)*(1.-gPool);normal=normalize(normal+(viewMatrix*vec4(gU.x*d.x+gU.y*d.y,0.,gU.y*d.x-gU.x*d.y,0.)).xyz*.9);}`)
   .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
    if(zNight>.01){vec2 gp=vPlace.xz,way=gp-cameraPosition.xz;way/=max(length(way),.01);
     float graze=pow(1.-clamp(dot(normalize(vViewPosition),normal),0.,1.),2.5),hard=vLay==11||vLay==12?.25:1.;
     float soft=1.,reflected_=1.;
     #ifdef MIRROR
      reflected_=reflected;soft=mix(1.,reflected>.5?.14:.2+.3*gTall,zWet);   // the real mirror below shows the lights; without one the stones stay to be seen under the shine
      if(reflected<.5&&hard>.5&&zWet>.01){vec3 ray=vPlace-cameraPosition;float d=length(ray);totalEmissiveRadiance+=zNight*zWet*strands(gp,ray/d,d)*(.04+.5*graze);}
     #endif
     totalEmissiveRadiance+=zNight*(min(glow(gp),vec3(.8))*diffuseColor.rgb*(.75-(reflected_<.5?.62:.4)*zWet)+streaks(gp,way)*hard*soft*(zWet*(.1+1.35*graze)+gPool*.5+.03*graze));}`)
  if(paint)sh.fragmentShader=sh.fragmentShader.replace('#include <opaque_fragment>',`
    #if NUM_DIR_LIGHTS>0
     BACK(vLay==15?1.:.35)   // patches of tar as the tar round them
    #endif
    #include <opaque_fragment>`)
  // rain: stone shines like the road, a little less sharp
  if(race)sh.fragmentShader=sh.fragmentShader.replace('#include <opaque_fragment>',`
    if(zWet>.02&&reflected>.5&&vFace.y>.5&&vLay!=11&&vLay!=12){vec3 way=normalize(vPlace-cameraPosition);float c=clamp(-way.y,0.,1.),jit=even(gl_FragCoord.xy);vec2 at=vMir.xy/vMir.w+gNor.xy*vec2(.012,.024)*(1.-.9*gPool),wide=vec2(.0034,.02)*(1.-.85*gPool);vec3 show=vec3(0.);
     #ifdef FINE
      float all=0.;for(int j=0;j<5;j++){float t=(float(j)+jit)/2.5-1.,w=1.-.85*abs(t);show+=min(texture2D(tDiffuse,at+wide*vec2(t*(mod(float(j),2.)*2.-1.),t)).rgb,vec3(1.15))*w;all+=w;}show/=all;
     #else
      for(int j=0;j<2;j++){float t=float(j)+jit-1.;show+=min(texture2D(tDiffuse,at+wide*vec2(t*(float(j)*2.-1.),t)).rgb,vec3(1.15))*(.87-.74*abs(t));}
     #endif
     float shine=mix((.05+.66*pow(1.-c,3.2))*zWet,.1+.78*pow(1.-c,2.6),gPool);outgoingLight=mix(outgoingLight,show,clamp(shine,0.,.86)*diffuseColor.a);}
    #include <opaque_fragment>`)
  sunlit(sh,{...LIT,wet:'max(zWet*.7,gPool)',shiny:'max(zWet,gPool)>.02||material.roughness<SHARP',dull:'(vLay==11||vLay==12?.12:1.)'})
 }
 return m
}
// ---- the carriageway.  It hangs in the mirror's frame (x, -z, height) and shares every uniform of the race road (waterfilm.js): mirror, rain, puddles, wakes, headlights.
export function roadMaterial(col,nor,race,{fine=true}={}){
 const lean=leaning()?'L':''
 const m=new T.MeshStandardMaterial({roughness:1,metalness:0});m.customProgramCacheKey=()=>'town-road'+lean+(fine?1:0);owns(m,{col,nor})
 m.onBeforeCompile=sh=>{
  const own=new Set(Object.keys(sh.uniforms));for(const k in race.uniforms)if(!own.has(k))sh.uniforms[k]=race.uniforms[k]
  Object.assign(sh.uniforms,{stoneMap:G.stoneMap,landCol:{value:col},landNor:{value:nor},zNight:U.zNight,zWet:U.zWet,tarLift:U.lift,glowMap:U.glowMap,glowBox:U.glowBox,houses:U.houses,tarTone:U.tar,tarShine:U.shine})
  sh.vertexShader='uniform mat4 textureMatrix;varying vec4 vMir;\n'+sh.vertexShader.replace('#include <beginnormal_vertex>','vec3 objectNormal=vec3(0.,0.,1.);').replace('#include <begin_vertex>','#include <begin_vertex>\n vMir=textureMatrix*vec4(position,1.);')
  sh.fragmentShader=(fine?'#define FINE\n':'')+COMMON+`varying vec4 vMir;uniform sampler2D tDiffuse,tTar,rippleMap,wakeMap,skyMap,skySecond;uniform float reflected,rainfall,clockWet,detailWet,skyBlend,hasSky,skyRot,skyGain,skyTop,skyPack,houses,tarTone;uniform vec4 wakeArea,tarShine;uniform vec3 foamLight,glint,sunDir,skyZenith,skyHorizon;
   ${basin}
   ${beamShader}
   vec3 gNor,rayW;float gOcc,gPool,gRough,rough_,farAway,crest,foam,speck,facing;vec2 slope,ripple,toward;
   float rippleHeight(vec2 p){float f=mod(floor(clockWet*24.),30.);vec2 tile=vec2(mod(f,5.),floor(f/5.));return texture2D(rippleMap,(tile+clamp(fract(p),.002,.998))/vec2(5.,6.)).r;}
   vec3 skySeen(vec3 d){float u=atan(d.z,d.x)/6.2831853+.5+skyRot,v=max(asin(clamp(d.y,-1.,1.))/3.14159265+.5,.502);vec3 c=vec3(.6,.7,.85);if(hasSky>.5){if(skyPack>0.){c=texture2D(skyMap,vec2(u,v*2.-1.)).rgb;c*=c*skyPack;}else c=texture2D(skyMap,vec2(u,v)).rgb;if(skyBlend>0.)c=mix(c,texture2D(skySecond,vec2(u,v)).rgb,skyBlend);}
    return min(c,vec3(min(skyTop,4.)))*mix(skyHorizon,skyZenith,pow(clamp(d.y,0.,1.),.42))*skyGain;}\n`+sh.fragmentShader
   .replace('#include <map_fragment>',`
    vec2 p=vPlace.xz;rayW=vPlace-cameraPosition;farAway=length(rayW);rayW/=farAway;toward=-normalize(rayW.xz+vec2(1e-4));gOcc=1.;crest=foam=speck=facing=0.;slope=ripple=vec2(0.);
    float k=tarAt(p),a=mod(k,32.)*.09817477;vec2 ax=vec2(cos(a),sin(a));mat2 M=mat2(ax.x,-ax.y,ax.y,ax.x);vec2 q=M*p/9.4,gx=M*dFdx(p)/9.4,gy=M*dFdy(p)/9.4;
    
    #ifdef LEAN
     float broad=vn(p*.09);
    #else
     float broad=vn(p*.045)*.6+vn(p*.19+5.)*.4;
    #endif
    float age=clamp((k>31.5?.85:.12)+(broad-.5)*1.1,0.,1.);
    vec3 tar=mix(texture(landCol,vec3(p/7.1,0.)).rgb,textureGrad(landCol,vec3(q,1.),gx,gy).rgb,age);
    tar*=mix(1.,texture(landCol,vec3(p.yx/33.,0.)).g*13.,.4)*(.72+.5*broad);
    vec4 deep=textureGrad(landNor,vec3(q,1.),gx,gy);gNor=vec3((deep.xy*2.-1.)*age,0.);rough_=mix(.9,deep.z,.5*age);
    #ifdef FINE
     float close=smoothstep(30.,5.,farAway);vec3 grain=texture(landCol,vec3(p/1.7,2.)).rgb*4.7;tar*=mix(vec3(1.),grain,.62*close);gNor.xy+=(texture(landNor,vec3(p/1.7,2.)).xy*2.-1.)*.8*close;
    #endif
    gPool=0.;
    if(rainfall>0.){gPool=smoothstep(.01,.29,puddle(p,rainfall));
     if(gPool>0.&&detailWet>.5){vec2 r=p*.46;float h=rippleHeight(r);ripple=(vec2(rippleHeight(r+vec2(.006,0.)),rippleHeight(r+vec2(0.,.006)))-h)*.6;}
     vec2 w=(p-wakeArea.xy)/wakeArea.z+.5;
     if(wakeArea.w>0.&&w.x>0.&&w.x<1.&&w.y>0.&&w.y<1.){float e=1./wakeArea.w,rim=smoothstep(0.,.06,min(min(w.x,1.-w.x),min(w.y,1.-w.y)));vec4 here=texture2D(wakeMap,w);
      slope=vec2(texture2D(wakeMap,w+vec2(e,0.)).r-texture2D(wakeMap,w-vec2(e,0.)).r,texture2D(wakeMap,w+vec2(0.,e)).r-texture2D(wakeMap,w-vec2(0.,e)).r)*.04/(2.*e*wakeArea.z)*rim*gPool;slope/=1.+length(slope)*1.5;foam=here.b*rim*gPool;crest=here.r*rim*gPool;speck=min(1.,here.a)*rim;}
     facing=-dot(slope,toward);}
    diffuseColor.rgb=tar*tarTone*(1.-.42*zWet-.2*gPool)*(1.-.42*speck*(1.-gPool));`)
   .replace('#include <roughnessmap_fragment>','float roughnessFactor=mix(clamp(rough_,.5,1.),.3,zWet*.8);roughnessFactor=mix(roughnessFactor,.05,gPool);')
   .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
    {vec2 d=gNor.xy*(1.-.55*zWet)*(1.-gPool);normal=normalize(normal+(viewMatrix*vec4(ax.x*d.x+ax.y*d.y,0.,ax.y*d.x-ax.x*d.y,0.)).xyz*.8);}`)
   .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
    if(zNight>.01)totalEmissiveRadiance+=zNight*min(glow(vPlace.xz),vec3(.9))*diffuseColor.rgb*1.15;
    if(beamCount>0||beamPop.z>0.)totalEmissiveRadiance+=carLight(vPlace.xz)*(diffuseColor.rgb*.8+.008)*(1.-.35*zWet-.4*gPool);`)
   .replace('#include <opaque_fragment>',`
    {float c=clamp(-rayW.y,0.,1.),n=broad-.5+(rough_-.7)*.4;vec2 at=vMir.xy/vMir.w;at+=ripple*.039+vec2(dot(slope,vec2(-toward.y,toward.x))*.11,-facing*.15);at+=(gNor.xy*vec2(.012,.02)+vec2(.004,.014)*n)*(1.-.94*gPool);
     vec3 up=vec3(rayW.x,-rayW.y,rayW.z);up=normalize(up+vec3(-slope.x-ripple.x*.3,.02+.05*(1.-gPool)*(1.-zWet*.6),-slope.y-ripple.y*.3));
     // the town where no sky is: its walls in this light
     #ifndef LEAN
      zoneRead(vPlace+vec3(0.,2.5,0.)+up*vec3(9.,3.,9.));
     #endif
     float seen=smoothstep(.22,.6,zoneClear(up));vec3 sunC=vec3(0.);
     #if NUM_DIR_LIGHTS>0
      sunC=directionalLights[0].color;BACK(1.)
     #endif
     vec3 town=(skyHorizon*skyGain*.55*zoneOpen(vec3(0.,1.,0.))+zoneBack(sunC)*.42)*.42+(zNight>.01?zNight*(zExt*zExt*.55+streaks(vPlace.xz,-toward)*.5):vec3(0.));
     if(reflected<.5&&zWet>.01){if(zNight>.01)town+=zNight*zWet*strands(vPlace.xz,rayW,farAway);
      else{float turn=atan(rayW.x,rayW.z);town=mix(town,mix(vec3(dot(skyHorizon,vec3(.3,.55,.15))),skyHorizon,.3)*skyGain*(.1+.75*(vn(vec2(turn*34.,farAway*.03))*.6+vn(vec2(turn*88.+5.,farAway*.06))*.4)),zWet*.85);}}   // by day the pale walls
     vec3 show;
     if(reflected>.5){vec3 sharp=texture2D(tDiffuse,at).rgb;vec2 wide=mix(vec2(.0024+.04*tarShine.w,tarShine.w),vec2(.0022,.013),max(zWet,gPool));float jit=even(gl_FragCoord.xy);show=vec3(0.);for(int j=0;j<7;j++){float t=(float(j)+jit)/3.5-1.;show+=min(texture2D(tDiffuse,at+wide*vec2(t*(mod(float(j),2.)*2.-1.),t)).rgb,vec3(1.15))*(1.-.55*abs(t));}show*=.1965;   // a lamp may not break up into sparks
      show=mix(show,sharp,gPool);if(houses<.5)show=mix(town,show,seen);}
     else show=mix(town,skySeen(up),seen);
     show*=mix(vec3(1.),skyHorizon/dot(skyHorizon,vec3(.333)),.18*(1.-zNight));
     show.g-=.45*(1.-zNight)*step(sunDir.y,.25)*max(0.,min(show.r,show.g)-show.b);   // yellow evening sky on dark tar would look olive: a little towards copper
     // Dry tar mirrors as on the race tracks (SHINE in tokyo.js), rain only ever adds to it.
     float dry=(tarShine.x+tarShine.y*pow(1.-c,tarShine.z))*(.72+.5*n),wet=.06+.8*pow(1.-c,3.2),mirror=mix(mix(dry,max(wet*.86,dry*(1.-zNight)),zWet),(.13+.8*pow(1.-c,2.6))*(1.-clamp(facing*2.4,-.45,.8)),gPool);
     outgoingLight=mix(outgoingLight,show,clamp(mirror,0.,.92));
     if(gPool>0.){float strand=texture2D(tTar,p*vec2(.9,.9)).r*.6+texture2D(tTar,p*2.7).g*.55,churn=smoothstep(.95-.75*min(1.,foam),1.15-.5*min(1.,foam),strand+.22)*min(1.,foam*1.4);outgoingLight=mix(outgoingLight,foamLight*(.45+strand*.5),churn*.5);outgoingLight*=1.-.34*clamp(-crest*.8,0.,1.);outgoingLight+=foamLight*.36*smoothstep(.06,.9,crest);
      vec3 nn=normalize(vec3(-slope.x,1.,-slope.y));outgoingLight+=glint*pow(max(dot(reflect(rayW,nn),sunDir),0.),260.)*gPool*farSun();}}
    #include <opaque_fragment>`)
  sunlit(sh,{...LIT,spec:'radiance*=0.;',shiny:'false'})
 }
 return m
}
