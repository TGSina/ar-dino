// Procedural cute-but-realistic Quadruped Triceratops.
// Units: meters, +Y up, facing +Z, feet resting on y = 0.
window.AnimalModels = window.AnimalModels || {};
(() => {
  const P = window.DinoParts;

  const BODY_Y = 0.21;
  const TAIL_BASE_X = [-0.08, -0.05];

  function build() {
    const b = P.createBuilder();
    const M = {
      hide: b.mat(0x4e7c82, 0.72, 0.04),
      stripe: b.mat(0x2f5056, 0.75, 0.04),
      belly: b.mat(0xd9d3b8, 0.78, 0.02),
      frillAccent: b.mat(0xd98a3c, 0.64, 0.05),
      horn: b.mat(0xf4ebd0, 0.3, 0.06),
      hoof: b.mat(0x36312d, 0.42, 0.05),
      mouth: b.mat(0x8c3a4a, 0.55, 0.04),
      iris: b.mat(0x593722, 0.2, 0.06)
    };

    const model = b.group(null, 0, 0, 0);
    const upper = b.group(model, 0, BODY_Y, 0);

    // Sturdy barrel torso
    const torsoGeo = b.loft([
      { pos: [0, 0.02, -0.22], rx: 0.105, ry: 0.11 },
      { pos: [0, 0.06, -0.10], rx: 0.168, ry: 0.155, botFlat: 0.2 },
      { pos: [0, 0.075, 0.04], rx: 0.18, ry: 0.165, botFlat: 0.22, topPinch: 0.1 },
      { pos: [0, 0.075, 0.16], rx: 0.155, ry: 0.145, botFlat: 0.18 },
      { pos: [0, 0.085, 0.24], rx: 0.11, ry: 0.115 }
    ], 18);
    b.mesh(upper, torsoGeo, M.hide);

    // Warm cream underbelly
    const bellyGeo = b.loft([
      { pos: [0, -0.045, -0.15], rx: 0.11, ry: 0.055 },
      { pos: [0, -0.055, 0.02], rx: 0.145, ry: 0.068 },
      { pos: [0, -0.035, 0.17], rx: 0.115, ry: 0.055 }
    ], 14);
    b.mesh(upper, bellyGeo, M.belly);

    // Subtle dorsal spine studs
    [-0.12, -0.03, 0.06, 0.14].forEach((z) => {
      b.mesh(upper, b.unitSphere, M.stripe, [0, 0.23, z], [0.024, 0.018, 0.032]);
    });

    // Sturdy 2-segment tail (back->front along +Z)
    const tail = [];
    let tailParent = upper;
    [
      {
        pivot: [0, 0.035, -0.2],
        rings: [
          { pos: [0, -0.015, -0.17], rx: 0.046, ry: 0.048 },
          { pos: [0, 0, -0.08], rx: 0.075, ry: 0.078 },
          { pos: [0, 0.01, 0.02], rx: 0.1, ry: 0.102 }
        ]
      },
      {
        pivot: [0, -0.015, -0.16],
        rings: [
          { pos: [0, 0, -0.16], rx: 0.015, ry: 0.016 },
          { pos: [0, 0, -0.08], rx: 0.03, ry: 0.032 },
          { pos: [0, 0, 0.01], rx: 0.046, ry: 0.048 }
        ]
      }
    ].forEach((seg, i) => {
      const g = b.group(tailParent, seg.pivot[0], seg.pivot[1], seg.pivot[2]);
      b.mesh(g, b.loft(seg.rings, 14), M.hide);
      g.rotation.x = TAIL_BASE_X[i];
      tail.push(g);
      tailParent = g;
    });

    // Iconic Armored Triceratops Head + Scalloped Frill + 3 Horns + Parrot Beak
    const head = b.group(upper, 0, 0.11, 0.23);

    // Scalloped frill shield
    const frillGeo = b.extrude([
      [0, -0.06], [0.14, -0.05], [0.21, 0.05], [0.18, 0.18],
      [0.09, 0.25], [0, 0.265], [-0.09, 0.25], [-0.18, 0.18],
      [-0.21, 0.05], [-0.14, -0.05]
    ], 0.026, 0.012, 8);
    const frillGroup = b.group(head, 0, 0.06, -0.01);
    frillGroup.rotation.x = -0.34;
    b.mesh(frillGroup, frillGeo, M.hide);
    // Ochre frill accent spots + scalloped ivory border studs
    [-1, 1].forEach((s) => {
      b.mesh(frillGroup, b.unitSphere, M.frillAccent, [s * 0.11, 0.14, 0.018], [0.055, 0.065, 0.012]);
      b.mesh(frillGroup, b.unitSphere, M.stripe, [s * 0.11, 0.14, 0.024], [0.028, 0.032, 0.01]);
    });
    [-0.95, -0.62, -0.3, 0, 0.3, 0.62, 0.95].forEach((ang) => {
      const sx = Math.sin(ang) * 0.205;
      const sy = 0.09 + Math.cos(ang) * 0.18;
      b.mesh(frillGroup, b.unitCone, M.horn, [sx, sy, 0], [0.02, 0.036, 0.02], [0, 0, -ang]);
    });

    // Head cranium & sloped nasal bridge into beak
    const craniumGeo = b.loft([
      { pos: [0, 0.02, -0.03], rx: 0.115, ry: 0.105 },
      { pos: [0, 0.03, 0.05], rx: 0.112, ry: 0.096, topPinch: 0.18, botFlat: 0.3 },
      { pos: [0, 0.015, 0.14], rx: 0.072, ry: 0.068, topPinch: 0.32, botFlat: 0.4 },
      { pos: [0, -0.01, 0.215], rx: 0.038, ry: 0.044, topPinch: 0.35, botFlat: 0.4 }
    ], 16);
    b.mesh(head, craniumGeo, M.hide);
    // Upper hooked parrot beak
    b.mesh(head, b.unitCone, M.horn, [0, -0.026, 0.22], [0.032, 0.048, 0.036], [2.45, 0, 0]);

    // Two curved ivory brow horns + stout nasal horn
    const browHornGeo = b.loft([
      { pos: [0, 0, 0], rx: 0.03, ry: 0.03 },
      { pos: [0, 0.025, 0.09], rx: 0.022, ry: 0.022 },
      { pos: [0, 0.065, 0.18], rx: 0.013, ry: 0.013 },
      { pos: [0, 0.105, 0.245], rx: 0.004, ry: 0.004 }
    ], 12);
    [-1, 1].forEach((s) => {
      b.mesh(head, browHornGeo, M.horn, [s * 0.068, 0.088, 0.05], [1, 1, 1], [0, s * 0.1, s * -0.08]);
      b.mesh(head, b.unitSphere, M.stripe, [s * 0.082, 0.078, 0.045], [0.024, 0.016, 0.045]);
    });
    b.mesh(head, b.unitCone, M.horn, [0, 0.068, 0.175], [0.022, 0.068, 0.024], [0.42, 0, 0]);

    const eyes = [-1, 1].map((s) => b.addEye(head, [s * 0.094, 0.038, 0.052], {
      radius: 0.026, outward: 0.5, slit: false, irisMat: M.iris
    }));

    // Hinged lower beak jaw
    const jaw = b.group(head, 0, -0.025, 0.06);
    b.mesh(jaw, b.unitSphere, M.belly, [0, -0.008, 0.08], [0.042, 0.022, 0.072]);
    b.mesh(jaw, b.unitSphere, M.mouth, [0, 0.006, 0.075], [0.028, 0.01, 0.055]);

    // 4 sturdy quadruped legs (FL, FR, BL, BR)
    const frontLegGeo = b.loft([
      { pos: [0, 0.01, 0], rx: 0.048, ry: 0.052, rotX: Math.PI / 2 },
      { pos: [0, -0.09, 0.005], rx: 0.04, ry: 0.042, rotX: Math.PI / 2 },
      { pos: [0, -0.174, 0.01], rx: 0.042, ry: 0.046, rotX: Math.PI / 2 }
    ], 12);
    const backLegGeo = b.loft([
      { pos: [0, 0.02, -0.01], rx: 0.056, ry: 0.068, rotX: Math.PI / 2 },
      { pos: [0, -0.09, -0.005], rx: 0.042, ry: 0.048, rotX: Math.PI / 2 },
      { pos: [0, -0.194, 0.01], rx: 0.044, ry: 0.048, rotX: Math.PI / 2 }
    ], 12);

    const addFoot = (leg, footY, toeY) => {
      b.mesh(leg, b.unitSphere, M.hide, [0, footY, 0.012], [0.046, 0.016, 0.054]);
      [-0.024, 0, 0.024].forEach((tx) => {
        b.mesh(leg, b.unitSphere, M.hoof, [tx, toeY, 0.054], [0.013, 0.011, 0.016]);
      });
    };

    const legs = [
      // Front Left, Front Right
      [-1, 1].map((side) => {
        const l = b.group(model, side * 0.104, 0.19, 0.145);
        b.mesh(l, frontLegGeo, M.hide);
        addFoot(l, -0.174, -0.178);
        return l;
      }),
      // Back Left, Back Right
      [-1, 1].map((side) => {
        const l = b.group(model, side * 0.114, 0.21, -0.13);
        b.mesh(l, backLegGeo, M.hide);
        addFoot(l, -0.194, -0.198);
        return l;
      })
    ].flat();

    const shadow = b.makeShadow(0.28, 0.38);
    const rig = { model, shadow, upper, head, jaw, eyes, tail, legs, own: b.own };
    rig.animate = (s) => animate(rig, s);
    return rig;
  }

  function animate(r, s) {
    const { t, mode, modeT, phase, walk, roar, act, held, lookYaw, lid } = s;
    const swing = Math.sin(phase);

    // Diagonal quadruped walk (FL+BR vs FR+BL), plus paw-scrape on front-right leg!
    const isScrape = mode === 'scrape';
    const isGraze = mode === 'graze';
    const scrapePaw = isScrape && modeT < 0.7 ? Math.sin(modeT * 18) * 0.45 * act : 0;
    const paddle = Math.sin(t * 16) * 0.45 * held;

    r.legs[0].rotation.x = swing * 0.42 * walk + paddle;
    r.legs[1].rotation.x = -swing * 0.42 * walk + scrapePaw - paddle;
    r.legs[2].rotation.x = -swing * 0.42 * walk - paddle;
    r.legs[3].rotation.x = swing * 0.42 * walk + paddle;

    // Sturdy barrel roll + charge bow
    const scrapeDip = isScrape ? 0.14 * act : 0;
    const grazeDip = isGraze ? 0.16 * act : 0;
    r.upper.position.y = BODY_Y + Math.sin(t * 1.9) * 0.003 + Math.abs(Math.cos(phase)) * 0.012 * walk - 0.02 * scrapeDip;
    r.upper.rotation.z = swing * 0.045 * walk;
    r.upper.rotation.y = swing * 0.03 * walk;
    r.upper.rotation.x = -0.1 * roar + scrapeDip + grazeDip;

    // Horned head shakes proudly on roar/scrape, dips low to nibble on graze
    const hornShake = (isScrape || roar > 0.2) ? Math.sin(t * 11) * 0.2 * Math.max(roar, isScrape ? act : 0) : 0;
    const grazeBob = isGraze ? Math.sin(modeT * 9) * 0.08 * act : 0;
    r.head.rotation.y = lookYaw + hornShake + swing * 0.04 * walk;
    r.head.rotation.z = hornShake * 0.5;
    r.head.rotation.x = -0.22 * roar + (isScrape ? 0.36 * act : 0) + (isGraze ? 0.45 * act + grazeBob : 0) + 0.15 * held;

    r.jaw.rotation.x = 0.28 * roar + (isGraze ? Math.max(0, Math.sin(modeT * 12)) * 0.22 * act : 0);

    const eyeY = 1 - 0.9 * lid;
    r.eyes[0].scale.y = eyeY;
    r.eyes[1].scale.y = eyeY;

    const wag = 2.2 + 3.5 * walk + 4 * roar;
    for (let i = 0; i < r.tail.length; i++) {
      r.tail[i].rotation.y = Math.sin(t * wag - i * 0.9) * (0.14 + 0.15 * walk) * (0.7 + 0.3 * i);
      r.tail[i].rotation.x = TAIL_BASE_X[i] + Math.sin(t * wag * 0.5 - i) * 0.04;
    }
  }

  function pose(rig) {
    rig.head.rotation.y = 0.22;
    rig.head.rotation.x = 0.12;
  }

  window.AnimalModels.triceratops = { build, pose, TAIL_BASE_X, label: 'Triceratops' };
})();
