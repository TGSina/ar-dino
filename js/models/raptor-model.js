// Procedural cute-but-realistic Feathered Velociraptor.
// Units: meters, +Y up, facing +Z, feet resting on y = 0.
window.AnimalModels = window.AnimalModels || {};
(() => {
  const P = window.DinoParts;

  const HIP_Y = 0.25;
  const TAIL_BASE_X = [0.03, 0.02, 0.02];

  function build() {
    const b = P.createBuilder();
    const M = {
      hide: b.mat(0xc85d3b, 0.68, 0.04),
      stripe: b.mat(0x46322b, 0.74, 0.04),
      belly: b.mat(0xf4e3c1, 0.76, 0.02),
      feather: b.mat(0xe88b4f, 0.66, 0.04),
      claw: b.mat(0x221d1b, 0.3, 0.08),
      ivory: b.mat(0xf7f1dc, 0.32, 0.05),
      mouth: b.mat(0x8c2a3c, 0.5, 0.04),
      iris: b.mat(0xffb830, 0.18, 0.06)
    };

    const model = b.group(null, 0, 0, 0);
    const upper = b.group(model, 0, HIP_Y, -0.01);

    // Sleek agile torso + arched S-neck
    const torsoGeo = b.loft([
      { pos: [0, 0.0, -0.14], rx: 0.066, ry: 0.068 },
      { pos: [0, 0.015, -0.03], rx: 0.094, ry: 0.092, botFlat: 0.12 },
      { pos: [0, 0.025, 0.09], rx: 0.092, ry: 0.088, topPinch: 0.14, botFlat: 0.15 },
      { pos: [0, 0.055, 0.18], rx: 0.068, ry: 0.072, rotX: -0.35 },
      { pos: [0, 0.12, 0.22], rx: 0.048, ry: 0.054, rotX: -0.55 },
      { pos: [0, 0.175, 0.245], rx: 0.044, ry: 0.046, rotX: -0.2 }
    ], 16);
    b.mesh(upper, torsoGeo, M.hide);

    // Cream underbelly & throat
    const bellyGeo = b.loft([
      { pos: [0, -0.025, -0.09], rx: 0.048, ry: 0.04 },
      { pos: [0, -0.022, 0.04], rx: 0.072, ry: 0.052 },
      { pos: [0, 0.008, 0.15], rx: 0.056, ry: 0.042 },
      { pos: [0, 0.105, 0.215], rx: 0.032, ry: 0.032 }
    ], 12);
    b.mesh(upper, bellyGeo, M.belly);

    // Dorsal stripe accent
    [0.0, 0.06, 0.12].forEach((z, idx) => {
      b.mesh(upper, b.unitSphere, M.stripe, [0, 0.112 + idx * 0.008, z], [0.028, 0.012, 0.04]);
    });

    // Feathered wing-arms (fold when trotting, flare wide on pounce/roar/held)
    const wingBlade = b.extrude([[0, 0], [0.055, -0.02], [0.04, -0.11], [0.01, -0.14], [-0.01, -0.05]], 0.008, 0.003, 5);
    const arms = [-1, 1].map((side) => {
      const a = b.group(upper, side * 0.082, 0.035, 0.14);
      b.mesh(a, b.unitSphere, M.hide, [side * 0.02, -0.028, 0.015], [0.018, 0.048, 0.02], [0.35, 0, side * 0.25]);
      // Layered primary feathers fanning back along forearm
      [0, 1, 2].forEach((f) => {
        b.mesh(a, wingBlade, f % 2 === 0 ? M.feather : M.stripe,
          [side * (0.024 + f * 0.006), -0.03 - f * 0.015, -0.015 - f * 0.012],
          [0.85 - f * 0.1, 0.9 - f * 0.12, 1],
          [0.25 + f * 0.12, side * 0.35, side * (0.28 + f * 0.12)]);
      });
      b.mesh(a, b.unitCone, M.claw, [side * 0.022, -0.072, 0.046], [0.005, 0.022, 0.005], [1.2, 0, 0]);
      a.userData.side = side;
      return a;
    });

    // Long stiffened tail + diamond tail feather fan
    const tail = [];
    let tailParent = upper;
    const fanGeo = b.extrude([[0, 0], [0.065, -0.04], [0.045, -0.16], [0, -0.2], [-0.045, -0.16], [-0.065, -0.04]], 0.008, 0.003, 6);
    [
      {
        pivot: [0, 0.012, -0.13],
        rings: [
          { pos: [0, 0, -0.19], rx: 0.036, ry: 0.038 },
          { pos: [0, 0.004, -0.09], rx: 0.052, ry: 0.054 },
          { pos: [0, 0.002, 0.02], rx: 0.062, ry: 0.064 }
        ]
      },
      {
        pivot: [0, 0.0, -0.18],
        rings: [
          { pos: [0, 0, -0.2], rx: 0.018, ry: 0.02 },
          { pos: [0, 0, -0.1], rx: 0.028, ry: 0.03 },
          { pos: [0, 0, 0.01], rx: 0.036, ry: 0.038 }
        ]
      },
      {
        pivot: [0, 0, -0.19],
        rings: [
          { pos: [0, 0, -0.2], rx: 0.008, ry: 0.01 },
          { pos: [0, 0, -0.1], rx: 0.014, ry: 0.016 },
          { pos: [0, 0, 0.01], rx: 0.018, ry: 0.02 }
        ],
        hasFan: true
      }
    ].forEach((seg, i) => {
      const g = b.group(tailParent, seg.pivot[0], seg.pivot[1], seg.pivot[2]);
      b.mesh(g, b.loft(seg.rings, 12), M.hide);
      if (seg.hasFan) {
        b.mesh(g, fanGeo, M.feather, [0, 0, -0.12], [1, 1, 1], [-Math.PI / 2, 0, 0]);
        b.mesh(g, fanGeo, M.stripe, [0, 0.002, -0.14], [0.7, 0.8, 1], [-Math.PI / 2, 0, 0]);
      }
      g.rotation.x = TAIL_BASE_X[i];
      tail.push(g);
      tailParent = g;
    });

    // Sleek narrow predator skull + feather crest + articulated jaw
    const head = b.group(upper, 0, 0.185, 0.245);
    const skullGeo = b.loft([
      { pos: [0, 0.02, -0.05], rx: 0.062, ry: 0.064 },
      { pos: [0, 0.038, 0.02], rx: 0.072, ry: 0.068, topPinch: 0.2, botFlat: 0.25 },
      { pos: [0, 0.036, 0.10], rx: 0.048, ry: 0.046, topPinch: 0.34, botFlat: 0.45 },
      { pos: [0, 0.03, 0.18], rx: 0.034, ry: 0.033, topPinch: 0.35, botFlat: 0.48 },
      { pos: [0, 0.026, 0.235], rx: 0.022, ry: 0.022, topPinch: 0.25, botFlat: 0.45 }
    ], 14);
    b.mesh(head, skullGeo, M.hide);

    // Swept-back feathered crest plumes
    const crestGeo = b.extrude([[0, 0], [0.02, 0.01], [0.008, 0.11], [-0.014, 0.095], [-0.018, 0.01]], 0.008, 0.003, 4);
    [-0.018, 0, 0.018].forEach((cx, idx) => {
      b.mesh(head, crestGeo, idx === 1 ? M.feather : M.stripe, [cx, 0.092, -0.012], [1, 1.05 - Math.abs(cx) * 6, 1], [-1.15, cx * 4, 0]);
    });

    const eyes = [-1, 1].map((s) => b.addEye(head, [s * 0.056, 0.062, 0.045], {
      radius: 0.026, outward: 0.44, slit: true, irisMat: M.iris
    }));

    // Lower jaw
    const jaw = b.group(head, 0, 0.008, 0.015);
    const jawGeo = b.loft([
      { pos: [0, 0, -0.01], rx: 0.044, ry: 0.02, botFlat: 0.2 },
      { pos: [0, -0.002, 0.09], rx: 0.034, ry: 0.016, botFlat: 0.2 },
      { pos: [0, 0.003, 0.195], rx: 0.018, ry: 0.011, botFlat: 0.2 }
    ], 10);
    b.mesh(jaw, jawGeo, M.belly);
    b.mesh(jaw, b.unitSphere, M.mouth, [0, 0.007, 0.095], [0.02, 0.008, 0.065]);
    [-1, 1].forEach((s) => {
      [0.095, 0.135, 0.175, 0.205].forEach((z, idx) => {
        b.mesh(head, b.unitCone, M.ivory, [s * (0.034 - idx * 0.004), 0.008, z], [0.0045, 0.013, 0.0045], [Math.PI, 0, 0]);
      });
    });

    // Agile digitigrade legs with iconic raised curved sickle claw on inner toe!
    const legGeo = b.loft([
      { pos: [0, 0.015, -0.01], rx: 0.045, ry: 0.058, rotX: Math.PI / 2 },
      { pos: [0, -0.075, 0.025], rx: 0.032, ry: 0.04, rotX: Math.PI / 2 },
      { pos: [0, -0.155, -0.028], rx: 0.02, ry: 0.024, rotX: Math.PI / 2 },
      { pos: [0, -0.23, 0.012], rx: 0.018, ry: 0.02, rotX: Math.PI / 2 }
    ], 12);
    const sickleGeo = b.extrude([[0, 0], [0.01, 0.015], [0.008, 0.042], [-0.012, 0.056], [-0.006, 0.032], [-0.008, 0.008]], 0.006, 0.002, 5);
    const legs = [-1, 1].map((side) => {
      const l = b.group(model, side * 0.072, HIP_Y, -0.01);
      b.mesh(l, legGeo, M.hide);
      b.mesh(l, b.unitSphere, M.hide, [0, -0.238, 0.036], [0.034, 0.012, 0.052]);
      // Outer + middle toes
      [0, side * 0.6].forEach((a) => {
        const tx = Math.sin(a * 0.5) * 0.026;
        const tz = 0.08 + Math.cos(a * 0.5) * 0.02;
        b.mesh(l, b.unitSphere, M.hide, [tx, -0.24, tz], [0.01, 0.009, 0.024], [0, a * 0.3, 0]);
        b.mesh(l, b.unitCone, M.claw, [tx * 1.1, -0.24, tz + 0.022], [0.005, 0.02, 0.005], [1.45, a * 0.3, 0]);
      });
      // Raised inner sickle claw
      b.mesh(l, sickleGeo, M.claw, [-side * 0.024, -0.228, 0.068], [1, 1, 1], [0.3, Math.PI / 2, 0]);
      return l;
    });

    const shadow = b.makeShadow(0.22, 0.30);
    const rig = { model, shadow, upper, head, jaw, eyes, tail, arms, legs, own: b.own };
    rig.animate = (s) => animate(rig, s);
    return rig;
  }

  function animate(r, s) {
    const { t, mode, modeT, phase, walk, roar, act, held, lookYaw, lid } = s;
    const swing = Math.sin(phase);

    // Nimble rapid trot
    r.legs[0].rotation.x = swing * 0.65 * walk + Math.sin(t * 32) * 0.65 * held;
    r.legs[1].rotation.x = -swing * 0.65 * walk + Math.sin(t * 32 + 1.5) * 0.65 * held;

    // Pounce crouches then springs upward
    const isPounce = mode === 'pounce';
    const isFlutter = mode === 'flutter';
    const pounceDip = isPounce && modeT < 0.28 ? -0.05 * Math.sin((modeT / 0.28) * Math.PI) : 0;
    const pouncePitch = isPounce ? (modeT < 0.28 ? 0.32 : -0.25) * act : 0;

    r.upper.position.y = HIP_Y + Math.sin(t * 3.1) * 0.005 + Math.abs(Math.cos(phase)) * 0.024 * walk + pounceDip;
    r.upper.rotation.z = swing * 0.08 * walk;
    r.upper.rotation.y = swing * 0.06 * walk;
    r.upper.rotation.x = 0.08 * walk - 0.16 * roar + pouncePitch;

    // Bird-like alert head tilts during 'look'
    const birdRoll = mode === 'look' ? Math.sin(modeT * 4.5) * 0.34 : 0;
    const birdSnap = mode === 'look' ? Math.round(Math.sin(modeT * 3.2) * 2) * 0.28 : lookYaw;
    r.head.rotation.y = (mode === 'look' ? birdSnap : lookYaw) + swing * 0.07 * walk;
    r.head.rotation.z = birdRoll;
    r.head.rotation.x = -0.32 * roar + Math.sin(phase * 2) * 0.06 * walk + (isPounce ? -0.15 * act : 0) + 0.22 * held;

    // Jaw opens on screech / chatter
    const chatter = mode === 'grumble' ? Math.max(0, Math.sin(t * 28)) * 0.32 : 0;
    r.jaw.rotation.x = 0.55 * roar + (isPounce ? 0.45 * act : 0) + chatter;

    const eyeY = (1 - 0.9 * lid) * (1 - 0.2 * roar);
    r.eyes[0].scale.y = eyeY;
    r.eyes[1].scale.y = eyeY;

    // Dynamic balancing tail
    const wag = 4 + 6.5 * walk + 7 * roar + 8 * act;
    for (let i = 0; i < r.tail.length; i++) {
      r.tail[i].rotation.y = Math.sin(t * wag - i * 0.8) * (0.2 + 0.22 * walk) * (0.7 + 0.3 * i);
      r.tail[i].rotation.x = TAIL_BASE_X[i] + (isPounce ? 0.18 * act : 0) + Math.sin(t * wag * 0.5 - i) * 0.05;
    }

    // Feathered wings tuck while running, flare & flap dramatically during flutter/pounce/roar/held
    const flapWave = (isFlutter || held > 0.2) ? Math.sin(t * 24) * 0.65 : 0;
    const flare = Math.max(roar, isPounce ? act : 0, isFlutter ? 0.85 * act : 0, held);
    for (let i = 0; i < 2; i++) {
      const a = r.arms[i];
      a.rotation.x = -0.25 + Math.sin(phase + (i ? 0 : Math.PI)) * 0.45 * walk - 0.45 * flare;
      a.rotation.z = a.userData.side * (0.22 + 0.85 * flare + flapWave);
    }
  }

  function pose(rig) {
    rig.head.rotation.y = 0.25;
    rig.head.rotation.z = 0.18;
    rig.jaw.rotation.x = 0.26;
    rig.arms.forEach((a) => { a.rotation.z = a.userData.side * 0.85; a.rotation.x = -0.35; });
  }

  window.AnimalModels.raptor = { build, pose, TAIL_BASE_X, label: 'Velociraptor' };
})();
