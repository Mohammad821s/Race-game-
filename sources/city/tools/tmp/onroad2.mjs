// cells of asphalt that something solid covers now but not in the base picture, in groups
import fs from 'node:fs'
import {createRequire} from 'node:module'
const sharp=createRequire('D:/Projects/_lod-tools/x.js')('sharp'),R=JSON.parse(fs.readFileSync('D:/Projects/Race-game-/dist/zone/zone.json')).raster,K=JSON.parse(fs.readFileSync('D:/Projects/Race-game-/dist/zone/kit.json'))
const rd=async f=>{const {data,info}=await sharp(f).raw().toBuffer({resolveWithObject:true});return [data,info.channels]},[a,C]=await rd('base/collide.png'),[b]=await rd('D:/Projects/Race-game-/dist/zone/collide.png')
const hit=[];for(let j=0;j<R.h;j++)for(let i=0;i<R.w;i++){const k=(j*R.w+i)*C;if(b[k+2]===0&&b[k]<80&&a[k]>=80)hit.push([R.x+(i+.5)*R.cell,R.z+(j+.5)*R.cell,(b[k]-80)/12])}
const g=[];for(const h of hit){const q=g.find(q=>Math.hypot(q.x-h[0],q.z-h[1])<3);if(q){q.n++;q.d=Math.min(q.d,h[2])}else g.push({x:h[0],z:h[1],n:1,d:h[2]})}
console.log('cells',hit.length,'groups',g.length);const by={};for(const q of g){let best=['?',9];for(const id in K)for(const t of K[id]){const d=Math.hypot(t[0]/100-q.x,t[1]/100-q.z);if(d<best[1])best=[id,d]}(by[best[0]]||=[]).push(`${q.x},${q.z} n${q.n} d${q.d.toFixed(1)}`)}
for(const k in by)console.log(k,by[k].length,by[k].slice(0,+process.argv[2]||8).join(' | '))
