# AGENTS.md - Baghdad Rush / World Tour (read this first)

This file is the handoff for any AI that continues this project (Claude, ChatGPT, Codex, anything else).
The owner is Mohammad. He directs the work; the AI builds it.

## RULE 0 - keep this file alive

After EVERY step (a fix, a feature, a revert, a new asset, a failed attempt), update this file before you
finish your turn:

1. Update "Current state" below (version label, what works, what is open).
2. Add one line at the top of "Change log" in `CHANGELOG.md` (newest first): date, version, what changed, why.
3. If something was tried and abandoned, add it to "Tried and removed" with the reason: one short line here,
   the details in `CHANGELOG.md`.
4. If a new asset was added, add it to "Sources" and to `dist/credits.html`.

A new AI must be able to read only this file plus the repo and know exactly where we are. If this file
and the code disagree, fix the file.

**Keep this file under 20 KB** (Codex loads only the first 32 KB). When a release is live, move its long notes to
`CHANGELOG.md` and leave a short summary here. Move, never delete. `CHANGELOG.md` holds the change log, release and
handoff notes, test results, measurements and the sources of each feature. Read it only when you need the history.

## What this is

A browser car-racing game (three.js r180, plain ES modules, no bundler). Dusk Marina plus a World Tour of
tracks, a garage of about 34 licensed car models, formula cars, day/sunset/night looks, ocean, mountains,
nitro, gamepad and touch controls, installable PWA.

- Repo: Mohammad821s/Race-game- (public)
- Live: **v16.33 · burnouts and drifts** (2026-12-18).
- Source of truth for the game files: `dist/`
- Owner reads and tests on an Android phone and a PC with an RTX 3070 Ti.

## Core principle: human-made assets first

We do NOT make things from scratch when a good, properly licensed, human-made asset exists. Cars,
buildings, textures, skies, sounds, fonts and shaders all come from existing sources (list below). We
write our own code to wire them together, tune them and fit them to the game.
Before building anything visual or audible, search the sources below first. Only generate/draw
something ourselves when no suitable licensed asset exists, and say so.

Licence rules:
- OK: CC0, CC BY (credit it), MIT, Apache 2.0, SIL OFL.
- Careful: CC BY-SA (share-alike), CC BY-NC-ND. The Mercedes W14 (`mercedes-w14`) is CC BY-NC-ND:
  load it raw, never modify the model.
- NOT allowed: anything unlicensed. Do not copy code from "Project Endurance" (no licence). Only copy
  public-domain/CC0 assets and our own code.
- Every asset that ships must appear in `dist/credits.html` (and `dist/audio/CREDITS.md` for sound).

## Sources (where everything came from)

Every shipped asset, with link and licence, is in `dist/credits.html` (sound also in `dist/audio/CREDITS.md`); item by item: "Sources by
feature" and "Sources list moved from AGENTS.md" in `CHANGELOG.md` (add new ones there). Search first: Sketchfab (most cars and buildings;
downloads go through the workflow, the API token lives ONLY as the GitHub repo secret `SKETCHFAB_TOKEN`. Never put the token in chat, code,
or files), Poly Haven, ambientCG, Kenney, Freesound, Wikimedia Commons, NASA SVS, the GitHub collections Carros, Codriver, Mint, ToxSam, and
MIT libraries. Music (`dist/music/`) is Mohammad's own, made with Gemini. Fonts: Barlow (SIL OFL).

## Repo layout

- `dist/` - the whole game. Key modules:
  - `index.html` - UI, HUD, help text, build label `<small id="build">`
  - `ui.css` - design system, garage and all windows (read `DESIGN.md`); `hud.css` - race HUD, film, split lanes
  - `controls.js` - icon, field, segmented control, switch; `icons/ui.svg` - icon sprite
  - `bay.js` - the 3D terrace behind the garage car
  - `scene.js` - three.js scene, cameras, car rigs per frame
  - `race.js` - race loop, HUD, input, camera cycling (Normal / Immersive / Cockpit, key V)
  - `cars.js` - car table: id, brand, name, top speed, class, length, paint material
  - `vehicles.js`, `drive.js`, `chase.js` - car physics and boost smoothing; `slide.js` - burnouts, donuts and drifts (own tyre model)
  - `ghost.js` - lap records and the ghost's line (IndexedDB), lap timing and time gap; `ghostcar.js` - the transparent car
  - `drift.js` - drift score and THE table (grades, payouts, shake, volume); `driftshow.js` - letter, score, money; `shatter.js` - ring, shake and
    glass break over the finished picture; `drift/` - their files
  - `drivers.js` - poses the two drivers; arms reach the wheel by turning bones only (collarbone, chest, two-bone IK); the eyes for Cockpit; `seats.js` - a saved seat per car and driver
  - `axles.js` - measured wheels (centre, axis, radius, parts) and `helms.js` - steering wheels of every car, both keyed by geometry
  - `paints.js` - car colours: palette, signatures, paint shader, swatches
  - `finishes.js` - glass and trim materials per car, factory livery flag
  - `motor.js` - engine audio, limiter bounce, tyre squeal loop; `soundtrack.js` - music
  - `track.js`, `circuit.js`, `tour.js` - tracks and World Tour
  - `quality.js`, `look.js`, `lighting.js`, `seasons.js` - quality tiers and Day/Sunset/Night looks
  - `sea.js`, `fftocean.js`, `stands.js`, `texlib.js`, `petals.js` (blossoms)
  - `planting.js`, `country.js`, `flora.js`, `city.js`, `ground.js` - scenery: plan, plants, buildings, land
  - `distances.js` - THE distance table (car levels, pictures, draw distances) times quality tier times render distance; `impostor.js` - lit far pictures;
    `fleet-lod/` - two lighter models per car; `tour/*.far` - light mountains
  - `photo.js` - Photo Mode: drone, controls, saving; `darkroom.js` - its picture (blur, exposure, filters); `obstacles.js` - what the drone cannot fly through
  - `raster.js`, `software.js` - fallback for devices without WebGL 2
  - `lamps.js` - head, tail and rain lights; `lampmap.js`, `lampmap.webp` - GENERATED lamp shapes (`scripts/lampmap`)
  - `fx.js` - tyre marks per tyre, smoke (`smoke.webp`); `exhaust.js`, `exhausts.js` - exhaust flames and pops (tips per car)
  - `sw.js` - GENERATED service worker; never edit by hand
  - `credits.html` - attribution page
- `scripts/build-worker.mjs` - generates `dist/sw.js` (run through `npm run build`)
- `scripts/car-lods.mjs`, `scripts/rock-lods.mjs` - generate the light cars and mountains. Rerun the first when a car model changes
- `verify.mjs`, `physics.mjs`, `assist.mjs`, `laps.mjs`, `drift.mjs`, `hands.mjs` - model and behaviour checks (`node verify.mjs` etc.)
- `DESIGN.md` - design system, keep it true when the interface changes
- `docs/reference-motion.md` - burnout, donut and drift measured from real footage, game against footage; `docs/img` - overlays
- `CHANGELOG.md` - history: change log, release notes, handoffs, sources by feature
- `environment-sources.md`, `README.md` - older notes (README is partly outdated)

Saved settings (localStorage keys) and lap records (IndexedDB): "Saved settings" in `CHANGELOG.md`.
Tracks are numbered 0 (Dusk Marina) to 7 (Abbey GP); formula cars need track 6.

## Build, deploy, verify

Publish releases directly after build and automated checks. Skip the local preview server and owner preview step unless Mohammad explicitly requests them. His standing approval covers commit, push and deploy. An explicit hold or local-only request takes precedence. Verify the live build label.

```
cd /home/claude/race-game-   # or wherever the repo is checked out
npm run build
git add -A && git -c user.name="Claude" -c user.email="noreply@anthropic.com" commit -qm "vX.Y: what changed"
git push -q origin main
git fetch -q origin
c=$(git commit-tree HEAD:dist -p origin/gh-pages -m "vX.Y: what changed")   # on top of the live branch
git push -q origin $c:refs/heads/gh-pages                                    # no force, uploads only changes
```

Wait 60-120 s, then check the live label:

```
curl -s "https://mohammad821s.github.io/Race-game-/?x=$RANDOM" | grep -o 'v1[0-9]\.[0-9]* · [a-z ]*'
```

Change the version label in `dist/index.html` for every release (`vMAJOR.MINOR · short words`). The first
check can still show the old version; "repository moved" notices are harmless.

## Testing

No GPU in the dev sandbox. Test with Playwright + Chrome using SwiftShader
(`--use-angle=swiftshader --enable-unsafe-swiftshader`), use the published site by default,
set localStorage before load, take screenshots, and READ the images before claiming anything works.
Real-GPU performance and real audio have never been measured here: say so instead of guessing.

## Who does what (set by the owner, 2026-12-16)

- **Claude**: main worker (owner, 2026-12-16, roles swapped). Does the heavy work: reads code, builds features
  and fixes, checks licences and credits, runs build, physics, assist and browser tests, updates this file and
  `CLAUDE.md`. Works on a branch, then hands over to Codex with a note (see "Handoff").
- **Codex**: publisher only. Takes Claude's finished work and publishes it with no second review: merge, bump the
  version label, `npm run build`, commit, push, deploy without force, check the live label, update this file,
  and send the owner the page link. Stops and reports only if the merge, build or push fails.
- **Antigravity**: ideas and second opinions; no file edits. Images go outside the project.
- **Mohammad**: decides and tries the published game. Direct publishing is approved by default.
- Only one agent edits files at a time. Keep reports short.

## Working rules with the owner

- Mohammad can interrupt at any time ("stop", "wait", "ستوب", "اصبر"). Stop immediately, do not
  continue the old plan, and ask what he wants. Only stop processes you started yourself.
- Do exactly what was asked. Do not remove, rename or "improve" things that were not mentioned.
- Never say something works unless you looked at it. If a car was not checked, say it was not checked.
- The sandbox cannot reach most websites; npm and pip work. Sketchfab downloads go through the GitHub
  Actions workflow `.github/workflows/sketchfab.yml`, which uses the Sketchfab secret.
- Do not run the downloaded KTX-Software `toktx` binary without his explicit approval.
- Prefer small, reversible releases. Every release gets its own commit so we can go back.

## Handoff from Claude to Codex (set by the owner, 2026-12-16)

**Automatic.** When a task is finished, tested and pushed, Claude tells Codex to publish it in the same turn, without asking
Mohammad. Hold only if he says to wait, a check fails, or a decision of his is still open. How: `orca agent list --json` to find
the Codex chat of this repo, then `orca orchestration send --to orca_session_id:<id> --type handoff --subject "..." --body-file <file>`
with branch, commit hash, changes, checks, what is unchecked and the publishing steps. If no Codex chat is open, tell Mohammad.
After sending, Claude edits nothing until Codex is done.

Claude hands over finished work (a branch or commits) with a short note in "Current state" below: what changed, what was
tested, what is unchecked. Codex publishes it without a second review, so quality, licences and tests are
Claude's job before handing over. Publish as in "Build, deploy, verify": gh-pages is a new commit on top of
origin/gh-pages, never force or subtree split. Never copy code from Project Endurance or from the GPL faraz
demo. Report in Arabic with the link: https://mohammad821s.github.io/Race-game-/

## Current state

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

**Driver hands and Cockpit** (v16.32, another Claude session the same night; full block: "Notes moved from AGENTS.md" in `CHANGELOG.md`):
arms never stretch, hands stay on the grips at any lock (`drivers.js` turns bones only, seats closer). Cockpit camera back for 33 cars (not
One:1), solo and split, no mirrors. After any change to drivers, seats, helms or a car model run `node hands.mjs`. Evidence: `docs/hands/`.

**New scenery** on all eight tracks, the garage, the cheap road reflection and the fallback: "New scenery files" in `CHANGELOG.md`.

What is in the game now (full text: "Notes moved from AGENTS.md" in `CHANGELOG.md`):
- Garage (`bay.js`) loads once and stays; only the car reloads. Loading shows as rings on what loads, no full-screen panel, no dimming (owner).
- Windows: one design system, always centred (`DESIGN.md`). Never repaint the 7 Formula cars, the Ferrari 499P and the Porsche Mission R.
- Weather (`weather.js`) is random per race. Test URL: `?cloud=1&rain=1&wind=.8&direction=1&fog=.004&lightning=1` (rain needs cloud .55+).
- Race: briefing, skippable flyover (solo), countdown. Cameras Normal, Immersive and Cockpit (V).
- Split screen: desktop with WebGL 2 only, no prize money. Without WebGL 2: painted backdrop and software renderer.

The owner played v16.19 and is very happy with the physics and the assets: keep both as they are.

Photo Mode (v16.23), lap records, ghost car and drift score (v16.21): solo only. How they work: "Notes moved from AGENTS.md" in `CHANGELOG.md`.
Scenery the drone must not enter goes into `obstacles.js` through `userData`.

**Lights** (v16.28 to v16.31, `lamps.js`, `lighttrails.js`): how they work is in "Notes moved from AGENTS.md" in `CHANGELOG.md`. When a car model
changes, rerun `scripts/lampmap`.

**Drivers, steering, wheels and sky** (v16.26). Details under "Release notes" in `CHANGELOG.md`.
- Change a seat in `seats.js`, a steering wheel in `helms.js`, a road wheel in `axles.js`.
- When a car model changes: measure its wheels and steering wheel again and rerun `scripts/car-lods.mjs`. Unknown geometry keeps its wheels still and warns.
- Koenigsegg One:1 has no cabin and black glass in its source, so its driver cannot be seen. Front road wheels do not steer.

Open:
- Never checked by an AI: real GPU speed, real phone, physical controllers, audio by ear. The music and app update rings were not seen running.
- `verify.mjs` fails on the Ferrari SF90 XX geometry (known, older than these releases). On 2026-12-18 it stops earlier, at "Invalid Bolide tyre",
  already on the checkpoint before the driver hands work.
- A drift grade landing (`land()` in `driftshow.js`) costs one frame of about 80 ms in headless Edge (seen 2026-12-18, also before v16.33).
- v16.33 gaps to the footage (drift a bit fast and wide, grippy cars drift shallower, entry and exit not measured): "Not matching yet" in `CHANGELOG.md`.
- After a lost graphics context the race keeps running, but cars and palms stay dark and far pictures are missing until the next race. Same in v16.21.
- Without WebGL 2 a race does not start (`display.prepare` is missing in `software.js`, then the car sprites). Older than v16.23, seen in v16.25.
- Owner's decision: the LaFerrari in `fleet-hq` is CC BY-NC-SA 4.0, the one in `fleet` CC BY 4.0. Using the second in Ultra too would settle it.
- Owner's decision: `dist/credits.html` ends with a leftover Cloudflare challenge script. Not touched.

Open ideas (none started): hood and bumper camera, GTAO for Ultra, dawn look,
real-GPU performance pass, harder-than-Impossible level, APK/TWA wrapper, prize tuning.

## Tried and removed

Short list. Reasons and details are under the same title in `CHANGELOG.md`: read them before trying any of these again.

- Flat pictures for mountains, villas, grandstands, downtown Azure and Marina towers: wrong outline or no gain (`distance-lod`).
- First-person (cockpit) camera, v17.0 to v17.2: removed by the owner, full of problems. He asked for it back once the arms were fixed: the
  Cockpit camera of v16.32 (no mirrors). The lessons for driver and seat work are in `CHANGELOG.md`.
- Arm fixes dropped in v16.32: elbows that follow the wheel, smoothing, re-binding or cleaning the female model's skin weights.
- Drift-entry kick fix in `circuit.js`: dropped by the owner as not useful. Do not redo it unless asked.
- Full-screen race loading panel and dimming: removed by the owner.
- Round three.quarks sprites and ring wakes for water: looked like cartoon bubbles. Also dropped: bead bow wave, thick sheet threads,
  sharp ridges in the phone trail, full strength rain rings.
- Oblique near plane change for the garage mirror: wrong guess, the horizontal lens offset had to be negated in `Reflector.js`.
- Clear-weather mirror weight alone: the sky tint stayed wrong, the mirror pass needs the older panorama.
- Drift effects through the bloom composer: the picture changed tone when they started on lower tiers, so `shatter.js` copies the canvas instead.
