/* Handaan: the loop, the neighbors, midnight, and the controls. */
(() => {
  'use strict';

  const K = window.Kalye, T = window.Tunog, F = window.Pulbura, N = window.Paninda;
  const { rnd, pick, RGB, pan } = F;
  const $ = (id) => document.getElementById(id);
  const cv = $('kalye'), mainCtx = cv.getContext('2d', { alpha: false });
  let ctx = mainCtx; // swapped for the 9:16 stage while a video is being recorded
  let studio = null;
  const store = {
    get(k, d) { try { const v = localStorage.getItem('wp.' + k); return v == null ? d : v; } catch { return d; } },
    set(k, v) { try { localStorage.setItem('wp.' + k, v); } catch { /* private mode */ } }
  };

  let W = 0, H = 0, dockH = 0, time = 0, started = false;
  let fxA, fxB, bloom, lightC;
  let tool = N.TOOLS[0], pointer = null, prev = null;
  let power = 1, powerGoal = 1, dark = 0, hushed = false;
  let sindi = +store.get('sindi', 0) || 0;

  /* ---------- size ---------- */
  const mk = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, w | 0); c.height = Math.max(1, h | 0); return c; };
  function resize() {
    if (studio) return; // leaving the studio resizes anyway
    const w = window.innerWidth;
    layout(cv, w, window.innerHeight, $('tindahan').offsetHeight, Math.min(window.devicePixelRatio || 1, w < 720 ? 2 : 1.75));
    document.documentElement.style.setProperty('--dock', `${dockH}px`);
    F.wordTop = W < 720 ? $('top').getBoundingClientRect().bottom + 14 : Math.min(104, H * 0.12);
  }
  function layout(canvas, w, h, dock, dpr) {
    W = w; H = h; dockH = dock;
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    K.build(W, H, dockH, dpr);
    const fd = Math.min(dpr, 1.35);
    fxA = mk(W * fd, H * fd); fxB = mk(W * fd, H * fd);
    fxA.k = fxB.k = fd;
    bloom = mk(W / 6, H / 6);
    lightC = mk(W / 2, H / 2);
    dog.x = K.spots.dog.x; dog.y = K.spots.dog.y; dog.mode = 'sit';
  }

  /* ---------- the neighbors ---------- */
  const dog = { x: 0, y: 0, mode: 'sit', dir: 1, wait: 0 };
  const kids = [
    { dx: -46, look: { skin: '#b97a50', shirt: '#e8443a', dots: '#fff4d9', shorts: '#2c4f8a' }, s: 0.86, t: 0, pose: 'idle' },
    { dx: -12, look: { skin: '#a96b43', shirt: '#f5c431', dots: '#d8342a', shorts: '#4a3a30' }, s: 1, t: 0, pose: 'idle' },
    { dx: 24, look: { skin: '#c68a5e', shirt: '#2fa39a', dots: '#fff4d9', shorts: '#8c2f56' }, s: 0.76, t: 0, pose: 'idle' }
  ];
  const lola = { hit: 0, until: 0, next: 9 };
  const tanod = { on: false, x: 0, phase: 0, t: 0, cool: 20, noise: 0 };
  let alarmT = 0;

  const LINES = {
    maliit: [['kids', 'Isa pa!'], ['kids', 'Kuya, ako naman!'], ['nena', 'Kuha lang, libre!'], ['kids', 'Ang ganda!'], ['lola', 'Dahan-dahan, apo.'], ['right', 'Hoy, natutulog si baby!'], ['left', 'Saan galing \'yon?']],
    malaki: [['lola', 'Susmaryosep!'], ['lola', 'Ay, kabayo!'], ['nena', 'Mga de-lata ko!'], ['kids', 'Ang lakas nun!'], ['right', '\'Yung aso ko!'], ['left', 'Akala ko kulog!'], ['right', 'Sino \'yon?!']],
    tanod: ['Hoy! Ah, online lang pala. Tuloy!', 'May reklamo raw. Ako rin, bitin.', 'Bilangin ang daliri. Sampu? Sige.'],
    dose: [['kids', 'Talon! Para tumangkad!'], ['lola', 'Buksan lahat ng bintana!'], ['nena', 'Alugin ang barya sa bulsa!'], ['lola', 'Kain na, may hamon!'], ['right', 'Labindalawa ba \'yang prutas mo?'], ['left', 'Manigong Bagong Taon!'], ['nena', 'Bayaran n\'yo na utang n\'yo!']]
  };

  let bubbles = [];
  function say(who, str) {
    const s = K.spots[who];
    if (!s || !started || studio) return;
    bubbles = bubbles.filter((b) => { if (b.who === who) { b.el.remove(); return false; } return true; });
    if (bubbles.length > 3) bubbles.shift().el.remove();
    const el = document.createElement('div');
    el.className = 'usap'; el.textContent = str;
    $('bubbles').append(el);
    const off = { kids: 66, lola: 52, nena: 30, dog: 42, jeepTop: 38, tanod: 72, left: 0, right: 0 }[who] || 20;
    const w = el.offsetWidth, h = el.offsetHeight;
    const x = Math.max(8, Math.min(W - w - 8, s.x - w / 2)), y = Math.max(70, s.y - off * K.u - h - 8);
    el.style.left = `${x}px`; el.style.top = `${y}px`;
    el.style.setProperty('--buntot', `${Math.max(14, Math.min(w - 14, s.x - x))}px`);
    const b = { who, el };
    bubbles.push(b);
    setTimeout(() => el.classList.add('alis'), 2500);
    setTimeout(() => { el.remove(); bubbles = bubbles.filter((o) => o !== b); }, 2750);
  }

  let sayCool = 0;
  function react(x, p) {
    tanod.noise += p;
    if (p > 0.5) {
      kids.forEach((k) => { k.pose = 'ears'; k.t = 0.9 + p * 0.6; });
      if (dog.mode === 'sit') { dog.mode = 'run'; if (Math.random() < 0.6) T.bark(2, 0); }
      dog.wait = 6;
    } else if (p > 0.28 && kids[0].pose === 'idle' && Math.random() < 0.3) kids.forEach((k) => { k.pose = 'wave'; k.t = 1.1; });
    if (p >= 1.1 && alarmT <= 0) {
      alarmT = 4.6;
      setTimeout(() => { T.alarm(4.3, 0.5); say('jeepTop', 'WEE-OO WEE-OO'); }, 420);
    }
    if (sayCool <= 0 && !hushed && Math.random() < 0.12 + p * 0.42) {
      sayCool = 1.6;
      const [who, line] = pick(p > 0.5 ? LINES.malaki : LINES.maliit);
      setTimeout(() => say(who, line), 260);
    }
  }

  function brownout() {
    if (dark > 0) return;
    dark = 5.2; powerGoal = 0; T.hum(false);
    setTimeout(() => { T.crowd('aww', 1.7, 0.16); say('lola', 'Ay, brownout!'); }, 650);
    setTimeout(() => say('nena', 'Nasaan ang kandila?'), 2300);
  }

  function neighbors(dt) {
    sayCool -= dt; alarmT -= dt;
    kids.forEach((k) => { if (k.pose !== 'idle' && (k.t -= dt) <= 0) k.pose = finale.on ? 'jump' : 'idle'; if (k.pose === 'jump' && k.t <= 0) k.t = 1; });

    if (dog.mode === 'run' || dog.mode === 'back') {
      const to = dog.mode === 'run' ? K.spots.hide : K.spots.dog, dx = to.x - dog.x, v = (dog.mode === 'run' ? 330 : 90) * K.u * dt;
      dog.dir = dx > 0 ? 1 : -1;
      if (Math.abs(dx) <= v) { dog.x = to.x; dog.y = to.y; dog.mode = dog.mode === 'run' ? 'hide' : 'sit'; dog.dir = dog.mode === 'hide' ? -1 : 1; }
      else { dog.x += Math.sign(dx) * v; dog.y += (to.y - dog.y) * Math.min(1, dt * 4); }
    } else if (dog.mode === 'hide' && (dog.wait -= dt) <= 0 && !finale.on) dog.mode = 'back';

    // Lola joins in with the kaldero now and then
    lola.next -= dt;
    if (lola.next <= 0) { lola.next = finale.on ? 2.6 : rnd(16, 30); lola.until = finale.on ? 2 : 1.3; }
    lola.hit *= Math.exp(-13 * dt);
    if (lola.until > 0) { lola.until -= dt; if (lola.hit < 0.09) { lola.hit = 1; if (started) T.kaldero(pan(K.spots.lola.x)); } }

    tanod.cool -= dt; tanod.noise = Math.max(0, tanod.noise - dt * 0.45);
    if (!tanod.on && tanod.noise > 13 && tanod.cool <= 0 && !finale.on) Object.assign(tanod, { on: true, x: -30, phase: 0, t: 0 });
    if (tanod.on) {
      const stop = Math.max(60, K.cx - 215 * K.u), y = K.roadTop + 14 * K.u;
      K.spots.tanod = { x: tanod.x, y };
      if (tanod.phase === 0) { tanod.x += 125 * K.u * dt; if (tanod.x >= stop) { tanod.phase = 1; tanod.t = 3.4; T.pito(-0.5); setTimeout(() => say('tanod', pick(LINES.tanod)), 450); } }
      else if (tanod.phase === 1) { if ((tanod.t -= dt) <= 0) tanod.phase = 2; }
      else { tanod.x -= 125 * K.u * dt; if (tanod.x < -40) { tanod.on = false; tanod.cool = 50; tanod.noise = 0; } }
    }

    if (dark > 0) {
      dark -= dt;
      if (dark <= 0) { powerGoal = 1; T.hum(true); T.crowd('yehey', 1.8, 0.24); say('kids', 'YEHEEEY!'); kids.forEach((k) => { k.pose = 'jump'; k.t = 1.8; }); setTimeout(() => say('nena', 'May ilaw na!'), 700); }
    }
    // power snaps off, then flickers back like a tired transformer
    if (powerGoal < power) power = Math.max(powerGoal, power - dt * 9);
    else if (power < powerGoal) power = Math.min(powerGoal, Math.max(0, power + dt * (Math.random() < 0.25 ? -3 : 2.4)));
  }

  /* ---------- the rest of the barangay, celebrating in the distance ---------- */
  let nextFar = 0.5;
  function ambient(dt) {
    if (hushed) return;
    nextFar -= dt;
    if (nextFar > 0) return;
    const m = minutesLeft();
    const rate = studio ? 3.2 : finale.on ? 5 : isNewYear() ? 1.7 : m < 5 ? 2.6 : m < 60 ? 1.4 : m < 360 ? 0.8 : 0.3;
    nextFar = -Math.log(1 - Math.random()) / rate;
    const x = rnd(0, W), y = rnd(Math.max(60, K.G - 520 * K.u), K.G - 235 * K.u);
    F.rocket(x, K.G - 150 * K.u, x + rnd(-20, 20), y, { far: 1, power: rnd(0.22, 0.42), dur: rnd(0.6, 0.9) });
  }

  /* ---------- clock: always Philippine time ---------- */
  const PHT = 8 * 3600e3, DAY = 864e5;
  const pinas = () => new Date(Date.now() + PHT);
  const nextYear = () => pinas().getUTCFullYear() + 1;
  let practice = 0, lastSec = null, lastText = '', target = 0, targetYear = 0;
  function setTarget() { targetYear = nextYear(); target = Date.UTC(targetYear, 0, 1) - PHT; }
  setTarget();
  const isNewYear = () => { const d = pinas(); return d.getUTCMonth() === 0 && d.getUTCDate() === 1; };
  const minutesLeft = () => (target - Date.now()) / 6e4;

  function clock() {
    const now = Date.now();
    const goal = practice || target, left = goal - now;
    if (left <= 0) {
      const year = practice ? (isNewYear() ? targetYear - 1 : targetYear) : targetYear;
      const late = !practice && -left > 9e4; // tab was asleep through midnight
      practice = 0; setTarget(); showNumber('');
      if (!late) startFinale(year);
    } else if (left <= 10000) {
      const s = Math.ceil(left / 1000);
      if (s !== lastSec) { lastSec = s; showNumber(s); if (started) T.tick(s === 1); }
    } else if (lastSec) { lastSec = null; showNumber(''); }

    let html;
    if (isNewYear() && !practice) {
      $('orasLabel').textContent = 'Manigong Bagong Taon, Pilipinas';
      html = [...String(targetYear - 1)].map((d) => `<i>${d}</i>`).join('');
    } else {
      $('orasLabel').textContent = practice ? 'Praktis lang muna' : `Bago mag-${targetYear} sa Pinas`;
      const s = Math.max(0, Math.ceil(((practice || target) - now) / 1000)), d = Math.floor(s / 86400);
      const f = [Math.floor((s % 86400) / 3600), Math.floor((s % 3600) / 60), s % 60].map((n) => [...String(n).padStart(2, '0')].map((q) => `<i>${q}</i>`).join(''));
      html = (d ? `${d} <small>araw</small> ` : '') + f.join('<i class="tuldok">:</i>');
    }
    if (html !== lastText) { lastText = html; $('oras').innerHTML = html; }
  }

  function showNumber(n) {
    const el = $('bilang');
    el.textContent = '';
    if (n === '' || !started) return;
    const s = document.createElement('span'); s.textContent = n; el.append(s);
  }

  /* ---------- 12:00 ---------- */
  const finale = { on: false, t: 0, next: 0, cues: [], year: 0 };
  const jump = { y: 0, v: 0, n: 0 };
  let coins = [];

  function startFinale(year) {
    finale.on = true; finale.t = 0; finale.next = 0; finale.year = year;
    finale.cues = [
      [0, () => { F.word(year, { size: 260, hold: 4 }); F.white = F.calm.matches ? 0 : 0.35; F.shake(12); T.crowd('yehey', 2.6, 0.3); }],
      [1.2, () => auto('sinturon', 0.35)], [2, () => { T.alarm(4.2, 0.5); alarmT = 4.6; }],
      [4, () => { auto('fountain', 0.2); auto('fountain', 0.8); }],
      [7.5, () => { F.word('Manigong Bagong Taon', { hold: 4.5, rgb: RGB.puti, rgb2: RGB.dilaw }); T.crowd('yehey', 2.4, 0.24); }],
      [12, () => { auto('trompillo', 0.28); auto('trompillo', 0.72); }], [16, () => auto('luces', 0.5)],
      [20, () => auto('sinturon', 0.6)], [24, () => F.word('Kumpleto ang daliri', { hold: 4, rgb: RGB.dagat })],
      [28, () => { auto('fountain', 0.35); auto('fountain', 0.65); }], [32, () => auto('lolo', 0.5)],
      [36, () => T.crowd('yehey', 2.4, 0.24)]
    ];
    kids.forEach((k) => { k.pose = 'jump'; k.t = 1; });
    lola.next = 0.4;
    jump.n = 0; $('tangkad').textContent = 'Para tumangkad ngayong taon';
    if (started) $('talonan').hidden = false;
  }

  function auto(id, fx) {
    const t = N.TOOLS.find((o) => o.id === id);
    t.down({ x: W * fx, y: K.roadTop + (K.roadBot - K.roadTop) * rnd(0.45, 0.9) });
  }

  function runFinale(dt) {
    if (!finale.on) return;
    finale.t += dt;
    while (finale.cues.length && finale.cues[0][0] <= finale.t) finale.cues.shift()[1]();
    if ((finale.next -= dt) <= 0) {
      const wordy = F.words.length > 0;
      finale.next = wordy ? rnd(0.2, 0.45) : rnd(0.07, 0.2);
      const x = rnd(W * 0.04, W * 0.96), y = wordy ? rnd(K.G * 0.55, K.G - 250 * K.u) : rnd(K.G * 0.12, K.G - 250 * K.u);
      F.rocket(x, K.G - 60 * K.u, x + rnd(-50, 50) * K.u, Math.max(60, y), { power: rnd(0.65, 1.25) * (wordy ? 0.6 : 1), dur: rnd(0.6, 0.9) });
      if (Math.random() < 0.3) T.toot(rnd(240, 520), rnd(0.3, 0.9), rnd(-0.9, 0.9), 0.05);
      if (Math.random() < 0.14) { const l = pick(LINES.dose); say(l[0], l[1]); }
    }
    if (finale.t > 40) {
      finale.on = false; $('talonan').hidden = true;
      kids.forEach((k) => { k.pose = 'idle'; });
      if (started) setTimeout(() => say('nena', 'Ang kalat! May walis diyan sa dulo.'), 1500);
    }
  }

  function doJump() {
    if (jump.y < 6) jump.v = 560;
    jump.n++;
    $('tangkad').textContent = `Tumangkad ka ng ${(jump.n * 0.1).toFixed(1)} cm. Sana.`;
    for (let i = 0; i < 7; i++) {
      coins.push({ x: W / 2 + rnd(-90, 90), y: H - dockH - 90 * K.u, vx: rnd(-190, 190), vy: rnd(-620, -280), r: rnd(4.5, 7.5) * Math.max(0.8, K.u), a: rnd(0, 6) });
      setTimeout(() => T.coin(rnd(-0.5, 0.5)), rnd(40, 480));
    }
    if (coins.length > 120) coins.splice(0, coins.length - 120);
  }

  /* ---------- drawing ---------- */
  function lit(dx, dy) {
    const s = [0.58 + 0.32 * power, 0.52 + 0.22 * power, 0.64];
    for (const f of F.flashes) {
      const d = Math.hypot(f.x - dx, f.y - dy), k = (f.i * 0.85) / (1 + (d / (f.r * 1.3)) ** 2);
      for (let i = 0; i < 3; i++) s[i] += (f.rgb[i] / 255) * k;
    }
    return s;
  }

  function particles(front, layer) {
    const c = layer.getContext('2d');
    c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, layer.width, layer.height);
    c.setTransform(layer.k, 0, 0, layer.k, 0, 0);
    if (!F.drawParts(c, front)) return;
    ctx.globalCompositeOperation = 'lighter';
    ctx.drawImage(layer, 0, 0, W, H);
    // cheap bloom: shrink, then stretch back up
    const b = bloom.getContext('2d');
    b.globalCompositeOperation = 'copy'; b.drawImage(layer, 0, 0, bloom.width, bloom.height);
    ctx.globalAlpha = 0.85; ctx.drawImage(bloom, 0, 0, W, H);
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  }

  // composite only the rows of a street layer that can contain anything
  function layer(img, from = K.top) {
    const d = K.dpr, y = Math.floor(from * d), h = Math.min(img.height, Math.ceil(K.bot * d)) - y;
    if (h > 0) ctx.drawImage(img, 0, y, img.width, h, 0, y / d, img.width / d, h / d);
  }

  function streetLight() {
    const fl = F.flashes.filter((f) => f.i > 0.03).sort((a, b) => b.i - a.i).slice(0, 7);
    if (!fl.length) return;
    const c = lightC.getContext('2d'), k = lightC.width / W;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.globalCompositeOperation = 'source-over'; c.fillStyle = '#000'; c.fillRect(0, 0, lightC.width, lightC.height);
    c.globalCompositeOperation = 'lighter';
    for (const f of fl) K.glow(c, f.x * k, f.y * k, f.r * 2 * k, f.rgb.join(','), Math.min(1, f.i));
    c.globalCompositeOperation = 'multiply'; c.drawImage(K.day, 0, 0, lightC.width, lightC.height);
    c.globalCompositeOperation = 'destination-in'; c.drawImage(K.day, 0, 0, lightC.width, lightC.height);
    ctx.globalCompositeOperation = 'lighter';
    ctx.drawImage(lightC, 0, 0, W, H);
    ctx.globalCompositeOperation = 'source-over';
  }

  function draw() {
    const u = K.u, dpr = K.dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = '#0f1233'; ctx.fillRect(0, 0, W, H);
    ctx.save();
    if (F.quake) ctx.translate(rnd(-F.quake, F.quake), rnd(-F.quake, F.quake) * 0.7);
    if (jump.y) ctx.translate(0, jump.y * 0.5);

    ctx.drawImage(K.sky, 0, 0, W, H);
    ctx.globalCompositeOperation = 'lighter';
    for (const f of F.flashes) K.glow(ctx, f.x, f.y, f.r * 1.05, f.rgb.join(','), Math.min(0.5, f.i * 0.36));
    ctx.globalCompositeOperation = 'source-over';
    F.drawSmoke(ctx, false);
    particles(false, fxA);

    if (power >= 1) layer(K.lit);
    else {
      layer(K.night);
      if (power > 0.01) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = power; layer(K.lamp); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; }
    }
    streetLight();
    K.drawParols(ctx, time, power);
    K.drawLola(ctx, time, lola.hit, power);
    if (alarmT > 0 && Math.floor(alarmT * 5) % 2) {
      ctx.globalCompositeOperation = 'lighter'; K.glow(ctx, K.spots.jeep.x, K.spots.jeep.y, 70 * u, '255,226,150', 0.9); ctx.globalCompositeOperation = 'source-over';
    }
    layer(K.litter, K.G);

    K.light = lit(K.spots.kids.x, K.spots.kids.y);
    kids.forEach((k, i) => {
      const lift = k.pose === 'jump' ? Math.abs(Math.sin(time * 7 + i * 0.9)) * 20 * u : 0;
      K.drawPerson(ctx, K.spots.kids.x + k.dx * u, K.spots.kids.y + (i % 2) * 5 * u, k.s * u, k.look, k.pose, time, lift);
    });
    K.light = lit(dog.x, dog.y);
    K.drawDog(ctx, dog.x, dog.y, u * 1.05, dog.dir, dog.mode === 'back' ? 'run' : dog.mode, dog.mode === 'back' ? time * 0.5 : time);
    if (tanod.on) {
      const y = K.roadTop + 14 * u;
      K.light = lit(tanod.x, y);
      K.drawPerson(ctx, tanod.x, y, u * 1.24, { skin: '#a8693f', shirt: '#2c4f8a', shorts: '#2b2b38', cap: '#2c4f8a', vest: 1 }, 'idle', time * (tanod.phase === 1 ? 1 : 5), 0);
      ctx.globalCompositeOperation = 'lighter'; K.glow(ctx, tanod.x + (tanod.phase === 2 ? -60 : 60) * u, y, 46 * u, '255,240,190', 0.5); ctx.globalCompositeOperation = 'source-over';
    }

    K.light = lit(W / 2, K.roadBot).map((v) => v + 0.25);
    N.props.sort((a, b) => a.y - b.y);
    N.drawBottle(ctx);
    for (const p of N.props) p.draw(ctx);
    F.drawPapers(ctx);
    F.drawSmoke(ctx, true);
    particles(true, fxB);
    N.drawTrail(ctx);
    K.light = [1, 0.96, 0.92];
    if (started && !studio) N.drawHeld(ctx, tool.id);

    for (const c of coins) {
      const w = Math.abs(Math.cos(c.a));
      ctx.fillStyle = '#8a5a14'; ctx.beginPath(); ctx.ellipse(c.x, c.y + 1.5, c.r * w + 1, c.r + 1, 0, 0, 6.3); ctx.fill();
      ctx.fillStyle = '#f5c431'; ctx.beginPath(); ctx.ellipse(c.x, c.y, c.r * w + 0.5, c.r, 0, 0, 6.3); ctx.fill();
    }
    ctx.restore();
    if (F.white > 0.01) { ctx.fillStyle = `rgba(255,244,220,${F.white})`; ctx.fillRect(0, 0, W, H); }
  }

  /* ---------- loop ---------- */
  let last = 0, slow = 16, checkQ = 0;
  function frame(now) {
    requestAnimationFrame(frame);
    const raw = now - last; last = now;
    const dt = Math.min(0.05, raw / 1000);
    if (raw < 250) slow += (raw - slow) * 0.05;
    if ((checkQ += dt) > 1) {
      checkQ = 0;
      if (slow > 26) F.q = Math.max(0.45, F.q - 0.1); else if (slow < 21) F.q = Math.min(1, F.q + 0.04);
    }
    if (studio) {
      // an even 30 fps: drawing more than the video keeps only starves the encoder
      studio.due += raw; studio.gap += raw;
      if (studio.due < 29) return;
      const step = Math.min(0.1, studio.gap / 1000);
      studio.due = Math.min(12, studio.due - 1000 / 30); studio.gap = 0; time += step;
      ambient(step); neighbors(step); F.update(step); draw();
      if (studio.tick) studio.tick(step, ctx);
      return;
    }
    time += dt;
    clock(); ambient(dt); runFinale(dt); neighbors(dt);
    if (pointer && tool.tick) tool.tick(dt, pointer);
    for (let i = N.props.length - 1; i >= 0; i--) if (!N.props[i].update(dt)) N.props.splice(i, 1);
    N.updateReel(dt); F.update(dt);
    if (jump.v || jump.y) { jump.v -= 1900 * dt; jump.y += jump.v * dt; if (jump.y <= 0) { jump.y = 0; jump.v = 0; F.shake(5); } }
    coins = coins.filter((c) => { c.vy += 1200 * dt; c.x += c.vx * dt; c.y += c.vy * dt; c.a += dt * 14; return c.y < H + 20; });
    draw();
  }

  /* ---------- input ---------- */
  const pt = (e) => ({ x: e.clientX, y: e.clientY });
  const near = (p, s, r, dy = 0) => Math.hypot(p.x - s.x, p.y - (s.y - dy * K.u)) < r * K.u;

  function poke(p) {
    // tapping people instead of the sky
    if (tool.id === 'lusis' || tool.id === 'walis' || tool.id === 'torotot') return false;
    if (near(p, K.spots.lola, 28, 26)) { lola.until = 1.6; say('lola', pick(['Ingay para lumayas ang malas!', 'Sampu pa ba daliri mo?', 'Kumain ka na ba?'])); return true; }
    if (near(p, dog, 22, 14)) { T.bark(dog.mode === 'hide' ? 1 : 2, 0); K.spots.dog2 = { x: dog.x, y: dog.y - 26 * K.u }; say('dog2', dog.mode === 'hide' ? 'Ayoko na.' : 'Aw! Aw!'); return true; }
    if (near(p, K.spots.nena, 24, -16)) { say('nena', pick(['Libre lahat ngayong gabi!', 'Walang sukli, walang bayad.', 'May yelo rin kami.'])); return true; }
    return false;
  }

  cv.addEventListener('pointerdown', (e) => {
    if (!started || pointer || e.button > 0) return;
    T.init(); closePanels();
    const p = pt(e);
    if (poke(p)) return;
    try { cv.setPointerCapture(e.pointerId); } catch { /* synthetic events */ }
    pointer = p; pointer.id = e.pointerId; prev = p;
    tool.down(p);
  });
  cv.addEventListener('pointermove', (e) => {
    if (!started) return;
    if (!pointer) { if (e.pointerType === 'mouse' && tool.hover) tool.hover(pt(e)); return; }
    if (e.pointerId !== pointer.id) return;
    const list = e.getCoalescedEvents && tool.id === 'lusis' ? e.getCoalescedEvents() : [];
    for (const q of list.length ? list : [e]) {
      const p = pt(q);
      if (tool.move) tool.move(p, prev);
      prev = p;
    }
    pointer = Object.assign(pt(e), { id: e.pointerId });
  });
  function release(e) {
    if (!pointer || (e && e.pointerId !== pointer.id)) return;
    const p = pointer; pointer = null;
    if (tool.up) tool.up(p);
    if (e && e.pointerType !== 'mouse') putDown();
  }
  function putDown() { N.reel.lusis = N.reel.horn = N.reel.broom = null; }
  cv.addEventListener('pointerup', release);
  cv.addEventListener('pointercancel', release);
  cv.addEventListener('pointerleave', () => { if (!pointer) putDown(); });
  cv.addEventListener('contextmenu', (e) => e.preventDefault());

  let keyHeld = false;
  cv.addEventListener('keydown', (e) => {
    if ((e.key !== 'Enter' && e.key !== ' ') || !started) return;
    e.preventDefault();
    if (keyHeld || pointer) return;
    keyHeld = true; T.init();
    pointer = { x: rnd(W * 0.2, W * 0.8), y: rnd(K.G * 0.25, K.G * 0.5), id: 'key' }; prev = pointer;
    tool.down(pointer);
  });
  const keyUp = () => { if (keyHeld) { keyHeld = false; release({ pointerId: 'key', pointerType: 'key' }); } };
  cv.addEventListener('keyup', keyUp);
  cv.addEventListener('blur', keyUp);

  /* ---------- counter ---------- */
  function choose(t) {
    if (pointer) release();
    keyHeld = false;
    tool = t; cv.dataset.tool = t.id; putDown();
    N.reel.boga = null;
    if (t.id === 'boga') t.aim({ x: K.cx + 120, y: 0 });
    [...$('paninda').children].forEach((b) => b.setAttribute('aria-pressed', b.dataset.id === t.id));
    const el = $('turo'); el.textContent = '';
    const b = document.createElement('b'); b.textContent = t.name + ': ';
    el.append(b, t.hint);
  }
  N.TOOLS.forEach((t) => {
    const b = document.createElement('button');
    b.type = 'button'; b.dataset.id = t.id;
    const c = document.createElement('canvas'); c.width = c.height = 176; c.setAttribute('aria-hidden', 'true');
    const s = document.createElement('span'); s.className = 'ngalan'; s.textContent = t.name;
    b.append(c, s);
    if (t.bawal) { const x = document.createElement('span'); x.className = 'bawal'; x.textContent = 'bawal'; b.append(x); }
    b.addEventListener('click', () => { choose(t); b.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: F.calm.matches ? 'auto' : 'smooth' }); });
    $('paninda').append(b);
  });

  Object.assign(N.world, {
    react, say, brownout,
    lit() { sindi++; store.set('sindi', sindi); $('sindi').textContent = sindi; },
    hush(on) { hushed = on; }
  });
  $('sindi').textContent = sindi;

  /* ---------- panels ---------- */
  const PANELS = [['hiling', 'bHiling'], ['resulta', 'bHiling'], ['padala', 'bPadala'], ['tulong', 'bTulong']];
  function closePanels(focus) {
    PANELS.forEach(([p, b]) => { if (!$(p).hidden) { $(p).hidden = true; $(b).setAttribute('aria-expanded', 'false'); if (focus) $(b).focus(); } });
  }
  function toggle(p, b) {
    const open = $(p).hidden;
    closePanels();
    if (!open) return;
    $(p).hidden = false; $(b).setAttribute('aria-expanded', 'true');
    ($(p).querySelector('[data-una]') || $(p).querySelector('button')).focus({ preventScroll: true });
  }
  PANELS.forEach(([p, b]) => { if (p !== 'resulta') $(b).addEventListener('click', () => toggle(p, b)); });
  document.querySelectorAll('[data-sara]').forEach((b) => b.addEventListener('click', () => closePanels(true)));
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closePanels(true); });

  /* ---------- padala: greetings that live entirely in the link ---------- */
  function readGift() {
    const q = new URLSearchParams(location.hash.slice(1)), cut = (k, n) => (q.get(k) || '').trim().slice(0, n);
    const g = { para: cut('para', 24), sabi: cut('sabi', 48), mula: cut('mula', 24) };
    return g.para && g.sabi ? g : null;
  }
  const form = () => ({ para: $('iPara').value.trim(), sabi: $('iSabi').value.trim(), mula: $('iMula').value.trim() });
  let giftTimers = [];
  function playGift(g) {
    giftTimers.forEach(clearTimeout); F.words.length = 0;
    const cue = (ms, fn) => giftTimers.push(setTimeout(fn, ms));
    cue(0, () => F.word(g.para, { rgb: RGB.rosas, hold: 2 }));
    cue(4100, () => F.word(g.sabi, { rgb: RGB.dilaw, hold: 4.6 }));
    cue(10800, () => { F.burst(W * 0.24, K.G * 0.4, 'puso', 0.8); F.burst(W * 0.76, K.G * 0.4, 'puso', 0.8); if (g.mula) F.word(`galing kay ${g.mula}`, { rgb: RGB.dagat, size: 74, hold: 3.4 }); });
    return cue;
  }
  $('bSubok').addEventListener('click', () => {
    if (!$('fPadala').reportValidity()) return;
    T.init(); const g = form(); closePanels(); playGift(g)(16500, () => { if ($('padala').hidden) toggle('padala', 'bPadala'); });
  });
  $('fPadala').addEventListener('submit', async (e) => {
    e.preventDefault();
    const g = form();
    if (!g.para || !g.sabi || !g.mula) return;
    shareLink(`${location.href.split('#')[0]}#${new URLSearchParams(g)}`, `${g.para}, may pinadalang kwitis si ${g.mula}.`, $('padalaSabi'), $('iLink'));
  });
  async function shareLink(url, text, out, link) {
    link.value = url; link.hidden = false;
    if (location.protocol === 'file:') { out.textContent = 'Gagana lang ito sa ibang tao kapag naka-upload na ang site.'; link.select(); return; }
    if (navigator.share && matchMedia('(pointer: coarse)').matches) {
      try { await navigator.share({ title: 'Walang Putol', text, url }); out.textContent = 'Naipadala na.'; return; }
      catch (err) { if (err.name === 'AbortError') return; }
    }
    try { await navigator.clipboard.writeText(url); out.textContent = 'Nakopya na. I-paste sa group chat.'; }
    catch { link.select(); out.textContent = 'Kopyahin ang link sa ibaba.'; }
  }

  /* ---------- hiling: hooks for the launcher and its 9:16 studio ---------- */
  let queued = null;
  window.Hiling.init({
    say, shareLink, hide: closePanels,
    year: () => (pinas().getUTCMonth() < 6 ? pinas().getUTCFullYear() : nextYear()),
    show: (p) => { if ($(p).hidden) toggle(p, PANELS.find((o) => o[0] === p)[1]); },
    busy: () => !!pointer || !!studio || PANELS.some(([p]) => !$(p).hidden),
    cheer(s) { kids.forEach((k) => { k.pose = 'jump'; k.t = s; }); },
    start(fn) { T.init(); if (started) fn(); else { queued = fn; closePanels(); ignite(); } },
    enter(canvas, w, h, strip, dpr) {
      if (pointer) release();
      giftTimers.forEach(clearTimeout);
      N.props.splice(0).forEach((p) => p.kill && p.kill());
      N.TOOLS.find((t) => t.id === 'goodbye').busy = false; hushed = false;
      studio = { litter: K.litter, trail: N.reel.trail, tick: null, due: 0, gap: 0 };
      K.litter = null; N.reel.trail = []; N.reel.bottle = null; coins = [];
      wipe(); dark = 0; power = powerGoal = 1; alarmT = 0; tanod.on = false; jump.y = jump.v = 0;
      ctx = canvas.getContext('2d', { alpha: false });
      layout(canvas, w, h, strip, dpr);
    },
    onTick(fn) { studio.tick = fn; },
    leave() {
      if (!studio) return;
      const { litter, trail } = studio;
      studio = null; ctx = mainCtx; wipe();
      K.litter = litter; N.reel.trail = trail; N.reel.bottle = null;
      resize();
    }
  });
  function wipe() {
    F.parts = []; F.smoke = []; F.flashes = []; F.words = []; F.papers = []; F.rockets = [];
    F.quake = F.white = 0;
  }

  /* ---------- top buttons ---------- */
  let muted = false;
  function mute(m) { muted = m; T.setMuted(m); $('bTunog').setAttribute('aria-pressed', m); $('bTunog').setAttribute('aria-label', m ? 'Buksan ang tunog' : 'Patayin ang tunog'); store.set('muted', m ? 1 : 0); }
  $('bTunog').addEventListener('click', () => mute(!muted));
  mute(store.get('muted', '0') === '1');

  $('bPraktis').addEventListener('click', () => {
    if (!started) { ignite(); return; }
    closePanels();
    if (finale.on || practice) return;
    if (target - Date.now() < 30000) return; // the real one is about to start
    practice = Date.now() + 10900; say('kids', 'Praktis! Sampu, siyam...');
  });
  $('bTalon').addEventListener('click', doJump);

  $('bKuha').addEventListener('click', () => {
    const d = K.dpr, h = H - dockH, c = mk(W * d, h * d), x = c.getContext('2d');
    N.reel.lusis = null; draw();
    x.drawImage(cv, 0, 0);
    x.scale(d, d); x.textBaseline = 'bottom'; x.fillStyle = '#ffd34d'; x.font = '22px Chango, sans-serif';
    x.shadowColor = '#0f1233'; x.shadowBlur = 8; x.fillText('Walang Putol', 16, h - 14);
    c.toBlob(async (b) => {
      if (!b) return;
      const file = new File([b], `walang-putol-${pinas().toISOString().slice(0, 10)}.png`, { type: 'image/png' });
      if (navigator.canShare && navigator.canShare({ files: [file] }) && matchMedia('(pointer: coarse)').matches) {
        try { await navigator.share({ files: [file] }); return; } catch (err) { if (err.name === 'AbortError') return; }
      }
      const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = file.name; a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    });
    if (!F.calm.matches) F.white = 0.45;
    T.tick();
  });

  /* ---------- opening: light the label itself ---------- */
  const gift = readGift(), wish = gift ? null : window.Hiling.read();
  if (wish) {
    $('pangako').textContent = window.Hiling.intro(wish);
    document.title = window.Hiling.intro(wish);
  }
  if (gift) {
    $('pangako').textContent = `${gift.para}, may kwitis kang padala${gift.mula ? ` galing kay ${gift.mula}` : ''}.`;
    document.title = `May kwitis ka, ${gift.para}`;
  }
  window.addEventListener('hashchange', () => location.reload());

  let lighting = false;
  function ignite() {
    if (lighting) return;
    lighting = true; T.init();
    const intro = $('intro'), path = $('mitsa'), apoy = $('apoy'), len = path.getTotalLength();
    intro.classList.add('nagsisindi');
    path.style.strokeDasharray = `${len} ${len}`;
    const fz = T.fizz(0.13, 5200, 0.3), t0 = performance.now(), dur = F.calm.matches ? 300 : 1150;
    (function burn(now) {
      const k = Math.min(1, Math.max(0, now - t0) / dur), p = path.getPointAtLength(len * k);
      path.style.strokeDashoffset = -len * k;
      apoy.setAttribute('transform', `translate(${p.x} ${p.y}) scale(${rnd(0.8, 1.3)})`);
      if (k < 1) { requestAnimationFrame(burn); return; }
      fz.stop(); open();
    })(t0);
  }

  function open() {
    const intro = $('intro'), r = intro.querySelector('.etiketa').getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
    started = true;
    intro.classList.add('putok'); intro.inert = true;
    F.flash(x, y, RGB.dilaw, 1.4, 700); F.shake(16); T.bang(1.1, 0, 0); T.crackle(20, 0.9, 0, 0.12);
    for (let i = 0; i < 7; i++) F.scraps(r.left + rnd(0, r.width), r.top + rnd(0, r.height), 34, 1.5);
    F.spray(x, y, 190, 0, Math.PI, 90, 900, [RGB.dilaw, RGB.pula, RGB.puti], { l0: 0.4, l1: 1.2, size: 2.2, drag: 2.4, g: 160 });
    for (let i = 0; i < 12; i++) F.puff(x + rnd(-r.width / 2, r.width / 2), y + rnd(-90, 90), rnd(50, 110) * K.u, true, 0.24);
    cv.focus({ preventScroll: true });
    if (queued) { const fn = queued; queued = null; setTimeout(fn, 900); }
    else if (wish) setTimeout(() => window.Hiling.receive(wish), 1000);
    else if (gift) {
      const cue = playGiftSoon();
      cue(17500, () => { $('iPara').value = gift.mula; say('nena', 'Sagutin mo naman ng kwitis!'); });
    } else {
      [0.7, 1.2, 1.7].forEach((s, i) => setTimeout(() => F.rocket(W * (0.3 + i * 0.2), K.G - 60 * K.u, W * (0.22 + i * 0.28), K.G * (0.3 + (i % 2) * 0.12), { kind: ['parol', 'araw', 'puso'][i] }), s * 1000));
      setTimeout(() => say('nena', 'Pili na! Libre lahat ngayong gabi.'), 2300);
      setTimeout(() => say('lola', 'Mag-wish ka sa langit, apo!'), 8000);
    }
  }
  function playGiftSoon() {
    const cue = (ms, fn) => giftTimers.push(setTimeout(fn, ms));
    setTimeout(() => playGift(gift), 900);
    return (ms, fn) => setTimeout(() => cue(0, fn), ms);
  }
  $('bSindi').addEventListener('click', ignite);

  /* ---------- go ---------- */
  document.addEventListener('visibilitychange', () => { if (document.hidden) { if (pointer) release(); } last = performance.now(); });
  let rz;
  window.addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(resize, 140); });

  const fonts = document.fonts ? Promise.race([
    Promise.all([document.fonts.load('20px Chango'), document.fonts.load('20px "Sofia Sans Condensed"')]),
    new Promise((r) => setTimeout(r, 1800))
  ]).catch(() => {}) : Promise.resolve();
  fonts.then(() => {
    N.TOOLS.forEach((t, i) => N.icon($('paninda').children[i].querySelector('canvas'), t.id));
    choose(tool); clock(); resize(); // the clock sets the height of the top bar
    last = performance.now();
    requestAnimationFrame(frame);
  });
})();
