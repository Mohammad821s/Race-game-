# CLAUDE.md

Read `AGENTS.md` in this folder first and follow it completely, including Rule 0: update `AGENTS.md`
after every step. `AGENTS.md` is the full handoff; if this file disagrees with it, `AGENTS.md` wins.
When a release or a working rule changes, update this file too.

## Current state (2026-12-23)

- Live: v16.58 · traffic flows - https://mohammad821s.github.io/Race-game-/
- v16.58: cars that are hit find back and drive on, pass the player's standing car, drive out over the edge of the map ("What they do when something happens" in `docs/city-traffic.md`); distance and new route at the pin, left stick aims on the full map. The physics of a blow stay as they are: the owner wants to improve them himself later. Undo: `git revert -m 1` of the merge, tag `checkpoint-v16.57`.
- v16.57: cars of real makes and real trains in the city (`docs/city-traffic.md`; checks `scripts/traffic-check.mjs`, `scripts/city-check.mjs`). No drivers, people or pedestrians before the owner brings his own idea. Undo: `git revert -m 1` of the merge, tag `checkpoint-v16.56`.
- v16.56: the car keeps its body when it comes back to the city from a race (fourth change in `scripts/three-patch.mjs`; check `scripts/perf/back.mjs` in `npm run release`). Undo: `git revert -m 1` of the merge, tag `checkpoint-v16.55`.
- v16.55: pin on the full city map with a line along the roads (`zone/route.js`, check `scripts/route-check.mjs`), next turn at the top left, D-pad up opens the map; the green carriage left the plaza; grey shade at sunset too. Undo: `git revert -m 1` of the merge, tag `checkpoint-v16.54`.
- v16.54: by day the tar in the shade is grey like the tracks' road, not black (`LIFT` in `zone/tokyo.js`); Balanced mirrors the houses by day and at sunset too. Undo: tag `checkpoint-v16.53`.
- v16.53: the dry road of the city mirrors exactly like the race tracks by day and at sunset (his orders; `SHINE` in `zone/tokyo.js`; a dull one needs his yes), no grain on wet pavements. Undo: tag `checkpoint-v16.52`.
- v16.52: nothing flickers, jumps or sparkles in the town, no loose leaves; `scripts/city-faces.mjs` guards it. Undo: tag `checkpoint-v16.51`.
- v16.51: opening flight over the crossing (once a visit, any key or tap ends it, `?noflight`), houses built in a worker (`zone/builder.js`: on a slow phone the town stands at the start instead of 11 s later), no branches low over the lanes. Undo: `git revert -m 1` of the merge, tag `checkpoint-v16.50`.
- v16.50: the look of the whole open world built anew on the owner's overnight order (map unchanged): walls, rooms, light, ground, skies, signs, 13,906 real things, day and sunset as good as night, every weather, Sky window (key T), no camera through things in the city and
  on all tracks. **Read `docs/city-look.md` before any work on the city.** Not checked: real phone, controller, sound. Undo: `git revert -m 1` of the merge, tag `checkpoint-v16.49`.
- v16.49: split screen removed completely on the owner's order (one player only). Undo: `git revert` of the v16.49 commit, tag `checkpoint-v16.48`.
- v16.45: new street layout, full map, Sketchfab furniture, shop fronts. Read the top of `docs/city-mode-handoff.md`. Undo: `git revert` of the v16.45 commits, tag `checkpoint-v16.44`.
- v16.47: Miyashita Park, railway, every bridge a single deck, the real street under the park open, faults pass (left: `docs/city-remaining.md`). Undo: tag `checkpoint-v16.46`.
- v16.46: expressway over Route 246 on supports (scenery only), source files of the city models in `sources/city/`. Undo: tag `checkpoint-v16.45`.
- Never use the owner's saved GitHub login or any stored credential except to publish a version he approved; models only through the repo's fetch workflow. Anything else: ask him first.
- v16.44: Tokyo repaired on the owner's order A-G: streets set the height, one connected network, real Sketchfab street models (CC BY, `docs/city-credits.md`), nothing on the asphalt, driving bot 0 stuck, Astra 8/10, `node scripts/city-check.mjs` is in `npm test`. Undo: `git revert` of the v16.44 commit. Open list: `docs/city-mode-handoff.md`.
- v16.43: the game opens driving in Shibuya (city mode, phase 1; `dist/zone/`), garage and all tracks behind the Garage button, `?garage` opens the garage. Astra 6.3 judges the city's look (the one exception to "no Codex"). Phase 2 not started. Read `docs/city-mode-handoff.md` before city work. Undo: `git revert` of the v16.43 merge, tag `checkpoint-before-city`.
- v16.42: a race that cannot start says why (`startup.js`), less to draw and half the texture memory on Performance and Balanced (`lean.js`, `distances.js`), race files fetched in the garage (`ahead.js`). "Weak phones" in `docs/performance.md`. Undo: tag `checkpoint-before-v16.42`.
- Before every push, after the commit: `npm run release` (published files, update path, start failures, race files, scenery of all tracks). After it: `node scripts/published.mjs live`.
- v16.39 to v16.41: trees were gone on phones that kept an old script beside new files; the service worker checks every file now, plants are plain pictures again. Performance report holds real race numbers.
- v16.38: performance. Read `docs/performance.md` before touching drawing, models, pictures or quality tiers: same picture (`scripts/perf.mjs diff`), car budgets
  (`scripts/car-weight.mjs`), new models through `scripts/car-finish.mjs` and `packed.js`. Tester report in Settings, Performance. Undo: tag `checkpoint-before-perf`, branch `backup/before-perf`.
- v16.37: Trackday V10 back to the old top speed, 600 km/h and 714 with nitro (owner's order).
- v16.35: new Kralzfiller Trackday V10 (same id `kralzfiller-gtr`). Permanent rule for every car: `docs/adding-a-car.md`, check `node scripts/car-check.mjs`. Undo: see `AGENTS.md`; tag `checkpoint-before-car-swap`, branch `backup/before-car-swap`.
- v16.36: new Koenigsegg One Pro (same id `koenigsegg-one`), published on the owner's explicit order although its licence text contradicts its label; the author was not asked. Undo: `git revert` of the v16.36 commit.
- v16.34: drivers take new holds on a turning wheel, measured from the owner's footage (`docs/hand-motion.md`, `drivers.js`, check `node hands.mjs`), and the camera lunges in a crash (`impact.js`, check `node impact.mjs`). Settings "Hand motion" and "Impact camera". Done and published by Claude on the owner's order; Codex only tracked hands with Astra (4 calls).
- Checkpoint before the hand motion work: tag `checkpoint-before-hand-motion` (main) and `checkpoint-before-hand-motion-pages` (gh-pages), branch `backup/before-hand-motion`. Undo: `git revert` of the v16.34 commit, see `AGENTS.md`.
- Checkpoint before the burnout work: tag `checkpoint-before-burnout` (main) and `checkpoint-before-burnout-pages` (gh-pages), branch `backup/before-burnout`. How to go back: "Checkpoint before burnout work" in `AGENTS.md`.
- v16.33: burnouts, donuts and drifts measured from real footage (`docs/reference-motion.md`) and rebuilt in our own code (`slide.js`), only while gas and brake are held; normal driving unchanged. Smoke and skid marks (`fx.js`), limiter bounce and squeal (`motor.js`). Done and published by Claude on the owner's unattended order, merged on top of v16.32. Decisions and gaps: `AGENTS.md`, full notes: `CHANGELOG.md`.
- v16.32: arms never stretch and hands stay on the steering wheel at any lock (bones only turn, seats closer; `drivers.js`, `seats.js`, check `node hands.mjs`); Cockpit camera back for 33 cars, no mirrors. Done and published by Claude alone on the owner's unattended order, while the burnout job ran.
- Checkpoint before the driver hands work: tag `checkpoint-before-driver-hands` (main) and `checkpoint-before-driver-hands-pages` (gh-pages), branch `backup/before-driver-hands`. How to go back: "Checkpoint before driver hands work" in `AGENTS.md`.
- v16.31: exhaust flames (THREE.Fire) and pops, also on throttle plus brake; light trails only on nitro; old nitro particles deleted (`exhaust.js`, `exhausts.js`).
- v16.30: red tail light trails at night (`lighttrails.js`).
- v16.29: the F1 rear wing light strips sit on the lamps modelled in each car.
- v16.28: real head, tail and F1 rain lights (`lamps.js`, `scripts/lampmap`).
- v16.27: new McLaren Senna (`scripts/senna.mjs`).
- v16.26: a saved seat per car and driver, turning steering wheels, measured road wheels, new Audi R8, night sky. Files: `seats.js`, `helms.js`, `axles.js`. Published by Claude on the owner's direct order.
- v16.24 and v16.25: new plants, houses and land on all eight tracks, old plants deleted. How it works: "New scenery" in `AGENTS.md`.
- Physical controllers and audio by ear remain unchecked.
- v16.21 adds lap records, ghost car, drift score and money, SSS screen break.
- v16.23 adds Photo Mode (`photo.js`, `darkroom.js`, `obstacles.js`) and brings back the nitro flames, smoke and tyre marks that v16.22 lost. Published by Claude on the owner's direct order.
- Published `distance-lod` as v16.22 with approved distances, light cars, lit far pictures and shader warm-up.
- Interface rules are in `DESIGN.md`.
- v16.20 includes car-only loading in the garage and loading rings. History is in `CHANGELOG.md`.
- Known: `verify.mjs` fails on the Ferrari SF90 XX geometry.

## Claude's role

- Main worker (roles swapped by the owner, 2026-12-16): do the heavy work, check licences and credits, run
  build, physics, assist and browser tests, and keep `AGENTS.md` and this file current (Rule 0).
- Work on a branch and hand over to Codex with a short note in `AGENTS.md` (what changed, tested, unchecked).
  **Send it to Codex automatically in the same turn, never ask the owner whether to publish** (how: "Handoff
  from Claude to Codex" in `AGENTS.md`). Hold only if he says so, a check fails, or his decision is still open.
  Codex only publishes: merge, version label, build, deploy, live check and the link to Mohammad.
- Only one agent edits files at a time. Keep reports short, in Arabic.

## Publishing from the Windows PC (now Codex's job; notes kept for reference)

- Git has no author identity set there: pass `-c user.name="Claude" -c user.email="noreply@anthropic.com"`
  on commit.
- A push can stop at the "Connect to GitHub" sign-in window. Commit first, check that the commit exists,
  then push.
- Publish `gh-pages` as a new commit on top of `origin/gh-pages` (see `AGENTS.md`), never subtree split or force:
  a diverged history re-uploads the whole game (420 MB).
- Fetch before pushing: Codex may already have published through the GitHub connector.
