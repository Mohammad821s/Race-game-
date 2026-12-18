// Finds the lit surface of every lamp: renders the lamp parts straight from behind and from the front and keeps
// a picture (how much each spot shines) and a relief (how far back it lies). Writes lampmap.webp and lampmap.js.
import fs from 'node:fs'
import {fileURLToPath} from 'node:url'
import {open,sharp} from './lib.mjs'
import {M,fix} from './lamptable.mjs'
const L=JSON.parse(fs.readFileSync(new URL('lamps.json',import.meta.url)));for(const k in fix)Object.assign(L[k],fix[k])
// Always all cars: the picture is packed again from scratch. Output goes straight into dist/.
const OUTDIR=process.env.LAMP_OUT||fileURLToPath(new URL('../../dist/',import.meta.url))
const only=process.argv[2]&&process.argv[2]!=='all'?process.argv[2].split(','):null,s=await open(),MM=1,OUT=3,CELL=12
const patches=[],cars={}
async function look(id,hq,box,re,mode,sign){
 const r=await s.page.evaluate(([box,re,mode,sign,hq])=>{
  const {T,R,S}=studio,rx=new RegExp(re,'i'),[x0,x1,y0,y1]=box,W=Math.round((x1-x0)*1000),H=Math.round((y1-y0)*1000)
  // Right of the picture is +x whichever end is seen.
  const C=new T.OrthographicCamera(sign*x0,sign*x1,y1,y0,.01,8);if(sign<0){C.left=-x0;C.right=-x1}else{C.left=x0;C.right=x1}C.updateProjectionMatrix()
  C.position.set(0,0,sign*4);C.lookAt(0,0,0);C.updateMatrixWorld()
  const rt=new T.WebGLRenderTarget(W,H,{type:T.FloatType,magFilter:T.NearestFilter,minFilter:T.NearestFilter}),nt=new T.WebGLRenderTarget(W,H,{type:T.FloatType})
  const saved=[],bg=S.background;S.background=null;const cache=new Map()
  const make=(q,lamp,normal)=>{const key=q.uuid+lamp+normal;if(cache.has(key))return cache.get(key)
   const map=lamp?(mode==='em'&&q.emissiveMap||q.map):null,m=new T.MeshBasicMaterial({map,color:lamp?(map?0xffffff:q.color):0,side:T.DoubleSide,blending:T.NoBlending,toneMapped:false});m.forceSinglePass=true
   m.onBeforeCompile=sh=>{sh.vertexShader='varying vec3 vAt,vN;\n'+sh.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\nvAt=(modelMatrix*vec4(transformed,1.)).xyz;vN=mat3(modelMatrix)*normal;')
    sh.fragmentShader='varying vec3 vAt,vN;\n'+sh.fragmentShader.replace('#include <dithering_fragment>',normal?`gl_FragColor=vec4(normalize(vN),vAt.z+10.);`:`gl_FragColor.rgb=${lamp?(mode==='flat'?'vec3(1.)':'max(gl_FragColor.rgb,vec3(.0001))'):'vec3(0.)'};gl_FragColor.a=vAt.z+10.;`)}
   m.customProgramCacheKey=()=>'l'+lamp+normal+mode;cache.set(key,m);return m}
  studio.rig.car.obj.traverse(o=>{if(o.isMesh)saved.push([o,o.material,o.visible])})
  const pass=(target,normal)=>{for(const [o,q,v] of saved){const lamp=rx.test(q.name);o.visible=v&&(lamp||!q.transparent);o.material=make(q,lamp,normal)}
   R.setRenderTarget(target);R.setClearColor(0,0);R.clear();R.render(S,C);const a=new Float32Array(W*H*4);R.readRenderTargetPixels(target,0,0,W,H,a);R.setRenderTarget(null);return a}
  S.children.forEach(o=>{if(o.isGridHelper)o.visible=false});const a=pass(rt,0),n=mode==='edge'?pass(nt,1):null
  for(const [o,q,v] of saved){o.material=q;o.visible=v}S.background=bg;rt.dispose();nt.dispose();for(const m of cache.values())m.dispose()
  const mask=new Float32Array(W*H),z=new Float32Array(W*H)
  for(let i=0;i<W*H;i++){const r=a[i*4],g=a[i*4+1],b=a[i*4+2],d=a[i*4+3];if(d<1)continue;z[i]=(d-10)*sign
   const l=.3*r+.59*g+.11*b
   mask[i]=mode==='flat'?r:mode==='red'?(r>g*1.6&&r>b*1.35?Math.max(0,r-Math.max(g,b)*.4):0):mode==='edge'?(n[i*4+2]*sign/Math.hypot(n[i*4],n[i*4+1],n[i*4+2])>.55&&r>0?1:0):l}
  const pack=f=>{const u=new Uint8Array(f.buffer);let t='';for(let i=0;i<u.length;i+=32768)t+=String.fromCharCode(...u.subarray(i,i+32768));return btoa(t)}
  return {W,H,mask:pack(mask),z:pack(z)}},[box,re.source,mode,sign,hq])
 const un=t=>new Float32Array(new Uint8Array(Buffer.from(t,'base64')).buffer)
 return {W:r.W,H:r.H,mask:un(r.mask),z:un(r.z)}
}
const grow=([x,y,w,h],k)=>[x-w/2-k,x+w/2+k,y-h/2-k,y+h/2+k]
for(const id of Object.keys(L).filter(i=>!only||only.includes(i))){
 const l=L[id],m=M[id],jobs=[]
 for(const b of l.tail||[])jobs.push(['tail',grow(b,.035),m.tail,m.t,1])
 for(const b of l.head||[])jobs.push(['head',grow(b,.035),m.head,m.h,-1])
 for(const b of l.rain||[])jobs.push(['rain',grow(b,-.004),m.rain,m.t,1])
 for(const b of l.endplates||[])jobs.push(['rain',grow(b,0),/./,'edge',1])
 cars[id]={}
 const got=[];for(const hq of id==='mercedes-w14'?[false]:[false,true]){await s.load(id,{hq});for(const [i,j] of jobs.entries())(got[i]??=[]).push(await look(id,hq,j[1],j[2],j[3],j[4]))}
 for(const [i,[kind,box,,mode,sign]] of jobs.entries()){
  const views=got[i],{W,H}=views[0],sharpest=views.at(-1);let mask=Float32Array.from(sharpest.mask)
  // The rear wing's LED strip runs down the trailing edge of each end plate: one row of small lamps.
  if(mode==='edge'){const Z=sharpest.z,dots=[];mask.fill(0);let last=null
   for(let y=H-1;y>=0;y--){let best=null;for(let x=0;x<W;){if(!(sharpest.mask[y*W+x]&&Z[y*W+x]>2.4)){x++;continue}let e=x,top=0;while(e<W&&sharpest.mask[y*W+e]&&Z[y*W+e]>2.4&&Math.abs(Z[y*W+e]-Z[y*W+x])<.04){top=Math.max(top,Z[y*W+e]);e++}if(e-x>=3&&e-x<=34&&(!best||top>best.top))best={x:(x+e-1)/2,w:e-x,top};x=e}
    if(best&&(!last||Math.abs(best.x-last.x)<6||last.y-y>9)){last={...best,y};dots.push(last)}}
   const ys=dots.map(q=>q.y);console.log(id,'strip',dots.length,Math.min(...ys),Math.max(...ys),'x',dots[0]?.x,dots.at(-1)?.x,'w',dots[dots.length>>1]?.w,'z',dots[dots.length>>1]?.top)
   for(const q of dots){const t=((q.y%15)-7.5)/5.2,half=Math.abs(t)<1?Math.sqrt(1-t*t)*Math.min(5.2,q.w/2+1):0;for(let x=Math.ceil(q.x-half);x<=q.x+half;x++)if(x>=0&&x<W){mask[q.y*W+x]=1;if(!Z[q.y*W+x])for(const v of views)v.z[q.y*W+x]=q.top}}}
  // Five rows of three lamps where the model shows only a dark lens.
  if(id==='ferrari-scuderia-f1'&&mode!=='edge')for(let y=0;y<H;y++)for(let x=0;x<W;x++){const u=(x/W*3)%1-.5,v=(y/H*5)%1-.5;mask[y*W+x]=Math.hypot(u*W/3,v*H/5)<8.4?1:0}
  const cut=m.cut??.3;let most=0;const sorted=Array.from(mask).filter(v=>v>.01).sort((a,b)=>a-b);most=sorted[Math.floor(sorted.length*.97)]||1
  for(let k=0;k<mask.length;k++){let v=Math.min(1,mask[k]/most);if(mode==='lum'||mode==='em')v=v<cut?0:((v-cut)/(1-cut))**(kind==='head'&&cut>.2?1.3:1);if(mode==='red')v=v<.12?0:Math.min(1,v*1.15);mask[k]=v}
  // Cut to what shines.
  let a=W,b=0,c=H,d=0,sum=0;for(let y=0;y<H;y++)for(let x=0;x<W;x++)if(mask[y*W+x]>.1){a=Math.min(a,x);b=Math.max(b,x);c=Math.min(c,y);d=Math.max(d,y);sum+=mask[y*W+x]}
  if(sum<40){console.log('NOTHING',id,kind,box.map(v=>v.toFixed(2)).join(' '));continue}
  a=Math.max(0,a-4);c=Math.max(0,c-4);b=Math.min(W-1,b+4);d=Math.min(H-1,d+4)
  const pw=Math.ceil((b-a+1)/OUT),ph=Math.ceil((d-c+1)/OUT),px=new Uint8Array(pw*ph)
  for(let y=0;y<ph;y++)for(let x=0;x<pw;x++){let t=0;for(let j=0;j<OUT;j++)for(let k=0;k<OUT;k++)t+=mask[Math.min(H-1,c+y*OUT+j)*W+Math.min(W-1,a+x*OUT+k)]*(a+x*OUT+k<W&&c+y*OUT+j<H);px[y*pw+x]=Math.round(255*t/OUT/OUT)}
  // Relief: the outermost lamp surface around each corner of a coarse grid, over both models.
  const gw=Math.max(1,Math.round(pw*OUT/CELL)),gh=Math.max(1,Math.round(ph*OUT/CELL)),zs=new Float32Array((gw+1)*(gh+1)).fill(-99),rr=CELL*.75
  for(let j=0;j<=gh;j++)for(let i2=0;i2<=gw;i2++){const cx=a+i2/gw*pw*OUT,cy=c+j/gh*ph*OUT
   for(let y=Math.max(0,Math.floor(cy-rr));y<=Math.min(H-1,cy+rr);y++)for(let x=Math.max(0,Math.floor(cx-rr));x<=Math.min(W-1,cx+rr);x++)if(mask[y*W+x]>.05)for(const v of views)if(v.z[y*W+x]&&(mode!=='edge'||v.z[y*W+x]>2.6)&&Math.abs(v.z[y*W+x]-sharpest.z[y*W+x])<.05)zs[j*(gw+1)+i2]=Math.max(zs[j*(gw+1)+i2],v.z[y*W+x])}
  const real=zs.slice();for(let n=0;n<40;n++){const old=zs.slice();let open_=0;for(let j=0;j<=gh;j++)for(let i2=0;i2<=gw;i2++){const k=j*(gw+1)+i2;if(old[k]>-50)continue;open_++;let t=-99;for(const [p,q] of [[-1,0],[1,0],[0,-1],[0,1]])if(i2+p>=0&&i2+p<=gw&&j+q>=0&&j+q<=gh)t=Math.max(t,old[(j+q)*(gw+1)+i2+p]);zs[k]=t}if(!open_)break}
  const z0=Math.min(...zs),z1=Math.max(...zs)
  // Glow points: one per 20 cm of lamp, in the middle of what shines there.
  const wide=(b-a)/1000,tall=(d-c)/1000,nx=Math.max(1,Math.round(wide/.2)),ny=Math.max(1,Math.round(tall/.2)),glows=[]
  for(let j=0;j<ny;j++)for(let i2=0;i2<nx;i2++){let t=0,sx=0,sy=0,sz=0,n=0,sxx=0,sxz=0
   for(let y=c+Math.floor(j*(d-c+1)/ny);y<c+(j+1)*(d-c+1)/ny;y+=2)for(let x=a+Math.floor(i2*(b-a+1)/nx);x<a+(i2+1)*(b-a+1)/nx;x+=2){const v=mask[(y|0)*W+(x|0)],zz=sharpest.z[(y|0)*W+(x|0)];if(v<.1||!zz)continue;const X=x/1000;t+=v;sx+=v*X;sy+=v*y/1000;sz+=v*zz;sxx+=v*X*X;sxz+=v*X*zz}
   if(t<12)continue;const X=sx/t,Z=sz/t,varx=sxx/t-X*X,slope=varx>1e-5?(sxz/t-X*Z)/varx:0
   glows.push([box[0]+X,box[2]+sy/t,Z+.01,Math.max(-1.2,Math.min(1.2,-slope)),t*4e-6])}
  patches.push({id,kind,sign,px,pw,ph,x0:box[0]+a/1000,y0:box[2]+c/1000,z0,z1,gw,gh,zs,glows,lit:sum*1e-6})
  console.log(id,kind,pw+'x'+ph,'z',z0.toFixed(2),z1.toFixed(2),'cm2',(sum*1e-2).toFixed(0),'glows',glows.length)
 }
}
console.log(s.log.slice(0,5));await s.close()
// Pack the pictures on shelves.
const A=1024,order=[...patches].sort((p,q)=>q.ph-p.ph);let x=1,y=1,shelf=0
for(const p of order){if(x+p.pw+1>A){x=1;y+=shelf+1;shelf=0}p.ax=x;p.ay=y;x+=p.pw+1;shelf=Math.max(shelf,p.ph)}
const tallest=y+shelf+1,HH=Math.ceil(tallest/4)*4,atlas=new Uint8Array(A*HH*3)
// Row 0 of a patch is its lowest row; the picture is stored top down.
for(const p of patches)for(let j=0;j<p.ph;j++)for(let i=0;i<p.pw;i++){const k=((p.ay+p.ph-1-j)*A+p.ax+i)*3;atlas[k]=atlas[k+1]=atlas[k+2]=p.px[j*p.pw+i]}
const image=sharp(Buffer.from(atlas.buffer),{raw:{width:A,height:HH,channels:3}})
await image.webp({quality:82,effort:6}).toFile(OUTDIR+'lampmap.webp')
const f=(v,n=3)=>+v.toFixed(n)
for(const p of patches){const q=(cars[p.id][p.kind]??={patches:[],glows:[]}),r=Math.max(1e-4,p.z1-p.z0)
 q.patches.push([p.ax,HH-p.ay-p.ph,p.pw,p.ph,f(p.x0),f(p.y0),p.gw,p.gh,f(p.sign*p.z0,4),f(p.sign*r,4),Buffer.from(Uint8Array.from(p.zs,v=>Math.round((v-p.z0)/r*255))).toString('base64')])
 for(const g of p.glows)q.glows.push([f(g[0]),f(g[1]),f(p.sign*g[2]),f(g[3],2),f(g[4]*1e4,1)])}
fs.writeFileSync(OUTDIR+'lampmap.js',`// Built by scripts/lampmap. Every real lamp of every car: where it shines and how far back it lies.\n// patches: x, y, width, height in lampmap.webp (3 mm a pixel), left and lowest edge in metres, relief columns, rows, nearest z, depth, relief.\n// glows: x, y, z, how far it faces sideways, lit cm2.\nexport const atlas=[${A},${HH}]\nexport const lampmap=${JSON.stringify(cars).replace(/"([a-z]+)":/g,'$1:').replace(/("[a-z0-9-]+"):\{/g,'\n$1:{')}\n`)
console.log('atlas',A,HH,fs.statSync(OUTDIR+'lampmap.webp').size,fs.statSync(OUTDIR+'lampmap.js').size)
