// node tools/profdiff.mjs phone : functions whose time per picture grew most, new against old
import fs from 'node:fs'
const p=process.argv[2]||'phone',R=k=>JSON.parse(fs.readFileSync(`D:/Projects/_shibuya/tmp/prof_${k}_${p}.json`)),A=R('new'),B=R('old')
// line numbers move between versions: compare by name and file
const fold=o=>{const m={};for(const k in o){const n=k.replace(/:\d+$/,k.includes('three')?k.match(/:\d+$/)[0]:'');m[n]=(m[n]||0)+o[k]}return m},a=fold(A),b=fold(B),sum=o=>Object.values(o).reduce((x,y)=>x+y,0)
console.log('sum',sum(a).toFixed(1),sum(b).toFixed(1));const l=[...new Set([...Object.keys(a),...Object.keys(b)])].map(k=>[k,a[k]||0,b[k]||0]).sort((x,y)=>(y[1]-y[2])-(x[1]-x[2]))
for(const [k,x,y]of l.slice(0,+process.env.TOP||34))console.log((x-y).toFixed(2).padStart(6),x.toFixed(2).padStart(6),y.toFixed(2).padStart(6),k)
