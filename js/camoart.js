// THE GUN CAMOS' PICTURES (js/camos.js has the list, js/weapons/mat.js puts them on a gun). Every one is drawn here in
// code the first time somebody wears it (or its page is open): no files. One picture is 512 x 256 and covers 25 x 12.5 cm
// of gun, and tiles both ways. Three kinds:
//   a person's camo: a coloured picture;
//   SILVER and GOLD: an engraving (r, g: which way the surface leans; b: how deep), the metal's colour is the shader's;
//   DARK MATTER: r cloud, g the bright threads through it, b its constellations, a kind of map the shader moves about.
// camoArt(id) -> { cv or data, kind, ... } for the shader; camoSwatch(id) -> a flat picture for a card or a page.
export const CW = 512, CH = 256;
const TAU = Math.PI * 2;

// ---- small helpers
const rng = (s) => () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const canvas = (w = CW, h = CH) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
// a thing drawn at x, y (r: how far it reaches), and again over the far edge where it hangs off this one: so it tiles
const at = (g, x, y, r, f, rot = 0, s = 1) => { for (const dx of [-CW, 0, CW]) for (const dy of [-CH, 0, CH]) { const X = x + dx, Y = y + dy, q = r * s; if (X + q < 0 || X - q > CW || Y + q < 0 || Y - q > CH) continue; g.save(); g.translate(X, Y); if (rot) g.rotate(rot); if (s !== 1) g.scale(s, s); f(g); g.restore(); } };
// n places at least gap apart (round the edges too)
const strew = (R, n, gap) => { const out = []; for (let i = 0; i < n; i++) for (let t = 0; t < 60; t++) { const x = R() * CW, y = R() * CH;
  if (out.every(p => { let dx = Math.abs(p[0] - x), dy = Math.abs(p[1] - y); dx = Math.min(dx, CW - dx); dy = Math.min(dy, CH - dy); return dx * dx + dy * dy > gap * gap; })) { out.push([x, y]); break; } } return out; };
// a soft-edged blotch: n points round a circle, wobbling, joined smoothly; sx stretches it
const blob = (R, r, n = 10, wob = 0.35, sx = 1) => { const q = []; for (let i = 0; i < n; i++) { const a = i / n * TAU, k = r * (1 - wob + 2 * wob * R()); q.push([Math.cos(a) * k * sx, Math.sin(a) * k]); }
  const p = new Path2D(), m = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], s = m(q[n - 1], q[0]); p.moveTo(...s); for (let i = 0; i < n; i++) p.quadraticCurveTo(...q[i], ...m(q[i], q[(i + 1) % n])); p.closePath(); return p; };
// a scatter of blotches (each one's shape and colour picked once, so its other half over the edge matches)
const blots = (g, R, n, gap, cols, r, wob = 0.35, sx = 1.3, k = 9) => { for (const [x, y] of strew(R, n, gap)) { const c = pick(R, cols), b = blob(R, r, k, wob, sx); at(g, x, y, r * sx * 1.5, () => { g.fillStyle = c; g.fill(b); }); } };
const fillAll = (g, c) => { g.fillStyle = c; g.fillRect(0, 0, CW, CH); };
const disc = (g, x, y, r, c) => { g.beginPath(); g.arc(x, y, r, 0, TAU); if (c) { g.fillStyle = c; g.fill(); } };
const oval = (g, x, y, a, b, c, rot = 0) => { g.beginPath(); g.ellipse(x, y, a, b, rot, 0, TAU); if (c) { g.fillStyle = c; g.fill(); } };
const path = (g, pts, close) => { g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(...p) : g.moveTo(...p)); if (close) g.closePath(); };
const pick = (R, a) => a[Math.floor(R() * a.length)];
const fillRound = (g, r, c) => { g.fillStyle = c; g.fillRect(-r, -r, r * 2, r * 2); };
// JOE's bird, stood side on with its wings up: drawn here, and raised off the gun in js/camoaddons.js
export const BIRD = [[-21, -21], [-14, -24], [-11, -28], [-6, -26], [-4, -20], [-3, -13], [3, -18], [10, -28], [11, -20], [20, -24], [17, -15], [26, -15], [20, -8], [25, -4], [17, 0], [12, 4], [17, 10], [25, 15], [15, 15], [8, 12], [5, 14], [5, 22], [9, 25], [-2, 25], [1, 22], [0, 14], [-6, 10], [-12, 2], [-13, -8], [-10, -16], [-14, -19]];
const FONT = '"Arial Black", Impact, Arial, sans-serif';

// ---- THE MATES: each one's own joke, as a camouflage you could wear
const ART = {
  // RONNIE, FOOD FIGHT: the old food guns' own colours back on the real ones, a different food on every gun (FOOD, below)
  cheese(g, R, gun) { (FOOD[gun] || FOOD.cheese)(g, R); },
  // TOMMY, ONE BALL SKIN: pink, cold, and it could do with a shave
  greens(g, R) {
    fillAll(g, '#eba793'); blots(g, R, 26, 48, ['rgba(243,184,166,0.9)', 'rgba(224,146,128,0.8)', 'rgba(240,150,140,0.55)', 'rgba(250,200,184,0.7)'], 34, 0.35, 1.3, 9);
    // goosebumps, every one with its own little shadow
    for (let j = 0; j < 16; j++) for (let i = 0; i < 32; i++) { const x = (i + (j & 1) * 0.5) * 16 + (R() - 0.5) * 6, y = j * 16 + 8 + (R() - 0.5) * 6, r = 2.6 + R() * 1.8; at(g, x, y, 8, () => { oval(g, 0.8, 1.7, r + 0.9, r + 0.3, 'rgba(176,92,80,0.5)'); disc(g, 0, 0, r, '#f3b9a8'); disc(g, -r * 0.3, -r * 0.35, r * 0.45, '#ffe0d6'); }); }
    for (const [x, y] of strew(R, 9, 90)) at(g, x, y, 6, () => { oval(g, 0, 0, 3.4, 2.7, '#8c4a3a'); oval(g, -0.8, -0.8, 1.1, 0.8, '#b87464'); }, R() * 3);
    g.lineCap = 'round'; for (const [x, y] of strew(R, 30, 50)) { const r = 9 + R() * 9, d = R() < 0.5 ? 1 : -1, n = 16 + Math.floor(R() * 12), a0 = R() * TAU;
      at(g, x, y, 34, () => { for (const [c, w, o] of [['rgba(150,70,60,0.45)', 2.6, 1.8], ['#38211a', 2, 0]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); for (let k = 0; k <= n; k++) { const a = a0 + d * k * 0.34, q = r * (0.35 + 0.65 * k / n); g[k ? 'lineTo' : 'moveTo'](Math.cos(a) * q + k * 0.55 + o * 0.6, Math.sin(a) * q * 0.8 + o); } g.stroke(); } }, R() * TAU); }
  },
  // CHLOE, CHESTER: her cockapoo's coat, curl by curl, and where he's been
  chester(g, R) {
    fillAll(g, '#a8713a'); blots(g, R, 26, 46, ['#b98149', '#96622f', '#c69258'], 32, 0.35, 1.2, 9);
    g.lineCap = 'round'; for (const [x, y] of strew(R, 210, 19)) { const r = 9 + R() * 7, a0 = R() * TAU, dir = R() < 0.5 ? 1 : -1, c = pick(R, ['#e9c48e', '#7d4d22', '#d3a567', '#69401b', '#f4dcb0']);
      at(g, x, y, 20, () => { for (const [dy, col, w] of [[1.6, 'rgba(70,38,14,0.45)', 4], [0, c, 3]]) { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); for (let k = 0; k <= 22; k++) { const a = a0 + dir * k * 0.36, q = r * (1 - k / 27); g[k ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q + dy); } g.stroke(); } }); }
    const paw = (c) => { g.fillStyle = c; g.beginPath(); g.moveTo(0, -4); g.bezierCurveTo(9, -4, 17, 7, 13, 13); g.bezierCurveTo(9, 18, 4, 13, 0, 13); g.bezierCurveTo(-4, 13, -9, 18, -13, 13); g.bezierCurveTo(-17, 7, -9, -4, 0, -4); g.fill(); for (const [x, y, r] of [[-14.5, -4, -0.4], [-5.5, -13, -0.1], [5.5, -13, 0.1], [14.5, -4, 0.4]]) oval(g, x, y, 4.6, 6.6, c, r); };
    for (const [x, y] of strew(R, 13, 84)) at(g, x, y, 34, () => { g.save(); g.translate(1.5, 2.5); paw('rgba(70,20,40,0.5)'); g.restore(); paw('#ff3f8e'); g.save(); g.scale(0.62, 0.62); g.translate(-3, -2); paw('rgba(255,190,220,0.55)'); g.restore(); }, (R() - 0.5) * 1.6, 1.15);
  },
  // LEWIS, CR7: wrapped in Portugal's colours, his man's name down the side of it
  tall(g, R) {
    fillAll(g, '#c20f2c'); blots(g, R, 22, 54, ['#d81f3a', '#a40a22', '#b80d28'], 38, 0.35, 1.4, 9);
    // the wave of the flag: green, edged in gold, running right round
    const Y = (x, y0) => y0 + Math.sin(x / CW * TAU * 2) * 17, band = (y0, h, c) => { for (const o of [-CH, 0, CH]) { g.fillStyle = c; g.beginPath(); for (let x = -8; x <= CW + 8; x += 8) g.lineTo(x, Y(x, y0 + o)); for (let x = CW + 8; x >= -8; x -= 8) g.lineTo(x, Y(x, y0 + o) + h); g.fill(); } };
    band(136, 78, '#f0c23a'); band(141, 68, '#0a6b3b'); band(150, 10, '#0f8449'); band(190, 8, '#075230'); band(224, 5, '#f0c23a');
    const cr = (t, s) => { g.font = `italic 900 ${s}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = s * 0.2; g.strokeStyle = '#5c0712'; g.strokeText(t, 2, 4); g.lineWidth = s * 0.13; g.strokeStyle = '#f0c23a'; g.strokeText(t, 0, 0); g.fillStyle = '#fff'; g.fillText(t, 0, 0); };
    at(g, 128, 66, 110, () => cr('CR7', 82)); at(g, 384, 74, 110, () => cr('CR7', 82)); at(g, 20, 178, 60, () => cr('7', 58)); at(g, 256, 178, 110, () => cr('CR7', 58));
    // a football here and there
    const ball = () => { disc(g, 1.5, 3, 19, 'rgba(0,0,0,0.35)'); disc(g, 0, 0, 18, '#fff'); g.save(); g.beginPath(); g.arc(0, 0, 18, 0, TAU); g.clip(); g.fillStyle = '#17181c'; for (let i = -1; i < 5; i++) { const a = i * TAU / 5 - 0.3, d = i < 0 ? 0 : 17; g.beginPath(); for (let k = 0; k < 5; k++) g.lineTo(Math.cos(a) * d + Math.cos(k * TAU / 5 + 1.25) * 6.6, Math.sin(a) * d + Math.sin(k * TAU / 5 + 1.25) * 6.6); g.fill(); } g.restore(); };
    for (const [x, y, r] of [[256, 40, 0], [138, 186, 1], [386, 188, 2], [506, 60, 0.5]]) at(g, x, y, 24, ball, r);
  },
  // HARRY, ELEVEN DAYS: his longest relationship, counted
  eleven(g, R) {
    fillAll(g, '#3d0a20'); blots(g, R, 24, 50, ['#5b1030', '#2a0615', '#741a40'], 34, 0.35, 1.3, 9);
    const H = (s) => { g.beginPath(); g.moveTo(0, s * 0.95); g.bezierCurveTo(-s * 1.5, -s * 0.1, -s * 0.85, -s * 1.15, 0, -s * 0.42); g.bezierCurveTo(s * 0.85, -s * 1.15, s * 1.5, -s * 0.1, 0, s * 0.95); g.closePath(); };
    const zig = (s) => [[0, -s * 0.6], [-s * 0.26, -s * 0.2], [s * 0.2, s * 0.06], [-s * 0.16, s * 0.42], [0, s * 1.05]];
    let i = 0; for (const [x, y] of strew(R, 30, 52)) { const s = 17 + R() * 9, broke = i++ % 3 === 0, c = pick(R, ['#ff4d7d', '#e11d48', '#ff86a8', '#ffb3c7']), rot = (R() - 0.5) * 0.8;
      at(g, x, y, 40, () => { if (!broke) { g.save(); g.translate(1.5, 3); H(s); g.fillStyle = 'rgba(0,0,0,0.4)'; g.fill(); g.restore(); H(s); g.fillStyle = c; g.fill(); oval(g, -s * 0.42, -s * 0.38, s * 0.2, s * 0.12, 'rgba(255,255,255,0.7)', -0.6); return; }
        for (const d of [-1, 1]) { g.save(); g.translate(d * 4, d * 1.5); g.rotate(d * 0.16); g.beginPath(); path(g, [...zig(s), [d * s * 2, s * 1.2], [d * s * 2, -s * 1.4], [0, -s * 1.4]], true); g.clip(); H(s); g.fillStyle = '#9b8790'; g.fill(); g.strokeStyle = '#d9ccd1'; g.lineWidth = 2; g.stroke(); g.restore(); } }, rot); }
    // the tally: five, five, one
    g.lineCap = 'round'; for (const [x, y] of strew(R, 4, 118)) at(g, x, y, 62, () => { for (const [dx, col, w] of [[1.5, 'rgba(0,0,0,0.6)', 5], [0, '#fff4f7', 4]]) { g.strokeStyle = col; g.lineWidth = w; for (const q of [-46, 0]) { for (let k = 0; k < 4; k++) { g.beginPath(); g.moveTo(q + k * 8 + dx, -12 + (k % 2) * 2 + dx); g.lineTo(q + k * 8 - 1 + dx, 12 + dx); g.stroke(); } g.beginPath(); g.moveTo(q - 6 + dx, 9 + dx); g.lineTo(q + 30 + dx, -9 + dx); g.stroke(); } g.beginPath(); g.moveTo(46 + dx, -12 + dx); g.lineTo(45 + dx, 12 + dx); g.stroke(); } }, -0.12);
  },
  // AIDAN O, JUST THE ONE: he said that in 2016
  stout(g, R) {
    fillAll(g, '#1a0f0a'); const pint = (tilt) => { g.save(); g.rotate(tilt); const w = 15, b = 10.5, h = 25; g.beginPath(); g.moveTo(-w, -h); g.bezierCurveTo(-w - 2.5, -4, -b - 1, 4, -b, h); g.lineTo(b, h); g.bezierCurveTo(b + 1, 4, w + 2.5, -4, w, -h); g.closePath(); g.save(); g.shadowColor = 'rgba(0,0,0,0.7)'; g.shadowBlur = 5; g.shadowOffsetY = 3; g.fillStyle = '#120806'; g.fill(); g.restore(); g.save(); g.clip();
      const q = g.createLinearGradient(-w, 0, w, 0); q.addColorStop(0, '#4a1d0f'); q.addColorStop(0.25, '#170906'); q.addColorStop(0.75, '#0d0504'); q.addColorStop(1, '#3a170c'); g.fillStyle = q; g.fillRect(-20, -h, 40, 60); g.fillStyle = '#c9a77a'; g.fillRect(-20, -h + 11, 40, 4); g.fillStyle = '#f4e6c8'; g.fillRect(-20, -h - 3, 40, 15); g.fillStyle = 'rgba(255,255,255,0.32)'; g.fillRect(-w + 3.5, -h, 2.6, 46); g.restore(); g.strokeStyle = 'rgba(235,220,200,0.55)'; g.lineWidth = 1.4; g.stroke(); oval(g, 0, -h, w, 3.4, '#fff5dd'); g.restore(); };
    for (let r = 0; r < 4; r++) for (let c = 0; c < 13; c++) { const x = (c + (r % 2) * 0.5) * CW / 13, y = (r + 0.5) * CH / 4; g.fillStyle = r % 2 ? '#241610' : '#130a07'; g.fillRect(x - 21, y - 33, 42, 66); }
    for (let r = 0; r < 4; r++) for (let c = 0; c < 13; c++) { const x = (c + (r % 2) * 0.5) * CW / 13, y = (r + 0.5) * CH / 4, tilt = (R() - 0.5) * 0.3; at(g, x, y + 2, 38, () => pint(tilt)); }
  },
  // NOAH, RED DEVIL: United's red, black and gold, and somebody with a fork
  scrum(g, R) {
    fillAll(g, '#c4080f'); blots(g, R, 17, 74, ['#15090a', '#1d0c0d'], 38, 0.42, 1.5, 9); blots(g, R, 22, 52, ['#e0222a', '#9c060c'], 17, 0.45, 1.6, 8);
    g.strokeStyle = 'rgba(246,200,48,0.85)'; g.lineWidth = 4; g.lineCap = 'round'; for (const [x, y] of strew(R, 11, 90)) at(g, x, y, 34, () => { g.beginPath(); g.moveTo(-24, 5); g.quadraticCurveTo(-6, -9, 24, -4); g.stroke(); }, R() * 0.8 - 0.4);
    const devil = () => { // his fork, his horns, his ears, a face that's just watched his team concede
      g.save(); g.rotate(0.42); g.strokeStyle = '#2b1500'; g.lineCap = 'butt'; for (const [c, w] of [['#2b1500', 8], ['#f6c830', 4.6]]) { g.strokeStyle = c; g.lineWidth = w; path(g, [[0, 44], [0, -36]]); g.stroke(); path(g, [[-12, -44], [-12, -30], [12, -30], [12, -44]]); g.stroke(); path(g, [[0, -30], [0, -47]]); g.stroke(); } g.restore();
      const face = (c, o) => { g.fillStyle = c; for (const d of [-1, 1]) { g.beginPath(); g.moveTo(d * (7 - o), -17); g.quadraticCurveTo(d * 12, -30 - o, d * (21 + o), -36 - o); g.quadraticCurveTo(d * (25 + o), -20, d * (17 + o), -9); g.fill(); g.beginPath(); g.moveTo(d * 16, -8 - o); g.lineTo(d * (30 + o), -13 - o); g.lineTo(d * 17, 5 + o); g.fill(); }
        g.beginPath(); g.moveTo(-19 - o, -8); g.bezierCurveTo(-17 - o, -26 - o, 17 + o, -26 - o, 19 + o, -8); g.bezierCurveTo(20 + o, 8, 10, 17, 0, 31 + o * 1.6); g.bezierCurveTo(-10, 17, -20 - o, 8, -19 - o, -8); g.fill(); };
      face('#160506', 3.4); face('#ec1c24', 0); g.fillStyle = '#ffd84a'; for (const d of [-1, 1]) { g.beginPath(); g.moveTo(d * 3, -5); g.lineTo(d * 14, -11); g.quadraticCurveTo(d * 12, -1, d * 4, -1.5); g.fill(); disc(g, d * 7.5, -4.6, 1.8, '#160506'); }
      g.fillStyle = '#160506'; g.beginPath(); g.moveTo(-10, 6); g.quadraticCurveTo(0, 14, 10, 6); g.quadraticCurveTo(0, 9, -10, 6); g.fill(); g.beginPath(); g.moveTo(-4, 14); g.lineTo(4, 14); g.lineTo(0, 27); g.fill(); g.lineWidth = 3; g.strokeStyle = '#160506'; for (const d of [-1, 1]) { path(g, [[d * 2, -9], [d * 15, -15]]); g.stroke(); } };
    for (const [x, y, r] of [[66, 62, -0.12], [322, 62, 0.1], [194, 188, 0.12], [450, 190, -0.1]]) at(g, x, y, 60, devil, r, 1.12);
  },
  // OLIVER, MY HONEST REACTION: his jacket, black and orange, and his face about it
  unbox(g, R) {
    fillAll(g, '#121212'); blots(g, R, 20, 62, ['#e8921c', '#f0a02c'], 40, 0.46, 1.5, 10); blots(g, R, 26, 48, ['#2a2a2a', '#0a0a0a'], 19, 0.45, 1.6, 9); blots(g, R, 16, 60, ['#b8660c'], 12, 0.45, 1.5, 8);
    // (nothing. Not a thing)
    const me = () => { g.lineJoin = g.lineCap = 'round'; oval(g, 1.5, 4, 27, 32, 'rgba(0,0,0,0.5)'); oval(g, 0, 1, 26, 31, '#f1c7a4'); g.fillStyle = '#5a3a22'; g.beginPath(); g.moveTo(-26, 4); g.bezierCurveTo(-25, 40, 25, 40, 26, 4); g.quadraticCurveTo(18, 14, 9, 11); g.lineTo(-9, 11); g.quadraticCurveTo(-18, 14, -26, 4); g.fill();
      g.fillStyle = '#1c2a3c'; g.beginPath(); g.moveTo(-27, -10); g.bezierCurveTo(-26, -40, 26, -40, 27, -10); g.quadraticCurveTo(0, -20, -27, -10); g.fill(); g.fillStyle = '#121d2b'; g.beginPath(); g.moveTo(-23, -13); g.quadraticCurveTo(0, -24, 23, -13); g.quadraticCurveTo(0, -8, -23, -13); g.fill();
      g.fillStyle = 'rgba(255,255,255,0.5)'; g.strokeStyle = '#0c0c0e'; g.lineWidth = 3.4; for (const d of [-1, 1]) { g.beginPath(); g.roundRect(d * 11.5 - 9.5, -7, 19, 13, 3.5); g.fill(); g.stroke(); path(g, [[d * 6, -1], [d * 16, -1]]); g.lineWidth = 2; g.stroke(); g.lineWidth = 3.4; } path(g, [[-2, -3], [2, -3]]); g.stroke(); g.lineWidth = 2.8; g.strokeStyle = '#7a3b30'; path(g, [[-7, 18], [7, 18]]); g.stroke(); };
    for (const [x, y, r] of [[82, 66, 0], [338, 64, 0], [210, 194, 0], [466, 192, 0]]) at(g, x, y, 46, me, r, 1.14);
  },
  // DYLAN, BLOWING BUBBLES: claret, blue, and they fly so high
  bubbles(g, R) {
    fillAll(g, '#5c1228'); blots(g, R, 24, 50, ['#7a1b38', '#43091b', '#6b1630'], 36, 0.35, 1.3, 9);
    const ball = (r) => { const q = g.createRadialGradient(-r * 0.25, -r * 0.3, r * 0.1, 0, 0, r); q.addColorStop(0, 'rgba(150,215,245,0.18)'); q.addColorStop(0.68, 'rgba(110,190,232,0.42)'); q.addColorStop(0.9, 'rgba(142,214,248,0.95)'); q.addColorStop(1, 'rgba(214,244,255,1)'); disc(g, 0, 0, r, q); g.lineCap = 'round'; g.strokeStyle = 'rgba(255,255,255,0.95)'; g.lineWidth = Math.max(1.5, r * 0.11); g.beginPath(); g.arc(0, 0, r * 0.7, Math.PI * 1.08, Math.PI * 1.45); g.stroke(); g.strokeStyle = 'rgba(255,170,205,0.75)'; g.lineWidth = Math.max(1, r * 0.08); g.beginPath(); g.arc(0, 0, r * 0.76, 0.25, 1.2); g.stroke(); disc(g, r * 0.32, -r * 0.42, r * 0.09, '#fff'); };
    for (const [x, y] of strew(R, 13, 82)) { const r = 26 + R() * 12; at(g, x, y, 40, () => ball(r)); } for (const [x, y] of strew(R, 34, 38)) { const r = 7 + R() * 8; at(g, x, y, 18, () => ball(r)); } for (const [x, y] of strew(R, 60, 20)) at(g, x, y, 6, () => ball(3.4));
    // (one's always just popped)
    for (const [x, y] of strew(R, 5, 120)) at(g, x, y, 24, () => { g.strokeStyle = '#d8f3ff'; g.lineWidth = 2.6; g.lineCap = 'round'; for (let k = 0; k < 9; k++) { const a = k / 9 * TAU; g.beginPath(); g.moveTo(Math.cos(a) * 9, Math.sin(a) * 9); g.lineTo(Math.cos(a) * 17, Math.sin(a) * 17); g.stroke(); } });
  },
  // CONNOR, LUCKY CLOVER: a field of them. There's a four-leaf one in there somewhere
  jig(g, R) {
    fillAll(g, '#0a3a22'); blots(g, R, 24, 50, ['#0d4a2b', '#072c19', '#115834'], 34, 0.35, 1.3, 9);
    const clover = (n, r, c, lt, dk) => { const leaf = (k) => { g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(-r * k, -r * 0.25, -r * 0.95 * k, -r * 1.25, -r * 0.28 * k, -r * 1.16); g.quadraticCurveTo(-r * 0.06, -r * 1.1, 0, -r * 0.9); g.quadraticCurveTo(r * 0.06, -r * 1.1, r * 0.28 * k, -r * 1.16); g.bezierCurveTo(r * 0.95 * k, -r * 1.25, r * k, -r * 0.25, 0, 0); };
      g.lineCap = 'round'; g.strokeStyle = dk; g.lineWidth = r * 0.24; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(r * 0.1, r * 0.8, r * 0.5, r * 1.25); g.stroke(); g.strokeStyle = c; g.lineWidth = r * 0.14; g.stroke();
      const go = (f) => { for (let i = 0; i < n; i++) { g.save(); g.rotate(n === 4 ? (i + 0.5) * TAU / 4 : (i - 1) * TAU / 3.4); f(); g.restore(); } }, k = n === 4 ? 0.86 : 1;
      go(() => { leaf(k * 1.04); g.lineWidth = r * 0.2; g.strokeStyle = dk; g.lineJoin = 'round'; g.stroke(); }); go(() => { leaf(k); g.fillStyle = c; g.fill(); g.save(); g.translate(0, -r * 0.1); g.scale(0.62, 0.7); leaf(k); g.fillStyle = lt; g.fill(); g.restore(); g.strokeStyle = dk; g.lineWidth = r * 0.055; path(g, [[0, -r * 0.1], [0, -r * 0.85]]); g.stroke(); }); };
    const P = [['#1f9a4e', '#33bd66', '#052414'], ['#2cb25e', '#5bdc87', '#052414'], ['#157a3d', '#23994f', '#052414']];
    for (const [x, y] of strew(R, 44, 46)) { const c = pick(R, P), r = 17 + R() * 11; at(g, x, y, r * 1.6, () => clover(3, r, ...c), R() * TAU); }
    for (const [x, y, r] of [[150, 70, 0.2], [404, 190, -0.3]]) at(g, x, y, 60, () => clover(4, 34, '#f0c23a', '#ffe58f', '#4a2f04'), r);
  },
  // ETHAN, PEPSI MAX: straight out of the fridge
  rage(g, R) {
    const q = g.createLinearGradient(0, 0, 0, CH); q.addColorStop(0, '#07080c'); q.addColorStop(0.3, '#0a1230'); q.addColorStop(0.5, '#0a2f8c'); q.addColorStop(0.7, '#0a1230'); q.addColorStop(1, '#07080c'); g.fillStyle = q; g.fillRect(0, 0, CW, CH);
    // ice-blue streaks round the can
    for (let i = 0; i < 26; i++) { const y = R() * CH, w = 60 + R() * 170, x = R() * CW, h = 1.5 + R() * 4; at(g, x, y, w, () => { const k = g.createLinearGradient(-w, 0, w, 0); k.addColorStop(0, 'rgba(40,130,255,0)'); k.addColorStop(0.5, i % 3 ? 'rgba(38,120,255,0.75)' : 'rgba(150,215,255,0.85)'); k.addColorStop(1, 'rgba(40,130,255,0)'); g.fillStyle = k; g.fillRect(-w, -h / 2, w * 2, h); }); }
    const globe = (r) => { disc(g, 1.5, 3, r + 3, 'rgba(0,0,0,0.55)'); disc(g, 0, 0, r + 2.5, '#fff'); g.save(); g.beginPath(); g.arc(0, 0, r, 0, TAU); g.clip(); fillRound(g, r, '#fff'); g.fillStyle = '#e0142f'; g.beginPath(); g.moveTo(-r, r * 0.02); g.bezierCurveTo(-r * 0.45, -r * 0.5, r * 0.3, r * 0.12, r, -r * 0.42); g.lineTo(r, -r); g.lineTo(-r, -r); g.fill(); g.fillStyle = '#0b4fd0'; g.beginPath(); g.moveTo(-r, r * 0.42); g.bezierCurveTo(-r * 0.3, -r * 0.1, r * 0.4, r * 0.5, r, r * 0.02); g.lineTo(r, r); g.lineTo(-r, r); g.fill(); oval(g, -r * 0.4, -r * 0.58, r * 0.34, r * 0.15, 'rgba(255,255,255,0.45)', -0.5); g.restore(); };
    const word = (t, s, c) => { g.font = `italic 900 ${s}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = s * 0.16; g.strokeStyle = '#04060c'; g.strokeText(t, 1, 2.5); g.fillStyle = c; g.fillText(t, 0, 0); };
    for (const [x, y] of [[54, 64], [310, 192]]) { at(g, x, y, 48, () => globe(36)); at(g, x + 118, y - 16, 90, () => word('PEPSI', 40, '#fff')); at(g, x + 128, y + 22, 90, () => word('MAX', 46, '#5cb8ff')); } for (const [x, y] of [[310, 60], [54, 196]]) { at(g, x, y, 90, () => word('MAX', 58, '#fff')); at(g, x + 118, y, 40, () => globe(27)); }
    // cold: beads of water all over it
    for (const [x, y] of strew(R, 90, 20)) { const r = 1.8 + R() * 3.4; at(g, x, y, 8, () => { oval(g, 0.6, 1.4, r, r * 1.15, 'rgba(0,0,0,0.45)'); oval(g, 0, 0, r, r * 1.12, 'rgba(150,205,255,0.5)'); disc(g, -r * 0.3, -r * 0.4, r * 0.34, '#fff'); }); }
  },
  // IAN, CANVEY LAKE: a disgrace. Nice sofa, though
  lake(g, R) {
    fillAll(g, '#2e3a22'); blots(g, R, 40, 34, ['#3b4a29', '#232e1c', '#4a5a30', '#1a2418', '#39492f'], 30, 0.35, 1.9, 10);
    g.lineCap = 'round'; for (const [x, y] of strew(R, 26, 44)) { const l = 14 + R() * 20; at(g, x, y, 40, () => { g.strokeStyle = 'rgba(170,186,120,0.55)'; g.lineWidth = 2; g.beginPath(); g.moveTo(-l, 0); g.quadraticCurveTo(-l / 2, -5, 0, 0); g.quadraticCurveTo(l / 2, 5, l, 0); g.stroke(); }); }
    const dk = '#0e1510', lt = '#8b9560', K = { line: (w = 3, c = lt) => { g.lineWidth = w; g.strokeStyle = c; g.lineCap = g.lineJoin = 'round'; } };
    const carp = () => { g.fillStyle = dk; const body = () => { g.beginPath(); g.moveTo(-34, 2); g.bezierCurveTo(-22, -17, 8, -20, 28, -3); g.lineTo(46, -15); g.quadraticCurveTo(40, 0, 47, 15); g.lineTo(28, 5); g.bezierCurveTo(8, 19, -22, 17, -34, 2); g.closePath(); }; g.save(); g.translate(2, 3); body(); g.fillStyle = 'rgba(0,0,0,0.4)'; g.fill(); g.restore(); body(); g.fillStyle = '#a07a34'; g.fill(); K.line(2.4, '#3b2a0e'); g.stroke(); g.save(); body(); g.clip(); K.line(1.5, 'rgba(70,46,12,0.8)'); for (let i = -2; i < 6; i++) for (let j = -2; j < 3; j++) { g.beginPath(); g.arc(-8 + i * 8 + (j & 1) * 4, j * 8, 5, -1.2, 1.2); g.stroke(); } g.fillStyle = 'rgba(255,222,140,0.35)'; g.fillRect(-36, -18, 70, 9); g.restore(); disc(g, -23, -2, 3, '#f4e7bd'); disc(g, -23.5, -2, 1.6, '#120c04'); K.line(2.2, '#3b2a0e'); g.beginPath(); g.moveTo(-14, -8); g.quadraticCurveTo(-9, 1, -14, 9); g.stroke(); };
    const sofa = () => { const R4 = (x, y, w, h, r, c) => { g.beginPath(); g.roundRect(x, y, w, h, r); g.fillStyle = c; g.fill(); K.line(2.2, '#33120c'); g.stroke(); }; R4(-32, -23, 64, 30, 8, '#9c3b2b'); R4(-28, -2, 28, 15, 5, '#c25540'); R4(0, -2, 28, 15, 5, '#c25540'); R4(-42, -9, 15, 29, 7, '#ad4532'); R4(27, -9, 15, 29, 7, '#ad4532'); R4(-28, 11, 56, 9, 3, '#8a3224'); g.fillStyle = 'rgba(110,130,60,0.9)'; g.fill(blob(rng(4), 8, 8, 0.4, 1.6)); };
    const boot = () => { g.beginPath(); g.moveTo(-11, -23); g.lineTo(8, -23); g.lineTo(8, 1); g.quadraticCurveTo(26, 3, 27, 14); g.lineTo(27, 18); g.lineTo(-12, 18); g.closePath(); g.fillStyle = '#4c5a63'; g.fill(); K.line(2.4, dk); g.stroke(); g.fillStyle = '#1b2226'; g.fillRect(-13, 16, 41, 5); g.fillStyle = '#7d8f99'; g.fillRect(-9, -21, 4, 34); };
    const trolley = () => { K.line(3, '#b9c2ad'); path(g, [[-30, -22], [-21, -22], [-12, 9], [22, 9], [28, -15], [-19, -15]]); g.stroke(); K.line(1.6, '#b9c2ad'); for (let i = 0; i < 5; i++) { path(g, [[-11 + i * 8, -15], [-8 + i * 7, 9]]); g.stroke(); } path(g, [[-16, -3], [25, -3]]); g.stroke(); for (const x of [-9, 19]) { disc(g, x, 17, 4.6, dk); disc(g, x, 17, 2, '#b9c2ad'); } };
    const S = [[carp, 66, 58, -0.15], [sofa, 196, 74, 0.12], [boot, 306, 50, -0.4], [carp, 430, 84, 3.4], [trolley, 118, 188, 0.3], [carp, 262, 196, 0.2], [boot, 480, 196, 0.5], [trolley, 372, 180, -0.35]];
    for (const [f, x, y, r] of S) { at(g, x, y, 60, () => { g.strokeStyle = 'rgba(178,194,128,0.4)'; g.lineWidth = 1.8; for (const k of [1, 1.26]) { g.beginPath(); g.ellipse(0, 6, 46 * k, 27 * k, 0, 0, TAU); g.stroke(); } }); at(g, x, y, 60, f, r); }
  },
  // ALFIE, BLUE LION: Chelsea, and he'll tell you
  tail(g, R) {
    fillAll(g, '#0a4aa6'); blots(g, R, 24, 50, ['#0d57c2', '#073a86', '#0b50b2'], 34, 0.35, 1.3, 9); g.strokeStyle = 'rgba(255,255,255,0.14)'; g.lineWidth = 3; for (let i = -2; i < 9; i++) { path(g, [[i * 64, 0], [i * 64 + 128, CH / 2], [i * 64, CH]]); g.stroke(); }
    // the lion, up on his back legs with his staff (thick strokes, the outline first)
    const rampant = (c, o) => { g.strokeStyle = g.fillStyle = c; g.lineCap = g.lineJoin = 'round'; const L = (w, p) => { g.lineWidth = w + o * 2; g.beginPath(); g.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 4) g.quadraticCurveTo(p[i], p[i + 1], p[i + 2], p[i + 3]); g.stroke(); };
      L(17, [-4, -12, -2, 6, 9, 17]); L(12, [9, 17, 14, 22, 8, 31]); L(7, [8, 30, 4, 36, -1, 42]); L(6, [-1, 42, -5, 43, -9, 42]); L(8, [12, 20, 22, 26, 20, 36]); L(6, [20, 36, 19, 42, 11, 43]);
      L(7, [-6, -10, -17, -10, -24, -17]); L(5, [-24, -17, -27, -20, -29, -17]); L(7, [-5, -1, -15, 3, -22, -3]); L(5, [-22, -3, -26, -6, -28, -2]); L(4.4, [15, 16, 32, 14, 27, -4, 23, -18, 33, -26]); disc(g, 33, -28, 5 + o); oval(g, 36, -31, 6 + o, 4 + o, c, -0.8);
      for (let i = 0; i < 9; i++) { const a = -2.7 + i * 0.52; disc(g, -4 + Math.cos(a) * 11, -25 + Math.sin(a) * 11, 6 + o); } disc(g, -4, -25, 12 + o); g.beginPath(); g.ellipse(-14, -23, 9 + o, 6 + o, 0.15, 0, TAU); g.fill(); };
    const lion = () => { g.lineCap = 'round'; for (const [c, w] of [['#04204c', 9], ['#f2c541', 4.6]]) { g.strokeStyle = c; g.lineWidth = w; path(g, [[-27, -44], [-27, 44]]); g.stroke(); disc(g, -27, -46, w * 0.95, c); } rampant('#04204c', 3); rampant('#fff', 0); disc(g, -13, -28, 1.9, '#04204c'); disc(g, -22, -24, 2.3, '#04204c'); g.strokeStyle = '#04204c'; g.lineWidth = 1.8; g.beginPath(); g.moveTo(-20, -19); g.quadraticCurveTo(-15, -17, -11, -20); g.stroke(); g.strokeStyle = '#c9d8ee'; g.lineWidth = 2; for (const [a, b] of [[1, -31], [6, -25], [3, -17], [-1, -37]]) { g.beginPath(); g.arc(a, b, 3.4, 0.2, 2.6); g.stroke(); } };
    for (const [x, y] of [[72, 66], [328, 66], [200, 194], [456, 194]]) at(g, x, y, 66, lion, 0, 1.2);
    const star = (r) => { g.beginPath(); for (let k = 0; k < 10; k++) { const a = k * TAU / 10 - TAU / 4, q = k & 1 ? r * 0.42 : r; g.lineTo(Math.cos(a) * q, Math.sin(a) * q); } g.closePath(); }; for (const [x, y] of [[200, 56], [456, 56], [72, 192], [328, 192]]) at(g, x, y, 24, () => { g.save(); g.translate(1, 2); star(17); g.fillStyle = '#04204c'; g.fill(); g.restore(); star(16); g.fillStyle = '#f2c541'; g.fill(); });
  },
  // AIDAN W, TROPHY CABINET: any day now
  cabinet(g, R) {
    fillAll(g, '#0d1733'); blots(g, R, 22, 52, ['#142248', '#091026', '#1a2b58'], 36, 0.35, 1.3, 9);
    // dust, and the clean patches in it where a cup would stand
    for (let i = 0; i < 700; i++) disc(g, R() * CW, R() * CH, 0.6 + R() * 1.1, `rgba(196,206,226,${(0.15 + R() * 0.35).toFixed(2)})`);
    const cup = () => { g.beginPath(); g.moveTo(-14, -24); g.lineTo(14, -24); g.bezierCurveTo(14, -4, 8, 2, 3, 4); g.lineTo(3, 13); g.lineTo(11, 16); g.lineTo(11, 23); g.lineTo(-11, 23); g.lineTo(-11, 16); g.lineTo(-3, 13); g.lineTo(-3, 4); g.bezierCurveTo(-8, 2, -14, -4, -14, -24); g.closePath(); };
    for (const [x, y] of [[62, 190], [214, 58], [330, 196], [470, 70]]) at(g, x, y, 60, () => { g.setLineDash([6, 5]); g.lineWidth = 2.6; g.strokeStyle = '#dfe7f7'; cup(); g.fillStyle = '#060b1a'; g.fill(); g.stroke(); for (const d of [-1, 1]) { g.beginPath(); g.ellipse(d * 17, -13, 7, 8, 0, 0, TAU); g.stroke(); } g.setLineDash([]); }, 0, 1.12);
    const spider = () => { g.strokeStyle = '#04060c'; g.lineWidth = 2.4; for (const d of [-1, 1]) for (let k = 0; k < 4; k++) { const a = -0.8 + k * 0.5; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(d * 11, -9 + k * 5, d * 15, Math.sin(a) * 15 + 4); g.stroke(); } disc(g, 0, 3, 7, '#04060c'); disc(g, 0, -5, 4.4, '#04060c'); disc(g, -1.6, -6, 1.1, '#fff'); disc(g, 1.6, -6, 1.1, '#fff'); };
    // (the webs are real ones, strung off the gun: js/camoaddons.js)
    for (const [x, y, r] of [[156, 92, 0.5], [386, 156, 2.6], [22, 62, 1]]) at(g, x, y, 24, spider, r);
  },
  // BEN, NEW HAIRLINE: Turkey's red and white. He's only there for the weather
  turkey(g, R) {
    fillAll(g, '#dc0f1e'); blots(g, R, 24, 50, ['#ea2230', '#b80a17', '#c80d1b'], 36, 0.35, 1.3, 9);
    const star = (r) => { g.beginPath(); for (let k = 0; k < 10; k++) { const a = k * TAU / 10 + Math.PI, q = k & 1 ? r * 0.39 : r; g.lineTo(Math.cos(a) * q, Math.sin(a) * q); } g.closePath(); g.fill(); };
    const moon = (r) => { for (const [dx, dy, c] of [[2, 4, 'rgba(70,0,6,0.5)'], [0, 0, '#fff']]) { g.fillStyle = c; g.beginPath(); g.arc(dx, dy, r, 0.58, TAU - 0.58); g.arc(dx + r * 0.26, dy, r * 0.79, TAU - 0.72, 0.72, true); g.closePath(); g.fill(); g.save(); g.translate(r * 0.86 + dx, dy); star(r * 0.42); g.restore(); } };
    for (const [x, y, r] of [[60, 66, 0], [316, 66, 0], [188, 194, 0], [444, 194, 0]]) at(g, x, y, 80, () => moon(44), r); for (const [x, y, r] of [[196, 58, -0.2], [452, 62, 0.2], [66, 192, 0.2], [322, 194, -0.2]]) at(g, x, y, 40, () => moon(20), r);
    for (const [x, y] of [[128, 128], [256, 124], [384, 130], [506, 126], [128, 4], [256, 2], [384, 0], [508, 4]]) at(g, x, y, 16, () => { g.fillStyle = '#fff'; star(9); }, 0.3);
  },
  // JOE, LIVER BIRD: he's told you about Istanbul
  worm(g, R) {
    fillAll(g, '#c10d26'); blots(g, R, 24, 50, ['#d31a34', '#9a0a1d', '#b20b22'], 36, 0.35, 1.3, 9);
    // a scarf's stripes, woven, along the bottom
    for (let x = 0; x < CW; x += 32) { g.fillStyle = x % 64 ? '#e9e4da' : '#8c0819'; g.fillRect(x, 118, 32, 26); } g.fillStyle = 'rgba(0,0,0,0.13)'; for (let x = 0; x < CW; x += 4) g.fillRect(x, 118, 1.4, 26); g.fillStyle = '#f2c541'; g.fillRect(0, 114, CW, 4); g.fillRect(0, 144, CW, 4);
    const bird = (c, dk) => { g.lineJoin = 'round'; g.save(); g.translate(1.5, 2.5); path(g, BIRD, true); g.lineWidth = 7; g.strokeStyle = 'rgba(60,2,10,0.55)'; g.stroke(); g.restore(); path(g, BIRD, true); g.lineWidth = 5; g.strokeStyle = dk; g.stroke(); g.fillStyle = c; g.fill(); g.strokeStyle = dk; g.lineWidth = 1.7; g.lineCap = 'round'; for (const l of [[[1, -9], [9, -19]], [[4, -4], [16, -15]], [[7, 1], [18, -6]], [[-8, -6], [-7, 2], [-3, 7]], [[-3, -8], [-2, 0], [1, 5]]]) { path(g, l); g.stroke(); } disc(g, -11.5, -23.6, 1.6, dk);
      g.strokeStyle = '#1c7a4c'; g.lineWidth = 2.2; path(g, [[-20, -20], [-24, -13], [-23, -7]]); g.stroke(); for (const [x, y, a] of [[-26, -15, 0.7], [-20.5, -12, -0.7], [-26, -9, 0.5]]) oval(g, x, y, 3.6, 1.8, '#2a9a62', a); };
    for (const [x, y, k] of [[64, 58, 0], [320, 58, 1], [192, 204, 1], [448, 204, 0]]) at(g, x, y, 60, () => (k ? bird('#f2c541', '#4a0710') : bird('#fff', '#4a0710')), 0, 1.5);
    for (const [x, y, k] of [[192, 58, 0], [448, 58, 0], [64, 204, 0], [320, 204, 0]]) at(g, x, y, 34, () => { g.fillStyle = '#f2c541'; g.beginPath(); g.moveTo(-9, -22); g.lineTo(9, -22); g.bezierCurveTo(9, -4, 5, 0, 2.5, 2); g.lineTo(2.5, 11); g.lineTo(9, 14); g.lineTo(9, 20); g.lineTo(-9, 20); g.lineTo(-9, 14); g.lineTo(-2.5, 11); g.lineTo(-2.5, 2); g.bezierCurveTo(-5, 0, -9, -4, -9, -22); g.fill(); g.lineWidth = 2.6; g.strokeStyle = '#f2c541'; for (const d of [-1, 1]) { g.beginPath(); g.moveTo(d * 8, -19); g.bezierCurveTo(d * 21, -20, d * 19, -4, d * 5, -3); g.stroke(); } oval(g, -3.5, -13, 1.6, 6, '#fff2b8'); });
  },
};

// ---- RONNIE'S: what each gun used to be, before the guns were real ones
const sauce = (g, R, base, cols) => { fillAll(g, base); blots(g, R, 26, 48, cols, 34, 0.4, 1.7, 9); g.lineCap = 'round'; for (const [x, y] of strew(R, 24, 54)) { const l = 12 + R() * 22; at(g, x, y, 44, () => { g.strokeStyle = 'rgba(255,255,255,0.42)'; g.lineWidth = 2 + R() * 3; g.beginPath(); g.moveTo(-l, 4); g.quadraticCurveTo(0, -7, l, 1); g.stroke(); }, R() * 0.8 - 0.4); } };
const label = (g, x, y, t, w, h, c, ink, edge, size = h * 0.62) => at(g, x, y, w * 0.7, () => { g.fillStyle = 'rgba(0,0,0,0.35)'; g.beginPath(); g.roundRect(-w / 2 + 2, -h / 2 + 4, w, h, 7); g.fill(); g.fillStyle = edge; g.beginPath(); g.roundRect(-w / 2, -h / 2, w, h, 7); g.fill(); g.fillStyle = c; g.beginPath(); g.roundRect(-w / 2 + 3.5, -h / 2 + 3.5, w - 7, h - 7, 5); g.fill(); g.fillStyle = ink; g.font = `900 ${size}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, 0, 1.5, w - 16); });
// (something running down from above: a pour with fingers of different lengths, all the way along)
const pour = (g, R, y0, c, dk, lt, deep = 46) => { const n = 11, D = Array.from({ length: n }, () => 10 + R() * deep), W = CW / n; for (const oy of [-CH, 0]) { const go = (col, o) => { g.fillStyle = col; g.beginPath(); g.moveTo(-4, y0 + oy - 60); for (let i = 0; i <= n; i++) { const d = D[i % n] + o, x = i * W; g.lineTo(x - W * 0.3, y0 + oy); g.bezierCurveTo(x - W * 0.3, y0 + oy + d, x + W * 0.3, y0 + oy + d, x + W * 0.3, y0 + oy); g.quadraticCurveTo(x + W * 0.5, y0 + oy - 9, x + W * 0.7, y0 + oy); } g.lineTo(CW + 40, y0 + oy - 60); g.fill(); }; go('rgba(0,0,0,0.32)', 9); go(dk, 4); go(c, 0);
  g.strokeStyle = lt; g.lineWidth = 4; g.lineCap = 'round'; for (let i = 0; i < n; i++) { path(g, [[i * W - 5, y0 + oy - 8], [i * W - 5, y0 + oy + D[i] * 0.4]]); g.stroke(); } } };
const FOOD = {
  ketchup(g, R) { sauce(g, R, '#c81a1a', ['#de302a', '#a51010', '#d42424']);
    const tom = () => { disc(g, 1.5, 3, 25, 'rgba(60,0,0,0.5)'); disc(g, 0, 0, 24, '#ef4030'); oval(g, -8, -9, 8, 5, '#ff9a86', -0.6); g.fillStyle = '#2f8a35'; for (let k = 0; k < 6; k++) { g.save(); g.rotate(k * TAU / 6 + 0.2); g.beginPath(); g.moveTo(-3.4, 0); g.quadraticCurveTo(-3, -9, 0, -16); g.quadraticCurveTo(3, -9, 3.4, 0); g.fill(); g.restore(); } };
    for (const [x, y] of [[40, 56], [296, 60], [168, 190], [424, 194]]) at(g, x, y, 30, tom, R() - 0.5); label(g, 166, 62, 'KETCHUP', 160, 54, '#fff', '#c81a1a', '#2f8a35', 33); label(g, 420, 62, 'KETCHUP', 160, 54, '#fff', '#c81a1a', '#2f8a35', 33); label(g, 40, 190, 'KETCHUP', 160, 54, '#fff', '#c81a1a', '#2f8a35', 33); label(g, 296, 190, 'KETCHUP', 160, 54, '#fff', '#c81a1a', '#2f8a35', 33); },
  brown(g, R) { sauce(g, R, '#3d1a0b', ['#4e2410', '#2c1107', '#5b2c14']); for (const [x, y] of [[96, 64], [352, 64], [224, 192], [480, 192]]) label(g, x, y, 'BROWN SAUCE', 178, 58, '#ece0b4', '#1f3f8c', '#b3261e', 24); for (const [x, y] of strew(R, 40, 34)) at(g, x, y, 5, () => disc(g, 0, 0, 1.6 + R() * 1.6, '#7a4524')); },
  mustard(g, R) { sauce(g, R, '#efb30a', ['#ffc928', '#dc9c00', '#f7bd18']); g.lineCap = g.lineJoin = 'round'; for (const y of [30, 158]) for (const [c, w, o] of [['rgba(120,70,0,0.45)', 15, 4], ['#ffdf3e', 13, 0], ['#fff09a', 3.4, -3]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); for (let x = -16; x <= CW + 16; x += 4) g.lineTo(x, y + o + Math.sin(x / CW * TAU * 8) * 15); g.stroke(); } for (const [x, y] of [[96, 96], [352, 96], [224, 224], [480, 224]]) label(g, x, y, 'MUSTARD', 168, 52, '#d32f2f', '#ffe27a', '#ffe27a', 31); },
  cheese(g, R) { fillAll(g, '#ffbe22'); blots(g, R, 24, 50, ['#ffcb45', '#f7ae0c', '#ffd264'], 34, 0.35, 1.3, 9); for (const [x, y] of strew(R, 34, 44)) { const r = 8 + R() * 15; at(g, x, y, r + 5, () => { oval(g, 0, 0, r * 1.15, r, '#c47a02'); oval(g, 1.2, 2.6, r * 1.02, r * 0.86, '#e8960a'); g.strokeStyle = '#fff0b0'; g.lineWidth = 2.4; g.beginPath(); g.ellipse(0, 1, r * 1.15, r, 0, 0.5, 2.5); g.stroke(); }, R() * 3); } label(g, 128, 66, 'SQUIRTY', 170, 54, '#1565c0', '#fff', '#fff', 34); label(g, 384, 194, 'SQUIRTY', 170, 54, '#1565c0', '#fff', '#fff', 34); },
  beans(g, R) { sauce(g, R, '#b83a0a', ['#c9480f', '#9c2c05', '#d2551a']); for (const [x, y] of strew(R, 150, 27)) { const c = pick(R, ['#e88a4a', '#dd7434', '#f09a5c']); at(g, x, y, 20, () => { g.beginPath(); g.ellipse(1.5, 3, 15, 9.5, 0, 0, TAU); g.fillStyle = 'rgba(70,14,0,0.6)'; g.fill(); g.beginPath(); g.moveTo(-14, 2); g.bezierCurveTo(-15, -13, 14, -13, 14, 1); g.bezierCurveTo(14, 11, 5, 8, 0, 6); g.bezierCurveTo(-5, 8, -13, 10, -14, 2); g.fillStyle = c; g.fill(); oval(g, -4, -4.5, 5, 2.1, 'rgba(255,232,205,0.85)', -0.2); }, R() * TAU); } },
  monstor(g, R) { fillAll(g, '#0b0c0d'); blots(g, R, 24, 50, ['#141618', '#060707', '#1b1e20'], 34, 0.35, 1.3, 9); const claw = () => { for (const [dx, l, w] of [[-19, 50, 6.5], [0, 62, 8], [19, 46, 6.5]]) { const s = (k, c) => { g.fillStyle = c; g.beginPath(); g.moveTo(dx - w * k, -l); g.bezierCurveTo(dx + w * 0.7, -l * 0.4, dx - w * 1.5 * k, l * 0.2, dx - 3, l); g.bezierCurveTo(dx + w * 1.7 * k, l * 0.2, dx + w * 2.2 * k, -l * 0.5, dx + w * k, -l * 0.9); g.closePath(); g.fill(); }; g.save(); g.shadowColor = '#6dff2e'; g.shadowBlur = 11; s(1, '#7cff3a'); g.restore(); s(0.42, '#d6ffb8'); } };
    for (const [x, y] of [[64, 66], [192, 194], [320, 66], [448, 194]]) at(g, x, y, 74, claw, 0.12); const t = (x, y) => at(g, x, y, 90, () => { g.font = `900 29px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#e8ebee'; g.fillText('MONSTER', 0, 0, 124); g.fillStyle = '#7cff3a'; g.fillRect(-60, 17, 120, 4); }); t(192, 62); t(448, 62); t(64, 194); t(320, 194); },
  baguette(g, R) { fillAll(g, '#cf8f3c'); blots(g, R, 60, 27, ['#dba24f', '#b8772a', '#e3b064', '#c4832f'], 18, 0.4, 2, 8); for (const y of [64, 192]) for (let i = 0; i < 6; i++) at(g, i * CW / 6 + (y > 100 ? 42 : 0), y, 70, () => { oval(g, 0, 4, 52, 13, 'rgba(90,44,6,0.6)'); oval(g, 0, 0, 51, 12, '#f0d6a2'); oval(g, 0, 3, 42, 6, '#fff0cc'); g.strokeStyle = '#8a4f14'; g.lineWidth = 3; g.beginPath(); g.ellipse(0, 0, 51, 12, 0, Math.PI, TAU); g.stroke(); }, -0.62); for (let i = 0; i < 700; i++) disc(g, R() * CW, R() * CH, 0.6 + R() * 1.7, `rgba(255,248,230,${(0.2 + R() * 0.5).toFixed(2)})`); },
  sausage(g, R) { fillAll(g, '#3a1a0c'); const dog = () => { g.lineCap = 'round'; const s = (c, w, o) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(-42, 4 + o); g.quadraticCurveTo(0, -7 + o, 42, 4 + o); g.stroke(); }; s('rgba(0,0,0,0.5)', 31, 4); s('#6d3116', 29, 0); s('#a4542a', 24, -1.5); s('#c4713e', 11, -5); g.strokeStyle = '#3a1a0c'; g.lineWidth = 4; for (let k = -2; k <= 2; k++) { path(g, [[k * 16 - 5, 8], [k * 16 + 6, -12]]); g.stroke(); } g.strokeStyle = 'rgba(255,225,190,0.8)'; g.lineWidth = 3; g.beginPath(); g.moveTo(-34, -7); g.quadraticCurveTo(-16, -13, 2, -13); g.stroke(); };
    for (let j = 0; j < 8; j++) for (let i = 0; i < 4; i++) at(g, i * 128 + (j & 1) * 64, j * 32 + 16, 66, dog); g.lineJoin = 'round'; for (const y of [62, 190]) for (const [c, w, o] of [['rgba(60,20,0,0.5)', 12, 3], ['#ffd21a', 10, 0], ['#fff09a', 2.6, -2.4]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); for (let x = -16; x <= CW + 16; x += 4) g.lineTo(x, y + o + Math.asin(Math.sin(x / CW * TAU * 10)) * 11); g.stroke(); } },
  gravy(g, R) { fillAll(g, '#f2ead6'); for (let i = 0; i < 16; i++) at(g, i * 32 + 16, 108, 20, () => { g.strokeStyle = '#2f5fb0'; g.lineWidth = 3; g.beginPath(); g.arc(0, 0, 10, 0, Math.PI); g.stroke(); disc(g, 0, 0, 3, '#2f5fb0'); }); g.fillStyle = '#2f5fb0'; g.fillRect(0, 96, CW, 4); g.fillRect(0, 126, CW, 3); label(g, 128, 178, 'GRAVY', 150, 56, '#b3261e', '#fff', '#f0c23a', 38); label(g, 384, 178, 'GRAVY', 150, 56, '#b3261e', '#fff', '#f0c23a', 38); pour(g, R, 26, '#6d3b1f', '#4a2410', 'rgba(214,160,110,0.8)', 62); g.fillStyle = '#6d3b1f'; g.fillRect(0, 224, CW, 40); for (const [x, y] of strew(R, 12, 60)) if (y < 30 || y > 226) at(g, x, y, 8, () => oval(g, 0, 0, 6, 2.4, 'rgba(214,160,110,0.7)')); },
  scotch(g, R) { fillAll(g, '#b8651f'); for (let i = 0; i < 1500; i++) disc(g, R() * CW, R() * CH, 1.4 + R() * 2.8, pick(R, ['#d98a3a', '#8f4712', '#e8a650', '#a4551a', '#f0bc6c'])); for (const [x, y] of [[64, 64], [192, 192], [320, 64], [448, 192]]) at(g, x, y, 56, () => { disc(g, 2, 5, 50, 'rgba(50,20,0,0.55)'); disc(g, 0, 0, 49, '#8f4712'); disc(g, 0, 0, 45, '#cf8a72'); for (let k = 0; k < 40; k++) { const a = R() * TAU, r = 32 + R() * 11; disc(g, Math.cos(a) * r, Math.sin(a) * r, 1.6, '#a85f4c'); } oval(g, 0, 0, 31, 33, '#fffdf4'); disc(g, 1, 2, 18, '#f0a010'); disc(g, 0, 0, 16, '#ffc22e'); oval(g, -6, -7, 5, 3, '#ffe9a0', -0.6); }); },
  rpg(g, R) { fillAll(g, '#5d6130'); blots(g, R, 24, 50, ['#6e7338', '#474a22', '#565a2b'], 36, 0.35, 1.4, 9); for (const [x, y] of [[128, 192], [384, 64]]) at(g, x, y, 110, () => { g.font = `900 50px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#efe9d4'; g.fillText('GRAVY', 0, 0, 190); g.fillStyle = '#5d6130'; for (const X of [-66, -30, 4, 40, 70]) g.fillRect(X, -30, 4, 60); g.fillStyle = '#efe9d4'; g.fillRect(-96, 28, 192, 4); });
    for (const [x, y, r] of [[60, 60, 44], [250, 124, 36], [400, 196, 46], [196, 34, 24], [486, 110, 26], [300, 224, 22], [30, 178, 22]]) { const S = Math.floor(R() * 1e9), q = Array.from({ length: 9 }, () => [R() * TAU, r * (1.1 + R() * 0.5), 3 + R() * 5]); at(g, x, y, r * 2, () => { g.save(); g.translate(2, 4); g.fillStyle = 'rgba(20,10,0,0.45)'; g.fill(blob(rng(S), r, 13, 0.32, 1.2)); g.restore(); g.fillStyle = '#5a2c14'; g.fill(blob(rng(S), r, 13, 0.32, 1.2)); for (const [a, d, w] of q) disc(g, Math.cos(a) * d * 1.15, Math.sin(a) * d, w, '#5a2c14'); g.save(); g.translate(-1, -2); g.fillStyle = '#7d4524'; g.fill(blob(rng(S), r * 0.8, 13, 0.32, 1.2)); g.restore(); oval(g, -r * 0.4, -r * 0.4, r * 0.32, r * 0.13, 'rgba(255,220,180,0.75)', -0.4); }); } },
  flamer(g, R) { fillAll(g, '#a30d08'); blots(g, R, 22, 52, ['#c21a0e', '#820805'], 36, 0.35, 1.3, 9); for (const y0 of [CH, CH / 2]) for (const oy of [0, -CH, CH]) for (const [c, k] of [['#ff6a10', 1], ['#ffb21a', 0.66], ['#fff0a0', 0.32]]) { const Q = rng(33 + y0); g.fillStyle = c; for (let i = 0; i < 13; i++) { const x = i * CW / 13, h = (46 + Q() * 44) * k, w = 25 * k; for (const dx of [0, CW]) { g.beginPath(); g.moveTo(x + dx - w, y0 + oy); g.bezierCurveTo(x + dx - w, y0 + oy - h * 0.5, x + dx + w * 0.7, y0 + oy - h * 0.5, x + dx + w * 0.2, y0 + oy - h); g.bezierCurveTo(x + dx + w * 1.5, y0 + oy - h * 0.5, x + dx + w, y0 + oy - h * 0.2, x + dx + w, y0 + oy); g.fill(); } } }
    const chilli = () => { g.lineCap = 'round'; for (const [c, o, k] of [['rgba(40,0,0,0.6)', 3, 1.15], ['#e81414', 0, 1]]) { g.fillStyle = c; g.beginPath(); g.moveTo(-22, -9 * k + o); g.bezierCurveTo(0, -20 * k + o, 26, -8 + o, 34, 16 + o); g.bezierCurveTo(16, 4 + o, 0, 12 * k + o, -22, 8 * k + o); g.closePath(); g.fill(); } g.strokeStyle = 'rgba(255,190,170,0.9)'; g.lineWidth = 3; g.beginPath(); g.moveTo(-14, -6); g.quadraticCurveTo(4, -9, 16, -1); g.stroke(); g.fillStyle = '#3aa03c'; g.beginPath(); g.ellipse(-23, 0, 6, 10, 0, 0, TAU); g.fill(); g.strokeStyle = '#3aa03c'; g.lineWidth = 5; g.beginPath(); g.moveTo(-26, 0); g.quadraticCurveTo(-34, -2, -36, -12); g.stroke(); };
    for (const [x, y, r] of [[64, 44, 0.3], [300, 56, -2.4], [186, 170, 2.7], [440, 166, -0.4]]) at(g, x, y, 46, chilli, r); },
  xbow(g, R) { fillAll(g, '#f4efe2'); g.fillStyle = 'rgba(40,96,190,0.75)'; for (let i = 0; i < 16; i += 2) g.fillRect(i * 32, 0, 32, CH); g.fillStyle = 'rgba(40,96,190,0.55)'; for (let j = 0; j < 8; j += 2) g.fillRect(0, j * 32, CW, 32);
    for (const [x, y] of strew(R, 34, 46)) { const l = 30 + R() * 16, w = 9 + R() * 3; at(g, x, y, 54, () => { g.fillStyle = 'rgba(50,30,0,0.45)'; g.fillRect(-l + 2, -w + 5, l * 2, w * 2); g.fillStyle = '#d9971c'; g.beginPath(); g.roundRect(-l, -w, l * 2, w * 2, 4); g.fill(); g.fillStyle = '#ffd35a'; g.beginPath(); g.roundRect(-l + 2, -w, l * 2 - 4, w * 1.25, 4); g.fill(); g.fillStyle = 'rgba(255,248,214,0.8)'; g.fillRect(-l + 8, -w + 3, l * 1.2, 2.6); }, R() * TAU); }
    for (const [x, y, r] of [[120, 70, 0.5], [376, 196, -0.6]]) at(g, x, y, 60, () => { g.save(); g.translate(2, 4); g.globalAlpha = 0.4; g.fillStyle = '#000'; g.fillRect(-9, -12, 18, 58); g.restore(); g.fillStyle = '#c89a5e'; g.beginPath(); g.roundRect(-9, -14, 18, 62, 7); g.fill(); for (const d of [-1, 1]) { g.beginPath(); g.moveTo(d * 9, -8); g.lineTo(d * 13, -48); g.lineTo(d * 4, -46); g.lineTo(d * 1.5, -14); g.fill(); } g.strokeStyle = '#9c7038'; g.lineWidth = 1.6; path(g, [[-4, 2], [-4, 40]]); g.stroke(); path(g, [[3, 0], [3, 42]]); g.stroke(); }, r); },
};

// ---- SILVER and GOLD: a drawing of what's cut into the metal (black: cut away), then which way it leans
const CUT = {
  // SILVER: the good cutlery, and the scrolls off its handles
  silver(g) {
    g.lineCap = g.lineJoin = 'round'; const S = (w) => { g.lineWidth = w; g.strokeStyle = '#000'; };
    const scroll = (d, k) => { g.beginPath(); for (let i = 0; i <= 40; i++) { const a = i / 40 * TAU * 1.35, q = (1 - i / 46) * 21 * k; g[i ? 'lineTo' : 'moveTo'](d * Math.cos(a) * q, Math.sin(a) * q); } g.stroke(); };
    const fork = () => { g.beginPath(); g.moveTo(-9, -46); g.lineTo(-9, -28); g.quadraticCurveTo(-9, -18, -3, -15); g.lineTo(-4.5, 40); g.quadraticCurveTo(0, 47, 4.5, 40); g.lineTo(3, -15); g.quadraticCurveTo(9, -18, 9, -28); g.lineTo(9, -46); g.stroke(); for (const x of [-3, 3]) { path(g, [[x, -46], [x, -29]]); g.stroke(); } };
    const knife = () => { g.beginPath(); g.moveTo(-3, 0); g.lineTo(-3, -46); g.bezierCurveTo(9, -40, 9, -14, 5, 0); g.closePath(); g.stroke(); g.beginPath(); g.roundRect(-4, 4, 9, 40, 4); g.stroke(); };
    // (laid like bricks, so whatever part of a gun it is there's a whole one on it)
    for (let j = 0; j < 4; j++) for (let i = 0; i < 8; i++) { const x = i * 64 + (j & 1) * 32, y = j * 64 + 32; if ((i + (j >> 1)) & 1) at(g, x, y, 34, () => { S(5); g.save(); g.rotate(0.62); fork(); g.restore(); g.save(); g.rotate(-0.62); knife(); g.restore(); }, 0, 0.56);
      else at(g, x, y, 34, () => { S(5); for (const [dx, dy, r] of [[-21, -17, 0], [21, 17, 1]]) { g.save(); g.translate(dx, dy); if (r) g.scale(-1, -1); scroll(1, 1); g.restore(); } S(4.4); for (const d of [-1, 1]) { g.beginPath(); g.moveTo(d * 10, -d * 14); g.quadraticCurveTo(d * 30, -d * 12, d * 34, -d * 32); g.quadraticCurveTo(d * 14, -d * 32, d * 10, -d * 14); g.stroke(); } }, 0, 0.6); }
  },
  // GOLD: burgers and crowns, the way a king would have had it done
  gold(g) {
    g.lineCap = g.lineJoin = 'round'; const S = (w) => { g.lineWidth = w; g.strokeStyle = '#000'; };
    const burger = () => { S(3.8); g.beginPath(); g.moveTo(-26, -4); g.bezierCurveTo(-26, -29, 26, -29, 26, -4); g.closePath(); g.stroke(); g.beginPath(); g.moveTo(-28, 3); for (let i = 0; i < 7; i++) g.quadraticCurveTo(-24 + i * 8, i % 2 ? -1 : 9, -20 + i * 8, 3); g.stroke(); g.beginPath(); g.roundRect(-26, 9, 52, 8, 4); g.stroke(); g.beginPath(); g.moveTo(-25, 21); g.lineTo(25, 21); g.quadraticCurveTo(25, 30, 16, 30); g.lineTo(-16, 30); g.quadraticCurveTo(-25, 30, -25, 21); g.stroke(); S(3.2); for (const [x, y] of [[-12, -13], [0, -18], [12, -13], [-3, -10], [6, -9]]) { path(g, [[x - 1.5, y], [x + 1.5, y - 1]]); g.stroke(); } };
    const crown = () => { S(3.8); path(g, [[-24, 14], [-28, -14], [-13, -1], [0, -21], [13, -1], [28, -14], [24, 14]], true); g.stroke(); g.strokeRect(-23, 18, 46, 6); for (const [x, y] of [[-28, -19], [0, -26], [28, -19]]) { disc(g, x, y, 3.4); g.stroke(); } };
    for (let j = 0; j < 4; j++) for (let i = 0; i < 8; i++) { const x = i * 64 + (j & 1) * 32, y = j * 64 + 32; at(g, x, y + 1, 36, (i + (j >> 1)) & 1 ? crown : burger, 0, 0.74); at(g, x + 32, y, 9, () => { S(2.4); path(g, [[0, -6], [6, 0], [0, 6], [-6, 0]], true); g.stroke(); }); }
  },
};
function engraving(id) {
  const c = canvas(), g = c.getContext('2d', { willReadFrequently: true }); fillAll(g, '#fff'); g.fillStyle = 'rgba(0,0,0,0)'; CUT[id](g);
  const s = g.getImageData(0, 0, CW, CH).data, n = CW * CH, h = new Float32Array(n), out = new Uint8Array(n * 4), I = (x, y) => ((y + CH) % CH) * CW + ((x + CW) % CW);
  for (let i = 0; i < n; i++) h[i] = s[i * 4] / 255; const b = new Float32Array(n); for (let y = 0; y < CH; y++) for (let x = 0; x < CW; x++) b[y * CW + x] = (h[I(x, y)] * 4 + h[I(x - 1, y)] + h[I(x + 1, y)] + h[I(x, y - 1)] + h[I(x, y + 1)]) / 8;
  for (let y = 0; y < CH; y++) for (let x = 0; x < CW; x++) { const dx = b[I(x + 1, y)] - b[I(x - 1, y)], dy = b[I(x, y - 1)] - b[I(x, y + 1)], l = Math.hypot(dx, dy, 0.7), o = ((CH - 1 - y) * CW + x) * 4;      // (rows bottom up, as the graphics chip keeps them)
    out[o] = 127.5 - dx / l * 127.5; out[o + 1] = 127.5 - dy / l * 127.5; out[o + 2] = b[y * CW + x] * 255; out[o + 3] = 255; }
  return out;
}

// ---- DARK MATTER: two noises that tile (worked out at half size and smoothed up), and Ronnie's own constellations
function darkMatter() {
  const w = CW / 2, h = CH / 2, out = new Uint8Array(CW * CH * 4), hash = (x, y, s) => { let q = (Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(s, 1442695041)) | 0; q = Math.imul(q ^ (q >>> 13), 1274126177); return ((q ^ (q >>> 16)) >>> 0) / 4294967296; };
  const layer = (px, py, s) => { const L = new Float32Array(px * py); for (let i = 0; i < L.length; i++) L[i] = hash(i % px, (i / px) | 0, s); return (x, y) => { const X = x * px / w, Y = y * py / h, xi = X | 0, yi = Y | 0, u = X - xi, v = Y - yi, U = u * u * (3 - 2 * u), V = v * v * (3 - 2 * v), x0 = xi % px, x1 = (xi + 1) % px, y0 = (yi % py) * px, y1 = ((yi + 1) % py) * px, a = L[y0 + x0], b = L[y0 + x1], c = L[y1 + x0], d = L[y1 + x1]; return a + (b - a) * U + (c - a) * V + (a - b - c + d) * U * V; }; };
  const A = [0, 1, 2, 3].map(o => layer(4 << o, 2 << o, 7 + o)), B = [0, 1, 2, 3].map(o => layer(4 << o, 2 << o, 71 + o)), a = new Float32Array(w * h), b = new Float32Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let f = 0, r = 0, k = 0.5; for (let o = 0; o < 4; o++) { f += k * A[o](x, y); r += k * (1 - Math.abs(2 * B[o](x, y) - 1)); k *= 0.5; } a[y * w + x] = f / 0.9375; b[y * w + x] = r / 0.9375; }
  // the sky chart: stars joined up into the things he sees when he looks up
  const c = canvas(), g = c.getContext('2d', { willReadFrequently: true }); fillAll(g, '#000'); const R = rng(21); g.lineCap = 'round';
  const sign = (x, y, s, lines, rot = 0) => at(g, x, y, 60, () => { g.strokeStyle = 'rgb(140,0,0)'; g.lineWidth = 1.8; for (const l of lines) { path(g, l.map(p => [p[0] * s, p[1] * s])); g.stroke(); } for (const l of lines) for (const p of l) { const q = g.createRadialGradient(p[0] * s, p[1] * s, 0, p[0] * s, p[1] * s, 6); q.addColorStop(0, 'rgb(255,0,0)'); q.addColorStop(0.35, 'rgb(190,0,0)'); q.addColorStop(1, 'rgba(60,0,0,0)'); disc(g, p[0] * s, p[1] * s, 6, q); } }, rot);
  const burger = [[[-20, -3], [-17, -14], [-6, -20], [7, -20], [17, -14], [20, -3], [-20, -3]], [[-22, 5], [-9, 9], [3, 4], [14, 9], [22, 5]], [[-19, 14], [-13, 21], [13, 21], [19, 14], [-19, 14]]], fork = [[[-8, -24], [-7, -8], [0, -4], [7, -8], [8, -24]], [[0, -24], [0, -4], [0, 24]]], can = [[[-9, -20], [9, -20], [12, -15], [12, 15], [9, 20], [-9, 20], [-12, 15], [-12, -15], [-9, -20]], [[-4, -9], [2, 0], [-3, 1], [4, 11]]], crown = [[[-20, 12], [-23, -10], [-10, 1], [0, -16], [10, 1], [23, -10], [20, 12], [-20, 12]]];
  [burger, fork, crown, can, crown, can, burger, fork].forEach((f, i) => sign((i % 4) * 128 + (i < 4 ? 40 : 104), i < 4 ? 62 : 190, f === fork ? 1.2 : 1.12, f, [-0.12, 0.6, 0.14, 0.2, -0.16, -0.14, 0.1, -0.5][i]));
  for (const [x, y] of strew(R, 90, 20)) { const r = 1 + R() * R() * 3.2; at(g, x, y, 6, () => { const q = g.createRadialGradient(0, 0, 0, 0, 0, r * 1.8); q.addColorStop(0, `rgb(0,${120 + Math.floor(R() * 135)},0)`); q.addColorStop(1, 'rgba(0,0,0,0)'); g.globalCompositeOperation = 'lighter'; disc(g, 0, 0, r * 1.8, q); }); }
  const s = g.getImageData(0, 0, CW, CH).data, smp = (M, x, y) => { const X = (x - 0.5) / 2 + w, Y = (y - 0.5) / 2 + h, xi = X | 0, yi = Y | 0, u = X - xi, v = Y - yi, x0 = xi % w, x1 = (xi + 1) % w, y0 = (yi % h) * w, y1 = ((yi + 1) % h) * w; return (M[y0 + x0] * (1 - u) + M[y0 + x1] * u) * (1 - v) + (M[y1 + x0] * (1 - u) + M[y1 + x1] * u) * v; };
  for (let y = 0; y < CH; y++) for (let x = 0; x < CW; x++) { const i = (y * CW + x) * 4, o = ((CH - 1 - y) * CW + x) * 4; out[o] = Math.min(255, smp(a, x, y) * 255); out[o + 1] = Math.min(255, smp(b, x, y) * 255); out[o + 2] = s[i]; out[o + 3] = s[i + 1]; }
  return out;
}

// ---- a flat picture of one, lit from above, for a card or a page (kept: it's what a card's gun is filled with)
const SW = new Map();
// (Ronnie's is a different picture for each gun, so it goes by both; everybody else's is the one)
export const artKey = (id, gun) => (id === 'cheese' ? id + ':' + (FOOD[gun] ? gun : 'cheese') : id);
export function camoSwatch(id, look = {}, gun) {
  const key = artKey(id, gun); if (SW.has(key)) return SW.get(key); const A = camoArt(id, gun); if (!A) return null; let cv = A.cv;
  if (!cv) { cv = canvas(); const g = cv.getContext('2d'), im = g.createImageData(CW, CH), D = A.data, O = im.data, t = [(look.tint >> 16) & 255, (look.tint >> 8) & 255, look.tint & 255];
    for (let y = 0; y < CH; y++) for (let x = 0; x < CW; x++) { const s = ((CH - 1 - y) * CW + x) * 4, o = (y * CW + x) * 4; let r, q, b;
      if (A.kind === 2) { const lean = (D[s + 1] - 127.5) / 127.5, k = (0.86 + 0.5 * lean) * (0.3 + 0.7 * D[s + 2] / 255) * (0.92 + 0.16 * Math.sin((x + y * 0.6) / 60)); r = t[0] * k; q = t[1] * k; b = t[2] * k; }
      else { const th = Math.max(0, Math.min(1, (D[s + 1] / 255 - 0.52) / 0.33)), cl = D[s] / 255, k = Math.max(D[s + 2], D[s + 3] * 0.8), e = th * th * (0.4 + cl); r = 16 + 175 * e + k; q = 6 + 70 * e * th + k * 0.85; b = 34 + 60 * cl + 255 * e + k; }
      O[o] = Math.min(255, r); O[o + 1] = Math.min(255, q); O[o + 2] = Math.min(255, b); O[o + 3] = 255; } g.putImageData(im, 0, 0); }
  SW.set(key, cv); return cv;
}
export const tidySwatches = (keep) => { for (const k of [...SW.keys()]) if (!keep.has(k)) SW.delete(k); };
// ---- what the shader asks for: { kind: 1 a picture, 2 a plate, 3 dark matter; cv (a canvas) or data (bytes, bottom row first) }
export function camoArt(id, gun) {
  if (id === 'darkmatter') return { kind: 3, data: darkMatter() };
  if (CUT[id]) return { kind: 2, data: engraving(id) };
  if (!ART[id]) return null; const cv = canvas(), g = cv.getContext('2d'); ART[id](g, rng(1 + [...id].reduce((a, c) => a * 31 + c.charCodeAt(0) | 0, 7)), gun); return { kind: 1, cv };
}
