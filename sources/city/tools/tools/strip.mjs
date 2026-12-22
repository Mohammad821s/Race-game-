// node strip.mjs <out.jpg> <kind col|nor|ao> <width> names,comma|all : baked walls under one another, each repeated twice upwards
import {createRequire} from 'node:module'
import fs from 'node:fs'
const sharp=createRequire('D:/Projects/_lod-tools/x.js')('sharp'),[,,out,kind,w='900',names,cols='2']=process.argv,O='D:/Projects/_shibuya/bake/out/'
const info=JSON.parse(fs.readFileSync(O+'info.json')),list=names==='all'||!names?Object.keys(info):names.split(','),W=+w,C=+cols,comp=[];let y=Array(C).fill(0)
for(const n of list){const h=Math.round(W*info[n].h/10.8),img=await sharp(O+n+'_'+kind+'.png').removeAlpha().resize(W,h).jpeg({quality:92}).toBuffer(),c=y.indexOf(Math.min(...y));comp.push({input:img,left:c*(W+8),top:y[c]},{input:img,left:c*(W+8),top:y[c]+h});comp.push({input:Buffer.from(`<svg width="260" height="26"><rect width="260" height="26" fill="#000a"/><text x="6" y="19" font-family="Arial" font-size="17" fill="#fff">${n} ${info[n].h}</text></svg>`),left:c*(W+8),top:y[c]});y[c]+=h*2+8}
await sharp({create:{width:C*(W+8),height:Math.max(...y),channels:3,background:'#111'}}).composite(comp).jpeg({quality:88}).toFile(out);console.log(out,Math.max(...y))
