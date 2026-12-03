// THE LOADING SCREEN'S PICTURE AND ITS PINT (loaded before menu.js, a plain script).
// The place you're going to, on one small 2D canvas (320x200 at most 2x): its picker card's own drawing (howto.js
// drawArt / PLACE_ART, from the owner's photos), with its windows lighting up one by one as it loads, dusk or night and
// the weather you picked, and this game's own touch (the toy gun, the boss...). 30 frames a second at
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
    if (m === 'prophunt') {      // a keg with eyes hopping about, and the seeker's toy gun's sights after it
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

  // ---------------------------------------------------------------- running it
  // (the card's picture is drawn once into a copy: the Oysterfleet's every brick and board is ~50ms of drawing in software,
  // far too much for each frame while the level loads. Each frame is that copy plus the moving bits: the clouds, the
  // card's own life (howto.js PLACE_LIFE: Ronnie and the lads, birds, steam, signs), the lights coming on, the weather)
  let cv = null, bg = null, raf = 0, S = null, last = 0, t0 = 0, k = 1;
  function life(S, t) {
    if (OUTSIDE[S.place]) for (let i = 0; i < 2; i++) { const x = ((t * (5 + i * 3) + i * 170) % 420) - 60, y = 18 + i * 16;
      g.fillStyle = `rgba(255,255,255,${0.85 - S.sky.night * 0.6})`; g.beginPath(); g.arc(x, y, 9, 0, 7); g.arc(x + 10, y - 5, 10, 0, 7); g.arc(x + 21, y, 8, 0, 7); g.fill(); }
    if (window.__howto && window.__howto.life) window.__howto.life(g, 'place', S.place, { t: t + 3 });
  }
  function draw(now) {
    const t = (now - t0) / 1000, p = bar.prog(now);
    try {
      g = cv.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(bg, 0, 0); g.save(); g.setTransform(k, 0, 0, k, 0, 0); g.lineJoin = 'round';
      g.beginPath(); if (S.vr && g.roundRect) g.roundRect(0, 0, W, H, 14); else g.rect(0, 0, W, H); g.clip(); life(S, t);
      if (S.mode === 'boss' && Math.sin(t * 3.2) > 0.97) g.translate(Math.sin(t * 90) * 1.5, 0);      // (his stomp shakes it)
      overlay(S, t, p); g.save(); g.scale(W / 360, H / 240); modeFx(S, t, S.mode); g.restore(); weather(S, t); g.restore();
    } catch (e) { console.warn('loadart', e); S = null; }
  }
  function frame(now) {
    raf = 0; const ls = document.getElementById('loadscreen'); if (!S || !cv || !ls || !ls.classList.contains('on') || document.hidden) return;
    raf = requestAnimationFrame(frame); if (now - last < 32) return; last = now;      // (30 a second is plenty)
    draw(now);
  }

  // ---------------------------------------------------------------- THE WHOLE PAGE: the scene around the picture
  // (like the owner's Christmas game's loading screen: not a picture in a box but a world filling the screen. The place's
  // own sky is carried up to the top edge and its ground down to the bottom, in its colours at the time of day you picked;
  // rooftops behind, kerbs and hedges in front, panning at different speeds; a plane with a banner, birds, a car, Ronnie
  // and a mate walking past. All drawn once when the screen comes up: after that only CSS moves them)
  const HZ = { pub: 0.76, garden: 0.79, shop: 0.75, restaurant: 0.83, bedroom: 0.7, grid: 0.35 };      // (where the ground starts, down the picture)
  const BANNER = [[/^snd/, 'WHO LEFT THE BAG HERE?'], [/^prophunt/, 'READY OR NOT...'], [/^boss/, 'BOSS FIGHT TONIGHT'], [/^imposter/, 'TRUST NOBODY'], [/^date/, 'TABLE FOR TWO'],
    [/^sweep/, 'SUPERMARKET SWEEP'], [/^chonkoff|^eatoff/, '60 SECONDS. EAT.'], [/^runpub/, 'LAST ORDERS AT 11'], [/^bbq/, 'BURGERS NEARLY DONE'], [/^roam/, 'ALL YOU CAN EAT'], [/./, 'ALL YOU CAN EAT']];
  const NIGHTC = [6, 10, 40], mix = (a, b, f) => a.map((v, i) => Math.round(v + (b[i] - v) * f)), rgb = (c) => `rgb(${c[0]},${c[1]},${c[2]})`;
  function avgRow(c, y) { const d = c.getContext('2d').getImageData(0, Math.max(0, Math.min(c.height - 1, y)), c.width, 1).data; let r = 0, gg = 0, b = 0, n = 0;
    for (let i = 0; i < d.length; i += 16) { r += d[i]; gg += d[i + 1]; b += d[i + 2]; n++; } return [r / n, gg / n, b / n].map(Math.round); }
  const $ = (id) => document.getElementById(id);
  function sprite(c, w, h, f) { const r = Math.min(2, window.devicePixelRatio || 1); c.width = Math.max(1, Math.round(w * r)); c.height = Math.max(1, Math.round(h * r)); c.style.width = w + 'px'; c.style.height = h + 'px';
    const x = c.getContext('2d'); x.setTransform(r, 0, 0, r, 0, 0); x.clearRect(0, 0, w, h); x.lineJoin = 'round'; g = x; f(x); return x; }
  function dim(x, w, h, a) { if (a < 0.02) return; x.save(); x.globalCompositeOperation = 'source-atop'; x.fillStyle = `rgba(${NIGHTC},${a})`; x.fillRect(0, 0, w, h); x.restore(); }
  function scene() {
    const ls = $('loadscreen'), sc = ls && ls.querySelector('.lss'); if (!sc || !S || S.vr || !bg) return;
    const P = window.__howto && window.__howto.parts, vw = innerWidth, vh = innerHeight, up = vh >= vw, out = OUTSIDE[S.place] || S.place === 'restaurant', sk = S.sky;
    const dark = OUTSIDE[S.place] ? Math.max(sk.night * 0.62, sk.grey * 0.3) : 0, night = OUTSIDE[S.place] || S.place === 'restaurant' ? Math.max(sk.night, S.place === 'restaurant' ? 1 : 0) : 0;
    // ---- where the picture goes: as wide as the phone (a little wider, so it can pan), or as tall as fits on a wide screen
    const aw = Math.round(Math.min(vw * 1.25, vh * (up ? 0.42 : 0.84) * 1.6)), ah = Math.round(aw / 1.6);
    const gy = up ? Math.round(vh * 0.66) : Math.round(vh - Math.max(54, vh * 0.1)), ay = gy - ah, hz = ay + ah * (HZ[S.place] || 0.75);
    const pan = aw > vw ? Math.min((aw - vw) / 2 - 1, aw * 0.08) : Math.min(vw * 0.02, 20);
    // (real sizes: each picture's px to a metre at its front edge, from its doors and storeys; people and cars in front of it are
    // that, a little nearer: Ronnie 1.8 m, a car 4.5 m, the plane bigger than any of them)
    const PXM = { pub: 13, garden: 19, shop: 19, restaurant: 29 }, mpx = aw / W * (PXM[S.place] || 18), rh = Math.round(Math.min(vh * 0.13, 1.8 * mpx * 1.12));
    // ---- the colours: the picture's own sky at its top edge and its ground at the bottom, dusk and night laid over them like the picture's
    let top = avgRow(bg, 2), bot = avgRow(bg, bg.height - 2);
    if (OUTSIDE[S.place] && sk.dusk > 0.05) { top = mix(top, [255, 120, 60], 0.22 * sk.dusk); bot = mix(bot, [255, 120, 60], 0.22 * sk.dusk); }
    top = mix(top, NIGHTC, Math.min(0.85, dark * 1.25)); bot = mix(bot, NIGHTC, dark);
    ls.style.setProperty('--sky1', rgb(top)); ls.style.setProperty('--sky0', rgb(mix(top, [12, 22, 70], out ? 0.38 : 0.25))); ls.style.setProperty('--gnd', rgb(bot)); ls.style.setProperty('--gnd2', rgb(mix(bot, [0, 0, 0], 0.5)));
    ls.style.setProperty('--ay', (ay + ah * 0.1) + 'px'); ls.style.setProperty('--gy', gy + 'px');
    // ---- the picture itself, faded into the sky at the top (and into the scene at the sides on a wide screen)
    const art = sc.querySelector('.lsart'); Object.assign(art.style, { left: Math.round((vw - aw) / 2) + 'px', top: ay + 'px', width: aw + 'px', height: ah + 'px' }); art.style.setProperty('--pa', pan.toFixed(1) + 'px');
    const mk = aw < vw - 2 ? 'linear-gradient(180deg, transparent, #000 16%), linear-gradient(90deg, transparent, #000 8%, #000 92%, transparent)' : 'linear-gradient(180deg, transparent, #000 16%)';
    art.style.webkitMaskImage = art.style.maskImage = mk; art.style.webkitMaskComposite = 'source-in'; art.style.maskComposite = 'intersect';
    sc.querySelector('.lsground').style.top = (gy - 1) + 'px';
    // ---- the sky's things
    const st = sc.querySelector('.lsstars'); st.style.opacity = out && night > 0.5 && sk.grey < 0.5 ? Math.min(1, night) : 0;
    const sun = sc.querySelector('.lssun'), moon = night > 0.5, room = ay > 110;
    sun.style.display = out && room && sk.grey < 0.45 ? 'block' : 'none'; sun.classList.toggle('moon', moon); Object.assign(sun.style, { right: '9%', top: Math.round(Math.max(up ? 0.045 * vh + 78 : 12, ay * 0.52)) + 'px' });
    const cl = out ? (sk.grey > 0.3 ? 'rgba(200,206,216,0.95)' : `rgba(255,255,255,${0.92 - night * 0.65})`) : 'transparent';
    sc.querySelectorAll('.lscl').forEach((c, i) => { c.style.setProperty('--cl', cl); c.style.top = Math.round(up ? (i ? ay * 0.62 - 50 : ay * 0.3) : vh * (i ? 0.2 : 0.06)) + 'px'; c.style.display = out ? '' : 'none'; });
    // the plane and its banner
    const pl = sc.querySelector('.lsplane'), birds = sc.querySelector('.lsbirds'); pl.style.display = birds.style.display = out ? '' : 'none';
    if (out && P) { const txt = (BANNER.find(([re]) => re.test(S.mode || '')) || BANNER[BANNER.length - 1])[1], bh = up ? 26 : 22, fs = bh * 0.56;
      const mc = document.createElement('canvas').getContext('2d'); mc.font = `900 ${fs}px "Arial Black", Arial, sans-serif`; const tw = Math.ceil(mc.measureText(txt).width) + 24;
      const ps = Math.min(rh * 2.8, vw * 0.42, 190) / 60, pw = Math.ceil(tw + 30 + 68 * ps), ph = Math.ceil(Math.max(bh + 22, 32 * ps)), py = ph / 2, pcx = tw + 30 + 34 * ps;      // (the plane: near three times a person's height long)
      sprite($('ls-plane'), pw, ph, (x) => {
        x.strokeStyle = 'rgba(40,30,20,0.8)'; x.lineWidth = 1.2; x.beginPath(); x.moveTo(tw, py); x.lineTo(pcx - 31 * ps, py + ps); x.stroke();
        x.save(); x.translate(0, py - bh / 2 - 6);
        x.fillStyle = '#fff6df'; x.beginPath(); x.moveTo(0, 6); for (let i = 0; i <= 8; i++) x.lineTo(tw * i / 8, 6 + (i % 2) * 2); x.lineTo(tw, bh + 6); for (let i = 8; i >= 0; i--) x.lineTo(tw * i / 8, bh + 6 + (i % 2) * 2); x.closePath(); x.fill();
        x.strokeStyle = '#c62828'; x.lineWidth = 2; x.stroke(); x.fillStyle = '#c62828'; x.font = `900 ${fs}px "Arial Black", Arial, sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(txt, tw / 2, bh / 2 + 7); x.restore();
        // a little high-winged two-seater, side on: yellow, a red stripe, the windows, the struts and wheels, the propeller a blur
        x.save(); x.translate(pcx, py); x.scale(ps, ps); x.lineJoin = 'round';
        x.fillStyle = '#e8a000'; x.beginPath(); x.moveTo(-29, -2); x.lineTo(-33, -15); x.lineTo(-26, -15); x.lineTo(-18, -4); x.fill();
        x.fillStyle = '#ffc21a'; x.beginPath(); x.moveTo(-31, -1); x.quadraticCurveTo(-20, -6, 0, -6.5); x.lineTo(20, -7); x.quadraticCurveTo(29, -6, 30.5, 0); x.quadraticCurveTo(28.5, 4.5, 18, 5); x.lineTo(-10, 4); x.quadraticCurveTo(-25, 2, -31, 1); x.closePath(); x.fill();
        x.fillStyle = '#c62828'; x.fillRect(-28, -0.6, 56, 2); x.fillStyle = '#9fd0ff'; x.beginPath(); x.moveTo(3, -6.2); x.lineTo(16, -6.8); x.lineTo(19.5, -2); x.lineTo(4, -2); x.closePath(); x.fill(); x.fillStyle = '#ffc21a'; x.fillRect(10.5, -6.8, 1.2, 4.8);
        x.fillStyle = '#e8a000'; x.beginPath(); x.ellipse(-26, -0.5, 7, 1.4, 0, 0, 7); x.fill(); x.beginPath(); x.roundRect ? x.roundRect(-3, -10, 27, 3.2, 1.5) : x.rect(-3, -10, 27, 3.2); x.fill();
        x.strokeStyle = '#9a6a00'; x.lineWidth = 0.8; x.beginPath(); x.moveTo(15, -7.5); x.lineTo(9, 3); x.moveTo(13, 4); x.lineTo(15, 10); x.moveTo(-26, 2); x.lineTo(-27, 4); x.stroke();
        x.fillStyle = '#222'; x.beginPath(); x.arc(15, 10.5, 2.3, 0, 7); x.fill(); x.beginPath(); x.arc(-27, 4.5, 1, 0, 7); x.fill();
        x.fillStyle = 'rgba(60,60,60,0.4)'; x.beginPath(); x.ellipse(32, 0, 1.6, 11, 0, 0, 7); x.fill(); x.fillStyle = '#333'; x.beginPath(); x.arc(31.2, 0, 1.8, 0, 7); x.fill();
        if (night > 0.5) { x.fillStyle = '#ff3b3b'; x.beginPath(); x.arc(-32, -15, 1.4, 0, 7); x.fill(); }
        x.restore();
        dim(x, pw, ph, Math.min(0.5, dark * 0.6)); }); pl.dataset.len = Math.round(66 * ps);
      pl.style.setProperty('--plw', pw + 'px'); pl.style.top = Math.round(up ? Math.max(0.045 * vh + 84, ay * 0.42) : Math.max(64, vh * 0.17)) + 'px';
      birds.style.top = Math.round(up ? ay * 0.72 : vh * 0.28) + 'px'; if (night > 0.6) birds.style.display = 'none'; }
    // ---- the rooftops and trees far behind (seen at the sides on a wide screen)
    const fp = pan * 0.4, far = $('ls-far'), fw = vw + 2 * fp + 8, fh = Math.round(ah * 0.62), fb = aw < vw - 2 ? hz : ay + ah * 0.3;
    Object.assign(far.style, { left: Math.round(-fp - 4) + 'px', top: Math.round(fb - fh + 4) + 'px', display: out ? '' : 'none' }); far.style.setProperty('--pa', fp.toFixed(1) + 'px');
    if (out) sprite(far, fw, fh, (x) => { const c1 = rgb(mix(mix(top, bot, 0.4), NIGHTC, 0.25)), c2 = rgb(mix(mix(top, bot, 0.6), NIGHTC, 0.35)); let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
      x.fillStyle = c1; for (let X = -20; X < fw; X += 30 + r() * 40) { const w = 40 + r() * 50, h = fh * (0.35 + r() * 0.4); x.fillRect(X, fh - h, w, h); x.beginPath(); x.moveTo(X - 4, fh - h); x.lineTo(X + w / 2, fh - h - 16 - r() * 12); x.lineTo(X + w + 4, fh - h); x.fill(); }
      x.fillStyle = c2; for (let X = 0; X < fw; X += 50 + r() * 70) { const rr = 14 + r() * 16; x.beginPath(); x.arc(X, fh - rr * 0.6, rr, 0, 7); x.arc(X + rr * 0.8, fh - rr * 0.9, rr * 0.9, 0, 7); x.fill(); x.fillRect(X - rr, fh - rr * 0.6, rr * 2.6, rr * 0.6); }
      if (night > 0.4) { x.fillStyle = 'rgba(255,214,120,0.8)'; for (let i = 0; i < fw / 40; i++) x.fillRect(r() * fw, fh * (0.45 + r() * 0.45), 3, 4); } });
    if (S.place === 'bedroom') { const wh = Math.round(ah * 0.9); Object.assign(far.style, { left: Math.round(-fp - 4) + 'px', top: Math.round(ay + ah * 0.12 - wh) + 'px', display: '' });
      sprite(far, fw, wh, (x) => { const kx = aw / W; x.fillStyle = 'rgba(255,255,255,0.05)'; for (let X = ((vw - aw) / 2 + fp + 4) % (24 * kx) - 24 * kx; X < fw; X += 24 * kx) x.fillRect(X, 0, 12 * kx, wh);
        const sx = fw * 0.62, sy = wh * 0.78; x.fillStyle = '#6b4a2e'; x.fillRect(sx - 70, sy, 140, 8); x.fillStyle = '#4a3020'; x.fillRect(sx - 60, sy + 8, 6, 14); x.fillRect(sx + 54, sy + 8, 6, 14);
        x.fillStyle = '#e0b000'; x.beginPath(); x.moveTo(sx - 40, sy); x.lineTo(sx - 46, sy - 10); x.lineTo(sx - 26, sy - 10); x.lineTo(sx - 32, sy); x.fill(); x.beginPath(); x.ellipse(sx - 36, sy - 24, 14, 14, 0, 0, Math.PI); x.fill(); x.fillRect(sx - 50, sy - 26, 28, 3);      // (a trophy: EATING, presumably)
        if (P) P.burger(x, sx + 20, sy - 12, 30); x.fillStyle = '#034694'; x.fillRect(sx + 40, sy - 30, 22, 30); x.fillStyle = '#fff'; x.fillRect(sx + 44, sy - 24, 14, 3);
        x.strokeStyle = 'rgba(30,20,40,0.7)'; x.lineWidth = 1.5; x.beginPath(); x.moveTo(0, wh * 0.45); for (let X = 0; X <= fw; X += 60) x.quadraticCurveTo(X + 30, wh * 0.45 + 22, X + 60, wh * 0.45); x.stroke();
        for (let X = 15; X < fw; X += 30) { const y = wh * 0.45 + 11 * Math.sin(((X % 60) / 60) * Math.PI) + 4; x.fillStyle = ['#ff5a6e', '#ffd27a', '#5ad6ff', '#6cf09a'][(X / 30 | 0) % 4]; x.beginPath(); x.arc(X, y, 3.5, 0, 7); x.fill(); x.globalAlpha = 0.25; x.beginPath(); x.arc(X, y, 9, 0, 7); x.fill(); x.globalAlpha = 1; } }); }
    // ---- the near side: kerb, road, hedges, lamps (pans the most)
    const band = vh - gy, tall = band > 150, fpn = pan * 1.6, fore = $('ls-fore'), ow = vw + 2 * fpn + 8, oy = Math.round(ah * 0.55), oh = band + oy;
    Object.assign(fore.style, { left: Math.round(-fpn - 4) + 'px', top: (gy - oy) + 'px' }); fore.style.setProperty('--pa', fpn.toFixed(1) + 'px');
    const roadY = tall ? oy + band * 0.34 : 0;
    sprite(fore, ow, oh, (x) => foreground(x, S.place, ow, oh, oy, band, tall, roadY, bot, dark, night));
    // ---- a car going by (in the road in front on a phone; across the picture's own car park on a wide screen)
    const car = sc.querySelector('.lscar'), cw = Math.round(Math.min(vw * 0.75, 4.5 * mpx * 1.25)), cy = tall ? gy + roadY - oy + 22 : gy + band * 0.62;
    car.style.display = out && P && S.place !== 'grid' ? '' : 'none';
    if (out && P) { const colr = ['#c62828', '#1e4ea8', '#f2c200', '#2e7d32', '#f2f2f2'][Math.floor(Math.random() * 5)], s = cw / 68, chh = Math.ceil(26 * s), bw = dark > 0.3 ? Math.round(cw * 1.15) : 0;
      sprite($('ls-car'), cw + bw, chh, (x) => { x.save(); x.translate(cw / 2 + bw, chh - 1.5 * s); x.scale(-1, 1); P.car(x, 0, 0, colr, s, { lit: dark > 0.3 ? 1 : 0 }); x.restore(); dim(x, cw + bw, chh, dark * 0.45); });
      car.style.top = Math.round(cy - chh) + 'px'; car.style.setProperty('--cw', (cw + bw) + 'px'); }
    // ---- Ronnie with a burger (steaming) and a mate with the pints, walking past
    const walkY = tall ? gy + band * 0.22 : vh - 6, ron = sc.querySelector('.lsron');
    ron.style.display = 'none';      // (in the bedroom he's in bed, on the test grid he's T-posing: no walking past)
    if (P && OUTSIDE[S.place]) {      // (at La Grande Portion, Ronnie and Chloe are in the picture, walking in)
      const RW = Math.round(rh * 1.05), MW = Math.round(rh * 0.85);
      let hand = [0, 0];
      // (each one a strip of WN walk-cycle frames side by side, stepped through by CSS: lscycle in index.html. The cycle's
      // time is set so the planted foot keeps pace with the ground going by: no moonwalking)
      const WN = 8, wp = (k) => k / WN * Math.PI * 2;
      sprite($('ls-ron'), RW * WN, rh * 1.04, (x) => { for (let k = 0; k < WN; k++) { x.save(); x.translate(k * RW, 0);
        const hd = P.fig(x, RW / 2, rh * 1.02, rh, { ...P.RONNIE, walk: wp(k), la: 0.3, ra: 2.45, dir: 1, mouth: k < WN / 2 ? 'open' : 'smile' }); P.burger(x, hd.r[0] + rh * 0.02, hd.r[1] - rh * 0.02, rh * 0.2, -0.2); if (!k) hand = hd.r; x.restore(); }
        dim(x, RW * WN, rh * 1.04, dark * 0.45); });
      sprite($('ls-mate'), MW * WN, rh, (x) => { const h = rh * 0.92; for (let k = 0; k < WN; k++) { x.save(); x.translate(k * MW, 0);
        const hd = P.fig(x, MW / 2, rh - 2, h, { shirt: '#2e7d32', hair: '#c8a050', skin: P.SK[0], walk: wp(k), la: 0.55, ra: 2.2, dir: 1, mouth: 'open' });
        P.pint(x, hd.l[0], hd.l[1] + h * 0.06, h * 0.17, '#3a1a0a'); P.pint(x, hd.r[0], hd.r[1] + h * 0.04, h * 0.17); x.restore(); }
        dim(x, MW * WN, rh, dark * 0.45); });
      ron.style.setProperty('--wc', Math.max(0.6, Math.min(1.6, 0.6 * rh / ((vw + MW + RW + 20) / 17))).toFixed(2) + 's');
      const R = ron.querySelector('.fig.r'), M = ron.querySelector('.fig.m'); Object.assign(R.style, { left: Math.round(MW + rh * 0.05) + 'px', width: RW + 'px', height: (rh * 1.04) + 'px' }); Object.assign(M.style, { left: '0px', width: MW + 'px', height: rh + 'px' });
      ron.querySelectorAll('.puff').forEach((pf) => { pf.style.left = Math.round(MW + rh * 0.05 + hand[0] - 5) + 'px'; pf.style.top = Math.round(rh * 1.04 - (rh * 1.04 - hand[1]) - rh * 1.04 - 12) + 'px'; });
      Object.assign(ron.style, { top: Math.round(walkY) + 'px', width: Math.round(MW + RW + rh * 0.05) + 'px', display: '' }); ron.style.setProperty('--rw', Math.round(MW + RW + rh * 0.05) + 'px'); }
    // ---- the weather you picked, over all of it
    const wx = sc.querySelector('.lswx'); wx.style.display = out && (sk.rain || sk.hail || sk.snow) ? 'block' : 'none'; wx.classList.toggle('snow', !!sk.snow); wx.querySelector('b').style.display = sk.storm ? '' : 'none';
    sc.querySelector('.lsfog').style.display = out && sk.fog ? 'block' : 'none';
    return { aw, ah, ay, gy };
  }
  // the ground in front of the place, drawn once (in CSS pixels): oy is where the picture's ground meets it
  function foreground(x, place, w, h, oy, band, tall, roadY, bot, dark, night) {
    const P = window.__howto && window.__howto.parts, ground = rgb(bot), r0 = (() => { let s = 5; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
    const lampAt = (X, foot, hh) => { x.fillStyle = '#2a2e36'; x.fillRect(X - 2.5, foot - hh, 5, hh); x.fillRect(X - 2.5, foot - hh, 22, 4); x.fillStyle = '#3a3e46'; x.fillRect(X + 10, foot - hh + 3, 14, 6);
      if (night > 0.3 || dark > 0.3) { const gl = x.createRadialGradient(X + 17, foot - hh + 10, 2, X + 17, foot - hh + 30, hh * 0.9); gl.addColorStop(0, 'rgba(255,220,140,0.6)'); gl.addColorStop(1, 'rgba(255,220,140,0)'); x.fillStyle = gl; x.beginPath(); x.moveTo(X + 10, foot - hh + 8); x.lineTo(X - hh * 0.35, foot); x.lineTo(X + 34 + hh * 0.35, foot); x.lineTo(X + 24, foot - hh + 8); x.fill(); } };
    const hedge = (X, Y, n, col = '#3c7a2e') => { for (let i = 0; i < n; i++) { x.fillStyle = col; x.beginPath(); x.arc(X + i * 16, Y - (i % 2) * 3, 13, 0, 7); x.fill(); x.fillStyle = 'rgba(255,255,255,0.08)'; x.beginPath(); x.arc(X + i * 16 - 4, Y - 6 - (i % 2) * 3, 5, 0, 7); x.fill(); }
      x.fillStyle = col; x.fillRect(X - 13, Y, n * 16 + 10, 14); for (let i = 0; i < n; i++) if (r0() > 0.6) { x.fillStyle = ['#ff5fa8', '#fff', '#ffd84a'][i % 3]; x.beginPath(); x.arc(X + i * 16, Y - 6, 2, 0, 7); x.fill(); } };
    if (place === 'bedroom' || place === 'grid') {
      x.fillStyle = ground; x.fillRect(0, oy, w, h - oy);
      if (place === 'grid') { x.strokeStyle = 'rgba(90,96,104,0.6)'; x.lineWidth = 1; for (let X = -w; X < w * 2; X += 40) { x.beginPath(); x.moveTo(w / 2 + (X - w / 2) * 0.6, oy); x.lineTo(X, h); x.stroke(); } for (let y = oy + 10; y < h; y += 10 + (y - oy) * 0.3) { x.beginPath(); x.moveTo(0, y); x.lineTo(w, y); x.stroke(); } return; }
      x.strokeStyle = 'rgba(0,0,0,0.22)'; x.lineWidth = 1.5; for (let y = oy + 8; y < h; y += 12 + (y - oy) * 0.12) { x.beginPath(); x.moveTo(0, y); x.lineTo(w, y); x.stroke(); }
      x.fillStyle = '#7a1f2b'; x.beginPath(); x.ellipse(w * 0.55, oy + (h - oy) * 0.32, w * 0.22, (h - oy) * 0.14, 0, 0, 7); x.fill(); x.strokeStyle = '#c9a24a'; x.lineWidth = 2; x.stroke();
      x.fillStyle = '#6a1b9a'; x.beginPath(); x.ellipse(w * 0.12, h - 20, 44, 30, 0, Math.PI, 0); x.fill(); x.fillRect(w * 0.12 - 44, h - 20, 88, 20);      // (a beanbag)
      for (let i = 0; i < 4; i++) { x.fillStyle = ['#c62828', '#39ff14', '#1e88e5'][i % 3]; x.save(); x.translate(w * 0.8 + i * 16, h - 14 - (i % 2) * 6); x.rotate(i === 3 ? 1.4 : 0); x.fillRect(-6, -16, 12, 16); x.restore(); }
      return; }
    // outside: a kerb where the picture's ground ends, then (on a phone) a road, then the near pavement and the hedges
    x.fillStyle = '#b8b6b0'; x.fillRect(0, oy, w, 5); x.fillStyle = 'rgba(0,0,0,0.25)'; x.fillRect(0, oy + 5, w, 2);
    if (tall) {
      x.fillStyle = '#9a9a96'; x.fillRect(0, oy + 7, w, roadY - oy - 30); x.strokeStyle = 'rgba(0,0,0,0.15)'; for (let X = 0; X < w; X += 34) { x.beginPath(); x.moveTo(X, oy + 7); x.lineTo(X - 6, roadY - 23); x.stroke(); }
      x.fillStyle = '#d8d6d0'; x.fillRect(0, roadY - 24, w, 5);
      const rg = x.createLinearGradient(0, roadY - 19, 0, roadY + 40); rg.addColorStop(0, '#4a4e55'); rg.addColorStop(1, '#3a3d43'); x.fillStyle = rg; x.fillRect(0, roadY - 19, w, 60);
      x.fillStyle = '#f2f2f2'; for (let X = 10; X < w; X += 46) x.fillRect(X, roadY + 9, 24, 3);
      x.fillStyle = '#d8d6d0'; x.fillRect(0, roadY + 41, w, 6); x.fillStyle = '#a8a6a0'; x.fillRect(0, roadY + 47, w, h - roadY - 47);
      x.strokeStyle = 'rgba(0,0,0,0.12)'; for (let X = 0; X < w; X += 40) { x.beginPath(); x.moveTo(X, roadY + 47); x.lineTo(X - 14, h); x.stroke(); }
    } else { x.fillStyle = ground; x.fillRect(0, oy + 7, w, h - oy - 7); }
    const near = h - 8, lf = tall ? roadY - 21 : near, lh = tall ? Math.min(oy + band * 0.2, 230) : Math.min(oy * 0.9, 200);
    if (place === 'shop') { for (let X = 30; X < w; X += 70) { x.fillStyle = '#ffd400'; x.fillRect(X, near - 26, 8, 26); x.fillStyle = '#222'; x.fillRect(X, near - 20, 8, 4); }
      if (P) { x.strokeStyle = '#8a929c'; x.lineWidth = 2.5; for (let i = 0; i < 4; i++) { const X = w - 120 + i * 10; x.beginPath(); x.moveTo(X, near - 30); x.lineTo(X + 26, near - 30); x.lineTo(X + 22, near - 12); x.lineTo(X + 4, near - 12); x.closePath(); x.stroke(); } } }
    else if (place === 'garden') { x.fillStyle = '#a8553c'; x.fillRect(0, near - 26, w, 26); x.fillStyle = 'rgba(0,0,0,0.18)'; for (let y = near - 22; y < near; y += 7) x.fillRect(0, y, w, 1.2); x.fillStyle = '#c8c4bc'; x.fillRect(0, near - 30, w, 5); hedge(10, near - 38, 6); hedge(w - 110, near - 38, 6, '#2f6b26'); }
    else { hedge(14, near - 14, 5); hedge(w - 96, near - 14, 6, '#2f6b26'); }
    if (place === 'restaurant') { x.save(); x.translate(w * 0.78, near); x.fillStyle = '#3a2416'; x.beginPath(); x.moveTo(-22, 0); x.lineTo(-14, -60); x.lineTo(14, -60); x.lineTo(22, 0); x.lineTo(16, 0); x.lineTo(10, -54); x.lineTo(-10, -54); x.lineTo(-16, 0); x.fill();
      x.fillStyle = '#1a1a1a'; x.fillRect(-12, -56, 24, 40); x.fillStyle = '#fff'; x.font = '900 7px "Arial Black", Arial'; x.textAlign = 'center'; x.fillText('TODAY:', 0, -44); x.fillText('EVERY-', 0, -33); x.fillText('THING', 0, -23); x.restore(); }
    lampAt(w * 0.07, lf, lh); lampAt(w * 0.66, lf, lh * 0.94);
  }

  function start(canvas, place, mode) {
    cv = canvas; if (!cv || !window.__howto) return; S = { place: WINS[place] || place === 'grid' ? place : 'pub', mode, sky: readSky(), order: [], vr: !!(window.ronnieHero && window.ronnieHero.inVR) };
    const box = !S.vr && innerWidth ? Math.min(innerWidth * 1.25, innerHeight * (innerHeight >= innerWidth ? 0.42 : 0.84) * 1.6) : 320;
    k = S.vr ? Math.min(2, Math.max(1, window.devicePixelRatio || 1)) : Math.min(2.5, Math.max(1, box * Math.min(3, window.devicePixelRatio || 1) / W)); k = Math.round(k * 4) / 4; cv.width = W * k; cv.height = H * k;
    cv.getContext('2d', { willReadFrequently: true });      // (a CPU canvas: no graphics-chip canvas to set up while the level's 3D is loading)
    const n = (WINS[S.place] || []).length, r = seeded(11);
    (WINS[S.place] || []).map((_, i) => [S.place === 'bedroom' ? i : r(), i]).sort((a, b) => a[0] - b[0]).forEach(([, i], j) => { S.order[i] = 0.06 + 0.86 * j / Math.max(1, n); });      // (the LED strip comes on along the wall)
    if (!bg) { bg = document.createElement('canvas'); bg.getContext('2d', { willReadFrequently: true }); }      // (drawn on the CPU: thousands of little bricks are far quicker there than sent one by one to the graphics chip)
    bg.width = cv.width; bg.height = cv.height; window.__howto.drawArt(bg, 'place', S.place, { t: 0, still: true });      // (the place's card picture: howto.js, without its people: they move, in life())
    try { scene(); } catch (e) { console.warn('loading scene', e); }
    t0 = performance.now(); last = 0; draw(t0); wake();
  }
  let rsz = 0; addEventListener('resize', () => { clearTimeout(rsz); rsz = setTimeout(() => { const ls = $('loadscreen'); if (S && ls && ls.classList.contains('on')) try { scene(); } catch (e) {} }, 150); });
  function wake() { if (!raf && S) raf = requestAnimationFrame(frame); }
  function stop() { if (raf) cancelAnimationFrame(raf); raf = 0; S = null; for (const c of [cv, bg, ...['ls-ron', 'ls-mate', 'ls-far', 'ls-fore', 'ls-car', 'ls-plane'].map($)]) if (c) { c.width = c.height = 1; } }      // (their memory back straight away)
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
