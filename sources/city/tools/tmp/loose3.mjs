// clumps of leaves that nothing holds after the cut, seen as a person sees them: gap to the nearest kept leaf of the crown and to the nearest kept wood
import fs from 'node:fs'
const O=JSON.parse(fs.readFileSync('tmp/oak_big.json')),LOW=+process.argv[2]||3.7,LINK=+process.argv[3]||.2,TOP=+process.argv[4]||6.5
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],len=a=>Math.hypot(...a)
const pt=(p,a,b,c)=>{const ab=sub(b,a),ac=sub(c,a),ap=sub(p,a),d1=dot(ab,ap),d2=dot(ac,ap);if(d1<=0&&d2<=0)return len(ap);const bp=sub(p,b),d3=dot(ab,bp),d4=dot(ac,bp);if(d3>=0&&d4<=d3)return len(bp);const vc=d1*d4-d3*d2;if(vc<=0&&d1>=0&&d3<=0){const t=d1/(d1-d3);return len(sub(ap,ab.map(v=>v*t)))}
 const cp=sub(p,c),d5=dot(ab,cp),d6=dot(ac,cp);if(d6>=0&&d5<=d6)return len(cp);const vb=d5*d2-d1*d6;if(vb<=0&&d2>=0&&d6<=0){const t=d2/(d2-d6);return len(sub(ap,ac.map(v=>v*t)))}const va=d3*d6-d5*d4;if(va<=0&&d4-d3>=0&&d5-d6>=0){const t=(d4-d3)/((d4-d3)+(d5-d6)),bc=sub(c,b);return len(sub(bp,bc.map(v=>v*t)))}const n=[ab[1]*ac[2]-ab[2]*ac[1],ab[2]*ac[0]-ab[0]*ac[2],ab[0]*ac[1]-ab[1]*ac[0]];return Math.abs(dot(ap,n))/len(n)}
for(const lev of['near','mid']){const {pos,mix,ix}=O[lev],P=v=>[pos[v*3],pos[v*3+1],pos[v*3+2]],stays=v=>pos[v*3+1]>LOW||Math.hypot(pos[v*3],pos[v*3+2])<.45
 const wood=[],by=new Map();for(let i=0;i<ix.length;i+=3){const t=[ix[i],ix[i+1],ix[i+2]];if(mix[t[0]]>.5){if(t.some(stays))wood.push(t.map(P))}else{const k=Math.min(...t);let c=null;for(const v of t)if(by.has(v))c=by.get(v);c||={v:new Set(),keep:false};for(const v of t){c.v.add(v);by.set(v,c)}if(t.some(stays))c.keep=true}}
 const cards=[...new Set(by.values())].filter(c=>c.keep).map(c=>{const p=[...c.v].map(P),m=[0,1,2].map(q=>p.reduce((s,a)=>s+a[q],0)/p.length);return {p,m,r:Math.max(...p.map(a=>len(sub(a,m))))}})
 // points of a card that carry leaves: the middle and half way to its corners
 for(const c of cards)c.s=[c.m,...c.p.map(a=>a.map((v,q)=>v*.6+c.m[q]*.4))]
 const own=cards.map((_,i)=>i),f=a=>{while(own[a]!==a)a=own[a]=own[own[a]];return a};let sum=0
 const near=(a,b)=>{let m=9;for(const u of a.s)for(const v of b.s)m=Math.min(m,len(sub(u,v)));return m}
 for(let i=0;i<cards.length;i++){sum+=cards[i].r;for(let j=i+1;j<cards.length;j++)if(f(i)!==f(j)&&len(sub(cards[i].m,cards[j].m))<LINK+cards[i].r+cards[j].r&&near(cards[i],cards[j])<LINK)own[f(i)]=f(j)}
 const G=new Map();cards.forEach((c,i)=>{const k=f(i);if(!G.has(k))G.set(k,[]);G.get(k).push(c)});const groups=[...G.values()].sort((a,b)=>b.length-a.length)
 console.log(lev,'cards',cards.length,'mean radius',(sum/cards.length).toFixed(2),'clumps',groups.length,'sizes',groups.slice(0,12).map(g=>g.length).join(','))
 for(const g of groups.slice(1)){const m=[0,1,2].map(q=>g.reduce((s,c)=>s+c.m[q],0)/g.length);if(m[1]>TOP)continue;let w=9,l=9;for(const c of g)for(const s of c.s)for(const t of wood)w=Math.min(w,pt(s,...t));for(const o of groups)if(o!==g)for(const a of g)for(const b of o)l=Math.min(l,near(a,b))
  console.log('  ',g.length,'at',m.map(v=>v.toFixed(2)).join(','),'reach',Math.max(...g.map(c=>len(sub(c.m,m))+c.r)).toFixed(2),'to wood',w.toFixed(2),'to other leaves',l.toFixed(2),w>.2?'<- loose':'')}}
