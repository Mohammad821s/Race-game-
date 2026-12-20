# City mode handoff: "Tokyo (beta)", phase 1

Status: **in progress, owner said "continue" on 2026-12-20. Now: priority A-F, then Astra to 8/10.**
Last update: 2026-12-21, Fable 5.2. Nothing published yet.

## Goal
Shibuya Crossing area (south 35.6561, west 139.6939, north 35.6629, east 139.7072) as the HOME of the
game: it opens driving in the city. No missions, traffic, pedestrians or walking (phase 2; keep data
ready for left-hand traffic). Do not start phase 2.

## Rules that stay in force (owner's prompts)
- Astra 6.3 (Orca agent `codex`, model `gpt-6.3-astra`) is the only judge of the look. At most 8 shots
  per round (about 1280 px, one sheet). This stage: repeat until 8/10, no new features before that.
  Other stages: at most 3 rounds. Every stage report states rounds, images, time.
- Licences: OSM under ODbL, credit "© OpenStreetMap contributors" in `dist/credits.html`. Only CC0 or
  properly licensed human-made assets, each credited. No AI assets, except 2D signage as a last
  resort (credited as AI-generated with the tool name). Invented brands only, real Japanese text.
  Unclear licence = do not ship. Landmarks built in-house.
- Reference photos: look-only, outside the repo, never shipped, none of a person. Never fetch photos
  from the terminal. Every command at most 120 s; report a failure at once.
- Nothing existing may change (picture-diff, tree check in `scripts/perf.mjs`, before/after perf).
- Weak phone: Performance tier keeps the fps class of existing tracks. Cut detail, never fps.
- Usage limit: park safely, update this file, hand to Opus 5.5 under the same rules.

## Owner's order of 2026-12-20 and progress
- A boot into Shibuya, Garage button, garage lists the race tracks, "Back to city" on every track,
  old tracks unchanged. **Done in scratch**, tested (boot 2.5 s on the PC; `tools/boot.mjs`).
  `?garage` opens the garage as before; so does a browser without the graphics or a failed load.
- B GTA-style rotating minimap from OSM. **Code done** (`zone/minimap.js`); waits for the road
  network export (`net`, `rail`, `green`, `waterp` in zone.json).
- C real street widths + measured table, D topology audit with before/after: **running** (subagent,
  output in `D:/Projects/_tokyo/report/roads/`).
- E road = the race tracks' own mirror road. **Done in scratch**: same material and mirror
  (`waterfilm.js` got one varying, 0 on circuits), laid on the hills by `zone/tokyo.js`; the mirror
  plane rides at the car's height.
- F Astra's list: curved glass corner with one picture and bigger tenant boards **done**; shopfront
  kit **running** (subagent); stop lines, arrows, zone edge, slope **open**.
- Then: Astra; then terrain in physics, bridges, collision, 250 cap, chunk loading, split screen,
  proof that nothing old changed.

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
  Swap of `dem.npy` in `zone.py` still to do. GSI data must not ship.
- toktx approved by the owner but not on this PC; the repo's own `ktx2-encoder` (Basis, already
  used by `scripts/pack-textures.mjs`) makes the same KTX2. Array textures: one KTX2 per layer,
  joined at load. Not built yet.
- The 6 CC BY-SA reference photos stay, comparison only.

## Measurements (Step 0, Performance tier, phone profile: 844x390, dpr 2.5, CPU 6x slower)
Tokyo 10.8-12.0 ms frame, 165 draws, 0.3 M triangles, 67 MB textures, load 6.3 s. Dusk Marina
(heaviest) 17.2 ms, 167 draws, 0.7 M, 338 MB, 9.9 s. Desktop GPU; no real phone yet. To be measured
again with the mirror road. High tier zone textures 327 MB uncompressed.

## Astra
Step 0: 3 rounds, 24 shots, scores 4, 5, 6. Open list (round 3): glass corner; lanes too wide, no
stop bars or arrows, columns in the road; closed-looking shopfronts; small tenant strips; pale
masts, long rails; wet road not mirroring screens; bare zone edge; slope reads late.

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
