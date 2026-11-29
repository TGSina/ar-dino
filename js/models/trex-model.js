// Procedural cute-but-realistic Tyrannosaurus Rex.
// Units: meters, +Y up, facing +Z, feet resting on y = 0.
window.AnimalModels = window.AnimalModels || {};
(() => {
  const P = window.DinoParts;

  const HIP_Y = 0.27;
  const TAIL_BASE_X = [0.06, 0.05, 0.04];

  function build() {
    const b = P.createBuilder();
    const M = {
      hide: b.mat(0x5b7f47, 0.72, 0.04),
      stripe: b.mat(0x374f2b, 0.76, 0.03),
      belly: b.mat(0xdccfa3, 0.78, 0.02),
      claw: b.mat(0x28231e, 0.35, 0.08),
      ivory: b.mat(0xf7f1dc, 0.32, 0.05),
      mouth: b.mat(0x7c2536, 0.52, 0.04),
      dark: b.mat(0x1f261b, 0.45, 0.05),
      iris: b.mat(0xf0a524, 0.2, 0.06)
    };

    const model = b.group(null, 0, 0, 0);
    // Pivot upper body around hip height so sniffing/rearing stays anchored to the legs.
    const upper = b.group(model, 0, HIP_Y, -0.02);

    // Muscular theropod torso + neck base
    const torsoGeo = b.loft([
      { pos: [0, 0.01, -0.14], rx: 0.092, ry: 0.098 },
      { pos: [0, 0.035, -0.04], rx: 0.135, ry: 0.138, botFlat: 0.15 },
      { pos: [0, 0.055, 0.08], rx: 0.142, ry: 0.146, botFlat: 0.16, topPinch: 0.08 },
      { pos: [0, 0.085, 0.18], rx: 0.112, ry: 0.116, topPinch: 0.12 },
      { pos: [0, 0.14, 0.25], rx: 0.082, ry: 0.09 }
    ], 18);
    b.mesh(upper, torsoGeo, M.hide);

    // Warm tan underbelly & throat
    const bellyGeo = b.loft([
      { pos: [0, -0.032, -0.10], rx: 0.068, ry: 0.054 },
      { pos: [0, -0.025, 0.04], rx: 0.11, ry: 0.075 },
      { pos: [0, 0.015, 0.15], rx: 0.09, ry: 0.068 },
      { pos: [0, 0.078, 0.23], rx: 0.058, ry: 0.05 }
    ], 14);
    b.mesh(upper, bellyGeo, M.belly);

    // Dorsal ridge osteoderms
    const ridgeGeo = b.extrude([[0, 0], [0.025, 0], [0.008, 0.032], [-0.015, 0.022], [-0.025, 0]], 0.018, 0.005, 4);
    [[-0.08, 0.13, 0.7], [0.01, 0.175, 0.9], [0.10, 0.195, 1.0], [0.18, 0.20, 0.85]].forEach(([z, y, s]) => {
      b.mesh(upper, ridgeGeo, M.stripe, [0, y, z], [s, s, s], [0, Math.PI / 2, 0]);
    });

    // Tiny two-fingered T-Rex arms
    const armGeo = b.loft([
      { pos: [0, 0, 0], rx: 0.024, ry: 0.026, rotX: Math.PI / 2 },
      { pos: [0, -0.042, 0.012], rx: 0.02, ry: 0.02, rotX: Math.PI / 2 },
      { pos: [0, -0.065, 0.048], rx: 0.016, ry: 0.015, rotX: 0.7 }
    ], 10);
    const arms = [-1, 1].map((side) => {
      const a = b.group(upper, side * 0.112, 0.042, 0.175);
      b.mesh(a, armGeo, M.hide);
      [-0.007, 0.007].forEach((cx) => {
        b.mesh(a, b.unitCone, M.claw, [cx, -0.075, 0.062], [0.006, 0.02, 0.006], [1.1, 0, 0]);
      });
      a.userData.side = side;
      return a;
    });

    // Heavy counter-balancing tail (3 segments; rings ordered back->front along +Z)
    const tail = [];
    let tailParent = upper;
    [
      {
        pivot: [0, 0.015, -0.12],
        rings: [
          { pos: [0, -0.01, -0.19], rx: 0.056, ry: 0.062 },
          { pos: [0, 0, -0.09], rx: 0.076, ry: 0.084 },
          { pos: [0, 0.005, 0.02], rx: 0.09, ry: 0.096 }
        ],
        ridgeZ: -0.11, ridgeY: 0.068
      },
      {
        pivot: [0, -0.01, -0.18],
        rings: [
          { pos: [0, -0.005, -0.17], rx: 0.032, ry: 0.036 },
          { pos: [0, 0, -0.08], rx: 0.045, ry: 0.05 },
          { pos: [0, 0, 0.01], rx: 0.056, ry: 0.06 }
        ],
        ridgeZ: -0.09, ridgeY: 0.042
      },
      {
        pivot: [0, -0.005, -0.16],
        rings: [
          { pos: [0, 0, -0.16], rx: 0.012, ry: 0.014 },
          { pos: [0, 0, -0.07], rx: 0.023, ry: 0.026 },
          { pos: [0, 0, 0.01], rx: 0.032, ry: 0.035 }
        ]
      }
    ].forEach((seg, i) => {
      const g = b.group(tailParent, seg.pivot[0], seg.pivot[1], seg.pivot[2]);
      b.mesh(g, b.loft(seg.rings, 14), M.hide);
      if (seg.ridgeZ !== undefined) b.mesh(g, ridgeGeo, M.stripe, [0, seg.ridgeY, seg.ridgeZ], [0.65, 0.65, 0.65], [0, Math.PI / 2, 0]);
      g.rotation.x = TAIL_BASE_X[i];
      tail.push(g);
      tailParent = g;
    });

    // Sculpted T-Rex skull + articulated jaw
    const head = b.group(upper, 0, 0.16, 0.23);
    const skullGeo = b.loft([
      { pos: [0, 0.025, -0.06], rx: 0.105, ry: 0.092 },
      { pos: [0, 0.052, 0.02], rx: 0.118, ry: 0.102, topPinch: 0.16, botFlat: 0.25 },
      { pos: [0, 0.058, 0.095], rx: 0.084, ry: 0.078, topPinch: 0.26, botFlat: 0.42 },
      { pos: [0, 0.05, 0.175], rx: 0.065, ry: 0.062, topPinch: 0.3, botFlat: 0.45 },
      { pos: [0, 0.042, 0.24], rx: 0.045, ry: 0.044, topPinch: 0.24, botFlat: 0.45 }
    ], 16);
    b.mesh(head, skullGeo, M.hide);

    // Supraorbital brow crests + nostrils + snout ridge
    [-1, 1].forEach((s) => {
      b.mesh(head, b.unitSphere, M.stripe, [s * 0.068, 0.118, 0.062], [0.022, 0.013, 0.052], [0.1, s * 0.15, s * -0.22]);
      b.mesh(head, b.unitSphere, M.dark, [s * 0.024, 0.076, 0.215], [0.008, 0.008, 0.01]);
    });
    const eyes = [-1, 1].map((s) => b.addEye(head, [s * 0.09, 0.088, 0.055], {
      radius: 0.032, outward: 0.42, slit: true, irisMat: M.iris
    }));

    // Upper teeth
    [-1, 1].forEach((s) => {
      [0.105, 0.138, 0.17, 0.20, 0.225].forEach((z, idx) => {
        const tx = s * (0.056 - idx * 0.005);
        b.mesh(head, b.unitCone, M.ivory, [tx, 0.008, z], [0.007, 0.02, 0.007], [Math.PI, 0, s * -0.1]);
      });
    });

    // Articulated lower jaw + tongue + lower teeth
    const jaw = b.group(head, 0, 0.006, 0.015);
    const jawGeo = b.loft([
      { pos: [0, 0, -0.01], rx: 0.078, ry: 0.035, botFlat: 0.25 },
      { pos: [0, -0.004, 0.08], rx: 0.064, ry: 0.03, botFlat: 0.25 },
      { pos: [0, 0, 0.16], rx: 0.046, ry: 0.024, botFlat: 0.25 },
      { pos: [0, 0.004, 0.215], rx: 0.032, ry: 0.018, botFlat: 0.2 }
    ], 12);
    b.mesh(jaw, jawGeo, M.belly);
    b.mesh(jaw, b.unitSphere, M.mouth, [0, 0.012, 0.11], [0.038, 0.015, 0.085]);
    [-1, 1].forEach((s) => {
      [0.095, 0.13, 0.165, 0.195].forEach((z, idx) => {
        b.mesh(jaw, b.unitCone, M.ivory, [s * (0.044 - idx * 0.005), 0.022, z], [0.006, 0.016, 0.006]);
      });
    });

    // Sculpted S-curve theropod legs + 3-toed clawed feet (bottom rests at y = -HIP_Y => world 0)
    const legGeo = b.loft([
      { pos: [0, 0.02, -0.01], rx: 0.066, ry: 0.084, rotX: Math.PI / 2 },
      { pos: [0, -0.085, 0.024], rx: 0.052, ry: 0.062, rotX: Math.PI / 2 },
      { pos: [0, -0.17, -0.024], rx: 0.035, ry: 0.04, rotX: Math.PI / 2 },
      { pos: [0, -0.245, 0.012], rx: 0.03, ry: 0.032, rotX: Math.PI / 2 }
    ], 14);
    const legs = [-1, 1].map((side) => {
      const l = b.group(model, side * 0.095, HIP_Y, -0.02);
      b.mesh(l, legGeo, M.hide);
      b.mesh(l, b.unitSphere, M.hide, [0, -0.255, 0.042], [0.052, 0.015, 0.066]);
      [-0.8, 0, 0.8].forEach((a) => {
        const tx = Math.sin(a * 0.45) * 0.034;
        const tz = 0.095 + Math.cos(a * 0.45) * 0.024;
        b.mesh(l, b.unitSphere, M.hide, [tx, -0.257, tz], [0.014, 0.012, 0.026], [0, a * 0.35, 0]);
        b.mesh(l, b.unitCone, M.claw, [tx * 1.15, -0.258, tz + 0.025], [0.008, 0.026, 0.008], [1.45, a * 0.35, 0]);
      });
      b.mesh(l, b.unitCone, M.claw, [0, -0.23, -0.018], [0.006, 0.018, 0.006], [-1.2, 0, 0]); // dewclaw
      return l;
    });

    const shadow = b.makeShadow(0.26, 0.34);
    const rig = { model, shadow, upper, head, jaw, eyes, tail, arms, legs, own: b.own };
    rig.animate = (s) => animate(rig, s);
    return rig;
  }

  function animate(r, s) {
    const { t, mode, modeT, phase, walk, roar, act, held, lookYaw, lid } = s;
    const swing = Math.sin(phase);

    // Heavy bipedal stride
    r.legs[0].rotation.x = swing * 0.5 * walk + Math.sin(t * 22) * 0.5 * held;
    r.legs[1].rotation.x = -swing * 0.5 * walk + Math.sin(t * 22 + 1.6) * 0.5 * held;

    // Sniff dips low, chomp rears back then snaps forward, roar tilts up
    const isSniff = mode === 'sniff';
    const isChomp = mode === 'chomp';
    const chompSnap = isChomp ? Math.max(0, Math.sin(Math.min(1, modeT / 0.45) * Math.PI)) : 0;
    const sniffPitch = isSniff ? 0.38 * act : 0;

    r.upper.position.y = HIP_Y + Math.sin(t * 2) * 0.004 + Math.abs(Math.cos(phase)) * 0.022 * walk - 0.04 * sniffPitch;
    r.upper.rotation.z = swing * 0.07 * walk;
    r.upper.rotation.y = swing * 0.05 * walk;
    r.upper.rotation.x = -0.14 * roar + sniffPitch - 0.16 * chompSnap;

    // Head + snapping jaw
    const sniffSweep = isSniff ? Math.sin(modeT * 5.2) * 0.45 * act : 0;
    r.head.rotation.y = lookYaw + sniffSweep + swing * 0.06 * walk;
    r.head.rotation.x = -0.35 * roar + Math.sin(phase * 2) * 0.04 * walk + 0.25 * sniffPitch + 0.22 * held;

    const bite = isChomp ? Math.max(0, Math.sin(modeT * 15)) * 0.65 * act : 0;
    const heldSnap = held > 0.2 ? Math.max(0, Math.sin(t * 14)) * 0.35 * held : 0;
    r.jaw.rotation.x = Math.min(0.7, 0.52 * roar + bite + heldSnap + (mode === 'grumble' ? 0.08 * Math.abs(Math.sin(t * 12)) : 0));

    // Eyes blink + narrow slightly during roar/chomp
    const eyeY = (1 - 0.9 * lid) * (1 - 0.32 * roar);
    r.eyes[0].scale.y = eyeY;
    r.eyes[1].scale.y = eyeY;

    // Counter-balancing tail wave
    const wag = 2.6 + 4.2 * walk + 5 * roar + 4 * act;
    for (let i = 0; i < r.tail.length; i++) {
      r.tail[i].rotation.y = Math.sin(t * wag - i * 0.85) * (0.16 + 0.18 * walk) * (0.7 + 0.28 * i);
      r.tail[i].rotation.x = TAIL_BASE_X[i] + Math.sin(t * wag * 0.5 - i) * 0.04;
    }

    // Tiny arms twitch & raise on roar
    for (let i = 0; i < 2; i++) {
      const a = r.arms[i];
      a.rotation.x = -0.15 + Math.sin(phase + (i ? 0 : Math.PI)) * 0.35 * walk - 0.5 * roar + Math.sin(t * 18 + i) * 0.45 * held;
      a.rotation.z = a.userData.side * (0.18 + 0.28 * roar);
    }
  }

  function pose(rig) {
    rig.head.rotation.y = 0.22;
    rig.head.rotation.x = -0.15;
    rig.jaw.rotation.x = 0.32;
    rig.arms.forEach((a) => { a.rotation.x = -0.3; });
  }

  window.AnimalModels.trex = { build, pose, TAIL_BASE_X, label: 'T-Rex' };
})();
