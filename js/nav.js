// Grid navigation for the characters: a walkable grid over the level (cells
// blocked by furniture and walls, padded by a body width) and A* paths, so the
// squad can find their way round a whole pub or supermarket.
import * as THREE from 'three';

export class NavGrid {
  constructor(room, cell = 0.3, pad = 0.28) {
    const b = room.bounds; this.startAt = room.start || null;
    this.cell = cell; this.x0 = b.x0; this.z0 = b.z0;
    this.nx = Math.ceil((b.x1 - b.x0) / cell); this.nz = Math.ceil((b.z1 - b.z0) / cell);
    this.free = new Uint8Array(this.nx * this.nz);
    const X = Array.from({ length: this.nx }, (_, i) => this.x0 + (i + 0.5) * cell), Z = Array.from({ length: this.nz }, (_, j) => this.z0 + (j + 0.5) * cell);
    for (let j = 0; j < this.nz; j++) for (let i = 0; i < this.nx; i++) this.free[j * this.nx + i] = X[i] > b.x0 + pad && X[i] < b.x1 - pad && Z[j] > b.z0 + pad && Z[j] < b.z1 - pad ? 1 : 0;
    // (each blocker marks the few cells it covers. It was every cell against every blocker: a third of a second in the pub)
    for (const k of room.blockers) { const p = k.pad ?? pad, i0 = Math.max(0, Math.floor((k.x0 - p - this.x0) / cell) - 1), i1 = Math.min(this.nx - 1, Math.ceil((k.x1 + p - this.x0) / cell) + 1), j0 = Math.max(0, Math.floor((k.z0 - p - this.z0) / cell) - 1), j1 = Math.min(this.nz - 1, Math.ceil((k.z1 + p - this.z0) / cell) + 1);      // (a door leaf's thin posts keep only a slim margin: k.pad, so a doorway stays open)
      for (let j = j0; j <= j1; j++) if (Z[j] > k.z0 - p && Z[j] < k.z1 + p) for (let i = i0; i <= i1; i++) if (X[i] > k.x0 - p && X[i] < k.x1 + p) this.free[j * this.nx + i] = 0; }
  }
  idx(x, z) {
    const i = Math.floor((x - this.x0) / this.cell), j = Math.floor((z - this.z0) / this.cell);
    if (i < 0 || j < 0 || i >= this.nx || j >= this.nz) return -1;
    return j * this.nx + i;
  }
  center(k, out = new THREE.Vector2()) { return out.set(this.x0 + ((k % this.nx) + 0.5) * this.cell, this.z0 + (Math.floor(k / this.nx) + 0.5) * this.cell); }
  // nearest free cell (spiral search)
  nearestFree(x, z) {
    const k = this.idx(x, z);
    if (k >= 0 && this.free[k]) return k;
    const ci = Math.floor((x - this.x0) / this.cell), cj = Math.floor((z - this.z0) / this.cell);
    for (let r = 1; r < 25; r++) for (let dj = -r; dj <= r; dj++) for (let di = -r; di <= r; di++) {
      if (Math.max(Math.abs(di), Math.abs(dj)) !== r) continue;
      const i = ci + di, j = cj + dj;
      if (i < 0 || j < 0 || i >= this.nx || j >= this.nz) continue;
      if (this.free[j * this.nx + i]) return j * this.nx + i;
    }
    return -1;
  }
  // A* from (x0,z0) to (x1,z1): array of Vector2 waypoints (simplified), or null
  // (how long path finding has taken this frame: main.js zeroes it every frame. Once it's over BUDGET, anyone else setting
  // off this frame walks straight at their goal for a frame and gets their route on the next: several people picking
  // somewhere to go in the same frame stuttered the game)
  get busy() { return this.spent > 3; }
  path(x0, z0, x1, z1) { const t0 = performance.now(); try { return this.path1(x0, z0, x1, z1); } finally { this.spent = (this.spent || 0) + performance.now() - t0; } }
  path1(x0, z0, x1, z1) {
    const s = this.nearestFree(x0, z0), t = this.nearestFree(x1, z1);
    if (s < 0 || t < 0) return null;
    if (s === t) return [new THREE.Vector2(x1, z1)];
    // (the search's working arrays are kept between searches, not made afresh: half a megabyte for the pub, every time
    // anyone set off somewhere. A cell's g / came / closed only count if they were set in THIS search (its stamp))
    const n = this.nx * this.nz;
    if (!this._g || this._g.length !== n) { this._g = new Float32Array(n); this._f = new Float32Array(n); this._came = new Int32Array(n); this._seen = new Uint32Array(n); this._shut = new Uint32Array(n); this._gen = 0; }
    const gen = ++this._gen; if (gen >= 0xffffffff) { this._seen.fill(0); this._shut.fill(0); this._gen = 1; }
    const G = this._g, came = this._came, seen = this._seen, shut = this._shut, cur = this._gen;
    const g = { get: (k) => seen[k] === cur ? G[k] : Infinity };
    // a binary heap of cells ordered by f (fast even across a whole pub)
    const heap = [], push = (k) => { heap.push(k); let i = heap.length - 1; while (i > 0) { const p = (i - 1) >> 1; if (f[heap[p]] <= f[k]) break; heap[i] = heap[p]; i = p; } heap[i] = k; };
    const pop = () => {
      const top = heap[0], last = heap.pop();
      if (heap.length) { let i = 0; const fl = f[last];
        for (;;) { const l = 2 * i + 1, r = l + 1; let m = -1, fm = fl;
          if (l < heap.length && f[heap[l]] < fm) { m = l; fm = f[heap[l]]; }
          if (r < heap.length && f[heap[r]] < fm) { m = r; }
          if (m < 0) break; heap[i] = heap[m]; i = m; }
        heap[i] = last; }
      return top; };
    seen[s] = cur; G[s] = 0; came[s] = -1;
    const tx = t % this.nx, tz = Math.floor(t / this.nx);
    const h = (k) => { const dx = Math.abs(k % this.nx - tx), dz = Math.abs(Math.floor(k / this.nx) - tz); return Math.max(dx, dz) + 0.414 * Math.min(dx, dz); };
    const f = this._f; f[s] = h(s); push(s);
    let found = false, iter = 0;
    while (heap.length && iter++ < 40000) {
      const k = pop();
      if (k === t) { found = true; break; }
      if (shut[k] === cur) continue; shut[k] = cur;
      const ki = k % this.nx, kj = Math.floor(k / this.nx);
      for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
        if (!di && !dj) continue;
        const i = ki + di, j = kj + dj;
        if (i < 0 || j < 0 || i >= this.nx || j >= this.nz) continue;
        const m = j * this.nx + i;
        if (!this.free[m] || shut[m] === cur) continue;
        if (di && dj && (!this.free[kj * this.nx + i] || !this.free[j * this.nx + ki])) continue;   // no corner cutting
        const ng = G[k] + (di && dj ? 1.414 : 1);
        if (ng < g.get(m)) { seen[m] = cur; G[m] = ng; came[m] = k; f[m] = ng + h(m); push(m); }
      }
    }
    if (!found) return null;
    const cells = []; for (let k = t; k !== -1; k = came[k]) cells.push(k);      // (every cell on the way was set in this search)
    cells.reverse();
    // string-pull: keep only the waypoints needed for straight walking
    const pts = cells.map(k => this.center(k));
    const out = []; let a = 0;
    while (a < pts.length - 1) {
      let b = pts.length - 1;
      while (b > a + 1 && !this.clear(pts[a], pts[b])) b--;
      out.push(pts[b]); a = b;
    }
    { const tk = this.idx(x1, z1); if (tk >= 0 && this.free[tk]) out[out.length - 1] = new THREE.Vector2(x1, z1); }   // (a goal inside furniture: stop at the nearest free spot instead)
    return out;
  }
  clear(a, b) {
    const d = a.distanceTo(b), steps = Math.ceil(d / (this.cell * 0.5));
    for (let s = 1; s < steps; s++) {
      const t = s / steps, k = this.idx(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t);
      if (k < 0 || !this.free[k]) return false;
    }
    return true;
  }
  // where a room's players start: n spots round (x, z), a body's width apart, all walkable and reached from there on foot
  // (never through a wall), nearest first, the ones behind you (out of the door) last. The same on every game, so each
  // player takes theirs by their place in the room. (A straight line either side of the door put the fifth player onwards
  // inside the walls or out in the car park)
  spread(x, z, yaw, n, gap = 0.75, ok = null) {      // (ok(x, z): somewhere else it has to be, e.g. indoors like the start)
    const key = [x, z, yaw, n, gap].join(','); if (this._spread && this._spread.key === key) return this._spread.out;
    const s = this.nearestFree(x, z), out = [new THREE.Vector2(x, z)]; if (s < 0) return out;
    const fx = -Math.sin(yaw), fz = -Math.cos(yaw), dist = new Map([[s, 0]]), q = [s], cand = [];
    for (let h = 0; h < q.length && dist.get(q[h]) < 40; h++) { const k = q[h], ki = k % this.nx, kj = Math.floor(k / this.nx), d = dist.get(k);
      const c = this.center(k), behind = (c.x - x) * fx + (c.y - z) * fz < -0.4; if (!ok || ok(c.x, c.y)) cand.push({ c, sc: d * this.cell + (behind ? 1.2 : 0) });
      for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) { if (!di && !dj) continue; const i = ki + di, j = kj + dj;
        if (i < 0 || j < 0 || i >= this.nx || j >= this.nz) continue; const m = j * this.nx + i;
        if (!this.free[m] || dist.has(m) || (di && dj && (!this.free[kj * this.nx + i] || !this.free[j * this.nx + ki]))) continue;
        dist.set(m, d + 1); q.push(m); } }
    cand.sort((a, b) => a.sc - b.sc);
    for (const { c } of cand) { if (out.length >= n) break; if (out.every(o => o.distanceTo(c) >= gap)) out.push(c); }
    this._spread = { key, out }; return out;
  }
  // spread-out hang-out spots with some elbow room
  // the cells joined up to where everyone starts (4-way, as paths go: no corner cutting): a pocket shut off behind
  // furniture is never somewhere to send anyone (a spot behind the bar, or in a parking bay boxed in by the cars)
  joined() {
    if (this._joined) return this._joined; const J = this._joined = new Uint8Array(this.free.length), st = this.startAt, s = st ? this.nearestFree(st.x, st.z) : -1;
    if (s < 0) { J.set(this.free); return J; }
    const q = [s]; J[s] = 1; let n = 1;
    while (q.length) { const k = q.pop(), i = k % this.nx, j = (k - i) / this.nx;
      for (const [a, c] of [[i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1]]) { if (a < 0 || c < 0 || a >= this.nx || c >= this.nz) continue; const m = c * this.nx + a; if (this.free[m] && !J[m]) { J[m] = 1; n++; q.push(m); } } }
    if (n < 40) J.set(this.free);      // (a start boxed in on its own: then anywhere, as before)
    return J;
  }
  sampleSpots(n, minGap = 2.2) {
    const out = [], cand = [], J = this.joined();
    for (let k = 0; k < this.free.length; k++) {
      if (!this.free[k] || !J[k]) continue;
      const i = k % this.nx, j = Math.floor(k / this.nx);
      let room = true;
      for (let dj = -2; dj <= 2 && room; dj++) for (let di = -2; di <= 2; di++) { const m = (j + dj) * this.nx + (i + di); if (i + di < 0 || i + di >= this.nx || j + dj < 0 || j + dj >= this.nz || !this.free[m]) { room = false; break; } }
      if (room) cand.push(k);
    }
    for (let tries = 0; tries < 3000 && out.length < n && cand.length; tries++) {
      const p = this.center(cand[Math.floor(Math.random() * cand.length)]);
      if (out.every(o => o.distanceTo(p) > minGap)) out.push(p.clone());
    }
    return out;
  }
  // take out every walkable patch that can't be walked to from (x, z) (8-way, no corner cutting, as paths go): a nook shut in by
  // furniture or a garage's back store with no way in. Cells nobody can reach are never a place to aim for. Returns the cells removed.
  prune(x, z) {
    const s = this.nearestFree(x, z); if (s < 0) return 0;
    const seen = new Uint8Array(this.free.length), q = [s]; seen[s] = 1;
    while (q.length) { const k = q.pop(), ki = k % this.nx, kj = (k - ki) / this.nx;
      for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) { if (!di && !dj) continue; const i = ki + di, j = kj + dj;
        if (i < 0 || j < 0 || i >= this.nx || j >= this.nz) continue; const m = j * this.nx + i;
        if (!this.free[m] || seen[m] || (di && dj && (!this.free[kj * this.nx + i] || !this.free[j * this.nx + ki]))) continue;
        seen[m] = 1; q.push(m); } }
    let n = 0; for (let k = 0; k < this.free.length; k++) if (this.free[k] && !seen[k]) { this.free[k] = 0; n++; }
    if (n) this._joined = null; return n;
  }
}
