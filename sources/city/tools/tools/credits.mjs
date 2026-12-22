// Credits of the town, all from one list: sources/city (files, README), docs/city-credits.md, dist/credits.html.   node tools/credits.mjs
import fs from 'node:fs'
import crypto from 'node:crypto'
const R='D:/Projects/Race-game-/',N=JSON.parse(fs.readFileSync('sf/names.json')),PH=JSON.parse(fs.readFileSync('tmp/phinfo.json')),slug=s=>s.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')
const read=f=>fs.readFileSync(R+f,'utf8').replaceAll('\r\n','\n'),write=(f,t,crlf)=>fs.writeFileSync(R+f,crlf?t.replaceAll('\n','\r\n'):t),crlf=f=>fs.readFileSync(R+f,'utf8').includes('\r\n')
const all='scaled to real size, simplified to two levels of detail, painted into one shared picture'
// what it is, parts of the kit, what was changed besides
const SF={st98:['vending machine','vend_a vend_b vend_c vend_d','two machines of the set, one of them in three colours; also in the baked wall pictures'],st114:['bicycle','bike','spokes cut out, several paints'],st101:['electric scooter','scooter'],st104:['mail box','post'],st88:['phone booth','booth','the booth alone'],sh25:['kiosk','kiosk'],
 st13:['traffic cones and warning boards','cone cones panel','single pieces of the set'],st12:['rubbish bags','bag bags','single pieces of the set'],st2:['cardboard boxes','box boxes','single pieces of the set'],st67:['bottle crates','crate','recoloured'],st28:['potted plants','pot_a pot_b pot_c pot_d','four plants of the set'],gr87:['shrub in a tub','tub','recoloured'],
 st106:['site barrier','barrier','one barrier of the set'],ma56:['parking meter','meter'],st19:['red paper lantern','lantern','recoloured'],st57:['white paper lantern','lantern_w'],sh29:['shop sign on a bracket','blade'],ma8:['shrine gate','torii'],ma110:['small shrine','shrine'],
 ro24:['roof air conditioning','hvac','recoloured'],ro19:['roof fans','fans'],ro21:['water tank','tank','one tank of the model'],ro114:['satellite dish','dish'],ro75:['radio mast','mast'],ro46:['roof ducts','duct'],ro97:['wall air conditioner','ac'],ro5:['outside steel stairs','stairs','recoloured'],ro1:['tower crane','crane','without its frame'],
 ro31:['electric meters on back walls','','only seen inside the baked wall pictures'],ma55:['cash machine','','only seen inside the baked wall pictures']}
const CITY=[['bollard','bollard','bollard.glb'],['waste bin','bin','bin-jp.glb'],['road signs','sign_a sign_b','jp-signs.glb']]
const CC0={utility_box_01:['utility box','ubox_a'],utility_box_02:['utility box','ubox_b'],standing_chalkboard_01:['menu board','board'],outdoor_table_chair_set_01:['tables and chairs','tables'],concrete_road_barrier_02:['concrete barrier','jersey'],modular_street_seating:['street bench','bench']}
const OWN=[['trains and overhead line masts','train_h train_c mast_a mast_b'],['bus shelter, market stalls, parking board, wheel stops','shelter stall0 stall1 stall2 stall3 pboard stops'],['tree bed, lamp post, station clock, old green carriage','bed lpost clock tram'],['building site: steel frame, cabin, hoarding','frame cabin fence0 fence1 fence2'],['lit pavement signs with our own pictures','v0 v2 v5 v16 v18 v23 v25 v26 v35 v41 v43 s3 s6 s7 s9 s11 s19 s20 p0 p2 p4 p5 p6 p8']]
const inWalls='pachira_aquatica_01 cardboard_box_01 industrial_wall_lamp metal_trash_can mounted_fluorescent_lights plastic_crate_03 potted_plant_01 power_box_01 security_camera_01 standing_chalkboard_01 utility_box_02'.split(' '),inRooms='BarberShopChair_01 bar_chair_round_01 cardboard_box_01 CoffeeCart_01 coffee_table_round_01 dining_chair_02 drawer_cabinet metal_office_desk metal_stool_01 mid_century_lounge_chair modern_arm_chair_01 modern_coffee_table_01 potted_plant_01 potted_plant_02 round_wooden_table_01 SchoolChair_01 Sofa_01 sofa_02 steel_frame_shelves_01 steel_frame_shelves_02 vintage_cabinet_01 wooden_bookshelf_worn wooden_display_shelves_01'.split(' ')
const WALL='Bricks093 Bricks101 Bricks103 Bricks104 Concrete008 Concrete034 Concrete046 Concrete048 CorrugatedSteel005 Granite002A Granite002B Granite005B MetalPlates005 Plaster001 Plaster004 Plaster007 Tiles133A Tiles136A Tiles138 Tiles141 WoodSiding007 WoodSiding009'.split(' '),GROUND='Asphalt031 Road012A Road013C Concrete034 Concrete046 Granite002A Grass004 Gravel022 PavingStones057 PavingStones081 PavingStones099 PavingStones109 PavingStones111 PavingStones126A PavingStones135'.split(' ')
const SKY=['kloofendal_48d_partly_cloudy_puresky','evening_road_01_puresky'],FONTS='Dela Gothic One, RocknRoll One, Reggae One, Potta One, Yusei Magic, DotGothic16, Rampart One, Train One, Zen Antique, Noto Sans JP, Noto Serif JP, M PLUS Rounded 1c, Mochiy Pop One, Cherry Bomb One, Shippori Mincho B1, Stick, Kaisei Decol, Zen Kaku Gothic New, Anton, Audiowide, Bebas Neue, Lobster, Monoton, Orbitron, Pacifico, Playfair Display, Righteous, Tilt Neon'
const link=id=>'https://sketchfab.com/3d-models/none-'+N[id].uid,file=id=>slug(N[id].name)+'.glb',tick=s=>s.split(' ').filter(Boolean).map(v=>'`'+v+'`').join(', '),ph=id=>'https://polyhaven.com/a/'+id,acg=id=>'https://ambientcg.com/view?id='+id,who=id=>PH[id].authors.join(', ')
for(const id in SF)if(N[id].lic!=='by')throw Error(id+' licence '+N[id].lic)
// ---- 1. the files as downloaded
let bytes=0;const rows=[];for(const id in SF){const b=fs.readFileSync('models/sf/'+id+'.glb'),f=file(id);fs.writeFileSync(R+'sources/city/'+f,b);bytes+=b.length;rows.push(`| \`${f}\` | ${N[id].name.trim()} | ${N[id].author} | CC BY 4.0 | ${link(id)} | ${b.length.toLocaleString('en-US')} | \`${crypto.createHash('sha256').update(b).digest('hex').slice(0,20)}\` |`)}
{const f='sources/city/README.md',c=crlf(f);let t=read(f);t=t.replace('Unchanged downloads from Sketchfab behind every model in `dist/zone/tk_*.glb`.','Unchanged downloads from Sketchfab behind every model in `dist/zone/tk_*.glb` and in the kit of the town (`dist/zone/kit.bin`).').split('\n').filter(l=>!rows.some(r=>r.split('|')[1]===l.split('|')[1])).join('\n').trimEnd()+'\n'+rows.join('\n')+'\n';write(f,t,c)}
// ---- 2. the list in the repo
{const f='docs/city-credits.md',c=crlf(f);if(!fs.existsSync('tmp/oldcredits.md'))fs.writeFileSync('tmp/oldcredits.md',read(f));const t=fs.readFileSync('tmp/oldcredits.md','utf8');const [head,rest]=[t.slice(0,t.indexOf('## ')),t.slice(t.indexOf('## Fetched, not used'))],table=head.split('\n').filter(l=>l.startsWith('| ')&&!l.startsWith('| In the game')),gone=/tk_(vend|bench|shelter|bollard|bin|sign_)/,stay=table.filter(l=>!gone.test(l)),cut=l=>l.split('|').map(v=>v.trim()),col='| In the game | File in `dist/zone` | Source file in `sources/city` | Model | Author | Licence | Link | Changes |\n|---|---|---|---|---|---|---|---|\n'
 const O=Object.fromEntries(fs.readFileSync('tmp/oldcredits.md','utf8').replaceAll('\r\n','\n').split('\n').filter(l=>l.startsWith('| ')&&l.includes('.glb')).map(l=>[cut(l)[3].replaceAll('`',''),cut(l)]))
 const kit=[...Object.entries(SF).map(([id,[what,parts,note]])=>`| ${what} | ${parts?'`kit.bin`: '+tick(parts):'`walls_col`'} | \`${file(id)}\` | ${N[id].name.trim()} | ${N[id].author} | CC BY 4.0 | ${link(id)} | ${parts?all+(note?'; '+note:''):note} |`),
  ...CITY.map(([what,parts,src])=>`| ${what} | \`kit.bin\`: ${tick(parts)} | \`${src}\` | ${O[src][4]} | ${O[src][5]} | CC BY 4.0 | ${O[src][7]} | ${all} |`),
  ...Object.entries(CC0).map(([id,[what,parts]])=>`| ${what} | \`kit.bin\`: ${tick(parts)} | Poly Haven | ${PH[id].name} | ${who(id)} | CC0 | ${ph(id)} | ${all} |`),
  ...OWN.map(([what,parts])=>`| ${what} | \`kit.bin\`: ${tick(parts)} | our own | made for this game | Baghdad Rush | own | | |`)]
 const doc=`# City mode: models, pictures and fonts of the town

The file each Sketchfab model was made from, exactly as downloaded, is in \`sources/city/\` of this repo (not part of the published game). \`node scripts/city-check.mjs\` fails when a model in \`dist/zone\` or a part of the kit has no source file, no row here or no line in \`dist/credits.html\`. All three lists are written by one tool from one table (\`credits.mjs\`, see \`docs/city-look.md\`).

## Single models

Resized to real size, given a second level of detail and repacked with base colour pictures only (KTX2, \`sfbake.mjs\`).

${col}${stay.join('\n')}

## The kit

Everything else that stands in the town, in one file of points and one shared picture (\`kit.bin\`, \`kit.0.ktx2\`, places in \`kit.json\`).

${col}${kit.join('\n')}

## Pictures of walls, rooms, ground and sky

Drawn from these sources with our own path tracer scenes (\`walls_col\`, \`walls_nor\`, \`walls_deep\`, \`rooms\`, \`land_col\`, \`land_nor\`, \`sky_day\`, \`sky_eve\`). All CC0.

- Walls and shop fronts, ambientCG: ${WALL.map(v=>`[${v}](${acg(v)})`).join(', ')}.
- Ground, ambientCG: ${GROUND.map(v=>`[${v}](${acg(v)})`).join(', ')}.
- Things on the walls, Poly Haven: ${inWalls.map(v=>`[${PH[v].name}](${ph(v)}) by ${who(v)}`).join(', ')}.
- Rooms behind the windows, Poly Haven: ${inRooms.map(v=>`[${PH[v].name}](${ph(v)}) by ${who(v)}`).join(', ')}.
- Skies, Poly Haven: ${SKY.map(v=>`[${PH[v].name}](${ph(v)}) by ${who(v)}`).join(', ')}; the evening one regraded.
- Signs, posters, murals, shutters, road marks, lids and grates: our own drawings with invented names. Lettering in fonts under the SIL Open Font License (only pictures ship, no font files): ${FONTS}.

## Used until v16.49

Their source files stay in \`sources/city/\`.

${col}${Object.values(O).filter(l=>/tk_(vend|bench|shelter)/.test(l[2])).map(l=>'| '+l.slice(1,-1).join(' | ')+' |').join('\n')}

`;write(f,doc+rest,c)}
// ---- 3. the page in the game
{const f='dist/credits.html',c=crlf(f);let t=read(f);const by='<a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>',a=(u,s)=>`<a href="${u}">${s.replaceAll('&','&amp;')}</a>`
 let i=t.indexOf('<h2>Tokyo street furniture</h2>'),j=t.indexOf('</ul>',i)+5,part=t.slice(i,j);if(!fs.existsSync('tmp/oldpart.html'))fs.writeFileSync('tmp/oldpart.html',part);part=fs.readFileSync('tmp/oldpart.html','utf8')
 const li=part.split('\n').filter(l=>l.startsWith('<li>')),keep=li.filter(l=>/^<li>(traffic signal|street lamp|utility pole|road-closed|guard rail|subway entrance)/.test(l)),kept=li.filter(l=>/^<li>(bollard|road signs|waste bin)/.test(l)).map(l=>l.replace(/ · [^·]*<\/li>$/,' · '+all+'</li>'))
 if(keep.length!==6||kept.length!==3)throw Error('page: '+keep.length+' '+kept.length)
 const mine=Object.entries(SF).map(([id,[what,parts,note]])=>`<li>${what}: ${a(link(id),N[id].name.trim())} by ${a('https://sketchfab.com/'+N[id].user,N[id].author)} · ${by} · ${parts?all+(note?'; '+note:''):note}</li>`)
 part=`<h2>Tokyo street furniture</h2><p>Real models stand on the streets, walls and roofs of the Tokyo zone. All were resized to their real size, given a second, lighter level of detail and repacked with base colour pictures only (KTX2); further changes are listed with each.</p><ul>\n${[...keep,...mine,...kept].join('\n')}\n<li>From Poly Haven, CC0: ${Object.entries(CC0).map(([id,[what]])=>`${what} ${a(ph(id),PH[id].name)} by ${who(id)}`).join(', ')}</li>\n<li>Trains, overhead line masts, bus shelters, market stalls, tree beds, clock, old green carriage, building site and all lit signs: made for this game</li>\n</ul>`
 t=t.slice(0,i)+part+t.slice(j)
 i=t.indexOf('<h3>Tokyo (beta): Shibuya</h3><ul>');j=t.indexOf('</ul>',i);let list=t.slice(i,j);if(!fs.existsSync('tmp/oldlist.html'))fs.writeFileSync('tmp/oldlist.html',list);list=fs.readFileSync('tmp/oldlist.html','utf8');const p=list.indexOf('<li>Ground and wall surfaces'),q=list.indexOf('<li>Building fronts, shop fronts');if(p<0||q<0)throw Error('list')
 list=list.slice(0,p)+`<li>Walls, shop fronts and ground drawn from ambientCG surfaces, CC0: ${[...new Set([...WALL,...GROUND])].map(v=>a(acg(v),v)).join(', ')}</li>
<li>Things on the walls and in the rooms behind the windows from Poly Haven, CC0: ${[...new Set([...inWalls,...inRooms])].map(v=>a(ph(v),PH[v].name)).join(', ')}</li>
<li>Skies from Poly Haven, CC0: ${SKY.map(v=>`${a(ph(v),PH[v].name)} by ${who(v)}`).join(', ')}, regraded</li>
<li>Signs, posters, murals, painted shutters, road marks, screens and the map: drawn for this game. All shop and brand names are invented; any likeness to a real brand is unintended. Lettering set in fonts under the SIL Open Font License 1.1 (<a href="https://fonts.google.com/">Google Fonts</a>; the font files are not distributed): ${FONTS}</li>
<li>Apart from the twelve billboard designs named above, no AI-generated pictures or models. Landmark buildings are simplified shapes made for this game.</li>\n`
 t=t.slice(0,i)+list+t.slice(j);write(f,t,c)}
console.log('files',rows.length,(bytes/1e6).toFixed(1)+' MB')
