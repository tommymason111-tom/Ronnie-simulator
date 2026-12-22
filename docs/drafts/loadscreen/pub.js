// THE OYSTERFLEET's loading picture: the pub from its car park, laid out in metres from the owner's photos (their massing,
// not their pixels) and drawn by inkstreet.js. One street, any screen shape: only the camera and a few things near it move.
//   the pub's own frame: u = along the front (the gold lettering's wall), h = up, v = out towards the road.
//   main range (half-hipped gable end on the left, lettering front) | porch in the corner | taller tower gable | second
//   gable behind | the glazed first-floor walkway | the hotel building it leads to
(function () {
  const MOODS = {
    day: { name: 'day', ink: [20, 15, 18], shadow: [22, 26, 52], hazeC: [186, 216, 238], sun: [-0.55, 0.8, -0.45], lit: false, wisp: '#ffffff',
      sky: [[0, '#1f62c4'], [0.35, '#3f8be0'], [0.72, '#86c0f2'], [1, '#d3ebfa']], cloud: ['#ffffff', '#a9c4e2', '#e2edf8'],
      mul: { W: [1.04, 1.02, 0.98], S: [0.84, 0.86, 0.94], E: [0.7, 0.74, 0.84], roofW: [1.08, 1.04, 1.0], roofS: [0.93, 0.9, 0.92], leaf: [1.05, 1.03, 0.95], ground: [1, 1, 1], car: [1.02, 1.02, 1.02], under: [0.42, 0.42, 0.52] } },
    dusk: { name: 'dusk', ink: [17, 11, 28], shadow: [14, 8, 40], hazeC: [214, 120, 112], sun: [0.5, 0.65, 0.1], lit: true, wisp: '#ffb27a',
      sky: [[0, '#1d1d55'], [0.3, '#47347f'], [0.58, '#a0508a'], [0.8, '#ee7f66'], [0.94, '#ffb765'], [1, '#ffd38a']], cloud: ['#ff9f7c', '#6a4284', '#ea8a78'],
      mul: { W: [0.86, 0.72, 0.9], S: [0.7, 0.6, 0.84], E: [0.5, 0.42, 0.64], roofW: [0.86, 0.68, 0.76], roofS: [0.72, 0.56, 0.7], leaf: [0.6, 0.6, 0.7], ground: [0.66, 0.58, 0.8], car: [0.76, 0.66, 0.86], under: [0.26, 0.22, 0.38] } },
  };

  function draw(g, W, H, moodName, o = {}) {
    const mood = MOODS[moodName], wide = W > H, dusk = mood.lit, U = wide ? Math.min(W / 1920, H / 1080) : Math.min(W / 1080, H / 1920), more = H / U - (wide ? 1080 : 1920);      // (a taller screen: more sky and more road, the pub stays whole)
    // the camera: a standing eye on a wide screen; up a step ladder on an upright one, so the forecourt opens out below the pub
    const V = wide ? { s0: 42, base: 742, h: 1.85, bx: -11.45, a: 45 } : { s0: 50.5, base: 1142, h: 3.45, bx: -4.1, a: 45 };
    V.base += more * 0.45; const cam = { f: V.s0 * 60 * U, cx: W / 2, hy: (V.base - V.h * V.s0) * U, h: V.h, U };
    const S = InkStreet.make(g, W, H, cam, mood), { col, ink, raw, P, plane, on, rect, fill, stroke, path, trim, mass, win, door, pipe, ridge, text, shadeOn, gpoly, gline, gell, tree, hedge, css, lerp } = S;
    const HW = (z) => (W / 2) / (cam.f / z);      // (half the screen's width in metres, z away)
    g.lineJoin = 'round'; g.lineCap = 'round';
    const wS = (B, v) => plane(B(0, 0, v), B(1, 0, v), B(0, 1, v), 'S'), wW = (B, u) => plane(B(u, 0, 0), B(u, 0, 1), B(u, 1, 0), 'W');
    const slope = (o3, al, up, face, pts3, ex = {}) => { const pl = plane(o3, al, up, face); return { pl, pts: pts3.map(p => pl.inv(p)), mat: 'tiles', ...ex }; };

    // ================= SKY
    S.sky();
    if (!dusk) { const gl = g.createRadialGradient(W * 0.06, -H * 0.02, 0, W * 0.06, -H * 0.02, Math.max(W, H) * 0.55); gl.addColorStop(0, 'rgba(255,248,214,0.85)'); gl.addColorStop(0.25, 'rgba(255,248,214,0.3)'); gl.addColorStop(1, 'rgba(255,248,214,0)'); g.fillStyle = gl; g.fillRect(0, 0, W, H); }
    else { const x = wide ? W * 0.985 : W * 0.9, y = cam.hy - 60 * U, gl = g.createRadialGradient(x, y, 0, x, y, Math.max(W, H) * 0.6); gl.addColorStop(0, 'rgba(255,226,150,0.85)'); gl.addColorStop(0.2, 'rgba(255,190,110,0.42)'); gl.addColorStop(1, 'rgba(255,150,90,0)'); g.fillStyle = gl; g.fillRect(0, 0, W, H);
      const r = S.rng(77); for (let i = 0; i < 90; i++) { const sx = r() * W, sy = r() * r() * cam.hy * 0.55, k = (0.7 + r() * 1.5) * U; g.fillStyle = `rgba(255,246,222,${(0.35 + r() * 0.6) * (1 - sy / (cam.hy * 0.62))})`; g.beginPath(); g.arc(sx, sy, k, 0, 7); g.fill(); }
      const mx = wide ? W * 0.17 : W * 0.86, my = wide ? H * 0.085 : H * 0.075, mr = 34 * U; g.save(); const mg = g.createRadialGradient(mx, my, 0, mx, my, mr * 5); mg.addColorStop(0, 'rgba(255,240,205,0.4)'); mg.addColorStop(1, 'rgba(255,240,205,0)'); g.fillStyle = mg; g.fillRect(mx - mr * 5, my - mr * 5, mr * 10, mr * 10); g.fillStyle = '#fff3d2'; g.beginPath(); g.arc(mx, my, mr, 0.35 - Math.PI / 2, 0.35 + Math.PI / 2); g.arc(mx - mr * 0.42, my - mr * 0.15, mr * 1.02, 0.35 + Math.PI / 2 - 0.42, 0.35 - Math.PI / 2 + 0.42, true); g.closePath(); g.fill(); g.restore(); }
    if (wide) { S.wisps(W * 0.1, H * 0.24, W * 0.5, 6, 5, 0.3); S.wisps(W * 0.55, H * 0.12, W * 0.45, 6, 8, 0.28); S.cloud(W * 0.13, H * 0.3, 430 * U, { seed: 3 }); S.cloud(W * 0.9, H * 0.34, 470 * U, { seed: 8 }); S.cloud(W * 0.72, H * 0.16, 270 * U, { seed: 12, k: 0.26 }); S.cloud(W * 0.29, H * 0.12, 220 * U, { seed: 17, k: 0.24 }); S.cloud(W * 0.55, H * 0.42, 520 * U, { seed: 21, k: 0.22 }); }
    else { S.wisps(0, H * 0.27, W, 7, 5, 0.3); S.wisps(W * 0.1, H * 0.1, W * 0.9, 6, 8, 0.26); S.cloud(W * 0.14, H * 0.335, 460 * U, { seed: 3 }); S.cloud(W * 0.93, H * 0.29, 560 * U, { seed: 8 }); S.cloud(W * 0.62, H * 0.235, 250 * U, { seed: 12, k: 0.24 }); S.cloud(W * 0.95, H * 0.43, 420 * U, { seed: 31, k: 0.26 }); S.cloud(W * 0.1, H * 0.085, 330 * U, { seed: 17, k: 0.26 }); S.cloud(W * 0.8, H * 0.03, 300 * U, { seed: 19, k: 0.22 }); }

    for (const [x, y, k, f, r] of wide ? [[0.565, 0.255, 1.25, 0, -0.1], [0.62, 0.225, 0.9, 1, 0.05], [0.4, 0.245, 0.8, 0, 0.08]] : [[0.36, 0.305, 1.5, 0, -0.1], [0.47, 0.283, 1.05, 1, 0.06], [0.3, 0.262, 0.8, 0, 0.1]]) S.gull(W * x, H * y, k * U, { flip: f, rot: r });

    // ================= THE GROUND, drawn as one piece to every edge (all of it before anything stands on it)
    const FX = 60, kz = 18.4, pv = 20.6;      // (kerb line; back of the pavement)
    { const gr = g.createLinearGradient(0, cam.hy, 0, H), a = (c) => col(c, 'ground'); gr.addColorStop(0, a('#a9a596')); gr.addColorStop(0.35, a('#a19a8c')); gr.addColorStop(1, a('#8f897e')); g.fillStyle = gr; g.fillRect(0, cam.hy, W, H - cam.hy); }
    gpoly([[-300, 95], [300, 95], [300, 900], [-300, 900]], col('#7d9a5a', 'ground', 0.8));      // (verges and gardens beyond the car park)
    const wide0 = HW(pv) + 2;
    // ---- the forecourt: tarred bays by the pub, concrete apron, block paving where you drive in
    const B = S.frame(V.bx, 60, V.a), GB = (u, v) => { const p = B(u, 0, v); return [p[0], p[2]]; };
    S.speckle(-HW(60) - 4, HW(60) + 4, pv, 92, 900, [col('#6f6a60', 'ground', 0.35), col('#c9c3b4', 'ground', 0.4), col('#837d71', 'ground', 0.35)], 0.05, 31);
    gpoly([GB(-7.4, -12), GB(-0.05, -12), GB(-0.05, 3.2), GB(-7.4, 3.2)], col('#8a6660', 'ground'));      // (the maroon-tarred bays against the gable end, as in the photos)
    S.clipTo([GB(-7.4, -12), GB(-0.05, -12), GB(-0.05, 3.2), GB(-7.4, 3.2)].map(p => [p[0], 0, p[1]]), () => S.speckle(-HW(70), HW(70), 52, 76, 420, [col('#5e423f', 'ground', 0.4), col('#b08e86', 'ground', 0.4)], 0.05, 33));
    for (const v of [-9.2, -6.3, -3.4, -0.5]) gline([GB(-5.6, v), GB(-0.7, v)], col('#f1ede2', 'ground'), 0.13);
    gline([GB(-5.6, -11.9), GB(-5.6, 3.1)], col('#f1ede2', 'ground'), 0.13);
    // block paving from the road to the porch
    const ent = wide ? [-5.0, 4.5] : [-3.0, 2.55], pave = [[ent[0], pv], [ent[1], pv], [ent[1] + (wide ? 0.6 : -0.35), 27], [ent[1] + (wide ? 1.4 : -0.62), 33.5], [ent[0] - (wide ? 2.2 : 1), 33.5], [ent[0] - (wide ? 1.0 : 0.4), 27]];
    gpoly(pave, col('#b07a5e', 'ground')); S.clipTo(pave.map(p => [p[0], 0, p[1]]), () => { const r = S.rng(6), pal = ['#a86f55', '#bb8668', '#9b6450', '#c4937a']; let k = 0; for (let z = pv; z < 33.6; z += 0.24, k++) { if (cam.f / z * 0.24 * V.h / z < 0.5) continue; for (let x = -11 + (k % 2) * 0.22; x < 9; x += 0.44) { if (r() < 0.62) gpoly([[x + 0.015, z + 0.015], [x + 0.425, z + 0.015], [x + 0.425, z + 0.225], [x + 0.015, z + 0.225]], col(pal[Math.floor(r() * 4)], 'ground')); } gline([[-11, z], [9, z]], col('#6d4636', 'ground', 0.5), 0.022); } });
    for (let i = 0; i < pave.length; i++) if (i !== 0) gline([pave[i], pave[(i + 1) % pave.length]], col('#d8cfbf', 'ground'), 0.16);
    if (!wide) { const q = [[2.25, 28.9], [9, 28.9], [9, 31.2], [2.05, 31.2]]; gpoly(q, col('#d8cfbf', 'ground')); gpoly([[2.38, 29.08], [9, 29.08], [9, 31.0], [2.2, 31.0]], col('#6f8f45', 'ground')); }      // (the sign's own bed)
    // the pub's own shadow lies away from the sun, under the walkway and along the walls
    gpoly([GB(9, 4.6), GB(16, 4.6), GB(18, 14.4), GB(9.4, 14.4)], css(mood.shadow, 0.34)); gpoly([GB(-0.02, -9), GB(-0.02, 0), GB(4.8, 0.02), GB(4.8, 0.5), GB(-0.5, 0.5), GB(-0.5, -9)], css(mood.shadow, 0.32));
    // ---- pavement, kerb, road: straight lines right across the screen
    gpoly([[-FX, kz], [FX, kz], [FX, pv], [-FX, pv]], col('#b9b4a9', 'ground')); { const r = S.rng(12); for (let x = -Math.ceil(wide0); x < wide0; x += 0.9) for (let j = 0; j < 3; j++) { const z0 = kz + 0.16 + j * 0.69; if (r() < 0.55) gpoly([[x, z0], [x + 0.9, z0], [x + 0.9, z0 + 0.69], [x, z0 + 0.69]], col(['#c4bfb4', '#aea99d', '#bdb8ac'][Math.floor(r() * 3)], 'ground', 0.8)); }
      for (let j = 1; j < 3; j++) gline([[-FX, kz + 0.16 + j * 0.69], [FX, kz + 0.16 + j * 0.69]], col('#6f6a60', 'ground', 0.75), 0.02); for (let x = -Math.ceil(wide0); x < wide0; x += 0.9) for (let j = 0; j < 3; j++) { const xx = x + (j % 2) * 0.45; gline([[xx, kz + 0.16 + j * 0.69], [xx, kz + 0.85 + j * 0.69]], col('#6f6a60', 'ground', 0.75), 0.018); } S.speckle(-wide0, wide0, kz, pv, 300, [col('#8b8578', 'ground', 0.5), col('#dcd7cb', 'ground', 0.6)], 0.014, 41);
      gline([[-FX, pv], [FX, pv]], col('#6f6a60', 'ground', 0.8), 0.04); }
    const rd = g.createLinearGradient(0, P([0, 0, kz])[1], 0, H); rd.addColorStop(0, col('#5b5f69', 'ground')); rd.addColorStop(1, col('#484c57', 'ground')); g.fillStyle = rd; g.fillRect(0, P([0, -0.11, kz - 0.02])[1], W, H);
    const yr = -0.11; { const zb = cam.f * (V.h + 0.11) / (H - cam.hy) * 0.98;
      S.g.save(); S.speckle(-wide0, wide0, zb, kz - 0.1, 1500, [col('#7b808c', 'ground', 0.55), col('#383b45', 'ground', 0.6), col('#6a6e79', 'ground', 0.5)], 0.013, 51); S.g.restore();
      for (const [a, b] of wide ? [[16.2, 17.1], [13.6, 14.4]] : [[15.6, 16.7], [13, 14]]) gpoly([[-FX, a], [FX, a], [FX, b], [-FX, b]], col('#7a7e8a', 'ground', 0.16), yr);      // (the lanes worn a little paler where the wheels run)
      const gap = [ent[0] - 0.4, ent[1] + 0.4]; for (const z of (wide ? [kz - 0.3, kz - 0.62] : [kz - 0.28, kz - 0.5])) for (const [x0, x1] of [[-FX, FX]]) gline([[x0, z], [x1, z]], col('#f4c838', 'ground'), wide ? 0.13 : 0.09, yr);
      const zd = wide ? 15.4 : 12.05; for (let x = -40.6; x < 40; x += 3.1) gpoly([[x, zd], [x + 1.75, zd], [x + 1.75, zd + 0.12], [x, zd + 0.12]], col('#f1efe8', 'ground'), yr);
      if (wide) { const mh = 3.5, mz = 14.0; gell(mh, mz, 0.36, 0.36, ink(0.9), yr); gell(mh, mz, 0.32, 0.32, col('#6d6f77', 'ground'), yr); gell(mh, mz, 0.23, 0.23, col('#53555e', 'ground'), yr); for (let i = -2; i < 3; i++) gline([[mh - 0.18, mz + i * 0.09], [mh + 0.18, mz + i * 0.09]], col('#8f919a', 'ground'), 0.03, yr); } }
    // the kerb: stones with a top and a face, dropped across the entrance
    { const top = (x) => { const a = ent[0] - 0.2, b = ent[1] + 0.2, k = Math.min(Math.max((a - x) / 0.9, (x - b) / 0.9), 1); return k <= 0 ? -0.07 : lerp(-0.07, 0.0, k); }; const n0 = -Math.ceil(wide0); for (let x = n0; x < wide0; x += 0.9) { const y0 = top(x), y1 = top(x + 0.9), q = [[x, y0, kz], [x + 0.9, y1, kz], [x + 0.9, y1, kz + 0.16], [x, y0, kz + 0.16]]; if (Math.max(y0, y1) < 0) fill([[x, y0, kz + 0.15], [x + 0.9, y1, kz + 0.15], [x + 0.9, 0, kz + 0.5], [x, 0, kz + 0.5]], col('#c9c4b8', 'ground')); fill([[x, yr, kz], [x + 0.9, yr, kz], [x + 0.9, y1, kz], [x, y0, kz]], col('#9b978d', 'ground')); fill(q, col('#d6d2c7', 'ground')); }
      const lw = S.lwAt(cam.f / kz); const X = []; for (let x = n0; x <= wide0; x += 0.9) X.push(x); stroke(X.map(x => [x, top(x), kz]), ink(0.85), lw * 1.1); stroke(X.map(x => [x, yr, kz]), ink(), lw * 1.7); for (const x of X) { stroke([[x, top(x), kz + 0.16], [x, top(x), kz], [x, yr, kz]], ink(0.6), lw * 0.8); } stroke(X.map(x => [x, top(x), kz + 0.16]), ink(0.45), lw * 0.8);
      const dx = -2.1; if (!wide) { gpoly([[dx, kz - 0.42], [dx + 0.62, kz - 0.42], [dx + 0.62, kz - 0.03], [dx, kz - 0.03]], ink(), yr); for (let i = 0; i < 6; i++) gline([[dx + 0.06 + i * 0.1, kz - 0.38], [dx + 0.06 + i * 0.1, kz - 0.06]], col('#8a8d96', 'ground'), 0.045, yr); } }

    // ================= THE DISTANCE: far fields and the estuary's cranes, then roofs and trees, paler the further off
    S.haze = 0.8; { const r = S.rng(5), y = cam.hy + 2 * U; for (const [z, h, hz, sd] of [[620, 15, 0.82, 5], [420, 13, 0.74, 9]]) { S.haze = hz; const q = S.rng(sd), pts = []; for (let x = -HW(z) - 20; x < HW(z) + 20; x += 7) pts.push([x, h * (0.45 + q() * 0.55), z]); g.beginPath(); pts.forEach((p, i) => { const a = P(p); if (i) { const b = P(pts[i - 1]), mx = (a[0] + b[0]) / 2; g.quadraticCurveTo(mx, Math.min(a[1], b[1]) - 5 * U, a[0], a[1]); } else g.moveTo(a[0], a[1]); }); const e = P([HW(z) + 20, 0, z]), st = P([-HW(z) - 20, 0, z]); g.lineTo(e[0], e[1] + 4 * U); g.lineTo(st[0], st[1] + 4 * U); g.closePath(); g.fillStyle = col('#4e7a55', 'leaf'); g.fill(); }
    }
    // a street of neighbours: ordinary Canvey houses, quieter than the pub
    function house(x, z, deg, q) { const F = S.frame(x, z, deg), w = q.w || 8, d = q.d || 7, e = q.e || 5, rh = q.r || 2.7, s = plane(F(0, 0, 0), F(1, 0, 0), F(0, 1, 0), 'W'), pW = P(F(0, 0, -d))[0] < P(F(0, 0, 0))[0], side = plane(F(pW ? 0 : w, 0, 0), F(pW ? 0 : w, 0, -1), F(pW ? 0 : w, 1, 0), 'E'), ov = 0.35, hp = q.hip ? 1 : 0, rp = q.rp || ['#a9563c', '#9c4c35', '#b86548', '#8f452f'];
      const wall = q.brick ? { mat: 'brick', pal: q.pal } : { mat: 'render', c: q.c || '#efe6d4' };
      if (q.ch !== 0) { const cu = q.chu || w * 0.72, ck = S.frame(...[F(cu, 0, -d / 2 - 0.1)[0], F(cu, 0, -d / 2 - 0.1)[2]], deg); mass([{ pl: wS(ck, 0.4), pts: [[-0.45, e], [0.45, e], [0.45, e + rh + 1.1], [-0.45, e + rh + 1.1]], mat: 'brick', pal: ['#a8583c', '#96492f', '#b96a4a'] }, { pl: wS(ck, 0.4), pts: [[-0.56, e + rh + 1.0], [0.56, e + rh + 1.0], [0.56, e + rh + 1.2], [-0.56, e + rh + 1.2]], mat: 'flat', c: '#8a4a34' }], { lw: 2 }); for (const x2 of [-0.22, 0.22]) trim(rect(wS(ck, 0.4), x2 - 0.13, e + rh + 1.2, 0.26, 0.34), '#c56a48', 'S', 1); }
      const f = [{ pl: side, pts: hp ? [[0, 0], [d, 0], [d, e], [0, e]] : [[0, 0], [d, 0], [d, e], [d / 2, e + rh], [0, e]], ...wall }, { pl: s, pts: [[0, 0], [w, 0], [w, e], [0, e]], ...wall }];
      const ez = e - ov * rh / (d / 2), i0 = hp ? d / 2 * 0.9 : -ov, i1 = hp ? w - d / 2 * 0.9 : w + ov; const O = F(-ov, ez, ov), Al = F(1, ez, ov), Up = F(-ov, e + rh, -d / 2);
      if (hp) { const uu = pW ? 0 : w, sg = pW ? -1 : 1; f.push(slope(F(uu + sg * ov, ez, 0), F(uu + sg * ov, ez, -1), F(pW ? i0 : i1, e + rh, 0), 'roofS', [F(uu + sg * ov, ez, ov), F(uu + sg * ov, ez, -d - ov), F(pW ? i0 : i1, e + rh, -d / 2)], { pal: rp, clean: 1 })); }
      f.push(slope(O, Al, Up, 'roofW', [F(-ov, ez, ov), F(w + ov, ez, ov), F(i1, e + rh, -d / 2), F(i0, e + rh, -d / 2)], { pal: rp, clean: 1 })); mass(f, { lw: 2.3 });
      trim([F(-ov, ez - 0.2, ov), F(w + ov, ez - 0.2, ov), F(w + ov, ez + 0.02, ov), F(-ov, ez + 0.02, ov)], '#f4f2ea', 'S', 1); shadeOn(s, [[0, ez - 0.55], [w, ez - 0.55], [w, ez - 0.18], [0, ez - 0.18]], 0.3);
      const n = q.n || 2, bw = w / n; for (let i = 0; i < n; i++) { const cx = bw * (i + 0.5); win(s, cx - 0.75, e - 1.95, 1.5, 1.15, { net: 1, lit: dusk && (i + (q.seed || 0)) % 2 === 0 }); if ((i + (q.dr || 0)) % 2 === 0) win(s, cx - 0.95, 0.85, 1.9, 1.3, { cols: 3, lit: dusk && (i + (q.seed || 0)) % 3 !== 1 }); else door(s, cx - 0.5, 1.0, 2.05, { c: q.dc || '#2f5d8a', glass: 1, frame: '#f1efe6' }); } }
    const fence = (x0, x1, z, h) => { const pl = plane([x0, 0, z], [x1, 0, z], [x0, 1, z], 'S'), w = x1 - x0; mass([{ pl, pts: [[0, 0], [w, 0], [w, h], [0, h]], mat: 'flat', c: '#b98a5c' }], { lw: 2 }); for (let a = 0; a < w; a += 0.24) stroke([pl(a, 0), pl(a, h)], ink(0.35), S.lwAt(cam.f / z) * 0.8); for (let a = 0; a < w; a += 1.9) trim(rect(pl, a, 0, 0.15, h + 0.1), '#9c7149', 'S', 1); trim(rect(pl, 0, h - 0.02, w, 0.09), '#cda274', 'S', 1); };
    S.haze = 0.5; { const r = S.rng(14); const zz = 150; const xs = wide ? [-50, -37, -24, 27, 40, 52] : [-24, -11, 9, 21]; xs.forEach((x, i) => { tree(x - 6, zz + 4, 8 + r() * 3, { seed: 40 + i, w: 9, n: 9, leaf: 8, nosh: 1 }); house(x - 4.5, zz, 84 + r() * 14, { w: 10, e: 5, r: 3.1, hip: i % 2, c: ['#e9ddc8', '#dfd3c4', '#efe8da'][i % 3], brick: i % 3 === 1, seed: i, chu: 7 }); }); }
    S.haze = 0.3;
    if (wide) { house(-34.5, 97, 78, { w: 10, d: 8, e: 5.2, r: 3.2, brick: 1, n: 2, dr: 0, seed: 0, dc: '#7a2236' }); tree(-23.2, 92, 9, { seed: 3, w: 7.5 }); tree(-38, 90, 7, { seed: 6, w: 6, pal: 'LIME' }); }
    else { tree(-14.6, 94, 10, { seed: 3, w: 7.5 }); tree(-17.6, 88, 6.5, { seed: 6, w: 6, pal: 'LIME' }); }
    // behind the walkway: the long pale house with the jettied upper floor you can see through the gap in the photo
    { const F = S.frame(V.bx + 11, 92, 84), s = wS(F, 0), w = 30; mass([{ pl: s, pts: [[0, 0], [w, 0], [w, 2.6], [0, 2.6]], mat: 'brick', pal: ['#8f5a44', '#a0674e', '#7f4c39'] }, { pl: wS(F, 0.6), pts: [[-0.4, 2.6], [w + 0.4, 2.6], [w + 0.4, 5], [-0.4, 5]], mat: 'render', c: '#f0dcd2' }, slope(F(-0.7, 4.9, 1), F(1, 4.9, 1), F(-0.7, 7.6, -3), 'roofW', [F(-0.7, 4.9, 1), F(w + 0.7, 4.9, 1), F(w + 0.7, 7.6, -3), F(-0.7, 7.6, -3)], { pal: ['#8a6a58', '#7c5d4d', '#977665', '#6f5244'], clean: 1 })], { lw: 2.3 }); for (let a = 0.4; a < w; a += 2.3) { trim(rect(wS(F, 0.6), a, 2.62, 0.2, 2.3), '#4b352c', 'S', 0.8); } for (let a = 3.2; a < w - 2; a += 4.6) { win(wS(F, 0.6), a, 3.3, 1.3, 1.1, { lit: dusk && a % 3 < 1.6 }); win(s, a, 0.9, 1.4, 1.1, { lit: dusk && a % 2 < 1 }); } }
    if (wide) { tree(24.6, 88, 9.6, { seed: 9, w: 8 }); tree(31.6, 80, 7.4, { seed: 11, w: 7, pal: 'LIME' }); house(29.5, 104, 100, { w: 10, d: 8, e: 5.2, r: 3, hip: 1, seed: 1, c: '#f1e6cf', dc: '#7a2236' }); S.shadow(35, 92, 3, 1, 0.2); S.car('suv', 31.2, 93, 196, '#3c5a4a', {}); fence(18.5, HW(80) + 2, 80, 1.15); }
    S.haze = 0.14; if (wide) { hedge(-HW(76) - 2, V.bx - 9.5, 76, 1.7, { seed: 61, pal: 'DARKG' }); } else hedge(-HW(76) - 2, V.bx - 7.6, 76, 1.8, { seed: 61, pal: 'DARKG' });
    S.haze = 0;

    // ================= THE PUB
    pub(S, B, dusk, { wS, wW, slope });

    // ================= WHAT STANDS IN FRONT OF IT, far to near
    const things = [], put = (z, f) => things.push([z, f]);
    front(S, B, dusk, wide, { put, wS, wW, slope, HW, ent, pv, V });
    things.sort((a, b) => b[0] - a[0]).forEach(t => t[1]());
    S.flushGlows();
    return S;
  }

  // ------------------------------------------------------------------------------------------------ the building itself
  function pub(S, B, dusk, { wS, wW, slope }) {
    const { col, ink, raw, P, plane, on, rect, fill, stroke, path, trim, mass, win, door, pipe, ridge, text, shadeOn, css, lerp, g } = S;
    { const o0 = B(0, 0, 0), u1 = B(1, 0, 0), v1 = B(0, 0, 1); B.ux = u1[0] - o0[0]; B.uz = u1[2] - o0[2]; B.vx = v1[0] - o0[0]; B.vz = v1[2] - o0[2]; }
    const BR = 2.9, ov = 0.34, BO = '#2b3138';
    // boards over brick, the boards standing proud of the brickwork by a hand
    const lower = (pl, a0, a1, seed) => ({ pl, pts: [[a0, 0], [a1, 0], [a1, BR], [a0, BR]], mat: 'brick', seed, edge: 0 });
    const dripS = (pl, a0, a1) => { shadeOn(pl, [[a0, BR - 0.42], [a1, BR - 0.42], [a1, BR], [a0, BR]], 0.45); trim(rect(pl, a0 - 0.1 * (pl.face === 'S'), BR - 0.09, a1 - a0 + 0.1, 0.17, 0.1), '#171a1f', pl.face, 1.1); };
    const plinth = (pl, a0, a1) => { fill(rect(pl, a0, 0, a1 - a0, 0.34), col('#8f5638', pl.face, 0.55)); shadeOn(pl, [[a0, 0], [a1, 0], [a1, 0.12], [a0, 0.12]], 0.45); };
    // roof heights
    const mF = (v) => 9.6 - 0.947 * (v + 3.8), mR = (v) => 9.6 + 0.98 * (v + 3.8), tW = (u) => 8 + 0.985 * (u - 9), tE = (u) => 8 + 0.985 * (15.5 - u);
    const barge = (pts, face, lw = 1.5) => { for (let i = 0; i < pts.length - 1; i++) { const a = pts[i], b = pts[i + 1]; trim([[a[0], a[1] - 0.3, a[2]], [b[0], b[1] - 0.3, b[2]], [b[0], b[1] + 0.04, b[2]], [a[0], a[1] + 0.04, a[2]]], '#f7f5ee', face, lw); } };
    // the underside of an overhanging verge, seen from below: from the wall line out to the bargeboard
    const soffit = (pts, back) => { for (let i = 0; i < pts.length - 1; i++) { const a = pts[i], b = pts[i + 1], q = [[a[0], a[1] - 0.2, a[2]], [b[0], b[1] - 0.2, b[2]], back(b, -0.2), back(a, -0.2)]; path(q); g.fillStyle = col('#5c6270', 'under'); g.fill(); g.strokeStyle = ink(); g.lineWidth = S.lwAt(P(a)[2]) * 1.5; g.stroke(); } };
    const inS = (p, dy) => [p[0] - B.vx * ov, p[1] + dy, p[2] - B.vz * ov], inW = (p, dy) => [p[0] + B.ux * ov, p[1] + dy, p[2] + B.uz * ov], boxEnd = (tip, wall, top, face) => trim([[tip[0], tip[1] - 0.3, tip[2]], [wall[0], tip[1] - 0.3, wall[2]], [top[0], top[1] - 0.24, top[2]]], '#f7f5ee', face, 1.3),
      verge = (pts, face, lw) => { soffit(pts, face === 'S' ? inS : inW); const n = pts.length - 1, end = (a, b) => { const e = face === 'S' ? [B.ux, B.uz] : [B.vx, B.vz], sg = Math.sign((b[0] - a[0]) * e[0] + (b[2] - a[2]) * e[1]), w = [a[0] + e[0] * ov * sg, a[1], a[2] + e[1] * ov * sg], L = Math.hypot(b[0] - a[0], b[2] - a[2]); boxEnd(a, w, [w[0], a[1] + (b[1] - a[1]) * ov / L, w[2]], face); }; end(pts[0], pts[1]); end(pts[n], pts[n - 1]); barge(pts, face, lw); };

    // ---- the second gable, furthest off
    { const v1 = 2.6, u0 = 16.2, u1 = 21.6, um = 18.9, e = 7.7, ap = 10.6, sl = (ap - e) / (um - u0), s = wS(B, v1); const h0 = e - ov * sl; mass([{ pl: s, pts: [[u0, 0], [u1, 0], [u1, BR], [u0, BR]], mat: 'brick', seed: 31, edge: 0 }, { pl: s, pts: [[u0, BR], [u1, BR], [u1, e], [um, ap], [u0, e]], mat: 'boards', seed: 32 }, slope(B(u0 - ov, h0, v1), B(u0 - ov, h0, 0), B(um, ap, v1), 'roofW', [B(u0 - ov, h0, v1 + ov), B(u0 - ov, h0, -6), B(um, ap, -6), B(um, ap, v1 + ov)], { seed: 33 })]); verge([B(u0 - ov, h0, v1 + ov), B(um, ap, v1 + ov), B(u1 + ov, h0, v1 + ov)], 'S'); shadeOn(s, [[u0, e - 0.5], [um, ap - 0.55], [u1, e - 0.5], [u1, e - 0.85], [um, ap - 1.0], [u0, e - 0.85]], 0.35); win(s, um - 0.6, 7.2, 1.2, 1.1, { lit: 1, trans: 0.62 }); win(s, um - 0.6, 4.2, 1.2, 1.1, { lit: 0, trans: 0.62 }); ridge(B(um, ap + 0.05, v1 + ov), B(um, ap + 0.05, -6), { seed: 34 }); }

    // ---- the tower: its gable to the front, its long side to the left
    const tw = wW(B, 9), ts = wS(B, 4.5), te0 = tW(9 - ov), ap = 11.2;
    mass([{ pl: tw, pts: [[-6, BR], [4.5, BR], [4.5, 8], [-6, 8]], mat: 'boards', seed: 41 }, lower(tw, -6, 4.5, 42), lower(ts, 9, 15.5, 43), { pl: ts, pts: [[9, BR], [15.5, BR], [15.5, 8], [12.25, ap], [9, 8]], mat: 'boards', seed: 44 },
      slope(B(9 - ov, te0, 0), B(9 - ov, te0, 1), B(12.25, ap, 0), 'roofW', [B(9 - ov, te0, -6), B(9 - ov, te0, 4.5 + ov), B(12.25, ap, 4.5 + ov), B(12.25, ap, -6)], { seed: 45 })]);
    ridge(B(12.25, ap + 0.05, -6), B(12.25, ap + 0.05, 4.5 + ov), { seed: 46 });
    shadeOn(ts, [[9, 8 - 0.42], [12.25, ap - 0.42], [15.5, 8 - 0.42], [15.5, 8 - 0.85], [12.25, ap - 0.92], [9, 8 - 0.85]], 0.42);
    verge([B(9 - ov, te0, 4.5 + ov), B(12.25, ap, 4.5 + ov), B(15.5 + ov, te0, 4.5 + ov)], 'S');
    dripS(tw, 0, 4.5); plinth(tw, 0, 4.5); dripS(ts, 9, 15.5); plinth(ts, 9, 15.5);
    win(ts, 10.05, 7.1, 1.25, 1.25, { cols: 1, trans: 0.55, open: [0], lit: 1, who: 1 });
    // the ground floor under the walkway: the white LIGHTHOUSE board, a door and its windows
    door(ts, 9.75, 1.0, 2.1, { c: '#6b1f2c', glass: 1 }); trim(rect(ts, 11.2, 0.95, 2.1, 1.25, 0.06), '#f7f4ea', 'S', 1.6); win(ts, 13.75, 0.95, 1.2, 1.15, { lit: 1, cols: 2 });

    // ---- the main range: lettering front, half-hipped gable end
    const mw = wW(B, 0), ms = wS(B, 0), eF = mF(ov), eR = mR(-9 - ov), hh = 8.2, vF = -3.8 + (9.6 - hh) / 0.947, vR = -3.8 - (9.6 - hh) / 0.98, vV = -3.8 + (9.6 - te0) / 0.947;
    mass([{ pl: ms, pts: [[0, BR], [9, BR], [9, 6], [0, 6]], mat: 'boards', seed: 51 }, lower(ms, 0, 9, 52), { pl: mw, pts: [[-9, BR], [0, BR], [0, 6], [vF, hh], [vR, hh], [-9, mR(-9)]], mat: 'boards', seed: 53 }, lower(mw, -9, 0, 54),
      slope(B(0, eF, ov), B(1, eF, ov), B(0, 9.6, -3.8), 'roofS', [B(-ov, eF, ov), B(9, eF, ov), B(9, te0, vV), B(9 - ov, te0, vV), B(10.62, 9.6, -3.8), B(1.25, 9.6, -3.8), B(-ov, hh, vF)], { seed: 55 }),
      slope(B(-ov, hh, 0), B(-ov, hh, 1), B(1.25, 9.6, 0), 'roofW', [B(-ov, hh, vR), B(-ov, hh, vF), B(1.25, 9.6, -3.8)], { seed: 56 })]);
    ridge(B(1.25, 9.65, -3.8), B(10.55, 9.65, -3.8), { seed: 57 }); ridge(B(-ov, hh + 0.05, vF), B(1.25, 9.65, -3.8), { seed: 58, h: 0.14 });
    // the valley where its roof runs into the tower's: lead, one line
    { const a = B(9 - ov, te0, vV), b = B(10.62, 9.6, -3.8); stroke([a, b], ink(), S.lwAt(P(a)[2]) * 4.6); stroke([a, b], col('#8f99a6', 'roofW'), S.lwAt(P(a)[2]) * 2.2); }
    // flashing up the tower wall where the front slope meets it
    { const a = B(9, eF + 0.1, ov), b = B(9, te0 - 0.25, vV); stroke([a, b], ink(), S.lwAt(P(a)[2]) * 4.4); stroke([a, b], col('#e9e7df', 'W'), S.lwAt(P(a)[2]) * 2.4); }
    // the tower's own eave, over the front slope: soffit shadow, white fascia, dark gutter
    { const y = te0; shadeOn(tw, [[vV + 0.2, y - 0.75], [4.5, y - 0.75], [4.5, y - 0.3], [vV + 0.2, y - 0.3]], 0.42); trim([B(9 - ov, y - 0.3, vV), B(9 - ov, y - 0.3, 4.5 + ov), B(9 - ov, y + 0.03, 4.5 + ov), B(9 - ov, y + 0.03, vV)], '#f7f5ee', 'W', 1.5); }
    // eaves and bargeboards of the main range
    shadeOn(ms, [[0, eF - 0.72], [9, eF - 0.72], [9, eF - 0.28], [0, eF - 0.28]], 0.45); 
    shadeOn(mw, [[vR - 0.1, hh - 0.7], [vF + 0.1, hh - 0.7], [vF, hh - 0.25], [vR, hh - 0.25]], 0.4); shadeOn(mw, [[vF, hh - 0.3], [0, 6 - 0.3], [0, 6 - 0.72], [vF, hh - 0.72]], 0.34); shadeOn(mw, [[vR, hh - 0.3], [-9, mR(-9) - 0.3], [-9, mR(-9) - 0.72], [vR, hh - 0.72]], 0.34);
    verge([B(-ov, eR, -9 - ov), B(-ov, hh, vR), B(-ov, hh, vF), B(-ov, eF, ov)], 'W'); trim([B(-ov, eF - 0.3, ov), B(9, eF - 0.3, ov), B(9, eF + 0.03, ov), B(-ov, eF + 0.03, ov)], '#f7f5ee', 'S', 1.5);
    dripS(mw, -9, 0); plinth(mw, -9, 0); dripS(ms, 0, 9); plinth(ms, 0, 9);
    // the gable end: three small windows up under the hip, the service doors, the black timber gate
    for (const [a, l] of [[-5.45, 1], [-4.35, 1], [-2.95, 0]]) win(mw, a, 6.2, 0.72, 1.05, { cols: 1, trans: 0.5, lit: l });
    door(mw, -8.2, 0.95, 2.05, { c: '#5a2f28' }); door(mw, -5.0, 0.95, 2.05, { c: '#5a2f28' }); trim(rect(mw, -6.7, 1.75, 0.75, 0.5, 0.05), '#f3f1ea', 'W', 1); text(mw, 'STAFF', -6.32, 1.92, 0.16, 'bold $px Arial, sans-serif', raw('#b3203a'), { d: 0.06, max: 0.6 });
    pipe(mw, -3.28, 0, hh - 0.3); pipe(ms, 0.28, 0, eF - 0.3); pipe(tw, 4.28, 0, te0 - 0.3);
    // the lettering, gold on the black boards, left of the porch
    { const gold = dusk ? '#ffd77e' : '#f0c35a', sh = { shadow: 0.045, shadowC: '#0a0806', d: 0.06 }, cu = 3.35, f = '900 $px Georgia, "Times New Roman", serif'; text(ms, 'OYSTERFLEET', cu, 4.32, 0.76, f, gold, { ...sh, max: 5.9, sp: 0.02 }); text(ms, 'HOTEL', cu, 3.8, 0.34, f, gold, { ...sh, sp: 0.12 }); text(ms, 'PUB & RESTAURANT', cu - 0.12, 3.25, 0.36, f, gold, { ...sh, max: 4.5, sp: 0.03 });
      for (const u of [1.35, 3.35, 5.35]) { const a = B(u, 5.3, 0), b = B(u, 5.38, 0.42), c = B(u, 5.33, 0.46); stroke([a, b, c], ink(), S.lwAt(P(a)[2]) * 2.4); trim([B(u - 0.15, 5.2, 0.46), B(u + 0.15, 5.2, 0.46), B(u + 0.07, 5.34, 0.46), B(u - 0.07, 5.34, 0.46)], '#c8a24a', 'S', 1.2); if (dusk) S.glow(B(u, 4.6, 0.2), 1.5, '#ffc766', 0.5); } }
    // the blue plaque on the brick
    { const p = P(ms(1.35, 2.05, 0.04)), q = P(ms(1.65, 2.05, 0.04)), ry = 0.3 * p[2], rx = Math.hypot(q[0] - p[0], q[1] - p[1]); g.save(); g.beginPath(); g.ellipse(p[0], p[1], rx, ry, 0, 0, 7); g.fillStyle = col('#2f6fd0', 'S'); g.fill(); g.strokeStyle = ink(); g.lineWidth = S.lwAt(p[2]) * 1.4; g.stroke(); g.beginPath(); g.ellipse(p[0], p[1], rx * 0.78, ry * 0.78, 0, 0, 7); g.strokeStyle = raw('#ffffff', 0.9); g.lineWidth = S.lwAt(p[2]) * 0.9; g.stroke(); g.restore(); for (const y of [2.12, 2.02, 1.92]) stroke([ms(1.22, y, 0.05), ms(1.48, y, 0.05)], raw('#ffffff', 0.85), S.lwAt(p[2]) * 0.9); }
    // the tower's side: two windows, one over the other, top lights pushed open
    win(tw, 1.35, 6.0, 1.9, 1.3, { cols: 2, trans: 0.55, open: [0, 1], lit: 1, who: 1 }); win(tw, 1.35, 3.95, 1.9, 1.1, { cols: 2, trans: 0.5, open: [0], lit: 1, gl: 0.8 });

    // ---- the porch across the corner: brick skirts, leaded lights, double doors, its tiled roof and the maroon canopy
    { const A = [5.5, 0], D0 = [5.5, 1.35], E0 = [7.55, 3.55], Z = [9, 3.55], y = 2.62, W3 = (a, b, h0, h1) => { const pl = plane(B(a[0], 0, a[1]), B(b[0], 0, b[1]), B(a[0], 1, a[1]), 'W'); return pl; };
      const L = Math.hypot(E0[0] - D0[0], E0[1] - D0[1]), f1 = W3(A, D0), f2 = W3(D0, E0), f3 = plane(B(E0[0], 0, E0[1]), B(Z[0], 0, Z[1]), B(E0[0], 1, E0[1]), 'S');
      const sg = P(B(5, 0, 2))[2]; S.fill([B(5.2, 0, 0), B(5.2, 0, 1.6), B(7.45, 0, 4), B(9, 0, 4), B(9, 0, 0)], css(S.mood.shadow, 0.35));
      mass([{ pl: f1, pts: [[0, 0], [1.35, 0], [1.35, y], [0, y]], mat: 'brick', seed: 61 }, { pl: f3, pts: [[0, 0], [1.45, 0], [1.45, y], [0, y]], mat: 'brick', seed: 62 }, { pl: f2, pts: [[0, 0], [L, 0], [L, y], [0, y]], mat: 'flat', c: '#2a1a16' }]);
      const lead = (pl, a, b, w, h) => { trim(rect(pl, a - 0.07, b - 0.07, w + 0.14, h + 0.14, 0.03), '#3a2018', pl.face, 1.3); const q = rect(pl, a, b, w, h, 0.03); fill(q, dusk ? raw('#ffb648') : col('#27418c', pl.face)); S.clipTo(q, () => { const s = P(pl(a, b))[2]; if (dusk) fill(rect(pl, a, b + h * 0.5, w, h * 0.5, 0.03), raw('#ffe08a', 0.7)); const c = P(pl(a + w / 2, b + h * 0.62, 0.03)); g.fillStyle = dusk ? raw('#e3483a') : col('#4f78d8', pl.face); g.beginPath(); g.ellipse(c[0], c[1], w * s * 0.22, h * s * 0.2, 0, 0, 7); g.fill(); g.strokeStyle = dusk ? raw('#5a2a10') : col('#dfe6f2', pl.face); g.lineWidth = Math.max(0.7 * S.U, s * 0.018); g.stroke(); for (let i = -3; i < 7; i++) { stroke([pl(a + i * 0.24, b, 0.03), pl(a + i * 0.24 + h * 0.6, b + h, 0.03)], dusk ? raw('#5a2a10') : col('#cfd8ea', pl.face, 0.9), Math.max(0.7 * S.U, s * 0.016)); stroke([pl(a + i * 0.24 + h * 0.6, b, 0.03), pl(a + i * 0.24, b + h, 0.03)], dusk ? raw('#5a2a10') : col('#cfd8ea', pl.face, 0.9), Math.max(0.7 * S.U, s * 0.016)); } }); path(q); g.strokeStyle = ink(); g.lineWidth = S.lwAt(P(pl(a, b))[2]) * 1.1; g.stroke(); if (dusk) S.glows.push([P(pl(a + w / 2, b + h / 2)), 1.0 * P(pl(a, b))[2], '#ffb648', 0.4]); };
      lead(f1, 0.24, 1.02, 0.86, 1.35); lead(f3, 0.24, 1.02, 0.97, 1.35);
      // the doorway: oak posts, one leaf open on the bar's light
      const dw = 1.9, da = (L - dw) / 2; fill(rect(f2, da, 0, dw, 2.2, 0.02), dusk ? raw('#ffb14a') : col('#54301e', 'W')); { const q = rect(f2, da, 0, dw, 2.2, 0.02); S.clipTo(q, () => { fill(rect(f2, da, 1.35, dw, 0.85, 0.02), dusk ? raw('#ffe3a0', 0.85) : col('#c98a3f', 'W', 0.9)); fill(rect(f2, da, 0.95, dw, 0.12, 0.02), col('#3a1f14', 'W')); for (let i = 0; i < 7; i++) fill(rect(f2, da + 0.5 + i * 0.17, 1.07, 0.07, 0.24, 0.02), [raw('#7fd07a'), raw('#ffe9b0'), raw('#e8743a')][i % 3]); }); }
      door(f2, da, 0.92, 2.15, { c: '#5b3423', glass: 1, frame: '#3a2018' }); { const x = da + 1.86, q = [f2(x, 0, 0.02), f2(x + 0.12, 0, 0.75), f2(x + 0.12, 2.12, 0.75), f2(x, 2.12, 0.02)]; trim(q, '#6a3f2b', 'S', 1.4); }
      for (const x of [0.0, da - 0.24, da + dw + 0.04, L - 0.2]) trim(rect(f2, x, 0, 0.2, y, 0.05), '#5a3626', 'W', 1.3);
      const k = 0.36, Ax = [A[0] - k, 0], Dx = [D0[0] - k, D0[1] + k * 0.42], Ex = [E0[0] - k * 0.42, E0[1] + k], Zx = [9, E0[1] + k], ye = 2.5, T = B(8.5, 4.5, 0.5), T0 = B(8.5, 4.5, 0), T1 = B(9, 4.5, 0.5), b3 = (q, h = ye) => B(q[0], h, q[1]);
      for (const [pl, a, b] of [[f1, 0, 1.35], [f3, 0, 1.45], [f2, 0, L]]) shadeOn(pl, [[a, y - 0.55], [b, y - 0.55], [b, y], [a, y]], 0.5);
      const rs = (p, q, tip, pts, face, seed) => { const m = [0, 1, 2].map(i => (p[i] + q[i]) / 2), ax = S.norm(S.sub(q, p)), d = S.sub(tip, p), t = d[0] * ax[0] + d[1] * ax[1] + d[2] * ax[2], foot = [0, 1, 2].map(i => p[i] + ax[i] * t), up = S.sub(tip, foot), o2 = p; return slope(o2, q, [0, 1, 2].map(i => o2[i] + up[i]), face, pts, { seed, ch: 0.24, bw: 0.22 }); };
      mass([rs(b3(Ax), b3(Dx), T, [b3(Ax), b3(Dx), T, T0], 'roofW', 63), rs(b3(Dx), b3(Ex), T, [b3(Dx), b3(Ex), T], 'roofW', 64), rs(b3(Ex), b3(Zx), T, [b3(Ex), b3(Zx), T1, T], 'roofS', 65)]);
      ridge(b3(Dx, ye + 0.06), [T[0], T[1] + 0.04, T[2]], { h: 0.13, seed: 66 }); ridge(b3(Ex, ye + 0.06), [T[0], T[1] + 0.04, T[2]], { h: 0.13, seed: 67 });
      for (const [p, q, fc] of [[Ax, Dx, 'W'], [Dx, Ex, 'W'], [Ex, Zx, 'S']]) trim([b3(p, ye - 0.2), b3(q, ye - 0.2), b3(q, ye + 0.03), b3(p, ye + 0.03)], '#f7f5ee', fc, 1.3);
      // the canopy: a maroon triangle standing off the middle slope, its valance over the doors
      const m = (t, u, off) => { const p = b3(Dx), q = b3(Ex), n = f2.n; return [0, 1, 2].map(i => lerp(lerp(p[i], q[i], t), T[i], u) + n[i] * off); }, cl = m(0.07, 0, 0.42), cr = m(0.93, 0, 0.42), ct = m(0.5, 0.86, 0.3), dn = (p, d) => [p[0], p[1] - d, p[2]];
      mass([{ pl: plane(cl, cr, [cl[0], cl[1] + 1, cl[2]], 'W'), pts: [[0, -0.34], [Math.hypot(...S.sub(cr, cl)), -0.34], [Math.hypot(...S.sub(cr, cl)), 0.02], [0, 0.02]], mat: 'flat', c: '#7e1230' }]);
      const cp = plane(cl, cr, [0, 1, 2].map(i => cl[i] + ct[i] - (cl[i] + cr[i]) / 2), 'W'); mass([{ pl: cp, pts: [cl, cr, ct].map(cp.inv), mat: 'flat', c: '#a5173c' }]);
      const wc = Math.hypot(...S.sub(cr, cl)), hc = Math.hypot(...[0, 1, 2].map(i => ct[i] - (cl[i] + cr[i]) / 2)); S.clipTo([cl, cr, ct], () => { fill(on(cp, [[wc * 0.5, 0], [wc, 0], [wc / 2, hc]]), css(S.mood.shadow, 0.14)); stroke([cl, ct], raw('#ff8fa8', 0.35), S.lwAt(sg) * 3); });
      const tp = (k) => { const o2 = [0, 1, 2].map(i => cl[i] + (ct[i] - (cl[i] + cr[i]) / 2) * k), q2 = [0, 1, 2].map(i => o2[i] + cr[i] - cl[i]); return plane(o2, q2, [o2[0], o2[1] + 1, o2[2]], 'W'); }; text(tp(0.4), 'O', wc / 2, 0, hc * 0.165, 'italic 700 $px Georgia, "Times New Roman", serif', '#ffffff', { d: 0.02 }); text(tp(0.115), 'Hotel & Pub', wc / 2, 0, hc * 0.1, '700 $px Arial, sans-serif', '#ffffff', { d: 0.02, max: wc * 0.62 });
      const vp = plane(cl, cr, [cl[0], cl[1] + 1, cl[2]], 'W'); text(vp, 'ENTRANCE', wc / 2, -0.25, 0.16, '700 $px Arial, sans-serif', '#ffd6de', { d: 0.02, sp: 0.18 });
      if (dusk) { S.glow(f2(L / 2, 1.4, 0.4), 2.0, '#ffb347', 0.38); S.pool(...((q) => [q[0], q[2]])(f2(L / 2, 0, 1.6)), 4.2, 3.6, '#ffb04a', 0.55); }
      // the step and the coir mat, hanging lanterns either side
      for (const x of [0.12, L - 0.12]) { const q = P(f2(x, 1.95, 0.3)), s = q[2]; g.fillStyle = ink(); g.fillRect(q[0] - s * 0.1, q[1] - s * 0.17, s * 0.2, s * 0.32); g.fillStyle = dusk ? raw('#ffe9a8') : col('#f5dc98', 'W'); g.fillRect(q[0] - s * 0.06, q[1] - s * 0.11, s * 0.12, s * 0.21); if (dusk) S.glow(f2(x, 1.95, 0.3), 1.3, '#ffcf70', 0.7); } }

    // ---- the walkway: glazed, first floor, on brick piers, out to the hotel building
    { const k0 = 10.2, k1 = 13.2, v0 = 4.5, v1 = 14.6, y0 = 3.1, e = 5.85, s = wW(B, k0), rd = 7.05, eo = e - 0.28;
      for (const v of [13.2]) for (const u of [12.6]) { const pp = wW(B, u); }
      const soffit = plane(B(k0, y0, v0), B(k0, y0, v0 + 1), B(k0 + 1, y0, v0), 'under');
      // piers under it
      for (const v of [9.4]) { const pw = wW(B, k0 + 0.15), ps = wS(B, v + 0.6); mass([{ pl: pw, pts: [[v, 0], [v + 0.6, 0], [v + 0.6, y0], [v, y0]], mat: 'brick', seed: 71 }, { pl: ps, pts: [[k0 + 0.15, 0], [k0 + 0.75, 0], [k0 + 0.75, y0], [k0 + 0.15, y0]], mat: 'brick', seed: 72 }]); shadeOn(pw, [[v, y0 - 0.5], [v + 0.6, y0 - 0.5], [v + 0.6, y0], [v, y0]], 0.45); }
      const under = S.cam.h < y0 ? [{ pl: soffit, pts: [[0, 0], [v1 - v0, 0], [v1 - v0, k1 - k0], [0, k1 - k0]], mat: 'flat', c: '#3a3f47' }] : [];
      mass([...under, { pl: s, pts: [[v0, y0], [v1, y0], [v1, e], [v0, e]], mat: 'boards', seed: 73 }, slope(B(k0 - 0.36, eo, v0), B(k0 - 0.36, eo, v1), B((k0 + k1) / 2, rd, v0), 'roofW', [B(k0 - 0.36, eo, v0), B(k0 - 0.36, eo, v1), B((k0 + k1) / 2, rd, v1), B((k0 + k1) / 2, rd, v0)], { seed: 74 })]);
      ridge(B((k0 + k1) / 2, rd + 0.04, v0), B((k0 + k1) / 2, rd + 0.04, v1), { seed: 75 });
      shadeOn(s, [[v0, eo - 0.62], [v1, eo - 0.62], [v1, eo - 0.25], [v0, eo - 0.25]], 0.4); trim([B(k0 - 0.36, eo - 0.28, v0), B(k0 - 0.36, eo - 0.28, v1), B(k0 - 0.36, eo + 0.03, v1), B(k0 - 0.36, eo + 0.03, v0)], '#f7f5ee', 'W', 1.5); trim(rect(s, v0, y0 - 0.05, v1 - v0, 0.2, 0.04), '#171a1f', 'W', 1.2);
      const n = 6, a0 = v0 + 0.35, st = (v1 - v0 - 0.5) / n; for (let i = 0; i < n; i++) win(s, a0 + i * st + 0.09, 3.98, st - 0.26, 1.12, { cols: 2, net: 0, lit: 1, who: [0, 1, 0, 2, 0, 0][i], sill: 0, gl: 0.75 }); trim(rect(s, v0 + 0.12, 3.74, v1 - v0 - 0.12, 0.13, 0.07), '#f7f5ee', 'W', 1.2); }

    // ---- the hotel building at its far end: same boards, brick and tiles, half-hipped to the road with an oriel window
    { const u0 = 8.6, u1 = 16.2, um = 12.4, v0 = 14.6, v1 = 23.4, e = 5.5, ap2 = 9.0, sl = (ap2 - e) / (um - u0), h0 = e - ov * sl, hy = 7.9, ul = u0 + (hy - e) / sl, ur = u1 - (hy - e) / sl, w = wW(B, u0), s = wS(B, v1), rl = v1 - 1.1;
      mass([lower(w, v0, v1, 81), { pl: w, pts: [[v0, BR], [v1, BR], [v1, e], [v0, e]], mat: 'boards', seed: 82 }, lower(s, u0, u1, 83), { pl: s, pts: [[u0, BR], [u1, BR], [u1, e], [ur, hy], [ul, hy], [u0, e]], mat: 'boards', seed: 84 },
        slope(B(u0 - ov, h0, v0), B(u0 - ov, h0, v1), B(um, ap2, v0), 'roofW', [B(u0 - ov, h0, v0 - ov), B(u0 - ov, h0, v1 + ov), B(ul, hy, v1 + ov), B(um, ap2, rl), B(um, ap2, v0 - ov)], { seed: 85 }), slope(B(ul, hy, v1 + ov), B(ur, hy, v1 + ov), B(ul, ap2, rl), 'roofS', [B(ul, hy, v1 + ov), B(ur, hy, v1 + ov), B(um, ap2, rl)], { seed: 86 })]);
      ridge(B(um, ap2 + 0.05, v0 - ov), B(um, ap2 + 0.05, rl), { seed: 87 }); ridge(B(ul, hy + 0.05, v1 + ov), B(um, ap2 + 0.05, rl), { seed: 88, h: 0.14 }); ridge(B(ur, hy + 0.05, v1 + ov), B(um, ap2 + 0.05, rl), { seed: 89, h: 0.14 });
      shadeOn(w, [[v0, h0 - 0.7], [v1, h0 - 0.7], [v1, h0 - 0.28], [v0, h0 - 0.28]], 0.4); 
      shadeOn(s, [[u0, e - 0.35], [ul, hy - 0.35], [ur, hy - 0.35], [u1, e - 0.35], [u1, e - 0.8], [ur, hy - 0.8], [ul, hy - 0.8], [u0, e - 0.8]], 0.4); verge([B(u0 - ov, h0, v1 + ov), B(ul, hy, v1 + ov), B(ur, hy, v1 + ov), B(u1 + ov, h0, v1 + ov)], 'S'); trim([B(u0 - ov, h0 - 0.3, v0 - ov), B(u0 - ov, h0 - 0.3, v1 + ov), B(u0 - ov, h0 + 0.03, v1 + ov), B(u0 - ov, h0 + 0.03, v0 - ov)], '#f7f5ee', 'W', 1.5);
      dripS(w, v0, v1); plinth(w, v0, v1); dripS(s, u0, u1); plinth(s, u0, u1); pipe(w, v0 + 0.3, 0, h0 - 0.3); pipe(w, v1 - 0.25, 0, h0 - 0.3);
      for (let i = 0; i < 3; i++) { const a = v0 + 1.05 + i * 2.65; win(w, a, 3.6, 1.45, 1.15, { trans: 0.6, lit: i !== 1, open: i === 1 ? [0] : null, who: i === 2 ? 1 : 0 }); if (i !== 1) win(w, a, 0.95, 1.45, 1.2, { cols: 2, lit: i === 0 }); else door(w, a + 0.2, 1.05, 2.1, { c: '#6b1f2c', glass: 1 }); }
      win(s, 11.0, 6.2, 0.95, 1.05, { cols: 1, trans: 0.55, lit: 1 }); win(s, 12.9, 6.2, 0.95, 1.05, { cols: 1, trans: 0.55, lit: 0 }); win(s, 9.5, 0.95, 1.4, 1.2, { lit: 1 }); win(s, 13.9, 0.95, 1.4, 1.2, { lit: 0 });
      // the oriel: white glazed box on brackets under its own little tiled gable
      const o0 = 11.0, o1 = 13.8, op = 0.75, os = wS(B, v1 + op), ow = wW(B, o0), y0 = 3.55, y1 = 4.95, oa = 5.95, om = (o0 + o1) / 2, osl = (oa - y1) / (om - o0); trim([B(o0 + 0.15, y0, v1), B(o1 - 0.15, y0, v1), B(o1 - 0.45, y0 - 0.42, v1), B(o0 + 0.45, y0 - 0.42, v1)], '#3a424c', 'S', 1.6); shadeOn(s, [[o0, y0 - 0.55], [o1 + 0.6, y0 - 0.55], [o1 + 0.6, y1], [o1, y1], [o0, y0]], 0.35);
      mass([{ pl: ow, pts: [[v1, y0], [v1 + op, y0], [v1 + op, y1], [v1, y1]], mat: 'flat', c: '#f6f5ef' }, { pl: os, pts: [[o0, y0], [o1, y0], [o1, y1], [om, oa], [o0, y1]], mat: 'flat', c: '#f6f5ef' }]); S.clipTo(on(os, [[o0, y1 + 0.02], [o1, y1 + 0.02], [om, oa]]), () => S.MAT.boards(os, [[o0, y1], [o1, y1], [om, oa]], { seed: 90, ch: 0.17 }));
      win(ow, v1 + 0.12, y0 + 0.2, op - 0.24, 1.0, { cols: 1, net: 0, sill: 0, lit: 1 }); win(os, o0 + 0.18, y0 + 0.2, o1 - o0 - 0.36, 1.0, { cols: 3, lit: 1, sill: 0 });
      const oh = y1 - 0.25 * osl; mass([slope(B(o0 - 0.25, oh, v1), B(o0 - 0.25, oh, v1 + 1), B(om, oa, v1), 'roofW', [B(o0 - 0.25, oh, v1), B(o0 - 0.25, oh, v1 + op + 0.25), B(om, oa, v1 + op + 0.25), B(om, oa, v1)], { seed: 91, ch: 0.2, bw: 0.2 })]); const bg = (p, q) => trim([[p[0], p[1] - 0.18, p[2]], [q[0], q[1] - 0.18, q[2]], [q[0], q[1] + 0.03, q[2]], [p[0], p[1] + 0.03, p[2]]], '#f7f5ee', 'S', 1.2); bg(B(o0 - 0.25, oh, v1 + op + 0.25), B(om, oa, v1 + op + 0.25)); bg(B(om, oa, v1 + op + 0.25), B(o1 + 0.25, oh, v1 + op + 0.25)); }
    // the white board under the walkway
    text(ts, 'The Lighthouse', 12.25, 1.72, 0.2, 'italic 700 $px Georgia, "Times New Roman", serif', raw('#2b3a63'), { d: 0.07, max: 1.8 }); text(ts, 'Restaurant', 12.25, 1.32, 0.2, 'italic 700 $px Georgia, "Times New Roman", serif', raw('#2b3a63'), { d: 0.07, max: 1.5 });
  }

  // ------------------------------------------------------------------------------------------------ everything in front
  function front(S, B, dusk, wide, { put, wS, wW, HW, ent, pv, V }) {
    const { col, ink, raw, P, plane, on, rect, fill, stroke, path, trim, mass, text, gpoly, gline, gell, hedge, css, lerp, g } = S;
    const at = (u, v, f) => { const p = B(u, 0, v); put(p[2], () => f(p[0], p[2])); };
    // kegs and the timber gate against the gable end; barrels of flowers, the A board and the wet floor sign by the porch
    const keg = (x, z) => { const s = P([x, 0, z])[2], w = 0.2, h = 0.55, lw = S.lwAt(s); S.shadow(x, z, 0.3, 0.2, 0.5); const pl = plane([x - w, 0, z], [x + w, 0, z], [x - w, 1, z], 'W'); mass([{ pl, pts: [[0.03, 0], [2 * w - 0.03, 0], [2 * w, 0.08], [2 * w, h - 0.08], [2 * w - 0.03, h], [0.03, h], [0, h - 0.08], [0, 0.08]], mat: 'flat', c: '#aeb7c0' }], { lw: 2.2 }); fill(rect(pl, 0.05, 0.05, 0.08, h - 0.1), raw('#ffffff', dusk ? 0.2 : 0.55)); for (const y of [0.17, 0.38]) stroke([pl(0, y), pl(2 * w, y)], ink(0.8), lw * 1.1); };
    at(-0.75, -6.3, keg); at(-0.7, -5.75, keg); at(-1.1, -6.0, keg);
    { const p = B(-1.0, 0, -2.6); put(p[2], () => { const pl = wW(B, -1.0); mass([{ pl, pts: [[-4.1, 0], [-1.1, 0], [-1.1, 1.95], [-4.1, 1.95]], mat: 'flat', c: '#23272d' }]); for (let a = -4.1; a < -1.15; a += 0.3) { trim([pl(a, 0.02), pl(a + 0.3, 0.02), pl(a + 0.3, 1.9), pl(a + 0.15, 2.12), pl(a, 1.9)], '#2d333b', 'W', 1); stroke([pl(a + 0.07, 0.15), pl(a + 0.07, 1.8)], col('#66727f', 'W', 0.6), S.lwAt(P(pl(a, 1))[2]) * 0.8); } }); }
    const barrel = (x, z, sd) => { const s = P([x, 0, z])[2], lw = S.lwAt(s); S.shadow(x, z, 0.45, 0.3, 0.55); const pl = plane([x - 0.36, 0, z], [x + 0.36, 0, z], [x - 0.36, 1, z], 'W'), q = [[0.07, 0], [0.65, 0], [0.71, 0.35], [0.66, 0.72], [0.06, 0.72], [0.01, 0.35]]; mass([{ pl, pts: q, mat: 'flat', c: '#8a5836' }], { lw: 2.4 }); for (const a of [0.2, 0.36, 0.52]) stroke([pl(a, 0), pl(a, 0.72)], ink(0.55), lw * 0.9); for (const y of [0.12, 0.55]) { fill(rect(pl, 0.02, y, 0.68, 0.08), col('#4a4d55', 'W')); stroke([pl(0.02, y), pl(0.7, y)], ink(0.8), lw * 0.8); stroke([pl(0.02, y + 0.08), pl(0.7, y + 0.08)], ink(0.8), lw * 0.8); } hedge(x - 0.5, x + 0.5, z - 0.01, 0.62, { y: 0.7, seed: sd, flowers: 26, r: 0.42, nosh: 1, loose: 1, leaf: 12, fc: ['#ff6fae', '#ff9acb', '#ffffff', '#f0468f'] }); };
    at(4.75, 2.2, (x, z) => barrel(x, z, 5)); at(7.6, 4.95, (x, z) => barrel(x, z, 7));
    at(3.4, 1.7, (x, z) => { const pl = plane([x, 0, z], [x + 0.72, 0, z + 0.1], [x, 1, z], 'W'); S.shadow(x + 0.4, z, 0.5, 0.25, 0.5); mass([{ pl, pts: [[0, 0], [0.72, 0], [0.66, 1.25], [0.06, 1.25]], mat: 'flat', c: '#f3f0e6' }], { lw: 2.2 }); fill(on(pl, [[0.07, 0.2], [0.65, 0.2], [0.6, 1.17], [0.12, 1.17]]), col('#b3173f', 'W')); text(pl, 'FOOD', 0.36, 0.85, 0.17, '900 $px Arial, sans-serif', '#ffffff', { max: 0.44 }); text(pl, 'ALL DAY', 0.36, 0.6, 0.14, '900 $px Arial, sans-serif', '#ffe28a', { max: 0.44 }); text(pl, 'EVERY DAY', 0.36, 0.38, 0.12, '900 $px Arial, sans-serif', '#ffffff', { max: 0.44 }); });
    // the red lamp post with its floodlight
    const lamp = (x, z, h, on2) => { const s = P([x, 0, z])[2], w = 0.11; S.shadow(x, z, 0.35, 0.22, 0.5); trim([[x - w * 1.7, 0, z], [x + w * 1.7, 0, z], [x + w * 1.7, 0.5, z], [x - w * 1.7, 0.5, z]], '#a81c22', 'W', 1.8); trim([[x - w, 0.5, z], [x + w, 0.5, z], [x + w * 0.8, h, z], [x - w * 0.8, h, z]], '#d3272c', 'W', 1.8); stroke([[x - w * 0.45, 0.6, z], [x - w * 0.4, h - 0.1, z]], raw('#ff9a90', dusk ? 0.4 : 0.8), s * 0.03); trim([[x - 0.34, h, z], [x + 0.34, h, z], [x + 0.42, h + 0.42, z], [x - 0.42, h + 0.42, z]], '#2c3036', 'W', 2); trim([[x - 0.27, h + 0.06, z], [x + 0.27, h + 0.06, z], [x + 0.33, h + 0.35, z], [x - 0.33, h + 0.35, z]], dusk ? '#fff4cf' : '#dfe8ec', dusk ? 'raw' : 'W', 1); if (dusk) { fill([[x - 0.27, h + 0.06, z], [x + 0.27, h + 0.06, z], [x + 0.33, h + 0.35, z], [x - 0.33, h + 0.35, z]], raw('#fff6d6')); S.glow([x, h + 0.2, z], 2.6, '#ffe2a0', 0.85); S.pool(x, z - 1.5, 5, 6, '#ffd68a', 0.42); } };
    // the big maroon sign on black posts, and the smaller board that hangs under it
    const sign = (x, z, w, h, y0, o = {}) => { const pl = plane([x, 0, z], [x + 1, 0, z], [x, 1, z], 'W'); S.shadow(x + w / 2, z, w * 0.62, 0.35, 0.5); const pw = 0.24; for (const a of [-pw * 1.1, w + pw * 0.1]) { mass([{ pl, pts: [[a, 0], [a + pw, 0], [a + pw, y0 + h + 0.35], [a, y0 + h + 0.35]], mat: 'flat', c: '#262b31' }], { lw: 2.4 }); stroke([pl(a + 0.06, 0.1), pl(a + 0.06, y0 + h + 0.3)], col('#6d7986', 'W', 0.7), S.lwAt(P(pl(0, 0))[2]) * 1.2); }
      mass([{ pl, pts: [[-pw * 1.5, y0 + h + 0.12], [w + pw * 1.5, y0 + h + 0.12], [w + pw * 1.5, y0 + h + 0.36], [-pw * 1.5, y0 + h + 0.36]], mat: 'flat', c: '#262b31' }], { lw: 2.4 });
      mass([{ pl, pts: [[0, y0], [w, y0], [w, y0 + h], [0, y0 + h]], mat: 'flat', c: '#8c1433' }], { lw: 2.6 }); S.clipTo(rect(pl, 0, y0, w, h), () => { fill(on(pl, [[0, y0 + h * 0.62], [w, y0 + h * 0.9], [w, y0 + h], [0, y0 + h]]), raw('#ffffff', dusk ? 0.05 : 0.12)); }); path(rect(pl, w * 0.035, y0 + w * 0.035, w * 0.93, h - w * 0.07)); g.strokeStyle = col('#eac060', 'W'); g.lineWidth = P(pl(0, 0))[2] * 0.035; g.stroke();
      const f = 'italic 700 $px Georgia, "Times New Roman", serif', c = dusk ? raw('#ffdc8c') : '#f4cd6c'; text(pl, 'The', w * 0.3, y0 + h * 0.77, h * 0.1, f, c, {}); text(pl, 'Oysterfleet', w / 2, y0 + h * 0.5, h * 0.215, f, c, { max: w * 0.84 }); text(pl, 'Hotel Pub', w / 2, y0 + h * 0.3, h * 0.115, f, c, {}); text(pl, '& Restaurant', w / 2, y0 + h * 0.13, h * 0.115, f, c, { max: w * 0.7 });
      if (o.sub) { const h2 = 0.72, b = y0 - h2 - 0.16; mass([{ pl, pts: [[0.05, b], [w - 0.05, b], [w - 0.05, b + h2], [0.05, b + h2]], mat: 'flat', c: '#1f2329' }], { lw: 2.2 }); text(pl, o.sub[0], w / 2, b + 0.42, 0.18, '900 $px Arial, sans-serif', '#ffffff', { max: w * 0.84 }); text(pl, o.sub[1], w / 2, b + 0.13, 0.17, '900 $px Arial, sans-serif', '#ffd23f', { max: w * 0.84 }); } if (dusk) { S.glow([x + w / 2, y0 + h * 0.6, z], w * 0.7, '#ffb86a', 0.16); } };
    const board = (x, z, w, h, y0, lines, c = '#1f2329') => { const pl = plane([x, 0, z], [x + 1, 0, z], [x, 1, z], 'W'); S.shadow(x + w / 2, z, w * 0.6, 0.3, 0.45); for (const a of [0.1, w - 0.24]) trim(rect(pl, a, 0, 0.14, y0 + h), '#262b31', 'W', 1.4); mass([{ pl, pts: [[0, y0], [w, y0], [w, y0 + h], [0, y0 + h]], mat: 'flat', c }], { lw: 2.4 }); path(rect(pl, w * 0.03, y0 + w * 0.03, w * 0.94, h - w * 0.06)); g.strokeStyle = col('#d9dde2', 'W', 0.8); g.lineWidth = P(pl(0, 0))[2] * 0.02; g.stroke(); const n = lines.length; lines.forEach(([t, k, cc], i) => text(pl, t, w / 2, y0 + h * (1 - (i + 0.86) / (n + 0.15)), h / (n + 0.15) * 0.62 * k, '900 $px Arial, sans-serif', cc || '#ffffff', { max: w * 0.84 })); };
    // on the pavement: a red pillar box, a bench, a litter bin
    const pillar = (x, z) => { const s = P([x, 0, z])[2], lw = S.lwAt(s), c = P([x, 0, z]), X = c[0], Y = c[1], m = (v) => v * s, body = () => { g.beginPath(); g.moveTo(X - m(0.22), Y - m(0.16)); g.lineTo(X - m(0.22), Y - m(1.3)); g.lineTo(X + m(0.22), Y - m(1.3)); g.lineTo(X + m(0.22), Y - m(0.16)); g.closePath(); }, slab = (y0, y1, w, cc) => { g.beginPath(); g.moveTo(X - m(w), Y - m(y1)); g.lineTo(X - m(w), Y - m(y0)); g.quadraticCurveTo(X, Y - m(y0 - 0.05), X + m(w), Y - m(y0)); g.lineTo(X + m(w), Y - m(y1)); g.closePath(); g.strokeStyle = ink(); g.lineWidth = lw * 3.4; g.lineJoin = 'round'; g.stroke(); g.fillStyle = col(cc, 'W'); g.fill(); };
      S.shadow(x + 0.05, z, 0.36, 0.2, 0.55); slab(0, 0.17, 0.25, '#24262c'); body(); g.strokeStyle = ink(); g.lineWidth = lw * 3.4; g.stroke(); g.fillStyle = col('#d8232a', 'W'); g.fill(); g.fillStyle = col('#9d1219', 'W', 0.75); g.fillRect(X + m(0.09), Y - m(1.3), m(0.13), m(1.14)); g.fillStyle = raw('#ffffff', dusk ? 0.16 : 0.4); g.fillRect(X - m(0.16), Y - m(1.28), m(0.05), m(1.1));
      slab(1.3, 1.4, 0.27, '#c01d24'); g.beginPath(); g.moveTo(X - m(0.24), Y - m(1.4)); g.quadraticCurveTo(X - m(0.2), Y - m(1.56), X, Y - m(1.57)); g.quadraticCurveTo(X + m(0.2), Y - m(1.56), X + m(0.24), Y - m(1.4)); g.closePath(); g.strokeStyle = ink(); g.lineWidth = lw * 2.6; g.stroke(); g.fillStyle = col('#e0333a', 'roofW'); g.fill();
      g.fillStyle = ink(); g.beginPath(); g.roundRect(X - m(0.13), Y - m(1.2), m(0.26), m(0.055), m(0.02)); g.fill(); g.fillStyle = col('#f6f3e8', 'W'); g.strokeStyle = ink(); g.lineWidth = lw * 1.2; g.beginPath(); g.rect(X - m(0.085), Y - m(1.08), m(0.17), m(0.22)); g.fill(); g.stroke(); for (let i = 0; i < 3; i++) { g.fillStyle = ink(0.6); g.fillRect(X - m(0.06), Y - m(1.04 - i * 0.055), m(0.12), m(0.018)); } g.strokeStyle = ink(0.7); g.lineWidth = lw; g.strokeRect(X - m(0.15), Y - m(0.78), m(0.3), m(0.56)); };
    const bench = (x, z) => { const pl = plane([x, 0, z], [x + 1, 0, z], [x, 1, z], 'W'), w = 1.7; S.shadow(x + w / 2, z - 0.1, 0.95, 0.24, 0.5); const bar = (a, b, ww, h, c) => trim(rect(pl, a, b, ww, h), c, 'W', 1.6); for (const a of [0.12, w - 0.2]) { bar(a, 0, 0.08, 0.86, '#2b2f36'); } for (const y of [0.56, 0.69, 0.82]) bar(0, y, w, 0.09, '#a8693c'); trim([[x - 0.02, 0.4, z], [x + w + 0.02, 0.4, z], [x + w + 0.05, 0.4, z - 0.42], [x - 0.05, 0.4, z - 0.42]], '#b97845', 'roofW', 1.4); trim([[x - 0.05, 0.33, z - 0.42], [x + w + 0.05, 0.33, z - 0.42], [x + w + 0.05, 0.41, z - 0.42], [x - 0.05, 0.41, z - 0.42]], '#a8693c', 'W', 1.5); for (const a of [0.1, w - 0.18]) trim([[x + a, 0, z - 0.4], [x + a + 0.08, 0, z - 0.4], [x + a + 0.08, 0.33, z - 0.4], [x + a, 0.33, z - 0.4]], '#2b2f36', 'W', 1.4); };
    const bin = (x, z) => { const pl = plane([x, 0, z], [x + 1, 0, z], [x, 1, z], 'W'); S.shadow(x + 0.24, z, 0.34, 0.18, 0.5); mass([{ pl, pts: [[0.03, 0], [0.45, 0], [0.48, 0.82], [0, 0.82]], mat: 'flat', c: '#2f5a43' }], { lw: 2.2 }); fill(rect(pl, 0.05, 0.06, 0.07, 0.7), raw('#ffffff', 0.18)); trim(rect(pl, -0.03, 0.82, 0.54, 0.1), '#264a37', 'W', 1.6); trim(rect(pl, 0.09, 0.56, 0.3, 0.13), '#12161a', 'W', 1); text(pl, 'LITTER', 0.24, 0.34, 0.09, '900 $px Arial, sans-serif', '#f3e2a4', { max: 0.32 }); };
    // low brick walls with planting behind them, either side of the way in
    const bed = (x0, x1, end) => { const z = pv + 0.25, D = 1.7, pl = plane([x0, 0, z], [x1, 0, z], [x0, 1, z], 'W'), w = x1 - x0, xe = end > 0 ? x1 : x0, bk = { mat: 'brick', ch: 0.075, bw: 0.225, m: '#d8b48c' };
      put(z + D, () => { gpoly([[x0, z], [x1, z], [x1, z + D], [x0, z + D]], col('#5b4331', 'ground')); const sd = plane([xe, 0, z], [xe, 0, z + 1], [xe, 1, z], 'S'); gpoly([[xe, z - 0.1], [xe + end * 0.22, z - 0.1], [xe + end * 0.22, z + D], [xe, z + D]], css(S.mood.shadow, 0.3)); });
      put(z + 0.02, () => { const sd = plane([xe, 0, z], [xe, 0, z + 1], [xe, 1, z], 'S'); mass([{ pl: sd, pts: [[0, 0], [D, 0], [D, 0.4], [0, 0.4]], seed: 103, ...bk }], { lw: 2.2 }); trim([[xe + end * 0.03, 0.4, z], [xe + end * 0.03, 0.4, z + D], [xe + end * 0.03, 0.48, z + D], [xe + end * 0.03, 0.48, z]], '#b9694a', 'S', 1.6); trim([[xe + end * 0.03, 0.48, z], [xe + end * 0.03, 0.48, z + D], [xe - end * 0.24, 0.48, z + D], [xe - end * 0.24, 0.48, z]], '#c97a58', 'roofW', 1.6); });
      put(z, () => { gpoly([[x0 + 0.1, z - 0.22], [x1 + 0.15, z - 0.22], [x1 + 0.15, z], [x0, z]], css(S.mood.shadow, 0.35)); trim([[x0 - 0.03, 0.48, z - 0.03], [x1 + 0.03, 0.48, z - 0.03], [x1 + 0.03, 0.48, z + 0.22], [x0 - 0.03, 0.48, z + 0.22]], '#c97a58', 'roofW', 1.6); mass([{ pl, pts: [[0, 0], [w, 0], [w, 0.4], [0, 0.4]], seed: 101, ...bk }, { pl, pts: [[-0.03, 0.4], [w + 0.03, 0.4], [w + 0.03, 0.48], [-0.03, 0.48]], mat: 'flat', c: '#b9694a' }], { lw: 2.6 }); for (let a = 0.11; a < w; a += 0.11) stroke([pl(a, 0.4), pl(a, 0.48)], ink(0.45), S.lwAt(P(pl(0, 0))[2]) * 0.6); }); };
    const Pal = (x0, x1, z, h, o2) => put(z, () => hedge(x0, x1, z, h, o2));

    if (wide) {
      const e = HW(pv) + 1.2; bed(-e, ent[0], 1); bed(ent[1], e, -1);
      Pal(-e, -7.0, pv + 1.35, 1.0, { seed: 11, pal: 'DARKG', leaf: 40 }); Pal(-7.1, -6.3, pv + 1.1, 0.78, { seed: 12, pal: 'LIME', flowers: 14, fc: ['#ffffff', '#fff3b8'], leaf: 34, loose: 1 }); Pal(-6.4, -5.5, pv + 0.95, 0.66, { seed: 13, pal: 'RED', loose: 1, leaf: 34 });
      Pal(4.95, 5.7, pv + 0.95, 0.68, { seed: 14, pal: 'LIME', loose: 1, leaf: 34 }); Pal(5.45, 6.6, pv + 1.1, 0.92, { seed: 15, pal: 'GREEN', flowers: 16, fc: ['#ff7fb4', '#ffffff'], leaf: 34, loose: 1 }); Pal(6.4, e, pv + 1.35, 1.05, { seed: 16, pal: 'DARKG', leaf: 40 });
      at(-3.1, -1.9, (x, z) => S.car('hatch', x, z, 180 + V.a, '#d43a34', { plate: 'P1E 5' }));
      at(8.5, 11.0, (x, z) => S.car('saloon', x, z, 90 + V.a, '#3f6fb5', {})); 
      put(44, () => sign(-15.75, 44, 2.6, 2.05, 2.6, { sub: ['VACANCIES', 'CHEF (URGENT)'] }));
      put(36, () => S.spikes(-11.9, 36, 1.4, { seed: 4 })); put(39.4, () => hedge(-17.6, -12.4, 39.4, 0.75, { seed: 21, pal: 'GREEN', flowers: 5, fc: ['#ffd24a', '#ffffff'] }));
      put(46, () => lamp(15.15, 46, 4.6)); put(pv - 0.35, () => pillar(5.62, pv - 0.35)); put(pv - 0.2, () => bench(-7.35, pv - 0.2)); put(pv - 0.3, () => bin(-4.7, pv - 0.3));
    } else {
      const e = HW(pv) + 1.2; bed(-e, ent[0], 1); bed(ent[1], e, -1); Pal(-e, ent[0] - 0.42, pv + 0.75, 0.95, { seed: 11, pal: 'GREEN', flowers: 9, fc: ['#ff7fb4', '#ffffff'], leaf: 44, loose: 1 }); Pal(ent[1] + 0.42, e, pv + 0.75, 1.0, { seed: 16, pal: 'RED', leaf: 44, loose: 1 });
      at(-3.1, -1.9, (x, z) => S.car('hatch', x, z, 180 + V.a, '#d43a34', { plate: 'P1E 5' }));
      put(30, () => sign(2.86, 30, 1.72, 1.3, 0.2));
      put(29.4, () => hedge(2.5, 5.8, 29.5, 0.34, { seed: 21, pal: 'GREEN', flowers: 7, fc: ['#ffd24a', '#ffffff'], leaf: 26 }));
      put(44, () => S.car('hatch', -2.75, 44, 24, '#3f6fb5', { plate: 'BUR 6ER' }));
    }
  }

  // ------------------------------------------------------------------------------------------------ the squad
  // [pose (poses.mjs), x (metres), z]: two chatting, one saying hello, nobody standing in anybody
  const CAST = {
    day: { wide: [['ronnie_burger', 1.8, 19.3], ['tommy_pint', 2.78, 19.05], ['lewis_wave', 3.85, 20.1]], tall: [['ronnie_burger', -1.3, 19.3], ['tommy_pint', -0.32, 19.05], ['lewis_wave', 0.85, 20.1]] },
    dusk: { wide: [['connor_pint', 1.8, 19.2], ['ethan_burger', 2.88, 19.45], ['chloe_wave', 4.12, 20.3]], tall: [['connor_pint', -1.2, 19.2], ['ethan_burger', -0.12, 19.45], ['chloe_wave', 1.28, 20.3]] } };
  const people = (S, m) => S.people(CAST[m][S.W > S.H ? 'wide' : 'tall'].map(c => [...c, { k: 1.08 }]));
  const cast = (m) => [...new Set([...CAST[m].wide, ...CAST[m].tall].map(c => c[0]))];
  window.PLACES.pub = { title: 'THE OYSTERFLEET · THE WHOLE SQUAD', hint: { day: 'Lewis has a mate who knows a guy.', dusk: 'Ethan is mid FIFA rage. Give him a minute.' }, icon: 'pint', draw, people, cast, MOODS };
})();
