// Meta Quest 3 controller workflow (Touch Plus buttons, thumbsticks, and active ray laser).
// Completely inactive unless APP_CONFIG.flags.quest is true, leaving Android touch untouched.
(() => {
  const THREE = AFRAME.THREE;

  const DEFAULT_RAYS = {
    left: { origin: new THREE.Vector3(0.0065, -0.0186, -0.05), direction: new THREE.Vector3(0.1239, -0.5944, -0.7945).normalize() },
    right: { origin: new THREE.Vector3(-0.0065, -0.0186, -0.05), direction: new THREE.Vector3(-0.1239, -0.5944, -0.7945).normalize() }
  };

  AFRAME.registerComponent('quest-controls', {
    init() {
      this.enabled = !!(window.APP_CONFIG && window.APP_CONFIG.flags && window.APP_CONFIG.flags.quest);
      if (!this.enabled) return;

      this.Core = window.DinoCore;
      this.sys = this.el.systems['app-state'];
      this.activeHand = 'right';
      this.grabbingHand = null;
      this.hands = {};
      this.ray = new THREE.Ray();
      this.mat4 = new THREE.Matrix4();
      this.rotMat = new THREE.Matrix4();
      this.hitPos = new THREE.Vector3();
      this.floorPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);

      // Visible laser beam + tip dot for the active aiming hand
      const lineGeo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 0, -4)]);
      const lineMat = new THREE.LineBasicMaterial({ color: 0xb6f2c8, transparent: true, opacity: 0.75 });
      this.beam = new THREE.Line(lineGeo, lineMat);
      this.beam.frustumCulled = false;

      const dotGeo = new THREE.SphereGeometry(0.014, 12, 8);
      const dotMat = new THREE.MeshBasicMaterial({ color: 0xffd23f });
      this.tip = new THREE.Mesh(dotGeo, dotMat);
      this.geos = [lineGeo, dotGeo];
      this.mats = [lineMat, dotMat];

      this.beam.visible = false;
      this.tip.visible = false;
      this.el.object3D.add(this.beam, this.tip);

      this.createHand('left');
      this.createHand('right');

      this.onExit = this.onExit.bind(this);
      this.el.addEventListener('exit-vr', this.onExit);
    },

    remove() {
      if (!this.enabled) return;
      this.el.removeEventListener('exit-vr', this.onExit);
      Object.values(this.hands).forEach((h) => {
        h.listeners.forEach(([ev, fn]) => h.el.removeEventListener(ev, fn));
        if (h.el.parentNode) h.el.parentNode.removeChild(h.el);
      });
      this.el.object3D.remove(this.beam, this.tip);
      this.geos.forEach((g) => g.dispose());
      this.mats.forEach((m) => m.dispose());
    },

    createHand(hand) {
      const el = document.createElement('a-entity');
      el.id = `quest-hand-${hand}`;
      el.setAttribute('meta-touch-controls', `hand: ${hand}; model: true`);
      this.el.appendChild(el);

      const state = {
        hand,
        el,
        connected: false,
        stickX: 0,
        stickY: 0,
        rayOrigin: DEFAULT_RAYS[hand].origin.clone(),
        rayDirection: DEFAULT_RAYS[hand].direction.clone(),
        listeners: []
      };

      const on = {
        controllerconnected: () => {
          state.connected = true;
          if (!this.hands[this.activeHand] || !this.hands[this.activeHand].connected) this.setActiveHand(hand);
        },
        controllerdisconnected: () => {
          state.connected = false;
          state.stickX = 0;
          state.stickY = 0;
          if (this.grabbingHand === hand) {
            this.grabbingHand = null;
            this.el.emit('xr:grabend', {}, false);
          }
          const other = hand === 'left' ? 'right' : 'left';
          if (this.activeHand === hand && this.hands[other] && this.hands[other].connected) this.setActiveHand(other);
        },
        controllermodelready: (e) => {
          const ro = e.detail && e.detail.rayOrigin;
          if (!ro) return;
          if (ro.origin) state.rayOrigin.set(ro.origin.x, ro.origin.y, ro.origin.z);
          if (ro.direction) state.rayDirection.set(ro.direction.x, ro.direction.y, ro.direction.z).normalize();
        },
        triggerdown: () => {
          this.setActiveHand(hand);
          if (window.DinoVoice) window.DinoVoice.unlock();
          if (this.computeHandRay(hand, this.ray)) this.el.emit('xr:select', { ray: this.ray }, false);
        },
        gripdown: () => {
          this.setActiveHand(hand);
          if (window.DinoVoice) window.DinoVoice.unlock();
          if (this.sys.get().phase === 'placed' && this.computeHandRay(hand, this.ray)) {
            this.grabbingHand = hand;
            this.el.emit('xr:grabstart', { ray: this.ray }, false);
          }
        },
        gripup: () => {
          if (this.grabbingHand === hand) {
            this.grabbingHand = null;
            this.el.emit('xr:grabend', {}, false);
          }
        },
        thumbstickmoved: (e) => {
          state.stickX = e.detail && Number.isFinite(e.detail.x) ? e.detail.x : 0;
          state.stickY = e.detail && Number.isFinite(e.detail.y) ? e.detail.y : 0;
        },
        thumbstickdown: () => {
          if (hand === 'left') this.el.emit('quest:toggle-helper', {}, false);
          else this.el.emit('ui:togglemute', {}, false);
        },
        abuttondown: () => {
          const phase = this.sys.get().phase;
          if (phase === 'ready') this.el.emit('ui:place', {}, false);
          else if (phase === 'placed') this.el.emit('ui:trick', {}, false);
        },
        bbuttondown: () => {
          if (this.sys.get().phase === 'placed') this.el.emit('ui:roar', {}, false);
        },
        xbuttondown: () => {
          const dinoEl = document.getElementById('dino');
          const dino = dinoEl && dinoEl.components['cute-dino'];
          const current = dino && dino.activeAnimal ? dino.activeAnimal.id : window.APP_CONFIG.animals[0].id;
          const nextId = this.Core.nextAnimalId(window.APP_CONFIG.animals, current);
          this.el.emit('ui:animal', { id: nextId }, false);
        },
        ybuttondown: () => {
          if (this.sys.get().phase === 'placed') this.el.emit('ui:replace', {}, false);
        }
      };

      Object.keys(on).forEach((ev) => {
        const fn = on[ev].bind(this);
        el.addEventListener(ev, fn);
        state.listeners.push([ev, fn]);
      });

      this.hands[hand] = state;
    },

    setActiveHand(hand) {
      if (this.activeHand === hand) return;
      this.activeHand = hand;
      this.el.emit('quest:hand', { hand }, false);
    },

    onExit() {
      this.grabbingHand = null;
      this.beam.visible = false;
      this.tip.visible = false;
      Object.values(this.hands).forEach((h) => { h.stickX = 0; h.stickY = 0; });
    },

    computeHandRay(hand, outRay) {
      const state = this.hands[hand];
      if (!state || !state.connected) return false;
      const obj = state.el.object3D;
      obj.updateMatrixWorld(true);
      this.mat4.copy(obj.matrixWorld);
      this.rotMat.extractRotation(this.mat4);
      outRay.origin.copy(state.rayOrigin).applyMatrix4(this.mat4);
      outRay.direction.copy(state.rayDirection).applyMatrix4(this.rotMat).normalize();
      return true;
    },

    getActiveRay(outRay) {
      if (!this.enabled) return false;
      if (this.computeHandRay(this.activeHand, outRay)) return true;
      const other = this.activeHand === 'left' ? 'right' : 'left';
      return this.computeHandRay(other, outRay);
    },

    tick(time, timeDelta) {
      if (!this.enabled) return;
      const state = this.sys.get();
      if (state.mode !== 'ar') {
        this.beam.visible = false;
        this.tip.visible = false;
        return;
      }

      const dt = Math.min(timeDelta / 1000, 0.1);
      const hasRay = this.getActiveRay(this.ray);

      // Update laser beam visual
      if (hasRay) {
        let beamLen = 3.5;
        let showTip = false;
        if (state.phase === 'scanning' || state.phase === 'ready') {
          const retEl = document.getElementById('reticle');
          const retComp = retEl && retEl.components['surface-placement'];
          if (retComp && retComp.found) {
            beamLen = Math.min(6, this.ray.origin.distanceTo(retEl.object3D.position));
            this.tip.position.copy(retEl.object3D.position);
            showTip = true;
          }
        } else if (state.phase === 'placed') {
          const dinoEl = document.getElementById('dino');
          const dinoComp = dinoEl && dinoEl.components['cute-dino'];
          this.floorPlane.constant = dinoEl ? -dinoEl.object3D.position.y : 0;
          if (dinoComp && dinoComp.hitTestRay(this.ray)) {
            beamLen = Math.min(6, this.ray.origin.distanceTo(dinoComp.center));
            this.tip.position.copy(this.ray.origin).addScaledVector(this.ray.direction, beamLen);
            showTip = true;
          } else if (this.ray.intersectPlane(this.floorPlane, this.hitPos)) {
            const d = this.ray.origin.distanceTo(this.hitPos);
            if (d <= 8) {
              beamLen = d;
              this.tip.position.copy(this.hitPos);
              showTip = true;
            }
          }
        }
        this.beam.position.copy(this.ray.origin);
        this.hitPos.copy(this.ray.origin).addScaledVector(this.ray.direction, beamLen);
        this.beam.lookAt(this.hitPos);
        this.beam.scale.set(1, 1, beamLen / 4);
        this.beam.visible = true;
        this.tip.visible = showTip;
      } else {
        this.beam.visible = false;
        this.tip.visible = false;
      }

      // Active Grip drag
      if (this.grabbingHand && this.computeHandRay(this.grabbingHand, this.ray)) {
        this.el.emit('xr:grabmove', { ray: this.ray }, false);
      }

      // Thumbstick continuous rotate (X) and scale (Y)
      if (state.phase === 'placed') {
        for (const hand of ['right', 'left']) {
          const h = this.hands[hand];
          if (!h || !h.connected) continue;
          if (Math.abs(h.stickX) > 0.22) {
            this.el.emit('ui:rotate', { delta: -h.stickX * 2.4 * dt }, false);
          }
          if (Math.abs(h.stickY) > 0.22) {
            this.el.emit('ui:scale', { factor: Math.exp(-h.stickY * 1.15 * dt) }, false);
          }
        }
      }
    }
  });
})();
