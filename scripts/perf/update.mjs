// What a phone keeps of a release (scripts/service-worker.js), when the host still hands out old files. Run after every build that
// touches the service worker:  node scripts/perf/update.mjs [dist]
// 1. The host gives an old flora.js during the install: never kept, the right one is.  2. It gives the old one for good: no update,
// nothing wrong kept.  3. A phone that already holds an old flora.js under the new name (v16.38): healed, the good files stay.
import http from 'node:http'
import fs from 'node:fs'
import path from 'node:path'
import {createHash} from 'node:crypto'
import {launch,DIST} from './kit.mjs'
const dist=path.resolve(process.argv[2]||DIST),types={'.js':'text/javascript','.html':'text/html','.css':'text/css','.wasm':'application/wasm','.svg':'image/svg+xml','.json':'application/json'}
const ASSETS=JSON.parse(/ASSETS = (\{.*\})/.exec(fs.readFileSync(dist+'/sw.js','utf8'))[1]),OLD='// an old file\n'
const plain=b=>b.includes(0)?b:Buffer.from(b.toString('latin1').replaceAll('\r\n','\n'),'latin1'),body=f=>plain(fs.readFileSync(path.join(dist,f)))
const wrong=Object.keys(ASSETS).filter(f=>createHash('sha256').update(body(f)).digest('hex').slice(0,20)!==ASSETS[f])
if(wrong.length)throw Error('run npm run build first: '+wrong.slice(0,5))
let lies=0,asked=0
const server=http.createServer((q,r)=>{
 const f=decodeURIComponent(new URL(q.url,'http://x').pathname).slice(1)
 if(f==='empty'){r.writeHead(200,{'content-type':'text/html'});return r.end('<!doctype html>')}
 const file=f||'index.html';if(!fs.existsSync(path.join(dist,file))){r.writeHead(404);return r.end()}
 let b=body(file);if(file==='flora.js'){asked++;if(lies>0){lies--;b=Buffer.from(OLD)}}
 r.writeHead(200,{'content-type':types[path.extname(file)]||'application/octet-stream','cache-control':'max-age=600'});r.end(b)
})
await new Promise(ok=>server.listen(0,ok));const base='http://localhost:'+server.address().port+'/',browser=await launch();let failed=0
const look=page=>page.evaluate(async old=>{const out={};for(const n of await caches.keys()){const c=await caches.open(n);for(const k of await c.keys())if(/flora\.js|cars\.js/.test(k.url))out[n.split(':').pop()+' '+new URL(k.url).pathname]=(await (await c.match(k)).text())===old?'OLD':'right'};return out},OLD)
async function run(name,lie,seed,want){
 lies=lie;asked=0;const ctx=await browser.newContext(),page=await ctx.newPage();await page.goto(base+'empty')
 if(seed)await page.evaluate(async([a,OLD])=>{const c=await caches.open('baghdad-rush:/:assets-v1');await c.put('/flora.js?br='+a['flora.js'],new Response(OLD));await c.put('/cars.js?br='+a['cars.js'],await fetch('/cars.js'))},[ASSETS,OLD])
 const state=await page.evaluate(async()=>{const r=await navigator.serviceWorker.register('/sw.js'),w=r.installing||r.waiting||r.active;return new Promise(ok=>{const f=()=>{if(w.state==='activated'||w.state==='redundant')ok(w.state)};w.addEventListener('statechange',f);f()})})
 await page.waitForTimeout(500)
 const served=state==='activated'?await page.evaluate(async old=>{const t=await (await fetch('/flora.js')).text();return t===old?'OLD':'right'},OLD):null,kept=await look(page),got=JSON.stringify({state,served,old:Object.values(kept).includes('OLD')}),ok=got===JSON.stringify(want)
 if(!ok)failed++;console.log(ok?'ok  ':'FAIL',name,got,'asked',asked,JSON.stringify(kept));await ctx.close()
}
await run('old file twice, then the new one',2,false,{state:'activated',served:'right',old:false})
await run('phone that kept an old file',0,true,{state:'activated',served:'right',old:false})
await run('old file for good',1e9,false,{state:'redundant',served:null,old:false})
await browser.close();server.close();process.exitCode=failed?1:0
