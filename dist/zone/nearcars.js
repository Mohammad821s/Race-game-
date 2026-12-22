// The cars of the traffic in full, for close by: the whole model with its interior and clear windows, one file a kind (tools: fleetfull.mjs, fleetfile.mjs).
// A kind is fetched when one of its cars comes near and dropped when others are wanted more (showroom, below).  From the distance table's light model on, and until a kind is here, fleet.js draws the light versions.
import * as T from 'three'
import {MeshoptDecoder} from '../meshopt_decoder.module.js'
import {U,sunlit,leaning} from './walls.js'
import {owns} from './light.js'
// <id>.car: 'CAR1', length of the table, table, then for body, glass and wheel: position (four 16 bit numbers), direction (two), place in the picture (two), tone with the share of sky seen (four bytes),
// what it is (four bytes: kind, +64 with a picture, +128 turns with its axle (trains); how rough; how much metal; how solid, in a train: how far from the light of its lamps), corners
let hands=false
export async function readCar(url){
 const r=await fetch(url);if(!r.ok)throw Error('car '+r.status);const b=await r.arrayBuffer(),v=new DataView(b);if(v.getUint32(0,true)!==0x31524143)throw Error('car: not a car')
 await MeshoptDecoder.ready;if(!hands&&typeof Worker!=='undefined'){hands=true;try{MeshoptDecoder.useWorkers(1)}catch{}}
 const n=v.getUint32(4,true),head=JSON.parse(new TextDecoder().decode(new Uint8Array(b,8,n))),jobs=[],out={size:head.k/32767,info:head.info,picture:head.picture,fine:head.fine,parts:{}};let at=8+n
 for(const p in head.parts){const h=head.parts[p],g=out.parts[p]=new T.BufferGeometry(),take=(i,count,size,mode)=>{const src=new Uint8Array(b,at,h.at[i]);at+=h.at[i];return MeshoptDecoder.decodeGltfBufferAsync(count,size,src,mode)}
  const L=[['position',8,Int16Array,4,false],['normal',4,Int16Array,2,true],['uv',4,Uint16Array,2,true],['tone',4,Uint8Array,4,true],['make',4,Uint8Array,4,false]].map(([name,size,A,k,norm],i)=>take(i,h.n,size,'ATTRIBUTES').then(d=>[name,new T.BufferAttribute(new A(d.buffer,d.byteOffset,d.byteLength/A.BYTES_PER_ELEMENT),k,norm)]))
  jobs.push(Promise.all([...L,take(5,h.m,4,'TRIANGLES').then(d=>['',new T.BufferAttribute(new Uint32Array(d.buffer,d.byteOffset,d.byteLength/4),1)])]).then(l=>{for(const [name,a]of l)name?g.setAttribute(name,a):g.setIndex(a);g.boundingSphere=new T.Sphere(new T.Vector3(),1e5);g.boundingBox=new T.Box3(new T.Vector3(-1e5,-1e5,-1e5),new T.Vector3(1e5,1e5,1e5))}))}
 await Promise.all(jobs);return out
}
// A window: a little of its own tint, and what it mirrors in full strength on top.  Where the picture goes straight to the screen, the screen lays one finished colour over the other and every bit of light
// would count far too much (white lamps, milky windows): there the pane is worked out over what usually lies behind it, and what it adds to that is what is drawn
export const pane=sh=>{sh.fragmentShader=sh.fragmentShader.replace('#include <opaque_fragment>',`{float a=diffuseColor.a;vec3 shine_=reflectedLight.directSpecular+reflectedLight.indirectSpecular,add=(reflectedLight.directDiffuse+reflectedLight.indirectDiffuse)*a+shine_+totalEmissiveRadiance*max(a,.35);a=clamp(a+dot(shine_,vec3(.33))*.5,a,1.);
 #ifdef TONE_MAPPING
  vec3 back_=vec3(mix(.2,.02,zNight));float under=linearToOutputTexel(vec4(toneMapping(back_),1.)).g,left_=linearToOutputTexel(vec4(toneMapping(back_*(1.-a)),1.)).g;gl_FragColor=vec4(max(linearToOutputTexel(vec4(toneMapping(back_*(1.-a)+add),1.)).rgb-left_,0.),1.-left_/under);
 #else
  gl_FragColor=vec4(add,a);
 #endif
 }`).replace('#include <tonemapping_fragment>','').replace('#include <colorspace_fragment>','').replace('#include <fog_fragment>','').replace('#include <premultiplied_alpha_fragment>','')}
// The lacquer of a car, like that of the player's: clear and smooth, it shows the sky as it is, clouds and horizon.  Colours between black and white have flakes of metal under it, which send the light of the sky on
// towards the eye.  cCoat: is there lacquer here, cFlake: how much of its colour is flakes; both are set in the map part of a car's shader
export const LACQUER='float cCoat=0.,cFlake=0.;void lacquer(vec3 paint,float there){float b=dot(paint,vec3(.3,.55,.15));cCoat=there;cFlake=there*.56*smoothstep(.028,.05,b)*(1.-smoothstep(.62,.76,b));}\n'
export const lacquered=(occ,sun)=>({occ,sun,out:'.9',dull:`min(1.,.3+${occ}*1.4)`,spec:`{vec3 rw=inverseTransformDirection(reflect(-geometryViewDir,normal),viewMatrix),own=radiance;if(cFlake>.01){vec3 wide=zoneMirror(vPlace,rw,skyFrom(normalize(mix(rw,zn,.6))),iblIrradiance+irradiance);iblIrradiance=mix(iblIrradiance,wide*PI*min(1.,.3+${occ}*1.4),cFlake);irradiance*=1.-cFlake;}
  radiance=glossy||!LEAN_?zoneMirror(vPlace,rw,radiance,iblIrradiance+irradiance):mix((iblIrradiance+irradiance)*.16,radiance,smoothstep(.2,.58,zoneClear(rw)));radiance=mix(radiance,own,cCoat*.65);
  #ifndef LEAN
   if(cCoat>.01&&zNight>.5){                                       // at night the lit signs and windows slide over it: on the house fronts some 9 m off, where the town's own light is
    vec3 q=vPlace+rw*min(16.,9./max(.3,length(rw.xz)));float h=max(q.y-zoneFoot(q.xz),0.);vec3 n=texture(extVol,vec3((q.xz-volBox.xy)*volBox.zw,log2(1.+(h+1.)*.125)/4.95)).rgb;
    vec2 c=vec2(dot(q.xz,vec2(.5,.37)),h*.55),w=fwidth(c);float row=fract(sin(floor(c.y)*91.7)*437.6);c.x+=row*7.;vec2 k=floor(c),f=abs(fract(c)-.5);vec3 id=fract(sin(vec3(dot(k,vec2(12.99,78.23)),dot(k,vec2(39.35,11.14)),dot(k,vec2(73.16,52.24))))*43758.5);
    float on=smoothstep(0.,.13,.12+.34*id.y-f.x)*smoothstep(0.,.17,.1+.34*id.z-f.y)*step(.42,id.x)*(.35+id.x);on=mix(on,.17,smoothstep(.18,.6,max(w.x,w.y)));
    radiance+=cCoat*n*n*mix(vec3(1.),.55+.6*cos(6.283*(id.y*3.+vec3(0.,.33,.67))),.5)*on*smoothstep(.2,1.2,h)*smoothstep(18.,9.,h)*8.;}
  #endif
 }`})
const FLAKES=`#include <aomap_fragment>
 reflectedLight.directSpecular=min(reflectedLight.directSpecular,vec3(mix(9.,1.,zNight)));      // the lamp over the player's car would burn a spark into every bonnet
 #if NUM_DIR_LIGHTS>0
  if(cFlake>.01){float h_=saturate(dot(normal,normalize(directionalLights[0].direction+geometryViewDir)));reflectedLight.directDiffuse=reflectedLight.directDiffuse*(1.-cFlake)+directionalLights[0].color*zSun*diffuseColor.rgb*cFlake*pow(h_,60.)*step(0.,dot(normal,directionalLights[0].direction))*1.9;}
 #endif`
export const flakes=sh=>{sh.fragmentShader=sh.fragmentShader.replace('#include <aomap_fragment>',FLAKES)}
// Its colours and its surface.  Kinds: 0 plain, 1 paint, 2 cut out, 5 glass, 6 head lamp, 7 tail lamp, 8 and 9 indicators, 10 a picture that holds the paint in its alpha, 11 a see-through picture, 12 clear glass over lamps, 13 brake lamp, 14 number plate.
// Trains (trains.js) are drawn with it too: 4 shines by itself (tubes, signs, displays: how much stands where the metal is).  axles, hub: where their axles are and how high, in units of the file
// glass: windows and lamp covers, drawn after everything solid.  coat (one for every car): paint and lamps, as in fleet.js.  plain: without the light of the town (for the tools)
// A car without pictures gets an empty one, so that all of them share two programs.
let blank=null
export function nearMaterial(pages,fine,{glass=false,beat={value:0},plain=false,plates=null,axles=null,hub=0}={}){
 const none=blank||=Object.assign(new T.DataArrayTexture(new Uint8Array([255,255,255,255]),1,1,1),{needsUpdate:true}),lean=leaning()?'L':'',m=new T.MeshStandardMaterial({roughness:.4,metalness:0,side:T.DoubleSide,...glass?{transparent:true,depthWrite:false,premultipliedAlpha:true,forceSinglePass:true}:{}})
 m.customProgramCacheKey=()=>'near-car'+lean+(glass?'g':'b')+(plain?'t':'');owns(m,{pages,fine})
 m.onBeforeCompile=sh=>{
  Object.assign(sh.uniforms,{zNight:U.zNight,zWet:U.zWet,carBeat:beat,carMap:{value:pages||none},carAxles:{value:new T.Vector4(...axles||[0,0,0,0])},carHub:{value:hub},...glass?{}:{carFine:{value:fine||none},carFineOn:{value:fine?1:0},carPlates:{value:plates||none}}})
  sh.vertexShader=`attribute vec4 tone,make,coat;uniform vec4 carAxles;uniform float carHub;varying vec3 vTone;varying float vSky,vIn;flat varying vec4 vMake,vCoat;varying vec2 vPic;
   vec3 unoct(vec2 e){vec3 v=vec3(e,1.-abs(e.x)-abs(e.y));float t=max(-v.z,0.);v.x+=v.x>=0.?-t:t;v.y+=v.y>=0.?-t:t;return normalize(v);}\n`+sh.vertexShader.replace('#include <beginnormal_vertex>',`vec3 objectNormal=unoct(normal.xy);float hub_=0.;mat2 roll_=mat2(1.);if(make.x>127.5){float a=floor(coat.a/8192.)*.0490874,c=cos(a),s=sin(a),z=position.z;vec4 d=abs(carAxles-z);hub_=d.x<d.y?carAxles.x:carAxles.y;d.x=min(d.x,d.y);if(d.z<d.x){hub_=carAxles.z;d.x=d.z;}if(d.w<d.x)hub_=carAxles.w;roll_=mat2(c,s,-s,c);objectNormal.yz=roll_*objectNormal.yz;}`).replace('#include <begin_vertex>','#include <begin_vertex>\n if(make.x>127.5)transformed.yz=roll_*(transformed.yz-vec2(carHub,hub_))+vec2(carHub,hub_);').replace('#include <color_vertex>','vIn=1.-make.w/255.;vTone=tone.rgb*tone.rgb;vSky=tone.a;vMake=make;vCoat=coat;vPic=uv;')
  sh.fragmentShader=`precision highp sampler2DArray;uniform sampler2DArray carMap;${glass?'':'uniform sampler2DArray carPlates,carFine;uniform float carFineOn;'}uniform float zNight,zWet,carBeat;varying vec3 vTone;varying float vSky,vIn;flat varying vec4 vMake,vCoat;varying vec2 vPic;vec3 cLamp;float cSky;${LACQUER}
   mat3 cFrame(vec3 p,vec3 N,vec2 uv){vec3 a=dFdx(p),b=dFdy(p);vec2 s=dFdx(uv),t=dFdy(uv);vec3 q=cross(b,N),r=cross(N,a),X=q*s.x+r*t.x,Y=q*s.y+r*t.y;float d=max(dot(X,X),dot(Y,Y)),k=d==0.?0.:inversesqrt(d);return mat3(X*k,Y*k,N);}\n`+sh.fragmentShader
   .replace('#include <map_fragment>',`int code=int(vMake.x+.5),kind=code&63,state=int(vCoat.a+.5),veil=(state/16)&7,cell=state/128;bool has=(code&64)!=0,train=(state&4096)!=0;vec4 pic=vec4(1.),det=vec4(.5,.5,vMake.yz/255.);cLamp=vec3(0.);cSky=vSky;
    if(veil>0&&fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))<float(veil)/7.)discard;
    if(has)pic=texture(carMap,vec3(vPic,0.));
    ${glass?'':'if(has&&carFineOn>.5)det=texture(carFine,vec3(vPic,0.));'}
    ${glass?`diffuseColor=vec4(pic.rgb*vTone,has?pic.a:vMake.w/255.);
    if(kind==12)diffuseColor.a=min(diffuseColor.a,.1);if(kind==7||kind==13)diffuseColor.a=max(diffuseColor.a,.92);`:`if(kind==2&&pic.a<.5)discard;
    if(kind==14)pic=texture(carPlates,vec3((vec2(cell&3,cell>>2)+clamp(vPic,.004,.996))*.25,0.));
    diffuseColor.rgb=kind==10?(has?pic.rgb+vCoat.rgb*pic.a:vTone*vCoat.rgb):kind==1?vTone*vCoat.rgb:pic.rgb*vTone;`}
    if((kind==1||kind==10)&&!gl_FrontFacing){diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.03,.03,.032),kind==1?1.:has?pic.a:1.);det.z=.85;}    // the back of painted sheet metal, seen from inside: trim
    ${glass?'':'if(gl_FrontFacing&&(kind==1||kind==10))lacquer(kind==1?diffuseColor.rgb:vCoat.rgb,kind==1||!has?1.:pic.a);det.z=mix(det.z,.07,cCoat);if(train)cFlake=0.;'}float lampy=has?pic.a:1.;
    bool head=(state&1)!=0,brake=(state&2)!=0,blink=fract(carBeat*1.45)<.5;float top=max(diffuseColor.r,max(diffuseColor.g,diffuseColor.b)),lens=mix(.3,1.,smoothstep(.02,.5,top))*(train?smoothstep(.02,.16,top):1.),red=smoothstep(.62,.9,(diffuseColor.r-max(diffuseColor.g,diffuseColor.b))/max(diffuseColor.r,.01));
    if(kind==6)cLamp=head?vec3(1.,.95,.86)*3.3*lens:vec3(0.);
    else if(kind==7)cLamp=vec3(1.,.002,.012)*(brake?mix(.9,1.9,zNight):head&&!train?.5:0.)*lens*red;
    else if(kind==13)cLamp=vec3(1.,.002,.012)*(brake?mix(1.1,2.4,zNight):0.);
    else if(kind==8)cLamp=vec3(1.,.36,.02)*((state&4)!=0&&blink?2.6:0.);
    else if(kind==9)cLamp=vec3(1.,.36,.02)*((state&8)!=0&&blink?2.6:0.);cLamp*=lampy;
    if(kind==4){cLamp=diffuseColor.rgb*det.w*mix(2.2,3.4,zNight);det.w=0.;}${glass?'':'else if(train)cLamp+=diffuseColor.rgb*vec3(1.,.955,.87)*vIn*mix(.3,1.05,zNight);'}`)
   .replace('#include <color_pars_fragment>','').replace('#include <color_fragment>','')
   .replace('#include <roughnessmap_fragment>',glass?'float roughnessFactor=kind==11?det.z:.05;':'float roughnessFactor=mix(det.z,min(det.z,.2),zWet*step(.6,cSky)*.45);')
   .replace('#include <metalnessmap_fragment>','float metalnessFactor=det.w;')
   .replace('#include <normal_fragment_maps>',!glass?`#include <normal_fragment_maps>
    if(has&&carFineOn>.5){vec2 lean_=det.xy*2.-1.004;if(dot(lean_,lean_)>.0004)normal=normalize(cFrame(-vViewPosition,normal,vPic)*vec3(lean_*faceDirection,sqrt(max(.05,1.-dot(lean_,lean_)))));}`:'#include <normal_fragment_maps>')
   .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n totalEmissiveRadiance+=cLamp;')
  if(glass)pane(sh)
  if(plain)return
  sunlit(sh,lacquered('cSky','farSun()*smoothstep(.02,.3,cSky)'));flakes(sh)
 }
 return m
}
// many of one kind in one go; coat: colour and number of each
export const crowd=(g,m,n,glass)=>{const q=new T.InstancedMesh(g,m,n);q.instanceMatrix.setUsage(T.DynamicDrawUsage);g.setAttribute('coat',new T.InstancedBufferAttribute(new Float32Array(n*4),4).setUsage(T.DynamicDrawUsage));q.frustumCulled=false;q.receiveShadow=!glass;q.count=0;if(glass)q.renderOrder=3;return q}
// n of them are there: only these go to the graphics card
export const sent=(q,n)=>{q.count=n;const c=q.geometry.attributes.coat;q.instanceMatrix.clearUpdateRanges();c.clearUpdateRanges();q.instanceMatrix.addUpdateRange(0,n*16);c.addUpdateRange(0,n*4);q.instanceMatrix.needsUpdate=c.needsUpdate=true}
// two cars of nothing: they stand in the first pictures, so that all is made ready for the first real one before anybody drives
export const seedlings=o=>[false,true].map(glass=>{const g=new T.BufferGeometry();for(const [name,A,k,norm]of[['position',Int16Array,4,false],['normal',Int16Array,2,true],['uv',Uint16Array,2,true],['tone',Uint8Array,4,true],['make',Uint8Array,4,false]])g.setAttribute(name,new T.BufferAttribute(new A(3*k),k,norm));g.setIndex(new T.BufferAttribute(new Uint32Array(3),1));const q=crowd(g,nearMaterial(null,null,{glass,...o}),1,glass);q.count=1;return q})
// what the graphics card holds the page need not hold a second time
export const once=g=>{const up=function(){this.array=new this.array.constructor(0)};for(const n of['position','normal','uv','tone','make'])g.attributes[n].onUpload(up);g.index.onUpload(up);return g}
// ---- which kinds are here.  most: so many full cars at once, by tier; kept: so many kinds stay on the graphics card
const MOST=[2,4,8,12],KEPT=[3,5,7,10],WHEELS=4
// picture(name, small, srgb): a page of a car as a stack of one.  R: the renderer, which gets a new kind in small steps
export function showroom({R,tier=2,low=false,beat,plates,picture,dir='zone/cars/'}){
 const group=new T.Group(),kinds=new Map(),K=new T.Matrix4(),M=new T.Matrix4(),s=low?'_s':'';const asked=[];let clock=0,busy=0,gone=false,round=0
 group.name='zone prop cars near'                                    // never in the mirror: the light version stands there for it (fleet.js)
 const seeds=seedlings({beat,plates});let seen=0;group.add(...seeds)
 const drop=k=>{kinds.delete(k.id);for(const q of k.meshes||[]){group.remove(q);q.geometry.dispose();q.dispose()}for(const m of k.mats||[])m.dispose();for(const t of k.pages||[])t?.dispose()}
 async function fetchKind(k){busy++
  try{const [car,page,fine]=await Promise.all([readCar(dir+k.id+s+'.car'),k.t.page?picture('cars/'+k.id+s,low?1024:2048,true):null,k.t.fine?picture('cars/'+k.id+(low?'_sd':'_d'),low?512:1024,false):null]);k.pages=[page,fine]
   if(gone||kinds.get(k.id)!==k){for(const g of Object.values(car.parts))g.dispose();page?.dispose();fine?.dispose();return}
   const n=Math.min(MOST[tier]+6,14);k.size=car.size;k.mats=[nearMaterial(page,fine,{beat,plates}),nearMaterial(page,fine,{glass:true,beat})];k.body=crowd(once(car.parts.body),k.mats[0],n);k.wheel=crowd(once(car.parts.wheel),k.mats[0],n*WHEELS);k.glass=car.parts.glass?crowd(once(car.parts.glass),k.mats[1],n,true):null;k.most=n;k.meshes=[k.body,k.wheel,k.glass].filter(Boolean)
   // one thing a frame goes up
   k.steps=[...k.meshes.map(q=>()=>group.add(q)),...k.pages.filter(Boolean).map(t=>()=>R.initTexture(t)),()=>{k.ready=true}]
  }catch(e){console.warn('car',k.id,e);k.lost=clock}finally{busy--}}
 return {group,kinds,most:MOST[tier],
  // a car of this kind is d metres away
  want(t,d){if(t.asked!==round){t.asked=round;t.d=d;asked.push(t)}else if(d<t.d)t.d=d},
  ready:t=>kinds.get(t.id)?.ready===true&&kinds.get(t.id),
  get busy(){for(const k of kinds.values())if(!k.ready&&k.lost===undefined)return true;return false},
  begin(){round++;asked.length=0;for(const k of kinds.values())k.n=0},
  put(k,O,wheels,r,g,b,state){const i=k.n;if(i>=k.most)return false;k.n++;K.makeScale(k.size,k.size,k.size);for(const q of[k.body,k.glass])if(q){q.setMatrixAt(i,M.multiplyMatrices(O,K));q.geometry.attributes.coat.setXYZW(i,r,g,b,state)}
   for(let j=0;j<WHEELS;j++){k.wheel.setMatrixAt(i*WHEELS+j,M.multiplyMatrices(wheels[j],K));k.wheel.geometry.attributes.coat.setXYZW(i*WHEELS+j,r,g,b,state)}return true},
  end(dt=0){clock+=dt;if(seen<9&&++seen===9)for(const q of seeds)q.visible=false;asked.sort((a,b)=>a.d-b.d);if(asked.length>KEPT[tier])asked.length=KEPT[tier]
   for(const t of asked){let k=kinds.get(t.id);if(k?.lost!==undefined){if(clock-k.lost>20)kinds.delete(t.id);continue}if(!k){if(busy>1)continue;kinds.set(t.id,k={id:t.id,t,n:0});fetchKind(k)}k.seen=clock}
   if(kinds.size>KEPT[tier]){let old=null;for(const k of kinds.values())if(k.seen!==clock&&!k.n&&(!old||k.seen<old.seen))old=k;if(old)drop(old)}
   let up=false;for(const k of kinds.values()){if(k.steps?.length&&!up){k.steps.shift()();up=true}
    if(!k.meshes)continue;for(const q of k.meshes){const n=q===k.wheel?k.n*WHEELS:k.n;q.count=n;q.visible=n>0||!k.ready;if(n)sent(q,n)}}},
  renew(){for(const k of[...kinds.values()])drop(k)},dispose(){gone=true}}
}
