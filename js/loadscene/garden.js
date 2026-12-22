// LEWIS'S HOUSE's loading picture: the white end house of a terrace, from the game's own front street (js/levels/lewisFront.js),
// in the same metres: x along the terrace (his house -6.6 to 4.5), FZ its front wall, then lawn, fence, pavement, kerb, road.
// We stand across the road by his drive, looking back along the terrace: his house is the near one, the neighbours run off
// behind it, smaller and a little paler. One street, any screen shape: only the camera moves, and where the cars are parked.
(function () {
  const FZ = 17.3, FE = 12.3, KZ = 10.5, X0 = -6.6, X1 = 4.5, EH = 5.4, RD = 8.3, OV = 0.35, SL = (RD - EH) / 4, EY = EH - OV * SL;
  const BROWN = ['#96604a', '#a56b52', '#8a5642', '#b07860', '#7c4c3a', '#9d6650'], GREYT = ['#8f7a6c', '#9b8576', '#847063', '#a69081', '#786458'], RB = ['#a4573d', '#b56549', '#964c35', '#bf7153', '#8a452f'];

  function* draw(g, W, H, moodName, hi) {      // (hi: the lobby from higher up, high.js. The same house and garden, a paved drive up to its gate instead of the road)
    const mood = STREET.MOODS[moodName], wide = W > H, dusk = mood.lit, U = wide ? Math.min(W / 1920, H / 1080) : Math.min(W / 1080, H / 1920), more = H / U - (wide ? 1080 : 1920);
    const V = wide ? { f: 1330, hy: 616, h: 2.5, x: 8.4, yaw: -21, cx: 0.5 } : { f: 1290, hy: 955, h: 3.6, x: 9.7, yaw: -32, cx: 0.49 };
    const cam = hi ? HIGH.cam(W, H, wide ? 6.4 : 4.3, wide ? { at: [0, FZ], X: -100, s: 49.3, yaw: -17 } : { at: [0, FZ], X: 105, s: 54, yaw: -17 }) : { f: V.f * U, cx: W * V.cx, hy: (V.hy + more * 0.45) * U, h: V.h, U, x: V.x, yaw: V.yaw };
    const S = InkStreet.make(g, W, H, cam, mood), { col, ink, raw, P, plane, on, rect, fill, stroke, path, trim, mass, win, door, pipe, ridge, text, shadeOn, gpoly, gline, gell, tree, hedge, css, lerp } = S;
    const K = STREET.kit(S, wide), { slope } = K, lit = (z) => S.lwAt(P(z)[2]);
    g.lineJoin = 'round'; g.lineCap = 'round';
    const fr = (z, face = 'W') => plane([0, 0, z], [1, 0, z], [0, 1, z], face), sd = (x, face = 'S') => plane([x, 0, 0], [x, 0, 1], [x, 1, 0], face);      // (walls facing the road; walls facing along it)

    K.sky(1);
    // (LX = the line between his lawn and next door; the shed, its gate and the bungalow start from SX, HX, BX; DE = where their drive ends)
    const LX = 6.65, SX = 6.9, HX = 8.55, BX = 9.55, DE = 17, GZ = 20.6, BZ = 18.0, XR = Math.max(...[12, 24, 60].map((d, i) => S.unview((W - cam.cx) / cam.f * d, d)[0] + (i < 2 ? 1.5 : -99))), N = { LX, SX, HX, BX, DE, GZ, BZ, XR };      // (XR = how far right this screen can see)
    yield;
    // ================= THE GROUND, in one piece to every edge
    { const gr = g.createLinearGradient(0, cam.hy, 0, H); gr.addColorStop(0, col('#7f9d58', 'ground')); gr.addColorStop(1, col('#6f8f4a', 'ground')); g.fillStyle = gr; g.fillRect(0, cam.hy, W, H - cam.hy); }
    const lawn = (a, b, sdn) => { gpoly([[a, FE], [b, FE], [b, FZ], [a, FZ]], col('#74a04a', 'ground')); S.clipTo([[a, 0, FE], [b, 0, FE], [b, 0, FZ], [a, 0, FZ]], () => { const r = S.rng(sdn); for (let i = 0; i < (b - a) * 46; i++) { const x = lerp(a, b, r()), z = lerp(FE, FZ, r()), p = P([x, 0, z]), h = p[2] * (0.05 + r() * 0.06); g.strokeStyle = col(['#5b8a38', '#8fbb5c', '#4c7730'][Math.floor(r() * 3)], 'ground', 0.8); g.lineWidth = p[2] * 0.018; g.beginPath(); g.moveTo(p[0], p[1]); g.lineTo(p[0] + (r() - 0.5) * h, p[1] - h); g.stroke(); } }); };
    lawn(-40, X1 + 2, 3);
    const slabs = (x0, x1, z0, z1, st = 0.62) => { gpoly([[x0 - 0.05, z0], [x1 + 0.05, z0], [x1 + 0.05, z1], [x0 - 0.05, z1]], col('#6d6a60', 'ground')); for (let z = z0; z < z1 - 0.05; z += st) gpoly([[x0, z + 0.02], [x1, z + 0.02], [x1, Math.min(z1, z + st - 0.03)], [x0, Math.min(z1, z + st - 0.03)]], col(['#cfc9bb', '#c2bcae', '#d7d1c3'][Math.round(z / st) % 3], 'ground')); };
    slabs(1.55, 2.65, FE, FZ); slabs(-7.35, -6.75 + 0.0, FE, FZ); slabs(-14.4, -13.5, FE, FZ);
    // gravel under the front windows
    { const q = [[X0 + 0.2, FZ - 0.85], [1.3, FZ - 0.85], [1.3, FZ], [X0 + 0.2, FZ]]; gpoly(q, col('#cbbd9f', 'ground')); S.clipTo(q.map(p => [p[0], 0, p[1]]), () => { const r = S.rng(8); for (let i = 0; i < 420; i++) gell(lerp(X0, 1.3, r()), lerp(FZ - 0.85, FZ, r()), 0.035, 0.035, col(['#a99a7c', '#e6dabf', '#8f8167'][i % 3], 'ground')); }); gline([[X0 + 0.2, FZ - 0.88], [1.3, FZ - 0.88]], col('#8e8a80', 'ground'), 0.09); }
    // right of his house: a narrow dark path by the wall, his strip of lawn with a few old slabs in it, then next door's paved drive
    { gpoly([[X1, FE], [40, FE], [40, 60], [X1, 60]], col('#74a04a', 'ground')); const r = S.rng(29); S.clipTo([[X1, 0, FE], [LX, 0, FE], [LX, 0, 24], [X1, 0, 24]], () => { for (let i = 0; i < 260; i++) { const x = lerp(X1, LX, r()), z = lerp(FE, 23.6, r()); gline([[x, z], [x + 0.05, z + 0.16]], col(r() < 0.5 ? '#8fbd5c' : '#5d8a3c', 'ground'), 0.035); } });
      const dk = [[X1, FZ - 0.5], [5.5, FZ - 0.5], [5.95, FZ + 1.2], [5.95, 23.6], [X1, 23.6]]; gpoly(dk, col('#77746e', 'ground')); S.clipTo(dk.map(p => [p[0], 0, p[1]]), () => { for (let i = 0; i < 120; i++) gell(lerp(X1, 6, r()), lerp(FZ - 0.5, 23.6, r()), 0.05, 0.04, col(r() < 0.5 ? '#8a877f' : '#65625d', 'ground')); }); gline([[5.5, FZ - 0.5], [5.95, FZ + 1.2], [5.95, 23.6]], ink(0.55), 0.03); gline([[X1, FZ - 0.5], [5.5, FZ - 0.5]], ink(0.55), 0.03);
      for (const [x, z, w, d, c] of [[5.1, 13.0, 0.75, 0.6, '#a5604c'], [5.95, 12.75, 0.5, 0.9, '#a9a69b'], [5.9, 13.8, 0.5, 0.95, '#b4b1a6'], [5.95, 14.95, 0.48, 0.9, '#a19e94']]) { const q = [[x, z], [x + w, z + 0.03], [x + w - 0.02, z + d], [x + 0.02, z + d - 0.02]]; gpoly(q, col(c, 'ground')); gline([...q, q[0]], ink(0.7), 0.025); }
      const q = [[LX, FE], [DE, FE], [DE, BZ], [BX, BZ], [BX, GZ], [LX, GZ]]; gpoly(q, col('#b3936c', 'ground')); S.clipTo(q.map(p => [p[0], 0, p[1]]), () => { const pal = ['#a98760', '#bd9c74', '#9c7c58', '#c6a982', '#b08a6a']; let k = 0; for (let z = FE; z < GZ; z += 0.2, k++) { for (let x = LX - (k % 2) * 0.2; x < Math.min(DE, XR); x += 0.4) if (r() < 0.62) gpoly([[x + 0.012, z + 0.012], [x + 0.388, z + 0.012], [x + 0.388, z + 0.188], [x + 0.012, z + 0.188]], col(pal[Math.floor(r() * 5)], 'ground')); gline([[LX, z], [DE, z]], col('#7a5f42', 'ground', 0.4), 0.018); } }); gline([[LX, FE + 0.05], [DE, FE + 0.05]], col('#d6cdbf', 'ground'), 0.13); gline([[DE, FE], [DE, BZ]], col('#d6cdbf', 'ground'), 0.13); }
    // the houses' own shade on the ground, away from the sun
    gpoly([[-24, FZ], [X1, FZ], [X1 + 2.2, FZ + 1.6], [X1 + 2.2, FZ + 9], [X1, FZ + 9], [X1, FZ + 0.02], [-24, FZ - 0.0]], css(mood.shadow, 0.3)); gpoly([[-24, FZ - 0.35], [X1, FZ - 0.35], [X1, FZ], [-24, FZ]], css(mood.shadow, 0.3));
    const edge = hi ? drive(S, wide) : K.road({ kz: KZ, pv: FE, ent: [LX + 0.2, 13.2], zd: wide ? 6.9 : 7.2, lines: 0, lanes: [[8.2, 9.0], [5.3, 6.1]], hole: null, gully: -1.6, bays: 1 });

    yield;
    // ================= THE DISTANCE
    K.hills();
    yield;
    const back = (x, z, k, o = {}) => tree(x, z, k, { nosh: 1, leaf: 9, n: 10, ...o });
    S.haze = 0.46; { const r = S.rng(4); for (let i = 0; i < 9; i++) { yield; const x = -78 + i * 13.5, z = 62 + (i % 3) * 5; back(x + 5, z + 5, 9 + r() * 3, { seed: 70 + i, w: 9 }); K.house(x, z, 90 + (r() - 0.5) * 8, { w: 9.5, d: 8, e: 5.1, r: 3, hip: i % 2, c: ['#e9ddc8', '#dfd3c4', '#efe8da'][i % 3], brick: i % 3 === 1, seed: i, chu: 6 }); } }
    S.haze = 0.3; for (const [x, z, k, s, p] of [[-23, 38, 9.4, 4, 'GREEN'], [-15, 41, 10.4, 5, 'DARKG'], [-8, 37, 9.2, 6, 'GREEN'], [-46, 30, 10, 11, 'GREEN'], [-58, 27, 9, 12, 'LIME']]) back(x, z, k, { seed: s, w: k * 0.85, pal: p, leaf: 14 });
    yield;

    S.haze = 0.34; for (const [x, z, w, sdn, c] of [[-3.5, 58, 9, 5, '#e9dcc4'], [3.2, 50, 7, 6, '#b98a72'], [13.6, 49, 7, 7, '#ece6d8'], [24.5, 50, 7.4, 8, '#dccfb6'], [36, 50, 8, 9, '#e9dcc4']]) K.house(x, z, 90, { w, d: 7, e: 4.9, r: 3.0, hip: 1, seed: sdn, c, rp: BROWN });
    yield;
    S.haze = 0.2; for (const [x, z, k, s, p] of [[1.5, 37, 3.7, 7, 'LIME'], [5.2, 35, 3.3, 8, 'GREEN'], [8.8, 36, 3.9, 9, 'DARKG'], [12.6, 35, 3.3, 10, 'GREEN'], [17, 36, 4.4, 11, 'LIME'], [22, 35, 4.6, 12, 'GREEN'], [27, 36, 5, 13, 'DARKG'], [33, 34, 4.6, 14, 'GREEN']]) back(x, z, k, { seed: s, w: k * 1.15, pal: p, leaf: 16 });

    yield;
    // ================= DOWN THE STREET, far to near: a pair of semis, the brick end house, the white one in the middle
    S.haze = 0.24;
    K.house(-46, FZ + 0.4, 90, { w: 11, d: 8, e: 5.2, r: 3, hip: 1, seed: 2, c: '#efe2c8', rp: GREYT, dc: '#35506b' });
    K.house(-32.4, FZ + 0.4, 90, { w: 9.6, d: 8, e: 5.2, r: 3, brick: 1, pal: RB, hip: 1, seed: 1, rp: BROWN, dc: '#e9e6dc' });
    yield;
    back(-21.2, FZ + 2.2, 6.6, { seed: 21, w: 5, leaf: 16 }); hedge(-32, -19.4, FE + 0.3, 1.25, { seed: 22, pal: 'DARKG' });
    S.haze = 0.17; terrace(S, K, fr, sd, dusk);
    yield;
    S.haze = 0;
    nextdoor(S, K, dusk, N, back);
    yield;
    house(S, K, fr, sd, dusk); leanto(S, K, dusk, N);

    yield;
    // ================= THE FRONT GARDENS, THE FENCE, THE STREET, far to near
    const things = [], put = (x, z, f) => things.push([S.depth(x, z), f]);
    front(S, K, fr, sd, dusk, wide, { put, N, hi, edge });
    yield; yield* S.stand(things);
    return S;
  }

  // -------------------------------------------------------------------------------- bits every house in the row has
  function eaves(S, a, b, c = '#f7f5ee', gut = '#eceae2') { const z = FZ - OV; S.shadeOn(S.plane([0, 0, FZ], [1, 0, FZ], [0, 1, FZ], 'W'), [[a, EY - 0.62], [b, EY - 0.62], [b, EY - 0.16], [a, EY - 0.16]], 0.4);
    S.trim([[a, EY - 0.2, z], [b, EY - 0.2, z], [b, EY + 0.02, z], [a, EY + 0.02, z]], c, 'W', 1.3); S.trim([[a, EY - 0.09, z - 0.1], [b, EY - 0.09, z - 0.1], [b, EY + 0.03, z - 0.1], [a, EY + 0.03, z - 0.1]], gut, 'W', 1.2); }
  // a stack astride the ridge at the party wall: two faces, an oversailing course, lead at its foot, two pots
  function stack(S, x, sdn, o = {}) { const { plane, mass, trim, P } = S, w = 0.95, z0 = FZ + 3.5, z1 = FZ + 4.55, top = o.top || 9.55, y0 = RD - 0.5 * SL, f = plane([x - w / 2, 0, z0], [x + w / 2, 0, z0], [x - w / 2, 1, z0], 'W'), s = plane([x + w / 2, 0, z0], [x + w / 2, 0, z1], [x + w / 2, 1, z0], 'S'), bk = { mat: 'brick', pal: o.pal || RB, m: '#cdb79c', ch: 0.085, bw: 0.24 };
    mass([{ pl: s, pts: [[0, y0], [0.5, RD + 0.02], [1.05, RD + 0.02], [1.05, top], [0, top]], seed: sdn, ...bk }, { pl: f, pts: [[0, y0], [w, y0], [w, top], [0, top]], seed: sdn + 1, ...bk }], { lw: 2.6 });
    trim([f(-0.05, y0 - 0.03, 0.04), f(w + 0.05, y0 - 0.03, 0.04), f(w + 0.05, y0 + 0.16, 0.04), f(-0.05, y0 + 0.16, 0.04)], '#9aa3ad', 'W', 1.1);
    for (const [d, a, b] of [[0.06, top - 0.3, top - 0.16], [0.11, top - 0.16, top]]) mass([{ pl: plane([x + w / 2 + d, 0, z0 - d], [x + w / 2 + d, 0, z1], [x + w / 2 + d, 1, z0 - d], 'S'), pts: [[0, a], [z1 - z0 + d * 2, a], [z1 - z0 + d * 2, b], [0, b]], mat: 'flat', c: '#a5573e' }, { pl: plane([x - w / 2 - d, 0, z0 - d], [x + w / 2, 0, z0 - d], [x - w / 2 - d, 1, z0 - d], 'W'), pts: [[0, a], [w + d * 2, a], [w + d * 2, b], [0, b]], mat: 'flat', c: '#b56549' }], { lw: 1.9 });
    if (sdn === 58) S.smoke([x - 0.23, top + 0.44, z0 + 0.5]);      // (Lewis's: somebody's got the fire on)
    for (const [dx, h] of [[-0.23, 0.42], [0.23, 0.5]]) { const p = P([x + dx, top, z0 + 0.5]), q = p[2], g = S.g; g.beginPath(); g.moveTo(p[0] - q * 0.15, p[1]); g.lineTo(p[0] - q * 0.115, p[1] - q * h); g.lineTo(p[0] + q * 0.115, p[1] - q * h); g.lineTo(p[0] + q * 0.15, p[1]); g.closePath(); g.strokeStyle = S.ink(); g.lineWidth = S.lwAt(q) * 3; g.stroke(); g.fillStyle = S.col('#cf7a52', 'W'); g.fill(); g.fillStyle = S.col('#8f4a30', 'W', 0.8); g.beginPath(); g.moveTo(p[0] + q * 0.04, p[1]); g.lineTo(p[0] + q * 0.03, p[1] - q * h); g.lineTo(p[0] + q * 0.115, p[1] - q * h); g.lineTo(p[0] + q * 0.15, p[1]); g.closePath(); g.fill(); g.fillStyle = S.col('#cf7a52', 'W'); g.strokeStyle = S.ink(); g.lineWidth = S.lwAt(q) * 1.3; g.beginPath(); g.roundRect(p[0] - q * 0.145, p[1] - q * (h + 0.04), q * 0.29, q * 0.09, q * 0.03); g.fill(); g.stroke(); } }
  const roofF = (S, K, a, b, al, bl, pal, seed) => K.slope([a, EY, FZ - OV], [a + 1, EY, FZ - OV], [a, RD, FZ + 4], 'roofW', [[a, EY, FZ - OV], [b, EY, FZ - OV], [bl, RD, FZ + 4], [al, RD, FZ + 4]], { pal, seed, ch: 0.25, bw: 0.24, clean: 1 });
  const gutterPipe = (S, pl, a, y0, y1) => S.pipe(pl, a, y0, y1, { c: '#ece9df' });

  // -------------------------------------------------------------------------------- the neighbours: brick end house, then the cream one joined on
  function terrace(S, K, fr, sd, dusk) { const { mass, trim, win, door, ridge, col, shadeOn, fill, rect, P, stroke, ink } = S, f = fr(FZ);
    const soldier = (a, w, y) => { trim(rect(f, a - 0.12, y, w + 0.24, 0.24, 0.02), '#b0553a', 'W', 0.8); for (let x = a - 0.04; x < a + w + 0.1; x += 0.11) stroke([f(x, y, 0.02), f(x, y + 0.24, 0.02)], ink(0.4), S.lwAt(P(f(a, y))[2]) * 0.6); };
    // the brick one at the end of the row
    mass([{ pl: f, pts: [[-18.6, 0], [-12.6, 0], [-12.6, EH], [-18.6, EH]], mat: 'brick', pal: RB, m: '#c9ab90', seed: 31, ch: 0.1, bw: 0.3 }, roofF(S, K, -18.6 - OV, -12.6, -15.4, -12.6, GREYT, 32)], { lw: 2.6 });
    ridge([-15.4, RD + 0.04, FZ + 4], [-12.6, RD + 0.04, FZ + 4], { seed: 33, h: 0.13 }); ridge([-18.6 - OV, EY + 0.05, FZ - OV], [-15.4, RD + 0.04, FZ + 4], { seed: 34, h: 0.13 }); eaves(S, -18.6 - OV, -12.6, '#2b2d33', '#23252a');
    soldier(-17.8, 1.8, 2.23); soldier(-17.6, 1.4, 4.53); soldier(-15, 1, 4.53); win(f, -17.8, 0.95, 1.8, 1.2, { cols: 3, trans: 0.68, lit: 1 }); win(f, -17.6, 3.35, 1.4, 1.1, { trans: 0.65 }); win(f, -15, 3.35, 1, 1.1, { cols: 1, trans: 0.65, lit: 1 }); door(f, -14.6, 0.95, 2.05, { c: '#2f5d49', glass: 1, frame: '#f1efe6' }); trim(rect(f, -15.0, 2.3, 1.75, 0.16, 0.5), '#e9e6dc', 'W', 1.2);
    S.pipe(f, -12.75, 0, EY - 0.2, { c: '#2b2d33' });
    // the cream one between them, its own flat porch and plain door
    mass([{ pl: f, pts: [[-12.6, 0], [X0, 0], [X0, EH], [-12.6, EH]], mat: 'render', c: '#ecdcbc', seed: 41 }, roofF(S, K, -12.6, X0, -12.6, X0, GREYT, 42)], { lw: 2.6 });
    ridge([-12.6, RD + 0.04, FZ + 4], [X0, RD + 0.04, FZ + 4], { seed: 43, h: 0.13 }); eaves(S, -12.6, X0); shadeOn(f, [[-12.6, 0], [X0, 0], [X0, 0.3], [-12.6, 0.3]], 0.28);
    win(f, -11.6, 0.9, 2, 1.25, { cols: 3, trans: 0.68, lit: 0 }); win(f, -11.3, 3.3, 1.5, 1.15, { trans: 0.66, lit: 1 }); win(f, -8.6, 3.3, 1.2, 1.15, { trans: 0.66, lit: 0 }); win(f, -8.75, 1.2, 0.75, 0.95, { cols: 1, trans: 0.66 }); door(f, -7.75, 0.92, 2.05, { c: '#7a2f36', glass: 1, frame: '#f6f5ef' });
    canopy(S, fr, sd, -12.4, -6.95, 0.62); S.pipe(f, X0 - 0.18, 0, EY - 0.2, { c: '#ece9df' });
    stack(S, -12.6, 45, { pal: ['#96523b', '#a55f46', '#874733'] });
    // a telly aerial on their stack
    { const a = [-12.45, 9.5, FZ + 4], b = [-12.45, 11.0, FZ + 4], lw = S.lwAt(P(a)[2]); stroke([a, b], ink(), lw * 2); stroke([[-13.2, 10.85, FZ + 4], [-11.8, 10.85, FZ + 4]], ink(), lw * 1.5); for (let i = 0; i < 6; i++) stroke([[-13.1 + i * 0.24, 10.85 - 0.22, FZ + 4], [-13.1 + i * 0.24, 10.85 + 0.22, FZ + 4]], ink(), lw * 1.2); } }

  // the flat felted porch roof that runs along the front on white brackets
  function canopy(S, fr, sd, a, b, D) { const { mass, trim, plane, col, shadeOn, fill, ink, stroke, P } = S, y = 2.3, h = 0.24, f = fr(FZ), z = FZ - D, lw = S.lwAt(P([b, y, z])[2]);
    fill([f(a, y - 0.62), f(b, y - 0.62), f(b, y), f(a, y)], S.css(S.mood.shadow, 0.34));
    const e = plane([b, 0, z], [b, 0, FZ], [b, 1, z], 'S'), top = plane([a, y + h, z], [b, y + h, z], [a, y + h, FZ], 'roofW'), fx = plane([a, 0, z], [b, 0, z], [a, 1, z], 'W');
    const F = [{ pl: e, pts: [[0, y], [D, y], [D, y + h], [0, y + h]], mat: 'flat', c: '#f3f1e9' }, { pl: fx, pts: [[0, y], [b - a, y], [b - a, y + h], [0, y + h]], mat: 'flat', c: '#f9f8f2' }]; if (S.cam.h > y + h) F.push({ pl: top, pts: [[0, 0], [b - a, 0], [b - a, D], [0, D]], mat: 'flat', c: '#6e747d' }); mass(F, { lw: 2.3 });
    stroke([[a, y + h - 0.07, z], [b, y + h - 0.07, z]], ink(0.55), lw * 0.9); }

  // -------------------------------------------------------------------------------- LEWIS'S
  function house(S, K, fr, sd, dusk) {
    const { col, ink, raw, P, plane, on, rect, fill, stroke, path, trim, mass, win, pipe, ridge, shadeOn, hedge, g, css } = S, { slope } = K, f = fr(FZ), e = plane([X1, 0, FZ], [X1, 0, FZ + 1], [X1, 1, FZ], 'S'), ax = X1 + OV - 3.5, WH = dusk ? [250, 272, 242] : '#fdfcf8', WE = dusk ? [250, 278, 226] : '#f4f2ec';
    mass([{ pl: e, pts: [[0, 0], [8, 0], [8, EH], [0, EH]], mat: 'render', c: WE, seed: 52 }, { pl: f, pts: [[X0, 0], [X1, 0], [X1, EH], [X0, EH]], mat: 'render', c: WH, seed: 51 },
      slope([X1 + OV, EY, FZ - OV], [X1 + OV, EY, FZ + 1], [ax, RD, FZ - OV], 'roofS', [[X1 + OV, EY, FZ - OV], [X1 + OV, EY, FZ + 8 + OV], [ax, RD, FZ + 4]], { pal: BROWN, seed: 53, ch: 0.25, bw: 0.24, clean: 1 }), roofF(S, K, X0, X1 + OV, X0, ax, BROWN, 54)]);
    ridge([X0, RD + 0.05, FZ + 4], [ax, RD + 0.05, FZ + 4], { seed: 55, h: 0.15 }); ridge([X1 + OV, EY + 0.06, FZ - OV], [ax, RD + 0.05, FZ + 4], { seed: 56, h: 0.15 });
    // eaves right round the corner, a painted plinth, the shade under them
    shadeOn(e, [[0, EY - 0.62], [8, EY - 0.62], [8, EY - 0.16], [0, EY - 0.16]], 0.34); { const x = X1 + OV; trim([[x, EY - 0.2, FZ - OV], [x, EY - 0.2, FZ + 8 + OV], [x, EY + 0.02, FZ + 8 + OV], [x, EY + 0.02, FZ - OV]], '#f7f5ee', 'S', 1.3); trim([[x + 0.1, EY - 0.09, FZ - OV - 0.1], [x + 0.1, EY - 0.09, FZ + 8 + OV], [x + 0.1, EY + 0.03, FZ + 8 + OV], [x + 0.1, EY + 0.03, FZ - OV - 0.1]], '#eceae2', 'S', 1.2); } eaves(S, X0, X1 + OV);
    fill(rect(f, X0, 0, X1 - X0, 0.34), col('#4a4d55', 'W')); stroke([f(X0, 0.34), f(X1, 0.34)], ink(0.8), S.lwAt(P(f(0, 0))[2])); fill(rect(e, 0, 0, 8, 0.34), col('#4a4d55', 'S')); stroke([e(0, 0.34), e(8, 0.34)], ink(0.8), S.lwAt(P(f(0, 0))[2]));
    { const a = 0.07, q = [[X0 - a, EY + 0.05, FZ - OV], [X0 + a, EY + 0.05, FZ - OV], [X0 + a, RD + 0.04, FZ + 4], [X0 - a, RD + 0.04, FZ + 4]]; trim(q, '#b9a493', 'roofW', 1.1); }      // (the mortar joint where his roof meets next door's)
    stack(S, X0, 58);
    // windows: three panes to the living room, the little hall window, three bedrooms
    win(f, -5.6, 0.95, 2.2, 1.22, { cols: 3, trans: 0.68, lit: 1, who: 0, open: [2] }); win(f, -1.05, 1.2, 0.85, 0.95, { cols: 1, trans: 0.66, lit: 1 });
    win(f, -5.2, 3.3, 1.6, 1.15, { trans: 0.66, lit: 1, open: [0] }); win(f, -1.75, 3.3, 1.45, 1.15, { trans: 0.66, lit: 0 }); win(f, 2.5, 3.3, 1.05, 1.15, { cols: 1, trans: 0.66, lit: 1, who: 1 }); win(e, 3.0, 3.35, 0.75, 1.0, { cols: 1, trans: 0.6, lit: 1, sill: 0 });
    pipe(f, X1 - 0.17, 0, EY - 0.2, { c: '#ece9df' }); pipe(f, 0.35, 2.55, EY - 0.2, { c: '#ece9df' });
    // the front door: white, panelled, its fanlight, a brass knocker and letter box, the stone step
    { const c = 2.1, w = 0.95, h = 1.98, lw = S.lwAt(P(f(c, 1))[2]); trim(rect(f, c - w / 2 - 0.16, 0.1, w + 0.32, h + 0.18, 0.03), '#d9d5c9', 'W', 1.7); trim(rect(f, c - w / 2, 0.14, w, h, 0.04), '#ffffff', 'W', 1.5);
      const arch = []; for (let i = 0; i <= 14; i++) { const t = Math.PI * i / 14; arch.push(f(c + Math.cos(t) * 0.36, 1.63 + Math.sin(t) * 0.32, 0.045)); } path(arch); g.fillStyle = dusk ? raw('#ffd070') : col('#5d86a6', 'W'); g.fill(); g.strokeStyle = ink(); g.lineWidth = lw * 1.2; g.stroke(); for (const t of [45, 90, 135]) stroke([f(c, 1.63, 0.05), f(c + Math.cos(t * Math.PI / 180) * 0.36, 1.63 + Math.sin(t * Math.PI / 180) * 0.32, 0.05)], ink(0.8), lw * 0.9);
      for (const x of [c - 0.36, c + 0.05]) for (const [y, hh] of [[0.26, 0.52], [0.96, 0.54]]) { path(rect(f, x, y, 0.31, hh, 0.045)); g.fillStyle = col('#ebe8df', 'W'); g.fill(); g.strokeStyle = ink(0.7); g.lineWidth = lw * 0.9; g.stroke(); stroke([f(x + 0.03, y + 0.03, 0.05), f(x + 0.28, y + 0.03, 0.05)], raw('#ffffff', dusk ? 0.3 : 0.9), lw * 1.2); }
      trim(rect(f, c - 0.14, 0.82, 0.28, 0.08, 0.06), '#e8c25a', 'W', 0.9); const k = P(f(c + 0.4, 0.98, 0.07)); g.fillStyle = col('#e8c25a', 'W'); g.strokeStyle = ink(); g.lineWidth = lw; g.beginPath(); g.arc(k[0], k[1], k[2] * 0.045, 0, 7); g.fill(); g.stroke();
      // step and mat
      mass([{ pl: plane([c - 0.85, 0, FZ - 0.5], [c + 1, 0, FZ - 0.5], [c - 0.85, 1, FZ - 0.5], 'W'), pts: [[0, 0], [1.7, 0], [1.7, 0.14], [0, 0.14]], mat: 'flat', c: '#c9c3b5' }, { pl: plane([c - 0.85, 0.14, FZ - 0.5], [c + 1, 0.14, FZ - 0.5], [c - 0.85, 0.14, FZ], 'roofW'), pts: [[0, 0], [1.7, 0], [1.7, 0.5], [0, 0.5]], mat: 'flat', c: '#dcd7ca' }], { lw: 2 }); fill([[c - 0.45, 0.145, FZ - 0.42], [c + 0.45, 0.145, FZ - 0.42], [c + 0.45, 0.145, FZ - 0.08], [c - 0.45, 0.145, FZ - 0.08]], col('#6b4a30', 'ground')); }
    // the porch roof along the front, its brackets, the lantern, the meter box, an alarm box and the dish
    for (const x of [-5.95, -2.4, 0.75, 3.3]) { const a = [x, 1.62, FZ], b = [x, 2.3, FZ - 0.62], lw = S.lwAt(P(a)[2]); stroke([a, [x, 2.3, FZ]], ink(), lw * 4.6); stroke([a, b], ink(), lw * 4.6); stroke([a, [x, 2.3, FZ]], col('#f7f5ee', 'W'), lw * 2.4); stroke([a, b], col('#f7f5ee', 'W'), lw * 2.4); }
    canopy(S, fr, sd, -6.25, 3.55, 0.75); trim(rect(f, -6.3, 0.55, 0.45, 0.62, 0.08), '#efe4c4', 'W', 1.3); stroke([f(-6.22, 0.86, 0.09), f(-5.93, 0.86, 0.09)], ink(0.5), S.lwAt(P(f(-6, 1))[2]) * 0.8);
    { const p = P(f(2.8, 1.8, 0.14)), s = p[2]; g.fillStyle = ink(); g.beginPath(); g.roundRect(p[0] - s * 0.1, p[1] - s * 0.17, s * 0.2, s * 0.32, s * 0.03); g.fill(); g.fillStyle = dusk ? raw('#fff0b8') : col('#f5e6b8', 'W'); g.fillRect(p[0] - s * 0.06, p[1] - s * 0.11, s * 0.12, s * 0.2); if (dusk) { S.glow(f(2.8, 1.8, 0.2), 2.1, '#ffcf70', 0.75); S.pool(2.0, FZ - 1.2, 2.6, 1.5, '#ffb95a', 0.5); } }
    trim(rect(f, 0.95, 4.0, 0.34, 0.42, 0.08), '#2f6fd0', 'W', 1.2); fill(rect(f, 1.0, 4.18, 0.24, 0.09, 0.09), raw('#ffffff', dusk ? 0.6 : 0.95));
    { const p = P(f(-2.75, 3.95, 0.35)), s = p[2]; stroke([f(-2.75, 3.65, 0), f(-2.75, 3.85, 0.3)], ink(), S.lwAt(s) * 3); g.save(); g.translate(p[0], p[1]); g.rotate(-0.5); g.fillStyle = col('#d7dbe0', 'W'); g.strokeStyle = ink(); g.lineWidth = S.lwAt(s) * 1.6; g.beginPath(); g.ellipse(0, 0, s * 0.23, s * 0.3, 0, 0, 7); g.fill(); g.stroke(); g.strokeStyle = col('#8f98a2', 'W'); g.lineWidth = S.lwAt(s); g.beginPath(); g.ellipse(0, 0, s * 0.15, s * 0.21, 0, 0, 7); g.stroke(); g.strokeStyle = ink(); g.lineWidth = S.lwAt(s) * 1.8; g.beginPath(); g.moveTo(0, s * 0.26); g.lineTo(-s * 0.2, s * 0.03); g.stroke(); g.restore(); }
    // two hanging baskets under the porch either side of the door
    for (const [x, sdn] of [[1.02, 5], [3.2, 9]]) { const z = FZ - 0.4, p = P([x, 1.72, z]), q = p[2], lw = S.lwAt(q); for (const d of [-0.18, 0, 0.18]) stroke([[x, 2.3, z], [x + d, 1.78, z]], ink(), lw * 0.9); g.beginPath(); g.moveTo(p[0] - q * 0.22, p[1]); g.quadraticCurveTo(p[0] - q * 0.18, p[1] + q * 0.23, p[0], p[1] + q * 0.24); g.quadraticCurveTo(p[0] + q * 0.18, p[1] + q * 0.23, p[0] + q * 0.22, p[1]); g.closePath(); g.strokeStyle = ink(); g.lineWidth = lw * 2.4; g.stroke(); g.fillStyle = col('#8a5a34', 'W'); g.fill(); S.foliage([[-0.15, 0.0, 0.12], [0.15, 0.0, 0.12], [0, 0.05, 0.13], [-0.1, -0.12, 0.12], [0.1, -0.12, 0.12], [-0.2, 0.1, 0.07], [0.19, 0.11, 0.075]].map(l => [p[0] + l[0] * q, p[1] + l[1] * q, l[2] * q]), S.PAL.GREEN, { seed: sdn, lk: lw * 0.7 / S.U, leaf: 8, n: 8 });
      const r = S.rng(sdn + 40), fc = ['#ff5f9e', '#ffffff', '#e33a4a', '#c06be0']; for (let i = 0; i < 13; i++) { const a = r() * 6.28, d = Math.sqrt(r()) * 0.22, X = p[0] + Math.cos(a) * d * q, Y = p[1] + (Math.sin(a) * d * 0.8 - 0.03) * q; g.beginPath(); g.arc(X, Y, q * 0.042, 0, 7); g.strokeStyle = ink(0.75); g.lineWidth = lw * 0.8; g.stroke(); g.fillStyle = col(fc[i % 4], 'leaf'); g.fill(); g.fillStyle = col('#ffe07a', 'leaf'); g.beginPath(); g.arc(X, Y, q * 0.014, 0, 7); g.fill(); } } }

  // -------------------------------------------------------------------------------- the right of it, all joined up: the tall old fence across the back, the shed, its gate, the bungalow
  function nextdoor(S, K, dusk, { LX, SX, HX, BX, DE, GZ, BZ, XR }, back) {
    const { col, ink, raw, P, plane, rect, fill, stroke, trim, mass, shadeOn, win, tree, hedge, css, lerp, ridge } = S, { slope } = K, r = S.rng(77), lwOf = (p) => S.lwAt(P(p)[2]);
    S.haze = 0.08; hedge(4.6, 8.2, 25.2, 2.1, { seed: 81, pal: 'GREEN', loose: 1 }); if (XR > 8.4) hedge(8.0, 10.4, 24.8, 2.5, { seed: 82, pal: 'DARKG', loose: 1 });
    // the fence: weathered grey-brown boards on a gravel board, from his wall to behind the shed
    { const z = 23.6, f = plane([0, 0, z], [1, 0, z], [0, 1, z], 'W'), a = X1, b = SX + 0.6, h = 1.86, lw = lwOf(f(6, 1)); mass([{ pl: f, pts: [[a, 0], [b, 0], [b, h], [a, h]], mat: 'flat', c: '#8d7a62' }], { lw: 2.3 }); for (let x = a; x < b; x += 0.14) { fill(rect(f, x, 0.2, 0.14, h - 0.2), col(['#87745c', '#988670', '#7b6a55', '#917d63'][Math.floor(r() * 4)], 'W')); stroke([f(x, 0.2), f(x, h)], ink(0.5), lw * 0.7); } trim(rect(f, a, 0, b - a, 0.2, 0.02), '#a8a294', 'W', 1); trim(rect(f, a, h, b - a, 0.08, 0.03), '#a4927a', 'W', 1.1); }
    if (XR < SX) { S.haze = 0; return; }
    // the bungalow: white walls on a black base line, a hipped brown roof with redder ridge tiles, a chimney and its aerial
    S.haze = 0.17; const E = 2.42, ov = 0.38, RY = 4.5, hd = 2.95, X2 = 24, f = plane([BX, 0, BZ], [BX + 1, 0, BZ], [BX, 1, BZ], 'W'), e = plane([BX, 0, BZ + 7], [BX, 0, BZ + 6], [BX, 1, BZ + 7], 'E'), k = (RY - E) / hd, ey = E - ov * k, A = [BX - ov, ey, BZ - ov], B = [X2 + ov, ey, BZ - ov], T1 = [BX + hd, RY, BZ + hd], T2 = [X2 - hd, RY, BZ + hd], pal = ['#86695a', '#947766', '#7a5f50', '#9e8271', '#6f5547'], WL = '#eeede8', L = lwOf(f(2, 1));
    mass([{ pl: e, pts: [[0, 0], [7, 0], [7, E], [0, E]], mat: 'render', c: WL, seed: 92 }, { pl: f, pts: [[0, 0], [X2 - BX, 0], [X2 - BX, E], [0, E]], mat: 'render', c: WL, seed: 91 },
      slope([BX - ov, ey, BZ + 7 + ov], [BX - ov, ey, BZ + 6 + ov], [BX + hd, RY, BZ + 7 + ov], 'roofS', [[BX - ov, ey, BZ + 7 + ov], A, T1], { pal, seed: 93, ch: 0.25, bw: 0.24, clean: 1 }), slope(A, [A[0] + 1, ey, A[2]], [A[0], RY, BZ + hd], 'roofW', [A, B, T2, T1], { pal, seed: 94, ch: 0.25, bw: 0.24, clean: 1 })], { lw: 2.6 });
    ridge(T1, T2, { seed: 95, h: 0.13 }); ridge(A, T1, { seed: 96, h: 0.15 });
    shadeOn(f, [[0, ey - 0.42], [X2 - BX, ey - 0.42], [X2 - BX, E], [0, E]], 0.34); trim([[A[0], ey - 0.14, A[2]], [B[0], ey - 0.14, A[2]], [B[0], ey + 0.02, A[2]], [A[0], ey + 0.02, A[2]]], '#4b3d35', 'W', 1.2); trim([[A[0], ey - 0.14, BZ + 7], [A[0], ey - 0.14, A[2]], [A[0], ey + 0.02, A[2]], [A[0], ey + 0.02, BZ + 7]], '#4b3d35', 'E', 1.2);
    for (const [pl, w] of [[f, X2 - BX], [e, 7]]) { fill(rect(pl, 0, 0, w, 0.24, 0.01), col('#24262c', pl.face)); }
    { const x = BX + 3.1, z = BZ + hd - 0.3, c = plane([x, 0, z], [x + 0.75, 0, z], [x, 1, z], 'W'), s = plane([x, 0, z + 0.7], [x, 0, z], [x, 1, z + 0.7], 'E'), bk = { mat: 'brick', pal: ['#a4573d', '#b56549', '#964c35'], m: '#c9ab90', ch: 0.09, bw: 0.26 }, y0 = RY - 0.22; mass([{ pl: s, pts: [[0, y0], [0.7, y0], [0.7, 5.45], [0, 5.45]], ...bk }, { pl: c, pts: [[0, y0], [0.75, y0], [0.75, 5.45], [0, 5.45]], ...bk }], { lw: 2.3 }); trim(rect(c, -0.07, 5.36, 0.89, 0.16, 0.05), '#a9634a', 'W', 1.3); trim([c(0.24, 5.52), c(0.5, 5.52), c(0.47, 5.88), c(0.27, 5.88)], '#b8644a', 'W', 1.2);
      const mx = x - 0.12, my = 6.75; stroke([[mx, y0, z], [mx, my, z]], ink(), L * 1.8); stroke([[mx - 0.55, my - 0.12, z], [mx + 0.6, my - 0.12, z]], ink(), L * 1.5); for (let i = 0; i < 6; i++) stroke([[mx - 0.5 + i * 0.2, my - 0.3, z], [mx - 0.5 + i * 0.2, my + 0.06, z]], ink(), L * 1.1); }
    win(f, 1.55, 1.0, 0.85, 1.0, { cols: 1, trans: 0.66, lit: 1 }); win(f, 4.3, 0.95, 1.6, 1.05, { trans: 0.66, lit: 1 }); win(f, 9.2, 0.95, 1.6, 1.05, { trans: 0.66, lit: 0 });
    trim(rect(f, 6.7, 0.1, 0.92, 1.95, 0.03), '#ffffff', 'W', 1.5); trim(rect(f, 6.86, 1.1, 0.6, 0.75, 0.04), dusk ? '#ffd070' : '#7f9fb8', 'W', 1); trim(rect(f, 0.62, 1.82, 0.24, 0.2, 0.06), '#e8ecf2', 'W', 1); fill(rect(f, 0.65, 1.92, 0.18, 0.07, 0.07), col('#2f5fc0', 'W'));
    for (const [x, sdn] of [[3.05, 5], [3.95, 9], [8.3, 11]]) { const z = BZ - 0.16, b = f(x, 1.42, 0.16), p = P(b), q = p[2], g = S.g; stroke([f(x, 1.92, 0), f(x, 1.92, 0.2)], ink(), L * 1.8); for (const d of [-0.15, 0.15]) stroke([f(x, 1.9, 0.16), f(x + d, 1.46, 0.16)], ink(), L * 0.8); g.beginPath(); g.arc(p[0], p[1] - q * 0.02, q * 0.17, 0, Math.PI); g.closePath(); g.fillStyle = col('#7a5638', 'W'); g.fill(); g.strokeStyle = ink(); g.lineWidth = L * 1.3; g.stroke(); hedge(BX + x - 0.2, BX + x + 0.2, z, 0.3, { y: 1.42, seed: sdn, r: 0.42, nosh: 1, loose: 1, leaf: 7, flowers: 30, fc: ['#e8734a', '#ffd84f', '#ffffff'] }); }
    // far side of their drive: a bit of lawn and a clipped hedge to the corner
    if (XR > DE) hedge(DE + 0.3, XR + 1, BZ - 1.2, 1.1, { seed: 88, pal: 'DARKG' });
    // the plank gate, hung on white strap hinges, shed on one side and bungalow on the other
    S.haze = 0.03; { const g0 = plane([HX, 0, GZ], [HX + 1, 0, GZ], [HX, 1, GZ], 'W'), w = BX - HX, h = 1.92, lw = lwOf(g0(0.5, 1)); mass([{ pl: g0, pts: [[0, 0.05], [w, 0.05], [w, h], [0, h]], mat: 'flat', c: '#a2523c' }], { lw: 2.4 }); for (let x = 0; x < w; x += 0.125) { fill(rect(g0, x, 0.06, Math.min(0.125, w - x), h - 0.07), col(['#a85842', '#984a35', '#b36650'][Math.floor(r() * 3)], 'W')); stroke([g0(x, 0.06), g0(x, h)], ink(0.55), lw * 0.7); } for (const y of [0.24, 0.98, 1.72]) trim([g0(0.02, y, 0.04), g0(0.56, y + 0.025, 0.04), g0(0.56, y + 0.055, 0.04), g0(0.02, y + 0.09, 0.04)], [262, 260, 252], 'W', 0.9); }
    // the shed: orange-brown shiplap, a nearly flat felt roof a little higher at the gate
    { const w = HX - SX, f = plane([SX, 0, GZ], [SX + 1, 0, GZ], [SX, 1, GZ], 'W'), h0 = 1.92, h1 = 2.1, lw = lwOf(f(1, 1)), Y = (x) => lerp(h0, h1, x / w); if (S.cam.pitch) trim([f(-0.1, h0 + 0.1, 0.12), f(w + 0.06, h1 + 0.1, 0.12), f(w + 0.06, h1 + 0.1, -2.4), f(-0.1, h0 + 0.1, -2.4)], '#6f7d63', 'roofW', 1.4); mass([{ pl: f, pts: [[0, 0.04], [w, 0.04], [w, h1], [0, h0]], mat: 'flat', c: '#bb6c40' }], { lw: 2.6 }); S.clipTo([f(0, 0.04), f(w, 0.04), f(w, h1), f(0, h0)], () => { for (let y = 0.04; y < 2.15; y += 0.135) { fill(rect(f, 0, y, w, 0.135), col(['#bf7144', '#b1623a', '#c97c50'][Math.floor(r() * 3)], 'W')); stroke([f(0, y), f(w, y)], ink(0.6), lw * 0.85); stroke([f(0, y + 0.1), f(w, y + 0.1)], raw('#ffd0a0', dusk ? 0.1 : 0.22), lw * 0.7); } shadeOn(f, [[0, h0 - 0.22], [w, h1 - 0.22], [w, h1], [0, h0]], 0.34); }); trim(rect(f, 0, 0.04, 0.09, h0 - 0.06, 0.02), '#a85a34', 'W', 1); trim(rect(f, w - 0.09, 0.04, 0.09, h1 - 0.05, 0.02), '#a85a34', 'W', 1); trim([f(-0.1, h0 - 0.02, 0.12), f(w + 0.06, h1 - 0.02, 0.12), f(w + 0.06, h1 + 0.1, 0.12), f(-0.1, h0 + 0.1, 0.12)], '#8b9a7c', 'W', 1.5); }
    S.haze = 0; }

  // the lean-to on his side wall, the same white, a flat dark roof and one little window
  function leanto(S, K, dusk) { const { plane, mass, trim, rect, win, fill, col, shadeOn } = S, x = X1, w = 0.95, z = 20.1, D = 3.1, h = 2.35, f = plane([x, 0, z], [x + 1, 0, z], [x, 1, z], 'W'), e = plane([x + w, 0, z], [x + w, 0, z + 1], [x + w, 1, z], 'S');
    const top = [[x, h + 0.15, z - 0.12], [x + w + 0.12, h + 0.15, z - 0.12], [x + w + 0.12, h + 0.15, z + D], [x, h + 0.15, z + D]]; if (S.cam.pitch) trim(top, '#565a63', 'roofW', 1.4);
    mass([{ pl: e, pts: [[0, 0], [D, 0], [D, h], [0, h]], mat: 'render', c: '#f4f3ee', seed: 97 }, { pl: f, pts: [[0, 0], [w, 0], [w, h], [0, h]], mat: 'render', c: '#fbfaf5', seed: 98 }], { lw: 2.5 }); shadeOn(f, [[0, h - 0.3], [w, h - 0.3], [w, h], [0, h]], 0.34); shadeOn(e, [[0, h - 0.3], [D, h - 0.3], [D, h], [0, h]], 0.34); fill(rect(e, 0, 0, D, 0.3, 0.01), col('#4a4d55', 'S')); fill(rect(f, 0, 0, w, 0.3, 0.01), col('#4a4d55', 'W')); win(e, 1.1, 1.35, 0.6, 0.6, { cols: 1, lit: 1, sill: 0 });
    trim([[x + w + 0.12, h, z - 0.12], [x + w + 0.12, h, z + D], [x + w + 0.12, h + 0.15, z + D], [x + w + 0.12, h + 0.15, z - 0.12]], '#3b3e45', 'S', 1.5); trim([[x, h, z - 0.12], [x + w + 0.12, h, z - 0.12], [x + w + 0.12, h + 0.15, z - 0.12], [x, h + 0.15, z - 0.12]], '#4a4d55', 'W', 1.5); }

  // -------------------------------------------------------------------------------- the front gardens and the street
  function front(S, K, fr, sd, dusk, wide, { put, N, hi, edge }) {
    const { col, ink, raw, P, plane, on, rect, fill, stroke, path, trim, mass, text, gell, hedge, tree, css, lerp, g } = S;
    // red feather-edge boards between concrete posts, a gravel board under them and a diamond trellis on top
    const LAT = 1.1, red = ['#a5462f', '#b5523a', '#983d28', '#bd5e45'];
    const fence = (a, b, dim) => { const z = FE + 0.04, pl = fr(z), n = Math.max(1, Math.round((b - a) / 1.83)), st = (b - a) / n; for (let i = 0; i < n; i++) { const x0 = a + i * st, x1 = x0 + st; put((x0 + x1) / 2, z, () => { const r = S.rng(Math.round(x0 * 10) + 400), s = P(pl((x0 + x1) / 2, 0))[2], lw = S.lwAt(s); S.gpoly([[x0, z - 0.02], [x1, z - 0.02], [x1 + 0.2, z - 0.2], [x0 + 0.2, z - 0.2]], css(S.mood.shadow, 0.3));
      // the trellis: laths both ways, ink under each
      const L = []; for (let k = -2; k < 14; k++) { const u = x0 + k * 0.2; L.push([[u, 0.74], [u + 0.36, LAT]], [[u + 0.36, 0.74], [u, LAT]]); } S.clipTo(rect(pl, x0, 0.72, st, LAT - 0.7), () => { for (const q of L) stroke(q.map(p => pl(...p)), ink(), s * 0.03 + lw * 1.6); for (const q of L) stroke(q.map(p => pl(...p)), col('#c06a50', 'W'), s * 0.026); });
      mass([{ pl, pts: [[x0, 0.16], [x1, 0.16], [x1, 0.72], [x0, 0.72]], mat: 'flat', c: red[0] }], { lw: 2 }); for (let x = x0; x < x1 - 0.01; x += 0.125) { fill(rect(pl, x, 0.16, Math.min(0.125, x1 - x), 0.56), col(red[Math.floor(r() * 4)], 'W')); stroke([pl(x, 0.16), pl(x, 0.72)], ink(0.6), lw * 0.7); }
      trim(rect(pl, x0, 0, st, 0.17, 0.01), '#b7b2a6', 'W', 1.2); trim(rect(pl, x0, 0.69, st, 0.075, 0.02), '#c4684e', 'W', 1.1); trim(rect(pl, x0, LAT - 0.02, st, 0.075, 0.02), '#c4684e', 'W', 1.2);
      for (const x of i === n - 1 ? [x0, x1] : [x0]) { trim(rect(pl, x - 0.06, 0, 0.12, LAT + 0.1, 0.05), '#c6c1b5', 'W', 1.5); fill(rect(pl, x + 0.02, 0, 0.04, LAT + 0.1, 0.05), css(S.mood.shadow, 0.22)); trim(rect(pl, x - 0.08, LAT + 0.1, 0.16, 0.07, 0.06), '#d8d3c7', 'W', 1.3); } }); } };
    fence(X0, 1.5); fence(2.7, X1 + 0.32);
    // the little wrought-iron gate, ajar
    put(2.1, FE, () => { const pl = plane([1.58, 0, FE], [2.62, 0, FE], [1.58, 1, FE], 'W'), s = P(pl(0.5, 0.5))[2], bar = (q, w) => { stroke(q.map(p => pl(...p)), ink(), s * w); }; bar([[0, 0.12], [1.04, 0.12]], 0.05); bar([[0, 0.78], [1.04, 0.78]], 0.05); const arch = []; for (let i = 0; i <= 10; i++) arch.push([i / 10 * 1.04, 0.86 + Math.sin(i / 10 * Math.PI) * 0.26]); bar(arch, 0.05); for (let i = 0; i <= 8; i++) { const x = i * 0.13; bar([[x, 0.05], [x, 0.86 + Math.sin(i / 8 * Math.PI) * 0.26]], i % 8 ? 0.028 : 0.055); } for (const x of [0.33, 0.71]) { const c = P(pl(x, 0.45)); g.strokeStyle = ink(); g.lineWidth = s * 0.026; g.beginPath(); g.arc(c[0], c[1], s * 0.09, 0, 7); g.stroke(); } });
    // next door: a low brick wall with a coping, a white picket fence past it
    { const z = FE + 0.04, pl = fr(z); put(-9.6, z + 0.1, () => { S.haze = 0.12; mass([{ pl, pts: [[-12.6, 0], [X0 - 1.1, 0], [X0 - 1.1, 0.62], [-12.6, 0.62]], mat: 'brick', pal: RB, m: '#cdb79c', ch: 0.085, bw: 0.24, seed: 91 }], { lw: 2 }); trim(rect(pl, -12.65, 0.62, 6.0 - 1.0 + 0.05, 0.1, 0.05), '#d8d3c7', 'W', 1.4); S.haze = 0; });
      for (let i = 0; i < 6; i++) { const a = -18.6 + i, b = a + 1; put(a + 0.5, z + 0.1, () => { S.haze = 0.15; for (const y of [0.3, 0.68]) trim(rect(pl, a, y, 1, 0.07), '#e9e7de', 'W', 1); for (let x = a; x < b - 0.05; x += 0.2) trim([pl(x, 0.05, 0.03), pl(x + 0.11, 0.05, 0.03), pl(x + 0.11, 0.86, 0.03), pl(x + 0.055, 0.96, 0.03), pl(x, 0.86, 0.03)], '#f6f4ec', 'W', 1); S.haze = 0; }); } }
    // shrubs, the round bush under the window, pots by the step, a gnome with a rod
    put(-5.6, 16.4, () => hedge(-6.35, -5.0, 16.4, 1.05, { seed: 12, r: 0.42, loose: 1, pal: 'DARKG' })); put(-3, 15.9, () => hedge(-3.9, -2.2, 16.3, 0.62, { seed: 13, r: 0.4, loose: 1, flowers: 9, fc: ['#ffd84f', '#ff8a3d', '#ffffff'] })); put(-0.6, 16, () => hedge(-1.6, 0.6, 16.3, 0.55, { seed: 14, r: 0.42, loose: 1, pal: 'LIME', flowers: 11, fc: ['#ff6fae', '#ffffff', '#b06be0'] })); put(3.9, 16.4, () => hedge(3.05, 4.3, 16.5, 0.8, { seed: 15, r: 0.4, loose: 1, flowers: 8, fc: ['#e33a4a', '#ff8fa3'] }));
    put(-9.5, 16, () => { S.haze = 0.14; hedge(-11.8, -9.2, 16.4, 0.8, { seed: 16, r: 0.4, loose: 1, pal: 'RED' }); S.haze = 0; }); put(-16, 16, () => { S.haze = 0.17; hedge(-17.8, -15.4, 16.2, 0.95, { seed: 17, r: 0.4, loose: 1 }); S.haze = 0; });
    const gnome = (x, z) => { const p = P([x, 0, z]), s = p[2] * 1.0, lw = S.lwAt(p[2]), X = p[0], Y = p[1], sh = (fn, c) => { g.beginPath(); fn(); g.closePath(); g.strokeStyle = ink(); g.lineWidth = lw * 2.4; g.stroke(); g.fillStyle = col(c, 'W'); g.fill(); }; S.shadow(x, z, 0.16, 0.08, 0.5); g.strokeStyle = ink(); g.lineWidth = lw * 1.6; g.beginPath(); g.moveTo(X + s * 0.12, Y - s * 0.2); g.quadraticCurveTo(X + s * 0.3, Y - s * 0.62, X + s * 0.46, Y - s * 0.56); g.stroke(); g.lineWidth = lw * 0.6; g.beginPath(); g.moveTo(X + s * 0.46, Y - s * 0.56); g.lineTo(X + s * 0.46, Y - s * 0.1); g.stroke();
      sh(() => { g.moveTo(X - s * 0.13, Y); g.lineTo(X - s * 0.11, Y - s * 0.24); g.lineTo(X + s * 0.11, Y - s * 0.24); g.lineTo(X + s * 0.13, Y); }, '#2f6fd0'); sh(() => g.arc(X, Y - s * 0.3, s * 0.1, 0, 7), '#f0b893'); sh(() => { g.moveTo(X - s * 0.1, Y - s * 0.3); g.quadraticCurveTo(X, Y - s * 0.02, X + s * 0.1, Y - s * 0.3); g.quadraticCurveTo(X, Y - s * 0.22, X - s * 0.1, Y - s * 0.3); }, '#f6f4ec'); sh(() => { g.moveTo(X - s * 0.12, Y - s * 0.34); g.quadraticCurveTo(X, Y - s * 0.4, X + s * 0.12, Y - s * 0.34); g.lineTo(X + s * 0.03, Y - s * 0.62); }, '#d8232a'); };
    put(-1.9, 14.6, () => gnome(-1.9, 14.6));
    for (const [x, c, sdn] of [[1.32, '#c9683f', 61], [2.95, '#c9683f', 62]]) put(x, 16.5, () => { const pl = plane([x - 0.2, 0, 16.5], [x + 0.2, 0, 16.5], [x - 0.2, 1, 16.5], 'W'); S.shadow(x, 16.5, 0.26, 0.14, 0.5); mass([{ pl, pts: [[0.06, 0], [0.34, 0], [0.4, 0.34], [0, 0.34]], mat: 'flat', c }], { lw: 2 }); trim(rect(pl, -0.03, 0.31, 0.46, 0.08, 0.02), '#d97a50', 'W', 1.2); hedge(x - 0.26, x + 0.26, 16.49, 0.42, { y: 0.36, seed: sdn, r: 0.4, nosh: 1, loose: 1, leaf: 9, flowers: 26, fc: ['#ffd84f', '#ffffff', '#ff8a3d'] }); });
    // the line between his lawn and next door: short concrete posts, a low board between them, a bush by the shed
    { const { LX, GZ } = N, n = 6, z0 = FE + 0.15, st = (GZ - 0.2 - z0) / n; for (let i = 0; i <= n; i++) { const z = z0 + i * st, h = 0.58 + (i % 2) * 0.04; put(LX, z, () => { if (i < n) { const pl = plane([LX, 0, z], [LX, 0, z + 1], [LX, 1, z], LX < S.cam.x ? 'S' : 'E'); trim(rect(pl, 0.05, 0, st - 0.05, 0.24), '#aaa79c', pl.face, 1.3); } const f = plane([LX - 0.07, 0, z], [LX + 0.07, 0, z], [LX - 0.07, 1, z], 'W'), sg = LX < S.cam.x ? 0.14 : 0, e = plane([LX - 0.07 + sg, 0, z], [LX - 0.07 + sg, 0, z + 0.14], [LX - 0.07 + sg, 1, z], 'S'); S.shadow(LX + 0.1, z + 0.05, 0.16, 0.07, 0.4); mass([{ pl: e, pts: [[0, 0], [0.14, 0], [0.14, h], [0, h]], mat: 'flat', c: '#a7a398' }, { pl: f, pts: [[0, 0], [0.14, 0], [0.14, h], [0.07, h + 0.05], [0, h]], mat: 'flat', c: '#cbc7bb' }], { lw: 1.9 }); }); }
      put(LX - 0.3, GZ - 0.9, () => hedge(LX - 0.32, LX + 0.16, GZ - 0.9, 0.95, { seed: 23, r: 0.42, loose: 1, pal: 'GREEN' })); }

    if (hi) return parked(S, dusk, wide, put, edge);
    // the street's furniture: a swan-neck lamp, a red pillar box down the road, a young street tree
    const lamp = (x, z, h) => put(x, z, () => { const s = P([x, 0, z])[2], w = 0.085, C = '#7d8790', lw = S.lwAt(s); S.shadow(x, z, 0.3, 0.16, 0.5); trim([[x - w * 1.5, 0, z], [x + w * 1.5, 0, z], [x + w * 1.4, 1.1, z], [x - w * 1.4, 1.1, z]], C, 'W', 1.6); trim([[x - w * 1.8, 1.08, z], [x + w * 1.8, 1.08, z], [x + w, 1.2, z], [x - w, 1.2, z]], C, 'W', 1.3);
      const c = [[x, 1.2, z], [x, h - 0.7, z]], n = []; for (let i = 0; i <= 10; i++) { const t = i / 10 * Math.PI * 0.56; n.push([x + 0.0, h - 0.7 + Math.sin(t) * 0.7, z - (1 - Math.cos(t)) * 0.95]); } const all = [...c, ...n]; stroke(all, ink(), s * 0.12 + lw * 2); stroke(all, col(C, 'W'), s * 0.12); stroke(c.map(q => [q[0] - 0.03, q[1], q[2]]), raw('#ffffff', dusk ? 0.15 : 0.45), s * 0.022);
      const e = n[n.length - 1], hd = [[x - 0.12, e[1] - 0.05, e[2] + 0.1], [x + 0.12, e[1] - 0.05, e[2] + 0.1], [x + 0.14, e[1] - 0.08, e[2] - 0.75], [x - 0.14, e[1] - 0.08, e[2] - 0.75]]; const pp = P([x, e[1] - 0.06, e[2] - 0.35]); g.save(); g.translate(pp[0], pp[1]); g.fillStyle = col('#8c96a0', 'W'); g.strokeStyle = ink(); g.lineWidth = lw * 2; const q0 = P(hd[0]), q1 = P(hd[2]), an = Math.atan2(q1[1] - q0[1], q1[0] - q0[0]), L = Math.max(s * 0.3, Math.hypot(q1[0] - q0[0], q1[1] - q0[1]) * 0.55); g.rotate(an); g.beginPath(); g.ellipse(0, 0, L, s * 0.12, 0, 0, 7); g.fill(); g.stroke(); g.fillStyle = dusk ? raw('#fff3cf') : col('#e4ecef', 'W'); g.beginPath(); g.ellipse(L * 0.08, (Math.cos(an) > 0 ? 1 : -1) * s * 0.05, L * 0.72, s * 0.06, 0, 0, 7); g.fill(); g.restore(); if (dusk) { S.glow([x, e[1] - 0.1, e[2] - 0.35], 2.6, '#ffe2a0', 0.8); S.pool(x, z - 1.4, 4.4, 3.2, '#ffd68a', 0.42); } });
    lamp(wide ? -9.6 : -8.4, KZ + 0.4, 5.6);
    put(-24, KZ + 0.9, () => { S.haze = 0.16; tree(-24, KZ + 0.9, 6.2, { seed: 31, w: 4.6, leaf: 18 }); S.haze = 0; });

    // the two cars at the kerb: Lewis's BMW, clean as a whistle, and Ian's old estate with his fishing gear
    { const bx = wide ? 1.0 : 4.3; put(bx, 9.35, () => LEWIS_CAR(S, bx, 9.35, 180, { lights: dusk })); }
    const ix = wide ? -3.55 : -1.1, iz = wide ? 9.35 : 9.35; put(ix, iz, () => ianCar(S, ix, iz, dusk));
    // Ian's tackle on the pavement by his feet
    const [tx, tz] = wide ? [8.75, 10.9] : [0.3, 7.7]; put(tx, tz, () => tackle(S, tx, tz)); }

  // -------------------------------------------------------------------------------- from higher up: lawns, a strip of slabs along the fence, the drive to the gate
  function drive(S, wide) { const { col, gpoly, gline, ink, css, unview: G, cam } = S, near = wide ? 5.6 : 3.2, x0 = 2.1 - cam.x, y = cam.yaw * Math.PI / 180, z0 = FE - cam.z, gx = x0 * Math.cos(y) - z0 * Math.sin(y), gd = x0 * Math.sin(y) + z0 * Math.cos(y), half = wide ? 7.6 : 3.2, sl = Math.tan(y), top = 1.9;
    gpoly([[-60, -40], [60, -40], [60, FE + 0.02], [-60, FE + 0.02]], col('#74a04a', 'ground')); HIGH.grass(S, 0.6, near, gd + 12, 5200, 91, (x, d) => G(x, d)[1] > FE);
    const E = [[near, -half, half], [gd * 0.62, -half * 0.96, half * 0.96], [gd - top + 0.35, gx - 2.3, gx + 2.3]], { edge } = HIGH.way(S, { E, cw: 0.44, ch: 0.22, pal: ['#a98760', '#bd9c74', '#9c7c58', '#c6a982', '#b08a6a', '#a58362'], bed: '#7a6148', joint: '#6b523b', course: '#8a6f58', shine: '#e6cfa6', kerb: '#bdb7aa' });
    // the slabs along the fence, dropped onto the drive's end
    const a = FE - top, r = S.rng(12); gpoly([[-60, a - 0.12], [60, a - 0.12], [60, a], [-60, a]], css(S.mood.shadow, 0.3)); gpoly([[-60, a], [60, a], [60, FE], [-60, FE]], col('#b9b4a9', 'ground')); for (let x = -30; x < 34; x += 0.9) for (let j = 0; j < 3; j++) { const b = a + 0.1 + j * 0.6; if (r() < 0.55) gpoly([[x, b], [x + 0.9, b], [x + 0.9, b + 0.6], [x, b + 0.6]], col(['#c4bfb4', '#aea99d', '#bdb8ac'][Math.floor(r() * 3)], 'ground', 0.8)); gline([[x + (j % 2) * 0.45, b], [x + (j % 2) * 0.45, b + 0.6]], col('#6f6a60', 'ground', 0.75), 0.02); }
    for (let j = 1; j < 3; j++) gline([[-60, a + 0.1 + j * 0.6], [60, a + 0.1 + j * 0.6]], col('#6f6a60', 'ground', 0.75), 0.022); gline([[-60, a + 0.1], [60, a + 0.1]], ink(0.5), 0.03); gline([[-60, a], [60, a]], ink(0.85), 0.04);
    return edge; }
  // what's either side of it: Lewis's BMW, Ian's old estate and his tackle, lights, bushes
  function parked(S, dusk, wide, put, edge) { const { unview: G, hedge } = S, at = (x, d, f) => { const p = G(x, d); put(p[0], p[1], () => f(...p)); }, ya = S.cam.yaw;
    const C = wide ? { bmw: [13.5, 28.5, 76], ian: [-13.1, 28.5, -68], box: [-10.4, 27] } : { bmw: [7.6, 33, 78], ian: [-6.9, 30, -58], box: [-4.7, 27] };
    at(C.bmw[0], C.bmw[1], (x, z) => LEWIS_CAR(S, x, z, C.bmw[2] - ya, { lights: dusk })); at(C.ian[0], C.ian[1], (x, z) => ianCar(S, x, z, dusk, C.ian[2] - ya)); at(...C.box, (x, z) => tackle(S, x, z));
    // the two dogs on the slabs outside the gate
    for (const [kind, x, dir, pose] of [['black', -0.9, 1, 'stand'], ['curly', 0.35, 1, 'sit']]) { const z = 11.35, p = S.P([x, 0, z]); put(x, z, () => { S.shadow(x, z, 0.3, 0.12, 0.6); DOGS[kind](S.g, { x: p[0], y: p[1], s: p[2] * 1.15, dir, pose, lw: S.lwAt(p[2]) * 0.8, ink: S.ink(), tint: (c) => S.col(c, 'W') }); }); }
    HIGH.lights(S, wide ? [18.5] : [14], edge, put, wide ? 0.5 : 0.35); { const p = G(0, 13); S.pool(...p, wide ? 12 : 5.4, 7, '#7f86d8', 0.14); } }

  // -------------------------------------------------------------------------------- Ian's car: older than some of the squad
  function ianCar(S, x, z, dusk, turn = 0) { const { P, col, ink, raw, fill, stroke, path, g, lerp, plane, text, css } = S, K = S.car('estate', x, z, turn, '#5f8d80', { plate: '' }), { Q, J } = K, s = P([x, 0.8, z - 0.9])[2], lw = S.lwAt(s);
    const run = (a, b, y0, y1) => { const o = []; for (let i = 0; i <= 8; i++) o.push(J(lerp(a, b, i / 8), typeof y0 === 'function' ? y0(i / 8) : y0, 1.004)); for (let i = 8; i >= 0; i--) o.push(J(lerp(a, b, i / 8), typeof y1 === 'function' ? y1(i / 8) : y1, 1.004)); return o; }, blot = (l, y, r, c, sdn, k = 0.6) => { const q = S.rng(sdn), pts = []; for (let i = 0; i < 11; i++) { const a = i / 11 * 6.283, d = r * (0.7 + q() * 0.55); pts.push(J(l + Math.cos(a) * d, y + Math.sin(a) * d * k, 1.006)); } path(pts); g.fillStyle = col(c, 'car'); g.fill(); return pts; };
    // a door off another car, primer on the wing, rust round the arches and sills
    { const q = run(1.36, 1.98, 0.35, 0.93); path(q); g.fillStyle = col('#c9b27c', 'car'); g.fill(); g.strokeStyle = ink(); g.lineWidth = lw * 1.2; g.stroke(); fill(run(1.36, 1.98, 0.35, 0.55), col('#a18a58', 'car')); stroke([J(1.66, 0.8, 1.01), J(1.88, 0.8, 1.01)], ink(), lw * 2.6); stroke([J(1.67, 0.81, 1.01), J(1.87, 0.81, 1.01)], col('#e7ebee', 'car'), lw * 1.1); }
    blot(4.12, 0.66, 0.2, '#a9afb2', 3, 0.75);
    for (const [l, y, r, n] of [[1.24, 0.52, 0.11, 4], [0.36, 0.5, 0.12, 5], [3.24, 0.5, 0.13, 6], [2.3, 0.42, 0.13, 7], [2.75, 0.4, 0.1, 8], [0.16, 0.74, 0.08, 9]]) { blot(l, y, r, '#8a4a24', n); blot(l + 0.01, y - 0.01, r * 0.55, '#b86a34', n + 20); }
    // a dent with a bright lip
    { const q = blot(2.62, 0.68, 0.17, '#456a60', 13, 0.7); stroke(q.slice(5, 11), css(S.rgb('#b9dcd0').map((v, i) => v * S.mood.mul.car[i]), 0.9), lw * 1.5); stroke(q.slice(0, 5), ink(0.6), lw); }
    // gaffer tape holding the front corner on
    for (const [a, b] of [[[4.2, 0.8], [4.5, 0.42]], [[4.18, 0.5], [4.52, 0.68]]]) { const p = J(...a, 1.01), q = J(...b, 1.01); stroke([p, q], ink(), s * 0.075 + lw * 1.4); stroke([p, q], col('#c4c9cf', 'W'), s * 0.075); }
    // the sticker on the back door
    { const o = J(0.42, 0.6, 1.012), pl = plane(o, J(1.2, 0.6, 1.012), J(0.42, 0.8, 1.012), 'W'); S.trim(S.rect(pl, 0, 0.0, 0.72, 0.2), '#f7d94a', 'W', 1); text(pl, 'GONE FISHING', 0.36, 0.065, 0.085, '900 $px Arial, sans-serif', ink(), { max: 0.62 }); }
    // the roof rack: rods running fore and aft with their reels, a landing net, a green bait box strapped down
    const ry = 1.56, bar = (l) => { stroke([Q(l, ry, -0.62), Q(l, ry, 0.62)], ink(), s * 0.05 + lw * 1.4); stroke([Q(l, ry, -0.62), Q(l, ry, 0.62)], col('#aab2ba', 'W'), s * 0.045); for (const w of [-0.6, 0.6]) stroke([Q(l, ry, w), Q(l, 1.4, w)], ink(), s * 0.05); };
    bar(0.75); bar(2.1);
    const box = (l0, l1, w0, w1, h, c, c2) => { const fp = plane(Q(l0, ry, w1), Q(l1, ry, w1), Q(l0, ry + 1, w1), 'W'), en = plane(Q(l1, ry, w1), Q(l1, ry, w0), Q(l1, ry + 1, w1), 'S'), w = l1 - l0; S.mass([{ pl: en, pts: [[0, 0.02], [w1 - w0, 0.02], [w1 - w0, h], [0, h]], mat: 'flat', c: c2 }, { pl: fp, pts: [[0, 0.02], [w, 0.02], [w, h], [0, h]], mat: 'flat', c }, { pl: plane(Q(l0, ry + h, w1), Q(l1, ry + h, w1), Q(l0, ry + h, w0), 'roofW'), pts: [[0, 0], [w, 0], [w, w1 - w0], [0, w1 - w0]], mat: 'flat', c }], { lw: 2.3 }); return fp; };
    { const fp = box(0.95, 1.75, -0.3, 0.3, 0.36, '#3f7d4d', '#2c5c38'); S.trim(S.rect(fp, -0.02, 0.28, 0.84, 0.07, 0.01), '#58a068', 'W', 1); for (const a of [0.2, 0.58]) stroke([fp(a, 0.02, 0.01), fp(a, 0.36, 0.01)], col('#e8a23c', 'W'), s * 0.045); text(fp, 'BAIT', 0.4, 0.09, 0.13, '900 $px Arial, sans-serif', '#f6f3e8', { max: 0.34, d: 0.02 }); }
    for (const [w, c, l0, l1, y] of [[0.5, '#2e7d8c', -0.75, 3.7, 0.07], [0.42, '#a5352f', -0.55, 3.95, 0.13], [0.56, '#22252b', -0.35, 3.5, 0.02]]) { const a = Q(l0, ry + y, w), b = Q(l1, ry + y + 0.1, w), m = Q(l0 + 1.1, ry + y + 0.02, w); stroke([a, b], ink(), s * 0.026 + lw * 1.5); stroke([a, b], col(c, 'W'), s * 0.026); stroke([a, m], ink(), s * 0.05 + lw * 1.3); stroke([a, m], col('#c79a63', 'W'), s * 0.048); for (const t of [0.4, 0.55, 0.7, 0.84, 0.95]) { const q = P([0, 1, 2].map(i => lerp(a[i], b[i], t))); g.strokeStyle = ink(); g.lineWidth = lw * 1.1; g.beginPath(); g.arc(q[0], q[1] + s * 0.03, s * 0.024, 0, 7); g.stroke(); }
      const r = P(Q(l0 + 0.82, ry + y - 0.05, w)); g.fillStyle = col('#c3cad1', 'W'); g.strokeStyle = ink(); g.lineWidth = lw * 1.5; g.beginPath(); g.ellipse(r[0], r[1], s * 0.075, s * 0.055, 0, 0, 7); g.fill(); g.stroke(); g.fillStyle = col('#e8d36a', 'W'); g.beginPath(); g.ellipse(r[0], r[1], s * 0.035, s * 0.028, 0, 0, 7); g.fill(); }
    // the landing net, hoop to the back
    { const c = P(Q(-0.35, ry + 0.34, 0.1)), rx = s * 0.3, r2 = s * 0.3; g.save(); g.beginPath(); g.ellipse(c[0], c[1], rx, r2, 0, 0, 7); g.clip(); g.strokeStyle = ink(0.75); g.lineWidth = lw * 0.8; for (let i = -7; i <= 7; i++) { g.beginPath(); g.moveTo(c[0] + i * s * 0.085 - r2, c[1] - r2); g.lineTo(c[0] + i * s * 0.085 + r2, c[1] + r2); g.moveTo(c[0] + i * s * 0.085 + r2, c[1] - r2); g.lineTo(c[0] + i * s * 0.085 - r2, c[1] + r2); g.stroke(); } g.restore(); for (const [cc, w] of [[ink(), s * 0.05 + lw * 1.6], [col('#d9dde2', 'W'), s * 0.045]]) { g.strokeStyle = cc; g.lineWidth = w; g.beginPath(); g.ellipse(c[0], c[1], rx, r2, 0, 0, 7); g.stroke(); const h = P(Q(0.0, ry + 0.2, 0.1)), h2 = P(Q(1.0, ry + 0.05, 0.1)); g.beginPath(); g.moveTo(h[0] - s * 0.04, h[1]); g.lineTo(h2[0] - s * 0.1, h2[1]); g.stroke(); } } }

  // his tackle box, open lid full of floats, and a bait bucket
  function tackle(S, x, z) { const { P, col, ink, fill, stroke, plane, rect, trim, mass, g } = S, f = plane([x, 0, z], [x + 0.6, 0, z], [x, 1, z], 'W'), e = plane([x + 0.6, 0, z], [x + 0.6, 0, z + 0.32], [x + 0.6, 1, z], 'S'), s = P(f(0.3, 0.1))[2], lw = S.lwAt(s); S.shadow(x + 0.35, z + 0.1, 0.5, 0.18, 0.5);
    mass([{ pl: e, pts: [[0, 0], [0.32, 0], [0.32, 0.27], [0, 0.27]], mat: 'flat', c: '#256b5c' }, { pl: f, pts: [[0, 0], [0.6, 0], [0.6, 0.27], [0, 0.27]], mat: 'flat', c: '#2f8a75' }, { pl: plane([x, 0.27, z], [x + 0.6, 0.27, z], [x, 0.27, z + 0.32], 'roofW'), pts: [[0, 0], [0.6, 0], [0.6, 0.32], [0, 0.32]], mat: 'flat', c: '#d6463c' }], { lw: 2.2 }); trim(rect(f, 0, 0.21, 0.6, 0.06, 0.01), '#d6463c', 'W', 1); trim(rect(f, 0.24, 0.13, 0.12, 0.1, 0.02), '#e8c25a', 'W', 1); const a = P([x + 0.12, 0.29, z + 0.16]), b = P([x + 0.48, 0.29, z + 0.16]); for (const [c, w] of [[ink(), s * 0.035 + lw * 1.6], [col('#2b2f36', 'W'), s * 0.03]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(a[0], a[1]); g.quadraticCurveTo((a[0] + b[0]) / 2, a[1] - s * 0.2, b[0], b[1]); g.stroke(); }
    // the bucket
    const bx = x - 0.34, p = P([bx, 0, z + 0.05]), X = p[0], Y = p[1]; S.shadow(bx, z + 0.05, 0.24, 0.12, 0.5); g.beginPath(); g.moveTo(X - s * 0.13, Y); g.lineTo(X - s * 0.175, Y - s * 0.34); g.lineTo(X + s * 0.175, Y - s * 0.34); g.lineTo(X + s * 0.13, Y); g.closePath(); g.strokeStyle = ink(); g.lineWidth = lw * 2.6; g.stroke(); g.fillStyle = col('#f0a21e', 'W'); g.fill(); g.fillStyle = col('#b8730c', 'W', 0.8); g.beginPath(); g.moveTo(X + s * 0.04, Y); g.lineTo(X + s * 0.06, Y - s * 0.34); g.lineTo(X + s * 0.175, Y - s * 0.34); g.lineTo(X + s * 0.13, Y); g.closePath(); g.fill(); g.fillStyle = col('#5a3a1e', 'W'); g.strokeStyle = ink(); g.lineWidth = lw * 1.4; g.beginPath(); g.ellipse(X, Y - s * 0.34, s * 0.175, s * 0.05, 0, 0, 7); g.fill(); g.stroke(); }

  // the two dogs (dogs.js): only their shadows here, they move (build.js draws them, in this picture's light and ink)
  const dog = (S, kind, x, z, dir, pose) => { const p = S.P([x, 0, z]); S.shadow(x, z, 0.3, 0.12, 0.6); S.live.pets.push({ kind, dir, pose, x: p[0], y: p[1], s: p[2] * 1.08, lw: S.lwAt(p[2]) * 1.05, d: S.depth(x, z) }); };

  const SPOT = { wide: { ian: [5.2, 11.05], lewis: [3.72, 11.0], dogs: [['black', 6.35, 10.85, 1, 'tug'], ['curly', 7.6, 10.95, 1, 'stand']] }, tall: { ian: [1.75, 7.75], lewis: [7.75, 7.9], dogs: [['curly', 6.15, 6.6, 1, 'stand'], ['black', 4.75, 6.6, 1, 'tug']] } };
  const cast = () => ['lewis_tea', 'ian_rod'];
  const people = (S) => { const q = SPOT[S.W > S.H ? 'wide' : 'tall']; q.dogs.forEach(d => dog(S, ...d)); S.people([['ian_rod', ...q.ian], ['lewis_tea', ...q.lewis]]); };
  window.PLACES.garden = { icon: 'house', title: 'LEWIS\u2019S HOUSE \u00b7 WITH THE SQUAD', hint: { day: 'Lewis is out the front checking his car. Again.', dusk: 'Ian says the burgers are \u201cnearly done\u201d.' }, draw, high: (g, W, H, mood) => draw(g, W, H, mood, 1), people, cast };
})();
