// node sfinfo.mjs : licence, sizes, tags of the shortlisted models, from the public API (no login)
import fs from 'node:fs'
const pick={build:[3,22,20,21,25,30,34,39,100,31,59,15,19,89,88,101,49,35,43,47,50,46,90,92],shop:[3,47,66,98,99,56,61,73,95,86,101,117,119,52,25,68,75,1,6,10,29,51,81],inside:[5,8,84,113,91,36,70,9,18],street:[6,2,12,9,13,19,37,57,21,28,54,114,101,67,104,109,106,98,76,88,95],roof:[1,19,16,24,48,46,9,38,97,91,21,23,114,20,31,36,61,103,44,5,107,75,49,73],move:[11,12],green:[7,24,26,118,109,105,87,117,46,31,19,36],mark:[1,8,110,55,111,56,4,9,16,72,49]}
const seen=new Set,out=[],jobs=[]
for(const g in pick){const j=JSON.parse(fs.readFileSync(`sf/${g}.json`)),a=Array.isArray(j)?j:j.items||Object.values(j);for(const n of pick[g]){const m=a.find(m=>m.n===n)||a[n];if(!m||seen.has(m.uid))continue;seen.add(m.uid);jobs.push({g,n,...m})}}
let i=0;const work=async()=>{while(i<jobs.length){const m=jobs[i++];for(let t=0;t<4;t++){const r=await fetch('https://api.sketchfab.com/v3/models/'+m.uid);if(r.ok){const d=await r.json();out.push({g:m.g,n:m.n,uid:m.uid,name:d.name,author:d.user.displayName,user:d.user.username,lic:d.license?.slug,down:d.isDownloadable,faces:d.faceCount,glb:Math.round((d.archives?.glb?.size||0)/1e5)/10,tex:d.archives?.glb?.textureMaxResolution,ntex:d.archives?.glb?.textureCount,url:d.viewerUrl,anim:d.animationCount,desc:(d.description||'').replace(/\s+/g,' ').slice(0,260),tags:d.tags.map(t=>t.name).slice(0,12).join(' ')});break}await new Promise(r=>setTimeout(r,1500*(t+1)))}}}
await Promise.all([1,2,3,4,5,6].map(work))
out.sort((a,b)=>a.g<b.g?-1:a.g>b.g?1:a.n-b.n)
fs.writeFileSync('sf/info.json',JSON.stringify(out,null,1))
for(const o of out)console.log([o.g,o.n,o.faces,o.glb+'MB',o.tex+'x'+o.ntex,o.lic,o.down?'':'NO',o.name.slice(0,40),'@'+o.user.slice(0,16)].join(' | '))
console.log(out.length,'total MB',out.reduce((s,o)=>s+o.glb,0).toFixed(0))
