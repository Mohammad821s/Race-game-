// what Sketchfab's public page data says about some models, and one big preview each (nothing else is loaded).   node sfinfo2.mjs <out folder> <uid> [uid ..]
import fs from 'node:fs'
const [,,out,...ids]=process.argv;fs.mkdirSync(out,{recursive:true})
for(const id of ids){let r;for(let i=0;i<4;i++){r=await fetch('https://api.sketchfab.com/v3/models/'+id,{signal:AbortSignal.timeout(20000)});if(r.status!==429)break;await new Promise(r=>setTimeout(r,6000))}
 if(!r.ok){console.log(id,r.status);continue}const m=await r.json(),im=(m.thumbnails?.images||[]).sort((a,b)=>b.width-a.width)[0]
 console.log(`${id} | ${m.name} | ${m.user?.displayName} | ${m.license?.label} | ${m.faceCount} faces, ${m.vertexCount} points, ${m.materialCount} mat, ${m.textureCount} pictures, anim ${m.animationCount} | down ${m.isDownloadable} | ${m.publishedAt?.slice(0,10)} | ${m.viewerUrl}\n   ${(m.description||'').replace(/\s+/g,' ').slice(0,700)}\n   tags ${(m.tags||[]).map(t=>t.name).join(', ')}`)
 if(im){const b=Buffer.from(await (await fetch(im.url,{signal:AbortSignal.timeout(20000)})).arrayBuffer());fs.writeFileSync(`${out}/${id}.jpg`,b)}}
