// Takes the ground out of the cloudy sky photos (Poly Haven, CC0) in dist/tour: trees in overcast_soil, hills in
// quarry_cloudy, the castle and its angel in castel_st_angelo_roof. Their places are filled with clouds of the same
// photo from the same height above the horizon, so perspective stays right and the sea can meet a clean horizon.
//   node scripts/clean-skies.mjs <folder with the untouched .hdr files>
// Always start from the untouched files (git show bbc43b3:dist/tour/<name>.hdr), never from a cleaned one.
import fs from 'node:fs'
import path from 'node:path'
import * as T from 'three'
import {HDRLoader} from '../dist/HDRLoader.js'
const from=process.argv[2],out=new URL('../dist/tour/',import.meta.url)
function read(name){
 const b=fs.readFileSync(path.join(from,name+'.hdr')),l=new HDRLoader();l.setDataType(T.FloatType)
 const {width:w,height:h,data}=l.parse(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength)),n=data.length/(w*h)
 const px=new Float32Array(w*h*3);for(let i=0;i<w*h;i++)for(let c=0;c<3;c++)px[i*3+c]=data[i*n+c]
 return {w,h,px}
}
// Radiance RGBE, run length coded.
function write(name,{w,h,px}){
 const parts=[Buffer.from(`#?RADIANCE\nFORMAT=32-bit_rle_rgbe\n\n-Y ${h} +X ${w}\n`)]
 for(let y=0;y<h;y++){
  const row=[new Uint8Array(w),new Uint8Array(w),new Uint8Array(w),new Uint8Array(w)]
  for(let x=0;x<w;x++){
   const i=(y*w+x)*3,m=Math.max(px[i],px[i+1],px[i+2]);if(m<1e-32)continue
   const e=Math.ceil(Math.log2(m)+1e-9),s=256/2**e
   for(let c=0;c<3;c++)row[c][x]=Math.min(255,px[i+c]*s);row[3][x]=e+128
  }
  const line=[2,2,w>>8,w&255]
  for(const r of row)for(let x=0;x<w;){
   let run=1;while(x+run<w&&run<127&&r[x+run]===r[x])run++
   if(run>3){line.push(128+run,r[x]);x+=run;continue}
   let n=0;const at=x
   while(x<w&&n<128){let k=1;while(x+k<w&&k<4&&r[x+k]===r[x])k++;if(k>3)break;x++;n++}
   line.push(n,...r.subarray(at,at+n))
  }
  parts.push(Buffer.from(line))
 }
 fs.writeFileSync(new URL(name+'.hdr',out),Buffer.concat(parts))
}
const smooth=(a,b,x)=>{x=Math.max(0,Math.min(1,(x-a)/(b-a)));return x*x*(3-2*x)}
// spans: [from, to, top] in turns and degrees, what stands in front of the sky there. Each is filled with its own
// surroundings mirrored at both edges, melting into each other in the middle.
function clean({w,h,px},spans,floor){
 const src=px.slice(),half=h>>1,hazy=new Float32Array(w*3)
 const get=(u,y,c)=>src[(y*w+((Math.round(u*w-.5)%w)+w)%w)*3+c]
 for(const [a,b,top] of spans){
  const mid=(a+b)/2,soft=(b-a)*.22
  for(let y=0;y<half;y++){
   const el=(.5-(y+.5)/h)*180,up=1-smooth(top,top+4,el);if(!up)continue
   for(let x=Math.floor((a-.03)*w);x<(b+.03)*w;x++){
    const u=(x+.5)/w,k=up*smooth(a-.03,a,u)*(1-smooth(b,b+.03,u)),side=smooth(mid-soft,mid+soft,u)
    for(let c=0;c<3;c++){const i=(y*w+((x%w)+w)%w)*3+c;px[i]=px[i]*(1-k)+(get(2*a-.06-u,y,c)*(1-side)+get(2*b+.06-u,y,c)*side)*k}
   }
  }
 }
 // The last degrees hold far ground all the way round: let the clean band above run down and grow smooth.
 const y0=Math.floor((.5-floor/180)*h),band=Math.round(h*.02),blur=Math.round(w*.03)
 for(let c=0;c<3;c++)for(let x=0;x<w;x++){
  let s=0,n=0;for(let y=y0-band;y<=y0;y+=2)for(let k=-blur;k<=blur;k+=3){s+=px[(y*w+(x+k+w)%w)*3+c];n++}
  hazy[x*3+c]=s/n
 }
 for(let y=y0-band*2;y<h;y++){
  const k=smooth(y0-band*2,y0,y)
  for(let x=0;x<w;x++)for(let c=0;c<3;c++){const i=(y*w+x)*3+c;px[i]=px[i]*(1-k)+hazy[x*3+c]*k}
 }
}
const jobs={
 overcast_soil:[[[-.125,.37,12]],1.6],
 quarry_cloudy:[[[-.02,.31,14]],5.5],
 castel_st_angelo_roof:[[[.45,.545,58],[.39,.61,31]],2]
}
for(const [name,[spans,floor]] of Object.entries(jobs)){const p=read(name);clean(p,spans,floor);write(name,p);console.log(name,p.w,p.h,fs.statSync(new URL(name+'.hdr',out)).size)}
