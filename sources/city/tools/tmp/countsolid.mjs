import fs from 'node:fs'
const B=await import('file:///D:/Projects/Race-game-/dist/zone/tokyo-build.js?'+Math.random()),Z=JSON.parse(fs.readFileSync('D:/Projects/Race-game-/dist/zone/zone.json','utf8'))
const {cells}=B.zoneIndex(Z,{size:250});let n=0;for(const c of cells.values()){const g=B.buildChunk(Z,c,{detail:true,step:9});let r;do r=g.next();while(!r.done);n+=(r.value.solid?.length||0)/10}console.log('quads',n)
