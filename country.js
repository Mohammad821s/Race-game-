// What grows and stands along every track but Dusk Marina. Each land has a recipe; the same hand plants them all:
// the verge, a row beside the road, groups behind it, woods with clearings, and a far line of trees.
import * as T from 'three'
import {seed} from './art.js'
import {wrap,at,nearest,length,step} from './circuit.js'
import {seaside,bend,overlap,corners} from './planting.js'

// Height and half width of each model in metres.
export const SIZE={blue_spruce:[8.54,1.8],buckeye:[3.54,2.3],cactus:[1.52,.9],cactus_big:[2.02,1.1],canary:[2.24,1.6],carob:[3.5,2.1],chestnut:[6.67,3.2],chestnut_b:[6.75,3.2],date_fruit:[13.73,3.5],date_lean:[13.08,3.9],date_tall:[18.03,3.7],fan_low:[1,.7],fan_palm:[14.94,2.8],fan_palm_b:[8.1,2.6],fern:[.36,.4],flame:[3.95,3.7],flame_green:[5.99,6.2],fringe_green:[1.73,1.4],gazania:[.44,1.1],grass:[.32,.8],hibiscus:[2.89,2],ixora:[1.38,.9],jacaranda:[19.92,11],lemon:[2.9,1.9],lombardy:[13.72,1],lombardy_gold:[3.84,.5],lupine:[1.1,.6],meadow:[.51,1.6],oak:[14.62,4.8],oak_big:[12.07,3.4],oak_orange:[3.79,1.8],oak_red:[4.35,1.6],oak_rust:[9.14,3],olive:[12.25,5.8],orange:[3.15,2],poplar_b:[19.03,3],poplar_gold:[19.21,3.1],sakura:[2.04,1.2],sakura_round:[.41,.2],sakura_weep:[5.26,3.1],sorrel:[.2,.6],spruce_a:[9.6,2.2],spruce_b:[10.1,2.3],spruce_c:[14.39,2.7],spruce_old:[6.23,1.7],tamarisk:[3.7,2.4],tamarisk_b:[3.53,2.5],willow:[1.76,1.2],yucca:[1.4,.5]}

// Lists are [model, lowest, highest, weight, tint]: heights in metres, weight 1 if left out.
// row: beside the road. group: 25 to 45 m away. wood: 45 to 95 m. far: the line of trees beyond. open: how much stays clear.
const straw=[1.5,1.12,.62],rust=[1.75,.8,.38]
const LANDS={
 desert:{ground:'desert',style:{lawn:[1.02,.93,.84],mown:0,dry:.25},open:.62,farOpen:.93,oases:6,
  low:[['grass',.35,.7,3,straw],['meadow',.4,.9,3,[1.5,1.15,.7]],['yucca',.8,1.5,1]],lowShare:.34,
  bush:[['cactus',1,1.9],['cactus_big',1.5,2.8],['yucca',1,2],['fan_low',.8,1.5,.5]],
  row:[],group:[['tamarisk',3.5,5.5],['tamarisk_b',3,5]],wood:[['tamarisk',3.5,6],['cactus_big',2,3.2],['date_lean',8,11,.4]],far:[['tamarisk',4,6],['date_tall',11,15,.5]],
  oasis:[['date_tall',10,16,3],['date_fruit',8,12,2],['date_lean',9,12,2],['fan_palm',10,14],['fan_palm_b',6,9],['tamarisk',4,6]],
  houses:[['desert_inn',1.15,1.35],['desert_yard',1,1.2],['desert_dome',1,1.3],['desert_a',1.1,1.3],['desert_b',1.1,1.35],['desert_c',1.1,1.3]],villages:7,size:7,single:260},
 spring:{ground:'spring',style:{lawn:[1,1,.95],mown:.35,dry:.12},open:.34,farOpen:.36,
  low:[['grass',.3,.5,4],['lupine',.8,1.2,1.6],['meadow',.45,.8,2],['fern',.5,.8],['gazania',.3,.45,1.2,[1.1,.7,1.15]]],lowShare:.62,
  bush:[['ixora',.9,1.4,2.4,[1.1,.85,1.15]],['hibiscus',1.6,2.4],['fringe_green',1.2,2]],
  row:[['sakura',7.5,10,2,[1.12,.98,1.06]],['sakura_round',7,10,2,[1.05,.95,1.02]],['sakura_weep',6,8.5,1,[1.12,.98,1.06]]],rowEvery:[8.5,15],rowShare:.8,
  group:[['sakura',7,11,2,[1.12,.98,1.06]],['sakura_round',8,11,2],['oak_big',10,14,1,[1.12,1.14,.8]],['spruce_c',13,18,.5]],wood:[['sakura_round',8,12,2],['sakura',8,12,2,[1.1,.98,1.05]],['oak_big',11,16,2,[1.1,1.12,.8]],['spruce_c',14,20,2]],far:[['spruce_c',14,22,3],['oak_big',12,17,2],['sakura_round',9,13,2]],
  houses:[['jp_house',1.1,1.35],['jp_farm',1.05,1.3]],villages:5,size:5,single:150},
 summer:{ground:'city',style:{lawn:[1.45,1.02,.68],mown:0,dry:.8},coast:true,open:.24,farOpen:.3,
  low:[['grass',.3,.55,3],['gazania',.35,.5,2],['sorrel',.25,.4],['meadow',.4,.8,2,[1.25,1.1,.75]]],lowShare:.5,
  bush:[['hibiscus',1.5,2.6],['ixora',1,1.6,1.5],['fan_low',1,1.8],['yucca',1,1.9,.6]],
  row:[['date_tall',9,13,2],['lombardy',8,12,1.3,[.82,.88,.8]],['date_fruit',8,11,1.2]],rowEvery:[24,24],rowShare:.7,rowAt:17.2,
  group:[['canary',3,4.4,.8],['lemon',3.5,5,1.6],['orange',3.5,5,1.6],['olive',6,9,1.5],['lombardy',10,15,1.5,[.82,.88,.8]],['flame',6,9,.8],['jacaranda',9,13,.6]],wood:[['olive',6,10,2],['lombardy',11,17,2,[.82,.88,.8]],['lemon',4,5.5],['carob',6,9]],far:[['olive',7,11,2],['lombardy',12,18,2,[.8,.86,.8]],['flame_green',9,13,1]],
  houses:[['villa_a',1.1,1.3],['villa_b',1,1.2],['villa_c',1.1,1.3],['medhome',.95,1.1],['villa_it',.95,1.1]],villages:7,size:6,single:80,
  towers:[['waves',.8,1],['hilton',.8,1],['resid_a',.9,1.2],['resid_b',.9,1.1],['glass_a',.9,1.1],['vertascan',.6,.75],['isosceles',.6,.8]]},
 autumn:{ground:'autumn',style:{lawn:[1.3,.98,.6],mown:0,dry:.9},open:.3,farOpen:.3,
  low:[['grass',.3,.6,4,[1.3,1.05,.62]],['meadow',.45,.95,3,[1.45,1.05,.6]],['fern',.5,.9,2,[1.9,1,.45]]],lowShare:.6,
  bush:[['fringe_green',1.1,1.9,2,rust],['buckeye',1.8,2.8,1,[1.8,1.05,.4]],['willow',1.6,2.6,1,[1.6,1.1,.42]]],
  row:[['oak_red',7,10,2],['oak_orange',6.5,9.5,2],['oak_rust',8.5,11.5,1.5],['lombardy_gold',9,12.5,.8],['poplar_gold',11,14,.6]],rowEvery:[8.5,16],rowShare:.8,
  group:[['oak_red',7,11,2],['oak_orange',7,10,2],['oak_rust',9,13,2],['poplar_gold',12,17,1.2],['spruce_old',8,13,.7]],wood:[['oak_rust',9,14,3],['oak_red',8,12,2],['poplar_gold',13,18,1.5],['spruce_old',10,16,1.6]],far:[['oak_rust',10,15,3],['spruce_old',11,18,2],['poplar_gold',14,19,1.4],['oak_orange',9,12,1.6]],
  houses:[['log_home',1.15,1.35],['log_hut',1.1,1.3],['usahouse',1,1.15],['farmhouse',1,1.15],['victorian',1,1.1]],villages:5,size:6,single:130},
 winter:{ground:'winter',snow:true,style:{lawn:[.88,.91,.96],mown:0,dry:0},open:.38,farOpen:.34,
  low:[['meadow',.4,.8,1,[1.35,1.2,1]],['grass',.25,.4,1,[1.4,1.25,1]]],lowShare:.2,
  bush:[['spruce_old',1.2,2.6,2],['willow',1.4,2.2,.8,[1.1,.95,.85]]],
  row:[['spruce_a',8,12],['spruce_b',9,13],['blue_spruce',7,11,.7],['spruce_old',6,9]],rowEvery:[10,19],rowShare:.66,
  group:[['spruce_a',8,14],['spruce_b',9,15],['blue_spruce',7,12,.6],['spruce_c',13,19],['spruce_old',4,9]],wood:[['spruce_a',10,16],['spruce_c',14,22,2],['spruce_b',10,16]],far:[['spruce_c',15,24,3],['spruce_b',12,18,2],['spruce_a',11,17,2]],
  houses:[['chalet',1.1,1.3],['snow_cabin',1.1,1.3],['snow_hut',1.1,1.3],['log_home',1.1,1.25],['log_hut',1.1,1.3]],villages:5,size:6,single:130},
 italy:{ground:'park',formula:true,style:{lawn:[1.05,1,.82],mown:1,dry:.3},open:.3,farOpen:.28,
  low:[['grass',.3,.5,4],['meadow',.45,.9,2],['gazania',.35,.45,.6]],lowShare:.4,
  bush:[['fringe_green',1.2,2],['hibiscus',1.5,2.3,.5]],
  row:[['lombardy',12,17]],rowEvery:[9,9],rowShare:.3,rowAt:27,
  group:[['oak_big',11,16,2],['oak',12,17],['chestnut_b',9,13],['lombardy',13,18]],wood:[['oak_big',12,17,2],['oak',13,18,2],['chestnut',9,14,1.5],['poplar_b',15,21]],far:[['oak_big',13,18,3],['poplar_b',16,22,2],['lombardy',14,20,1.5],['chestnut_b',10,15]],
  houses:[['villa_it',1,1.2],['medhome',.9,1.1],['kruglov',.95,1.1],['villa_a',1,1.2]],villages:5,size:5,single:230},
 uk:{ground:'park',formula:true,style:{lawn:[.88,1.02,.85],mown:.8,dry:.12},open:.4,farOpen:.42,hedges:true,
  low:[['grass',.3,.5,4],['meadow',.45,.9,2],['fern',.5,.8],['lupine',.7,1.1,.6]],lowShare:.42,
  bush:[['fringe_green',1.2,2,2],['willow',1.6,2.6],['buckeye',1.8,2.8,.7]],
  row:[],group:[['oak_big',11,15,2],['oak',12,16],['chestnut',9,12],['willow',3.5,5]],wood:[['oak_big',12,16,2],['chestnut_b',9,13],['chestnut',9,13],['poplar_b',14,19,.7]],far:[['oak_big',12,17,3],['oak',12,17,2],['chestnut_b',10,14,2],['poplar_b',15,20]],
  houses:[['tudor',1.1,1.25],['tudor_a',1.1,1.3],['tudor_b',1.1,1.3],['old_house',1.1,1.25],['old_tower',1.1,1.25],['cottage',1.1,1.3],['kruglov',.8,.95]],villages:7,size:7,single:170}
}
export const land=theme=>LANDS[theme]
const GROUND=/^(grass|gaza|sorrel|meadow|fern|lupine)/,BUSH=/^(ixora|hibiscus|fan_low|yucca|fringe|cactus|buckeye|willow)/
export const kind=n=>GROUND.test(n)?'ground':BUSH.test(n)?'bush':'tree'

// Where the desert has water. Known before the mountains are placed, so they leave room.
export function springs(){
 const out=[];for(let i=0;i<7;i++)for(let t=0;t<12;t++){
  const d=(i+.5)/7*length+t*23,side=(i+t)%2?1:-1,c=at(d,side*66);if(nearest(c.x,c.z).dist<58||out.some(o=>Math.hypot(o.x-c.x,o.z-c.z)<170))continue
  out.push({x:c.x,z:c.z,d:d%length,side});break}
 return out
}
// taken: circles {x,z,r} already in use, such as mountains, grandstands and temples. book: city/houses.json.
export function countryPlan(theme,taken,book){
 const L=LANDS[theme],rand=seed(9127),between=(a,b)=>a+rand()*(b-a),plants={},houses=[],rects=[],beds=[],lanes=[]
 const choose=list=>{let s=0;for(const q of list)s+=q[3]??1;s*=rand();for(const q of list)if((s-=q[3]??1)<=0)return q;return list[0]}
 const noise=(d,s)=>.5+.3*Math.sin(d*.0173+s*2.1+1.3*Math.sin(d*.0063+s))+.2*Math.sin(d*.061+s*5.)
 const patch=(x,z)=>.5+.3*Math.sin(x*.021+1.3*Math.sin(z*.013))*Math.cos(z*.017)+.2*Math.sin(x*.05+z*.043)
 // A grid over everything that takes room, so a question costs a few comparisons.
 const cells=new Map(),CELL=60,key=(x,z)=>Math.floor(x/CELL)+','+Math.floor(z/CELL)
 const hold=(q,r)=>{for(let x=Math.floor((q.x-r)/CELL);x<=Math.floor((q.x+r)/CELL);x++)for(let z=Math.floor((q.z-r)/CELL);z<=Math.floor((q.z+r)/CELL);z++){const k=x+','+z;if(!cells.has(k))cells.set(k,[]);cells.get(k).push(q)}}
 for(const t of taken)hold(t,t.r+8)
 const busy=(x,z,r)=>(cells.get(key(x,z))||[]).some(q=>{
  if(q.r)return (q.x-x)**2+(q.z-z)**2<(q.r+r)**2
  const u=x-q.x,v=z-q.z,c=Math.cos(q.a),s=Math.sin(q.a);return Math.abs(u*c-v*s)<q.w+r&&Math.abs(u*s+v*c)<q.d+r})
 const sea=(d,side)=>L.coast&&seaside(d,side),dry=x=>!L.coast||x>-14
 const pits=d=>L.formula&&(d<320||d>length-130)
 function grow(q,x,z,y=0,more={}){
  const [name,lo,hi,,tint]=q,[tall]=SIZE[name],b=between(.84,1.1),t=tint||[1,1,1];
  (plants[name]||=[]).push({x,z,y,k:between(lo,hi)/tall,a:rand()*6.28,tint:[b*between(.95,1.07)*t[0],b*t[1],b*between(.88,1)*t[2]],tall:between(.92,1.1),r:rand(),...more})
 }
 // Sinks a little into the land, which lies 18 cm under the road.
 function put(q,x,z,clear,room,bed=0){
  if(!dry(x)||nearest(x,z).dist<clear||busy(x,z,room))return false
  grow(q,x,z,-.18);if(bed)beds.push([x,z,bed]);return true
 }
 function house(q,x,z,a,road,gap=5){
  const [name,lo,hi]=q,k=between(lo,hi),[w,d]=book[name].half,r={x,z,a,w:w*k,d:d*k}
  if(!dry(x-Math.max(w,d)*k-6)||rects.some(o=>(o.x-x)**2+(o.z-z)**2<8100&&overlap(r,o,gap)))return false
  for(const [u,v] of [[x,z],...corners(r)])if(nearest(u,v).dist<road||(cells.get(key(u,v))||[]).some(o=>o.r&&(o.x-u)**2+(o.z-v)**2<(o.r+3)**2))return false
  rects.push(r);hold(r,Math.hypot(r.w,r.d)+8);houses.push({name,x,z,a,k,y:-.2,tone:between(.88,1.05),warm:between(.95,1.01)});return true
 }
 // The front looks at the road.
 const facing=(p,side)=>Math.atan2(-side*Math.cos(p.a),-side*Math.sin(p.a))
 // Villages: a lane off the road and houses along it.
 const oases=[],spots=L.oasis?springs():null
 for(let i=0,tries=0;i<L.villages&&tries<70;tries++){
  const s=spots?.[tries];if(spots&&!s)break
  const d=s?.d??((i+.5)/L.villages*length+tries*31)%length,side=s?.side??(rand()<.5?-1:1),out=s?66:between(64,88),c=at(d,side*out)
  if(!s&&(pits(d)||sea(d,side)||!dry(c.x-40)||nearest(c.x,c.z).dist<out-12||busy(c.x,c.z,24)||oases.some(o=>Math.hypot(o.x-c.x,o.z-c.z)<220)))continue
  let n=0,last=-1
  for(let t=0;t<L.size*5&&n<L.size;t++){
   const k=t%L.houses.length===last?(t+1)%L.houses.length:t%L.houses.length,row=t%3,p=at(d+(t%7-3)*between(15,20),side*(out+[-26,-2,24][row]+between(-5,5)))
   if(house(L.houses[k],p.x,p.z,facing(p,side)+(row===1?Math.PI*(rand()<.5?.5:-.5):0)+between(-.25,.25),L.formula?44:31))n++,last=k
  }
  if(n<2&&!s)continue
  oases.push({x:c.x,z:c.z,d,side,r:46});lanes.push([at(d,side*13),at(d,side*(out+34))],[at(d-58,side*(out-13)),at(d+58,side*(out-13))]);i++
 }
 for(let d=L.single*.6,side=1;d<length;d+=L.single*between(.35,.65)){
  side=-side;if(pits(d)||sea(d,side))continue
  const q=choose(L.houses),p=at(d,side*(between(L.formula?56:37,L.formula?80:60)+book[q[0]].half[1]));if(house(q,p.x,p.z,facing(p,side)+between(-.2,.2),L.formula?46:31,12))lanes.push([at(d,side*13),p])
 }
 if(L.towers)for(let d=120,i=0;d<length;d+=between(70,120)){
  const side=rand()<.6?1:-1;if(sea(d,side))continue
  const q=L.towers[i++%L.towers.length],p=at(d,side*between(150,260));if(p.x>80&&!taken.some(o=>Math.hypot(o.x-p.x,o.z-p.z)<o.r+45))house(q,p.x,p.z,facing(p,side),110,14)
 }
 // The verge: low plants in stretches with bare ground between them.
 for(const side of [-1,1]){
  for(let d=2;d<length-2;d+=between(.9,1.7)){
   const n=noise(d*2.1,side*1.3);if(n<1-L.lowShare)continue
   const water=sea(d,side),l=L.formula?between(17.5,25):14.7+rand()**1.4*8.6,p=at(d,side*l);if(nearest(p.x,p.z).dist<(L.formula?17:14.5)||(L.coast?l<19.8:L.formula&&bend(d)*side<-.26))continue
   const q=choose(L.low);grow(q,p.x,p.z,l>23.4||L.formula?-.16:-.01);if(water&&l>18&&rand()<.2)continue
  }
  // Beside the road: a row with gaps. On the inside of a bend it stands back, so the corner stays in view.
  if(L.row.length)for(let d=between(4,12);d<length-8;d+=between(...L.rowEvery)){
   const water=sea(d,side),inner=bend(d)*side>.16,n=noise(d+90,side*2.3)
   if(pits(d)||n<1-L.rowShare||water&&rand()<.62)continue
   const l=inner?between(27,33):L.rowAt?L.rowAt+between(-.4,.4):between(19.6,23.5),q=water?['date_lean',8,10]:L.rowAt&&L.row.length>1?L.row[Math.floor(noise(d*.5,side)*L.row.length*.999)]:choose(L.row)
   const s=L.coast?Math.round(d/24)*24+12:d,p=at(s,side*l);put(q,p.x,p.z,inner?25:L.rowAt?L.rowAt-1.5:19,2.2,1.5)
  }
  // Bushes between the trees, kept low near the road.
  for(let d=between(3,9);d<length;d+=between(7,16)){
   if(noise(d+300,side)<L.open*.85||pits(d)||sea(d,side))continue
   const edge=L.formula?27:19.4,many=2+rand()*4|0,m=between(0,9)
   for(let i=0;i<many;i++){const p=at(d+between(-3.5,3.5),side*(edge+m+between(0,3.2)));put(choose(L.bush),p.x,p.z,edge-.6,1,between(.8,1.5))}
  }
  // Groups, then woods with clearings.
  for(let d=between(4,14);d<length;d+=between(9,19)){
   if(sea(d,side))continue
   const n=noise(d*1.3+700,side*3.1);if(n<L.open||pits(d)&&rand()<.8)continue
   for(let i=0;i<1+n*3;i++){const p=at(d+between(-8,8),side*between(L.formula?30:27,46)),q=choose(L.group),w=SIZE[q[0]][1]*q[2]/SIZE[q[0]][0];put(q,p.x,p.z,L.formula?29:25.5,w*.55,w*.5)}
  }
  for(let d=0;d<length;d+=between(7,13))for(const l of [56,72,89]){
   const p=at(d+between(-5,5),side*(l+between(-9,9)));if(patch(p.x,p.z)<L.open)continue
   const q=choose(L.wood),w=SIZE[q[0]][1]*q[2]/SIZE[q[0]][0];put(q,p.x,p.z,46,w*.6,w*.45)
  }
 }
 // Palms, water plants and grass where the desert has water.
 if(L.oasis)for(const o of oases){
  for(let i=0;i<110;i++){const a=rand()*6.28,r=rand()**.7*64;put(choose(L.oasis),o.x+Math.cos(a)*r,o.z+Math.sin(a)*r,25.5,1.6,2.6)}
  for(let i=0;i<130;i++){const a=rand()*6.28,r=Math.sqrt(rand())*60;put([['fan_low',1,1.8],['yucca',1,1.7],['meadow',.6,1.1]][i%3],o.x+Math.cos(a)*r,o.z+Math.sin(a)*r,21,.8,1.8)}
 }
 // Hedges between the fields.
 if(L.hedges)for(let i=0;i<26;i++){
  const d=i/26*length,side=i%2?1:-1,p=at(d,side*70),a=p.a+(i%3?Math.PI/2:0)+.2
  for(let s=-70;s<70;s+=1.9){if(Math.abs(s%47)<5)continue;put(['fringe_green',1.5,2.1],p.x+Math.sin(a)*s+between(-.3,.3),p.z-Math.cos(a)*s,40,.8,1)}
 }
 // Beyond: the far line of trees, out to where haze takes over.
 let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;for(let d=0;d<length;d+=20){const p=at(d);x0=Math.min(x0,p.x);x1=Math.max(x1,p.x);z0=Math.min(z0,p.z);z1=Math.max(z1,p.z)}
 const every=11.5
 for(let x=(L.coast?0:x0-230);x<x1+230;x+=every)for(let z=z0-230;z<z1+230;z+=every){
  const u=x+between(-5,5),v=z+between(-5,5);if(patch(u*.8+40,v*.8)<L.farOpen||busy(u,v,1.5))continue
  const n=nearest(u,v).dist;if(n<96||n>260||rand()<(n-96)/420)continue
  grow(choose(L.far),u,v,-.2)
 }
 return {houses,plants,beds,rects,lanes,oases,box:[x0-190,z0-190,x1-x0+380,z1-z0+380],land:L}
}
// The map the ground is painted from, 1.5 m to a pixel: red the land itself, green soil and leaves, blue paving or
// gravel, red with blue worn earth or sand, black tarmac.
export function countryMap(plan){
 const [x,z,w,h]=plan.box,M=1.5,canvas=document.createElement('canvas');canvas.width=Math.ceil(w/M);canvas.height=Math.ceil(h/M)
 const g=canvas.getContext('2d'),L=plan.land,RED='#f00',GREEN='#0f0',BLUE='#00f',BARE='#f0f',rand=seed(77)
 g.setTransform(1/M,0,0,1/M,-x/M,-z/M);g.lineJoin=g.lineCap='round'
 const path=l=>{g.beginPath();for(let d=0;d<=length;d+=step){const p=at(d,l);d?g.lineTo(p.x,p.z):g.moveTo(p.x,p.z)}g.closePath()}
 const blob=(u,v,r)=>{g.beginPath();g.arc(u,v,r,0,7);g.fill()}
 g.fillStyle=RED;g.fillRect(x,z,w,h)
 // Worn patches in the open.
 g.fillStyle=L.snow?BLUE:BARE;for(let i=0;i<w*h/5200;i++){const u=x+rand()*w,v=z+rand()*h,r=2+rand()*6;for(let k=0;k<3;k++)blob(u+rand()*r*2,v+rand()*r*2,r*(.5+rand()*.5))}
 g.fillStyle=GREEN;for(const [u,v,r] of plan.beds)if(!L.snow||rand()<.35)blob(u,v,L.snow?r*.45:r+.4)
 for(const o of plan.oases)if(L.oasis)for(let i=0;i<26;i++){const a=rand()*6.28,r=rand()*56;blob(o.x+Math.cos(a)*r,o.z+Math.sin(a)*r,3+rand()*6)}
 g.strokeStyle=L.snow?BARE:BLUE;g.lineWidth=4.6;for(const [a,b] of plan.lanes){g.beginPath();g.moveTo(a.x,a.z);g.quadraticCurveTo((a.x+b.x)/2+4,(a.z+b.z)/2-4,b.x,b.z);g.stroke()}
 for(const q of plan.rects){g.save();g.translate(q.x,q.z);g.rotate(-q.a);g.fillStyle=BLUE;g.fillRect(-q.w-1.6,-q.d-1.6,q.w*2+3.2,q.d*2+6);g.restore()}
 // Formula tracks: gravel on the outside of fast bends.
 if(L.formula)for(const side of [-1,1]){g.fillStyle=BLUE;for(let d=0;d<length;d+=step)if(bend(d)*side<-.3){g.beginPath();for(const [u,v] of [[d-.6,14],[d+step+.6,14],[d+step+.6,24.5],[d-.6,24.5]]){const p=at(u,side*v);g.lineTo(p.x,p.z)}g.fill()}}
 // The shore.
 if(L.coast){g.fillStyle=BARE;for(let d=0;d<length;d+=step)if(seaside(d,-1)){g.beginPath();for(const [u,v] of [[d-.5,-19.3],[d+step+.5,-19.3],[d+step+.5,-70],[d-.5,-70]]){const p=at(u,v);g.lineTo(Math.min(p.x,130),p.z)}g.fill()}
  path(0);g.strokeStyle=BLUE;g.lineWidth=38.6;g.stroke()}
 path(0);g.strokeStyle='#000';g.lineWidth=28.4;g.stroke()
 return {canvas,x,z,w,h}
}
