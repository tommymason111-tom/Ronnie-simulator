// CI diagnostics only (scratch branch): what the page asks of the graphics while each hostile message is handled. Bytes
// sent to the GL per message type, big 2D canvases, big draws, and any GL or 2D call that blocked over 1s
(() => {
  const B = window.__big = { list: [], byMsg: {}, canv: [], slow: [], draws: 0, n: 0 };
  const stack = () => (new Error().stack || '').split('\n').slice(3, 9).map(s => s.trim().replace(/https?:\/\/game\.local\//, '').replace(/https:\/\/cdn\.jsdelivr\.net\/npm\/three@0\.170\.0\/build\//, '').replace(/\?v=[0-9.]+/, '').replace(/^at /, '').slice(0, 80)).join(' < ');
  const key = () => (window.__curMsg || '-').split('.')[0];
  const add = (bytes) => { const k = key(), o = B.byMsg[k] || (B.byMsg[k] = { b: 0, n: 0 }); o.b += bytes; o.n++; };
  const log = (arr, o) => { o.msg = window.__curMsg || ''; o.at = Math.round(performance.now()); o.st = stack(); arr.push(o); if (arr.length > 60) arr.shift(); };
  const timed = (P, name, check) => { const f = P[name]; if (!f) return; P[name] = function (...a) { if (check) try { check.apply(this, a); } catch (e) {} const t = performance.now(), r = f.apply(this, a), d = performance.now() - t;
      if (d > 1000) log(B.slow, { f: name, ms: Math.round(d) }); return r; }; };
  const dims = (a) => { if (a.length >= 8 && typeof a[3] === 'number') return [a[3], a[4]]; const s = a[a.length - 1]; return s ? [s.width || s.videoWidth || s.codedWidth || 0, s.height || s.videoHeight || s.codedHeight || 0] : [0, 0]; };
  for (const P of [WebGL2RenderingContext.prototype, WebGLRenderingContext.prototype]) {
    timed(P, 'texImage2D', function (...a) { const [w, h] = dims(a); B.n++; add(w * h * 4); if (w * h > 2e6) log(B.list, { k: 'texImage2D', w, h }); });
    timed(P, 'texSubImage2D', function (...a) { const s = a[a.length - 1]; const w = a.length >= 9 ? a[4] : (s && (s.width || s.videoWidth)) || 0, h = a.length >= 9 ? a[5] : (s && (s.height || s.videoHeight)) || 0; add(w * h * 4); if (w * h > 2e6) log(B.list, { k: 'texSubImage2D', w, h }); });
    timed(P, 'texStorage2D', function (t, l, f, w, h) { B.n++; add(w * h * 4 * 1.33); if (w * h > 2e6) log(B.list, { k: 'texStorage2D', w, h, l }); });
    timed(P, 'texImage3D', function (t, l, f, w, h, d) { B.n++; add(w * h * d * 4); if (w * h * d > 2e6) log(B.list, { k: 'texImage3D', w, h, d }); });
    timed(P, 'texStorage3D', function (t, l, f, w, h, d) { B.n++; add(w * h * d * 4); if (w * h * d > 2e6) log(B.list, { k: 'texStorage3D', w, h, d }); });
    timed(P, 'bufferData', function (t, d) { const n = typeof d === 'number' ? d : (d && d.byteLength) || 0; B.n++; add(n); if (n > 8e6) log(B.list, { k: 'bufferData', bytes: n }); });
    timed(P, 'bufferSubData', function (t, o, d) { const n = (d && d.byteLength) || 0; add(n); if (n > 8e6) log(B.list, { k: 'bufferSubData', bytes: n }); });
    timed(P, 'renderbufferStorage', function (t, f, w, h) { B.n++; add(w * h * 4); if (w * h > 2e6) log(B.list, { k: 'renderbuffer', w, h }); });
    timed(P, 'renderbufferStorageMultisample', function (t, s, f, w, h) { B.n++; add(w * h * 4 * s); if (w * h * s > 2e6) log(B.list, { k: 'renderbufferMS', w, h, s }); });
    timed(P, 'copyTexImage2D', function (t, l, f, x, y, w, h) { B.n++; add(w * h * 4); log(B.list, { k: 'copyTexImage2D', w, h }); });
    const big = (k, c, i) => { B.draws++; const m = key(), o = B.byMsg[m] || (B.byMsg[m] = { b: 0, n: 0 }); o.v = (o.v || 0) + c * (i || 1); o.d = (o.d || 0) + 1; if (c > 1e6 || c * (i || 1) > 3e6) log(B.list, { k, c, i }); };
    timed(P, 'drawArrays', function (m, f, c) { big('drawArrays', c); });
    timed(P, 'drawElements', function (m, c) { big('drawElements', c); });
    timed(P, 'drawArraysInstanced', function (m, f, c, i) { big('drawArraysInstanced', c, i); });
    timed(P, 'drawElementsInstanced', function (m, c, t, o, i) { big('drawElementsInstanced', c, i); });
    timed(P, 'drawRangeElements', function (m, s, e, c) { big('drawRangeElements', c); });
    for (const f of ['getProgramParameter', 'getShaderParameter', 'getError', 'readPixels', 'finish', 'flush', 'clear', 'blitFramebuffer', 'generateMipmap', 'linkProgram', 'compileShader', 'getParameter', 'clientWaitSync', 'getSyncParameter', 'getBufferSubData']) timed(P, f);
  }
  // 2D canvases: their size (each one is a picture in the graphics process once drawn), and slow drawing
  for (const dim of ['width', 'height']) { const d = Object.getOwnPropertyDescriptor(HTMLCanvasElement.prototype, dim);
    Object.defineProperty(HTMLCanvasElement.prototype, dim, { configurable: true, get: d.get, set(v) { d.set.call(this, v); const w = this.width, h = this.height; if (w * h > 4e6 || w > 8192 || h > 8192) log(B.canv, { w, h }); } }); }
  const C2 = CanvasRenderingContext2D.prototype;
  for (const f of ['fillText', 'strokeText', 'measureText', 'drawImage', 'fillRect', 'clearRect', 'getImageData', 'putImageData', 'fill', 'stroke', 'createPattern']) timed(C2, f);
  if (window.OffscreenCanvas) { const O = window.OffscreenCanvas; window.OffscreenCanvas = function (w, h) { if (w * h > 4e6 || w > 8192 || h > 8192) log(B.canv, { off: 1, w, h }); return new O(w, h); }; window.OffscreenCanvas.prototype = O.prototype; }
})();
// round 5: after the main fuzz (window.__fdOn), each program's FIRST draw is followed by gl.finish() and logged before and
// after, so the draw the graphics process got stuck on is the last 'start' with no 'done'
(() => {
  const seen = new WeakSet(); let cur = null;
  const desc = (gl, p) => { let name = '?', key = '', fs = 0, vs = 0;
    try { const ps = (window.RS && RS.renderer && RS.renderer.info.programs) || []; const e = ps.find(x => x.program === p); if (e) { name = e.name + '/' + e.type; key = String(e.cacheKey || '').slice(0, 160); } } catch (er) {}
    try { for (const s of gl.getAttachedShaders(p) || []) { const n = (gl.getShaderSource(s) || '').length; if (gl.getShaderParameter(s, gl.SHADER_TYPE) === gl.FRAGMENT_SHADER) fs = n; else vs = n; } } catch (er) {}
    return name + ' vs' + vs + ' fs' + fs + ' key ' + key; };
  for (const P of [WebGL2RenderingContext.prototype]) {
    const up = P.useProgram; P.useProgram = function (p) { cur = p; return up.call(this, p); };
    for (const f of ['drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced', 'drawRangeElements']) { const o = P[f]; P[f] = function (...a) {
      if (!window.__fdOn || !cur || seen.has(cur)) return o.apply(this, a);
      seen.add(cur); const d = desc(this, cur), t = performance.now(); console.log('DIAG FIRSTDRAW start ' + new Date().toISOString().slice(11, 23) + ' ' + f + ' n' + a[2] + ' ' + d);
      const r = o.apply(this, a); this.finish(); console.log('DIAG FIRSTDRAW done ' + new Date().toISOString().slice(11, 23) + ' ' + Math.round(performance.now() - t) + 'ms ' + d.slice(0, 60)); return r; }; }
  }
})();
