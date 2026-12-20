// How fast the game runs, and whether two versions look the same. How to read it: docs/performance.md.
//   node scripts/perf.mjs bench <out.json> [--dist folder] [--tiers Performance,Balanced,High,Ultra] [--cpu 1,4,6] [--device phone] [--software]
//   node scripts/perf.mjs shots <folder> [--dist folder] [--tiers ..] [--tracks 0,1,..] pictures of every scene, same race, same seed
//   node scripts/perf.mjs cars <folder> [--dist folder] [--only id,id] [--tiers Balanced] every car: garage twice, and close up in a race
//   node scripts/perf.mjs diff <folder A> <folder B>      exits with 1 when anything is past the limits below
//   node scripts/perf.mjs scenery <folder> [--dist folder] [--tracks ..] [--tiers ..] [--lights day,night] [--software] [--save]
//        every track: plants, buildings, mountains, props still there? Exits with 1 when something is gone against scripts/perf/scenery.json.
//        --software draws with the picture formats of phones (ASTC, ETC2). --save makes this run the one to compare with.
//   node scripts/perf.mjs table <before.json> [after.json]
// It is this PC's graphics card in headless Edge, NOT a phone. Draw calls, triangles and memory are exact and true everywhere; times
// are for comparing two versions, at full speed and with the processor slowed 4 and 6 times. Phones: the report in Settings, Performance.
import fs from 'node:fs'
import path from 'node:path'
import {pathToFileURL} from 'node:url'
import {survey,losses,KINDS} from './perf/scenery.mjs'
import {launch,serve,open,race,tick,hold,picture,garage,compare,DIST,CLEAR,STORM} from './perf/kit.mjs'
const [,,job,...rest]=process.argv,args=[],opt={}
for(let i=0;i<rest.length;i++)if(rest[i].startsWith('--'))opt[rest[i].slice(2)]=rest[i+1]&&!rest[i+1].startsWith('--')?rest[++i]:true;else args.push(rest[i])
const dist=path.resolve(opt.dist||DIST)+path.sep,tiers=(opt.tiers||'Performance,Balanced,High,Ultra').split(','),device=opt.device||'phone'
const keys=(page,k,lane=0)=>page.evaluate(([k,lane])=>{window.__keys=k;window.__lane=lane},[k,lane])
// Each scene goes on from the one before it. [name, what happens first]
const dry=[
 ['garage',async()=>{}],
 ['grid',async p=>{await race(p);await tick(p,30)}],
 ['road',async p=>{await tick(p,150+14*60)}],
 ['cockpit',async p=>{await p.evaluate(()=>__race.setCamera('cockpit'));await tick(p,60)}],
 ['crash',async p=>{await p.evaluate(()=>__race.setCamera('normal'));await tick(p,20);await keys(p,{turn:1,gas:true});await tick(p,50)}],
 ['drift',async p=>{await keys(p,{gas:false,brake:true});await tick(p,200);await keys(p,{gas:true,brake:true,turn:1});await tick(p,150)}]
]
const wet=[['rain night',async p=>{await race(p);await tick(p,180+10*60)}]]
// Past one of these a picture counts as changed: mean difference, share of pixels off by more than 8 of 255, worst 16x16 patch.
export const limits={mean:.35,over8:.4,patch:12}
const past=d=>d.mean>limits.mean||d.over8>limits.over8||d.patch>limits.patch

async function measure(page,scene,frames,cpu){
 const cdp=await page.context().newCDPSession(page);await cdp.send('Emulation.setCPUThrottlingRate',{rate:cpu})
 const r=await page.evaluate(async([garage,frames])=>{
  const perf=await import('./perf.js').catch(()=>null)
  const one=garage?()=>{window.__hold=false;__race.setAngle(1+Math.random());const was=window.requestAnimationFrame;window.requestAnimationFrame=()=>0;try{__frame(__now())}finally{window.requestAnimationFrame=was;window.__hold=true}}:()=>__tick()
  for(let i=0;i<8;i++){one();await new Promise(requestAnimationFrame)}
  const js=[],all=[];let was=__now()
  for(let i=0;i<frames;i++){const a=__now();one();js.push(__now()-a);await new Promise(requestAnimationFrame);const b=__now();all.push(b-was);was=b}
  // The shares of the systems on their own: measuring them costs a little.
  let parts=null,gpu=null
  if(perf&&!garage){window.__realtime=true;perf.clearFrames();perf.measure(true);for(let i=0;i<Math.min(60,frames);i++){__tick();await new Promise(requestAnimationFrame)};const c=perf.report({canvas:document.querySelector('canvas'),game:()=>({})}).cost;parts=c.cpuMs;gpu=c.gpuMs;perf.measure(false);window.__realtime=false}
  // Versions before v16.38 have no perf.js: the race goes on just as far, or the next scenes would not be the same place.
  else if(!garage)for(let i=0;i<Math.min(60,frames);i++){__tick();await new Promise(requestAnimationFrame)}
  const q=(l,k)=>{const s=[...l].sort((a,b)=>a-b);return +s[Math.floor((s.length-1)*k)].toFixed(2)}
  return {js50:q(js,.5),js95:q(js,.95),frame50:q(all,.5),frame95:q(all,.95),worst:q(all,1),parts,gpu}
 },[scene==='garage',frames])
 await cdp.send('Emulation.setCPUThrottlingRate',{rate:1});await cdp.detach();return r
}
async function counts(page,scene){
 return page.evaluate(garage=>{
  const R=__race.display.dbg.R,gl=R.getContext()
  const one=garage?()=>{window.__hold=false;__race.setAngle(2.37);const was=window.requestAnimationFrame;window.requestAnimationFrame=()=>0;try{__frame(__now())}finally{window.requestAnimationFrame=was;window.__hold=true}}:()=>__tick()
  // Four frames: some passes only run every second or fourth one.
  let calls=0,tris=0,programs=0,binds=0;const n=4;for(let i=0;i<n;i++){__count(gl,true);one();const t=__count(gl,false);calls+=t.calls;tris+=t.tris;programs+=t.programs;binds+=t.binds}
  const up=__mem.uploadBytes;for(let i=0;i<n;i++)one()
  const MB=x=>+(x/1048576).toFixed(1),m=__mem;return {calls:Math.round(calls/n),tris:Math.round(tris/n),programs:Math.round(programs/n),binds:Math.round(binds/n),uploadKB:Math.round((m.uploadBytes-up)/n/1024),
   texMB:MB(m.tex),packedMB:MB(m.compressed),targetMB:MB(m.rt),bufferMB:MB(m.buf),heapMB:performance.memory?MB(performance.memory.usedJSHeapSize):null,geometries:R.info.memory.geometries,textures:R.info.memory.textures,shaders:R.info.programs.length}
 },scene==='garage')
}
if(job==='bench'){
 const out={dist,device,software:!!opt.software,when:new Date().toISOString().slice(0,10),rows:[]},cpus=String(opt.cpu||'1,4,6').split(',').map(Number),frames=+(opt.frames||(opt.software?24:90)),only=opt.scenes?.split(',')
 const browser=await launch({software:!!opt.software}),server=await serve(dist)
 for(const quality of tiers)for(const [light,query,scenes] of [['day',CLEAR,dry],['night',STORM,wet]]){
  if(only&&!scenes.some(([n])=>only.includes(n)))continue
  const o=await open(browser,server,{device,quality,light,query,track:+(opt.track||0),car:+(opt.car||0),count:+(opt.count||6)});await hold(o.page)
  for(const [scene,run] of scenes){
   await run(o.page);if(only&&!only.includes(scene))continue
   const row={quality,scene,...await counts(o.page,scene)};if(!opt.counts)for(const cpu of cpus)row['cpu'+cpu]=await measure(o.page,scene,frames,cpu)
   out.rows.push(row);console.log(quality,scene,row.calls+' draws',row.tris+' tris',Math.round(row.texMB+row.packedMB)+' MB textures',(opt.counts?[]:cpus).map(c=>`x${c}: js ${row['cpu'+c].js50}/${row['cpu'+c].js95} frame ${row['cpu'+c].frame50}/${row['cpu'+c].frame95}`).join('  '),'gpu',row['cpu'+cpus[0]]?.gpu)
  }
  if(o.log.length)console.log('  LOG',[...new Set(o.log)].slice(0,4).join('\n  '))
  await o.close();fs.writeFileSync(args[0],JSON.stringify(out,null,1))
 }
 await browser.close();server.close()
}
if(job==='shots'){
 fs.mkdirSync(args[0],{recursive:true});const browser=await launch(),server=await serve(dist)
 for(const track of String(opt.tracks||'0').split(',').map(Number))for(const quality of tiers)for(const [light,query,scenes] of [['day',CLEAR,dry],['night',STORM,wet],...(opt.more?[['sunset',CLEAR,wet],['night',CLEAR,wet],['day',STORM,wet]]:[])]){
  const o=await open(browser,server,{device,quality,light,query,track,car:track>5?27:+(opt.car||0)});await hold(o.page)
  for(const [scene,run] of scenes){await run(o.page)
   const name=scene==='rain night'?light+(query===STORM?' rain':' dry'):scene
   for(const k of scene==='garage'?[0]:[0,1,2]){if(k)await tick(o.page,k===1?7:23);fs.writeFileSync(path.join(args[0],`${track} ${quality} ${name} ${k}.png`),scene==='garage'?await garage(o.page):await picture(o.page))}}
  console.log('shots',track,quality,light,query===STORM?'rain':'dry',[...new Set(o.log)].slice(0,3).join(' | '));await o.close()
 }
 await browser.close();server.close()
}
if(job==='cars'){
 fs.mkdirSync(args[0],{recursive:true});const {cars}=await import(pathToFileURL(dist+'cars.js').href),server=await serve(dist),list=[...cars.keys()].filter(i=>!opt.only||opt.only.split(',').includes(cars[i][0]))
 // A camera fixed to the car: position, target, lens.
 const views={front:[[2.7,1.3,-4.6],[0,.5,0],40],rear:[[-2.7,1.4,4.6],[0,.5,0],40],wheel:[[3.1,.7,-2.2],[.6,.45,-1.2],30],cabin:[[0,1.25,-2.6],[0,.75,0],36]}
 const quality=tiers.length===1?tiers[0]:'Balanced'
 const work=async()=>{const browser=await launch();let i;while((i=list.shift())!==undefined){const id=cars[i][0],save=(n,b)=>fs.writeFileSync(path.join(args[0],`${id} ${quality} ${n}.png`),b)
  try{
   const formula=cars[i][4]===6,o=await open(browser,server,{device,quality,car:i,count:2,track:formula?6:0,paints:opt.painted?cars.map(()=>'arctic'):[]}),{page}=o;await hold(page)
   save('garage',await garage(page));save('garage back',await garage(page,5.4))
   await race(page);await tick(page,330)
   for(const [n,[pos,look,fov]] of Object.entries(views)){await page.evaluate(([pos,look,fov])=>{const r=__race.display.dbg.rigs[0].group;window.__shot=C=>{r.updateMatrixWorld(true);const w=q=>r.localToWorld(new __T.Vector3(...q));C.position.copy(w(pos));C.lookAt(w(look));C.fov=fov;C.updateProjectionMatrix()}},[pos,look,fov]);save(n,await picture(page))}
   await page.evaluate(()=>{window.__shot=null;__race.setCamera('cockpit')});await tick(page,20);save('cockpit',await picture(page))
   // The two light models, from where the race shows them, through a long lens.
   for(const [n,d] of [['light',60],['very light',160]]){await page.evaluate(d=>{const p=__race.all[0];window.__shot=C=>{C.position.set(p.x-Math.sin(p.a)*d+3,3,p.z+Math.cos(p.a)*d);C.lookAt(p.x,.6,p.z);C.fov=320/d;C.updateProjectionMatrix()};__race.setCamera('normal')},d);await tick(page,1);save(n,await picture(page))}
   console.log(id,[...new Set(o.log)].slice(0,3).join(' | '));await o.close()
  }catch(e){console.log('FAIL',id,e.message.slice(0,300))}
 }await browser.close()}
 await Promise.all(Array.from({length:+(opt.jobs||3)},work));server.close()
}
if(job==='scenery'){
 fs.mkdirSync(args[0],{recursive:true});const server=await serve(dist),out={},jobs=[],file=new URL('./perf/scenery.json',import.meta.url),soft=!!opt.software
 for(const track of String(opt.tracks||'0,1,2,3,4,5,6,7').split(',').map(Number))for(const quality of tiers)for(const light of (opt.lights||'day,night').split(','))jobs.push({track,quality,light,device,folder:args[0]})
 const work=async()=>{const browser=await launch({software:soft});let j;while(j=jobs.shift()){const key=`${j.track} ${j.quality} ${j.light}`
  for(let go=2;go--;)try{out[key]=await survey(browser,server,j);break}catch(e){console.log(key,'again:',e.message.slice(0,200));if(!go)out[key]={spots:[],planted:{},log:['did not run: '+e.message.slice(0,200)]}}
  const s=out[key].spots,f=k=>k+' '+(s.reduce((n,q)=>n+q[k].px,0)/(s.length||1)).toFixed(1)+' % '+Math.round(s.reduce((n,q)=>n+q[k].calls,0)/(s.length||1))+'/'+Math.round(s.reduce((n,q)=>n+q[k].tris,0)/(s.length||1)/1000)+'k'
  console.log(key.padEnd(22),KINDS.map(f).join('  '),out[key].log.join(' | ').slice(0,200))}await browser.close()}
 await Promise.all(Array.from({length:+(opt.jobs||3)},work));server.close();fs.writeFileSync(path.join(args[0],'scenery.json'),JSON.stringify(out))
 if(opt.save)fs.writeFileSync(file,JSON.stringify(Object.fromEntries(Object.entries(out).sort(([a],[b])=>a<b?-1:1).map(([k,{spots,planted}])=>[k,{spots,planted}]))).replaceAll('},"','},\n"'))
 const was=JSON.parse(fs.readFileSync(opt.against||file)),list=losses(was,out),n=Object.keys(out).filter(k=>was[k]).length
 console.log(list.length?'GONE OR THINNER\n'+list.join('\n'):`Everything stands: ${n} of ${Object.keys(out).length} compared`);process.exitCode=list.length||!n?1:0
}
if(job==='diff'){
 const [A,B]=args,names=fs.readdirSync(A).filter(f=>f.endsWith('.png')),heat=path.join(B,'heat'),list=[];fs.mkdirSync(heat,{recursive:true});let missing=0
 for(const n of names){if(!fs.existsSync(path.join(B,n))){missing++;console.log('MISSING',n);continue}
  list.push([n,await compare(fs.readFileSync(path.join(A,n)),fs.readFileSync(path.join(B,n)),path.join(heat,n))])}
 list.sort((a,b)=>b[1].patch-a[1].patch||b[1].mean-a[1].mean);const bad=list.filter(([,d])=>past(d)).length
 for(const [n,d] of opt.all?list:list.slice(0,+(opt.top||12)))console.log((past(d)?'PAST ':'ok   ')+n.padEnd(44),JSON.stringify(d))
 const m=k=>Math.max(...list.map(([,d])=>d[k]));console.log(`${names.length} pictures, ${bad} past the limits, ${missing} missing; worst mean ${m('mean')}, worst share over 8: ${m('over8')} %, worst patch ${m('patch')}`)
 process.exitCode=bad||missing?1:0
}
if(job==='table'){
 const [a,b]=args.map(f=>f&&JSON.parse(fs.readFileSync(f))),find=(t,r)=>t?.rows.find(x=>x.quality===r.quality&&x.scene===r.scene),two=(x,y,f=v=>v)=>y===undefined?f(x):f(x)+' → '+f(y)
 const k=v=>(v/1000).toFixed(0)+'k',cpus=Object.keys(a.rows[0]).filter(x=>x.startsWith('cpu'))
 console.log('| Tier | Scene | Draw calls | Triangles | Textures MB | Buffers MB | '+cpus.map(c=>`JS ms p50/p95 ×${c.slice(3)}`).join(' | ')+' |\n|---|---|---|---|---|---|'+cpus.map(()=>'---|').join(''))
 for(const r of a.rows){const s=find(b,r);console.log(`| ${r.quality} | ${r.scene} | ${two(r.calls,s?.calls)} | ${two(r.tris,s?.tris,k)} | ${two(Math.round(r.texMB+r.packedMB),s&&Math.round(s.texMB+s.packedMB))} | ${two(Math.round(r.bufferMB),s&&Math.round(s.bufferMB))} | ${cpus.map(c=>two(r[c].js50+'/'+r[c].js95,s&&s[c].js50+'/'+s[c].js95)).join(' | ')} |`)}
}
