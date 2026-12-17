// New buildings (sources in credits.html). All of them share one material and one batch, so a whole city is one draw
// call, and each building outside the view is skipped. Near model, then a light one. Measured: a flat picture gains
// nothing here, because it would be a draw call more.
import * as T from 'three'
import {GLTFLoader} from './GLTFLoader.js'
import {MeshoptDecoder} from './meshopt_decoder.module.js'
import {D} from './distances.js'
import {day,sunset} from './mode.js'
import {forecast} from './weather.js'

const night={value:0},LAYERS=4
// Under heavy cloud the sky is pale only near the horizon. A far tower fades into the sky behind it, not into
// the pale haze at its foot, or it would stand there as a white cut-out.
const cloud={value:0}
export function tallHaze(sh){
 sh.uniforms.heavyCloud=cloud
 sh.fragmentShader='uniform float heavyCloud;\n'+sh.fragmentShader.replace('#include <fog_fragment>',`
  #ifdef USE_FOG
   float climb=heavyCloud*smoothstep(0.,.24,dot(-normalize(vViewPosition),(viewMatrix*vec4(0.,1.,0.,0.)).xyz));
   float veil=1.-exp(-fogDensity*fogDensity*vFogDepth*vFogDepth);
   gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor*(1.-.76*climb),veil*(1.-.2*climb));
  #endif`)
}
let walls=null
// The picture walls: one layer each, the first is plain white.
function pictures(){
 if(walls)return walls
 const S=1024,data=new Uint8Array(S*S*4*LAYERS).fill(255);walls=new T.DataArrayTexture(data,S,S,LAYERS)
 Object.assign(walls,{colorSpace:T.SRGBColorSpace,wrapS:T.RepeatWrapping,wrapT:T.RepeatWrapping,minFilter:T.LinearMipmapLinearFilter,magFilter:T.LinearFilter,generateMipmaps:true,anisotropy:4,needsUpdate:true})
 walls.ready=new T.ImageLoader().loadAsync('city/walls.webp').then(image=>{
  const c=document.createElement('canvas');c.width=S;c.height=S*(LAYERS-1);const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(image,0,0)
  data.set(g.getImageData(0,0,S,S*(LAYERS-1)).data,S*S*4);walls.needsUpdate=true
 }).catch(e=>console.warn('walls',e))
 return walls
}
export function cityMaterial(){
 const m=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:1,metalness:1})
 const map=pictures()
 m.customProgramCacheKey=()=>'city'
 m.onBeforeCompile=sh=>{
  tallHaze(sh);sh.uniforms.wallMap={value:map};sh.uniforms.cityNight=night
  sh.vertexShader='attribute vec4 surface;varying vec4 vSurface;varying vec2 vWall;varying vec3 vPlace,vSide;varying float vSeed;\n'+sh.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>
   vSurface=surface;vWall=uv;vPlace=position;vSide=objectNormal;vSeed=0.;
   #ifdef USE_BATCHING
    vPlace*=length(batchingMatrix[1].xyz);vSeed=fract(batchingMatrix[3].x*.137+batchingMatrix[3].z*.071);
   #endif`)
  sh.fragmentShader=`precision highp sampler2DArray;uniform sampler2DArray wallMap;uniform float cityNight;varying vec4 vSurface;varying vec2 vWall;varying vec3 vPlace,vSide;varying float vSeed;
   float cityHash(vec3 p){p=fract(p*vec3(.1031,.11369,.13787));p+=dot(p,p.yzx+19.19);return fract((p.x+p.y)*p.z);}\n`+sh.fragmentShader
   .replace('#include <map_fragment>',`
    float layer=floor(vSurface.w*8.+.5);
    vec3 wall=texture(wallMap,vec3(vWall,layer)).rgb;diffuseColor.rgb*=wall;
    // Bare plaster and concrete are never one flat tone: soft streaks and floor lines.
    float bare=step(vSurface.z,.25)*step(layer,.5);
    vec3 spot=vPlace*vec3(.31,.07,.31);float stain=sin(spot.x*3.1+sin(spot.z*2.3+spot.y*5.))*sin(spot.z*2.7+spot.y*3.)*.5+.5;
    diffuseColor.rgb*=mix(1.,.86+.16*stain,bare);`)
   .replace('#include <roughnessmap_fragment>','float roughnessFactor=vSurface.x;')
   .replace('#include <metalnessmap_fragment>','float metalnessFactor=vSurface.y;')
   .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
    if(cityNight>0.&&vSurface.z>.25&&abs(vSide.y)<.6){
     // Rooms behind the glass: floors of 3.4 m, bays of 3 m, warm or cool, some dark.
     float across=abs(vSide.x)>abs(vSide.z)?vPlace.z:vPlace.x;vec2 room=vec2(across/3.,vPlace.y/3.4),cell=floor(room),in2=fract(room);
     float dice=cityHash(vec3(cell,vSeed*97.+floor(vSide.x*3.)+floor(vSide.z*3.)*5.)),whole=cityHash(vec3(cell.y,vSeed*31.,7.));
     float on=step(.5-.2*step(.8,whole),dice),soft=max(fwidth(room.x),fwidth(room.y));
     float frame=smoothstep(0.,.08+soft,in2.x)*smoothstep(0.,.08+soft,1.-in2.x)*smoothstep(0.,.14+soft,in2.y)*smoothstep(0.,.1+soft,1.-in2.y);
     // Far away single rooms turn into an even glow, so they do not sparkle.
     float lit=mix(on*frame*(.45+.9*fract(dice*17.)),.36,smoothstep(.35,1.1,soft));
     // On a picture wall only its dark panes are windows.
     if(vSurface.z<.75)lit*=1.-smoothstep(.1,.3,dot(wall,vec3(.3,.59,.11)));
     vec3 lamp=mix(vec3(1.,.66,.33),vec3(.72,.86,1.),step(.78,fract(dice*7.3)));
     totalEmissiveRadiance+=lamp*lit*cityNight*1.15;
    }`)
 }
 return m
}
const files=new Map()
const fetchHouse=name=>{
 if(!files.has(name))files.set(name,new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync('city/'+name+'.glb').then(({scene})=>{
  scene.updateMatrixWorld(true);const out={}
  scene.traverse(o=>{if(!o.isMesh)return
   // One layout for all, or they cannot share a batch.
   const src=o.geometry,g=new T.BufferGeometry(),n=src.attributes.position.count
   const copy=(key,size,Type=Float32Array,k=1)=>{const a=src.attributes[key],f=new Type(n*size);for(let i=0;i<n;i++)for(let j=0;j<size;j++)f[i*size+j]=a.getComponent(i,j)*k;return new T.BufferAttribute(f,size,k!==1)}
   g.setAttribute('position',copy('position',3).applyMatrix4(o.matrixWorld));g.setAttribute('normal',copy('normal',3,Int8Array,127));g.setAttribute('uv',copy('uv',2));g.setAttribute('color',copy('color',3,Uint8Array,255));g.setAttribute('surface',copy('_surface',4,Uint8Array,255))
   g.setIndex(new T.BufferAttribute(Uint32Array.from(src.index.array),1));g.computeBoundingBox();g.computeBoundingSphere();out[o.name]=g})
  return out}))
 return files.get(name)
}
// spots: {name,x,z,a (turn),k (size),tall}
export async function city(S,spots){
 const names=[...new Set(spots.map(s=>s.name))],models=new Map(await Promise.all(names.map(async n=>[n,await fetchHouse(n)])));await pictures().ready
 if(S.userData.disposed||!spots.length)return ()=>{}
 let v=0,i=0;for(const m of models.values())for(const g of [m.near,m.light]){v+=g.attributes.position.count;i+=g.index.count}
 const mesh=new T.BatchedMesh(spots.length,v,i,cityMaterial()),ids=new Map(),o=new T.Object3D(),tone=new T.Color()
 mesh.name='city';mesh.castShadow=mesh.receiveShadow=true;mesh.sortObjects=false;mesh.frustumCulled=false
 for(const [n,m] of models)ids.set(n,{near:mesh.addGeometry(m.near),light:mesh.addGeometry(m.light)})
 const all=spots.map((s,k)=>{
  const g=ids.get(s.name),id=mesh.addInstance(g.light),box=models.get(s.name).near.boundingBox,tall=s.k*(s.tall??1)
  o.position.set(s.x,s.y??-.15,s.z);o.rotation.set(0,s.a,0);o.scale.set(s.k,tall,s.k);o.updateMatrix();mesh.setMatrixAt(id,o.matrix)
  const t=s.tone??1;mesh.setColorAt(id,tone.setRGB(t,t*(s.warm??1),t*(s.warm??1)**2))
  return {s,id,g,now:'light',shown:true,reach:Math.hypot(box.max.x-box.min.x,box.max.z-box.min.z)/2*s.k}
 })
 for(const n of names){const g=models.get(n).light,list=spots.filter(s=>s.name===n)
  ;(S.userData.solids||=[]).push({parts:[{geometry:g,matrix:new T.Matrix4()}],spots:list.map(s=>({x:s.x,y:s.y??-.15,z:s.z,angle:s.a,k:s.k,h:s.k*(s.tall??1)})),mid:{x:0,z:0},base:0,width:60})}
 S.add(mesh);S.userData.warm?.(mesh)
 return (x,z)=>{
  night.value=day?(sunset?.5:0):1;cloud.value=forecast.cloud**2
  for(const q of all){
   const d=Math.hypot(x-q.s.x,z-q.s.z)-q.reach,want=d<D.houseLight*(q.now==='near'?1.06:1)?'near':'light',show=d<D.houseCull
   if(want!==q.now){q.now=want;mesh.setGeometryIdAt(q.id,q.g[want])}
   if(show!==q.shown){q.shown=show;mesh.setVisibleAt(q.id,show)}
  }
 }
}
