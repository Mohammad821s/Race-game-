import fs from 'node:fs'
const z=JSON.parse(fs.readFileSync('D:/Projects/Race-game-/dist/zone/zone.json'))
const cut=(v,n=170)=>String(JSON.stringify(v)).slice(0,n)
for(const k in z){const v=z[k];console.log(k,Array.isArray(v)?'['+v.length+'] '+cut(v[0]):v&&typeof v==='object'?'{'+Object.keys(v).slice(0,9)+'} '+cut(v):cut(v))}
for(const k in z.graph){const v=z.graph[k];console.log('graph.'+k,Array.isArray(v)?'['+v.length+'] '+cut(v.slice(0,3),420):cut(v,300))}
for(const k in z.net||{}){const v=z.net[k];console.log('net.'+k,Array.isArray(v)?'['+v.length+'] '+cut(v.slice(0,3),420):cut(v,300))}
