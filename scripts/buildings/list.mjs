// The buildings of the game and what is kept of each source model. Sources and licences: dist/credits.html.
// Layer 0 is plain colour. The others have a picture of their own.
export const layers=['plain','millennium','paramount','west19']
export const houses={
 millennium:{file:'sf/millennium.glb',height:118,paint:'.',lit:'.',smooth:true,near:12000},
 paramount:{file:'sf/paramount.glb',height:124,paint:'Material_7$',lit:'Material_7$',glass:'Material_[126]$',drop:'Material_4$',near:14000},
 isosceles:{file:'sf/isosceles.glb',height:121,base:18,drop:'stairs|road|site|foundation|structure|material_0',glass:'glaze',recolour:{floors:[.42,.41,.4],walls:[.3,.31,.33],glaze:[.07,.12,.17]}},
 vertascan:{file:'sf/vertascan.glb',height:138,drop:'ROAD|SITE|GRASS',glass:'glass',recolour:{glass:[.05,.1,.12],mullions:[.34,.34,.33],base_material1:[.2,.2,.21]},near:16000,light:8000},
 waves:{file:'sf/waves.glb',height:78,glass:'Window',recolour:{Window:[.04,.06,.08],White:[.8,.78,.74]},smooth:true},
 resid_a:{file:'sf/resid-a.glb',height:48,drop:'Sumele|auto_20',glass:'auto_(14|18|21|23)$',recolour:{'auto_(14|18|21|23)$':[.06,.09,.12],'auto_19$':[.05,.05,.055],'auto_13|auto_16':[.82,.8,.77]},near:14000},
 tower_b:{file:'sf/tower-b.glb',height:56,dropNode:'^(Box02[0-4]|Box00|Plane)',glass:'02_-_Default',recolour:{'02_-':[.07,.12,.17]},near:14000},
 resid_b:{file:'sf/resid-b.glb',height:30,drop:'nardeh_',glass:'wall_dor|window|Material_80',recolour:{'wall_dor|window':[.06,.1,.14]},near:16000},
 west19:{file:'sf/west19.glb',height:27,paint:'.',lit:'.'},
 hilton:{file:'sf/hilton.glb',height:60,drop:'sign|logo|material_14',glass:'glass|material_7$',recolour:{glass:[.05,.16,.28]}},
 sayat:{file:'sf/sayat.glb',height:80,drop:'party',glass:'glass|ribbon|shop'},
 glass_a:{file:'sf/glass-a.glb',height:24,drop:'stair|rail|support|suport|interior|door',glass:'glass',recolour:{glass:[.07,.12,.15],mullion:[.12,.12,.13],composite:[.55,.5,.44]}}
}
