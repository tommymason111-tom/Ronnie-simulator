// THE LOADING PICTURE, MADE: the place drawn once and cut into the few pictures the page then moves (js/loadink.js). Runs in
// worker.js, off the page's thread; or on the page itself in slices, where a browser can't draw in a worker. Nothing here
// touches the page. It's a generator: every yield is a place to stop for a moment.
//   LSBUILD.run({ place, mood, W, H, row, art }, emit): emit(id, canvas, type, about) for each picture, W x H device pixels:
//   'scene'  the whole street and sky, no clouds and nobody in it (it covers the screen, so it can show on its own)
//   'cloud'  each cloud; 'band' the street again from the horizon up, see-through sky, to go over the clouds
//   'car' + 'front'  a car side on, and what stands nearer than its lane; 'who' a person; 'pet' a dog (frames in one picture)
//   'move' one thing with a path of its own (S.live.movers: a ball, a moth: { n, c: its picture, x, y, w, h, d: how far off, ms, keys: [[0 to 1, across, down, degrees]...] from where it starts })
//   then it returns { smoke, glows }: where the chimneys and the lights are
(function () {
  // the files a place needs (this one and the engine come first)
  const ALSO = { pub: ['lewiscar'], garden: ['lewiscar', 'dogs'], shop: [], restaurant: [], cage: [], pubin: ['pubkit'], beergarden: ['pubkit'], cabin: ['lewiskit'], lawn: ['lewiskit', 'dogs'], bowl: ['bowlcast', 'inkform', 'bowlcars'], aisle: ['pubkit', 'shop', 'shopkit'], tills: ['pubkit', 'shop', 'shopkit'], shoprace: ['shop', 'bowlcast', 'inkform', 'bowlcars'], bowloyster: ['lewiscar', 'pub', 'bowlcast', 'inkform', 'bowlcars', 'bowlkit'], bowlwaterside: ['bowlcast', 'inkform', 'bowlcars', 'bowlkit'], dining: ['lewiskit', 'pubkit', 'lgpkit'], kitchen: ['lewiskit', 'pubkit', 'lgpkit'], cageside: ['pubkit', 'cage', 'cagekit'], cagegates: ['pubkit', 'cage', 'cagekit'] }, FILES = (p) => ['inkstreet', 'street', 'cast', ...(ALSO[p] || []), p];
  // THE LOOKS a place has (js/loadink.js PL: the ones that are in the game, in turn): what each is drawn by (js/loadscene/<scene>.js, its PLACES[<scene>]) and its time of day (street.js MOODS: day, dusk, night). A day/dusk/night look is
  // the place from outside; the others are other parts of it. An indoor scene sets S.live.inside in its draw(): no sky, no clouds, it paints every bit of the picture itself
  const LOOKS = {
    pub: { day: ['pub', 'day'], dusk: ['pub', 'dusk'], inside: ['pubin', 'dusk'], beer: ['beergarden', 'day'] },
    garden: { day: ['garden', 'day'], dusk: ['garden', 'dusk'], cabin: ['cabin', 'dusk'], lawn: ['lawn', 'day'] },
    shop: { day: ['shop', 'day'], dusk: ['shop', 'dusk'], aisle: ['aisle', 'day'], tills: ['tills', 'day'], race: ['shoprace', 'day'] },
    restaurant: { dusk: ['restaurant', 'dusk'], night: ['restaurant', 'night'], dining: ['dining', 'night'], kitchen: ['kitchen', 'night'] },
    cage: { dusk: ['cage', 'dusk'], night: ['cage', 'night'], side: ['cageside', 'dusk'], gates: ['cagegates', 'night'] },
    bowl: { dusk: ['bowl', 'dusk'], night: ['bowl', 'night'], oyster: ['bowloyster', 'dusk'], waterside: ['bowlwaterside', 'day'] },
  };
  const JPG = ['image/jpeg', 0.94], PNG = ['image/png'];
  const lay = (w, h, n, max = 1900) => { const cols = Math.max(1, Math.min(n, Math.floor(max / (w + 2)))); return { cols, w: cols * (w + 2), h: Math.ceil(n / cols) * (h + 2) }; };

  // a person at the size they stand on this screen: them, what they do frame by frame, their eyes shut (tools/loadcast/bake_cast.mjs)
  function who(f, im, mood, K) {
    const d = CAST_DATA[f.n], k = f.s / 300, X = Math.round(f.x - d.ox * k), Y = Math.round(f.y - d.oy * k), W = Math.ceil(d.w * k) + 1, H = Math.ceil(d.h * k) + 1, A = d.act, B = d.blink;
    const bit = (q) => { const x = Math.floor(q.x * k), y = Math.floor(q.y * k); return { x, y, w: Math.ceil((q.x + q.w) * k) - x, h: Math.ceil((q.y + q.h) * k) - y, dx: q.x * k - x, dy: q.y * k - y }; };
    const a = bit(A), b = B && bit(B), L = lay(a.w, a.h, A.n, Math.max(W, 900)), c = K.MKCV(Math.max(W, L.w, b ? b.w : 0), H + 2 + L.h + (b ? b.h + 2 : 0)), g = c.getContext('2d', { willReadFrequently: true });
    g.imageSmoothingQuality = 'high'; g.drawImage(im, 0, 0, d.w, d.h, 0, 0, d.w * k, d.h * k); const cells = [];
    for (let i = 0; i < A.n; i++) { const x = (i % L.cols) * (a.w + 2), y = H + 2 + Math.floor(i / L.cols) * (a.h + 2); cells.push([x, y]); g.drawImage(im, (i % A.cols) * (A.w + A.gap), A.sy + Math.floor(i / A.cols) * (A.h + A.gap), A.w, A.h, x + a.dx, y + a.dy, A.w * k, A.h * k); }
    const by = H + 2 + L.h; if (b) g.drawImage(im, 0, B.sy, B.w, B.h, b.dx, by + b.dy, B.w * k, B.h * k);
    if (mood.lit) { g.globalCompositeOperation = 'source-atop'; g.globalAlpha = 0.14; g.fillStyle = mood.folk || '#3a1f5c'; g.fillRect(0, 0, c.width, c.height); }      // (at night they take a little of the evening's colour)
    return [c, { n: f.n, d: f.d, x: X, y: Y, w: W, h: H, foot: f.x - X, act: { x: a.x, y: a.y, w: a.w, h: a.h, cells, seq: A.seq }, blink: b && { x: b.x, y: b.y, w: b.w, h: b.h, cell: [0, by], ms: B.ms } }];
  }
  // a dog: [tail, head] in each frame, and the order they go in
  const WAG = { curly: { f: [[0, 0], [0.17, 0], [-0.17, 0], [0, 0.05], [0.17, 0.05], [-0.17, 0.05]], seq: [...Array(5).fill([[0, 80], [1, 95], [0, 80], [2, 95]]), ...Array(4).fill([[3, 80], [4, 95], [3, 80], [5, 95]])].flat() },
    black: { f: [[0, 0], [0.14, 0.06], [-0.14, -0.04], [0.14, 0], [-0.14, 0]], seq: [...Array(4).fill([[1, 75], [2, 75]]), ...Array(4).fill([[0, 90], [3, 110], [0, 90], [4, 110]]), ...Array(6).fill([[1, 75], [2, 75]]), [[0, 700]]].flat() } };
  function pet(p, S, K) {
    const q = WAG[p.kind], k = p.s / 100, w = Math.ceil(104 * k), h = Math.ceil(96 * k), ox = Math.round(52 * k), oy = Math.round(88 * k), L = lay(w, h, q.f.length), c = K.MKCV(L.w, L.h), g = c.getContext('2d', { willReadFrequently: true }), cells = [], n = S.mood.lit;
    const X = Math.round(p.x) - ox, Y = Math.round(p.y) - oy, tint = (cc) => { const v = S.rgb(cc); return S.col(n ? [v[0] * 1.08 + 4, v[1] * 1.3 + 6, v[2] * 0.98 + 6] : v, 'W'); };
    q.f.forEach(([wag, nod], i) => { const x = (i % L.cols) * (w + 2), y = Math.floor(i / L.cols) * (h + 2); cells.push([x, y]); g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); DOGS[p.kind](g, { x: x + ox, y: y + oy, s: p.s, dir: p.dir, pose: p.pose, lw: p.lw, ink: S.ink(), tint, wag, nod }); g.restore(); });
    return [c, { n: p.kind, d: p.d, x: X, y: Y, w, h, foot: ox, act: { x: 0, y: 0, w, h, cells, seq: q.seq } }];
  }
  // a car side on to us, in the middle of the lane
  function car([kind, paint, dir], S, K) {
    const L = S.live.lane, cam = S.cam, s = cam.f / L.d, w = Math.ceil(6.4 * s), x0 = Math.round(cam.cx - w / 2), c = K.MKCV(w, L.h), g = c.getContext('2d', { willReadFrequently: true }); g.translate(-x0, -L.y); g.lineJoin = g.lineCap = 'round';
    const q = K.make(g, S.W, S.H, cam, S.mood), at = S.unview(0, L.d); q.car(kind, at[0], at[1], (dir > 0 ? 0 : 180) - (cam.yaw || 0), paint, { on: S.mood.lit, tail: 1 }); q.flushGlows(); return [c, { x: x0, y: L.y, w, h: L.h, dir, ms: L.ms }];
  }

  // the lamps that never quite hold steady: the seven brightest, not one on another
  const lamps = (S, W) => { const near = []; for (const [p, r, , a] of S.glows.slice().sort((x, y) => y[1] * y[3] - x[1] * x[3])) if (near.length < 7 && p[0] > 0 && p[0] < W && p[1] > 0 && !near.some(q => Math.hypot(q[0] - p[0], q[1] - p[1]) < q[2] * 1.2)) near.push([p[0], p[1], r]); return near; };
  // everything that moves by itself: dogs, people, and what has a path of its own
  function* moving(L, S, K, o, emit) {
    for (const p of L.pets || []) { const [c, m] = pet(p, S, K); emit('pet', c, PNG, m); yield; }
    for (const f of L.folk || []) { const im = o.art[f.n]; if (!im) continue; const [c, m] = who(f, im, S.mood, K); emit('who', c, PNG, m); yield; }
    for (const { c, keys, ...m } of L.movers || []) { emit('move', c, PNG, { ...m, x: Math.round(m.x), y: Math.round(m.y), keys: keys.map(k => k.map((v, i) => +v.toFixed(i ? 1 : 4))) }); yield; }
  }
  function* run(o, emit) {
    window.LSROW = !!o.row;
    const { place, mood, W, H } = o, K = InkStreet, PL = PLACES[place], cv = (w, h) => { const c = K.MKCV(w, h); return [c, c.getContext('2d', { willReadFrequently: true })]; }, free = (c) => { c.width = c.height = 1; };
    const [main, g] = cv(W, H), S = yield* PL.draw(g, W, H, mood), hy = Math.min(H, Math.ceil(S.cam.hy) + 1), L = S.live;
    if (L.inside) { const near = lamps(S, W); S.flushGlows(); PL.people(S, mood, o.who); yield; emit('scene', main, JPG, { w: W, h: H }); yield; free(main); yield* moving(L, S, K, o, emit); return { smoke: L.smoke || [], glows: near, lit: !!S.mood.lit, inside: true }; }
    // the sky, slid in behind; the street's own outline kept first, for the band. Then the lights' glow and the shadows people stand on
    const [cut, cg] = cv(W, hy); cg.drawImage(main, 0, 0); yield;
    const [sky, sg] = cv(W, hy), S2 = K.make(sg, W, H, S.cam, S.mood); STREET.kit(S2, W > H).paintSky(L.flip, L.low); yield;
    g.globalCompositeOperation = 'destination-over'; g.drawImage(sky, 0, 0); g.globalCompositeOperation = 'source-over'; free(sky);
    const near = lamps(S, W);
    S.flushGlows(); PL.people(S, mood, o.who); yield;
    emit('scene', main, JPG, { w: W, h: H }); yield;
    cg.globalCompositeOperation = 'source-in'; cg.drawImage(main, 0, 0); emit('band', cut, PNG, { x: 0, y: 0, w: W, h: hy }); yield;
    for (const c of S2.live.clouds) { let p = c.c; if (c.flip) { const [m, mg] = cv(c.w, c.h); mg.translate(c.w, 0); mg.scale(-1, 1); mg.drawImage(c.c, 0, 0); p = m; } emit('cloud', p, PNG, { x: c.x, y: c.y, w: c.w, h: c.h }); yield; }
    const Z = L.lane; if (Z && Z.near) { const im = g.getImageData(0, Z.y, W, Z.h), a = im.data; for (let i = 0; i < Z.mask.length; i++) if (!Z.mask[i]) a[i * 4 + 3] = 0; const [f, fg] = cv(W, Z.h); fg.putImageData(im, 0, 0); emit('front', f, PNG, { x: 0, y: Z.y, w: W, h: Z.h }); yield; }
    if (Z) for (const c of Z.cars) { emit('car', ...((q) => [q[0], PNG, q[1]])(car(c, S, K))); yield; }
    free(main);
    yield* moving(L, S, K, o, emit);
    return { smoke: L.smoke, glows: near, lit: !!S.mood.lit };
  }
  window.LSBUILD = { run, FILES, LOOKS };
})();
