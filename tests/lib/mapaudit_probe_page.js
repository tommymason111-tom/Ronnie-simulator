// MAP AUDIT, the page side of the extra checks (lib/mapaudit_probe.mjs; loaded before the game starts, after
// lib/mapaudit_page.js). window.MapProbe:
//   info()        what the level says about itself: lights (and the light pool's lamps), footprints (blockers), food
//                 landing boxes (colliders), where people and food start, seats, NPC spots, things to use, levels of
//                 detail, the camera, fog, shadows, and the floor height / indoors on a fine grid
//   tex()         every textured piece of the level: how many texels a metre it gets, how stretched, and for a texture
//                 with words on it (any canvas text, recorded as it's drawn) which way the words read in the world
//   texts()       every word drawn on a canvas that a mesh in the scene shows, with where that mesh is
//   views(list)   pictures from our own cameras with the light pool following the camera: draw calls, triangles, how
//                 much of the picture is the empty void, and how much is unlit (dark although the surface isn't)
//   stuck(pts)    the real player collision code (player.js clampHead) pushed from each point in 8 directions
//   emoteCams(pts) where the game's own emote camera (main.js emoteBestSpot / emoteCamSpot) ends up round each point
//   dateCams()    Date Night's film shots (datenight.js SHOTS through cineCam), wherever the date is sitting
//   lodPop(list)  each level of detail drawn both ways from just inside its switch distance: how much of it changes
//   sunTest(list) the sun's shadow map on and off from given views, at given pixels (shadow acne / peter-panning)
(function () {
  // ---- every word drawn on a canvas (fillText / strokeText), with its box in canvas pixels and the drawing transform
  const TX = window.__maTexts = new WeakMap();
  for (const C of [window.CanvasRenderingContext2D, window.OffscreenCanvasRenderingContext2D]) {
    if (!C) continue;
    for (const fn of ['fillText', 'strokeText']) {
      const orig = C.prototype[fn];
      C.prototype[fn] = function (text, x, y, maxW) {
        try {
          const cv = this.canvas, s = text == null ? '' : String(text);
          if (cv && s.trim()) {
            const m = this.getTransform(), mt = this.measureText(s); let w = mt.width; if (maxW && w > maxW) w = maxW;
            const asc = mt.actualBoundingBoxAscent || parseFloat(this.font) * 0.8 || 10, desc = mt.actualBoundingBoxDescent || 0;
            let x0 = x; const al = this.textAlign; if (al === 'center') x0 -= w / 2; else if (al === 'right' || al === 'end') x0 -= w;
            const pts = [[x0, y - asc], [x0 + w, y - asc], [x0, y + desc], [x0 + w, y + desc]].map(([u, v]) => [m.a * u + m.c * v + m.e, m.b * u + m.d * v + m.f]);
            const L = TX.get(cv) || []; if (!TX.has(cv)) TX.set(cv, L);
            if (L.length < 600) L.push({ t: s.slice(0, 80), box: [Math.min(...pts.map(p => p[0])), Math.min(...pts.map(p => p[1])), Math.max(...pts.map(p => p[0])), Math.max(...pts.map(p => p[1]))], m: [m.a, m.b, m.c, m.d], px: Math.abs(asc + desc) * Math.sqrt(Math.abs(m.a * m.d - m.b * m.c)) });
          }
        } catch (e) { /* never break the game's drawing */ }
        return orig.apply(this, arguments);
      };
    }
    // (a canvas wiped whole starts a new picture: its old words are gone)
    const clr = C.prototype.clearRect;
    C.prototype.clearRect = function (x, y, w, h) { try { const cv = this.canvas; if (cv && x <= 0 && y <= 0 && w >= cv.width && h >= cv.height && !this.getTransform().b && !this.getTransform().c) TX.delete(cv); } catch (e) {} return clr.apply(this, arguments); };
  }
  const MP = window.MapProbe = {};
  const hidden = (o) => { for (let q = o; q; q = q.parent) if (!q.visible) return true; return false; };
  const b64 = (arr) => { const u = new Uint8Array(arr.buffer, arr.byteOffset, arr.byteLength); let s = ''; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return btoa(s); };
  const parseFrames = (stack) => {
    const out = [];
    for (const l of String(stack || '').split('\n').slice(1)) { const m = /at (?:(.*?) \()?.*?\/js\/([^?:)]+)(?:\?[^:)]*)?:(\d+):\d+\)?$/.exec(l.trim()); if (m) out.push((m[1] || '').replace(/^(new |async |Object\.|Kit\.)/, '') + '@' + m[2] + ':' + m[3]); }
    return out;
  };
  const LEVEL = /^[^@]*@(levels\/|room\.js)/;
  // a point from anything the level hands out: a Vector3, an Object3D, {x, z}, [x, z] / [x, y, z], or something holding one
  const P3 = (o, depth = 0) => {
    const T = RS.THREE; if (!o || depth > 3) return null;
    if (o.isVector3) return [o.x, o.y, o.z];
    if (o.isObject3D) { o.updateMatrixWorld(true); return o.getWorldPosition(new T.Vector3()).toArray(); }
    if (Array.isArray(o)) { if (typeof o[0] === 'number' && typeof o[1] === 'number') return o.length >= 3 && typeof o[2] === 'number' ? [o[0], o[1], o[2]] : [o[0], NaN, o[1]]; return null; }
    if (typeof o === 'object') {
      if (typeof o.x === 'number' && typeof o.z === 'number') return [o.x, typeof o.y === 'number' ? o.y : NaN, o.z];
      for (const k of ['front', 'c', 'pos', 'position', 'at', 'screen', 'mesh', 'group', 'top', 'label']) if (o[k] && k !== 'label') { const r = P3(o[k], depth + 1); if (r) return r; }
    }
    return null;
  };

  MP.info = async function () {
    const RSx = window.RS, R = RSx.room, T = RSx.THREE, N = R.nav, out = { place: R.placeId };
    RSx.scene.updateMatrixWorld(true);
    // lights
    out.lights = [];
    RSx.scene.traverse(o => {
      if (!o.isLight) return; const p = o.getWorldPosition(new T.Vector3());
      const L = { type: o.type, where: parseFrames(globalThis.__rsAudit && globalThis.__rsAudit.src.get(o)).filter(f => LEVEL.test(f)).slice(0, 3).join(' < '), p: p.toArray().map(v => +v.toFixed(3)), i: o.intensity, dist: o.distance || 0, decay: o.decay ?? 0, cs: !!o.castShadow, vis: !hidden(o), color: o.color.getHex(), pool: !!(o.userData && 'src' in o.userData) };
      if (o.isHemisphereLight) L.ground = o.groundColor.getHex();
      if (o.isDirectionalLight || o.isSpotLight) { const t = o.target.getWorldPosition(new T.Vector3()); L.dir = t.sub(p).normalize().toArray(); }
      if (o.castShadow && o.shadow) { const c = o.shadow.camera; L.shadow = { bias: o.shadow.bias, nb: o.shadow.normalBias, map: o.shadow.mapSize.x, radius: o.shadow.radius, ortho: !!c.isOrthographicCamera, l: c.left, r: c.right, t: c.top, b: c.bottom, n: c.near, f: c.far, full: o.userData && o.userData.sh0 || null }; }
      out.lights.push(L);
    });
    // the light pool's lamps (kit.js: a handful of real lights moved to the nearest of these)
    out.lamps = ((R.kitLights && R.kitLights.lights) || []).map(L => ({ p: L.l.position.toArray().map(v => +v.toFixed(3)), i: L.base ?? L.l.intensity, dist: L.l.distance, decay: 1.6, color: L.l.color.getHex(), flicker: L.flicker || 0, where: parseFrames(globalThis.__rsAudit && globalThis.__rsAudit.src.get(L.l)).filter(f => LEVEL.test(f)).slice(0, 3).join(' < ') }));
    out.blockers = (R.blockers || []).map(b => [b.x0, b.x1, b.z0, b.z1, b.y1 ?? 1].map(v => +(+v).toFixed(3)));
    out.colliders = (R.colliders || []).map(c => [c.min.x, c.min.y, c.min.z, c.max.x, c.max.y, c.max.z].map(v => +v.toFixed(3)).concat(c.products ? [1] : []));      // (a 7th 1: a run of shop products, stock.js)
    out.bounds = R.bounds;
    out.start = R.start ? [R.start.x, R.start.z, R.start.yaw || 0] : [0, 0, 0];
    out.itemSpawns = (R.spawns || []).map(s => [s.x, s.y, s.z].map(v => +v.toFixed(3)));
    out.seats = (R.seats || []).map(s => [s.x, s.z, s.yaw || 0, s.h ?? 0.45].map(v => +(+v).toFixed(3)));
    // where the players start (respawnPlayer in main.js: the start, spread out for a room of twelve)
    const s = R.start || { x: 0, z: 0, yaw: 0 };
    out.playerSpawns = [[s.x, s.z]];
    if (N && N.spread) { try { const sp = N.spread(s.x, s.z, s.yaw || 0, 12, 0.75, R.indoors ? ((x, z) => R.indoors(x, z) === R.indoors(s.x, s.z)) : null) || []; if (sp.length) out.playerSpawns = sp.map(q => [q.x ?? q[0], q.z ?? q.y ?? q[1]]); /* (its first is the start itself) */ } catch (e) { out.spreadErr = e.message; } }
    // Search & Destroy's team spots and bomb sites, Imposter's jobs (the pub)
    out.spots = [];
    try { const { MAPS } = await import('/js/sndkit.js'); const M = MAPS[R.placeId]; if (M) { for (const k of ['att', 'att2', 'def']) if (M[k]) out.spots.push({ kind: 'snd ' + k, p: [M[k][0], NaN, M[k][1]], spawn: true }); for (const k of ['A', 'B']) if (M[k]) out.spots.push({ kind: 'snd site ' + k, p: [M[k][0], NaN, M[k][1]], r: M[k][2], use: true }); } } catch (e) { out.sndErr = e.message; }
    if (R.placeId === 'pub') { try { const { TASKS } = await import('/js/imposter.js'); for (const t of TASKS) out.spots.push({ kind: 'job ' + t.id, p: [t.at[0], NaN, t.at[1]], use: true, r: 1.55 }); } catch (e) { out.impErr = e.message; } }
    const add = (kind, list, o = {}) => { if (!list) return; (Array.isArray(list) ? list : [list]).forEach((e, i) => { const p = P3(e); if (p && isFinite(p[0]) && isFinite(p[2])) out.spots.push({ kind: kind + (Array.isArray(list) ? ' ' + i : ''), p: p.map(v => +(+v).toFixed(3)), ...o }); }); };
    add('npc spot', (R.tommySpots || []).map(v => [v.x, v.y]), { npc: true });
    add('bar spot', R.barSpots, { npc: true });
    (R.activities || []).forEach((a, i) => add('activity ' + i, a, { npc: true, seat: !!(a.seat || a.pose === 'sit' || a.pose === 'lounge') }));      // (sat or lying down: modes.js settleAct puts them into it from where they stop)
    add('tv', R.tvs, { use: true, r: 4, look: true });
    add('dartboard', R.dartboard, { use: true, r: 3, look: true });
    add('table tennis', R.pingpong, { use: true, r: 1.6 });
    add('game', R.games, { use: true, r: 1.6 });
    add('machine', R.machines, { use: true, r: 1.3 });
    add('till', (R.tills || []).map(t => typeof t === 'number' ? null : t).filter(Boolean), { use: true, r: 1.3 });
    add('glass washer', R.glassWasher, { use: true, r: 1.3 });
    add('menu board', R.board, { use: true, r: 4, look: true });
    // dormant things (the pub's chairs, Lidl's bags: pick-up-able, not in the footprints)
    out.dormant = ((R.dormant && R.dormant.entries) || []).map(e => [e.pos.x, e.pos.y, e.pos.z, e.r || 0.12, e.type === 'chair' ? 1 : 0].map(v => +(+v).toFixed(3)));
    out.items = ((RSx.items && RSx.items.items) || []).filter(it => !it.dead && it.obj && it.obj.visible).map(it => ({ type: it.type, p: it.pos.toArray().map(v => +v.toFixed(3)), r: +(it.radius || 0.05).toFixed(3) }));
    // levels of detail
    out.lods = []; let li = 0;
    RSx.scene.traverse(o => {
      if (!o.isLOD || hidden(o)) return; const id = li++; o.userData.__maLod = id;
      const lv = o.levels.map(l => { const bb = new T.Box3().setFromObject(l.object); let tri = 0; l.object.traverse(m => { if (m.isMesh && m.geometry) tri += (m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count) / 3 * (m.isInstancedMesh ? m.count : 1); }); return { d: l.distance, h: l.hysteresis || 0, bb: bb.isEmpty() ? null : [...bb.min.toArray(), ...bb.max.toArray()].map(v => +v.toFixed(3)), tri: Math.round(tri) }; });
      const fr = parseFrames(globalThis.__rsAudit && globalThis.__rsAudit.src.get((o.levels[0] && o.levels[0].object.geometry) || null));
      // (box: a level of detail that switches by how far you are from the nearest point of a box (stock.js's squares of
      // products), not from its position: where it switches is measured from that)
      const box = o.box && o.box.isBox3 ? [...o.box.min.toArray(), ...o.box.max.toArray()].map(v => +v.toFixed(3)) : undefined;
      out.lods.push({ id, p: o.getWorldPosition(new T.Vector3()).toArray().map(v => +v.toFixed(3)), box, levels: lv, where: fr.filter(f => /@(levels\/|foods\.js|room\.js)/.test(f)).slice(0, 3).join(' < ') });
    });
    const cam = RSx.player.camera;
    out.camera = { near: cam.near, far: cam.far, fov: cam.fov };
    out.fog = RSx.scene.fog ? { near: RSx.scene.fog.near, far: RSx.scene.fog.far, density: RSx.scene.fog.density } : null;
    const cc = new T.Color(); RSx.renderer.getClearColor(cc); out.clear = cc.getHex();
    out.bg = RSx.scene.background && RSx.scene.background.isColor ? RSx.scene.background.getHex() : null;
    out.shadowMap = RSx.renderer.shadowMap.enabled;
    out.roomShadows = !!R.shadows;
    // the floor height and indoors, every 15cm (the player's own footing, player.js clampHead: room.floorAt)
    const b = R.bounds, g = 0.15, gx = Math.ceil((b.x1 - b.x0) / g), gz = Math.ceil((b.z1 - b.z0) / g), fl = new Float32Array(gx * gz), ind = new Uint8Array(gx * gz);
    for (let j = 0; j < gz; j++) for (let i = 0; i < gx; i++) { const x = b.x0 + (i + 0.5) * g, z = b.z0 + (j + 0.5) * g, k = j * gx + i; fl[k] = R.floorAt ? (R.floorAt(x, z) || 0) : 0; ind[k] = R.indoors ? (R.indoors(x, z) ? 1 : 0) : 1; }
    out.fine = { x0: b.x0, z0: b.z0, g, nx: gx, nz: gz, floor: b64(fl), indoors: b64(ind) };
    if (N) out.nav = { x0: N.x0, z0: N.z0, cell: N.cell, nx: N.nx, nz: N.nz, free: b64(N.free) };
    out.zones = {}; if (R.ambZone) for (let j = 0; j < gz; j += 4) for (let i = 0; i < gx; i += 4) { const z = R.ambZone(b.x0 + (i + 0.5) * g, b.z0 + (j + 0.5) * g); out.zones[z] = (out.zones[z] || 0) + 1; }
    out.vr = { enabled: !!(window.RS && RSx.renderer.xr && RSx.renderer.xr.enabled) };
    return out;
  };

  // ---- textures on the level: texel density, stretch, and which way any words on them read
  MP.tex = function () {
    const A = globalThis.__rsAudit, RSx = window.RS, T = RSx.THREE, out = [], texInfo = new Map();
    const v = [new T.Vector3(), new T.Vector3(), new T.Vector3()], uv = [new T.Vector2(), new T.Vector2(), new T.Vector2()], M = new T.Matrix4(), IM = new T.Matrix4(), NM = new T.Matrix3();
    RSx.scene.updateMatrixWorld(true);
    RSx.scene.traverse(o => {
      if (!o.isMesh || o.isSkinnedMesh || !o.geometry || hidden(o)) return;
      const mats = Array.isArray(o.material) ? o.material : [o.material], m0 = mats[0] || {}, map = m0.map;
      const g = o.geometry, pos = g.attributes.position, uva = g.attributes.uv, idx = g.index;
      if (!map || !uva || !map.image) return;
      const img = map.image, W = img.width || img.videoWidth || 0, H = img.height || img.videoHeight || 0; if (!W || !H) return;
      map.updateMatrix(); const tm = map.matrix, flipY = map.flipY !== false;
      const words = TX.get(img) || null, src = img.src ? String(img.src).split('/').slice(-2).join('/') : (img.tagName === 'CANVAS' || img.getContext ? 'canvas' : 'image');
      const R0 = A.ranges.get(g) || [{ s: 0, n: idx ? idx.count : pos.count, src: A.src.get(g) }];
      const insts = o.isInstancedMesh ? Math.min(o.count, 64) : 1;
      for (let ii = 0; ii < insts; ii++) {
        if (o.isInstancedMesh) { o.getMatrixAt(ii, IM); M.multiplyMatrices(o.matrixWorld, IM); } else M.copy(o.matrixWorld);
        NM.getNormalMatrix(M); const det = M.determinant();
        // (a copy drawn from its own patch of a shared picture (stock.js's products: aCell, the patch's corner and size), its
        // uv across that patch, not the whole picture)
        const ca = o.isInstancedMesh && g.attributes.aCell && g.attributes.aCell.itemSize === 4 ? g.attributes.aCell : null, cell = ca ? [ca.getX(ii), ca.getY(ii), ca.getZ(ii), ca.getW(ii)] : null;
        for (const r of R0) {
          const fr = parseFrames(r.src); if (!fr.some(f => LEVEL.test(f))) continue;
          const n = Math.floor(r.n / 3) * 3; if (!n) continue;
          let area = 0, logD = 0, an = [], wordsHit = [], cx = 0, cy = 0, cz = 0, nrm = [0, 0, 0];
          for (let k = 0; k < n; k += 3) {
            for (let q = 0; q < 3; q++) { const vi = idx ? idx.getX(r.s + k + q) : r.s + k + q; v[q].fromBufferAttribute(pos, vi).applyMatrix4(M); uv[q].fromBufferAttribute(uva, vi); if (cell) uv[q].set(cell[0] + uv[q].x * cell[2], cell[1] + uv[q].y * cell[3]); uv[q].applyMatrix3(tm); }
            const e1 = v[1].clone().sub(v[0]), e2 = v[2].clone().sub(v[0]), nn = e1.clone().cross(e2); if (det < 0) nn.negate(); const a = nn.length() / 2; if (a < 1e-7) continue;
            // texel space (pixels of the picture; y down the picture, as it was drawn)
            const tx = (p) => [p.x * W, flipY ? (1 - p.y) * H : p.y * H];
            const t0 = tx(uv[0]), t1 = tx(uv[1]), t2 = tx(uv[2]), s1 = [t1[0] - t0[0], t1[1] - t0[1]], s2 = [t2[0] - t0[0], t2[1] - t0[1]], sd = s1[0] * s2[1] - s1[1] * s2[0];
            if (Math.abs(sd) < 1e-6) continue;      // (all its corners on one texel, or one line of them: a plain colour picked off the picture, nothing to stretch)
            // J: texel step -> world step (3x2): [e1 e2] * inverse([s1 s2])
            const i00 = s2[1] / sd, i01 = -s2[0] / sd, i10 = -s1[1] / sd, i11 = s1[0] / sd;
            const Ju = [e1.x * i00 + e2.x * i10, e1.y * i00 + e2.y * i10, e1.z * i00 + e2.z * i10], Jv = [e1.x * i01 + e2.x * i11, e1.y * i01 + e2.y * i11, e1.z * i01 + e2.z * i11];
            const uu = Ju[0] ** 2 + Ju[1] ** 2 + Ju[2] ** 2, vv = Jv[0] ** 2 + Jv[1] ** 2 + Jv[2] ** 2, uvv = Ju[0] * Jv[0] + Ju[1] * Jv[1] + Ju[2] * Jv[2];
            const tr = uu + vv, dt = Math.max(0, uu * vv - uvv * uvv), dsc = Math.sqrt(Math.max(0, tr * tr / 4 - dt)), l1 = tr / 2 + dsc, l2 = Math.max(1e-30, tr / 2 - dsc);
            const s1v = Math.sqrt(l1), s2v = Math.sqrt(l2);      // (metres per texel, the longest and shortest way)
            area += a; logD += a * Math.log(1 / Math.sqrt(s1v * s2v)); an.push([a, s1v / s2v]);
            cx += a * (v[0].x + v[1].x + v[2].x) / 3; cy += a * (v[0].y + v[1].y + v[2].y) / 3; cz += a * (v[0].z + v[1].z + v[2].z) / 3; nrm[0] += nn.x; nrm[1] += nn.y; nrm[2] += nn.z;
            // words: does this triangle show part of one? Which way do they read here, and which way is up
            if (words) {
              const wrapX = (x) => x - Math.floor(x / W) * W, wrapY = (y) => y - Math.floor(y / H) * H;
              const bx0 = Math.min(t0[0], t1[0], t2[0]), bx1 = Math.max(t0[0], t1[0], t2[0]), by0 = Math.min(t0[1], t1[1], t2[1]), by1 = Math.max(t0[1], t1[1], t2[1]);
              const ox = bx1 - bx0 >= W ? 0 : wrapX(bx0) - bx0, oy = by1 - by0 >= H ? 0 : wrapY(by0) - by0;
              for (const w of words) {
                const wb = w.box; if (bx1 - bx0 < W && (bx0 + ox > wb[2] || bx1 + ox < wb[0])) continue; if (by1 - by0 < H && (by0 + oy > wb[3] || by1 + oy < wb[1])) continue;
                // reading direction and up, in texel space, then the world (y down in texel space: up is -y)
                const rd = [w.m[0], w.m[1]], up = [-w.m[2], -w.m[3]];
                const toW = (d) => [Ju[0] * d[0] + Jv[0] * d[1], Ju[1] * d[0] + Jv[1] * d[1], Ju[2] * d[0] + Jv[2] * d[1]];
                const Rw = toW(rd), Uw = toW([up[0], up[1]]), n1 = nn.clone().normalize();
                const cr = [Rw[1] * Uw[2] - Rw[2] * Uw[1], Rw[2] * Uw[0] - Rw[0] * Uw[2], Rw[0] * Uw[1] - Rw[1] * Uw[0]], ul = Math.hypot(...Uw) || 1;
                // (text faces the viewer when (reading x up) points out of the front face; a word turned the other way is mirrored)
                wordsHit.push({ t: w.t, a, mir: (cr[0] * n1.x + cr[1] * n1.y + cr[2] * n1.z) < 0, upY: Uw[1] / ul, ny: n1.y, px: w.px, h: ul * w.px });
              }
            }
          }
          if (area < 1e-5) continue;
          an.sort((x, y) => x[1] - y[1]); let acc = 0, p90 = an[an.length - 1][1]; for (const [a, s] of an) { acc += a; if (acc >= 0.9 * area) { p90 = s; break; } }
          const rec = { fr: fr.slice(0, 6), area: +area.toFixed(4), dens: +Math.exp(logD / area).toFixed(1), aniso: +p90.toFixed(2), at: [cx / area, cy / area, cz / area].map(x => +x.toFixed(3)), n: (() => { const l = Math.hypot(...nrm) || 1; return nrm.map(x => +(x / l).toFixed(3)); })(), src, W, H, rep: [map.repeat.x, map.repeat.y], side: m0.side || 0, inst: o.isInstancedMesh ? ii : -1 };
          if (wordsHit.length) { const by = new Map(); for (const w of wordsHit) { const e = by.get(w.t) || { t: w.t, a: 0, mir: 0, down: 0, side: 0, vert: 0, h: 0 }; e.a += w.a; if (w.mir) e.mir += w.a; if (Math.abs(w.ny) < 0.6) { e.vert += w.a; if (w.upY < -0.5) e.down += w.a; else if (Math.abs(w.upY) < 0.35) e.side += w.a; } e.h = Math.max(e.h, w.h); by.set(w.t, e); } rec.words = [...by.values()].map(e => ({ ...e, a: +e.a.toFixed(5), mir: +(e.mir / e.a).toFixed(2), down: e.vert ? +(e.down / e.vert).toFixed(2) : 0, side: e.vert ? +(e.side / e.vert).toFixed(2) : 0, vert: +(e.vert / e.a).toFixed(2), h: +e.h.toFixed(3) })); }
          out.push(rec);
        }
      }
    });
    return out;
  };

  // ---- every word on every canvas any mesh in the scene shows (level or not), and every picture file's name
  MP.texts = function () {
    const RSx = window.RS, T = RSx.THREE, seen = new Map(), files = new Set();
    RSx.scene.updateMatrixWorld(true);
    RSx.scene.traverse(o => {
      if (!(o.isMesh || o.isSprite) || hidden(o)) return;
      const mats = Array.isArray(o.material) ? o.material : [o.material];
      for (const m of mats) for (const k of ['map', 'emissiveMap', 'alphaMap']) {
        const t = m && m[k]; if (!t || !t.image) continue; const img = t.image;
        if (img.src) files.add(String(img.src).split('?')[0].split('/').slice(-3).join('/'));
        const L = TX.get(img); if (!L) continue;
        const bb = new T.Box3().setFromObject(o), c = bb.getCenter(new T.Vector3()), sz = bb.getSize(new T.Vector3());
        const fr = parseFrames(globalThis.__rsAudit && globalThis.__rsAudit.src.get(o.geometry)).filter(f => /@(levels\/|[a-z]+\.js)/.test(f)).slice(0, 3).join(' < ');
        for (const w of L) { const key = w.t + '|' + c.x.toFixed(0) + ',' + c.z.toFixed(0); if (!seen.has(key)) seen.set(key, { t: w.t, at: c.toArray().map(v => +v.toFixed(2)), size: sz.toArray().map(v => +v.toFixed(2)), px: +w.px.toFixed(1), where: fr, mesh: o.name || '', inst: !!o.isInstancedMesh, indoors: RSx.room.indoors ? !!RSx.room.indoors(c.x, c.z) : true }); }
      }
    });
    return { words: [...seen.values()], files: [...files] };
  };

  // ---- pictures with numbers: for each view { p, look, fov?, up? }, at w x h: draw calls, triangles, the share of the
  // picture that's the void (the clear colour), and the share that's unlit (dark, though the surface itself isn't)
  const albedo = new Map();
  const toBasic = (m) => { if (!m || m.isMeshBasicMaterial || m.isShaderMaterial || m.isSpriteMaterial || m.isPointsMaterial || m.isLineBasicMaterial) return m; let b = albedo.get(m); if (!b) { b = new window.RS.THREE.MeshBasicMaterial({ map: m.map || null, color: m.color ? m.color.clone() : 0xffffff, vertexColors: !!m.vertexColors, transparent: m.transparent, opacity: m.opacity, side: m.side, alphaTest: m.alphaTest || 0, depthWrite: m.depthWrite, polygonOffset: m.polygonOffset, polygonOffsetFactor: m.polygonOffsetFactor, polygonOffsetUnits: m.polygonOffsetUnits }); if (m.emissive && m.emissiveIntensity > 0.5 && m.emissive.getHex() > 0x202020) b.color.add(m.emissive); albedo.set(m, b); } return b; };
  MP.views = function (views, { w = 390, h = 844, dark = true, keep = null, fov = 70, people = false } = {}) {
    const RSx = window.RS, T = RSx.THREE, r = RSx.renderer, R = RSx.room, keepSz = new T.Vector2(); r.getSize(keepSz); const pr = r.getPixelRatio();
    const cam = new T.PerspectiveCamera(fov, w / h, RSx.player.camera.near, RSx.player.camera.far), out = [];
    const hid = []; if (!people) RSx.scene.traverse(o => { if ((o.isSkinnedMesh || (o.parent && o.parent.isBone)) && o.visible) { o.visible = false; hid.push(o); } });
    const grip = RSx.player.flatGrip; const gv = grip && grip.visible; if (grip) grip.visible = false;
    const roomCam = R.camera; R.camera = cam;
    r.setPixelRatio(1); r.setSize(w, h, false);
    const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const g = cv.getContext('2d', { willReadFrequently: true });
    // (the void: whatever's drawn where there's nothing, the sky colour when the scene has one, else the clear colour)
    const bgc = RSx.scene.background && RSx.scene.background.isColor ? RSx.scene.background.getHex() : (() => { const c = new T.Color(); r.getClearColor(c); return c.getHex(); })();
    const cr = (bgc >> 16) & 255, cg = (bgc >> 8) & 255, cb = bgc & 255;
    const read = () => { g.drawImage(r.domElement, 0, 0); return g.getImageData(0, 0, w, h).data; };
    const swaps = [];
    for (let vi = 0; vi < views.length; vi++) {
      const vw = views[vi];
      cam.fov = vw.fov || fov; cam.aspect = w / h; cam.updateProjectionMatrix(); cam.position.set(...vw.p); cam.up.set(0, 1, 0); cam.lookAt(...vw.look); cam.updateMatrixWorld();
      if (R.updateLightPool) for (let k = 0; k < 4; k++) R.updateLightPool(0.4);
      r.info.reset(); r.render(RSx.scene, cam); const calls = r.info.render.calls, tris = r.info.render.triangles;
      const A = read(); let vd = 0; const lum = new Float32Array(w * h), vpx = [];
      for (let i = 0, k = 0; i < A.length; i += 4, k++) { if (Math.abs(A[i] - cr) <= 2 && Math.abs(A[i + 1] - cg) <= 2 && Math.abs(A[i + 2] - cb) <= 2) { vd++; if (vd % 7 === 1 && vpx.length < 400) vpx.push(k); } lum[k] = Math.max(A[i], A[i + 1], A[i + 2]) / 255; }
      const res = { i: vi, calls, tris, voidFrac: +(vd / (w * h)).toFixed(4) };
      // (a sample of the void's pixels, as 0..1 across and down: the test traces each one to see what's there)
      if (vpx.length) { const st = Math.max(1, Math.floor(vpx.length / 48)); res.voidPx = vpx.filter((k, j) => j % st === 0).slice(0, 48).map(k => [+((k % w + 0.5) / w).toFixed(4), +((Math.floor(k / w) + 0.5) / h).toFixed(4)]); }
      if (keep && keep.includes(vi)) res.url = r.domElement.toDataURL('image/png');
      if (dark) {
        // the same picture with every surface unlit (its own colour, texture and baked light): where that's clearly not
        // black but the real picture is, no light reaches it
        RSx.scene.traverse(o => { if (o.isMesh && o.material && o.visible) { const m = o.material; const nm = Array.isArray(m) ? m.map(toBasic) : toBasic(m); if (nm !== m) { swaps.push([o, m]); o.material = nm; } } });
        r.render(RSx.scene, cam); const B = read();
        for (const [o, m] of swaps) o.material = m; swaps.length = 0;
        let dk = 0, sx = 0, sy = 0, lit = 0;
        for (let i = 0, k = 0; i < B.length; i += 4, k++) { const lb = Math.max(B[i], B[i + 1], B[i + 2]) / 255; if (lb < 0.25) continue; lit++; if (lum[k] < 0.08) { dk++; sx += k % w; sy += Math.floor(k / w); } }
        res.dark = +(dk / (w * h)).toFixed(4); res.darkOf = lit ? +(dk / lit).toFixed(4) : 0; if (dk) res.darkAt = [+(sx / dk / w).toFixed(3), +(sy / dk / h).toFixed(3)];
        let s = 0; for (let k = 0; k < lum.length; k++) s += lum[k]; res.mean = +(s / lum.length).toFixed(3);
      }
      out.push(res);
    }
    R.camera = roomCam; for (const o of hid) o.visible = true; if (grip) grip.visible = gv;
    r.setPixelRatio(pr); r.setSize(keepSz.x, keepSz.y, false);
    return out;
  };
  // stats of a picture (a VR screenshot): void and very dark shares
  MP.imgStats = async function (url, clearHex) {
    const im = new Image(); im.src = url; await im.decode(); const cv = document.createElement('canvas'); cv.width = im.width; cv.height = im.height; const g = cv.getContext('2d'); g.drawImage(im, 0, 0);
    const A = g.getImageData(0, 0, cv.width, cv.height).data, cr = (clearHex >> 16) & 255, cg = (clearHex >> 8) & 255, cb = clearHex & 255; let vd = 0, dk = 0, s = 0;
    for (let i = 0; i < A.length; i += 4) { if (Math.abs(A[i] - cr) <= 2 && Math.abs(A[i + 1] - cg) <= 2 && Math.abs(A[i + 2] - cb) <= 2) vd++; const l = (0.2126 * A[i] + 0.7152 * A[i + 1] + 0.0722 * A[i + 2]) / 255; s += l; if (l < 0.04) dk++; }
    const n = A.length / 4; return { voidFrac: +(vd / n).toFixed(4), black: +(dk / n).toFixed(4), mean: +(s / n).toFixed(3) };
  };

  // ---- the real player collision (player.js clampHead), pushed from each point: how far it can get each way
  MP.stuck = function (pts, { step = 0.3, dirs = 8 } = {}) {
    const RSx = window.RS, P = RSx.player, T = RSx.THREE, R = RSx.room, cam = new T.Vector3(), out = [];
    const keep = P.rig.position.clone(), kf = P.floorY, ka = P.airY;
    const put = (x, z) => { P.rig.updateMatrixWorld(true); P.camera.getWorldPosition(cam); P.rig.position.x += x - cam.x; P.rig.position.z += z - cam.z; };
    const at = () => { P.rig.updateMatrixWorld(true); P.camera.getWorldPosition(cam); return [cam.x, cam.z]; };
    for (const [x, z] of pts) {
      put(x, z); P.floorY = R.floorAt ? R.floorAt(x, z) || 0 : 0; P.airY = 0; P.vy = 0; P.clampHead(); const [x0, z0] = at();
      let best = 0; const moved = [];
      for (let k = 0; k < dirs; k++) { const a = k / dirs * Math.PI * 2; put(x0, z0); P.floorY = R.floorAt ? R.floorAt(x0, z0) || 0 : 0; P.airY = 0;
        for (let s = 0; s < 3; s++) { const [cx, cz] = at(); put(cx + Math.cos(a) * step / 3, cz + Math.sin(a) * step / 3); P.clampHead(); }
        const [x1, z1] = at(); const d = Math.hypot(x1 - x0, z1 - z0); moved.push(+d.toFixed(3)); if (d > best) best = d; }
      out.push({ p: [+x.toFixed(3), +z.toFixed(3)], from: [+x0.toFixed(3), +z0.toFixed(3)], best: +best.toFixed(3), moved, air: +(P.airY || 0).toFixed(3) });
    }
    P.rig.position.copy(keep); P.floorY = kf; P.airY = ka; P.clampHead();
    return out;
  };

  // ---- the emote camera (main.js emoteBestSpot, through its own emoteCamSpot) round a player standing at each point
  MP.emoteCams = function (pts, { dirs = 8 } = {}) {
    const RSx = window.RS, T = RSx.THREE, R = RSx.room, out = [];
    if (!RSx.emoteCamSpot) return out;
    for (const [x, z] of pts) {
      const fy = R.floorAt ? R.floorAt(x, z) || 0 : 0, look = new T.Vector3(x, fy + 1.0, z), dist = 2.9;
      for (let k = 0; k < dirs; k++) {
        const a = k / dirs * Math.PI * 2, f = new T.Vector3(Math.sin(a), 0, Math.cos(a)), side = new T.Vector3(f.z, 0, -f.x); let best = null, pick = null;
        if (RSx.emoteBestSpot) { const w = RSx.emoteBestSpot(look, f, dist, fy + 1.55); out.push({ who: [x, fy, z], cam: w.toArray().map(v => +v.toFixed(3)), look: look.toArray().map(v => +v.toFixed(3)), fov: 55 }); continue; }      // (the game's own)
        for (const [i, ang] of [0, 0.3, -0.3, 0.75, -0.75, 1.25, -1.25, 1.8, -1.8].entries()) {
          const w = new T.Vector3(look.x, fy + 1.55, look.z).addScaledVector(f, Math.cos(ang) * dist).addScaledVector(side, Math.sin(ang) * dist);
          RSx.emoteCamSpot(look, w); const clear = Math.hypot(w.x - look.x, w.z - look.z), d = clear - i * 0.04;
          if (clear >= Math.min(dist, 1.7) * 0.95) { pick = w; break; }
          if (!best || d > best.d) best = { d, w };
        }
        const w = pick || best.w; out.push({ who: [x, fy, z], cam: w.toArray().map(v => +v.toFixed(3)), look: look.toArray().map(v => +v.toFixed(3)), fov: 55 });
      }
    }
    return out;
  };

  // ---- Date Night's film shots: each shot (datenight.js SHOTS) through cineCam, as it's drawn, at a few moments
  MP.dateCams = async function ({ times = [0, 1.5, 4] } = {}) {
    const RSx = window.RS, D = RSx.director, N = D && D.date; if (!N || !N.cineCam) return { err: 'no date' };
    const { DN_SHOTS } = await import('/js/datenight.js'); const out = [];
    const keep = N.cam, P = RSx.player; const kf = P.flatMode; P.flatMode = true;
    const cast = [N.chloe, N.ron, ...(RSx.cast || [])].filter(c => c && c.headPos);
    for (const name of DN_SHOTS) {
      if (name === 'at') continue;
      for (const t of times) {
        N.cam = { name, t, o: { c: cast[2] || N.chloe, pos: new RSx.THREE.Vector3(0, 1.5, 3), look: new RSx.THREE.Vector3(0, 1, 0) } };
        let C = null; try { C = N.cineCam(); } catch (e) { out.push({ name, t, err: e.message }); continue; }
        if (!C) continue; C.updateMatrixWorld(true);
        const d = new RSx.THREE.Vector3(0, 0, -1).applyQuaternion(C.quaternion);
        out.push({ name, t, cam: C.position.toArray().map(v => +v.toFixed(3)), look: C.position.clone().addScaledVector(d, 2).toArray().map(v => +v.toFixed(3)), fov: C.fov, near: C.near, aspect: C.aspect });
      }
    }
    N.cam = keep; P.flatMode = kf; try { N.cineCam(); } catch (e) {}
    return { shots: out };
  };

  // ---- levels of detail: each drawn as its near level and as its far one, from just inside the switch distance on the
  // walkable floor, both pictures compared where it is on screen
  MP.lodPop = function (list, { w = 195, h = 422, fov = 100 } = {}) {
    const RSx = window.RS, T = RSx.THREE, r = RSx.renderer, keepSz = new T.Vector2(); r.getSize(keepSz); const pr = r.getPixelRatio(), out = [];
    const lods = new Map(); RSx.scene.traverse(o => { if (o.isLOD && o.userData.__maLod != null) lods.set(o.userData.__maLod, o); });
    const cam = new T.PerspectiveCamera(fov, w / h, 0.05, 400); r.setPixelRatio(1); r.setSize(w, h, false);
    const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const g = cv.getContext('2d', { willReadFrequently: true });
    const read = () => { g.drawImage(r.domElement, 0, 0); return g.getImageData(0, 0, w, h).data; };
    // (food is drawn in batches picked just before each picture, foods.js syncDraw: off for this, so each level draws itself)
    const obr = RSx.scene.onBeforeRender, batches = []; RSx.scene.onBeforeRender = () => {};
    RSx.scene.traverse(o => { if (o.name === 'food batch' && o.visible) { o.visible = false; batches.push(o); } });
    for (const q of list) {
      const L = lods.get(q.id); if (!L || L.levels.length < 2) continue;
      cam.position.set(...q.eye); cam.lookAt(...q.at); cam.updateMatrixWorld();
      const auto = L.autoUpdate; L.autoUpdate = false; const vis = L.levels.map(l => l.object.visible);
      const show = (k) => L.levels.forEach((l, i) => { l.object.visible = i === k; });
      show(q.lo - 1); r.render(RSx.scene, cam); const A = read();
      show(q.lo); r.render(RSx.scene, cam); const B = read();
      L.levels.forEach((l, i) => { l.object.visible = vis[i]; }); L.autoUpdate = auto;
      // the object's own pixels: where either picture differs from the picture without it
      // (its updating off for this one too: a LOD left to update picks its level again as it's drawn, and the picture
      // 'without it' had it in: 'own' was then little more than the pixels that changed, so nearly everything that changed
      // at all read as most of it changing)
      L.autoUpdate = false; L.levels.forEach(l => { l.object.visible = false; }); r.render(RSx.scene, cam); const Z = read(); L.levels.forEach((l, i) => { l.object.visible = vis[i]; }); L.autoUpdate = auto;
      let own = 0, diff = 0;
      for (let i = 0; i < A.length; i += 4) { const da = Math.abs(A[i] - Z[i]) + Math.abs(A[i + 1] - Z[i + 1]) + Math.abs(A[i + 2] - Z[i + 2]), db = Math.abs(B[i] - Z[i]) + Math.abs(B[i + 1] - Z[i + 1]) + Math.abs(B[i + 2] - Z[i + 2]);
        if (da > 24 || db > 24) { own++; if (Math.abs(A[i] - B[i]) + Math.abs(A[i + 1] - B[i + 1]) + Math.abs(A[i + 2] - B[i + 2]) > 48) diff++; } }
      out.push({ id: q.id, own, diff, frac: own ? +(diff / own).toFixed(3) : 0, scale: 844 / h });
    }
    RSx.scene.onBeforeRender = obr; for (const o of batches) o.visible = true;
    r.setPixelRatio(pr); r.setSize(keepSz.x, keepSz.y, false);
    return out;
  };

  // ---- the sun's shadow: each view drawn with the shadow map on and off; the brightness at the given pixels both ways
  MP.sunTest = function (views, { w = 390, h = 844 } = {}) {
    const RSx = window.RS, T = RSx.THREE, r = RSx.renderer, R = RSx.room, sun = R.sun, keepSz = new T.Vector2(); r.getSize(keepSz); const pr = r.getPixelRatio(), out = [];
    if (!sun) return out;
    const cam = new T.PerspectiveCamera(70, w / h, RSx.player.camera.near, RSx.player.camera.far);
    const was = { sm: r.shadowMap.enabled, cs: sun.castShadow };
    const hid = []; RSx.scene.traverse(o => { if (o.isSkinnedMesh && o.visible) { o.visible = false; hid.push(o); } });
    r.setPixelRatio(1); r.setSize(w, h, false);
    const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const g = cv.getContext('2d', { willReadFrequently: true });
    const read = () => { g.drawImage(r.domElement, 0, 0); return g.getImageData(0, 0, w, h).data; };
    for (const vw of views) {
      cam.fov = vw.fov || 70; cam.updateProjectionMatrix(); cam.position.set(...vw.p); cam.lookAt(...vw.look); cam.updateMatrixWorld();
      r.shadowMap.enabled = true; sun.castShadow = true; r.shadowMap.needsUpdate = true; r.render(RSx.scene, cam); const A = read();
      sun.castShadow = false; r.render(RSx.scene, cam); const B = read();
      sun.castShadow = was.cs; r.shadowMap.enabled = was.sm;
      const lum = (D, u, v) => { const x = Math.min(w - 1, Math.max(0, Math.round(u * w))), y = Math.min(h - 1, Math.max(0, Math.round(v * h))), i = (y * w + x) * 4; return (0.2126 * D[i] + 0.7152 * D[i + 1] + 0.0722 * D[i + 2]) / 255; };
      out.push({ px: (vw.px || []).map(([u, v]) => [+lum(A, u, v).toFixed(3), +lum(B, u, v).toFixed(3)]) });
    }
    for (const o of hid) o.visible = true;
    r.setPixelRatio(pr); r.setSize(keepSz.x, keepSz.y, false);
    return out;
  };
})();
