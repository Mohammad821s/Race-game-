// The materials of the town: walls with real depth and rooms behind the windows, signs that are painted things by day and lamps by night,
// and the patch that puts every other thing (furniture, trees) into the same light.
import * as T from 'three'
import {L,HIGH,LAYERS,STREET} from './building.js'
import {G,LIGHT,owns,pixels} from './light.js'
// ---- the one sun shadow of everything that never moves
export const far={map:{value:null},matrix:{value:new T.Matrix4()},on:{value:0}}
export const U={zNight:{value:0},zWet:{value:0},glowMap:{value:null},glowBox:{value:new T.Vector4()},signGain:{value:1},relief:{value:55},shopDay:{value:.5},houses:{value:0},tar:{value:1.4},shine:{value:new T.Vector4(.155,.2,12,.0126)},lift:{value:0}}
// On the two tiers of small screens every thing of the town takes the short way: less is looked up where nobody can see it.
let LEAN=false
export const thrift=on=>{LEAN=on},leaning=()=>LEAN
const SUN_V='uniform mat4 farMatrix;varying vec4 vFar;varying vec3 vPlace;varying vec3 vFace;\n'
const SUN_F=`uniform highp sampler2DShadow farMap;uniform float farOn;varying vec4 vFar;varying vec3 vPlace;varying vec3 vFace;
 float zSun=1.;float farSun(){vec3 p=vFar.xyz/vFar.w;if(farOn<.5||p.x<0.||p.y<0.||p.x>1.||p.y>1.)return 1.;p.z-=.0011;float s=0.;vec2 e=vec2(.75/float(textureSize(farMap,0).x));
  #ifdef LEAN
   return (texture(farMap,p+vec3(e.x,e.y,0.))+texture(farMap,p-vec3(e.x,e.y,0.)))*.5;
  #endif
  s+=texture(farMap,p+vec3(e.x,e.y,0.))+texture(farMap,p+vec3(-e.x,e.y,0.))+texture(farMap,p+vec3(e.x,-e.y,0.))+texture(farMap,p+vec3(-e.x,-e.y,0.));return s*.25;}\n`
const SKY_F=`
 #ifdef USE_ENVMAP
  vec3 skyFrom(vec3 d){d/=abs(d.x)+abs(d.y)+abs(d.z);vec2 e=d.y>=0.?d.xz:(1.-abs(d.zx))*vec2(d.x>=0.?1.:-1.,d.z>=0.?1.:-1.);return texture2D(skyAll,e*.5+.5).rgb*envMapIntensity;}
 #endif
`
const BEGIN=sun=>T.ShaderChunk.lights_fragment_begin.replace('getDirectionalLightInfo( directionalLight, directLight );',`getDirectionalLightInfo( directionalLight, directLight );\n\t\tzSun=${sun};directLight.color*=zSun;`)
 // the blue light that hangs over the car: a wall or a bridge right beside it must not burn white, so from 6 m on it grows no more
 .replace('getPointLightInfo( pointLight, geometryPosition, directLight );','getPointLightInfo( pointLight, geometryPosition, directLight );{vec3 l_=pointLight.position-geometryPosition;directLight.color*=min(1.,dot(l_,l_)*.028);}')
// Sky light comes from where the sky is open, the sun's return from the town around.  out: how far in front of the face the light is read; occ: extra shade;
// dull: share of the shine left; open: another measure of the open sky; wet: how much the thing mirrors; spec: a mirror of its own
// shiny: where the thing mirrors sharply enough to need the sky as it is; elsewhere its blurred picture does (skyPicture)
const MAPS=({out='.6',occ='1.',spec,open='zoneOpen(zn)',wet,leaf,dull,shiny='material.roughness<SHARP'})=>`
 #if defined(USE_ENVMAP)&&defined(RE_IndirectDiffuse)
 {vec3 zn=inverseTransformDirection(geometryNormal,viewMatrix);bool glossy=${shiny};
  ${shiny==='false'&&spec?'':'radiance=glossy?getIBLRadiance(geometryViewDir,geometryNormal,material.roughness):skyFrom(inverseTransformDirection(normalize(mix(reflect(-geometryViewDir,geometryNormal),geometryNormal,.6)),viewMatrix));'}
  #ifdef USE_CLEARCOAT
   clearcoatRadiance+=getIBLRadiance(geometryViewDir,geometryClearcoatNormal,material.clearcoatRoughness);
  #endif
  zoneRead(vPlace+vFace*${out});float zo=${open},lampHere=zoneLamp(zo);
  zo/=1.-.58*(1.-zo);                                             // light that has met more than one wall
  vec3 up=normalize(zSide+zn*.35+vec3(0.,.5,0.));iblIrradiance=skyFrom(up)*PI;iblIrradiance=mix(iblIrradiance,vec3(dot(iblIrradiance,vec3(.3,.5,.2)))*(extGain.y>0.?vec3(1.02,.98,1.04):vec3(1.)),extGain.y>0.?.6:.52)*zo*${occ};
  vec3 sunC=vec3(0.);
  #if NUM_DIR_LIGHTS>0
   sunC=directionalLights[0].color;
  #endif
  irradiance*=zo;irradiance+=(zoneBack(sunC)*vec3(3.1,2.94,2.7)+lampHere*zLamps)*${occ};${leaf?`
  {float g=extGain.y>0.?1.1:1.62;irradiance*=g;iblIrradiance*=g;if(extGain.y<=0.)irradiance+=sunC*zSun*.17;}   // light goes round in a crown, and through it`:''}
  ${spec||`{vec3 rw=inverseTransformDirection(reflect(-geometryViewDir,normal),viewMatrix);radiance=${wet?`mix(radiance*clamp(zo*1.6,0.,1.),zoneMirror(vPlace,rw,radiance,iblIrradiance+irradiance),clamp(${wet},0.,1.))`:'glossy||!LEAN_?zoneMirror(vPlace,rw,radiance,iblIrradiance+irradiance):mix((iblIrradiance+irradiance)*.16,radiance,smoothstep(.2,.58,zoneClear(rw)))'};}`}${dull?`radiance*=${dull};`:''}}
 #endif`
// Far things sink into the air, and the air is brighter towards the sun.
const FOG=`#ifdef USE_FOG
 {float fogFactor=1.-exp(-fogDensity*fogDensity*vFogDepth*vFogDepth);vec3 fd=normalize(vPlace-cameraPosition);
  gl_FragColor.rgb=mix(gl_FragColor.rgb,mix(fogColor,cityHaze.rgb,cityHaze.a*pow(max(dot(fd,hazeDir),0.),5.)),fogFactor);}
#endif`
export function sunlit(sh,o={}){
 Object.assign(sh.uniforms,{farMap:far.map,farMatrix:far.matrix,farOn:far.on},G)
 sh.vertexShader=(o.lift?'uniform vec3 hazeDir;':'')+SUN_V+sh.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>
  vec4 wp=vec4(transformed,1.);vec3 wn=objectNormal;
  #ifdef USE_INSTANCING
   wp=instanceMatrix*wp;wn=mat3(instanceMatrix)*wn;
  #endif
  #ifdef USE_BATCHING
   wp=batchingMatrix*wp;wn=mat3(batchingMatrix)*wn;
  #endif
  wp=modelMatrix*wp;vPlace=wp.xyz;vFace=normalize(mat3(modelMatrix)*wn);vFar=farMatrix*vec4(wp.xyz+${o.lift?`hazeDir*${o.lift}`:'vFace*.35'},1.);`)
 sh.fragmentShader=(LEAN?'#define LEAN\n#define LEAN_ true\n#define SHARP .45\n':'#define LEAN_ false\n#define SHARP .62\n')+SUN_F+'precision highp sampler3D;'+LIGHT+sh.fragmentShader.replace('#include <lights_physical_pars_fragment>','#include <lights_physical_pars_fragment>'+SKY_F).replace('#include <lights_fragment_begin>',BEGIN(o.sun||'farSun()')).replace('#include <lights_fragment_maps>',MAPS(o)).replace('#include <fog_fragment>',FOG).replace('#include <aomap_fragment>',o.leaf?'reflectedLight.directDiffuse*=.56;reflectedLight.directSpecular*=.3;      // a leaf in full sun stays green, not white\n#include <aomap_fragment>':'#include <aomap_fragment>')
}
// Any other thing of the town (a prop, a tree): same sun shadow, same sky and street light.
// lift: how far towards the sun its shadow is looked up, for crowns that would shade themselves.
export function townLit(m,{out='.9',lift='',leaf=false,...more}={}){if(!m?.isMeshStandardMaterial||m.userData.town)return m;const lean=LEAN?'L':'';m.userData.town=1;const was=m.onBeforeCompile;m.onBeforeCompile=(sh,r)=>{was?.call(m,sh,r);sunlit(sh,{out,lift,leaf,...more,...leaf?{open:'mix(zoneOpen(zn),clamp(zSky4.r*1.15,0.,1.),.6)'}:{}})};const key=m.customProgramCacheKey?.()||'';m.customProgramCacheKey=()=>'town'+lean+lift+key;m.needsUpdate=true;return m}
// ---- what each wall picture is: height of a storey, rooms behind it (first of the list, how many; street floors: left and right shop), share of lit windows at night
const ROOMS={office:[16,4,.34],home:[20,4,.42],mix:[24,8,.6],bar:[26,4,.85]}
const KIND={tile2:'home',tileB:'mix',tileN:'home',tileD:'mix',conc:'mix',concR:'office',spandrel:'office',grid:'office',fins:'office',curtA:'office',curtB:'office',aptG:'home',aptT:'home',aptR:'home',panel:'mix',perf:'bar',louver:'mix',stone:'office',show:'bar',old:'home',siding:'home',back:'home',brick:'mix',retro:'mix',tin:'home',blank:'home'}
const FRONT={mart:[0,0],izakaya:[3,3],boutique:[1,1],lobby:[6,6],cafe:[2,2],noodle:[4,3],drug:[5,0],shut:[1,1],game:[7,7],rest:[3,2],bank:[6,6],lux:[1,1],oldshop:[2,6],gback:[0,0],garage:[6,6],hall:[6,6]}
const meta=Array.from({length:LAYERS},()=>new T.Vector4(3.6,0,0,0));for(const n in L){const i=L[n],f=FRONT[n],k=ROOMS[KIND[n]]||[16,4,0];meta[i].set(HIGH[i],f?f[0]:k[0],f?f[1]:k[1],f?1:k[2])}
// How deep every point of a wall picture lies, exactly: 255 the furthest out, 0 = 1.6 m behind it. The packed normals carry the same number, but
// packing mixes it with the pattern of the wall, and seen from the side every frame came out wavy. 16 pictures to a file, four by four.
export async function wallDepth(){
 const W=1024,H=256,out=new Uint8Array(W*H*LAYERS)
 await Promise.all(Array.from({length:Math.ceil(LAYERS/16)},async(_,p)=>{const {data,width}=await pixels(`walls_deep.${p}.webp`),part=new Uint32Array(data.buffer)
  for(let k=p*16;k<Math.min(LAYERS,p*16+16);k++){const q=k-p*16,at=(q>>2)*H*width+(q%4)*W;for(let y=0,o=k*W*H;y<H;y++)for(let s=at+y*width,e=s+W;s<e;)out[o++]=part[s++]&255}}))
 const t=new T.DataArrayTexture(out,W,H,LAYERS);Object.assign(t,{format:T.RedFormat,type:T.UnsignedByteType,minFilter:T.LinearMipmapLinearFilter,magFilter:T.LinearFilter,wrapS:T.RepeatWrapping,wrapT:T.RepeatWrapping,generateMipmaps:true,unpackAlignment:1});t.needsUpdate=true;return t
}
// Walls.  uv: x in pictures of 10.8 m, y in storeys.  tone: the paint of the house and the picture.  normal.w: the number of the house.
// relief: the depths (wallDepth), or nothing for walls that are only painted
export function facadeMaterial(col,nor,rooms,{relief=null}={}){
 const m=new T.MeshStandardMaterial({roughness:1,metalness:0});const lean=LEAN?'L':'';m.customProgramCacheKey=()=>'town-wall'+lean+(relief?1:0)+(rooms?1:0);owns(m,{col,nor,rooms,relief,sky:G.skyVol,back:G.extVol,foot:G.footMap,stone:G.stoneMap,glow:U.glowMap})
 m.onBeforeCompile=sh=>{
  sunlit(sh,{sun:'farSun()*zShade',out:'2.2',occ:'zOcc',shiny:'zGlass>.02||material.roughness<SHARP',spec:`
   {vec3 rw=inverseTransformDirection(reflect(-geometryViewDir,normal),viewMatrix);float clear_=smoothstep(.3,.62,zoneClear(rw));
    vec3 town=vec3(0.);
    #ifdef LEAN
    town=vec3(.4,.38,.35)*(iblIrradiance*.4+irradiance*.45+sunC*.06*step(.2,zo))+zNight*vec3(.02,.025,.04);
    #else
    if(zGlass>.02){float s=15./max(abs(dot(rw,vFace)),.22);vec3 q=vPlace+rw*s;vec2 tuv=vec2(dot(q,zU)/10.8+zSeed*9.,q.y/3.5);float pick_=floor(fract(sin(floor(tuv.x*.7)*12.9+zSeed*78.)*4375.5)*20.);
     town=mix(vec3(.3),textureLod(wallCol,vec3(tuv.x,-tuv.y,16.+pick_),3.2).rgb,.6)*(iblIrradiance*.4+irradiance*.45+sunC*.06*step(.2,zo))+zNight*vec3(.02,.025,.04);}
    #endif
    radiance=mix(radiance*mix(1.,clamp(zo*1.6,0.,1.),.9),mix(town,radiance,clear_),zGlass);}`})
  Object.assign(sh.uniforms,{wallCol:{value:col},wallNor:{value:nor},wallDeep:{value:relief},rooms:{value:rooms},meta:{value:meta},zNight:U.zNight,zWet:U.zWet,reliefFar:U.relief,shopDay:U.shopDay})
  sh.vertexShader='attribute vec4 tone;attribute float seed;varying vec3 vTint;flat varying vec2 vKind;varying vec2 vWall;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vTint=tone.rgb*1.275;vKind=vec2(tone.a*255.,seed*.5+.5);vWall=uv;')
  sh.fragmentShader=(relief?'#define RELIEF\n':'')+(rooms?'#define ROOMS\n':'')+`precision highp sampler2DArray;uniform sampler2DArray wallCol,wallNor,rooms;\n#ifdef RELIEF\nuniform sampler2DArray wallDeep;\n#endif\nuniform vec4 meta[${LAYERS}];uniform float zNight,zWet,reliefFar,shopDay;varying vec3 vTint;flat varying vec2 vKind;varying vec2 vWall;
   float zGlass,zShade,zOcc,zSeed;vec3 zNor,zEmit,zU;
   float hh(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
   float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hh(i),hh(i+vec2(1,0)),f.x),mix(hh(i+vec2(0,1)),hh(i+vec2(1,1)),f.x),f.y);}\n`+sh.fragmentShader
   .replace('#include <map_fragment>',`
    int layer=int(vKind.x+.5);vec4 mt=meta[layer];zSeed=vKind.y;vec3 N=normalize(vFace);bool flat_=abs(N.y)>.5;zU=flat_?vec3(1.,0.,0.):normalize(vec3(N.z,0.,-N.x));vec3 zV=flat_?vec3(0.,0.,-1.):vec3(0.,1.,0.);
    bool street=layer<${STREET},special=layer>=${L.mech};float high=mt.x;vec2 size=vec2(10.8,high);
    vec2 uv=vWall,gx=dFdx(uv),gy=dFdy(uv);float storey=floor(uv.y);
    if(!street&&!special&&(layer<${L.spandrel}||layer>${L.curtB}))uv.x+=.5*step(.5,hh(vec2(storey,zSeed*250.)));
    vec3 V=cameraPosition-vPlace;float away=length(V);V/=away;vec3 vt=vec3(dot(V,zU),dot(V,zV),dot(V,N));
    vec2 gX=vec2(gx.x,-gx.y),gY=vec2(gy.x,-gy.y);float lod=.5*log2(max(dot(gx*vec2(1024.,256.),gx*vec2(1024.,256.)),dot(gy*vec2(1024.,256.),gy*vec2(1024.,256.)))+1e-9);
    zShade=1.;zOcc=1.;float side=0.,sunk=0.,dlod=max(lod,0.);vec2 sideN=vec2(0.),inner=vec2(0.);
    #define DEEP(p) (1.-textureLod(wallDeep,AT(p),dlod).r)
    #define AT(p) vec3((p).x,street?-clamp((p).y,storey+.002,storey+.998):-(p).y,float(layer))
    #ifdef RELIEF
    if(away<reliefFar&&!flat_&&vt.z>.06){
     vec2 k=-vt.xy/max(vt.z,.38)/size*1.6;float fade=smoothstep(reliefFar,reliefFar*.7,away)*smoothstep(.1,.52,vt.z);if(layer==${L.aptR})fade*=smoothstep(.2,.75,vt.z);k*=fade;   // thin rails smear when seen from the side

     float n=floor(mix(mix(30.,12.,vt.z),10.,smoothstep(12.,45.,away))),st=1./n,d=0.,z=DEEP(uv),pz=z;
     for(int i=0;i<30;i++){if(d>=z||float(i)>=n)break;d+=st;pz=z;z=DEEP(uv+k*d);}
     // near by, the very edge is searched for: without it every step of the search shows as a comb
     if(d>0.){if(away<32.){float lo=d-st,hi=d;for(int i=0;i<5;i++){float m=(lo+hi)*.5,q=DEEP(uv+k*m);if(m>=q){hi=m;z=q;}else{lo=m;pz=q;}}
      for(int i=0;i<2;i++){d=mix(lo,hi,clamp((pz-lo)/max(pz-lo+hi-z,1e-5),0.,1.));float q=DEEP(uv+k*d);if(d>=q){hi=d;z=q;}else{lo=d;pz=q;}}   // and the last bit in a straight line, or a wall close by shows teeth
      // how steeply the wall stands in the way of the ray
      vec2 e=vec2(1.5/1024.,1.5/256.),p=uv+k*d;side=smoothstep(2.5,7.,-dot(vec2(DEEP(p+vec2(e.x,0.))-DEEP(p-vec2(e.x,0.)),DEEP(p+vec2(0.,e.y))-DEEP(p-vec2(0.,e.y)))/(2.*e),k))*smoothstep(32.,24.,away);}else{float a=d-z,b=pz-(d-st);d-=st*clamp(a/max(a+b,1e-4),0.,1.);}}
     uv+=k*d;if(street)sunk=smoothstep(.006,.001,uv.y-storey);      // the ray went under the wall: that is pavement in its shade, not more wall
     // The ray met the side of something that stands out (a column, a frame, a shelf). The picture has no pixels for it, so its edge would be
     // drawn out into scratches: such a side gets the quiet colour of the thing itself and faces the way the depth falls.
     if(side>.01){vec2 e=vec2(3./1024.,3./256.);sideN=vec2(DEEP(uv+vec2(e.x,0.))-DEEP(uv-vec2(e.x,0.)),DEEP(uv+vec2(0.,e.y))-DEEP(uv-vec2(0.,e.y)))*.8/(e*size);sideN=sideN/sqrt(1.+dot(sideN,sideN));inner=-sideN*.07/size;}}
    #endif
    vec4 wall=textureGrad(wallCol,AT(uv),gX,gY),deep=textureGrad(wallNor,AT(uv),gX,gY);
    #ifdef RELIEF
    deep.a=textureGrad(wallDeep,AT(uv),gX,gY).r;
    if(side>.01){float soft=max(lod+1.,mix(2.2,4.,smoothstep(.5,.9,abs(sideN.y))));wall=mix(wall,textureLod(wallCol,AT(uv+inner),soft),side);vec4 q=textureLod(wallNor,AT(uv+inner),max(lod,1.));deep.rgb=mix(deep.rgb,vec3(sideN*.5+.5,clamp(q.b,.45,.9)),side);}
    if(sunk>0.){wall=mix(wall,vec4(.15,.147,.142,0.),sunk);deep=mix(deep,vec4(.5,.8,.9,.93),sunk);}
    #endif
    zNor=deep.rgb;
    zGlass=flat_?0.:1.-smoothstep(.07,.17,deep.b);float open_=zGlass*smoothstep(.55,.85,wall.a),lamp_=smoothstep(.945,.985,deep.b),paint=(1.-zGlass)*wall.a*(1.-lamp_);
    // the sun falls into the depth of the wall: frames, balconies and units throw their shadow
    #if NUM_DIR_LIGHTS>0&&!defined(LEAN)
    if(!flat_&&away<160.){vec3 sd=inverseTransformDirection(directionalLights[0].direction,viewMatrix),lt=vec3(dot(sd,zU),dot(sd,zV),dot(sd,N));float dep=(1.-deep.a)*1.6;
     if(lt.z>.02&&dep>.035){vec2 s=lt.xy/max(lt.z,.12)*dep/size;for(int i=1;i<=4;i++){float f=float(i)*.25;float z=1.6*
     #ifdef RELIEF
      (1.-textureLod(wallDeep,AT(uv+s*f),lod).r);
     #else
      (1.-textureLod(wallNor,AT(uv+s*f),lod).a);
     #endif
     zShade=min(zShade,smoothstep(-.11,-.035,z-dep*(1.-f)));}}}
    #endif
    vec3 base=wall.rgb;
    #ifdef LEAN
     float grey=vn(vec2(dot(vPlace,zU)*.3,vPlace.y*.12)+zSeed*40.);
    #else
     float grey=vn(vPlace.xz*.11+vPlace.y*.07)*.6+vn(vec2(dot(vPlace,zU)*.55,vPlace.y*.16)+zSeed*40.)*.4;
    #endif
    base*=mix(vec3(1.),vTint,flat_?1.:paint);base*=flat_?.58+.7*grey:mix(1.,.84+.26*grey,1.-zGlass);if(street)base*=mix(1.,smoothstep(-.02,.22,fract(uv.y)+.12),.35*(1.-zGlass));
    base*=1.-.22*zWet*(1.-zGlass);
    vec2 pane=vec2(floor(uv.x*8.),floor(uv.y));float dice=hh(pane+zSeed*511.);
    zNor.xy=mix(zNor.xy,vec2(.5)+(vec2(dice,hh(pane+7.3))-.5)*.035,zGlass);
    // which windows are lit: by room, some whole storeys
    float bay=floor(uv.x*(street?2.:4.)),own=hh(vec2(bay,storey)+zSeed*733.),whole_=hh(vec2(storey*3.1,zSeed*97.));bool lit=street||own<mt.w*mix(.75,1.5,whole_);
    vec3 warm=mt.y>19.5&&mt.y<20.5?vec3(1.,.66,.36):mix(vec3(1.,.8,.55),vec3(.86,.94,1.),step(.4,hh(vec2(bay,storey)+zSeed*91.)));
    zEmit=vec3(0.);
    #ifdef ROOMS
    if(open_>.01&&away<260.){
     vec3 rs=street?vec3(5.4,3.,6.):vec3(2.7,2.7,4.);float eye=street?4.5:2.7;vec3 rd=vec3(-vt.xy,-max(vt.z,.03));float cx=uv.x*(street?2.:4.);
     vec3 p=vec3((fract(cx)-.5)*rs.x,street?min(fract(uv.y)*high,2.99):fract(uv.y)*2.7,0.);
     float tx=((rd.x>0.?.5:-.5)*rs.x-p.x)/(abs(rd.x)<1e-4?1e-4:rd.x),ty=((rd.y>0.?rs.y:0.)-p.y)/(abs(rd.y)<1e-4?1e-4:rd.y),tz=-rs.z/rd.z;p+=rd*min(min(tx,ty),tz);
     vec2 q=clamp(.5+vec2(p.x,p.y-rs.y*.5)/rs.xy*(eye/(eye-p.z)),.004,.996);if(!street&&hh(vec2(bay,storey)+zSeed*17.)>.5)q.x=1.-q.x;
     float room=street?(mod(bay,2.)<.5?mt.y:mt.z)*2.:mt.y+floor(hh(vec2(bay,storey)*1.7+zSeed*331.)*mt.z);
     vec3 at_=street?vec3(q.x,1.-q.y,room*.5):vec3((q.x+mod(room,2.))*.5,1.-q.y,floor(room*.5));
     float rl=log2(max(1.,length(vec2(gx.x,gy.x))*(street?2048.:2048.)));vec3 pic=textureLod(rooms,at_,rl).rgb;
     float gain=mix(street?shopDay:lit?.26:.07,street?1.25:lit?1.05:.012,zNight);zEmit+=pic*gain*open_;base*=1.-open_;}
    else if(open_>.01){zEmit+=base*open_*mix(.05,lit?.9:.02,zNight)*2.*warm;base*=1.-open_*.8;}
    #else
     zEmit+=base*open_*mix(street?.45:.18,street?1.4:lit?1.2:.03,zNight);base*=1.-open_;
    #endif
    zEmit+=base*zGlass*(1.-open_)*(lit?1.:.0)*warm*zNight*.62;
    zEmit+=wall.rgb*lamp_*mix(.42,2.1/(1.+dot(wall.rgb,vec3(.3,.6,.1))),zNight);base*=1.-lamp_*.6;   // white lettering held back, or its bloom drowns the whole board
    diffuseColor.rgb=base;zOcc=mix(1.,.55+.45*deep.a,.5)*(1.-.4*side);`)      // the side of a frame stands in its recess and sees less sky
   .replace('#include <roughnessmap_fragment>',`float roughnessFactor=mix(clamp(zNor.b*(1.-.35*zWet),.2,1.),.045,zGlass);`)
   .replace('#include <aomap_fragment>','#include <aomap_fragment>\n reflectedLight.directSpecular=min(reflectedLight.directSpecular,vec3(mix(9.,1.7,zNight)));')      // the lamp over the car in a window pane was 450 times white in one point: a spark at every pane
   .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n totalEmissiveRadiance+=zEmit;')
   .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
    {vec3 t=(viewMatrix*vec4(zU,0.)).xyz,b=(viewMatrix*vec4(zV,0.)).xyz;vec2 d=zNor.xy*2.-1.;normal=normalize(t*d.x+b*d.y+normal*sqrt(max(.05,1.-dot(d,d))));}`)
   .replace('#include <lights_physical_fragment>',`#include <lights_physical_fragment>
    material.specularColor=mix(material.specularColor,vec3(layer>=${L.fins}&&layer<=${L.curtB}||layer==${L.spandrel}?.2:.075),zGlass);`)
 }
 return m
}
// Signs.  tone.a: 0 a picture of the atlas (alpha = where it glows), 1-12 a screen, 20 a line of light (21: it burns by day too), 30 plain paint, 31 to 33 on closed shutters.
export function signMaterial(atlas,ads,clock){
 const m=new T.MeshStandardMaterial({map:atlas,roughness:.5,metalness:0});const lean=LEAN?'L':'';m.customProgramCacheKey=()=>'town-sign'+lean
 m.onBeforeCompile=sh=>{
  sunlit(sh,{out:'.8'});Object.assign(sh.uniforms,{signGain:U.signGain,zNight:U.zNight,screenTime:clock,ads:{value:ads}})
  sh.vertexShader='attribute vec4 tone;flat varying vec4 vInk;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vInk=vec4(tone.rgb*1.275,tone.a*255.);')
  sh.fragmentShader='uniform sampler2D ads;uniform float signGain,screenTime,zNight;flat varying vec4 vInk;vec3 sGlow;float sGloss;\n'+sh.fragmentShader
   .replace('#include <map_fragment>',`sGlow=vec3(0.);sGloss=.42;
   // on a closed shutter: a picture (31), a poster (32), plain paint (33). They never glow; paint shows the slats under it
   if(vInk.a>30.5){if(vInk.a<32.5)diffuseColor.rgb*=texture2D(map,vMapUv).rgb*vInk.rgb;else diffuseColor.rgb=vInk.rgb;if(vInk.a<31.5||vInk.a>32.5){float q=vPlace.y*10.,w=fwidth(q);q=abs(fract(q)-.5);diffuseColor.rgb*=1.-.5*smoothstep(.38-w,.44+w,q)*clamp(1.2-w*1.6,0.,1.);}}
   else if(vInk.a>25.)diffuseColor.rgb=vInk.rgb;
   else if(vInk.a>15.){float on=max(zNight,step(20.5,vInk.a));diffuseColor.rgb=mix(mix(vec3(.34),vInk.rgb,.08),vInk.rgb*.5,on);sGlow=vInk.rgb*(vInk.a>20.5?2.2:3.4)*on;}
   else if(vInk.a>.5){
    // two loops of the same billboard strip, with a travelling wipe; the lamps of the screen show up close
    vec2 f=fract(vMapUv);float phase=screenTime*.2+mod(floor(vInk.a+.5)*5.,12.),t=fract(phase),wipe=smoothstep(.0,.12,t-.78*f.x-.08*f.y);
    vec2 local=clamp((f-.5)*(.99-.045*t)+.5,.008,.992);float k=mod(floor(phase),12.),j=mod(k+1.,12.);vec2 a=vec2(mod(k,3.),3.-floor(k/3.)),b=vec2(mod(j,3.),3.-floor(j/3.));
    vec3 ad=mix(textureGrad(ads,(a+local)/vec2(3.,4.),dFdx(vMapUv)/vec2(3.,4.),dFdy(vMapUv)/vec2(3.,4.)).rgb,textureGrad(ads,(b+clamp(f,.008,.992))/vec2(3.,4.),dFdx(vMapUv)/vec2(3.,4.),dFdy(vMapUv)/vec2(3.,4.)).rgb,wipe);
    sGlow=ad*mix(.95,1.62/(1.+1.05*dot(ad,vec3(.3,.6,.1))),zNight);diffuseColor.rgb=vec3(.02);sGloss=.2;
   }else{vec4 s=texture2D(map,vMapUv);diffuseColor.rgb*=s.rgb*vInk.r*mix(1.,.45,s.a*zNight);sGlow=s.rgb*s.a*mix(.1,1.42/(1.+.7*dot(s.rgb,vec3(.3,.6,.1))),zNight)*signGain;sGloss=mix(.55,.22,s.a);}`)
   .replace('#include <roughnessmap_fragment>','float roughnessFactor=sGloss;')
   .replace('#include <aomap_fragment>','#include <aomap_fragment>\n reflectedLight.directSpecular=min(reflectedLight.directSpecular,vec3(mix(4.,.04,zNight)));')      // headlights do not wash a sign out
   .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n totalEmissiveRadiance+=sGlow;')
 }
 return m
}
export {G}
