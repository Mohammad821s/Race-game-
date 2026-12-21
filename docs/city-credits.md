# City mode: street furniture models

The file each one was made from, exactly as downloaded, is in `sources/city/` of this repo (not part of the published game). `node scripts/city-check.mjs` fails when a model in `dist/zone` has no source file, no row here or no line in `dist/credits.html`.

Every model below is used in the Tokyo zone (`dist/zone/tk_*.glb`, packed by `sfbake.mjs`). All were resized to real size, given a second level of detail and repacked with base colour pictures only (KTX2).

| In the game | File in `dist/zone` | Source file in `sources/city` | Model | Author | Licence | Link | Changes |
|---|---|---|---|---|---|---|---|
| traffic signal | `tk_signal.glb` | `jp-signal.glb` | Japanese Traffic Light | AFX/CGMotion 3DModel Maker | CC BY 4.0 | https://sketchfab.com/3d-models/none-3e35c76a6ee24d759e39edc2f90677e1 | simplified, two levels of detail |
| street lamp | `tk_lamp.glb` | `street-lights.glb` | Various Low-Poly Street Lights | KMB3D | CC BY 4.0 | https://sketchfab.com/3d-models/none-1173b0c4d9b0400bbeaafbee0e94ca59 | one lamp of the set, scaled to 8.5 m, simplified |
| utility pole with wires | `tk_pole.glb` | `jp-pole.glb` | Japanese Electric Pole | LiliumLetifer | CC BY 4.0 | https://sketchfab.com/3d-models/none-f3dc37ced5d548ef98c7ee8bd2ad5491 | simplified from 83,548 to 3,798 triangles |
| vending machine | `tk_vend_a.glb` | `vend-a.glb` | Japan Vending Machine Soft Drink | ditovirnantio | CC BY 4.0 | https://sketchfab.com/3d-models/none-431394ee886141349e187fb8dcc2307a | depth widened; brand names and product labels blurred out of the picture |
| vending machine | `tk_vend_b.glb` | `vend-d.glb` | Vending machine | enoki369 | CC BY 4.0 | https://sketchfab.com/3d-models/none-0d7192a5eb9340138bb520452df68360 | scaled |
| road-closed block | `tk_block.glb` | `jp-noentry.glb` | Japanese Do Not Enter Sign | Hiushiko | CC BY 4.0 | https://sketchfab.com/3d-models/none-71b6ac81978248c781c4fac7aa7b0bdf | scaled to 1 m |
| bench | `tk_bench.glb` | `bench.glb` | Bench Wooden 01 | randombug | CC BY 4.0 | https://sketchfab.com/3d-models/none-1400c9340d5049589deb43601462ac55 | scaled |
| bollard | `tk_bollard.glb` | `bollard.glb` | Street Bollard | Faheem Yusuf | CC BY 4.0 | https://sketchfab.com/3d-models/none-9b9db79ae21c4e118423efae658e7fb7 | scaled to 0.9 m, simplified |
| road signs | `tk_sign_a.glb`, `tk_sign_b.glb` | `jp-signs.glb` | Japanese Traffic Signs | Hiushiko | CC BY 4.0 | https://sketchfab.com/3d-models/none-60fe7ba6f092458a8cfb8ddae14c67ad | two signs of the set, simplified |
| guard rail | `tk_guard.glb` | `guardrail-jp.glb` | SM Guardrail 01T | gansaibow | CC BY 4.0 | https://sketchfab.com/3d-models/none-340565d651004a5da9180c50d021def7 | scaled to 0.95 m, plain white, simplified for the distance |
| waste bin | `tk_bin.glb` | `bin-jp.glb` | SM Convenience Trash Burn | gansaibow | CC BY 4.0 | https://sketchfab.com/3d-models/none-63aaa841d2f3414eb829fa9289307e47 | scaled to 1 m |
| bus stop | `tk_shelter.glb` | `shelter.glb` | Bus stop | FF_Stone | CC BY 4.0 | https://sketchfab.com/3d-models/none-4b266ddcf6054f288e20ea4f53f4f47a | scaled to 2.5 m, one picture for wood and steel, simplified |
| subway entrance | `tk_metro.glb` | `metro-glass.glb` | Subway Entrance [Street Assets Vol. 01] | Alt | CC BY 4.0 | https://sketchfab.com/3d-models/none-35c02eee93ea4a2f80af8acb84351d8c | only the part above the ground, without the ticket machine, bollards and pavement; station name and logo replaced by a neutral sign |

## Fetched, not used in the game

On the public branch `inbox` since 2026-12-21 beside the four above that are used. Licence read again from the Sketchfab API on 2026-12-21.

| what | title | author | licence | link |
|---|---|---|---|---|
| subway entrance, small | Small Subway Entrance | Captain | CC BY 4.0 | https://sketchfab.com/3d-models/small-subway-entrance-13ac84e382a046de9ccf066c57d5c6e0 |
| subway canopy | Downtown Berkeley BART | fuglee | CC BY 4.0 | https://sketchfab.com/3d-models/downtown-berkeley-bart-a7a9f13c75314c2d8b8b2a55bdc18614 |

## Tokyo screen artwork

Original fictional campaigns generated with OpenAI ImageGen on 2026-12-22 with owner approval. Shared 3 by 4 atlas in anime.0.ktx2 and anime_s.0.ktx2, 1536 by 1024 and 768 by 512. No reference imagery used.

| Row | Left | Centre | Right |
|---|---|---|---|
| 1 | 星音 | 朝カフェ | 夜空便 |
| 2 | 風の茶 | 夢色 | 夏の波 |
| 3 | 月旅行 | 麺日和 | 光速 |
| 4 | 春の歌 | 街風 | 花火 |

In-game screens sample the same compressed atlas. The local packing tool is D:/Projects/_tokyo/tools/ads.mjs using Basis ETC1S. The generated source PNG remains in the local ImageGen output directory, file exec-bbecde0c-7097-4eac-893c-7ec0f107fc7e.png.
