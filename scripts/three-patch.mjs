// Makes dist/three.module.min.js from the untouched three.js 0.180.0 (npm i three@0.180.0; MIT) with four small changes: three that draw
// the same picture for less processor time, and one that repairs a fault. Every replacement must hit exactly once. Run it again after changing the version.
//   node scripts/three-patch.mjs
// 1. The mirrors (road, sea, garage) draw the same materials into another buffer in the same frame. three.js then works out all 130 shader
//    parameters of every material again at every switch, twice or more a frame, to find programs it already has. Each material now
//    remembers which answer belongs to which situation (variants): the list of things three.js itself compares.
// 2. A see-through material seen from both sides is drawn in two goes. three.js marks it as changed four times a frame for that. Now the
//    side is simply one more thing to compare.
// 3. The sorted list of a program's uniforms is kept with the variant instead of being built at every switch.
// 4. A material has one set of uniforms, the one of the program built last, but goes on using the programs built before. A car that came back
//    to the city from a race got the town's shader of the first visit with the numbers of the track: no town pictures, and the graphics card
//    refused to draw its body. A new set now takes over what the set before it held and it lacks itself.
import fs from 'node:fs'
const from=new URL('../node_modules/three/build/three.module.min.js',import.meta.url),to=new URL('../dist/three.module.min.js',import.meta.url)
let s=fs.readFileSync(from,'utf8')
const put=(a,b)=>{const n=s.split(a).length-1;if(n!==1)throw Error(n+' hits for '+a.slice(0,80));s=s.replace(a,()=>b)}
// The answer for this situation, or a new one from three.js.
const variant=`function bagV(e,t,n,r,L,a){const g=n.geometry,q=g.attributes,m=g.morphAttributes,o=n.isInstancedMesh===!0,b=n.isBatchedMesh===!0,k=m.position||m.normal||m.color,c=void 0===k?0:k.length,x=null===w,z=x?C.outputColorSpace:!0===w.isXRRenderTarget?w.texture.colorSpace:F,y=!e.toneMapped||!x&&!0!==w.isXRRenderTarget?D:C.toneMapping,E=(e.isMeshStandardMaterial?he:me).get(e.envMap||(e.isMeshStandardMaterial?t.environment:null)),f=(o?1:0)|(o&&null!==n.instanceColor?2:0)|(o&&null!==n.morphTexture?4:0)|(b?8:0)|(b&&null!==n._colorsTexture?16:0)|(!0===n.isSkinnedMesh?32:0)|(!0===n.isPoints&&q.uv?64:0)|(q.tangent?128:0)|(q.color&&4===q.color.itemSize?256:0)|(m.position?512:0)|(m.normal?1024:0)|(m.color?2048:0)|(Ae.enabled&&a.length>0?4096:0)|e.side<<13|Ae.type<<16;r.bagSide=e.side;let l=r.bagList;void 0===l&&(l=r.bagList=[]);for(let i=0;i<l.length;i++){const v=l[i];if(v.f===f&&v.n===e.version&&v.L===L&&v.lv===L.version&&v.z===z&&v.y===y&&v.E===E&&v.fog===t.fog&&v.c===c&&v.p===Re.numPlanes&&v.x===Re.numIntersection)return r.bagNow=v}for(let i=l.length;i--;)(l[i].n!==e.version||l.length>15)&&l.splice(i,1);const s=Se.getParameters(e,L,a,t,n),v={f,n:e.version,L,lv:L.version,z,y,E,fog:t.fog,c,p:Re.numPlanes,x:Re.numIntersection,s,k:Se.getProgramCacheKey(s),list:null,of:null};l.push(v);return r.bagNow=v}`
put('function $e(e,t,n){!0!==t.isScene&&(t=ie);const r=ue.get(e),i=R.state.lights,a=R.state.shadowsArray,o=i.state.version,s=Se.getParameters(e,i.state,a,t,n),l=Se.getProgramCacheKey(s);',
 variant+'function $e(e,t,n){!0!==t.isScene&&(t=ie);const r=ue.get(e),i=R.state.lights,a=R.state.shadowsArray,o=i.state.version,bag=bagV(e,t,n,r,i.state,a),s=bag.s,l=bag.k;')
put('d=Se.acquireProgram(s,l),c.set(l,d),r.uniforms=s.uniforms;','d=Se.acquireProgram(s,l),c.set(l,d),r.uniforms=keepU(r.uniforms,s.uniforms);')
put('function $e(e,t,n){','function keepU(a,b){if(void 0!==a&&a!==b)for(const k in a)k in b||(b[k]=a[k]);return b}function $e(e,t,n){')
// The kept list belongs to one set of uniforms: a program built later brings a new set.
put('r.currentProgram=d,r.uniformsList=null,d}function Qe(e){if(null===e.uniformsList){const t=e.currentProgram.getUniforms();e.uniformsList=_i.seqWithValue(t.seq,e.uniforms)}',
 'r.currentProgram=d,r.uniformsList=bag.of===r.uniforms?bag.list:null,d}function Qe(e){if(null===e.uniformsList){const t=e.currentProgram.getUniforms();e.uniformsList=_i.seqWithValue(t.seq,e.uniforms);e.bagNow.list=e.uniformsList;e.bagNow.of=e.uniforms}')
put('!1===i.forceSinglePass?(i.side=c,i.needsUpdate=!0,C.renderBufferDirect(n,t,r,i,e,a),i.side=_,i.needsUpdate=!0,C.renderBufferDirect(n,t,r,i,e,a),i.side=fe)',
 '!1===i.forceSinglePass?(i.side=c,C.renderBufferDirect(n,t,r,i,e,a),i.side=_,C.renderBufferDirect(n,t,r,i,e,a),i.side=fe)')
put('let E=!1;r.version===g.__version?','let E=!1;r.version===g.__version&&g.bagSide===r.side?')
put(' * SPDX-License-Identifier: MIT\n */',' * SPDX-License-Identifier: MIT\n * Changed for Baghdad Rush by scripts/three-patch.mjs: the same picture with less work per frame.\n */')
fs.writeFileSync(to,s);console.log('three.module.min.js',fs.statSync(from).size,'→',fs.statSync(to).size)
