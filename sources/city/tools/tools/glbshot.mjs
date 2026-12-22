// A raw model: its meshes as a list, then pictures.   node glbshot.mjs <file.glb> <outprefix> '<json list of shots>' [w] [h]     PICS=1: its pictures too
import fs from 'node:fs'
import {serve,chromium,GPU} from './lib.mjs'
const [,,file,out,list='[]',w='1200',h='700']=process.argv,port=+process.env.PORT||8447,at=file.lastIndexOf('/')
const server=await serve({'/':'D:/Projects/_shibuya/wt/dist/','/bake/':'D:/Projects/_shibuya/bake/','/f/':file.slice(0,at+1)},port),b=await chromium.launch({channel:'msedge',headless:true,args:GPU}),p=await b.newPage();p.on('pageerror',e=>console.log('PAGEERROR',e.message.slice(0,300)));p.on('console',m=>{if(m.type()==='error'&&!/404/.test(m.text()))console.log('ERR',m.text().slice(0,300))})
try{await p.goto(`http://127.0.0.1:${port}/bake/glb.html`);await p.waitForFunction(()=>window.ready,null,{timeout:15000});const L=await p.evaluate(u=>window.open_(u),'/f/'+file.slice(at+1));if(!process.env.QUIET)for(const m of L)console.log(m.name.slice(0,46).padEnd(46),String(m.tris|0).padStart(6),m.mat.padEnd(18),String(m.map).padEnd(10),m.color.join(','),'op',m.op,m.tr?'T':'',m.side,m.min.join(','),'..',m.max.join(','),m.vc?'VC':'')
 let i=0;for(const s of JSON.parse(list)){const d=await p.evaluate(a=>window.shot(...a),[s,+w,+h]);fs.writeFileSync(`${out}_${i++}.jpg`,Buffer.from(d.split(',')[1],'base64'))}
 if(process.env.PICS)for(const [n,W,H,d]of await p.evaluate(()=>window.pics())){fs.writeFileSync(`${out}_pic_${n.replace(/\W+/g,'_')}.png`,Buffer.from(d.split(',')[1],'base64'));console.log('picture',n,W,H)}
}finally{await b.close();server.close()}
