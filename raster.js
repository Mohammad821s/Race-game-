// Software fallback for devices without WebGL 2. Rasterize the same full-detail mesh.
import {day} from './mode.js'
import * as T from 'three'
// A packed picture, unpacked for this renderer (packed.js), as something a canvas can draw.
function flat(map){
 const p=map.mipmaps?.[0]?.data;if(!p)return map.image
 const {width,height}=map.mipmaps[0],c=document.createElement('canvas');c.width=width;c.height=height
 c.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(p.buffer,p.byteOffset,width*height*4),width,height),0,0);return c
}
export function bake(obj){
 obj.updateMatrixWorld(true)
 let chunks=[],maps=new Map()
 obj.traverse(o=>{
  if(!o.isMesh||!o.visible)return
  const g=o.geometry,{position:p,normal:n,uv}=g.attributes,v=new T.Vector3(),N=new T.Matrix3().getNormalMatrix(o.matrixWorld)
  const data=new Float32Array(p.count*8),screen=new Float32Array(p.count*3)
  for(let i=0;i<p.count;i++){
   v.fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld).toArray(data,i*8)
   if(n)v.fromBufferAttribute(n,i).applyNormalMatrix(N).toArray(data,i*8+3)
   if(uv){data[i*8+6]=uv.getX(i);data[i*8+7]=uv.getY(i)}
  }
  const map=o.material.map
  if(map&&map.image?.width>1&&!maps.has(map)){
   let c=document.createElement('canvas'),x=c.getContext('2d',{willReadFrequently:true})
   c.width=Math.min(1024,map.image.width);c.height=Math.min(1024,map.image.height);x.drawImage(flat(map),0,0,c.width,c.height)
   maps.set(map,x.getImageData(0,0,c.width,c.height))
  }
  chunks.push({data,screen,idx:g.index?.array||Array.from({length:p.count},(_,j)=>j),o})
 })
 return function render(angle,w,h,elev=.235){
  const out=new Uint8ClampedArray(w*h*4),zbuf=new Float32Array(w*h),s=Math.sin(angle),c=Math.cos(angle),se=Math.sin(elev),ce=Math.cos(elev)
  const f=Math.min(w/5.95,h/2.94)*10
  for(let {data:a,screen:b,idx,o} of chunks){
   const m=o.material,tex=maps.get(m.map),color=m.color,metal=m.metalness||0
   if(m.opacity<.06)continue
   for(let j=0,i=0;j<a.length;j+=8,i+=3){
    const u=a[j]*s+a[j+2]*c,y=a[j+1]-.74,z=1/(10-u*ce-y*se)
    b[i]=w/2+(a[j]*c-a[j+2]*s)*f*z;b[i+1]=h/2-(y*ce-u*se)*f*z;b[i+2]=z
   }
   const glass=/glass|windscreen|window/i.test(m.name)&&!/(light|lamp|brake|red)/i.test(m.name)
   const r=glass?23:255*Math.sqrt(color.r),g=glass?29:255*Math.sqrt(color.g),bl=glass?43:255*Math.sqrt(color.b)
   for(let t=0;t<idx.length;t+=3){
    let i=idx[t]*3,j=idx[t+1]*3,k=idx[t+2]*3
    const x=b[i],y=b[i+1],ax=b[j]-x,ay=b[j+1]-y,bx=b[k]-x,by=b[k+1]-y,det=ax*by-ay*bx
    if(!det)continue
    const x0=Math.max(0,Math.ceil(Math.min(x,b[j],b[k]))),x1=Math.min(w-1,Math.floor(Math.max(x,b[j],b[k])))
    const y0=Math.max(0,Math.ceil(Math.min(y,b[j+1],b[k+1]))),y1=Math.min(h-1,Math.floor(Math.max(y,b[j+1],b[k+1])))
    const l=idx[t]*8,q=idx[t+1]*8,p=idx[t+2]*8
    for(let Y=y0;Y<=y1;Y++)for(let X=x0;X<=x1;X++){
     const u=((X-x)*by-(Y-y)*bx)/det,v=(ax*(Y-y)-ay*(X-x))/det,e=1-u-v
     if(u<0||v<0||e<0)continue
     const z=e*b[i+2]+u*b[j+2]+v*b[k+2],at=Y*w+X
     if(z<=zbuf[at])continue
     zbuf[at]=z
     let nx=a[l+3]*e+a[q+3]*u+a[p+3]*v,ny=a[l+4]*e+a[q+4]*u+a[p+4]*v,nz=a[l+5]*e+a[q+5]*u+a[p+5]*v
     let side=nx*c-nz*s,dot=Math.abs((nx*s+nz*c)*ce+ny*se),ry=2*ny*dot-se
     let light=.59+.43*ny+.29*side+.22*dot,shine=(.2+metal*.4+.7*(1-dot)**3)*(ry>0?80+85*ry:15)
     shine+=Math.max(0,1-Math.abs(ry-.52)*10)*75*(1-m.roughness*.83)
     if(glass)shine*=.48;
     if(m.isMeshPhysicalMaterial){
      const fres=Math.pow(1-Math.min(1,dot),3)
      light=(.53+.31*ny+.28*side+.1*dot)*(day?1.08:.94)
      shine=6+17*Math.max(0,ry)+fres*57+Math.max(0,1-Math.abs(ry-.49)*8)*49+Math.max(0,1-Math.abs(ry-.16)*24)*26
     }else{light*=day?.89:.76;shine*=.76}
     let R=r,G=g,B=bl
     if(tex){
      let U=e*a[l+6]+u*a[q+6]+v*a[p+6],V=e*a[l+7]+u*a[q+7]+v*a[p+7]
      const n=(Math.floor((V-Math.floor(V))*tex.height)*tex.width+Math.floor((U-Math.floor(U))*tex.width))*4
      R*=tex.data[n]/255;G*=tex.data[n+1]/255;B*=tex.data[n+2]/255
     }
     const A=at*4
     out[A]=R*light+shine;out[A+1]=G*light+shine*.96;out[A+2]=B*light+shine*1.08;out[A+3]=255
    }
   }
  }
  return out
 }
}
