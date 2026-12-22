// Which part of the scene costs processor time at a place: node cpusplit.mjs <phone|high> <light> <spot> [old].  Each group is hidden in turn, always against the whole measured just before.
process.env.DIST=process.argv[5]==='old'?'D:/Projects/_shibuya/old/dist/':'D:/Projects/Race-game-/dist/'
const {open,race,draw,put}=await import('file:///D:/Projects/_tokyo/tools/game.mjs')
const [,,prof='phone',light='day',spot='r246']=process.argv
const P={phone:{width:844,height:390,dpr:2.5,cpu:6,mobile:true,quality:'Performance'},high:{quality:'High'}}[prof]
const g=await open({...P,light,port:+process.env.PORT||8383})
try{await race(g.page);for(let k=0;k<200;k++){if(await g.page.evaluate(()=>!window.__zone?.stream||window.__zone.stream.pending===0))break;await draw(g.page,6)}
 await put(g.page,spot.includes('/')?spot.split('/').map(Number):spot);await g.page.evaluate(()=>window.__race.display.camera('normal'));await draw(g.page,60)
 for(let k=0;k<200;k++){if(await g.page.evaluate(()=>!window.__zone?.stream||window.__zone.stream.pending===0))break;await draw(g.page,6)}
 const r=await g.page.evaluate(()=>{const r=window.__race,S=r.display.dbg.scene,R=r.display.dbg.R,gl=R.getContext(),p=r.currentProfile(),k=Math.min(devicePixelRatio,p.scale,Math.sqrt(p.pixels/(innerWidth*innerHeight))),w=Math.round(innerWidth*k),h=Math.round(innerHeight*k),px=new Uint8Array(4),b=r.all[0],bx=b.x,bz=b.z
  const run=n=>{const a=[];for(let i=0;i<n;i++){b.x=bx+Math.sin(b.a)*.4*(i%20);b.z=bz-Math.cos(b.a)*.4*(i%20);gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);const t=performance.now();r.display.drive(r.all,1/60,w,h,null,p,0);a.push(performance.now()-t)}a.sort((x,y)=>x-y);return a[n>>1]}
  const groups={};S.traverse(o=>{if((o.isMesh||o.isLine||o.isPoints)&&o.visible){let k=o.name||'(no name) '+(o.parent?.name||o.material?.type||'');k=k.replace(/ -?\d+,-?\d+.*$/,'').replace(/\d+$/,'');(groups[k]||=[]).push(o)}})
  run(60);const all=run(60),out=[];for(const k in groups){const whole=run(24),was=groups[k].map(o=>o.layers.mask);for(const o of groups[k])o.layers.mask=0;run(4);const t=run(24);groups[k].forEach((o,i)=>o.layers.mask=was[i]);out.push([k,groups[k].length,+(whole-t).toFixed(2)])}
  return {all:+all.toFixed(1),out:out.sort((a,b)=>b[2]-a[2]).slice(0,16)}})
 console.log(prof,light,spot,process.argv[5]||'new','whole',r.all,'ms');for(const l of r.out)console.log(String(l[2]).padStart(7),'ms ',l[0],'x'+l[1])
}finally{await g.close()}
