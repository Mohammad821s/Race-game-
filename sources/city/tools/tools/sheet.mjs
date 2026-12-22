// node sheet.mjs out.jpg cols width a.jpg b.jpg ...
import {createRequire} from 'node:module'
const sharp=createRequire('file:///D:/Projects/_lod-tools/')('sharp')
import path from 'node:path'
const [,,out,c,w,...f]=process.argv,cols=+c,W=+w,H=Math.round(W*(+process.env.R||9/16))
const items=await Promise.all(f.map(async(p,i)=>{const label=Buffer.from(`<svg width="${W}" height="22"><rect width="${path.basename(p).length*8+12}" height="22" fill="#000a"/><text x="6" y="16" font-size="14" fill="#fff" font-family="Arial">${path.basename(p).replace(/\.\w+$/,'')}</text></svg>`)
 return {input:await sharp(p).resize(W,H,{fit:'cover'}).composite([{input:label,left:0,top:0}]).toBuffer(),left:(i%cols)*(W+4),top:Math.floor(i/cols)*(H+4)}}))
await sharp({create:{width:cols*(W+4),height:Math.ceil(f.length/cols)*(H+4),channels:3,background:'#222'}}).composite(items).jpeg({quality:86}).toFile(out);console.log(out)
