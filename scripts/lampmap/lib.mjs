import http from 'node:http'
import fs from 'node:fs'
import path from 'node:path'
import {createRequire} from 'node:module'
import {fileURLToPath} from 'node:url'
const here=fileURLToPath(new URL('./',import.meta.url)),req=createRequire(path.join(process.env.CAR_TOOLS||'D:/Projects/_lod-tools','x.js'))
const {chromium}=req('playwright-core');export const sharp=req('sharp')
const types={'.js':'text/javascript','.mjs':'text/javascript','.html':'text/html','.wasm':'application/wasm','.webp':'image/webp','.jpg':'image/jpeg','.png':'image/png'}
const dist=path.join(here,'../../dist')
// const s=await open(); await s.load('audi-r8',{driver:'m'}); await s.shot({...view}) -> png Buffer
export async function open(){
 const server=http.createServer((q,r)=>{const p=decodeURIComponent(new URL(q.url,'http://x').pathname)
  const f=p.startsWith('/tool/')?path.join(here,p.slice(6)):path.join(dist,p)
  if(!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);return r.end()}
  r.writeHead(200,{'content-type':types[path.extname(f)]||'application/octet-stream','cache-control':'no-store'});fs.createReadStream(f).pipe(r)})
 await new Promise(ok=>server.listen(0,ok))
 const browser=await chromium.launch({channel:'msedge',headless:true,args:['--use-angle=d3d11','--enable-gpu','--ignore-gpu-blocklist','--force_high_performance_gpu']})
 const page=await browser.newPage({viewport:{width:1000,height:800}}),log=[]
 page.on('console',m=>{if(['error','warning'].includes(m.type()))log.push(m.text().slice(0,300))});page.on('pageerror',e=>log.push('PAGEERROR '+e.message))
 await page.goto('http://localhost:'+server.address().port+'/tool/studio.html');await page.waitForFunction(()=>window.ready,null,{timeout:60000})
 const s={page,log,load:(id,o)=>page.evaluate(([id,o])=>studio.load(id,o),[id,o]),
  shot:async(view,w=800,h=600)=>Buffer.from((await page.evaluate(([v,w,h])=>{studio.draw(v,w,h);return document.getElementById('c').toDataURL('image/png')},[view,w,h])).split(',')[1],'base64'),
  close:async()=>{await browser.close();server.close()}}
 return s
}
// tiles: [{png,label}] -> one jpg sheet
export async function sheet(tiles,cols,w,h,out){
 const rows=Math.ceil(tiles.length/cols),comp=[]
 for(const [i,t] of tiles.entries()){const left=i%cols*w,top=Math.floor(i/cols)*h
  comp.push({input:await sharp(t.png).resize(w,h,{fit:'fill'}).toBuffer(),left,top})
  comp.push({input:Buffer.from(`<svg width="${w}" height="24"><rect width="${w}" height="24" fill="#000a"/><text x="6" y="17" font-size="15" font-family="Arial" fill="#fff">${t.label}</text></svg>`),left,top})}
 await sharp({create:{width:cols*w,height:rows*h,channels:3,background:'#444'}}).composite(comp).jpeg({quality:88}).toFile(out)
}
