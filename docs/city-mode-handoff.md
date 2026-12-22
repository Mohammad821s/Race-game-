# City mode handoff: "Tokyo (beta)", phase 1

Status: **the look of the town was built anew in v16.50 (2026-12-22): read `docs/city-look.md` first.** This file keeps the history, the streets, decks and rules. Where the two disagree about looks, `city-look.md` wins. No traffic or pedestrian code before his phone Performance report.
Last update: 2026-12-22, Claude.
- 2026-12-22 v16.47 local - Scramble approved for expansion. Owner permits original AI anime ads. Packed 12 in shared KTX2. Hold publication and traffic.

- 2026-12-22 v16.47 local - city-buildings from e85ad9b, tag checkpoint-before-city-buildings. Old audit edits in stash pre-city-buildings. Scramble only until approval. No publishing.

- 2026-12-22 v16.47 local - Baseline views and priorities in docs/city-buildings.md. Port busy on first profile attempt, reran on 8182. Day/night 180/181 draws, 15.6/17.8 ms.

- 2026-12-22 v16.47 local - Seven pilot entrances, ?entrances map, city-check coverage. Moved east and tower doors after road and obstruction failures. Reuses existing kit.

- 2026-12-22 v16.47 local - Scramble pilot uses shared KTX2 signs for animated wipes, existing glow map for night road and stops. No new art, waiting on artwork rule.

- 2026-12-22 v16.47 local - Separated corner screen loops. Close views exposed reversed portal faces, corrected winding and added canopy lights. Map markers seen after correcting test URL. npm.cmd test passed.

- 2026-12-22 v16.47 local - Paused for Scramble approval. docs/city-scramble/index.html and docs/city-buildings.md hold evidence, gaps and metrics. No Part B.

- 2026-12-22 v16.47 local - 1583 paved approaches including 17 shallow kerbs. Baseline survey sheets viewed for 96 tiles both looks. KTX2 campaigns, facade and road light changes integrated.

### City buildings, 22 December 2026

Mohammad approved publishing the Tokyo expansion from 27ae401. Release main 004bc2f and Pages e34c4a7. The live label and service worker release ID 560297127122f651 were verified. Live file verification matched all 726 web files across two requests. The Porsche GT3 RS model returned a transient 503 on the full scan and matched the manifest on retry using the app URL. Build and release checks passed.

Owner approved expanding the pilot, AI only for original anime campaigns. No publish, no Part B until approval, no traffic or pedestrian code before phone report. Screens and entrances in docs/city-tour/index.html. Resume from docs/city-buildings.md, docs/city-fronts.md and docs/city-survey.md. Keep the 17 flush kerb approaches in mind for future walking. City data unchanged. Do not run the old seven-door pilot test against new fronts.

- 96 baseline and new tile sheets per look, 1,583 portals and 1,278 directional edge samples per look, automatic luma and geometry triage, contact sheets plus selected closeups checked visually. G05 sample 9 appeared blocked from 4.1 m, closer Photo Mode view confirmed door. Camera car in that closeup is the test vehicle.
- npm.cmd test, 3D check, map controls, 452-road bot and npm.cmd run build passed. Desktop map opened in 76 ms. Local log and images under D:/Projects/_tokyo/report. Initial night performance runs overlapped survey capture and CPU tests. Keep the isolated comparisons separately.
- Earlier pilot log above is historical. Owner approval supersedes its hold on expansion. Mohammad authorized publication of the Tokyo expansion as v16.48.

- 2026-12-22 v16.47 local - Tokyo expansion local review ready. Build, suite, map, bot and paired medians passed. See docs/city-buildings.md for timing variance, phone and visual gaps. Hold publication and Part B.

## Owner's order of 2026-12-21, fourth: v16.46, Miyashita Park, 13 faults
1. **v16.46 published** from `city-bridge` with the same release checks. His two photo-mode pictures were still wrong in it (checked first).
2. **Models.** Before today the sources of the 13 city models were NOT in the main repo, only on `inbox` and in this PC's git. Now all 13 unchanged downloads are in `sources/city/` (34 MB, not in the published game), listed there and in `docs/city-credits.md`
   with author, licence, link and file names; `scripts/city-check.mjs` part 4 fails when one is missing or not in the credits page. The 24 older models stay off the public `inbox`; local tags kept.
3. **The place in his pictures**: x 101 to 139, z -257 to -289, west of Meiji-dori. It is not the expressway. It is the stair crossing between the two halves of **MIYASHITA PARK** and the four JR bridges beside it. Cause: OSM tags the building (relation 19370681,
   3 levels, about 330 m long) with `layer=-1`, so `zone.py` dropped it as underground; its roof park (way 116806278, `level=3`) was drawn as sand on the street (the wide tan strip); the other tan strip is the JR track bed, drawn at street level
   although OSM says `embankment`, `level=2`. Every footbridge way was its own deck, so barriers ran through each other. Rebuild: branch `city-decks`.
   **Done on `city-decks`, published in v16.47.** Pictures from the real Photo Mode, before and after: `_tokyo/report/ph_before`, `ph_after`, `ph_night` (`tools/photoshot.mjs`).
   - Building with its roof park at one height (grass, paths, pitch, 56 trees). The real street under it (OSM 1416014947 to 950 and 23179562, `layer=-1` but open) is now a street of the game: the ONLY addition to the driving graph (446 -> 451 roads).
   - Railway: the tan strip is the JR embankment (`embankment`, level 2). Now one raised body with walls, ballast, rails and sleepers, on girder bridges over the streets. Ginza line viaduct with columns.
   - Every raised way (`_tokyo/tools/decks.py`, drawn by `raised()` and `raisedGround()` in `tokyo-build.js`; keys `decks`, `stairs`, `tracks`, `roofs` in `zone.json`): touching ways of one level are ONE outline, barrier only on its outer edge, 18 decks, 32 stairs, columns off the
     asphalt. The map's own `man_made=bridge` outlines are used where they exist. Left out because they lead nowhere at street level: ways 1154063721, 1374666421, 1374666424 (walk on the Ginza roof), stubs 1085257224, 1330873760, 765, 766, 783, Mark City ramps of level 5.
   - Heights are ours (4.9 m or more over streets, 5.18 m or more between two decks); the map gives only the order. The Mark City yard bit (-166,143) stands between two buildings without a column of its own.
   - **Slits along kerbs, the "thin black gaps" of Route 246**: not only there. The road was split finely on slopes, kerb and pavement were not, so a third of all kerb points were open by more than 3 cm (worst .78 m). Now all bend at the same places: widest .06 m. +2.8 MB of geometry on the phone tier.
   - Barriers no longer glow like lit windows at night.
   - Checks that keep it so: `scripts/city-check.mjs` part 5 (raised ways) and part 6 (`scripts/city-ground.mjs`: kerb slits on both detail levels, every tree on the ground or on a roof). Both were tried on a broken copy and failed as they should.
   - Results: paint 4, audit 95, connectivity pass, city check pass, nine `npm test` parts pass, bot 451 streets both ways 50.2 km / 0 stuck / 0 collisions, physics 5 of 137 points under decks blocked (before 8 of 117). Phone profile, two runs each, middle frame v16.46 -> now:
     Scramble 13.0, 13.0 -> 12.7, 12.8; Meiji four runs 14.1, 12.4, 12.6, 12.6 -> 16.4, 12.6, 12.6, 13.1 (the 16.4 did not come back); Dogenzaka 13.2, 13.2 -> 13.1, 13.0; Aoyama 11.8, 11.4 -> 12.2, 12.0; Route 246 12.0, 11.4 -> 11.7, 11.4 ms. Draw calls the same, triangles +3 to +7 %.
4. **The faults pass: done on `city-faults` (on top of `city-decks`), published in v16.47.** What is left, and every rejected note with its reason: `docs/city-remaining.md`.
   - Of the 13 high notes 8 are fixed, 5 rejected. Fixed: crossing under the park (38,-298); divider (548,-120), missing because the two halves carry different names; dead-end alley (-408,-10) built and closed; loose island (172,2) removed; signal pole (52,241);
     barrier of the bus loop (-10,22), 9 m as in the map; stripes at (-310,-205) and (-362,-162) reach the kerbs.
   - Crossings: bars are spread evenly from kerb to kerb (middle gap .48 -> .22 m). Bends follow the map's outer corner. Side streets beside Route 246 are separated by a solid line. 10 trees on dividers narrower than 2.8 m left out. Black gaps of Route 246: fixed in 3 (widest .06 m).
   - Road widths unchanged (one street of 452 differs by 4 cm after the bend fix, way 87250165). One road more, the alley: 451 -> 452.
   - Results: Astra 105 -> 73 notes, high 13 -> 6; paint 5 (was 4; all where two crossings meet at a corner); audit 112 (was 95: the 17 or so more are the new solid lines, counted as "paint outside lanes" by design, all other kinds same or lower); connectivity, city check and nine `npm test` parts pass;
     bot 452 streets both ways, 904 runs, 50.2 km / 0 stuck / 0 collisions; physics 5 of 137. Phone profile, two runs each, middle frame v16.46 -> now: Scramble 13.1, 13.2 -> 13.0, 12.8; Meiji 12.2, 12.5 -> 13.0, 12.4; Dogenzaka 12.5, 12.9 -> 12.7, 13.0; Aoyama 11.3, 12.2 -> 11.4, 11.7;
     Route 246 11.6, 11.9 -> 11.6, 11.9 ms. Draw calls the same, triangles +3 to +6 %. Estimates from the PC; no real phone.
   - Tools in `_tokyo/tools`: `photoshot.mjs` (Photo Mode pictures), `vplot.py` (asphalt and paint under the map's lines), `zgap.py` (bare asphalt at crossing ends), `seam.mjs` (kerb slits), `bot.mjs` with `SHARD=k/4` and `PORT` (four parts at once). State before the pass: `zone_decks.py`, `streetpaint_decks.py`, `layout/decks/`.
   - Astra's map pictures had two faults of ours: covered streets were missing, and the brief did not say that z points south. Both corrected before the final run, so a few of the notes gone are gone for that reason.

## Owner's order of 2026-12-21, third (after v16.45): publish, Astra's rest, flyover, plan, logins, inbox
- **Published** v16.45: `main` 60f05f3, `gh-pages` afeb3fe, live files 722 of 722. Local tags `checkpoint-v16.45`, `checkpoint-v16.45-pages`.
- **Flyover, branch `city-bridge`.** Correction: the map and the photos hold NO road bridge of Route 246 itself; the note "flyover lanes of Route 246" below was a mistake of this file. What stands over the street is the
  **Shuto Expressway 3** (its own ways, layer 3), and the lanes of Route 246 marked `tunnel` at x 100 to 150 only pass under the railway. The expressway was in the game, but with no column for 540 m, its two halves overlapping by .9 m, its height
  following every bump of the hill. Now (`_tokyo/tools/expressway.py`, called by `zone.py`; try it alone with `ftry.py`, plan in `report/fly_plan.png`; drawn as `bents` in `tokyo-build.js`):
  - one deck line: at least 9.0 m free over the street (12 to 18 m at the station), never steeper than 3 %, 5.6 m or more over the footbridges, no building reaches it. Heights are ours: no source gives the real ones;
  - 37 supports in the play area, about 32 m apart (two long spans where no free ground exists: 74 m over the Meiji-dori junction, 70 m at the station): 32 single columns with a hammerhead, 5 frames over the carriageway. No column on asphalt, on a crossing or by a guard rail;
    27 trees that stood in a column or reached the deck are gone. Columns stop a car (`pill`, kind `bent`).
  - To look at only: not in `graph`, no walk line, not in the sidewalk check. `graph`, `ground`, `kerbs`, `paint`, `terrain` and signals are byte for byte those of v16.45.
  - Checks: paint 4, audit 95, connectivity and city check pass, all nine `npm test` parts, bot 50.01 km / 0 stuck / 0 collisions, physics as before. Phone profile, two runs each, middle frame of v16.45 -> now:
    Scramble 13.1, 13.0 -> 13.7, 12.8; Meiji 12.8, 12.0 -> 13.2, 12.4; Dogenzaka 13.0, 12.9 -> 13.2, 12.6; Aoyama 11.5, 11.3 -> 12.2, 12.0; Route 246 12.0, 11.5 -> 12.2, 11.8 ms; draw calls the same. Pictures: `report/fly1`, `fly2` (`tools/flyshot.mjs`). Release checks on f21312f: files, update path, start, race files, scenery 64 of 64, all passed.
- **Astra, last pass complete on all 96 tiles of the published layout: 105 items (13 high).** The pass had stopped after 24 tiles, so 72 were left, not 24; done now. List: `layout/alist7.txt`. By kind: crossing shape 26, width 24, road course 12, lane paint missing 9, junction
  shape 7, signals 7, islands 6, crossing missing 4, stray lane paint 4, stop line 3, other 3. Same groups as "What remains" below. Nothing was changed after it. Small faults seen by nobody before: thin black gaps along some kerbs of Route 246 (30,246; -120,318).
- **Plan**: his answers are in `docs/city-traffic-plan.md`.
- **Logins**: his rule is in `AGENTS.md`, "Working rules with the owner".
- **`inbox`**: the workflow always replaces the whole branch with one new commit. Before the six models of 2026-12-21 it held the 24 street models of v16.44 (b48c21e). Nothing is lost: all seven older contents (136 files) are whole in this PC's git, checked
  by hash, and now held by local tags `inbox-2026-12-*`. They are no longer on the public branch; not pushed back. The six are CC BY 4.0, four used, two not; all in `docs/city-credits.md`.

## Owner's order of 2026-12-21, second (after v16.44): layout, map, models, plan
Rules: tell him before publishing; this file after every step; branch `city-layout` (from v16.44, `698c882`); rollback
tags `checkpoint-v16.44` and `checkpoint-v16.44-pages` (local only, not pushed). Astra is a detector, not a judge: lists, no
scores. Work folder `D:/Projects/_tokyo/layout/` (`v1644/` = the published data, `tools/zone_v1644.py` = its bake script).

### Step 1a-1c. Tiles, Astra's list, paint check: baseline of v16.44
- `tools/top.mjs` renders the zone from straight above (96 tiles of 120 m, one every 100 m, High, cut 3.6 m above the street);
  `tools/reftile.py` draws the same ground from OSM; `tools/astra.mjs` sends the pairs to Astra 6.3 (`codex exec`, JSON schema,
  brief in `layout/astra_brief.md`, answers in `layout/astra_before/`).
- `tools/paintcheck.py`: the geometric check of the paint. **v16.44: 153 problems** (`layout/paint_before.json`; first counted as 163, ten of those were mistakes of the check
  itself: crossings cut by the zone edge, two mapped twins): crossing short of the kerb 35, lane paint between a crossing and its junction 29, loose dashes 22, yellow strips on the asphalt 22 of 22,
  signals that serve nothing 21, crossings touching at an angle 9, not on the map 5, clustered signals 4, others 9.
- Cause at the Scramble: stripes were also painted on paths that OSM marks `crossing:markings=no` or that only follow the
  tactile paving, every piece got its own two yellow strips and two signals, and the south crossing (3 OSM ways) came in 3 pieces.

### Step 1d-1e. Repaired (ported to `dist/zone/`, committed on the branch, not pushed)
What changed in the bake (`_tokyo/tools/zone.py`, new `streetpaint.py`) and in `tokyo-build.js`:
- Paint is laid out by junction and by crossing, no longer way by way: one band per crossing, kerb to kerb; stop line only on
  the half that drives in, 2 m before the band, further back where a slanting band is in the way; none between a junction and the
  crossing on its far side; lines for mapped stop signs; lane lines run through alley mouths and stop at junctions; a solid line
  where two halves of a street have no room for an island; one signal pole per corner; yellow strips only on the pavement at the
  Scramble. The Scramble has exactly its five real crossings.
- Outline: mapped sidewalks are taken out of the asphalt, only junction corners are rounded, long wedges and medians stay islands
  (a side street that joins one carriageway no longer opens the island), service streets are back, a 1 m alley is out.
- `tokyo-build.js`: street triangles are split where the hill bends (bars had sunk into the slope); the coarse sheet outside
  no longer comes up through streets near the border.

| Check | v16.44 | now |
|---|---|---|
| Paint check, same rules (one rule corrected, see below) | 141 | 4 |
| Mapped sidewalk along on asphalt (E3, footbridges left out) | 19 places | 5 |
| Carriageways overlapping (E3) | 7 | 0 |
| Street wider than meant (E3) | 4 | 2 |
| Connectivity | pass | pass |
| Driving bot | - | 50 km, 446 streets both ways, 0 stuck, 0 collisions |
| Phone profile, frame at 4 spots | 11.2 to 12.7 ms | 11.2 to 13.2 ms (triangles +1 to +10 %) |

`npm test` parts: all nine pass. The audit's old count "sidewalk over asphalt 34" held 14 footbridges and an underpass; its rule was
corrected and both versions were counted again. Left on purpose: 4 paint items (two crossings that meet at a corner count as
"short"), the two widened spots are 9 m junction mouths.
**Astra, second list (all 96 tiles, before the last repairs): 368 items before, 284 then.** About a third were not faults: red
vending machines taken for signals, stepped bars (right in Japan), widths where OSM has no lane count. The brief now says so. The
third pass stopped at tile E12 (Codex usage limit), so **no total may be quoted from it**.
**Astra, full passes on the same 96 tiles after that: 144 items (24 high), then 113 (15 high), then 118 (17 high).** It is a detector that
names some things in one run and not in the next, so 113 and 118 are the same level. Every high item was checked against the picture and the map;
the real ones were repaired by rule in `streetpaint.py` and `zone.py`:
- a signal or crossing at the far end of a street no longer blanks the lane lines at the near end; no stop line on the way OUT of a signalised junction, none in
  the short link between two carriageways, one instead of two close behind one another; lines for stop signs on both sides of a small junction; arrows go as a whole;
- the long Scramble diagonal is 9.6 m deep instead of 6.4 (photos r03, r04); the X crossings at -110,-318 and -108,2 have an open asphalt floor;
- footpath ends no longer bite notches into the kerb (157 places), a zebra no longer pushes one into the pavement, the island at -528,-135 is a triangle as on the map.
The last pass found two faults made by these repairs (zebra cut by the median at 339,272; stop line at 418,10). Both are repaired and checked by eye; the pass
after them stopped at 24 of 96 tiles (Codex limit), so the last complete list is `layout/astra_6/` (text: `layout/alist6.txt`).
**What remains of the 118, sorted by hand:**
- Not faults: 29 widths (the map picture draws lanes x 3.5 m; the game takes the kerb from the mapped pavements, 11 m on Dogenzaka); crossings at 38,-298 and 138,-269 (they lie on
  pavement, no street of the game there); paint hidden by the tile edge (152,-272; 157,-267); pavement gap joined at -163,146; one 1 m alley left out (-245,76).
- Real, small, still open: zebras of 3 or 4 bars with about 1 m free at each kerb on narrow side streets; median breaks for some metres at 140,190; no dividers on short links
  (365,147; 346,148); frontage lanes along Tamagawa-dori run into the main carriageway (-231,326; -261,339); small kerb kinks (-335,-187; -100,-133; 540,126; 298,144).
- Real, extra paint the game does not have: red bus lane with lettering, white triangle at the Scramble, guide lines at the bus loop.
- At the border of the play area: signals and stop lines at -327,365.
The paint check had counted turn arrows before the NEXT junction's stop line as faults; corrected, and v16.44 counted again with it (153 -> 141).
("Flyover lanes of Route 246" stood here as unsolved; that was wrong, see the third order above.)

### Step 3. Full map (committed on the branch)
`dist/zone/bigmap.js` (new), `minimap.js`, `race.js` (state `map`), `hud.css`, `index.html`; street names in `zone.json` (`names`, from
`tools/names.py`). Tap the small map or press M: the game stands still, the whole zone from the baked data (roads by class, buildings, rail,
parks, water, zone edge, garage, a few names, player with heading). Drawn once into a picture that is freed when the map closes, so driving
costs nothing. Pinch, wheel, drag, back to car, close button, Escape. Test `tools/maptest.mjs phone|pc`: both pass, opens in 40 ms on the
PC and 331 ms on the slowed phone profile, no errors.

**Release checks on the branch (2026-12-21, commit 81e061f), run one by one, all passed:** published files (723 match `sw.js`),
update path, race file list, start failures, scenery (64 of 64 views). Repeat them if a file in `dist` changes.
Phone profile again on the final layout, v16.44 and new one after the other, middle frame: Scramble 12.2 -> 12.8, Meiji 11.8 -> 12.0, Dogenzaka 12.0 -> 12.5, Aoyama 11.3 -> 11.0 ms;
slowest 5 %: 15.0 -> 16.5, 13.9 -> 16.1, 14.0 -> 14.3, 13.2 -> 13.0 ms. Bot 50 km, 0 stuck, 0 collisions (`bot_final_v7.json`). `hands.mjs` alone takes 97 s: give it time.

### Step 4. Last drawn furniture replaced, Astra's four notes (committed on the branch)
- Models (all CC BY 4.0, read from the Sketchfab API; credits in `docs/city-credits.md` and `dist/credits.html`): guard rail and waste bin (gansaibow),
  bus shelter (FF_Stone), subway entrance (Alt). Packed by `tools/sfmetro.mjs`, `sfsign.py`, `sfbake.mjs` (`IN=.../sf/in2/`) into `tk_guard`,
  `tk_bin`, `tk_shelter`, `tk_metro.glb`. The entrance's Korean station name, logo and ticket machine are gone, the sign is a neutral one.
  Not used: metro canopy (fuglee), small entrance (Captain); refused: a sign made with an AI tool, shelters with real adverts or logos.
- The guard rail is 2,600-odd panels of 2 m along the old lines, up and down with the ground (`panels` in `tokyo.js`); front to the road.
- `zone.py` looks for free pavement for each subway entrance (4.6 x 6.1 m): all 7 fit at full size within 4 m of the mapped place. Entrance and
  shelter now stop a car over their whole footprint.
- Book shelves: the generator (`kit/bake/bake.js`) got four new ground floors (cafe, noodle shop, bright shop, back wall) and the convenience
  store shows goods, not book spines. 19 -> 23 layers. Boards follow the shop under them (`HS`), no two neighbours alike.
- Cafe sign without a door: a short front showed only part of the picture. `start()` in `tokyo-build.js` now always shows the bay with the door.
- Empty walls: ground floors on a yard side get the back wall (steel door, barred windows, meters, cooling units).
- Short pillar head: all 77 footbridge posts ended 0.74 to 0.85 m under the deck. They now end inside it.
- Checks on this bake: city check, connectivity and all nine `npm test` parts pass; paint check 6 (same six); bot 50.01 km, 446 streets both ways,
  0 stuck, 0 collisions, 3 spots / 2 m off the asphalt; nothing drives through buildings, piers, signals, lamps, poles, vending machines,
  trees, bus stops or rails at 60/150/250; car roll on the Scramble 0.04 degrees at most.
- Phone profile (Performance), v16.44 and now in one sitting, median frame: Scramble 12.3 -> 12.8, Meiji 12.0 -> 12.4, Dogenzaka 12.0 -> 12.8, Aoyama
  11.3 -> 11.1 ms; draw calls 153-176 -> 151-183; triangles 313-417 k -> 354-437 k; known textures 74.7 -> 80 MB.
- Models are fetched with a short-lived branch whose copy of `sketchfab.yml` starts on push; the branch is deleted afterwards. **Since the owner's rule on logins: ask him before each such push**, or he starts the workflow in the Actions tab.
- `node scripts/race-files.mjs` without `check` WRITES `dist/racefiles.js`; use `check` for a test.

### Step 5. Plan for traffic and pedestrians
`docs/city-traffic-plan.md`, design only. **No code before the owner's phone Performance report on v16.44 and his yes.**

## Owner's order of 2026-12-21 (after v16.43): fix the city before anything else
Order: A road heights, B connectivity, C real street models, D things on the road, E driving blockers,
F independent check (driving bot, audit without exceptions, Astra >= 8), G older items. Publish only
after A to F pass and the bot shows no stuck point. Phase 2 stays closed. Work is in the scratch clone;
all numbers and pictures in `D:/Projects/_tokyo/report/fix/`. Python for the bake: `D:/Projects/_tokyo/.venv`
(shapely and OpenCV had gone from the PC's Python; the old bake reproduces bit for bit with it).

### A. Road heights: done in scratch (2026-12-21)
Cause confirmed: the land was the GLO-30 grid itself (roofs, 30 m), so streets tilted sideways.
Now the streets set the height and the land follows (`tools/roadheight.py`, called from `zone.py`):
one height per 4 m of every centreline (least squares: near the lower envelope of the DEM, least
bending, gradient cap 7 %), crossings of main streets and of equal streets are one flat pad, a lesser
street arrives level at a greater one, side-by-side carriageways share their height, the Scramble
(40 m) is one height. Height grid 3 m (was 6 m), stored as millimetre steps (`terrain.enc`,
undone in `terrain()` of `tokyo-build.js`); across a carriageway the height is the centreline's.
Blocks between streets: harmonic fill. Decks keep their own height above the smoothed land.
Numbers (`tools/slope.py`, 12,657 points every 2 m; `slope_before.json`, `slope_after.json`):

| | before | after |
|---|---|---|
| cross-slope, median / 95 % / over 2 % / over 5 % | 2.94 % / 7.66 % / 8,254 / 2,791 | 0.01 % / 1.26 % / 368 / 53 |
| gradient, 95 % / max / over 9 % | 7.40 % / 11.88 % / 185 | 6.00 % / 9.42 % / 4 |
| Dogenzaka max gradient / cross-slope (20 points) | 6.88 / 6.24 % | 7.41 / 0.41 % |
| Meiji-dori | 6.06 / 5.01 % | 5.05 / 0.51 % |
| Route 246 | 7.64 / 6.54 % | 7.30 / 0.09 % |
| Koen-dori | 4.06 / 2.75 % | 3.34 / 0.19 % |
| Miyamasuzaka | 5.34 / 1.94 % | 3.99 / 0.32 % |
| drive through the Scramble at 40 km/h (`tools/tilt.mjs`, the scene's own pitch and roll): roll max | 4.09 deg | 0.05 deg |
| same, pitch max / height range inside 40 m | 4.08 deg / 4.5 m | 0.58 deg / 0.04 m |

Pictures from the same spots: `report/fix/A_sheet1.jpg`, `A_sheet2.jpg`.
Left open: the cross-slope points over 5 % sit at mouths where a small road overlaps a bigger one at
another height (items B and E); Meiji-dori still dips about 6 m either side of Miyamasuzaka-shita,
because the DEM reads the station district too high and there is no better free data (GSI must not ship).
A joint fit of ground and building height against the raw tile was tried and gave nothing (share 0.06).

### B. Road network: done in scratch (2026-12-21)

Check: `connect.py` (scratch) and `scripts/city-check.mjs` (repo, part of `npm test`). Map of the fixes:
`report/fix/B_map_before.png`, `B_map_after.png`.

| | before | after |
|---|---|---|
| connected pieces | 10 (9 orphans, 449 m) | 1 |
| dead ends inside the play area | 96, none closed | 12, all closed |
| stretches a car does not fit through | 45 | 0 |
| streets joined only by a near miss | 17 | 0 |
| streets cut by the border without a barrier | 67 (no barrier was drawn) | 0 (54 barriers) |
| not reachable / trapped, border counted as entry | 30 / 35 | 0 / 0 |

How: ends within 3 m snapped, two dead ends within 10 m joined, service stubs under 45 m and pieces
joined only beyond the border removed (24), upper-floor and long tunnel ways left out (13), two one-way
streets made two-way so nothing is trapped (87250185, 162719649). Strict from-spawn numbers without
the border as entry: 16 not reachable, 20 no way back (one-way carriageways fed from outside the zone).

### C. Street furniture from real models: done in scratch (2026-12-21)

Download: `.github/workflows/sketchfab.yml` (token stays the repo secret), 24 models on branch `inbox`,
unpacked outside the repo (`D:/Projects/_tokyo/sf/in`). Packing: `tools/sfbake.mjs` (real size, base at
the ground, near and far level in one file, base colour and glow only, KTX2) -> `dist/zone/tk_*.glb`,
970 KB together. Credits: `docs/city-credits.md` and `credits.html`. All nine used models are CC BY 4.0.

| in the game | model | triangles near / far |
|---|---|---|
| signal (85) | Japanese Traffic Light, AFX/CGMotion | 3,200 / 1,491 |
| lamp (344) | Various Low-Poly Street Lights, KMB3D (one lamp) | 804 / 268 |
| utility pole (366) | Japanese Electric Pole, LiliumLetifer (its loose cable ends removed) | 3,790 / 388 |
| vending (117) | Japan Vending Machine Soft Drink, ditovirnantio; Vending machine, enoki369 | 12 |
| closure blocks (467), signs (145) | Japanese Do Not Enter Sign, Japanese Traffic Signs, Hiushiko | 212 / 60, 112 / 68 |
| bench (14), bollard (2) | Bench Wooden 01, randombug; Street Bollard, Faheem Yusuf | 590 / 120, 410 |

- Brands: the photo texture of the first vending machine showed a real maker and real drinks; these are
  blurred out in `sfbake.mjs`. Rejected for brands or look: Coca-Cola machine, US "closed" barrier, US
  wheelie bins, stone lantern, wooden US poles, rural bus shelter, rusty vending machine.
- **Not replaced, still drawn by code: bus stops (46), subway entrances (7), white pedestrian guard
  rails, the one litter bin.** No fitting CC0/CC BY model was found; the owner can send links.
- Placement (bake): every post at least 0.65 m from the asphalt, vending machines 1 m, bus shelters
  whole behind the kerb; no room -> left out (signals 93 -> 85, subway entrances 14 -> 7, benches 18 -> 14).
- Cost, phone profile, Performance: draw calls Scramble 169 -> 176 (+4 %), Dogenzaka 169 -> 176;
  frame 11.3 -> 12.5 ms and 13.1 -> 11.9 ms (median), 95th 17.3 -> 15.4 and 18.6 -> 14.1 (measured again
  after round 8: `report/perf.json`, label `r8_phone`; Meiji and Aoyama 153 calls).
- Gotcha: packed models store positions as whole numbers; `real()` in `tokyo.js` unpacks them before
  moving a part, otherwise the model lies flat.

### D. Things on the road: done in scratch (2026-12-21)

`scripts/city-check.mjs` is the 3D check (buildings, raised parts, shop fronts, piers, columns, every
prop against the kerb outline, with heights). Before -> after: ground buildings on asphalt 9 (104 m2)
-> 0; shop fronts in a lane 78 -> 0; overhangs lower than 4.5 m 3 -> 0; overhangs without columns
9 -> 0 (12 overhangs, 5 m clear, 88 columns); signals closer than 0.5 m 23 -> 0; utility poles
352 -> 0; bus stops over the lane 10 -> 0.

- Rule "streets before buildings": 366 footprints clipped back (3,296 m2), a street through a
  building becomes an overhang at 5 m on columns, a raised part with nothing under it and no street
  goes down to the ground.
- The box in the middle of the street: three small unnamed OSM buildings (155807209, 155807210,
  155807215) stood inside the asphalt of the crossing because rounding the outline had filled the gap
  around them. Removed; elsewhere the asphalt is cut back 0.3 m from the wall.

### E. Driving blockers: done in scratch (2026-12-21)

road_narrowed 31 -> 0, junction_arm_blocked 19 -> 0, dual_sliver 4 -> 0, centreline_off_asphalt 1 -> 0,
portal_dead_end 19 -> 0, coarse_bend 16 -> 1, island_unmapped 3 -> 1 (a real 188 m2 island at 460,-59,
kept). Sharp OSM corners: 34 rounded to an arc, 41 paved on the inside (the car turns in 5.6 m).
**Lower priority batch (E3), paint part done:** paint_in_junction 2 -> 0, scramble_bars_missing 1 -> 0,
zebra_short 9 -> 7, zebra_missing 1 -> 1 (another one), crossings painted 149 -> 152, audit total
102 -> 97 (`report/fix/audit_e3.txt`). What changed in `zone.py`: a bar is trimmed to the asphalt even
when one long edge misses it; bars are spread evenly along the crossing; a bar never lies over a bar of
another crossing; no lane dash where three arms of one street meet. The audit now counts a bar that
lies across the walking line wherever its middle is. The 8 left are places where two mapped crossings
share the same ground (one gives way) and X-shaped diagonals trimmed at the kerbs. Pictures
`report/g/e3_paint.jpg` (before) and `e3_paint_after.jpg`. After it: city check passed, bot stuck 0 /
collisions 0 (`bot_e3.json`); props moved a little (trees 668 -> 656, vending 117 -> 112). Astra did
not score this last paint change.
**Open, not done (geometry):** sidewalk_on_asphalt 34, dual_overlap 7, road_widened 4: the asphalt is
wider than the real street there. Narrowing moves kerbs all over the map, so it needs the whole A-F
run and an Astra round again. Also seen: the yellow tactile strip of a skewed Scramble crossing runs
over the asphalt.

### F. Independent check (2026-12-21)

- Driving bot (`tools/bot.mjs`, the game's own physics, every centreline both ways, 40 km/h, 50 km):
  before stuck 4, collisions 40, left the asphalt 4 times (18 m); after **stuck 0, collisions 0**, left
  the asphalt 3 times (4 m, 0.2 m over the kerb at two 4 m service-road corners).
- Audit exceptions (`STRICT=1 roadaudit.py` switches all off): dropped on purpose (20), dead end closed
  (2), island between carriageways (12), private service dead end (0), sidewalk on a shared street (4).
  With them off the audit lists 102 findings, the same 102, of which these 38 are the excused ones.
  City check exceptions: far and roof-only buildings skipped, 1 m2 per building tolerated, barriers
  within 9 m of a closure may stand on asphalt, cross-slope over 5 % allowed at 80 points (54 now),
  gradient limit 10 % (4 points over 9 %).
- Physics (`phys.mjs`): nothing passes through any solid class at 60/150/250 km/h; 4 of 120 points
  under decks have less than 0.9 m room (bot and connectivity pass there).
- Astra: round 6 = 7/10, round 7 = 7/10, **round 8 = 8/10 (target reached), round 9 = 8/10** (after the
  road got the tracks' exact sheen, see G), per shot 9,8,7,7,8,6,8,8
  (`D:/Projects/_refs/tokyo/review/step2-round6..8/`). What moved it:
  - doors level with the pavement (building base sampled along the walls), loose pole cables cut,
    no tree in front of a signal;
  - **dry road by day** (`scene.js`, zone `drawReflection`): the mirror shows only sky and cars, as on a
    circuit; houses and trees return to the mirror in rain and at night. The road material itself is
    the circuits' own (`waterfilm.js`), it was never different;
  - **shade under viaducts and footbridges** (`tokyo.js`, mesh "zone shade"): one soft dark ribbon,
    1 draw call, because the road shader takes no cast shadow.
  Open from round 8: the same book shelves in unrelated shops and across the bento doorway (needs new
  facade art), pier top looks short of the deck from one angle, blank walls and a cafe sign without a
  door at the dead end of shot 6.
- After the last two draw-only changes everything was run again: city check passed, bot stuck 0 /
  collisions 0 (`bot_r8.json`), physics unchanged, draw calls 176.

### Ported to the repo (2026-12-21, branch `city-mode`, not committed, not published)

`dist/zone/zone.json`, `collide.png`, `tokyo.js`, `tokyo-build.js`, `tk_*.glb` (10), `dist/scene.js`
(dry mirror), `dist/credits.html`, `docs/city-credits.md`, `scripts/city-check.mjs` (now part of
`npm test`). The bake tools stay in `D:/Projects/_tokyo/tools`. `sw.js` is rebuilt by `npm run build`
at publishing.

### G. Older items (2026-12-21)

- **Dry asphalt = the tracks' asphalt.** Two city-only differences were found and removed/explained:
  1. `scene.js` multiplied the road's `daylight` by 1.32 in the city on a dry day (a dulling added for
     Astra round 5). Removed: the city road now gets exactly the value a circuit gets.
  2. What the mirror sees: by day and dry the houses and trees are left out of the road mirror (a
     circuit has none beside the road). Rain and night unchanged.
  Still different on purpose: the city's own daylight look (`LOOKS.paris` in `look.js`: sun, haze,
  exposure). Pictures: `report/g/dry_track_vs_city.jpg`, `report/g/dry_match.jpg` (before | after).
- **Start failures** (`scripts/perf/start.mjs`): 10 runs, 10 passed, 22 of 22 checks each; rate 0/10.
  Logs `report/g/start_1..10.txt`. The chance failure noted earlier did not come back.
- **Boats on Dusk Marina and Azure Coast**: cause proven (`tools/gboats.mjs`, 3 runs a track + 1 forced).
  `sea.js` draws all boat places from one number row in the order the five boat files finish loading.
  Riva before the big yacht -> layout A (4 of 7 runs), yacht first -> layout B (3 of 7); holding
  `sk_riva.glb` back 4 s forces B. Same in the old build, nothing to do with the city. Not changed
  (a fix would move the boats: owner's yes needed).
- **Update v16.42 -> v16.43 at the live address: works** (`tools/gupdate.mjs`). Step 1: a kept Edge
  profile gets the published v16.42 files (gh-pages `eb5c8e4`, byte-exact, all 687 sums right) under
  the live address and installs the app. Step 2: the same profile on the real site opens as v16.42,
  "Check for updates" -> "Apply update" after 6 s -> v16.43 after 2 s more, the city runs, no errors.
  Limit: headless Edge on the PC, not an app on a phone's home screen. Gotcha: `git archive` with
  autocrlf changes the line ends and every sum; use `git -c core.autocrlf=false archive`.
- **Puddles in the city** (`tools/gpuddle.mjs`, rain 0.8): 184 of 873 street points lie in a puddle
  (21 %), deepest 0.8; the same `puddleDepth` and road shader as on a circuit. Picture
  `report/g/puddle_city.jpg` (rain | dry).
- **Split screen on tracks** (`tools/gsplit.mjs`, two made-up controllers): Dusk Marina and Azure
  Coast start and draw both halves, no errors (`report/g/split_t0_race.png`, `split_t3_race.png`). The
  city is still not in the split-screen track list.
- **Performance, the same metric on both sides** (one tool, `tools/perf.mjs`; phone profile 844x390,
  dpr 2.5, CPU 6x slower, Performance; median of 90 frames):

  | | draw calls | triangles | CPU ms | frame ms | frame ms 95th |
  |---|---|---|---|---|---|
  | city before (Scramble) | 169 | 344,557 | 10.2 | 13.1 | 15.0 |
  | city now (Scramble) | 176 | 426,998 | 10.2 | 13.4 | 15.8 |
  | city now (Dogenzaka) | 176 | 412,077 | 10.2 | 13.2 | 15.1 |
  | Dusk Marina, mid lap | 182 | 699,880 | 12.4 | 14.5 | 16.6 |

  PC numbers only; the owner's phone report is still to come.

## Goal
Shibuya Crossing area (south 35.6561, west 139.6939, north 35.6629, east 139.7072) as the HOME of the
game: it opens driving in the city. No missions, traffic, pedestrians or walking (phase 2; keep data
ready for left-hand traffic). Do not start phase 2.

## Rules that stay in force (owner's prompts)
Astra 6.3 (Orca agent `codex`, model `gpt-6.3-astra`) alone judges the look, at most 8 shots a round.
OSM under ODbL with credit; only CC0 or licensed human-made assets, no AI assets, invented brands,
no GSI data, reference photos never shipped. Nothing existing may change. Performance tier keeps the
fps class of the circuits. Every command at most 120 s. Usage limit: park, update this file, hand to
Opus 5.5.

## Owner's order of 2026-12-20 and progress
- A boot into Shibuya, Garage button, garage lists the race tracks, "Back to city" on every track,
  old tracks unchanged. **Done in scratch**, tested (boot 2.5 s on the PC; `tools/boot.mjs`).
  `?garage` opens the garage as before; so does a browser without the graphics or a failed load.
- B GTA-style rotating minimap from OSM. **Done in scratch** (`zone/minimap.js`; road classes,
  buildings, rail, green, rivers, zone edge, garage marker G; marker sits at the crossing for now).
- C real street widths, D topology audit: **done in scratch** (`tools/zone.py`, `roadaudit.py`,
  `roadmeasure.py`; report in `D:/Projects/_tokyo/report/roads/`). Kerb to kerb before/after:
  Center Gai 4.0/7.3, Dogenzaka 6.8/10.0, Koen-dori 6.8/9.9, Meiji-dori half 6.8/9.2, Miyamasuzaka
  6.8/10.0, Route 246 half 8.9/11.2 m. Audit problems 453 -> 182 (left: OSM buildings drawn into
  streets, tunnel mouths not modelled, sidewalk lines near kerbs). Real figures found for 3 streets only.
- E road = the race tracks' own mirror road. **Done in scratch**: same material and mirror
  (`waterfilm.js` got one varying, 0 on circuits), all asphalt in one mesh; the mirror plane rides
  at the car's height.
- F Astra's list: curved glass corner, tenant boards, lit shopfront kit (`kit/`), outer ring of
  blocks on the hills, stop lines on the left and lane arrows: **done in scratch**.
- Terrain now baked from Copernicus GLO-30 (`data/glo30/dem_glo30.npy`); GSI grid no longer read.
- **Astra: round 4 = 7/10, round 5 = 8/10 (target reached).** Open for 9: plaza furniture, warm
  shop thresholds, doors apart from displays, Performance lane paint and deck shade, skyline variety.
- Physics **done in scratch** (`circuit.js`, check `tools/phys.mjs`): slope gravity, 250 km/h cap
  (nitro included), nothing solid lets a car through at 60/150/250 (buildings, piers, signals, lamps,
  poles, vending, trees, bus stops, guard rails), no height steps. Bridges: no ramp reaches a viaduct
  inside the zone (OSM), decks are scenery, driving under works; 3 river bridges are ground roads.
- Split screen stayed a race mode without the city; removed from the game in v16.49.
- Old tracks proof (`tools/ab.mjs`, `abdiff.py`, frozen clock): 6 of 8 tracks pixel-identical by
  day, 3 checked in night rain identical; Dusk Marina and Azure Coast differ only in boat positions
  (load order, also between two runs of the old build).
- Credits section written in `dist/credits.html` (OSM, Copernicus, Poly Haven CC0, Noto Sans JP).
- Chunk streaming by distance and KTX2 texture arrays **done** (`tokyo.js`; packer
  `D:/Projects/_tokyo/tools/ktx.mjs`, the repo's `ktx2-encoder`; toktx itself is not on this PC).
- **Ported to this repo as v16.43** (scratch extras left out: `play.html`, Paris files, the
  `window.__cam` test hook). `npm test` passes; numbers in "City mode" of `docs/performance.md`.
- Missing: driving on viaducts, real phone numbers, Astra's list for 9.
- Phase 2 proposal (NOT started): left-hand traffic and pedestrians on the baked `net`, ramps by
  widening the zone to the expressway entrance, missions, furniture for the plaza.

## Decisions
- Elevation: GSI terms are NOT clear for a derived grid inside a game (credit-only is stated for
  tiles shown live; reworked survey results point to an approval under Survey Act art. 30). Links:
  gsi.go.jp/kikakuchousei/kikakuchousei40182.html, gsi.go.jp/LAW/2930-index.html,
  gsi.go.jp/LAW/2930-qa.html. So **Copernicus GLO-30 ships** (licence read in full: reproduction,
  distribution, adaptation allowed). Credit, verbatim: "produced using Copernicus WorldDEM-30 ©
  DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018 provided under COPERNICUS by
  the European Union and ESA; all rights reserved" plus "The organisations in charge of the
  Copernicus programme by law or by delegation do not incur any liability for any use of the
  Copernicus WorldDEM-30". GLO-30 is a surface model (roofs): ground = morphological opening
  210 m + blur (`data/glo30/make.py`); against GSI 3.7 m RMS, Dogenzaka climb 20.9 m (GSI 19.4).
  Installed in `zone.py`. GSI data must not ship.
- toktx approved by the owner but not on this PC; the repo's own `ktx2-encoder` (Basis, already
  used by `scripts/pack-textures.mjs`) makes the same KTX2. Array textures: one KTX2 per layer,
  joined at load. Not built yet.
- The 6 CC BY-SA reference photos stay, comparison only.

## Measurements (Step 0, Performance tier, phone profile: 844x390, dpr 2.5, CPU 6x slower)
Tokyo with mirror road and new roads 11.3-13.2 ms frame, 170 draws, 0.34 M triangles, 67 MB
textures, load 3.3 s. Dusk Marina (heaviest) 17.2 ms, 167 draws, 0.7 M, 338 MB, 9.9 s. Desktop GPU; no
real phone yet. High tier zone textures 327 MB uncompressed.

## Where things are
- Scratch clone `D:/Projects/_tokyo/game` (branch `scratch/tokyo`, never pushed), based on v16.42.
  Port to this repo = its diff against tag `checkpoint-before-city`. Files: `dist/zone/tokyo.js`,
  `tokyo-build.js`, `minimap.js`, `collide.js`; `dist/scene.js`, `race.js`, `tour.js`, `lobby.js`,
  `waterfilm.js`, `index.html`, `hud.css`. Bake: `tools/zone.py`; shots `tools/tk.mjs`; kit `kit/`;
  signs `draft/`. Local play: `D:/Projects/_tokyo/play.bat` (port 8150; tests use 8152).
- Review log, Astra reports, references with source URLs: `D:/Projects/_refs/tokyo`.
- Revert: tags `checkpoint-before-city`, `checkpoint-before-city-pages`. Branch `city-mode`.

## Must not be done
Push the scratch clone; ship GSI data or reference photos; real brands; touch race speeds or the
Trackday V10 600/714; copy code from Project Endurance or the GPL faraz demo; change the W14.
