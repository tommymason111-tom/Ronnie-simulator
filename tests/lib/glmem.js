// GPU memory meter for tests: counts the bytes of every texture and buffer the page hands WebGL (live and peak),
// noting the loading step (window.__crashStep) of each new peak. Read window.__glmem. Added with page.addInitScript.
(() => {
  const M = window.__glmem = { tex: 0, buf: 0, peak: 0, peakTex: 0, peakBuf: 0, peakAt: '', nTex: 0, nBuf: 0, steps: {}, live: new Set() };
  const BPP = { 6408: 4, 6407: 3, 6409: 1, 6406: 1, 6410: 2, 32856: 4, 32849: 3, 33326: 4, 34836: 16, 34842: 8, 33321: 1, 33323: 2, 35907: 4, 6402: 4, 33189: 2, 36012: 4, 35056: 4 };
  const T = new WeakMap(), B = new WeakMap(), curTex = {}, curBuf = {};
  const note = () => { const s = window.__crashStep || 'start', t = M.tex + M.buf; M.steps[s] = Math.max(M.steps[s] || 0, t);
    if (t > M.peak) { M.peak = t; M.peakTex = M.tex; M.peakBuf = M.buf; M.peakAt = s; } };
  let uid = 0; const U = (gl) => gl.__u || (gl.__u = ++uid);
  const setTex = (gl, key, bytes) => { const t = curTex[U(gl)]; if (!t) return; let e = T.get(t); if (!e) { e = { faces: {}, sum: 0, at: window.__crashStep }; T.set(t, e); M.nTex++; M.live.add(e); }
    const was = e.faces[key] || 0; e.faces[key] = bytes; e.sum += bytes - was; M.tex += bytes - was; note(); };
  for (const P of [window.WebGL2RenderingContext, window.WebGLRenderingContext]) { if (!P) continue; const p = P.prototype;
    const bind = p.bindTexture, del = p.deleteTexture, ti = p.texImage2D, ts = p.texStorage2D, ts3 = p.texStorage3D, ti3 = p.texImage3D, bb = p.bindBuffer, bd = p.bufferData, db = p.deleteBuffer, cti = p.compressedTexImage2D;
    p.bindTexture = function (tg, t) { curTex[U(this)] = t; return bind.apply(this, arguments); };
    p.deleteTexture = function (t) { const e = t && T.get(t); if (e) { M.tex -= e.sum; M.nTex--; T.delete(t); M.live.delete(e); } return del.apply(this, arguments); };
    p.texImage2D = function (tg, lv, fmt) { if (lv === 0) { let w, h; if (arguments.length >= 8) { w = arguments[3]; h = arguments[4]; } else { const s = arguments[arguments.length - 1] || {}; w = s.videoWidth || s.naturalWidth || s.displayWidth || s.width; h = s.videoHeight || s.naturalHeight || s.displayHeight || s.height; }
      setTex(this, tg, (w * h * (BPP[fmt] || 4) * (tg === 3553 ? 1.33 : 1)) || 0); } return ti.apply(this, arguments); };
    if (cti) p.compressedTexImage2D = function (tg, lv, fmt, w, h) { if (lv === 0) setTex(this, tg, w * h); return cti.apply(this, arguments); };
    if (ts) p.texStorage2D = function (tg, lv, fmt, w, h) { setTex(this, 'st', w * h * (BPP[fmt] || 4) * (lv > 1 ? 1.33 : 1) * (tg === 34067 ? 6 : 1)); return ts.apply(this, arguments); };
    if (ts3) p.texStorage3D = function (tg, lv, fmt, w, h, d) { setTex(this, 'st', w * h * d * (BPP[fmt] || 4)); return ts3.apply(this, arguments); };
    if (ti3) p.texImage3D = function (tg, lv, fmt, w, h, d) { if (lv === 0) setTex(this, tg, w * h * d * (BPP[fmt] || 4)); return ti3.apply(this, arguments); };
    p.bindBuffer = function (tg, b) { curBuf[U(this) + ':' + tg] = b; return bb.apply(this, arguments); };
    p.deleteBuffer = function (b) { const n = b && B.get(b); if (n !== undefined) { M.buf -= n; M.nBuf--; B.delete(b); } return db.apply(this, arguments); };
    p.bufferData = function (tg, d) { const b = curBuf[U(this) + ':' + tg]; if (b) { const n = typeof d === 'number' ? d : (d && d.byteLength) || 0, was = B.get(b); if (was === undefined) M.nBuf++; B.set(b, n); M.buf += n - (was || 0); note(); } return bd.apply(this, arguments); };
  }
})();
