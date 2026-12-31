/* A small GIF89a encoder. Frames come in as 15-bit color, already dithered, and
   pixels that did not change since the last frame are written as transparent. */
(() => {
  'use strict';

  const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  const CLEAR_PX = 255; // palette slot kept for "same as before"

  /* RGBA bytes to 15-bit, with ordered dithering that stays put from frame to frame */
  function pack(rgba, w, h) {
    const out = new Uint16Array(w * h);
    for (let y = 0, i = 0, p = 0; y < h; y++) for (let x = 0; x < w; x++, i += 4, p++) {
      const d = BAYER[(y & 3) * 4 + (x & 3)] * 0.5;
      out[p] = (Math.min(255, rgba[i] + d) >> 3) << 10 | (Math.min(255, rgba[i + 1] + d) >> 3) << 5 | Math.min(255, rgba[i + 2] + d) >> 3;
    }
    return out;
  }

  /* median cut; square-root weights so a few bright sparks still earn a color */
  function palette(frames) {
    const hist = new Uint32Array(32768), step = Math.max(1, Math.floor(frames.length / 10));
    for (let f = 0; f < frames.length; f += step) for (const c of frames[f]) hist[c]++;
    const all = [];
    for (let c = 0; c < 32768; c++) if (hist[c]) all.push([c >> 10, (c >> 5) & 31, c & 31, Math.sqrt(hist[c])]);
    const measure = (px) => {
      const lo = [31, 31, 31], hi = [0, 0, 0]; let n = 0;
      for (const p of px) { n += p[3]; for (let k = 0; k < 3; k++) { if (p[k] < lo[k]) lo[k] = p[k]; if (p[k] > hi[k]) hi[k] = p[k]; } }
      const span = hi.map((v, k) => v - lo[k]), axis = span.indexOf(Math.max(...span));
      return { px, n, axis, score: px.length > 1 ? span[axis] * Math.sqrt(n) : 0 };
    };
    const boxes = [measure(all)];
    while (boxes.length < CLEAR_PX) {
      let best = 0;
      for (let i = 1; i < boxes.length; i++) if (boxes[i].score > boxes[best].score) best = i;
      const b = boxes[best];
      if (!b.score) break;
      b.px.sort((p, q) => p[b.axis] - q[b.axis]);
      let sum = 0, cut = 0;
      while (cut < b.px.length - 1 && sum < b.n / 2) sum += b.px[cut++][3];
      cut = Math.max(1, cut);
      boxes.splice(best, 1, measure(b.px.slice(0, cut)), measure(b.px.slice(cut)));
    }
    return boxes.map(({ px, n }) => [0, 1, 2].map((k) => Math.round((px.reduce((s, p) => s + p[k] * p[3], 0) / n) * 255 / 31)));
  }

  function writer() {
    let buf = new Uint8Array(1 << 20), n = 0;
    const room = (k) => { if (n + k > buf.length) { const b = new Uint8Array(Math.max(buf.length * 2, n + k)); b.set(buf); buf = b; } };
    return {
      byte(v) { room(1); buf[n++] = v; },
      short(v) { room(2); buf[n++] = v & 255; buf[n++] = v >> 8; },
      text(s) { for (const c of s) this.byte(c.charCodeAt(0)); },
      done: () => buf.subarray(0, n)
    };
  }

  const trie = new Uint16Array(4096 * 256);
  function lzw(px, w) {
    const CLEAR = 256, END = 257;
    let size = 9, next = 258, bits = 0, held = 0, used = [];
    const block = new Uint8Array(255); let len = 0;
    const flush = () => { if (!len) return; w.byte(len); for (let i = 0; i < len; i++) w.byte(block[i]); len = 0; };
    const emit = (code) => {
      held |= code << bits; bits += size;
      while (bits >= 8) { block[len++] = held & 255; held >>>= 8; bits -= 8; if (len === 255) flush(); }
    };
    const reset = () => { for (const k of used) trie[k] = 0; used = []; size = 9; next = 258; };
    w.byte(8);
    emit(CLEAR);
    let cur = px[0];
    for (let i = 1; i < px.length; i++) {
      const c = px[i], key = cur << 8 | c, hit = trie[key];
      if (hit) { cur = hit; continue; }
      emit(cur);
      if (next < 4096) {
        trie[key] = next; used.push(key);
        if (next === 1 << size && size < 12) size++;
        next++;
      } else { emit(CLEAR); reset(); }
      cur = c;
    }
    emit(cur); emit(END);
    if (bits) block[len++] = held & 255;
    flush(); w.byte(0); reset();
  }

  /* frames: Uint16Array[], delay in hundredths of a second */
  async function encode(frames, width, height, delay, progress = () => {}) {
    const pal = palette(frames), lut = new Int16Array(32768).fill(-1), w = writer();
    const near = (c) => {
      const r = (c >> 10) * 255 / 31, g = ((c >> 5) & 31) * 255 / 31, b = (c & 31) * 255 / 31;
      let best = 0, bd = Infinity;
      for (let i = 0; i < pal.length; i++) {
        const p = pal[i], d = 3 * (p[0] - r) ** 2 + 4 * (p[1] - g) ** 2 + 2 * (p[2] - b) ** 2;
        if (d < bd) { bd = d; best = i; }
      }
      return (lut[c] = best);
    };
    w.text('GIF89a'); w.short(width); w.short(height); w.byte(0xf7); w.byte(0); w.byte(0);
    for (let i = 0; i < 256; i++) (pal[i] || [0, 0, 0]).forEach((v) => w.byte(v));
    w.byte(0x21); w.byte(0xff); w.byte(11); w.text('NETSCAPE2.0'); w.byte(3); w.byte(1); w.short(0); w.byte(0);
    const last = new Int16Array(width * height).fill(-1), px = new Uint8Array(width * height);
    for (let f = 0; f < frames.length; f++) {
      const src = frames[f];
      for (let i = 0; i < src.length; i++) {
        const c = src[i], v = lut[c] < 0 ? near(c) : lut[c];
        if (v === last[i]) px[i] = CLEAR_PX; else px[i] = last[i] = v;
      }
      w.byte(0x21); w.byte(0xf9); w.byte(4); w.byte(0x05); w.short(delay); w.byte(CLEAR_PX); w.byte(0);
      w.byte(0x2c); w.short(0); w.short(0); w.short(width); w.short(height); w.byte(0);
      lzw(px, w);
      if (f % 3 === 0) { progress((f + 1) / frames.length); await new Promise((r) => setTimeout(r)); }
    }
    w.byte(0x3b);
    return new Blob([w.done()], { type: 'image/gif' });
  }

  /* Collects small frames while a recording runs. Reading pixels back from the GPU takes
     20 ms or more, so a worker does it; without one the page reads them itself. */
  function grabber(w, h) {
    const make = (o) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c.getContext('2d', o); };
    const small = make({ alpha: false }), frames = [], waiting = new Map();
    let slow = null, worker = null, n = 0;
    const inline = (img, i) => { slow = slow || make({ alpha: false, willReadFrequently: true }); slow.drawImage(img, 0, 0); frames[i] = pack(slow.getImageData(0, 0, w, h).data, w, h); };
    const settle = (i) => { const f = waiting.get(i); waiting.delete(i); if (f) f(); };
    const drop = () => { if (worker) worker.terminate(); worker = null; [...waiting.keys()].forEach(settle); };
    if (window.Worker && window.OffscreenCanvas && window.createImageBitmap) {
      try {
        const url = URL.createObjectURL(new Blob([`const BAYER=${JSON.stringify(BAYER)};${pack};const c=new OffscreenCanvas(${w},${h}).getContext('2d',{alpha:false,willReadFrequently:true});onmessage=(e)=>{const{i,b}=e.data;c.drawImage(b,0,0);b.close();const f=pack(c.getImageData(0,0,${w},${h}).data,${w},${h});postMessage({i,f},[f.buffer])}`], { type: 'text/javascript' }));
        worker = new Worker(url);
        worker.onmessage = (e) => { frames[e.data.i] = e.data.f; settle(e.data.i); };
        worker.onerror = drop;
        setTimeout(() => URL.revokeObjectURL(url), 5000);
      } catch { worker = null; }
    }
    return {
      grab(src) {
        const i = n++;
        small.drawImage(src, 0, 0, w, h);
        if (!worker) { inline(small.canvas, i); return; }
        waiting.set(i, null);
        createImageBitmap(small.canvas).then((b) => { if (worker) worker.postMessage({ i, b }, [b]); else inline(b, i); }).catch(() => settle(i));
      },
      // resolves with every frame that made it, in order
      async all() {
        const late = new Promise((r) => setTimeout(r, 4000));
        await Promise.race([late, Promise.all([...waiting.keys()].map((i) => new Promise((r) => waiting.set(i, r))))]);
        drop();
        return frames.filter(Boolean);
      },
      drop
    };
  }

  window.Gif = { encode, grabber };
})();
