// The driving bot: drives every road centreline in both directions at about 40 km/h with the game's own physics and
// reports where it gets stuck, hits something or leaves the asphalt.
// node bot.mjs <name> [folder with another zone.json + collide.png + bake_roads.json]     (resumes: run it again until it says "done")
import fs from 'node:fs'
import {open,race} from 'file:///D:/Projects/_tokyo/tools/game.mjs'
const [,,name='after',dir]=process.argv,OUT=`D:/Projects/_shibuya/tmp/bot/${name}.json`,BUDGET=75000,t0=Date.now()
const side=JSON.parse(fs.readFileSync(dir?dir+'/bake_roads.json':'D:/Projects/_tokyo/report/roads/bake_roads.json','utf8'))
const st=fs.existsSync(OUT)?JSON.parse(fs.readFileSync(OUT,'utf8')):{next:0,runs:[],done:false}
if(st.done){console.log('done already');process.exit(0)}
const g=await open({port:+(process.env.PORT||8156),quality:'Performance',width:640,height:360})
try{
 if(dir){for(const f of['zone.json','collide.png'])await g.page.route('**/zone/'+f,r=>r.fulfill({body:fs.readFileSync(dir+'/'+f),contentType:f.endsWith('json')?'application/json':'image/png'}));await g.page.reload();await g.page.waitForFunction(()=>window.__race&&!document.getElementById('start').disabled,null,{timeout:100000})}
 await race(g.page)
 await g.page.evaluate(async()=>{const C=await import('/circuit.js'),Z=await import('/zone/collide.js'),zn=await (await import('/zone/data.js')).zoneData(),all=window.__race.all,b=all[0]
  const B=zn.box,M=13,inP=(x,z)=>x>B[0]+M&&x<B[2]-M&&z>B[1]+M&&z<B[3]-M,shut=(zn.closures||[]).filter(c=>c[4]!=='edge')
  const set=(x,z,a,v)=>Object.assign(b,{x,z,a,v,vx:Math.sin(a)*v,vz:-Math.cos(a)*v,steer:0,yaw:0,loose:0,hit:0,boost:0,drift:false,burn:0})
  let T=50;const step=inp=>{C.simulate(all,{assist:false,turn:0,gas:false,brake:false,nitro:false,...inp},1/120,T);T+=1/120}
  // which way does "turn" steer?
  const sp=zn.spots.under;set(sp[0],sp[1],sp[2]*Math.PI/180,10);const a0=b.a;for(let k=0;k<40;k++)step({turn:1,gas:true});let d=b.a-a0;d=Math.atan2(Math.sin(d),Math.cos(d));const SGN=d>0?1:-1
  window.__bot=(road)=>{   // one road, one direction: road = {c:[[x,z]..], w}
   // resample every metre, keep the stretches inside the play area, stop 7 m short of a closed end
   const P=[];for(let i=0;i+1<road.c.length;i++){const [x0,z0]=road.c[i],[x1,z1]=road.c[i+1],L=Math.hypot(x1-x0,z1-z0),n=Math.max(1,Math.round(L));for(let k=0;k<n;k++)P.push([x0+(x1-x0)*k/n,z0+(z1-z0)*k/n])}P.push(road.c[road.c.length-1])
   const runs=[];let cur=null;for(const p of P){if(inP(p[0],p[1])&&!shut.some(c=>Math.hypot(c[0]-p[0],c[1]-p[1])<7)){if(!cur)runs.push(cur=[]);cur.push(p)}else cur=null}
   const res={m:0,stuck:[],hit:[],off:[],offM:0,dev:0,secs:0}
   for(const Q0 of runs){if(Q0.length<14)continue
    // the line a driver takes: the centreline with its corners eased (mean over 5 m each way, twice); ends stay put
    let Q=Q0;for(let pass=0;pass<2;pass++)Q=Q.map((p,i)=>{const n=Math.min(5,i,Q.length-1-i);let x=0,z=0;for(let k=i-n;k<=i+n;k++){x+=Q[k][0];z+=Q[k][1]}return [x/(2*n+1),z/(2*n+1)]})
    const head=i=>{const j=Math.min(Q.length-1,i+2),k=Math.max(0,j-2);return Math.atan2(Q[j][0]-Q[k][0],-(Q[j][1]-Q[k][1]))}
    let i=0;set(Q[0][0],Q[0][1],head(0),40/3.6);let w0=b.walls||0,h0=Z.zone.hits||0,still=0,lastOff=-99,lastHit=-99,guard=0
    while(i<Q.length-4&&guard++<Q.length*60){
     // nearest point ahead, then aim 5 m on
     let best=1e9,bi=i;for(let k=i;k<Math.min(Q.length,i+12);k++){const dd=Math.hypot(Q[k][0]-b.x,Q[k][1]-b.z);if(dd<best){best=dd;bi=k}}
     if(bi>i){i=bi;still=0}else still++
     const tg=Q[Math.min(Q.length-1,i+5)],want=Math.atan2(tg[0]-b.x,-(tg[1]-b.z));let e=want-b.a;e=Math.atan2(Math.sin(e),Math.cos(e))
     let bend=head(Math.min(Q.length-1,i+9))-head(i);bend=Math.abs(Math.atan2(Math.sin(bend),Math.cos(bend)));let far=head(Math.min(Q.length-1,i+24))-head(Math.min(Q.length-1,i+9));far=Math.abs(Math.atan2(Math.sin(far),Math.cos(far)));const vmax=Math.min(bend>.9?12:bend>.45?22:40,far>.9?22:far>.45?30:40)/3.6   // brakes before the corner, like a driver
     step({turn:Math.max(-1,Math.min(1,SGN*e*2.2)),gas:b.v<vmax,brake:b.v>vmax+1.5});res.secs+=1/120;res.dev=Math.max(res.dev,best)
     if((b.walls||0)>w0||(Z.zone.hits||0)>h0){w0=b.walls||0;h0=Z.zone.hits||0;if(i-lastHit>5)res.hit.push([+b.x.toFixed(1),+b.z.toFixed(1)]);lastHit=i}
     if(Z.ground(b.x,b.z)!==0){res.offM+=b.v/120;if(i-lastOff>5)res.off.push([+b.x.toFixed(1),+b.z.toFixed(1)]);lastOff=i}
     if(still>300||best>6){res.stuck.push([+b.x.toFixed(1),+b.z.toFixed(1),+Q[i][0].toFixed(1),+Q[i][1].toFixed(1)]);i=Math.min(Q.length-1,i+8);if(i>=Q.length-4)break;set(Q[i][0],Q[i][1],head(i),40/3.6);still=0;w0=b.walls||0;h0=Z.zone.hits||0}}
    res.m+=Q.length-1}
   return res}})
 const jobs=side.roads.flatMap(r=>[[r.id,0],[r.id,1]]),byId=Object.fromEntries(side.roads.map(r=>[r.id,r]))
 if(process.env.SHARD){const [k,n]=process.env.SHARD.split('/').map(Number),q=jobs.filter((_,i)=>i%n===k);jobs.length=0;jobs.push(...q)}
 while(st.next<jobs.length&&Date.now()-t0<BUDGET){const batch=jobs.slice(st.next,st.next+20)
  const out=await g.page.evaluate(b=>b.map(r=>window.__bot(r)),batch.map(([id,rev])=>({c:rev?[...byId[id].c].reverse():byId[id].c,w:byId[id].w})))
  out.forEach((o,k)=>st.runs.push({id:batch[k][0],rev:batch[k][1],...o}));st.next+=batch.length;fs.writeFileSync(OUT,JSON.stringify(st))}
 if(st.next>=jobs.length){st.done=true;const S=k=>st.runs.reduce((a,r)=>a+r[k].length,0)
  st.summary={roads:side.roads.length,runs:st.runs.length,kmDriven:+(st.runs.reduce((a,r)=>a+r.m,0)/1000).toFixed(2),stuck:S('stuck'),collisions:S('hit'),leftAsphaltSpots:S('off'),leftAsphaltMetres:Math.round(st.runs.reduce((a,r)=>a+r.offM,0)),worstOffLineM:+Math.max(...st.runs.map(r=>r.dev)).toFixed(2),avgKmh:+(st.runs.reduce((a,r)=>a+r.m,0)/st.runs.reduce((a,r)=>a+r.secs,0)*3.6).toFixed(1)}
  fs.writeFileSync(OUT,JSON.stringify(st));console.log('done',JSON.stringify(st.summary))}else console.log('progress',st.next,'/',jobs.length)
}finally{const l=[...new Set(g.log)].filter(l=>!/sigmaRadians|X3577|^log zone/.test(l)).join('\n').slice(0,600);if(l)console.log(l);await g.close()}
