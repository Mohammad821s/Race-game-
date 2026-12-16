import * as T from 'three'

// One paint = a colour plus a finish. Every finish is the same physical material with other
// numbers, so a colour change never compiles a new shader.
// flop is the second colour that shows where the panel turns away from you.
// The clear coat carries the sharp reflection; metal, flakes and flop live in the base under it.
export const kinds={
 solid:{label:'Solid',metalness:.04,roughness:.46,clearcoat:.85,clearcoatRoughness:.07,flake:0,flop:0},
 metallic:{label:'Metallic',metalness:.56,roughness:.37,clearcoat:.85,clearcoatRoughness:.06,flake:.55,flop:.35},
 pearl:{label:'Pearl',metalness:.38,roughness:.36,clearcoat:.9,clearcoatRoughness:.05,flake:.3,flop:.7},
 candy:{label:'Candy',metalness:.6,roughness:.28,clearcoat:1,clearcoatRoughness:.03,flake:.35,flop:.8},
 satin:{label:'Satin',metalness:.55,roughness:.47,clearcoat:.14,clearcoatRoughness:.45,flake:.15,flop:.2},
 matte:{label:'Matte',metalness:.12,roughness:.74,clearcoat:.02,clearcoatRoughness:.6,flake:0,flop:0}
}
const p=(key,name,kind,color,flop)=>({key,name,kind,color,flop})
export const palette=[
 p('chalk','Chalk White','solid','#dfddd4'),
 p('cement','Cement Grey','solid','#7d8387'),
 p('jet','Jet Black','solid','#0b0c10'),
 p('signal','Signal Red','solid','#bd0f16'),
 p('tangerine','Tangerine','solid','#ef4e08'),
 p('sunflower','Sunflower','solid','#f3ae00'),
 p('lagoon','Lagoon Blue','solid','#0f86bd'),
 p('racing','Racing Green','solid','#0d4029'),

 p('silver','Liquid Silver','metallic','#b9bfc6'),
 p('titanium','Titanium','metallic','#666d77'),
 p('gold','Champagne Gold','metallic','#b08d4a'),
 p('copper','Copper','metallic','#a34d1c'),
 p('olive','Olive','metallic','#5b6236'),
 p('petrol','Petrol','metallic','#0f5d64'),
 p('sapphire','Sapphire','metallic','#184a9c'),

 p('arctic','Arctic Pearl','pearl','#dfe3e8','#8fb4e0'),
 p('emerald','Emerald Shift','pearl','#08654c','#2743b0'),
 p('dusk','Violet Dusk','pearl','#432a86','#c04a80'),
 p('obsidian','Obsidian','pearl','#12141c','#263a78'),

 p('apple','Candy Apple','candy','#b8000f'),
 p('garnet','Garnet','candy','#7c0d26'),
 p('ember','Ember Orange','candy','#e05200'),
 p('cobalt','Candy Cobalt','candy','#0b3ecb'),
 p('orchid','Orchid','candy','#b10b69'),
 p('lime','Absinthe','candy','#6d9d04'),

 p('graphite','Graphite','satin','#454a52'),
 p('dune','Dune','satin','#a8906a'),
 p('navy','Navy','satin','#1e3357'),
 p('stealth','Stealth Black','matte','#1d1f23'),
 p('sage','Sage','matte','#69755f')
]
const s=(name,kind,color,flop)=>p('signature',name,kind,color,flop)
const signatures={
 'mclaren-p1':s('Volcanic Amber','candy','#d06608'),
 'ferrari-laferrari':s('Rosso Fuoco','candy','#bd0a10'),
 'koenigsegg-jesko':s('Nordic Ice','pearl','#dde2e7','#7fa9d6'),
 'porsche-gt3-rs':s('Gecko Green','solid','#3f9d22'),
 'bmw-m4-csl':s('Frozen Slate','satin','#6f7983'),
 'audi-r8':s('Burnt Copper','metallic','#ab531a'),
 'aston-martin-vantage':s('Highland Green','metallic','#0f4f39'),
 'chevrolet-corvette-c8':s('Ember Red','candy','#b30d1b'),
 'ferrari-sf90-xx':s('Giallo Sole','solid','#f1ae00'),
 'ford-mustang-shelby':s('Cobalt Strike','metallic','#1243a6'),
 'mclaren-570s':s('Cerulean','metallic','#1479c6'),
 'mclaren-18-senna':s('Papaya Flame','solid','#f25505'),
 'bugatti-chiron':s('Atlantic Blue','metallic','#1c5aa5'),
 'bmw-g82-m4':s('Neon Violet','pearl','#4c2a9c','#d1488f'),
 'aston-martin-db11':s('Golden Hour','metallic','#a9873a'),
 'bugatti-bolide':s('Electric Azure','candy','#0a66e0'),
 'bugatti-tourbillon':s('Midnight Petrol','pearl','#0a4d60','#3f3fb0'),
 'koenigsegg-one':s('Molten Orange','candy','#d95a00'),
 'pagani-utopia':s('Rose Atelier','pearl','#a58379','#e0b3bb'),
 'lamborghini-v12-vision':s('Verde Bosco','satin','#154d3e'),
 'ferrari-vision-gt':s('Rosso Rubino','candy','#8b0f1f'),
 'dodge-srt-tomahawk':s('Midnight Blue','metallic','#1d3d78'),
 'lamborghini-centenario-roadster':s('Viola Notte','pearl','#3c1583','#b13fb0'),
 'dodge-viper-srt':s('Venom Red','candy','#a80311'),
 'kralzfiller-gtr':s('Chameleon','pearl','#0e6f69','#7d2cab')
}
// These wear what their maker gave them until you pick a colour.
const factoryFirst=new Set(['bugatti-bolide','bugatti-tourbillon','koenigsegg-one','pagani-utopia','lamborghini-v12-vision','lamborghini-centenario-roadster','dodge-viper-srt','kralzfiller-gtr'])
const hasOriginal=new Set([...factoryFirst,'ferrari-vision-gt','dodge-srt-tomahawk'])
const original={key:'original',name:'Original',kind:'factory',color:null}

// Cars without a signature (Formula, 499P, Mission R) only wear their own livery.
export const isLivery=id=>!signatures[id]
export const defaultPaint=id=>isLivery(id)||factoryFirst.has(id)?'original':'signature'
export function choices(id){
 if(isLivery(id))return [{...original,name:'Factory Livery'}]
 const own=hasOriginal.has(id)?[factoryFirst.has(id)?original:null,signatures[id],factoryFirst.has(id)?null:original].filter(Boolean):[signatures[id]]
 return [...own,...palette]
}
export const paintOf=(id,key)=>choices(id).find(c=>c.key===key)||choices(id).find(c=>c.key===defaultPaint(id))
// Garages saved before v16.19 hold list positions instead of names.
const before=['','copper','garnet','olive','petrol','sapphire','titanium','obsidian','gold']
export function readPaint(id,value,version){
 if(typeof value==='string')return paintOf(id,value).key
 if(value===9)return paintOf(id,'signature').key
 if(before[value])return paintOf(id,before[value]).key
 return version===2&&hasOriginal.has(id)?'original':defaultPaint(id)
}

const deep=new T.Color()
// The second colour: given for pearls, a darker shade of itself for the rest.
function flopOf(paint,color){
 if(paint.flop)return deep.set(paint.flop)
 deep.copy(color);const top=Math.max(deep.r,deep.g,deep.b,1e-3)
 // Deeper tint: channels under the strongest one fall faster.
 return deep.setRGB(...[deep.r,deep.g,deep.b].map(c=>c*Math.pow(c/top,.35)*.36))
}
export function coat(side=T.FrontSide){
 const m=new T.MeshPhysicalMaterial({side,clearcoat:1})
 const u=m.userData.coat={coatFlop:{value:new T.Color()},coatMix:{value:0},coatFlake:{value:0}}
 m.customProgramCacheKey=()=>'car-coat'
 m.onBeforeCompile=shader=>{
  Object.assign(shader.uniforms,u)
  shader.vertexShader='varying vec3 vCoat;\n'+shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
   vCoat=position*length(modelMatrix[0].xyz);`)
  shader.fragmentShader=`varying vec3 vCoat;uniform vec3 coatFlop;uniform float coatMix,coatFlake;
  vec3 flakeAt(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.xxy+p.yxx)*p.zyx)-.5;}
  `+shader.fragmentShader.replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
   {
    float turned=1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.);
    diffuseColor.rgb=mix(diffuseColor.rgb,coatFlop,coatMix*smoothstep(.12,.95,turned));
    // Flakes are never smaller than a pixel, and melt into the base before they could flicker.
    float px=max(length(dFdx(vCoat)),length(dFdy(vCoat)));
    float cell=exp2(ceil(log2(max(px*1.2,.0015))));
    normal=normalize(normal+flakeAt(floor(vCoat/cell)+64.)*coatFlake*.17*(1.-smoothstep(.004,.016,px)));
   }`)
 }
 return m
}
export function applyPaint(m,paint){
 const k=kinds[paint.kind]||kinds.satin,u=m.userData.coat
 m.color.set(paint.color)
 m.metalness=k.metalness;m.roughness=k.roughness;m.clearcoat=k.clearcoat;m.clearcoatRoughness=k.clearcoatRoughness
 u.coatMix.value=k.flop;u.coatFlake.value=k.flake
 u.coatFlop.value.copy(flopOf(paint,m.color))
}
// A swatch that shows the finish, not only the colour.
export function swatch(paint){
 if(!paint.color)return 'conic-gradient(from 210deg,#d7dbe0,#23262d 30%,#8d949d 52%,#15171c 74%,#d7dbe0)'
 const c=paint.color,k=paint.kind
 const mix=(a,w)=>`color-mix(in oklab,${c},${a} ${w}%)`
 if(k==='solid')return `radial-gradient(circle at 32% 24%,${mix('white',62)} 0 5%,transparent 17%),${c}`
 if(k==='matte')return `linear-gradient(160deg,${mix('white',9)},${mix('black',14)})`
 if(k==='satin')return `linear-gradient(150deg,${mix('white',30)},${c} 45%,${mix('black',26)})`
 if(k==='pearl')return `radial-gradient(circle at 34% 26%,${mix('white',55)} 0 4%,transparent 24%),radial-gradient(circle at 42% 38%,${c} 30%,${paint.flop} 92%)`
 if(k==='candy')return `radial-gradient(circle at 32% 24%,#fffc 0 4%,transparent 15%),radial-gradient(circle at 40% 36%,${mix('white',18)},${c} 38%,${mix('black',62)} 96%)`
 return `radial-gradient(circle at 32% 24%,#fffb 0 4%,transparent 16%),linear-gradient(140deg,${mix('white',44)},${c} 42%,${mix('black',40)} 82%,${mix('white',12)})`
}
