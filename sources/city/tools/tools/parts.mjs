// node parts.mjs <file.glb|ph name> ...   every mesh of a model: name, material, triangles, place and size (model units)
import {NodeIO} from 'file:///D:/Projects/_lod-tools/node_modules/@gltf-transform/core/dist/index.js'
import {ALL_EXTENSIONS} from 'file:///D:/Projects/_lod-tools/node_modules/@gltf-transform/extensions/dist/index.js'
import * as F from 'file:///D:/Projects/_lod-tools/node_modules/@gltf-transform/functions/dist/index.js'
import {MeshoptDecoder} from 'file:///D:/Projects/_lod-tools/node_modules/meshoptimizer/index.js'
import {createRequire} from 'node:module'
const draco=createRequire('D:/Projects/_lod-tools/x.js')('draco3dgltf'),io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.decoder':MeshoptDecoder,'draco3d.decoder':await draco.createDecoderModule()})
for(const a of process.argv.slice(2)){const f=/^city:/.test(a)?`D:/Projects/Race-game-/sources/city/${a.slice(5)}.glb`:/^[a-z]{2}\d+$/.test(a)?`D:/Projects/_shibuya/models/sf/${a}.glb`:`D:/Projects/_shibuya/models/ph/${a}/model.gltf`,d=await io.read(f);console.log('==',a)
 let n=0;for(const q of d.getRoot().listNodes()){const m=q.getMesh();if(!m)continue;const b=F.getBounds(q),t=m.listPrimitives().reduce((s,p)=>s+(p.getIndices()?.getCount()??p.getAttribute('POSITION').getCount())/3,0)
  if(n++<60)console.log(String(n-1).padStart(3),q.getName().slice(0,34).padEnd(34),m.listPrimitives().map(p=>p.getMaterial()?.getName().slice(0,18)+(p.getMaterial()?.getAlphaMode()!=='OPAQUE'?'*':'')+(p.getMaterial()?.getEmissiveTexture()?'+E':'')).slice(0,4).join(','),Math.round(t),'at',b.min.map((v,k)=>((v+b.max[k])/2).toFixed(2)).join(' '),'size',b.max.map((v,k)=>(v-b.min[k]).toFixed(2)).join(' '))}}
