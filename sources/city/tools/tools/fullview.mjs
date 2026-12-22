// The full cars on sheets, one for each: outside, inside through the windows, lamps at night.   node fullview.mjs <out folder> <id> [id ..]      env DIR (cars/game: where the .car files are), W (width of one picture), SET (all | in | out), BARE=1 (without glass)
import fs from 'node:fs'
import {createRequire} from 'node:module'
import {serve,chromium,GPU} from './lib.mjs'
import {FLEET} from './fleetlist.mjs'
const sharp=createRequire('D:/Projects/_lod-tools/x.js')('sharp'),[,,out,...ids]=process.argv,W=+process.env.W||640,H=Math.round(W*.625),dir=process.env.DIR||'trial',port=+process.env.PORT||8443,PAINT=[[.84,.85,.86],[.36,.02,.03],[.42,.44,.46],[.03,.07,.2],[.02,.021,.024]]
const server=await serve({'/':process.env.DIST||'D:/Projects/_shibuya/wt/dist/','/bake/':'D:/Projects/_shibuya/bake/','/s/':'D:/Projects/_shibuya/cars/'},port),b=await chromium.launch({channel:'msedge',headless:true,args:GPU}),p=await b.newPage();p.on('pageerror',e=>console.log('PAGEERROR',e.message.slice(0,300)));p.on('console',m=>{if(m.type()==='error')console.log('ERR',m.text().slice(0,500))})
fs.mkdirSync(out,{recursive:true})
try{await p.goto(`http://127.0.0.1:${port}/bake/fullview.html`);await p.waitForFunction(()=>window.ready,null,{timeout:15000})
 for(const [n,id]of ids.entries()){const k=FLEET.find(k=>k.id===id),info=JSON.parse(fs.readFileSync(`D:/Projects/_shibuya/cars/full/${id}.json`,'utf8')).info,l=info.len,mid=l/2-info.base/2-info.nose,f=-info.base/2-info.nose,r=f+l,hi=info.high,wd=info.wide/2,rgb=k.colors?.[+process.env.PAINT||0]?.slice(0,3)||PAINT[(+process.env.PAINT||n)%5],cell={white:n%8,green:8+n%4,yellow:12+n%4}[k.tag||'white'],o={rgb,cell,bare:!!process.env.BARE},c=[0,hi*.42,mid],far=l*1.85
  const at=(yaw,pitch,d,q=c)=>[q[0]+Math.sin(yaw)*Math.cos(pitch)*d,q[1]+Math.sin(pitch)*d,q[2]-Math.cos(yaw)*Math.cos(pitch)*d]
  const all=[{...o,eye:at(.62,.2,far),look:c},{...o,eye:at(-2.55,.24,far),look:c},{...o,eye:at(1.571,.06,far),look:c},{...o,eye:at(0,.06,far*.62),look:c,fov:24},
   {...o,eye:at(3.1416,.08,far*.62),look:c,fov:24},{...o,eye:[wd+1.3,hi+.02,f+l*.2],look:[.1,hi*.62,mid+.1],fov:42},{...o,eye:[.5,hi+.35,f-.9],look:[0,hi*.66,mid],fov:34},{...o,eye:[-wd-.9,hi*.92,mid+.9],look:[.2,hi*.6,mid-.5],fov:46},
   {...o,eye:[wd*.42,hi*.8,mid+.45],look:[wd*.36,hi*.6,f+.6],fov:72},{...o,eye:[-wd*.3,hi*.82,mid-.55],look:[wd*.2,hi*.45,r],fov:78},{...o,eye:at(.5,.12,far*.75),look:c,night:1,state:1+8},{...o,eye:at(-2.7,.14,far*.75),look:c,night:1,state:1+2+4}]
  // CAM: 'yaw,pitch,distance,x,y,z,fov[,n]; ..' looks at x,y,z of the car (n: at night, all lamps on)
  if(process.env.CAM)all.splice(0,99,...process.env.CAM.split(';').map(s=>{const [a,e,d,x,y,z,fov=30,nt]=s.split(',').map(Number);return {...o,eye:at(a,e,d,[x,y,z]),look:[x,y,z],fov,...nt?{night:1,state:15}:{}}}))
  const list=process.env.SET==='in'?all.slice(5,10):process.env.SET==='out'?[...all.slice(0,5),...all.slice(10)]:all,d=await p.evaluate(a=>window.shots(...a),[id,dir,info,list,W,H]),cols=+process.env.COLS||4,comp=d.pics.map((s,i)=>({input:Buffer.from(s.split(',')[1],'base64'),left:i%cols*W,top:Math.floor(i/cols)*H})),rows=Math.ceil(list.length/cols)
  comp.push({input:Buffer.from(`<svg width="${W*cols}" height="22"><rect width="${W*cols}" height="22" fill="#111"/><text x="6" y="15" font-family="Arial" font-size="14" fill="#fff">${id}  ${k.name}   ${l} x ${info.wide} x ${hi} m, axles ${info.base}, wheel ${info.radius}, track ${info.track}   body ${d.tris[0]} + glass ${d.tris[1]} + 4 x wheel ${d.tris[2]}</text></svg>`),left:0,top:rows*H})
  await sharp({create:{width:W*cols,height:rows*H+22,channels:3,background:'#222'}}).composite(comp).jpeg({quality:88}).toFile(`${out}/${id}.jpg`);console.log(id,d.tris.join(' + '))}}finally{await b.close();server.close()}
