// Floating 3D helper card rendered inside the Meta Quest 3 passthrough view.
// Completely inactive unless APP_CONFIG.flags.quest is true.
(() => {
  const THREE = AFRAME.THREE;

  AFRAME.registerComponent('quest-helper', {
    init() {
      this.enabled = !!(window.APP_CONFIG && window.APP_CONFIG.flags && window.APP_CONFIG.flags.quest);
      if (!this.enabled) return;

      this.sys = this.el.systems['app-state'];
      this.userVisible = true;
      this.muted = window.DinoVoice ? window.DinoVoice.isMuted() : false;
      this.animalLabel = window.APP_CONFIG.animals[0].label;
      this.trickLabel = window.APP_CONFIG.animals[0].trickLabel;
      this.dirty = true;
      this.snap = true;

      this.camPos = new THREE.Vector3();
      this.camDir = new THREE.Vector3();
      this.leftVec = new THREE.Vector3();
      this.targetPos = new THREE.Vector3();
      this.up = new THREE.Vector3(0, 1, 0);

      this.canvas = document.createElement('canvas');
      this.canvas.width = 800;
      this.canvas.height = 500;
      this.ctx = this.canvas.getContext('2d');

      this.tex = new THREE.CanvasTexture(this.canvas);
      this.tex.colorSpace = THREE.SRGBColorSpace;
      this.geo = new THREE.PlaneGeometry(0.46, 0.2875);
      this.mat = new THREE.MeshBasicMaterial({ map: this.tex, transparent: true, depthTest: false });
      this.mesh = new THREE.Mesh(this.geo, this.mat);
      this.mesh.renderOrder = 998;
      this.mesh.visible = false;
      this.el.object3D.add(this.mesh);

      this.markDirty = () => { this.dirty = true; };
      this.onState = (e) => {
        if (e.detail.prev.phase === 'idle' && e.detail.next.phase !== 'idle') this.snap = true;
        this.dirty = true;
      };
      this.onAnimal = (e) => {
        this.animalLabel = e.detail.label || this.animalLabel;
        this.trickLabel = e.detail.trickLabel || this.trickLabel;
        this.dirty = true;
      };
      this.onMuted = (e) => {
        this.muted = !!(e.detail && e.detail.muted);
        this.dirty = true;
      };
      this.onToggle = () => {
        this.userVisible = !this.userVisible;
        if (this.userVisible) this.snap = true;
      };

      this.el.addEventListener('app:state-changed', this.onState);
      this.el.addEventListener('animal:changed', this.onAnimal);
      this.el.addEventListener('ui:muted', this.onMuted);
      this.el.addEventListener('quest:toggle-helper', this.onToggle);
    },

    remove() {
      if (!this.enabled) return;
      this.el.removeEventListener('app:state-changed', this.onState);
      this.el.removeEventListener('animal:changed', this.onAnimal);
      this.el.removeEventListener('ui:muted', this.onMuted);
      this.el.removeEventListener('quest:toggle-helper', this.onToggle);
      this.el.object3D.remove(this.mesh);
      this.geo.dispose();
      this.mat.dispose();
      this.tex.dispose();
    },

    roundRect(ctx, x, y, w, h, r, fill, stroke) {
      ctx.beginPath();
      ctx.moveTo(x + r, y);
      ctx.lineTo(x + w - r, y);
      ctx.quadraticCurveTo(x + w, y, x + w, y + r);
      ctx.lineTo(x + w, y + h - r);
      ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
      ctx.lineTo(x + r, y + h);
      ctx.quadraticCurveTo(x, y + h, x, y + h - r);
      ctx.lineTo(x, y + r);
      ctx.quadraticCurveTo(x, y, x + r, y);
      ctx.closePath();
      if (fill) { ctx.fillStyle = fill; ctx.fill(); }
      if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 2; ctx.stroke(); }
    },

    draw() {
      this.dirty = false;
      const ctx = this.ctx;
      const W = 640;
      const H = 400;
      const state = this.sys.get();

      ctx.save();
      ctx.setTransform(1.25, 0, 0, 1.25, 0, 0);
      ctx.clearRect(0, 0, W, H);
      this.roundRect(ctx, 6, 6, W - 12, H - 12, 26, 'rgba(15, 61, 62, 0.9)', 'rgba(182, 242, 200, 0.55)');

      // Header: active dinosaur + audio status
      ctx.fillStyle = '#ffd23f';
      ctx.font = 'bold 26px system-ui, sans-serif';
      ctx.fillText(`AR Dino  •  ${this.animalLabel}`, 28, 46);

      ctx.fillStyle = '#b6f2c8';
      ctx.font = 'bold 20px system-ui, sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText(this.muted ? 'Muted' : 'Sound ON', W - 28, 45);
      ctx.textAlign = 'left';

      // Phase status banner
      let prompt = 'Point controller at floor to aim ring';
      if (state.phase === 'ready') prompt = 'Pull Trigger (or A) to place dino here!';
      else if (state.phase === 'placed') prompt = 'Trigger: Walk / Roar  •  Hold Grip: Move Dino';

      this.roundRect(ctx, 24, 66, W - 48, 48, 14, 'rgba(255, 255, 255, 0.12)');
      ctx.fillStyle = '#f7fff9';
      ctx.font = 'bold 20px system-ui, sans-serif';
      ctx.fillText(prompt, 40, 97);

      // 2-column controller cheat sheet
      const rows = [
        ['Trigger', 'Place / Walk / Roar', 'A', this.trickLabel || 'Trick'],
        ['Grip', 'Hold to Move Dino', 'B', 'Roar'],
        ['Stick', 'Rotate & Resize', 'X', 'Next Dino'],
        ['L-Click', 'Hide / Show Help', 'Y', 'New Spot']
      ];

      rows.forEach(([k1, v1, k2, v2], i) => {
        const y = 140 + i * 54;
        this.drawBinding(ctx, 26, y, 88, k1, v1);
        this.drawBinding(ctx, 338, y, 64, k2, v2);
      });

      ctx.fillStyle = 'rgba(182, 242, 200, 0.85)';
      ctx.font = '600 17px system-ui, sans-serif';
      ctx.fillText('R-Stick Click: Mute / Unmute   •   Meta Button: Exit AR', 28, H - 22);
      ctx.restore();

      this.tex.needsUpdate = true;
    },

    drawBinding(ctx, x, y, badgeW, key, label) {
      this.roundRect(ctx, x, y, badgeW, 38, 12, '#b6f2c8');
      ctx.fillStyle = '#0f3d3e';
      ctx.font = 'bold 18px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(key, x + badgeW / 2, y + 25);
      ctx.textAlign = 'left';
      ctx.fillStyle = '#f7fff9';
      ctx.font = '600 19px system-ui, sans-serif';
      ctx.fillText(label, x + badgeW + 12, y + 25);
    },

    tick(time, timeDelta) {
      if (!this.enabled) return;
      const state = this.sys.get();
      const shouldShow = this.userVisible && (state.mode === 'ar' || state.mode === 'preview');
      this.mesh.visible = shouldShow;
      if (!shouldShow) return;

      if (this.dirty) this.draw();

      const cam = this.el.sceneEl.camera;
      if (!cam) return;
      cam.getWorldPosition(this.camPos);
      cam.getWorldDirection(this.camDir);
      this.camDir.y = 0;
      if (this.camDir.lengthSq() < 1e-4) this.camDir.set(0, 0, -1);
      this.camDir.normalize();

      // Left vector = up x forward (camera looks along camDir, so +left is counter-clockwise 90 deg)
      this.leftVec.crossVectors(this.up, this.camDir).normalize();
      this.targetPos.copy(this.camPos)
        .addScaledVector(this.camDir, 1.05)
        .addScaledVector(this.leftVec, 0.44);
      this.targetPos.y = this.camPos.y - 0.06;

      if (this.snap) {
        this.mesh.position.copy(this.targetPos);
        this.snap = false;
      } else {
        const dt = Math.min(timeDelta / 1000, 0.1);
        const dist = this.mesh.position.distanceTo(this.targetPos);
        if (dist > 0.22) {
          this.mesh.position.lerp(this.targetPos, Math.min(1, dt * 3.8));
        }
      }
      this.mesh.lookAt(this.camPos);
    }
  });
})();
