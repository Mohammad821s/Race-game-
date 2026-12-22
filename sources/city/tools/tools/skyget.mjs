// node skyget.mjs name... : 4K HDR of CC0 skies into sky/hdr
import fs from 'node:fs'
const UA={'User-Agent':'asset-fetch/1.0'};fs.mkdirSync('D:/Projects/_shibuya/sky/hdr',{recursive:true})
await Promise.all(process.argv.slice(2).map(async n=>{const f='D:/Projects/_shibuya/sky/hdr/'+n+'.hdr';if(fs.existsSync(f))return console.log(n,'there');const j=await (await fetch('https://api.polyhaven.com/files/'+n,{headers:UA})).json(),u=j.hdri['4k'].hdr.url,r=await fetch(u,{headers:UA});if(!r.ok)throw Error(u+r.status);fs.writeFileSync(f,Buffer.from(await r.arrayBuffer()));console.log(n,fs.statSync(f).size/1e6|0,'MB')}))
