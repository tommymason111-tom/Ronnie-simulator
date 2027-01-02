// THE SUMS BEHIND A LEVEL'S LIGHT, SHADE AND PACKING, on plain arrays of numbers: no three.js, nothing from outside this
// one function, because it's also turned into text and run in workers (js/crew.js), away from the page. The page uses the
// very same function where there are no workers, so both give the same numbers.
//   baker()  corner shading and lamp light in a shape's own colours (levels/kit.js says what they're for)
//   pack()   a shape made smaller for the graphics chip (js/memory.js says how)
export function bakeCore() {
  const DIRS = []; for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; DIRS.push([Math.cos(a) * 0.82, 0.57, Math.sin(a) * 0.82]); } DIRS.push([0, 1, 0]);
  const NONE = new Float64Array(0);

  // ---- where the lamps' light goes: { polys: [{ p: [[x, z], ...], z1 (only this side of it) }], rounds: [[x, z, r]] }, or
  // true: everywhere. Asked for millions of points, nearly all of them metres from any edge, so each square metre is
  // worked out once: all in (1), all out (0), or an edge runs through it (2: ask at the point)
  const inPoly = (poly, x, z) => { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const xi = poly[i][0], zi = poly[i][1], xj = poly[j][0], zj = poly[j][1]; if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) c = !c; } return c; };
  function area(spec) {
    if (typeof spec === 'function') return { square: () => 2, at: spec };
    if (spec === true) return { square: () => 1, at: () => true };
    const { polys = [], rounds = [] } = spec, E = 1e-6;
    const at = (x, z) => { for (const q of polys) if ((q.z1 === undefined || z < q.z1) && inPoly(q.p, x, z)) return true; for (const [rx, rz, r] of rounds) if (Math.hypot(x - rx, z - rz) < r) return true; return false; };
    // (does an edge come into the square? Cut to it, side by side)
    const crosses = (ax, az, bx, bz, x0, z0, x1, z1) => { let t0 = 0, t1 = 1; const dx = bx - ax, dz = bz - az;
      for (const [d, lo, hi] of [[dx, x0 - ax, x1 - ax], [dz, z0 - az, z1 - az]]) { if (d === 0) { if (lo > 0 || hi < 0) return false; continue; } let a = lo / d, b = hi / d; if (a > b) { const t = a; a = b; b = t; } if (a > t0) t0 = a; if (b < t1) t1 = b; if (t0 > t1) return false; }
      return true; };
    const square = (cx, cz) => { const x0 = cx - E, z0 = cz - E, x1 = cx + 1 + E, z1 = cz + 1 + E; let edge = false;
      for (const q of polys) { if (q.z1 !== undefined && z0 >= q.z1) continue; let cut = q.z1 !== undefined && z1 >= q.z1;
        for (let i = 0, j = q.p.length - 1; !cut && i < q.p.length; j = i++) cut = crosses(q.p[j][0], q.p[j][1], q.p[i][0], q.p[i][1], x0, z0, x1, z1);
        if (cut) edge = true; else if (inPoly(q.p, cx + 0.5, cz + 0.5)) return 1; }
      for (const [rx, rz, r] of rounds) { const far = Math.hypot(Math.max(rx - x0, x1 - rx), Math.max(rz - z0, z1 - rz)), near = Math.hypot(Math.max(x0 - rx, 0, rx - x1), Math.max(z0 - rz, 0, rz - z1)); if (far < r - E) return 1; if (near < r + E) edge = true; }
      return edge ? 2 : 0; };
    return { square, at };
  }

  // boxes: [x0, y0, z0, x1, y1, z1, ...] (what gets in the light's way); lamps: [x, y, z, weight, reach, ...]
  function baker({ boxes = null, reach = 0.32, strength = 0.55, floor = 0, lamps = null, inside = true, base = 0.62, gain = 0.85, cap = 1.0 }) {
    const key = (x, z) => x * 73856093 ^ z * 19349663, grid = new Map(), BX = boxes ? new Float32Array(boxes) : null, nb = boxes ? boxes.length / 6 : 0;
    for (let i = 0; i < nb; i++) { const o = i * 6, x0 = boxes[o], z0 = boxes[o + 2], x1 = boxes[o + 3], z1 = boxes[o + 5]; if (x1 - x0 > 40 || z1 - z0 > 40) continue;
      for (let x = Math.floor(x0 - reach); x <= Math.floor(x1 + reach); x++) for (let z = Math.floor(z0 - reach); z <= Math.floor(z1 + reach); z++) { const k = key(x, z); let l = grid.get(k); if (!l) grid.set(k, l = []); l.push(i); } }
    let near = new Int32Array(64), nn = 0;      // (the boxes a point's looks can reach: usually none or one or two of the square's dozens, picked out once instead of all being tried 14 times)
    const solid = (x, y, z) => { if (y < floor - 0.002) return true; for (let j = 0; j < nn; j++) { const o = near[j];
      if (x > BX[o] && x < BX[o + 3] && y > BX[o + 1] && y < BX[o + 4] && z > BX[o + 2] && z < BX[o + 5]) return true; } return false; };
    const EMPTY = [], t1 = [0, 0, 0], t2 = [0, 0, 0];
    // corner shading, points i0 to i1 (one piece's) of a shape
    function shade(pa, na, ca, i0, i1) {
      for (let i = i0; i < i1; i++) {
        const px = pa[i * 3], py = pa[i * 3 + 1], pz = pa[i * 3 + 2], nx = na[i * 3], ny = na[i * 3 + 1], nz = na[i * 3 + 2];
        const l = grid.get(key(Math.floor(px), Math.floor(pz))) || EMPTY; if (!l.length && py > reach + floor) continue;
        // (how far a look can get, and some over: the frame isn't square to a leaning face)
        const nl = Math.sqrt(nx * nx + ny * ny + nz * nz), far = 0.02 * nl + reach * 1.5 * Math.max(1, nl); nn = 0; if (near.length < l.length) near = new Int32Array(l.length * 2);
        for (let j = 0; j < l.length; j++) { const o = l[j] * 6; if (px + far > BX[o] && px - far < BX[o + 3] && py + far > BX[o + 1] && py - far < BX[o + 4] && pz + far > BX[o + 2] && pz - far < BX[o + 5]) near[nn++] = o; }
        if (!nn && py - far >= floor) continue;
        // a frame round the normal: the looks fan out over the face
        if (Math.abs(ny) < 0.9) { t1[0] = -nz; t1[1] = 0; t1[2] = nx; } else { t1[0] = 1; t1[1] = 0; t1[2] = 0; }
        const m = Math.hypot(t1[0], t1[1], t1[2]) || 1; t1[0] /= m; t1[1] /= m; t1[2] /= m;
        t2[0] = ny * t1[2] - nz * t1[1]; t2[1] = nz * t1[0] - nx * t1[2]; t2[2] = nx * t1[1] - ny * t1[0];
        let hit = 0;
        for (let di = 0; di < DIRS.length; di++) { const ad = DIRS[di], a = ad[0], b = ad[1], c = ad[2];
          const dx = t1[0] * a + nx * b + t2[0] * c, dy = t1[1] * a + ny * b + t2[1] * c, dz = t1[2] * a + nz * b + t2[2] * c;
          const ox = px + nx * 0.015, oy = py + ny * 0.015, oz = pz + nz * 0.015;
          if (solid(ox + dx * reach * 0.45, oy + dy * reach * 0.45, oz + dz * reach * 0.45) || solid(ox + dx * reach, oy + dy * reach, oz + dz * reach)) hit++; }
        if (!hit) continue;
        const k = 1 - strength * Math.pow(hit / DIRS.length, 0.75);
        ca[i * 3] *= k; ca[i * 3 + 1] *= k; ca[i * 3 + 2] *= k;
      }
    }
    // (how big a piece is, as three.js has it: the furthest point from the middle of its box)
    function radius(pa, i0, i1) { let x0 = Infinity, y0 = Infinity, z0 = Infinity, x1 = -Infinity, y1 = -Infinity, z1 = -Infinity;
      for (let i = i0 * 3; i < i1 * 3; i += 3) { const x = pa[i], y = pa[i + 1], z = pa[i + 2]; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; if (z < z0) z0 = z; if (z > z1) z1 = z; }
      const cx = (x0 + x1) * 0.5, cy = (y0 + y1) * 0.5, cz = (z0 + z1) * 0.5; let r = 0;
      for (let i = i0 * 3; i < i1 * 3; i += 3) { const dx = cx - pa[i], dy = cy - pa[i + 1], dz = cz - pa[i + 2]; r = Math.max(r, dx * dx + dy * dy + dz * dz); }
      return Math.sqrt(r); }

    const where = lamps ? area(inside) : null, squares = new Map();      // (each square metre: is it lit, and by which lamps)
    // (which lamps reach a square: worked out the first time a point's in it. A hair over their reach, so rounding never drops one)
    const squareOf = (cx, cz) => { const k = cx * 131072 + cz; let s = squares.get(k); if (s) return s; const o = [], lit = where.square(cx, cz);
      if (lit) for (let q = 0; q < lamps.length; q += 5) { const x = lamps[q], z = lamps[q + 2], dx = Math.max(cx - x, x - cx - 1, 0), dz = Math.max(cz - z, z - cz - 1, 0), r = lamps[q + 4] + 1e-3; if (dx * dx + dz * dz <= r * r) o.push(x, lamps[q + 1], z, lamps[q + 3], lamps[q + 4]); }
      squares.set(k, s = { lit, l: o.length ? Float64Array.from(o) : NONE }); return s; };
    return {
      // every piece of a merged shape (counts: how many points each has). Not a bottle cap or a fork: too small to see it
      ao(pa, na, ca, counts) { if (!nb) return; let i0 = 0; for (let c = 0; c < counts.length; c++) { const i1 = i0 + counts[c]; if (!(radius(pa, i0, i1) < 0.06)) shade(pa, na, ca, i0, i1); i0 = i1; } },
      // how lit each point is (-1: not a lit place), and the total, for the level's average (ix: which point each corner is,
      // for a shape with its points written once: the total's over the corners, in their order, so it's the same to the last bit)
      light(pa, na, ix = null) {
        const n = pa.length / 3, LA = new Float32Array(n).fill(-1); let sum = 0, cnt = 0, lx = NaN, lz = NaN, lin = false, ccx = NaN, ccz = NaN, sq = null;      // (the last point's place, and whether it was inside; the last square: a box's corners come in runs)
        for (let i = 0, i3 = 0; i < n; i++, i3 += 3) {
          const px = pa[i3], py = pa[i3 + 1], pz = pa[i3 + 2], nx = na[i3], ny = na[i3 + 1], nz = na[i3 + 2];
          if (px !== lx || pz !== lz) { lx = px; lz = pz; const cx = Math.floor(px), cz = Math.floor(pz); if (cx !== ccx || cz !== ccz) { ccx = cx; ccz = cz; sq = squareOf(cx, cz); } lin = sq.lit === 1 || (sq.lit === 2 && where.at(px, pz)); }
          if (!lin) continue;
          const cl = sq.l; let L = 0;
          for (let q = 0; q < cl.length; q += 5) { const R = cl[q + 4], dx = cl[q] - px, dz = cl[q + 2] - pz; if (dx > R || dx < -R || dz > R || dz < -R) continue;
            const dy = cl[q + 1] - py, d = Math.sqrt(dx * dx + dy * dy + dz * dz); if (d >= R) continue;
            const f = 1 - d / R, face = (dx * nx + dy * ny + dz * nz) / (d || 1);
            L += cl[q + 3] * f * f * (0.3 + 0.7 * Math.max(0, face)); }
          LA[i] = base + gain * Math.min(L, cap); if (!ix) { sum += LA[i]; cnt++; }
        }
        if (ix) for (let i = 0; i < ix.length; i++) { const v = LA[ix[i]]; if (v >= 0) { sum += v; cnt++; } }
        return { LA, sum, cnt };
      },
      // (light moved about, not added: the room keeps its overall brightness, so only the falloff shows)
      lit(ca, LA, norm) { for (let i = 0; i < LA.length; i++) if (LA[i] >= 0) { const k = Math.min(1.4, LA[i] * norm); ca[i * 3] *= k; ca[i * 3 + 1] *= k; ca[i * 3 + 2] *= k; } },
      // A PATCH OF A LEVEL'S PIECES (levels/crate.js layOut: p, n, c, s: its points, each written once; ix: which point each
      // corner is; counts: how many points each piece has). start: its corner shading, and how lit it is; seal, once the
      // whole level's average is known: its light put on, and made ready for the chip, never written out in full
      start(m, light) { this.ao(m.p, m.n, m.c, m.counts); return light ? this.light(m.p, m.n, m.ix) : null; },
      seal(m, LA, norm) { if (LA) this.lit(m.c, LA, norm);
        const A = [{ k: 'position', v: m.p, s: 3 }, { k: 'normal', v: m.n, s: 3 }, { k: 'color', v: m.c, s: 3 }]; if (m.s) A.push({ k: 'surf', v: m.s, s: 4, norm: true });
        return { index: pack(A, true, m.ix), A }; },
    };
  }

  // ---- a shape for the chip. A: [{ k: name, v: its numbers, s: how many to a point }]. Normals and colours as 16-bit numbers,
  // then every corner exactly like one before it sent once, with a list of which corners each triangle uses (share). ix: a shape
  // that comes with its points written once already, and which one each corner is (the same shape comes out)
  let TABLE = new Int32Array(0), REMAP = new Uint32Array(0);      // (working space, kept from shape to shape: 2.31.224)
  const SMALL = { normal: [Int16Array, -1, 3], color: [Uint16Array, 0, 3], surf: [Int16Array, -1, 4] };
  function pack(A, share, ix = null) {
    for (const a of A) { const S = SMALL[a.k]; if (!S || !(a.v instanceof Float32Array) || a.s !== S[2]) continue;
      const s = a.v, [T, lo] = S, max = T === Int16Array ? 32767 : 65535; let ok = true; for (let i = 0; i < s.length; i++) if (!(s[i] >= lo && s[i] <= 1)) { ok = false; break; }
      if (!ok) continue;      // (a colour over 1, a normal that isn't one: kept as it is)
      const d = new T(s.length); for (let i = 0; i < s.length; i++) d[i] = Math.round(s[i] * max);
      a.v = d; a.norm = true; a.made = true; }
    const P = A.find(a => a.k === 'position'), n = share && P ? P.v.length / 3 : 0, corners = ix ? ix.length : n;
    const inFull = () => { if (ix) for (const a of A) { const { v, s } = a, d = new v.constructor(corners * s); for (let i = 0; i < corners; i++) for (let c = 0; c < s; c++) d[i * s + c] = v[ix[i] * s + c]; a.v = d; a.made = true; } return null; };
    if (corners < 6) return inFull();
    const raw = A, same = (i, j) => { for (const { v, s } of raw) for (let c = 0; c < s; c++) if (v[i * s + c] !== v[j * s + c]) return false; return true; };
    const pb = new Uint32Array(P.v.buffer, P.v.byteOffset, n * 3);
    let size = 1; while (size < corners * 2) size <<= 1;
    if (TABLE.length < size) TABLE = new Int32Array(size);
    if (REMAP.length < n) REMAP = new Uint32Array(n);
    const table = TABLE.fill(-1, 0, size), remap = REMAP, first = [];
    for (let i = 0; i < n; i++) {
      let h = (Math.imul(pb[i * 3] ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(pb[i * 3 + 1], 0xc2b2ae35) ^ Math.imul(pb[i * 3 + 2], 0x27d4eb2f)) >>> 0;
      for (const { v, s } of raw) if (v !== P.v) for (let c = 0; c < s; c++) h = Math.imul(h ^ (v[i * s + c] * 4099 | 0), 0x01000193) >>> 0;
      let k = h & (size - 1);
      for (;;) { const e = table[k]; if (e < 0) { table[k] = first.length; remap[i] = first.length; first.push(i); break; } if (same(first[e], i)) { remap[i] = e; break; } k = (k + 1) & (size - 1); }
    }
    const u = first.length; if (u > corners * 0.85) return inFull();      // (hardly any repeats: the list would cost more than it saves)
    for (const a of A) { const s = a.s, src = a.v, d = new src.constructor(u * s); for (let j = 0; j < u; j++) for (let c = 0; c < s; c++) d[j * s + c] = src[first[j] * s + c]; a.v = d; a.made = true; }
    if (ix) { const out = u < 65536 ? new Uint16Array(corners) : new Uint32Array(corners); for (let i = 0; i < corners; i++) out[i] = remap[ix[i]]; return out; }
    return u < 65536 ? Uint16Array.from(remap.subarray(0, n)) : remap.slice(0, n);
  }
  const rest = () => { TABLE = new Int32Array(0); REMAP = new Uint32Array(0); };
  return { baker, pack, rest };
}
