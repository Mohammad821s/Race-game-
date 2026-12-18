// Koenigsegg One Pro (Allay Design): node scripts/one-pro.mjs <downloaded glb>. Licence note: "Sources by feature" in CHANGELOG.md.
// The source has thirteen meshes with everything baked into textures; wheels, steering wheel, glass and lamps are cut out by their loose parts.
import {loose,pieces,assemble,lighten,textures,save,sharp} from './car-build.mjs'
const file=process.argv[2];if(!file)throw Error('node scripts/one-pro.mjs <one-pro.glb>')
const LENGTH=4.5
// How far a texel of the body texture is from the plain paint: stripes, carbon and lettering become an own layer, so the garage can repaint the body.
async function livery(image){
 const {data,info:{width:w,height:h}}=await sharp(Buffer.from(image)).ensureAlpha().raw().toBuffer({resolveWithObject:true}),n=w*h
 const plain=data.slice(0,0),at=[0,0,0];{const c=new Map();for(let i=0;i<n;i+=7){const k=data[i*4]<<16|data[i*4+1]<<8|data[i*4+2];c.set(k,(c.get(k)||0)+1)}const k=[...c].sort((a,b)=>b[1]-a[1])[0][0];at[0]=k>>16;at[1]=k>>8&255;at[2]=k&255}
 const alpha=new Uint8Array(n);for(let i=0;i<n;i++){const d=Math.hypot(data[i*4]-at[0],data[i*4+1]-at[1],data[i*4+2]-at[2]);alpha[i]=Math.max(0,Math.min(255,(d-10)*9))}
 // Colours bleed outwards under the clear part, so no grey line shows at the edge.
 let solid=Uint8Array.from(alpha,a=>a>200?1:0);for(let pass=0;pass<6;pass++){const next=solid.slice();for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){const i=y*w+x;if(solid[i])continue;let s=[0,0,0],k=0;for(const j of [i-1,i+1,i-w,i+w,i-w-1,i-w+1,i+w-1,i+w+1])if(solid[j]){for(let c=0;c<3;c++)s[c]+=data[j*4+c];k++}if(k){for(let c=0;c<3;c++)data[i*4+c]=s[c]/k;next[i]=1}}solid=next}
 for(let i=0;i<n;i++)data[i*4+3]=alpha[i]
 return {png:await sharp(data,{raw:{width:w,height:h,channels:4}}).png().toBuffer(),alpha,w,h,at}
}
const none=m=>{for(const k of ['BaseColor','Normal','MetallicRoughness','Emissive','Occlusion'])m[`set${k}Texture`](null);for(const e of m.listExtensions())m.setExtension(e.extensionName,null);return m.setEmissiveFactor([0,0,0])}
for(const [dir,hq] of [['fleet',false],['fleet-hq',true]]){
 const s=await pieces(file),{doc,list}=s,groups=new Map(),put=(k,q)=>{if(!groups.has(k))groups.set(k,[]);groups.get(k).push(q)}
 let a=9e9,b=-9e9,f=9e9,l=9e9,r=-9e9;for(const q of list){a=Math.min(a,q.min[2]);b=Math.max(b,q.max[2]);f=Math.min(f,q.min[1]);l=Math.min(l,q.min[0]);r=Math.max(r,q.max[0])}
 const unit=(b-a)/LENGTH,cz=(a+b)/2,cx=(l+r)/2
 // a loose part in the car space of the game: metres, left -x, forward -z
 const car=p=>({x0:-(p.max[0]-cx)/unit,x1:-(p.min[0]-cx)/unit,y0:(p.min[1]-f)/unit,y1:(p.max[1]-f)/unit,z0:-(p.max[2]-cz)/unit,z1:-(p.min[2]-cz)/unit,x:-(p.mid[0]-cx)/unit,y:(p.mid[1]-f)/unit,z:-(p.mid[2]-cz)/unit})
 const source=new Map(list.map(q=>[q.name,q.prim.getMaterial()])),mats=new Map()
 const mat=(name,from,set)=>{if(!mats.has(name)){const m=source.get(from).clone().setName(name).setAlphaMode('OPAQUE').setDoubleSided(true);set?.(m);mats.set(name,m)}return mats.get(name)}
 const split=(q,pick,put1)=>{for(const [label,part] of loose(doc,q,p=>pick(car(p))))put1(label,part)}
 const wheels=[[-1,-1.275,.32],[-1,1.48,.35],[1,-1.275,.32],[1,1.48,.35]],corner=c=>wheels.findIndex(w=>Math.sign(c.x)===w[0]&&Math.abs(c.z-w[1])<.45)
 const alphaOf=new Map()
 for(const q of list){const n=q.name,add=(group,name,part,set)=>{part.prim.setMaterial(mat(name,n,set));put(group,part)}
  if(n==='KOP_Body_Shd'){
   const image=await livery(q.prim.getMaterial().getBaseColorTexture().getImage()),uv=q.prim.getAttribute('TEXCOORD_0'),pos=q.prim.getAttribute('POSITION'),nor=q.prim.getAttribute('NORMAL'),ix=q.prim.getIndices().getArray(),keep=[],e=[]
   for(let i=0;i<ix.length;i+=3){let u0=9,u1=-9,v0=9,v1=-9;for(let j=0;j<3;j++){uv.getElement(ix[i+j],e);u0=Math.min(u0,e[0]);u1=Math.max(u1,e[0]);v0=Math.min(v0,e[1]);v1=Math.max(v1,e[1])}
    let hit=false;for(let y=Math.floor(v0*image.h)-1;y<=v1*image.h+1&&!hit;y++)for(let x=Math.floor(u0*image.w)-1;x<=u1*image.w+1;x++)if(image.alpha[((y%image.h+image.h)%image.h)*image.w+(x%image.w+image.w)%image.w]>110){hit=true;break}
    if(hit)keep.push(ix[i],ix[i+1],ix[i+2])}
   const layer=q.prim.clone();for(const k of layer.listSemantics())layer.setAttribute(k,layer.getAttribute(k).clone())
   layer.setIndices(q.prim.getIndices().clone().setArray(new Uint32Array(keep)))
   const P=layer.getAttribute('POSITION'),N=[];for(let i=0;i<P.getCount();i++){P.getElement(i,e);nor.getElement(i,N);P.setElement(i,e.map((v,k)=>v+N[k]*.0012*unit))}
   const tex=doc.createTexture('one_livery').setImage(new Uint8Array(image.png)).setMimeType('image/png')
   add('body','one_paint',q,m=>{const c=image.at.map(v=>((v/255+.055)/1.055)**2.4);m.setBaseColorTexture(null).setBaseColorFactor([...c,1]).setMetallicRoughnessTexture(null).setMetallicFactor(.1).setRoughnessFactor(.3)})
   add('body','one_livery',{...q,prim:layer},m=>m.setBaseColorTexture(tex).setAlphaMode('MASK').setAlphaCutoff(.5).setNormalTexture(null).setDoubleSided(false))
   continue
  }
  if(n==='KOP_Tyre_Shd'||n==='KOP_Rims_Shd'){split(q,c=>corner(c),(k,p)=>add('wheel'+k,n==='KOP_Tyre_Shd'?'tyre':'rim',p));continue}
  if(n==='KOP_DiskBrake_Shd'){split(q,c=>{const k=corner(c),w=wheels[k];return Math.hypot(c.z-w[1],c.y-w[2])<.05?'wheel'+k:'body'},(k,p)=>add(k,'brake',p));continue}
  const inWheel=c=>c.x0>-.54&&c.x1<-.1&&c.y0>.44&&c.y1<.85&&c.z0>-.44&&c.z1<-.28
  split(q,c=>{
   if(inWheel(c))return 'helm'
   if(n==='KOP_Cockpit_Shd'){
    if((c.z1<-1.6&&Math.abs(c.x)>.45))return 'lens'
    if(c.z0>1.8&&c.y>.6&&Math.abs(c.x)>.45)return 'taillens'
    if(c.z0>1.9&&c.y<.4&&Math.abs(c.x)>.65)return 'tail'
    if((c.x1-c.x0>1.4&&c.y0>.65&&c.z0<-1.2&&c.z1>-.3)||(c.y0>.72&&c.z0>-.45&&c.z1<.5&&Math.abs(c.x)>.6&&c.z1-c.z0>.8)||(Math.abs(c.x)<.02&&c.z0>.8&&c.z1<1.1&&c.y0>.7))return 'glass'
   }
   if(n==='KOP_Steel_Shd'&&c.z0>1.84&&c.z1<2.01&&c.y0>.655&&c.y1<.685&&c.x1-c.x0<.256)return 'strip'
   if(n==='KOP_Emissive_Shd'){if(c.z<-1.5)return 'head';if(c.z>1.7)return 'tail';return 'screen'}
   return 'body'
  },(k,p)=>{
   const base=n.replace(/^KOP_|_Shd$/g,'')
   if(k==='glass')add('body','one_glass',p,m=>none(m).setBaseColorFactor([.03,.035,.04,.3]).setMetallicFactor(0).setRoughnessFactor(.04).setAlphaMode('BLEND').setDoubleSided(false))
   else if(k==='lens')add('body','one_lens',p,m=>none(m).setBaseColorFactor([.5,.55,.6,.12]).setMetallicFactor(0).setRoughnessFactor(.04).setAlphaMode('BLEND'))
   else if(k==='taillens')add('body','one_taillens',p,m=>m.setNormalTexture(null).setMetallicRoughnessTexture(null).setMetallicFactor(0).setRoughnessFactor(.08).setAlphaMode('BLEND')) // its red ring is in the texture
   else if(k==='strip')add('body','one_strip',p,m=>none(m).setBaseColorFactor([.03,.03,.032,1]).setMetallicFactor(.3).setRoughnessFactor(.3))
   else if(k==='head')add('body','one_head',p,m=>none(m).setBaseColorFactor([.72,.75,.8,1]).setMetallicFactor(.1).setRoughnessFactor(.25))
   else if(k==='tail')add('body','one_tail',p,m=>none(m).setBaseColorFactor([.5,.006,.006,1]).setMetallicFactor(.1).setRoughnessFactor(.3))
   else add(k==='helm'?'helm':'body',base==='Emissive'?'one_screen':base,p,m=>{if(base==='OutCarbonFiber')m.setAlphaMode('MASK').setAlphaCutoff(.5);if(base==='Steel'){m.setEmissiveFactor([0,0,0]).setEmissiveTexture(null)}})
  })
 }
 // Every material reads only what it needs: flat normal maps on the standard model go away.
 for(const [n,m] of mats){m.setOcclusionTexture(null);if(!hq&&!/Seats|tyre|InCarbonFiber|OutCarbonFiber/.test(n))m.setNormalTexture(null);const c=m.getExtension('KHR_materials_clearcoat');if(c&&n!=='one_paint')m.setExtension('KHR_materials_clearcoat',null)
  if(/^brake$|Grills|Steel|^tyre$/.test(n))m.setNormalTexture(null)}
 assemble(s,groups)
 await lighten(doc,unit,(name,n)=>/glass|lens|screen|strip/.test(name)?null:/brake/.test(name)?(hq?[.14,.002]:[.035,.006]):/one_(head|tail)$/.test(name)?(hq?null:[.6,.001])
  :/one_(paint|livery)/.test(name)?(hq?null:[.5,.0012]):/tyre/.test(name)?(hq?[.6,.001]:[.25,.003]):/rim/.test(name)?(hq?[.7,.0006]:[.3,.002]):/^helm/.test(name)?(hq?null:[.7,.0008]):/Steel/.test(name)?(hq?[.45,.001]:[.16,.003]):hq?[.7,.0007]:[.3,.002])
 const fine={one_livery:1024};await textures(doc,{size:hq?1024:512,ktx2:hq,sizes:fine})
 await save(doc,dir,'koenigsegg-one')
}
