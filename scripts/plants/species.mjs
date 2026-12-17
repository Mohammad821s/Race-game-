// The plants of the game and how each scan is turned into a light model. Sources and licences: dist/credits.html.
const palm={mode:'palm',wood:'trunk|crown|lf cut|lf_cut|dead stk|dead_stk|dac_dead',skip:'fruit_0[34]$',trunk:700,trunkFar:160,pictures:4}
export const species={
 // Date palms (PlantCatalog, CC BY 4.0)
 date_tall:{file:'sf/date16.glb',...palm,stalk:'dac_stk',sink:.2},
 date_fruit:{file:'sf/date13.glb',...palm,skip:'fruit_stalk',fruit:'palm_fruit',wood:'trunk|crown',stalk:'dac_stk',sink:.2},
 date_lean:{file:'sf/date21.glb',...palm,stalk:'dac_stk|dac_dead_stk_2',wood:'trunk|crown',skip:'dead_stk_1|lf_cut_0[14]|stalk',fruit:'palm_fruit',pictures:6,sink:.25},
 canary:{file:'sf/canary31.glb',...palm,wood:'crownshaft|trunk|lf_cut|dead_stk',stalk:'leaf_stk',trunk:500,heart:.1},
 fan_tall:{file:'sf/mexfan10.glb',wood:'trunk|crownshaft|cut_stalk',skip:'spines|fur',trunk:700,trunkFar:200,balls:95,ballsFar:34,grid:3,reach:1.5,sink:.4,core:.4},
 // Flame trees (PlantCatalog, CC BY 4.0)
 flame:{file:'sf/poinciana16.glb',bloom:'flower',wood:'trunk',trunk:2200,trunkFar:350,balls:420},
 flame_green:{file:'sf/poinciana29.glb',wood:'trunk',trunk:2400,trunkFar:400,balls:460},
 // Poly Haven, CC0
 jacaranda:{file:'ph/jacaranda_tree/jacaranda_tree_2k.gltf',wood:'trunk',trunk:2000,trunkFar:400,balls:620,puff:.95,ragged:.45},
 carob:{file:'ph/island_tree_02/island_tree_02_2k.gltf',wood:'^island_tree_02$',trunk:1500,trunkFar:350,balls:420},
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
