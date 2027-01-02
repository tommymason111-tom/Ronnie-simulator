// THE TROPHIES' PICTURES, drawn in code (js/trophypage.js, only while that page's open). Bronze is a bottle top, silver a serving
// plate, gold a cup on a wooden block, and the platinum one the whole works. In the middle of each, the thing it's for:
// js/icons.js's own hand-drawn pictures, two together for most, or one drawn here.
const TAU = Math.PI * 2, N = 128;
const METAL = { b: ['#ffd9b0', '#d98a4e', '#8f4a1f', '#4d230c'], s: ['#ffffff', '#c9d2e0', '#7f8a9f', '#3b4354'], g: ['#fff3c0', '#f3b947', '#b8741a', '#5e3708'], p: ['#ffffff', '#cfe9f5', '#86a9d8', '#3a4a86'] };
// [the big picture, a small one in its corner]
const PIC = { starter: ['forks'], bored: ['burger', 'zzz'], fridge: [fridge], breathe: ['fire', 'burger'], floor: ['sizes', 'warning'], veg: ['veg', 'faceShock'], again: ['pint', 'plus'], telly: ['tv', 'boom'], helping: ['throw', 'faceShock'], walk: ['feet', 'burger'], squad: ['crowd', 'forks'],
  shift: ['bell', 'clock'], settle: ['pint', 'clock'], tyler: ['person', 'no'], outside: ['door', 'fist'], till: ['bag', 'coin'], saw: ['eyes', 'chicken'], bandit: ['loo', 'fries'], chester: ['dog', 'heart'], bigshop: ['trolley', 'warning'], tofu: ['grill', 'boom'], gob: ['hotdog', 'clock'], champ: ['crown', 'pizza'],
  knew: ['mask', 'eyes'], wasnt: ['knife', 'faceShush'], employee: ['spanner', 'star'], bin: ['bin', 'eyes'], seen: ['magnifier', 'barrel'], furniture: ['chair', 'eyes'], biglad: ['fist', 'boom'], shirts: [shirt], warning: ['gun', 'faceShock'], ticktick: ['bomb', 'clock'], turnoff: ['screen', 'tick'],
  jumper: [goal], onplate: ['forks', 'ball'], megs: ['feet', 'ball'], safe: ['glove', 'ball'], boot: [boot], sunday: ['ball', 'crown'],
  nobrakes: ['car', 'ball'], lift: ['car', 'point'], parked: ['car', 'glove'], buff: ['car', 'boom'], noclaims: ['ball', 'fire'], licence: ['pass', 'car'], instructor: ['car', 'star'],
  eyebrows: ['target', 'eyes'], paint: [roller], sitdown: ['skull', 'fire'], heavy: ['gun', 'gem'], outdoors: ['moon', 'gamepad'], bed: ['bed', 'zzz'] };

export function drawTrophy(cv, t, got) {
  cv.width = cv.height = N; const g = cv.getContext('2d'), M = METAL[t.tier]; g.lineJoin = g.lineCap = 'round'; BASE[t.tier](g, M);
  // (where the picture goes, and how big: a cup's bowl has less room than a plate)
  const [cx, cy, s] = { b: [65, 65, 66], s: [65, 61, 66], g: [65, 44, 50], p: [65, 44, 50] }[t.tier], [big, small] = PIC[t.id] || ['star'];
  g.save(); g.shadowColor = 'rgba(0,0,0,.35)'; g.shadowOffsetY = 2; g.shadowBlur = 3; art(g, big, cx - s / 2 - (small ? s * 0.06 : 0), cy - s / 2 - (small ? s * 0.05 : 0), s); g.restore();
  if (small) art(g, small, cx + s * 0.1, cy + s * 0.08, s * 0.5);
  if (!got) { g.globalCompositeOperation = 'saturation'; g.fillStyle = '#777'; g.fillRect(0, 0, N, N); g.globalCompositeOperation = 'source-over'; mask(g, t.tier, M); }
  return cv;
}
const art = (g, k, x, y, s) => { if (typeof k === 'function') { g.save(); g.translate(x, y); g.scale(s / 48, s / 48); g.lineWidth = 2.6; g.strokeStyle = '#1b1433'; k(g); g.restore(); } else window.Icons.draw(g, window.Icons.ICONS[k] ? k : 'star', x, y, s); };
// not yours yet: the same thing in the dark (the picture's own outline only: 'saturation' and this leave nothing outside it)
function mask(g, tier, M) { const c = document.createElement('canvas'); c.width = c.height = N; const q = c.getContext('2d'); q.lineJoin = q.lineCap = 'round'; BASE[tier](q, M); q.globalCompositeOperation = 'source-in'; q.fillStyle = 'rgba(14,20,66,.62)'; q.fillRect(0, 0, N, N);
  const k = document.createElement('canvas'); k.width = k.height = N; const w = k.getContext('2d'); w.lineJoin = w.lineCap = 'round'; BASE[tier](w, M); g.globalCompositeOperation = 'destination-in'; g.drawImage(k, 0, 0); g.globalCompositeOperation = 'source-over'; g.drawImage(c, 0, 0); }

const shine = (g, x, y, r, M) => { const q = g.createRadialGradient(x - r * 0.35, y - r * 0.45, r * 0.05, x, y, r * 1.05); q.addColorStop(0, M[0]); q.addColorStop(0.35, M[1]); q.addColorStop(0.8, M[2]); q.addColorStop(1, M[3]); return q; };
const down = (g, y0, y1, M) => { const q = g.createLinearGradient(0, y0, 0, y1); q.addColorStop(0, M[0]); q.addColorStop(0.3, M[1]); q.addColorStop(1, M[2]); return q; };
const ink = (g, w = 3) => { g.strokeStyle = '#12102c'; g.lineWidth = w; g.stroke(); }, disc = (g, x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, TAU); };
const well = (g, x, y, r, a = '#fffaf0', b = '#e6cf9c') => { disc(g, x, y, r); const q = g.createRadialGradient(x, y - r * 0.3, r * 0.1, x, y, r); q.addColorStop(0, a); q.addColorStop(0.6, a); q.addColorStop(1, b); g.fillStyle = q; g.fill(); g.strokeStyle = 'rgba(8,10,40,.7)'; g.lineWidth = 2.5; g.stroke(); };
const rays = (g, x, y, r0, r1, n, col) => { g.fillStyle = col; for (let i = 0; i < n; i++) { const a = i / n * TAU, d = Math.PI / n * 0.42; g.beginPath(); g.moveTo(x + Math.cos(a - d) * r0, y + Math.sin(a - d) * r0); g.lineTo(x + Math.cos(a) * r1, y + Math.sin(a) * r1); g.lineTo(x + Math.cos(a + d) * r0, y + Math.sin(a + d) * r0); g.fill(); } };
function block(g, y, w, h, label) {      // the wooden block a cup stands on, with its little brass plate
  g.beginPath(); g.roundRect(64 - w / 2, y, w, h, 3); const q = g.createLinearGradient(0, y, 0, y + h); q.addColorStop(0, '#a5653a'); q.addColorStop(1, '#57290f'); g.fillStyle = q; g.fill(); ink(g); g.beginPath(); g.roundRect(64 - w * 0.27, y + h * 0.28, w * 0.54, h * 0.44, 1.5); g.fillStyle = label; g.fill(); }
function cup(g, M, k) {      // k: how big
  g.save(); g.translate(64, 0); g.scale(k, 1); g.translate(-64, 0);
  for (const s of [-1, 1]) { g.beginPath(); g.moveTo(64 + s * 31, 21); g.bezierCurveTo(64 + s * 62, 12, 64 + s * 60, 54, 64 + s * 24, 60); g.strokeStyle = '#12102c'; g.lineWidth = 12.5; g.stroke(); g.strokeStyle = M[1]; g.lineWidth = 7; g.stroke(); g.strokeStyle = M[0]; g.lineWidth = 1.8; g.stroke(); }
  g.beginPath(); g.moveTo(28, 11); g.lineTo(100, 11); g.bezierCurveTo(100, 54, 88, 74, 64, 78); g.bezierCurveTo(40, 74, 28, 54, 28, 11); const q = g.createLinearGradient(28, 0, 100, 0); [[0, M[2]], [0.18, M[0]], [0.42, M[1]], [0.8, M[2]], [1, M[1]]].forEach(([a, c]) => q.addColorStop(a, c)); g.fillStyle = q; g.fill(); ink(g);
  g.beginPath(); g.roundRect(24, 7, 80, 8, 4); g.fillStyle = down(g, 6, 16, M); g.fill(); ink(g, 2.6);
  g.beginPath(); g.moveTo(58, 77); g.lineTo(70, 77); g.lineTo(73, 92); g.lineTo(86, 99); g.lineTo(42, 99); g.lineTo(55, 92); g.closePath(); g.fillStyle = down(g, 76, 100, M); g.fill(); ink(g); g.restore();
}
const BASE = {
  b(g, M) { g.beginPath(); const n = 21; for (let i = 0; i <= n * 8; i++) { const a = i / (n * 8) * TAU, r = 56 + 4.2 * Math.cos(a * n); g[i ? 'lineTo' : 'moveTo'](64 + Math.cos(a) * r, 64 + Math.sin(a) * r); } g.closePath(); g.fillStyle = shine(g, 64, 64, 60, M); g.fill(); ink(g);
    for (let i = 0; i < n; i++) { const a = (i + 0.5) / n * TAU; g.beginPath(); g.moveTo(64 + Math.cos(a) * 47, 64 + Math.sin(a) * 47); g.lineTo(64 + Math.cos(a) * 53, 64 + Math.sin(a) * 53); g.strokeStyle = M[3]; g.lineWidth = 2; g.stroke(); } well(g, 64, 64, 43); disc(g, 64, 64, 45.5); g.strokeStyle = M[0]; g.lineWidth = 1.6; g.stroke(); },
  s(g, M) { for (const s of [-1, 1]) { g.beginPath(); g.moveTo(64 + s * 12, 92); g.lineTo(64 + s * 40, 124); g.lineTo(64 + s * 26, 121); g.lineTo(64 + s * 17, 126); g.lineTo(64 - s * 2, 96); g.closePath(); g.fillStyle = s < 0 ? '#b3263a' : '#d6344a'; g.fill(); ink(g, 2.6); }
    disc(g, 64, 60, 56); g.fillStyle = shine(g, 64, 60, 57, M); g.fill(); ink(g); for (let i = 0; i < 28; i++) { const a = i / 28 * TAU; disc(g, 64 + Math.cos(a) * 50, 60 + Math.sin(a) * 50, 3); g.fillStyle = shine(g, 64 + Math.cos(a) * 50, 60 + Math.sin(a) * 50, 3, M); g.fill(); g.strokeStyle = 'rgba(30,36,60,.5)'; g.lineWidth = 0.9; g.stroke(); }
    well(g, 64, 60, 43, '#ffffff', '#c3d3ea'); disc(g, 64, 60, 45); g.strokeStyle = M[0]; g.lineWidth = 1.6; g.stroke(); },
  g(g, M) { cup(g, M, 1); well(g, 64, 43, 28); block(g, 99, 60, 24, M[1]); },
  p(g, M) { rays(g, 64, 50, 34, 62, 16, 'rgba(180,225,255,.85)'); cup(g, M, 1.06); well(g, 64, 43, 28, '#ffffff', '#a9dcf5'); block(g, 98, 74, 27, '#dff3ff'); for (const [x, y, r] of [[20, 88, 5], [108, 84, 6], [104, 108, 4], [23, 110, 4]]) { g.beginPath(); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU, q = i % 2 ? r * 0.35 : r * 1.5; g[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * q, y + Math.sin(a) * q); } g.closePath(); g.fillStyle = '#fff'; g.fill(); } },
};
// ---- the ones js/icons.js hasn't got (48 x 48, the same ink)
function fridge(g) { const b = (x, y, w, h, r, c) => { g.beginPath(); g.roundRect(x, y, w, h, r); g.fillStyle = c; g.fill(); g.stroke(); }; b(5, 3, 23, 41, 3, '#dfe8f4'); b(9, 7, 15, 34, 1.5, '#8fa6c8'); g.beginPath(); g.moveTo(9, 18); g.lineTo(24, 18); g.moveTo(9, 29); g.lineTo(24, 29); g.lineWidth = 1.8; g.stroke();
  g.lineWidth = 2.6; g.beginPath(); g.moveTo(28, 3); g.lineTo(44, 8); g.lineTo(44, 47); g.lineTo(28, 44); g.closePath(); g.fillStyle = '#f7fbff'; g.fill(); g.stroke(); g.beginPath(); g.moveTo(40, 22); g.lineTo(40, 30); g.stroke(); disc(g, 14, 40, 1.4); g.fillStyle = '#e8b04a'; g.fill(); g.beginPath(); g.arc(17, 25, 3, 0, TAU); g.fillStyle = '#7ec35a'; g.fill(); g.lineWidth = 1.6; g.stroke(); }
function shirt(g) { g.beginPath(); g.moveTo(15, 5); g.quadraticCurveTo(24, 13, 33, 5); g.lineTo(46, 13); g.lineTo(41, 23); g.lineTo(37, 21); g.quadraticCurveTo(41, 34, 39, 45); g.lineTo(9, 45); g.quadraticCurveTo(7, 34, 11, 21); g.lineTo(7, 23); g.lineTo(2, 13); g.closePath(); g.fillStyle = '#e65a4a'; g.fill(); g.stroke(); g.fillStyle = '#fff3d6'; g.font = '900 12px "Arial Black", Arial, sans-serif'; g.textAlign = 'center'; g.fillText('9XL', 24, 34); }
// a goal made of two jumpers, and the ball in it; a football boot
function goal(g) { const j = (x, c) => { g.beginPath(); g.moveTo(x, 40); g.quadraticCurveTo(x - 1, 32, x + 4, 32); g.lineTo(x + 10, 32); g.quadraticCurveTo(x + 15, 32, x + 14, 40); g.closePath(); g.fillStyle = c; g.fill(); g.stroke(); g.beginPath(); g.moveTo(x + 3, 36); g.lineTo(x + 11, 36); g.lineWidth = 1.8; g.stroke(); g.lineWidth = 2.6; }; j(1, '#e65a4a'); j(33, '#4aa3e6'); window.Icons.draw(g, 'ball', 13, 11, 22); }
function boot(g) { g.beginPath(); g.moveTo(8, 11); g.lineTo(20, 9); g.quadraticCurveTo(22, 20, 32, 23); g.quadraticCurveTo(45, 26, 44, 34); g.lineTo(7, 34); g.quadraticCurveTo(5, 22, 8, 11); g.closePath(); g.fillStyle = '#ffc83d'; g.fill(); g.stroke(); g.beginPath(); for (const x of [9, 17, 30, 38]) { g.moveTo(x, 35); g.lineTo(x + 1, 40); g.lineTo(x + 4, 40); g.lineTo(x + 5, 35); } g.fillStyle = '#fff3d6'; g.fill(); g.stroke(); g.beginPath(); g.moveTo(21, 21); g.lineTo(26, 16); g.moveTo(25, 23); g.lineTo(30, 18); g.moveTo(11, 27); g.quadraticCurveTo(20, 24, 27, 30); g.lineWidth = 2; g.stroke(); }
function roller(g) { g.beginPath(); g.roundRect(5, 5, 33, 13, 3); g.fillStyle = '#f0b440'; g.fill(); g.stroke(); g.beginPath(); g.moveTo(38, 11); g.lineTo(44, 11); g.lineTo(44, 24); g.lineTo(23, 24); g.lineTo(23, 29); g.stroke(); g.beginPath(); g.roundRect(19, 29, 8, 16, 2.5); g.fillStyle = '#c43a3a'; g.fill(); g.stroke(); g.beginPath(); g.moveTo(10, 18); g.lineTo(10, 25); g.moveTo(15, 18); g.lineTo(15, 22); g.strokeStyle = '#f0b440'; g.lineWidth = 4; g.stroke(); }
