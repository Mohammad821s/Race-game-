import {CatmullRomCurve3,Vector3} from 'three'
export const events=[]
function event(name,region,theme,laps,color,coords,scale=1,formula=false){
 const curve=new CatmullRomCurve3(coords.map(([x,z])=>new Vector3(x*scale,0,z*scale)),true)
 curve.arcLengthDivisions=8000
 events.push({name,region,theme,laps,color,curve,formula,km:curve.getLength()/1000})
}
event('Dusk Marina','Baghdad · Waterfront','marina',2,'#bdadff',[[0,0],[0,-300],[55,-500],[235,-570],[420,-474],[575,-495],[720,-430],[762,-240],[640,-98],[480,-42],[456,94],[605,218],[620,372],[468,488],[260,468],[94,385],[0,218]])
event('Red Canyon','Wadi Rum · Sandstone','desert',3,'#ffa563',[[0,0],[0,-360],[105,-560],[360,-550],[425,-340],[610,-300],[790,-520],[975,-410],[985,-105],[740,10],[580,210],[860,365],[740,550],[420,510],[285,280],[110,380],[0,245]],1.21)
event('Sakura Pass','Kyoto · Spring','spring',2,'#ffaccb',[[0,0],[0,-210],[130,-315],[290,-185],[485,-375],[640,-280],[520,-70],[630,140],[440,300],[250,160],[80,256],[0,150]])
event('Azure Coast','Riviera · Summer','summer',1,'#65ebdf',[[0,0],[0,-500],[155,-610],[330,-440],[690,-500],[845,-250],[620,-160],[350,-245],[260,-70],[495,60],[780,95],[880,350],[560,550],[250,475],[0,270]],1.2)
event('Maple Run','Quebec · Autumn','autumn',2,'#ff814c',[[0,0],[0,-310],[155,-520],[510,-440],[640,-265],[370,-160],[265,10],[460,120],[715,10],[800,175],[600,395],[325,470],[150,320],[0,230]])
event('Glacier Peak','Tyrol · Winter','winter',3,'#a9e0ff',[[0,0],[0,-320],[180,-400],[445,-310],[595,-460],[710,-335],[510,-95],[280,-120],[200,40],[395,130],[675,130],[780,320],[550,470],[285,345],[0,250]])
event('Brianza GP','Italy · Monza inspired','italy',3,'#ff645f',[[0,0],[0,-500],[78,-575],[80,-680],[245,-840],[490,-770],[555,-570],[485,-390],[590,-305],[552,-140],[365,-40],[250,160],[295,265],[230,585],[65,600],[0,360]],1.35,true)
event('Abbey GP','Britain · Silverstone inspired','uk',2,'#73dfba',[[0,0],[0,-295],[160,-395],[280,-305],[170,-185],[295,-85],[555,-250],[740,-465],[925,-380],[895,-180],[755,-95],[825,35],[705,125],[715,310],[415,525],[290,480],[365,310],[240,235],[75,305],[0,175]],1.14,true)
// Free roam prototype: the loop only gives the start its place; nothing else of the circuit is used.
// Tokyo study: Shibuya zone with the Paris look (theme 'paris' only picks the zone daylight). Start on Kyu-Oyama-kaido heading west to the scramble.
event('Shibuya','Tokyo · Free roam','paris',99,'#e8dcc0',[[75,5],[20,4],[-36,-4],[-200,-20],[-260,150],[-60,260],[200,220],[250,60]])
events[events.length-1].free=true
// The city is the home of the game: it is entered and left, never picked as a race.
export const city=events[events.length-1]
export const levels=['Easy','Medium','Hard','Impossible']
let saved={}
try{saved=JSON.parse(localStorage.rushTour)||{}}catch{}
export let course=events[saved.track]&&!events[saved.track].free?events[saved.track]:events[0]
let picked=course
export function enterCity(){if(!course.free)picked=course;course=city}
export function leaveCity(){if(course.free)course=picked}
export let difficulty=levels[saved.level]?Number(saved.level):1
export let drivers=Number.isInteger(saved.count)&&saved.count>=2&&saved.count<=10?saved.count:6

export function localCourse(track){course=track}
export function configureRace(track, level, count){
 if(!events.includes(track)||track.free||!levels[level]||!Number.isInteger(count)||count<2||count>10)return false
 course=track
 difficulty=level
 drivers=count
 try{localStorage.rushTour=JSON.stringify({track:events.indexOf(track),level,count})}catch{}
 return true
}
export function prize(tier,e,level,count,place){
 if(place>=count||place>3)return 0
 const cap=[15000,15000,42000,95000,215000,500000,300000][tier]
 const base=cap*Math.min(1,e.km/5)*(e.laps/3)*[.33,.53,.76,1][level]
 // Impossible: the two-driver purse, plus the same fixed amount for every extra rival.
 const field=level===3?1+FIELD_BONUS*(count-2):1
 return Math.round(base*field*[0,1,.55,.28][place])
}
export const FIELD_BONUS=.25
