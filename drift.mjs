// Drift score rules. node drift.mjs
import assert from 'node:assert/strict'
import {GRADES,TIER_PAY,RULES,payout,slide,driftScore} from './dist/drift.js'
import {tiers} from './dist/cars.js'
import {grid,simulate,at,wallContact,nearest,guard,length} from './dist/circuit.js'
assert.equal(TIER_PAY.length,tiers.length);assert.equal(new Set(TIER_PAY).size,tiers.length,'every tier pays differently')
for(let g=0;g<GRADES.length;g++)for(let t=0;t<tiers.length;t++)assert(Number.isInteger(payout(g,t)),'whole dollars')
for(let i=1;i<GRADES.length;i++)for(const k of ['score','pay','shake','volume','ring','zoom'])assert(GRADES[i][k]>GRADES[i-1][k],k+' grows with the grade')
assert.equal(payout(-1,4),0);assert.equal(payout(5,4),GRADES[5].pay*TIER_PAY[4])
// A car pointing north that moves at `kmh`, `deg` degrees off its nose.
const car=(kmh,deg,more)=>{const v=kmh/3.6,r=deg*Math.PI/180;return {a:0,vx:v*Math.sin(r),vz:-v*Math.cos(r),cool:0,...more}}
assert(slide(car(120,20)));assert(!slide(car(RULES.minSpeed-5,20)),'too slow');assert(!slide(car(120,4)),'normal cornering')
assert(!slide(car(120,160)),'backwards');assert(!slide(car(120,85)),'spinning');assert(!slide(car(120,20,{wrong:true})));assert(!slide(car(120,20,{off:true})))
const run=(b,seconds,score=driftScore())=>{const events=[];for(let i=0;i<seconds*120;i++){const e=score.step(b);if(e)events.push(e)}return {score,events}}
// Every grade once, in order, SSS never twice. Then it ends and pays after the link time.
const long=run(car(150,25),30)
assert.deepEqual(long.events.map(e=>e.grade),[0,1,2,3,4,5])
const end=run(car(150,0),RULES.link+.1,long.score).events
assert.equal(end.length,1);assert(end[0].type==='end'&&end[0].grade===5)
// A short straight between two slides does not end the drift, a wall or a reset does, without pay.
const linked=run(car(150,25),1);assert.equal(run(car(150,0),RULES.link*.6,linked.score).events.length,0);assert(linked.score.live)
assert.equal(linked.score.step(car(150,25,{walls:1})).type,'lost');assert(!linked.score.live)
const reset=run(car(150,25),1);assert.equal(reset.score.step(car(150,25,{cool:1})).type,'lost')
// Faster and wider is worth more.
const points=(kmh,deg)=>run(car(kmh,deg),1).score.live.points
assert(points(180,20)>points(120,20)&&points(150,30)>points(150,15))
// The real car: gripping through a lap scores nothing, the barrier counts as a wall.
{
 const [p]=grid(13),score=driftScore();let any=0
 for(let i=0;i<120*40;i++){const t=at(p.s+12+Math.max(0,p.v)*.4),e=Math.atan2(t.x-p.x,p.z-t.z)-p.a;simulate([p],{assist:true,turn:Math.max(-1,Math.min(1,Math.atan2(Math.sin(e),Math.cos(e))*3)),gas:p.v<45,brake:p.v>47},1/120,i/120);if(score.step(p)||score.live)any++}
 assert.equal(any,0,'a clean lap is not a drift')
 const d=[...Array(200)].map((_,i)=>i*length/200).find(d=>guard(d)),q=at(d,11.94)
 Object.assign(p,q,{vx:28*Math.cos(q.a),vz:28*Math.sin(q.a),walls:0});wallContact(p,nearest(p.x,p.z));assert(p.walls===1)
}
console.log('Drift score passed')
