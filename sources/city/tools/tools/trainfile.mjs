// The trains as the game loads them:   node trainfile.mjs [cars] [pics] [phone]      (nothing given: all)      in: cars/full/train_*, train_s* (trainconv.mjs, SMALL=1 trainconv.mjs)
// out: zone/cars/train_h.car, train_m.car and, for a weak phone, train_h_s.car, train_m_s.car;  one set of pictures for both: train.0.ktx2 (3520, more the encoder does not take), train_d.0.ktx2 (1760), train_s.0.ktx2 (2048), train_sd.0.ktx2 (1024)
import fs from 'node:fs'
import {read,write,four,best,encode} from './fleetfile.mjs'
const IN='D:/Projects/_shibuya/cars/full/',Z=process.env.OUT||'D:/Projects/_shibuya/wt/dist/zone/cars/',what=process.argv.slice(2),all=!what.length,log=(...a)=>console.log(...a)
fs.mkdirSync(Z,{recursive:true})
const car=(id,to)=>{const h=JSON.parse(fs.readFileSync(IN+id+'.json','utf8'));log(to,...write(Z+to+'.car',read(h,fs.readFileSync(IN+id+'.bin')),{picture:true,fine:h.fine,info:h.info}))}
if(all||what.includes('cars'))for(const l of['h','m']){car('train_'+l,'train_'+l);car('train_s'+l,'train_'+l+'_s')}
async function pics(from,to){const t0=Date.now(),[d,w]=await four(IN+from+'_c.png',IN+from+'_a.png'),[o,q]=best(d,w,[255]);fs.writeFileSync(Z+to+'.0.ktx2',o);log(to,w,o.length>>10,'KB apart',q.map(v=>v.toFixed(1)).join('/'),((Date.now()-t0)/1000).toFixed(0)+' s')
 const [e,v]=await four(IN+from+'_d.png',IN+from+'_m.png'),u=encode(e,v,{uastc:true,srgb:false,rdo:2.2}),f=Z+(to==='train'?'train_d':'train_sd')+'.0.ktx2';fs.writeFileSync(f,u);log('surface',v,u.length>>10,'KB',((Date.now()-t0)/1000).toFixed(0)+' s')}
if(all||what.includes('phone'))await pics('train_s','train_s')
if(all||what.includes('pics'))await pics('train','train')
