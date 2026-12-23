// DRAW COUNTER for tests (added with page.addInitScript): every draw the page hands WebGL itself, and its triangles. (three's
// renderer.info is reset each render() and one frame does several, shadows and little pictures too: adding it up overcounts.)
//   __glc.start(); ...draw...; __glc.stop() -> { calls, tris, by: { map: [calls, tris], people, food, you, other, 'shadow map', ... } }
//   __glc.watch(RS): sorts them, by asking three what it's drawing (renderBufferDirect) and whether it's in the shadow pass
(() => {
  if (window.__glc) return;
  const M = window.__glc = { on: false, calls: 0, tris: 0, by: {}, kind: 'other', top: new Map() };
  const add = (mode, n, inst) => { if (!M.on) return; const t = (mode === 4 ? n / 3 : mode === 5 || mode === 6 ? Math.max(0, n - 2) : 0) * inst; M.calls++; M.tris += t; const b = M.by[M.kind] || (M.by[M.kind] = [0, 0]); b[0]++; b[1] += t;
    if (M.obj) { const k = M.kind + ' | ' + M.obj, e = M.top.get(k) || [0, 0]; e[0]++; e[1] += t; M.top.set(k, e); } };
  for (const P of [window.WebGL2RenderingContext, window.WebGLRenderingContext]) { if (!P) continue; const p = P.prototype, de = p.drawElements, da = p.drawArrays, dei = p.drawElementsInstanced, dai = p.drawArraysInstanced, dre = p.drawRangeElements;
    p.drawElements = function (m, n) { add(m, n, 1); return de.apply(this, arguments); }; p.drawArrays = function (m, f, n) { add(m, n, 1); return da.apply(this, arguments); };
    if (dre) p.drawRangeElements = function (m, s, e, n) { add(m, n, 1); return dre.apply(this, arguments); };
    if (dei) p.drawElementsInstanced = function (m, n, t, o, k) { add(m, n, k); return dei.apply(this, arguments); }; if (dai) p.drawArraysInstanced = function (m, f, n, k) { add(m, n, k); return dai.apply(this, arguments); }; }
  M.start = () => { M.calls = M.tris = 0; M.by = {}; M.top = new Map(); M.on = true; };
  M.stop = () => { M.on = false; return { calls: M.calls, tris: Math.round(M.tris), by: M.by, top: [...M.top].sort((a, b) => b[1][1] - a[1][1]).slice(0, 14), topCalls: [...M.top].sort((a, b) => b[1][0] - a[1][0]).slice(0, 14) }; };
  M.watch = (RS) => { const R = RS.renderer; if (R.__glc) return; R.__glc = true; let sh = false; const S = R.shadowMap, sr = S.render, rbd = R.renderBufferDirect;
    S.render = function () { sh = true; try { return sr.apply(this, arguments); } finally { sh = false; } };
    const what = (o) => { const people = new Set([...RS.bodySpace.chars()].map(c => c.rag && c.rag.group).filter(Boolean)), food = new Set((RS.items.items || []).map(i => i.obj).filter(Boolean));
      for (let x = o; x; x = x.parent) { if (people.has(x)) return 'people'; if (food.has(x) || /^food /.test(x.name || '')) return 'food'; if (x === RS.player.rig) return 'you'; } return 'map'; };
    const seen = new WeakMap(), name = (o) => { const l = []; for (let x = o; x && x.type !== 'Scene' && l.length < 4; x = x.parent) if (x.name) l.push(x.name); return (l.join('<') || o.type) + ' ' + ((o.geometry.index || o.geometry.attributes.position || { count: 0 }).count) + (o.isInstancedMesh ? 'x' + o.count : ''); };
    R.renderBufferDirect = function (cam, scene, geo, mat, o) { if (!M.on) return rbd.apply(this, arguments); let k = seen.get(o); if (!k) seen.set(o, k = what(o)); M.kind = sh ? 'shadow ' + k : k; M.obj = name(o); try { return rbd.apply(this, arguments); } finally { M.kind = 'other'; M.obj = ''; } }; };
})();
