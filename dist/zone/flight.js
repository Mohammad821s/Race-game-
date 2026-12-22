// The opening flight over the town: away from the face on the great screen, back over the crossing and the railway, then down behind the car.
// Played once a visit (race.js starts it, scene.js draws it); any key, a tap or Skip ends it. Every point of the way is free of houses, trees and wires (tools: flight.mjs).
import * as T from 'three'
export const SECONDS=9
// when, where the eye is (x, height, z), what it looks at, how wide it sees.  The last one is wherever the race camera stands.
export const KEYS=[
 [0,   6,17,-12,     -8,17,-36,   44],
 [.16, 11.5,16.7,-5, -9.5,16.4,-36,47],
 [.33, 30,19,4,      -18,12,-28,  54],
 [.5,  68,27,9.5,    -26,8.5,-15, 56],
 [.66, 112,29,12,    -10,5,-3,    56],
 [.78, 126,20.5,9.6, 14,3,2,      56],
 [.88, 110,9,6.4,    52,2,5,      55],
 [1,   0,0,0,        0,0,0,       54]]
const P=new T.Vector3(),L=new T.Vector3(),LAST=KEYS.length-1
// smooth way through the keys, each at its time: the slope at a key comes from its two neighbours
function along(t,k){
 let i=0;while(i<LAST-1&&t>KEYS[i+1][0])i++
 const a=KEYS[i],b=KEYS[i+1],h=b[0]-a[0],u=(t-a[0])/h,p=KEYS[Math.max(0,i-1)],n=KEYS[Math.min(LAST,i+2)]
 const m0=i?(b[k]-p[k])/(b[0]-p[0])*h:0,m1=i<LAST-1?(n[k]-a[k])/(n[0]-a[0])*h:0,u2=u*u,u3=u2*u
 return (2*u3-3*u2+1)*a[k]+(u3-2*u2+u)*m0+(3*u2-2*u3)*b[k]+(u3-u2)*m1
}
// t: 0 to 1. lift: how high the road lies under the car; the caller adds it to the camera afterwards.
export function flight(C,t,lift=0){
 const e=KEYS[LAST];C.getWorldDirection(L)
 e[1]=C.position.x;e[2]=C.position.y+lift;e[3]=C.position.z;e[4]=e[1]+L.x*30;e[5]=e[2]+L.y*30;e[6]=e[3]+L.z*30;e[7]=C.fov
 t=Math.min(1,Math.max(0,t))
 C.position.set(along(t,1),along(t,2)-lift,along(t,3));L.set(along(t,4),along(t,5)-lift,along(t,6));C.lookAt(L);C.fov=along(t,7)
 return P.copy(C.position)
}
