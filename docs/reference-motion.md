# Reference motion: burnout, donut, drift (measured 2026-12-18)

The owner's message said reference videos and a game clip were attached, but no video reached this
session (the stored prompt holds text only, and no video file exists on C: or D:). Safest option taken:
measure freely licensed real footage from Wikimedia Commons instead. The videos are used only for
measuring. They are not in the repo and nothing from them ships in the game.

All tracking was done by Claude with its own scripts (OpenCV, numpy, scipy) in `D:\Projects\_burnout`
(outside the repo). Astra (Codex) was not called. Every number below was checked against overlays.

## Sources (Wikimedia Commons)

| Short name | Commons file | Author, licence | Car |
|---|---|---|---|
| Ragnotti | `File:Jean Ragnotti, 2010 Brno WSR.ogv` | Sevela.p, CC BY-SA 3.0 | Renault 5 Turbo (mid-engine, RWD) |
| Soweto | `File:Soweto spinning - clip.ogv` | designboom, CC BY 3.0 | BMW E30 (RWD) |
| Tarlton | `File:Tarlton-Burnout-001.ogv` | NJR ZA, CC BY-SA 3.0 | 1969 Camaro drag car (RWD) |
| Vyskov 46 | `File:Tuning-Motor-Party-2023-Vyškov-46.webm` | Hugo, CC BY-SA 4.0 | BMW E36 touring (RWD) |
| Aerial | `File:Drifting.webm` ("Drifting in Real World", Drift Mechaniks) | CC BY 3.0 | Nissan 180SX (RWD) |
| Looks only | `File:2023 TCR World Tour at El Pinar - Drifting exhibition Video 01.webm`, `File:Cars drifting around a race track at twilight and night as viewed from FPV drone.webm`, `File:Tarlton-Burnout-0002.ogv` | CC BY-SA 4.0 / CC BY 3.0 / CC BY-SA 3.0 | smoke colour, wet spray |

## Methods

- Frames were taken at the source rate (29.97 or 30 fps) with ffmpeg.
- Car boxes came from a YOLOX-s detector (Apache 2.0, run only for analysis, not shipped) running in OpenCV DNN.
- Camera pan came from ORB features and phase correlation on the background.
- Cardinal headings: frames where the car is seen exactly end-on or broadside were read by eye. Yaw rate comes from a straight-line fit through those times. The car's sideways position at those instants gives the rotation centre: x(W) - x(E) = 2 * distance ahead, x(N) - x(S) = 2 * distance inside.
- Aerial clip:
  - The ground plane comes from the painted parking grid. The stall width is 2.74 m (9 ft); 2.60 and 2.90 m were also run.
  - Focal length came from the vanishing point of the stall lines and the light poles: 1500 px, with 1300 and 1700 px also run.
  - Frame-to-frame homographies use SIFT plus RANSAC, chained through keyframes. The projected parking lines stay on the paint in every frame.
  - The car is fitted per frame with a three-box car silhouette (IoU 0.70-0.91), which gives position and heading.
- Fixed low camera (Vyskov): a pinhole ground model. Scale comes from the drum, the horizon from the scene, and the focal length was varied from 1050 to 1450 px.
- Error ranges below come from those variants, not from statistics.

## Burnout (standing, front wheels held)

Tarlton, broadside fixed camera, wheelbase 2.74 m = 54 px.

| Quantity | Value | Where |
|---|---|---|
| Car held in place | 0.0 to 8.6 s (clip starts mid-burnout), creep 0.2 m at 3.2-4.0 s | front wheel track |
| Rear wheel | rim blurred (spinning) from about 5 s | frames 150-200 |
| Thin low haze behind the tyre | from 0 s | 0.5 s still |
| Heavy smoke onset | 6.3-6.5 s | rear tyre close-ups |
| Cloud as tall as the car (about 1.3 m) and about 3 m behind | 7.6 s | 7.6 s still |
| Smoke colour | white to light grey, bluish in shade, never beige | all |
| Smoke source | rear (driven) tyre only, rolls back and up | 6.5-9.2 s |
| Roll-out (brakes released) | starts 8.6 s; 0.6 m at 9.0 s, 1.3 m at 9.5 s, about 3 m/s^2, about 10 km/h at 9.5 s | wheel minus background shift |
| Cloud after the car leaves | white fraction of lower frame 0.06 to 0.50 by 11 s | smoke mask |

Game targets: the car stays put while the driven wheels spin, and the engine sits on the limiter. Smoke
builds over about 1 s and comes from the driven tyres only. Releasing the brake lets the car pull away
while the wheels still spin.

## Donut (RWD)

Ragnotti, counterclockwise donut around the cameraman, 0-11 s. Car 3.66 m long, wheelbase 2.43 m,
centre of mass about 1.46 m behind the front axle. Scale 87.9 px/m from the broadside box.

| Quantity | Value | Where |
|---|---|---|
| Headings (N = rear view, W = left side, S = front, E = right side) | N 0.1, 4.5, 8.7 s; W 1.05, 5.45, 9.55 s; S 2.45, 6.65 s; E 3.55, 7.55 s | cardinal frames |
| Yaw rate | 82.4 deg/s = 1.44 rad/s (one turn in 4.3 s), steady | fit through 10 cardinals |
| Centre-of-mass path radius | 3.48 m (fit rms 0.36 m) | lateral sinusoid, 0-7 s |
| Centre-of-mass speed | 5.0 m/s (18 km/h) | radius x yaw rate |
| Slip angle at the centre of mass | 55 deg (+-10): the velocity points 55 deg outward of the nose | rotation-centre geometry |
| Rotation centre | 2.8 m ahead of the centre of mass (about 1.3 m ahead of the front axle) and 1.75-2.5 m to the inside | x(W)-x(E), x(N)-x(S) |
| Front axle path | radius about 2.4 m, 3.5 m/s | geometry |
| Rear axle path | radius about 4.3 m, 6.1 m/s | geometry |
| Marks and smoke | black circular tyre marks, thick grey-white smoke from the rear tyres | stills |

Soweto (BMW E30, clockwise, handheld zoom): yaw rate 1.6-1.9 rad/s (quarter turns 0.25-1.1 s,
8.9-11.3 s). The car turns about a point near the inner door, and its centre moves at walking pace.
Only the yaw rate is usable because the camera is too unstable.

Game targets:
- RWD donut: yaw rate 1.4-1.9 rad/s.
- The car's centre circles at radius 3-4 m and speed 4-6 m/s.
- The nose stays near a pivot just ahead of and inside the front axle.
- It must not spin around its own centre at 0 km/h.

## Drift hold

Aerial, Nissan 180SX, left-hand drift 76.5-79.2 s (between cuts at 76.37 and 79.70 s). Overlay check:
`sheets/aer_fit.jpg` in the work folder.

| Quantity | Nominal (f 1500, stall 2.74 m) | Range over variants |
|---|---|---|
| Speed | 12.4 m/s (45 km/h) | 11.4-13.4 m/s |
| Drift angle (slip at centre) | 35 deg mean | 26-49 deg frame to frame |
| Yaw rate | 34 deg/s = 0.60 rad/s | 32-34 deg/s |
| Course turn rate | 35 deg/s | 33-38 deg/s |
| Path radius | 20 m | 17-23.5 m |
| Steady? | yes: yaw rate = course turn rate, angle flat at 30-40 deg for 2.7 s | |
| Last 0.3 s | angle grows to 55-60 deg (car rotating further) | 79.4-79.6 s |
| Smoke | long white trail from the rear tyres, lying on the ground behind the car | stills |

Vyskov 46 (BMW E36, clockwise drift around a drum, fixed camera, 29.4-32.5 s):

| Time | View | Speed | Drift angle |
|---|---|---|---|
| 29.40 s | front | 7.5-10.2 m/s | 9-13 deg |
| 30.47 s | left side | 4.0-4.7 m/s | 43-52 deg |
| 31.65 s | rear | about 3.9 m/s | 100-104 deg |

The yaw rate from quarter turns (1.07, 1.18, 0.85 s) is about 1.4 rad/s. This tight drift is not
steady: the angle goes from about 10 to about 100 deg in one lap.

## Drift entry and exit

Not measured. The aerial clip starts with the car already sideways, and the other clips have no clear
entry or exit in view. The game keeps its familiar entry (gas + brake = handbrake kick). Exit: the angle
falls back as grip returns. In the game this takes about 0.5-1 s, a design value, not measured.

## Sideways grip while sliding (derived, 2026-12-18)

Both steady references give the sideways acceleration a sliding car pulls: drift 12.4 m/s on 20 m = 7.7 m/s^2
(0.78 g), donut 1.44 rad/s on 3.48 m = 7.2 m/s^2 (0.73 g). The first slide model reached only 0.65 g and 0.53 g,
so its sliding grip was raised to match (peak grip x1.1, sliding share +0.13 on fresh road). A tyre that spins on
the spot keeps a lower share (0.62 dry, 0.55 wet), as it sits on its own molten rubber: this keeps every car in
place in a standing burnout. Checked with the model's own steady-state solver and through simulate().

## Game against reference (v16.33)

Game numbers come from the game's `simulate()` at 120 Hz (the code the browser runs), BMW G82 M4, assist on.
Overlays: `docs/img/burnout.png`, `docs/img/donut.png`, `docs/img/drift.png` (scripts and full-size output in
`D:\Projects\_burnout\tools\overlays.py` and `out/overlays`).

| Donut | Reference | Game now | Game before |
|---|---|---|---|
| Yaw rate | 1.44 rad/s | 1.38 | 1.70 (on the spot) |
| Centre-of-mass radius | 3.48 m | 3.40 | 0 |
| Centre-of-mass speed | 5.0 m/s | 4.7 | 0 |
| Slip angle | 55 deg | 55 | - |
| Front / rear axle radius | 2.4 / 4.3 m | 2.42 / 4.68 | 1.36 / 1.47 |
| Rotation centre ahead / inside | 2.8 / 1.75-2.5 m | 2.8 / 1.96 | 0 / 0 |

| Drift (entered at 45 km/h) | Reference | Game now | Game before |
|---|---|---|---|
| Speed | 12.4 m/s | 13.6 | 10.5 |
| Drift angle | 35 deg (26-49) | 35 (33-36) | 51 (47-52) |
| Yaw rate | 34 deg/s | 34 | 51 |
| Course turn rate | 35 deg/s | 33 | 52 |
| Path radius | 20 m | 23 | 11 |

| Burnout | Reference | Game now | Game before |
|---|---|---|---|
| Held while the wheels spin | 8.6 s, 0.2 m creep | 0.02 m in 5 s (all 34 cars: 0.02-0.09 m) | held (no wheel physics) |
| Pulled away after release | 0.6 m at 0.4 s, 1.3 m at 0.9 s | 0.26 m, 1.44 m | 0.89 m, 4.41 m |

Where the game is still off (honest):
- Donut: 4-6 % slower than the reference (yaw rate 1.38 against 1.44); the rear axle circle is 0.4 m wider.
- Drift: 10 % faster and its circle 15 % wider (23 m against 20 m) when entered at 45 km/h, because the drift keeps
  its entry speed and the model's sliding grip sits a little under the reference. Angle and yaw rate match.
- Burnout pull-away is slower than the reference in the first 0.4 s (the tyres leave their molten patch first),
  then the same by 0.9 s.
- Grippy cars (formula cars, Bugattis, Ferrari 499P) drift at 23-27 deg and let the speed rise to keep the slide
  going; drift-happy cars (M4, Mustang, Viper) hold 34-36 deg at their entry speed.
- The drift entry and exit were not measured (no footage shows them), so they are design values.

## Wet road (looks only)

FPV drone clip at dusk, wet track (frames at 43.5-48.5 s):
- Cars drift with no white smoke at all.
- There is only a faint, low spray at the rear tyres.
- No tyre marks are visible.
