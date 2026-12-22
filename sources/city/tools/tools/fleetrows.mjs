// Many models on one sheet: from the front left, from the rear right, and into the cabin without glass.   node fleetrows.mjs out.jpg id=turn=len ...
import {execFile} from 'node:child_process'
import {createRequire} from 'node:module'
import fs from 'node:fs'
const sharp=createRequire('D:/Projects/_lod-tools/x.js')('sharp'),[,,out,...L]=process.argv,W=420,H=Math.round(W*.68),tmp='D:/Projects/_shibuya/tmp/rows/';fs.mkdirSync(tmp,{recursive:true})
const run=(id,turn,len)=>new Promise(r=>execFile(process.execPath,['--max-old-space-size=6000','D:/Projects/_shibuya/tools/fleetprobe.mjs',`D:/Projects/_shibuya/cars/in/${id}.glb`,tmp+id+'.jpg',turn||'0',len||'4.4'],{env:{...process.env,W:String(W)},maxBuffer:1e8},(e,o,er)=>r([id,e?String(er||e).slice(-300):'',o]))),rows=[];let i=0
await Promise.all(Array.from({length:4},async()=>{while(i<L.length){const n=i++,[id,turn,len]=L[n].split('=');const [,err,o]=await run(id,turn,len);if(err){console.log(id,'ERR',err);continue}
 const cut=(l,t)=>sharp(tmp+id+'.jpg').extract({left:l*W,top:t*H,width:W,height:H}).toBuffer(),tag=Buffer.from(`<svg width="${W}" height="20"><rect width="${W}" height="20" fill="#000a"/><text x="5" y="15" font-family="Arial" font-size="13" fill="#fff">${id}</text></svg>`)
 rows[n]=await Promise.all([cut(0,0),cut(1,0),cut(0,3),cut(1,3),cut(3,3)]).then(b=>[...b.map((input,x)=>({input,left:x*W,top:n*H})),{input:tag,left:0,top:n*H}]);if(/wheels:/.test(o))console.log(o.split('\n')[0])}}))
await sharp({create:{width:W*5,height:H*L.length,channels:3,background:'#222'}}).composite(rows.filter(Boolean).flat()).jpeg({quality:84}).toFile(out);console.log(out)
