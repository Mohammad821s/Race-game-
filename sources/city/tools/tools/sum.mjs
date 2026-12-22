import fs from 'node:fs'
const Z=JSON.parse(fs.readFileSync('D:/Projects/Race-game-/dist/zone/zone.json'))
const sh=(v,n=170)=>{const s=JSON.stringify(v);return s===undefined?'undefined':s.slice(0,n)}
for(const k in Z){const v=Z[k];if(v&&typeof v==='object')console.log(k,Array.isArray(v)?'array '+v.length+' '+sh(v[0]):'object['+Object.keys(v).length+'] '+sh(v,120));else console.log(k,v)}
for(const k in Z.props)console.log('prop',k,Z.props[k].length,sh(Z.props[k][0]))
for(const k in Z.ground)console.log('ground',k,Object.keys(Z.ground[k]).length)
const st={},kinds={},far=Z.buildings.filter(b=>b.far).length;let area=0,len=0,street=0
for(const b of Z.buildings){st[b.st]=(st[b.st]||0)+1;kinds[b.kind]=(kinds[b.kind]||0)+1;for(const r of b.rings){const c=r.c;r.e.forEach(([k],i)=>{const a=c[i],d=c[(i+1)%c.length],l=Math.hypot(a[0]-d[0],a[1]-d[1])/100;area+=l*(b.h-b.mn)/100;len+=l;if(k===0)street+=l})}}
console.log('styles',JSON.stringify(st),'far',far,'wall m2',Math.round(area),'edge m',Math.round(len),'street m',Math.round(street))
console.log('kinds',JSON.stringify(kinds))
console.log(JSON.stringify(Z.buildings[5]).slice(0,500))
const tall=[...Z.buildings].sort((a,b)=>b.h-a.h).slice(0,34);for(const b of tall)console.log(b.id,b.name||'',b.st,b.kind,'h',b.h/100,'mn',b.mn/100,'at',b.x,b.z,b.lm?'LM':'')
const near=[...Z.buildings].filter(b=>Math.hypot(b.x,b.z)<120&&b.st!=='roof').sort((a,b)=>Math.hypot(a.x,a.z)-Math.hypot(b.x,b.z)).slice(0,40);console.log('--- near the crossing');for(const b of near)console.log(b.id,b.name||'',b.st,'h',b.h/100,'mn',b.mn/100,'at',b.x,b.z,'n',b.n,b.lm?'LM':'')
