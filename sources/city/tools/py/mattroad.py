# The dry road of the city as real tar: dull, with a soft shine only far ahead. NOT in the game: the owner ordered the tracks' mirror road for the city (orders of 2026-12-20 E and 2026-12-21 G),
# so this needs his yes. Applies to the code of v16.52; afterwards npm run build, new pictures of day and sunset. Saves 50 draw calls a picture by day on High and Ultra (the houses stay out of the mirror).
#   python -I py/mattroad.py <folder of dist, with / at the end>
import sys
R=sys.argv[1]
def edit(name,*pairs):
    t=open(R+name,encoding='utf8',newline='').read();crlf='\r\n' in t;t=t.replace('\r\n','\n')
    for a,b in pairs:
        assert t.count(a)==1,(name,t.count(a),a[:120]);t=t.replace(a,b)
    open(R+name,'w',encoding='utf8',newline='').write(t.replace('\n','\r\n') if crlf else t)
edit('zone/walls.js',("tar:{value:1.4}}","tar:{value:1.4},shine:{value:new T.Vector3(.027,.48,4.2)}}"))
edit('zone/land.js',("houses:U.houses,tarTone:U.tar})","houses:U.houses,tarTone:U.tar,tarShine:U.shine})"),
 ("houses,tarTone;uniform vec4 wakeArea;","houses,tarTone;uniform vec3 tarShine;uniform vec4 wakeArea;"),
 ("float dry=(mix(.035,.2,zNight)+.62*pow(1.-c,mix(4.2,2.7,zNight)))*(.72+.5*n)*mix(.78,1.,zNight),","float dry=(tarShine.x+tarShine.y*pow(1.-c,tarShine.z))*(.72+.5*n),"))
edit('zone/tokyo.js',("TAR={day:1.4,sunset:1.8,night:1.7}   // how bright the tar of the streets is painted","TAR={day:1.65,sunset:2.4,night:1.7},   // how bright the tar of the streets is painted\n SHINE={day:[.012,.34,11],sunset:[.02,.42,6.2],night:[.2,.62,2.7]}   // what dry tar mirrors: from above, at the flattest, how late that begins"),
 ("U.zNight.value=night?1:0;U.tar.value=TAR[night?'night':sunDir().y<.25?'sunset':'day'];","{const kind=night?'night':sunDir().y<.25?'sunset':'day';U.zNight.value=night?1:0;U.tar.value=TAR[kind];U.shine.value.set(...SHINE[kind])}"),
 ("U.zNight.value=kind==='night'?1:0;U.tar.value=TAR[kind]","U.zNight.value=kind==='night'?1:0;U.tar.value=TAR[kind];U.shine.value.set(...SHINE[kind])"))
edit('scene.js',("const all=tier>1||!day||forecast.rain,","const all=tier>1&&sunset||!day||forecast.rain,"))
print('done')
