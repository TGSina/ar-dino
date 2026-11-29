// Multi-species procedural dinosaur component with species-specific movements,
// autonomous behaviors, reactions, hopping, blinking, and a dynamic ground shadow.
// Facing direction is local +Z. Units: meters, radians.
// Listens on its own entity for: dino:place, dino:move, dino:walkto, dino:rotate, dino:setscale,
// dino:poke, dino:trick, dino:grab, dino:release, dino:reset. Emits: dino:roared.
(() => {
  const THREE = AFRAME.THREE;
  const Core = window.DinoCore;
  const Voice = window.DinoVoice;
  const CFG = window.APP_CONFIG.dino;
  const ANIMALS = window.APP_CONFIG.animals;

  const SPECIAL_MODES = new Set(['sniff', 'chomp', 'pounce', 'flutter', 'graze', 'scrape']);

  AFRAME.registerComponent('cute-dino', {
    schema: {
      wander: { default: true }
    },

    init() {
      this.rigs = {};
      this.rig = null;
      this.activeAnimal = null;
      this.el.object3D.visible = false;

      this.placed = false;
      this.userScale = CFG.startScale;
      this.yaw = 0;
      this.home = { x: 0, z: 0 };
      this.target = { x: 0, z: 0 };
      this.mode = 'idle';
      this.modeT = 0;
      this.modeDur = 1;
      this.lastKind = '';
      this.userWalk = false;
      this.t = 0;
      this.phase = 0;
      this.stepIdx = 0;
      this.walk = 0;
      this.roarAmt = 0;
      this.actAmt = 0;
      this.heldAmt = 0;
      this.lookYaw = 0;
      this.pop = 1;
      this.hopY = 0;
      this.hopV = 0;
      this.lift = 0;
      this.trickSpin = 0;
      this.trickLeaped = false;
      this.blinkT = 2;
      this.blinkAmt = 0;
      this.center = new THREE.Vector3();
      this.animState = {
        t: 0, dt: 0, mode: 'idle', modeT: 0, modeDur: 1,
        phase: 0, walk: 0, roar: 0, act: 0, held: 0, lookYaw: 0, lid: 0
      };

      this.handlers = {
        'dino:place': this.onPlace.bind(this),
        'dino:move': this.onMove.bind(this),
        'dino:walkto': this.onWalkTo.bind(this),
        'dino:rotate': this.onRotate.bind(this),
        'dino:setscale': this.onSetScale.bind(this),
        'dino:poke': this.onPoke.bind(this),
        'dino:trick': this.onTrick.bind(this),
        'dino:grab': this.onGrab.bind(this),
        'dino:release': this.onRelease.bind(this),
        'dino:reset': this.onReset.bind(this)
      };
      Object.keys(this.handlers).forEach((n) => this.el.addEventListener(n, this.handlers[n]));
      this.onAnimalSelected = this.onAnimalSelected.bind(this);
      this.el.sceneEl.addEventListener('ui:animal', this.onAnimalSelected);

      this.applyAnimal(ANIMALS[0].id);
      this.applyScale();
    },

    remove() {
      Object.keys(this.handlers).forEach((n) => this.el.removeEventListener(n, this.handlers[n]));
      this.el.sceneEl.removeEventListener('ui:animal', this.onAnimalSelected);
      if (this.el.getObject3D('dino')) this.el.removeObject3D('dino');
      if (this.el.getObject3D('dino-shadow')) this.el.removeObject3D('dino-shadow');
      Object.values(this.rigs).forEach((rig) => {
        rig.own.geos.forEach((g) => g.dispose());
        rig.own.mats.forEach((m) => m.dispose());
      });
      this.rigs = {};
    },

    // ---------- public helpers (used by dino-controller) ----------
    /** True if a world-space ray passes near the dino (generous sphere; cheaper than mesh raycasting). */
    hitTestRay(ray) {
      const a = this.activeAnimal || CFG;
      const p = this.el.object3D.position;
      this.center.set(p.x, p.y + a.hitCenterY * this.userScale, p.z);
      const minR = ray.origin.distanceTo(this.center) * 0.05;
      const r = Math.max(a.hitRadius * this.userScale, minR);
      return ray.distanceSqToPoint(this.center) <= r * r;
    },

    voicePitch() {
      return Core.voicePitch(this.userScale);
    },

    getOrBuildRig(modelKey) {
      if (!this.rigs[modelKey]) {
        const def = window.AnimalModels[modelKey] || window.AnimalModels.dino;
        this.rigs[modelKey] = def.build();
      }
      return this.rigs[modelKey];
    },

    applyAnimal(id) {
      const animal = ANIMALS.find((item) => item.id === id) || ANIMALS[0];
      if (!animal) return;
      const wasActive = !!this.activeAnimal;
      this.activeAnimal = animal;
      Voice.setProfile(animal.voice);

      const nextRig = this.getOrBuildRig(animal.modelKey);
      if (nextRig !== this.rig) {
        this.rig = nextRig;
        this.el.setObject3D('dino', nextRig.model);
        this.el.setObject3D('dino-shadow', nextRig.shadow);
      }

      if (wasActive && this.placed) {
        this.pop = 0.25;
        this.hopV = 0.85;
        this.trickSpin = 0;
        this.setMode('idle', 0.8);
        Voice.squeak(this.voicePitch());
      }
      this.el.sceneEl.emit('animal:changed', {
        id: animal.id,
        label: animal.label,
        trickLabel: animal.trickLabel
      }, false);
    },

    onAnimalSelected(e) {
      this.applyAnimal(e.detail.id);
    },

    // ---------- event handlers ----------
    onPlace(e) {
      const d = e.detail;
      this.el.object3D.position.set(d.x, d.y, d.z);
      this.yaw = d.yaw || 0;
      this.home.x = this.target.x = d.x;
      this.home.z = this.target.z = d.z;
      this.placed = true;
      this.el.object3D.visible = true;
      this.pop = 0;
      this.userWalk = false;
      this.trickSpin = 0;
      this.startRoar();
    },

    onReset() {
      this.placed = false;
      this.userWalk = false;
      this.walk = 0;
      this.roarAmt = 0;
      this.actAmt = 0;
      this.heldAmt = 0;
      this.hopY = 0;
      this.hopV = 0;
      this.lift = 0;
      this.trickSpin = 0;
      this.el.object3D.visible = false;
      this.setMode('idle', 1);
      Voice.stop();
    },

    onMove(e) {
      const p = this.el.object3D.position;
      p.x = e.detail.x;
      p.z = e.detail.z;
      this.home.x = this.target.x = p.x;
      this.home.z = this.target.z = p.z;
    },

    onWalkTo(e) {
      this.target.x = this.home.x = e.detail.x;
      this.target.z = this.home.z = e.detail.z;
      this.userWalk = true;
      this.setMode('walk', 20);
      Voice.squeak(this.voicePitch());
    },

    onRotate(e) {
      this.yaw += e.detail.delta;
      if (this.mode !== 'held') this.setMode('idle', 2);
    },

    onSetScale(e) {
      this.userScale = Core.clamp(e.detail.scale, CFG.minScale, CFG.maxScale);
      this.applyScale();
    },

    onPoke() {
      if (this.mode !== 'held') this.startRoar();
    },

    onTrick() {
      if (this.mode === 'held') return;
      const trick = this.activeAnimal ? this.activeAnimal.trick : 'roar';
      if (trick === 'roar') {
        this.trickSpin = Math.PI * 2;
        this.startRoar();
      } else {
        this.startAction(trick);
      }
    },

    onGrab() {
      this.setMode('held', 1e9);
      Voice.squeak(this.voicePitch() * 1.2);
    },

    onRelease() {
      this.hopV = 0.6;
      this.setMode('idle', 1.2);
    },

    // ---------- behavior ----------
    applyScale() {
      this.el.object3D.scale.setScalar(this.userScale);
    },

    setMode(mode, dur) {
      this.mode = mode;
      this.modeT = 0;
      this.modeDur = dur;
      this.trickLeaped = false;
    },

    startRoar() {
      this.setMode('roar', 1.1);
      this.hopV = this.activeAnimal && this.activeAnimal.id === 'triceratops' ? 0.9 : 1.5;
      Voice.roar(this.voicePitch());
      this.el.emit('dino:roared', {}, false);
    },

    startAction(kind) {
      const durs = { sniff: 1.5, chomp: 1.0, pounce: 0.95, flutter: 1.1, graze: 1.5, scrape: 1.2 };
      this.setMode(kind, durs[kind] || 1.1);
      if (kind === 'chomp') this.hopV = 1.15;
      else if (kind === 'flutter') this.hopV = 1.1;
      Voice.action(kind, this.voicePitch());
    },

    startWander() {
      const baseR = this.activeAnimal ? this.activeAnimal.wanderRadius : CFG.wanderRadius;
      const R = Math.max(0.3, baseR * (0.5 + 0.5 * this.userScale));
      const t = Core.pickWanderTarget(this.home.x, this.home.z, R * 0.35, R, Math.random(), Math.random());
      this.target.x = t.x;
      this.target.z = t.z;
      this.userWalk = false;
      this.setMode('walk', 12);
    },

    nextBehavior() {
      if (!this.data.wander) { this.setMode('idle', 2); return; }
      const id = this.activeAnimal ? this.activeAnimal.id : 'classic-dino';
      const next = Core.chooseSpeciesBehavior(id, this.lastKind, Math.random());
      this.lastKind = next;
      if (next === 'walk') this.startWander();
      else if (next === 'look') this.setMode('look', 2.2);
      else if (next === 'grumble') { this.setMode('grumble', 1.1); Voice.grumble(this.voicePitch()); }
      else if (next === 'roar') this.startRoar();
      else this.startAction(next);
    },

    updateWalk(dt) {
      const a = this.activeAnimal || CFG;
      const p = this.el.object3D.position;
      const dx = this.target.x - p.x;
      const dz = this.target.z - p.z;
      const dist = Math.hypot(dx, dz);
      const step = a.walkSpeed * this.userScale * dt;
      if (dist <= Math.max(step, 0.02 * this.userScale) || this.modeT > this.modeDur) {
        if (this.userWalk) { this.hopV = 1.0; Voice.squeak(this.voicePitch()); }
        this.userWalk = false;
        this.setMode('idle', 0.7 + Math.random() * 1.3);
        return;
      }
      const desired = Core.yawToTarget(dx, dz);
      this.yaw = Core.stepAngle(this.yaw, desired, a.turnSpeed * dt);
      if (Math.abs(Core.shortestAngle(this.yaw, desired)) < 0.7) {
        p.x += Math.sin(this.yaw) * step;
        p.z += Math.cos(this.yaw) * step;
      }
    },

    updateSpecialMotion(dt) {
      // Raptor pounce springs forward after crouch; Triceratops scrape lunges after pawing.
      if (this.mode === 'pounce') {
        if (!this.trickLeaped && this.modeT >= 0.28) {
          this.trickLeaped = true;
          this.hopV = 1.9;
        }
        if (this.modeT >= 0.28 && this.modeT <= 0.7) {
          const p = this.el.object3D.position;
          const dash = 0.65 * this.userScale * dt;
          p.x += Math.sin(this.yaw) * dash;
          p.z += Math.cos(this.yaw) * dash;
        }
      } else if (this.mode === 'scrape') {
        if (!this.trickLeaped && this.modeT >= 0.58) {
          this.trickLeaped = true;
          this.hopV = 0.95;
        }
        if (this.modeT >= 0.58 && this.modeT <= 0.95) {
          const p = this.el.object3D.position;
          const dash = 0.42 * this.userScale * dt;
          p.x += Math.sin(this.yaw) * dash;
          p.z += Math.cos(this.yaw) * dash;
        }
      }
    },

    tick(time, timeDelta) {
      if (!this.placed || !this.rig) return;
      const dt = Math.min(timeDelta / 1000, 0.1);
      this.t += dt;
      this.modeT += dt;
      if (this.mode === 'walk') this.updateWalk(dt);
      else {
        this.updateSpecialMotion(dt);
        if (this.mode !== 'held' && this.modeT >= this.modeDur) this.nextBehavior();
      }
      this.animate(dt);
    },

    // ---------- animation (allocation-free) ----------
    animate(dt) {
      const r = this.rig;
      const a = this.activeAnimal || CFG;
      const t = this.t;
      const k = Math.min(1, dt * 8);

      this.walk += ((this.mode === 'walk' ? 1 : 0) - this.walk) * k;
      this.roarAmt += ((this.mode === 'roar' ? 1 : 0) - this.roarAmt) * Math.min(1, dt * 10);
      this.actAmt += ((SPECIAL_MODES.has(this.mode) ? 1 : 0) - this.actAmt) * Math.min(1, dt * 10);
      this.heldAmt += ((this.mode === 'held' ? 1 : 0) - this.heldAmt) * k;
      this.phase += dt * a.stepRate * this.walk;

      // Footsteps
      const idx = Math.floor(this.phase / Math.PI);
      if (idx !== this.stepIdx) {
        this.stepIdx = idx;
        if (this.walk > 0.6) Voice.stomp(this.voicePitch());
      }

      // Look yaw & blink
      const lookTarget = this.mode === 'look' ? Math.sin(this.modeT * 2.4) * 0.78 : 0;
      this.lookYaw += (lookTarget - this.lookYaw) * Math.min(1, dt * 6);
      this.blinkT -= dt;
      if (this.blinkT <= 0) { this.blinkT = 2 + Math.random() * 3; this.blinkAmt = 1; }
      this.blinkAmt = Math.max(0, this.blinkAmt - dt * 7);
      const lid = this.blinkAmt > 0 ? Math.sin(this.blinkAmt * Math.PI) : 0;

      const s = this.animState;
      s.t = t;
      s.dt = dt;
      s.mode = this.mode;
      s.modeT = this.modeT;
      s.modeDur = this.modeDur;
      s.phase = this.phase;
      s.walk = this.walk;
      s.roar = this.roarAmt;
      s.act = this.actAmt;
      s.held = this.heldAmt;
      s.lookYaw = this.lookYaw;
      s.lid = lid;
      if (r.animate) r.animate(s);

      // Hop physics + lift while held
      if (this.hopV !== 0 || this.hopY > 0) {
        this.hopV -= 7 * dt;
        this.hopY += this.hopV * dt;
        if (this.hopY <= 0) { this.hopY = 0; this.hopV = 0; }
      }
      this.lift += ((this.mode === 'held' ? 0.12 : 0) - this.lift) * Math.min(1, dt * 10);
      r.model.position.y = this.hopY + this.lift;

      // Optional joyful spin for Classic Dino trick
      if (this.trickSpin > 0) {
        const dSpin = Math.min(this.trickSpin, dt * 10);
        this.trickSpin -= dSpin;
        r.model.rotation.y += dSpin;
      } else {
        r.model.rotation.y = 0;
      }

      // Pop-in (spawn) + roar/grumble shake
      if (this.pop < 1) this.pop = Math.min(1, this.pop + dt / 0.6);
      const pop = Core.easeOutBack(this.pop);
      const pulse = Math.sin(t * 34) * 0.022 * this.roarAmt + (this.mode === 'grumble' ? Math.sin(t * 30) * 0.018 : 0);
      r.model.scale.set(pop * (1 + pulse), pop * (1 - pulse), pop * (1 + pulse));

      // Ground shadow
      const lifted = this.hopY + this.lift;
      const ss = pop / (1 + lifted * 4);
      const baseRx = r.shadow.userData.baseRx || 0.34;
      const baseRz = r.shadow.userData.baseRz || 0.42;
      r.shadow.scale.set(baseRx * ss, 1, baseRz * ss);
      r.shadow.material.opacity = 0.28 / (1 + lifted * 3);

      this.el.object3D.rotation.y = this.yaw;
    }
  });
})();
