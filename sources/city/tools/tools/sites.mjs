// Places made by hand, called by furnish.mjs: two building sites, a yard to drift in, the shrine under its cherry trees, quiet corners.
// put(name,x,z,bearing,opts), H height of the ground, gap free distance, ground kind of ground, r random 0-1
import fs from 'node:fs'
export function sites({put,H,gap,ground,r,seed,solid,trees,line,clear}){
 const TAU=Math.PI*2,deg=Math.PI/180
 // hoarding along a line of points; the site lies on the side of `mid`.  The painted waves run on over three panels.
 const fence=(P,mid)=>{for(let q=0;q+1<P.length;q++){let a=P[q],b=P[q+1],l=Math.hypot(b[0]-a[0],b[1]-a[1]);let nx=(b[1]-a[1])/l,nz=-(b[0]-a[0])/l;const c=[(a[0]+b[0])/2,(a[1]+b[1])/2];if((mid[0]-c[0])*nx+(mid[1]-c[1])*nz>0){nx=-nx;nz=-nz}
  // from the left to the right of who stands outside
  if((b[0]-a[0])*nz+(b[1]-a[1])*-nx<0)[a,b]=[b,a];const n=Math.max(1,Math.round(l/3.94));for(let i=0;i<n;i++){const f=(i+.5)/n,x=a[0]+(b[0]-a[0])*f+nx*(i%2)*.025,z=a[1]+(b[1]-a[1])*f+nz*(i%2)*.025;put('fence'+i%3,x,z,Math.atan2(nx,-nz),{check:false,solid:true,rad:.2,y:Math.min(H(x,z),H(x-nz*1.9,z+nx*1.9),H(x+nz*1.9,z-nx*1.9))+.1})}}}
 const site=(name,x,z,a,o={})=>put(name,x,z,a,{check:false,solid:true,...o})
 // ---- the great shop that is being built anew, north-west
 seed(11);const turn=-38.4*deg
 fence([[-401,-176],[-379,-157.7],[-365.3,-137.7],[-349.5,-120.5],[-351.5,-113],[-361.5,-108.6],[-381.5,-101.8],[-401.6,-93.2],[-431,-81.2]],[-405,-130])
 site('frame',-424,-126.5,turn);site('frame',-404.2,-142.2,turn,{y:H(-424,-126.5)+.13});site('crane',-392,-122,.7);site('crane',-430,-101,2.4,{s:.86});site('cabin',-376,-120,turn+Math.PI);site('cabin',-389,-108,-21*deg)
 for(const [x,z]of[[-383,-131],[-410,-112],[-418,-106]])site('boxes',x,z,r()*TAU);for(let i=0;i<5;i++)site('jersey',-372-i*2.2,-127+i*1.1,turn)
 // ---- the station that is never finished
 fence([[70.5,145.5],[22,145.5],[17.5,157],[17.5,172],[24,191],[33.5,207],[58,198.5],[72.5,192.5]],[46,168])
 site('frame',47,170,-20*deg);site('crane',30,186,4.1,{s:.92});site('cabin',36,152.5,Math.PI);site('cabin',56,152.5,Math.PI);for(const [x,z]of[[25,160],[62,186]])site('boxes',x,z,r()*TAU)
 // ---- a yard to drift in: barriers round it, cones to swing through
 const cone=(x,z)=>put('cone',x,z,r()*TAU,{on:[1,2,3],pad:.1});seed(5)
 for(let k=0;k<2;k++)for(let i=0;i<14;i++){const t=i/14*TAU,x=252+k*31,z=-288+k*13;cone(x+Math.cos(t)*7.2,z+Math.sin(t)*7.2)}
 for(let i=0;i<9;i++)cone(236+i*6.6,-262+(i%2)*3.4)
 for(let i=0;i<9;i++)put('jersey',298.5-i*.35,-303+i*4.4,Math.PI/2,{on:[1,2,3],solid:true,pad:-.2});for(let i=0;i<5;i++)put('barrier',246+i*9,-318+i*3.2,18*deg+Math.PI,{on:[1,2,3],solid:true})
 for(let i=0;i<4;i++)put(['vend_a','vend_c','vend_d','vend_b'][i],233.5+i*1.1,-307.5+i*.0,Math.PI,{on:[1,2,3],solid:true,pad:-.09});put('bench',240.5,-307.4,Math.PI,{on:[1,2,3],solid:true})
 // ---- the shrine: gate to the street in the south, lanterns, cherry trees, a small house of the god
 put('torii',541,249.5,Math.PI,{on:[1,2,3],check:false});for(const q of[-1,1]){solid(541+q*2.2,249.5,.28)}
 put('shrine',560.5,228.5,Math.PI,{on:[1,2,3],check:false,solid:true})
 for(const [x,z,h,k]of[[534,244.5,9,0],[548.5,244,8.5,1],[531.5,229.5,10,1],[541.5,223.5,8,0],[553,250.5,9.5,0],[526.5,251.5,8.5,1],[565,243,9,0],[512,232,8,1],[556,239.5,8,1]])trees(x,z,h,k)
 // ---- quiet corners: a ring of planters and seats
 const ring=(x,z,R,n)=>{for(let i=0;i<n;i++){const t=i/n*TAU,X=x+Math.sin(t)*R,Z=z-Math.cos(t)*R;put(i%2?'bench':'tub',X,Z,i%2?t:r()*TAU,{on:[1,2,3],solid:true})}}
 ring(-289,118,6,8);ring(447,108,5,8);ring(478,98,5,8);ring(48,102,6,10)
 for(const [x,z,h,k]of[[-289,118,9.5,0],[447,108,9,1],[478,98,9,0],[48,102,9.5,1]])trees(x,z,h,k)
 put('kiosk',-300,112,45*deg+Math.PI,{on:[1,2,3],solid:true});put('kiosk',34,104,Math.PI*.5,{on:[1,2,3],solid:true})
 const any={on:[1,2,3],check:false},free=(x,z,q)=>gap(x,z)>q&&ground(x,z)>0&&ground(x,z)<4
 // ---- the night market on the square east of the station: two rows of stalls face each other under strings of lanterns, tables at the ends
 {seed(77);const cx=151.5,cz=40,d=[.9636,-.2673],n=[.2673,.9636],at=(u,v)=>[cx+d[0]*u+n[0]*v,cz+d[1]*u+n[1]*v],head=(x,z)=>Math.atan2(x,-z);let k=0
  for(const s of[-1,1])for(let i=0;i<5;i++){const [x,z]=at((i-2)*4.1,s*4.6);put('stall'+(k++*3+(s>0?1:0))%4,x,z,head(-n[0]*s,-n[1]*s),{...any,solid:true})}
  const P=[];for(const u of[-11.4,0,11.4])for(const v of[-2.3,2.3]){const [x,z]=at(u,v);P.push([x,z,H(x,z)+.13+4.2]);put('lpost',x,z,0,{...any,solid:true})}
  const hang=(a,b,sag)=>{line(a,b,sag);const l=Math.hypot(b[0]-a[0],b[1]-a[1]),m=Math.floor(l/1.12);for(let i=0;i<m;i++){const f=(i+.5)/m;put(i%5===2?'lantern_w':'lantern',a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f,r()*TAU,{y:a[2]+(b[2]-a[2])*f-sag*4*f*(1-f),s:.86,check:false})}}
  hang(P[0],P[2],.55);hang(P[2],P[4],.55);hang(P[1],P[3],.55);hang(P[3],P[5],.55);hang(P[0],P[1],.3);hang(P[4],P[5],.3);hang(P[0],P[3],.5);hang(P[2],P[5],.5)
  for(const s of[-1,1])for(const [u,v]of[[13.6,-2.6],[13.9,.3],[13.5,3.1],[16.6,-1.2],[16.8,1.9]]){const [x,z]=at(s*u,v);if(free(x,z,1.2))put('tables',x,z,r()*TAU,{on:[1,2,3],pad:.1})}
  for(const s of[-1,1])for(const u of[-6.1,-2.05,2.05,6.1]){const [x,z]=at(u,s*5.2);put(['crate','bin','crate','boxes'][Math.floor(r()*4)],x,z,r()*TAU,{on:[1,2,3],pad:-.1})}}
 // ---- the square west of the station: the old green carriage on its last piece of track, a clock, trees to meet under
 {let best=[-9];for(let a=0;a<Math.PI;a+=.05)for(let x=16;x<=32;x+=.5)for(let z=60;z<=76;z+=.5){const s=Math.sin(a),c=Math.cos(a);let m=9;for(const [u,v]of[[0,0],[2.1,7.3],[-2.1,7.3],[2.1,-7.3],[-2.1,-7.3],[2.1,0],[-2.1,0],[0,7.3],[0,-7.3]]){const X=x+c*u-s*v,Y=z+s*u+c*v;if(!free(X,Y,.3)){m=-9;break}m=Math.min(m,gap(X,Y))}if(m>best[0])best=[m,x,z,a]}
  if(best[0]>0){put('tram',best[1],best[2],best[3],{...any,solid:true});console.log('the old carriage stands at',best.slice(1).map(v=>+v.toFixed(2)).join(' '),'room',best[0].toFixed(1))}else console.log('no room for the old carriage')}
 put('clock',24,33,Math.PI*.25,{...any,solid:true})
 // ---- groves: trees with seats under them
 const grove=(cx,cz,R,n,kind,seats=1)=>{seed(cx*7+cz*3);const T=[];for(let t=0;t<900&&T.length<n;t++){const a=r()*TAU,q=Math.sqrt(r())*R,x=cx+Math.sin(a)*q,z=cz-Math.cos(a)*q;if(!free(x,z,2.3)||!clear(x,z,1.6,H(x,z)+.13)||T.some(p=>Math.hypot(p[0]-x,p[1]-z)<6.2))continue;{let road=0;for(let b=0;b<8;b++)if(ground(x+Math.sin(b*TAU/8)*1.7,z-Math.cos(b*TAU/8)*1.7)===0)road++;if(road&&road<8)continue}T.push([x,z]);if(n<16&&free(x,z,1.9))put('bed',x,z,r()*TAU,{...any,solid:true,rad:1.5});trees(x,z,kind===2?8+r()*4:7+r()*3,kind===3?(r()<.5?2:r()<.5?0:1):kind===2?2:r()<.5?0:1)}
  for(const [x,z]of T)for(let i=0;i<seats;i++){const a=r()*TAU;put(r()<.62?'bench':'tub',x+Math.sin(a)*2.3,z-Math.cos(a)*2.3,a,{on:[1,2,3],solid:true})}return T.length}
 const G=[[24,24,12,5,3],[22,104,11,4,2],[54,133,10,4,3],[-370,-292,18,9,2],[-286,140,13,5,3],[526,-368,34,20,1],[572,-338,24,11,3],[600,-372,22,8,3],[447,-305,16,7,3],[422,-332,12,5,2],[378,-320,13,5,2],[404,101,16,8,3],[460,95,12,5,2],[275,-243,13,4,2],[324,-361,13,5,3],[448,203,12,5,3],[-594,247,10,3,2],[112,52,14,4,2],[-420,370,12,4,2],[476,-378,12,4,1]]
 console.log('groves',G.map(g=>grove(...g)).join(' '))
 // ---- car parks: stops in every bay, the tall sign by the street, the machine beside it
 {const L=JSON.parse(fs.readFileSync(new URL('./lots.json',import.meta.url),'utf8')).bays,lots=new Map();for(const [x,z,a,n]of L){const f=[Math.sin(a),-Math.cos(a)];put('stops',x-f[0]*1.75,z-f[1]*1.75,a,{...any,rad:.5});if(!lots.has(n))lots.set(n,[]);lots.get(n).push([x,z])}
  for(const [n,b]of lots){const c=b.reduce((s,q)=>[s[0]+q[0]/b.length,s[1]+q[1]/b.length],[0,0]);let best=null;seed(n*91+5)
   for(let a=0;a<TAU;a+=.06)for(let q=5;q<26;q+=.5){const x=c[0]+Math.sin(a)*q,z=c[1]-Math.cos(a)*q;if(!free(x,z,.75)||!clear(x,z,.7,H(x,z)+.13)||b.some(p=>Math.hypot(p[0]-x,p[1]-z)<3.1))continue;let road=9;for(let b2=0;b2<TAU;b2+=TAU/16)for(let t=.8;t<6;t+=.4)if(ground(x+Math.sin(b2)*t,z-Math.cos(b2)*t)===0){road=Math.min(road,t);best=!best||road+q*.04<best[0]?[road+q*.04,x,z,b2]:best;break}}
   if(best){const [,x,z,b2]=best;put('pboard',x,z,b2+Math.PI/2,{...any,solid:true});for(const [nm,o]of[['meter',1.5],['vend_a',-1.6],['vend_c',-2.7]]){const X=x+Math.cos(b2)*o,Y=z+Math.sin(b2)*o;if(free(X,Y,.4))put(nm,X,Y,b2,{on:[1,2,3],solid:true,pad:-.09})}}else console.log('no place for the sign of lot',n)}}
}
