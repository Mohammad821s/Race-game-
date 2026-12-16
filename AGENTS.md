# AGENTS.md - Baghdad Rush / World Tour (read this first)

This file is the handoff for any AI that continues this project (Claude, ChatGPT, Codex, anything else).
The owner is Mohammad. He directs the work; the AI builds it.

## RULE 0 - keep this file alive

After EVERY step (a fix, a feature, a revert, a new asset, a failed attempt), update this file before you
finish your turn:

1. Update "Current state" below (version label, what works, what is open).
2. Add one line at the top of "Change log" (newest first): date, version, what changed, why.
3. If something was tried and abandoned, add it to "Tried and removed" with the reason.
4. If a new asset was added, add it to "Sources" and to `dist/credits.html`.

A new AI must be able to read only this file plus the repo and know exactly where we are. If this file
and the code disagree, fix the file.

## What this is

A browser car-racing game (three.js r180, plain ES modules, no bundler). Dusk Marina plus a World Tour of
tracks, a garage of about 34 licensed car models, formula cars, day/sunset/night looks, ocean, mountains,
nitro, gamepad and touch controls, installable PWA.

- Repo: Mohammad821s/Race-game- (public)
- Live: https://mohammad821s.github.io/Race-game-/ (served from the `gh-pages` branch)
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
- glsl-studies (MIT): https://github.com/gokayfem/glsl-studies (exhaust flame shader)
- three.quarks (MIT): https://github.com/Alchemist0823/three.quarks (nitro particles)
- Basis Universal (Apache 2.0) and ktx2-encoder (MIT): Ultra-quality car texture compression

Audio:
- Engine packs: https://github.com/justinagaudelli-eng/supercar-engine-sound
- Wikimedia Commons recordings of Lamborghini / McLaren / Porsche engines (CC BY 3.0)
- Freesound (CC0 / CC BY): tyre squeal, nitro, impacts - see `dist/credits.html`
- Stunt Rally 3 (CC BY 4.0): electric motor loop for the Porsche Mission R
- Music (`dist/music/`): original AI-generated soundtrack made by Mohammad with Gemini. Not from any
  third-party source.

Fonts: Barlow and Barlow Condensed (SIL OFL).
Garden/foliage: adapted from "Warith Garden V5.3", provided by the owner.

## Repo layout

- `dist/` - the whole game. Key modules:
  - `index.html` - UI, HUD, help text, build label `<small id="build">`
  - `ui.css` - design system, garage and all windows (read `DESIGN.md`); `hud.css` - race HUD, film, split lanes
  - `controls.js` - icon, field, segmented control, switch; `icons/ui.svg` - icon sprite
  - `bay.js` - the 3D terrace behind the garage car
  - `scene.js` - three.js scene, cameras, car rigs per frame
  - `race.js` - race loop, HUD, input, camera cycling (Normal / Immersive, key V)
  - `cars.js` - car table: id, brand, name, top speed, class, length, paint material
  - `vehicles.js`, `drive.js`, `chase.js` - car physics and boost smoothing
  - `drivers.js` - driver models seated in cars (male/female), steering wheel
  - `paints.js` - car colours: palette, signatures, paint shader, swatches
  - `finishes.js` - glass and trim materials per car, factory livery flag
  - `motor.js` - engine audio; `soundtrack.js` - music
  - `track.js`, `circuit.js`, `tour.js` - tracks and World Tour
  - `quality.js`, `look.js`, `lighting.js`, `seasons.js` - quality tiers and Day/Sunset/Night looks
  - `sea.js`, `fftocean.js`, `stands.js`, `garden.js`, `grove.js`, `impostor.js`, `texlib.js`
  - `raster.js`, `software.js` - fallback for devices without WebGL 2
  - `nitro.js`, `fx.js` - nitro effect, tyre marks, smoke, flames
  - `sw.js` - GENERATED service worker; never edit by hand
  - `credits.html` - attribution page
- `scripts/build-worker.mjs` - generates `dist/sw.js` (run through `npm run build`)
- `verify.mjs`, `physics.mjs`, `assist.mjs` - model and behaviour checks (`node verify.mjs` etc.)
- `DESIGN.md` - design system, keep it true when the interface changes
- `environment-sources.md`, `README.md` - older notes (README is partly outdated)

Saved settings (localStorage): rushDistance (Short/Normal/Far/Max, default Normal, mobile capped at Far), `rushTour`, `marinaLight`, `marinaGarage` ({id,paints,finishVersion:3}, paints by name from `paints.js`), `rushDriver` ('m'|'f'),
`marinaQuality`, `marinaShowFps`, `marinaAssist`, `marinaCamera` ('normal'|'immersive'), `rushAudio` (JSON volumes, mute, track), `rushCash`.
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

Claude hands over finished work (a branch or commits) with a short note in this file: what changed, what was
tested, what is unchecked. Codex publishes it without a second review, so quality, licences and tests are
Claude's job before handing over. Publish as in "Build, deploy, verify": gh-pages is a new commit on top of
origin/gh-pages, never force or subtree split. Never copy code from Project Endurance or from the GPL faraz
demo. Report in Arabic with the link: https://mohammad821s.github.io/Race-game-/

## Current state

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

Open ideas (none started): hood and bumper camera, GTAO for Ultra, dawn look,
real-GPU performance pass, harder-than-Impossible level, APK/TWA wrapper, prize tuning.

## Tried and removed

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

## Change log (newest first)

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
