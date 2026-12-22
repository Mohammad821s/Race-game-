// The far picture of a thing that comes in several colours takes the colour of the single thing too (kind 4 instead of 2 in its points).   node tools/kitpaint.mjs <kit.bin> <id,id>
import fs from 'node:fs'
import {MeshoptEncoder} from 'file:///D:/Projects/_lod-tools/node_modules/meshoptimizer/index.js'
import {MeshoptDecoder} from 'file:///D:/Projects/_lod-tools/node_modules/meshoptimizer/index.js'
await MeshoptEncoder.ready;await MeshoptDecoder.ready
const [,,file,ids]=process.argv,b=fs.readFileSync(file),n=b.readUInt32LE(4),head=JSON.parse(b.subarray(8,8+n).toString()),want=new Set(ids.split(','));let at=8+n;const parts=[]
for(const id in head.things)for(const l of['near','far']){const q=head.things[id][l];let v=b.subarray(at,at+q[2]);at+=q[2];const x=b.subarray(at,at+q[3]);at+=q[3]
 if(l==='far'&&want.has(id)){const pts=new Uint8Array(q[0]*20);MeshoptDecoder.decodeVertexBuffer(pts,q[0],20,v);let k=0;for(let i=0;i<q[0];i++)if(pts[i*20+19]===2){pts[i*20+19]=4;k++}v=Buffer.from(MeshoptEncoder.encodeVertexBufferLevel(pts,q[0],20,2,0));q[2]=v.length;console.log(id,'painted points',k,'of',q[0])}
 parts.push(v,x)}
const h=Buffer.from(JSON.stringify(head)),pad=(4-h.length%4)%4,h8=Buffer.alloc(8);h8.writeUInt32LE(0x3154494b,0);h8.writeUInt32LE(h.length+pad,4);fs.writeFileSync(file,Buffer.concat([h8,h,Buffer.alloc(pad,32),...parts]));console.log('was',b.length,'now',fs.statSync(file).size)
