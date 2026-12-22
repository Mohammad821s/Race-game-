# Cars and trains of the city (since v16.57)

Owner's orders of 2026-12-22: real, well-known everyday cars of different makes from Sketchfab, no shapes made in code; full quality with the game's own compression and distance table; only models whose inside
can be seen; sports cars very rarely; they keep to lanes, marks and lights, choose their way at random, may leave the map and come in again; a definite number, not a lot. Trains on the real rails.
**No drivers, no people, no pedestrians: he has an idea of his own for them and will say when.** The older plan with his first answers: `docs/city-traffic-plan.md`.

## Files

| File in `dist/zone` | What it does |
|---|---|
| `lanes.json` | 326 lanes (22.7 km), 469 ways through junctions, who gives way, 58 signal groups for the 140 signals, 35 ways in and 31 out at the rim. Round of a signal: 44 s |
| `traffic.js` | How they drive. No page and no pictures in it, so node can drive it: `scripts/traffic-check.mjs` (in `npm test`) |
| `fleet.js` | What is seen of them: light cars, windows, lamps, light on the road, soft dark, blows, the setting. `COUNT` cars by tier: 14 / 20 / 28 / 32 |
| `nearcars.js` | The full cars with their interior, one file a kind (`cars/<id>.car`, pictures beside it, `_s` for phones and Performance). At most 2 / 4 / 8 / 12 at once by tier, 6 more in Photo Mode |
| `fleet.bin`, `fleet*.ktx2`, `carplates*.ktx2` | The light and very light versions of all kinds, their picture, the number plates (invented) |
| `trains.js`, `trains.bin`, `trains*.ktx2`, `cars/train*` | The trains: lines and timetable at the top (`LINES`), carriages, lamps |

- Distances are the game's own (`dist/distances.js`): full up to `carLod1`, light up to `carLod2`, very light up to `carCull`, times tier and render distance. Everything outside the full ones is six draws.
- A kind is fetched when one of its cars comes near and goes up in small steps, one thing a frame. Performance knows nine kinds a visit, always others.
- The mirror and the shadow show the light car, never the full one. `S.userData.loading`: Photo Mode draws on until all of these are in.
- Touched by the player: the car slides by the game's own rule for two cars (`circuit.js`), drives on, or stays with its hazard lights until nobody looks. No damage. A car between the camera and the player's car turns see-through.
- "City traffic" in Settings: Off, Few (half), Normal. Trains run in every setting.
- Trains: green (Yamanote, 11 carriages, every 88 s), orange (10), teal (10), yellow (Ginza line, 6, on the high viaduct). At most 1 / 2 / 3 / 4 full carriages and 3 / 8 / 16 / all light ones by tier; the rest is a plain hull with the real train photographed onto it.
  **Shape and pictures of the train fit only as a pair**: the phone build (`_s`) is a model of its own. Black lower halves of some windows are open windows in the author's model.

## The cars

Toyota Corolla, Crown Sedan (green plate), Vitz; Honda e, Inspire, CR-V; Suzuki Carry (yellow plate), Escudo; Mazda 3; VW Transporter; Hyundai Tucson; Nissan Sylphy; Lexus GS; Subaru Forester. Steering wheel on the right, as in Japan (files with it on the left are mirrored, their letters turned back).
Out of the garage, 6 in 1,000 cars and never two at a time: Porsche 911 GT3 RS, BMW M4 CSL, Audi R8, Mustang Shelby GT500 (imports, wheel on the left). Credits: `docs/city-credits.md`, `dist/credits.html`; both are checked by `scripts/city-check.mjs` part 4.

Left out, do not try again:
- The names inside the file show a commercial game, a car configurator or somebody else's file, whatever the page says: Toyota Yaris sedan, Sienna, Crown 170, HiAce H200, RAV4; Subaru XV, Ascent; VW Passat; Tesla Model 3; Hyundai Kona (two); Mitsubishi Outlander; Kia Sorento, Sportage; Suzuki Swift.
- No interior: Nissan Tiida, NV200; Hyundai Sonata; Mazda CX-5; Isuzu Elf, Erga; Mercedes Vito; Suzuki Carry pick-up; Toyota HiAce. So there are no trucks and no buses yet (the one bus with an inside is an American type).
- Trains: E231 (a picture in it says who made it, not the uploader), Ginza 1000 (photographs of unknown origin).

## A new car

1. Read page, licence and the names inside the file; look into its cabin (`fleetprobe.mjs`, `fleetrows.mjs`). The download goes through the fetch workflow and needs the owner's yes, each time.
2. Its entry in `sources/city/tools/tools/fleetlist.mjs` (real length, front, materials, repairs, colours, how often).
3. In the work folder `D:/Projects/_shibuya`: `bash tmp/conv.sh <id>` (full car, trial file), look with `fullview.mjs`, `fleetnear.mjs`; then `fleetlight.mjs <id>`, `fleetpack.mjs`, `fleetfile.mjs <id>`; `texcheck.mjs` (small pictures still say the same as the big ones).
4. `credits_traffic.mjs`, `npm run build`, `scripts/city-check.mjs`, `scripts/traffic-check.mjs`.

Other order for: lanes and signals `py/lanea.py`, then `py/lanec.py`, `py/laned.py`, `laneover.mjs`, `lanemarks.mjs` (arrows on the road); trains `trainart.mjs`, `trainconv.mjs` (once more with `SMALL=1` and with `LIGHT=1`), `trainlight.mjs`, `trainfile.mjs`; number plates `py/plates.py`.
The downloaded files (433 MB, two over GitHub's limit) are not in the repo; names, sizes and check sums are in `sources/city/README.md`, the files in `D:/Projects/_shibuya/cars/in`.
Heavy steps: `bash tmp/soft.sh <script>` (low priority, the owner's PC is used for games too).

## Checks

`fleetnear` (every kind in the game, close, 45 m, 95 m), `trafride` (a ride along), `hittest` (blows, by real keys), `flowtest` (city, garage, race, city), `fleetui` (setting, see-through, Photo Mode), `fleetphoto`, `trainphoto`, `trainshot`, `losetraf` (graphics card taken away), `trafhitch` (a kind coming in),
`trafcost`, `traincost`, `trafwhat`, `vscost` (against another version). Numbers: "Cars and trains" in `docs/performance.md`.

Results for v16.57: 32 minutes of traffic in the check, nobody touched, no red light, nobody stuck; every kind looked at from close by, the traffic as a whole by day, at sunset, at night and in rain; trains on all four tiers and in Photo Mode; a graphics reset gives the same picture; way back from a race.
Not checked: a real phone, a real controller, sounds by ear (cars and trains have no sound of their own yet).

Known, small: a teal dot on a door seam of the phone build of the train (seen from under a metre).
