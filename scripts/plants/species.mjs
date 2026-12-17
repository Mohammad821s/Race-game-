// The plants of the game and how each scan is turned into a light model. Sources and licences: dist/credits.html.
const palm={mode:'palm',wood:'trunk|crown|lf cut|lf_cut|dead stk|dead_stk|dac_dead',skip:'fruit_0[34]$',trunk:700,trunkFar:160,pictures:4}
const oak={wood:'bark|twig_01|br_cut',skip:'twig_02',trunk:2400,trunkFar:420,balls:560,ragged:.5}
const poplar={wood:'bark|br_cut',skip:'twig|lf_stk|dead_br',trunk:1900,trunkFar:350,balls:520}
const spruce={wood:'bark|trunk_cut',skip:'brch_dead|branch$|_brch$|brch_cut|dying|fol_1_dead',trunk:260,trunkFar:60,balls:760,ballsFar:170,core:.1,puff:1.05,ragged:.45}
const chestnut={wood:'branch|bough|trunk',skip:'stalk|twig',trunk:1700,trunkFar:320,balls:480}
const citrus={wood:'bark',skip:'stalk|stk|twig',trunk:900,trunkFar:180,balls:420,ship:768}
const more={
 // Oaks, green and in autumn (PlantCatalog, CC BY 4.0)
 oak_big:{file:'sf/oak62.glb',...oak,sink:0.5},oak:{file:'sf/oak94.glb',...oak,sink:0.6},oak_rust:{file:'sf/oak22.glb',...oak,sink:0.35},oak_red:{file:'sf/oak36.glb',...oak,sink:0.28,balls:420},oak_orange:{file:'sf/oak6.glb',...oak,sink:0.32,balls:420},
 // Poplars (PlantCatalog, CC BY 4.0)
 lombardy:{file:'sf/lombardy17.glb',...poplar,sink:0.42,trunk:1200},lombardy_gold:{file:'sf/lombardy6.glb',...poplar,sink:0.13,trunk:1200,balls:420},poplar_b:{file:'sf/poplar83.glb',...poplar,sink:0.6},poplar_gold:{file:'sf/poplar88.glb',...poplar,sink:0.6},
 // Conifers (PlantCatalog, CC BY 4.0)
 spruce_a:{file:'sf/spruce3.glb',...spruce},spruce_b:{file:'sf/spruce8.glb',...spruce},spruce_c:{file:'sf/spruce4.glb',...spruce},spruce_old:{file:'sf/spruce27.glb',...spruce,balls:640},blue_spruce:{file:'sf/bluespruce8.glb',...spruce},
 // Chestnuts, willow, tamarisks (PlantCatalog, CC BY 4.0)
 chestnut:{file:'sf/chestnut2.glb',...chestnut,bloom:'flw'},chestnut_b:{file:'sf/chestnut17.glb',...chestnut},buckeye:{file:'sf/dwarfchest3.glb',...chestnut,bloom:'flw',trunk:900,balls:300},
 willow:{file:'sf/willow9.glb',wood:'bark|br_cut',skip:'twig',trunk:1500,trunkFar:300,balls:480},
 tamarisk:{file:'sf/tamarisk9.glb',wood:'bark',bloom:'bloom',trunk:1300,trunkFar:260,balls:420},tamarisk_b:{file:'sf/tamarisk14.glb',wood:'bark',trunk:1300,trunkFar:260,balls:420},
 // Orchard (PlantCatalog, CC BY 4.0)
 lemon:{file:'sf/lemon19.glb',...citrus,bloom:'Lemon_'},orange:{file:'sf/orange7.glb',...citrus,bloom:'Orange_|flower$'},
 // Cherries (RosticOstafi, thejogoss9) and olive (Valery.Li), CC BY 4.0
 sakura:{file:'sf/sakurar.glb',wood:'bark',barkTint:.42,trunk:2400,trunkFar:420,balls:520},sakura_weep:{file:'sf/sakuraweep.glb',wood:'bark',barkTint:.5,trunk:2400,trunkFar:420,balls:640,puff:1.35},sakura_round:{file:'sf/sakurat.glb',wood:'bark',trunk:2000,trunkFar:420,balls:420},
 olive:{file:'sf/olive-af.glb',wood:'Bark$',skip:'Cap|Nodules',trunk:2200,trunkFar:420,balls:560},
 // Desert fan palms (PlantCatalog, CC BY 4.0)
 fan_palm:{file:'sf/calfan20.glb',...palm,wood:'trunk|crownshaft|cut_stalk',stalk:'leaf_stalk',skip:'stalk_cap',trunk:900,heart:.7},fan_palm_b:{file:'sf/calfan22.glb',...palm,wood:'trunk|crownshaft|cut_stalk',stalk:'leaf_stalk',skip:'stalk_cap',trunk:900,heart:.5},
 // Low plants (PlantCatalog, CC BY 4.0)
 cactus:{file:'sf/fig4.glb',wood:'paddle',skip:'Needle|fruit',trunk:1200,trunkFar:560,error:.02,ship:64},cactus_big:{file:'sf/fig41.glb',wood:'paddle',skip:'Needle|fruit',trunk:1500,trunkFar:760,error:.02,ship:64},
 fringe_green:{file:'sf/fringe10.glb',wood:'bark',skip:'twig',trunk:240,trunkFar:60,balls:190,ballsFar:44,ship:512},
 fern:{file:'sf/fern6.glb',mode:'slab',cards:4,slab:.6,lying:.35,ship:768,skip:'scale|trunk'},lupine:{file:'sf/lupine2.glb',mode:'slab',cards:4,slab:.6,lying:.3,ship:768}
}
export const species={
 // Date palms (PlantCatalog, CC BY 4.0)
 date_tall:{file:'sf/date16.glb',...palm,stalk:'dac_stk',sink:.2},
 date_fruit:{file:'sf/date13.glb',...palm,skip:'fruit_stalk',fruit:'palm_fruit',wood:'trunk|crown',stalk:'dac_stk',sink:.2},
 date_lean:{file:'sf/date21.glb',...palm,stalk:'dac_stk|dac_dead_stk_2',wood:'trunk|crown',skip:'dead_stk_1|lf_cut_0[14]|stalk',fruit:'palm_fruit',pictures:6,sink:.25},
 canary:{file:'sf/canary31.glb',...palm,wood:'crownshaft|trunk|lf_cut|dead_stk',stalk:'leaf_stk',trunk:500,heart:.1},
 // Flame trees (PlantCatalog, CC BY 4.0)
 flame:{file:'sf/poinciana16.glb',bloom:'flower',wood:'trunk',trunk:2200,trunkFar:350,balls:420},
 flame_green:{file:'sf/poinciana29.glb',wood:'trunk',trunk:2400,trunkFar:400,balls:460},
 // Poly Haven, CC0
 jacaranda:{file:'ph/jacaranda_tree/jacaranda_tree_2k.gltf',wood:'trunk',trunk:2000,trunkFar:400,balls:620,puff:.95,ragged:.45},
 carob:{file:'ph/island_tree_02/island_tree_02_2k.gltf',wood:'^island_tree_02$',trunk:1500,trunkFar:350,balls:420},
 ...more,
 // Bushes (PlantCatalog, CC BY 4.0)
 ixora:{file:'sf/ixora3.glb',bloom:'flower|tube',balls:120,ballsFar:30,ship:512,cards:3},
 hibiscus:{file:'sf/hibiscus5.glb',bloom:'petal|genitals|style',wood:'bark',trunk:260,trunkFar:60,balls:170,ballsFar:40,ship:512},
 fan_low:{file:'sf/medfan21.glb',mode:'slab',cards:4,slab:.6,lying:false,ship:768,skip:'spine'},
 yucca:{file:'sf/yucca6.glb',mode:'slab',cards:4,slab:.5,lying:.35,ship:768},
 // Ground (Poly Haven, CC0)
 grass:{file:'ph/grass_medium_01/grass_medium_01_2k.gltf',mode:'slab',pick:'mid|large|small',patch:{n:60,radius:.62,size:[1,1.5]},lying:false,ship:512},
 gazania:{file:'ph/flower_gazania/flower_gazania_2k.gltf',mode:'slab',patch:{n:26,radius:.55,size:[1.1,1.7]},lying:.45,ship:512},
 sorrel:{file:'ph/shrub_sorrel_01/shrub_sorrel_01_2k.gltf',mode:'slab',patch:{n:120,radius:.5,size:[2.2,3.4]},lying:.5,ship:512},
 meadow:{file:'ph/shrub_01/shrub_01_2k.gltf',mode:'slab',patch:{n:7,radius:.4,size:[.9,1.3]},lying:false,ship:512}
}
