// The buildings of the game and what is kept of each source model. Sources and licences: dist/credits.html.
// walls: which materials keep their picture, and its name in dist/city/walls. Everything else becomes one plain colour.
// panes: where the windows are in such a picture, so they light up at night: [rule, limit, ...rectangles from 0 to 1, top left first].
// turn: degrees, so that the front looks to +z. clip: [x from, x to, z from, z to] of the source. house: lit like a home, not like an office.
const all=[0,0,1,1]
export const panes={
 millennium:['dark',.2,all],paramount:['dark',.2,all],west19:['dark',.2,all],
 jp_parts:['all',0,[.01,.42,.22,.84],[.28,.44,.43,.8],[.49,.6,.99,.84]],jp_shira_2:['light',.6,all],jp_shira_3:['light',.6,all],
 chalet:['light',.5,[.25,.5,.33,.56],[.15,.56,.2,.6],[.25,.64,.32,.73],[.4,.42,.48,.48],[.81,.57,.9,.64],[.81,.77,.9,.83],[.54,.85,.61,.92],[.34,.76,.39,.82],[.32,.83,.37,.89],[.72,.86,.77,.9],[.78,.34,.83,.39]],
 snowcabin:['dark',.035,[.1,.9,.16,.95],[.39,0,.44,.05],[.92,.01,.97,.05],[.91,.73,.96,.78],[.92,.81,.98,.86],[.92,.51,.98,.57],[.13,.71,.18,.76],[.79,.46,.83,.5],[.83,.64,.87,.69],[.91,.9,.97,.95]],
 farmhouse:['dark',.06,[.32,.22,.35,.28],[.45,.22,.48,.28],[.38,.31,.42,.36],[.36,.46,.62,.6]],
 usahouse:['dark',.13,[.63,.04,.69,.09],[.56,.1,.6,.18],[.71,.1,.76,.18],[.72,.22,.77,.31],[.73,.84,.78,.93],[.8,.03,.88,.11]],
 villa_it:['dark',.02,[.05,.42,.5,.9],[.57,.64,.87,.72]],kruglov:['dark',.05,[.06,.22,.19,.46],[.06,.63,.19,.87],[.53,.48,.87,.75],[.53,.77,.74,.99]],
 medieval3:['blue',0,all],medieval4:['blue',0,all],tudor_window:['all',0,[.1,.42,.4,.9],[.59,.42,.88,.9]],tudor_lead:['all',0,all],
 medhome_window:['dark',.02,all],desert_window:['dark',.02,[.4,.24,.62,.72]],arab4:['light',.5,all],arab5:['light',.5,all],arab6:['light',.5,all]
}
const arab={house:true,near:4000,light:900,rough:.9}
export const houses={
 millennium:{file:'sf/millennium.glb',height:118,walls:{'.':'millennium'},smooth:true,near:12000},
 paramount:{file:'sf/paramount.glb',height:124,walls:{'Material_7$':'paramount'},glass:'Material_[126]$',drop:'Material_4$',near:14000},
 isosceles:{file:'sf/isosceles.glb',height:121,base:18,drop:'stairs|road|site|foundation|structure|material_0',glass:'glaze',recolour:{floors:[.42,.41,.4],walls:[.3,.31,.33],glaze:[.07,.12,.17]}},
 vertascan:{file:'sf/vertascan.glb',height:138,drop:'ROAD|SITE|GRASS',glass:'glass',recolour:{glass:[.05,.1,.12],mullions:[.34,.34,.33],base_material1:[.2,.2,.21]},near:16000,light:8000},
 waves:{file:'sf/waves.glb',height:78,glass:'Window',recolour:{Window:[.04,.06,.08],White:[.8,.78,.74]},smooth:true},
 resid_a:{file:'sf/resid-a.glb',height:48,drop:'Sumele|auto_20',glass:'auto_(14|18|21|23)$',recolour:{'auto_(14|18|21|23)$':[.06,.09,.12],'auto_19$':[.05,.05,.055],'auto_13|auto_16':[.82,.8,.77]},near:14000},
 tower_b:{file:'sf/tower-b.glb',height:56,dropNode:'^(Box02[0-4]|Box00|Plane)',glass:'02_-_Default',recolour:{'02_-':[.07,.12,.17]},near:14000},
 resid_b:{file:'sf/resid-b.glb',height:30,drop:'nardeh_',glass:'wall_dor|window|Material_80',recolour:{'wall_dor|window':[.06,.1,.14]},near:16000},
 west19:{file:'sf/west19.glb',height:27,walls:{'.':'west19'}},
 hilton:{file:'sf/hilton.glb',height:60,drop:'sign|logo|material_14',glass:'glass|material_7$',recolour:{glass:[.05,.16,.28]}},
 sayat:{file:'sf/sayat.glb',height:80,drop:'party',glass:'glass|ribbon|shop'},
 glass_a:{file:'sf/glass-a.glb',height:24,drop:'stair|rail|support|suport|interior|door',glass:'glass',recolour:{glass:[.07,.12,.15],mullion:[.12,.12,.13],composite:[.55,.5,.44]}},
 // Red Canyon
 desert_inn:{file:'sf/desert2.glb',height:12,walls:{Brick1:'desert_plaster',Brick2:'desert_brick',Window:'desert_window',Dach:'desert_cloth'},...arab},
 desert_yard:{file:'sf/desert1.glb',height:6.5,recolour:{'lambert(15|2)$':[.46,.27,.14],lambert10:[.1,.12,.07]},...arab},
 desert_dome:{file:'sf/arab1.glb',height:8.5,recolour:{'.':[.52,.34,.2]},...arab},
 desert_a:{file:'sf/arab4.glb',height:6.5,walls:{'.':'arab4'},...arab},
 desert_b:{file:'sf/arab5.glb',height:11,walls:{'.':'arab5'},...arab},
 desert_c:{file:'sf/arab6.glb',height:6,walls:{'.':'arab6'},...arab},
 // Sakura Pass
 jp_house:{file:'sf/jp-house.glb',height:9.5,house:true,drop:'Decals|Pipes',walls:{'RidgeEnds|Windows|FrontDoor':'jp_parts','WoodPlanks|Ridges_|WindowFrame':'jp_wood',Rooftop:'jp_roof',WoodenWall:'jp_boards'},near:5000,light:1200},
 jp_farm:{file:'sf/jp-shira.glb',height:13,turn:90,house:true,drop:'Details',walls:{House_1_1:'jp_shira_1',House_1_2:'jp_shira_2',House_1_3:'jp_shira_3'},near:8000,light:2000},
 // Azure Coast and Brianza
 villa_a:{file:'sf/villa-a.glb',height:9,house:true,drop:'11interior|19fire|04shen|18baroon|17rail|15nama|16frame|02wall|21grass|01base$',glass:'10interior|05choob',recolour:{'10interior|05choob':[.06,.13,.17]},near:6000,light:1500},
 villa_b:{file:'sf/villa-b.glb',height:8.6,base:0,house:true,drop:'Material_(14|33|7|23|3|10)$',glass:'glass|Material_17',walls:{'Material_26$':'stone_wall'},recolour:{'glass|Material_17':[.05,.1,.14]},near:9000,light:2200},
 villa_c:{file:'sf/villa-c.glb',height:9,house:true,drop:'Material_(249|247|11|4|13|245|243|2)$',clip:[-7,8,-11,7],glass:'Material_6$',recolour:{'Material_6$':[.06,.13,.18]},near:6000,light:1500},
 medhome:{file:'sf/medhome.glb',height:10,house:true,drop:'edge_|material_[2678]$|^material$',walls:{'material_3$':'travertine','material_1$':'medhome_window'},glass:'Translucent',recolour:{Translucent:[.05,.07,.08],Carpet:[.2,.14,.1]},near:12000,error:.002,light:1600},
 villa_it:{file:'sf/villa-it.glb',height:13,house:true,drop:'garden|water',walls:{house:'villa_it'},near:9000,light:2200},
 kruglov:{file:'sf/kruglov.glb',height:12.5,house:true,walls:{main:'kruglov'},near:9000,light:2200},
 // Maple Run
 log_home:{file:'sf/logcabin.glb',height:9.5,house:true,drop:'porch_light|Shtora|nail|Moss|paper|door_wframe|pebbles|floor|^Wood.001',glass:'Glass',walls:{'^Logs.001|Logs_big':'logs',roof:'shingles',stone_walls:'field_stone'},recolour:{Glass:[.06,.07,.08],'frame|patio':[.07,.035,.02]},near:9000,light:2200,error:.02},
 log_hut:{file:'sf/logcabin2.glb',height:5.6,house:true,glass:'Glass',walls:{'Wood1|WoodEnds':'planks','Wood2|Elements':'grey_planks',Roof:'slate'},recolour:{Glass:[.07,.08,.09]},near:4000,light:900},
 usahouse:{file:'sf/usahouse.glb',height:12,house:true,walls:{'.':'usahouse'},near:12000,light:9000,error:.004,loose:.006},
 farmhouse:{file:'sf/farmhouse.glb',height:10.5,house:true,clip:[-6,6,-99,99],walls:{'.':'farmhouse'},near:3000,light:1200},
 victorian:{file:'sf/victorian.glb',height:18,house:true,drop:'inside|brass|lantern|gutters|ceil|adobe|metal',glass:'glasses|leadwin',walls:{outerwalls:'green_boards',chimney:'brick'},recolour:{roofing:[.045,.045,.05],'glasses|leadwin':[.06,.07,.09],'porch_pil':[.7,.67,.62]},near:12000,light:3000,error:.03},
 // Glacier Peak
 chalet:{file:'sf/chalet.glb',height:10.5,house:true,walls:{'.':'chalet'},near:2200,light:900},
 snow_cabin:{file:'sf/snowcabin.glb',height:8.5,house:true,walls:{'.':'snowcabin'},near:6000,light:1500},
 snow_hut:{file:'sf/snowhut.glb',height:6.6,house:true,glass:'Glass',walls:{mLogSide:'snow_logs'},recolour:{mSnow:[.82,.85,.9],Glass:[.08,.07,.06]},near:5000,light:1200},
 // Abbey
 tudor:{file:'sf/tudor.glb',height:12.5,base:0,house:true,drop:'Material.082',walls:{Darkwood:'dark_wood','Material.081':'tudor_window','Material.084':'grey_stone',Roofing:'old_tiles'},recolour:{'Material.083':[.55,.5,.42]},near:4000,light:1500},
 tudor_a:{file:'sf/tudors.glb',height:8.5,clip:[0,14,-11,5],house:true,glass:'^$',walls:{Diamond:'tudor_lead',Stone:'grey_stone','Roofi':'old_tiles',Wood2:'dark_wood'},recolour:{Stucco:[.6,.55,.45]},near:2500,light:900},
 tudor_b:{file:'sf/tudors.glb',height:8.5,clip:[-14,0,-10.4,5],house:true,walls:{Diamond:'tudor_lead',Stone:'grey_stone','Roofi':'old_tiles',Wood2:'dark_wood'},recolour:{Stucco:[.66,.62,.54]},near:2500,light:900},
 old_house:{file:'sf/medieval3.glb',height:10.5,house:true,walls:{'.':'medieval3'},near:2000,light:700},
 old_tower:{file:'sf/medieval4.glb',height:13,house:true,walls:{'.':'medieval4'},near:2500,light:900},
 cottage:{file:'sf/irish.glb',height:6.2,base:-9.5,house:true,walls:{'.':'cottage'},smooth:true,near:7000,light:1500}
}
