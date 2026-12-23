// What a car may drive on, and what stops it. One picture answers both in constant time: red is the distance to the
// nearest solid thing (half metre cells), blue the kind of ground.
import {zoneData} from './data.js'
import {terrain} from './tokyo-build.js'
let land=null
export const height=(x,z)=>land?land(x,z):0
export const zone={on:false,hits:0}
let dist,kind,box,loading=null
export const loadZone=()=>loading||=load().catch(e=>{loading=null;throw e})   // read once, kept
async function load(){
 const z=await zoneData(),i=await createImageBitmap(await (await fetch('zone/collide.png')).blob(),{colorSpaceConversion:'none'}),c=new OffscreenCanvas(i.width,i.height),g=c.getContext('2d',{willReadFrequently:true});g.drawImage(i,0,0)
 const d=g.getImageData(0,0,i.width,i.height).data,n=i.width*i.height;dist=new Uint8Array(n);kind=new Uint8Array(n)
 for(let k=0;k<n;k++){dist[k]=d[k*4];kind[k]=Math.round(d[k*4+2]/60)}
 box=z.raster;land=terrain(z.terrain);zone.ready=true
}
export function gap(x,z){
 const u=(x-box.x)/box.cell-.5,v=(z-box.z)/box.cell-.5,i=Math.floor(u),j=Math.floor(v)
 if(i<0||j<0||i>=box.w-1||j>=box.h-1)return -5
 const a=u-i,b=v-j,k=j*box.w+i;return ((dist[k]*(1-a)+dist[k+1]*a)*(1-b)+(dist[k+box.w]*(1-a)+dist[k+box.w+1]*a)*b-80)/12
}
export function ground(x,z){if(!box)return 0;const i=Math.floor((x-box.x)/box.cell),j=Math.floor((z-box.z)/box.cell);return i<0||j<0||i>=box.w||j>=box.h?1:kind[j*box.w+i]}
const HEIGHT=[0,.13,.16,.12]
export const kerb=(x,z)=>HEIGHT[ground(x,z)]
// The body rides over a kerb softly.
export const ride=(x,z,a)=>{if(!box)return 0;const s=Math.sin(a),c=Math.cos(a);let h=0;for(const d of[-1.7,-1,-.3,.3,1,1.7])h+=HEIGHT[ground(x+s*d,z-c*d)];return h/6}
export function contact(b){
 const s=Math.sin(b.a),c=Math.cos(b.a),w=b.w*.92,h=b.h*.95
 for(let round=0;round<3;round++){
  let worst=0,px=0,pz=0
  for(const [u,v] of[[w,h],[-w,h],[w,-h],[-w,-h],[0,h],[0,-h],[w,0],[-w,0],[w,h/2],[-w,h/2],[w,-h/2],[-w,-h/2]]){const x=b.x+c*u+s*v,z=b.z+s*u-c*v,g=gap(x,z);if(g<worst){worst=g;px=x;pz=z}}
  if(worst>=-.02)return
  const e=.6;let nx=gap(px+e,pz)-gap(px-e,pz),nz=gap(px,pz+e)-gap(px,pz-e),l=Math.hypot(nx,nz);if(l<1e-3){nx=b.x-px;nz=b.z-pz;l=Math.hypot(nx,nz)||1}nx/=l;nz/=l
  b.x-=nx*worst;b.z-=nz*worst
  const into=-(b.vx*nx+b.vz*nz)
  if(into>0){b.vx+=nx*into*1.18;b.vz+=nz*into*1.18
   if(into>2){b.walls=(b.walls||0)+1;b.hit=.23;b.vx*=.985;b.vz*=.985;zone.hits++}
   if(into>7)b.loose=Math.max(b.loose||0,Math.min(.6,into*.035))
   const rx=px-b.x,rz=pz-b.z;b.yaw+=Math.max(-.6,Math.min(.6,(rx*nz-rz*nx)*into*.02));b.v=b.vx*s-b.vz*c}
 }
}
