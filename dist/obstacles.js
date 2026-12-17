import * as T from 'three'
import {buildings} from './circuit.js'
import {course} from './tour.js'
import {isCoastal} from './seasons.js'
// What the Photo Mode drone may not fly through: ground, sea, towers, mountains, buildings, stands and cars.
// It only reads the track. The race's own collisions are in circuit.js and know nothing of this file.

// The top of a model, seen from above, on a grid: one number per cell. Built once per model, when the drone first flies.
function roofs(solid){
 if(solid.roof)return solid.roof
 const {parts,width}=solid,box=new T.Box3(),meshes=[]
 for(const {geometry,matrix} of parts){
  if(!geometry.boundingBox)geometry.computeBoundingBox()
  const b=geometry.boundingBox.clone();if(matrix)b.applyMatrix4(matrix)
  box.union(b);meshes.push([geometry,matrix])
 }
 const size=Math.max(box.max.x-box.min.x,box.max.z-box.min.z),n=Math.max(20,Math.min(96,Math.ceil(width/1.2))),cell=size/n
 const nx=Math.max(1,Math.ceil((box.max.x-box.min.x)/cell-1e-6)),nz=Math.max(1,Math.ceil((box.max.z-box.min.z)/cell-1e-6)),top=new Float32Array(nx*nz).fill(-1e9)
 const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3()
 const mark=(x,z,y)=>{const i=Math.min(nx-1,Math.max(0,Math.floor((x-box.min.x)/cell))),j=Math.min(nz-1,Math.max(0,Math.floor((z-box.min.z)/cell))),k=j*nx+i;if(y>top[k])top[k]=y}
 for(const [g,m] of meshes){
  const p=g.attributes.position,idx=g.index,count=idx?idx.count:p.count
  for(let t=0;t<count;t+=3){
   const corner=(v,k)=>{v.fromBufferAttribute(p,idx?idx.getX(t+k):t+k);if(m)v.applyMatrix4(m);mark(v.x,v.z,v.y)}
   corner(a,0);corner(b,1);corner(c,2)
   // A triangle wider than a cell is walked over in steps of half a cell.
   const steps=Math.min(200,Math.ceil(Math.max(Math.hypot(a.x-b.x,a.z-b.z),Math.hypot(b.x-c.x,b.z-c.z),Math.hypot(c.x-a.x,c.z-a.z))/cell*2))
   if(steps<2)continue
   for(let i=0;i<=steps;i++)for(let j=0;j<=steps-i;j++){
    const u=i/steps,v=j/steps,w=1-u-v
    mark(a.x*u+b.x*v+c.x*w,a.z*u+b.z*v+c.z*w,a.y*u+b.y*v+c.y*w)
   }
  }
 }
 return solid.roof={top,nx,nz,cell,x:box.min.x,z:box.min.z,reach:Math.hypot(box.max.x-box.min.x,box.max.z-box.min.z)/2}
}

export function obstacles({solids=[],blocks=[]},cars){
 const coast=isCoastal(course.theme)
 const fixed=[
  ...buildings.map(b=>({x:b.x,z:b.z,a:b.a,w:b.w,h:b.h,bottom:-1,top:b.height})),...blocks,
  // The start banner.
  {x:0,z:-26,a:0,w:14,h:.3,bottom:6.8,top:9.2}
 ]
 const bodies=cars.map(b=>({x:b.x,z:b.z,a:b.a,w:b.w,h:b.h,bottom:-1,top:1.3}))
 const models=solids.map(s=>({roof:roofs(s),mid:s.mid??{x:0,z:0},base:s.base??0,spots:s.spots.map(p=>({...p,sin:Math.sin(p.angle),cos:Math.cos(p.angle)}))}))
 const inside=(b,x,y,z,m)=>{
  if(y>b.top+m||y<b.bottom-m)return false
  const dx=x-b.x,dz=z-b.z,s=Math.sin(b.a),c=Math.cos(b.a)
  return Math.abs(dx*c+dz*s)<b.w+m&&Math.abs(dz*c-dx*s)<b.h+m
 }
 // The lowest the drone may go over bare ground and over water. The swell grows away from the shore.
 const floor=(x,z)=>!coast||x>-24?.3:.75+1.5*Math.min(1,Math.max(0,(-60-x)/80))
 return {
  floor,
  blocked(x,y,z){
   if(y<floor(x,z))return true
   for(const b of fixed)if(inside(b,x,y,z,.7))return true
   for(const b of bodies)if(inside(b,x,y,z,.14))return true
   const m=.7
   for(const {roof,mid,base,spots} of models)for(const s of spots){
    const dx=x-s.x,dz=z-s.z
    if(dx*dx+dz*dz>(roof.reach*s.k+m+30)**2)continue
    const u=(dx*s.cos-dz*s.sin)/s.k+mid.x,v=(dx*s.sin+dz*s.cos)/s.k+mid.z,r=m/s.k
    const i0=Math.max(0,Math.floor((u-r-roof.x)/roof.cell)),i1=Math.min(roof.nx-1,Math.floor((u+r-roof.x)/roof.cell))
    const j0=Math.max(0,Math.floor((v-r-roof.z)/roof.cell)),j1=Math.min(roof.nz-1,Math.floor((v+r-roof.z)/roof.cell))
    for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++)if(y<s.y+(roof.top[j*roof.nx+i]-base)*s.h+m)return true
   }
   return false
  }
 }
}
