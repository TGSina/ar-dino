// Shared procedural sculpting & material helpers for animal models.
// Pure `loftData` works in Node for testing; browser helpers attach to `window.DinoParts`.
(function (root, factory) {
  const api = factory(typeof AFRAME !== 'undefined' ? AFRAME.THREE : null);
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.DinoParts = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function (THREE) {
  const TWO_PI = Math.PI * 2;

  /**
   * Builds indexed triangle arrays for an organic lofted tube through cross-section rings.
   * Rings advance along local +Z after Euler XYZ rotation `(rotX, rotY, rotZ)`:
   *   - tail -> snout: rot = 0 with z increasing
   *   - top -> bottom limb: rotX = +PI/2 with y decreasing
   *   - bottom -> top horn: rotX = -PI/2 with y increasing
   */
  function loftData(rings, radialSegs = 16) {
    const ringCount = rings.length;
    const stride = radialSegs + 1;
    const vertCount = ringCount * stride + 2; // +2 for start/end cap centers
    const positions = new Float32Array(vertCount * 3);
    const indices = [];

    for (let i = 0; i < ringCount; i++) {
      const r = rings[i];
      const [px, py, pz] = r.pos;
      const rx = r.rx;
      const ry = r.ry !== undefined ? r.ry : r.rx;
      const cx = Math.cos(r.rotX || 0), sx = Math.sin(r.rotX || 0);
      const cy = Math.cos(r.rotY || 0), sy = Math.sin(r.rotY || 0);
      const cz = Math.cos(r.rotZ || 0), sz = Math.sin(r.rotZ || 0);
      const topPinch = r.topPinch || 0;
      const botFlat = r.botFlat || 0;

      for (let j = 0; j <= radialSegs; j++) {
        const a = (j / radialSegs) * TWO_PI;
        const ca = Math.cos(a), sa = Math.sin(a);
        let lx = rx * ca;
        let ly = ry * sa;
        if (topPinch && sa > 0) lx *= (1 - topPinch * sa);
        if (botFlat && sa < 0) ly *= (1 + botFlat * sa);
        // Apply Euler XYZ rotation (local Z = 0)
        const x1 = lx * cz - ly * sz;
        const y1 = lx * sz + ly * cz;
        const y2 = y1 * cx;
        const z2 = y1 * sx;
        const x3 = x1 * cy + z2 * sy;
        const z3 = -x1 * sy + z2 * cy;
        const idx = (i * stride + j) * 3;
        positions[idx] = px + x3;
        positions[idx + 1] = py + y2;
        positions[idx + 2] = pz + z3;
      }
    }

    for (let i = 0; i < ringCount - 1; i++) {
      for (let j = 0; j < radialSegs; j++) {
        const p00 = i * stride + j;
        const p01 = p00 + 1;
        const p10 = p00 + stride;
        const p11 = p10 + 1;
        indices.push(p00, p01, p10);
        indices.push(p01, p11, p10);
      }
    }

    // End caps
    const startCenter = ringCount * stride;
    const endCenter = startCenter + 1;
    const first = rings[0].pos;
    const last = rings[ringCount - 1].pos;
    positions[startCenter * 3] = first[0];
    positions[startCenter * 3 + 1] = first[1];
    positions[startCenter * 3 + 2] = first[2];
    positions[endCenter * 3] = last[0];
    positions[endCenter * 3 + 1] = last[1];
    positions[endCenter * 3 + 2] = last[2];

    const lastRingOffset = (ringCount - 1) * stride;
    for (let j = 0; j < radialSegs; j++) {
      indices.push(startCenter, j + 1, j);
      indices.push(endCenter, lastRingOffset + j, lastRingOffset + j + 1);
    }

    return { positions, indices };
  }

  function createLoft(rings, radialSegs = 16) {
    const { positions, indices } = loftData(rings, radialSegs);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    return geo;
  }

  /** Creates a closed, beveled 2D silhouette extruded symmetrically along Z. */
  function createExtrudedShape(points, depth, bevel = 0.012, curveSegs = 8) {
    const shape = new THREE.Shape();
    shape.moveTo(points[0][0], points[0][1]);
    for (let i = 1; i < points.length; i++) {
      const p = points[i];
      if (p.length === 4) shape.quadraticCurveTo(p[0], p[1], p[2], p[3]);
      else shape.lineTo(p[0], p[1]);
    }
    shape.closePath();
    const geo = new THREE.ExtrudeGeometry(shape, {
      depth,
      bevelEnabled: bevel > 0,
      bevelThickness: bevel,
      bevelSize: bevel,
      bevelSegments: 2,
      curveSegments: curveSegs
    });
    geo.translate(0, 0, -depth / 2);
    geo.computeVertexNormals();
    return geo;
  }

  /** Per-rig helper factory tracking geometries & materials for clean disposal. */
  function createBuilder() {
    const own = { geos: [], mats: [] };
    const track = (geo) => { own.geos.push(geo); return geo; };
    const mat = (color, roughness = 0.7, metalness = 0.04) => {
      const m = new THREE.MeshStandardMaterial({ color, roughness, metalness });
      own.mats.push(m);
      return m;
    };
    const group = (parent, x = 0, y = 0, z = 0) => {
      const g = new THREE.Group();
      g.position.set(x, y, z);
      if (parent) parent.add(g);
      return g;
    };
    const mesh = (parent, geo, material, pos = [0, 0, 0], scl = [1, 1, 1], rot = null) => {
      const m = new THREE.Mesh(geo, material);
      m.position.set(pos[0], pos[1], pos[2]);
      m.scale.set(scl[0], scl[1], scl[2]);
      if (rot) m.rotation.set(rot[0], rot[1], rot[2]);
      parent.add(m);
      return m;
    };

    const unitSphere = track(new THREE.SphereGeometry(1, 18, 12));
    const unitCone = track(new THREE.ConeGeometry(1, 1, 8));

    /** Expressive multi-layered eye (sclera, iris, pupil, specular glint) for blinking. */
    const addEye = (parent, pos, opts = {}) => {
      const r = opts.radius || 0.032;
      const side = pos[0] >= 0 ? 1 : -1;
      const outDir = opts.outward !== undefined ? opts.outward : 0.35;
      const scleraMat = opts.scleraMat || mat(0xfff9ee, 0.25, 0.02);
      const irisMat = opts.irisMat || mat(0xe69f28, 0.2, 0.05);
      const pupilMat = opts.pupilMat || mat(0x14121d, 0.12, 0.05);
      const glintMat = opts.glintMat || mat(0xffffff, 0.08, 0.0);

      const g = group(parent, pos[0], pos[1], pos[2]);
      g.rotation.y = side * outDir;
      mesh(g, unitSphere, scleraMat, [0, 0, 0], [r, r, r * 0.9]);
      mesh(g, unitSphere, irisMat, [0, 0, r * 0.42], [r * 0.72, r * 0.74, r * 0.56]);
      mesh(g, unitSphere, pupilMat, [0, 0, r * 0.65], [opts.slit ? r * 0.3 : r * 0.46, r * 0.54, r * 0.38]);
      mesh(g, unitSphere, glintMat, [side * r * 0.2, r * 0.24, r * 0.88], [r * 0.18, r * 0.18, r * 0.12]);
      return g;
    };

    const makeShadow = (rx = 0.34, rz = 0.42) => {
      const shadowGeo = track(new THREE.CircleGeometry(1, 24));
      shadowGeo.rotateX(-Math.PI / 2);
      const shadowMat = new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.28, depthWrite: false });
      own.mats.push(shadowMat);
      const s = new THREE.Mesh(shadowGeo, shadowMat);
      s.position.y = 0.003;
      s.scale.set(rx, 1, rz);
      s.userData.noExport = true;
      s.userData.baseRx = rx;
      s.userData.baseRz = rz;
      return s;
    };

    return { own, track, mat, group, mesh, loft: (r, seg) => track(createLoft(r, seg)), extrude: (p, d, b, c) => track(createExtrudedShape(p, d, b, c)), unitSphere, unitCone, addEye, makeShadow };
  }

  return { loftData, createLoft, createExtrudedShape, createBuilder };
});
