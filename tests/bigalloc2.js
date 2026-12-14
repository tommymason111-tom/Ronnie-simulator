// CI diagnostics: big WebGL allocations, every program linked (its size and light counts), and any GL call that blocked over 0.5s
(() => {
  const B = window.__big = { list: [], max: 0, maxAt: '', n: 0, progs: 0, slow: [], linked: [] };
  const stack = () => (new Error().stack || '').split('\n').slice(3, 9).map(s => s.trim().replace(/https?:\/\/game\.local\//, '').replace(/^at /, '').slice(0, 80)).join(' < ');
  const note = (kind, bytes, extra) => { B.n++; if (bytes > B.max) { B.max = bytes; B.maxAt = kind + ' ' + extra; }
    if (bytes > 24e6) B.list.push({ kind, mb: Math.round(bytes / 1e6), extra, at: Math.round(performance.now()), step: window.__crashStep || '', st: stack() }); };
  const P = WebGL2RenderingContext.prototype;
  const dims = (a) => { if (a.length >= 8 && typeof a[3] === 'number') return [a[3], a[4], a[1]]; const s = a[a.length - 1]; return s ? [s.width || s.videoWidth || 0, s.height || s.videoHeight || 0, a[1]] : [0, 0, a[1]]; };
  const ti = P.texImage2D; P.texImage2D = function (...a) { const [w, h, lv] = dims(a); if (!lv) note('texImage2D', w * h * 4, w + 'x' + h); return ti.apply(this, a); };
  const ts = P.texStorage2D; P.texStorage2D = function (t, levels, f, w, h) { note('texStorage2D', w * h * 4, w + 'x' + h); return ts.apply(this, arguments); };
  const bd = P.bufferData; P.bufferData = function (t, d, u) { const n = typeof d === 'number' ? d : (d && d.byteLength) || 0; note('bufferData', n, String(n)); return bd.apply(this, arguments); };
  const rs = P.renderbufferStorage; P.renderbufferStorage = function (t, f, w, h) { note('renderbuffer', w * h * 4, w + 'x' + h); return rs.apply(this, arguments); };
  const rm = P.renderbufferStorageMultisample; P.renderbufferStorageMultisample = function (t, s, f, w, h) { note('renderbufferMS', w * h * 4 * s, w + 'x' + h + ' x' + s); return rm.apply(this, arguments); };
  const INFO = new WeakMap();
  const lk = P.linkProgram; P.linkProgram = function (prog) { B.progs++;
    try { const sh = this.getAttachedShaders(prog) || []; let vs = 0, fs = 0, defs = ''; for (const s of sh) { const src = this.getShaderSource(s) || ''; if (this.getShaderParameter(s, this.SHADER_TYPE) === this.VERTEX_SHADER) vs = src.length; else { fs = src.length; defs = (src.match(/#define (NUM_[A-Z_]+ [0-9]+|SHADER_TYPE [A-Za-z]+|SHADER_NAME [^\n]+)/g) || []).filter(d => !/ 0$/.test(d)).join(',').replace(/#define /g, ''); } }
      INFO.set(prog, { vs, fs, defs: defs.slice(0, 300), at: Math.round(performance.now()), step: window.__crashStep || '' }); if (fs > 60000 || /NUM_POINT_LIGHTS ([5-9]|\d\d)|NUM_SPOT_LIGHTS ([5-9]|\d\d)/.test(defs)) B.linked.push(INFO.get(prog)); } catch (e) {}
    return lk.apply(this, arguments); };
  for (const f of ['getProgramParameter', 'getShaderParameter', 'getError', 'readPixels', 'finish', 'getProgramInfoLog']) { const o = P[f]; P[f] = function (...a) { const t = performance.now(), r = o.apply(this, a), d = performance.now() - t;
    if (d > 500) B.slow.push({ f, ms: Math.round(d), at: Math.round(t), step: window.__crashStep || '', prog: a[0] && INFO.get(a[0]) || null, st: stack() }); return r; }; }
})();
