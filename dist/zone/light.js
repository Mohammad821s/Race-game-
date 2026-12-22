// The light of the town, worked out beforehand (tools: light.mjs): how much sky every place sees, from which side, what comes back of the sun
// from walls and streets, and at night the glow of every sign and shop. One picture in space (4 m, 20 heights over the ground), read by every material of the town.
import * as T from 'three'
export const LV=20,COLS=5
export const G={skyVol:{value:null},extVol:{value:null},footMap:{value:null},stoneMap:{value:null},volBox:{value:new T.Vector4()},footBox:{value:new T.Vector4()},extGain:{value:new T.Vector3()},zLamps:{value:new T.Vector3()},cityHaze:{value:new T.Vector4(0,0,0,0)},hazeDir:{value:new T.Vector3(0,1,0)},skyAll:{value:null}}
// The sky as rough things see it: the most blurred step of the scene's own light, laid out flat on 32 x 32 points (a sphere folded to a square). One look at it stands in for a long way through three's packed cube.
// What a material of the town reads goes with it: whoever clears a scene throws away the pictures it finds on the materials.
export function owns(m,pics){for(const k in pics)Object.defineProperty(m,'town_'+k,{enumerable:true,configurable:true,get:()=>pics[k]?.isTexture?pics[k]:pics[k]?.value});return m}
let disc=null
export function skyPicture(R,env){
 if(!env)return
 disc||=(()=>{const t=new T.WebGLRenderTarget(32,32,{type:T.HalfFloatType,depthBuffer:false,generateMipmaps:false}),m=new T.ShaderMaterial({uniforms:{envMap:{value:null}},vertexShader:'varying vec2 at;void main(){at=uv*2.-1.;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:`uniform sampler2D envMap;varying vec2 at;
  #include <cube_uv_reflection_fragment>
  void main(){vec3 d=vec3(at.x,1.-abs(at.x)-abs(at.y),at.y);if(d.y<0.)d.xz=(1.-abs(d.zx))*vec2(d.x>=0.?1.:-1.,d.z>=0.?1.:-1.);gl_FragColor=vec4(textureCubeUV(envMap,normalize(d),1.).rgb,1.);}`,depthTest:false,depthWrite:false,toneMapped:false}),S=new T.Scene();S.add(Object.assign(new T.Mesh(new T.PlaneGeometry(2,2),m),{frustumCulled:false}));return {t,m,S,C:new T.Camera()}})()
 const was=R.getRenderTarget(),auto=R.autoClear;disc.m.envMap=env;disc.m.uniforms.envMap.value=env;R.setRenderTarget(disc.t);R.autoClear=true;R.render(disc.S,disc.C);R.setRenderTarget(was);R.autoClear=auto;G.skyAll.value=disc.t.texture
}
// What keeps the rain off, 1 m a point: 0 open ground, else how high the roof or deck over it lies (tools: cover.mjs). Fetched with the first rain.
export const cover={value:Object.assign(new T.DataTexture(new Uint8Array(4),1,1),{needsUpdate:true})}
let asked=false
export function coverMap(){if(asked)return;asked=true;pixels('cover.webp').then(({data,width,height})=>{const o=new Uint8Array(width*height);for(let i=0;i<o.length;i++)o[i]=data[i*4]
 cover.value=Object.assign(new T.DataTexture(o,width,height,T.RedFormat),{unpackAlignment:1,needsUpdate:true})}).catch(()=>{asked=false})}
const V={x:-621.5,z:-398.1,w:311,h:200,cell:4,gw:1243,gh:796}
export async function pixels(name){const r=await fetch('zone/'+name);if(!r.ok)throw Error(name+' '+r.status);const b=await createImageBitmap(await r.blob(),{colorSpaceConversion:'none',premultiplyAlpha:'none'}),c=document.createElement('canvas');c.width=b.width;c.height=b.height;const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(b,0,0);const d=g.getImageData(0,0,b.width,b.height);b.close();return d}
function volume(data,n,format){const t=new T.Data3DTexture(data,V.w,V.h,LV);Object.assign(t,{format,type:T.UnsignedByteType,minFilter:T.LinearFilter,magFilter:T.LinearFilter,unpackAlignment:1,generateMipmaps:false});t.needsUpdate=true;t.userData={bytes:data.length};return t}
// slices lie side by side, five to a row
const each=(W,f)=>{for(let l=0,o=0;l<LV;l++)for(let z=0;z<V.h;z++){let s=((Math.floor(l/COLS)*V.h+z)*W+(l%COLS)*V.w)*4;for(let x=0;x<V.w;x++,s+=4,o++)f(o,s)}}
// kind: day, sunset or night
export async function townLight(kind){
 const [a,b,f,s,n]=await Promise.all([pixels('light_a.webp'),pixels('light_b.webp'),pixels('foot.webp'),pixels('stone.webp'),kind==='night'?pixels('light_n.webp'):null]),N=V.w*V.h*LV,sky=new Uint8Array(N*4)
 each(a.width,(o,s)=>{sky[o*4]=a.data[s];sky[o*4+1]=a.data[s+1];sky[o*4+2]=a.data[s+2];sky[o*4+3]=b.data[s]})
 let ext;if(n){ext=new Uint8Array(N*4);each(n.width,(o,s)=>{ext[o*4]=n.data[s];ext[o*4+1]=n.data[s+1];ext[o*4+2]=n.data[s+2];ext[o*4+3]=255})}else{const c=kind==='sunset'?2:1;ext=new Uint8Array(N);each(b.width,(o,s)=>{ext[o]=b.data[s+c]})}
 for(const k of['skyVol','extVol','footMap','stoneMap'])G[k].value?.dispose()
 G.skyVol.value=volume(sky,4,T.RGBAFormat);G.extVol.value=volume(ext,n?4:1,n?T.RGBAFormat:T.RedFormat)
 const foot=new T.DataTexture(new Uint8Array(f.data.buffer),f.width,f.height);Object.assign(foot,{minFilter:T.LinearFilter,magFilter:T.LinearFilter});foot.needsUpdate=true;G.footMap.value=foot
 const stone=new T.DataTexture(new Uint8Array(s.data.buffer),s.width,s.height);Object.assign(stone,{minFilter:T.LinearFilter,magFilter:T.LinearFilter});stone.needsUpdate=true;G.stoneMap.value=stone   // distance to the edge of a square or car park, its paving, the paving of the pavements
 G.volBox.value.set(V.x,V.z,1/(V.w*V.cell),1/(V.h*V.cell));G.footBox.value.set(V.x,V.z,1/V.gw,1/V.gh)
 G.extGain.value.set(...(n?[1.75,1.6,1.6]:[1,0,0]));G.zLamps.value.set(1,.9,.74).multiplyScalar(n?.3:2.7)
 return {sky,ext,foot:f,bytes:N*4+ext.length+f.data.length*2,night:!!n}
}
// ---- what the shaders share.  zoneOpen: share of the sky a face sees; zoneBack: what comes back from the town (sun by day, signs by night); zoneMirror: what a shiny thing shows
export const LIGHT=`
uniform sampler2D skyAll;uniform highp sampler3D skyVol,extVol;uniform sampler2D footMap;uniform vec4 volBox,footBox,cityHaze;uniform vec3 extGain,hazeDir,zLamps;
vec4 zSky4;vec3 zExt;vec3 zSide;
float zoneFoot(vec2 p){return texture2D(footMap,(p-footBox.xy)*footBox.zw).g*30.-9.;}
void zoneRead(vec3 p){float h=max(p.y-zoneFoot(p.xz),-.9);vec3 q=vec3((p.xz-volBox.xy)*volBox.zw,log2(1.+(h+1.)*.125)/4.95);zSky4=texture(skyVol,q);zExt=texture(extVol,q).rgb;
 // past the edge of the baked light nothing is known: the usual street there, more open the higher
 vec2 e=abs(q.xy-.5);float past=smoothstep(.485,.497,max(e.x,e.y));if(past>0.){float up=clamp(h/26.,0.,1.);zSky4=mix(zSky4,vec4(mix(.36,.5,up),.5,.5,mix(.67,.75,up)),past);zExt=mix(zExt,extGain.y>0.?vec3(.16,.15,.17)*(1.-up):vec3(.42),past);}
 zSide=(zSky4.gab*2.-1.)*1.5;}
float zoneOpen(vec3 n){return clamp(zSky4.r+dot(zSide,n)*.6667,0.,1.);}        // share of its half of the world that is sky
float zoneClear(vec3 d){return clamp(zSky4.r+dot(zSide,d),0.,1.);}             // is there sky in this direction
float zoneLamp(float open){return 1.-smoothstep(.0,.13,open);}                 // under decks and in passages lamps burn all day
// a lamp close by must not burn out what stands under it: the strongest light is pressed together, as a film does
vec3 zoneBack(vec3 sun){if(extGain.y>0.){vec3 e=zExt*zExt*extGain*1.12;return e/(1.+max(e.r,max(e.g,e.b))*.62);}return vec3(zExt.r*zExt.r*.625)*sun*extGain.x;}
// the sky where it is open in that direction, else the walls of the town in the light that falls on them (at night the signs on that side)
vec3 zoneMirror(vec3 p,vec3 d,vec3 sky,vec3 e){float seen=smoothstep(.2,.58,zoneClear(d));vec3 town=e*.16;if(extGain.y>0.){vec3 q=p+d*vec3(9.,4.,9.);float h=max(q.y-zoneFoot(q.xz),0.);vec3 n=texture(extVol,vec3((q.xz-volBox.xy)*volBox.zw,log2(1.+(h+1.)*.125)/4.95)).rgb;town+=n*n*.5;}return mix(town,sky,seen);}
`
