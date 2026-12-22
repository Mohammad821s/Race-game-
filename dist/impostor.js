// Impostors: a model is rendered once from several directions into one texture strip.
// Far away, each instance is a single camera-facing card that shows the view matching
// the angle it is seen from, so it reads as 3D from anywhere for two triangles.
import * as T from 'three'

// The picture stores colour, surface direction, roughness and metal, not light, so a far building or palm takes
// the same sun, sky, fog and lightning as the real model beside it.

// Every mesh of a model with its place inside it.
export function partsOf(model){
 const parts=[];model.updateMatrixWorld(true);const back=model.matrixWorld.clone().invert()
 model.traverse(o=>{if(o.isMesh)parts.push({geometry:o.geometry,material:o.material,matrix:back.clone().multiply(o.matrixWorld)})})
 return parts
}
// How far a spot at distance d has turned from model into picture, 0 to 1.
export const meltAt=(d,swap)=>{const band=Math.min(30,swap*.12);return Math.min(1,Math.max(0,(d-swap+band)/(2*band)))}
const bakeShader=(m,mode)=>{
 const c=m.clone()
 // Glass is laid over what stands behind it in the colour picture, and gives its shine when it is strong enough.
 c.depthTest=true;c.depthWrite=!m.transparent;c.forceSinglePass=true;if(!m.transparent)c.blending=T.NoBlending
 const own=m.onBeforeCompile
 c.customProgramCacheKey=()=>m.customProgramCacheKey()+'bake'
 c.onBeforeCompile=(sh,r)=>{
  own.call(m,sh,r);sh.uniforms.bakeMode=mode
  sh.fragmentShader='uniform float bakeMode;\n'+sh.fragmentShader.replace('#include <opaque_fragment>',`
   float solid=${m.transparent?'diffuseColor.a':'1.'};
   if(bakeMode>.5&&bakeMode<1.5&&solid<.3)discard;
   gl_FragColor=bakeMode<.5?vec4(diffuseColor.rgb,solid):bakeMode<1.5?vec4(normal.xy*.5+.5,roughnessFactor,1.-metalnessFactor):vec4(min(totalEmissiveRadiance*.25,1.),solid);`)
 }
 return c
}
// parts: [{geometry,material,matrix}] in one space. Returns the atlas and the size of the card in that space.
export function bakeLit(renderer,parts,{frames=12,size=256}={}){
 const box=new T.Box3(),v=new T.Vector3()
 for(const p of parts){p.geometry.computeBoundingBox();box.union(p.geometry.boundingBox.clone().applyMatrix4(p.matrix))}
 const mid=box.getCenter(new T.Vector3()),height=box.max.y-box.min.y
 // The widest reach from the middle, so a corner is never cut off in any view.
 let reach=0
 for(const p of parts){const a=p.geometry.attributes.position,step=Math.max(1,a.count>>13);for(let i=0;i<a.count;i+=step){v.fromBufferAttribute(a,i).applyMatrix4(p.matrix);reach=Math.max(reach,Math.hypot(v.x-mid.x,v.z-mid.z))}}
 reach*=1.04
 const top=height*1.03,h=Math.max(32,Math.min(size*3,Math.round(size*top/(2*reach)/16)*16))
 const cols=Math.min(frames,Math.floor(4096/size)),rows=Math.ceil(frames/cols)
 const glows=parts.some(p=>p.material.emissive&&(p.material.emissive.r||p.material.emissive.g||p.material.emissive.b))
 // Surface and glow need half the sharpness of the colour. Views are drawn one at a time in a small buffer and
 // copied in, so the big pictures carry no depth buffer of their own.
 const small=k=>k?.5:1,space=k=>k===1?T.NoColorSpace:T.SRGBColorSpace
 const targets=[0,1,...(glows?[2]:[])].map(k=>new T.WebGLRenderTarget(size*cols*small(k),h*rows*small(k),{colorSpace:space(k),depthBuffer:false,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter,anisotropy:2}))
 const bake=()=>{
  const mode={value:0},scene=new T.Scene(),made=[]
  for(const p of parts){const m=bakeShader(p.material,mode),o=new T.Mesh(p.geometry,m);made.push(m);o.matrixAutoUpdate=false;o.matrix.copy(p.matrix);o.matrixWorldNeedsUpdate=true;o.frustumCulled=false;scene.add(o)}
  const camera=new T.OrthographicCamera(-reach,reach,top,0,.01,reach*6)
  const old={target:renderer.getRenderTarget(),colour:renderer.getClearColor(new T.Color()),alpha:renderer.getClearAlpha(),shadow:renderer.shadowMap.autoUpdate}
  renderer.shadowMap.autoUpdate=false;renderer.setClearColor(0,0)
  targets.forEach((target,k)=>{
   const w=size*small(k),tall=h*small(k),room=new T.WebGLRenderTarget(w,tall,{colorSpace:space(k)})
   mode.value=k;renderer.initRenderTarget(target)
   // Around the building the surface is neutral (facing us, rough, not metal), so its edges never go wrong.
   k===1?renderer.setClearColor(new T.Color(.5,.5,.8),1):renderer.setClearColor(0,0)
   for(const m of made)if(m.transparent)m.blending=k===1?T.NoBlending:T.NormalBlending
   for(let i=0;i<frames;i++){
    const a=i/frames*Math.PI*2
    camera.position.set(mid.x+Math.sin(a)*reach*3,box.min.y,mid.z+Math.cos(a)*reach*3);camera.lookAt(mid.x,box.min.y,mid.z);camera.updateMatrixWorld()
    renderer.setRenderTarget(room);renderer.clear();renderer.render(scene,camera)
    // Copied by hand: three's own copyTextureToTexture keeps two framebuffers from before a lost graphics context and fails after it.
    const gl=renderer.getContext();renderer.state.bindTexture(gl.TEXTURE_2D,renderer.properties.get(target.texture).__webglTexture)
    gl.copyTexSubImage2D(gl.TEXTURE_2D,0,i%cols*w,Math.floor(i/cols)*tall,0,0,w,tall);if(i===frames-1)gl.generateMipmap(gl.TEXTURE_2D);renderer.state.unbindTexture()
   }
   room.dispose()
  })
  renderer.setRenderTarget(old.target);renderer.setClearColor(old.colour,old.alpha);renderer.shadowMap.autoUpdate=old.shadow
  for(const m of made)m.dispose()
 }
 bake()
 return {targets,bake,frames,cols,rows,foot:new T.Vector3(mid.x,box.min.y,mid.z),width:reach*2,height:top,bytes:targets.reduce((s,t)=>s+t.width*t.height*16/3,0)}
}
// One draw call for every far copy of one model. Fill it with set() and finish with done().
// leafy: a plant. Each copy has its own tint, and the sun comes through it.
export function cardField(baked,capacity,{leafy=false}={}){
 const plane=new T.PlaneGeometry(1,1).translate(0,.5,0),g=new T.InstancedBufferGeometry()
 g.index=plane.index;for(const k in plane.attributes)g.setAttribute(k,plane.attributes[k])
 const place=new T.InstancedBufferAttribute(new Float32Array(capacity*4),4),grow=new T.InstancedBufferAttribute(new Float32Array(capacity*4),4)
 place.setUsage(T.DynamicDrawUsage);grow.setUsage(T.DynamicDrawUsage)
 g.setAttribute('place',place);g.setAttribute('grow',grow);g.instanceCount=0
 const tint=leafy?new T.InstancedBufferAttribute(new Float32Array(capacity*3),3):null
 if(tint){tint.setUsage(T.DynamicDrawUsage);g.setAttribute('tint',tint)}
 // Soft outline and soft arrival through the multisampled edge, without sorting. The page behind stays covered.
 const glows=baked.targets.length>2,m=new T.MeshStandardMaterial({side:T.DoubleSide,...SOFT})
 const uniforms={cardColour:{value:baked.targets[0].texture},cardSurface:{value:baked.targets[1].texture},cardGlow:{value:baked.targets[2]?.texture??null},cardGrid:{value:new T.Vector3(baked.frames,baked.cols,baked.rows)}}
 m.customProgramCacheKey=()=>'card'+glows+leafy
 m.onBeforeCompile=sh=>{
  Object.assign(sh.uniforms,uniforms)
  sh.vertexShader='attribute vec4 place,grow;uniform vec3 cardGrid;varying vec2 cardUv;varying vec3 cardFront;varying vec2 cardFade;'+(leafy?'attribute vec3 tint;varying vec3 cardTint;':'')+'\n'+sh.vertexShader.replace('#include <begin_vertex>',`
   vec2 look=normalize(cameraPosition.xz-place.xz);
   float view=mod(floor((atan(look.x,look.y)-place.w)/6.2831853*cardGrid.x+.5),cardGrid.x);
   float turned=view/cardGrid.x*6.2831853+place.w;
   ${leafy?'cardTint=tint;':''}cardFront=vec3(sin(turned),0.,cos(turned));cardFade=grow.zw;
   // The empty rim of each view is left out, so the view beside it in the atlas never shows as a thin line.
   vec2 spot=vec2(position.x*.97,position.y*.98);
   cardUv=(vec2(mod(view,cardGrid.y),floor(view/cardGrid.y))+vec2(spot.x+.5,spot.y))/cardGrid.yz;
   vec3 transformed=place.xyz+vec3(look.y,0.,-look.x)*spot.x*grow.x+vec3(0.,spot.y*grow.y,0.);`)
  sh.fragmentShader='uniform sampler2D cardColour,cardSurface,cardGlow;varying vec2 cardUv;varying vec3 cardFront;varying vec2 cardFade;'+(leafy?'varying vec3 cardTint;':'')+'\n'+sh.fragmentShader
   .replace('#include <map_fragment>',`
   vec4 card=texture2D(cardColour,cardUv);
   if(card.a<.2||${DITHER}>=cardFade.x)discard;
   vec4 skin=texture2D(cardSurface,cardUv);
   diffuseColor=vec4(card.rgb/card.a,clamp((card.a-.5)/max(fwidth(card.a),.05)+.5,0.,1.)*cardFade.y);${leafy?'diffuseColor.rgb*=cardTint;':''}`)
   .replace('#include <roughnessmap_fragment>','float roughnessFactor=clamp(skin.b,.04,1.);')
   .replace('#include <metalnessmap_fragment>','float metalnessFactor=clamp(1.-skin.a,0.,1.);')
   .replace('#include <normal_fragment_maps>',`
   vec3 bent=vec3(skin.xy*2.-1.,0.);bent.z=sqrt(max(.0,1.-dot(bent.xy,bent.xy)));
   normal=normalize((viewMatrix*vec4(vec3(cardFront.z,0.,-cardFront.x)*bent.x+vec3(0.,bent.y,0.)+cardFront*bent.z,0.)).xyz);`)
   .replace('#include <emissivemap_fragment>',glows?'totalEmissiveRadiance=texture2D(cardGlow,cardUv).rgb/max(card.a,.5)*4.;':'')
 if(leafy)sh.fragmentShader=sh.fragmentShader.replace('#include <lights_fragment_end>','#include <lights_fragment_end>'+THROUGH('true'))
 }
 const mesh=new T.Mesh(g,m);mesh.frustumCulled=false;mesh.visible=false
 let n=0
 return {meshes:[mesh],
  start(){n=0},
  // melt: how far the model has turned into this picture. here: how far the picture has arrived at the draw limit.
  set(spot,melt,here){place.setXYZW(n,spot.x,spot.y,spot.z,spot.angle);if(tint)tint.setXYZ(n,spot.tint[0],spot.tint[1],spot.tint[2]);grow.setXYZW(n++,spot.k*baked.width,spot.h*baked.height,melt,here)},
  done(){g.instanceCount=n;mesh.visible=n>0;if(n){place.needsUpdate=grow.needsUpdate=true;if(tint)tint.needsUpdate=true}}
 }
}
// A second set of one model's parts, each copy with its own "fade": x for the melt, y for arriving at the draw limit.
// The vertices are shared with the model. indices: a shorter triangle list, for the light version.
export function meltSet(parts,capacity,{appear=false,index=null}={}){
 const set=parts.map(q=>{
  const g=new T.BufferGeometry(),fade=new T.InstancedBufferAttribute(new Float32Array(capacity*2),2)
  g.index=index||q.geometry.index;for(const k in q.geometry.attributes)g.setAttribute(k,q.geometry.attributes[k])
  g.setAttribute('fade',fade)
  const mesh=new T.InstancedMesh(g,meltMaterial(q.material,appear),capacity)
  mesh.frustumCulled=false;mesh.receiveShadow=!appear;mesh.visible=false
  return {mesh,fade}
 })
 let n=0
 return {meshes:set.map(s=>s.mesh),
  start(){n=0},
  set(spot,melt,here){for(const [i,{mesh,fade}] of set.entries()){mesh.setMatrixAt(n,spot.matrices[i]);fade.setXY(n,melt,here)}n++},
  done(){for(const {mesh,fade} of set){mesh.count=n;mesh.visible=n>0;if(n)mesh.instanceMatrix.needsUpdate=fade.needsUpdate=true}}
 }
}
// Fine noise per pixel: the model and its picture use opposite halves, so one melts into the other without
// sorting or see-through walls.
export const SOFT={alphaToCoverage:true,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.ZeroFactor,blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor}
export const DITHER='fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))'
// A copy of the material that melts away as the instance attribute "fade" goes from 0 to 1, or appears with it.
export function meltMaterial(m,appear=false){
 const c=m.clone(),own=m.onBeforeCompile
 if(appear)Object.assign(c,SOFT)
 c.customProgramCacheKey=()=>m.customProgramCacheKey()+(appear?'appear':'melt')
 c.onBeforeCompile=(sh,r)=>{
  own.call(m,sh,r)
  sh.vertexShader='attribute vec2 fade;varying vec2 vMelt;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vMelt=fade;')
  sh.fragmentShader='varying vec2 vMelt;\n'+sh.fragmentShader.replace('#include <clipping_planes_fragment>',`#include <clipping_planes_fragment>\n if(${DITHER}${appear?'>=':'<'}vMelt.x)discard;`)
  if(appear)sh.fragmentShader=sh.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\n diffuseColor.a=vMelt.y;')
 }
 return c
}
// Sun that comes through the leaves from behind.
export const THROUGH=when=>`
 #if NUM_DIR_LIGHTS>0
 if(${when}){float behind=max(0.,-dot(normal,directionalLights[0].direction))*.3+.03;
  reflectedLight.directDiffuse+=diffuseColor.rgb*vec3(1.04,1.04,.75)*directionalLights[0].color*RECIPROCAL_PI*behind;}
 #endif`
