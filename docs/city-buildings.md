# Shibuya building survey

**Since v16.50 the houses are drawn anew (`docs/city-look.md`) and 1,905 doors are placed by the same `scripts/city-doors.py`: it keeps every door that still stands free, places the new and the blocked ones, minds the things on the pavement and skips houses marked `gone`. The text below describes v16.48.**

## Tokyo expansion, 22 December 2026

[Day and night gallery](city-tour/index.html) | [Building register](city-fronts.md) | [Exposure and review flags by street and entrance](city-survey.md)

Pilot approved, including original generated anime art. No publication approval. This section supersedes the pilot limits below. Work on city-buildings from checkpoint-before-city-buildings (e85ad9b). No traffic, pedestrians, missions or Part B.

### Scope and evidence

The 12 by 8 grid covers 100 m cells from A01 northwest to H12 southeast. An overhead view and four street views per cell in both looks were captured for v16.47 and for this branch. Reviewed the baseline contact sheets and selected full-size frames. Every door and both directions of 639 road graph edges with a sample in the zone were also captured in both looks on this branch. The 21 other graph edges have no vertex inside the sampling bounds. Edges are subdivisions of roads. The driving bot follows the 452 road records. Survey flags use automatic exposure measurements. Individual visual review of every frame is not complete.

Local evidence under D:/Projects/_tokyo/report/ with tools in ../tools relative to that folder. buildsurvey.mjs with v1647overlay for survey-day and survey-night. frontages.mjs for frontages-day and frontages-night, border.mjs for border-day and border-night. buildindex.py produces city-survey.md. Tile IDs in city-fronts.md use building centres, capture IDs use actual door locations. For a flagged capture, open its tile JPEG, count from one after the top row of overview images, six samples across. Obstructions may sit between the 4.1 m camera and the public approach.

| Area | Survey note | Follow-up |
|---|---|---|
| A and B | Border barriers, repeated pale shop bays, dark narrow shop A01 | A01 sample 9 shows the canopy light and a dark timber front. Recheck in motion. |
| C and D | Close signs, repeated tenant boards, deep shade along rail structures | Check behind elevated spans. |
| E and F | Curved screen, repeated office glass, large blank returns, dark underpasses | Check wet night glare and small pedestrian signal readability. |
| G and H | Tight low buildings and exposed service walls near viaducts | G05 sample 9 sees a neighbour. Closer Photo Mode frame city22-night/g05.jpg shows the door. Border H06 sample 4 faces a long tower wall. |

### Implementation

scripts/city-doors.py uses Shapely 2 to test candidate footprints against baked road triangles, paving, neighbouring buildings, rails, steps, props and prior door approaches. Run from repo root after a new bake. fronts.js records 1,583 visible ground-level pieces with at least one street edge (k=0). Other pieces are distant scenery, roofs, elevated or courtyard-only walls, or two suppressed kiosks. Four OSM IDs repeat across distinct pieces. The entrance ID disambiguates them. 795 shops, 344 restaurants, 275 offices, 166 homes, two stations and one garage. Uses are gameplay assignments. Of 32 narrow 1.18 m frames, 17 require a shallow 14 cm approach because a longer straight projection lands on the kerb. A future walking system must consider those pinch points.

?entrances then M shows positions and facing, with types at close zoom. PC map controls passed including pause, resume and memory release. city-check.mjs independently tests coverage, stable ID uniqueness, sampled road overlap and nearby props. npm.cmd test passed, city check passed, bot_city22final.json 904 runs / 50.22 km / 0 stuck / 0 collisions / 3 off-asphalt spots totalling 2 m as before. npm.cmd run build passed. No zone geometry, sidewalks or paint data changed.

Uses the licensed existing furniture and shared 23-layer KTX2 kit with additional geometry, tenant and portal variants. A single 12-design atlas per tier powers animated wipes. Existing lamps and signals provide light pool positions, with extra crosswalk lighting. No new dynamic lights or bloom. Some baked texture doors, repeating windows, blank side walls and generic station surfaces remain. No claim of individual pedestrian signal verification or actual phone performance.

### Performance tier measurements

Headless Edge, 844 by 390, DPR 2.5, CPU slowed 6x, PC GPU. Median frame in ms. This is a local comparison, not phone FPS. Baseline uses the two renderer modules from e85ad9b with the same unmodified zone.json. Day is a 90-frame moving sample. Night alternates baseline and expansion in short blocks to reduce clock and background-load bias. Each view uses the median of five 30-frame medians per build.

View | Day calls | Day ms | Night calls | Night ms | Night change
---|---|---|---|---|---
scramble | 180 to 180 | 15 to 14.2 | 181 to 181 | 22.8 to 22.1 | -3.1%
meiji | 160 to 160 | 14.4 to 13.7 | 160 to 160 | 21.7 to 19.1 | -12.0%
dogenzaka | 182 to 182 | 14.4 to 13.8 | 183 to 183 | 22.7 to 21.4 | -5.7%
aoyama | 152 to 153 | 12.6 to 12.7 | 153 to 154 | 20.9 to 19.2 | -8.1%
r246 | 167 to 167 | 12.8 to 13.4 | 168 to 168 | 20.7 to 19.2 | -7.2%

Known scene textures estimated at 80 to 80 MiB day and 82.6 to 83.3 MiB night. That estimator skips textures attached via shader compilation. The zone counter includes the new atlas, 23,768,144 to 24,292,464 bytes (+0.50 MiB). Geometry estimate 27.9 to 29.8 MiB. Real phone memory, thermals and frame times remain unknown.

Night run variability, separate 90-frame samples in the same location order. The first expansion run overlapped the survey. The second overlapped the CPU tests. The subsequent pair ran separately in each order. Raw data in buildperf.json and paired-night.json under the local report directory.

- base47-night 16.1, 15.1, 16, 14.6, 14.6
- full-night 17.8, 19.4, 21.8, 20.6, 20.3
- clean-night 13.1, 13.6, 15.7, 15.9, 18.7
- alone47-night 16.8, 14.3, 15.7, 15.5, 16.2
- alone22-night 17, 24.3, 17.8, 19.4, 16.8
- rev22-night 15.7, 15.8, 16.2, 13.8, 14.6
- rev47-night 15.5, 13.2, 14, 13.4, 15.4

## Earlier Scramble pilot, 22 December 2026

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
