/* Tunog: every sound is synthesized with Web Audio. No audio files. */
(() => {
  'use strict';

  let ac = null, master, speaker, mix, dry, echo, noiseBuf;
  let muted = false;
  let voices = 0;
  const MAX_VOICES = 46;
  const rnd = (a, b) => a + Math.random() * (b - a);

  function init() {
    if (ac) { if (ac.state === 'suspended') ac.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ac = new AC();

    master = ac.createGain();
    master.gain.value = 0.85;
    const comp = ac.createDynamicsCompressor();
    comp.threshold.value = -14; comp.ratio.value = 7;
    comp.attack.value = 0.002; comp.release.value = 0.18;
    // mute sits after the mix, so a recorded video keeps its sound even on a muted phone
    speaker = ac.createGain();
    speaker.gain.value = muted ? 0 : 1;
    mix = comp;
    master.connect(comp).connect(speaker).connect(ac.destination);

    dry = ac.createGain();
    dry.connect(master);

    // Street echo: decaying noise with a few hard slaps off concrete walls.
    const len = Math.floor(ac.sampleRate * 1.9);
    const ir = ac.createBuffer(2, len, ac.sampleRate);
    for (let c = 0; c < 2; c++) {
      const d = ir.getChannelData(c);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3.4) * 0.5;
      [0.07, 0.13, 0.21, 0.34].forEach((t, k) => {
        const at = Math.floor((t + c * 0.011) * ac.sampleRate);
        for (let i = 0; i < 420; i++) d[at + i] += (Math.random() * 2 - 1) * (0.75 - k * 0.15) * (1 - i / 420);
      });
    }
    const conv = ac.createConvolver();
    conv.buffer = ir;
    echo = ac.createGain();
    echo.gain.value = 0.42;
    echo.connect(conv).connect(master);

    noiseBuf = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
    const n = noiseBuf.getChannelData(0);
    for (let i = 0; i < n.length; i++) n[i] = Math.random() * 2 - 1;
  }

  const ready = () => ac && ac.state === 'running' && voices < MAX_VOICES;

  function out(pan, wet) {
    const g = ac.createGain();
    let tail = g;
    if (ac.createStereoPanner) {
      tail = ac.createStereoPanner();
      tail.pan.value = Math.max(-1, Math.min(1, pan || 0));
      g.connect(tail);
    }
    tail.connect(dry);
    if (wet !== 0) {
      const w = ac.createGain();
      w.gain.value = wet == null ? 1 : wet;
      tail.connect(w).connect(echo);
    }
    return g;
  }

  function noise(t, dur, dest) {
    const s = ac.createBufferSource();
    s.buffer = noiseBuf;
    s.loop = true;
    s.connect(dest);
    s.start(t, Math.random() * 1.5);
    s.stop(t + dur);
    track(s);
    return s;
  }

  function osc(type, freq, t, dur, dest) {
    const o = ac.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    o.connect(dest);
    o.start(t);
    o.stop(t + dur);
    track(o);
    return o;
  }

  function track(node) {
    voices++;
    node.onended = () => { voices--; };
  }

  function filter(type, freq, q, dest) {
    const f = ac.createBiquadFilter();
    f.type = type; f.frequency.value = freq; f.Q.value = q;
    f.connect(dest);
    return f;
  }

  /* power 0..1.6, far 0..1 (dulls and quiets), pan -1..1 */
  function bang(power = 0.5, far = 0, pan = 0) {
    if (!ready()) return;
    const t = ac.currentTime + far * 0.25;
    const vol = power * (1 - far * 0.72);
    const g = out(pan, 0.7 + far);
    const dur = 0.09 + power * 0.42;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(0.01, vol), t + 0.002);
    g.gain.exponentialRampToValueAtTime(0.0006, t + dur);
    const lp = filter('lowpass', 9000 * (1 - far * 0.88), 0.4, g);
    lp.frequency.exponentialRampToValueAtTime(260, t + dur);
    noise(t, dur + 0.02, lp);
    if (power > 0.25) {
      const b = out(pan, 0.5);
      const bd = 0.18 + power * 0.55;
      b.gain.setValueAtTime(vol * 1.1, t);
      b.gain.exponentialRampToValueAtTime(0.0008, t + bd);
      const o = osc('sine', 150 - power * 30, t, bd, b);
      o.frequency.exponentialRampToValueAtTime(30, t + bd);
    }
  }

  function crack(vol = 0.2, pan = 0) {
    if (!ready()) return;
    const t = ac.currentTime;
    const g = out(pan, 0.35);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0006, t + 0.045);
    noise(t, 0.05, filter('highpass', rnd(1400, 4200), 0.7, g));
  }

  function crackle(count = 14, over = 0.8, pan = 0, vol = 0.12) {
    for (let i = 0; i < count; i++) setTimeout(() => crack(rnd(vol * 0.4, vol), pan), rnd(0, over * 1000));
  }

  /* Kwitis going up: airy hiss, sometimes with a squeal on top. */
  function launch(dur = 0.9, pan = 0, squeal = false) {
    if (!ready()) return;
    const t = ac.currentTime;
    const g = out(pan, 0.5);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.2, t + 0.05);
    g.gain.exponentialRampToValueAtTime(0.004, t + dur);
    const bp = filter('bandpass', 900, 1.1, g);
    bp.frequency.exponentialRampToValueAtTime(3600, t + dur);
    noise(t, dur, bp);
    if (squeal) {
      const s = out(pan, 0.8);
      s.gain.setValueAtTime(0.0001, t);
      s.gain.exponentialRampToValueAtTime(0.055, t + 0.12);
      s.gain.exponentialRampToValueAtTime(0.002, t + dur);
      const o = osc('triangle', rnd(1100, 1500), t, dur, s);
      o.frequency.exponentialRampToValueAtTime(rnd(2700, 3500), t + dur);
      const lfo = ac.createOscillator(), lg = ac.createGain();
      lfo.frequency.value = rnd(14, 24); lg.gain.value = 70;
      lfo.connect(lg).connect(o.frequency);
      lfo.start(t); lfo.stop(t + dur);
    }
  }

  /* Continuous fizz for fuse, lusis, fountain. Returns { stop, set }. */
  function fizz(vol = 0.08, freq = 4200, pan = 0) {
    if (!ac || ac.state !== 'running') return { stop() {}, set() {} };
    const g = out(pan, 0.15);
    g.gain.value = 0.0001;
    g.gain.exponentialRampToValueAtTime(vol, ac.currentTime + 0.08);
    const f = filter('bandpass', freq, 0.6, g);
    const s = ac.createBufferSource();
    s.buffer = noiseBuf; s.loop = true;
    s.connect(f); s.start(0, Math.random());
    let done = false;
    return {
      set(v, fr) {
        if (done) return;
        g.gain.setTargetAtTime(Math.max(0.0001, v), ac.currentTime, 0.05);
        if (fr) f.frequency.setTargetAtTime(fr, ac.currentTime, 0.05);
      },
      stop() {
        if (done) return;
        done = true;
        g.gain.setTargetAtTime(0.0001, ac.currentTime, 0.07);
        s.stop(ac.currentTime + 0.5);
      }
    };
  }

  /* Torotot: paper horn. Nasal reed buzz through two formants. */
  function torotot() {
    if (!ac || ac.state !== 'running') return { stop() {}, pitch() {} };
    const g = out(0, 0.6);
    g.gain.value = 0.0001;
    g.gain.exponentialRampToValueAtTime(0.34, ac.currentTime + 0.035);
    const f1 = filter('bandpass', 950, 2.4, g);
    const f2 = filter('bandpass', 2300, 3.2, g);
    const os = [['sawtooth', 1], ['sawtooth', 1.012], ['square', 0.5]].map(([type, mul]) => {
      const o = ac.createOscillator();
      o.type = type; o.frequency.value = 330 * mul;
      o.connect(f1); o.connect(f2); o.start();
      return { o, mul };
    });
    let done = false;
    return {
      pitch(hz) { os.forEach(({ o, mul }) => o.frequency.setTargetAtTime(hz * mul, ac.currentTime, 0.03)); },
      stop() {
        if (done) return;
        done = true;
        const t = ac.currentTime;
        os.forEach(({ o, mul }) => {
          o.frequency.setTargetAtTime(150 * mul, t, 0.07);
          o.stop(t + 0.35);
        });
        g.gain.setTargetAtTime(0.0001, t, 0.05);
      }
    };
  }

  function toot(hz, dur, pan = 0, vol = 0.08) {
    if (!ready()) return;
    const t = ac.currentTime;
    const g = out(pan, 0.9);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.04);
    g.gain.setValueAtTime(vol, t + dur * 0.8);
    g.gain.exponentialRampToValueAtTime(0.0005, t + dur);
    const f = filter('bandpass', 1100, 1.6, g);
    const o = osc('sawtooth', hz, t, dur, f);
    o.frequency.setValueAtTime(hz, t + dur * 0.8);
    o.frequency.exponentialRampToValueAtTime(hz * 0.6, t + dur);
  }

  function bark(times = 2, pan = 0) {
    if (!ready()) return;
    for (let i = 0; i < times; i++) {
      const t = ac.currentTime + i * rnd(0.24, 0.34);
      const g = out(pan, 0.5);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.3, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0008, t + 0.15);
      const f = filter('bandpass', 820, 1.4, g);
      const o = osc('sawtooth', rnd(420, 500), t, 0.16, f);
      o.frequency.exponentialRampToValueAtTime(190, t + 0.15);
      noise(t, 0.09, f);
    }
  }

  function alarm(dur = 4, pan = 0.6) {
    if (!ready()) return;
    const t = ac.currentTime;
    const g = out(pan, 0.5);
    g.gain.setValueAtTime(0.036, t);
    g.gain.setValueAtTime(0.036, t + dur - 0.3);
    g.gain.linearRampToValueAtTime(0, t + dur);
    const o = osc('square', 700, t, dur, filter('lowpass', 2600, 0.5, g));
    const seg = dur / 4;
    for (let s = 0; s < 4; s++) {
      const step = [0.18, 0.07, 0.25, 0.1][s];
      for (let x = 0, k = 0; x < seg; x += step, k++) {
        o.frequency.setValueAtTime(s % 2 ? 600 + (k % 6) * 150 : (k % 2 ? 1150 : 760), t + s * seg + x);
      }
    }
  }

  function kaldero(pan = 0) {
    if (!ready()) return;
    const t = ac.currentTime;
    const base = rnd(480, 620);
    [1, 2.31, 3.87, 5.62].forEach((m, i) => {
      const g = out(pan, 0.4);
      const d = 0.5 - i * 0.09;
      g.gain.setValueAtTime(0.13 / (i + 1), t);
      g.gain.exponentialRampToValueAtTime(0.0005, t + d);
      osc('triangle', base * m, t, d, g);
    });
    crack(0.2, pan);
  }

  function coin(pan = 0) {
    if (!ready()) return;
    const t = ac.currentTime;
    const f = rnd(3300, 5200);
    [1, 1.47].forEach((m) => {
      const g = out(pan, 0.2);
      g.gain.setValueAtTime(0.035, t);
      g.gain.exponentialRampToValueAtTime(0.0004, t + 0.22);
      osc('sine', f * m, t, 0.24, g);
    });
  }

  /* mood 'yehey' lifts, 'aww' falls */
  function crowd(mood = 'yehey', dur = 1.7, vol = 0.2) {
    if (!ac || ac.state !== 'running') return;
    const up = mood === 'yehey';
    const t = ac.currentTime;
    const g = out(0, 1.2);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.2);
    g.gain.setValueAtTime(vol, t + dur * 0.55);
    g.gain.exponentialRampToValueAtTime(0.0006, t + dur);
    const f1 = filter('bandpass', up ? 480 : 760, 2.2, g);
    const f2 = filter('bandpass', up ? 2050 : 1120, 3, g);
    f1.frequency.linearRampToValueAtTime(up ? 420 : 520, t + dur);
    for (let i = 0; i < 12; i++) {
      const s = t + rnd(0, 0.18), hz = rnd(150, 430);
      const o = osc('sawtooth', hz, s, dur, f1);
      o.connect(f2);
      o.frequency.linearRampToValueAtTime(hz * (up ? 1.4 : 1.05), s + dur * 0.3);
      o.frequency.linearRampToValueAtTime(hz * (up ? 1.15 : 0.62), s + dur);
    }
    noise(t, dur, f2);
  }

  function pito(pan = 0) {
    if (!ready()) return;
    [0, 0.34].forEach((at, i) => {
      const t = ac.currentTime + at, d = i ? 0.55 : 0.2;
      const g = out(pan, 0.5);
      g.gain.setValueAtTime(0.06, t);
      g.gain.exponentialRampToValueAtTime(0.0008, t + d);
      const o = osc('sine', 2850, t, d, g);
      const l = ac.createOscillator(), lg = ac.createGain();
      l.frequency.value = 34; lg.gain.value = 190;
      l.connect(lg).connect(o.frequency);
      l.start(t); l.stop(t + d);
    });
  }

  function tick(last = false) {
    if (!ready()) return;
    const t = ac.currentTime;
    const g = out(0, 0.5);
    g.gain.setValueAtTime(0.2, t);
    g.gain.exponentialRampToValueAtTime(0.0008, t + (last ? 0.5 : 0.16));
    osc('triangle', last ? 1320 : 880, t, 0.5, g);
  }

  function walis(pan = 0) {
    if (!ready()) return;
    const t = ac.currentTime;
    const g = out(pan, 0.1);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.09, t + 0.08);
    g.gain.linearRampToValueAtTime(0.0001, t + 0.26);
    noise(t, 0.28, filter('bandpass', rnd(2600, 3600), 0.8, g));
  }

  function hum(on) {
    // Brownout: the transformer thunk when power drops or returns.
    if (!ready()) return;
    const t = ac.currentTime;
    const g = out(0, 0.3);
    g.gain.setValueAtTime(0.18, t);
    g.gain.exponentialRampToValueAtTime(0.0008, t + 0.6);
    const o = osc('sawtooth', on ? 60 : 120, t, 0.6, filter('lowpass', 420, 1, g));
    o.frequency.exponentialRampToValueAtTime(on ? 120 : 28, t + 0.6);
  }

  function setMuted(m) {
    muted = m;
    if (ac) speaker.gain.setTargetAtTime(m ? 0 : 1, ac.currentTime, 0.02);
  }

  let tapNode = null;
  function tap() {
    if (!ac || !ac.createMediaStreamDestination) return null;
    if (tapNode) mix.disconnect(tapNode);
    tapNode = ac.createMediaStreamDestination();
    mix.connect(tapNode);
    return tapNode.stream;
  }

  window.Tunog = {
    init, setMuted, tap, bang, crack, crackle, launch, fizz, torotot, toot, bark, alarm,
    kaldero, coin, crowd, pito, tick, walis, hum
  };
})();
