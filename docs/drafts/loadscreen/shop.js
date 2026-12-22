// LIDL's loading picture: the shop from its own car park, laid out in metres from the game's outside (js/levels/lidlExterior.js):
// a long low white-panelled box, glass along the front and round the corner by the doors, the deep flat canopy over it, two
// blue logo boxes standing on the roof, bollards, the trolley bay, then tarmac: white bays, yellow bays by the doors.
// x runs along the front (its left end XL, the corner by the doors XR), FZ is the front wall, z away from us.
(function () {
  const FZ = 18, XL = -11.25, XR = 14.6, BZ = 47.7, HT = 5.2, CD = 2.8, CY = 3.62, CT = 0.75, GZ = FZ + 5.8, SX = XR + CD, CZ = FZ - CD, KZ = CZ - 0.5, KX = SX + 0.5, WH = '#f1f3f3', BLUE = '#1e4ea8';
  const FNT = '900 $px "Arial Black", Arial, sans-serif';

  function draw(g, W, H, moodName) {
    const mood = STREET.MOODS[moodName], wide = W > H, dusk = mood.lit, U = wide ? Math.min(W / 1920, H / 1080) : Math.min(W / 1080, H / 1920), more = H / U - (wide ? 1080 : 1920);
    const V = wide ? { f: 1420, hy: 612, h: 2.6, cx: 0.455 } : { f: 1430, hy: 985, h: 3.5, cx: 0.5 }, cam = { f: V.f * U, cx: W * V.cx, hy: (V.hy + more * 0.45) * U, h: V.h, U, x: 26.6, yaw: -42 };
    const S = InkStreet.make(g, W, H, cam, mood), { col, ink, raw, P, plane, on, rect, fill, stroke, path, trim, mass, text, shadeOn, gpoly, gline, gell, tree, hedge, css, lerp } = S;
    const K = STREET.kit(S, wide);
    g.lineJoin = 'round'; g.lineCap = 'round';
    K.sky();

    // ================= THE GROUND: grass beyond, then one piece of tarmac to every edge
    { const gr = g.createLinearGradient(0, cam.hy, 0, H); gr.addColorStop(0, col('#7f9d58', 'ground')); gr.addColorStop(1, col('#6f8f4a', 'ground')); g.fillStyle = gr; g.fillRect(0, cam.hy, W, H - cam.hy);
      const t = g.createLinearGradient(0, cam.hy + 60 * U, 0, H); t.addColorStop(0, col('#74777f', 'ground')); t.addColorStop(1, col('#50535d', 'ground')); path([[-24, 0, -40], [48, 0, -40], [48, 0, 58], [-24, 0, 58]]); g.fillStyle = t; g.fill();
      S.speckle(-24, 48, 0.6, 58, 2600, [col('#8b8f99', 'ground', 0.5), col('#3f424b', 'ground', 0.5), col('#80838c', 'ground', 0.45)], 0.016, 51);
      for (const [x, z, r] of [[3.6, 11, 0.45], [10.2, 10.6, 0.3]]) { gell(x, z, r, r * 0.8, col('#2f3139', 'ground', 0.35)); gell(x + 0.2, z, r * 0.5, r * 0.4, col('#2f3139', 'ground', 0.4)); } }
    // the bays: white along the front, three yellow ones with hatching by the doors, a second row across the aisle
    const WL = col('#f1efe8', 'ground'), YL = col('#f7c61e', 'ground'), R1 = KZ - 0.95, R0 = R1 - 4.8, dx0 = 5.1, dx1 = 15;
    for (let x = XL + 1.0; x < 27; x += 2.5) if (x < dx0 - 0.1 || x > dx1 + 0.3) if (x < 16) gline([[x, R1], [x, R0]], WL, 0.11);
    for (let i = 0; i < 3; i++) { const x = dx0 + i * 3.7; gline([[x, R1], [x, R0]], YL, 0.13); gline([[x + 2.5, R1], [x + 2.5, R0]], YL, 0.13); gline([[x, R0], [x + 2.5, R0]], YL, 0.13); gline([[x, R1], [x + 2.5, R1]], YL, 0.13); chair(S, x + 1.25, (R1 + R0) / 2 - 0.2, YL);
      if (i < 2) { const a = x + 2.5, b = x + 3.7; S.clipTo([[a, 0, R0], [b, 0, R0], [b, 0, R1], [a, 0, R1]], () => { for (let z = R0 - 1.4; z < R1; z += 0.62) gline([[a, z], [b, z + 1.2]], YL, 0.11); }); gline([[a, R0], [b, R0]], YL, 0.13); gline([[a, R1], [b, R1]], YL, 0.13); } }
    for (let x = 4.3; x < 40; x += 2.5) gline([[x, 4.7], [x, -1]], WL, 0.11);
    // the zebra to the doors down the side of the shop, an arrow in the aisle
    for (let i = 0; i < 7; i++) { const x = KX + 0.35 + i * 0.95; gpoly([[x, FZ + 1.7], [x + 0.55, FZ + 1.7], [x + 0.55, FZ + 4.2], [x, FZ + 4.2]], WL); }
    { const ax = wide ? 11.5 : 9.5, az = 6.3; gpoly([[ax + 1.2, az - 0.13], [ax + 1.2, az + 0.13], [ax - 0.2, az + 0.13], [ax - 0.2, az + 0.42], [ax - 1.25, az], [ax - 0.2, az - 0.42], [ax - 0.2, az - 0.13]], WL); }
    for (let z = FZ + 9; z < BZ + 6; z += 2.5) gline([[25.8, z], [30.6, z]], WL, 0.11); gline([[30.6, FZ + 9], [30.6, BZ + 6]], WL, 0.11);
    // the paving round the shop: slabs, joints, the kerb along its edge
    { const q = [[XL - 0.2, KZ], [KX, KZ], [KX, GZ + 0.4], [XR, GZ + 0.4], [XR, FZ], [XL - 0.2, FZ]]; gpoly([[XL - 0.2, KZ], [KX, KZ], [KX, KZ - 0.35], [XL - 0.2, KZ - 0.35]], css(mood.shadow, 0.3)); gpoly(q, col('#b9b5ac', 'ground')); S.clipTo(q.map(p => [p[0], 0, p[1]]), () => { const r = S.rng(4); for (let x = XL; x < KX; x += 0.6) for (let z = KZ; z < GZ + 0.4; z += 0.6) if ((z < FZ || x > XR) && r() < 0.4) gpoly([[x, z], [x + 0.6, z], [x + 0.6, z + 0.6], [x, z + 0.6]], col(r() < 0.5 ? '#c6c2b8' : '#aba79e', 'ground')); for (let z = KZ + 0.6; z < GZ; z += 0.6) gline([[XL, z], [KX, z]], col('#837f76', 'ground', 0.8), 0.022); for (let x = XL + 0.6; x < KX; x += 0.6) gline([[x, KZ], [x, GZ + 0.4]], col('#837f76', 'ground', 0.8), 0.022); gpoly([[XL, FZ - 1.9], [XR + 0.6, FZ - 1.9], [XR + 0.6, GZ], [XR, GZ], [XR, FZ], [XL, FZ]], css(mood.shadow, 0.28)); });
      const kerb = (a, b) => { const n = Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.9), at = (t, y) => [lerp(a[0], b[0], t), y, lerp(a[1], b[1], t)], dx = a[1] === b[1] ? 0 : -0.16, dz = a[1] === b[1] ? 0.16 : 0, f = [at(0, 0), at(1, 0), at(1, 0.12), at(0, 0.12)], tp = [at(0, 0.12), at(1, 0.12), at(1, 0.12), at(0, 0.12)].map((p, i) => i > 1 ? [p[0] + dx, p[1], p[2] + dz] : p); fill(f, col('#97938a', 'ground')); fill(tp, col('#d8d4ca', 'ground')); const lw = S.lwAt(P(at(0.5, 0))[2]); stroke([at(0, 0), at(1, 0)], ink(), lw * 1.6); stroke([at(0, 0.12), at(1, 0.12)], ink(0.8), lw); stroke([tp[3], tp[2]], ink(0.45), lw * 0.8); for (let i = 1; i < n; i++) stroke([at(i / n, 0), at(i / n, 0.12), [at(i / n, 0)[0] + dx, 0.12, at(i / n, 0)[2] + dz]], ink(0.6), lw * 0.7); };
      kerb([XL - 0.2, KZ], [KX, KZ]); kerb([KX, KZ], [KX, GZ + 0.4]); for (const x of [-4, 3.4, 13]) { gpoly([[x, KZ - 0.42], [x + 0.6, KZ - 0.42], [x + 0.6, KZ - 0.05], [x, KZ - 0.05]], ink()); for (let i = 0; i < 6; i++) gline([[x + 0.06 + i * 0.1, KZ - 0.38], [x + 0.06 + i * 0.1, KZ - 0.09]], col('#8a8d96', 'ground'), 0.045); } }
    gpoly([[XR, GZ + 0.4], [XR + 0.9, GZ + 0.4], [XR + 0.9, BZ], [XR, BZ]], col('#a9a59b', 'ground')); gline([[XR + 0.9, GZ + 0.4], [XR + 0.9, BZ]], col('#d8d4ca', 'ground'), 0.14); gpoly([[XR, GZ + 0.4], [XR + 1.9, GZ + 0.4], [XR + 2.4, BZ], [XR, BZ]], css(mood.shadow, 0.3));

    // ================= THE DISTANCE
    K.hills();
    const back = (x, z, k, s, p, l = 12) => tree(x, z, k, { nosh: 1, leaf: l, n: 11, seed: s, w: k * 0.9, pal: p });
    S.haze = 0.5; for (let i = 0; i < 8; i++) { const x = -92 + i * 9.5, z = 46 + i * 7; back(x + 5, z + 5, 9 + (i % 3), 70 + i, 'GREEN', 8); K.house(x, z, 48, { w: 9.5, d: 8, e: 5.1, r: 3, hip: i % 2, c: ['#e9ddc8', '#dfd3c4', '#efe8da'][i % 3], brick: i % 3 === 1, seed: i, chu: 6 }); }
    S.haze = 0.34; for (const [x, z, k, s, p] of [[-52, 44, 9, 4, 'GREEN'], [-44, 52, 10, 5, 'DARKG'], [-35, 55, 9, 6, 'LIME'], [-27, 58, 10, 7, 'GREEN'], [9, 74, 11, 13, 'DARKG'], [18, 72, 10.5, 14, 'GREEN'], [26.5, 70, 10, 15, 'LIME'], [34, 66, 10.5, 16, 'GREEN'], [42, 60, 9, 17, 'DARKG']]) back(x, z, k, s, p);
    S.haze = 0.2; for (const [x, z, k, s, p] of [[-31, 34, 7.6, 8, 'GREEN'], [-38, 26, 7, 9, 'LIME'], [23.5, 60, 8.2, 18, 'GREEN'], [31.5, 57, 7.6, 19, 'DARKG'], [38.5, 52, 7.2, 20, 'GREEN']]) back(x, z, k, s, p, 16);
    for (let i = 0; i < 9; i++) hedge(-24.5 + i * 0.2, -23.3 + i * 0.2, 56 - i * 4.4, 1.5, { seed: 60 + i, pal: 'DARKG', nosh: 1 });
    S.haze = 0.14; for (let i = 0; i < 4; i++) hedge(15.5 + i * 6.2, 22 + i * 6.2, 55.2, 1.7, { seed: 90 + i, pal: 'DARKG', nosh: 1 }); S.haze = 0;

    shop(S, dusk, wide);

    // ================= WHAT STANDS IN FRONT, far to near
    const things = [], put = (x, z, f) => things.push([S.depth(x, z), f]);
    front(S, K, dusk, wide, put);
    things.sort((a, b) => b[0] - a[0]).forEach(t => t[1]());
    S.flushGlows(); return S;
  }

  // a wheelchair painted on the bay, lying flat and facing us
  function chair(S, x, z, c) { const k = 1.2, L = (pts, w) => S.gline(pts.map(p => [x + p[0] * k, z + p[1] * k]), c, w * k), ring = (cx, cz, r, a0, a1, w) => { const q = []; for (let i = 0; i <= 16; i++) { const t = a0 + (a1 - a0) * i / 16; q.push([cx + Math.cos(t) * r, cz + Math.sin(t) * r]); } L(q, w); }; ring(-0.05, -0.45, 0.42, 1.9, 6.6, 0.11); S.gell(x - 0.2 * k, z + 0.85 * k, 0.13 * k, 0.13 * k, c); L([[-0.2, 0.68], [-0.16, 0.05], [0.32, 0.05], [0.5, -0.62], [0.68, -0.56]], 0.13); L([[-0.18, 0.4], [0.24, 0.4]], 0.1); }

  // the shop's square sign: yellow disc, red ring, the name with its red-dotted i
  function logo(S, pl, cx, cy, s, dusk, sq = 1) { const { col, raw, fill, on, stroke, text, g } = S, c = (h) => dusk ? raw(h) : col(h, pl.face), disc = (r) => { const q = []; for (let i = 0; i < 40; i++) { const t = i / 40 * 6.2832; q.push([cx + Math.cos(t) * r, cy + Math.sin(t) * r, 0.02]); } return on(pl, q); };
    if (sq) fill(on(pl, [[cx - s / 2, cy - s / 2, 0.02], [cx + s / 2, cy - s / 2, 0.02], [cx + s / 2, cy + s / 2, 0.02], [cx - s / 2, cy + s / 2, 0.02]]), c(BLUE)); fill(disc(s * 0.45), c('#e53935')); fill(disc(s * 0.415), c('#ffd400'));
    const f = s * 0.33, h = f * 0.72, by = cy - h / 2; g.save(); g.font = '900 100px "Arial Black", Arial, sans-serif'; const wl = g.measureText('L').width / 100 * f, wd = g.measureText('D').width / 100 * f; g.restore(); const st = f * 0.2, gp = f * 0.04; let x = cx - (wl * 2 + wd + st + gp * 3) / 2; const lt = (t, w) => { text(pl, t, x, by, h, FNT, c(BLUE), { align: 'left', d: 0.03 }); x += w + gp; }; lt('L', wl);
    fill(on(pl, [[x, by, 0.03], [x + st, by, 0.03], [x + st, by + h * 0.72, 0.03], [x, by + h * 0.72, 0.03]]), c(BLUE)); { const q = []; for (let i = 0; i < 14; i++) { const t = i / 14 * 6.2832; q.push([x + st / 2 + Math.cos(t) * st * 0.62, by + h * 0.98 + Math.sin(t) * st * 0.62, 0.03]); } fill(on(pl, q), c('#e53935')); } x += st + gp; lt('D', wd); lt('L', wl); }

  // -------------------------------------------------------------------------------- the building
  function shop(S, dusk, wide) {
    const { col, ink, raw, P, plane, on, rect, fill, stroke, path, trim, mass, text, shadeOn, css, g, lerp } = S, f = plane([0, 0, FZ], [1, 0, FZ], [0, 1, FZ], 'W'), e = plane([XR, 0, FZ], [XR, 0, FZ + 1], [XR, 1, FZ], 'S'), D = BZ - FZ, lwF = S.lwAt(P(f(XR, 2))[2]), WHT = dusk ? [262, 268, 240] : WH, WHS = dusk ? [250, 262, 236] : '#eceff1', CN = dusk ? [276, 282, 250] : '#f7f9f9', CNS = dusk ? [262, 270, 244] : '#eef1f2', GB = dusk ? [214, 224, 208] : '#c4cad0';
    // roof plant first: it stands behind the parapet
    for (const [x, z] of [[-6.5, 27], [2.8, 31], [9.2, 27.5], [11.8, 38]]) { const p = P([x, HT, z]), s = p[2]; g.fillStyle = col('#a4abb1', 'W'); g.strokeStyle = ink(); g.lineWidth = S.lwAt(s) * 2; g.beginPath(); g.rect(p[0] - s * 0.2, p[1] - s * 0.95, s * 0.4, s * 1.2); g.fill(); g.stroke(); g.fillStyle = col('#c3c9ce', 'W'); g.beginPath(); g.moveTo(p[0] - s * 0.42, p[1] - s * 0.92); g.quadraticCurveTo(p[0], p[1] - s * 1.45, p[0] + s * 0.42, p[1] - s * 0.92); g.closePath(); g.fill(); g.stroke(); }
    // the two logo boxes up on their posts
    for (const x of [XL + 8.2, XR - 2.1]) { const z = FZ + 0.4, y0 = HT + 0.55, s = 2.5, pl = plane([x - s / 2, 0, z], [x + s / 2, 0, z], [x - s / 2, 1, z], 'W'), sd = plane([x + s / 2, 0, z], [x + s / 2, 0, z + 0.4], [x + s / 2, 1, z], 'S'); for (const a of [0.45, s - 0.6]) trim(rect(pl, a, HT - 0.2, 0.16, 0.9), '#6e757c', 'W', 1.6); for (const a of [0.45, s - 0.6]) { const p = pl(a + 0.08, HT + 0.5), q = [p[0], HT, p[2] + 1.1]; stroke([p, q], ink(), lwF * 2.4); }
      mass([{ pl: sd, pts: [[0, y0], [0.4, y0], [0.4, y0 + s], [0, y0 + s]], mat: 'flat', c: '#c3c9ce' }, { pl, pts: [[0, y0], [s, y0], [s, y0 + s], [0, y0 + s]], mat: 'flat', c: '#e4e8ea' }], { lw: 2.8 }); logo(S, pl, s / 2, y0 + s / 2, s - 0.2, dusk); path(rect(pl, 0.1, y0 + 0.1, s - 0.2, s - 0.2, 0.02)); g.strokeStyle = ink(0.8); g.lineWidth = lwF; g.stroke(); if (!dusk) S.clipTo(rect(pl, 0.1, y0 + 0.1, s - 0.2, s - 0.2, 0.03), () => fill([pl(0.1, y0 + s * 0.55, 0.03), pl(s * 0.62, y0 + s, 0.03), pl(0.1, y0 + s, 0.03)], raw('#ffffff', 0.16))); else S.glow([x, y0 + s / 2, z], 3.0, '#ffd77a', 0.16); }
    // the box: white panels with their joints, the coping, a dark plinth down the side
    const clad = { mat: 'flat', c: WHT }; mass([{ pl: e, pts: [[0, 0], [D, 0], [D, HT], [0, HT]], ...clad, c: WHS }, { pl: f, pts: [[XL, 0], [XR, 0], [XR, HT], [XL, HT]], ...clad }], { lw: 3 });
    const joint = (pl, a, b, y0, y1, st, sdn) => S.clipTo(on(pl, [[a, y0], [b, y0], [b, y1], [a, y1]]), () => { const r = S.rng(sdn); for (let x = a; x < b; x += st) { const v = r(); if (v < 0.5) fill(on(pl, [[x, y0], [x + st, y0], [x + st, y1], [x, y1]]), v < 0.25 ? col('#dfe4e7', pl.face, 0.7) : col('#ffffff', pl.face, 0.5)); const lw = S.lwAt(P(pl(x, 2))[2]); for (let k = 1; k < 5; k++) stroke([pl(x + st * k / 5, y0), pl(x + st * k / 5, y1)], col('#c9cfd4', pl.face, 0.75), lw * 0.7); stroke([pl(x, y0), pl(x, y1)], col('#8b939b', pl.face), lw * 1.2); } });
    joint(e, 5.8, D, 0, HT, 2.4, 5); joint(f, XL, XR, CY, HT, 2.4, 6); shadeOn(e, [[0, HT - 0.35], [D, HT - 0.35], [D, HT], [0, HT]], 0.16);
    trim(rect(e, 5.8, 0, D - 5.8, 0.34, 0.03), '#3a3f45', 'S', 1.3);
    trim([e(-0.12, HT - 0.04, 0.12), e(D, HT - 0.04, 0.12), e(D, HT + 0.16, 0.12), e(-0.12, HT + 0.16, 0.12)], '#b9c0c6', 'S', 1.7); trim([f(XL - 0.12, HT - 0.04, 0.12), f(XR + 0.12, HT - 0.04, 0.12), f(XR + 0.12, HT + 0.16, 0.12), f(XL - 0.12, HT + 0.16, 0.12)], '#cfd5da', 'W', 1.7);
    // down the side: posters in frames, a fire door, a downpipe, wall lights
    const poster = (a, w, y, h, bg, lines) => { trim(rect(e, a - 0.08, y - 0.08, w + 0.16, h + 0.16, 0.05), '#aeb5bb', 'S', 1.5); trim(rect(e, a, y, w, h, 0.06), bg, 'S', 1); for (const [t, cy, k, c] of lines) text(e, t, a + w / 2, y + h * cy, h * k, FNT, c, { d: 0.07, max: w * 0.88 }); };
    poster(7.1, 2.7, 0.95, 2.15, '#ffd400', [['THE', 0.74, 0.15, BLUE], ['MIDDLE', 0.47, 0.19, '#e53935'], ['AISLE', 0.2, 0.19, '#e53935']]); poster(13.0, 2.7, 0.95, 2.15, BLUE, [['FRESH', 0.7, 0.18, '#ffffff'], ['BREAD', 0.44, 0.18, '#ffffff'], ['ALL DAY', 0.16, 0.14, '#ffd400']]); poster(21.5, 2.7, 0.95, 2.15, '#e53935', [['BIG', 0.62, 0.22, '#ffffff'], ['SHOP?', 0.22, 0.22, '#ffd400']]);
    S.door(e, 16.9, 1.0, 2.1, { c: '#8d959c', frame: '#4a5057' }); trim(rect(e, 16.95, 2.35, 0.9, 0.28, 0.05), '#1f9a55', 'S', 1); S.pipe(e, 6.25, 0.1, HT - 0.1, { c: '#4a5057' }); S.pipe(e, 19.6, 0.1, HT - 0.1, { c: '#4a5057' });
    for (const a of [10.7, 20.4]) { trim(rect(e, a - 0.14, 4.2, 0.28, 0.2, 0.18), '#3a3f45', 'S', 1); if (dusk) S.glow(e(a, 4.1, 0.3), 1.8, '#ffe2a0', 0.5); }

    // ---- the glass: the shop's lit inside behind it (shelves of packets, the ceiling's strips), box frames, what's stuck in the windows
    const PK = ['#e53935', '#ffd400', '#2f7fd0', '#4aa84f', '#f28a2c', '#ffffff', '#8a4fb0', '#e86aa0'], glaze = (pl, a, b, y0, y1, st, sdn, doors) => { const q = rect(pl, a, y0, b - a, y1 - y0, 0.02); path(q); g.fillStyle = dusk ? raw('#ffe9b4') : col('#3b566c', pl.face); g.fill();
      S.clipTo(q, () => { const r = S.rng(sdn), al = dusk ? 1 : 0.62, C = (h, k = 1) => dusk ? raw(h, k) : col(h, pl.face, al * k); fill(rect(pl, a, 2.55, b - a, y1 - 2.55, 0.02), C(dusk ? '#fff7dc' : '#6f8ea4')); for (let x = a - 2; x < b; x += 1.9) fill([pl(x, 3.0, 0.02), pl(x + 1.3, 3.0, 0.02), pl(x + 1.15, 3.12, 0.02), pl(x + 0.15, 3.12, 0.02)], raw('#ffffff', dusk ? 0.95 : 0.55));
        if (!doors) for (let x = a + 0.3; x < b; x += 3.0) { fill(rect(pl, x, y0, 2.35, 1.95 - y0, 0.02), C(dusk ? '#d9b98a' : '#26384a')); for (let y = 0.35; y < 1.8; y += 0.4) { for (let u = x + 0.05; u < x + 2.25; u += 0.15) { const h = 0.2 + r() * 0.13; fill(rect(pl, u, y, 0.13, h, 0.02), C(PK[Math.floor(r() * PK.length)], 0.92)); } fill(rect(pl, x, y - 0.05, 2.35, 0.05, 0.02), C(dusk ? '#f7f3e8' : '#aab7c2')); } if (x + 2 > b) continue; trim(rect(pl, x + 0.35, 2.12, 1.6, 0.34, 0.02), dusk ? '#fff' : BLUE, dusk ? 'raw' : pl.face, 0.8); fill(rect(pl, x + 0.35, 2.12, 1.6, 0.34, 0.02), C(BLUE)); text(pl, ['BAKERY', 'FRUIT', 'DELI', 'WINE', 'MIDDLE AISLE', 'OFFERS'][Math.floor(r() * 6)], x + 1.15, 2.2, 0.17, FNT, C('#ffd400'), { d: 0.03, max: 1.4 }); }
        // the sky's reflection
        if (!dusk) { fill([pl(a, y1), pl(b, y1), pl(b, lerp(y0, y1, 0.72)), pl(a, lerp(y0, y1, 0.86))], col('#9fc8e4', pl.face, 0.4)); for (let x = a - 1; x < b; x += 4.8) fill([pl(x, y0), pl(x + 0.9, y0), pl(x + 2.3, y1), pl(x + 1.4, y1)], raw('#ffffff', 0.17)); } fill(rect(pl, a, y1 - 0.5, b - a, 0.5, 0.02), css(S.mood.shadow, dusk ? 0.12 : 0.34)); });
      const bar = (x, y, w, h) => trim(rect(pl, x, y, w, h, 0.05), '#3a3f45', pl.face, 0.9); const n = Math.round((b - a) / st), m = (b - a) / n; if (st) for (let i = 0; i <= n; i++) bar(a + i * m - 0.05, y0, 0.1, y1 - y0); bar(a - 0.05, 2.5, b - a + 0.1, 0.09); bar(a - 0.05, y0, b - a + 0.1, 0.12); };
    glaze(f, XL + 0.1, XR - 0.04, 0.05, CY, 2.4, 21); if (dusk) { for (let x = XL + 2; x < XR; x += 4.2) S.glow([x, 1.7, FZ], 3, '#ffd88a', 0.2); S.pool(4, FZ - 1.6, 12, 2.4, '#ffdf9a', 0.34); }
    for (const [x, t1, t2, bg, c] of [[-6.25, '2 FOR 1', 'PIES', '#e53935', '#ffffff'], [-2.05, 'HALF', 'PRICE', '#ffd400', '#e53935'], [10.55, 'NOW', 'HIRING', BLUE, '#ffd400']]) { trim(rect(f, x, 0.75, 1.5, 1.35, 0.06), bg, 'W', 1.1); text(f, t1, x + 0.75, 1.52, 0.32, FNT, c, { d: 0.07, max: 1.25 }); text(f, t2, x + 0.75, 1.0, 0.32, FNT, c, { d: 0.07, max: 1.25 }); }
    // round the corner: fixed panes either side, the sliding doors between them stood open on the foyer
    glaze(e, 0.06, GZ - FZ, 0.05, CY, 2.0, 22, 1); { const a = 1.75, b = 4.25, h = 2.55, F = 'S'; fill(rect(e, a, 0.05, b - a, h, 0.06), dusk ? raw('#fff0c4') : col('#7d96a8', F)); S.clipTo(rect(e, a, 0.05, b - a, h, 0.06), () => { fill(rect(e, a, 0.05, b - a, 0.5, 0.06), dusk ? raw('#e8c98e') : col('#a9a59b', F)); fill(rect(e, a + 0.5, 0.35, 1.5, 1.5, 0.06), dusk ? raw('#c98a4c') : col('#5d4a3a', F)); const r = S.rng(3); for (let y = 0.45; y < 1.75; y += 0.42) for (let u = a + 0.55; u < a + 1.95; u += 0.16) fill(rect(e, u, y, 0.14, 0.18 + r() * 0.12, 0.06), dusk ? raw(PK[Math.floor(r() * 8)]) : col(PK[Math.floor(r() * 8)], F, 0.8)); fill(rect(e, a, 2.3, b - a, 0.1, 0.06), raw('#ffffff', dusk ? 0.95 : 0.6)); });
      for (const x of [a - 0.08, b - 0.02]) trim(rect(e, x, 0.05, 0.1, h, 0.08), '#b4b9be', F, 1.1); for (const [x, w] of [[a - 0.0, 0.62], [b - 0.62, 0.62]]) { path(rect(e, x, 0.1, w, h - 0.1, 0.1)); g.fillStyle = dusk ? raw('#ffffff', 0.22) : col('#bfe0f2', F, 0.45); g.fill(); g.strokeStyle = ink(); g.lineWidth = lwF * 1.5; g.stroke(); trim(rect(e, x + 0.06, 1.05, w - 0.12, 0.13, 0.11), '#ffd400', F, 0.6); } trim(rect(e, a - 0.15, h, b - a + 0.3, 0.26, 0.16), '#2e3237', F, 1.4); text(e, 'WELCOME', (a + b) / 2, h + 0.07, 0.13, FNT, dusk ? raw('#ffd400') : '#ffd400', { d: 0.18, max: 2 }); trim(rect(e, 4.55, 1.3, 1.0, 1.0, 0.07), BLUE, F, 1.2); logo(S, e, 5.05, 1.8, 0.96, dusk);
      if (dusk) { S.glow(e(3, 1.6, 0.4), 3, '#ffdf9a', 0.42); S.pool(XR + 2, FZ + 3, 3.6, 3, '#ffd98a', 0.5); } }

    // ---- the canopy: its underside with the lights let into it, then the two fascias, the steel columns
    { const U1 = [[XL, CY, CZ], [SX, CY, CZ], [SX, CY, GZ + 0.4], [XR, CY, GZ + 0.4], [XR, CY, FZ], [XL, CY, FZ]]; if (S.cam.h < CY) { path(U1); g.fillStyle = dusk ? raw('#d9b98c') : col('#c3cbd2', 'under'); g.fill(); g.strokeStyle = ink(); g.lineWidth = lwF * 1.2; g.stroke(); for (let x = XL + 1.25; x < SX; x += 1.5) stroke([[x, CY, CZ], [x, CY, FZ]], ink(0.25), lwF * 0.8); const dl = (x, z) => { const p = P([x, CY, z]), q = P([x, CY, z + 0.16]); g.fillStyle = raw('#fffbe6'); g.strokeStyle = ink(0.6); g.lineWidth = lwF * 0.8; g.beginPath(); g.ellipse(p[0], p[1], p[2] * 0.17, Math.max(1.4 * S.U, Math.abs(p[1] - q[1])), 0, 0, 7); g.fill(); g.stroke(); if (dusk) S.glow([x, CY - 0.1, z], 1.1, '#fff0c0', 0.5); }; for (let x = XL + 2; x < SX; x += 3) dl(x, FZ - CD / 2); dl(XR + CD / 2, FZ + 1.6); dl(XR + CD / 2, FZ + 4.4); }
      const c1 = plane([XL, 0, CZ], [SX, 0, CZ], [XL, 1, CZ], 'W'), c2 = plane([SX, 0, CZ], [SX, 0, CZ + 1], [SX, 1, CZ], 'S'), L1 = SX - XL, L2 = GZ + 0.4 - CZ, y0 = CY - 0.04, y1 = CY + CT;
      mass([{ pl: c2, pts: [[0, y0], [L2, y0], [L2, y1], [0, y1]], mat: 'flat', c: CNS }, { pl: c1, pts: [[0, y0], [L1, y0], [L1, y1], [0, y1]], mat: 'flat', c: CN }], { lw: 2.8 }); for (const [pl, L] of [[c1, L1], [c2, L2]]) { fill(rect(pl, 0, CY + 0.2, L, 0.36, 0.01), col(GB, pl.face)); stroke([pl(0, CY + 0.2, 0.01), pl(L, CY + 0.2, 0.01)], ink(0.6), lwF * 0.9); stroke([pl(0, CY + 0.56, 0.01), pl(L, CY + 0.56, 0.01)], ink(0.6), lwF * 0.9); for (let a = 3; a < L - 0.5; a += 3) stroke([pl(a, y0, 0.01), pl(a, y1, 0.01)], ink(0.3), lwF * 0.8); trim(rect(pl, -0.04, y1 - 0.04, L + 0.08, 0.1, 0.04), '#aab1b8', pl.face, 1.3); }
      const colm = (x, z) => { const s = P([x, 1, z])[2], w = 0.1; trim([[x - w * 1.7, 0.1, z], [x + w * 1.7, 0.1, z], [x + w * 1.7, 0.18, z], [x - w * 1.7, 0.18, z]], '#8a9096', 'W', 1.2); trim([[x - w, 0.16, z], [x + w, 0.16, z], [x + w, CY - 0.03, z], [x - w, CY - 0.03, z]], '#b3bac1', 'W', 1.7); stroke([[x - w * 0.45, 0.25, z], [x - w * 0.45, CY - 0.1, z]], raw('#ffffff', dusk ? 0.25 : 0.75), s * 0.03); fill([[x + w * 0.35, 0.18, z], [x + w, 0.18, z], [x + w, CY - 0.05, z], [x + w * 0.35, CY - 0.05, z]], css(S.mood.shadow, 0.24)); }; S.column = colm; }
  }

  // -------------------------------------------------------------------------------- trolleys (side on: n of them nested up, the handle on the left)
  function trolley(S, x, z, n, o = {}) { const { P, plane, g, ink, col, raw } = S, st = 0.3, k0 = o.k || 1, pl0 = plane([x, 0, z], [x + 1, 0, z], [x, 1, z], 'W'), pl = Object.assign((a, b, d = 0) => pl0(a * k0, b * k0, d), { face: 'W', n: pl0.n }), s = P(pl0(0.5, 0.5))[2] * k0, lw = S.lwAt(s), far = o.far, L = (pts, c, w) => { g.beginPath(); pts.forEach((p, i) => { const q = P(pl(...p)); i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]); }); g.strokeStyle = c; g.lineWidth = w; g.stroke(); }, ST = col('#cdd4da', 'W'), DK = col('#7d868f', 'W'); g.lineJoin = 'round'; g.lineCap = 'round';
    if (!o.nosh) S.shadow(x + 0.5 + (n - 1) * st / 2, z, 0.6 + (n - 1) * st / 2, 0.24, 0.55);
    for (let k = n - 1; k >= 0; k--) { const u = k * st, B = [[u + 0.1, 0.99], [u + 1.02, 0.9], [u + 0.88, 0.5], [u + 0.2, 0.45]], bar = (pts, w = 0.026, c = ST) => { L(pts, ink(), s * w + lw * 2); L(pts, c, s * w); };
      if (k === 0 && o.load) o.load(pl, s, lw);
      // the wire: verticals and rails, thin, on a little shade so the basket reads as a thing
      g.beginPath(); B.forEach((p, i) => { const q = P(pl(...p)); i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]); }); g.closePath(); g.fillStyle = raw(dusk2(S) ? '#1c1c3a' : '#5a6672', k ? 0.22 : 0.2); g.fill();
      const m = (t, v) => [S.lerp(S.lerp(B[3][0], B[2][0], t), S.lerp(B[0][0], B[1][0], t), v), S.lerp(S.lerp(B[3][1], B[2][1], t), S.lerp(B[0][1], B[1][1], t), v)]; const nv = far ? 7 : 13; for (let i = 1; i < nv; i++) L([m(i / nv, 0), m(i / nv, 1)], k ? DK : ST, Math.max(0.7 * S.U, s * 0.008)); for (const v of far ? [0.5] : [0.2, 0.4, 0.6, 0.8]) L([m(0, v), m(1, v)], k ? DK : ST, Math.max(0.7 * S.U, s * 0.009));
      bar([[u + 0.22, 0.2], [u + 0.9, 0.22]], 0.03); bar([[u + 0.22, 0.2], [u + 0.2, 0.45]], 0.028); bar([[u + 0.88, 0.5], [u + 0.62, 0.21]], 0.024); bar([...B, B[0]], 0.024); if (k === 0) bar([[u + 0.2, 0.45], [u + 0.02, 1.03]], 0.03);
      for (const w of [0.24, 0.88]) { const c = P(pl(u + w, 0.085)); g.fillStyle = ink(); g.beginPath(); g.arc(c[0], c[1], s * 0.088 + lw * 0.6, 0, 7); g.fill(); g.fillStyle = col('#4d525a', 'W'); g.beginPath(); g.arc(c[0], c[1], s * 0.07, 0, 7); g.fill(); g.fillStyle = col('#b9c0c7', 'W'); g.beginPath(); g.arc(c[0], c[1], s * 0.028, 0, 7); g.fill(); bar([[u + w, 0.17], [u + w, 0.22]], 0.03); }
      bar([[u + 0.02, 1.03], [u - 0.02, 1.06]], 0.05, col(k % 2 ? '#e53935' : BLUE, 'W')); } }
  const dusk2 = (S) => S.mood.lit;

  // -------------------------------------------------------------------------------- the car park
  function front(S, K, dusk, wide, put) {
    const { col, ink, raw, P, plane, on, rect, fill, stroke, path, trim, mass, text, hedge, tree, css, lerp, g } = S;
    // the trolley bay under the canopy: a rail behind, the trolleys, the rail in front and its sign
    const rail = (z) => { const x0 = 2.4, x1 = 8.6, s = P([5, 0.5, z])[2], lw = S.lwAt(s), L = (a, b, w) => { stroke([a, b], ink(), s * w + lw * 2); stroke([a, b], col('#c6ccd2', 'W'), s * w); }; for (const y of [0.55, 1.0]) L([x0, y, z], [x1, y, z], 0.045); for (let i = 0; i <= 4; i++) { const x = lerp(x0, x1, i / 4); L([x, 0.1, z], [x, 1.0, z], 0.05); } };
    put(5, 17.4, () => rail(17.4)); put(5, 16.9, () => trolley(S, 3.0, 16.9, 13, { far: 1, nosh: 1 })); put(5, 16.2, () => trolley(S, 3.3, 16.2, 11, { far: 1, nosh: 1 })); put(5, 15.75, () => { rail(15.75); const pl = plane([4.6, 0, 15.7], [6.4, 0, 15.7], [4.6, 1, 15.7], 'W'); trim(rect(pl, 0, 1.12, 1.8, 0.42), BLUE, 'W', 1.5); text(pl, 'TROLLEYS', 0.9, 1.22, 0.22, FNT, '#ffd400', { max: 1.6, d: 0.02 }); });
    for (const [x, z] of [[0.8, CZ + 0.25], [SX - 0.25, CZ + 0.25], [SX - 0.25, GZ + 0.1]]) put(x, z, () => S.column(x, z));
    // bollards along the kerb
    const bol = (x, z) => put(x, z, () => { const s = P([x, 0.5, z])[2], w = 0.075, lw = S.lwAt(s); S.gell(x, z, 0.16, 0.12, css(S.mood.shadow, 0.35), 0.1); trim([[x - w, 0.1, z], [x + w, 0.1, z], [x + w, 1.02, z], [x + w * 0.6, 1.1, z], [x - w * 0.6, 1.1, z], [x - w, 1.02, z]], '#d3d8dc', 'W', 1.7); fill([[x + w * 0.25, 0.12, z], [x + w, 0.12, z], [x + w, 1.02, z], [x + w * 0.25, 1.04, z]], col('#8f979f', 'W')); trim([[x - w, 0.84, z], [x + w, 0.84, z], [x + w, 0.94, z], [x - w, 0.94, z]], '#e53935', 'W', 0.8); });
    for (let x = XL + 1; x < SX; x += 1.55) bol(x, KZ + 0.28); for (let z = FZ + 0.2 - 1.6; z < GZ; z += 1.55) if (z > FZ + 1 || z < FZ - 2) bol(KX - 0.28, z);
    // planters and an offer board by the doors
    put(SX - 0.7, FZ + 0.1, () => { const x = SX - 1.0, z = FZ + 0.0, pl = plane([x, 0.1, z], [x + 0.8, 0.1, z], [x, 1, z], 'W'); mass([{ pl, pts: [[0, 0], [0.72, 0], [0.64, 1.15], [0.08, 1.15]], mat: 'flat', c: '#ffd400' }], { lw: 2 }); text(pl, 'KAYAKS', 0.36, 0.74, 0.17, FNT, '#e53935', { max: 0.52, d: 0.02 }); text(pl, 'AISLE 4', 0.36, 0.44, 0.14, FNT, BLUE, { max: 0.5, d: 0.02 }); });
    // the cars: a row nosed up to the kerb, a few more over by the hedge
    const CARS = [[-9.0, 'hatch', '#e9edf0'], [-6.5, 'suv', '#8f2430'], [-1.5, 'hatch', '#3f7fc0'], [1.0, 'estate', '#5d6b52'], [6.35, 'hatch', '#c43a34']]; for (const [x, k, c] of CARS) put(x, 11.2, () => S.car(k, x, 11.3, 90, c, { tail: dusk }));
    for (const [z, k, c] of [[46.8, 'suv', '#d7dbe0'], [41.8, 'hatch', '#c43a34'], [36.8, 'van', '#f1f3f4'], [29.2, 'saloon', '#46525f']]) put(30.4, z, () => { S.haze = Math.max(0, (z - 28) * 0.007); S.car(k, 30.4, z - 0.1, 0, c, {}); S.haze = 0; });
    // tall twin-armed lamps
    const lamp = (x, z, h = 7.4) => put(x, z, () => { const s = P([x, 0, z])[2], lw = S.lwAt(s); S.shadow(x, z, 0.4, 0.24, 0.5); trim([[x - 0.26, 0, z], [x + 0.26, 0, z], [x + 0.22, 0.5, z], [x - 0.22, 0.5, z]], '#b5b0a6', 'W', 1.6); trim([[x - 0.1, 0.5, z], [x + 0.1, 0.5, z], [x + 0.06, h, z], [x - 0.06, h, z]], '#8a9096', 'W', 1.7); stroke([[x - 0.045, 0.7, z], [x - 0.03, h - 0.2, z]], raw('#ffffff', dusk ? 0.18 : 0.5), s * 0.022);
      for (const q of [-1, 1]) { const a = []; for (let i = 0; i <= 8; i++) { const t = i / 8 * Math.PI / 2; a.push([x + q * Math.sin(t) * 0.8, h - 0.1 + (1 - Math.cos(t)) * 0.45, z]); } stroke(a, ink(), s * 0.07 + lw * 2); stroke(a, col('#8a9096', 'W'), s * 0.07); const e = P([x + q * 1.05, h + 0.33, z]); g.fillStyle = col('#6d747b', 'W'); g.strokeStyle = ink(); g.lineWidth = lw * 1.8; g.beginPath(); g.ellipse(e[0], e[1], s * 0.38, s * 0.11, q * 0.08, 0, 7); g.fill(); g.stroke(); g.fillStyle = dusk ? raw('#fff6d8') : col('#e6eef1', 'W'); g.beginPath(); g.ellipse(e[0], e[1] + s * 0.045, s * 0.28, s * 0.055, q * 0.08, 0, 7); g.fill(); if (dusk) S.glow([x + q * 1.05, h + 0.25, z], 2.3, '#ffe6b0', 0.75); } if (dusk) S.pool(x, z - 0.5, 6, 5, '#ffe0a0', 0.34); });
    lamp(-13.6, 14.5, 7); lamp(22.4, 40, 7);
    // bottle banks and a hedge in the far corner
    for (const [x, c, t] of [[17.6, '#2f7a46', 'GLASS'], [19.3, '#2a5fa8', 'PAPER']]) put(x, 52, () => { S.haze = 0.1; const pl = plane([x, 0, 52], [x + 1.4, 0, 52], [x, 1, 52], 'W'); mass([{ pl, pts: [[0.05, 0], [1.35, 0], [1.4, 1.3], [1.1, 1.75], [0.3, 1.75], [0, 1.3]], mat: 'flat', c }], { lw: 2.2 }); text(pl, t, 0.7, 0.6, 0.24, FNT, '#ffffff', { max: 1.1, d: 0.02 }); S.haze = 0; });
    if (wide) put(-17, 11, () => { S.haze = 0.08; hedge(-23, -14.6, 9.6, 1.3, { seed: 33, pal: 'DARKG' }); S.haze = 0; });
    // a trolley somebody never brought back
    put(20.9, 15.2, () => trolley(S, 20.9, 15.2, 1, {})); }

  // what the middle aisle does to people: one trolley of it, on the front of the train Aidan's bringing back
  const load = (S) => (pl, s, lw) => { const { trim, rect, stroke, ink, col, text, g, P } = S; // a paddle, a guitar and a boxed-up something
    const L = (a, b, w, c) => { stroke([pl(...a), pl(...b)], ink(), s * w + lw * 2); stroke([pl(...a), pl(...b)], col(c, 'W'), s * w); };
    L([0.72, 0.6], [1.08, 1.72], 0.035, '#e8b04c'); { const c = P(pl(1.13, 1.88)), a = Math.atan2(-1.12, 0.36); g.save(); g.translate(c[0], c[1]); g.rotate(a); g.fillStyle = col('#e53935', 'W'); g.strokeStyle = ink(); g.lineWidth = lw * 2; g.beginPath(); g.ellipse(0, 0, s * 0.2, s * 0.085, 0, 0, 7); g.fill(); g.stroke(); g.restore(); }
    L([0.42, 0.95], [0.24, 1.62], 0.05, '#6a3f26'); trim([pl(0.17, 1.6), pl(0.28, 1.63), pl(0.24, 1.8), pl(0.13, 1.77)], '#3a2416', 'W', 1.6); for (const [x, y, r] of [[0.46, 0.85, 0.17], [0.52, 0.66, 0.22]]) { const c = P(pl(x, y)); g.fillStyle = ink(); g.beginPath(); g.arc(c[0], c[1], s * r + lw * 1.8, 0, 7); g.fill(); } for (const [x, y, r] of [[0.46, 0.85, 0.17], [0.52, 0.66, 0.22]]) { const c = P(pl(x, y)); g.fillStyle = col('#d98a3c', 'W'); g.beginPath(); g.arc(c[0], c[1], s * r, 0, 7); g.fill(); }
    trim(rect(pl, 0.56, 0.52, 0.4, 0.62), '#c99b62', 'W', 1.8); trim(rect(pl, 0.56, 0.78, 0.4, 0.2), '#ffd400', 'W', 0.8); text(pl, 'BARGAIN', 0.76, 0.85, 0.07, FNT, '#e53935', { max: 0.36, d: 0.01 }); };

  // Aidan's hand is on the end trolley's handle (his grip is GX out from him)
  const GX = 0.5, SPOT = { wide: { a: [-1.95, 12.2], n: 5, o: [3.95, 12.4] }, tall: { a: [-1.3, 8.8], n: 3, o: [2.2, 8.9] } };      // (across the screen from its middle, and how far off)
  const cast = () => ['aidan_trolley', 'oliver_wave'];
  const people = (S) => { const q = SPOT[S.W > S.H ? 'wide' : 'tall']; crew(S, q); };
  function crew(S, q) { const at = (dx, dz = 0) => S.unview(q.a[0] + dx, q.a[1] + dz), S2 = Object.assign({}, S), base = S.plane, ow = S.unview(...q.o), aw = at(0);      // (people are drawn square on to the screen, so the trolleys run square on to it too)
    S2.plane = (o, a, b, f) => { const w0 = at(o[0], o[2]), w1 = at(a[0], a[2]); return base([w0[0], o[1], w0[1]], [w1[0], a[1], w1[1]], [w0[0], b[1], w0[1]], f); }; S2.shadow = (x, zz, rx, rz, a) => { const w = at(x, zz); S.shadow(w[0], w[1], rx, rz, a); };
    const L = [[q.o[1], () => S.people([['oliver_wave', ...ow]])], [q.a[1] + 0.02, () => trolley(S2, GX, 0, q.n, { load: load(S2), k: 0.93 })], [q.a[1], () => S.people([['aidan_trolley', ...aw]])]]; L.sort((a, b) => b[0] - a[0]).forEach(l => l[1]()); }
  window.PLACES.shop = { icon: 'trolley', title: 'LIDL \u00b7 WITH THE SQUAD', hint: { day: 'Aidan has opinions about the chips.', dusk: 'Aidan forgot his wallet. Again.' }, draw, people, cast };
})();
