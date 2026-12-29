// HOW EACH ATTACK CARD MOVES (js/attackcards.js plays them; the pieces are drawn in tools/cards/pieces.mjs). One function a card:
// A.p(piece, { in, out }), A.g (a group), A.word (letter by letter), A.win (a window that opens), A.ribbon (rides a wave), A.film.
// in(t): where a piece is t seconds after the card came up (0 to 3.4; it's told to go at about 2). out(u): from wherever it's got
// to, u seconds after it was told to go (0 to 0.3). Card units are a phone's pixels (390 across), 0, 0 the middle, y down.
const { sin, cos, exp, min, max, abs, PI, sqrt, floor, round } = Math, TAU = PI * 2;
const cl = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, R = (t, a, b) => cl((t - a) / (b - a)), io = (u) => u * u * (3 - 2 * u), out3 = (u) => 1 - (1 - u) ** 3, out2 = (u) => 1 - (1 - u) ** 2, mix = (a, b, u) => a + (b - a) * u;
// 0 to 1 on a spring: past it, back, and settled (f: how quick, z: how soon it stops)
const sp = (t, f = 3.2, z = 0.38) => { if (t <= 0) return 0; const w = TAU * f, d = w * sqrt(1 - z * z); return 1 - exp(-z * w * t) * (cos(d * t) + z * w / d * sin(d * t)); };
const tw = (t, a, f = 6, k = 7) => t <= 0 ? 0 : a * exp(-k * t) * sin(TAU * f * t);      // a knock: it shivers and stops
const hop = (t, t0, h, d) => { const u = (t - t0) / d; return u <= 0 || u >= 1 ? 0 : -4 * h * u * (1 - u); };      // up and down again
const hit = (t, L) => { let s = 0; for (const [a, k] of L) { const q = t - a; if (q > 0) s += k * (q < 0.03 ? q / 0.03 : exp(-13 * (q - 0.03)) * cos(TAU * 4.2 * (q - 0.03))); } return s; };      // squashed by each landing
const squash = (s) => ({ sx: 1 + s * 0.8, sy: 1 - s });
const bell = (v) => exp(-v * v), pop = (t, t0, f = 3.4, z = 0.4) => max(0, sp(t - t0, f, z));
const seed = (a) => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
// the line under it: pops up from below, sways to a stop
const tag = (A, n, x, y, r, t0, par, out) => A.p(n, { par, x, y, r, at: [A.art[n][4] + A.art[n][2] / 6, 4], in: (t) => ({ s: pop(t, t0, 3.2, 0.42), y: 16 * (1 - out3(R(t, t0, t0 + 0.2))), r: tw(t - t0 - 0.05, 7, 2.6, 5) }), out: out || ((u) => ({ s: 1 - io(R(u, 0.02, 0.2)), y: 10 * R(u, 0, 0.2) })) });
// loose bits thrown out of a spot: they fly, turn, fall and fade
const bits = (A, L, n, sd, o) => { const q = seed(sd); for (let i = 0; i < n; i++) { const t0 = o.t0 + (o.late || 0) * q(), a = (o.a + (q() - 0.5) * o.fan) / 57.2958, v = o.v * (0.6 + 0.6 * q()), life = o.life * (0.75 + 0.5 * q()), g = o.g || 0, w = (q() - 0.5) * 2 * (o.spin || 0), s = (o.s || 1) * (0.65 + 0.6 * q()), x0 = o.x + (q() - 0.5) * (o.w || 0), y0 = o.y + (q() - 0.5) * (o.h || 0), dr = o.drag || 0, r0 = q() * 360;
  A.p(L[i % L.length], { par: o.par, at: [0, 0], in: (t) => { const u = t - t0; if (u <= 0 || u >= life) return { x: x0, y: y0, s: 0, o: 0 }; const d = dr ? (1 - exp(-dr * u)) / dr : u; return { x: x0 + cos(a) * v * d, y: y0 + sin(a) * v * d + g * u * u / 2, r: (o.keep ? 0 : r0) + w * u, s: s * min(1, u / 0.06), o: min(1, (life - u) / (life * 0.35)) }; }, out: o.out || ((u) => ({ o: 1 - R(u, 0, 0.15) })) }); } };

export const MOVES = {
  // TOMMY: the strip rips across like paper; the ball drops in, two bounces, rolls to its place; the letters hop as it lands
  trip(A) {
    const L = [[0.42, 1], [0.7, 0.5], [0.87, 0.2], [1.74, 0.6]], W = 504, g = A.g({ y: 3, r: -4, in: (t) => ({ r: tw(t - 0.42, 1.3, 5, 6), y: tw(t - 0.42, 5, 5, 8) }) });
    const p = (t) => W * (0.27 * out2(R(t, 0, 0.07)) + 0.36 * out2(R(t, 0.09, 0.17)) + 0.37 * out2(R(t, 0.19, 0.29)));
    const s = A.g({ par: g, out: (u) => ({ x: -540 * R(u, 0.07, 0.28) ** 2 }) });
    const w = A.win({ x: -252, y: -110, w: W, h: 210 }, { par: s, p }); A.p('strip', { par: w });
    A.p('curl', { par: s, in: (t) => ({ x: -252 + p(t), sx: 1 - 0.45 * R(t, 0, 0.29), r: 5 * sin(t * 60) * (1 - R(t, 0.2, 0.3)), o: 1 - R(t, 0.27, 0.33) }) });
    bits(A, ['scrap'], 5, 4, { par: s, x: 20, w: 320, y: -40, h: 50, t0: 0.05, late: 0.2, a: -50, fan: 80, v: 300, g: 1000, life: 0.6, spin: 600, s: 1.2 });
    const X = (t) => t < 0.42 ? mix(-8, -44, R(t, 0.14, 0.42)) : t < 0.7 ? mix(-44, -88, R(t, 0.42, 0.7)) : -112 + 24 * exp(-(t - 0.7) * 5) * cos((t - 0.7) * 7) + (t > 1.8 ? 3 * sin((t - 1.8) * 3.2) * R(t, 1.8, 2.1) : 0);
    const Y = (t) => t < 0.42 ? -500 * (1 - R(t, 0.14, 0.42) ** 2) : hop(t, 0.42, 88, 0.28) + hop(t, 0.7, 24, 0.17) + hop(t, 1.4, 50, 0.34);
    const lt = A.letters('T');
    A.p('swish', { par: s, in: (t) => ({ x: 26 * (1 - out3(R(t, 0.86, 1.1))), o: R(t, 0.86, 1) }) });
    const b = A.g({ par: g, y: 8, in: (t) => ({ x: X(t), y: Y(t) }), out: (u) => ({ x: -300 * R(u, 0.05, 0.25), y: -150 * sin(PI * 0.62 * R(u, 0.05, 0.25)) }) });
    const q = A.g({ par: A.g({ par: b, y: 52, in: (t) => squash(hit(t, L.map(([a, k]) => [a, k * 0.34])) + 0.16 * sin(PI * R(t, 1.26, 1.42))), out: (u) => ({ ...squash(0.3 * sin(PI * R(u, 0, 0.1))) }) }), y: -52 });
    A.p('ball', { par: q }); A.p('marks', { par: q, in: (t) => ({ r: (X(t) + 112) / 52 * 57.3 + 14 }), out: (u) => ({ r: -330 * R(u, 0.05, 0.25) }) }); A.p('shine', { par: q });
    A.word('T', (i) => { const d = 0.03 + (lt[i] + 60) / 1500; return { in: (t) => { let y = 0, k = 0; for (const [a, m] of L) { y += hop(t, a + d, 30 * m, 0.24); k += hit(t, [[a + d + 0.24, 0.16 * m]]); } return { y, r: (i % 2 ? 1 : -1) * y * 0.22, ...squash(k) }; } }; }, w);
    A.p('sub', { par: w, in: (t) => ({ y: 12 * (1 - out3(R(t, 0.46, 0.64))), o: R(t, 0.46, 0.58) }) });
  },
  // NOAH: the turf tears in, the ball spirals right across, flattens his name on the way and thumps into its place; the name gets up
  tackle(A) {
    const T = 0.5, g = A.g({ y: 5, r: -3, in: (t) => ({ y: tw(t - T, 9, 5.5, 8), r: tw(t - T, 1.6, 5, 7) }) });
    const s = A.g({ par: g, in: (t) => ({ x: -520 * (1 - 0.42 * out2(R(t, 0, 0.09)) - 0.34 * out2(R(t, 0.1, 0.19)) - 0.24 * out2(R(t, 0.2, 0.3))) + tw(t - 0.27, 9, 4, 9), r: -2.5 * (1 - R(t, 0, 0.3)) }), out: (u) => ({ x: -560 * R(u, 0.05, 0.29) ** 2 }) });
    bits(A, ['clod', 'blade', 'blade'], 9, 3, { par: g, x: 104, w: 60, y: 6, t0: T, a: -90, fan: 150, v: 300, g: 900, life: 0.85, spin: 500, s: 1.1 });
    bits(A, ['blade', 'clod'], 6, 8, { par: g, x: -60, w: 260, y: -40, t0: 0.05, late: 0.2, a: -40, fan: 60, v: 220, g: 800, life: 0.6, spin: 500 });
    A.p('turf', { par: s });
    const N = A.letters('N'), bx = (t) => -340 + 456 * R(t, 0.16, T), when = (x) => 0.16 + (x + 340 - 34) / 456 * (T - 0.16);
    A.word('N', (i) => { const a = when(N[i]), up = 0.62 + i * 0.055; return { in: (t) => { const f = out2(R(t, a, a + 0.1)); return { r: 74 * f * (1 - sp(t - up, 2.7, 0.3)) + tw(t - a - 0.1, 5, 7, 12) * (t < up ? 1 : 0) + 2.6 * sin(t * 5.2 - i * 0.9) * R(t, 1.25, 1.6), y: hop(t, up, 12, 0.2) + tw(t - T, 5, 6, 9) }; } }; }, s);
    const f = (t) => 1.25 - 0.25 * R(t, 0.2, T), b = A.g({ par: g, x: 116, y: -34, r: 24, in: (t) => ({ x: bx(t) - 116 + tw(t - T, 9, 6, 9), y: -120 * (1 - R(t, 0.16, 0.34)) ** 2 + 16 * sin(PI * R(t, 0.3, T)) + tw(t - T, 7, 5, 8), r: mix(0, -14, 1 - R(t, 0.16, 0.42)) + tw(t - T, 16, 3.4, 5) + 4 * sin((t - 1) * 3.8) * R(t, 1, 1.4), s: f(t), ...squash(hit(t, [[T, -0.2]])) }), out: (u) => ({ x: 300 * R(u, 0.02, 0.26), y: -330 * R(u, 0.02, 0.26) ** 0.9, r: 0 }) });
    const ph = (t) => -TAU * 3.5 * (1 - R(t, 0.16, 0.66)) ** 1.5;      // (spinning along its length: the laces come round and go under)
    A.p('ball', { par: b, out: (u) => ({ r: 500 * R(u, 0, 0.3) }) }); A.p('laces', { par: b, in: (t) => { const a = ph(t); return { y: 27 * sin(a), sy: max(0.05, cos(a)), o: cos(a) > 0.05 ? 1 : 0 }; }, out: (u) => ({ r: 500 * R(u, 0, 0.3) }) });
    tag(A, 'pill', 0, 54, -1, 0.66, s, () => ({}));
  },
  // AIDAN O: the bar towel unrolls, two pints slide in along the bar and lean in to each other, slopping
  beer(A) {
    const g = A.g({ y: 3, r: -2 }), W = 420, p = (t) => W * out2(R(t, 0.02, 0.36)), po = (u) => W * (1 - io(R(u, 0.03, 0.27)));
    const flap = (x, t) => tw(t - 0.3 - (210 - x) / 1600, 9, 3.4, 4.5) * (0.4 + (x + 210) / 420) + 1.8 * sin(x / 60 - t * 4) * R(t, 0.4, 0.8);
    const w = A.win({ x: -210, y: -90, w: W, h: 180 }, { par: A.win({ x: -210, y: -90, w: W, h: 180 }, { par: g, out: po }), p });
    A.ribbon('towel', 10, flap, { par: w });
    A.p('roll', { par: g, in: (t) => ({ x: -210 + p(t), sx: 1.35 - 0.95 * R(t, 0.02, 0.36), sy: 1.04, o: t < 0.36 ? 1 : 0, y: 2 * sin(t * 50) * (1 - R(t, 0.2, 0.36)) }) });
    A.p('roll', { par: g, o: 1, in: () => ({ x: 0 }), out: (u) => ({ x: -210 + po(u), sx: 0.35 + 1.1 * R(u, 0.03, 0.27), o: u > 0.01 && u < 0.27 ? 1 : 0 }) }).style.opacity = 1;
    for (const d of [-1, 1]) { const X = d < 0 ? -142 : 148, t0 = d < 0 ? 0.12 : 0.2, T = t0 + 0.32, lean = (t) => io(R(t, 0.98, 1.14)) * (1 - sp(t - 1.26, 2.6, 0.3)) + 0.55 * io(R(t, 1.62, 1.76)) * (1 - sp(t - 1.86, 2.6, 0.3));
      const x = (t) => d * 300 * (1 - out3(R(t, t0, T))) * (1 - 0.06 * R(t, t0, T)), b = A.g({ par: g, x: X, y: 34, r: d * 8, in: (t) => ({ x: x(t) + tw(t - T + 0.04, -d * 7, 3.2, 7) - d * 9 * lean(t), r: d * 22 * sin(PI * R(t, t0, T)) * (1 - R(t, t0, T)) - d * tw(t - T + 0.06, 15, 2.8, 5) - d * 20 * lean(t) + 1.6 * sin(t * 3 + d) * R(t, 0.8, 1.2) }), out: (u) => ({ x: d * 330 * R(u, 0.02, 0.24) ** 2, r: d * 16 * sin(PI * R(u, 0, 0.2)) }) });
      const f = A.g({ par: b, y: -46 }); A.p('glass', { par: f });
      A.p('foam', { par: f, in: (t) => { const a = tw(t - T + 0.05, d * 7, 3.6, 4.5) - d * 4 * (lean(t) - lean(t - 0.09)); return { x: a, k: -a * 1.2, sy: 1 + abs(a) * 0.025 + tw(t - T, 0.12, 4, 6) }; } });
      bits(A, ['drip'], 4, 11 + d, { par: g, x: X - d * 22, w: 22, y: -52, t0: T - 0.05, late: 0.08, a: -90 - d * 38, fan: 40, v: 230, g: 900, life: 0.55, keep: true, s: 0.9 });
      bits(A, ['drip'], 2, 17 + d, { par: g, x: X - d * 26, w: 12, y: -50, t0: 1.2, late: 0.06, a: -90 - d * 30, fan: 30, v: 190, g: 900, life: 0.5, keep: true, s: 0.8 }); }
    tag(A, 'pill', 0, 61, -2, 0.52);
  },
  // HARRY: his photo pops up, the message grows out of it, the dots type away, a heart floats up and beats
  dating(A) {
    const F = [-143, -19], home = (x, y, a, b) => (u) => { const k = io(R(u, a, b)); return { x: (F[0] - x) * k, y: (F[1] - y) * k, s: 1 - k }; };
    A.p('msg', { in: (t) => ({ sx: pop(t, 0.13, 3.1, 0.62), sy: pop(t, 0.14, 3.1, 0.55) }), out: home(-121, 27, 0.05, 0.22) });
    A.word('H', (i) => ({ in: (t) => ({ s: pop(t, 0.27 + i * 0.035, 3.8, 0.36), y: 14 * (1 - out3(R(t, 0.27 + i * 0.035, 0.45 + i * 0.035))) }), out: (u) => ({ o: 1 - R(u, 0.02, 0.1), y: 0 }) }));
    const beat = (t) => { const q = (t - 1.02) % 0.72; return t < 1.02 ? 0 : 0.2 * bell((q - 0.06) / 0.05) + 0.13 * bell((q - 0.22) / 0.06); };
    const tray = A.g({ x: -103, y: 101, in: (t) => ({ sx: pop(t, 0.42, 3.2, 0.55), sy: pop(t, 0.43, 3.2, 0.5) }), out: home(-103, 101, 0, 0.16) });
    A.p('tray', { par: tray, x: 103, y: -101 });
    for (let i = 0; i < 3; i++) A.p('d' + i, { par: tray, x: 54 + i * 33, y: -43, in: (t) => { const q = ((t - 0.62) * 1.55 - i * 0.17), v = t < 0.62 ? 0 : max(0, sin(TAU * q)); return { s: pop(t, 0.5 + i * 0.06, 4, 0.4) * (1 + 0.12 * v), y: -11 * v }; } });
    const fl = (t) => out2(R(t, 0.5, 1.02)); A.p('heart', { x: 147, y: -75, r: 14, in: (t) => { const f = fl(t); return { x: -46 * (1 - f) + 14 * sin(f * TAU) * (1 - f), y: 118 * (1 - f) + (t > 1.02 ? 2.5 * sin((t - 1.02) * 3) : 0), r: 26 * sin(f * TAU * 1.1) * (1 - f), s: (0.15 + 0.85 * f) * (1 + beat(t)) * R(t, 0.5, 0.56) }; }, out: home(147, -75, 0, 0.18) });
    bits(A, ['heart'], 5, 6, { x: 60, w: 190, y: -78, t0: 0.6, late: 1.1, a: -90, fan: 26, v: 95, life: 1, s: 0.34, spin: 60, keep: true });
    A.p('face', { x: F[0], y: F[1], in: (t) => ({ s: pop(t, 0, 3.6, 0.36), r: tw(t - 0.05, 12, 2.6, 5) + 3 * sin((t - 0.7) * 5) * R(t, 0.7, 1) }), out: (u) => ({ s: u < 0.18 ? 1 + 0.16 * io(R(u, 0.08, 0.18)) : 1.16 * (1 - io(R(u, 0.18, 0.3))) }) });
  },
  // ETHAN: the can flies in shaking, cracks open, and the lot pours out right across the screen
  pepsi(A) {
    const C = 0.36, cam = A.g({ in: (t) => ({ x: tw(t - C, 5, 8, 9), y: tw(t - C, 4, 7, 9) }) }), roll = (x, t) => (4 + 12 * exp(-max(0, t - 0.4) * 3.4)) * sin(x / 52 - t * 6.4), pour = (t) => 500 * (1 - out3(R(t, C, 0.66)));
    const w = A.ribbon('wave', 13, roll, { par: cam, y: 0, in: (t) => ({ x: -pour(t) + tw(t - 0.62, 12, 2.4, 4), o: t < C ? 0 : 1, sy: 1 + 0.25 * (1 - R(t, C, 0.6)) }), out: (u) => ({ x: 560 * R(u, 0.03, 0.28) ** 2 }) });
    const E = A.letters('E'); A.word('E', (i) => ({ in: (t) => { const a = 0.45 + i * 0.035, k = sp(t - a, 2.6, 0.32); return { y: 46 * (1 - k) + roll(E[i], t) * 1.3, r: tw(t - a, i % 2 ? 16 : -16, 2.4, 4) + 0.55 * (roll(E[i] + 9, t) - roll(E[i] - 9, t)), s: 0.12 + 0.88 * out2(R(t, a, a + 0.16)), o: R(t, a, a + 0.03) }; }, out: (u) => ({ x: 560 * R(u, 0.03 + (4 - i) * 0.006, 0.28) ** 2, y: -10 * sin(PI * R(u, 0, 0.2)) }) }), cam);
    const b = seed(31); for (let i = 0; i < 11; i++) { const x = -80 + b() * 270, per = 0.95 + b() * 0.5, off = b(), s = 0.55 + b() * 0.75, up = 120 + b() * 60, z = b() * 6; A.p('b' + i % 2, { par: cam, at: [0, 0], in: (t) => { const a = 0.6 + off * 0.35; if (t < a) return { s: 0, o: 0, x, y: 0 }; const u = ((t - a) / per + (off > 0.5 ? 0.35 : 0)) % 1; return { x: x + 7 * sin(u * 9 + z), y: 10 - up * u, s: s * min(1, u * 9) * (u > 0.93 ? 1 + (u - 0.93) * 6 : 1), o: u > 0.93 ? 1 - (u - 0.93) / 0.07 : u < 0.02 ? 0 : 1 }; }, out: (u) => ({ o: 1 - R(u, 0, 0.12), y: -40 * u }) }); }
    bits(A, ['b0', 'b1'], 12, 5, { par: cam, x: -66, y: -72, t0: C, late: 0.16, a: -42, fan: 70, v: 460, g: 900, life: 0.75, s: 1, keep: true });
    const rat = (t) => R(t, 0.02, 0.2) * (1 - R(t, C, C + 0.03)); A.p('can', { x: -131, y: -35, r: 62, in: (t) => { const f = out3(R(t, 0, 0.24)); return { x: -230 * (1 - f) + 6 * sin(t * 83) * rat(t) + tw(t - C, -20, 3, 6) + 2 * sin(t * 40) * exp(-max(0, t - C) * 1.5) * (t > C ? 1 : 0), y: 150 * (1 - f) + 5 * cos(t * 97) * rat(t) + tw(t - C, 12, 3, 6) + 3 * sin(t * 3.1) * R(t, 0.8, 1.2), r: -200 * (1 - f) + 6 * sin(t * 71) * rat(t) + tw(t - C, -16, 2.8, 5), ...squash(-0.1 * rat(t) * R(t, 0.2, C)) }; }, out: (u) => ({ x: -260 * R(u, 0.04, 0.27) ** 2, y: 170 * R(u, 0.04, 0.27) ** 2, r: -20 * R(u, 0, 0.3) }), par: cam });
    A.p('pop', { par: cam, x: -69, y: -68, in: (t) => ({ s: t < C ? 0 : 1.5 * sin(PI * min(1, (t - C) / 0.19) ** 0.6), r: 120 * (t - C), o: t < C || t > C + 0.19 ? 0 : 1 }) });
    tag(A, 'pill', 0, 65, 0, 0.7, cam);
  },
  // CONNOR: the disc spins in, the three of them jig, one after another, clovers burst out and float down
  jig(A) {
    const N = ['k1', 'k2', 'l1', 'l2', 'hc'], SEQ = [0, 1, 1, 0, 2, 3, 3, 2, 4, 4, 0, 1, 2, 3, 0, 1, 1, 0, 2, 3, 3, 2], B = 0.115, q = seed(12);
    const clover = (i) => { const two = i >= 13, t0 = (two ? 1.12 : 0.27) + q() * 0.07, a = (two ? -90 + (i - 14.5) * 34 : -218 + i * 21.3) / 57.3, far = 172 + q() * 44, sz = 0.75 + q() * 0.6, w = (q() - 0.5) * 500, z = q() * 6, r0 = q() * 360, fall = 46 + q() * 34; A.p('clover', { at: [0, 0], in: (t) => { const u = t - t0; if (u <= 0) return { y: -31, s: 0, o: 0 }; const d = 1 - exp(-6.5 * u), f = max(0, u - 0.22); return { x: cos(a) * far * d + 15 * sin(u * 4.2 + z) * R(u, 0.3, 0.7), y: -31 + sin(a) * far * d + fall * f * f / (f + 0.25), r: r0 + w * d * 0.5 + 34 * sin(u * 4.2 + z) * R(u, 0.2, 0.6), s: sz * out3(R(u, 0, 0.14)), o: 1 - R(u, 1.75, 2.1) }; }, out: (u) => ({ o: 1 - R(u, 0.08, 0.28), y: 90 * u, s: 1 - 0.3 * R(u, 0, 0.3) }) }); };
    for (let i = 0; i < 17; i++) clover(i);      // (behind the three of him: never over a face)
    A.p('disc', { y: -31, in: (t) => ({ r: -620 * (1 - out3(R(t, 0, 0.42))) + tw(t - 0.36, 9, 2.8, 6), s: pop(t, 0, 2.9, 0.46) + (t > 0.5 ? 0.012 * sin((t - 0.3) / B * PI) : 0) }), out: (u) => ({ r: 400 * R(u, 0.04, 0.3) ** 2, s: 1 - io(R(u, 0.08, 0.3)) }) });
    A.p('swl', { in: (t) => ({ o: R(t, 0.5, 0.56) * (0.35 + 0.65 * abs(cos((t - 0.3) / B * PI / 4))), x: -4 * abs(sin((t - 0.3) / B * PI / 4)) }), out: (u) => ({ o: 1 - R(u, 0, 0.08) }) }); A.p('swr', { in: (t) => ({ o: R(t, 0.5, 0.56) * (0.35 + 0.65 * abs(sin((t - 0.3) / B * PI / 4))), x: 4 * abs(cos((t - 0.3) / B * PI / 4)) }), out: (u) => ({ o: 1 - R(u, 0, 0.08) }) });
    for (const [x, y, s, t0, late] of [[-108, 79, 0.8, 0.3, 2], [108, 79, 0.8, 0.36, 4], [0, 101, 1, 0.2, 0]]) { const k = (t) => max(0, (t - 0.42) / B - late), g = A.g({ x, y, in: (t) => { const n = k(t), u = n % 2 / 2; return { y: 70 * (1 - out3(R(t, t0, t0 + 0.2))) - (t > 0.42 + late * B ? 15 * s * sin(PI * u) : 0), s: pop(t, t0, 3.4, 0.5), ...squash(t > 0.42 + late * B ? 0.055 * exp(-u * 9) : 0) }; }, out: (u) => { const a = R(u, 0.02, 0.24); return { x: -x * io(a), y: -40 * sin(PI * a) - (y + 31) * io(a) + 60 * a, s: 1 - io(R(u, 0.08, 0.26)) }; } });
      A.film(N, (t) => SEQ[floor(k(t)) % SEQ.length], { par: g, scale: s, tint: x < 0 ? 'rgba(22,155,98,.17)' : x > 0 ? 'rgba(255,136,62,.17)' : null }); }
    A.p('plate', { at: [0, 110], in: (t) => ({ s: pop(t, 0.4, 3.2, 0.4), y: 50 * (1 - out3(R(t, 0.4, 0.62))) + (t > 0.7 ? -2.4 * abs(sin((t - 0.42) / B * PI / 2)) : 0) }), out: (u) => ({ y: 40 * R(u, 0, 0.2), s: 1 - io(R(u, 0.04, 0.22)) }) });
  },
  // LEWIS: a letter at a time, each bigger, the ! last with a stomp that shakes the card
  siu(A) {
    const T = [0.15, 0.245, 0.34, 0.44, 0.545, 0.74], HIT = [2, 3, 4, 5.5, 7, 0], S = T[5], g = A.g({ y: 3, in: (t) => ({ x: tw(t - S, 9, 9, 7), y: tw(t - S, 13, 6.5, 6.5), r: tw(t - S, -1.7, 6, 6) }) });
    const thud = (t) => T.reduce((y, a, i) => y + tw(t - a, HIT[i], 7, 11), 0);
    const bye = (d) => (u) => ({ x: 640 * R(u, d, d + 0.21) ** 2, sx: 1 + 0.25 * R(u, d, d + 0.21) });
    A.p('wedge', { par: g, at: [-216, 0], in: (t) => ({ x: -470 * (1 - out3(R(t, 0, 0.17))) + tw(t - 0.15, 16, 3.4, 8), y: thud(t), sy: 1 + tw(t - S, -0.1, 6, 7) }), out: bye(0.08) });
    bits(A, ['star'], 10, 21, { par: g, x: 118, w: 40, y: 34, t0: S, a: -90, fan: 170, v: 430, g: 900, life: 0.8, spin: 500, s: 1 });
    for (let i = 0; i < 6; i++) { const a = T[i], last = i === 5, D = last ? 0.15 : 0.11; A.p('c' + i, { par: g, in: (t) => { if (t < a - D) return { s: 0, o: 0, y: -80 }; const u = R(t, a - D, a), f = u * u; let y = thud(t) * 0.6; for (let j = i + 1; j < 6; j++) y += hop(t, T[j], j === 5 ? 16 : 4, 0.18);
      const sh = max(0, sin((t - 1.05) * TAU / 0.95 - i * 0.55)) ** 6 * R(t, 1.05, 1.2); return { y: (last ? -330 : -86) * (1 - f) + y - 5 * sh, s: mix(last ? 1.5 : 1.9, 1, f) + 0.09 * sh, r: (last ? 9 : (i % 2 ? 7 : -7)) * (1 - f), ...squash(hit(t, [[a, last ? 0.32 : 0.22]])), o: min(1, u * 3) }; }, out: bye(0.05 - i * 0.008) }); }
    tag(A, 'plate', 0, 0, 0, 0.5, g);
  },
  // IAN'S BARBECUE: it drops on its legs, the lid lifts on smoke and flames, the broccoli hops; the lid slams
  bbq(A) {
    const T = 0.22, O = 0.42, y0 = (t) => { const u = R(t, 0, T); return -545 * (1 - 0.4 * u - 0.6 * u * u) + hop(t, T, 16, 0.14); }, land = [[T, 0.2], [T + 0.14, 0.07]], open = (t) => sp(t - O, 2.7, 0.3), shut = (u) => R(u, 0, 0.08) ** 2;
    const g = A.g({ y: -9, in: (t) => ({ y: y0(t), r: tw(t - T, 1.8, 5, 8) }), out: (u) => ({ y: -26 * sin(PI * R(u, 0.09, 0.2)) + 700 * R(u, 0.15, 0.3) ** 2 }) });
    A.p('legs', { par: g, in: (t) => squash(hit(t, land)), out: (u) => squash(0.12 * sin(PI * R(u, 0.08, 0.16))) });
    const top = A.g({ par: g, in: (t) => ({ y: 60 * hit(t, land) }), out: (u) => ({ y: 10 * sin(PI * R(u, 0.08, 0.16)) }) }), fire = (t, p) => R(t, O - 0.02, O + 0.2) * (1 + 0.2 * sin(t * 19 + p) + 0.1 * sin(t * 31 + p * 2) + tw(t - O, 0.7, 2.2, 5));
    bits(A, ['puff'], 9, 14, { par: top, x: 0, w: 210, y: -6, t0: O, late: 1.3, a: -90, fan: 50, v: 120, life: 0.9, s: 1, keep: true, drag: 0.8 });
    A.p('fb', { par: top, x: 2, in: (t) => ({ sy: fire(t, 2) * 1.12, k: 4 * sin(t * 11) }), out: (u) => ({ sy: 1 - R(u, 0.02, 0.08) }) }); A.p('fa', { par: top, in: (t) => ({ sy: fire(t, 0), k: -4 * sin(t * 9 + 1) }), out: (u) => ({ sy: 1 - R(u, 0.02, 0.08) }) });
    bits(A, ['ember'], 9, 22, { par: top, x: 0, w: 220, y: -2, t0: O, late: 1.5, a: -90, fan: 44, v: 190, life: 0.8, s: 1, keep: true });
    A.p('lid', { par: top, y: -58, r: -7, in: (t) => { const q = open(t); return { y: 60 * (1 - q) + hop(t, T + 0.03, 12, 0.13) - 3 * sin((t - 0.8) * 6.5) * R(t, 0.8, 1.1), r: 7 * (1 - q) + tw(t - T, 4, 7, 9) + 1.3 * sin((t - 0.8) * 4.3) * R(t, 0.8, 1.1) }; }, out: (u) => ({ y: 60 * shut(u) - 7 * sin(PI * R(u, 0.08, 0.15)), r: 7 * shut(u) }) });
    A.p('bowl', { par: top, in: (t) => squash(0.5 * hit(t, land)) });
    for (const d of [-1, 1]) { const a = O + 0.05 + (d > 0 ? 0.07 : 0), H = [[a, 78, 0.38], ...Array.from({ length: 6 }, (_, i) => [a + 0.5 + i * 0.5 + (d > 0 ? 0.25 : 0), 22, 0.27])]; A.p('broc', { par: top, x: d * 88, y: -4, r: d * 13, in: (t) => ({ x: -d * 40 * (1 - out2(R(t, a, a + 0.38))), y: H.reduce((y, [b, h, l]) => y + hop(t, b, h, l), 0), s: R(t, a - 0.02, a + 0.08), r: -d * 300 * (1 - out2(R(t, a, a + 0.38))) + d * 9 * sin((t - a) * TAU) * R(t, 0.9, 1.1), ...squash(hit(t, H.map(([b, h, l]) => [b + l, h > 40 ? 0.26 : 0.14]))) }), out: (u) => ({ y: -34 * sin(PI * R(u, 0, 0.09)), x: -d * 30 * R(u, 0, 0.09), s: 1 - R(u, 0.04, 0.09) }) }); }
    tag(A, 'pill', 0, 0, 0, 0.56, top, () => ({}));
  },
  // IAN'S ROD: he casts, the line swings out, the hook catches the name and pulls it up into its place; the water rolls
  rod(A) {
    const C = 0.3, gone = (a, b) => (u) => ({ s: 1 - io(R(u, a, b)) }), c = A.g({ x: -15, y: -31, in: (t) => ({ s: pop(t, 0, 3.1, 0.44), r: tw(t - 0.42, 2, 4, 7) }), out: gone(0.14, 0.3) });
    A.p('sky', { par: c }); const w = A.win({ x: -127, y: -127, w: 254, h: 254, rad: 127 }, { par: c });
    A.p('w0', { par: w, in: (t) => ({ x: 18 * sin(t * 3), y: 60 * (1 - out3(R(t, 0.05, 0.4))) + 3 * sin(t * 5) }) });
    const man = A.g({ x: -45, y: 97, in: (t) => ({ y: 130 * (1 - out3(R(t, 0.08, 0.3))), s: pop(t, 0.08, 3.6, 0.5), r: -7 * io(R(t, 0.16, C)) * (1 - R(t, C, C + 0.09)) + 7 * R(t, C, C + 0.09) * (1 - sp(t - C - 0.09, 2.4, 0.4)) + (t > 1 ? 0.9 * sin((t - 1) * 3) * R(t, 1, 1.3) : 0) }), out: (u) => ({ s: 1 - io(R(u, 0.12, 0.28)), x: 30 * io(R(u, 0.12, 0.28)), y: -128 * io(R(u, 0.12, 0.28)) }) });
    A.p('w1', { par: w, in: (t) => ({ x: -18 * sin(t * 3 + 0.7), y: 60 * (1 - out3(R(t, 0.1, 0.45))) + 3 * cos(t * 5) }) }); A.p('ring', { par: c });
    A.p('ian', { par: man });
    // the rod: back over his shoulder, then whipped forward, past where it stops and back
    const H = 0.6, rr = (t) => -78 * (io(R(t, 0.12, C)) * 0.35 + 0.65) * (1 - R(t, C, C + 0.1) ** 1.4) + 20 * sin(PI * R(t, C + 0.06, C + 0.26)) + 12 * (io(R(t, H - 0.05, H + 0.05)) * (1 - sp(t - H - 0.05, 2.2, 0.35))) + 1.2 * sin((t - 1) * 3) * R(t, 1, 1.3);
    const rd = A.g({ par: man, x: 50, y: -132, in: (t) => ({ r: rr(t) }), out: (u) => ({ r: -14 * sin(PI * R(u, 0, 0.24)) }) });
    A.p('rod', { par: rd }); A.p('reel', { par: rd, in: (t) => ({ r: -900 * R(t, C, H) + 700 * out2(R(t, H, H + 0.36)) }), out: (u) => ({ r: 1400 * R(u, 0, 0.24) }) });
    // the line hangs from its tip whatever the rod does: thrown out behind it, swinging through, then down to the hook-up
    const len = (t) => 0.1 + 0.9 * R(t, C + 0.02, C + 0.18) + 0.52 * io(R(t, C + 0.12, H)) * (1 - sp(t - H - 0.02, 2.3, 0.42)), sw = (t) => 118 * (1 - R(t, C, C + 0.13)) - 34 * sin(PI * R(t, C + 0.1, C + 0.3)) + tw(t - H - 0.04, 9, 1.5, 2.6);
    const ln = A.g({ par: rd, x: 126, y: -140, in: (t) => ({ r: -rr(t) + sw(t) }) }), up = (u) => io(R(u, 0, 0.17));
    A.p('line', { par: ln, in: (t) => ({ sy: len(t) }), out: (u) => ({ sy: 1 - 0.94 * up(u) }) });
    const hk = A.g({ par: A.g({ par: ln, x: 2, y: 0, in: (t) => ({ y: 202 * len(t) }) }), out: (u) => ({ y: -190 * up(u) }) });
    const pl = A.g({ par: hk, x: -6, y: 30, in: (t) => ({ r: 4 + tw(t - H - 0.06, 26, 1.7, 3) }), out: (u) => ({ s: 1 - io(R(u, 0.04, 0.2)) }) });
    A.p('plate', { par: pl, x: -84, y: 8, at: [84, 0], in: (t) => ({ s: pop(t, H - 0.09, 4.4, 0.5) }) });
    A.p('hook', { par: hk, x: 1, y: 22, in: (t) => ({ r: -tw(t - H - 0.04, 14, 2.4, 4), s: R(t, C, C + 0.06) }), out: (u) => ({ s: 1 - io(R(u, 0.08, 0.2)) }) });
    bits(A, ['drop'], 9, 7, { x: 40, w: 90, y: 150, t0: H - 0.04, a: -90, fan: 110, v: 300, g: 900, life: 0.65, keep: true, s: 0.8 });
  },
  // CHLOE: the tape's pulled right across and clicks, the apple rolls along it over her name, hops up, and there's a bite out of it
  diet(A) {
    const K = 0.27, g = A.g({ y: -1, r: -5, in: (t) => ({ r: tw(t - K, 1, 6, 8) }) }), s = A.g({ par: g, in: (t) => ({ x: -500 * (1 - R(t, 0, K) ** 0.8) + tw(t - K, 13, 6, 10) }), out: (u) => ({ x: 14 * sin(PI * R(u, 0, 0.08)) - 620 * R(u, 0.06, 0.2) ** 2 }) });
    A.ribbon('tape', 10, (x, t) => tw(t - K - (230 - x) / 2600, 7, 11, 9) * sin((x + 230) / 460 * PI), { par: s });
    const C = A.letters('C'), a0 = 0.3, a1 = 0.7, ax = (t) => -330 + 470 * R(t, a0, a1) ** 0.92, at = (x) => a0 + ((x + 330) / 470) ** (1 / 0.92) * (a1 - a0);
    A.word('C', (i) => { const h = at(C[i]) - 0.03; return { in: (t) => { const k = hit(t, [[h, 0.42]]); return { ...squash(k), r: tw(t - h, 9, 4, 8) }; } }; }, s);
    const H = [[a1, 52, 0.32], [a1 + 0.32, 12, 0.16]], B = 1.24, ap = A.g({ par: g, x: 140, y: -2, in: (t) => ({ x: ax(t) - 140 + tw(t - a1, 5, 3, 6), y: -5 * abs(sin(R(t, a0, a1) * PI * 5)) * (t < a1 ? 1 : 0) + H.reduce((y, [b, h, d]) => y + hop(t, b, h, d), 0) + tw(t - B, -7, 5, 9) }), out: (u) => ({ y: -60 * sin(PI * R(u, 0.05, 0.2)) + 640 * R(u, 0.13, 0.3) ** 2, x: 30 * R(u, 0.05, 0.3), r: 0 }) });
    const spin = (t) => 10 - 540 * (1 - R(t, a0, a1) ** 0.92) - 14 * sin(PI * R(t, a1, a1 + 0.32)) + tw(t - B, 17, 4, 7) + tw(t - 1.7, -11, 4, 7), q = A.g({ par: ap, y: 48, in: (t) => squash(hit(t, [[a1 + 0.32, 0.22], [a1 + 0.48, 0.08], [B, 0.12], [1.7, 0.1]])) });
    for (const [n, f] of [['apple', (t) => t < B ? 1 : 0], ['bit', (t) => t < B ? 0 : 1]]) A.p(n, { par: q, y: -48, at: [0, 0], in: (t) => ({ r: spin(t), o: f(t) }), out: (u) => ({ r: 160 * R(u, 0.08, 0.3) }) });
    bits(A, ['crumb2', 'crumb'], 4, 19, { par: g, x: 184, y: 4, h: 20, w: 8, t0: 1.7, a: -100, fan: 110, v: 200, g: 900, life: 0.5, spin: 600 });
    bits(A, ['crumb', 'crumb2', 'crumb'], 9, 9, { par: g, x: 186, y: -2, h: 24, w: 10, t0: B, a: -100, fan: 130, v: 260, g: 900, life: 0.6, spin: 600 });
    tag(A, 'pill', 0, 65, 0, 0.5, g);
  },
  // AIDAN W: the monitor's switched on, the line's drawn live: two small beats, then the knee goes
  knee(A) {
    const X0 = -217, W = 193, S = 0.55, S2 = 1.44, P = [[-215, 4], [-202, 4], [-194, -6], [-186, 4], [-150, 4], [-138, -8], [-126, 4], [-112, 4], [-98, 40], [-78, -96], [-54, 66], [-38, 4], [-24, 4]], Y = (x) => { for (let i = 1; i < P.length; i++) if (x <= P[i][0]) return mix(P[i - 1][1], P[i][1], cl((x - P[i - 1][0]) / (P[i][0] - P[i - 1][0]))); return 4; };
    const p1 = (t) => W * R(t, 0.15, 0.7), p2 = (t) => W * R(t, 1.04, 1.59), bump = (t) => tw(t - S, 1, 7, 7) + tw(t - S2, 0.42, 7, 8);
    const g = A.g({ y: 1, in: (t) => ({ x: 11 * bump(t), y: 9 * tw(t - S, 1, 5.5, 7), r: 1.7 * bump(t) }) });
    const off = (u) => ({ sy: 1 - 0.97 * io(R(u, 0.05, 0.15)), sx: u < 0.16 ? 1 : 1 - R(u, 0.16, 0.27) ** 2, o: u < 0.27 ? 1 : 0 });
    const s = A.g({ par: g, in: (t) => ({ sy: t < 0.05 ? 0.03 : 0.03 + 0.97 * sp(t - 0.05, 3.4, 0.5), sx: out3(R(t, 0, 0.07)) }), out: off });
    A.p('mon', { par: s }); const box = { x: X0, y: -112, w: W, h: 190 }, dead = (u) => ({ o: u > 0.015 ? 0 : 1 });
    const live = A.g({ par: s, out: dead }), a = A.win(box, { par: A.win({ ...box, w: W + 30 }, { par: live, p: (t) => p2(t) + (t > 1.04 ? 20 * R(t, 1.04, 1.1) : 0), shut: true }), p: p1 }), b = A.win(box, { par: live, p: p2 });
    A.p('trace', { par: a }); A.p('trace', { par: b });
    A.p('flat', { par: s, o: 0, in: () => ({ o: 1 }), out: (u) => ({ o: u > 0.015 ? 1 : 0 }) }); s.lastChild.style.opacity = 0;
    const x = (t) => X0 + (t < 1.02 ? p1(t) : p2(t)); A.p('dot', { par: live, in: (t) => ({ x: x(t) - 1, y: Y(x(t) - 1), o: R(t, 0.13, 0.15) * (t > 0.98 && t < 1.04 ? 0 : 1), s: 1 + (t > 0.7 && t < 1 ? 0.35 * abs(sin((t - 0.7) * 10)) : 0) + (t > 1.6 ? 0.3 * abs(sin((t - 1.6) * 6)) : 0) }) });
    const f = (u) => ({ o: 1 - R(u, 0.06, 0.12) }); A.p('name', { par: s, in: (t) => ({ s: (0.7 + 0.3 * pop(t, 0.12, 3.4, 0.4)) * (1 + 0.24 * max(0, tw(t - S, 1, 2.4, 6)) + 0.12 * max(0, tw(t - S2, 1, 2.4, 6))), o: R(t, 0.12, 0.2), r: tw(t - S, -7, 5, 7) }), out: f });
    A.p('sub', { par: s, in: (t) => ({ y: 14 * (1 - out3(R(t, S + 0.02, S + 0.2))), o: R(t, S + 0.02, S + 0.12), s: 0.7 + 0.3 * pop(t, S + 0.02, 3.2, 0.36) }), out: f });
    A.p('beam', { par: g, y: 1, in: (t) => ({ sx: out3(R(t, 0, 0.07)), o: 1 - R(t, 0.07, 0.17) }) }); A.p('beam', { par: g, y: 1, o: 1, in: () => ({}), out: (u) => ({ o: u > 0.1 && u < 0.3 ? 1 : 0, sx: u < 0.16 ? 1 : max(0.02, 1 - R(u, 0.16, 0.28) ** 2) }) });
  },
  // OLIVER: the film runs through and stops on his name, the flash goes once (on the card), his pictures develop; the film runs on
  flash(A) {
    const T = 0.42, F = 0.5, g = A.g({ y: -1, r: -5 }), w = A.win({ x: -240, y: -80, w: 480, h: 176 }, { par: g }), run = (t) => t < 0.27 ? mix(760, 150, t / 0.27) : 150 * (1 - out2(R(t, 0.27, T)));
    const f = A.g({ par: w, in: (t) => ({ x: run(t) + tw(t - T, -15, 5, 9), y: (t < T ? 2.2 * sin(t * 75) : 0) + tw(t - T, 4, 7, 9) + 0.8 * sin(t * 4) }), out: (u) => ({ x: 10 * sin(PI * R(u, 0, 0.08)) - 900 * R(u, 0.05, 0.28) ** 1.7 }) });
    for (let k = -1; k < 2; k++) { const s = A.g({ par: f, x: 375 * k }); A.p('film', { par: s }); if (k > 0) A.p('photo', { par: s, x: 187.5 }); else { const a = F + 0.1 + (k < 0 ? 0 : 0.16); A.p('photo', { par: s, x: 187.5, in: (t) => ({ s: 1 + tw(t - a, 0.08, 2, 6) }) }); A.p('neg', { par: s, x: 187.5, in: (t) => ({ o: 1 - io(R(t, a, a + 0.55)) }) }); } }
    A.p('name', { par: f, in: (t) => ({ s: 1 + tw(t - F, 0.13, 3, 6) }) });
    A.p('flash', { par: g, x: 85.5, y: -58, in: (t) => { const u = t - F; return { s: u < -0.06 ? 0 : u < 0 ? 0.5 * (u + 0.06) / 0.06 : u < 0.05 ? mix(0.5, 2.5, u / 0.05) : 1 + 1.5 * exp(-(u - 0.05) * 11) + 0.13 * sin(u * 8), r: 26 * u, o: u < -0.06 ? 0 : 1 }; }, out: (u) => ({ s: 1 - io(R(u, 0, 0.14)), r: 40 * u }) });
  },
  // DYLAN: the lines of music ripple in, the plectrum swings down and strums them, the notes bounce along
  oasis(A) {
    const S = 0.44, beats = [S, S + 0.52, S + 1.04, S + 1.56, S + 2.08], sy = (x) => -1 + sin((x + 195) / 62) * 17, wave = (x, t) => (3 + 26 * exp(-t * 6)) * sin(x / 58 - t * 5.2) + beats.reduce((y, b, i) => y + tw(t - b - abs(x) / 1500, i ? 5 : 15, 6.5, 6) * cos(x / 150), 0);
    const s = A.g({ in: (t) => ({ x: -500 * (1 - out3(R(t, 0, 0.32))) + tw(t - 0.28, 8, 3, 7) }), out: (u) => ({ x: 560 * R(u, 0.06, 0.3) ** 2 }) });
    A.ribbon('staff', 14, wave, { par: s });
    const q = seed(3); for (let i = 0; i < 9; i++) { const x0 = -292 + i * 60, o = [14, -14, 26, -6, 34, 2, -20, 18, -10][i], v = 48, z = q() * 0.12, X = (t) => x0 + v * (t - 0.3); A.p(i % 2 ? 'nb' : 'na', { par: s, in: (t) => { const x = X(t), y = beats.reduce((a, b) => a + hop(t, b + z, 26, 0.34), 0); return { x, y: sy(x) + o + wave(x, t) + y, s: 1.15 * (x < -225 || x > 226 ? 0 : min(1, (x + 225) / 30, (226 - x) / 24)), r: y * (i % 2 ? 0.5 : -0.5), ...squash(hit(t, beats.map(b => [b + z + 0.34, 0.16]))) }; } }); }
    // the pick hangs from well above the card: it swings through the strings and back to rest
    const L = 360, an = (t) => t < S + 0.04 ? mix(64, -15, io(R(t, 0.1, S + 0.04)) ** 1.1) : -15 * exp(-(t - S - 0.04) * 4.4) * cos((t - S - 0.04) * 8.4) + beats.slice(1).reduce((r, b) => r + tw(t - b + 0.06, 2.6, 2.2, 6), 0), pv = A.g({ y: -5 - L, in: (t) => ({ r: an(t) }), out: (u) => ({ r: 60 * R(u, 0.02, 0.27) ** 1.6 }) });
    A.p('pick', { par: pv, y: L, r: 9, at: [0, 0], in: (t) => ({ r: -0.55 * an(t), ...squash(hit(t, beats.map((b, i) => [b, i ? 0.02 : 0.07]))) }), out: (u) => ({ r: -90 * R(u, 0.02, 0.27) }) });
  },
  // ALFIE: the tactics board slides in, the chalk draws the O, the Xs and the way through, and a ball runs along it
  nutmeg(A) {
    const g = A.g({ y: 1, r: 2, in: (t) => ({ x: 520 * (1 - out3(R(t, 0, 0.26))) + tw(t - 0.22, -12, 3.2, 8), r: tw(t - 0.2, -2, 3.4, 7) }), out: (u) => ({ x: 14 * sin(PI * R(u, 0, 0.1)) - 620 * R(u, 0.07, 0.29) ** 2 }) });
    A.p('board', { par: g });
    A.line('M-164 13A13 13 0 1 1 -164.1 13', 0.24, 0.15, { par: g }); const G = [[0.84, 0.42], [1.5, 0.42], [2.2, 0.42]], hits = G.map(([a, d]) => a + d), thru = G.map(([a, d]) => a + d * 0.42);      // (when the ball sets off, and how long it takes)
    for (const [x, y, d, t0] of [[-106, -28, -1, 0.41], [-98, 34, 1, 0.55]]) { const X = A.g({ par: g, x, y, in: (t) => ({ y: thru.reduce((s, b) => s + d * 9 * sin(PI * R(t, b - 0.09, b + 0.16)), 0), r: thru.reduce((s, b) => s + tw(t - b + 0.03, 22 * d, 3.6, 7), 0) }) }); A.line('M-10 -10l20 20', t0, 0.06, { par: X }); A.line('M10 -10l-20 20', t0 + 0.07, 0.06, { par: X }); }
    A.p('run', { par: A.win({ x: -156, y: -60, w: 140, h: 100 }, { par: g, p: (t) => 140 * io(R(t, 0.68, 0.88)) }) });
    // (the way it goes: the chalk's own line, on past the end and off his name)
    const P = [[-164, 26], [-146, 18], [-128, 5], [-104, 4], [-78, 2], [-60, -16], [-36, -34], [-14, -30]], way = (u) => { const q = u * (P.length - 1), i = min(P.length - 2, floor(q)), f = q - i, c = (k) => { const a = P[max(0, i - 1)][k], b = P[i][k], d = P[i + 1][k], e = P[min(P.length - 1, i + 2)][k]; return b + 0.5 * f * (d - a + f * (2 * a - 5 * b + 4 * d - e + f * (3 * (b - d) + e - a))); }; return [c(0), c(1)]; };
    A.p('name', { par: g, in: (t) => ({ x: hits.reduce((x, h) => x + tw(t - h, 7, 4, 8), 0), r: hits.reduce((x, h) => x + tw(t - h, 3, 4, 8), 0), s: 0.8 + 0.2 * pop(t, 0.14, 3.4, 0.4) }) }); A.p('sub', { par: g, in: (t) => ({ y: 10 * (1 - out3(R(t, 0.84, 1.02))), o: 0.001 + R(t, 0.84, 0.96) }) });
    A.p('pea', { par: g, in: (t) => { let k = -1; for (let i = 0; i < G.length; i++) if (t >= G[i][0]) k = i; if (k < 0) return { x: P[0][0], y: P[0][1], s: 0 }; const [a, d] = G[k], u = (t - a) / d; if (u <= 1) { const [x, y] = way(u ** 0.9); return { x, y, r: u * 620, s: min(1, u * 8) * 1.4 }; } const v = t - a - d; return { x: -14 - 60 * v, y: -30 - 190 * v + 900 * v * v / 2, r: 620 - 500 * v, s: 1.4 * (1 - R(v, 0.12, 0.24)), o: 1 - R(v, 0.12, 0.24) }; } });
  },
  // BEN: the plane flies in from the side, dips, settles and hovers, clouds going past; off out of the other side
  turkey(A) {
    const f = (t) => 1 - exp(-7.4 * t) * (1 + 2.2 * t), X = (t) => 560 * (1 - f(t)) + tw(t - 0.34, -13, 1.5, 3.2), hov = (t) => R(t, 0.7, 1.1), rush = (u) => R(u, 0.07, 0.3) ** 1.8;
    const cloud = (x, y, s, from, v, d) => A.p('cloud', { x, y, at: [0, 0], in: (t) => ({ x: from * exp(-6.4 * max(0, t - d)) + v * t, y: 2 * sin(t * 2 + x), s }), out: (u) => ({ x: 420 * rush(u) }) });
    const q = seed(44); for (let i = 0; i < 6; i++) { const y = -84 + i * 32 + q() * 14, t0 = 0.02 + q() * 0.34, l = 0.5 + q() * 0.9; A.p('gust', { at: [0, 0], in: (t) => { const u = (t - t0) / 0.3; return u <= 0 || u >= 1 ? { x: -260, y, s: 0, o: 0 } : { x: -280 + 580 * u, y, sx: l, o: sin(PI * u) }; }, out: (u) => ({ x: 0 }) }); }
    for (const [y, s, t0, d] of [[-96, 0.6, 0.02, 0.42], [40, 0.5, 0.14, 0.46], [-20, 0.7, 0.3, 0.5]]) A.p('cloud', { at: [0, 0], in: (t) => { const u = (t - t0) / d; return u <= 0 || u >= 1 ? { x: -320, y, s: 0 } : { x: -270 + 560 * u, y, s }; } });
    cloud(-125, 55, 1, -330, 7, 0.04); cloud(139, -67, 0.73, -420, 5, 0.1);
    const g = A.g({ y: -5, r: -7, in: (t) => ({ x: X(t), y: -150 * (1 - R(t, 0, 0.3)) ** 2 + 30 * sin(PI * R(t, 0.14, 0.62)) - 12 * sin(PI * R(t, 0.5, 0.95)) + 7 * sin((t - 0.7) * 3.6) * hov(t), r: -13 * (1 - io(R(t, 0.12, 0.42))) + 11 * sin(PI * R(t, 0.3, 0.8)) + 1.9 * sin((t - 0.9) * 3.6 + 0.8) * hov(t), s: 0.74 + 0.26 * out2(R(t, 0, 0.42)) }), out: (u) => ({ x: 20 * sin(PI * R(u, 0, 0.12)) - 640 * rush(u), y: -46 * rush(u), r: -6 * R(u, 0, 0.12) + 8 * rush(u) }) });
    A.p('jet', { par: g }); cloud(111, 71, 0.82, -520, 11, 0.06);
    tag(A, 'pill', 0, 79, 0, 0.5);
  },
  // JOE: the mirror ball drops on its pole and turns, its lights go round the floor, the squares light to the beat, his name does the worm
  worm(A) {
    const B = 0.27, S = 0.4, g = A.g({ r: 2 }), fl = A.g({ par: g, in: (t) => ({ sx: 0.25 + 0.75 * sp(t, 3.4, 0.46), sy: 0.06 + 0.94 * sp(t - 0.03, 3.2, 0.42) }), out: (u) => ({ sy: 1 - 0.97 * io(R(u, 0.12, 0.24)), sx: 1 - R(u, 0.22, 0.3) }) });
    A.p('floor', { par: fl }); const lit = (k) => (t) => { const q = (t - 0.3) / B, n = floor(q); return { o: t < 0.3 || n % 2 !== k ? 0 : 0.95 * exp(-(q - n) * 1.5) }; };
    A.p('la', { par: fl, in: lit(0) }); A.p('lb', { par: fl, in: lit(1) });
    const w = A.win({ x: -156, y: -54, w: 314, h: 110, rad: 20 }, { par: fl }); for (let i = 0; i < 3; i++) A.p('s' + i, { par: w, in: (t) => { const a = t * 2.7 + i * 2.1; return { x: 30 + 120 * cos(a), y: 22 * sin(a) + 4, s: 1.15 + 0.35 * sin(a), o: 0.75 * R(t, 0.4, 0.6) }; } });
    const J = A.letters('J'); A.word('J', (i) => { const a = 0.24 + i * 0.07, wv = (t) => (t - 0.5) * 1.35 - i * 0.2; return { in: (t) => { const q = wv(t), h = q > 0 ? sin(PI * (q % 1)) ** 2 * R(q, 0, 0.12) : 0, d = q > 0 ? sin(TAU * (q % 1)) : 0; return { s: pop(t, a, 3.6, 0.4), y: 16 * (1 - out3(R(t, a, a + 0.2))) - 21 * h + 3 * (q > 0 ? 1 - h : 0), r: -13 * d, sx: 1 + 0.07 * (1 - h) * R(t, 0.6, 0.8), sy: 1 - 0.09 * (1 - h) * R(t, 0.6, 0.8) + 0.06 * h, x: 3 * d }; }, out: (u) => ({ s: 1 - io(R(u, 0.04 + i * 0.02, 0.16 + i * 0.02)), y: -20 * sin(PI * R(u, 0.02, 0.16)) }) }; }, g);
    A.p('sub', { par: g, in: (t) => ({ y: 12 * (1 - out3(R(t, 0.52, 0.7))), o: R(t, 0.52, 0.62) }), out: (u) => ({ o: 1 - R(u, 0, 0.1) }) });
    const o = A.g({ par: g, x: -98, y: -121, in: (t) => ({ y: -480 * (1 - (0.3 * R(t, 0.03, 0.27) + 0.7 * R(t, 0.03, 0.27) ** 2)) + tw(t - 0.27, 40, 2.3, 5.5), r: tw(t - 0.24, 7, 1.7, 2.6) }), out: (u) => ({ y: 14 * sin(PI * R(u, 0, 0.1)) - 620 * R(u, 0.06, 0.27) ** 2 }) }), k = A.g({ par: o, y: 121 });
    A.p('pole', { par: k }); A.p('orb', { par: k }); A.p('bits', { par: A.win({ x: -65, y: -65, w: 130, h: 130, rad: 65 }, { par: k }), wrap: 132, in: (t) => ({ x: -132 * (t * 0.62 + 2.4 * out3(R(t, 0, 0.9))) }) }); A.p('net', { par: k });
    for (const [x, y, s, z] of [[-36, -44, 1, 0], [42, 34, 0.7, 1.7], [28, -40, 0.5, 3.1]]) A.p('spk', { par: k, x, y, in: (t) => ({ s: s * R(t, 0.4, 0.5) * (0.25 + 0.95 * max(0, sin(t * 6.2 + z)) ** 2), r: 40 * t }) });
  },
};
