// Contact sheets of CC0 photo materials (ambientCG, Poly Haven). node texsearch.mjs
import fs from 'node:fs'
import {createRequire} from 'node:module'
const sharp=createRequire('file:///D:/Projects/_lod-tools/')('sharp')
const OUT='D:/Projects/_shibuya/tex/',W=150,C=14
const get=async(u,json=true)=>{for(let i=0;i<3;i++)try{const r=await fetch(u,{signal:AbortSignal.timeout(25000)});if(r.ok)return json?await r.json():Buffer.from(await r.arrayBuffer())}catch{}return null}
const esc=s=>String(s).replace(/[&<>"]/g,'')
async function sheet(name,L){let k=0;const tiles=[];await Promise.all(Array.from({length:14},async()=>{while(k<L.length){const n=k++,m=L[n];let b=null;try{b=await sharp(await get(m.img,false)).resize(W,W,{fit:'cover'}).flatten({background:'#333'}).toBuffer()}catch{}
 const x=(n%C)*(W+3),y=Math.floor(n/C)*(W+17);if(b)tiles.push({input:b,left:x,top:y});tiles.push({input:Buffer.from(`<svg width="${W}" height="16"><text x="2" y="12" font-size="11" font-family="Arial" fill="#fff">${esc(m.id).slice(0,24)}</text></svg>`),left:x,top:y+W})}}))
 await sharp({create:{width:C*(W+3),height:Math.max(1,Math.ceil(L.length/C))*(W+17),channels:3,background:'#1c1c22'}}).composite(tiles).jpeg({quality:80}).toFile(OUT+name+'.jpg');console.log(name,L.length)}
async function acg(q,n=60){const j=await get(`https://ambientcg.com/api/v2/full_json?type=Material&limit=${n}&sort=Popular&include=imageData&q=${encodeURIComponent(q)}`);return (j?.foundAssets||[]).map(a=>({id:a.assetId,img:a.previewImage?.['256-PNG']||a.previewImage?.['256-JPG-242424']||Object.values(a.previewImage||{})[0]}))}
const ph=await get('https://api.polyhaven.com/assets?t=textures')
const phl=re=>Object.entries(ph||{}).filter(([k,a])=>re.test(k+' '+a.name+' '+a.tags.join(' ')+' '+a.categories.join(' '))).map(([k])=>({id:k,img:`https://cdn.polyhaven.com/asset_img/thumbs/${k}.png?width=256&height=256`}))
await Promise.all([
 (async()=>sheet('acg_facade',await acg('facade',60)))(),
 (async()=>sheet('acg_walls',[...await acg('tiles',56),...await acg('bricks',42),...await acg('concrete',28)]))(),
 (async()=>sheet('acg_ground',[...await acg('asphalt',28),...await acg('paving stones',56),...await acg('road',14),...await acg('granite',14)]))(),
 (async()=>sheet('acg_metal',[...await acg('corrugated steel',14),...await acg('metal plates',14),...await acg('painted metal',14),...await acg('plaster',28),...await acg('planks siding',14),...await acg('leaking',14),...await acg('manhole',14)]))(),
 sheet('ph_walls',phl(/facade|exterior|plaster|concrete wall|tile wall|painted|cladding|shutter/i).slice(0,112))
])
