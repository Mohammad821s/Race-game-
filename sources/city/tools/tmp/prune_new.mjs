// the new cut as it will stand in flora.js, on plain arrays, and what is left loose by it
import fs from 'node:fs'
const O=JSON.parse(fs.readFileSync('tmp/oak_big.json')),LOW=3.7,RISE=+process.argv[2]||.2
export function cut(pos,mix,ix,low,rise=RISE){
 const over=(x,y,z)=>{const r=Math.hypot(x,z);return r<.45||y>low+rise*(r-.45)},card=new Int32Array(pos.length/3).fill(-1),mid=[],keep=[]
 for(let i=0;i<ix.length;i+=3)if(mix[ix[i]]<.5){let c=-1;for(let k=0;k<3;k++)c=Math.max(c,card[ix[i+k]]);if(c<0)c=mid.push([0,0,0,0])-1;for(let k=0;k<3;k++){const v=ix[i+k],m=mid[c];if(card[v]<0){card[v]=c;m[0]+=pos[v*3];m[1]+=pos[v*3+1];m[2]+=pos[v*3+2];m[3]++}}}
 for(let i=0;i<ix.length;i+=3){const c=card[ix[i]],m=mid[c];if(m?over(m[0]/m[3],m[1]/m[3],m[2]/m[3]):[0,1,2].some(k=>{const v=ix[i+k]*3;return over(pos[v],pos[v+1],pos[v+2])}))keep.push(ix[i],ix[i+1],ix[i+2])}
 return {keep,cards:mid.length,sizes:[...new Set(mid.map(m=>m[3]))]}}
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],len=a=>Math.hypot(...a)
for(const lev of['near','mid']){const {pos,mix,ix}=O[lev],{keep,cards,sizes}=cut(pos,mix,ix,LOW),P=v=>[pos[v*3],pos[v*3+1],pos[v*3+2]]
 const parts=list=>{const p=new Map(),f=a=>{while(p.get(a)!==a)a=p.get(a);return a},key=v=>P(v).map(q=>Math.round(q*500)).join();for(const v of list)p.set(key(v),key(v));for(let i=0;i<list.length;i+=3){const a=f(key(list[i]));for(const k of[1,2]){const b=f(key(list[i+k]));if(a!==b)p.set(b,a)}}const G=new Map();for(let i=0;i<list.length;i+=3){const k=f(key(list[i]));if(!G.has(k))G.set(k,[]);G.get(k).push(list[i],list[i+1],list[i+2])}return [...G.values()]}
 const wood=l=>{const o=[];for(let i=0;i<l.length;i+=3)if(mix[l[i]]>.5)o.push(l[i],l[i+1],l[i+2]);return o},pts=l=>{const o=[];for(let i=0;i<l.length;i+=3){const [a,b,c]=[P(l[i]),P(l[i+1]),P(l[i+2])];for(let u=0;u<=5;u++)for(let v=0;u+v<=5;v++)o.push([0,1,2].map(q=>(a[q]*u+b[q]*v+c[q]*(5-u-v))/5))}return o}
 const gap=(A,B)=>{let m=9;for(const a of A)for(const b of B){const d=len(sub(a,b));if(d<m)m=d}return m}
 const before=parts(wood(ix)).map(l=>({l,p:pts(l)})),after=parts(wood(keep)).map(l=>({l,p:pts(l)})),low=after.filter(a=>Math.min(...a.p.map(p=>p[1]))<6)
 const loose=low.map(a=>({n:a.l.length/3,at:[0,1,2].map(q=>(a.p.reduce((s,p)=>s+p[q],0)/a.p.length).toFixed(2)).join(),gap:Math.min(...after.filter(o=>o!==a).map(o=>gap(a.p,o.p)))})).filter(a=>a.gap>.12)
 console.log(lev,'triangles',ix.length/3,'->',keep.length/3,'cards',cards,'points per card',sizes.join(),'| wood parts',before.length,'->',after.length,'loose wood',JSON.stringify(loose))}
