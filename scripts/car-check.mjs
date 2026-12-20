// Every car has everything: node scripts/car-check.mjs (also runs first in verify.mjs). The list itself: docs/adding-a-car.md
// A car that misses an entry fails, unless the reason stands in "allowed" below. Adding a line there is the owner's decision.
import fs from 'node:fs'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {weigh,over} from './car-weight.mjs'
import {unpacked} from './pack-textures.mjs'
globalThis.self??=globalThis;globalThis.createImageBitmap=async()=>({width:1,height:1,close(){}})
const DIST=new URL('../dist/',import.meta.url),load=f=>import(new URL(f,DIST)),text=f=>fs.readFileSync(new URL(f,DIST),'utf8'),has=f=>fs.existsSync(new URL(f,DIST))

const allowed={
 'ferrari-scuderia-f1':{wheel:'takes the wheel of the MCL60, fleet/helm-f1.glb'},
 'ferrari-vision-gt':{exhaust:'no visible exhaust in the model'},
 'porsche-mission':{exhaust:'electric'},
 'dodge-viper-srt':{exhaust:'no visible exhaust in the model'},
 'mercedes-w14':{models:'CC BY-NC-ND: loaded raw from fleet/w14, never changed, so no Ultra or far model'}
}
// Where each model came from: part of its link in credits.html (Sketchfab id or short link).
const source={
 'mclaren-p1':'adae2edc721e4ce7b31c1d06a581e30a','ferrari-laferrari':'979f7085012e4d6399f38de3f9c39012','koenigsegg-jesko':'c657f51fb0db43e38fea172dfa385287',
 'porsche-gt3-rs':'e738eae819c34d19a31dd066c45e0f3d','bmw-m4-csl':'26d05968e63b4fc28205cbb9abb0ea41','audi-r8':'8dd1c237238244d1a2a49d764d321b87',
 'aston-martin-vantage':'dbdd5aadc1d64df289f65fc0f6da3c07','chevrolet-corvette-c8':'790c40ccff6843eab0b7b4bd18421ff8','ferrari-sf90-xx':'2c80c667232544649328cf3589921bcd',
 'ford-mustang-shelby':'0eaa7a16796540f29461ddae05ecdeb3','mclaren-570s':'a504090e516f44608e35160953b61fcd','mclaren-18-senna':'ea3e43a6eb004853a87fe9c58422eb96',
 'bugatti-chiron':'6da5092ee455446cb050e4c6b4a3ac05','bmw-g82-m4':'bdea1df6c22e4efd9b01a52034789fd7','aston-martin-db11':'0ce56f01b1ff40b3a4e36bc56873dbc7',
 'bugatti-bolide':'8a0b3352bacd494d82927aad5ddd05b6','bugatti-tourbillon':'c18b3cc96c6342d5a22315289f901706','koenigsegg-one':'26d50f742f3241f5a36081d93205c764',
 'pagani-utopia':'a8a0264c80714a21b6f3e2ab4b538b0b','lamborghini-v12-vision':'0a0226e9545d43ce87ab033501920320','ferrari-vision-gt':'e3afa0620b054b8ba7da6cfe1523d24a',
 'dodge-srt-tomahawk':'7d2f2558d8b842959bda07f49374a3ce','ferrari-499p':'f87c672819f34a759ee171733284c53c','lamborghini-centenario-roadster':'938d3e3642cf4ea895c62c2a4bf6fc08',
 'porsche-mission':'86c216df075a489f8dee85e3d891793c','dodge-viper-srt':'b4234b7970fa464faaecaf637acb0912','ferrari-scuderia-f1':'oRV79','mclaren-mcl60-f1':'8340e27c325345e4aa92a6a31cc34b1e',
 'aston-martin-f1-amr23':'oSVBL','alpine-a523':'oTCJR','red-bull-rb19':'e4afe46f3aab4b23a418da06fc163821','alphatauri-at04':'oTr8J','mercedes-w14':'f210e49637fd49bfa52860d2e17dcf50',
 'kralzfiller-gtr':'d486b2662d314db8b5afc71bd1488c3c'
}

const T=await import(pathToFileURL(fileURLToPath(new URL('three.module.min.js',DIST))).href).catch(()=>import('three'))
const [{cars,tiers},{axles,fingerprint},{helms},{seats},{exhausts},{lampmap},{paintOf,defaultPaint,isLivery,choices},{finishes},{voiceOf,ENGINE},{prepare,batchCar},{GLTFLoader},{MeshoptDecoder}]=await Promise.all(
 ['cars.js','axles.js','helms.js','seats.js','exhausts.js','lampmap.js','paints.js','finishes.js','motor.js','vehicles.js','GLTFLoader.js','meshopt_decoder.module.js'].map(load))
await MeshoptDecoder.ready
const credits=text('credits.html'),feel=text('cars.js'),motor=text('motor.js'),blank={load(u,done){const t=new T.Texture({width:1,height:1});queueMicrotask(()=>done(t));return t},detectSupport(){return this}}
const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).setKTX2Loader(blank)
const num=v=>typeof v==='number'&&Number.isFinite(v),vec=v=>Array.isArray(v)&&v.length>=3&&v.every(num)
let bad=0,excused=0
const plain=unpacked()
const ids=cars.map(c=>c[0])
if(new Set(ids).size!==ids.length){bad++;console.log('FAIL a car id stands twice in cars.js')}
for(const [i,[id,brand,name,top,tier,length,paint]] of cars.entries()){
 const miss=[],need=(kind,ok,what)=>{if(ok)return;if(allowed[id]?.[kind]){excused++;return}miss.push(what)}
 const formula=tier===6
 need('table',brand&&name&&num(top)&&tiers[tier]&&length>3&&length<6,'cars.js: brand, name, speed, class or length')
 need('table',formula||new RegExp(`'${id}':\\[\\d`).test(feel),'cars.js: feel (weight, grip, drift)')
 // models, and their measured wheels and steering wheel: keyed by the geometry, so a changed model without new numbers fails here
 for(const dir of ['fleet','fleet-hq']){
  if(!has(`${dir}/${id}.glb`)){need('models',false,`${dir}/${id}.glb`);continue}
  const warn=console.warn;console.warn=()=>{}
  let keys,car;try{const g=await loader.parseAsync(Uint8Array.from(fs.readFileSync(new URL(`${dir}/${id}.glb`,DIST))).buffer,'');car=prepare(g.scene,i);keys=car.wheels.length}finally{console.warn=warn}
  need('wheels',keys===4,`axles.js: no measured wheels for ${dir}/${id}.glb (run scripts/measure-car.mjs)`)
  need('wheel',!!car.helm,`helms.js: no steering wheel for ${dir}/${id}.glb`)
  need('paint',!paint||car.paints.length>0,`cars.js: the paint material is not in ${dir}/${id}.glb`)
  if(dir==='fleet')for(const what of over(id,weigh(fs.readFileSync(new URL(`fleet/${id}.glb`,DIST)),car,batchCar)))need('weight',false,what+' (scripts/car-weight.mjs, docs/adding-a-car.md)')
  for(const p of plain.filter(p=>p.startsWith(`${dir}/${id}.glb`)))need('pictures',false,p+' is not packed (run scripts/car-finish.mjs)')
  for(const w of car.wheels)need('wheels',Math.abs(w.position.y-w.userData.radius)<.03,`axles.js: a wheel of ${dir}/${id}.glb stands ${((w.position.y-w.userData.radius)*1000).toFixed(0)} mm off the road`)
 }
 need('models',has(`fleet-lod/${id}.glb`),`fleet-lod/${id}.glb (run scripts/car-lods.mjs)`)
 // driver, Cockpit camera and the impact limit (a quarter of the way from the eyes to the wheel) all read the seat
 const s=seats[id];need('seat',s&&vec(s.helm)&&s.helm.length===5,'seats.js: helm')
 for(const who of ['m','f'])need('seat',s?.[who]&&vec(s[who].hip)&&s[who].feet?.length===5&&(s[who].hip[2]-s.helm[2])>0,`seats.js: the ${who==='m'?'man':'woman'}, in front of the wheel`)
 need('cockpit',s?.cockpit!==false,'seats.js: the Cockpit camera is switched off')
 need('exhaust',exhausts[id]?.tips?.length&&exhausts[id].tips.every(t=>t.length===5&&t.every(num)),'exhausts.js: tips')
 for(const t of exhausts[id]?.tips||[])need('exhaust',Math.abs(t[0])<1.1&&t[1]>.1&&t[1]<1.3&&t[2]>0&&t[2]<length/2+.1,'exhausts.js: a tip outside the car')
 const l=lampmap[id];if(formula)need('lamps',l?.rain?.patches?.length,'lampmap.js: rain light (a Formula car has no other lamp)')
 else need('lamps',l?.tail?.patches?.length&&l.tail.glows?.length,'lampmap.js: tail lights (run scripts/lampmap)'),need('lamps',l?.head?.patches?.length,'lampmap.js: head lights (run scripts/lampmap)')
 need('sound',motor.includes(`\n '${id}':{family:`),'motor.js: voice')
 need('sound',voiceOf(id).family==='electric'||ENGINE[id],'motor.js: ENGINE (pops)')
 need('paint',paintOf(id,defaultPaint(id))&&(isLivery(id)||choices(id).some(c=>c.key==='signature')),'paints.js: signature colour')
 need('paint',!isLivery(id)||!paint||formula,'paints.js: the car can be painted but has no signature')
 need('finish',!finishes[id]||typeof finishes[id]==='object','finishes.js: entry')
 need('credits',source[id]&&credits.includes(source[id]),'credits.html: author, link and licence of the model (and its id in scripts/car-check.mjs)')
 if(miss.length){bad++;console.log('FAIL',id+'\n  '+[...new Set(miss)].join('\n  '))}
}
for(const id in allowed)if(!ids.includes(id)){bad++;console.log('FAIL allowed: no such car',id)}
if(bad)throw Error(`Car check: ${bad} car(s) are not complete. See docs/adding-a-car.md`)
console.log(`Car check passed: ${cars.length} cars have every part (${excused} known exceptions)`)
