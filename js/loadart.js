// THE LOADING SCREEN'S PICTURE AND ITS PINT (loaded before menu.js, a plain script).
// The place you're going to, on one small 2D canvas (320x200 at most 2x): its picker card's own drawing (howto.js
// drawArt / PLACE_ART, from the owner's photos), with its windows lighting up one by one as it loads, dusk or night and
// the weather you picked, and this game's own touch (the curry bomb, the toy gun, the boss...). 30 frames a second at
// most, only while the screen is up and the page is showing. Ronnie waddling past is his own little canvas moved by CSS,
// and the pint is CSS too: both keep moving while the level is being built, when the page itself can't draw anything.
// THE PINT follows the real loading (LoadArt.step(real, cap, secs) from menu.js and main.js: the models arriving, the
// level being built, the first frame) and creeps on towards the next step between them; it only ever goes up, and it's
// full the moment the game's ready (the GO step). No WebGL, no pictures, no emoji on the canvas.
(function () {
  const W = 320, H = 200, INK = '#1b1226';
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const seeded = (s) => () => (s = (s * 16807) % 2147483647) / 2147483647;

  // ---- drawing helpers (logical 320x200 like the picker cards; thick ink outlines)
  let g = null;
  const shape = (fill, f, lw = 2) => { g.beginPath(); f(); if (fill) { g.fillStyle = fill; g.fill(); } if (lw) { g.lineWidth = lw; g.strokeStyle = INK; g.stroke(); } };
  const R = (x, y, w, h, fill, lw) => shape(fill, () => g.rect(x, y, w, h), lw);
  const RR = (x, y, w, h, r, fill, lw) => shape(fill, () => { g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }, lw);
  const P = (pts, fill, lw) => shape(fill, () => { g.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]); g.closePath(); }, lw);
  const C = (x, y, r, fill, lw) => shape(fill, () => g.arc(x, y, r, 0, Math.PI * 2), lw);
  const E = (x, y, rx, ry, fill, lw) => shape(fill, () => g.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2), lw);
  const L = (pts, col, lw = 1) => { g.beginPath(); g.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]); g.lineWidth = lw; g.strokeStyle = col; g.stroke(); };
  const T = (s, x, y, font, fill, o = {}) => { g.font = font; g.textAlign = o.align || 'center'; g.textBaseline = 'middle'; if (o.stroke) { g.lineWidth = o.stroke; g.strokeStyle = INK; g.lineJoin = 'round'; g.strokeText(s, x, y); } g.fillStyle = fill; g.fillText(s, x, y); };

  // ---- the time of day and weather you picked (WEATHER & TIME, kept on this device; ?wx= / ?tod= for tests)
  function readSky() {
    let w = 'auto', tm = 'cycle', tod = 0.36;
    try { const sv = JSON.parse(localStorage.getItem('rs_wx') || '{}'); if (sv.w) w = sv.w; if (sv.t) tm = sv.t; } catch (e) {}
    try { const q = new URLSearchParams(location.search); if (q.get('wx')) w = q.get('wx'); if (q.get('tm')) tm = q.get('tm'); if (q.get('tod') != null && isFinite(+q.get('tod'))) { tm = 'fixed'; tod = ((+q.get('tod') % 1) + 1) % 1; } } catch (e) {}
    const TIMES = { dawn: 0.243, morning: 0.36, noon: 0.5, afternoon: 0.63, dusk: 0.757, night: 0.88, midnight: 0 }; if (TIMES[tm] != null) tod = TIMES[tm];
    const sun = -Math.cos(tod * Math.PI * 2);
    return { night: clamp((0.12 - sun) / 0.32, 0, 1), dusk: clamp(1 - Math.abs(sun - 0.05) / 0.3, 0, 1),
      rain: { drizzle: 0.35, rain: 0.65, heavy: 1, storm: 0.9 }[w] || 0, snow: w === 'snow' ? 1 : 0, hail: w === 'hail' ? 1 : 0, storm: w === 'storm',
      grey: { cloudy: 0.2, overcast: 0.5, fog: 0.4, drizzle: 0.45, rain: 0.5, heavy: 0.6, storm: 0.65, snow: 0.4, hail: 0.55 }[w] || 0, fog: w === 'fog' ? 1 : 0 };
  }
  // ---- the place itself is the picker card's own drawing (howto.js PLACE_ART, from the owner's photos), 320x200. On top:
  // its windows lighting up one by one as it loads (they glow at night), dusk and night over the outdoor places
  const WINS = {
    pub: [[196, 81, 18, 14], [220, 81, 18, 14], [244, 81, 18, 14], [268, 81, 18, 14], [292, 81, 18, 14], [140, 34, 20, 12], [166, 62, 18, 14], [45, 41, 14, 10], [71, 41, 14, 10], [20, 72, 14, 18], [100, 122, 20, 22], [24, 118, 10, 9], [162, 118, 10, 9]],
    garden: [[36, 80, 26, 18], [92, 80, 18, 18], [150, 80, 24, 18], [206, 80, 14, 18], [36, 122, 26, 24], [92, 122, 30, 24]],
    shop: Array.from({ length: 10 }, (_, i) => [156 + i * 15, 94, 15, 56]),
    restaurant: [[44, 94, 20, 42], [104, 94, 20, 42], [196, 94, 20, 42], [256, 94, 20, 42], [146, 100, 28, 30]],
    bedroom: Array.from({ length: 12 }, (_, i) => [i * W / 12, 0, W / 12, 5]),      // (an LED strip along the top of the wall)
  };
  const OUTSIDE = { pub: 1, garden: 1, shop: 1 };
  function overlay(S, t, p) {
    const k = S.sky, out = OUTSIDE[S.place], dark = out ? Math.max(k.night * 0.62, k.grey * 0.3) : 0;
    if (out && k.dusk > 0.05) { g.fillStyle = `rgba(255,120,60,${0.22 * k.dusk})`; g.fillRect(0, 0, W, H); }
    if (dark > 0.01) { const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, `rgba(6,10,40,${Math.min(0.85, dark * 1.25)})`); gr.addColorStop(1, `rgba(6,10,40,${dark})`); g.fillStyle = gr; g.fillRect(0, 0, W, H);
      if (k.night > 0.5 && k.grey < 0.5) { g.fillStyle = `rgba(255,255,240,${k.night - 0.4})`; const r = seeded(7); for (let i = 0; i < 30; i++) g.fillRect(r() * W, r() * 40, 1, 1); } }
    const wins = WINS[S.place] || [];
    for (let i = 0; i < wins.length; i++) { const [x, y, w, h] = wins[i], on = clamp((p - S.order[i]) / 0.05, 0, 1); if (!on) continue;
      if (S.place === 'bedroom') { g.fillStyle = `hsl(${(i * 30 + t * 60) % 360},90%,${45 + on * 20}%)`; g.fillRect(x + 1, y, w - 2, h); g.fillStyle = `hsla(${(i * 30 + t * 60) % 360},90%,60%,${0.12 * on})`; g.fillRect(x, y + h, w, 24); continue; }
      const glow = out ? 0.25 + 0.65 * Math.max(k.night, dark) : 0.3;
      g.fillStyle = `rgba(255,214,120,${on * glow})`; g.fillRect(x, y, w, h);
      if (dark > 0.3) { g.fillStyle = `rgba(255,200,110,${on * 0.14 * dark})`; g.fillRect(x - 5, y - 5, w + 10, h + 10); } }
  }
  function walker(x, y, s, shirt, t, fat = 1, dir = -1) {
    const sw = Math.sin(t * 9) * 3 * s, bob = Math.abs(Math.cos(t * 9)) * 1.2 * s;
    L([x, y - 8 * s, x + sw, y], INK, 3 * s); L([x, y - 8 * s, x - sw, y], INK, 3 * s);
    RR(x - 5 * fat * s, y - 20 * s - bob, 10 * fat * s, 13 * s, 4 * s, shirt, 1.5);
    C(x + dir * 0.5 * s, y - 24 * s - bob, 4 * s, '#f0c39c', 1.5);
  }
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
  // (the card's picture is drawn once into a copy: the Oysterfleet's every brick and board is ~50ms of drawing in software,
  // far too much for each frame while the level loads. Each frame is that copy plus the moving bits below)
  let cv = null, bg = null, raf = 0, S = null, last = 0, t0 = 0, k = 1;
  const DOOR = { pub: [110, 146], shop: [231, 150], restaurant: [160, 166], garden: [186, 157] };
  function life(S, t) {
    if (OUTSIDE[S.place]) for (let i = 0; i < 2; i++) { const x = ((t * (5 + i * 3) + i * 170) % 420) - 60, y = 18 + i * 16;
      g.fillStyle = `rgba(255,255,255,${0.85 - S.sky.night * 0.6})`; g.beginPath(); g.arc(x, y, 9, 0, 7); g.arc(x + 10, y - 5, 10, 0, 7); g.arc(x + 21, y, 8, 0, 7); g.fill(); }
    const d = DOOR[S.place]; if (!d) return;      // (punters wandering in from the right)
    for (let i = 0; i < 2; i++) { const u = (t * 0.06 + i * 0.5) % 1, x = W + 20 - u * (W + 20 - d[0]) * 1.15; if (x < d[0] + 2) continue;
      walker(x, d[1] + 4, 0.8, ['#2b8a3e', '#c33', '#ffb703'][(i + Math.floor(t * 0.06 + i * 0.5)) % 3], t + i, i ? 1.3 : 1); }
  }
  function draw(now) {
    const t = (now - t0) / 1000, p = bar.prog(now);
    try {
      g = cv.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(bg, 0, 0); g.save(); g.setTransform(k, 0, 0, k, 0, 0); g.lineJoin = 'round';
      g.beginPath(); g.roundRect ? g.roundRect(0, 0, W, H, 14) : g.rect(0, 0, W, H); g.clip(); life(S, t);
      if (S.mode === 'boss' && Math.sin(t * 3.2) > 0.97) g.translate(Math.sin(t * 90) * 1.5, 0);      // (his stomp shakes it)
      overlay(S, t, p); g.save(); g.scale(W / 360, H / 240); modeFx(S, t, S.mode); g.restore(); weather(S, t); g.restore();
    } catch (e) { console.warn('loadart', e); S = null; }
  }
  function frame(now) {
    raf = 0; const ls = document.getElementById('loadscreen'); if (!S || !cv || !ls || !ls.classList.contains('on') || document.hidden) return;
    raf = requestAnimationFrame(frame); if (now - last < 32) return; last = now;      // (30 a second is plenty)
    draw(now);
  }
  function start(canvas, place, mode) {
    cv = canvas; if (!cv || !window.__howto) return; S = { place: WINS[place] || place === 'grid' ? place : 'pub', mode, sky: readSky(), order: [] };
    k = Math.min(2, Math.max(1, window.devicePixelRatio || 1)); cv.width = W * k; cv.height = H * k;
    cv.getContext('2d', { willReadFrequently: true });      // (a CPU canvas: no graphics-chip canvas to set up while the level's 3D is loading)
    const n = (WINS[S.place] || []).length, r = seeded(11);
    (WINS[S.place] || []).map((_, i) => [S.place === 'bedroom' ? i : r(), i]).sort((a, b) => a[0] - b[0]).forEach(([, i], j) => { S.order[i] = 0.06 + 0.86 * j / Math.max(1, n); });      // (the LED strip comes on along the wall)
    if (!bg) { bg = document.createElement('canvas'); bg.getContext('2d', { willReadFrequently: true }); }      // (drawn on the CPU: thousands of little bricks are far quicker there than sent one by one to the graphics chip)
    bg.width = cv.width; bg.height = cv.height; window.__howto.drawArt(bg, 'place', S.place, { t: 0 });      // (the place's card picture: howto.js)
    const rc = document.getElementById('ls-ron'); if (rc) { rc.width = 64; rc.height = 88; drawRonnie(rc); }
    t0 = performance.now(); last = 0; draw(t0); wake();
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
  window.LoadArt = { start, stop, wake, bar, places: ['pub', 'shop', 'garden', 'restaurant', 'bedroom', 'grid'], _frame: () => S && draw(performance.now()) };      // (_frame: tests)
})();
