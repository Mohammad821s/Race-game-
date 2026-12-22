// The loose pieces of a material in a box of a car.   node pieces.mjs <id> <material regex> x0 y0 z0 x1 y1 z1 [n]      env RAW: as in the file; NEAR: how close counts as one (m)
import {model} from './kitlib.mjs'
import {load,loose,FLEET} from './fleetconv.mjs'
model.fine=true
const [,,id,re,...n]=process.argv,B=n.slice(0,6).map(Number),k={...FLEET.find(k=>k.id===id),...process.env.RAW?{fix:[],mirror:false}:{}},{parts}=await load(k),f=v=>v.toFixed(2),R=new RegExp(re),out=[]
for(const q of loose(parts.filter(p=>R.test(p.mat.name)||R.test(p.path)),+process.env.NEAR||0)){const m=[0,1,2].map(j=>(q.box[j]+q.box[j+3])/2);if(m.every((v,j)=>v>=B[j]&&v<=B[j+3]))out.push([q.tris.length,q.p.mat.name,q.box])}
console.log(out.length,'pieces');for(const [t,m,b]of out.sort((a,b)=>a[2][0]-b[2][0]).slice(0,+n[6]||40))console.log(String(t).padStart(6),m.padEnd(20),'x',f(b[0])+'..'+f(b[3]),'y',f(b[1])+'..'+f(b[4]),'z',f(b[2])+'..'+f(b[5]))
