// THE distance table. Every distance in metres, as seen on High with Normal render distance.
// The real value is: metres x tier scale x the player's render distance (Short .7, Normal 1, Far 1.4, Max 2).
import {distanceScale} from './quality.js'
// Performance, Balanced, High, Ultra
export const tierScale=[.69,.86,1,1.28]
export const table={
 // Cars: full model, then light, then very light, then gone.
 carLod1:{m:38,label:'Car: light model from'},
 carLod2:{m:120,label:'Car: very light from'},
 carCull:{m:600,label:'Car: gone from'},
 carPlain:{m:245,label:'Car without light model: gone from'},
 // Models turn into flat pictures.
 house:{m:130,label:'Picture: houses, cabins'},
 temple:{m:170,label:'Picture: temples, castles, palaces'},
 rock:{m:200,label:'Mountains, rocks: light model from'},
 boat:{m:130,label:'Picture: boats'},
 // How far things are drawn at all.
 scenery:{m:560,label:'Draw: houses, stands, rocks'},
 seats:{m:170,label:'Draw: grandstand seats'},
 towers:{m:405,label:'Draw: Marina towers'},
 // New scenery: plants (flora.js) and buildings (city.js). Mid: light model from, Far: picture from, Cull: gone from.
 treeMid:{m:46,label:'New trees: light model from'},
 treeFar:{m:125,label:'New trees: picture from'},
 treeCull:{m:950,label:'New trees: gone from'},
 bushMid:{m:30,label:'Bushes: light model from'},
 bushFar:{m:62,label:'Bushes: picture from'},
 bushCull:{m:260,label:'Bushes: gone from'},
 groundMid:{m:0,label:'Ground plants have one model'},
 groundFar:{m:0,label:'Ground plants have no picture'},
 groundCull:{m:78,label:'Grass and flowers: gone from'},
 houseLight:{m:190,label:'New buildings: light model from'},
 houseCull:{m:1500,label:'New buildings: gone from'},
 effects:{m:405,label:'Draw: light trails, smoke, tyre marks'}
}
// The distances in force for the view being drawn. pixels: how many pixels one metre fills at one metre from the camera;
// what is measured in pixels (city.js) grows sharper with the screen. Photo Mode has no limit.
export const D={pixels:1e9}
export function measureView(height,fov){D.pixels=height/(2*Math.tan(fov*Math.PI/360))}
export function applyDistances(tier){
 const scale=tierScale[Math.max(0,tier)]*distanceScale()
 for(const k in table)D[k]=table[k].m*scale
 D.full=false
 return D
}
// Photo Mode: the longest view of the highest tier, measured from the drone. A longer lens brings far things close,
// so every distance grows with the zoom.
export function photoDistances(zoom,reach){
 for(const k in table)D[k]=table[k].m*tierScale[3]*reach*zoom
 D.full=true;D.pixels=1e9
 return D
}
applyDistances(2)
