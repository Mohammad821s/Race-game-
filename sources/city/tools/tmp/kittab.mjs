import fs from 'node:fs'
const b=fs.readFileSync('next/dist/zone/kit.bin'),n=b.readUInt32LE(4),head=JSON.parse(b.subarray(8,8+n).toString()),P=JSON.parse(fs.readFileSync('next/dist/zone/kit.json','utf8'))
const ROOF=/^(hvac|fans|tank|dish|duct|ac|mast|crane|stairs)$/,reachOf=(id,size)=>id==='crane'?[130,2400]:id==='mast'?[60,900]:id==='torii'||id==='shrine'?[60,420]:[Math.min(60,9+size*8),(ROOF.test(id)?1.5:1)*Math.min(330,58+size*52)]
const V=JSON.parse(fs.readFileSync('next/dist/zone/zone.json','utf8')).graph.e.flatMap(e=>{const p=e[4],o=[];for(let i=1;i<p.length;i++){const l=Math.hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1]);for(let s=0;s<l;s+=25)o.push([p[i-1][0]+(p[i][0]-p[i-1][0])*s/l,p[i-1][1]+(p[i][1]-p[i-1][1])*s/l])}return o})
const rows=[];let T0=0,T1=0
for(const id in P){const q=head.things[id];if(!q){continue}const s=Math.max(q.box[3]-q.box[0],q.box[4]-q.box[1],q.box[5]-q.box[2]),[a,f]=reachOf(id,s),nt=q.near[1]/3,ft=q.far[1]/3
 // mean and p95 number within the near reach, and within other radii, over all lane places
 const cnt=r=>{const c=V.map(v=>{let k=0;for(const p of P[id]){const dx=p[0]/100-v[0],dz=p[1]/100-v[1];if(dx*dx+dz*dz<r*r)k++}return k}).sort((a,b)=>a-b);return [c.reduce((a,b)=>a+b,0)/c.length,c[Math.floor(c.length*.95)]]}
 rows.push({id,n:P[id].length,s,a,f,nt,ft,now:cnt(a),x2:cnt(a*1.8),r45:cnt(45)})}
rows.sort((a,b)=>b.now[0]*b.nt-a.now[0]*a.nt)
console.log('id         places size  near->  far-> tris near/far |  in near reach mean/p95  tris mean | at 1.8x: tris mean/p95')
for(const r of rows){console.log(r.id.padEnd(11),String(r.n).padStart(5),r.s.toFixed(1).padStart(5),r.a.toFixed(0).padStart(5),r.f.toFixed(0).padStart(6),String(r.nt).padStart(6)+'/'+String(r.ft).padEnd(5),'|',r.now[0].toFixed(2).padStart(6),String(r.now[1]).padStart(4),(r.now[0]*r.nt).toFixed(0).padStart(7),'|',(r.x2[0]*r.nt).toFixed(0).padStart(7),(r.x2[1]*r.nt).toFixed(0).padStart(7));T0+=r.now[0]*r.nt;T1+=r.x2[0]*r.nt}
console.log('sum mean near tris now',T0|0,'at 1.8x',T1|0)
// new reaches
const nr=(id,s,ft,k)=>id==='crane'?130:id==='mast'?60:id==='torii'||id==='shrine'?60:ft<=10&&!/^(hvac|fans|tank|dish|duct|mast|crane|stairs)$/.test(id)?Math.min(75,14+s*22)*k:Math.min(60,9+s*8)*k
const sum=(f)=>{const c=V.map(v=>{let t=0;for(const r of rows){const R=f(r);for(const p of P[r.id]){const dx=p[0]/100-v[0],dz=p[1]/100-v[1];if(dx*dx+dz*dz<R*R)t+=r.nt}}return t}).sort((a,b)=>a-b);return [c.reduce((a,b)=>a+b,0)/c.length|0,c[Math.floor(c.length*.5)],c[Math.floor(c.length*.95)],c.at(-1)]}
console.log('near tris mean/median/p95/max   High now',sum(r=>r.a).join(' '),' High new',sum(r=>nr(r.id,r.s,r.ft,1)).join(' '),' High at house distance x1.3',sum(r=>nr(r.id,r.s,r.ft,1.3)).join(' '))
console.log('phone now',sum(r=>r.a*.55).join(' '),' phone new .55',sum(r=>nr(r.id,r.s,r.ft,.55)).join(' '),' .45',sum(r=>nr(r.id,r.s,r.ft,.45)).join(' '))
const card=r=>r.ft<=10,R1=(r,low)=>{const rare=r.n*r.nt<30000,far=r.f*(low?.5:1);let a=r.id==='crane'?130:r.id==='mast'?60:/torii|shrine/.test(r.id)?60:card(r)&&!/^(hvac|fans|tank|dish)$/.test(r.id)?Math.min(75,14+r.s*22):Math.min(60,Math.max(24,9+r.s*8));if(low)a*=r.nt<700||r.id==='stairs'?.8:.55;return rare?far:a}
console.log('with rule "rare": High',sum(r=>R1(r,false)).join(' '),' phone',sum(r=>R1(r,true)).join(' '))
console.log('rare kinds:',rows.filter(r=>r.n*r.nt<30000&&r.nt!==r.ft).map(r=>r.id+' '+r.n).join(', '))
const R2=(r,low,lim,ls,lb)=>{const rare=r.id!=='crane'&&r.n*r.nt<lim,far=r.f*(low?.5:1);let a=r.id==='crane'?130:r.id==='mast'?60:/torii|shrine/.test(r.id)?60:card(r)&&!/^(hvac|fans|tank|dish)$/.test(r.id)?Math.min(75,14+r.s*22):Math.min(60,Math.max(24,9+r.s*8));if(low)a*=r.nt<700||r.id==='stairs'?ls:lb;return rare?far:a}
for(const lim of [0,12000,20000,30000])console.log('rare below',lim,' High',sum(r=>R2(r,false,lim)).join(' '),' phone .8/.55',sum(r=>R2(r,true,lim,.8,.55)).join(' '),' phone .65/.5',sum(r=>R2(r,true,lim,.65,.5)).join(' '))
const ex=rows.map(r=>[r.id,(r.nt*V.reduce((s,v)=>s+P[r.id].filter(p=>Math.hypot(p[0]/100-v[0],p[1]/100-v[1])<R2(r,true,30000,.8,.55)).length,0)/V.length)|0]).sort((a,b)=>b[1]-a[1]).slice(0,14);console.log('phone by kind',ex.join('  '))
