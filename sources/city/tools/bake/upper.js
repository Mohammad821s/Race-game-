// Upper floors: four bays of 2.7 m, one storey. Every module repeats sideways and upwards.
import * as T from 'three'
import {W,BAY,Module,mat,draw,place} from './kit.js'
let s0=7;const rnd=()=>(s0=(s0*16807)%2147483647)/2147483647,seed=n=>{s0=n*7919%2147483647||7}
// ---- shared surfaces (colours are light reflected, 0 to 1)
export const c={
 alu:mat({color:[.5,.51,.52],rough:.42}),bronze:mat({color:[.075,.062,.05],rough:.4}),black:mat({color:[.022,.022,.024],rough:.42}),white:mat({color:[.74,.74,.72],rough:.5}),
 grey:mat({color:[.25,.26,.27],rough:.6}),dark:mat({color:[.02,.021,.023],rough:.8}),steel:mat({color:[.33,.34,.35],rough:.38}),zinc:mat({color:[.4,.42,.44],rough:.45}),
 open:mat({glass:true,tint:true}),shut:mat({glass:true}),
 pvc:mat({color:[.56,.55,.5],rough:.55}),pvcg:mat({color:[.33,.33,.33],rough:.55}),cream:mat({color:[.62,.57,.46],rough:.6}),
}
const canvasTone=(g,w,h,a,b)=>{const k=g.createLinearGradient(0,0,0,h);k.addColorStop(0,a);k.addColorStop(1,b);g.fillStyle=k;g.fillRect(0,0,w,h)}
const folds=(base,deep,n)=>draw(512,512,(g,w,h)=>{g.fillStyle=base;g.fillRect(0,0,w,h);for(let i=0;i<n;i++){const x=(i+.2+rnd()*.6)*w/n,k=w/n*(.5+rnd()*.5),d=g.createLinearGradient(x-k/2,0,x+k/2,0);d.addColorStop(0,'rgba(0,0,0,0)');d.addColorStop(.5,deep);d.addColorStop(.62,'rgba(255,255,255,.16)');d.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=d;g.fillRect(x-k/2,0,k,h)}canvasShade(g,w,h)})
const canvasShade=(g,w,h)=>{const k=g.createLinearGradient(0,0,0,h);k.addColorStop(0,'rgba(0,0,0,.34)');k.addColorStop(.22,'rgba(0,0,0,.02)');k.addColorStop(1,'rgba(0,0,0,.12)');g.fillStyle=k;g.fillRect(0,0,w,h)}
const slats=(base,n)=>draw(256,512,(g,w,h)=>{g.fillStyle=base;g.fillRect(0,0,w,h);for(let i=0;i<n;i++){const y=i*h/n;g.fillStyle='rgba(0,0,0,.42)';g.fillRect(0,y,w,h/n*.24);g.fillStyle='rgba(255,255,255,.18)';g.fillRect(0,y+h/n*.3,w,h/n*.2)}canvasShade(g,w,h)})
const room=(wall,floor)=>draw(256,256,(g,w,h)=>{canvasTone(g,w,h,wall,floor);g.fillStyle='rgba(255,240,205,.5)';g.fillRect(w*.3,h*.06,w*.4,h*.035);g.fillStyle='rgba(0,0,0,.45)';g.fillRect(w*.08,h*.55,w*.2,h*.45);g.fillRect(w*.7,h*.48,w*.22,h*.52)})
const behind={lace:()=>mat({own:true,map:folds('#d9d8d2','rgba(110,112,116,.5)',16)}),beige:()=>mat({own:true,map:folds('#b9a688','rgba(60,45,30,.55)',12)}),blue:()=>mat({own:true,map:folds('#7d8ba0','rgba(20,28,45,.55)',12)}),brown:()=>mat({own:true,map:folds('#7b5a45','rgba(25,12,8,.6)',12)}),
 blind:()=>mat({own:true,map:slats('#cfcfca',34)}),blindD:()=>mat({own:true,map:slats('#8d9196',34)}),roll:()=>mat({own:true,map:draw(64,256,(g,w,h)=>{g.fillStyle='#ddd9cb';g.fillRect(0,0,w,h);canvasShade(g,w,h)})}),
 room:()=>mat({own:true,map:room('#2b2d31','#17181b')}),warm:()=>mat({own:true,map:room('#3a3229','#1d1814')})}
const B={};export const back=k=>B[k]??=behind[k]()
// What a window shows: a closed curtain (kept as baked) or an open room (the game puts a real room picture there).
const CLOSED=['lace','lace','beige','blind','blue','roll','brown','blindD']
export function pane(M,x0,x1,y0,y1,z,kind){
 kind??=rnd()<.55?'room':CLOSED[Math.floor(rnd()*CLOSED.length)]
 const open=kind==='room'||kind==='warm';M.quad(x0,x1,y0,y1,z-(open?.5:.09),back(kind));M.quad(x0,x1,y0,y1,z,open?c.open:c.shut)
}
// A sliding pair: outer frame, two sashes one behind the other.
export function sash(M,x0,x1,y0,y1,z,f=c.alu,{n=2,t=.045,kind,bar=0,deep=.09}={}){
 M.box(x0,x1,y0,y0+t,z-deep,z,f);M.box(x0,x1,y1-t,y1,z-deep,z,f);M.box(x0,x0+t,y0,y1,z-deep,z,f);M.box(x1-t,x1,y0,y1,z-deep,z,f)
 const a=x0+t*.6,w=(x1-x0-t*1.2)/n,k=kind??(rnd()<.55?'room':CLOSED[Math.floor(rnd()*CLOSED.length)])
 for(let i=0;i<n;i++){const p=a+i*w-(i?.02:0),q=a+(i+1)*w+(i<n-1?.02:0),d=z-(i%2?.055:.02),e=t*.8
  M.box(p,p+e,y0+t*.7,y1-t*.7,d-.03,d,f);M.box(q-e,q,y0+t*.7,y1-t*.7,d-.03,d,f);M.box(p,q,y0+t*.6,y0+t*.6+e,d-.03,d,f);M.box(p,q,y1-t*.6-e,y1-t*.6,d-.03,d,f)
  if(bar)M.box(p,q,y0+bar-.018,y0+bar+.018,d-.028,d-.002,f)
  pane(M,p+e*.5,q-e*.5,y0+t,y1-t,d-.015,k)}
}
// One fixed light with a frame, mullions at xs, transoms at ys.
export function fixed(M,x0,x1,y0,y1,z,f=c.alu,{xs=[],ys=[],t=.05,deep=.1,kind,each=true}={}){
 const X=[x0,...xs,x1],Y=[y0,...ys,y1]
 M.box(x0,x1,y0,y0+t,z-deep,z,f);M.box(x0,x1,y1-t,y1,z-deep,z,f);M.box(x0,x0+t,y0,y1,z-deep,z,f);M.box(x1-t,x1,y0,y1,z-deep,z,f)
 for(const x of xs)M.box(x-t/2,x+t/2,y0,y1,z-deep,z,f);for(const y of ys)M.box(x0,x1,y-t/2,y+t/2,z-deep,z,f)
 let k=kind;for(let i=0;i+1<X.length;i++){if(each&&!kind)k=undefined;pane(M,X[i],X[i+1],y0+t/2,y1-t/2,z-deep*.6,k)}
}
export const vent=(M,x,y,z,r=.085)=>{M.disc(x,y,z+.03,r,.06,c.alu);M.disc(x,y-.01,z+.062,r*.72,.01,c.dark)}
export const pipe=(M,x,z,r=.05,m=c.pvc)=>{M.cyl(x,-.01,M.h+.01,z,r,m);for(const f of[.25,.75])M.box(x-r*1.35,x+r*1.35,M.h*f-.025,M.h*f+.025,z-r,z+r*1.15,c.steel)}
// An outdoor unit: box, round grille with rings, feet.
export function ac(M,x,y,z,{w=.8,h=.56,d=.3,m=c.cream,two=false}={}){
 M.box(x,x+w,y+.05,y+h+.05,z-d,z,m);M.box(x+.05,x+.15,y,y+.06,z-d,z,c.grey);M.box(x+w-.15,x+w-.05,y,y+.06,z-d,z,c.grey)
 const r=h*.4,cx=x+w*.38,cy=y+.05+h*.5;M.disc(cx,cy,z+.006,r,.012,c.dark);for(let i=1;i<=5;i++){const e=M.add(new T.TorusGeometry(r*i/5,.007,6,28),m,cx,cy,z+.016)}
 for(let i=0;i<4;i++){const e=M.box(cx-r,cx+r,cy-.006,cy+.006,z+.01,z+.02,m);e.rotation.z=i*Math.PI/4}
 for(let i=0;i<6;i++)M.box(x+w*.76,x+w*.95,y+h*.3+i*.045,y+h*.3+i*.045+.012,z,z+.008,c.grey);M.disc(cx,cy,z+.022,r*.2,.012,c.grey)
}
const P=(photo,size,o={})=>mat({photo,size,tint:true,...o})
const four=f=>{for(let i=0;i<4;i++)f(i*BAY,i)}
// ---- the storeys
export const upper={
 // white mosaic tile, a sliding window in every bay
 tile2(){seed(3);const M=new Module(3.2),w=P('Tiles133A',.9),holes=[];four(x=>holes.push([x+.48,x+2.22,.98,2.3,.13]));M.wall(0,W,0,3.2,0,w,holes)
  four((x,i)=>{sash(M,x+.48,x+2.22,.98,2.3,-.07);M.box(x+.42,x+2.28,.92,.98,-.13,.05,c.alu);M.box(x+.42,x+2.28,2.3,2.335,-.05,.09,c.alu);if(i%2)vent(M,x+.2,2.42,0);else M.box(x+.12,x+.28,2.36,2.52,0,.07,c.alu)});pipe(M,W/2,.07);M.box(0,W,3.08,3.14,-.02,.03,P('Concrete034',2));return M},
 // beige brick tile: a wide window and a slit, bay by bay
 tileB(){seed(11);const M=new Module(3.2),w=P('Bricks103',.9,{color:[.98,.98,1],sat:.5}),h=[[.5,3.3,.9,2.35,.15],[3.95,4.5,.9,2.35,.15],[5.9,8.7,.9,2.35,.15],[9.35,9.9,.9,2.35,.15]];M.wall(0,W,0,3.2,0,w,h)
  for(const [a,b,y0,y1]of h){if(b-a>1)fixed(M,a,b,y0,y1,-.06,c.bronze,{xs:[a+.95,b-.95]});else sash(M,a,b,y0,y1,-.07,c.bronze,{n:1});M.box(a-.05,b+.05,y0-.06,y0,-.12,.05,c.bronze)}
  M.box(0,W,0,.16,0,.045,P('Concrete046',2.4));vent(M,4.95,2.5,0);vent(M,10.35,2.5,0);pipe(M,5.2,.06,.045,c.pvcg);return M},
 // brown tile, tall windows behind a black railing
 tileN(){seed(5);const M=new Module(3.2),w=P('Bricks104',.8,{color:[.62,.55,.5],sat:.75}),h=[];four(x=>h.push([x+.55,x+2.15,.3,2.45,.2]));M.wall(0,W,0,3.2,0,w,h)
  four(x=>{sash(M,x+.55,x+2.15,.3,2.45,-.13,c.black);for(const y of[.36,1.25])M.box(x+.48,x+2.22,y,y+.045,.02,.06,c.black);for(let k=0;k<=15;k++)M.box(x+.5+k*.114,x+.518+k*.114,.38,1.26,.03,.05,c.black);M.box(x+.5,x+2.2,2.45,2.6,0,.04,P('Concrete034',2))});return M},
 // charcoal tile and a dark band of windows
 tileD(){seed(17);const M=new Module(3.4),w=P('Tiles138',1.2,{color:[1.6,1.6,1.65]});M.wall(0,W,0,3.4,0,w,[[0,W,1.0,2.75,.22]]);four((x,i)=>{fixed(M,x,x+BAY,1.0,2.75,-.12,c.black,{xs:[x+1.35],ys:[1.45],each:false})});M.box(0,W,.95,1.0,-.2,.05,c.black);M.box(0,W,2.75,2.8,-.05,.06,c.black);return M},
 // fair-faced concrete with its tie holes, deep square windows
 conc(){seed(23);const M=new Module(3.4),w=P('Concrete008',2.7,{color:[1,1,1]}),h=[];four(x=>h.push([x+.4,x+2.3,.7,2.6,.36]));M.wall(0,W,0,3.4,0,w,h,P('Concrete034',2.2,{color:[.86,.86,.86]}))
  four(x=>{fixed(M,x+.4,x+2.3,.7,2.6,-.26,c.black,{xs:[x+1.75]});M.box(x+.38,x+2.32,.66,.7,-.34,.03,c.steel)});return M},
 // concrete, one long window band behind round columns
 concR(){seed(29);const M=new Module(3.4),w=P('Concrete046',2.4),h=[[0,W,1.15,2.8,.5]];M.wall(0,W,0,3.4,0,w,h);fixed(M,0,W,1.15,2.8,-.42,c.alu,{xs:[1.35,2.7,4.05,5.4,6.75,8.1,9.45],each:true});M.box(0,W,1.09,1.15,-.45,.04,c.zinc);for(const x of[2.7,8.1])M.box(x-.24,x+.24,1.15,2.8,-.4,-.02,w);M.box(0,W,.02,.045,-.02,.004,c.dark);return M},
 // office: aluminium spandrel, window band with mullions every 1.35 m
 spandrel(){seed(31);const M=new Module(3.7),p=P('MetalPlates005',2.7,{color:[1.25,1.25,1.25],bump:.25,rough:1.4,tint:true}),k=mat({color:[.62,.63,.64],rough:.45,tint:true});M.quad(0,W,0,3.7,-.1,c.dark)
  for(let i=0;i<8;i++){const x=i*1.35;M.box(x+.012,x+1.338,.03,1.05,-.09,0,k);M.box(x+.012,x+1.338,3.33,3.67,-.09,0,k)}M.box(0,W,1.05,1.1,-.1,.05,c.alu);M.box(0,W,3.28,3.33,-.1,.03,c.alu)
  for(let i=0;i<8;i++){const x=i*1.35;pane(M,x+.03,x+1.32,1.1,3.28,-.08,i%3===0?'blind':rnd()<.35?'roll':'room');M.box(x-.03,x+.03,1.1,3.28,-.1,.045,c.alu)}return M},
 // precast grid: deep white frames
 grid(){seed(37);const M=new Module(3.8),w=P('Concrete034',2.2,{color:[1.1,1.1,1.08]}),h=[];four(x=>h.push([x+.3,x+2.4,.45,3.45,.62]));M.wall(0,W,0,3.8,0,w,h)
  four(x=>{fixed(M,x+.3,x+2.4,.45,3.45,-.55,c.black,{xs:[x+1.35],ys:[1.15]});M.box(x-.008,x+.008,0,3.8,-.02,.002,c.dark)});M.box(0,W,-.008,.008,-.02,.002,c.dark);return M},
 // tall glass behind thin upright fins
 fins(){seed(41);const M=new Module(3.8),f=mat({color:[.66,.66,.65],rough:.4,tint:true});for(let i=0;i<4;i++){const x=i*BAY;fixed(M,x,x+BAY,.42,3.8,-.4,c.alu,{xs:[x+1.35],t:.04})}M.box(0,W,0,.42,-.45,-.06,f);for(let i=0;i<12;i++)M.box(i*.9-.035,i*.9+.035,0,3.8,-.4,0,f);return M},
 // curtain wall, light mullions, pale opaque band
 curtA(){seed(43);const M=new Module(3.9),s=mat({color:[.2,.25,.29],rough:.16,tint:true});for(let i=0;i<8;i++){const x=i*1.35;M.quad(x+.02,x+1.33,.02,.98,-.03,s);pane(M,x+.02,x+1.33,1.03,3.88,-.03,rnd()<.22?'blind':'room');M.box(x-.025,x+.025,0,3.9,-.08,.0,c.alu)}M.box(0,W,.98,1.03,-.08,-.005,c.alu);M.box(0,W,-.02,.02,-.08,-.005,c.alu);return M},
 // dark flush glass, hair joints
 curtB(){seed(47);const M=new Module(3.9);for(let i=0;i<6;i++){const x=i*1.8;pane(M,x+.008,x+1.792,.9,3.892,-.01,rnd()<.15?'blindD':'room');M.quad(x+.008,x+1.792,.008,.884,-.012,mat({color:[.045,.055,.065],rough:.12}));M.box(x-.008,x+.008,0,3.9,-.05,-.02,c.dark)}M.box(0,W,.884,.9,-.05,-.02,c.dark);M.box(0,W,-.008,.008,-.05,-.02,c.dark);return M},
 // flats: glass balustrade, sliding doors behind, outdoor units
 aptG(){seed(53);const M=new Module(3.0),w=P('Tiles136A',1.2),D=-1.25,h=[];four(x=>h.push([x+.35,x+2.2,.1,2.2,.1]));M.wall(0,W,0,2.8,D,w,h);four((x,i)=>{sash(M,x+.35,x+2.2,.1,2.2,D-.04,c.alu)});
  M.box(0,W,-.1,.1,D,-.02,P('Concrete034',2));M.box(0,W,2.78,2.9,D,-.02,P('Concrete034',2));const fr=mat({color:[.55,.6,.6],rough:.3});
  M.box(0,W,1.14,1.2,-.09,-.01,c.alu);M.box(0,W,.1,.15,-.08,-.02,c.alu);for(let i=0;i<8;i++){const x=i*1.35;M.box(x-.02,x+.02,.1,1.15,-.08,-.02,c.alu);M.quad(x+.03,x+1.32,.16,1.13,-.045,fr)}
  for(const x of[2.62,8.02])M.box(x,x+.05,.1,2.78,D,-.12,c.white);ac(M,4.5,.1,D+.42);ac(M,9.9,.1,D+.42);M.rod(.2,2.5,2.05,-.45,.014,c.steel);M.rod(5.6,7.9,2.05,-.45,.014,c.steel);vent(M,2.45,2.45,D);vent(M,5.2,2.45,D);return M},
 // flats: tiled parapet with an upright slot
 aptT(){seed(59);const M=new Module(3.0),w=P('Bricks093',1.1,{sat:.45,color:[.95,.95,.97]}),D=-1.25,h=[];four(x=>h.push([x+.35,x+2.2,.1,2.2,.1]));M.wall(0,W,0,2.8,D,P('Plaster001',2.5,{color:[.95,.95,.93]}),h);four(x=>sash(M,x+.35,x+2.2,.1,2.2,D-.04,c.bronze));
  M.wall(0,W,-.12,1.22,0,w,[[2.6,2.8,.12,1.1,.14],[8.0,8.2,.12,1.1,.14]]);M.box(0,W,1.22,1.27,-.16,.03,c.bronze);M.box(0,W,2.78,2.88,D,0,P('Concrete034',2));M.box(0,W,-.12,0,D,-.14,P('Concrete034',2));for(const x of[5.38])M.box(x,x+.05,0,2.78,D,-.16,c.white);
  M.rod(.2,2.5,1.95,-.4,.014,c.steel);vent(M,5.1,2.45,D);return M},
 // flats: black bars, plants and units on the floor
 aptR(){seed(61);const M=new Module(3.0),w=P('Concrete048',2.4),D=-1.2,h=[];for(const x of[.3,5.7])h.push([x,x+2.5,.08,2.25,.1],[x+3.0,x+4.6,.95,2.25,.1]);M.wall(0,W,0,2.8,D,w,h);for(const x of[.3,5.7]){sash(M,x,x+2.5,.08,2.25,D-.04,c.black);sash(M,x+3.0,x+4.6,.95,2.25,D-.04,c.black)}
  M.box(0,W,-.13,.08,D,0,P('Concrete034',2,{color:[.95,.95,.95]}));M.box(0,W,1.1,1.15,-.07,-.02,c.black);for(let i=0;i<90;i++)M.box(i*.12-.008,i*.12+.008,.08,1.1,-.055,-.035,c.black);ac(M,3.35,.08,D+.38);ac(M,8.8,.08,D+.38);M.box(5.38,5.43,.08,2.8,D,-.1,c.white);pipe(M,5.55,D+.08);return M},
 // big metal panels with shadow joints, one high slot of windows
 panel(){seed(67);const M=new Module(3.8),p=mat({color:[.66,.66,.66],rough:.42,tint:true});M.quad(0,W,0,3.8,-.05,c.dark);four(x=>{for(const [a,b]of[[0,1.9],[1.9,3.8]])M.box(x+.012,x+BAY-.012,a+.012,b-.012,-.045,0,p)});return M},
 // upright perforated ribs in front of light
 perf(){seed(71);const M=new Module(3.8),p=mat({color:[.6,.58,.53],rough:.4,tint:true});for(let i=0;i<4;i++)pane(M,i*BAY,(i+1)*BAY,.3,3.6,-.6,'warm');M.box(0,W,-.2,.3,-.62,-.3,c.grey);for(let i=0;i<54;i++){const z=-.16+.16*Math.sin(i/54*Math.PI*4);M.box(i*.2+.02,i*.2+.1,0,3.8,z-.16,Math.min(0,z),p)}M.box(0,W,1.88,1.94,-.36,-.3,c.steel);return M},
 // wooden louvres before the windows
 louver(){seed(73);const M=new Module(3.6),w=mat({photo:'WoodSiding007',size:2.4,sat:1.1,color:[1.25,1.1,.95]});for(let i=0;i<4;i++)fixed(M,i*BAY,(i+1)*BAY,.35,3.3,-.42,c.black,{});M.box(0,W,-.3,.35,-.5,-.3,P('Concrete034',2,{color:[.55,.55,.55]}));for(let i=0;i<18;i++)if(i<6||i>9)M.box(0,W,i*.2+.03,i*.2+.13,-.17,0,w);for(let i=0;i<5;i++)M.box(i*BAY-.03,i*BAY+.03,0,3.6,-.25,-.12,c.black);return M},
 // pale stone, tall pairs of windows
 stone(){seed(79);const M=new Module(3.9),w=P('Tiles141',2.7,{color:[1.05,1.02,.97]}),h=[];four(x=>h.push([x+.35,x+1.2,.35,3.25,.3],[x+1.5,x+2.35,.35,3.25,.3]));M.wall(0,W,0,3.9,0,w,h);for(const [a,b,y,t]of h)fixed(M,a,b,y,t,-.22,c.bronze,{ys:[2.6]});M.box(0,W,3.55,3.72,0,.09,P('Tiles141',2.7));M.box(0,W,0,.1,0,.06,P('Tiles141',2.7));return M},
 // entertainment: coloured panels, poster frames, light boxes
 show(){seed(83);const M=new Module(3.6),p=mat({color:[.7,.7,.7],rough:.4,tint:true});for(const [a,b]of[[0,.9],[2.88,3.6]])M.quad(0,W,a,b,-.06,c.dark);four((x,i)=>{M.box(x+.02,x+BAY-.02,.02,.82,-.05,0,p);M.box(x+.02,x+BAY-.02,2.95,3.58,-.05,0,p);if(i%2)fixed(M,x+.1,x+2.6,.9,2.88,-.03,c.black,{xs:[x+1.35]});else{M.box(x+.1,x+2.6,.9,2.88,-.05,.0,c.black);const k=mat({own:true,emit:1,map:poster(i)});M.quad(x+.18,x+2.52,.98,2.8,.004,k)}});return M},
 // old mortar, small barred windows, units on brackets, pipes
 old(){seed(89);const M=new Module(3.2),w=P('Plaster007',2.7,{color:[.95,.93,.88]}),h=[[.55,1.75,1.05,2.15,.1],[3.3,4.9,.95,2.25,.1],[6.1,7.0,1.3,2.1,.1],[8.4,10.0,.95,2.25,.1]];M.wall(0,W,0,3.2,0,w,h);h.forEach(([a,b,y,t],i)=>{sash(M,a,b,y,t,-.05,i%2?c.bronze:c.alu,{n:i===2?1:2,kind:i===2?'roll':undefined});M.box(a-.04,b+.04,y-.05,y,-.05,.05,c.alu);if(i%2===0){for(let k=0;k<=Math.round((b-a)/.13);k++)M.box(a+k*.13-.007,a+k*.13+.007,y-.02,t+.02,.09,.104,c.steel);for(const q of[y,t])M.box(a-.03,b+.03,q-.012,q+.012,.0,.11,c.steel)}});
  ac(M,5.05,.55,.2,{w:.78});M.box(5.05,5.1,.45,.6,0,.18,c.grey);M.box(5.76,5.81,.45,.6,0,.18,c.grey);pipe(M,2.6,.07,.055);pipe(M,2.8,.06,.03,c.pvcg);pipe(M,7.6,.05,.022,c.steel);pipe(M,10.4,.07,.055);vent(M,7.3,2.4,0);M.box(5.35,5.42,1.15,3.2,.0,.06,c.cream);M.front=.21;return M},
 // house boards, windows with shutter boxes
 siding(){seed(97);const M=new Module(2.9),w=P('WoodSiding009',1.6,{color:[1.08,1.08,1.06],sat:.45}),h=[[.7,2.5,.95,2.1,.1],[4.4,5.1,1.2,2.0,.1],[6.3,8.1,.95,2.1,.1],[9.5,10.1,1.2,2.0,.1]];M.wall(0,W,0,2.9,0,w,h);for(const [a,b,y,t]of h)sash(M,a,b,y,t,-.05,c.alu,{n:b-a>1?2:1});for(const a of[2.55,8.15])M.box(a,a+.62,.9,2.15,0,.11,c.cream);pipe(M,5.75,.06,.035,c.pvc);vent(M,4.0,2.3,0);vent(M,9.1,2.3,0);M.box(0,W,2.82,2.9,0,.03,c.white);return M},
 // plain side wall: panels with joints, streaks, a vent
 blank(){seed(101);const M=new Module(3.3),w=P('Concrete034',3.6,{color:[.93,.93,.92]});for(let i=0;i<18;i++)M.box(i*.6+.006,i*.6+.594,0,3.3,-.05,0,w);M.quad(0,W,0,3.3,-.02,c.grey);M.box(0,W,-.008,.008,-.05,.001,c.grey);vent(M,3.45,2.4,0,.07);vent(M,8.85,2.4,0,.07);return M},
 // the back of a block: ducts, stacked units, pipes, frosted windows
 back(){seed(103);const M=new Module(3.3),w=P('Plaster004',2.7,{color:[.92,.92,.9]}),h=[[.4,1.15,1.35,2.15,.09],[4.6,5.35,1.35,2.15,.09],[8.6,9.35,1.35,2.15,.09]];M.wall(0,W,0,3.3,0,w,h);for(const [a,b,y,t]of h)sash(M,a,b,y,t,-.045,c.alu,{n:1,kind:'roll'});
  ac(M,1.55,.35,.22,{w:.85,h:.6});ac(M,1.55,1.15,.22,{w:.85,h:.6});for(const x of[1.6,2.3])M.box(x,x+.04,.3,2.0,0,.2,c.steel);ac(M,6.05,.35,.22,{w:.85,h:1.2});M.box(3.2,3.75,0,3.3,0,.2,c.zinc);for(const y of[.8,2.4])M.box(3.17,3.78,y,y+.05,0,.22,c.steel);pipe(M,4.15,.08,.06,c.pvcg);pipe(M,4.32,.06,.035,c.pvc);pipe(M,7.5,.08,.06);pipe(M,7.7,.05,.02,c.steel);pipe(M,7.78,.05,.02,c.steel);pipe(M,10.1,.07,.05,c.pvcg);M.box(7.95,8.25,1.0,1.5,0,.16,c.cream);M.box(8.08,8.12,1.5,3.3,.02,.05,c.steel);vent(M,5.7,2.6,0,.12);M.front=.24;return M},
 // red brick, white windows, stone lintels
 brick(){seed(107);const M=new Module(3.5),w=P('Bricks101',1.6),h=[];four(x=>h.push([x+.65,x+2.05,.8,2.65,.2]));M.wall(0,W,0,3.5,0,w,h);four(x=>{fixed(M,x+.65,x+2.05,.8,2.65,-.12,c.white,{xs:[x+1.35],ys:[2.0],t:.06});M.box(x+.55,x+2.15,2.65,2.87,0,.05,P('Concrete046',2.4));M.box(x+.58,x+2.12,.7,.8,-.1,.09,P('Concrete046',2.4))});M.box(0,W,3.28,3.42,0,.06,P('Concrete046',2.4));return M},
 // the seventies: cream mortar, windows with round corners in deep frames
 retro(){seed(109);const M=new Module(3.2),w=P('Plaster001',2.7,{color:[1.02,.98,.9]}),m=mat({color:[.3,.13,.05],rough:.5});M.quad(0,W,0,3.2,0,w);four((x,i)=>{const sh=new T.Shape(),X=x+.45,Y=.75,A=1.8,H=1.75,r=.42;const path=(q,e)=>{q.moveTo(X-e+r,Y-e);q.lineTo(X+A+e-r,Y-e);q.quadraticCurveTo(X+A+e,Y-e,X+A+e,Y-e+r);q.lineTo(X+A+e,Y+H+e-r);q.quadraticCurveTo(X+A+e,Y+H+e,X+A+e-r,Y+H+e);q.lineTo(X-e+r,Y+H+e);q.quadraticCurveTo(X-e,Y+H+e,X-e,Y+H+e-r);q.lineTo(X-e,Y-e+r);q.quadraticCurveTo(X-e,Y-e,X-e+r,Y-e);return q};path(sh,.13);const hole=new T.Path();path(hole,0);sh.holes.push(hole);M.add(new T.ExtrudeGeometry(sh,{depth:.2,bevelEnabled:false,curveSegments:8}),i%2?m:c.white,0,0,0);
   const g=new T.Shape();path(g,0);M.add(new T.ShapeGeometry(g,8),back(i%2?'room':['lace','beige'][i>>1]),0,0,.02);M.add(new T.ShapeGeometry(g,8),i%2?c.open:c.shut,0,0,.05);M.box(X+A*.62,X+A*.62+.04,Y,Y+H,.04,.08,c.alu)});M.box(0,W,0,.2,0,.06,m);M.front=.2;return M},
 // corrugated steel: cheap back streets
 tin(){seed(113);const M=new Module(3.0),w=P('CorrugatedSteel005',2.7,{color:[1.1,1.1,1.1],bump:1.2}),h=[[1.0,2.4,1.0,2.0,.08],[6.8,8.2,1.0,2.0,.08]];M.wall(0,W,0,3.0,0,w,h);for(const [a,b,y,t]of h)sash(M,a,b,y,t,-.03,c.alu);M.box(0,W,-.03,.03,0,.02,c.grey);pipe(M,4.6,.07,.045,c.pvcg);vent(M,5.6,2.3,0);return M},
}
function poster(i){return draw(512,400,(g,w,h)=>{const k=[['#ff2e63','#2b0a3d'],['#00c2ff','#04122e'],['#ffb400','#5a0f00']][i%3];const d=g.createLinearGradient(0,0,w,h);d.addColorStop(0,k[0]);d.addColorStop(1,k[1]);g.fillStyle=d;g.fillRect(0,0,w,h);for(let q=0;q<26;q++){g.fillStyle=`rgba(255,255,255,${.05+rnd()*.25})`;const r=10+rnd()*70;g.beginPath();g.arc(rnd()*w,rnd()*h,r,0,7);g.fill()}g.fillStyle='rgba(255,255,255,.92)';g.fillRect(w*.08,h*.7,w*.5,h*.06);g.fillRect(w*.08,h*.8,w*.34,h*.04)})}

const DIRT={"tile2":0.45,"tileB":0.4,"tileN":0.4,"tileD":0.35,"conc":0.75,"concR":0.7,"spandrel":0.3,"grid":0.4,"fins":0.15,"curtA":0.12,"curtB":0.08,"aptG":0.4,"aptT":0.45,"aptR":0.55,"panel":0.3,"perf":0.15,"louver":0.3,"stone":0.35,"show":0.25,"old":1,"siding":0.6,"blank":0.85,"back":1,"brick":0.5,"retro":0.55,"tin":0.9}
for(const k in upper){const f=upper[k];upper[k]=()=>{const M=f();M.grime??=DIRT[k]??.4;return M}}
