// Actual speed limits are game balancing values.
export const heavyCarId='mercedes-w14'
export const cars=[
['mclaren-p1','McLaren','P1',350,4,4.58,'Carpaint',1],
['ferrari-laferrari','Ferrari','LaFerrari',355,4,4.70,'Body',1],
['koenigsegg-jesko','Koenigsegg','Jesko',390,4,4.76,'jeskoVehicle_Exterior_mm_ext1',1],
['porsche-gt3-rs','Porsche','911 GT3 RS',315,3,4.57,'TwiXeR_992_carPaint.003',1],
['bmw-m4-csl','BMW','M4 CSL',300,3,4.54,'M4xNME_Paint',1],
['audi-r8','Audi','R8',325,3,4.43,'body',1],
['aston-martin-vantage','Aston Martin','Vantage',289,2,4.51,'OEMPaint',1],
['chevrolet-corvette-c8','Chevrolet','Corvette C8',311,3,4.63,'Body_Color',0],
['ferrari-sf90-xx','Ferrari','SF90 XX',341,4,4.85,'Ferrari_SF90XXStradale_2024Paint_Material',1],
['ford-mustang-shelby','Ford','GT500',281,2,4.83,'carpaint',1],
['mclaren-570s','McLaren','570S Spider',319,3,4.53,'carpaint',1],
['mclaren-18-senna','McLaren','Senna',348,4,4.68,'Car_paint',0],
['bugatti-chiron','Bugatti','Chiron',410,4,4.55,'Meshpart70Mtl|Meshpart120Mtl|Color1Mtl',1.5],
['bmw-g82-m4','BMW','M4 Adro',270,1,4.8,'untitledBMW_M4CompetitionG82TNR3_2021PaintTNR_Material_008',1],
['aston-martin-db11','Aston Martin','DB11',260,1,4.94,'amdb11',1],
['bugatti-bolide','Bugatti','Bolide',520,5,4.68,'Bugatti_X16Gold_2024Paint_Material.002',1],
['bugatti-tourbillon','Bugatti','Tourbillon',480,4,4.67,'bBugatti_Tourbillon_2026Paint_Material1',1],
['koenigsegg-one','Koenigsegg','One:1',460,4,4.5,'material_17',1],
['pagani-utopia','Pagani','Utopia',450,4,4.6,'CSR2_CarPaint',1],
["lamborghini-v12-vision","Lamborghini","V12 Vision GT",580,5,4.7,"Matte__FFFFFFFF__prim_env_8_spec_001",1],
["ferrari-vision-gt","Ferrari","Vision GT",550,5,5.12,"Body",1],
["dodge-srt-tomahawk","Dodge","SRT Tomahawk X",510,5,5.06,"Body|Body_0|Body_3",1],
["ferrari-499p","Ferrari","499P",500,4,5.1,"",1],
["lamborghini-centenario-roadster","Lamborghini","Centenario Roadster",490,4,4.92,"",1],
["porsche-mission","Porsche","Mission R",485,4,4.33,"",1],
["dodge-viper-srt","Dodge","Viper SRT",335,3,4.46,"pickup",1],
["ferrari-scuderia-f1", "Ferrari", "SF23", 350, 6, 5.45, "", 1],
["mclaren-mcl60-f1", "McLaren", "MCL60", 347, 6, 5.45, "", 1],
["aston-martin-f1-amr23", "Aston Martin", "AMR23", 344, 6, 5.45, "", 1],
["alpine-a523", "Alpine", "A523", 340, 6, 5.45, "", 1],
["red-bull-rb19", "Red Bull Racing", "RB19", 354, 6, 5.45, "", 1],
["alphatauri-at04", "AlphaTauri", "AT04", 349, 6, 5.45, "", 1],
[heavyCarId, "Mercedes-AMG", "W14", 359, 6, 5.45, "", 1]
]
export const tiers=['Street','Sport','Rare','Elite','Legend','GOD','Formula']

export const acceleration=tier=>tier===6?14:tier===5?21:10+tier*1.04
