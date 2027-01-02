// (a plain script, not a module: it's loaded straight in with the menu, so the pictures are always there)
(function () {
// Pictures for the HOW TO PLAY pages before each game: drawn on a canvas (so the headset's menu panel can show
// them too). Maps show where things really are (the bar's stations are drawn from their real positions).
// (older iPhones' browsers have no roundRect on a canvas: without it every picture came out blank)
if (typeof CanvasRenderingContext2D !== 'undefined' && !CanvasRenderingContext2D.prototype.roundRect) CanvasRenderingContext2D.prototype.roundRect = function (x, y, w, h, r) {
  r = Math.min(typeof r === 'number' ? r : (r && r[0]) || 0, w / 2, h / 2); this.moveTo(x + r, y); this.arcTo(x + w, y, x + w, y + h, r); this.arcTo(x + w, y + h, x, y + h, r); this.arcTo(x, y + h, x, y, r); this.arcTo(x, y, x + w, y, r); this.closePath(); };
const PORTRAITS = {};
const portrait = (id, redraw) => { if (PORTRAITS[id]) return PORTRAITS[id].complete ? PORTRAITS[id] : null; const im = new Image(); im.onload = redraw; im.src = `./assets/portraits/${window.FACE_D || ''}${id}.webp${window.FACE_V || ''}`; PORTRAITS[id] = im; return null; };
const FONT = '"Arial Black", Arial, sans-serif';
// (tests: window.__figLog collects each person drawn and their pose, to check that everybody in a picture moves)
// THE SQUAD IN THE PICTURES (js/inkfolk.js): the map and game-mode pictures draw the comic-ink characters. ART is the picture
// being drawn ('place/pub', 'mode/boss'...); each role in it (a LOOK, or an extra by their clothes) is cast once per picture
// and session; outside the pictures (the HOW TO PLAY pages) the old figures are drawn.
let ART = null;
const INKP = () => (ART && window.InkFolk) || null;
const inkWho = (role) => { const I = INKP(); return I ? I.castFor(ART, role) : null; };
const lookRole = (L) => L.id || ('p:' + L.top + '|' + L.hair + '|' + L.skin);
const flog = (k, a) => { if (typeof window !== 'undefined' && window.__figLog) window.__figLog.push(k + ':' + a.map(v => typeof v === 'number' ? Math.round(v * 50) / 50 : JSON.stringify(v)).join(',')); };

function rr(g, x, y, w, h, r) { g.beginPath(); g.roundRect(x, y, w, h, r); }
function label(g, txt, x, y, { size = 15, col = '#fff', bg = 'rgba(10,14,40,0.88)', border = '#ffd400', align = 'center' } = {}) {
  g.font = `900 ${size}px ${FONT}`; const w = g.measureText(txt).width + 14, h = size + 10, x0 = align === 'center' ? x - w / 2 : align === 'left' ? x : x - w;
  g.fillStyle = bg; rr(g, x0, y - h / 2, w, h, 8); g.fill(); g.lineWidth = 2.5; g.strokeStyle = border; g.stroke();
  g.fillStyle = col; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, x0 + w / 2, y + 1);
}
const EMO = {};
function emoji(g, e, x, y, s) {
  if (s <= 64) { g.fillStyle = '#000'; g.font = `${s}px sans-serif`;      /* (solid: a see-through colour left from before faded the emoji) */ g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(e, x, y); return; }
  // (an iPhone leaves an emoji much bigger than this out of a canvas altogether: drawn at 64 and scaled up instead)
  let c = EMO[e]; if (!c) { c = EMO[e] = document.createElement('canvas'); c.width = c.height = 96; const q = c.getContext('2d'); q.font = '64px sans-serif'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText(e, 48, 50); }
  const k = s / 64, w = 96 * k; g.save(); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.drawImage(c, x - w / 2, y - w / 2 - 2 * k, w, w); g.restore();
}
function arrow(g, x0, y0, x1, y1, col = '#ffd400', dash = [8, 6]) {
  g.save(); g.strokeStyle = col; g.lineWidth = 4; g.setLineDash(dash); g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); g.setLineDash([]);
  const a = Math.atan2(y1 - y0, x1 - x0); g.fillStyle = col; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x1 - Math.cos(a - 0.45) * 14, y1 - Math.sin(a - 0.45) * 14); g.lineTo(x1 - Math.cos(a + 0.45) * 14, y1 - Math.sin(a + 0.45) * 14); g.fill(); g.restore();
}
function bg(g, W, H, c1 = '#24318f', c2 = '#121a52') { const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, c1); gr.addColorStop(1, c2); g.fillStyle = gr; rr(g, 0, 0, W, H, 22); g.fill(); }

// ---------------------------------------------------------------- RUN THE PUB: the bar, from above
// (positions in metres from barstations.js / runpub.js: the bar front runs along x≈2.6, the back counter x≈5.6)
function pubMap(g, W, H, focus) {
  bg(g, W, H, '#3a1e14', '#1e0e08');
  const X = (x) => 30 + (x - 1.4) * (W - 60) / 4.7, Y = (z) => 26 + (z + 8.4) * (H - 52) / 5.6;
  // floor behind the bar, the customers' side
  g.fillStyle = '#5a3a26'; rr(g, X(2.85), Y(-8.3), X(5.95) - X(2.85), Y(-2.9) - Y(-8.3), 10); g.fill();
  g.fillStyle = 'rgba(255,255,255,0.06)'; for (let i = 0; i < 12; i++) g.fillRect(X(2.85) + i * 26, Y(-8.3), 2, Y(-2.9) - Y(-8.3));
  // the bar counter and the back counter
  g.fillStyle = '#8a4a1e'; rr(g, X(2.35), Y(-8.4), X(2.85) - X(2.35), Y(-2.8) - Y(-8.4), 6); g.fill(); g.strokeStyle = '#d4af37'; g.lineWidth = 3; g.stroke();
  g.fillStyle = '#3a3a3a'; rr(g, X(5.45), Y(-8.0), X(5.95) - X(5.45), Y(-3.0) - Y(-8.0), 6); g.fill();
  // punters waiting at the bar
  for (const z of [-7.6, -6.6, -5.2, -4.2, -3.3]) { g.fillStyle = '#c8a07a'; g.beginPath(); g.arc(X(1.85), Y(z), 11, 0, 7); g.fill(); emoji(g, '🙋', X(1.85), Y(z), 18); }
  label(g, 'PUNTERS', X(1.85), Y(-8.15), { size: 15, border: '#fff' });
  // the stations
  const st = [
    ['tap', 2.62, -5.9, '🍺', 'GUINNESS TAP', '#111'], ['gun', 2.78, -3.6, '🔫', 'SODA GUN', '#c8102e'], ['cups', 2.78, -3.25, '🥤', 'CUPS', '#fff'],
    ['lager', 5.66, -7.65, '🍺', 'LAGER', '#6ad06a'], ['cider', 5.66, -7.05, '🍏', 'CIDER', '#ffb050'], ['monstor', 5.66, -6.45, '⚡', 'MONSTER', '#39ff14'],
    ['glasses', 5.66, -5.55, '🥛', 'PINT GLASSES', '#cfe8ff'], ['wine', 5.66, -4.75, '🍷', 'WINE', '#c2185b'], ['coffee', 5.66, -3.75, '☕', 'COFFEE', '#b8bcc2'], ['mugs', 5.66, -3.25, '🫖', 'MUGS', '#fff'],
  ];
  // how drinks are made: glass → tap, mug → coffee machine, cup → gun
  if (!focus || focus === 'make') { arrow(g, X(5.4), Y(-5.55), X(2.95), Y(-5.85)); arrow(g, X(5.4), Y(-3.25), X(5.4), Y(-3.62), '#7cff6a', [5, 4]); arrow(g, X(2.95), Y(-3.3), X(2.95), Y(-3.5), '#7cff6a', [5, 4]); }
  for (const [k, x, z, e, name, col] of st) {
    const cx = X(x), cy = Y(z), hot = !focus || focus === 'make' || focus === k;
    g.globalAlpha = hot ? 1 : 0.45; g.fillStyle = col; g.beginPath(); g.arc(cx, cy, 17, 0, 7); g.fill(); g.lineWidth = 3; g.strokeStyle = '#fff'; g.stroke(); emoji(g, e, cx, cy + 1, 21);
    const left = x > 4; if (k === 'tap') label(g, name, cx + 6, cy - 34, { size: 17, border: hot ? '#ffd400' : '#888' }); else label(g, name, left ? cx - 20 : cx + 20, cy + (k === 'cups' ? 6 : k === 'gun' ? -6 : 0), { size: 17, align: left ? 'right' : 'left', border: hot ? '#ffd400' : '#888' }); g.globalAlpha = 1;
  }
  // you
  g.fillStyle = '#ffd400'; g.beginPath(); g.arc(X(3.6), Y(-6.45), 16, 0, 7); g.fill(); emoji(g, '😋', X(3.6), Y(-6.45), 22); label(g, 'YOU', X(3.6) + 36, Y(-6.45), { size: 16, col: '#111', bg: '#ffd400', border: '#111' });
  // the order list corner
  label(g, '🧾 ORDERS LIST + ➜ ARROW = WHAT\'S NEXT', W / 2, H - 16, { size: 15, border: '#7cff6a' });
}

// ---------------------------------------------------------------- the squad, their faces, and what they do
function squadFaces(g, W, H, list, redraw) {
  bg(g, W, H);
  const n = list.length, cols = Math.min(5, n), rows = Math.ceil(n / cols), cw = (W - 20) / cols, ch = (H - 16) / rows;
  list.forEach((s, i) => {
    const cx = 10 + (i % cols) * cw + cw / 2, cy = 8 + Math.floor(i / cols) * ch + ch / 2 - 10, r = Math.min(cw, ch) * 0.3;
    g.save(); g.beginPath(); g.arc(cx, cy, r, 0, 7); g.fillStyle = s.c || '#444'; g.fill(); g.clip();
    const im = portrait(s.img || s.n.toLowerCase().replace(/ .*/, ''), redraw); if (im) g.drawImage(im, cx - r, cy - r, r * 2, r * 2);
    g.restore(); g.lineWidth = 3; g.strokeStyle = '#ffd400'; g.beginPath(); g.arc(cx, cy, r, 0, 7); g.stroke();
    emoji(g, s.a, cx + r * 0.75, cy + r * 0.7, r * 0.7);
    g.fillStyle = '#fff'; g.font = `900 ${Math.max(10, Math.min(14, cw / 7))}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s.n.toUpperCase(), cx, cy + r + 12);
    g.fillStyle = '#c9d3ff'; g.font = `700 ${Math.max(9, Math.min(11, cw / 9))}px Arial`; g.fillText(s.t, cx, cy + r + 26, cw - 6);
  });
}

// ---------------------------------------------------------------- the controls
function controls(g, W, H, kind) {
  bg(g, W, H, '#1c2c8c', '#0e1650');
  if (kind === 'vr') {
    for (const [sx, side] of [[W * 0.27, 'L'], [W * 0.73, 'R']]) {
      g.fillStyle = '#e8e8ee'; g.beginPath(); g.ellipse(sx, H * 0.42, 62, 52, 0, 0, 7); g.fill(); g.fillStyle = '#2a2a33'; g.beginPath(); g.ellipse(sx, H * 0.42, 50, 40, 0, 0, 7); g.fill();
      g.fillStyle = '#e8e8ee'; rr(g, sx - 22, H * 0.5, 44, 90, 20); g.fill();
      g.fillStyle = '#555'; g.beginPath(); g.arc(sx + (side === 'L' ? 12 : -12), H * 0.38, 15, 0, 7); g.fill();            // stick
      for (const [dx, dy, t] of side === 'L' ? [[-16, 10, 'X'], [-26, -10, 'Y']] : [[16, 10, 'A'], [26, -10, 'B']]) { g.fillStyle = '#ddd'; g.beginPath(); g.arc(sx + dx, H * 0.42 + dy, 9, 0, 7); g.fill(); g.fillStyle = '#111'; g.font = `900 10px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, sx + dx, H * 0.42 + dy + 1); }
    }
    label(g, '🕹️ LEFT STICK: WALK (CLICK = SPRINT)', W * 0.27, H * 0.12, { size: 14 }); label(g, '🕹️ RIGHT STICK: TURN', W * 0.73, H * 0.12, { size: 14 });
    label(g, '✊ TRIGGER / GRIP: GRAB (EITHER HAND)', W / 2, H * 0.24, { size: 14, border: '#7cff6a' });
    label(g, '☰ / Y: PAUSE', W * 0.27, H * 0.88, { size: 14 }); label(g, 'B: EMOTE WHEEL', W * 0.73, H * 0.88, { size: 14 });
    label(g, '👉 POINT AT FOOD + TRIGGER = IT FLIES TO YOU', W / 2, H * 0.72, { size: 14, border: '#ff4fa3' });
    label(g, '😋 FOOD TO YOUR MOUTH = BITE', W / 2, H * 0.97 - 10, { size: 14, border: '#ffd400' });
    return;
  }
  if (kind === 'pc') {
    const key = (x, y, t, w = 34) => { g.fillStyle = '#eef'; rr(g, x - w / 2, y - 17, w, 34, 6); g.fill(); g.fillStyle = '#111'; g.font = `900 14px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, x, y + 1); };
    key(W * 0.18, H * 0.32, 'W'); key(W * 0.18 - 38, H * 0.32 + 38, 'A'); key(W * 0.18, H * 0.32 + 38, 'S'); key(W * 0.18 + 38, H * 0.32 + 38, 'D');
    label(g, 'WALK', W * 0.18, H * 0.75, { size: 17 });
    key(W * 0.45, H * 0.42, 'E'); label(g, 'EAT', W * 0.45, H * 0.62, { size: 17, border: '#7cff6a' });
    key(W * 0.6, H * 0.42, 'SPACE', 90); label(g, 'THROW', W * 0.6, H * 0.62, { size: 17 });
    g.fillStyle = '#eef'; rr(g, W * 0.8, H * 0.22, 60, 92, 28); g.fill(); g.strokeStyle = '#111'; g.lineWidth = 2; g.beginPath(); g.moveTo(W * 0.8 + 30, H * 0.22); g.lineTo(W * 0.8 + 30, H * 0.22 + 40); g.stroke();
    label(g, 'CLICK FOOD · DRAG TO LOOK', W * 0.8 + 30, H * 0.75, { size: 14 }); label(g, 'ESC = PAUSE · SHIFT = SPRINT', W / 2, H * 0.92, { size: 14 });
    return;
  }
  // phone
  g.fillStyle = '#0a0a12'; rr(g, 20, 20, W - 40, H - 40, 26); g.fill(); g.fillStyle = '#3a5a8a'; rr(g, 30, 30, W - 60, H - 60, 18); g.fill();
  g.fillStyle = 'rgba(255,255,255,0.18)'; g.beginPath(); g.arc(95, H - 85, 40, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(95, H - 85, 18, 0, 7); g.fill();
  label(g, 'WALK', 95, H - 140, { size: 15 });
  g.fillStyle = '#5ad65a'; g.beginPath(); g.arc(W - 80, H - 85, 32, 0, 7); g.fill(); g.fillStyle = '#111'; g.font = `900 13px ${FONT}`; g.textAlign = 'center'; g.fillText('EAT', W - 80, H - 84);
  g.fillStyle = '#e6c03a'; g.beginPath(); g.arc(W - 150, H - 65, 26, 0, 7); g.fill(); g.fillStyle = '#111'; g.font = `900 11px ${FONT}`; g.fillText('THROW', W - 150, H - 64);
  label(g, '👆 TAP FOOD TO PICK IT UP', W / 2, H * 0.4, { size: 17, border: '#7cff6a' }); label(g, '👉 DRAG TO LOOK ROUND', W / 2, H * 0.4 + 30, { size: 15 });
  label(g, '⏸ PAUSE', W - 80, 52, { size: 14 }); label(g, '🏃 SPRINT', 95, 52, { size: 14 });
}

// ---------------------------------------------------------------- the eat meter
function meter(g, W, H) {
  bg(g, W, H, '#1d5a2a', '#0c2a12');
  const names = ['LITTLE', 'CHUNKY', 'BIG', 'MASSIVE', 'ENORMOUS', 'BIGGEST EVER'];
  names.forEach((n, i) => { const x = 30 + i * (W - 60) / 6, w = (W - 60) / 6 - 8, h = 30 + i * 18;
    g.fillStyle = `hsl(${60 - i * 12},90%,${55 - i * 3}%)`; rr(g, x, H - 50 - h, w, h, 8); g.fill();
    emoji(g, '🍔', x + w / 2, H - 62 - h, 18 + i * 3); g.fillStyle = '#fff'; g.font = `900 ${Math.max(9, w / 8)}px ${FONT}`; g.textAlign = 'center'; g.fillText(n, x + w / 2, H - 30); });
  label(g, 'EVERY BITE FILLS THE EAT METER · 10 STAGES', W / 2, 24, { size: 17 });
}

// ---------------------------------------------------------------- the places, from above
function lidl(g, W, H) {
  bg(g, W, H, '#1e4ea8', '#0e2a6a');
  for (let i = 0; i < 6; i++) { const x = 40 + i * (W - 80) / 6; g.fillStyle = '#e8e8f0'; rr(g, x, 50, 30, H - 120, 6); g.fill();
    for (let k = 0; k < 6; k++) { const glow = (i * 7 + k * 3) % 5 === 0; g.fillStyle = glow ? '#39ff14' : '#ffb050'; g.beginPath(); g.arc(x + 15, 66 + k * (H - 150) / 6, glow ? 7 : 5, 0, 7); g.fill(); } }
  emoji(g, '🛒', W * 0.15, H - 40, 34); label(g, 'YOU + TROLLEY', W * 0.15, H - 12, { size: 14 });
  emoji(g, '👮', W * 0.55, H - 45, 30); label(g, 'OLIVER', W * 0.55, H - 14, { size: 14, border: '#ff4040' }); emoji(g, '🦵', W * 0.85, H - 45, 28); label(g, 'AIDAN W (SLOW)', W * 0.85, H - 14, { size: 14, border: '#ff4040' });
  label(g, '🟢 GREEN GLOW = GRAB IT', W / 2, 24, { size: 17, border: '#39ff14' });
}
// IAN'S BARBECUE: the grill ('bbq'), Ian coming round with a healthy one ('bbq:chase'), the shoving match ('bbq:feed'),
// getting big enough to floor him ('bbq:big')
function bbq(g, W, H, arg, device) {
  if (arg === 'chase') {
    bg(g, W, H, '#4aa8f0', '#5a9a36'); g.fillStyle = '#5a9a36'; g.fillRect(0, H * 0.45, W, H * 0.55);
    g.fillStyle = 'rgba(160,20,20,0.9)'; rr(g, W / 2 - 150, 14, 300, 34, 12); g.fill(); g.fillStyle = '#fff'; g.font = `900 17px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('⚠ IAN IS FORCING IT! RUN!', W / 2, 32);
    emoji(g, '🏃', W * 0.2, H * 0.62, 70); label(g, 'YOU', W * 0.2, H * 0.62 + 50, { size: 15 });
    emoji(g, '👨‍🍳', W * 0.68, H * 0.62, 70); emoji(g, '🍔', W * 0.68 - 52, H * 0.6, 34); label(g, 'IAN', W * 0.68, H * 0.62 + 50, { size: 15, border: '#ff4040' });
    arrow(g, W * 0.6, H * 0.8, W * 0.3, H * 0.8, '#ff5252');
    const said = [['"Another healthy burger, Ron? It\'s tofu!"', '#ffffff', '#39ff14'], ['"You\'re HAVING one."', '#ffffff', '#ffd400'], ['"Open wide, boy!"', '#ffffff', '#ff4040']];
    said.forEach(([t, c, b], i) => label(g, t, W * 0.62 - i * 30, 82 + i * 34, { size: 15, col: c, border: b }));
    return;
  }
  if (arg === 'feed') {
    bg(g, W, H, '#3a1406', '#14060a');
    emoji(g, '👨‍🍳', W / 2, H * 0.36, 120); emoji(g, '🍔', W / 2 - 10, H * 0.62, 64); emoji(g, '😖', W / 2 + 120, H * 0.66, 50);
    for (const [x, y, a] of [[W * 0.16, H * 0.28, -0.3], [W * 0.84, H * 0.3, 0.3], [W * 0.14, H * 0.62, 0.2], [W * 0.86, H * 0.64, -0.2]]) { g.save(); g.translate(x, y); g.rotate(a); label(g, device === 'vr' ? 'TRIGGER!' : device === 'pc' ? 'CLICK!' : 'TAP!', 0, 0, { size: 22, col: '#fff', bg: '#c2410c', border: '#ffd400' }); g.restore(); }
    const bx = 70, by = H - 58, bw = W - 140, bh = 30; g.fillStyle = '#2f7d1f'; rr(g, bx, by, bw, bh, 15); g.fill(); g.fillStyle = '#ffd400'; rr(g, bx, by, bw * 0.62, bh, 15); g.fill(); g.lineWidth = 3; g.strokeStyle = '#fff'; rr(g, bx, by, bw, bh, 15); g.stroke();
    g.fillStyle = '#111'; g.font = `900 15px ${FONT}`; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText('😤 YOU', bx + 12, by + bh / 2 + 1); g.textAlign = 'right'; g.fillStyle = '#fff'; g.fillText('IAN 🥗', bx + bw - 12, by + bh / 2 + 1);
    return;
  }
  if (arg === 'big') {
    bg(g, W, H, '#1f4f1a', '#0c2a0a');
    const steps = [['HIT HIM', device === 'vr' ? 'SLAP / THROW FOOD' : device === 'pc' ? 'CLICK / THROW FOOD' : 'TAP / THROW FOOD', '👋', 34, '#ffd400'], ['10-15 HITS', 'AND OVER HE GOES', '💥', 50, '#ff8a3a'], ['5 KNOCK-DOWNS', 'IAN GIVES UP!', '🏆', 66, '#39ff14']];
    steps.forEach(([st, what, e, s, c], i) => { const x = W * (0.2 + i * 0.3); emoji(g, '😋', x, H * 0.5 - (s - 34) * 0.3, s); emoji(g, e, x + s * 0.55, H * 0.5 - s * 0.45, 26); label(g, st, x, H * 0.5 + 56, { size: 15, border: c }); label(g, what, x, H * 0.5 + 86, { size: 13, col: c, border: c }); });
    label(g, '💥 💥 💥  KNOCK IAN OVER 3 TIMES: HE GIVES UP', W / 2, 32, { size: 16, border: '#39ff14' });
    return;
  }
  bg(g, W, H, '#4aa8f0', '#5a9a36');
  g.fillStyle = '#5a9a36'; g.fillRect(0, H * 0.45, W, H * 0.55);
  g.fillStyle = '#222'; rr(g, W / 2 - 90, H * 0.42, 180, 60, 8); g.fill(); g.fillStyle = '#ff6a1a'; for (let i = 0; i < 9; i++) g.fillRect(W / 2 - 80 + i * 20, H * 0.42 + 8, 4, 44);
  for (const [i, e] of ['🍔', '🌭', '🍗', '🍔', '🌭'].entries()) emoji(g, e, W / 2 - 64 + i * 32, H * 0.42 + 30, 24);
  emoji(g, '👨‍🍳', W / 2 + 140, H * 0.45, 46); label(g, 'IAN', W / 2 + 140, H * 0.45 + 40, { size: 15, border: '#ff4040' });
  arrow(g, W / 2 - 60, H * 0.4, W * 0.18, H * 0.25, '#7cff6a'); emoji(g, '🍔', W * 0.3, H * 0.3, 26); emoji(g, '😋', W * 0.14, H * 0.24, 38);
  label(g, '"FOR THE LADS, RONNIE. NOT YOU."', W / 2 + 120, H * 0.2, { size: 14, border: '#ff4040' });
  label(g, 'PINCH IT OFF THE GRILL. EAT. GET BIG.', W / 2, H - 22, { size: 17 });
}
function dateTable(g, W, H) {
  bg(g, W, H, '#5a0f18', '#1a0508');
  g.fillStyle = '#f4ead0'; g.beginPath(); g.ellipse(W / 2, H / 2 + 10, 120, 60, 0, 0, 7); g.fill();
  emoji(g, '🍝', W / 2 - 40, H / 2 + 10, 30); emoji(g, '🍰', W / 2 + 40, H / 2 + 10, 28); emoji(g, '🕯️', W / 2, H / 2 - 10, 22);
  emoji(g, '👩', W / 2, H / 2 - 70, 44); label(g, 'CHLOE', W / 2, H / 2 - 112 + 10, { size: 14, border: '#c2185b' });
  g.fillStyle = 'rgba(255,80,120,0.25)'; g.beginPath(); g.moveTo(W / 2, H / 2 - 60); g.lineTo(W / 2 + 230, H / 2 - 120); g.lineTo(W / 2 + 230, H / 2 - 10); g.fill();
  label(g, '👀 SHE\'S LOOKING THAT WAY: EAT!', W - 140, H - 30, { size: 15, border: '#7cff6a' });
  emoji(g, '😋', W / 2, H / 2 + 92, 40);
}
// DATE NIGHT's films: a strip of them, and a film's big buttons
function dateFilms(g, W, H) {
  bg(g, W, H, '#3a0a24', '#14040c');
  const fw = Math.min(110, (W - 50) / 4), fh = fw * 0.75, y0 = 26;
  g.fillStyle = '#111'; rr(g, 14, y0 - 10, W - 28, fh + 20, 6); g.fill();
  for (let i = 0; i < 4; i++) { const x = W / 2 + (i - 2) * (fw + 8) + 4; g.fillStyle = ['#5a2a6a', '#6a3a1a', '#1a3a5a', '#6a1a3a'][i]; rr(g, x, y0, fw, fh, 5); g.fill(); emoji(g, ['📱', '🧑‍🍳', '🚽', '💘'][i], x + fw / 2, y0 + fh / 2, fh * 0.55); }
  g.fillStyle = '#ddd'; for (let x = 20; x < W - 20; x += 16) { g.fillRect(x, y0 - 7, 8, 4); g.fillRect(x, y0 + fh + 3, 8, 4); }
  const bw = (W - 60) / 3, by = H - 96;
  [['🥖', 'BREAD', '#ffd400'], ['🍝', 'HER PASTA', '#ffd400'], ['😇', 'ACT NATURAL', '#9fe8ff']].forEach(([e, t, c], i) => { const x = 20 + i * (bw + 10);
    g.fillStyle = c; rr(g, x, by, bw, 74, 14); g.fill(); g.lineWidth = 3; g.strokeStyle = '#111'; g.stroke(); emoji(g, e, x + bw / 2, by + 26, 28);
    g.fillStyle = '#111'; g.font = `900 ${Math.min(14, bw / 8)}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, x + bw / 2, by + 56); });
  label(g, 'EACH FILM HAS ITS OWN GAME', W / 2, by - 22, { size: 15, border: '#e879f9' });
}
// BUSTED: her face when she catches you, and what it costs
function dateBusted(g, W, H) {
  bg(g, W, H, '#5a0f18', '#1a0508');
  emoji(g, '😠', W * 0.3, H * 0.4, 70); label(g, 'CHLOE', W * 0.3, H * 0.4 + 52, { size: 14, border: '#B57BFF' });
  emoji(g, '👉', W * 0.48, H * 0.4, 40); emoji(g, '😳', W * 0.7, H * 0.4, 64); emoji(g, '🍝', W * 0.76, H * 0.48, 26);
  g.save(); g.translate(W / 2, H * 0.16); g.rotate(-0.08); g.fillStyle = '#ff3a3a'; g.font = `900 40px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 7; g.strokeStyle = '#111'; g.strokeText('BUSTED!', 0, 0); g.fillText('BUSTED!', 0, 0); g.restore();
  [['🥗', 'SALAD'], ['🍽️', 'NO PLATE'], ['☎️', 'YOUR MUM']].forEach(([e, t], i) => { const x = W / 2 + (i - 1) * (W / 3.4); emoji(g, e, x, H - 58, 30); label(g, t, x, H - 26, { size: 13, border: '#ff6b6b' }); });
}
function clock(g, W, H, two) {
  bg(g, W, H, '#6a1b9a', '#2a0a4a');
  g.fillStyle = '#fff'; g.beginPath(); g.arc(W / 2, H / 2, 70, 0, 7); g.fill(); g.strokeStyle = '#ffd400'; g.lineWidth = 8; g.stroke();
  g.fillStyle = '#c62828'; g.beginPath(); g.moveTo(W / 2, H / 2); g.arc(W / 2, H / 2, 62, -Math.PI / 2, -Math.PI / 2 + Math.PI * 1.4); g.fill();
  g.fillStyle = '#111'; g.font = `900 30px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('60', W / 2, H / 2);
  for (const [i, e] of ['🍔', '🍕', '🍩', '🌭'].entries()) emoji(g, e, 60 + i * 40, H - 40, 30);
  if (two) { emoji(g, '📱', W - 120, H / 2, 40); arrow(g, W - 160, H / 2 + 40, W - 80, H / 2 + 40); label(g, 'PASS IT ON', W - 120, H / 2 + 70, { size: 15 }); }
}

// ---------------------------------------------------------------- PROP HUNT and BOSS FIGHT
function floorScene(g, W, H, c1, c2) {      // a room seen from the side: wall, skirting, floorboards
  const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, c1); gr.addColorStop(0.62, c2); gr.addColorStop(0.62, '#6b4a2e'); gr.addColorStop(1, '#3e2a18');
  g.save(); rr(g, 0, 0, W, H, 22); g.clip(); g.fillStyle = gr; g.fillRect(0, 0, W, H);
  g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(0, H * 0.62 - 6, W, 6);
  g.strokeStyle = 'rgba(0,0,0,0.18)'; g.lineWidth = 2; for (let i = -6; i < 14; i++) { g.beginPath(); g.moveTo(W / 2 + i * 34, H * 0.62); g.lineTo(W / 2 + i * 90, H); g.stroke(); }
  g.restore();
}
function shadow(g, x, y, w) { g.fillStyle = 'rgba(0,0,0,0.3)'; g.beginPath(); g.ellipse(x, y, w, w * 0.22, 0, 0, 7); g.fill(); }
function bubble(g, txt, x, y, col = '#fff') {
  g.font = `900 16px ${FONT}`; const w = g.measureText(txt).width + 22, h = 32;
  g.fillStyle = col; rr(g, x - w / 2, y - h / 2, w, h, 14); g.fill(); g.beginPath(); g.moveTo(x - 8, y + h / 2 - 1); g.lineTo(x, y + h / 2 + 12); g.lineTo(x + 8, y + h / 2 - 1); g.fill();
  g.fillStyle = '#111'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, x, y + 1);
}
function hpBar(g, x, y, w, k, col = '#39ff14', txt) {
  g.fillStyle = 'rgba(0,0,0,0.65)'; rr(g, x - w / 2 - 3, y - 9, w + 6, 18, 9); g.fill();
  g.fillStyle = col; rr(g, x - w / 2, y - 6, Math.max(6, w * k), 12, 6); g.fill();
  if (txt) { g.fillStyle = '#fff'; g.font = `900 12px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, x, y + 1); }
}
function toyGun(g, x, y, s = 1) {      // the seekers' toy blaster, side on
  g.save(); g.translate(x, y); g.scale(s, s);
  g.fillStyle = '#2b2f3a'; rr(g, -70, -18, 120, 30, 10); g.fill();                   // body
  g.fillStyle = '#ff7a00'; rr(g, 40, -12, 38, 18, 6); g.fill();                      // orange muzzle
  g.fillStyle = '#3a404f'; rr(g, -64, -30, 70, 14, 6); g.fill();                     // top rail
  g.fillStyle = '#2b2f3a'; g.beginPath(); g.moveTo(-50, 10); g.lineTo(-20, 10); g.lineTo(-30, 52); g.lineTo(-62, 52); g.closePath(); g.fill();      // grip
  g.strokeStyle = '#2b2f3a'; g.lineWidth = 5; g.beginPath(); g.arc(-12, 18, 12, 0, Math.PI); g.stroke();    // trigger guard
  g.fillStyle = '#9fd8ff'; rr(g, -40, -27, 22, 8, 3); g.fill();                      // sight
  g.restore();
}
function crosshair(g, x, y, r = 26, col = '#ff3b3b') {
  g.strokeStyle = col; g.lineWidth = 3; g.beginPath(); g.arc(x, y, r, 0, 7); g.stroke();
  for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { g.beginPath(); g.moveTo(x + a * (r - 10), y + b * (r - 10)); g.lineTo(x + a * (r + 10), y + b * (r + 10)); g.stroke(); }
}
function eyes(g, x, y) { for (const dx of [-9, 9]) { g.fillStyle = '#fff'; g.beginPath(); g.ellipse(x + dx, y, 7, 9, 0, 0, 7); g.fill(); g.fillStyle = '#111'; g.beginPath(); g.arc(x + dx + 2, y + 1, 3.5, 0, 7); g.fill(); } }

function propHunt(g, W, H, page) {
  const fy = H * 0.74;
  if (page === 'intro') {
    floorScene(g, W, H, '#3b4f8f', '#2a3a72');
    const props = [['🛢️', 90], ['🗑️', 200], ['🪴', 330], ['📦', 450], ['🛢️', 560]];
    for (const [e, x] of props) { shadow(g, x, fy + 26, 30); emoji(g, e, x, fy, 58); }
    eyes(g, 330, fy - 8); label(g, '👀 A HIDER!', 330, fy - 62, { size: 15, border: '#39ff14' });
    label(g, '🔫 SEEKERS', W * 0.2, 34, { size: 17, border: '#ff3b3b' }); label(g, '🎭 HIDERS', W * 0.5, 34, { size: 17, border: '#39ff14' }); label(g, '🔁 4 ROUNDS', W * 0.8, 34, { size: 17 });
    label(g, 'ONE OF THESE IS A MATE', W / 2, H * 0.36, { size: 16, border: '#fff' });
    return;
  }
  if (page === 'hide') {
    floorScene(g, W, H, '#3b6f5a', '#28503f');
    shadow(g, 140, fy + 30, 30); emoji(g, '🧍', 140, fy - 6, 64);
    arrow(g, 190, fy - 10, 380, fy - 10, '#39ff14', [10, 6]);
    label(g, '🎰 DEALT A RANDOM PROP', 285, fy - 52, { size: 15, border: '#39ff14' });
    shadow(g, 440, fy + 30, 32); emoji(g, '🛢️', 440, fy - 2, 62); eyes(g, 440, fy - 8);
    shadow(g, 545, fy + 30, 26); emoji(g, '🛢️', 545, fy, 54);
    g.fillStyle = 'rgba(10,14,40,0.88)'; rr(g, W / 2 - 70, 18, 140, 54, 14); g.fill(); g.strokeStyle = '#ffd400'; g.lineWidth = 3; g.stroke();
    g.fillStyle = '#ffd400'; g.font = `900 30px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('0:40', W / 2, 46);
    label(g, '🙈 SEEKERS HAVE THEIR EYES SHUT', W / 2, 96, { size: 14, border: '#fff' });
    label(g, '🎰 SWAP ×2', W - 78, 46, { size: 15, border: '#c792ff' });
    return;
  }
  if (page === 'lock') {
    floorScene(g, W, H, '#5a3b7a', '#3f2858');
    shadow(g, W / 2, fy + 30, 36); emoji(g, '🗑️', W / 2, fy - 2, 64); eyes(g, W / 2, fy - 12);
    emoji(g, '🔒', W / 2 + 46, fy - 40, 34); label(g, 'LOCKED IN', W / 2, fy - 86, { size: 15, border: '#ffd400' });
    bubble(g, 'QUACK! 🦆', 130, 70, '#fff3a6'); bubble(g, '📯 AIRHORN', W - 130, 70, '#a6e3ff'); bubble(g, '🎺 KAZOO', 150, 150, '#ffc2e0');
    label(g, '+ POINTS FOR EVERY TAUNT', W - 150, 150, { size: 14, border: '#39ff14' });
    return;
  }
  if (page === 'seek') {
    floorScene(g, W, H, '#7a3b3b', '#562828');
    shadow(g, 400, fy + 28, 30); emoji(g, '🛢️', 400, fy - 2, 58); eyes(g, 400, fy - 8);
    crosshair(g, 400, fy - 6, 30); emoji(g, '💥', 372, fy - 36, 30);
    hpBar(g, 400, fy - 74, 90, 0.75, '#ffd400', '75'); label(g, '-25!', 470, fy - 74, { size: 14, border: '#ff3b3b' });
    shadow(g, 545, fy + 28, 26); emoji(g, '🛢️', 545, fy, 52);
    toyGun(g, 150, H * 0.5, 1.1);
    g.strokeStyle = 'rgba(255,240,120,0.9)'; g.lineWidth = 4; g.setLineDash([12, 10]); g.beginPath(); g.moveTo(240, H * 0.5 - 10); g.lineTo(370, fy - 10); g.stroke(); g.setLineDash([]);
    label(g, '4 HITS AND THEY\'RE FOUND', W / 2, 30, { size: 15, border: '#ff3b3b' });
    label(g, '💨 HIT: THEY GET A BURST OF SPEED', W / 2, 64, { size: 13, border: '#9fd8ff' });
    return;
  }
  if (page === 'found') {
    floorScene(g, W, H, '#2f3f6a', '#1f2b4c');
    emoji(g, '👻', 180, H * 0.42, 64); label(g, 'FOUND: A GHOST', 180, H * 0.42 - 58, { size: 14, border: '#fff' });
    arrow(g, 220, H * 0.46, 320, H * 0.56, '#c9d3ff', [6, 6]); emoji(g, '👀', 345, H * 0.58, 30);
    g.fillStyle = 'rgba(10,14,40,0.9)'; rr(g, W - 230, 30, 200, 150, 16); g.fill(); g.strokeStyle = '#ffd400'; g.lineWidth = 3; g.stroke();
    g.fillStyle = '#ffd400'; g.font = `900 16px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('🏆 POINTS', W - 130, 54);
    g.font = `800 14px ${FONT}`; g.fillStyle = '#fff'; g.textAlign = 'left';
    [['🔫 A FIND', '+'], ['⏱ HIDDEN', '+'], ['🛡 SURVIVED', '+']].forEach(([t], i) => { g.fillText(t, W - 214, 86 + i * 30); g.fillStyle = '#39ff14'; g.fillText('+++', W - 84, 86 + i * 30); g.fillStyle = '#fff'; });
    shadow(g, 470, fy + 28, 26); emoji(g, '📦', 470, fy, 52);
    return;
  }
}
// KICK ABOUT: the pitch from above, the buttons, a nutmeg, what comes over the fence
function fivesPic(g, W, H, page, device) {
  const k = Math.min(W / 640, H / 400), X = (x) => W / 2 + (x - 320) * k, Y = (y) => H / 2 + (y - 200) * k, T = Math.PI * 2, dot = (x, y, r, f, s, w = 4) => { g.beginPath(); g.arc(X(x), Y(y), r * k, 0, T); if (f) { g.fillStyle = f; g.fill(); } if (s) { g.strokeStyle = s; g.lineWidth = w * k; g.stroke(); } }, ln = (a, col, w = 4, dash = []) => { g.beginPath(); a.forEach(([x, y], i) => (i ? g.lineTo(X(x), Y(y)) : g.moveTo(X(x), Y(y)))); g.strokeStyle = col; g.lineWidth = w * k; g.lineCap = 'round'; g.setLineDash(dash.map(d => d * k)); g.stroke(); g.setLineDash([]); }, tx = (t, x, y, s, c = '#fff', al = 'center') => { g.font = `900 ${s * k}px "Arial Black", Arial, sans-serif`; g.textAlign = al; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.strokeStyle = '#0a0b1f'; g.lineWidth = s * k * 0.24; g.strokeText(t, X(x), Y(y)); g.fillStyle = c; g.fillText(t, X(x), Y(y)); };
  g.fillStyle = '#2f8f3e'; g.fillRect(0, 0, W, H); for (let i = 0; i < 8; i += 2) { g.fillStyle = 'rgba(255,255,255,0.07)'; g.fillRect(W / 8 * i, 0, W / 8, H); } const man = (x, y, c, n) => { dot(x, y + 6, 20, 'rgba(0,0,0,0.25)'); dot(x, y, 19, c, '#0a0b1f'); if (n) tx(n, x, y - 34, 15); }, ball = (x, y, r = 9) => { dot(x, y, r, '#fff', '#111', 3); dot(x, y, r * 0.35, '#111'); }, A = '#ff9a2e', B = '#42bdf5';
  if (page === 'pitch') { ln([[40, 40], [600, 40], [600, 360], [40, 360], [40, 40]], '#fff'); ln([[320, 40], [320, 360]], '#fff'); dot(320, 200, 52, null, '#fff'); for (const x of [40, 600]) { ln([[x, 158], [x + (x < 99 ? -22 : 22), 158], [x + (x < 99 ? -22 : 22), 242], [x, 242]], '#ffd45a', 7); } [[78, 200, 'IAN'], [190, 110, 'BEN'], [210, 290, 'JOE'], [290, 170, 'YOU'], [270, 328, 'HARRY']].forEach(([x, y, n]) => man(x, y, n === 'YOU' ? '#ffd45a' : A, n)); man(400, 90, A, 'ALFIE'); [[562, 200, 'RON'], [470, 150, 'NOAH'], [440, 280, 'LEWIS'], [360, 250, 'CONNOR'], [510, 310, 'DYLAN'], [505, 78, 'ETHAN']].forEach(([x, y, n]) => man(x, y, B, n)); ball(312, 184); ln([[322, 170], [382, 106]], '#fff', 4, [9, 9]); }
  else if (page === 'pad') { const bt = (x, y, r, c, t, s) => { dot(x, y, r, c, '#f0b440', 5); tx(t, x, y, s); }; if (device === 'pc') { for (const [t, x, y] of [['W', 150, 150], ['A', 92, 208], ['S', 150, 208], ['D', 208, 208]]) { g.fillStyle = '#22358a'; g.fillRect(X(x - 26), Y(y - 26), 52 * k, 52 * k); tx(t, x, y, 24); } tx('SHIFT = SPRINT', 150, 280, 19, '#ffd45a'); } else { dot(140, 230, 70, 'rgba(11,18,56,0.4)', '#f6e7c8', 5); dot(166, 200, 32, '#fff'); ln([[140, 230], [166, 200]], '#ffd45a', 5); tx('RUN', 140, 335, 22); } bt(526, 286, 58, '#d9472b', 'SHOOT', 21); bt(408, 300, 48, '#2e9147', 'PASS', 20); bt(538, 160, 43, '#22358a', 'TACKLE', 14); bt(436, 168, 43, '#22358a', 'SPRINT', 14); bt(336, 180, 43, '#d9982f', 'MOVE', 15); g.beginPath(); g.arc(X(526), Y(286), 68 * k, -T / 4, T * 0.55); g.strokeStyle = '#ffe03c'; g.lineWidth = 9 * k; g.stroke(); }
  else if (page === 'sig') { man(410, 205, B); g.fillStyle = B; ln([[398, 222], [380, 300]], B, 16); ln([[422, 222], [440, 300]], B, 16); man(170, 205, '#ffd45a', 'YOU'); ln([[170, 224], [156, 300]], '#ffd45a', 16); ln([[180, 224], [206, 292]], '#ffd45a', 16); ln([[226, 300], [540, 300]], '#fff', 5, [12, 12]); ball(540, 298, 15); tx('MEGS!', 320, 84, 66, '#a8ef7a'); }
  else { for (let x = 0; x < 640; x += 32) { ln([[x, 40], [x + 62, 130]], 'rgba(230,235,245,0.55)', 3); ln([[x + 62, 40], [x, 130]], 'rgba(230,235,245,0.55)', 3); } ln([[0, 40], [640, 40]], '#cfd6e4', 8); emoji(g, '\uE03A', X(180), Y(230), 110 * k); emoji(g, '\uE03F', X(330), Y(220), 100 * k); g.save(); g.translate(X(480), Y(215)); g.rotate(0.16); g.fillStyle = '#ffd21c'; g.fillRect(-36 * k, -52 * k, 72 * k, 104 * k); g.strokeStyle = '#0a0b1f'; g.lineWidth = 5 * k; g.strokeRect(-36 * k, -52 * k, 72 * k, 104 * k); g.restore(); tx('PIE', 180, 322, 26); tx('CAN', 330, 322, 26); tx('BOOKED', 480, 322, 26); }
}
// ROCKET LEAGUE (js/salad/index.js): the goal, the buttons, the wall, a flip, a write-off. Drawn here, like the rest
function saladPic(g, W, H, page, device) {
  const k = Math.min(W / 640, H / 400), T = Math.PI * 2, INK = '#0a0b1f', A = '#ff8a1c', B = '#2aa6ff'; g.save(); g.beginPath(); g.rect(0, 0, W, H); g.clip(); g.translate(W / 2 - 320 * k, H / 2 - 200 * k); g.scale(k, k); g.lineJoin = g.lineCap = 'round';
  const L = -(W / k - 640) / 2 - 4, R = 640 - L, U = -(H / k - 400) / 2 - 4, D = 400 - U, path = (d, f, s, w = 4) => { const p = new Path2D(d); if (f) { g.fillStyle = f; g.fill(p); } if (s) { g.strokeStyle = s; g.lineWidth = w; g.stroke(p); } }, dot = (x, y, r, f, s, w = 4) => { g.beginPath(); g.arc(x, y, r, 0, T); if (f) { g.fillStyle = f; g.fill(); } if (s) { g.strokeStyle = s; g.lineWidth = w; g.stroke(); } };
  const tx = (t, x, y, s, c = '#fff') => { g.font = `900 ${s}px "Arial Black", Arial, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.strokeStyle = INK; g.lineWidth = s * 0.24; g.strokeText(t, x, y); g.fillStyle = c; g.fillText(t, x, y); };
  const car = (x, y, s, a, c, fire = false) => { g.save(); g.translate(x, y); g.rotate(a); g.scale(s, s); if (fire) { path('M-62-14-118-8-88 0-124 8-62 12z', '#ffb224', INK, 4); path('M-62-8-96-2-62 6z', '#fff3c0'); } path('M-62 10q-4-22 12-26l22-4q10-26 40-26 26 0 36 24l16 6q12 4 10 26z', c, INK, 5); path('M-20-22q8-16 28-16 16 0 24 16z', '#bfe6ff', INK, 4); path('M-60 4H72', '', 'rgba(255,255,255,.55)', 5); for (const w of [-34, 42]) { dot(w, 12, 18, '#1a1c33', INK, 4); dot(w, 12, 7, '#c6cff2'); } g.restore(); };
  // (the ball: node tools/home/bowl.mjs panels)
  const ball = (x, y, r) => { g.save(); g.translate(x, y); g.scale(r / 100, r / 100); dot(0, 0, 100, '#fbfaf6'); g.save(); g.beginPath(); g.arc(0, 0, 100, 0, T); g.clip(); path('M-76 65L-83 57M7 99L15 97L23 94L31 90L38 85M-31 91L-33 87L-35 82L-36 76L-37 70M-98 -3L-96 -11L-94 -18L-90 -26L-85 -34M-89 35L-85 37L-79 39L-73 41L-66 42M70 69L71 69L72 69M32 64L23 63L13 61L3 59L-6 56M60 35L58 26L56 17L53 7L50 -2M83 38L88 30L92 22L95 13L97 5M-71 -67L-72 -68L-72 -69M-62 -27L-61 -18L-59 -8L-56 1L-53 11M-34 -56L-26 -55L-16 -53L-7 -50L3 -47M-40 -81L-32 -86L-24 -90L-16 -94L-8 -96M-16 20L-9 13L-2 5L5 -2L12 -9M35 -63L34 -70L33 -77L31 -83L30 -88M64 -35L71 -35L77 -34L83 -33L88 -32M53 -84L62 -79L69 -72L76 -64L82 -56', '', INK, 7); path('M-31 91L-39 91L-47 88L-53 85L-47 88L-40 92L-32 95L-19 98L-5 100L8 100L8 100L7 100L7 99L-6 98L-19 95zM-94 34L-91 42L-87 50L-83 57L-86 50L-88 43L-89 35L-94 23L-97 10L-98 -3L-100 -3L-100 -4L-100 -5L-100 8L-98 21zM32 64L34 72L37 79L38 85L50 81L61 76L70 69L76 60L81 49L83 38L77 37L69 36L60 35L51 45L42 55zM-85 -34L-79 -32L-71 -30L-62 -27L-54 -37L-45 -47L-34 -56L-37 -65L-39 -74L-40 -81L-51 -77L-62 -73L-71 -67L-77 -57L-82 -46zM-66 42L-58 52L-48 62L-37 70L-27 67L-17 62L-6 56L-10 45L-13 32L-16 20L-29 17L-41 14L-53 11L-59 22L-63 32zM12 -9L25 -7L38 -4L50 -2L56 -13L60 -24L64 -35L55 -45L45 -55L35 -63L25 -59L14 -53L3 -47L6 -35L9 -22zM-7 -100L-7 -100L-8 -99L-8 -96L5 -95L17 -92L30 -88L38 -88L46 -87L53 -84L47 -88L40 -92L32 -95L19 -98L6 -100zM97 5L100 4L100 3L100 3L99 -10L97 -24L93 -37L90 -44L86 -50L82 -56L86 -49L88 -41L88 -32L93 -20L96 -8z', '#1c1e2c', INK, 7); path('M-120-20C-104 66-40 78 6 74S92 40 104-34L130 130H-130z', 'rgba(42,52,104,.26)'); path('M-66-46q18-32 52-40', '', '#fff', 13); g.restore(); dot(0, 0, 100, '', INK, 500 / r); g.restore(); };
  const sky = g.createLinearGradient(0, U, 0, D); sky.addColorStop(0, '#16143f'); sky.addColorStop(1, '#5b357f'); g.fillStyle = sky; g.fillRect(L, U, R - L, D - U); for (let i = 0; i < 40; i++) dot(L + (i * 137.5) % (R - L), U + (i * 61.7) % (200 - U), 1.6 + (i % 3) * 0.6, 'rgba(255,233,176,.55)');
  // (what's stood round it: the leaves, the slices of cucumber. The glass: the grass, the sides curling up, bright along the edge)
  const slice = (x, y, r) => { dot(x, y, r, '#2f7a34', INK, 4); dot(x, y, r * 0.84, '#d6eda6'); dot(x, y, r * 0.46, '#a9d27a'); }, stands = (y, r) => { for (let x = L - r, i = 0; x < R + r; x += r * 2.3, i++) dot(x, y - r * 1.75, r * 1.5, ['#5aa843', '#76bb4c'][i % 2], INK, 4); for (let x = L; x < R + r; x += r * 1.9) slice(x, y, r); };
  const floor = (y) => { stands(y - 36, 34); const E = `M${L} ${y - 170}Q${L + 12} ${y} ${L + 170} ${y}H${R - 170}Q${R - 12} ${y} ${R} ${y - 170}`; path(`M${L} ${U}H${R}V${y}H${L}z`, 'rgba(169,230,255,.16)'); path(`${E}V${D}H${L}z`, '#2f8f3e', INK, 13); path(E, '', '#a6ffd9', 7); path(E, '', '#fff', 2.5); for (let x = L + 190; x < R - 200; x += 90) path(`M${x} ${y + 9}h44l${(x - 300) * 0.12} ${D - y}h-54z`, 'rgba(255,255,255,.09)'); };
  // (a car from behind, as you see your own)
  const rear = (x, y, s, c) => { g.save(); g.translate(x, y); g.scale(s, s); g.globalAlpha = 0.75; g.save(); g.scale(1, 0.24); dot(0, 0, 92, '#ffb224'); g.restore(); g.globalAlpha = 1; for (const w of [-46, 46]) { path(`M${w - 11}-32h22v32h-22z`, '#1a1c33', INK, 5); path('M14-14 24-34 34-14 52-4 34 8 24 28 14 8-4-4z', '#ffb224', INK, 4); path('M-34-14-24-34-14-14 4-4-14 8-24 28-34 8-52-4z', '#ffb224', INK, 4); } path('M-42-62 -30-88H30L42-62z', '#bfe6ff', INK, 5); dot(12, -84, 19, '#3a2417', INK, 5); path('M-54-62H54q8 0 8 10l3 22q0 10-10 10H-55q-10 0-10-10l3-22q0-10 8-10z', c, INK, 5); path('M-50-55H50', '', 'rgba(255,255,255,.55)', 4); dot(-48, -42, 7, '#ff4a34', INK, 3); dot(48, -42, 7, '#ff4a34', INK, 3); path('M-22-50h44v18h-44z', '#fff', INK, 3); path('M-66-24H66', '', INK, 13); path('M-64-24H64', '', '#dfe5f2', 7); g.restore(); };
  if (page === 'goal') { stands(112, 26); path(`M${L} ${U}H${R}V190H${L}z`, 'rgba(169,230,255,.14)'); for (let x = 320 - 60 * 9; x < R; x += 60) if (x > L) path(`M${x} ${U}V152`, '', 'rgba(233,246,255,.35)', 3); path(`M${L} 152H${R}v40H${L}z`, '#dfe4ef', INK, 4); for (let x = 320 - 92 * 6 + 4, i = 0; x < R; x += 92, i++) path(`M${x} 160h84v24h-84z`, ['#c8202c', '#f7a800', '#1b1b24', '#0e54b8', '#ff7eb6'][i % 5], INK, 3); path(`M${L} 192H${R}V${D}H${L}z`, '#2f8f3e', INK, 4); path(`M${L} 152H${R}`, '', '#a6ffd9', 5); path(`M${L} 214H${R}V240H${L}zM${L} 282H${R}V${D}H${L}z`, 'rgba(255,255,255,.07)'); path('M182 214H458', '', '#fff', 3);
    const m = 'M196 193V116q0-12 12-12H432q12 0 12 12V193'; path(m + 'z', '#0c2c58'); path('M196 193 226 180H414L444 193z', '#17639a'); for (let i = 0; i <= 14; i++) path(`M${196 + i * 17.7} 104 ${226 + i * 13.4} 122V180`, '', 'rgba(169,220,255,.65)', 1.6); for (const y of [122, 134, 146, 158, 170]) path(`M196 ${y - 8} 226 ${y}H414L444 ${y - 8}`, '', 'rgba(169,220,255,.65)', 1.6); path(m, '', 'rgba(95,208,255,.35)', 22); path(m, '', INK, 12); path(m, '', '#5fd0ff', 8); path(m, '', '#eafaff', 2.6);
    path('M372 268q34-34 54-46M398 284q30-26 46-34', '', 'rgba(255,255,255,.8)', 6); ball(462, 176, 46); rear(320, 344, 1.05, A); tx('BURY IT', 320, 46, 40, '#ffd45a'); }
  else if (page === 'pad') { path(`M${L} ${U}H${R}V${D}H${L}z`, 'rgba(20,48,40,.72)'); const bt = (x, y, r, c, t, s) => { dot(x, y, r, c, '#f0b440', 5); tx(t, x, y, s); };
    if (device === 'pc') { for (const [t, x, y] of [['W', 150, 130], ['A', 92, 188], ['S', 150, 188], ['D', 208, 188]]) { path(`M${x - 26} ${y - 26}h52v52h-52z`, '#22358a', INK, 4); tx(t, x, y, 24); } tx('DRIVE', 150, 246, 20, '#ffd45a'); for (const [t, x, y, w, c] of [['SPACE', 430, 120, 150, '#d9472b'], ['SHIFT', 430, 200, 150, '#d9982f'], ['Q', 430, 280, 60, '#22358a']]) { path(`M${x - w / 2} ${y - 26}h${w}v52h${-w}z`, c, INK, 4); tx(t, x, y, 22); } tx('JUMP', 560, 120, 20, '#ffd45a'); tx('BOOST', 562, 200, 20, '#ffd45a'); tx('SLIDE', 512, 280, 20, '#ffd45a'); }
    else { dot(140, 230, 70, 'rgba(11,18,56,0.5)', '#f6e7c8', 5); dot(158, 192, 32, '#fff'); path('M140 230 158 192', '', '#ffd45a', 5); tx('DRIVE', 140, 335, 22); bt(526, 280, 58, '#d9472b', 'JUMP', 24); bt(398, 304, 50, '#d9982f', 'BOOST', 18); g.beginPath(); g.arc(398, 304, 60, -T / 4, T * 0.4); g.strokeStyle = '#ffe03c'; g.lineWidth = 9; g.stroke(); bt(540, 156, 42, '#22358a', 'SLIDE', 15); path('M420 262q26-34 58-28', '', '#ffd45a', 6); path('M466 222 484 236 466 250', '', '#ffd45a', 6); tx('SLIDE YOUR THUMB', 392, 196, 15, '#ffd45a'); } }
  else if (page === 'wall') { floor(300); car(R - 62, 196, 0.92, -1.16, B, true); path(`M${R - 330} 316q150 8 214-60`, '', '#fff', 6); for (const [x, y, r] of [[150, 330, 24], [250, 346, 14], [340, 330, 14]]) { g.save(); g.translate(x, y); g.scale(1, 0.4); dot(0, 0, r * 1.7, '#ffd45a', INK, 5); g.restore(); dot(x, y - r * 1.2, r, '#ffe03c', INK, 4); } ball(316, 196, 84); tx('UP THE WALL', 250, 62, 40, '#ffd45a'); }
  else if (page === 'flip') { floor(322); g.globalAlpha = 0.5; car(120, 318, 0.95, 0, A); car(230, 210, 0.95, -0.35, A); g.globalAlpha = 1; car(372, 150, 0.95, 0.5, A, true); path('M150 280Q196 214 214 232', '', '#fff', 5); path('M262 184Q316 118 336 138', '', '#fff', 5); ball(544, 190, 88); tx('JUMP', 118, 256, 24, '#ffd45a'); tx('JUMP AGAIN', 262, 74, 24, '#ffd45a'); tx('BANG', 544, 66, 34, '#ff7a5c'); }
  else { floor(300); car(150, 306, 1.35, 0, A, true); path('M430 178 462 226 520 196 506 256 574 262 520 296 556 346 490 330 462 380 436 330 372 350 404 298 348 270 412 256 396 200z', '#ffd45a', INK, 6); tx('CRUNCH', 462, 280, 32, '#fff'); for (const [x, y, a] of [[330, 180, 0.4], [600, 170, -0.5], [600, 340, 0.9]]) { g.save(); g.translate(x, y); g.rotate(a); path('M-16 0q16-20 32 0-16 20-32 0z', '#58a44a', INK, 4); g.restore(); } tx('BACK IN 3', 462, 100, 28); }
  g.restore();
}
// 5 NIGHTS (js/nights/index.js): pictures of the game itself (tools/nights/cards.mjs), as nothing drawn's half as worrying. card, door, cams, dark
const N5 = {}; function nightsPic(g, W, H, page, again) {
  const q = N5[page] || (N5[page] = { im: new Image(), ok: false, then: [] }); g.fillStyle = '#07080d'; g.fillRect(0, 0, W, H); if (!q.im.src) { q.im.onload = () => { q.ok = true; for (const f of q.then.splice(0)) f(); }; q.im.onerror = () => { delete N5[page]; }; q.im.src = './assets/nights/' + page + '.webp?v=' + (window.GAME_BUILD || ''); }
  if (!q.ok) { const m = g.getTransform(); q.then.push(again || (() => { g.save(); g.setTransform(m); nightsPic(g, W, H, page); g.restore(); })); return; }      // (a game's card has nobody to draw it again: it does it itself when the picture's come)
  const w = q.im.naturalWidth, h = q.im.naturalHeight, s = Math.max(W / w, H / h); g.drawImage(q.im, (W - w * s) / 2, (H - h * s) / 2, w * s, h * s);
}
// RACE A MATE (js/trolley/index.js): three cars down an aisle, the buttons, a tight bend with a slide on, the food. Drawn here, like the rest
function trolleyPic(g, W, H, page, device) {
  const k = Math.min(W / 640, H / 400), T = Math.PI * 2, INK = '#0a0b1f'; g.save(); g.beginPath(); g.rect(0, 0, W, H); g.clip(); g.translate(W / 2 - 320 * k, H / 2 - 200 * k); g.scale(k, k); g.lineJoin = g.lineCap = 'round';
  const L = -(W / k - 640) / 2 - 4, R = 640 - L, U = -(H / k - 400) / 2 - 4, D = 400 - U, path = (d, f, s, w = 4) => { const p = new Path2D(d); if (f) { g.fillStyle = f; g.fill(p); } if (s) { g.strokeStyle = s; g.lineWidth = w; g.stroke(p); } }, dot = (x, y, r, f, s, w = 4) => { g.beginPath(); g.arc(x, y, r, 0, T); if (f) { g.fillStyle = f; g.fill(); } if (s) { g.strokeStyle = s; g.lineWidth = w; g.stroke(); } };
  const tx = (t, x, y, s, c = '#fff') => { g.font = `900 ${s}px "Arial Black", Arial, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.strokeStyle = INK; g.lineWidth = s * 0.24; g.strokeText(t, x, y); g.fillStyle = c; g.fillText(t, x, y); };
  // somebody in their car, side on, going right: what colour it is, their top, their hair, an arm up or not, the boost on (the same car as ROCKET LEAGUE's pages: saladPic)
  const ride = (x, y, s, c, top, hair, arm, tilt = 0, fire = false) => { g.save(); g.translate(x, y); g.rotate(tilt); g.scale(s, s); g.globalAlpha = 0.4; g.beginPath(); g.ellipse(0, 2, 104, 10, 0, 0, T); g.fillStyle = '#06081c'; g.fill(); g.globalAlpha = 1; if (fire) { path('M-96-40-176-34-132-26-184-16-96-10z', '#ffb224', INK, 4); path('M-96-32-142-24-96-16z', '#fff3c0'); }
    path('M-34-56q-4-40 8-50 18-10 34 0 10 14 6 50z', top, INK, 4); dot(-10, -124, 24, '#e5b08e', INK, 4); path('M-35-126q-2-25 25-27 25 0 25 21-13-10-27-9-16 0-23 15z', hair, INK, 3.6); dot(-1, -126, 2.8, INK); dot(9, -126, 2.8, INK); path('M-5-113q7 6 14 0', '', INK, 3.2);
    arm ? (path('M2-92q24-12 30-44', '', INK, 17), path('M2-92q24-12 30-44', '', '#e5b08e', 11)) : (path('M2-88q16 12 30 20', '', INK, 17), path('M2-88q16 12 30 20', '', '#e5b08e', 11)); path('M44-54 24-92', '', INK, 9); path('M44-54 24-92', '', '#bfe6ff', 4);
    path('M-98-18q-6-30 10-38l34-4H42q36 2 52 16 10 8 8 26z', c, INK, 5); path('M-94-36H98', '', 'rgba(255,255,255,.55)', 5); dot(94, -34, 6, '#fff3c0', INK, 3); path('M-102-20H104', '', INK, 11); path('M-100-20H102', '', '#dfe5f2', 5); for (const w of [-58, 60]) { dot(w, -17, 20, '#1a1c33', INK, 4); dot(w, -17, 8, '#c6cff2'); } g.restore(); };
  const shop = (y) => { path(`M${L} ${U}H${R}V${y}H${L}z`, '#e9edf2'); const C = ['#e53935', '#ffb300', '#43a047', '#1e88e5', '#8e24aa', '#f4511e', '#fdd835']; for (let r = 0; r < 3; r++) { const v = y - 48 - r * 58; for (let x = L, i = 0; x < R; x += 20, i++) { const h = 24 + (i * 7 + r * 5) % 14; path(`M${x + 2} ${v - h}h15v${h}h-15z`, C[(i * 3 + r) % 7]); path(`M${x + 2} ${v - h * 0.6}h15v${h * 0.26}h-15z`, 'rgba(255,255,255,.75)'); } path(`M${L} ${v}H${R}v9H${L}z`, '#0050aa'); } path(`M${L} ${y - 196}H${R}V${U}H${L}z`, '#0050aa'); path(`M${L} ${y - 196}H${R}`, '', '#ffd400', 6); path(`M${L} ${y - 26}H${R}V${D}H${L}z`, '#b9b6ae'); for (let x = L - 200; x < R + 200; x += 74) path(`M${320 + (x - 320) * 0.8} ${y - 26}L${320 + (x - 320) * 1.7} ${D}`, '', 'rgba(60,60,70,.16)', 3); path(`M${L} ${y + 26}H${R}`, '', 'rgba(60,60,70,.16)', 3); };
  const pepper = (x, y, s) => { g.save(); g.translate(x, y); g.scale(s, s); path('M-24-12Q-30-28-14-26-2-32 10-26 28-28 26-6 24 24 8 28-2 24-12 28-26 20-24-12z', '#d8262b', INK, 4); path('M0-26q-2-14 8-18', '', INK, 9); path('M0-26q-2-14 8-18', '', '#3f9a3a', 5); path('M-14-12q-2 12 2 22', '', 'rgba(255,255,255,.7)', 4); g.restore(); }, bottle = (x, y, s) => { g.save(); g.translate(x, y); g.scale(s, s); path('M-6-34h12l6 14v44q0 6-6 6H-6q-6 0-6-6v-44z', '#c81e1e', INK, 4); path('M-4-46h8l2 12H-6z', '#fff', INK, 4); path('M-12-6h24v18h-24z', '#fff3d6'); g.restore(); }, orange = (x, y, s) => { g.save(); g.translate(x, y); g.scale(s, s); dot(0, 0, 26, '#ff8a1c', INK, 4); path('M0-22q10-12 20-8-6 12-20 8z', '#3f9a3a', INK, 3); path('M-14-8q2-6 8-9', '', 'rgba(255,255,255,.8)', 4); g.restore(); }, can = (x, y, s, c, t) => { g.save(); g.translate(x, y); g.scale(s, s); path('M-15-28h30l3 6v44l-3 6h-30l-3-6v-44z', c, INK, 4); path('M-15-28h30l3 6h-36z', '#cfd6ea', INK, 3); path('M-18-4h36v14h-36z', t); g.restore(); }, stick = (x, y, s) => { g.save(); g.translate(x, y); g.rotate(-0.5); g.scale(s, s); path('M-54 0q0-15 20-15h70q18 0 18 14t-18 15h-70q-20 0-20-14z', '#d99a4a', INK, 4); for (const q of [-32, -10, 12, 34]) path(`M${q}-9l9 17`, '', '#f6d59a', 5); g.restore(); }, sprout = (x, y, s) => { g.save(); g.translate(x, y); g.scale(s, s); for (const [a, b] of [[-15, 8], [15, 8], [0, -13]]) { dot(a, b, 16, '#6fb03a', INK, 4); path(`M${a - 8} ${b + 4}q8-14 16 0`, '', '#c8e59a', 3); } g.restore(); }, ring = (x, y, s) => { g.save(); g.translate(x, y); g.scale(s, s); dot(0, 0, 28, '#e0a35a', INK, 4); dot(0, -2, 24, '#ff8fb6'); dot(0, 0, 9, '#23305f', INK, 4); for (const [a, b, c] of [[-14, -10, '#fff'], [12, -14, '#ffe03c'], [17, 6, '#7fd0ff'], [-15, 10, '#ffe03c'], [2, 17, '#fff']]) path(`M${a} ${b}l5 3`, '', c, 4); g.restore(); };
  if (page === 'race') { shop(228); ride(130, 268, 0.72, '#2f7bff', '#f4f4f0', '#3a2412', false); ride(520, 262, 0.68, '#35b24a', '#23262f', '#d7a24a', true); ride(330, 384, 1.12, '#ffc400', '#5d6470', '#1c1410', true, -0.06); pepper(76, 352, 0.9); orange(566, 356, 0.8); tx('THREE LAPS', 320, U + 30, 30, '#ffd45a'); }
  else if (page === 'pad') { path(`M${L} ${U}H${R}V${D}H${L}z`, 'rgba(18,30,78,.8)'); const bt = (x, y, r, c, t, s) => { dot(x, y, r, c, '#f0b440', 5); if (t) tx(t, x, y, s); };
    if (device === 'pc') { for (const [t, x, y] of [['W', 150, 130], ['A', 92, 188], ['S', 150, 188], ['D', 208, 188]]) { path(`M${x - 26} ${y - 26}h52v52h-52z`, '#22358a', INK, 4); tx(t, x, y, 24); } tx('GO AND STEER', 150, 246, 19, '#ffd45a'); for (const [t, w, x, y, s] of [['SHIFT', 'BOOST', 440, 84, 66], ['Q', 'SLIDE', 440, 168, 30], ['SPACE', 'THROW YOUR FOOD', 440, 252, 90], ['C', 'OVER THE BONNET', 440, 336, 30]]) { path(`M${x - s} ${y - 24}h${s * 2}v48h${-s * 2}z`, '#22358a', INK, 4); tx(t, x, y, 20); tx(w, x, y + 42, 15, '#ffd45a'); } }
    else { dot(140, 230, 70, 'rgba(11,18,56,0.5)', '#f6e7c8', 5); dot(160, 190, 32, '#fff'); path('M140 230 160 190', '', '#ffd45a', 5); tx('PUSH TO GO', 140, 335, 22); tx('LET GO TO STOP', 140, 364, 15, '#ffd45a'); bt(536, 292, 66, '#d83a26', 'BOOST', 24); g.beginPath(); g.arc(536, 292, 58, -Math.PI / 2, 1.7); g.strokeStyle = '#ffd45a'; g.lineWidth = 8; g.stroke(); bt(394, 316, 50, '#e8a11c', '', 0); ring(394, 310, 1); tx('FOOD', 394, 378, 17, '#ffd45a'); bt(548, 160, 46, '#22358a', 'SLIDE', 18); bt(440, 190, 36, '#22358a', 'VIEW', 14); } }
  else if (page === 'slide') { path(`M${L} ${U}H${R}V${D}H${L}z`, '#3a3e4c'); g.save(); path(`M-60 340H300Q470 340 470 180V${U - 20}`, '', '#d8262b', 176); g.setLineDash([46, 46]); path(`M-60 340H300Q470 340 470 180V${U - 20}`, '', '#f4f1ea', 176); g.setLineDash([]); path(`M-60 340H300Q470 340 470 180V${U - 20}`, '', '#4b5062', 150); path('M30 356H290Q440 356 452 214', '', 'rgba(255,224,60,.95)', 9); path('M432 226 453 204 470 230', '', 'rgba(255,224,60,.95)', 9); g.restore();
    g.save(); g.translate(366, 312); g.rotate(-0.95); g.scale(1.15, 1.15); for (const [x, y] of [[-34, -33], [-34, 33], [34, -33], [34, 33]]) path(`M${x - 13} ${y - 7}h26v14h-26z`, '#1a1c33', INK, 4); path('M-58-22q0-9 10-9H40q24 4 24 31T40 31H-48q-10 0-10-9z', '#ffc400', INK, 5); path('M-34-20H14v40H-34z', '#3a2417', INK, 4); path('M14-22q12 4 12 22T14 22z', '#bfe6ff', INK, 4); dot(-10, 0, 14, '#1c1410', INK, 3); path('M58-22v10M58 12v10', '', '#fff3c0', 6); g.restore(); for (const [x, y, r] of [[300, 372, 13], [272, 366, 9], [322, 388, 8]]) dot(x, y, r, 'rgba(255,255,255,.55)'); tx('HOLD', 214, 312, 26); tx('FILLS THE', 556, 150, 19, '#ffd45a'); tx('BOOST', 556, 176, 24, '#ffd45a'); path('M470 120V40M446 66 470 38 494 66', '', '#ffb224', 14); }
  else { path(`M${L} ${U}H${R}V${D}H${L}z`, 'rgba(18,30,78,.8)'); const N = [[pepper, 'BURST'], [bottle, 'SPILL'], [orange, 'BOWL'], [(x, y, s) => can(x, y, s, '#1c3f94', '#e8302a'), 'SOAK'], [stick, 'POKE'], [sprout, 'SLIP'], [ring, 'SAVED'], [(x, y, s) => can(x, y, s, '#14161c', '#5fe04a'), 'STEAM ON']]; N.forEach(([f, t], i) => { const x = 86 + (i % 4) * 156, y = 112 + (i >> 2) * 176; dot(x, y, 58, 'rgba(255,255,255,.10)', '#f0b440', 4); f(x, y, 1.15); tx(t, x, y + 78, 18, '#ffd45a'); }); }
  g.restore();
}
function bossPic(g, W, H, page) {
  const fy = H * 0.8;
  const sky = (c1, c2) => { const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, c1); gr.addColorStop(0.7, c2); gr.addColorStop(0.7, '#3d4048'); gr.addColorStop(1, '#25272d'); g.save(); rr(g, 0, 0, W, H, 22); g.clip(); g.fillStyle = gr; g.fillRect(0, 0, W, H);
    g.strokeStyle = 'rgba(255,255,255,0.5)'; g.lineWidth = 3; g.setLineDash([22, 16]); g.beginPath(); g.moveTo(0, H * 0.86); g.lineTo(W, H * 0.86); g.stroke(); g.setLineDash([]); g.restore(); };
  const bar = (k) => { g.fillStyle = 'rgba(0,0,0,0.7)'; rr(g, 60, 16, W - 120, 26, 13); g.fill(); g.fillStyle = '#ff3b3b'; rr(g, 64, 20, (W - 128) * k, 18, 9); g.fill(); g.fillStyle = '#fff'; g.font = `900 13px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('👹 BOSS HEALTH', W / 2, 30); };
  if (page === 'intro') {
    sky('#ff8a3d', '#7a2a5a'); bar(1);
    shadow(g, W / 2, fy + 10, 90); emoji(g, '👹', W / 2, H * 0.5, 150);
    for (const x of [90, W - 90]) { shadow(g, x, fy + 12, 22); emoji(g, '🧍', x, fy - 18, 50); }
    label(g, 'A GIANT ONE OF THE LADS', W / 2, H * 0.86, { size: 15, border: '#ffd400' });
    for (const [x, y] of [[150, 90], [W - 150, 110], [120, 170]]) emoji(g, '💨', x, y, 28);
    return;
  }
  if (page === 'food') {
    sky('#3d8bff', '#28407a'); bar(0.62);
    shadow(g, 470, fy + 8, 70); emoji(g, '👹', 470, H * 0.52, 120);
    shadow(g, 110, fy + 12, 22); emoji(g, '🧍', 110, fy - 18, 54);
    g.strokeStyle = 'rgba(255,240,120,0.9)'; g.lineWidth = 4; g.setLineDash([10, 8]); g.beginPath(); g.moveTo(140, fy - 50); g.quadraticCurveTo(280, 40, 420, H * 0.45); g.stroke(); g.setLineDash([]);
    emoji(g, '🍔', 280, 110, 40); emoji(g, '💥', 425, H * 0.42, 40);
    label(g, '-DAMAGE!', 520, H * 0.3, { size: 15, border: '#ff3b3b' }); label(g, '🎯 THROW FOOD AT THEM', 190, H * 0.62, { size: 14, border: '#39ff14' });
    return;
  }
  if (page === 'floor') {
    sky('#5a5f6a', '#3a3e48');
    const ring = (x, y, r, col) => { g.fillStyle = col; g.beginPath(); g.ellipse(x, y, r, r * 0.32, 0, 0, 7); g.fill(); };
    ring(150, fy, 95, 'rgba(255,40,40,0.55)'); label(g, '🔴 SLAM: GET OUT', 150, fy - 52, { size: 13, border: '#ff3b3b' });
    ring(W / 2 + 40, fy, 90, 'rgba(255,40,40,0.55)'); ring(W / 2 + 40, fy, 34, 'rgba(57,255,20,0.75)'); label(g, '🟢 GET IN CLOSE', W / 2 + 40, fy - 52, { size: 13, border: '#39ff14' });
    g.fillStyle = 'rgba(255,40,40,0.45)'; g.beginPath(); g.moveTo(W - 120, H * 0.62); g.lineTo(W - 60, H * 0.62); g.lineTo(W - 30, H); g.lineTo(W - 150, H); g.closePath(); g.fill();
    label(g, '🔴 CHARGE: SIDE-STEP', W - 95, H * 0.55, { size: 13, border: '#ff3b3b' });
    emoji(g, '👹', W / 2, H * 0.3, 70); emoji(g, '⚠️', 70, 40, 34); emoji(g, '⚠️', W - 70, 40, 34);
    return;
  }
  if (page === 'hearts') {
    sky('#7a3bd6', '#3d2470');
    for (let i = 0; i < 5; i++) emoji(g, i < 3 ? '❤️' : '🖤', W / 2 - 120 + i * 60, 70, 44);
    label(g, 'FIVE HEARTS', W / 2, 120, { size: 15, border: '#ff4fa3' });
    shadow(g, 170, fy + 12, 24); emoji(g, '🧍', 170, fy - 18, 54); emoji(g, '🍕', 215, fy - 40, 34); label(g, '😋 FINISH FOOD: +❤️', 190, fy - 90, { size: 13, border: '#39ff14' });
    g.fillStyle = 'rgba(10,14,40,0.9)'; rr(g, W - 250, H * 0.5, 210, 110, 14); g.fill(); g.strokeStyle = '#ffd400'; g.lineWidth = 3; g.stroke();
    g.fillStyle = '#ffd400'; g.font = `900 16px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('3 PHASES', W - 145, H * 0.5 + 24);
    for (let i = 0; i < 3; i++) { g.fillStyle = ['#39ff14', '#ffd400', '#ff3b3b'][i]; rr(g, W - 230 + i * 64, H * 0.5 + 50, 56, 40, 10); g.fill(); g.fillStyle = '#111'; g.font = `900 18px ${FONT}`; g.fillText(String(i + 1), W - 202 + i * 64, H * 0.5 + 71); }
    return;
  }
}

// ---------------------------------------------------------------- SEARCH AND DESTROY (snd.js)
function sdSite(g, x, y, r, L) {      // a bomb site painted on the floor, from above at an angle
  g.save(); g.translate(x, y); g.scale(1, 0.42); for (let i = 0; i < 24; i++) { g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, r, i / 24 * Math.PI * 2, (i + 1) / 24 * Math.PI * 2); g.closePath(); g.fillStyle = i % 2 ? '#111' : '#ffd400'; g.fill(); }
  g.beginPath(); g.arc(0, 0, r * 0.86, 0, 7); g.fillStyle = 'rgba(200,20,20,0.75)'; g.fill(); g.restore();
  g.fillStyle = '#fff'; g.font = `900 ${Math.round(r * 0.5)}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(L, x, y + 2);
}
function sdBomb(g, x, y, k = 1, t = 0) {      // THE BOMB: a round black cartoon bomb, a shine, a curly fuse with a spark, a timer strapped on
  g.save(); g.translate(x, y); g.scale(k, k);
  g.fillStyle = '#5a5e66'; rr(g, -9, -42, 18, 12, 3); g.fill(); g.strokeStyle = '#c8a46a'; g.lineWidth = 3.5; g.lineCap = 'round'; g.beginPath(); g.moveTo(0, -42); g.bezierCurveTo(4, -56, 20, -50, 18, -62); g.stroke();
  const sp = 1 + Math.sin(t * 18) * 0.25; g.fillStyle = '#ffc400'; g.beginPath(); g.arc(18, -63, 5 * sp, 0, 7); g.fill(); g.fillStyle = '#fff6c0'; g.beginPath(); g.arc(18, -63, 2.4 * sp, 0, 7); g.fill();
  g.fillStyle = '#1b1c20'; g.beginPath(); g.arc(0, 0, 34, 0, 7); g.fill(); g.strokeStyle = '#0c0c0e'; g.lineWidth = 2.5; g.stroke();
  g.fillStyle = 'rgba(255,255,255,0.35)'; g.beginPath(); g.ellipse(-14, -16, 8, 5, -0.7, 0, 7); g.fill();
  g.fillStyle = '#2c2e34'; g.fillRect(-34, -3, 68, 6);
  g.fillStyle = '#141414'; rr(g, -24, -10, 48, 22, 4); g.fill(); g.fillStyle = '#1a0000'; rr(g, -20, -7, 40, 14, 3); g.fill(); g.fillStyle = '#ff2020'; g.font = `900 11px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('0:40', 0, 0);
  g.fillStyle = '#ff3030'; g.beginPath(); g.arc(20, -13, 3, 0, 7); g.fill();
  g.restore();
}
// a real-looking gun, side on, in gunmetal and black: long guns get a stock, pistols don't
function sdGunReal(g, x, y, w, kd) { const k = w / 200, long = !/PISTOL|BURST|REVOLVER/.test(kd); g.save(); g.translate(x - w / 2, y - 22 * k); g.scale(k, k);
  g.fillStyle = '#34373c'; rr(g, long ? 50 : 70, 10, long ? 90 : 100, 24, 4); g.fill(); g.fillStyle = '#26282c'; rr(g, long ? 0 : 20, 16, long ? 60 : 56, 9, 3); g.fill();
  g.fillStyle = '#1b1c1f'; rr(g, long ? 120 : 140, 28, 18, 34, 4); g.fill(); if (long) { rr(g, 140, 12, 58, 18, 4); g.fill(); rr(g, 92, 32, 16, 30, 3); g.fill(); } g.restore(); }
// GUN GAME (gungame.js): the ping pong bat (r: its blade), and its two pages
function ggBat(g, x, y, r, a = 0) {
  g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = '#b98a52'; rr(g, -r * 0.2, r * 0.7, r * 0.4, r * 1.05, r * 0.12); g.fill(); g.strokeStyle = '#1a1416'; g.lineWidth = Math.max(1, r * 0.09); g.stroke();
  g.fillStyle = '#d8402a'; g.beginPath(); g.ellipse(0, 0, r * 0.92, r, 0, 0, 7); g.fill(); g.stroke(); g.fillStyle = '#b98a52'; g.beginPath(); g.moveTo(-r * 0.62, r * 0.74); g.quadraticCurveTo(0, r * 0.4, r * 0.62, r * 0.74); g.quadraticCurveTo(0, r * 1.22, -r * 0.62, r * 0.74); g.fill(); g.stroke();
  g.strokeStyle = 'rgba(255,255,255,0.4)'; g.lineWidth = r * 0.12; g.lineCap = 'round'; g.beginPath(); g.arc(0, 0, r * 0.66, 3.6, 4.5); g.stroke(); g.restore();
}
function gunGamePic(g, W, H, page, device) {
  if (page === 'ladder') {      // the guns in the order you get them, up the stairs, the bat at the top
    bg(g, W, H, '#22358a', '#0b1236'); const A = ['RIFLE', 'SMG', 'MINIGUN', 'SHOTGUN', 'LAUNCHER', 'PISTOL', 'SNIPER'], n = A.length, sw = W / (n + 1.35);
    for (let i = 0; i <= n; i++) { const x = 10 + i * sw, w = i === n ? W - x - 10 : sw - 6, y = H - 58 - i * 27; g.fillStyle = i < 3 ? '#f0b440' : i === 3 ? '#fff3d6' : 'rgba(255,255,255,0.13)'; rr(g, x, y, w, H - 14 - y, 8); g.fill(); g.fillStyle = i <= 3 ? '#1b1433' : 'rgba(255,255,255,0.6)'; g.font = `900 17px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(i === n ? '14' : String(i < 4 ? i + 1 : i * 2), x + w / 2, H - 32);
      if (i < n) { g.fillStyle = 'rgba(255,243,214,0.92)'; g.beginPath(); g.ellipse(x + w / 2, y - 17, w * 0.52, 15, 0, 0, 7); g.fill(); sdGunReal(g, x + w / 2, y - 15, sw * 0.9, A[i]); } else ggBat(g, x + w / 2, y - 44, 26, 0.3); }
    label(g, 'EVERY KILL: UP ONE', W * 0.3, 40, { size: 20, border: '#f0b440' }); label(g, 'LAST GUN', W - 74, 34, { size: 13, border: '#ff5a3d' }); return;
  }
  // 'bat': right up close, the bat round, and a gun dropped
  floorScene(g, W, H, '#3a2a14', '#24180a'); const fy = H * 0.9, a = fig(g, W * 0.36, fy, H * 0.68, { shirt: '#2e7d32', hair: '#c8a050', ra: 2.0, la: 0.35, dir: 1, mouth: 'open' }), hx = a && a.r ? a.r[0] : W * 0.46, hy = a && a.r ? a.r[1] : H * 0.4;
  g.save(); g.translate(W * 0.63, fy); g.rotate(0.16); g.translate(-W * 0.63, -fy); fig(g, W * 0.63, fy, H * 0.68, { shirt: '#ff9800', hair: '#1a1a1a', ra: 2.5, la: 2.5, dir: -1, mouth: 'open' }); g.restore();
  ggBat(g, hx + 16, hy - 26, 27, 0.5); g.strokeStyle = '#ffd400'; g.lineWidth = 5; g.lineCap = 'round'; for (let i = 0; i < 6; i++) { const q = -1.5 + i * 0.5, x = hx + 40, y = hy - 32; g.beginPath(); g.moveTo(x + Math.cos(q) * 16, y + Math.sin(q) * 16); g.lineTo(x + Math.cos(q) * 32, y + Math.sin(q) * 32); g.stroke(); }
  g.save(); g.translate(W * 0.86, H * 0.62); g.rotate(0.5); sdGunReal(g, 0, 0, 96, 'RIFLE'); g.restore(); label(g, 'DROPS A GUN', W * 0.84, H * 0.78, { size: 14, border: '#ff5a3d' }); label(g, device === 'pc' ? 'E: BAT' : device === 'vr' ? 'B: BAT' : 'TAP BAT', W * 0.17, 38, { size: 18, border: '#f0b440' });
}
function searchDestroy(g, W, H, page, device) {
  const fy = H * 0.74, pc = device === 'pc', vr = device === 'vr';
  const gun = (id, x, y, w, kd) => sdGunReal(g, x, y, w, kd);
  if (page === 'intro') {
    floorScene(g, W, H, '#5a2a14', '#3a1a0c');
    sdSite(g, W * 0.3, fy + 10, 70, 'A'); sdSite(g, W * 0.72, fy + 10, 70, 'B'); sdBomb(g, W * 0.3, fy - 4, 0.75);
    label(g, '🟥 RED TEAM', W * 0.22, 34, { size: 16, border: '#ff5a3d' }); label(g, 'v', W / 2, 34, { size: 16, border: '#fff' }); label(g, '🟦 BLUE TEAM', W * 0.78, 34, { size: 16, border: '#3da5ff' });
    label(g, '💣 PLANT IT', W * 0.3, H * 0.4, { size: 15, border: '#ff9f1c' }); label(g, '🔧 OR DEFUSE IT', W * 0.72, H * 0.4, { size: 15, border: '#39ff14' });
    emoji(g, '🧍', W * 0.12, fy - 20, 52); emoji(g, '🧍', W * 0.9, fy - 20, 52); return;
  }
  if (page === 'guns') {      // THE SHOP: your dinner money, a primary and a sidearm
    bg(g, W, H, '#2a1458', '#0c0818'); const P = [['cheese', '🧀', '£1,200', 'SMG'], ['beans', '🫘', '£1,100', 'SHOTGUN'], ['monstor', '🥫', '£2,500', 'RIFLE'], ['baguette', '🥖', '£2,300', 'RIFLE'], ['sausage', '🌭', '£4,000', 'SNIPER'], ['gravy', '🍗', '£4,500', 'LMG']];
    P.forEach(([id, ic, pr, kd], i) => { const cx = W * (0.18 + (i % 3) * 0.32), cy = 104 + Math.floor(i / 3) * 96, own = i === 2, no = i >= 4; g.globalAlpha = no ? 0.5 : 1;
      g.fillStyle = own ? 'rgba(57,255,20,0.22)' : 'rgba(255,255,255,0.08)'; rr(g, cx - 92, cy - 42, 184, 86, 14); g.fill(); g.lineWidth = 3; g.strokeStyle = own ? '#39ff14' : 'rgba(255,255,255,0.3)'; g.stroke();
      gun(id, cx, cy - 8, 130, kd); g.fillStyle = no ? '#ff6b6b' : '#39ff14'; g.font = `900 16px ${FONT}`; g.textAlign = 'right'; g.textBaseline = 'middle'; g.fillText(own ? 'YOURS' : pr, cx + 82, cy + 28); g.globalAlpha = 1; });
    ['🔫', '🔫', '🔫'].forEach((e, i) => { const x = W * (0.3 + i * 0.2); g.fillStyle = 'rgba(255,255,255,0.08)'; rr(g, x - 52, 262, 104, 52, 12); g.fill(); emoji(g, e, x - 22, 288, 26); g.fillStyle = '#39ff14'; g.font = `900 14px ${FONT}`; g.textAlign = 'left'; g.fillText(['FREE', '£400', '£700'][i], x - 4, 289); });
    label(g, '🛒 THE SHOP · 💷 £2,000', W / 2, 26, { size: 17, border: '#39ff14' }); return;
  }
  if (page === 'arsenal') {      // the twelve guns
    bg(g, W, H, '#14202e', '#0a0f18'); const A = [['ketchup', '🍅', 'PISTOL'], ['brown', '🟫', 'BURST'], ['mustard', '🌭', 'REVOLVER'], ['cheese', '🧀', 'SMG'], ['beans', '🫘', 'SHOTGUN'], ['monstor', '🥫', 'RIFLE'], ['baguette', '🥖', 'MARKSMAN'], ['sausage', '🌭', 'SNIPER'], ['gravy', '🍗', 'GATLING'], ['flamer', '🌶️', 'FLAMER'], ['scotch', '🥚', 'LAUNCHER'], ['xbow', '🍟', 'CROSSBOW']];
    A.forEach(([id, ic, kd], i) => { const cx = W * (0.135 + (i % 4) * 0.243), cy = 84 + Math.floor(i / 4) * 90, bw = W * 0.23; g.fillStyle = 'rgba(255,255,255,0.07)'; rr(g, cx - bw / 2, cy - 38, bw, 80, 12); g.fill();
      sdGunReal(g, cx, cy - 6, bw * 0.8, kd); g.fillStyle = '#ffd400'; g.font = `900 13px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(kd, cx, cy + 30); });
    label(g, '🔫 TWELVE GUNS · 🎯 HEADS HURT MOST · 🪟 WINDOWS SMASH', W / 2, 22, { size: 13 }); return;
  }
  if (page === 'shoot') {
    floorScene(g, W, H, '#24318f', '#121a52'); emoji(g, '🧍', W * 0.7, fy - 26, 64); g.strokeStyle = '#fff'; g.lineWidth = 3; for (const [dx, dy] of [[0, -1], [0, 1], [-1, 0], [1, 0]]) { g.beginPath(); g.moveTo(W * 0.7 + dx * 8, fy - 40 + dy * 8); g.lineTo(W * 0.7 + dx * 18, fy - 40 + dy * 18); g.stroke(); }
    g.strokeStyle = '#ffd84a'; g.lineWidth = 4; g.beginPath(); g.moveTo(W * 0.2, H * 0.66); g.lineTo(W * 0.68, fy - 38); g.stroke(); gun('cheese', W * 0.2, H * 0.72, 190, 'SMG');
    label(g, '🎯 HEADSHOT ×2', W * 0.7, H * 0.2, { size: 15, border: '#ffd400' }); label(g, vr ? '🔫 TRIGGER' : pc ? '🖱️ CLICK / F' : '🔥 FIRE', W * 0.2, H * 0.2, { size: 16, border: '#ff5a3d' });
    label(g, vr ? '🔄 A · FLICK DOWN' : pc ? '🔄 R' : '🔄 RELOAD', W * 0.2, H * 0.36, { size: 15, border: '#2a6df4' }); label(g, vr ? '🎯 GUN UP TO YOUR EYE' : pc ? '🎯 RIGHT-CLICK TO AIM' : '🎯 AIM', W * 0.2, H * 0.52, { size: 14, border: '#ffd400' }); label(g, vr ? '🔁 X SWAPS' : pc ? '🔁 Q SWAPS' : '🔁 SWAP', W * 0.86, H * 0.52, { size: 14, border: '#6d4c41' }); label(g, '❤ 100', W * 0.86, H * 0.36, { size: 15, border: '#39ff14' }); return;
  }
  if (page === 'bomb') {
    floorScene(g, W, H, '#3a2a14', '#24180a'); sdSite(g, W / 2, fy + 12, 110, 'B'); sdBomb(g, W / 2, fy - 8, 1.1);
    g.strokeStyle = '#39ff14'; g.lineWidth = 8; g.beginPath(); g.arc(W * 0.82, H * 0.32, 34, -Math.PI / 2, Math.PI * 0.9); g.stroke(); emoji(g, '🔧', W * 0.82, H * 0.32, 30);
    label(g, '💣 HOLD PLANT · 3s', W * 0.2, H * 0.22, { size: 15, border: '#ff9f1c' }); label(g, '🔧 HOLD DEFUSE · 6s', W * 0.82, H * 0.56, { size: 15, border: '#39ff14' }); label(g, '⏱ 40s · BEEP BEEP BEEP', W * 0.2, H * 0.38, { size: 14, border: '#ff3b3b' }); return;
  }
  if (page === 'picks') {
    floorScene(g, W, H, '#1e4ea8', '#122a66'); const items = [['📦', '#ffd400', 'FULL AMMO'], ['🩹', '#39ff14', '+50 ❤']];
    items.forEach(([e, c, t], i) => { const x = W * (0.3 + i * 0.4); g.strokeStyle = c; g.lineWidth = 5; g.beginPath(); g.ellipse(x, fy + 22, 36, 10, 0, 0, 7); g.stroke(); emoji(g, e, x, fy - 14 + Math.sin(i) * 6, 50); label(g, t, x, fy - 62, { size: 13, border: c }); });
    label(g, '🚶 WALK OVER ONE TO GRAB IT', W / 2, 30, { size: 16 }); return;
  }
  // rounds: the score, the sides swapping at half time
  bg(g, W, H, '#14202e', '#0a0f18'); g.fillStyle = '#ff5a3d'; rr(g, W / 2 - 160, 60, 110, 70, 14); g.fill(); g.fillStyle = '#3da5ff'; rr(g, W / 2 + 50, 60, 110, 70, 14); g.fill();
  g.fillStyle = '#fff'; g.font = `900 44px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('3', W / 2 - 105, 97); g.fillText('2', W / 2 + 105, 97); g.font = `900 26px ${FONT}`; g.fillText('–', W / 2, 97);
  emoji(g, '🟥', W / 2 - 105, 40, 30); emoji(g, '🟦', W / 2 + 105, 40, 30); arrow(g, W * 0.3, H * 0.68, W * 0.7, H * 0.68, '#ffd400'); arrow(g, W * 0.7, H * 0.82, W * 0.3, H * 0.82, '#ffd400');
  label(g, '🔁 HALF TIME: SIDES SWAP', W / 2, H * 0.56, { size: 15 }); label(g, '🏆 FIRST TO 4', W / 2, H * 0.94, { size: 15, border: '#39ff14' });
}

// ---------------------------------------------------------------- THE GAME PICKER'S PICTURES: a little scene for every game and every place
// (drawn in a 320-wide space scaled to the canvas. o.t: seconds, for the idle motion; o.p: 0..1 through a tap's burst and
// o.k its strength (0 when not tapped); o.sel: picked (a spotlight and sparkles); o.v: the variant (Run the Pub's night,
// the eat-off's players...). Shapes, not emoji: an iPhone leaves big emoji out of a canvas, and these are real scenes)
const SK = ['#f1c7a0', '#e0ac85', '#c98e64', '#8d5a3b'];
const wob = (t, f = 1, a = 1) => Math.sin(t * f) * a;
function fig(g, x, y, h, o = {}) {      // a person, standing, feet at (x, y), h tall. Returns where the hands are
  flog('fig', [x, y, h, o.walk, o.la, o.ra, o.step, o.mouth]);
  { const who = inkWho(o.fat && o.shirt === '#034694' ? 'ronnie' : 'f:' + o.shirt + '|' + o.hair);
    if (who) { const I = window.InkFolk, ppm = h / 1.75, la = o.la ?? 0.25, ra = o.ra ?? 0.25;
      if (o.walk != null) { const d = o.walk / (2 * Math.PI) * h * 0.6, up = la > 1 || ra > 1;
        const r = I.walk(g, who, x, y, ppm, { dir: o.dir || 1, ph: d / I.cycleLen(who, ppm), mouth: o.mouth, arms: up ? [[0.95, 1.45], [0.35, 0.3]] : null });
        if (r) return { l: r.f, r: r.n }; }
      else { const r = I.stand(g, who, x, y, ppm, { la, ra, le: o.le ?? (la > 1.2 ? -0.3 : 0.1), re: o.re ?? (ra > 1.2 ? -0.3 : 0.1), mouth: o.mouth, bob: o.step ? -Math.abs(o.step) * h * 0.02 : 0, vest: o.vest, apron: o.apron }); if (r) return r; } } }
  const { shirt = '#2a6df4', legs = '#2b2f3a', skin = SK[0], hair = '#4a2e1a', fat = 0, mouth = 'smile', dir = 0, style = 'short', shoes = '#151515', back = false, brows = 0, step = 0, apron = null, vest = null, eyes = 1, walk = null } = o;
  let { la = 0.25, ra = 0.25 } = o;
  // walking (walk: the stride's phase, in radians, one step each pi): the two legs swing forward and back in turn (the one
  // coming through lifts its foot and bends its knee), the hanging arms swing the other way, the body bobs up at mid-stride
  const W = walk != null, wd = dir || 1, ws = W ? Math.sin(walk) : 0, bob = W ? h * 0.03 * (1 - Math.abs(ws)) : 0;
  if (W) { if (la < 1) la += wd * ws * 0.5; if (ra < 1) ra += wd * ws * 0.5; }
  const bw = h * (0.26 + fat * 0.3), hr = h * 0.12, hy = y - h * 0.86 - bob, sy = y - h * 0.68 - bob, hip = y - h * 0.4 - bob, L = h * 0.32;
  g.save(); g.lineCap = 'round'; g.lineJoin = 'round';
  // hair that hangs down behind (long)
  if (style === 'long') { g.fillStyle = hair; g.beginPath(); g.ellipse(x, hy + hr * 0.6, hr * 1.2, hr * 1.7, 0, 0, 7); g.fill(); }
  // legs and shoes
  if (W) {      // (side on: the far leg first, a shade darker, then the near one)
    for (const i of [1, 0]) { const p = walk + i * Math.PI, f = Math.sin(p), up = Math.max(0, Math.cos(p)) * h * 0.07, hx = x + (i ? 0.08 : -0.08) * bw * wd;
      const fxx = hx + wd * f * h * 0.15, fy = y - h * 0.04 - up, kx = (hx + fxx) / 2 + wd * up * 1.1, ky = (hip + fy) / 2;
      g.strokeStyle = legs; g.lineWidth = h * (0.1 + fat * 0.04); g.beginPath(); g.moveTo(hx, hip); g.lineTo(kx, ky); g.lineTo(fxx, fy); g.stroke();
      g.fillStyle = shoes; g.beginPath(); g.ellipse(fxx + wd * h * 0.03, fy + h * 0.015, h * 0.07, h * 0.035, -wd * up / h * 2, 0, 7); g.fill();
      if (i) { g.fillStyle = 'rgba(0,0,0,0.22)'; g.beginPath(); g.arc(fxx + wd * h * 0.03, fy + h * 0.015, h * 0.04, 0, 7); g.fill(); g.strokeStyle = 'rgba(0,0,0,0.22)'; g.beginPath(); g.moveTo(hx, hip); g.lineTo(kx, ky); g.lineTo(fxx, fy); g.stroke(); } }
  } else {
    const fx = [x - bw * 0.22 + step * h * 0.13, x + bw * 0.22 - step * h * 0.13];
    g.strokeStyle = legs; g.lineWidth = h * (0.1 + fat * 0.04); g.beginPath(); g.moveTo(x - bw * 0.22, hip); g.lineTo(fx[0], y - h * 0.04); g.moveTo(x + bw * 0.22, hip); g.lineTo(fx[1], y - h * 0.04); g.stroke();
    g.fillStyle = shoes; for (const f of fx) { g.beginPath(); g.ellipse(f + (dir || 0) * h * 0.03, y - h * 0.025, h * 0.07, h * 0.035, 0, 0, 7); g.fill(); }
  }
  // body (and the belly)
  g.fillStyle = shirt; rr(g, x - bw / 2, sy, bw, hip - sy + h * 0.06, bw * 0.3); g.fill();
  if (fat) { g.beginPath(); g.ellipse(x + dir * h * 0.03, hip - h * 0.1, bw * 0.58, h * (0.13 + fat * 0.1), 0, 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,0.12)'; g.beginPath(); g.ellipse(x - bw * 0.15, hip - h * 0.16, bw * 0.2, h * 0.07, -0.4, 0, 7); g.fill(); }
  if (apron) { g.fillStyle = apron; rr(g, x - bw * 0.36, sy + h * 0.1, bw * 0.72, hip - sy + h * 0.02, 5); g.fill(); g.strokeStyle = apron; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x - bw * 0.3, sy + h * 0.1); g.lineTo(x, sy - h * 0.02); g.lineTo(x + bw * 0.3, sy + h * 0.1); g.stroke(); }
  if (vest) { g.fillStyle = vest; rr(g, x - bw / 2, sy + h * 0.02, bw, hip - sy, bw * 0.25); g.fill(); g.fillStyle = 'rgba(230,230,230,0.9)'; g.fillRect(x - bw / 2, sy + (hip - sy) * 0.55, bw, h * 0.03); }
  g.fillStyle = 'rgba(0,0,0,0.18)'; g.fillRect(x - bw / 2 + 2, hip - h * 0.01, bw - 4, h * 0.04);      // belt line
  // neck, head
  g.fillStyle = skin; g.fillRect(x - hr * 0.35, hy + hr * 0.7, hr * 0.7, hr * 0.6);
  g.beginPath(); g.arc(x, hy, hr, 0, 7); g.fill();
  if (!back) { g.beginPath(); g.arc(x - hr * 0.98, hy + hr * 0.1, hr * 0.22, 0, 7); g.arc(x + hr * 0.98, hy + hr * 0.1, hr * 0.22, 0, 7); g.fill(); }
  // hair
  g.fillStyle = hair;
  if (back) { g.beginPath(); g.arc(x, hy, hr * 1.02, 0, 7); g.fill(); }
  else if (style === 'cap') { g.beginPath(); g.arc(x, hy - hr * 0.15, hr * 1.02, Math.PI, 0); g.fill(); g.fillRect(x - hr * 0.2 + dir * hr * 0.4, hy - hr * 0.3, hr * 1.5 * (dir < 0 ? -1 : 1), hr * 0.22); }
  else if (style === 'bald') { g.beginPath(); g.arc(x, hy, hr * 1.02, Math.PI * 0.95, Math.PI * 1.15); g.arc(x, hy, hr * 1.02, Math.PI * 1.85, Math.PI * 2.05); g.fill(); }
  else { g.beginPath(); g.arc(x, hy - hr * 0.05, hr * 1.05, Math.PI * 1.02, Math.PI * 1.98); g.quadraticCurveTo(x, hy - hr * 0.55, x - hr * 1.02, hy - hr * 0.1); g.fill();
    if (style === 'long') { g.fillRect(x - hr * 1.1, hy - hr * 0.2, hr * 0.35, hr * 1.6); g.fillRect(x + hr * 0.75, hy - hr * 0.2, hr * 0.35, hr * 1.6); } }
  // face
  if (!back) { const ex = dir * hr * 0.25;
    if (eyes) { g.fillStyle = '#fff'; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(x + ex + s * hr * 0.38, hy - hr * 0.05, hr * 0.22 * eyes, hr * 0.27 * eyes, 0, 0, 7); g.fill(); }
      g.fillStyle = '#1a1a1a'; for (const s of [-1, 1]) { g.beginPath(); g.arc(x + ex * 1.4 + s * hr * 0.38, hy - hr * 0.02, hr * 0.12, 0, 7); g.fill(); } }
    else { g.strokeStyle = '#1a1a1a'; g.lineWidth = hr * 0.12; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(x + ex + s * hr * 0.55, hy - hr * 0.05); g.lineTo(x + ex + s * hr * 0.2, hy - hr * 0.05); g.stroke(); } }
    if (brows) { g.strokeStyle = '#2a1a0a'; g.lineWidth = hr * 0.14; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(x + ex + s * hr * 0.62, hy - hr * (0.42 + brows * 0.12)); g.lineTo(x + ex + s * hr * 0.16, hy - hr * (0.42 - brows * 0.12)); g.stroke(); } }
    g.fillStyle = '#5a1a14'; g.strokeStyle = '#5a1a14'; g.lineWidth = hr * 0.12;
    if (mouth === 'open') { g.beginPath(); g.ellipse(x + ex, hy + hr * 0.45, hr * 0.3, hr * 0.24, 0, 0, 7); g.fill(); g.fillStyle = '#e0605a'; g.beginPath(); g.ellipse(x + ex, hy + hr * 0.55, hr * 0.16, hr * 0.09, 0, 0, 7); g.fill(); }
    else if (mouth === 'o') { g.beginPath(); g.arc(x + ex, hy + hr * 0.45, hr * 0.14, 0, 7); g.fill(); }
    else if (mouth === 'flat') { g.beginPath(); g.moveTo(x + ex - hr * 0.25, hy + hr * 0.45); g.lineTo(x + ex + hr * 0.25, hy + hr * 0.45); g.stroke(); }
    else if (mouth === 'sad') { g.beginPath(); g.arc(x + ex, hy + hr * 0.65, hr * 0.28, Math.PI * 1.15, Math.PI * 1.85); g.stroke(); }
    else { g.beginPath(); g.arc(x + ex, hy + hr * 0.2, hr * 0.38, Math.PI * 0.2, Math.PI * 0.8); g.stroke(); }
    if (fat) { g.fillStyle = 'rgba(230,90,90,0.35)'; for (const s of [-1, 1]) { g.beginPath(); g.arc(x + ex + s * hr * 0.6, hy + hr * 0.3, hr * 0.2, 0, 7); g.fill(); } } }
  // arms (in front of the body): angles from straight down, outwards positive
  const sh = [x - bw * 0.46, x + bw * 0.46], hands = { l: [sh[0] - Math.sin(la) * L, sy + h * 0.04 + Math.cos(la) * L], r: [sh[1] + Math.sin(ra) * L, sy + h * 0.04 + Math.cos(ra) * L] };
  g.strokeStyle = shirt; g.lineWidth = h * (0.085 + fat * 0.03); g.beginPath(); g.moveTo(sh[0], sy + h * 0.05); g.lineTo(...hands.l); g.moveTo(sh[1], sy + h * 0.05); g.lineTo(...hands.r); g.stroke();
  g.fillStyle = skin; for (const k of ['l', 'r']) { g.beginPath(); g.arc(hands[k][0], hands[k][1], h * 0.05, 0, 7); g.fill(); }
  g.restore(); return hands;
}
const RONNIE = { shirt: '#034694', legs: '#2d3340', hair: '#5a3a1e', fat: 1 };
function burger(g, x, y, s, a = 0) {      // centre (x, y), s wide
  g.save(); g.translate(x, y); g.rotate(a); const h = s * 0.75;
  g.fillStyle = '#c97a24'; rr(g, -s * 0.46, h * 0.12, s * 0.92, h * 0.24, h * 0.1); g.fill();
  g.fillStyle = '#5a2e14'; rr(g, -s * 0.5, -h * 0.04, s, h * 0.2, h * 0.1); g.fill();
  g.fillStyle = '#ffc21a'; g.beginPath(); g.moveTo(-s * 0.48, -h * 0.06); g.lineTo(s * 0.48, -h * 0.06); g.lineTo(s * 0.2, h * 0.1); g.lineTo(0, -h * 0.02); g.lineTo(-s * 0.25, h * 0.1); g.closePath(); g.fill();
  g.fillStyle = '#4caf3c'; g.beginPath(); g.moveTo(-s * 0.52, -h * 0.1); for (let i = 0; i <= 8; i++) g.lineTo(-s * 0.52 + i * s * 0.13, -h * 0.1 + (i % 2 ? h * 0.1 : 0)); g.lineTo(s * 0.52, -h * 0.16); g.lineTo(-s * 0.52, -h * 0.16); g.fill();
  const gr = g.createLinearGradient(0, -h * 0.6, 0, -h * 0.1); gr.addColorStop(0, '#f2a64a'); gr.addColorStop(1, '#c97a24'); g.fillStyle = gr;
  g.beginPath(); g.ellipse(0, -h * 0.14, s * 0.5, h * 0.44, 0, Math.PI, 0); g.fill();
  g.fillStyle = '#fff3cf'; for (const [dx, dy] of [[-0.25, -0.36], [0, -0.44], [0.24, -0.34], [-0.1, -0.26], [0.13, -0.24]]) { g.beginPath(); g.ellipse(dx * s, dy * h, s * 0.03, s * 0.017, dx, 0, 7); g.fill(); }
  g.restore();
}
function pint(g, x, y, s, col = '#e8a317') {      // bottom centre (x, y), s tall
  const tw = s * 0.32, bw = s * 0.24;
  g.fillStyle = col; g.beginPath(); g.moveTo(x - bw, y); g.lineTo(x - tw, y - s * 0.82); g.lineTo(x + tw, y - s * 0.82); g.lineTo(x + bw, y); g.closePath(); g.fill();
  g.fillStyle = '#fffbe8'; g.beginPath(); g.moveTo(x - tw, y - s * 0.82); g.lineTo(x - tw * 1.04, y - s); g.lineTo(x + tw * 1.04, y - s); g.lineTo(x + tw, y - s * 0.82); g.fill();
  g.strokeStyle = 'rgba(255,255,255,0.7)'; g.lineWidth = Math.max(1, s * 0.05); g.beginPath(); g.moveTo(x - tw * 0.6, y - s * 0.75); g.lineTo(x - bw * 0.6, y - s * 0.1); g.stroke();
}
function spark() { /* no sparkles in the pictures any more (the owner's call) */ }
// ---- life for the pictures: birds, steam, cars going by, lights that flicker, people walking (no sparkles)
function birds(g, y0, t, n = 3, col = 'rgba(40,40,60,0.8)', sp = 14) {      // a little flock crossing the sky, wings flapping
  g.strokeStyle = col; g.lineWidth = 1.3; g.lineCap = 'round';
  for (let i = 0; i < n; i++) { const x = ((t * sp + i * 17) % 420) - 50 + (i % 2) * 6, y = y0 + (i % 3) * 5 + Math.sin(t * 1.5 + i) * 2, f = Math.sin(t * 11 + i * 1.7) * 3;
    g.beginPath(); g.moveTo(x - 5, y - f); g.quadraticCurveTo(x - 2, y - 1, x, y); g.quadraticCurveTo(x + 2, y - 1, x + 5, y - f); g.stroke(); }
}
function steam(g, x, y, t, n = 3, s = 1, a = 0.5, col = '255,255,255') {      // wisps rising off something hot
  for (let i = 0; i < n; i++) { const u = (t * 0.55 + i / n) % 1; g.fillStyle = `rgba(${col},${a * Math.sin(u * Math.PI)})`;
    g.beginPath(); g.arc(x + Math.sin(u * 6 + i * 2) * 4 * s, y - u * 24 * s, (1.8 + u * 4) * s, 0, 7); g.fill(); }
}
function drive(g, t, y, col, speed = 40, dir = 1, s = 0.6, off = 0, beams = 0, o = {}) {      // a car going past, round and round (y: where its tyres meet the road; car() for s)
  const half = 36 * s, span = 320 + 4 * half, u = (t * speed + off) % span, x = dir > 0 ? u - 2 * half : 320 + 2 * half - u;
  g.save(); g.translate(x, y + Math.abs(Math.sin(t * 9 + off)) * 0.25 * s); if (dir < 0) g.scale(-1, 1);
  car(g, 0, 0, col, s, { ...o, lit: beams, spin: t * speed / (4.6 * s) }); g.restore();
}
const flick = (t, seed = 0) => (Math.sin(t * 23 + seed) * Math.sin(t * 6.1 + seed * 3) > 0.82 ? 0.3 : 1);      // a sign or bulb that buzzes off now and then
function trolley(g, x, y, h, dir = 1, food = false) { cart(g, x, y, h / 24, dir, food); }      // (h tall to the handle, wheels on y, handle end towards -dir)
// a shopping trolley, side on, properly: the wire basket (a mesh you can see through, the far side's wires fainter), the
// child seat folded at the back, the handle with its plastic grip, the frame and the bottom rack, four castor wheels (the
// far two just behind the near two). Facing +x, the handle at the back (x < 0), the ground at y. s = 1: 24 tall to the
// handle, 30 long. food: the shopping, in the basket (behind the front wires) and poking out over the top
function cart(g, x, y, s, dir = 1, food = false) {
  g.save(); g.translate(x, y); g.scale(dir * s, s);
  const MET = '#9aa3ad', DK = '#5d6670', FAR = 'rgba(120,130,142,0.55)';
  const T = [[1, -21], [25, -21.6]], B = [[4.5, -9], [22, -9]];      // (the basket's top edge, back to front, and its floor)
  const basket = () => { g.beginPath(); g.moveTo(T[0][0], T[0][1]); g.lineTo(T[1][0], T[1][1]); g.lineTo(B[1][0], B[1][1]); g.lineTo(B[0][0], B[0][1]); g.closePath(); };
  const wire = (x1, y1, x2, y2, w, c) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); };
  const mesh = (c, w, off) => { g.save(); basket(); g.clip();
    for (let X = 1 + off; X < 26; X += 1.5) wire(X, -23, X - 0.4, -8, w, c);
    for (let Y = -20 + off; Y < -8.5; Y += 1.7) wire(0, Y, 26, Y - 0.25, w, c); g.restore(); };
  g.lineCap = 'round'; g.lineJoin = 'round';
  // the far castors and the far side of the frame (behind everything)
  for (const wx of [4.2, 23.2]) { wire(wx - 0.4, -3.6, wx, -1.8, 0.45, FAR); g.fillStyle = '#3a3e44'; g.beginPath(); g.arc(wx, -1.6, 1.45, 0, 7); g.fill(); }
  wire(2.2, -3.8, 24.6, -3.8, 0.45, FAR);
  // the far side of the basket, seen through the near one
  mesh(FAR, 0.22, 0.75);
  // the shopping, sitting down in the basket, poking out over the top
  if (food) { g.save(); g.beginPath(); g.rect(-2, -40, 30, 31); g.clip();
    g.fillStyle = '#e9c27a'; g.save(); g.translate(8, -17); g.rotate(-0.55); rr(g, -1.4, -10, 2.8, 15, 1.4); g.fill(); g.strokeStyle = '#a0742e'; g.lineWidth = 0.3; for (let i = -7; i < 4; i += 2.4) { g.beginPath(); g.moveTo(-1, i); g.lineTo(1, i + 0.9); g.stroke(); } g.restore();      // (a baguette)
    g.fillStyle = '#39ff14'; rr(g, 10.5, -25, 6, 14, 0.8); g.fill(); g.fillStyle = '#1a1a1a'; g.fillRect(11.2, -21, 4.6, 2.2); g.fillStyle = '#fff'; g.fillRect(11.6, -20.4, 3.6, 0.9);      // (a box of something green and fizzy)
    g.fillStyle = '#c62828'; rr(g, 17.2, -22, 4, 10, 1.2); g.fill(); g.fillStyle = '#fff'; g.fillRect(17.2, -19, 4, 1.6); g.fillStyle = '#a03a1a'; g.fillRect(17.8, -24.2, 2.8, 2.4);      // (a bottle of pop)
    g.fillStyle = '#d9a35a'; g.beginPath(); g.ellipse(9, -22.4, 4.2, 2.6, 0, Math.PI, 0); g.fill(); g.fillStyle = '#4caf3c'; g.fillRect(4.9, -22.6, 8.2, 0.8); g.fillStyle = '#5a2e14'; g.fillRect(5, -21.8, 8, 1.3); g.fillStyle = '#d9a35a'; rr(g, 5, -20.6, 8, 1.4, 0.6); g.fill();      // (a burger, its top over the rim)
    g.fillStyle = '#ffd400'; rr(g, 3, -16, 7, 6, 1); g.fill(); g.fillStyle = '#1e4ea8'; g.fillRect(3, -13.8, 7, 1.2);      // (a bag of crisps, down at the bottom)
    g.restore(); }
  // the near side: the mesh in front of the shopping, the rim, the frame
  mesh(MET, 0.3, 0);
  g.strokeStyle = MET; g.lineWidth = 0.75; basket(); g.stroke();
  wire(T[0][0], T[0][1] - 0.2, T[1][0], T[1][1] - 0.2, 1.0, '#b8c0c8');      // (the rim)
  // the child seat, folded flat against the back of the basket (the red plastic flap, the leg holes' wires)
  g.fillStyle = '#c62828'; rr(g, 0.4, -24.8, 5.2, 3.2, 0.8); g.fill(); g.strokeStyle = '#7a1414'; g.lineWidth = 0.3; rr(g, 0.4, -24.8, 5.2, 3.2, 0.8); g.stroke();
  wire(1, -21.4, 1.6, -15, 0.4, DK); wire(5, -21.6, 5.4, -15.4, 0.4, DK); wire(1.6, -15, 5.4, -15.4, 0.4, DK);
  // the handle: up and back from the basket, the plastic grip across its end
  wire(1, -21, -3.6, -24.4, 0.8, MET); wire(1.2, -18, -3.6, -24.4, 0.6, MET);
  g.fillStyle = '#1e4ea8'; rr(g, -5.6, -25.6, 3.2, 2.4, 1.1); g.fill(); g.fillStyle = 'rgba(255,255,255,0.35)'; g.fillRect(-5.2, -25.3, 2.4, 0.5);
  // the frame: down from the basket to the chassis, the bottom rack, the chassis rail
  wire(B[0][0], B[0][1], 2.4, -3.8, 0.8, MET); wire(B[1][0], B[1][1], 24.2, -3.8, 0.8, MET); wire(1.2, -18, 2.4, -3.8, 0.6, MET);
  wire(1.6, -3.8, 25, -3.8, 0.9, MET);
  for (let X = 5; X < 23; X += 2) wire(X, -6.2, X + 0.2, -3.8, 0.25, DK); wire(4, -6.2, 23, -6.2, 0.35, DK);
  // the near castors: a swivel fork, a grey tyre, a hub
  for (const wx of [3.4, 22.4]) { g.fillStyle = DK; g.fillRect(wx - 0.6, -4.2, 1.2, 1.4); wire(wx - 0.3, -3, wx + 0.5, -1.7, 0.5, DK);
    g.fillStyle = '#26292e'; g.beginPath(); g.arc(wx + 0.5, -1.6, 1.6, 0, 7); g.fill(); g.fillStyle = '#8a929c'; g.beginPath(); g.arc(wx + 0.5, -1.6, 0.6, 0, 7); g.fill(); }
  g.restore();
}
const lidlLook = (id) => ({ ...SQ.LOOK[id], top: '#1b2f6e', top2: null, pat: null, long: 1, bare: 0, shorts: 0, bot: '#1a1a22', shoes: '#151515' });      // (Lidl staff: the navy top, black trousers)
function lamp(g, x, y, h, t, on = 1) {      // a street lamp, its glow
  g.fillStyle = '#2a2e36'; g.fillRect(x - 1.5, y - h, 3, h); g.fillRect(x - 1.5, y - h, 12, 2.5); g.fillStyle = '#3a3e46'; g.fillRect(x + 6, y - h + 2, 7, 3);
  if (on) { const gl = g.createRadialGradient(x + 9.5, y - h + 6, 1, x + 9.5, y - h + 6, 22); gl.addColorStop(0, `rgba(255,220,140,${0.55 * on * flick(t, x)})`); gl.addColorStop(1, 'rgba(255,220,140,0)'); g.fillStyle = gl; g.fillRect(x - 14, y - h - 16, 48, 44); }
}
function cat(g, x, y, t, col = '#2a2a2e') {      // a cat on a wall, tail going
  g.fillStyle = col; g.beginPath(); g.ellipse(x, y - 4, 7, 4, 0, 0, 7); g.fill(); g.beginPath(); g.arc(x + 7, y - 8, 3.4, 0, 7); g.fill();
  g.beginPath(); g.moveTo(x + 5, y - 10); g.lineTo(x + 6, y - 14); g.lineTo(x + 8, y - 11); g.moveTo(x + 8, y - 11); g.lineTo(x + 10, y - 14); g.lineTo(x + 10.5, y - 10); g.fill();
  g.strokeStyle = col; g.lineWidth = 1.8; g.lineCap = 'round'; g.beginPath(); g.moveTo(x - 6, y - 5); g.quadraticCurveTo(x - 13, y - 8 + Math.sin(t * 3) * 4, x - 11 + Math.sin(t * 3 + 1) * 3, y - 16); g.stroke();
  g.fillStyle = '#ffd84a'; g.fillRect(x + 7.5, y - 9, 1.2, 1.2);
}
function stars(g, t, n, x0, y0, w, h, seed = 3) {      // fixed stars, gently twinkling (not flying anywhere)
  let s = seed; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < n; i++) { const x = x0 + r() * w, y = y0 + r() * h, a = 0.45 + 0.45 * Math.sin(t * (1 + r() * 2) + i); g.fillStyle = `rgba(255,252,230,${a})`; g.fillRect(x, y, 1.4, 1.4); }
}
function shout(g, t, x, y, size = 22, col = '#ffd400', rot = -0.08) {      // comic lettering
  g.save(); g.translate(x, y); g.rotate(rot); g.font = `900 ${size}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.lineJoin = 'round'; g.lineWidth = size * 0.28; g.strokeStyle = '#111'; g.strokeText(t, 0, 0); g.fillStyle = col; g.fillText(t, 0, 0); g.restore();
}
function sky(g, W, H, cols) { const gr = g.createLinearGradient(0, 0, 0, H); cols.forEach((c, i) => gr.addColorStop(i / (cols.length - 1), c)); g.fillStyle = gr; g.fillRect(0, 0, W, H); }
function cloud(g, x, y, s) { g.fillStyle = 'rgba(255,255,255,0.92)'; g.beginPath(); g.arc(x, y, s * 0.5, 0, 7); g.arc(x + s * 0.5, y - s * 0.2, s * 0.6, 0, 7); g.arc(x + s, y, s * 0.45, 0, 7); g.rect(x, y - s * 0.1, s, s * 0.5); g.fill(); }
function lights(g, x0, x1, y, sag, t, n = 9) {      // a string of festoon bulbs
  g.strokeStyle = 'rgba(30,20,10,0.8)'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(x0, y); g.quadraticCurveTo((x0 + x1) / 2, y + sag * 2, x1, y); g.stroke();
  for (let i = 1; i < n; i++) { const u = i / n, bx = x0 + (x1 - x0) * u, by = y + sag * 4 * u * (1 - u) + 3, on = 0.6 + 0.4 * Math.sin(t * 3 + i * 1.7);
    g.fillStyle = `rgba(255,${190 + on * 50 | 0},90,${0.25 * on})`; g.beginPath(); g.arc(bx, by, 6, 0, 7); g.fill(); g.fillStyle = `rgba(255,${200 + on * 50 | 0},120,1)`; g.beginPath(); g.arc(bx, by, 2.2, 0, 7); g.fill(); }
}
function pubInside(g, W, H, t, night) {      // the Oysterfleet's lounge: wallpaper, panelling, pictures, boards
  sky(g, W, H * 0.62, night ? ['#1a1f4a', '#121636'] : ['#6e1f2a', '#4a1219']);
  g.fillStyle = night ? 'rgba(120,140,255,0.06)' : 'rgba(255,200,120,0.07)'; for (let x = 8; x < W; x += 22) for (let y = 8; y < H * 0.5; y += 22) { g.beginPath(); g.arc(x + (y / 22 % 2) * 11, y, 3, 0, 7); g.fill(); }
  g.fillStyle = night ? '#2a2018' : '#5a3a22'; g.fillRect(0, H * 0.5, W, H * 0.14); g.fillStyle = 'rgba(0,0,0,0.25)'; for (let x = 0; x < W; x += 40) g.fillRect(x, H * 0.5, 2, H * 0.14);
  g.fillStyle = '#c9a24a'; g.fillRect(0, H * 0.5, W, 2);
  const fl = g.createLinearGradient(0, H * 0.62, 0, H); fl.addColorStop(0, night ? '#2e2418' : '#6b4a2e'); fl.addColorStop(1, night ? '#16100a' : '#3e2a18'); g.fillStyle = fl; g.fillRect(0, H * 0.62, W, H * 0.38);
  g.strokeStyle = 'rgba(0,0,0,0.2)'; g.lineWidth = 1; for (let i = -8; i < 14; i++) { g.beginPath(); g.moveTo(W / 2 + i * 26, H * 0.62); g.lineTo(W / 2 + i * 70, H); g.stroke(); }
  for (const [px, c] of [[34, '#3a6a4a'], [282, '#7a5a2a']]) { g.fillStyle = '#c9a24a'; g.fillRect(px - 17, 22, 34, 28); g.fillStyle = c; g.fillRect(px - 13, 26, 26, 20); g.fillStyle = 'rgba(255,255,255,0.3)'; g.beginPath(); g.moveTo(px - 13, 46); g.lineTo(px - 2, 34); g.lineTo(px + 5, 40); g.lineTo(px + 13, 30); g.lineTo(px + 13, 46); g.fill(); }
}
function table(g, x, y, w, cloth) {      // the top's front edge at y
  if (cloth) { g.fillStyle = cloth; g.beginPath(); g.ellipse(x, y, w / 2, w * 0.1, 0, 0, 7); g.fill(); g.fillRect(x - w / 2, y, w, w * 0.32); g.fillStyle = 'rgba(0,0,0,0.12)'; for (let i = 1; i < 6; i++) g.fillRect(x - w / 2 + i * w / 6, y + 4, 2, w * 0.3); return; }
  g.fillStyle = '#4a2c16'; g.fillRect(x - w / 2 + 8, y, 7, 60); g.fillRect(x + w / 2 - 15, y, 7, 60);
  g.fillStyle = '#8a5a2e'; rr(g, x - w / 2, y - 8, w, 12, 4); g.fill(); g.fillStyle = '#a8743e'; g.fillRect(x - w / 2 + 3, y - 8, w - 6, 3);
}
function knife(g, x, y, s, a) { g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = '#3a2a1a'; rr(g, -s * 0.12, 0, s * 0.24, s * 0.45, 3); g.fill(); g.fillStyle = '#dfe6ee'; g.beginPath(); g.moveTo(-s * 0.12, 0); g.lineTo(-s * 0.12, -s * 0.8); g.quadraticCurveTo(s * 0.2, -s * 0.5, s * 0.14, 0); g.fill(); g.restore(); }
function bigHand(g, cx, cy, r, a, col = '#c62828') { g.strokeStyle = col; g.lineWidth = r * 0.12; g.lineCap = 'round'; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.sin(a) * r * 0.8, cy - Math.cos(a) * r * 0.8); g.stroke(); }

// THE GAME-MODE PICTURES (the owner's pick, 2.31.100; drawn in docs/mockups/pickers3.html). Every scene has the signature
//   fn(g, W, H, { t, k, p, v, sel }) with W = 320 and H = 320 * height / width of the canvas. Each paints its backdrop over the
//   WHOLE canvas and draws its subject on a 320 x 200 stage scaled to fit inside and centred (stage()), so at any shape (the
//   pickers' 4:3 cards, the ready screen's 16:10) the whole subject is in the frame and nothing is cut off. The movement is
//   built into each scene (no MODE_LIFE). Everyone walks on two legs with knees (side()), the squad wear their js/squad.js
//   looks (LOOK). No sparkles; S&D's bomb is a plain bomb.
let SQ = null;
const MODE_ART = (function () {
const F = '"Arial Black", Arial, sans-serif', TAU = Math.PI * 2, PI = Math.PI;
function rr(g, x, y, w, h, r) { g.beginPath(); g.roundRect(x, y, w, h, r); }
const sn = (t, f = 1, a = 1, ph = 0) => Math.sin(t * f + ph) * a;
const fr = (u) => ((u % 1) + 1) % 1;
function shade(c, f) {      // f < 1 darker, f > 1 lighter
  let n = c.replace('#', ''); if (n.length === 3) n = n.split('').map(x => x + x).join('');
  const v = parseInt(n, 16), m = (x) => Math.max(0, Math.min(255, Math.round(f < 1 ? x * f : x + (255 - x) * (f - 1))));
  return `rgb(${m(v >> 16 & 255)},${m(v >> 8 & 255)},${m(v & 255)})`;
}
// the stage: subject drawn on 320 x 200, fitted inside W x H; V = the whole canvas in stage units (for backdrops)
function stage(g, W, H, draw) {
  const s = Math.min(W / 320, H / 200), ox = (W - 320 * s) / 2, oy = (H - 200 * s) / 2;
  g.save(); g.translate(ox, oy); g.scale(s, s);
  const V = { x0: -ox / s, y0: -oy / s, x1: (W - ox) / s, y1: (H - oy) / s }; V.w = V.x1 - V.x0; V.h = V.y1 - V.y0;
  draw(V); g.restore();
}
// walking to and fro between x0 and x1 (never off the stage): where, which way, the stride phase
function pace(t, x0, x1, speed, h, run) {
  const D = x1 - x0, u = fr(t * speed / (2 * D)) * 2 * D, back = u > D;
  return { x: back ? x1 - (u - D) : x0 + u, dir: back ? -1 : 1, w: (t * speed) / (h * (run ? 0.56 : 0.32)) * PI };
}

// ---- the squad (js/squad.js looks) ----
const SKN = { light: '#f1c3a5', fair: '#f3cdb4', warm: '#e5b08e', tan: '#d9a07a' };
const LOOK = {
  ronnie: { skin: SKN.fair, hair: '#1a1410', hs: 'short', top: '#8ab4e0', bot: '#8a8a8a', shorts: 1, shoes: '#f5f5f5', fat: 1 },
  chloe: { skin: SKN.fair, hair: '#0d0b0b', hs: 'long', top: '#b57bff', bot: '#15151a', long: 1, hood: 1, shoes: '#f5f5f5', lips: '#c0636b' },
  lewis: { skin: SKN.warm, hair: '#5a3a22', hs: 'mullet', beard: '#4a3020', bs: 'patchy', top: '#d32f2f', top2: '#1565c0', pat: 'vstripes', bare: 1, bot: '#111111', shorts: 1, shoes: '#222222', big: 1 },
  harry: { skin: SKN.light, hair: '#1a1210', hs: 'curls', beard: '#1a1210', bs: 'stubble', top: '#1d2b5a', top2: '#ffffff', pat: 'jersey', bot: '#2b3a55', shoes: '#f5f5f5' },
  aidan: { skin: SKN.fair, hair: '#111111', hs: 'tucked', beard: '#111111', bs: 'full', top: '#7a1f3d', top2: '#7ec8e3', pat: 'sleeves2', long: 1, bot: '#2a3b5c', shoes: '#f5f5f5' },
  noah: { skin: SKN.warm, hair: '#5a3a22', hs: 'short', beard: '#5a3a22', bs: 'stubble', top: '#c62828', top2: '#ffffff', pat: 'hoops', bot: '#1b1b1b', shorts: 1, shoes: '#111111' },
  oliver: { skin: SKN.light, hair: '#6b4423', hs: 'curtains', beard: '#5a3a22', bs: 'full', glasses: 1, top: '#ffd600', top2: '#0d47a1', pat: 'polo', bot: '#111111', shoes: '#f5f5f5' },
  dylan: { skin: SKN.light, hair: '#111111', hs: 'short', beard: '#1a1210', bs: 'goatee', top: '#5b5a3a', top2: '#7a1f3d', pat: 'parka', long: 1, bot: '#2a3b5c', shoes: '#f5f5f5' },
  connor: { skin: SKN.fair, hair: '#3a2618', hs: 'short', beard: '#3a2618', bs: 'short', glasses: 1, top: '#14182a', bot: '#8a8f98', shoes: '#f5f5f5' },
  ethan: { skin: SKN.warm, hair: '#1a1210', hs: 'short', top: '#111111', bot: '#d8d8d8', shorts: 1, shoes: '#f5f5f5', shades: 1 },
  ian: { skin: SKN.fair, hair: '#bdbdbd', hs: 'short', beard: '#d0d0d0', bs: 'full', cap: '#8a9a7a', top: '#3a3020', long: 1, bot: '#4a5a2a', shoes: '#555555' },
  alfie: { skin: SKN.light, hair: '#3a2618', hs: 'short', beard: '#3a2618', bs: 'short', top: '#a0101e', bot: '#111111', shorts: 1, shoes: '#f5f5f5' },
  aidanw: { skin: SKN.light, hair: '#3a2618', hs: 'short', top: '#132257', bot: '#222222', shoes: '#f5f5f5' },
  ben: { skin: SKN.light, hair: '#4a2a16', hs: 'short', top: '#a8957a', long: 1, bot: '#4a6a9a', shoes: '#f5f5f5' },
  joe: { skin: SKN.fair, hair: '#4a3220', hs: 'short', glasses: 1, top: '#22252a', top2: '#a4a7a7', pat: 'openjacket', long: 1, bot: '#2f4163', shoes: '#26282c' },
};
for (const k of Object.keys(LOOK)) LOOK[k].id = k;      // (each look is a role in a picture: js/inkfolk.js casts it)
for (const [k, v] of Object.entries({ ronnie: 1.80, chloe: 1.70, lewis: 1.91, harry: 1.83, aidan: 1.78, noah: 1.73, oliver: 1.75, dylan: 1.65, connor: 1.80, ethan: 1.78, ian: 1.78, alfie: 1.80, aidanw: 1.68, ben: 1.80, joe: 1.68 })) LOOK[k].ht = v;      // (metres, js/squad.js)
const punter = (top, hair = '#3a2618', skin = SKN.light, o = {}) => ({ skin, hair, hs: 'short', top, bot: '#2a3040', shoes: '#222', ...o });

// a torso's shirt pattern, clipped to the shirt already pathed
function pattern(g, L, x0, y0, w, h) {
  const c2 = L.top2 || '#fff';
  g.fillStyle = c2;
  if (L.pat === 'vstripes') for (let i = 1; i < 6; i += 2) g.fillRect(x0 + w * i / 6, y0, w / 6, h);
  else if (L.pat === 'hoops') for (let y = y0 + h * 0.12; y < y0 + h; y += h * 0.24) g.fillRect(x0, y, w, h * 0.11);
  else if (L.pat === 'jersey') { g.fillRect(x0, y0, w * 0.12, h); g.fillRect(x0 + w * 0.88, y0, w * 0.12, h); }
  else if (L.pat === 'parka') { g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(x0 + w / 2 - 0.8, y0, 1.6, h); g.fillStyle = 'rgba(0,0,0,0.18)'; g.fillRect(x0 + w * 0.12, y0 + h * 0.6, w * 0.28, h * 0.16); g.fillRect(x0 + w * 0.6, y0 + h * 0.6, w * 0.28, h * 0.16); }
  else if (L.pat === 'openjacket') { g.fillRect(x0 + w * 0.3, y0, w * 0.4, h); g.fillStyle = '#a62c36'; g.fillRect(x0 + w * 0.32, y0 + h * 0.3, w * 0.36, h * 0.1); }
  else if (L.pat === 'sleeves2') { g.fillStyle = c2; g.beginPath(); g.arc(x0 + w * 0.68, y0 + h * 0.25, w * 0.07, 0, TAU); g.fill(); }
}
// a face's beard (front), under the mouth
function beard(g, L, x, hy, hr, side) {
  if (!L.beard) return;
  g.fillStyle = L.beard; g.save();
  if (L.bs === 'stubble') g.globalAlpha = 0.33; else if (L.bs === 'patchy') g.globalAlpha = 0.45;
  if (L.bs === 'goatee') { g.beginPath(); g.ellipse(x + side * hr * 0.35, hy + hr * 0.72, hr * 0.26, hr * 0.26, 0, 0, TAU); g.fill(); }
  else if (L.bs === 'patchy') { for (const [dx, dy, r] of [[-0.66, 0.55, 0.22], [0.66, 0.55, 0.22], [-0.25, 0.88, 0.2], [0.25, 0.88, 0.2], [0, 0.95, 0.18]]) { g.beginPath(); g.arc(x + side * hr * 0.3 + dx * hr, hy + dy * hr, r * hr, 0, TAU); g.fill(); } }
  else { const r = L.bs === 'full' ? 1.05 : 1.0; g.beginPath(); g.arc(x, hy, hr * r, 0.05 * PI, 0.95 * PI); g.lineTo(x - hr * 0.8, hy + hr * 0.15); g.quadraticCurveTo(x, hy + hr * 0.42, x + hr * 0.8, hy + hr * 0.15); g.closePath(); g.fill(); }
  g.restore();
}
function mouthAt(g, kind, x, y, hr, col = '#5a1a14') {
  g.fillStyle = col; g.strokeStyle = col; g.lineWidth = hr * 0.13; g.lineCap = 'round';
  if (kind === 'open' || kind === 'roar') { const r = kind === 'roar' ? 1.6 : 1; g.beginPath(); g.ellipse(x, y + hr * 0.05, hr * 0.3 * r, hr * 0.24 * r, 0, 0, TAU); g.fill(); g.fillStyle = '#e0605a'; g.beginPath(); g.ellipse(x, y + hr * 0.14 * r, hr * 0.16 * r, hr * 0.08 * r, 0, 0, TAU); g.fill(); if (kind === 'roar') { g.fillStyle = '#fff'; g.fillRect(x - hr * 0.3, y - hr * 0.28, hr * 0.6, hr * 0.12); } }
  else if (kind === 'o') { g.beginPath(); g.arc(x, y + hr * 0.04, hr * 0.13, 0, TAU); g.fill(); }
  else if (kind === 'flat') { g.beginPath(); g.moveTo(x - hr * 0.24, y); g.lineTo(x + hr * 0.24, y); g.stroke(); }
  else if (kind === 'sad') { g.beginPath(); g.arc(x, y + hr * 0.22, hr * 0.26, PI * 1.15, PI * 1.85); g.stroke(); }
  else if (kind === 'grin') { g.beginPath(); g.arc(x, y - hr * 0.12, hr * 0.36, 0.15 * PI, 0.85 * PI); g.closePath(); g.fill(); g.fillStyle = '#fff'; g.fillRect(x - hr * 0.24, y + hr * 0.02, hr * 0.48, hr * 0.08); }
  else if (kind === 'sly') { g.beginPath(); g.moveTo(x - hr * 0.22, y + hr * 0.02); g.quadraticCurveTo(x + hr * 0.05, y + hr * 0.1, x + hr * 0.26, y - hr * 0.1); g.stroke(); }
  else { g.beginPath(); g.arc(x, y - hr * 0.2, hr * 0.32, PI * 0.2, PI * 0.8); g.stroke(); }
}

// ---- a person facing us (or with their back to us: o.back). Feet at (x, y), h tall.
// Arms: o.la / o.ra the upper arm's angle out from straight down (radians), o.le / o.re the elbow's bend (negative
// brings the hand back in, e.g. to the mouth). o.lift: [left, right] foot lifted (a stomp). Returns the hands and head.
function front(g, L, x, y, h, o = {}) {
  if (!o.dead) flog('front', [x, y, h, o.la, o.ra, o.le, o.re, o.bob, o.mouth, o.look, o.lift, o.shut]);      // (the dead don't have to move)
  { const who = inkWho(lookRole(L)); if (who) { const r = window.InkFolk.stand(g, who, x, y, h / (L.ht || 1.75), { ...o, bob: (o.bob || 0) - (o.lift ? Math.max(...o.lift) * 0.5 : 0) }); if (r) return r; } }
  const fat = L.fat || 0, hr = h * 0.125, hy = y - h + hr * 1.05 + (o.bob || 0), sy = y - h * 0.7 + (o.bob || 0), hip = y - h * 0.37 + (o.bob || 0) * 0.5;
  const bw = h * (0.27 + fat * 0.19 + (L.big ? 0.03 : 0)), legW = h * (0.085 + fat * 0.03), lx = bw * 0.24, lift = o.lift || [0, 0];
  const col = o.sil ? () => o.sil : (c) => c, skin = col(L.skin);
  g.save(); g.lineCap = 'round'; g.lineJoin = 'round';
  if (L.hs === 'long' && !o.back) { g.fillStyle = col(L.hair); rr(g, x - hr * 1.15, hy - hr * 0.3, hr * 2.3, hr * 2.4, hr * 0.9); g.fill(); }
  if (L.hs === 'mullet' && !o.back) { g.fillStyle = col(L.hair); rr(g, x - hr * 0.95, hy, hr * 1.9, hr * 1.5, hr * 0.5); g.fill(); }
  // legs, shorts, shoes
  for (const s of [-1, 1]) { const i = s < 0 ? 0 : 1, lx0 = x + s * lx, fy = y - h * 0.035 - lift[i], kn = hip + (fy - hip) * 0.5;
    g.strokeStyle = L.shorts ? skin : col(L.bot); g.lineWidth = legW * (L.shorts ? 0.82 : 1); g.beginPath(); g.moveTo(lx0, hip); g.lineTo(lx0 + s * h * 0.012, fy); g.stroke();
    if (L.shorts) { g.fillStyle = col(L.bot); rr(g, lx0 - legW * 0.72, hip - h * 0.03, legW * 1.44, kn - hip + h * 0.04, legW * 0.3); g.fill(); }
    g.fillStyle = col(L.shoes || '#f5f5f5'); g.beginPath(); g.ellipse(lx0 + s * h * 0.025, fy + h * 0.004, h * 0.068, h * 0.035, 0, 0, TAU); g.fill();
    g.fillStyle = 'rgba(0,0,0,0.28)'; g.fillRect(lx0 + s * h * 0.025 - h * 0.06, fy + h * 0.022, h * 0.12, h * 0.012); }
  // the hood (behind the neck)
  if (L.hood && !o.back) { g.fillStyle = col(shade(L.top, 0.8)); g.beginPath(); g.ellipse(x, sy + h * 0.005, bw * 0.4, h * 0.055, 0, 0, TAU); g.fill(); }
  // the body
  const th = hip - sy + h * 0.05, tpath = () => { g.beginPath(); g.roundRect(x - bw / 2, sy, bw, th, bw * 0.32); if (fat) g.ellipse(x, hip - h * 0.07, bw * 0.6, h * 0.15, 0, 0, TAU); };
  g.fillStyle = col(L.top); tpath(); g.fill();
  if (!o.sil) { g.save(); tpath(); g.clip(); pattern(g, L, x - bw * 0.62, sy, bw * 1.24, th + h * 0.1);
    if (o.lidl) { g.fillStyle = '#ffd400'; g.fillRect(x - bw, sy + th * 0.36, bw * 2, h * 0.035); g.fillStyle = '#e53935'; g.fillRect(x - bw, sy + th * 0.36 + h * 0.035, bw * 2, h * 0.015);      // (the Lidl staff top: a yellow and red band, the name badge)
      if (!o.back) { g.fillStyle = '#f4f4f4'; g.fillRect(x - bw * 0.36, sy + th * 0.14, bw * 0.3, h * 0.04); g.fillStyle = '#1e4ea8'; g.fillRect(x - bw * 0.36, sy + th * 0.14, bw * 0.08, h * 0.04); } }
    if (o.apron) { g.fillStyle = o.apron; rr(g, x - bw * 0.36, sy + h * 0.08, bw * 0.72, th + h * 0.1, 5); g.fill(); g.strokeStyle = o.apron; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x - bw * 0.3, sy + h * 0.09); g.lineTo(x - bw * 0.1, sy); g.moveTo(x + bw * 0.3, sy + h * 0.09); g.lineTo(x + bw * 0.1, sy); g.stroke(); }
    if (o.vest) { g.fillStyle = o.vest; g.fillRect(x - bw, sy, bw * 2, th + h * 0.1); g.fillStyle = 'rgba(235,235,235,0.95)'; g.fillRect(x - bw, sy + th * 0.55, bw * 2, h * 0.035); g.fillRect(x - bw, sy + th * 0.75, bw * 2, h * 0.035); }
    if (fat) { g.fillStyle = 'rgba(255,255,255,0.16)'; g.beginPath(); g.ellipse(x - bw * 0.2, hip - h * 0.13, bw * 0.18, h * 0.06, -0.4, 0, TAU); g.fill(); }
    g.restore();
    if (fat && !o.back) { g.fillStyle = skin; g.beginPath(); g.ellipse(x, hip + h * 0.055, bw * 0.34, h * 0.03, 0, PI, 0); g.fill(); g.fillStyle = 'rgba(120,60,40,0.5)'; g.beginPath(); g.arc(x, hip + h * 0.045, h * 0.008, 0, TAU); g.fill(); }
    if (L.pat === 'polo' && !o.back) { g.fillStyle = L.top2; g.beginPath(); g.moveTo(x - bw * 0.25, sy); g.lineTo(x, sy + h * 0.06); g.lineTo(x + bw * 0.25, sy); g.closePath(); g.fill(); }
    if (L.pat === 'parka' && !o.back) { g.fillStyle = '#d8c8a0'; g.beginPath(); g.ellipse(x, sy + h * 0.005, bw * 0.42, h * 0.04, 0, 0, TAU); g.fill(); } }
  // neck, head, ears
  g.fillStyle = skin; g.fillRect(x - hr * 0.35, hy + hr * 0.6, hr * 0.7, sy - hy - hr * 0.5);
  g.beginPath(); g.arc(x, hy, hr, 0, TAU); g.fill();
  if (!o.back) { g.beginPath(); g.arc(x - hr * 0.98, hy + hr * 0.1, hr * 0.22, 0, TAU); g.arc(x + hr * 0.98, hy + hr * 0.1, hr * 0.22, 0, TAU); g.fill(); }
  const look = o.look || 0, ex = look * hr * 0.22;
  if (!o.back && !o.sil) {
    beard(g, L, x, hy, hr, look);
    // eyes
    if (o.dead) { g.strokeStyle = '#1a1a1a'; g.lineWidth = hr * 0.13; for (const s of [-1, 1]) { const cx = x + s * hr * 0.38, cy = hy - hr * 0.05, d = hr * 0.14; g.beginPath(); g.moveTo(cx - d, cy - d); g.lineTo(cx + d, cy + d); g.moveTo(cx + d, cy - d); g.lineTo(cx - d, cy + d); g.stroke(); } }
    else if (o.shut) { g.strokeStyle = '#1a1a1a'; g.lineWidth = hr * 0.11; for (const s of [-1, 1]) { g.beginPath(); g.arc(x + s * hr * 0.38, hy - hr * 0.1, hr * 0.15, 0.1 * PI, 0.9 * PI); g.stroke(); } }
    else { g.fillStyle = '#fff'; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(x + s * hr * 0.37 + ex * 0.5, hy - hr * 0.06, hr * 0.2, hr * 0.25, 0, 0, TAU); g.fill(); }
      g.fillStyle = '#1a1a1a'; for (const s of [-1, 1]) { g.beginPath(); g.arc(x + s * hr * 0.37 + ex, hy - hr * 0.03, hr * 0.11, 0, TAU); g.fill(); } }
    if (L.shades) { g.fillStyle = '#111'; for (const s of [-1, 1]) { rr(g, x + s * hr * 0.37 - hr * 0.27, hy - hr * 0.24, hr * 0.54, hr * 0.34, hr * 0.12); g.fill(); } g.fillRect(x - hr * 0.12, hy - hr * 0.16, hr * 0.24, hr * 0.06); }
    if (L.glasses) { g.strokeStyle = '#222'; g.lineWidth = hr * 0.09; for (const s of [-1, 1]) { g.beginPath(); g.arc(x + s * hr * 0.37, hy - hr * 0.05, hr * 0.27, 0, TAU); g.stroke(); } g.beginPath(); g.moveTo(x - hr * 0.1, hy - hr * 0.08); g.lineTo(x + hr * 0.1, hy - hr * 0.08); g.stroke(); }
    if (o.brows) { g.strokeStyle = shade(L.hair === '#bdbdbd' ? '#888888' : L.hair, 0.9); g.lineWidth = hr * 0.13; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(x + s * hr * 0.6, hy - hr * (0.42 + o.brows * 0.12)); g.lineTo(x + s * hr * 0.16, hy - hr * (0.42 - o.brows * 0.12)); g.stroke(); } }
    g.fillStyle = shade(L.skin, 0.85); g.beginPath(); g.ellipse(x + ex * 0.6, hy + hr * 0.2, hr * 0.12, hr * 0.09, 0, 0, TAU); g.fill();
    mouthAt(g, o.mouth || 'smile', x + ex * 0.5, hy + hr * 0.5, hr, L.lips && !['open', 'roar'].includes(o.mouth) ? L.lips : '#5a1a14');
    if (fat) { g.fillStyle = 'rgba(230,90,90,0.3)'; for (const s of [-1, 1]) { g.beginPath(); g.arc(x + s * hr * 0.62, hy + hr * 0.32, hr * 0.18, 0, TAU); g.fill(); } }
  }
  // hair
  g.fillStyle = col(L.hair);
  if (o.back) { g.beginPath(); g.arc(x, hy - hr * 0.05, hr * 1.04, PI * 0.85, PI * 2.15); g.fill(); if (L.hs === 'long') { rr(g, x - hr * 1.1, hy - hr * 0.2, hr * 2.2, hr * 2.3, hr * 0.8); g.fill(); } }
  else if (L.cap) { g.fillRect(x - hr * 1.02, hy - hr * 0.3, hr * 0.25, hr * 0.5); g.fillRect(x + hr * 0.77, hy - hr * 0.3, hr * 0.25, hr * 0.5);
    g.fillStyle = col(L.cap); g.beginPath(); g.arc(x, hy - hr * 0.22, hr * 1.04, PI, 0); g.fill(); g.fillStyle = col(shade(L.cap, 0.75)); g.beginPath(); g.ellipse(x + look * hr * 0.3, hy - hr * 0.22, hr * 1.25, hr * 0.26, 0, 0, PI); g.fill(); }
  else if (L.hs !== 'bald') {
    const fringe = L.hs === 'tucked' ? 0.7 : 0.45;
    g.beginPath(); g.arc(x, hy, hr * 1.06, PI, TAU); g.quadraticCurveTo(x + hr * 0.6, hy - hr * (fringe + 0.15), x, hy - hr * fringe); g.quadraticCurveTo(x - hr * 0.6, hy - hr * (fringe + 0.1), x - hr * 1.06, hy); g.fill();
    if (L.hs === 'curls') for (let i = 0; i <= 7; i++) { const a = PI + i * PI / 7; g.beginPath(); g.arc(x + Math.cos(a) * hr * 0.98, hy + Math.sin(a) * hr * 0.98, hr * 0.28, 0, TAU); g.fill(); }
    if (L.hs === 'curtains') { for (const s of [-1, 1]) { g.beginPath(); g.moveTo(x, hy - hr * 0.95); g.quadraticCurveTo(x + s * hr * 0.9, hy - hr * 0.7, x + s * hr * 1.0, hy + hr * 0.05); g.quadraticCurveTo(x + s * hr * 0.6, hy - hr * 0.45, x + s * hr * 0.1, hy - hr * 0.35); g.fill(); } }
    if (L.hs === 'long') { g.fillRect(x - hr * 1.12, hy - hr * 0.2, hr * 0.34, hr * 1.7); g.fillRect(x + hr * 0.78, hy - hr * 0.2, hr * 0.34, hr * 1.7); }
    g.fillRect(x - hr * 1.0, hy - hr * 0.2, hr * 0.16, hr * 0.42); g.fillRect(x + hr * 0.84, hy - hr * 0.2, hr * 0.16, hr * 0.42);      // sideburns
  }
  if (o.sil && !o.back) { g.fillStyle = '#ff2a2a'; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(x + s * hr * 0.36 + ex, hy, hr * 0.17, hr * 0.1, s * 0.3, 0, TAU); g.fill(); } }
  // arms
  const U = h * 0.17, Fa = h * 0.16, sh = (s) => [x + s * bw * 0.46, sy + h * 0.045], hands = {};
  for (const s of [-1, 1]) { const k = s < 0 ? 'l' : 'r', a = (s < 0 ? o.la : o.ra) ?? 0.18, e = (s < 0 ? o.le : o.re) ?? 0.1, [sx, sy2] = sh(s);
    const ex2 = sx + s * Math.sin(a) * U, ey = sy2 + Math.cos(a) * U, hx = ex2 + s * Math.sin(a + e) * Fa, hy2 = ey + Math.cos(a + e) * Fa;
    const sleeve = col(L.pat === 'sleeves2' ? L.top2 : L.top), aw = h * (0.08 + fat * 0.03);
    g.strokeStyle = L.bare ? skin : sleeve; g.lineWidth = aw; g.beginPath(); g.moveTo(sx, sy2); g.lineTo(ex2, ey); g.stroke();
    g.strokeStyle = L.long ? sleeve : skin; g.lineWidth = aw * 0.85; g.beginPath(); g.moveTo(ex2, ey); g.lineTo(hx, hy2); g.stroke();
    if (!L.long && !L.bare) { g.strokeStyle = sleeve; g.lineWidth = aw * 1.05; g.beginPath(); g.moveTo(sx, sy2); g.lineTo(sx + (ex2 - sx) * 0.5, sy2 + (ey - sy2) * 0.5); g.stroke(); }
    g.fillStyle = skin; g.beginPath(); g.arc(hx, hy2, h * 0.048, 0, TAU); g.fill(); hands[k] = [hx, hy2]; }
  g.restore(); return { ...hands, head: [x, hy], hr };
}

// ---- a person side on, walking or running on two legs (thigh, knee, shin, foot). Feet on y, h tall, facing o.dir.
// o.w: the stride phase (from pace()); o.run; o.legs [[thigh, knee], [thigh, knee]] to pose the legs (e.g. kneeling);
// o.arms: 'push' | 'carry' | [[upper, elbow], [upper, elbow]] (near, far) or swinging with the stride.
function side(g, L, x, y, h, o = {}) {
  flog('side', [x, y, h, o.w, o.arms, o.hop, o.lean, o.mouth, o.legs]);
  { const who = inkWho(lookRole(L));
    if (who) { const I = window.InkFolk, ppm = h / (L.ht || 1.75), d = o.w == null ? 0.3 * I.cycleLen(who, ppm) : o.w / Math.PI * h * (o.run ? 0.56 : 0.32);      // (how far the old stride had them go: the ink cycle keeps pace with it, so no sliding)
      const r = I.walk(g, who, x, y, ppm, { dir: o.dir || 1, ph: d / I.cycleLen(who, ppm), arms: o.arms || null, hop: o.hop, lean: o.lean ?? (o.run ? 0.14 : 0), sil: o.sil, vest: o.vest, apron: o.apron, lidl: o.lidl, mouth: o.mouth, away: o.away, toward: o.toward });
      if (r) return { ...r, hipY: y - h * 0.47 }; } }
  const d = o.dir || 1, fat = L.fat || 0, run = o.run || 0, w = o.w, L1 = h * 0.2, L2 = h * 0.19, foot = h * 0.035, hr = h * 0.125;
  const col = o.sil ? () => o.sil : (c) => c, skin = col(L.skin);
  let a1 = 0, a2 = 0, k1 = 0.04, k2 = 0.04;
  if (o.legs) [[a1, k1], [a2, k2]] = o.legs;
  else if (w != null) { const A = run ? 0.7 : 0.42, K = run ? 1.25 : 0.8; a1 = Math.sin(w) * A; a2 = -a1; k1 = Math.max(0, Math.cos(w)) * K + (run ? 0.25 : 0.06); k2 = Math.max(0, -Math.cos(w)) * K + (run ? 0.25 : 0.06); }
  const drop = (a, k) => Math.cos(a) * L1 + Math.cos(a - k) * L2, hipY = y - foot - Math.max(drop(a1, k1), drop(a2, k2)) - (o.hop || 0);
  const lean = o.lean ?? (run ? 0.14 : 0.04), cl = Math.cos(lean), sl = Math.sin(lean);
  const toW = (px, py) => [x + d * (px * cl - py * sl), hipY + px * sl + py * cl];      // body frame -> world
  g.save(); g.lineCap = 'round'; g.lineJoin = 'round'; g.translate(x, hipY); g.scale(d, 1);
  const lw = h * (0.09 + fat * 0.03), tw = h * (0.2 + fat * 0.17);
  const leg = (a, k, far) => { const kx = Math.sin(a) * L1, ky = Math.cos(a) * L1, fx = kx + Math.sin(a - k) * L2, fy = ky + Math.cos(a - k) * L2, sd = far ? 0.72 : 1;
    const bc = col(shade(L.bot, sd)), sc = o.sil ? o.sil : shade(L.skin, sd);
    g.strokeStyle = L.shorts ? sc : bc; g.lineWidth = lw * (L.shorts ? 0.85 : 1); g.beginPath(); g.moveTo(0, 0); g.lineTo(kx, ky); g.lineTo(fx, fy); g.stroke();
    if (L.shorts) { g.strokeStyle = bc; g.lineWidth = lw * 1.45; g.beginPath(); g.moveTo(0, 0); g.lineTo(kx * 0.78, ky * 0.78); g.stroke(); }
    g.fillStyle = col(shade(L.shoes || '#f5f5f5', sd)); g.save(); g.translate(fx, fy + foot * 0.4); g.rotate(Math.max(-0.5, Math.min(0.5, -(a - k) * 0.6 + (fy < drop(a, k) - 1 ? 0.25 : 0)))); g.beginPath(); g.ellipse(h * 0.03, 0, h * 0.075, foot, 0, 0, TAU); g.fill(); g.restore(); };
  const arm = (s, e, far) => { const sx = 0, sy = -h * 0.3, U = h * 0.165, Fa = h * 0.155, ex = sx + Math.sin(s) * U, ey = sy + Math.cos(s) * U, hx = ex + Math.sin(s + e) * Fa, hy = ey + Math.cos(s + e) * Fa, sd = far ? 0.72 : 1;
    const sleeve = col(shade(L.pat === 'sleeves2' ? L.top2 : L.top, sd)), sk = o.sil ? o.sil : shade(L.skin, sd), aw = h * (0.075 + fat * 0.025);
    g.strokeStyle = L.bare ? sk : sleeve; g.lineWidth = aw; g.beginPath(); g.moveTo(sx, sy); g.lineTo(ex, ey); g.stroke();
    g.strokeStyle = L.long ? sleeve : sk; g.lineWidth = aw * 0.85; g.beginPath(); g.moveTo(ex, ey); g.lineTo(hx, hy); g.stroke();
    g.fillStyle = sk; g.beginPath(); g.arc(hx, hy, h * 0.045, 0, TAU); g.fill(); return [hx, hy]; };
  let arms;
  if (o.arms === 'push') arms = [[1.25, 0.25], [1.15, 0.3]];
  else if (o.arms === 'carry') arms = [[0.7, 1.3], [0.6, 1.35]];
  else if (Array.isArray(o.arms)) arms = o.arms;
  else { const A = w == null ? 0 : run ? 0.9 : 0.5, sw = w == null ? 0 : Math.sin(w) * A; arms = [[-sw + 0.05, run ? 1.7 : 0.3], [sw + 0.05, run ? 1.7 : 0.3]]; }
  // far arm and leg, then the near leg (rotated frame for the arms)
  g.save(); g.rotate(lean); const hf = arm(arms[1][0], arms[1][1], 1); g.restore();
  leg(a2, k2, 1); leg(a1, k1, 0);
  g.save(); g.rotate(lean);
  if (L.hs === 'long') { g.fillStyle = col(L.hair); rr(g, -hr * 1.1, -h * 0.33 - hr * 2.1, hr * 1.4, hr * 2.6, hr * 0.6); g.fill(); }
  // the body
  const tp = () => { g.beginPath(); g.roundRect(-tw / 2, -h * 0.335, tw, h * 0.375, tw * 0.42); if (fat) g.ellipse(tw * 0.28, -h * 0.1, tw * 0.55, h * 0.14, 0, 0, TAU); };
  g.fillStyle = col(L.top); tp(); g.fill();
  if (!o.sil) { g.save(); tp(); g.clip(); pattern(g, L, -tw, -h * 0.34, tw * 2, h * 0.42);
    if (o.lidl) { g.fillStyle = '#ffd400'; g.fillRect(-tw, -h * 0.2, tw * 2, h * 0.035); g.fillStyle = '#e53935'; g.fillRect(-tw, -h * 0.165, tw * 2, h * 0.015); g.fillStyle = '#f4f4f4'; g.fillRect(tw * 0.1, -h * 0.29, tw * 0.3, h * 0.04); }
    if (o.vest) { g.fillStyle = o.vest; g.fillRect(-tw, -h * 0.34, tw * 2, h * 0.42); g.fillStyle = 'rgba(235,235,235,0.95)'; g.fillRect(-tw, -h * 0.12, tw * 2, h * 0.03); }
    if (o.apron) { g.fillStyle = o.apron; g.fillRect(tw * 0.15, -h * 0.26, tw, h * 0.32); }
    g.restore();
    if (fat) { g.fillStyle = skin; g.beginPath(); g.ellipse(tw * 0.38, h * 0.035, tw * 0.3, h * 0.022, -0.3, 0, TAU); g.fill(); } }
  // head (profile)
  const hx = h * 0.02, hy = -h * 0.335 - hr * 0.95;
  g.fillStyle = skin; g.fillRect(hx - hr * 0.35, hy + hr * 0.5, hr * 0.6, hr * 0.7);
  if (L.hs === 'mullet') { g.fillStyle = col(L.hair); rr(g, hx - hr * 1.05, hy, hr * 0.8, hr * 1.5, hr * 0.35); g.fill(); }
  g.fillStyle = skin; g.beginPath(); g.arc(hx, hy, hr, 0, TAU); g.fill(); g.beginPath(); g.arc(hx + hr * 0.95, hy + hr * 0.12, hr * 0.2, 0, TAU); g.fill();      // nose
  if (!o.sil) {
    if (L.beard) { g.save(); g.fillStyle = L.beard; if (L.bs === 'stubble') g.globalAlpha = 0.33; else if (L.bs === 'patchy') g.globalAlpha = 0.7;
      if (L.bs === 'goatee') { g.beginPath(); g.arc(hx + hr * 0.62, hy + hr * 0.72, hr * 0.24, 0, TAU); g.fill(); }
      else { g.beginPath(); g.moveTo(hx - hr * 0.25, hy + hr * 0.1); g.quadraticCurveTo(hx - hr * 0.2, hy + hr * 1.05, hx + hr * 0.55, hy + hr * 1.02); g.quadraticCurveTo(hx + hr * 0.95, hy + hr * 0.85, hx + hr * 0.95, hy + hr * 0.45); g.lineTo(hx + hr * 0.25, hy + hr * 0.38); g.closePath(); g.fill(); }
      g.restore(); }
    g.fillStyle = skin; g.beginPath(); g.arc(hx - hr * 0.12, hy + hr * 0.08, hr * 0.22, 0, TAU); g.fill(); g.fillStyle = shade(L.skin, 0.85); g.beginPath(); g.arc(hx - hr * 0.12, hy + hr * 0.08, hr * 0.1, 0, TAU); g.fill();      // ear
    if (L.shades) { g.fillStyle = '#111'; rr(g, hx + hr * 0.22, hy - hr * 0.28, hr * 0.62, hr * 0.34, hr * 0.12); g.fill(); g.fillRect(hx - hr * 0.1, hy - hr * 0.2, hr * 0.35, hr * 0.07); }
    else { g.fillStyle = '#fff'; g.beginPath(); g.ellipse(hx + hr * 0.5, hy - hr * 0.08, hr * 0.17, hr * 0.23, 0, 0, TAU); g.fill(); g.fillStyle = '#1a1a1a'; g.beginPath(); g.arc(hx + hr * 0.57, hy - hr * 0.05, hr * 0.1, 0, TAU); g.fill(); }
    if (L.glasses) { g.strokeStyle = '#222'; g.lineWidth = hr * 0.09; g.beginPath(); g.arc(hx + hr * 0.5, hy - hr * 0.06, hr * 0.27, 0, TAU); g.moveTo(hx + hr * 0.23, hy - hr * 0.1); g.lineTo(hx - hr * 0.1, hy - hr * 0.05); g.stroke(); }
    if (o.brows) { g.strokeStyle = '#2a1a0a'; g.lineWidth = hr * 0.12; g.beginPath(); g.moveTo(hx + hr * 0.3, hy - hr * (0.42 + o.brows * 0.1)); g.lineTo(hx + hr * 0.72, hy - hr * (0.4 - o.brows * 0.12)); g.stroke(); }
    mouthAt(g, o.mouth || 'smile', hx + hr * 0.68, hy + hr * 0.5, hr * 0.8, L.lips || '#5a1a14');
  } else { g.fillStyle = '#ff2a2a'; g.beginPath(); g.ellipse(hx + hr * 0.55, hy - hr * 0.05, hr * 0.18, hr * 0.1, 0.25, 0, TAU); g.fill(); }
  // hair
  g.fillStyle = col(L.hair);
  if (L.cap) { g.fillRect(hx - hr * 0.6, hy - hr * 0.3, hr * 0.5, hr * 0.6); g.fillStyle = col(L.cap); g.beginPath(); g.arc(hx, hy - hr * 0.2, hr * 1.04, PI, TAU); g.fill(); g.fillStyle = col(shade(L.cap, 0.75)); rr(g, hx + hr * 0.3, hy - hr * 0.32, hr * 1.1, hr * 0.2, hr * 0.1); g.fill(); }
  else if (L.hs !== 'bald') {
    g.beginPath(); g.arc(hx, hy, hr * 1.06, PI * 0.62, PI * 1.92); g.quadraticCurveTo(hx + hr * 0.4, hy - hr * (L.hs === 'tucked' ? 0.75 : 0.5), hx - hr * 0.05, hy - hr * 0.3); g.quadraticCurveTo(hx - hr * 0.4, hy - hr * 0.05, hx - hr * 0.5, hy + hr * 0.75); g.fill();
    if (L.hs === 'curls') for (let i = 0; i <= 6; i++) { const a = PI * 0.75 + i * PI * 0.17; g.beginPath(); g.arc(hx + Math.cos(a) * hr * 0.98, hy + Math.sin(a) * hr * 0.98, hr * 0.27, 0, TAU); g.fill(); }
    if (L.hs === 'curtains') { g.beginPath(); g.moveTo(hx + hr * 0.1, hy - hr * 0.95); g.quadraticCurveTo(hx + hr * 0.95, hy - hr * 0.7, hx + hr * 0.95, hy - hr * 0.05); g.quadraticCurveTo(hx + hr * 0.6, hy - hr * 0.5, hx + hr * 0.1, hy - hr * 0.4); g.fill(); }
  }
  g.restore();
  g.restore();
  // the near arm last, in front of the body
  g.save(); g.lineCap = 'round'; g.translate(x, hipY); g.scale(d, 1); g.rotate(lean); const hn2 = arm(arms[0][0], arms[0][1], 0); g.restore();
  return { n: toW(...hn2), f: toW(...hf), head: toW(hx, hy), hr, hipY };
}
// someone lying flat (head to the left or right): a body
function lying(g, L, x, y, h, o = {}) { g.save(); g.translate(x, y); g.rotate((o.headRight ? 1 : -1) * PI / 2); front(g, L, 0, h * 0.06, h, { dead: 1, mouth: 'o', la: 0.9, ra: 1.3, ...o }); g.restore(); }

// ---- props
function burger(g, x, y, s, a = 0, green = 0) {
  g.save(); g.translate(x, y); g.rotate(a); const k = s / 40;
  g.fillStyle = '#d98c3a'; rr(g, -20 * k, 4 * k, 40 * k, 8 * k, 4 * k); g.fill();
  g.fillStyle = green ? '#6b8e23' : '#5a2d14'; rr(g, -21 * k, -2 * k, 42 * k, 8 * k, 4 * k); g.fill();
  if (!green) { g.fillStyle = '#ffc928'; g.beginPath(); g.moveTo(-19 * k, -2 * k); g.lineTo(19 * k, -2 * k); g.lineTo(10 * k, 4 * k); g.lineTo(2 * k, 0); g.closePath(); g.fill(); }
  g.fillStyle = green ? '#9ccc65' : '#4caf50'; for (let i = -3; i <= 3; i++) { g.beginPath(); g.arc(i * 6 * k, -3 * k, 3.4 * k, 0, TAU); g.fill(); }
  g.fillStyle = '#e8a04a'; g.beginPath(); g.ellipse(0, -5 * k, 20 * k, 12 * k, 0, PI, TAU); g.fill();
  g.fillStyle = '#fff2c8'; for (const [sx, sy] of [[-9, -11], [-2, -14], [6, -12], [12, -9]]) { g.beginPath(); g.ellipse(sx * k, sy * k, 1.6 * k, 1 * k, 0.4, 0, TAU); g.fill(); }
  g.restore();
}
function pint(g, x, y, s, col = '#e8a317') {      // bottom centre (x, y), s tall
  const w = s * 0.62; g.fillStyle = 'rgba(220,235,255,0.35)'; g.beginPath(); g.moveTo(x - w / 2, y - s); g.lineTo(x + w / 2, y - s); g.lineTo(x + w * 0.4, y); g.lineTo(x - w * 0.4, y); g.closePath(); g.fill();
  g.fillStyle = col; g.beginPath(); g.moveTo(x - w * 0.46, y - s * 0.82); g.lineTo(x + w * 0.46, y - s * 0.82); g.lineTo(x + w * 0.38, y - 1); g.lineTo(x - w * 0.38, y - 1); g.closePath(); g.fill();
  g.fillStyle = '#fff8e6'; rr(g, x - w / 2, y - s, w, s * 0.2, 2); g.fill(); g.fillStyle = 'rgba(255,255,255,0.4)'; g.fillRect(x - w * 0.3, y - s * 0.75, w * 0.1, s * 0.6);
}
function pie(g, x, y, s) { g.fillStyle = '#c9862e'; g.beginPath(); g.ellipse(x, y, s, s * 0.45, 0, 0, TAU); g.fill(); g.fillStyle = '#e8b060'; g.beginPath(); g.ellipse(x, y - s * 0.12, s * 0.86, s * 0.34, 0, 0, TAU); g.fill(); g.strokeStyle = '#a0601e'; g.lineWidth = s * 0.08; for (const dx of [-0.3, 0, 0.3]) { g.beginPath(); g.moveTo(x + dx * s - s * 0.1, y - s * 0.2); g.lineTo(x + dx * s + s * 0.1, y - s * 0.05); g.stroke(); } }
function chips(g, x, y, s) { g.fillStyle = '#ffd23a'; for (let i = 0; i < 6; i++) { g.save(); g.translate(x - s * 0.3 + i * s * 0.12, y - s * 0.5); g.rotate((i - 2.5) * 0.12); g.fillRect(-s * 0.05, -s * 0.35, s * 0.1, s * 0.6); g.restore(); } g.fillStyle = '#d32f2f'; g.beginPath(); g.moveTo(x - s * 0.42, y - s * 0.55); g.lineTo(x + s * 0.42, y - s * 0.55); g.lineTo(x + s * 0.32, y); g.lineTo(x - s * 0.32, y); g.closePath(); g.fill(); g.fillStyle = '#ffd23a'; g.beginPath(); g.arc(x, y - s * 0.3, s * 0.1, 0, TAU); g.fill(); }
function plate(g, x, y, w) { g.fillStyle = '#f4f4f4'; g.beginPath(); g.ellipse(x, y, w / 2, w * 0.14, 0, 0, TAU); g.fill(); g.strokeStyle = '#c8c8c8'; g.lineWidth = 1; g.beginPath(); g.ellipse(x, y - 0.5, w * 0.34, w * 0.09, 0, 0, TAU); g.stroke(); }
function shout(g, txt, x, y, size = 20, col = '#ffd400', rot = -0.06) {
  g.save(); g.translate(x, y); g.rotate(rot); g.font = `900 ${size}px ${F}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  g.strokeStyle = '#1a1030'; g.lineWidth = size * 0.24; g.strokeText(txt, 0, 0); g.fillStyle = col; g.fillText(txt, 0, 0); g.restore();
}
function pill(g, txt, x, y, size = 13, bg = 'rgba(8,12,40,0.88)', fg = '#fff3d6', edge = '#f5c242') {
  g.save(); g.font = `900 ${size}px ${F}`; const w = g.measureText(txt).width + size * 1.2, hh = size * 1.6;
  rr(g, x - w / 2, y - hh / 2, w, hh, hh / 2); g.fillStyle = bg; g.fill(); if (edge) { g.strokeStyle = edge; g.lineWidth = 1.5; g.stroke(); }
  g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, x, y + 0.5); g.restore(); return w;
}
function speech(g, txt, x, y, size = 12, tailX = x, tailY = y + 20) {
  g.save(); g.font = `900 ${size}px ${F}`; const w = g.measureText(txt).width + size * 1.1, hh = size * 1.7;
  g.fillStyle = '#fff'; g.strokeStyle = '#1a1030'; g.lineWidth = 2; g.beginPath(); g.moveTo(x - 5, y + hh / 2 - 1); g.lineTo(tailX, tailY); g.lineTo(x + 6, y + hh / 2 - 1); g.closePath(); g.fill(); g.stroke();
  rr(g, x - w / 2, y - hh / 2, w, hh, 7); g.fill(); g.stroke(); g.fillRect(x - 4, y + hh / 2 - 3, 9, 3);
  g.fillStyle = '#1a1030'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, x, y + 0.5); g.restore();
}
function shadow(g, x, y, w) { g.fillStyle = 'rgba(0,0,0,0.25)'; g.beginPath(); g.ellipse(x, y, w, w * 0.2, 0, 0, TAU); g.fill(); }
function puff(g, x, y, r, a, col = '220,210,200') { g.fillStyle = `rgba(${col},${a})`; g.beginPath(); g.arc(x, y, r, 0, TAU); g.arc(x + r * 0.7, y + r * 0.2, r * 0.7, 0, TAU); g.arc(x - r * 0.7, y + r * 0.25, r * 0.65, 0, TAU); g.fill(); }
function bar(g, x, y, w, h, k, col, bg = 'rgba(0,0,0,0.55)') { rr(g, x, y, w, h, h / 2); g.fillStyle = bg; g.fill(); if (k > 0) { rr(g, x + 1.5, y + 1.5, Math.max(h - 3, (w - 3) * k), h - 3, (h - 3) / 2); g.fillStyle = col; g.fill(); } g.strokeStyle = 'rgba(255,255,255,0.7)'; g.lineWidth = 1; rr(g, x, y, w, h, h / 2); g.stroke(); }
function bulbs(g, x0, x1, y, sag, t, step = 26) { g.strokeStyle = '#222'; g.lineWidth = 1.2; g.beginPath(); for (let x = x0; x <= x1; x += 4) { const u = fr((x - x0) / 120); g.lineTo(x, y + Math.sin(u * PI) * sag); } g.stroke();
  for (let x = x0 + 10; x < x1; x += step) { const u = fr((x - x0) / 120), by = y + Math.sin(u * PI) * sag + 4, on = 0.75 + 0.25 * Math.sin(t * 3 + x); g.fillStyle = `rgba(255,214,120,${0.18 * on})`; g.beginPath(); g.arc(x, by, 8, 0, TAU); g.fill(); g.fillStyle = `rgba(255,226,150,${on})`; g.beginPath(); g.arc(x, by, 3, 0, TAU); g.fill(); } }
function frame(g, x, y, w, h, inner) { g.fillStyle = '#c9a24a'; g.fillRect(x - 3, y - 3, w + 6, h + 6); g.fillStyle = inner; g.fillRect(x, y, w, h); }

// ---- the pub's lounge (the Oysterfleet), dark or lit, filling the whole canvas
function lounge(g, V, t, floorY, dark) {
  const wall = g.createLinearGradient(0, V.y0, 0, floorY); wall.addColorStop(0, dark ? '#1a1430' : '#5a1f2a'); wall.addColorStop(1, dark ? '#2a1c2a' : '#7a2a30'); g.fillStyle = wall; g.fillRect(V.x0, V.y0, V.w, floorY - V.y0);
  g.fillStyle = dark ? 'rgba(255,255,255,0.03)' : 'rgba(255,220,160,0.07)'; for (let x = Math.floor(V.x0 / 18) * 18; x < V.x1; x += 18) g.fillRect(x, V.y0, 7, floorY - V.y0);      // wallpaper stripes
  g.fillStyle = dark ? '#24161a' : '#4a2814'; g.fillRect(V.x0, floorY - 34, V.w, 34); g.fillStyle = dark ? '#3a2416' : '#7a4a22'; g.fillRect(V.x0, floorY - 36, V.w, 4);      // panelling
  g.fillStyle = 'rgba(0,0,0,0.2)'; for (let x = Math.floor(V.x0 / 40) * 40 + 6; x < V.x1; x += 40) rr(g, x, floorY - 30, 30, 24, 3), g.fill();
  const fl = g.createLinearGradient(0, floorY, 0, V.y1); fl.addColorStop(0, dark ? '#2a1a10' : '#6b4020'); fl.addColorStop(1, dark ? '#150c08' : '#3a2210'); g.fillStyle = fl; g.fillRect(V.x0, floorY, V.w, V.y1 - floorY);
  g.strokeStyle = 'rgba(0,0,0,0.25)'; g.lineWidth = 1; for (let y = floorY + 8; y < V.y1; y += 9 + (y - floorY) * 0.15) { g.beginPath(); g.moveTo(V.x0, y); g.lineTo(V.x1, y); g.stroke(); }
  if (V.y0 < -4) { g.fillStyle = dark ? '#100c18' : '#3a1418'; g.fillRect(V.x0, V.y0, V.w, -V.y0 - 2); g.fillStyle = dark ? '#2a1a12' : '#5a3418'; for (let x = Math.floor(V.x0 / 80) * 80; x < V.x1; x += 80) g.fillRect(x, V.y0, 12, -V.y0); g.fillRect(V.x0, -6, V.w, 6); }
}

const NEW_MODE_ART = {
  // THE WHOLE SQUAD: Ronnie eating at the table while the lads take turns to have a go; the next attack counting down
  everyone: {
    sc: { gy: 196, ppm: 48, hz: -120 },
    bg(g, V, { v }) {
      lounge(g, V, 0, 140, 0);
      frame(g, 24, 34, 40, 30, '#3a5a3a'); g.fillStyle = '#e8d8a0'; g.beginPath(); g.arc(44, 52, 7, 0, TAU); g.fill();
      frame(g, 258, 30, 36, 44, '#2a3a6a'); g.fillStyle = '#d32f2f'; g.fillRect(270, 40, 12, 26);
      // (more of the lounge: windows onto the street with their curtains, wall lamps, a dartboard, the fruit machine, the carpet)
      for (const x of [118, 172]) { g.fillStyle = '#f2efe6'; g.fillRect(x - 2, 34, 34, 44); const sk = g.createLinearGradient(0, 36, 0, 76); sk.addColorStop(0, '#8ec0ec'); sk.addColorStop(1, '#d8ecfa'); g.fillStyle = sk; g.fillRect(x, 36, 30, 40);
        g.fillStyle = '#9aa0a8'; g.fillRect(x, 62, 30, 14); g.fillStyle = 'rgba(255,255,255,0.7)'; g.fillRect(x + 14, 36, 2, 40); g.fillRect(x, 55, 30, 2); g.fillStyle = '#6a1a24'; g.fillRect(x - 8, 30, 8, 52); g.fillRect(x + 30, 30, 8, 52); g.fillStyle = 'rgba(0,0,0,0.2)'; g.fillRect(x - 5, 30, 1.5, 52); g.fillRect(x + 33, 30, 1.5, 52); g.fillStyle = '#c9a24a'; g.fillRect(x - 10, 28, 50, 2.5); }
      for (const x of [76, 226]) { const gl = g.createRadialGradient(x, 40, 1, x, 40, 22); gl.addColorStop(0, 'rgba(255,214,150,0.5)'); gl.addColorStop(1, 'rgba(255,214,150,0)'); g.fillStyle = gl; g.fillRect(x - 22, 18, 44, 44); g.fillStyle = '#c9a24a'; g.fillRect(x - 1, 42, 2, 6); g.fillStyle = '#f5e6c0'; g.beginPath(); g.moveTo(x - 5, 42); g.lineTo(x + 5, 42); g.lineTo(x + 3, 34); g.lineTo(x - 3, 34); g.fill(); }
      { const cx = 240, cy = 72; g.fillStyle = '#2a1a10'; g.beginPath(); g.arc(cx, cy, 11, 0, TAU); g.fill(); for (let i = 0; i < 20; i++) { g.fillStyle = i % 2 ? '#111' : '#efe6cc'; g.beginPath(); g.moveTo(cx, cy); g.arc(cx, cy, 9, i / 20 * TAU, (i + 1) / 20 * TAU); g.fill(); }
        g.strokeStyle = '#c62828'; g.lineWidth = 1.2; g.beginPath(); g.arc(cx, cy, 8.4, 0, TAU); g.stroke(); g.beginPath(); g.arc(cx, cy, 5, 0, TAU); g.stroke(); g.fillStyle = '#2e7d32'; g.beginPath(); g.arc(cx, cy, 1.6, 0, TAU); g.fill(); }
      g.fillStyle = '#2a2240'; rr(g, 298, 92, 24, 48, 3); g.fill(); g.fillStyle = '#ffd54f'; g.fillRect(302, 98, 16, 9); g.fillStyle = '#111'; for (let i = 0; i < 3; i++) g.fillRect(303 + i * 5, 110, 4, 8); g.fillStyle = '#e53935'; g.beginPath(); g.arc(310, 124, 2.5, 0, TAU); g.fill();
      g.fillStyle = 'rgba(214,170,60,0.12)'; for (let y = 146, r = 0; y < 200; y += 10, r++) for (let x = Math.floor(V.x0 / 20) * 20 + (r % 2) * 10; x < V.x1; x += 20) { g.beginPath(); g.ellipse(x, y, 3.5, 1.2, 0, 0, TAU); g.fill(); }
    },
    draw(g, V, t, { v }) {
      // Dylan at the dartboard, having a throw
      { const u = fr(t * 0.6), arm = u < 0.35 ? -1.4 + u / 0.35 * 1.2 : u < 0.5 ? -0.2 + (u - 0.35) / 0.15 * 2.0 : 1.8 - (u - 0.5) * 0.6; const dp = S_(g, LOOK.dylan, 212, 144, { dir: 1, arms: [[arm, 0.9 - Math.min(1, u * 2) * 0.8], [0.3, 0.3]], mouth: 'flat', lean: 0.06 });
        if (u > 0.5 && u < 0.62) { const q = (u - 0.5) / 0.12; g.fillStyle = '#333'; g.fillRect(dp.n[0] + (236 - dp.n[0]) * q, dp.n[1] + (72 - dp.n[1]) * q, 4, 1.2); } else if (u >= 0.62) { g.fillStyle = '#333'; g.fillRect(235, 70, 4, 1.2); } }
      bulbs(g, V.x0, V.x1, 6, 10, t);
      // Oliver at the back, filming it all; Chloe with a salad bowl
      const oh = front(g, LOOK.oliver, 262, 142, sz(LOOK.oliver, 142), { la: 0.2, ra: 2.2 + Math.sin(t * 5) * 0.12, re: -0.9 + Math.sin(t * 5) * 0.2, bob: Math.sin(t * 2.6) * 0.8, look: -1, mouth: 'open' });
      g.fillStyle = '#222'; rr(g, oh.r[0] - 6, oh.r[1] - 12, 11, 15, 2); g.fill(); const fl = Math.max(0, 1 - fr(t * 0.5) * 5); if (fl > 0) { g.fillStyle = `rgba(255,255,255,${fl})`; g.beginPath(); g.arc(oh.r[0] - 1, oh.r[1] - 9, 3 + fl * 6, 0, TAU); g.fill(); }
      const ch = front(g, LOOK.chloe, 96, 140, sz(LOOK.chloe, 140), { la: 0.75, ra: 0.75 + Math.sin(t * 3) * 0.08, le: -0.9, re: -0.9 + Math.sin(t * 3) * 0.15, bob: Math.sin(t * 1.9) * 0.7, look: 1, mouth: 'o', brows: -1 });
      g.fillStyle = '#e8e8e8'; g.beginPath(); g.ellipse(96, (ch.l[1] + ch.r[1]) / 2 - 3, 13, 6, 0, 0, PI); g.fill(); g.fillStyle = '#4caf50'; for (let i = 0; i < 5; i++) { g.beginPath(); g.arc(88 + i * 4, (ch.l[1] + ch.r[1]) / 2 - 4 - (i % 2) * 2, 3, 0, TAU); g.fill(); }
      // Ronnie, burger at his mouth
      const chomp = Math.sin(t * 9) > 0;
      const rh = front(g, LOOK.ronnie, 160, 196, sz(LOOK.ronnie, 196), { la: 0.55, le: -0.9, ra: 0.35, re: -2.5, mouth: chomp ? 'open' : 'smile', look: 0 });
      burger(g, rh.r[0] + 2, rh.r[1] - 4, 26, -0.25);
      if (chomp) { g.fillStyle = '#e0a04a'; for (let i = 0; i < 5; i++) { const a = i * 1.3 + t * 6; g.fillRect(rh.head[0] + Math.cos(a) * 14, rh.head[1] + rh.hr * 0.6 + Math.sin(a) * 6, 2.5, 2.5); } }
      // the table and its food
      g.fillStyle = '#5a3418'; g.fillRect(96, 160, 8, 36); g.fillRect(216, 160, 8, 36); g.fillStyle = '#8a5428'; rr(g, 84, 148, 152, 14, 4); g.fill(); g.fillStyle = '#a8682e'; g.fillRect(84, 148, 152, 4);
      plate(g, 120, 146, 34); burger(g, 120, 140, 22); plate(g, 196, 146, 34); pie(g, 196, 142, 12); chips(g, 158, 148, 22); pint(g, 222, 148, 20);
      // Lewis: the SIUUU (a jump, a spin of the arms), on the left
      const ph = fr(t * 0.55), up = ph < 0.4 ? Math.sin(ph / 0.4 * PI) * 22 : 0, arms = ph < 0.4 ? 2.6 : 0.55;
      shadow(g, 40, 194, 18); front(g, LOOK.lewis, 40, 192 - up, sz(LOOK.lewis, 192), { la: arms, ra: arms, mouth: 'open', brows: 0.5, look: 0.5 });
      if (ph < 0.55) shout(g, 'SIUUU!', 44, 82 - up * 0.5, 16, '#fff', -0.1);
      // Noah coming in for a tackle from the right (running on the spot, then lunging)
      const nl = fr(t * 0.4), lx = 292 - (nl < 0.5 ? nl * 2 : 2 - nl * 2) * 22;
      side(g, LOOK.noah, lx, 194, sz(LOOK.noah, 194), { dir: -1, run: 1, w: t * 11, mouth: 'open', brows: 1 });
      // a pie on its way in
      const u = fr(t * 0.45), px = 300 - u * 130, py = 60 + Math.sin(u * PI) * -24 + u * 10; if (u < 0.92) pie(g, px, py, 8);
      // the countdown to the next attack
      const n = 5 - Math.floor(fr(t / 5) * 5); pill(g, `NEXT ATTACK 0:0${n}`, 160, 16, 13, n === 1 ? 'rgba(160,20,20,0.92)' : 'rgba(8,12,40,0.88)');
    },
  },

  // RUN THE PUB: behind the bar at the Oysterfleet. Pints sliding, punters waving, a scrap to break up, a kid on the loose
  runpub: {
    sc: { gy: 196, ppm: 48 },
    bg(g, V, { v }) {
      const busy = v === 'runpub1' ? 1 : v === 'runpub3' ? 3 : 2;
      g.fillStyle = '#3a2214'; g.fillRect(V.x0, V.y0, V.w, 120 - V.y0); g.fillStyle = 'rgba(255,200,120,0.08)'; g.fillRect(V.x0, V.y0, V.w, 100 - V.y0);
      // shelves of bottles right across, a TV in the middle
      const bc = ['#2e7d32', '#c62828', '#f9a825', '#6a1b9a', '#1565c0', '#d4af37', '#00838f'];
      for (const sy of [46, 82].concat(V.y0 < 0 ? [10] : [])) { g.fillStyle = '#5a3820'; g.fillRect(V.x0, sy, V.w, 5); for (let x = Math.floor(V.x0 / 17) * 17; x < V.x1; x += 17) { if (sy === 46 && x > 112 && x < 200) continue; const i = Math.abs(Math.round(x / 17 + sy)); g.fillStyle = bc[i % bc.length]; rr(g, x + 4, sy - 20, 9, 20, 3); g.fill(); g.fillRect(x + 7, sy - 27, 3, 8); g.fillStyle = 'rgba(255,255,255,0.3)'; g.fillRect(x + 6, sy - 17, 2, 12); } }
      g.fillStyle = '#111'; rr(g, 118, 8, 84, 46, 4); g.fill(); g.fillStyle = busy === 3 ? '#2e7d32' : busy === 1 ? '#1a2850' : '#3a6aa0'; g.fillRect(122, 12, 76, 38);
      // (the bar's lights: downlights on the bottles, the optics, a beer towel and drip trays along the top, the brass foot rail, the panels' grain)
      for (const x of [40, 280]) { const gl = g.createRadialGradient(x, 0, 2, x, 30, 70); gl.addColorStop(0, 'rgba(255,220,160,0.32)'); gl.addColorStop(1, 'rgba(255,220,160,0)'); g.fillStyle = gl; g.fillRect(x - 70, V.y0, 140, 110 - V.y0); }
      g.fillStyle = 'rgba(255,255,255,0.08)'; for (let x = Math.floor(V.x0 / 17) * 17; x < V.x1; x += 17) { g.fillRect(x + 3, 30, 1.5, 12); g.fillRect(x + 3, 66, 1.5, 12); }
    },
    draw(g, V, t, { v }) {
      const busy = v === 'runpub1' ? 1 : v === 'runpub3' ? 3 : 2;
      if (busy === 3) { g.strokeStyle = '#fff'; g.lineWidth = 1; g.beginPath(); g.moveTo(160, 12); g.lineTo(160, 50); g.stroke(); g.beginPath(); g.arc(160, 31, 7, 0, TAU); g.stroke(); g.fillStyle = '#fff'; g.beginPath(); g.arc(140 + sn(t, 2, 14), 26 + sn(t, 3, 6), 2.2, 0, TAU); g.fill(); for (let i = 0; i < 6; i++) { g.fillStyle = i % 2 ? '#d32f2f' : '#1565c0'; g.fillRect(128 + i * 12 + sn(t + i, 2, 2), 36 + (i % 3) * 3, 3, 5); } }
      else if (busy === 1) { g.fillStyle = '#fff6c8'; g.beginPath(); g.arc(186, 22, 5, 0, TAU); g.fill(); g.fillStyle = '#1a2850'; g.beginPath(); g.arc(189, 20, 4.5, 0, TAU); g.fill(); g.fillStyle = '#fff'; g.font = `900 7px ${F}`; g.textAlign = 'center'; g.fillText('QUIZ 9PM', 150, 34); }
      else { g.fillStyle = '#7ac070'; g.fillRect(122, 36, 76, 14); g.fillStyle = '#fff'; g.beginPath(); g.arc(150 + sn(t, 1.5, 20), 40, 2, 0, TAU); g.fill(); }
      if (busy === 3) { const cols = ['#d32f2f', '#fff', '#1565c0']; for (let x = Math.floor(V.x0 / 22) * 22, i = 0; x < V.x1; x += 22, i++) { g.fillStyle = cols[Math.abs(i) % 3]; g.beginPath(); g.moveTo(x, 2); g.lineTo(x + 18, 2); g.lineTo(x + 9, 15 + sn(t + i, 3, 2)); g.fill(); } }
      // the bar staff: Chloe with a tray, Ronnie on the pump, Aidan on the till
      const sway = sn(t, 3, 0.12), pull = 0.5 + 0.5 * Math.sin(t * 3);
      const ch = front(g, LOOK.chloe, 54, 150, sz(LOOK.chloe, 150), { la: 0.2, ra: 1.45 + sway, re: -1.45, look: 1, mouth: 'smile' }); g.fillStyle = '#b0b4ba'; g.beginPath(); g.ellipse(ch.r[0] + 6, ch.r[1] - 2, 16, 3.5, 0, 0, TAU); g.fill(); pint(g, ch.r[0], ch.r[1] - 3, 14); pint(g, ch.r[0] + 12, ch.r[1] - 3, 14, '#2a1208');
      const rh = front(g, LOOK.ronnie, 158, 150, sz(LOOK.ronnie, 150), { la: 0.25, ra: 1.0 + pull * 0.35, re: -0.5, apron: '#1a1a1a', mouth: busy === 3 ? 'open' : 'grin', look: 0.6 });
      const ah = front(g, LOOK.aidan, 268, 150, sz(LOOK.aidan, 150), { la: 0.6, le: -1.2 + Math.sin(t * 2.2) * 0.12, ra: 0.35 + Math.sin(t * 1.7) * 0.12, bob: Math.sin(t * 1.4) * 0.9, look: -1, mouth: busy === 3 ? 'o' : 'smile', brows: busy === 3 ? -1 : 0 }); void ah;
      g.fillStyle = '#2a2e36'; rr(g, 284, 104, 30, 22, 3); g.fill(); g.fillStyle = '#7ad06a'; g.fillRect(288, 108, 22, 7);      // (the till)
      // the counter
      g.fillStyle = '#6b3a1a'; g.fillRect(V.x0, 128, V.w, 46); g.fillStyle = 'rgba(0,0,0,0.25)'; for (let x = Math.floor(V.x0 / 46) * 46 + 6; x < V.x1; x += 46) rr(g, x, 138, 38, 30, 4), g.fill();
      g.fillStyle = '#a8662e'; g.fillRect(V.x0, 122, V.w, 9); g.fillStyle = '#d4af37'; g.fillRect(V.x0, 131, V.w, 2);
      // the pumps: Ronnie's hand on the middle one, pulling
      for (const [x, c] of [[rh.r[0] - 22, '#111'], [rh.r[0] + 22, '#ffb050']]) { g.fillStyle = '#c0c4ca'; g.fillRect(x - 2, 104, 4, 19); g.fillStyle = c; rr(g, x - 5, 88, 10, 18, 3); g.fill(); g.fillStyle = '#fff'; g.fillRect(x - 3, 94, 6, 3); }
      g.strokeStyle = '#c0c4ca'; g.lineWidth = 4; g.beginPath(); g.moveTo(rh.r[0], 122); g.lineTo(rh.r[0], rh.r[1] + 6); g.stroke(); g.fillStyle = '#6ad06a'; rr(g, rh.r[0] - 5, rh.r[1] - 8, 10, 16, 3); g.fill(); g.fillStyle = SKN.fair; g.beginPath(); g.arc(rh.r[0], rh.r[1], 5, 0, TAU); g.fill();
      pint(g, rh.r[0] - 2 + 8, 123, 18, pull > 0.5 ? '#e8a317' : '#f0c060');
      // a pint sliding down the bar
      const u = fr(t * 0.5), px = 196 + u * 80; pint(g, px, 123, 20, '#e8a317'); g.strokeStyle = 'rgba(255,255,255,0.5)'; g.lineWidth = 1.5; for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(px - 10, 110 + i * 5); g.lineTo(px - 22, 110 + i * 5); g.stroke(); }
      // the floor and the punters (from behind), waving for service
      g.fillStyle = '#4a2c18'; g.fillRect(V.x0, 174, V.w, V.y1 - 174);
      const ps = [punter('#2e7d32', '#c8a050'), punter('#6a1b9a', '#111', SKN.warm), punter('#1565c0', '#5a3a1e'), punter('#ef6c00', '#2a1a0a', SKN.tan), punter('#00838f', '#8a4a1e')];
      const spots = busy === 1 ? [84] : busy === 2 ? [40, 120, 214] : [10, 76, 142, 208, 300];
      spots.forEach((x, i) => { const wave = (i + Math.floor(t)) % 2 === 0; front(g, ps[i % 5], x, 290, sz(ps[i % 5], 290), { back: 1, la: 0.3, ra: wave ? 2.7 + sn(t, 8, 0.25) : 0.3, bob: sn(t + i, 3, 1) }); });
      if (busy >= 2) { // a scrap to break up, in a cloud
        const cx = 286, cy = 176; for (let i = 0; i < 5; i++) puff(g, cx - 16 + i * 8 + sn(t, 9 + i, 2), cy + sn(t, 7 + i, 3), 10, 0.85, '235,230,220');
        g.fillStyle = SKN.light; g.beginPath(); g.arc(cx - 20 + sn(t, 10, 5), cy - 12, 4, 0, TAU); g.fill(); g.fillStyle = SKN.warm; g.beginPath(); g.arc(cx + 18 + sn(t, 11, 5), cy - 8, 4, 0, TAU); g.fill(); g.fillStyle = '#222'; g.beginPath(); g.ellipse(cx + 4 + sn(t, 8, 6), cy + 12, 6, 3, 0, 0, TAU); g.fill();
        shout(g, 'OI!', cx, cy - 26, 13, '#ff5a3d');
      }
      if (busy === 3) { const kid = punter('#ffeb3b', '#c8a050', SKN.light, { bot: '#1565c0', shorts: 1, ht: 1.05 }), k = pace(t, 140, 180, 50, sz(kid, 197), 1); side(g, kid, k.x, 197, sz(kid, 197), { dir: k.dir, run: 1, w: k.w, mouth: 'grin' }); }
      pill(g, busy === 1 ? 'QUIET NIGHT' : busy === 2 ? 'FRIDAY NIGHT' : 'CUP FINAL', 260, 14, 10);
    },
  },

  // IMPOSTER: the pub after dark. The faithful do their jobs; one of them is not what they seem. A body. REPORT IT.
  imposter: {
    sc: { gy: 196, ppm: 48, hz: -150 },
    bg(g, V, { v }) {
      const nI = Number(String(v || '').slice(8)) || 1, two = nI > 1;
      lounge(g, V, 0, 142, 1);
      // (more of the lounge at night: a window and its moonlight, the tables with their chairs up, a dartboard)
      g.fillStyle = '#2a2236'; g.fillRect(94, 40, 40, 50); g.fillStyle = '#0e1430'; g.fillRect(97, 43, 34, 44); g.fillStyle = 'rgba(200,220,255,0.85)'; g.beginPath(); g.arc(122, 52, 4, 0, TAU); g.fill(); g.fillStyle = '#2a2236'; g.fillRect(113, 43, 2, 44); g.fillRect(97, 64, 34, 2);
      g.fillStyle = 'rgba(160,190,255,0.07)'; g.beginPath(); g.moveTo(97, 87); g.lineTo(131, 87); g.lineTo(190, 200); g.lineTo(110, 200); g.fill();
      for (const x of [150, 236]) { g.fillStyle = '#1c120e'; g.fillRect(x - 18, 118, 36, 4); g.fillRect(x - 2, 122, 4, 20); g.fillRect(x - 10, 140, 20, 2); g.strokeStyle = '#1c120e'; g.lineWidth = 2; for (const d of [-1, 1]) { g.beginPath(); g.moveTo(x + d * 6, 118); g.lineTo(x + d * 6, 106); g.lineTo(x + d * 16, 106); g.lineTo(x + d * 16, 96); g.moveTo(x + d * 6, 112); g.lineTo(x + d * 16, 112); g.stroke(); } }
      { const cx = 186, cy = 62; g.fillStyle = '#15100c'; g.beginPath(); g.arc(cx, cy, 9, 0, TAU); g.fill(); g.strokeStyle = 'rgba(200,190,170,0.35)'; g.lineWidth = 1; for (const r of [7, 4]) { g.beginPath(); g.arc(cx, cy, r, 0, TAU); g.stroke(); } }
    },
    draw(g, V, t, { v }) {
      const nI = Number(String(v || '').slice(8)) || 1, two = nI > 1;
      // Ethan wiping down a table at the back (his job)
      { const ep = F_(g, LOOK.ethan, 150, 146, { la: 0.3, ra: 1.0 + sn(t, 4, 0.25), re: -0.3 + sn(t, 4, 0.3), look: 1, bob: sn(t, 2, 0.6), mouth: 'flat' }); g.fillStyle = '#e0e0e0'; g.fillRect(ep.r[0] - 4, ep.r[1] - 2, 8, 4); }
      // the lamp, flickering
      const fl = (Math.sin(t * 23) * Math.sin(t * 6.1) > 0.8) ? 0.35 : 1;
      g.strokeStyle = '#111'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(160, V.y0); g.lineTo(160, 14); g.stroke(); g.fillStyle = '#3a3a2a'; g.beginPath(); g.moveTo(150, 22); g.lineTo(170, 22); g.lineTo(164, 12); g.lineTo(156, 12); g.fill();
      const cone = g.createRadialGradient(160, 22, 4, 160, 120, 130); cone.addColorStop(0, `rgba(255,230,160,${0.4 * fl})`); cone.addColorStop(1, 'rgba(255,230,160,0)'); g.fillStyle = cone; g.beginPath(); g.moveTo(152, 22); g.lineTo(60, V.y1); g.lineTo(260, V.y1); g.lineTo(168, 22); g.fill();
      // the LAST ORDERS bell, the fuse box
      g.fillStyle = '#d4af37'; g.save(); g.translate(286, 22); g.rotate(sn(t, 4, 0.25)); g.beginPath(); g.moveTo(-9, 18); g.quadraticCurveTo(-8, 3, 0, 3); g.quadraticCurveTo(8, 3, 9, 18); g.closePath(); g.fill(); g.fillStyle = '#8a6a1a'; g.beginPath(); g.arc(0, 19, 2, 0, TAU); g.fill(); g.restore(); g.fillStyle = '#8a6a1a'; g.fillRect(278, 18, 16, 3);
      g.fillStyle = '#5a6270'; rr(g, 14, 50, 32, 42, 3); g.fill(); g.fillStyle = '#2a2f38'; for (let i = 0; i < 3; i++) g.fillRect(19 + i * 9, 58, 5, 14); g.fillStyle = Math.sin(t * 5) > 0 ? '#39ff14' : '#ff3030'; g.beginPath(); g.arc(40, 84, 2.5, 0, TAU); g.fill();
      // Harry on the fuse box job, a bar above him filling
      const hh = side(g, LOOK.harry, 64, 192, sz(LOOK.harry, 192), { dir: -1, arms: [[2.3, 0.4 + sn(t, 6, 0.3)], [1.2, 1.0]], mouth: 'flat' }); void hh;
      bar(g, hh.head[0] - 24, hh.head[1] - (hh.hr || 10) - 16, 48, 7, fr(t * 0.18), '#39ff14');      // (above his head)
      // a body on the floor (Connor), Aidan pointing: REPORT!
      lying(g, LOOK.connor, 254, 190, sz(LOOK.connor, 190), { la: 0.25, ra: 0.25 });
      g.strokeStyle = 'rgba(255,255,255,0.5)'; g.setLineDash([4, 4]); g.lineWidth = 1.5; g.beginPath(); g.ellipse(218, 187, 46, 11, 0, 0, TAU); g.stroke(); g.setLineDash([]);
      const ad = side(g, LOOK.aidan, 292, 192, sz(LOOK.aidan, 192), { dir: -1, arms: [[2.0 + Math.sin(t * 4) * 0.25, 0.1], [0.3, 0.3 + Math.sin(t * 2) * 0.15]], mouth: 'open', brows: -1 }); void ad;
      shout(g, 'REPORT!', 266, 70 + sn(t, 8, 2), 16, '#ff4040', 0.06);
      // Dylan carrying a crate across, the imposter creeping behind him with a knife
      const k = pace(t, 100, 176, 18, 84);
      const dy = side(g, LOOK.dylan, k.x, 196, sz(LOOK.dylan, 196), { dir: k.dir, w: k.w, arms: 'carry' }); g.fillStyle = '#8a5a2a'; rr(g, dy.n[0] - 10, dy.n[1] - 12, 20, 14, 2); g.fill(); g.fillStyle = '#3a2214'; g.fillRect(dy.n[0] - 8, dy.n[1] - 7, 16, 2);
      const ix = k.x - k.dir * 34, ih = side(g, LOOK.noah, ix, 196, sz(LOOK.noah, 196), { dir: k.dir, w: k.w * 0.9, sil: '#15132a', lean: 0.25, legs: null, arms: [[0.4, 0.2], [-0.9, -0.5]] });
      // the knife behind their back
      g.save(); g.translate(ih.f[0], ih.f[1]); g.rotate(k.dir > 0 ? 2.6 : -2.6); g.fillStyle = '#3a2a1a'; rr(g, -2, -2, 4, 8, 1.5); g.fill(); g.fillStyle = '#dfe6ee'; g.beginPath(); g.moveTo(-2, 6); g.lineTo(2, 6); g.lineTo(0, 18); g.closePath(); g.fill(); g.restore();
      if (two) { // the second one, peeking round the door frame
        g.fillStyle = '#2a2238'; g.fillRect(196, 50, 30, 92); g.fillStyle = '#3a2416'; g.fillRect(193, 46, 3, 96); g.fillRect(226, 46, 3, 96); g.fillRect(193, 46, 36, 4);
        const pk = 4 + Math.max(0, Math.sin(t * 1.2)) * 10; g.save(); g.beginPath(); g.rect(196, 50, 30, 92); g.clip(); front(g, LOOK.alfie, 202 + pk, 142, sz(LOOK.alfie, 142), { sil: '#07050c', look: 1 }); g.restore(); }
      if (fl < 1) { g.fillStyle = 'rgba(0,0,10,0.45)'; g.fillRect(V.x0, V.y0, V.w, V.h); }
      pill(g, nI > 1 ? nI + ' IMPOSTERS' : '1 IMPOSTER', 160, 16, 13, 'rgba(60,8,8,0.9)', '#ffd0d0', '#ff4040');
    },
  },

  // PROP HUNT: the seeker (Oliver, toy blaster) checks things that look off; a gnome, a bin and a keg are hiding mates
  prophunt: {
    sc: { gy: 196, ppm: 48, hz: -40 },
    bg(g, V, { v }) {
      const sky = g.createLinearGradient(0, V.y0, 0, 110); sky.addColorStop(0, '#2a2a6a'); sky.addColorStop(1, '#e8906a'); g.fillStyle = sky; g.fillRect(V.x0, V.y0, V.w, 110 - V.y0);
      g.fillStyle = '#fff3c0'; g.beginPath(); g.arc(262, 40, 12, 0, TAU); g.fill();
      g.fillStyle = '#6a4a2a'; g.fillRect(V.x0, 62, V.w, 50); g.fillStyle = '#5a3a1e'; for (let x = Math.floor(V.x0 / 22) * 22; x < V.x1; x += 22) { g.fillRect(x, 58, 20, 54); g.fillStyle = '#4a2e16'; g.fillRect(x + 20, 58, 2, 54); g.fillStyle = '#5a3a1e'; }
      const gr = g.createLinearGradient(0, 110, 0, V.y1); gr.addColorStop(0, '#4a8a3a'); gr.addColorStop(1, '#2a5a22'); g.fillStyle = gr; g.fillRect(V.x0, 110, V.w, V.y1 - 110);
      g.fillStyle = 'rgba(255,255,255,0.06)'; for (let x = Math.floor(V.x0 / 30) * 30; x < V.x1; x += 30) g.fillRect(x, 110, 15, V.y1 - 110);
      // (the beer garden beyond the fence: trees, the octagon bar's roof, picnic benches, the parasols)
      g.fillStyle = '#2a3a2a'; for (let x = Math.floor(V.x0 / 26) * 26; x < V.x1; x += 26) { g.beginPath(); g.arc(x + 13, 60 - (Math.abs(x * 7) % 9), 16, 0, TAU); g.fill(); }
      g.fillStyle = '#3a2416'; g.beginPath(); g.moveTo(14, 64); g.lineTo(40, 38); g.lineTo(86, 38); g.lineTo(112, 64); g.fill(); g.fillStyle = '#5a3a22'; g.fillRect(36, 36, 54, 3); g.fillStyle = '#ffd890'; g.fillRect(56, 44, 14, 6);
      for (const [x, y, s] of [[200, 124, 1], [96, 120, 0.8]]) { g.fillStyle = '#7a5230'; g.fillRect(x - 22 * s, y - 8 * s, 44 * s, 3 * s); g.fillRect(x - 26 * s, y - 2 * s, 52 * s, 2.5 * s); g.strokeStyle = '#5a3a1e'; g.lineWidth = 2 * s; g.beginPath(); g.moveTo(x - 16 * s, y - 8 * s); g.lineTo(x - 22 * s, y + 6 * s); g.moveTo(x + 16 * s, y - 8 * s); g.lineTo(x + 22 * s, y + 6 * s); g.stroke(); }
      g.fillStyle = '#c62828'; g.beginPath(); g.moveTo(178, 96); g.quadraticCurveTo(200, 84, 222, 96); g.fill(); g.fillStyle = '#eee'; g.fillRect(199, 96, 2, 20);
      g.fillStyle = 'rgba(255,255,255,0.55)'; g.fillRect(V.x0, 112, V.w, 2); g.fillStyle = '#6a3a1a'; for (let x = Math.floor(V.x0 / 40) * 40 + 10; x < V.x1; x += 40) { g.fillStyle = '#4a8a3a'; g.beginPath(); g.arc(x, 112, 5, PI, 0); g.fill(); g.fillStyle = '#e57373'; g.beginPath(); g.arc(x + 2, 109, 1.6, 0, TAU); g.fill(); }
    },
    draw(g, V, t, { v }) {
      // Chloe, already found, watching from a bench with a drink
      { const cp = F_(g, LOOK.chloe, 214, 128, { la: 0.3, ra: 1.9 + Math.max(0, Math.sin(t * 1.2)) * 0.7, re: -1.6, look: -1, mouth: Math.sin(t * 1.2) > 0.7 ? 'o' : 'smile', bob: sn(t, 1.8, 0.4) }); pint(g, cp.r[0], cp.r[1] + 1, 7, '#e57373'); }
      bulbs(g, V.x0, V.x1, 62, 10, t);
      // the seeker walks the back, checking
      const k = pace(t, 70, 250, 26, 82), sx = k.x;
      const ol = side(g, LOOK.oliver, sx, 154, sz(LOOK.oliver, 154), { dir: k.dir, w: k.w, arms: [[1.5, 0.05], [1.35, 0.15]], mouth: 'flat', brows: 0.6 });
      // his toy blaster (orange and yellow foam), pointing the way he walks
      g.save(); g.translate(ol.n[0], ol.n[1]); g.scale(k.dir, 1); g.fillStyle = '#ff8f00'; rr(g, -4, -6, 24, 9, 3); g.fill(); g.fillStyle = '#ffd400'; rr(g, 18, -4, 8, 5, 2); g.fill(); g.fillStyle = '#1e88e5'; g.fillRect(-2, 2, 6, 7); g.restore();
      bar(g, sx - 18, ol.head[1] - 22, 36, 6, 0.7 - 0.2 * fr(t * 0.1), '#39ff14');
      // the props along the front: a keg, a plant, a gnome, a wheelie bin, a box, a cone
      const props = [[28, 'keg'], [80, 'plant'], [138, 'gnome'], [196, 'box'], [244, 'bin'], [294, 'cone']];
      for (const [x, kind] of props) {
        const y = 190, hid = kind === 'gnome' || kind === 'bin' || kind === 'keg', away = (sx < x) !== (k.dir < 0) ? 0 : 1;      // the seeker's back is to it?
        const hop = kind === 'gnome' && away ? Math.abs(Math.sin(t * 8)) * 6 : 0;
        shadow(g, x, y + 2, 18);
        if (kind === 'keg') { g.fillStyle = '#9aa2ac'; rr(g, x - 16, y - 40, 32, 40, 6); g.fill(); g.fillStyle = '#6a727c'; g.fillRect(x - 16, y - 32, 32, 4); g.fillRect(x - 16, y - 10, 32, 4); g.fillStyle = '#c0c8d2'; g.fillRect(x - 10, y - 38, 4, 34); }
        if (kind === 'plant') { g.fillStyle = '#b5562a'; g.beginPath(); g.moveTo(x - 13, y - 22); g.lineTo(x + 13, y - 22); g.lineTo(x + 9, y); g.lineTo(x - 9, y); g.fill(); g.fillStyle = '#2e7d32'; for (let i = 0; i < 7; i++) { g.beginPath(); g.ellipse(x - 12 + i * 4, y - 32 - (i % 3) * 7, 4, 11, (i - 3) * 0.25, 0, TAU); g.fill(); } }
        if (kind === 'gnome') { const gy = y - hop; g.fillStyle = '#1565c0'; g.beginPath(); g.moveTo(x - 10, gy); g.lineTo(x + 10, gy); g.lineTo(x + 7, gy - 16); g.lineTo(x - 7, gy - 16); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(x - 8, gy - 14); g.quadraticCurveTo(x, gy - 2, x + 8, gy - 14); g.lineTo(x + 6, gy - 20); g.lineTo(x - 6, gy - 20); g.fill();
          g.fillStyle = SKN.light; g.beginPath(); g.arc(x, gy - 22, 6, 0, TAU); g.fill(); g.fillStyle = '#d32f2f'; g.beginPath(); g.moveTo(x - 7, gy - 24); g.lineTo(x + 7, gy - 24); g.lineTo(x + 2, gy - 42); g.closePath(); g.fill(); g.fillStyle = '#ffb0a0'; g.beginPath(); g.arc(x, gy - 20, 1.8, 0, TAU); g.fill(); }
        if (kind === 'box') { g.fillStyle = '#c8955a'; g.fillRect(x - 16, y - 26, 32, 26); g.fillStyle = '#a8753a'; g.fillRect(x - 16, y - 26, 32, 4); g.fillStyle = '#e0c090'; g.fillRect(x - 3, y - 26, 6, 26); }
        if (kind === 'bin') { const lid = away ? Math.max(0, Math.sin(t * 2)) * 0.5 : 0; g.fillStyle = '#1b5e20'; rr(g, x - 15, y - 42, 30, 42, 3); g.fill(); g.fillStyle = '#111'; g.beginPath(); g.arc(x - 10, y, 4, 0, TAU); g.arc(x + 10, y, 4, 0, TAU); g.fill();
          g.save(); g.translate(x + 16, y - 42); g.rotate(-lid); g.fillStyle = '#2e7d32'; rr(g, -33, -5, 34, 6, 2); g.fill(); g.restore();
          if (lid > 0.12) { g.fillStyle = '#fff'; for (const dx of [-5, 5]) { g.beginPath(); g.arc(x + dx, y - 44, 3, 0, TAU); g.fill(); } g.fillStyle = '#111'; for (const dx of [-5, 5]) { g.beginPath(); g.arc(x + dx + sn(t, 3, 1), y - 44, 1.4, 0, TAU); g.fill(); } } }
        if (kind === 'cone') { g.fillStyle = '#ff6d00'; g.beginPath(); g.moveTo(x - 11, y); g.lineTo(x + 11, y); g.lineTo(x + 2, y - 34); g.lineTo(x - 2, y - 34); g.fill(); g.fillStyle = '#fff'; g.fillRect(x - 7, y - 20, 14, 5); g.fillStyle = '#ff6d00'; g.fillRect(x - 14, y - 3, 28, 4); }
        if (hid && kind === 'keg' && Math.sin(t * 1.3) > 0.85) { g.fillStyle = '#fff'; for (const dx of [-5, 5]) { g.beginPath(); g.arc(x + dx, y - 26, 3.2, 0, TAU); g.fill(); } g.fillStyle = '#111'; for (const dx of [-5, 5]) { g.beginPath(); g.arc(x + dx, y - 26, 1.5, 0, TAU); g.fill(); } }
      }
      // the gnome taunts; a dart into the wrong thing costs the seeker
      if (fr(t * 0.35) < 0.4) speech(g, 'HONK!', 138, 112, 10, 140, 142);
      const du = fr(t * 0.5); if (du < 0.5) { const dx = 80, dy0 = 150, sxx = ol.n[0], syy = ol.n[1], q = du / 0.5, xx = sxx + (dx - sxx) * q, yy = syy + (dy0 - syy) * q; g.fillStyle = '#ff8f00'; rr(g, xx - 5, yy - 1.5, 10, 3, 1.5); g.fill(); g.fillStyle = '#ffd400'; g.fillRect(xx + (dx > sxx ? 4 : -6), yy - 2, 2, 4); }
      else if (du < 0.8) shout(g, '-10', 80, 128 - (du - 0.5) * 30, 13, '#ff4040', 0);
    },
  },

  // SEARCH & DESTROY: one bomb (a plain bomb), two teams. An attacker plants it on site A while a defender peeks
  snd: {
    sc: { gy: 196, ppm: 48 },
    bg(g, V, { v }) {
      g.fillStyle = '#5a4038'; g.fillRect(V.x0, V.y0, V.w, 120 - V.y0);
      for (let y = Math.floor(V.y0 / 10) * 10, r = 0; y < 120; y += 10, r++) for (let x = Math.floor(V.x0 / 24) * 24 + (r % 2) * 12; x < V.x1; x += 24) { g.fillStyle = (x * 7 + y * 3) % 5 === 0 ? '#6e4e44' : '#644238'; g.fillRect(x + 1, y + 1, 22, 8); }
      const fl = g.createLinearGradient(0, 120, 0, V.y1); fl.addColorStop(0, '#5a5a5e'); fl.addColorStop(1, '#2e2e34'); g.fillStyle = fl; g.fillRect(V.x0, 120, V.w, V.y1 - 120);
      g.strokeStyle = 'rgba(0,0,0,0.25)'; g.lineWidth = 1; for (let x = Math.floor(V.x0 / 40) * 40; x < V.x1; x += 40) { g.beginPath(); g.moveTo(x, 120); g.lineTo(x + (x - 160) * 0.6, V.y1); g.stroke(); }
      // site A painted on the floor (GUN GAME hasn't one)
      if (v !== 'gungame') { g.save(); g.translate(150, 172); g.scale(1, 0.32); for (let i = 0; i < 24; i++) { g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, 60, i / 24 * TAU, (i + 1) / 24 * TAU); g.closePath(); g.fillStyle = i % 2 ? '#111' : '#ffd400'; g.fill(); } g.beginPath(); g.arc(0, 0, 52, 0, TAU); g.fillStyle = 'rgba(200,20,20,0.7)'; g.fill(); g.restore();
      g.fillStyle = 'rgba(255,255,255,0.85)'; g.font = `900 13px ${F}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('A', 196, 172); }
      // crates and a barrel
      for (const [x, y, s] of [[262, 150, 40], [282, 112, 30]]) { g.fillStyle = '#8a5a2a'; g.fillRect(x, y, s, s); g.strokeStyle = '#5a3a1a'; g.lineWidth = 3; g.strokeRect(x + 1.5, y + 1.5, s - 3, s - 3); g.beginPath(); g.moveTo(x, y); g.lineTo(x + s, y + s); g.stroke(); }
      g.fillStyle = '#2e5aa0'; rr(g, 10, 116, 28, 40, 4); g.fill(); g.fillStyle = '#1e3a70'; g.fillRect(10, 124, 28, 3); g.fillRect(10, 144, 28, 3);
      // (the back of the pub: a roller shutter, pipes, a high window, the site's arrow sprayed on the wall, hazard paint, an extinguisher)
      g.fillStyle = '#7a7e86'; g.fillRect(196, 44, 58, 76); g.fillStyle = 'rgba(0,0,0,0.18)'; for (let y = 47; y < 120; y += 4) g.fillRect(196, y, 58, 1); g.fillStyle = '#4a4e56'; g.fillRect(192, 40, 66, 5); g.fillRect(222, 112, 6, 3);
      g.strokeStyle = '#6a6e76'; g.lineWidth = 3; g.beginPath(); g.moveTo(V.x0, 14); g.lineTo(186, 14); g.lineTo(186, 120); g.stroke(); g.lineWidth = 2; g.strokeStyle = '#8a5a3a'; g.beginPath(); g.moveTo(V.x0, 22); g.lineTo(V.x1, 22); g.stroke();
      g.fillStyle = '#2a2a30'; g.fillRect(86, 28, 30, 16); g.fillStyle = 'rgba(255,230,160,0.55)'; g.fillRect(88, 30, 26, 12); g.fillStyle = '#2a2a30'; g.fillRect(100, 30, 2, 12);
      if (v !== 'gungame') { g.save(); g.translate(60, 70); g.rotate(-0.06); g.fillStyle = 'rgba(255,212,0,0.85)'; g.font = `900 22px ${F}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('A', 0, 0); g.fillRect(14, -2, 20, 4); g.beginPath(); g.moveTo(40, 0); g.lineTo(32, -7); g.lineTo(32, 7); g.fill(); g.restore(); }
      for (let x = Math.floor(V.x0 / 12) * 12; x < V.x1; x += 12) { g.fillStyle = (Math.abs(x) / 12) % 2 ? '#1a1a1a' : '#e0b000'; g.beginPath(); g.moveTo(x, 120); g.lineTo(x + 12, 120); g.lineTo(x + 8, 125); g.lineTo(x - 4, 125); g.fill(); }
      g.fillStyle = '#c62828'; rr(g, 52, 96, 8, 20, 3); g.fill(); g.fillStyle = '#222'; g.fillRect(53, 92, 6, 5);
    },
    draw(g, V, t, { v }) {
      // the swinging bulb
      const a = sn(t, 1.4, 0.22), bx = 150 + Math.sin(a) * 40, by = Math.cos(a) * 40; g.strokeStyle = '#222'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(150, V.y0); g.lineTo(150, 0); g.lineTo(bx, by); g.stroke();
      const cone = g.createRadialGradient(bx, by, 2, bx, by + 90, 110); cone.addColorStop(0, 'rgba(255,230,160,0.35)'); cone.addColorStop(1, 'rgba(255,230,160,0)'); g.fillStyle = cone; g.beginPath(); g.moveTo(bx, by); g.lineTo(bx - 80, V.y1); g.lineTo(bx + 80, V.y1); g.fill(); g.fillStyle = '#ffecaa'; g.beginPath(); g.arc(bx, by + 4, 4, 0, TAU); g.fill();
      // GUN GAME: Alfie, down to the ping pong bat, after somebody who's still got a gun; the ladder, nearly done
      if (v === 'gungame') {
        const x = 96 + sn(t, 0.9, 14), al = side(g, LOOK.alfie, x, 190, sz(LOOK.alfie, 190), { dir: 1, run: 1, w: t * 9, arms: [[2.3 + sn(t, 7, 0.35), 0.25], [-0.4, 0.8]], mouth: 'open', brows: 1 }); ggBat(g, al.n[0] + 3, al.n[1] - 9, 11, 0.4 + sn(t, 7, 0.35));
        const ex = 214 + sn(t, 0.9, 20, 1), et = side(g, LOOK.ethan, ex, 190, sz(LOOK.ethan, 190), { dir: 1, run: 1, w: t * 9.5 + 1, look: -1, arms: [[1.3, 0.2], [1.1, 0.4]], mouth: 'open' }); g.save(); g.translate(et.n[0], et.n[1]); g.fillStyle = '#2a2e36'; rr(g, -8, -6, 34, 7, 2); g.fill(); g.fillStyle = '#15171c'; g.fillRect(-14, -5, 8, 10); g.fillRect(4, 0, 5, 9); g.fillRect(26, -5, 8, 3); g.restore();
        const n = 14, w = 13, at = 11 + Math.floor(t / 1.6) % 3; for (let i = 0; i < n; i++) { g.fillStyle = i < at ? '#f0b440' : i === at ? '#fff3d6' : 'rgba(6,10,34,0.75)'; rr(g, 160 - n * w / 2 + i * w + 1, 27, w - 2, 7, 3); g.fill(); } pill(g, at === 13 ? 'LAST GUN' : `GUN ${at + 1} OF 14`, 160, 14, 12); return;
      }
      // the attacker (red team), knelt, planting: a plain bomb with a timer
      const kn = side(g, LOOK.alfie, 128, 182, sz(LOOK.alfie, 182), { dir: 1, legs: [[1.45, 1.45], [0.05, 1.6]], lean: 0.35, arms: [[1.0, 0.5 + sn(t, 10, 0.15)], [0.8, 0.7]], mouth: 'flat', brows: 1 });
      { const r = kn.hr || 9; g.fillStyle = '#d32f2f'; g.fillRect(kn.head[0] - r * 0.8, kn.head[1] - r * 0.3, r * 1.5, r * 0.2); }      // (red team headband)
      const bmx = 172, bmy = 172; g.fillStyle = '#1a1a1a'; g.beginPath(); g.arc(bmx, bmy - 13, 13, 0, TAU); g.fill(); g.fillStyle = 'rgba(255,255,255,0.25)'; g.beginPath(); g.arc(bmx - 5, bmy - 18, 4, 0, TAU); g.fill();
      g.fillStyle = '#333'; g.fillRect(bmx - 3, bmy - 30, 6, 5); g.strokeStyle = '#8a6a3a'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(bmx, bmy - 30); g.quadraticCurveTo(bmx + 6, bmy - 38, bmx + 10, bmy - 34); g.stroke();
      g.fillStyle = '#0a0a0a'; rr(g, bmx - 12, bmy - 16, 24, 11, 2); g.fill(); g.fillStyle = '#ff2a2a'; g.font = `900 8px ${F}`; g.fillText(`0:${String(40 - Math.floor(fr(t / 10) * 10)).padStart(2, '0')}`, bmx, bmy - 10);
      if (Math.sin(t * 8) > 0) { g.fillStyle = '#ff3030'; g.beginPath(); g.arc(bmx + 9, bmy - 22, 2, 0, TAU); g.fill(); }
      { const by = kn.head[1] - (kn.hr || 10) - 16; bar(g, kn.head[0] - 30, by, 60, 7, fr(t * 0.2), '#ffd400'); g.fillStyle = '#fff'; g.font = `900 8px ${F}`; g.fillText('PLANTING', kn.head[0], by - 8); }      // (above his head)
      // the defender (blue), peeking round the crates, gun up
      const pk = Math.max(0, Math.sin(t * 1.1)) * 12;
      const df = side(g, LOOK.ethan, 300 - pk, 190, sz(LOOK.ethan, 190), { dir: -1, arms: [[1.5, 0.05], [1.35, 0.2]], mouth: 'flat' });
      g.fillStyle = '#1565c0'; g.fillRect(df.head[0] - 9, df.head[1] - 9, 18, 4);
      g.save(); g.translate(df.n[0], df.n[1]); g.scale(-1, 1); g.fillStyle = '#2a2e36'; rr(g, -8, -6, 34, 7, 2); g.fill(); g.fillStyle = '#15171c'; g.fillRect(-14, -5, 8, 10); g.fillRect(4, 0, 5, 9); g.fillRect(26, -5, 8, 3); g.restore();
      // a team-mate running in from the left
      const rk = pace(t, 30, 84, 40, 62, 1); const rm = side(g, LOOK.noah, rk.x, 196, sz(LOOK.noah, 196), { dir: rk.dir, run: 1, w: rk.w, mouth: 'open' }); { const r = rm.hr || 7; g.fillStyle = '#d32f2f'; g.fillRect(rm.head[0] - r * 0.8, rm.head[1] - r * 0.3, r * 1.5, r * 0.2); }
      // the score
      pill(g, 'ATTACK 3 – 2 DEFEND', 160, 16, 13);
    },
  },

  // BOSS FIGHT: a giant Lewis has dropped out of the sky. Everyone lobs food at him; his health bar goes down
  boss: {
    giant: 1,
    sc: { gy: 196, ppm: 26 },
    bg(g, V, { v }) {
      const sky = g.createLinearGradient(0, V.y0, 0, 150); sky.addColorStop(0, '#3a1a4a'); sky.addColorStop(0.6, '#c8502a'); sky.addColorStop(1, '#f0a050'); g.fillStyle = sky; g.fillRect(V.x0, V.y0, V.w, 150 - V.y0);
      g.fillStyle = 'rgba(40,16,30,0.55)'; for (let x = Math.floor(V.x0 / 50) * 50; x < V.x1; x += 50) { const hb = 30 + ((x * 13) % 40); g.fillRect(x, 150 - hb, 44, hb); }
      const gr = g.createLinearGradient(0, 150, 0, V.y1); gr.addColorStop(0, '#4a6a2a'); gr.addColorStop(1, '#2a3a1a'); g.fillStyle = gr; g.fillRect(V.x0, 150, V.w, V.y1 - 150);
      // (it's landed by the Oysterfleet: the pub on the skyline with its lights on, lamp posts, the car park's tarmac and bays, the crater)
      g.fillStyle = '#c0703a'; g.beginPath(); g.moveTo(V.x0, 112); g.lineTo(40, 96); g.lineTo(112, 96); g.lineTo(130, 112); g.fill(); g.fillStyle = '#1e1e22'; g.fillRect(V.x0, 110, 128 - V.x0, 30); g.fillStyle = '#8a3a2a'; g.fillRect(V.x0, 138, 128 - V.x0, 12);
      g.fillStyle = '#ffd890'; for (const x of [10, 34, 82, 106]) { g.fillRect(x, 116, 9, 8); g.fillRect(x, 140, 9, 7); } g.fillStyle = '#d4af37'; g.font = `900 5px Georgia, serif`; g.textAlign = 'center'; g.fillText('OYSTERFLEET', 64, 126);
      for (const x of [146, 292]) { g.fillStyle = '#2a2a30'; g.fillRect(x - 1, 104, 2, 46); g.fillRect(x - 1, 104, 8, 2); const gl = g.createRadialGradient(x + 6, 107, 1, x + 6, 107, 12); gl.addColorStop(0, 'rgba(255,230,170,0.8)'); gl.addColorStop(1, 'rgba(255,230,170,0)'); g.fillStyle = gl; g.fillRect(x - 6, 95, 24, 24); }
      g.fillStyle = '#4a4c52'; g.fillRect(V.x0, 158, V.w, V.y1 - 158); g.fillStyle = '#5a7a3a'; g.fillRect(V.x0, 150, V.w, 8); g.strokeStyle = 'rgba(255,255,255,0.6)'; g.lineWidth = 1; for (let x = -60; x < 420; x += 44) { g.beginPath(); g.moveTo(160 + (x - 160) * 0.6, 160); g.lineTo(x, 200); g.stroke(); }
      g.fillStyle = 'rgba(20,16,14,0.55)'; g.beginPath(); g.ellipse(168, 186, 62, 9, 0, 0, TAU); g.fill(); g.strokeStyle = 'rgba(20,16,14,0.7)'; g.lineWidth = 1.2; for (const a of [0.2, 1.1, 2.3, 3.0, 3.9, 5.2]) { g.beginPath(); g.moveTo(168 + Math.cos(a) * 60, 186 + Math.sin(a) * 9); g.lineTo(168 + Math.cos(a) * 82, 186 + Math.sin(a) * 13); g.stroke(); }
    },
    draw(g, V, t, { v }) {
      // Noah, on the far side, winding up a throw
      { const u = fr(t * 0.5 + 0.15), arm = u < 0.3 ? -1.2 + u / 0.3 * 3.6 : 2.4 - (u - 0.3) * 2; S_(g, LOOK.noah, 248, 196, { dir: -1, arms: [[arm, 0.3], [0.4, 0.3]], mouth: 'open', brows: 1 }); }
      // the giant, stomping on the spot
      const st = fr(t * 0.6), lift = [st < 0.5 ? Math.sin(st * 2 * PI) * 10 : 0, st >= 0.5 ? Math.sin((st - 0.5) * 2 * PI) * 10 : 0], hit = fr(t * 0.5) > 0.82;
      shadow(g, 168, 184, 50);
      const gl = front(g, LOOK.lewis, 168, 184, 146, { la: 2.4 + sn(t, 3, 0.15), ra: 2.5 + sn(t, 3.3, 0.15), le: -0.4, re: -0.4, brows: 1, mouth: hit ? 'o' : 'roar', bob: -Math.max(...lift) * 0.3, lift, look: sn(t, 0.7, 1) });
      void gl; for (const [i, sx] of [[0, 150], [1, 186]]) if (lift[i] < 1 && lift[i ? 0 : 1] > 4) puff(g, sx + (i ? 10 : -10), 182, 6, 0.5, '200,180,150');
      if (hit) { shout(g, '-25', 212, 104, 14, '#ff5a3d', 0.1); }
      // the boss's health, in three phases
      const hp = 0.62 - fr(t * 0.05) * 0.25; g.fillStyle = '#fff3d6'; g.font = `900 11px ${F}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('GIANT LEWIS · PHASE 2', 160, 8); bar(g, 70, 16, 180, 8, hp, '#e83030'); g.fillStyle = 'rgba(255,255,255,0.8)'; g.fillRect(130, 17, 1.5, 6); g.fillRect(190, 17, 1.5, 6);
      // the lads at his feet, throwing
      const thr = (x, L, dir, ph) => { const u = fr(t * 0.5 + ph), arm = u < 0.3 ? -1.2 + u / 0.3 * 3.6 : 2.4 - (u - 0.3) * 2; const p = side(g, L, x, 196, sz(L, 196), { dir, arms: [[arm, 0.3], [0.4, 0.3]], mouth: 'open', brows: 1 }); return { p, u }; };
      const a = thr(40, LOOK.ronnie, 1, 0), b = thr(282, LOOK.chloe, -1, 0.35), c = thr(80, LOOK.harry, 1, 0.65);
      for (const [q, tx, ty, kind] of [[a, 150, 110, 'b'], [b, 186, 100, 'p'], [c, 160, 120, 'b']]) { if (q.u > 0.3) { const s = Math.min(1, (q.u - 0.3) / 0.52), x0 = q.p.n[0], y0 = q.p.n[1], x = x0 + (tx - x0) * s, y = y0 + (ty - y0) * s - Math.sin(s * PI) * 34; if (s < 1) kind === 'b' ? burger(g, x, y, 14, s * 6) : pie(g, x, y, 6); } else { kind === 'b' ? burger(g, q.p.n[0], q.p.n[1] - 4, 12) : pie(g, q.p.n[0], q.p.n[1] - 2, 5); } }
    },
  },

  // EAT-OFF: sixty seconds, everything on the table. Ronnie and Alfie racing (ranked: three of them, ratings on)
  eatoff: {
    sc: { gy: 196, ppm: 48 },
    bg(g, V, { v }) {
      const ranked = v === 'bulkoffr';
      g.fillStyle = '#5a0f1a'; g.fillRect(V.x0, V.y0, V.w, 150 - V.y0);
      for (let x = Math.floor(V.x0 / 16) * 16; x < V.x1; x += 16) { const c = g.createLinearGradient(x, 0, x + 16, 0); c.addColorStop(0, '#7a1424'); c.addColorStop(0.5, '#a01e30'); c.addColorStop(1, '#6a1020'); g.fillStyle = c; g.fillRect(x, V.y0, 16, 150 - V.y0); }      // the curtain
      g.fillStyle = '#d4af37'; g.fillRect(V.x0, 0, V.w, 4); const bn = ['#d32f2f', '#fff', '#1565c0', '#ffd400']; for (let x = Math.floor(V.x0 / 20) * 20, i = 0; x < V.x1; x += 20, i++) { g.fillStyle = bn[Math.abs(i) % 4]; g.beginPath(); g.moveTo(x, 4); g.lineTo(x + 16, 4); g.lineTo(x + 8, 16); g.fill(); }
      for (const sx of [70, 250]) { const c = g.createRadialGradient(sx, 0, 4, sx, 140, 120); c.addColorStop(0, 'rgba(255,240,190,0.35)'); c.addColorStop(1, 'rgba(255,240,190,0)'); g.fillStyle = c; g.beginPath(); g.moveTo(sx - 6, 0); g.lineTo(sx - 60, 150); g.lineTo(sx + 60, 150); g.lineTo(sx + 6, 0); g.fill(); }
      g.fillStyle = '#3a2214'; g.fillRect(V.x0, 150, V.w, V.y1 - 150);
      // (the stage: a lighting truss with its lamps, the curtain's gold tie-backs, the stage's front edge)
      g.fillStyle = '#2a2a30'; g.fillRect(V.x0, 4, V.w, 3); g.strokeStyle = '#3a3a42'; g.lineWidth = 1; for (let x = Math.floor(V.x0 / 8) * 8; x < V.x1; x += 8) { g.beginPath(); g.moveTo(x, 4); g.lineTo(x + 4, 7); g.stroke(); }
      for (const x of [30, 110, 210, 290]) { g.fillStyle = '#1a1a1e'; rr(g, x - 5, 7, 10, 9, 2); g.fill(); g.fillStyle = '#fff2c0'; g.beginPath(); g.ellipse(x, 16, 3.5, 1.4, 0, 0, TAU); g.fill(); }
      for (const x of [8, 312]) { g.fillStyle = '#7a1020'; g.fillRect(x - 10, 0, 20, 150); g.fillStyle = '#d4af37'; g.fillRect(x - 10, 96, 20, 3); g.beginPath(); g.arc(x, 99, 3, 0, TAU); g.fill(); }
      g.fillStyle = '#5a3a22'; g.fillRect(V.x0, 150, V.w, 4); g.fillStyle = 'rgba(255,220,160,0.12)'; g.fillRect(V.x0, 150, V.w, 1.5);
    },
    draw(g, V, t, { v }) {
      const ranked = v === 'bulkoffr';
      // Oliver at the side filming it on his phone
      { const op = F_(g, LOOK.oliver, 300, 152, { la: 0.2, ra: 2.2 + Math.sin(t * 4) * 0.1, re: -0.9, look: -1, mouth: 'open', bob: sn(t, 2.2, 0.8) }); g.fillStyle = '#222'; rr(g, op.r[0] - 5, op.r[1] - 11, 10, 14, 2); g.fill(); }
      // the stopwatch
      const secs = 60 - Math.floor(fr(t / 12) * 60), sx = 160, sy = 46; g.fillStyle = '#d0d4da'; g.fillRect(sx - 4, sy - 30, 8, 7); g.fillStyle = '#eceff3'; g.beginPath(); g.arc(sx, sy, 24, 0, TAU); g.fill(); g.strokeStyle = '#8a8f98'; g.lineWidth = 3; g.stroke();
      g.fillStyle = '#ffd400'; g.beginPath(); g.moveTo(sx, sy); g.arc(sx, sy, 20, -PI / 2, -PI / 2 + (secs / 60) * TAU); g.closePath(); g.fill();
      g.fillStyle = '#1a1030'; g.font = `900 13px ${F}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(secs), sx, sy + 1);
      // the eaters, scoffing as fast as they can
      const who = ranked ? [[70, LOOK.ronnie], [160, LOOK.noah], [250, LOOK.alfie]] : [[92, LOOK.ronnie], [228, LOOK.alfie]];
      who.forEach(([x, L], i) => {
        const ph = t * 7 + i * 1.7, l = Math.sin(ph) > 0, mid = ranked && i === 1, h = (L.fat ? 100 : 90) - (mid ? 10 : 0), y0 = mid ? 168 : 160;
        const hd = front(g, L, x, y0, sz(L, y0), { la: l ? 0.3 : 0.6, le: l ? -2.5 : -0.6, ra: l ? 0.6 : 0.3, re: l ? -0.6 : -2.5, mouth: Math.sin(ph * 2) > 0 ? 'open' : 'grin', look: 0 });
        const hand = l ? hd.l : hd.r; burger(g, hand[0], hand[1] - 3, 16, 0.3);
        const score = 3 + Math.floor(fr(t / 12) * (12 - i * 2)), stack = Math.min(7, Math.floor(score / 2));
        for (let s = 0; s < stack; s++) plate(g, x + (i % 2 ? -36 : 36), 132 - s * 3.2, 22);
        pill(g, String(score), x, mid ? 81 : y0 - h - 10, 12, 'rgba(8,12,40,0.88)', '#ffd400');
      });
      // the table, heaped
      g.fillStyle = '#f4f0e6'; g.fillRect(14, 132, 292, 8); g.fillStyle = '#e8e2d2'; g.fillRect(14, 140, 292, 22); g.fillStyle = 'rgba(0,0,0,0.08)'; for (let x = 20; x < 306; x += 24) g.fillRect(x, 140, 2, 22);
      for (let i = 0; i < 6; i++) { const x = 34 + i * 50; plate(g, x, 131, 26); i % 3 === 0 ? burger(g, x, 126, 16) : i % 3 === 1 ? pie(g, x, 127, 8) : chips(g, x, 132, 14); }
      // the crowd at the front
      const cc = ['#2e7d32', '#c62828', '#1565c0', '#6a1b9a', '#f9a825', '#00838f'];
      for (let i = 0; i < 9; i++) { const x = 16 + i * 36, bo = Math.abs(Math.sin(t * 5 + i * 1.3)) * 4; front(g, punter(cc[i % 6], ['#2a1a0a', '#c8a050', '#111'][i % 3], [SKN.light, SKN.warm, SKN.tan][i % 3]), x, 300 - (i % 2) * 6, sz({ ht: 1.7 + (i % 3) * 0.06 }, 300 - (i % 2) * 6), { back: 1, la: i % 3 === 0 ? 2.8 : 0.3, ra: i % 3 === 0 ? 2.8 : i % 2 ? 2.6 : 0.3, bob: -bo }); }
      if (ranked) { pill(g, 'RANKED', 48, 24, 12, 'rgba(120,70,10,0.95)', '#ffe08a'); pill(g, '+25', 274, 24, 13, 'rgba(20,90,30,0.95)', '#c8ffb0', '#7ad06a'); }
    },
  },

  // SUPERMARKET SWEEP: Lidl, 90 seconds, one trolley. Ronnie legging it, security (Oliver, Aidan W and his knee) behind
  sweep: {
    sc: { gy: 196, ppm: 48 },
    bg(g, V, { v }) {
      g.fillStyle = '#e8ecf0'; g.fillRect(V.x0, V.y0, V.w, 150 - V.y0);
      for (let x = Math.floor(V.x0 / 70) * 70; x < V.x1; x += 70) { g.fillStyle = '#fff'; g.fillRect(x + 10, Math.max(V.y0, -40) + 2, 46, 4); }
      g.fillStyle = '#fff'; for (let x = Math.floor(V.x0 / 70) * 70; x < V.x1; x += 70) g.fillRect(x + 10, 4, 46, 4);
      // shelves along the back, stocked
      const pc = ['#e53935', '#ffb300', '#43a047', '#1e88e5', '#8e24aa', '#f4511e', '#fdd835', '#6d4c41'];
      for (const [sy, hh] of [[40, 22], [70, 22], [100, 22]]) { g.fillStyle = '#c8ccd2'; g.fillRect(V.x0, sy + hh, V.w, 4); for (let x = Math.floor(V.x0 / 12) * 12; x < V.x1; x += 12) { const i = Math.abs(Math.round(x / 12 + sy)); g.fillStyle = pc[i % pc.length]; rr(g, x + 1, sy + 4 + (i % 3) * 2, 10, hh - 4 - (i % 3) * 2, 2); g.fill(); } }
      g.fillStyle = '#0050aa'; rr(g, 92, 14, 136, 20, 4); g.fill(); g.fillStyle = '#ffe000'; g.font = `900 11px ${F}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('MIDDLE AISLE', 160, 24.5);
      const fl = g.createLinearGradient(0, 130, 0, V.y1); fl.addColorStop(0, '#c8c4bc'); fl.addColorStop(1, '#a8a49a'); g.fillStyle = fl; g.fillRect(V.x0, 130, V.w, V.y1 - 130);
      // (Lidl's ceiling lights, the yellow price strips, the special-offer cards, the shine on the floor)
      for (let x = Math.floor(V.x0 / 70) * 70; x < V.x1; x += 70) { const gl = g.createLinearGradient(0, 4, 0, 36); gl.addColorStop(0, 'rgba(255,255,240,0.5)'); gl.addColorStop(1, 'rgba(255,255,240,0)'); g.fillStyle = gl; g.fillRect(x + 4, 8, 58, 28); }
      for (const [x, y, s] of [[26, 54, '£0.89'], [250, 84, '£1.49'], [70, 114, '£2.99'], [284, 54, '£0.59']]) { g.fillStyle = '#ffe000'; rr(g, x - 13, y - 6, 26, 12, 2); g.fill(); g.fillStyle = '#d32f2f'; g.font = `900 7px ${F}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s, x, y + 0.5); }
      g.fillStyle = 'rgba(255,255,255,0.35)'; for (let x = Math.floor(V.x0 / 70) * 70; x < V.x1; x += 70) { g.beginPath(); g.ellipse(x + 33, 160, 26, 3, 0, 0, TAU); g.fill(); }
    },
    draw(g, V, t, { v }) {
      const pc = ['#e53935', '#ffb300', '#43a047', '#1e88e5', '#8e24aa', '#f4511e', '#fdd835', '#6d4c41'];
      const off = (t * 120) % 40; g.strokeStyle = 'rgba(0,0,0,0.12)'; g.lineWidth = 1; for (let x = Math.floor(V.x0 / 40) * 40 - off; x < V.x1 + 40; x += 40) { g.beginPath(); g.moveTo(x, 130); g.lineTo(x - 20, V.y1); g.stroke(); }
      // Aidan W, way behind, limping (knee brace)
      const aw = side(g, LOOK.aidanw, 34, 172, sz(LOOK.aidanw, 172), { dir: 1, w: t * 3, legs: [[Math.sin(t * 3) * 0.3, 0.05], [-Math.sin(t * 3) * 0.15, 0.05]], vest: '#cddc39', mouth: 'sad', arms: [[2.6, 0.2], [0.3, 0.3]] }); void aw;
      g.fillStyle = '#222'; g.fillRect(28, 156, 10, 4);
      // Oliver on security, running after him
      const ox = 92 + sn(t, 1.3, 6); side(g, LOOK.oliver, ox, 188, sz(LOOK.oliver, 188), { dir: 1, run: 1, w: t * 12, vest: '#cddc39', mouth: 'open', brows: 1 });
      shout(g, 'OI!', ox + 6, 92, 14, '#fff', -0.1);
      // Ronnie and the trolley, heaped up, flying along
      const rx = 196 + sn(t, 1.3, 4), rn = side(g, LOOK.ronnie, rx, 194, sz(LOOK.ronnie, 194), { dir: 1, run: 1, w: t * 12, arms: 'push', lean: 0.32, mouth: 'grin' });
      const tx = rn.n[0] + 6, ty = rn.n[1]; g.strokeStyle = '#9aa2ac'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(tx - 4, ty); g.lineTo(tx + 6, ty); g.lineTo(tx + 12, ty + 40); g.lineTo(tx + 66, ty + 40); g.lineTo(tx + 74, ty + 4); g.lineTo(tx + 6, ty + 4); g.stroke();
      g.lineWidth = 1; for (let i = 1; i < 6; i++) { g.beginPath(); g.moveTo(tx + 6 + i * 11, ty + 4); g.lineTo(tx + 10 + i * 10, ty + 40); g.stroke(); }
      g.fillStyle = '#333'; for (const wx of [tx + 18, tx + 62]) { g.beginPath(); g.arc(wx, 191, 4, 0, TAU); g.fill(); }
      g.strokeStyle = '#9aa2ac'; g.lineWidth = 2; g.beginPath(); g.moveTo(tx + 14, ty + 40); g.lineTo(tx + 18, 187); g.moveTo(tx + 64, ty + 40); g.lineTo(tx + 62, 187); g.stroke();
      for (let i = 0; i < 9; i++) { g.fillStyle = pc[i % 8]; rr(g, tx + 12 + (i % 5) * 11, ty - 8 - Math.floor(i / 5) * 10 + (i % 2) * 2, 10, 14, 2); g.fill(); }
      burger(g, tx + 40, ty - 22, 16, 0.2);
      // a cake flying off the shelf into it
      const u = fr(t * 0.7); g.fillStyle = '#f8bbd0'; const cx = 300 - u * 50, cy = 90 + u * 10 - Math.sin(u * PI) * 20; if (u < 0.8) { rr(g, cx - 7, cy - 5, 14, 10, 2); g.fill(); g.fillStyle = '#fff'; g.fillRect(cx - 7, cy - 5, 14, 3); }
      for (let i = 0; i < 3; i++) { g.strokeStyle = 'rgba(60,60,80,0.35)'; g.lineWidth = 2; g.beginPath(); g.moveTo(rx - 50 - i * 6, 120 + i * 14); g.lineTo(rx - 76 - i * 6, 120 + i * 14); g.stroke(); }
      // the clock and the haul
      const left = 90 - Math.floor(fr(t / 18) * 90); pill(g, `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`, 42, 24, 14, 'rgba(8,12,40,0.88)', '#ffd400'); pill(g, `${(2150 + Math.floor(fr(t / 18) * 90) * 61).toLocaleString('en-GB')} KCAL`, 268, 24, 11);
    },
  },

  // IAN'S BARBECUE: Lewis's garden. Ian's on the grill with a healthy (green) burger for you; Ronnie's after the proper ones
  bbq: {
    sc: { gy: 196, ppm: 48 },
    bg(g, V, { v }) {
      const sky = g.createLinearGradient(0, V.y0, 0, 110); sky.addColorStop(0, '#5aa0e8'); sky.addColorStop(1, '#bfe2ff'); g.fillStyle = sky; g.fillRect(V.x0, V.y0, V.w, 110 - V.y0);
      g.fillStyle = '#ffe680'; g.beginPath(); g.arc(282, 28, 14, 0, TAU); g.fill(); g.fillStyle = 'rgba(255,230,128,0.25)'; g.beginPath(); g.arc(282, 28, 22, 0, TAU); g.fill();
      // the house (left), the fence, the lawn
      g.fillStyle = '#c87a5a'; g.fillRect(V.x0, 30, 70 - V.x0, 90); g.strokeStyle = 'rgba(0,0,0,0.12)'; g.lineWidth = 1; for (let y = 34; y < 120; y += 6) { g.beginPath(); g.moveTo(V.x0, y); g.lineTo(70, y); g.stroke(); }
      g.fillStyle = '#eef2f6'; g.fillRect(14, 56, 44, 60); g.fillStyle = '#a8d0f0'; g.fillRect(18, 60, 17, 52); g.fillRect(37, 60, 17, 52);
      g.fillStyle = '#8a6a44'; g.fillRect(70, 70, V.x1 - 70, 46); g.fillStyle = '#7a5a36'; for (let x = 70; x < V.x1; x += 16) g.fillRect(x, 66, 14, 50);
      g.fillStyle = '#3a7a2a'; for (let x = 74; x < V.x1; x += 22) { g.beginPath(); g.arc(x, 70, 12, 0, TAU); g.fill(); }
      const gr = g.createLinearGradient(0, 116, 0, V.y1); gr.addColorStop(0, '#6abf4a'); gr.addColorStop(1, '#3a8a2a'); g.fillStyle = gr; g.fillRect(V.x0, 116, V.w, V.y1 - 116);
      g.fillStyle = 'rgba(255,255,255,0.08)'; for (let x = Math.floor(V.x0 / 36) * 36; x < V.x1; x += 36) g.fillRect(x, 116, 18, V.y1 - 116);
      // (more of Lewis's garden: the patio by the house, a parasol table, the flower bed along the fence, the shed, the washing line)
      g.fillStyle = '#c8c0b0'; g.fillRect(V.x0, 116, 92 - V.x0, 12); g.strokeStyle = 'rgba(0,0,0,0.15)'; g.lineWidth = 1; for (let x = Math.floor(V.x0 / 16) * 16; x < 92; x += 16) { g.beginPath(); g.moveTo(x, 116); g.lineTo(x - 3, 128); g.stroke(); }
      g.fillStyle = '#5a4a3a'; g.fillRect(70, 112, V.x1 - 70, 4); for (let x = 76; x < V.x1; x += 9) { g.fillStyle = ['#e53935', '#fdd835', '#ab47bc', '#fff'][(x / 9 | 0) % 4]; g.beginPath(); g.arc(x, 110 - (x % 3), 2.2, 0, TAU); g.fill(); }
      g.fillStyle = '#6a4a2a'; g.fillRect(292, 76, 34, 38); g.fillStyle = '#4a3020'; g.beginPath(); g.moveTo(288, 78); g.lineTo(309, 66); g.lineTo(330, 78); g.fill(); g.fillStyle = '#9ec8e8'; g.fillRect(298, 84, 10, 8);
      g.strokeStyle = '#ddd'; g.lineWidth = 0.8; g.beginPath(); g.moveTo(150, 66); g.quadraticCurveTo(200, 74, 250, 64); g.stroke(); g.fillStyle = '#90caf9'; g.fillRect(170, 69, 8, 10); g.fillStyle = '#fff'; g.fillRect(186, 71, 10, 7); g.fillStyle = '#d32f2f'; g.fillRect(212, 70, 7, 9);
      g.fillStyle = '#eee'; g.fillRect(226, 98, 2, 26); g.fillStyle = '#1565c0'; g.beginPath(); g.moveTo(206, 100); g.quadraticCurveTo(227, 86, 248, 100); g.fill(); g.fillStyle = '#fff'; g.fillRect(214, 122, 26, 3); g.fillRect(216, 125, 2, 8); g.fillRect(236, 125, 2, 8);
    },
    draw(g, V, t, { v }) {
      // Lewis's two dogs (js/loadscene/dogs.js), chasing round the lawn
      { const k1 = pace(t, 14, 84, 30, 20), k2 = pace(t + 1.1, 10, 80, 34, 14); const D = window.DOGS, trot = (kind, q, y) => D && D[kind](g, { x: q.x, y: y - Math.abs(Math.cos(q.w)) * 0.9, s: 40, dir: q.dir, pose: 'stand', lw: 0.9, ink: '#1b1226', run: q.w, wag: Math.sin(t * 11) * 0.16, nod: Math.sin(q.w * 2) * 0.03 }); trot('curly', k1, 196); trot('black', k2, 198); }
      for (const [cx, cy, s] of [[60 + fr(t * 0.01) * 40, 26, 20], [170 + fr(t * 0.008) * 30, 16, 16]]) { g.fillStyle = 'rgba(255,255,255,0.92)'; g.beginPath(); g.arc(cx, cy, s * 0.5, 0, TAU); g.arc(cx + s * 0.5, cy - s * 0.2, s * 0.6, 0, TAU); g.arc(cx + s, cy, s * 0.5, 0, TAU); g.fill(); }
      // Lewis fetching plates across the back
      const lk = pace(t, 244, 300, 14, 54); const lp = side(g, LOOK.lewis, lk.x, 134, sz(LOOK.lewis, 134), { dir: lk.dir, w: lk.w, arms: 'carry' }); for (let i = 0; i < 4; i++) plate(g, lp.n[0], lp.n[1] - 4 - i * 2.4, 18);
      // the barbecue, smoking
      const bx = 128; g.fillStyle = '#222'; g.fillRect(bx - 4, 150, 3, 40); g.fillRect(bx + 44, 150, 3, 40); g.fillRect(bx + 20, 150, 3, 40);
      g.fillStyle = '#2a2a2e'; g.beginPath(); g.moveTo(bx - 10, 138); g.lineTo(bx + 54, 138); g.lineTo(bx + 46, 156); g.lineTo(bx - 2, 156); g.fill(); g.fillStyle = '#ff6a1a'; g.fillRect(bx - 6, 136, 56, 3);
      g.strokeStyle = '#888'; g.lineWidth = 1; for (let i = 0; i < 7; i++) { g.beginPath(); g.moveTo(bx - 8 + i * 9, 135); g.lineTo(bx - 8 + i * 9, 139); g.stroke(); }
      for (const [x, gn] of [[bx + 4, 0], [bx + 22, 1], [bx + 40, 0]]) burger(g, x, 132, 14, 0, gn);
      for (let i = 0; i < 4; i++) { const u = fr(t * 0.4 + i / 4); puff(g, bx + 20 + Math.sin(u * 6 + i) * 8 + u * 10, 128 - u * 70, 5 + u * 8, 0.45 * (1 - u), '230,230,235'); }
      // Ian, cap and apron, holding out a green one on the tongs
      const off = 0.4 + Math.max(0, Math.sin(t * 1.5)) * 0.5;
      const ih = front(g, LOOK.ian, 104, 196, sz(LOOK.ian, 196), { la: 0.25, ra: 1.0 + off, re: -0.2, apron: '#f2f2f2', mouth: 'grin', look: 1, brows: 0.3 });
      g.strokeStyle = '#c0c4ca'; g.lineWidth = 2; g.beginPath(); g.moveTo(ih.r[0], ih.r[1]); g.lineTo(ih.r[0] + 22, ih.r[1] - 4); g.stroke(); burger(g, ih.r[0] + 28, ih.r[1] - 6, 16, 0, 1);
      speech(g, 'GO ON, RON!', 80, 82, 9, 96, 104);
      // the proper burgers on a little table, and Ronnie tiptoeing over to them
      g.fillStyle = '#ffffff'; g.fillRect(238, 150, 52, 4); g.fillStyle = '#d0d0d0'; g.fillRect(242, 154, 3, 34); g.fillRect(283, 154, 3, 34); plate(g, 264, 149, 40); burger(g, 256, 143, 15); burger(g, 272, 143, 15); burger(g, 264, 133, 15);
      const rk = pace(t, 184, 212, 8, 84); const rn = side(g, LOOK.ronnie, rk.x, 196, sz(LOOK.ronnie, 196), { dir: 1, w: rk.w * 0.8, lean: 0.1, arms: [[1.3, -0.4 + sn(t, 2, 0.2)], [0.9, 0.6]], mouth: 'sly' });
      void rn; g.fillStyle = 'rgba(255,255,255,0.8)'; g.font = `900 10px ${F}`; g.textAlign = 'center'; g.fillText('?', rk.x - 30, 96 + sn(t, 3, 2));
    },
  },

  // FREE ROAM: a stroll. Outside the Oysterfleet on a sunny day, the lads on the bench with pints (or nobody: just you)
  roam: {
    sc: { gy: 196, ppm: 48 },
    fresh: () => (CARD.get('pub_b') ? 'new' : ''),      // (the street arrives after the first drawing: a new backdrop then)
    bg(g, V, { v }) {
      const pic = CARD.get('pub_b'); if (pic) { const s = Math.max(V.w / pic.naturalWidth, V.h / pic.naturalHeight), w = pic.naturalWidth * s, h = pic.naturalHeight * s; g.imageSmoothingQuality = 'high'; g.drawImage(pic, V.x0 + (V.w - w) / 2, V.y1 - h, w, h); return; }      // (the loading screen's own street, nobody in it)
      const alone = v === 'roam0';
      const sky = g.createLinearGradient(0, V.y0, 0, 120); sky.addColorStop(0, '#4a90e2'); sky.addColorStop(1, '#cfe8ff'); g.fillStyle = sky; g.fillRect(V.x0, V.y0, V.w, 120 - V.y0);
      // the pub front: the real Oysterfleet's (black weatherboard over brick, the orange roof, the maroon porch, its sign on a post)
      pubFront(g, V, 130); g.fillStyle = '#4a1a24'; g.fillRect(268, 60, 3, 70); g.fillStyle = '#6a1a24'; rr(g, 252, 40, 36, 24, 2); g.fill(); g.strokeStyle = '#d4af37'; g.lineWidth = 1; g.strokeRect(254, 42, 32, 20); g.fillStyle = '#f2e6c8'; g.font = 'italic 700 6.5px Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('Oysterfleet', 270, 52);
      for (const x of [96, 186]) { g.fillStyle = '#5a5e66'; g.fillRect(x - 1, 70, 2, 60); g.fillRect(x - 1, 70, 7, 2); g.fillStyle = '#fff6d0'; g.fillRect(x + 3, 72, 4, 2); }      // (lamp posts)
      g.fillStyle = '#1a1a1a'; rr(g, 196, 116, 16, 14, 2); g.fill(); g.fillStyle = '#fff'; g.font = `900 4.5px ${F}`; g.fillText('FOOD', 204, 121); g.fillText('SERVED', 204, 126);      // (the A-board)
      g.fillStyle = '#b8b4aa'; g.fillRect(V.x0, 130, V.w, 40); g.strokeStyle = 'rgba(0,0,0,0.15)'; for (let x = Math.floor(V.x0 / 30) * 30; x < V.x1; x += 30) { g.beginPath(); g.moveTo(x, 130); g.lineTo(x, 170); g.stroke(); }
      g.fillStyle = '#8a8680'; g.fillRect(V.x0, 168, V.w, 4); g.fillStyle = '#4a4a50'; g.fillRect(V.x0, 172, V.w, V.y1 - 172); g.fillStyle = '#e8e8e8'; for (let x = Math.floor(V.x0 / 40) * 40; x < V.x1; x += 40) g.fillRect(x + 6, 192, 22, 3);
      g.fillStyle = '#d8d4ca'; g.fillRect(V.x0, 130, 60 - V.x0, -14); g.fillRect(260, 116, V.x1 - 260, 14);      // (the low walls either side)
    },
    draw(g, V, t, { v }) {
      const alone = v === 'roam0', drawn = !!CARD.get('pub_b');
      if (!drawn) for (const [cx, cy, s] of [[30 + fr(t * 0.012) * 60, 18, 18], [230 + fr(t * 0.009) * 40, 30, 14]]) { g.fillStyle = 'rgba(255,255,255,0.92)'; g.beginPath(); g.arc(cx, cy, s * 0.5, 0, TAU); g.arc(cx + s * 0.5, cy - s * 0.2, s * 0.6, 0, TAU); g.arc(cx + s, cy, s * 0.5, 0, TAU); g.fill(); }
      if (!alone) for (let i = 0; i < 3; i++) { const bx = fr(t * 0.05 + i * 0.13) * (V.w + 40) + V.x0 - 20, by = 40 + i * 6 + sn(t, 2 + i, 3), wg = Math.sin(t * 10 + i) * 3; g.strokeStyle = 'rgba(40,40,60,0.8)'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(bx - 5, by - wg); g.lineTo(bx, by); g.lineTo(bx + 5, by - wg); g.stroke(); }
      if (!drawn) for (const hx of [76, 244]) { g.strokeStyle = '#222'; g.lineWidth = 1; g.beginPath(); g.moveTo(hx, 52); g.lineTo(hx, 56); g.stroke(); g.fillStyle = '#5a3a1e'; g.beginPath(); g.arc(hx, 60, 8, 0, PI); g.fill(); for (let i = 0; i < 6; i++) { g.fillStyle = ['#e91e63', '#ffeb3b', '#ff5722'][i % 3]; g.beginPath(); g.arc(hx - 8 + i * 3.2, 58 + (i % 2) * 2 + sn(t, 2, 0.5), 2.4, 0, TAU); g.fill(); } }
      // the lads on the bench with pints
      if (!alone) { g.fillStyle = '#8a5a2a'; g.fillRect(236, 136, 70, 5); g.fillRect(240, 141, 4, 20); g.fillRect(298, 141, 4, 20);
        const up = Math.max(0, Math.sin(t * 1.4)); const c1 = front(g, LOOK.connor, 254, 160, sz(LOOK.connor, 160) * 0.56, { la: 0.2, ra: 1.6 + up * 0.9, re: -0.4, look: 1, mouth: up > 0.6 ? 'open' : 'smile' }); pint(g, c1.r[0], c1.r[1] + 1, 11);
        const c2 = front(g, LOOK.alfie, 288, 160, sz(LOOK.alfie, 160) * 0.56, { la: 1.6 + up * 0.9, le: -0.4, ra: 0.2, look: -1, mouth: up > 0.6 ? 'open' : 'smile' }); pint(g, c2.l[0], c2.l[1] + 1, 11);
        g.fillStyle = '#2a2a2e'; g.beginPath(); g.ellipse(36, 128, 10, 6, 0, PI, 0); g.fill(); g.beginPath(); g.arc(28, 120, 4, 0, TAU); g.fill(); g.strokeStyle = '#2a2a2e'; g.lineWidth = 2; g.beginPath(); g.moveTo(46, 128); g.quadraticCurveTo(52 + sn(t, 2, 4), 118, 48, 112); g.stroke(); }
      // Ronnie, strolling along with a sausage roll
      const k = pace(t, 40, 200, 22, 86); const rn = side(g, LOOK.ronnie, k.x, 186, sz(LOOK.ronnie, 186), { dir: k.dir, w: k.w, mouth: 'smile', arms: null });
      g.save(); g.translate(rn.n[0], rn.n[1]); g.fillStyle = '#e8b060'; rr(g, -8, -4, 16, 7, 3.5); g.fill(); g.fillStyle = '#c87a3a'; g.fillRect(-4, -3, 1.5, 5); g.fillRect(1, -3, 1.5, 5); g.restore();
      pill(g, alone ? 'JUST YOU' : 'NO TIMER · NOBODY ATTACKS', 160, 14, 11);
    },
  },
};
SQ = { side, front, LOOK, pace };      // (the squad, drawn properly: the place pictures use them too)

// ---- the scale of a scene (see ONE SHOT A GAME below)
let CUR = null;
const MODE_BIG = 1.4;      // (the squad 1.4x 2.31.118's size in every game picture, the owner 2026-12-03: "make the people bigger")
const ppmAt = (y) => { const s = CUR && CUR.sc; if (!s) return 48; return MODE_BIG * (s.hz == null ? s.ppm : s.ppm * (y - s.hz) / (s.gy - s.hz)); };
const sz = (L, y) => (L.ht || 1.75) * ppmAt(y);
const F_ = (g, L, x, y, o) => front(g, L, x, y, sz(L, y), o);
const S_ = (g, L, x, y, o) => side(g, L, x, y, sz(L, y), o);
const ease = (u) => (u <= 0 ? 0 : u >= 1 ? 1 : u * u * (3 - 2 * u));
const seg = (lt, a, b) => ease((lt - a) / (b - a));
// a scene's still backdrop, drawn once into its own canvas at the size it's shown
const BGC = new Map();
function cachedBg(g, key, R, px, draw) {
  const cw = Math.max(1, Math.min(2400, Math.ceil(R.w * px))), ch = Math.max(1, Math.min(2400, Math.ceil(R.h * px))), k = key + '|' + cw + 'x' + ch;
  let c = BGC.get(k);
  if (!c) { c = document.createElement('canvas'); c.width = cw; c.height = ch; const cg = c.getContext('2d'); cg.setTransform(cw / R.w, 0, 0, ch / R.h, -R.x0 * cw / R.w, -R.y0 * ch / R.h); draw(cg, R);
    if (BGC.size > 48) BGC.delete(BGC.keys().next().value); BGC.set(k, c); }
  g.drawImage(c, R.x0, R.y0, R.w, R.h);
}
// (backdrops: the Oysterfleet's front, La Grande Portion)
function pubFront(g, V, base) {      // the Oysterfleet's front from its car park: brick below, black weatherboard above, the orange roof, the maroon porch
  g.fillStyle = '#c0703a'; g.beginPath(); g.moveTo(V.x0, 22); g.lineTo(150, 4); g.lineTo(V.x1, 22); g.lineTo(V.x1, 30); g.lineTo(V.x0, 30); g.fill();
  g.fillStyle = '#1e1e22'; g.fillRect(V.x0, 28, V.w, base - 54); g.fillStyle = 'rgba(255,255,255,0.05)'; for (let y = 30; y < base - 26; y += 3.5) g.fillRect(V.x0, y, V.w, 0.6);
  g.fillStyle = '#8a3a2a'; g.fillRect(V.x0, base - 28, V.w, 28); g.fillStyle = 'rgba(0,0,0,0.12)'; for (let y = base - 26; y < base; y += 3) for (let x = Math.floor(V.x0 / 8) * 8 + (y % 6 ? 0 : 4); x < V.x1; x += 8) g.fillRect(x, y, 7, 0.5);
  for (const x of [20, 62, 214, 256, 298]) { g.fillStyle = '#f2efe6'; g.fillRect(x - 1, 36, 20, 16); g.fillStyle = '#2a3446'; g.fillRect(x + 1, 38, 16, 12); g.fillStyle = '#f2efe6'; g.fillRect(x + 8, 38, 1.5, 12);
    g.fillStyle = '#f2efe6'; g.fillRect(x - 1, base - 22, 20, 15); g.fillStyle = '#ffd890'; g.fillRect(x + 1, base - 20, 16, 11); }
  g.fillStyle = '#d4af37'; g.font = `900 9px Georgia, serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('OYSTERFLEET', 140, 42); g.font = `700 5px Georgia, serif`; g.fillText('HOTEL · PUB & RESTAURANT', 140, 51);
  g.fillStyle = '#6a1a24'; g.fillRect(118, base - 36, 44, 36); g.fillStyle = '#5a1420'; g.beginPath(); g.moveTo(114, base - 36); g.lineTo(140, base - 46); g.lineTo(166, base - 36); g.fill();
  g.fillStyle = '#2a1a14'; g.fillRect(132, base - 26, 16, 26); g.fillStyle = '#ffd890'; g.fillRect(134, base - 24, 5, 10); g.fillRect(141, base - 24, 5, 10);
  for (const x of [112, 168]) { g.fillStyle = '#6a4024'; g.fillRect(x - 5, base - 7, 10, 7); g.fillStyle = '#c2185b'; g.beginPath(); g.arc(x - 2, base - 9, 2.4, 0, TAU); g.arc(x + 2.5, base - 9.5, 2.2, 0, TAU); g.fill(); }
}
function dining(g, V, fy) {      // La Grande Portion: red damask walls, gilt mirrors, the chandeliers, a dark wood floor
  const wl = g.createLinearGradient(0, V.y0, 0, fy); wl.addColorStop(0, '#4a0a14'); wl.addColorStop(1, '#6a1220'); g.fillStyle = wl; g.fillRect(V.x0, V.y0, V.w, fy - V.y0);
  g.fillStyle = 'rgba(255,200,140,0.06)'; for (let y = Math.floor(V.y0 / 14) * 14; y < fy; y += 14) for (let x = Math.floor(V.x0 / 14) * 14 + (y % 28 ? 7 : 0); x < V.x1; x += 14) { g.beginPath(); g.arc(x, y, 3, 0, TAU); g.fill(); }
  for (const x of [40, 240]) { g.fillStyle = '#c9a24a'; rr(g, x - 3, 22, 46, 50, 22); g.fill(); g.fillStyle = '#3a2a3a'; rr(g, x, 25, 40, 44, 19); g.fill(); g.fillStyle = 'rgba(255,220,160,0.15)'; g.fillRect(x + 6, 30, 6, 34); }
  g.fillStyle = '#2a0a10'; g.fillRect(V.x0, fy - 20, V.w, 20); g.fillStyle = '#c9a24a'; g.fillRect(V.x0, fy - 21, V.w, 1.5);
  g.fillStyle = '#3a1c10'; g.fillRect(V.x0, fy, V.w, V.y1 - fy); g.strokeStyle = 'rgba(0,0,0,0.25)'; for (let y = fy + 6; y < V.y1; y += 7 + (y - fy) * 0.15) { g.beginPath(); g.moveTo(V.x0, y); g.lineTo(V.x1, y); g.stroke(); }
}
function chandelier(g, x, y, s, t) { g.strokeStyle = '#c9a24a'; g.lineWidth = 1; g.beginPath(); g.moveTo(x, y - 30); g.lineTo(x, y); g.stroke(); g.beginPath(); g.ellipse(x, y, s, s * 0.3, 0, 0, PI); g.stroke();
  for (let i = -2; i <= 2; i++) { const bx = x + i * s * 0.45, by = y + Math.cos(i * 0.6) * s * 0.28; g.fillStyle = `rgba(255,220,140,${0.25 + 0.08 * Math.sin(t * 5 + i)})`; g.beginPath(); g.arc(bx, by - 3, 5, 0, TAU); g.fill(); g.fillStyle = '#fff2c0'; g.beginPath(); g.arc(bx, by - 3, 1.4, 0, TAU); g.fill(); } }
function candleTable(g, x, y, w, t) {      // a round table with a white cloth to the floor and a candle, its front edge at y
  g.fillStyle = '#f2ede2'; g.beginPath(); g.moveTo(x - w / 2, y - 2); g.lineTo(x - w / 2 - 2, y + w * 0.5); g.lineTo(x + w / 2 + 2, y + w * 0.5); g.lineTo(x + w / 2, y - 2); g.fill();
  g.fillStyle = '#ffffff'; g.beginPath(); g.ellipse(x, y - 2, w / 2, w * 0.12, 0, 0, TAU); g.fill(); g.fillStyle = 'rgba(0,0,0,0.08)'; g.fillRect(x - w / 2 - 2, y + w * 0.5 - 3, w + 4, 3);
  g.fillStyle = '#f5f0e0'; g.fillRect(x - 0.8, y - w * 0.2, 1.6, w * 0.16); g.fillStyle = `rgba(255,200,80,${0.8 + 0.2 * Math.sin(t * 9 + x)})`; g.beginPath(); g.ellipse(x, y - w * 0.22, 1, 2, 0, 0, TAU); g.fill();
}

// DATE NIGHT: La Grande Portion, the date table close up. Chloe looks at her phone (Chester's photos), Ronnie crams it in;
// she looks up, and he acts natural (full cheeks, a fork of salad, a bead of sweat). Ben waits tables behind them.
NEW_MODE_ART.date = {
  sc: { gy: 222, ppm: 62, hz: 40 },
  bg(g, V) {
    dining(g, V, 150);
    // the window onto the street at night, its curtains swagged
    g.fillStyle = '#c9a24a'; g.fillRect(118, 36, 84, 70); g.fillStyle = '#0e1430'; g.fillRect(122, 40, 76, 62);
    g.fillStyle = '#ffd890'; for (const [x, y] of [[130, 74], [146, 70], [176, 78], [188, 66]]) g.fillRect(x, y, 3, 4);      // (lit windows across the road)
    g.fillStyle = '#1a2040'; g.fillRect(122, 80, 76, 22); g.fillStyle = 'rgba(255,255,255,0.6)'; g.beginPath(); g.arc(186, 50, 4, 0, TAU); g.fill();
    g.fillStyle = '#c9a24a'; g.fillRect(160, 40, 1.5, 62); g.fillRect(122, 70, 76, 1.5);
    for (const d of [-1, 1]) { g.fillStyle = '#8a1424'; g.beginPath(); g.moveTo(160 - d * 44, 32); g.quadraticCurveTo(160 - d * 20, 40, 160 - d * 28, 108); g.lineTo(160 - d * 46, 108); g.fill(); g.fillStyle = 'rgba(0,0,0,0.2)'; g.fillRect(160 - d * 40 - 1, 40, 2, 66); }
    g.fillStyle = '#6a0a18'; g.fillRect(112, 30, 96, 6); g.fillStyle = '#c9a24a'; g.fillRect(112, 35, 96, 1.5);
    // the wall lamps, glowing
    for (const x of [28, 292]) { const gl = g.createRadialGradient(x, 70, 1, x, 70, 26); gl.addColorStop(0, 'rgba(255,214,150,0.55)'); gl.addColorStop(1, 'rgba(255,214,150,0)'); g.fillStyle = gl; g.fillRect(x - 26, 44, 52, 52);
      g.fillStyle = '#c9a24a'; g.fillRect(x - 1, 72, 2, 10); g.fillStyle = '#f5e6c0'; g.beginPath(); g.moveTo(x - 6, 72); g.lineTo(x + 6, 72); g.lineTo(x + 4, 62); g.lineTo(x - 4, 62); g.fill(); }
    // a booth at the back with a couple in it (just their shapes, past the candle light) and a grand piano's lid
    g.fillStyle = '#5a0a18'; rr(g, 222, 118, 66, 30, 6); g.fill(); g.fillStyle = 'rgba(0,0,0,0.25)'; for (let x = 228; x < 286; x += 10) g.fillRect(x, 120, 1.5, 26);
    g.fillStyle = '#111'; g.beginPath(); g.moveTo(4, 150); g.quadraticCurveTo(6, 118, 40, 120); g.lineTo(58, 128); g.lineTo(56, 150); g.fill(); g.strokeStyle = '#333'; g.lineWidth = 1; g.beginPath(); g.moveTo(14, 124); g.lineTo(30, 100); g.stroke();
    g.fillStyle = 'rgba(255,255,255,0.06)'; g.beginPath(); g.ellipse(30, 126, 18, 3, -0.1, 0, TAU); g.fill();
  },
  draw(g, V, t) {
    const T = 8, lt = fr(t / T) * T, turn = seg(lt, 4.6, 5.3), caught = lt > 5.3;
    chandelier(g, 160, 10, 30, t);
    // the couple in the booth, chatting (they're further back: smaller)
    const cy = 150; F_(g, punter('#2a4a7a', '#c8a050', SKN.light, { hs: 'long' }), 238, cy, { la: 0.4, ra: 0.9 + sn(t, 2, 0.2), re: -1.2, look: 1, mouth: Math.sin(t * 3) > 0 ? 'open' : 'smile', bob: sn(t, 1.7, 0.4) });
    F_(g, punter('#3a3a3a', '#1a1210'), 272, cy, { la: 0.4, ra: 0.4, look: -1, mouth: 'smile', bob: sn(t + 1, 1.5, 0.4) });
    candleTable(g, 255, 148, 30, t);
    // Ben on a shift, a tray of drinks, going to and fro behind the date
    const bk = pace(t + 3, 50, 250, 20, sz(LOOK.ben, 156)), bp = S_(g, { ...LOOK.ben, top: '#111', top2: null, bot: '#111' }, bk.x, 156, { dir: bk.dir, w: bk.w, arms: [[1.9, -0.6], [0.3, 0.2]] });
    g.fillStyle = '#c0c4ca'; g.beginPath(); g.ellipse(bp.n[0], bp.n[1] - 2, 9, 2, 0, 0, TAU); g.fill(); pint(g, bp.n[0] - 3, bp.n[1] - 3, 7, '#8a1020'); pint(g, bp.n[0] + 3, bp.n[1] - 3, 7, '#e8a317');
    // Chloe: on her phone, then looking up at him
    const ch = F_(g, LOOK.chloe, 76, 216, caught ? { la: 0.5, ra: 0.5, look: -1 + turn * 2, mouth: lt > 6 ? 'flat' : 'smile', brows: lt > 6 ? -0.6 : 0, bob: sn(t, 1.5, 0.4) }
      : { la: 0.6, le: -1.9 + turn * 1.4, ra: 0.6, re: -1.9 + sn(t, 3, 0.1) + turn * 1.4, look: -1 + turn * 2, mouth: 'smile', bob: sn(t, 1.5, 0.6) });
    if (!caught) { const px = (ch.l[0] + ch.r[0]) / 2; g.fillStyle = '#222'; rr(g, px - 7, ch.l[1] - 16, 14, 22, 2); g.fill(); g.fillStyle = '#9ec8e8'; g.fillRect(px - 5.5, ch.l[1] - 14, 11, 17); }
    // Ronnie: cramming, then frozen with a fork of salad
    let rh;
    if (!caught) { const c = Math.sin(t * 11) > 0; rh = F_(g, LOOK.ronnie, 236, 222, { la: 0.6, le: c ? -2.4 : -0.8, ra: 0.6, re: c ? -0.8 : -2.4, mouth: c ? 'open' : 'roar', look: 0, bob: sn(t, 11, 1.5) }); burger(g, (c ? rh.l : rh.r)[0], (c ? rh.l : rh.r)[1] - 2, 22, 0.2);
      if (c) { g.fillStyle = '#e0a04a'; for (let i = 0; i < 4; i++) { const a = i * 1.6 + t * 7; g.fillRect(rh.head[0] + Math.cos(a) * 16, rh.head[1] + rh.hr * 0.7 + Math.sin(a) * 5, 2.5, 2.5); } } }
    else { rh = F_(g, LOOK.ronnie, 236, 222, { la: 0.4, ra: 0.7, re: -1.9, mouth: 'flat', look: -0.6, bob: sn(t, 2, 0.5) });
      g.strokeStyle = '#c0c4ca'; g.lineWidth = 2; g.beginPath(); g.moveTo(rh.r[0], rh.r[1]); g.lineTo(rh.r[0] - 4, rh.r[1] - 16); g.stroke(); g.fillStyle = '#7ad06a'; g.beginPath(); g.arc(rh.r[0] - 4, rh.r[1] - 17, 3, 0, TAU); g.fill();
      g.fillStyle = SKN.fair; for (const dx of [-1, 1]) { g.beginPath(); g.arc(rh.head[0] + dx * rh.hr * 0.75, rh.head[1] + rh.hr * 0.35, rh.hr * 0.32, 0, TAU); g.fill(); }      // (the cheeks, full)
      g.fillStyle = '#9ed8ff'; g.beginPath(); g.ellipse(rh.head[0] + rh.hr * 0.9, rh.head[1] - rh.hr * 0.5 + fr(t) * 6, 2.4, 3.4, 0, 0, TAU); g.fill(); }      // (a bead of sweat)
    // the table: the cloth, the candle, her salad, his empty plates piling up
    candleTable(g, 160, 182, 150, t); plate(g, 104, 178, 40); g.fillStyle = '#7ad06a'; for (let i = 0; i < 5; i++) { g.beginPath(); g.arc(96 + i * 4, 174, 3, 0, TAU); g.fill(); }
    for (let i = 0; i < 3; i++) plate(g, 222 + i * 2, 178 - i * 3, 40); if (!caught) chips(g, 214, 172, 20);
    g.fillStyle = 'rgba(200,220,240,0.7)'; rr(g, 140, 156, 6, 18, 2); g.fill(); rr(g, 172, 156, 6, 18, 2); g.fill(); g.fillStyle = 'rgba(140,10,30,0.8)'; g.fillRect(141, 164, 4, 9); g.fillRect(173, 166, 4, 7);      // (two glasses of red)
    // the eye: is she looking?
    g.save(); g.translate(160, 22); rr(g, -46, -11, 92, 22, 11); g.fillStyle = caught ? 'rgba(160,20,20,0.92)' : 'rgba(20,90,30,0.92)'; g.fill(); g.fillStyle = '#fff'; g.font = `900 10px ${F}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(caught ? 'LOOKING!' : 'NOT LOOKING', 6, 1);
    g.strokeStyle = '#fff'; g.lineWidth = 1.4; g.beginPath(); g.ellipse(-36, 0, 6, caught ? 4 : 3, 0, 0, TAU); g.stroke(); if (caught) { g.fillStyle = '#fff'; g.beginPath(); g.arc(-36, 0, 2, 0, TAU); g.fill(); } else { g.beginPath(); g.moveTo(-42, 0); g.lineTo(-30, 0); g.stroke(); } g.restore();
    if (!caught && lt > 0.6) shout(g, 'CRAM!', 284, 40, 16, '#ffd400');
    if (lt > 6.4) speech(g, 'IS THAT A CHIP?', 96, 74, 9, 86, 96);
  },
};

// ================================================================ ONE SHOT A GAME (the owner, 2026-12-03: "I don't need the
// multiple-angle animations on the game modes... just use the original angles but more detailed"; 2.31.104's mini-films are
// gone). Each game's picture is one scene from its original angle: a still backdrop (bg: drawn once into a cached canvas at
// the size it's shown) and what moves over it (draw). No cuts, no captions. sc: { gy, ppm, hz }: pixels a metre on the
// ground line gy, shrinking to nothing at the horizon hz (no hz: flat), so everyone is their real height for where they
// stand (sz(); LOOK[..].ht from js/squad.js; tests/picmotion.test.mjs checks, and that the backdrop never changes).
function scene(id, S) {
  return function (g, W, H, st) {
    CUR = S; const key = id + '/' + (st.v || id);
    if (typeof window !== 'undefined' && window.__figLog) window.__shot = { id, bg: key, sc: S.sc ? { ...S.sc, ppm: S.sc.ppm * MODE_BIG } : null, giant: !!S.giant };
    try { stage(g, W, H, (V) => { const tf = g.getTransform(), px = Math.hypot(tf.a, tf.b);
      cachedBg(g, key + (S.fresh ? S.fresh() : '') + '@' + Math.round(V.x0) + ',' + Math.round(V.y0), V, px, (cg, R) => S.bg(cg, R, st)); S.draw(g, V, st.t || 0, st); }); }
    finally { CUR = null; }
  };
}
const OUT = {};
for (const [id, S] of Object.entries(NEW_MODE_ART)) OUT[id] = scene(id, S);
return OUT;
})();
// the places, from outside (or the bedroom, from in it)
function windowLit(g, x, y, w, h, on = 1, frame = '#f2efe6') { g.fillStyle = frame; g.fillRect(x - 2, y - 2, w + 4, h + 4); const gr = g.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, `rgba(255,${200 + 30 * on | 0},110,1)`); gr.addColorStop(1, `rgba(255,${150 + 30 * on | 0},70,1)`); g.fillStyle = gr; g.fillRect(x, y, w, h); g.fillStyle = frame; g.fillRect(x + w / 2 - 1, y, 2, h); g.fillRect(x, y + h / 2 - 1, w, 2); }
// a car side on, facing right, in real proportions: at s = 1 it's 68 long (4.5 m) and 22 tall (1.45 m), (x, y) the middle
// of where its tyres meet the ground. o.bmw: a BMW-ish saloon (twin kidney grille on the nose, the kink in the back window,
// ring headlights, multi-spoke wheels; no badges). o.banged: dents, a primer-grey door, rust, the bumper hanging off, a
// missing hubcap. o.rods: roof bars with fishing rods (hanging out past the back, o.bend wobbles them) and a landing net.
// o.lit: headlights on (0..1)
// CARS, in the comic-ink style but real: a modern hatchback for traffic, Lewis's black BMW saloon (low roofline, long bonnet,
// twin-kidney grille, slim lights, multi-spoke alloys, tinted glass; no badge), Ian's battered old estate (dents, rust,
// a primer-grey door that doesn't match, a hanging bumper, a steel wheel). 68 units long = 4.5 m; front = +x; feet of the
// tyres on y = 0. The body is painted once into a cached canvas at the size it's shown (gradients, reflections, the ink
// outline); only the wheels (they turn) and the headlight beams are drawn each frame.
const CARC = new Map();
const CARS = {
  hatch: { len: 66, roof: -21.6, pts: [[-33, -3], [-33.8, -9.5], [-33.4, -14.8], [-30.5, -19.6], [-24, -21.2], [-6, -21.6], [3, -21], [12, -15.2], [24, -13.2], [31.5, -12], [33.6, -9.6], [33.4, -4], [32, -3]],
    glass: [[-30.2, -15.4], [-28.4, -19.2], [-23.6, -20.4], [-6, -20.7], [2.2, -20.2], [10.6, -15.2]], pillars: [-22.5, -4.8, 9], wheel: 'alloy5' },
  bmw: { len: 68, roof: -20.6, pts: [[-33.4, -3], [-34.4, -8.8], [-33.8, -12.4], [-31.5, -13.6], [-26, -14.1], [-20.5, -16.6], [-12.8, -20.4], [-3, -20.8], [4.5, -20.2], [13.5, -14.6], [26, -13.2], [32.6, -11.9], [34.6, -9.4], [34.4, -4.4], [33, -3]],
    glass: [[-24.6, -14.6], [-19.4, -17.2], [-12.4, -19.7], [-3, -20], [3.9, -19.5], [12, -14.7]], pillars: [-15.4, -4.6, 11.4], kink: 1, wheel: 'multi' },
  estate: { len: 68, roof: -23.4, pts: [[-33.4, -3], [-34.2, -9.6], [-34, -21.6], [-31.5, -23.4], [-4, -23.6], [3.5, -22.6], [12.4, -15.4], [26, -14.2], [32.4, -12.8], [34.2, -10], [34, -4.4], [32.6, -3]],
    glass: [[-32.6, -15.2], [-32.4, -21.8], [-30.6, -22.6], [-4, -22.8], [2.8, -22], [11, -15.2]], pillars: [-23.5, -5, 10.2], wheel: 'steel' },
};
function carPath(g, P) { g.beginPath(); P.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); }
function carBody(g, type, col, o) {      // drawn in car units on g (already scaled)
  const C = CARS[type], INKC = '#120c0a', dark = type === 'bmw' || /^#[0-3][0-3]/.test(col), lw = 0.55;
  const outline = () => { g.beginPath(); C.pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); for (const d of [-21, 21]) { g.moveTo(d + 6, -3); g.arc(d, -4.9, 6.2, 0, Math.PI, true); } };
  // the body, with the arches cut out (even-odd)
  g.save(); outline(); g.fillStyle = col; g.fill('evenodd'); g.clip('evenodd');
  const sh = g.createLinearGradient(0, C.roof, 0, -3); sh.addColorStop(0, dark ? 'rgba(255,255,255,0.28)' : 'rgba(255,255,255,0.35)'); sh.addColorStop(0.32, 'rgba(255,255,255,0.06)'); sh.addColorStop(0.5, 'rgba(0,0,0,0.04)'); sh.addColorStop(0.56, 'rgba(0,0,0,0.2)'); sh.addColorStop(1, 'rgba(0,0,0,0.45)'); g.fillStyle = sh; g.fillRect(-36, C.roof - 2, 72, 24);
  // the sky in the paint: a long soft reflection along the shoulder, and a hard glint
  const rf = g.createLinearGradient(-34, 0, 34, 0); rf.addColorStop(0, 'rgba(255,255,255,0)'); rf.addColorStop(0.3, `rgba(255,255,255,${dark ? 0.32 : 0.22})`); rf.addColorStop(0.55, 'rgba(255,255,255,0.05)'); rf.addColorStop(0.8, `rgba(255,255,255,${dark ? 0.25 : 0.16})`); rf.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = rf; g.beginPath(); g.moveTo(-34, -12.6); g.quadraticCurveTo(0, -13.4, 34, -11.4); g.lineTo(34, -10.2); g.quadraticCurveTo(0, -11.6, -34, -11.2); g.fill();
  g.fillStyle = 'rgba(0,0,0,0.25)'; g.beginPath(); g.moveTo(-34, -6.6); g.quadraticCurveTo(0, -6.2, 34, -6.8); g.lineTo(34, -3); g.lineTo(-34, -3); g.fill();      // (the sill in shadow)
  if (o.banged) {      // the primer door, rust round the arches and sills, dents
    g.fillStyle = '#9b988f'; g.beginPath(); g.moveTo(-4.8, C.glass[5][1] + 0.4); g.lineTo(10, -15); g.quadraticCurveTo(11.6, -9, 10.6, -3.4); g.lineTo(-5.2, -3.4); g.closePath(); g.fill();
    g.fillStyle = 'rgba(255,255,255,0.18)'; g.fillRect(-4, -13, 13, 1);
    const rust = (x, y, r) => { const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, 'rgba(110,52,18,0.95)'); gr.addColorStop(0.6, 'rgba(140,70,26,0.7)'); gr.addColorStop(1, 'rgba(140,70,26,0)'); g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
    for (const [x, y, r] of [[-27, -6.5, 2.6], [-15.5, -5, 1.6], [14.6, -5.2, 2], [27.4, -6.4, 2.2], [-32.6, -12, 1.4], [5, -4.2, 1.2]]) rust(x, y, r);
    for (const [x, y, w] of [[-20, -10.6, 4.4], [22.5, -11.6, 3.4], [-30, -16, 2.6]]) { const dg = g.createRadialGradient(x - 0.6, y - 0.6, 0.2, x, y, w); dg.addColorStop(0, 'rgba(0,0,0,0.38)'); dg.addColorStop(0.7, 'rgba(0,0,0,0.12)'); dg.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = dg; g.beginPath(); g.ellipse(x, y, w, w * 0.55, 0.2, 0, 7); g.fill();
      g.strokeStyle = 'rgba(255,255,255,0.35)'; g.lineWidth = 0.3; g.beginPath(); g.ellipse(x + 0.4, y + 0.3, w * 0.8, w * 0.4, 0.2, 3.6, 5.6); g.stroke(); }
  }
  g.restore();
  // glass: tinted, a sky reflection, the pillars in body colour (BMW: blacked-out, the kink in the rear window line)
  carPath(g, C.glass); const gl = g.createLinearGradient(0, C.roof, 0, -14); gl.addColorStop(0, type === 'bmw' ? '#1e2630' : '#3c5266'); gl.addColorStop(1, type === 'bmw' ? '#07090c' : '#18222c'); g.fillStyle = gl; g.fill();
  g.save(); carPath(g, C.glass); g.clip(); g.fillStyle = 'rgba(210,230,250,0.28)'; g.beginPath(); g.moveTo(-26, -14.5); g.lineTo(-18, C.roof); g.lineTo(-13, C.roof); g.lineTo(-21, -14.5); g.fill(); g.beginPath(); g.moveTo(1, -14.5); g.lineTo(7, C.roof); g.lineTo(9, C.roof); g.lineTo(3, -14.5); g.fill();
  const [pa, pb, pc] = C.pillars; g.fillStyle = type === 'bmw' ? '#0b0d10' : col; g.fillRect(pb - 0.9, C.roof - 1, 1.8, 9); g.fillRect(pa - 0.9, C.roof - 1, 1.6, 9);
  if (C.kink) { g.fillStyle = col; g.beginPath(); g.moveTo(-17.6, -14.6); g.lineTo(-15.2, -18.4); g.lineTo(-13.6, -18.6); g.lineTo(-14.2, -16.4); g.lineTo(-13.4, -14.6); g.closePath(); g.fill(); }
  g.restore();
  carPath(g, C.glass); g.strokeStyle = type === 'bmw' ? '#a9b0b8' : INKC; g.lineWidth = type === 'bmw' ? 0.45 : 0.4; g.stroke();      // (the BMW's chrome window line)
  // panel lines, handles, the mirror, the fuel flap
  g.strokeStyle = 'rgba(18,12,10,0.6)'; g.lineWidth = 0.32; g.beginPath(); g.moveTo(pb, -14.4); g.quadraticCurveTo(pb - 0.3, -8, pb - 0.2, -3.6); g.moveTo(pc + 0.4, -14.6); g.quadraticCurveTo(pc + 1.8, -8, pc + 0.8, -4.4); g.moveTo(pa + 1, -14.4); g.quadraticCurveTo(pa + 2.4, -8, pa + 1.4, -4.6); g.stroke();
  g.strokeStyle = 'rgba(18,12,10,0.45)'; g.beginPath(); g.moveTo(-33, -11.4); g.quadraticCurveTo(0, -12.2, 33, -10.6); g.stroke();      // (the shoulder crease)
  g.fillStyle = 'rgba(15,15,15,0.75)'; g.fillRect(pb - 5.2, -12.6, 2.6, 0.7); g.fillRect(pc - 4.6, -12.6, 2.6, 0.7);
  g.fillStyle = type === 'bmw' ? '#0b0d10' : col; g.beginPath(); g.moveTo(pc - 1.6, -15); g.quadraticCurveTo(pc + 0.6, -16.6, pc + 2.2, -15.4); g.lineTo(pc + 1.4, -14); g.closePath(); g.fill(); g.strokeStyle = INKC; g.lineWidth = 0.3; g.stroke();
  g.strokeStyle = 'rgba(18,12,10,0.4)'; g.beginPath(); g.arc(-27.5, -10.6, 1, 0, 7); g.stroke();
  // lights: slim, angular headlights; the tail lights an L; a blank plate at each end; bumpers, the BMW's kidneys on the nose
  const front = C.pts.filter(p => p[0] > 30), fx = Math.max(...front.map(p => p[0]));
  g.fillStyle = '#e9f1f6'; g.beginPath(); g.moveTo(fx - 0.6, -11.6); g.lineTo(fx - (type === 'bmw' ? 6.4 : 5), -12.3); g.lineTo(fx - (type === 'bmw' ? 5.6 : 4.2), -10.4); g.lineTo(fx - 0.3, -10); g.closePath(); g.fill(); g.strokeStyle = INKC; g.lineWidth = 0.3; g.stroke();
  if (type === 'bmw') { g.strokeStyle = '#ffffff'; g.lineWidth = 0.35; g.beginPath(); g.moveTo(fx - 5.6, -11.7); g.lineTo(fx - 1, -11.2); g.stroke(); }
  if (o.banged) { g.strokeStyle = '#333'; g.lineWidth = 0.25; g.beginPath(); g.moveTo(fx - 3.6, -12); g.lineTo(fx - 2.4, -10.8); g.lineTo(fx - 3, -10.2); g.stroke(); }
  const rx = Math.min(...C.pts.map(p => p[0]));
  g.fillStyle = '#b3141c'; g.beginPath(); g.moveTo(rx + 0.2, type === 'estate' ? -18 : -12.4); g.lineTo(rx + 2.6, type === 'estate' ? -18 : -12.6); g.lineTo(rx + 2.2, -10.4); g.lineTo(rx + 4.6, -10.4); g.lineTo(rx + 4.4, -9.4); g.lineTo(rx + 0.4, -9.2); g.closePath(); g.fill(); g.strokeStyle = INKC; g.lineWidth = 0.3; g.stroke();
  g.fillStyle = 'rgba(255,255,255,0.4)'; g.fillRect(rx + 0.6, -11.8, 1.2, 0.5);
  g.fillStyle = '#1a1b1e'; g.fillRect(rx - 0.4, -6.4, 7.4, 2.4); g.fillRect(fx - (o.banged ? 0 : 7), -6.4, 7.4, 2.4);      // (bumpers' lower trim)
  g.fillStyle = '#f2f2ee'; g.fillRect(rx - 0.5, -9, 0.9, 2.4); g.fillStyle = '#f5d33a'; g.fillRect(rx - 0.5, -9, 0.9, 2.4); g.fillStyle = '#f4f4f0'; g.fillRect(fx - 0.5, -8.6, 0.9, 2.2);      // (blank plates, rear yellow, front white)
  if (type === 'bmw') for (const ky of [-10.2, -8]) { g.fillStyle = '#cfd4d8'; rr(g, fx - 0.4, ky, 1.2, 1.9, 0.5); g.fill(); g.fillStyle = '#0d0f12'; rr(g, fx - 0.1, ky + 0.3, 0.7, 1.3, 0.3); g.fill(); }
  if (o.banged) { g.save(); g.translate(fx - 7.2, -4.6); g.rotate(0.16); g.fillStyle = '#2a2a2a'; g.fillRect(0, -1, 7.6, 2.2); g.restore(); }
  // the ink outline over it all
  g.lineJoin = 'round'; g.strokeStyle = INKC; g.lineWidth = lw; outline(); g.stroke();
}
function carWheel(g, d, kind, spin, banged) {
  const r = 4.9, cy = -4.9;
  g.fillStyle = '#0c0c0d'; g.beginPath(); g.arc(d, cy - 0.4, 6.1, Math.PI, 0); g.fill();      // (the arch's shadow inside)
  const ty = g.createRadialGradient(d, cy, r * 0.62, d, cy, r); ty.addColorStop(0, '#2b2b2e'); ty.addColorStop(0.8, '#1a1a1c'); ty.addColorStop(1, '#0d0d0e'); g.fillStyle = ty; g.beginPath(); g.arc(d, cy, r, 0, 7); g.fill();
  g.strokeStyle = '#120c0a'; g.lineWidth = 0.4; g.stroke();
  const rr2 = kind === 'multi' ? 3.5 : 3.1;
  if (kind === 'steel' && banged) { g.fillStyle = '#4a4740'; g.beginPath(); g.arc(d, cy, 2.8, 0, 7); g.fill(); g.fillStyle = '#2e2c28'; for (let i = 0; i < 4; i++) { const a = spin + i * Math.PI / 2; g.beginPath(); g.arc(d + Math.cos(a) * 1.7, cy + Math.sin(a) * 1.7, 0.35, 0, 7); g.fill(); } g.fillStyle = 'rgba(120,60,20,0.6)'; g.beginPath(); g.arc(d + 0.8, cy + 0.6, 1, 0, 7); g.fill(); }
  else {
    const rim = g.createLinearGradient(d, cy - rr2, d, cy + rr2); rim.addColorStop(0, '#eef1f4'); rim.addColorStop(0.5, kind === 'multi' ? '#8e959d' : '#b6bcc3'); rim.addColorStop(1, '#5b6168'); g.fillStyle = rim; g.beginPath(); g.arc(d, cy, rr2, 0, 7); g.fill();
    g.fillStyle = '#16181b'; const n = kind === 'multi' ? 10 : 5, w = kind === 'multi' ? 0.22 : 0.5;
    for (let i = 0; i < n; i++) { const a = spin + i / n * Math.PI * 2, a2 = a + Math.PI * 2 / n; g.beginPath(); g.moveTo(d + Math.cos(a + w) * 1.1, cy + Math.sin(a + w) * 1.1); g.lineTo(d + Math.cos(a + w * 0.6) * (rr2 - 0.35), cy + Math.sin(a + w * 0.6) * (rr2 - 0.35)); g.arc(d, cy, rr2 - 0.35, a + w * 0.6, a2 - w * 0.6); g.lineTo(d + Math.cos(a2 - w) * 1.1, cy + Math.sin(a2 - w) * 1.1); g.closePath(); g.fill(); }
    g.fillStyle = '#9aa1a9'; g.beginPath(); g.arc(d, cy, 0.9, 0, 7); g.fill(); g.strokeStyle = '#120c0a'; g.lineWidth = 0.25; g.beginPath(); g.arc(d, cy, rr2, 0, 7); g.stroke();
    if (kind === 'multi') { g.strokeStyle = 'rgba(200,40,40,0)'; }
  }
}
function car(g, x, y, col, s = 1, o = {}) {
  const type = o.bmw ? 'bmw' : o.banged ? 'estate' : (o.type || 'hatch'), C = CARS[type], bcol = o.bmw ? '#0e1013' : col;
  g.save(); g.translate(x, y); g.scale(s, s); g.lineJoin = 'round';
  const sg = g.createRadialGradient(0, 0, 4, 0, 0, 36); sg.addColorStop(0, 'rgba(0,0,0,0.42)'); sg.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = sg; g.save(); g.scale(1, 0.08); g.beginPath(); g.arc(0, 0, 38, 0, 7); g.fill(); g.restore();      // (its shadow on the ground)
  const T = g.getTransform(), px = Math.max(1, Math.min(14, Math.hypot(T.a, T.b))), key = type + bcol + (o.banged ? 'b' : '') + '|' + Math.round(px * 4);
  let c = CARC.get(key);
  if (!c) { c = document.createElement('canvas'); c.width = Math.ceil(76 * px); c.height = Math.ceil(30 * px); const cg = c.getContext('2d'); cg.setTransform(px, 0, 0, px, 38 * px, 27 * px); carBody(cg, type, bcol, o); if (CARC.size > 40) CARC.delete(CARC.keys().next().value); CARC.set(key, c); }
  for (const d of [-21, 21]) carWheel(g, d, C.wheel, o.spin || 0, o.banged && d < 0);
  g.drawImage(c, -38, -27, 76, 30);
  for (const d of [-21, 21]) { g.save(); g.beginPath(); g.rect(d - 6, -10.2, 12, 10.2); g.clip(); carWheel(g, d, C.wheel, o.spin || 0, o.banged && d < 0); g.restore(); }
  if (o.rods) {
    g.fillStyle = '#222'; g.fillRect(-10, -23.6, 1.4, 1.6); g.fillRect(1, -23.6, 1.4, 1.6); g.fillRect(-12, -24.4, 16, 0.9);
    const bend = o.bend || 0;
    for (const [dy, c] of [[-25, '#2a3a2a'], [-25.8, '#4a2a1a'], [-26.5, '#1a2a3a']]) { g.strokeStyle = c; g.lineWidth = 0.7; g.beginPath(); g.moveTo(12, dy + 0.6); g.lineTo(-30, dy); g.quadraticCurveTo(-40, dy + 0.5 + bend, -47, dy + 3 + bend * 1.6); g.stroke();
      g.fillStyle = '#111'; g.fillRect(8, dy - 0.4, 3, 1.4); }
    g.fillStyle = '#c8c8c8'; g.beginPath(); g.arc(7, -25.3, 0.9, 0, 7); g.fill();
    g.strokeStyle = '#6a5a3a'; g.lineWidth = 0.8; g.beginPath(); g.moveTo(-17, -16); g.lineTo(-28, -27); g.stroke(); g.strokeStyle = '#2a4a2a'; g.lineWidth = 0.5; g.beginPath(); g.ellipse(-30.5, -29.5, 3.4, 2.6, -0.7, 0, 7); g.stroke();
    g.beginPath(); for (let i = -2; i <= 2; i++) { g.moveTo(-30.5 + i * 1.1, -32); g.lineTo(-30.5 + i * 1.1 - 0.6, -27.4); } g.stroke(); }
  if (o.lit) { const b = g.createLinearGradient(34, 0, 110, 0); b.addColorStop(0, `rgba(255,240,180,${0.45 * o.lit})`); b.addColorStop(1, 'rgba(255,240,180,0)'); g.fillStyle = b; g.beginPath(); g.moveTo(34, -10.5); g.lineTo(110, -22); g.lineTo(110, 4); g.closePath(); g.fill(); }
  g.restore();
}
const PLACE_ART = {
  // THE CAGE: the sky, the lights, the fence, a goal
  cage(g) {
    const sk = g.createLinearGradient(0, 0, 0, 120); sk.addColorStop(0, '#10123f'); sk.addColorStop(1, '#6a3f8a'); g.fillStyle = sk; g.fillRect(-20, -40, 360, 170); g.fillStyle = '#fff'; for (let i = 0; i < 26; i++) g.fillRect((i * 53) % 320, (i * 29) % 60, 1.2, 1.2);
    for (const x of [26, 294]) { const l = g.createRadialGradient(x, 26, 2, x, 26, 46); l.addColorStop(0, 'rgba(255,246,205,0.95)'); l.addColorStop(1, 'rgba(255,240,180,0)'); g.fillStyle = l; g.fillRect(x - 46, -20, 92, 92); g.strokeStyle = '#8f97b8'; g.lineWidth = 3; g.beginPath(); g.moveTo(x, 28); g.lineTo(x, 122); g.stroke(); g.fillStyle = '#fffbe6'; g.strokeStyle = '#14101f'; g.lineWidth = 1.6; g.fillRect(x - 13, 18, 26, 13); g.strokeRect(x - 13, 18, 26, 13); }
    g.strokeStyle = 'rgba(200,210,240,0.45)'; g.lineWidth = 0.7; g.beginPath(); for (let x = -60; x < 330; x += 7) { g.moveTo(x, 58); g.lineTo(x + 60, 118); g.moveTo(x + 60, 58); g.lineTo(x, 118); } g.stroke(); g.strokeStyle = '#8b95bd'; g.lineWidth = 2.4; g.beginPath(); g.moveTo(-20, 58); g.lineTo(340, 58); for (let x = 0; x <= 320; x += 40) { g.moveTo(x, 58); g.lineTo(x, 118); } g.stroke();
    const bd = [['#0f5a3a', -20, 70], ['#f6efe0', 50, 58], ['#2a49b4', 212, 58], ['#ffd21c', 270, 70]]; for (const [c, x, w] of bd) { g.fillStyle = c; g.fillRect(x, 108, w, 17); g.strokeStyle = '#14101f'; g.lineWidth = 1.4; g.strokeRect(x, 108, w, 17); }
    const t = g.createLinearGradient(0, 124, 0, 200); t.addColorStop(0, '#2c8a43'); t.addColorStop(1, '#1c6a37'); g.fillStyle = t; g.fillRect(-20, 124, 360, 90); g.strokeStyle = '#fff'; g.lineWidth = 2.2; g.beginPath(); g.moveTo(-20, 126); g.lineTo(340, 126); g.moveTo(92, 126); g.ellipse(160, 126, 68, 26, 0, Math.PI, 0, true); g.stroke();
    g.fillStyle = 'rgba(12,24,44,0.55)'; g.fillRect(118, 80, 84, 45); g.strokeStyle = 'rgba(238,242,255,0.75)'; g.lineWidth = 0.7; g.beginPath(); for (let x = 118; x <= 202; x += 6) { g.moveTo(x, 80); g.lineTo(x, 125); } for (let y = 84; y < 125; y += 6) { g.moveTo(118, y); g.lineTo(202, y); } g.stroke(); g.strokeStyle = '#14101f'; g.lineWidth = 5.4; g.strokeRect(118, 80, 84, 60 - 13); g.strokeStyle = '#fff'; g.lineWidth = 3; g.beginPath(); g.moveTo(118, 127); g.lineTo(118, 80); g.lineTo(202, 80); g.lineTo(202, 127); g.stroke();
    g.fillStyle = '#2b8641'; g.fillRect(110, 128, 100, 3); g.fillStyle = '#ffd21c'; g.strokeStyle = '#14101f'; g.lineWidth = 1.6; g.fillRect(128, 62, 64, 14); g.strokeRect(128, 62, 64, 14); g.fillStyle = '#14101f'; g.font = '900 9px "Arial Black", Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('THE ASTRO', 160, 69.5);
    g.fillStyle = 'rgba(0,0,0,0.3)'; g.beginPath(); g.ellipse(162, 183, 13, 3.4, 0, 0, 7); g.fill(); emoji(g, '\uE08E', 160, 172, 22);
  },
  // THE OYSTERFLEET from its car park: black weatherboarding over a brick ground floor, orange tiled roofs, the gold lettering
  // on the boards, the little maroon "O Hotel & Pub" porch with flower barrels, the long wing to the right with its row of
  // white windows, and the maroon sign out by the road
  pub(g, W, H, { t, k, p, still }) {
    if (!still) sky(g, W, H, ['#4f8fe0', '#9fcaf5', '#dcecfb']); if (!still) { cloud(g, ((t * 5) % 400) - 60, 22, 22); cloud(g, ((t * 3 + 230) % 400) - 60, 14, 15); }      // (clear skies on the loading screen: the owner, 2026-12-04)
    const tiles = (x0, y0, x1, y1) => { g.save(); g.clip(); g.strokeStyle = 'rgba(120,40,10,0.35)'; g.lineWidth = 1; for (let y = y0 + 4; y < y1; y += 4) { g.beginPath(); g.moveTo(x0, y); g.lineTo(x1, y); g.stroke(); } g.restore(); };      // (inside the roof just filled)
    const boards = (x, y, w, h) => { g.fillStyle = '#1d2024'; g.fillRect(x, y, w, h); g.fillStyle = 'rgba(255,255,255,0.07)'; for (let yy = y + 3; yy < y + h; yy += 4) g.fillRect(x, yy, w, 1); };
    const brick = (x, y, w, h) => { g.fillStyle = '#c98a5a'; g.fillRect(x, y, w, h); g.fillStyle = 'rgba(90,40,20,0.22)'; for (let yy = y + 3; yy < y + h; yy += 4) { g.fillRect(x, yy, w, 0.8); for (let xx = x + ((yy - y) / 4 % 2) * 4; xx < x + w; xx += 8) g.fillRect(xx, yy - 3, 0.8, 3); } };
    const win = (x, y, w, h) => { g.fillStyle = '#f4f4f0'; g.fillRect(x - 1.5, y - 1.5, w + 3, h + 3); g.fillStyle = '#8fb3cf'; g.fillRect(x, y, w, h); g.fillStyle = 'rgba(255,255,255,0.45)'; g.fillRect(x, y, w, h * 0.35); g.fillStyle = '#f4f4f0'; g.fillRect(x + w / 2 - 0.7, y, 1.4, h); };
    // the long wing on the right: a low orange roof, black boards, a row of white windows, the brick underneath
    g.fillStyle = '#d0643a'; g.beginPath(); g.moveTo(186, 76); g.lineTo(196, 62); g.lineTo(W, 62); g.lineTo(W, 76); g.fill(); tiles(186, 62, W, 76);
    boards(188, 76, W - 188, 34); for (let x = 196; x < W; x += 24) win(x, 81, 18, 14); brick(188, 110, W - 188, 34); g.fillStyle = '#e8e2d6'; g.fillRect(186, 108, W - 186, 3);
    // the main block: a big gable on the left, a taller one behind in the middle
    g.fillStyle = '#c85c34'; g.beginPath(); g.moveTo(108, 52); g.lineTo(150, 14); g.lineTo(192, 52); g.fill(); tiles(118, 18, 182, 52);
    boards(118, 46, 72, 98); g.fillStyle = '#f4f4f0'; g.beginPath(); g.moveTo(112, 50); g.lineTo(150, 16); g.lineTo(188, 50); g.lineWidth = 2; g.strokeStyle = '#f4f4f0'; g.stroke();
    win(140, 34, 20, 12); win(166, 62, 18, 14);
    g.fillStyle = '#d4683e'; g.beginPath(); g.moveTo(8, 62); g.lineTo(40, 30); g.lineTo(108, 30); g.lineTo(128, 62); g.fill(); tiles(14, 32, 126, 62);
    for (const x of [44, 70]) { g.fillStyle = '#1d2024'; g.fillRect(x - 2, 36, 20, 18); g.fillStyle = '#d4683e'; g.beginPath(); g.moveTo(x - 4, 38); g.lineTo(x + 8, 30); g.lineTo(x + 20, 38); g.fill(); win(x + 1, 41, 14, 10); }
    boards(12, 62, 116, 46); g.strokeStyle = '#f4f4f0'; g.lineWidth = 2; g.beginPath(); g.moveTo(8, 63); g.lineTo(128, 63); g.stroke();
    win(20, 72, 14, 18);
    // the gold lettering on the boards
    g.fillStyle = '#e0b860'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `900 8.5px ${FONT}`; g.fillText('OYSTERFLEET', 76, 74); g.font = `900 5.5px ${FONT}`; g.fillText('HOTEL', 76, 83); g.fillText('PUB & RESTAURANT', 76, 91);
    brick(12, 108, 176, 36); g.fillStyle = '#e8e2d6'; g.fillRect(10, 106, 180, 3);
    for (const x of [22, 160]) { g.fillStyle = '#2a2a2e'; g.fillRect(x, 116, 14, 24); g.fillStyle = 'rgba(160,200,230,0.5)'; g.fillRect(x + 2, 118, 10, 9); }
    g.fillStyle = '#1e3d8a'; g.beginPath(); g.arc(48, 122, 4, 0, 7); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 0.8; g.stroke();      // (the blue plaque)
    // the porch: a little tiled gable, the maroon "O Hotel & Pub" panel, dark doors, leaded windows each side
    brick(76, 118, 68, 26); g.fillStyle = '#3a2416'; g.fillRect(98, 120, 24, 24); g.fillStyle = '#5a3a24'; g.fillRect(100, 122, 9, 22); g.fillRect(111, 122, 9, 22);
    for (const x of [82, 128]) { g.fillStyle = '#1a2a4a'; rr(g, x, 122, 11, 12, 5); g.fill(); g.strokeStyle = '#d8d8e0'; g.lineWidth = 0.6; g.beginPath(); g.moveTo(x + 5.5, 122); g.lineTo(x + 5.5, 134); g.moveTo(x, 128); g.lineTo(x + 11, 128); g.stroke(); }
    g.fillStyle = '#c85c34'; g.beginPath(); g.moveTo(70, 120); g.lineTo(110, 92); g.lineTo(150, 120); g.fill(); tiles(76, 96, 144, 120);
    g.fillStyle = '#8a1430'; g.beginPath(); g.moveTo(84, 120); g.lineTo(110, 100); g.lineTo(136, 120); g.fill(); g.strokeStyle = '#f2ece2'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(70, 120); g.lineTo(110, 92); g.lineTo(150, 120); g.stroke();
    const glow = 0.85 + 0.15 * Math.sin(t * 2) + k * 0.3; g.fillStyle = `rgba(255,255,255,${Math.min(1, glow)})`; g.font = `italic 900 10px Georgia, serif`; g.fillText('O', 110, 109); g.font = `900 4.6px ${FONT}`; g.fillText('Hotel & Pub', 110, 116.5);
    // flower barrels by the door, the flowers nodding
    for (const x of [90, 132]) { g.fillStyle = '#6a4224'; rr(g, x - 7, 140, 14, 12, 3); g.fill(); g.fillStyle = '#3a2412'; g.fillRect(x - 7, 143, 14, 1.2); g.fillRect(x - 7, 148, 14, 1.2);
      g.fillStyle = '#3e7a2a'; g.beginPath(); g.arc(x, 139, 7, Math.PI, 0); g.fill(); for (let i = 0; i < 7; i++) { g.fillStyle = ['#ff5fa8', '#e83e8c', '#fff'][i % 3]; g.beginPath(); g.arc(x - 6 + i * 2 + wob(t + i, 2, 0.6), 135 + (i % 2) * 2, 1.8, 0, 7); g.fill(); } }
    // the car park, its yellow lines, a car; the red lamp post
    g.fillStyle = '#9a9a96'; g.fillRect(0, 144, W, 10); g.fillStyle = '#55585e'; g.fillRect(0, 152, W, 48); g.strokeStyle = '#f2d23a'; g.lineWidth = 2; g.setLineDash([7, 5]); g.beginPath(); g.moveTo(0, 158); g.lineTo(W, 158); g.stroke(); g.setLineDash([]);
    g.strokeStyle = 'rgba(255,255,255,0.75)'; g.lineWidth = 1.5; for (const x of [10, 70, 130]) { g.beginPath(); g.moveTo(x, 200); g.lineTo(x + 12, 166); g.stroke(); }
     g.fillStyle = '#c8202a'; g.fillRect(222, 96, 2.5, 58); g.fillStyle = '#222'; g.fillRect(219, 92, 9, 5);
    // the roadside sign: maroon board, gold words, on black posts behind a hedge
    g.fillStyle = '#1a1a1a'; g.fillRect(258, 96, 4, 64); g.fillRect(304, 96, 4, 64); g.fillStyle = '#1a1a1a'; rr(g, 252, 92, 62, 42, 3); g.fill(); g.fillStyle = '#7a1022'; rr(g, 255, 95, 56, 36, 2); g.fill();
    g.strokeStyle = '#c9a24a'; g.lineWidth = 0.8; g.strokeRect(257.5, 97.5, 51, 31); g.fillStyle = '#e8c66a'; g.font = `italic 900 9px Georgia, serif`; g.fillText('Oysterfleet', 283, 107); g.font = `900 5px ${FONT}`; g.fillText('HOTEL PUB &', 283, 116); g.fillText('RESTAURANT', 283, 123);
    g.fillStyle = '#3c7a2e'; for (let i = 0; i < 7; i++) { g.beginPath(); g.arc(240 + i * 12, 158 + (i % 2) * 2, 9, 0, 7); g.fill(); } g.fillStyle = '#7a2a3e'; g.beginPath(); g.arc(296, 160, 7, 0, 7); g.fill();
    if (k > 0.1) { pint(g, 160, 120 - p * 34, 22); shout(g, 'CHEERS!', 160, 70 - p * 20, 18, '#ffd400'); }
  },
  // LEWIS'S HOUSE from the front: the right-hand white end-of-terrace, a brown roof with two chimneys, white windows, the flat
  // porch canopy, the white door with its fanlight and hanging baskets, the lawn, the red lattice-topped fence, the garage
  garden(g, W, H, { t, k, p, still }) {
    if (!still) sky(g, W, H, ['#4f86d8', '#9cc6ef', '#e6eef8']); if (!still) { cloud(g, ((t * 6) % 400) - 60, 26, 20); cloud(g, ((t * 4 + 210) % 400) - 60, 16, 14); }      // (clear skies on the loading screen: the owner, 2026-12-04)
    const win = (x, y, w, h) => { g.fillStyle = '#ffffff'; g.fillRect(x - 2, y - 2, w + 4, h + 4); g.fillStyle = '#9ab7cc'; g.fillRect(x, y, w, h); g.fillStyle = '#f2efe8'; g.fillRect(x + 1, y + 1, w * 0.3, h - 2); g.fillRect(x + w * 0.7 - 1, y + 1, w * 0.3, h - 2); g.fillStyle = '#ffffff'; g.fillRect(x + w / 2 - 0.8, y, 1.6, h); g.fillRect(x, y + h * 0.3, w, 1.4); };
    // the neighbours' brick end on the far left
    g.fillStyle = '#a8553c'; g.fillRect(0, 70, 22, 88); g.fillStyle = 'rgba(0,0,0,0.12)'; for (let y = 74; y < 158; y += 5) g.fillRect(0, y, 22, 1); g.fillStyle = '#5a3a2e'; g.beginPath(); g.moveTo(0, 60); g.lineTo(26, 60); g.lineTo(26, 70); g.lineTo(0, 70); g.fill();
    // the roof and its two chimneys (smoke drifting off one)
    for (let i = 0; i < 3; i++) { const u = (t * 0.25 + i / 3) % 1; g.fillStyle = `rgba(235,235,240,${0.45 * (1 - u)})`; g.beginPath(); g.arc(188 + u * 16, 16 - u * 14, 3 + u * 6, 0, 7); g.fill(); }
    g.fillStyle = '#9a4a30'; g.fillRect(60, 22, 12, 22); g.fillRect(182, 18, 12, 24); g.fillStyle = '#6a3020'; g.fillRect(58, 20, 16, 4); g.fillRect(180, 16, 16, 4);
    g.fillStyle = '#6e4a36'; g.beginPath(); g.moveTo(16, 70); g.lineTo(52, 36); g.lineTo(224, 36); g.lineTo(256, 70); g.fill(); g.save(); g.clip(); g.fillStyle = 'rgba(0,0,0,0.13)'; for (let y = 40; y < 70; y += 4) g.fillRect(16, y, 240, 1.2); g.restore();
    // the white walls: the house on the left, Lewis's on the right, a drainpipe between
    g.fillStyle = '#f3f2ee'; g.fillRect(22, 68, 230, 92); g.fillStyle = '#e2e0da'; g.fillRect(232, 68, 20, 92); g.fillStyle = '#cfcac0'; g.fillRect(132, 68, 2.5, 92);
    win(36, 80, 26, 18); win(92, 80, 18, 18); win(150, 80, 24, 18); win(206, 80, 14, 18);
    win(36, 122, 26, 24); win(92, 122, 30, 24);
    // the flat porch canopy over both doors
    g.fillStyle = '#7a6a5a'; g.fillRect(66, 112, 150, 4); g.fillStyle = '#5a4a3c'; g.fillRect(66, 116, 150, 1.5);
    // Lewis's white door, its fanlight, a hanging basket each side (they sway)
    const open = k > 0.05 ? Math.sin(p * Math.PI) : 0;
    g.fillStyle = '#e8e4dc'; g.fillRect(174, 118, 22, 42); g.fillStyle = '#3a3026'; g.fillRect(176, 126, 18, 34);
    g.fillStyle = '#ffffff'; g.fillRect(176, 126, 18 * (1 - open * 0.8), 34); g.strokeStyle = '#d8d4cc'; g.lineWidth = 1; g.strokeRect(176, 126, 18 * (1 - open * 0.8), 34);
    g.fillStyle = '#ffffff'; g.beginPath(); g.arc(185, 126, 8, Math.PI, 0); g.fill(); g.fillStyle = '#9ab7cc'; g.beginPath(); g.arc(185, 126, 6, Math.PI, 0); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 0.8; for (let i = 1; i < 4; i++) { const a = Math.PI + i * Math.PI / 4; g.beginPath(); g.moveTo(185, 126); g.lineTo(185 + Math.cos(a) * 6, 126 + Math.sin(a) * 6); g.stroke(); }
    g.fillStyle = '#c8a050'; g.beginPath(); g.arc(191, 144, 1, 0, 7); g.fill();
    for (const x of [166, 204]) { const sw = wob(t + x, 1.6, 1.2); g.strokeStyle = '#333'; g.lineWidth = 0.7; g.beginPath(); g.moveTo(x, 117); g.lineTo(x + sw, 124); g.stroke();
      g.fillStyle = '#3e7a2a'; g.beginPath(); g.arc(x + sw, 127, 5, 0, Math.PI); g.fill(); g.beginPath(); g.arc(x + sw, 126, 4.5, Math.PI, 0); g.fill(); for (let i = 0; i < 5; i++) { g.fillStyle = ['#ff8a3d', '#ffd84a', '#ff5fa8'][i % 3]; g.beginPath(); g.arc(x + sw - 4 + i * 2, 124 + (i % 2) * 3, 1.4, 0, 7); g.fill(); } }
    // the bin store and the side fence, the garage on the right, the paving
    g.fillStyle = '#ffffff'; g.fillRect(252, 112, 14, 48); g.fillStyle = '#7a5a3e'; g.fillRect(266, 104, 14, 56); g.fillStyle = 'rgba(0,0,0,0.18)'; for (let x = 268; x < 280; x += 3) g.fillRect(x, 104, 0.8, 56);
    g.fillStyle = '#9a5038'; g.fillRect(282, 92, 40, 70); g.fillStyle = 'rgba(0,0,0,0.12)'; for (let y = 96; y < 162; y += 4) g.fillRect(282, y, 40, 1); g.fillStyle = '#7a3a28'; g.fillRect(280, 88, 42, 5);
    g.fillStyle = '#b8a48a'; g.beginPath(); g.moveTo(186, 160); g.lineTo(W, 160); g.lineTo(W, H); g.lineTo(178, H); g.fill(); g.strokeStyle = 'rgba(0,0,0,0.12)'; g.lineWidth = 0.8; for (let y = 166; y < H; y += 6) { g.beginPath(); g.moveTo(186 - (y - 160) * 0.2, y); g.lineTo(W, y); g.stroke(); }
    // the lawn, the path to the door
    g.fillStyle = '#5c9a3a'; g.beginPath(); g.moveTo(0, 158); g.lineTo(190, 158); g.lineTo(178, H); g.lineTo(0, H); g.fill(); g.fillStyle = 'rgba(255,255,255,0.08)'; for (let i = 0; i < 4; i++) g.fillRect(0, 162 + i * 9, 186 - i * 2, 4);
    g.fillStyle = '#b0a898'; g.beginPath(); g.moveTo(176, 160); g.lineTo(196, 160); g.lineTo(226, 182); g.lineTo(200, 182); g.fill();
    // the red lattice-topped fence along the front (about a metre high), and the pavement out the front
    g.fillStyle = '#8a3a2a'; g.fillRect(0, 172, 140, 18); g.strokeStyle = 'rgba(0,0,0,0.25)'; g.lineWidth = 0.8; for (let x = 0; x < 140; x += 3.5) { g.beginPath(); g.moveTo(x, 179); g.lineTo(x, 190); g.stroke(); }
    g.save(); g.beginPath(); g.rect(0, 170, 140, 9); g.clip(); g.strokeStyle = '#b05a44'; g.lineWidth = 0.9; for (let x = -10; x < 150; x += 5) { g.beginPath(); g.moveTo(x, 179); g.lineTo(x + 7, 171); g.moveTo(x, 171); g.lineTo(x + 7, 179); g.stroke(); } g.restore();
    g.fillStyle = '#6a2a1e'; g.fillRect(0, 170, 140, 2); g.fillRect(0, 178.5, 140, 1.2); for (const x of [0, 46, 92, 136]) { g.fillStyle = '#d8d4cc'; g.fillRect(x, 168, 4, 22); }
    g.fillStyle = '#a9a7a1'; g.fillRect(0, 190, W, 10); g.fillStyle = '#cfcdc6'; g.fillRect(0, 190, W, 1.5); g.fillStyle = 'rgba(0,0,0,0.12)'; for (let x = 10; x < W; x += 24) g.fillRect(x, 191, 0.8, 9);
    if (k > 0.2) shout(g, 'ALRIGHT!', 186, 96, 16, '#ffd400');      // (Lewis and Ian, the cars and the dogs are its life: they move)
  },
  // LIDL: the white-grey clad box with its flat canopy, the glass corner front, the logo on its pylons, the car park
  shop(g, W, H, { t, k, p, still }) {
    if (!still) sky(g, W, H, ['#2f7fe0', '#7cb8f2', '#cfe6fb']); if (!still) { cloud(g, ((t * 6 + 40) % 400) - 60, 30, 24); cloud(g, ((t * 4 + 240) % 400) - 60, 18, 16); }      // (clear skies on the loading screen: the owner, 2026-12-04)
    g.fillStyle = '#3c6e3a'; for (let i = 0; i < 6; i++) { g.beginPath(); g.arc(8 + i * 14, 98 + (i % 2) * 3, 10, 0, 7); g.fill(); g.beginPath(); g.arc(300 + (i % 3) * 10, 96 + (i % 2) * 3, 9, 0, 7); g.fill(); }
    // the box: grey cladding panels, a flat roof, the canopy over the front
    g.fillStyle = '#d6d9de'; g.beginPath(); g.moveTo(30, 76); g.lineTo(196, 66); g.lineTo(306, 74); g.lineTo(306, 150); g.lineTo(30, 150); g.fill();
    g.strokeStyle = 'rgba(80,90,105,0.25)'; g.lineWidth = 0.8; for (let y = 86; y < 150; y += 12) { g.beginPath(); g.moveTo(30, y); g.lineTo(306, y); g.stroke(); } for (let x = 52; x < 306; x += 26) { g.beginPath(); g.moveTo(x, 70); g.lineTo(x, 150); g.stroke(); }
    g.fillStyle = '#eef0f3'; g.fillRect(30, 76, 166, 5); g.fillStyle = '#c4c8ce'; g.beginPath(); g.moveTo(150, 82); g.lineTo(312, 82); g.lineTo(312, 92); g.lineTo(150, 92); g.fill(); g.fillStyle = '#9aa0a8'; g.fillRect(150, 92, 162, 2);
    // the glass front, its mullions, people inside; the sliding doors (they open when you tap)
    const gl = g.createLinearGradient(0, 94, 0, 150); gl.addColorStop(0, '#3a4a5c'); gl.addColorStop(1, '#22303e'); g.fillStyle = gl; g.fillRect(156, 94, 150, 56);
    g.fillStyle = 'rgba(255,240,200,0.25)'; g.fillRect(156, 94, 150, 10); for (let i = 0; i < 5; i++) { g.fillStyle = ['#c62828', '#1e88e5', '#fdd835', '#43a047', '#8e24aa'][i]; g.fillRect(170 + i * 26 + wob(t + i, 0.8, 4), 120, 6, 18); g.fillStyle = '#e0b89a'; g.beginPath(); g.arc(173 + i * 26 + wob(t + i, 0.8, 4), 116, 3, 0, 7); g.fill(); }
    g.fillStyle = '#c4c8ce'; for (let x = 156; x <= 306; x += 15) g.fillRect(x - 1, 94, 2, 56);
    const open = k > 0.05 ? Math.sin(p * Math.PI) * 10 : 0; g.fillStyle = 'rgba(150,190,220,0.55)'; g.fillRect(216 - open, 112, 15, 38); g.fillRect(231 + open, 112, 15, 38); g.strokeStyle = '#9aa0a8'; g.lineWidth = 1.2; g.strokeRect(216 - open, 112, 15, 38); g.strokeRect(231 + open, 112, 15, 38);
    g.fillStyle = '#2a2a2a'; g.fillRect(98, 116, 22, 8); g.fillStyle = '#1e4ea8'; g.fillRect(132, 112, 10, 10); g.fillStyle = '#ffd400'; g.beginPath(); g.arc(137, 117, 4, 0, 7); g.fill();
    // the logo on its pylons: a blue square, the yellow circle with a red ring, LIDL in blue
    const logo = (x, y, s) => { g.fillStyle = '#9aa0a8'; g.fillRect(x - 1.5, y + s / 2, 3, 30); g.fillStyle = '#1e4ea8'; g.fillRect(x - s / 2, y - s / 2, s, s); g.strokeStyle = '#fff'; g.lineWidth = 1.2; g.strokeRect(x - s / 2, y - s / 2, s, s);
      g.fillStyle = '#ffd400'; g.beginPath(); g.arc(x, y, s * 0.4, 0, 7); g.fill(); g.strokeStyle = '#e53935'; g.lineWidth = s * 0.05; g.beginPath(); g.arc(x, y, s * 0.36, 0, 7); g.stroke();
      g.fillStyle = '#1e4ea8'; g.font = `900 ${s * 0.26}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('LIDL', x, y + s * 0.02); g.fillStyle = '#e53935'; g.fillRect(x - s * 0.1, y - s * 0.13, s * 0.03, s * 0.03); };
    logo(118, 48 + wob(t, 1, 0.3), 28); logo(250, 48, 26);
    // the trolley bay and its railings
    // the car park: dark tarmac, a yellow hatched bay, white lines, cars, a lamp post
    g.fillStyle = '#4a4e55'; g.fillRect(0, 150, W, 50); g.fillStyle = '#5a5e66'; g.fillRect(0, 150, W, 6);
    g.strokeStyle = '#8a929c'; g.lineWidth = 1.2; for (let x = 130; x < 300; x += 9) { g.beginPath(); g.moveTo(x, 146); g.lineTo(x, 158); g.stroke(); } g.beginPath(); g.moveTo(130, 148); g.lineTo(300, 148); g.stroke();
    g.strokeStyle = '#f2d23a'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(60, 200); g.lineTo(100, 166); g.lineTo(190, 166); g.lineTo(170, 200); g.stroke(); for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(104 + i * 14, 166); g.lineTo(92 + i * 14, 178); g.stroke(); }
    g.strokeStyle = 'rgba(255,255,255,0.8)'; g.lineWidth = 1.5; for (const x of [210, 250, 290]) { g.beginPath(); g.moveTo(x, 200); g.lineTo(x - 14, 166); g.stroke(); }
     g.fillStyle = '#7a8088'; g.fillRect(14, 60, 2.5, 120); g.fillRect(10, 58, 12, 3);
  },
  restaurant(g, W, H, st) {
    const { t } = st;
    sky(g, W, H, ['#0a0f30', '#1e1a50']); if (!st.still) { g.fillStyle = '#fff6c8'; g.beginPath(); g.arc(282, 22, 11, 0, 7); g.fill(); g.fillStyle = '#0e1238'; g.beginPath(); g.arc(287, 19, 9, 0, 7); g.fill(); }      // (the loading screen has its own moon: one moon)
    stars(g, t, 26, 4, 4, 312, 34, 9);
    g.fillStyle = '#efe2c8'; g.fillRect(20, 46, 280, 120); g.fillStyle = 'rgba(0,0,0,0.06)'; for (let y = 50; y < 166; y += 10) g.fillRect(20, y, 280, 1);
    g.fillStyle = '#d8c8a8'; g.fillRect(14, 40, 292, 8);
    // the red awning and the name
    g.fillStyle = '#8a0f1e'; g.fillRect(40, 58, 240, 16); for (let i = 0; i < 12; i++) { g.fillStyle = i % 2 ? '#8a0f1e' : '#b0182c'; g.beginPath(); g.moveTo(40 + i * 20, 74); g.lineTo(60 + i * 20, 74); g.arc(50 + i * 20, 74, 10, 0, Math.PI); g.fill(); }
    g.fillStyle = '#e8c66a'; g.font = 'italic 900 12px Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('La Grande Portion', 160, 66);
    for (const x of [44, 104, 196, 256]) { g.fillStyle = '#c9a24a'; rr(g, x - 2, 92, 24, 46, 12); g.fill(); const gr = g.createLinearGradient(0, 94, 0, 138); gr.addColorStop(0, '#ffcf7a'); gr.addColorStop(1, '#ff8a3d'); g.fillStyle = gr; rr(g, x, 94, 20, 42, 10); g.fill(); g.fillStyle = '#fff6c8'; g.beginPath(); g.ellipse(x + 10, 124, 2, 3.5 + Math.sin(t * 12 + x) * 0.6, 0, 0, 7); g.fill(); }
    g.fillStyle = '#3a0a10'; rr(g, 142, 96, 36, 70, 18); g.fill(); g.fillStyle = '#ffcf7a'; rr(g, 146, 100, 28, 30, 14); g.fill(); g.fillStyle = '#d4af37'; g.beginPath(); g.arc(170, 134, 1.6, 0, 7); g.fill();
    for (const x of [124, 196]) { g.fillStyle = '#6a3a1e'; g.fillRect(x - 7, 152, 14, 14); g.fillStyle = '#2e6b2e'; g.beginPath(); g.moveTo(x, 104); g.lineTo(x + 10, 152); g.lineTo(x - 10, 152); g.fill(); g.fillStyle = 'rgba(255,255,255,0.2)'; g.beginPath(); g.moveTo(x, 106); g.lineTo(x - 4, 150); g.lineTo(x - 9, 150); g.fill(); }
    g.fillStyle = '#2a2a2e'; g.fillRect(0, 166, W, 34); g.fillStyle = '#a0101e'; g.beginPath(); g.moveTo(144, 166); g.lineTo(176, 166); g.lineTo(190, 200); g.lineTo(130, 200); g.fill();
  },
  bedroom(g, W, H, { t, k, p }) {
    sky(g, W, H, ['#3a2a6a', '#1f2f7f']); g.fillStyle = 'rgba(255,255,255,0.05)'; for (let x = 0; x < W; x += 24) g.fillRect(x, 0, 12, 140);
    g.fillStyle = '#6b4a2e'; g.fillRect(0, 140, W, 60); g.strokeStyle = 'rgba(0,0,0,0.2)'; for (let i = 0; i < 8; i++) { g.beginPath(); g.moveTo(0, 146 + i * 8); g.lineTo(W, 146 + i * 8); g.stroke(); }
    // window: a street lamp outside
    g.fillStyle = '#fff'; g.fillRect(22, 18, 70, 56); g.fillStyle = '#0e1640'; g.fillRect(26, 22, 62, 48); g.fillStyle = '#ffd27a'; g.beginPath(); g.arc(70, 36, 4, 0, 7); g.fill(); g.fillStyle = 'rgba(255,210,122,0.2)'; g.beginPath(); g.arc(70, 36, 12, 0, 7); g.fill(); g.fillStyle = '#fff'; g.fillRect(56, 22, 2, 48); g.fillStyle = '#3949ab'; g.fillRect(16, 14, 14, 66); g.fillRect(84, 14, 14, 66);
    // a poster: a burger, obviously
    g.fillStyle = '#034694'; g.save(); g.translate(132, 40); g.rotate(-0.05); g.fillRect(-20, -22, 40, 50); burger(g, 0, 0, 24); g.fillStyle = '#ffd400'; g.font = `900 7px ${FONT}`; g.textAlign = 'center'; g.fillText('ONE MORE', 0, 18); g.restore();
    // the bed
    g.fillStyle = '#5a3a22'; g.fillRect(16, 104, 12, 66); g.fillStyle = '#f2f2f2'; rr(g, 26, 108, 44, 20, 8); g.fill(); g.fillStyle = '#1e4ea8'; rr(g, 26, 122, 150, 40, 10); g.fill(); g.fillStyle = 'rgba(255,255,255,0.15)'; for (let x = 40; x < 170; x += 22) g.fillRect(x, 122, 8, 40); g.fillStyle = '#3a2214'; g.fillRect(170, 128, 10, 42);
    g.fillStyle = '#8a5a2e'; g.fillRect(100, 160, 50, 4);
    // the TV and the console, glowing
    g.fillStyle = '#4a3020'; g.fillRect(216, 112, 90, 40); g.fillStyle = '#111'; rr(g, 222, 64, 78, 48, 4); g.fill(); const tvc = k > 0.05 ? '#fff' : `hsl(${(t * 60) % 360},70%,55%)`; g.fillStyle = tvc; g.fillRect(226, 68, 70, 40);
    g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(240, 90, 10, 14); g.fillRect(270, 82 + wob(t, 3, 4), 10, 10); g.fillStyle = '#222'; rr(g, 236, 126, 34, 10, 3); g.fill(); g.fillStyle = '#39ff14'; g.fillRect(262, 129, 3, 3);
    const tg = g.createRadialGradient(261, 88, 4, 261, 88, 70); tg.addColorStop(0, 'rgba(120,200,255,0.18)'); tg.addColorStop(1, 'rgba(120,200,255,0)'); g.fillStyle = tg; g.fillRect(180, 30, 140, 140);
    // a pyramid of cans (that falls over when you tap) and a pizza box
    const cols = ['#c62828', '#39ff14', '#1e88e5']; let n = 0; for (let r = 0; r < 3; r++) for (let i = 0; i < 3 - r; i++) { const fall = k > 0.05 ? Math.min(1, p * 2) * (r + 1) : 0, x = 200 + i * 14 + r * 7 + fall * 12 * (i - 1 + r), y = 192 - r * 18 + fall * r * 9;
      g.save(); g.translate(x, y); g.rotate(fall * 0.5 * (i - 1 + r * 0.6)); g.fillStyle = cols[n++ % 3]; rr(g, -6, -16, 12, 16, 2); g.fill(); g.fillStyle = '#ddd'; g.fillRect(-6, -16, 12, 2); g.restore(); }
    g.fillStyle = '#d9b77a'; g.save(); g.translate(96, 186); g.rotate(-0.1); g.fillRect(-28, -8, 56, 10); g.fillStyle = '#c62828'; g.font = `900 7px ${FONT}`; g.textAlign = 'center'; g.fillText('PIZZA', 0, -1); g.restore();
    if (k > 0.2) shout(g, 'CRASH!', 214, 128, 16, '#ffd400');
  },
  grid(g, W, H, { t, k, p }) {
    sky(g, W, H, ['#f4f5f7', '#dfe2e7']); const vy = 70;
    g.fillStyle = '#c8ccd2'; g.fillRect(0, vy, W, H - vy); g.strokeStyle = '#9aa0a8'; g.lineWidth = 1;
    for (let i = -12; i <= 12; i++) { g.beginPath(); g.moveTo(160 + i * 8, vy); g.lineTo(160 + i * 60, H); g.stroke(); }
    for (let j = 1; j < 10; j++) { const y = vy + (H - vy) * Math.pow(j / 10, 1.8); g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
    const a = t * 0.6 + (k > 0.05 ? p * Math.PI * 2 : 0), s = 26, cx = 160, cy = 128; g.fillStyle = 'rgba(0,0,0,0.15)'; g.beginPath(); g.ellipse(cx, cy + 34, 34, 8, 0, 0, 7); g.fill();
    const pts = [0, 1, 2, 3].map(i => [Math.cos(a + i * Math.PI / 2) * s, Math.sin(a + i * Math.PI / 2) * s * 0.45]);
    for (let i = 0; i < 4; i++) { const [x0, z0] = pts[i], [x1, z1] = pts[(i + 1) % 4]; if (z0 + z1 < 0) continue; g.fillStyle = ['#ffd400', '#39ff14', '#4fc3ff', '#ff4fa3'][i]; g.beginPath(); g.moveTo(cx + x0, cy + z0 - 10); g.lineTo(cx + x1, cy + z1 - 10); g.lineTo(cx + x1, cy + z1 + 30); g.lineTo(cx + x0, cy + z0 + 30); g.fill(); }
    g.fillStyle = '#fff'; g.beginPath(); pts.forEach(([x, z], i) => i ? g.lineTo(cx + x, cy + z - 10) : g.moveTo(cx + x, cy + z - 10)); g.fill(); g.strokeStyle = '#888'; g.stroke();
    g.fillStyle = '#111'; rr(g, 104, 16, 112, 26, 6); g.fill(); g.fillStyle = '#39ff14'; g.font = `900 13px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('>_ TEST GRID', 160, 30);
  },
};
// ---- THE DETAIL PASS (2026-12-03, the owner: "more realistic architecture and detail ... in the comic-ink style"): brick
// courses, roof tiles, sills and frames, fascias, shadows from one light (high on the left) and ink edges over each place's
// picture. It never moves, so it's painted once into a cached canvas the size it's shown and laid over the picture (the
// picker redraws the picture every frame: this costs one drawImage)
const DETC = new Map();
const INKL = '#120c0a';
function dRng(seed) { return () => (seed = (seed * 16807) % 2147483647) / 2147483647; }
function dBrick(g, x, y, w, h, o = {}) {      // brick courses (65 mm a course: ~1 unit at the picture's scale), each brick its own shade
  const r = dRng(o.seed || 7), bh = o.bh || 1.6, bw = bh * 3;
  g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
  for (let row = 0, yy = y; yy < y + h; row++, yy += bh) for (let xx = x - (row % 2) * bw / 2; xx < x + w; xx += bw) { const v = r(); g.fillStyle = v < 0.3 ? 'rgba(0,0,0,0.13)' : v > 0.82 ? 'rgba(255,220,190,0.12)' : 'rgba(0,0,0,0.03)'; g.fillRect(xx + 0.15, yy + 0.15, bw - 0.3, bh - 0.3); }
  g.fillStyle = o.mortar || 'rgba(235,225,210,0.38)'; for (let yy = y; yy < y + h; yy += bh) g.fillRect(x, yy, w, 0.22);
  for (let row = 0, yy = y; yy < y + h; row++, yy += bh) for (let xx = x - (row % 2) * bw / 2; xx < x + w; xx += bw) g.fillRect(xx, yy, 0.22, bh);
  g.restore();
}
function dTiles(g, pts, y0, y1, o = {}) {      // a tiled roof: courses with staggered joints, darker under each lap
  g.save(); g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); g.clip();
  const th = o.th || 3, tw = o.tw || 4.2, xs = Math.min(...pts.map(p => p[0])), xe = Math.max(...pts.map(p => p[0])), r = dRng(o.seed || 3);
  for (let row = 0, yy = y0; yy < y1; row++, yy += th) { const gr = g.createLinearGradient(0, yy, 0, yy + th); gr.addColorStop(0, 'rgba(255,255,255,0.1)'); gr.addColorStop(0.75, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,0.32)'); g.fillStyle = gr; g.fillRect(xs, yy, xe - xs, th);
    g.fillStyle = 'rgba(0,0,0,0.25)'; for (let xx = xs - (row % 2) * tw / 2; xx < xe; xx += tw) { g.fillRect(xx, yy + 0.4, 0.3, th - 0.4); if (r() < 0.12) { g.fillStyle = 'rgba(0,0,0,0.12)'; g.fillRect(xx + 0.3, yy, tw - 0.3, th); g.fillStyle = 'rgba(0,0,0,0.25)'; } } }
  g.restore();
}
function dWin(g, x, y, w, h, o = {}) {      // a window's ink edge, its sill and the shadow it throws, a pane's reflection
  g.save(); g.lineJoin = 'round';
  g.fillStyle = 'rgba(255,255,255,0.22)'; g.beginPath(); g.moveTo(x + w * 0.1, y + h); g.lineTo(x + w * 0.55, y); g.lineTo(x + w * 0.72, y); g.lineTo(x + w * 0.27, y + h); g.fill();
  g.fillStyle = 'rgba(0,0,0,0.16)'; g.fillRect(x, y, w, h * 0.14);      // (the head of the frame shades the glass)
  if (o.sill !== false) { g.fillStyle = o.sillCol || '#f6f5f1'; g.fillRect(x - 3.5, y + h + 1.6, w + 7, 2.2); g.fillStyle = 'rgba(0,0,0,0.2)'; g.fillRect(x - 3, y + h + 3.8, w + 6, 2.2); g.strokeStyle = INKL; g.lineWidth = 0.45; g.strokeRect(x - 3.5, y + h + 1.6, w + 7, 2.2); }
  g.strokeStyle = INKL; g.lineWidth = 0.6; g.strokeRect(x - 2, y - 2, w + 4, h + 4); g.lineWidth = 0.35; g.strokeRect(x, y, w, h);
  g.restore();
}
function dLight(g, x, y, w, h, a = 0.16) {      // one light, high on the left: lit towards it, shaded away from it
  const gr = g.createLinearGradient(x, y, x + w, y + h); gr.addColorStop(0, `rgba(255,236,200,${a * 0.6})`); gr.addColorStop(0.5, 'rgba(0,0,0,0)'); gr.addColorStop(1, `rgba(10,16,48,${a})`); g.fillStyle = gr; g.fillRect(x, y, w, h);
}
function dShadow(g, x, y, w, h, a = 0.3, up = false) { const gr = g.createLinearGradient(0, y, 0, y + h); gr.addColorStop(up ? 1 : 0, `rgba(0,0,0,${a})`); gr.addColorStop(up ? 0 : 1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(x, y, w, h); }
const PLACE_DETAIL = {
  garden(g, W, H) {      // Lewis's: the semi's render, the tiled hipped roof, white uPVC, the neighbours' brick, the garage
    dTiles(g, [[16, 70], [52, 36], [224, 36], [256, 70]], 36, 72, { th: 3.4, tw: 4.6, seed: 5 });
    g.fillStyle = 'rgba(0,0,0,0.16)'; g.beginPath(); g.moveTo(224, 36); g.lineTo(256, 70); g.lineTo(200, 70); g.lineTo(206, 36); g.fill();      // (the hip turned away from the sun)
    g.fillStyle = '#5a3e2e'; g.fillRect(50, 34.4, 176, 2.6); g.strokeStyle = INKL; g.lineWidth = 0.6; g.strokeRect(50, 34.4, 176, 2.6);
    for (let x = 52; x < 224; x += 6) { g.fillStyle = 'rgba(0,0,0,0.2)'; g.fillRect(x, 34.6, 0.4, 2.2); }
    g.lineWidth = 0.8; g.beginPath(); g.moveTo(16, 70); g.lineTo(52, 36); g.lineTo(224, 36); g.lineTo(256, 70); g.stroke();
    for (const [x, y, w, h] of [[60, 22, 12, 22], [182, 18, 12, 24]]) { dBrick(g, x, y + 2, w, h - 2, { bh: 1.5, seed: x }); g.strokeStyle = INKL; g.lineWidth = 0.6; g.strokeRect(x, y, w, h); g.fillStyle = '#7a3a24'; g.fillRect(x + 2, y - 4.5, 3, 3); g.fillRect(x + 7, y - 4.5, 3, 3); g.strokeRect(x + 2, y - 4.5, 3, 3); g.strokeRect(x + 7, y - 4.5, 3, 3); }
    // fascia board and the shadow under the eaves; a rendered wall's grain; the light
    g.fillStyle = '#fbfbf8'; g.fillRect(18, 68, 236, 2.8); g.strokeStyle = INKL; g.lineWidth = 0.5; g.strokeRect(18, 68, 236, 2.8); dShadow(g, 22, 70.8, 230, 7, 0.22);
    const r = dRng(19); g.fillStyle = 'rgba(0,0,0,0.05)'; for (let i = 0; i < 900; i++) g.fillRect(22 + r() * 230, 71 + r() * 88, 0.5, 0.5);
    dLight(g, 22, 70, 230, 90, 0.14); g.fillStyle = 'rgba(0,0,0,0.1)'; g.fillRect(232, 70, 20, 90);
    for (const [x, y, w, h] of [[36, 80, 26, 18], [92, 80, 18, 18], [150, 80, 24, 18], [206, 80, 14, 18], [36, 122, 26, 24], [92, 122, 30, 24]]) dWin(g, x, y, w, h);
    dShadow(g, 64, 117.5, 154, 5, 0.25); g.strokeStyle = INKL; g.lineWidth = 0.55; g.strokeRect(66, 112, 150, 5.5);      // (the porch canopy and its shadow)
    // the door: panels, a step, the frame
    g.strokeStyle = 'rgba(0,0,0,0.22)'; g.lineWidth = 0.5; for (const [x, y, w, h] of [[178.5, 129, 5.5, 12], [186, 129, 5.5, 12], [178.5, 144, 5.5, 12], [186, 144, 5.5, 12]]) g.strokeRect(x, y, w, h);
    g.fillStyle = '#d6d2ca'; g.fillRect(171, 158.6, 28, 2.2); g.strokeStyle = INKL; g.lineWidth = 0.5; g.strokeRect(171, 158.6, 28, 2.2); g.lineWidth = 0.6; g.strokeRect(174, 118, 22, 42);
    // the drainpipe, the gutter
    g.fillStyle = '#e9e7e2'; g.fillRect(131.4, 70, 3.6, 90); g.strokeStyle = INKL; g.lineWidth = 0.4; g.strokeRect(131.4, 70, 3.6, 90); for (let y = 82; y < 160; y += 14) g.strokeRect(130.8, y, 4.8, 1.4);
    // the neighbours' brick, the garage's brick, its up-and-over door; the house's foot in shadow
    dBrick(g, 0, 70, 22, 88, { seed: 3 }); dBrick(g, 282, 92, 40, 70, { seed: 9 }); dLight(g, 282, 92, 40, 70, 0.18);
    g.fillStyle = '#e6e3dc'; g.fillRect(288, 118, 30, 42); g.strokeStyle = INKL; g.lineWidth = 0.55; g.strokeRect(288, 118, 30, 42); g.strokeStyle = 'rgba(0,0,0,0.16)'; for (let y = 122; y < 160; y += 3.4) { g.beginPath(); g.moveTo(288, y); g.lineTo(318, y); g.stroke(); }
    g.strokeStyle = INKL; g.lineWidth = 0.6; g.strokeRect(282, 92, 40, 70); g.strokeRect(22, 68, 230, 92);
    dShadow(g, 22, 154, 230, 6, 0.18, true);
    g.strokeStyle = 'rgba(18,12,10,0.6)'; g.lineWidth = 0.5; g.strokeRect(0, 170, 140, 20); g.beginPath(); g.moveTo(0, 190); g.lineTo(W, 190); g.stroke();
    dShadow(g, 0, 190, W, 4, 0.18);      // (the kerb's edge)
  },
  restaurant(g, W, H) {      // La Grande Portion: dressed stone, a cornice, gilt-framed arched windows, the awning, a proper entrance, flagstones
    const r = dRng(11); g.save(); g.beginPath(); g.rect(20, 48, 280, 118); g.rect(38, 56, 244, 30); for (const x of [44, 104, 196, 256]) g.roundRect(x - 2, 92, 24, 46, 12); g.roundRect(142, 96, 36, 70, 18); for (const x of [124, 196]) { g.moveTo(x, 102); g.lineTo(x + 11, 152); g.lineTo(x + 8, 166); g.lineTo(x - 8, 166); g.lineTo(x - 11, 152); g.closePath(); } g.clip('evenodd');
    for (let row = 0, y = 48; y < 166; row++, y += 6) for (let x = 20 - (row % 2) * 9; x < 300; x += 18) { const v = r(); g.fillStyle = v < 0.35 ? 'rgba(120,90,50,0.1)' : v > 0.8 ? 'rgba(255,255,255,0.12)' : 'rgba(0,0,0,0.02)'; g.fillRect(x + 0.3, y + 0.3, 17.4, 5.4); g.strokeStyle = 'rgba(110,86,54,0.35)'; g.lineWidth = 0.35; g.strokeRect(x + 0.3, y + 0.3, 17.4, 5.4); }
    g.restore();
    // the cornice: a moulded band with dentils, its shadow on the stone
    g.fillStyle = '#e8dcc0'; g.fillRect(12, 38, 296, 4); g.fillStyle = '#cbb890'; g.fillRect(14, 42, 292, 6); g.fillStyle = 'rgba(0,0,0,0.25)'; for (let x = 16; x < 304; x += 5) g.fillRect(x, 44, 2.6, 4); g.strokeStyle = INKL; g.lineWidth = 0.6; g.strokeRect(12, 38, 296, 4); g.strokeRect(14, 42, 292, 6); dShadow(g, 20, 48, 280, 7, 0.28);
    // pilasters between the bays, plinth along the foot
    for (const x of [30, 84, 136, 184, 236, 290]) { g.fillStyle = 'rgba(255,248,230,0.55)'; g.fillRect(x - 3, 88, 6, 72); g.fillStyle = 'rgba(0,0,0,0.12)'; g.fillRect(x + 1.5, 88, 1.5, 72); g.strokeStyle = 'rgba(18,12,10,0.5)'; g.lineWidth = 0.4; g.strokeRect(x - 3, 88, 6, 72); g.fillStyle = '#d8c8a2'; g.fillRect(x - 4.5, 86, 9, 3); g.strokeRect(x - 4.5, 86, 9, 3); }
    g.fillStyle = '#b8a47e'; g.fillRect(20, 160, 280, 6); g.strokeStyle = INKL; g.lineWidth = 0.5; g.strokeRect(20, 160, 280, 6);
    // the awning's folds and its shadow; the windows' gilt frames, glazing bars and sills
    dShadow(g, 40, 84, 240, 8, 0.3); g.strokeStyle = 'rgba(0,0,0,0.25)'; g.lineWidth = 0.4; for (let x = 50; x < 280; x += 20) { g.beginPath(); g.moveTo(x, 58); g.lineTo(x, 74); g.stroke(); }
    g.strokeStyle = INKL; g.lineWidth = 0.6; g.strokeRect(40, 58, 240, 16); for (let i = 0; i < 12; i++) { g.beginPath(); g.arc(50 + i * 20, 74, 10, 0, Math.PI); g.stroke(); }
    for (const x of [44, 104, 196, 256]) { g.save(); g.beginPath(); g.roundRect(x, 94, 20, 42, 10); g.clip(); g.strokeStyle = 'rgba(90,50,10,0.55)'; g.lineWidth = 0.7; g.beginPath(); g.moveTo(x + 10, 94); g.lineTo(x + 10, 136); g.moveTo(x, 112); g.lineTo(x + 20, 112); g.stroke(); g.fillStyle = 'rgba(255,255,255,0.2)'; g.beginPath(); g.moveTo(x + 2, 136); g.lineTo(x + 12, 94); g.lineTo(x + 16, 94); g.lineTo(x + 6, 136); g.fill(); g.restore();
      g.strokeStyle = INKL; g.lineWidth = 0.6; g.beginPath(); g.roundRect(x - 2, 92, 24, 46, 12); g.stroke(); g.fillStyle = '#d8c8a2'; g.fillRect(x - 4, 138, 28, 2.6); g.strokeRect(x - 4, 138, 28, 2.6); dShadow(g, x - 3, 140.6, 26, 3, 0.25);
      g.fillStyle = '#d4af37'; g.beginPath(); g.moveTo(x + 6, 92); g.lineTo(x + 10, 87.5); g.lineTo(x + 14, 92); g.fill(); g.stroke(); }      // (a keystone)
    // the entrance: a stone surround with a pediment, a brass kick plate, two steps
    g.fillStyle = '#e4d6b6'; g.beginPath(); g.moveTo(136, 96); g.lineTo(160, 82); g.lineTo(184, 96); g.closePath(); g.fill(); g.strokeStyle = INKL; g.lineWidth = 0.6; g.stroke(); dShadow(g, 140, 96, 40, 3, 0.25);
    g.strokeStyle = INKL; g.lineWidth = 0.8; g.beginPath(); g.roundRect(142, 96, 36, 70, 18); g.stroke(); g.lineWidth = 0.4; g.beginPath(); g.roundRect(146, 100, 28, 30, 14); g.stroke();
    g.fillStyle = '#c9a24a'; g.fillRect(146, 156, 28, 4); g.strokeRect(146, 156, 28, 4);
    g.fillStyle = '#cdbf9e'; g.fillRect(136, 164, 48, 2.5); g.fillRect(132, 166, 56, 2.5); g.strokeRect(136, 164, 48, 2.5); g.strokeRect(132, 166, 56, 2.5);
    // the menu in its brass case by the door
    g.fillStyle = '#1a0508'; g.fillRect(208, 118, 13, 17); g.fillStyle = '#f4ead0'; g.fillRect(209.6, 119.6, 9.8, 13.8); g.strokeStyle = '#c9a24a'; g.lineWidth = 0.8; g.strokeRect(208, 118, 13, 17); g.fillStyle = 'rgba(60,40,20,0.6)'; for (let y = 122; y < 132; y += 2) g.fillRect(211, y, 7, 0.5);
    // flagstones, the kerb, light spilling from the windows onto the pavement
    g.strokeStyle = 'rgba(255,255,255,0.08)'; g.lineWidth = 0.5; for (let y = 172; y < 200; y += 9) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); } for (let x = -40; x < W + 40; x += 22) { g.beginPath(); g.moveTo(x, 166); g.lineTo(x + (x - 160) * 0.3, 200); g.stroke(); }
    for (const x of [54, 114, 206, 266]) { const gl = g.createRadialGradient(x, 170, 1, x, 170, 26); gl.addColorStop(0, 'rgba(255,190,110,0.3)'); gl.addColorStop(1, 'rgba(255,190,110,0)'); g.fillStyle = gl; g.fillRect(x - 26, 166, 52, 34); }
    dShadow(g, 0, 166, W, 5, 0.35); g.strokeStyle = INKL; g.lineWidth = 0.6; g.strokeRect(20, 46, 280, 120);
  },
  pub(g, W, H) {      // the Oysterfleet: clay-tiled roofs with ridges and gutters, black weatherboard, red brick in proper courses, white uPVC, a paved apron
    const ink = (w = 0.6) => { g.strokeStyle = INKL; g.lineWidth = w; }, poly = (pts) => { g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); };
    // the roofs: tile courses, the shaded slope, ridge tiles, the ink edge
    const roofs = [[[186, 76], [196, 62], [W, 62], [W, 76]], [[108, 52], [150, 14], [192, 52]], [[8, 62], [40, 30], [108, 30], [128, 62]]];
    roofs.forEach((r, i) => { dTiles(g, r, Math.min(...r.map(p => p[1])), Math.max(...r.map(p => p[1])), { th: 3, tw: 4.2, seed: 4 + i }); poly(r); ink(0.7); g.stroke(); });
    g.fillStyle = 'rgba(0,0,0,0.15)'; poly([[150, 14], [192, 52], [150, 52]]); g.fill(); poly([[108, 30], [128, 62], [104, 62], [100, 30]]); g.fill();      // (the slopes turned from the sun)
    g.fillStyle = '#8a3a20'; g.fillRect(40, 28.6, 68, 2.4); g.fillRect(196, 60.6, W - 196, 2.4); ink(0.5); g.strokeRect(40, 28.6, 68, 2.4); g.strokeRect(196, 60.6, W - 196, 2.4);
    for (let x = 42; x < 108; x += 5) { g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(x, 28.8, 0.4, 2); }
    // gutters along the eaves and a downpipe at each corner
    for (const [x, y, w] of [[8, 62, 120], [186, 76, W - 186], [108, 51, 12]]) { g.fillStyle = '#2a2a2e'; g.fillRect(x, y - 0.4, w, 2.2); ink(0.4); g.strokeRect(x, y - 0.4, w, 2.2); dShadow(g, x + 4, y + 1.8, w - 4, 5, 0.25); }
    for (const [x, y0, y1] of [[13, 63, 108], [186, 52, 144], [316, 78, 110]]) { g.fillStyle = '#26262a'; g.fillRect(x, y0, 2.4, y1 - y0); ink(0.35); g.strokeRect(x, y0, 2.4, y1 - y0); for (let y = y0 + 10; y < y1; y += 16) g.strokeRect(x - 0.5, y, 3.4, 1.2); }
    // the weatherboard: each board's lap catches the light
    g.save(); g.beginPath(); g.rect(12, 63, 116, 43); g.rect(118, 46, 70, 60); g.rect(188, 76, W - 188, 32); g.clip();
    for (let y = 46; y < 108; y += 4) { g.fillStyle = 'rgba(255,255,255,0.06)'; g.fillRect(0, y, W, 0.6); g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(0, y + 3.2, W, 0.8); }
    const r = dRng(23); g.fillStyle = 'rgba(255,255,255,0.03)'; for (let i = 0; i < 500; i++) g.fillRect(r() * W, 46 + r() * 62, 3 + r() * 6, 0.4);
    g.restore(); ink(0.6); g.strokeRect(12, 63, 116, 43); g.strokeRect(118, 46, 70, 60); g.strokeRect(188, 76, W - 188, 32);
    // the brick: real courses, with the doors, windows, plaque, barrels, sign and posts left clear
    g.save(); g.beginPath(); g.rect(12, 109, 176, 35); g.rect(188, 111, W - 188, 33);
    for (const [x, y, w, h] of [[20, 114, 18, 28], [158, 114, 18, 28], [43, 117, 10, 10], [80, 120, 15, 16], [126, 120, 15, 16], [96, 118, 28, 26], [82, 132, 16, 14], [124, 132, 16, 14], [251, 91, 64, 44], [256, 130, 8, 20], [302, 130, 8, 20], [220, 90, 7, 66]]) g.rect(x, y, w, h);
    g.moveTo(70, 120); g.lineTo(110, 92); g.lineTo(150, 120); g.closePath(); g.clip('evenodd');
    dBrick(g, 12, 109, W - 12, 35, { bh: 1.7, seed: 31 }); dLight(g, 12, 109, W - 12, 35, 0.12); g.restore();
    // stone bands and the porch's ink; the porch tiles; its shadow on the brick
    ink(0.5); g.strokeRect(10, 106, 180, 3); g.strokeRect(186, 108, W - 186, 3); dShadow(g, 12, 109, 176, 4, 0.2); dShadow(g, 188, 111, W - 188, 4, 0.2);
    g.save(); poly([[70, 120], [110, 92], [150, 120]]); poly([[84, 120], [110, 100], [136, 120]]); g.clip('evenodd'); dTiles(g, [[70, 120], [110, 92], [150, 120]], 92, 120, { th: 2.6, tw: 3.6, seed: 9 }); g.restore();
    poly([[70, 120], [110, 92], [150, 120]]); ink(0.7); g.stroke(); dShadow(g, 74, 120, 72, 4, 0.3);
    ink(0.6); g.strokeRect(98, 120, 24, 24); g.strokeStyle = 'rgba(0,0,0,0.3)'; g.lineWidth = 0.4; for (const x of [100, 111]) { g.strokeRect(x + 1.5, 125, 6, 7); g.strokeRect(x + 1.5, 135, 6, 7); }
    g.fillStyle = '#d4af37'; g.fillRect(107.6, 132, 1.2, 4); g.fillRect(111.2, 132, 1.2, 4);
    for (const x of [22, 160]) { ink(0.6); g.strokeRect(x, 116, 14, 24); dWin(g, x + 2, 118, 10, 9, { sill: false }); g.fillStyle = '#b8b2a6'; g.fillRect(x - 2, 140, 18, 2.4); ink(0.4); g.strokeRect(x - 2, 140, 18, 2.4); }
    // every window: frame, sill, the shadow under it, a reflection
    for (const [x, y, w, h] of [[140, 34, 20, 12], [166, 62, 18, 14], [45, 41, 14, 10], [71, 41, 14, 10], [20, 72, 14, 18]]) dWin(g, x, y, w, h);
    for (let x = 196; x < W; x += 24) dWin(g, x, 81, 18, 14, { sill: false });
    // the dormers' cheeks and their roofs' ink
    for (const x of [44, 70]) { ink(0.5); g.strokeRect(x - 2, 36, 20, 18); poly([[x - 4, 38], [x + 8, 30], [x + 20, 38]]); g.stroke(); dShadow(g, x - 2, 38, 20, 3, 0.25); }
    // the barge boards' shadow under the big gable
    g.strokeStyle = 'rgba(0,0,0,0.3)'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(114, 52); g.lineTo(150, 19); g.lineTo(186, 52); g.stroke();
    // a paved apron: slabs, a dropped kerb, the tarmac's grain, an oil stain or two
    g.strokeStyle = 'rgba(0,0,0,0.18)'; g.lineWidth = 0.4; g.beginPath(); for (let x = 0; x < W; x += 9) { g.moveTo(x, 144); g.lineTo(x, 152); } g.moveTo(0, 148); g.lineTo(W, 148); g.stroke();
    g.fillStyle = '#c8c6c0'; g.fillRect(0, 151, W, 2); ink(0.5); g.beginPath(); g.moveTo(0, 151); g.lineTo(W, 151); g.moveTo(0, 153); g.lineTo(W, 153); g.stroke(); dShadow(g, 0, 153, W, 4, 0.25);
    const q = dRng(41); for (let i = 0; i < 1400; i++) { g.fillStyle = q() < 0.5 ? 'rgba(0,0,0,0.12)' : 'rgba(255,255,255,0.07)'; g.fillRect(q() * W, 154 + q() * 46, 0.6, 0.6); }
    for (const [x, y, rx] of [[190, 176, 9], [96, 188, 7]]) { g.fillStyle = 'rgba(20,20,26,0.22)'; g.beginPath(); g.ellipse(x, y, rx, rx * 0.35, 0, 0, 7); g.fill(); }
    dShadow(g, 12, 138, 176, 6, 0.16, true); dLight(g, 0, 10, W, 98, 0.1);
  },
  shop(g, W, H) {      // Lidl: a steel-clad box with a coping and a brick plinth, the glazed front with its canopy, a roller shutter, the car park's tarmac
    const ink = (w = 0.6) => { g.strokeStyle = INKL; g.lineWidth = w; };
    // the cladding: alternate panels a shade apart, a profile line in each, the coping along the roof
    g.save(); g.beginPath(); g.moveTo(30, 76); g.lineTo(196, 66); g.lineTo(306, 74); g.lineTo(306, 150); g.lineTo(30, 150); g.closePath(); g.rect(155, 93, 152, 58); g.clip('evenodd');
    for (let x = 30, i = 0; x < 306; x += 26, i++) { g.fillStyle = i % 2 ? 'rgba(0,0,0,0.035)' : 'rgba(255,255,255,0.05)'; g.fillRect(x, 60, 26, 92); g.fillStyle = 'rgba(0,0,0,0.06)'; for (let k = 4; k < 26; k += 6.5) g.fillRect(x + k, 60, 0.5, 92); }
    dLight(g, 30, 64, 276, 88, 0.16); g.restore();
    g.fillStyle = '#b4b9c0'; g.beginPath(); g.moveTo(28, 74); g.lineTo(196, 64); g.lineTo(308, 72); g.lineTo(308, 75); g.lineTo(196, 67); g.lineTo(28, 77); g.fill(); ink(0.6); g.stroke(); dShadow(g, 30, 77, 276, 5, 0.14);
    // a brick plinth along the foot of the cladding (left of the glass) and a roller shutter with its slats, a fire exit beside it
    dBrick(g, 30, 138, 125, 12, { bh: 1.5, seed: 12 }); g.fillStyle = 'rgba(150,70,50,0.35)'; g.fillRect(30, 138, 125, 12); dBrick(g, 30, 138, 125, 12, { bh: 1.5, seed: 12 }); ink(0.5); g.strokeRect(30, 138, 125, 12);
    g.fillStyle = '#a9aeb5'; g.fillRect(42, 108, 40, 42); g.fillStyle = 'rgba(0,0,0,0.16)'; for (let y = 110; y < 150; y += 2.4) g.fillRect(42, y, 40, 0.6); g.fillStyle = '#8a9098'; g.fillRect(40, 104, 44, 5); ink(0.6); g.strokeRect(42, 108, 40, 42); g.strokeRect(40, 104, 44, 5);
    g.fillStyle = '#f2d23a'; for (let i = 0; i < 5; i++) g.fillRect(42 + i * 8, 147, 4, 3);      // (the hazard stripe on its foot)
    g.fillStyle = '#8f969e'; g.fillRect(88, 126, 9, 24); ink(0.5); g.strokeRect(88, 126, 9, 24); g.fillStyle = '#2e9a4a'; g.fillRect(87.5, 120, 10, 4); g.fillStyle = '#fff'; g.fillRect(89, 121, 3, 2); g.fillStyle = '#444'; g.fillRect(95, 137, 1.2, 3);
    // the canopy's underside, its fascia's ink, the shadow it throws on the glass
    ink(0.6); g.strokeRect(150, 82, 162, 10); g.fillStyle = 'rgba(0,0,0,0.12)'; g.fillRect(150, 88, 162, 4); dShadow(g, 156, 94, 150, 9, 0.35);
    for (const x of [158, 304]) { g.fillStyle = '#9aa0a8'; g.fillRect(x - 1.2, 92, 2.4, 58); ink(0.4); g.strokeRect(x - 1.2, 92, 2.4, 58); }
    // the glass: the sky in it at the top, diagonal reflections, ink mullions, the doors' frames
    const sk = g.createLinearGradient(0, 94, 0, 122); sk.addColorStop(0, 'rgba(160,200,240,0.28)'); sk.addColorStop(1, 'rgba(160,200,240,0)'); g.fillStyle = sk; g.fillRect(156, 94, 150, 28);
    g.save(); g.beginPath(); g.rect(156, 94, 150, 56); g.clip(); g.fillStyle = 'rgba(255,255,255,0.1)'; for (let x = 150; x < 320; x += 34) { g.beginPath(); g.moveTo(x, 150); g.lineTo(x + 26, 94); g.lineTo(x + 36, 94); g.lineTo(x + 10, 150); g.fill(); } g.restore();
    g.strokeStyle = 'rgba(18,12,10,0.55)'; g.lineWidth = 0.4; for (let x = 156; x <= 306; x += 15) { g.beginPath(); g.moveTo(x, 94); g.lineTo(x, 150); g.stroke(); } g.beginPath(); g.moveTo(156, 110); g.lineTo(306, 110); g.stroke();
    ink(0.7); g.strokeRect(156, 94, 150, 56);
    // the box's ink, the plinth's shadow on the pavement, the pavement's slabs and kerb
    ink(0.7); g.beginPath(); g.moveTo(30, 76); g.lineTo(196, 66); g.lineTo(306, 74); g.lineTo(306, 150); g.lineTo(30, 150); g.closePath(); g.stroke(); g.fillStyle = 'rgba(0,0,0,0.12)'; g.fillRect(288, 74, 18, 76);
    g.fillStyle = '#9ea2a8'; g.fillRect(0, 150, W, 6); g.strokeStyle = 'rgba(0,0,0,0.2)'; g.lineWidth = 0.4; g.beginPath(); for (let x = 0; x < W; x += 10) { g.moveTo(x, 150); g.lineTo(x, 156); } g.stroke();
    ink(0.5); g.beginPath(); g.moveTo(0, 156); g.lineTo(W, 156); g.stroke(); dShadow(g, 0, 156, W, 4, 0.25); dShadow(g, 30, 150, 276, 3, 0.25);
    // the tarmac's grain, a drain, a few oil stains
    const q = dRng(57); for (let i = 0; i < 1500; i++) { g.fillStyle = q() < 0.5 ? 'rgba(0,0,0,0.12)' : 'rgba(255,255,255,0.07)'; g.fillRect(q() * W, 156 + q() * 44, 0.6, 0.6); }
    g.fillStyle = '#2e3036'; g.fillRect(118, 182, 12, 5); g.fillStyle = 'rgba(255,255,255,0.18)'; for (let x = 119; x < 130; x += 2) g.fillRect(x, 182.5, 0.6, 4); ink(0.4); g.strokeRect(118, 182, 12, 5);
    for (const [x, y, rx] of [[236, 184, 10], [150, 194, 7], [40, 176, 6]]) { g.fillStyle = 'rgba(20,20,26,0.22)'; g.beginPath(); g.ellipse(x, y, rx, rx * 0.35, 0, 0, 7); g.fill(); }
    dLight(g, 0, 40, W, 110, 0.08);
  },
};
function placeDetail(g, id, W, H) {
  const fn = PLACE_DETAIL[id]; if (!fn) return;
  const T = g.getTransform(), px = Math.max(1, Math.hypot(T.a, T.b)), cw = Math.min(2400, Math.ceil(W * px)), ch = Math.min(2400, Math.ceil(H * px)), key = id + '|' + cw + 'x' + ch;
  let c = DETC.get(key);
  if (!c) { c = document.createElement('canvas'); c.width = cw; c.height = ch; const cg = c.getContext('2d'); cg.setTransform(cw / W, 0, 0, ch / H, 0, 0); fn(cg, W, H); if (DETC.size > 16) DETC.delete(DETC.keys().next().value); DETC.set(key, c); }
  g.drawImage(c, 0, 0, W, H);
}
// ---- more going on in each picture, drawn over its scene (the moving cars sit inside the scenes, behind what's parked)
// BIG: the squad in front of each place, bigger than 2.31.118's (the owner, 2026-12-03: "make the people bigger", about 1.5x),
// standing in the foreground; the buildings stay whole behind them. Lewis and his BMW come forward with it (the car was
// small next to Ian)
const BIG = 1.5;
const PLACE_LIFE = {
  pub(g, W, H, { t, load }) {
    if (!load) birds(g, 30, t);      // (no animals on the loading screen but Lewis's dogs: the owner, 2026-12-06)
    g.fillStyle = '#3a3e46'; g.fillRect(292, 52, 9, 12); g.fillRect(290, 50, 13, 3); steam(g, 296.5, 48, t, 4, 1.1, 0.55);      // (the kitchen's on)
    for (const x of [74, 146]) { const f = flick(t, x); g.fillStyle = '#222'; g.fillRect(x - 2, 104, 4, 7); g.fillStyle = `rgba(255,210,120,${0.9 * f})`; g.fillRect(x - 1.5, 105, 3, 5);
      const gl = g.createRadialGradient(x, 108, 1, x, 108, 12); gl.addColorStop(0, `rgba(255,210,120,${0.35 * f})`); gl.addColorStop(1, 'rgba(255,210,120,0)'); g.fillStyle = gl; g.fillRect(x - 12, 96, 24, 24); }
    // Ronnie waddling along to the door with a burger (at the door: door-sized), the traffic and a parked car on the car
    // park, and two of the lads right in front of us, pints up (near the camera: as big as the game pictures' squad)
    const u = (t * 0.07) % 1, rx = 250 - u * 150, rh = fig(g, rx, 153, 22, { ...RONNIE, walk: t * 9, la: 0.3, ra: 2.5, dir: -1, mouth: Math.sin(t * 6) > 0 ? 'open' : 'smile' });
    burger(g, rh.r[0] - 1, rh.r[1], 5); steam(g, rh.r[0], rh.r[1] - 3, t, 2, 0.3, 0.5);
    drive(g, t, 166, '#c62828', 26, -1, 0.95, 0); drive(g, t, 166, '#f2f2f2', 26, -1, 0.95, 300); car(g, 44, 176, '#1c1f26', 1.25);      // (4.5 m at their depth)
    const ch = Math.max(0, Math.sin(t * 1.6)), hn = 1.8 * upm('pub', 196) * BIG, ks = hn / 21;
    const a = fig(g, 176, 196, hn, { shirt: '#2e7d32', hair: '#c8a050', ra: 1.6 + ch * 1.1, la: 0.3, dir: 1 }); pint(g, a.r[0], a.r[1] + ks, 5 * ks);
    const b = fig(g, 224, 197, hn, { shirt: '#ff9800', hair: '#1a1a1a', skin: SK[1], ra: 1.6 + ch * 1.1, la: 0.3, dir: -1, mouth: ch > 0.6 ? 'open' : 'smile' }); pint(g, b.r[0], b.r[1] + ks, 5 * ks, '#3a1a0a');
  },
  garden(g, W, H, { t, k, p, load }) {
    if (!load) birds(g, 44, t * 0.9, 4);
    // a football on the lawn (it's kicked when you tap)
    const bh = k > 0.05 ? Math.abs(Math.sin(p * Math.PI * 3)) * 36 * (1 - p) : Math.abs(Math.sin(t * 2.5)) * 3, bx = 96 + (k > 0.05 ? p * 40 : 0), by = 166 - bh;
    g.fillStyle = '#fff'; g.beginPath(); g.arc(bx, by, 2.6, 0, 7); g.fill(); g.fillStyle = '#111'; g.beginPath(); g.arc(bx, by, 0.9, 0, 7); g.fill();
    const { front } = SQ;
    // Lewis's BMW on the drive (nose to the house), and Lewis at it with a cloth, as ever
    g.save(); g.translate(238, 194); g.scale(-1, 1); car(g, 0, 0, '#1d3f7a', 1.2 * BIG, { bmw: 1 }); g.restore();
    const pol = t * 5, lh = front(g, SQ.LOOK.lewis, 164, 198, 34 * BIG, { la: 0.22 + Math.sin(t * 1.3) * 0.05, ra: 1.15 + Math.sin(pol) * 0.22, re: -0.5 + Math.cos(pol) * 0.25, look: 1, bob: Math.abs(Math.sin(pol)) * -0.5, mouth: Math.sin(t * 0.9) > 0.6 ? 'open' : 'smile' });
    g.fillStyle = '#ffd84a'; rr(g, lh.r[0] - 3, lh.r[1] - 3, 7.5, 5, 1.5); g.fill();
    // his old banger on the drive by the house: the rods on the roof (nodding in the breeze), the net out the back window
    car(g, 92, 186, '#7a3a34', 1.2, { banged: 1, rods: 1, bend: Math.sin(t * 2.3) * 0.8 + Math.sin(t * 5.1) * 0.3 });
    // Ian, back from fishing, right in front of us, showing us the one that got away ("it was THIS big"), hands going
    // wider; his tackle box by his feet (near the camera: as big as the game pictures' squad; Lewis at his car is car-sized)
    const wide = 0.5 + 0.5 * Math.sin(t * 1.4), talk = Math.sin(t * 7) > 0 && Math.sin(t * 0.7) > -0.3, ih = 1.75 * upm('garden', 197) * BIG, ks = ih / 31;
    g.save(); g.translate(122, 197); g.scale(ks, ks); g.fillStyle = '#2e6b3a'; rr(g, -6.5, -4, 13, 6.5, 1); g.fill(); g.fillStyle = '#245a2e'; g.fillRect(-6.5, -4, 13, 2); g.strokeStyle = '#1a1a1a'; g.lineWidth = 0.8; g.beginPath(); g.moveTo(-2.5, -4); g.lineTo(-2, -6); g.lineTo(2, -6); g.lineTo(2.5, -4); g.stroke();
    g.fillStyle = '#e0c040'; g.fillRect(-1, -2, 2, 1.4); g.restore();
    front(g, SQ.LOOK.ian, 82, 198, ih, { la: 1.05 + wide * 0.35, ra: 1.05 + wide * 0.35, le: -0.55 + wide * 0.4, re: -0.55 + wide * 0.4, look: 1, mouth: talk ? 'open' : 'smile', bob: Math.sin(t * 1.4) * 0.4 * ks });
    // his two dogs (js/loadscene/dogs.js, as on the loading screen): the curly one after the little black one, then the black one after him, trotting up and down the pavement in front of us, never through each other
    const run = (sp, off) => { const u = ((t * sp + off) % 2 + 2) % 2, tri = u < 1 ? u : 2 - u; return { x: 130 + tri * 138, dir: u < 1 ? 1 : -1 }; };
    const d1 = run(0.13, 0), d2 = { x: d1.x + 36, dir: d1.dir };
    const trot = (kind, d, run) => window.DOGS && window.DOGS[kind](g, { x: d.x, y: 199.2 - Math.abs(Math.cos(run)) * 0.9, s: 33, dir: d.dir, pose: 'stand', lw: 0.75, ink: '#1b1226', run, wag: Math.sin(t * 11) * 0.16, nod: Math.sin(run * 2) * 0.03 });
    trot('black', d2, t * 13); trot('curly', d1, t * 10);
  },
  shop(g, W, H, { t, k, p, load }) {
    if (!load) birds(g, 24, t, 3);
    // a shopper coming out with the bags
    const u = (t * 0.08) % 1, x = 228 - u * 120, sh = fig(g, x, 156, 29, { shirt: '#8e24aa', hair: '#e0b060', style: 'long', walk: t * 7, dir: -1, la: 0.25, ra: 0.25 });
    g.fillStyle = '#ffd400'; for (const k2 of ['l', 'r']) { rr(g, sh[k2][0] - 2.5, sh[k2][1], 5, 6, 1); g.fill(); }
    g.fillStyle = '#ffd400'; rr(g, 160, 98, 40, 9, 2); g.fill(); g.fillStyle = flick(t, 4) > 0.5 ? '#e53935' : '#7a2020'; g.font = `900 6.5px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('MIDDLE AISLE', 180, 102.8);
    drive(g, t, 177, '#1e4ea8', 22, 1, 1.1, 120);      // (a car going round the car park: 4.5 m)
    car(g, 40, 178, '#b8bcc4', 1.3); car(g, 286, 178, '#f2f2f2', 1.3);      // (parked on the car park, 4.5 m at their depth)
    // Aidan O and Ollie out the front in their Lidl tops (navy, the yellow and red band, name badges): Ollie waving folk in,
    // Aidan bringing the trolleys back in a long line
    { const { side, front, pace } = SQ;
      const ol = front(g, lidlLook('oliver'), 284, 188, 30 * BIG, { lidl: 1, la: 0.2 + Math.sin(t * 1.1) * 0.05, ra: 2.35 + Math.sin(t * 6) * 0.35, re: -0.25, look: -1, bob: Math.sin(t * 2) * 0.3, mouth: Math.sin(t * 3) > 0 ? 'open' : 'smile' }); void ol;
      const pc = pace(t, 206, 234, 9, 30 * BIG), ax = pc.x;
      for (let i = 0; i < 3; i++) trolley(g, ax + pc.dir * (18 + i * 7.5), 186, 11 * BIG, pc.dir);
      side(g, lidlLook('aidan'), ax, 186, 30 * BIG, { lidl: 1, dir: pc.dir, w: pc.w, arms: 'push' }); }
    // one of the lads right in front of us with a trolley (near the camera: as big as the game pictures' squad), rolling off
    // further when you tap
    const ks = 1.8 * upm('shop', 194) * BIG / 36; g.save(); g.translate(140, 194); g.scale(ks, ks); g.translate(-214, -192);
    const tx = 214 + (k > 0.05 ? p * 30 : wob(t, 1, 3)); const rn = SQ.side(g, SQ.LOOK.ronnie, tx - 14, 192, 36, { dir: 1, w: (tx - 214) * Math.PI / (36 * 0.32), arms: 'push', mouth: Math.sin(t * 5) > 0 ? 'open' : 'smile' }); /* (pushing; his feet go only as far as the trolley does) */ { const cs = Math.max(0.7, Math.min(0.9, (192 - rn.n[1]) / 24.6)); cart(g, rn.n[0] + 4.2 * cs, 192, cs, 1, true); }      // (his trolley, its grip in his hands: the shopping in it)
    g.restore();
  },
  restaurant(g, W, H, { t }) {
    lamp(g, 8, 166, 140, t); lamp(g, 298, 166, 140, t);
    g.fillStyle = '#5a4a40'; g.fillRect(268, 34, 12, 8); steam(g, 274, 32, t, 4, 1.1, 0.4);
    // diners in the lit windows, heads going as they eat
    for (const x of [54, 266]) { g.fillStyle = 'rgba(40,14,10,0.75)'; const bo = Math.abs(Math.sin(t * 4 + x)) * 2; g.beginPath(); g.arc(x, 118 + bo, 5, 0, 7); g.fill(); g.fillRect(x - 7, 123 + bo, 14, 14); }
    const f = flick(t, 2); g.fillStyle = '#16080a'; rr(g, 226, 140, 34, 13, 3); g.fill(); g.fillStyle = `rgba(255,77,109,${f})`; g.font = `900 8px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('OPEN', 243, 147);
    // Ronnie and Chloe, out for tea, walking in through the front door (it opens for them; Ronnie first, naturally)
    { const { side, front, pace } = SQ; const P = 13, u = ((t / P) % 1 + 1) % 1, door = u > 0.5 && u < 0.86;
      if (door) { const q = Math.min(1, (u - 0.5) / 0.05, (0.86 - u) / 0.05); const gr = g.createLinearGradient(0, 100, 0, 166); gr.addColorStop(0, '#ffe0a0'); gr.addColorStop(1, '#ff9a4a'); g.fillStyle = gr; rr(g, 146, 100, 28, 66, 14); g.fill();
        g.fillStyle = 'rgba(90,40,20,0.5)'; g.beginPath(); g.arc(166, 124, 4, 0, 7); g.fill(); g.fillRect(162, 128, 8, 16);      // (a waiter inside)
        g.fillStyle = '#3a0a10'; g.fillRect(146, 100, 28 * (1 - q * 0.82), 66); g.fillStyle = '#d4af37'; g.fillRect(146 + 28 * (1 - q * 0.82) - 2.5, 132, 1.6, 2); }
      for (const [L, off, h] of [[SQ.LOOK.ronnie, 0, 52], [SQ.LOOK.chloe, -0.055, 49]]) {
        const v = u + off; if (v < 0 || v > 0.78) continue;
        if (v < 0.56) { const x = -20 + (v / 0.56) * 180, w = (t * (180 / (0.56 * P))) / (h * 0.32) * Math.PI; side(g, L, x, 193, h * 1.2 * BIG, { dir: 1, w: w / BIG }); }      // (along the pavement near us, the picture's focus; then up the carpet to the door, smaller as they go)
        else { const q = (v - 0.56) / 0.22; g.save(); g.beginPath(); g.rect(142, 0, 36, 200); g.clip(); g.globalAlpha = Math.max(0, 1 - Math.max(0, q - 0.55) / 0.45);
          side(g, L, 160, 193 - q * 27, h * (1.2 * BIG - q * (1.2 * BIG - 0.88)), { away: true, w: (t * (180 / (0.56 * P))) / (h * 0.32) * Math.PI * 0.55 }); g.restore(); } } }      // (walking away from us, in: the back of their heads)
  },
  bedroom(g, W, H, { t, load }) {
    // Ronnie sat up in bed, gaming (raging a bit)
    { const rage = Math.sin(t * 1.3) > 0.6, bo = rage ? Math.abs(Math.sin(t * 14)) * 3 : Math.abs(Math.sin(t * 2.4)) * 0.8, rh = fig(g, 118, 158 - bo, 76, { ...RONNIE, la: 0.32, ra: 0.32, le: -1.75 + Math.sin(t * 9) * 0.08, re: -1.75 - Math.sin(t * 9) * 0.08, dir: 1, mouth: rage ? 'open' : 'flat', brows: rage ? 1 : 0 });
      g.fillStyle = '#1a1a1a'; rr(g, (rh.l[0] + rh.r[0]) / 2 - 9, rh.l[1] - 4, 18, 8, 3); g.fill(); g.fillStyle = '#e53935'; g.fillRect((rh.l[0] + rh.r[0]) / 2 + 3, rh.l[1] - 2, 2, 2);
      if (rage) shout(g, 'LAG!', 84, 96, 12, '#fff'); }
    g.fillStyle = '#5a3a22'; g.fillRect(16, 104, 12, 66); g.fillStyle = '#f2f2f2'; rr(g, 26, 108, 44, 20, 8); g.fill(); g.fillStyle = '#1e4ea8'; rr(g, 26, 122, 150, 40, 10); g.fill(); g.fillStyle = 'rgba(255,255,255,0.15)'; for (let x = 40; x < 170; x += 22) g.fillRect(x, 122, 8, 40); g.fillStyle = '#3a2214'; g.fillRect(170, 128, 10, 42);
    g.fillStyle = '#8a5a2e'; g.fillRect(100, 160, 50, 4);
    g.save(); g.beginPath(); g.rect(26, 22, 62, 48); g.clip(); g.strokeStyle = 'rgba(170,200,255,0.55)'; g.lineWidth = 1; for (let i = 0; i < 14; i++) { const x = 26 + (i * 23 % 62), y = 22 + ((t * 70 + i * 37) % 60); g.beginPath(); g.moveTo(x, y); g.lineTo(x - 2, y + 6); g.stroke(); } g.restore();
    if (!load) { g.fillStyle = '#f2f2f2'; rr(g, 150, 170, 12, 13, 2); g.fill(); g.fillStyle = '#034694'; g.fillRect(150, 174, 12, 3); steam(g, 156, 168, t, 3, 0.7, 0.5); }      // (a brew going cold)
  },
  grid(g, W, H, { t }) {
    fig(g, 248, 176, 74, { ...RONNIE, la: Math.PI / 2 + Math.sin(t * 1.3) * 0.06, ra: Math.PI / 2 - Math.sin(t * 1.3) * 0.06, mouth: 'flat', eyes: 0.9 });      // (Ronnie, T-posing, as you do on a test map)
    g.lineWidth = 2.5; for (const [dx, dy, c] of [[22, 0, '#e53935'], [0, -22, '#43a047'], [-12, 9, '#1e88e5']]) { g.strokeStyle = c; g.beginPath(); g.moveTo(60, 180); g.lineTo(60 + dx, 180 + dy); g.stroke(); }
    g.fillStyle = '#111'; g.font = '900 9px ui-monospace, Menlo, monospace'; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText(`fps ${58 + Math.round(Math.sin(t * 3) * 2)}`, 8, 192);
  },
};
MODE_ART.nights = (g, W, H) => nightsPic(g, W, H, 'card');
const MODE_LIFE = {};      // (the game-mode pictures move by themselves now: MODE_ART)
// each place framed on its building and grounds (the owner: less empty sky): the picture zoomed in about the middle of its
// bottom edge, so the pavement stays and the sky goes; people, cars and the loading screen's lit windows go with it
// (each place framed so the whole building is in the picture, the owner 2026-12-03. z: the zoom; x: the stage x the view
// centres on; y: the stage y at the picture's bottom edge. The squad is as big as in GAME · EVERYONE by standing near the
// camera, not by cropping: upm() is the perspective, from the door's height and a 1.6 m eye level)
const PLACE_ZOOM = { pub: { z: 1.1, x: 160, y: 200 }, garden: { z: 1.14, x: 160, y: 200 }, shop: { z: 1.24, x: 160, y: 200 }, restaurant: { z: 1.12, x: 160, y: 200 } };
const PERSP = { pub: { hz: 134, b: 152, m: 11.4 }, garden: { hz: 128, b: 160, m: 20 }, shop: { hz: 123, b: 150, m: 17 } };      // (horizon, the building's foot, units a metre there)
const upm = (id, y) => { const P = PERSP[id]; return P.m * (y - P.hz) / (P.b - P.hz); };      // units a metre on the ground at stage y
function zoomTo(g, id, W = 320, H = 200) { const Z = PLACE_ZOOM[id]; if (!Z) return; g.translate(W / 2, H); g.scale(Z.z, Z.z); g.translate(-Z.x * W / 320, -Z.y * H / 200); }
// ---------------------------------------------------------------- PLACE CARDS: the map picker's pictures of the five places, baked from
// the loading screens' own scenes and people (tools/loadcast/bake_cards.mjs, the cage's by tools/home/cage.mjs: assets/ink/cards), so a map looks the same on its
// card and while it loads. <place>_s: small (thumbnails, the READY card, and the first thing shown), _w: 16:10, _t: near square, for
// a phone held upright, _x: squat, for a short one (Safari with its bars up); pub_b: nobody about, behind FREE ROAM's people. The picked card's people move: _life holds just the bits that change, CARD_LIFE where they go (at: the
// box on the card; cells: its frames in the picture; seq: [[frame, ms]...], or ms: a blink that often). The drawings below
// (PLACE_ART) are the bedroom's card and the headset's loading picture (loadart.js) now
// nothing's on this canvas (new, or cleared by being made another size)
// (only one that can be seen is asked about: reading a pixel back stops the page till the graphics have caught up, over two seconds with a game loading behind)
const bare = (cv) => { try { if (cv.width && !cv.getClientRects().length) return false; return !cv.width || cv.getContext('2d').getImageData(cv.width >> 1, cv.height >> 1, 1, 1).data[3] === 0; } catch (e) { return true; } };
// CARD_LIFE (written by bake_cards.mjs)
const CARD_LIFE = {"pub_w":[{"at":[972,514,71,63],"cells":[[0,0],[75,0],[150,0],[225,0],[300,0]],"seq":[[0,900],[1,80],[2,110],[1,80],[0,70],[3,80],[4,110],[3,80],[0,70],[1,80],[2,110],[1,80],[0,70],[3,80],[4,110],[3,80],[0,70],[1,80],[2,110],[1,80],[0,70],[3,80],[4,110],[3,80],[0,70]]},{"at":[947,519,30,12],"cells":[[375,0],[409,0]],"ms":4100},{"at":[722,539,107,65],"cells":[[443,0],[554,0],[665,0],[776,0],[887,0],[0,69]],"seq":[[0,2100],[1,75],[2,75],[3,75],[4,75],[5,800],[4,75],[3,75],[2,75],[1,75]]},{"at":[759,526,32,13],"cells":[[111,69],[147,69]],"ms":3700},{"at":[828,553,58,64],"cells":[[183,69],[245,69],[307,69],[369,69],[431,69],[493,69],[555,69]],"seq":[[0,2700],[1,80],[2,80],[3,80],[4,80],[5,80],[6,1000],[5,80],[4,80],[3,80],[2,80],[1,80]]},{"at":[856,541,35,13],"cells":[[617,69],[656,69]],"ms":4300}],"pub_t":[{"at":[580,729,96,82],"cells":[[0,0],[100,0],[200,0],[300,0],[400,0]],"seq":[[0,900],[1,80],[2,110],[1,80],[0,70],[3,80],[4,110],[3,80],[0,70],[1,80],[2,110],[1,80],[0,70],[3,80],[4,110],[3,80],[0,70],[1,80],[2,110],[1,80],[0,70],[3,80],[4,110],[3,80],[0,70]]},{"at":[547,734,39,14],"cells":[[500,0],[543,0]],"ms":4100},{"at":[211,770,143,86],"cells":[[586,0],[733,0],[880,0],[0,90],[147,90],[294,90]],"seq":[[0,2100],[1,75],[2,75],[3,75],[4,75],[5,800],[4,75],[3,75],[2,75],[1,75]]},{"at":[261,752,42,16],"cells":[[441,90],[487,90]],"ms":3700},{"at":[351,793,76,84],"cells":[[533,90],[613,90],[693,90],[773,90],[853,90],[933,90],[0,180]],"seq":[[0,2700],[1,80],[2,80],[3,80],[4,80],[5,80],[6,1000],[5,80],[4,80],[3,80],[2,80],[1,80]]},{"at":[389,775,45,17],"cells":[[80,180],[129,180]],"ms":4300}],"garden_w":[{"at":[554,511,63,70],"cells":[[0,0],[67,0],[134,0],[201,0],[268,0],[335,0]],"seq":[[0,3000],[1,85],[2,85],[3,85],[4,85],[5,1100],[4,85],[3,85],[2,85],[1,85]]},{"at":[552,514,28,12],"cells":[[402,0],[434,0]],"ms":4100},{"at":[629,534,63,96],"cells":[[466,0],[533,0],[600,0],[667,0],[734,0],[801,0]],"seq":[[0,2600],[1,80],[2,80],[3,80],[4,130],[3,80],[5,130],[3,80],[4,130],[3,80],[5,130],[3,80],[4,130],[3,80],[5,130],[3,80],[2,80],[1,80]]},{"at":[688,528,30,13],"cells":[[868,0],[902,0]],"ms":3900},{"at":[758,638,124,60],"cells":[[0,100],[128,100],[256,100],[384,100],[512,100]],"seq":[[1,75],[2,75],[1,75],[2,75],[1,75],[2,75],[1,75],[2,75],[0,90],[3,110],[0,90],[4,110],[0,90],[3,110],[0,90],[4,110],[0,90],[3,110],[0,90],[4,110],[0,90],[3,110],[0,90],[4,110],[1,75],[2,75],[1,75],[2,75],[1,75],[2,75],[1,75],[2,75],[1,75],[2,75],[1,75],[2,75],[0,700]]},{"at":[914,605,89,54],"cells":[[640,100],[733,100],[826,100],[919,100],[0,164],[93,164]],"seq":[[0,80],[1,95],[0,80],[2,95],[0,80],[1,95],[0,80],[2,95],[0,80],[1,95],[0,80],[2,95],[0,80],[1,95],[0,80],[2,95],[0,80],[1,95],[0,80],[2,95],[3,80],[4,95],[3,80],[5,95],[3,80],[4,95],[3,80],[5,95],[3,80],[4,95],[3,80],[5,95],[3,80],[4,95],[3,80],[5,95]]}],"garden_t":[{"at":[105,665,66,96],"cells":[[0,0],[70,0],[140,0],[210,0],[280,0],[350,0]],"seq":[[0,2600],[1,80],[2,80],[3,80],[4,130],[3,80],[5,130],[3,80],[4,130],[3,80],[5,130],[3,80],[4,130],[3,80],[5,130],[3,80],[2,80],[1,80]]},{"at":[166,658,31,13],"cells":[[420,0],[455,0]],"ms":3900},{"at":[285,860,155,74],"cells":[[490,0],[649,0],[808,0],[0,100],[159,100]],"seq":[[1,75],[2,75],[1,75],[2,75],[1,75],[2,75],[1,75],[2,75],[0,90],[3,110],[0,90],[4,110],[0,90],[3,110],[0,90],[4,110],[0,90],[3,110],[0,90],[4,110],[0,90],[3,110],[0,90],[4,110],[1,75],[2,75],[1,75],[2,75],[1,75],[2,75],[1,75],[2,75],[1,75],[2,75],[1,75],[2,75],[0,700]]},{"at":[807,726,91,103],"cells":[[318,100],[413,100],[508,100],[603,100],[698,100],[793,100]],"seq":[[0,3000],[1,85],[2,85],[3,85],[4,85],[5,1100],[4,85],[3,85],[2,85],[1,85]]},{"at":[805,731,38,14],"cells":[[888,100],[930,100]],"ms":4100},{"at":[472,848,117,70],"cells":[[0,207],[121,207],[242,207],[363,207],[484,207],[605,207]],"seq":[[0,80],[1,95],[0,80],[2,95],[0,80],[1,95],[0,80],[2,95],[0,80],[1,95],[0,80],[2,95],[0,80],[1,95],[0,80],[2,95],[0,80],[1,95],[0,80],[2,95],[3,80],[4,95],[3,80],[5,95],[3,80],[4,95],[3,80],[5,95],[3,80],[4,95],[3,80],[5,95],[3,80],[4,95],[3,80],[5,95]]}],"shop_w":[{"at":[912,557,62,53],"cells":[[0,0],[66,0],[132,0],[198,0],[264,0]],"seq":[[0,900],[1,80],[2,110],[1,80],[0,70],[3,80],[4,110],[3,80],[0,70],[1,80],[2,110],[1,80],[0,70],[3,80],[4,110],[3,80],[0,70],[1,80],[2,110],[1,80],[0,70],[3,80],[4,110],[3,80],[0,70]]},{"at":[968,554,30,12],"cells":[[330,0],[364,0]],"ms":3800},{"at":[348,559,60,92],"cells":[[398,0],[462,0],[526,0],[590,0],[654,0],[718,0]],"seq":[[0,2600],[1,80],[2,80],[3,80],[4,130],[3,80],[5,130],[3,80],[4,130],[3,80],[5,130],[3,80],[4,130],[3,80],[5,130],[3,80],[2,80],[1,80]]},{"at":[402,553,30,13],"cells":[[782,0],[816,0]],"ms":4400}],"shop_t":[{"at":[722,745,87,75],"cells":[[0,0],[91,0],[182,0],[273,0],[364,0]],"seq":[[0,900],[1,80],[2,110],[1,80],[0,70],[3,80],[4,110],[3,80],[0,70],[1,80],[2,110],[1,80],[0,70],[3,80],[4,110],[3,80],[0,70],[1,80],[2,110],[1,80],[0,70],[3,80],[4,110],[3,80],[0,70]]},{"at":[803,740,41,16],"cells":[[455,0],[500,0]],"ms":3800},{"at":[235,748,85,133],"cells":[[545,0],[634,0],[723,0],[812,0],[901,0],[0,137]],"seq":[[0,2600],[1,80],[2,80],[3,80],[4,130],[3,80],[5,130],[3,80],[4,130],[3,80],[5,130],[3,80],[4,130],[3,80],[5,130],[3,80],[2,80],[1,80]]},{"at":[314,740,41,16],"cells":[[89,137],[134,137]],"ms":4400}],"restaurant_w":[{"at":[176,561,60,59],"cells":[[0,0],[64,0],[128,0],[192,0],[256,0]],"seq":[[0,2200],[1,85],[2,85],[3,85],[4,1300],[3,85],[2,85],[1,85]]},{"at":[163,550,29,12],"cells":[[320,0],[353,0]],"ms":3700},{"at":[268,539,49,69],"cells":[[386,0],[439,0],[492,0],[545,0],[598,0]],"seq":[[0,1700],[1,90],[2,90],[3,90],[4,1500],[3,90],[2,90],[1,90]]}],"restaurant_t":[{"at":[248,763,75,70],"cells":[[0,0],[79,0],[158,0],[237,0],[316,0]],"seq":[[0,2200],[1,85],[2,85],[3,85],[4,1300],[3,85],[2,85],[1,85]]},{"at":[235,747,34,14],"cells":[[395,0],[433,0]],"ms":3700},{"at":[370,734,59,84],"cells":[[471,0],[534,0],[597,0],[660,0],[723,0]],"seq":[[0,1700],[1,90],[2,90],[3,90],[4,1500],[3,90],[2,90],[1,90]]}],"pub_x":[{"at":[818,241,56,48],"cells":[[0,0],[60,0],[120,0],[180,0],[240,0]],"seq":[[0,900],[1,80],[2,110],[1,80],[0,70],[3,80],[4,110],[3,80],[0,70],[1,80],[2,110],[1,80],[0,70],[3,80],[4,110],[3,80],[0,70],[1,80],[2,110],[1,80],[0,70],[3,80],[4,110],[3,80],[0,70]]},{"at":[800,244,24,10],"cells":[[300,0],[328,0]],"ms":4100},{"at":[630,260,82,50],"cells":[[356,0],[442,0],[528,0],[614,0],[700,0],[786,0]],"seq":[[0,2100],[1,75],[2,75],[3,75],[4,75],[5,800],[4,75],[3,75],[2,75],[1,75]]},{"at":[658,250,26,12],"cells":[[872,0],[902,0]],"ms":3700},{"at":[711,271,45,49],"cells":[[932,0],[0,54],[49,54],[98,54],[147,54],[196,54],[245,54]],"seq":[[0,2700],[1,80],[2,80],[3,80],[4,80],[5,80],[6,1000],[5,80],[4,80],[3,80],[2,80],[1,80]]},{"at":[732,261,28,12],"cells":[[294,54],[326,54]],"ms":4300}],"garden_x":[{"at":[468,272,40,44],"cells":[[0,0],[44,0],[88,0],[132,0],[176,0],[220,0]],"seq":[[0,3000],[1,85],[2,85],[3,85],[4,85],[5,1100],[4,85],[3,85],[2,85],[1,85]]},{"at":[466,273,19,10],"cells":[[264,0],[287,0]],"ms":4100},{"at":[512,286,41,59],"cells":[[310,0],[355,0],[400,0],[445,0],[490,0],[535,0]],"seq":[[0,2600],[1,80],[2,80],[3,80],[4,130],[3,80],[5,130],[3,80],[4,130],[3,80],[5,130],[3,80],[4,130],[3,80],[5,130],[3,80],[2,80],[1,80]]},{"at":[547,282,21,11],"cells":[[580,0],[605,0]],"ms":3900},{"at":[589,347,76,38],"cells":[[630,0],[710,0],[790,0],[870,0],[0,63]],"seq":[[1,75],[2,75],[1,75],[2,75],[1,75],[2,75],[1,75],[2,75],[0,90],[3,110],[0,90],[4,110],[0,90],[3,110],[0,90],[4,110],[0,90],[3,110],[0,90],[4,110],[0,90],[3,110],[0,90],[4,110],[1,75],[2,75],[1,75],[2,75],[1,75],[2,75],[1,75],[2,75],[1,75],[2,75],[1,75],[2,75],[0,700]]},{"at":[682,328,55,35],"cells":[[80,63],[139,63],[198,63],[257,63],[316,63],[375,63]],"seq":[[0,80],[1,95],[0,80],[2,95],[0,80],[1,95],[0,80],[2,95],[0,80],[1,95],[0,80],[2,95],[0,80],[1,95],[0,80],[2,95],[0,80],[1,95],[0,80],[2,95],[3,80],[4,95],[3,80],[5,95],[3,80],[4,95],[3,80],[5,95],[3,80],[4,95],[3,80],[5,95],[3,80],[4,95],[3,80],[5,95]]}],"shop_x":[{"at":[686,293,45,39],"cells":[[0,0],[49,0],[98,0],[147,0],[196,0]],"seq":[[0,900],[1,80],[2,110],[1,80],[0,70],[3,80],[4,110],[3,80],[0,70],[1,80],[2,110],[1,80],[0,70],[3,80],[4,110],[3,80],[0,70],[1,80],[2,110],[1,80],[0,70],[3,80],[4,110],[3,80],[0,70]]},{"at":[725,291,22,10],"cells":[[245,0],[271,0]],"ms":3800},{"at":[292,295,44,66],"cells":[[297,0],[345,0],[393,0],[441,0],[489,0],[537,0]],"seq":[[0,2600],[1,80],[2,80],[3,80],[4,130],[3,80],[5,130],[3,80],[4,130],[3,80],[5,130],[3,80],[4,130],[3,80],[5,130],[3,80],[2,80],[1,80]]},{"at":[331,290,22,11],"cells":[[585,0],[611,0]],"ms":4400}],"restaurant_x":[{"at":[260,308,37,36],"cells":[[0,0],[41,0],[82,0],[123,0],[164,0]],"seq":[[0,2200],[1,85],[2,85],[3,85],[4,1300],[3,85],[2,85],[1,85]]},{"at":[253,301,19,10],"cells":[[205,0],[228,0]],"ms":3700},{"at":[312,295,31,42],"cells":[[251,0],[286,0],[321,0],[356,0],[391,0]],"seq":[[0,1700],[1,90],[2,90],[3,90],[4,1500],[3,90],[2,90],[1,90]]}]};
const CARD_V = '6820517e';
const CARD = (() => {
  const IDS = ['pub', 'garden', 'shop', 'restaurant', 'cage', 'bowl'], P = {}, SKY = { bowl: ['#16143f', '#7a3f86'], restaurant: ['#4a2c7a', '#b0587c'], cage: ['#0b0d2e', '#1d2a63'] };
  // a picture, asked for once; ready only when it's decoded, so drawing it never holds the page up
  const get = (n) => { const q = P[n]; if (q) return q.ok ? q.im : null; const im = new Image(), e = P[n] = { im, ok: false }; im.decoding = 'async'; im.src = './assets/ink/cards/' + n + '.webp?v=' + CARD_V;      // (a new address whenever the pictures change, so nobody's shown an old saved one)
    im.decode().then(() => { if (P[n] === e) { e.ok = true; dispatchEvent(new CustomEvent('placecard', { detail: n.split('_')[0] })); } }).catch(() => { if (P[n] === e) setTimeout(() => { if (P[n] === e) delete P[n]; }, 5000); }); return null; };
  const shapeOf = (w, h) => w / h < 1.22 ? 't' : w / h > 1.85 ? 'x' : 'w';
  const frame = (q, ms) => { if (!q.seq) return 0; const all = q.all || (q.all = q.seq.reduce((a, s) => a + s[1], 0)); let u = ms % all; for (const [f, d] of q.seq) { if (u < d) return f; u -= d; } return 0; };
  // (the old menus' picker is on the page behind the new ones, out of sight: 0.7 MB of pictures, which came ahead of the title's Ronnie. Till the pages people do open have theirs (js/ahead.js) it gets its sky)
  const LATE = { ids: new Set(), on: false, over: false }, early = (cv, id) => {
    if (LATE.over || window.__straight !== false || !document.documentElement.classList.contains('lob') || document.body.classList.contains('hero-vr') || !cv.closest('#start')) return false; LATE.ids.add(id);
    if (!LATE.on) { LATE.on = true; window.getJs('breath.js').then(B => B.after('the pages')).catch(() => {}).then(() => { LATE.over = true; const M = window.MenuCore; if (!M || !M.gone || !(M.gone() || M.going())) for (const k of LATE.ids) window.dispatchEvent(new CustomEvent('placecard', { detail: k })); }); } return true; };
  function draw(cv, id, o) {
    const behind = early(cv, id);
    const w = cv.width, h = cv.height, sh = shapeOf(w, h), big = !behind && w > 484 && get(id + '_' + sh), im = big || (!behind && get(id + '_s')), g = cv.getContext('2d');
    if (!im) { if (!cv.__card || bare(cv)) { const c = SKY[id] || ['#2f6fd0', '#9fcaf5'], s = g.createLinearGradient(0, 0, 0, h); s.addColorStop(0, c[0]); s.addColorStop(1, c[1]); g.fillStyle = s; g.fillRect(0, 0, w, h); } return; }      // (its sky, until the picture's here; one that's been drawn stays)
    const L = big && o.sel ? CARD_LIFE[id + '_' + sh] || [] : [], at = L.length && get(id + '_' + sh + '_life'), ms = (o.t || 0) * 1000, fr = [];
    if (at) L.forEach((q, i) => { fr.push(q.seq ? frame(q, ms + i * 1370) : fr[i - 1] === 0 && (ms + i * 910) % q.ms < 130 ? 1 : 0); });      // (a blink comes after its person: only while their arm's at rest)
    const key = [im.src, w, h, o.k ? o.k.toFixed(3) : 0, ...fr].join(); if (cv.__card === key) return; cv.__card = key;
    const z = 1 + (o.k || 0) * 0.05, s = Math.max(w / im.naturalWidth, h / im.naturalHeight) * z, x = (w - im.naturalWidth * s) / 2, y = (h - im.naturalHeight * s) / 2;      // (fills the frame, its middle in the middle; tapped, it jumps out at you)
    g.setTransform(1, 0, 0, 1, 0, 0); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.drawImage(im, x, y, im.naturalWidth * s, im.naturalHeight * s);
    fr.forEach((f, i) => { if (!f) return; const [a, b, c, d] = L[i].at, [cx, cy] = L[i].cells[f]; g.drawImage(at, cx, cy, c, d, x + a * s, y + b * s, c * s, d * s); });
  }
  // the small ones are fetched with the rest of the menus' pictures (js/lobbyui.js picList). In the old menus: straight away, and the big ones for this screen once the title's up
  // (not when the page opens straight into a game)
  if (!document.documentElement.classList.contains('lob') && !/[?&]go=1/.test(location.search) && !window.__seamless) { IDS.forEach(i => get(i + '_s'));
    const more = () => setTimeout(() => { const up = innerHeight > innerWidth * 1.15; IDS.forEach(i => get(i + (!up ? '_w' : innerHeight > 815 ? '_t' : innerHeight < 712 ? '_x' : '_w'))); get('pub_b'); }, 1200);      // (the picker's frame is the shape the screen's height leaves it: menu.js fitMap)
    if (document.readyState === 'complete') more(); else addEventListener('load', more, { once: true }); }
  const GONE = new Set(), drop = () => { for (const n in P) { GONE.add(n); delete P[n]; } };
  return { has: (id) => IDS.includes(id), draw, get, drop, small: () => Promise.all(IDS.map(i => { get(i + '_s'); const q = P[i + '_s']; return q && !q.ok && q.im.decode().catch(() => {}); })), rest: () => { const L = Object.values(P).filter(q => q.ok); drop(); for (const q of L) q.im.removeAttribute('src'); }, back: () => { for (const n of GONE) get(n); GONE.clear(); } };      // (rest, back: let go of while a match is on, ~20MB, and asked for again after it: inkfilm.js restPics)
})();
// draw one: kind 'mode' or 'place'. Rounded corners; picked gets a spotlight and a gold edge. o.still: the scene without
// its PLACE_LIFE/MODE_LIFE extras
function drawArt(cv, kind, id, o = {}) {
  if (kind === 'place' && !o.still && CARD.has(id)) return CARD.draw(cv, id, o);
  // (somebody in it whose sheet was let go of for a match (inkfolk.js rest) and isn't back yet: the picture that's there stays till they are, never drawn without them)
  const I = window.InkFolk, of = kind + '/' + id + '/' + (o.v || ''), was = cv.__ink; if (I && was && was.of === of && (was.who.filter(w => { I.load(w); return !I.ready(w); }).length || (was.pub && !CARD.get('pub_b'))) && !bare(cv)) return;      // (pub: FREE ROAM's street, a place card's picture)
  if (I) I.log = new Set();
  // (cv.__cover: a place in a frame taller than 16:10, the map picker on a phone held upright: the 320x200 stage is scaled
  // to the frame's height and centred, its sides cropped, never stretched and never padded with empty sky)
  const cover = kind === 'place' && cv.__cover && cv.width / cv.height < 1.58;
  // (o.up: stage units of room above the picture, the loading screen's: a zoomed place's roofs whole, not cut off at the top)
  const up = cover ? 0 : o.up || 0, g = cv.getContext('2d'), k = cover ? cv.height / 200 : cv.width / 320, W = 320, H = cover ? 200 : cv.height / k - up, ox = cover ? (cv.width / k - 320) / 2 : 0;
  g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height); g.setTransform(k, 0, 0, k, ox * k, up * k);
  g.save(); rr(g, -ox, -up, cv.width / k, H + up, 14); g.clip();
  const fn = (kind === 'place' ? PLACE_ART : MODE_ART)[id];
  const st = { t: o.t || 0, k: o.k || 0, p: o.p || 0, v: o.v || id, sel: !!o.sel, still: !!o.still };
  ART = kind + '/' + id;
  if (kind === 'place') zoomTo(g, id, W, H);
  try { if (fn) { fn(g, W, H, st); if (kind === 'place') placeDetail(g, id, W, H); } else { sky(g, W, H, ['#24318f', '#121a52']); burger(g, W / 2, H / 2, 80, 0); } const lf = (kind === 'place' ? PLACE_LIFE : MODE_LIFE)[id]; if (lf && !o.still) { g.save(); lf(g, W, H, st); g.restore(); } } catch (e) { console.warn('picker art', id, e); }
  if (st.sel) {
    const sp = g.createRadialGradient(W / 2, -20, 10, W / 2, -20, H * 1.2); sp.addColorStop(0, 'rgba(255,240,170,0.32)'); sp.addColorStop(1, 'rgba(255,240,170,0)'); g.fillStyle = sp; g.fillRect(0, 0, W, H);
  }
  ART = null; g.restore(); g.setTransform(1, 0, 0, 1, 0, 0);
  if (I) { const who = [...I.log]; I.log = null; cv.__ink = who.every(I.ready) ? { of, who, pub: id === 'roam' && !!CARD.get('pub_b') } : null; }      // (whole: everybody in it was there)
}

// draw page picture `kind` into the canvas (redrawn when portraits load)
function drawHowPic(cv, pic, ctx = {}) {
  try { drawPic(cv, pic, ctx); } catch (e) { console.warn('howto pic', e); const g = cv.getContext('2d'); g.fillStyle = '#1c2c8c'; g.fillRect(0, 0, cv.width, cv.height); g.font = '110px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('🍔', cv.width / 2, cv.height / 2); }
}
function drawPic(cv, pic, ctx) {
  const g = cv.getContext('2d'), W = cv.width, H = cv.height; g.clearRect(0, 0, W, H);
  const redraw = () => { if (cv.dataset.pic === pic) drawHowPic(cv, pic, ctx); };      // (only if that page is still showing)
  cv.dataset.pic = pic;
  const [kind, arg] = pic.split(':');
  if (kind === 'pub') pubMap(g, W, H, arg);
  else if (kind === 'squad') squadFaces(g, W, H, ctx.squad || [], redraw);
  else if (kind === 'controls') controls(g, W, H, ctx.device);
  else if (kind === 'meter') meter(g, W, H);
  else if (kind === 'lidl') lidl(g, W, H);
  else if (kind === 'bbq') bbq(g, W, H, arg, ctx.device);
  else if (kind === 'date') { if (arg === 'films') dateFilms(g, W, H); else if (arg === 'busted') dateBusted(g, W, H); else dateTable(g, W, H); }
  else if (kind === 'clock') clock(g, W, H, arg === '2');
  else if (kind === 'ph') propHunt(g, W, H, arg);
  else if (kind === 'gg') gunGamePic(g, W, H, arg, ctx.device);
  else if (kind === 'sd') searchDestroy(g, W, H, arg, ctx.device);
  else if (kind === 'boss') bossPic(g, W, H, arg);
  else if (kind === 'fv') fivesPic(g, W, H, arg, ctx.device); else if (kind === 'sb') saladPic(g, W, H, arg, ctx.device); else if (kind === 'tr') trolleyPic(g, W, H, arg, ctx.device); else if (kind === 'n5') nightsPic(g, W, H, arg, redraw);
  else { bg(g, W, H); const gl = g.createRadialGradient(W / 2, H / 2, 10, W / 2, H / 2, H * 0.6); gl.addColorStop(0, 'rgba(255,212,0,0.35)'); gl.addColorStop(1, 'rgba(255,212,0,0)'); g.fillStyle = gl; g.fillRect(0, 0, W, H); emoji(g, arg || kind, W / 2, H / 2, 120); }
  cv.dataset.v = (+cv.dataset.v || 0) + 1;      // (tells the headset panel it changed)
}

window.__howto = { drawHowPic, drawArt, hasCard: CARD.has, smallCards: CARD.small, dropCache: () => { for (const c of DETC.values()) c.width = c.height = 0; DETC.clear(); CARD.drop(); }, restCards: CARD.rest, backCards: CARD.back,      // (dropCache: the places' detail pictures (~20MB), let go as a level's made: main.js. Drawn again if they're needed)
   zoomTo, PLACE_ZOOM, frontH: (id) => (PERSP[id] ? 1.8 * upm(id, 197) * BIG : 0),      // (frontH: how tall someone 1.8 m is at the front of a place's picture, stage units: the loading screen's walkers)
  life: (g, kind, id, st) => { const lf = (kind === 'place' ? PLACE_LIFE : MODE_LIFE)[id]; if (lf) { ART = kind + '/' + id; g.save(); if (kind === 'place') zoomTo(g, id); try { lf(g, 320, 200, { t: 0, k: 0, p: 0, v: id, ...st }); } finally { g.restore(); ART = null; } } }, parts: { fig, burger, pint, car, carWheel, CARS, RONNIE, SK, trolley, lamp }, MODE_IDS: Object.keys(MODE_ART), PLACE_IDS: Object.keys(PLACE_ART) };
})();
