# CHANGELOG.md - Baghdad Rush / World Tour

History, moved out of `AGENTS.md` on 2026-12-17 so that file stays short. The text below is unchanged unless noted. Rules and the
current state live in `AGENTS.md`. Older notes describe their own release and can be out of date: "this file" in them means `AGENTS.md`.

## Change log (newest first)

- 2026-12-23 v16.58 traffic flows published (main merge 473660a, Pages c492e3b). Release checks passed, including 64 scenery comparisons. Verified the live label and all 851 hosted files.

- 2026-12-23 v16.58 traffic flows, branch `traffic-2` from v16.57. Claude, the owner's order of the morning after trying v16.57: a car that is hit must find back to the road and go on; cars must not pile up at the edge of the map; they must pass his car when it stands in the road; the distance along the chosen road at the pin and a new one when he takes another road; the pin by the stick of the controller. Nothing else touched; the physics of a blow stay as they are, he wants to improve them later.
  - Hit cars: a light touch only shoves the car in its lane; after a blow it slides, thinks, and drives back into a lane by itself, in reverse too (new `zone/weave.js`, a hybrid A* in small slices). Before, it stood there with its hazard lights until nobody looked. Found on the way and repaired: with the player's car still touching it, one in ten began again and again for ever.
  - Player in the road: change of lane, or out over the middle line, or round him by hand; behind him only at a red light, or where the street is too narrow for two.
  - Edge of the map: the reason was the row of yellow barriers across every road. They sink before a car and rise behind it; cars drive out of sight and others come in the same way (`lanes.json` with 66 outer pieces).
  - Pin: the short way (narrow streets and corners cost less than before), its length at the sight, over the pin and at the top left; on another road a new line within half a second with "New route" and the new distance; "Turn round" when he stands the wrong way.
  - Full map with a controller: the left stick moves a free sight over the map (before, the cross was fixed in the middle and the whole map could not be reached), A or a press on the stick pins, X removes, triggers zoom, the right stick moves the map. Arrow keys too.
  - Checks: `scripts/traffic-check.mjs` now also runs with the walls of the town: blows, a parked player, crashes with the player staying there, the edge (v16.57 fails it); `scripts/route-check.mjs` compares with the shortest lawful way.
  - Not checked: a real phone, a real controller. Undo: `git revert -m 1` of the merge, tag `checkpoint-v16.57`.

- 2026-12-23 v16.57 real traffic published (main merge 15b9dec, Pages 7bce3b8). Release checks passed, including 64 scenery comparisons. The live label and all 850 hosted files matched.

- 2026-12-22 v16.57 real traffic, branch `traffic` from v16.55, with v16.56 merged in. Claude, the owner's orders of the afternoon and evening: cars of real makes from Sketchfab that keep to roads, marks and lights, and real trains on their rails instead of the green carriage in the plaza; full quality, clear interiors, sports cars very rarely, no drivers and no people for now. How it is made, what was left out and why: `docs/city-traffic.md`; numbers: `docs/performance.md`.
  - Cars: 14 everyday kinds of nine makes (Toyota, Honda, Suzuki, Mazda, Volkswagen, Hyundai, Nissan, Lexus, Subaru) and, 6 in 1,000, four sports cars of the garage. A fixed number: 14 on Performance, 20 on Balanced, 28 on High, 32 on Ultra. Full models with their interior close by, light and very light ones by the game's own distance table, same packing (meshopt, KTX2). Wheels turn and steer, lamps, brake lamps and indicators work, Japanese plates with invented numbers, steering wheel on the right.
  - Driving: 326 lanes, 469 ways through junctions, 58 signal groups, right of way, stop signs, changes of lane, a way round what stands in the road. They choose their way at random, leave at the rim and come in again there. A car that is hit slides, then drives on or puts its hazard lights on. New arrows on the road by lane. Setting "City traffic": Off, Few, Normal.
  - Trains: one real model ("Semi-Modern Train" by Yarek212, CC BY 4.0) cut into carriages of 20 m with four doors a side, with our own signs, maps and invented ads inside. Green, orange, teal and the yellow one on the high viaduct, 6 to 11 carriages, on the real tracks by a timetable. The old carriages and the tram are gone from `kit.bin`.
  - Photo Mode goes on drawing until cars, trains and houses near the drone have come in (`S.userData.loading`); its drone cannot fly through cars and trains.
  - The city check looks at every car and train too: files there, author and licence in `docs/city-credits.md`, line in `dist/credits.html`, no file without a name.
  - Checked: every part of `npm test`, with 32 minutes of traffic (nobody touched, no red light, nobody stuck); every kind and the trains looked at from close by in several lights, on all four tiers and in Photo Mode; blows with real keys; city, race and city again; a graphics reset; the opening flight.
  - It costs more than the 10 % once planned: phone profile +10 to +24 % a picture, High +10 % (+30 % beside a train). The setting takes it back.
  - Not checked: a real phone, a real controller, sound by ear (cars and trains make no sound yet). Undo: `git revert -m 1` of the merge, tag `checkpoint-v16.56`.

- 2026-12-22 v16.56 whole car published (main merge 9bfa3ff, Pages 471ea4f). The return-to-city check and 64 scenery comparisons passed. The live label and all 752 files matched on retry after WorkerPool.js was temporarily unavailable.

- 2026-12-22 v16.56 whole car, branch `car-body` from v16.55. Claude, a fault found while testing the traffic: after a race, back in the city, the player's car had no body, only its window frames, lamps and driver (seen by day and in rain at night, on Balanced and Performance). It came with the town's light on the cars in v16.50: v16.49 passes the new check, v16.51 and v16.55 fail it.
  - Cause: three.js keeps one set of shader values for a material, the one of the shader built last, but uses shaders it built before again. In the city a car wears the town's light. After the garage and a race it got its old town shader back, with the values of the track: 14 pictures and numbers were missing, two kinds of picture shared one place, and WebGL refuses such a draw (`GL_INVALID_OPERATION`, 256 times).
  - Repair: fourth change in `scripts/three-patch.mjs`: a new set takes over what the set before it held and it lacks itself. Costs nothing per picture. It also covers rain on a car in a second wet race.
  - New release check `scripts/perf/back.mjs` (city, garage, a race, the city again; day on Balanced, rain at night on Performance): no shader may miss a value, the graphics card may refuse nothing. v16.55 fails it with 29 and 34 materials.
  - Undo: `git revert -m 1` of the merge, tag `checkpoint-v16.55`.

- 2026-12-22 v16.55 pin and route published (main merge f13bf99, Pages 4c9ead7). Release checks passed with 64 scenery comparisons. The live label and all 752 hosted files matched.

- 2026-12-22 v16.55 pin and route, branch `golden-hour` from v16.54. Claude, the owner's order of the afternoon: a pin on the city map with a line along the roads only, never through houses; the green carriage does not belong in the plaza. Traffic with real makes and real trains (the same order) come next, see "In work" in `AGENTS.md`.
  - Pin: tap a place on the full map (mouse, touch, Enter on the keyboard with a cross, A on a controller; D-pad up opens the map now, nothing on a controller did before). Tap the pin, press Delete or X, or use the button to take it away. A double click still only zooms. Near a named place the pin takes its name.
  - Way: shortest along the driving graph of `zone.json`, one-way streets count, small streets and U-turns cost more (`zone/route.js`, no page in it). Blue line on the full and on the small map, the next turn with its distance and the whole rest at the top left. Another street taken: a new line after 0.8 s. "Arrived" within 9 m, then all of it goes away. The pin stays while the map is shut and during a visit to the garage.
  - `scripts/route-check.mjs` (new, in `npm test`): 600 random trips, every 4 m of each lies on a road, none runs more than 30 m against a one-way street where a lawful way exists, a car that follows arrives, one that leaves it gets a new line. 4,000 trips run by hand: no fault.
  - The green carriage is gone from the plaza at (16,75), from the drawing, from what is solid and from the light of the night. Everything else stands where it stood (compared entry by entry). Its model stays in `kit.bin` until the kit is built again.
  - Sunset: the tar in the shade is grey like the road of the tracks there too (`LIFT` 1 at sunset), it was almost black. The red star on some shutters is a round sign of an invented star shop now: a red star can be read as a political sign.
  - Checked: 28 views by day, at night, in rain, on High, Balanced and Performance against v16.54 (only the carriage and the edges of re-packed letters differ), the whole town at sunset on High and Balanced (465 pictures, looked at), flicker at sunset (412 places, one over the limit), all of `npm test`, the release checks. Pin and line by touch, mouse, keyboard and a simulated controller. The line costs 0.1 ms a picture with the processor six times slower.
  - Not checked: a real phone, a real controller, sound by ear. Undo: `git revert -m 1` of the merge, tag `checkpoint-v16.54`.
- 2026-12-22 v16.54 bright streets published (main merge 2e1e3d6, Pages 478902b). The first scenery run hit GL_OUT_OF_MEMORY while other test browsers were open. The isolated rerun passed 64 of 64. Verified the live label and all 751 hosted files.

- 2026-12-22 v16.54 bright streets, branch `day-tar` from v16.53. Claude, the same overnight order (day as good as night) and the owner's rule for the city's road ("asphalt on dry days must match the race tracks exactly"): v16.53 took over the tracks' mirror, this one their grey.
  - By day the tar in the shade of the houses was almost black (40 to 60 of 255); the road of the tracks is a medium grey and knows no shade (about 145). It is grey asphalt with its cracks and its mirror now (75 to 100), shadows stay visible, sunlit tar is unchanged (it matched already). Patches and painted lines go with it. `LIFT` in `zone/tokyo.js`, `BACK` in `zone/land.js`. Only dry days: rain, sunset and night are unchanged.
  - Balanced: the houses stand in the dry road by day and at sunset too, as on the tracks and as on High and Ultra (at night they already did). It had left them out to save work. A drive on the phone profile (processor 4 times slower): 18.2 ms a picture instead of 17.5 by day, 18.2 instead of 17.8 at sunset, the night 18.6. Performance has no mirror, as before.
  - Checked: the whole town by day on High and Balanced (312 pictures) and at sunset on Balanced (210 pictures), all looked at; night, sunset and rain on High are the same as v16.53 to the pixel (24 pictures); flicker by day on High as v16.53 (235 places, median 2.2, the same 2 over the limit), on Balanced none of 236 places by day and at sunset; High 5.7 to 5.9 ms a picture against 5.7; `npm test`, the release checks and the service worker test.
  - Undo: `git revert -m 1` of the merge, tag `checkpoint-v16.53`.
- 2026-12-22 v16.53 mirror roads published. Main merge f182ba0 and Pages 7b3780e. Release checks passed, including 64 scenery comparisons. The live label and all 751 hosted files matched.

- 2026-12-22 v16.53 mirror roads, branch `mirror-roads` from v16.52. Claude, the same overnight order ("the morning and afternoon to be just as good" as the night) and the owner's older orders for the city's road (2026-12-20 E, 2026-12-21 G: "asphalt on dry days must match the race tracks exactly"). v16.50 to v16.52 had missed those: their dry road mirrored 3 to 5 % in front of the car, the tracks 14 to 25 %.
  - Dry road by day and at sunset: strength and sharpness of the mirror are the race tracks' own (`waterfilm.js`), compared at eight distances from 3 to 100 m: day 14 to 29 %, sunset 25 to 52 %. Trees, signs, pillars and the evening sky stand in the road. Numbers: `SHINE` in `zone/tokyo.js`. Night is unchanged (pictures compared: only leaves and moving signs differ), rain never mirrors less than a dry road.
  - A yellow evening sky looked olive on dark tar, most of all on Balanced: its mirror picture turns a little towards copper, in the evening only.
  - Wet pavements showed bright lamps and signs as coarse grain. Now a soft glow in the sign's own colour (taps spread evenly, brightness capped as on the road; two taps instead of one on Balanced).
  - Checked: tour of the whole town by day and at sunset, 312 views each, all looked at; the 56 barriers on the rim seen from the driver's seat (the town goes on behind each); High, Balanced, Ultra, phone profile; flicker 470 places, median 2.0-2.2, 2 over the limit as in v16.52; no new sparks; same speed (High 5.8 ms, v16.52 beside it 5.8-5.9 ms). Not checked: a real phone, a real controller, sound by ear.
  - The dull road of v16.52's notes (`mattroad.py`) is gone from `sources/`: it is only other numbers now, see `docs/city-look.md`. It needs the owner's yes. Undo: `git revert -m 1` of the merge, tag `checkpoint-v16.52`.
- 2026-12-22 v16.52 calm city published. Main merge e719104 and Pages 18f8d97. Release checks passed, including 64 scenery comparisons. The live label and all 751 hosted files matched.

- 2026-12-22 v16.52 calm city, branch `city-calm` from v16.51. Claude, the same overnight order. The town stands still while you drive: nothing flickers, jumps or sparkles. How it is made: `docs/city-look.md`.
  - Flicker: walls of two houses lay in one plane (Mark City and its neighbour 349 m2, Shibuya Beam, a shop block 56 m2: map data, `zone.json`), so did flags, signs and ledges. All moved apart. Deep window frames no longer fall into combs, and no pane throws a spark of 450 times white back at the night (limits in `walls.js` and `kit.js`).
    Measured with the car creeping 1 mm a picture: a third of the places over the limit before, 2 of 470 now (the edge of a window frame seen close up).
  - Things that changed shape right beside the car: guard rails, bicycles, stairs and the like keep their real model farther out (`reachOf` in `kit.js`), far bicycles have their colour, far barriers stand straight. Sum of the jumps over 3 km: High 26.6 -> 5.0, phone 14.3 -> 6.0. Same speed (High 5.7-5.8 ms, phone profile 17.6-17.8 ms, both versions).
  - Night: the white letters of floor directories and shop signs stay readable, their glow drowned them.
  - Trees: clumps of leaves hung in the air where v16.51 had cut their twig. The cut rises away from the trunk now and takes a clump as a whole (`pruned` in `flora.js`); trees turned again, 433 points of leaves lower than 3.1 m over the lanes (781 in v16.51, 14,170 before).
  - New rule in `npm test`: no wall and no sign may lie in one plane with another (`scripts/city-faces.mjs`, part 8 of the city check; v16.51 has 34 such places).
  - Tried and taken out again: a dull dry road by day, as in real photos. The owner ordered the tracks' mirror road for the city (2026-12-20 and 2026-12-21), so the road stays as it was. Ready as `sources/city/tools/py/mattroad.py` if he wants it.
  - Not checked: a real phone, a real controller, sound by ear. Undo: `git revert -m 1` of the merge, tag `checkpoint-v16.51`.
- 2026-12-22 v16.51 first flight published. Main merge a57436e and Pages d44fd03. Release checks passed, including 64 scenery comparisons. The live label and all 751 hosted files matched.

- 2026-12-22 v16.51 first flight, branch `city-flight` from v16.50. Claude, the same overnight order (it should amaze, and be a joy to drive). How it is made: `docs/city-look.md`; numbers: `docs/performance.md`.
  - Opening flight: from the anime face on the great screen back over the crossing and the railway, down behind the car, nine seconds, ending exactly in the race camera. Once a visit; any key, tap, controller button or Skip ends it, a driving key drives at once. `?noflight` leaves it out, "less motion" too. The race tracks keep their own flyover, unchanged.
  - Houses built beside the page in a worker (`zone/builder.js`, `zone/beside.js`), same code, same shapes (1,255 arrays compared, all equal). Phone profile: the whole town stands at 15.1-15.7 s after opening instead of 26.5-28.7 s, the drive starts 0.8 s earlier. Tested without a worker, with a silent one and with one that dies: the page builds as before.
  - Trees: branches hung low over the lanes and through the camera (a cherry in the middle of a lane at (598,222)). 511 trees turned, the street oaks trimmed below 3.7 m: 95 % fewer leaves under 3.1 m over the lanes. `city-check.mjs` says when the turns are out of date.
  - The blue light over the car no longer burns a white spot into a bridge or wall beside it. Boxes on the roofs are grey, not pastel.
  - Checked: `npm test`; camera 155,340 steps, 0 inside, drone 323 flights, 0 through (both tests keep the shapes of the houses now, which the page itself forgets since v16.50); graphics reset; flight on PC, on a phone held sideways and upright; races on the tracks start as before; `npm run release`; the published files with the service worker on (first visit, second visit from the store, a visit without a network: the worker builds the town each time, 6.1 / 2.5 / 2.7 s on this PC). No real phone.
- 2026-12-22 v16.50 new tokyo published on the owner's order. Main merge 24669fd, Pages a8c7b7c. Build and release checks passed, including 64 scenery comparisons. Verified the live label and all 748 hosted files.

- 2026-12-22 v16.50 new Tokyo, branch `shibuya-next` from v16.49. Claude, the owner's overnight order: check the whole open world, rebuild its look from the start with better textures and real models, day and sunset as good as night, every weather, no camera through things. The map is unchanged. How it is made: `docs/city-look.md`; numbers: `docs/performance.md`.
  - Houses: 48 wall pictures modelled and baked from CC0 photo materials, real depth and rooms behind the glass on High and Ultra, shops of 5.4 m, big fronts, roofs with tanks, machines and masts, 158 invented signs, painted shutters, big names on roofs, doors for 1,905 houses. 3,133 houses instead of 1,950: the real ones around the zone took the place of the invented far blocks.
  - Light: how much sky and returning sun every place gets, worked out for the whole town; at night 48,622 signs and lamps light walls, streets, trees and cars. Own skies, sun at its true place, air, grading, an eye that opens in dark lanes. Rain stops at roofs and bridges; wet streets mirror the town, on phones as upright strands of light.
  - Ground: pavements laid along their street, tar with age and patches, 5,201 lids, grates and marks, tree beds.
  - Things: 13,906 in 89 kinds, most from 43 Sketchfab models (CC BY 4.0) and Poly Haven (CC0): machines, bicycles, scooters, planters, boards, building sites, car parks, a shrine, a night market, a drift yard. Light ones fly when a car hits them and are back in their place later. Trains on the real lines, signals that change, falling blossom, red lamps on towers.
  - Sky window: time of day and weather changed on the spot (button Sky, key T, pause window). Photo Mode uses the same way.
  - Tyre marks, smoke, spray, wakes and light trails lie on the hills now, not at height 0.
  - Mark City: three heights that OpenStreetMap had wrong corrected. 20 files of the old look deleted (13.4 MB, in git history).
  - Checked (this PC, no phone): 285 pictures of all eight tracks against v16.49, the same but for two moved stands and the crash camera; bot 904 runs, 50.22 km, 0 stuck, 0 collisions; camera 155,340 steps, 0 inside; `npm test` and `npm run release` pass (`scripts/perf/scenery.json`: Abbey GP recorded anew because of the two stands, the other seven tracks unchanged). The city costs a phone more than v16.49 and stays under Dusk Marina in time and memory.
  - Models came through the repo's fetch workflow (run 50942235961): started by pushing the branch `fetch-city-models` with the saved login (branch deleted again); the workflow replaced the public `inbox` branch (now 7e9ac22, the old state is the local tag `inbox-2026-12-21b`).
- 2026-12-22 cameras (part of v16.50). Claude, the owner's order: no camera goes through things any more, in the city and on all eight tracks. New `dist/solid.js`: one index of everything solid (houses, bridges, stairs, pillars, stands, rocks, trees with trunk and crown, lamps, signs, banners, barriers, boats).
  - Race camera (chase, immersive, replay): hangs on an arm that shortens or rises before a wall is reached and comes back slowly. Photo Mode's drone uses the same index; in the city it now knows the hills (height and "look at my car" were wrong there).
  - Checked by test: 155,000 camera steps along every street of the town and 680,000 on the tracks, none inside a wall; 323 random drone flights in the town and 2,170 on the tracks, none through a mesh (checked with rays); the road itself is free everywhere; the intro flight touches nothing on any track. Cost: 0.03 ms a picture, the index is read in small steps (8 ms in the town, 90 to 430 ms on a track, spread over the start).
  - Abbey GP: two grandstands reached over the race road in bends (one stood with a post on it). They stand behind the barrier now.
- 2026-12-22 v16.49 published on the owner's order. Main merge f4064ac and Pages 7065546. The rebuild matched the tested files and the live label shows one player. All 725 hosted files matched the service worker manifest.

- 2026-12-22 v16.49, branch `remove-split-screen`. Claude, the owner's order: split screen removed completely, nothing else changed.
  - Gone: `split.js`, its garage button, lobby, lanes, styles and icon, and every two-player path: two views and two wakes in `scene.js`, second player in `grid()` and `simulate()` (`circuit.js`), two winds in `motor.js`, split parts of `briefing.js`, `chase.js`, the race map, `localCourse` in `tour.js`. The `solo` flag is gone: every race is solo.
  - The wind sound keeps its centred panner on purpose: without it the wind could play louder than before.
  - `physics.mjs`: the test of separate controls for two players is gone; pickups, slipstream and rain are now tested with the player and a rival.
  - Checked: all nine `npm test` parts. 76 pictures of races on Dusk Marina, four tiers, day and rain night, v16.48 against this: none past the limits, worst mean .002 of 255. Played on desktop and phone size, old next to new: garage, briefing, flyover, race, pause, Photo Mode, finish film, results, garage, city; no errors.
  - Better by the way: at 1280 px wide the Race setup button no longer covers the track name in the garage.
  - Not checked: a real phone, a physical controller, sound by ear.
  - Undo: `git revert` of the v16.49 commit, tag `checkpoint-v16.48`. Older notes below still describe split screen.
- 2026-12-22 v16.48 Tokyo nights. Published the approved city entrances, lighting and animated billboards. Build and release checks passed, including 64 scenery comparisons. Pages e34c4a7.
- 2026-12-22 v16.47 local - Tokyo expansion local review ready. Build, suite, map, bot and paired medians passed. See docs/city-buildings.md for timing variance, phone and visual gaps. Hold publication and Part B.
- 2026-12-22 v16.47 local - 1583 paved approaches including 17 shallow kerbs. Baseline survey sheets viewed for 96 tiles both looks. KTX2 campaigns, facade and road light changes integrated.
- 2026-12-22 v16.47 local - Scramble approved for expansion. Owner permits original AI anime ads. Packed 12 in shared KTX2. Hold publication and traffic.
- 2026-12-22 v16.47 local - Paused for Scramble approval. docs/city-scramble/index.html and docs/city-buildings.md hold evidence, gaps and metrics. No Part B.
- 2026-12-22 v16.47 local - Separated corner screen loops. Close views exposed reversed portal faces, corrected winding and added canopy lights. Map markers seen after correcting test URL. npm.cmd test passed.
- 2026-12-22 v16.47 local - Scramble pilot uses shared KTX2 signs for animated wipes, existing glow map for night road and stops. No new art, waiting on artwork rule.
- 2026-12-22 v16.47 local - Seven pilot entrances, ?entrances map, city-check coverage. Moved east and tower doors after road and obstruction failures. Reuses existing kit.
- 2026-12-22 v16.47 local - Baseline views and priorities in docs/city-buildings.md. Port busy on first profile attempt, reran on 8182. Day/night 180/181 draws, 15.6/17.8 ms.
- 2026-12-22 v16.47 local - city-buildings from e85ad9b, tag checkpoint-before-city-buildings. Old audit edits in stash pre-city-buildings. Scramble only until approval. No publishing.

- 2026-12-21 v16.47 release, city, the owner's fourth order, points 3 and 4, published on his word. Claude. Branches `city-decks` and `city-faults` (next two entries), with the street under Miyashita Park open to drive, as he was told. Not tested: a real phone. Undo: `git revert`, tag `checkpoint-v16.46`.
- 2026-12-21 city, the owner's fourth order, point 4 (branch `city-faults`, not published). Claude; Astra 6.3 only listed. 8 of the 13 high notes fixed, 5 rejected with a reason; stripes reach the kerbs, bends follow the map's corner, solid lines beside Route 246, one alley more. Astra's list 105 -> 73, high 13 -> 6, paint check 4 -> 5, no width changed. Left over: `docs/city-remaining.md`.
- 2026-12-21 city, the owner's fourth order, point 3 (branch `city-decks`, not published). Claude. Miyashita Park with its roof park, the railway on its embankment, and every footbridge, viaduct and the expressway as single decks with barriers on outer edges only; the real street under the park is new in the driving graph (5 pieces). Slits along kerbs closed in the whole city, barriers dark at night. New checks: `city-check.mjs` parts 5 and 6. Why: his two photo-mode pictures. Tried and dropped: a bake where roof trees used the fifth value of a tree, which map trees already use as a flag (all trees sank to one height; now the sixth, and checked).
- 2026-12-21 v16.46 release, city, published on the owner's word. Claude. The expressway over Route 246 on 37 supports (branch `city-bridge`), and the unchanged source files of the 13 city models in `sources/city/` with a check in `scripts/city-check.mjs`. Known and next: Miyashita Park building missing and its stairs tangled (his two pictures).
- 2026-12-21 city, the owner's third order (branch `city-bridge`, not published). Claude. The expressway over Route 246 stands on 37 supports instead of floating for 540 m, with one even height and 9 m or more over the street; to look at only. His answers are in the traffic plan (no code). Astra's last pass complete: 105 items, listed, nothing changed. Old `inbox` contents checked and tagged locally. Why: he asked for a visible second level, and wanted to know if models were lost.
- 2026-12-21 owner's rule: his saved GitHub login or any stored credential is only for publishing a version he approved; models only through the fetch workflow (now in `AGENTS.md`). Why: the session before had used the login for the GitHub API to start a model download, without his yes.
- 2026-12-21 v16.45 release, city, the owner's second order, published on his word "publish now". Claude; Astra 6.3 only listed faults. Streets, crossings, stop lines and pavements laid out again (paint faults 141 to 4 by the corrected check, pavement on asphalt 19 places to 5), full map (`zone/bigmap.js`), last drawn furniture replaced by Sketchfab models (CC BY 4.0), four new shop fronts and a door in every shop, footbridge posts reach the deck (77 ended 0.8 m short), plan for traffic and pedestrians (`docs/city-traffic-plan.md`, no code). Why: what he saw in v16.44.
- 2026-12-21 v16.44 release, Tokyo repair, owner's order A-G, published on his word "publish now". Claude. Roads set their own height (cross-slope p95 7.66 -> 1.15 %, Scramble level), one connected road network with 12 closed dead ends, real Sketchfab street models for signals, lamps, poles, vending machines, bench, bollard, signs and closure blocks (CC BY 4.0, credits in the game and `docs/city-credits.md`), no building or prop on the asphalt, 77 driving blockers fixed, crossing paint fixed, dry road has the tracks' exact sheen (houses left out of the dry day mirror), shade under viaducts. Checks: `npm test` (now with `scripts/city-check.mjs`), driving bot stuck 0 / collisions 0, Astra 8/10 (rounds 8, 9). Not done: 45 places where the asphalt is wider than the street, bus stop / subway entrance / rail / bin models, shop display variety, phone measurement. Details: `docs/city-mode-handoff.md`.
- 2026-12-21 v16.43 release, city mode "Tokyo (beta)", phase 1, owner's order. Claude built, Astra 6.3 judged the look (5 rounds in all: 4, 5, 6, 7, 8 of 10). The game opens driving in Shibuya; Garage button, "Back to city", `?garage`. Roads from OSM widths and lanes (audit problems 453 to 182), the circuits' mirror road, Copernicus GLO-30 hills (GSI terms unclear, not shipped), slope gravity, 250 km/h cap, solid buildings, piers, poles, rails and furniture, rotating minimap, chunk streaming, KTX2 texture arrays, credits. Old tracks: 6 of 8 pixel-identical by day, the two coastal ones differ only in boat positions (load order). Not built: driving on viaducts (no ramp inside the zone), two-player free roam, a real phone measurement. Details: `docs/city-mode-handoff.md`, "City mode" in `docs/performance.md`.
- 2026-12-20 city mode "Tokyo (beta)", Step 0 only (no release): Shibuya look check in a scratch clone, 3 Astra rounds (4, 5, 6 of 10), phone-profile cost below Dusk Marina. State: `docs/city-mode-handoff.md`. Waits for the owner.
- 2026-12-20 v16.42 release, owner's order after the first race report from a weak phone (Adreno 619, Chrome 159, 49 fps, 13.9 s load). Claude alone. Numbers: "Weak phones" in `docs/performance.md`.
  - Starting: without WebGL 2 the game fell back to the painted garage, whose renderer cannot prepare a race, so every start ended in "Retry race". Now a window in Arabic and English says so, also in the browsers inside
    Instagram, Facebook, Telegram, TikTok, Snapchat and other apps, with a button that copies the link. A failed start is tried once more by itself with the same rivals; then the real reason is shown and kept for the report.
    Why Instagram gave no WebGL 2 on that phone is not known; the report now holds the browser's own words. `scripts/perf/start.mjs` plays 22 cases.
  - Performance and Balanced: things behind the camera, the back of the own car in Cockpit and the full model of the ghost car are not drawn. The 1.02 million triangles were the ghost (the own car drawn twice more) beside a rival.
  - Performance and Balanced: half-size pictures for plants and land, garage and hidden sky off the graphics card in a race. Pictures on the card in the owner's race 271 -> 141 MB. Not KTX2: same memory, bigger files, and leaves and rock grain change.
  - Loading: files of the next race come down in the garage, sky and scenery next to the rivals after the click; the 5.6 MB sky of the mirror and the night city only where they are seen.
  - Auto on the lowest tier: up to two steps of 5 % less sharpness below 47 fps, taken back when a step does not help. `quality.mjs` tests it.
  - Tried and dropped: half-size rocks (colour, normals), barrier signs and grandstand steel: past the picture limits. Fetching the drivers at the click: the start got .7 s slower.
  - Checks: 608 pictures against v16.41 (eight tracks, four tiers), none past the limits, High and Ultra the same; `npm test`; release check.
  - Not tested: any real phone. All times are estimates from the PC.
- 2026-12-20 v16.41 release, owner's order, Claude alone: the Performance report, loading, and a second look at all numbers of v16.38.
  - Report: draw calls, triangles, processor shares and graphics time are collected in every race, so it is full whenever it is opened. Says "not available on this phone" where it is so, names the place it was copied in,
    warns below 60 s of racing, splits loading into stages, downloaded and already stored, and lists what is missing by name.
  - Loading: a race waits for all its plants (before, also in v16.37, only for what was asked for first), up to 45 s while something still arrives. The app downloads its own files after the garage stands and not twice; what the
    first visit loaded is kept for the next.
  - Measured again with every tree drawn: script time 38-50 % of v16.37 on Balanced, 60-69 % on Performance (x4), textures about half. Plants never were part of the saving: 1,477 of 1,483 draw calls less are car parts.
  - Release check `npm run release`: published files against `sw.js`, the update path, the scenery of every track.
- 2026-12-20 v16.40 release, half an hour after v16.39: that update could not finish on any phone. The sum of `three.quarks.js` in `sw.js` was made from other line ends than the published
  file has, and the new service worker refuses what does not match. `build-worker.mjs` follows git now; `scripts/published.mjs` compares the list with the real files before and after every push.
- 2026-12-20 v16.39 release, owner's order (urgent: "most trees are gone" on their phone): the trees are back, on all eight tracks.
  - Cause, reproduced: an old `flora.js` beside the new tree files of v16.38. The old script cannot read packed bark, so every plant with a trunk failed to load: 13 kinds on
    Sakura Pass became 6, 14 % of the picture became .4 %. Flowers, grass and the petals stayed. GitHub's network keeps files up to ten minutes and ignores the `?br=` in the address; the
    service worker stored what it got under the new name without a look, for good. Not seen on the owner's phone itself, only rebuilt here.
  - `scripts/service-worker.js`: nothing is kept before its content is the one the release was built with; a wrong file kept by v16.38 is replaced. Check: `scripts/perf/update.mjs`.
  - All 40 packed plant files, the three boulders, the palace and the grandstand are the files of v16.37 again (the last five were past the picture limits).
  - New check `perf.mjs scenery`: plants, buildings, mountains and props on every track, day and night, four tiers, against `scripts/perf/scenery.json`. 64 of 64 stand;
    512 pictures against v16.37, none past the limits.
- 2026-12-20 v16.38 release, owner's order ("raise frame rate on weak phones without visible loss"): performance, one commit per step, Claude alone. Numbers, baseline,
  rules and the refused options: `docs/performance.md`.
  - Settings, Performance: live report with one Copy button, overlay with frame rate and frame time (`rushPerfOverlay`). Nothing is sent.
  - Pictures packed for the graphics card (KTX2, same pixels): 1371 → 297 MB over the game, 735 → 321 MB in a race. Files 60 → 96 MB.
  - Balanced start grid 2,347 → 846 draw calls, 6.3 → 4.6 million triangles, script time at a processor slowed four times 109 → 37 ms; road 47 → 18 ms.
  - Shaders are built for the lights, shadows and mirrors that are really there: the first frame on Performance 5.6 s → .13 s, a tier change in a race 11.5 s → .18 s.
  - Auto tries up to three steps of 5 % less sharpness before a lower tier. New setting Steady 30 FPS (`rushSteady`, off).
  - Budgets for cars in `scripts/car-weight.mjs`, enforced by `car-check.mjs`; `car-finish.mjs` does every step after a build. Sixteen older cars are over and may not grow.
  - Checks: 817 pictures against v16.37, physics, assist, laps, drift, hands, impact, car check. `verify.mjs` stops at the old "Invalid Bolide tyre", like before.
    Not tested: real phones, mobile graphics chips, heat, sound by ear.
- 2026-12-18 v16.37 release, owner's order: the Trackday V10 gets the old Kralzfiller's top speed back, 600 km/h and 714 with nitro (600 x 1.19). v16.35 had set 510.
  One number in `cars.js`; weight, grip, drift and sound stay. Checks: `npm test`, top speed measured in `circuit.js`.
- 2026-12-18 v16.36 release, owner's order ("publish One Pro"): new Koenigsegg, "Koenigsegg One Pro" by Allay Design, instead of the One:1 shell. Claude alone.
  - Licence: label CC BY 4.0, text "Please be advised that this model is exclusively for personal use." and "Any commercial utilization is strictly
    forbidden." The owner was told and decided to publish; the author was not asked. `dist/credits.html` shows both.
  - Model: 703 404 triangles, 45.9 MB became 386 324 / 5.3 MB (Ultra) and 171 983 / 2.0 MB (standard), far models 193 KB. Load 225 ms (old 132), 134 fps as before,
    on the PC's RTX 3070 Ti, headless Edge, Ultra, local server.
  - New: cabin, steering wheel, both seats, Cockpit camera, wheels, exhaust, four tail lamps and two headlights, stripes on their own layer so a new
    colour keeps them. Speed, weight, grip, drift, sound, saved colours and records unchanged.
  - Checks, run again after the rebase on v16.35: car-check, physics, assist, laps, drift, hands (bone 0.000 %, grip 0.0 mm), impact pass. Pictures in the game looked at:
    garage in four finishes, day, sunset, night, rain, Cockpit with both drivers, flame, burnout, nitro, crash, standard quality (`docs/cars/one-pro-*.jpg`).
  - Not checked: ghost car and Photo Mode with this car, a phone, two players, sound by ear, a whole race driven by hand.
- 2026-12-18 v16.35 release, branch `car-swap`, owner's order: new Kralzfiller, "2026 Kralzfiller Trackday V10" by Dave Love SketchFab. Claude alone.
  - Model: 1 169 064 triangles, 211 meshes, 52.7 MB became 466 208 / 45 / 3.0 MB (Ultra) and 165 663 / 45 / 1.3 MB (standard), far models 12 350 and
    4 341 triangles (228 KB). The old one was 766 000 triangles and 9.6 MB in Ultra. Load 140 ms (old 334), frame 8.3 ms (old 10.2; Bolide 7.5, Jesko
    8.3) on the PC's RTX 3070 Ti, headless Edge, 1600x900 Ultra, median of three runs, from a local server.
  - Everything new: wheels, steering wheel, both seats (old `rise` gone), real exhaust pipes (the old "tips" were lamp lenses), tail, head and rain lamps (the
    blue strips in the nose are the headlights), V10 sound (`rec-sto`, idle 2600, limit 13000), 720 kg, 510 km/h, bare carbon as its own finish. As a rival it
    always races in carbon (`rivalPaint` leaves `factoryLivery` cars alone).
  - Left out of the model: the fully clear outer canopy skin, a box with an engine photo behind the pipes, the middle of the wing lettering (cut in
    half in the source). The front tyres hovered 8 mm: set on the ground.
  - Reported to the owner: the page says CC BY 4.0, but some mesh names (`CSR2_InteriorA`, `bmw_320i_stw`, `COCKPIT_DAMAGE`) look like parts from games.
  - `fx.js`: tyre marks and smoke start at the measured wheels of every car instead of guessed places. Looks only, physics untouched.
  - New rule for every car: `docs/adding-a-car.md`, `scripts/car-check.mjs` (first in `verify.mjs`, `npm test`), `scripts/car-proof/`, `measure-car.mjs`,
    `car-build.mjs`; `scripts/lampmap` now runs from the repo and writes straight into `dist/`.
  - Checks: car-check, physics, assist, laps, drift, hands (bone 0.000 %, grip 0.0 mm), impact pass; `verify.mjs` stops at the old "Invalid Bolide tyre".
    Pictures in the game looked at: garage in four finishes, day, sunset, night, rain, braking, Cockpit with both drivers at five locks, flame, burnout, donut,
    nitro, crash, ghost car, Photo Mode, standard quality (`docs/cars/`).
  - Not checked: a phone, speed on a device, two players, sound by ear, a whole race driven by hand.
  - Publishing accident by Claude: `commit-tree` failed (no git author), so the push with an empty id deleted `gh-pages`. Restored within minutes from
    `checkpoint-before-car-swap-pages` (the same tip, nothing lost); the site answered 404 meanwhile. `AGENTS.md` now guards against it.
  - Koenigsegg One Pro (Allay Design) was not in this release: label CC BY 4.0, text "exclusively for personal use". Published in v16.36.
- 2026-12-18 v16.34 release, branch `hand-motion`, owner's order: drivers steer like people, and the camera lunges in a crash. Done and
  published by Claude. Codex was used only for tracking hands in footage (Astra, 4 calls, one per manoeuvre clip).
  - Measured from the owner's drift onboard video (not in the repo): `docs/hand-motion.md`, tables in `docs/hand-motion/`. Hands hold through
    sweeps of 133 to 247 degrees at up to 650 deg/s, a thrown wheel slides under the palm, a new hold takes 0.20 to 0.24 s across the wheel's
    face about 0.3 rim radii clear, and lands back on the usual grip.
  - `drivers.js`: on round wheels the visible wheel turns 180 degrees each way below 29 km/h, 80 at speed (70 before), and in a slide shows
    the real front wheels. Each hand has its own arc of the rim per driver and car (reach and knees), is carried by the rim, lets it slide
    through at the end of the arc, and takes a new hold across the face while the other hand holds. Fingers open and close (the woman's
    model has finger bones, the man's does not). Yokes and formula wheels unchanged. Setting "Hand motion" (`rushHands`), off = v16.33.
  - `impact.js`: the view lunges in a crash, offset = -k x velocity change in the car's frame on a damped spring, read-only on the physics
    (`physics.mjs`, `assist.mjs`, `laps.mjs`, `drift.mjs` unchanged and passing). Cockpit head travel at most 12 cm and a quarter of the way
    to the wheel, Immersive up to 0.84 m, Normal 0.36 m. Setting "Impact camera" Off/Low/Medium/High (`rushImpact`), Off by default with
    reduced motion or with "Shake and screen break" off.
  - Checks: `node hands.mjs` 102 combinations with fixed hands (bone 0.000 %, grip 0.0 mm, 4.0 to 4.3 us) and 58 with hand motion (285 360 frames,
    3 564 new holds, bone 0.000 %, grip 0.0 mm on the rim, no jump over 10 cm a frame, never both hands off, 3.8 us while the wheel turns);
    `node impact.mjs` passes; `verify.mjs` stops at the old "Invalid Bolide tyre" only. Cockpit pictures of all 34 cars with both drivers
    in headless Edge on the PC's GPU (the real game, wheel at five locks, ten pictures through a lock to lock turn, a crash in each camera),
    read by Claude: no broken pose, yokes as before. Night, rain and the setting off looked at on three cars and one car. A real race
    driven into the walls for 20 s (11 wall hits, no page error). The settings window at desktop and phone size.
  - Not checked: a real phone, two real players, high speed on a device, frame rate on a device, sound. Not matching the footage yet: "What
    does not match yet" in `docs/hand-motion.md`.
  - Before the work: tag `checkpoint-before-hand-motion`, branch `backup/before-hand-motion` (main `82ae994`), tag
    `checkpoint-before-hand-motion-pages` (gh-pages `40a8109`).
- 2026-12-18 v16.33 release, branch `burnout`, owner's unattended-night order: Claude does everything and publishes. Published by Claude,
  merged on top of v16.32 (driver hands, published by another Claude session the same night).
  - Burnouts, donuts and drifts measured from real footage (`docs/reference-motion.md`) and rebuilt to match in a new physics module of our
    own, `slide.js`. It runs only while gas and brake are held together (plus 1.5 s after a burnout). Normal driving stays on the arcade model.
  - RWD donut: a 3.4 m circle at 4.7 m/s, slip angle 55 deg, turning about a point 2.8 m ahead of the centre (footage: 3.48 m, 5.0 m/s, 55 deg,
    2.8 m). Before: the car spun on the spot.
  - Drift with the assist: 35 deg at 34 deg/s (footage 35 deg, 34 deg/s), 13.6 m/s on a 23 m circle (footage 12.4 m/s, 20 m). Before: 51 deg on 11 m.
  - Burnout: every car stays within 0.02-0.09 m while its wheels spin (seven cars used to creep 3 m).
  - The speedometer shows the real ground speed (HUD and split screen).
  - Smoke: Kenney smoke 03, 05, 09 (CC0), white-grey, only from spinning driven tyres, a thin trail per tyre that thickens with spin and fades in
    1-2.6 s, thinned near the camera. Wet road: 0.15 of the smoke plus spray from the spinning tyres.
  - Skid marks per tyre while it spins or slides; dark for 10 s, gone after 30 s; wet road 0.3 as dark.
  - Sound: rev-limiter bounce made in code; tyre squeal loop from Freesound 71741 (CC0), loudness and pitch follow wheelspin and slip angle.
  - Checks passed: physics, assist, laps, drift. Lab: 272 drifts dry and 272 wet, 0 bad; 204 donut starts each in dry, rain and storm, 0 bad.
  - Astra (Codex) calls: 0. Notes, decisions and what does not match yet: "v16.33 · burnouts and drifts" under "Release notes and handoffs".

- 2026-12-18 v16.32 release, branch `fix/driver-hands`, owner's unattended order of the same night (Claude alone, no Codex; the burnout job ran at the same time on its own branch): hands stay on the steering wheel, Cockpit camera back.
  - Broken (his screenshot): turning the wheel stretched the arms very long, the hands left the rim and the bones deformed. He had switched first person off for it; no switch was left in the code (the v17 cockpit was removed in v16.8), so Cockpit is a new third camera.
  - Root cause, measured by `hands.mjs` on the old code: when a grip was further than 93% of the arm, `hold()` in `drivers.js` moved the upper-arm bone towards it by up to `seat.reach` (7 to 12 cm). The arm chain grew 1.1 to 23.7% (median 7.5%) in 95 of 102 car, wheel and driver pairs (worst Dodge Tomahawk male 23.7%, Bugatti Bolide male 16.2%), the shoulder slid up to 12 cm, the female skin stretched with it and the male's sleeve left his shoulder. Underneath: most seats were too far from the wheel for the drivers' arms, which the slide had hidden.
  - Fix (`drivers.js`): no bone moves or stretches, bones only turn. Each arm reaches from its collarbone (the female model's own clavicles; two new collarbone bones in the male rig, with the suit's shoulders and collar edge weighted to them). The collarbone swings the shoulder forwards (easy to 10°, at most 20°), then the chest leans (at most 6°) and turns (at most 10°) towards the far hand, the least that reaches; the two-bone IK keeps the arm at most 97.5% straight. 4.3 µs per driver per frame (2.3 before). No per-car grip anchors were needed.
  - Seats (`seats.js`): hips moved forwards in about 55 car and driver entries (Tomahawk male most), knees raised where the legs needed it, `reach` removed. New optional fields `grip` (degrees round the rim) and `cockpit:false`, unused so far.
  - `hands.mjs`, new check (1.5 min): every car, every steering wheel model, both drivers, from full left to full right lock (±70°, also the lock donuts and drift counter-steer use) in 1° steps plus fast flicks; One:1 on an imagined wheel. Before → after: bone length change up to 23.7% → 0.000%; fist to grip 0.0 mm before only by stretching → 0.0 mm; elbows bent 80–137° → 77–133°, always outside and below; at most 4.3 mm hand travel per degree; collarbone ≤ 11.1°, lean ≤ 1.5°, twist ≤ 2.7°. Skin: rigid parts keep their shape (≤ 0.03%), joints stretch at most 2.92× as the model's own weights make them (female shoulder, 2.84× before); steering folds no triangle of the male (Kralzfiller: 1), the female's inner-elbow creases cover at most 0.054% of any view.
  - Cockpit camera (`scene.js`, `race.js`, `split.js`): Normal / Immersive / Cockpit in Settings, V cycles, split screen too. Fixed to the car at the driver's eyes, a little g-force sway, looks a little into the turn and rolls with the body; the driver's own head is folded away only for that picture; near plane 0.05 in the cockpit; looking back keeps the chase view. No mirror, render target or extra pass. All 33 cars with a wheel, both drivers. One:1 has no cabin or wheel in its model: it keeps the chase view.
  - Checked in the game (headless Edge, RTX 3070 Ti, 1600x900 High): all 34 cars × both drivers in Cockpit at steer -1, -.5, 0, .5, 1, chase and Photo Mode at -1, 0, 1; split screen with two cockpits; a 15 s clip turning and flicking. Frame cost, chase against cockpit, six alternating runs: P1 15.3 against 13.1 ms (GPU 11.3 against 8.9), Chiron 11.4 / 11.0 (7.8 / 7.2), DB11 12.9 / 11.7 (9.1 / 7.5), SF23 7.2 / 6.5 (3.0 / 2.3); the cockpit draws fewer objects and up to 3% more triangles.
  - Evidence in `docs/hands/`: before and after side views of every car, every cockpit at full left, centre and full right, the clip.
  - Decided without the owner (asleep): seats closer to the wheel, also seen from outside; the female model keeps its own skin weights (smoothing or re-binding them only halved the creases); Cockpit also in split screen (checked with the split renderer, not with two real players); One:1 without Cockpit.
  - Not checked: a real phone, by eye at speed on his PC, two real players, night and rain from the cockpit. `verify.mjs` stops with "Invalid Bolide tyre" before and after this change (not touched).
- 2026-12-18 checkpoint (no release): owner's order before the driver hands work. Tags `checkpoint-before-driver-hands` (main 726c439, v16.31) and `checkpoint-before-driver-hands-pages` (gh-pages a105da1), branch `backup/before-driver-hands`, all pushed. How to go back: "Checkpoint before driver hands work" in `AGENTS.md`.

- 2026-12-18 checkpoint (no release): owner's order before the burnout work. Tags `checkpoint-before-burnout` (main 6f729b2, v16.31) and `checkpoint-before-burnout-pages` (gh-pages a105da1), branch `backup/before-burnout`, all pushed. How to go back: "Checkpoint before burnout work" in `AGENTS.md`.

- 2026-12-18 v16.31 release, branch `exhaust-fire`, owner request (task 4 plus his update of the same day). He saw the clips and ordered publishing. Published by Claude.
  - Exhaust flames: THREE.Fire by mattatz (MIT) ported to r180 in `exhaust.js`, one instanced box per pipe, ray-marched only during a burst and only near the camera (7 steps on phones, 12 otherwise). Tips per car in `exhausts.js`; none for Kralzfiller, Vision GT, Mission R (electric) and Viper.
  - Bursts on lift-off and upshifts; holding throttle and brake together above about 14 km/h fires single pops at 4 to 10 a second (up to 14 near the redline), uneven gaps, random size; letting go of either pedal stops them and the last flame dies in 0.1 to 0.2 s. Colours: 60% orange, 30% orange with a blue core, 10% blue-white. Faint orange light on the tail and road at night.
  - Pops: 13 cuts from three CC0 Freesound recordings (105351 backfire, 478756 supercar rev, 273334 WRX) in `audio/sfx/pops`, voiced per engine in `motor.js` (`popVoice`), all loaded at start (320 KB).
  - Nitro: no flame or glow any more. Deleted `nitro.js`, `tour/tex/nitro_glow.png`, `nitro_dot.png`, the blue boost plane in `scene.js`, the old pops `pop1-4.wav` and their credits. Boost never starts, grows or ends a flame burst (its end is not a lift-off).
  - Light trails (`lighttrails.js`): only while a car's nitro burns, at night: in over 0.15 s, brighter and longer with speed, out over 1 s; nothing updates or draws when no car is on nitro. F1 cars trail only from the centre rain light.
  - Checked (headless Edge, RTX 3070 Ti): Chiron, Centenario and SF23 (rain) at night with sound, throttle+brake measured at 7 to 9.5 pops a second; trails on and off with boost on Chiron and SF23 in rain. Phone size Performance with 10 cars: cruise 6.2 ms (6.4 before), all on nitro 6.5 ms (7.2), throttle+brake 6.2 ms (6.3).
  - Not checked: by ear, a real phone, day, split screen, Photo Mode, replays, the other 27 cars one by one. The SF23 flame is small and pale next to its white pipe end.

- 2026-12-18 v16.30 release, branch `light-trails`, owner request: red long-exposure trails behind the tail lights at night, on every car. He picked "fine" out of three looks. Published by Claude on his order.
  - `lighttrails.js`: 9 strands a side (half on phones) as three.quarks ribbons with Kenney's trace_01 and trace_06, cropped and laid along the ribbon because the library ignores a texture matrix. F1 cars trail from the rain lights.
  - Cost: a point every 0.4 to 2 m instead of every frame, every second strand beyond 60 m, no garbage per point. Script time fell from 1.3 to 0.2 ms at phone size and 4.8 to 1.2 ms on High 1080p (10 cars, RTX 3070 Ti PC); triangles to a third.
  - Looked at: all eight tracks at night, drift, nearly stopped, braking, nitro, split screen, Photo Mode (hidden when its light is set to day), day and sunset (none), Ultra, High, phone size. Not checked: a real phone.

- 2026-12-18 v16.29 release, branch `f1-strips`, owner asked to check the SF23 rear wing: its lamps are modelled at 0.58 to 0.735 m, but v16.28 lit 0.65 to 0.87 m.
  The strips of all seven F1 cars now cover only the lamps in their models (heights in `scripts/lampmap/lamptable.mjs`). No other lamp changed. Looked at: all seven at night in a race, close up and at an angle; SF23 and RB19 in rain by day.
  For the exhaust job: the Kralzfiller "tips" from Codex are clear lamp lenses, not exhausts; the Ferrari Vision GT shows no certain exhaust.

- 2026-12-18 v16.28 release, branch `real-lights`, owner request: real head, tail and F1 rain lights on all 34 cars, the old red and blue glow planes are gone. Published by Claude on the owner's order.
  - How: `scripts/lampmap` renders the lamp parts of every model from behind and in front and stores their shape (`lampmap.webp`) and depth (`lampmap.js`). `lamps.js` draws them as a thin relief
    plus a glow (spotlight_1 in races, spotlight_2 in the garage), one draw per car, hidden by anything in front. Old glowing materials are switched off so nothing is lit twice.
  - Headlights: one real spotlight per human driver; the road and the boards add up the nearest cars in their shader (6 on PC, 2 on phones). Garage lamps are on at night and sunset.
  - Lamp places came from Codex; its Lamborghini V12 Vision headlights were the dampers, corrected to the white Y strips. The SF23 has a dark rain lens in its model, so its dots are drawn as on the others.
  - Looked at (headless Edge, RTX 3070 Ti): all 34 cars at night, rear, braking and front; rain, day, sunset, split screen, Photo Mode, phone size. Frame time with 10 cars equals v16.27 on every tier.
  - Not checked: a real phone, all tracks, far models one by one.
  - Moved from "Tried and removed" in AGENTS.md: Last-child lookup for the split map: the FPS element follows the canvas. Split HUD during the briefing: it covered the briefing, so it is hidden then. Windows tar and py7zr for the LZMA archive: failed, 7zip-bin worked. Kenney gave 403 and the OGA splatter did not fit. Flyover camera aimed straight down: it can rotate at vertical, so it has a forward offset.

- 2026-12-17 v16.27 release, branch `new-senna`, owner request: the McLaren Senna with a real rear wing and closed rear (Black Snow, CC BY 4.0) replaces the widebody kit. Published by Claude on the owner's order.

- 2026-12-17 v16.26 release, branch `cabin-sky`, owner request: both drivers seated in every car, steering wheels that turn with the hands on them, whole wheels on all cars, a new Audi R8,
  night sky and horizon fixed. Claude with two Codex helpers (measuring wheels, steering wheels and seats). Published by Claude, the owner asked for it. Details under "Release notes".

- 2026-12-17 v16.25 release, branch `green-city`, owner request: new plants, houses and land on the other seven tracks, and no old plants anywhere. Published by Claude, the owner asked for it.
  39 to 155 houses per track and 6 to 15 thousand plants, from 49 plant models and 35 building models. Red Canyon has seven oases with palms and mud houses, Sakura Pass Japanese houses, Azure Coast villas,
  olives, lemons and some towers, Maple Run oaks, poplars and wooden houses, Glacier Peak snowy spruces and chalets, Brianza villas and poplars, Abbey half-timbered villages and hedges.
  Before (v16.23) and after, High, day, 1080p, 10 cars, 16 places, RTX 3070 Ti, FPS / million triangles / draws / MB:
  Canyon 90/3.63/968/1133 to 87/3.40/1012/1430. Sakura 84/3.89/1027/1195 to 86/3.71/1036/1394. Azure 56/3.93/1615/1824 to 66/3.98/1372/1705. Maple 89/3.15/1001/1119 to 90/3.49/1012/1404.
  Glacier 89/3.79/996/1116 to 91/3.44/991/1372. Brianza 250/3.37/432/1499 to 243/3.48/439/1755. Abbey 269/3.55/429/1498 to 252/3.31/431/1747. Marina stays at 64. Worst loss 6%, memory up by about 250 MB.
  Mountains keep their colour in the haze instead of turning into pale cut-outs, and the night haze lost most of its track colour. The garage palms are the new date palms, `date-palm.webp` replaces `palm.png`.
  Removed: `palm.*`, `garden.js`, `grove.js`, `tour/foliage.webp`, 16 unused models in `tour/`, five unused rows in `distances.js`.
  Left out: one Japanese house (its textures came from a Minecraft pack, licence in doubt) and one that broke when simplified.
  Checked in headless Edge on all seven: day, sunset, night, rain, drone, phone settings, split view, four loads in a row, every house stops the drone, no crown reaches the road. physics, assist, laps, drift passed.
  Not checked: a real phone, Intel graphics, a full race played by hand. Found: without WebGL 2 a race does not start, older than this work.

- 2026-12-17 v16.24 release, branch `green-city`, owner request: Dusk Marina rebuilt as the first track with the new scenery. Published by Claude, the owner asked for it.
  81 new buildings from 12 models, 16 plant species in layers (flowers and grass, bushes, trees), lawns, paving, beach, raised beds, shore stones. The sea side stays low with a few spaced palms.
  Old palms and planters are gone from Marina only. Files: `planting.js` (plan), `flora.js`, `city.js`, `ground.js`, `scripts/plants`, `scripts/buildings`, `scripts/ground`.
  Before and after, day, 1080p, 10 cars, 16 places, RTX 3070 Ti: High 64-66 to 64-65 FPS, 3.36 to 4.63 M triangles, 1430 to 1458 draws, 1358 to 1628 MB.
  Performance 175 to 171 FPS, Balanced 63 to 59, Ultra 65 to 61 (lowest place 61 to 51).
  Buildings have no flat picture: the whole city is one draw call and costs 0.3 ms, a picture would add a draw. They change to a light mesh at 190 m.
  Also fixed: bare concrete covered the far sea (seen from the drone), the hard line between near and far water, white cut-out towers in rain.
  `sea.js` is shared, so the seam fix also reaches Azure. Checked: day, sunset, night, rain, drone, phone settings, split view, four loads in a row, physics, assist, laps, drift.
  Not checked: a real phone, Intel graphics, a full race played by hand.

- 2026-12-17 v16.23 release, branch `photo-mode`, owner request: Photo Mode with a free drone camera. Published by Claude because the owner asked for it directly. Details under "Release notes".
  Found on the way and fixed: since v16.22 nitro flames, tyre smoke and tyre marks were not drawn, `fx.update` was called without its new distance. It is now a row in `distances.js` (`effects`).

- 2026-12-17 v16.22 release: published distance-lod to reduce distant geometry and first-frame stalls at the approved distances.

- 2026-12-17 branch `distance-lod`: the owner approved it and kept the distances as they were. Removed the temporary sliders (`tune.js`, its lines in `race.js`, `tuning` in `scene.js`). Handed to Codex as v16.22.

- 2026-12-17 branch `distance-lod`, owner request, not published: light car models, lit far pictures, one distance table, temporary sliders with `?tune`.
  Before and after, High, day, 1080p, 10 cars, 16 places per lap, RTX 3070 Ti (limited by the processor):
  Marina 48 to 66 FPS, 20.7 to 14.9 ms, 5.35 to 3.36 M triangles, 2177 to 1429 draws, 1384 to 1353 MB.
  Azure 43 to 58 FPS, 23.1 to 17.3 ms, 6.37 to 3.93 M, 2344 to 1615 draws, 1825 to 1812 MB.
  Sakura 64 to 87 FPS, 15.6 to 11.1 ms, 5.93 to 3.89 M, 1519 to 1027 draws, 1163 to 1197 MB.
  Intel UHD 730, Balanced, 6 places: Marina 22 to 28 FPS, Azure 19 to 24, Sakura 20 to 24.
  Gain per kind on the Intel card: houses 2.9 to 3.6 ms, mountains 1.1 ms (Sakura), 3.3 ms (desert), none on Azure, temples and castles 1.8 ms, palaces 0.9 ms, Azure towers 2.2 ms.
  Skipped: villas 0.2 to 0.5 ms and 40 more draws, grandstands 0.3 ms, downtown block no gain for 43 MB, Marina towers (hiding them all past 250 m saves only 0.1 M triangles).
  Flat mountains were tried first: the outline moved, so they use a light mesh over the same vertices.
  Lessons: the old palm and boat pictures had fixed light and no haze (dark cut-outs at sunset), now lit. Formula cars read their surface maps through copies of the texture
  coordinates (uv1, uv2). The HQ Alpine has another livery layout, so it has its own light file. Pictures are drawn through one small buffer, because a depth buffer each cost 81 MB on Sakura.
  Pictures take 2 to 45 MB on a PC, about 13 MB with phone settings. `R.compile` must run with the race's own render target bound, otherwise the shaders are built twice.
  Checked in headless Edge: all cars at every level, day, sunset, night, rain, split view, lost graphics context, five races in a row. physics, assist, laps, drift passed. verify fails on the SF90 XX as before.
  Seen, not changed: two villa models and `sk_blue` draw only one copy of their repeated parts; the petal carpet is one 204k triangle mesh; scenery behind the camera is still drawn.

- 2026-12-17 v16.21 release: published ghost-drift so solo players can race their best lap and earn drift rewards. Live build label and three asset URLs verified.

- 2026-12-17 branch `ghost-drift`, owner request, part 2: drift score, grade letters, money, sound and the SSS screen break (`drift.js`, `driftshow.js`, `shatter.js`, `drift/`,
  `drift.mjs`). Only change in `circuit.js`: a counter `b.walls` for wall and building hits, nothing reads it in the physics. The boom sits at 0.749 s in the original file; the game file
  starts at 0.45 s and is played from 0.55 s. Letter against boom measured within 10 ms, one frame, on the audio clock. The glass break adds between 0.4 and 1.6 ms a frame (four runs) at 1080p High on the RTX 3070 Ti.
  Checked in headless Edge on that card: every grade, day, sunset, night, upright and sideways phone size, Performance to High, pause, lost graphics context, settings off, wall, finish.
  Owner notes the same day: glass drawn on its own canvas above the HUD (touches pass through), letter centred in 3D at 19% of the screen height, money right under it.
  Shards and 3D letters were made by Codex with image generation. On upright phones the balance shows under Reset while a drift pays.
  Drift money per tier, owner request: Street 0.5 (was 1), Sport 1, Rare 2, Elite 3, Legend 4, Formula 5, GOD 6.
  Not checked: real phone, sound by ear.

- 2026-12-17 branch `ghost-drift`, owner request, part 1: lap records and ghost car (`ghost.js`, `ghostcar.js`, `laps.mjs`). 30 samples a second, about 30 KB a lap. The ghost
  shares the car's geometry, draws depth first and then tinted glass, and sits on layer 1 so the road and sea mirrors skip it. It fades beside the player's car. Physics untouched.
  Checked in headless Edge on the real RTX 3070 Ti (`--use-angle=d3d11 --enable-gpu`, SwiftShader is no longer needed on the owner's PC): save, reload, garage text, gap, day, sunset,
  night, storm, formula car, phone upright and sideways. `laps.mjs`, physics and assist passed. Not checked: a real phone.

- 2026-12-17 docs: `AGENTS.md` cut from 50 KB to under 20 KB because Codex loads only 32 KB. Change log, release notes, handoffs, full "Tried and removed" and sources by feature moved here unchanged.

- 2026-12-16 v16.20 release: published garage-loading to keep the garage visible during car swaps and show loading rings at the relevant controls. Build passed and live label verified.

- 2026-12-16 rule from the owner: Claude sends finished work to Codex for publishing automatically, without asking. Owner also played v16.19 and is very happy with the physics and the assets: keep both as they are.
- 2026-12-16 branch `garage-loading` (based on v16.19), owner request: changing car no longer blanks the garage. The terrace stays on screen, only the car
  leaves, and a ring with the car's name stands in its place until the new one is loaded and its shaders are built (`display.warm`). The terrace fades in once at start
  (`display.openGarage`, 10 s limit). Loading rings everywhere something is fetched: race start and restart (on the button pressed), split screen previews and race start, the music play button, app update. The full-screen loading panel first built here was removed at the owner's request: no panel, no dimming, the garage loads once. Checked on the CPU renderer with slowed
  downloads: desktop, phone portrait, split screen, no WebGL, race to the finish and back. The music and app update rings were not seen running. Not checked: real GPU, phone.
- 2026-12-16 v16.19 release: published polish-3 for the garage and windows, paint finishes, road reflections, and puddle wake and spray. Build passed via npm.cmd after PowerShell blocked npm.ps1. Live label verified.

- 2026-12-16 polish-3 (unpublished): garage background gets three mountain ranges, the race's cloudy sky and the race sun and NASA moon with their effects, because the sky looked empty.
- 2026-12-16 polish-3 task 3 (unpublished): garage and every window redesigned as one system (`ui.css`, `hud.css`, `controls.js`, `bay.js`, `DESIGN.md`, Phosphor icons). Live 3D terrace with sun or moon behind the car, settings in five sections, briefing centred, swatches by finish. All saved settings kept.

- 2026-12-16 polish-3 task 4 (unpublished): new `paints.js`. 30 shared paints in six finishes (solid, metallic, pearl, candy, satin, matte) plus a named signature per car. One shader for all finishes: clear coat, flakes, second colour on turned panels. Rivals on factory livery cars keep their livery.

- 2026-12-16 polish-3 task 1 (unpublished): puddle wake and spray rebuilt. New `wake.js` (wave field on a texture, cheap trails) and `spray.js` (streak droplets, sheets and rooster tails, mist), three.quarks now only draws nitro. Rainy frame in SwiftShader 480x270, six cars in puddles, v16.18 -> now: Performance 1370 -> 965 ms, Balanced 1858 -> 1313, High 2040 -> 1428, Ultra 2400 -> 1664. Wake alone 5.3 ms at 384 texels on that CPU renderer. Not a GPU measurement.

- 2026-12-16 polish-3 task 2 (unpublished): v16.10 road reflection restored in all dry weather, cheap reflection for Performance and rainy phones. `waterfilm.js` is now the whole road shader. SwiftShader, same car, camera and light against v16.10 (4cd71a9), mean road difference out of 255: Marina Balanced day .1-.8, sunset .1-.2, night 3.5; Sakura and Brianza 0-4; Marina night High 6-9 (grade and sky differ). Sky itself differs from v16.10 by design.

- 2026-12-16 roles swapped by the owner: Claude is now the main worker and hands over to Codex, who only publishes.

- 2026-12-16 v16.18 release: Claude published weather-2 (eba28a4) as handed over by Codex, no second review. Build, physics and assist passed.

- 2026-12-16 weather-2 part 7. Skippable grid flyover and chase handoff. Corrected split overlay and clear mirror. Build, physics and assist passed.

- 2026-12-16 weather-2 part 6. Race briefing from actual grid, song, time period and forecast. Split shares one briefing.

- 2026-12-16 weather-2 part 5. Restore v16.10 dry mirror weight and Marina night pavement tint. Local tag v16.10 at 4cd71a9.

- 2026-12-16 weather-2 part 4. Continuous correlated weather with two HDRs and URL overrides.

- 2026-12-16 weather-2 part 3. Wet weather body fill and rim shader plus brighter rear lamps.

- 2026-12-16 weather-2 part 2. Independent render range 0.7x to 2x with scaled fog and mobile cap.

- 2026-12-16 weather-2 part 1. Path wakes and four wheel spray using axle positions with body size fallback.

- 2026-12-16 roles: Claude now only publishes Codex's work, without a second review, at the owner's request.

- 2026-12-16 v16.17 release: Claude reviewed and merged weather-stage-5 (ed1b3c7). CC0 licences of rain, thunder and ripple assets and the Kingsley MIT licence checked at source. Fixed moon.jpg not being awaited. Physics and assist passed; Edge SwiftShader race shots checked for storm and clear night, rain and clear day on Dusk Marina High.

- 2026-12-16 weather: recorded the stage handoff process. No stage delivered yet (`weather-stage-1` has no commits beyond main).

- 2026-12-16 weather-stage-5 (v16.16 base, unpublished): Random race weather and lightweight touch rendering. Random choice tests, wet starts for 34 car definitions on applicable circuits and two AI finishes per track in storm simulation. Reviewed Edge SwiftShader Marina split storm and solo screenshots. Short frame samples across stages, FPS: Performance storm 0.87, Balanced storm 0.61, High rain 0.29, Ultra rain 0.47. Simulated touch Performance 720x360 DPR 0.65, two cars, six frame intervals: clear night 1.35 vs storm night 1.23. Different fields and scenes across tiers, no GPU inference. No visual verification of every car or season.

- 2026-12-16 weather-stage-4 (v16.16 base, unpublished): Partial wet grip, wheel spray, rain loop and delayed thunder. Edge SwiftShader Performance storm at 95 km/h, reduced bright spray after inspection. Web Audio decoded both clips (26 s, 5.265 s). Grip bounds, split and thunder timing tested. No tyre width data. Central strip approximates the racing line.

- 2026-12-16 weather-stage-3 (v16.16 base, unpublished): World-space puddles, sharp wet reflections and 30-frame ripple atlas. Inspected Edge SwiftShader High rainy Marina night grid with wet reflections. Ripple motion not confirmed by still.

- 2026-12-16 weather-stage-2 (v16.16 base, unpublished): GPU precipitation and synchronized road impacts. Inspected forced storm at sunset on Balanced, Edge SwiftShader. Drops and tiny ground jets visible.

- 2026-12-16 weather-stage-1 (v16.16 base, unpublished): Weather HDRs and graded lighting for all three times of day. MD5 checked against API. Inspected Edge SwiftShader forced overcast Performance daytime Marina grid. Clear default until stage 5.

- 2026-12-16 v16.16 release: removed the neonCity exception for the sky in scene.js. Checked with an Edge SwiftShader race screenshot on Dusk Marina night at High. Physics and assist passed.
- 2026-12-16 finding (no code change): Dusk Marina at night does not use the photo sky or NASA moon. `neonCity` in scene.js keeps the painted canvas sky from art.js, where the moon is a plain filled circle. So the v16.15 moon fix does not reach Dusk Marina night.

- 2026-12-16 v16.15 release: fixed the washed-out moon in look.js, added halo and rings, at the owner's request. Physics and assist passed.
- 2026-12-16 investigation (no code change): owner reports the night moon is a flat grey circle. Moon code in look.js and moon.jpg unchanged since v16.4. SwiftShader sky-only render: moon is a washed-out disc with very faint craters and no rings, because moon light is added on top of the bright sky glow behind it. Fix not started.

- 2026-12-16 publish method: gh-pages is now a commit on top of origin/gh-pages (no subtree split, no force). A split history that diverged after a connector publish tried to upload 420 MB.

- 2026-12-16 v16.14 release: Claude reviewed the diff, rebuilt, ran physics and assist (passed) and published main + gh-pages. Split screen, audio and real GPU not re-tested in a browser.

- 2026-12-16 v16.14 local: Added charged slipstream to make passing more noticeable. Physics timing and assist checked. Edge SwiftShader screenshots with injected charge showed solo meter and independent split states. Increased faint trail thickness after review. No new assets or deployment.

- 2026-12-16 v16.13 release: Owner approved direct publishing for future releases. Skip the local preview server by default and verify the live build.

- 2026-12-16 v16.13 local: Integrated and credited ion.fbx bottle from inbox. Verified night appearance in Edge SwiftShader with a temporary test-only placement near the grid. Build and physics passed. Local server started. Real GPU and software fallback visuals untested.

- 2026-12-16 v16.13 local: Retried Sketchfab workflow launch. GitHub connector lacks dispatch, no CLI credential is cached and browser connection failed. Inbox still has no replacement bottle.

- 2026-12-16 v16.13 local: Build, physics (including shared pickup, recharge and lap crossing), assist passed. Edge SwiftShader virtual pad and keyboard screenshots checked P1 Original/Copper, list, split and solo maps and FPS. Other models and physical hardware untested.
- 2026-12-16 v16.13 local: Fixed blank split map after adding FPS by selecting canvas explicitly. First test pad join was too early, reran after preview load.
- 2026-12-16 v16.13 local: Added split paint and list, round solo map, simple FPS, per-lap bottle claims. Sketchfab download blocked by missing workflow dispatch and browser connection.

- 2026-12-16 docs: CLAUDE.md now carries the current state, Claude's role and Windows publishing notes, at the owner's request. Local only, not committed.

- 2026-12-16 v16.12: Edge SwiftShader mixed race passed with Performance/Normal left and Ultra/Immersive right, both P1 cars accelerating. Shared render resolution and no solo bloom pass in split.

- 2026-12-16 v16.12 release: Claude reviewed and committed locally. Git sign-in blocked the CLI push. Codex published using the GitHub connector. Known: verify.mjs Ferrari SF90 XX geometry failure (pre-existing); sw.js asset hashes built on Windows CRLF checkout (cache-buster only, harmless).
- 2026-12-16 v16.12: Edge SwiftShader virtual controls passed series switch, dual Ready, day Marina P1 views, HUD, map, isolation and exit. Ultra preview checked. Corrected test SVG MIME and dial size. Physics and assist passed.
- 2026-12-16 v16.12: Split garage, host controls, per-player camera and quality, synchronized start, round map, original gauges and full-color Antigravity icons.

- 2026-12-16 v16.11 local: Build regenerated sw.js. physics.mjs and assist.mjs passed. Playwright Edge SwiftShader with virtual pads verified simultaneous acceleration, reconnect, two-pad lobby, blocked opposite clicks, dual exit and hidden touch-mobile entry. No physical pads, GPU, audio or full race finish tested.

- 2026-12-16 v16.11 local: Compare absolute speed in local regression test because stationary velocity can be negative zero. Unrelated verify.mjs fails on Ferrari SF90 XX geometry. No model edits.

- 2026-12-16 v16.11 local: Edge SwiftShader smoke test with simulated pads passed owner lock, blocked mouse, two-camera P1 race on Marina and dual exit. Improved full-lobby prompts and retained occupied seats on disconnect. Added local physics checks.

- 2026-12-16 v16.11 local: Added desktop Side Select, per-device car choices, dual exit, isolated input and non-paying two-human race. Fixed accidental id substitution during review. Browser testing pending.

- 2026-12-16 v16.11 local: Separate two human inputs from AI rules and render two scissored chase views in one scene. Lobby and verification pending.

- 2026-12-16 v16.10: music credited as AI-generated (Gemini) in `credits.html`; AGENTS.md added.
- 2026-12-16 v16.9: clear Vision GT canopy restored.
- 2026-12-16 v16.8: whole game restored to v16.7 code (before first person), by the owner's request.
- 2026-12-16 v17.0-v17.2: first-person camera and driver work (later removed, see above).
- 2026-12 v16.5-v16.7: Immersive chase camera; driver seat fixes.
- 2026-12 v16.3-v16.4: Poly Haven sky and Day/Sunset/Night looks; sky seam fix; brighter moonlit night;
  NASA moon.
- Earlier: mountains, roads, textures, FFT ocean, Sketchfab models, gamepad, nitro, rolling wheels,
  Ultra graphics, prize scaling, loading rings, random rivals and colours.

### Moved from AGENTS.md (v16.38)

**Trackday V10** (v16.35, owner's order, Claude alone): new model for `kralzfiller-gtr` (same id, so saved garages keep working), with every
per-car part. Numbers against its nearest cars: `docs/adding-a-car.md`. Built by `scripts/trackday.mjs`. Top speed 600, 714 with nitro (owner, v16.37; never
lower it). Tyre marks and smoke of ALL cars now start at their measured wheels (`tyresOf` in `fx.js`, looks only). Undo: first the v16.37 and v16.36 commits,
then `git revert --no-edit 2ba73b4 9251911 7209a18`; before it: tags `checkpoint-before-car-swap` (main `03b5a0f`) and
`checkpoint-before-car-swap-pages`, branch `backup/before-car-swap`.

### Moved from AGENTS.md (v16.35)

Live: **v16.34 · hands and impacts** (2026-12-18).

**Hand motion and impact camera** (v16.34, owner's order, done and published by Claude; Codex only tracked hands in four short clips with
Astra, 4 calls). Measurements, sources that could not be read, and what does not match yet: `docs/hand-motion.md`. Notes: `CHANGELOG.md`.
- Hands (`drivers.js`, "hands that steer"): on round wheels (rim radius 17 cm or more, the road cars) the visible wheel turns 180 degrees each
  way below 29 km/h and 80 at speed; in a slide it shows the real front wheels. A hand is carried over its own arc of the rim, lets the rim
  slide through at the end of it, and takes a new hold across the wheel's face when the other hand holds and the wheel is slower than
  300 deg/s. Never both hands off. Yokes and formula wheels are as in v16.32. Setting "Hand motion" (`rushHands`), off = v16.33.
- Impact camera (`impact.js`): a damped spring kicked by the velocity change of a hit the physics already marks (`hit`), read-only. Cockpit
  moves the head (no more than a quarter of the way to that car's wheel), Immersive and Normal move the camera. Setting "Impact camera"
  Off/Low/Medium/High (`rushImpact`), starts Off with reduced motion or with "Shake and screen break" off.
- After any change to drivers, seats, helms or a car model run `node hands.mjs` (both halves, 1.5 minutes) and `node impact.mjs`.
- Checkpoint before this work: tag `checkpoint-before-hand-motion` = branch `backup/before-hand-motion` = main `82ae994` (v16.33); gh-pages
  `40a8109` = tag `checkpoint-before-hand-motion-pages`. Undo this release only: `git revert --no-edit <the v16.34 commit>` on main, then
  publish as in "Build, deploy, verify".

**Burnouts, donuts and drifts** (v16.33; `slide.js`, `fx.js`, `motor.js`; measured in `docs/reference-motion.md`). It drives the player's car
only while gas and brake are held together, plus 1.5 s after a burnout; normal driving stays on the arcade model in `circuit.js`. Drive
layout per car: `AWD`, `ELECTRIC`, `FRONT_ENGINE` in `slide.js`. Decisions and numbers: "v16.33 · burnouts and drifts" and "Notes moved from
AGENTS.md (2026-12-18, v16.34)" in `CHANGELOG.md`.

**Checkpoints of the night of 2026-12-18** (both hold v16.31 · exhaust fire): tags `checkpoint-before-burnout` (main `6f729b2`),
`checkpoint-before-driver-hands` (main `726c439`), gh-pages `a105da1` under both names with `-pages`, branches `backup/before-...`.
Undo one job: hands `git revert --no-edit 4ade256`; burnouts `git revert --no-edit -m 1 82ae994`. Going back to a checkpoint without force
(a new commit with the checkpoint's files on each branch): the script is under "Checkpoint before burnout work" in `CHANGELOG.md`; put the
tag you want in its two `commit-tree` lines.

**Driver hands and Cockpit** (v16.32, another Claude session the same night; full block: "Notes moved from AGENTS.md" in `CHANGELOG.md`):
arms never stretch, hands stay on the grips at any lock (`drivers.js` turns bones only, seats closer). Cockpit camera back for 33 cars (not
One:1), solo and split, no mirrors. Evidence: `docs/hands/`.

## Moved from AGENTS.md (after v16.45)

**City, the owner's second order of 2026-12-21, on branch `city-layout` (Claude). NOT pushed, NOT published: tell the owner first and wait.** Done: streets, crossings, stop
lines and pavements laid out again after the map (paint faults 141 -> 4); full map over a paused game (tap the small map, or M; `zone/bigmap.js`); guard rails, bus shelters,
subway entrances and bin from Sketchfab (CC BY, credited); four new shop fronts, a door in every shop; plan for traffic and people (`docs/city-traffic-plan.md`, design only).
Tested: `npm test`, driving bot 0 stuck / 0 collisions, physics, map on PC and phone profile, phone-profile frame 11.0 to 12.8 ms. `npm run release` passed. Unchecked: a real phone.
Waits for the owner: his Performance report on v16.44 (no traffic code before it), publishing, a second level for the Route 246 flyover. All details: top of `docs/city-mode-handoff.md`.

**v16.44, live** (city repair A-G): streets set the height, one connected network, real street models, `scripts/city-check.mjs` in `npm test`. Undo: `git revert` of the v16.44
commit; local tags `checkpoint-v16.44`, `checkpoint-v16.44-pages`. More: "Moved from AGENTS.md (after v16.44)" in `CHANGELOG.md`.

## Moved from AGENTS.md (after v16.44)

Open ideas (none started): hood and bumper camera, GTAO for Ultra, dawn look, harder-than-Impossible level, APK/TWA wrapper, prize tuning.

**City mode "Tokyo (beta)", v16.43** (open world, phase 1, Claude on the owner's order): the game opens driving in Shibuya; Garage button in the city, "Back to city" in the garage, pause and finish; `?garage` opens the garage as before. Built at load from baked OpenStreetMap data (`dist/zone/`: `zone.json`, `collide.png`, `tokyo.js`, `tokyo-build.js`, `collide.js`, `minimap.js`, KTX2 texture arrays), streamed by distance, the circuits' own mirror road, hills from Copernicus GLO-30, 250 km/h cap, rotating minimap. Bake tools, shots and Astra's review log live outside the repo (`D:/Projects/_tokyo`, `D:/Projects/_refs/tokyo`). Astra 6.3 judged the look: 8/10. Phase 2 (traffic, people, missions) is NOT started. State, rules, gaps and numbers: `docs/city-mode-handoff.md`, "City mode" in `docs/performance.md`. Undo: `git revert` of the v16.43 merge; tags `checkpoint-before-city`, `checkpoint-before-city-pages`.

- Never checked by an AI: a real phone, a mobile graphics chip, a hot phone, physical controllers, audio by ear. The music and app update rings were not seen running.
- `verify.mjs` fails on the Ferrari SF90 XX geometry (known, older than these releases). On 2026-12-18 it stops earlier, at "Invalid Bolide tyre",
  already on the checkpoint before the driver hands work.
- A drift grade landing (`land()` in `driftshow.js`) costs one frame of about 80 ms in headless Edge (seen 2026-12-18, also before v16.33).
- Gaps to the footage: "Not matching yet" in `CHANGELOG.md` (drift), `docs/hand-motion.md` (hands).
- After a lost graphics context cars and palms stay dark until the next race.
- Without WebGL 2 a race does not start (`display.prepare` is missing in `software.js`, then the car sprites). Older than v16.23, seen in v16.25.
- Owner's decision: the LaFerrari in `fleet-hq` is CC BY-NC-SA 4.0, the one in `fleet` CC BY 4.0. Using the second in Ultra too would settle it.
- Owner's decision: `dist/credits.html` ends with a leftover Cloudflare challenge script. Not touched.

**City repair after v16.43 (owner's order A-G, 2026-12-21, Claude): published as v16.44 on the owner's order "publish now" (undo: `git revert` of the v16.44 commit).** Streets set the height (cross-slope p95 1.15 %, Scramble level), one connected network with closed dead ends, real Sketchfab street models (`dist/zone/tk_*.glb`, CC BY 4.0, `docs/city-credits.md`), nothing on the asphalt, driving bot stuck 0 / collisions 0, Astra 8/10 (rounds 8 and 9). New check in `npm test`: `node scripts/city-check.mjs` (fails on anything in a lane, a broken network or tilted streets). The city road is exactly the circuits' road; by day and dry its mirror leaves houses out (`scene.js`). Tested: `npm test` passed, city check, bot, physics, phone-profile draw calls 169 -> 176. Unchecked: the owner's phone, `npm run release` (needs the commit), lower-priority road paint batch E3, bus stop / subway entrance / guard rail / bin models, shop displays per shop. Publishing waits for the owner's phone report and his word. Everything: `docs/city-mode-handoff.md`.

Live: **v16.43 · Tokyo (beta)** (2026-12-21). Before it: v16.42 · weak phones start and load.

**v16.42** (owner's order after his first phone report, Adreno 619; details and numbers: "Weak phones" in `docs/performance.md`):
- A race that cannot start says why, in Arabic and English (`startup.js`): in-app browsers, no WebGL 2, lost graphics, missing files. It tries once more by itself. The last failure is in the Performance report. Check: `scripts/perf/start.mjs`.
- Performance and Balanced only: nothing behind the camera is drawn, light ghost car, half-size pictures (`lean.js`), no garage on the graphics card in a race. High and Ultra draw as before.
- `ahead.js` fetches the next race in the garage. **A track asks for new files? Run `node scripts/race-files.mjs`. A plant, rock, ground or stand file changes? Run `node scripts/lean-textures.mjs`.**
- Open for the owner: is it faster on his phone; a simpler cabin material on Performance (the own car is about 40 % of the Cockpit picture's cost on the PC).
- Undo: tags `checkpoint-before-v16.42`, `checkpoint-before-v16.42-pages`.

**Koenigsegg One Pro** (v16.36, for `koenigsegg-one`, same id): cabin, steering wheel and Cockpit camera at last. Built by `scripts/one-pro.mjs`. Licence: the page label
says CC BY 4.0, its text "exclusively for personal use" and "any commercial utilization is strictly forbidden". Published on the owner's explicit order;
the author was NOT asked. If the author objects, or the game ever earns money: take it out with `git revert --no-edit <the v16.36 commit>` and publish.

## Notes moved from AGENTS.md (2026-12-17)

Saved settings (moved 2026-12-18, still true at v16.33):
Saved settings (localStorage): `rushPerfOverlay` and `rushSteady` ('on'|'off', both off unless chosen, v16.38), rushDistance (Short/Normal/Far/Max, default Normal, mobile capped at Far), `rushTour`, `marinaLight`, `marinaGarage` ({id,paints,finishVersion:3}, paints by name from `paints.js`), `rushDriver` ('m'|'f'),
`marinaQuality`, `marinaShowFps`, `marinaAssist`, `marinaCamera` ('normal'|'immersive'|'cockpit'), `rushAudio` (JSON volumes, mute, track), `rushCash`, `rushShake` ('on'|'off'), `rushDriftTest` ('on'|'off'). Since v16.34: `rushHands` ('on'|'off', default on), `rushImpact` ('off'|'low'|'medium'|'high', default medium, or off with reduced motion or `rushShake` off).
Lap records: IndexedDB `baghdad-rush`, stores `laps` (seconds) and `paths` (Float32Array), key `track name|car id|dry or wet`.

Running job of 2026-12-18, finished with v16.33 (moved 2026-12-18):
**Running job** (owner, 2026-12-18, unattended night): burnouts, donuts and drifts measured from real footage, tyre smoke, skid marks,
limiter and squeal sounds, on branch `burnout`. Claude does everything and publishes. The last job (Senna, lights, trails, exhaust) is
finished: "Notes moved from AGENTS.md" in `CHANGELOG.md`. Details of every release: "Release notes" in `CHANGELOG.md`.

What is in the game now, full text (moved 2026-12-18 to keep AGENTS.md under 20 KB; still true at v16.33):
What is in the game now:
- **Garage** (`bay.js`): wet terrace by the sea with the track towers, palms, three mountain ranges, the cloudy sky, and the race sun or NASA
  moon. It loads once at start and stays on screen. Only the car reloads, behind a ring in its place. Drawn only when something changes.
- **Loading** shows as rings on the thing that loads (car, race button, split previews, music play, app update). No full-screen panel, no
  dimming (owner's decision).
- **Windows**: one design system for all, always centred. Rules in `DESIGN.md`.
- **Colours** (`paints.js`): 30 paints in six finishes plus a signature per car. Never repainted: the 7 Formula cars, Ferrari 499P, Porsche
  Mission R. Lamborghini V12 Vision GT starts in its livery and rivals keep it, the player may colour it.
- **Road** (`waterfilm.js`): v16.10 reflection in all dry weather, rain only adds shine. Performance, and phones in rain, use a cheap
  reflection without a second scene pass.
- **Puddles** (`wake.js`, `spray.js`): wave field on Balanced and up, simple trails on phones and Performance. Grip physics is separate.
- **Weather** (`weather.js`): random and continuous, new for every race and restart, shared by split players. Wet grip, rain sound, thunder. Test URL:
  `?cloud=1&rain=1&wind=.8&direction=1&fog=.004&lightning=1`. Rain needs cloud of .55 or more. Thresholds are in `CHANGELOG.md`.
- **Race**: briefing, skippable 10 s flyover (solo), countdown. Cameras Normal, Immersive and Cockpit (V). Charged slipstream for human drivers,
  nitro refill bottles that count once per lap. Render range .7x to 2x.
- **Split screen**: desktop with WebGL 2 only, keyboard and pad or two pads. Does not pay prize money.
- **Fallback** without WebGL 2: painted backdrop and software renderer.

Night job blocks of 2026-12-18 as first written in AGENTS.md (moved 2026-12-18; AGENTS.md keeps a short version of each):
**Driver hands and Cockpit** (v16.32, owner's unattended order, done by Claude alone): arms never stretch, hands stay on the grips at any lock, Cockpit is back.
- `drivers.js` `hold()` only turns bones (collarbone, a little chest lean and twist, two-bone IK); seats sit closer to the wheel. After any change to drivers,
  seats, helms or a car model run `node hands.mjs` (1.5 min: every car, wheel and driver from full left to full right lock).
- Cockpit: 33 cars (not One:1: no cabin or wheel in its model), both drivers, solo and split screen. No mirror, render target or extra pass. Evidence: `docs/hands/`.
- Decided without the owner (asleep): drivers closer to the wheel in every view; female skin weights kept (small inner-elbow creases); Cockpit in split screen.

**Burnouts, donuts and drifts** (v16.33, owner's unattended-night job, done and published by Claude, merged on top of v16.32). Measured from real footage:
`docs/reference-motion.md`. Notes, numbers, checks: "v16.33 · burnouts and drifts" in `CHANGELOG.md`.
- `slide.js` (own code) drives the player's car only while gas and brake are held together, plus 1.5 s after a burnout. Normal driving stays
  on the arcade model in `circuit.js`, unchanged. Smoke and marks: `fx.js`. Limiter bounce and squeal: `motor.js`.
- Drive layout per car: `AWD`, `ELECTRIC`, `FRONT_ENGINE` in `slide.js`. No car in the game is front-wheel drive.
- Decisions taken without asking (owner asleep, safest option): 1. his videos never arrived, so free Wikimedia Commons footage was measured;
  Astra calls 0. 2. Donut target 55 deg on 3.5 m (fallbacks 50/4.2, 45/5); drift angle follows the steering at the entry speed. 3. Sliding
  grip raised to the measured 0.73-0.78 g, less grip on molten rubber (also stopped seven cars creeping 3 m in a burnout). 4. AWD sends
  nearly all drive to the rear while sliding. 5. Electric: wheelspin capped, no limiter bounce. 6. Assist holds donut and drift and picks the
  gear. 7. Speedometer shows ground speed; replays draw plain effects. 8. Wet: smoke x0.15, marks x0.3, spray, softer squeal. 9. Squeal
  Freesound 71741 (CC0), smoke Kenney 03/05/09 (CC0). 10. Drift exit left to the arcade model, as in v16.31.
- From reading (LibreCorsa, s&box, VitaVehicle, VDrift; no code copied): friction ellipse, relaxation length, load sensitivity, substeps,
  low-speed damping. Own: molten-rubber grip, the target solvers, the expert driver, gear choice, limiter sound.

Sources pointer as first written for v16.33 (moved 2026-12-18):
### Notes moved from AGENTS.md (2026-12-18, v16.34)

The v16.33 block and the checkpoint section as they stood in `AGENTS.md` until v16.34 (true at v16.33):

Live: **v16.33 · burnouts and drifts** (2026-12-18).

**Burnouts, donuts and drifts** (v16.33, owner's unattended-night job, done and published by Claude, merged on top of v16.32). Measured
from real footage: `docs/reference-motion.md`. Full notes, numbers, checks and decisions: "v16.33 · burnouts and drifts" in `CHANGELOG.md`.
- `slide.js` (own code) drives the player's car only while gas and brake are held together, plus 1.5 s after a burnout. Normal driving stays
  on the arcade model in `circuit.js`, unchanged. Smoke and marks: `fx.js`. Limiter bounce and squeal: `motor.js`. Drive layout per car:
  `AWD`, `ELECTRIC`, `FRONT_ENGINE` in `slide.js` (no car in the game is front-wheel drive).
- Decided without asking (owner asleep): his videos never arrived, so Wikimedia Commons footage was measured; Astra calls 0; donut 55 deg on
  3.5 m; drift angle follows the steering at the entry speed; sliding grip raised to the measured 0.73-0.78 g, less on molten rubber; AWD
  drives the rear while sliding; electric car without limiter bounce; the assist holds donut and drift and picks the gear; speedometer shows
  ground speed; wet: less smoke, more spray, softer squeal; squeal Freesound 71741, smoke Kenney 03/05/09 (both CC0); drift exit as before.

### Checkpoints before the two night jobs (2026-12-18)

Saved on the owner's orders before each job of that night. Both hold the same game, **v16.31 · exhaust fire** (full text of the two old
sections: "Notes moved from AGENTS.md" in `CHANGELOG.md`).
- Burnout job: tag `checkpoint-before-burnout` = branch `backup/before-burnout` = main `6f729b2`.
- Driver hands job: tag `checkpoint-before-driver-hands` = branch `backup/before-driver-hands` = main `726c439` (plus notes).
- gh-pages before both: `a105da1` = tags `checkpoint-before-burnout-pages`, `checkpoint-before-driver-hands-pages`.

Undo one job and keep the other (on main, then publish as in "Build, deploy, verify"): hands `git revert --no-edit 4ade256`; burnouts
`git revert --no-edit -m 1 $(git log --merges --grep v16.33 --format=%h -1 origin/main)`.
Back to v16.31 altogether (Git Bash in the repo; no force push, each branch gets a new commit with the checkpoint's files):
```
g='git -c user.name=Claude -c user.email=noreply@anthropic.com'   # this PC has no git identity
git fetch origin --tags
git push origin origin/main:refs/heads/backup/after-night-jobs   # keeps the newer main as well
m=$($g commit-tree 'checkpoint-before-burnout^{tree}' -p origin/main -m "Back to v16.31 (checkpoint-before-burnout)")
git push origin $m:refs/heads/main
p=$($g commit-tree 'checkpoint-before-burnout-pages^{tree}' -p origin/gh-pages -m "Back to v16.31 (checkpoint-before-burnout)")
git push origin $p:refs/heads/gh-pages
git checkout main && git merge --ff-only origin/main            # the local copy follows
```
After 1 to 2 minutes the live label must read `v16.31 · exhaust fire`. `AGENTS.md` goes back to its v16.31 text too; the newer notes stay on
`backup/after-night-jobs`.

## Sources (where everything came from)

Every shipped asset, with link and licence, is in `dist/credits.html` (sound also in `dist/audio/CREDITS.md`). Item by item: "Sources by
feature" and "Sources list moved from AGENTS.md" in `CHANGELOG.md`; add new ones there. Search these first: Sketchfab (most cars and
buildings; downloads go through the workflow, the API token lives ONLY as the GitHub repo secret `SKETCHFAB_TOKEN`. Never put the token in
chat, code, or files), Poly Haven and ambientCG (CC0), Kenney (CC0), Freesound (CC0 / CC BY), Wikimedia Commons, NASA SVS, the GitHub
collections Carros, Codriver, Mint and ToxSam, and MIT libraries (three.js, fft-ocean, three.quarks, THREE.Fire). Music (`dist/music/`)
is Mohammad's own, made with Gemini. Fonts: Barlow and Barlow Condensed (SIL OFL).

Checkpoint sections of the night of 2026-12-18, full text (moved 2026-12-18 when both night jobs were in; AGENTS.md keeps one section for both):
### Checkpoint before burnout work

Saved 2026-12-18 02:57 (+03) on the owner's order, before any burnout work. Release **v16.31 · exhaust fire**.
- main `6f729b24d777c17d646b490001e049233368c462` = tag `checkpoint-before-burnout` = branch `backup/before-burnout`.
- gh-pages (the live site) `a105da1b3daf68938d0c5a856ba79e6c795920aa` = tag `checkpoint-before-burnout-pages`. Its files equal `main:dist` above.
- All three are on GitHub. The new work stays on branch `burnout` whatever is done below.

Go back (Git Bash in the repo). No force push: each branch gets a new commit whose files equal the checkpoint, so history stays:
```
g='git -c user.name=Claude -c user.email=noreply@anthropic.com'   # this PC has no git identity
git fetch origin --tags
git push origin origin/main:refs/heads/backup/after-burnout   # keeps the newer main as well
m=$($g commit-tree 'checkpoint-before-burnout^{tree}' -p origin/main -m "Back to checkpoint-before-burnout (v16.31)")
git push origin $m:refs/heads/main
p=$($g commit-tree 'checkpoint-before-burnout-pages^{tree}' -p origin/gh-pages -m "Back to v16.31 (checkpoint-before-burnout)")
git push origin $p:refs/heads/gh-pages
git checkout main && git merge --ff-only origin/main            # the local copy follows
```
(Dry run on 2026-12-18: both new commits had exactly the checkpoint files and fast-forward from today's branches.)
After 1 to 2 minutes the live label must read `v16.31 · exhaust fire`. This also returns `AGENTS.md` to its checkpoint text; the newer notes
stay on `burnout` and `backup/after-burnout`. To come forward again, publish `burnout` the usual way.

### Checkpoint before driver hands work

Saved 2026-12-18 on the owner's order, before the arm fix (a second job that night, branch `fix/driver-hands`). Release **v16.31 · exhaust fire**.
- main `726c43946af5202c7e81e7c8b1f073ebb40bbffb` = tag `checkpoint-before-driver-hands` = branch `backup/before-driver-hands`.
- gh-pages `a105da1b3daf68938d0c5a856ba79e6c795920aa` = tag `checkpoint-before-driver-hands-pages`. All three are on GitHub.

Undo only the hands work, keeping anything published after it: `git revert --no-edit <the v16.32 commit>` on main, then publish as in "Build, deploy, verify".
Go back to the checkpoint itself (Git Bash in the repo, no force; this also takes back everything published after it):
```
g='git -c user.name=Claude -c user.email=noreply@anthropic.com'
git fetch origin --tags
git push origin origin/main:refs/heads/backup/after-driver-hands
m=$($g commit-tree 'checkpoint-before-driver-hands^{tree}' -p origin/main -m "Back to checkpoint-before-driver-hands (v16.31)")
git push origin $m:refs/heads/main
p=$($g commit-tree 'checkpoint-before-driver-hands-pages^{tree}' -p origin/gh-pages -m "Back to v16.31 (checkpoint-before-driver-hands)")
git push origin $p:refs/heads/gh-pages
git checkout main && git merge --ff-only origin/main
```
After 1 to 2 minutes the live label must read `v16.31 · exhaust fire`.

New scenery paragraph as it was (moved 2026-12-18):
**New scenery**: done on all eight tracks, the garage, the cheap road reflection and the fallback. No old plants are left.
- Which file draws what, and the model scripts: "New scenery files" in `CHANGELOG.md`.

Note left in "Open" by the driver hands job, done with v16.33: "This file is over 20 KB since the two checkpoint sections of that night: move older notes once both night jobs are in."

Lights (moved 2026-12-18 by the driver hands job, to make room):
**Lights** (v16.28, `lamps.js`): the car's own lamp parts glow, plus one soft glow texture. Headlights at night only; tail lights at night, brighter when braking, by day only
when braking (sunset counts as day). F1: rain light only. Kralzfiller has no headlights in its model. When a car model changes, rerun `scripts/lampmap`
(F1 wing strip heights are in `lamptable.mjs`).
Red light trails at night, only while nitro burns: `lighttrails.js` (three.quarks, nearest 6 cars, 2 on phones). Nitro has no other effect.

Running job of 2026-12-17, finished (moved 2026-12-18, to make room for the checkpoint section):
**Running job** (owner, 2026-12-17): Claude does everything and publishes, Codex only identifies lamps and exhaust tips. Order: 1 new Senna (done), 2 real
head and tail lights (done), 3 red light trails (done, owner picked the fine look), 4 exhaust flames and sounds (done, v16.31: trails only on nitro, old nitro particles deleted, throttle+brake flames). All four parts are done. Each part is its own release.

New scenery files (moved 2026-12-18):
- `planting.js`: Marina's plan and `scenery()`, which draws every track. `country.js`: a recipe per land (`LANDS`) for the other seven, desert oases (`springs`), the painted ground map.
  `flora.js` draws plants, `city.js` buildings and the haze on tall things (`hillHaze`), `ground.js` land. Change a track's look in `LANDS` first.
- Models come from `scripts/plants`, `scripts/buildings`, `scripts/ground`. Raw downloads stay outside the repo in `D:\Projects\_green-tools`.

Added in v16.23: **Photo Mode**, solo only, WebGL 2 only. Camera button, key P (Esc pauses now), gamepad View, or the pause menu. The race and the scene clock stop, and leaving draws
the same frame again (measured: only film grain differs). `display.photo` in `scene.js` draws from the drone: distances come from `photoDistances`, always the Ultra look on PC and High on
phones. The drone stays within 300 m of the car. Photos: 2x screen on PC (download), screen size on phones (share sheet). New scenery that the drone must not enter goes into
`obstacles.js` through `userData`. Also fixed: v16.22 had lost nitro flames, tyre smoke and tyre marks (`fx.update` got no distance).

Added in v16.21:
- **Lap records and ghost**, solo only. Best lap per track, car and surface, shown under the track name in the garage. The ghost appears only when
  this car has a saved lap here, also from lap 2 of the race that set it. Lap 1 counts from the green light, the others from the line. No ghost car
  without WebGL 2 (the time gap still shows).
- **Drift score**, solo only. Live points from angle, speed and time, grades D to SSS, money at the end times the car's tier (Street 0.5 to GOD 6, all different), a wall cancels it.
  How it is shown: "Drift score display" in `CHANGELOG.md`.
- Unchecked: not heard by ear, no real phone.

## Release notes and handoffs

### v16.33 · burnouts and drifts (published 2026-12-18)

Owner's order of 2026-12-18, given before he went to sleep: measure real burnouts, donuts and drifts, rebuild them to match, add smoke, skid
marks and sounds, test, publish without waiting. Claude did all of it, publishing included. Checkpoint to go back: "Checkpoint before burnout
work" in `AGENTS.md`.

What changed:
- `slide.js` (new, own code, no outside code): a flat rigid body on four tyres, 8 substeps per 1/120 s step. Tyre: slip curve with a peak
  (0.12 along, 0.13 rad across), combined slip (friction ellipse), contact-patch relaxation 0.32 m, load sensitivity 0.14, static axle split
  plus load transfer, every wheel spinning on its own with a limited-slip differential, brakes and a fuel-cut rev limiter. Sliding grip 0.62
  of peak on the tyre's own molten rubber (0.55 wet), rising to the car's sliding share +0.13 once the patch moves 0.5-3 m/s over fresh road.
  Peak grip 1.12 x the car's grip x weather.
- Assist on: an expert driver. Donut: holds 55 deg slip on a 3.5 m circle (steady state solved per car and grip; fallbacks 50 deg / 4.2 m and
  45 deg / 5 m). Drift: steering law unchanged, throttle servoes the rear wheel speed to the steady drift solved for the asked angle and the
  entry speed, damped by the angle's growth (0.4 s), and picks the gear. Gains found by search over all cars, four entry speeds, both ways, dry and wet.
- `circuit.js`: hands the player's car to `slide.js` while gas and brake are held, and for 1.5 s after a burnout so it pulls away with
  wheelspin; walls still apply. Sets `drift`, `burn`, `loose`, `slip` for the score, smoke and sound.
- `race.js`, `split.js`: speedometer from the ground speed; engine and squeal fed from the slide model.
- `motor.js`: limiter bounce (rounded square wave 12-16 Hz, a new rate per bout, each cut dips loudness 30% and pitch 28 cents; electric:
  none) and the squeal loop (loudness from wheelspin or slip angle, pitch higher when sliding sideways and lower when spinning on the spot,
  attack 0.04 s, release 0.12 s; wet: 40% instead of 80% loudness, low-pass 2.6 kHz instead of 9 kHz). The old squeal is silent in the slide model.
- `fx.js`: new smoke (`smoke.webp`, 21.9 KB, colours 0xd6d8dc day and 0x8c8f97 night) and per-tyre skid marks with fading.
- `scene.js`: each wheel turns at its own speed in the slide model. `wake.js`, `spray.js`: spray from spinning tyres on a wet road.
- `replay.js`: replays draw the plain effects (the slide model's tyre state is not recorded).
- `physics.mjs`: a donut check (angle 48-62 deg, radius 3-4.5 m, steady speed and rate).
- `audio/sfx/skid.wav` (102 KB). Credits in `credits.html` and `audio/CREDITS.md`. `docs/reference-motion.md`, `docs/img/*.png`.

What was measured (details, methods and error ranges in `docs/reference-motion.md`):
- Burnout (Tarlton, Camaro): held 8.6 s with 0.2 m creep; heavy smoke after about 6 s, white to light grey, never beige, only from the driven
  tyre; after release 0.6 m at 0.4 s and 1.3 m at 0.9 s (about 3 m/s^2).
- Donut (Ragnotti, Renault 5 Turbo): yaw 1.44 rad/s, centre-of-mass circle 3.48 m at 5.0 m/s, slip angle 55 deg, rotation centre 2.8 m ahead and
  1.75-2.5 m inside, front axle on a 2.4 m circle, rear on 4.3 m.
- Drift hold (aerial, Nissan 180SX on a measured parking grid): 12.4 m/s, 35 deg (26-49), yaw 34 deg/s, course 35 deg/s, radius 20 m.
- Both slides pull 0.73-0.78 g sideways. Drift entry and exit: no usable footage, not measured.

Decisions made without asking (owner asleep, safest option taken):
1. His reference videos never reached the session: free Wikimedia Commons footage was measured instead (only measured, nothing shipped).
2. Astra (Codex) was not called (0 calls): own tracking (OpenCV, a YOLOX detector, ground-plane fits) gave every number, checked on overlays.
3. Drive layout table in `slide.js`: ten AWD cars (front share 0.35-0.45), the Porsche Mission R electric, six front-engined cars; the rest
   RWD. No car in the game is front-wheel drive, so no FWD behaviour was built.
4. AWD while sliding: the front axle gets a tenth of its share in a donut or with the assist (drift mode), three tenths without the assist.
5. Electric car: wheel speed capped at 1.35 x road speed + 8 m/s (at least 22 m/s), no limiter bounce.
6. Donut target 55 deg on 3.5 m (the footage) with the two fallbacks for cars that cannot reach it.
7. Drift: the angle follows the steering (0.42 + 0.22 x the car's drift feel, in radians, at full lock) and the speed stays near the entry speed.
8. Sliding grip raised to the footage's 0.73-0.78 g; the molten-rubber share added. It also fixed an old bug: seven cars (Senna, Bolide,
   V12 Vision, Vision GT, Tomahawk, 499P, Kralzfiller) crept about 3 m in a standing burnout.
9. Speedometer shows ground speed everywhere (HUD and split screen), so a sideways car no longer shows its wheel speed.
10. Replays use the plain effects. Launch window after a burnout: 1.5 s.
11. Wet road: smoke x0.15, marks x0.3, spray from wheelspin, softer and duller squeal. Marks stay 10 s, then fade over 20 s.
12. Limiter bounce 12-16 Hz, depth 30% loudness and 28 cents. Squeal: Freesound 71741 (cleanest squeal, CC0); 76806 checked and not used.
13. Smoke sprites: Kenney 03, 05 and 09 (the owner's favourites), 128 px each in one sheet.
14. Drift exit is left to the arcade model as before: the slip angle falls to zero in 0.2-0.3 s, as in v16.31.

Ideas from reading versus own decisions:
- Read only, no code copied or ported (LibreCorsa, s&box, VitaVehicle, VDrift): combined slip and the friction ellipse, tyre relaxation length,
  load-sensitive friction, physics substeps, damping slip at very low speed so a held car does not jitter, a limited-slip differential.
- Own: the molten-rubber grip blend, the donut and drift steady-state solvers (Newton on the car's own equations), the expert driver and its
  gains (found by search), the gear choice, the limiter bounce and the squeal loop (cut at matching waveforms), per-tyre smoke and marks.

Checks (2026-12-18):
- `physics.mjs`, `assist.mjs`, `laps.mjs`, `drift.mjs`: pass. `verify.mjs`: still fails on the Ferrari SF90 XX geometry (older, known).
- Lab, all 34 cars: drifts at 10, 12.5, 16, 20 m/s both ways: 0 bad of 272 dry and 272 wet, settled in 1.5 s on average. Donut starts:
  0 bad of 204 in dry, rain and storm, settled in 2.6 s on average (worst 5.3 s, Bugatti Bolide rolling in).
- Burnout launch: front-engined RWD 3.4-3.9 m/s^2 (footage about 3), mid-engined RWD 4.8-6.9, AWD 7.4-10.9.
- Cost: `slideStep` median 8-14 us per 1/120 s step on this PC (one player car). A drift entry solves 20-24 targets in its first 0.4 s,
  0.2-1.5 ms each; a donut solves once per car and grip.
- Headless Edge, RTX 3070 Ti, frames in the same run time (old code in brackets): burnout about 905 (573-853), donut 1353 (1023), drift 468-475
  (464-467) with the drift grade effect off. With it on, a grade landing costs an 80 ms frame (older than v16.33, in "Open").
- Clips with the game's sound and overlays outside the repo: `D:\Projects\_burnout\out\clips` and `out\overlays`.

Not matching yet:
- Donut 4-6% slower than the footage; the rear axle circle 0.4 m wider.
- Drift 10% faster on a 15% wider circle when entered at 45 km/h. Grippy cars (formula cars, Bugattis, 499P) drift at 23-27 deg and gain speed.
- Burnout pull-away slower in the first 0.4 s, then on the footage by 0.9 s. Mid-engined and AWD cars launch harder than the Camaro of the footage.
- Drift entry and exit were not measured.

Unchecked: a real phone, audio by ear, physical controllers.

### Moved from AGENTS.md (2026-12-17, v16.27)

- Limit for new scenery: 10% FPS loss on High. Buildings have a light mesh, no flat picture: it would add a draw and gain nothing.
- Sky photos were cleaned with `scripts/clean-skies.mjs`. The far air follows cloud and night (`airBlend` in `look.js`, `weather` in `sea.js`).
- Tried and removed: sun and moon at height .2 in the garage (hidden behind the top bar); old style files (`garage.css`, `studio.css`, `soundtrack.css`, `split.css`, `garage.js`) and two old icons (replaced).

### v16.27 · new senna (published 2026-12-17)

- The widebody Senna (open rear, no wing) is replaced by "McLaren Senna Free" by Black Snow (CC BY 4.0, Sketchfab ea3e43a6eb004853a87fe9c58422eb96). Same id, stats, paints and sound, so saves keep it.
- `scripts/senna.mjs` builds both models from the download: duplicate driver seat and 11 stacked gear displays removed, one mesh per material, matte and metal values set by hand (the export
  had every surface as a mirror), lamps got names of their own (`senna__tail`, `senna_headlamp`). `scripts/measure-senna.mjs write` measures wheels and steering wheel into `axles.js` and `helms.js`.
- Standard 1.65 MB and 236k triangles (was 4.7 MB, 271k), Ultra 2.3 MB and 400k. 73 meshes.
- Checked in headless Edge on the RTX 3070 Ti: both models, both drivers, steering left and centre, garage and race by day and night, light models. physics, assist, laps, drift passed.
- Seen, not changed: the very light model (from 120 m) loses the wing's end plates.

### v16.26 · real drivers (published 2026-12-17)

- Drivers: `seats.js` holds hips, feet, lean, size and arm shape for all 34 cars, male and female. Back on the backrest, feet in the footwell. Arms and legs are solved per frame, no arm longer than 98%.
  The man is 85 to 96% size in most cars because the roofs are low. The Kralzfiller in Ultra stands 62 mm higher, so its seat rises with its steering wheel (`rise`).
- Steering: 32 cars turn their own wheel, cut out by geometry (`helms.js`). P1, Jesko, 570S and Ferrari Vision GT have theirs pulled 45 to 90 mm closer. The Scuderia F1 had none and got the one of the
  MCL60 (Redgrund, CC BY 4.0, `fleet/helm-f1.glb`). The One:1 is an empty shell with black glass and needs none. BMW G82 and Bolide: see-through cabin material hid the rim, now solid with cut-outs.
- Road wheels: the old code guessed wheels by shape. Cause of still tyres and turning body parts. `axles.js` now lists centre, axis, radius and parts for every wheel, calipers and body stay.
- Audi R8: the cabin was empty in the Sketchfab original too. Replaced by "Audi R8" from DisneyCars/supercarmodels (CC BY 4.0), lighter than the old one in both sets.
- Light models: Bolide, Scuderia F1, LaFerrari and Mustang lost wheel parts in the distance. `looseWheels` in `scripts/car-lods.mjs` simplifies wheels apart from the body, up to 4000 and 800 triangles more.
- Glass: the Senna's white glass layers made a milky screen, now dark and clear. A cover over the Ferrari Vision GT front rims turned white in the sun and is hidden.
- Sky: the night horizon was a hard coloured strip from the photo's own ground and haze. Photos cleaned (`scripts/clean-skies.mjs`), far air blended at night and under cloud, the sea turns grey under rain clouds.
- Credits: 14 road cars were missing from `credits.html`, added from the source written in each file.
- Checked in headless Edge on the RTX 3070 Ti: 34 cars, both drivers, standard and Ultra models, side, front, above, full left, centre and full right; a short real drive with the keyboard in every car
  (wheels turn, no body part moves); eight tracks at day, sunset and night, clear, overcast and rain; physics, assist, laps, drift.
- Seen, not changed (from the source models): some tyres stand 11 to 23 mm above the road (R8, Senna, Bolide, Utopia, Tomahawk, 499P, Centenario, Alpine), front wheels of One:1 and Centenario are
  modelled slightly turned. The woman's suit shows a little below the thin seat base in P1, Jesko, Vantage, C8, Mustang and 570S, only with the car cut open.
- Speed, Marina, High, 1080p, 10 cars close together, four places: 19.9 / 20.5 / 21.1 / 15.2 ms, v16.25 20.2 / 20.5 / 20.9 / 15.2. No loss.
- Not checked: a split screen race (needs a controller), a real phone, a full race played by hand.

### v16.23 · photo mode (published 2026-12-17)

- Freeze: no step, clock, sound or HUD animation runs. `scene.js` has its own clock (`stopped`, `behind`) so sea, rain, flakes and spray hang still. A frame with no time in it no longer
  moves the nitro particles.
- Picture: own buffers, freed on leaving. Scene with depth, one gather blur (reads softer copies of the picture between its points, otherwise a hammered pattern shows), then the race's bloom,
  flare and grade, exposure, filter.
- Detail: the drone sets car levels, far pictures, draw distances, shadows, flakes and seats. Ultra table x2 on PC, x1.2 on phones, times the zoom. Cars use the model the race loaded, the larger
  Ultra car files are not fetched for a photo.
- Time of day: only light and colour change, and go back on leaving.
- Checked in headless Edge on the RTX 3070 Ti: day, sunset, night, rain, all eight tracks, phone size upright and sideways with touch (stick, up, look, pinch, tap to focus, share sheet
  through a stand-in), simulated gamepad, entry from race, countdown and pause menu, resize, lost graphics context. Race state identical before and after, picture differs by at most 4 of 255
  (grain). Ground, rocks, barriers, cars and 300 m all stop the drone. physics, assist, laps and drift passed, `circuit.js` untouched.
- Not checked: a real phone and its share sheet, a physical controller, the shutter by ear, speed on phones.
- Seen: sharp light points can show faint dots in the blur preview. The saved photo uses more than twice the samples.

### v16.22 · far sights (published 2026-12-17)

Branch `distance-lod` (2026-12-17, approved by the owner with the distances as they are, handed to Codex to publish as v16.22):
- Cars: full, light from 38 m, very light from 120 m to 600 m, wearing the loaded car's own paint, lamps and livery. Not the W14 (licence): gone at 245 m.
- Lit pictures with a melt for houses, temples, castles, palaces, Azure towers, palms, boats. Mountains get a light mesh.
- Skipped, no real gain: villas, grandstands and pit buildings, Azure downtown block, Marina towers.
- Shaders are warmed for the buffer the race draws into (`aim` in `scene.js`): no more 2.7 s stall on the first race frame.
- The temporary sliders are gone. Distances live in `distances.js`, numbers in `CHANGELOG.md`.
- Unchecked: real phone, two real players in split screen.

Fast-forwarded 683948b, built with npm.cmd, release 9848f8c, gh-pages 54fc313. Live label, distances.js and fleet-lod/alphatauri-at04.glb verified. Claude reported physics, assist, laps and drift passing and headless Edge checks on a real GPU. Known SF90 XX verification failure remains. Audio by ear unchecked.

### v16.21 · ghost and drift (published 2026-12-17)

- Published ghost-drift (9f5d164) via release commit ba26f3a and gh-pages commit 18d1791. Solo lap records and ghosts, drift grades and payouts, and the SSS screen break are live.
- Build passed. Claude reported passing drift, laps, physics and assist checks and headless Edge tests. Codex verified the live label and HTTP 200 for drift/grade_SSS.webp, countup/countUp.min.js and audio/sfx/grade.wav. Physical phone and listening checks remain open. The Ferrari SF90 XX geometry failure in verify.mjs predates this release.

### v16.20 · garage loading (published 2026-12-16)

The garage loads once and stays visible during car swaps. Loading rings appear on race buttons, split previews and lobby, music play and app update.
Codex built and verified the live label (gh-pages aa88e9a). Claude reported passing physics and assist checks and CPU-rendered browser tests. The music and app update rings were not observed running. Real GPU, phone, controllers and audio remain unchecked. The known Ferrari SF90 XX geometry failure in verify.mjs remains open.

### v16.19 · garage and spray (published 2026-12-16)

Polish-3 merged into main and published as a fast-forward update to gh-pages (33cab9b). Codex ran the release build and verified the live label. Claude reported passing physics and assist checks and tested the changes in SwiftShader.
Real GPU, Android hardware, physical controllers and audio remain unchecked. The known Ferrari SF90 XX geometry issue in verify.mjs remains open.
For the owner to decide: `dist/credits.html` ends with a leftover Cloudflare challenge script that was there before this branch. Not touched.

Order: Task 2 road reflection, Task 1 wake and spray, Task 4 colours, Task 3 windows.

**Task 2, road reflection: done.** Every case where the mirror was off or weak, and what happens now:
1. Cloud of .20 or more without rain. This was the bug: the shader scaled the mirror by `1.35*wetRoad` and a dry cloudy
   road has wetRoad .05-.27, so 64-93% of the shine went missing. "Clear" is only about 10% of random races, so most dry races looked dull.
   Rain now only adds shine, clouds never remove it.
2. Performance tier (`reflection:0`). Same in v16.10. Now a cheap reflection in the road shader: graded sky photo, nearest
   towers, palm rows, lamp streaks, seasonal roadside tint. No second scene pass.
3. Auto quality falling to Performance after slow seconds. Uses the same cheap reflection.
4. Touch devices in any weather except Clear. The real mirror is now off only in rain (cheap one instead).
5. First seconds of a clear race: the v16.10 panorama for the mirror was not awaited, and never loaded if the race started on Performance.
6. Clear with cloud 0-.19 reflected a dimmed, hazed sky. The mirror pass now uses the full v16.10 grade.
7. Marina night: exposure rose from .79 to 1.06 with the photo sky (v16.16). The dry road keeps its v16.10 tone.
8. No WebGL 2: software renderer, never had a mirror. Unchanged.

**Task 1, puddle wake and spray: done.** Grip physics untouched.
- `dist/wake.js`: a wave height field (44 m window fixed to the road, 256/320/384 texels on Balanced/High/Ultra) pressed along the strip each tyre
  rolled over since the last frame. `waterfilm.js` reads it for slope, crest light, churn and wet specks, only inside puddles. Split screen has one field per player.
- Phones and Performance use `createTrails`: strips that widen and fade, no texture passes.
- `dist/spray.js`: instanced droplets stretched along their velocity (a landed one leaves a small wave and a wet speck), side sheets and
  rear rooster tails with a burst on puddle entry, low alpha mist. All lit by ambient, sun, and the nearest headlights and tail lights.
- Seen in SwiftShader at 9, 20, 32 and 60 m/s, day, sunset and night, Performance to High, phone mode, split, replay camera. No GL errors, no
  memory growth over three reloads. Unchecked: real GPU speed, real phone.

**Task 3, garage and all windows: done.** Rules are in `DESIGN.md`.
- Garage: the painted bay is gone on WebGL. `bay.js` builds a wet terrace by the sea with the real track towers, palms, photo sky and the sun or NASA
  moon behind the car, all mirrored. Drawn only when something changes. No WebGL 2: painted backdrop and software car, as before.
- All windows share one component and sit in the centre: settings (Sound, Graphics, Driving, Controls, App), race setup, car list, music, briefing,
  pause, results, graphics overload. The split lobby and lanes use the same tokens. The race HUD keeps its look.
- Swatches are grouped by finish with the paint name and finish beside them. Car list shows all cars with speed bars, race setup shows every circuit outline.
- Controller: LB and RB also change the settings section. `#lookBack` has an eye icon, it shared one with Reset.
- Every localStorage key read back after a reload (quality, distance, FPS, camera, assist, driver, light, paint, tour, audio, mute).
- Seen in SwiftShader at 1920x1080, 1440x810, 1366x768, 1280x720, 1024x768, 844x390, 390x844, 360x740 in all three times of day, plus reduced motion, no WebGL, mocked
  controller, split lobby and race. Finish checked by placing the car 190 m before the line and driving over it: film, results, prize money, garage, no errors. Unchecked: real GPU, real phone, real controllers, audio.
- Garage background (owner request after task 3): three ranges of the race mountains behind the towers (near, mid, far, paler with distance), the race's cloudy sky
  (quarry_cloudy) at all times of day, sun and NASA moon from the race sky shader, moved down clear of the top bar. The garage lens is long, so the visible part of the sky comes from
  an 8K crop (52 KB, `CLOSE` define in `look.js`, garage only). Off phones the garage always uses bloom, sun flare and grade. Phones get them on High and Ultra.
  Day, sunset and night viewed on desktop, plus phone day (portrait) and sunset (landscape). Full race to the garage and back without errors. Adds 152k triangles, twice with the mirror.
  Latest CPU reading 1.9 s per drawn frame without post effects. Not measured on a GPU.
- Cost before that: the terrace takes about 1.3 s per drawn frame on the CPU renderer (old bay .24 s), more than half of it the mirror. It matters only while turning the car. Not measured on a GPU.

**Task 4, car colours: done.** `dist/paints.js` holds the palette, signatures, shader and swatch styles. `finishes.js` keeps glass, trim and `factoryLivery`.
- Livery cars, never repainted: all Formula cars (SF23, MCL60, AMR23, A523, RB19, AT04, W14), Ferrari 499P, Porsche Mission R.
- Lamborghini V12 Vision GT (`factoryLivery`) starts in its original livery and rivals always wear it. The player can still pick a colour, as before.
- Start in factory finish, signature one tap away: Bolide, Tourbillon, One:1, Utopia, Centenario, Viper, Kralzfiller. All other road cars start in their signature.
- Centenario body (`Carbon_R`) could not be painted before, now it can. Original carbon stays its default.
- `marinaGarage` is now `{id,paints,finishVersion:3}` with paint names. Old list positions are translated on load (tested v1, v2, broken data). Going back to v16.18 resets garage colours only.
- Seen in SwiftShader: all 31 colours on the P1 in clear day, sunset, night, day storm and night storm, and every car in its signature. Unchecked: phone, real GPU.

- weather-2 part 7 on v16.17. Skippable grid flyover and chase handoff. Corrected split overlay and clear mirror. Build, physics and assist passed.

### Handoff to Claude - weather-2

Branch weather-2, based on 2c8d167. Publish the branch tip under the current publisher-only instructions. Merge, bump the label, build, publish main and gh-pages without force, verify live and send Mohammad the link. The v16.17 notes and older stage handoffs below describe past releases.

- Solo shows a briefing and a 10 second flyover. Continue or close, then Skip. Keyboard Enter/Space/Escape or pad A. Split shares a briefing and goes directly to countdown. Clock is display only, 06:00-11:59, 15:00-18:30 or 20:00-03:00. Existing song metadata and assigned grid slots supply the details.
- Clear restores original reflector strength, asphalt response and the original panorama in the reflection pass (painted Marina night mirror). Main sky stays weather-driven. No extra steering kick. Wheel centres use available mesh axles, else +/-0.82 and body half-length factors. The mobile path omits the expensive wake and extra mist.
- SwiftShader local Edge on Marina. Controlled P1 screenshots for day, sunset and night across v16.10 (local tag 4cd71a9), v16.17 and this branch. Black, dark red and navy storm paint, forced wheel splash at 9/32/65 m/s, six-car staged drone frames, desktop and portrait briefing. Short offscreen 480x270 samples include JPEG readback, two frames per step, one P1, storm. Short/Normal/Far/Max FPS: Performance 2.84/1.97/1.58/1.98, Balanced 1.36/1.11/.84/1.11, High .95/.96/.94/.88, Ultra .78/.60/.64/.57. These samples are noisy.
- Verify real Android and RTX performance, physical A input, audio, water wake in motion and camera clearances on other tracks. No exhaustive car or track visual pass. No new unresolved licences.


- weather-2 part 6 on v16.17. Race briefing from actual grid, song, time period and forecast. Split shares one briefing.

- weather-2 part 5 on v16.17. Restore v16.10 dry mirror weight and Marina night pavement tint. Local tag v16.10 at 4cd71a9.

- weather-2 part 4 on v16.17. Continuous correlated weather with two HDRs and URL overrides.

Debug URL ?cloud=1&rain=1&wind=.8&direction=1&fog=.004&lightning=1 (direction radians, fog density). Clear below .2 cloud, partly cloudy below .55, then overcast. Rain requires .55 cloud and scales to full by .95. Positive rain below .25 light, then rain, heavy at .60 and storm at .85. Lightning above .72 rain.

- weather-2 part 3 on v16.17. Wet weather body fill and rim shader plus brighter rear lamps.

- weather-2 part 2 on v16.17. Independent render range 0.7x to 2x with scaled fog and mobile cap.

- weather-2 part 1 on v16.17. Path wakes and four wheel spray using axle positions with body size fallback.

### Handoff to Claude - stage 5
- weather-stage-5, last implementation commit 0559c3f (this handoff follows it). Based on 3d55cf4. Review in sequence. Claude owns release label, build, merge, deploy and live verification.
- Random race weather and lightweight touch rendering. Changed AGENTS.md, dist/credits.html, dist/look.js, dist/rain.js, dist/scene.js, dist/sw.js, dist/waterfilm.js, dist/weather.js, physics.mjs.
- Sources verified for this stage (design references only where indicated)
- No new third-party assets. Existing Three.js WebGL renderer, MIT https://github.com/mrdoob/three.js/blob/r180/LICENSE
- Local build, physics.mjs and assist.mjs passed. Random choice tests, wet starts for 34 car definitions on applicable circuits and two AI finishes per track in storm simulation. Reviewed Edge SwiftShader Marina split storm and solo screenshots. Short frame samples across stages, FPS: Performance storm 0.87, Balanced storm 0.61, High rain 0.29, Ultra rain 0.47. Simulated touch Performance 720x360 DPR 0.65, two cars, six frame intervals: clear night 1.35 vs storm night 1.23. Different fields and scenes across tiers, no GPU inference. No visual verification of every car or season.
- Check on RTX PC and Android: actual FPS, transitions, rain and nitro together, road readability and grip at speed. Keep the newer main handoff instructions when merging. Stage branches are cumulative. No physical GPU, phone or listening test. No pending licence question.


### Handoff to Claude - stage 4
- weather-stage-4, last implementation commit a632c82 (this handoff follows it). Based on 1a4d39f. Review in sequence. Claude owns release label, build, merge, deploy and live verification.
- Partial wet grip, wheel spray, rain loop and delayed thunder. Changed AGENTS.md, dist/audio/CREDITS.md, dist/audio/sfx/rain.mp3, dist/audio/sfx/thunder.ogg, dist/circuit.js, dist/credits.html, dist/fx.js, dist/motor.js, dist/nitro.js, dist/race.js, dist/scene.js, dist/sw.js, dist/weather.js, physics.mjs.
- Sources verified for this stage (design references only where indicated)
- Rain 2.mp3, Ylmir CC0 https://opengameart.org/content/rain-loopable
- sfx100v2_thunder_01.ogg, rubberduck CC0 https://opengameart.org/content/100-cc0-sfx-2
- Existing three.quarks batch and sprite, Forrest Sun MIT https://github.com/Alchemist0823/three.quarks/blob/master/LICENSE
- NASA TN D-2056, conceptual only https://ntrs.nasa.gov/citations/19640000612
- Aquaplaning, conceptual only https://en.wikipedia.org/wiki/Aquaplaning
- Local build, physics.mjs and assist.mjs passed. Edge SwiftShader Performance storm at 95 km/h, reduced bright spray after inspection. Web Audio decoded both clips (26 s, 5.265 s). Grip bounds, split and thunder timing tested. No tyre width data. Central strip approximates the racing line.
- Check on RTX PC and Android: wet steering, spray, bolt intensity and sound balance. No physical GPU, phone or listening test. No pending licence question.


### Handoff to Claude - stage 3
- weather-stage-3, last implementation commit e6553a1 (this handoff follows it). Based on 6328c86. Review in sequence. Claude owns release label, build, merge, deploy and live verification.
- World-space puddles, sharp wet reflections and 30-frame ripple atlas. Changed AGENTS.md, dist/credits.html, dist/scene.js, dist/sw.js, dist/tour/ripples.png, dist/waterfilm.js, dist/weather.js.
- Sources verified for this stage (design references only where indicated)
- zookeeper ripple heights, CC0, packed at 256 px per frame https://opengameart.org/content/seamless-animated-raindrop-ripples-texture
- Asphalt 02 by Rob Tuytel, CC0, existing https://polyhaven.com/a/asphalt_02
- GloriousGlider8 V3, MIT, puddle and wind concepts https://godotshaders.com/shader/rain-puddles-v1/
- Llorenc Sole, technique only https://lowysole.github.io/post/rain-shader
- Three.js Reflector MIT, existing https://github.com/mrdoob/three.js/blob/r180/LICENSE
- Local build, physics.mjs and assist.mjs passed. Inspected Edge SwiftShader High rainy Marina night grid with wet reflections. Ripple motion not confirmed by still.
- Check on RTX PC and Android: ripples under cars, dry contrast, puddle boundaries and reflection quality. No physical GPU, phone or listening test. No pending licence question.


### Handoff to Claude - stage 2
- weather-stage-2, last implementation commit 8e99b27 (this handoff follows it). Based on de2990a. Review in sequence. Claude owns release label, build, merge, deploy and live verification.
- GPU precipitation and synchronized road impacts. Changed AGENTS.md, dist/credits.html, dist/rain.js, dist/scene.js, dist/sw.js.
- Sources verified for this stage (design references only where indicated)
- Rain shaders adapted, Kingsley 2026 MIT https://github.com/CK42BB/procedural-weather-threejs
- Three.js MIT design reference only https://threejs.org/examples/#webgpu_compute_particles_rain
- Rain rendering chapter, design only https://advances.realtimerendering.com/s2006/Chapter3-Artist-Directable_Real-Time_Rain_Rendering_in_City_Environments.pdf
- Local build, physics.mjs and assist.mjs passed. Inspected forced storm at sunset on Balanced, Edge SwiftShader. Drops and tiny ground jets visible.
- Check on RTX PC and Android: splash scale, wind and visibility at speed in both views. No physical GPU, phone or listening test. No pending licence question.


### Handoff to Claude - stage 1
- weather-stage-1, last implementation commit 691f733 (this handoff follows it). Based on 1d3b7f8. Review in sequence. Claude owns release label, build, merge, deploy and live verification.
- Weather HDRs and graded lighting for all three times of day. Changed AGENTS.md, dist/credits.html, dist/look.js, dist/scene.js, dist/sw.js, dist/tour/castel_st_angelo_roof.hdr, dist/tour/kloofendal_43d_clear.hdr, dist/tour/overcast_soil.hdr, dist/tour/quarry_cloudy.hdr, dist/weather.js.
- Sources verified for this stage (design references only where indicated)
- kloofendal_43d_clear 1k Radiance HDR, Poly Haven CC0 https://polyhaven.com/a/kloofendal_43d_clear
- overcast_soil 1k Radiance HDR, Poly Haven CC0 https://polyhaven.com/a/overcast_soil
- quarry_cloudy 1k Radiance HDR, Poly Haven CC0 https://polyhaven.com/a/quarry_cloudy
- castel_st_angelo_roof 1k Radiance HDR, Poly Haven CC0 https://polyhaven.com/a/castel_st_angelo_roof
- Verified CC0 https://polyhaven.com/license
- Existing Three.js HDRLoader and PMREM, MIT https://github.com/mrdoob/three.js/blob/r180/LICENSE
- Local build, physics.mjs and assist.mjs passed. MD5 checked against API. Inspected Edge SwiftShader forced overcast Performance daytime Marina grid. Clear default until stage 5.
- Check on RTX PC and Android: cloud exposure, moon, fog and fallback loading. No physical GPU, phone or listening test. No pending licence question.


Previous release: v16.19 · garage and spray (published 2026-12-16). Before it v16.18 · weather 2. Weather-2 (race briefing, grid flyover, wheel spray and wakes, render range, correlated weather) merged from Codex without second review; see its handoff note above for unchecked hardware items.
- Weather stages 1-5 are merged and live (handoffs above are history). Release fix: the race now waits for moon.jpg as well as the sky HDR.
- Design behaviour: road mirror reflections appear only in overcast, rain and storm on non-touch devices; clear races have a dry road.
- Not checked: real GPU frame rate, phone, listening test of rain and thunder, split screen in this review.
- Random 25% each per WebGL race including restart, shared by split players. Coarse touch devices skip the mirror and atlas, use smaller puddles and 620-960 storm drops. Physics and presentation share the same mask. Existing seasonal particles still run.

Earlier, v16.16 · marina sky:
- Dusk Marina night now uses the graded photo sky and NASA moon like the other tracks (owner request). The painted neon sky is only the fallback if the HDR fails to load.
- Night moon: disc replaces the sky glow behind it (craters visible), soft halo and two faint rings, calmer night glow. Checked on a sky-only SwiftShader render, not in a race or on a real GPU.
- Human drivers in solo and split retain normal drafting (+7% cap, +5 m/s^2 maximum). Same wake eligibility. Charge takes 2 s close and centred, up to 5 s near edges, drains 65 percentage points/s outside. Full automatically replaces normal drafting with +15% cap and +12 m/s^2 under throttle for 1.5 s, independent of nitro. AI unchanged. Recovery clears the bonus.
- Per-view meter and wind trails, up to +4 degrees chase FOV, rising filtered existing hiss.wav panned in split. Physical audio and GPU unverified.
- Split Original paint and per-seat palette where supported. Click name or L / controller X for current series. Round solo map, FPS only in both modes. Shared full refill bottles per validated lap, passive refill unchanged. Sketchfab bottle integrated with environment reflections, cyan glow and ground ring.
- v16.12 split garage live. Desktop WebGL2. Left controls series, track, light and volume. Each side selects car, camera and quality. Shared canvas uses higher resolution budget, split draws skip solo postprocessing. Physical pads, GPU and audio pending.
- Cameras: Normal and Immersive (V key / camera button).
- Day / Sunset / Night looks, Poly Haven sky, NASA moon, FFT ocean, Ultra graphics with KTX2 car textures.
- Lamborghini V12 Vision GT canopy glass is clear (opacity .14 in `finishes.js`).
- Drivers exist in cars (code from v16.7). Seat placement per car is NOT fully verified.

### Drift score display (v16.21, moved from AGENTS.md)

  Letters are centred 3D art (`drift/grade_*.webp`, 19% of the screen height), the plain font stands in until they load; money right under it (CountUp.js in `countup/`, it only draws the balance from `lobby.js`), glass above the HUD.
  The letter, shake and ring land on the boom, followed on the audio clock. SSS breaks the screen for 4.4 s. Picture and sound only: physics, lap
  time and ghost never change. Settings, Driving: "Shake and screen break" and "Drift test buttons".

## Tried and removed

- v16.38, bark of the plants in packed pictures: shipped, taken back in v16.39 (an old `flora.js` on a phone could not read them, all trees gone), like boulders, palace and grandstand (grain).
- v16.38, tried and NEVER shipped (details in `docs/performance.md`): leaves in packed pictures (their edges move by a pixel), simpler far towers from 1.5 pixels (lit windows jump), sharper
  mipmaps in packed pictures (far roads and facades looked crisper than before), all glass of a car in one mesh (tint of side windows changed).
- polish-3 garage. Removed `garage.css`, `studio.css`, `soundtrack.css`, `split.css`, unused `garage.js`, and the old controller.svg and keyboard.svg icons.
  Moon and sun at height .2 hid behind the top bar, lowered. Left half of the terrace mirror was missing: an off-centre lens needs its horizontal offset negated
  in `Reflector.js`, an oblique near plane change was the wrong guess. Open Props and Motion were allowed but not needed.

- polish-3 wake and spray. Cause of the cartoon bubbles: round soft three.quarks sprites of one size, unlit, plus a ring wake. Also tried and
  dropped: a bow wave as a bead per frame (ladder pattern, now a strip given back by the next strip), thick sheet threads (looked like grass or
  flames), sharp ridge lines in the phone trail (looked like wheel ruts), full strength rain rings (read as bubbles from far).

- Weather-2 split HUD initially covered the briefing. Hide the HUD for that state and wait for attachment in the browser test.

- weather-2: first overhead aim could rotate at vertical, corrected with a forward offset and lateral arc. Retested with six cars. Discarded random v16.17 comparison screenshots and forced the intended preset inside the test harness. Clear mirror weight alone left different sky tint, so the mirror pass uses the earlier panorama.

- Weather-2 replaced point rings with path wakes. Kenney returned 403 and OGA pixel splatter did not fit, retained the existing particle sprite.

- Weather 3: Windows tar lacked LZMA and py7zr dependencies failed on Python 3.15. Unpacked the CC0 archive with 7zip-bin outside the repo instead.

- v16.13 discarded last-child map lookup because the FPS element follows the canvas.

- Drift-entry kick fix in `dist/circuit.js` (no kick with a centred wheel, no stacking on brake taps),
  dropped by the owner on 2026-12-16 as not useful. Never committed. Do not redo it unless asked.
- First-person (cockpit) camera, v17.0 to v17.2, removed by the owner on 2026-12-16 because it was full
  of problems. The site was restored to the v16.7 code (released as v16.8). The whole attempt is kept in
  git history: commits `7cca910`, `ff8979b`, `6e3045f` (and the removal `76eb5ea`). It included real-size
  drivers, hands on a turning wheel, blurred mirrors, cabin audio, head sway. Do not bring it back unless
  the owner asks.
  Lessons from it, useful for any driver/seat work:
  - Seat position cannot be guessed from the model. Cars differ: centre tunnels, single centre wheel
    (Kralzfiller), seat mistaken for roof (Jesko), driver on the right or left.
  - What worked: top-down cutaway renders of every car to see seats and wheel, then a per-car seat table
    plus the car's own steering wheel mesh (found by name) to decide the driver side.
  - Open-cockpit cars (Bugatti Bolide) kept the car's original steering wheel visible next to ours,
    because the original wheel was only hidden for closed cars. Hide the original wheel for every car.
  - Brought back on the owner's order as the Cockpit camera of v16.32, after the arm fix (see the change log). No mirrors this time.
- Arm fixes tried and dropped in v16.32 (driver hands work, 2026-12-18):
  - Elbows that follow the wheel's turn (30, 50 and 70%): more folded skin triangles, not fewer. The fixed elbow direction per seat (`elbows`) stays.
  - Smoothing the female model's skin weights (6 to 60 rounds): cut the creases that steering makes in the armpit and inner elbow by only about 40%.
  - Re-binding the female skin at the seated pose: 64 to 55 folded triangles alone, 11 to 29 with smoothing. Cleaning small weights: no gain. Not kept,
    because what is left is already out of sight in the game (inner elbow, at most 0.054% of any view) and the licensed model's weights stay as made.
  - `hands.mjs` holds the remaining creases to that size.

## Sources by feature

### Koenigsegg One Pro (2026-12-18, v16.36)

- Car: "Koenigsegg One Pro" by Allay Design (https://sketchfab.com/Alister.Dsa), https://sketchfab.com/3d-models/26d50f742f3241f5a36081d93205c764 . Label CC BY 4.0,
  text "exclusively for personal use", no commercial use. Shipped by the owner's decision, author not asked. Replaces the One:1 (model b4e5a4c5fa5d4d45acd6715d3325254f).

### Trackday V10 (2026-12-18, v16.35)

- Car: "2026 Kralzfiller Trackday V10" by Dave Love SketchFab (https://sketchfab.com/Tyler_Dave), CC BY 4.0 (page read 2026-12-18, nothing in the
  text limits it). https://sketchfab.com/3d-models/d486b2662d314db8b5afc71bd1488c3c . Replaces "Kralzfiller Intercollecto Intercorrencia GTR" by Qwertyazzertyx.
- Engine: no new sound. `rec-sto` (Huracan STO V10, already credited, CC BY, not CC0); no CC0 V10 recording is in the game.

### Hand motion and impact camera (2026-12-18, v16.34)

No new asset ships. Measured from three videos the owner sent (a drift onboard and two parts of a Spa lap), kept outside the repo. Written
sources: formula1-dictionary.net/steering_tech.html (read); driverseddirect.com, practicalmotoring.com.au parts 1 and 2 and the paddocklink
hand-position guide could not be opened (search snippets only). Code is our own. Details: `docs/hand-motion.md`.

### Burnouts, donuts and drifts (2026-12-18)
- Tyre smoke: Kenney Particle Pack, CC0, smoke_03, smoke_05 and smoke_09 scaled to 128 px and packed into `dist/smoke.webp`.
  https://github.com/Calinou/kenney-particle-pack (https://kenney.nl/assets/particle-pack)
- Tyre squeal: "Nissan Maxima handbrake turn (04-25-2009).wav" by audible-edge, CC0 (licence read on the page 2026-12-18), seconds
  6.12-6.95 high-passed and looped into `dist/audio/sfx/skid.wav`. https://freesound.org/s/71741/ . Checked, not used: https://freesound.org/s/76806/
- Measured footage (Wikimedia Commons, not shipped): the list in `docs/reference-motion.md`.
- Read for ideas only, nothing copied: LibreCorsa, s&box, VitaVehicle, VDrift.

### Sources list moved from AGENTS.md (2026-12-18)

Sources of the newer features (weather, water, garage, icons), item by item with links: "Sources by feature" in
`CHANGELOG.md`. Add new ones there, and here when it is a new place to search.

Models:
- Car Nitro Bottle by ion.fbx (CC BY 4.0): https://sketchfab.com/3d-models/car-nitro-bottle-653db48eeaf543f3abec580e5f59fdbc. Downloaded through inbox and used as dist/nitro.glb with in-game scaling, reflections and glow.
- Sketchfab (https://sketchfab.com): most cars (authors such as redgrund for formula cars, vecarz, kevin,
  iSteven, DFLEX, BlackSnow, SDC Performance), Kralzfiller GTR, boats, villas, skyscrapers, grandstands,
  warehouses. Downloaded with an API token that lives ONLY as the GitHub repo secret `SKETCHFAB_TOKEN`.
  Never put the token in chat, code, or files.
- Carros collection: https://github.com/pedrosoandre/carros (Ferrari, McLaren, Aston Martin cars)
- Codriver 3D assets (CC BY 4.0): https://github.com/codriver-io/codriver-3d-assets (towers, bridges)
- Mint free 3D models (CC0): https://github.com/mintdotgg/free-3d-models (temples, houses, palaces)
- Kenney (CC0): https://github.com/ETdoFresh/kenney.nl (garages, offices, houses, rocks, lantern)
- ToxSam open-source 3D assets: https://github.com/ToxSam/open-source-3D-assets (Lamp01, BellStructure)

Textures and sky:
- Poly Haven (CC0): https://polyhaven.com (asphalt, mud, brick, plaster, concrete, sand, rocks, metal,
  HDR skies Kloppenheim and Sunflowers). Some came through Horizon County:
  https://github.com/Uttkarshchambiyal/horizon-county
- NASA Scientific Visualization Studio: https://svs.gsfc.nasa.gov (Moon image, `tour/moon.jpg`)

Shaders and libraries:
- three.js (MIT): https://github.com/mrdoob/three.js (core, loaders, Water, VignetteShader)
- fft-ocean (MIT): https://github.com/jbouny/fft-ocean (far ocean)
- glsl-studies (MIT): https://github.com/gokayfem/glsl-studies (falling snow hash)
- three.quarks (MIT): https://github.com/Alchemist0823/three.quarks (light trails)
- THREE.Fire (MIT): https://github.com/mattatz/THREE.Fire (exhaust flames, with Fire.png)
- Light glows (CC0): https://github.com/RPicster/Godot-particle-and-vfx-textures; light trails (CC0, Kenney): https://github.com/Calinou/kenney-particle-pack
- Basis Universal (Apache 2.0) and ktx2-encoder (MIT): Ultra-quality car texture compression

Audio:
- Engine packs: https://github.com/justinagaudelli-eng/supercar-engine-sound
- Wikimedia Commons recordings of Lamborghini / McLaren / Porsche engines (CC BY 3.0)
- Freesound (CC0 / CC BY): tyre squeal, nitro, impacts - see `dist/credits.html`
- Stunt Rally 3 (CC BY 4.0): electric motor loop for the Porsche Mission R
- Music (`dist/music/`): original AI-generated soundtrack made by Mohammad with Gemini. Not from any
  third-party source.

Fonts: Barlow and Barlow Condensed (SIL OFL).
Plants, houses and land (v16.24, v16.25): PlantCatalog and about 30 other Sketchfab authors (CC BY 4.0), Poly Haven and ambientCG (CC0). Every link is in `dist/credits.html`.


### Photo Mode (2026-12-17)

- Shutter: camera shutter 2 by mywhats, CC0. https://freesound.org/s/175516/
- Blur: own code after Dennis Gustafsson's single pass bokeh idea. https://blog.voxagon.se/2018/05/04/bokeh-depth-of-field-in-single-pass.html
- Icons camera, up, down, share: Phosphor bold, MIT.

### Drift score and screen break (2026-12-17)
- Grade sound: Whoosh Impact by Qvantor, CC0 (licence read on the page), https://freesound.org/s/879270/ . Cut to 0.45-1.95 s, 16 bit: `dist/audio/sfx/grade.wav`.
- Letters: Racing Sans One, SIL OFL 1.1, npm `@fontsource/racing-sans-one` 5.3.1: `dist/drift/RacingSansOne.woff2`.
- Cracks: `dist/drift/cracks.jpg`, AI-generated with Google Gemini, supplied and approved by the owner.
- Shards: `dist/drift/glass.jpg` and `shapes.json`, from a broken-glass photo supplied by the owner, 48 pieces cleaned up by Codex with image generation. The owner confirmed on 2026-12-17 that the photo is from a stock image site and licensed (site and licence name not recorded).
- Money counter: CountUp.js 2.10.1, MIT, npm `countup.js`, https://github.com/inorganik/countUp.js : `dist/countup/countUp.min.js`, unchanged, with `license.txt`.
- 3D letters: `dist/drift/grade_*.webp`, AI-generated by Codex (built-in image generation) after Racing Sans One, cut out of black here.

Polish-3 garage and windows
- Phosphor Icons, bold, MIT, as one sprite `dist/icons/ui.svg` https://github.com/phosphor-icons/core (licence kept in `dist/icons/phosphor-license.txt`)
- Guidance only, nothing copied, all MIT: https://github.com/Leonxlnx/taste-skill, https://github.com/nextlevelbuilder/ui-ux-pro-max-skill,
  https://github.com/emilkowalski/skills, https://github.com/VoltAgent/awesome-design-md
- Garage terrace uses assets already here: Codriver towers, palms, Asphalt 02, quarry_cloudy (Poly Haven CC0), Namaqualand boulders 03 and 04 (Poly Haven CC0), NASA moon.
- `dist/tour/quarry_cloudy_low.webp` is the low sky cut from the 8K original of quarry_cloudy, CC0 https://polyhaven.com/a/quarry_cloudy (colours stored divided by 4)

Polish-3 water
- Kenney Particle Pack 1.1, CC0, only the alpha of `smoke_07.png` at 256 px for mist https://kenney.nl/assets/particle-pack
- Evan Wallace webgl-water, MIT, height field method (own code) https://github.com/evanw/webgl-water
- Shawn Hargreaves MotoGP wakes, idea only https://www.shawnhargreaves.com/blog/motogp-spray-and-wakes.html
- Spintires mud and water article, idea only https://gamedeveloper.com/programming/mud-and-water-of-spintires-mudrunner

Weather-2 clear mirror: existing Sunflowers Pure Sky https://polyhaven.com/a/sunflowers_puresky (CC0).
Weather-2 weather icons (sun, moon, cloud, cloud-rain, cloud-storm) by Pawel Kuna, Tabler MIT https://github.com/tabler/tabler-icons/blob/main/LICENSE
Weather-2 reuses three.quarks (Forrest Sun, MIT) and Three.js r180 (MIT), linked below.

Weather stage 5
- No new third-party assets. Existing Three.js WebGL renderer, MIT https://github.com/mrdoob/three.js/blob/r180/LICENSE

Weather stage 4
- Rain 2.mp3, Ylmir CC0 https://opengameart.org/content/rain-loopable
- sfx100v2_thunder_01.ogg, rubberduck CC0 https://opengameart.org/content/100-cc0-sfx-2
- Existing three.quarks batch and sprite, Forrest Sun MIT https://github.com/Alchemist0823/three.quarks/blob/master/LICENSE
- NASA TN D-2056, conceptual only https://ntrs.nasa.gov/citations/19640000612
- Aquaplaning, conceptual only https://en.wikipedia.org/wiki/Aquaplaning

Weather stage 3
- zookeeper ripple heights, CC0, packed at 256 px per frame https://opengameart.org/content/seamless-animated-raindrop-ripples-texture
- Asphalt 02 by Rob Tuytel, CC0, existing https://polyhaven.com/a/asphalt_02
- GloriousGlider8 V3, MIT, puddle and wind concepts https://godotshaders.com/shader/rain-puddles-v1/
- Llorenc Sole, technique only https://lowysole.github.io/post/rain-shader
- Three.js Reflector MIT, existing https://github.com/mrdoob/three.js/blob/r180/LICENSE

Weather stage 2
- Rain shaders adapted, Kingsley 2026 MIT https://github.com/CK42BB/procedural-weather-threejs
- Three.js MIT design reference only https://threejs.org/examples/#webgpu_compute_particles_rain
- Rain rendering chapter, design only https://advances.realtimerendering.com/s2006/Chapter3-Artist-Directable_Real-Time_Rain_Rendering_in_City_Environments.pdf

Weather stage 1
- kloofendal_43d_clear 1k Radiance HDR, Poly Haven CC0 https://polyhaven.com/a/kloofendal_43d_clear
- overcast_soil 1k Radiance HDR, Poly Haven CC0 https://polyhaven.com/a/overcast_soil
- quarry_cloudy 1k Radiance HDR, Poly Haven CC0 https://polyhaven.com/a/quarry_cloudy
- castel_st_angelo_roof 1k Radiance HDR, Poly Haven CC0 https://polyhaven.com/a/castel_st_angelo_roof
- Verified CC0 https://polyhaven.com/license
- Existing Three.js HDRLoader and PMREM, MIT https://github.com/mrdoob/three.js/blob/r180/LICENSE

## Earlier notes (city-buildings)
**Earlier on 2026-12-18** (full text: "Moved from AGENTS.md (v16.35)" in `CHANGELOG.md`, with checkpoints and undo steps):
- v16.34 hands take new holds on round wheels ("Hand motion", `rushHands`), the view lunges in a crash (`impact.js`, "Impact camera",
  `rushImpact`): `docs/hand-motion.md`. After any change to drivers, seats, helms or a car model run `node hands.mjs` and `node impact.mjs`.
- v16.33 drifts (`slide.js`) only while gas and brake are held together. v16.32 arms never stretch; Cockpit camera, no mirrors.

**New scenery** on all eight tracks, the garage, the cheap road reflection and the fallback: "New scenery files" in `CHANGELOG.md`.

What is in the game now (full text: "Notes moved from AGENTS.md" in `CHANGELOG.md`):
- Garage (`bay.js`) loads once and stays; only the car reloads. Loading shows as rings on what loads, no full-screen panel, no dimming (owner).
- Windows: one design system, always centred (`DESIGN.md`). Never repaint the 7 Formula cars, the Ferrari 499P and the Porsche Mission R.
- Weather (`weather.js`) is random per race. Test URL: `?cloud=1&rain=1&wind=.8&direction=1&fog=.004&lightning=1` (rain needs cloud .55+).
- Race: briefing, skippable flyover (solo), countdown. Cameras Normal, Immersive and Cockpit (V).
- Split screen: desktop with WebGL 2 only, no prize money. Without WebGL 2: painted backdrop and software renderer.

The owner is very happy with physics and assets (v16.19): keep both.

Photo Mode (v16.23), lap records, ghost car and drift score (v16.21): solo only. How they work: "Notes moved from AGENTS.md" in `CHANGELOG.md`.
Scenery the drone must not enter goes into `obstacles.js` through `userData`.

**Lights** (v16.28 to v16.31, `lamps.js`, `lighttrails.js`): "Notes moved from AGENTS.md" in `CHANGELOG.md`.

**Drivers, steering, wheels and sky** (v16.26). Details under "Release notes" in `CHANGELOG.md`.
- Change a seat in `seats.js`, a steering wheel in `helms.js`, a road wheel in `axles.js`.
- Front road wheels do not steer.

## Moved from AGENTS.md (2026-12-22, city notes v16.45 to v16.47)

**v16.46** (published on his word): the Shuto Expressway 3 over Route 246 on real supports, to look at only; the source file of every city model in `sources/city/`. Undo: `git revert`, tag `checkpoint-v16.45`.
**v16.47** (his word): Miyashita Park, railway and single decks, the street under the park, faults pass. Left: `docs/city-remaining.md`. Undo: tag `checkpoint-v16.46`.
**v16.45** (city, the owner's second order; published on his word): streets, crossings, stop lines and pavements laid out again after the map (paint faults 141 -> 4),
full map (`zone/bigmap.js`), last street furniture from Sketchfab, a door in every shop. Unchecked: a real phone. Undo: `git revert` of the
v16.45 commits; local tags `checkpoint-v16.44`, `checkpoint-v16.44-pages`. **No traffic or pedestrian code before the owner's phone Performance report** (plan: `docs/city-traffic-plan.md`).
All details: top of `docs/city-mode-handoff.md`.

## v16.50 notes moved from AGENTS.md

**v16.50 · new tokyo** (2026-12-22; Pages a8c7b7c, 748 files verified): the look of the whole open world built anew, the map unchanged. **Read `docs/city-look.md` before any work on the city** (how each part is made, rules that
are easy to break, how to bake again, checks); numbers in `docs/performance.md`. **Sky window** (button Sky, key T); trains and signals are scenery, no traffic. **No camera passes through things**, city and all tracks (`dist/solid.js`;
new scenery enters itself through `userData.solids`, `posts`, `plants` or `fillSolids`). Not checked: real phone, real controller, sound by ear. Undo: `git revert -m 1` of the merge, tag `checkpoint-v16.49`.

## v16.51 notes moved from AGENTS.md

**v16.51 · first flight**: opening flight over the crossing (`zone/flight.js`, `?noflight`), houses built beside the page in a worker (`zone/builder.js`), no branches low over the lanes. Undo: tag `checkpoint-v16.50`.
