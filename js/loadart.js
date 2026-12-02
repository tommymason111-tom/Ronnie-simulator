// THE LOADING SCREEN'S PICTURE AND ITS PINT (loaded before menu.js, a plain script).
// A comic drawing of the place you're going to, on one small 2D canvas: the place itself is painted once into a second
// canvas, and each frame (30 a second at most, only while the screen is up and the page is showing) is that copy plus
// the bits that move: lights coming on as it loads, punters going in, a trolley, the barbecue smoke, the weather, this
// game's own touch (the bomb, the toy gun, the boss...). Ronnie waddling past is his own little canvas moved by CSS, and
// the pint is CSS too: both keep moving while the level is being built, when the page itself can't draw anything.
// THE PINT follows the real loading (LoadArt.step(real, cap, secs) from menu.js and main.js: the models arriving, the
// level being built, the first frame) and creeps on towards the next step between them; it only ever goes up, and it's
// full the moment the game's ready (the GO step). No WebGL, no pictures, no emoji on the canvas.
(function () {
  const W = 360, H = 240, INK = '#1b1226';
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  const mix = (a, b, t) => { const A = hex(a), B = hex(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * clamp(t, 0, 1)).toString(16).padStart(2, '0')).join(''); };
  const seeded = (s) => () => (s = (s * 16807) % 2147483647) / 2147483647;

  // ---- drawing helpers (logical 360x240, thick ink outlines like the rest of the game's cards)
  let g = null;
  const shape = (fill, f, lw = 2) => { g.beginPath(); f(); if (fill) { g.fillStyle = fill; g.fill(); } if (lw) { g.lineWidth = lw; g.strokeStyle = INK; g.stroke(); } };
  const R = (x, y, w, h, fill, lw) => shape(fill, () => g.rect(x, y, w, h), lw);
  const RR = (x, y, w, h, r, fill, lw) => shape(fill, () => { g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }, lw);
  const P = (pts, fill, lw) => shape(fill, () => { g.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]); g.closePath(); }, lw);
  const C = (x, y, r, fill, lw) => shape(fill, () => g.arc(x, y, r, 0, Math.PI * 2), lw);
  const E = (x, y, rx, ry, fill, lw) => shape(fill, () => g.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2), lw);
  const L = (pts, col, lw = 1) => { g.beginPath(); g.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]); g.lineWidth = lw; g.strokeStyle = col; g.stroke(); };
  const T = (s, x, y, font, fill, o = {}) => { g.font = font; g.textAlign = o.align || 'center'; g.textBaseline = 'middle'; if (o.stroke) { g.lineWidth = o.stroke; g.strokeStyle = INK; g.lineJoin = 'round'; g.strokeText(s, x, y); } g.fillStyle = fill; g.fillText(s, x, y); };
  const clip = (pts, f) => { g.save(); g.beginPath(); g.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]); g.closePath(); g.clip(); f(); g.restore(); };
  // rows of lines over an area: weatherboard, brick courses, roof tiles, fence boards
  const rows = (x, y, w, h, step, col, lw = 1) => { g.beginPath(); for (let yy = y + step; yy < y + h; yy += step) { g.moveTo(x, yy); g.lineTo(x + w, yy); } g.lineWidth = lw; g.strokeStyle = col; g.stroke(); };
  const bricks = (x, y, w, h, col) => { rows(x, y, w, h, 5, col, 0.8); g.beginPath(); let r = 0; for (let yy = y; yy < y + h; yy += 5, r++) for (let xx = x + (r % 2 ? 5 : 0); xx < x + w; xx += 10) { g.moveTo(xx, yy); g.lineTo(xx, Math.min(yy + 5, y + h)); } g.lineWidth = 0.6; g.strokeStyle = col; g.stroke(); };

  // ---- the sky: the time of day and weather you picked (WEATHER & TIME, kept on this device; ?wx= / ?tod= for tests)
  function readSky() {
    let w = 'auto', tm = 'cycle', tod = 0.36;
    try { const sv = JSON.parse(localStorage.getItem('rs_wx') || '{}'); if (sv.w) w = sv.w; if (sv.t) tm = sv.t; } catch (e) {}
    try { const q = new URLSearchParams(location.search); if (q.get('wx')) w = q.get('wx'); if (q.get('tm')) tm = q.get('tm'); if (q.get('tod') != null && isFinite(+q.get('tod'))) { tm = 'fixed'; tod = ((+q.get('tod') % 1) + 1) % 1; } } catch (e) {}
    const TIMES = { dawn: 0.243, morning: 0.36, noon: 0.5, afternoon: 0.63, dusk: 0.757, night: 0.88, midnight: 0 }; if (TIMES[tm] != null) tod = TIMES[tm];
    const sun = -Math.cos(tod * Math.PI * 2), night = clamp((0.12 - sun) / 0.32, 0, 1);
    return { night, dusk: clamp(1 - Math.abs(sun - 0.05) / 0.3, 0, 1) * (1 - night * 0.6), am: tod < 0.5,
      rain: { drizzle: 0.35, rain: 0.65, heavy: 1, storm: 0.9 }[w] || 0, snow: w === 'snow' ? 1 : 0, hail: w === 'hail' ? 1 : 0, storm: w === 'storm',
      grey: { cloudy: 0.25, overcast: 0.7, fog: 0.6, drizzle: 0.6, rain: 0.7, heavy: 0.85, storm: 0.9, snow: 0.55, hail: 0.8 }[w] || 0, fog: w === 'fog' ? 1 : 0 };
  }
  function sky(S, y1 = H) {
    const k = S.sky, gr = g.createLinearGradient(0, 0, 0, y1);
    let top = mix(mix('#3d8ff0', '#3a2d78', k.dusk), '#070b24', k.night), bot = mix(mix('#bfe4ff', '#ff9d5c', k.dusk), '#1d2a5c', k.night);
    top = mix(top, mix('#8a94a6', '#1a1d2a', k.night), k.grey); bot = mix(bot, mix('#c3c8d2', '#2a2e3c', k.night), k.grey);
    gr.addColorStop(0, top); gr.addColorStop(1, bot); g.fillStyle = gr; g.fillRect(0, 0, W, y1);
    if (k.night > 0.3 && k.grey < 0.6) { const r = seeded(7); g.fillStyle = `rgba(255,255,240,${(k.night - 0.3) * 1.2})`; for (let i = 0; i < 46; i++) g.fillRect(r() * W, r() * y1 * 0.7, 1.2, 1.2); }
    if (k.grey < 0.75) { if (k.night > 0.5) { C(300, 34, 13, '#f4f1d8', 1.5); C(305, 30, 11, top, 0); } else C(k.am ? 60 : 300, 36 + k.dusk * 30, 15, k.dusk > 0.4 ? '#ffb347' : '#ffe14d', 1.5); }
  }
  const dim = (S, c, f = 0.55) => mix(c, '#0a0d24', S.sky.night * f + S.sky.grey * 0.12);      // (things outside darken at night)

  // windows that light up one by one as it loads (at night they really glow)
  function win(S, x, y, w, h, frame = '#f4f4f0') { R(x, y, w, h, dim(S, '#7fa6c8', 0.8), 1.5); S.wins.push([x, y, w, h]); if (frame) { L([x + w / 2, y, x + w / 2, y + h], frame, 1.5); L([x, y + h * 0.4, x + w, y + h * 0.4], frame, 1.5); g.lineWidth = 2; g.strokeStyle = frame; g.strokeRect(x + 1, y + 1, w - 2, h - 2); } }
  function lights(S, p) {
    const n = S.wins.length; if (!n) return;
    for (let i = 0; i < n; i++) { const [x, y, w, h] = S.wins[i], on = clamp((p - S.order[i]) / 0.05, 0, 1); if (!on) continue;
      g.fillStyle = `rgba(255,${200 + 30 * S.sky.night | 0},110,${on * (0.22 + 0.6 * S.sky.night)})`; g.fillRect(x + 1, y + 1, w - 2, h - 2);
      if (S.sky.night > 0.4) { g.fillStyle = `rgba(255,210,120,${on * 0.12 * S.sky.night})`; g.fillRect(x - 5, y - 5, w + 10, h + 10); } }
  }
  function lamp(S, x, y, t) { L([x, y, x, 200], INK, 3); R(x - 6, y - 4, 12, 5, '#3a3a44', 1.5); if (S.sky.night > 0.3) { g.fillStyle = `rgba(255,220,140,${0.18 * S.sky.night})`; g.beginPath(); g.moveTo(x - 5, y + 1); g.lineTo(x + 5, y + 1); g.lineTo(x + 26, 214); g.lineTo(x - 26, 214); g.closePath(); g.fill(); C(x, y + 2, 3, '#ffe9a8', 0); } }
  // a punter: walking legs, a shirt, a head (heavier ones are wider)
  function walker(x, y, s, shirt, t, fat = 1, dir = -1) {
    const sw = Math.sin(t * 9) * 3 * s, bob = Math.abs(Math.cos(t * 9)) * 1.2 * s;
    L([x, y - 8 * s, x + sw, y], INK, 3 * s); L([x, y - 8 * s, x - sw, y], INK, 3 * s);
    RR(x - 5 * fat * s, y - 20 * s - bob, 10 * fat * s, 13 * s, 4 * s, shirt, 1.5);
    C(x + dir * 0.5 * s, y - 24 * s - bob, 4 * s, '#f0c39c', 1.5);
  }
  function trolley(x, y, s, wob = 0) {
    g.save(); g.translate(x, y); g.rotate(wob); L([-12 * s, -14 * s, -16 * s, -18 * s], INK, 2);
    P([-12 * s, -14 * s, 12 * s, -14 * s, 9 * s, -4 * s, -9 * s, -4 * s], '#c9d3df', 1.5); g.beginPath(); for (let i = -8; i <= 8; i += 4) { g.moveTo(i * s, -13 * s); g.lineTo(i * 0.8 * s, -5 * s); } g.strokeStyle = '#7d8896'; g.lineWidth = 0.8; g.stroke();
    C(-7 * s, -1.5 * s, 1.8 * s, INK, 0); C(7 * s, -1.5 * s, 1.8 * s, INK, 0); g.restore();
  }
  function car(x, y, body, s = 1) { RR(x, y - 12 * s, 46 * s, 10 * s, 3, body, 1.8); P([x + 9 * s, y - 12 * s, x + 14 * s, y - 20 * s, x + 32 * s, y - 20 * s, x + 38 * s, y - 12 * s], body, 1.8); R(x + 15 * s, y - 18.5 * s, 8 * s, 5.5 * s, '#a9c7e0', 1); R(x + 25 * s, y - 18.5 * s, 8 * s, 5.5 * s, '#a9c7e0', 1); C(x + 11 * s, y - 2, 4.5 * s, INK, 0); C(x + 35 * s, y - 2, 4.5 * s, INK, 0); C(x + 11 * s, y - 2, 1.8 * s, '#999', 0); C(x + 35 * s, y - 2, 1.8 * s, '#999', 0); }
  function tarmac(S, y) { R(0, y, W, H - y, dim(S, '#55585f'), 0); g.beginPath(); for (let x = -10; x < W; x += 40) { g.moveTo(x, H); g.lineTo(x + 14, y + 10); } g.strokeStyle = dim(S, '#e8e8e0'); g.lineWidth = 1.6; g.stroke(); }
  function puff(x, y, r, a, col = '230,230,235') { g.fillStyle = `rgba(${col},${a})`; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }

  // ---------------------------------------------------------------- the places
  const PLACES = {
    // THE OYSTERFLEET: brick ground floor, black weatherboarding above, orange tiled roofs, the tall gable in the middle,
    // the porch with its maroon Hotel & Pub sign, the car park out the front. A pint being pulled in the bar window
    pub: {
      bg(S) {
        sky(S, 190); for (let i = 0; i < 9; i++) C(i * 44 + 10, 120 + (i % 3) * 4, 26, dim(S, i % 2 ? '#3d6b3a' : '#4b7d44'), 0);
        const board = dim(S, '#232328', 0.3), brick = dim(S, '#c4583a'), tile = dim(S, '#d9662b');
        // wings, then the tall middle block
        for (const [x0, x1, hipL] of [[28, 132, true], [228, 334, false]]) {
          const roof = hipL ? [20, 98, 48, 72, x1, 72, x1, 98] : [x0, 98, x0, 72, x1 - 28, 72, x1 + 8, 98];
          clip(roof, () => { R(0, 60, W, 40, tile, 0); rows(0, 72, W, 26, 4.5, dim(S, '#a9481c'), 0.8); }); P(roof, null, 2);
          R(x0, 96, x1 - x0, 44, board, 2); rows(x0, 96, x1 - x0, 44, 4, dim(S, '#3a3a42', 0.3), 0.8);
          R(x0, 140, x1 - x0, 48, brick, 2); bricks(x0, 140, x1 - x0, 48, dim(S, '#9c4229'));
        }
        if (true) { R(296, 52, 12, 22, dim(S, '#a8452c'), 2); R(294, 50, 16, 4, dim(S, '#6b2a18'), 1.5); }      // (the chimney)
        const gable = [120, 64, 180, 20, 240, 64]; clip(gable, () => { R(110, 18, 140, 50, tile, 0); rows(110, 18, 140, 48, 4.5, dim(S, '#a9481c'), 0.8); });
        R(128, 62, 104, 78, board, 2); rows(128, 62, 104, 78, 4, dim(S, '#3a3a42', 0.3), 0.8);
        R(128, 140, 104, 48, brick, 2); bricks(128, 140, 104, 48, dim(S, '#9c4229'));
        L([118, 66, 180, 18, 242, 66], '#f4f4ee', 4); L([118, 66, 180, 18, 242, 66], INK, 1);
        C(180, 46, 7, dim(S, '#7fa6c8', 0.8), 1.5); S.wins.push([174, 40, 12, 12]);
        // OYSTERFLEET in gold on the left wing's boarding
        T('OYSTERFLEET', 80, 132, 'bold 9px Georgia, "Times New Roman", serif', '#e0b04a');
        for (const [x, y] of [[44, 102], [96, 102], [244, 102], [296, 102], [142, 72], [196, 72], [142, 104], [196, 104], [42, 150], [86, 150], [292, 150]]) win(S, x, y, 22, 22);
        // the bar window where the pint's pulled (drawn live)
        R(244, 148, 30, 30, dim(S, '#6b3a22', 0.4), 2);
        // the porch: its own tiled gable, the maroon sign, the doors pinned open
        R(150, 150, 60, 38, brick, 2); bricks(150, 150, 60, 38, dim(S, '#9c4229'));
        R(162, 158, 36, 30, '#2a1408', 2); S.door = [162, 158, 36, 30];
        clip([144, 154, 180, 120, 216, 154], () => { R(140, 118, 80, 40, tile, 0); rows(140, 118, 80, 38, 4.5, dim(S, '#a9481c'), 0.8); });
        P([156, 152, 180, 130, 204, 152], '#6d1a2a', 1.5); L([142, 156, 180, 118, 218, 156], '#f4f4ee', 3.5); L([142, 156, 180, 118, 218, 156], INK, 1);
        C(180, 140, 4.5, null, 0); g.lineWidth = 1.4; g.strokeStyle = '#f4f0e6'; g.stroke(); T('Hotel & Pub', 180, 148, '5px "Trebuchet MS", Arial, sans-serif', '#f4f0e6');
        R(164, 153, 32, 5, '#6d1a2a', 1); T('ENTRANCE', 180, 155.7, 'bold 3.6px Arial', '#f4f0e6');
        L([152, 156, 152, 188], '#3b2516', 3); L([208, 156, 208, 188], '#3b2516', 3);
        for (const x of [140, 220]) { L([x, 146, x, 152], INK, 1); C(x, 155, 5, dim(S, '#3f7d32'), 1.2); for (let i = 0; i < 4; i++) C(x - 3 + i * 2, 153 + (i % 2) * 3, 1.5, ['#ff5c8a', '#ffd34d', '#ff8a3c', '#c86bff'][i], 0); }
        // the car park: pavement, bays, a couple of motors, the lamp post
        R(0, 188, W, 8, dim(S, '#b8b4aa'), 1.5); tarmac(S, 196);
        car(16, 228, dim(S, '#2f6fd6')); car(96, 230, dim(S, '#e0e0e0'));
        RR(222, 178, 14, 12, 1, '#6d1a2a', 1.2); T('FOOD', 229, 182, 'bold 3.5px Arial', '#fff'); T('12-9', 229, 186.5, 'bold 3.5px Arial', '#fff');
      },
      fg(S, t, p) {
        lights(S, p);
        // the door: warm light inside, brighter as it loads
        const [dx, dy, dw, dh] = S.door; g.fillStyle = `rgba(255,190,90,${0.25 + 0.55 * p})`; g.fillRect(dx + 2, dy + 2, dw - 4, dh - 2);
        // the pint being pulled: the glass fills with the loading
        g.fillStyle = `rgba(255,200,110,${0.5 + 0.4 * S.sky.night})`; g.fillRect(245, 149, 28, 28);
        R(250, 150, 4, 10, '#d8d8d8', 1); R(249, 150, 6, 3, INK, 0);
        const fill = clamp(p, 0, 1); g.fillStyle = '#e8a020'; g.fillRect(256, 174 - 18 * fill, 11, 18 * fill); if (fill > 0.05) { g.fillStyle = '#fff6df'; g.fillRect(256, 172 - 18 * fill, 11, 3); }
        if (fill < 0.98) L([252, 160, 252, 174 - 18 * fill], '#e8a020', 1.6);
        g.lineWidth = 1.4; g.strokeStyle = INK; g.strokeRect(256, 154, 11, 20);
        // the chimney smoking, a hanging basket swing, two punters wandering in from the car park
        for (let i = 0; i < 4; i++) { const k = (t * 0.35 + i / 4) % 1; puff(302 + k * 14 + Math.sin(k * 6 + t) * 3, 48 - k * 36, 3 + k * 6, 0.4 * (1 - k)); }
        for (let i = 0; i < 2; i++) { const k = (t * 0.07 + i * 0.5) % 1, x = 372 - k * 190; if (x > 186) walker(x, 196 - k * 6, 1, ['#2b8a3e', '#c33'][i], t + i, i ? 1.3 : 1); }
        lamp(S, 330, 176, t);
      },
    },
    // LIDL (well, LIDDL): the store front glowing, a wall of glass, the middle-aisle banner, a trolley shelter and one
    // trolley that's got away from someone
    shop: {
      bg(S) {
        sky(S, 190); for (let i = 0; i < 6; i++) R(i * 64 - 10, 118 - (i % 2) * 10, 58, 80, dim(S, '#8a8fa0'), 0);
        R(14, 92, 332, 98, dim(S, '#d7dbe2', 0.5), 2); g.beginPath(); for (let x = 24; x < 120; x += 10) { g.moveTo(x, 92); g.lineTo(x, 190); } g.strokeStyle = dim(S, '#b9bec8', 0.5); g.lineWidth = 0.8; g.stroke();
        R(10, 84, 340, 10, dim(S, '#2d3e66', 0.3), 2);
        // the parody sign: a blue square, a big yellow biscuit with a bite out of it
        L([62, 96, 62, 84], INK, 3); R(36, 30, 52, 52, '#1e4ea8', 2.5);
        g.save(); g.beginPath(); g.arc(62, 56, 21, 0, 7); g.arc(80, 40, 9, 0, 7, true); g.clip('evenodd'); C(62, 56, 21, '#ffd400', 0); C(62, 56, 16, null, 0); g.lineWidth = 2.5; g.strokeStyle = '#e53935'; g.stroke(); g.restore();
        T('LIDDL', 62, 57, '900 13px "Arial Black", Arial, sans-serif', '#1e4ea8');
        // the glass front, shelves through it, the banner over it
        R(120, 112, 214, 78, dim(S, '#cfe7f7', 0.2), 2);
        const sh = ['#e53935', '#ffd400', '#43a047', '#1e88e5', '#ff8a00', '#8e24aa'];
        for (let r = 0; r < 4; r++) for (let x = 126; x < 330; x += 8) { g.fillStyle = dim(S, sh[(x / 8 + r * 3 | 0) % sh.length], 0.2); g.fillRect(x, 126 + r * 14, 6, 6); }
        g.beginPath(); for (let r = 0; r < 4; r++) { g.moveTo(122, 133 + r * 14); g.lineTo(332, 133 + r * 14); } g.strokeStyle = '#8a8f99'; g.lineWidth = 1.2; g.stroke();
        for (let x = 120; x <= 334; x += 30) L([x, 112, x, 190], '#56606e', 2);
        for (let i = 0; i < 7; i++) S.wins.push([120 + i * 30.6, 112, 30.6, 78]);
        R(120, 96, 214, 14, '#1e4ea8', 1.5); T('MIDDLE AISLE: CHAINSAWS & CROISSANTS', 227, 103.5, 'bold 7px Arial', '#ffd400');
        // the bakery poster on the blank wall, the trolley shelter
        RR(26, 108, 80, 40, 3, '#ffd400', 1.5); T('FRESH BAKERY', 66, 117, 'bold 7px Arial', '#1e4ea8'); E(66, 133, 16, 8, '#e0a040', 1.5); g.beginPath(); for (let i = -2; i <= 2; i++) { g.moveTo(66 + i * 6, 126); g.lineTo(66 + i * 5, 140); } g.strokeStyle = '#a86a20'; g.lineWidth = 1; g.stroke();
        tarmac(S, 190); R(0, 186, W, 6, dim(S, '#b8b4aa'), 1.5);
        R(22, 196, 72, 4, dim(S, '#2d3e66', 0.3), 1.5); L([24, 200, 24, 226], INK, 2); L([92, 200, 92, 226], INK, 2);
        for (let i = 0; i < 4; i++) trolley(40 + i * 10, 226, 0.9);
        car(268, 232, dim(S, '#d13b3b'));
      },
      fg(S, t, p) {
        lights(S, p);
        // the doors slide open when someone's coming
        const k = (t * 0.09) % 1, sx = 372 - k * 230, near = clamp(1 - Math.abs(sx - 212) / 40, 0, 1);
        g.fillStyle = dim(S, '#3a4a5c', 0.2); g.fillRect(196, 140, 32, 50); g.fillStyle = 'rgba(200,230,250,0.85)'; g.fillRect(196 - near * 14, 140, 16, 50); g.fillRect(212 + near * 14, 140, 16, 50);
        g.lineWidth = 1.5; g.strokeStyle = INK; g.strokeRect(196, 140, 32, 50);
        if (sx > 212) walker(sx, 192, 1, '#ffb703', t, 1.2);
        // the runaway trolley
        const tk = (t * 0.12 + 0.4) % 1, tx = -30 + tk * 420; trolley(tx, 222 + Math.abs(Math.sin(t * 7)) * -2, 1.2, Math.sin(t * 9) * 0.08);
        lamp(S, 350, 168, t);
      },
    },
    // LEWIS'S HOUSE: the back of the house, the patio doors, the lawn, the fence, Ian on the barbecue in a cloud of smoke
    garden: {
      bg(S) {
        sky(S, 170); for (let i = 0; i < 7; i++) C(150 + i * 36, 120 - (i % 2) * 8, 24, dim(S, i % 2 ? '#3b7a33' : '#4f8f3e'), 0);
        R(150, 126, 210, 46, dim(S, '#8a5a32'), 2); g.beginPath(); for (let x = 156; x < W; x += 10) { g.moveTo(x, 126); g.lineTo(x, 172); } g.strokeStyle = dim(S, '#6b4224'); g.lineWidth = 1; g.stroke();
        R(0, 168, W, H - 168, dim(S, '#5fae3c'), 0); g.fillStyle = dim(S, '#56a034'); for (let x = 0; x < W; x += 40) g.fillRect(x, 168, 20, H - 168);
        // the house
        P([4, 70, 40, 34, 126, 34, 160, 70], dim(S, '#7a4a3a'), 2); clip([4, 70, 40, 34, 126, 34, 160, 70], () => rows(0, 34, 170, 36, 4, dim(S, '#5e3528'), 0.8));
        R(12, 68, 140, 116, dim(S, '#efe2c4', 0.6), 2); R(104, 18, 12, 22, dim(S, '#9c4a32'), 2);
        win(S, 26, 82, 30, 26); win(S, 98, 82, 30, 26); win(S, 112, 130, 30, 22);
        R(26, 124, 70, 60, dim(S, '#cfe7f7', 0.75), 2); for (let i = 0; i < 3; i++) S.wins.push([26 + i * 23.3, 124, 23.3, 60]); L([49, 124, 49, 184], '#f4f4f0', 2); L([73, 124, 73, 184], '#f4f4f0', 2);
        R(0, 184, 178, 14, dim(S, '#b9b2a4'), 1.5); g.beginPath(); for (let x = 20; x < 178; x += 20) { g.moveTo(x, 184); g.lineTo(x, 198); } g.strokeStyle = dim(S, '#8f887b'); g.stroke();
        // flowers by the fence, a gnome, a table and parasol
        for (let i = 0; i < 18; i++) C(160 + i * 11, 172 + (i % 2) * 2, 3, ['#ff5c8a', '#ffd34d', '#c86bff', '#ff8a3c'][i % 4], 1);
        P([330, 196, 336, 176, 342, 196], '#e53935', 1.5); C(336, 190, 4, '#f0c39c', 1.2); E(336, 196, 7, 3, '#2f6fd6', 1.2);
        L([110, 150, 110, 196], INK, 2.5); P([84, 156, 110, 140, 136, 156], '#e8414d', 2); R(94, 186, 32, 4, '#f4f4f0', 1.5);
      },
      fg(S, t, p) {
        lights(S, p);
        if (S.sky.night > 0.3) for (let i = 0; i < 14; i++) C(158 + i * 15, 128 + Math.sin(i) * 2, 1.6, `rgba(255,${200 + (i % 3) * 20},120,${0.4 + 0.6 * Math.abs(Math.sin(t * 2 + i))})`, 0);
        // the barbecue and its smoke, Ian flipping
        for (let i = 0; i < 6; i++) { const k = (t * 0.4 + i / 6) % 1; puff(236 + Math.sin(k * 5 + t) * 6 + k * 10, 178 - k * 70, 4 + k * 10, 0.45 * (1 - k)); }
        L([226, 210, 230, 196], INK, 2); L([246, 210, 242, 196], INK, 2); E(236, 194, 16, 8, '#2b2b2f', 2); for (let i = 0; i < 4; i++) RR(225 + i * 6, 186, 5, 3, 1.5, '#b5532a', 0.8);
        const flip = Math.sin(t * 3.2); walker(268, 214, 1.3, '#f4f4f0', 0, 1.25, -1); L([262, 194, 254 - flip * 3, 188 + flip * 3], INK, 2.5); R(250 - flip * 3, 185 + flip * 3, 6, 2, '#999', 1);
        // the football
        const bk = (t * 0.6) % 1, by = 222 - Math.abs(Math.sin(bk * Math.PI * 2)) * 22; C(60 + Math.sin(t * 0.7) * 30, by, 5, '#f4f4f0', 1.5);
      },
    },
    // LA GRANDE PORTION: a burgundy shopfront, gold letters, a striped awning, candles in the windows
    restaurant: {
      bg(S) {
        sky(S, 60); R(0, 20, W, 80, dim(S, '#e8dcc4', 0.5), 2); for (const x of [30, 110, 190, 270]) win(S, x, 34, 40, 40);
        R(10, 96, 340, 104, dim(S, '#5a0f18', 0.3), 2); R(10, 96, 340, 18, '#16080a', 2);
        T('La Grande Portion', 180, 106, 'italic bold 14px Georgia, "Times New Roman", serif', '#e8c36a');
        for (const x0 of [30, 210]) { R(x0, 138, 120, 56, dim(S, '#ffd9a0', 0.4), 2); S.wins.push([x0, 138, 120, 56]);
          for (let i = 0; i < 2; i++) { const tx = x0 + 30 + i * 60; E(tx, 180, 18, 4, '#f4f4f0', 1.2); L([tx, 184, tx, 194], INK, 2); C(tx - 22, 172, 6, '#2a1408', 0); C(tx + 22, 172, 6, '#2a1408', 0); RR(tx - 26, 176, 8, 18, 3, '#2a1408', 0); RR(tx + 18, 176, 8, 18, 3, '#2a1408', 0); } }
        R(160, 136, 40, 64, '#2a0a10', 2); C(192, 170, 1.8, '#e8c36a', 0);
        // the striped awnings with scalloped edges
        for (const x0 of [26, 206]) { clip([x0, 116, x0 + 128, 116, x0 + 136, 134, x0 - 8, 134], () => { for (let i = 0; i < 18; i++) { g.fillStyle = i % 2 ? '#f4ead8' : '#8b1426'; g.fillRect(x0 - 8 + i * 8, 116, 8, 18); } }); P([x0, 116, x0 + 128, 116, x0 + 136, 134, x0 - 8, 134], null, 2);
          for (let i = 0; i < 18; i++) { g.beginPath(); g.arc(x0 - 4 + i * 8, 134, 4, 0, Math.PI); g.fillStyle = i % 2 ? '#f4ead8' : '#8b1426'; g.fill(); g.lineWidth = 1; g.strokeStyle = INK; g.stroke(); } }
        for (const x of [18, 342]) { R(x - 6, 186, 12, 14, '#7a4a2a', 1.5); C(x, 176, 10, dim(S, '#2f6b2a'), 1.5); }
        R(0, 200, W, 40, dim(S, '#bdb6a8'), 1.5); g.beginPath(); for (let x = 0; x < W; x += 24) { g.moveTo(x, 200); g.lineTo(x - 8, 240); } g.strokeStyle = dim(S, '#9a9384'); g.stroke();
        RR(208, 204, 16, 22, 2, '#16080a', 1.5); T('MENU', 216, 210, 'bold 4px Arial', '#e8c36a'); T('ONE', 216, 216, 'bold 3.6px Arial', '#e8c36a'); T('EACH', 216, 221, 'bold 3.6px Arial', '#e8c36a');
      },
      fg(S, t, p) {
        lights(S, p);
        for (const x0 of [30, 210]) for (let i = 0; i < 2; i++) { const tx = x0 + 30 + i * 60, f = 0.7 + 0.3 * Math.sin(t * 13 + tx); L([tx, 176, tx, 170], '#f4f4f0', 2); g.fillStyle = `rgba(255,190,70,${f})`; g.beginPath(); g.ellipse(tx, 167, 1.6, 3 * f, 0, 0, 7); g.fill(); g.fillStyle = `rgba(255,200,100,${0.15 * f})`; g.beginPath(); g.arc(tx, 168, 12, 0, 7); g.fill(); }
        // the waiter crossing with a silver dome
        const wk = (t * 0.08) % 1, wx = 30 + wk * 300; if (wx < 150 || wx > 210) { walker(wx, 194, 1.1, '#f4f4f0', t, 1, 1); E(wx + 7, 168, 7, 4, '#d8dde2', 1.2); }
        if (S.sky.night > 0.2) for (let i = 0; i < 22; i++) C(12 + i * 16, 92 + Math.sin(i * 0.9) * 3, 1.4, `rgba(255,230,150,${0.5 + 0.5 * Math.abs(Math.sin(t * 1.5 + i))})`, 0);
      },
    },
    // RONNIE'S BEDROOM: inside, the telly flickering, a tower of cans, the bed, the window showing the real sky; the LED
    // strip round the top of the wall comes on as it loads
    bedroom: {
      bg(S) {
        R(0, 0, W, 176, mix('#3a2a6a', '#1a1438', S.sky.night * 0.6), 0);
        g.save(); g.beginPath(); g.rect(250, 40, 80, 64); g.clip(); sky(S, 104); g.restore(); R(250, 40, 80, 64, null, 2.5); L([290, 40, 290, 104], '#f4f4f0', 3); g.lineWidth = 3; g.strokeStyle = '#f4f4f0'; g.strokeRect(251.5, 41.5, 77, 61);
        R(238, 34, 12, 80, '#c33a5a', 1.5); R(330, 34, 12, 80, '#c33a5a', 1.5);
        RR(40, 40, 54, 68, 3, '#ffd400', 1.5); T('BURGER', 67, 52, '900 9px "Arial Black", Arial', '#c33'); E(67, 76, 18, 7, '#d9873a', 1.5); R(50, 82, 34, 4, '#5a2e12', 1); E(67, 90, 18, 5, '#d9873a', 1.5); T('KING OF', 67, 101, 'bold 6px Arial', '#c33');
        R(0, 176, W, 64, mix('#6b4a3a', '#2a1e1a', S.sky.night * 0.5), 2);
        // the bed
        R(10, 120, 12, 70, '#5a3a22', 2); RR(16, 150, 150, 40, 5, '#2f6fd6', 2); for (let x = 30; x < 166; x += 18) L([x, 152, x - 4, 188], '#4f8af0', 2); RR(26, 140, 40, 16, 6, '#f4f4f0', 2);
        // the telly, the console, the cans
        R(184, 152, 58, 30, '#4a3426', 2); R(178, 104, 70, 46, '#111', 2.5); R(205, 176, 16, 6, '#222', 1.5);
        let y = 228; for (let row = 4; row > 0; row--, y -= 13) for (let i = 0; i < row; i++) RR(270 + (4 - row) * 5 + i * 10, y - 12, 8, 12, 1.5, i % 2 ? '#c62828' : '#cfd6de', 1.2);
        RR(120, 206, 40, 20, 2, '#f2e3c4', 1.5); T('PIZZA', 140, 216, 'bold 6px Arial', '#c33');
        for (let i = 0; i < 12; i++) S.wins.push([i * 30, 0, 30, 6]);
      },
      fg(S, t, p) {
        // the LED strip
        for (let i = 0; i < 12; i++) { const on = clamp((p - S.order[i]) / 0.05, 0, 1); g.fillStyle = on ? `hsl(${(i * 30 + t * 60) % 360},90%,${45 + on * 20}%)` : '#2a2040'; g.fillRect(i * 30 + 1, 0, 28, 5); if (on) { g.fillStyle = `hsla(${(i * 30 + t * 60) % 360},90%,60%,${0.12 * on})`; g.fillRect(i * 30, 5, 30, 26); } }
        // the telly: a game on, flickering
        const f = Math.sin(t * 7) * 0.5 + 0.5; g.fillStyle = `rgb(${40 + f * 40},${90 + f * 60},${160 + f * 60})`; g.fillRect(181, 107, 64, 40);
        g.fillStyle = '#5fd35f'; g.fillRect(181, 136, 64, 11); C(195 + ((t * 30) % 40), 132 - Math.abs(Math.sin(t * 6)) * 10, 3, '#ffd400', 1);
        g.fillStyle = `rgba(120,170,255,${0.08 + 0.06 * f})`; g.beginPath(); g.moveTo(181, 147); g.lineTo(245, 147); g.lineTo(300, 240); g.lineTo(120, 240); g.closePath(); g.fill();
      },
    },
    // THE TEST GRID (developer mode): a grid floor rolling towards you and a spinning wire box
    grid: {
      bg(S) {
        R(0, 0, W, 110, '#e9ebee', 0); R(0, 110, W, 130, '#d5d8dd', 0);
        g.beginPath(); for (let i = -12; i <= 12; i++) { g.moveTo(180 + i * 4, 110); g.lineTo(180 + i * 60, 240); } g.strokeStyle = '#a9aeb6'; g.lineWidth = 1; g.stroke();
        T('TEST GRID', 180, 30, 'bold 14px ui-monospace, Menlo, Consolas, monospace', '#7d838c'); T('>_ DEVELOPER MODE', 180, 48, '8px ui-monospace, Menlo, Consolas, monospace', '#9aa0a8');
      },
      fg(S, t) {
        g.beginPath(); for (let i = 0; i < 10; i++) { const k = ((i + (t * 0.8) % 1) / 10), y = 110 + 130 * k * k; g.moveTo(0, y); g.lineTo(W, y); } g.strokeStyle = '#a9aeb6'; g.lineWidth = 1; g.stroke();
        const a = t * 0.9, cx = 180, cy = 84, s = 18, pts = [];
        for (const [x, y, z] of [[-1, -1, -1], [1, -1, -1], [1, 1, -1], [-1, 1, -1], [-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]]) { const X = x * Math.cos(a) - z * Math.sin(a), Z = x * Math.sin(a) + z * Math.cos(a), Y = y * Math.cos(0.5) - Z * Math.sin(0.5); pts.push([cx + X * s, cy + Y * s]); }
        g.beginPath(); for (const [i, j] of [[0, 1], [1, 2], [2, 3], [3, 0], [4, 5], [5, 6], [6, 7], [7, 4], [0, 4], [1, 5], [2, 6], [3, 7]]) { g.moveTo(pts[i][0], pts[i][1]); g.lineTo(pts[j][0], pts[j][1]); } g.strokeStyle = '#2a6df0'; g.lineWidth = 1.6; g.stroke();
      },
    },
  };

  // ---------------------------------------------------------------- this game's own touch, in front of the place
  function modeFx(S, t, mode) {
    const m = mode || '';
    if (m === 'snd') {      // THE VINDALOO: a curry pot with wires and a blinking light
      E(304, 222, 20, 7, '#7a3a12', 2); R(286, 206, 36, 16, '#9a4a18', 2); E(304, 206, 18, 5, '#c2611f', 2); L([292, 210, 284, 196, 296, 192], '#e53935', 1.5); L([316, 210, 324, 194, 312, 190], '#2a6df0', 1.5);
      RR(294, 210, 20, 8, 1.5, '#111', 1); const s = 40 - Math.floor(t) % 40; T('0:' + String(s).padStart(2, '0'), 304, 214.5, 'bold 6px ui-monospace, Menlo, monospace', '#ff4d4d');
      if (Math.floor(t * 3) % 2) { C(320, 200, 3, '#ff2a2a', 1); g.fillStyle = 'rgba(255,40,40,0.25)'; g.beginPath(); g.arc(320, 200, 9, 0, 7); g.fill(); }
      T('THE VINDALOO', 304, 234, '900 6px "Arial Black", Arial', '#ffd400', { stroke: 2 });
    } else if (m === 'prophunt') {      // a keg with eyes hopping about, and the seeker's toy gun's sights after it
      const hop = Math.abs(Math.sin(t * 4)) * 8, x = 70 + Math.sin(t * 0.8) * 24; RR(x - 10, 200 - hop, 20, 24, 4, '#9aa3ad', 2); L([x - 10, 206 - hop, x + 10, 206 - hop], INK, 1.5); L([x - 10, 218 - hop, x + 10, 218 - hop], INK, 1.5);
      C(x - 4, 210 - hop, 3, '#fff', 1); C(x + 4, 210 - hop, 3, '#fff', 1); C(x - 3.5 + Math.sin(t * 3), 210 - hop, 1.3, INK, 0); C(x + 4.5 + Math.sin(t * 3), 210 - hop, 1.3, INK, 0);
      const cx = 70 + Math.sin(t * 0.8 - 0.6) * 40 + Math.sin(t * 2.3) * 14, cy = 200 + Math.cos(t * 1.7) * 10; g.lineWidth = 2; g.strokeStyle = '#ff3b3b'; g.beginPath(); g.arc(cx, cy, 11, 0, 7); g.moveTo(cx - 16, cy); g.lineTo(cx - 5, cy); g.moveTo(cx + 5, cy); g.lineTo(cx + 16, cy); g.moveTo(cx, cy - 16); g.lineTo(cx, cy - 5); g.moveTo(cx, cy + 5); g.lineTo(cx, cy + 16); g.stroke();
      g.save(); g.translate(330, 214); g.rotate(-0.35 + Math.sin(t * 2) * 0.05); RR(-22, -6, 36, 10, 3, '#3fa34d', 2); R(14, -4, 6, 6, '#ff7a00', 1.5); RR(-14, 2, 8, 14, 2, '#2f7d3a', 2); g.restore();
    } else if (m === 'boss') {      // a GIANT one of the lads peering over the roofs, red eyes, stomping
      const bob = Math.abs(Math.sin(t * 1.6)) * 6, x = 318, y = 66 + bob; C(x, y, 40, '#f0c39c', 2.5); RR(x - 50, y + 30, 100, 70, 20, '#c62828', 2.5);
      for (const ex of [-14, 12]) { C(x + ex, y - 6, 7, '#fff', 1.5); C(x + ex - 2, y - 5, 3.5, '#e00', 0); }
      L([x - 22, y - 16, x - 6, y - 12], INK, 3); L([x + 4, y - 12, x + 20, y - 17], INK, 3); P([x - 14, y + 12, x + 12, y + 12, x - 1, y + 22], '#7a1010', 2);
      T('BOSS', x - 2, y + 54, '900 12px Impact, "Arial Black", sans-serif', '#ffd400', { stroke: 3 });
    } else if (/^imposter/.test(m)) {      // a vent with two eyes in it
      R(40, 210, 34, 14, '#5a5f68', 2); g.beginPath(); for (let i = 1; i < 5; i++) { g.moveTo(40, 210 + i * 2.8); g.lineTo(74, 210 + i * 2.8); } g.strokeStyle = INK; g.lineWidth = 1; g.stroke();
      if (Math.sin(t * 1.3) > -0.3) { C(51, 206, 2.5, '#ff3b3b', 0); C(62, 206, 2.5, '#ff3b3b', 0); }
      g.save(); g.translate(90, 214); g.rotate(-0.6); L([-2, 0, 10, 0], '#cfd6de', 3); L([-8, 0, -2, 0], '#5a3a22', 3); g.restore();
    } else if (m === 'date') {      // hearts floating up
      for (let i = 0; i < 5; i++) { const k = (t * 0.25 + i / 5) % 1, x = 180 + Math.sin(k * 8 + i) * 30 + (i - 2) * 22, y = 200 - k * 150, s = 3 + k * 3;
        g.fillStyle = `rgba(232,121,249,${1 - k})`; g.beginPath(); g.moveTo(x, y + s); g.bezierCurveTo(x - s * 2, y - s * 0.5, x - s, y - s * 2, x, y - s * 0.6); g.bezierCurveTo(x + s, y - s * 2, x + s * 2, y - s * 0.5, x, y + s); g.fill(); }
    } else if (m === 'sweep') {      // security after you
      const k = (t * 0.12 + 0.4) % 1, x = -70 + k * 420; walker(x, 226, 1.2, '#d8ff3a', t * 1.4, 1.1, 1);
    } else if (/^chonkoff|^eatoff/.test(m)) {      // a stopwatch ticking
      C(326, 42, 22, '#f4f4f0', 2.5); R(321, 14, 10, 6, '#c33', 1.5); const a = t * 2; L([326, 42, 326 + Math.sin(a) * 16, 42 - Math.cos(a) * 16], '#c33', 2.5); C(326, 42, 2.5, INK, 0);
    } else if (m === 'everyone') {      // food flying across (somebody's attacking)
      const k = (t * 0.45) % 1, x = 20 + k * 320, y = 200 - Math.sin(k * Math.PI) * 120; g.save(); g.translate(x, y); g.rotate(k * 9);
      E(0, -3, 9, 5, '#d9873a', 1.5); R(-9, -1, 18, 3, '#5a2e12', 1); E(0, 3, 9, 3.5, '#d9873a', 1.5); g.restore();
    } else if (/^runpub/.test(m)) {      // the OPEN sign
      if (Math.floor(t * 1.5) % 4) { RR(198, 126, 30, 10, 2, '#16080a', 1.5); T('OPEN', 213, 131.5, 'bold 7px Arial', '#ff4d6d'); }
    }
  }
  function weather(S, t) {
    const k = S.sky;
    if (k.rain || k.hail) { g.beginPath(); const n = 40 + 50 * (k.rain || 0.6), r = seeded(3); for (let i = 0; i < n; i++) { const x = (r() * (W + 40) + t * 60) % (W + 40) - 20, y = (r() * H + t * (k.hail ? 260 : 380)) % H; g.moveTo(x, y); g.lineTo(x - 3, y + (k.hail ? 3 : 9)); }
      g.strokeStyle = k.hail ? 'rgba(240,250,255,0.9)' : 'rgba(200,220,255,0.55)'; g.lineWidth = k.hail ? 2 : 1; g.stroke(); }
    if (k.snow) { const r = seeded(5); g.fillStyle = 'rgba(255,255,255,0.9)'; for (let i = 0; i < 60; i++) { const y = (r() * H + t * 22) % H, x = (r() * W + Math.sin(t + i) * 8 + W) % W; g.fillRect(x, y, 2, 2); } }
    if (k.storm && (t % 5) < 0.12) { g.fillStyle = 'rgba(255,255,255,0.5)'; g.fillRect(0, 0, W, H); }
    if (k.fog) { g.fillStyle = 'rgba(220,224,232,0.45)'; g.fillRect(0, 0, W, H); }
  }

  // ---------------------------------------------------------------- Ronnie, waddling past (his own canvas, moved by CSS)
  function drawRonnie(c) {
    const x = c.getContext('2d'); g = x; x.setTransform(c.width / 32, 0, 0, c.height / 44, 0, 0); x.clearRect(0, 0, 32, 44); x.lineJoin = 'round';
    L([12, 34, 11, 43], INK, 4); L([20, 34, 21, 43], INK, 4); R(8, 40, 6, 3, INK, 0); R(18, 40, 6, 3, INK, 0);
    RR(4, 15, 24, 23, 11, '#d93a3a', 1.6); E(16, 31, 11, 6, '#1e3a8a', 1.6); E(16, 27, 9, 7, 'rgba(255,255,255,0.12)', 0);
    C(16, 10, 7, '#f0c39c', 1.6); C(13.5, 9, 1, INK, 0); C(18.5, 9, 1, INK, 0); g.beginPath(); g.arc(16, 11.5, 2.5, 0.2, Math.PI - 0.2); g.lineWidth = 1; g.strokeStyle = INK; g.stroke();
    L([26, 22, 30, 17], INK, 3); E(29, 14, 4, 2.4, '#d9873a', 1.2); R(25.5, 14.5, 7, 1.4, '#5a2e12', 0);      // (a burger, obviously)
  }

  // ---------------------------------------------------------------- running it
  let cv = null, bg = null, raf = 0, S = null, last = 0, t0 = 0, k = 1;
  function frame(now) {
    raf = 0; const ls = document.getElementById('loadscreen'); if (!S || !cv || !ls || !ls.classList.contains('on') || document.hidden) return;
    raf = requestAnimationFrame(frame); if (now - last < 32) return; last = now;      // (30 a second is plenty)
    const t = (now - t0) / 1000, p = bar.prog(now); g = cv.getContext('2d');
    g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(bg, 0, 0); g.setTransform(k, 0, 0, k, 0, 0); g.lineJoin = 'round';
    if (S.mode === 'boss' && Math.sin(t * 3.2) > 0.97) g.translate(Math.sin(t * 90) * 1.5, 0);      // (his stomp shakes it)
    try { const pl = PLACES[S.place] || PLACES.pub; pl.fg(S, t, p); modeFx(S, t, S.mode); weather(S, t); } catch (e) { console.warn('loadart', e); S = null; }
  }
  function start(canvas, place, mode) {
    cv = canvas; if (!cv) return; S = { place: PLACES[place] ? place : 'pub', mode, sky: readSky(), wins: [], order: [] };
    k = Math.min(2, Math.max(1, window.devicePixelRatio || 1)); cv.width = W * k; cv.height = H * k;
    bg = bg || document.createElement('canvas'); bg.width = W * k; bg.height = H * k; g = bg.getContext('2d'); g.setTransform(k, 0, 0, k, 0, 0); g.lineJoin = 'round';
    try { PLACES[S.place].bg(S); } catch (e) { console.warn('loadart', e); }
    const r = seeded(11), n = S.wins.length, idx = S.wins.map((_, i) => [r(), i]).sort((a, b) => a[0] - b[0]); idx.forEach(([, i], j) => { S.order[i] = 0.06 + 0.86 * j / Math.max(1, n); });
    if (S.place === 'bedroom') S.order = S.order.map((_, i) => 0.06 + 0.86 * i / n);      // (the LED strip comes on along the wall)
    const rc = document.getElementById('ls-ron'); if (rc) { rc.width = 64; rc.height = 88; drawRonnie(rc); }
    t0 = performance.now(); last = 0; wake();
  }
  function wake() { if (!raf && S) raf = requestAnimationFrame(frame); }
  function stop() { if (raf) cancelAnimationFrame(raf); raf = 0; S = null; for (const c of [cv, bg, document.getElementById('ls-ron')]) if (c) { c.width = c.height = 1; } }      // (their memory back straight away)
  document.addEventListener('visibilitychange', wake);

  // ---------------------------------------------------------------- THE PINT: real loading, creeping on between the steps
  const bar = {
    from: 0, to: 0, at: 0, dur: 1, full: false,
    el: () => document.getElementById('ls-fill'),
    now() { const f = this.el(); if (!f) return 0; try { const m = getComputedStyle(f).transform; if (!m || m === 'none') return 0; return clamp(1 + new DOMMatrixReadOnly(m).m41 / (f.offsetWidth || 1), 0, 1); } catch (e) { return 0; } },
    set(p, secs) { const f = this.el(); if (!f) return; f.style.transition = secs ? `transform ${secs.toFixed(2)}s cubic-bezier(.15,.85,.35,1)` : 'none'; f.style.transform = `translateX(${((p - 1) * 100).toFixed(2)}%)`; },
    // (what the picture shows: an estimate of the pint, close enough for the lights)
    prog(now) { const x = clamp((now - this.at) / (this.dur * 1000), 0, 1); return this.full ? 1 : this.from + (this.to - this.from) * (1 - Math.pow(1 - x, 3)); },
    reset() { this.full = false; this.from = this.to = 0.02; this.at = performance.now(); this.dur = 1; const f = this.el(); if (f) { this.set(0.02, 0); void f.offsetWidth; } },
    // real: how far it really is; cap: as far as it may creep before the next step; secs: how long that creep takes
    step(real, cap, secs) {
      if (this.full) return; const cur = this.now(), to = clamp(Math.max(cap, real, cur), 0, 0.99);
      if (to <= this.to + 1e-4 && real <= cur) return;      // (already heading further than that)
      this.from = cur; this.to = to; this.at = performance.now(); this.dur = Math.max(0.3, secs); this.set(to, this.dur);
    },
    done() { this.full = true; this.set(1, 0); },
  };
  window.LoadArt = { start, stop, wake, bar, places: Object.keys(PLACES), _draw: (now) => { last = 0; frame(now || performance.now() + 1e5); } };
})();
