# AR Dino 🦖

A WebXR / A-Frame experience: detect the floor with your phone camera, place a procedural cute-but-realistic dinosaur on it, hear its species voice, and move / resize / rotate / interact with natural touch gestures.
Supported: **Chrome on Android with Google Play Services for AR** (HTTPS) and **Meta Quest 3 / Meta Quest Browser** (passthrough MR + Touch controllers). Everything else gets a non-AR preview.

See [Testing](docs/TESTING.md) and [dinosaur models & behaviors](docs/ANIMALS.md) for project instructions.

## Dinosaurs
All geometry and sounds are generated in code (no external `.glb` or audio downloads required):
- **T-Rex** (`js/models/trex-model.js`): heavy stride, jaw-snapping **Chomp**, floor sniffing, and deep chest-rattling roar.
- **Velociraptor** (`js/models/raptor-model.js`): swift darting trot, feathered wing-flare **Pounce**, bird-like head tilts, and sharp screech/chirp chatter.
- **Triceratops** (`js/models/triceratops-model.js`): 4-legged diagonal gait, paw-scraping **Charge**, ground grazing, and brassy horn bellow.
- **Classic Dino** (`js/models/dino-model.js`): original cartoon dinosaur with **Hop** spin and classic synth roar.

## Run locally
```bash
npm install
npm run vendor      # copies the pinned A-Frame build into lib/aframe/
npm run serve       # http://localhost:5500  (desktop: use "Preview without AR")
```
Phone over USB: `adb reverse tcp:5500 tcp:5500`, then open `http://localhost:5500` in Chrome on the phone.

## Structure
```
index.html              entry page (overlay UI + a-scene)
css/style.css           overlay styles
js/compat/              browser workarounds (loaded first)
js/debug/               ?xrdebug=1 diagnostics
js/config.js            tunables, species profiles, and URL flags
js/core/dino-core.js    pure logic (math, species behavior choice, state machine) - unit tested
js/core/model-formats.js pure GLB / OBJ / STL writers - unit tested
js/models/              procedural sculpting helpers & animal models (trex, raptor, triceratops, dino, chick)
js/utils/model-export.js browser adapter + download for the exporters
export.html             page that previews and saves the models
js/utils/dino-voice.js  synthesized per-species dinosaur voices (Web Audio, offline)
js/systems/app-state.js shared phase/mode state
js/components/          touch-gestures, quest-controls, quest-helper, surface-placement, cute-dino, dino-controller, preview-backdrop
js/ui/overlay.js        start screen, HUD, buttons
js/main.js              bootstrap
lib/                    vendored A-Frame (committed, pinned)
tools/                  vendor.mjs, check-links.mjs, build-dist.mjs
tests/                  node --test unit tests
```

## Save the 3D models
`/export.html` previews and saves any of the procedural dinosaurs (and the example chick) as GLB, OBJ+MTL, or STL.

## Share with a free HTTPS link (Cloudflare)
`npm run build && npx wrangler deploy`, or run `npm run cf:tunnel` for local phone testing.

## Test
`npm test` · `npm run check`

## Deploy
GitHub Pages: Settings → Pages → Deploy from a branch → `main` / `(root)`.

## Controls (Android touch)
| Action | Gesture |
|---|---|
| Place | Tap (or "Place dino here") when the yellow ring shows |
| Move | Drag the dino (finger must start on it) |
| Resize | Pinch with two fingers (bigger = deeper voice) |
| Rotate | Twist with two fingers |
| Roar | Tap the dino (or "Roar") |
| Special move | "Chomp" / "Pounce" / "Charge" / "Hop" button |
| Walk somewhere | Tap the floor |
| Re-place | "New spot" |

## Controls (Meta Quest 3)
| Action | Controller |
|---|---|
| Place / Walk / Roar | Aim laser & pull **Trigger** |
| Move dino | Hold **Grip** and sweep controller |
| Rotate / Resize | **Thumbstick** Left/Right (rotate) & Up/Down (resize) |
| Special move | **A** button (`Chomp` / `Pounce` / `Charge` / `Hop`) |
| Roar | **B** button |
| Switch dinosaur | **X** button |
| Re-place (New spot) | **Y** button |
| Toggle 3D helper / Mute | **Left Stick Click** (helper) · **Right Stick Click** (mute) |

## URL flags
`?debug=1` fps stats · `?xrdebug=1` XR render-path log · `?xrlayers=0|1` toggle the layers workaround · `?quest=1|0` force/disable Meta Quest mode

## Known browser issues
- Some Android Chrome builds need the projection-layers workaround (`js/compat/xr-compat.js`, on by default on phones). Test with `?xrlayers=1` to see whether it is still needed.
- iOS Safari does not support WebXR AR; the non-AR preview works there.

## Credits and licenses
A-Frame (MIT). All dinosaur geometry and sounds are generated in code.
