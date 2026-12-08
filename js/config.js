// Single place for tunables, species profiles, and URL flags (classic script -> window.APP_CONFIG).
window.APP_CONFIG = Object.freeze({
  flags: Object.freeze({
    debug: new URLSearchParams(location.search).get('debug') === '1', // ?debug=1 shows fps/stats
    quest: (() => {
      const q = new URLSearchParams(location.search).get('quest');
      if (q === '1') return true;
      if (q === '0') return false;
      return /OculusBrowser|Quest/i.test(navigator.userAgent || '');
    })()
  }),
  dino: Object.freeze({
    startScale: 1,      // 1 = about 0.5-0.6 m tall
    minScale: 0.25,
    maxScale: 4,
    walkSpeed: 0.35,    // m/s default at scale 1 (scaled with the dino)
    stepRate: 6,        // leg cycle speed, rad/s
    turnSpeed: 4.5,     // rad/s
    wanderRadius: 0.7,  // m around the "home" spot at scale 1
    hitRadius: 0.32,    // m, generous touch target around the dino
    hitCenterY: 0.3     // m, height of that touch sphere
  }),
  animals: Object.freeze([
    Object.freeze({
      id: 'trex',
      label: 'T-Rex',
      modelKey: 'trex',
      voice: 'trex',
      walkSpeed: 0.33,
      stepRate: 4.8,
      turnSpeed: 3.8,
      wanderRadius: 0.75,
      hitRadius: 0.34,
      hitCenterY: 0.33,
      trick: 'chomp',
      trickLabel: 'Chomp'
    }),
    Object.freeze({
      id: 'raptor',
      label: 'Velociraptor',
      modelKey: 'raptor',
      voice: 'raptor',
      walkSpeed: 0.54,
      stepRate: 9.4,
      turnSpeed: 7.2,
      wanderRadius: 0.95,
      hitRadius: 0.30,
      hitCenterY: 0.28,
      trick: 'pounce',
      trickLabel: 'Pounce'
    }),
    Object.freeze({
      id: 'triceratops',
      label: 'Triceratops',
      modelKey: 'triceratops',
      voice: 'triceratops',
      walkSpeed: 0.28,
      stepRate: 5.6,
      turnSpeed: 3.2,
      wanderRadius: 0.65,
      hitRadius: 0.35,
      hitCenterY: 0.26,
      trick: 'scrape',
      trickLabel: 'Charge'
    }),
    Object.freeze({
      id: 'classic-dino',
      label: 'Classic Dino',
      modelKey: 'dino',
      voice: 'classic',
      walkSpeed: 0.35,
      stepRate: 6.0,
      turnSpeed: 4.5,
      wanderRadius: 0.70,
      hitRadius: 0.30,
      hitCenterY: 0.30,
      trick: 'roar',
      trickLabel: 'Hop'
    })
  ]),
  gestures: Object.freeze({
    tapMaxMs: 280,
    tapMaxMovePx: 10,
    dragSlopPx: 8,
    suppressTapMs: 350  // ignore taps right after a drag/pinch ends
  }),
  ui: Object.freeze({
    hintMs: 8000
  })
});
