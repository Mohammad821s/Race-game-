// node lanemarks.mjs : the marks on the road say what the lanes do.  Arrows by lane, "stop" and its line where a side street has to stop (lanes.json -> zone.json paint, marks.json)
// Starts from the files of v16.55 (tmp/base55), so it can run again and again.
import fs from 'node:fs'
import {createRequire} from 'node:module'
const sharp=createRequire('file:///D:/Projects/_lod-tools/')('sharp'),B0='D:/Projects/_shibuya/tmp/base55/',OUT='D:/Projects/Race-game-/dist/zone/',{hypot,sin,cos,atan2,abs,min,max,round,floor,PI}=Math
const text=fs.readFileSync(B0+'zone.json','utf8'),z=JSON.parse(text),marks=JSON.parse(fs.readFileSync(B0+'marks.json','utf8')),J=JSON.parse(fs.readFileSync(process.argv[2]||OUT+'lanes.json','utf8'))
const {data:col}=await sharp(OUT+'collide.png').ensureAlpha().raw().toBuffer({resolveWithObject:true}),B=z.raster,kind=(x,y)=>{const i=floor((x-B.x)/B.cell),j=floor((y-B.z)/B.cell);return i<0||j<0||i>=B.w||j>=B.h?-1:round(col[(j*B.w+i)*4+2]/60)}
const line=p=>{const q=[];let a=0,b=0,s=0;for(let i=0;i<p.length;i+=2){a+=p[i];b+=p[i+1];const x=a/100,y=b/100,l=q.at(-1);if(l)s+=hypot(x-l[0],y-l[1]);q.push([x,y,s])}return q}
const at=(q,s)=>{s=max(0,min(q.at(-1)[2],s));let i=0;while(i<q.length-2&&q[i+1][2]<s)i++;const a=q[i],b=q[i+1],f=(s-a[2])/(b[2]-a[2]||1);return [a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f,atan2(b[0]-a[0],a[1]-b[1])]}
const lanes=J.lanes.map((l,i)=>({...l,i,q:line(l.p),to:new Set})),links=J.links.map(k=>({...k,q:line(k.p)}));for(const k of links)lanes[k.a].to.add(k.t)
const pts=[];for(const g of [...lanes,...links])for(let s=0;s<=g.q.at(-1)[2];s+=1.5){const p=at(g.q,s);pts.push([p[0],p[1],g])}
const cells=new Map();for(const p of pts){const k=floor(p[0]/6)+','+floor(p[1]/6);(cells.get(k)||cells.set(k,[]).get(k)).push(p)}
const near=(x,y,r,only)=>{const i=floor(x/6),j=floor(y/6);let m=r,g=null;for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++)for(const p of cells.get((i+a)+','+(j+b))||[]){if(only&&!only(p[2]))continue;const d=hypot(p[0]-x,p[1]-y);if(d<m){m=d;g=p[2]}}return g}
const N={};const note=k=>N[k]=(N[k]||0)+1
// ---- away with the arrows that were laid without knowing the lanes, and with letters on the ways of the cars or in the middle of a junction
const paint=z.paint.filter(r=>r[4]!==15);note.x=z.paint.length-paint.length
const keep=marks.filter(m=>{const [x,y,,k]=m,X=x/100,Y=y/100;if(k>=23&&k<=25){note('old arrow');return false}if(k===20&&near(X,Y,3.2)){note('old stop');return false}
 if((k===21||k===22||k===26)&&near(X,Y,2.4,g=>g.t)&&!near(X,Y,2.4,g=>!g.t)){note('in a junction');return false}return true})
const busy=new Set(),bk=(x,y)=>floor(x/.5)+','+floor(y/.5),LEN={21:[3.6,1.5],22:[3.6,1.5],26:[2.6,1.1],20:[5.2,1.3]}
const fill=(x,y,a,l,w)=>{const s=sin(a),c=cos(a);for(let u=-l/2;u<=l/2+.01;u+=.35)for(let v=-w/2;v<=w/2+.01;v+=.35)busy.add(bk(x+s*u+c*v,y-c*u+s*v))}
for(const [x,y,a,l,w]of paint)fill(x/100,y/100,a/1000,l/100,w/100);for(const [x,y,a,k,q]of keep)if(LEN[k])fill(x/100,y/100,a/1000,LEN[k][0]*q/100,LEN[k][1]*q/100)
const clear=(x,y,a,l,w)=>{const s=sin(a),c=cos(a);for(let u=-l/2;u<=l/2+.01;u+=l/8)for(let v=-w/2;v<=w/2+.01;v+=w/4){const X=x+s*u+c*v,Y=y-c*u+s*v;if(kind(X,Y)!==0||busy.has(bk(X,Y)))return false}return true}
const ang=a=>round((((a%(2*PI))+2*PI)%(2*PI))*1000),lay=(x,y,a,k,q,ahead=0,right=0)=>keep.push([round((x+sin(a)*ahead+cos(a)*right)*100),round((y-cos(a)*ahead+sin(a)*right)*100),ang(a),k,q])
// an arrow: the picture of one way, or two of them on one shaft
const arrow=(x,y,a,t)=>{if(t==='s')lay(x,y,a,23,100);else if(t==='l')lay(x,y,a,24,100);else if(t==='r')lay(x,y,a,25,100)
 else if(t==='ls'){lay(x,y,a,23,100);lay(x,y,a,24,70,-.83,-.13)}else if(t==='rs'){lay(x,y,a,23,100);lay(x,y,a,25,70,-.83,.14)}
 else if(t==='lr'){lay(x,y,a,24,85,0,-.16);lay(x,y,a,25,85,0,.17)}else{lay(x,y,a,23,100);lay(x,y,a,24,70,-.83,-.13);lay(x,y,a,25,70,-.83,.14)}note('arrow '+t)}
// lanes side by side
const group=l=>{let a=l;while(a.l>=0)a=lanes[a.l];const o=[a];while(o.at(-1).r>=0)o.push(lanes[o.at(-1).r]);return o},done=new Set
for(const l0 of lanes){if(done.has(l0))continue;const g=group(l0);g.forEach(l=>done.add(l));if(g.length<2)continue
 const turns=g.some(l=>l.to.has('l')||l.to.has('r'));if(!turns&&!g.some(l=>l.s>=0))continue
 for(const back of[6.6,29,56]){          // one row right across, at one distance from the line
  let best=null;for(let more=0;more<9&&!best;more+=1){const row=g.filter(l=>l.to.size&&l.q.at(-1)[2]>back+more+5).map(l=>[l,...at(l.q,l.q.at(-1)[2]-back-more)]);if(row.length&&row.every(([,x,y,a])=>clear(x,y,a,5.2,1.3)))best=row}
  if(!best){for(const l of g)if(l.to.size&&l.q.at(-1)[2]>back+5){const p=at(l.q,l.q.at(-1)[2]-back);if(clear(p[0],p[1],p[2],5.2,1.2))(best||=[]).push([l,...p])}}
  for(const [l,x,y,a]of best||[]){arrow(x,y,a,[...l.to].sort().join(''));fill(x,y,a,5.2,1.3)}}}
// ---- a side street stops: its line, and the word before it
const across=(x,y,a)=>{let l=0,r=0;while(l<3.2&&kind(x-cos(a)*(l+.1),y-sin(a)*(l+.1))===0)l+=.1;while(r<3.2&&kind(x+cos(a)*(r+.1),y+sin(a)*(r+.1))===0)r+=.1;return [l,r]}
const lines=z.paint.filter(r=>r[4]===45||r[4]===40)
for(const l of lanes){if(!l.m)continue;const L=l.q.at(-1)[2],[x,y,a]=at(l.q,L)
 const there=lines.some(([u,v,b,n])=>{const dx=u/100-x,dy=v/100-y,f=dx*sin(a)-dy*cos(a),s=dx*cos(a)+dy*sin(a);return abs(f)<1.6&&abs(s)<n/200+.6&&abs(sin(b/1000-a))>.7})
 if(!there){let [lf,rt]=across(x,y,a);lf=min(lf,1.65)-.12;rt=min(rt,1.65)-.12;if(lf+rt>1.6){const m=(rt-lf)/2,X=x+cos(a)*m,Y=y+sin(a)*m;paint.push([round(X*100),round(Y*100),ang(a+PI/2),round((lf+rt)*100),45]);fill(X,Y,a+PI/2,lf+rt,.45);note('stop line')}}
 let ok=false;for(const back of[3.6,4.4,5.4,6.6,8]){if(L<back+2)break;const p=at(l.q,L-back);if(clear(p[0],p[1],p[2],5,1.1)){lay(p[0],p[1],p[2],20,100);fill(p[0],p[1],p[2],5.2,1.3);note('stop word');ok=true;break}}if(!ok)note('no room for the word')}
keep.sort((a,b)=>(a[3]>=12&&a[3]<16?0:a[3]<12?1:2)-(b[3]>=12&&b[3]<16?0:b[3]<12?1:2))
z.paint=paint;fs.writeFileSync(OUT+'zone.json',JSON.stringify(z));fs.writeFileSync(OUT+'marks.json',JSON.stringify(keep).replace(/\],\[/g,'],\n['))
console.log('paint',z.paint.length,'(arrows taken out:',note.x,') marks',marks.length,'->',keep.length,JSON.stringify(N),'zone.json',text.length,'->',JSON.stringify(z).length)
