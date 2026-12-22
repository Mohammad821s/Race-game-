// Turns every tree of the town so that as little as possible of it hangs lower than LOW over the carriageway, and writes the turns into zone.json ("turn": [number, bearing]).
// The numbers follow the order of Z.trees and then kit.json's +trees: run this last, after any change of trees, streets or crowns.   DIST=.../dist/ node tools/treeturn.mjs [write]
import fs from 'node:fs'
import {open,race,DIST} from './game.mjs'
const LOW=3.1,write=process.argv[2]==='write'
const g=await open({light:'day',port:+process.env.PORT||8391,width:640,height:360})
try{
 await race(g.page)
 const r=await g.page.evaluate(async LOW=>{
  const {ground}=await import('/zone/collide.js'),{plant,pruned}=await import('/flora.js'),{SIZE}=await import('/country.js'),{treeFoot}=await import('/zone/tokyo-build.js'),{PRUNE}=await import('/zone/tokyo.js'),{H,Z}=window.__zone,places=await (await fetch('/zone/kit.json')).json(),was=new Map(Z.turn||[])
  const groups={};let n=0;const pink=(x,z,t)=>t.length>5?(n%5<3):x>-270&&x<15&&z>165||x>95&&x<230&&z>235||x>480&&z>190&&z<270
  for(const t of [...Z.trees,...(places['+trees']||[]).map(([x,z,h,k])=>k>1?[x/100,z/100,'oak',h/10,0]:[x/100,z/100,k?'round':'cherry',h/10,0])]){const [x,z,kind,h0]=t,r=Math.abs(Math.sin(++n*12.9898)*43758.5453)%1,r2=Math.abs(Math.sin(n*78.233)*43758.5453)%1,own=kind==='round'||kind==='cherry',cherry=own||pink(x,z,t),name=cherry?(own?kind==='round':r2<.45)?'sakura_round':'sakura':'oak_big',h=cherry?Math.min(10.5,Math.max(5.5,h0||7+r*3)):Math.min(15,Math.max(6,h0||8+r*4)),k=h/SIZE[name][0];(groups[name]||=[]).push({n,x,z,y:treeFoot(t,H),k,a:r*6.28,roof:t.length>5})}
  const out={turn:[],trees:n}
  for(const name in groups){
   const full=(await plant(name)).levels.near,geo=name==='oak_big'?pruned(full,PRUNE):full,p=geo.attributes.position,seen=new Set(geo.index.array),low=[];for(const i of seen)low.push([p.getX(i),p.getY(i),p.getZ(i)])
   let over=0,left=0,worst=[],sum=[0,0]
   for(const t of groups[name]){if(t.roof)continue
    const near=low.filter(([x,y,z])=>y*t.k<LOW+1.5&&Math.hypot(x,z)*t.k>.8);if(!near.length)continue
    const count=a=>{const s=Math.sin(a),c=Math.cos(a);let m=0;for(const [x,y,z]of near){const X=t.x+(x*c+z*s)*t.k,V=t.z+(-x*s+z*c)*t.k,up=t.y+y*t.k-H(X,V);if(up<LOW&&ground(X,V)===0)m+=up<2.2?3:1}return m}
    const now=count(t.a);if(!now)continue;over++;let best=now,ba=t.a;for(let i=0;i<48&&best;i++){const a=i/48*6.2832,m=count(a);if(m<best){best=m;ba=a}}
    sum[0]+=now;sum[1]+=best;if(best){left++;worst.push([best,t.n,+t.x.toFixed(1),+t.z.toFixed(1),+(t.k*SIZE[name][0]).toFixed(1)])}
    out.turn.push([t.n,+ba.toFixed(2)])}
   out[name]={trees:groups[name].length,over,left,leaves:sum,worst:worst.sort((a,b)=>b[0]-a[0]).slice(0,8)}}
  out.had=was.size;return out
 },LOW)
 const {turn,trees,...rest}=r;for(const k in rest)console.log(k,JSON.stringify(rest[k]))
 console.log(turn.length,'trees turned')
 if(write){const f=DIST+'zone/zone.json',t=fs.readFileSync(f,'utf8').trim().replace(/(,"turnOf":\d+)?,"turn":\[(\[[^\]]*\],?)*\]\}$/,'}');if(!t.endsWith('}')||JSON.parse(t).turn)throw Error('turn is not the last key of zone.json');fs.writeFileSync(f,t.slice(0,-1)+',"turnOf":'+r.trees+',"turn":'+JSON.stringify(turn.sort((a,b)=>a[0]-b[0]))+'}');JSON.parse(fs.readFileSync(f,'utf8'));console.log('written',fs.statSync(f).size)}
}finally{await g.close()}
