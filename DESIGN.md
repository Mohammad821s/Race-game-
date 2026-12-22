# Baghdad Rush design system

One system for the garage and every window. Code: `dist/ui.css` (tokens, components, garage, windows),
`dist/hud.css` (race HUD, finish film), `dist/controls.js` (icon, field, segmented control, switch),
`dist/icons/ui.svg` (icons), `dist/bay.js` (the 3D terrace behind the garage).

## Idea

The player stands on a wet terrace across the water from the circuit. The car is the picture, the interface is the caption.
- The backdrop is the live game: track towers, palms, photo sky, the sun or the NASA moon. No painted image on WebGL, no AI images.
- Text sits on a dark side of the scene (a scrim), never in a box on top of the car.
- One red action per view. Everything else is neutral.
- The race HUD keeps its own voice (Rush font, acid yellow). Windows do not borrow it, the HUD does not borrow the window look.

## Tokens (`:root` in ui.css)

| Group | Values |
|---|---|
| Surface | `--night #080b14`, `--panel #10172aeb`, `--panel-solid #10172a`, `--raise #ffffff12`, `--raise-2 #ffffff21` |
| Line | `--line #ffffff24`, `--line-2 #ffffff4d` |
| Text | `--text #f6f3ec` (warm white), `--text-2 #c3cadb`, `--text-3 #97a2ba` (labels only, on a panel or scrim) |
| Accent | `--brand #ff3b45`, `--brand-2 #d61c30`, `--lamp #ffcf94` (prize money, top class), `--focus #8fe3ff` (focus ring only) |
| Space | 4, 8, 12, 16, 24, 32, 48 as `--s1` to `--s7` |
| Radius | control 7, card 11, window 18 |
| Touch target | `--hit` 44px, 50px on large monitors. A smaller drawing gets an invisible larger hit area |
| Motion | `--quick .12s`, `--move .26s`, `--out cubic-bezier(.16,1,.3,1)` |

## Type

| Role | Font | Size |
|---|---|---|
| Titles, car and track names | Barlow Condensed ExtraBold Italic (`--title`) | 26 to 40, car name up to 120 |
| Buttons, numbers, section heads | Barlow Condensed SemiBold (`--cond`) | 17, 21, 28, 40 |
| Labels, hints, sentences | Barlow Medium and Bold (`--body`) | 13, 15 |
| HUD only | Rush | see hud.css |
| Drift grades only | Racing Sans One | Stand-in for the 3D art, 21vmin, numbers in Barlow Condensed |

Scale `--t-xs` 13, `--t-s` 15, `--t-m` 17, `--t-l` 21, `--t-xl` 28, `--t-2xl` 40. Phones held sideways use a smaller set,
monitors of 1600x850 and up a larger one. Change the tokens, not single rules.
Sentence case. Numbers that change use tabular figures. Short plain words, a hint only when the label is not enough.

## Components

- **Window** `.win`: `.win-head` (title, close), `.win-body` (the only part that scrolls), `.win-foot` (one primary button at the end).
  Always in the centre of the screen, desktop and phone. `.wide` for settings, race setup and the car list. The briefing is the same window.
- **Start notice** `.notice` (`startup.js`): the one window in two languages, Arabic first. It says what is wrong, what to do, and has a button that copies the link.
- **Button**: neutral by default, `.primary` is red and appears once per view, `.icon` is square. Only Start race is slanted.
- **Segmented control** `.seg`: one of two to five. Selected is warm white with dark text (`aria-pressed`).
- **Switch** `.switch`: on or off, `role="switch"` and `aria-checked`. On is red.
- **Slider**: filled part follows `--at`, set from JS.
- **Stepper** `.stepper`: opponents and drivers.
- **Field** `.field`: label and hint on the left, control on the right, wraps under the label on a phone.
- **Swatch** `.chips button`: painted by `paints.swatch()`, grouped by finish. A ring marks the selected one.
- **Rail** `.rail`: settings sections on the left, icon tabs on top on a phone.
- **Ring** `.ring`: loading. A real share where it is known, a slow sweep where it is not. It stands exactly where the missing thing will appear,
  and nothing that is already loaded leaves the screen.
- A race loads behind the ring on the button that started it. No panel, no dimming, the garage looks the same throughout (owner's decision).

- **Drift grade**: centred, 34% down (30% on an upright phone), 3D art 19vmin high, fading to 60% after 1.1 s. Money right under it: cash image, Barlow Condensed italic 7vmin, gold with a dark outline, equal-width digits, 0.8 s count, then it flies to the balance. Broken glass is above the HUD, never above windows. D and C white, B yellow, A orange, S red-orange, SSS red with a white core.
  Glow, ring, shake and sound grow with the grade. Numbers are in the table in `dist/drift.js`.

## States

Hover lifts the fill one step. Press scales to .965. Disabled drops to 42%. Keyboard and controller focus is a 3px `--focus` ring, always
visible with a controller. Selected never relies on colour alone: the fill or a ring changes too.

## Motion

Windows rise 14px and settle in .26s. A new car turns onto its mark in .85s. Nothing loops except the loading sweep.
`prefers-reduced-motion` removes all of it, including the car turn. The garage draws only when something changes.

## Layout

Landscape: car on the right two thirds, text on the left, race bar at the bottom. Portrait: name on top, car in the middle, stats, a
sideways swatch strip, then the race bar. Breakpoints: 1180 and 1000 wide, 520 high (phone held sideways), portrait, 380 wide, 1600x850.
`body.flat` (no WebGL 2) shows the painted backdrop and the software-drawn car beside the text.

## Photo Mode

`photo.js`, styles at the end of `hud.css`. The picture fills the screen. Only these sit on it: Race (back) top left, one foldable Camera panel top
right with four sections (Lens, Light, Filter, Drone), the round shutter at the bottom, and on touch a stick on the left and up and down on the
right. The panel starts folded on phones. Notes are one line and go away by themselves. Every slider runs 0 to 100 so a controller can work it.
Upright phones hide the settings gear during a race, because the camera button took its place (Settings is in the pause menu).

## Opening flight

City only, once a visit: nine seconds, no text, no bars, only the Skip button of the race flyover at its usual place. It never holds anyone up: any key, tap or controller button ends it, and a driving key drives at once. It ends exactly in the race
camera, so there is no cut. With "less motion" set in the system it does not run.

## Pin and route

City only. The full map has one bar at the bottom: a line of text (what to do, or the place and the metres), "Remove pin" once there is one, and Drive, the one red button. The pin is red, the way a blue line (`#37a2ff`) with a dark edge that lies on the white and yellow roads,
4 px on the small map, 5.5 to 9 px on the full one. While driving, the next turn stands at the top left in the voice of the HUD: yellow arrow, metres, the whole rest small below it. It says "Arrived" for 3.5 s and goes. Keyboard and controller get a white cross in the middle of the map.

## Sky window

`#citySky`, city only: the one window (`.win`) with two segmented controls, time of day and weather, and one primary button. Opens from the Sky button under Garage, with T, or from "Time and weather" in the pause window; the drive waits
meanwhile. The change itself happens behind the same dark curtain with a short title that covers a change of place, 0.4 to 2.6 s.

## Controller

`menu-pad.js` moves the focus by position. `data-pad-up/down/left/right` override a jump. Menu opens settings, LB and RB change the car in the
garage and the section in settings, B closes, Y applies in race setup. Every control must be a `button`, `a[href]`, range or `summary`.

## Sources

Icons: Phosphor Icons bold, MIT (`dist/icons/phosphor-license.txt`). Guidance only, nothing copied: taste-skill, ui-ux-pro-max-skill,
emilkowalski/skills, awesome-design-md (all MIT). Open Props and Motion were considered and not needed.

## Older technical notes

The spline and lap logic are in `dist/circuit.js`, fixed steps of 1/120 s, 90 ordered gates per lap. Cars collide as oriented rectangles (separating axis) with limited friction and bounce.
`node physics.mjs`, `node assist.mjs` and `node verify.mjs` test contact, assist and model files. Car specifications are gameplay choices.
