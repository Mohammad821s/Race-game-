// New buildings (sources in credits.html). All of them share one material and one batch, so a whole city is one draw
// call, and each building outside the view is skipped. Near model, then a light one, then up to three still lighter ones
// (scripts/buildings/far.mjs), each only where it is less than half a pixel off. Measured: a flat picture gains nothing here,
// because it would be a draw call more.
import * as T from 'three'
import {models} from './packed.js'
import {MeshoptDecoder} from './meshopt_decoder.module.js'
import {D} from './distances.js'
import {day,sunset} from './mode.js'
import {forecast} from './weather.js'
import {course} from './tour.js'

const night={value:0}
// Under heavy cloud the sky is pale only near the horizon. A far tower fades into the sky behind it, not into
// the pale haze at its foot, or it would stand there as a white cut-out.
const cloud={value:0},hill={value:new T.Vector3()}
export function tallHaze(sh){
 sh.uniforms.heavyCloud=cloud
 sh.fragmentShader='uniform float heavyCloud;\n'+sh.fragmentShader.replace('#include <fog_fragment>',`
  #ifdef USE_FOG
   float climb=heavyCloud*smoothstep(0.,.24,dot(-normalize(vViewPosition),(viewMatrix*vec4(0.,1.,0.,0.)).xyz));
   float veil=1.-exp(-fogDensity*fogDensity*vFogDepth*vFogDepth);
   gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor*(1.-.76*climb),veil*(1.-.2*climb));
  #endif`)
}
// A mountain keeps its body in the haze: bluer and darker than the mist at its foot, never paler than the sky.
export function hillHaze(sh){
 tallHaze(sh);sh.uniforms.hillTone=hill
 sh.fragmentShader='uniform vec3 hillTone;\n'+sh.fragmentShader.replace('gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor*(1.-.76*climb),veil*(1.-.2*climb));',`
   float top=smoothstep(.0,.16,dot(-normalize(vViewPosition),(viewMatrix*vec4(0.,1.,0.,0.)).xyz));
   gl_FragColor.rgb=mix(gl_FragColor.rgb,mix(fogColor,(fogColor*.5+dot(fogColor,vec3(.3,.59,.11))*.5)*hillTone,top)*(1.-.5*climb),veil*(1.-.22*top));`)
}
let walls=null
// The picture walls of this track: one layer each, the first is plain white. Half see-through spots are windows.
function pictures(names,size){
 const key=names.join()+size;if(walls?.key===key)return walls
 walls?.dispose()
 const S=size,n=names.length+1,data=new Uint8Array(S*S*4*n).fill(255),t=walls=new T.DataArrayTexture(data,S,S,n)
 Object.assign(t,{key,colorSpace:T.SRGBColorSpace,wrapS:T.RepeatWrapping,wrapT:T.RepeatWrapping,minFilter:T.LinearMipmapLinearFilter,magFilter:T.LinearFilter,generateMipmaps:true,anisotropy:4,needsUpdate:true})
 t.ready=Promise.all(names.map((name,i)=>new T.ImageLoader().loadAsync('city/walls/'+name+'.webp').then(image=>{
  const c=document.createElement('canvas');c.width=c.height=S;const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(image,0,0,S,S)
  data.set(g.getImageData(0,0,S,S).data,S*S*4*(i+1))
 }).catch(e=>console.warn('walls',name,e)))).then(()=>{t.needsUpdate=true})
 return t
}
export function cityMaterial(map,snow=false){
 const m=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:1,metalness:1})
 m.customProgramCacheKey=()=>'city'+snow+course.theme
 m.onBeforeCompile=sh=>{
  (course.theme==='marina'?tallHaze:hillHaze)(sh);sh.uniforms.wallMap={value:map};sh.uniforms.cityNight=night
  sh.vertexShader='attribute vec4 surface;varying vec4 vSurface;varying vec2 vWall;varying vec3 vPlace,vSide;varying float vSeed;\n'+sh.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>
   vSurface=surface;vWall=uv;vPlace=position;vSide=objectNormal;vSeed=0.;
   #ifdef USE_BATCHING
    vPlace*=length(batchingMatrix[1].xyz);vSeed=fract(batchingMatrix[3].x*.137+batchingMatrix[3].z*.071);
   #endif`)
  sh.fragmentShader=`precision highp sampler2DArray;uniform sampler2DArray wallMap;uniform float cityNight;varying vec4 vSurface;varying vec2 vWall;varying vec3 vPlace,vSide;varying float vSeed;
   float cityHash(vec3 p){p=fract(p*vec3(.1031,.11369,.13787));p+=dot(p,p.yzx+19.19);return fract((p.x+p.y)*p.z);}\n`+sh.fragmentShader
   .replace('#include <map_fragment>',`
    float layer=floor(vSurface.w*32.+.5);
    vec4 wall=texture(wallMap,vec3(vWall,layer));diffuseColor.rgb*=wall.rgb;
    // .35 and .7 are the windows of homes, .5 and 1 those of offices.
    float home=step(.3,vSurface.z)*step(vSurface.z,.42)+step(.6,vSurface.z)*step(vSurface.z,.8),pane=vSurface.z>.6?1.:clamp((1.-wall.a)*2.,0.,1.);
    // Bare plaster and concrete are never one flat tone: soft streaks and floor lines.
    float bare=step(vSurface.z,.25)*step(layer,.5);
    vec3 spot=vPlace*vec3(.31,.07,.31);float stain=sin(spot.x*3.1+sin(spot.z*2.3+spot.y*5.))*sin(spot.z*2.7+spot.y*3.)*.5+.5;
    diffuseColor.rgb*=mix(1.,.86+.16*stain,bare);${snow?`
    // Snow on everything that looks up.
    float lies=smoothstep(.42,.62,vSide.y+.12*stain);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.84,.88,.94),lies);`:''}`)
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
     // At home a lamp lights the whole window, and most people are in.
     if(home>.5){float who=cityHash(vec3(floor(vPlace.x/3.7)+floor(vPlace.z/3.7)*7.,floor(vPlace.y/3.1),vSeed*57.));lit=who>.32?.55+.5*fract(who*13.):.04;dice=fract(who*5.)*.5;}
     lit*=pane;
     vec3 lamp=mix(vec3(1.,.66,.33),vec3(.72,.86,1.),step(.78,fract(dice*7.3)));
     totalEmissiveRadiance+=lamp*lit*cityNight*1.15;
    }`)
 }
 return m
}
const files=new Map()
// What the builder knows of each building: half width and depth in metres, and its picture walls.
let book=null
export const houseBook=()=>book||=fetch('city/houses.json').then(r=>r.json())
const fetchHouse=name=>{
 if(!files.has(name))files.set(name,models().loadAsync('city/'+name+'.glb').then(({scene})=>{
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
// The lighter levels of each building: [{index, shift in metres}], lightest last. Without the file the light model stays.
let lighter=null
const farther=()=>lighter||=Promise.all([fetch('city/far.json').then(r=>r.json()),fetch('city/far.bin').then(r=>r.arrayBuffer()),MeshoptDecoder.ready]).then(([list,bin])=>{
 const out={};for(const name in list)out[name]=list[name].map(([at,bytes,count,shift])=>{const raw=new Uint8Array(count*2);MeshoptDecoder.decodeIndexBuffer(raw,count,2,new Uint8Array(bin,at,bytes));return {index:new Uint16Array(raw.buffer),shift}})
 return out}).catch(e=>{console.warn('far buildings',e);return {}})
// Only the corners a shorter triangle list still uses.
function cut(g,index){
 const at=new Map(),list=new Uint32Array(index.length);for(let i=0;i<index.length;i++){let k=at.get(index[i]);if(k===undefined)at.set(index[i],k=at.size);list[i]=k}
 const out=new T.BufferGeometry()
 for(const name in g.attributes){const a=g.attributes[name],data=new a.array.constructor(at.size*a.itemSize);for(const [from,to] of at)for(let k=0;k<a.itemSize;k++)data[to*a.itemSize+k]=a.array[from*a.itemSize+k];out.setAttribute(name,new T.BufferAttribute(data,a.itemSize,a.normalized))}
 out.setIndex(new T.BufferAttribute(list,1));return out
}
// How far off a building may be, in pixels of the player's screen.
const OFF=.5
// spots: {name,x,z,a (turn),k (size),tall}
export async function city(S,spots,{snow=false,size=1024}={}){
 const names=[...new Set(spots.map(s=>s.name))],models=new Map(await Promise.all(names.map(async n=>[n,await fetchHouse(n)]))),[book,far]=await Promise.all([houseBook(),farther()]),pics=[...new Set(names.flatMap(n=>book[n].walls))],map=pictures(pics,size);await map.ready
 if(S.userData.disposed||!spots.length)return ()=>{}
 // Cut from this track's copy below, so each keeps its own pictures.
 const cuts=new Map([...models].map(([n,m])=>[n,(far[n]||[]).map(f=>({shift:f.shift,g:cut(m.light,f.index)}))]))
 let v=0,i=0;for(const [n,m] of models)for(const g of [m.near,m.light,...cuts.get(n).map(c=>c.g)]){v+=g.attributes.position.count;i+=g.index.count}
 const mesh=new T.BatchedMesh(spots.length,v,i,cityMaterial(map,snow)),ids=new Map(),o=new T.Object3D(),tone=new T.Color()
 mesh.name='city';mesh.castShadow=mesh.receiveShadow=true;mesh.sortObjects=false;mesh.frustumCulled=false
 // A model knows its own pictures by number; here they get their place in this track's stack.
 const placed=(g,own)=>{const q=g.clone(),a=q.attributes.surface.array;for(let i=3;i<a.length;i+=4)a[i]=Math.round((own[Math.round(a[i]/255*16)-1]??0)*255/32);return q}
 for(const [n,m] of models){const own=book[n].walls.map(w=>pics.indexOf(w)+1);ids.set(n,{near:mesh.addGeometry(placed(m.near,own)),light:mesh.addGeometry(placed(m.light,own)),far:cuts.get(n).map(c=>({shift:c.shift,id:mesh.addGeometry(placed(c.g,own))}))})}
 const all=spots.map((s,k)=>{
  const g=ids.get(s.name),id=mesh.addInstance(g.light),box=models.get(s.name).near.boundingBox,tall=s.k*(s.tall??1)
  o.position.set(s.x,s.y??-.15,s.z);o.rotation.set(0,s.a,0);o.scale.set(s.k,tall,s.k);o.updateMatrix();mesh.setMatrixAt(id,o.matrix)
  const t=s.tone??1;mesh.setColorAt(id,tone.setRGB(t,t*(s.warm??1),t*(s.warm??1)**2))
  return {s,id,g,now:'light',shown:true,big:Math.max(s.k,tall),reach:Math.hypot(box.max.x-box.min.x,box.max.z-box.min.z)/2*s.k}
 })
 for(const n of names){const g=models.get(n).light,list=spots.filter(s=>s.name===n)
  ;(S.userData.solids||=[]).push({parts:[{geometry:g,matrix:new T.Matrix4()}],spots:list.map(s=>({x:s.x,y:s.y??-.15,z:s.z,angle:s.a,k:s.k,h:s.k*(s.tall??1)})),mid:{x:0,z:0},base:0,width:60})}
 S.add(mesh);S.userData.warm?.(mesh)
 return (x,z)=>{
  night.value=day?(sunset?.5:0):1;cloud.value=forecast.cloud**2
  day?sunset?hill.value.set(.78,.74,.82):hill.value.set(.5,.62,.78):hill.value.set(.3,.36,.62)
  for(const q of all){
   const d=Math.hypot(x-q.s.x,z-q.s.z)-q.reach,show=d<D.houseCull
   let want=d<D.houseLight*(q.now==='near'?1.06:1)?'near':'light'
   // The lightest one whose shift, as large as this building stands, stays under half a pixel from here.
   if(want==='light')for(let k=q.g.far.length;k--;)if(q.g.far[k].shift*q.big*D.pixels<OFF*d*(q.now===k?1.04:1)){want=k;break}
   if(want!==q.now){q.now=want;mesh.setGeometryIdAt(q.id,typeof want==='number'?q.g.far[want].id:q.g[want])}
   if(show!==q.shown){q.shown=show;mesh.setVisibleAt(q.id,show)}
  }
 }
}
