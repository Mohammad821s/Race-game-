// The land of a track in one material: lawn, planting soil, paving and sand, where a small painted map says so, and
// plain tarmac everywhere else. Pictures are made by scripts/ground (ambientCG, CC0).
import * as T from 'three'
import {air} from './flora.js'

const SIZE=1024,LAYERS=4,stacks=new Map()
function stack(file){
 if(stacks.has(file))return stacks.get(file)
 const data=new Uint8Array(SIZE*SIZE*4*LAYERS).fill(110),t=new T.DataArrayTexture(data,SIZE,SIZE,LAYERS)
 Object.assign(t,{colorSpace:T.SRGBColorSpace,wrapS:T.RepeatWrapping,wrapT:T.RepeatWrapping,minFilter:T.LinearMipmapLinearFilter,magFilter:T.LinearFilter,generateMipmaps:true,anisotropy:8,needsUpdate:true})
 t.ready=new T.ImageLoader().loadAsync(file).then(image=>{
  const c=document.createElement('canvas');c.width=SIZE;c.height=SIZE*LAYERS;const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(image,0,0)
  data.set(g.getImageData(0,0,SIZE,SIZE*LAYERS).data);t.needsUpdate=true
 }).catch(e=>console.warn('ground',e))
 stacks.set(file,t);return t
}
// plan: {canvas,x,z,w,h}, the painted map and the metres it covers. Red is lawn, green soil, blue paving, red with blue sand.
export function groundMaterial(file,plan){
 const pictures=stack(file),map=new T.CanvasTexture(plan.canvas)
 map.flipY=false;map.generateMipmaps=true;map.minFilter=T.LinearMipmapLinearFilter;map.anisotropy=4
 const m=new T.MeshStandardMaterial({roughness:1,metalness:0,side:T.DoubleSide})
 const uniforms={landMap:{value:map},landAt:{value:new T.Vector4(plan.x,plan.z,plan.w,plan.h)},landPics:{value:pictures},landWet:air.wet}
 m.customProgramCacheKey=()=>'ground'
 m.onBeforeCompile=sh=>{
  Object.assign(sh.uniforms,uniforms)
  sh.vertexShader='varying vec2 vLand;\n'+sh.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\n vLand=(modelMatrix*vec4(transformed,1.)).xz;')
   // The land dives under the open sea, or its flat sheet would show between the waves.
   .replace('#include <begin_vertex>','#include <begin_vertex>\n if((modelMatrix*vec4(position,1.)).x<-60.)transformed.z-=4.;')
  sh.fragmentShader=`precision highp sampler2DArray;uniform sampler2D landMap;uniform vec4 landAt;uniform sampler2DArray landPics;uniform float landWet;varying vec2 vLand;float landRough;
   float wave(vec2 p){return .5+.25*sin(p.x*1.3+1.7*sin(p.y*.9))+.25*sin(p.y*1.1+1.9*sin(p.x*.7+2.));}
   vec3 land(float layer,vec2 p){return texture(landPics,vec3(p,layer)).rgb;}\n`+sh.fragmentShader
   .replace('#include <map_fragment>',`
    vec3 plan=texture2D(landMap,(vLand-landAt.xy)/landAt.zw).rgb;
    // Edges of lawn and soil wander a little, edges of paving stay straight.
    float crumb=(wave(vLand*3.1)+wave(vLand*7.3)-1.)*.22;
    float sand=smoothstep(.3,.7,min(plan.r,plan.b)+crumb),soil=smoothstep(.4,.6,plan.g+crumb),pave=smoothstep(.45,.55,plan.b)*(1.-sand),lawn=smoothstep(.45,.55,plan.r)*(1.-sand);
    float broad=wave(vLand*.045),patchy=wave(vLand.yx*.21);
    vec3 grain=land(3.,vLand*.21);
    vec3 tone=vec3(.17,.172,.18)*(.55+.9*grain.g)*(.85+.3*patchy);
    tone=mix(tone,land(2.,vLand*.33)*vec3(.78,.77,.76)*(.9+.2*broad),pave);
    vec3 green=mix(land(0.,vLand*.31),land(0.,mat2(.8,.6,-.6,.8)*vLand*.083),.4);
    // Mown in bands, with drier patches.
    float band=smoothstep(-.12,.12,sin((vLand.x+vLand.y*.35)*.62));
    green*=(.86+.22*broad)*(.95+.1*band);green=mix(green,green*vec3(1.35,1.12,.75),.45*smoothstep(.55,.95,patchy));
    tone=mix(tone,green,lawn);
    tone=mix(tone,mix(grain,land(3.,vLand*.057),.4)*vec3(1.,.96,.88),sand);
    tone=mix(tone,land(1.,vLand*.45),soil);
    diffuseColor.rgb*=tone*(1.-.38*landWet*(1.-.5*lawn));
    landRough=mix(mix(.82,.58,pave),.97,max(lawn,max(sand,soil)));landRough=mix(landRough,landRough*.55,landWet*(1.-.75*max(lawn,soil)));`)
   .replace('#include <roughnessmap_fragment>','float roughnessFactor=landRough;')
 }
 m.userData.ready=pictures.ready;m.userData.plan=map
 return m
}
