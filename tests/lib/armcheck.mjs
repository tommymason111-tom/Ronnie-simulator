// HOW FAR ANYBODY'S ARMS BEND, against the table for everybody (tools/rig/limits.json). The same sums as
// tools/studio/joints.py and everybody.py, for a test to use: nothing in here comes from js/joints.js, so it can't agree
// with a mistake in it. zero(geo): how a person's own arms were made (everybody.page.js JJ.geo). faults(...): what's past
// its limit by more than `by` degrees for `secs` or longer, joint by joint.
const DEG = 180 / Math.PI, unit = (v) => { const l = Math.hypot(...v) || 1; return v.map(c => c / l); }, dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), wrap = (a) => ((a + 540) % 360 + 360) % 360 - 180;
// (matrices as their three columns)
const mul = (A, B) => B.map(b => [0, 1, 2].map(i => A[0][i] * b[0] + A[1][i] * b[1] + A[2][i] * b[2])), inv = (A) => [0, 1, 2].map(j => [A[0][j], A[1][j], A[2][j]]), app = (A, v) => [0, 1, 2].map(i => A[0][i] * v[0] + A[1][i] * v[1] + A[2][i] * v[2]), rel = (A, B) => mul(inv(A), B);
const turn = (ax, a) => { const c = Math.cos(a), s = Math.sin(a), k = 1 - c, [x, y, z] = ax; return [[c + x * x * k, y * x * k + z * s, z * x * k - y * s], [x * y * k - z * s, c + y * y * k, z * y * k + x * s], [x * z * k + y * s, y * z * k - x * s, c + z * z * k]]; };
const ofQuat = (x, y, z, w) => { const l = Math.hypot(x, y, z, w); x /= l; y /= l; z /= l; w /= l; return [[1 - 2 * (y * y + z * z), 2 * (x * y + w * z), 2 * (x * z - w * y)], [2 * (x * y - w * z), 1 - 2 * (x * x + z * z), 2 * (y * z + w * x)], [2 * (x * z + w * y), 2 * (y * z - w * x), 1 - 2 * (x * x + y * y)]]; };
const between = (a, b) => { a = unit(a); b = unit(b); const c = cross(a, b), l = Math.hypot(...c); return l < 1e-9 ? [[1, 0, 0], [0, 1, 0], [0, 0, 1]] : turn(unit(c), Math.atan2(l, dot(a, b))); };
const rollAbout = (R, ax) => { const t = R[0][0] + R[1][1] + R[2][2], v = [R[1][2] - R[2][1], R[2][0] - R[0][2], R[0][1] - R[1][0]]; return wrap(2 * Math.atan2(dot(v, ax), 1 + t) * DEG); };      // (v is 4w times the turn's axis part, 1 + t is 4w squared)
const DOWN = [0, -1, 0];
// a limb hanging from a ball joint: raised ahead, raised to its own side, rolled inwards
function ball(R, q) { const d = app(R, DOWN), s = Math.asin(clamp(d[0] * q, -1, 1)) * DEG, f = Math.abs(s) > 75 ? 0 : Math.atan2(d[2], -d[1]) * DEG; return [f, s, rollAbout(mul(inv(between(DOWN, d)), R), DOWN) * q]; }
// the way each half of an arm's own skin runs: a line through the middles of its cuts, the odd one out left out
function skinline(L) { return [[0.4, 0.95], [1.1, 1.85]].map(([lo, hi]) => { let c = L.filter(r => r[0] > lo && r[0] < hi).map(r => [Math.abs(r[1] - L[0][1]), r[3]]), k = 0;
  for (let n = 0; n < 3; n++) { const mx = c.reduce((a, r) => a + r[0], 0) / c.length, mz = c.reduce((a, r) => a + r[1], 0) / c.length; k = c.reduce((a, r) => a + (r[0] - mx) * (r[1] - mz), 0) / c.reduce((a, r) => a + (r[0] - mx) ** 2, 0); const e = c.map(r => Math.abs(r[1] - mz - k * (r[0] - mx))), o = [...e].sort((a, b) => a - b), md = (o[(o.length - 1) >> 1] + o[o.length >> 1]) / 2; c = c.filter((r, i) => e[i] <= Math.max(0.006, 2 * md)); }
  return Math.atan(k) * DEG; }); }
export function zero(G) { const C = {}, [zu, zf] = skinline(G.line.arm); for (const [S, q] of [['L', 1], ['R', -1]]) { const h = G.hand[S], sub = (a, b) => a.map((c, i) => c - b[i]), U = G.parts['uArm' + S].a, E = G.parts['lArm' + S].a, X = [q, 0, 0], line = (j, z) => between(X, [j[0], j[1], Math.abs(j[0]) * Math.tan(z / DEG)]);
  C['uArm' + S] = line(sub(E, U), zu); C['lArm' + S] = line(sub(h.wrist, E), zf); const al = unit(h.along), pa = unit(sub(h.palm, al.map(c => c * dot(h.palm, al)))), x = al.map(c => c * q), y = pa.map(c => -c); C['hand' + S] = [x, y, cross(x, y)]; }
  return C; }
// one picture of one arm, degrees: q4(part) gives that part's turn from how it was made
export function arm(q4, C, S, L) { const q = S === 'L' ? 1 : -1, H = turn([0, 0, 1], q * Math.PI / 2), at = (k) => { const M = ofQuat(...q4(k)); return C[k] ? mul(M, C[k]) : M; };
  const U = mul(at('uArm' + S), H), F = mul(at('lArm' + S), H), N = mul(at('hand' + S), H), ch = at('chest'), d = app(rel(ch, U), DOWN), uf = rel(U, F), [f, s] = ball(uf, q), e = app(uf, DOWN), bent = Math.acos(clamp(-e[1], -1, 1)) * DEG, k = clamp((bent - 10) / 15, 0, 1), a = bent < 10 ? 0 : Math.atan2(e[0], e[2]) * k * k * (3 - 2 * k), U2 = mul(U, turn([0, 1, 0], a));
  const o = { up: Math.acos(clamp(-d[1], -1, 1)) * DEG, bend: bent < 10 ? f : bent > 25 ? bent : f * (1 - k) + bent * k, hinge: s, roll: d[1] > 0.87 ? null : ball(rel(ch, U2), q)[2] };
  const w = ((Math.atan2(d[2], d[0] * q) * DEG) % 360 + 360) % 360 / 90, i = Math.floor(w) % 4, T = [L.shoulder.raise_side.max[1], L.shoulder.raise_forward.max[1], -L.shoulder.raise_side.max[0], -L.shoulder.raise_forward.max[0]]; o.upMax = T[i] * (1 - w + Math.floor(w)) + T[(i + 1) % 4] * (w - Math.floor(w));
  o.fore = wrap(ball(rel(U2, F), q)[2] + rollAbout(rel(F, N), DOWN) * q); const n = app(rel(N, F), DOWN), t = Math.acos(clamp(-n[1], -1, 1)) * DEG / Math.max(1e-9, Math.hypot(n[0], n[2])); o.wrist = t * n[0] * q; o.side = t * n[2]; return o; }
const past = (x, [lo, hi]) => Math.max(0, lo - x, x - hi);
export function over(o, L) { const r = L.shoulder.roll, give = (r.max[0] - r.out_with_arm_level) * clamp(o.up / 90, 0, 1), roll = o.roll === null ? 0 : o.roll < 0 ? Math.min(0, o.roll + give) : o.roll;
  return { 'shoulder raised': Math.max(0, o.up - o.upMax), 'shoulder rolled': past(roll, r.max), 'elbow bent': past(o.bend, L.elbow.bend.max), 'elbow off its hinge': past(o.hinge, [-20, 20]), 'forearm rolled': past(o.fore, L.forearm.roll.max), 'wrist bent': past(o.wrist, L.wrist.bend.max), 'wrist sideways': past(o.side, L.wrist.side.max) }; }
// every fault in a run of pictures: turns(i, part) -> [x, y, z, w]
export function faults(n, turns, C, L, { by = 3, secs = 0.1, fps = 30 } = {}) { const out = []; for (const S of ['L', 'R']) { const worst = {}, held = {}, at = {}; for (let i = 0; i < n; i++) { const o = over(arm((k) => turns(i, k), C, S, L), L); for (const k in o) { if (o[k] > 0.05) held[k] = (held[k] || 0) + 1; if (o[k] > (worst[k] || 0)) { worst[k] = o[k]; at[k] = i; } } }
  for (const k in worst) if (worst[k] > by && held[k] / fps >= secs) out.push({ arm: S, what: k, past: Math.round(worst[k]), secs: +(held[k] / fps).toFixed(2), at: at[k] }); }
  return out; }
// how far a hand's rolled on its own forearm bone, from how it was made, degrees: that's skin wrung round at the wrist, however far the whole forearm may roll
export function wrung(q4, G, S) { const h = G.hand[S], e = G.parts['lArm' + S].a, ax = unit(h.wrist.map((c, i) => c - e[i])); return Math.abs(rollAbout(rel(ofQuat(...q4('lArm' + S)), ofQuat(...q4('hand' + S))), ax)); }
