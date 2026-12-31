/* Paninda: the twelve paputok and one broom.
   Every tool may define down(p), move(p, prev), up(p), tick(dt, p) and hover(p). */
(() => {
  'use strict';

  const K = window.Kalye, T = window.Tunog, F = window.Pulbura;
  const { rnd, pick, RGB, pan } = F;
  const TAU = Math.PI * 2;
  const INK = '#4a1410';
  const props = [];
  const reel = { trail: [], horn: null, boga: null, lusis: null, broom: null, bottle: null, notes: [] };
  // main.js replaces these
  const world = { react() {}, lit() {}, say() {}, brownout() {}, hush() {} };

  const DISPLAY = 'Chango, "Arial Black", sans-serif';
  function label(c, s, x, y, size, f) {
    c.font = `${size}px ${DISPLAY}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = f; c.fillText(s, x, y);
  }
  function shape(c, pts, f, line = 1.8) {
    c.beginPath(); pts.forEach((p) => c.lineTo(p[0], p[1])); c.closePath();
    c.fillStyle = f; c.fill();
    if (line) { c.strokeStyle = INK; c.lineWidth = line; c.lineJoin = 'round'; c.stroke(); }
  }
  function box(c, x, y, w, h, r, f, line = 1.8) {
    c.beginPath(); c.roundRect(x, y, w, h, r); c.fillStyle = f; c.fill();
    if (line) { c.strokeStyle = INK; c.lineWidth = line; c.stroke(); }
  }
  function wick(c, x, y, x2, y2) {
    c.strokeStyle = '#6d8f5a'; c.lineWidth = 2.4; c.lineCap = 'round';
    c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + (x2 - x) * 0.2, y2, x2, y2); c.stroke();
  }

  /* Bodies: drawn in units, origin at the middle of the base, y up is negative. */
  const BODY = {
    lusis(c) {
      c.lineCap = 'round';
      [[-9, '#d8342a'], [0, '#26958d'], [9, '#d2477c']].forEach(([x, f], i) => {
        c.strokeStyle = INK; c.lineWidth = 2; c.beginPath(); c.moveTo(x * 0.3, 0); c.lineTo(x, -28); c.stroke();
        c.strokeStyle = INK; c.lineWidth = 6.4; c.beginPath(); c.moveTo(x, -26); c.lineTo(x * 1.9, -54 + i % 2 * -3); c.stroke();
        c.strokeStyle = f; c.lineWidth = 3.6; c.beginPath(); c.moveTo(x, -26); c.lineTo(x * 1.9, -54 + i % 2 * -3); c.stroke();
      });
    },
    watusi(c) {
      // sold in little sheets of red dabs
      box(c, -19, -44, 38, 44, 2, '#f4ecd8');
      for (let r = 0; r < 4; r++) for (let i = 0; i < 3; i++) box(c, -14 + i * 10, -39 + r * 10, 7, 5, 2.5, '#d8342a', 1);
    },
    piccolo(c) {
      box(c, -20, -34, 40, 34, 2.5, '#26958d');
      box(c, -20, -34, 40, 12, 2.5, '#1b6f69');
      [-12, -4, 4, 12].forEach((x, i) => { box(c, x - 2.5, -50 - (i % 2) * 4, 5, 26, 1.5, '#f4ecd8', 1.4); box(c, x - 2.5, -52 - (i % 2) * 4, 5, 7, 1.5, '#d8342a', 1.4); });
      box(c, -20, -24, 40, 24, 2.5, '#26958d'); label(c, 'PIC', 0, -12, 12, '#fff4d9');
    },
    kwitis(c) {
      c.strokeStyle = INK; c.lineWidth = 3.6; c.lineCap = 'round'; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -40); c.stroke();
      c.strokeStyle = '#c98f4b'; c.lineWidth = 1.6; c.stroke();
      box(c, -6, -54, 12, 24, 2, '#d8342a'); shape(c, [[-8, -53], [0, -68], [8, -53]], '#2c6fa3');
      c.fillStyle = '#fff4d9'; c.fillRect(-5, -47, 10, 3); c.fillRect(-5, -40, 10, 3);
      wick(c, 3, -30, 10, -22);
    },
    fountain(c) {
      shape(c, [[-19, 0], [-5, -46], [5, -46], [19, 0]], '#d2477c');
      shape(c, [[-15.6, -11], [-12.2, -22.5], [12.2, -22.5], [15.6, -11]], '#fff4d9', 0);
      K.star(c, 0, -16.5, 5.4, 2.3, 5, '#2c6fa3');
      shape(c, [[-8, -36], [-5, -46], [5, -46], [8, -36]], '#2c6fa3', 1.2);
      wick(c, 0, -46, 7, -55);
    },
    trompillo(c, spin = 0.3) {
      c.save(); c.translate(0, -30); c.rotate(spin);
      for (let i = 0; i < 3; i++) { c.rotate(TAU / 3); box(c, 13, -5, 12, 9, 2, ['#2c6fa3', '#d8342a', '#26958d'][i], 1.6); }
      c.strokeStyle = INK; c.lineWidth = 8; c.beginPath(); c.arc(0, 0, 16, 0, TAU); c.stroke();
      c.strokeStyle = '#d8342a'; c.lineWidth = 5; c.beginPath(); c.arc(0, 0, 16, 0, TAU); c.stroke();
      c.strokeStyle = '#fff4d9'; c.lineWidth = 2; c.setLineDash([4, 4]); c.beginPath(); c.arc(0, 0, 16, 0, TAU); c.stroke(); c.setLineDash([]);
      c.fillStyle = INK; c.beginPath(); c.arc(0, 0, 4, 0, TAU); c.fill();
      c.restore();
    },
    luces(c) {
      box(c, -7, -58, 14, 58, 2, '#2c6fa3');
      ['#d8342a', '#fff4d9', '#d8342a', '#fff4d9', '#d8342a'].forEach((f, i) => shape(c, [[-7, -8 - i * 10], [7, -14 - i * 10], [7, -20 - i * 10], [-7, -14 - i * 10]], f, 0));
      box(c, -7, -58, 14, 58, 2, 'rgba(0,0,0,0)');
      wick(c, 0, -58, 8, -66);
    },
    sinturon(c) {
      c.strokeStyle = '#6d8f5a'; c.lineWidth = 2.4; c.beginPath(); c.moveTo(0, -60); c.lineTo(0, 0); c.stroke();
      for (let i = 0; i < 7; i++) [-1, 1].forEach((d) => {
        c.save(); c.translate(0, -52 + i * 7.6); c.rotate(d * 0.32); box(c, d < 0 ? -18 : 1, -2.8, 17, 5.8, 1.6, i % 3 === 1 ? '#c22a24' : '#e03b2f', 1.3); c.restore();
      });
    },
    boga(c) {
      c.save(); c.translate(0, -10); c.rotate(-0.72);
      box(c, -26, -8, 44, 16, 2, '#e8e4da'); box(c, 16, -6, 26, 12, 2, '#d8d3c6'); box(c, 11, -9.5, 9, 19, 2, '#2c6fa3');
      box(c, -29, -9.5, 8, 19, 2, '#2c6fa3');
      c.restore();
    },
    lolo(c) {
      shape(c, [[-31, 0], [0, -52], [31, 0]], '#d9b98a', 2.2);
      shape(c, [[-24, -4], [0, -44], [24, -4]], '#d8342a', 0);
      label(c, 'SUPER', 0, -19, 7, '#ffe08a'); label(c, 'LOLO', 0, -9.5, 10.5, '#fff4d9');
      wick(c, 0, -52, 13, -62);
    },
    goodbye(c) {
      shape(c, [[-46, 0], [0, -66], [46, 0]], '#efe3c8', 2.4);
      // wrapped in old newspaper
      c.strokeStyle = 'rgba(74,20,16,.28)'; c.lineWidth = 1.2; c.beginPath();
      for (let i = 1; i < 11; i++) { const w = 46 * (1 - i / 11) - 5; if (w > 3) { c.moveTo(-w, -i * 6); c.lineTo(w, -i * 6); } }
      c.stroke();
      shape(c, [[-40, -3], [-26, -23], [26, -23], [40, -3]], '#2b2140', 0);
      label(c, 'GOODBYE', 0, -16.5, 8, '#ffd34d'); label(c, 'PHILIPPINES', 0, -7.6, 8, '#fff4d9');
      wick(c, 0, -66, 15, -76);
    },
    torotot(c) {
      c.save(); c.translate(0, -4); c.rotate(0.5);
      shape(c, [[-3.5, 0], [3.5, 0], [15, -50], [-15, -50]], '#26958d');
      shape(c, [[-5.3, -8], [5.3, -10], [8, -22], [-8, -20]], '#f4ecd8', 0); shape(c, [[-10.4, -30], [10.6, -32], [13, -42], [-12.6, -40]], '#d2477c', 0);
      for (let i = 0; i < 8; i++) { c.strokeStyle = ['#d8342a', '#fff4d9', '#2c6fa3'][i % 3]; c.lineWidth = 2.4; c.beginPath(); c.moveTo(-14 + i * 4, -50); c.lineTo(-19 + i * 5.4, -60); c.stroke(); }
      box(c, -3.5, -1, 7, 8, 1.5, '#fff4d9');
      c.restore();
    },
    walis(c) {
      c.save(); c.rotate(0.12); c.lineCap = 'round';
      for (let i = -6; i <= 6; i++) { c.strokeStyle = i % 2 ? '#a9743a' : '#7d5229'; c.lineWidth = 1.9; c.beginPath(); c.moveTo(i * 0.7, -38); c.quadraticCurveTo(i * 1.4, -20, i * 3, 0); c.stroke(); }
      box(c, -5.5, -60, 11, 24, 3, '#a9743a'); box(c, -6.5, -40, 13, 6, 2, '#d8342a', 1.4);
      c.restore();
    }
  };

  const ground = (p) => ({
    x: Math.max(24, Math.min(K.W - 24, p.x)),
    y: p.y >= K.roadTop ? Math.min(K.roadBot, p.y) : rnd(K.roadTop + (K.roadBot - K.roadTop) * 0.3, K.roadBot)
  });
  const skyTarget = (p) => {
    const lim = K.G - 235 * K.u;
    return { x: Math.max(20, Math.min(K.W - 20, p.x)), y: p.y < lim ? Math.max(70, p.y) : rnd(K.G * 0.16, Math.max(K.G * 0.2, lim)) };
  };

  function drawBody(c, id, x, y, s, arg) {
    c.save(); c.translate(x, y); c.scale(K.u * s, K.u * s);
    c.fillStyle = 'rgba(12,8,26,.45)'; c.beginPath(); c.ellipse(0, 0, 20, 4, 0, 0, TAU); c.fill();
    BODY[id](c, arg); c.restore();
  }

  function sizzle(x, y, n = 3) { F.spray(x, y, n, -Math.PI / 2, 2.4, 20, 130, RGB.dilaw, { l0: 0.06, l1: 0.2, size: 1.3, g: 90 }); }

  /* generic lit-fuse item */
  function fused(id, at, { wait, tip, scale = 1, sound = 0.07, bang, during }) {
    const fz = T.fizz(sound, 5200, pan(at.x));
    let t = 0;
    props.push({
      y: at.y,
      update(dt) {
        t += dt;
        const k = t / wait;
        sizzle(at.x + tip[0] * K.u * scale * (1 - k), at.y + (tip[1] + k * 8) * K.u * scale);
        if (Math.random() < dt * 5) F.puff(at.x, at.y + tip[1] * K.u * scale, 9 * K.u, true, 0.16);
        if (during) during(t, wait);
        if (t < wait) return true;
        fz.stop(); bang(); return false;
      },
      draw(c) { drawBody(c, id, at.x, at.y, scale); },
      kill() { fz.stop(); }
    });
  }

  function boom(x, y, power, o = {}) {
    const u = K.u;
    F.flash(x, y - 10 * u, o.rgb || [255, 206, 130], power * 1.2, 330 + 330 * power);
    F.spray(x, y - 6 * u, 26 + 60 * power, -Math.PI / 2, 1.7, 60, 520 * power + 120, [RGB.dilaw, RGB.ginto, RGB.puti], { l0: 0.12, l1: 0.5 + power * 0.3, size: 2, g: 260, drag: 3.2 });
    for (let i = 0; i < 3 + power * 6; i++) F.puff(x + rnd(-20, 20) * u, y - rnd(0, 30) * u, rnd(16, 34) * u * (0.6 + power), true, 0.3, rnd(-34, 34), rnd(-40, -8));
    F.scraps(x, y, o.paper == null ? 16 + power * 40 : o.paper, 0.6 + power * 0.7);
    F.scorch(x, y, 16 * u * (0.7 + power));
    F.shake(power * 11);
    T.bang(power, 0, pan(x));
    world.react(x, power);
  }

  /* ---------- Paninda ---------- */
  const TOOLS = [
    {
      id: 'kwitis', name: 'Kwitis', hint: 'Pindutin ang langit. Diinan para sunod-sunod.',
      wait: 0,
      down(p) { this.fire(p); this.wait = 0.42; },
      tick(dt, p) { this.wait -= dt; if (this.wait <= 0) { this.fire(p); this.wait = 0.24; } },
      fire(p) {
        const t = skyTarget(p), x = Math.max(34, Math.min(K.W - 34, p.x + rnd(-14, 14) * K.u));
        const y = K.roadTop + (K.roadBot - K.roadTop) * 0.42;
        reel.bottle = { x, y, t: 0 };
        F.spray(x, y - 30 * K.u, 12, Math.PI / 2, 0.8, 40, 200, RGB.ginto, { l0: 0.1, l1: 0.35 });
        F.puff(x, y - 20 * K.u, 18 * K.u, true, 0.25);
        F.rocket(x, y - 56 * K.u, t.x, t.y, { power: rnd(0.85, 1.12), done: () => world.react(t.x, 0.32) });
        world.lit();
      }
    },
    {
      id: 'lusis', name: 'Lusis', hint: 'I-drag sa ere. Isulat ang pangalan mo, tapos kunan ng litrato.',
      hover(p) { reel.lusis = p; },
      down(p) { reel.lusis = p; reel.trail.push({ x: p.x, y: p.y, t: 0, gap: true }); this.fz = T.fizz(0.1, 5600, pan(p.x)); world.lit(); },
      move(p) { reel.lusis = p; const l = reel.trail[reel.trail.length - 1]; if (!l || Math.hypot(l.x - p.x, l.y - p.y) > 2.5) reel.trail.push({ x: p.x, y: p.y, t: 0 }); if (reel.trail.length > 2600) reel.trail.shift(); },
      tick(dt, p) { F.spray(p.x, p.y, 7, 0, Math.PI, 40, 260, [RGB.puti, RGB.dilaw, RGB.ginto], { l0: 0.1, l1: 0.42, size: 1.3, g: 120, drag: 3 }); if (Math.random() < 0.1) T.crack(0.03, pan(p.x)); },
      up() { if (this.fz) this.fz.stop(); this.fz = null; }
    },
    {
      id: 'fountain', name: 'Fountain', hint: 'Itayo sa kalsada.',
      down(p) {
        const at = ground(p), cols = [RGB.puti, F.color(), RGB.ginto], fz = T.fizz(0.13, 3400, pan(at.x));
        let t = 0; world.lit();
        props.push({
          y: at.y,
          update(dt) {
            t += dt;
            const k = Math.min(1, t * 1.4) * (t > 5.6 ? Math.max(0, (6.6 - t)) : 1);
            const c = t < 2.2 ? RGB.ginto : t < 4.2 ? cols[1] : [RGB.puti, cols[1], RGB.dilaw];
            F.spray(at.x, at.y - 46 * K.u, 260 * dt * k, -Math.PI / 2, 0.27, 300 * k, 620 * k, c, { l0: 0.5, l1: 1.15, size: 1.7, g: 520, drag: 0.7 });
            if (Math.random() < dt * 9) F.flash(at.x, at.y - 90 * K.u, Array.isArray(c[0]) ? c[1] : c, 0.24 * k, 330);
            if (Math.random() < dt * 5) F.puff(at.x, at.y - 60 * K.u, 20 * K.u, true, 0.14, rnd(-10, 22), rnd(-60, -30));
            if (Math.random() < dt * 14) T.crack(0.05, pan(at.x));
            if (t < 6.6) return true;
            fz.stop(); F.scorch(at.x, at.y, 14 * K.u); return false;
          },
          draw(c) { drawBody(c, 'fountain', at.x, at.y, 1); }, kill() { fz.stop(); }
        });
      }
    },
    {
      id: 'trompillo', name: 'Trompillo', hint: 'Isabit sa poste at panoorin umikot.',
      down(p) {
        const at = ground(p), rgb = F.color(), rgb2 = F.color(), fz = T.fizz(0.12, 2600, pan(at.x)), h = 132;
        let t = 0, a = 0; world.lit();
        props.push({
          y: at.y,
          update(dt) {
            t += dt;
            const v = Math.min(1, t / 1.2) * (t > 5.4 ? Math.max(0.1, (6.6 - t) / 1.2) : 1), u = K.u;
            a += dt * 17 * v; fz.set(0.05 + v * 0.1, 1600 + v * 1900 + Math.sin(a) * 400);
            for (let i = 0; i < 3; i++) {
              const an = a + (i * TAU) / 3, X = at.x + Math.cos(an) * 22 * u, Y = at.y - h * u + Math.sin(an) * 22 * u;
              F.spray(X, Y, 105 * dt * v, an - 1.9, 0.16, 190 * v, 380 * v, i === 1 ? rgb2 : rgb, { l0: 0.3, l1: 0.75, size: 1.8, g: 130, drag: 1.7 });
            }
            if (Math.random() < dt * 8) F.flash(at.x, at.y - h * u, rgb, 0.26 * v, 340);
            if (Math.random() < dt * 4) F.puff(at.x, at.y - h * u, 22 * u, true, 0.12);
            if (t < 6.6) return true;
            fz.stop(); return false;
          },
          draw(c) {
            const u = K.u;
            c.strokeStyle = K.tint('#b98a52'); c.lineWidth = 5 * u; c.lineCap = 'round';
            c.beginPath(); c.moveTo(at.x, at.y); c.lineTo(at.x, at.y - h * u); c.stroke();
            c.save(); c.translate(at.x, at.y - (h - 30) * u); c.scale(u, u); BODY.trompillo(c, a); c.restore();
          }, kill() { fz.stop(); }
        });
      }
    },
    {
      id: 'luces', name: 'Luces', hint: 'Walong putok na may iba-ibang kulay.',
      down(p) {
        const at = ground(p); let t = 0, n = 0; world.lit();
        props.push({
          y: at.y,
          update(dt) {
            t += dt; const u = K.u;
            sizzle(at.x, at.y - 60 * u, 2);
            if (t > 0.5 + n * 0.55 && n < 8) {
              n++;
              const rgb = F.color(), tx = at.x + rnd(-90, 90) * u, ty = Math.max(80, K.G - rnd(250, 430) * u);
              F.rocket(at.x, at.y - 60 * u, tx, ty, { power: 0.5, kind: pick(['peony', 'dahlia', 'ring', 'kaluskos']), rgb, dur: 0.62 });
              F.flash(at.x, at.y - 60 * u, rgb, 0.5, 260); T.bang(0.26, 0, pan(at.x)); F.puff(at.x, at.y - 62 * u, 16 * u, true, 0.25);
              if (n % 3 === 0) world.react(at.x, 0.3);
            }
            return t < 5.4;
          },
          draw(c) { drawBody(c, 'luces', at.x, at.y, 1); }
        });
      }
    },
    {
      id: 'sinturon', name: 'Sinturon ni Hudas', hint: 'Ilatag sa kalsada at magtakip ng tenga.',
      down(p) {
        const at = ground(p), u0 = K.u, len = Math.min(300 * u0, K.W - 56), n = 58;
        const x0 = Math.max(28, Math.min(K.W - 28 - len, at.x - len / 2)), pts = [], ph = rnd(0, 6);
        for (let i = 0; i < n; i++) pts.push([x0 + (i / (n - 1)) * len, Math.max(K.roadTop, Math.min(K.roadBot, at.y + Math.sin(i * 0.2 + ph) * 9 * u0))]);
        const fz = T.fizz(0.06, 5200, pan(x0)); let t = 0, k = 0; world.lit();
        props.push({
          y: at.y,
          update(dt) {
            t += dt; const u = K.u;
            const want = Math.min(n, Math.floor(Math.max(0, t - 0.8) * 15));
            while (k < want) {
              const [x, y] = pts[k++], pw = rnd(0.24, 0.42);
              F.flash(x, y, [255, 206, 130], 0.34, 240);
              F.spray(x, y, 12, -Math.PI / 2, 1.6, 60, 360, [RGB.dilaw, RGB.puti, RGB.kahel], { l0: 0.08, l1: 0.3, size: 1.8, g: 260, drag: 3 });
              F.puff(x, y - 8 * u, rnd(12, 24) * u, true, 0.24, rnd(-16, 16), rnd(-44, -14));
              F.scraps(x, y, 5, 0.75); T.bang(pw, 0, pan(x)); F.shake(1.8);
              if (k % 14 === 0) world.react(x, 0.45);
            }
            if (k < n) { sizzle(pts[k][0], pts[k][1], 3); return true; }
            fz.stop(); boom(pts[n - 1][0], pts[n - 1][1], 0.95); return false;
          },
          draw(c) {
            const u = K.u;
            c.strokeStyle = K.tint('#6d8f5a'); c.lineWidth = 2 * u; c.beginPath();
            for (let i = k; i < n; i++) c.lineTo(pts[i][0], pts[i][1]); c.stroke();
            for (let i = k; i < n; i++) {
              c.save(); c.translate(pts[i][0], pts[i][1]); c.rotate((i % 2 ? 1 : -1) * 0.5 + 1.57);
              c.fillStyle = K.tint(i % 5 ? '#ff4a3a' : '#ffd34d'); c.fillRect(i % 2 ? 0 : -10 * u, -1.9 * u, 10 * u, 3.8 * u); c.restore();
            }
          }, kill() { fz.stop(); }
        });
      }
    },
    {
      id: 'watusi', name: 'Watusi', bawal: true, hint: 'Ikaskas sa kalsada at panoorin sumayaw.',
      dist: 0,
      down(p) { this.dist = 0; for (let i = 0; i < 3; i++) this.drop(p); world.lit(); },
      move(p, q) { this.dist += Math.hypot(p.x - q.x, p.y - q.y); if (this.dist > 34 * K.u) { this.dist = 0; this.drop(p); } },
      drop(p) {
        if (props.length > 60) return;
        const at = ground({ x: p.x + rnd(-12, 12), y: p.y + rnd(-8, 8) }); let t = 0, life = rnd(2, 3.4), x = at.x, y = at.y, h = 0, vh = 0, vx = 0, next = 0;
        props.push({
          y,
          update(dt) {
            t += dt; const u = K.u;
            if (t > next) {
              next = t + rnd(0.07, 0.24); vx = rnd(-130, 130) * u; vh = rnd(50, 210) * u;
              F.spray(x, y - h, 6, -Math.PI / 2, 2.6, 30, 190, [RGB.kahel, RGB.puti, RGB.dilaw], { l0: 0.06, l1: 0.22, size: 1.4, g: 160 });
              T.crack(rnd(0.07, 0.2), pan(x));
              if (Math.random() < 0.4) F.flash(x, y, RGB.kahel, 0.13, 130);
              if (Math.random() < 0.3) F.puff(x, y - h, 9 * u, true, 0.2);
            }
            vh -= 700 * u * dt; h = Math.max(0, h + vh * dt); x += vx * dt; x = Math.max(8, Math.min(K.W - 8, x));
            if (t < life) return true;
            F.scraps(x, y, 1, 0.2); return false;
          },
          draw(c) { c.fillStyle = '#ff6a4a'; c.save(); c.translate(x, y - h); c.rotate(t * 13); c.fillRect(-4 * K.u, -1.8 * K.u, 8 * K.u, 3.6 * K.u); c.restore(); }
        });
      }
    },
    {
      id: 'piccolo', name: 'Piccolo', bawal: true, hint: 'Ikiskis, ihagis, takbo.',
      down(p) {
        const at = ground(p), u = K.u, sx = K.cx + rnd(-40, 40) * u, sy = K.roadBot + 26 * u, wait = rnd(0.95, 1.4); let t = 0, px = sx, py = sy; world.lit();
        const fz = T.fizz(0.05, 6000, pan(at.x)); T.walis(0);
        props.push({
          y: at.y,
          update(dt) {
            t += dt; const k = Math.min(1, t / 0.55);
            const h = k < 1 ? Math.sin(k * Math.PI) * 120 * u : Math.abs(Math.sin((t - 0.55) * 11)) * 15 * u * Math.max(0, 1 - (t - 0.55) * 2.4);
            px = sx + (at.x - sx) * k; py = sy + (at.y - sy) * k - h; sizzle(px, py, 2);
            if (Math.random() < dt * 16) F.puff(px, py, 6 * u, true, 0.2);
            if (t < wait) return true;
            fz.stop(); boom(px, at.y, 0.42, { paper: 8 }); return false;
          },
          draw(c) { c.save(); c.translate(px, py); c.rotate(t * (t < 0.55 ? 16 : 2)); c.scale(u, u); c.fillStyle = '#f4ecd8'; c.fillRect(-9, -2.2, 18, 4.4); c.fillStyle = '#d8342a'; c.fillRect(-9, -2.2, 5, 4.4); c.restore(); },
          kill() { fz.stop(); }
        });
      }
    },
    {
      id: 'boga', name: 'Boga', bawal: true, hint: 'Diinan para magkarga ng alcohol, bitawan para pumutok.',
      hover(p) { this.aim(p); },
      aim(p) {
        const b = reel.boga || (reel.boga = { ch: 0, kick: 0, a: -1.2 });
        b.x = K.cx; b.y = K.roadBot - 4 * K.u;
        b.a = Math.max(-Math.PI + 0.25, Math.min(-0.25, Math.atan2(Math.min(p.y, b.y - 20) - b.y, p.x - b.x)));
      },
      down(p) { this.aim(p); reel.boga.ch = 0; this.fz = T.fizz(0.03, 900, 0); this.held = true; },
      move(p) { this.aim(p); },
      tick(dt) { const b = reel.boga; b.ch = Math.min(1, b.ch + dt * 0.85); if (this.fz) this.fz.set(0.02 + b.ch * 0.08, 700 + b.ch * 2600); },
      up() {
        if (this.fz) this.fz.stop();
        if (!this.held) return;
        this.held = false;
        const b = reel.boga, u = K.u, pw = 0.4 + b.ch * 0.8, m = 112 * u, x = b.x + Math.cos(b.a) * m, y = b.y + Math.sin(b.a) * m;
        world.lit(); b.kick = 1; b.ch = 0;
        F.spray(x, y, 70 * pw, b.a, 0.2, 200, 1000 * pw, [RGB.kahel, RGB.ginto, RGB.asul], { l0: 0.1, l1: 0.36, size: 3.6, g: -40, drag: 4.6 });
        for (let i = 0; i < 9; i++) F.puff(x + Math.cos(b.a) * i * 14 * u, y + Math.sin(b.a) * i * 14 * u, rnd(12, 26) * u * pw, true, 0.26, Math.cos(b.a) * 90 * pw, Math.sin(b.a) * 90 * pw);
        F.flash(x, y, RGB.kahel, pw, 460); F.shake(pw * 9); T.bang(pw, 0, pan(x)); world.react(x, pw * 0.8);
      }
    },
    {
      id: 'lolo', name: 'Super Lolo', bawal: true, hint: 'Isang malakas. Kawawa ang mga alarm ng kotse.',
      down(p) { const at = ground(p); world.lit(); fused('lolo', at, { wait: 1.9, tip: [13, -62], bang: () => boom(at.x, at.y, 1.15) }); }
    },
    {
      id: 'goodbye', name: 'Goodbye Philippines', bawal: true, hint: 'Isa lang. Pag-isipan mo muna.',
      busy: false,
      down(p) {
        if (this.busy) { world.say('nena', 'Isa-isa lang, uy!'); return; }
        this.busy = true; world.lit();
        const at = ground(p); at.x = Math.max(80 * K.u, Math.min(K.W - 80 * K.u, at.x));
        world.hush(true);
        fused('goodbye', at, {
          wait: 4.6, tip: [15, -76], scale: 1.35, sound: 0.14,
          during: (() => { let s = 0; return (t) => { if (s < 1 && t > 0.5) { s = 1; world.say('kids', 'TAKBO!!!'); } if (s < 2 && t > 2.3) { s = 2; world.say('nena', 'Diyos ko po.'); } }; })(),
          bang: () => {
            boom(at.x, at.y, 1.6, { paper: 130 }); T.bang(1.4, 0.5, 0); F.white = F.calm.matches ? 0.15 : 0.85; F.shake(30);
            for (let i = 0; i < 16; i++) F.puff(at.x + rnd(-90, 90) * K.u, at.y - rnd(0, 190) * K.u, rnd(50, 100) * K.u, true, 0.3, rnd(-40, 40), rnd(-50, -10));
            world.hush(false); world.brownout(); this.busy = false;
          }
        });
      }
    },
    {
      id: 'torotot', name: 'Torotot', hint: 'Diinan para hipan. Itaas para tumining ang tunog.',
      n: 0,
      hz: (p) => 210 + (1 - p.y / K.H) * 470,
      hover(p) { reel.horn = { x: p.x, y: p.y, on: false }; },
      down(p) { reel.horn = { x: p.x, y: p.y, on: true }; this.snd = T.torotot(); this.snd.pitch(this.hz(p)); this.n = 0; world.lit(); },
      move(p) { reel.horn = { x: p.x, y: p.y, on: true }; if (this.snd) this.snd.pitch(this.hz(p)); },
      tick(dt, p) {
        this.n -= dt;
        if (this.n <= 0) {
          this.n = 0.13;
          reel.notes.push({ x: p.x + 26 * K.u, y: p.y - 48 * K.u, t: 0 });
          for (let i = 0; i < 2; i++) F.papers.push({ x: p.x + 26 * K.u, y: p.y - 50 * K.u, vx: rnd(60, 330) * K.u, vy: rnd(-420, -160) * K.u, r: rnd(0, 6), vr: rnd(-12, 12), w: rnd(4, 9) * K.u, h: rnd(2, 4) * K.u, c: pick(['#d8342a', '#f5b81c', '#26958d', '#d2477c', '#f4ecd8']), g: rnd(K.roadTop, K.roadBot) });
        }
      },
      up() { if (this.snd) this.snd.stop(); this.snd = null; if (reel.horn) reel.horn.on = false; }
    },
    {
      id: 'walis', name: 'Walis tingting', linis: true, hint: 'I-drag sa kalsada. Ikaw ang nagkalat, ikaw ang maglinis.',
      d: 0, total: 0,
      hover(p) { reel.broom = { x: p.x, y: p.y, a: 0 }; },
      down(p) { reel.broom = { x: p.x, y: p.y, a: 0 }; F.sweep(p.x, p.y); },
      move(p, q) {
        const l = Math.hypot(p.x - q.x, p.y - q.y), n = Math.ceil(l / (16 * K.u));
        for (let i = 1; i <= n; i++) F.sweep(q.x + ((p.x - q.x) * i) / n, q.y + ((p.y - q.y) * i) / n);
        this.d += l; this.total += l;
        reel.broom = { x: p.x, y: p.y, a: Math.max(-0.5, Math.min(0.5, (p.x - q.x) * 0.05)) };
        if (this.d > 95 * K.u) { this.d = 0; T.walis(pan(p.x)); F.puff(p.x, p.y, 12 * K.u, true, 0.12); }
        if (this.total > 2600 * K.u) { this.total = 0; world.say('nena', pick(['Ang sipag naman!', 'Sana all naglilinis.', 'Pati tapat ko, ha.'])); }
      },
      up() { if (reel.broom) reel.broom.a = 0; }
    }
  ];

  /* ---------- held things and long exposures ---------- */
  function updateReel(dt) {
    for (const p of reel.trail) p.t += dt;
    while (reel.trail.length && reel.trail[0].t > 9) reel.trail.shift();
    reel.notes = reel.notes.filter((n) => (n.t += dt) < 0.9);
    if (reel.boga) reel.boga.kick *= Math.exp(-9 * dt);
    if (reel.bottle && (reel.bottle.t += dt) > 6) reel.bottle = null;
  }

  function drawTrail(c) {
    const tr = reel.trail;
    if (tr.length < 2) return;
    c.save(); c.globalCompositeOperation = 'lighter'; c.lineCap = 'round'; c.lineJoin = 'round';
    // stroke in chunks of similar age so the tail fades without a stroke per segment
    [[15, 'rgb(255,120,40)', 0.12], [6.5, 'rgb(255,178,80)', 0.45], [2.4, 'rgb(255,248,222)', 1]].forEach(([w, col, al]) => {
      c.strokeStyle = col; c.lineWidth = w * Math.max(0.8, K.u);
      for (let i = 0; i < tr.length - 1; i += 8) {
        const a = 1 - tr[i].t / 9;
        if (a <= 0) continue;
        c.globalAlpha = al * Math.min(1, a * 1.7);
        c.beginPath();
        c.moveTo(tr[i].x, tr[i].y);
        for (let k = i + 1; k <= Math.min(i + 8, tr.length - 1); k++) tr[k].gap ? c.moveTo(tr[k].x, tr[k].y) : c.lineTo(tr[k].x, tr[k].y);
        c.stroke();
      }
    });
    c.restore();
  }

  function drawBottle(c) {
    const b = reel.bottle;
    if (!b) return;
    c.save(); c.translate(b.x, b.y); c.scale(K.u, K.u); c.globalAlpha = Math.min(1, (6 - b.t) * 2);
    c.fillStyle = 'rgba(12,8,26,.45)'; c.beginPath(); c.ellipse(0, 0, 13, 3, 0, 0, TAU); c.fill();
    c.fillStyle = K.tint('#4fa36a'); c.beginPath(); c.roundRect(-7, -24, 14, 24, 4); c.fill(); c.fillRect(-3, -37, 6, 16);
    c.fillStyle = K.tint('#d8f0dc'); c.fillRect(-4.6, -20, 2, 15); c.fillStyle = K.tint('#f4ecd8'); c.fillRect(-7, -15, 14, 7);
    c.restore();
  }

  function drawHeld(c, tool) {
    const u = K.u;
    if (tool === 'lusis' && reel.lusis) {
      const p = reel.lusis;
      c.strokeStyle = K.tint('#9a938e'); c.lineCap = 'round'; c.lineWidth = 3 * u;
      c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(p.x + 16 * u, p.y + 38 * u); c.stroke();
      c.lineWidth = 1.5 * u; c.beginPath(); c.moveTo(p.x + 16 * u, p.y + 38 * u); c.lineTo(p.x + 30 * u, p.y + 74 * u); c.stroke();
      c.globalCompositeOperation = 'lighter'; K.glow(c, p.x, p.y, 34 * u, '255,206,130', 0.75); c.globalCompositeOperation = 'source-over';
    }
    if (tool === 'boga' && reel.boga) {
      const b = reel.boga;
      c.save(); c.translate(b.x, b.y); c.scale(u, u); c.rotate(b.a); c.translate(-b.kick * 18, 0);
      const pipe = (x, y, w, h, f) => { c.fillStyle = K.tint(f); c.beginPath(); c.roundRect(x, y, w, h, 3); c.fill(); };
      pipe(-20, -14, 72, 28, '#f0ece2'); pipe(48, -10, 62, 20, '#dfdace'); pipe(44, -16, 13, 32, '#3f86c0'); pipe(-26, -16, 13, 32, '#3f86c0');
      if (b.ch > 0) { c.fillStyle = `rgba(255,${200 - b.ch * 130},70,.95)`; c.beginPath(); c.roundRect(-10, -4, 50 * b.ch, 8, 4); c.fill(); }
      c.restore();
    }
    if (tool === 'torotot') {
      c.strokeStyle = '#ffd34d'; c.lineCap = 'round';
      for (const n of reel.notes) {
        c.globalAlpha = 1 - n.t / 0.9; c.lineWidth = 3 * u;
        c.beginPath(); c.arc(n.x, n.y, (12 + n.t * 170) * u, -1.75, -0.35); c.stroke();
      }
      c.globalAlpha = 1;
      if (reel.horn) { const h = reel.horn, j = h.on ? rnd(-0.03, 0.03) : 0; c.save(); c.translate(h.x, h.y); c.rotate(j); c.scale(u * 1.15, u * 1.15); BODY.torotot(c); c.restore(); }
    }
    if (tool === 'walis' && reel.broom) { const b = reel.broom; c.save(); c.translate(b.x, b.y + 8 * u); c.rotate(b.a); c.scale(u * 1.5, u * 1.5); BODY.walis(c); c.restore(); }
  }

  function icon(cv, id) {
    const c = cv.getContext('2d'), w = cv.width, s = w / 76;
    c.clearRect(0, 0, w, cv.height);
    c.save(); c.translate(w / 2, cv.height - 5 * s);
    const k = id === 'goodbye' ? 0.8 : id === 'trompillo' ? 1.12 : id === 'watusi' || id === 'fountain' ? 1.12 : 1;
    c.scale(s * k, s * k);
    if (id === 'trompillo') c.translate(0, -1);
    if (id === 'boga') c.translate(-4, -12);
    if (id === 'torotot') c.translate(-13, 0);
    BODY[id](c); c.restore();
  }

  window.Paninda = { TOOLS, props, reel, world, icon, boom, updateReel, drawTrail, drawBottle, drawHeld };
})();
