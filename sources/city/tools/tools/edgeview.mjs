// The ways beyond the edge from above, drawn over the town.  node edgeview.mjs <out> x,z,high ...
import {open,race,settle,draw,put} from './game.mjs'
import fs from 'node:fs'
const [out,...spots]=process.argv.slice(2),g=await open({port:+process.env.PORT||8392,light:'day',quality:'Balanced',width:1100,height:760}),p=g.page
const J=JSON.parse(fs.readFileSync('D:/Projects/_shibuya/wt/dist/zone/lanes.json')),L=[]
J.lanes.forEach((l,i)=>{let a=0,b=0;const q=[];for(let k=0;k<l.p.length;k+=2){a+=l.p[k];b+=l.p[k+1];q.push([a/100,b/100])}for(const [e,o]of[['e',q.at(-1)],['b',q[0]]])if(l[e]){let [x,z]=o;const r=[[x,z]];for(let k=0;k<l[e].length;k+=2){x+=l[e][k]/100;z+=l[e][k+1]/100;r.push([x,z])}L.push([i,e,r])}})
try{await race(p)
 await p.evaluate(L=>{const {T,scene}=window.__race.display.dbg,H=window.__zone.H;for(const [i,e,r]of L){const n=[];for(let k=1;k<r.length;k++){const a=r[k-1],b=r[k],l=Math.hypot(b[0]-a[0],b[1]-a[1])||1,x=(b[1]-a[1])/l*.35,z=-(b[0]-a[0])/l*.35,y=H(...a)+1.2,w=H(...b)+1.2;n.push(a[0]-x,y,a[1]-z,a[0]+x,y,a[1]+z,b[0]+x,w,b[1]+z,a[0]-x,y,a[1]-z,b[0]+x,w,b[1]+z,b[0]-x,w,b[1]-z)}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(n,3));const m=new T.Mesh(g,new T.MeshBasicMaterial({color:e==='e'?0xff0000:0x0060ff,side:2,depthTest:false,transparent:true}));m.renderOrder=99;m.frustumCulled=false;scene.add(m)}},L)
 let n=0;for(const s of spots){const [x,z,h]=s.split(',').map(Number);await put(p,[Math.max(-590,Math.min(590,x)),Math.max(-365,Math.min(365,z)),0]);await p.evaluate(([x,z,h])=>{window.__cam={p:[x,h,z+.5],t:[x,0,z],fov:60}},[x,z,h]);await settle(p,8000);await draw(p,2);await p.screenshot({path:`${out}_${n++}.png`})}
}catch(e){console.log('ERR',e.message.slice(0,400))}finally{await g.close()}
