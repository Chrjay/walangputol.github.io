/* Pulbura: particles, bursts, smoke, sky text, paper scraps. */
(() => {
  'use strict';

  const K = window.Kalye, T = window.Tunog;
  const TAU = Math.PI * 2;
  const rnd = (a, b) => a + Math.random() * (b - a);
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)');

  const P = {
    q: 1,               // quality, lowered automatically on slow phones
    parts: [], smoke: [], flashes: [], words: [], papers: [], rockets: [],
    quake: 0, white: 0, litterCount: 0, wordTop: 100
  };

  const RGB = {
    pula: [255, 74, 58], dilaw: [255, 214, 84], ginto: [255, 176, 72], berde: [98, 240, 134],
    asul: [92, 160, 255], rosas: [255, 122, 190], lila: [190, 124, 255], puti: [255, 246, 226],
    dagat: [70, 232, 214], kahel: [255, 134, 52]
  };
  P.RGB = RGB;
  const BRIGHT = ['pula', 'dilaw', 'berde', 'asul', 'rosas', 'lila', 'dagat', 'kahel', 'puti'];
  const color = () => RGB[pick(BRIGHT)];

  function flash(x, y, rgb, power, r = 420) {
    P.flashes.push({ x, y, rgb, i: Math.min(1.5, power) * (calm.matches ? 0.3 : 1), r: r * K.u, d: 3.6 });
    if (P.flashes.length > 14) P.flashes.shift();
  }

  function spark(o) {
    if (P.parts.length > 5200 * P.q) return;
    o.t = 0; o.lx = o.x; o.ly = o.y;
    o.lag = o.lag || 13; o.size = o.size || 1.7; o.drag = o.drag == null ? 1.4 : o.drag;
    o.g = o.g == null ? 60 : o.g;
    P.parts.push(o);
  }

  /* spray: n sparks in a cone. a = direction, sp = spread */
  function spray(x, y, n, a, sp, v0, v1, rgb, o = {}) {
    n = Math.max(1, Math.round(n * P.q));
    const u = K.u;
    for (let i = 0; i < n; i++) {
      const ang = a + rnd(-sp, sp), v = rnd(v0, v1) * u;
      spark({
        x, y, vx: Math.cos(ang) * v, vy: Math.sin(ang) * v, rgb: Array.isArray(rgb[0]) ? pick(rgb) : rgb,
        life: rnd(o.l0 || 0.25, o.l1 || 0.7), size: o.size, drag: o.drag, g: o.g, front: o.front !== false,
        lag: o.lag, tw: o.tw, pop: o.pop
      });
    }
  }

  const KINDS = ['peony', 'peony', 'krisan', 'willow', 'ring', 'parol', 'parol', 'puso', 'araw', 'kaluskos', 'dahlia'];

  function burst(x, y, kind, power = 1, o = {}) {
    const u = K.u, a = o.rgb || color();
    let b = o.rgb2 || color();
    kind = kind || pick(KINDS);
    const v = 250 * u * power, far = o.far || 0, q = P.q * (far ? 0.4 : 1);
    const add = (dx, dy, rgb, life, ex) => spark(Object.assign({ x, y, vx: dx * v, vy: dy * v, rgb, life, size: 1.9 * (far ? 0.75 : 1) }, ex));
    const sphere = (n, fn) => {
      for (let i = 0; i < n * q; i++) {
        const z = rnd(-1, 1), th = Math.random() * TAU, r = Math.sqrt(1 - z * z);
        fn(r * Math.cos(th), r * Math.sin(th) * 0.98 + z * 0.12, i);
      }
    };
    if (kind === 'peony') sphere(130, (X, Y) => add(X, Y, a, rnd(1, 1.6)));
    else if (kind === 'krisan') sphere(110, (X, Y) => add(X * 1.1, Y * 1.1, a, rnd(1.7, 2.4), { lag: 5, tw: 1, g: 42 }));
    else if (kind === 'willow') sphere(100, (X, Y) => add(X * 1.05, Y * 1.05 - 0.12, RGB.ginto, rnd(2.2, 3.3), { lag: 3.4, drag: 1.7, g: 74, tw: 1 }));
    else if (kind === 'dahlia') sphere(130, (X, Y, i) => add(X * (i % 3 ? 1.1 : 0.55), Y * (i % 3 ? 1.1 : 0.55), i % 3 ? a : b, rnd(1.2, 1.9)));
    else if (kind === 'ring') {
      const tilt = rnd(0.35, 0.95), rot = rnd(0, TAU);
      for (let i = 0; i < 64 * q; i++) {
        const t = (i / (64 * q)) * TAU, X = Math.cos(t) * 1.15, Y = Math.sin(t) * tilt * 1.15;
        add(X * Math.cos(rot) - Y * Math.sin(rot), X * Math.sin(rot) + Y * Math.cos(rot), a, rnd(1.2, 1.5));
      }
      sphere(36, (X, Y) => add(X * 0.45, Y * 0.45, b, rnd(0.9, 1.3)));
    } else if (kind === 'parol') {
      // five-point star with its hoop, exactly like the ones on the eaves
      const pts = [];
      for (let i = 0; i < 10; i++) { const t = -Math.PI / 2 + (i * Math.PI) / 5, r = i % 2 ? 0.44 : 1.08; pts.push([Math.cos(t) * r, Math.sin(t) * r]); }
      const per = Math.max(4, Math.round(11 * q));
      for (let i = 0; i < 10; i++) for (let k = 0; k < per; k++) {
        const p = pts[i], n = pts[(i + 1) % 10], m = k / per;
        add(p[0] + (n[0] - p[0]) * m, p[1] + (n[1] - p[1]) * m, a, rnd(1.7, 2), { g: 24, lag: 20 });
      }
      for (let i = 0; i < 52 * q; i++) { const t = (i / (52 * q)) * TAU; add(Math.cos(t) * 1.1, Math.sin(t) * 1.1, b, rnd(1.5, 1.8), { g: 24, lag: 20 }); }
    } else if (kind === 'puso') {
      for (let i = 0; i < 96 * q; i++) {
        const t = (i / (96 * q)) * TAU;
        add((16 * Math.sin(t) ** 3) / 15, -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) / 15, i % 4 ? RGB.pula : RGB.rosas, rnd(1.7, 2), { g: 22, lag: 20 });
      }
    } else if (kind === 'araw') {
      // the sun with eight rays
      for (let r = 0; r < 8; r++) for (let j = -1; j <= 1; j++) for (let k = 0; k < 9 * q; k++) {
        const t = (r / 8) * TAU + j * 0.13, d = 0.55 + (k / (9 * q)) * (j ? 0.55 : 0.78);
        add(Math.cos(t) * d, Math.sin(t) * d, RGB.dilaw, rnd(1.6, 2), { g: 22, lag: 18 });
      }
      for (let i = 0; i < 46 * q; i++) { const t = Math.random() * TAU, d = 0.42 * Math.sqrt(Math.random()); add(Math.cos(t) * d, Math.sin(t) * d, RGB.ginto, rnd(1.4, 1.9), { g: 22 }); }
    } else if (kind === 'kaluskos') {
      sphere(80, (X, Y) => add(X, Y, RGB.ginto, rnd(1, 1.7), { pop: 1, lag: 8 }));
      if (!far) setTimeout(() => T.crackle(26, 0.9, pan(x), 0.12), 850);
    }
    flash(x, y, a, (far ? 0.12 : 0.85) * power, 560);
    if (!far) {
      for (let i = 0; i < 4; i++) puff(x + rnd(-40, 40) * u, y + rnd(-40, 40) * u, rnd(50, 90) * u, false, 0.09);
      T.bang(0.55 * power, 0.3, pan(x));
    } else if (Math.random() < 0.5) T.bang(rnd(0.1, 0.24), 1, pan(x));
  }

  const pan = (x) => (x / K.W) * 1.6 - 0.8;

  function rocket(x, y, tx, ty, o = {}) {
    P.rockets.push({ x, y, x0: x, y0: y, tx, ty, t: 0, dur: o.dur || rnd(0.75, 1.05), o, wob: rnd(-1, 1) });
    if (!o.far) T.launch(o.dur || 0.95, pan(x), Math.random() < 0.3);
  }

  /* ---------- smoke ---------- */
  const puffImg = (() => {
    const mk = (rgb) => {
      const c = document.createElement('canvas');
      c.width = c.height = 96;
      const x = c.getContext('2d'), g = x.createRadialGradient(48, 48, 2, 48, 48, 48);
      g.addColorStop(0, `rgba(${rgb},.9)`); g.addColorStop(0.45, `rgba(${rgb},.4)`); g.addColorStop(1, `rgba(${rgb},0)`);
      x.fillStyle = g; x.fillRect(0, 0, 96, 96);
      return c;
    };
    return { dim: mk('128,108,134'), lit: mk('255,214,170') };
  })();

  function puff(x, y, r, front = true, a = 0.2, vx = rnd(-8, 14), vy = rnd(-22, -8)) {
    if (P.smoke.length > 70) P.smoke.shift();
    P.smoke.push({ x, y, r, front, a, vx: vx * K.u, vy: vy * K.u, t: 0, life: rnd(3, 5.5), grow: r * rnd(0.35, 0.6) });
  }

  function drawSmoke(c, front) {
    let lit = 0;
    for (const f of P.flashes) lit = Math.max(lit, f.i);
    for (const s of P.smoke) {
      if (s.front !== front) continue;
      const k = s.t / s.life, al = s.a * Math.min(1, s.t * 5) * (1 - k);
      c.globalAlpha = al;
      c.drawImage(puffImg.dim, s.x - s.r, s.y - s.r, s.r * 2, s.r * 2);
      if (lit > 0.05) { c.globalAlpha = al * Math.min(0.8, lit * 0.7); c.drawImage(puffImg.lit, s.x - s.r, s.y - s.r, s.r * 2, s.r * 2); }
    }
    c.globalAlpha = 1;
  }

  /* ---------- paper scraps ---------- */
  const PAPER = ['#d8342a', '#d8342a', '#c22a24', '#e6a91d', '#efe3c8', '#2a8a7f'];
  const groundFor = (y) => {
    const g = y + rnd(-26, 40) * K.u;
    return g < K.roadTop || g > K.roadBot ? rnd(K.roadTop, K.roadBot) : g;
  };
  function scraps(x, y, n, force = 1) {
    n = Math.round(n * P.q);
    for (let i = 0; i < n; i++) {
      if (P.papers.length > 500) break;
      const a = rnd(-Math.PI, 0), v = rnd(60, 330) * force * K.u;
      P.papers.push({
        x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 40 * K.u, r: rnd(0, TAU), vr: rnd(-12, 12),
        w: rnd(2.4, 6.5) * K.u, h: rnd(1.8, 4) * K.u, c: pick(PAPER), g: groundFor(y)
      });
    }
  }

  function land(p) {
    const c = K.litter.getContext('2d');
    c.save(); c.scale(K.litter.width / K.W, K.litter.height / K.H);
    c.translate(p.x, p.g); c.scale(1, 0.55); c.rotate(p.r);
    c.globalAlpha = 0.62; c.fillStyle = p.c; c.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
    c.fillStyle = '#2a1c3c'; c.globalAlpha = 0.25; c.fillRect(-p.w / 2, 0, p.w, p.h / 2);
    c.restore();
    P.litterCount++;
  }

  function scorch(x, y, r) {
    const c = K.litter.getContext('2d');
    c.save(); c.scale(K.litter.width / K.W, K.litter.height / K.H); c.translate(x, y); c.scale(1, 0.3);
    const g = c.createRadialGradient(0, 0, 0, 0, 0, r);
    g.addColorStop(0, 'rgba(14,9,20,.7)'); g.addColorStop(1, 'rgba(14,9,20,0)');
    c.fillStyle = g; c.beginPath(); c.arc(0, 0, r, 0, TAU); c.fill(); c.restore();
  }

  function sweep(x, y) {
    const c = K.litter.getContext('2d'), r = 40 * K.u;
    c.save(); c.scale(K.litter.width / K.W, K.litter.height / K.H);
    c.globalCompositeOperation = 'destination-out';
    c.translate(x, y); c.scale(1, 0.62);
    const g = c.createRadialGradient(0, 0, r * 0.5, 0, 0, r);
    g.addColorStop(0, 'rgba(0,0,0,.85)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = g; c.beginPath(); c.arc(0, 0, r, 0, TAU); c.fill(); c.restore();
    P.litterCount = Math.max(0, P.litterCount - 5);
  }

  /* ---------- words written in the sky ---------- */
  // the open sky between the top bar and the electric wires, where words stay readable
  function room() {
    const top = P.wordTop, h = Math.max(110, K.G - 300 * K.u - top);
    return { top, h, mid: top + h * 0.46 };
  }
  function word(str, o = {}) {
    // one endless word ("hahahaha...") is cut into pieces so it does not shrink to a thread
    str = String(str).trim().replace(/\S{17,}/g, (s) => [...s].reduce((a, ch, i) => a + (i && i % 12 === 0 ? ' ' : '') + ch, ''));
    if (!str) return;
    const W = K.W, maxW = W * 0.9, { top: roof, h: maxH } = room();
    const m = document.createElement('canvas');
    const c = m.getContext('2d', { willReadFrequently: true });
    let size = Math.min(o.size || 120, W * 0.24), lines;
    const font = () => `${size}px Chango, "Arial Black", sans-serif`;
    for (;;) {
      c.font = font();
      lines = [];
      let cur = '';
      for (const w of str.split(/\s+/)) {
        const t = cur ? `${cur} ${w}` : w;
        if (cur && c.measureText(t).width > maxW) { lines.push(cur); cur = w; } else cur = t;
      }
      lines.push(cur);
      if (size <= 15 || (Math.max(...lines.map((l) => c.measureText(l).width)) <= maxW && lines.length * size * 1.12 <= maxH)) break;
      size *= 0.92;
    }
    m.width = Math.ceil(W); m.height = Math.ceil(lines.length * size * 1.14 + 8);
    c.font = font(); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#fff';
    lines.forEach((l, i) => c.fillText(l, W / 2, size * 0.58 + i * size * 1.14 + 4));
    const d = c.getImageData(0, 0, m.width, m.height).data;
    const cap = 3600 * Math.max(0.75, P.q);
    let step = Math.max(2, size / 24), pts;
    for (;;) {
      pts = [];
      for (let y = 0, row = 0; y < m.height; y += step * 0.9, row++) for (let x = row % 2 ? step / 2 : 0; x < m.width; x += step) {
        // staggered rows with a little drift, so it reads as sparks and not as a scoreboard
        const sx = Math.min(m.width - 1, Math.max(0, x + rnd(-0.34, 0.34) * step)), sy = Math.min(m.height - 1, Math.max(0, y + rnd(-0.34, 0.34) * step));
        if (d[(Math.floor(sy) * m.width + Math.floor(sx)) * 4 + 3] > 130) pts.push([sx, sy]);
      }
      if (pts.length <= cap) break;
      step *= 1.12;
    }
    const top = roof + Math.max(0, (maxH - m.height) * 0.42), cy = top + m.height / 2;
    const main = o.rgb || RGB.dilaw, alt = o.rgb2 || RGB.puti;
    // a faint ember behind the sparks keeps small letters readable
    c.globalCompositeOperation = 'source-in'; c.fillStyle = `rgb(${main})`; c.fillRect(0, 0, m.width, m.height);
    const ember = size < 60 ? 0.34 : 0.13;
    P.words.push({
      img: m, top, ember, t: 0, hold: o.hold || 2.8, cx: o.from ? o.from.x : W / 2, cy: o.from ? o.from.y : cy, s: Math.max(1.5, step * 0.56),
      pts: pts.map(([x, y]) => ({
        tx: x, ty: top + y, d: rnd(0, 0.18), rgb: Math.random() < 0.16 ? alt : main, vx: rnd(-26, 26), vy: rnd(-24, 12), f: Math.random() * TAU
      })).sort((p, q) => (p.rgb === main) - (q.rgb === main))
    });
    flash(W / 2, cy, main, 0.9, 640);
    T.bang(0.6, 0.25, 0);
    setTimeout(() => T.crackle(16, 1.3, 0, 0.07), 500);
  }

  /* ---------- step + draw ---------- */
  function update(dt) {
    const u = K.u;
    let w = 0;
    for (let i = 0; i < P.parts.length; i++) {
      const p = P.parts[i];
      p.t += dt;
      if (p.t >= p.life) {
        if (p.pop) spray(p.x, p.y, 4, 0, Math.PI, 20, 90, RGB.puti, { l0: 0.08, l1: 0.22, size: 1.5, front: p.front });
        continue;
      }
      const dr = Math.exp(-p.drag * dt);
      p.vx *= dr; p.vy = p.vy * dr + p.g * u * dt;
      p.x += p.vx * dt; p.y += p.vy * dt;
      if (p.front && p.y > K.roadBot + 4 && p.vy > 0) { p.vy *= -0.35; p.y = K.roadBot + 4; }
      const k = Math.min(1, dt * p.lag);
      p.lx += (p.x - p.lx) * k; p.ly += (p.y - p.ly) * k;
      P.parts[w++] = p;
    }
    P.parts.length = w;

    P.smoke = P.smoke.filter((s) => {
      s.t += dt; s.x += s.vx * dt; s.y += s.vy * dt; s.r += s.grow * dt;
      return s.t < s.life;
    });
    P.flashes = P.flashes.filter((f) => { f.i *= Math.exp(-f.d * dt); return f.i > 0.015; });
    P.papers = P.papers.filter((p) => {
      p.vy += 420 * u * dt; const d = Math.exp(-2.4 * dt); p.vx *= d; p.vy *= d;
      p.x += (p.vx + Math.sin(p.r) * 20 * u) * dt; p.y += p.vy * dt; p.r += p.vr * dt;
      if (p.vy > 0 && p.y >= p.g) { land(p); return false; }
      return true;
    });
    P.rockets = P.rockets.filter((r) => {
      r.t += dt;
      const k = Math.min(1, r.t / r.dur), e = 1 - (1 - k) ** 2.1;
      const px = r.x, py = r.y;
      r.x = r.x0 + (r.tx - r.x0) * e + Math.sin(k * 15) * r.wob * 4 * u * (1 - k);
      r.y = r.y0 + (r.ty - r.y0) * e;
      const far = r.o.far, big = r.o.big, n = far ? 1 : big ? 11 : 4;
      for (let i = 0; i < n; i++) {
        spark({ x: px + (r.x - px) * Math.random(), y: py + (r.y - py) * Math.random(), vx: rnd(-14, 14) * u * (big ? 2.4 : 1), vy: rnd(10, 60) * u * (big ? 2 : 1), rgb: RGB.ginto, life: rnd(0.15, far ? 0.3 : big ? 0.95 : 0.6), size: far ? 1 : big ? 2.1 : 1.6, front: !far && r.y > K.G - 40 * u });
      }
      if (k >= 1) { if (!r.o.noburst) burst(r.tx, r.ty, r.o.kind, r.o.power || 1, r.o); if (r.o.done) r.o.done(); return false; }
      return true;
    });
    P.words = P.words.filter((o) => { o.t += dt; return o.t < o.hold + 2.1; });
    P.quake *= Math.exp(-5.5 * dt);
    if (P.quake < 0.2) P.quake = 0;
    P.white *= Math.exp(-3.4 * dt);
  }

  /* One atlas row per color: a streak with a faded tail and a hot head. Stamping from a
     single image lets the GPU batch thousands of sparks; stroking them one by one does not. */
  const atlas = (() => {
    const names = Object.keys(RGB), off = typeof OffscreenCanvas === 'function';
    const cv = off ? new OffscreenCanvas(64, names.length * 16) : document.createElement('canvas');
    cv.width = 64; cv.height = names.length * 16;
    const c = cv.getContext('2d');
    names.forEach((n, row) => {
      const img = c.createImageData(64, 16), rgb = RGB[n];
      rgb.row = row * 16;
      for (let y = 1; y < 15; y++) for (let x = 0; x < 64; x++) {
        const u = x / 63, v = Math.abs(y - 7.5) / 7, cap = u > 0.86 ? Math.sqrt(Math.max(0, 1 - ((u - 0.86) / 0.14) ** 2)) : 1;
        const w = (0.4 + 0.6 * u) * cap, e = w > 0.02 ? Math.max(0, 1 - v / w) : 0;
        const al = Math.min(1, e * 1.9) * (0.12 + 0.88 * u ** 1.3), hot = Math.min(1, e * e * u * 1.1), i = (y * 64 + x) * 4;
        for (let k = 0; k < 3; k++) img.data[i + k] = rgb[k] + (255 - rgb[k]) * hot * 0.75;
        img.data[i + 3] = al * 255;
      }
      c.putImageData(img, 0, row * 16);
    });
    return cv.transferToImageBitmap ? cv.transferToImageBitmap() : cv;
  })();

  function drawParts(c, front) {
    c.globalCompositeOperation = 'lighter';
    const u = Math.max(0.8, K.u), z = c.canvas.k || 1;
    let any = false;
    for (const p of P.parts) {
      if (!!p.front !== front) continue;
      any = true;
      const k = p.t / p.life;
      let a = 1 - k * k;
      if (p.tw && k > 0.45) a *= 0.35 + Math.random() * 0.75;
      const dx = p.x - p.lx, dy = p.y - p.ly, len = Math.hypot(dx, dy) || 0.001;
      const w = p.size * u * (1 - k * 0.45), cs = (dx / len) * z, sn = (dy / len) * z;
      c.globalAlpha = Math.min(1, a);
      c.setTransform(cs, sn, -sn, cs, p.lx * z, p.ly * z);
      c.drawImage(atlas, 0, k < 0.08 ? RGB.puti.row : p.rgb.row, 64, 16, -w, -w * 1.15, len + w * 2, w * 2.3);
    }
    c.setTransform(z, 0, 0, z, 0, 0);
    if (!front) for (const o of P.words) {
      any = true;
      const fall = Math.max(0, o.t - o.hold);
      const fade = fall ? Math.max(0, 1 - fall / 2) : 1;
      const glow = o.ember * Math.min(1, Math.max(0, (o.t - 0.55) / 0.35)) * Math.max(0, 1 - fall * 2.5);
      if (glow) { c.globalAlpha = glow; c.drawImage(o.img, 0, o.top); }
      let now = null;
      for (const p of o.pts) {
        const k = Math.min(1, Math.max(0, (o.t - p.d) / 0.75)), e = 1 - (1 - k) ** 4;
        const x = o.cx + (p.tx - o.cx) * e + p.vx * fall, y = o.cy + (p.ty - o.cy) * e + p.vy * fall + 34 * fall * fall;
        const tw = 0.76 + 0.24 * Math.sin(o.t * 9 + p.f);
        c.globalAlpha = fade * tw * (fall > 0.6 ? 0.4 + Math.random() * 0.6 : 1);
        if (p.rgb !== now) { now = p.rgb; c.fillStyle = `rgb(${now})`; }
        c.fillRect(x - o.s / 2, y - o.s / 2, o.s, o.s);
      }
    }
    c.globalAlpha = 1;
    c.globalCompositeOperation = 'source-over';
    return any;
  }

  function drawPapers(c) {
    for (const p of P.papers) {
      c.save(); c.translate(p.x, p.y); c.rotate(p.r); c.scale(1, Math.abs(Math.cos(p.r * 1.7)) * 0.8 + 0.2);
      c.fillStyle = K.tint(p.c); c.fillRect(-p.w / 2, -p.h / 2, p.w, p.h); c.restore();
    }
  }

  function shake(n) { if (!calm.matches) P.quake = Math.max(P.quake, n); }

  Object.assign(P, { rnd, pick, color, flash, spark, spray, burst, rocket, puff, drawSmoke, scraps, scorch, sweep, word, room, update, drawParts, drawPapers, shake, pan, calm });
  window.Pulbura = P;
})();
