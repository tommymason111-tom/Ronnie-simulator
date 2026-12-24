// DRAW COUNTER for tests (added with page.addInitScript): every draw the page hands WebGL itself, and its triangles. (three's
// renderer.info is reset each render() and one frame does several, shadows and little pictures too: adding it up overcounts.)
//   __glc.start(); ...draw...; __glc.stop() -> { calls, runs, tris, by: { map: [calls, tris], people, food, you, other, 'shadow map', ... } }
// calls: what the page asks for. runs: what the chip is asked for: one multi-draw (WEBGL_multi_draw) is one call and as many runs as
// it has pieces (Safari's WebKit runs it as a loop of ordinary draws), every piece's triangles counted. Without one the two are the same
//   __glc.watch(RS): sorts them, by asking three what it's drawing (renderBufferDirect) and whether it's in the shadow pass
(() => {
  if (window.__glc) return;
  const M = window.__glc = { on: false, calls: 0, runs: 0, tris: 0, by: {}, kind: 'other', top: new Map() };
  const add = (mode, n, inst, runs = 1) => { if (!M.on) return; const t = (mode === 4 ? n / 3 : mode === 5 || mode === 6 ? Math.max(0, n - 2) : 0) * inst; M.calls++; M.runs += runs; M.tris += t; const b = M.by[M.kind] || (M.by[M.kind] = [0, 0]); b[0]++; b[1] += t;
    if (M.obj) { const k = M.kind + ' | ' + M.obj, e = M.top.get(k) || [0, 0]; e[0]++; e[1] += t; M.top.set(k, e); } };
  for (const P of [window.WebGL2RenderingContext, window.WebGLRenderingContext]) { if (!P) continue; const p = P.prototype, de = p.drawElements, da = p.drawArrays, dei = p.drawElementsInstanced, dai = p.drawArraysInstanced, dre = p.drawRangeElements;
    p.drawElements = function (m, n) { add(m, n, 1); return de.apply(this, arguments); }; p.drawArrays = function (m, f, n) { add(m, n, 1); return da.apply(this, arguments); };
    if (dre) p.drawRangeElements = function (m, s, e, n) { add(m, n, 1); return dre.apply(this, arguments); };
    if (dei) p.drawElementsInstanced = function (m, n, t, o, k) { add(m, n, k); return dei.apply(this, arguments); }; if (dai) p.drawArraysInstanced = function (m, f, n, k) { add(m, n, k); return dai.apply(this, arguments); };
    // (a multi-draw's pieces: their corners added up for its triangles. Strips and fans aren't, nothing here draws one that way: said, not guessed)
    const ge = p.getExtension, sum = (l, o, n) => { let t = 0; for (let i = 0; i < n; i++) t += l[o + i]; return t; }, multi = (m, c, n) => { if (m !== 4) throw new Error('glcount: a multi-draw that is not triangles'); add(m, c, 1, n); };
    p.getExtension = function (k) { const x = ge.apply(this, arguments); if (!x || !/^WEBGL_multi_draw$/i.test(k) || x.__glc) return x; x.__glc = true;
      const e = x.multiDrawElementsWEBGL, a = x.multiDrawArraysWEBGL, ei = x.multiDrawElementsInstancedWEBGL, ai = x.multiDrawArraysInstancedWEBGL, each = (c, co, k, ko, n) => { let t = 0; for (let i = 0; i < n; i++) t += c[co + i] * k[ko + i]; return t; };
      x.multiDrawElementsWEBGL = function (m, c, co, t, o, oo, n) { multi(m, sum(c, co, n), n); return e.apply(x, arguments); }; x.multiDrawArraysWEBGL = function (m, f, fo, c, co, n) { multi(m, sum(c, co, n), n); return a.apply(x, arguments); };
      x.multiDrawElementsInstancedWEBGL = function (m, c, co, t, o, oo, k, ko, n) { multi(m, each(c, co, k, ko, n), n); return ei.apply(x, arguments); }; x.multiDrawArraysInstancedWEBGL = function (m, f, fo, c, co, k, ko, n) { multi(m, each(c, co, k, ko, n), n); return ai.apply(x, arguments); }; return x; }; }
  M.start = () => { M.calls = M.runs = M.tris = 0; M.by = {}; M.top = new Map(); M.on = true; };
  M.stop = () => { M.on = false; return { calls: M.calls, runs: M.runs, tris: Math.round(M.tris), by: M.by, top: [...M.top].sort((a, b) => b[1][1] - a[1][1]).slice(0, 14), topCalls: [...M.top].sort((a, b) => b[1][0] - a[1][0]).slice(0, 14) }; };
  M.watch = (RS) => { const R = RS.renderer; if (R.__glc) return; R.__glc = true; let sh = false; const S = R.shadowMap, sr = S.render, rbd = R.renderBufferDirect;
    S.render = function () { sh = true; try { return sr.apply(this, arguments); } finally { sh = false; } };
    const what = (o) => { const people = new Set([...RS.bodySpace.chars()].map(c => c.rag && c.rag.group).filter(Boolean)), food = new Set((RS.items.items || []).map(i => i.obj).filter(Boolean));
      for (let x = o; x; x = x.parent) { if (people.has(x)) return 'people'; if (food.has(x) || /^food /.test(x.name || '')) return 'food'; if (x === RS.player.rig) return 'you'; } return 'map'; };
    const seen = new WeakMap(), name = (o) => { const l = []; for (let x = o; x && x.type !== 'Scene' && l.length < 4; x = x.parent) if (x.name) l.push(x.name); return (l.join('<') || o.type) + ' ' + ((o.geometry.index || o.geometry.attributes.position || { count: 0 }).count) + (o.isInstancedMesh ? 'x' + o.count : ''); };
    R.renderBufferDirect = function (cam, scene, geo, mat, o) { if (!M.on) return rbd.apply(this, arguments); let k = seen.get(o); if (!k) seen.set(o, k = what(o)); M.kind = sh ? 'shadow ' + k : k; M.obj = name(o); try { return rbd.apply(this, arguments); } finally { M.kind = 'other'; M.obj = ''; } }; };
})();
