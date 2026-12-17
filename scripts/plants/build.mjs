// node scripts/plants/build.mjs <folder with the scans> <folder with node_modules: playwright-core, sharp, gltf-transform, meshoptimizer> [names]
// Makes dist/flora/*.glb from the scans listed in species.mjs. The scans themselves are never shipped.
import fs from 'node:fs';import path from 'node:path';import http from 'node:http';import {createRequire} from 'node:module';import {pathToFileURL,fileURLToPath} from 'node:url'
import {species} from './species.mjs'
const [,,scans,tools,only]=process.argv,need=createRequire(path.join(path.resolve(tools),'x.js')),from=async n=>{const m=await import(pathToFileURL(need.resolve(n)));return m}
const {chromium}=need('playwright-core'),sharp=(await from('sharp')).default,{Document,NodeIO}=await from('@gltf-transform/core'),{EXTMeshoptCompression,EXTTextureWebP,KHRMeshQuantization}=await from('@gltf-transform/extensions'),{MeshoptEncoder}=await from('meshoptimizer'),{reorder,quantize,weld}=await from('@gltf-transform/functions')
await MeshoptEncoder.ready
const here=path.dirname(fileURLToPath(import.meta.url)),dist=path.join(here,'../../dist'),roots={game:dist,scans:path.resolve(scans),node_modules:path.join(path.resolve(tools),'node_modules'),plants:here}
const types={'.js':'text/javascript','.html':'text/html','.png':'image/png','.jpg':'image/jpeg'}
const page0=`<!doctype html><script type="importmap">{"imports":{"three":"/game/three.module.min.js"}}</script><body style="margin:0"><script type="module">
import * as T from 'three';import {GLTFLoader} from '/game/GLTFLoader.js';import {bake} from '/plants/bake.js';import {preview} from '/plants/preview.js'
const R=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});document.body.append(R.domElement);window.R=R
window.make=async(u,c)=>{const g=(await new GLTFLoader().loadAsync(u)).scene;return bake(R,g,c)};window.preview=(...a)=>preview(R,...a);window.ready=1</script>`
const server=http.createServer((q,r)=>{const p=decodeURIComponent(new URL(q.url,'http://x').pathname);if(p==='/'){r.writeHead(200,{'content-type':'text/html'});return r.end(page0)}
 const [,root,...rest]=p.split('/'),base=roots[root],f=base&&path.normalize(path.join(base,...rest));if(!f||!f.startsWith(path.normalize(base))||!fs.existsSync(f)){r.writeHead(404);return r.end()}
 r.writeHead(200,{'content-type':types[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r)})
await new Promise(k=>server.listen(8310,'127.0.0.1',k))
const browser=await chromium.launch({channel:'msedge',headless:true,args:['--use-angle=d3d11','--enable-gpu','--ignore-gpu-blocklist','--force_high_performance_gpu']}),page=await browser.newPage()
page.setDefaultTimeout(900000);page.on('pageerror',e=>console.log('ERR',e.stack));page.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,600))})
await page.goto('http://127.0.0.1:8310/');await page.waitForFunction('window.ready')
fs.mkdirSync(path.join(dist,'flora'),{recursive:true})
for(const [name,c] of Object.entries(species)){
 if(only&&!only.split(',').includes(name))continue
 const t=Date.now(),o=await page.evaluate(([u,c])=>make(u,c),['/scans/'+c.file,c]),bin=s=>Buffer.from(s,'base64'),f32=s=>{const b=bin(s);return new Float32Array(b.buffer.slice(b.byteOffset,b.byteOffset+b.length))},u32=s=>{const b=bin(s);return new Uint32Array(b.buffer.slice(b.byteOffset,b.byteOffset+b.length))}
 const d=new Document(),buf=d.createBuffer(),ship=c.ship||o.size
 const leaf=await sharp(bin(o.raw),{raw:{width:o.size,height:o.size,channels:4}}).resize(ship,ship).webp({quality:c.q||80,alphaQuality:80,effort:6,exact:true}).toBuffer()
 const m=d.createMaterial(name).setAlphaMode('MASK').setDoubleSided(true).setBaseColorTexture(d.createTexture('leaf').setImage(leaf).setMimeType('image/webp'))
 // The bark travels in the slot for glow, the only other colour picture glTF has.
 if(o.bark)m.setEmissiveTexture(d.createTexture('bark').setMimeType('image/webp').setImage(await sharp(bin(o.bark.split(',')[1])).removeAlpha().linear(c.barkTint||1,0).webp({quality:78,effort:6}).toBuffer())).setEmissiveFactor([1,1,1])
 const scene=d.createScene()
 for(const l of ['near','mid']){if(!o[l].tris)continue
  const g=o[l],a=(t,x)=>d.createAccessor().setType(t).setArray(x).setBuffer(buf)
  const p=d.createPrimitive().setMaterial(m).setIndices(a('SCALAR',u32(g.idx))).setAttribute('POSITION',a('VEC3',f32(g.pos))).setAttribute('NORMAL',a('VEC3',f32(g.nor))).setAttribute('TEXCOORD_0',a('VEC2',f32(g.uv))).setAttribute('COLOR_0',a('VEC3',f32(g.col))).setAttribute('_MIXIN',a('VEC3',f32(g.mix).map(x=>Math.min(1,x))))
  scene.addChild(d.createNode(l).setMesh(d.createMesh(l).addPrimitive(p)))}
 d.createExtension(EXTTextureWebP).setRequired(true)
 await d.transform(weld(),reorder({encoder:MeshoptEncoder}),quantize({quantizePosition:14,quantizeNormal:8,quantizeColor:8,quantizeTexcoord:14,quantizeGeneric:8}))
 d.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({method:EXTMeshoptCompression.EncoderMethod.QUANTIZE})
 const io=new NodeIO().registerExtensions([EXTMeshoptCompression,EXTTextureWebP,KHRMeshQuantization]).registerDependencies({'meshopt.encoder':MeshoptEncoder})
 const out=await io.writeBinary(d);fs.writeFileSync(path.join(dist,'flora',name+'.glb'),out)
 console.log(name,JSON.stringify(o.info),Math.round(out.length/1024)+' KB',((Date.now()-t)/1000).toFixed(1)+' s')
 if(process.env.LOOK){const u=await page.evaluate(([n,u,c])=>preview(n,u,c),[name,'/scans/'+c.file,c]);fs.writeFileSync(path.join(process.env.LOOK,name+'.jpg'),Buffer.from(u.split(',')[1],'base64'))}
}
await browser.close();server.close()
