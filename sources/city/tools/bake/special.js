// Surfaces that are not a storey: plant screens, bridge piers, girders, parapets, flat roofs, tiled roofs.
import * as T from 'three'
import {W,Module,mat,place} from './kit.js'
import {c,pipe} from './upper.js'
let s0=31;const rnd=()=>(s0=(s0*16807)%2147483647)/2147483647
const P=(photo,size,o={})=>mat({photo,size,...o}),PT=(photo,size,o={})=>mat({photo,size,tint:true,...o})
export const special={
 // the louvred screen around machines on a roof
 mech(){const M=new Module(3.6),p=mat({color:[.5,.51,.52],rough:.45,tint:true});M.quad(0,W,0,3.6,-.3,c.dark);for(let i=0;i<24;i++){const e=M.box(0,W,i*.15+.02,i*.15+.045,-.14,0,p);e.rotation.x=.5}for(let i=0;i<=8;i++)M.box(i*1.35-.035,i*1.35+.035,0,3.6,-.2,.01,p);M.grime=.5;return M},
 // bare concrete of the bridges: shutter joints, tie holes, streaks
 pier(){const M=new Module(3.6),w=P('Concrete046',3.6,{sat:.45,color:[.86,.86,.88]});M.quad(0,W,0,3.6,0,w);for(let i=0;i<6;i++)M.box(i*1.8-.006,i*1.8+.006,0,3.6,-.02,.002,c.grey);for(const y of[0,1.8])M.box(0,W,y-.006,y+.006,-.02,.002,c.grey);for(let i=0;i<12;i++)for(const y of[.45,1.35,2.25,3.15])M.disc(.45+i*.9,y,0,.022,.006,c.dark);M.grime=1;return M},
 // the side of a steel bridge: web, stiffeners, flanges with bolts
 girder(){const M=new Module(2.4,true),p=PT('Plaster001',3.6,{color:[.5,.56,.56],bump:.12,rough:.7,sat:.6});M.quad(0,W,0,2.4,-.22,p);M.box(0,W,0,.07,-.25,.0,p);M.box(0,W,2.32,2.4,-.25,.03,p);for(let i=0;i<12;i++){const x=i*.9;M.box(x-.012,x+.012,.07,2.32,-.22,-.04,p)}for(const x of[2.7,8.1]){M.box(x-.32,x+.32,.12,2.27,-.22,-.19,p);for(let j=0;j<13;j++)for(const k of[-.26,-.16,.16,.26])M.disc(x+k,.22+j*.16,-.185,.022,.02,p)}M.box(0,W,1.62,1.66,-.22,-.12,p);pipe(M,.2,-.1,.05,c.pvcg);M.g.children.at(-1).visible=true;M.grime=.9;return M},
 // the parapet of the expressway: concrete below, a ribbed sound wall above
 barrier(){const M=new Module(2.4,true),w=P('Concrete034',2.4),p=mat({color:[.52,.56,.55],rough:.5,tint:true});M.box(0,W,0,1.0,-.3,0,w);for(let i=0;i<6;i++)M.box(i*1.8-.008,i*1.8+.008,0,1.0,-.05,.003,c.grey);M.quad(0,W,1.0,2.4,-.14,p);for(let i=0;i<27;i++)M.box(0,W,1.04+i*.05,1.065+i*.05,-.14,-.115,p);for(let i=0;i<=5;i++)M.box(i*2.16-.05,i*2.16+.05,1.0,2.4,-.2,-.02,c.zinc);M.box(0,W,2.34,2.4,-.2,-.03,c.zinc);M.box(0,W,.98,1.03,-.3,.03,w);M.grime=.95;return M},
 // a flat roof from above: concrete slabs, seams, a drain, stains
 roofslab(){const M=new Module(2.7),w=PT('Concrete046',2.7,{color:[.9,.9,.92],sat:.35}),q=PT('Concrete034',2.7,{color:[.84,.85,.86]});for(let i=0;i<12;i++)for(let j=0;j<3;j++){const k=rnd();M.box(i*.9+.006,i*.9+.894,j*.9+.006,j*.9+.894,-.04,-(k*.004),k<.3?q:w)}M.quad(0,W,0,2.7,-.02,c.dark);M.grime=.55;return M},
 // the grey tiles of an old roof, seen from above, rows running down
 kawara(){const M=new Module(2.7),p=mat({color:[.115,.12,.13],rough:.42,tint:true}),p2=mat({color:[.085,.088,.097],rough:.4,tint:true});M.quad(0,W,0,2.7,-.12,c.dark);for(let j=0;j<10;j++)for(let i=0;i<40;i++){const x=i*.27,y=j*.27,m=rnd()<.25?p2:p;const a=M.cyl(x+.19,y-.03,y+.27,-.03,.055,m,12);a.rotation.x=-.06;const b=M.box(x,x+.17,y-.03,y+.27,-.09,-.055,m);b.rotation.x=-.06;M.disc(x+.19,y-.02,-.02,.0,.0,m)}M.grime=.35;return M},
}
