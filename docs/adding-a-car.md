# Adding or replacing a car

The owner's rule (2026-12-18): a car ships with **everything** the other cars have, or it does not ship. `node scripts/car-check.mjs` checks the
tables (it also runs first in `verify.mjs` and in `npm test`); the pictures must be looked at by whoever adds the car.

## 1. Gates, before any work

Stop and tell the owner when one fails. He decides.

1. **Licence.** Read the model's live page, the label AND the description. Only CC0, CC BY or a licence that clearly allows this use. A description
   that takes back what the label gives (example: label CC BY 4.0, text "exclusively for personal use") is *unclear*: prepare the car, do not
   publish it, ask. Parts that look taken from a commercial game are reported too.
2. **Interior.** Seats, dashboard and a real steering wheel, glass you can see through: the Cockpit camera must work. No interior, no car.
3. **Weight.** The budget below. `car-check.mjs` refuses a car that is over it. Ultra 1.5 to 5 MB (heaviest 11), far models about 0.2 MB.

### The budget of a car (2026-12-20, `scripts/car-weight.mjs`)

| Standard model (`fleet/`) | Budget | A light car | Typical |
|---|---|---|---|
| triangles | 200,000 | 40,000 | 100,000 to 195,000 |
| draw calls in a race, all levels near | 60 | 5 | 17 to 41 |
| materials | 48 | 1 | 12 to 44 |
| pictures in graphics memory, with mipmaps | 12 MB | 0 | 0 to 10 MB |
| file | 5 MB | 1.1 MB | 1.4 to 4.6 MB |

The limits come from the cars that look right and run well. `node scripts/car-weight.mjs` prints the table of all cars. Sixteen cars from before the
budget are heavier and stand with their own weight in `heavier`: they may not grow. **A new car never gets a line there**: make it lighter (join
materials, smaller hidden parts, pictures no larger than they are seen) or ask the owner.

Download only through `.github/workflows/sketchfab.yml` (result on the `inbox` branch). The token stays a repo secret. Files stay out of the repo.

## 2. Order of work

Tools outside the repo, folder in `CAR_TOOLS`: gltf-transform, sharp, meshoptimizer, ktx2-encoder, playwright-core. Not the KTX-Software `toktx` program.

1. Build script `scripts/<car>.mjs` with the helpers of `scripts/car-build.mjs` (example: `scripts/trackday.mjs`). It writes `fleet/` and
   `fleet-hq/` (both KTX2 with mipmaps, `save()` packs the standard model with `scripts/pack-textures.mjs`) with nodes `wheel0..3`, `helm`, `body` and one mesh per material. Wheels on the ground, nothing hidden shipped.
2. `cars.js`: the line in `cars` (id, brand, name, speed, class, length, paint materials, flip) and `feel` (weight, grip, drift). **A replaced car keeps
   its id and its place in the list**: the garage, colours and lap records are saved by them. New cars go at the end.
3. `node scripts/measure-car.mjs <id> write` fills `axles.js` and `helms.js`. They are keyed by a fingerprint of the geometry: rebuild the model
   and you must measure again.
4. `seats.js`: both drivers. Read the fields at its top. Look from the side, front and above; nothing may pass through roof, seat or floor.
5. `exhausts.js`: tips measured at the rear edge of the real pipes. `motor.js`: `voices` and `ENGINE`, real data, only packs already in the game.
6. `scripts/lampmap/lamps.json` (boxes) and `lamptable.mjs` (which material is a lamp), then `node scripts/lampmap/lampbuild.mjs`. It packs all cars
   again: the other cars' patches must come out unchanged.
7. `paints.js`: `signatures`, and `factoryFirst` when the car starts in its own finish. `finishes.js` when the factory finish must stay untouched.
8. `node scripts/car-finish.mjs <id>` last, after every model change: packs the pictures, builds the two far models, runs the check. `all` does every car.
9. `credits.html` (link, author, licence, what we changed), the id in `scripts/car-check.mjs`, "Sources by feature" in `CHANGELOG.md`.
10. `npm run build` (writes `sw.js`, never by hand).

## 3. Every place that knows a car

| Place | What | If it is missing |
|---|---|---|
| `cars.js` `cars`, `feel` | name, speed, class, length, paint materials; weight, grip, drift | no car / default handling |
| `fleet/`, `fleet-hq/`, `fleet-lod/` | standard, Ultra, two far models | falls back or pops up heavy |
| `axles.js` | four wheels per model | wheels do not turn; marks, smoke and spray at guessed places |
| `helms.js` | steering wheel per model: centre, rake, radius, grips, parts | wheel stands still, no Cockpit |
| `seats.js` | seat of the man and the woman | no driver |
| `exhausts.js` | tips, angle | no flame, no pop |
| `lampmap.js`, `lampmap.webp` (generated) | tail, head, rain lights; their glows also place the night trails | dark car |
| `scripts/lampmap/lamps.json`, `lamptable.mjs` | input of the above | |
| `lamps.js` `OLD` | names of lamp materials that glow by themselves in old models | a lamp lit twice |
| `motor.js` `voices`, `ENGINE` | engine sound, kind of pops | a stranger's sound |
| `paints.js` `signatures`, `factoryFirst`, `hasOriginal` | signature colour, what it starts in | only its livery |
| `finishes.js` `finishes`, `refineTrim` | own finish kept (`factoryLivery`), trim and glass by material name | satin over the factory paint |
| `slide.js` `AWD`, `ELECTRIC`, `FRONT_ENGINE` | which tyres spin in a burnout; unlisted = rear drive, engine behind | wrong wheels smoke |
| `vehicles.js` `fragmentedCars`, `cabinCutouts`, Bolide, Vision GT, Scuderia, G82, W14 | repairs of single models | remove them when that model goes |
| `circuit.js` | collision length from `cars.js` | |
| `scripts/car-lods.mjs` `ownHq`, `looseWheels` | special far models | |
| `verify.mjs`, `hands.mjs`, `scripts/car-check.mjs` | special ids, model sources, allowed exceptions | |
| `scripts/build-worker.mjs` | the first car (`mclaren-p1`) is stored for offline use | |
| `credits.html`, `CHANGELOG.md` | author, link, licence | must not ship |

These have no table of their own and follow from the ones above, so check them in pictures: Cockpit and Immersive cameras (`scene.js`, eyes from
`seats.js`), impact limit (a quarter of the way from the eyes to the wheel), tyre marks, smoke, spray, wake (wheels), night trails (lamps), ghost car,
shatter, Photo Mode, split screen, far pictures (`impostor.js`, `distances.js` has no line per car), shadows.

Known exceptions stand with their reason in `allowed` in `scripts/car-check.mjs`. Adding one is the owner's decision. No car has reverse lights: the
game has no such lamp.

## 4. Checks

`node scripts/car-check.mjs`, `physics`, `assist`, `laps`, `drift`, `hands` (bones 0.000 %, grip 0.0 mm), `impact`. Then
`node scripts/perf.mjs cars <folder> --only <id>` before and after any change to an existing car and `perf.mjs diff` (`docs/performance.md`), and
`node scripts/car-proof/proof.mjs <id> m <folder>` and once with `f`, in Ultra and with `Q=Medium`, and **look at every picture**: garage in three colours,
day, sunset, night, rain, braking, Cockpit at five locks, flame at the tips, smoke at the tyres, nitro, crash. Compare load time and frame time with
a car of the same class. Say what was not tested (phone, two players, sound by ear).

## 5. Side by side with the nearest car

Put the new car next to its nearest relatives and explain every big difference.

**Kralzfiller Trackday V10** (v16.35)

| | Trackday V10 | Bugatti Bolide | Ferrari Vision GT | SRT Tomahawk |
|---|---|---|---|---|
| speed km/h, class | 600, GOD (510 until v16.37) | 520, GOD | 550, GOD | 510, GOD |
| weight, grip, drift | 720, 1.30, .28 | 1450, 1.25, .24 | 1250, 1.20, .36 | 1000, 1.28, .30 |
| length m | 4.80 | 4.68 | 5.12 | 5.06 |
| front wheel: x, radius, width | .92, .352, .339 | .81, .351, .400 | .98, .364, .301 | .96, .335, .281 |
| rear wheel | .90, .373, .398 | .81, .351, .400 | .97, .401, .396 | .93, .358, .362 |
| steering wheel x, y, z, rake | 0, .671, -.434, 4° | -.416, .606, -.325, 3° | 0, .687, -.731, 5° | 0, .595, -.817, 7° |
| hands from the centre | .146 | .135 | .137 | .141 |
| hip of the man, lean | y .235, z -.135, 31° | y .216, z -.112, 39° | y .207, z -.428, 37° | y .217, z -.599, 40° |
| exhaust | 2 pipes, y .542 | 4, y .646 and .500 | none visible | 5, y .465 |
| lamps | tail 3, head 2, rain 1 | tail 4, head 2 | tail 1, head 2 | tail 2, head 2 |
| sound | Huracan STO V10, idle 2600, limit 13000 | V12 pack, 7100 | flat-six pack, 9500 | turbo pack, 10000 |
| MB standard, Ultra, far | 1.3, 3.0, .23 | 2.3, 2.7, .22 | 1.6, 3.0, .13 | 1.1, 1.6, .14 |

- Half the Bolide's weight: the real figure (about 720 kg). The top speed is a game value, 600 like the old model (714 with nitro), by the
  owner's order in v16.37; v16.35 had 510.
- The driver sits in the middle like in the two Vision cars, but further back and more upright, because the cabin is.
- The only road-class car with a rain light: the model has one. The thin blue strips in the nose are its only front lamps, so they are the headlights.
- The highest rev limit outside Formula 1: a naturally aspirated racing V10. The only V10 recording in the game is the Huracan STO (CC BY, already in).
- Starts in bare carbon (`factoryFirst`, `factoryLivery`). Colours paint the body; wing, floor, sills and splitter stay carbon.

**Koenigsegg One Pro** (v16.36)

| | One Pro | Jesko | old One:1 |
|---|---|---|---|
| speed, weight, grip, drift | 460, 1360, 1.08, .44 | 390, 1420, 1.10, .45 | same as One Pro |
| length m | 4.50 | 4.76 | 4.50 |
| front wheel: x, radius, width | .90, .320, .282 | .87, .362, .280 | .88, .327, .228 |
| rear wheel | .89, .349, .307 | .86, .388, .300 | .89, .353, .229 |
| steering wheel x, y, z, rake | -.324, .647, -.383, 7° | -.326, .724, -.429, 17° | none |
| hands from the centre | .192 | .166 | |
| hip of the man, lean | y .285, z -.11, 32° | y .342, z -.089, 26° | y .250, z -.141, 25° |
| exhaust | one, y .310 | one, y .597 | one, y .304 |
| lamps | tail 4, head 2 | tail 2, head 2 | tail 2, head 2 |
| sound | twin-turbo V8 pack, 8250 | same pack, 8500 | same as One Pro |

- The car is lower than the Jesko (1.11 m), so seat, wheel and backrest are lower too. Its steering wheel is large (21 cm to the edge) and nearly round,
  so the hands move round it. Gets the Cockpit camera the old one never had.
- The stripes, carbon and lettering are an own layer (`one_livery`) over the paint, so a new colour keeps them.
