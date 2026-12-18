// Kralzfiller Trackday V10 ("2026 Kralzfiller Trackday V10", Dave Love SketchFab, CC BY 4.0): node scripts/trackday.mjs <downloaded glb>
// 1.17 million triangles and 52 materials become one mesh per material for the body, each wheel and the steering wheel.
import {loose,pieces,assemble,lighten,textures,save,box} from './car-build.mjs'
const file=process.argv[2];if(!file)throw Error('node scripts/trackday.mjs <trackday.glb>')
const LENGTH=4.8
// The source paints most parts pure black. Colour, metal, rough: close to the author's look, with something for the light to catch.
const look={
 carbon_ext:[[.021,.022,.024],.3,.36],black_matt:[[.016,.016,.017],.1,.78],black_shiny:[[.019,.019,.021],.2,.42],wing:[[.016,.017,.019],.3,.34],
 alcantara:[[.026,.026,.028],0,.92],carbon_int:[[.02,.021,.023],.2,.5],interior:[[.018,.018,.019],0,.85],pipes:[[.36,.35,.34],.95,.34],metal:[[.2,.2,.21],.9,.4],
 lens:[[.12,.12,.125],.4,.2],steer_grip:[[.03,.03,.032],0,.88],steer_body:[[.022,.022,.024],.2,.55],brake_disc:[[.13,.13,.13],.7,.5],caliper:[[.03,.03,.032],.4,.45],tyre:[[.016,.016,.017],0,.88],rim_dark:[[.03,.03,.032],.7,.45],
 rim:[[.33,.33,.34],1,.3],mirror_glass:[[.1,.11,.12],.9,.12],spring:[[1,.114,0],.35,.34],trackday_head:[[.16,.34,.75],.25,.25],trackday_tail:[[.4,.006,.006],.1,.35],trackday_rain:[[.4,.006,.006],.1,.35],
 wing_text:[[.8,.8,.8],0,.6],screen:[[.008,.009,.012],.1,.15]
}
const same={
 'carbon_ext_ao':'carbon_ext','black_matt':'black_matt','black_shiny':'black_shiny','black1':'black_matt','wiper':'black_matt','Material':'black_matt','paint.005':'wing','paint.006':'wing','body.005':'wing','body.006':'wing','body.007':'wing',
 'alca_int':'alcantara','carbon_int':'carbon_int','interior':'interior','Sm83t0031Mtl':'black_shiny','Aphong3SG1':'black_shiny','silver':'black_shiny','r_glass':'lens','material':'spring','mirror':'mirror_glass',
 'EXT_Calipers':'caliper','EXT_Details_MULTIMAP':'caliper','EXT_Mechanicals_METAL':'metal','EXT_Disc':'brake_disc','EXT_Tyre':'tyre','material_21':'rim','rim_silver':'rim','rim_black':'rim_dark','rim_int':'rim_dark',
 'steer_misc':'steer_body','steer_alca':'steer_grip','steer_metal':'metal','carbon_steer':'steer_body','steer_plastic':'steer_body','material_33':'screen','material_0':'wing_text','lights':'trackday_head'
}
const HELM=/InteriorEmissive_hud|Object00[17]_CSR2|Object002_steer|Object003_steer|Object004_steer|Object006_carbon_steer|STEER_HR/
const WHEEL=/EXT_Disc|^rim_|^material_21|EXT_Tyre/
for(const [dir,hq] of [['fleet',false],['fleet-hq',true]]){
 const s=await pieces(file),{doc,root,list}=s,groups=new Map(),put=(k,q)=>{if(!groups.has(k))groups.set(k,[]);groups.get(k).push(q)},mats=new Map()
 const mat=(name,from)=>{if(!mats.has(name)){const m=from.clone().setName(name),v=look[name]
   if(v){m.setBaseColorFactor([...v[0],1]).setMetallicFactor(v[1]).setRoughnessFactor(v[2]).setEmissiveFactor([0,0,0]).setAlphaMode('OPAQUE');for(const k of ['BaseColor','Normal','MetallicRoughness','Emissive','Occlusion'])m[`set${k}Texture`](null);for(const e of m.listExtensions())m.setExtension(e.extensionName,null)}
   mats.set(name,m)}return mats.get(name)}
 const tyres=list.filter(q=>/EXT_Tyre/.test(q.name)),floor=Math.min(...tyres.map(q=>q.min[1]))
 const corner=q=>tyres.findIndex(t=>Math.sign(t.mid[0])===Math.sign(q.mid[0])&&Math.abs(t.mid[2]-q.mid[2])<.6)
 let a=Infinity,b=-Infinity;for(const q of list){a=Math.min(a,q.min[2]);b=Math.max(b,q.max[2])}
 const unit=(b-a)/LENGTH
 // A stray box with a picture of an engine stands right behind the two exhaust pipes: it is left out, the pipes are real.
 for(const [k,q] of list.entries())if(/^COCKPIT_DAMAGE/.test(q.name))list[k]=loose(doc,q,p=>p.min[2]<a+.6*unit?null:'engine')[0][1]
 // The author's wing lettering is cut through in the middle (Automotive Design Studios): only the whole letters stay, KLZFILLER on the left and K. A. D. S. on the right.
 for(const [k,q] of list.entries())if(/^material_0$/.test(q.name)&&q.max[1]>floor+.9*unit)list[k]=loose(doc,q,p=>p.mid[0]>.5*unit||p.mid[0]<-.44*unit?'whole':null)[0][1]
 for(const q of list){const raw=q.name,base=raw.replace(/\.\d+$/,'')
  // The outer skin of the canopy is fully clear in the source: the inner one is the glass you see.
  if(base==='d_glass')continue
  let name=same[raw]??same[base]??base
  if(/^Material\.00[23]$/.test(raw))name='black_matt'
  if(raw==='Material.001')name='trackday_tail'
  if(base==='r_lights')name=q.max[0]>.5?'trackday_tail':'trackday_rain'
  if(/silver_23_silver/.test(q.path))name='pipes'
  if(raw==='body.004')name='trackday_body'
  if(raw==='paint.004')name='trackday_paint'
  if(base==='Aphong2SG1')name='carbon_weave'
  if(base==='win_int')name='trackday_glass'
  if(base==='CSR2_InteriorA')name='steer_keys'
  if(base==='Material'&&raw==='Material.013')name='badge'
  q.prim.setMaterial(mat(name,q.prim.getMaterial()))
  if(WHEEL.test(raw)){const k=corner(q)
   // The front tyres hover 8 mm in the source: every wheel stands on the same ground.
   const a=q.prim.getAttribute('POSITION'),e=[],d=floor-tyres[k].min[1];if(Math.abs(d)>1e-6)for(let i=0;i<a.getCount();i++){a.getElement(i,e);e[1]+=d;a.setElement(i,e)}
   put('wheel'+k,q)
  }else put(HELM.test(q.path)?'helm':'body',q)
 }
 const glass=mats.get('trackday_glass').setBaseColorFactor([.05,.055,.06,.3]).setMetallicFactor(0).setRoughnessFactor(.04).setAlphaMode('BLEND');for(const e of glass.listExtensions())glass.setExtension(e.extensionName,null)
 for(const n of ['trackday_body','trackday_paint'])mats.get(n).setMetallicFactor(.5).setRoughnessFactor(.31)
 mats.get('steer_keys').setBaseColorFactor([.5,.5,.5,1]).setEmissiveFactor([.6,.6,.6]).listExtensions().forEach(e=>mats.get('steer_keys').setExtension(e.extensionName,null))
 assemble(s,groups)
 // Paint and the lamps keep their shape, the rest may move a little. Far more was spent on hidden rails than on the skin.
 await lighten(doc,unit,(name,n)=>/screen|steer_keys|badge|glass|wing_text/.test(name)?null:/trackday_(tail|rain|head)/.test(name)?(hq?[.6,.0004]:[.3,.001])
  :/trackday_(body|paint)/.test(name)?(hq?[.45,.0004]:[.16,.0016]):/^wheel/.test(name)?(/tyre/.test(name)?null:hq?[.3,.0006]:[.09,.002]):/^helm/.test(name)?(hq?null:[.6,.0005]):hq?[.36,.0007]:[.1,.003])
 await textures(doc,{size:hq?1024:256,ktx2:hq})
 await save(doc,dir,'kralzfiller-gtr')
}
