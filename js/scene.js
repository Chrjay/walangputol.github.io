/* Kalye: the barangay street. Static art is painted once into layers:
   sky   = smoggy night sky and far skyline
   day   = the street in full color (what a flash of light reveals)
   night = the same street under a night tint
   lamp  = the street as lit by bulbs, windows and the street lamp
   Each frame composites them, so fireworks really do light up the houses. */
(() => {
  'use strict';

  const TAU = Math.PI * 2;

  function seeded(seed) {
    let s = seed >>> 0;
    return () => {
      s = (s + 0x6D2B79F5) >>> 0;
      let t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function canvas(w, h) {
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(w));
    c.height = Math.max(1, Math.round(h));
    return c;
  }

  const S = {
    W: 0, H: 0, u: 1, cx: 0, G: 0, roadTop: 0, roadBot: 0, dpr: 1,
    sky: null, day: null, night: null, lamp: null, litter: null,
    parols: [], spots: {}, year: 2027
  };

  /* ---------- little drawing helpers (units, origin at street center) ---------- */
  const rect = (c, x, y, w, h, f) => { c.fillStyle = f; c.fillRect(x, y, w, h); };

  function poly(c, pts, f) {
    c.fillStyle = f;
    c.beginPath();
    pts.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])));
    c.closePath();
    c.fill();
  }

  function rr(c, x, y, w, h, r, f) {
    c.fillStyle = f;
    c.beginPath();
    c.roundRect(x, y, w, h, r);
    c.fill();
  }

  function yero(c, x, y, w, h, over, color, line, R) {
    // corrugated roof, slightly crooked, with a rust patch or two
    const lift = (R() - 0.5) * 5;
    poly(c, [[x - over, y], [x + 8, y - h + lift], [x + w - 8, y - h - lift], [x + w + over, y]], color);
    c.strokeStyle = line; c.lineWidth = 1.1;
    c.beginPath();
    for (let i = 0; i <= w / 7; i++) {
      const k = i / (w / 7);
      c.moveTo(x + 8 + k * (w - 16), y - h + lift * (1 - 2 * k));
      c.lineTo(x - over + k * (w + over * 2), y);
    }
    c.stroke();
    if (R() > 0.35) {
      c.globalAlpha = 0.55;
      const px = x + w * (0.2 + R() * 0.4);
      poly(c, [[px, y - 3], [px + 4, y - h * 0.7], [px + 34, y - h * 0.65], [px + 36, y - 2]], '#8d4527');
      c.globalAlpha = 1;
    }
    rect(c, x - over, y - 1, w + over * 2, 3.5, line);
  }

  function windowBox(c, x, y, w, h, kind, frame, lights, lit) {
    rect(c, x - 3, y - 3, w + 6, h + 6, frame);
    rect(c, x, y, w, h, lit ? '#f3c877' : '#33404f');
    c.strokeStyle = frame; c.lineWidth = 1.6;
    c.beginPath();
    if (kind === 'jalousie') {
      for (let i = 1; i < h / 5; i++) { c.moveTo(x, y + i * 5); c.lineTo(x + w, y + i * 5); }
      c.moveTo(x + w / 2, y); c.lineTo(x + w / 2, y + h);
    } else if (kind === 'capiz') {
      for (let i = 1; i < 5; i++) { c.moveTo(x + (w * i) / 5, y); c.lineTo(x + (w * i) / 5, y + h); }
      for (let i = 1; i < 4; i++) { c.moveTo(x, y + (h * i) / 4); c.lineTo(x + w, y + (h * i) / 4); }
    } else {
      // window grills with the classic diamond in the middle
      for (let i = 1; i < 6; i++) { c.moveTo(x + (w * i) / 6, y); c.lineTo(x + (w * i) / 6, y + h); }
      c.moveTo(x + w / 2, y + 4); c.lineTo(x + w - 5, y + h / 2); c.lineTo(x + w / 2, y + h - 4);
      c.lineTo(x + 5, y + h / 2); c.closePath();
    }
    c.stroke();
    if (lit) lights.push({ x: x + w / 2, y: y + h / 2, r: 70, c: '255,184,92', a: 0.55, box: [x, y, w, h] });
  }

  function blocks(c, x, y, w, h) {
    // hollow blocks, unpainted
    rect(c, x, y, w, h, '#a5a097');
    c.strokeStyle = '#87827a'; c.lineWidth = 1;
    c.beginPath();
    for (let r = 0; r * 10 < h; r++) {
      const yy = y + r * 10;
      c.moveTo(x, yy); c.lineTo(x + w, yy);
      for (let i = r % 2 ? 11 : 0; i < w; i += 22) { c.moveTo(x + i, yy); c.lineTo(x + i, Math.min(y + h, yy + 10)); }
    }
    c.stroke();
  }

  function sampay(c, x, y, w, R) {
    c.strokeStyle = '#d9d2c4'; c.lineWidth = 0.9;
    c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + w / 2, y + 7, x + w, y); c.stroke();
    const cols = ['#e8e1d3', '#d64a3a', '#2f8fa8', '#f0b52e', '#e58aa6', '#5b8f4d'];
    for (let i = 6; i < w - 14; i += 17) {
      const k = i / w, yy = y + 7 * 2 * k * (1 - k) + 0.6;
      const f = cols[Math.floor(R() * cols.length)];
      if (R() > 0.45) {
        poly(c, [[x + i, yy], [x + i + 13, yy], [x + i + 16, yy + 5], [x + i + 12, yy + 7], [x + i + 12, yy + 17],
          [x + i + 1, yy + 17], [x + i + 1, yy + 7], [x + i - 3, yy + 5]], f);
      } else rect(c, x + i, yy, 10, 15 + R() * 5, f);
    }
  }

  function text(c, str, x, y, size, color, font, align = 'center', maxW) {
    c.font = `${size}px ${font}`;
    c.textAlign = align; c.textBaseline = 'middle';
    c.fillStyle = color;
    c.fillText(str, x, y, maxW);
  }
  const DISPLAY = 'Chango, "Arial Black", sans-serif';
  const CONDENSED = '"Sofia Sans Condensed", "Arial Narrow", sans-serif';

  /* ---------- buildings ---------- */
  function filler(c, x, w, R, lights) {
    const walls = ['#d98f7a', '#7fb7a5', '#d9b65c', '#9fb9d1', '#c98aa0', '#b9c27a', '#dccbaa'];
    const roofs = [['#9c5a44', '#6f3b2c'], ['#6d8f8a', '#4a6a66'], ['#a8a6a0', '#77756f'], ['#4f7f56', '#365a3c']];
    const h1 = 66 + R() * 16, two = R() > 0.42, h2 = two ? 54 + R() * 18 : 0;
    const wall = walls[Math.floor(R() * walls.length)], roof = roofs[Math.floor(R() * roofs.length)];
    if (R() > 0.6) blocks(c, x, -h1, w, h1); else rect(c, x, -h1, w, h1, wall);
    if (two) rect(c, x - 3, -h1 - h2, w + 6, h2, walls[Math.floor(R() * walls.length)]);
    const top = -h1 - h2;
    // door and windows
    rect(c, x + w * 0.12, -50, 24, 50, '#6b4630');
    rect(c, x + w * 0.12 + 18, -26, 2.5, 4, '#e6c564');
    windowBox(c, x + w * 0.52, -h1 + 18, 32, 26, 'grill', '#efe5cf', lights, R() > 0.3);
    if (two) {
      windowBox(c, x + 12, top + 16, 28, 26, 'jalousie', '#efe5cf', lights, R() > 0.45);
      windowBox(c, x + w - 42, top + 16, 28, 26, R() > 0.5 ? 'capiz' : 'grill', '#efe5cf', lights, R() > 0.4);
      if (R() > 0.4) sampay(c, x + 4, -h1 + 3, w - 8, R);
    }
    yero(c, x, top, w, 20 + R() * 12, 9, roof[0], roof[1], R);
    if (R() > 0.45) {
      // stainless water tank
      const tx = x + w * 0.62;
      rr(c, tx, top - 54, 24, 32, 5, '#c9ced1');
      rect(c, tx + 5, top - 52, 3, 28, '#eef1f2');
      rect(c, tx + 2, top - 24, 2, 12, '#777'); rect(c, tx + 20, top - 24, 2, 12, '#777');
    }
    if (R() > 0.5) {
      c.strokeStyle = '#8a8d90'; c.lineWidth = 1.4;
      c.beginPath();
      const ax = x + w * 0.3; c.moveTo(ax, top - 18); c.lineTo(ax, top - 62);
      for (let i = 0; i < 4; i++) { c.moveTo(ax - 13 + i * 2, top - 60 + i * 6); c.lineTo(ax + 13 - i * 2, top - 60 + i * 6); }
      c.stroke();
    }
  }

  function sariSari(c, R, lights) {
    const x = -262, w = 196;
    rect(c, x, -104, w, 104, '#e07a5f');
    rect(c, x, -30, w, 30, '#b8523f');
    // store opening
    const ox = x + 20, oy = -84, ow = 122, oh = 50;
    rect(c, ox - 4, oy - 4, ow + 8, oh + 8, '#5b3222');
    rect(c, ox, oy, ow, oh, '#ffd98a');
    // shelves with canned goods and bottles
    const tins = ['#c93a2d', '#2c6fa3', '#e9a51f', '#3d8a54', '#e8e1d3', '#a3427a'];
    for (let r = 0; r < 2; r++) {
      rect(c, ox, oy + 21 + r * 17, ow, 2, '#94602f');
      for (let i = 0; i < 17; i++) {
        const tall = R() > 0.6;
        rect(c, ox + 3 + i * 7, oy + 21 + r * 17 - (tall ? 12 : 8), 5.4, tall ? 12 : 8, tins[Math.floor(R() * tins.length)]);
      }
    }
    // Aling Nena, dead center, unimpressed
    c.fillStyle = '#2b1a14'; c.beginPath(); c.arc(ox + 64, oy + 23, 10.5, 0, TAU); c.fill();
    c.beginPath(); c.arc(ox + 64, oy + 11, 5, 0, TAU); c.fill();
    c.fillStyle = '#b97a55'; c.beginPath(); c.ellipse(ox + 64, oy + 26, 7.6, 9, 0, 0, TAU); c.fill();
    rr(c, ox + 50, oy + 35, 28, 16, 6, '#d2477c');
    for (let i = 0; i < 6; i++) { c.fillStyle = '#fbe9d0'; c.beginPath(); c.arc(ox + 53 + i * 4.5, oy + 40 + (i % 2) * 6, 1.4, 0, TAU); c.fill(); }
    // sachets hanging in strips
    for (let i = 0; i < 9; i++) {
      if (i === 4 || i === 5) continue;
      const f = tins[Math.floor(R() * tins.length)], n = 2 + Math.floor(R() * 3);
      for (let k = 0; k < n; k++) rect(c, ox + 5 + i * 13, oy + 1 + k * 8, 8, 7, f);
    }
    // wire mesh
    c.strokeStyle = 'rgba(70,48,36,.55)'; c.lineWidth = 0.7;
    c.beginPath();
    for (let i = 0; i <= ow; i += 10) { c.moveTo(ox + i, oy); c.lineTo(ox + i, oy + oh); }
    for (let i = 0; i <= oh; i += 10) { c.moveTo(ox, oy + i); c.lineTo(ox + ow, oy + i); }
    c.stroke();
    rect(c, ox - 9, oy + oh + 2, ow + 18, 6, '#94602f');
    lights.push({ x: ox + ow / 2, y: oy + 16, r: 175, c: '255,196,110', a: 0.95, box: [ox, oy, ow, oh] });
    // door
    rect(c, x + 154, -66, 30, 66, '#2f6f73'); rect(c, x + 158, -60, 22, 24, '#3d8a8c');
    rect(c, x + 177, -34, 3, 5, '#e6c564');
    // awning + sign
    yero(c, x, -92, w, 17, 13, '#7f9c98', '#55706d', R);
    rr(c, x + 10, -146, w - 20, 40, 3, '#f5b81c');
    c.strokeStyle = '#a3261d'; c.lineWidth = 3; c.strokeRect(x + 14, -142, w - 28, 32);
    text(c, "ALING NENA'S", x + w / 2, -131, 16.5, '#a3261d', DISPLAY, 'center', w - 38);
    text(c, 'SARI-SARI STORE · MAY YELO', x + w / 2, -116, 10, '#5c1712', CONDENSED, 'center', w - 38);
    lights.push({ x: x + w / 2, y: -150, r: 95, c: '255,214,140', a: 0.8 });
    // bangko
    rect(c, x + 26, -17, 92, 5, '#a8733f'); rect(c, x + 32, -12, 5, 12, '#7d5229'); rect(c, x + 106, -12, 5, 12, '#7d5229');
    return { nena: { x: ox + 64, y: oy + 6 } };
  }

  function lolaHouse(c, R, lights) {
    const x = -52, w = 190;
    blocks(c, x, -82, w, 82);
    // green gate
    rect(c, x + 14, -66, 74, 66, '#2e7a55');
    c.strokeStyle = '#8fd0a3'; c.lineWidth = 2; c.beginPath();
    for (let i = 0; i <= 74; i += 9.25) { c.moveTo(x + 14 + i, -66); c.lineTo(x + 14 + i, -26); }
    c.moveTo(x + 51, -66); c.lineTo(x + 51, 0); c.stroke();
    c.strokeStyle = '#e8c04a'; c.lineWidth = 2.4;
    [-1, 1].forEach((d) => { c.beginPath(); c.arc(x + 51 + d * 18, -44, 9, 0, TAU); c.stroke(); });
    windowBox(c, x + 112, -64, 52, 34, 'grill', '#f1e8d2', lights, true);
    // welcome arch-ish house number
    rr(c, x + 94, -60, 12, 9, 1.5, '#f4ecd8'); text(c, '12', x + 100, -55, 8, '#8c2a1e', CONDENSED);
    // upper floor, tabla
    rect(c, x - 8, -178, w + 16, 98, '#4aa3a0');
    c.strokeStyle = '#37817f'; c.lineWidth = 1; c.beginPath();
    for (let i = 0; i < w + 16; i += 11) { c.moveTo(x - 8 + i, -178); c.lineTo(x - 8 + i, -80); }
    c.stroke();
    rect(c, x - 12, -86, w + 24, 8, '#f1e8d2');
    windowBox(c, x + 10, -160, 62, 44, 'capiz', '#f1e8d2', lights, true);
    // Lola's open window
    const lx = x + 104, ly = -164;
    rect(c, lx - 4, ly - 4, 70, 60, '#f1e8d2');
    rect(c, lx, ly, 62, 52, '#ffcf7d');
    rect(c, lx + 40, ly + 6, 16, 20, '#c4573f'); rect(c, lx + 42.5, ly + 8.5, 11, 15, '#f7ead0');
    lights.push({ x: lx + 31, y: ly + 22, r: 130, c: '255,190,104', a: 0.8, box: [lx, ly, 62, 52] });
    // shutters
    [[lx - 24, 20], [lx + 66, 20]].forEach(([sx, sw]) => {
      rect(c, sx, ly - 2, sw, 56, '#d8653f');
      c.strokeStyle = '#a5452a'; c.beginPath();
      for (let i = 0; i < 9; i++) { c.moveTo(sx + 2, ly + 4 + i * 6); c.lineTo(sx + sw - 2, ly + 4 + i * 6); }
      c.stroke();
    });
    sampay(c, x - 4, -112, 104, R);
    yero(c, x - 8, -178, w + 16, 40, 14, '#b2553d', '#7d3626', R);
    return { lola: { x: lx + 22, y: ly + 52 } };
  }

  function jeepney(c, lights) {
    // parked, facing left. Origin moved to front bumper.
    c.save();
    c.translate(172, 30);
    c.fillStyle = 'rgba(10,8,24,.45)'; c.beginPath(); c.ellipse(112, 6, 128, 9, 0, 0, TAU); c.fill();
    // body
    rr(c, 44, -84, 196, 68, [10, 6, 4, 4], '#d8dcdf');
    rr(c, 0, -52, 62, 36, [12, 4, 3, 6], '#d8dcdf');
    rect(c, 44, -36, 196, 9, '#d0342a'); rect(c, 44, -27, 196, 4, '#f5b81c'); rect(c, 0, -30, 62, 5, '#d0342a');
    // roof
    rr(c, 36, -94, 210, 13, 5, '#f5b81c'); rect(c, 38, -83, 206, 3, '#a3261d');
    // roof rack
    c.strokeStyle = '#eef1f2'; c.lineWidth = 2; c.beginPath();
    c.moveTo(70, -94); c.lineTo(70, -104); c.lineTo(226, -104); c.lineTo(226, -94);
    c.moveTo(122, -94); c.lineTo(122, -104); c.moveTo(174, -94); c.lineTo(174, -104); c.stroke();
    // windshield + long side window
    poly(c, [[50, -78], [72, -78], [72, -52], [44, -52]], '#6f93a3');
    rr(c, 82, -77, 146, 23, 4, '#29323f');
    c.strokeStyle = '#d8dcdf'; c.lineWidth = 3; c.beginPath();
    for (let i = 1; i < 5; i++) { c.moveTo(82 + i * 29, -77); c.lineTo(82 + i * 29, -54); }
    c.stroke();
    // fringe
    ['#d0342a', '#f5b81c', '#2c8c86', '#e2628f'].forEach((f, k) => {
      for (let i = k; i < 20; i += 4) poly(c, [[82 + i * 7.3, -77], [89.3 + i * 7.3, -77], [85.6 + i * 7.3, -70]], f);
    });
    text(c, 'BAHALA NA', 156, -44, 13, '#a3261d', DISPLAY, 'center', 140);
    // signboard
    rr(c, 46, -112, 60, 17, 2, '#1f6f78'); text(c, 'KANTO', 76, -103, 11, '#fff4d9', DISPLAY, 'center', 54);
    // hood ornament horse, simplified to its attitude
    c.strokeStyle = '#eef1f2'; c.lineWidth = 3; c.lineJoin = 'round'; c.beginPath();
    c.moveTo(20, -52); c.lineTo(23, -60); c.lineTo(15, -66); c.lineTo(12, -62); c.moveTo(23, -60); c.lineTo(32, -58); c.lineTo(34, -52); c.stroke();
    // grille, headlight, bumper
    for (let i = 0; i < 4; i++) rect(c, 2, -48 + i * 5, 12, 2, '#8a9299');
    c.fillStyle = '#fff1c2'; c.beginPath(); c.arc(9, -24, 6, 0, TAU); c.fill();
    rr(c, -7, -17, 34, 6, 3, '#eef1f2');
    // stars along the side
    for (let i = 0; i < 6; i++) star(c, 62 + i * 33, -21, 4, 1.8, 5, '#fff4d9');
    // wheels
    [40, 198].forEach((wx) => {
      c.fillStyle = '#1d1a26'; c.beginPath(); c.arc(wx, -8, 16, 0, TAU); c.fill();
      c.fillStyle = '#d8dcdf'; c.beginPath(); c.arc(wx, -8, 8, 0, TAU); c.fill();
      c.fillStyle = '#d0342a'; c.beginPath(); c.arc(wx, -8, 3, 0, TAU); c.fill();
    });
    c.restore();
    return { jeep: { x: 181, y: 6 }, jeepTop: { x: 250, y: -78 } };
  }

  function star(c, x, y, r1, r2, n, f) {
    c.fillStyle = f;
    c.beginPath();
    for (let i = 0; i < n * 2; i++) {
      const a = -Math.PI / 2 + (i * Math.PI) / n, r = i % 2 ? r2 : r1;
      c.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
    }
    c.closePath(); c.fill();
  }

  function poste(c, x, L, Rr, lights) {
    rect(c, x - 4, -292, 8, 292, '#8d8577');
    rect(c, x - 34, -278, 68, 5, '#6a5a48'); rect(c, x - 26, -262, 52, 4, '#6a5a48');
    rr(c, x + 7, -254, 22, 32, 4, '#8f979b'); rect(c, x + 11, -260, 3, 7, '#5d4a3a'); rect(c, x + 21, -260, 3, 7, '#5d4a3a');
    // the famous spaghetti
    c.strokeStyle = '#1b1828'; c.lineCap = 'round';
    for (let i = 0; i < 9; i++) {
      c.lineWidth = i < 3 ? 2 : 1.2;
      const y0 = -276 + i * 6;
      c.beginPath();
      c.moveTo(L, y0 - 8 + (i % 4) * 7);
      c.quadraticCurveTo((L + x) / 2, y0 + 26 + (i % 3) * 13, x, y0);
      c.quadraticCurveTo((Rr + x) / 2, y0 + 24 + (i % 4) * 11, Rr, y0 - 6 + (i % 3) * 8);
      c.stroke();
    }
    c.lineWidth = 1.4;
    for (let i = 0; i < 4; i++) { c.beginPath(); c.ellipse(x - 9 + i * 1.5, -226 + i * 3, 9 + i * 2, 13, 0.2, 0, TAU); c.stroke(); }
    // street lamp
    c.strokeStyle = '#8d8577'; c.lineWidth = 3.4;
    c.beginPath(); c.moveTo(x, -206); c.quadraticCurveTo(x - 22, -220, x - 40, -212); c.stroke();
    rr(c, x - 52, -214, 20, 6, 3, '#d9d2c4'); rect(c, x - 49, -208, 14, 3, '#ffeec0');
    lights.push({ x: x - 42, y: -204, r: 300, c: '255,170,84', a: 0.85, bulb: true });
    // posted notice
    rect(c, x - 9, -92, 18, 24, '#f4ecd8'); text(c, 'BAWAL', x, -84, 6, '#a3261d', DISPLAY, 'center', 16);
    text(c, 'UMIHI', x, -76, 6, '#a3261d', DISPLAY, 'center', 16);
  }

  function banderitas(c, x1, y1, x2, y2, sag) {
    const cols = ['#e23a2e', '#f5b81c', '#26958d', '#ea6c98', '#f4ecd8', '#3f7fc0'];
    c.strokeStyle = '#d9d2c4'; c.lineWidth = 0.9;
    c.beginPath(); c.moveTo(x1, y1); c.quadraticCurveTo((x1 + x2) / 2, (y1 + y2) / 2 + sag * 2, x2, y2); c.stroke();
    const n = Math.floor(Math.abs(x2 - x1) / 15);
    for (let i = 1; i < n; i++) {
      const k = i / n, m = 1 - k;
      const X = m * m * x1 + 2 * m * k * ((x1 + x2) / 2) + k * k * x2;
      const Y = m * m * y1 + 2 * m * k * ((y1 + y2) / 2 + sag * 2) + k * k * y2;
      poly(c, [[X - 5.5, Y], [X + 5.5, Y], [X + 5.5, Y + 13], [X, Y + 9], [X - 5.5, Y + 13]], cols[i % cols.length]);
    }
  }

  function road(c, L, Rr, depth) {
    rect(c, L, 0, Rr - L, 13, '#b3aca0');
    c.strokeStyle = '#8b857b'; c.lineWidth = 1; c.beginPath();
    for (let x = Math.ceil(L / 44) * 44; x < Rr; x += 44) { c.moveTo(x, 0); c.lineTo(x - 5, 9); }
    c.stroke();
    rect(c, L, 9, Rr - L, 5, '#857f76');
    const g = c.createLinearGradient(0, 14, 0, depth);
    g.addColorStop(0, '#6a6672'); g.addColorStop(1, '#4e4a58');
    rect(c, L, 14, Rr - L, depth + 40, g);
    // patches and cracks
    const R = seeded(77);
    for (let i = 0; i < 16; i++) {
      c.fillStyle = R() > 0.5 ? 'rgba(40,36,50,.35)' : 'rgba(150,145,155,.18)';
      c.beginPath(); c.ellipse(L + R() * (Rr - L), 28 + R() * (depth - 30), 20 + R() * 50, 3 + R() * 6, 0, 0, TAU); c.fill();
    }
    // piko, drawn in chalk by somebody's kids, squashed into perspective
    c.save();
    c.transform(1, 0, -0.55, 0.42, -112, 52);
    c.strokeStyle = 'rgba(245,238,222,.75)'; c.lineWidth = 2.6;
    const sq = 30;
    c.strokeRect(0, 0, sq, sq * 1.5); c.strokeRect(sq, 0, sq, sq * 1.5); c.strokeRect(sq * 2, -sq * 0.6, sq, sq * 1.4);
    c.strokeRect(sq * 2, sq * 0.8, sq, sq * 1.4); c.strokeRect(sq * 3, 0, sq, sq * 1.5);
    c.beginPath(); c.arc(sq * 4, sq * 0.75, sq * 0.75, -Math.PI / 2, Math.PI / 2); c.stroke();
    c.restore();
  }

  function backRow(c, L, Rr) {
    // houses stacked behind, just roofs and glimpses
    const R = seeded(41);
    const cols = ['#6f7c94', '#8a7387', '#6d8580', '#957d6a'];
    for (let x = L - 40; x < Rr + 40;) {
      const w = 60 + R() * 74, h = 128 + R() * 74;
      rect(c, x, -h, w, h, cols[Math.floor(R() * cols.length)]);
      for (let i = 0; i < 3; i++) if (R() > 0.4) rect(c, x + 9 + i * (w / 3.4), -h + 14, 11, 13, R() > 0.45 ? '#e8b765' : '#3c4557');
      yero(c, x, -h, w, 12 + R() * 14, 5, R() > 0.5 ? '#7a5a55' : '#667a7d', '#4b4452', R);
      x += w + 2 + R() * 10;
    }
  }

  /* ---------- build everything ---------- */
  S.build = function build(W, H, dockH, dpr) {
    S.W = W; S.H = H; S.dpr = dpr;
    const u = S.u = Math.max(0.5, Math.min(H / 880, W / 560, 1.35));
    S.cx = Math.round(W / 2);
    const depth = 158;
    S.G = Math.round(H - dockH - depth * u);
    S.roadTop = S.G + 24 * u;
    S.roadBot = H - dockH - 10 * u;
    const L = -S.cx / u - 10, Rr = (W - S.cx) / u + 10;
    const X = (x) => S.cx + x * u, Y = (y) => S.G + y * u;

    /* sky */
    const sky = S.sky = canvas(W * dpr, H * dpr);
    let c = sky.getContext('2d');
    c.scale(dpr, dpr);
    const g = c.createLinearGradient(0, 0, 0, S.G);
    g.addColorStop(0, '#0f1233'); g.addColorStop(0.42, '#251c48');
    g.addColorStop(0.74, '#5a2f52'); g.addColorStop(1, '#a8583f');
    c.fillStyle = g; c.fillRect(0, 0, W, H);
    const R0 = seeded(9);
    for (let i = 0; i < 90; i++) {
      c.fillStyle = `rgba(255,240,220,${0.15 + R0() * 0.5})`;
      const r = 0.5 + R0() * 0.8;
      c.beginPath(); c.arc(R0() * W, R0() * S.G * 0.55, r, 0, TAU); c.fill();
    }
    // far skyline: condos, simbahan, niyog
    c.save(); c.translate(S.cx, S.G); c.scale(u, u);
    const R1 = seeded(23);
    c.fillStyle = '#4a2a4d';
    for (let x = L; x < Rr;) {
      const w = 26 + R1() * 46, h = 190 + R1() * R1() * 190;
      c.fillStyle = '#4a2a4d'; c.fillRect(x, -h, w + 1, h);
      for (let yy = -h + 8; yy < -170; yy += 9) for (let xx = x + 5; xx < x + w - 5; xx += 7) {
        if (R1() > 0.72) { c.fillStyle = `rgba(255,196,120,${0.25 + R1() * 0.4})`; c.fillRect(xx, yy, 2.6, 3.4); }
      }
      x += w;
    }
    c.fillStyle = '#3c2245';
    const ch = Math.max(L + 90, -330);
    c.fillRect(ch, -285, 34, 285); poly(c, [[ch - 3, -285], [ch + 17, -326], [ch + 37, -285]], '#3c2245');
    c.fillRect(ch + 15.5, -344, 3, 20); c.fillRect(ch + 11, -338, 12, 3);
    [[-150, 268], [-172, 238], [215, 282], [430, 262], [-520, 270]].forEach(([px, ph], i) => {
      c.strokeStyle = '#3c2245'; c.lineWidth = 5;
      const lean = (i % 2 ? 1 : -1) * 13;
      c.beginPath(); c.moveTo(px, -100); c.quadraticCurveTo(px + lean * 0.2, -ph * 0.7, px + lean, -ph); c.stroke();
      c.lineWidth = 4;
      for (let k = 0; k < 8; k++) {
        const a = -Math.PI * 1.12 + (k / 7) * Math.PI * 1.24, r = 34;
        c.beginPath(); c.moveTo(px + lean, -ph);
        c.quadraticCurveTo(px + lean + Math.cos(a) * r * 0.7, -ph + Math.sin(a) * r * 0.9 - 4, px + lean + Math.cos(a) * r, -ph + Math.sin(a) * r * 0.6 + 12);
        c.stroke();
      }
    });
    c.restore();

    /* day: full-color street */
    const day = S.day = canvas(W * dpr, H * dpr);
    c = day.getContext('2d');
    c.scale(dpr, dpr); c.translate(S.cx, S.G); c.scale(u, u);
    const lights = [];
    const R = seeded(2027);
    backRow(c, L, Rr);
    for (let x = -270; x > L - 20;) { const w = 108 + R() * 54; x -= w; filler(c, x, w - 6, R, lights); }
    for (let x = 160; x < Rr + 20;) { const w = 108 + R() * 54; filler(c, x, w - 6, R, lights); x += w; }
    const a1 = lolaHouse(c, R, lights);
    const a2 = sariSari(c, R, lights);
    road(c, L, Rr, depth);
    banderitas(c, -300, -196, 148, -236, 16);
    banderitas(c, 148, -236, Rr + 30, -190, 20);
    banderitas(c, L - 30, -170, -300, -196, 14);
    poste(c, 148, L, Rr, lights);
    const a3 = jeepney(c, lights);

    /* night tint */
    const night = S.night = canvas(W * dpr, H * dpr);
    c = night.getContext('2d');
    c.drawImage(day, 0, 0);
    c.globalCompositeOperation = 'multiply';
    const t = c.createLinearGradient(0, (S.G - 300 * u) * dpr, 0, H * dpr);
    t.addColorStop(0, '#4a3a66'); t.addColorStop(0.55, '#3d3560'); t.addColorStop(1, '#3a3158');
    c.fillStyle = t; c.fillRect(0, 0, night.width, night.height);
    c.globalCompositeOperation = 'destination-in';
    c.drawImage(day, 0, 0);

    /* lamp light */
    const lamp = S.lamp = canvas(W * dpr, H * dpr);
    c = lamp.getContext('2d');
    c.fillStyle = '#000'; c.fillRect(0, 0, lamp.width, lamp.height);
    c.globalCompositeOperation = 'lighter';
    lights.forEach((l) => glow(c, X(l.x) * dpr, Y(l.y) * dpr, l.r * u * dpr, l.c, l.a * 0.75));
    c.globalCompositeOperation = 'multiply';
    c.drawImage(day, 0, 0);
    c.globalCompositeOperation = 'destination-in';
    c.drawImage(day, 0, 0);
    c.globalCompositeOperation = 'lighter';
    lights.forEach((l) => {
      glow(c, X(l.x) * dpr, Y(l.y) * dpr, l.r * u * dpr * 0.6, l.c, l.bulb ? 0.4 : 0.13);
      if (l.box) {
        c.fillStyle = `rgba(${l.c},.2)`;
        c.fillRect(X(l.box[0]) * dpr, Y(l.box[1]) * dpr, l.box[2] * u * dpr, l.box[3] * u * dpr);
      }
      if (l.bulb) glow(c, X(l.x) * dpr, Y(l.y) * dpr, 26 * u * dpr, '255,236,190', 1);
    });

    /* lit = night + lamp, for the usual case where the power is on */
    const full = S.lit = canvas(W * dpr, H * dpr);
    c = full.getContext("2d");
    c.drawImage(night, 0, 0); c.globalCompositeOperation = "lighter"; c.drawImage(lamp, 0, 0);
    // nothing is drawn above the wires or below the counter, so never composite those rows
    S.top = Math.max(0, Math.floor(S.G - 345 * u)); S.bot = H - dockH + 12;

    /* litter: paper scraps accumulate here; the broom erases them */
    const old = S.litter;
    S.litter = canvas(W * dpr, H * dpr);
    if (old) S.litter.getContext('2d').drawImage(old, 0, 0, S.litter.width, S.litter.height);

    S.parols = [
      { x: -232, y: -186, r: 17, h: 0 }, { x: -96, y: -196, r: 22, h: 2 }, { x: 40, y: -212, r: 16, h: 4 },
      { x: 228, y: -200, r: 20, h: 1 }, { x: 372, y: -186, r: 16, h: 3 }, { x: -388, y: -172, r: 18, h: 5 },
      { x: 520, y: -178, r: 19, h: 0 }, { x: -540, y: -160, r: 16, h: 2 }, { x: 680, y: -172, r: 18, h: 4 }
    ].map((p) => ({ x: X(p.x), y: Y(p.y), r: p.r * u, h: p.h, art: [parolArt(p.r * u, p.h, dpr), parolArt(p.r * u, p.h + 1, dpr)] }));

    const at = (p) => ({ x: X(p.x), y: Y(p.y) });
    S.spots = {
      nena: at(a2.nena), lola: at(a1.lola), jeep: at(a3.jeep), jeepTop: at(a3.jeepTop),
      dog: { x: X(-34), y: Y(26) }, hide: { x: X(238), y: Y(33) },
      kids: { x: X(-2), y: Y(12) }, left: { x: Math.max(70, X(-330)), y: Y(-150) },
      right: { x: Math.min(W - 60, X(330)), y: Y(-150) }
    };
  };

  // Soft light, stamped from one cached sprite per color: far cheaper than a new gradient per call.
  const glows = new Map();
  function glow(c, x, y, r, rgb, a) {
    let s = glows.get(rgb);
    if (!s) {
      s = canvas(256, 256);
      const g2 = s.getContext("2d"), g = g2.createRadialGradient(128, 128, 0, 128, 128, 128);
      g.addColorStop(0, `rgba(${rgb},1)`); g.addColorStop(0.35, `rgba(${rgb},.38)`); g.addColorStop(1, `rgba(${rgb},0)`);
      g2.fillStyle = g; g2.fillRect(0, 0, 256, 256);
      glows.set(rgb, s);
    }
    const was = c.globalAlpha;
    c.globalAlpha = was * Math.min(1, a);
    c.drawImage(s, x - r, y - r, r * 2, r * 2);
    c.globalAlpha = was;
  }
  S.glow = glow;

  /* ---------- living things, drawn every frame ---------- */
  // Light on characters: [r,g,b] multipliers set by the main loop.
  S.light = [0.5, 0.45, 0.6];
  const tint = (hex) => {
    const n = parseInt(hex.slice(1), 16), l = S.light;
    return `rgb(${Math.min(255, (n >> 16) * l[0]) | 0},${Math.min(255, ((n >> 8) & 255) * l[1]) | 0},${Math.min(255, (n & 255) * l[2]) | 0})`;
  };

  const PAROL = [['#ff5a4a', '#ffd34d'], ['#4fd6c4', '#fff0c0'], ['#ff7fb0', '#ffd34d'], ['#ffd34d', '#ff5a4a'], ['#7fc4ff', '#fff0c0'], ['#9be36b', '#ff7fb0']];
  function parolArt(r, h, dpr) {
    const [a, b] = PAROL[h % PAROL.length], s = canvas(r * 4 * dpr, r * 4 * dpr), c = s.getContext('2d');
    c.scale(dpr, dpr); c.translate(r * 2, r * 2);
    c.strokeStyle = '#1b1828'; c.lineWidth = 1; c.beginPath(); c.moveTo(0, -r * 1.8); c.lineTo(0, -r); c.stroke();
    c.strokeStyle = b; c.lineWidth = r * 0.13;
    c.beginPath(); c.arc(0, 0, r * 0.94, 0, TAU); c.stroke();
    star(c, 0, 0, r, r * 0.42, 5, a);
    star(c, 0, 0, r * 0.56, r * 0.23, 5, b);
    [-0.55, 0.55].forEach((d) => {
      c.strokeStyle = d < 0 ? a : b; c.lineWidth = r * 0.1;
      for (let k = -1; k <= 1; k++) {
        c.beginPath(); c.moveTo(d * r, r * 0.85);
        c.quadraticCurveTo(d * r + k * 4, r * 1.3, d * r + k * 5, r * 1.75); c.stroke();
      }
    });
    const n = parseInt(a.slice(1), 16);
    s.glow = `${n >> 16},${(n >> 8) & 255},${n & 255}`;
    return s;
  }

  S.drawParols = function (c, time, power) {
    S.parols.forEach((p, i) => {
      if (p.x < -40 || p.x > S.W + 40) return;
      const art = p.art[Math.floor(time * 1.6 + i * 0.7) % 6 > 3 ? 1 : 0];
      if (power > 0.05) {
        c.globalCompositeOperation = 'lighter';
        glow(c, p.x, p.y, p.r * 2.5, art.glow, 0.3 * power);
        c.globalCompositeOperation = 'source-over';
      }
      c.save(); c.translate(p.x, p.y); c.rotate(Math.sin(time * 1.1 + i) * 0.06);
      c.globalAlpha = 0.22 + 0.78 * power;
      c.drawImage(art, -p.r * 2, -p.r * 2, p.r * 4, p.r * 4);
      c.restore();
    });
  };
  /* pose: idle | ears | jump | wave */
  S.drawPerson = function (c, x, y, s, look, pose, time, lift = 0) {
    c.save();
    c.fillStyle = 'rgba(12,8,26,.4)';
    c.beginPath(); c.ellipse(x, y, 12 * s, 3 * s, 0, 0, TAU); c.fill();
    c.translate(x, y - lift); c.scale(s, s);
    const skin = tint(look.skin), up = pose === 'jump' || pose === 'wave';
    const bob = pose === 'idle' ? Math.sin(time * 2 + x) * 0.6 : pose === 'ears' ? 3 : 0;
    c.lineCap = 'round';
    // legs + tsinelas
    c.strokeStyle = skin; c.lineWidth = 4.4;
    const k = lift > 2 ? 5 : 0;
    c.beginPath(); c.moveTo(-4, -18 + bob); c.lineTo(-5 - k, -2 - k * 0.4); c.moveTo(4, -18 + bob); c.lineTo(5 + k, -2 - k * 0.4); c.stroke();
    c.strokeStyle = tint('#2f8fa8'); c.lineWidth = 2.6;
    c.beginPath(); c.moveTo(-9 - k, -0.6 - k * 0.4); c.lineTo(-3 - k, -0.6 - k * 0.4); c.moveTo(3 + k, -0.6 - k * 0.4); c.lineTo(9 + k, -0.6 - k * 0.4); c.stroke();
    // shorts, shirt
    c.fillStyle = tint(look.shorts); c.beginPath(); c.roundRect(-8, -28 + bob, 16, 14, 3); c.fill();
    c.fillStyle = tint(look.shirt); c.beginPath(); c.roundRect(-9, -45 + bob, 18, 21, 5); c.fill();
    if (look.dots) {
      c.fillStyle = tint(look.dots);
      for (let i = 0; i < 9; i++) { c.beginPath(); c.arc(-6 + (i % 3) * 6, -41 + Math.floor(i / 3) * 6 + bob, 1.6, 0, TAU); c.fill(); }
    }
    if (look.vest) { c.fillStyle = tint('#f0e442'); c.fillRect(-9, -36 + bob, 18, 3); c.fillRect(-1.5, -45 + bob, 3, 20); }
    // head
    const hy = -53 + bob;
    c.fillStyle = tint('#1c1420'); c.beginPath(); c.arc(0, hy - 1.5, 8.6, 0, TAU); c.fill();
    c.fillStyle = skin; c.beginPath(); c.ellipse(0, hy + 1, 7, 7.6, 0, 0, TAU); c.fill();
    if (look.cap) { c.fillStyle = tint(look.cap); c.beginPath(); c.arc(0, hy - 2, 8.6, Math.PI, 0); c.fill(); c.fillRect(0, hy - 3.6, 13, 2.6); }
    c.fillStyle = tint('#1c1420');
    if (pose === 'ears') {
      c.strokeStyle = tint('#1c1420'); c.lineWidth = 1.2;
      c.beginPath(); c.moveTo(-4.6, hy); c.lineTo(-2, hy + 1); c.moveTo(4.6, hy); c.lineTo(2, hy + 1); c.stroke();
    } else {
      c.beginPath(); c.arc(-2.6, hy, 1.1, 0, TAU); c.arc(2.6, hy, 1.1, 0, TAU); c.fill();
      if (up) { c.beginPath(); c.arc(0, hy + 3.4, 2.4, 0, Math.PI); c.fill(); }
    }
    // arms
    c.strokeStyle = skin; c.lineWidth = 3.8;
    c.beginPath();
    if (pose === 'ears') { c.moveTo(-8, -41 + bob); c.lineTo(-13, hy + 5); c.lineTo(-7.5, hy + 1); c.moveTo(8, -41 + bob); c.lineTo(13, hy + 5); c.lineTo(7.5, hy + 1); }
    else if (up) { const w = Math.sin(time * 14) * 2; c.moveTo(-8, -41); c.lineTo(-14 + w, -62); c.moveTo(8, -41); c.lineTo(14 - w, -62); }
    else { c.moveTo(-8, -41 + bob); c.lineTo(-11, -28 + bob); c.moveTo(8, -41 + bob); c.lineTo(11, -28 + bob); }
    c.stroke();
    c.restore();
  };

  S.drawLola = function (c, time, hit, power) {
    const p = S.spots.lola, u = S.u;
    c.save(); c.translate(p.x, p.y); c.scale(u, u);
    // clip to the window so she stays inside the house
    c.beginPath(); c.rect(-22, -52, 62, 52); c.clip();
    c.fillStyle = '#e7e2dc'; c.beginPath(); c.arc(0, -29, 10, 0, TAU); c.fill();
    c.beginPath(); c.arc(0, -40, 5, 0, TAU); c.fill();
    c.fillStyle = '#b57c58'; c.beginPath(); c.ellipse(0, -26, 7.6, 8.6, 0, 0, TAU); c.fill();
    c.strokeStyle = '#3a2a24'; c.lineWidth = 1.1;
    c.beginPath(); c.arc(-3, -27, 2.5, 0, TAU); c.moveTo(5.5, -27); c.arc(3, -27, 2.5, 0, TAU); c.stroke();
    c.beginPath(); c.arc(0, -22.5, 2.6, 0.2, Math.PI - 0.2); c.stroke();
    c.fillStyle = '#8f4fa3'; c.beginPath(); c.roundRect(-13, -17, 26, 20, 7); c.fill();
    c.fillStyle = '#f7d8ec'; for (let i = 0; i < 6; i++) { c.beginPath(); c.arc(-9 + i * 3.7, -11 + (i % 2) * 6, 1.2, 0, TAU); c.fill(); }
    // kaldero + sandok
    c.fillStyle = '#c3c9cc'; c.beginPath(); c.roundRect(17, -26, 19, 14, 4); c.fill();
    c.fillStyle = '#eef1f2'; c.fillRect(15, -27.5, 23, 3);
    c.strokeStyle = '#b57c58'; c.lineWidth = 4; c.lineCap = 'round';
    c.beginPath(); c.moveTo(10, -12); c.lineTo(19, -11); c.stroke();
    const a = -1.0 + hit * 0.75;
    c.save(); c.translate(6, -14); c.rotate(a);
    c.beginPath(); c.moveTo(0, 0); c.lineTo(9, -7); c.stroke();
    c.strokeStyle = '#d9a35c'; c.lineWidth = 2.4; c.beginPath(); c.moveTo(9, -7); c.lineTo(24, -13); c.stroke();
    c.fillStyle = '#d9a35c'; c.beginPath(); c.ellipse(26, -14, 4.6, 3, -0.4, 0, TAU); c.fill();
    c.restore();
    if (power < 1) { c.fillStyle = `rgba(24,16,44,${0.62 * (1 - power)})`; c.fillRect(-22, -52, 62, 52); }
    c.restore();
  };

  S.drawDog = function (c, x, y, s, dir, mode, time) {
    // mode: sit | run | hide
    c.save();
    c.fillStyle = 'rgba(12,8,26,.4)'; c.beginPath(); c.ellipse(x, y + 1, 17 * s, 3 * s, 0, 0, TAU); c.fill();
    c.translate(x, y); c.scale(s * dir, s);
    const fur = tint('#c08a4e'), dark = tint('#6b4527'), cream = tint('#ecd9b4');
    c.lineCap = 'round';
    if (mode === 'sit') {
      const wag = Math.sin(time * 9) * 5;
      c.strokeStyle = fur; c.lineWidth = 3.4;
      c.beginPath(); c.moveTo(-10, -4); c.quadraticCurveTo(-19, -8, -18 - wag * 0.3, -16 + wag * 0.4); c.stroke();
      c.fillStyle = fur; c.beginPath(); c.ellipse(-4, -8, 10, 9, -0.5, 0, TAU); c.fill();
      c.beginPath(); c.ellipse(3, -15, 6.5, 10, 0.25, 0, TAU); c.fill();
      c.fillStyle = cream; c.beginPath(); c.ellipse(6, -13, 3, 7, 0.2, 0, TAU); c.fill();
      c.strokeStyle = fur; c.lineWidth = 3.6; c.beginPath(); c.moveTo(5, -9); c.lineTo(6, -1); c.moveTo(1, -7); c.lineTo(1, -1); c.stroke();
      head(6, -27);
    } else {
      const r = mode === 'run' ? Math.sin(time * 26) * 7 : 0, h = mode === 'hide' ? 6 : 0;
      c.strokeStyle = dark; c.lineWidth = 3.4;
      if (!h) { c.beginPath(); c.moveTo(-9, -9); c.lineTo(-10 - r, -1); c.moveTo(8, -9); c.lineTo(9 + r, -1); c.stroke();
        c.strokeStyle = fur; c.beginPath(); c.moveTo(-7, -9); c.lineTo(-7 + r, -1); c.moveTo(6, -9); c.lineTo(6 - r, -1); c.stroke(); }
      c.strokeStyle = fur; c.lineWidth = 3.2; c.beginPath(); c.moveTo(-12, -11 + h); c.quadraticCurveTo(-16, -5 + h, -12, -3 + h); c.stroke();
      c.fillStyle = fur; c.beginPath(); c.ellipse(0, -12 + h, 14, 6.6, 0, 0, TAU); c.fill();
      head(14, -18 + h + (h ? Math.sin(time * 40) * 0.5 : 0));
    }
    function head(hx, hy) {
      c.fillStyle = fur; c.beginPath(); c.ellipse(hx, hy, 7.4, 6.6, 0, 0, TAU); c.fill();
      c.fillStyle = cream; c.beginPath(); c.ellipse(hx + 6, hy + 2, 5, 3.2, 0.1, 0, TAU); c.fill();
      c.fillStyle = tint('#1c1420'); c.beginPath(); c.arc(hx + 10.4, hy + 0.8, 1.7, 0, TAU); c.arc(hx + 2.4, hy - 1.4, 1.2, 0, TAU); c.fill();
      c.fillStyle = dark; c.beginPath();
      if (mode === 'sit') { c.moveTo(hx - 6, hy - 3); c.lineTo(hx - 5, hy - 12); c.lineTo(hx + 1, hy - 6); }
      else { c.moveTo(hx - 3, hy - 5); c.lineTo(hx - 12, hy - 5); c.lineTo(hx - 5, hy + 1); }
      c.fill();
    }
    c.restore();
  };

  S.star = star;
  S.tint = tint;
  window.Kalye = S;
})();
