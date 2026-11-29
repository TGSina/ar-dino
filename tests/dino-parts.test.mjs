import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const P = require('../js/models/dino-parts.js');

function signedVolume(positions, indices) {
  let vol = 0;
  for (let i = 0; i < indices.length; i += 3) {
    const a = indices[i] * 3, b = indices[i + 1] * 3, c = indices[i + 2] * 3;
    const ax = positions[a], ay = positions[a + 1], az = positions[a + 2];
    const bx = positions[b], by = positions[b + 1], bz = positions[b + 2];
    const cx = positions[c], cy = positions[c + 1], cz = positions[c + 2];
    vol += (ax * (by * cz - bz * cy) + ay * (bz * cx - bx * cz) + az * (bx * cy - by * cx)) / 6;
  }
  return vol;
}

function assertValidOutwardLoft(rings, label) {
  const { positions, indices } = P.loftData(rings, 12);
  const vertCount = positions.length / 3;
  for (let i = 0; i < positions.length; i++) {
    assert.ok(Number.isFinite(positions[i]), `${label}: non-finite coordinate`);
  }
  for (const idx of indices) {
    assert.ok(idx >= 0 && idx < vertCount, `${label}: index out of range`);
  }
  const vol = signedVolume(positions, indices);
  assert.ok(vol > 0, `${label}: expected outward winding (signedVolume > 0), got ${vol}`);
}

test('loftData produces outward winding along +Z spine', () => {
  assertValidOutwardLoft([
    { pos: [0, 0, -0.2], rx: 0.05, ry: 0.05 },
    { pos: [0, 0, 0.0], rx: 0.12, ry: 0.12 },
    { pos: [0, 0, 0.2], rx: 0.06, ry: 0.06 }
  ], '+Z spine');
});

test('loftData produces outward winding along downward limb (rotX = +PI/2)', () => {
  assertValidOutwardLoft([
    { pos: [0, 0.0, 0], rx: 0.06, ry: 0.07, rotX: Math.PI / 2 },
    { pos: [0, -0.1, 0], rx: 0.04, ry: 0.05, rotX: Math.PI / 2 },
    { pos: [0, -0.2, 0], rx: 0.03, ry: 0.03, rotX: Math.PI / 2 }
  ], 'downward limb');
});

test('loftData produces outward winding along rising neck (rotX < 0)', () => {
  assertValidOutwardLoft([
    { pos: [0, 0.05, 0.15], rx: 0.07, ry: 0.07, rotX: -0.35 },
    { pos: [0, 0.12, 0.20], rx: 0.05, ry: 0.05, rotX: -0.55 },
    { pos: [0, 0.18, 0.24], rx: 0.04, ry: 0.04, rotX: -0.2 }
  ], 'rising neck');
});
