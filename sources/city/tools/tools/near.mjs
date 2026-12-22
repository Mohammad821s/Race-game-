// node tools/near.mjs x,z,r ...   which things of the kit stand there
import fs from 'node:fs'
const K=JSON.parse(fs.readFileSync('D:/Projects/Race-game-/dist/zone/kit.json'))
for(const a of process.argv.slice(2)){const [x,z,r=6]=a.split(',').map(Number),o=[];for(const id in K)for(const q of K[id]){const d=Math.hypot(q[0]/100-x,q[1]/100-z);if(d<r)o.push([d,`${id} ${q[0]/100},${q[1]/100} h${q[2]/100} a${Math.round(q[3]/100*57.3)} k${q[4]}${q[5]?' c'+q[5]:''}`])}
 console.log(a);for(const [d,t]of o.sort((p,q)=>p[0]-q[0]))console.log('  ',d.toFixed(1),t)}
