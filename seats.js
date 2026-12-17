// Where every car's driver sits, measured car by car and looked at from the side, front and above.
// Car space in metres: x is the driver's left (-) and right (+), y up from the road, forward is -z.
//  hip    middle between the hip joints
//  lean   backrest angle from upright, degrees. curl: how much less the chest leans than the hips
//  head   how far the head still tips back, degrees
//  feet   ankles: x, y, z, half the gap between them, toes up in degrees
//  scale  1 is a 1.75 m man or a 1.7 m woman. knees, elbows: how far they point outwards. wrap: knuckles inwards
//  helm   wheel centre x, y, z, rake in degrees, radius at the grips
// m and f hold what differs for the man and the woman.
const usual={reach:.07,lean:22,curl:6,head:0,scale:1,knees:.25,elbows:.55,wrap:.45}
export const seats={
 'mclaren-p1':{helm:[-0.317,0.715123,-0.379153,13,0.163],lean:24,elbows:0.5,wrap:0.08,reach:0.12,
  m:{hip:[-0.317,0.295,0.062],feet:[-0.317,0.218,-0.527,0.085,56],scale:0.887,curl:26,head:-10,knees:0.32},f:{hip:[-0.317,0.295,0.019],feet:[-0.317,0.218,-0.694,0.085,56],scale:0.979,curl:22,head:-8,knees:0.46}},
 'ferrari-laferrari':{helm:[-0.324,0.694,-0.37,15,0.157],lean:27,head:-8,knees:0.34,elbows:0.5,wrap:0.08,reach:0.12,
  m:{hip:[-0.324,0.248,0.011],feet:[-0.324,0.228,-0.484,0.085,77],scale:0.884,curl:19},f:{hip:[-0.324,0.248,0.006],feet:[-0.324,0.228,-0.591,0.085,77],scale:1,curl:20}},
 'koenigsegg-jesko':{helm:[-0.326,0.737157,-0.385966,17,0.166],lean:26,elbows:0.5,wrap:0.08,reach:0.12,
  m:{hip:[-0.326,0.342,0.011],feet:[-0.326,0.246,-0.532,0.085,56],scale:0.866,curl:18,head:-10,knees:0.32},f:{hip:[-0.326,0.357,-0.022],feet:[-0.326,0.246,-0.671,0.085,56],scale:1,curl:14,head:-8,knees:0.46}},
 'porsche-gt3-rs':{helm:[-0.344,0.855,-0.259,22,0.161],lean:15,head:-8,elbows:0.5,wrap:0.08,reach:0.12,
  m:{hip:[-0.344,0.493,0.201],feet:[-0.344,0.39,-0.327,0.085,56],scale:0.857,curl:19,knees:0.32},f:{hip:[-0.344,0.493,0.173],feet:[-0.344,0.39,-0.493,0.085,56],scale:1,curl:22,knees:0.46}},
 'bmw-m4-csl':{helm:[-0.354,0.867,-0.326,21,0.158],lean:25,elbows:0.5,wrap:0.08,reach:0.12,
  m:{hip:[-0.354,0.425,0.093],feet:[-0.354,0.355,-0.504,0.085,56],scale:0.963,curl:16,head:-8,knees:0.32},f:{hip:[-0.354,0.425,0.055],feet:[-0.354,0.355,-0.623,0.085,56],scale:1,curl:14,head:1,knees:0.46}},
 'audi-r8':{helm:[-0.354,0.78,-0.383,18,0.162],lean:23,curl:14,elbows:0.5,wrap:0.08,reach:0.12,
  m:{hip:[-0.354,0.358,0.038],feet:[-0.354,0.31,-0.497,0.085,66],scale:0.902,head:1,knees:0.32},f:{hip:[-0.354,0.374,0.007],feet:[-0.354,0.31,-0.611,0.085,66],scale:1,head:-8,knees:0.46}},
 'aston-martin-vantage':{helm:[-0.38,0.811,0.063,16,0.163],lean:22,curl:19,head:-8,elbows:0.5,wrap:0.08,reach:0.1,
  m:{hip:[-0.38,0.373,0.478],feet:[-0.38,0.322,-0.101,0.085,56],scale:0.92,knees:0.32},f:{hip:[-0.38,0.373,0.457],feet:[-0.38,0.322,-0.222,0.085,56],scale:1,knees:0.46}},
 'chevrolet-corvette-c8':{helm:[-0.354,0.722,-0.311,14,0.162],lean:29,head:-8,elbows:0.5,wrap:0.08,reach:0.115,
  m:{hip:[-0.354,0.3,0.067],feet:[-0.354,0.238,-0.51,0.085,56],scale:0.927,curl:21,knees:0.32},f:{hip:[-0.354,0.312,0.037],feet:[-0.354,0.238,-0.628,0.085,56],scale:1,curl:20,knees:0.46}},
 'ferrari-sf90-xx':{helm:[-0.345,0.725,-0.376,15,0.16],lean:24,elbows:0.5,wrap:0.08,reach:0.12,
  m:{hip:[-0.345,0.296,0.026],feet:[-0.345,0.26,-0.506,0.085,56],scale:0.874,curl:14,head:1,knees:0.32},f:{hip:[-0.345,0.296,0.03],feet:[-0.345,0.26,-0.624,0.085,56],scale:1,curl:18,head:-8,knees:0.46}},
 'ford-mustang-shelby':{helm:[-0.367,0.877,-0.244,18,0.168],lean:26,head:-8,elbows:0.5,wrap:0.08,reach:0.115,
  m:{hip:[-0.367,0.49,0.144],feet:[-0.367,0.36,-0.393,0.085,56],scale:0.89,curl:16,knees:0.32},f:{hip:[-0.367,0.49,0.143],feet:[-0.367,0.36,-0.512,0.085,56],scale:1,curl:18,knees:0.46}},
 'mclaren-570s':{helm:[-0.321,0.701712,-0.469967,12,0.162],lean:26,curl:22,head:-7,elbows:0.5,wrap:0.08,reach:0.12,
  m:{hip:[-0.321,0.279,-0.018],feet:[-0.321,0.28,-0.562,0.085,56],scale:0.92,knees:0.32},f:{hip:[-0.321,0.302,-0.018],feet:[-0.321,0.28,-0.65,0.085,56],scale:1,knees:0.46}},
 'mclaren-18-senna':{helm:[-0.321,0.697,-0.319,12,0.161],lean:30,head:-8,elbows:0.5,wrap:0.08,reach:0.12,
  m:{hip:[-0.321,0.294,0.066],feet:[-0.321,0.26,-0.505,0.085,56],scale:0.926,curl:26,knees:0.32},f:{hip:[-0.321,0.314,0.06],feet:[-0.321,0.26,-0.613,0.085,56],scale:1,curl:25,knees:0.46}},
 'bugatti-chiron':{helm:[-0.383,0.743,-0.516,17,0.16],lean:31,elbows:0.5,wrap:0.08,reach:0.12,
  m:{hip:[-0.383,0.31,-0.187],feet:[-0.383,0.27,-0.736,0.085,56],scale:0.877,curl:14,head:1,knees:0.32},f:{hip:[-0.383,0.324,-0.19],feet:[-0.383,0.27,-0.849,0.085,56],scale:1,curl:18,head:-8,knees:0.46}},
 'bmw-g82-m4':{helm:[-0.369,0.851,-0.344,19,0.164],lean:26,head:-8,elbows:0.5,wrap:0.08,reach:0.12,
  m:{hip:[-0.369,0.422,0.069],feet:[-0.369,0.325,-0.519,0.085,56],scale:0.959,curl:21,knees:0.32},f:{hip:[-0.369,0.422,0.038],feet:[-0.369,0.325,-0.633,0.085,56],scale:1,curl:14,knees:0.46}},
 'aston-martin-db11':{helm:[-0.404,0.879,-0.107,14,0.168],lean:22,head:-8,elbows:0.5,wrap:0.08,reach:0.12,
  m:{hip:[-0.404,0.478,0.318],feet:[-0.404,0.4,-0.223,0.085,56],scale:0.875,curl:16,knees:0.32},f:{hip:[-0.404,0.478,0.326],feet:[-0.404,0.4,-0.342,0.085,56],scale:1,curl:21,knees:0.46}},
 'bugatti-bolide':{helm:[-0.416,0.606,-0.325,3,0.135],lean:39,head:-10,elbows:0.38,wrap:0.08,
  m:{hip:[-0.416,0.216,-0.062],feet:[-0.416,0.216,-0.606,0.085,56],scale:0.87,curl:16,knees:0.32,reach:0.12},f:{hip:[-0.416,0.216,-0.098],feet:[-0.416,0.216,-0.777,0.085,56],scale:1,curl:13,knees:0.46,reach:0.07}},
 'bugatti-tourbillon':{helm:[-0.366,0.74,-0.414,17,0.165],lean:27,curl:22,head:-8,elbows:0.5,wrap:0.08,reach:0.12,
  m:{hip:[-0.366,0.275,-0.06],feet:[-0.366,0.275,-0.62,0.085,56],scale:0.922,knees:0.32},f:{hip:[-0.366,0.275,-0.065],feet:[-0.366,0.275,-0.729,0.085,56],scale:1,knees:0.46}},
 // Opaque shell without a cabin. The wheel position is a fallback.
 'koenigsegg-one':{helm:[-0.325,0.69,-0.43,16,0.162],lean:25,curl:14,head:1,elbows:0.5,wrap:0.08,reach:0.07,
  m:{hip:[-0.325,0.25,-0.141],feet:[-0.325,0.245,-0.678,0.085,56],scale:0.85,knees:0.32},f:{hip:[-0.325,0.25,-0.137],feet:[-0.325,0.245,-0.791,0.085,56],scale:0.945,knees:0.46}},
 'pagani-utopia':{helm:[-0.33,0.712,-0.432,16,0.158],lean:31,curl:21,head:-8,elbows:0.5,wrap:0.08,reach:0.12,
  m:{hip:[-0.33,0.282,-0.079],feet:[-0.33,0.255,-0.652,0.085,56],scale:0.904,knees:0.32},f:{hip:[-0.33,0.282,-0.09],feet:[-0.33,0.255,-0.775,0.085,56],scale:1,knees:0.46}},
 'lamborghini-v12-vision':{helm:[0.006,0.62,-0.844,16,0.116],head:-8,knees:0.42,elbows:0.38,wrap:0.08,reach:0.12,
  m:{lean:53,hip:[0.006,0.231,-0.654],feet:[0.006,0.321,-1.176,0.085,56],scale:0.85,curl:21},f:{lean:47,hip:[0.006,0.253,-0.632],feet:[0.006,0.321,-1.288,0.085,56],scale:0.945,curl:16}},
 'ferrari-vision-gt':{helm:[0,0.691358,-0.68119,5,0.137],lean:37,elbows:0.38,wrap:0.08,reach:0.12,
  m:{hip:[0,0.207,-0.338],feet:[0,0.412,-0.839,0.085,56],scale:0.897,curl:22,head:-10,knees:0.32},f:{hip:[0,0.207,-0.385],feet:[0,0.412,-0.986,0.085,56],scale:1,curl:16,head:0,knees:0.46}},
 'dodge-srt-tomahawk':{helm:[-0.004,0.595,-0.817,7,0.141],lean:40,elbows:0.38,wrap:0.08,reach:0.12,
  m:{hip:[-0.004,0.217,-0.499],feet:[-0.004,0.276,-0.983,0.085,76],scale:0.865,curl:16,head:0,knees:0.32},f:{hip:[-0.004,0.217,-0.487],feet:[-0.004,0.276,-1.112,0.085,76],scale:1,curl:21,head:-8,knees:0.56}},
 'ferrari-499p':{helm:[-0.146,0.605,-0.66,0,0.11],lean:33,elbows:0.38,wrap:0.08,
  m:{hip:[-0.146,0.213,-0.348],feet:[-0.146,0.257,-0.901,0.085,56],scale:0.85,curl:22,head:-10,knees:0.32,reach:0.12},f:{hip:[-0.146,0.213,-0.386],feet:[-0.146,0.257,-1.048,0.085,56],scale:1,curl:13,head:0,knees:0.46,reach:0.085}},
 'lamborghini-centenario-roadster':{helm:[-0.352,0.741,-0.138,17,0.162],lean:18,open:true,elbows:0.5,
  m:{hip:[-0.352,0.307,0.17],feet:[-0.352,0.31,-0.398,0.085,56],scale:0.91,curl:16,head:-10,knees:0.32,wrap:0.94,reach:0.12},f:{hip:[-0.352,0.307,0.121],feet:[-0.352,0.31,-0.518,0.085,56],scale:0.95,curl:9,head:-8,knees:0.46,wrap:0.51,reach:0.07}},
 'porsche-mission':{helm:[-0.31,0.708,-0.161,11,0.139],lean:21,elbows:0.5,wrap:0.08,
  m:{hip:[-0.31,0.263,0.223],feet:[-0.31,0.335,-0.368,0.085,56],scale:0.904,curl:16,head:-10,knees:0.32,reach:0.12},f:{hip:[-0.31,0.263,0.193],feet:[-0.31,0.335,-0.512,0.085,56],scale:1,curl:14,head:-8,knees:0.46,reach:0.07}},
 'dodge-viper-srt':{helm:[-0.377,0.725,0.102,12,0.162],lean:26,curl:14,elbows:0.5,wrap:0.08,reach:0.08,
  m:{hip:[-0.377,0.285,0.457],feet:[-0.377,0.245,-0.113,0.085,56],scale:0.9,head:1,knees:0.32},f:{hip:[-0.377,0.285,0.429],feet:[-0.377,0.245,-0.238,0.085,56],scale:1,head:-8,knees:0.46}},
 // No visible rim on the Scuderia. Formula models have shallow cockpit inserts.
 'ferrari-scuderia-f1':{helm:[0,0.615,-0.515,1,0.094],lean:42,open:true,knees:0.15,elbows:0.18,wrap:0.08,
  m:{hip:[0,0.22,-0.295],feet:[0,0.34,-0.887,0.085,56],scale:0.924,curl:16,head:0,reach:0.08},f:{hip:[0,0.266,-0.277],feet:[0,0.34,-0.957,0.085,56],scale:1,curl:19,head:-4,reach:0.115}},
 'mclaren-mcl60-f1':{helm:[0,0.621,-0.526,1,0.09],lean:42,open:true,knees:0.15,elbows:0.18,wrap:0.08,
  m:{hip:[0,0.215,-0.296],feet:[0,0.34,-0.89,0.085,56],scale:0.929,curl:16,head:0,reach:0.09},f:{hip:[0,0.261,-0.277],feet:[0,0.34,-0.956,0.085,56],scale:1,curl:19,head:-4,reach:0.115}},
 'aston-martin-f1-amr23':{helm:[0.004,0.677,-0.501,1,0.096],lean:41,open:true,knees:0.15,elbows:0.18,wrap:0.08,
  m:{hip:[0.004,0.23,-0.25],feet:[0.004,0.35,-0.853,0.085,56],scale:0.94,curl:16,head:0,reach:0.1},f:{hip:[0.004,0.276,-0.246],feet:[0.004,0.35,-0.94,0.085,56],scale:1,curl:19,head:-4,reach:0.115}},
 'alpine-a523':{helm:[0,0.68,-0.454,1,0.096],lean:42,open:true,knees:0.15,elbows:0.18,wrap:0.08,
  m:{hip:[0,0.235,-0.215],feet:[0,0.355,-0.819,0.085,56],scale:0.942,curl:16,head:0,reach:0.09},f:{hip:[0,0.281,-0.192],feet:[0,0.355,-0.886,0.085,56],scale:1,curl:19,head:-4,reach:0.115}},
 'red-bull-rb19':{helm:[0,0.634,-0.503,1,0.094],lean:43,open:true,knees:0.15,elbows:0.18,wrap:0.08,
  m:{hip:[0,0.214,-0.27],feet:[0,0.34,-0.863,0.085,56],scale:0.927,curl:16,head:0,reach:0.1},f:{hip:[0,0.26,-0.25],feet:[0,0.34,-0.929,0.085,56],scale:1,curl:19,head:-4,reach:0.115}},
 'alphatauri-at04':{helm:[0,0.635,-0.502,1,0.096],lean:42,open:true,knees:0.15,elbows:0.18,wrap:0.08,
  m:{hip:[0,0.215,-0.259],feet:[0,0.34,-0.853,0.085,56],scale:0.929,curl:16,head:0,reach:0.1},f:{hip:[0,0.261,-0.25],feet:[0,0.34,-0.929,0.085,56],scale:1,curl:19,head:-4,reach:0.115}},
 'mercedes-w14':{helm:[0,0.599,-0.485,1,0.125],lean:43,open:true,knees:0.15,elbows:0.18,wrap:0.08,
  m:{hip:[0,0.21,-0.233],feet:[0,0.35,-0.825,0.085,56],scale:0.931,curl:20,head:-8,reach:0.09},f:{hip:[0,0.256,-0.231],feet:[0,0.35,-0.907,0.085,56],scale:1,curl:19,head:-4,reach:0.115}},
 'kralzfiller-gtr':{rise:true,helm:[0.009,0.5,-0.428,11,0.094],head:-12,elbows:0.38,reach:0.07,
  m:{lean:58,hip:[0.009,0.145,-0.29],feet:[0.009,0.196,-0.804,0.085,56],scale:0.85,curl:56,knees:0.32,wrap:0.88},f:{lean:33,hip:[0.009,0.151,-0.248],feet:[0.009,0.196,-0.828,0.085,56],scale:0.875,curl:15,knees:0.46,wrap:0.39}},
}
// rise: the Ultra model stands higher than the standard one, so the seat goes up with its steering wheel.
export function seatOf(id,who,wheel){
 const s=seats[id];if(!s)return null
 const seat={...usual,...s,...s[who]},up=s.rise&&wheel?wheel.position.y-s.helm[1]:0
 if(up)for(const k of ['hip','feet'])seat[k]=seat[k].map((n,i)=>i===1?n+up:n)
 return seat
}
