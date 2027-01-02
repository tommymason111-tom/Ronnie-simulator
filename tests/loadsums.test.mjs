// THE QUICKER SUMS BEHIND A PLACE'S LOADING GIVE THE SAME ANSWERS as the plain ones they took over from (2.31.477): the box and
// sphere round a shape (js/fastbounds.js, against three.js's own way, written out here), the walking grid (js/nav.js, every
// cell against every blocker), a part's surface tag (js/levels/surface.js) and a level's pieces put away small (js/levels/crate.js). To the last bit. No drawing: a few seconds.
import { launch, newPage, checker } from './lib/game.mjs';

export default async function () {
  const C = checker('loadsums'), b = await launch();
  try {
    const p = await newPage(b, { width: 390, height: 844, mobile: true });
    await p.route(/js\/main\.js/, r => r.fulfill({ body: '', contentType: 'application/javascript' }));
    await p.goto('http://game.local/index.html', { waitUntil: 'commit' }); await p.waitForFunction(() => document.querySelector('script[type=importmap]'));
    const r = await p.evaluate(async () => {
      const T = await import('three'); await import('./js/fastbounds.js'); const { NavGrid } = await import('./js/nav.js'), { tag } = await import('./js/levels/surface.js');
      let s = 5; const R = () => (s = (s * 16807) % 2147483647) / 2147483647, out = { box: 0, sphere: 0, nav: 0, cells: 0, free: 0, tag: 0, odd: 0 };
      const geo = (n, k) => { const g = new T.BufferGeometry(), a = new Float32Array(n * 3); for (let i = 0; i < a.length; i++) a[i] = (R() - 0.5) * k; g.setAttribute('position', new T.BufferAttribute(a, 3)); return g; };
      for (let q = 0; q < 300; q++) { const g = geo(1 + Math.floor(R() * 200), 10 ** (Math.floor(R() * 6) - 3)), pos = g.attributes.position, box = new T.Box3().setFromBufferAttribute(pos), c = box.getCenter(new T.Vector3()), v = new T.Vector3(); let m = 0; for (let i = 0; i < pos.count; i++) m = Math.max(m, c.distanceToSquared(v.fromBufferAttribute(pos, i)));
        g.computeBoundingBox(); g.computeBoundingSphere(); if (!g.boundingBox.equals(box)) out.box++; if (!g.boundingSphere.center.equals(c) || g.boundingSphere.radius !== Math.sqrt(m)) out.sphere++; }
      // (the ones left to three.js: morphs, points sharing one list)
      { const g = geo(9, 1); g.morphAttributes.position = [new T.BufferAttribute(new Float32Array(27).fill(9), 3)]; g.computeBoundingBox(); if (g.boundingBox.max.x !== 9) out.odd++;
        const I = new T.InterleavedBuffer(new Float32Array([1, 2, 3, 99, 4, 5, 6, 99]), 4), h = new T.BufferGeometry(); h.setAttribute('position', new T.InterleavedBufferAttribute(I, 3, 0)); h.computeBoundingBox(); if (h.boundingBox.max.x !== 4 || h.boundingBox.min.z !== 3) out.odd++; }
      for (let q = 0; q < 60; q++) { const B = { x0: -R() * 20, x1: R() * 20 + 1, z0: -R() * 20, z1: R() * 20 + 1 }, cell = 0.3, pad = 0.28, blockers = Array.from({ length: 60 }, () => { const x = (R() - 0.5) * 50, z = (R() - 0.5) * 50; return { x0: x, x1: x + R() * 4, z0: z, z1: z + R() * 4, ...(R() < 0.2 ? { pad: 0.05 } : {}) }; });
        // (some lying exactly on the grid's lines, where a cell's in or out by a hair)
        for (let i = 0; i < 10; i++) { const x = B.x0 + (Math.floor(R() * 60) + 0.5) * cell + pad, z = B.z0 + (Math.floor(R() * 60) + 0.5) * cell - pad; blockers.push({ x0: x, x1: x + 0.6, z0: z - 0.6, z1: z }); }
        const n = new NavGrid({ bounds: B, blockers }); let k = 0;
        for (let j = 0; j < n.nz; j++) for (let i = 0; i < n.nx; i++, k++) { const x = B.x0 + (i + 0.5) * cell, z = B.z0 + (j + 0.5) * cell; let ok = x > B.x0 + pad && x < B.x1 - pad && z > B.z0 + pad && z < B.z1 - pad;
          if (ok) for (const w of blockers) { const u = w.pad ?? pad; if (x > w.x0 - u && x < w.x1 + u && z > w.z0 - u && z < w.z1 + u) { ok = false; break; } }
          out.cells++; if (ok) out.free++; if (n.free[k] !== (ok ? 1 : 0)) out.nav++; } }
      for (let q = 0; q < 100; q++) { const g = geo(3 + Math.floor(R() * 40), 1), kind = Math.floor(R() * 8), gl = R(), d = new T.Vector3(R() - 0.5, R(), R() - 0.5).normalize(); tag(g, kind, gl, d);
        const u = (v) => Math.round(Math.max(-1, Math.min(1, v)) * 127), w = d.clone().normalize(), want = [u(kind / 8), u(gl), u(w.x), u(w.z)], a = g.attributes.surf.array; for (let i = 0; i < a.length; i++) if (a[i] !== want[i & 3]) { out.tag++; break; } }
      // SHAPES MADE, MOVED AND LIT WITHOUT THE WASTE (js/fastbounds.js, js/geo.js part and solidPieces, js/levels/roundbox.js) against three.js's own ways of
      // doing it, to the last bit: a point at a time through Vector3, its RoundedBoxGeometry, its toNonIndexed; and places found by their text
      Object.assign(out, { moved: 0, lit: 0, parts: 0, round: 0, places: 0, pieces: 0 });
      { const { RoundedBoxGeometry: Theirs } = await import('three/addons/geometries/RoundedBoxGeometry.js'), { RoundedBoxGeometry: Ours } = await import('./js/levels/roundbox.js'), { part, weld, solidPieces, merge } = await import('./js/geo.js');
        const same = (a, b) => a.length === b.length && !a.some((x, i) => !Object.is(x, b[i])), v = new T.Vector3(), w = new T.Vector3(), u = new T.Vector3();
        const byHand = (a, f) => { const o = new Float32Array(a.count * 3); for (let i = 0; i < a.count; i++) f(v.fromBufferAttribute(a, i)).toArray(o, i * 3); return o; };
        const shape = (q) => q % 5 === 0 ? new T.BoxGeometry(R(), R(), R()) : q % 5 === 1 ? new T.SphereGeometry(R(), 4 + Math.floor(R() * 9), 5) : q % 5 === 2 ? new T.CylinderGeometry(R(), R(), R(), 9) : q % 5 === 3 ? new T.IcosahedronGeometry(R(), 1) : new T.PlaneGeometry(R(), R(), 3, 2);
        for (let q = 0; q < 60; q++) { const at = [(R() - 0.5) * 9, R() * 3, (R() - 0.5) * 9], rot = [R() * 6, R() * 6, R() * 6], scl = [R() * 2, R(), q % 7 ? 1 : -1], M = new T.Matrix4().compose(new T.Vector3(...at), new T.Quaternion().setFromEuler(new T.Euler(...rot)), new T.Vector3(...scl)), Nm = new T.Matrix3().getNormalMatrix(M);
          const g = shape(q), m = g.clone(), P1 = byHand(g.attributes.position, x => x.applyMatrix4(M)), N1 = byHand(g.attributes.normal, x => x.applyNormalMatrix(Nm)); m.applyMatrix4(M); if (!same(m.attributes.position.array, P1) || !same(m.attributes.normal.array, N1)) out.moved++;
          const o = g.index ? g.toNonIndexed() : g.clone(), col = new T.Color(0x3a7a5c), h = part(g.clone(), 0x3a7a5c, at, rot, scl); o.applyMatrix4(M); if (Object.keys(h.attributes).join() !== 'position,normal,color' || !same(h.attributes.position.array, o.attributes.position.array) || !same(h.attributes.normal.array, o.attributes.normal.array) || h.attributes.color.array.some((x, i) => x !== Math.fround(col.toArray()[i % 3])) || h.groups.length !== o.groups.length) out.parts++;
          const l = q % 2 ? m : o, F = new Float32Array(l.attributes.position.count * 3), ix = l.index, A = l.attributes.position; for (let t = 0; t < (ix ? ix.count : A.count); t += 3) { const id = [0, 1, 2].map(k => ix ? ix.getX(t + k) : t + k), [a, b, c] = id.map(i => new T.Vector3().fromBufferAttribute(A, i)); u.subVectors(c, b).cross(w.subVectors(a, b)); for (const i of id) for (let k = 0; k < 3; k++) F[i * 3 + k] += u.getComponent(k); }
          l.computeVertexNormals(); if (!same(l.attributes.normal.array, byHand(new T.BufferAttribute(F, 3), x => x.normalize()))) out.lit++;
          const W = [R() + 0.02, R() + 0.02, R() + 0.02, 1 + q % 3, R() * 0.2], x = new Theirs(...W), y = new Ours(...W); if (Object.keys(y.attributes).join() !== Object.keys(x.attributes).join() || y.index || ['position', 'normal', 'uv'].some(k => !same(x.attributes[k].array, y.attributes[k].array)) || JSON.stringify(x.groups) !== JSON.stringify(y.groups)) out.round++;
          const B = o.attributes.position, seen = new Map(), one = weld(B.array, B.count, 1e4).one; for (let i = 0; i < B.count; i++) { const k = [0, 1, 2].map(c => Math.round(B.array[i * 3 + c] * 1e4) + 0).join(); if (!seen.has(k)) seen.set(k, seen.size); if (one[i] !== seen.get(k)) { out.places++; break; } } }
        // (a shape of three pieces: a ball, an open tube, a box inside-out)
        const inside = part(new T.BoxGeometry(1, 1, 1), 1, [6, 0, 0]); { const a = inside.attributes.position.array; for (let i = 0; i < a.length; i += 9) for (let k = 0; k < 3; k++) [a[i + k], a[i + 6 + k]] = [a[i + 6 + k], a[i + k]]; }
        const three = solidPieces(merge([part(new T.IcosahedronGeometry(1, 1), 1), part(new T.CylinderGeometry(1, 1, 1, 8, 1, true), 1, [3, 0, 0]), inside])), L = [...three.pieces.values()]; out.pieces = L.map(c => `${c.tris.length}${c.open ? 'open' : ''}${c.solid ? 'solid' : ''}${c.v < 0 ? 'in' : ''}`).join(); if (Math.abs(L[2].v / 6 + 1) > 1e-6) out.pieces += ' ' + L[2].v; }
      // A LEVEL'S PIECES PUT AWAY SMALL (js/levels/crate.js), laid out in patches and made ready for the chip, against every corner
      // written out and merged: the same shape to the last bit. (Little pieces and big, one colour or many, tagged or not, repeats or none, -0)
      const { putAway, layOut, boxOf, putAwayDone } = await import('./js/levels/crate.js'), { CORE } = await import('./js/crew.js'), { mergeGeometries } = await import('three/addons/utils/BufferGeometryUtils.js'), { part } = await import('./js/geo.js');
      Object.assign(out, { patches: 0, whole: 0, patch: 0, bounds: 0, sum: 0, shared: 0 });
      const boxes = Float64Array.from({ length: 240 }, (_, i) => { const a = Math.floor(i / 6), v = ((a * 7919 + (i % 3) * 104729) % 600) / 100 - 3; return v + (i % 6 > 2 ? 0.5 : 0); }), B = CORE.baker({ boxes, lamps: Float64Array.from([0, 2, 0, 1, 4.5, 2, 2, 1, 0.7, 3]), inside: { rounds: [[0, 0, 2.5]] } });
      const bytes = (a) => new Uint8Array(a.buffer, a.byteOffset, a.byteLength), eq = (a, b) => { if (!a || !b) return !a && !b; if (a.constructor !== b.constructor || a.length !== b.length) return false; const x = bytes(a), y = bytes(b); for (let i = 0; i < x.length; i++) if (x[i] !== y[i]) return false; return true; };
      for (let q = 0; q < 60; q++) { const loose = q % 6 === 5, light = q % 4 !== 3, list = Array.from({ length: 1 + Math.floor(R() * 40) }, (_, i) => { const at = [(R() - 0.5) * 6, R() * 2, (R() - 0.5) * 6], s = 0.02 + R(), big = q === 7 && i === 0;
          const h = loose && geo(30, 1); if (h) h.computeVertexNormals(); const g = loose ? part(h, 0x808080, at) : part(big ? new T.PlaneGeometry(30, 30, 300, 300) : R() < 0.5 ? new T.BoxGeometry(s, R(), s) : new T.SphereGeometry(s, 3 + Math.floor(R() * 12), 3 + Math.floor(R() * 9)), Math.floor(R() * 0xffffff), at, [R(), R(), 0]);
          if (R() < 0.2) { const c = g.attributes.color.array; for (let v = 0; v < c.length; v += 9) c[v] = Math.round(R() * 3) / 3; } if (R() < 0.2) { const c = g.attributes.position.array; for (let v = 0; v < c.length; v += 3) if (Math.abs(c[v]) < 0.2) c[v] = R() < 0.5 ? 0 : -0; } if (q % 3 && R() < 0.7) tag(g, 1 + Math.floor(R() * 6)); return g; });
        const any = list.some(g => g.attributes.surf), full = mergeGeometries(list.map(g => { const h = g.clone(); if (any && !h.attributes.surf) h.setAttribute('surf', new T.BufferAttribute(new Int8Array(h.attributes.position.count * 4), 4, true)); return h; }), false); full.computeBoundingSphere(); full.computeBoundingBox();
        const F = full.attributes, wantBox = list.map(g => (g.computeBoundingBox(), g.boundingBox.clone())), counts = list.map(g => g.attributes.position.count); B.ao(F.position.array, F.normal.array, F.color.array, counts); const L = light ? B.light(F.position.array, F.normal.array) : null; if (L) B.lit(F.color.array, L.LA, 1.1);
        const A = Object.keys(F).map(k => ({ k, v: F[k].array, s: F[k].itemSize })), index = CORE.pack(A, true);
        const put = list.map(putAway), box = new T.Box3(); put.forEach((p, i) => { if (!boxOf(p, box).equals(wantBox[i])) out.bounds++; }); const { g, surf, m } = layOut(put), l = B.start(m, light), S = B.seal(m, l && l.LA, 1.1);
        out.patches++; if (!index) out.whole++; else out.shared++; if (!!surf !== any || !g.boundingSphere.equals(full.boundingSphere) || !g.boundingBox.equals(full.boundingBox)) out.bounds++; if (L && (l.sum !== L.sum || l.cnt !== L.cnt)) out.sum++;
        if (!eq(S.index, index) || S.A.length !== A.length || A.some((a, i) => a.k !== S.A[i].k || !eq(a.v, S.A[i].v))) out.patch++; }
      putAwayDone();
      return out; });
    // THE ROOM'S MESSAGES HELD WHILE A PLACE IS MADE (js/net.js hold / release): heard once, in order, with what comes in meanwhile
    // after them; one that throws costs only itself (it left a guest deaf to the room for good); held again part-way: none lost
    const n = await p.evaluate(async () => { const { Net } = await import('./js/net.js'), wait = (t) => new Promise(q => setTimeout(q, t)), out = {}; const quiet = (e) => { if (/bad one/.test(e.message)) { out.told = (out.told || 0) + 1; e.preventDefault(); e.stopImmediatePropagation(); } }; window.addEventListener('error', quiet, true);
      const make = (f) => { const n = new Net(), got = []; n.handle = (m) => { got.push(m.k); if (f) f(m, n); }; return [n, got, (k) => n.recv(JSON.stringify({ t: 'x', k }))]; };
      { const [n, got, say] = make((m, n) => { if (m.k === 2) throw new Error('bad one'); if (m.k === 3) n.recv('{"t":"x","k":9}'); }); say(0); n.hold(); for (let k = 1; k <= 5; k++) say(k); out.kept = got.join(); n.release(); say(6); await wait(60); say(7); out.order = got.join(); }
      { const [n, got, say] = make((m, n) => { if (m.k === 2) n.hold(); }); n.hold(); for (let k = 1; k <= 4; k++) say(k); n.release(); await wait(60); say(5); out.again = got.join(); n.release(); await wait(60); out.all = got.join(); }
      window.removeEventListener('error', quiet, true); return out; });
    // A GAME LEFT WHILE SOMETHING WAITS ITS TURN (js/lifetime.js clears a game's timers when it ends): the wait still ends. It
    // didn't, now and then: the shader queue stood still for good, and every later game on the page was held in memory
    const left = await p.evaluate(async () => { const { breath } = await import('./js/breath.js'), { settled, drawInTurns, FRAMES } = await import('./js/drawturns.js'), THREE = await import('three');
      const gl = { SYNC_GPU_COMMANDS_COMPLETE: 1, TIMEOUT_EXPIRED: 2, fenceSync: () => 1, flush() {}, deleteSync() {}, clientWaitSync: () => 0 }, rend = { getContext: () => gl, getRenderTarget: () => null, setRenderTarget() {}, setScissorTest() {}, setScissor() {}, setViewport() {}, getViewport: v => v, render() {}, shadowMap: {} };
      const sc = new THREE.Scene(); sc.add(new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshBasicMaterial()));
      window.__life.begin(); FRAMES.on = true;
      const P = { 'a turn (breath.js)': Promise.all(Array.from({ length: 9 }, () => breath())), 'the chip catching up (drawturns.js settled)': settled(rend), 'a turn before a frame (drawturns.js FRAMES)': drawInTurns(rend, sc, new THREE.PerspectiveCamera(), { dot: true }) };
      await new Promise(q => { const c = new MessageChannel(); c.port1.onmessage = q; c.port2.postMessage(0); }); window.__life.end();
      const stuck = []; for (const k in P) if (!await Promise.race([P[k].then(() => true, () => true), new Promise(q => setTimeout(q, 1500, false))])) stuck.push(k); FRAMES.on = false; FRAMES.q.length = 0; return stuck; });
    C.ok(!left.length, `left waiting for ever by a game that ended: ${left.join(', ')} (lifetime.js PERSIST)`);
    // (and what's made once for the whole visit, in turns of its own: none of those turns is a timer of the game's. Your first-person arms' skin was: a game left in its first seconds cleared it, no later
    // game on the page ever got its arms, and each was held in memory for 20 s waiting for them; the rebuilt guns' pictures the same, 2.31.550)
    const owed = await p.evaluate(async () => { const { skinPictures } = await import('./js/armskin.js'), { packReady } = await import('./js/weapons/baked.js'), bad = [], live = () => window.__life.stats().live.timers, turn = () => new Promise(q => { const c = new MessageChannel(); c.port1.onmessage = q; c.port2.postMessage(0); });
      const as = (file) => () => new Function(`return new Promise(r => setTimeout(r, 30));\n//# sourceURL=${location.origin}/js/${file}.js`)();      // (a wait, as if that file had asked for it)
      // (the timers of that file's that were taken for the game's. The page's own others, the menus' say, go on meanwhile)
      const taken = async (file, f) => { let n = 0, on = true; const real = window.setTimeout; window.__life.begin(); window.setTimeout = function () { const was = live(), id = real.apply(window, arguments); if (live() > was && new Error().stack.includes(`/js/${file}.js`)) n++; return id; };
        try { const t0 = performance.now(); f().then(() => { on = false; }, () => { on = false; }); while (on && performance.now() - t0 < 20000) await turn(); } finally { window.setTimeout = real; window.__life.end(); } return on ? 'never done' : n; };
      if (await taken('main', as('main')) !== 1) bad.push('(this check sees nothing)');
      for (const [file, f] of [['armskin', skinPictures], ['weapons/baked', () => packReady('monstor', 1)], ['astc', as('astc')], ['camos', as('camos')]]) { const n = await taken(file, f); if (n) bad.push(`${file}.js (${n})`); } return bad; });
    C.ok(!owed.length, `made once for the whole visit, and waiting on timers that go with the game: ${owed.join(', ')} (lifetime.js PERSIST)`);
    console.log('  ' + JSON.stringify(r) + ' ' + JSON.stringify(n));
    C.ok(n.kept === '0' && n.order.replace(/,9/, '') === '0,1,2,3,4,5,6,7' && n.told === 1, `held messages: heard ${n.order} (0 to 7 in order, and 9 once), ${n.told} error(s) reported (1)`);
    C.ok(n.again === '1,2' && n.all === '1,2,3,4,5', `held again part-way: ${n.again}, then ${n.all}`);
    C.ok(!r.box && !r.sphere && !r.odd, `the box or sphere round a shape came out different: ${r.box} boxes, ${r.sphere} spheres of 300, ${r.odd} of the odd ones`);
    C.ok(r.cells > 20000 && r.free > 1000 && !r.nav, `the walking grid: ${r.nav} of ${r.cells} cells different (${r.free} free)`);
    C.ok(r.patches === 60 && r.whole > 3 && r.shared > 30 && !r.patch && !r.bounds && !r.sum, `a level's pieces put away and laid out (crate.js): of ${r.patches} patches (${r.shared} with shared corners, ${r.whole} without) ${r.patch} came out different, ${r.sum} with a different light total, ${r.bounds} boxes or spheres different`);
    C.ok(!r.tag, `${r.tag} of 100 surface tags different`);
    C.ok(!r.moved && !r.lit && !r.parts && !r.round, `of 60 shapes, ${r.moved} moved, ${r.lit} lit, ${r.parts} parts and ${r.round} rounded boxes came out different from three.js's own`);
    C.ok(!r.places && r.pieces === '80solid,16open,12in', `points at one place: ${r.places} of 60 shapes wrong; the pieces of three found: ${r.pieces}`);
  } finally { await b.close(); }
  return C.fails;
}
