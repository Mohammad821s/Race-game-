// Car parks on bare lots: node lots.mjs  -> tools/lots.json {bays:[[x,z,heading,lot]]}. Two rows with an aisle, turned and shifted until most bays fit between houses and things.
// ring.py paints their lines, sites.mjs sets the stops, the sign and the machine.
import fs from 'node:fs'
import {createRequire} from 'node:module'
const sharp=createRequire('D:/Projects/_lod-tools/x.js')('sharp'),Z=JSON.parse(fs.readFileSync('D:/Projects/Race-game-/dist/zone/zone.json','utf8')),W0='D:/Projects/_shibuya/'
const {data:px,info}=await sharp(W0+'base/collide.png').raw().toBuffer({resolveWithObject:true}),C=info.channels,{x:X0,z:Z0,cell:CL,w:RW,h:RH}=Z.raster
const I=(x,z)=>{const i=Math.floor((x-X0)/CL),j=Math.floor((z-Z0)/CL);return i<0||j<0||i>=RW||j>=RH?-1:j*RW+i},gap=(x,z)=>{const k=I(x,z);return k<0?-5:(px[k*C]-80)/12},ground=(x,z)=>{const k=I(x,z);return k<0?9:Math.round(px[k*C+2]/60)}
export const PARKS=[[48,-163,13],[53,-236,13],[188,-356,17],[455,261,17],[396,-342,13],[86,-92,11],[-408,-353,11],[-44,339,12]]
const out=[]
for(const [n,[cx,cz,R]]of PARKS.entries()){let best=[0]
 for(let a=0;a<Math.PI;a+=Math.PI/60){const f=[Math.sin(a),-Math.cos(a)],r=[Math.cos(a),Math.sin(a)]
  for(let du=0;du<2.5;du+=.5)for(let dv=-6;dv<=6;dv+=.5)for(const two of[1,0]){const L=[]
   for(const s of two?[1,-1]:[1])for(let k=-9;k<=9;k++){const u=k*2.5+du,v=dv+(two?s*5.3:0),x=cx+r[0]*u+f[0]*v,z=cz+r[1]*u+f[1]*v;if(Math.hypot(x-cx,z-cz)>R)continue;let ok=true;for(const [p,q]of[[0,0],[1.2,2.5],[-1.2,2.5],[1.2,-2.5],[-1.2,-2.5],[1.2,0],[-1.2,0],[0,s>0?-5:5]]){const X=x+r[0]*p+f[0]*q,Y=z+r[1]*p+f[1]*q;if(gap(X,Y)<.12||ground(X,Y)===0){ok=false;break}}if(ok)L.push([x,z,s>0?a+Math.PI:a])}
   if(L.length>best[0])best=[L.length,L]}}
 if(best[0]>2)for(const [x,z,a]of best[1])out.push([+x.toFixed(2),+z.toFixed(2),+a.toFixed(4),n]);console.log('lot',cx,cz,'bays',best[0])}
fs.writeFileSync(W0+'tools/lots.json',JSON.stringify({bays:out}));console.log('all',out.length)
