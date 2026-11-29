# Dinosaurs, movements, and voices

All dinosaurs are procedurally sculpted in code using `js/models/dino-parts.js` and registered on `window.AnimalModels`, with matching behavior profiles in `js/config.js` (`APP_CONFIG.animals`) and `js/core/dino-core.js`, plus Web Audio synthesis profiles in `js/utils/dino-voice.js`.

## Included species

- **T-Rex (`trex`)**: `js/models/trex-model.js` — articulated toothed jaw, brow ridges, tiny 2-claw arms, heavy stride, `sniff` and `chomp` behaviors, and deep sub-formant roar.
- **Velociraptor (`raptor`)**: `js/models/raptor-model.js` — feathered head crest, wing-arms, diamond tail fan, raised sickle claw, fast trot, `flutter` and leaping `pounce` behaviors, and avian screech / chirp chatter.
- **Triceratops (`triceratops`)**: `js/models/triceratops-model.js` — scalloped bone frill, three curved horns, parrot beak, 4-legged diagonal quadruped walk, `graze` and paw-scraping `scrape` charge behaviors, and brassy horn bellow.
- **Classic Dino (`classic-dino`)**: `js/models/dino-model.js` — original cartoon dinosaur with hop-spin trick and classic synth roar.

## Add another procedural dinosaur

1. Create `js/models/<name>-model.js` using `window.DinoParts.createBuilder()` (`+Y` up, facing `+Z`, feet on `y = 0`, shadow marked with `userData.noExport = true`) and return `{ model, shadow, own, animate(s) }`.
2. Register `window.AnimalModels.<name> = { build, pose, label }` and load the script in `index.html` and `export.html`.
3. Add a species entry in `js/config.js` (`APP_CONFIG.animals`), behavior weights in `js/core/dino-core.js` (`SPECIES_BEHAVIORS`), and voice profile handling in `js/utils/dino-voice.js`.
4. Run `npm test` and `npm run check`, then verify in desktop Preview and Android Chrome WebXR.
