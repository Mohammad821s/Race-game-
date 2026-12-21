# Shibuya building survey

## Scramble pilot, 22 December 2026

Local evidence in D:/Projects/_tokyo/report/before-{day,night}/. Photo Mode north and west at 2 m, sky at 62 m. Compared with Syced's empty crossing (r02) and Asanagi's crossing (r06) in _refs/tokyo. Both show pools of street light, readable signals, dark glass between bright signs and visible ground floors. Reference only. IDs below are zone building IDs. Priorities refer to this crossing.

| Segment or building | Baseline observation | Priority |
|---|---|---|
| North, 136691386 | Static pale wrap, repetitive checkerboard glass, entrance blends into glazing | P1 |
| Northwest, 136690966 | Blank pale flank, tiny tenant strips, dark base below billboard | P1 |
| Southwest, 60739635 | Side-by-side text ads, recessed-looking black storefronts without a clear entry | P1 |
| Northeast, 116806281 | Window and tenant grid repeats, weak corner identity | P1 |
| North low 155807211 | Narrow bay under tower, door hard to distinguish | P1 |
| East low 142438894 | Short end faces, little room for a canopy | P2 |
| West low 155807209 | Competes with nearby shelter, check approach clearance | P2 |
| Five zebras and stops | Dark central asphalt, white glare under screen, hard to find signal heads | P1 |

No confirmed detached parts in these wide views. Close inspection of thresholds, reverse views and stretch checks still due. Two kiosk records suppressed by the existing builder are not visible buildings. Outside this pilot, all 96 survey tiles await approval. Resume with street and aerial pairs in both looks per tile, recording frontage IDs, occlusions and follow-up views.

## Local review checkpoint

[Open the six pairs plus two threshold details and map](city-scramble/index.html). Camera eye to target in metres above local ground, x/y/z, vertical FOV in degrees. North 10/2/11 to -23/13/-25 at 66, west 7/2/-7 to -37/10/9 at 64, sky 27/62/28 to -8/0/-6 at 70. Capture script D:/Projects/_tokyo/tools/thresholds.mjs, DIST set to this checkout's dist/ with trailing slash. Before is e85ad9b. Day and night use the existing marinaLight setting.

Seven portal assemblies share the existing facade layers and tenant boards. The IDs, facing and approach coordinates are in zone/entrances.js. Open ?entrances and press M to see them. All seven checked by the city test against kerbs, nearby prop centres and the solid-distance raster. Two of seven seen close up. No ground data edits. The tower had inward-facing panels on the first pass, now corrected. A dedicated station fascia, cleaner transitions to existing texture doors and checking five more thresholds are open. The labels are gameplay categories, not verified tenant locations.

Compared to r02 and r06 the pilot now has more colour across the crossings, differentiated corner displays and fewer bright windows. The signal heads are still hard to read in the wide view. The south plaza, blank flanks and repetitive glass need work. No new lamp or signal geometry. Wet mirror retained, rain not separately checked. The text loop is temporary pending original character artwork. No third-party additions. Existing shared KTX2 kit, real street models and attribution remain in use.

Test evidence outside repo in D:/Projects/_tokyo/report. building-test.log passed via npm.cmd test (PowerShell blocked npm.ps1). Final city-check rerun passed. fix/bot_buildings22.json covered 452 roads, 904 runs, 50.22 km, zero stuck or collisions, 3 off-asphalt spots totalling 2 m. Bot and full suite preceded final visual adjustments. doormap.mjs pc passed. No real phone measurements.

Performance at Scramble only, buildperf.json, one 90-frame moving sample per look, Edge 844 x 390 DPR 2.5 CPU 6x slowdown. Timing differences include run noise.

| Look | Draw calls | Median ms | P95 ms | Known textures MiB |
|---|---|---|---|---|
| Day | 180 to 180 | 15.6 to 15.1 | 19.1 to 18.5 | 80 to 80 |
| Night | 181 to 181 | 17.8 to 15.8 | 20.3 to 20.4 | 82.6 to 83.3 |

Zone texture counter unchanged at 23,768,144 bytes. Whole-scene known texture size is an estimate. No release build, push or deploy. Wait for Mohammad before expanding.
