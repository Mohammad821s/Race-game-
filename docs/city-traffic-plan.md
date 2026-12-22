# Plan: civilian traffic and pedestrians in the Tokyo zone (design only, no code)

Status 2026-12-22: **the traffic is built (v16.57), read `docs/city-traffic.md`; this is the older plan.** The owner changed two answers of section 6: real makes instead of generic models, and a definite number of cars instead of one that follows the frame time.
**Pedestrians and drivers: nothing until he brings his own idea for them (his words, 2026-12-22).**
Left out of everything below: the expressway over Route 246 (second level, to look at only). It has no lanes, no graph, no walk line; its columns are obstacles in `collide.png`.
Numbers marked (measured) come from the current map data or the phone-profile test; the rest are targets to be proven.

## 1. What the data we have is enough for, and what is missing

| Need | We have (measured) | Enough? | Missing, and how it would be made |
|---|---|---|---|
| Road graph | 491 nodes, 653 edges, 32.6 km, one connected piece, no dead end without a barrier; one-way flag on every edge | yes | nothing |
| Lanes | lane count on every road (60.6 km of lanes); 398 of 446 roads from the map's own tag, 48 worked out | for driving along a road | **lane centre lines and lane-to-lane links through junctions**: made in the bake from count, width and side of travel, then checked by a bot in every lane |
| Turn rules | turn arrows on only 11 map ways | no | default rule: left lane goes left or straight, right lane goes right or straight; our own painted arrows are read back where there are some |
| Speed | speed limit on 89 map ways | partly | default by class: 50 main, 40 side, 30 lanes |
| Signals | 130 signal heads in 48 groups, with place and direction; stop lines are baked | places only | **timing does not exist in the map.** Made: one fixed plan per group, two phases with yellow and all-red, neighbouring groups on a main road offset. Heads must learn which phase they belong to |
| Pavements | mapped pavement lines 15.9 km and crossings 2.2 km (whole map cut-out); of these 18 km together the largest joined piece holds 12.7 km, the rest lies in 20 loose pieces | for the centre | **side streets have no pavement line** (328 of 373 main and side streets carry no pavement tag). Made: walk lines from the pavement area we already draw, 1 m in from the kerb and clear of poles, rails and shelters |
| Crossings | 143 painted crossings with place, width and direction | yes for paint | **link crossing to pavement line and to signal group**; crossings without a signal: people wait for a gap |
| Obstacles | `collide.png` (half-metre distance to anything solid), heights | yes | nothing |

So: roads are ready, junction lanes, signal timing and side-street walk lines must be baked first. That bake is step 1 and shows nothing in the game.

## 2. Traffic

- **Left-hand driving** on lane lines from the bake. A car knows its lane, its distance along it and its speed; it is moved along the
  line, no physics.
- **Following distance:** each car looks only at the next car in its lane (sorted per lane): safe gap 2 m + 1.5 s, gentle braking. The
  player counts as a car in whichever lane they stand in, so traffic stops behind them.
- **Signals and junctions:** stop at the stop line on red and yellow; right turns wait for a gap. A junction that has not cleared in 20 s
  lets one car through, so nothing locks up.
- **Density by tier** (cars alive around the player; they appear and leave out of sight, at least 120 m away or round a corner):
  **on by default at low density on every tier, Performance too** (owner): Performance 10, Balanced 18, High 35, Ultra 50 are the most, the start is half of that.
  **Adaptive:** when the frame time stays above the budget of section 4, the number of cars drops by itself, out of sight; it comes back slowly. A setting turns traffic off.
- **Models** (owner): only generic, unbranded cars, no logos or badges, CC0 or CC BY: Japanese taxi without a company name, kei car, van, small saloon; perhaps a light truck and a city bus. Two levels: about 1,500 and 250 triangles, one shared picture sheet, paint colour per car. Drawn as instances.
- **Touching one:** only then does that car get a body in our physics (4 at most at once); it is pushed, stops, puts its hazard lights on and leaves
  after the player has gone. No damage model.
- First look at Sketchfab (search only, nothing downloaded, licences to be read one by one): "Low-Poly Cars" (Troublesome., 2,814 faces),
  "Lowpoly car pack" (scailman, 4,774), "Free Pack - Car" (PolyOne Studio, 5,545), "Generic 80s european car" (Henry VIII, 1,596), "Isuzu Erga Mio bus"
  (own.guest, 3,434) and "1984 Suzuki Kei Truck" (untitled.vvti, 7,897). The last two are real makes: left out (owner: generic models only).

## 3. Pedestrians

- They walk the baked pavement lines, cross only on crossings and only when their phase is green, and finish crossing if it changes.
  At a crossing without a signal they wait for a gap of 4 s.
- **Not collidable at first** (owner): they step back or wait when a car comes, and traffic brakes for them. No ragdoll, no injury, no score.
- **Hard cap by tier:** Performance 12 (can be off), Balanced 30, High 80, Ultra 150; most of them near the Scramble.
- **Models:** 4 to 6 ready-made animated Sketchfab characters, CC0 or CC BY, no known figures, no AI-made ones. Walk and idle only.
- **Drawing:** the walk is baked into a small texture (about 24 poses) and played on the graphics chip, so a hundred people are one draw call per
  model and cost no bone work in script. Two levels: about 1,200 and 200 triangles; gone beyond 90 m (45 m on Performance).
- First look: "Business Man - Low Polygon game character" (manoeldarochadeoliveir, 4,574 faces, 25 animations), "casual male-architectural Updated"
  (same author, 4,460, 18 animations), "Low Detail Animated Crowd" (Shahriar Shahrabi, 10,254), "Low-poly Girl" and "Low-poly Man" (Razvan Savescu, 2,046 and 2,544).
  Weak point: few free, neutral, animated women and older people; the crowd may need clothes in several colours to look varied.

## 4. Budget

Phone profile today (844x390, CPU 6x slower, Performance; measured): 151 to 183 draw calls, 354 to 437 thousand triangles, median frame 11.1 to
12.8 ms. 10 % of that is **1.1 to 1.3 ms for everything together**.

| Most that may be added | Draw calls | Triangles | Script per frame (CPU 6x slower) | Memory |
|---|---|---|---|---|
| Performance: traffic | 8 | 15,000 | 0.5 ms | 3 MB |
| Performance: pedestrians | 4 | 6,000 | 0.3 ms | 2 MB |
| Balanced: both | 18 | 60,000 | 1.0 ms | 8 MB |
| High: both | 28 | 180,000 | 1.5 ms | 16 MB |
| Ultra: both | 34 | 300,000 | 2.0 ms | 16 MB |

- Pass mark: with `perf.mjs` on the phone profile, before and after in the same sitting, four places, the median **and** the slow 5 % of frames may not rise by
  more than 10 % on Performance. If they do: fewer cars first, then no pedestrians on that tier. This is a PC imitating a phone; the
  owner's phone decides.
- Script stays low because only things within 250 m think, a third of them each frame, and far ones move in a straight line along their path.
- The road mirror leaves out pedestrians on every tier, and traffic on Performance and Balanced.

## 5. Order of work (each step ends with a report and waits)

1. Bake lanes, junction links, walk lines, signal groups and timing; checks: every lane reachable, no lane through a solid thing, a bot in every lane.
2. Signals change by themselves (lamps only).
3. Traffic with plain boxes: following, stopping, no deadlock in 30 minutes of simulated time.
4. The real car models, instanced; phone test.
5. Touching a car; then pedestrians the same way: boxes first, models after, phone test again.

## 6. Decided by the owner (2026-12-21)

1. Traffic is on by default at low density on every tier, Performance too, and adaptive: over the frame budget the density drops by itself. A setting turns it off.
2. Pedestrians are not collidable at first: they step back or wait, cars brake for them. No ragdoll, no injury.
3. Generic unbranded models only (Japanese taxis, kei cars, vans, small saloons), no logos or badges, CC0 or CC BY.
