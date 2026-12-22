import fs from 'node:fs'
import {createRequire} from 'node:module'
const sharp=createRequire('D:/Projects/_lod-tools/x.js')('sharp'),R=JSON.parse(fs.readFileSync('D:/Projects/Race-game-/dist/zone/zone.json')).raster,[X,Z]=process.argv[2].split(',').map(Number)
for(const f of ['old/dist/zone/collide.png','base/collide.png','D:/Projects/Race-game-/dist/zone/collide.png']){const {data,info}=await sharp(f).raw().toBuffer({resolveWithObject:true}),C=info.channels;console.log(f,C,R.cell);for(let z=Z-4;z<=Z+4;z+=1){let s='';for(let x=X-6;x<=X+6;x+=1){const i=Math.round((x-R.x)/R.cell-.5),j=Math.round((z-R.z)/R.cell-.5),k=(j*R.w+i)*C;s+=((data[k]-80)/12).toFixed(1).padStart(5)+(data[k+2]?'p':'.')}console.log(z,s)}}
