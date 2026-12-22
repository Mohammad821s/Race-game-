// What jumps into view while driving? Every few metres the same frame twice: with what was drawn a step ago, and with what is drawn now. The difference is only what popped.
// node tools/poptest.mjs <out folder> <phone|high|low|mid|ultra> <light> [part/of=0/1] [metres of road=2500] [step=5]
import fs from 'node:fs'
import {open,race,draw,put,settle} from './game.mjs'
const [,,out='tmp/pop',prof='high',light='day',part='0/1',metres='2500',step='5']=process.argv,ph=prof==='phone',[pi,pn]=part.split('/').map(Number),Q={phone:'Performance',low:'Performance',mid:'Balanced',high:'High',ultra:'Ultra'}[prof]
fs.mkdirSync(out,{recursive:true})
const K=['body','extra','signs','trim','flat','props'],P=[]
const rep=(from,to)=>P.push({file:'zone/tokyo.js',from,to})
rep(' return (x,z,car,dt)=>{\n',' return (x,z,car,dt)=>{const F=window.__F||{};\n')
rep('at[0]=x;at[1]=z;pump(','at[0]=x;at[1]=z;far_(x,z);if(!F.body)pump(')
rep('if(c.extra)c.extra.visible=','if(c.extra&&!F.extra)c.extra.visible=')
rep('if(c.signs)c.signs.visible=','if(c.signs&&!F.signs)c.signs.visible=')
rep('for(const k of TRIM)if(c[k])c[k].visible=near','for(const k of TRIM)if(c[k]&&!F.trim)c[k].visible=near')
rep('for(const m of flat)m.visible=','if(!F.flat)for(const m of flat)m.visible=')
rep('for(const f of props)f(x,z,scale,car,dt)','if(!F.props)for(const f of props)f(x,z,scale,car,dt)')
const patch=process.env.NEW?JSON.parse(fs.readFileSync(process.env.NEW,'utf8')).concat(P):P
const g=await open({light:/night/.test(light)?'night':/sunset/.test(light)?'sunset':'day',rain:/rain/.test(light)?.75:undefined,quality:Q,width:ph?844:1280,height:ph?390:720,dpr:ph?2:1,mobile:ph,patch,hook:()=>{const n=performance.now.bind(performance);window.__still=null;performance.now=()=>window.__still??n()}})
const all=[];let gone=0
try{
 await race(g.page)
 const E=await g.page.evaluate(()=>window.__zone.Z.graph.e.map(e=>e[4]).map(p=>{let l=0;for(let i=1;i<p.length;i++)l+=Math.hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1]);return {p,l}}).filter(e=>e.l>45))
 // a spread of streets: every n-th by place
 E.sort((a,b)=>a.p[0][0]*.7+a.p[0][1]-b.p[0][0]*.7-b.p[0][1]);const sum=E.reduce((s,e)=>s+e.l,0),want=+metres,every=Math.max(1,sum/want);const L=[];let run=0;for(const e of E){run+=e.l;if(run>=every*e.l+L.reduce((s,q)=>s+q.l,0)*every-e.l*every)if(L.reduce((s,q)=>s+q.l,0)*every<=run)L.push(e)}
 const S=process.env.LINE?[{p:process.env.LINE.split(' ').map(s=>s.split(',').map(Number))}]:L.filter((_,i)=>i%pn===pi)
 await g.page.evaluate(K=>{
  const {R}=window.__race.display.dbg,gl=R.getContext(),r=window.__race
  const shot=()=>{const w=gl.drawingBufferWidth,h=gl.drawingBufferHeight,b=new Uint8Array(w*h*4);gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,b);return {w,h,b}}
  const go=(x,z,a,dt)=>{const p=r.currentProfile(),b=r.all[0],s=Math.min(devicePixelRatio,p.scale,Math.sqrt(p.pixels/(innerWidth*innerHeight)));Object.assign(b,{x,z,a,v:0,vx:0,vz:0,cameraSpeed:14});r.display.drive(r.all,dt,Math.round(innerWidth*s),Math.round(innerHeight*s),null,p,0)}
  const B=16
  const diff=(A,C)=>{const {w,h}=A,cw=w/B|0,ch=h/B|0,t=[];let area=0,sum=0;for(let j=0;j<ch;j++)for(let i=0;i<cw;i++){let s=0;for(let y=0;y<B;y+=2)for(let x=0;x<B;x+=2){const o=((j*B+y)*w+i*B+x)*4;s+=Math.abs(A.b[o]-C.b[o])*.3+Math.abs(A.b[o+1]-C.b[o+1])*.6+Math.abs(A.b[o+2]-C.b[o+2])*.1}s/=B*B/4;if(s>3){area++;sum+=s-3;t.push([s,i*B+8,(ch-1-j)*B+8])}}t.sort((a,b)=>b[0]-a[0]);return {max:t[0]?+t[0][0].toFixed(1):0,at:t[0]?.slice(1),area,sum:+sum.toFixed(0)}}
  window.__cut=(px,py,q)=>{const F=window.__pair,c=document.createElement('canvas');c.width=q*4+4;c.height=q*2;const x=c.getContext('2d');for(let k=0;k<2;k++){const {w,h,b}=F[k],im=x.createImageData(q*2,q*2);for(let j=0;j<q*2;j++)for(let i=0;i<q*2;i++){const X=Math.min(w-1,Math.max(0,px-q+i)),Y=Math.min(h-1,Math.max(0,h-1-(py-q+j))),o=(Y*w+X)*4,u=(j*q*2+i)*4;im.data[u]=b[o];im.data[u+1]=b[o+1];im.data[u+2]=b[o+2];im.data[u+3]=255}x.putImageData(im,k*(q*2+4),0)}return c.toDataURL('image/jpeg',.88)}
  // one step: camera first (everything held), then the held picture, then kind by kind
  window.__pop=(x,z,a,keep)=>{const hold=Object.fromEntries(K.map(k=>[k,1]));window.__still=performance.now();window.__F=hold;for(let i=0;i<4;i++)go(x,z,a,.3);go(x,z,a,1e-6);let old=shot();const first=old,o={}
   window.__F={};go(x,z,a,1e-6);go(x,z,a,1e-6);const now=shot(),d=diff(first,now);window.__pair=[first,now]
   window.__still=null;return d}
  window.__which=(x,z,a)=>0
 },K)
 for(const e of S){const p=e.p;let L=[0];for(let i=1;i<p.length;i++)L.push(L[i-1]+Math.hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1]));const T=L[L.length-1],at=s=>{let i=1;while(i<p.length-1&&L[i]<s)i++;const t=(s-L[i-1])/(L[i]-L[i-1]||1);return [p[i-1][0]+(p[i][0]-p[i-1][0])*t,p[i-1][1]+(p[i][1]-p[i-1][1])*t,Math.atan2(p[i][0]-p[i-1][0],-(p[i][1]-p[i-1][1]))]}
  const s0=at(1);await g.page.evaluate(()=>{window.__F={}});await put(g.page,[s0[0],s0[1],s0[2]*180/Math.PI]);await draw(g.page,12);await settle(g.page,3500);await draw(g.page,3)
  for(let s=1+ +step;s<T;s+=+step){const [x,z,a]=at(s),r=await g.page.evaluate(([x,z,a])=>window.__pop(x,z,a),[x,z,a]);gone+=+step;all.push({x:+x.toFixed(1),z:+z.toFixed(1),deg:Math.round(a*180/Math.PI),...r})
   if(r.sum>+(process.env.MIN||60)){const u=await g.page.evaluate(([x,y])=>window.__cut(x,y,110),r.at);fs.writeFileSync(`${out}/${String(Math.round(r.sum)).padStart(5,'0')}_${Math.round(x)}_${Math.round(z)}_${Math.round(a*180/Math.PI)}_${r.at.join('_')}.jpg`,Buffer.from(u.split(',')[1],'base64'))}}}
}catch(e){console.log('ERR',e.message.slice(0,700))}finally{const l=[...new Set(g.log)].filter(l=>!/sigmaRadians|X3577|log zone/.test(l)).join('\n').slice(0,700);if(l)console.log(l);await g.close()}
all.sort((a,b)=>b.sum-a.sum);fs.writeFileSync(`${out}/list_${pi}.json`,JSON.stringify(all))
const q=all.map(l=>l.sum).sort((a,b)=>a-b);console.log(prof,light,gone+' m',all.length,'steps; jump per step (sum over 16 px blocks): median',q[q.length>>1],'p90',q[Math.floor(q.length*.9)],'p99',q[Math.floor(q.length*.99)],'mean',(q.reduce((a,b)=>a+b,0)/q.length).toFixed(1),'| blocks changed a step: mean',(all.reduce((s,l)=>s+l.area,0)/all.length).toFixed(1));console.log(all.slice(0,14).map(l=>`${l.sum}/${l.area}/${l.max} @${l.x},${l.z},${l.deg}`).join('  '))
