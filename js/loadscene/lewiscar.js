// LEWIS'S CAR: the two-door 2 Series coupe, drawn on its own curved skin in metres so it holds up at any size: long bonnet, two
// long doors, the kink at the back of the side glass, short boot with a lip, wide rear arches, five double spokes, L-shaped tail
// lights. Made to be seen from behind and to one side (the nose end is only what wraps round the side).
//   LEWIS_CAR(S, x, z, deg, { lights: tail lights on, smash: seed (the door window put through, the glass on the ground), k })
//   x, z = the middle of the car on the ground; deg = the way it points (0 = right, 90 = away from you, 180 = left)
(function () {
  const L = 4.43, HW = 0.89, R = 0.335, RW = 0.95, FW = 3.64;      // length, half width, tyre, rear and front axle (from the tail)
  const cr = (K) => (x) => { let i = 0; while (i < K.length - 2 && x > K[i + 1][0]) i++; const p1 = K[i], p2 = K[i + 1], p0 = K[i - 1] || p1, p3 = K[i + 2] || p2, d = p2[0] - p1[0], t = Math.max(0, Math.min(1, (x - p1[0]) / d)), m1 = (p2[1] - p0[1]) / ((p2[0] - p0[0]) || 1) * d, m2 = (p3[1] - p1[1]) / ((p3[0] - p1[0]) || 1) * d, t2 = t * t, t3 = t2 * t; return (2 * t3 - 3 * t2 + 1) * p1[1] + (t3 - 2 * t2 + t) * m1 + (-2 * t3 + 3 * t2) * p2[1] + (t3 - t2) * m2; };
  // the plan of the car (half width along its length), the top edge of its side, the middle line over the top
  const halfW = cr([[0.3, 0.84], [0.55, 0.872], [0.95, 0.892], [1.5, 0.876], [2.4, 0.868], [3.2, 0.876], [3.64, 0.885], [3.95, 0.862], [4.15, 0.8], [4.3, 0.69], [4.4, 0.5], [4.43, 0.3]]);
  const tailL = (w) => 0.3 * Math.pow(Math.min(1, Math.abs(w) / 0.84), 5);
  const top = cr([[0, 0.985], [0.3, 0.99], [0.8, 1.0], [1.3, 0.992], [2.2, 0.965], [3.0, 0.945], [3.4, 0.905], [3.8, 0.85], [4.1, 0.785], [4.3, 0.705], [4.43, 0.6]]);
  const ky = cr([[0.18, 0.93], [0.3, 0.965], [0.5, 0.995], [0.68, 1], [0.82, 0.997], [0.92, 0.965], [1.02, 0.925]]);      // how the side leans in as it goes up
  const dl = cr([[0.18, 0.1], [0.3, 0.03], [0.42, 0], [0.58, 0.0], [0.66, 0.035], [0.8, 0.055], [0.93, 0.065], [1.0, 0.03], [1.04, 0.02]]);      // how the tail tucks in and out
  // round the back: distance along the skin from the middle of the tail to a place on the plan
  const PLAN = (() => { const q = []; for (let i = 0; i <= 60; i++) { const w = 0.84 * i / 60; q.push([tailL(w), w]); } for (let i = 1; i <= 60; i++) { const l = 0.3 + i * 0.03; q.push([l, halfW(l)]); } let d = 0; return q.map((p, i) => { if (i) d += Math.hypot(p[0] - q[i - 1][0], p[1] - q[i - 1][1]); return [d, p[0], p[1]]; }); })();
  const plan = (d) => { let i = 0; while (i < PLAN.length - 2 && d > PLAN[i + 1][0]) i++; const a = PLAN[i], b = PLAN[i + 1], t = (d - a[0]) / (b[0] - a[0]); return [a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; };

  window.LEWIS_CAR = (S, x, z, deg, o = {}) => { const { g, P, path, fill, stroke, col, raw, ink, css, mood, lerp, rng, cam, lwAt, U } = S, K = o.k || 1, a = deg * Math.PI / 180, ca = Math.cos(a), sa = Math.sin(a), dusk = mood.lit, TAU = Math.PI * 2;
    const Q = (l, y, w) => { const q = (l - L / 2) * K; return [x + q * ca + w * K * sa, y * K, z + q * sa - w * K * ca]; };
    const cx = (cam.x || 0) - x, cz = -z, side = cx * sa - cz * ca > 0 ? 1 : -1, s = P([x, 0.6, z])[2] * K, lw = lwAt(s), C = (h, al = 1) => col(h, 'car', al);
    const skin = (l, y, w) => { const f = Math.max(0, 1 - l / 0.6); return Q(l + dl(y) * f, y, w * ky(y)); };
    // (how far round the nose and the far corner of the tail can be seen before they turn away: nothing's drawn past that)
    const turn = (f, a0, a1) => { const q0 = P(f(a0))[0], way = Math.sign(P(f(lerp(a0, a1, 0.1)))[0] - q0) || 1; let best = a0, v = -1e9; for (let i = 0; i <= 60; i++) { const u = lerp(a0, a1, i / 60), t = (P(f(u))[0] - q0) * way; if (t > v) { v = t; best = u; } } return best; };
    const lM = turn(l => skin(l, 0.6, side * halfW(l)), 3.6, 4.43), dM = turn(d => { const p = plan(Math.abs(d)); return skin(p[0], 0.6, (d < 0 ? -side : side) * p[1]); }, 0.2, -1.05);
    const N = (l, y, out = 0) => { l = Math.min(l, lM); return skin(l, y, side * (halfW(l) + out)); };                                   // the near side
    const T = (d, y, out = 0) => { d = Math.max(d, dM); const p = plan(Math.abs(d)), sg = d < 0 ? -side : side; return skin(p[0] - out * Math.max(0, 1 - p[0] * 2), y, sg * (p[1] + out * 0.2)); };      // the tail, and round its corners (d > 0: the near one)
    const run = (f, u0, u1, n = 24) => { const q = []; for (let i = 0; i <= n; i++) q.push(f(lerp(u0, u1, i / n), i / n)); return q; };
    const curve = (K2, f, n = 10) => { const q = []; for (let i = 0; i < K2.length - 1; i++) { const p0 = K2[i - 1] || K2[i], p1 = K2[i], p2 = K2[i + 1], p3 = K2[i + 2] || p2; for (let j = i ? 1 : 0; j <= n; j++) { const t = j / n, t2 = t * t, t3 = t2 * t, m = (k) => 0.5 * (2 * p1[k] + (p2[k] - p0[k]) * t + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t2 + (3 * p1[k] - p0[k] - 3 * p2[k] + p3[k]) * t3); q.push(f(m(0), m(1))); } } return q; };
    g.lineJoin = 'round'; g.lineCap = 'round';
    const PT = dusk ? { base: '#4a4f59', dark: '#23262e', deep: '#14161c', lite: '#8b919c', hi: '#d9dde4', deck: '#646b78' } : { base: '#4b515b', dark: '#292d35', deep: '#17191f', lite: '#8d95a1', hi: '#eef2f6', deck: '#737c8a' };

    // ---- the glasshouse: its foot sits in from the shoulder, its roof further in still
    const bw = cr([[0.55, 0.62], [0.9, 0.735], [1.3, 0.785], [2.2, 0.79], [3.0, 0.775], [3.3, 0.7]]), roofY = cr([[0.62, 1.02], [0.9, 1.135], [1.2, 1.255], [1.5, 1.335], [1.85, 1.38], [2.15, 1.385], [2.45, 1.355], [2.75, 1.225], [3.05, 1.055], [3.25, 0.965]]);
    const gw = (l, y) => { const b = top(l) - 0.01, t = Math.max(0, (y - b) / (1.38 - b)); return bw(l) - 0.225 * t; }, G = (l, y) => Q(l, y, side * gw(l, y)), GF = (l, y) => Q(l, y, -side * gw(l, y)), crown = (l, w) => { const y = roofY(l), W1 = gw(l, y); return Q(l, y + 0.045 * (1 - Math.pow(w / W1, 2)), w); };
    const cabSide = [...run(l => G(l, roofY(l)), 0.62, 3.25, 40), G(3.25, top(3.25) - 0.02), ...run(l => G(l, top(l) - 0.02), 3.25, 0.62, 12)];
    const roofs = (a, b) => { const n = S.cam.pitch ? 14 : 1, o = []; for (let i = 0; i < n; i++) o.push(...strips(lerp(a, b, i / n), lerp(a, b, (i + 1) / n), n > 1 ? 2 : 24)); return o; }, strips = (l0, l1, N) => [0, 1, 2, 3, 4, 5].map(i => { const f = (k) => (l) => crown(l, side * gw(l, roofY(l)) * (1 - k / 3)); return [...run(f(i), l0, l1, N), ...run(f(i + 1), l1, l0, N)]; }), fills = (qs, c) => { for (const q of qs) { path(q); g.fillStyle = c; g.fill(); g.strokeStyle = c; g.lineWidth = Math.max(0.7, lw * 0.5); g.stroke(); } };
    // ---- the big shapes
    const bodySide = [...run(l => N(l, top(l)), 0.32, 4.43, 50), ...run(y => N(4.43, y), 0.6, 0.3, 4), ...run(l => N(l, 0.2 + Math.max(0, l - 3.95) * 0.12), 4.38, 0.32, 30), ...run(y => N(0.32, y), 0.2, top(0.32), 14)];
    const dN = 0.99, tail = [...run(d => T(d, 0.985), dN, -dN, 40), ...run(y => T(-dN, y), 0.985, 0.2, 14), ...run(d => T(d, 0.2), -dN, dN, 30), ...run(y => T(dN, y), 0.2, 0.985, 14)];
    const deck = [...run(d => T(d, 0.985), 0.99, -0.99, 40), Q(1.0, 0.985, -side * 0.7), Q(1.9, 0.985, side * 0.7), ...run(l => N(l, top(l)), 1.9, 0.32, 16)];
    const nose = [...run(l => N(l, top(l)), 3.0, 4.43, 24), ...run(l => skin(l, top(l), -side * halfW(l)), lM, 3.0, 24)], bon = [...run(l => N(l, top(l)), 3.0, 4.43, 24), ...run(l => Q(l, top(l) + 0.055, 0), Math.min(4.4, lM), 3.0, 16)];
    // shadow
    { const sh = [...run(l => Q(l, 0, side * (HW + 0.12)), -0.12, L + 0.02, 6), ...run(l => Q(l, 0, -side * (HW + 0.1)), L, -0.12, 6)]; fill(sh, css(mood.shadow, 0.55)); fill([...run(l => Q(l, 0, side * (HW + 0.34)), -0.3, L + 0.1, 6), ...run(l => Q(l, 0, -side * (HW + 0.1)), L, -0.3, 6)], css(mood.shadow, 0.24)); }
    const disc = (l, w, r, y = R) => run(t => Q(l + Math.cos(t) * r, y + Math.sin(t) * r, w), 0, TAU, 40);
    const wheelBack = (l, sg) => { for (const w of [0.6, 0.68, 0.76, 0.84]) { path(disc(l, sg * w, R)); g.fillStyle = col('#15161b', 'W'); g.fill(); if (w === 0.6) { g.strokeStyle = ink(); g.lineWidth = lw * 2.4; g.stroke(); } } };
    for (const l of [RW, FW]) { wheelBack(l, -side); wheelBack(l, side); }
    fill([Q(0.4, 0.2, side * 0.8), Q(4.1, 0.2, side * 0.8), Q(4.1, 0.3, side * 0.8), Q(0.4, 0.3, side * 0.8)], C('#0c0d11'));
    for (const q of [bodySide, tail, deck, nose, cabSide, ...roofs(0.62, 3.25)]) { path(q); g.strokeStyle = ink(); g.lineWidth = lw * 5; g.stroke(); }

    // ---- tops: bonnet, boot lid
    fill(nose, C(PT.deck)); fill(bon, C(PT.lite)); stroke(run(l => Q(l, top(l) + 0.045, side * halfW(l) * 0.62), 3.2, 4.3, 14), ink(0.5), lw);
    fill(deck, C(PT.deck));
    // ---- the side, in the bands a dark metallic car reflects: sky on the shoulder, a dark horizon, the light road, the dark sill
    path(bodySide); { const p0 = P(N(2.2, 1.0)), p1 = P(N(2.2, 0.2)), gr = g.createLinearGradient(0, p0[1], 0, p1[1]); for (const [t, c] of dusk ? [[0, '#3a3f4a'], [0.26, '#2b2f38'], [0.3, '#747a86'], [0.5, '#5d636e'], [0.74, '#454a54'], [1, '#22252c']] : [[0, '#555c68'], [0.24, '#363b45'], [0.29, '#838b97'], [0.48, '#636a76'], [0.74, '#4a505b'], [1, '#262a32']]) gr.addColorStop(t, C(c)); g.fillStyle = gr; g.fill(); }
    g.save(); path(bodySide); g.clip();
    const cz1 = cr([[0.3, 0.86], [1.0, 0.855], [2.0, 0.815], [3.2, 0.765], [3.9, 0.71], [4.4, 0.66]]);      // (the crease: from the headlight, through the handle, to the tail light)
    fill([...run(l => N(l, top(l) + 0.02), 0.3, 4.4, 40), ...run(l => N(l, cz1(l)), 4.4, 0.3, 40)], C(PT.dark, 0.85)); fill([...run(l => N(l, top(l) - 0.002), 0.3, 4.4, 40), ...run(l => N(l, top(l) - 0.034), 4.4, 0.3, 40)], C(PT.lite, 0.9));
    fill([...run(l => N(l, cz1(l) - 0.004), 0.5, 4.25, 40), ...run((l, t) => N(l, cz1(l) - 0.03 - 0.06 * Math.sin(t * Math.PI)), 4.25, 0.5, 40)], C(PT.hi, dusk ? 0.6 : 0.72)); stroke(run(l => N(l, cz1(l)), 0.4, 4.35, 40), ink(0.75), lw * 1.1);
    fill([...run(l => N(l, cr([[1.45, 0.42], [2.0, 0.36], [3.1, 0.36]])(l)), 1.45, 3.12, 20), ...run(l => N(l, cr([[1.45, 0.44], [2.1, 0.52], [3.1, 0.42]])(l)), 3.12, 1.45, 20)], C(PT.dark, 0.7)); stroke(run(l => N(l, cr([[1.4, 0.42], [2.0, 0.352], [3.15, 0.352]])(l)), 1.42, 3.12, 20), C(PT.hi, 0.75), lw * 1.2);
    // the swell of the arches
    for (const [l, k] of [[RW, 1], [FW, 0.7]]) for (const [r0, r1, c, al] of k === 1 ? [[0.39, 0.46, PT.lite, 0.85], [0.56, 0.66, PT.dark, 0.42]] : [[0.39, 0.44, PT.lite, 0.6]]) fill([...run(t => N(l + Math.cos(t) * r0, R + Math.sin(t) * r0), 0.35, 2.75, 24), ...run((t, u) => N(l + Math.cos(t) * lerp(r0, r1, k * Math.sin(u * Math.PI)), R + Math.sin(t) * lerp(r0, r1, k * Math.sin(u * Math.PI))), 2.75, 0.35, 24)], C(c, al));
    // sill skirt
    fill([...run(l => N(l, 0.285), 1.3, 3.3, 16), ...run(l => N(l, 0.18), 3.3, 1.3, 16)], C(PT.deep)); stroke(run(l => N(l, 0.265), 1.35, 3.25, 16), C(PT.lite, 0.85), lw * 1.3); stroke(run(l => N(l, 0.292), 1.3, 3.3, 16), ink(0.85), lw);
    g.restore();
    // shut lines: one long door, front bumper, bonnet edge
    const LN = (q, k = 1.15, al = 0.9) => stroke(q, ink(al), lw * k);
    LN([...curve([[1.98, 0.975], [1.9, 0.8], [1.86, 0.6], [1.9, 0.42], [1.96, 0.33]], (l, y) => N(l, y)), ...run(l => N(l, 0.325), 1.99, 3.1, 14), ...curve([[3.12, 0.33], [3.15, 0.5], [3.15, 0.75], [3.1, 0.935]], (l, y) => N(l, y))], 1.35);
    LN(curve([[3.98, 0.62], [4.05, 0.5], [4.02, 0.34], [4.0, 0.22]], (l, y) => N(l, y))); LN(run(l => N(l, top(l) - 0.045), 3.1, 4.05, 16), 0.9, 0.7);
    { const h = curve([[2.02, 0.79], [2.06, 0.812], [2.18, 0.806], [2.22, 0.782], [2.18, 0.765], [2.06, 0.768], [2.02, 0.79]], (l, y) => N(l, y, 0.02), 6); path(h); g.fillStyle = C('#5b616c'); g.fill(); g.strokeStyle = ink(); g.lineWidth = lw * 1.1; g.stroke(); stroke(run(l => N(l, 0.8, 0.025), 2.06, 2.19, 4), C('#ffffff', 0.9), lw); }
    // side of the front: repeater strake, the headlight's wrap with its ring lit, the air slot
    { const st = curve([[3.24, 0.735], [3.36, 0.728], [3.38, 0.7], [3.27, 0.705], [3.24, 0.735]], (l, y) => N(l, y), 4); path(st); g.fillStyle = C('#d5dbe2'); g.fill(); LN(st, 0.8);
      const hl = curve([[3.98, 0.705], [4.12, 0.728], [4.3, 0.672], [4.4, 0.6], [4.38, 0.575], [4.22, 0.6], [4.06, 0.655], [3.98, 0.705]], (l, y) => N(l, y), 6); path(hl); g.fillStyle = dusk && o.lights ? raw('#fff3cf') : C('#dfeaf2'); g.fill(); g.strokeStyle = ink(); g.lineWidth = lw * 1.3; g.stroke(); fill(run(t => N(4.24 + Math.cos(t) * 0.04, 0.645 + Math.sin(t) * 0.035), 0, TAU, 14), raw('#ffffff')); if (o.lights && dusk) S.glow(N(4.36, 0.62), 0.3, '#fff0c4', 0.6);
      fill(curve([[4.2, 0.42], [4.36, 0.42], [4.36, 0.32], [4.22, 0.3], [4.2, 0.42]], (l, y) => N(l, y), 4), C(PT.deep)); }

    // ---- the tail
    const strip = (d0, d1, yb, yt, c, n = 30) => { const q = [...run(d => T(d, typeof yb === 'function' ? yb(d) : yb), d0, d1, n), ...run(d => T(d, typeof yt === 'function' ? yt(d) : yt), d1, d0, n)]; if (c) fill(q, c); return q; };
    path(tail); { const p0 = P(T(0, 0.985)), p1 = P(T(0, 0.2)), gr = g.createLinearGradient(0, p0[1], 0, p1[1]); for (const [t, c] of dusk ? [[0, '#2f333d'], [0.36, '#262a32'], [0.42, '#6d7480'], [0.52, '#4d535e'], [0.72, '#363b44'], [1, '#17191f']] : [[0, '#49505b'], [0.36, '#353a44'], [0.42, '#8f98a5'], [0.52, '#626975'], [0.72, '#454b56'], [1, '#1c1f26']]) gr.addColorStop(t, C(c)); g.fillStyle = gr; g.fill(); }
    // where the tail turns into the side: no corner line, a soft roll of light
    { const q0 = P(T(0.72, 0.6)), q1 = P(T(1.3, 0.6)); if (Math.abs(q1[0] - q0[0]) > 1) { path([...run(d => T(d, 0.985), 0.72, 1.3, 14), ...run(y => T(1.3, y), 0.985, 0.2, 10), ...run(d => T(d, 0.2), 1.3, 0.72, 14), ...run(y => T(0.72, y), 0.2, 0.985, 10)]); const gr = g.createLinearGradient(q0[0], 0, q1[0], 0); gr.addColorStop(0, C(PT.dark, 0)); gr.addColorStop(Math.max(0.05, Math.min(0.95, (P(T(0.985, 0.6))[0] - q0[0]) / (q1[0] - q0[0]))), C(PT.dark, 0.92)); gr.addColorStop(1, C(PT.dark, 0)); g.fillStyle = gr; g.fill(); } }
    // bumper: its top edge runs round to the arch; the black diffuser, a slim reflector each side, the pipes
    stroke(run(d => T(d, 0.655), -0.98, 0.98, 40), C(PT.hi, 0.7), lw * 1.5); LN([...run(d => T(d, 0.635), -0.99, 1.12, 40), ...run(l => N(l, lerp(0.63, 0.56, (l - 0.42) / 0.2)), 0.45, 0.62, 5)], 1.2);
    fill(strip(-0.62, 0.62, 0.2, (d) => 0.335 - 0.05 * Math.pow(Math.abs(d) / 0.62, 6)), C('#0e0f13')); LN(run(d => T(d, 0.335 - 0.05 * Math.pow(Math.abs(d) / 0.62, 6)), -0.62, 0.62, 24), 1); for (const d of [-0.18, 0, 0.18]) LN([T(d, 0.21), T(d, 0.3)], 0.9, 0.6); stroke(run(d => T(d, 0.225), -0.9, 0.95, 24), C(PT.lite, 0.45), lw);
    for (const sg of [-1, 1]) { const q = strip(sg * 0.66, sg * 0.9, 0.405, 0.44, C('#b3121c')); path(q); g.strokeStyle = ink(0.85); g.lineWidth = lw * 0.9; g.stroke(); }
    for (const d of [0.4, 0.52]) { const p = P(T(d, 0.235, 0.03)); g.fillStyle = C('#aeb5bd'); g.strokeStyle = ink(); g.lineWidth = lw; g.beginPath(); g.ellipse(p[0], p[1], s * 0.046, s * 0.042, 0, 0, TAU); g.fill(); g.stroke(); g.fillStyle = C('#0a0a0d'); g.beginPath(); g.ellipse(p[0], p[1], s * 0.031, s * 0.028, 0, 0, TAU); g.fill(); }
    // boot lid: its shut lines, the lip along its top edge
    LN([T(-0.6, 0.95), ...run(d => T(d, 0.67), -0.5, 0.5, 20), T(0.6, 0.95)], 1.2); 
    { const lip = [...run(d => T(d, 0.96, 0.012), -0.68, 0.68, 30), ...run((d, t) => T(d, 1.012 + 0.012 * Math.sin(t * Math.PI), 0.045), 0.68, -0.68, 30)]; path(lip); g.fillStyle = C(PT.deep); g.fill(); g.strokeStyle = ink(); g.lineWidth = lw * 1.4; g.stroke(); stroke(run((d, t) => T(d, 1.008 + 0.012 * Math.sin(t * Math.PI), 0.045), -0.62, 0.62, 30), C(PT.hi, 0.85), lw * 1.1); }
    // the plate: yellow, no number on it
    fill(strip(-0.36, 0.36, 0.69, 0.845), C(PT.deep, 0.75)); { const lr = P(T(0.2, 0.7))[0] < P(T(-0.2, 0.7))[0] ? 1 : -1, q = strip(-0.27, 0.27, 0.71, 0.82, dusk ? raw('#ffd23c') : C('#ffd02e')); path(q); g.strokeStyle = ink(); g.lineWidth = lw * 1.2; g.stroke(); const pl = S.plane(T(lr * 0.25, 0.71), T(-lr * 0.25, 0.71), T(lr * 0.25, 0.82), 'car'); S.text(pl, 'OI OI', 0.25, 0.024, 0.066, '900 $px Arial, sans-serif', ink(), { max: 0.42, d: 0.004 }); }
    const badge = (c, r) => { const p = P(c); g.beginPath(); g.arc(p[0], p[1], s * r * 1.35, 0, TAU); g.fillStyle = ink(); g.fill(); for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(p[0], p[1]); g.arc(p[0], p[1], s * r, i * TAU / 4, (i + 1) * TAU / 4); g.closePath(); g.fillStyle = i % 2 ? raw('#4a9bea') : raw('#ffffff'); g.fill(); } };
    badge(T(0, 0.905), 0.034);
    // the lights: a dark red lens that runs from the boot lid round on to the wing, and in it two glowing Ls, one inside the other
    for (const sg of [-1, 1]) { const M = (d, y) => T(sg * d, y), lens = curve([[0.43, 0.708], [0.7, 0.696], [0.98, 0.694], [1.1, 0.712], [1.2, 0.8], [1.3, 0.925], [1.1, 0.932], [0.85, 0.92], [0.58, 0.885], [0.5, 0.8], [0.43, 0.708]], M, 6);
      path(lens); g.fillStyle = dusk ? raw('#5e0a12') : C('#8c1019'); g.fill(); g.strokeStyle = ink(); g.lineWidth = lw * 1.7; g.stroke(); g.save(); path(lens); g.clip();
      fill(curve([[0.55, 0.845], [0.8, 0.875], [1.24, 0.9], [1.24, 0.95], [0.5, 0.95]], M, 5), dusk ? raw('#a01b22', 0.9) : C('#d8434a', 0.9));
      const on = o.lights || dusk, el = (q, w, c) => { const m = curve(q, M, 8); stroke(m, c, w); }, L1 = [[1.21, 0.89], [1.13, 0.8], [1.06, 0.738], [0.95, 0.725], [0.49, 0.73]], L2 = [[1.08, 0.888], [1.02, 0.835], [0.95, 0.803], [0.85, 0.797], [0.56, 0.798]];
      for (const q of [L1, L2]) { el(q, s * 0.042, on ? raw('#ff2b1c') : C('#f0402f')); el(q, s * 0.017, on ? raw('#ffc27a') : C('#ff9a80')); } g.restore();
      if (on) { if (dusk) { S.glow(M(1.0, 0.78), 0.34, '#ff3420', 0.6); S.glow(M(0.65, 0.76), 0.24, '#ff3420', 0.4); } } }
    if (dusk) { const p = T(0.6, 0.2); S.pool(p[0] + (p[0] - x) * 0.06, p[2] - 0.35, 1.5 * K, 0.9 * K, '#ff3a24', 0.4); }

    // ---- the cabin: roof, rear screen, side glass
    fills(roofs(0.62, 3.25), C(PT.dark)); fills(roofs(1.46, 2.6), C(PT.deck)); fill(cabSide, C(PT.dark));
    { const q = []; const W1 = (l) => gw(l, roofY(l)); for (let i = 0; i <= 12; i++) q.push(crown(1.45, side * W1(1.45) * (0.88 - 1.76 * i / 12))); q.push(...run(l => crown(l, -side * W1(l) * 0.88), 1.45, 0.7, 10)); for (let i = 0; i <= 12; i++) q.push(crown(0.68, -side * W1(0.68) * (0.88 - 1.76 * i / 12))); q.push(...run(l => crown(l, side * W1(l) * 0.88), 0.7, 1.45, 10));
      path(q); g.fillStyle = C(dusk ? '#1c2230' : '#2c3b4b'); g.fill(); g.save(); g.clip(); // the seats' tops behind the glass, the sky lying across it
      for (const w of [-0.34, 0.34]) { const p = P(Q(1.32, 1.12, w)); g.fillStyle = C('#a86b42'); g.beginPath(); g.ellipse(p[0], p[1], s * 0.12, s * 0.085, 0, 0, TAU); g.fill(); g.strokeStyle = ink(0.9); g.lineWidth = lw; g.stroke(); }
      fill([crown(1.5, side * 0.62), crown(1.5, -side * 0.1), crown(0.62, side * 0.25), crown(0.62, side * 0.75)], raw(dusk ? '#8fa3cc' : '#cfe6f7', dusk ? 0.22 : 0.42)); fill([crown(1.5, -side * 0.25), crown(1.5, -side * 0.38), crown(0.62, -side * 0.12), crown(0.62, side * 0.06)], raw(dusk ? '#8fa3cc' : '#cfe6f7', dusk ? 0.16 : 0.3)); g.restore(); path(q); g.strokeStyle = ink(); g.lineWidth = lw * 1.5; g.stroke();
      stroke(run(l => crown(l, side * W1(l) * 0.97), 0.72, 2.6, 24), C(PT.hi, 0.55), lw * 1.3); }
    // shark fin
    { const f = [crown(1.56, 0), crown(1.86, 0)], q = [f[0], [f[0][0], f[0][1] + 0.075, f[0][2]].map((v, i) => i === 1 ? v : lerp(f[0][i], f[1][i], 0.1)), [0, 1, 2].map(i => i === 1 ? f[0][1] + 0.05 : lerp(f[0][i], f[1][i], 0.5)), f[1]]; path(q); g.fillStyle = C(PT.deep); g.fill(); g.strokeStyle = ink(); g.lineWidth = lw * 1.5; g.stroke(); }
    // the side glass, one long door pane and the small one behind it, ending in the kink
    const DLO = [[3.0, 0.968], [2.78, 1.12], [2.58, 1.235], [2.38, 1.305], [2.1, 1.328], [1.8, 1.318], [1.5, 1.27], [1.24, 1.17], [1.06, 1.075], [1.035, 1.045], [1.07, 1.03], [1.2, 1.022]];
    const dloP = [...curve(DLO.slice(0, 9), G, 6), G(1.035, 1.047), G(1.065, 1.03), G(1.2, 1.006), ...run(l => G(l, lerp(1.006, 0.962, (l - 1.2) / 1.8)), 1.3, 3.0, 12)];
    path(dloP); g.strokeStyle = ink(); g.lineWidth = lw * 1.6 + s * 0.05; g.stroke(); g.strokeStyle = C(dusk ? '#8b93a0' : '#a4adb8'); g.lineWidth = s * 0.03 + lw * 0.4; g.stroke();
    path(dloP); g.fillStyle = C(dusk ? '#131620' : '#1d2630'); g.fill(); g.save(); g.clip();
    const TAN = '#c07c4c', TANs = '#8f5632', seat = (l, k) => { const q = (pts) => curve(pts.map(([p, y]) => [l + p * k, y]), (u, y) => Q(u, y, side * 0.42), 5); for (const [pts, c] of [[[[-0.12, 0.9], [-0.2, 1.08], [-0.16, 1.14], [0.02, 1.12], [0.12, 0.9]], TAN], [[[-0.23, 1.15], [-0.25, 1.24], [-0.17, 1.285], [-0.07, 1.26], [-0.06, 1.16], [-0.14, 1.135], [-0.23, 1.15]], TAN]]) { const r = q(pts); path(r); g.fillStyle = C(c); g.fill(); g.strokeStyle = ink(0.9); g.lineWidth = lw; g.stroke(); } fill(q([[-0.12, 0.9], [-0.2, 1.08], [-0.16, 1.14], [-0.1, 1.12], [-0.06, 0.9]]), C(TANs)); };
    seat(1.36, 0.8); seat(2.27, 1.05);
    if (!o.smash) { fill([G(2.95, 0.96), G(2.62, 0.96), G(2.05, 1.36), G(2.4, 1.36)], raw(dusk ? '#9fb2d8' : '#dff1fd', dusk ? 0.2 : 0.4)); fill([G(2.45, 0.96), G(2.36, 0.96), G(1.8, 1.36), G(1.9, 1.36)], raw(dusk ? '#9fb2d8' : '#dff1fd', dusk ? 0.16 : 0.3)); } fill([G(1.5, 0.98), G(1.36, 0.98), G(1.0, 1.3), G(1.14, 1.3)], raw(dusk ? '#9fb2d8' : '#dff1fd', dusk ? 0.2 : 0.38));
    g.restore();
    // the pillar between them, then the window that's been put through: teeth of glass all round a black hole
    const BP = [[1.86, 0.98], [1.78, 0.98], [1.7, 1.34], [1.77, 1.34]];
    if (o.smash) { const r = rng(o.smash), dr = [[2.94, 0.972], [2.72, 1.14], [2.52, 1.25], [2.3, 1.305], [2.05, 1.32], [1.8, 1.31], [1.88, 0.992], [2.4, 0.98]], c0 = [2.28, 1.12], out = []; for (let i = 0; i < dr.length; i++) { const A = dr[i], B = dr[(i + 1) % dr.length], n = Math.max(2, Math.round(Math.hypot(B[0] - A[0], B[1] - A[1]) / 0.17)); for (let j = 0; j < n; j++) out.push([lerp(A[0], B[0], j / n), lerp(A[1], B[1], j / n)]); }
      const teeth = out.map((p, i) => { const k = i % 2 ? 0.9 + r() * 0.04 : [0.34, 0.6, 0.45][(i >> 1) % 3] + r() * 0.08; return [c0[0] + (p[0] - c0[0]) * k, c0[1] + (p[1] - c0[1]) * k]; }), gls = dusk ? raw('#cfe0f5') : raw('#e9f8ff');
      g.beginPath(); for (const ring of [out, teeth]) { ring.forEach((p, i) => { const q = P(G(p[0], p[1])); i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]); }); g.closePath(); } g.fillStyle = gls; g.fill('evenodd'); path(teeth.map(p => G(p[0], p[1]))); g.strokeStyle = ink(); g.lineWidth = lw * 1.25; g.stroke();
      for (let i = 0; i < teeth.length; i += 6) stroke([G(...teeth[i]), G(lerp(teeth[i][0], out[i][0], 0.95), lerp(teeth[i][1], out[i][1], 0.95))], ink(0.55), lw * 0.8); }
    path(BP.map(p => G(...p))); g.fillStyle = C('#101217'); g.fill(); g.strokeStyle = ink(); g.lineWidth = lw * 0.8; g.stroke(); path(dloP); g.strokeStyle = ink(); g.lineWidth = lw * 1.1; g.stroke();
    stroke(run(l => G(l, top(l) - 0.012), 0.8, 3.2, 20), ink(0.9), lw * 1.2);
    // door mirror
    { const c = N(2.93, 1.0, 0.1), p = P(c); stroke([N(2.9, 0.955), c], ink(), s * 0.05); g.beginPath(); g.ellipse(p[0], p[1], s * 0.095, s * 0.066, 0.1, 0, TAU); g.fillStyle = C(PT.dark); g.fill(); g.strokeStyle = ink(); g.lineWidth = lw * 1.5; g.stroke(); g.beginPath(); g.ellipse(p[0], p[1] - s * 0.02, s * 0.065, s * 0.022, 0.1, 0, TAU); g.fillStyle = C(PT.hi, 0.8); g.fill(); }

    // ---- the wheels: big rims, thin tyres, five pairs of spokes over the dark
    for (const l of [RW, FW]) { const hw = halfW(l), w = side * hw * 0.985, ar = run(t => N(l + Math.cos(t) * (R + 0.035), Math.max(0.2, R + Math.sin(t) * (R + 0.035))), -0.45, Math.PI + 0.45, 30); path(ar); g.fillStyle = col('#08090c', 'W'); g.fill(); g.strokeStyle = ink(); g.lineWidth = lw * 1.5; g.stroke();
      for (const k of [0.84, 0.92, 1]) { path(disc(l, w * k, R)); g.fillStyle = col('#191a20', 'W'); g.fill(); } g.strokeStyle = ink(); g.lineWidth = lw * 1.5; g.stroke(); const rr = 0.272; path(disc(l, w, rr)); g.fillStyle = C('#0d0f13'); g.fill(); g.strokeStyle = C('#e3e8ed'); g.lineWidth = s * 0.022; g.stroke(); path(disc(l, w * 0.9, 0.16)); g.fillStyle = C('#4d535c'); g.fill();
      const e = (t, r) => Q(l + Math.cos(t) * r, R + Math.sin(t) * r, w); for (let i = 0; i < 5; i++) { const t = i / 5 * TAU + 0.3; for (const q of [-1, 1]) { const sp = [e(t + q * 0.05, 0.05), e(t + q * 0.06, 0.12), e(t + q * 0.09, 0.2), e(t + q * 0.12, rr), e(t + q * 0.29, rr), e(t + q * 0.27, 0.2), e(t + q * 0.34, 0.12), e(t + q * 0.7, 0.06)]; path(sp); g.fillStyle = C(q > 0 ? '#eef1f4' : '#c3cad2'); g.fill(); g.strokeStyle = ink(0.85); g.lineWidth = lw * 0.7; g.stroke(); } }
      path(disc(l, w, 0.062)); g.fillStyle = C('#c9d0d7'); g.fill(); g.strokeStyle = ink(); g.lineWidth = lw * 0.8; g.stroke(); badge(Q(l, R, w), 0.03); }

    // ---- what was the window, on the ground under the door
    if (o.smash) { const r = rng(o.smash + 5), lc = 2.35, A = []; for (let i = 0; i < 64; i++) { const u = (r() + r() + r()) / 1.5 - 1, w = HW + 0.12 + r() * r() * 1.7; A.push([lc + u * 1.2, w, r(), r()]); } const q = Q(lc, 0, side * (HW + 0.7)); S.gell(q[0], q[2], 1.25 * K, 0.7 * K, dusk ? raw('#ffdc9a', 0.3) : raw('#ffffff', 0.32)); A.sort((p, q2) => P(Q(p[0], 0, side * p[1]))[1] - P(Q(q2[0], 0, side * q2[1]))[1]);
      for (const [l, w, u, b] of A) { const p = P(Q(l, 0, side * w)), k = s * (0.04 + u * 0.075), q2 = [[-k, 0], [-k * 0.3, -k * (0.5 + b * 0.55)], [k * (0.5 + b * 0.5), -k * 0.35], [k * 0.8, k * 0.12], [0, k * 0.22]]; g.beginPath(); q2.forEach((v, i) => i ? g.lineTo(p[0] + v[0], p[1] + v[1]) : g.moveTo(p[0] + v[0], p[1] + v[1])); g.closePath(); g.strokeStyle = ink(0.9); g.lineWidth = Math.max(lw * 0.9, 0.9 * U); g.stroke(); g.fillStyle = dusk ? raw(['#ffe7b4', '#c9d9f2', '#fff6dc'][Math.floor(b * 3)]) : raw(['#ffffff', '#c4e6f7', '#e6f6fd'][Math.floor(b * 3)]); g.fill(); }
      const star = (p, q2, al) => { g.fillStyle = raw(dusk ? '#fff3c8' : '#ffffff', al); g.beginPath(); for (let i = 0; i < 8; i++) { const t = i / 8 * TAU, e = i % 2 ? q2 * 0.16 : q2; g[i ? 'lineTo' : 'moveTo'](p[0] + Math.cos(t) * e, p[1] + Math.sin(t) * e); } g.closePath(); g.fill(); if (dusk) S.glows.push([p, q2 * 1.6, '#ffdf9a', 0.5]); };
      for (const [l, w, k] of [[lc - 0.6, 0.3, 0.17], [lc + 0.25, 1.05, 0.22], [lc + 0.85, 0.25, 0.14]]) star(P(Q(l, 0.03, side * (HW + w))), s * k, 1); }
  };
})();
