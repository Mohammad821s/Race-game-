// Auto quality (dist/quality.js): the steps of each tier, and the lowest one, which takes a step back that does not help.
import assert from 'node:assert/strict'
import {adaptiveQuality,resolution,profiles} from './dist/quality.js'
const run=(q,seconds,fps)=>{for(let t=0;t<seconds;){const f=typeof fps==='function'?fps(q):fps;q.sample(1/f);t+=1/f}}
let q=adaptiveQuality(1);run(q,2.1,44);assert.equal(q.level,1);assert(q.sharp<1,'a little too slow: less sharp first')
run(q,12,44);assert.equal(q.level,0,'still too slow: the next tier');
q=adaptiveQuality(0);run(q,2.2,44);assert.equal(q.sharp,1,'the lowest tier waits for three slow seconds')
// Held up by its pixels: every step helps, and it stops after two.
q=adaptiveQuality(0);run(q,40,q=>40/q.sharp);assert.equal(q.sharp,.9);assert.equal(q.level,0)
// Held up by something else: one try, taken back, never again.
q=adaptiveQuality(0);let least=1;for(let i=0;i<60;i++){run(q,1,42);least=Math.min(least,q.sharp)}
assert.equal(least,.95);assert.equal(q.sharp,1)
// A pace of 50 is left alone, and so is a single slow second.
q=adaptiveQuality(0);for(let i=0;i<20;i++)run(q,1,50);assert.equal(q.sharp,1)
q=adaptiveQuality(0);for(let i=0;i<20;i++)run(q,1.02,i%3?55:40);assert.equal(q.sharp,1)
// Fast again for a while: the sharpness comes back.
q=adaptiveQuality(0);run(q,7,q=>40/q.sharp);assert(q.sharp<1);run(q,40,60);assert.equal(q.sharp,1)
assert.deepEqual(resolution(800,360,3,profiles[0],true),[640,288])
console.log('quality ok')
