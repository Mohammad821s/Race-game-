# Performance

How fast the game runs, how that is measured, and what may not get worse. Work of 2026-12-20 (v16.38), undo at the end.

**The measuring PC is not a phone.** It is headless Edge on an RTX 3070 Ti. Draw calls, triangles and texture memory are exact and the same on every
device. Times are only good for comparing two versions; "x4" and "x6" are the processor slowed down 4 and 6 times, the graphics card is not slowed.
No real phone, no mobile graphics chip and no hot phone was measured. That is what the report below is for.

## City look (v16.50): numbers

The rebuilt town (`docs/city-look.md`) against v16.49, same PC, same hour. Phone profile: 844x390, dpr 2.5, processor 6x slower, Performance. Times only compare; no real phone was measured.

| Performance, day | Draw calls | Triangles | Frame, median |
|---|---|---|---|
| Scramble | 194 (was 180) | 617 k (470) | 17.9 ms (13.0) |
| Meiji | 177 (161) | 541 k (420) | 17.4 ms (12.3) |
| Dogenzaka | 189 (182) | 610 k (465) | 18.1 ms (13.1) |
| Aoyama | 172 (152) | 503 k (381) | 17.5 ms (11.3) |
| Route 246 | 184 (167) | 545 k (425) | 18.0 ms (11.9) |
| Dusk Marina, the agreed ceiling | 160-180 | 540-801 k | 18.6-20.7 ms |

- Night with rain, same places: 176-198 draws, 508-622 k, 18.6-20.3 ms (Dusk Marina at night 19.5-21.4 ms). Balanced on the phone profile: 298-327 draws, 0.92-1.12 M, 15.3-19.3 ms (4x slower processor).
- High on the PC, 1600x900: 355-423 draws, 1.7-2.2 M, 5.4-6.3 ms by day, 5.8-6.6 ms in rain at night; load 6.3 s.
- Load on the phone profile: 14.8 s by day, 15.7 s in rain at night (v16.49: 12.2 s).
- **v16.51, houses built beside the page** (`zone/builder.js`): on the phone profile, worker slowed 6 times too, the drive starts at 14.6 s (was 15.4) and the whole town stands at 15.1-15.7 s (was 26.5-28.7 s: far houses came in one by one during the first dozen seconds). On the PC everything
  stands before the first picture (33 chunks were missing). A frame of the opening flight on the phone profile: 9.7 ms, 95 % under 16 ms (19.6 and 31 without the worker). The worker holds 7 MB, and up to 150 MB of scraps until it ends, 3 s after the last chunk.
- **v16.52, real models farther out**: about 41,000 triangles more near the car on High (of 1.5 million), 11,000 on the phone profile; a drive of 1,500 pictures takes the same time (High 5.7-5.8 ms, phone profile 17.6-17.8 ms, v16.51 beside it). `driveperf.mjs` reads the folder from `DIST2`, not `DIST`.
- **v16.53, mirror roads**: other numbers in the same shader, one tap more per pixel of wet pavement on Balanced; High 5.8 ms against 5.8-5.9 ms.
- **v16.54, houses in the dry mirror of Balanced by day and at sunset too**: about 40 draws and 0.2 M triangles more (slope 348 / 1.76 M), by day 18.2 ms against 17.5 ms, at sunset 18.2 against 17.8 on the phone profile (844x390 at 2.5, processor 4 times slower), the night 18.6 ms.
- Download of the town: 14 MB on Performance, 15 MB on Balanced (phone), 32 MB on High and Ultra.

### Cars and trains (v16.57)

v16.56 and v16.57 by turns at the same places (`vscost.mjs`), a picture in ms, median. A game was running on the PC, so only compare.

| Profile | Place | v16.56 | v16.57 | |
|---|---|---|---|---|
| Performance, processor 6x slower, day | (14,-62) / beside a train (46,-130) | 24.6 / 20.4 | 27.1 / 23.9 | +10 / +17 % |
| the same, night | (236,120) / (-60,14) | 22.1 / 21.5 | 27.4 / 25.3 | +24 / +18 % |
| Balanced, 4x slower, day | (14,-62) | 25.4 | 28.5 | +12 % |
| High, PC | (14,-62) / beside a train | 12.9 / 9.7 | 14.2 / 12.6 | +10 / +30 % |

- **More than the 10 % the plan allowed on Performance** (`docs/city-traffic-plan.md`, section 4). Way out for a weak phone: Settings, "City traffic", Few or Off. If the owner's phone is too slow: fewer full cars and carriages first (`MOST` in `nearcars.js` and `trains.js`), then fewer cars (`COUNT` in `fleet.js`).
- Trains alone: phone profile +9 %, Balanced +6 to 11 %, High 9.7 -> 10.9 ms beside one. A queue with two full cars on the phone profile: 24.8 -> 29.0 ms.
- Full models: a car 31,000 to 187,500 triangles (phone build 31,000 to 57,000), a carriage 107,000 to 110,000 (phone build 30,000); files of all cars and trains 69 MB, fetched one kind at a time and only near one.
- Download before the town starts: 5.6 MB more on Performance and phones (the town had 14 MB), 7.6 MB more on High and Ultra (32 MB). Later, when the first of a kind comes near: about 0.8 MB a car on phones, 1.6 MB on a PC, the train 5 or 13 MB. A second visit takes all of it from the store.
- Opening the city, phone profile, two rounds by turns while a game was running on the PC: the drive starts at 25.8 and 26.1 s (v16.56) against 27.5 and 25.8 s (v16.57); the town's own part 8.2 and 7.9 s against 9.5 and 8.7 s.

| Memory on the phone profile, garbage cleared | Page | Pictures | Shapes | Sum |
|---|---|---|---|---|
| City v16.50 | 193 MB | 94 MB | 71 MB | 358 MB |
| City v16.49 | 145 MB | 47 MB | 30 MB | 222 MB |
| Abbey GP | 188 MB | 144 MB | 84 MB | 416 MB |
| Dusk Marina | 241 MB | 159 MB | 55 MB | 455 MB |

So the city costs a phone more than before, and stays under the race tracks that phones already run. What keeps it there:

- Two ways of drawing in one set of shaders (`LEAN` in `zone/walls.js`): Performance, Balanced and phones skip the relief and the rooms, read the sky from one small flat picture (`skyPicture` in `light.js`) and look up one light less.
- Everything on the pavements is one file of points and one picture (`kit.js`): 13,906 things in 4 to 12 calls.
- The page hands the numbers of a chunk over to the graphics card and forgets them (`handOver` in `zone/tokyo.js`). After a graphics reset the chunks are built again (`renew`); checked with `losetest.mjs`.
- What phones must be able to build: every shader needs at most 110 of 224 uniform rows, 14 of 16 pictures and 7 of 15 varying rows (`uniforms.mjs`, `varyings.mjs`). Check again after any change of a material.
- Tools: `speed.mjs`, `driveperf.mjs`, `gpusplit.mjs`, `cpusplit.mjs`, `ablate.mjs`, `heap.mjs`, `memtrack.mjs` in `sources/city/tools/`.

## City mode (v16.43): budget and measurements

Budget for the Performance tier in the city: no more than the heaviest circuit (Dusk Marina) in draws, triangles, frame time,
texture memory and load. Measured in headless Edge on the PC's GPU with a phone profile (844x390, dpr 2.5, CPU 6x slower,
`D:/Projects/_tokyo/tools/perf.mjs`); no real phone has run the city yet.

| Performance tier | Tokyo, scramble | Tokyo, Dogenzaka | Dusk Marina |
|---|---|---|---|
| Draw calls | 169 | 169 | 167 |
| Triangles | 0.34 M | 0.32 M | 0.70 M |
| Frame, median / p95 | 11.3 / 17.3 ms | 13.1 / 18.6 ms | 17.2 ms |
| Geometry | 24.6 MB | | |
| Zone textures (KTX2, kept packed) | 21 MB (was 82 MB unpacked) | | 338 MB all textures |

Load breakdown of the zone on that profile: data 0.9 s, textures 0.6 s, ring and road 0.17 s, start chunks 0.29 s, about 2.4 s
in all; the other chunks follow in 4 ms slices over 2 to 3 seconds (far buildings appear during that time). High tier on the
desktop: 389 draws, 1.36 M triangles, 3.8 ms frame, zone textures 84 MB (was 327 MB), zone load 1.2 s. Downloads: zone data
2.3 MB (0.7 MB compressed), collision 0.9 MB, textures 3.2 MB on phones and 10 MB on High and Ultra.

## Weak phones (v16.42)

The first report from a weak phone (Adreno 619, Chrome 159, Performance, canvas 640x288, Red Canyon, Cockpit, two cars, light rain, sunset): 49 fps, p50 16.7 and p95 33.3 ms, processor 6.7 ms of it, so the graphics chip sets the pace;
1.02 million triangles at most, 256 MB, race load 13.9 s. The same race was rebuilt on the PC: 78 draws, 438,000 triangles, 247 MB. **Counts and memory below are exact. No phone has run v16.42 yet: whether the 49 fps became more is unknown.**

| The same race | v16.41 | v16.42 |
|---|---|---|
| triangles, average of a lap, Performance | 438,379 | 319,260 |
| most at the start, no ghost / with ghost, Performance | 535,907 / 1,180,419 | 403,594 / 582,439 |
| average of a lap, Balanced | 823,868 | 730,779 |
| most at the start, no ghost / with ghost, Balanced | 1,197,277 / 1,838,506 | 1,090,765 / 1,272,482 |
| pictures on the graphics card, plain and drawn ones | 271 MB | 141 MB |
| packed pictures / buffers of the screen / geometry | 15 / 60 / 37 MB | 15 / 45 / 37 MB |
| the same on Abbey GP: plain and drawn ones | 323 MB | 176 MB |

**Where the triangles were.** Peak: near the start line the rival's full model (up to 278,000) and, once a lap record exists, the ghost car, which was the own car drawn twice more. Typical frame: own car 157,000, boulders 170,000 (many behind the camera),
palace and kasbah 40,000, road 16,000, land 13,000. Now on the two lower tiers: whatever is wholly behind the camera is left out (`behind()` in `distances.js`; not in Photo Mode, flyover and finish film), the ghost is the light model,
in Cockpit the own car ends behind the seat (`onlyAhead()` in `scene.js`; mirrors still see all of it).

**Memory.** `lean.js`: plants and land at half width and height, made like the graphics card's own smaller copy. Rocks and grandstand only in how rough they are: their colour and grain did not pass the picture limits at half size. Barrier signs stay whole.
Why not ASTC or ETC2: half size takes as little memory, makes the files smaller instead of bigger, and leaves keep their edge. The rest: the garage's pictures leave the card during a race (about 60 MB), the painted stand-in sky (12 MB) and the moon by day are
not sent, the night city's light only exists on the marina. Quality raised in a race, or Photo Mode: the full pictures are fetched and put in. The report counts only what is on the card since v16.42; earlier reports counted everything the game held, so the two numbers do not compare one to one
(the old way of counting says 256 -> about 198 MB for the same race).

**What rain, wet road and cabin cost.** One part at a time left out of the owner's frame. Estimates: PC graphics card at 3840x1728 / software renderer at 640x288. Not a phone.

| Left out | graphics card | software |
|---|---|---|
| rain lines | .8 % | .2 % |
| spray, smoke, marks | .6 % | 0 % |
| the whole wet road | nothing to measure | 2.7 % |
| sky | 7 % | 1.4 % |
| rocks | 12 % | 24 % |
| the own car with cabin | 39 % | 47 % |
| of it glass | 6 % | 3 % |
| of it driver | 2 % | .2 % |

So cheaper rain or a cheaper wet road would win next to nothing: Performance already has the cheap kinds (960 drops, no mirror, no ripples). The cabin is the lever. Proposal, not built: one plain material without clear coat for the own car's inside on Performance. It would show, so it is the owner's decision.

**Sharpness.** 640x288 is 7 % of that screen's pixels. .80 stays: below it signs and the road ahead get hard to read. Auto may now go down to .76 and .72 on the lowest tier, when three seconds in a row stay below 47 fps, and takes a step back for good when it did not bring 2 %. At the reported 49 fps it does nothing.

**Loading.** Owner's race, line of the report (1.7 MB/s), processor slowed four times, empty store. Estimates from the PC (`v16.41` there 13.2 s, phone 13.9 s):

| Start race pressed | v16.41 | v16.42 |
|---|---|---|
| 2 s after the garage stands | 13.2 - 13.5 s | 9.9 - 11.5 s |
| after 8 s | - | 8.3 - 9.6 s |
| after 25 s | 11.7 - 12 s | 4.8 - 5.3 s |

Order in the garage: sky, scenery, drivers, the cars on either side, up to three rivals. Nothing early with data saver or on 2G and 3G. The list of each track is `dist/racefiles.js`, written by `scripts/race-files.mjs`; `npm run release` checks it.

**Pictures.** v16.41 against v16.42, eight tracks, four tiers, 608 pictures: none past the limits. High and Ultra: at most .009 of 255 on average, so the same. Worst on the lower tiers: the grandstand on Abbey GP, Balanced, .349 (limit .35). Looked at and different on purpose: the ghost car close up (simpler outline). Photo Mode, a quality change in a race, split screen with two made-up controllers and the way back to the garage were looked at too.

## What went wrong in v16.38, and the numbers since

The owner saw a Sakura Pass without trees on a phone (Adreno 830, Chrome). On the PC v16.38 itself draws every plant: 64 surveys, eight tracks, day and night, four tiers. The trees go when **one old script is
left beside the new tree files**: `flora.js` of v16.37 cannot read packed bark, and then every plant with a trunk fails to load. GitHub's network keeps a file for up to ten minutes and ignores the `?br=` in its
address (seen live at the release of v16.39: the new `sw.js` next to an old model), and the service worker kept whatever it got under the new name for good. The same happens on every track and tier, as reported:

| Balanced, night | kinds of plants | part of the picture | draws | triangles |
|---|---|---|---|---|
| Dusk Marina | 16 → 7 | 11.0 → 1.8 % | 70 → 14 | 210 → 25 k |
| Red Canyon | 13 → 4 | 2.1 → .4 % | 40 → 8 | 131 → 0 k |
| Sakura Pass | 13 → 6 | 14.1 → .4 % | 48 → 9 | 602 → 8 k |
| Azure Coast | 19 → 7 | 7.2 → .5 % | 95 → 13 | 546 → 6 k |
| Maple Run | 12 → 3 | 15.8 → .5 % | 54 → 3 | 654 → 0 k |
| Glacier Peak | 8 → 2 | 13.3 → .1 % | 40 → 2 | 657 → 0 k |
| Brianza GP | 11 → 3 | 11.6 → .1 % | 42 → 3 | 455 → 0 k |
| Abbey GP | 12 → 4 | 10.9 → .1 % | 38 → 4 | 304 → 0 k |

It was rebuilt here and matches what was reported; the owner's phone itself was not looked into. The PC numbers of v16.38 were measured with all trees: of the 1,483 draw calls saved at the start line of Dusk Marina 1,477 are
parts of cars and 6 road and sea. Plants 76 before and after, buildings 20, props 6, mountains 3. A phone without trees was faster than it should be: do not use its reports of v16.38.

Since v16.39 the files of plants, boulders, palace and grandstand are plain pictures again (40 + 5 files): 43 to 75 MB more texture memory, 18 MB less to download over the whole game, and no picture past the limits.

## The report testers send

Settings, Performance: open it once, drive some minutes, come back, Copy report. Nothing is sent by the game. How to read it:

| Line | Meaning | Look for |
|---|---|---|
| NOT A RACE REPORT | less than 60 s of racing in it | ask for a new one |
| Race, Copied in | what was driven, and where the button was pressed (garage is fine after a race) | |
| Speed | average, the slowest 1 %, frame times p50/p95/p99, longest frame, frames over 33 ms | p50 near 33 = held at 30; p95 far above p50 = stutter, not a slow phone |
| Per minute | average of each of the last ten minutes | falling from minute to minute = the phone gets hot |
| One race frame | draw calls and triangles, average and most, all passes | Balanced far above 1,000 draws: something is drawn that should not be |
| GPU | time of the graphics chip, or "not available on this phone" | above 16 = too many pixels or triangles |
| CPU ms a frame | share of each system in script time, one frame in twenty | sum above 12 = processor |
| Memory | textures (estimate) and script memory | a page that reloads by itself ran out of memory |
| Load | seconds in each stage; downloaded files, MB and seconds; files already on the phone; pictures unpacked | downloaded seconds near the total = the line, nothing else |
| Missing | plants, scenery and errors by name | must say "nothing" |

`draw` includes waiting for the graphics chip on some browsers: compare it with GPU ms before blaming draw calls. Another track, car or quality starts the count again. Code: `perf.js`, `perfpanel.js`; settings key `rushPerfOverlay`.

## The bench

```
node scripts/perf.mjs bench out.json [--dist folder] [--counts]     seven scenes, four tiers, three processor speeds
node scripts/perf.mjs shots folder [--tracks 0,1,..] [--more]       pictures of every scene, same race, same seed, same clock
node scripts/perf.mjs cars folder [--only id]                       every car: garage, close up, cabin, Cockpit, both light models
node scripts/perf.mjs diff before after                             exits with 1 when a picture is past the limits
node scripts/perf.mjs scenery folder [--software]                   plants, buildings, mountains, props on every track, against the last release
node scripts/car-weight.mjs                                         every car against its budget
node scripts/perf/start.mjs                                         every way a race can fail to start, and what the player is told
node scripts/perf/back.mjs                                          city, garage, a race, the city again: no shader without its values, nothing refused
npm run release                                                     after the commit, before the push: files, update path, start, way back, race files, scenery. Must pass
```

Needs `CAR_TOOLS` (playwright-core, sharp). Scenes: garage, start grid with six cars, open road, Cockpit, crash, drift, rain at night. Keep a copy of `dist`
from before a change and compare with `--dist`. Run nothing else on the PC while timing; run pictures of one track again before trusting a single odd one.

**Limits of the picture test:** mean difference .35 of 255, .4 % of the pixels off by more than 8, worst 16x16 patch 12.

`scenery`: eight places round every track, day and night, four tiers (3 minutes). It draws each frame again without one kind of thing and counts the pixels that change, and it counts what is planted. It fails when a kind
of plant is missing or fewer are planted, or when a track loses 3 % of its plant pixels, or one place 10 %. With an old `flora.js` it fails on every track. `--software` uses the picture formats of phones (ASTC, ETC2; 15 minutes):
the PC's own card only reads BC7, so the pictures of v16.38 never tested those. `scenery.json` is v16.37; write a new one with `--save` only after looking at the pictures.

**What no picture on this PC can show is a phone with a mixture of old and new files.** `node scripts/perf/update.mjs` plays that: a host that still hands out old files, and a phone that kept one.

## Rules from now on

- Never change a file format and the script that reads it without thinking of a phone that has only one of the two. A model that cannot be read must be named in the report (`problem()` in `perf.js`).
- A change that should not be seen passes `perf.mjs diff` on all tracks and cars. What does not pass is the owner's decision, with pictures.
- Cars keep the budget in `docs/adding-a-car.md` (`scripts/car-weight.mjs`, checked by `car-check.mjs`).
- New models: pictures through `scripts/pack-textures.mjs`, loaded with `models()` from `packed.js`. Not the W14 (licence).
- In a frame: no `new`, no closures in loops. Things with nothing to show are `visible=false`. New shaders are warmed in `prepare()` in `scene.js`.
- Never change the number of lights, shadows or a mirror while a race runs without `settled()`: every shader would be built again.
- Balanced grid: at most 900 draw calls. Balanced road: at most 500 and 370 MB of textures.

## Baseline (v16.37, before any change)

| Quality, scene | draw calls | triangles | textures MB | ms x1 p50 / p95 | ms x4 | ms x6 |
|---|---|---|---|---|---|---|
| Performance garage | 505 | 1,244,956 | 103 | 3.7 / 4.5 | 18.8 / 20.8 | 30.8 / 32.8 |
| Performance grid | 780 | 2,037,349 | 714 | 7 / 13.2 | 35.6 / 72.1 | 42.7 / 77.7 |
| Performance road | 252 | 860,351 | 719 | 3.6 / 6.9 | 17.3 / 31.2 | 31 / 56.4 |
| Performance cockpit | 179 | 681,152 | 719 | 4.3 / 8.3 | 16.2 / 27.9 | 24.3 / 42.9 |
| Performance crash | 246 | 820,399 | 719 | 3.4 / 6.1 | 19.1 / 32.6 | 40.9 / 63.2 |
| Performance drift | 233 | 641,402 | 719 | 3.5 / 6.4 | 17.3 / 30.4 | 40.1 / 63.7 |
| Performance rain night | 275 | 801,186 | 723 | 5.3 / 9.7 | 18.9 / 37 | 28.3 / 34 |
| Balanced garage | 505 | 1,244,956 | 103 | 3.7 / 4.4 | 18.6 / 20.5 | 30.8 / 32.6 |
| Balanced grid | 2,347 | 6,315,513 | 730 | 22.1 / 23.3 | 113.9 / 119.9 | 130.8 / 136.7 |
| Balanced road | 685 | 2,608,269 | 735 | 9.4 / 10.6 | 49.6 / 54.3 | 90.6 / 122.8 |
| Balanced cockpit | 445 | 1,989,790 | 735 | 11.4 / 12.7 | 39.8 / 42.4 | 65.7 / 72 |
| Balanced crash | 667 | 2,698,139 | 735 | 9.5 / 10.7 | 50.2 / 55.3 | 94.6 / 98.9 |
| Balanced drift | 631 | 1,936,768 | 735 | 9.4 / 11 | 49.2 / 53 | 93 / 98.2 |
| Balanced rain night | 544 | 1,679,539 | 723 | 8.4 / 9.9 | 41.4 / 44.2 | 36.4 / 63.5 |
| High garage | 521 | 1,244,972 | 103 | 3.8 / 4.5 | 19.5 / 21.7 | 32.2 / 34.7 |
| High grid | 2,438 | 6,577,578 | 730 | 21.6 / 24.9 | 110.6 / 117.1 | 118.7 / 124.1 |
| High road | 713 | 2,994,914 | 735 | 8.7 / 10.1 | 46.2 / 48.3 | 106.5 / 114.3 |
| High cockpit | 472 | 2,278,550 | 735 | 11.5 / 13.8 | 36.8 / 48.3 | 61.8 / 73.6 |
| High crash | 703 | 3,254,072 | 735 | 8.9 / 10 | 49 / 53.9 | 91.7 / 96.9 |
| High drift | 659 | 2,325,046 | 735 | 8.5 / 10.1 | 46.1 / 55.8 | 85 / 90.4 |
| High rain night | 560 | 1,859,800 | 723 | 8.6 / 9.8 | 41 / 44.6 | 35.6 / 64.4 |
| Ultra garage | 521 | 1,463,100 | 77 | 3.4 / 4.5 | 17.8 / 19.4 | 30.5 / 32.8 |
| Ultra grid | 2,518 | 11,578,060 | 600 | 20.8 / 22.5 | 107.4 / 126.4 | 120.4 / 138.5 |
| Ultra road | 722 | 3,942,278 | 605 | 8.3 / 9.6 | 44.4 / 46.2 | 105.8 / 110.8 |
| Ultra cockpit | 476 | 2,968,295 | 605 | 10.3 / 11.4 | 34 / 36.7 | 56.8 / 61.2 |
| Ultra crash | 708 | 3,912,982 | 605 | 8.9 / 11.1 | 47.1 / 50.5 | 90.1 / 94.4 |
| Ultra drift | 662 | 2,935,663 | 605 | 8.2 / 9.8 | 42.5 / 46.6 | 81.7 / 86.9 |
| Ultra rain night | 609 | 2,394,613 | 593 | 8.7 / 11.8 | 40.1 / 52 | 33.1 / 59.5 |

## What was done, one commit each

Balanced, phone window. Milliseconds of script per frame (p50), processor slowed four times, all measured on the same day.

| After this step | grid draws | grid triangles | road draws | textures MB, road | grid ms x4 | road ms x4 | rain night ms x4 |
|---|---|---|---|---|---|---|---|
| the original | 2,347 | 6.32 M | 685 | 735 | 109.3 | 47.2 | 39.7 |
| three.js remembers shaders per buffer, places the scene once | 2,329 | 6.28 M | 685 | 735 | 68.8 | 29 | 26.6 |
| packed pictures | 2,329 | 6.28 M | 685 | 322 | 66.3 | 28.2 | 27 |
| car parts merged | 1,319 | 6.11 M | 616 | 322 | 49.7 | 27 | 26.2 |
| plain shadow shapes | 1,143 | 6.13 M | 554 | 322 | 46.5 | 25.8 | 25.3 |
| ghost, smoke, marks only when there | 1,137 | 6.10 M | 548 | 321 | 46.2 | 25.3 | 25.2 |
| hidden things not placed | 1,137 | 6.10 M | 548 | 321 | 46.6 | 24.2 | 23.6 |
| sea mirror cropped or skipped | 1,010 | 5.72 M | 363 | 321 | 42.1 | 19.1 | 15.9 |
| light cars in mirrors | 846 | 4.58 M | 363 | 321 | 35.8 | 19.2 | 16 |
| far buildings | 846 | 4.55 M | 363 | 321 | 36.3 | 19.2 | 16.2 |
| Auto steps, Steady 30, cars ahead | 846 | 4.55 M | 363 | 321 | 36.1 | 19.3 | 15.9 |
| less garbage | 846 | 4.55 M | 363 | 321 | 36.8 | 18.9 | 15.7 |
| right shaders at load | 846 | 4.55 M | 363 | 321 | 36.8 | 18.4 | 15.8 |

1. **three.js** (`scripts/three-patch.mjs` makes `three.module.min.js` from the untouched 0.180.0): it worked out all shader parameters of every material again
   whenever a mirror and the screen took turns. The answers are kept now. Pictures are identical.
2. **Packed pictures** (`scripts/pack-textures.mjs`, `packed.js`; cars, drivers, boats, temples; not plants, boulders, palace, grandstand since v16.39): KTX2 with mipmaps at the same size, ASTC/ETC2 on phones, BC7 on PCs. In v16.38 553 pictures, 1371 → 297 MB. Each picture
   takes the small kind (ETC1S) only when it is close enough to the original, else the fine kind (UASTC). Files grow from 60 to 96 MB over the whole game.
3. **Car parts merged** (`batchCar` in `vehicles.js`): at the start of a race, after `axles.js`, `helms.js`, seats and lamps found their parts by fingerprint. One mesh per material for the body,
   each wheel and the steering wheel; up to 64 plain materials in one. Glass keeps its drawing order. The garage gets every part back.
4. **Shadows** use one plain shape per car and wheel. 5. **Ghost, smoke, marks, glass splinters** are hidden while empty. 6. **Hidden branches** are not placed.
7. **Sea mirror**: only the strip that water shows, nothing without water in view. 8. **Cars in mirrors** use the light models when small there.
9. **Far buildings** (`city/far.bin`, `scripts/buildings/far.mjs`): shorter triangle lists where nothing moves by half a pixel on this screen.
10. **Auto**: up to three steps of 5 % sharpness before a lower tier. **Steady 30 FPS** (new, off): for hot phones. The next and previous garage car are fetched ahead.
11. **Garbage** per frame on the road: Performance 1,179 → 385 KB, Balanced 3,100 → 583 KB; most of the rest is three.js itself.
12. **Shaders.** How many lights shine, whether the sun casts shadows, and what is drawn into (screen, mirror, bloom) are part of every shader. The game built the
   wrong ones behind the loading ring and the right ones while driving. Now nothing is built in the race test on any tier:

| PC, processor at full speed | before | after |
|---|---|---|
| longest frame at the start, Performance | 5,612 ms | 130 ms |
| shaders built at the start of a race by day, Balanced / High | 448 / 241 | 272 / 154 |
| shaders built while driving (300 frames), Performance | 78 | 0 |
| Auto or the player goes from Balanced to Performance in a race: longest frame | 11,480 ms | 180 ms |

   The last line is the freeze weak phones met most: the race now goes on in the old tier while the new shaders are built, a few each frame (`settled()` in
   `scene.js`), and the tier changes when they are ready. Both columns are a first visit: later the browser's own shader cache can shorten the old numbers too. Check with `node scripts/perf/drop.mjs <dist> Balanced Performance` and `node scripts/perf/hitch.mjs <dist> Performance`.

Memory of the browser in a Performance race (garbage collected, Windows private bytes): page 860 → 710 MB, graphics process 1536 → 1115 MB.
Twenty cars forward and back in the garage: geometries, textures and buffers return to exactly the number from the start.
Start of a race, processor x4, files already there: Balanced 15.6 → 11.0 s, Performance 15.4 → 10.2 s. First visit over 20 Mbit: garage 12.6 → 14.3 s, race
between no change and 1.8 s longer (bigger files, fewer shaders).

## After (v16.41, trees drawn, both versions measured again one after the other)

v16.37 left of the arrow. Script time with the processor slowed four times is 38-50 % of the old on Balanced and 60-69 % on Performance, texture memory about half. (v16.38 said 34-55 %, 53-64 % and 60 % less memory.)

| Quality, scene | draw calls | triangles | textures MB | ms x1, p50 | ms x4, p50 | ms x4, p95 |
|---|---|---|---|---|---|---|
| Performance garage | 505 → 505 | 1.24 → 1.24 M | 103 → 77 | 3.7 → 2 | 17.6 → 10.4 | 19.1 → 11.6 |
| Performance grid | 808 → 425 | 2.05 → 1.71 M | 714 → 343 | 7.5 → 3.7 | 34.7 → 20.7 | 69 → 28.4 |
| Performance road | 243 → 193 | 1.24 → 1.08 M | 719 → 348 | 3.5 → 2.4 | 17.1 → 11.5 | 30.8 → 16.1 |
| Performance cockpit | 181 → 141 | 0.59 → 0.46 M | 719 → 348 | 3.1 → 2.2 | 20.3 → 13.1 | 36.6 → 18.9 |
| Performance crash | 245 → 197 | 0.89 → 0.80 M | 719 → 348 | 3.6 → 2.4 | 16.7 → 10.5 | 30.1 → 14.2 |
| Performance drift | 250 → 203 | 0.90 → 0.84 M | 719 → 349 | 3.6 → 2.1 | 16.6 → 11.4 | 29.1 → 16.1 |
| Performance rain night | 275 → 203 | 0.80 → 0.62 M | 724 → 353 | 4.2 → 2.9 | 18.9 → 12.6 | 34.6 → 15.2 |
| Balanced garage | 505 → 505 | 1.24 → 1.24 M | 103 → 77 | 3.6 → 2.1 | 17.8 → 10.5 | 18.9 → 12 |
| Balanced grid | 2,329 → 846 | 6.28 → 4.55 M | 730 → 359 | 21 → 7.5 | 106.7 → 40.6 | 111 → 44 |
| Balanced road | 690 → 457 | 3.49 → 2.86 M | 735 → 364 | 9.3 → 4.6 | 45.2 → 22.6 | 48.1 → 25.6 |
| Balanced cockpit | 452 → 257 | 1.82 → 1.27 M | 735 → 364 | 7.1 → 3.6 | 54.9 → 25.8 | 58.2 → 29.6 |
| Balanced crash | 793 → 460 | 3.26 → 2.79 M | 735 → 364 | 9 → 4.6 | 44.3 → 22 | 47.8 → 25.4 |
| Balanced drift | 681 → 454 | 2.68 → 2.43 M | 735 → 365 | 8.7 → 4 | 44.5 → 22.4 | 47.1 → 24.7 |
| Balanced rain night | 544 → 244 | 1.68 → 0.93 M | 724 → 353 | 7.9 → 3.3 | 37.6 → 14.6 | 40.3 → 16.7 |
| High garage | 521 → 521 | 1.24 → 1.24 M | 103 → 77 | 3.6 → 2.1 | 18 → 10.8 | 19.7 → 12.3 |
| High grid | 2,357 → 962 | 6.52 → 5.20 M | 730 → 359 | 20.1 → 7.7 | 103.2 → 39.5 | 120.1 → 43.4 |
| High road | 708 → 475 | 3.76 → 3.14 M | 735 → 364 | 9 → 4.6 | 43.2 → 21.2 | 47.4 → 23.8 |
| High cockpit | 504 → 296 | 2.23 → 1.58 M | 735 → 364 | 6.7 → 3.4 | 53 → 25 | 56 → 27.8 |
| High crash | 856 → 489 | 3.71 → 3.26 M | 735 → 364 | 8.6 → 4.2 | 42 → 19.9 | 45.9 → 23.9 |
| High drift | 704 → 477 | 3.06 → 2.82 M | 735 → 365 | 8.2 → 3.7 | 42 → 20.6 | 44.8 → 23.4 |
| High rain night | 606 → 278 | 1.89 → 1.05 M | 724 → 353 | 8.3 → 3.3 | 39.4 → 14.7 | 42.8 → 17.1 |
| Ultra garage | 521 → 521 | 1.46 → 1.46 M | 77 → 77 | 3.4 → 2.1 | 17.3 → 10.2 | 18.6 → 11.6 |
| Ultra grid | 2,380 → 994 | 11.50 → 9.45 M | 600 → 360 | 20.1 → 7.5 | 104.8 → 40.2 | 109.7 → 44.7 |
| Ultra road | 734 → 499 | 4.65 → 3.90 M | 605 → 366 | 8.9 → 4.4 | 42.8 → 22.9 | 45.6 → 32.7 |
| Ultra cockpit | 506 → 298 | 2.82 → 2.03 M | 605 → 366 | 6.4 → 3.4 | 52.4 → 24.9 | 56.3 → 28.8 |
| Ultra crash | 874 → 509 | 5.02 → 4.34 M | 605 → 366 | 8.5 → 4.3 | 41.4 → 20.3 | 45 → 24.2 |
| Ultra drift | 714 → 489 | 3.85 → 3.50 M | 605 → 366 | 8 → 3.6 | 40.4 → 20 | 43.4 → 23.5 |
| Ultra rain night | 567 → 260 | 2.35 → 1.37 M | 594 → 354 | 8.2 → 3.7 | 39.5 → 15.8 | 41.7 → 18.7 |

Balanced, start line with six cars, every track: cars 2,095 → 618 draws on tracks 0 and 3, 1,544 → 553 on 1, 2, 4 and 5, 187 → 155 on 6 and 7 (Formula cars have few parts). Plants, mountains and props the same number everywhere.

**Loading** (Sakura Pass, six cars, Balanced). First visit at 20 Mbit: garage 13.7 → 13.8 s, race 19.5 → 21.3 s (v16.38: 15.6 and 21.7). Of the 20.7 s of the race 19.8 are download, 45 MB: rivals 8.4, sky 3.1, scenery 7.8, shaders .4.
Files from this PC and the processor slowed four times: garage 6.4 s, race 8.7 s (v16.37 6.5 and 8.3): rivals 2, sky .8, putting the cars on the grid 1.2, scenery 2.6, shaders .5. So on a fast phone the time is the line. Waste that is gone
since v16.41: the app fetched 12 MB of its own files a second time while the garage was loading, and everything from the first visit again on the second one. Now the second visit downloads nothing it had (measured: 0 files for the garage).
A race also waits for its plants now. Before, also in v16.37, it only waited for what was asked for first, and the trees of seven tracks could appear late on a slow line.

## What the pictures showed

v16.41 against v16.37: 512 pictures of the survey (eight tracks, eight places, day and night, four tiers), none past the limits. The old check of v16.38, before the files above went back: 817 pictures of the original against the finished version: all 112 of Dusk Marina in four tiers inside the limits. Of 306 car pictures 15 are past, of 399 on the other
tracks 75. All of these were traced to two causes, and the worst were looked at side by side:

- (Tracks 1, 5, 6 and 7: gone since v16.39. The cars are unchanged, so this still holds.) Grain of packed textures, at most .74 of 255 on average, worst patch 10.8: Cockpit of One Pro, AT04, MCL60, AMR23, Utopia, GT3 RS, Jesko, and the cabin or wheel of RB19 and 499P; rocks and walls on tracks 1 and 5; the Formula
  car on 6 and 7. The packing there is the finest there is. Not visible side by side, but it is past the number, so it is written here.
- The far models of four cars (Corvette C8, Vantage, Mustang, V12 Vision) through a long lens: two surfaces in one place flickered in the original; they are drawn in one order now.

Also looked at: Photo Mode, split screen with two made-up controllers, the fallback without WebGL 2.

## Not done, and why

Nothing in this list is in the game. "Lit windows jump" and "side-window tint changed" in the notes of v16.38 are results of trials that were thrown away.

- **Plants packed** (bark was in v16.38, out since v16.39; leaves never were in a release): 42 MB less on Dusk Marina, files 15 MB more. Edges of leaves move by a pixel: 1 % of the pixels change. Owner's decision.
- **Towers simpler from 1.5 pixels**: 22,000 triangles (3 %) less on the road. Lit windows jump. Owner's decision, not worth it.
- **Less sharpness on Performance** (.80 → .62): 40 % fewer pixels, visibly softer. The strongest lever left for a weak graphics chip. Owner's decision.
- **Mercedes W14**: 873,600 triangles, 341 MB of pictures, 63 MB file. Its licence (CC BY-NC-ND) forbids every change. Owner's decision: keep, hide on phones, or replace.
- **The other 15 cars over budget**: lighter bodies would show. One by one, with pictures.
- **Sounds**: one car's loops are a few hundred KB, and in memory every format is the same size. Smaller files risk a gap in the loop.
- **Antialiasing twice** on High and Ultra (canvas and bloom buffer): the canvas choice is made once, when the page opens. A tier change would need a new page.
- **Frozen track shadows, slower ocean**: shadows move with the car, the ocean costs .3 ms. Nothing to win.
- **Materials shared between cars**: they differ in paint, lamps and wetness per car. Merging inside each car gives the draw calls back without that.
- **Dropping unpacked pictures from script memory** (about 200 MB): a phone that loses its graphics context in the background could not show them again.

## What is still heavy

- Six full cars at the start line: 4.6 million triangles on Balanced, half of them in mirror and shadow. The light models start further away.
- The road mirror draws the scene a second time: about a third of Balanced. Performance does without.
- High and Ultra: plants, land and boulders are about 170 MB of plain pictures, the largest block of texture memory left.
- Long frames on the PC in the old and the new version: the first race frame (130 ms) and a drift grade landing (about 120 ms).

## Undo

One step: `git revert <its commit>`. Everything: `git revert --no-edit f877eb1..<the v16.38 commit>`, or tag `checkpoint-before-perf` (main), `checkpoint-before-perf-pages` (gh-pages), branch
`backup/before-perf`. Then build and publish as always.
