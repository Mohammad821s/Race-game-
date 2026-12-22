// Every material of a car model as a line of text: triangles, colour, how rough, pictures, where it is (metres, x without its sign).   node fleetmats.mjs <id> [turn] [len] [regex: list the parts of these materials]
import {model} from './kitlib.mjs'
import {load,wheels,srgb,boxOf,FLEET} from './fleetconv.mjs'
model.fine=true
const [,,id,turn,len,re]=process.argv,k={...(FLEET.find(k=>k.id===id)||{id,src:'file:D:/Projects/_shibuya/cars/in/'+id+'.glb',len:4.5}),...turn?{turn:+turn}:{},...len?{len:+len}:{},...process.env.RAW?{fix:[],mirror:false}:{}}
const {parts,hit,from}=await load(k),b=boxOf(parts),by=new Map();for(const p of parts){let q=by.get(p.mat.name);if(!q)by.set(p.mat.name,q=[]);q.push(p)}
console.log(id,from|0,'triangles, box',[0,1,2].map(i=>(b[i+3]-b[i]).toFixed(2)).join(' x '));try{const w=wheels(k,parts,hit);console.log('wheels',w.drums.map(d=>`${d.x.toFixed(2)},${d.z.toFixed(2)} r ${(d.h/2).toFixed(3)} width ${(d.box[3]-d.box[0]).toFixed(2)}`).join(' | '),'base',(w.zr-w.zf).toFixed(3),'ground',w.ground.toFixed(3))}catch(e){console.log('wheels:',e.message)}
const f=v=>v.toFixed(2),rg=(a,b)=>`${f(a)}..${f(b)}`
for(const [n,l]of[...by].sort((a,b)=>b[1].reduce((s,p)=>s+p.ix.length,0)-a[1].reduce((s,p)=>s+p.ix.length,0))){const m=l[0].mat,c=boxOf(l),x=Math.max(Math.abs(c[0]),Math.abs(c[3])),x0=l.reduce((s,p)=>{for(let i=0;i<p.pos.length;i+=3)s=Math.min(s,Math.abs(p.pos[i]));return s},9)
 console.log(`${String(l.reduce((s,p)=>s+p.ix.length/3,0)|0).padStart(7)} ${n.slice(0,44).padEnd(44)} ${srgb(m.f.slice(0,3)).map(v=>Math.round(v*255)).join().padEnd(12)}${m.f[3]<1?'a'+m.f[3].toFixed(2):'     '} ${m.mode.padEnd(6)}r${f(m.rough)} m${f(m.metal)}${m.trans?' t'+f(m.trans):''}${m.pic?' pic'+m.pic.l[0].w:''}${m.mrm?' rm'+m.mrm.l[0].w:''}${m.nrm?' nrm'+m.nrm.l[0].w:''} x ${rg(x0,x)} y ${rg(c[1],c[4])} z ${rg(c[2],c[5])} (${l.length})`)
 if(re&&new RegExp(re,'i').test(n))for(const p of l){const c=boxOf([p]);console.log('            - '+p.path.slice(-90)+'  '+(p.ix.length/3|0)+'  x '+rg(c[0],c[3])+' y '+rg(c[1],c[4])+' z '+rg(c[2],c[5]))}}
