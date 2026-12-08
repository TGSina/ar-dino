// Surface ("plane") detection via WebXR hit-test + a pulsing reticle.
// ARCore tracks real-world planes; hit-test asks "where does the ray from the screen centre hit one?".
// Only near-horizontal hits count (floors, tables), so the dino never spawns on walls.
// If hit-test is unavailable the reticle falls back to an approximate spot in front of the camera.
// Put this on a hidden entity. Other code reads the result with getPlacement(outVec3).
AFRAME.registerComponent('surface-placement', {
  schema: { minUp: { default: 0.8 } }, // how upright the surface normal must be (1 = perfectly horizontal)

  init() {
    const THREE = AFRAME.THREE;
    this.sys = this.el.sceneEl.systems['app-state'];
    this.isQuest = !!(window.APP_CONFIG && window.APP_CONFIG.flags && window.APP_CONFIG.flags.quest);
    this.source = null;
    this.sourceSpace = null;
    this.session = null;
    this.found = false;
    this.hitUnavailable = false;
    this.mat4 = new THREE.Matrix4();
    this.camPos = new THREE.Vector3();
    this.camDir = new THREE.Vector3();
    this.ray = new THREE.Ray();
    this.floorPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    this.floorHit = new THREE.Vector3();

    // Reticle visuals: ring + dot lying flat in the local XZ plane
    const ringGeo = new THREE.RingGeometry(0.12, 0.15, 32);
    ringGeo.rotateX(-Math.PI / 2);
    const dotGeo = new THREE.CircleGeometry(0.025, 16);
    dotGeo.rotateX(-Math.PI / 2);
    this.mat = new THREE.MeshBasicMaterial({ color: 0xffe066, transparent: true, opacity: 0.95, side: THREE.DoubleSide, depthTest: false });
    this.geos = [ringGeo, dotGeo];
    this.group = new THREE.Group();
    const ring = new THREE.Mesh(ringGeo, this.mat);
    const dot = new THREE.Mesh(dotGeo, this.mat);
    ring.renderOrder = dot.renderOrder = 999;
    this.group.add(ring, dot);
    this.el.setObject3D('reticle', this.group);
    this.el.object3D.visible = false;

    this.onEnter = this.onEnter.bind(this);
    this.onExit = this.onExit.bind(this);
    this.onInputSources = this.onInputSources.bind(this);
    this.el.sceneEl.addEventListener('enter-vr', this.onEnter);
    this.el.sceneEl.addEventListener('exit-vr', this.onExit);
    if (this.isQuest) this.el.sceneEl.addEventListener('quest:hand', this.onInputSources);
  },

  remove() {
    this.el.sceneEl.removeEventListener('enter-vr', this.onEnter);
    this.el.sceneEl.removeEventListener('exit-vr', this.onExit);
    if (this.isQuest) this.el.sceneEl.removeEventListener('quest:hand', this.onInputSources);
    this.releaseSource();
    this.el.removeObject3D('reticle');
    this.geos.forEach((g) => g.dispose());
    this.mat.dispose();
  },

  requestHitSource(session, space) {
    if (!session || this.session !== session || this.sourceSpace === space) return;
    if (this.source) {
      try { this.source.cancel(); } catch (e) { /* already gone */ }
      this.source = null;
    }
    this.sourceSpace = space;
    session.requestHitTestSource({ space })
      .then((source) => {
        if (this.session !== session || this.sourceSpace !== space) { source.cancel(); return; }
        this.source = source;
      })
      .catch((err) => {
        if (this.session !== session) return;
        console.warn('WebXR hit-test unavailable, using approximate placement', err);
        this.hitUnavailable = true;
        this.el.sceneEl.emit('placement:unavailable', {}, false);
      });
  },

  onInputSources() {
    if (!this.isQuest || !this.session) return;
    const quest = this.el.sceneEl.components['quest-controls'];
    const hand = quest ? quest.activeHand : 'right';
    const sources = Array.from(this.session.inputSources || []);
    const match = sources.find((s) => s.targetRayMode === 'tracked-pointer' && s.handedness === hand) ||
                  sources.find((s) => s.targetRayMode === 'tracked-pointer');
    if (match && match.targetRaySpace) this.requestHitSource(this.session, match.targetRaySpace);
  },

  onEnter() {
    const sceneEl = this.el.sceneEl;
    const xr = sceneEl.renderer.xr;
    const session = xr.getSession && xr.getSession();
    if (!session || session.environmentBlendMode === 'opaque') return; // not an AR session
    this.session = session;
    this.sourceSpace = null;
    this.hitUnavailable = false;
    if (this.isQuest) {
      session.addEventListener('inputsourceschange', this.onInputSources);
      this.onInputSources();
    }
    if (!this.sourceSpace) {
      session.requestReferenceSpace('viewer')
        .then((space) => {
          if (!this.sourceSpace) this.requestHitSource(session, space);
        })
        .catch((err) => {
          console.warn('WebXR hit-test unavailable, using approximate placement', err);
          this.hitUnavailable = true;
          sceneEl.emit('placement:unavailable', {}, false);
        });
    }
    session.addEventListener('end', () => this.releaseSource(), { once: true });
  },

  onExit() {
    this.releaseSource();
  },

  releaseSource() {
    if (this.session) {
      this.session.removeEventListener('inputsourceschange', this.onInputSources);
    }
    if (this.source) {
      try { this.source.cancel(); } catch (e) { /* already gone */ }
      this.source = null;
    }
    this.sourceSpace = null;
    this.session = null;
    this.found = false;
    this.el.object3D.visible = false;
  },

  /** Copies the current reticle position into outVec3. Returns false if no surface is targeted. */
  getPlacement(outVec3) {
    if (!this.found) return false;
    outVec3.copy(this.el.object3D.position);
    return true;
  },

  tick(time) {
    const phase = this.sys.get().phase;
    const obj = this.el.object3D;
    if (phase !== 'scanning' && phase !== 'ready') {
      if (obj.visible) obj.visible = false;
      this.found = false;
      return;
    }

    const sceneEl = this.el.sceneEl;
    const xr = sceneEl.renderer.xr;
    let found = false;

    if (this.source) {
      const frame = sceneEl.frame || (xr.getFrame && xr.getFrame());
      const refSpace = xr.getReferenceSpace();
      if (frame && refSpace) {
        const results = frame.getHitTestResults(this.source);
        for (let i = 0; i < results.length; i++) {
          const pose = results[i].getPose(refSpace);
          if (!pose) continue;
          this.mat4.fromArray(pose.transform.matrix);
          if (this.mat4.elements[5] < this.data.minUp) continue; // skip walls and steep slopes
          this.mat4.decompose(obj.position, obj.quaternion, obj.scale);
          found = true;
          break;
        }
      }
    } else if (this.hitUnavailable && !this.isQuest) {
      found = this.updateFallback();
    }
    if (!found && this.isQuest) {
      found = this.updateQuestFloor();
    }

    if (found !== this.found) {
      this.found = found;
      obj.visible = found;
      this.sys.dispatch(found ? 'surface-found' : 'surface-lost');
    }
    if (found) this.group.scale.setScalar(1 + 0.07 * Math.sin(time / 220));
  },

  // Approximation: 1.5 m ahead of the camera, 1.2 m below it.
  updateFallback() {
    const cam = this.el.sceneEl.camera;
    if (!cam) return false;
    cam.getWorldPosition(this.camPos);
    cam.getWorldDirection(this.camDir);
    this.camDir.y = 0;
    if (this.camDir.lengthSq() < 1e-4) this.camDir.set(0, 0, -1);
    this.camDir.normalize();
    const obj = this.el.object3D;
    obj.position.set(this.camPos.x + this.camDir.x * 1.5, this.camPos.y - 1.2, this.camPos.z + this.camDir.z * 1.5);
    obj.quaternion.identity();
    return true;
  },

  // Meta Quest local-floor fallback: intersect active controller ray (or headset gaze) with y = 0.
  updateQuestFloor() {
    const sceneEl = this.el.sceneEl;
    const cam = sceneEl.camera;
    if (!cam) return false;
    cam.getWorldPosition(this.camPos);
    const quest = sceneEl.components['quest-controls'];
    if (!quest || !quest.getActiveRay(this.ray)) {
      this.ray.origin.copy(this.camPos);
      cam.getWorldDirection(this.ray.direction);
    }
    if (this.ray.direction.y >= -0.04) return false;
    const hit = this.ray.intersectPlane(this.floorPlane, this.floorHit);
    if (!hit) return false;
    const dist = Math.hypot(hit.x - this.camPos.x, hit.z - this.camPos.z);
    if (dist < 0.35 || dist > 6.5) return false;
    const obj = this.el.object3D;
    obj.position.copy(hit);
    obj.quaternion.identity();
    return true;
  }
});
