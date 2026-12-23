// MEMORY METER for tests (added with page.addInitScript, after lib/glmem.js): what the page holds that the JS heap
// numbers don't show. window.__mm.now() -> { cv, cvN, cvMax, cvMaxWH, bm, bmN, au, auN, gpu, tex, buf, dom } in bytes:
//   cv   pixels of every 2D canvas still alive and not freed (sized 0 x 0), garbage not yet collected included: Safari counts
//        those against its canvas limit until its collector runs (cvN: how many, cvMax/cvMaxWH: the biggest one's area)
//   bm   decoded pictures (ImageBitmap) alive and not closed      au  decoded sound (AudioBuffer) alive
//   gpu  textures + buffers on the graphics chip (lib/glmem.js)   dom elements in the page
// Everything is held by WeakRef, so a canvas the game drops and the collector takes stops counting (a leak test forces
// a collection first and sees only what is really kept).
(() => {
  if (window.__mm) return;
  const CV = new Set(), BM = new Set(), AU = new Set();
  const M = window.__mm = { nullCtx: 0, bigCanvas: [] };
  const seen = new WeakSet(), track = (S, o) => { try { if (seen.has(o)) return; seen.add(o); S.add(new WeakRef(o)); } catch (e) {} };      // (once each: a decoded sound comes back twice, to the callback and from the promise, and was counted twice)
  // 2D canvases (and offscreen ones): the first time each gets a 2D context. Safari refuses a canvas over 16,777,216
  // pixels (getContext gives null): noted here as it happens
  for (const C of [window.HTMLCanvasElement, window.OffscreenCanvas]) { if (!C) continue; const gc = C.prototype.getContext;
    C.prototype.getContext = function (t, ...a) { const r = gc.call(this, t, ...a);
      if (t === '2d' && !this.__mmT) { this.__mmT = 1; track(CV, this); if (this.width * this.height > 16777216) M.bigCanvas.push(this.width + 'x' + this.height + ' @' + (window.__crashStep || '')); }
      if (t === '2d' && !r) M.nullCtx++;
      return r; }; }
  const cib = window.createImageBitmap;
  if (cib) window.createImageBitmap = function (...a) { return cib.apply(this, a).then((b) => { track(BM, b); return b; }); };
  const A = window.BaseAudioContext || window.AudioContext;
  if (A) { const p = A.prototype, dad = p.decodeAudioData, cb = p.createBuffer;
    p.decodeAudioData = function (data, ok, bad) { const r = dad.call(this, data, (b) => { track(AU, b); if (ok) ok(b); }, bad); if (r && r.then) r.then((b) => { if (b) track(AU, b); }, () => {}); return r; };
    p.createBuffer = function (...a) { const b = cb.apply(this, a); track(AU, b); return b; }; }
  const sum = (S, f) => { let n = 0, k = 0, mx = 0, wh = ''; for (const r of S) { const o = r.deref(); if (!o) { S.delete(r); continue; } const v = f(o); if (v > 0) { n += v; k++; if (v > mx) { mx = v; wh = o.width + 'x' + o.height; } } } return [n, k, mx, wh]; };
  M.now = () => {
    const [cv, cvN, cvMax, cvMaxWH] = sum(CV, (c) => c.width * c.height * 4), [bm, bmN] = sum(BM, (b) => b.width * b.height * 4), [au, auN] = sum(AU, (b) => b.length * b.numberOfChannels * 4);
    const G = window.__glmem || { tex: 0, buf: 0 };
    return { cv, cvN, cvMax: cvMax / 4, cvMaxWH, bm, bmN, au, auN, gpu: G.tex + G.buf, tex: G.tex, buf: G.buf, dom: document.getElementsByTagName('*').length, step: window.__crashStep || '' };
  };
})();
