/* Hiling: type a resolution, manifestation or hugot, launch it, then share it
   as a link or as a 9:16 video or GIF. main.js calls init() with its hooks. */
(() => {
  'use strict';

  const K = window.Kalye, T = window.Tunog, F = window.Pulbura, Gif = window.Gif;
  const { rnd, pick, RGB } = F;
  const $ = (id) => document.getElementById(id);
  let app = null;

  const URI = {
    reso: {
      rgb: RGB.dilaw, rgb2: RGB.puti, kinds: ['araw', 'willow'],
      title: (n, y) => (n ? `New Year's resolution ni ${n}` : `New Year's resolution ko, ${y}`),
      intro: (n) => `May New Year's resolution si ${n || 'isang kaibigan'}. Saksi ka.`,
      ideas: ['More travels, less burnout', 'Mag-iipon na talaga', 'Tulog bago mag-12', 'Gym na ako. Promise.', 'Bawas milk tea, dagdag ipon', 'Magre-reply na sa group chat']
    },
    manifest: {
      rgb: RGB.rosas, rgb2: RGB.dilaw, kinds: ['parol', 'dahlia'],
      title: (n, y) => (n ? `Mina-manifest ni ${n} sa ${y}` : `Mina-manifest ko sa ${y}`),
      intro: (n) => `May mina-manifest si ${n || 'isang kaibigan'}. Tulungan mo.`,
      ideas: ['Promotion at mahabang tulog', 'Passport na puno ng tatak', 'Sariling bahay para kay Mama', 'Utang: zero. Ipon: bongga.', 'Visa approved', 'Jowang marunong magluto']
    },
    hugot: {
      rgb: RGB.pula, rgb2: RGB.rosas, kinds: ['puso', 'puso'],
      title: (n, y) => (n ? `Hugot ni ${n}, ${y}` : `Hugot ko sa ${y}`),
      intro: (n) => `May hugot si ${n || 'isang kaibigan'}. Pakinggan mo na.`,
      ideas: ['Buti pa ang kwitis, umaakyat', 'Sana all may kasama sa 12:00', 'New year, same ex sa isip', 'Pumutok na lahat, seen pa rin ako', 'Torotot lang ang pumansin sa akin', 'Handa na ako. Ikaw na lang kulang.']
    }
  };
  const MAX = 60;

  const clean = (s, n) => String(s || '').replace(/\s+/g, ' ').trim().slice(0, n);
  function read() {
    const q = new URLSearchParams(location.hash.slice(1)), sabi = clean(q.get('hiling'), MAX);
    if (!sabi) return null;
    const uri = q.get('uri');
    return { sabi, uri: Object.hasOwn(URI, uri) ? uri : 'reso', mula: clean(q.get('mula'), 20) };
  }
  function linkFor(w) {
    const q = new URLSearchParams({ hiling: w.sabi, uri: w.uri });
    if (w.mula) q.set('mula', w.mula);
    return `${location.href.split('#')[0]}#${q}`;
  }

  /* ---------- the launch itself, shared by the live sky and the video ---------- */
  function launch(w, hold) {
    const o = URI[w.uri], x = K.W / 2, y = F.room().mid;
    const from = K.roadTop + (K.roadBot - K.roadTop) * 0.4;
    F.words.length = 0;
    F.puff(x, from, 34 * K.u, true, 0.35);
    F.spray(x, from - 20 * K.u, 40, Math.PI / 2, 1, 60, 380, RGB.ginto, { l0: 0.15, l1: 0.5 });
    F.shake(4);
    F.rocket(x, from - 40 * K.u, x, y, {
      dur: 1.15, big: true, noburst: true,
      done() {
        F.burst(x, y, 'krisan', 1.25, { rgb: o.rgb, rgb2: o.rgb2 });
        F.word(w.sabi, { rgb: o.rgb, rgb2: o.rgb2, hold, size: 104, from: { x, y } });
        F.shake(9); T.bang(0.95, 0.15, 0); T.crowd('yehey', 1.8, 0.16);
        app.cheer(hold);
      }
    });
  }
  /* side bursts that frame the words instead of covering them */
  function accent(w, side) {
    const o = URI[w.uri], y = K.G - rnd(235, 300) * K.u;
    F.rocket(K.W * (side < 0 ? 0.2 : 0.8), K.G - 60 * K.u, K.W * (side < 0 ? rnd(0.12, 0.26) : rnd(0.74, 0.88)), y, { kind: pick(o.kinds), power: 0.52, rgb: o.rgb, rgb2: o.rgb2, dur: 0.7 });
  }

  let current = null, timers = [];
  const later = (ms, fn) => timers.push(setTimeout(fn, ms));
  function live(w, then) {
    timers.forEach(clearTimeout); timers = [];
    current = w;
    launch(w, 6.4);
    [2400, 3100, 4400, 5300].forEach((ms, i) => later(ms, () => accent(w, i % 2 ? 1 : -1)));
    later(4800, then);
  }

  /* ---------- 9:16 studio ---------- */
  const VW = 540, VH = 960, SCALE = 4 / 3, STRIP = 92, LENGTH = 8.7;
  const GW = 360, GH = 640, GSTEP = 0.1;
  const TYPES = ['video/mp4;codecs=avc1.42E01F,mp4a.40.2', 'video/mp4;codecs=avc1.4D401F,mp4a.40.2', 'video/mp4;codecs=avc1.42E01F', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm'];
  const stage = document.createElement('canvas');
  stage.setAttribute('aria-hidden', 'true');
  let job = null, out = { video: null, gif: null, grab: null, urls: [] };

  function fitText(c, str, x, y, size, max, color) {
    do { c.font = `${size}px Chango, "Arial Black", sans-serif`; size -= 1; } while (size > 12 && c.measureText(str).width > max);
    c.fillStyle = color; c.fillText(str, x, y);
  }

  function overlay(c, w, t) {
    c.save();
    c.setTransform(SCALE, 0, 0, SCALE, 0, 0);
    c.textAlign = 'center'; c.textBaseline = 'middle';
    c.globalAlpha = Math.min(1, t / 0.4);
    c.shadowColor = '#0f1233'; c.shadowBlur = 12;
    fitText(c, URI[w.uri].title(w.mula, app.year()), VW / 2, 140, 27, VW - 70, '#fff4d9');
    c.shadowBlur = 0; c.globalAlpha = 1;
    // the store counter, now a sign
    const y = VH - STRIP;
    c.fillStyle = '#c8281f'; c.fillRect(0, y, VW, 9);
    c.fillStyle = '#fcbb1d'; c.fillRect(0, y + 9, VW, STRIP);
    c.textAlign = 'left';
    fitText(c, 'Walang Putol', 26, y + 51, 29, 260, '#4a1410');
    c.textAlign = 'right'; c.fillStyle = '#4a1410';
    c.font = '800 21px "Sofia Sans Condensed", "Arial Narrow", sans-serif';
    const host = /^https?:$/.test(location.protocol) && location.hostname.includes('.') ? location.host.replace(/^www\./, '') : 'online na paputok';
    c.fillText(host, VW - 26, y + 51, 220);
    c.restore();
  }

  function mode(name) {
    $('studio').dataset.yugto = name;
    $('sRec').hidden = name !== 'rec'; $('sTapos').hidden = name !== 'tapos';
  }
  function status(s) { $('sSabi').textContent = s; }

  function record(w) {
    stopJob(); dropOutput();
    timers.forEach(clearTimeout); timers = [];
    T.init();
    const dlg = $('studio');
    if (!dlg.open) dlg.showModal();
    mode('rec'); status(''); $('sBar').value = 0; $('sGif').hidden = false;
    $('sStage').replaceChildren(stage);
    $('sKansela').focus();

    app.enter(stage, VW, VH, STRIP, SCALE);
    F.wordTop = 178;
    const gif = out.grab = Gif.grabber(GW, GH);
    const cues = [[1, () => launch(w, 4.6)], [3, () => accent(w, -1)], [3.6, () => accent(w, 1)], [4.8, () => accent(w, -1)], [5.4, () => accent(w, 1)], [6.5, () => { accent(w, -1); accent(w, 1); }]];
    const me = job = { t: 0, warm: 0, rec: null, nextGif: 0.2, dead: false };

    let rec = null, tracks = [];
    const type = window.MediaRecorder && stage.captureStream ? TYPES.find((m) => MediaRecorder.isTypeSupported(m)) : null;
    if (type) {
      try {
        tracks = stage.captureStream().getVideoTracks();
        const audio = T.tap();
        if (audio) tracks.push(...audio.getAudioTracks());
        const chunks = [];
        rec = new MediaRecorder(new MediaStream(tracks), { mimeType: type, videoBitsPerSecond: 8e6, audioBitsPerSecond: 128e3 });
        rec.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data); };
        rec.onstop = () => { tracks.forEach((t) => t.stop()); if (!me.dead) finish(w, chunks.length ? new Blob(chunks, { type: rec.mimeType || type }) : null); };
        rec.onerror = () => { me.failed = true; };
      } catch { rec = null; }
    }
    me.rec = rec; me.tracks = tracks;

    app.onTick((dt, ctx) => {
      if (me.dead) return;
      overlay(ctx, w, me.t);
      if ((me.warm += dt) < 0.8) return; // let the new stage settle before the encoder starts
      if (rec && rec.state === 'inactive' && !me.begun) { me.begun = true; try { rec.start(500); } catch { me.rec = rec = null; } }
      me.t += dt;
      while (cues.length && cues[0][0] <= me.t) cues.shift()[1]();
      if (me.t >= me.nextGif && me.t < LENGTH - 0.5) {
        me.nextGif += GSTEP;
        gif.grab(stage);
      }
      $('sBar').value = me.t / LENGTH;
      if (me.t >= LENGTH) {
        job = null; app.leave();
        if (rec && rec.state !== 'inactive') rec.stop(); else finish(w, null);
      }
    });
  }

  function stopJob(msg) {
    if (!job) return;
    const j = job; job = null; j.dead = true;
    if (j.rec && j.rec.state !== 'inactive') j.rec.stop();
    (j.tracks || []).forEach((t) => t.stop());
    app.leave();
    if (msg) status(msg);
  }
  function dropOutput() {
    const v = $('sStage').querySelector('video');
    if (v) { v.pause(); v.removeAttribute('src'); v.load(); }
    out.urls.forEach((u) => URL.revokeObjectURL(u));
    if (out.grab) out.grab.drop();
    out = { video: null, gif: null, grab: null, urls: [] };
    $('sStage').replaceChildren();
  }
  const urlOf = (b) => { const u = URL.createObjectURL(b); out.urls.push(u); return u; };

  function finish(w, blob) {
    mode('tapos');
    const h264 = blob && /mp4/.test(blob.type) && !/vp0?9|av01/.test(blob.type);
    $('sVideo').hidden = !blob;
    if (blob) {
      out.video = new File([blob], `walang-putol-${app.year()}.${/mp4/.test(blob.type) ? 'mp4' : 'webm'}`, { type: blob.type.split(';')[0] });
      const v = document.createElement('video');
      v.src = urlOf(blob); v.loop = v.playsInline = v.controls = true; v.muted = true; v.autoplay = true;
      v.setAttribute('aria-label', `Video: ${w.sabi}`);
      $('sStage').replaceChildren(v);
      v.play().catch(() => {});
      $('sVideo').focus();
      status(h264 ? '' : 'WebM ang gawa ng browser na ito. Kung ayaw ng IG, GIF ang i-download.');
    } else { status('Hindi kaya ng browser na ito ang video. GIF na lang.'); makeGif(); }
    const f = out.video;
    $('sShare').hidden = !(f && navigator.canShare && navigator.canShare({ files: [f] }));
  }

  async function makeGif() {
    if (out.gif) { save(out.gif); return; }
    const mine = out, b = $('sGif');
    if (b.disabled || !mine.grab) return;
    b.disabled = true;
    try {
      mine.frames = mine.frames || await mine.grab.all();
      if (!mine.frames.length) throw new Error('no frames');
      const blob = await Gif.encode(mine.frames, GW, GH, Math.round(GSTEP * 100), (k) => { b.textContent = `Ginagawa ang GIF, ${Math.round(k * 100)}%`; });
      if (mine !== out) return;
      out.gif = new File([blob], `walang-putol-${app.year()}.gif`, { type: 'image/gif' });
      out.frames = out.grab = null;
      if (!out.video) { const i = new Image(); i.alt = 'GIF ng hiling mo'; i.src = urlOf(out.gif); $('sStage').replaceChildren(i); }
      save(out.gif);
    } catch { status('Hindi nagawa ang GIF. Subukan ulit ang video.'); }
    finally { b.disabled = false; b.textContent = 'I-download ang GIF'; }
  }

  function save(file) {
    const a = document.createElement('a'); a.href = urlOf(file); a.download = file.name;
    document.body.append(a); a.click(); a.remove();
    status(`Na-download na: ${file.name}`);
  }

  function closeStudio() { stopJob(); dropOutput(); if ($('studio').open) $('studio').close(); if (current) app.show('resulta'); }

  /* ---------- controls ---------- */
  function init(hooks) {
    app = hooks;
    const form = $('fHiling'), box = $('iHiling'), uriOf = () => form.elements.uri.value;
    let idea = '', at = 0;
    const count = () => { $('hBilang').textContent = `${box.value.length}/${MAX}`; };
    const hint = () => { box.placeholder = URI[uriOf()].ideas[0]; };
    box.addEventListener('input', () => { box.setCustomValidity(''); count(); });
    box.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); form.requestSubmit(); } });
    form.addEventListener('change', (e) => {
      if (e.target.name !== 'uri') return;
      hint();
      if (idea && box.value === idea) { at = 0; suggest(); } // swap an untouched suggestion for one that fits
    });
    function suggest() { const l = URI[uriOf()].ideas; idea = box.value = l[at++ % l.length]; box.setCustomValidity(''); count(); }
    $('bIdeya').addEventListener('click', suggest);
    hint(); count();

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const w = { sabi: clean(box.value, MAX), uri: uriOf(), mula: clean($('iSino').value, 20) };
      if (!w.sabi) { box.setCustomValidity('Isulat muna ang hiling mo.'); box.reportValidity(); return; }
      app.start(() => { app.hide(); live(w, () => result(w)); });
    });

    function result(w) {
      if (app.busy()) return;
      $('rSabi').textContent = `\u201c${w.sabi}\u201d`;
      $('rLink').value = linkFor(w); $('rLink').hidden = true; $('rStatus').textContent = '';
      app.show('resulta');
    }
    $('bVideo').addEventListener('click', () => { if (current) { app.hide(); record(current); } });
    $('bUlit').addEventListener('click', () => { if (current) { const w = current; app.hide(); live(w, () => result(w)); } });
    $('bLink').addEventListener('click', () => {
      if (!current) return;
      const w = current;
      $('rLink').value = linkFor(w);
      app.shareLink(linkFor(w), URI[w.uri].title(w.mula, app.year()), $('rStatus'), $('rLink'));
    });

    $('sVideo').addEventListener('click', () => { if (out.video) save(out.video); });
    $('sGif').addEventListener('click', makeGif);
    $('sShare').addEventListener('click', async () => {
      try { await navigator.share({ files: [out.video] }); status('Naipasa na.'); }
      catch (err) { if (err.name !== 'AbortError') status('Hindi na-share. I-download na lang ang video.'); }
    });
    $('sUlit').addEventListener('click', () => current && record(current));
    $('sKansela').addEventListener('click', closeStudio);
    $('sIsara').addEventListener('click', closeStudio);
    $('studio').addEventListener('cancel', (e) => { e.preventDefault(); closeStudio(); });
    document.addEventListener('visibilitychange', () => {
      // a hidden tab stops drawing, which would leave a frozen video
      if (document.hidden && job) { stopJob(); mode('tapos'); $('sVideo').hidden = $('sShare').hidden = true; dropOutput(); $('sGif').hidden = true; status('Naputol ang pag-record. Manatili sa page, tapos ulitin.'); }
    });
  }

  /* opened from somebody's link */
  function receive(w) {
    live(w, () => {});
    later(8600, () => { if (!app.busy()) { app.say('nena', 'Ikaw naman, mag-wish ka!'); app.show('hiling'); } });
  }

  window.Hiling = { init, read, receive, intro: (w) => URI[w.uri].intro(w.mula) };
})();
