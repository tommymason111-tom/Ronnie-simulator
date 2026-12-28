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
    let w = 'clear', tm = 'cycle', tod = 0.36;
    try { const sv = JSON.parse(localStorage.getItem('rs_wx') || '{}'); if (sv.t) tm = sv.t; } catch (e) {}
    try { const q = new URLSearchParams(location.search); if (q.get('tm')) tm = q.get('tm'); if (q.get('tod') != null && isFinite(+q.get('tod'))) { tm = 'fixed'; tod = ((+q.get('tod') % 1) + 1) % 1; } } catch (e) {}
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
    g.save(); g.globalCompositeOperation = 'source-atop';      // (tints only the place itself: its sky is clear, the page's sky shows through, 2026-12-04)
    if (out && k.dusk > 0.05) { g.fillStyle = `rgba(255,120,60,${0.22 * k.dusk})`; g.fillRect(0, 0, W, H); }
    if (dark > 0.01) { const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, `rgba(6,10,40,${Math.min(0.85, dark * 1.25)})`); gr.addColorStop(1, `rgba(6,10,40,${dark})`); g.fillStyle = gr; g.fillRect(0, 0, W, H);
    }
    g.restore();
    const wins = WINS[S.place] || [];
    for (let i = 0; i < wins.length; i++) { const [x, y, w, h] = wins[i], on = clamp((p - S.order[i]) / 0.05, 0, 1); if (!on) continue;
      if (S.place === 'bedroom') { g.fillStyle = `hsl(${(i * 30 + t * 60) % 360},90%,${45 + on * 20}%)`; g.fillRect(x + 1, y, w - 2, h); g.fillStyle = `hsla(${(i * 30 + t * 60) % 360},90%,60%,${0.12 * on})`; g.fillRect(x, y + h, w, 24); continue; }
      const glow = out ? 0.25 + 0.65 * Math.max(k.night, dark) : 0.3;
      g.fillStyle = `rgba(255,214,120,${on * glow})`; g.fillRect(x, y, w, h);
      if (dark > 0.3) { g.fillStyle = `rgba(255,200,110,${on * 0.14 * dark})`; g.fillRect(x - 5, y - 5, w + 10, h + 10); } }
  }
  // ---------------------------------------------------------------- this game's own touch, in front of the place
  function modeFx(S, t, mode) {      // (no food flying across any more, and nobody walking past at another size: the owner, 2026-12-04)
    const m = mode || '';
    if (m === 'prophunt') {      // a keg with eyes hopping about, and the seeker's toy gun's sights after it
      const hop = Math.abs(Math.sin(t * 4)) * 8, x = 70 + Math.sin(t * 0.8) * 24; RR(x - 10, 200 - hop, 20, 24, 4, '#9aa3ad', 2); L([x - 10, 206 - hop, x + 10, 206 - hop], INK, 1.5); L([x - 10, 218 - hop, x + 10, 218 - hop], INK, 1.5);
      C(x - 4, 210 - hop, 3, '#fff', 1); C(x + 4, 210 - hop, 3, '#fff', 1); C(x - 3.5 + Math.sin(t * 3), 210 - hop, 1.3, INK, 0); C(x + 4.5 + Math.sin(t * 3), 210 - hop, 1.3, INK, 0);
      const cx = 70 + Math.sin(t * 0.8 - 0.6) * 40 + Math.sin(t * 2.3) * 14, cy = 200 + Math.cos(t * 1.7) * 10; g.lineWidth = 2; g.strokeStyle = '#ff3b3b'; g.beginPath(); g.arc(cx, cy, 11, 0, 7); g.moveTo(cx - 16, cy); g.lineTo(cx - 5, cy); g.moveTo(cx + 5, cy); g.lineTo(cx + 16, cy); g.moveTo(cx, cy - 16); g.lineTo(cx, cy - 5); g.moveTo(cx, cy + 5); g.lineTo(cx, cy + 16); g.stroke();
      g.save(); g.translate(330, 214); g.rotate(-0.35 + Math.sin(t * 2) * 0.05); RR(-22, -6, 36, 10, 3, '#3fa34d', 2); R(14, -4, 6, 6, '#ff7a00', 1.5); RR(-14, 2, 8, 14, 2, '#2f7d3a', 2); g.restore();
    } else if (/^boss/.test(m)) {      // a GIANT one of the lads peering over the roofs, red eyes, stomping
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
    } else if (/^bulkoff|^eatoff/.test(m)) {      // a stopwatch ticking
      C(326, 42, 22, '#f4f4f0', 2.5); R(321, 14, 10, 6, '#c33', 1.5); const a = t * 2; L([326, 42, 326 + Math.sin(a) * 16, 42 - Math.cos(a) * 16], '#c33', 2.5); C(326, 42, 2.5, INK, 0);
    } else if (/^runpub/.test(m)) {      // the OPEN sign
      if (Math.floor(t * 1.5) % 4) { RR(198, 126, 30, 10, 2, '#16080a', 1.5); T('OPEN', 213, 131.5, 'bold 7px Arial', '#ff4d6d'); }
    }
  }
  function weather(S, t) {
    const k = S.sky;
    if (k.rain || k.hail) { g.beginPath(); const n = 40 + 50 * (k.rain || 0.6), r = seeded(3); for (let i = 0; i < n; i++) { const x = (r() * (W + 40) + t * 60) % (W + 40) - 20, y = (r() * H + t * (k.hail ? 260 : 380)) % H; g.moveTo(x, y); g.lineTo(x - 3, y + (k.hail ? 3 : 9)); }
      g.strokeStyle = k.hail ? 'rgba(240,250,255,0.9)' : 'rgba(200,220,255,0.55)'; g.lineWidth = k.hail ? 2 : 1; g.stroke(); }
    if (k.snow) { const r = seeded(5); g.fillStyle = 'rgba(255,255,255,0.9)'; for (let i = 0; i < 60; i++) { const y = (r() * H + t * 22) % H, x = (r() * W + Math.sin(t + i) * 8 + W) % W; g.fillRect(x, y, 2, 2); } }
    if (k.storm && (t % 5) < 0.12) { g.save(); g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(255,255,255,0.5)'; g.fillRect(0, 0, W, H); g.restore(); }
    if (k.fog) { g.save(); g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(220,224,232,0.45)'; g.fillRect(0, 0, W, H); g.restore(); }
  }

  // ---------------------------------------------------------------- running it
  // (the card's picture is drawn once into a copy: the Oysterfleet's every brick and board is ~50ms of drawing in software,
  // far too much for each frame while the level loads. Each frame is that copy plus the moving bits: the clouds, the
  // card's own life (howto.js PLACE_LIFE: Ronnie and the lads, birds, steam, signs), the lights coming on, the weather)
  let cv = null, bg = null, raf = 0, S = null, last = 0, t0 = 0, k = 1;
  function life(S, t) {
    if (!S.vr && S.place !== 'grid') return;      // (on the page the place's life is the moving scene below, people and all, moved by the compositor: drawn here it froze while the level built, 2026-12-04)
    if (OUTSIDE[S.place]) for (let i = 0; i < 2; i++) { const x = ((t * (5 + i * 3) + i * 170) % 420) - 60, y = 18 + i * 16;
      g.fillStyle = `rgba(255,255,255,${0.85 - S.sky.night * 0.6})`; g.beginPath(); g.arc(x, y, 9, 0, 7); g.arc(x + 10, y - 5, 10, 0, 7); g.arc(x + 21, y, 8, 0, 7); g.fill(); }
    if (window.__howto && window.__howto.life) window.__howto.life(g, 'place', S.place, { t: t + 3, load: 1 });
  }
  function draw(now) {
    const t = (now - t0) / 1000, p = bar.prog(now);
    try {
      g = cv.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height); g.drawImage(bg, 0, 0); g.save(); g.setTransform(k, 0, 0, k, 0, S.up * k); g.lineJoin = 'round';
      g.beginPath(); if (S.vr && g.roundRect) g.roundRect(0, -S.up, W, H + S.up, 14); else g.rect(0, -S.up, W, H + S.up); g.clip(); life(S, t);
      if (/^boss/.test(S.mode) && Math.sin(t * 3.2) > 0.97) g.translate(Math.sin(t * 90) * 1.5, 0);      // (his stomp shakes it)
      g.save(); window.__howto.zoomTo(g, S.place); overlay(S, t, p); g.restore(); g.save(); g.scale(W / 360, H / 240); modeFx(S, t, S.mode); g.restore(); g.save(); g.translate(0, -S.up); g.scale(1, (H + S.up) / H); weather(S, t); g.restore(); g.restore();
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
  const NIGHTC = [6, 10, 40], mix = (a, b, f) => a.map((v, i) => Math.round(v + (b[i] - v) * f)), rgb = (c) => `rgb(${c[0]},${c[1]},${c[2]})`;
  function avgRow(c, y) { const d = c.getContext('2d').getImageData(0, Math.max(0, Math.min(c.height - 1, y)), c.width, 1).data; let r = 0, gg = 0, b = 0, n = 0;
    for (let i = 0; i < d.length; i += 16) { r += d[i]; gg += d[i + 1]; b += d[i + 2]; n++; } return [r / n, gg / n, b / n].map(Math.round); }
  const $ = (id) => document.getElementById(id);
  function sprite(c, w, h, f) { const r = Math.min(2, window.devicePixelRatio || 1); c.width = Math.max(1, Math.round(w * r)); c.height = Math.max(1, Math.round(h * r)); c.style.width = w + 'px'; c.style.height = h + 'px';
    const x = c.getContext('2d', { willReadFrequently: true }); x.setTransform(r, 0, 0, r, 0, 0); x.clearRect(0, 0, w, h); x.lineJoin = 'round'; g = x; f(x); return x; }
  function dim(x, w, h, a) { if (a < 0.02) return; x.save(); x.globalCompositeOperation = 'source-atop'; x.fillStyle = `rgba(${NIGHTC},${a})`; x.fillRect(0, 0, w, h); x.restore(); }
  function scene() {
    const ls = $('loadscreen'), sc = ls && ls.querySelector('.lss'); if (!sc || !S || S.vr || !bg) return;
    const P = window.__howto && window.__howto.parts, vw = innerWidth, vh = innerHeight, up = vh >= vw, out = OUTSIDE[S.place] || S.place === 'restaurant', sk = S.sky;
    const dark = OUTSIDE[S.place] ? Math.max(sk.night * 0.62, sk.grey * 0.3) : 0, night = OUTSIDE[S.place] || S.place === 'restaurant' ? Math.max(sk.night, S.place === 'restaurant' ? 1 : 0) : 0;
    // ---- where the picture goes: as wide as the phone (a little wider, so it can pan), or as tall as fits on a wide screen
    // (the pint and the funny line sit on clear ground below the scene: nothing that moves crosses them, the owner's rule; so
    // the scene's ground line stays above the pint)
    const barEl = ls.querySelector('.lsbar'), barTop = barEl ? barEl.getBoundingClientRect().top : vh, card = ls.querySelector('.lscard');
    if (card) card.style.top = '';      // (back to where the page puts it, then moved down into the sky below)
    let cardB = card ? card.getBoundingClientRect().bottom : 0;
    let aw = Math.round(Math.min(vw * (up ? 1 : 1.42), vh * (up ? 0.52 : 0.84) * 1.6)), ah = Math.round(aw / 1.6);
    const gy = Math.min(up ? Math.round(vh * 0.66) : Math.round(vh - Math.max(54, vh * 0.1)), Math.round(barTop - 8));
    if (ah > gy) { ah = gy; aw = Math.round(ah * 1.6); }      // (a short wide screen: the picture's top at the top of the screen)
    { const sub = card && card.querySelector('.lsp'), gap = sub ? (parseFloat(getComputedStyle(sub).lineHeight) || 18) * 1.2 : 18, fit = (gy - cardB - gap) / ((1 + S.up / H) * Math.max(0.05, 1 - (S.btop || 0)));
      if (card && ah > fit && fit > 40) { ah = Math.floor(fit); aw = Math.round(ah * 1.6); } }      // (and the building's roof under the title, a line clear of it, the owner 2026-12-06)
    const ay = gy - ah, hz = ay + ah * (HZ[S.place] || 0.75);
    const pan = 0;      // (the camera stays still: only the people and things in the scene move, the owner 2026-12-03)
    // ---- the colours: the picture's own sky at its top edge and its ground at the bottom, dusk and night laid over them like the picture's
    // (the outdoor pictures are drawn with a clear, see-through sky, so the page's sky takes their own clear-sky blue: 2026-12-04)
    const CLEAR = { pub: [79, 143, 224], garden: [79, 134, 216], shop: [47, 127, 224] };
    let top = CLEAR[S.place] ? CLEAR[S.place].slice() : avgRow(bg, 2 + Math.round(S.up * k)), bot = avgRow(bg, bg.height - 2);
    if (OUTSIDE[S.place] && sk.dusk > 0.05) { top = mix(top, [255, 120, 60], 0.22 * sk.dusk); bot = mix(bot, [255, 120, 60], 0.22 * sk.dusk); }
    top = mix(top, NIGHTC, Math.min(0.85, dark * 1.25)); bot = mix(bot, NIGHTC, dark);
    ls.style.setProperty('--sky1', rgb(top)); ls.style.setProperty('--sky0', rgb(mix(top, [12, 22, 70], out ? 0.38 : 0.25))); ls.style.setProperty('--gnd', rgb(bot)); ls.style.setProperty('--gnd2', rgb(mix(bot, [0, 0, 0], 0.5)));
    ls.style.setProperty('--ay', (ay + ah * 0.1) + 'px'); ls.style.setProperty('--gy', gy + 'px');
    // ---- the picture itself, faded into the sky at the top (and into the scene at the sides on a wide screen)
    const art = sc.querySelector('.lsart'), upx = ah * S.up / H; Object.assign(art.style, { left: Math.round((vw - aw) / 2) + 'px', top: (ay - upx) + 'px', width: aw + 'px', height: (ah + upx) + 'px' }); art.dataset.up = upx.toFixed(2); art.style.setProperty('--pa', pan.toFixed(1) + 'px');
    // (no longer faded out at the sides on a wide screen: the street carries on either side of it instead, below; the owner
    // 2026-12-08: "on other devices they look weird and fade out at the sides", make them look like the iPhone's)
    const mk = 'linear-gradient(180deg, transparent, #000 3%)';
    art.style.webkitMaskImage = art.style.maskImage = mk;
    sc.querySelector('.lsground').style.top = (gy - 1) + 'px';
    // ---- LOADING and the place's name: down from under the notch, into the middle of the sky above the building (the
    // owner, 2026-12-06), at least a line of the name clear of its highest roof or chimney, and never over the middle of an
    // upright phone's screen (its top 30% at most)
    S.title = { ay, ah, upx, up, vh, vw, sunOn: !!(out && ay > 110 && sk.grey < 0.45), sun0: Math.round(Math.max(up ? 0.045 * vh + 78 : 12, ay * 0.52)) }; cardB = placeTitle();
    if (card && window.ResizeObserver && !card.__ro) { card.__ro = new ResizeObserver(() => { if (S && S.title) placeTitle(); }); card.__ro.observe(card); }
    // ---- the sky's things
    const st = sc.querySelector('.lsstars'); st.style.opacity = out && night > 0.5 && sk.grey < 0.5 ? Math.min(1, night) : 0;
    const sun = sc.querySelector('.lssun'), moon = night > 0.5, room = ay > 110;
    sun.classList.toggle('moon', moon); sun.style.right = '9%';
    const cl = out ? (sk.grey > 0.3 ? 'rgba(200,206,216,0.95)' : `rgba(255,255,255,${0.92 - night * 0.65})`) : 'transparent';
    sc.querySelectorAll('.lscl').forEach((c, i) => { c.style.setProperty('--cl', cl); c.style.top = Math.round(up ? cardB + 4 + (i ? Math.max(0, ay - cardB - 100) * 0.7 : 0) : vh * (i ? 0.2 : 0.06)) + 'px'; c.style.display = 'none'; });      // (clear skies, no clouds: the owner, 2026-12-04)
    // (no plane, and no birds: no animals on the loading screens but the two dogs at Lewis's, the owner 2026-12-06)
    // ---- the rooftops and trees far behind (seen at the sides on a wide screen)
    const fp = pan * 0.4, far = $('ls-far'), fw = vw + 2 * fp + 8, fb = aw < vw - 2 ? hz : ay + ah * 0.3;
    // (behind the buildings and lower than their roofs, so it never looks to sit on them: the owner, 2026-12-06)
    const btop = ay - upx + (S.btop || 0) * (ah + upx), fh = Math.round(Math.min(ah * 0.62, fb + 4 - btop - ah * 0.1)), sky2 = out && fh >= 12;
    Object.assign(far.style, { left: Math.round(-fp - 4) + 'px', top: Math.round(fb - fh + 4) + 'px', display: sky2 ? '' : 'none' }); far.style.setProperty('--pa', fp.toFixed(1) + 'px');
    if (sky2) sprite(far, fw, fh, (x) => { const c1 = rgb(mix(mix(top, bot, 0.4), NIGHTC, 0.25)), c2 = rgb(mix(mix(top, bot, 0.6), NIGHTC, 0.35)); let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
      x.fillStyle = c1; for (let X = -20; X < fw; X += 30 + r() * 40) { const w = 40 + r() * 50, h = fh * (0.35 + r() * 0.4); x.fillRect(X, fh - h, w, h); x.beginPath(); x.moveTo(X - 4, fh - h); x.lineTo(X + w / 2, fh - h - 16 - r() * 12); x.lineTo(X + w + 4, fh - h); x.fill(); }
      x.fillStyle = c2; for (let X = 0; X < fw; X += 50 + r() * 70) { const rr = 14 + r() * 16; x.beginPath(); x.arc(X, fh - rr * 0.6, rr, 0, 7); x.arc(X + rr * 0.8, fh - rr * 0.9, rr * 0.9, 0, 7); x.fill(); x.fillRect(X - rr, fh - rr * 0.6, rr * 2.6, rr * 0.6); }
      if (night > 0.4) { x.fillStyle = 'rgba(255,214,120,0.8)'; for (let i = 0; i < fw / 40; i++) x.fillRect(r() * fw, fh * (0.45 + r() * 0.45), 3, 4); } });
    let roomArt = null; if (S.place === 'bedroom') { const wh = Math.round(ah * 0.9); Object.assign(far.style, { left: Math.round(-fp - 4) + 'px', top: Math.round(ay + ah * 0.12 - wh) + 'px', display: '' });
      sprite(far, fw, wh, roomArt = (x) => { const kx = aw / W; x.fillStyle = 'rgba(255,255,255,0.05)'; for (let X = ((vw - aw) / 2 + fp + 4) % (24 * kx) - 24 * kx; X < fw; X += 24 * kx) x.fillRect(X, 0, 12 * kx, wh);
        const sx = fw * (up ? 0.62 : 0.88), sy = wh * 0.78; x.fillStyle = '#6b4a2e'; x.fillRect(sx - 70, sy, 140, 8); x.fillStyle = '#4a3020'; x.fillRect(sx - 60, sy + 8, 6, 14); x.fillRect(sx + 54, sy + 8, 6, 14);
        x.fillStyle = '#e0b000'; x.beginPath(); x.moveTo(sx - 40, sy); x.lineTo(sx - 46, sy - 10); x.lineTo(sx - 26, sy - 10); x.lineTo(sx - 32, sy); x.fill(); x.beginPath(); x.ellipse(sx - 36, sy - 24, 14, 14, 0, 0, Math.PI); x.fill(); x.fillRect(sx - 50, sy - 26, 28, 3);      // (a trophy: EATING, presumably)
        x.fillStyle = '#034694'; x.fillRect(sx + 40, sy - 30, 22, 30); x.fillStyle = '#fff'; x.fillRect(sx + 44, sy - 24, 14, 3);
        x.strokeStyle = 'rgba(30,20,40,0.7)'; x.lineWidth = 1.5; x.beginPath(); x.moveTo(0, wh * 0.45); for (let X = 0; X <= fw; X += 60) x.quadraticCurveTo(X + 30, wh * 0.45 + 22, X + 60, wh * 0.45); x.stroke();
        for (let X = 15; X < fw; X += 30) { const y = wh * 0.45 + 11 * Math.sin(((X % 60) / 60) * Math.PI) + 4; x.fillStyle = ['#ff5a6e', '#ffd27a', '#5ad6ff', '#6cf09a'][(X / 30 | 0) % 4]; x.beginPath(); x.arc(X, y, 3.5, 0, 7); x.fill(); x.globalAlpha = 0.25; x.beginPath(); x.arc(X, y, 9, 0, 7); x.fill(); x.globalAlpha = 1; } }); }
    // ---- a wide screen: the place carries on either side of the picture, as far as the screen goes (its ground, row by row,
    // and the next buildings along the street, in the picture's own style), so it fills the screen like on an upright phone
    const side = $('ls-side'), sst = Math.round(ay - upx), ssh = Math.round(gy - sst + 2);
    if (side) { if (aw < vw - 2) { Object.assign(side.style, { left: '0px', top: sst + 'px', display: '' }); side.style.webkitMaskImage = side.style.maskImage = mk;
      sprite(side, vw, ssh, (x) => street(x, vw, ssh, sst, Math.round((vw - aw) / 2), aw, ah, ay, upx, dark, night, sk, roomArt && (() => { x.save(); x.translate(-4, Math.round(ay + ah * 0.12 - Math.round(ah * 0.9)) - sst); roomArt(x); x.restore(); }))); }
    else { side.style.display = 'none'; side.width = side.height = 1; } }
    // ---- the near side: kerb, road, hedges, lamps (pans the most)
    const band = vh - gy, tall = band > 150, fpn = pan * 1.6, fore = $('ls-fore'), ow = vw + 2 * fpn + 8, oy = Math.round(ah * 0.55), oh = band + oy;
    Object.assign(fore.style, { left: Math.round(-fpn - 4) + 'px', top: (gy - oy) + 'px' }); fore.style.setProperty('--pa', fpn.toFixed(1) + 'px');
    const roadY = tall ? oy + band * 0.3 : 0, hint = ls.querySelector('.lsh'), hr = hint ? hint.getBoundingClientRect() : null, brr = barEl ? barEl.getBoundingClientRect() : null;
    // (the pint and the funny line's patch of ground, in the near side's own coordinates: nothing is drawn over it)
    const keep = { top: Math.round(barTop - (gy - oy)), x0: Math.min(hr && hr.width ? hr.left : vw, brr ? brr.left : vw) + 4 + fpn, x1: Math.max(hr && hr.width ? hr.right : 0, brr ? brr.right : 0) + 4 + fpn };
    sprite(fore, ow, oh, (x) => foreground(x, S.place, ow, oh, oy, band, tall, roadY, bot, dark, night, keep));
    // ---- everything that moves in it: the people, the traffic, smoke, signs, lamps... (below)
    A = { sc, vw, vh, up, L: Math.round((vw - aw) / 2), T: ay, aw, ah, gy, tall, road: gy - oy + roadY, dark, night, lit: dark > 0.3 || night > 0.5, dk: dark * 0.45, P, I: window.InkFolk,
      lights: S.place === 'bedroom' ? { top: ay + ah * 0.12 - Math.round(ah * 0.9), wh: Math.round(ah * 0.9), fw } : null };
    S.sz = [vw, vh]; try { actors(); } catch (e) { console.warn('loading scene: the moving parts', e); }
    // ---- the weather you picked, over all of it
    const wx = sc.querySelector('.lswx'); wx.style.display = out && (sk.rain || sk.hail || sk.snow) ? 'block' : 'none'; wx.classList.toggle('snow', !!sk.snow); wx.querySelector('b').style.display = sk.storm ? '' : 'none';
    sc.querySelector('.lsfog').style.display = out && sk.fog ? 'block' : 'none';
    return { aw, ah, ay, gy };
  }
  // THE STREET CARRYING ON either side of the picture (a wide screen). x: the canvas (w x h, its top at page y st); the
  // picture at L, ay (aw x ah, upx above it). Its ground goes on, each row the colour of the picture's own edge there (the
  // car park, the lawn and fence, the hedge, the flagstones); on it, the next buildings along, flat-coloured like the
  // picture's (no ink lines: the places are drawn without them), lit at night, dusk and dark laid over them like the picture
  function street(x, w, h, st, L, aw, ah, ay, upx, dark, night, sk, room) {
    const BW = bg.width, BH = bg.height; let d; try { d = bg.getContext('2d').getImageData(0, 0, BW, BH).data; } catch (e) { return; }
    const ry = (ah + upx) / BH;
    const med = (by, x0, x1) => { const c = [[], [], []]; for (let bx = x0; bx < x1; bx++) { const o = (by * BW + bx) * 4; if (d[o + 3] > 200) for (let i = 0; i < 3; i++) c[i].push(d[o + i]); }
      return c[0].length < 3 ? null : c.map((a) => a.sort((p, q) => p - q)[a.length >> 1]); };
    // (the bedroom: its wall one colour, from a clear patch of it (the right-hand edge, high up: no curtain, bed or telly),
    // its floor the boards' colour, the wall's stripes and fairy lights over it)
    const fl = room ? Math.floor(BH * (1 - (1 - HZ.bedroom) * H / (H + S.up))) : 0;
    if (room) { const c = [[], [], []]; for (let by = Math.round(BH * 0.08); by < BH * 0.35; by += 2) { const m = med(by, Math.round(BW * 0.9), Math.round(BW * 0.97)); if (m) for (let i = 0; i < 3; i++) c[i].push(m[i]); }
      if (c[0].length) { x.fillStyle = rgb(c.map((a) => a.sort((p, q) => p - q)[a.length >> 1])); x.fillRect(0, 0, w, fl * ry + 1); }
      const fc = med(BH - 3, Math.round(BW * 0.3), Math.round(BW * 0.7)); if (fc) { x.fillStyle = rgb(fc); x.fillRect(0, fl * ry, w, h - fl * ry); }      // (the floorboards, as in front)
      x.strokeStyle = 'rgba(0,0,0,0.22)'; x.lineWidth = 1.5; for (let y = fl * ry + 8; y < h; y += 12 + (y - fl * ry) * 0.12) { x.beginPath(); x.moveTo(0, y); x.lineTo(w, y); x.stroke(); }
      room(); return; }
    for (const [x0, x1, b0, b1] of [[0, L + aw / 2, 0.05, 0.1], [L + aw / 2, w, 0.9, 0.95]]) { let last = null;
      for (let by = 0; by < BH; by++) { const c = med(by, Math.round(BW * b0), Math.round(BW * b1)) || last; if (!c) continue; last = c; x.fillStyle = rgb(c); x.fillRect(x0, by * ry, x1 - x0, ry + 0.7); } }
  }
  // LOADING and the place's name: down from under the notch, into the middle of the sky above the building (the owner,
  // 2026-12-06), at least a line of the name clear of its highest roof or chimney, and never over the middle of an upright
  // phone's screen (its top 30% at most); the sun or moon never behind them: below them if there's sky for it, else up
  // beside them, else none. Laid out again whenever the title changes size (the name wrapping, a font arriving)
  function placeTitle() {
    const ls = $('loadscreen'), card = ls && ls.querySelector('.lscard'), sun = ls && ls.querySelector('.lssun'), T2 = S && S.title; if (!card || !T2) return 0;
    card.style.top = ''; const q = card.getBoundingClientRect(), sub = card.querySelector('.lsp'), lh = sub ? parseFloat(getComputedStyle(sub).lineHeight) || sub.getBoundingClientRect().height || 18 : 18;
    const roof = T2.ay - T2.upx + (S.btop || 0) * (T2.ah + T2.upx), floor = Math.min(roof - lh * 1.2, T2.up ? T2.vh * 0.3 - 4 : T2.vh), room2 = floor - q.bottom;
    if (room2 > 2) card.style.top = Math.round(q.top + room2 / 2) + 'px';
    const cardR = card.getBoundingClientRect(); S.card = { roof, gap: lh, bottom: cardR.bottom };
    if (sun) { sun.style.display = T2.sunOn ? 'block' : 'none'; sun.style.top = T2.sun0 + 'px';
      if (T2.sunOn) { const sw = 64, sx = T2.vw * 0.91 - sw, hit = (t) => sx < cardR.right + 6 && sx + sw > cardR.left - 6 && t < cardR.bottom + 6 && t + sw > cardR.top - 6;
        let t = T2.sun0; if (hit(t)) t = cardR.bottom + 10; if (t + sw > roof - 6) t = Math.max(8, Math.min(cardR.top, roof - sw - 6));
        if (hit(t) || t + sw > roof - 2) sun.style.display = 'none'; else sun.style.top = Math.round(t) + 'px';
        const sr = sun.getBoundingClientRect(); if (sun.style.display === 'block' && sr.left < cardR.right + 4 && sr.right > cardR.left - 4 && sr.top < cardR.bottom + 4 && sr.bottom > cardR.top - 4) sun.style.display = 'none'; } }
    return cardR.bottom;
  }
  // the ground in front of the place, drawn once (in CSS pixels): oy is where the picture's ground meets it
  // (keep: the pint's and the funny line's patch, kept clear: on a phone held upright everything stands on the near pavement
  // above it; on a wide screen the things are off to the sides of it)
  function foreground(x, place, w, h, oy, band, tall, roadY, bot, dark, night, keep) {
    const near = tall ? Math.min(h - 8, keep.top - 4) : h - 8, side = (X, wd = 0) => (tall || X + wd < keep.x0 - 6 || X - wd > keep.x1 + 6 ? X : X < (keep.x0 + keep.x1) / 2 ? keep.x0 - 6 - wd : keep.x1 + 6 + wd);
    const P = window.__howto && window.__howto.parts, ground = rgb(bot), r0 = (() => { let s = 5; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
    if (place === 'bedroom' || place === 'grid') {
      x.fillStyle = ground; x.fillRect(0, oy, w, h - oy);
      if (place === 'grid') { x.strokeStyle = 'rgba(90,96,104,0.6)'; x.lineWidth = 1; for (let X = -w; X < w * 2; X += 40) { x.beginPath(); x.moveTo(w / 2 + (X - w / 2) * 0.6, oy); x.lineTo(X, h); x.stroke(); } for (let y = oy + 10; y < h; y += 10 + (y - oy) * 0.3) { x.beginPath(); x.moveTo(0, y); x.lineTo(w, y); x.stroke(); } return; }
      x.strokeStyle = 'rgba(0,0,0,0.22)'; x.lineWidth = 1.5; for (let y = oy + 8; y < h; y += 12 + (y - oy) * 0.12) { x.beginPath(); x.moveTo(0, y); x.lineTo(w, y); x.stroke(); }
      if (tall) { x.fillStyle = '#7a1f2b'; x.beginPath(); x.ellipse(w * 0.55, oy + (h - oy) * 0.32, w * 0.22, (h - oy) * 0.14, 0, 0, 7); x.fill(); x.strokeStyle = '#c9a24a'; x.lineWidth = 2; x.stroke(); }      // (the rug: not under the pint on a wide screen)
      x.fillStyle = '#6a1b9a'; x.beginPath(); x.ellipse(side(w * 0.12, 46), near - 12, 44, 30, 0, Math.PI, 0); x.fill(); x.fillRect(side(w * 0.12, 46) - 44, near - 12, 88, 12);      // (a beanbag)
      for (let i = 0; i < 4; i++) { x.fillStyle = ['#c62828', '#39ff14', '#1e88e5'][i % 3]; x.save(); x.translate(side(w * 0.8, 60) + i * 16 - 24, near - 6 - (i % 2) * 6); x.rotate(i === 3 ? 1.4 : 0); x.fillRect(-6, -16, 12, 16); x.restore(); }
      return; }
  }

  // ================================================================ THE MOVING SCENE
  // (the owner, 2026-12-04: "the only thing moving is a car at the front, the rest is just an image": every place alive
  // across the whole picture; and "people the same size" as Ronnie and Chloe at La Grande Portion, the model: a simple
  // scene, the building filling it, everyone on the pavement in front at their size. The level is built in one long go that
  // holds the page up (seconds on a phone, ~50 s in a software test) and nothing the page draws moves then, so everything
  // here is a little canvas drawn ONCE and moved by the compositor (Web Animations of transform and opacity only, which
  // run off the page's thread): people (their sprite sheets stepped through), cars, smoke, signs, lamps, doors, pets.
  let A = null, ACT = 0, EPOCH = null, BUILD = 0, READY = Promise.resolve();
  const hs = (h) => 1.75 + (h - 1.75) * 0.5;      // (real heights, half the spread: nobody towers, Ronnie and Chloe as at La Grande Portion)
  const PEOPLE = 0.28;      // (a metre of someone on the pavement in front, in picture heights: Ronnie as tall as at La Grande Portion)
  const SPEC = 'lsa';
  function el(par, x, y, w, h, cls) {
    const d = document.createElement('div'); d.className = SPEC + (cls ? ' ' + cls : '');
    d.style.cssText = `left:${Math.round(x)}px;top:${Math.round(y)}px;width:${Math.max(1, Math.round(w))}px;height:${Math.max(1, Math.round(h))}px`; par.appendChild(d); return d;
  }
  // EVERYTHING THAT MOVES IS A PICTURE (an <img>), NOT A CANVAS (the owner, 2026-12-07, on his iPhone: "the people on every
  // loading screen still disappear: they walk, then vanish"). Each was its own canvas, and on an iPhone a canvas isn't
  // safe: Safari can wipe a graphics-chip canvas's pixels when memory runs short (the level being built behind the
  // screen) and refuses new canvases once its canvas memory's used up (by the level, or the game before on this page):
  // either way the person on it was gone, still walking, invisible. So each is drawn on ONE spare canvas the page keeps
  // for its whole life (made as the page opens, on the CPU, kept at PAD x PAD between drawings so the memory's always
  // there for it) and kept as a picture, which the page can always draw again. Pictures bigger than PAD come in tiles.
  const PAD = 1024; let pad = null, padG = null;
  function padUp() { if (!pad) { pad = document.createElement('canvas'); pad.width = pad.height = PAD; padG = pad.getContext('2d', { willReadFrequently: true }); }
    if (pad.width !== PAD || pad.height !== PAD) { pad.width = pad.height = PAD; } padG.clearRect(0, 0, 1, 1); padG.fillRect(0, 0, 1, 1); }      // (drawn on, so it really holds its memory)
  try { padUp(); } catch (e) {}
  // f(g) draws the picture (w x h) with its top left at 0, 0; it lands in par at x, y (dimmed for night by a)
  function paint(par, x, y, w, h, f, a = 0) {
    if (!padG) padUp(); const r = Math.min(2, window.devicePixelRatio || 1), T = Math.floor(PAD / r);
    for (let ty = 0; ty < h; ty += T) for (let tx = 0; tx < w; tx += T) {
      const tw = Math.min(T, w - tx), th = Math.min(T, h - ty), W2 = Math.max(1, Math.round(tw * r)), H2 = Math.max(1, Math.round(th * r));
      pad.width = W2; pad.height = H2;      // (a canvas made smaller lets go of the rest at once: never more than the PAD it holds)
      const x2 = padG; x2.setTransform(r, 0, 0, r, -tx * r, -ty * r); x2.lineJoin = 'round'; g = x2;
      x2.save(); f(x2); x2.restore(); if (a) dim(x2, w, h, a);
      const im = new Image(); im.alt = ''; im.decoding = 'sync'; im.draggable = false; im.src = pad.toDataURL();
      im.style.cssText = `left:${x + tx}px;top:${y + ty}px;width:${tw}px;height:${th}px`; par.appendChild(im);
    }
  }
  function pic(par, x, y, w, h, f, o = {}) {      // a picture drawn once (f(g, w, h))
    w = Math.max(1, Math.round(w)); h = Math.max(1, Math.round(h)); const d = el(par, x, y, w, h, o.cls);
    paint(d, 0, 0, w, h, (x2) => f(x2, w, h), o.dim); return d;
  }
  function go(e, kf, ms, o = {}) {      // round and round, on the compositor
    if (!e || !e.animate) return null;
    try { const a = e.animate(kf, { duration: Math.max(60, ms), iterations: Infinity, easing: o.ease || 'linear', delay: o.delay || 0, direction: o.alt ? 'alternate' : 'normal', fill: 'both' });
      if (EPOCH != null) a.startTime = EPOCH; return a; } catch (err) { return null; }      // (all on one clock from when the screen came up: made again, everyone carries on where they were)
  }
  const ink = (x, lw = 1.5) => { x.lineWidth = lw; x.strokeStyle = INK; x.lineJoin = 'round'; };
  const tr = (x, y, s = 1, f = 1) => `translate3d(${(+x).toFixed(1)}px,${(+y).toFixed(1)}px,0) scale(${(s * f).toFixed(3)},${s.toFixed(3)})`;
  // n frames side by side, each cw x ch, stepped through (steps(n)): f(g, i, x0, by) draws frame i in [x0, x0 + cw], ground at by
  // (laid out in rows, never more than SHEET device pixels a side: Safari on an iPhone doesn't draw a canvas wider than its
  // graphics chip's biggest picture, so the frames past that edge came up empty and the person in them blinked out: the
  // owner, 2026-12-06)
  // (and since 2.31.312 no more than 2000 a side, either way: Safari keeps a moving layer bigger than that as tiles, painting
  // only the ones in view, so a frame further along the sheet wasn't there yet when its turn came, and while the level was
  // being built nobody could paint it: the people standing about, whose sheets were 4000 wide, stuttered and lagged while
  // the walkers, 1300 wide, went smoothly: the owner, 2026-12-08. tests/loadstep.test.mjs)
  // (2.31.337: 2000 of the SCREEN's pixels, not the pictures': an iPhone's screen has 3 to a CSS pixel and the frames are
  // drawn at 2 at most, so a sheet the 2.31.312 test passed at 1900 (on a 2x phone) was 2850 wide on the owner's iPhone, and
  // still tiled; and never over 1000 CSS px either: Safari on an iPhone tiles from 1024 when memory runs low, as it does
  // while a level's being built behind the screen. The owner, 2026-12-08: "fix the jittering it's still happening")
  const SHEET = 2000, SHEETCSS = 1000;
  const side = () => Math.min(SHEETCSS, SHEET / (window.devicePixelRatio || 1));      // (CSS px a sheet may be, a side)
  const fit = (cw, ch, L = side()) => Math.max(1, Math.floor(L / cw)) * Math.max(1, Math.floor(L / ch));      // (frames that fit on one)
  function sheet(par, x, y, cw, ch, n, ms, f, o = {}) {
    cw = Math.round(cw); ch = Math.round(ch); const d = el(par, x, y, cw, ch, 'sh' + (o.cls ? ' ' + o.cls : ''));
    // (more frames than fit on one: two or more sheets, each showing only while one of its own frames is due)
    const L = side(), per = Math.max(1, Math.min(n, fit(cw, ch, L))), many = per < n;
    for (let i0 = 0; i0 < n; i0 += per) { const m = Math.min(per, n - i0), cols = Math.max(1, Math.min(m, Math.floor(L / cw))), rows = Math.ceil(m / cols);
      const c = el(d, 0, 0, cw * cols, ch * rows, 'shf');      // (the frames, each its own picture where it sits on the sheet; the sheet's moved to show one)
      for (let j = 0; j < m; j++) paint(c, (j % cols) * cw, Math.floor(j / cols) * ch, cw, ch, (g2) => { g2.beginPath(); g2.rect(0, 0, cw, ch); g2.clip(); f(g2, i0 + j, 0, ch - (o.foot ?? 1)); }, o.dim);
      if (n > 1) go(c, frames(n, cw, ch, cols, i0, m), ms, { delay: -ms * (o.ph || 0) });
      if (many) go(c, frames(n, 0, 0, 1, i0, m, true), ms, { delay: -ms * (o.ph || 0) }); }
    return d;
  }
  // the frames of a sheet, each held for its share of the time (linear keyframes, NOT steps(n): Safari can't run a steps()
  // animation off the page's thread, so on an iPhone everyone's legs froze while the level was built, the walkers gliding
  // and the one waving stuck with an arm up, then all of it rushing on at the end: the owner, 2026-12-06)
  // (i0, m: a sheet holding frames i0 .. i0 + m - 1 of the n, staying on its first between its turns; op: its opacity instead,
  // there only for its own turns)
  // (each frame held until a ten-millionth of the loop before the next: it was held until 0.0004 of the loop before, and in
  // that last bit the sheet slid across to the next frame, or two sheets faded across; on a stander's 2.4-3.6 s loop, 1-1.4 ms
  // of every frame change, so a 60 Hz screen caught about one change in twelve halfway (half of one pose and half of the
  // next, or the person see-through), about once a second each: the owner's jitter, 2026-12-08. The walkers' loops are
  // ~1 s, so theirs was rarer. (Not the same offset twice: an animation engine may merge two keyframes at one offset.)
  // tests/loadstep.test.mjs)
  function frames(n, cw, ch = 0, cols = n, i0 = 0, m = n, op = false) {
    const E = 1e-7, k = [];      // (0.4 microseconds of a 4 s loop, and still apart in single precision)
    for (let i = 0; i < n; i++) { const j = Math.max(0, Math.min(m - 1, i - i0)), t = `translate3d(${-cw * (j % cols)}px,${-ch * Math.floor(j / cols)}px,0)`, v = op ? { opacity: i >= i0 && i < i0 + m ? 1 : 0 } : { transform: t };
      k.push({ offset: i / n, ...v }, { offset: i === n - 1 ? 1 : (i + 1) / n - E, ...v }); }
    return k;
  }
  // standing still isn't standing still: breathing in and out, the weight going from one foot to the other (on the
  // compositor, over the poses' own gestures); h: their height in px
  // (the sway on the person, the breath on their frames inside it, each there and back, slowing to turn: it was both in one
  // five-point animation with one ease-in-out over the whole loop, so the sway turned round at full speed halfway and the
  // breath at every quarter: a tick, side to side and up and down, every second or so: the owner's jitter, 2026-12-08.
  // tests/loadstep.test.mjs)
  function idle(e, h, ms = 4200, ph = 0) {
    const s = h * 0.012, sy = 1.016, inner = document.createElement('div'); inner.className = SPEC;
    inner.style.cssText = `left:0;top:0;width:${e.style.width};height:${e.style.height};transform-origin:50% 100%`;
    while (e.firstChild) inner.appendChild(e.firstChild); e.appendChild(inner);
    go(inner, [{ transform: 'scale(1,1)' }, { transform: `scale(${(1 + (sy - 1) * 0.5).toFixed(4)},${sy})` }], ms / 4, { alt: true, ease: 'ease-in-out', delay: -ms * ph });
    return go(e, [{ transform: `translate3d(${(-s).toFixed(2)}px,0px,0)` }, { transform: `translate3d(${s.toFixed(2)}px,0px,0)` }], ms / 2, { alt: true, ease: 'ease-in-out', delay: -ms * ph });
  }
  // ---- the squad: everyone the same size; each person once (InkFolk.castFor: never the same one twice in a scene)
  const pp = (who) => A.ppm * hs(A.I.height(who)) / A.I.height(who);
  function person(who) { const I = A.I; A.cast.push(who); if (!I.ready(who)) { A.missing = true; I.load(who); } const p = pp(who); A.people.push({ who, h: I.height(who) * p }); return p; }
  // ---- things
  function puffs(par, x, y, o = {}) {      // smoke, steam: soft puffs rising, growing and fading, one after another
    const n = o.n || 4, r = Math.max(2, o.r || 8), ms = o.ms || 3200, col = o.col || '214,214,222', a = o.a ?? 0.75, rise = o.rise || 40, dr = o.drift ?? 10;
    for (let i = 0; i < n; i++) { const d = el(par, x - r, y - r, 2 * r, 2 * r, 'pf'), dx = dr * (0.7 + 0.6 * ((i * 37) % 10) / 10);
      d.style.background = `radial-gradient(circle closest-side, rgba(${col},${a}), rgba(${col},${(a * 0.55).toFixed(2)}) 55%, rgba(${col},0))`;
      go(d, [{ transform: tr(0, 0, 0.45), opacity: 0 }, { offset: 0.15, transform: tr(dx * 0.12, -rise * 0.12, 0.7), opacity: 1 }, { transform: tr(dx, -rise, o.grow || 2.2), opacity: 0 }], ms, { ease: 'ease-out', delay: -ms * i / n }); }
  }
  function flick(seed, lo = 0.35) {      // a light's flicker: mostly on, now and then dipping
    const r = seeded(seed * 7919 + 13), k = []; for (let i = 0; i < 14; i++) k.push({ opacity: r() < 0.22 ? lo + r() * 0.25 : 0.85 + r() * 0.15 }); k.push({ opacity: k[0].opacity }); return k;
  }
  function glow(par, x, y, rx, ry, col, a, o = {}) {      // a soft light, flickering
    const d = el(par, x - rx, y - ry, 2 * rx, 2 * ry, 'gl'); d.style.background = `radial-gradient(closest-side, rgba(${col},${a}), rgba(${col},${(a * 0.4).toFixed(2)}) 50%, rgba(${col},0))`;
    if (o.flick !== false) go(d, o.kf || flick(o.seed || 1, o.lo), o.ms || 3600 + (o.seed || 1) * 410); return d;
  }

  // ---- each place
  const SCENES = {
    bedroom(mid, ppl) {
      const { S2, ks } = A;
      // the rain on the window, the telly (a game on), the console's light, the fairy lights (no brew going cold: food and drink only in someone's hand, the owner 2026-12-06)
      { const [x, y] = S2(30, 22), box = el(mid, x, y, 54 * ks, 48 * ks, 'sh'), r = el(box, 0, -48 * ks, 54 * ks, 96 * ks, 'rain'); go(r, [{ transform: tr(0, 0) }, { transform: tr(0, 48 * ks) }], 700); }
      { const [x, y] = S2(226, 68), w = 70 * ks, h = 40 * ks;
        glow(mid, x + w / 2, y + h / 2, w * 0.95, h * 1.3, '120,170,255', 0.28, { seed: 61, lo: 0.4, ms: 2300 });
        sheet(mid, x, y, w, h, 4, 1600, (x2, i, x0) => telly(x2, x0, w, h, i)); }
      { const [x, y] = S2(263.5, 130.5); go(el(mid, x - 2 * ks, y - 2 * ks, 4 * ks, 4 * ks, 'led'), [{ opacity: 1 }, { offset: 0.5, opacity: 1 }, { offset: 0.52, opacity: 0.15 }, { offset: 0.98, opacity: 0.15 }, { opacity: 1 }], 2000); }
      if (A.lights) { const L = A.lights; let n = 0; for (let X = 15; X < L.fw; X += 30) { const yy = L.top + L.wh * 0.45 + 11 * Math.sin(((X % 60) / 60) * Math.PI) + 4, col = ['255,90,110', '255,210,122', '90,214,255', '108,240,154'][(X / 30 | 0) % 4];
        glow(mid, X - 4, yy, 11, 11, col, 0.8, { kf: [{ opacity: 1 }, { opacity: 0.25 }, { opacity: 1 }], ms: 1800 + (n % 3) * 500 }); n++; } }
      // his phone on the floor going off (the group chat), a football rolling to and fro across the carpet
      { const [x, y] = S2(36, 184), w = 9 * ks, h = 15 * ks, ph = pic(mid, x - w / 2, y - h, w, h, (x2, W2, H2) => { x2.fillStyle = '#1a1a1e'; x2.fillRect(0, 0, W2, H2); x2.fillStyle = '#5ad6ff'; x2.fillRect(W2 * 0.14, H2 * 0.1, W2 * 0.72, H2 * 0.78); x2.fillStyle = '#fff'; for (let k = 0; k < 3; k++) x2.fillRect(W2 * 0.22, H2 * (0.2 + k * 0.2), W2 * (0.56 - k * 0.12), H2 * 0.08); }, { dim: A.dk });
        go(ph, [0, 0.03, 0.06, 0.09, 0.12, 0.15, 0.18].map((o, i) => ({ offset: o, transform: tr(i % 2 ? 1.2 * ks : -1.2 * ks, 0) })).concat([{ offset: 0.2, transform: tr(0, 0) }, { offset: 1, transform: tr(0, 0) }]), 2600);
        glow(mid, x, y - h / 2, 14 * ks, 14 * ks, '90,214,255', 0.5, { kf: [{ opacity: 1 }, { offset: 0.2, opacity: 1 }, { offset: 0.3, opacity: 0.15 }, { offset: 0.95, opacity: 0.15 }, { opacity: 1 }], ms: 2600 }); }
      { const r = 5 * ks, [x0, y0] = S2(80, 190), [x1] = S2(205, 190), ball = pic(ppl, x0 - r, y0 - 2 * r, 2 * r, 2 * r, (x2, W2) => { x2.fillStyle = '#fff'; x2.beginPath(); x2.arc(W2 / 2, W2 / 2, W2 / 2 - 0.5, 0, 7); x2.fill(); ink(x2, 1); x2.stroke(); x2.fillStyle = '#111';
          for (const [a, d] of [[0, 0], [0.3, 0.6], [2.4, 0.6], [4.5, 0.6]]) { x2.beginPath(); x2.arc(W2 / 2 + Math.cos(a) * d * W2 / 2, W2 / 2 + Math.sin(a) * d * W2 / 2, W2 * 0.13, 0, 7); x2.fill(); } }, { dim: A.dk });
        ball.style.transformOrigin = '50% 50%'; const turns = (x1 - x0) / (2 * Math.PI * r) * 360;
        go(ball, [{ transform: `${tr(0, 0)} rotate(0deg)` }, { transform: `${tr(x1 - x0, 0)} rotate(${turns.toFixed(1)}deg)` }], 5200, { alt: true, ease: 'ease-in-out' }); }
      // Ronnie sat up in bed, gaming, raging now and then (LAG!) (breathing, rocking with it)
      { const I = A.I, who = 'ronnie', p = person(who), H = I.height(who) * p, [rx, yc] = S2(118, 123), cw = Math.round(H * 0.95), ch = Math.round(H * 0.62), foot = H * 0.45;
        const poses = Array.from({ length: 8 }, (_, i) => { const rage = i >= 5; return { la: 0.32, ra: 0.32, le: -1.75 + (i % 2 ? 0.08 : -0.08), re: -1.75 - (i % 2 ? 0.08 : -0.08), mouth: rage ? 'open' : 'smile', bob: rage ? (i % 2 ? 0.05 : 0) : 0 }; });
        const d = sheet(ppl, rx - cw / 2, yc - ch, cw, ch, 8, 3200, (x2, i, x0, by) => { const q = poses[i], r = I.stand(x2, who, x0 + cw / 2, by + foot - q.bob * p, p, q);
          if (r) { x2.fillStyle = '#1a1a1a'; const mx = (r.l[0] + r.r[0]) / 2, my = (r.l[1] + r.r[1]) / 2; x2.beginPath(); x2.rect(mx - 0.14 * p, my - 0.05 * p, 0.28 * p, 0.1 * p); x2.fill(); x2.fillStyle = '#e53935'; x2.fillRect(mx + 0.05 * p, my - 0.02 * p, 0.03 * p, 0.03 * p); } }, { foot: 0, cls: 'who stand' });
        d.dataset.who = who; idle(d, H * 0.6, 3600);
        const [bx, by2] = S2(84, 96), lag = pic(ppl, bx - 26 * ks, by2 - 12 * ks, 52 * ks, 24 * ks, (x2, W2, H2) => { x2.font = `900 ${Math.round(H2 * 0.62)}px Impact, "Arial Black", sans-serif`; x2.textAlign = 'center'; x2.textBaseline = 'middle'; x2.lineWidth = 3; x2.strokeStyle = INK; x2.lineJoin = 'round'; x2.save(); x2.translate(W2 / 2, H2 / 2); x2.rotate(-0.08); x2.strokeText('LAG!', 0, 0); x2.fillStyle = '#fff'; x2.fillText('LAG!', 0, 0); x2.restore(); });
        go(lag, [{ offset: 0, opacity: 0, transform: tr(0, 0, 0.6) }, { offset: 0.62, opacity: 0, transform: tr(0, 0, 0.6) }, { offset: 0.66, opacity: 1, transform: tr(0, 0, 1.1) }, { offset: 0.7, opacity: 1, transform: tr(0, 0, 1) }, { offset: 0.97, opacity: 1, transform: tr(0, 0, 1) }, { offset: 1, opacity: 0, transform: tr(0, 0, 0.6) }], 3200); }
    },
  };
  function telly(x, x0, w, h, i) {      // the game on the telly: a football match, the players running about
    x.fillStyle = '#2e8b3a'; x.fillRect(x0, 0, w, h); x.fillStyle = 'rgba(255,255,255,0.08)'; for (let k = 0; k < 6; k += 2) x.fillRect(x0 + k * w / 6, 0, w / 6, h);
    x.strokeStyle = 'rgba(255,255,255,0.7)'; x.lineWidth = 1; x.strokeRect(x0 + 2, 2, w - 4, h - 4); x.beginPath(); x.moveTo(x0 + w / 2, 2); x.lineTo(x0 + w / 2, h - 2); x.stroke(); x.beginPath(); x.arc(x0 + w / 2, h / 2, h * 0.18, 0, 7); x.stroke();
    const r = seeded(5); for (let k = 0; k < 8; k++) { const bx = r() * 0.8 + 0.1, by = r() * 0.7 + 0.15, dx = (r() - 0.5) * 0.08 * i, dy = (r() - 0.5) * 0.06 * i; x.fillStyle = k % 2 ? '#e53935' : '#1e5aa8'; x.fillRect(x0 + (bx + dx) * w - 1.5, (by + dy) * h - 2, 3, 4); }
    x.fillStyle = '#fff'; x.beginPath(); x.arc(x0 + w * (0.3 + i * 0.13), h * (0.5 + Math.sin(i * 1.7) * 0.25), 1.6, 0, 7); x.fill();
    x.fillStyle = 'rgba(0,0,0,0.5)'; x.fillRect(x0 + 3, 3, w * 0.28, h * 0.14); x.fillStyle = '#fff'; x.font = `bold ${Math.max(5, Math.round(h * 0.11))}px Arial`; x.textAlign = 'left'; x.textBaseline = 'middle'; x.fillText(`1-${i > 2 ? 2 : 1}`, x0 + 5, 3 + h * 0.07);
  }
  // build them all (again: when the people's sprite sheets arrive, the screen turns, or the place changes)
  // (a layer's people, cars and lights, gone: their animations stopped and their pictures let go of. A running animation
  // is kept by the page's timeline, and its element with it, on the page or not: every loading screen's people stayed
  // in memory, ~14MB a time, once a game stopped starting on a fresh page (2.31.261). Stopped in the same moment the
  // new layer goes in, so nobody's seen to stop)
  function drop(l) { try { for (const a of l.getAnimations({ subtree: true })) a.cancel(); } catch (e) {} for (const c of l.querySelectorAll('canvas')) c.width = c.height = 1; for (const i of l.querySelectorAll('img')) i.removeAttribute('src'); }
  function actors() {
    const ls = $('loadscreen'), old = ['.lsmid', '.lsppl', '.lsnear'].map((s) => ls.querySelector(s));
    if (old.some((l) => !l)) return;
    // (made in fresh layers off the page, then swapped in for the old ones in the same moment: nobody vanishes while the
    // scene's made again, the owner 2026-12-06: "keeps disappearing")
    const layers = old.map((l) => { const n = l.cloneNode(false); return n; }), my = ++BUILD;
    const now = () => old.forEach((l, i) => { drop(l); l.replaceWith(layers[i]); });
    // (and only once every new picture's ready to show: the ones going still on screen, moving, till the same moment. The
    // first time there's nobody to keep showing; padUp: the spare canvas back to its full size, its memory kept)
    const swap = () => { try { padUp(); } catch (e) {} const ims = layers.flatMap((l) => [...l.querySelectorAll('img')]);
      const dec = Promise.all(ims.map((i) => i.decode().catch(() => {})));
      if (!old.some((l) => l.firstChild) || !ims.length) { now(); READY = dec; return; }
      READY = dec.then(() => { if (my === BUILD && old[0].isConnected) now(); else layers.forEach(drop); }); };
    if (!A || !S) { swap(); return; }
    if (EPOCH == null && document.timeline) EPOCH = document.timeline.currentTime;
    const [mid, ppl, near] = layers, Z = (window.__howto.PLACE_ZOOM || {})[S.place], z = Z ? Z.z : 1, zx = Z ? Z.x : 160, zy = Z ? Z.y : 200;
    A.ppm = A.ah * PEOPLE; A.foot = A.T + A.ah * 0.96; A.cast = []; A.people = []; A.missing = false;
    A.F = (fx, fy) => [A.L + fx * A.aw, A.T + fy * A.ah];
    A.ks = A.aw / W * z; A.S2 = Z ? (sx, sy) => [A.L + A.aw / W * (160 + z * (sx - zx)), A.T + A.ah / H * (200 + z * (sy - zy))] : (sx, sy) => [A.L + A.aw / W * sx, A.T + A.ah / H * sy];
    const f = SCENES[S.place]; if (!f || !A.I || !A.P) { swap(); return; }
    try { f(mid, ppl, near); } finally { swap(); } ACT++;
    window.LoadArt.walkers = A.cast.slice(); window.LoadArt.people = A.people.slice();
  }
  addEventListener('inkfolk', () => { if (A && A.missing && S && !(A.I && A.I.pending())) { clearTimeout(A.again); A.again = setTimeout(() => { const ls = $('loadscreen'); if (A && A.missing && S && ls && ls.classList.contains('on')) try { actors(); } catch (e) {} }, 40); } });      // (someone's sprite sheet arrived: draw them in)

  function start(canvas, place, mode) {
    EPOCH = null; BUILD++; document.querySelectorAll('#loadscreen .lsact' + (window.LoadInk && !(window.ronnieHero && window.ronnieHero.inVR) ? ':not(.lsink)' : '')).forEach((l) => { drop(l); l.textContent = ''; });      // (another place: whoever was here goes at once, never kept on while the new ones get ready. Not the drawn places': js/loadink.js looks after its own, and a page that started again behind this screen has its picture up already: emptied here, it was gone for good)
    // (the four drawn places, on the page: js/loadink.js. This file does the headset's panel, the bedroom and the test grid)
    if (window.LoadInk && !(window.ronnieHero && window.ronnieHero.inVR)) { if (raf) cancelAnimationFrame(raf); raf = 0; S = A = null; if (document.timeline) EPOCH = document.timeline.currentTime; if (window.LoadInk.start(place)) return; window.LoadInk.stop(); EPOCH = null; }
    cv = canvas; if (!cv || !window.__howto) return; S = { place: WINS[place] || place === 'grid' ? place : 'pub', mode, sky: readSky(), order: [], vr: !!(window.ronnieHero && window.ronnieHero.inVR) };
    const box = !S.vr && innerWidth ? Math.min(innerWidth * 1.25, innerHeight * (innerHeight >= innerWidth ? 0.42 : 0.84) * 1.6) : 320;
    k = S.vr ? Math.min(2, Math.max(1, window.devicePixelRatio || 1)) : Math.min(2.5, Math.max(1, box * Math.min(3, window.devicePixelRatio || 1) / W)); k = Math.round(k * 4) / 4;
    // (room above the picture for the roofs: the places are zoomed in about the bottom of their picture, and the Oysterfleet's
    // gables and Lidl's signs were cut off at its top edge, the skyline behind seeming to sit on them: the owner, 2026-12-06)
    const Z = !S.vr && (window.__howto.PLACE_ZOOM || {})[S.place]; S.up = Z ? Math.round(H * (Z.z - 1)) : 0;
    cv.width = W * k; cv.height = (H + S.up) * k;
    cv.getContext('2d', { willReadFrequently: true });      // (a CPU canvas: no graphics-chip canvas to set up while the level's 3D is loading)
    const n = (WINS[S.place] || []).length, r = seeded(11);
    (WINS[S.place] || []).map((_, i) => [S.place === 'bedroom' ? i : r(), i]).sort((a, b) => a[0] - b[0]).forEach(([, i], j) => { S.order[i] = 0.06 + 0.86 * j / Math.max(1, n); });      // (the LED strip comes on along the wall)
    if (!bg) { bg = document.createElement('canvas'); bg.getContext('2d', { willReadFrequently: true }); }      // (drawn on the CPU: thousands of little bricks are far quicker there than sent one by one to the graphics chip)
    bg.width = cv.width; bg.height = cv.height; window.__howto.drawArt(bg, 'place', S.place, { t: 0, still: true, up: S.up }); S.btop = topOf(bg);      // (the place's card picture: howto.js, without its people: they move, in life())
    try { scene(); } catch (e) { console.warn('loading scene', e); }
    t0 = performance.now(); last = 0; draw(t0); wake();
  }
  // where the place's buildings start, down its picture (0..1): the first row that's more than a sliver of something solid
  // and not its sky (La Grande Portion's is drawn in): the skyline behind is kept below it
  function topOf(c) {
    try { const w = c.width, h = c.height, d = c.getContext('2d').getImageData(0, 0, w, h).data, x0 = Math.round(w * 0.05), x1 = Math.round(w * 0.95), need = (x1 - x0) * 0.03 / 2;
      for (let y = 0; y < h; y++) { let n = 0; for (let x = x0; x < x1; x += 2) { const o = (y * w + x) * 4, r = d[o], b = d[o + 2]; if (d[o + 3] > 128 && !(b > r + 15 && r < 60)) n++; } if (n > need) return y / h; }
    } catch (e) {} return 0;
  }
  let rsz = 0; addEventListener('resize', () => { clearTimeout(rsz); rsz = setTimeout(() => { const ls = $('loadscreen'); if (S && ls && ls.classList.contains('on') && !(S.sz && S.sz[0] === innerWidth && Math.abs(S.sz[1] - innerHeight) < innerHeight * 0.2)) try { scene(); } catch (e) {} }, 150); });      // (not for an iPhone's address bar coming and going: everyone stays put)
  function wake() { if (!raf && S) raf = requestAnimationFrame(frame); }
  function stop() { if (window.LoadInk) window.LoadInk.stop(); BUILD++; if (raf) cancelAnimationFrame(raf); raf = 0; S = null; A = null; for (const c of [cv, bg, ...['ls-far', 'ls-fore', 'ls-side'].map($)]) if (c) { c.width = c.height = 1; } document.querySelectorAll('#loadscreen .lsact').forEach((l) => { drop(l); l.textContent = ''; }); g = null; }      // (their memory back straight away)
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
  window.LoadArt = { start, stop, wake, bar, ready: () => window.LoadInk && window.LoadInk.on ? window.LoadInk.ready() : READY, warm: (place, ms) => window.LoadInk && window.LoadInk.warm(place, ms), kit: { go, puffs, glow, drop, sky: readSky }, places: ['pub', 'shop', 'garden', 'restaurant', 'bedroom', 'grid'], _frame: () => S && draw(performance.now()) };      // (_frame: tests)
})();
