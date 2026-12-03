// (a plain script, not a module: it's loaded straight in with the menu, so the pictures are always there)
(function () {
// Pictures for the HOW TO PLAY pages before each game: drawn on a canvas (so the headset's menu panel can show
// them too). Maps show where things really are (the bar's stations are drawn from their real positions).
// (older iPhones' browsers have no roundRect on a canvas: without it every picture came out blank)
if (typeof CanvasRenderingContext2D !== 'undefined' && !CanvasRenderingContext2D.prototype.roundRect) CanvasRenderingContext2D.prototype.roundRect = function (x, y, w, h, r) {
  r = Math.min(typeof r === 'number' ? r : (r && r[0]) || 0, w / 2, h / 2); this.moveTo(x + r, y); this.arcTo(x + w, y, x + w, y + h, r); this.arcTo(x + w, y + h, x, y + h, r); this.arcTo(x, y + h, x, y, r); this.arcTo(x, y, x + w, y, r); this.closePath(); };
const PORTRAITS = {};
const portrait = (id, redraw) => { if (PORTRAITS[id]) return PORTRAITS[id].complete ? PORTRAITS[id] : null; const im = new Image(); im.onload = redraw; im.src = `./assets/portraits/${id}.webp`; PORTRAITS[id] = im; return null; };
const FONT = '"Arial Black", Arial, sans-serif';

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
    ['lager', 5.66, -7.65, '🍺', 'LAGER', '#6ad06a'], ['cider', 5.66, -7.05, '🍏', 'CIDER', '#ffb050'], ['monstor', 5.66, -6.45, '⚡', 'MONSTOR', '#39ff14'],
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
// a real-looking gun, side on, in gunmetal and black (FOOD WEAPONS off): long guns get a stock, pistols don't
function sdGunReal(g, x, y, w, kd) { const k = w / 200, long = !/PISTOL|BURST|REVOLVER/.test(kd); g.save(); g.translate(x - w / 2, y - 22 * k); g.scale(k, k);
  g.fillStyle = '#34373c'; rr(g, long ? 50 : 70, 10, long ? 90 : 100, 24, 4); g.fill(); g.fillStyle = '#26282c'; rr(g, long ? 0 : 20, 16, long ? 60 : 56, 9, 3); g.fill();
  g.fillStyle = '#1b1c1f'; rr(g, long ? 120 : 140, 28, 18, 34, 4); g.fill(); if (long) { rr(g, 140, 12, 58, 18, 4); g.fill(); rr(g, 92, 32, 16, 30, 3); g.fill(); } g.restore(); }
function sdGun(g, id, x, y, w) {      // a gun, side on, in its own colours (a simple version of the pick screen's)
  const cols = { ketchup: ['#d32f2f', '#2b2c30', '#f4f4f0'], beans: ['#ff7a1a', '#18191b', '#8a5a2e'], sausage: ['#9a5a3a', '#2e4a2e', '#ffd21a'], cheese: ['#ffc107', '#1a1a1c', '#ff9800'], monstor: ['#141416', '#7cff3a', '#26282c'], gravy: ['#5a5e66', '#f4f2ea', '#6d3b1f'], brown: ['#5a2a14', '#24252a', '#e8d9a8'], mustard: ['#ffc400', '#8a5a2e', '#d32f2f'], baguette: ['#d9a35b', '#141416', '#c9ced4'], flamer: ['#d32f2f', '#2b2c30', '#ff9f1c'], scotch: ['#c98a3c', '#3a3d42', '#ffd400'], xbow: ['#7a5230', '#1e1f22', '#ffd54a'] }[id] || ['#888', '#333', '#ccc'];
  const k = w / 200; g.save(); g.translate(x - w / 2, y - 30 * k); g.scale(k, k);
  g.fillStyle = cols[1]; rr(g, 10, 22, 120, 12, 5); g.fill(); g.fillStyle = cols[0]; rr(g, 60, 16, 90, 30, 8); g.fill(); g.fillStyle = cols[2]; rr(g, 70, 44, 22, 34, 6); g.fill();
  g.fillStyle = cols[1]; g.save(); g.translate(150, 40); g.rotate(0.3); rr(g, -8, 0, 18, 34, 5); g.fill(); g.restore(); g.fillStyle = cols[0]; rr(g, 150, 18, 44, 24, 6); g.fill(); g.restore();
}
function searchDestroy(g, W, H, page, device) {
  const fy = H * 0.74, pc = device === 'pc', vr = device === 'vr', fw = (() => { try { return localStorage.getItem('rs_foodguns') === '1'; } catch (e) { return false; } })();      // (FOOD WEAPONS off: nothing food)
  const gun = (id, x, y, w, kd) => fw ? sdGun(g, id, x, y, w) : sdGunReal(g, x, y, w, kd);
  if (page === 'intro') {
    floorScene(g, W, H, '#5a2a14', '#3a1a0c');
    sdSite(g, W * 0.3, fy + 10, 70, 'A'); sdSite(g, W * 0.72, fy + 10, 70, 'B'); sdBomb(g, W * 0.3, fy - 4, 0.75);
    label(g, fw ? '🍳 GREASY SPOONS' : '🟥 RED TEAM', W * 0.22, 34, { size: 16, border: '#ff5a3d' }); label(g, 'v', W / 2, 34, { size: 16, border: '#fff' }); label(g, fw ? '🥗 SALAD DODGERS' : '🟦 BLUE TEAM', W * 0.78, 34, { size: 16, border: '#3da5ff' });
    label(g, '💣 PLANT IT', W * 0.3, H * 0.4, { size: 15, border: '#ff9f1c' }); label(g, '🔧 OR DEFUSE IT', W * 0.72, H * 0.4, { size: 15, border: '#39ff14' });
    emoji(g, '🧍', W * 0.12, fy - 20, 52); emoji(g, '🧍', W * 0.9, fy - 20, 52); return;
  }
  if (page === 'guns') {      // THE SHOP: your dinner money, a primary and a sidearm
    bg(g, W, H, '#2a1458', '#0c0818'); const P = [['cheese', '🧀', '£1,200', 'SMG'], ['beans', '🫘', '£1,100', 'SHOTGUN'], ['monstor', '🥫', '£2,500', 'RIFLE'], ['baguette', '🥖', '£2,300', 'RIFLE'], ['sausage', '🌭', '£4,000', 'SNIPER'], ['gravy', '🍗', '£4,500', 'LMG']];
    P.forEach(([id, ic, pr, kd], i) => { const cx = W * (0.18 + (i % 3) * 0.32), cy = 104 + Math.floor(i / 3) * 96, own = i === 2, no = i >= 4; g.globalAlpha = no ? 0.5 : 1;
      g.fillStyle = own ? 'rgba(57,255,20,0.22)' : 'rgba(255,255,255,0.08)'; rr(g, cx - 92, cy - 42, 184, 86, 14); g.fill(); g.lineWidth = 3; g.strokeStyle = own ? '#39ff14' : 'rgba(255,255,255,0.3)'; g.stroke();
      gun(id, cx, cy - 8, 130, kd); if (fw) emoji(g, ic, cx - 70, cy - 24, 22); g.fillStyle = no ? '#ff6b6b' : '#39ff14'; g.font = `900 16px ${FONT}`; g.textAlign = 'right'; g.textBaseline = 'middle'; g.fillText(own ? 'YOURS' : pr, cx + 82, cy + 28); g.globalAlpha = 1; });
    (fw ? ['🍅', '🟫', '🌭'] : ['🔫', '🔫', '🔫']).forEach((e, i) => { const x = W * (0.3 + i * 0.2); g.fillStyle = 'rgba(255,255,255,0.08)'; rr(g, x - 52, 262, 104, 52, 12); g.fill(); emoji(g, e, x - 22, 288, 26); g.fillStyle = '#39ff14'; g.font = `900 14px ${FONT}`; g.textAlign = 'left'; g.fillText(['FREE', '£400', '£700'][i], x - 4, 289); });
    label(g, '🛒 THE SHOP · 💷 £2,000', W / 2, 26, { size: 17, border: '#39ff14' }); return;
  }
  if (page === 'arsenal') {      // the twelve guns
    bg(g, W, H, '#14202e', '#0a0f18'); const A = [['ketchup', '🍅', 'PISTOL'], ['brown', '🟫', 'BURST'], ['mustard', '🌭', 'REVOLVER'], ['cheese', '🧀', 'SMG'], ['beans', '🫘', 'SHOTGUN'], ['monstor', '🥫', 'RIFLE'], ['baguette', '🥖', 'MARKSMAN'], ['sausage', '🌭', 'SNIPER'], ['gravy', '🍗', 'GATLING'], ['flamer', '🌶️', 'FLAMER'], ['scotch', '🥚', 'LAUNCHER'], ['xbow', '🍟', 'CROSSBOW']];
    A.forEach(([id, ic, kd], i) => { const cx = W * (0.135 + (i % 4) * 0.243), cy = 84 + Math.floor(i / 4) * 90, bw = W * 0.23; g.fillStyle = 'rgba(255,255,255,0.07)'; rr(g, cx - bw / 2, cy - 38, bw, 80, 12); g.fill();
      const food = (() => { try { return localStorage.getItem('rs_foodguns') === '1'; } catch (e) { return false; } })(); if (food) { sdGun(g, id, cx + 8, cy - 6, bw * 0.72); emoji(g, ic, cx - bw / 2 + 18, cy - 18, 20); } else sdGunReal(g, cx, cy - 6, bw * 0.8, kd); g.fillStyle = '#ffd400'; g.font = `900 13px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(kd, cx, cy + 30); });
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
    floorScene(g, W, H, '#1e4ea8', '#122a66'); const items = [['📦', '#ffd400', 'AMMO'], [fw ? '🍔' : '🩹', '#39ff14', '+50 ❤'], ['🦺', '#4fc3ff', '+50 🛡'], ['⚡', '#ff4fd8', 'SPEED'], [fw ? '🌶️' : '💢', '#ff4fd8', '×1.5']];
    items.forEach(([e, c, t], i) => { const x = W * (0.12 + i * 0.19); g.strokeStyle = c; g.lineWidth = 5; g.beginPath(); g.ellipse(x, fy + 22, 36, 10, 0, 0, 7); g.stroke(); emoji(g, e, x, fy - 14 + Math.sin(i) * 6, 50); label(g, t, x, fy - 62, { size: 13, border: c }); });
    label(g, '⏱️ PERK TIMERS ON THE HUD', W / 2, 30, { size: 16 }); return;
  }
  // rounds: the score, the sides swapping at half time
  bg(g, W, H, '#14202e', '#0a0f18'); g.fillStyle = '#ff5a3d'; rr(g, W / 2 - 160, 60, 110, 70, 14); g.fill(); g.fillStyle = '#3da5ff'; rr(g, W / 2 + 50, 60, 110, 70, 14); g.fill();
  g.fillStyle = '#fff'; g.font = `900 44px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('3', W / 2 - 105, 97); g.fillText('2', W / 2 + 105, 97); g.font = `900 26px ${FONT}`; g.fillText('–', W / 2, 97);
  emoji(g, fw ? '🍳' : '🟥', W / 2 - 105, 40, 30); emoji(g, fw ? '🥗' : '🟦', W / 2 + 105, 40, 30); arrow(g, W * 0.3, H * 0.68, W * 0.7, H * 0.68, '#ffd400'); arrow(g, W * 0.7, H * 0.82, W * 0.3, H * 0.82, '#ffd400');
  label(g, '🔁 HALF TIME: SIDES SWAP', W / 2, H * 0.56, { size: 15 }); label(g, '🏆 FIRST TO 4', W / 2, H * 0.94, { size: 15, border: '#39ff14' });
}

// ---------------------------------------------------------------- THE GAME PICKER'S PICTURES: a little scene for every game and every place
// (drawn in a 320-wide space scaled to the canvas. o.t: seconds, for the idle motion; o.p: 0..1 through a tap's burst and
// o.k its strength (0 when not tapped); o.sel: picked (a spotlight and sparkles); o.v: the variant (Run the Pub's night,
// the eat-off's players...). Shapes, not emoji: an iPhone leaves big emoji out of a canvas, and these are real scenes)
const SK = ['#f1c7a0', '#e0ac85', '#c98e64', '#8d5a3b'];
const wob = (t, f = 1, a = 1) => Math.sin(t * f) * a;
function fig(g, x, y, h, o = {}) {      // a person, standing, feet at (x, y), h tall. Returns where the hands are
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
function spark(g, x, y, r, col = '#fff', a = 0) {      // a four-pointed twinkle
  g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = col; g.beginPath();
  for (let i = 0; i < 8; i++) { const rr2 = i % 2 ? r * 0.28 : r, an = i * Math.PI / 4; g.lineTo(Math.cos(an) * rr2, Math.sin(an) * rr2); } g.fill(); g.restore();
}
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
function drive(g, t, y, col, speed = 40, dir = 1, s = 0.6, off = 0, beams = 0) {      // a car going past, round and round
  const u = (t * speed + off) % 460, x = dir > 0 ? u - 70 : 390 - u;
  g.save(); g.translate(x, y + Math.abs(Math.sin(t * 9 + off)) * 0.6); if (dir < 0) g.scale(-1, 1);
  if (beams) { const b = g.createLinearGradient(30 * s, 0, 110 * s, 0); b.addColorStop(0, `rgba(255,240,180,${0.45 * beams})`); b.addColorStop(1, 'rgba(255,240,180,0)'); g.fillStyle = b;
    g.beginPath(); g.moveTo(32 * s, -8 * s); g.lineTo(120 * s, -22 * s); g.lineTo(120 * s, 10 * s); g.closePath(); g.fill(); }
  car(g, 0, 0, col, s); g.restore();
}
const flick = (t, seed = 0) => (Math.sin(t * 23 + seed) * Math.sin(t * 6.1 + seed * 3) > 0.82 ? 0.3 : 1);      // a sign or bulb that buzzes off now and then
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

const MODE_ART = {
  everyone(g, W, H, { t, k, p }) {
    pubInside(g, W, H, t); lights(g, 0, W, 8, 8, t, 11);
    const chomp = k > 0.05 ? Math.sin(p * 40) > 0 : Math.sin(t * 5) > 0.3;
    // Lewis doing the SIUUU, Noah lining up a tackle, Oliver with the camera
    const jump = Math.abs(Math.sin(t * 3)) * 6 + k * 18;
    fig(g, 50, 172 - jump, 92, { shirt: '#d32f2f', la: 2.5 + k * 0.4, ra: 2.5 + k * 0.4, mouth: 'open', hair: '#2a1a0a', skin: SK[1] }); shout(g, 'SIUUU!', 52, 30 - jump * 0.5, 15, '#fff');
    const hd = fig(g, 274, 172, 92, { shirt: '#ff9800', la: 2.2, ra: 2.0, dir: -1, hair: '#1a1a1a' });
    g.fillStyle = '#222'; rr(g, hd.l[0] - 4, hd.l[1] - 14, 24, 16, 3); g.fill(); g.fillStyle = '#89a'; g.beginPath(); g.arc(hd.l[0] + 8, hd.l[1] - 6, 5, 0, 7); g.fill();
    const flash = k > 0.3 ? k : Math.max(0, 1 - ((t * 1.3) % 3) * 6);
    if (flash > 0.02) { g.save(); g.globalAlpha = flash; const fl = g.createRadialGradient(hd.l[0] + 8, hd.l[1] - 6, 2, hd.l[0] + 8, hd.l[1] - 6, 70); fl.addColorStop(0, '#fff'); fl.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = fl; g.fillRect(0, 0, W, H); spark(g, hd.l[0] + 8, hd.l[1] - 6, 22, '#fff', t); g.restore(); }
    // Ronnie, burger to his mouth, behind a table of food
    const rh = fig(g, 160, 182, 118, { ...RONNIE, la: 0.5, ra: 2.55, mouth: chomp ? 'open' : 'smile' });
    burger(g, rh.r[0] - 6, rh.r[1] - 2, 30, -0.2);
    table(g, 160, 150, 170); burger(g, 120, 140, 26); burger(g, 200, 140, 26);
    g.fillStyle = '#ffd23a'; for (let i = 0; i < 7; i++) g.fillRect(150 + i * 3, 128 + (i % 3) * 2, 2, 14); g.fillStyle = '#d32f2f'; rr(g, 146, 136, 26, 9, 2); g.fill();
    if (chomp) { g.fillStyle = '#e0a04a'; for (let i = 0; i < 6; i++) { const a = i * 1.1 + t * 7; g.fillRect(160 + Math.cos(a) * (14 + k * 26), 70 + Math.sin(a) * (8 + k * 14), 3, 3); } }
    // a pie coming in from the side
    const fx = ((t * 70) % 420) - 50, fy = 60 + Math.sin(fx / 60) * 10; g.fillStyle = '#c9862e'; g.beginPath(); g.ellipse(fx, fy, 12, 6, 0.3, 0, 7); g.fill(); g.fillStyle = '#8a4a1e'; g.beginPath(); g.ellipse(fx, fy - 2, 9, 3, 0.3, 0, 7); g.fill();
    if (k > 0.15) shout(g, 'INCOMING!', 160, 22 + (1 - k) * 8, 22 + k * 6, '#ff5a3d');
  },
  runpub(g, W, H, { t, k, p, v }) {
    const busy = v === 'runpub1' ? 1 : v === 'runpub3' ? 3 : 2;
    g.fillStyle = '#3a2214'; g.fillRect(0, 0, W, H); g.fillStyle = 'rgba(255,200,120,0.08)'; g.fillRect(0, 0, W, 90);
    // the back shelves: bottles, a mirror, the till
    g.fillStyle = '#5a3820'; for (const y of [40, 76]) g.fillRect(0, y, W, 5);
    const bc = ['#2e7d32', '#c62828', '#f9a825', '#6a1b9a', '#1565c0', '#d4af37', '#00838f'];
    for (let r = 0; r < 2; r++) for (let i = 0; i < 16; i++) { const x = 8 + i * 20 + r * 8, yb = r ? 76 : 40; if (x > 110 && x < 200 && r === 0) continue; g.fillStyle = bc[(i * 3 + r * 5) % bc.length]; rr(g, x, yb - 22, 9, 22, 3); g.fill(); g.fillRect(x + 3, yb - 29, 3, 8); g.fillStyle = 'rgba(255,255,255,0.25)'; g.fillRect(x + 1.5, yb - 19, 2, 14); }
    g.fillStyle = '#c9a24a'; rr(g, 120, 6, 76, 30, 4); g.fill(); g.fillStyle = busy === 3 ? '#1b5e20' : '#bcd4e6'; g.fillRect(124, 10, 68, 22);
    if (busy === 3) { g.fillStyle = '#fff'; g.fillRect(157, 10, 1.5, 22); g.beginPath(); g.arc(158, 21, 5, 0, 7); g.strokeStyle = '#fff'; g.lineWidth = 1; g.stroke(); g.beginPath(); g.arc(140 + wob(t, 2, 12), 18 + wob(t, 3, 4), 2, 0, 7); g.fill(); }
    else if (busy === 1) { g.fillStyle = '#1a2850'; g.fillRect(124, 10, 68, 22); g.fillStyle = '#fff6c8'; g.beginPath(); g.arc(176, 18, 6, 0, 7); g.fill(); g.fillStyle = '#1a2850'; g.beginPath(); g.arc(179, 16, 5, 0, 7); g.fill(); stars(g, t, 9, 126, 11, 46, 18, 4); }
    else { g.fillStyle = 'rgba(255,255,255,0.4)'; g.beginPath(); g.moveTo(130, 30); g.lineTo(150, 12); g.lineTo(156, 18); g.lineTo(140, 30); g.fill(); }
    if (busy === 3) { const cols = ['#d32f2f', '#fff', '#1565c0']; for (let i = 0; i < 14; i++) { g.fillStyle = cols[i % 3]; const x = i * 24; g.beginPath(); g.moveTo(x, 2); g.lineTo(x + 20, 2); g.lineTo(x + 10, 16 + wob(t + i, 3, 2)); g.fill(); } }
    // Ronnie behind the bar in an apron, pulling a pint
    const rh = fig(g, 236, 196, 120, { ...RONNIE, la: 0.3, ra: -0.7 + wob(t, 4, 0.12), apron: '#1a1a1a', mouth: k > 0.1 ? 'open' : 'smile', dir: -1 });
    // the counter and its taps
    g.fillStyle = '#6b3a1a'; g.fillRect(0, 126, W, 74); g.fillStyle = 'rgba(0,0,0,0.25)'; for (let x = 10; x < W; x += 46) rr(g, x, 138, 38, 52, 4), g.fill();
    g.fillStyle = '#a8662e'; g.fillRect(0, 120, W, 9); g.fillStyle = '#d4af37'; g.fillRect(0, 129, W, 2);
    for (const [x, c] of [[110, '#111'], [136, '#6ad06a'], [162, '#ffb050']]) { g.fillStyle = '#c0c4ca'; g.fillRect(x - 2, 96, 4, 26); g.fillStyle = c; rr(g, x - 5, 80 + (x === 162 ? wob(t, 4, 2) : 0), 10, 18, 3); g.fill(); g.fillStyle = '#fff'; g.fillRect(x - 3, 86, 6, 3); }
    // the pint, sliding down the bar to a punter on a tap
    const px = k > 0.01 ? 200 - p * 150 : 200; pint(g, px, 121, 26, busy === 3 ? '#3a1a0a' : '#e8a317'); if (k > 0.05) { g.strokeStyle = 'rgba(255,255,255,0.6)'; g.lineWidth = 2; for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(px + 14, 104 + i * 6); g.lineTo(px + 30 + k * 20, 104 + i * 6); g.stroke(); } }
    // punters on the near side: the backs of their heads
    const n = busy === 1 ? 1 : busy === 2 ? 3 : 6, hc = ['#2a1a0a', '#c8a050', '#5a3a1e', '#111', '#8a4a1e', '#3a2a1a'], sc = ['#2e7d32', '#6a1b9a', '#c62828', '#1565c0', '#00838f', '#ef6c00'];
    for (let i = 0; i < n; i++) { const x = (busy === 1 ? 70 : 24 + i * (busy === 3 ? 50 : 66)) + wob(t + i, 2.5, busy === 3 ? 3 : 1), y = 214 + (i % 2) * 6; g.fillStyle = sc[i]; rr(g, x - 26, y - 34, 52, 50, 16); g.fill(); g.fillStyle = SK[i % 4]; g.beginPath(); g.arc(x, y - 44, 15, 0, 7); g.fill(); g.fillStyle = hc[i]; g.beginPath(); g.arc(x, y - 46, 15, Math.PI * 0.9, Math.PI * 2.1); g.fill();
      if (busy === 3 && i % 2 === 0) { g.strokeStyle = sc[i]; g.lineWidth = 8; g.lineCap = 'round'; g.beginPath(); g.moveTo(x + 20, y - 30); g.lineTo(x + 30, y - 62 + wob(t + i, 8, 5)); g.stroke(); } }
    if (busy === 3) shout(g, 'OI! OVER HERE!', 96, 98, 14, '#fff', -0.05); else if (k > 0.2) shout(g, 'CHEERS RON!', 90, 98, 15, '#fff');
  },
  sweep(g, W, H, { t, k, p }) {
    const vx = 160, vy = 72;
    sky(g, W, H, ['#e8eef6', '#cfd8e4']); g.fillStyle = '#9aa4b0'; g.beginPath(); g.moveTo(0, H); g.lineTo(vx - 40, vy + 30); g.lineTo(vx + 40, vy + 30); g.lineTo(W, H); g.fill();
    g.fillStyle = 'rgba(255,255,255,0.35)'; for (let i = 0; i < 6; i++) { const u = ((i / 6 + t * 0.25 * (1 + k * 3)) % 1), y = vy + 30 + u * u * (H - vy - 30); g.fillRect(vx - 4 - u * 60, y, 8 + u * 120, 1 + u * 3); }
    g.fillStyle = '#ffd400'; g.fillRect(vx - 42, vy - 18, 84, 14); g.fillStyle = '#1e4ea8'; g.fillRect(vx - 42, vy - 4, 84, 34);
    for (let i = 0; i < 4; i++) { g.fillStyle = 'rgba(255,255,255,0.85)'; g.fillRect(vx - 60 - i * 40, 10 + i * 2, 30 + i * 10, 3); g.fillRect(vx + 30 + i * 40, 10 + i * 2, 30 + i * 10, 3); }
    const pc = ['#e53935', '#43a047', '#fb8c00', '#1e88e5', '#8e24aa', '#fdd835', '#6d4c41', '#00acc1'];
    for (const s of [-1, 1]) {      // the shelves, in perspective
      g.fillStyle = '#f2f2f4'; g.beginPath(); g.moveTo(vx + s * 40, vy - 18); g.lineTo(vx + s * 40, vy + 30); g.lineTo(vx + s * 170, H + 10); g.lineTo(vx + s * 170, -20); g.fill();
      for (let r = 0; r < 4; r++) { const a = r / 4; for (let i = 0; i < 9; i++) { const u0 = i / 9, u1 = (i + 0.8) / 9, x0 = vx + s * (40 + u0 * 130), x1 = vx + s * (40 + u1 * 130), yT = (u) => vy - 18 - u * 38 + a * (48 + u * 150), yB = (u) => yT(u) + (10 + u * 30);
        g.fillStyle = pc[(i * 3 + r * 5 + (s > 0 ? 2 : 0)) % pc.length]; g.beginPath(); g.moveTo(x0, yT(u0)); g.lineTo(x1, yT(u1)); g.lineTo(x1, yB(u1)); g.lineTo(x0, yB(u0)); g.fill(); }
        g.strokeStyle = '#b0b6c0'; g.lineWidth = 2; g.beginPath(); g.moveTo(vx + s * 40, vy - 18 + a * 48 + 11); g.lineTo(vx + s * 170, vy - 56 + a * 198 + 42); g.stroke(); }
    }
    // Oliver on security, down the aisle
    const oh = fig(g, 186, 128, 46, { shirt: '#ff9800', vest: '#cddc39', la: 0.2, ra: 2.6 + wob(t, 6, 0.2), dir: -1, hair: '#1a1a1a', brows: 1, mouth: 'open' }); void oh; if (Math.sin(t * 2) > 0 || k > 0.1) shout(g, 'OI!', 208, 74, 13, '#fff');
    // Ronnie and the trolley, heaped up
    const dx = k * 16, rx = 96 + dx, ty = 182 + wob(t, 9, 1.2);
    fig(g, rx - 30, 198, 104, { ...RONNIE, la: -1.2, ra: -1.4, mouth: 'open', dir: 1, step: wob(t, 9, 0.8) });
    g.strokeStyle = '#8a929c'; g.lineWidth = 3; g.beginPath(); g.moveTo(rx - 8, ty - 70); g.lineTo(rx + 2, ty - 70); g.stroke();
    g.fillStyle = 'rgba(170,178,188,0.35)'; g.beginPath(); g.moveTo(rx, ty - 66); g.lineTo(rx + 96, ty - 66); g.lineTo(rx + 82, ty - 22); g.lineTo(rx + 12, ty - 22); g.fill();
    g.strokeStyle = '#7a828c'; g.lineWidth = 1.5; for (let i = 0; i <= 8; i++) { g.beginPath(); g.moveTo(rx + i * 12, ty - 66); g.lineTo(rx + 12 + i * 8.75, ty - 22); g.stroke(); } for (let j = 0; j < 4; j++) { g.beginPath(); g.moveTo(rx + j * 3, ty - 66 + j * 11); g.lineTo(rx + 96 - j * 3.5, ty - 66 + j * 11); g.stroke(); }
    const bob = (i) => -Math.abs(Math.sin(t * 6 + i)) * 2 - k * Math.abs(Math.sin(p * 12 + i)) * 14;
    g.fillStyle = '#d32f2f'; rr(g, rx + 10, ty - 92 + bob(0), 22, 30, 3); g.fill(); g.fillStyle = '#fff'; g.fillRect(rx + 13, ty - 82 + bob(0), 16, 6);
    g.fillStyle = '#d9a35a'; g.beginPath(); g.ellipse(rx + 52, ty - 72 + bob(1), 22, 9, -0.1, 0, 7); g.fill(); g.strokeStyle = '#a8742e'; g.lineWidth = 1.5; for (let i = -1; i <= 1; i++) { g.beginPath(); g.moveTo(rx + 52 + i * 9, ty - 79 + bob(1)); g.lineTo(rx + 48 + i * 9, ty - 66 + bob(1)); g.stroke(); }
    g.fillStyle = '#39ff14'; rr(g, rx + 74, ty - 96 + bob(2), 12, 28, 3); g.fill(); g.fillStyle = '#111'; g.fillRect(rx + 76, ty - 88 + bob(2), 8, 10);
    burger(g, rx + 34, ty - 70 + bob(3), 22); g.fillStyle = '#f48fb1'; g.beginPath(); g.arc(rx + 68, ty - 66 + bob(4), 9, 0, 7); g.fill(); g.fillStyle = '#d9a35a'; g.beginPath(); g.arc(rx + 68, ty - 66 + bob(4), 3.5, 0, 7); g.fill();
    g.strokeStyle = '#6a727c'; g.lineWidth = 3; g.beginPath(); g.moveTo(rx + 12, ty - 22); g.lineTo(rx + 16, ty - 6); g.moveTo(rx + 82, ty - 22); g.lineTo(rx + 78, ty - 6); g.moveTo(rx + 10, ty - 8); g.lineTo(rx + 86, ty - 8); g.stroke();
    g.fillStyle = '#222'; for (const x of [rx + 18, rx + 76]) { g.beginPath(); g.arc(x, ty - 3, 5, 0, 7); g.fill(); }
    if (k > 0.05) { g.strokeStyle = 'rgba(255,255,255,0.8)'; g.lineWidth = 2.5; for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(rx - 40 - i * 6, ty - 70 + i * 16); g.lineTo(rx - 70 - k * 40, ty - 70 + i * 16); g.stroke(); } }
    // the clock
    const secs = 90 - Math.floor(t * 2) % 90; g.fillStyle = '#111'; rr(g, 10, 8, 62, 26, 7); g.fill(); g.fillStyle = secs < 20 ? '#ff3b3b' : '#39ff14'; g.font = `900 16px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(`${secs / 60 | 0}:${String(secs % 60).padStart(2, '0')}`, 41, 22);
  },
  bbq(g, W, H, { t, k, p }) {
    sky(g, W, H, ['#4aa8f0', '#a6dcff']);
    g.save(); g.translate(286, 30); g.rotate(t * 0.3); g.fillStyle = 'rgba(255,220,80,0.5)'; for (let i = 0; i < 10; i++) { g.rotate(Math.PI / 5); g.fillRect(18, -2, 12, 4); } g.restore(); g.fillStyle = '#ffd84a'; g.beginPath(); g.arc(286, 30, 15, 0, 7); g.fill();
    cloud(g, ((t * 8) % 380) - 60, 26, 26); cloud(g, ((t * 5 + 200) % 380) - 60, 48, 18);
    g.fillStyle = '#b07a46'; g.fillRect(0, 72, W, 52); g.fillStyle = 'rgba(0,0,0,0.15)'; for (let x = 0; x < W; x += 16) g.fillRect(x, 72, 2, 52); g.fillStyle = '#8a5a2e'; g.fillRect(0, 80, W, 4); g.fillRect(0, 108, W, 4);
    g.fillStyle = '#5aa036'; g.fillRect(0, 124, W, 76); g.fillStyle = 'rgba(255,255,255,0.08)'; for (let i = 0; i < 6; i++) g.fillRect(0, 128 + i * 14, W, 7);
    for (const x of [16, 304]) { g.strokeStyle = '#3d7a1e'; g.lineWidth = 3; g.beginPath(); g.moveTo(x, 124); g.lineTo(x, 70); g.stroke(); g.fillStyle = '#ffcf1a'; for (let i = 0; i < 10; i++) { g.beginPath(); g.ellipse(x + Math.cos(i * 0.63 + t) * 9, 66 + Math.sin(i * 0.63 + t) * 9, 5, 2.5, i * 0.63 + t, 0, 7); g.fill(); } g.fillStyle = '#6b3a12'; g.beginPath(); g.arc(x, 66, 5, 0, 7); g.fill(); }
    // the barbecue, smoking
    for (let i = 0; i < 5; i++) { const u = ((t * 0.35 + i / 5) % 1); g.fillStyle = `rgba(235,235,235,${0.55 * (1 - u)})`; g.beginPath(); g.arc(78 + Math.sin(u * 6 + i) * 8 + u * 20, 112 - u * 90 - k * 20, 6 + u * 14 + k * 6, 0, 7); g.fill(); }
    g.strokeStyle = '#222'; g.lineWidth = 3; g.beginPath(); g.moveTo(66, 150); g.lineTo(58, 180); g.moveTo(90, 150); g.lineTo(98, 180); g.moveTo(78, 150); g.lineTo(78, 182); g.stroke();
    g.fillStyle = '#1a1a1a'; g.beginPath(); g.ellipse(78, 128, 30, 8, 0, 0, Math.PI); g.lineTo(108, 128); g.arc(78, 128, 30, 0, Math.PI); g.fill(); g.fillStyle = '#ff6a1a'; g.beginPath(); g.ellipse(78, 126, 27, 6, 0, 0, 7); g.fill();
    g.fillStyle = '#7a3a1a'; for (let i = 0; i < 4; i++) { rr(g, 58 + i * 11, 120 + (i % 2) * 2 - (k > 0.1 ? Math.abs(Math.sin(p * 10 + i)) * 6 : 0), 9, 5, 2); g.fill(); }
    // Ian (cap, apron) offering a green one; Ronnie backing off
    const lunge = k * 26; const ih = fig(g, 132 + lunge, 188, 104, { shirt: '#6b8e23', style: 'cap', hair: '#2f4f1a', apron: '#f2f2f2', la: 0.3, ra: 1.5, dir: 1, mouth: 'open', brows: -0.3 + k });
    g.fillStyle = '#b9e07a'; g.beginPath(); g.ellipse(ih.r[0] + 10, ih.r[1] - 6, 15, 9, 0, Math.PI, 0); g.fill(); g.fillStyle = '#4caf3c'; rr(g, ih.r[0] - 6, ih.r[1] - 7, 32, 6, 3); g.fill(); g.fillStyle = '#7cb342'; rr(g, ih.r[0] - 3, ih.r[1] - 2, 26, 7, 3); g.fill(); g.fillStyle = '#c5e1a5'; rr(g, ih.r[0] - 4, ih.r[1] + 4, 28, 5, 3); g.fill();
    fig(g, 250 + k * 8, 192, 112, { ...RONNIE, la: 2.4, ra: 2.6, mouth: 'sad', dir: -1, brows: 1 });
    g.fillStyle = '#7fd4ff'; g.beginPath(); g.moveTo(272, 74); g.quadraticCurveTo(279, 86, 272, 90); g.quadraticCurveTo(265, 86, 272, 74); g.fill();
    if (k > 0.1) { g.fillStyle = '#4caf3c'; for (let i = 0; i < 7; i++) { const a = i * 0.9; g.beginPath(); g.ellipse(ih.r[0] + 12 + Math.cos(a) * 34 * p, ih.r[1] - 10 + Math.sin(a) * 26 * p - 10 * p, 4, 2, a, 0, 7); g.fill(); } shout(g, 'EAT IT, RON!', 132, 20, 17, '#b9e07a'); }
    else shout(g, 'NAH!', 254, 22, 18, '#fff', 0.1);
  },
  date(g, W, H, { t, k }) {
    g.fillStyle = '#4a0c14'; g.fillRect(0, 0, W, H); g.fillStyle = 'rgba(255,190,120,0.07)'; for (let x = 0; x < W; x += 18) g.fillRect(x, 0, 8, 130);
    g.fillStyle = '#2a0408'; g.fillRect(0, 122, W, 8);
    // the window: night, the moon
    g.fillStyle = '#c9a24a'; rr(g, 118, 10, 84, 72, 40); g.fill(); g.fillStyle = '#0e1640'; rr(g, 123, 15, 74, 64, 36); g.fill(); g.fillStyle = '#fff6c8'; g.beginPath(); g.arc(178, 34, 8, 0, 7); g.fill(); stars(g, t, 12, 126, 18, 66, 50, 6);
    g.strokeStyle = '#c9a24a'; g.lineWidth = 2; g.beginPath(); g.moveTo(160, 15); g.lineTo(160, 79); g.moveTo(123, 50); g.lineTo(197, 50); g.stroke();
    const glow = g.createRadialGradient(160, 130, 4, 160, 130, 110); glow.addColorStop(0, 'rgba(255,200,110,0.45)'); glow.addColorStop(1, 'rgba(255,200,110,0)'); g.fillStyle = glow; g.fillRect(0, 0, W, H);
    // Chloe: on her phone... until you tap
    const looks = k > 0.2 || (Math.sin(t * 0.9) > 0.85);
    const ch = fig(g, 70, 210, 132, { shirt: '#c2185b', style: 'long', hair: '#e0b060', la: 0.6, ra: looks ? 0.4 : 1.1, dir: looks ? 1 : -1, mouth: looks ? 'o' : 'flat', eyes: looks ? 1.25 : 1, brows: looks ? -0.6 : 0 });
    if (!looks) { g.fillStyle = '#111'; rr(g, ch.r[0] - 8, ch.r[1] - 16, 12, 18, 2); g.fill(); g.fillStyle = 'rgba(120,200,255,0.8)'; g.fillRect(ch.r[0] - 6, ch.r[1] - 14, 8, 13); }
    // Ronnie, mid-cake
    const rh = fig(g, 250, 212, 132, { ...RONNIE, shirt: '#f2f2f2', la: 0.4, ra: 2.5, dir: -1, mouth: looks ? 'o' : 'open', eyes: looks ? 1.3 : 1 });
    g.fillStyle = '#6d3a1a'; g.save(); g.translate(rh.r[0] - 6, rh.r[1] - 2); g.rotate(-0.3); g.beginPath(); g.moveTo(-12, 6); g.lineTo(12, 6); g.lineTo(12, -6); g.closePath(); g.fill(); g.fillStyle = '#fff3e0'; g.fillRect(-12, -2, 24, 3); g.fillStyle = '#e53935'; g.beginPath(); g.arc(10, -8, 3, 0, 7); g.fill(); g.restore();
    // the table, the candle, the wine
    table(g, 160, 168, 230, '#f5f0e6');
    g.fillStyle = '#fff'; for (const x of [96, 224]) { g.beginPath(); g.ellipse(x, 170, 26, 6, 0, 0, 7); g.fill(); } g.fillStyle = '#8bc34a'; g.beginPath(); g.ellipse(96, 168, 14, 4, 0, 0, 7); g.fill();
    for (const x of [126, 196]) { g.strokeStyle = 'rgba(255,255,255,0.8)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x, 168); g.lineTo(x, 150); g.stroke(); g.fillStyle = '#7a0a1e'; g.beginPath(); g.moveTo(x - 7, 136); g.lineTo(x + 7, 136); g.quadraticCurveTo(x + 7, 150, x, 151); g.quadraticCurveTo(x - 7, 150, x - 7, 136); g.fill(); }
    g.fillStyle = '#f5f0d8'; g.fillRect(156, 140, 8, 28); const fl = 1 + Math.sin(t * 13) * 0.15; g.fillStyle = '#ffb300'; g.beginPath(); g.ellipse(160, 134, 3.5 * fl, 7 * fl, 0, 0, 7); g.fill(); g.fillStyle = '#fff6c8'; g.beginPath(); g.ellipse(160, 136, 1.6, 3.5, 0, 0, 7); g.fill();
    if (looks) { shout(g, '!', 74, 40, 30, '#ff3b3b', 0); if (k > 0.2) shout(g, 'RONNIE...', 96, 18, 15, '#ffb3d4'); }
    for (let i = 0; i < 3; i++) { const u = (t * 0.25 + i / 3) % 1, x = 160 + Math.sin(u * 8 + i) * 18, y = 120 - u * 100; g.save(); g.globalAlpha = 1 - u; g.fillStyle = '#ff4fa3'; g.beginPath(); g.moveTo(x, y + 4); g.bezierCurveTo(x - 7, y - 2, x - 3, y - 7, x, y - 3); g.bezierCurveTo(x + 3, y - 7, x + 7, y - 2, x, y + 4); g.fill(); g.restore(); }
  },
  eatoff(g, W, H, { t, k, p, v }) {
    const two = v === 'chonkoff2', ranked = v === 'chonkoffr';
    sky(g, W, H, ['#3a0f6a', '#14062a']);
    for (const [x, a] of [[40, 0.5], [280, -0.5]]) { g.save(); g.translate(x, 0); g.rotate(a + wob(t, 0.8, 0.15)); const b = g.createLinearGradient(0, 0, 0, 200); b.addColorStop(0, 'rgba(255,240,180,0.35)'); b.addColorStop(1, 'rgba(255,240,180,0)'); g.fillStyle = b; g.beginPath(); g.moveTo(-6, 0); g.lineTo(6, 0); g.lineTo(46, 200); g.lineTo(-46, 200); g.fill(); g.restore(); }
    g.fillStyle = '#26104a'; g.fillRect(0, 150, W, 50);
    // the stopwatch
    const cx = 272, cy = 46, r = 30; g.fillStyle = '#ddd'; rr(g, cx - 6, cy - r - 10, 12, 8, 2); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(cx, cy, r, 0, 7); g.fill(); g.strokeStyle = '#ffd400'; g.lineWidth = 4; g.stroke();
    const sec = (t * 4 + k * 20) % 60; g.fillStyle = '#c62828'; g.beginPath(); g.moveTo(cx, cy); g.arc(cx, cy, r - 5, -Math.PI / 2, -Math.PI / 2 + sec / 60 * Math.PI * 2); g.fill(); bigHand(g, cx, cy, r, sec / 60 * Math.PI * 2, '#111');
    g.fillStyle = '#111'; g.font = `900 12px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(60 - Math.floor(sec)), cx, cy + 14);
    // the eaters
    const who = two ? [[96, RONNIE], [214, { shirt: '#f0c040', legs: '#333', hair: '#8a5a2e', fat: 0.4 }]] : [[150, RONNIE]];
    who.forEach(([x, look], i) => { const ch = Math.sin(t * 7 + i * 2) > 0 || k > 0.1; const hd = fig(g, x, 176, 120, { ...look, la: 0.4, ra: 2.5, mouth: ch ? 'open' : 'smile', dir: two ? (i ? -1 : 1) : 0 }); burger(g, hd.r[0] - 6, hd.r[1], 26, -0.2); });
    table(g, 160, 150, two ? 290 : 210);
    const tower = (x, n) => { for (let i = 0; i < n; i++) { g.fillStyle = '#fff'; g.beginPath(); g.ellipse(x, 142 - i * 6, 22, 5, 0, 0, 7); g.fill(); g.strokeStyle = '#cfd4dc'; g.lineWidth = 1; g.stroke(); } };
    if (two) { tower(46, 5 + (t * 2 | 0) % 3); tower(274, 4 + (t * 2.3 | 0) % 3); shout(g, 'VS', 160, 76, 26, '#ff4fa3', 0); g.fillStyle = '#111'; rr(g, 146, 120, 28, 20, 4); g.fill(); g.fillStyle = '#4fc3ff'; g.fillRect(149, 123, 22, 14); }
    else { tower(66, 6 + (t * 2 | 0) % 4); burger(g, 236, 138, 24); burger(g, 262, 140, 22); }
    if (ranked) { g.fillStyle = '#ffb020'; g.beginPath(); g.arc(40, 40, 18, 0, 7); g.fill(); g.strokeStyle = '#b45309'; g.lineWidth = 3; g.stroke(); g.fillStyle = '#c62828'; g.beginPath(); g.moveTo(30, 6); g.lineTo(40, 24); g.lineTo(50, 6); g.fill(); spark(g, 40, 40, 9, '#fff6c8', t); shout(g, '+25 ▲', 92, 30, 16, '#39ff14', 0); }
    const combo = 1 + (Math.floor(t * 2) % 9) + Math.round(k * 5); shout(g, `x${combo} COMBO`, two ? 160 : 70, two ? 30 : 100, 14 + k * 6, '#ffd400');
    if (k > 0.1) for (let i = 0; i < 10; i++) { g.fillStyle = ['#d9873a', '#5a2e12', '#4caf3c', '#ffc21a'][i % 4]; g.save(); g.translate(150 + Math.cos(i * 0.7) * 90 * p, 80 + Math.sin(i * 0.7) * 50 * p + p * p * 40); g.rotate(i + p * 6); g.fillRect(-2.5, -2.5, 5, 5); g.restore(); }
  },
  imposter(g, W, H, { t, k, v }) {
    pubInside(g, W, H, t, true);
    const beam = g.createLinearGradient(0, 0, 120, 200); beam.addColorStop(0, 'rgba(160,190,255,0.3)'); beam.addColorStop(1, 'rgba(160,190,255,0)'); g.fillStyle = beam; g.beginPath(); g.moveTo(60, 0); g.lineTo(110, 0); g.lineTo(200, 200); g.lineTo(90, 200); g.fill();
    // a fuse box with sparks, a mate on a job
    g.fillStyle = '#5a6270'; rr(g, 16, 54, 34, 44, 3); g.fill(); g.fillStyle = '#2a2f38'; for (let i = 0; i < 3; i++) g.fillRect(21 + i * 10, 62, 6, 26); spark(g, 33, 60, 6 + Math.abs(Math.sin(t * 9)) * 5, '#ffe14d', t * 4);
    fig(g, 60, 176, 82, { shirt: '#43a047', la: 2.4, ra: 0.3, dir: -1, hair: '#c8a050' });
    fig(g, 124, 178, 84, { shirt: '#1e88e5', la: 0.8, ra: 0.8, hair: '#2a1a0a', skin: SK[2] });
    g.fillStyle = '#8a5a2e'; rr(g, 106, 122, 36, 22, 3); g.fill(); g.fillStyle = '#d4af37'; g.fillRect(106, 130, 36, 3);
    // somebody down on the floor
    g.save(); g.translate(170, 188); g.fillStyle = '#ffd400'; rr(g, -30, -9, 60, 18, 8); g.fill(); g.fillStyle = SK[0]; g.beginPath(); g.arc(40, 0, 10, 0, 7); g.fill(); g.strokeStyle = '#111'; g.lineWidth = 2; for (const dy of [-3, 3]) { g.beginPath(); g.moveTo(37, dy - 2); g.lineTo(41, dy + 2); g.moveTo(41, dy - 2); g.lineTo(37, dy + 2); g.stroke(); } g.restore();
    g.fillStyle = 'rgba(200,0,0,0.4)'; g.beginPath(); g.ellipse(178, 196, 28, 5, 0, 0, 7); g.fill();
    // the imposter(s): a shadow with red eyes, a knife behind their back
    const shadows = v === 'imposter2' ? [[262, 180, 1], [214, 150, 0.7]] : [[262, 180, 1]];
    for (const [x, y, s] of shadows) { const h = 100 * s; g.fillStyle = '#0a0a12'; g.beginPath(); g.arc(x, y - h * 0.86, h * 0.13, 0, 7); g.fill(); rr(g, x - h * 0.15, y - h * 0.7, h * 0.3, h * 0.7, h * 0.08); g.fill();
      g.fillStyle = '#ff2020'; const bl = Math.sin(t * 2 + x) > 0.95 ? 0.2 : 1; for (const d of [-1, 1]) { g.beginPath(); g.ellipse(x + d * h * 0.05 - h * 0.03, y - h * 0.87, h * 0.035, h * 0.02 * bl, 0, 0, 7); g.fill(); }
      knife(g, x + h * 0.2, y - h * 0.38, h * 0.3, 0.5 + wob(t, 3, 0.15)); }
    if (k > 0.05) { g.fillStyle = `rgba(0,0,0,${0.55 * k})`; g.fillRect(0, 0, W, H); g.fillStyle = '#ffd400'; g.save(); g.translate(160, 64); g.rotate(wob(t, 20, 0.25 * k)); g.beginPath(); g.moveTo(-18, 14); g.quadraticCurveTo(-18, -18, 0, -18); g.quadraticCurveTo(18, -18, 18, 14); g.closePath(); g.fill(); g.fillRect(-22, 12, 44, 5); g.beginPath(); g.arc(0, 20, 4, 0, 7); g.fill(); g.restore(); shout(g, 'LAST ORDERS!', 160, 106, 20, '#ff5a3d'); }
    else shout(g, v === 'imposter2' ? 'TWO OF THEM...' : 'WHO WAS IT?', 120, 22, 16, '#fff');
  },
  boss(g, W, H, { t, k, p }) {
    sky(g, W, H, ['#ff8a3d', '#ffcf7a', '#ffe6b0']);
    g.fillStyle = '#5a1a24'; g.fillRect(0, 64, 120, 60); g.fillStyle = '#3a2018'; g.beginPath(); g.moveTo(-6, 66); g.lineTo(60, 40); g.lineTo(126, 66); g.fill(); g.fillStyle = '#ffd27a'; for (let i = 0; i < 4; i++) g.fillRect(8 + i * 28, 80, 16, 14);
    g.fillStyle = '#4a4e56'; g.fillRect(0, 124, W, 76); g.strokeStyle = '#f2f2f2'; g.lineWidth = 2.5; for (let i = 0; i < 7; i++) { g.beginPath(); g.moveTo(i * 56 - 20, 200); g.lineTo(i * 50 + 10, 124); g.stroke(); }
    g.fillStyle = '#1565c0'; rr(g, 12, 112, 62, 22, 8); g.fill(); g.fillStyle = '#90caf9'; rr(g, 22, 104, 38, 14, 5); g.fill(); g.fillStyle = '#111'; for (const x of [24, 62]) { g.beginPath(); g.arc(x, 134, 6, 0, 7); g.fill(); }
    // the giant: Lewis, sixty feet tall and furious
    const sh = k > 0.05 ? Math.sin(p * 50) * 5 * k : 0, bx = 214 + sh, by = 232;
    g.fillStyle = 'rgba(0,0,0,0.3)'; g.beginPath(); g.ellipse(bx, 196, 70, 10, 0, 0, 7); g.fill();
    fig(g, bx, by, 250, { shirt: '#d32f2f', la: 0.9 + wob(t, 2, 0.2), ra: 1.4 + wob(t, 2.3, 0.2), brows: 1, mouth: k > 0.1 ? 'o' : 'open', hair: '#2a1a0a', skin: SK[1], dir: -1 });
    hpBar(g, 214, 10, 120, 0.68 - k * 0.12, '#ff3b3b', 'BOSS');
    // Ronnie, tiny, lobbing a burger
    const rh = fig(g, 62, 194, 64, { ...RONNIE, la: 0.4, ra: 2.8 - ((t * 0.9) % 1) * 1.5, dir: 1, mouth: 'open' });
    const u = k > 0.01 ? p : (t * 0.9) % 1, ex = 198, ey = 70; burger(g, rh.r[0] + (ex - rh.r[0]) * u, rh.r[1] + (ey - rh.r[1]) * u - Math.sin(u * Math.PI) * 50, 16, u * 9);
    if (k > 0.2 || u > 0.9) { spark(g, ex, ey, 18 + k * 10, '#fff6c8', t * 3); shout(g, '-25', ex + 30, ey - 18 - p * 16, 18, '#ff3b3b'); }
  },
  prophunt(g, W, H, { t, k, p }) {
    floorScene(g, W, H, '#3b4f8f', '#2a3a72'); const fy = 160;
    g.fillStyle = '#c9a24a'; g.fillRect(30, 26, 60, 40); g.fillStyle = '#5a7a3a'; g.fillRect(34, 30, 52, 32);
    // the props: a keg, a wheelie bin, a gnome (Dylan?), a plant, a box
    shadow(g, 46, fy + 24, 22); g.fillStyle = '#b0b8c4'; rr(g, 26, fy - 30, 40, 54, 8); g.fill(); g.fillStyle = '#7a828e'; for (const y of [fy - 22, fy + 14]) g.fillRect(26, y, 40, 4); g.fillStyle = '#e0e4ea'; g.fillRect(30, fy - 26, 5, 46);
    shadow(g, 112, fy + 26, 26); g.fillStyle = '#2e7d32'; rr(g, 90, fy - 44, 44, 70, 4); g.fill(); g.fillStyle = '#1b5e20'; rr(g, 86, fy - 52, 52, 10, 3); g.fill(); g.fillStyle = '#111'; for (const x of [96, 128]) { g.beginPath(); g.arc(x, fy + 26, 5, 0, 7); g.fill(); }
    const gj = k > 0.3 ? -Math.abs(Math.sin(p * 14)) * 22 : 0, gx = 186, gy = fy + gj;
    shadow(g, gx, fy + 24, 18); g.fillStyle = '#1e88e5'; rr(g, gx - 14, gy - 6, 28, 30, 8); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(gx - 12, gy - 14); g.quadraticCurveTo(gx, gy + 18, gx + 12, gy - 14); g.fill(); g.fillStyle = SK[0]; g.beginPath(); g.arc(gx, gy - 18, 9, 0, 7); g.fill(); g.fillStyle = '#d32f2f'; g.beginPath(); g.moveTo(gx - 11, gy - 22); g.lineTo(gx + 2, gy - 56); g.lineTo(gx + 11, gy - 22); g.fill();
    const peek = k > 0.2 || Math.sin(t * 1.6) > 0.6; if (peek) { g.fillStyle = '#fff'; for (const d of [-4, 4]) { g.beginPath(); g.arc(gx + d, gy - 20, 3, 0, 7); g.fill(); } g.fillStyle = '#111'; for (const d of [-4, 4]) { g.beginPath(); g.arc(gx + d + 1, gy - 20, 1.5, 0, 7); g.fill(); } } else { g.strokeStyle = '#5a2a1a'; g.lineWidth = 1.5; for (const d of [-4, 4]) { g.beginPath(); g.moveTo(gx + d - 2, gy - 20); g.lineTo(gx + d + 2, gy - 20); g.stroke(); } }
    shadow(g, 248, fy + 24, 18); g.fillStyle = '#b5652e'; g.beginPath(); g.moveTo(234, fy - 2); g.lineTo(262, fy - 2); g.lineTo(256, fy + 24); g.lineTo(240, fy + 24); g.fill(); g.fillStyle = '#43a047'; for (let i = 0; i < 7; i++) { g.save(); g.translate(248, fy - 2); g.rotate(-1.4 + i * 0.47 + wob(t + i, 1.5, 0.05)); g.beginPath(); g.ellipse(0, -18, 5, 18, 0, 0, 7); g.fill(); g.restore(); }
    shadow(g, 296, fy + 24, 20); g.fillStyle = '#c8955a'; g.fillRect(278, fy - 14, 36, 38); g.fillStyle = '#a8753a'; g.fillRect(278, fy - 14, 36, 5); g.fillStyle = '#7a4a1e'; g.fillRect(294, fy - 14, 4, 38);
    // the seeker's crosshair and a foam dart
    const cx = 186 + wob(t, 1.3, 30) * (1 - k), cy = 136 + wob(t, 1.7, 14) * (1 - k); crosshair(g, cx, cy, 16);
    if (k > 0.05) { g.fillStyle = '#ff7a00'; rr(g, 186 - (1 - p) * 140 - 8, 136 - 3, 18, 6, 3); g.fill(); shout(g, 'FOUND YOU!', 186, 70, 18, '#39ff14'); }
    else shout(g, 'SPOT THE MATE', 160, 20, 15, '#fff');
    hpBar(g, 260, 18, 80, 0.75 - k * 0.25, '#39ff14', '❤ 75');
  },
  snd(g, W, H, { t, k, p }) {
    g.fillStyle = '#6a3424'; g.fillRect(0, 0, W, 120); g.fillStyle = 'rgba(0,0,0,0.25)'; for (let y = 0; y < 120; y += 12) for (let x = (y / 12 % 2) * 14; x < W; x += 28) g.fillRect(x, y, 26, 10);
    const fl = g.createLinearGradient(0, 120, 0, 200); fl.addColorStop(0, '#5a5048'); fl.addColorStop(1, '#2a2420'); g.fillStyle = fl; g.fillRect(0, 120, W, 80);
    sdSite(g, 150, 168, 70, 'A');
    // the attackers' kneeling planter, the bomb, a defender peeking from behind a crate
    fig(g, 92, 196, 92, { shirt: '#ff5a3d', legs: '#3a2a20', la: 1.2 + wob(t, 6, 0.15), ra: 1.0 + wob(t, 6.5, 0.15), dir: 1, hair: '#1a1a1a', brows: 1 });
    sdBomb(g, 150, 160, 0.55);
    const blink = (Math.sin(t * (k > 0.05 ? 30 : 6)) > 0); if (blink) { g.fillStyle = 'rgba(255,40,40,0.35)'; g.beginPath(); g.arc(164, 143, 9, 0, 7); g.fill(); }
    g.fillStyle = '#8a5a2e'; rr(g, 250, 120, 64, 64, 4); g.fill(); g.strokeStyle = '#5a3a1a'; g.lineWidth = 4; g.beginPath(); g.moveTo(252, 122); g.lineTo(312, 182); g.moveTo(312, 122); g.lineTo(252, 182); g.stroke(); g.strokeRect(252, 122, 60, 60);
    const pk = 8 + Math.max(0, Math.sin(t * 1.2)) * 14 + k * 14; g.save(); g.beginPath(); g.rect(0, 0, 252, 200); g.clip(); fig(g, 262 - pk, 188, 94, { shirt: '#3da5ff', legs: '#20304a', la: 1.4, ra: 1.5, dir: -1, hair: '#5a3a1e', skin: SK[1], brows: 0.6, mouth: 'flat' }); g.restore();
    sdGun(g, 'ketchup', 248 - pk, 138, 46);
    g.fillStyle = '#111'; rr(g, 10, 8, 66, 26, 7); g.fill(); g.fillStyle = '#ff3b3b'; g.font = `900 16px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(`0:${String(40 - Math.floor(t) % 40).padStart(2, '0')}`, 43, 22);
    g.fillStyle = '#ff5a3d'; rr(g, 120, 10, 34, 22, 5); g.fill(); g.fillStyle = '#3da5ff'; rr(g, 166, 10, 34, 22, 5); g.fill(); g.fillStyle = '#fff'; g.font = `900 14px ${FONT}`; g.fillText('3', 137, 22); g.fillText('2', 183, 22);
    if (k > 0.05) { g.fillStyle = `rgba(255,30,30,${0.3 * k})`; g.fillRect(0, 0, W, H); shout(g, 'BEEP BEEP!', 232, 46, 18, '#ff3b3b'); hpBar(g, 150, 108, 90, p, '#39ff14', 'DEFUSING'); }
  },
  roam(g, W, H, { t, k, p, v }) {
    sky(g, W, H, ['#ff9a6a', '#ffd08a', '#ffe8c0']);
    g.fillStyle = '#7a3a2a'; g.fillRect(212, 34, 108, 100); g.fillStyle = '#4a2a1e'; g.beginPath(); g.moveTo(206, 36); g.lineTo(266, 8); g.lineTo(326, 36); g.fill(); g.fillStyle = 'rgba(0,0,0,0.15)'; for (let y = 40; y < 134; y += 8) g.fillRect(212, y, 108, 1);
    g.fillStyle = '#ffd27a'; g.fillRect(228, 50, 26, 22); g.fillRect(278, 50, 26, 22); g.fillStyle = '#3a1a12'; g.fillRect(256, 84, 22, 50); g.fillStyle = '#ffd27a'; g.fillRect(260, 88, 14, 18);
    g.fillStyle = '#4e9a2e'; g.fillRect(0, 128, W, 72); g.fillStyle = '#c9b48a'; g.beginPath(); g.moveTo(240, 128); g.lineTo(270, 128); g.lineTo(200, 200); g.lineTo(120, 200); g.fill();
    // a tree
    g.fillStyle = '#5a3a1e'; g.fillRect(36, 70, 12, 66); g.fillStyle = '#2e7d32'; for (const [dx, dy, r] of [[-14, -6, 22], [16, -10, 22], [0, -26, 24], [2, 4, 20]]) { g.beginPath(); g.arc(42 + dx + wob(t, 1, 1.5), 64 + dy, r, 0, 7); g.fill(); }
    lights(g, 0, 214, 18, 14, t, 10);
    // a picnic bench and the lads round it, pints up
    g.fillStyle = '#8a5a2e'; g.fillRect(78, 150, 70, 7); g.fillRect(84, 157, 5, 22); g.fillRect(138, 157, 5, 22); g.fillRect(70, 168, 86, 5);
    if (v !== 'roam0') { const a = fig(g, 86, 170, 70, { shirt: '#2e7d32', la: 0.3, ra: 2.3 + wob(t, 2, 0.2), hair: '#c8a050' }); pint(g, a.r[0], a.r[1], 16); const b = fig(g, 140, 172, 72, { shirt: '#c8102e', la: 2.2, ra: 0.3, dir: -1, mouth: 'open' }); pint(g, b.l[0], b.l[1], 16); }
    else { for (let i = 0; i < 3; i++) { const bx = ((t * 30 + i * 70) % 380) - 30, by = 30 + i * 12 + wob(t * 4, 1 + i, 3); g.strokeStyle = '#3a2a2a'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(bx - 6, by - 3 * Math.sin(t * 10 + i)); g.lineTo(bx, by); g.lineTo(bx + 6, by - 3 * Math.sin(t * 10 + i)); g.stroke(); } shout(g, 'ALL YOURS', 100, 104, 15, '#fff'); }
    // Ronnie, strolling
    const wx = 170 + wob(t, 0.5, 20), wave = k > 0.05; fig(g, wx, 196, 96, { ...RONNIE, walk: t * 5, la: 0.35, ra: wave ? 2.6 + Math.sin(p * 20) * 0.3 : 0.35, dir: Math.cos(t * 0.5) >= 0 ? 1 : -1 });
    if (wave) shout(g, 'ALRIGHT LADS!', 196, 64, 15, '#fff');
  },
};
// the places, from outside (or the bedroom, from in it)
function windowLit(g, x, y, w, h, on = 1, frame = '#f2efe6') { g.fillStyle = frame; g.fillRect(x - 2, y - 2, w + 4, h + 4); const gr = g.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, `rgba(255,${200 + 30 * on | 0},110,1)`); gr.addColorStop(1, `rgba(255,${150 + 30 * on | 0},70,1)`); g.fillStyle = gr; g.fillRect(x, y, w, h); g.fillStyle = frame; g.fillRect(x + w / 2 - 1, y, 2, h); g.fillRect(x, y + h / 2 - 1, w, 2); }
function car(g, x, y, col, s = 1) { g.save(); g.translate(x, y); g.scale(s, s); g.fillStyle = col; rr(g, -34, -14, 68, 16, 6); g.fill(); g.beginPath(); g.moveTo(-20, -14); g.lineTo(-12, -26); g.lineTo(14, -26); g.lineTo(22, -14); g.fill(); g.fillStyle = '#bfe3ff'; g.beginPath(); g.moveTo(-16, -15); g.lineTo(-10, -23); g.lineTo(0, -23); g.lineTo(0, -15); g.fill(); g.beginPath(); g.moveTo(3, -15); g.lineTo(3, -23); g.lineTo(12, -23); g.lineTo(18, -15); g.fill(); g.fillStyle = '#111'; for (const d of [-20, 20]) { g.beginPath(); g.arc(d, 2, 6, 0, 7); g.fill(); } g.fillStyle = '#ffe680'; g.fillRect(30, -10, 4, 4); g.restore(); }
const PLACE_ART = {
  // THE OYSTERFLEET from its car park: black weatherboarding over a brick ground floor, orange tiled roofs, the gold lettering
  // on the boards, the little maroon "O Hotel & Pub" porch with flower barrels, the long wing to the right with its row of
  // white windows, and the maroon sign out by the road
  pub(g, W, H, { t, k, p }) {
    sky(g, W, H, ['#4f8fe0', '#9fcaf5', '#dcecfb']); cloud(g, ((t * 5) % 400) - 60, 22, 22); cloud(g, ((t * 3 + 230) % 400) - 60, 14, 15);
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
    drive(g, t, 172, '#c62828', 26, -1, 0.5, 0); drive(g, t, 172, '#f2f2f2', 26, -1, 0.5, 230); car(g, 46, 190, '#1c1f26'); g.fillStyle = '#c8202a'; g.fillRect(222, 96, 2.5, 58); g.fillStyle = '#222'; g.fillRect(219, 92, 9, 5);
    // the roadside sign: maroon board, gold words, on black posts behind a hedge
    g.fillStyle = '#1a1a1a'; g.fillRect(258, 96, 4, 64); g.fillRect(304, 96, 4, 64); g.fillStyle = '#1a1a1a'; rr(g, 252, 92, 62, 42, 3); g.fill(); g.fillStyle = '#7a1022'; rr(g, 255, 95, 56, 36, 2); g.fill();
    g.strokeStyle = '#c9a24a'; g.lineWidth = 0.8; g.strokeRect(257.5, 97.5, 51, 31); g.fillStyle = '#e8c66a'; g.font = `italic 900 9px Georgia, serif`; g.fillText('Oysterfleet', 283, 107); g.font = `900 5px ${FONT}`; g.fillText('HOTEL PUB &', 283, 116); g.fillText('RESTAURANT', 283, 123);
    g.fillStyle = '#3c7a2e'; for (let i = 0; i < 7; i++) { g.beginPath(); g.arc(240 + i * 12, 158 + (i % 2) * 2, 9, 0, 7); g.fill(); } g.fillStyle = '#7a2a3e'; g.beginPath(); g.arc(296, 160, 7, 0, 7); g.fill();
    if (k > 0.1) { pint(g, 160, 120 - p * 34, 22); shout(g, 'CHEERS!', 160, 70 - p * 20, 18, '#ffd400'); }
  },
  // LEWIS'S HOUSE from the front: the right-hand white end-of-terrace, a brown roof with two chimneys, white windows, the flat
  // porch canopy, the white door with its fanlight and hanging baskets, the lawn, the red lattice-topped fence, the garage
  garden(g, W, H, { t, k, p }) {
    sky(g, W, H, ['#4f86d8', '#9cc6ef', '#e6eef8']); cloud(g, ((t * 6) % 400) - 60, 26, 20); cloud(g, ((t * 4 + 210) % 400) - 60, 16, 14);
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
    g.fillStyle = '#b8a48a'; g.beginPath(); g.moveTo(262, 160); g.lineTo(W, 160); g.lineTo(W, H); g.lineTo(262, H); g.fill(); g.strokeStyle = 'rgba(0,0,0,0.12)'; g.lineWidth = 0.8; for (let y = 166; y < H; y += 6) { g.beginPath(); g.moveTo(264 + (y - 160) * 0.3, y); g.lineTo(W, y); g.stroke(); }
    // the lawn, the path to the door
    g.fillStyle = '#5c9a3a'; g.fillRect(0, 158, 266, 42); g.fillStyle = 'rgba(255,255,255,0.08)'; for (let i = 0; i < 4; i++) g.fillRect(0, 162 + i * 9, 268, 4);
    g.fillStyle = '#b0a898'; g.beginPath(); g.moveTo(176, 160); g.lineTo(196, 160); g.lineTo(226, 182); g.lineTo(200, 182); g.fill();
    // a football on the lawn (it's kicked when you tap)
    const bh = k > 0.05 ? Math.abs(Math.sin(p * Math.PI * 3)) * 36 * (1 - p) : Math.abs(Math.sin(t * 2.5)) * 3, bx = 120 + (k > 0.05 ? p * 40 : 0), by = 168 - bh;
    g.fillStyle = '#fff'; g.beginPath(); g.arc(bx, by, 5, 0, 7); g.fill(); g.fillStyle = '#111'; g.beginPath(); g.arc(bx, by, 1.6, 0, 7); g.fill();
    // the red lattice-topped fence along the front
    g.fillStyle = '#8a3a2a'; g.fillRect(0, 178, 232, 22); g.strokeStyle = 'rgba(0,0,0,0.25)'; g.lineWidth = 0.8; for (let x = 0; x < 232; x += 4) { g.beginPath(); g.moveTo(x, 186); g.lineTo(x, 200); g.stroke(); }
    g.save(); g.beginPath(); g.rect(0, 176, 232, 12); g.clip(); g.strokeStyle = '#b05a44'; g.lineWidth = 1.1; for (let x = -10; x < 240; x += 6) { g.beginPath(); g.moveTo(x, 186); g.lineTo(x + 8, 178); g.moveTo(x, 178); g.lineTo(x + 8, 186); g.stroke(); } g.restore();
    g.fillStyle = '#6a2a1e'; g.fillRect(0, 176, 232, 2.5); g.fillRect(0, 185.5, 232, 1.5); for (const x of [0, 76, 152, 228]) { g.fillStyle = '#d8d4cc'; g.fillRect(x, 174, 5, 26); }
    if (k > 0.2) shout(g, 'ALRIGHT!', 186, 96, 16, '#ffd400');
  },
  // LIDL: the white-grey clad box with its flat canopy, the glass corner front, the logo on its pylons, the car park
  shop(g, W, H, { t, k, p }) {
    sky(g, W, H, ['#2f7fe0', '#7cb8f2', '#cfe6fb']); cloud(g, ((t * 6 + 40) % 400) - 60, 30, 24); cloud(g, ((t * 4 + 240) % 400) - 60, 18, 16);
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
    drive(g, t, 168, '#1e4ea8', 22, 1, 0.5, 120); car(g, 36, 190, '#b8bcc4'); car(g, 286, 188, '#f2f2f2', 0.85); g.fillStyle = '#7a8088'; g.fillRect(14, 60, 2.5, 120); g.fillRect(10, 58, 12, 3);
    // a trolley rolling off (further when you tap)
    const tx = 214 + (k > 0.05 ? p * 60 : wob(t, 1, 3)); fig(g, tx - 14, 192, 36, { ...RONNIE, la: 1.35, ra: 1.25, dir: 1, step: wob(t, 5, 0.5), mouth: Math.sin(t * 5) > 0 ? 'open' : 'smile' }); g.strokeStyle = '#8a929c'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(tx, 172); g.lineTo(tx + 22, 172); g.lineTo(tx + 18, 184); g.lineTo(tx + 4, 184); g.closePath(); g.stroke(); g.beginPath(); g.moveTo(tx, 172); g.lineTo(tx - 6, 166); g.stroke();
    g.fillStyle = '#222'; for (const d of [6, 18]) { g.beginPath(); g.arc(tx + d, 188, 2.2, 0, 7); g.fill(); } g.fillStyle = '#39ff14'; rr(g, tx + 4, 164, 6, 9, 1); g.fill(); g.fillStyle = '#d9a35a'; g.beginPath(); g.ellipse(tx + 15, 169, 6, 3, 0, 0, 7); g.fill();
  },
  restaurant(g, W, H, { t, k, p }) {
    sky(g, W, H, ['#0a0f30', '#1e1a50']); g.fillStyle = '#fff6c8'; g.beginPath(); g.arc(282, 22, 11, 0, 7); g.fill(); g.fillStyle = '#0e1238'; g.beginPath(); g.arc(287, 19, 9, 0, 7); g.fill();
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
    // Ronnie sat up in bed, gaming (raging a bit)
    { const rage = Math.sin(t * 1.3) > 0.6, bo = rage ? Math.abs(Math.sin(t * 14)) * 3 : 0, rh = fig(g, 118, 158 - bo, 76, { ...RONNIE, la: -0.9, ra: -0.9, dir: 1, mouth: rage ? 'open' : 'flat', brows: rage ? 1 : 0 });
      g.fillStyle = '#1a1a1a'; rr(g, (rh.l[0] + rh.r[0]) / 2 - 9, rh.l[1] - 4, 18, 8, 3); g.fill(); g.fillStyle = '#e53935'; g.fillRect((rh.l[0] + rh.r[0]) / 2 + 3, rh.l[1] - 2, 2, 2);
      if (rage) shout(g, 'LAG!', 84, 96, 12, '#fff'); }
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
// ---- more going on in each picture, drawn over its scene (the moving cars sit inside the scenes, behind what's parked)
const PLACE_LIFE = {
  pub(g, W, H, { t }) {
    birds(g, 30, t);
    g.fillStyle = '#3a3e46'; g.fillRect(292, 52, 9, 12); g.fillRect(290, 50, 13, 3); steam(g, 296.5, 48, t, 4, 1.1, 0.55);      // (the kitchen's on)
    for (const x of [74, 146]) { const f = flick(t, x); g.fillStyle = '#222'; g.fillRect(x - 2, 104, 4, 7); g.fillStyle = `rgba(255,210,120,${0.9 * f})`; g.fillRect(x - 1.5, 105, 3, 5);
      const gl = g.createRadialGradient(x, 108, 1, x, 108, 12); gl.addColorStop(0, `rgba(255,210,120,${0.35 * f})`); gl.addColorStop(1, 'rgba(255,210,120,0)'); g.fillStyle = gl; g.fillRect(x - 12, 96, 24, 24); }
    // two of the lads outside, pints up; Ronnie waddling along to the door with a burger
    const ch = Math.max(0, Math.sin(t * 1.6)); const a = fig(g, 160, 153, 27, { shirt: '#2e7d32', hair: '#c8a050', ra: 1.6 + ch * 1.1, la: 0.3, dir: 1 }); pint(g, a.r[0], a.r[1] + 1, 7);
    const b = fig(g, 176, 153, 27, { shirt: '#ff9800', hair: '#1a1a1a', skin: SK[1], ra: 1.6 + ch * 1.1, la: 0.3, dir: -1, mouth: ch > 0.6 ? 'open' : 'smile' }); pint(g, b.r[0], b.r[1] + 1, 7, '#3a1a0a');
    const u = (t * 0.07) % 1, rx = 250 - u * 150, rh = fig(g, rx, 153, 31, { ...RONNIE, walk: t * 7, la: 0.3, ra: 2.5, dir: -1, mouth: Math.sin(t * 6) > 0 ? 'open' : 'smile' });
    burger(g, rh.r[0] - 1, rh.r[1], 7); steam(g, rh.r[0], rh.r[1] - 4, t, 2, 0.35, 0.5);
  },
  garden(g, W, H, { t }) {
    birds(g, 44, t * 0.9, 4);
    // Lewis out the front with his car again, polishing it
    car(g, 300, 192, '#d32f2f', 0.8); g.fillStyle = 'rgba(255,255,255,0.5)'; for (let i = 0; i < 5; i++) { const u = (t * 0.5 + i / 5) % 1; g.beginPath(); g.arc(282 + i * 7 + Math.sin(u * 5) * 2, 176 - u * 18, 1.5 + u * 1.5, 0, 7); g.fill(); }
    const lh = fig(g, 268, 198, 40, { shirt: '#d32f2f', hair: '#2a1a0a', skin: SK[1], la: 0.3, ra: 1.5 + Math.sin(t * 6) * 0.35, dir: 1 });
    g.fillStyle = '#ffd84a'; rr(g, lh.r[0] - 2, lh.r[1] - 3, 7, 5, 1.5); g.fill();
    // Ronnie on the lawn with a sausage roll; the cat on the fence
    const rh = fig(g, 70, 176, 44, { ...RONNIE, la: 0.3, ra: 2.5, dir: 1, mouth: Math.sin(t * 5) > 0 ? 'open' : 'smile' }); g.fillStyle = '#e0a04a'; rr(g, rh.r[0] - 5, rh.r[1] - 3, 11, 5, 2.5); g.fill();
    cat(g, 30 + ((t * 6) % 200), 177, t);
  },
  shop(g, W, H, { t }) {
    birds(g, 24, t, 3);
    // a shopper coming out with the bags
    const u = (t * 0.08) % 1, x = 228 - u * 120, sh = fig(g, x, 152, 24, { shirt: '#8e24aa', hair: '#e0b060', style: 'long', walk: t * 7, dir: -1, la: 0.25, ra: 0.25 });
    g.fillStyle = '#ffd400'; for (const k2 of ['l', 'r']) { rr(g, sh[k2][0] - 2.5, sh[k2][1], 5, 6, 1); g.fill(); }
    g.fillStyle = '#ffd400'; rr(g, 160, 98, 40, 9, 2); g.fill(); g.fillStyle = flick(t, 4) > 0.5 ? '#e53935' : '#7a2020'; g.font = `900 6.5px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('MIDDLE AISLE', 180, 102.8);
  },
  restaurant(g, W, H, { t }) {
    lamp(g, 10, 166, 70, t); lamp(g, 310, 166, 70, t);
    g.fillStyle = '#5a4a40'; g.fillRect(268, 34, 12, 8); steam(g, 274, 32, t, 4, 1.1, 0.4);
    // diners in the lit windows, heads going as they eat; Ronnie in the door, at it
    for (const x of [54, 266]) { g.fillStyle = 'rgba(40,14,10,0.75)'; const bo = Math.abs(Math.sin(t * 4 + x)) * 2; g.beginPath(); g.arc(x, 118 + bo, 5, 0, 7); g.fill(); g.fillRect(x - 7, 123 + bo, 14, 14); }
    { const bo = Math.abs(Math.sin(t * 6)) * 2; g.fillStyle = 'rgba(60,20,10,0.8)'; g.beginPath(); g.arc(160, 114 + bo, 6, 0, 7); g.fill(); g.beginPath(); g.ellipse(160, 130 + bo, 12, 8, 0, Math.PI, 0); g.fill(); }
    const f = flick(t, 2); g.fillStyle = '#16080a'; rr(g, 226, 140, 34, 13, 3); g.fill(); g.fillStyle = `rgba(255,77,109,${f})`; g.font = `900 8px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('OPEN', 243, 147);
    drive(g, t, 196, '#f2c200', 34, 1, 0.55, 60, 1);
  },
  bedroom(g, W, H, { t }) {
    g.save(); g.beginPath(); g.rect(26, 22, 62, 48); g.clip(); g.strokeStyle = 'rgba(170,200,255,0.55)'; g.lineWidth = 1; for (let i = 0; i < 14; i++) { const x = 26 + (i * 23 % 62), y = 22 + ((t * 70 + i * 37) % 60); g.beginPath(); g.moveTo(x, y); g.lineTo(x - 2, y + 6); g.stroke(); } g.restore();
    g.fillStyle = '#f2f2f2'; rr(g, 150, 170, 12, 13, 2); g.fill(); g.fillStyle = '#034694'; g.fillRect(150, 174, 12, 3); steam(g, 156, 168, t, 3, 0.7, 0.5);      // (a brew going cold)
  },
  grid(g, W, H, { t }) {
    fig(g, 248, 176, 74, { ...RONNIE, la: Math.PI / 2, ra: Math.PI / 2, mouth: 'flat', eyes: 0.9 });      // (Ronnie, T-posing, as you do on a test map)
    g.lineWidth = 2.5; for (const [dx, dy, c] of [[22, 0, '#e53935'], [0, -22, '#43a047'], [-12, 9, '#1e88e5']]) { g.strokeStyle = c; g.beginPath(); g.moveTo(60, 180); g.lineTo(60 + dx, 180 + dy); g.stroke(); }
    g.fillStyle = '#111'; g.font = '900 9px ui-monospace, Menlo, monospace'; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText(`fps ${58 + Math.round(Math.sin(t * 3) * 2)}`, 8, 192);
  },
};
const MODE_LIFE = {
  everyone(g, W, H, { t }) { birds(g, 150, t * 0.6, 0); for (const x of [40, 280]) { const f = flick(t, x); g.fillStyle = `rgba(255,214,120,${0.12 * f})`; g.beginPath(); g.arc(x, 36, 26, 0, 7); g.fill(); } },
  runpub(g, W, H, { t }) { const a = Math.sin(t * 5) * 0.35; g.save(); g.translate(300, 8); g.rotate(a); g.strokeStyle = '#d4af37'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, 8); g.stroke();      // (the last-orders bell)
    g.fillStyle = '#d4af37'; g.beginPath(); g.moveTo(-8, 22); g.quadraticCurveTo(-7, 8, 0, 8); g.quadraticCurveTo(7, 8, 8, 22); g.closePath(); g.fill(); g.fillStyle = '#8a6a1a'; g.beginPath(); g.arc(Math.sin(t * 5 + 1) * 3, 23, 2, 0, 7); g.fill(); g.restore(); },
  sweep(g, W, H, { t }) { for (let i = 0; i < 4; i++) { if (flick(t, i * 3) < 1) { g.fillStyle = 'rgba(20,24,40,0.5)'; g.fillRect(160 - 60 - i * 40, 9 + i * 2, 30 + i * 10, 5); } }
    for (let i = 0; i < 3; i++) { const u = (t * 2 + i / 3) % 1; g.fillStyle = `rgba(200,200,210,${0.5 * (1 - u)})`; g.beginPath(); g.arc(80 - u * 30, 192 - u * 6, 3 + u * 6, 0, 7); g.fill(); } },
  bbq(g, W, H, { t }) { birds(g, 40, t, 3, 'rgba(40,40,60,0.7)');
    const wx = 258 + Math.cos(t * 3.2) * 26, wy = 104 + Math.sin(t * 4.1) * 16; g.fillStyle = 'rgba(255,255,255,0.7)'; g.beginPath(); g.ellipse(wx - 1, wy - 3, 3, 1.6 + Math.abs(Math.sin(t * 40)), -0.5, 0, 7); g.fill();      // (a wasp after Ronnie)
    g.fillStyle = '#ffcc00'; g.beginPath(); g.ellipse(wx, wy, 4, 2.6, 0, 0, 7); g.fill(); g.fillStyle = '#111'; g.fillRect(wx - 1, wy - 2.6, 1.2, 5.2); g.fillRect(wx + 1.6, wy - 2.4, 1.2, 4.8); },
  date(g, W, H, { t }) { steam(g, 224, 166, t, 3, 0.7, 0.35); },
  eatoff(g, W, H, { t }) { const sc = ['#2e7d32', '#c62828', '#1565c0', '#6a1b9a', '#f9a825', '#00838f'];      // (the crowd at the front, cheering)
    for (let i = 0; i < 8; i++) { const x = 14 + i * 42, bo = Math.abs(Math.sin(t * 5 + i * 1.3)) * 5, y = 206 - bo; g.fillStyle = sc[i % 6]; g.beginPath(); g.ellipse(x, y, 16, 10, 0, Math.PI, 0); g.fill(); g.fillStyle = '#1a1020'; g.beginPath(); g.arc(x, y - 12, 7, 0, 7); g.fill();
      if (i % 3 === 0) { g.strokeStyle = sc[i % 6]; g.lineWidth = 4; g.lineCap = 'round'; g.beginPath(); g.moveTo(x + 8, y - 6); g.lineTo(x + 13, y - 22 - bo); g.stroke(); } } },
  imposter(g, W, H, { t }) { if (flick(t * 0.7, 5) < 1) { g.fillStyle = 'rgba(0,0,10,0.45)'; g.fillRect(0, 0, W, H); } },
  boss(g, W, H, { t }) { birds(g, 22, t * 1.6, 4, 'rgba(60,30,20,0.8)', 30);
    for (let i = 0; i < 4; i++) { const u = (t * 0.9 + i / 4) % 1; g.fillStyle = `rgba(200,170,140,${0.5 * (1 - u)})`; g.beginPath(); g.arc(170 + i * 28 + u * (i - 1.5) * 16, 196 - u * 10, 4 + u * 8, 0, 7); g.fill(); } },
  prophunt(g, W, H, { t }) { const up = Math.max(0, Math.sin(t * 1.1 + 2)); if (up > 0.2) { g.save(); g.translate(86, 108); g.rotate(-up * 0.35); g.fillStyle = '#1b5e20'; rr(g, 0, -10, 52, 10, 3); g.fill(); g.restore();      // (somebody in the bin, peeking)
    g.fillStyle = '#fff'; for (const d of [100, 110]) { g.beginPath(); g.arc(d, 106, 3, 0, 7); g.fill(); } g.fillStyle = '#111'; for (const d of [101, 111]) { g.beginPath(); g.arc(d + Math.sin(t * 2), 106, 1.4, 0, 7); g.fill(); } } },
  snd(g, W, H, { t }) { const a = Math.sin(t * 1.4) * 0.25, bx = 230 + Math.sin(a) * 40, by = Math.cos(a) * 40;      // (the bulb swinging over the site)
    g.strokeStyle = '#222'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(230, 0); g.lineTo(bx, by); g.stroke(); const f = flick(t, 8);
    const cone = g.createRadialGradient(bx, by, 2, bx, by + 70, 90); cone.addColorStop(0, `rgba(255,230,160,${0.35 * f})`); cone.addColorStop(1, 'rgba(255,230,160,0)'); g.fillStyle = cone; g.beginPath(); g.moveTo(bx, by); g.lineTo(bx - 60, 200); g.lineTo(bx + 60, 200); g.fill();
    g.fillStyle = `rgba(255,236,170,${f})`; g.beginPath(); g.arc(bx, by + 4, 4, 0, 7); g.fill(); },
  roam(g, W, H, { t, v }) { if (v !== 'roam0') birds(g, 40, t, 3); steam(g, 236, 6, t, 3, 1, 0.35); },
};
// draw one: kind 'mode' or 'place'. Rounded corners; picked gets a spotlight and a gold edge. o.still: the scene without
// its PLACE_LIFE/MODE_LIFE extras
function drawArt(cv, kind, id, o = {}) {
  const g = cv.getContext('2d'), k = cv.width / 320, W = 320, H = cv.height / k;
  g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height); g.setTransform(k, 0, 0, k, 0, 0);
  g.save(); rr(g, 0, 0, W, H, 14); g.clip();
  const fn = (kind === 'place' ? PLACE_ART : MODE_ART)[id];
  const st = { t: o.t || 0, k: o.k || 0, p: o.p || 0, v: o.v || id, sel: !!o.sel };
  try { if (fn) fn(g, W, H, st); else { sky(g, W, H, ['#24318f', '#121a52']); burger(g, W / 2, H / 2, 80, 0); } const lf = (kind === 'place' ? PLACE_LIFE : MODE_LIFE)[id]; if (lf && !o.still) { g.save(); lf(g, W, H, st); g.restore(); } } catch (e) { console.warn('picker art', id, e); }
  if (st.sel) {
    const sp = g.createRadialGradient(W / 2, -20, 10, W / 2, -20, H * 1.2); sp.addColorStop(0, 'rgba(255,240,170,0.32)'); sp.addColorStop(1, 'rgba(255,240,170,0)'); g.fillStyle = sp; g.fillRect(0, 0, W, H);
  }
  g.restore(); g.setTransform(1, 0, 0, 1, 0, 0);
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
  else if (kind === 'sd') searchDestroy(g, W, H, arg, ctx.device);
  else if (kind === 'boss') bossPic(g, W, H, arg);
  else { bg(g, W, H); const gl = g.createRadialGradient(W / 2, H / 2, 10, W / 2, H / 2, H * 0.6); gl.addColorStop(0, 'rgba(255,212,0,0.35)'); gl.addColorStop(1, 'rgba(255,212,0,0)'); g.fillStyle = gl; g.fillRect(0, 0, W, H); emoji(g, arg || kind, W / 2, H / 2, 120); }
  cv.dataset.v = (+cv.dataset.v || 0) + 1;      // (tells the headset panel it changed)
}

window.__howto = { drawHowPic, drawArt, life: (g, kind, id, st) => { const lf = (kind === 'place' ? PLACE_LIFE : MODE_LIFE)[id]; if (lf) { g.save(); lf(g, 320, 200, { t: 0, k: 0, p: 0, v: id, ...st }); g.restore(); } }, parts: { fig, burger, pint, car, RONNIE, SK }, MODE_IDS: Object.keys(MODE_ART), PLACE_IDS: Object.keys(PLACE_ART) };
})();
