// A SAVED PLACE'S SHAPES, WRITTEN SMALL AND READ BACK (readymade.js reads them in a worker; tools/ready.mjs writes them). A plain function with nothing from outside, so a worker can be made from its own text.
// Every list of numbers is turned into whole numbers on a fine grid, each told as the step from the one before, all the low bytes together and then all the high ones: what gzip is good at (105MB of shapes
// in the pub come to about 5MB). The grids are finer than can be seen:
//   places 0.06mm (0.008mm for something small), pictures' places 1/16384, the way a face looks 1/2047, colours a 1/1023rd of their brightness (told as the brightest of the three and how much of it the others are,
//   which is the same for a whole plank: only its shading changes from point to point)
export function readyCodec() {
  const TYPES = { f: Float32Array, h: Int16Array, b: Int8Array, H: Uint16Array, I: Uint32Array }, zig = (v) => ((v << 1) ^ (v >> 31)) >>> 0, zag = (v) => (v >>> 1) ^ -(v & 1);
  const BRIGHT = 1.6, CB = 1023, RB = 1023, NB = 2047;
  // ---- writing. shapes: [{ a: [{ k, v, s, norm }], ix, step }] -> { u: bytes, m: what each is, to be read back by }
  function write(shapes) {
    const S = {}, put = (name, list) => (S[name] = S[name] || []).push(list), m = [];
    for (const g of shapes) { const q = { a: [], ix: null }; m.push(q);
      for (const { k, v, s, norm } of g.a) { const n = v.length / s, t = v instanceof Float32Array ? 'f' : v instanceof Int16Array ? 'h' : v instanceof Int8Array ? 'b' : v instanceof Uint16Array ? 'H' : null; if (!t) throw new Error('a list of ' + k + ' that can\'t be saved');
        const kind = k === 'position' ? 'p' : k === 'normal' ? 'n' : k === 'color' && s === 3 ? 'c' : k.startsWith('uv') ? 'u' : t === 'b' ? 'b' : 'x', step = kind === 'p' ? g.step : kind === 'n' ? NB : kind === 'u' || kind === 'x' ? 16384 : 1; const said = [k, t, s, norm ? 1 : 0, n, kind]; q.a.push(said);
        // (one that's brighter than most is told against its own brightest; a corner that came out less than black, which three.js minds between it and the next, is told as it is)
        if (kind === 'c') { const unit = t === 'H' ? 65535 : 1; let TOP = BRIGHT; const odd = []; for (let i = 0; i < v.length; i++) if (v[i] / unit > TOP) TOP = v[i] / unit; if (t === 'f') for (let i = 0; i < n; i++) if (Math.min(v[i * 3], v[i * 3 + 1], v[i * 3 + 2]) < -0.0005) odd.push(i, ...[0, 1, 2].map(e => +v[i * 3 + e].toFixed(5))); said.push(TOP, odd); const L = new Uint32Array(n), R = [0, 1, 2].map(() => new Uint32Array(n)), was = [0, 0, 0]; let pl = 0;
          for (let i = 0; i < n; i++) { const c = [v[i * 3] / unit, v[i * 3 + 1] / unit, v[i * 3 + 2] / unit], top = Math.max(c[0], c[1], c[2], 0);
            const l = Math.round(Math.sqrt(top / TOP) * CB); L[i] = zig(l - pl); pl = l;
            for (let e = 0; e < 3; e++) { const x = top > 0 ? Math.max(0, c[e]) / top * RB : was[e], r = Math.abs(x - was[e]) < 0.8 ? was[e] : Math.round(x); R[e][i] = zig(r - was[e]); was[e] = r; } }
          put('cl', L); R.forEach((r, e) => put('cr' + e, r)); continue; }
        const mul = t === 'h' && kind === 'n' ? NB / 32767 : t === 'f' ? step : 1;
        for (let c = 0; c < s; c++) { const L = new Uint32Array(n); let p = 0; for (let i = 0; i < n; i++) { const x = Math.round(v[i * s + c] * mul); if (!(Math.abs(x) < 5e8)) throw new Error('a number that can\'t be saved in ' + k); L[i] = zig(x - p); p = x; } put(kind + c, L); } }
      if (g.ix) { const v = g.ix, L = new Uint32Array(v.length); let hi = 0; for (let i = 0; i < v.length; i++) { L[i] = zig(hi - v[i]); if (v[i] >= hi) hi = v[i] + 1; } q.ix = [v instanceof Uint32Array ? 'I' : 'H', v.length]; put('i', L); }
      q.step = g.step; }
    const names = Object.keys(S).sort(), W = []; let total = 0; for (const k of names) { let n = 0, top = 0; for (const L of S[k]) { n += L.length; for (let i = 0; i < L.length; i++) if (L[i] > top) top = L[i]; } const b = top < 256 ? 1 : top < 65536 ? 2 : top < 16777216 ? 3 : 4; W.push([k, n, b]); total += n * b; }
    const u = new Uint8Array(total); let o = 0; for (const [k, , b] of W) for (let e = 0; e < b; e++) for (const L of S[k]) for (let i = 0; i < L.length; i++) u[o++] = L[i] >>> (8 * e);
    return { u, m: { s: W, g: m } };
  }
  // ---- reading
  function read(u, { s: W, g: m }) {
    const S = {}; let o = 0; for (const [k, n, b] of W) { S[k] = { at: o, n, b, i: 0 }; o += n * b; }
    const run = (k, n, f) => { const q = S[k], { at, n: N, b } = q, o0 = at + q.i, o1 = o0 + N, o2 = o1 + N, o3 = o2 + N; q.i += n;
      if (b === 1) for (let i = 0; i < n; i++) f(i, zag(u[o0 + i])); else if (b === 2) for (let i = 0; i < n; i++) f(i, zag(u[o0 + i] | u[o1 + i] << 8)); else if (b === 3) for (let i = 0; i < n; i++) f(i, zag(u[o0 + i] | u[o1 + i] << 8 | u[o2 + i] << 16)); else for (let i = 0; i < n; i++) f(i, zag((u[o0 + i] | u[o1 + i] << 8 | u[o2 + i] << 16 | u[o3 + i] << 24) >>> 0)); };
    return m.map(q => { const a = q.a.map(([k, t, s, norm, n, kind, TOP, odd]) => { const v = new TYPES[t](n * s);
        if (kind === 'c') { const top = new Float32Array(n), unit = t === 'H' ? 65535 : 1; let p = 0; run('cl', n, (i, d) => { p += d; const x = p / CB; top[i] = x * x * TOP * unit / RB; });
          for (let c = 0; c < 3; c++) { let r = 0, w = c; if (t === 'H') run('cr' + c, n, (i, d) => { r += d; const x = top[i] * r + 0.5; v[w] = x > 65535 ? 65535 : x; w += 3; }); else run('cr' + c, n, (i, d) => { r += d; v[w] = top[i] * r; w += 3; }); } for (let i = 0; i < odd.length; i += 4) for (let c = 0; c < 3; c++) v[odd[i] * 3 + c] = odd[i + 1 + c]; return { k, v, s, norm: !!norm }; }
        const div = t === 'h' && kind === 'n' ? 32767 / NB : t === 'f' ? 1 / (kind === 'p' ? q.step : kind === 'n' ? NB : kind === 'u' || kind === 'x' ? 16384 : 1) : 1, round = t === 'h' && kind === 'n';
        for (let c = 0; c < s; c++) { let p = 0, w = c; if (round) run(kind + c, n, (i, d) => { p += d; v[w] = Math.round(p * div); w += s; }); else run(kind + c, n, (i, d) => { p += d; v[w] = p * div; w += s; }); }
        return { k, v, s, norm: !!norm }; });
      let ix = null; if (q.ix) { const v = ix = new TYPES[q.ix[0]](q.ix[1]); let hi = 0; run('i', q.ix[1], (i, d) => { const x = hi - d; v[i] = x; if (x >= hi) hi = x + 1; }); }
      return { a, ix }; });
  }
  return { write, read };
}
