// The loose pieces of the train: size, middle, material.   node trainlook.mjs
import {model} from './kitlib.mjs'
const M=await model('file:D:/Projects/_shibuya/cars/train/scene.gltf'),all=[]
for(const [pi,p]of M.parts.entries()){const n=p.pos.length/3,id=new Map(),of=new Int32Array(n);for(let i=0;i<n;i++){const k=p.pos.slice(i*3,i*3+3).map(v=>Math.round(v*2e4)).join();if(!id.has(k))id.set(k,i);of[i]=id.get(k)}
 const r=Int32Array.from({length:n},(_,i)=>i),f=i=>{while(r[i]!==i)i=r[i]=r[r[i]];return i};for(let i=0;i<p.ix.length;i+=3){const a=f(of[p.ix[i]]),b=f(of[p.ix[i+1]]),c=f(of[p.ix[i+2]]);r[b]=a;r[f(c)]=f(a)}
 const G=new Map();for(let i=0;i<p.ix.length;i+=3){const k=f(of[p.ix[i]]);let g=G.get(k);if(!g)G.set(k,g={pi,mat:p.mat.name,n:0,b:[1e9,1e9,1e9,-1e9,-1e9,-1e9],a:0});g.n++;for(let j=0;j<3;j++)for(let c=0;c<3;c++){const v=p.pos[p.ix[i+j]*3+c];g.b[c]=Math.min(g.b[c],v);g.b[c+3]=Math.max(g.b[c+3],v)}g.a+=p.mat.img?p.mat.img.d[(Math.floor((((p.uv[p.ix[i]*2+1]+p.uv[p.ix[i+1]*2+1]+p.uv[p.ix[i+2]*2+1])/3)%1+1)%1*p.mat.img.h)*p.mat.img.w+Math.floor((((p.uv[p.ix[i]*2]+p.uv[p.ix[i+1]*2]+p.uv[p.ix[i+2]*2])/3)%1+1)%1*p.mat.img.w))*4+3]:255}all.push(...G.values())}
console.log('pieces',all.length)
// those that cross a plane or are large
const X=[-1.025,-.175],w=g=>g.b[3]-g.b[0]
console.log('across the planes:');for(const g of all.filter(g=>X.some(x=>g.b[0]<x-.002&&g.b[3]>x+.002)).sort((a,b)=>w(b)-w(a)))console.log(g.mat.padEnd(11),'n',String(g.n).padStart(5),'alpha',(g.a/g.n|0),'x',g.b[0].toFixed(3),g.b[3].toFixed(3),'y',g.b[1].toFixed(3),g.b[4].toFixed(3),'z',g.b[2].toFixed(3),g.b[5].toFixed(3))
if(process.argv[2]==='all'){console.log('all by place:');for(const g of all.sort((a,b)=>a.b[0]-b.b[0]))console.log(g.mat.padEnd(11),'n',String(g.n).padStart(5),'alpha',(g.a/g.n|0),'x',g.b[0].toFixed(3),g.b[3].toFixed(3),'y',g.b[1].toFixed(3),g.b[4].toFixed(3),'z',g.b[2].toFixed(3),g.b[5].toFixed(3))}
