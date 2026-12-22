// What kit.mjs stands on: models as plain triangles with ready pictures, cutting down, drawing into the shared picture.
import {NodeIO} from 'file:///D:/Projects/_lod-tools/node_modules/@gltf-transform/core/dist/index.js'
import {ALL_EXTENSIONS} from 'file:///D:/Projects/_lod-tools/node_modules/@gltf-transform/extensions/dist/index.js'
import {MeshoptDecoder,MeshoptSimplifier} from 'file:///D:/Projects/_lod-tools/node_modules/meshoptimizer/index.js'
import {createRequire} from 'node:module'
import fs from 'node:fs'
import {own} from './own.mjs'
const need=createRequire('D:/Projects/_lod-tools/x.js'),sharp=need('sharp');await MeshoptSimplifier.ready
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.decoder':MeshoptDecoder,'draco3d.decoder':await need('draco3dgltf').createDecoderModule()})
export const lin=v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4,enc=v=>v<=.0031308?v*12.92:1.055*Math.min(1,v)**(1/2.4)-.055
const LIN=Float32Array.from({length:256},(_,i)=>lin(i/255))
// a picture with its smaller copies; colours are linear, four numbers a point
export class Pic{
 constructor(data,w,h){this.l=[{d:data,w,h}];while(w>1||h>1){const p=this.l.at(-1),W=Math.max(1,w>>1),H=Math.max(1,h>>1),d=new Float32Array(W*H*4);for(let y=0;y<H;y++)for(let x=0;x<W;x++)for(let c=0;c<4;c++){const X=Math.min(p.w-1,x*2),Y=Math.min(p.h-1,y*2),X1=Math.min(p.w-1,X+1),Y1=Math.min(p.h-1,Y+1);d[(y*W+x)*4+c]=(p.d[(Y*p.w+X)*4+c]+p.d[(Y*p.w+X1)*4+c]+p.d[(Y1*p.w+X)*4+c]+p.d[(Y1*p.w+X1)*4+c])/4}this.l.push({d,w:W,h:H});w=W;h=H}}
 at(u,v,lod=0){const p=this.l[Math.max(0,Math.min(this.l.length-1,Math.round(lod)))],x=(u-Math.floor(u))*p.w-.5,y=(v-Math.floor(v))*p.h-.5,x0=Math.floor(x),y0=Math.floor(y),a=x-x0,b=y-y0,X=(x0+p.w)%p.w,Y=(y0+p.h)%p.h,X1=(X+1)%p.w,Y1=(Y+1)%p.h,o=[0,0,0,0]
  for(let c=0;c<4;c++)o[c]=(p.d[(Y*p.w+X)*4+c]*(1-a)+p.d[(Y*p.w+X1)*4+c]*a)*(1-b)+(p.d[(Y1*p.w+X)*4+c]*(1-a)+p.d[(Y1*p.w+X1)*4+c]*a)*b;return o}
}
// a picture with its smaller copies, 8 bits: for roughness, metal and directions of a car.  to: what turns the places of the colour picture into its own
export class Map8{
 constructor(d,w,h,to=null){this.to=to;this.l=[{d,w,h}];while(w>1||h>1){const p=this.l.at(-1),W=Math.max(1,w>>1),H=Math.max(1,h>>1),o=new Uint8Array(W*H*4);for(let y=0;y<H;y++)for(let x=0;x<W;x++)for(let c=0;c<4;c++){const X=Math.min(p.w-1,x*2),Y=Math.min(p.h-1,y*2),X1=Math.min(p.w-1,X+1),Y1=Math.min(p.h-1,Y+1);o[(y*W+x)*4+c]=(p.d[(Y*p.w+X)*4+c]+p.d[(Y*p.w+X1)*4+c]+p.d[(Y1*p.w+X)*4+c]+p.d[(Y1*p.w+X1)*4+c]+2)>>2}this.l.push({d:o,w:W,h:H});w=W;h=H}}
 at(u,v,lod=0){if(this.to)[u,v]=this.to(u,v);const p=this.l[Math.max(0,Math.min(this.l.length-1,Math.round(lod)))],x=(u-Math.floor(u))*p.w-.5,y=(v-Math.floor(v))*p.h-.5,x0=Math.floor(x),y0=Math.floor(y),a=x-x0,b=y-y0,X=(x0+p.w)%p.w,Y=(y0+p.h)%p.h,X1=(X+1)%p.w,Y1=(Y+1)%p.h,o=[0,0,0,0];for(let c=0;c<4;c++)o[c]=((p.d[(Y*p.w+X)*4+c]*(1-a)+p.d[(Y*p.w+X1)*4+c]*a)*(1-b)+(p.d[(Y1*p.w+X)*4+c]*(1-a)+p.d[(Y1*p.w+X1)*4+c]*a)*b)/255;return o}
}
const trOf=i=>{const t=i?.getExtension?.('KHR_texture_transform');return t?{o:t.getOffset(),r:t.getRotation(),s:t.getScale()}:null},go=(t,u,v)=>{if(!t)return [u,v];const c=Math.cos(t.r),s=Math.sin(t.r),a=u*t.s[0],b=v*t.s[1];return [a*c+b*s+t.o[0],-a*s+b*c+t.o[1]]},back=(t,u,v)=>{if(!t)return [u,v];const c=Math.cos(t.r),s=Math.sin(t.r),x=u-t.o[0],y=v-t.o[1];return [(x*c-y*s)/(t.s[0]||1),(x*s+y*c)/(t.s[1]||1)]},same=(a,b)=>JSON.stringify(a)===JSON.stringify(b)
const raw=async(img,max=1024)=>{const s=sharp(Buffer.from(img)),m=await s.metadata(),k=Math.min(1,max/Math.max(m.width,m.height)),w=Math.max(1,Math.round(m.width*k)),h=Math.max(1,Math.round(m.height*k));const ch=await sharp(Buffer.from(img)).toColourspace('srgb').ensureAlpha().raw().toBuffer({resolveWithObject:true});if(k===1)return {d:ch.data,w,h}
 // colour and mask made smaller apart: together the mask would darken the colour
 const a=await sharp(ch.data,{raw:{width:ch.info.width,height:ch.info.height,channels:4}}).extractChannel(3).resize(w,h,{fit:'fill'}).raw().toBuffer(),c=await sharp(ch.data,{raw:{width:ch.info.width,height:ch.info.height,channels:4}}).removeAlpha().resize(w,h,{fit:'fill'}).raw().toBuffer(),d=Buffer.alloc(w*h*4);for(let i=0;i<w*h;i++){d[i*4]=c[i*3];d[i*4+1]=c[i*3+1];d[i*4+2]=c[i*3+2];d[i*4+3]=a[i]}return {d,w,h}}
const files=new Map()
// a lit sign that stands on the pavement, made from our own sign pictures: sign:V0, sign:S3, sign:P1
async function stand(src){const [,k,i]=src.match(/^sign:([A-Z])(\d+)$/),{SG}=await import('file:///D:/Projects/Race-game-/dist/zone/signs.js'),q=SG[k][+i],cut=f=>sharp('D:/Projects/_shibuya/signs/'+f).removeAlpha().extract({left:q[0],top:q[1],width:q[2],height:q[3]}).raw().toBuffer({resolveWithObject:true}),a=await cut('a.png'),e=await cut('e.png'),n=q[2]*q[3],c=new Float32Array(n*4),g=new Float32Array(n*4);for(let j=0;j<n;j++){for(let v=0;v<3;v++){c[j*4+v]=LIN[a.data[j*3+v]];g[j*4+v]=k==='P'?.8:e.data[j*3]/255}c[j*4+3]=1}
 const base={name:'frame',mode:'OPAQUE',f:[.03,.03,.033,1],e:[0,0,0],es:1,rough:.5,metal:0,pic:null,glow:null},face={name:'face',mode:'OPAQUE',f:[1,1,1,1],e:[1,1,1],es:1,rough:.35,metal:0,pic:new Pic(c,q[2],q[3]),glow:new Pic(g,q[2],q[3])}
 const [W,Hh,D,y0]=k==='V'?[.42,1.55,.2,.08]:k==='S'?[.66,.66,.2,.5]:[.84,1.2,.1,.16],P={face:[[],[],[],[]],frame:[[],[],[],[]]},quad=(o,p,nn,uv)=>{const b=o[0].length/3;for(let j=0;j<4;j++){o[0].push(...p[j]);o[1].push(...nn);o[2].push(...uv[j])}o[3].push(b,b+1,b+2,b,b+2,b+3)},U=[[0,1],[1,1],[1,0],[0,0]]
 const box=(x,y,z,w,h,d,skip)=>{const X=w/2,Z=d/2;if(!skip){quad(P.frame,[[x+X,y,z-Z],[x-X,y,z-Z],[x-X,y+h,z-Z],[x+X,y+h,z-Z]],[0,0,-1],U);quad(P.frame,[[x-X,y,z+Z],[x+X,y,z+Z],[x+X,y+h,z+Z],[x-X,y+h,z+Z]],[0,0,1],U)}quad(P.frame,[[x+X,y,z+Z],[x+X,y,z-Z],[x+X,y+h,z-Z],[x+X,y+h,z+Z]],[1,0,0],U);quad(P.frame,[[x-X,y,z-Z],[x-X,y,z+Z],[x-X,y+h,z+Z],[x-X,y+h,z-Z]],[-1,0,0],U);quad(P.frame,[[x-X,y+h,z+Z],[x+X,y+h,z+Z],[x+X,y+h,z-Z],[x-X,y+h,z-Z]],[0,1,0],U)}
 quad(P.face,[[W/2,y0,-D/2],[-W/2,y0,-D/2],[-W/2,y0+Hh,-D/2],[W/2,y0+Hh,-D/2]],[0,0,-1],U);quad(P.face,[[-W/2,y0,D/2],[W/2,y0,D/2],[W/2,y0+Hh,D/2],[-W/2,y0+Hh,D/2]],[0,0,1],U)
 box(0,y0,0,W,Hh,D,true);if(k==='S'){box(0,.05,0,.09,.45,.09);box(0,0,0,.5,.05,.4)}else box(0,0,0,W+.1,y0,D+.2)
 const part=(name,mat)=>{const [a,b,u,ix]=P[name];return {name,mat,pos:Float32Array.from(a),nor:Float32Array.from(b),uv:Float32Array.from(u),col:new Float32Array(a.length).fill(1),ix:Uint32Array.from(ix)}};const o={parts:[part('face',face),part('frame',base)],src};files.set(src,o);return o}
export async function model(src){if(files.has(src))return files.get(src);if(/^sign:/.test(src))return stand(src);if(/^own:/.test(src)){const o=await own(src,{Pic,lin});files.set(src,o);return o}
 const f=/^car:/.test(src)?`D:/Projects/_shibuya/cars/in/${src.slice(4)}.glb`:/^file:/.test(src)?src.slice(5):/^city:/.test(src)?'D:/Projects/Race-game-/sources/city/'+src.slice(5)+'.glb':/^[a-z]{2}\d+$/.test(src)?`D:/Projects/_shibuya/models/sf/${src}.glb`:`D:/Projects/_shibuya/models/ph/${src}/model.gltf`
 const d=await io.read(f),mats=new Map(),parts=[],BIG=/^(car|file):/.test(src)?model.big||2048:1024,names=q=>{const l=[];for(let p=q;p&&p.getName;p=p.getParentNode?.()){l.unshift(p.getName());if(l.length>12)break}return l.join('/')}
 const mat=async m=>{if(mats.has(m))return mats.get(m);const o={name:m?.getName()||'',mode:m?.getAlphaMode()||'OPAQUE',f:m?m.getBaseColorFactor():[1,1,1,1],e:m?m.getEmissiveFactor():[0,0,0],es:1,rough:m?m.getRoughnessFactor():.7,metal:m?m.getMetallicFactor():0,pic:null,glow:null,cut:m?.getAlphaCutoff?.()??.5,trans:m?.getExtension('KHR_materials_transmission')?.getTransmissionFactor()||0};mats.set(m,o);if(!m)return o
  const st=m.getExtension('KHR_materials_emissive_strength');if(st)o.es=st.getEmissiveStrength()
  const spec=m.getExtension('KHR_materials_pbrSpecularGlossiness');let bt=m.getBaseColorTexture(),bi=m.getBaseColorTextureInfo();if(spec){bt=spec.getDiffuseTexture()||bt;bi=spec.getDiffuseTextureInfo()||bi;o.f=spec.getDiffuseFactor();o.rough=1-spec.getGlossinessFactor();o.metal=0;if(spec.getSpecularGlossinessTexture()){const g=await raw(spec.getSpecularGlossinessTexture().getImage(),64);let s=0;for(let i=3;i<g.d.length;i+=4)s+=g.d[i];o.rough=1-s/(g.d.length/4)/255*spec.getGlossinessFactor()}}
  o.set=bi?.getTexCoord?.()||0;const tr=bi?.getExtension?.('KHR_texture_transform');o.tr=tr?{o:tr.getOffset(),r:tr.getRotation(),s:tr.getScale()}:null
  // for cars: how rough, how much metal and which way, point by point (only when asked for: model.fine)
  if(model.fine){const main=bt?bi:m.getMetallicRoughnessTexture()?m.getMetallicRoughnessTextureInfo():m.getNormalTextureInfo();if(!bt){o.set=main?.getTexCoord?.()||0;o.tr=trOf(main)}const own=async(t,i)=>{if(!t)return null;const q=await raw(t.getImage(),2048),a=o.tr,b=trOf(i);return new Map8(q.d,q.w,q.h,same(a,b)?null:(u,v)=>go(b,...back(a,u,v)))}
   if(!spec)o.mrm=await own(m.getMetallicRoughnessTexture(),m.getMetallicRoughnessTextureInfo());o.mrf=[o.rough,o.metal];o.nrm=await own(m.getNormalTexture(),m.getNormalTextureInfo());o.nup=m.getNormalScale?.()??1}
  const mr=m.getMetallicRoughnessTexture();if(mr){const q=await raw(mr.getImage(),256);let r=0,t=0,n=q.d.length/4;for(let i=0;i<q.d.length;i+=4){r+=q.d[i+1];t+=q.d[i+2]}o.rough*=r/n/255;o.metal*=t/n/255}
  const ao=m.getOcclusionTexture()?await raw(m.getOcclusionTexture().getImage(),1024):null
  if(bt){const q=await raw(bt.getImage(),BIG);o.img=q;const n=q.w*q.h,d=new Float32Array(n*4);for(let y=0;y<q.h;y++)for(let x=0;x<q.w;x++){const i=y*q.w+x,s=ao?ao.d[(Math.floor(y*ao.h/q.h)*ao.w+Math.floor(x*ao.w/q.w))*4]/255*.55+.45:1;for(let c=0;c<3;c++)d[i*4+c]=LIN[q.d[i*4+c]]*o.f[c]*s;d[i*4+3]=q.d[i*4+3]/255*o.f[3]}o.pic=new Pic(d,q.w,q.h)}
  const et=m.getEmissiveTexture();if(et&&Math.max(...o.e)>0){const q=await raw(et.getImage()),n=q.w*q.h,d=new Float32Array(n*4);for(let i=0;i<n;i++)for(let c=0;c<3;c++)d[i*4+c]=LIN[q.d[i*4+c]]*o.e[c];o.glow=new Pic(d,q.w,q.h)}
  return o}
 for(const q of d.getRoot().listNodes()){const m=q.getMesh();if(!m)continue;const M=q.getWorldMatrix(),flip=M[0]*(M[5]*M[10]-M[6]*M[9])-M[4]*(M[1]*M[10]-M[2]*M[9])+M[8]*(M[1]*M[6]-M[2]*M[5])<0
  for(const p of m.listPrimitives()){if(p.getMode()!==4)continue;const P=p.getAttribute('POSITION'),N=p.getAttribute('NORMAL'),mt=await mat(p.getMaterial()),U=p.getAttribute('TEXCOORD_'+(mt.set||0))||p.getAttribute('TEXCOORD_0'),C=p.getAttribute('COLOR_0'),n=P.getCount(),pos=new Float32Array(n*3),nor=new Float32Array(n*3),uv=new Float32Array(n*2),col=new Float32Array(n*3).fill(1),e=[0,0,0,0]
   for(let i=0;i<n;i++){P.getElement(i,e);pos[i*3]=M[0]*e[0]+M[4]*e[1]+M[8]*e[2]+M[12];pos[i*3+1]=M[1]*e[0]+M[5]*e[1]+M[9]*e[2]+M[13];pos[i*3+2]=M[2]*e[0]+M[6]*e[1]+M[10]*e[2]+M[14]
    if(N){N.getElement(i,e);const x=M[0]*e[0]+M[4]*e[1]+M[8]*e[2],y=M[1]*e[0]+M[5]*e[1]+M[9]*e[2],z=M[2]*e[0]+M[6]*e[1]+M[10]*e[2],l=Math.hypot(x,y,z)||1;nor.set([x/l,y/l,z/l],i*3)}
    if(U){U.getElement(i,e);let [u,v]=e;if(mt.tr){const t=mt.tr,c=Math.cos(t.r),s=Math.sin(t.r),a=u*t.s[0],b=v*t.s[1];u=a*c+b*s+t.o[0];v=-a*s+b*c+t.o[1]}uv[i*2]=u;uv[i*2+1]=v}
    if(C){C.getElement(i,e);col.set(e.slice(0,3),i*3)}}
   const ix=p.getIndices()?Uint32Array.from(p.getIndices().getArray()):Uint32Array.from({length:n},(_,i)=>i);if(flip)for(let i=0;i<ix.length;i+=3){const t=ix[i+1];ix[i+1]=ix[i+2];ix[i+2]=t}
   if(!N){for(let i=0;i<ix.length;i+=3){const [a,b,c]=[ix[i]*3,ix[i+1]*3,ix[i+2]*3],u=[pos[b]-pos[a],pos[b+1]-pos[a+1],pos[b+2]-pos[a+2]],v=[pos[c]-pos[a],pos[c+1]-pos[a+1],pos[c+2]-pos[a+2]],w=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];for(const k of[a,b,c])for(let q=0;q<3;q++)nor[k+q]+=w[q]}for(let i=0;i<n;i++){const l=Math.hypot(nor[i*3],nor[i*3+1],nor[i*3+2])||1;for(let q=0;q<3;q++)nor[i*3+q]/=l}}
   parts.push({name:q.getName(),path:names(q)+'/'+(m.getName()||''),mat:mt,pos,nor,uv,col,ix})}}
 const o={parts,src};files.set(src,o);return o}
// ---- one mesh out of parts: {pos,nor,uv,col,mat[],ix}
export function weld(parts,mats){
 const key=new Map(),out={pos:[],nor:[],uv:[],col:[],m:[],ix:[]}
 for(const p of parts){let mi=mats.indexOf(p.mat);if(mi<0)mi=mats.push(p.mat)-1;const textured=!!(p.mat.pic||p.mat.glow),map=new Uint32Array(p.pos.length/3)
  for(let i=0;i<map.length;i++){const P=p.pos.subarray(i*3,i*3+3),N=p.nor.subarray(i*3,i*3+3),U=textured?p.uv.subarray(i*2,i*2+2):[0,0],C=p.col.subarray(i*3,i*3+3),k=mi+'|'+P[0].toFixed(4)+','+P[1].toFixed(4)+','+P[2].toFixed(4)+'|'+N[0].toFixed(1)+','+N[1].toFixed(1)+','+N[2].toFixed(1)+'|'+U[0].toFixed(4)+','+U[1].toFixed(4)+'|'+C[0].toFixed(2)+C[1].toFixed(2)+C[2].toFixed(2);let j=key.get(k)
   if(j===undefined){j=out.m.length;key.set(k,j);out.pos.push(...P);out.nor.push(...N);out.uv.push(...U);out.col.push(...C);out.m.push(mi)}map[i]=j}
  for(let i=0;i<p.ix.length;i+=3){const a=map[p.ix[i]],b=map[p.ix[i+1]],c=map[p.ix[i+2]];if(a!==b&&b!==c&&a!==c)out.ix.push(a,b,c)}}
 return {pos:Float32Array.from(out.pos),nor:Float32Array.from(out.nor),uv:Float32Array.from(out.uv),col:Float32Array.from(out.col),m:Uint16Array.from(out.m),ix:Uint32Array.from(out.ix)}}
const pick=(a,n,map,N)=>{const o=new a.constructor(N*n);for(let i=0;i<map.length;i++)if(map[i]>=0)for(let k=0;k<n;k++)o[map[i]*n+k]=a[i*n+k];return o}
export function compact(M,sizes){const map=new Int32Array(M.pos.length/3).fill(-1);let n=0;const ix=M.ix.map(i=>map[i]<0?(map[i]=n++):map[i]);const o={ix};for(const k in sizes)o[k]=pick(M[k],sizes[k],map,n);return o}
export const count=M=>M.ix.length/3
// cut a mesh down to about n triangles; attrs: [array, numbers a point, weight]
export function cut(M,sizes,n,attrs,{loose=false,max=.25,whole=false}={}){
 if(count(M)<=n*1.1)return M
 const N=M.pos.length/3,w=attrs.reduce((s,a)=>s+a[1],0),A=new Float32Array(N*w),W=[];let o=0;for(const [a,k,g]of attrs){for(let i=0;i<N;i++)for(let c=0;c<k;c++)A[i*w+o+c]=a[i*k+c];for(let c=0;c<k;c++)W.push(g);o+=k}
 let best=M.ix,err=0
 const go=(flags,list)=>{for(const e of list){if(best.length/3<=n*1.12)return;const [ix,er]=MeshoptSimplifier.simplifyWithAttributes(best,M.pos,3,A,w,W,null,Math.max(6,Math.floor(n)*3),e,flags);if(ix.length&&ix.length<best.length){best=ix;err=er}}}
 go([],[.004,.01,.02,.04,...whole?[.08,.15,.3]:[]].filter(e=>e<=max));if(!whole)go(['Prune'],[.02,.05,.1,.2,.4].filter(e=>e<=max));if(loose)go(['Prune','Permissive'],[.1,.25,.6,1])
 if(loose&&best.length/3>n*1.3){const [ix]=MeshoptSimplifier.simplifySloppy(best,M.pos,3,null,Math.floor(n)*3,1);if(ix.length)best=ix}
 return compact({...M,ix:best},sizes)}
// ---- drawing: every point of the shared picture that a triangle covers; f(x,y,a,b,c,inside)
export function tri(W,H,p,q,r,grow,f){const x0=Math.max(0,Math.floor(Math.min(p[0],q[0],r[0])-grow)),x1=Math.min(W-1,Math.ceil(Math.max(p[0],q[0],r[0])+grow)),y0=Math.max(0,Math.floor(Math.min(p[1],q[1],r[1])-grow)),y1=Math.min(H-1,Math.ceil(Math.max(p[1],q[1],r[1])+grow)),D=(q[0]-p[0])*(r[1]-p[1])-(r[0]-p[0])*(q[1]-p[1]);if(Math.abs(D)<1e-7)return
 const h=(a,b)=>Math.abs(D)/Math.max(1e-6,Math.hypot(b[0]-a[0],b[1]-a[1])),ha=h(q,r),hb=h(r,p),hc=h(p,q)   // how many points one weight unit is across
 for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){const X=x+.5,Y=y+.5,a=((q[0]-X)*(r[1]-Y)-(r[0]-X)*(q[1]-Y))/D,b=((r[0]-X)*(p[1]-Y)-(p[0]-X)*(r[1]-Y))/D,c=1-a-b;if(a*ha>-grow&&b*hb>-grow&&c*hc>-grow){const inside=a>=0&&b>=0&&c>=0;let A=Math.max(0,a),B=Math.max(0,b),C=Math.max(0,c);const s=A+B+C;f(x,y,A/s,B/s,C/s,inside,a,b,c)}}}
// holes of a picture filled from what is round them, so that small copies stay clean.  c: rgb linear, m: 0 empty 1 drawn
export function fill(c,m,W,H){if(W<2||H<2)return;const w=W>>1,h=H>>1,d=new Float32Array(w*h*3),n=new Float32Array(w*h);let any=false
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){let s=0,o=y*w+x;for(const i of[(y*2)*W+x*2,(y*2)*W+x*2+1,(y*2+1)*W+x*2,(y*2+1)*W+x*2+1])if(m[i]){s++;for(let k=0;k<3;k++)d[o*3+k]+=c[i*3+k]}if(s){for(let k=0;k<3;k++)d[o*3+k]/=s;n[o]=1}else any=true}
 if(any)fill(d,n,w,h);for(let y=0;y<H;y++)for(let x=0;x<W;x++){const i=y*W+x;if(m[i])continue;const o=Math.min(h-1,y>>1)*w+Math.min(w-1,x>>1);for(let k=0;k<3;k++)c[i*3+k]=d[o*3+k]}m.fill(1)}
export {sharp,io,fs}
