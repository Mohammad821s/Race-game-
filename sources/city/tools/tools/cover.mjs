// node tools/cover.mjs      what the rain meets first, seen from above, 1 m a point: 0 the open ground, else how high over the ground the roof or deck lies (4 = 1 m, 255 = 63 m and more)  -> dist/zone/cover.webp
import {createRequire} from 'node:module'
import {open,race,draw,put} from './game.mjs'
const sharp=createRequire('D:/Projects/_lod-tools/x.js')('sharp'),OUT=(process.env.OUT||'D:/Projects/Race-game-/dist/zone/')+'cover.webp',X=-621.5,Z=-398.1,W=1243,H=796
const g=await open({light:'day',quality:'High'})
try{await race(g.page)
 // every part of the town has to be built first
 for(const [x,z]of[[0,0],[-420,-200],[420,-200],[-420,200],[420,200]]){await put(g.page,[x,z,0]);for(let i=0;i<60;i++){await draw(g.page,8);if(await g.page.evaluate(()=>window.__zone.stream.pending===0&&window.__zone.chunks.every(c=>c.body)))break;await g.page.waitForTimeout(30)}}
 const r=await g.page.evaluate(([X,Z,W,H])=>{const {R,scene,T}=window.__race.display.dbg,S=new T.Scene(),TOP=320,cam=new T.OrthographicCamera(-W/2,W/2,H/2,-H/2,1,400);cam.position.set(X+W/2,TOP,Z+H/2);cam.up.set(0,0,-1);cam.lookAt(X+W/2,0,Z+H/2);cam.updateMatrixWorld()
  const m=new T.ShaderMaterial({side:T.DoubleSide,vertexShader:'varying float y;void main(){vec4 w=modelMatrix*vec4(position,1.);y=w.y;gl_Position=projectionMatrix*viewMatrix*w;}',fragmentShader:'varying float y;void main(){gl_FragColor=vec4(y,1.,0.,1.);}',toneMapped:false}),names={}
  scene.traverse(o=>{if(o.isMesh&&!o.isInstancedMesh&&!o.isBatchedMesh&&/^zone (walls|extra|ground)$/.test(o.name)){const k=new T.Mesh(o.geometry,m);k.matrixAutoUpdate=false;k.matrixWorldAutoUpdate=false;k.matrix.copy(o.matrixWorld);k.matrixWorld.copy(o.matrixWorld);k.frustumCulled=false;S.add(k);names[o.name]=(names[o.name]||0)+1}})
  const t=new T.WebGLRenderTarget(W,H,{type:T.FloatType,minFilter:T.NearestFilter,magFilter:T.NearestFilter}),was=R.getRenderTarget(),c=new T.Color(),a=R.getClearAlpha();R.getClearColor(c);R.setRenderTarget(t);R.setClearColor(0,0);R.clear();const sh=R.shadowMap.autoUpdate;R.shadowMap.autoUpdate=false;R.render(S,cam);const px=new Float32Array(W*H*4);R.readRenderTargetPixels(t,0,0,W,H,px);R.setRenderTarget(was);R.setClearColor(c,a);R.shadowMap.autoUpdate=sh;t.dispose()
  const out=new Uint8Array(W*H),ground=window.__zone.H;let hit=0,none=0;for(let j=0;j<H;j++)for(let i=0;i<W;i++){const s=((H-1-j)*W+i)*4;if(px[s+1]<.5){none++;continue}const h=px[s]-ground(X+i+.5,Z+j+.5);if(h>1.6){out[j*W+i]=Math.min(255,Math.round(h*4));hit++}}
  let b='';for(let i=0;i<out.length;i+=32768)b+=String.fromCharCode(...out.subarray(i,i+32768));return {names,hit:hit/W/H,none:none/W/H,b:btoa(b)}},[X,Z,W,H])
 console.log(JSON.stringify(r.names),'covered',(r.hit*100).toFixed(1)+' %','nothing',(r.none*100).toFixed(1)+' %')
 const raw=Buffer.from(r.b,'base64'),i=await sharp(raw,{raw:{width:W,height:H,channels:1}}).webp({lossless:true,effort:6}).toFile(OUT);console.log((i.size/1024|0)+' KB');await sharp(raw,{raw:{width:W,height:H,channels:1}}).png().toFile('shots/cover.png')
}finally{const l=[...new Set(g.log)].filter(l=>!/sigmaRadians|X3577|log zone/.test(l)).join('\n').slice(0,900);if(l)console.log(l);await g.close()}
