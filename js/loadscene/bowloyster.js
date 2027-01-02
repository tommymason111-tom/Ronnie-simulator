// THE OYSTERFLEET's CAR PARK as the car football's second ground (js/levels/arenas.js): dusk, the real pub (pub.js, its building) lit up behind the
// far end, seen through the glass and the goal; the squad's own cars (bowlcars.js) parked up in the bays with their owners by them. x runs across the
// pitch, z away from us; the end wall's at FZ and turns towards us at the sides; the pub stands at PUB beyond it, its corner to us as in its own picture.
(function () {
  const TAU = Math.PI * 2, SAN = '900 $px Arial, "Liberation Sans", sans-serif', NAR = 'bold $px "Arial Narrow", Arial, "Liberation Sans", sans-serif';
  // inside the glass it's lit by its own lamps, so what's parked there keeps its colours; the pub's in the evening as it is in its own picture
  const LIT = { W: [0.97, 0.9, 1.02], S: [0.8, 0.74, 0.92], E: [0.62, 0.56, 0.78], ground: [0.9, 0.84, 0.95], car: [1, 0.93, 1.03], under: [0.34, 0.3, 0.5] };
  const SPOT = {
    tall: { f: 4550, h: 4.6, hy: 814, FZ: 92, PUB: [-4.1, 104], lane: 72, ball: [-2.15, 62],
      cars: { tommy: [-2.35, 32.2, -60], aidan: [2.2, 32.4, -122], harry: [-2.8, 46, 38], connor: [3.25, 46.2, -132] },
      who: { tommy_wheel: [-0.78, 30.2], aidan_keg: [2.74, 29.8], harry_roses: [-0.06, 38.2], connor_bill: [1.04, 38.6] } },
    wide: { f: 3300, h: 3.4, hy: 515, FZ: 80, PUB: [-4.9, 100], lane: 70, ball: [-5.55, 46],
      cars: { harry: [-6.85, 33.5, 40], tommy: [-2.3, 31, -48], aidan: [2.75, 31, -130], connor: [7.0, 34.5, -140] },
      who: { harry_roses: [-4.35, 28.8], tommy_wheel: [-0.35, 28.6], aidan_keg: [4.5, 28.7], connor_bill: [6.35, 29.4] } } };

  function* draw(g, W, H, moodName) {
    const M0 = STREET.MOODS[moodName] || STREET.MOODS.dusk, mood = { ...M0, mul: { ...M0.mul } }, light = (on) => Object.assign(mood.mul, on ? LIT : M0.mul);
    const wide = W > H, U = wide ? Math.min(W / 1920, H / 1080) : Math.min(W / 1080, H / 1920), more = H / U - (wide ? 1080 : 1920), V = SPOT[wide ? 'wide' : 'tall'], cam = { f: V.f * U, cx: W / 2, hy: (V.hy + more * 0.45) * U, h: V.h, U }, FZ = V.FZ, GW = 4.4, GH = 5.35, ST = 4.4;
    const S = InkStreet.make(g, W, H, cam, mood), { col, ink, raw, P, plane, rect, fill, stroke, path, trim, mass, text, gpoly, gline, gell, tree, hedge, css, lerp } = S, K = STREET.kit(S, wide), hw = (z) => W / 2 / (cam.f / z) + 1, { wS, wW, slope, house } = K;
    g.lineJoin = 'round'; g.lineCap = 'round'; K.sky(0, cam.hy / H - 0.012);      // (no cloud's foot under the skyline: what's below that isn't cut out to go in front of them)
    const later = [], R = BOWLKIT(S, { FZ, ST, later }), { seen, bays, fan, sign } = R;

    // ================= BEHIND IT ALL: the car park's own ground, trees and roofs, then the pub itself
    { const gr = g.createLinearGradient(0, cam.hy, 0, P([0, 0, FZ])[1]), a = (c) => col(c, 'ground'); gr.addColorStop(0, a('#8f9a72')); gr.addColorStop(0.18, a('#a9a596')); gr.addColorStop(1, a('#9a9488')); g.fillStyle = gr; g.fillRect(0, cam.hy, W, H - cam.hy); }
    S.speckle(-hw(V.PUB[1]) - 4, hw(V.PUB[1]) + 4, FZ, V.PUB[1] + 20, 700, [col('#6f6a60', 'ground', 0.35), col('#c9c3b4', 'ground', 0.4), col('#837d71', 'ground', 0.35)], 0.06, 31);
    K.hills(); yield;
    const PZ = V.PUB[1], PX = V.PUB[0], B = S.frame(PX, PZ, 45), GB = (u, v) => { const p = B(u, 0, v); return [p[0], p[2]]; };
    S.haze = 0.42; { const r = S.rng(14); for (const [i, x] of (wide ? [-44, -31, -20, 21, 33, 46] : [-22, -13, 15, 26]).entries()) if (seen(x, PZ + 44, 300)) { tree(x - 5, PZ + 48, 9 + r() * 3, { seed: 40 + i, w: 9, n: 9, leaf: 8, nosh: 1 }); house(x - 3, PZ + 44, 84 + r() * 12, { w: 10, e: 5, r: 3.1, hip: i % 2, c: ['#e9ddc8', '#dfd3c4', '#efe8da'][i % 3], brick: i % 3 === 1, seed: i, chu: 7 }); } } yield;
    S.haze = 0.2; for (const [x, z, h, w, pal, sd] of wide ? [[-19.5, 22, 10, 8, 'GREEN', 3], [-25.5, 15, 7.5, 7, 'LIME', 6], [-31, 20, 9.5, 8.5, 'DARKG', 8], [17.6, 16, 9.5, 8, 'GREEN', 9], [24, 9, 7.6, 7.4, 'DARKG', 11], [30.5, 15, 9.2, 8, 'LIME', 12]] : [[-14.4, 21, 10.5, 8, 'GREEN', 3], [-13.2, 8, 6.4, 5.6, 'LIME', 6], [22.5, 18, 9, 8, 'GREEN', 9]]) if (seen(PX + 4 + x, PZ + z, 260)) tree(PX + 4 + x, PZ + z, h, { seed: sd, w, pal }); yield;
    // the shade it stands in, the light from its door on the ground
    S.haze = 0.05; gpoly([GB(-0.02, -9), GB(-0.02, 0), GB(4.8, 0.02), GB(4.8, 0.5), GB(-0.5, 0.5), GB(-0.5, -9)], css(mood.shadow, 0.32)); gpoly([GB(9, 4.6), GB(16, 4.6), GB(18, 14.4), GB(9.4, 14.4)], css(mood.shadow, 0.34));
    PLACES.pub.building(S, B, true, { wS, wW, slope }); yield;
    { const q = B(8.6, 0, 4.6); S.pool(q[0], q[2] - 1.5, 5.5, 5, '#ffb04a', 0.5); }

    // ================= THE CROWD: on the low brick wall, stood about, up on their cars
    const ORG = '#ff8a2a', BLU = '#4d8cf0', low = [], back = (z, f) => low.push([z, f]);
    // cars left there for the night, with somebody on the roof of each
    for (const [kind, x, z, deg, c, on2] of wide ? [['estate', -20.4, FZ + 4.4, 12, '#8f2f33', [[-0.35, 'up', 0, ORG], [0.6, 'pint', 0, ORG]]], ['hatch', 15.9, FZ + 5, 168, '#2f7f8c', [[-0.1, 0, 'pint', BLU], [0.72, 'up', 0, BLU]]]] : [['hatch', -7.5, FZ + 4.6, 10, '#c9a23a', [[-0.32, 'pint', 0, ORG], [0.52, 0, 'up', ORG]]], ['estate', 14.5, FZ + 5.6, 170, '#8f2f33', [[-0.1, 0, 'pint', BLU], [0.72, 'up', 0, BLU]]]]) if (seen(x, z, 160)) back(z, () => { S.shadow(x, z, 2.3, 0.9, 0.42); S.car(kind, x, z, deg, c, { on: 0 }); on2.forEach(([d, a, b, sc], i) => fan(x + d, z - 0.5, 1.42, 3 + i * 4 + (x > 0 ? 7 : 0), { a, b, scarf: sc, legs: 1 })); });
    // the wall, and them along it
    { const wz = FZ + 2.6, X = wide ? [[-26, -5.4], [5.4, 26]] : [[-16, -5.2], [5.2, 16]]; for (const [a, b] of X) back(wz, () => { const pl = plane([a, 0, wz], [b, 0, wz], [a, 1, wz], 'W'); mass([{ pl, pts: [[0, 0], [b - a, 0], [b - a, 0.95], [0, 0.95]], mat: 'brick', seed: 12 }], { lw: 2 }); trim([[a - 0.06, 0.95, wz - 0.06], [b + 0.06, 0.95, wz - 0.06], [b + 0.06, 1.07, wz - 0.06], [a - 0.06, 1.07, wz - 0.06]], '#c9c2b4', 'W', 1.2); });
      const list = wide ? [-17, -15.9, -14.6, -12.8, -11.4, -8.9, -7.4, -6.3, 6.4, 7.5, 9.2, 10.4, 12.2, 19.6, 21, 22] : [-10.2, -9.2, -5.5, 5.4, 6.7, 7.8, 9.3, 10.5, 13.5]; list.forEach((x, i) => { if (seen(x, wz, 40)) back(wz - 0.1 - i * 0.001, () => fan(x, wz - 0.1, 1.06, i + 2, { a: ['pint', 0, 'up', 0, 'pint'][i % 5], b: [0, 'pint', 'up', 0, 0][i % 5], scarf: i % 3 ? 0 : x < 0 ? ORG : BLU })); }); }
    // signs on poles
    sign(back, wide ? 11.45 : 8.75, FZ + 3.4, 2.3, wide ? 3.3 : 2.7, 2.0, '#1c56b0', [['FREE PARKING', 1.24, 0.42, '#ffffff'], ['GETTING IT BACK', 0.7, 0.27, '#ffe27a'], ['IS EXTRA', 0.32, 0.27, '#ffe27a']]);
    if (wide) sign(back, -15.9, FZ + 4, 2.2, 2.7, 1.9, '#7e1230', [['QUIZ NIGHT', 1.14, 0.36, '#ffd77e'], ['NO PHONES', 0.66, 0.3, '#ffffff'], ['(ETHAN)', 0.28, 0.24, '#ffffff']]);
    yield* S.stand(low); yield;

    // ================= bulbs strung over them, and the two tall lamps that lean in over the pitch
    const bar = (a, b, w = 1, c = '#b9c0d6') => { const q = P(a)[2]; stroke([a, b], ink(), (0.17 * w) * q + 1.6 * U); stroke([a, b], col(c, 'W'), 0.17 * w * q); };
    const lamps = (m, w, h, nx, ny, gl) => { const q = P(m), s = q[2], x0 = q[0] - w / 2 * s, y0 = q[1] - h / 2 * s, cw = w / nx * s, ch = h / ny * s; g.fillStyle = col('#23253a', 'W'); g.strokeStyle = ink(); g.lineWidth = 2.4 * U; g.beginPath(); g.rect(x0 - 0.1 * s, y0 - 0.1 * s, (w + 0.2) * s, (h + 0.2) * s); g.stroke(); g.fill(); for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { const X = x0 + (i + 0.5) * cw, Y = y0 + (j + 0.5) * ch, R = Math.min(cw, ch) * 0.42; g.fillStyle = raw('#ffe9c0'); g.beginPath(); g.arc(X, Y, R, 0, TAU); g.fill(); g.lineWidth = 1 * U; g.strokeStyle = ink(0.8); g.stroke(); g.fillStyle = raw('#fffdf4'); g.beginPath(); g.arc(X, Y, R * 0.7, 0, TAU); g.fill(); } later.push([m, gl, '#fff0cc', 0.5]); };
    light(1); const LX = wide ? 17.4 : W / H > 0.7 ? Math.min(13.2, hw(FZ) - 2.4) : 10.1, LY = 8.5; { const z = FZ + 1.4, Y = LY - 0.35, at = (t, y) => [lerp(-LX + 0.35, LX - 0.35, t), y, z]; for (const [t0, t1, sg] of [[0, 1, 0.42]]) { const L = []; for (let i = 0; i <= 40; i++) { const t = i / 40; L.push(at(lerp(t0, t1, t), Y - 0.1 - sg * 4 * t * (1 - t) )); } stroke(L, ink(0.95), 1.9 * U); const n = Math.round((LX * (t1 - t0) * 2) / 0.95); for (let i = 1; i < n; i++) { const j = i / n * 40, a = L[Math.floor(j)], b = L[Math.min(40, Math.floor(j) + 1)], q = P([lerp(a[0], b[0], j % 1), lerp(a[1], b[1], j % 1) - 0.16, z]), rr = 0.085 * q[2]; g.fillStyle = ink(); g.fillRect(q[0] - rr * 0.5, q[1] - rr * 1.7, rr, rr); g.fillStyle = raw(i % 2 ? '#ffd76a' : '#ffe9a8'); g.strokeStyle = ink(); g.lineWidth = 1.5 * U; g.beginPath(); g.arc(q[0], q[1], rr, 0, TAU); g.fill(); g.stroke(); S.glow([lerp(a[0], b[0], j % 1), lerp(a[1], b[1], j % 1) - 0.16, z], 0.75, '#ffc45a', 0.4); } }
      for (const sd of [-1, 1]) { const x = sd * LX, q = (y) => [x - sd * 0.9 * (y / LY) ** 2, y, z]; const pts = [0, 0.2, 0.4, 0.6, 0.8, 1].map(t => q(t * LY)); const s = P(pts[0])[2]; stroke(pts, ink(), 0.26 * s + 2.2 * U); stroke(pts, col('#8e97aa', 'W'), 0.26 * s); stroke(pts.map(p => [p[0] - 0.06, p[1], p[2]]), col('#dfe4ef', 'W'), 0.07 * s); lamps([x - sd * 1.2, LY + 0.55, z - 0.2], 2.5, 1.35, 4, 2, 2.5); } } yield;

    // ================= THE GLASS round the pitch, the squad's boards at the foot of it, and THE GOAL: you can see right through it to the pub's front door
    R.glass();
    const ADS = [['TOMMY\'S CAR HIRE: NO.', '#ffc81e', '#1d1d22'], ['CONNOR\'S CABS', '#0f6b3f', '#fff3cf'], ['AIDAN: JUST THE ONE LAP', '#7e1230', '#ffd77e'], ['HARRY & WHOEVER', '#d81b60', '#ffffff'], ['NO FOOTBALL. (CARS ONLY)', '#f4f1e8', '#1d1d22'], ['OI OI LEWIS\'S TYRES', '#15161c', '#f2c12e'], ['JOE\'S LIMOS', '#2f8f3c', '#ffffff'], ['NOAH PARKING', '#f0a21e', '#1d1d22']];
    R.boards(ADS); yield; R.goal(GW, GH, '#5fb2ff', 0.5); for (const x of [-1, 1]) R.cone(x * (GW + 1.0), 6.4); yield;

    // ================= THE TARMAC, as far as the boards
    const zn = cam.f * cam.h / (H - cam.hy) * 0.95, wh = (a = 0.86) => col('#f1ede2', 'ground', a), rg = S.rng(9);
    R.field(() => {       const y0 = P([0, 0, FZ])[1], gr = g.createLinearGradient(0, y0, 0, H); [['#8c8a96', 0], ['#777683', 0.22], ['#646372', 0.6], ['#525161', 1]].forEach(([c, t]) => gr.addColorStop(t, col(c, 'ground'))); g.fillStyle = gr; g.fill(); g.clip();
      // it's been dug up and filled in again; worn; cracked
      for (const [x, z, w, d, a] of wide ? [[-12, 36, 7, 4, 0.16], [5.4, 40, 6, 5, 0.14], [-3, 57, 9, 5, 0.14], [9, 24.4, 5, 2.2, 0.14]] : [[-7, 52, 6, 7, 0.16], [2.4, 62, 7, 6, 0.14], [-3.6, 25.5, 3.2, 2.1, 0.14], [1.2, 37.5, 3, 3.2, 0.12]]) { const q = [[x, z], [x + w, z + 0.2], [x + w - 0.2, z + d], [x + 0.15, z + d - 0.1]]; gpoly(q, col('#2f2e3c', 'ground', a)); gline([...q, q[0]], col('#262533', 'ground', a * 2.4), 0.05); }
      S.speckle(-hw(60), hw(60), zn, FZ, wide ? 2300 : 1700, [col('#a5a4b2', 'ground', 0.34), col('#3c3b4a', 'ground', 0.4), col('#8b8a98', 'ground', 0.3)], 0.017, 51);
      for (let i = 0; i < (wide ? 16 : 11); i++) { const z0 = lerp(zn + 1, 58, rg() ** 1.4), x0 = (rg() - 0.5) * 2 * hw(z0); let x = x0, z = z0, a = rg() * TAU; const c = [[x, z]]; for (let k = 0; k < 7; k++) { a += (rg() - 0.5) * 1.5; x += Math.cos(a) * 0.35; z += Math.sin(a) * 0.5; c.push([x, z]); } gline(c, col('#2a2938', 'ground', 0.55), 0.022); }
      // the bays by the glass, down both sides; the ones our four are in
      const SX = wide ? 11 : 5.7; for (const sd of [-1, 1]) { for (let z = 50; z < FZ - 6; z += 3.1) gline([[sd * SX, z], [sd * (SX + 5.4), z]], wh(0.8), 0.13); gline([[sd * (SX + 5.4), 50], [sd * (SX + 5.4), FZ - 7]], wh(0.8), 0.13); }
      for (const n of Object.keys(V.cars)) { const [x, z, a] = V.cars[n], t = a * Math.PI / 180, c = Math.cos(t), s = Math.sin(t), q = (l, w) => [x + l * c + w * s, z + l * s - w * c]; for (const w of [-1.5, 1.5]) gline([q(-2.7, w), q(2.5, w)], wh(0.82), 0.11); gline([q(-2.7, -1.5), q(-2.7, 1.5)], wh(0.82), 0.11); }
      // an arrow, KEEP CLEAR, the yellow box in the goalmouth, half way
      { const z0 = FZ - 7.2, z1 = FZ - 0.7, y = col('#f4c838', 'ground', 0.92), L = GW + 0.5; S.clipTo([[-L, 0, z0], [L, 0, z0], [L, 0, z1], [-L, 0, z1]], () => { for (let k = -14; k < 15; k += 1.55) { gline([[k, z0], [k + 6.5, z1]], y, 0.14); gline([[k + 6.5, z0], [k, z1]], y, 0.14); } }); gline([[-L, z0], [L, z0], [L, z1], [-L, z1], [-L, z0]], y, 0.2); }
      { const z = FZ - (wide ? 16.5 : 17.5), pl = plane([-10, 0, z], [10, 0, z], [-10, 0, z + 1], 'ground'); text(pl, 'KEEP CLEAR', 10, 0, wide ? 4.4 : 4.6, NAR, wh(0.86), { max: 9.4 }); }
      { const [bx, bz] = V.ball, c = []; for (let i = 0; i <= 64; i++) c.push([bx + Math.cos(i / 64 * TAU) * 6.4, bz + Math.sin(i / 64 * TAU) * 6.4]); gline(c, wh(0.7), 0.16); }
      // where cars have been round it
      const tr = col('#1d1c2a', 'ground', 0.3), arc = (x, z, R, a0, a1) => { for (const o of [0, 1.45]) { const c = []; for (let i = 0; i <= 30; i++) { const a = lerp(a0, a1, i / 30); c.push([x + Math.cos(a) * (R + o), z + Math.sin(a) * (R + o) * 1.4]); } gline(c, tr, 0.2); } }; arc(wide ? -4.5 : -2.4, wide ? 42 : 54, 3.6, 0.6, 5.2); arc(wide ? 13 : 7, wide ? 46 : 52, 6, 2.2, 4.2); arc(wide ? -11 : -7.4, wide ? 21 : 23.5, 6, -0.1, 1.0); if (wide) arc(12, 20, 6, 2.1, 3.1);
      // what's dripped out of them, and last night's rain with the sky in it
      for (const [x, z, r2] of wide ? [[-1.3, 27.6, 0.4], [-1.9, 27.2, 0.16], [3.7, 27.6, 0.26], [-5.7, 30.4, 0.3]] : [[-1.62, 29.4, 0.3], [-1.32, 28.9, 0.12], [2.9, 40.2, 0.34], [-3.2, 40.6, 0.3]]) { gell(x, z, r2 * 1.1, r2 * 1.5, col('#23222f', 'ground', 0.5)); gell(x + 0.02, z, r2 * 0.7, r2 * 0.95, col('#6b4f8c', 'ground', 0.34)); gell(x + 0.03, z, r2 * 0.4, r2 * 0.55, col('#2f6f7c', 'ground', 0.36)); }
      const puddle = (x, z, rx, rz, sd) => { const r = S.rng(sd), n = 11, R = Array.from({ length: n }, () => 0.72 + r() * 0.42), q = Array.from({ length: n }, (_, i) => P([x + Math.cos(i / n * TAU) * rx * R[i], 0, z + Math.sin(i / n * TAU) * rz * R[i]])), shape = (dy = 0) => { g.beginPath(); for (let i = 0; i <= n; i++) { const a = q[i % n], b = q[(i + 1) % n], mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2 + dy; i ? g.quadraticCurveTo(a[0], a[1] + dy, mx, my) : g.moveTo(mx, my); } g.closePath(); }, ys = q.map(p => p[1]), a = Math.min(...ys), b = Math.max(...ys); shape(2.5 * U); g.fillStyle = col('#33323f', 'ground', 0.75); g.fill(); shape(); const w = g.createLinearGradient(0, a, 0, b); w.addColorStop(0, '#f39a6a'); w.addColorStop(0.45, '#b45c86'); w.addColorStop(1, '#5b3d8a'); g.fillStyle = w; g.fill(); g.strokeStyle = ink(0.75); g.lineWidth = 1.5 * U; g.stroke(); g.save(); shape(); g.clip(); g.fillStyle = 'rgba(255,238,205,0.5)'; const cx = q[0][0] - rx * q[0][2] * 1.2, yy = lerp(a, b, 0.3); g.beginPath(); g.ellipse(cx, yy, rx * q[0][2] * 0.5, (b - a) * 0.055, 0, 0, TAU); g.fill(); g.beginPath(); g.ellipse(cx + rx * q[0][2] * 0.35, yy + (b - a) * 0.2, rx * q[0][2] * 0.26, (b - a) * 0.04, 0, 0, TAU); g.fill(); g.restore(); };
      for (const q of wide ? [[1.1, 26.2, 1.5, 0.8, 3], [-9.4, 27.2, 1.1, 0.8, 8], [9.6, 41, 2.2, 1.7, 5], [-10.4, 52, 2, 2, 11]] : [[-1.9, 25.5, 0.95, 0.75, 3], [2.55, 28, 0.55, 0.6, 8], [4.6, 60, 1.6, 2.6, 5], [-4.7, 60.5, 1, 1.6, 11]]) puddle(...q);
      // a drain
      { const [x, z] = wide ? [-3.4, 26] : [-0.35, 27.6]; gpoly([[x, z], [x + 0.6, z], [x + 0.6, z + 0.55], [x, z + 0.55]], ink(0.95)); for (let i = 0; i < 6; i++) gline([[x + 0.06 + i * 0.096, z + 0.05], [x + 0.06 + i * 0.096, z + 0.5]], col('#8a8d9c', 'ground'), 0.045); }
    });
    R.kerb();
    // the lamps' light on it
    for (const [x, z, rx, rz, a] of wide ? [[-4.5, 31, 8, 6.5, 0.28], [5, 31, 8, 6.5, 0.28], [0, 48, 13, 11, 0.24], [0, 70, 15, 9, 0.2]] : [[-2.2, 32.5, 5, 5.5, 0.3], [2.4, 32.5, 5, 5.5, 0.3], [0, 47, 8, 9, 0.28], [0, 74, 11, 13, 0.24]]) S.pool(x, z, rx, rz, '#ffe6b4', a);
    yield;

    // ================= EVERYTHING STANDING ON IT, far to near; two more of the squad go by on the far side
    const C = BOWLCARS, things = [], put = (n, x, z, deg, o = {}) => { if (seen(x, z)) things.push([z, () => C[n](S, x, z, deg, o)]); };
    S.flushGlows(); S.lane({ d: V.lane, cars: [['oliver', 0, 1], ['chloe', 0, -1]], ms: wide ? 24000 : 16000 });
    put('ball', ...V.ball, -90, { round: 1.25 });
    for (const n of Object.keys(V.cars)) { const [x, z, a] = V.cars[n]; things.push([z, () => C[n](S, x, z, a, n === 'connor' ? { fire: 0.36 } : {})]); }
    for (const [n, x, z, a] of wide ? [['keg', 5.35, 32.4, 0], ['keg', 5.95, 32.9, 0], ['keg', 5.9, 31.9, 0], ['tyres', -4.4, 33.6, 0], ['jack', -0.6, 30.3, -24], ['can', -4.0, 29.6, -60], ['cone', -9.3, 30.2, 0], ['wbin', 10.7, 36, -110], ['wbin', 11.6, 36.4, -80], ['wbin', -10.8, 38, -70], ['cone', 9.6, 30.5, 0], ['cone', -1.2, 45, 0], ['cone', 5.6, 46, 0]] : [['keg', 3.85, 35.4, 0], ['keg', 3.35, 36, 0], ['tyres', -4.35, 38.6, 0], ['jack', 0.42, 30.4, -158], ['can', -1.62, 29.4, -60], ['keg', 1.92, 28.9, 0], ['wbin', 5.3, 52, -110], ['wbin', 6.1, 52.6, -80], ['wbin', -5.9, 53, -60], ['cone', 2.2, 56, 0], ['tyres', 5.6, 38, 0], ['wbin', -5.7, 36, -60]]) put(n, x, z, a);
    // the board by the door says what's on
    { const [x, z] = wide ? [0.42, 29.3] : [-3.05, 28.3]; things.push([z, () => R.aboard(x, z, [['TONIGHT', 0.92, 0.12, '#ffd77e'], ['FOOTBALL', 0.7, 0.13, '#ffffff'], ['(IN CARS)', 0.52, 0.09, '#ffffff'], ['NO REFUNDS', 0.26, 0.085, '#ffb0b0']])]); }
    yield* S.stand(things);
    for (const q of later) S.glow(...q);
    // the air over a warm engine
    { const [x, z, a] = V.cars.connor, t = a * Math.PI / 180, j = C.connor.model().jets[0]; S.smoke([x + j[0] * Math.cos(t) + j[2] * Math.sin(t), j[1] + 0.2, z + j[0] * Math.sin(t) - j[2] * Math.cos(t)], 0.4); }
    // ---- two flags going in the crowd
    S.live.movers = []; if (wide) { R.flag(-21.05, 2.38, FZ + 3.8, ORG, -1, 0); R.flag(15.7, 2.38, FZ + 4.4, BLU, -1, 1); } else { R.flag(-9.2, 1.98, FZ + 2.4, ORG, -1, 0); R.flag(10.4, 1.98, FZ + 2.4, BLU, 1, 1); }
    return S;
  }

  // ------------------------------------------------------------------------------------------------ the squad: each by their own car
  const people = (S) => { const q = SPOT[S.W > S.H ? 'wide' : 'tall'].who; S.people(Object.keys(q).map(n => [n, ...q[n], { k: 1.08 }])); };
  const cast = () => Object.keys(SPOT.tall.who);
  window.PLACES.bowloyster = { icon: 'ball', moods: ['dusk'], title: 'ROCKET LEAGUE · THE OYSTERFLEET', hint: { dusk: 'Tommy says the steering wheel was like that when he got it.' }, draw, people, cast };
})();
