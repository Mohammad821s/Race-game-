import fs from 'node:fs'
import {open,race} from '../tools/game.mjs'
const g=await open({light:'day',port:+process.env.PORT||8476,width:640,height:360})
try{await race(g.page)
 const r=await g.page.evaluate(async()=>{const {plant}=await import('/flora.js'),p=await plant('oak_big'),o={};for(const k in p.levels){const q=p.levels[k],a=q.attributes;o[k]={pos:[...a.position.array].map(v=>+v.toFixed(4)),mix:Array.from({length:a.mixin.count},(_,i)=>+a.mixin.getZ(i).toFixed(2)),uv:[...a.uv.array].map(v=>+v.toFixed(4)),ix:[...q.index.array]}}o.height=p.height;return o})
 fs.writeFileSync('tmp/oak_big.json',JSON.stringify(r));for(const k of['near','mid'])console.log(k,r[k].pos.length/3,'points',r[k].ix.length/3,'triangles, wood points',r[k].mix.filter(v=>v>.5).length)
}finally{await g.close()}
