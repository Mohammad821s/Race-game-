// id: {tail:[materials], head:[materials], t/h: how a pixel counts: flat (the whole part), red, lum}
export const M={
'mclaren-p1':{tail:/^Taillights$/,head:/^Headlights$/,t:'red',h:'lum'},
'ferrari-laferrari':{tail:/^(Rear_headlights|tail_lights|break_lights.*)$/,head:/^Front_headlights/,t:'flat',h:'flat'},
'koenigsegg-jesko':{tail:/lights1$/,head:/lights1$/,t:'red',h:'lum'},
'porsche-gt3-rs':{tail:/taillight_running|brakelight_1/,head:/led_lights|headlight_high/,t:'flat',h:'lum',cut:.1},
'bmw-m4-csl':{tail:/taillight_top|M4xNME_brake|LS8/,head:/M4xNME_runningY|highbeam/,t:'flat',h:'flat'},
'audi-r8':{tail:/^(brakelight|R1Mtl)$/,head:/^Drl1Mtl$/,t:'flat',h:'flat'},
'aston-martin-vantage':{tail:/^LightA$/,head:/^LightA$/,t:'em',h:'em',cut:.04},
'chevrolet-corvette-c8':{tail:/^(Day_Lights|Lights)$/,head:/^(Day_Lights|Headlights|Lights)$/,t:'red',h:'lum'},
'ferrari-sf90-xx':{tail:/LightA_Material/,head:/LightA_Material/,t:'lum',h:'lum'},
'ford-mustang-shelby':{tail:/^rearlight$/,head:/^light$/,t:'flat',h:'flat'},
'mclaren-570s':{tail:/SpyderDefault1$/,head:/SpyderDefault1$/,t:'red',h:'lum'},
'mclaren-18-senna':{tail:/^senna__tail$/,head:/^senna_headlamp$/,t:'flat',h:'flat'},
'bugatti-chiron':{tail:/^Meshpart(182|150)Mtl$/,head:/^Meshpart256Mtl$/,t:'flat',h:'flat'},
'bmw-g82-m4':{tail:/LightD_Material|^phong1$/,head:/LightD_Material/,t:'red',h:'lum'},
'aston-martin-db11':{tail:/^amdb11_(taillight|signal_RL)$/,head:/^amdb11_(headlights|runninglight)$/,t:'flat',h:'flat'},
'bugatti-bolide':{tail:/Light(Emissive)?A_Material/,head:/LightEmissiveA_Material/,t:'flat',h:'flat'},
'bugatti-tourbillon':{tail:/LightA_Material1/,head:/LightA_Material1/,t:'lum',h:'lum'},
'koenigsegg-one':{tail:/^(remit|Material\.003|Material\.007)$/,head:/^(emit|material_11)$/,t:'flat',h:'flat'},
'pagani-utopia':{tail:/^CSR2_Light$/,head:/^CSR2_Light/,t:'flat',h:'lum'},
'lamborghini-v12-vision':{tail:/^vehiclelights128__spec_RR/,head:/^vehiclelights128__spec_FR/,t:'flat',h:'flat'},
'ferrari-vision-gt':{tail:/^r_lights$/,head:/^INT6$/,t:'flat',h:'flat'},
'dodge-srt-tomahawk':{tail:/^Red_light$/,head:/^(chrome|White_light|light.*)$/i,t:'flat',h:'flat'},
'ferrari-499p':{tail:/^Body_emisive$/,head:/^SM_Light_Front/,t:'red',h:'flat'},
'lamborghini-centenario-roadster':{tail:/^LIGT_RED$/,head:/^LIGT_BLC$/,t:'flat',h:'flat'},
'porsche-mission':{tail:/^Light(0021|1)Mtl$/,head:/^Light1Mtl$/,t:'flat',h:'flat'},
'dodge-viper-srt':{tail:/^gavril_taillight/,head:/^gavril_(drl|lowbeam)/,t:'flat',h:'flat'},
'kralzfiller-gtr':{tail:/^trackday_tail$/,head:/^trackday_head$/,rain:/^trackday_rain$/,t:'flat',h:'flat'},
}
for(const id of ['ferrari-scuderia-f1','mclaren-mcl60-f1','aston-martin-f1-amr23','alpine-a523','red-bull-rb19','alphatauri-at04','mercedes-w14'])M[id]={rain:/Bod|^Material$/,tail:/^$/,head:/^$/,t:'lum',h:'lum'}

// Codex took the yellow dampers for headlights on this one: the lamps are the white Y strips on the wings.
export const fix={'lamborghini-v12-vision':{head:[[-.61,.41,.6,.58],[.61,.41,.6,.58]]},
 // Where the row of small lamps runs on the rear wing end plates, measured on each model: lowest and highest lamp.
 ...Object.fromEntries(Object.entries({'ferrari-scuderia-f1':[.6,.58,.735],'mclaren-mcl60-f1':[.605,.685,.865],'aston-martin-f1-amr23':[.595,.735,.89],'alpine-a523':[.585,.725,.875],
 'red-bull-rb19':[.59,.725,.875],'alphatauri-at04':[.59,.725,.875],'mercedes-w14':[.53,.69,.885]}).map(([id,[x,a,b]])=>[id,{endplates:[-x,x].map(q=>[q,(a+b)/2,.17,b-a])}]))}
