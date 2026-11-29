// Synthesized dinosaur voices per species (pure Web Audio, offline, zero audio files).
// Unlocked by a user gesture via DinoVoice.unlock().
// pitch: 1 = normal, <1 = deeper (big dino), >1 = squeakier (tiny dino).
(() => {
  let ctx = null;
  let master = null;
  let noiseBuf = null;
  let muted = false;
  let profile = 'trex';

  function ensure() {
    if (muted) return null;
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      const comp = ctx.createDynamicsCompressor();
      master = ctx.createGain();
      master.gain.value = 0.9;
      master.connect(comp);
      comp.connect(ctx.destination);
      noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const data = noiseBuf.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  function ramp(param, t0, points) {
    param.setValueAtTime(Math.max(0.0001, points[0][1]), t0 + points[0][0]);
    for (let i = 1; i < points.length; i++) {
      param.linearRampToValueAtTime(Math.max(0.0001, points[i][1]), t0 + points[i][0]);
    }
  }

  function noise(c, t, dur, freq, q, peak, endFreq = freq) {
    const src = c.createBufferSource();
    src.buffer = noiseBuf;
    src.loop = true;
    const bp = c.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(freq, t);
    if (endFreq !== freq) bp.frequency.linearRampToValueAtTime(endFreq, t + dur);
    bp.Q.value = q;
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(peak, t + Math.min(0.03, dur * 0.3));
    g.gain.linearRampToValueAtTime(peak * 0.55, t + dur * 0.6);
    g.gain.linearRampToValueAtTime(0.0001, t + dur);
    src.connect(bp);
    bp.connect(g);
    g.connect(master);
    src.start(t);
    src.stop(t + dur + 0.04);
  }

  function tone(c, t, dur, type, freqPts, gainPts, opts = {}) {
    const osc = c.createOscillator();
    osc.type = type;
    ramp(osc.frequency, t, freqPts);
    let node = osc;

    if (opts.lfoFreq) {
      const lfo = c.createOscillator();
      lfo.frequency.value = opts.lfoFreq;
      const lg = c.createGain();
      lg.gain.value = opts.lfoDepth || 20;
      lfo.connect(lg);
      lg.connect(osc.frequency);
      lfo.start(t);
      lfo.stop(t + dur + 0.04);
    }

    if (opts.filterType) {
      const flt = c.createBiquadFilter();
      flt.type = opts.filterType;
      flt.Q.value = opts.q || 2;
      if (opts.filterPts) ramp(flt.frequency, t, opts.filterPts);
      else flt.frequency.value = opts.cutoff || 600;
      node.connect(flt);
      node = flt;
    }

    const g = c.createGain();
    ramp(g.gain, t, gainPts);
    node.connect(g);
    g.connect(master);
    osc.start(t);
    osc.stop(t + dur + 0.04);
  }

  // ---- Species Roars ----
  function roarTrex(c, t, pitch) {
    const dur = 1.05;
    const f = (hz) => Math.max(25, hz * pitch);
    // Sub-chest growl + primary roar formants
    tone(c, t, dur, 'sawtooth',
      [[0, f(115)], [0.12, f(195)], [0.5, f(130)], [dur, f(62)]],
      [[0, 0.001], [0.05, 1.9], [0.6, 1.4], [dur, 0.001]],
      { lfoFreq: 28, lfoDepth: f(18), filterType: 'bandpass', q: 3.2, filterPts: [[0, 320], [0.18, 720], [dur, 260]] }
    );
    tone(c, t, dur, 'sawtooth',
      [[0, f(175)], [0.14, f(280)], [0.55, f(185)], [dur, f(88)]],
      [[0, 0.001], [0.06, 1.5], [0.55, 1.1], [dur, 0.001]],
      { lfoFreq: 24, lfoDepth: f(22), filterType: 'bandpass', q: 4, filterPts: [[0, 750], [0.2, 1250], [dur, 580]] }
    );
    noise(c, t, dur * 0.85, 1100, 0.7, 0.34, 650);
  }

  function roarRaptor(c, t, pitch) {
    const dur = 0.72;
    const f = (hz) => Math.max(40, hz * pitch);
    // Sharp avian-predator shriek + fast trill
    tone(c, t, dur, 'sawtooth',
      [[0, f(540)], [0.09, f(1080)], [0.35, f(820)], [dur, f(430)]],
      [[0, 0.001], [0.03, 1.4], [0.42, 1.0], [dur, 0.001]],
      { lfoFreq: 46, lfoDepth: f(55), filterType: 'bandpass', q: 3.8, filterPts: [[0, 1200], [0.12, 2200], [dur, 950]] }
    );
    tone(c, t + 0.04, dur - 0.08, 'triangle',
      [[0, f(960)], [0.15, f(1420)], [dur - 0.08, f(680)]],
      [[0, 0.001], [0.04, 0.45], [dur - 0.08, 0.001]]
    );
    noise(c, t, dur * 0.7, 2700, 1.2, 0.22, 1600);
  }

  function roarTriceratops(c, t, pitch) {
    const dur = 0.95;
    const f = (hz) => Math.max(30, hz * pitch);
    // Brassy dual-oscillator horn bellow
    tone(c, t, dur, 'sawtooth',
      [[0, f(138)], [0.16, f(228)], [0.55, f(185)], [dur, f(96)]],
      [[0, 0.001], [0.08, 1.8], [0.6, 1.3], [dur, 0.001]],
      { lfoFreq: 18, lfoDepth: f(10), filterType: 'bandpass', q: 3.5, filterPts: [[0, 340], [0.22, 660], [dur, 290]] }
    );
    tone(c, t, dur, 'triangle',
      [[0, f(141)], [0.16, f(232)], [0.55, f(188)], [dur, f(98)]],
      [[0, 0.001], [0.08, 0.9], [0.6, 0.6], [dur, 0.001]],
      { filterType: 'lowpass', cutoff: 580 }
    );
    noise(c, t, dur * 0.6, 680, 0.9, 0.2, 420);
  }

  function roarClassic(c, t, pitch) {
    const dur = 0.95;
    tone(c, t, dur, 'sawtooth',
      [[0, 230 * pitch], [0.1, 430 * pitch], [0.4, 300 * pitch], [dur, 110 * pitch]],
      [[0, 0.001], [0.04, 2.2], [0.55, 1.7], [dur, 0.001]],
      { lfoFreq: 30, lfoDepth: 28 * pitch, filterType: 'bandpass', q: 4, filterPts: [[0, 500], [0.15, 900], [dur, 420]] }
    );
    noise(c, t, dur * 0.8, 1800, 0.8, 0.22);
  }

  function roar(pitch = 1) {
    const c = ensure();
    if (!c) return;
    const t = c.currentTime + 0.01;
    if (profile === 'trex') roarTrex(c, t, pitch);
    else if (profile === 'raptor') roarRaptor(c, t, pitch);
    else if (profile === 'triceratops') roarTriceratops(c, t, pitch);
    else roarClassic(c, t, pitch);
  }

  function squeak(pitch = 1) {
    const c = ensure();
    if (!c) return;
    const t = c.currentTime + 0.01;
    if (profile === 'trex') {
      tone(c, t, 0.22, 'sawtooth', [[0, 240 * pitch], [0.08, 390 * pitch], [0.22, 210 * pitch]], [[0, 0.001], [0.03, 0.55], [0.22, 0.001]], { filterType: 'lowpass', cutoff: 900 });
    } else if (profile === 'raptor') {
      // Excited double chirp
      [0, 0.11].forEach((off, i) => {
        const f0 = (960 + i * 160) * pitch;
        tone(c, t + off, 0.09, 'triangle', [[0, f0], [0.04, f0 * 1.6], [0.09, f0 * 1.1]], [[0, 0.001], [0.015, 0.42], [0.09, 0.001]]);
      });
    } else if (profile === 'triceratops') {
      tone(c, t, 0.26, 'triangle', [[0, 300 * pitch], [0.1, 460 * pitch], [0.26, 330 * pitch]], [[0, 0.001], [0.04, 0.55], [0.26, 0.001]]);
    } else {
      tone(c, t, 0.2, 'triangle', [[0, 900 * pitch], [0.07, 1700 * pitch], [0.2, 1100 * pitch]], [[0, 0.001], [0.02, 0.5], [0.2, 0.001]]);
    }
  }

  function grumble(pitch = 1) {
    const c = ensure();
    if (!c) return;
    const t = c.currentTime + 0.01;
    if (profile === 'raptor') {
      // 3 rapid predator chirp-clicks
      [0, 0.13, 0.26].forEach((off, i) => {
        const base = (720 + i * 70) * pitch;
        tone(c, t + off, 0.07, 'sawtooth', [[0, base], [0.03, base * 1.35], [0.07, base * 0.85]], [[0, 0.001], [0.012, 0.5], [0.07, 0.001]], { filterType: 'bandpass', q: 3, cutoff: 1400 });
      });
      return;
    }
    if (profile === 'triceratops') {
      // Twin nasal bull-snorts
      [0, 0.28].forEach((off) => {
        noise(c, t + off, 0.18, 520, 1.4, 0.35, 320);
        tone(c, t + off, 0.2, 'sawtooth', [[0, 95 * pitch], [0.2, 62 * pitch]], [[0, 0.001], [0.04, 0.45], [0.2, 0.001]], { filterType: 'lowpass', cutoff: 340 });
      });
      return;
    }
    const base = profile === 'trex' ? 56 : 80;
    tone(c, t, 1.0, 'sawtooth',
      [[0, base * pitch], [0.5, (base - 20) * pitch], [1.0, (base - 8) * pitch]],
      [[0, 0.001], [0.1, 0.85], [0.8, 0.65], [1.0, 0.001]],
      { lfoFreq: 15, lfoDepth: 11, filterType: 'lowpass', cutoff: 300 }
    );
  }

  function stomp(pitch = 1) {
    const c = ensure();
    if (!c) return;
    const t = c.currentTime;
    if (profile === 'trex') {
      tone(c, t, 0.14, 'sine', [[0, 115 * pitch], [0.14, 34 * pitch]], [[0, 0.38], [0.14, 0.001]]);
      noise(c, t, 0.045, 260, 1.1, 0.14, 140);
    } else if (profile === 'raptor') {
      tone(c, t, 0.055, 'sine', [[0, 210 * pitch], [0.055, 85 * pitch]], [[0, 0.14], [0.055, 0.001]]);
    } else if (profile === 'triceratops') {
      tone(c, t, 0.11, 'sine', [[0, 125 * pitch], [0.11, 44 * pitch]], [[0, 0.28], [0.11, 0.001]]);
      noise(c, t, 0.035, 210, 1.0, 0.1);
    } else {
      tone(c, t, 0.09, 'sine', [[0, 140 * pitch], [0.09, 50 * pitch]], [[0, 0.25], [0.09, 0.001]]);
    }
  }

  /** Species reaction sounds for special behaviors (chomp, sniff, pounce, flutter, scrape, graze). */
  function action(kind, pitch = 1) {
    const c = ensure();
    if (!c) return;
    const t = c.currentTime + 0.01;
    if (kind === 'chomp') {
      // Percussive jaw snap + short growl
      noise(c, t + 0.08, 0.05, 1100, 1.2, 0.45, 380);
      tone(c, t + 0.08, 0.07, 'triangle', [[0, 420 * pitch], [0.07, 90 * pitch]], [[0, 0.5], [0.07, 0.001]]);
      noise(c, t + 0.28, 0.05, 1200, 1.3, 0.4, 420);
      tone(c, t + 0.28, 0.32, 'sawtooth', [[0, 140 * pitch], [0.32, 72 * pitch]], [[0, 0.001], [0.04, 0.75], [0.32, 0.001]], { filterType: 'lowpass', cutoff: 520 });
    } else if (kind === 'sniff') {
      [0, 0.32].forEach((off) => noise(c, t + off, 0.16, 650, 1.8, 0.18, 950));
    } else if (kind === 'pounce') {
      noise(c, t, 0.22, 500, 0.9, 0.28, 1200);
      roarRaptor(c, t + 0.12, pitch * 1.06);
    } else if (kind === 'flutter') {
      [0, 0.16, 0.32].forEach((off) => noise(c, t + off, 0.11, 480, 1.0, 0.22, 950));
      squeak(pitch);
    } else if (kind === 'scrape') {
      [0, 0.24].forEach((off) => noise(c, t + off, 0.15, 780, 1.1, 0.26, 280));
      roarTriceratops(c, t + 0.45, pitch);
    } else if (kind === 'graze') {
      [0, 0.28, 0.56].forEach((off) => noise(c, t + off, 0.12, 900, 1.4, 0.15, 450));
    }
  }

  window.DinoVoice = {
    unlock() { ensure(); },
    setProfile(p) { profile = p || 'trex'; },
    roar, squeak, grumble, stomp, action,
    stop() {},
    setMuted(value) { muted = !!value; },
    isMuted() { return muted; }
  };
})();
