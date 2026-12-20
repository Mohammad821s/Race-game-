# Performance

How fast the game runs, how that is measured, and what may not get worse. Work of 2026-12-20 (v16.38), undo at the end.

**The measuring PC is not a phone.** It is headless Edge on an RTX 3070 Ti. Draw calls, triangles and texture memory are exact and the same on every
device. Times are only good for comparing two versions; "x4" and "x6" are the processor slowed down 4 and 6 times, the graphics card is not slowed.
No real phone, no mobile graphics chip and no hot phone was measured. That is what the report below is for.

## The report testers send

Settings, Performance: open it once, drive some minutes, come back, Copy report. Nothing is sent by the game. How to read it:

| Line | Meaning | Look for |
|---|---|---|
| Speed | average, the slowest 1 %, frame times p50/p95/p99, longest frame, frames over 33 ms | p50 near 33 = held at 30; p95 far above p50 = stutter, not a slow phone |
| Per minute | average of each of the last ten minutes | falling from minute to minute = the phone gets hot |
| Game | tier, how often Auto changed it, scale, car, track, weather | already on Performance and still slow = the tier cannot help any more |
| Cost: GPU ms | time of the graphics chip (missing on many phones) | above 16 = too many pixels or triangles: scale, mirror, shadows |
| CPU ms a frame | share of each system in script time | sum above 12 = processor: draw calls, physics, drivers |
| Cost: MB, heap | textures (estimate) and script memory | a page that reloads by itself ran out of memory |
| Load | first picture, car, race in ms | `race` over 20,000 = shader building or the line |

`draw` includes waiting for the graphics chip on some browsers: compare it with GPU ms before blaming draw calls. The numbers per system are only
collected while the report, its overlay or a measurement is on. Code: `perf.js`, `perfpanel.js`; settings key `rushPerfOverlay`.

## The bench

```
node scripts/perf.mjs bench out.json [--dist folder] [--counts]     seven scenes, four tiers, three processor speeds
node scripts/perf.mjs shots folder [--tracks 0,1,..] [--more]       pictures of every scene, same race, same seed, same clock
node scripts/perf.mjs cars folder [--only id]                       every car: garage, close up, cabin, Cockpit, both light models
node scripts/perf.mjs diff before after                             exits with 1 when a picture is past the limits
node scripts/car-weight.mjs                                         every car against its budget
```

Needs `CAR_TOOLS` (playwright-core, sharp). Scenes: garage, start grid with six cars, open road, Cockpit, crash, drift, rain at night. Keep a copy of `dist`
from before a change and compare with `--dist`. Run nothing else on the PC while timing; run pictures of one track again before trusting a single odd one.

**Limits of the picture test:** mean difference .35 of 255, .4 % of the pixels off by more than 8, worst 16x16 patch 12.

## Rules from now on

- A change that should not be seen passes `perf.mjs diff` on all tracks and cars. What does not pass is the owner's decision, with pictures.
- Cars keep the budget in `docs/adding-a-car.md` (`scripts/car-weight.mjs`, checked by `car-check.mjs`).
- New models: pictures through `scripts/pack-textures.mjs`, loaded with `models()` from `packed.js`. Not the W14 (licence).
- In a frame: no `new`, no closures in loops. Things with nothing to show are `visible=false`. New shaders are warmed in `prepare()` in `scene.js`.
- Never change the number of lights, shadows or a mirror while a race runs without `settled()`: every shader would be built again.
- Balanced grid: at most 900 draw calls. Balanced road: at most 400 and 320 MB of textures.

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
2. **Packed pictures** (`scripts/pack-textures.mjs`, `packed.js`): KTX2 with mipmaps at the same size, ASTC/ETC2 on phones, BC7 on PCs. 553 pictures, 1371 → 297 MB. Each picture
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

## After

Left of the arrow the baseline, times are after.

| Quality, scene | draw calls | triangles | textures MB | ms x1 p50 / p95 | ms x4 | ms x6 |
|---|---|---|---|---|---|---|
| Performance garage | 505 → 505 | 1.24 → 1.24 M | 103 → 52 | 2.1 / 3.6 | 10 / 11.4 | 16.7 / 18.8 |
| Performance grid | 780 → 425 | 2.04 → 1.71 M | 714 → 300 | 3.6 / 5 | 20.4 / 27.5 | 26.9 / 40.1 |
| Performance road | 252 → 177 | 0.86 → 0.67 M | 719 → 305 | 2.2 / 3.3 | 10.2 / 12 | 18.6 / 23.2 |
| Performance cockpit | 179 → 138 | 0.68 → 0.53 M | 719 → 305 | 2.5 / 4.5 | 10.4 / 15.5 | 16.2 / 24.1 |
| Performance crash | 246 → 181 | 0.82 → 0.62 M | 719 → 305 | 2.4 / 3.8 | 10.8 / 15 | 18.9 / 25.6 |
| Performance drift | 233 → 187 | 0.64 → 0.56 M | 719 → 306 | 2.3 / 3.6 | 10.5 / 16 | 17.3 / 27.9 |
| Performance rain night | 275 → 203 | 0.80 → 0.62 M | 723 → 310 | 2.8 / 3.7 | 12 / 15.2 | 19.1 / 22.2 |
| Balanced garage | 505 → 505 | 1.24 → 1.24 M | 103 → 52 | 2 / 2.7 | 10.2 / 11.3 | 16.9 / 18.9 |
| Balanced grid | 2,347 → 846 | 6.32 → 4.55 M | 730 → 316 | 7 / 8.2 | 38.2 / 42.6 | 59.6 / 68.2 |
| Balanced road | 685 → 363 | 2.61 → 1.77 M | 735 → 321 | 4.3 / 5.3 | 18.6 / 20.9 | 34.5 / 41.8 |
| Balanced cockpit | 445 → 249 | 1.99 → 1.36 M | 735 → 321 | 4.7 / 5.7 | 21.2 / 24.8 | 32.3 / 37.3 |
| Balanced crash | 667 → 371 | 2.70 → 1.83 M | 735 → 321 | 4.4 / 6.2 | 21.6 / 24.4 | 36.7 / 40.2 |
| Balanced drift | 631 → 409 | 1.94 → 1.63 M | 735 → 322 | 4.9 / 6.1 | 24.8 / 29.4 | 35.8 / 44.2 |
| Balanced rain night | 544 → 244 | 1.68 → 0.93 M | 723 → 310 | 3.1 / 4.2 | 14 / 16.3 | 22 / 25.8 |
| High garage | 521 → 521 | 1.24 → 1.24 M | 103 → 52 | 2.1 / 2.8 | 10.4 / 12 | 17.6 / 20.4 |
| High grid | 2,438 → 962 | 6.58 → 5.20 M | 730 → 316 | 7.6 / 8.8 | 39.1 / 43.9 | 61 / 67.8 |
| High road | 713 → 387 | 2.99 → 2.05 M | 735 → 321 | 4.2 / 5.3 | 18.7 / 20.6 | 34.9 / 42.5 |
| High cockpit | 472 → 272 | 2.28 → 1.58 M | 735 → 321 | 4.8 / 6.1 | 20.6 / 23.5 | 32.6 / 36.1 |
| High crash | 703 → 401 | 3.25 → 2.22 M | 735 → 321 | 4.5 / 5.4 | 22 / 26.7 | 37.2 / 40.8 |
| High drift | 659 → 437 | 2.33 → 2.02 M | 735 → 322 | 4.4 / 5.9 | 23.7 / 27.4 | 31.6 / 43.4 |
| High rain night | 560 → 278 | 1.86 → 1.05 M | 723 → 310 | 3.6 / 4.7 | 16 / 18.8 | 24.8 / 27.7 |
| Ultra garage | 521 → 521 | 1.46 → 1.46 M | 77 → 52 | 2 / 3.1 | 10.2 / 11.9 | 17.2 / 19.7 |
| Ultra grid | 2,518 → 994 | 11.58 → 9.45 M | 600 → 318 | 7.3 / 8.5 | 39.1 / 44.2 | 59.8 / 66.1 |
| Ultra road | 722 → 395 | 3.94 → 2.74 M | 605 → 322 | 4.2 / 5.3 | 19.1 / 21.7 | 36.6 / 43.7 |
| Ultra cockpit | 476 → 276 | 2.97 → 2.11 M | 605 → 322 | 4.9 / 6.8 | 20.5 / 23.8 | 37.7 / 41.4 |
| Ultra crash | 708 → 407 | 3.91 → 2.72 M | 605 → 322 | 4 / 5.2 | 20.3 / 23.5 | 35.6 / 39.7 |
| Ultra drift | 662 → 442 | 2.94 → 2.52 M | 605 → 323 | 4.4 / 5.3 | 22.8 / 27.2 | 31.2 / 42.9 |
| Ultra rain night | 609 → 260 | 2.39 → 1.37 M | 593 → 311 | 3.4 / 4.5 | 15.5 / 18.5 | 22.6 / 26.3 |

## What the pictures showed

817 pictures of the original against the finished version: all 112 of Dusk Marina in four tiers inside the limits. Of 306 car pictures 15 are past, of 399 on the other
tracks 75. All of these were traced to two causes, and the worst were looked at side by side:

- Grain of packed textures, at most .74 of 255 on average, worst patch 10.8: Cockpit of One Pro, AT04, MCL60, AMR23, Utopia, GT3 RS, RB19; rocks and walls on tracks 1 and 5; the Formula
  car on 6 and 7. The packing there is the finest there is. Not visible side by side, but it is past the number, so it is written here.
- The far models of four cars (Corvette C8, Vantage, Mustang, V12 Vision) through a long lens: two surfaces in one place flickered in the original; they are drawn in one order now.

Also looked at: Photo Mode, split screen with two made-up controllers, the fallback without WebGL 2.

## Not done, and why

- **Leaves packed**: 42 MB less on Dusk Marina, files 15 MB more. Edges of leaves move by a pixel: 1 % of the pixels change. Owner's decision.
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
- Plants: 126 MB of plain leaf and land pictures, the largest block of texture memory left.
- Long frames on the PC in the old and the new version: the first race frame (130 ms) and a drift grade landing (about 120 ms).

## Undo

One step: `git revert <its commit>`. Everything: `git revert --no-edit f877eb1..<the v16.38 commit>`, or tag `checkpoint-before-perf` (main), `checkpoint-before-perf-pages` (gh-pages), branch
`backup/before-perf`. Then build and publish as always.
