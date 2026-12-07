// MAP AUDIT, the page side (loaded by lib/mapaudit.mjs before the game starts). window.MapAudit:
//   dump()        the built level cut back into its pieces (every merged mesh's parts, each with the stack of the level
//                 code that made it), world-space triangles, for the checks in lib/mapaudit_checks.mjs
//   rooms()       the rooms, from the level's own walkable grid (room.nav) split at its doorways, named by room.ambZone
//   shoot(views)  pictures from our own cameras; sheet(): a contact sheet of them with problem spots circled
//   jitter(secs)  physics running on its own: dynamic bodies that never settle, or settle inside something
(function () {
  const parseFrames = (stack) => {
    const out = [];
    for (const l of String(stack || '').split('\n').slice(1)) {
      const m = /at (?:(.*?) \()?.*?\/js\/([^?:)]+)(?:\?[^:)]*)?:(\d+):\d+\)?$/.exec(l.trim());
      if (m) out.push((m[1] || '').replace(/^(new |async |Object\.|Kit\.)/, '') + '@' + m[2] + ':' + m[3]);
    }
    return out;
  };
  const MA = window.MapAudit = {};
  const hidden = (o) => { for (let q = o; q; q = q.parent) if (!q.visible) return true; return false; };
  // (which level of which level of detail a mesh is in: [the LOD's number, the level], or null. Two levels of one LOD are
  // never drawn together, so the same shape in two of them isn't a piece built twice)
  const lodIds = new Map(), lodOf = (o) => { for (let q = o; q && q.parent; q = q.parent) if (q.parent.isLOD) { const L = q.parent, i = L.levels.findIndex(l => l.object === q); if (i < 0) return null; if (!lodIds.has(L)) lodIds.set(L, lodIds.size); return [lodIds.get(L), i]; } return null; };
  const b64 = (f32) => { const u = new Uint8Array(f32.buffer, f32.byteOffset, f32.byteLength); let s = ''; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return btoa(s); };
  // which pieces are the level: made by level code, not see-through glows, foliage cards, characters or food
  const LEVEL = /^[^@]*@(levels\/|room\.js)/;
  MA.dump = function ({ withFoliage = false, parts = false } = {}) {
    const A = globalThis.__rsAudit, RS = window.RS, T = RS.THREE, scene = RS.scene;
    scene.updateMatrixWorld(true);
    const frameIds = new Map(), frameList = [], fid = (s) => { if (!frameIds.has(s)) { frameIds.set(s, frameList.length); frameList.push(s); } return frameIds.get(s); };
    const pieces = [], tufts = []; let nTri = 0;
    // (the triangles go straight into one buffer, sized from a first count, not piece by piece and then copied: a big
    // level's 8M triangles are 300MB, and twice that, then a string of it, is more than a shared test machine has)
    let est = 0; scene.traverse(o => { const g = o.geometry; if (o.isMesh && g && g.attributes.position) est += (g.index ? g.index.count : g.attributes.position.count) * (o.isInstancedMesh ? o.count : 1); });
    let all = new Float32Array(Math.max(9, est * 3)), nF = 0;
    const grab = (n) => { if (nF + n > all.length) { const a = new Float32Array(Math.max(nF + n, Math.ceil(all.length * 1.5))); a.set(all.subarray(0, nF)); all = a; } nF += n; return all.subarray(nF - n, nF); };
    const v = new T.Vector3(), M = new T.Matrix4(), IM = new T.Matrix4(), col = new T.Color();
    let meshId = 0;
    // (the food lying about isn't the level: its shapes can come from dormant.js, which made them first for a display)
    const itemObjs = new Set((RS.items ? RS.items.items : []).map(it => it.obj).filter(Boolean)), isItem = (o) => { for (let q = o; q; q = q.parent) if (itemObjs.has(q)) return true; return false; };
    scene.traverse(o => {
      if (!o.isMesh || o.isSkinnedMesh || !o.geometry || !o.geometry.attributes.position) return;
      if (o.name === 'food batch' || isItem(o)) return;
      const hid = hidden(o);
      if (o.userData.foliage && !hid) {      // (foliage isn't checked as level pieces, but where the grass tufts stand is: never indoors)
        const g = o.geometry, pos = g.attributes.position, idx = g.index; o.updateMatrixWorld(true);
        for (const r of A.ranges.get(g) || []) { const fr = parseFrames(r.src); if (!fr.length || !/^grassTufts@levels\/outdoor\.js/.test(fr[0])) continue;
          const bb = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity];
          for (let k = 0; k < r.n; k++) { const vi = idx ? idx.getX(r.s + k) : r.s + k; v.fromBufferAttribute(pos, vi).applyMatrix4(o.matrixWorld); const q = [v.x, v.y, v.z]; for (let a = 0; a < 3; a++) { if (q[a] < bb[a]) bb[a] = q[a]; if (q[a] > bb[a + 3]) bb[a + 3] = q[a]; } }
          if (isFinite(bb[0])) tufts.push({ bb, fr: fr.map(fid) }); } }
      const mats = Array.isArray(o.material) ? o.material : [o.material], m0 = mats[0] || {};
      if (o.userData.foliage && !hid && withFoliage) {      // (leaf cards: not level pieces for the fit checks, but they are what you see: the ray checks need them)
        const g = o.geometry, pos = g.attributes.position, idx = g.index, n = Math.floor((idx ? idx.count : pos.count) / 3) * 3, M0 = o.matrixWorld;
        if (n) { const tri = grab(n * 3); for (let k = 0; k < n; k++) { const vi = idx ? idx.getX(k) : k; v.fromBufferAttribute(pos, vi).applyMatrix4(M0); tri[k * 3] = v.x; tri[k * 3 + 1] = v.y; tri[k * 3 + 2] = v.z; }
          pieces.push({ t0: nTri, nt: n / 3, fr: [fid('foliage@levels/outdoor.js:0')], c: 0x3a6a2a, mat: 'foliage', mesh: ++meshId, name: o.name || 'foliage', hid, neg: M0.determinant() < 0 || undefined, po: false, tr: true, side: 2, basic: false, fol: true }); nTri += n / 3; } }
      if (o.userData.foliage || (m0.transparent && m0.depthWrite === false && (m0.isMeshBasicMaterial || m0.blending === 2 || !m0.opacity || m0.opacity > 0.9)) || m0.isShaderMaterial && !m0.lights) return;      // (glows and halos out; glass in)
      const g = o.geometry, pos = g.attributes.position, idx = g.index, cAttr = g.attributes.color;
      const R = A.ranges.get(g) || [{ s: 0, n: idx ? idx.count : pos.count, src: A.src.get(g) }];
      const insts = o.isInstancedMesh ? o.count : 1; meshId++;
      for (let ii = 0; ii < insts; ii++) {
        if (o.isInstancedMesh) { o.getMatrixAt(ii, IM); M.multiplyMatrices(o.matrixWorld, IM); } else M.copy(o.matrixWorld);
        for (const r of R) {
          const fr = parseFrames(r.src); if (!fr.some(f => LEVEL.test(f)) || fr.some(f => /^[^@]*@(levels\/glow\.js)/.test(f))) continue;
          const n = Math.floor(r.n / 3) * 3; if (!n) continue;
          const tri = grab(n * 3);
          for (let k = 0; k < n; k++) { const vi = idx ? idx.getX(r.s + k) : r.s + k; v.fromBufferAttribute(pos, vi).applyMatrix4(M); tri[k * 3] = v.x; tri[k * 3 + 1] = v.y; tri[k * 3 + 2] = v.z; }
          let c = m0.color ? m0.color.getHex() : 0;
          if (cAttr) { const vi = idx ? idx.getX(r.s) : r.s; col.setRGB(cAttr.getX(vi), cAttr.getY(vi), cAttr.getZ(vi)); c = col.getHex(); }
          if (o.isInstancedMesh && o.instanceColor) { o.getColorAt(ii, col); c = col.getHex(); }
          const lt = lodOf(o);
          pieces.push({ t0: nTri, nt: n / 3, fr: fr.map(fid), c, lod: lt ? lt[0] : undefined, lv: lt ? lt[1] : undefined, mat: m0.uuid.slice(0, 8) + (m0.map ? ':' + m0.map.uuid.slice(0, 6) : ''), mesh: meshId, name: o.name || '',
            hid, neg: M.determinant() < 0 || undefined, po: !!m0.polygonOffset, tr: !!m0.transparent, op: m0.transparent ? +(m0.opacity ?? 1).toFixed(2) : 1, side: m0.side || 0, basic: !!m0.isMeshBasicMaterial, dorm: fr.some(f => /@levels\/dormant\.js/.test(f)) || undefined, alpha: !!(m0.alphaTest > 0 || m0.alphaMap) || undefined });
          nTri += n / 3;
        }
      }
    });
    all = all.subarray(0, nTri * 9);
    const room = RS.room, b = room.bounds || {};
    // where people can stand (the walkable grid, with the floor height): what the checks measure how visible a problem is from
    const N = room.nav, eyes = [];
    if (N) for (let j = 0; j < N.nz; j++) for (let i = 0; i < N.nx; i++) if (N.free[j * N.nx + i]) { const x = N.x0 + (i + 0.5) * N.cell, z = N.z0 + (j + 0.5) * N.cell; eyes.push(+x.toFixed(2), +(((room.floorAt && room.floorAt(x, z)) || 0) + 1.6).toFixed(2), +z.toFixed(2)); }
    MA._tris = parts ? all : null;
    return { pieces, tufts, frames: frameList, tris: parts ? null : b64(all), nf: all.length, eyes, bounds: { x0: b.x0, x1: b.x1, z0: b.z0, z1: b.z1, y1: b.y1 } };
  };
  // the triangles a dump({ parts: true }) kept, a slice at a time (n floats from i0), as base64; then let them go
  MA.trisPart = function (i0, n) { const a = MA._tris; return a ? b64(a.subarray(i0, Math.min(a.length, i0 + n))) : ''; };
  MA.dropTris = function () { MA._tris = null; };
  // the rooms: the walkable grid, shrunk by a cell so doorways come apart, in pieces of 4-connected cells
  MA.rooms = function ({ max = 12, minCells = 14 } = {}) {
    const room = RS.room, N = room.nav;
    if (!N) { const b = room.bounds, i = 0.45; return [{ zone: room.placeId || 'room', name: room.placeId || 'room', cells: 0, c: [(b.x0 + b.x1) / 2, (b.z0 + b.z1) / 2], box: [b.x0, b.z0, b.x1, b.z1], corners: [[b.x0 + i, b.z0 + i], [b.x1 - i, b.z1 - i], [b.x1 - i, b.z0 + i], [b.x0 + i, b.z1 - i]] }]; }
    const { nx, nz, cell, x0, z0 } = N, free = N.free, er = new Uint8Array(nx * nz);
    for (let j = 1; j < nz - 1; j++) for (let i = 1; i < nx - 1; i++) { const k = j * nx + i; er[k] = free[k] && free[k - 1] && free[k + 1] && free[k - nx] && free[k + nx] && free[k - nx - 1] && free[k - nx + 1] && free[k + nx - 1] && free[k + nx + 1] ? 1 : 0; }
    const seen = new Int32Array(nx * nz).fill(-1), comps = [];
    for (let s = 0; s < er.length; s++) {
      if (!er[s] || seen[s] >= 0) continue;
      const q = [s], cells = []; seen[s] = comps.length;
      while (q.length) { const k = q.pop(); cells.push(k); const i = k % nx, j = (k - i) / nx;
        for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const a = i + di, c = j + dj; if (a < 0 || c < 0 || a >= nx || c >= nz) continue; const kk = c * nx + a; if (er[kk] && seen[kk] < 0) { seen[kk] = comps.length; q.push(kk); } } }
      comps.push(cells);
    }
    const out = [];
    for (const cells of comps.filter(c => c.length >= minCells).sort((a, b) => b.length - a.length).slice(0, max)) {
      let sx = 0, sz = 0, bx0 = 1e9, bx1 = -1e9, bz0 = 1e9, bz1 = -1e9; const P = cells.map(k => { const i = k % nx, j = (k - i) / nx, x = x0 + (i + 0.5) * cell, z = z0 + (j + 0.5) * cell; sx += x; sz += z; bx0 = Math.min(bx0, x); bx1 = Math.max(bx1, x); bz0 = Math.min(bz0, z); bz1 = Math.max(bz1, z); return [x, z]; });
      const cx = sx / P.length, cz = sz / P.length, near = (x, z) => P.reduce((b, p) => Math.hypot(p[0] - x, p[1] - z) < Math.hypot(b[0] - x, b[1] - z) ? p : b, P[0]);
      const c = near(cx, cz), zone = room.ambZone ? room.ambZone(c[0], c[1]) : RS.room.placeId;
      out.push({ zone, cells: P.length, c, box: [bx0, bz0, bx1, bz1], corners: [near(bx0, bz0), near(bx1, bz1), near(bx1, bz0), near(bx0, bz1)] });
    }
    const n = {}; for (const r of out) { n[r.zone] = (n[r.zone] || 0) + 1; r.name = r.zone + (n[r.zone] > 1 ? n[r.zone] : ''); }
    return out;
  };
  // how high the ceiling is over a spot (the lowest thing above head height), for the high corner views
  MA.ceilAt = function (x, z, from = 1.7) {
    const T = RS.THREE, rc = new T.Raycaster(new T.Vector3(x, from, z), new T.Vector3(0, 1, 0), 0, 30);
    const meshes = []; RS.scene.traverse(o => { if (o.isMesh && !o.isSkinnedMesh && o.material && !o.material.transparent && o.visible) meshes.push(o); });
    const h = rc.intersectObjects(meshes, false)[0];
    return h ? h.point.y : 99;
  };
  // pictures: views [{ p: [x,y,z], look: [x,y,z] }], each at every size; returns data URLs. marks: problem spots to
  // draw (a bright wire box round each, so a crop shows what it's about)
  MA.shoot = function (views, sizes, { fov = 70, marks = null } = {}) {
    const RS = window.RS, T = RS.THREE, r = RS.renderer, keep = new T.Vector2(); r.getSize(keep); const pr = r.getPixelRatio();
    const cam = new T.PerspectiveCamera(fov, 1, 0.05, 400), out = [];
    let grp = null;
    if (marks && marks.length) { grp = new T.Group(); for (const m of marks) { const bx = new T.Box3(new T.Vector3(...m.min), new T.Vector3(...m.max)).expandByScalar(0.03); const h = new T.Box3Helper(bx, new T.Color(m.color || 0xff00ff)); h.material.depthTest = false; h.renderOrder = 999; grp.add(h); } RS.scene.add(grp); }
    const people = []; RS.scene.traverse(o => { if (o.isSkinnedMesh && o.visible) { o.visible = false; people.push(o); } });      // (the squad out of the way)
    r.setPixelRatio(1);
    for (const vw of views) {
      const row = [];
      for (const [w, h] of sizes) {
        r.setSize(w, h, false); cam.aspect = w / h; cam.fov = vw.fov || fov; cam.updateProjectionMatrix();
        cam.position.set(...vw.p); cam.lookAt(...vw.look); cam.updateMatrixWorld();
        r.render(RS.scene, cam); row.push(r.domElement.toDataURL('image/png'));
      }
      out.push(row);
    }
    if (grp) { RS.scene.remove(grp); grp.traverse(o => { if (o.geometry) o.geometry.dispose(); }); }
    for (const o of people) o.visible = true;
    r.setPixelRatio(pr); r.setSize(keep.x, keep.y, false);
    return out;
  };
  // a close-up of each problem: from whichever side it can be seen (nothing in the way), a magenta box round the
  // spot and a yellow one round the object
  MA.crops = function (probs, size = 320) {
    const RS = window.RS, T = RS.THREE, rc = new T.Raycaster(), meshes = []; RS.scene.traverse(o => { if (o.isMesh && !o.isSkinnedMesh && o.material && !(o.material.transparent && o.material.depthWrite === false)) meshes.push(o); });
    const out = [];
    for (const p of probs) {
      const t = new T.Vector3(...p.at), span = p.box ? Math.min(3, Math.max(0.5, Math.hypot(p.box[3] - p.box[0], p.box[4] - p.box[1], p.box[5] - p.box[2]))) : 0.6, dist = Math.max(0.6, span * 0.9);
      // from the side someone standing in the level sees it: towards the nearest few walkable spots, the clearest view
      const N = RS.room.nav, eyes = [];
      if (N) { const ci = Math.floor((t.x - N.x0) / N.cell), cj = Math.floor((t.z - N.z0) / N.cell);
        for (let r = 0; r < 40 && eyes.length < 24; r++) for (let j = cj - r; j <= cj + r; j++) for (let i = ci - r; i <= ci + r; i++) { if (Math.max(Math.abs(i - ci), Math.abs(j - cj)) !== r || i < 0 || j < 0 || i >= N.nx || j >= N.nz || !N.free[j * N.nx + i]) continue; eyes.push(new T.Vector3(N.x0 + (i + 0.5) * N.cell, 1.6, N.z0 + (j + 0.5) * N.cell)); } }
      for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2; eyes.push(t.clone().add(new T.Vector3(Math.cos(a) * 2, 0.8, Math.sin(a) * 2))); }
      let best = null;
      if (p.view) eyes.length = 0, best = { sc: 1, cam: t };
      for (const e of eyes) {
        const dir = e.clone().sub(t); if (dir.y < 0.25 * dir.length()) dir.y = 0.25 * dir.length(); dir.normalize();
        const dd = Math.min(dist, e.distanceTo(t)), cam = t.clone().addScaledVector(dir, dd);
        rc.set(t.clone().addScaledVector(dir, 0.05), dir); rc.near = 0; rc.far = dd - 0.05;
        const hit = rc.intersectObjects(meshes, false)[0], sc = (hit ? hit.distance : dd) / dd;
        if (!best || sc > best.sc + 1e-3) best = { sc, cam };
        if (sc > 0.999) break;
      }
      const vw = p.view ? { p: p.view.p, look: p.view.look, fov: p.view.fov || 70 } : { p: best.cam.toArray(), look: t.toArray(), fov: 60 };
      const marks = [{ min: [p.at[0] - 0.04, p.at[1] - 0.04, p.at[2] - 0.04], max: [p.at[0] + 0.04, p.at[1] + 0.04, p.at[2] + 0.04], color: 0xff00ff }];
      if (p.box) marks.push({ min: p.box.slice(0, 3), max: p.box.slice(3), color: 0xffee00 });
      out.push(MA.shoot([vw], [[size, size]], { marks })[0][0]);
    }
    return out;
  };
  // where a world point lands in a view's picture (0..1), or null behind the camera
  MA.project = function (vw, w, h, pts, fov = 70) {
    const T = RS.THREE, cam = new T.PerspectiveCamera(vw.fov || fov, w / h, 0.05, 400); cam.position.set(...vw.p); cam.lookAt(...vw.look); cam.updateMatrixWorld();
    return pts.map(p => { const v = new T.Vector3(...p).applyMatrix4(cam.matrixWorldInverse); if (v.z > -0.05) return null; v.applyMatrix4(cam.projectionMatrix); return Math.abs(v.x) <= 1 && Math.abs(v.y) <= 1 ? [(v.x + 1) / 2, (1 - v.y) / 2] : null; });
  };
  // a contact sheet: cells [{ url, label, circles: [[u, v, colour]] }] in a grid, title on top; returns a PNG data URL
  MA.sheet = async function (cells, { cols = 6, cw = 200, ch = 300, title = '' } = {}) {
    const rows = Math.ceil(cells.length / cols), cv = document.createElement('canvas'); cv.width = cols * cw; cv.height = rows * (ch + 18) + 30;
    const g = cv.getContext('2d'); g.fillStyle = '#111'; g.fillRect(0, 0, cv.width, cv.height); g.fillStyle = '#fff'; g.font = 'bold 16px sans-serif'; g.fillText(title, 8, 21);
    for (let i = 0; i < cells.length; i++) {
      const c = cells[i], x = (i % cols) * cw, y = 30 + Math.floor(i / cols) * (ch + 18);
      if (c.url) { const im = new Image(); im.src = c.url; await im.decode(); g.drawImage(im, x + 1, y, cw - 2, ch); }
      g.lineWidth = 3; for (const [u, v, colr] of c.circles || []) { g.strokeStyle = colr || '#ff2bd6'; g.beginPath(); g.arc(x + u * cw, y + v * ch, 13, 0, Math.PI * 2); g.stroke(); }
      g.fillStyle = '#ddd'; g.font = '12px sans-serif'; g.fillText(c.label || '', x + 4, y + ch + 13);
    }
    return cv.toDataURL('image/png');
  };
  // two sheets side by side (before | after)
  MA.pair = async function (a, b, labels = ['BEFORE', 'AFTER']) {
    const ims = []; for (const u of [a, b]) { const im = new Image(); im.src = u; await im.decode(); ims.push(im); }
    const cv = document.createElement('canvas'); cv.width = ims[0].width + ims[1].width + 20; cv.height = Math.max(ims[0].height, ims[1].height) + 30;
    const g = cv.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, cv.width, cv.height); g.fillStyle = '#ff0'; g.font = 'bold 22px sans-serif';
    g.fillText(labels[0], 8, 23); g.fillText(labels[1], ims[0].width + 28, 23); g.drawImage(ims[0], 0, 30); g.drawImage(ims[1], ims[0].width + 20, 30);
    return cv.toDataURL('image/png');
  };
  // JITTER: nobody touching anything, the game runs on its own for `secs`; over the last second, any loose thing (food,
  // drinks: RS.items) or dynamic physics body still moving, turning or buzzing. Returns where everything ended up, for
  // the check that nothing came to rest inside the level (lib/mapaudit_checks.mjs)
  MA.jitter = function (secs = 3) {
    const RS = window.RS, step = 1 / 60, n = Math.round(secs / step), last = Math.round(1 / step), track = new Map(), T = RS.THREE, q = new T.Quaternion();
    const live = () => [...(RS.items ? RS.items.items.filter(it => !it.dead && !it.heldBy && it.obj.visible).map(it => [it, it.obj, it.type]) : []),
      ...(RS.physics && RS.physics.world ? RS.physics.world.bodies.filter(b => b.type === 1 && b.mass > 0).map(b => [b, { position: b.position, quaternion: b.quaternion }, 'body' + b.id]) : [])];
    for (let i = 0; i < n; i++) {
      RS.sim(step, step);
      if (i >= n - last) for (const [k, o, name] of live()) { const t = track.get(k) || { name, p: [], q: [] }; const qq = o.quaternion || q.setFromEuler(o.rotation); t.p.push([o.position.x, o.position.y, o.position.z]); t.q.push([qq.x, qq.y, qq.z, qq.w]); track.set(k, t); }
    }
    const moving = [];
    for (const [k, t] of track) {
      if (t.p.length < last * 0.8) continue;
      let path = 0, ang = 0; for (let i = 1; i < t.p.length; i++) { path += Math.hypot(t.p[i][0] - t.p[i - 1][0], t.p[i][1] - t.p[i - 1][1], t.p[i][2] - t.p[i - 1][2]); const d = Math.abs(t.q[i][0] * t.q[i - 1][0] + t.q[i][1] * t.q[i - 1][1] + t.q[i][2] * t.q[i - 1][2] + t.q[i][3] * t.q[i - 1][3]); ang += 2 * Math.acos(Math.min(1, d)); }
      if (path > 0.005 || ang > 0.03) moving.push({ name: t.name, at: t.p[t.p.length - 1].map(x => +x.toFixed(3)), path: +path.toFixed(3), turn: +(ang * 180 / Math.PI).toFixed(1), resting: !!k.resting });
    }
    const rest = (RS.items ? RS.items.items : []).filter(it => !it.dead && !it.heldBy && it.obj.visible).map(it => ({ name: it.type, at: it.pos.toArray().map(x => +x.toFixed(3)), r: +(it.radius || 0.05).toFixed(3), resting: !!it.resting }));
    return { n: track.size, moving, rest };
  };
})();
