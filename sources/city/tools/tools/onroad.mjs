// node onroad.mjs x,z x,z … : nearest point on a drivable way, with its bearing (degrees), class and width
import fs from 'node:fs'
const Z=JSON.parse(fs.readFileSync('D:/Projects/Race-game-/dist/zone/zone.json','utf8'))
const inP=(r,x,z)=>{let s=false;for(let i=0,j=r.length-1;i<r.length;j=i++){const a=r[i],b=r[j];if((a[1]>z)!==(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])s=!s}return s}
export const inside=(x,z)=>Z.buildings.some(b=>b.mn<50&&b.st!=='roof'&&inP(b.rings[0].c,x*100,z*100))
export function near(x,z,ok=w=>w.k!=='ped'&&w.k!=='motorway'){let best=null;for(const w of Z.net){if(!ok(w))continue;for(let i=0;i+1<w.c.length;i++){const f=100,[ax,az]=w.c[i],[bx,bz]=w.c[i+1],k=Math.abs(ax)>700||Math.abs(az)>700?.01:1,dx=(bx-ax)*k,dz=(bz-az)*k,l=dx*dx+dz*dz||1e-9,t=Math.max(0,Math.min(1,((x-ax*k)*dx+(z-az*k)*dz)/l)),px=ax*k+dx*t,pz=az*k+dz*t,d=Math.hypot(px-x,pz-z);if(!best||d<best.d)best={d,x:+px.toFixed(1),z:+pz.toFixed(1),a:Math.round(Math.atan2(dx,-dz)*180/Math.PI),k:w.k,w:w.w}}}return best}
if(process.argv[2])for(const s of process.argv.slice(2)){const [x,z]=s.split(',').map(Number);console.log(s,JSON.stringify(near(x,z)),inside(x,z)?'INSIDE a building':'')}
