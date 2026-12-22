// node pavemap.mjs : which stone lies where and how it is turned (blue of foot.webp), and the marks, lids and grates on the streets (dist/zone/marks.json)
import fs from 'node:fs'
import {createRequire} from 'node:module'
const sharp=createRequire('file:///D:/Projects/_lod-tools/')('sharp'),Z='D:/Projects/Race-game-/dist/zone/',z=JSON.parse(fs.readFileSync(Z+'zone.json'))
const {district}=await import('file:///'+Z+'building.js')
const {data:col}=await sharp(Z+'collide.png').ensureAlpha().raw().toBuffer({resolveWithObject:true}),B=z.raster,kind=(x,y)=>{const i=Math.floor((x-B.x)/B.cell),j=Math.floor((y-B.z)/B.cell);return i<0||j<0||i>=B.w||j>=B.h?-1:Math.round(col[(j*B.w+i)*4+2]/60)},solid=(x,y)=>{const i=Math.floor((x-B.x)/B.cell),j=Math.floor((y-B.z)/B.cell);return i<0||j<0||i>=B.w||j>=B.h?0:(col[(j*B.w+i)*4]-80)/12}
let sd=20261222;const R=()=>(sd=(sd*48271)%2147483647)/2147483647,hash=(a,b)=>{const s=Math.sin(a*127.1+b*311.7)*43758.5453;return s-Math.floor(s)}
const net=Object.values(z.net).filter(w=>w.ly===0&&w.k!=='motorway'),RANK={trunk:5,primary:4,secondary:4,tertiary:3,minor:2,service:1,ped:0}
// ---- paving
const {data:foot,info}=await sharp('D:/Projects/_shibuya/light/ground.webp').removeAlpha().raw().toBuffer({resolveWithObject:true}),gw=info.width,gh=info.height,X0=-621.5,Z0=-398.1
const segs=[];net.forEach((w,n)=>{for(let i=0;i+1<w.c.length;i++){const [ax,az]=w.c[i],[bx,bz]=w.c[i+1],l=Math.hypot(bx-ax,bz-az);if(l>.3)segs.push({n,ax,az,ux:(bx-ax)/l,uz:(bz-az)/l,l,w:w.w})}})
const G=new Map(),C=40;for(const s of segs)for(let t=0;t<=s.l;t+=8){const k=Math.floor((s.ax+s.ux*t)/C)+','+Math.floor((s.az+s.uz*t)/C);const a=G.get(k)||G.set(k,new Set).get(k);a.add(s)}
const near=(x,y)=>{let b=null,m=1e9;const i=Math.floor(x/C),j=Math.floor(y/C);for(let a=-1;a<=1;a++)for(let c=-1;c<=1;c++)for(const s of G.get((i+a)+','+(j+c))||[]){const t=Math.max(0,Math.min(s.l,(x-s.ax)*s.ux+(y-s.az)*s.uz)),d=Math.hypot(x-s.ax-s.ux*t,y-s.az-s.uz*t)-s.w*.5*(RANK[net[s.n].k]>2?1.5:1);if(d<m){m=d;b=s}}return b}
// stones: 0 parquet, 1 interlocking, 2 big herringbone, 3 brick red, 4 beige planks, 5 dark mosaic, 6 granite slabs, 7 old street stone
const SET={night:[7,5,2,7,6],shop:[4,0,6,2,4],chic:[6,4,0,6,5],work:[1,0,2,1,0],home:[1,3,0,3,1]}
const pick=(s,x,y)=>{if(Math.hypot(x+4,y)<62)return 6;const w=net[s.n],mx=w.c[w.c.length>>1],dz=district(mx[0],mx[1]);if(w.k==='trunk')return 1;if(w.k==='primary'||w.k==='secondary')return x>250?6:2;if(w.k==='tertiary')return SET[dz][Math.floor(hash(Math.round(mx[0]/210),Math.round(mx[1]/210))*5)];return SET[dz][Math.floor(hash(s.n,3)*5)]}
let last=null;for(let j=0;j<gh;j++)for(let i=0;i<gw;i++){const x=X0+i+.5,y=Z0+j+.5,s=near(x,y);let v=0;if(s){const road=kind(x,y)===0,a=((Math.atan2(s.uz,s.ux)%Math.PI)+Math.PI)%Math.PI,q=Math.round(a/Math.PI*32)%32,k=road?(RANK[net[s.n].k]>2?0:1):pick(s,x,y);v=k*32+q}foot[(j*gw+i)*3+2]=v}
await sharp(foot,{raw:{width:gw,height:gh,channels:3}}).webp({lossless:true,effort:6}).toFile(Z+'foot.webp')
// ---- what lies on the streets.  [x cm, z cm, bearing mrad, kind, size %]
const out=[],busy=new Set(),bk=(x,y)=>Math.floor(x/.5)+','+Math.floor(y/.5);for(const [x,y,a,l,w]of z.paint){const s=Math.sin(a/1000),c=Math.cos(a/1000);for(let u=-l/200;u<=l/200+.01;u+=.4)for(const v of[-w/200,0,w/200])busy.add(bk(x/100+s*u+c*v,y/100-c*u+s*v))}
const put=(x,y,a,k,q=100)=>out.push([Math.round(x*100),Math.round(y*100),Math.round((((a%6.2832)+6.2832)%6.2832)*1000),k,q])
const clear=(x,y,a,l,w,g=0,p=true)=>{const s=Math.sin(a),c=Math.cos(a);for(let u=-l/2;u<=l/2+.01;u+=l/6)for(let v=-w/2;v<=w/2+.01;v+=w/3){const X=x+s*u+c*v,Y=y-c*u+s*v;if(kind(X,Y)!==g||solid(X,Y)<.05||p&&busy.has(bk(X,Y)))return false}return true}
const block=(x,y,a,l,w)=>{const s=Math.sin(a),c=Math.cos(a);for(let u=-l/2;u<=l/2;u+=.4)for(let v=-w/2;v<=w/2;v+=.4)busy.add(bk(x+s*u+c*v,y-c*u+s*v))}
const N={};const note=k=>N[k]=(N[k]||0)+1,stops=[]
const nodes=new Map(),key=([x,y])=>Math.round(x)+','+Math.round(y);net.forEach((w,n)=>w.c.forEach((p,i)=>{const k=key(p);(nodes.get(k)||nodes.set(k,[]).get(k)).push([n,i])}))
net.forEach((w,n)=>{
 const at=[0];for(let i=1;i<w.c.length;i++)at.push(at[i-1]+Math.hypot(w.c[i][0]-w.c[i-1][0],w.c[i][1]-w.c[i-1][1]));const LEN=at.at(-1);if(LEN<4)return
 const P=(s,o=0)=>{s=Math.max(0,Math.min(LEN,s));let i=0;while(i<w.c.length-2&&at[i+1]<s)i++;const f=(s-at[i])/(at[i+1]-at[i]||1),[ax,az]=w.c[i],[bx,bz]=w.c[i+1],l=Math.hypot(bx-ax,bz-az)||1,ux=(bx-ax)/l,uz=(bz-az)/l;return [ax+(bx-ax)*f-uz*o,az+(bz-az)*f+ux*o,Math.atan2(ux,-uz)]}   // o: metres to the right
 const main=RANK[w.k]>2,lanes=Math.max(1,w.ln),lw=w.w/lanes
 // stop: at the end of a small street that meets another
 if(w.k==='minor'||w.k==='service'&&LEN>18)for(const end of[1,0]){if(!end&&w.ow)continue;const p=end?w.c.at(-1):w.c[0],m=(nodes.get(key(p))||[]).filter(([q])=>q!==n);if(!m.length||!m.some(([q])=>RANK[net[q].k]>=RANK[w.k]))continue
  const wide=Math.max(...m.map(([q])=>RANK[net[q].k]>=RANK[w.k]?net[q].w/2:0));for(const more of[4.4,5.6,7,9]){const back=wide+more;const o=!w.ow&&w.w>=4.6?-w.w*.22:0,[x,y,a]=P(end?LEN-back:back,end?o:-o),A=end?a:a+Math.PI;if(LEN<back+4||stops.some(s=>Math.hypot(s[0]-x,s[1]-y)<9)||!clear(x,y,A,5.2,1.3))continue;put(x,y,A,20);stops.push([x,y]);block(x,y,A,5.6,1.6);note('stop');break}}
 // speed
 if(w.k==='minor'&&LEN>45||main&&LEN>70)for(const dir of w.ow?[1]:[1,0])for(let s=LEN*(.36+R()*.1);s<LEN-22;s+=main?120:95){const o=(w.ow?0:-w.w*.25)*(dir?1:-1),[x,y,a]=P(dir?s:LEN-s,o),A=dir?a:a+Math.PI,k=main?22:21;if(clear(x,y,A,3.8,1.6)){put(x,y,A,k);block(x,y,A,4.2,1.8);note(main?'40':'30')}}
 // arrows by lane before the junction
 if(main&&lanes>=2&&LEN>30)for(const dir of w.ow?[1]:[1,0]){const m=w.ow?lanes:Math.floor(lanes/2);for(const back of[15,38]){if(back>LEN-10)continue;for(let q=0;q<m;q++){const o=w.ow?-w.w/2+(q+.5)*lw:-w.w/2+(q+.5)*lw,[x,y,a]=P(dir?LEN-back:back,dir?o:-o),A=dir?a:a+Math.PI,k=m>1&&q===0&&n%2?24:m>2&&q===m-1?25:23;if(clear(x,y,A,4.6,1.2)){put(x,y,A,k);block(x,y,A,5,1.4);note('arrow')}}}}
 // bicycle signs by the kerb of the bigger streets
 if(main&&w.w>6)for(let s=12+R()*10;s<LEN-10;s+=26)for(const sd of w.ow?[-1]:[-1,1]){const o=sd*(w.w/2-1.05),[x,y,a]=P(s,o),A=sd<0?a:a+Math.PI;if(clear(x,y,A,3,.9)){put(x,y,A,26);block(x,y,A,3.2,1);note('bike')}}
 if(w.k==='ped')return
 // iron lids, in twos near the corners
 for(let s=4+R()*16;s<LEN-2;s+=main?20+R()*22:13+R()*17){const r=R(),k=r<.3?0:r<.42?4:r<.58?1:r<.72?2:r<.8?3:r<.9?5:r<.95?6:7,[x,y,a]=P(s,(R()-.5)*w.w*.62);if(clear(x,y,a,1,1,0,false)){put(x,y,a+(R()-.5)*.6,k);note('lid');if(R()<.3){const [u,v]=P(s+1.4+R(),(R()-.5)*w.w*.5);if(clear(u,v,a,1,1,0,false)){put(u,v,a+R()*3,R()<.5?7:1);note('lid')}}}}
 // grates along both kerbs
 for(const sd of[-1,1])for(let s=5+R()*9;s<LEN-3;s+=14+R()*8){let e=w.w*.2;while(e<w.w+5&&kind(...P(s,sd*e).slice(0,2))===0)e+=.25;if(e>w.w+4.9)continue;const [x,y,a]=P(s,sd*(e-.42));if(clear(x,y,a,.5,.3,0,false)){put(x,y,a,R()<.7?10:11);note('grate')}
  // flat lids in the pavement beside it
  if(R()<.34){const [u,v,b]=P(s+2+R()*4,sd*(e+1.1+R()*1.1));if(clear(u,v,b,1.3,1.3,1,false)&&solid(u,v)>.6){put(u,v,b,R()<.6?8:9);note('box')}}}
 // the wear of the tar: sealed cracks, patches, stains, rubber
 for(let s=6+R()*14;s<LEN-4;s+=(main?19:11)+R()*15){const r=R(),k=r<.42?12:r<.68?13:r<.9?14:15,q=k===13?60+R()*110:k===12?80+R()*70:90+R()*80,[x,y,a]=P(s,(R()-.5)*w.w*.55),l=[3,2.2,1.6,4][k-12]*q/100;if(clear(x,y,a,l*.8,Math.min(l*.8,1.6),0,false)){put(x,y,a+(k===12&&R()<.4?1.571:0),k,Math.round(q));note('wear')}}
})
// lids and wear first, marks last
out.sort((a,b)=>(a[3]>=12&&a[3]<16?0:a[3]<12?1:2)-(b[3]>=12&&b[3]<16?0:b[3]<12?1:2));fs.writeFileSync(Z+'marks.json',JSON.stringify(out).replace(/\],\[/g,'],\n['));console.log(out.length,JSON.stringify(N),fs.statSync(Z+'marks.json').size/1024|0,'KB','foot',fs.statSync(Z+'foot.webp').size/1024|0,'KB')
