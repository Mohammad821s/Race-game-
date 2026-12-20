# City mode handoff: "Tokyo (beta)", phase 1

Status: **Step 0 finished, WAITING for the owner's "continue". Build nothing before it.**
Last update: 2026-12-20, Fable 5.2.

## Goal
A separate "Tokyo (beta)" entry in the track menu: free driving in the Shibuya Crossing area
(south 35.6561, west 139.6939, north 35.6629, east 139.7072) with the chosen car, existing weather,
time of day and cameras. No missions, traffic, pedestrians or walking (phase 2; keep data ready for
left-hand traffic). Do not start phase 2.

## Rules that stay in force (owner's main prompt)
- Stop points: after Step 0 (now), and at the end of phase 1.
- Astra 6.3 (Orca agent `codex`, model `gpt-6.3-astra`) is the only judge of the look, after every
  stage. At most 8 shots per round (about 1280 px, one contact sheet), at most 3 rounds per stage,
  until 8+ or the rounds are used; then write what is still different and move on. Every stage
  report states rounds, images and time.
- Licences: OSM under ODbL, credit "© OpenStreetMap contributors" in `dist/credits.html`. Only CC0 or
  properly licensed human-made assets, each credited. No AI assets, except 2D signage as a last
  resort (credited as AI-generated with the tool name). Invented brands only, real Japanese text.
  Unclear licence = do not ship. Landmarks built in-house. Do not run toktx without the owner's yes.
  `SKETCHFAB_TOKEN` only as the repo secret.
- Reference photos: look-only, outside the repo, never committed or shipped, none of a person.
  Never fetch photos from the terminal; use search and web tools. Every command at most 120 s;
  report a failure at once.
- Nothing existing may change (picture-diff, tree check in `scripts/perf.mjs`, before/after perf).
- Weak phone: Performance tier keeps the fps class of existing tracks (Adreno 619: 49 fps on Red
  Canyon). Cut zone detail, never fps. City speed cap 250 km/h.
- Usage limit: park safely, update this file, hand to Opus 5.5 under the same rules.

## Done
- Tags `checkpoint-before-city` (main, v16.42, 6fbac31) and `checkpoint-before-city-pages`.
- Step 0 in the scratch clone `D:/Projects/_tokyo` (never pushed): Shibuya from OSM (1,936
  buildings), real terrain, viaducts with piers, scramble crossing, code-drawn sign atlas (Noto Sans
  JP, OFL), 19-layer facade kit drawn by our code, lamps, signals, poles, wires, vending machines,
  night windows, wet reflections.
- Nothing published. The real repo holds only the tags and this file (branch `city-mode`).

## Measurements (Step 0, headless Edge, RTX 3070 Ti)
| Performance tier | Tokyo zone | Dusk Marina (heaviest) |
|---|---|---|
| Phone profile (844x390, dpr 2.5, CPU 6x slower): frame | 10.8-12.0 ms | 17.2 ms |
| same: script time | 8.2-9.2 ms | 12.5 ms |
| draw calls / triangles | 165 / 0.3 M | 167 / 0.7 M |
| textures / geometry | 67 MB / 23 MB | 338 MB / 55 MB |
| load on the phone profile | 6.3 s | 9.9 s |
The GPU in this test is still the desktop one: only the CPU is slowed. No real phone yet.
High tier zone textures are 327 MB uncompressed: packed textures are required for production.
Data: zone.json 2.3 MB (746 KB gzip), collision map 950 KB.

## Astra, Step 0 (3 rounds, 24 game shots in 3 sheets, 4 reference sheets)
Scores 4, 5, 6 of 10. Still different, in Astra's order:
1. Glass corner: sharp wedge, the image repeats on both faces; wants one image across the join,
   rounded reflection, silver ribs; remove the kiosk box at its entrance.
2. Lanes too wide for the car, no stop bars, arrows or column islands.
3. Shopfronts look closed: pale shutters, opaque glass, same shelves; a wall cuts a sign.
4. Tenant strips too small; some roof boards repeat.
5. Pale masts, continuous rails, bare pavements.
6. Wet road does not reflect the screens; isolated coloured pools.
7. The zone ends in bare ground; far towers look suspended.
8. The slope reads only past the first junction.
Japanese text: no errors found. Weak-phone priorities per Astra: corner texture, road paint,
shopfront atlas.

## Open decisions for the owner
- Elevation: GSI 5 m data was used in scratch only. Its terms for shipping inside a game are not
  clear (source credit, and possibly an approval under the Survey Act). Ask GSI, or ship a 30 m
  global model. Not shipped until settled.
- Packed textures need toktx (his approval) or another encoder.
- 6 of the 26 reference photos are CC BY-SA, not CC0 or CC-BY. Look-only.

## Not built yet
Terrain in physics (now only car height, pitch, roll), driving on viaducts, kerb and prop
collision check, speed cap, tyre marks and smoke on slopes, chunk streaming, menu entry, city
budget in the Performance report, split screen, real phone test, proofs that nothing changed.

## Next stage (only after "continue")
1. Bake pipeline and zone module into the real repo on `city-mode`, menu entry, streaming chunks.
2. Physics on terrain and viaducts, collision, speed cap.
3. Tiers and packed textures, city budget in the report.
4. Astra's list above. 5. Proofs, publish hidden, live upgrade test.
Astra loop after each.

## Where things are
- Scratch: `D:/Projects/_tokyo` (`game/dist/zone/tokyo.js`, `tokyo-build.js`, `tools/zone.py`,
  `tools/tk.mjs` shot tool, `kit/` facade bake, `draft/` sign atlas, `data/` OSM and DEM).
- Method reference: `D:/Projects/_osmstudy` (Paris study).
- Review log, Astra reports, sheets, references with source URLs: `D:/Projects/_refs/tokyo`
  (`review/log.md`, `sources.md`).
- Revert: nothing to revert yet. Later: tags `checkpoint-before-city`, `checkpoint-before-city-pages`.

## Must not be done
Push the scratch clone; ship GSI data or reference photos; real brands; touch race speeds or the
Trackday V10 600/714; copy code from Project Endurance or the GPL faraz demo; change the W14.
