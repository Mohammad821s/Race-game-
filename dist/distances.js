// THE distance table. Every distance in metres, as seen on High with Normal render distance.
// The real value is: metres x tier scale x the player's render distance (Short .7, Normal 1, Far 1.4, Max 2).
import {distanceScale} from './quality.js'
// Performance, Balanced, High, Ultra
export const tierScale=[.69,.86,1,1.28]
export const table={
 // Cars: full model, then light, then very light, then gone.
 carLod1:{m:38,max:150,label:'Car: light model from'},
 carLod2:{m:120,max:400,label:'Car: very light from'},
 carCull:{m:600,max:1200,label:'Car: gone from'},
 carPlain:{m:245,max:600,label:'Car without light model: gone from'},
 // Models turn into flat pictures.
 house:{m:130,max:500,label:'Picture: houses, cabins'},
 temple:{m:170,max:600,label:'Picture: temples, castles, palaces'},
 rock:{m:200,max:800,label:'Mountains, rocks: light model from'},
 skyline:{m:420,max:1300,label:'Picture: city towers (Azure)'},
 palm:{m:110,max:500,label:'Picture: palms'},
 boat:{m:130,max:500,label:'Picture: boats'},
 // How far things are drawn at all.
 scenery:{m:560,max:1200,label:'Draw: houses, stands, rocks'},
 trees:{m:330,max:600,label:'Draw: trees'},
 treesLow:{m:82,max:300,label:'Tree: light model from'},
 seats:{m:170,max:400,label:'Draw: grandstand seats'},
 towers:{m:405,max:1200,label:'Draw: Marina towers'},
 city:{m:1300,max:2000,label:'Draw: city towers (Azure)'}
}
export const factory=Object.fromEntries(Object.entries(table).map(([k,v])=>[k,v.m]))
// The distances in force for the view being drawn.
export const D={}
export function applyDistances(tier){
 const scale=tierScale[Math.max(0,tier)]*distanceScale()
 for(const k in table)D[k]=table[k].m*scale
 return D
}
applyDistances(2)
