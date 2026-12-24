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
const FONT = '"Arial Black", Impact, Arial, sans-serif';

// ---- THE MATES: each one's own joke, as a camouflage you could wear
const ART = {
  // RONNIE, EXTRA CHEESE: a woodland camo where the blotches are melted cheese running down a chargrilled burger
  cheese(g, R) {
    fillAll(g, '#2f170d'); blots(g, R, 90, 17, ['#3d2012', '#241009', '#4a2817'], 9, 0.4, 1, 8);
    g.lineCap = 'round'; for (let i = -1; i < 9; i++) { g.strokeStyle = 'rgba(12,5,2,0.75)'; g.lineWidth = 9; at(g, i * 64 + 32, 128, 300, () => { g.beginPath(); g.moveTo(-64, 128); g.lineTo(64, -128); g.stroke(); }); }
    for (const [x, y] of strew(R, 11, 92)) { const S = Math.floor(R() * 1e9), r = 34 + R() * 18, dr = Array.from({ length: 5 }, () => 12 + R() * 34);
      const shape = (c, dy, k) => { const Q = rng(S), b = blob(Q, r, 11, 0.24, 1.45); g.fillStyle = c; g.save(); g.translate(0, dy); g.fill(b); dr.forEach((d, j) => { const X = (j - 2) * r * 0.5, w = 5.5 + (j * 7 % 4) - k; g.beginPath(); g.roundRect(X - w, 0, w * 2, r * 0.78 + d, w); g.fill(); }); g.restore(); };
      at(g, x, y, 130, () => { shape('rgba(10,3,0,0.55)', 5, 0); shape('#e88a08', 1.5, 0); shape('#ffb81c', -2.5, 1.6); g.fillStyle = 'rgba(255,240,170,0.85)'; for (let j = 0; j < 3; j++) { g.beginPath(); g.ellipse(-r * 0.7 + j * r * 0.55, -r * 0.42 + (j % 2) * 7, 9 - j * 2, 2.6, -0.3, 0, TAU); g.fill(); } }); }
    for (const [x, y] of strew(R, 22, 52)) at(g, x, y, 9, () => { oval(g, 1, 1.5, 6.5, 3.8, 'rgba(0,0,0,0.4)'); oval(g, 0, 0, 6.3, 3.6, '#f3dcae'); oval(g, -1.5, -1, 2.6, 1.1, '#fff6df'); }, R() * TAU);
  },
  // TOMMY, EAT YOUR GREENS: jungle camo, until you see it's all broccoli
  greens(g, R) {
    fillAll(g, '#12250f'); blots(g, R, 26, 48, ['#1c3a17', '#0c1a0b', '#24491c'], 34, 0.35, 1.3, 9);
    const floret = (r, dark, mid, lt) => { g.strokeStyle = '#8fae5a'; g.lineCap = 'round'; for (const [a, w] of [[0, 9], [-0.55, 6], [0.55, 6]]) { g.lineWidth = w; g.beginPath(); g.moveTo(0, r * 1.25); g.quadraticCurveTo(Math.sin(a) * r * 0.2, r * 0.6, Math.sin(a) * r * 0.9, 0); g.stroke(); }
      g.strokeStyle = '#b9d183'; g.lineWidth = 2; g.beginPath(); g.moveTo(-1.5, r * 1.15); g.lineTo(-1.5, r * 0.4); g.stroke();
      const heads = [[-0.62, 0.02, 0.5], [0.62, 0.02, 0.5], [-0.32, -0.42, 0.52], [0.34, -0.42, 0.52], [0, -0.05, 0.56]]; for (const [hx, hy, hr] of heads) { disc(g, hx * r, hy * r + 2, hr * r + 2.5, dark); }
      for (const [hx, hy, hr] of heads) { disc(g, hx * r, hy * r, hr * r, mid); for (let k = 0; k < 15; k++) { const a = R() * TAU, q = Math.sqrt(R()) * hr * r * 0.88, up = -Math.sin(a) * q; disc(g, (hx * r) + Math.cos(a) * q, hy * r - up * 0.9, 2 + R() * 2.2, up > 0 && R() < 0.7 ? lt : dark); } } };
    const P = [['#17381a', '#2f6b2a', '#6fb04a'], ['#1b3d16', '#40802c', '#93c95a'], ['#10301c', '#1f5b34', '#4f9a57']];
    for (const [x, y] of strew(R, 34, 50)) { const S = Math.floor(R() * 1e9), c = pick(R, P), r = 19 + R() * 9, rot = (R() - 0.5) * 1.9, keep = R; at(g, x, y, 50, () => { R = rng(S); floret(r, ...c); }, rot); R = keep; }
  },
  // CHLOE, CHESTER: her cockapoo's coat, curl by curl, and where he's been
  chester(g, R) {
    fillAll(g, '#a8713a'); blots(g, R, 26, 46, ['#b98149', '#96622f', '#c69258'], 32, 0.35, 1.2, 9);
    g.lineCap = 'round'; for (const [x, y] of strew(R, 210, 19)) { const r = 9 + R() * 7, a0 = R() * TAU, dir = R() < 0.5 ? 1 : -1, c = pick(R, ['#e9c48e', '#7d4d22', '#d3a567', '#69401b', '#f4dcb0']);
      at(g, x, y, 20, () => { for (const [dy, col, w] of [[1.6, 'rgba(70,38,14,0.45)', 4], [0, c, 3]]) { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); for (let k = 0; k <= 22; k++) { const a = a0 + dir * k * 0.36, q = r * (1 - k / 27); g[k ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q + dy); } g.stroke(); } }); }
    const paw = (c) => { g.fillStyle = c; g.beginPath(); g.moveTo(0, -4); g.bezierCurveTo(9, -4, 17, 7, 13, 13); g.bezierCurveTo(9, 18, 4, 13, 0, 13); g.bezierCurveTo(-4, 13, -9, 18, -13, 13); g.bezierCurveTo(-17, 7, -9, -4, 0, -4); g.fill(); for (const [x, y, r] of [[-14.5, -4, -0.4], [-5.5, -13, -0.1], [5.5, -13, 0.1], [14.5, -4, 0.4]]) oval(g, x, y, 4.6, 6.6, c, r); };
    for (const [x, y] of strew(R, 13, 84)) at(g, x, y, 34, () => { g.save(); g.translate(1.5, 2.5); paw('rgba(70,20,40,0.5)'); g.restore(); paw('#ff3f8e'); g.save(); g.scale(0.62, 0.62); g.translate(-3, -2); paw('rgba(255,190,220,0.55)'); g.restore(); }, (R() - 0.5) * 1.6, 1.15);
  },
  // LEWIS, TOO TALL: they had to get more tape
  tall(g, R) {
    fillAll(g, '#17181b'); blots(g, R, 30, 40, ['#202227', '#0f1012'], 24, 0.4, 1, 8);
    const tape = (w, L, n0) => { const h = w / 2, U = L / 8; g.fillStyle = 'rgba(0,0,0,0.6)'; g.fillRect(-L / 2 - 1, -h + 5, L + 2, w); g.fillStyle = '#f5c518'; g.fillRect(-L / 2 - 1, -h, L + 2, w); g.fillStyle = '#ffdf5a'; g.fillRect(-L / 2 - 1, -h, L + 2, 3); g.fillStyle = '#c99b06'; g.fillRect(-L / 2 - 1, h - 3, L + 2, 3);
      g.fillStyle = '#16130a'; for (let k = 0; k < 80; k++) g.fillRect(-L / 2 + k * U / 10 - 0.8, -h, 1.7, w * (k % 10 === 0 ? 0.62 : k % 5 === 0 ? 0.42 : 0.24));
      g.font = `900 ${Math.round(w * 0.52)}px ${FONT}`; g.textBaseline = 'middle'; g.textAlign = 'left'; for (let k = 0; k < 8; k++) { const n = 188 + (n0 + k) % 4; g.fillStyle = n === 191 ? '#d3131c' : '#16130a'; g.fillText(String(n), -L / 2 + k * U + 4, h * 0.42); } };
    // (each strip runs on over the edges at a slope that joins up)
    const run = (y, slope, w, n0) => { const a = Math.atan2(slope * CH, CW), L = Math.hypot(CW, slope * CH); for (let dy = -2; dy <= 2; dy++) for (let dx = -1; dx <= 1; dx++) { g.save(); g.translate(CW / 2 + dx * CW, y + dy * CH + dx * slope * CH); g.rotate(a); tape(w, L, n0); g.restore(); } };
    run(30, 1, 27, 0); run(150, -1, 30, 2); run(158, 1, 27, 1); run(60, 0, 29, 3); run(186, 0, 27, 0);
    for (const [x, y] of strew(R, 3, 150)) at(g, x, y, 40, () => { g.fillStyle = 'rgba(0,0,0,0.5)'; g.beginPath(); g.roundRect(-20, -13, 46, 34, 6); g.fill(); g.fillStyle = '#d3131c'; g.beginPath(); g.roundRect(-23, -17, 46, 34, 6); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(0, -12); g.lineTo(11, 1); g.lineTo(4.5, 1); g.lineTo(4.5, 12); g.lineTo(-4.5, 12); g.lineTo(-4.5, 1); g.lineTo(-11, 1); g.fill(); });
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
  // NOAH, SCRUM DOWN: the pitch, second half, February
  scrum(g, R) {
    fillAll(g, '#3f5a24'); g.lineCap = 'round'; for (let i = 0; i < 900; i++) { const x = R() * CW, y = R() * CH, l = 5 + R() * 9, a = -1.57 + (R() - 0.5) * 1.1; g.strokeStyle = pick(R, ['#4f7030', '#2f4619', '#5f8238', '#365020']); g.lineWidth = 1.6; at(g, x, y, 15, () => { g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a) * l, Math.sin(a) * l); g.stroke(); }); }
    const chalk = (x, y, w, h) => { g.fillStyle = 'rgba(238,240,228,0.9)'; g.fillRect(x, y, w, h); }; chalk(0, 118, CW, 13); chalk(300, 0, 13, CH); g.fillStyle = 'rgba(63,90,36,0.75)'; for (let i = 0; i < 240; i++) { const s = R() < 0.6; disc(g, s ? R() * CW : 300 + R() * 13, s ? 118 + R() * 13 : R() * CH, 0.8 + R() * 1.9, 'rgba(70,86,40,0.8)'); }
    for (const [x, y] of strew(R, 13, 74)) { const S = Math.floor(R() * 1e9), r = 24 + R() * 16; at(g, x, y, 90, () => { const Q = rng(S); g.fillStyle = '#2c1a0e'; g.fill(blob(Q, r + 3, 13, 0.34, 1.4)); const Q2 = rng(S); g.fillStyle = '#5a3a20'; g.save(); g.translate(-1, -2.5); g.fill(blob(Q2, r, 13, 0.34, 1.4)); g.restore(); g.fillStyle = '#74502f'; g.fill(blob(Q2, r * 0.5, 9, 0.35, 1.5)); for (let k = 0; k < 10; k++) { const a = Q2() * TAU, q = r * (1.5 + Q2() * 0.8); disc(g, Math.cos(a) * q * 1.2, Math.sin(a) * q, 1.5 + Q2() * 3.6, Q2() < 0.5 ? '#5a3a20' : '#2c1a0e'); } }); }
    // boot studs
    for (const [x, y] of strew(R, 9, 84)) at(g, x, y, 34, () => { for (const [a, b] of [[-7, -22], [7, -22], [-9, -10], [9, -10], [0, -16], [-6, 13], [6, 13], [-5, 23], [5, 23]]) { disc(g, a + 0.8, b + 1.2, 4, 'rgba(176,132,86,0.8)'); disc(g, a, b, 3.6, '#1c0f07'); } }, R() * TAU);
  },
  // OLIVER, UNBOXING: like, comment, and mind the corners
  unbox(g, R) {
    fillAll(g, '#b98a56'); for (let i = 0; i < 1500; i++) { g.fillStyle = R() < 0.5 ? 'rgba(90,58,26,0.16)' : 'rgba(255,226,178,0.18)'; g.fillRect(R() * CW, R() * CH, 3 + R() * 12, 1); } g.fillStyle = 'rgba(96,62,28,0.13)'; for (let x = 0; x < CW; x += 8) g.fillRect(x, 0, 3, CH);
    const ink = '#33210f'; g.strokeStyle = 'rgba(70,42,16,0.8)'; g.lineWidth = 2.5; path(g, [[0, 190], [CW, 190]]); g.stroke(); path(g, [[170, 0], [170, CH]]); g.stroke(); g.strokeStyle = 'rgba(255,226,178,0.5)'; g.lineWidth = 1.5; path(g, [[0, 192.5], [CW, 192.5]]); g.stroke(); path(g, [[172.5, 0], [172.5, CH]]); g.stroke();
    // the tape, printed all the way along
    g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(0, 95, CW, 38); g.fillStyle = '#e3262e'; g.fillRect(0, 91, CW, 38); g.fillStyle = 'rgba(255,255,255,0.22)'; g.fillRect(0, 93, CW, 4); g.fillStyle = '#fff'; g.font = `900 25px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; for (let k = 0; k < 3; k++) at(g, 85 + k * CW / 3, 111, 90, () => g.fillText('FRAGILE', 0, 0, 122));
    const stamp = (f, x, y, rot = 0) => at(g, x, y, 60, () => { g.strokeStyle = g.fillStyle = ink; f(); }, rot);
    const up = () => { g.lineWidth = 3; g.strokeRect(-26, -23, 52, 46); for (const x of [-12, 12]) { g.beginPath(); g.moveTo(x, -17); g.lineTo(x + 9, -5); g.lineTo(x + 3.5, -5); g.lineTo(x + 3.5, 11); g.lineTo(x - 3.5, 11); g.lineTo(x - 3.5, -5); g.lineTo(x - 9, -5); g.fill(); } g.fillRect(-19, 14, 38, 3.5); };
    const bar = () => { g.fillStyle = '#f6f1e6'; g.fillRect(-42, -24, 84, 50); g.fillStyle = '#15110b'; let x = -36; const Q = rng(9); while (x < 34) { const w = 1 + Math.floor(Q() * 4); g.fillRect(x, -19, w, 30); x += w + 1.5 + Q() * 3; } g.font = `900 9px ${FONT}`; g.fillText('5 000169 LIKE 01', 0, 19, 74); };
    const glass = () => { g.lineWidth = 3; g.strokeRect(-19, -23, 38, 46); g.beginPath(); g.moveTo(-10, -17); g.lineTo(10, -17); g.quadraticCurveTo(10, 1, 0, 2); g.quadraticCurveTo(-10, 1, -10, -17); g.fill(); g.fillRect(-1.8, 0, 3.6, 13); g.fillRect(-8.5, 13, 17, 3.5); g.strokeStyle = '#b98a56'; g.lineWidth = 1.8; path(g, [[2, -17], [-2, -10], [3, -6], [-1, 0]]); g.stroke(); };
    stamp(up, 46, 44); stamp(bar, 238, 45); stamp(glass, 340, 44); stamp(up, 452, 224, 0); stamp(glass, 60, 224); stamp(bar, 340, 222, 0);
    at(g, 440, 45, 60, () => { g.save(); g.shadowColor = 'rgba(0,0,0,0.4)'; g.shadowBlur = 4; g.shadowOffsetY = 2; disc(g, 0, 0, 27, '#ffd21f'); g.restore(); g.fillStyle = '#1d1605'; g.font = `900 15px ${FONT}`; g.fillText('LIKE', 0, -7, 46); g.font = `900 9.5px ${FONT}`; g.fillText('& SUBSCRIBE', 0, 8, 46); }, -0.22); at(g, 216, 224, 60, () => { g.fillStyle = ink; g.font = `900 17px ${FONT}`; g.fillText('DO NOT EAT', 0, 0, 84); g.lineWidth = 2.5; g.strokeStyle = ink; g.strokeRect(-46, -13, 92, 26); }, -0.05);
  },
  // DYLAN, BLOWING BUBBLES: claret, blue, and they fly so high
  bubbles(g, R) {
    fillAll(g, '#5c1228'); blots(g, R, 24, 50, ['#7a1b38', '#43091b', '#6b1630'], 36, 0.35, 1.3, 9);
    const ball = (r) => { const q = g.createRadialGradient(-r * 0.25, -r * 0.3, r * 0.1, 0, 0, r); q.addColorStop(0, 'rgba(150,215,245,0.18)'); q.addColorStop(0.68, 'rgba(110,190,232,0.42)'); q.addColorStop(0.9, 'rgba(142,214,248,0.95)'); q.addColorStop(1, 'rgba(214,244,255,1)'); disc(g, 0, 0, r, q); g.lineCap = 'round'; g.strokeStyle = 'rgba(255,255,255,0.95)'; g.lineWidth = Math.max(1.5, r * 0.11); g.beginPath(); g.arc(0, 0, r * 0.7, Math.PI * 1.08, Math.PI * 1.45); g.stroke(); g.strokeStyle = 'rgba(255,170,205,0.75)'; g.lineWidth = Math.max(1, r * 0.08); g.beginPath(); g.arc(0, 0, r * 0.76, 0.25, 1.2); g.stroke(); disc(g, r * 0.32, -r * 0.42, r * 0.09, '#fff'); };
    for (const [x, y] of strew(R, 13, 82)) { const r = 26 + R() * 12; at(g, x, y, 40, () => ball(r)); } for (const [x, y] of strew(R, 34, 38)) { const r = 7 + R() * 8; at(g, x, y, 18, () => ball(r)); } for (const [x, y] of strew(R, 60, 20)) at(g, x, y, 6, () => ball(3.4));
    // (one's always just popped)
    for (const [x, y] of strew(R, 5, 120)) at(g, x, y, 24, () => { g.strokeStyle = '#d8f3ff'; g.lineWidth = 2.6; g.lineCap = 'round'; for (let k = 0; k < 9; k++) { const a = k / 9 * TAU; g.beginPath(); g.moveTo(Math.cos(a) * 9, Math.sin(a) * 9); g.lineTo(Math.cos(a) * 17, Math.sin(a) * 17); g.stroke(); } });
  },
  // CONNOR, THE JIG: a Celtic knot that never stops, like him
  jig(g) {
    fillAll(g, '#06291c'); g.fillStyle = '#0a3a27'; for (let y = 0; y < CH; y += 8) for (let x = (y / 8 % 2) * 8; x < CW; x += 16) g.fillRect(x, y, 8, 8);
    // the plait: strands on both diagonals, over and under in turn
    const C = 32, W1 = 15, seg = (x, y, d, c1, c2, c3) => { g.save(); g.translate(x, y); g.rotate(d * Math.PI / 4); const L = C * Math.SQRT2 / 2 + 1; g.fillStyle = '#031610'; g.fillRect(-L, -W1 / 2 - 3, 2 * L, W1 + 6); g.fillStyle = c1; g.fillRect(-L, -W1 / 2, 2 * L, W1); g.fillStyle = c2; g.fillRect(-L, -W1 / 2, 2 * L, 3.4); g.fillStyle = c3; g.fillRect(-L, W1 / 2 - 3, 2 * L, 3); g.fillStyle = 'rgba(60,34,2,0.55)'; g.fillRect(-L, -1.1, 2 * L, 2.2); g.restore(); };
    const gold = ['#d8a531', '#ffe08a', '#8a5f10'], grn = ['#2fae6b', '#8be9b4', '#0f6a3b'];
    for (let j = 0; j < CH / C; j++) for (let i = 0; i < CW / C; i++) { const x = (i + 0.5) * C, y = (j + 0.5) * C, o = (i + j) & 1, A = [1, ...(((i - j) & 3) < 2 ? gold : grn)], B = [-1, ...(((i + j) & 3) < 2 ? grn : gold)]; g.save(); g.beginPath(); g.rect(i * C, j * C, C, C); g.clip(); if (o) { seg(x, y, ...A); seg(x, y, ...B); } else { seg(x, y, ...B); seg(x, y, ...A); } g.restore(); }
    // clovers where four strands meet
    const leaf = (c, k) => { g.fillStyle = c; for (let i = 0; i < 3; i++) { g.save(); g.rotate(i * TAU / 3); g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(-13 * k, -6 * k, -9 * k, -19 * k, 0, -13 * k); g.bezierCurveTo(9 * k, -19 * k, 13 * k, -6 * k, 0, 0); g.fill(); g.restore(); } g.strokeStyle = c; g.lineWidth = 3 * k; g.lineCap = 'round'; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(3, 10 * k, 8 * k, 17 * k); g.stroke(); };
    for (const [x, y] of [[64, 64], [192, 192], [320, 64], [448, 192]]) at(g, x, y, 40, () => { disc(g, 0, 0, 27, '#ffe08a'); disc(g, 0, 0, 24.5, '#8a5f10'); disc(g, 0, 0, 23, '#04301f'); leaf('#37d17f', 1); g.save(); g.translate(-0.8, -1.2); leaf('rgba(170,255,208,0.35)', 0.72); g.restore(); });
  },
  // ETHAN, RAGE QUIT: ninetieth minute, own goal, and that was the telly
  rage(g, R) {
    fillAll(g, '#0a1710'); for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#0f3a1c' : '#145026'; g.fillRect(i * 64, 0, 64, CH); } g.strokeStyle = 'rgba(200,255,214,0.5)'; g.lineWidth = 3; path(g, [[0, 128], [CW, 128]]); g.stroke(); g.beginPath(); g.arc(256, 128, 54, 0, TAU); g.stroke();
    // the picture's gone: bands of colour, shifted
    for (let i = 0; i < 26; i++) { const y = Math.floor(R() * CH), h = 2 + Math.floor(R() * 9), x = R() * CW, w = 60 + R() * 200; g.fillStyle = pick(R, ['#ff1f5a', '#00e5ff', '#101418', '#39ff88', '#101418', '#6a1bff']); g.globalAlpha = 0.75; g.fillRect(x, y, w, h); if (x + w > CW) g.fillRect(0, y, x + w - CW, h); g.globalAlpha = 1; }
    // the glass: a web of cracks round each place the pad hit, pieces missing
    const hit = (S) => { const Q = rng(S), n = 13, A = Array.from({ length: n }, (_, i) => (i + (Q() - 0.5) * 0.6) / n * TAU), rr = [13, 30, 56, 92], P = rr.map(r => A.map(a => { const k = r * (0.78 + Q() * 0.45); return [Math.cos(a) * k, Math.sin(a) * k]; }));
      for (let r = 0; r < 3; r++) for (let i = 0; i < n; i++) { const j = (i + 1) % n, k = Q(); g.fillStyle = k < 0.26 ? 'rgba(4,6,8,0.92)' : k < 0.5 ? 'rgba(190,235,255,0.24)' : k < 0.62 ? 'rgba(255,31,90,0.5)' : k < 0.74 ? 'rgba(0,229,255,0.42)' : 'rgba(0,0,0,0.12)'; path(g, [P[r][i], P[r][j], P[r + 1][j], P[r + 1][i]], true); g.fill(); }
      g.lineJoin = 'round'; for (const [w, c, o] of [[4, 'rgba(0,0,0,0.75)', 1.4], [1.7, '#eefaff', 0]]) { g.lineWidth = w; g.strokeStyle = c; g.save(); g.translate(o, o); for (let i = 0; i < n; i++) { path(g, [[0, 0], ...P.map(p => p[i]), [Math.cos(A[i]) * 112, Math.sin(A[i]) * 112]]); g.stroke(); } for (let r = 0; r < 3; r++) for (let i = 0; i < n; i++) if (Q() < 0.86) { path(g, [P[r][i], P[r][(i + 1) % n]]); g.stroke(); } g.restore(); } disc(g, 0, 0, 7, '#fff'); disc(g, 0, 0, 4, '#05070a'); };
    for (const [x, y, S] of [[96, 70, 5], [300, 176, 8], [452, 44, 13]]) at(g, x, y, 116, () => hit(S));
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
  // ALFIE, THE BACK PIECE: two hours in and he tapped out
  tail(g, R) {
    fillAll(g, '#d9a47e'); blots(g, R, 22, 50, ['rgba(226,178,140,0.8)', 'rgba(203,146,112,0.55)', 'rgba(214,120,100,0.28)'], 34, 0.35, 1.3, 9);
    // clouds of grey wash, then the tail winding through: inked where he sat still, only the stencil where he didn't
    for (const [x, y] of strew(R, 13, 74)) at(g, x, y, 60, () => { const q = g.createRadialGradient(0, 0, 4, 0, 0, 44); q.addColorStop(0, 'rgba(38,34,44,0.55)'); q.addColorStop(1, 'rgba(38,34,44,0)'); disc(g, 0, 0, 44, q); });
    const Y = (x, p) => Math.sin(x / CW * TAU * 2 + p) * 34, draw = (y0, p, w, inkTo) => { const N = 64; for (const oy of [-CH, 0, CH]) for (let i = N + 3; i >= -3; i--) { const x = i / N * CW, y = y0 + oy + Y(x, p), a = Math.atan2(Y(x + 1, p) - Y(x - 1, p), 2), u = ((i % N) + N) % N, inked = u < inkTo * N; g.save(); g.translate(x, y); g.rotate(a);
      if (inked) { g.fillStyle = '#17131b'; g.beginPath(); g.moveTo(-3, -w * 0.9); g.lineTo(9, -w * 1.5); g.lineTo(9, -w * 0.8); g.fill(); }
      else { g.strokeStyle = 'rgba(92,58,150,0.85)'; g.lineWidth = 1.5; path(g, [[-3, -w * 0.9], [9, -w * 1.5], [9, -w * 0.8]]); g.stroke(); }
      for (let j = -2; j <= 2; j++) { const s = w * 0.42, yy = j * w * 0.4, xx = (j & 1) * 4; g.beginPath(); g.moveTo(xx - 5, yy - s * 0.62); g.quadraticCurveTo(xx + s * 0.95, yy - s * 0.5, xx + s * 1.05, yy); g.quadraticCurveTo(xx + s * 0.95, yy + s * 0.5, xx - 5, yy + s * 0.62); if (inked) { g.fillStyle = j === 2 ? '#c8372f' : j === -2 ? '#1c1822' : ['#2a5b52', '#3b7a6a', '#245046'][(u + j + 9) % 3]; g.fill(); g.strokeStyle = '#120e16'; g.lineWidth = 2; g.stroke(); } else { g.strokeStyle = 'rgba(92,58,150,0.8)'; g.lineWidth = 1.4; g.stroke(); } } g.restore(); } };
    draw(66, 0, 25, 0.62); draw(194, 2.4, 25, 0.45);
    const puff = (ink) => { g.beginPath(); g.arc(-12, 0, 10, 2.2, 5.4); g.arc(2, -8, 12, 3.6, 6); g.arc(15, 1, 9, 4.4, 7.6); if (ink) { g.fillStyle = 'rgba(245,236,232,0.75)'; g.fill(); } g.strokeStyle = ink ? '#17131b' : 'rgba(92,58,150,0.8)'; g.lineWidth = ink ? 2.6 : 1.5; g.lineCap = 'round'; g.stroke(); g.beginPath(); g.arc(1, -2, 5, 1, 5); g.stroke(); };
    let k = 0; for (const [x, y] of [[40, 136], [150, 122], [252, 30], [262, 140], [380, 130], [470, 126], [120, 250], [400, 252]]) at(g, x, y, 30, () => puff(x < 270), 0, 0.95 + (k++ % 3) * 0.12);
  },
  // AIDAN W, TROPHY CABINET: any day now
  cabinet(g, R) {
    fillAll(g, '#0d1733'); blots(g, R, 22, 52, ['#142248', '#091026', '#1a2b58'], 36, 0.35, 1.3, 9);
    // dust, and the clean patches in it where a cup would stand
    for (let i = 0; i < 700; i++) disc(g, R() * CW, R() * CH, 0.6 + R() * 1.1, `rgba(196,206,226,${(0.15 + R() * 0.35).toFixed(2)})`);
    const cup = () => { g.beginPath(); g.moveTo(-14, -24); g.lineTo(14, -24); g.bezierCurveTo(14, -4, 8, 2, 3, 4); g.lineTo(3, 13); g.lineTo(11, 16); g.lineTo(11, 23); g.lineTo(-11, 23); g.lineTo(-11, 16); g.lineTo(-3, 13); g.lineTo(-3, 4); g.bezierCurveTo(-8, 2, -14, -4, -14, -24); g.closePath(); };
    for (const [x, y] of [[62, 190], [214, 58], [330, 196], [470, 70]]) at(g, x, y, 60, () => { g.setLineDash([6, 5]); g.lineWidth = 2.6; g.strokeStyle = '#dfe7f7'; cup(); g.fillStyle = '#060b1a'; g.fill(); g.stroke(); for (const d of [-1, 1]) { g.beginPath(); g.ellipse(d * 17, -13, 7, 8, 0, 0, TAU); g.stroke(); } g.setLineDash([]); }, 0, 1.12);
    const web = (S, r) => { const Q = rng(S), n = 11, A = Array.from({ length: n }, (_, i) => (i + (Q() - 0.5) * 0.35) / n * TAU); g.lineCap = 'round'; g.strokeStyle = 'rgba(236,242,255,0.92)'; g.lineWidth = 1.8; for (const a of A) { path(g, [[0, 0], [Math.cos(a) * r, Math.sin(a) * r]]); g.stroke(); } g.lineWidth = 1.3; for (let k = 1; k <= 6; k++) { const q = r * k / 6.6; g.beginPath(); for (let i = 0; i <= n; i++) { const a = A[i % n] + (i === n ? TAU : 0), m = (a + (i ? A[i - 1] : 0)) / 2; if (!i) g.moveTo(Math.cos(a) * q, Math.sin(a) * q); else g.quadraticCurveTo(Math.cos(m) * q * 0.8, Math.sin(m) * q * 0.8, Math.cos(a) * q, Math.sin(a) * q); } g.stroke(); } };
    const spider = () => { g.strokeStyle = '#04060c'; g.lineWidth = 2.4; for (const d of [-1, 1]) for (let k = 0; k < 4; k++) { const a = -0.8 + k * 0.5; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(d * 11, -9 + k * 5, d * 15, Math.sin(a) * 15 + 4); g.stroke(); } disc(g, 0, 3, 7, '#04060c'); disc(g, 0, -5, 4.4, '#04060c'); disc(g, -1.6, -6, 1.1, '#fff'); disc(g, 1.6, -6, 1.1, '#fff'); };
    let s = 3; for (const [x, y, r] of [[132, 112, 62], [404, 128, 66], [8, 40, 50], [270, 142, 46], [270, 250, 40]]) at(g, x, y, r + 4, () => web(s, r), 0.2 * s++); for (const [x, y, r] of [[156, 92, 0.5], [386, 156, 2.6], [22, 62, 1]]) at(g, x, y, 24, spider, r);
  },
  // BEN, TO TURKEY!: came back with a new hairline and a bathroom's worth of tiles
  turkey(g) {
    const T = 128, wh = '#f2f0e4', co = '#1d3f9e', tu = '#17a3ad', rd = '#c8321f', nv = '#0d1f55'; fillAll(g, wh);
    const petal = (l, w, c) => { g.fillStyle = c; g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(-w, -l * 0.35, -w * 0.8, -l * 0.8, 0, -l); g.bezierCurveTo(w * 0.8, -l * 0.8, w, -l * 0.35, 0, 0); g.fill(); };
    const ring = (n, r, f, o = 0) => { for (let i = 0; i < n; i++) { g.save(); g.rotate((i + o) / n * TAU); g.translate(0, -r); f(); g.restore(); } };
    const flower = () => { disc(g, 0, 0, 55, co); disc(g, 0, 0, 51, wh); ring(8, 0, () => petal(50, 13, co)); ring(8, 0, () => { g.translate(0, -8); petal(33, 6.5, wh); }); ring(8, 0, () => { g.translate(0, -12); petal(22, 3.6, rd); }); ring(8, 33, () => petal(17, 6, tu), 0.5); disc(g, 0, 0, 13, nv); disc(g, 0, 0, 9.5, wh); disc(g, 0, 0, 6.5, '#56b8e6'); disc(g, 0, 0, 3, '#05070d'); };      // (its middle: the blue eye that keeps bad luck, and draughts, off)
    const tulip = () => { g.fillStyle = tu; for (const d of [-1, 1]) { g.beginPath(); g.moveTo(0, 26); g.quadraticCurveTo(d * 19, 16, d * 15, -7); g.quadraticCurveTo(d * 6, 8, 0, 26); g.fill(); } g.fillStyle = rd; for (const [x, a] of [[-6, -0.35], [6, 0.35], [0, 0]]) { g.save(); g.translate(x * 0.5, 4); g.rotate(a); petal(27, 8, rd); g.restore(); } g.strokeStyle = wh; g.lineWidth = 1.6; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -18); g.stroke(); };
    for (let j = 0; j < 2; j++) for (let i = 0; i < 4; i++) { const x = (i + 0.5) * T, y = (j + 0.5) * T; at(g, x, y, 60, flower); }
    for (let j = 0; j < 2; j++) for (let i = 0; i < 4; i++) at(g, i * T, j * T, 60, () => { ring(4, 6, tulip, 0.5); disc(g, 0, 0, 8, co); disc(g, 0, 0, 4, wh); });
    // grout
    g.strokeStyle = '#a9a48f'; g.lineWidth = 3; for (let i = 0; i <= 4; i++) { path(g, [[i * T, 0], [i * T, CH]]); g.stroke(); } for (let j = 0; j <= 2; j++) { path(g, [[0, j * T], [CW, j * T]]); g.stroke(); }
  },
  // JOE, THE WORM: the best in Ireland. Nobody's checked
  worm(g, R) {
    fillAll(g, '#2a1a11'); blots(g, R, 200, 15, ['#382315', '#1d110a', '#452c1b', '#523622'], 9, 0.4, 1, 7); for (const [x, y] of strew(R, 30, 40)) at(g, x, y, 6, () => { oval(g, 0, 1, 4.5, 3, '#0f0805'); oval(g, 0, 0, 4.2, 2.8, '#8d7d6c'); }, R() * 3);
    let n = 0; const worm = (S, scarf) => { const Q = rng(S), L = 78 + Q() * 26, am = 12 + Q() * 8, w = 11.5, ph = Q() * TAU, P = (t) => [(t - 0.5) * L, Math.sin(t * TAU * 1.15 + ph) * am], N = 44, W0 = (t) => w * Math.min(1, 0.45 + 2.2 * Math.sqrt(Math.min(t, 1 - t)));
      for (let i = 0; i <= N; i++) { const p = P(i / N); disc(g, p[0] + 2, p[1] + 4, W0(i / N) + 1, 'rgba(0,0,0,0.38)'); } for (let i = 0; i <= N; i++) { const p = P(i / N); disc(g, p[0], p[1], W0(i / N) + 1.6, '#7a2f35'); }
      for (let i = 0; i <= N; i++) { const t = i / N, p = P(t), band = t > 0.62 && t < 0.76; disc(g, p[0], p[1], W0(t), band ? '#f0a08e' : i % 4 < 2 ? '#e58a86' : '#d87673'); } for (let i = 3; i <= N - 3; i++) { const p = P(i / N); disc(g, p[0] - 1, p[1] - W0(i / N) * 0.42, 2.1, 'rgba(255,226,216,0.75)'); }
      const e = P(1), b = P(0.94), a = Math.atan2(e[1] - b[1], e[0] - b[0]); g.save(); g.translate(e[0], e[1]); g.rotate(a); disc(g, 1, -4, 3, '#fff'); disc(g, 1, 4, 3, '#fff'); disc(g, 2, -4, 1.5, '#120709'); disc(g, 2, 4, 1.5, '#120709'); g.restore();
      if (scarf) { const q = P(0.84), q2 = P(0.8), c = Math.atan2(q[1] - q2[1], q[0] - q2[0]); g.save(); g.translate(q[0], q[1]); g.rotate(c); g.fillStyle = '#1f7a4d'; g.beginPath(); g.roundRect(-4, -13, 8, 26, 3); g.fill(); g.fillStyle = '#f2c230'; g.fillRect(-1.2, -13, 2.4, 26); g.fillStyle = '#1f7a4d'; path(g, [[-3, 10], [-12, 24], [-2, 21], [4, 27], [4, 10]], true); g.fill(); g.restore(); } };
    for (const [x, y] of strew(R, 17, 70)) { const S = Math.floor(R() * 1e9), sc = n++ % 5 === 0; at(g, x, y, 74, () => worm(S, sc), R() * TAU, 0.92); }
  },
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
export function camoSwatch(id, look = {}) {
  if (SW.has(id)) return SW.get(id); const A = camoArt(id); if (!A) return null; let cv = A.cv;
  if (!cv) { cv = canvas(); const g = cv.getContext('2d'), im = g.createImageData(CW, CH), D = A.data, O = im.data, t = [(look.tint >> 16) & 255, (look.tint >> 8) & 255, look.tint & 255];
    for (let y = 0; y < CH; y++) for (let x = 0; x < CW; x++) { const s = ((CH - 1 - y) * CW + x) * 4, o = (y * CW + x) * 4; let r, q, b;
      if (A.kind === 2) { const lean = (D[s + 1] - 127.5) / 127.5, k = (0.86 + 0.5 * lean) * (0.3 + 0.7 * D[s + 2] / 255) * (0.92 + 0.16 * Math.sin((x + y * 0.6) / 60)); r = t[0] * k; q = t[1] * k; b = t[2] * k; }
      else { const th = Math.max(0, Math.min(1, (D[s + 1] / 255 - 0.52) / 0.33)), cl = D[s] / 255, k = Math.max(D[s + 2], D[s + 3] * 0.8), e = th * th * (0.4 + cl); r = 16 + 175 * e + k; q = 6 + 70 * e * th + k * 0.85; b = 34 + 60 * cl + 255 * e + k; }
      O[o] = Math.min(255, r); O[o + 1] = Math.min(255, q); O[o + 2] = Math.min(255, b); O[o + 3] = 255; } g.putImageData(im, 0, 0); }
  SW.set(id, cv); return cv;
}
export const dropSwatch = (id) => SW.delete(id);
// ---- what the shader asks for: { kind: 1 a picture, 2 a plate, 3 dark matter; cv (a canvas) or data (bytes, bottom row first) }
export function camoArt(id) {
  if (id === 'darkmatter') return { kind: 3, data: darkMatter() };
  if (CUT[id]) return { kind: 2, data: engraving(id) };
  if (!ART[id]) return null; const cv = canvas(), g = cv.getContext('2d'); ART[id](g, rng(1 + [...id].reduce((a, c) => a * 31 + c.charCodeAt(0) | 0, 7))); return { kind: 1, cv };
}
