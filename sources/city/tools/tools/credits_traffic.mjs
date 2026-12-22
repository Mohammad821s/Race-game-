// Credits of the traffic: cars and trains.  Writes its own part of docs/city-credits.md, dist/credits.html and sources/city/README.md, all from fleetlist.mjs and the notes on the files (sf2/lic, checked on their pages).   ROOT=<repo> node tools/credits_traffic.mjs
import fs from 'node:fs'
import crypto from 'node:crypto'
import {FLEET} from './fleetlist.mjs'
const R=(process.env.ROOT||'D:/Projects/Race-game-/').replace(/([^/])$/,'$1/'),BASE='D:/Projects/_shibuya/',read=f=>fs.readFileSync(R+f,'utf8'),write=(f,t,crlf)=>fs.writeFileSync(R+f,crlf?t.replaceAll('\r\n','\n').replaceAll('\n','\r\n'):t)
const inside=f=>{const h=fs.openSync(f,'r'),b=Buffer.alloc(20);fs.readSync(h,b,0,20,0);const n=b.readUInt32LE(12),j=Buffer.alloc(n);fs.readSync(h,j,0,n,20);fs.closeSync(h);return JSON.parse(j.toString()).asset.extras}
const esc=s=>s.trim().replaceAll('&','&amp;').replaceAll('<','&lt;')
const from=id=>{const l=JSON.parse(fs.readFileSync(BASE+'sf2/lic/'+id+'.json','utf8')),f=BASE+'cars/in/'+id+'.glb',x=inside(f);if(l.licence?.slug!=='by'||!/^CC-BY-4\.0/.test(x.license)||!x.source.endsWith(l.uid))throw Error(id+': licence '+l.licence?.slug+' '+x.license);const b=fs.readFileSync(f);return {id,name:l.name.trim(),author:l.author,user:l.user,url:l.url,bytes:b.length,sha:crypto.createHash('sha256').update(b).digest('hex')}}
const cars=FLEET.filter(k=>!k.rare).map(k=>({...from(k.id),as:k.name,what:['scaled to its real size',k.mirror?'mirrored, so that the steering wheel is on the right as in Japan':'','painted in several colours','number plates replaced by invented ones','simplified to four levels of detail, pictures painted into one page'].filter(Boolean).join('; ')})),rare=FLEET.filter(k=>k.rare).map(k=>k.name)
const t=from('train'),train='cut and put together anew to carriages of 20 m with four doors a side, wheels set to our gauge, current collector lowered to our wire, advertisements, maps, notices and signs replaced by our own drawings, painted in the colours of four lines, simplified to three levels of detail'
const BY='http://creativecommons.org/licenses/by/4.0/',by='<a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>',a=(u,s)=>`<a href="${u}">${esc(s)}</a>`
// ---- the list in the repo
{const f='docs/city-credits.md',raw=read(f),crlf=raw.includes('\r\n');let d=raw.replaceAll('\r\n','\n');const H='## Cars and trains of the traffic\n',i=d.indexOf(H);if(i>=0){const j=d.indexOf('\n## ',i+5);d=d.slice(0,i)+d.slice(j+1)}
 const row=(as,files,c,what)=>`| ${as} | ${files} | ${c.name} | ${c.author} | CC BY 4.0 | ${c.url} | ${what} |`,part=`${H}
Written by \`credits_traffic.mjs\`. The files as downloaded (${Math.round([...cars,t].reduce((s,c)=>s+c.bytes,0)/1e6)} MB, two of them over GitHub's limit) are not in the repo; their sizes and check sums are in \`sources/city/README.md\`. Label, description and the note inside each file were read on 2026-12-22 and agree.

| In the game | File | Model | Author | Licence | Link | Changes |
|---|---|---|---|---|---|---|
${cars.map(c=>row(c.as,`\`fleet.bin\`, \`cars/${c.id}*\``,c,c.what)).join('\n')}
${row('trains','`trains.bin`, `cars/train*`',t,train)}
| rare sports cars: ${rare.join(', ')} | \`fleet.bin\`, \`cars/${FLEET.filter(k=>k.rare).map(k=>k.id).join('*\`, \`cars/')}*\` | the cars of the garage | see \`dist/credits.html\` | CC BY 4.0 | | lighter versions of them |
| number plates (\`carplates\`), advertisements, maps and signs in the trains | | our own drawings, invented numbers and names | Baghdad Rush | own | | |

`,k=d.indexOf('## Pictures of walls, rooms, ground and sky');if(k<0)throw Error('md');d=d.slice(0,k)+part+d.slice(k);write(f,d,crlf)}
// ---- the page in the game
{const f='dist/credits.html',raw=read(f),crlf=raw.includes('\r\n');let d=raw.replaceAll('\r\n','\n');const H='<h2>Tokyo traffic</h2>',i=d.indexOf(H);if(i>=0){const j=d.indexOf('</ul>\n',i)+6;d=d.slice(0,i)+d.slice(j)}
 const part=`${H}<p>Cars and trains of the Tokyo zone. Makes, model names and badges belong to their owners; this game has no connection with them. Changes are listed with each.</p><ul>
${cars.map(c=>`<li>${esc(c.as)}: ${a(c.url,c.name)} by ${a('https://sketchfab.com/'+c.user,c.author)} · ${by} · ${c.what}</li>`).join('\n')}
<li>trains: this work is based on ${a(t.url,t.name)} by ${a('https://sketchfab.com/'+t.user,t.author)} licensed under ${by} · ${train}</li>
<li>rare sports cars (${rare.map(esc).join(', ')}): the cars of the garage, credited above, made lighter</li>
<li>number plates, advertisements, maps and signs in the trains: drawn for this game, numbers and names invented</li>
</ul>
`,k=d.indexOf('<h2>Music</h2>');if(k<0)throw Error('page');d=d.slice(0,k)+part+d.slice(k);write(f,d,crlf)}
// ---- what the files were
{const f='sources/city/README.md',raw=read(f),crlf=raw.includes('\r\n');let d=raw.replaceAll('\r\n','\n');const H='## Cars and trains of the traffic\n',i=d.indexOf(H);if(i>=0)d=d.slice(0,i).trimEnd()+'\n'
 d=d.trimEnd()+`\n\n${H}
Not in the repo: ${Math.round([...cars,t].reduce((s,c)=>s+c.bytes,0)/1e6)} MB, two of them over GitHub's limit of 100 MB. The owner's PC has them, unchanged, in \`D:/Projects/_shibuya/cars/in/\` (fetched with \`.github/workflows/sketchfab.yml\`).

| File | Model | Author | Licence | Link | Bytes | SHA-256 (start) |
|---|---|---|---|---|---|---|
${[...cars,t].map(c=>`| \`${c.id}.glb\` | ${c.name} | ${c.author} | CC BY 4.0 | ${c.url} | ${c.bytes.toLocaleString('en-US')} | \`${c.sha.slice(0,20)}\` |`).join('\n')}
`;write(f,d,crlf)}
console.log(cars.length,'cars, 1 train,',rare.length,'from the garage')
