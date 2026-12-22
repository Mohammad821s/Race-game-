// Anonymous search of Sketchfab's public list (nothing downloaded but thumbnails). node sfsearch.mjs <group> [maxFaces]
import fs from 'node:fs'
import {createRequire} from 'node:module'
const sharp=createRequire('file:///D:/Projects/_lod-tools/')('sharp')
const OUT='D:/Projects/_shibuya/sf/'
const Q={
 build:['japanese building','tokyo building','shibuya','japanese apartment building','tokyo street','japan city building','modular building facade','office building','city building low poly','japanese house modern','commercial building','apartment building','zakkyo building','brutalist building','corner building'],
 shop:['japanese shop','ramen shop','izakaya','convenience store','konbini','japanese restaurant','storefront','shop front','cafe exterior','bakery shop','flower shop','arcade game center','japanese store','street food stall japan','bar exterior','boutique store'],
 inside:['convenience store interior','ramen restaurant interior','cafe interior','clothing store interior','supermarket shelf','shop shelf products','store interior','bar interior','bookshelf store','sushi restaurant interior','office interior','lobby interior','retail display'],
 street:['japanese vending machine','japanese lantern','noren curtain','neon sign japanese','street sign japan','bicycle','city bike parked','scooter parked','traffic cone','construction barrier','trash bags','cardboard boxes','beer crate','potted plant','planter street','japanese post box','phone booth','umbrella stand','menu stand a-frame sign','street cafe table','manhole cover','convex mirror'],
 roof:['air conditioner unit','ac outdoor unit','hvac rooftop','water tank rooftop','antenna rooftop','satellite dish','rooftop props','ventilation duct','billboard structure','fire escape stairs','metal staircase exterior','tower crane','scaffolding','electric transformer pole','electric meter','pipes wall','balcony','awning'],
 move:['yamanote train','japanese train','commuter train','train carriage','railway catenary','train station platform','overhead line pole','taxi japanese','kei truck','delivery truck','city bus japan','delivery van','motorbike delivery','japanese traffic light','street lamp modern','bus stop japan'],
 green:['zelkova tree','ginkgo tree','cherry blossom tree','street tree','japanese maple','hedge bush','shrub','grass patch','ivy wall','flower bed','bamboo','tree realistic game ready'],
 mark:['torii gate','shrine small','dog statue','fountain','sculpture modern','clock street','arch gate street','ferris wheel','stage','kiosk','newsstand','ticket machine','atm machine','led screen','billboard']
}
const g=process.argv[2],max=+process.argv[3]||400000,jobs=Q[g].flatMap(q=>['by','cc0'].map(l=>[q,l])),seen=new Map()
const ask=async([q,l])=>{const u='https://api.sketchfab.com/v3/search?'+new URLSearchParams({type:'models',q,downloadable:'true',license:l,count:'24'});for(let i=0;i<3;i++)try{const r=await fetch(u,{signal:AbortSignal.timeout(20000)});if(r.ok)return [(await r.json()).results||[],q,l];if(r.status===429)await new Promise(r=>setTimeout(r,4000))}catch{}return [[],q,l]}
let at=0;const res=[];await Promise.all(Array.from({length:6},async()=>{while(at<jobs.length){const j=jobs[at++];res.push(await ask(j))}}))
for(const [r,q,l] of res)r.forEach((m,i)=>{if((m.faceCount||9e9)>max)return;const o=seen.get(m.uid);if(o){o.hits++;return}const im=(m.thumbnails?.images||[]).sort((a,b)=>Math.abs(a.width-256)-Math.abs(b.width-256))[0]?.url;seen.set(m.uid,{uid:m.uid,name:m.name,author:m.user?.displayName,lic:l,faces:m.faceCount,likes:m.likeCount||0,url:m.viewerUrl,q,rank:i,hits:1,thumb:im})})
const L=[...seen.values()].sort((a,b)=>(b.likes*b.hits)-(a.likes*a.hits)).slice(0,+process.argv[4]||120);L.forEach((m,i)=>m.n=i)
fs.writeFileSync(OUT+g+'.json',JSON.stringify(L,null,0))
const W=200,H=112,C=10,esc=s=>String(s).replace(/[&<>"]/g,'').slice(0,29);let k=0;const tiles=[]
await Promise.all(Array.from({length:12},async()=>{while(k<L.length){const m=L[k++];let b=null;try{b=await sharp(Buffer.from(await (await fetch(m.thumb,{signal:AbortSignal.timeout(15000)})).arrayBuffer())).resize(W,H,{fit:'cover'}).toBuffer()}catch{}
 const x=(m.n%C)*(W+3),y=Math.floor(m.n/C)*(H+31);if(b)tiles.push({input:b,left:x,top:y});tiles.push({input:Buffer.from(`<svg width="${W}" height="30"><text x="2" y="12" font-size="11.5" font-family="Arial" fill="#fff">${m.n} ${esc(m.name)}</text><text x="2" y="25" font-size="10.5" font-family="Arial" fill="#9cf">${Math.round(m.faces/100)/10}k ${m.lic} ♥${m.likes} ${esc(m.author).slice(0,14)}</text></svg>`),left:x,top:y+H})}}))
await sharp({create:{width:C*(W+3),height:Math.ceil(L.length/C)*(H+31),channels:3,background:'#1c1c22'}}).composite(tiles).jpeg({quality:80}).toFile(OUT+g+'.jpg');console.log(g,L.length,'of',seen.size)
