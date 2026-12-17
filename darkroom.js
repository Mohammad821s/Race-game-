import * as T from 'three'
import {FullScreenQuad} from './post/postprocessing/Pass.js'
import {UnrealBloomPass} from './post/postprocessing/UnrealBloomPass.js'
import {OutputPass} from './post/postprocessing/OutputPass.js'
import {lensPass,gradePass} from './look.js'
// Photo Mode's picture: the scene with its depth, background blur, then the race's own bloom, flare and grade, then a filter.
// Own buffers, so the race's are untouched, and they are freed when Photo Mode closes.

const V=(x,y,z)=>new T.Vector3(x,y,z)
const plain={sat:1,contrast:1,shadow:V(1,1,1),high:V(1,1,1),lift:0}
export const FILTERS={
 none:{label:'None',...plain},
 vivid:{label:'Vivid',...plain,sat:1.38,contrast:1.1},
 warm:{label:'Warm',...plain,sat:1.06,shadow:V(1.05,.99,.92),high:V(1.08,1.01,.86)},
 cool:{label:'Cool',...plain,shadow:V(.9,.98,1.14),high:V(.92,1,1.1)},
 cinema:{label:'Cinema',...plain,sat:.95,contrast:1.14,shadow:V(.76,1.02,1.16),high:V(1.12,1,.84)},
 mono:{label:'Mono',...plain,sat:0,contrast:1.2},
 retro:{label:'Retro',...plain,sat:.72,contrast:.94,shadow:V(1.06,.95,1.02),high:V(1.08,1.01,.82),lift:.07}
}
const vertexShader='varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}'
const flat={vertexShader,depthTest:false,depthWrite:false,blending:T.NoBlending,toneMapped:false}
// The widest blur, as a share of the picture's height.
const WIDEST=.032
const blurShader=`varying vec2 vUv;uniform sampler2D picture,depth;uniform float near,far,focus,power,aspect,tall;
 float metres(vec2 p){float z=texture2D(depth,p).x;return near*far/(far-z*(far-near));}
 float spread(float d){return min(power*abs(d-focus)/d,${WIDEST});}
 void main(){
  vec3 c=texture2D(picture,vUv).rgb;
  if(power>0.){
   // One gather over a sunflower disc. What lies behind cannot spill over something sharp in front of it.
   // Idea after Dennis Gustafsson's single pass bokeh, own code.
   float own=metres(vUv),mine=spread(own),sum=1.;
   // Pixels between two points of the disc. Reading the picture that much softer leaves no pattern.
   float gap=tall*${WIDEST}*sqrt(3.1416/float(STEPS));
   c=min(textureLod(picture,vUv,log2(clamp(mine*tall*.7,1.,gap))).rgb,vec3(24.));
   for(int i=1;i<=STEPS;i++){
    float r=sqrt(float(i)/float(STEPS))*${WIDEST},a=float(i)*2.39996323;
    vec2 p=vUv+vec2(cos(a)/aspect,sin(a))*r;
    float d=metres(p),s=spread(d);
    if(d>own)s=min(s,mine*1.5);
    float w=smoothstep(r-.0016,r+.0016,s);
    c+=min(textureLod(picture,p,log2(clamp(s*tall*.7,1.,gap))).rgb,vec3(24.))*w;sum+=w;
   }
   c/=sum;
  }
  gl_FragColor=vec4(c,1.);
 }`
const printShader=`varying vec2 vUv;uniform sampler2D picture;uniform float sat,contrast,lift,flip;uniform vec3 shadow,high;
 void main(){
  vec3 c=clamp(texture2D(picture,vec2(vUv.x,flip>.5?1.-vUv.y:vUv.y)).rgb,0.,1.);
  float l=dot(c,vec3(.2126,.7152,.0722));
  c=(mix(vec3(l),c,sat)-.5)*contrast+.5;
  c*=mix(shadow,high,smoothstep(0.,.8,l));
  gl_FragColor=vec4(clamp(c,0.,1.)*(1.-lift)+lift,1.);
 }`
// Depth as three bytes.
const probeShader=`uniform sampler2D depth;uniform vec2 spot;
 void main(){vec3 p=fract(min(texture2D(depth,spot).x,.9999999)*vec3(1.,255.,65025.));gl_FragColor=vec4(p-vec3(p.yz,0.)/255.,1.);}`

export function createDarkroom(R){
 const blur=steps=>new T.ShaderMaterial({...flat,defines:{STEPS:steps},fragmentShader:blurShader,uniforms:lensU})
 const lensU={picture:{value:null},depth:{value:null},near:{value:.1},far:{value:1000},focus:{value:10},power:{value:0},aspect:{value:1},tall:{value:720}}
 const printU={picture:{value:null},sat:{value:1},contrast:{value:1},lift:{value:0},flip:{value:0},shadow:{value:null},high:{value:null}}
 const probeU={depth:{value:null},spot:{value:new T.Vector2()}}
 const blurs=new Map(),quad=new FullScreenQuad()
 const print=new T.ShaderMaterial({...flat,uniforms:printU,fragmentShader:printShader}),probe=new T.ShaderMaterial({...flat,uniforms:probeU,fragmentShader:probeShader})
 const bloom=new UnrealBloomPass(new T.Vector2(256,256),.5,.4,1.5),lens=lensPass(),output=new OutputPass(),grade=gradePass()
 let room=null,a,b,key=''
 function drop(){if(!room)return;room.depthTexture.dispose();room.dispose();a.dispose();b.dispose();room=null;key=''}
 function fit(w,h,samples){
  if(key===[w,h,samples].join())return
  drop();key=[w,h,samples].join()
  const half={type:T.HalfFloatType,depthBuffer:false}
  room=new T.WebGLRenderTarget(w,h,{type:T.HalfFloatType,samples,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter,depthTexture:new T.DepthTexture(w,h)})
  a=new T.WebGLRenderTarget(w,h,half);b=new T.WebGLRenderTarget(w,h,half)
 }
 const draw=(material,target)=>{quad.material=material;R.setRenderTarget(target);quad.render(R)}
 return {
  // shot: {near,far,focus,power,exposure,filter}. view: the size on screen, so bloom and grain look the same in a larger photo.
  // tune(lens,grade) fills in the race's flare and grade, or returns false without them.
  render(scene,camera,shot,{w,h,view=[w,h],samples=4,steps=48,out=null,look,tune}){
   fit(w,h,samples)
   const auto=R.autoClear,exposure=R.toneMappingExposure
   R.autoClear=true
   try{
    R.setRenderTarget(room);R.render(scene,camera)
    R.autoClear=false
    if(!blurs.has(steps))blurs.set(steps,blur(steps))
    Object.assign(lensU.picture,{value:room.texture});lensU.depth.value=room.depthTexture
    for(const k of ['near','far','focus','power'])lensU[k].value=shot[k]
    lensU.aspect.value=w/h;lensU.tall.value=h
    draw(blurs.get(steps),a)
    const [vw,vh]=view
    if(bloom.vw!==vw||bloom.vh!==vh){bloom.setSize(vw,vh);bloom.vw=vw;bloom.vh=vh}
    ;[bloom.strength,bloom.radius,bloom.threshold]=look?look.bloom:[.55,.4,1.7]
    bloom.render(R,null,a,0,false)
    const full=tune(lens,grade)
    if(full){lens.render(R,b,a);[a,b]=[b,a]}
    R.toneMappingExposure=exposure*2**shot.exposure
    output.renderToScreen=false;output.render(R,b,a);[a,b]=[b,a]
    if(full){grade.render(R,b,a);[a,b]=[b,a]}
    const f=FILTERS[shot.filter]??FILTERS.none
    printU.picture.value=a.texture;printU.flip.value=Number(!!out)
    for(const k of ['sat','contrast','lift','shadow','high'])printU[k].value=f[k]
    draw(print,out)
   }finally{R.toneMappingExposure=exposure;R.autoClear=auto;R.setRenderTarget(null)}
  },
  // Metres along the view to whatever is drawn at this share of the screen, from the last picture.
  depthAt(u,v,near,far){
   if(!room)return null
   const spot=new T.WebGLRenderTarget(1,1,{depthBuffer:false}),byte=new Uint8Array(4)
   probeU.depth.value=room.depthTexture;probeU.spot.value.set(u,v)
   draw(probe,spot);R.readRenderTargetPixels(spot,0,0,1,1,byte);R.setRenderTarget(null);spot.dispose()
   const z=byte[0]/255+byte[1]/255/255+byte[2]/255/65025
   return near*far/(far-z*(far-near))
  },
  buffer:()=>room,
  dispose(){drop();for(const m of [...blurs.values(),print,probe])m.dispose();bloom.dispose();lens.dispose();output.dispose();grade.dispose();quad.dispose()}
 }
}
