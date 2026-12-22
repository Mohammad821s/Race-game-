// Do the small pictures of a tier for weak phones still say the same as the big ones?  Every <name>_s / <name>_sd page against its big one, colours also where alpha is nought (sharp loses them when it shrinks four channels at once).   DIST=<dist> node texcheck.mjs
import fs from 'node:fs'
import {back} from './fleetfile.mjs'
const D=(process.env.DIST||'D:/Projects/Race-game-/dist/').replace(/([^/])$/,'$1/')+'zone/',size=f=>{const b=fs.readFileSync(f);return [b.readUInt32LE(20),b.readUInt32LE(24),b.readUInt32LE(36)]}
const list=[...fs.readdirSync(D),...fs.existsSync(D+'cars')?fs.readdirSync(D+'cars').map(f=>'cars/'+f):[]].filter(f=>/_s(d)?\.\d+\.ktx2$/.test(f));let bad=0
for(const s of list){const b=s.replace(/_s(d?)\.(\d+)\./,(m,d,n)=>(d?'_d':'')+'.'+n+'.');if(!fs.existsSync(D+b)||/^(cars\/train|walls_col)/.test(s))continue;      // the train for weak phones is a build of its own, the small walls have their rooms painted in
 const [w,h]=size(D+s),[W,H]=size(D+b),S=back(fs.readFileSync(D+s)),B=back(fs.readFileSync(D+b)),kx=W/w,ky=H/h;if(kx!==ky||kx%1){console.log(s,'other shape',w,h,W,H);continue}
 let e=0,z=0,n=0,ez=0;for(let y=0;y<h;y+=3)for(let x=0;x<w;x+=3){const o=(y*w+x)*4;let m=[0,0,0,0];for(let j=0;j<ky;j++)for(let i=0;i<kx;i++){const q=((y*ky+j)*W+x*kx+i)*4;for(let c=0;c<4;c++)m[c]+=B[q+c]}m=m.map(v=>v/kx/ky);const d=((S[o]-m[0])**2+(S[o+1]-m[1])**2+(S[o+2]-m[2])**2)/3;n++;e+=d;if(m[3]<8){z++;ez+=d}}
 const all=Math.sqrt(e/n),hole=z?Math.sqrt(ez/z):0,wrong=all>14||z/n>.02&&hole>14;if(wrong)bad++;console.log((wrong?'WRONG ':'ok    ')+s.padEnd(28),w+'x'+h,'apart',all.toFixed(1),'where alpha is 0 ('+(z/n*100).toFixed(0)+'%)',hole.toFixed(1))}
console.log(bad?bad+' pages are wrong':'all small pages agree with the big ones');process.exitCode=bad?1:0
