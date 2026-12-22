export let day=false,sunset=false;export function changeLight(v,s=false){day=v;sunset=v&&s}
// How high the road lies under a place: nothing on the race tracks, the hills in the town. Tyre marks, smoke, spray and light trails lie on it.
export let ground=()=>0;export function onGround(f){ground=f||(()=>0)}
