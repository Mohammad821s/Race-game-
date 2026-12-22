// every free (CC BY / CC0) downloadable model of some authors, as a sheet   node tools/sfuser.mjs <out name> user user ...
import fs from 'node:fs'
import {createRequire} from 'node:module'
const sharp=createRequire('file:///D:/Projects/_lod-tools/')('sharp'),[,,name,...users]=process.argv,L=[]
const get=async u=>{for(let k=0;k<5;k++){const r=await fetch(u).catch(()=>null);if(r?.ok)return r.json();if(r?.status===429)await new Promise(f=>setTimeout(f,6000));else if(r&&r.status<500)return null}return null}
await Promise.all(users.map(async u=>{let url='https://api.sketchfab.com/v3/search?'+new URLSearchParams({type:'models',user:u,downloadable:'true',count:'24',sort_by:'-likeCount'});for(let p=0;p<8&&url;p++){const d=await get(url);if(!d)break;for(const m of d.results||[])L.push({user:u,uid:m.uid,name:m.name,faces:m.faceCount,likes:m.likeCount,lic:m.license?.label||'',thumb:(m.thumbnails?.images||[]).sort((a,b)=>Math.abs(a.width-256)-Math.abs(b.width-256))[0]?.url});url=d.next}}))
L.sort((a,b)=>a.user<b.user?-1:a.user>b.user?1:b.likes-a.likes);L.forEach((m,i)=>m.n=i);fs.writeFileSync(`sf/c_${name}.json`,JSON.stringify(L))
const W=190,H=108,C=10,R=10,esc=s=>String(s).replace(/[&<>"]/g,'').slice(0,28)
for(let s=0;s*C*R<L.length;s++){const part=L.slice(s*C*R,(s+1)*C*R);let k=0;const tiles=[]
 await Promise.all(Array.from({length:12},async()=>{while(k<part.length){const i=k++,m=part[i];let b=null;try{b=await sharp(Buffer.from(await (await fetch(m.thumb,{signal:AbortSignal.timeout(15000)})).arrayBuffer())).resize(W,H,{fit:'cover'}).toBuffer()}catch{}
  const x=(i%C)*(W+3),y=Math.floor(i/C)*(H+31);if(b)tiles.push({input:b,left:x,top:y});tiles.push({input:Buffer.from(`<svg width="${W}" height="30"><text x="2" y="12" font-size="11.5" font-family="Arial" fill="#fff">${m.n} ${esc(m.name)}</text><text x="2" y="25" font-size="10.5" font-family="Arial" fill="#9cf">${Math.round((m.faces||0)/100)/10}k ♥${m.likes} ${esc(m.user).slice(0,14)} ${esc(m.lic).slice(0,14)}</text></svg>`),left:x,top:y+H})}}))
 await sharp({create:{width:C*(W+3),height:Math.ceil(part.length/C)*(H+31),channels:3,background:'#1c1c22'}}).composite(tiles).jpeg({quality:80}).toFile(`sf/c_${name}_${s}.jpg`)}
const by={};for(const m of L)by[m.user]=(by[m.user]||0)+1;console.log(name,L.length,JSON.stringify(by));console.log([...new Set(L.map(m=>m.lic))].join(' | '))
