// node tools/gpusplit.mjs <tier> <light> [old] : graphics cost of each kind of thing (picture without it, against the whole), at 3840x1774 and at 64x32 (corners only)
const [,,tier='Performance',light='day',old='new']=process.argv
process.env.DIST=old==='old'?'D:/Projects/_shibuya/old/dist/':process.env.DIST2||'D:/Projects/Race-game-/dist/'
if(process.env.SOFT){const lib=await import('file:///D:/Projects/_tokyo/tools/lib.mjs');lib.GPU.splice(0,lib.GPU.length,'--use-angle=swiftshader','--use-gl=angle','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--autoplay-policy=no-user-gesture-required')}
const {open,race,draw,put}=await import('file:///D:/Projects/_tokyo/tools/game.mjs')
const phone=!process.env.PC,g=await open({...(phone?{width:844,height:390,dpr:2.5,mobile:true}:{}),quality:tier,light,port:+process.env.PORT||8386})
try{await race(g.page)
 for(let k=0;k<400;k++){if(await g.page.evaluate(()=>!window.__zone?.stream||window.__zone.stream.pending===0))break;await draw(g.page,4)}
 const sum={};for(const s of (process.env.SPOTS||'scramble,meiji,dogenzaka,aoyama,r246').split(',')){await put(g.page,s);await draw(g.page,process.env.SOFT?3:12)
  const o=await g.page.evaluate(([soft,names])=>{const r=window.__race,p=r.currentProfile(),R=r.display.dbg.R,S=r.display.dbg.scene,gl=R.getContext(),px=new Uint8Array(4);r.display.camera('normal')
   const one=(w,h)=>{r.display.drive(r.all,1/60,w,h,null,p,0);gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px)},time=(w,h,n=24)=>{if(soft)n=3;for(let i=0;i<(soft?1:3);i++)one(w,h);const t=[];for(let i=0;i<n;i++){const a=performance.now();one(w,h);t.push(performance.now()-a)}return t.sort((a,b)=>a-b)[n>>2]}
   const W=soft?640:3840,H=soft?296:1774,G={};S.traverse(m=>{if(!(m.isMesh||m.isLineSegments||m.isPoints))return;let n=m.name||m.parent?.name||'',k=/^zone (walls|extra|ground|signs|road|paint|shade|wires|lit things|prop things)/.exec(n)?.[0]||(/^flora/.test(n)?'flora':/^kit/.test(n)?'kit':m.isInstancedMesh?'instanced '+(n||'?').split(' ')[0]:'other '+(names?n.slice(0,22):''));(G[k]||=[]).push(m)})
   const base=time(W,H,40),small=time(64,32,40),out={all:[base,small]}
   for(const k in G){const l=G[k],was=l.map(m=>m.layers.mask),b0=time(W,H,30);l.forEach(m=>m.layers.mask=0);const x=time(W,H,30);out[k]=[b0-x,0];l.forEach((m,i)=>m.layers.mask=was[i])}
   const again=time(W,H,40);out.all.push(again);const inst=[];S.traverse(m=>{if(m.isInstancedMesh&&m.count&&m.visible)inst.push([m.name,Math.round((m.geometry.index?.count||m.geometry.attributes.position.count)/3*m.count),m.count])});out.inst=inst;return out},[!!process.env.SOFT,!!process.env.NAMES])
  if(process.env.INST){console.log(s,o.inst.sort((a,b)=>b[1]-a[1]).slice(0,14).map(i=>i.join(' ')).join(' | '))}delete o.inst;for(const k in o){(sum[k]||=[0,0,0]);o[k].forEach((v,i)=>sum[k][i]+=v/ (process.env.SPOTS||'a,b,c,d,e').split(',').length)}}
 console.log(tier,light,old,'whole picture',sum.all.map(v=>v.toFixed(2)).join(' / '),'(big, tiny, big again)');for(const [k,v]of Object.entries(sum).filter(e=>e[0]!=='all').sort((a,b)=>b[1][0]-a[1][0]))if(Math.abs(v[0])>.04||Math.abs(v[1])>.04)console.log('  ',k.padEnd(26),'big',v[0].toFixed(2).padStart(6),' tiny',v[1].toFixed(2).padStart(6))
}finally{await g.close()}
