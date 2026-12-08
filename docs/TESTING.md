# Testing

## Automated
- `npm test` — unit tests for `js/core/` (angles, gestures math, species behavior choice, state machine, `fitBounds`, GLB/OBJ/STL writers) and `js/models/dino-parts.js` (outward mesh winding).
- `npm run check` — every relative reference in html/css/js resolves (case-sensitive).

## Device matrix
| Device | OS | Chrome | Mode | Result / notes |
|---|---|---|---|---|
| (fill in) | Android | | AR | |
| Desktop | any | | Preview | |

## Manual checklist (real phone, GitHub Pages URL)
- [ ] Start screen shows; "Start AR" enabled on a supported phone; T-Rex, Velociraptor, Triceratops, and Classic Dino selectable
- [ ] Camera permission prompt appears after tapping Start AR
- [ ] Yellow ring appears on the floor/table after moving the phone slowly; it does not appear on walls
- [ ] Tap places the dino facing you; you hear its species roar and it hops
- [ ] Each dinosaur shows its distinct walk, autonomous reactions (`sniff`/`chomp`, `flutter`/`pounce`, `graze`/`scrape`), blinking, and tail wag
- [ ] Tap dino → roar. Tap trick button (`Chomp` / `Pounce` / `Charge` / `Hop`) → special move & sound. Tap floor → dino walks there
- [ ] One finger drag starting on the dino moves it without a jump; releasing drops it
- [ ] Pinch resizes smoothly (limits 0.25x–4x); voice gets deeper when big
- [ ] Two-finger twist rotates; the leftover finger does not start a drag/tap
- [ ] Switching dinosaur live in the HUD immediately swaps model, movement speed, voice, and trick button label
- [ ] Buttons (Roar, Trick, +/−, rotate, New spot, mute, exit) work and do not also place/move the dino
- [ ] Exit AR returns to the start screen; Start AR again works (no stuck state)
- [ ] Background the tab and return; 5-minute session keeps a steady frame rate (use `?debug=1`)
- [ ] Deny camera permission: a readable message, no crash

## Preview mode (desktop)
- [ ] "Preview without AR" shows a grid floor and the selected dinosaur
- [ ] Mouse wheel resizes, drag on the dino moves it, tap floor walks, Roar/Trick/rotate buttons work
- [ ] `/export.html` previews and downloads GLB, OBJ+MTL, and STL for every model

## Meta Quest 3 (Meta Quest Browser, passthrough MR)
- [ ] Start screen shows Quest controller hint and "Start AR" launches passthrough
- [ ] Floating 3D helper card renders in the lower-left view and updates on phase / animal / mute changes
- [ ] Controller laser aims the yellow placement ring on the floor/table; Trigger or A places the dino
- [ ] Trigger on dino roars, Trigger on floor walks, Grip hold drags dino smoothly, Thumbstick rotates & resizes
- [ ] A runs trick, B roars, X cycles dinosaurs, Y resets to New spot, L-Stick Click toggles helper, R-Stick Click toggles mute
