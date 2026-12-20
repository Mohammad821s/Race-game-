// One loader for every model of the game, with the pictures packed for the graphics card (KTX2, made by
// scripts/pack-textures.mjs): the same size in pixels, unpacked to ASTC or ETC2 on phones and BC7 on PCs, and kept that
// way in memory. A quarter to an eighth of what a plain picture takes.
import {GLTFLoader} from './GLTFLoader.js'
import {MeshoptDecoder} from './meshopt_decoder.module.js'
import {KTX2Loader} from './KTX2Loader.js'
import {Texture} from 'three'
import {unpacked} from './perf.js'
const ktx2=new KTX2Loader().setTranscoderPath(new URL('./basis/',import.meta.url).href).setWorkerLimit(Math.min(4,Math.max(2,(navigator.hardwareConcurrency||4)>>1)))
let known;const ready=new Promise(r=>{known=r})
// The kinds of picture this graphics card reads. Models asked for earlier wait for it. No renderer (the software fallback):
// plain pictures.
export function useRenderer(R){
 if(R)ktx2.detectSupport(R)
 else ktx2.workerConfig={astcSupported:false,astcHDRSupported:false,etc1Supported:false,etc2Supported:false,dxtSupported:false,bptcSupported:false,pvrtcSupported:false}
 known()
}
// The unpackers hold some 25 MB each: they leave four seconds after the last picture, and come back with the next one.
let later=0;const rest=()=>{clearTimeout(later);later=setTimeout(()=>{const p=ktx2.workerPool;if(p.workerStatus||p.queue.length)rest();else p.dispose()},4000)}
const after=done=>t=>{rest();done(t)}
export const pictures={isKTX2Loader:true,load(url,done,progress,fail){const asked=performance.now();ready.then(()=>ktx2.load(url,after(t=>{unpacked(asked,performance.now());done(t)}),progress,fail))},loadAsync(url){return ready.then(()=>ktx2.loadAsync(url)).finally(rest)}}
// The checks run without a browser (hands.mjs): a blank stands in for every packed picture.
if(typeof Worker==='undefined')pictures.load=(url,done)=>queueMicrotask(()=>done(new Texture({width:1,height:1})))
export const models=()=>new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).setKTX2Loader(pictures)
