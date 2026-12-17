// Where every car's driver sits, measured car by car and looked at from the side, front and above.
// Car space in metres: x is the driver's left (-) and right (+), y up from the road, forward is -z.
//  hip    middle between the hip joints
//  lean   backrest angle from upright, degrees. curl: how much less the chest leans than the hips
//  head   how far the head still tips back, degrees
//  feet   ankles: x, y, z, half the gap between them, toes up in degrees
//  scale  1 is a 1.75 m man or a 1.7 m woman. knees, elbows: how far they point outwards. wrap: knuckles inwards
//  helm   only for a car without a steering wheel of its own: x, y, z, rake
// m and f hold what differs for the man and the woman.
const usual={lean:22,curl:6,head:0,scale:1,knees:.25,elbows:.55,wrap:.45}
export const seats={
 'audi-r8':{hip:[-.36,.36,-.07],lean:22,feet:[-.36,.28,-.82,.09,55],helm:[-.36,.76,-.36,22],m:{scale:.97,head:4,feet:[-.36,.28,-.7,.09,55]}}
}
export function seatOf(id,who){
 const s=seats[id]
 return s?{...usual,...s,...s[who]}:null
}
