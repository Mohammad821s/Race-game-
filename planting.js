// What grows and stands along the tracks, and where. This file: Dusk Marina, whose sea side stays low and open while
// height and density go inland, and the part that puts every track's plan in the scene. The other tracks: country.js.
import * as T from 'three'
import {GLTFLoader} from './GLTFLoader.js'
import {MeshoptDecoder} from './meshopt_decoder.module.js'
import {seed} from './art.js'
import {course} from './tour.js'
import {wrap,at,nearest,length,step,buildings} from './circuit.js'
import {field} from './flora.js'
import {city,houseBook} from './city.js'
import {countryPlan,countryMap,land,kind} from './country.js'
import {groundMaterial} from './ground.js'

// Half width along the front, half depth, in metres.
const HOUSES={millennium:[16,22],paramount:[28,23],isosceles:[9,17],vertascan:[27,13],waves:[30,32],resid_a:[11,24],tower_b:[28,18],resid_b:[18,36],west19:[22,10],hilton:[30,26],sayat:[37,38],glass_a:[15,18]}
const SUNK={tower_b:-1.3,resid_b:-1.3}
const PLANTER={from:15.5,to:18.2,top:.42,soil:.36}
// How much of each layer a quality tier shows: Performance, Balanced, High, Ultra.
const SHARE={tree:[.6,.85,1,1],bush:[.45,.7,1,1],ground:[.2,.5,1,1.3]}

// Is this side of the road, here, the sea side?
export const seaside=(d,side)=>{if(side>0)return false;const p=at(d,-20);return course.theme==='marina'?p.x<105&&p.z>-455&&p.z<405:p.x<22&&at(d,-60).x<-18}
export const bend=d=>wrap(at(d+30).a-at(d-30).a)
export function overlap(a,b,gap){
 const ax=[[Math.cos(a.a),-Math.sin(a.a)],[Math.sin(a.a),Math.cos(a.a)]],bx=[[Math.cos(b.a),-Math.sin(b.a)],[Math.sin(b.a),Math.cos(b.a)]]
 for(const [x,z] of [...ax,...bx]){
  const r=(q,e)=>q.w*Math.abs(e[0][0]*x+e[0][1]*z)+q.d*Math.abs(e[1][0]*x+e[1][1]*z)
  if(Math.abs((a.x-b.x)*x+(a.z-b.z)*z)>r(a,ax)+r(b,bx)+gap)return false
 }
 return true
}
export const corners=q=>{const c=Math.cos(q.a),s=Math.sin(q.a),o=[];for(const u of [-1,0,1])for(const v of [-1,0,1])if(u||v)o.push([q.x+c*u*q.w+s*v*q.d,q.z-s*u*q.w+c*v*q.d]);return o}
// The whole plan, without drawing anything: same places every race.
export function marinaPlan(){
 const rand=seed(4711),pick=a=>a[Math.floor(rand()*a.length)],between=(a,b)=>a+rand()*(b-a)
 const rects=buildings.map(b=>({x:b.x,z:b.z,a:-b.a,w:b.w,d:b.h,old:true})),houses=[],plants={},rocks=[]
 function house(name,x,z,a,k,road,tall=1){
  const [w,d]=HOUSES[name],q={x,z,a,w:w*k,d:d*k}
  if(rects.some(r=>overlap(q,r,9)))return false
  for(const [u,v] of corners(q))if(u<12||nearest(u,v).dist<road)return false
  rects.push(q);houses.push({name,x,z,a,k,tall,y:(SUNK[name]??0)*k-.15,tone:between(.86,1.06),warm:between(.94,1.01)});return true
 }
 // Streets of buildings around the circuit: low ones in front, towers behind.
 const low=['west19','glass_a','resid_b','tower_b','resid_a','hilton','waves'],high=['millennium','paramount','isosceles','vertascan','sayat','resid_a','hilton']
 let last=''
 const other=list=>{let n;do n=pick(list);while(n===last);return last=n}
 for(const [row,from,to,gap] of [[0,0,length,62],[1,20,length,80],[2,0,length,105]])for(let d=from;d<to;d+=gap*between(.75,1.25)){
  if(seaside(d,-1)||seaside(d+60,-1)&&row<1)continue
  const name=other(row?high:low),k=row===2?between(1.05,1.5):between(.88,1.12),deep=HOUSES[name][1]*k
  const l=[46,128,225][row]+deep+between(0,[10,24,60][row]),p=at(d,-l)
  // Fronts follow the road; every few buildings stand at an angle to it.
  house(name,p.x,p.z,-p.a+Math.PI/2+(rand()<.3?between(-.5,.5):0)+(rand()<.5?Math.PI:0),k,row?44:38,row?between(.85,1.25):1)
 }
 // The park inside the circuit: a few low buildings at its edge and one tight group of towers in the middle.
 for(const [name,x,z,a,k,tall] of [['paramount',255,-215,.3,1.15,1.2],['millennium',330,-262,-.5,1.1,1.1],['isosceles',318,-170,.9,1.15,1],['vertascan',205,-290,1.1,1,1],['sayat',395,-195,.2,.8,1],
  ['waves',240,205,.4,1,1],['hilton',330,255,-.6,.9,1],['resid_a',300,160,.9,1.1,1.1],['vertascan',390,180,-.3,1.05,1.1],['glass_a',205,120,.2,1,1]])house(name,x,z,a,k,60,tall)
 for(let d=60;d<length;d+=between(95,150)){const name=pick(['west19','glass_a','resid_b']),k=between(.8,1),p=at(d,50+HOUSES[name][1]*k+between(0,14));house(name,p.x,p.z,-p.a-Math.PI/2+between(-.25,.25),k,44)}
 // Plants.
 const blocked=(x,z,r)=>rects.some(q=>{const u=x-q.x,v=z-q.z,c=Math.cos(q.a),s=Math.sin(q.a);return Math.abs(u*c-v*s)<q.w+r&&Math.abs(u*s+v*c)<q.d+r})
 const tints=()=>{const b=between(.84,1.1);return [b*between(.95,1.08),b,b*between(.86,1)]}
 function grow(name,x,z,y,k,more={}){(plants[name]||=[]).push({x,z,y,k,a:rand()*6.28,tint:tints(),tall:between(.92,1.1),r:rand(),...more})}
 const beds=[]
 const land=-.18
 function inland(name,x,z,k,clear,room,bed=1.1){
  if(x<-14||nearest(x,z).dist<clear||blocked(x,z,room))return false
  grow(name,x,z,land,k);beds.push([x,z,bed]);return true
 }
 const noise=(d,s)=>.5+.5*Math.sin(d*.0171+s*2.1+1.3*Math.sin(d*.0063+s))
 const planters=[]
 for(const side of [-1,1]){
  // The raised bed beside the walk: stretches of one or two kinds with openings between them.
  for(let d=side>0?6:14;d<length-12;){
   const sea=seaside(d,side),long=between(22,46),end=Math.min(length-4,d+long)
   planters.push({side,from:d,to:end})
   const mid=(PLANTER.from+PLANTER.to)/2,inner=bend(d+long/2)*side>.12
   const kind=sea?pick(['fan','flowers','grass','flowers']):pick(['ixora','fan','hibiscus','mixed','ixora'])
   const put=(name,s,l,k,more)=>{const p=at(s,side*l);grow(name,p.x,p.z,PLANTER.soil,k,more)}
   for(let s=d+1;s<end-.8;){
    const l=mid+between(-.35,.35)
    if(kind==='ixora'){put('ixora',s,l,between(.85,1.15));s+=between(1.15,1.5)}
    else if(kind==='hibiscus'&&!inner){put('hibiscus',s,l+.2,between(.5,.72));if(rand()<.6)put('ixora',s+.9,l-.5,between(.6,.8));s+=between(1.8,2.6)}
    else if(kind==='fan'){put('fan_low',s,l,between(1.1,1.6));s+=between(1.5,2.4)}
    else if(kind==='mixed'){put(pick(['yucca','fan_low','ixora','yucca']),s,l,between(.9,1.3));s+=between(1.4,2.2)}
    else if(kind==='grass'){put('meadow',s,l,between(.9,1.5));s+=between(1.1,1.7)}
    else{put(rand()<.3?'yucca':'sorrel',s,l+.3,between(.9,1.3));s+=between(1.1,1.8)}
   }
   // Flowers and grass along the edge towards the road.
   for(let s=d+.6;s<end-.4;s+=between(.8,1.5))if(noise(s*2.3,side)>.3)put(sea&&rand()<.5?'grass':rand()<.6?'gazania':'sorrel',s,PLANTER.from+between(.4,.8),between(.8,1.2))
   d=end+between(4,9)
  }
  // Palms in the raised bed, always between two lamp posts: an avenue here, a pair there, then open sky.
  let pause=0
  for(let d=12;d<length-8;d+=24){
   if(!planters.some(p=>p.side===side&&p.from+1<d&&p.to-1>d))continue
   if(seaside(d,side)){if(--pause<0){const p=at(d,side*17);grow('date_lean',p.x,p.z,.3,between(.62,.78));pause=pick([1,2,2,3])}continue}
   const n=noise(d,side);if(n<.24)continue
   const name=n>.6?'date_tall':'date_fruit',p=at(d,side*17.1);grow(name,p.x,p.z,.3,name==='date_tall'?between(.6,.74):between(.6,.72))
  }
  // Groups on the lawn behind the walk.
  for(let d=8;d<length;d+=between(13,27)){
   if(seaside(d,side)){
    // Only dune grass and stones between the walk and the water.
    for(let i=0;i<7;i++){const p=at(d+between(-9,9),side*between(19.8,23));grow(rand()<.6?'meadow':'grass',p.x,p.z,0,between(.8,1.4))}
    const edge=at(d,side*23.4);if(edge.x<-12&&rand()<.75)for(let i=0;i<3+rand()*4;i++){const p=at(d+between(-6,6),side*between(22.9,24.6));rocks.push({x:p.x,z:p.z,w:between(.7,2.3),a:rand()*6.28})}
    continue
   }
   const n=noise(d+400,side*1.7);if(rand()<.16)continue
   const centre=at(d,side*between(28,33)),away=(r,wide=1)=>{const p=at(d+between(-r,r)*wide,side*between(25.2,25.2+r*1.6));return p}
   const fill=(list,count,r)=>{for(let i=0;i<count;i++){const p=away(r,1.2);const [name,a,b]=pick(list);inland(name,p.x,p.z,between(a,b),24.6,1.6,between(1.3,2))}}
   if(n>.66){
    for(let i=0;i<3+rand()*3;i++){const p=at(d+between(-9,9),side*between(26,40));inland(rand()<.5?'date_tall':'date_fruit',p.x,p.z,between(.55,.85),25.5,4)}
    fill([['fan_low',1.2,1.9],['yucca',1,1.5],['canary',.8,1.2]],7,6)
   }else if(n>.36){
    const p=at(d,side*between(33,38));inland(rand()<.72?'flame':'flame_green',p.x,p.z,between(1.9,2.6),32,6,2.4)
    fill([['ixora',.9,1.3],['hibiscus',.6,.85],['ixora',.8,1.1]],9,6)
   }else{
    const p=at(d,side*between(34,42));inland('jacaranda',p.x,p.z,between(.48,.66),33,6,2)
    fill([['hibiscus',.6,.95],['yucca',1,1.6],['fan_low',1.2,1.7]],8,6)
   }
   for(let i=0;i<12;i++){const p=at(d+between(-9,9),side*between(23.8,32));if(nearest(p.x,p.z).dist>23.6&&!blocked(p.x,p.z,1))grow(pick(['grass','gazania','sorrel','grass','meadow']),p.x,p.z,land,between(.8,1.3))}
   if(nearest(centre.x,centre.z).dist<24)continue
  }
  // The line of trees behind, between the buildings.
  for(let d=5;d<length;d+=between(9,19)){
   if(seaside(d,side))continue
   const p=at(d,side*between(43,80)),name=pick(['flame_green','jacaranda','date_tall','carob','date_fruit','flame_green'])
   inland(name,p.x,p.z,{flame_green:between(1.5,2.1),jacaranda:between(.5,.75),carob:between(2,2.9),date_tall:between(.6,.9),date_fruit:between(.6,.85)}[name],40,5,1.6)
  }
 }
 // The park: woods with clearings. Streets outside: a few palms at each building.
 for(let i=0;i<900;i++){
  const x=between(40,740),z=between(-520,470),q=nearest(x,z);if(q.l<0||q.dist<72)continue
  if(Math.sin(x*.021+1)*Math.cos(z*.017)+.35*Math.sin(x*.05+z*.04)<-.2)continue
  const name=pick(['flame_green','jacaranda','carob','flame','date_fruit','flame_green']);inland(name,x,z,{flame_green:between(1.6,2.4),flame:between(2,2.7),jacaranda:between(.55,.85),carob:between(2.2,3.2),date_fruit:between(.65,.95)}[name],70,5,1.8)
 }
 for(const q of rects.slice(0,400))if(nearest(q.x,q.z).l<0||q.old)for(let i=0;i<4;i++){
  const u=(i%2?1:-1)*(q.w+between(4.5,7)),v=(i<2?1:-1)*(q.d+between(4.5,7)),c=Math.cos(q.a),s=Math.sin(q.a),x=q.x+c*u+s*v,z=q.z-s*u+c*v
  if(x>-8&&nearest(x,z).dist>40)inland(pick(['date_tall','date_tall','date_fruit']),x,z,between(.5,.8),40,3.2,1)
 }
 return {houses,plants,rocks,beds,rects,planters}
}
// The map the ground is painted from. One pixel is 1.25 m.
export function marinaMap(plan){
 const x=-140,z=-980,w=1360,h=1880,M=1.25,canvas=document.createElement('canvas');canvas.width=w/M;canvas.height=h/M
 const g=canvas.getContext('2d');g.setTransform(1/M,0,0,1/M,-x/M,-z/M);g.lineJoin=g.lineCap='round'
 const RED='#f00',GREEN='#0f0',BLUE='#00f',TAR='#000',SAND='#f0f'
 const path=(l,from=0,to=length,close=true)=>{g.beginPath();for(let d=from;d<=to;d+=step){const p=at(d,l);d===from?g.moveTo(p.x,p.z):g.lineTo(p.x,p.z)}if(close)g.closePath()}
 const line=(colour,width)=>{g.strokeStyle=colour;g.lineWidth=width;g.stroke()}
 g.fillStyle=BLUE;g.fillRect(x,z,w,h)
 path(0);g.fillStyle=RED;g.fill()
 path(0);line(RED,88)
 // Streets outside, the promenade and the paths of the park.
 path(-118);line(TAR,13);path(-212);line(TAR,11)
 path(0);line(RED,86)
 g.beginPath();g.moveTo(70,-330);g.bezierCurveTo(260,-420,480,-300,610,-300);g.moveTo(70,40);g.bezierCurveTo(200,-60,330,60,400,-40);g.bezierCurveTo(430,-120,560,-200,650,-300);g.moveTo(70,40);g.bezierCurveTo(180,180,330,330,540,330);g.moveTo(290,-380);g.bezierCurveTo(240,-160,300,80,270,400);line(BLUE,6)
 g.beginPath();g.arc(300,-215,74,0,7);g.arc(285,195,66,0,7);g.fillStyle=BLUE;g.fill()
 for(const q of plan.rects){g.save();g.translate(q.x,q.z);g.rotate(-q.a);g.fillStyle=BLUE;g.fillRect(-q.w-7,-q.d-7,q.w*2+14,q.d*2+14);g.restore()}
 g.fillStyle=GREEN;for(const [u,v,r] of plan.beds){g.beginPath();g.arc(u,v,r+.5,0,7);g.fill()}
 path(0);line(BLUE,38.6)
 for(let d=0;d<length;d+=step)if(seaside(d,-1)){g.fillStyle=SAND;g.beginPath();for(const [u,v] of [[d-.5,-19.3],[d+step+.5,-19.3],[d+step+.5,-70],[d-.5,-70]]){const p=at(u,v);g.lineTo(Math.min(p.x,130),p.z)}g.fill()}
 return {canvas,x,z,w,h}
}
// Stone kerb and soil of the raised beds, in one mesh, and a thin line of light under the edge.
function raisedBeds(S,list,stone,glow){
 const {from,to,top,soil}=PLANTER,edge=.22
 const shape=[[from,0],[from,top],[from+edge,top],[from+edge,soil],[to-edge,soil],[to-edge,top],[to,top],[to,0]],tones=[1,1,.6,0,.6,1,1]
 const pos=[],col=[],lamp=[]
 const quad=(a,b,c,d,out,tone)=>{for(const p of [a,b,c,a,c,d]){out.push(...p);if(tone!=null){const t=tone?[.47*tone,.455*tone,.43*tone]:[.095,.06,.04];col.push(...t)}}}
 for(const {side,from:s0,to:s1} of list){
  const n=Math.max(1,Math.round((s1-s0)/4)),ring=d=>shape.map(([l,y])=>{const p=at(d,side*l);return [p.x,y,p.z]})
  let a=ring(s0)
  const cap=r=>{quad(r[0],r[1],r[6],r[7],pos,1)}
  cap(a)
  for(let i=1;i<=n;i++){
   const b=ring(s0+(s1-s0)*i/n);for(let j=0;j<7;j++)quad(a[j],a[j+1],b[j+1],b[j],pos,tones[j])
   const bar=(d,y)=>{const p=at(d,side*(from-.015));return [p.x,y,p.z]},u=s0+(s1-s0)*(i-1)/n,v=s0+(s1-s0)*i/n
   quad(bar(u,.3),bar(u,.345),bar(v,.345),bar(v,.3),lamp);a=b
  }
  cap(a)
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.computeVertexNormals()
 const bed=new T.Mesh(g,stone);bed.receiveShadow=true;bed.name='beds';S.add(bed)
 const l=new T.BufferGeometry();l.setAttribute('position',new T.Float32BufferAttribute(lamp,3));const line=new T.Mesh(l,glow);line.name='bed lights';S.add(line)
}
// Shore stones: the light cut of a scanned boulder (Poly Haven, CC0).
async function stones(S,spots){
 const [{scene},cut]=await Promise.all([new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync('tour/namaqualand_boulder_03.glb'),fetch('tour/namaqualand_boulder_03.far').then(r=>r.arrayBuffer())])
 if(S.userData.disposed||!spots.length)return
 scene.updateMatrixWorld(true);let o;scene.traverse(m=>{if(m.isMesh)o=m})
 const box=new T.Box3().setFromObject(scene),mid=box.getCenter(new T.Vector3()),size=box.getSize(new T.Vector3()),put=new T.Object3D()
 o.geometry.setIndex(new T.BufferAttribute(new Uint16Array(cut),1));o.material.color.set(0xd9d2c6);o.material.envMapIntensity=1.3
 // The scan is red desert stone; the shore has pale grey blocks.
 o.material.onBeforeCompile=sh=>{sh.fragmentShader=sh.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\n float grey=dot(diffuseColor.rgb,vec3(.3,.59,.11));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(grey)*vec3(1.5,1.46,1.38),.8);')}
 const mesh=new T.InstancedMesh(o.geometry,o.material,spots.length),fit=new T.Matrix4().makeTranslation(-mid.x,-box.min.y,-mid.z).multiply(o.matrixWorld)
 spots.forEach((s,i)=>{const k=s.w/Math.max(size.x,size.z);put.position.set(s.x,-.28,s.z);put.rotation.set(0,s.a,0);put.scale.set(k,k*1.15,k);put.updateMatrix();mesh.setMatrixAt(i,put.matrix.multiply(fit))})
 mesh.name='stones';mesh.receiveShadow=true;mesh.computeBoundingSphere();S.add(mesh);S.userData.warm?.(mesh)
}
// Puts a track's plan in the scene. taken: what already stands there. ground is the material for the land and the verge.
export function scenery(S,renderer,tier,detail,glow,taken){
 const theme=course.theme,marina=theme==='marina',style=marina?{mown:1,dry:.45,dive:true}:{...land(theme).style,dive:!!land(theme).coast}
 const updates=[],loads=S.userData.loads||=[]
 // The other lands need the sizes of the houses first, so their map is painted a moment later.
 const blank=document.createElement('canvas');blank.width=blank.height=4
 const start=plan=>{
  loads.push(city(S,plan.houses,{snow:!marina&&land(theme).snow,size:detail.phone?512:1024}).then(f=>updates.push(f)))
  for(const n in plan.plants){
   const k=kind(n),share=SHARE[k][tier]*(detail.phone?.75:1),spots=plan.plants[n].filter(s=>s.r<share)
   loads.push(field(S,renderer,n,k,spots,detail,!marina&&land(theme).snow).then(f=>updates.push(f)))
  }
 }
 const plan=marina?marinaPlan():null,ground=groundMaterial('ground/'+(marina?'city':land(theme).ground)+'.webp',plan?marinaMap(plan):{canvas:blank,x:0,z:0,w:1,h:1},style)
 ;(S.userData.impostorTargets||=[]).push(ground.userData.plan);loads.push(ground.userData.ready)
 if(marina){raisedBeds(S,plan.planters,new T.MeshStandardMaterial({vertexColors:true,roughness:.8,side:T.DoubleSide}),glow);loads.push(stones(S,plan.rocks));start(plan)}
 else loads.push(houseBook().then(book=>{if(S.userData.disposed)return;const plan=countryPlan(theme,taken,book);ground.userData.paint(countryMap(plan));start(plan)}))
 return {ground,update:(x,z)=>{for(const f of updates)f(x,z)}}
}
