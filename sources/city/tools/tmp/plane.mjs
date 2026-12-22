// all wall quads of one plane near a place: node tmp/plane.mjs x,z nx,nz [reach]
import fs from 'node:fs'
const DIST=(process.env.DIST||'D:/Projects/_shibuya/next/dist/'),[x,z]=process.argv[2].split(',').map(Number),[nx,nz]=process.argv[3].split(',').map(Number),R=+(process.argv[4]||6)
const {zoneIndex,buildChunk}=await import('file:///'+DIST+'zone/tokyo-build.js'),Z=JSON.parse(fs.readFileSync(DIST+'zone/zone.json','utf8')),cells=zoneIndex(Z,{size:250}).cells
const L=new Map()
for(const [key,cell]of cells){const [cx,cz]=key.split(',').map(Number);const g=buildChunk(Z,cell,{detail:true,step:9,want:{walls:true,ground:false,extra:true,signs:true}});let r;do r=g.next();while(!r.done);const o=r.value
 for(const k in o){const m=o[k];if(!m?.position)continue;const p=m.position,ix=m.index,to=m.tone;for(let i=0;i<ix.length;i+=3){const V=[0,1,2].map(q=>[p[ix[i+q]*3],p[ix[i+q]*3+1],p[ix[i+q]*3+2]]);if(V.some(v=>Math.hypot(v[0]-x,v[2]-z)>R*3))continue;if(V.some(v=>Math.abs((v[0]-x)*nx+(v[2]-z)*nz)>.25))continue
  const a=V[0],b=V[1],c=V[2],n=[(b[1]-a[1])*(c[2]-a[2])-(b[2]-a[2])*(c[1]-a[1]),0,(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0])],l=Math.hypot(...n)||1;if((n[0]*nx+n[2]*nz)/l<.95)continue
  const s=v=>(v[0]-x)*nz-(v[2]-z)*nx,ss=V.map(s),ys=V.map(v=>v[1]),off=V.map(v=>((v[0]-x)*nx+(v[2]-z)*nz).toFixed(3)),kk=[k,to?.slice(ix[i]*4,ix[i]*4+4).join(','),Math.min(...ss).toFixed(2),Math.max(...ss).toFixed(2),Math.min(...ys).toFixed(2),Math.max(...ys).toFixed(2),off[0]].join(' ');L.set(kk,1)}}}
console.log([...L.keys()].sort((a,b)=>+a.split(' ')[4]-+b.split(' ')[4]).join('\n'))
