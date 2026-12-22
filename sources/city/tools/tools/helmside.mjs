// On which side a car has its steering wheel (-x left, +x right, front to the north).   node helmside.mjs id=turn=len ...
import {load} from './fleetconv.mjs'
for(const a of process.argv.slice(2)){const [id,turn,len]=a.split('='),{parts}=await load({id,src:'file:D:/Projects/_shibuya/cars/in/'+id+'.glb',turn:+turn,len:+len}),out=[]
 for(const p of parts){const n=p.pos.length/3,par=new Uint32Array(n).map((_,i)=>i),find=i=>{while(par[i]!==i)i=par[i]=par[par[i]];return i},at=new Map();for(let i=0;i<n;i++){const k=[0,1,2].map(c=>Math.round(p.pos[i*3+c]*2e3)).join();if(at.has(k))par[find(i)]=find(at.get(k));else at.set(k,i)}for(let i=0;i<p.ix.length;i+=3){par[find(p.ix[i])]=find(p.ix[i+1]);par[find(p.ix[i+1])]=find(p.ix[i+2])}
  const by=new Map();for(let i=0;i<n;i++){const r=find(i);let b=by.get(r);if(!b)by.set(r,b=[9,9,9,-9,-9,-9]);for(let c=0;c<3;c++){const v=p.pos[i*3+c];b[c]=Math.min(b[c],v);b[c+3]=Math.max(b[c+3],v)}}
  for(const b of by.values()){const w=b[3]-b[0],h=b[4]-b[1],d=b[5]-b[2],x=(b[0]+b[3])/2,y=(b[1]+b[4])/2;if(w>.29&&w<.5&&h>.18&&h<.48&&d<.34&&Math.abs(Math.abs(x)-.36)<.2&&y>.65&&y<1.45&&(b[2]+b[5])/2<.1)out.push([p.mat.name,x.toFixed(2),y.toFixed(2),((b[2]+b[5])/2).toFixed(2),w.toFixed(2),h.toFixed(2),d.toFixed(2)].join(' '))}}
 console.log(id,'|',out.slice(0,7).join(' | '))}
