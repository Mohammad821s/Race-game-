// node sky.mjs view name...            -> previews in shots/ ; prints where the sun is and how bright things are
// node sky.mjs pack name out           -> dist/zone/<out>.webp (4096x1024) and <out>_s.webp (2048x512): upper half only, colour = sqrt(L/PEAK)
import fs from 'node:fs'
import {createRequire} from 'node:module'
const sharp=createRequire('file:///D:/Projects/_lod-tools/')('sharp'),P='D:/Projects/_shibuya/sky/'
export function hdr(file){const b=fs.readFileSync(file);let p=0,line=()=>{let s='';while(b[p]!==10)s+=String.fromCharCode(b[p++]);p++;return s};let l;do l=line();while(l!=='');const [,h,,w]=line().split(' ').map((v,i)=>i%2?+v:v),o=new Float32Array(w*h*3),row=new Uint8Array(w*4)
 for(let y=0;y<h;y++){if(b[p]===2&&b[p+1]===2){p+=4;for(let c=0;c<4;c++)for(let x=0;x<w;){let n=b[p++];if(n>128){n-=128;const v=b[p++];while(n--)row[x++*4+c]=v}else while(n--)row[x++*4+c]=b[p++]}}else throw Error('old rle')
  for(let x=0;x<w;x++){const e=2**(row[x*4+3]-136),k=(y*w+x)*3;o[k]=row[x*4]*e;o[k+1]=row[x*4+1]*e;o[k+2]=row[x*4+2]*e}}
 return {w,h,d:o}}
export function sunAt({w,h,d}){let m=0,sx=0,sy=0,s=0;for(let i=0;i<w*h/2;i++)m=Math.max(m,d[i*3+1]);for(let y=0;y<h/2;y++)for(let x=0;x<w;x++){const v=d[(y*w+x)*3+1];if(v>m*.5){sx+=x*v;sy+=y*v;s+=v}}return {u:sx/s/w,elev:90-sy/s/h*180,peak:m}}
if(process.argv[2]==='view'){const t=[];for(const n of process.argv.slice(3)){const q=hdr(P+'hdr/'+n+'.hdr'),s=sunAt(q),{w,h,d}=q;let a=[0,0,0],c=0;const l=[];for(let i=0;i<w*h/2;i+=37){const v=.2126*d[i*3]+.7152*d[i*3+1]+.0722*d[i*3+2];l.push(v);for(let e=0;e<3;e++)a[e]+=Math.min(d[i*3+e],8);c++}l.sort((x,y)=>x-y)
  console.log(n,w+'x'+h,'sun u',s.u.toFixed(3),'elev',s.elev.toFixed(1),'peak',s.peak.toFixed(0),'mean',a.map(v=>(v/c).toFixed(2)).join(' '),'p50',l[l.length>>1].toFixed(2),'p95',l[l.length*.95|0].toFixed(2),'p99',l[l.length*.99|0].toFixed(2))
  const med=l[l.length>>1],o=Buffer.alloc(w*h/2*3);for(let i=0;i<w*h/2*3;i++){const v=d[i]*.32/med;o[i]=255*Math.pow(Math.min(1,v*(2.51*v+.03)/(v*(2.43*v+.59)+.14)),1/2.2)}t.push({input:await sharp(o,{raw:{width:w,height:h/2,channels:3}}).resize(1600,400).composite([{input:Buffer.from(`<svg width="500" height="24"><text x="6" y="18" font-size="16" fill="#fff" font-family="Arial">${n}</text></svg>`),left:0,top:0}]).png().toBuffer(),left:0,top:t.length*404})}
 await sharp({create:{width:1600,height:t.length*404,channels:3,background:'#000'}}).composite(t).jpeg({quality:86}).toFile('D:/Projects/_shibuya/shots/skyview.jpg')}
// ---- the sky of the town: day as photographed, evening graded to gold, rose and deep blue
const sm=(a,b,x)=>{x=Math.max(0,Math.min(1,(x-a)/(b-a)));return x*x*(3-2*x)},mix3=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t)
if(process.argv[2]==='pack'){const [,,,name,out,kind]=process.argv,PEAK=3,q=hdr(P+'hdr/'+name+'.hdr'),s=sunAt(q),{w,h,d}=q,H2=h/2,o=Buffer.alloc(w*H2*3),low=[0,0,0];let ln=0
 const se=(s.elev)*Math.PI/180,sv=[Math.cos(se),Math.sin(se)]
 for(let y=0;y<H2;y++){const el=Math.PI/2*(1-(y+.5)/H2),sy=Math.sin(el),cy=Math.cos(el);for(let x=0;x<w;x++){const k=(y*w+x)*3,a=((x+.5)/w-s.u)*2*Math.PI,cosS=cy*Math.cos(a)*sv[0]+sy*sv[1],ang=Math.acos(Math.max(-1,Math.min(1,cosS)))*57.3;let c=[d[k],d[k+1],d[k+2]]
  if(kind==='day'){ // the photo, sun taken out (the game draws its own), a paler rim at the horizon, a blue that is not violet
   const l=.2126*c[0]+.7152*c[1]+.0722*c[2],cap=PEAK*.94,m=Math.max(...c);if(m>cap)c=c.map(v=>v*cap/m+(cap-v*cap/m)*Math.min(.85,(m-cap)/m));c[0]*=.97;c[1]*=1.06;c=c.map(v=>v*1.12);c=mix3(c,[.86,.98,1.12],.62*Math.exp(-el*57.3/5.5))}
  else{ // evening: how much cloud, from the colour; then a sky of our own behind it, and light on the clouds from below
   const l=.2126*c[0]+.7152*c[1]+.0722*c[2],blue=c[2]/Math.max(.02,c[0]),cl=sm(2.5,1.25,blue),e=el*57.3,near=Math.exp(-ang/38),side=Math.max(0,Math.cos(a)),
    hz=mix3([.62,.36,.44],[2.6,1.02,.28],Math.pow(side,1.6)*.92),mid=mix3([.34,.33,.52],[1.15,.62,.42],Math.pow(side,2)*.8),top=[.085,.15,.36]
   let sky=mix3(hz,mid,sm(0,13,e));sky=mix3(sky,top,sm(8,62,e));sky=sky.map((v,i)=>v+[2.2,1.,.3][i]*Math.exp(-ang/9)*1.1+[1.,.42,.12][i]*near*.42)
   const lit=mix3([.95,.42,.44],[1.9,.86,.36],Math.min(1,near*1.8+.25*side)),under=mix3([.2,.17,.3],[.62,.27,.2],near),t=sm(.35,2.4,l)
   c=mix3(sky,mix3(under,lit,t).map((v,i)=>v*(.75+.35*sm(60,6,e))),cl*.86*sm(-.5,5,e));const m=Math.max(...c),cap=PEAK*.97;if(m>cap)c=c.map(v=>v*cap/m)}
  if(el*57.3<11&&el*57.3>3){for(let e=0;e<3;e++)low[e]+=c[e];ln++}
  for(let e=0;e<3;e++)o[k+e]=Math.max(0,Math.min(255,Math.round(255*Math.sqrt(Math.min(PEAK,c[e])/PEAK)+(Math.random()-.5)*.9)))}}
 const Z='D:/Projects/Race-game-/dist/zone/',img=()=>sharp(o,{raw:{width:w,height:H2,channels:3}});await img().webp({quality:88,effort:6,smartSubsample:true}).toFile(Z+out+'.webp');await img().resize(2048,512).webp({quality:84,effort:6,smartSubsample:true}).toFile(Z+out+'_s.webp')
 console.log(out,'sun u',s.u.toFixed(4),'low',low.map(v=>+(v/ln).toFixed(3)),fs.statSync(Z+out+'.webp').size/1024|0,'KB',fs.statSync(Z+out+'_s.webp').size/1024|0,'KB')
 const pv=Buffer.alloc(w*H2*3);for(let i=0;i<pv.length;i++){const v=(o[i]/255)**2*PEAK*.75;pv[i]=255*Math.pow(Math.min(1,v*(2.51*v+.03)/(v*(2.43*v+.59)+.14)),1/2.2)}await sharp(pv,{raw:{width:w,height:H2,channels:3}}).resize(1600,400).jpeg({quality:88}).toFile('D:/Projects/_shibuya/shots/'+out+'.jpg')}
