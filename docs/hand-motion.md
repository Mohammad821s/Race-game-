# Hand motion on the steering wheel (measured 2026-12-18)

How the drivers' hands move on the wheel since v16.34, and where each number comes from.
Code: `dist/drivers.js` ("hands that steer"). Check: `node hands.mjs`. The crash lunge of the camera is at the end.

## Sources

The owner sent three videos for measuring. They are **not in the repo** and nothing from them ships: only the numbers
below and the four tables in `docs/hand-motion/*.csv` (one row per picture) come from them.

| Clip | What it shows | Used for |
|---|---|---|
| Drift onboard (640x360, 25 pictures a second, 152 s) | Right-hand-drive drift car, camera behind the driver, both gloves and the whole wheel in view | All tracking |
| Spa lap, parts 1 and 2 (492x360, hands in a small inset about 110x100 px) | A fast lap, normal racing corners | Coarse timing only, by eye. No fingers tracked |

Written sources asked for by the owner:

| Source | Read? | What it says |
|---|---|---|
| formula1-dictionary.net/steering_tech.html | Read in full | 9 and 3; keep both hands fixed on the wheel and do not let it slide through the fingers on a track; an emergency lane change takes just over a second with fixed hands; before a very tight corner one hand is moved ahead ("Fangio shuffle") |
| driverseddirect.com | **Not readable** (403). Search snippets only | Hand over hand for tight low-speed turns, push-pull otherwise |
| practicalmotoring.com.au, parts 1 and 2 | **Not readable** (timeout). Search snippets only | Fixed hands up to about 90 degrees of wheel; beyond that the lower hand lets the rim slide and takes a new hold; strokes of about 90 to 120 degrees |
| paddocklink hand-position guide | **Not readable** (login wall). Search snippets only | 9 and 3; pre-position to about 8 and 2 before a hairpin; never both hands off |

What agrees between footage and text: **shuffle (push-pull)** keeps each hand on its own side with short strokes and
is for road driving; **hand over hand** crosses the arms with strokes of 90 to 120 degrees and is for tight low-speed
turns; racing drivers do neither in normal corners, they keep both hands fixed and turn the wheel up to about 90
degrees (tolerable to 110 or 120). A new hold is taken only when the turn is longer than the arms allow.

## Method

1. Own work first: frames with ffmpeg, a median picture of the clip, the rim's ellipse fitted to 17 hand-picked rim
   points, every frame straightened so the rim is a circle (512x512, rim radius 150 px, 12 o'clock up), contact
   sheets, and four manoeuvres picked by eye (the shortest clip that holds each one).
2. Tracking of hand joints and wheel angle per picture by Astra (Codex, `gpt-6.3-astra`): **4 calls, one per
   manoeuvre**, each with a written brief and the exact CSV columns. Nothing else was given to Codex.
3. Every table was drawn back onto its frames (own overlay script) and looked at. Kept: wheel angle, rim angle of
   each hand, grip state. Used with care: lift and radial offset (estimates from a 2D picture). Marked as uncertain and
   not used for numbers: the frames listed per clip below.

Angles are clockwise from 12 o'clock as the driver sees the wheel. Wheel angle: clockwise positive (steering right).
Wheel speeds are from one picture to the next (0.04 s); over two pictures they are 5 to 13 % lower.

![The four tracks](hand-motion/tracks.png)

## What the footage shows

| Clip (pictures) | Wheel | Hands |
|---|---|---|
| A (440-500) | -73 to +60 degrees (133) and back, up to 475 deg/s | Both hold all the way. In the wheel's own frame they do not move: left at about 10 o'clock, right at 3 |
| B (502-545) | +150 to -65 (215, anticlockwise), up to 650 deg/s, then back to +14 | Left leaves for the handbrake. The right hand alone is carried 219 degrees over the top, from 2 to 7 o'clock. When the wheel reverses it lets go (2 pictures), is in the air 0.20 to 0.24 s, goes straight across the wheel's face (radial offset down to -0.54 rim radii), about 0.3 rim radii clear of the rim half way, lands sliding for one picture at 2 o'clock and closes: back on its usual grip |
| C (556-600) | +10 to -145 in 0.48 s (550 deg/s), back in 0.64 s | Right hand only. It never leaves the wheel: the palm stays on, the rim slips about 46 degrees under it on the throw and slides back through on the return, then it closes at 2 o'clock |
| D (648-692) | +36 to -166 (202), then to +81 (247), up to 575 deg/s | Both hands follow with no new hold: the right over the top to 11 o'clock, the left down to 5 or 6 o'clock |

Uncertain pictures (hub hidden or blurred, numbers not used): B 505-515 and 518-530 for the wheel angle; C 562-563,
576-578; D 652-656, 682-689, the right hand hidden from 689, and the left hand's grip at the bottom (666-681), which may
be loose. In B the long carry over the top looks like an open palm on the rim although the table says gripping.

Spa lap, by eye only: the hands stay fixed in every normal corner (Les Combes: turn in about 0.4 s, hold 2.2 s, unwind
0.4 s). Once, before the tightest corner, the near hand seems to be put lower on the rim 1 to 3 s early.

## What the game does with it

| Measured | In `drivers.js` |
|---|---|
| The wheel turns 170 degrees each way at most on the drift car | Visible wheel: 180 degrees each way below 29 km/h (`WIDE`), 80 at speed (`SWIFT`). In a burnout, donut or drift the wheel shows the real front wheels, counter-steer included. Before: 70 always |
| Peak wheel speed 650 deg/s | The visible wheel never turns faster (`SPIN`) |
| Hands hold through 133 to 247 degrees, one over the top, one to the bottom | A hand is carried by the rim over its own arc: from the bottom, up its side, over the top to 55 degrees past 12 (`DOWN`, `OVER`). Each driver's arc is cut short where the arm would straighten or the fist would come nearer the legs than it did before (`reach()`) |
| A thrown wheel is not let go of; the rim slides through | At the end of its arc the hand stays and the rim slides under it, fingers half open (`SLIDE`). Above 300 deg/s no hand leaves the wheel (`FAST`) |
| New hold: 0.20 to 0.24 s for 140 degrees of rim, straight across, 0.3 radii clear, slides on, back on the usual grip | A new hold takes 0.10 s plus 0.065 s per rim radius crossed (0.22 s for 140 degrees), in a straight line across the face, lifted 0.06 plus 0.16 radii per radius crossed (0.36 at 140 degrees), onto the wheel's own grip when that is in reach (`HOP`, `RUN`, `CLEAR`). Fingers open in 0.06 s and close in 0.08 s |
| Never both hands off (text, and true in every clip where two hands steer) | One hand at a time, and only while the other holds. Checked: 0 frames with both off |
| Fixed hands up to about 90 degrees, new hold beyond (text) | A turn that would leave a hand more than 60 degrees from where it rests takes a new hold on the way (`FAR`) |
| Hands go back to 9 and 3 | After 0.12 s of a still wheel each hand returns to the wheel's grip, the crossed arm first; within 20 degrees it shuffles along the rim instead of lifting |

Own rules, not measured: two hands stay 50 degrees apart, and a hand never lands beyond the other one on the upper
half of the wheel (crossed forearms would pass through each other); a hand whose way crosses the other forearm goes
over it, higher and 30 % slower. Finger bones exist only on the woman's model, so the man's hand opens only by lifting.

Round wheels only (rim radius 17 cm or more: the road cars). Yokes and formula wheels (Bolide, Vision GT, Tomahawk,
Mission R, V12 Vision, 499P, the formula cars) keep both hands on their grips and 70 degrees of lock, as before.
Setting: Settings, Driving, "Hand motion" (`rushHands`). Off is the behaviour of v16.33.

## What does not match yet

- The wheel in the game follows the steering input, which a key moves from lock to lock in about a third of a second.
  Real drivers are slower into a hairpin, so the hands work harder here than in the footage.
- The left hand going to the handbrake (clip B) is not shown.
- Pre-positioning a hand before a corner (Fangio shuffle, Spa) is not done: the game does not know the next corner.
- Wrist rotation. In the footage the hand does not turn rigidly with the rim: while the rim carries a hand 133 to 150 degrees (clip A) the
  direction the hand points changes only 35 to 70 degrees, and 44 to 87 degrees over about 250 degrees of rim in clip D. The wrist and
  forearm take up the rest. In the game the hand turns with the rim one to one, so the wrist bends more than a real one (up to 108 degrees
  in one car at the end of an arc), and wrist bend is not limited. Measured from soft 2D pictures: a trend, not a fine number.
- No footage of a road car with a slow rack (two or more turns lock to lock): only the drift car and the lap.

## Checks (`node hands.mjs`, 2026-12-18)

- Hands fixed (setting off, and every yoke): 102 car, wheel and driver combinations at -70 to +70 degrees, bone length
  change 0.000 %, fist to grip 0.0 mm, 4.0 to 4.3 microseconds per driver per frame.
- Hand motion: the 58 round-wheel combinations, each through a slow lock to lock, key flicks standing and at 180 km/h, a
  slide with counter-steer, and 40 s of random steering (285 360 frames, 3 564 new holds). Bone length change 0.000 %,
  fist to its hold 0.0 mm whenever the hand is on the rim, no wrist or elbow moves more than 10 cm in a frame, forearms
  stay 45 mm apart and 10 cm from the spine, nothing passes through the wheel's plane, both hands off the rim in 0
  frames, hands back on the grips at the end. 3.8 microseconds per driver per frame while the wheel turns.

## Impact camera

`dist/impact.js`, check `node impact.mjs`. No footage: built from the owner's formula, offset = -k x (velocity change
of the car in the hit, in the car's frame), on a damped spring (2.2 Hz, damping 0.55, back in about half a second).
It reads the car and never writes to it. A hit is what the physics already marks (`hit`); braking, a touch under
1.2 m/s and a car put back on the road move nothing. Travel: 12 cm forwards, 5 back, 6 sideways at most, and in the
Cockpit never more than a quarter of the way from the eyes to that car's steering wheel. Immersive moves the camera
up to 0.84 m towards the car and 0.3 m sideways, Normal 0.36 m and 0.12 m. Setting: Settings, Driving, "Impact
camera" Off / Low / Medium / High (`rushImpact`); it starts Off for players who asked their device for less motion
or turned "Shake and screen break" off.
