import http from 'node:http'
import fs from 'node:fs'
import path from 'node:path'
export {chromium} from 'file:///D:/Projects/_lod-tools/node_modules/playwright-core/index.mjs'
const types={'.js':'text/javascript','.mjs':'text/javascript','.html':'text/html','.css':'text/css','.wasm':'application/wasm','.svg':'image/svg+xml','.webp':'image/webp','.jpg':'image/jpeg','.png':'image/png','.json':'application/json','.glb':'model/gltf-binary','.ktx2':'image/ktx2','.mp3':'audio/mpeg','.ogg':'audio/ogg'}
export const GPU=['--use-angle=d3d11','--enable-gpu','--ignore-gpu-blocklist','--force_high_performance_gpu','--autoplay-policy=no-user-gesture-required']
export function serve(map,port){return new Promise(ok=>{const s=http.createServer((q,r)=>{let p=decodeURIComponent(new URL(q.url,'http://x').pathname);if(p.endsWith('/'))p+='index.html'
 const k=Object.keys(map).sort((a,b)=>b.length-a.length).find(k=>p.startsWith(k)),f=k?path.join(map[k],p.slice(k.length)):'';if(!k||!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);return r.end()}
 r.writeHead(200,{'content-type':types[path.extname(f)]||'application/octet-stream','content-length':fs.statSync(f).size,'cache-control':'no-store'});fs.createReadStream(f).pipe(r)});s.listen(port,'127.0.0.1',()=>ok(s))})}
