// node skies.mjs : list the pure skies of Poly Haven (CC0) and fetch their small pictures
import fs from 'node:fs'
const UA={'User-Agent':'asset-fetch/1.0'}
const all=await (await fetch('https://api.polyhaven.com/assets?type=hdris',{headers:UA})).json()
const list=Object.entries(all).filter(([k,v])=>/puresky/.test(k)||(v.categories||[]).includes('pure skies'))
fs.writeFileSync('D:/Projects/_shibuya/sky/list.json',JSON.stringify(Object.fromEntries(list),null,1))
console.log(list.length,list.map(([k,v])=>k+' ['+(v.categories||[]).join('/')+'] '+(v.sunlight??'')).join('\n'))
await Promise.all(list.map(async([k])=>{const f='D:/Projects/_shibuya/sky/thumb/'+k+'.webp';if(fs.existsSync(f))return;const r=await fetch(`https://cdn.polyhaven.com/asset_img/primary/${k}.png?width=640&format=webp`,{headers:UA});if(r.ok)fs.writeFileSync(f,Buffer.from(await r.arrayBuffer()))}))
