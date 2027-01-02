// GPU memory meter for tests: counts the bytes of every texture and buffer the page hands WebGL (live and peak),
// noting the loading step (window.__crashStep) of each new peak. Read window.__glmem. Added with page.addInitScript.
(() => {
  const M = window.__glmem = { tex: 0, buf: 0, peak: 0, peakTex: 0, peakBuf: 0, peakAt: '', nTex: 0, nBuf: 0, steps: {}, live: new Set() };
  const BPP = { 6408: 4, 6407: 3, 6409: 1, 6406: 1, 6410: 2, 32856: 4, 32849: 3, 33326: 4, 34836: 16, 34842: 8, 33321: 1, 33323: 2, 35907: 4, 6402: 4, 33189: 2, 36012: 4, 35056: 4, 36208: 16, 36220: 4 };
  // compressed pictures (ASTC, ETC2, BC1-7): [block width, block height, bytes a block], counted a mip level at a time, exactly
  const ABW = [[4, 4], [5, 4], [5, 5], [6, 5], [6, 6], [8, 5], [8, 6], [8, 8], [10, 5], [10, 6], [10, 8], [10, 10], [12, 10], [12, 12]], BLK = {};
  ABW.forEach(([w, h], i) => { BLK[0x93b0 + i] = BLK[0x93d0 + i] = [w, h, 16]; });
  for (const f of [0x9270, 0x9271, 0x9274, 0x9275, 0x9276, 0x9277, 0x83f0, 0x83f1, 0x8c4c, 0x8c4d, 0x8dbb, 0x8dbc]) BLK[f] = [4, 4, 8];
  for (const f of [0x9272, 0x9273, 0x9278, 0x9279, 0x83f2, 0x83f3, 0x8c4e, 0x8c4f, 0x8dbd, 0x8dbe, 0x8e8c, 0x8e8d, 0x8e8e, 0x8e8f]) BLK[f] = [4, 4, 16];
  const block = (fmt, w, h) => { const b = BLK[fmt]; return Math.ceil(w / b[0]) * Math.ceil(h / b[1]) * b[2]; };
  const T = new WeakMap(), B = new WeakMap(), curTex = {}, curBuf = {};
  const note = () => { const s = window.__crashStep || 'start', t = M.tex + M.buf; M.steps[s] = Math.max(M.steps[s] || 0, t);
    if (t > M.peak) { M.peak = t; M.peakTex = M.tex; M.peakBuf = M.buf; M.peakAt = s; } };
  let uid = 0; const U = (gl) => gl.__u || (gl.__u = ++uid, gl.canvas && (gl.canvas.__glu = gl.__u), gl.__u);
  // (a lost context's textures and buffers are gone with it, deleted or not: the title screen's Ronnie is thrown away
  // that way (renderer.dispose + forceContextLoss), and ~110MB of his stayed counted. Its last bound texture and buffers
  // are forgotten here too: they held his whole context, page and all, after every return to the title)
  const CTX = {}, per = (u) => CTX[u] || (CTX[u] = { tex: 0, buf: 0, dead: false });
  const lost = (u) => { const c = CTX[u]; delete curTex[u]; for (const k of Object.keys(curBuf)) if (k.startsWith(u + ':')) delete curBuf[k]; if (!c || c.dead) return; c.dead = true; M.tex -= c.tex; M.buf -= c.buf; c.tex = c.buf = 0; for (const e of [...M.live]) if (e.ctx === u) M.live.delete(e); };
  window.addEventListener('webglcontextlost', (e) => { const u = e.target && e.target.__glu; if (u) lost(u); }, true);
  M.of = (t) => T.get(t) || null;      // (a WebGLTexture's own count: { sum, w, h, fmt, levels, at }: quickmem's QM=tex)
  const setTex = (gl, key, bytes, w, h, fmt, levels) => { const t = curTex[U(gl)]; if (!t) return; const u = U(gl), c = per(u); if (c.dead) return; let e = T.get(t); if (!e) { e = { faces: {}, sum: 0, at: window.__crashStep, ctx: u }; T.set(t, e); M.nTex++; M.live.add(e); } if (w) { e.w = w; e.h = h; e.fmt = fmt; e.levels = levels; }
    const was = e.faces[key] || 0; e.faces[key] = bytes; e.sum += bytes - was; M.tex += bytes - was; c.tex += bytes - was; note(); };
  for (const P of [window.WebGL2RenderingContext, window.WebGLRenderingContext]) { if (!P) continue; const p = P.prototype;
    const bind = p.bindTexture, del = p.deleteTexture, ti = p.texImage2D, ts = p.texStorage2D, ts3 = p.texStorage3D, ti3 = p.texImage3D, bb = p.bindBuffer, bd = p.bufferData, db = p.deleteBuffer, cti = p.compressedTexImage2D;
    const ge = p.getExtension; p.getExtension = function (n) { const x = ge.apply(this, arguments); if (x && /lose_context/i.test(n) && !x.__glm) { const gl = this, lc = x.loseContext; x.__glm = 1; x.loseContext = function () { lost(U(gl)); return lc.apply(this, arguments); }; } return x; };      // (a canvas taken off the page first: its 'lost' event never reaches the window)
    p.bindTexture = function (tg, t) { curTex[U(this)] = t; return bind.apply(this, arguments); };
    p.deleteTexture = function (t) { const e = t && T.get(t); if (e) { const c = per(e.ctx); if (!c.dead) { M.tex -= e.sum; c.tex -= e.sum; } M.nTex--; T.delete(t); M.live.delete(e); } return del.apply(this, arguments); };
    p.texImage2D = function (tg, lv, fmt) { if (lv === 0) { let w, h; if (arguments.length >= 8) { w = arguments[3]; h = arguments[4]; } else { const s = arguments[arguments.length - 1] || {}; w = s.videoWidth || s.naturalWidth || s.displayWidth || s.width; h = s.videoHeight || s.naturalHeight || s.displayHeight || s.height; }
      setTex(this, tg, (w * h * (BPP[fmt] || 4) * (tg === 3553 ? 1.33 : 1)) || 0, w, h, fmt); } return ti.apply(this, arguments); };
    if (cti) p.compressedTexImage2D = function (tg, lv, fmt, w, h) { if (w && h) setTex(this, tg + ':' + lv, BLK[fmt] ? block(fmt, w, h) : (arguments[6] && arguments[6].byteLength) || w * h, lv ? 0 : w, h, fmt); return cti.apply(this, arguments); };
    if (ts) p.texStorage2D = function (tg, lv, fmt, w, h) { let n = 0; if (BLK[fmt]) for (let i = 0; i < lv; i++) n += block(fmt, Math.max(1, w >> i), Math.max(1, h >> i)); else n = w * h * (BPP[fmt] || 4) * (lv > 1 ? 1.33 : 1);
      setTex(this, 'st', n * (tg === 34067 ? 6 : 1), w, h, fmt, lv); return ts.apply(this, arguments); };
    if (ts3) p.texStorage3D = function (tg, lv, fmt, w, h, d) { setTex(this, 'st', w * h * d * (BPP[fmt] || 4), w, h + 'x' + d, fmt, lv); return ts3.apply(this, arguments); };
    if (ti3) p.texImage3D = function (tg, lv, fmt, w, h, d) { if (lv === 0) setTex(this, tg, w * h * d * (BPP[fmt] || 4), w, h + 'x' + d, fmt); return ti3.apply(this, arguments); };
    p.bindBuffer = function (tg, b) { curBuf[U(this) + ':' + tg] = b; return bb.apply(this, arguments); };
    p.deleteBuffer = function (b) { const n = b && B.get(b); if (n !== undefined) { const c = per(U(this)); if (!c.dead) { M.buf -= n; c.buf -= n; } M.nBuf--; B.delete(b); } return db.apply(this, arguments); };
    p.bufferData = function (tg, d) { const b = curBuf[U(this) + ':' + tg]; if (b) { const c = per(U(this)), n = typeof d === 'number' ? d : (d && d.byteLength) || 0, was = B.get(b); if (!c.dead) { if (was === undefined) M.nBuf++; B.set(b, n); M.buf += n - (was || 0); c.buf += n - (was || 0); note(); } } return bd.apply(this, arguments); };
  }
})();
