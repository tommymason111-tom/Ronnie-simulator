// THE SQUAD IN THE PICTURES (a plain script, before howto.js): the comic-ink characters drawn on the map and game-mode
// pictures and the loading scene, from their sprite sheets (assets/ink/folk/<who>.webp + js/inkfolk_data.js, baked by
// tools/ink/bake_folk.mjs from the signed-off ink rig). Each person is a cut-out puppet: a body (standing, or a frame of an
// 8-frame walk cycle in 3/4 or going-away view), a head that always faces you (the back of it only when walking away), and
// arm pieces the picture can pose (holding a pint, waving, pushing a trolley). Sheets load only when someone in a picture
// needs them; until then that person isn't drawn, and 'inkfolk' fires on window when a sheet arrives so still pictures redraw.
// The cast: La Grande Portion is Ronnie and Chloe, Lewis's is Lewis and Ian; everywhere else each role in a picture gets a
// random squad member, picked once per picture and session (seeded, so nobody flickers), never twice in one picture.
(function () {
  const D = window.INKFOLK_DATA || { px: 1.5, folk: {} }, PX = D.px, FOLK = D.folk;
  const ALL = Object.keys(FOLK);
  const VER = (document.currentScript && /\?v=([^&]+)/.exec(document.currentScript.src) || [])[1] || '';
  const IMG = {}, WAIT = new Set(), USED = {}, GONE = new Set(), HAD = new Set();      // (USED: when each was last drawn; GONE: let go of for a match; HAD: any that ever was)
  function load(who, then) {
    if (!FOLK[who]) return; const L = window.InkFolk && window.InkFolk.log; if (L) L.add(who); if (IMG[who]) return;
    const im = new Image(), again = HAD.has(who); IMG[who] = im; im.decoding = 'async'; GONE.delete(who);
    const here = () => { if (IMG[who] !== im) return; im.ok = true; WAIT.delete(who); try { window.dispatchEvent(new Event('inkfolk')); } catch (e) {} if (then) then(); };
    im.onload = () => { if (again && im.decode) im.decode().then(here, here); else here(); };      // (one that's back is unpacked off to the side first, so drawing it holds nothing up)
    im.onerror = () => { WAIT.delete(who); if (again) setTimeout(() => { if (IMG[who] === im) delete IMG[who]; }, 3000); if (then) then(); };      // (asked for again the next time it's drawn)
    WAIT.add(who); im.src = (window.INKFOLK_BASE || './') + 'assets/ink/folk/' + who + '.webp' + (VER ? '?v=' + VER : '');
  }
  const ready = (who) => !!(IMG[who] && IMG[who].ok);
  // LET GO OF WHILE A MATCH IS ON (Search & Destroy: inkfilm.js restPics; an iPhone closed the page in one, 2026-12-23). All sixteen sheets are
  // ~80MB unpacked, held for the menus' pictures, and nobody's drawn from them in a match. Not one that's being drawn now. What's on a
  // canvas already stays there; one that's wanted meanwhile comes again (load), and they all do when the match is over, one after another
  function rest() {
    const t = performance.now(); let n = 0; window.InkFolk.resting = true;
    for (const who of Object.keys(IMG)) { const im = IMG[who]; if (!im.ok || t - (USED[who] || 0) < 1000) continue; delete IMG[who]; GONE.add(who); HAD.add(who); im.onload = im.onerror = null; im.removeAttribute('src'); n++; }
    return n;
  }
  function back() { window.InkFolk.resting = false; const next = () => { const who = window.InkFolk.resting ? null : [...GONE].find(w => !IMG[w]); if (who) load(who, next); else if (!window.InkFolk.resting) window.dispatchEvent(new Event('inkfolk')); }; next(); }      // (the last word: any picture left without somebody, a phone turned round in the match, is drawn again)

  // ---- the cast
  let seed = 0;
  try { const q = new URLSearchParams(location.search).get('inkseed'); seed = q != null ? +q : +(sessionStorage.getItem('rs_inkseed') || 0); if (!seed) { seed = 1 + Math.floor(Math.random() * 1e6); sessionStorage.setItem('rs_inkseed', seed); } } catch (e) { seed = 1 + Math.floor(Math.random() * 1e6); }
  const FIXED = { 'place/restaurant': { ronnie: 'ronnie', chloe: 'chloe' }, 'place/garden': { lewis: 'lewis', ian: 'ian' },
    'mode/boss': { lewis: 'lewis' }, 'mode/bbq': { ronnie: 'ronnie' },
    'place/shop': { oliver: 'oliver', aidan: 'aidan' } };      // (and the pictures whose own words name someone: GIANT LEWIS, GO ON, RON!)
  const CASTS = {};
  function hash(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function castFor(scene, role) {
    let C = CASTS[scene];
    if (!C) { let s = ((hash(scene) ^ seed) >>> 0) % 2147483646 + 1;      // (>>> 0: a negative seed shuffled holes into the pool, and someone went missing)
      const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
      const fixed = FIXED[scene] || {}, used = new Set(Object.values(fixed)), pool = ALL.filter(w => !used.has(w));
      for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]]; }
      C = CASTS[scene] = { map: { ...fixed }, pool, n: 0 }; }
    if (!C.map[role]) C.map[role] = C.pool.length ? C.pool[C.n++ % C.pool.length] : ALL[0];
    return C.map[role];
  }
  const fixedScene = (scene) => !!FIXED[scene];

  // ---- drawing
  const fr = (who, name) => FOLK[who] && FOLK[who].fr[name];
  function piece(g, who, f, x, y, k) { const im = IMG[who]; USED[who] = performance.now(); g.drawImage(im, f[0], f[1], f[2], f[3], x - f[4] * k, y - f[5] * k, f[2] * k, f[3] * k); }
  // ---- the arms: ONE continuous shape each (the owner, 2026-12-03: "arms must never come apart"). The sleeve, skin and hand
  // colours, the widths and where the sleeve ends are read once from the character's own baked arm pieces; the arm is then
  // drawn as a stroked path, shoulder to elbow to wrist, round at every joint: its ink outline first in one go, then the
  // colours over it, so the upper arm and the forearm can't separate in any pose. The shoulder is the body frame's own
  // shoulder joint (the top corner of the torso) and the arm turns from there.
  const INK = '#120c0a', ARMP = {}, SWING = 0.5;      // (SWING: the arms' phase against the baked legs, matched to the baked walk frames' own arms)
  // THE ARMS' INK LINE: the body's own, the same for everyone (sheet px: the bake's outline, tools/ink/bake_folk.mjs INKW.out
  // 1.3 cm, at PX a cm). It used to be measured off each one's arm piece, as the run of dark pixels at its edge, and a dark
  // sleeve (Aidan's jacket, Ethan's and Aidan W's black tops, Oliver's) is dark all the way in, so theirs came out 6 px:
  // a fat black ring round a thin stick of an arm, while the rest had 1 to 3 (the owner, 2026-12-08: "some people have thick
  // 2d arms some don't, remove the thick arms completely"). The arm's whole width is still the piece's. tests/inkarms.test.mjs
  const LINE = 1.3 * PX;
  function armProfile(who) {
    if (ARMP[who]) return ARMP[who]; const im = IMG[who], U = fr(who, 'upper_L'), F = fr(who, 'fore_L'); if (!im || !im.ok || !U || !F) return null;
    const c = document.createElement('canvas'), W = U[2] + F[2] + 4, H = Math.max(U[3], F[3]); c.width = W; c.height = H; const x = c.getContext('2d', { willReadFrequently: true });
    x.drawImage(im, U[0], U[1], U[2], U[3], 0, 0, U[2], U[3]); x.drawImage(im, F[0], F[1], F[2], F[3], U[2] + 4, 0, F[2], F[3]);
    let d; try { d = x.getImageData(0, 0, W, H).data; } catch (e) { return (ARMP[who] = { A: '#555', B: '#e0b090', S: '#e0b090', s: 0.5, h: 0.8, uw: U[2] * 0.75, fw: F[2] * 0.75, t: LINE }); }
    const px = (X, Y) => { const o = (Y * W + X) * 4; return [d[o], d[o + 1], d[o + 2], d[o + 3]]; };
    const lum = (p) => p[0] * 0.3 + p[1] * 0.59 + p[2] * 0.11;
    // a row's colour: the brightest of the few pixels left of the middle (the lit side, clear of the shading hatch)
    const row = (x0, w, Y) => { let best = null; for (let X = Math.round(x0 + w * 0.3); X <= Math.round(x0 + w * 0.5); X++) { const p = px(X, Y); if (p[3] > 200 && (!best || lum(p) > lum(best))) best = p; } return best; };
    const width = (x0, w, Y) => { let n = 0; for (let X = x0; X < x0 + w; X++) if (px(X, Y)[3] > 128) n++; return n; };      // (the piece's whole width, its ink line and all)
    const hex = (p) => p ? '#' + [0, 1, 2].map(i => p[i].toString(16).padStart(2, '0')).join('') : '#000';
    const dist = (a, b) => !a || !b ? 0 : Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) + Math.abs(a[2] - b[2]);
    const ut = Math.max(U[2] * 0.4, (U[3] - U[6].len) / 2), ft = F[2] * 0.55;      // (where the joints sit in the pieces: see the old limb())
    const A = row(0, U[2], Math.round(ut + U[6].len * 0.15)), B = row(U[2] + 4, F[2], Math.round(ft + F[6].len * 0.4)), S = row(U[2] + 4, F[2], Math.min(F[3] - 3, Math.round(ft + F[6].len * 0.9)));
    let s = 1; for (let Y = Math.round(ut + U[6].len * 0.15); Y < Math.round(ut + U[6].len); Y++) if (dist(row(0, U[2], Y), A) > 70) { s = (Y - ut) / U[6].len; break; }
    let h = 0.78; for (let Y = Math.round(ft + F[6].len * 0.4); Y < Math.min(F[3] - 2, Math.round(ft + F[6].len)); Y++) if (dist(row(U[2] + 4, F[2], Y), B) > 70) { h = (Y - ft) / F[6].len; break; }
    const uw = width(0, U[2], Math.round(ut + U[6].len * 0.5)), fw = width(U[2] + 4, F[2], Math.round(ft + F[6].len * 0.35));
    return (ARMP[who] = { A: hex(A), B: hex(B), S: hex(S), s: Math.max(0.15, Math.min(1, s)), h: Math.max(0.5, Math.min(0.95, h)), uw: uw - 2 * LINE, fw: fw - 2 * LINE, t: LINE });
  }
  // the arm from shoulder (sx, sy): upper arm at angle a, forearm at a + e, both measured from straight down, + = towards dir;
  // returns the hand (where the palm holds things)
  function arm(g, who, side, sx, sy, k, a, e, dir) {
    const U = fr(who, 'upper_' + side), F = fr(who, 'fore_' + side); if (!U || !F) return [sx, sy];
    const ul = U[6].len * k, fl = F[6].len * k;
    const ex = sx + dir * Math.sin(a) * ul, ey = sy + Math.cos(a) * ul, ux = dir * Math.sin(a + e), uy = Math.cos(a + e);
    const hand = [ex + ux * fl * 0.86, ey + uy * fl * 0.86];
    if (window.__inkArms) window.__inkArms.push([who, side, a, e, dir]);
    const P = g && armProfile(who); if (!P) return hand;
    const w1 = P.uw * k, w2 = P.fw * k, t = P.t * k, wr = [ex + ux * fl * P.h, ey + uy * fl * P.h], hr = w2 * 0.62;
    const seg = (x0, y0, x1, y1, w, col, cap) => { g.lineCap = cap || 'round'; g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); };
    const blob = (x, y, r, col) => { if (!(r > 0)) return; g.fillStyle = col; g.beginPath(); g.ellipse(x, y, r * 0.86, r, Math.atan2(-ux, uy), 0, 7); g.fill(); };      // (r > 0: a picture drawn at no size at all, its canvas refused (Safari's canvas limit), threw)
    g.save(); g.lineJoin = 'round';
    // the outline: the whole arm in one go
    g.strokeStyle = INK; g.lineCap = 'round'; g.lineWidth = w1 + 2 * t; g.beginPath(); g.moveTo(sx, sy); g.lineTo(ex, ey); g.stroke();
    g.lineWidth = w2 + 2 * t; g.beginPath(); g.moveTo(ex, ey); g.lineTo(wr[0], wr[1]); g.stroke(); blob(hand[0], hand[1], hr + t, INK);
    // the colours: skin (or sleeve) from the elbow down, the hand, then the sleeve over the top of the upper arm
    const fore = P.h < 0.95 ? P.B : P.S;
    seg(sx, sy, ex, ey, w1, P.s < 1 ? P.S : P.A); seg(ex, ey, wr[0], wr[1], w2, fore); blob(hand[0], hand[1], hr, P.S);
    if (P.h < 0.95 && P.B !== P.S) seg(wr[0] - ux * w2 * 0.3, wr[1] - uy * w2 * 0.3, wr[0], wr[1], w2, P.B, 'butt');
    if (P.s < 1) { const qx = sx + (ex - sx) * P.s, qy = sy + (ey - sy) * P.s; seg(sx, sy, qx, qy, w1, P.A, 'butt'); g.fillStyle = P.A; g.beginPath(); g.arc(sx, sy, w1 / 2, 0, 7); g.fill();
      const nx = -(ey - sy) / ul, ny = (ex - sx) / ul; g.strokeStyle = INK; g.lineWidth = t * 0.8; g.lineCap = 'round'; g.beginPath(); g.moveTo(qx + nx * w1 * 0.5, qy + ny * w1 * 0.5); g.lineTo(qx - nx * w1 * 0.5, qy - ny * w1 * 0.5); g.stroke(); }      // (the sleeve's hem)
    // shading on the side away from the light (high on the left), along both parts at once
    const sh = (x0, y0, x1, y1, w) => { const L = Math.hypot(x1 - x0, y1 - y0) || 1; let nx = -(y1 - y0) / L, ny = (x1 - x0) / L; if (nx < 0) { nx = -nx; ny = -ny; } const o = w * 0.3; seg(x0 + nx * o, y0 + ny * o, x1 + nx * o, y1 + ny * o, w * 0.32, 'rgba(0,0,0,0.13)'); };
    sh(sx, sy, ex, ey, w1); sh(ex, ey, wr[0], wr[1], w2);
    g.restore();
    return hand;
  }
  function head(g, who, x, y, k, kind) { const f = fr(who, 'head_' + kind) || fr(who, 'head_front'); if (f) piece(g, who, f, x, y, k); }
  const OPEN = { open: 1, roar: 1, grin: 1, o: 1 };
  // a silhouette / dimmed person: drawn into a scratch canvas first, then tinted
  let SCR = null;
  function tinted(g, box, col, alpha, draw) {
    const T = g.getTransform(), sc = Math.hypot(T.a, T.b) || 1, w = Math.ceil(box[2] * sc) + 4, h = Math.ceil(box[3] * sc) + 4;
    if (w < 2 || h < 2 || w > 3000 || h > 3000) return;
    if (!SCR) SCR = document.createElement('canvas'); if (SCR.width < w) SCR.width = w; if (SCR.height < h) SCR.height = h;
    const s = SCR.getContext('2d'); s.setTransform(1, 0, 0, 1, 0, 0); s.clearRect(0, 0, w, h); s.setTransform(sc, 0, 0, sc, -box[0] * sc + 2, -box[1] * sc + 2);
    draw(s); s.setTransform(1, 0, 0, 1, 0, 0); s.globalCompositeOperation = 'source-atop'; s.globalAlpha = alpha; s.fillStyle = col; s.fillRect(0, 0, w, h); s.globalAlpha = 1; s.globalCompositeOperation = 'source-over';
    g.drawImage(SCR, 0, 0, w, h, box[0] - 2 / sc, box[1] - 2 / sc, w / sc, h / sc);
  }
  // clothes over the body (a hi-vis vest, an apron, the Lidl top): drawn over the torso between the shoulders and the hips
  function costume(g, who, x, y, k, o, sh) {
    const H = FOLK[who].H * 100 * PX * k, top = Math.min(sh.L[1], sh.R[1]) * k + y, hip = y - H * 0.47, xl = x + Math.min(sh.L[0], sh.R[0]) * k, xr = x + Math.max(sh.L[0], sh.R[0]) * k, w = xr - xl, lw = Math.max(0.4, H * 0.012);
    g.save(); g.lineJoin = 'round'; g.strokeStyle = '#120c0a'; g.lineWidth = lw;
    if (o.vest) { g.fillStyle = o.vest; g.beginPath(); g.moveTo(xl + w * 0.02, top + H * 0.01); g.lineTo(xl + w * 0.32, top); g.lineTo(x, top + H * 0.08); g.lineTo(xr - w * 0.32, top); g.lineTo(xr - w * 0.02, top + H * 0.01); g.lineTo(xr + w * 0.02, hip); g.lineTo(xl - w * 0.02, hip); g.closePath(); g.fill(); g.stroke();
      g.fillStyle = '#e9ecef'; for (const v of [0.45, 0.72]) { const yy = top + (hip - top) * v; g.fillRect(xl - w * 0.01, yy, w * 1.02, H * 0.025); g.strokeRect(xl - w * 0.01, yy, w * 1.02, H * 0.025); } }
    if (o.apron) { g.fillStyle = o.apron; g.beginPath(); g.moveTo(xl + w * 0.22, top + H * 0.05); g.lineTo(xr - w * 0.22, top + H * 0.05); g.lineTo(xr - w * 0.12, hip + H * 0.2); g.lineTo(xl + w * 0.12, hip + H * 0.2); g.closePath(); g.fill(); g.stroke();
      g.beginPath(); g.moveTo(xl + w * 0.24, top + H * 0.05); g.lineTo(x - w * 0.12, top - H * 0.05); g.moveTo(xr - w * 0.24, top + H * 0.05); g.lineTo(x + w * 0.12, top - H * 0.05); g.stroke(); }
    if (o.lidl) { g.fillStyle = '#1b2f6e'; g.beginPath(); g.roundRect(xl - w * 0.04, top - H * 0.005, w * 1.08, hip - top + H * 0.02, w * 0.12); g.fill(); g.stroke();
      g.fillStyle = '#ffd400'; g.fillRect(xl - w * 0.04, top + (hip - top) * 0.42, w * 1.08, H * 0.03); g.fillStyle = '#e53935'; g.fillRect(xl - w * 0.04, top + (hip - top) * 0.42 + H * 0.03, w * 1.08, H * 0.012);
      if (!o.back) { g.fillStyle = '#f4f4f4'; g.fillRect(xl + w * 0.12, top + H * 0.05, w * 0.26, H * 0.035); g.fillStyle = '#1e4ea8'; g.fillRect(xl + w * 0.12, top + H * 0.05, w * 0.07, H * 0.035); } }
    g.restore();
  }

  // STANDING, facing you (o.back: facing away). ppm: pixels a metre at the feet. Arms: la / ra the upper arm out from
  // straight down (screen left / right), le / re the elbow's bend (negative brings the hand back in). Returns the hands
  // (l, r), the middle of the head and its half-height (hr), like the old figures did.
  function stand(g, who, x, y, ppm, o = {}) {
    load(who); const F = FOLK[who]; if (!F) return null; if (window.__inkLog) window.__inkLog.push(who);
    const k = ppm / 100 / PX, back = !!o.back, B = fr(who, back ? 'body_back' : 'body_front'), m = B[6], yb = y + (o.bob || 0);
    const hd = [x + m.hd[0] * k, yb + m.hd[1] * k], hh = F.H / 3.4 * ppm;
    // screen-left arm is the character's right (facing you) or left (going away)
    const sl = back ? 'L' : 'R', sr = back ? 'R' : 'L', shL = m.sh[sl], shR = m.sh[sr];
    const la = o.la ?? 0.12, ra = o.ra ?? 0.12, le = o.le ?? 0.08, re = o.re ?? 0.08;
    const out = { l: arm(null, who, sl, x + shL[0] * k, yb + shL[1] * k, k, la, le, -1), r: arm(null, who, sr, x + shR[0] * k, yb + shR[1] * k, k, ra, re, 1), head: [hd[0], hd[1] - hh * 0.5], hr: hh * 0.5 };
    if (!ready(who)) return out;
    const draw = (c) => {
      piece(c, who, B, x, yb, k);
      if (o.vest || o.apron || o.lidl) costume(c, who, x, yb, k, o, { L: shL, R: shR });
      const up = la > 2.2 || ra > 2.2;      // (arms up: behind the head)
      if (up) { arm(c, who, sl, x + shL[0] * k, yb + shL[1] * k, k, la, le, -1); arm(c, who, sr, x + shR[0] * k, yb + shR[1] * k, k, ra, re, 1); }
      head(c, who, hd[0], hd[1], k, back ? 'back' : OPEN[o.mouth] ? 'open' : 'front');
      if (!up) { arm(c, who, sl, x + shL[0] * k, yb + shL[1] * k, k, la, le, -1); arm(c, who, sr, x + shR[0] * k, yb + shR[1] * k, k, ra, re, 1); }
    };
    const box = [x - hh * 1.6, yb - F.H * ppm * 1.25, hh * 3.2, F.H * ppm * 1.3];
    if (o.sil || o.dim) tinted(g, box, o.sil || o.dim, o.sil ? 1 : (o.dimA ?? 0.5), draw); else draw(g);
    return out;
  }

  // WALKING (or running) across, the body turned 3/4 towards dir (1 = right, -1 = left), or straight away (o.away) or
  // towards you (o.toward). ph: where in the walk cycle (0..1, one cycle = two steps). o.arms: 'push' | 'carry' |
  // [[upper, elbow], [upper, elbow]] (near, far; + = forwards) to pose them, else they swing. Returns n / f (near and far hands).
  function walk(g, who, x, y, ppm, o = {}) {
    load(who); const F = FOLK[who]; if (!F) return null; if (window.__inkLog) window.__inkLog.push(who);
    const k = ppm / 100 / PX, dir = o.dir < 0 ? -1 : 1, v = o.away ? 'b' : o.toward ? 'f' : dir > 0 ? 'qr' : 'ql';
    const i = ((Math.floor((o.ph || 0) * 8) % 8) + 8) % 8, posed = (v === 'qr' || v === 'ql') && !(window.__bakedArms && !o.arms);      // (3/4: the arms are drawn here, posed or swinging)
    const B = fr(who, (posed ? 'walkna_' : 'walk_') + v + '_' + i), m = B[6], yb = y - (o.hop || 0);
    const hd = [x + m.hd[0] * k, yb + m.hd[1] * k], hh = F.H / 3.4 * ppm;
    let arms = null, near = null, far = null;
    if (posed) { const q = Math.sin((i / 8 + (window.__swingPh ?? SWING)) * 2 * Math.PI), run = o.lean > 0.1 ? 1.5 : 1;      // (swinging: each arm against its own side's leg, the forward one bent more)
      arms = o.arms === 'push' ? [[1.25, 0.25], [1.15, 0.3]] : o.arms === 'carry' ? [[0.7, 1.3], [0.6, 1.35]] : o.arms || [[(q > 0 ? 0.12 : 0.32) * q * run, 0.15 + 0.12 * Math.max(0, q) * run], [-0.32 * q * run, 0.15 + 0.25 * Math.max(0, -q) * run]];
      const zL = m.sh.L[2], nearSide = zL > m.sh.R[2] ? 'L' : 'R', farSide = nearSide === 'L' ? 'R' : 'L';
      near = [nearSide, m.sh[nearSide]]; far = [farSide, m.sh[farSide]]; }
    const out = { n: [x + dir * hh * 0.6, yb - F.H * ppm * 0.45], f: [x + dir * hh * 0.4, yb - F.H * ppm * 0.45], head: [hd[0], hd[1] - hh * 0.5], hr: hh * 0.5 };
    if (posed) { out.f = arm(null, who, far[0], x + far[1][0] * k, yb + far[1][1] * k, k, arms[1][0], arms[1][1], dir); out.n = arm(null, who, near[0], x + near[1][0] * k, yb + near[1][1] * k, k, arms[0][0], arms[0][1], dir); }
    if (!ready(who)) return out;
    const draw = (c) => {
      if (o.lean) { c.save(); c.translate(x, y); c.rotate(dir * o.lean * 0.5); c.translate(-x, -y); }
      if (posed) arm(c, who, far[0], x + far[1][0] * k, yb + far[1][1] * k, k, arms[1][0], arms[1][1], dir);
      piece(c, who, B, x, yb, k);
      if (o.vest || o.apron || o.lidl) { const s0 = fr(who, 'body_front')[6].sh; costume(c, who, x + (hd[0] - x) * 0.5, yb, k * 0.82, { ...o, back: v === 'b' }, s0); }
      head(c, who, hd[0], hd[1], k, v === 'b' ? 'back' : OPEN[o.mouth] ? 'open' : 'front');
      if (posed) arm(c, who, near[0], x + near[1][0] * k, yb + near[1][1] * k, k, arms[0][0], arms[0][1], dir);
      if (o.lean) c.restore();
    };
    const box = [x - hh * 1.8, yb - F.H * ppm * 1.25, hh * 3.6, F.H * ppm * 1.3];
    if (o.sil || o.dim) tinted(g, box, o.sil || o.dim, o.sil ? 1 : (o.dimA ?? 0.5), draw); else draw(g);
    return out;
  }
  // a strip of n walk-cycle frames side by side (the loading screen's walkers, stepped through by CSS): cell w x h, feet
  // at the bottom middle; carry: hands posed (returns frame 0's hands)
  function strip(g, who, n, cw, ch, ppm, o = {}) { let h0 = null; for (let i = 0; i < n; i++) { const r = walk(g, who, cw * i + cw / 2, ch - 1, ppm, { ...o, ph: i / n }); if (!i) h0 = r; } return h0; }
  // how far one walk cycle carries them (pixels, at ppm), across the screen in the walking view (turned 30 degrees: sin 30 = 0.5): so feet don't slide
  const cycleLen = (who, ppm) => FOLK[who] ? FOLK[who].stride / PX / 100 * ppm * 0.5 : ppm;
  const height = (who) => FOLK[who] ? FOLK[who].H : 1.75;
  window.InkFolk = { ALL, load, ready, rest, back, resting: false, log: null, pending: () => WAIT.size, castFor, reseed: (n) => { seed = n; for (const k in CASTS) delete CASTS[k]; }, fixedScene, stand, walk, strip, cycleLen, height, preload: (list) => (list || ALL).forEach(w => load(w)),
    // (tests: one arm alone, and where its joints are; tests/inkarms.test.mjs checks there's never a gap between them)
    _prof: (who) => armProfile(who),
    _arm: (g, who, side, x, y, k, a, e, dir) => { const U = fr(who, 'upper_' + side), F = fr(who, 'fore_' + side), P = armProfile(who), el = [x + dir * Math.sin(a) * U[6].len * k, y + Math.cos(a) * U[6].len * k];
      arm(g, who, side, x, y, k, a, e, dir); return { sh: [x, y], el, wr: [el[0] + dir * Math.sin(a + e) * F[6].len * k * P.h, el[1] + Math.cos(a + e) * F[6].len * k * P.h] }; } };
})();
