# Tools that made the city's look (v16.50) and its traffic (v16.57)

Copy of the scripts from the work folder `D:/Projects/_shibuya` on the owner's PC, so nothing lives in one place only. How and in which order: `docs/city-look.md`, "Bake again"; cars, lanes and trains: `docs/city-traffic.md`, "A new car". The first line of each script says what it does.
Not part of the published game. Our own code, no copied parts.

- `tools/` bakes, picture tools and tests; `tmp/` a few checks that the order of work names; `py/` map work (Python 3, Shapely 2); `bake/` the modules of the walls and rooms (three.js pages that the bakers open);
  `signs/`, `land/` the drawing pages of the sign and ground pictures; `osm/ring.json.gz` the houses around the zone, from OpenStreetMap (ODbL; unpack to `osm/ring.json`).
- Paths point to `D:/Projects/_shibuya`, `D:/Projects/_lod-tools` and `D:/Projects/_tokyo`. Change them at the top of the scripts on another machine.
- Node 22 or newer. Libraries in `_lod-tools`: `@gltf-transform/core`, `extensions`, `functions` 4.5, `draco3dgltf`, `meshoptimizer` 1.3, `ktx2-encoder` 0.6, `sharp` 0.35, `playwright-core` 1.66 (Edge on the real graphics card).
  `watlas` 1.0 in `npm/`. For the rooms, in `pt/`: `three` 0.170, `three-gpu-pathtracer` 0.0.23, `three-mesh-bvh` 0.7.8, `esbuild`.
- Inputs that are not here because of their size, all free to fetch again: photo materials of ambientCG (CC0, list in `tools/cc0.mjs`), models and skies of Poly Haven (CC0, lists in `tools/ph.mjs`, `tools/skyget.mjs`),
  fonts under the SIL OFL (list in `tools/fonts.mjs`, only pictures of the letters ship), Sketchfab models (`sources/city/*.glb`, in this repo; the cars and trains only by name and check sum, `sources/city/README.md`), and the map before this work
  (`git show checkpoint-v16.49:dist/zone/zone.json` as `base/zone_v1649.json`; street shapes `paint_in.pkl` from the older tools in `D:/Projects/_tokyo`).
