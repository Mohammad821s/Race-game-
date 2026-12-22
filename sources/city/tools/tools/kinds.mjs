// How many triangles of each material the full car had and kept:   node kinds.mjs <id> [n]
import {FLEET} from './fleetlist.mjs'
import {sorted,KIND} from './fleetconv.mjs'
import {stand,visible,weld,thin} from './fleetfull.mjs'
const [,,id,n=14]=process.argv,k=FLEET.find(k=>k.id===id),{hit,w}=await stand(k),S=sorted(k,w.body,hit,{full:true}),name=Object.fromEntries(Object.entries(KIND).map(([a,b])=>[b,a])),t=new Map(),add=(m,c,i)=>{const s=name[m.kind]+' '+m.name;const r=t.get(s)||[0,0];r[i]+=c;t.set(s,r)}
for(const p of S.parts)add(p.mat,p.ix.length/3,0);const V=visible(S.parts);for(const p of V)add(p.mat,p.ix.length/3,1)
console.log(id,'all',S.parts.reduce((s,p)=>s+p.ix.length/3,0),'seen',V.reduce((s,p)=>s+p.ix.length/3,0));for(const [s,r]of [...t].sort((a,b)=>b[1][1]-a[1][1]).slice(0,+n))console.log(String(r[0]).padStart(9),String(r[1]).padStart(9),s)
