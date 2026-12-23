# The city's look (since v16.50)

Owner's order, 2026-12-22: check the whole open world, rebuild its look from the start with better textures and real models, "totally different". The map stays. Night was fine; day and
sunset must become just as good, and every weather. The camera must not pass through buildings and objects, in the city and on the race tracks. Built on branch `shibuya-next` from v16.49.
Undo: tag `checkpoint-v16.49` (main), `checkpoint-v16.49-pages` (gh-pages), or `git revert -m 1` of the merge.

What did not change: the streets and their driving graph, road widths, paint, the driving physics, the 12 approved anime campaigns. Since v16.57 cars of real makes drive through the town and real
trains run on its lines: `docs/city-traffic.md`. No pedestrians and no drivers before the owner brings his own idea for them.

## How the town is made now

| Part | File | What it does |
| --- | --- | --- |
| Buildings | `dist/zone/building.js` | One building from its outline: shops of 5.4 m or whole fronts of 10.8 m, storeys, parapets, roofs, canopies, sign boards, blade signs, big names on the roofs (`crowns`), five kinds of district (`BOLD`, `STEEL`, `GRAND`, `HIGH`...), closed shops with painted shutters. Also says what is solid for cameras |
| Chunks | `dist/zone/tokyo-build.js`, `tokyo.js` | Chunks of 250 m; the houses beyond the zone and every carriageway are one chunk built at load |
| Builder | `dist/zone/builder.js`, `beside.js` | Since v16.51 the shapes of the chunks are worked out beside the page, in a worker, with the same code (`sametown.mjs`: 1,255 arrays, all equal). The page asks for the nearest, takes what has come and only sets it up. No worker, a silent one or a dead one: the page builds in slices as before. The worker ends when nothing is asked for a while and when the town is left |
| Opening flight | `dist/zone/flight.js`, `begin()` and `arrive()` in `dist/race.js` | Since v16.51: nine seconds from the great screen back over the crossing and the railway, down behind the car. Once a visit; any key, tap, button or Skip ends it and the car drives. Not for people who ask for less motion; `?noflight` leaves it out. New points in the path: check with `flight.mjs` (solids and wires) |
| Trees | `Z.turn` in `zone.json`, `pruned()` in `dist/flora.js` | Since v16.51: every tree is turned so that no branch hangs low over a lane, the street oaks have no leaves below 3.7 m (of a tree 12 m high). Since v16.52 the cut rises away from the trunk and takes a clump of leaves as a whole, so none hangs in the air without its twig. Leaves lower than 3.1 m over the lanes: 14,170 points before, 433 now |
| Walls | `dist/zone/walls.js` | 48 wall pictures of 10.8 m by one storey. High and Ultra look into the depth of the wall (relief, with true sides of frames and pillars), rooms stand behind the glass, the sun falls into frames and balconies, the glass mirrors the town. Performance, Balanced and phones take the short way (`LEAN`): no relief, one picture less per point. Since v16.52 the shine of lamps is limited (a pane was 450 times white in one point: sparks) and white letters in the pictures are held back at night, or their glow drowns them |
| Depth | `walls_deep.0-2.webp` | How deep every point of a wall lies, exact and apart from the normals (packing bent it, frames came out wavy) |
| Light | `dist/zone/light.js` | One picture in space (4 m, 20 heights): how much sky a place sees and from where, the sun coming back from walls and street (`light_a`, `light_b`), at night the light of 48,622 signs and lamps (`light_n`). Read by walls, ground, road, props, trees and cars. `cover.webp`: what the rain meets first |
| Ground | `dist/zone/land.js` | Pavements laid along their street (`foot.webp`: r open sky, g height, b age and turn of the tar; `stone.webp`: which stone, true distance to the edge), kerbs, paint, 5,201 lids, grates and marks (`marks.json`). The road shares mirror, rain, puddles and wakes with the race road. Without a mirror wet streets show the lights as upright strands (`strands()`) |
| Signs | `dist/zone/signs.js`, `signs*.ktx2` | 158 invented signs and prints in one picture. Codes on the sign mesh (`tone.a`): 0 picture, 1-12 screens, 20 line of light (night), 21 day and night, 30 plain paint, 31 picture on a shutter, 32 poster, 33 paint with slats |
| Things | `dist/zone/kit.js`, `kit.bin`, `kit.json`, `kit*.ktx2` | 88 kinds of things, 13,905 places: vending machines, bicycles, scooters, planters, boards, bins, air conditioners, tanks, masts, tables, building sites, a shrine, a night market. All in one file of points and one shared picture, drawn in very few calls. `reachOf`: how far the real model reaches before a light card takes over (painted cards farther, because they show it most; what stands in town only a few times never becomes a card). Kind 4 of a point: cut out and painted (far bicycles) |
| Loose things | `dist/zone/knock.js` | Cones, boxes, bags, boards, bins, bicycles, tables fly when a car hits them, land, roll out, and stand in their place again when the car is far away. They do not slow the car much and never block it |
| Maps | `dist/zone/minimap.js`, `bigmap.js`, `route.js` | Small map, full map with the pin, the way along the roads (plain numbers, runs in node: `scripts/route-check.mjs`). Since v16.58: always near the shortest lawful way, its length on the map, over the pin and at the top left; another road: a new line within half a second. In the full map the left stick (or D-pad, arrow keys) moves a free sight, A or a press on the stick pins, X removes, triggers zoom, the right stick moves the map |
| Traffic | `dist/zone/traffic.js`, `fleet.js`, `nearcars.js`, `trains.js`, `lanes.json` | Since v16.57: cars, their lanes and signals, trains. All in `docs/city-traffic.md` |
| Life | `dist/zone/life.js` | Signals with a 44 s round, falling blossom and petals on the ground, red lamps on towers |
| Skies | `sky_day*.webp`, `sky_eve*.webp` | Own skies of the city; the sun stands where it stands over Shibuya |
| Look | `LOOKS.tokyo`, `tokyoEve`, `tokyoNight` in `dist/look.js` | Sun, air, grading; `cityEye` in `tokyo.js` opens the eye in dark lanes |
| Sky window | `openSky` in `dist/race.js`, `changeSky` in `dist/scene.js` | Time of day and weather changed on the spot, without leaving the city: button Sky, key T, or "Time and weather" in the pause window. Photo Mode's time of day uses the same way |
| Cameras | `dist/solid.js` | Everything a camera may not pass through, city and all tracks, in one index. New scenery enters itself through `userData.solids`, `posts`, `plants` or `fillSolids` |
| Hills | `ground`, `onGround` in `dist/mode.js` | Height of the road under a place (0 on race tracks). Tyre marks, smoke, spray, wakes and light trails lie on it |

Also new in the town: 1,950 -> 3,133 houses (the real ones around the zone took the place of the invented far blocks, trees between them), three heights of Mark City corrected, Miyashita tubes,
pillars under every deck, fronts and names for the big shops, tree beds, 8 car parks (160 bays), a yard to drift in (249,-282), the shrine (540,235), the night market (151,40), the green
the clock (24,33), 20 groves. All names and brands are invented; real names from the map never ship.

Three kinds of light stay fixed while driving: one static sun shadow (`tokyo.js`), the light volume, and the lamps of the car. `owns(material,{name:texture})` in `light.js` names a picture that only a shader
knows, so `clearTrack()` frees it: use it for every new one, or the pictures of the city stay in memory after the garage.

The page forgets the shapes of a chunk once the graphics card has them (`handOver` in `tokyo.js`), so nothing may read `geometry.attributes...array` of a chunk later. After a lost graphics context the chunks are built
again (`renew`) and the light of the sky is made again (`relight()` in `scene.js`), checked with `losetest.mjs`.

## Rules that are easy to break

- The order of `Z.buildings` is fixed: `fronts.js` names houses by number, id and edge. A house that must not be drawn gets `gone:1`. After any change: `scripts/city-doors.py`.
- At most 16 pictures per material (15 used). Nothing with `new` in the frame loops.
- What stands on the pavement must be in `collide.png` too: `furnish.mjs` writes both. Never draw a thing by hand into only one of them.
- Pictures for the graphics card: at most 11 million points per KTX2 file (the packer's limit), so long strips come in parts.
- `tokyo-build.js`, `building.js`, `signs.js`, `fronts.js` and `entrances.js` run in the page and in a worker: no `window`, no `document`, no three.js, nothing that is not in `zone.json`.
- After a new or moved tree (`Z.trees`, `+trees` in `kit.json`): `node tools/treeturn.mjs write`; the city check says so when the numbers do not fit.
- The blue light over the car (`rim` in `scene.js`) is held down close to walls (`BEGIN` in `walls.js`); without that it burns white spots into bridges.
- Every kit thing needs its row in `docs/city-credits.md`, its line in `dist/credits.html` and its source in `sources/city/`. `node tools/credits.mjs` writes all three from one list; `scripts/city-check.mjs` part 4 checks them.

- Nothing may lie in one plane with something else: it flickers while driving. A flag, board or sign keeps 1 cm and more from what is behind it. `scripts/city-faces.mjs` (in `npm test`) finds walls and signs, `coplanar.mjs` every kind of face with its place.
- The dry road mirrors as the race tracks do, by the owner's order ("asphalt on dry days must match the race tracks exactly"; `docs/city-mode-handoff.md`, order of 2026-12-20 E and older items G). The numbers are the tracks' own (`waterfilm.js`): `SHINE` in `zone/tokyo.js` = near the car, how much more at the flattest,
  how late that comes, how blurred. Compare with `tune.mjs` (several strengths side by side) and `tmp/trackroad.mjs` (the same light on a race track). Their tar has no shade by day at all; ours keeps the shadows, but `LIFT` makes dry tar in the shade 0.9 of its sky light brighter by day (v16.54) and 1.0 at sunset (v16.55), sunlit tar stays as it is.
  The houses stand in the mirror on Balanced, High and Ultra in every light (`all` in `scene.js`). A dull road as in photos is `TAR` 1.65 / 2.4 and `SHINE` `[.012,.34,11,.042]` / `[.02,.42,6.2,.042]` for day / sunset and `LIFT` 0 (then `const all=tier>1&&sunset||...` in `scene.js` keeps the houses out of the mirror by day, 50 draws less). It needs his yes.
- Blurred mirrors (road, wet stone) take their taps with `even()`, never with white noise, and cap each tap at 1.15: otherwise a lamp turns into grain.

## Bake again

Everything that baked the pictures is in `sources/city/tools/` (copy of `D:/Projects/_shibuya`, where the big inputs also are). Paths in the scripts point to that folder; its `README.md` lists what else is needed.
All commands run from the work folder.

- **Walls** (modules in `bake/ground.js`, `upper.js`, `special.js`): `PORT=8420 node tools/facade.mjs <names> 4096 160`, look with `node tools/lit.mjs shots/st.jpg 1200 <names> 2`, then `node tools/pack.mjs walls_col 0|1|2|3|4`, `walls_nor 0|1`,
  `walls_col_s 0|1`, `walls_nor_s 0`, and always `node tools/depth.mjs`. Rooms: `tools/rooms.mjs`, `pack.mjs rooms`.
- **Ground**: `tools/landdraw.mjs`, `tools/landpack.mjs col|nor|col_s|nor_s`.
- **After a change of the town** (houses, signs, things), in this order:
  1. `node tools/signs.mjs && node tools/packsign.mjs` (only for new signs)
  2. `node tools/lots.mjs`, then `py/ring.py` (writes `zone.json`), then `scripts/city-doors.py` in the repo
  3. `FINE=.80 node tools/kit.mjs` (only for new things), then always `node tools/kitpaint.mjs <kit.bin> bike`, `node tools/kittone.mjs <kit.bin> ac=208`, `node tools/kitturn.mjs <kit.bin> barrier 225`:
     they mend the light cards of these three, and a new bake loses it. Then `py/ringtrees.py`, `node tools/furnish.mjs`
  4. `node tools/buildtest.mjs` (builds the town in Node, finds faults, writes the list of lights)
  5. `node tools/light.mjs` and `node tools/light.mjs neon light/lights.json`, copy `light/sky_a.webp`, `sky_b.webp`, `light_n.webp` to `dist/zone/light_a.webp`, `light_b.webp`, `light_n.webp`
  6. `py/stones.py`, `node tools/cover.mjs`
  7. `node tools/treeturn.mjs write` (trees or streets changed), `node tmp/flight.mjs out.jpg day` (houses, wires or trees near the crossing changed)
  8. `node tmp/onroad2.mjs` (must find 0), `node scripts/city-check.mjs`
- Do not run `tools/pavemap.mjs` for `foot.webp` without comparing: later steps corrected the file.

## Look and check

`PORT=8301 node tools/look.mjs out.jpg <day|sunset|night|dayrain|sunsetrain|nightrain> <columns> <width> <view>...` renders free views in the real game (names in `spots.mjs`; heights count from the ground). `tour.mjs` takes a
driver's picture every few metres of every street. `pickat.mjs` tells what a point of a picture is. Tests: `camtest` (camera against every wall), `flytest` (drone), `knocktest`, `skytest`, `backtest`, `losetest`, `leaktest`, `speed`.
Since v16.51, in `tmp/`: `flight` (path of the flight, sheet of pictures), `flightlive`, `flightsee` (the flight in real time, also upright), `trackstart` (a race on a track and the city start as they should), `sametown same|missing|silent|dies` (the worker), `leavetest`
(the worker rests, returns, ends), `loadtime`, `loadprof`, `workermem`.
Since v16.52: `flicker` (time stands still, the car creeps 1 mm a picture: what is drawn properly changes evenly), `poptest` (what changes shape while driving), `sparks` (points far over white), `coplanar` (faces in one plane, no browser), `pickcar` (what a point of the driving picture is, and what lies right behind it), `backwall` (the car reversed into a wall, all over the town: where the camera goes), `tune` (v16.54, was `shine`: any value of the town side by side), `tmp/samelook.mjs` with `py/samelook.py` (are two versions the same to the pixel?). A test that reads the shapes of the houses must keep them: `KEEP` in `camtest.mjs` and `flytest.mjs`. Tests start without the flight unless they ask for it (`fly:true` in `game.mjs`).

Results for v16.50 (this PC, real graphics card; no phone):

- Looked at: every view of the day tour (692), large parts of the sunset, night and rain tours, all test places in all six lights, phone profile in rain by day, sunset and night.
- Camera: 155,340 steps along every street, 0 inside a wall; 323 free flights, 0 through anything. Race tracks: 0 of 680,000.
- Driving bot: 452 streets both ways, 50.22 km, 0 stuck, 0 collisions. City check: 1,905 doors, 13,906 things, nothing over the lane.
- Race tracks against v16.49: 285 pictures, the same but for two stands of Abbey GP (moved off the road on purpose) and the crash camera that now keeps out of things.
- Numbers: "City look (v16.50)" in `docs/performance.md`.

Results for v16.51: all 312 views of the sunset, night, rainy day and rainy night tours looked at too; the flight touches nothing (nearest wire 9.7 m); camera and drone tests again, with the shapes kept: 155,340 steps, 0 inside, 323 flights, 0 through; a graphics reset gives the same picture;
races on the tracks start as before (briefing, 10 s flyover, lights). Numbers in `docs/performance.md`.

Results for v16.52: flicker by day, 470 places on High: median of the worst block 2.2, two over the limit of 9 (one window frame seen close up each), v16.51 had a third over it; phone profile 157 places, none over. Jumps over 3 km: High 26.6 -> 5.0, phone 14.3 -> 6.0. Walls and signs in one plane: 34 places -> 0. Camera 155,340 steps, 0 inside;
323 flights, 0 through; the car backed into a wall at 160 places: the camera rises over the tail, never inside the car, 2.7 m away at the least. Things still fly and lie where they should (`knocktest`). Same speed as v16.51.

Results for v16.54: by day 312 views (half on High, half on Balanced) and at sunset 210 on Balanced, all looked at; night, sunset and rain on High equal to v16.53 to the pixel (24 pictures).

Results for v16.53: 312 views by day and 312 at sunset, all looked at; the 56 barriers on the rim from the driver's seat: the town goes on behind each (bare ground begins 95 m and more outside, nobody gets there). Flicker, sparks and speed as in v16.52. Night the same picture.

Since v16.57: tests and results of the cars and trains are in `docs/city-traffic.md`; `vscost` measures two versions against each other by turns.

Open: real phone, a real controller, sounds by ear. Backs of the big billboards are plain grey. The town takes 358 MB on the phone profile (v16.49: 222), less than Abbey GP (416) and Dusk Marina (455).
