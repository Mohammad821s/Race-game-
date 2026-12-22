# The city, rebuilt in look (branch `shibuya-next`)

Owner's order, 2026-12-22: check the whole open world, rebuild its look from the start with better textures and real models, "totally different".
The map stays. Night was fine; day and sunset must become just as good, and every weather. The camera must not pass through buildings and objects,
in the city and on the race tracks.

## How the town is made now

| Part | File | What it does |
| --- | --- | --- |
| Buildings | `dist/zone/building.js` | One building from its outline: shops of 5.4 m, storeys, roofs, signs, canopies, blades. 48 wall pictures, five kinds of district |
| Walls | `dist/zone/walls.js` | Depth in the wall (relief), rooms behind the glass, the sun falling into frames and balconies, the mirror in the glass, signs, the still sun shadow |
| Light | `dist/zone/light.js` | One picture in space (4 m, 20 heights): how much sky a place sees and from where, the sun coming back from walls and street, at night the light of 39,000 signs and lamps. Read by walls, ground, road, props, trees and cars |
| Ground | `dist/zone/land.js` | Pavements laid along their street (map in `foot.webp`), tar, kerbs, paint, lids; the road shares the mirror, rain and wakes of the race road |
| Signs | `dist/zone/signs.js` | Where each sign lies in the picture `signs*.ktx2` |
| Marks | `dist/zone/marks.json` | 5,201 lids, grates, cracks, arrows and letters on the ground |
| Skies | `sky_day*.webp`, `sky_eve*.webp` | Own skies of the city; the sun stands where it stands over Shibuya |
| Look | `LOOKS.tokyo`, `tokyoEve`, `tokyoNight` in `dist/look.js` | Sun, air, grading; `cityEye` in `tokyo.js` opens the eye in dark lanes |

Tools and shots are outside the repo in `D:/Projects/_shibuya` (`tools/`): `facade.mjs`, `rooms.mjs`, `lit.mjs`, `pack.mjs` (walls), `signs.mjs`, `packsign.mjs`,
`landdraw.mjs`, `landpack.mjs` (ground), `pavemap.mjs` (paving map, marks), `light.mjs` (light; `light.mjs neon` after a change of signs), `sky.mjs`, `buildtest.mjs`
(builds the town in Node, looks for faults in numbers), `shoot.mjs` (pictures of fixed places in any light).

After a change in `building.js`: `node buildtest.mjs`, then `node light.mjs neon` and copy `light/light_n.webp` to `dist/zone/`.
After a change of the map: `node light.mjs` (38 s), `node pavemap.mjs`, copy the pictures.
