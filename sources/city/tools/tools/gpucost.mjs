// node tools/gpucost.mjs <soft|gpu> <tier> <light> [old] : what one picture costs the graphics side, processor left out
// soft = software renderer at 640x296; gpu = this PC's card at 3840x1774, waiting for the card each time
import {createRequire} from 'node:module'
import fs from 'node:fs'
const [,,kind='soft',tier='Performance',light='day',old='new']=process.argv,soft=kind==='soft'
process.env.DIST=old==='old'?'D:/Projects/_shibuya/old/dist/':process.env.DIST2||'D:/Projects/Race-game-/dist/'
const lib=await import('file:///D:/Projects/_tokyo/tools/lib.mjs');if(soft)lib.GPU.splice(0,lib.GPU.length,'--use-angle=swiftshader','--use-gl=angle','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--autoplay-policy=no-user-gesture-required')
const {open,race,draw,put}=await import('file:///D:/Projects/_tokyo/tools/game.mjs')
const g=await open({width:844,height:390,dpr:2.5,mobile:true,quality:tier,light,port:+process.env.PORT||8385,query:/rain/.test(process.env.W||'')?'cloud=.9&rain=1&wind=.4&direction=1&fog=0&lightning=0':''})
try{await race(g.page)
 for(let k=0;k<400;k++){if(await g.page.evaluate(()=>!window.__zone?.stream||window.__zone.stream.pending===0))break;await g.page.evaluate(()=>{const r=window.__race,p=r.currentProfile();r.display.drive(r.all,1/60,64,32,null,p,0)})}
 const size=process.env.SIZE?process.env.SIZE.split('x').map(Number):null,out=[];for(const s of (process.env.SPOTS||'scramble,meiji,dogenzaka,aoyama,r246').split(',')){await put(g.page,s);out.push([s,await g.page.evaluate(([w,h,n])=>{const r=window.__race,p=r.currentProfile(),gl=r.display.dbg.R.getContext(),px=new Uint8Array(4);r.display.camera('normal');const one=()=>{r.display.drive(r.all,1/60,w,h,null,p,0);gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px)};for(let i=0;i<4;i++)one();const t=[];for(let i=0;i<n;i++){const a=performance.now();one();t.push(performance.now()-a)}t.sort((a,b)=>a-b);return +t[n>>1].toFixed(2)},size?[...size,soft?9:40]:soft?[640,296,9]:[3840,1774,40])])}
 console.log(kind,tier,light,old,process.env.SIZE||'',out.map(o=>o.join(' ')).join(' | '),'mean',(out.reduce((a,o)=>a+o[1],0)/out.length).toFixed(2),'ms',g.log.filter(l=>/PAGEERROR|^error/.test(l)).slice(0,2).join(' ').slice(0,200))
}finally{await g.close()}
