// A thing that stands askew in its own frame is turned along its x axis, its far card is made as wide as the real thing.   node tools/kitturn.mjs <kit.bin> <id> [tone of the card 0-255]
import fs from 'node:fs'
import {MeshoptEncoder,MeshoptDecoder} from 'file:///D:/Projects/_lod-tools/node_modules/meshoptimizer/index.js'
await MeshoptEncoder.ready;await MeshoptDecoder.ready
const [,,file,id,tone]=process.argv,b=fs.readFileSync(file),n=b.readUInt32LE(4),head=JSON.parse(b.subarray(8,8+n).toString());let at=8+n;const parts=[],T=head.things
for(const k in T)for(const l of['near','far']){const q=T[k][l];let v=b.subarray(at,at+q[2]);at+=q[2];const x=b.subarray(at,at+q[3]);at+=q[3];parts.push([k,l,v,x])}
const get=(q,v)=>{const p=new Uint8Array(q[0]*20);MeshoptDecoder.decodeVertexBuffer(p,q[0],20,v);return p},N=parts.find(p=>p[0]===id&&p[1]==='near'),F=parts.find(p=>p[0]===id&&p[1]==='far'),q=T[id],pn=get(q.near,N[2]),pf=get(q.far,F[2]),dn=new DataView(pn.buffer),df=new DataView(pf.buffer),k=q.k/32767
const P=[];for(let i=0;i<q.near[0];i++)P.push([0,2,4].map(o=>dn.getInt16(i*20+o,true)*k))
// the direction it is longest in, seen from above
let sx=0,sz=0;for(const p of P){sx+=p[0]/P.length;sz+=p[2]/P.length}let xx=0,zz=0,xz=0;for(const p of P){const a=p[0]-sx,c=p[2]-sz;xx+=a*a;zz+=c*c;xz+=a*c}const A=.5*Math.atan2(2*xz,xx-zz),c=Math.cos(A),s=Math.sin(A);console.log(id,'askew by',(A*180/Math.PI).toFixed(1),'degrees')
const turn=(x,z)=>[c*x+s*z,-s*x+c*z];for(const p of P){const [x,z]=turn(p[0]-sx,p[2]-sz);p[0]=x;p[2]=z}
const box=[1e9,1e9,1e9,-1e9,-1e9,-1e9];for(const p of P)for(let j=0;j<3;j++){box[j]=Math.min(box[j],p[j]);box[j+3]=Math.max(box[j+3],p[j])}
const cx=(box[0]+box[3])/2,cz=(box[2]+box[5])/2;for(const p of P){p[0]-=cx;p[2]-=cz}box[0]-=cx;box[3]-=cx;box[2]-=cz;box[5]-=cz
const Q=[];for(let i=0;i<q.far[0];i++)Q.push([0,2,4].map(o=>df.getInt16(i*20+o,true)*k));let fx=0;for(const p of Q)fx=Math.max(fx,Math.abs(p[0]));for(const p of Q)p[0]*=box[3]/fx*1.01
const R=Math.max(...box.map(Math.abs),...Q.flat().map(Math.abs));for(const [D,L]of[[dn,P],[df,Q]])L.forEach((p,i)=>[0,2,4].forEach((o,j)=>D.setInt16(i*20+o,Math.round(p[j]/R*32767),true)))
for(let i=0;i<P.length;i++){const X=pn[i*20+8]<<24>>24,Z=pn[i*20+10]<<24>>24,[x,z]=turn(X,Z);dn.setInt8(i*20+8,Math.max(-127,Math.min(127,Math.round(x))));dn.setInt8(i*20+10,Math.max(-127,Math.min(127,Math.round(z))))}
if(tone)for(let i=0;i<Q.length;i++)for(let j=0;j<3;j++)pf[i*20+16+j]=+tone
q.k=+R.toFixed(4);console.log('box was',q.box.join(' '));q.box=box.map(v=>+v.toFixed(2));console.log('box now',q.box.join(' '))
for(const [o,pts,l]of[[N,pn,'near'],[F,pf,'far']]){o[2]=Buffer.from(MeshoptEncoder.encodeVertexBufferLevel(pts,q[l][0],20,2,0));q[l][2]=o[2].length}
const h=Buffer.from(JSON.stringify(head)),pad=(4-h.length%4)%4,h8=Buffer.alloc(8);h8.writeUInt32LE(0x3154494b,0);h8.writeUInt32LE(h.length+pad,4);fs.writeFileSync(file,Buffer.concat([h8,h,Buffer.alloc(pad,32),...parts.flatMap(p=>[p[2],p[3]])]));console.log('was',b.length,'now',fs.statSync(file).size)
