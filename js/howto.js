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
// (tests: window.__figLog collects each person drawn and their pose, to check that everybody in a picture moves)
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
  flog('fig', [x, y, h, o.walk, o.la, o.ra, o.step, o.mouth]);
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
function dog(g, x, y, h, w, dir = 1, kind = 'black') {      // a dog side on, trotting (w: the gait's phase), feet on y, h tall at the head
  const poo = kind === 'poodle', col = poo ? '#f3ede2' : '#141418', bl = h * (poo ? 0.95 : 1.15), bob = Math.abs(Math.sin(w)) * h * 0.05, by = y - h * 0.55 - bob;
  g.save(); g.translate(x, 0); g.scale(dir, 1); g.lineCap = 'round';
  // legs: far pair first (a shade darker), each pair swinging opposite
  for (const far of [1, 0]) for (const [lx, ph] of [[-bl * 0.36, 0], [bl * 0.34, Math.PI]]) {
    const sw = Math.sin(w + ph + far * Math.PI) * h * 0.16, top = by + h * 0.05;
    g.strokeStyle = far ? (poo ? '#d8d0c2' : '#000') : col; g.lineWidth = h * (poo ? 0.085 : 0.12); g.beginPath(); g.moveTo(lx + far * h * 0.04, top); g.lineTo(lx + far * h * 0.04 + sw, y - h * 0.03); g.stroke();
    if (poo) { g.fillStyle = far ? '#d8d0c2' : col; g.beginPath(); g.arc(lx + far * h * 0.04 + sw, y - h * 0.07, h * 0.09, 0, 7); g.fill(); } }
  // body, tail
  const wag = Math.sin(w * 2.2) * 0.5;
  g.strokeStyle = col; g.lineWidth = h * (poo ? 0.06 : 0.09); g.beginPath(); g.moveTo(-bl * 0.45, by - h * 0.05); g.lineTo(-bl * 0.45 - Math.sin(0.6 + wag) * h * 0.3, by - h * 0.05 - Math.cos(0.6 + wag) * h * 0.3); g.stroke();
  g.fillStyle = col;
  if (poo) { g.beginPath(); g.arc(-bl * 0.45 - Math.sin(0.6 + wag) * h * 0.32, by - h * 0.05 - Math.cos(0.6 + wag) * h * 0.32, h * 0.1, 0, 7); g.fill();
    g.beginPath(); g.ellipse(bl * 0.1, by - h * 0.02, bl * 0.42, h * 0.17, 0, 0, 7); g.fill(); g.beginPath(); g.arc(bl * 0.28, by - h * 0.06, h * 0.2, 0, 7); g.fill(); }
  else { g.beginPath(); g.ellipse(0, by, bl * 0.5, h * 0.2, 0, 0, 7); g.fill(); }
  // head: the poodle's topknot and ear puffs, the little one's pricked ears
  const hx = bl * 0.5, hy = by - h * (poo ? 0.38 : 0.28);
  if (poo) { g.beginPath(); g.moveTo(bl * 0.3, by - h * 0.1); g.lineTo(hx - h * 0.04, hy); g.lineWidth = h * 0.14; g.strokeStyle = col; g.stroke(); }
  g.beginPath(); g.arc(hx, hy, h * (poo ? 0.15 : 0.19), 0, 7); g.fill(); g.beginPath(); g.ellipse(hx + h * 0.17, hy + h * 0.05, h * 0.13, h * (poo ? 0.06 : 0.08), 0.15, 0, 7); g.fill();
  if (poo) { g.beginPath(); g.arc(hx - h * 0.02, hy - h * 0.15, h * 0.13, 0, 7); g.fill(); g.fillStyle = '#e6dccb'; g.beginPath(); g.ellipse(hx - h * 0.08, hy + h * 0.08, h * 0.08, h * 0.15, 0, 0, 7); g.fill(); }
  else { g.beginPath(); g.moveTo(hx - h * 0.12, hy - h * 0.1); g.lineTo(hx - h * 0.08, hy - h * 0.36); g.lineTo(hx + h * 0.04, hy - h * 0.14); g.fill(); }
  g.fillStyle = poo ? '#1a1a1a' : '#e8e0d0'; g.beginPath(); g.arc(hx + h * 0.06, hy - h * 0.03, h * 0.035, 0, 7); g.fill();
  g.fillStyle = poo ? '#1a1a1a' : '#3a3a3a'; g.beginPath(); g.arc(hx + h * 0.3, hy + h * 0.03, h * 0.04, 0, 7); g.fill();
  if (!poo) { g.fillStyle = '#d02a3a'; g.fillRect(hx - h * 0.14, hy + h * 0.12, h * 0.1, h * 0.12); }      // (its collar)
  g.restore();
}
function trolley(g, x, y, h, dir = 1) {      // a shopping trolley side on, wheels on y, h tall (handle end towards -dir)
  g.save(); g.translate(x, y); g.scale(dir, 1); g.strokeStyle = '#8a929c'; g.lineWidth = Math.max(0.6, h * 0.07);
  g.beginPath(); g.moveTo(-h * 0.5, -h * 0.95); g.lineTo(h * 0.45, -h * 0.85); g.lineTo(h * 0.38, -h * 0.4); g.lineTo(-h * 0.36, -h * 0.4); g.closePath(); g.stroke();
  g.beginPath(); g.moveTo(-h * 0.5, -h * 0.95); g.lineTo(-h * 0.62, -h * 1.02); g.moveTo(-h * 0.36, -h * 0.4); g.lineTo(-h * 0.4, -h * 0.08); g.moveTo(h * 0.36, -h * 0.4); g.lineTo(h * 0.36, -h * 0.08); g.stroke();
  g.fillStyle = '#1e4ea8'; g.fillRect(-h * 0.7, -h * 1.06, h * 0.14, h * 0.08);
  g.fillStyle = '#222'; for (const d of [-0.4, 0.36]) { g.beginPath(); g.arc(h * d, -h * 0.05, h * 0.06, 0, 7); g.fill(); }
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
};
for (const [k, v] of Object.entries({ ronnie: 1.80, chloe: 1.70, lewis: 1.91, harry: 1.83, aidan: 1.78, noah: 1.73, oliver: 1.75, dylan: 1.65, connor: 1.80, ethan: 1.78, ian: 1.78, alfie: 1.80, aidanw: 1.68, ben: 1.80 })) LOOK[k].ht = v;      // (metres, js/squad.js)
const punter = (top, hair = '#3a2618', skin = SKN.light, o = {}) => ({ skin, hair, hs: 'short', top, bot: '#2a3040', shoes: '#222', ...o });

// a torso's shirt pattern, clipped to the shirt already pathed
function pattern(g, L, x0, y0, w, h) {
  const c2 = L.top2 || '#fff';
  g.fillStyle = c2;
  if (L.pat === 'vstripes') for (let i = 1; i < 6; i += 2) g.fillRect(x0 + w * i / 6, y0, w / 6, h);
  else if (L.pat === 'hoops') for (let y = y0 + h * 0.12; y < y0 + h; y += h * 0.24) g.fillRect(x0, y, w, h * 0.11);
  else if (L.pat === 'jersey') { g.fillRect(x0, y0, w * 0.12, h); g.fillRect(x0 + w * 0.88, y0, w * 0.12, h); }
  else if (L.pat === 'parka') { g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(x0 + w / 2 - 0.8, y0, 1.6, h); g.fillStyle = 'rgba(0,0,0,0.18)'; g.fillRect(x0 + w * 0.12, y0 + h * 0.6, w * 0.28, h * 0.16); g.fillRect(x0 + w * 0.6, y0 + h * 0.6, w * 0.28, h * 0.16); }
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
  everyone(g, W, H, { t }) {
    stage(g, W, H, (V) => {
      lounge(g, V, t, 140, 0);
      frame(g, 24, 34, 40, 30, '#3a5a3a'); g.fillStyle = '#e8d8a0'; g.beginPath(); g.arc(44, 52, 7, 0, TAU); g.fill();
      frame(g, 258, 30, 36, 44, '#2a3a6a'); g.fillStyle = '#d32f2f'; g.fillRect(270, 40, 12, 26);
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
    });
  },

  // RUN THE PUB: behind the bar at the Oysterfleet. Pints sliding, punters waving, a scrap to break up, a kid on the loose
  runpub(g, W, H, { t, v }) {
    const busy = v === 'runpub1' ? 1 : v === 'runpub3' ? 3 : 2;
    stage(g, W, H, (V) => {
      g.fillStyle = '#3a2214'; g.fillRect(V.x0, V.y0, V.w, 120 - V.y0); g.fillStyle = 'rgba(255,200,120,0.08)'; g.fillRect(V.x0, V.y0, V.w, 100 - V.y0);
      // shelves of bottles right across, a TV in the middle
      const bc = ['#2e7d32', '#c62828', '#f9a825', '#6a1b9a', '#1565c0', '#d4af37', '#00838f'];
      for (const sy of [46, 82].concat(V.y0 < 0 ? [10] : [])) { g.fillStyle = '#5a3820'; g.fillRect(V.x0, sy, V.w, 5); for (let x = Math.floor(V.x0 / 17) * 17; x < V.x1; x += 17) { if (sy === 46 && x > 112 && x < 200) continue; const i = Math.abs(Math.round(x / 17 + sy)); g.fillStyle = bc[i % bc.length]; rr(g, x + 4, sy - 20, 9, 20, 3); g.fill(); g.fillRect(x + 7, sy - 27, 3, 8); g.fillStyle = 'rgba(255,255,255,0.3)'; g.fillRect(x + 6, sy - 17, 2, 12); } }
      g.fillStyle = '#111'; rr(g, 118, 8, 84, 46, 4); g.fill(); g.fillStyle = busy === 3 ? '#2e7d32' : busy === 1 ? '#1a2850' : '#3a6aa0'; g.fillRect(122, 12, 76, 38);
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
      if (busy === 3) { const k = pace(t, 140, 180, 50, 30, 1); side(g, punter('#ffeb3b', '#c8a050', SKN.light, { bot: '#1565c0', shorts: 1 }), k.x, 197, 30, { dir: k.dir, run: 1, w: k.w, mouth: 'grin' }); }
      pill(g, busy === 1 ? 'QUIET NIGHT' : busy === 2 ? 'FRIDAY NIGHT' : 'CUP FINAL', 260, 14, 10);
    });
  },

  // IMPOSTER: the pub after dark. The faithful do their jobs; one of them is not what they seem. A body. REPORT IT.
  imposter(g, W, H, { t, v }) {
    const two = v === 'imposter2';
    stage(g, W, H, (V) => {
      lounge(g, V, t, 142, 1);
      // the lamp, flickering
      const fl = (Math.sin(t * 23) * Math.sin(t * 6.1) > 0.8) ? 0.35 : 1;
      g.strokeStyle = '#111'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(160, V.y0); g.lineTo(160, 14); g.stroke(); g.fillStyle = '#3a3a2a'; g.beginPath(); g.moveTo(150, 22); g.lineTo(170, 22); g.lineTo(164, 12); g.lineTo(156, 12); g.fill();
      const cone = g.createRadialGradient(160, 22, 4, 160, 120, 130); cone.addColorStop(0, `rgba(255,230,160,${0.4 * fl})`); cone.addColorStop(1, 'rgba(255,230,160,0)'); g.fillStyle = cone; g.beginPath(); g.moveTo(152, 22); g.lineTo(60, V.y1); g.lineTo(260, V.y1); g.lineTo(168, 22); g.fill();
      // the LAST ORDERS bell, the fuse box
      g.fillStyle = '#d4af37'; g.save(); g.translate(286, 22); g.rotate(sn(t, 4, 0.25)); g.beginPath(); g.moveTo(-9, 18); g.quadraticCurveTo(-8, 3, 0, 3); g.quadraticCurveTo(8, 3, 9, 18); g.closePath(); g.fill(); g.fillStyle = '#8a6a1a'; g.beginPath(); g.arc(0, 19, 2, 0, TAU); g.fill(); g.restore(); g.fillStyle = '#8a6a1a'; g.fillRect(278, 18, 16, 3);
      g.fillStyle = '#5a6270'; rr(g, 14, 50, 32, 42, 3); g.fill(); g.fillStyle = '#2a2f38'; for (let i = 0; i < 3; i++) g.fillRect(19 + i * 9, 58, 5, 14); g.fillStyle = Math.sin(t * 5) > 0 ? '#39ff14' : '#ff3030'; g.beginPath(); g.arc(40, 84, 2.5, 0, TAU); g.fill();
      // Harry on the fuse box job, a bar above him filling
      const hh = side(g, LOOK.harry, 64, 192, 88, { dir: -1, arms: [[2.3, 0.4 + sn(t, 6, 0.3)], [1.2, 1.0]], mouth: 'flat' }); void hh;
      bar(g, 40, 86, 48, 7, fr(t * 0.18), '#39ff14');
      // a body on the floor (Connor), Aidan pointing: REPORT!
      lying(g, LOOK.connor, 254, 190, 70, { la: 0.25, ra: 0.25 });
      g.strokeStyle = 'rgba(255,255,255,0.5)'; g.setLineDash([4, 4]); g.lineWidth = 1.5; g.beginPath(); g.ellipse(218, 187, 46, 11, 0, 0, TAU); g.stroke(); g.setLineDash([]);
      const ad = side(g, LOOK.aidan, 292, 192, 86, { dir: -1, arms: [[2.0 + Math.sin(t * 4) * 0.25, 0.1], [0.3, 0.3 + Math.sin(t * 2) * 0.15]], mouth: 'open', brows: -1 }); void ad;
      shout(g, 'REPORT!', 266, 70 + sn(t, 8, 2), 16, '#ff4040', 0.06);
      // Dylan carrying a crate across, the imposter creeping behind him with a knife
      const k = pace(t, 100, 176, 18, 84);
      const dy = side(g, LOOK.dylan, k.x, 196, 84, { dir: k.dir, w: k.w, arms: 'carry' }); g.fillStyle = '#8a5a2a'; rr(g, dy.n[0] - 10, dy.n[1] - 12, 20, 14, 2); g.fill(); g.fillStyle = '#3a2214'; g.fillRect(dy.n[0] - 8, dy.n[1] - 7, 16, 2);
      const ix = k.x - k.dir * 34, ih = side(g, LOOK.noah, ix, 196, 80, { dir: k.dir, w: k.w * 0.9, sil: '#15132a', lean: 0.25, legs: null, arms: [[0.4, 0.2], [-0.9, -0.5]] });
      // the knife behind their back
      g.save(); g.translate(ih.f[0], ih.f[1]); g.rotate(k.dir > 0 ? 2.6 : -2.6); g.fillStyle = '#3a2a1a'; rr(g, -2, -2, 4, 8, 1.5); g.fill(); g.fillStyle = '#dfe6ee'; g.beginPath(); g.moveTo(-2, 6); g.lineTo(2, 6); g.lineTo(0, 18); g.closePath(); g.fill(); g.restore();
      if (two) { // the second one, peeking round the door frame
        g.fillStyle = '#2a2238'; g.fillRect(196, 50, 30, 92); g.fillStyle = '#3a2416'; g.fillRect(193, 46, 3, 96); g.fillRect(226, 46, 3, 96); g.fillRect(193, 46, 36, 4);
        const pk = 4 + Math.max(0, Math.sin(t * 1.2)) * 10; g.save(); g.beginPath(); g.rect(196, 50, 30, 92); g.clip(); front(g, LOOK.alfie, 202 + pk, 142, 70, { sil: '#07050c', look: 1 }); g.restore(); }
      if (fl < 1) { g.fillStyle = 'rgba(0,0,10,0.45)'; g.fillRect(V.x0, V.y0, V.w, V.h); }
      pill(g, two ? '2 IMPOSTERS' : '1 IMPOSTER', 160, 16, 13, 'rgba(60,8,8,0.9)', '#ffd0d0', '#ff4040');
    });
  },

  // PROP HUNT: the seeker (Oliver, toy blaster) checks things that look off; a gnome, a bin and a keg are hiding mates
  prophunt(g, W, H, { t }) {
    stage(g, W, H, (V) => {
      const sky = g.createLinearGradient(0, V.y0, 0, 110); sky.addColorStop(0, '#2a2a6a'); sky.addColorStop(1, '#e8906a'); g.fillStyle = sky; g.fillRect(V.x0, V.y0, V.w, 110 - V.y0);
      g.fillStyle = '#fff3c0'; g.beginPath(); g.arc(262, 40, 12, 0, TAU); g.fill();
      g.fillStyle = '#6a4a2a'; g.fillRect(V.x0, 62, V.w, 50); g.fillStyle = '#5a3a1e'; for (let x = Math.floor(V.x0 / 22) * 22; x < V.x1; x += 22) { g.fillRect(x, 58, 20, 54); g.fillStyle = '#4a2e16'; g.fillRect(x + 20, 58, 2, 54); g.fillStyle = '#5a3a1e'; }
      bulbs(g, V.x0, V.x1, 62, 10, t);
      const gr = g.createLinearGradient(0, 110, 0, V.y1); gr.addColorStop(0, '#4a8a3a'); gr.addColorStop(1, '#2a5a22'); g.fillStyle = gr; g.fillRect(V.x0, 110, V.w, V.y1 - 110);
      g.fillStyle = 'rgba(255,255,255,0.06)'; for (let x = Math.floor(V.x0 / 30) * 30; x < V.x1; x += 30) g.fillRect(x, 110, 15, V.y1 - 110);
      // the seeker walks the back, checking
      const k = pace(t, 70, 250, 26, 82), sx = k.x;
      const ol = side(g, LOOK.oliver, sx, 154, 82, { dir: k.dir, w: k.w, arms: [[1.5, 0.05], [1.35, 0.15]], mouth: 'flat', brows: 0.6 });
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
    });
  },

  // SEARCH & DESTROY: one bomb (a plain bomb), two teams. An attacker plants it on site A while a defender peeks
  snd(g, W, H, { t }) {
    stage(g, W, H, (V) => {
      g.fillStyle = '#5a4038'; g.fillRect(V.x0, V.y0, V.w, 120 - V.y0);
      for (let y = Math.floor(V.y0 / 10) * 10, r = 0; y < 120; y += 10, r++) for (let x = Math.floor(V.x0 / 24) * 24 + (r % 2) * 12; x < V.x1; x += 24) { g.fillStyle = (x * 7 + y * 3) % 5 === 0 ? '#6e4e44' : '#644238'; g.fillRect(x + 1, y + 1, 22, 8); }
      const fl = g.createLinearGradient(0, 120, 0, V.y1); fl.addColorStop(0, '#5a5a5e'); fl.addColorStop(1, '#2e2e34'); g.fillStyle = fl; g.fillRect(V.x0, 120, V.w, V.y1 - 120);
      g.strokeStyle = 'rgba(0,0,0,0.25)'; g.lineWidth = 1; for (let x = Math.floor(V.x0 / 40) * 40; x < V.x1; x += 40) { g.beginPath(); g.moveTo(x, 120); g.lineTo(x + (x - 160) * 0.6, V.y1); g.stroke(); }
      // the swinging bulb
      const a = sn(t, 1.4, 0.22), bx = 150 + Math.sin(a) * 40, by = Math.cos(a) * 40; g.strokeStyle = '#222'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(150, V.y0); g.lineTo(150, 0); g.lineTo(bx, by); g.stroke();
      const cone = g.createRadialGradient(bx, by, 2, bx, by + 90, 110); cone.addColorStop(0, 'rgba(255,230,160,0.35)'); cone.addColorStop(1, 'rgba(255,230,160,0)'); g.fillStyle = cone; g.beginPath(); g.moveTo(bx, by); g.lineTo(bx - 80, V.y1); g.lineTo(bx + 80, V.y1); g.fill(); g.fillStyle = '#ffecaa'; g.beginPath(); g.arc(bx, by + 4, 4, 0, TAU); g.fill();
      // site A painted on the floor
      g.save(); g.translate(150, 172); g.scale(1, 0.32); for (let i = 0; i < 24; i++) { g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, 60, i / 24 * TAU, (i + 1) / 24 * TAU); g.closePath(); g.fillStyle = i % 2 ? '#111' : '#ffd400'; g.fill(); } g.beginPath(); g.arc(0, 0, 52, 0, TAU); g.fillStyle = 'rgba(200,20,20,0.7)'; g.fill(); g.restore();
      g.fillStyle = 'rgba(255,255,255,0.85)'; g.font = `900 13px ${F}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('A', 196, 172);
      // crates and a barrel
      for (const [x, y, s] of [[262, 150, 40], [282, 112, 30]]) { g.fillStyle = '#8a5a2a'; g.fillRect(x, y, s, s); g.strokeStyle = '#5a3a1a'; g.lineWidth = 3; g.strokeRect(x + 1.5, y + 1.5, s - 3, s - 3); g.beginPath(); g.moveTo(x, y); g.lineTo(x + s, y + s); g.stroke(); }
      g.fillStyle = '#2e5aa0'; rr(g, 10, 116, 28, 40, 4); g.fill(); g.fillStyle = '#1e3a70'; g.fillRect(10, 124, 28, 3); g.fillRect(10, 144, 28, 3);
      // the attacker (red team), knelt, planting: a plain bomb with a timer
      const kn = side(g, LOOK.alfie, 128, 182, sz(LOOK.alfie, 182), { dir: 1, legs: [[1.45, 1.45], [0.05, 1.6]], lean: 0.35, arms: [[1.0, 0.5 + sn(t, 10, 0.15)], [0.8, 0.7]], mouth: 'flat', brows: 1 });
      g.fillStyle = '#d32f2f'; g.fillRect(kn.head[0] - 9, kn.head[1] - 8, 18, 4);      // (red team headband)
      const bmx = 172, bmy = 172; g.fillStyle = '#1a1a1a'; g.beginPath(); g.arc(bmx, bmy - 13, 13, 0, TAU); g.fill(); g.fillStyle = 'rgba(255,255,255,0.25)'; g.beginPath(); g.arc(bmx - 5, bmy - 18, 4, 0, TAU); g.fill();
      g.fillStyle = '#333'; g.fillRect(bmx - 3, bmy - 30, 6, 5); g.strokeStyle = '#8a6a3a'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(bmx, bmy - 30); g.quadraticCurveTo(bmx + 6, bmy - 38, bmx + 10, bmy - 34); g.stroke();
      g.fillStyle = '#0a0a0a'; rr(g, bmx - 12, bmy - 16, 24, 11, 2); g.fill(); g.fillStyle = '#ff2a2a'; g.font = `900 8px ${F}`; g.fillText(`0:${String(40 - Math.floor(fr(t / 10) * 10)).padStart(2, '0')}`, bmx, bmy - 10);
      if (Math.sin(t * 8) > 0) { g.fillStyle = '#ff3030'; g.beginPath(); g.arc(bmx + 9, bmy - 22, 2, 0, TAU); g.fill(); }
      bar(g, 104, 84, 60, 7, fr(t * 0.2), '#ffd400'); g.fillStyle = '#fff'; g.font = `900 8px ${F}`; g.fillText('PLANTING', 134, 76);
      // the defender (blue), peeking round the crates, gun up
      const pk = Math.max(0, Math.sin(t * 1.1)) * 12;
      const df = side(g, LOOK.ethan, 300 - pk, 190, sz(LOOK.ethan, 190), { dir: -1, arms: [[1.5, 0.05], [1.35, 0.2]], mouth: 'flat' });
      g.fillStyle = '#1565c0'; g.fillRect(df.head[0] - 9, df.head[1] - 9, 18, 4);
      g.save(); g.translate(df.n[0], df.n[1]); g.scale(-1, 1); g.fillStyle = '#2a2e36'; rr(g, -8, -6, 34, 7, 2); g.fill(); g.fillStyle = '#15171c'; g.fillRect(-14, -5, 8, 10); g.fillRect(4, 0, 5, 9); g.fillRect(26, -5, 8, 3); g.restore();
      // a team-mate running in from the left
      const rk = pace(t, 30, 84, 40, 62, 1); const rm = side(g, LOOK.noah, rk.x, 196, sz(LOOK.noah, 196), { dir: rk.dir, run: 1, w: rk.w, mouth: 'open' }); g.fillStyle = '#d32f2f'; g.fillRect(rm.head[0] - 7, rm.head[1] - 7, 14, 3);
      // the score
      pill(g, 'ATTACK 3 – 2 DEFEND', 160, 16, 13);
    });
  },

  // BOSS FIGHT: a giant Lewis has dropped out of the sky. Everyone lobs food at him; his health bar goes down
  boss(g, W, H, { t }) {
    stage(g, W, H, (V) => {
      const sky = g.createLinearGradient(0, V.y0, 0, 150); sky.addColorStop(0, '#3a1a4a'); sky.addColorStop(0.6, '#c8502a'); sky.addColorStop(1, '#f0a050'); g.fillStyle = sky; g.fillRect(V.x0, V.y0, V.w, 150 - V.y0);
      g.fillStyle = 'rgba(40,16,30,0.55)'; for (let x = Math.floor(V.x0 / 50) * 50; x < V.x1; x += 50) { const hb = 30 + ((x * 13) % 40); g.fillRect(x, 150 - hb, 44, hb); }
      const gr = g.createLinearGradient(0, 150, 0, V.y1); gr.addColorStop(0, '#4a6a2a'); gr.addColorStop(1, '#2a3a1a'); g.fillStyle = gr; g.fillRect(V.x0, 150, V.w, V.y1 - 150);
      // the giant, stomping on the spot
      const st = fr(t * 0.6), lift = [st < 0.5 ? Math.sin(st * 2 * PI) * 10 : 0, st >= 0.5 ? Math.sin((st - 0.5) * 2 * PI) * 10 : 0], hit = fr(t * 0.5) > 0.82;
      shadow(g, 168, 184, 50);
      const gl = front(g, LOOK.lewis, 168, 184, 146, { la: 2.4 + sn(t, 3, 0.15), ra: 2.5 + sn(t, 3.3, 0.15), le: -0.4, re: -0.4, brows: 1, mouth: hit ? 'o' : 'roar', bob: -Math.max(...lift) * 0.3, lift, look: sn(t, 0.7, 1) });
      void gl; for (const [i, sx] of [[0, 150], [1, 186]]) if (lift[i] < 1 && lift[i ? 0 : 1] > 4) puff(g, sx + (i ? 10 : -10), 182, 6, 0.5, '200,180,150');
      if (hit) { shout(g, '-25', 212, 104, 14, '#ff5a3d', 0.1); }
      // the boss's health, in three phases
      const hp = 0.62 - fr(t * 0.05) * 0.25; g.fillStyle = '#fff3d6'; g.font = `900 11px ${F}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('GIANT LEWIS · PHASE 2', 160, 8); bar(g, 70, 16, 180, 8, hp, '#e83030'); g.fillStyle = 'rgba(255,255,255,0.8)'; g.fillRect(130, 17, 1.5, 6); g.fillRect(190, 17, 1.5, 6);
      // the lads at his feet, throwing
      const thr = (x, L, dir, ph) => { const u = fr(t * 0.5 + ph), arm = u < 0.3 ? -1.2 + u / 0.3 * 3.6 : 2.4 - (u - 0.3) * 2; const p = side(g, L, x, 196, 46, { dir, arms: [[arm, 0.3], [0.4, 0.3]], mouth: 'open', brows: 1 }); return { p, u }; };
      const a = thr(40, LOOK.ronnie, 1, 0), b = thr(282, LOOK.chloe, -1, 0.35), c = thr(80, LOOK.harry, 1, 0.65);
      for (const [q, tx, ty, kind] of [[a, 150, 110, 'b'], [b, 186, 100, 'p'], [c, 160, 120, 'b']]) { if (q.u > 0.3) { const s = Math.min(1, (q.u - 0.3) / 0.52), x0 = q.p.n[0], y0 = q.p.n[1], x = x0 + (tx - x0) * s, y = y0 + (ty - y0) * s - Math.sin(s * PI) * 34; if (s < 1) kind === 'b' ? burger(g, x, y, 14, s * 6) : pie(g, x, y, 6); } else { kind === 'b' ? burger(g, q.p.n[0], q.p.n[1] - 4, 12) : pie(g, q.p.n[0], q.p.n[1] - 2, 5); } }
    });
  },

  // EAT-OFF: sixty seconds, everything on the table. Ronnie and Alfie racing (ranked: three of them, ratings on)
  eatoff(g, W, H, { t, v }) {
    const ranked = v === 'chonkoffr';
    stage(g, W, H, (V) => {
      g.fillStyle = '#5a0f1a'; g.fillRect(V.x0, V.y0, V.w, 150 - V.y0);
      for (let x = Math.floor(V.x0 / 16) * 16; x < V.x1; x += 16) { const c = g.createLinearGradient(x, 0, x + 16, 0); c.addColorStop(0, '#7a1424'); c.addColorStop(0.5, '#a01e30'); c.addColorStop(1, '#6a1020'); g.fillStyle = c; g.fillRect(x, V.y0, 16, 150 - V.y0); }      // the curtain
      g.fillStyle = '#d4af37'; g.fillRect(V.x0, 0, V.w, 4); const bn = ['#d32f2f', '#fff', '#1565c0', '#ffd400']; for (let x = Math.floor(V.x0 / 20) * 20, i = 0; x < V.x1; x += 20, i++) { g.fillStyle = bn[Math.abs(i) % 4]; g.beginPath(); g.moveTo(x, 4); g.lineTo(x + 16, 4); g.lineTo(x + 8, 16); g.fill(); }
      for (const sx of [70, 250]) { const c = g.createRadialGradient(sx, 0, 4, sx, 140, 120); c.addColorStop(0, 'rgba(255,240,190,0.35)'); c.addColorStop(1, 'rgba(255,240,190,0)'); g.fillStyle = c; g.beginPath(); g.moveTo(sx - 6, 0); g.lineTo(sx - 60, 150); g.lineTo(sx + 60, 150); g.lineTo(sx + 6, 0); g.fill(); }
      g.fillStyle = '#3a2214'; g.fillRect(V.x0, 150, V.w, V.y1 - 150);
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
    });
  },

  // SUPERMARKET SWEEP: Lidl, 90 seconds, one trolley. Ronnie legging it, security (Oliver, Aidan W and his knee) behind
  sweep(g, W, H, { t }) {
    stage(g, W, H, (V) => {
      g.fillStyle = '#e8ecf0'; g.fillRect(V.x0, V.y0, V.w, 150 - V.y0);
      for (let x = Math.floor(V.x0 / 70) * 70; x < V.x1; x += 70) { g.fillStyle = '#fff'; g.fillRect(x + 10, Math.max(V.y0, -40) + 2, 46, 4); }
      g.fillStyle = '#fff'; for (let x = Math.floor(V.x0 / 70) * 70; x < V.x1; x += 70) g.fillRect(x + 10, 4, 46, 4);
      // shelves along the back, stocked
      const pc = ['#e53935', '#ffb300', '#43a047', '#1e88e5', '#8e24aa', '#f4511e', '#fdd835', '#6d4c41'];
      for (const [sy, hh] of [[40, 22], [70, 22], [100, 22]]) { g.fillStyle = '#c8ccd2'; g.fillRect(V.x0, sy + hh, V.w, 4); for (let x = Math.floor(V.x0 / 12) * 12; x < V.x1; x += 12) { const i = Math.abs(Math.round(x / 12 + sy)); g.fillStyle = pc[i % pc.length]; rr(g, x + 1, sy + 4 + (i % 3) * 2, 10, hh - 4 - (i % 3) * 2, 2); g.fill(); } }
      g.fillStyle = '#0050aa'; rr(g, 92, 14, 136, 20, 4); g.fill(); g.fillStyle = '#ffe000'; g.font = `900 11px ${F}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('MIDDLE AISLE', 160, 24.5);
      const fl = g.createLinearGradient(0, 130, 0, V.y1); fl.addColorStop(0, '#c8c4bc'); fl.addColorStop(1, '#a8a49a'); g.fillStyle = fl; g.fillRect(V.x0, 130, V.w, V.y1 - 130);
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
    });
  },

  // IAN'S BARBECUE: Lewis's garden. Ian's on the grill with a healthy (green) burger for you; Ronnie's after the proper ones
  bbq(g, W, H, { t }) {
    stage(g, W, H, (V) => {
      const sky = g.createLinearGradient(0, V.y0, 0, 110); sky.addColorStop(0, '#5aa0e8'); sky.addColorStop(1, '#bfe2ff'); g.fillStyle = sky; g.fillRect(V.x0, V.y0, V.w, 110 - V.y0);
      g.fillStyle = '#ffe680'; g.beginPath(); g.arc(282, 28, 14, 0, TAU); g.fill(); g.fillStyle = 'rgba(255,230,128,0.25)'; g.beginPath(); g.arc(282, 28, 22, 0, TAU); g.fill();
      for (const [cx, cy, s] of [[60 + fr(t * 0.01) * 40, 26, 20], [170 + fr(t * 0.008) * 30, 16, 16]]) { g.fillStyle = 'rgba(255,255,255,0.92)'; g.beginPath(); g.arc(cx, cy, s * 0.5, 0, TAU); g.arc(cx + s * 0.5, cy - s * 0.2, s * 0.6, 0, TAU); g.arc(cx + s, cy, s * 0.5, 0, TAU); g.fill(); }
      // the house (left), the fence, the lawn
      g.fillStyle = '#c87a5a'; g.fillRect(V.x0, 30, 70 - V.x0, 90); g.strokeStyle = 'rgba(0,0,0,0.12)'; g.lineWidth = 1; for (let y = 34; y < 120; y += 6) { g.beginPath(); g.moveTo(V.x0, y); g.lineTo(70, y); g.stroke(); }
      g.fillStyle = '#eef2f6'; g.fillRect(14, 56, 44, 60); g.fillStyle = '#a8d0f0'; g.fillRect(18, 60, 17, 52); g.fillRect(37, 60, 17, 52);
      g.fillStyle = '#8a6a44'; g.fillRect(70, 70, V.x1 - 70, 46); g.fillStyle = '#7a5a36'; for (let x = 70; x < V.x1; x += 16) g.fillRect(x, 66, 14, 50);
      g.fillStyle = '#3a7a2a'; for (let x = 74; x < V.x1; x += 22) { g.beginPath(); g.arc(x, 70, 12, 0, TAU); g.fill(); }
      const gr = g.createLinearGradient(0, 116, 0, V.y1); gr.addColorStop(0, '#6abf4a'); gr.addColorStop(1, '#3a8a2a'); g.fillStyle = gr; g.fillRect(V.x0, 116, V.w, V.y1 - 116);
      g.fillStyle = 'rgba(255,255,255,0.08)'; for (let x = Math.floor(V.x0 / 36) * 36; x < V.x1; x += 36) g.fillRect(x, 116, 18, V.y1 - 116);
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
    });
  },

  // FREE ROAM: a stroll. Outside the Oysterfleet on a sunny day, the lads on the bench with pints (or nobody: just you)
  roam(g, W, H, { t, v }) {
    const alone = v === 'roam0';
    stage(g, W, H, (V) => {
      const sky = g.createLinearGradient(0, V.y0, 0, 120); sky.addColorStop(0, '#4a90e2'); sky.addColorStop(1, '#cfe8ff'); g.fillStyle = sky; g.fillRect(V.x0, V.y0, V.w, 120 - V.y0);
      for (const [cx, cy, s] of [[30 + fr(t * 0.012) * 60, 18, 18], [230 + fr(t * 0.009) * 40, 30, 14]]) { g.fillStyle = 'rgba(255,255,255,0.92)'; g.beginPath(); g.arc(cx, cy, s * 0.5, 0, TAU); g.arc(cx + s * 0.5, cy - s * 0.2, s * 0.6, 0, TAU); g.arc(cx + s, cy, s * 0.5, 0, TAU); g.fill(); }
      if (!alone) for (let i = 0; i < 3; i++) { const bx = fr(t * 0.05 + i * 0.13) * (V.w + 40) + V.x0 - 20, by = 40 + i * 6 + sn(t, 2 + i, 3), wg = Math.sin(t * 10 + i) * 3; g.strokeStyle = 'rgba(40,40,60,0.8)'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(bx - 5, by - wg); g.lineTo(bx, by); g.lineTo(bx + 5, by - wg); g.stroke(); }
      // the pub front
      g.fillStyle = '#1f3a2a'; g.fillRect(60, 28, 200, 102); g.fillStyle = '#2a4e38'; g.fillRect(60, 28, 200, 6);
      g.fillStyle = '#0f1f16'; rr(g, 96, 34, 128, 18, 3); g.fill(); g.fillStyle = '#d4af37'; g.font = `900 10px ${F}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('THE OYSTERFLEET', 160, 43.5);
      for (const wx of [70, 196]) { g.fillStyle = '#d4af37'; g.fillRect(wx - 2, 60, 58, 46); g.fillStyle = '#ffd98a'; g.fillRect(wx, 62, 54, 42); g.strokeStyle = '#1f3a2a'; g.lineWidth = 2; g.beginPath(); g.moveTo(wx + 27, 62); g.lineTo(wx + 27, 104); g.moveTo(wx, 83); g.lineTo(wx + 54, 83); g.stroke(); }
      g.fillStyle = '#3a1a0a'; g.fillRect(140, 64, 40, 66); g.fillStyle = '#d4af37'; g.beginPath(); g.arc(172, 98, 2, 0, TAU); g.fill();
      for (const hx of [76, 244]) { g.strokeStyle = '#222'; g.lineWidth = 1; g.beginPath(); g.moveTo(hx, 52); g.lineTo(hx, 56); g.stroke(); g.fillStyle = '#5a3a1e'; g.beginPath(); g.arc(hx, 60, 8, 0, PI); g.fill(); for (let i = 0; i < 6; i++) { g.fillStyle = ['#e91e63', '#ffeb3b', '#ff5722'][i % 3]; g.beginPath(); g.arc(hx - 8 + i * 3.2, 58 + (i % 2) * 2 + sn(t, 2, 0.5), 2.4, 0, TAU); g.fill(); } }
      g.fillStyle = '#b8b4aa'; g.fillRect(V.x0, 130, V.w, 40); g.strokeStyle = 'rgba(0,0,0,0.15)'; for (let x = Math.floor(V.x0 / 30) * 30; x < V.x1; x += 30) { g.beginPath(); g.moveTo(x, 130); g.lineTo(x, 170); g.stroke(); }
      g.fillStyle = '#8a8680'; g.fillRect(V.x0, 168, V.w, 4); g.fillStyle = '#4a4a50'; g.fillRect(V.x0, 172, V.w, V.y1 - 172); g.fillStyle = '#e8e8e8'; for (let x = Math.floor(V.x0 / 40) * 40; x < V.x1; x += 40) g.fillRect(x + 6, 192, 22, 3);
      g.fillStyle = '#d8d4ca'; g.fillRect(V.x0, 130, 60 - V.x0, -14); g.fillRect(260, 116, V.x1 - 260, 14);      // (the low walls either side)
      // the lads on the bench with pints
      if (!alone) { g.fillStyle = '#8a5a2a'; g.fillRect(236, 136, 70, 5); g.fillRect(240, 141, 4, 20); g.fillRect(298, 141, 4, 20);
        const up = Math.max(0, Math.sin(t * 1.4)); const c1 = front(g, LOOK.connor, 254, 160, 48, { la: 0.2, ra: 1.6 + up * 0.9, re: -0.4, look: 1, mouth: up > 0.6 ? 'open' : 'smile' }); pint(g, c1.r[0], c1.r[1] + 1, 11);
        const c2 = front(g, LOOK.alfie, 288, 160, 48, { la: 1.6 + up * 0.9, le: -0.4, ra: 0.2, look: -1, mouth: up > 0.6 ? 'open' : 'smile' }); pint(g, c2.l[0], c2.l[1] + 1, 11);
        g.fillStyle = '#2a2a2e'; g.beginPath(); g.ellipse(36, 128, 10, 6, 0, PI, 0); g.fill(); g.beginPath(); g.arc(28, 120, 4, 0, TAU); g.fill(); g.strokeStyle = '#2a2a2e'; g.lineWidth = 2; g.beginPath(); g.moveTo(46, 128); g.quadraticCurveTo(52 + sn(t, 2, 4), 118, 48, 112); g.stroke(); }
      // Ronnie, strolling along with a sausage roll
      const k = pace(t, 40, 200, 22, 86); const rn = side(g, LOOK.ronnie, k.x, 186, 86, { dir: k.dir, w: k.w, mouth: 'smile', arms: null });
      g.save(); g.translate(rn.n[0], rn.n[1]); g.fillStyle = '#e8b060'; rr(g, -8, -4, 16, 7, 3.5); g.fill(); g.fillStyle = '#c87a3a'; g.fillRect(-4, -3, 1.5, 5); g.fillRect(1, -3, 1.5, 5); g.restore();
      pill(g, alone ? 'JUST YOU' : 'NO TIMER · NOBODY ATTACKS', 160, 14, 11);
    });
  },
};
SQ = { side, front, LOOK, pace };      // (the squad, drawn properly: the place pictures use them too)

// ================================================================ THE MINI-FILMS (the owner, 2026-12-03: "even more detailed,
// different camera angles and places in the map, more animations, more explanation of the environment, everything in
// proportion"). Each game's picture is a short loop of 3 or 4 SHOTS that wipe into each other: a wide shot or a map of the
// real place, a close-up of what you do, a point of view... Each shot has a hand-written card (its number, where it is, what
// you do there) and little labels in the picture. A shot: { n: title, say: one line, d: seconds, sc: its scale, bg (the
// still backdrop, drawn once into a cached canvas), draw (what moves), cam (a pan or zoom) } or { raw: a whole-card scene }.
// sc: { gy, ppm, hz }: pixels a metre on the ground line gy, shrinking to nothing at the horizon hz (no hz: flat), so
// everyone is their real height for where they stand (sz(); LOOK[..].ht from js/squad.js; tests/picmotion.test.mjs checks).
// Not picked (or the PLAY screen's still): shot 1 near its start, no card. Picked: the film runs from shot 1.
let CUR = null;
const ppmAt = (y) => { const s = CUR && CUR.sc; if (!s) return 48; return s.hz == null ? s.ppm : s.ppm * (y - s.hz) / (s.gy - s.hz); };
const sz = (L, y) => (L.ht || 1.75) * ppmAt(y);
const F_ = (g, L, x, y, o) => front(g, L, x, y, sz(L, y), o);
const S_ = (g, L, x, y, o) => side(g, L, x, y, sz(L, y), o);
const ease = (u) => (u <= 0 ? 0 : u >= 1 ? 1 : u * u * (3 - 2 * u));
const seg = (lt, a, b) => ease((lt - a) / (b - a));
const INK = '#1a1030', PAPER = '#fff3d6';
// a point u (0..1, looping) along a path of points
function along(pts, u) {
  const ls = []; let L = 0; for (let i = 1; i < pts.length; i++) { const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); ls.push(d); L += d; }
  let s = fr(u) * L; for (let i = 0; i < ls.length; i++) { if (s <= ls[i]) { const k = s / ls[i]; return [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * k, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * k, Math.atan2(pts[i + 1][1] - pts[i][1], pts[i + 1][0] - pts[i][0])]; } s -= ls[i]; }
  return [...pts[pts.length - 1], 0];
}
// a label in the picture: a cream tag with a hand-drawn arrow to what it means
function note(g, txt, x, y, tx, ty, o = {}) {
  g.save(); g.font = `900 ${o.size || 8.5}px ${F}`; const w = g.measureText(txt).width + 9, h = (o.size || 8.5) + 7;
  if (tx != null) { const sx = x + (tx > x + w / 2 ? w / 2 : tx < x - w / 2 ? -w / 2 : 0), sy = y + (ty > y ? h / 2 : -h / 2), mx = (sx + tx) / 2 + (ty - sy) * 0.25, my = (sy + ty) / 2 - (tx - sx) * 0.25;
    g.strokeStyle = o.col || PAPER; g.lineWidth = 1.6; g.lineCap = 'round'; g.beginPath(); g.moveTo(sx, sy); g.quadraticCurveTo(mx, my, tx, ty); g.stroke();
    const a = Math.atan2(ty - my, tx - mx); g.beginPath(); g.moveTo(tx, ty); g.lineTo(tx - Math.cos(a - 0.5) * 5, ty - Math.sin(a - 0.5) * 5); g.moveTo(tx, ty); g.lineTo(tx - Math.cos(a + 0.5) * 5, ty - Math.sin(a + 0.5) * 5); g.stroke(); }
  g.translate(x, y); g.rotate(o.rot ?? -0.03); rr(g, -w / 2, -h / 2, w, h, 4); g.fillStyle = o.bg || PAPER; g.fill(); g.strokeStyle = INK; g.lineWidth = 1.2; g.stroke();
  g.fillStyle = o.fg || INK; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, 0, 0.5); g.restore();
}
// the shot's card, bottom left: its number, where it is, what you do there (and a dot for each shot)
function caption(g, W, H, n, i, s) {
  stage(g, W, H, (V) => {
    const x = V.x0 + 6, y1 = Math.min(V.y1, 216) - 5;
    g.save(); g.translate(x, y1); g.rotate(-0.012);
    g.font = `900 11px ${F}`; const w1 = g.measureText(s.n).width; g.font = `800 8.5px ${F}`; const w2 = g.measureText(s.say).width;
    const w = Math.max(w1 + 30 + n * 7, w2 + 12), h = 28;
    g.fillStyle = 'rgba(0,0,0,0.3)'; rr(g, 2, -h + 2, w, h, 5); g.fill();
    g.fillStyle = PAPER; rr(g, 0, -h, w, h, 5); g.fill(); g.strokeStyle = INK; g.lineWidth = 1.4; g.stroke();
    g.fillStyle = '#f5c242'; g.beginPath(); g.arc(10, -h + 9.5, 6.5, 0, TAU); g.fill(); g.stroke();
    g.fillStyle = INK; g.textBaseline = 'middle'; g.textAlign = 'center'; g.font = `900 8.5px ${F}`; g.fillText(String(i + 1), 10, -h + 10);
    g.textAlign = 'left'; g.font = `900 11px ${F}`; g.fillText(s.n, 20, -h + 10);
    for (let j = 0; j < n; j++) { g.beginPath(); g.arc(20 + w1 + 7 + j * 7, -h + 10, 2.2, 0, TAU); if (j === i) g.fill(); else { g.lineWidth = 1; g.stroke(); } }
    g.fillStyle = '#4a3050'; g.font = `800 8.5px ${F}`; g.fillText(s.say, 6, -7.5);
    g.restore();
  });
}
// a shot's still backdrop, drawn once into its own canvas at the size it's shown
const BGC = new Map();
function cachedBg(g, key, R, px, draw) {
  const cw = Math.max(1, Math.min(2400, Math.ceil(R.w * px))), ch = Math.max(1, Math.min(2400, Math.ceil(R.h * px))), k = key + '|' + cw + 'x' + ch;
  let c = BGC.get(k);
  if (!c) { c = document.createElement('canvas'); c.width = cw; c.height = ch; const cg = c.getContext('2d'); cg.setTransform(cw / R.w, 0, 0, ch / R.h, -R.x0 * cw / R.w, -R.y0 * ch / R.h); draw(cg, R);
    if (BGC.size > 48) BGC.delete(BGC.keys().next().value); BGC.set(k, c); }
  g.drawImage(c, R.x0, R.y0, R.w, R.h);
}
const box = (x0, y0, x1, y1) => ({ x0, y0, x1, y1, w: x1 - x0, h: y1 - y0 });
function shoot(g, W, H, st, id, s, i, lt) {
  CUR = s;
  if (typeof window !== 'undefined' && window.__figLog) window.__shot = { id, i, n: s.n, sc: s.sc || null, giant: !!s.giant };
  if (s.raw) { s.raw(g, W, H, { ...st, t: lt + (s.t0 || 0), k: 0, p: 0 }); return; }
  stage(g, W, H, (V) => {
    const cam = (u) => (s.cam ? s.cam(u) : { x: 0, y: 0, z: 1 }), view = (c) => { const z = c.z || 1, cx = c.x || 0, cy = c.y || 0; return box((V.x0 - 160) / z + 160 + cx, (V.y0 - 100) / z + 100 + cy, (V.x1 - 160) / z + 160 + cx, (V.y1 - 100) / z + 100 + cy); };
    const c = cam(lt), z = c.z || 1, tf = g.getTransform(), px = Math.hypot(tf.a, tf.b);
    g.save(); g.translate(160, 100); g.scale(z, z); g.translate(-160 - (c.x || 0), -100 - (c.y || 0));
    if (s.bg) { const a = view(cam(0)), b = view(cam(s.d)), zm = Math.max(cam(0).z || 1, cam(s.d).z || 1), R = box(Math.min(a.x0, b.x0), Math.min(a.y0, b.y0), Math.max(a.x1, b.x1), Math.max(a.y1, b.y1));
      cachedBg(g, id + '/' + i + '/' + (st.v || ''), R, px * zm, (cg, RR) => s.bg(cg, RR, st)); }
    s.draw(g, view(c), lt, st);
    g.restore();
  });
}
function film(id, shots) {
  const WIPE = 0.5, T = shots.reduce((a, s) => a + s.d, 0);
  const f = function (g, W, H, st) {
    if (!st.sel) { shoot(g, W, H, st, id, shots[0], 0, Math.min(Math.max(st.t || 0, 0), 1.2)); return; }
    let u = fr((st.t || 0) / T) * T, i = 0; while (i < shots.length - 1 && u >= shots[i].d) { u -= shots[i].d; i++; }
    const s = shots[i], q = (u - (s.d - WIPE)) / WIPE, j = (i + 1) % shots.length;
    shoot(g, W, H, st, id, s, i, u);
    if (q > 0) {      // the next shot wipes in from the left behind a slanted cream edge
      const sl = H * 0.3, e = ease(q) * (W + sl);
      g.save(); g.beginPath(); g.moveTo(0, 0); g.lineTo(e, 0); g.lineTo(e - sl, H); g.lineTo(0, H); g.closePath(); g.clip(); shoot(g, W, H, st, id, shots[j], j, 0); g.restore();
      g.lineCap = 'butt'; g.strokeStyle = INK; g.lineWidth = 7; g.beginPath(); g.moveTo(e, 0); g.lineTo(e - sl, H); g.stroke(); g.strokeStyle = PAPER; g.lineWidth = 4; g.stroke();
    }
    CUR = null; caption(g, W, H, shots.length, q > 0.5 ? j : i, q > 0.5 ? shots[j] : s);
  };
  f.shots = shots.map(s => ({ n: s.n, d: s.d })); f.T = T;
  return f;
}

// ---- pieces for the shots
// a person seen from above (the plan's ~5 px a metre: about half a metre across the shoulders), facing a
function topP(g, x, y, col, hair = '#3a2618', a = 0, ring) {
  g.save(); g.translate(x, y); g.rotate(a);
  if (ring) { g.strokeStyle = ring; g.lineWidth = 0.9; g.beginPath(); g.arc(0, 0, 3.6, 0, TAU); g.stroke(); }
  g.fillStyle = 'rgba(0,0,0,0.3)'; g.beginPath(); g.ellipse(0.7, 0.7, 1.1, 1.6, 0, 0, TAU); g.fill();
  g.fillStyle = col; g.beginPath(); g.ellipse(0, 0, 1.0, 1.5, 0, 0, TAU); g.fill(); g.fillStyle = hair; g.beginPath(); g.arc(0.15, 0, 0.85, 0, TAU); g.fill(); g.restore();
}
function topCar(g, x, y, col, a = 0) {      // a car from above, 4.5 m by 1.8 m
  g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = 'rgba(0,0,0,0.3)'; rr(g, -4, -10.5, 9.5, 23, 3); g.fill();
  g.fillStyle = col; rr(g, -4.6, -11.5, 9.2, 23, 3); g.fill(); g.fillStyle = '#26323e'; rr(g, -3.6, -5.5, 7.2, 3.4, 1.2); g.fill(); rr(g, -3.6, 4.5, 7.2, 2.6, 1); g.fill();
  g.fillStyle = 'rgba(255,255,255,0.25)'; rr(g, -3.2, -2, 6.4, 6, 1); g.fill(); g.restore();
}
// THE OYSTERFLEET'S FLOOR PLAN, north up, about 5 px a metre (js/levels/pub.js): the car park and the road along the top,
// the toilets, the entrance on its corner, the main floor with the raised booths, the brick pillar and its fruit machine,
// the long angled BAR down the right and the back room of kegs behind it, the kitchen and restaurant on the left, the
// glass-roofed conservatory and the gambling room along the bottom, the passage out to the beer garden: the patio's
// picnic benches round the octagon bar, the deck, and the river
const PLAN = { bar: [[200, 62], [212, 116]], entrance: [178, 44], passage: [146, 151], kitchen: [56, 86], cons: [136, 136], gamb: [226, 136], garden: [130, 176], octo: [196, 170], loos: [70, 44], keg: [244, 62], pillar: [150, 90] };
function pubPlan(g, V, night) {
  g.fillStyle = '#6a9a48'; g.fillRect(V.x0, V.y0, V.w, V.h);
  g.fillStyle = '#4a4d55'; g.fillRect(V.x0, V.y0, V.w, 34 - V.y0); g.fillStyle = '#35373d'; g.fillRect(V.x0, V.y0, V.w, Math.max(0, 2 - V.y0));
  g.strokeStyle = 'rgba(255,255,255,0.7)'; g.lineWidth = 0.7; for (let x = 36; x <= 290; x += 14) { g.beginPath(); g.moveTo(x, 6); g.lineTo(x, 27); g.stroke(); }
  [[43, '#c62828'], [71, '#eceff1'], [85, '#1565c0'], [127, '#37474f'], [183, '#2e7d32'], [239, '#ffb300'], [267, '#9e9e9e']].forEach(([x, c]) => topCar(g, x, 16.5, c));
  // the building
  g.fillStyle = '#7a2a34'; g.fillRect(30, 34, 232, 116);
  g.fillStyle = '#cfd8dc'; g.fillRect(30, 34, 84, 20); g.fillStyle = 'rgba(0,0,0,0.12)'; for (let x = 30; x < 114; x += 4) g.fillRect(x, 34, 0.5, 20);      // (the toilets' tiles)
  g.fillStyle = '#a08060'; g.beginPath(); g.moveTo(160, 34); g.lineTo(196, 34); g.lineTo(196, 46); g.lineTo(186, 54); g.lineTo(160, 54); g.fill();      // (the entrance, the doors on its corner)
  g.fillStyle = '#5c5c60'; g.fillRect(226, 34, 36, 50); g.fillStyle = '#9aa0a8'; for (let i = 0; i < 6; i++) { g.beginPath(); g.arc(234 + (i % 3) * 9, 44 + Math.floor(i / 3) * 10, 3, 0, TAU); g.fill(); }      // (the back room's kegs)
  g.fillStyle = '#b0bec5'; g.fillRect(30, 54, 50, 64); g.fillStyle = '#90a4ae'; g.fillRect(32, 58, 6, 56); g.fillRect(48, 76, 18, 12);      // (the kitchen: the cook line, the island)
  g.fillStyle = '#5a1e26'; g.fillRect(84, 56, 46, 22);      // (the raised booths)
  g.fillStyle = '#3a1a14'; for (let x = 86; x < 128; x += 10) g.fillRect(x, 57, 7, 3);
  g.fillStyle = '#d8b48a'; g.fillRect(84, 120, 104, 30); g.strokeStyle = 'rgba(160,210,255,0.55)'; g.lineWidth = 0.7; for (let x = 84; x < 188; x += 8) { g.beginPath(); g.moveTo(x, 120); g.lineTo(x + 8, 150); g.stroke(); }      // (the conservatory under its glass roof)
  g.fillStyle = '#2e1f3e'; g.fillRect(188, 120, 74, 30); g.fillStyle = '#ffb300'; for (let x = 194; x < 258; x += 9) g.fillRect(x, 122, 6, 4);      // (the gambling room's machines)
  g.fillStyle = '#b5652a'; g.fillRect(146, 84, 9, 9); g.fillStyle = '#ffd54f'; g.fillRect(148, 86, 5, 4);      // (the brick pillar and its fruit machine)
  // tables and chairs
  g.fillStyle = '#c8873a'; for (const [x, y] of [[96, 92], [116, 104], [96, 112], [130, 66], [172, 70], [172, 98], [130, 108], [186, 84], [100, 132], [124, 140], [148, 130], [170, 140]]) { g.beginPath(); g.arc(x, y, 2.4, 0, TAU); g.fill();
    g.save(); g.fillStyle = '#4a2a1a'; for (let a = 0; a < 4; a++) g.fillRect(x + Math.cos(a * PI / 2) * 4.2 - 1, y + Math.sin(a * PI / 2) * 4.2 - 1, 2, 2); g.restore(); }
  // THE BAR: the honey-oak counter angling down the right, the back bar behind, the stools along it
  g.fillStyle = '#4a2a18'; g.beginPath(); g.moveTo(212, 58); g.lineTo(226, 58); g.lineTo(226, 120); g.lineTo(220, 120); g.closePath(); g.fill();
  g.strokeStyle = '#c8873a'; g.lineWidth = 5; g.lineCap = 'round'; g.beginPath(); g.moveTo(...PLAN.bar[0]); g.lineTo(...PLAN.bar[1]); g.stroke(); g.lineCap = 'butt';
  g.fillStyle = '#7a1a2a'; for (let k = 0.06; k < 1; k += 0.13) { const x = 200 + 12 * k - 6, y = 62 + 54 * k; g.beginPath(); g.arc(x, y, 1.4, 0, TAU); g.fill(); }
  // walls and doorways
  g.strokeStyle = '#1e1414'; g.lineWidth = 2.4; g.strokeRect(30, 34, 232, 116); g.lineWidth = 1.3;
  for (const [a, b, c, d] of [[30, 54, 114, 54], [130, 54, 160, 54], [80, 54, 80, 118], [196, 34, 196, 46], [226, 34, 226, 84], [84, 120, 140, 120], [154, 120, 262, 120], [188, 120, 188, 150]]) { g.beginPath(); g.moveTo(a, b); g.lineTo(c, d); g.stroke(); }
  g.fillStyle = '#7a2a34'; g.fillRect(141, 148.5, 11, 3);      // (the passage out to the garden)
  // the beer garden: the patio, its picnic benches, the octagon bar, the deck and the river
  g.fillStyle = '#b8a890'; g.fillRect(56, 152, 178, 32); g.strokeStyle = 'rgba(0,0,0,0.08)'; g.lineWidth = 0.5; for (let x = 56; x < 234; x += 3) { g.beginPath(); g.moveTo(x, 152); g.lineTo(x, 184); g.stroke(); }
  g.fillStyle = '#8a5a34'; for (const [x, y] of [[70, 158], [70, 172], [92, 158], [92, 172], [114, 172], [158, 160], [158, 174], [222, 160]]) { g.fillRect(x - 4.5, y - 3.5, 9, 1.4); g.fillRect(x - 4.5, y - 1, 9, 2.4); g.fillRect(x - 4.5, y + 2.2, 9, 1.4); }
  g.fillStyle = '#6a4024'; g.beginPath(); for (let a = 0; a < 8; a++) g.lineTo(PLAN.octo[0] + Math.cos(a * PI / 4 + PI / 8) * 9, PLAN.octo[1] + Math.sin(a * PI / 4 + PI / 8) * 9); g.fill(); g.fillStyle = '#a8742a'; g.beginPath(); g.arc(...PLAN.octo, 5, 0, TAU); g.fill();
  g.fillStyle = '#8a6a44'; g.fillRect(40, 186, 224, 10); g.strokeStyle = 'rgba(0,0,0,0.18)'; for (let x = 40; x < 264; x += 3) { g.beginPath(); g.moveTo(x, 186); g.lineTo(x, 196); g.stroke(); }
  for (const x of [70, 120, 170, 220]) { g.fillStyle = '#e8e0d0'; g.beginPath(); g.arc(x, 190, 4, 0, TAU); g.fill(); }      // (the parasols)
  g.fillStyle = '#3a8a7a'; g.fillRect(V.x0, 197, V.w, V.y1 - 197); g.strokeStyle = 'rgba(255,255,255,0.18)'; for (let y = 201; y < V.y1; y += 6) { g.beginPath(); g.moveTo(V.x0, y); g.lineTo(V.x1, y); g.stroke(); }
  g.fillStyle = '#3a6a2a'; g.fillRect(262, 34, V.x1 - 262, 4); g.fillRect(262, 34, 4, 166); g.fillRect(V.x0, 34, 30 - V.x0, 4);      // (hedges)
  // the rooms' names, as on a plan
  g.fillStyle = 'rgba(255,243,214,0.85)'; g.font = `900 7px ${F}`; g.textAlign = 'center'; g.textBaseline = 'middle';
  for (const [s, x, y] of [['CAR PARK', 150, 4], ['KITCHEN', 56, 100], ['TOILETS', 72, 44], ['KEGS', 244, 76], ['CONSERVATORY', 112, 146], ['SLOTS', 226, 140], ['BEER GARDEN', 110, 166], ['RIVER', 160, 205]]) g.fillText(s, x, y);
  if (night) { g.fillStyle = 'rgba(8,10,40,0.55)'; g.fillRect(V.x0, V.y0, V.w, V.h); }
}
// the lounge, wide, in perspective: back wall, windows, pictures, the bar along the right, the carpet running away to hz
function loungeWide(g, V, o = {}) {
  const fy = o.fy || 112, vx = 160, vy = o.hz ?? 60;
  const wall = g.createLinearGradient(0, V.y0, 0, fy); wall.addColorStop(0, o.dark ? '#1a1430' : '#6a2230'); wall.addColorStop(1, o.dark ? '#2a1c2a' : '#7a2a30'); g.fillStyle = wall; g.fillRect(V.x0, V.y0, V.w, fy - V.y0);
  g.fillStyle = o.dark ? 'rgba(255,255,255,0.03)' : 'rgba(255,220,160,0.07)'; for (let x = Math.floor(V.x0 / 12) * 12; x < V.x1; x += 12) g.fillRect(x, V.y0, 5, fy - V.y0);
  g.fillStyle = o.dark ? '#24161a' : '#4a2814'; g.fillRect(V.x0, fy - 22, V.w, 22); g.fillStyle = o.dark ? '#3a2416' : '#7a4a22'; g.fillRect(V.x0, fy - 24, V.w, 3);
  g.fillStyle = '#e8e0cc'; g.fillRect(V.x0, V.y0, V.w, Math.max(0, 8 - V.y0)); g.fillStyle = '#3a2214'; for (let x = Math.floor(V.x0 / 60) * 60; x < V.x1; x += 60) g.fillRect(x, V.y0, 5, 10 - V.y0);      // (the cream bulkhead, the beams)
  for (const x of [40, 120]) { g.fillStyle = '#f2efe6'; g.fillRect(x - 2, 34, 34, 34); g.fillStyle = o.dark ? '#141a30' : '#9ec8e8'; g.fillRect(x, 36, 30, 30); g.fillStyle = 'rgba(255,255,255,0.5)'; g.fillRect(x + 14, 36, 2, 30); g.fillRect(x, 50, 30, 2);
    g.fillStyle = '#6a1a24'; g.fillRect(x - 8, 30, 9, 42); g.fillRect(x + 29, 30, 9, 42); }      // (windows onto the street, the curtains)
  frame(g, 88, 40, 14, 18, '#3a5a3a'); frame(g, 168, 38, 18, 14, '#2a3a6a');
  g.fillStyle = '#b5652a'; g.fillRect(196, 26, 16, fy - 26); g.fillStyle = 'rgba(0,0,0,0.18)'; for (let y = 30; y < fy; y += 5) g.fillRect(196 + (y % 10 ? 0 : 8), y, 8, 0.6);      // (the brick pillar)
  g.fillStyle = '#2a2240'; rr(g, 199, fy - 34, 10, 22, 2); g.fill(); g.fillStyle = '#ffd54f'; g.fillRect(201, fy - 31, 6, 5);      // (its fruit machine)
  // the carpet, in perspective
  const fl = g.createLinearGradient(0, fy, 0, V.y1); fl.addColorStop(0, o.dark ? '#2a1218' : '#5a1a24'); fl.addColorStop(1, o.dark ? '#140810' : '#3a0e16'); g.fillStyle = fl; g.fillRect(V.x0, fy, V.w, V.y1 - fy);
  g.strokeStyle = 'rgba(0,0,0,0.18)'; g.lineWidth = 0.8; for (let x = -400; x <= 720; x += 34) { g.beginPath(); g.moveTo(vx + (x - vx) * (fy - vy) / (V.y1 + 300 - vy), fy); g.lineTo(x, V.y1 + 300); g.stroke(); }
  for (let k = 0; k < 9; k++) { const y = fy + (V.y1 - fy) * (k / 8) ** 1.7; g.beginPath(); g.moveTo(V.x0, y); g.lineTo(V.x1, y); g.stroke(); }
  // the bar down the right, coming towards us: the back bar's bottles, the counter, its brass rail
  if (o.bar !== false) {
    g.fillStyle = '#3a2214'; g.beginPath(); g.moveTo(238, 20); g.lineTo(V.x1, -10); g.lineTo(V.x1, 150); g.lineTo(238, fy - 4); g.fill();
    const bc = ['#2e7d32', '#c62828', '#f9a825', '#6a1b9a', '#1565c0', '#d4af37'];
    for (let r = 0; r < 3; r++) for (let i = 0; i < 9; i++) { const x = 242 + i * 10, y = 38 + r * 18 - i * 1.6; g.fillStyle = bc[(i + r) % 6]; rr(g, x, y - 9 - i * 0.25, 4 + i * 0.25, 9 + i * 0.25, 1.5); g.fill(); }
    g.fillStyle = '#6b3a1a'; g.beginPath(); g.moveTo(228, fy - 18); g.lineTo(V.x1 + 10, fy + 30); g.lineTo(V.x1 + 10, 200); g.lineTo(228, fy + 6); g.fill();
    g.fillStyle = '#a8662e'; g.beginPath(); g.moveTo(226, fy - 20); g.lineTo(V.x1 + 10, fy + 26); g.lineTo(V.x1 + 10, fy + 34); g.lineTo(226, fy - 16); g.fill();
    g.strokeStyle = '#d4af37'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(228, fy + 2); g.lineTo(V.x1 + 10, fy + 76); g.stroke();
  }
}
// a round pub table in perspective (its top's front edge at y, w wide), chairs either side
function ptable(g, x, y, w, food) {
  const k = w / 30; g.fillStyle = '#3a2214'; g.fillRect(x - 1.5 * k, y, 3 * k, 22 * k); g.fillRect(x - 8 * k, y + 21 * k, 16 * k, 2 * k);
  g.fillStyle = '#8a5428'; g.beginPath(); g.ellipse(x, y - 2 * k, w / 2, w * 0.13, 0, 0, TAU); g.fill(); g.fillStyle = '#a8682e'; g.beginPath(); g.ellipse(x, y - 3 * k, w / 2, w * 0.12, 0, 0, TAU); g.fill();
  if (food) { plate(g, x - 6 * k, y - 4 * k, 9 * k); pint(g, x + 7 * k, y - 3 * k, 8 * k); }
}
function chair(g, x, y, h, dir = 1) {      // a wheelback chair side on, legs on y, h tall (back)
  g.strokeStyle = '#5a3418'; g.lineWidth = h * 0.06; g.beginPath(); g.moveTo(x, y); g.lineTo(x, y - h * 0.5); g.lineTo(x + dir * h * 0.42, y - h * 0.5); g.lineTo(x + dir * h * 0.42, y); g.moveTo(x, y - h * 0.5); g.lineTo(x - dir * h * 0.05, y - h); g.stroke();
}
function stool(g, x, y, h, col = '#7a1a2a') {      // a bar stool, feet on y, h tall (seat height)
  g.strokeStyle = '#3a2214'; g.lineWidth = h * 0.07; g.beginPath(); g.moveTo(x - h * 0.2, y); g.lineTo(x - h * 0.1, y - h); g.moveTo(x + h * 0.2, y); g.lineTo(x + h * 0.1, y - h); g.moveTo(x - h * 0.16, y - h * 0.35); g.lineTo(x + h * 0.16, y - h * 0.35); g.stroke();
  g.fillStyle = col; g.beginPath(); g.ellipse(x, y - h, h * 0.24, h * 0.07, 0, 0, TAU); g.fill(); g.fillStyle = shade(col, 0.7); g.fillRect(x - h * 0.24, y - h, h * 0.48, h * 0.06);
}
function card(g, txt, sub, x, y, col = '#c62828', k = 1) {      // an attack card / banner, as the game shows them
  g.save(); g.translate(x, y); g.scale(k, k); g.font = `900 13px ${F}`; const w = Math.max(g.measureText(txt).width + 20, 90);
  rr(g, -w / 2, -16, w, sub ? 32 : 24, 6); g.fillStyle = col; g.fill(); g.strokeStyle = PAPER; g.lineWidth = 2; g.stroke();
  g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, 0, -4); if (sub) { g.font = `800 8px ${F}`; g.fillStyle = '#ffe0d0'; g.fillText(sub, 0, 9); } g.restore();
}
// (for the films: the Oysterfleet from the car park, the beer garden at dusk, Lidl, Lewis's garden, La Grande Portion)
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
function tarmac(g, V, y0, hz, bays) {      // the car park's tarmac from y0 to the bottom, bay lines running away to hz
  g.fillStyle = '#55585f'; g.fillRect(V.x0, y0, V.w, V.y1 - y0); g.fillStyle = 'rgba(0,0,0,0.06)'; for (let i = 0; i < 160; i++) g.fillRect(V.x0 + (i * 97) % V.w, y0 + (i * 53) % (V.y1 - y0), 1.5, 1);
  g.strokeStyle = 'rgba(255,255,255,0.7)'; g.lineWidth = 1; for (const x of bays || []) { g.beginPath(); g.moveTo(160 + (x - 160) * (y0 + 4 - hz) / (V.y1 + 30 - hz), y0 + 4); g.lineTo(x, V.y1 + 30); g.stroke(); }
}
function gardenBack(g, V, base, dusk) {      // the back of the pub from the beer garden: weatherboard, white windows, the deck
  const sk = g.createLinearGradient(0, V.y0, 0, base); sk.addColorStop(0, dusk ? '#2a2a6a' : '#6aa8e8'); sk.addColorStop(1, dusk ? '#e8906a' : '#cfe8ff'); g.fillStyle = sk; g.fillRect(V.x0, V.y0, V.w, base - V.y0);
  g.fillStyle = '#c0703a'; g.beginPath(); g.moveTo(V.x0, 30); g.lineTo(120, 12); g.lineTo(220, 12); g.lineTo(V.x1, 30); g.lineTo(V.x1, 36); g.lineTo(V.x0, 36); g.fill();
  g.fillStyle = '#1e1e22'; g.fillRect(V.x0, 34, V.w, base - 34); g.fillStyle = 'rgba(255,255,255,0.05)'; for (let y = 36; y < base; y += 3.5) g.fillRect(V.x0, y, V.w, 0.6);
  for (const x of [28, 82, 196, 250]) { g.fillStyle = '#f2efe6'; g.fillRect(x - 1, 46, 22, 20); g.fillStyle = dusk ? '#ffd890' : '#2a3446'; g.fillRect(x + 1, 48, 18, 16); g.fillStyle = '#f2efe6'; g.fillRect(x + 9, 48, 1.5, 16); }
  g.fillStyle = '#2a1a14'; g.fillRect(134, base - 34, 26, 34); g.fillStyle = dusk ? '#ffd890' : '#5a6a7a'; g.fillRect(137, base - 31, 20, 14);      // (the door out of the passage)
  bulbs(g, V.x0, V.x1, 40, 10, 0);
}
function lidlInside(g, V, fy) {      // Lidl from the cross aisle: the high shelves, prices in blue and yellow, the white floor
  g.fillStyle = '#eef0f2'; g.fillRect(V.x0, V.y0, V.w, fy - V.y0); g.fillStyle = '#d8dce2'; for (let x = Math.floor(V.x0 / 40) * 40; x < V.x1; x += 40) g.fillRect(x, V.y0, 20, 10 - V.y0);
  g.fillStyle = '#fff8d8'; for (let x = Math.floor(V.x0 / 60) * 60 + 10; x < V.x1; x += 60) g.fillRect(x, V.y0 + 2, 40, 3);      // (the strip lights)
  const pc = ['#e53935', '#fdd835', '#1e88e5', '#43a047', '#fb8c00', '#8e24aa', '#f5f5f5', '#6d4c41'];
  for (let r = 0; r < 4; r++) { const y = 36 + r * 22; g.fillStyle = '#b8bec6'; g.fillRect(V.x0, y + 16, V.w, 3); for (let x = Math.floor(V.x0 / 9) * 9, i = 0; x < V.x1; x += 9, i++) { g.fillStyle = pc[Math.abs(i * 7 + r * 3) % 8]; rr(g, x + 1, y + 2 + (i % 3), 7, 14 - (i % 3), 1.5); g.fill(); }
    g.fillStyle = '#0050aa'; for (let x = Math.floor(V.x0 / 45) * 45 + 8; x < V.x1; x += 45) { g.fillRect(x, y + 17, 12, 5); g.fillStyle = '#ffe000'; g.fillRect(x + 1, y + 18, 10, 3); g.fillStyle = '#0050aa'; } }
  const fl = g.createLinearGradient(0, fy, 0, V.y1); fl.addColorStop(0, '#d8dadc'); fl.addColorStop(1, '#f2f3f4'); g.fillStyle = fl; g.fillRect(V.x0, fy, V.w, V.y1 - fy);
  g.strokeStyle = 'rgba(0,0,0,0.06)'; for (let y = fy + 6; y < V.y1; y += 8 + (y - fy) * 0.2) { g.beginPath(); g.moveTo(V.x0, y); g.lineTo(V.x1, y); g.stroke(); }
}
function lewisGarden(g, V, base) {      // Lewis's back garden: sky, the fence, the brick back of the house and its patio doors, the lawn
  const sk = g.createLinearGradient(0, V.y0, 0, base); sk.addColorStop(0, '#4a90e2'); sk.addColorStop(1, '#cfe8ff'); g.fillStyle = sk; g.fillRect(V.x0, V.y0, V.w, base - V.y0);
  cloud(g, 60, 22, 18); cloud(g, 232, 14, 14);
  g.fillStyle = '#8a5a34'; g.fillRect(V.x0, base - 30, V.w, 30); g.fillStyle = 'rgba(0,0,0,0.15)'; for (let x = Math.floor(V.x0 / 9) * 9; x < V.x1; x += 9) g.fillRect(x, base - 30, 1, 30);
  g.fillStyle = '#b0563a'; g.fillRect(V.x0, 20, 104 - V.x0, base - 20); g.fillStyle = 'rgba(0,0,0,0.1)'; for (let y = 22; y < base; y += 3) for (let x = Math.floor(V.x0 / 7) * 7 + (y % 6 ? 0 : 3); x < 104; x += 7) g.fillRect(x, y, 6, 0.5);
  g.fillStyle = '#4a4a50'; g.beginPath(); g.moveTo(V.x0, 22); g.lineTo(110, 22); g.lineTo(104, 12); g.lineTo(V.x0, 12); g.fill();
  g.fillStyle = '#f2efe6'; g.fillRect(34, base - 44, 44, 44); g.fillStyle = '#9ec8e8'; g.fillRect(37, base - 41, 18, 41); g.fillRect(57, base - 41, 18, 41);      // (the patio doors)
  g.fillStyle = '#9a9a9a'; g.fillRect(250, base - 42, 70, 42); g.fillStyle = '#6a6a6a'; g.fillRect(256, base - 36, 32, 36); g.fillStyle = '#4a4a50'; g.fillRect(246, base - 46, 78, 5);      // (the garage)
  g.fillStyle = '#c8c0b0'; g.fillRect(V.x0, base, 140 - V.x0, 16); g.strokeStyle = 'rgba(0,0,0,0.15)'; for (let x = Math.floor(V.x0 / 18) * 18; x < 140; x += 18) { g.beginPath(); g.moveTo(x, base); g.lineTo(x - 4, base + 16); g.stroke(); }
  const gr = g.createLinearGradient(0, base, 0, V.y1); gr.addColorStop(0, '#6ab04c'); gr.addColorStop(1, '#4a8a34'); g.fillStyle = gr; g.fillRect(140, base, V.x1 - 140, V.y1 - base); g.fillRect(V.x0, base + 16, 140 - V.x0, V.y1 - base - 16);
  g.fillStyle = 'rgba(255,255,255,0.08)'; for (let x = Math.floor(V.x0 / 30) * 30; x < V.x1; x += 30) g.fillRect(x, base + 16, 15, V.y1 - base);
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

const FILMS = {
  // ---------------- THE WHOLE SQUAD: the lounge wide (who's where), the eating close-up, then an attack coming at you
  everyone: [
    { n: 'THE OYSTERFLEET', say: 'You eat. The lads take turns to attack.', d: 4.4, sc: { gy: 190, ppm: 30, hz: 60 }, cam: (u) => ({ x: -10 + u * 4, z: 1 }),
      bg: (g, V) => loungeWide(g, V, { fy: 112 }),
      draw(g, V, lt) {
        ptable(g, 84, 128, 22, 1); ptable(g, 250, 124, 20, 1);
        F_(g, LOOK.harry, 70, 132, { la: 0.3, ra: 0.3 + sn(lt, 2, 0.15), bob: sn(lt, 2, 0.5), mouth: 'smile', look: 1 }); F_(g, LOOK.dylan, 98, 131, { la: 0.25, ra: 1.0 + sn(lt, 3, 0.3), re: -1.2, bob: sn(lt, 2.3, 0.5), mouth: 'open', look: -1 });
        F_(g, LOOK.connor, 262, 128, { back: 0, la: 0.3, ra: 0.4, bob: sn(lt, 1.7, 0.5), look: -1, mouth: 'flat' });
        // Ronnie at his table in the middle, the food piled up
        const rh = F_(g, LOOK.ronnie, 160, 156, { la: 0.55, le: -0.9, ra: 0.35, re: -2.4 + sn(lt, 9, 0.25), mouth: Math.sin(lt * 9) > 0 ? 'open' : 'smile' });
        burger(g, rh.r[0] + 1, rh.r[1] - 2, 12, -0.25); ptable(g, 160, 162, 46, 0); plate(g, 150, 158, 14); burger(g, 150, 155, 9); chips(g, 168, 159, 10); pint(g, 178, 160, 9);
        // Noah's turn: walking over from the bar
        const u = seg(lt, 0.3, 4.2), nx = 272 - u * 66, ny = 142 + u * 22; S_(g, LOOK.noah, nx, ny, { dir: -1, w: lt * 7, mouth: 'grin', brows: 1 });
        note(g, 'YOU: EAT IT ALL', 104, 172, 146, 150); note(g, 'NEXT UP: NOAH', 262, 92, nx + 2, ny - sz(LOOK.noah, ny) - 2);
        const n = 5 - Math.floor(lt); pill(g, `NEXT ATTACK 0:0${Math.max(1, n)}`, 160, 16, 11);
      } },
    { n: 'YOUR TABLE', say: 'Eat as much as you can, as fast as you can.', d: 4.4, raw: (g, W, H, st) => OLD.everyone(g, W, H, st), sc: { gy: 194, ppm: 50, hz: -2.3 } },
    { n: 'INCOMING', say: 'See it coming. Survive it. Keep eating.', d: 4.2, sc: { gy: 178, ppm: 40, hz: 80 },
      bg: (g, V) => loungeWide(g, V, { fy: 112, hz: 80 }),
      draw(g, V, lt) {
        ptable(g, 250, 124, 20, 1); F_(g, LOOK.lewis, 236, 128, { la: 2.6, ra: 2.6 + sn(lt, 6, 0.2), mouth: 'open', look: -1 }); F_(g, LOOK.aidan, 266, 127, { la: 0.3, ra: 2.2, re: -0.6, mouth: 'grin', look: -1, bob: sn(lt, 5, 1) });
        // Noah charging straight at you
        const u = seg(lt, 0.2, 3.4), ny = 118 + u * 62, nx = 196 - u * 30, run = lt * 10;
        F_(g, LOOK.noah, nx, ny, { la: 0.5 + Math.sin(run) * 0.6, ra: 0.5 - Math.sin(run) * 0.6, lift: [Math.max(0, Math.sin(run)) * 6 * u, Math.max(0, -Math.sin(run)) * 6 * u], mouth: 'roar', brows: 1, bob: -Math.abs(Math.sin(run)) * 2 });
        // over Ronnie's shoulder: his back, his plate
        ptable(g, 112, 186, 120, 0); plate(g, 104, 180, 44); burger(g, 104, 172, 28); chips(g, 140, 183, 26);
        F_(g, LOOK.ronnie, 34, 300, { back: 1, la: 0.5, ra: 1.0 + sn(lt, 8, 0.15), bob: sn(lt, 8, 1) });
        card(g, 'NOAH: TACKLE!', 'GET READY', 196, 26 + (1 - seg(lt, 0, 0.4)) * -50, '#c62828');
        if (lt > 3.2) shout(g, 'BRACE!', 220, 80, 18, '#ffd400', 0.08);
      } },
  ],

  // ---------------- RUN THE PUB: the plan (the bar, the tables, the conservatory), behind the bar, the floor, a fight
  runpub: [
    { n: 'THE OYSTERFLEET', say: 'Serve at the bar. Keep the floor in order.', d: 4.6, cam: (u) => ({ x: u * 2.5, y: u * 1.5, z: 1 + u * 0.025 }),
      bg: (g, V) => pubPlan(g, V),
      draw(g, V, lt, st) {
        const busy = st.v === 'runpub1' ? 1 : st.v === 'runpub3' ? 3 : 2;
        // staff behind the bar
        [[218, 66, '#b57bff', '#0d0b0b'], [218, 84, '#8ab4e0', '#1a1410'], [219, 104, '#7a1f3d', '#111']].forEach(([x, y, c, h], i) => topP(g, x, y + sn(lt, 1.5 + i, 4), c, h, PI, '#ffd400'));
        // punters coming in the entrance to the bar, and back to their tables
        const cols = ['#2e7d32', '#1565c0', '#ef6c00', '#00838f', '#6a1b9a', '#c62828', '#795548', '#f9a825'];
        for (let i = 0; i < busy * 3; i++) { const p = along([[180, 46], [190, 62], [198, 70 + (i % 4) * 11], [196, 72 + (i % 4) * 11], [130, 66 + (i % 3) * 20], [180, 46]], lt * 0.09 + i / (busy * 3)); topP(g, p[0], p[1], cols[i % 8], i % 2 ? '#c8a050' : '#2a1a0a', p[2] + PI / 2); }
        for (const [x, y] of [[96, 92], [116, 104], [130, 108], [172, 98], [100, 132]].slice(0, busy + 2)) { topP(g, x - 4, y, '#455a64', '#bdbdbd', 0); topP(g, x + 4, y, '#8d6e63', '#3a2618', PI); }
        // a scrap in the conservatory
        const j = sn(lt, 14, 1.2); topP(g, 150 + j, 136, '#c62828', '#111', 0.3); topP(g, 157 - j, 135, '#1565c0', '#c8a050', PI + 0.3);
        if (Math.sin(lt * 6) > 0) shout(g, '!', 154, 128, 10, '#ff5a3d');
        note(g, 'THE BAR: SERVE', 268, 52, 212, 74); note(g, 'TABLES', 60, 74, 92, 92); note(g, 'FIGHTS!', 116, 112, 148, 132);
      } },
    { n: 'BEHIND THE BAR', say: 'Pull the right drink. Hand it over. Get tips.', d: 4.4, raw: (g, W, H, st) => OLD.runpub(g, W, H, st), sc: { gy: 150, ppm: 52, hz: -166.5 } },
    { n: 'THE TABLES', say: 'Lewis runs the food. Watch out for the kids.', d: 4.2, sc: { gy: 190, ppm: 34, hz: 60 }, cam: (u) => ({ x: 8 - u * 4 }),
      bg: (g, V) => loungeWide(g, V, { fy: 108, bar: false }),
      draw(g, V, lt, st) {
        const busy = st.v === 'runpub1' ? 1 : st.v === 'runpub3' ? 3 : 2;
        // a family having their tea; two old boys with their pints
        ptable(g, 74, 136, 30, 1); F_(g, punter('#455a64', '#bdbdbd', SKN.light, { ht: 1.72 }), 56, 140, { la: 0.3, ra: 1.1, re: -1.6 + sn(lt, 2, 0.3), mouth: 'open', look: 1 }); F_(g, punter('#795548', '#d0d0d0', SKN.fair, { ht: 1.7 }), 92, 140, { la: 1.0, le: -1.6, ra: 0.3, mouth: 'smile', look: -1, bob: sn(lt, 3, 0.6) });
        if (busy >= 2) { ptable(g, 238, 132, 28, 1); F_(g, punter('#c2185b', '#5a3a1e', SKN.warm, { ht: 1.65, hs: 'long' }), 224, 136, { la: 0.3, ra: 0.9, re: -1.4 + sn(lt, 2.5, 0.3), look: 1, mouth: 'smile', bob: sn(lt, 1.8, 0.5) }); F_(g, punter('#2e7d32', '#3a2618', SKN.light), 256, 136, { la: 0.3, ra: 0.3, look: -1, mouth: 'open', bob: sn(lt, 2, 0.5) }); }
        // Lewis on the restaurant, plates up his arm, across the floor
        const lk = pace(lt + 1, 110, 210, 24, sz(LOOK.lewis, 152)); const lp = S_(g, LOOK.lewis, lk.x, 152, { dir: lk.dir, w: lk.w, arms: 'carry' }); for (let i = 0; i < 3; i++) plate(g, lp.n[0], lp.n[1] - 3 - i * 2.2, 13);
        // a kid running riot, round the tables, a pint going over
        const kx = 40 + fr(lt * 0.22) * 260, ky = 178; S_(g, punter('#ffeb3b', '#c8a050', SKN.light, { bot: '#1565c0', shorts: 1, ht: 1.15 }), kx, ky, { dir: 1, run: 1, w: lt * 13, mouth: 'grin', arms: [[2.6, 0.2], [2.4, 0.3]] });
        ptable(g, 160, 182, 40, 1);
        note(g, 'LEWIS: THE FOOD', 160, 62, lp.head[0], lp.head[1] - 8); note(g, 'A KID ON THE LOOSE', 250, 168, kx + 8, ky - 30);
      } },
    { n: 'THE CONSERVATORY', say: "It's kicked off. Get in there and break it up.", d: 4.2, sc: { gy: 186, ppm: 36, hz: 58 },
      bg(g, V) {      // under the glass roof: white frames, the beer garden through the glass, booths along the wall
        g.fillStyle = '#9ec8e8'; g.fillRect(V.x0, V.y0, V.w, 120 - V.y0); g.fillStyle = '#6ab04c'; g.fillRect(V.x0, 84, V.w, 36); g.fillStyle = '#3a6a2a'; for (let x = Math.floor(V.x0 / 30) * 30; x < V.x1; x += 30) { g.beginPath(); g.arc(x + 15, 84, 14, PI, TAU); g.fill(); }
        g.fillStyle = '#8a5a34'; for (const x of [60, 220]) { g.fillRect(x - 12, 100, 24, 2); g.fillRect(x - 10, 102, 2, 8); g.fillRect(x + 8, 102, 2, 8); }
        g.strokeStyle = '#f4f4f0'; g.lineWidth = 4; for (let x = Math.floor(V.x0 / 44) * 44; x < V.x1; x += 44) { g.beginPath(); g.moveTo(x, V.y0); g.lineTo(x, 120); g.stroke(); }
        g.lineWidth = 3; g.beginPath(); g.moveTo(V.x0, 30); g.lineTo(V.x1, 30); g.moveTo(V.x0, 70); g.lineTo(V.x1, 70); g.stroke();
        g.fillStyle = 'rgba(255,255,255,0.18)'; for (let x = Math.floor(V.x0 / 44) * 44 + 8; x < V.x1; x += 44) { g.beginPath(); g.moveTo(x, 34); g.lineTo(x + 10, 34); g.lineTo(x + 2, 66); g.lineTo(x - 8, 66); g.fill(); }
        g.fillStyle = '#e8e0cc'; g.fillRect(V.x0, 112, V.w, 10); g.fillStyle = '#d8b48a'; g.fillRect(V.x0, 122, V.w, V.y1 - 122);
        g.strokeStyle = 'rgba(0,0,0,0.1)'; for (let x = -300; x < 640; x += 26) { g.beginPath(); g.moveTo(160 + (x - 160) * 0.3, 122); g.lineTo(x, V.y1 + 60); g.stroke(); }
        g.fillStyle = '#5a1e26'; rr(g, V.x0, 104, 70 - V.x0, 30, 4); g.fill(); rr(g, 250, 104, V.x1 - 250, 30, 4); g.fill();
      },
      draw(g, V, lt) {
        ptable(g, 46, 138, 26, 1); ptable(g, 276, 140, 26, 1);
        // two punters squaring up, then swinging
        const sw = seg(lt, 1, 1.4) * (lt < 3 ? 1 : 0), a = Math.sin(lt * 9) * sw;
        S_(g, punter('#c62828', '#111', SKN.tan, { ht: 1.82 }), 150 + a * 3, 160, { dir: 1, arms: [[1.3 + a * 0.9, 0.2], [0.8, 1.2]], mouth: 'open', brows: 1, lean: 0.08 });
        S_(g, punter('#1565c0', '#c8a050', SKN.light, { ht: 1.76 }), 178 - a * 3, 160, { dir: -1, arms: [[1.3 - a * 0.9, 0.2], [0.8, 1.2]], mouth: 'roar', brows: 1, lean: 0.08 });
        for (let i = 0; i < 4; i++) puff(g, 164 + sn(lt, 7 + i, 10), 128 + sn(lt, 5 + i, 6), 5, 0.5 * sw, '255,255,255');
        if (sw > 0.3) shout(g, 'OI OI!', 164, 70, 15, '#ff5a3d');
        // Ronnie and Connor running in to sort it
        const u = seg(lt, 0.2, 3.2); S_(g, LOOK.ronnie, 40 + u * 76, 176, { dir: 1, run: 1, w: lt * 11, mouth: 'open', brows: 1 }); S_(g, LOOK.connor, 290 - u * 76, 178, { dir: -1, run: 1, w: lt * 11 + 1, mouth: 'flat', brows: 1 });
        if (lt > 3.2) { shout(g, 'BROKEN UP!', 164, 92, 14, '#7ad06a', 0.04); }
        note(g, 'GLASS ROOF, GARDEN OUTSIDE', 92, 18);
      } },
  ],

  // ---------------- IMPOSTER: the pub's plan with everyone's jobs, the kill and the body, the meeting and the vote
  imposter: [
    { n: 'JOBS ROUND THE PUB', say: 'Do your jobs: every one fills the task bar.', d: 4.6, cam: (u) => ({ x: -10 + u * 6, z: 1.02 }),
      bg: (g, V) => pubPlan(g, V, 1),
      draw(g, V, lt, st) {
        const jobs = [[PLAN.loos[0], PLAN.loos[1], 'UNBLOCK THE LOO'], [PLAN.kitchen[0], PLAN.kitchen[1], 'FUSE BOX'], [206, 92, 'POUR A GUINNESS'], [PLAN.keg[0], PLAN.keg[1], 'CHANGE THE BARREL'], [PLAN.gamb[0], PLAN.gamb[1] - 4, 'FIX THE SLOTS']];
        jobs.forEach(([x, y], i) => { g.fillStyle = `rgba(255,212,0,${0.25 + 0.2 * Math.sin(lt * 4 + i)})`; g.beginPath(); g.arc(x, y, 6, 0, TAU); g.fill(); g.fillStyle = '#ffd400'; g.font = `900 9px ${F}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('!', x, y); });
        const cols = [['#d32f2f', '#5a3a22'], ['#1d2b5a', '#1a1210'], ['#ffd600', '#6b4423'], ['#5b5a3a', '#111'], ['#a0101e', '#3a2618'], ['#14182a', '#3a2618']];
        const routes = [[[96, 100], [70, 50], [56, 86], [96, 100]], [[150, 100], [206, 92], [244, 66], [226, 128], [150, 100]], [[120, 130], [146, 140], [226, 132], [120, 130]], [[100, 90], [56, 86], [100, 116], [100, 90]], [[170, 80], [206, 96], [176, 112], [170, 80]]];
        routes.forEach((r, i) => { const p = along(r, lt * 0.06 + i * 0.21); topP(g, p[0], p[1], cols[i][0], cols[i][1], p[2] + PI / 2, '#7ad06a'); });
        // the imposter, a step behind one of them
        const p = along(routes[1], lt * 0.06 + 0.21 - 0.05); topP(g, p[0], p[1], '#c62828', '#5a3a22', p[2] + PI / 2, '#ff4040');
        const k = fr(lt * 0.05 + 0.2); g.save(); rr(g, 92, -6, 136, 12, 6); g.fillStyle = 'rgba(0,0,0,0.6)'; g.fill(); rr(g, 94, -4, 132 * (0.3 + k * 0.6), 8, 4); g.fillStyle = '#39ff14'; g.fill(); g.restore();
        g.fillStyle = PAPER; g.font = `900 7px ${F}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('TASK BAR', 160, 0.5);
        note(g, 'JOBS', 30, 70, 50, 82, { size: 8 }); note(g, 'THE IMPOSTER', 268, 98, p[0] + 3, p[1] + 2, { bg: '#ffd0d0' });
      } },
    { n: 'THE KILL', say: 'One of you is the imposter. Found a body? REPORT.', d: 4.6, raw: (g, W, H, st) => OLD.imposter(g, W, H, st), sc: { gy: 192, ppm: 48 } },
    { n: 'THE VOTE', say: 'Everyone to the bell. Talk, vote, throw one out.', d: 4.8, sc: { gy: 176, ppm: 36, hz: 62 },
      bg: (g, V) => loungeWide(g, V, { fy: 110, dark: 1 }),
      draw(g, V, lt) {
        // the LAST ORDERS bell, ringing
        g.fillStyle = '#d4af37'; g.save(); g.translate(160, 22); g.rotate(sn(lt, 9, 0.3) * (lt < 1.2 ? 1 : 0.15)); g.beginPath(); g.moveTo(-9, 18); g.quadraticCurveTo(-8, 3, 0, 3); g.quadraticCurveTo(8, 3, 9, 18); g.closePath(); g.fill(); g.fillStyle = '#8a6a1a'; g.beginPath(); g.arc(0, 19, 2.4, 0, TAU); g.fill(); g.restore();
        if (lt < 1.2) shout(g, 'MEETING!', 160, 52, 15, '#ffd400');
        const ring = [[LOOK.harry, 62, 150], [LOOK.dylan, 104, 140], [LOOK.oliver, 146, 136], [LOOK.aidan, 188, 136], [LOOK.alfie, 230, 140], [LOOK.chloe, 272, 150]];
        const votes = [0, 0, 0, 0, 3, 0], vu = seg(lt, 1.4, 3.2), out = lt > 3.4;
        ring.forEach(([L, x, y], i) => { if (i === 4 && out) return; const turn = x < 160 ? 0.6 : -0.6;
          const hd = F_(g, L, x, y, { la: 0.3, ra: i % 2 ? 2.2 + sn(lt, 6, 0.3) : 0.35, re: i % 2 ? -0.4 : 0, look: turn, mouth: Math.sin(lt * 5 + i) > 0.3 ? 'open' : 'flat', bob: sn(lt, 2 + i * 0.3, 0.6), brows: i === 4 ? -1 : 0 });
          const n = Math.floor(votes[i] * vu); g.strokeStyle = PAPER; g.lineWidth = 1.6; for (let k = 0; k < n; k++) { g.beginPath(); g.moveTo(x - 6 + k * 4, hd.head[1] - 22); g.lineTo(x - 7 + k * 4, hd.head[1] - 14); g.stroke(); } });
        if (out) { const u = seg(lt, 3.4, 4.3); S_(g, LOOK.alfie, 230 + u * 80, 140, { dir: 1, w: lt * 8, mouth: 'sad', arms: [[2.4, 0.2], [2.3, 0.2]] }); card(g, 'ALFIE WAS THE IMPOSTER', null, 160, 82, '#7a1010', 0.78); }
        note(g, '3 VOTES', 270, 92, 236, 104);
      } },
  ],

  // ---------------- PROP HUNT: the beer garden wide (where to hide), the seek, a stool that blinks
  prophunt: [
    { n: 'THE BEER GARDEN', say: 'Hiders: become anything. A stool, a keg, a gnome.', d: 4.6, sc: { gy: 190, ppm: 30, hz: 70 }, cam: (u) => ({ x: -12 + u * 6 }),
      bg(g, V) { gardenBack(g, V, 110, 1);
        g.fillStyle = '#8a6a44'; g.fillRect(V.x0, 110, V.w, 14); g.strokeStyle = 'rgba(0,0,0,0.2)'; for (let x = Math.floor(V.x0 / 5) * 5; x < V.x1; x += 5) { g.beginPath(); g.moveTo(x, 110); g.lineTo(x, 124); g.stroke(); }
        g.fillStyle = '#b8a890'; g.fillRect(V.x0, 124, V.w, V.y1 - 124); g.strokeStyle = 'rgba(0,0,0,0.07)'; for (let y = 128; y < V.y1; y += 5 + (y - 124) * 0.12) { g.beginPath(); g.moveTo(V.x0, y); g.lineTo(V.x1, y); g.stroke(); }
        // the octagon bar on the patio, its shingle roof; picnic benches
        g.fillStyle = '#5a3418'; g.beginPath(); g.moveTo(206, 92); g.lineTo(286, 92); g.lineTo(298, 104); g.lineTo(194, 104); g.fill(); g.fillStyle = '#3a2214'; for (const x of [200, 244, 290]) g.fillRect(x - 1.5, 104, 3, 36);
        g.fillStyle = '#8a5428'; g.fillRect(198, 126, 96, 18); g.fillStyle = '#a8682e'; g.fillRect(196, 124, 100, 4); g.fillStyle = '#c0c4ca'; for (const x of [226, 238]) g.fillRect(x, 114, 2, 10);
        for (const [x, y, w] of [[40, 150, 46], [110, 162, 52]]) { const k = w / 46; g.fillStyle = '#8a5a34'; g.fillRect(x - w / 2, y - 14 * k, w, 3.5 * k); g.fillRect(x - w / 2 - 4, y - 7 * k, w + 8, 2.5 * k); g.fillStyle = '#5a3418'; g.fillRect(x - w / 2 + 3, y - 14 * k, 2.5, 14 * k); g.fillRect(x + w / 2 - 5, y - 14 * k, 2.5, 14 * k); }
      },
      draw(g, V, lt) {
        // the real things: stools at the bar, a keg, a wheelie bin, a gnome
        for (const x of [212, 248, 280]) stool(g, x, 146, 22);
        g.fillStyle = '#9aa0a8'; rr(g, 160, 128, 14, 18, 3); g.fill(); g.fillStyle = '#6a7078'; g.fillRect(160, 132, 14, 1.5); g.fillRect(160, 141, 14, 1.5);
        g.fillStyle = '#2e5a2e'; rr(g, 8, 118, 18, 28, 2); g.fill(); g.fillStyle = '#244a24'; g.fillRect(6, 116, 22, 4);
        g.fillStyle = '#c62828'; g.beginPath(); g.moveTo(76, 168); g.lineTo(80, 156); g.lineTo(84, 168); g.fill(); g.fillStyle = '#f3cdb4'; g.beginPath(); g.arc(80, 169, 2.4, 0, TAU); g.fill(); g.fillStyle = '#eee'; g.beginPath(); g.moveTo(78, 170); g.lineTo(80, 175); g.lineTo(82, 170); g.fill(); g.fillStyle = '#1565c0'; g.fillRect(77.5, 174, 5, 5);
        // Lewis legging it across the patio, then POOF: a bar stool by the bar
        const u = seg(lt, 0.2, 2.4), lx = 70 + u * 160, ly = 150 - u * 4;
        if (lt < 2.6) S_(g, LOOK.lewis, lx, ly, { dir: 1, run: 1, w: lt * 12, mouth: 'grin' });
        else { stool(g, 230, 146, 22); for (let i = 0; i < 5; i++) puff(g, 230 + sn(i, 2, 10), 132 - (lt - 2.6) * 10 + sn(i, 3, 6), 6, Math.max(0, 0.8 - (lt - 2.6) * 0.5)); }
        // Oliver, the seeker, blindfolded at the door, counting
        const oh = F_(g, LOOK.oliver, 148, 112, { la: 2.6, ra: 2.6, le: -2.2, re: -2.2, mouth: 'open', bob: sn(lt, 3, 0.5) }); g.fillStyle = '#111'; g.fillRect(oh.head[0] - oh.hr, oh.head[1] - oh.hr * 0.2, oh.hr * 2, oh.hr * 0.45);
        pill(g, `HIDE 0:${String(Math.max(1, 12 - Math.floor(lt * 2.5))).padStart(2, '0')}`, 160, 14, 11, 'rgba(8,12,40,0.88)');
        note(g, 'THE SEEKER: EYES SHUT', 70, 72, 140, 100);
        if (lt > 2.8) note(g, 'THAT STOOL IS LEWIS', 250, 74, 232, 120);
      } },
    { n: 'THE SEEK', say: 'Seekers: shoot anything that looks off.', d: 4.4, raw: (g, W, H, st) => OLD.prophunt(g, W, H, st), sc: { gy: 154, ppm: 45 } },
    { n: 'LOOK CLOSER', say: "A stool that blinks? Shoot it. The wrong thing costs you.", d: 4.2,
      bg(g, V) { gardenBack(g, V, 84, 1); g.fillStyle = '#b8a890'; g.fillRect(V.x0, 84, V.w, V.y1 - 84);
        g.fillStyle = '#5a3418'; g.fillRect(V.x0, 44, V.w, 6); g.fillStyle = '#8a5428'; g.fillRect(V.x0, 70, V.w, 50); g.fillStyle = '#a8682e'; g.fillRect(V.x0, 66, V.w, 6); g.fillStyle = 'rgba(0,0,0,0.2)'; for (let x = Math.floor(V.x0 / 50) * 50; x < V.x1; x += 50) g.fillRect(x + 4, 76, 40, 40); },
      draw(g, V, lt) {
        // three bar stools at the outdoor bar, close up. The middle one's got eyes
        for (const x of [70, 160, 250]) stool(g, x, 190, 76);
        const blink = Math.sin(lt * 3.1) > 0.92, ey = 122; if (lt < 3) { g.fillStyle = '#fff'; for (const dx of [-7, 7]) { g.beginPath(); g.ellipse(160 + dx, ey, 4, blink ? 0.6 : 4.5, 0, 0, TAU); g.fill(); } if (!blink) { g.fillStyle = '#111'; for (const dx of [-7, 7]) { g.beginPath(); g.arc(160 + dx + sn(lt, 1.3, 1.5), ey + 1, 1.8, 0, TAU); g.fill(); } } }
        // the crosshair, wandering over, settling on it, the shot
        const u = seg(lt, 0.2, 2.2), cx = 70 + u * 90 + sn(lt, 2.3, 4) * (1 - u), cy = 140 - u * 18 + sn(lt, 3.1, 3) * (1 - u);
        g.strokeStyle = '#ff3b3b'; g.lineWidth = 2; g.beginPath(); g.arc(cx, cy, 14, 0, TAU); g.moveTo(cx - 20, cy); g.lineTo(cx - 8, cy); g.moveTo(cx + 8, cy); g.lineTo(cx + 20, cy); g.moveTo(cx, cy - 20); g.lineTo(cx, cy - 8); g.moveTo(cx, cy + 8); g.lineTo(cx, cy + 20); g.stroke();
        if (lt > 2.4 && lt < 3) { g.fillStyle = '#ffd400'; g.beginPath(); g.arc(cx, cy, 10 + (lt - 2.4) * 30, 0, TAU); g.globalAlpha = 0.5; g.fill(); g.globalAlpha = 1; }
        if (lt > 2.5) { shout(g, 'HIT! -25', 160, 88 - (lt - 2.5) * 8, 16, '#ff5a3d'); }
        if (lt > 3) { const hop = Math.abs(Math.sin((lt - 3) * 9)) * 10; S_(g, LOOK.lewis, 160 + (lt - 3) * 50, 190 - hop, { dir: 1, run: 1, w: lt * 13, mouth: 'open', brows: 1 }); }
        // the toy blaster, over your shoulder
        toyGun(g, 286 - u * 10, 196, 0.75);
        note(g, 'REAL', 70, 42, 70, 108); note(g, 'REAL', 250, 42, 250, 108); if (lt < 2.4) note(g, 'NOT A STOOL', 160, 42, 160, 110, { bg: '#ffd0d0' });
      } },
  ],

  // ---------------- SEARCH & DESTROY: the map (car park, the two sites), the car park, the plant
  snd: [
    { n: 'THE MAP', say: 'Attack from the car park. Defend from the garden.', d: 4.8,
      bg: (g, V) => pubPlan(g, V),
      draw(g, V, lt) {
        for (const [L, [x, y], r] of [['A', PLAN.passage, 11], ['B', [96, 166], 13]]) { g.fillStyle = 'rgba(255,90,61,0.25)'; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); g.strokeStyle = '#ff5a3d'; g.lineWidth = 1.4; g.setLineDash([3, 2]); g.stroke(); g.setLineDash([]); g.fillStyle = '#fff'; g.font = `900 11px ${F}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(L, x, y); }
        // the attackers out of the car park, in the front door, through the pub to the passage
        const att = [[100, 20], [176, 40], [186, 58], [160, 100], [146, 146]], def = [[150, 206], [150, 190], [120, 178], [100, 168]];
        g.strokeStyle = 'rgba(255,159,28,0.7)'; g.lineWidth = 1.5; g.setLineDash([4, 3]); g.beginPath(); att.forEach((p, i) => (i ? g.lineTo(...p) : g.moveTo(...p))); g.stroke(); g.strokeStyle = 'rgba(79,195,255,0.8)'; g.beginPath(); def.forEach((p, i) => (i ? g.lineTo(...p) : g.moveTo(...p))); g.stroke(); g.setLineDash([]);
        for (let i = 0; i < 4; i++) { const u = Math.min(0.999, seg(lt, 0.2 + i * 0.2, 4.4)), p = along(att, u * 0.999); topP(g, p[0] + (i % 2) * 3, p[1] + Math.floor(i / 2) * 3, '#ff9f1c', '#3a2618', p[2] + PI / 2); if (i === 0) sdBomb(g, p[0] + 5, p[1] - 4, 0.22, lt); }
        for (let i = 0; i < 3; i++) { const u = Math.min(0.999, seg(lt, 0.4 + i * 0.25, 4.4)), p = along(def, u * 0.999); topP(g, p[0] + i * 3, p[1] + (i % 2) * 3, '#4fc3ff', '#1a1210', p[2] + PI / 2); }
        note(g, 'ATTACK', 40, 4, 92, 18, { bg: '#ffd9a8' }); note(g, 'A: THE PASSAGE', 214, 160, 156, 152); note(g, 'B: THE BEER GARDEN', 60, 196, 90, 176); note(g, 'DEFEND', 280, 186, 162, 202, { bg: '#c8ecff' });
      } },
    { n: 'THE CAR PARK', say: 'One bomb, no respawns. Move between the cars.', d: 4.4, sc: { gy: 190, ppm: 26, hz: 40 }, cam: (u) => ({ x: -6 + u * 10 }),
      bg(g, V) { const sk = g.createLinearGradient(0, V.y0, 0, 90); sk.addColorStop(0, '#5a7ab8'); sk.addColorStop(1, '#e8c8a0'); g.fillStyle = sk; g.fillRect(V.x0, V.y0, V.w, 100 - V.y0);
        pubFront(g, V, 100); tarmac(g, V, 100, 40, [-120, -40, 40, 120, 200, 280, 360, 440]);
        lamp(g, 292, 104, 64, 0, 0); },
      draw(g, V, lt) {
        // parked cars, a real car's length (4.5 m) for where they are
        const cs = (y) => ppmAt(y) * 4.5 / 68;
        car(g, 40, 112, '#eceff1', cs(112)); car(g, 230, 114, '#1565c0', cs(114));
        // the attackers: Noah with THE BOMB, Alfie covering him, crouching between the cars
        const u = seg(lt, 0.2, 3.8), nx = 70 + u * 110;
        const n = S_(g, LOOK.noah, nx, 150, { dir: 1, run: 1, w: lt * 10, lean: 0.3, mouth: 'flat', brows: 1 }); sdBomb(g, n.n[0] + 3, n.n[1] - 2, 0.32, lt);
        const a = S_(g, LOOK.alfie, nx - 40, 168, { dir: 1, w: lt * 7, lean: 0.25, arms: [[1.45, 0.05], [1.35, 0.25]], mouth: 'flat' }); sdGun(g, 'beans', a.n[0] + 10, a.n[1] - 2, 34);
        car(g, 160, 196, '#c62828', cs(196));
        note(g, 'THE BOMB', 112, 112, n.n[0] + 3, n.n[1] - 8, { bg: '#ffd9a8' }); note(g, 'TO THE SITES, THROUGH THE PUB', 220, 74, 140, 92);
        pill(g, 'ROUND 3 · ATTACK', 160, 12, 10, 'rgba(120,60,10,0.9)', '#ffe0b0', '#ff9f1c');
      } },
    { n: 'SITE A', say: 'Plant it on a site, or defuse it before it goes.', d: 4.4, raw: (g, W, H, st) => OLD.snd(g, W, H, st), sc: { gy: 190, ppm: 44 } },
  ],

  // ---------------- BOSS FIGHT: it drops in (wide), the fight, the floor from above
  boss: [
    { n: 'IT DROPS IN', say: 'A giant one of the lads lands in the car park.', d: 4.4, giant: 1, sc: { gy: 190, ppm: 18, hz: 40 },
      bg(g, V) { const sk = g.createLinearGradient(0, V.y0, 0, 110); sk.addColorStop(0, '#3a2a6a'); sk.addColorStop(1, '#e87a5a'); g.fillStyle = sk; g.fillRect(V.x0, V.y0, V.w, 118 - V.y0);
        g.save(); g.translate(0, 34); g.scale(1, 0.84); pubFront(g, V, 100); g.restore(); tarmac(g, V, 118, 40, [-80, 0, 80, 160, 240, 320, 400]); },
      draw(g, V, lt) {
        const land = 1.6, u = seg(lt, 0, land), gy = 168, shake = lt > land && lt < land + 0.5 ? sn(lt, 60, 3) : 0;
        g.save(); g.translate(shake, 0);
        // the shadow growing, then the boss: a 9-metre Noah
        g.fillStyle = `rgba(0,0,0,${0.15 + u * 0.3})`; g.beginPath(); g.ellipse(160, gy, 10 + u * 34, (10 + u * 34) * 0.22, 0, 0, TAU); g.fill();
        const by = lt < land ? -140 + (gy + 140) * u * u : gy;
        front(g, LOOK.noah, 160, by, 9 * ppmAt(gy) * (LOOK.noah.ht / 1.73) * 0.9, { la: lt < land ? 2.6 : 2.2 + sn(lt, 4, 0.2), ra: lt < land ? 2.6 : 2.3 - sn(lt, 4, 0.2), mouth: 'roar', brows: 1, lift: lt > land + 0.6 ? [Math.max(0, Math.sin(lt * 4)) * 6, 0] : [0, 0] });
        if (lt > land) for (let i = 0; i < 8; i++) { const k = (lt - land) * 1.2; puff(g, 160 + Math.cos(i * 0.8) * (30 + k * 50), gy - 4 + Math.sin(i * 0.8) * 4, 8 + k * 6, Math.max(0, 0.7 - k * 0.5), '210,200,180'); }
        g.restore();
        // the lads, the right size next to it, scattering
        const sc = (x0, dx) => x0 + dx * seg(lt, land, land + 2);
        S_(g, LOOK.ronnie, sc(110, -60), 176, { dir: -1, run: 1, w: lt * 11, mouth: 'open' }); S_(g, LOOK.chloe, sc(214, 70), 178, { dir: 1, run: 1, w: lt * 11 + 1, mouth: 'o' }); S_(g, LOOK.harry, sc(240, 50), 160, { dir: 1, run: 1, w: lt * 11 + 2, mouth: 'open' });
        if (lt > land + 0.2) { card(g, 'GIANT NOAH', 'BOSS FIGHT', 160, 26, '#7a1010'); }
        note(g, 'YOU', 60, 140, sc(110, -60), 150);
      } },
    { n: 'THE FIGHT', say: 'Eat to power up. Throw food to bring them down.', d: 4.4, giant: 1, raw: (g, W, H, st) => OLD.boss(g, W, H, st), sc: { gy: 196, ppm: 26 } },
    { n: 'WATCH THE FLOOR', say: 'Red on the floor? Get out of it. Then hit back.', d: 4.6, cam: (u) => ({ z: 1.05 + u * 0.04 }),
      bg(g, V) { g.fillStyle = '#55585f'; g.fillRect(V.x0, V.y0, V.w, V.h); g.strokeStyle = 'rgba(255,255,255,0.6)'; g.lineWidth = 0.8; for (let x = 20; x < 320; x += 14) { g.beginPath(); g.moveTo(x, 10); g.lineTo(x, 34); g.moveTo(x, 166); g.lineTo(x, 190); g.stroke(); }
        topCar(g, 41, 22, '#eceff1'); topCar(g, 223, 22, '#1565c0'); topCar(g, 125, 178, '#c62828'); g.fillStyle = '#1e1e22'; g.fillRect(V.x0, V.y0, V.w, Math.max(0, 4 - V.y0)); },
      draw(g, V, lt) {
        const gx = 160, gy = 100, slam = lt < 2.6, k = slam ? seg(lt, 0.2, 2) : 0;
        if (slam) { g.fillStyle = `rgba(230,40,40,${0.2 + k * 0.3})`; g.beginPath(); g.arc(gx, gy, 46, 0, TAU); g.fill(); g.strokeStyle = '#ff3b3b'; g.lineWidth = 2; g.beginPath(); g.arc(gx, gy, 46 * k, 0, TAU); g.stroke(); g.beginPath(); g.arc(gx, gy, 46, 0, TAU); g.stroke(); }
        else { const c = seg(lt, 2.7, 3.2); g.fillStyle = `rgba(230,40,40,${0.35 * c})`; g.fillRect(gx, gy - 10, 150, 20); g.strokeStyle = '#ff3b3b'; g.lineWidth = 1.5; g.strokeRect(gx, gy - 10, 150 * c, 20); }
        if (lt > 2.1 && lt < 2.6) { g.strokeStyle = `rgba(255,255,255,${(2.6 - lt) * 2})`; g.lineWidth = 3; g.beginPath(); g.arc(gx, gy, 46 + (lt - 2.1) * 60, 0, TAU); g.stroke(); }
        // the giant, from above (9 m tall: about 2.5 m across the shoulders)
        const cx = slam ? gx : gx + seg(lt, 3.3, 4.2) * 120; g.save(); g.translate(cx, gy); g.fillStyle = 'rgba(0,0,0,0.3)'; g.beginPath(); g.ellipse(3, 3, 8, 14, 0, 0, TAU); g.fill(); g.fillStyle = '#c62828'; g.beginPath(); g.ellipse(0, 0, 7, 13, 0, 0, TAU); g.fill(); g.fillStyle = '#5a3a22'; g.beginPath(); g.arc(1, 0, 5.5, 0, TAU); g.fill(); g.restore();
        // everyone legging it out of the red
        [[0.3, '#8ab4e0', '#1a1410'], [1.6, '#b57bff', '#0d0b0b'], [2.7, '#1d2b5a', '#1a1210'], [4.2, '#ffd600', '#6b4423']].forEach(([a, c, h], i) => { const r = 30 + seg(lt, 0.4 + i * 0.1, 1.8) * 34 + (slam ? 0 : 10); const x = gx + Math.cos(a) * r, y = gy + Math.sin(a) * r * 0.9 + (slam ? 0 : (i % 2 ? -1 : 1) * seg(lt, 2.7, 3.3) * 22); topP(g, x, y, c, h, a + PI / 2, '#ffd400'); });
        note(g, slam ? 'SLAM: GET OUT' : 'CHARGE: GET CLEAR', 96, 40, slam ? gx - 40 : gx + 40, gy - 14, { bg: '#ffd0d0' });
        pill(g, 'PHASE 1 · 2 · 3', 160, 14, 10, 'rgba(60,8,8,0.9)', '#ffd0d0', '#ff4040');
      } },
  ],

  // ---------------- EAT-OFF: the stage (wide), the race, TIME!
  eatoff: [
    { n: 'THE EAT-OFF', say: 'One table, the food piled up, a crowd watching.', d: 4.2, sc: { gy: 190, ppm: 30, hz: 20 }, cam: (u) => ({ z: 1 + u * 0.08, y: -u * 6 }),
      bg(g, V) { loungeWide(g, V, { fy: 112, bar: false });
        g.fillStyle = '#7a0f1a'; g.fillRect(60, 18, 200, 90); g.fillStyle = 'rgba(0,0,0,0.2)'; for (let x = 62; x < 260; x += 8) g.fillRect(x, 18, 3, 90);      // (the curtain behind the stage)
        g.fillStyle = '#5a3418'; g.fillRect(50, 108, 220, 12); g.fillStyle = '#7a4a22'; g.fillRect(50, 106, 220, 3);      // (the stage)
        const cs = ['#ffd400', '#ff5a3d', '#4fc3ff', '#7ad06a']; for (let i = 0; i < 12; i++) { g.fillStyle = cs[i % 4]; g.beginPath(); g.moveTo(62 + i * 16, 18); g.lineTo(78 + i * 16, 18); g.lineTo(70 + i * 16, 28); g.fill(); } },
      draw(g, V, lt, st) {
        const two = st.v === 'chonkoff2' || st.v === 'chonkoffr', who = two ? [[120, LOOK.ronnie], [200, LOOK.alfie]] : [[160, LOOK.ronnie]];
        who.forEach(([x, L], i) => { const ph = lt * 7 + i * 1.7, l = Math.sin(ph) > 0; const hd = F_(g, L, x, 106, { la: l ? 0.3 : 0.6, le: l ? -2.4 : -0.6, ra: l ? 0.6 : 0.3, re: l ? -0.6 : -2.4, mouth: Math.sin(ph * 2) > 0 ? 'open' : 'grin' }); burger(g, (l ? hd.l : hd.r)[0], (l ? hd.l : hd.r)[1] - 2, 9, 0.3); });
        g.fillStyle = '#f4f0e6'; g.fillRect(84, 96, 152, 4); g.fillStyle = '#e8e2d2'; g.fillRect(84, 100, 152, 8); for (let i = 0; i < 6; i++) { plate(g, 98 + i * 25, 96, 12); burger(g, 98 + i * 25, 93, 8); }
        // the crowd, from behind, filling the room
        const cc = ['#2e7d32', '#c62828', '#1565c0', '#6a1b9a', '#f9a825', '#00838f', '#795548'];
        for (let r = 0; r < 2; r++) for (let i = 0; i < 7; i++) { const x = 16 + i * 48 + r * 24, y = 152 + r * 34; F_(g, punter(cc[(i + r * 3) % 7], ['#2a1a0a', '#c8a050', '#111'][i % 3], [SKN.light, SKN.warm, SKN.tan][(i + r) % 3], { ht: 1.62 + ((i * 7 + r) % 5) * 0.06 }), x, y, { back: 1, la: (i + r) % 3 === 0 ? 2.8 : 0.3, ra: (i + r) % 2 ? 2.6 + sn(lt, 6 + i, 0.2) : 0.3, bob: -Math.abs(Math.sin(lt * 5 + i * 1.3)) * 2 }); }
        const s = 60 - Math.floor(lt * 3); pill(g, `0:${String(s).padStart(2, '0')}`, 160, 44, 14, 'rgba(8,12,40,0.9)', '#ffd400');
        note(g, two ? 'YOU v ALFIE' : 'YOU v THE CLOCK', 238, 66, two ? 200 : 170, 72);
      } },
    { n: 'SIXTY SECONDS', say: 'Eat everything. Every plate counts.', d: 4.4, raw: (g, W, H, st) => OLD.eatoff(g, W, H, st), sc: { gy: 160, ppm: 52, hz: -244 } },
    { n: 'TIME!', say: 'The clock stops. Most eaten wins.', d: 4,
      bg(g, V) { g.fillStyle = '#5a0f1a'; g.fillRect(V.x0, V.y0, V.w, V.h); g.fillStyle = 'rgba(0,0,0,0.2)'; for (let x = Math.floor(V.x0 / 10) * 10; x < V.x1; x += 10) g.fillRect(x, V.y0, 4, V.h);
        g.fillStyle = '#f4f0e6'; g.fillRect(V.x0, 140, V.w, V.y1 - 140); g.fillStyle = '#e8e2d2'; g.fillRect(V.x0, 140, V.w, 4); },
      draw(g, V, lt, st) {
        // your plate from above-ish (your point of view): the burgers going, one by one
        const left = Math.max(0, 5 - Math.floor(lt * 1.6)); plate(g, 160, 168, 150); for (let i = 0; i < left; i++) burger(g, 116 + i * 22, 160 - (i % 2) * 6, 26, (i - 2) * 0.1);
        for (let i = 0; i < 5 - left; i++) { g.fillStyle = 'rgba(200,140,60,0.5)'; g.beginPath(); g.arc(200 - i * 20, 168 + (i % 2) * 3, 1.6, 0, TAU); g.fill(); }
        const secs = Math.max(0, 3 - Math.floor(lt * 1.2)); if (lt < 2.6) pill(g, `0:0${secs}`, 160, 30, 16, 'rgba(160,20,20,0.92)', '#fff');
        else { shout(g, 'TIME!', 160, 46, 30, '#ffd400'); const two = st.v === 'chonkoff2' || st.v === 'chonkoffr'; card(g, two ? 'RONNIE 14 · ALFIE 11' : '14 PLATES · 9,840 KCAL', two ? 'RONNIE WINS' : 'A NEW BEST', 160, 96, '#1a5a2a'); }
        if (lt < 2.6) { const u = fr(lt * 1.6); shout(g, '+1', 230, 120 - u * 20, 14, '#7ad06a'); }
      } },
  ],

  // ---------------- SUPERMARKET SWEEP: Lidl from above, the dash, the trolley filling
  sweep: [
    { n: 'LIDL', say: '90 seconds and a trolley. Security are on to you.', d: 4.6, cam: (u) => ({ z: 1 + u * 0.03, x: u * 2 }),
      bg(g, V) {      // the shop floor from above (js/levels/supermarket.js): the back fridges, the freezer island, the middle aisles of bins, the cross aisle, the shelf aisles, the bakery's angled wall, the tills, the entrance on the right
        g.fillStyle = '#7a8a5a'; g.fillRect(V.x0, V.y0, V.w, V.h); g.fillStyle = '#4a4d55'; g.fillRect(286, V.y0, V.x1 - 286, V.h);
        g.fillStyle = '#eceeef'; g.fillRect(30, 10, 256, 180); g.strokeStyle = '#2a2a30'; g.lineWidth = 2.4; g.strokeRect(30, 10, 256, 180);
        g.fillStyle = '#9ec8e8'; g.fillRect(32, 12, 252, 8); g.fillStyle = '#0050aa'; g.font = `900 6px ${F}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('MILK  ·  YOGHURTS  ·  CHEESE  ·  HAM', 150, 16.5);
        g.fillStyle = '#b0d8f0'; rr(g, 46, 30, 40, 12, 2); g.fill(); g.fillStyle = '#d0b070'; for (const y of [30, 46]) { rr(g, 100, y, 120, 9, 2); g.fill(); }      // (the freezer island; the middle aisles' bins)
        g.fillStyle = '#c8ccd2'; for (let i = 0; i < 6; i++) g.fillRect(46 + i * 30, 76, 18, 62);      // (shelf aisles)
        g.fillStyle = '#e53935'; for (let i = 0; i < 6; i++) g.fillRect(46 + i * 30, 70, 18, 4);      // (stacks at the aisle ends)
        g.fillStyle = '#26a69a'; g.fillRect(270, 30, 10, 60); g.fillStyle = '#1b5e20'; for (let y = 32; y < 88; y += 5) g.fillRect(271, y, 8, 3);      // (MONSTOR down the right wall)
        g.fillStyle = '#e0a050'; g.beginPath(); g.moveTo(232, 150); g.lineTo(284, 120); g.lineTo(284, 128); g.lineTo(238, 156); g.fill();      // (the bakery's angled wall of bins)
        g.fillStyle = '#5a6270'; for (let i = 0; i < 3; i++) g.fillRect(120 + i * 30, 160, 14, 20); g.fillStyle = '#9aa0a8'; g.fillRect(70, 164, 40, 18);      // (tills 3 2 1; the self-checkouts)
        g.fillStyle = '#bcd8ee'; g.fillRect(286, 140, 4, 40);      // (the entrance doors)
        g.fillStyle = 'rgba(26,16,48,0.75)'; g.font = `900 7px ${F}`; for (const [s, x, y] of [['FREEZERS', 66, 36], ['MIDDLE AISLE', 160, 55], ['MONSTOR', 268, 98], ['BAKERY', 246, 144], ['TILLS', 150, 186]]) g.fillText(s, x, y);
      },
      draw(g, V, lt) {
        // Ronnie and the trolley, in the doors, round the aisles; Oliver and Aidan W after him
        const route = [[296, 162], [256, 110], [270, 60], [160, 62], [100, 62], [60, 74], [60, 140], [116, 150], [200, 120], [256, 110]];
        const p = along(route, lt * 0.07); g.save(); g.translate(p[0], p[1]); g.rotate(p[2]); g.fillStyle = '#9aa2ac'; g.strokeStyle = '#6a7078'; g.lineWidth = 0.6; g.fillRect(2, -2.2, 5, 4.4); g.strokeRect(2, -2.2, 5, 4.4); g.restore(); topP(g, p[0], p[1], '#8ab4e0', '#1a1410', p[2] + PI / 2, '#ffd400');
        g.strokeStyle = 'rgba(255,212,0,0.8)'; g.lineWidth = 1.2; g.setLineDash([3, 3]); g.beginPath(); route.forEach((q, i) => (i ? g.lineTo(...q) : g.moveTo(...q))); g.stroke(); g.setLineDash([]);
        const o = along(route, lt * 0.07 - 0.05), w = along(route, lt * 0.07 - 0.16); topP(g, o[0], o[1], '#cddc39', '#6b4423', o[2] + PI / 2, '#ff4040'); topP(g, w[0], w[1], '#cddc39', '#3a2618', w[2] + PI / 2, '#ff4040');
        pill(g, `1:${String(30 - Math.floor(lt * 2)).padStart(2, '0')}`, 300, 196, 11, 'rgba(8,12,40,0.88)', '#ffd400');
        note(g, 'YOU + TROLLEY', 236, 34, p[0], p[1] - 4); note(g, 'SECURITY', 110, 110, o[0], o[1], { bg: '#ffd0d0' });
      } },
    { n: 'THE DASH', say: 'Oliver is quick. Aidan W is not (knee).', d: 4.4, raw: (g, W, H, st) => OLD.sweep(g, W, H, st), sc: { gy: 188, ppm: 41, hz: 106 } },
    { n: 'THE TROLLEY', say: 'The most calories at the tills wins.', d: 4, sc: { gy: 210, ppm: 70 },
      bg: (g, V) => lidlInside(g, V, 132),
      draw(g, V, lt) {
        // the trolley close up, things flying in off the shelves
        const ty = 196, h = ppmAt(ty) * 1.0; trolley(g, 168, ty, h, 1);
        const pc = ['#26a69a', '#f8bbd0', '#e8a04a', '#e53935', '#fdd835', '#6d4c41'];
        const n = Math.floor(lt * 2.5); for (let i = 0; i < Math.min(n, 9); i++) { g.fillStyle = pc[i % 6]; rr(g, 128 + (i % 5) * 14, ty - h * 0.62 - Math.floor(i / 5) * 10 - (i % 2) * 3, 12, 14, 2); g.fill(); }
        const u = fr(lt * 2.5); g.fillStyle = pc[n % 6]; rr(g, 270 - u * 120, 70 + u * 40 - Math.sin(u * PI) * 30, 12, 14, 2); g.fill();
        F_(g, LOOK.ronnie, 236, 250, { la: 0.6, le: -0.6, ra: 2.1 + sn(lt, 6, 0.3), re: -0.3, mouth: 'grin', look: -1, bob: sn(lt, 6, 1) });
        const kc = 2455 + n * 380; pill(g, `${kc.toLocaleString('en-GB')} KCAL`, 160, 16, 13, 'rgba(8,12,40,0.9)', '#ffd400'); shout(g, '+380', 120, 60 - u * 12, 13, '#7ad06a');
        note(g, 'MONSTOR: 380 KCAL', 270, 40, 262, 84);
      } },
  ],

  // ---------------- IAN'S BARBECUE: Lewis's garden wide, the grill, the force-feed
  bbq: [
    { n: "LEWIS'S GARDEN", say: "Ian's on the barbecue. Pinch the proper burgers.", d: 4.6, sc: { gy: 190, ppm: 28, hz: 60 }, cam: (u) => ({ x: -8 + u * 8 }),
      bg: (g, V) => lewisGarden(g, V, 112),
      draw(g, V, lt) {
        // the barbecue on the patio, smoking; Ian at it
        const bx = 100, by = 140; g.fillStyle = '#222'; g.fillRect(bx - 12, by - 18, 2, 18); g.fillRect(bx + 10, by - 18, 2, 18); g.fillStyle = '#2a2a2e'; g.beginPath(); g.moveTo(bx - 15, by - 26); g.lineTo(bx + 15, by - 26); g.lineTo(bx + 11, by - 18); g.lineTo(bx - 11, by - 18); g.fill(); g.fillStyle = '#ff6a1a'; g.fillRect(bx - 14, by - 27, 28, 1.5);
        for (let i = 0; i < 4; i++) { const u = fr(lt * 0.4 + i / 4); puff(g, bx + Math.sin(u * 6 + i) * 4 + u * 8, by - 30 - u * 50, 3 + u * 6, 0.5 * (1 - u), '230,230,235'); }
        const ih = F_(g, LOOK.ian, bx - 24, by, { la: 0.3, ra: 1.2 + sn(lt, 4, 0.2), re: -0.5, apron: '#f2f2f2', mouth: 'grin', look: 1 }); void ih;
        // the lads on the lawn with their cans; Lewis bringing the plates out; Ronnie creeping up on the grill
        F_(g, LOOK.harry, 230, 134, { la: 0.3, ra: 2.0, re: -1.6 + sn(lt, 2, 0.3), mouth: 'open', look: -1 }); F_(g, LOOK.aidan, 256, 136, { la: 0.3, ra: 0.4, look: -1, mouth: 'smile', bob: sn(lt, 2, 0.6) });
        const lk = pace(lt + 2, 40, 120, 26, sz(LOOK.lewis, 124)); const lp = S_(g, LOOK.lewis, lk.x, 124, { dir: lk.dir, w: lk.w, arms: 'carry' }); for (let i = 0; i < 3; i++) plate(g, lp.n[0], lp.n[1] - 2 - i * 1.6, 9);
        const ru = seg(lt, 0.3, 3.8); S_(g, LOOK.ronnie, 200 - ru * 70, 168, { dir: -1, w: lt * 5, lean: 0.12, arms: [[1.3, -0.4], [0.9, 0.6]], mouth: 'sly' });
        note(g, 'IAN + THE GRILL', 60, 52, bx - 24, by - sz(LOOK.ian, by) - 2); note(g, 'THE LADS', 244, 80, 244, 92); note(g, 'THE CABIN: DOWN THE BOTTOM', 250, 8);
      } },
    { n: 'THE GRILL', say: "Proper ones for you. He's got a healthy one too.", d: 4.4, raw: (g, W, H, st) => OLD.bbq(g, W, H, st), sc: { gy: 196, ppm: 50, hz: 55 } },
    { n: 'HE GOT YOU', say: 'Tap tap tap to push him off. Get big, fight back.', d: 4.2, sc: { gy: 300, ppm: 120 },
      bg(g, V) { lewisGarden(g, V, 150); g.fillStyle = 'rgba(255,255,255,0.15)'; g.fillRect(V.x0, V.y0, V.w, V.h); },
      draw(g, V, lt) {
        // Ian, right in your face, shoving a carrot in a bun at you; your hands pushing him back
        const push = seg(lt, 0.4, 3.4), shove = sn(lt, 10, 3) * (1 - push);
        const ih = F_(g, LOOK.ian, 170 + push * 60 + shove, 300, { la: 0.3, ra: 1.5, re: -1.4, apron: '#f2f2f2', mouth: push > 0.8 ? 'o' : 'grin', brows: 1, look: -0.5 });
        g.save(); g.translate(ih.r[0] - 24, ih.r[1] - 8); g.fillStyle = '#e8a04a'; rr(g, -18, -6, 36, 12, 6); g.fill(); g.fillStyle = '#ff8a1a'; rr(g, -22, -3, 44, 6, 3); g.fill(); g.fillStyle = '#4caf50'; g.fillRect(20, -5, 6, 3); g.restore();
        for (const [x, a] of [[60, 0.4], [96, -0.3]]) { g.save(); g.translate(x + push * 20, 210 - sn(lt, 12 + x, 3)); g.rotate(a); g.fillStyle = '#8ab4e0'; rr(g, -14, 0, 28, 70, 10); g.fill(); g.fillStyle = SKN.fair; g.beginPath(); g.ellipse(0, -4, 13, 15, 0, 0, TAU); g.fill(); g.restore(); }
        // the tap meter
        g.save(); rr(g, 60, 20, 200, 14, 7); g.fillStyle = 'rgba(0,0,0,0.6)'; g.fill(); rr(g, 62, 22, 196 * (0.3 + push * 0.7), 10, 5); g.fillStyle = push > 0.95 ? '#7ad06a' : '#ffd400'; g.fill(); g.restore();
        if (lt < 3.4) shout(g, 'TAP! TAP! TAP!', 160, 54 + sn(lt, 12, 2), 18, '#fff', -0.04); else shout(g, 'PUSHED HIM OFF!', 160, 54, 16, '#7ad06a');
        speech(g, 'JUST TRY IT, RON!', 220, 92, 9, 206, 112);
      } },
  ],

  // ---------------- DATE NIGHT: La Grande Portion wide, she looks away (cram), she looks back (act natural)
  date: [
    { n: 'LA GRANDE PORTION', say: 'Dinner with Chloe. Ronnie is on a diet.', d: 4.6, sc: { gy: 190, ppm: 30, hz: 64 }, cam: (u) => ({ x: 10 - u * 10, z: 1.02 }),
      bg(g, V) { dining(g, V, 108);
        g.fillStyle = '#111'; g.beginPath(); g.moveTo(14, 116); g.quadraticCurveTo(16, 92, 46, 94); g.lineTo(62, 100); g.lineTo(60, 118); g.fill(); g.fillStyle = '#222'; g.fillRect(20, 118, 2, 14); g.fillRect(54, 118, 2, 14);      // (the grand piano)
        g.fillStyle = '#5a6a7a'; g.fillRect(262, 82, 52, 34); g.fillStyle = 'rgba(80,160,200,0.6)'; g.fillRect(264, 84, 48, 30); g.fillStyle = '#d84315'; g.beginPath(); g.ellipse(284, 106, 7, 3, 0.2, 0, TAU); g.fill(); g.fillStyle = '#3a2a1a'; g.fillRect(262, 116, 52, 16);      // (the lobster tank)
        g.fillStyle = '#7a1020'; rr(g, 90, 92, 140, 18, 5); g.fill(); g.fillStyle = '#5a0a18'; for (let x = 96; x < 226; x += 22) g.fillRect(x, 94, 2, 14);      // (the velvet booths along the back)
      },
      draw(g, V, lt) {
        chandelier(g, 100, 20, 22, lt); chandelier(g, 220, 20, 22, lt);
        // the lads at another table, a waiter (Ben) going by with a tray
        candleTable(g, 254, 136, 30, lt); F_(g, LOOK.harry, 240, 138, { la: 0.3, ra: 1.6, re: -1.2, mouth: 'open', look: 1, bob: sn(lt, 3, 0.5) }); F_(g, LOOK.dylan, 268, 138, { la: 0.3, ra: 0.3 + sn(lt, 2, 0.2), look: -1, mouth: 'grin', bob: sn(lt, 2.4, 0.5) });
        const bk = pace(lt + 3, 80, 220, 22, sz(LOOK.ben, 126)); const bp = S_(g, { ...LOOK.ben, top: '#111', top2: null, bot: '#111' }, bk.x, 126, { dir: bk.dir, w: bk.w, arms: [[1.9, -0.6], [0.3, 0.2]] }); g.fillStyle = '#c0c4ca'; g.beginPath(); g.ellipse(bp.n[0], bp.n[1] - 2, 9, 2, 0, 0, TAU); g.fill(); g.fillStyle = '#c62828'; g.beginPath(); g.arc(bp.n[0], bp.n[1] - 5, 3, 0, TAU); g.fill();
        // the date table in the middle: Ronnie and Chloe, side on, facing each other
        S_(g, LOOK.chloe, 130, 168, { dir: 1, legs: [[1.5, 1.5], [1.4, 1.5]], arms: [[0.9 + sn(lt, 1.6, 0.15), 0.9], [0.6, 0.6]], mouth: Math.sin(lt * 2.2) > 0.4 ? 'open' : 'smile' });
        S_(g, LOOK.ronnie, 196, 168, { dir: -1, legs: [[1.5, 1.5], [1.4, 1.5]], arms: [[1.1 + sn(lt, 6, 0.3), 1.0], [0.6, 0.6]], mouth: Math.sin(lt * 6) > 0 ? 'open' : 'smile' });
        candleTable(g, 163, 158, 40, lt); plate(g, 152, 155, 12); plate(g, 176, 155, 12); g.fillStyle = '#7ad06a'; g.beginPath(); g.arc(152, 152, 3, 0, TAU); g.fill(); burger(g, 176, 151, 8);
        note(g, 'YOU AND CHLOE', 112, 108, 150, 140); note(g, 'THE LADS', 270, 72, 254, 100); note(g, 'BEN, ON A SHIFT', 60, 72, bk.x, 112);
      } },
    { n: 'SHE LOOKS AWAY', say: 'Her phone, the waiter, the lobsters: cram it in.', d: 4.2, sc: { gy: 196, ppm: 62 },
      bg(g, V) { dining(g, V, 150); },
      draw(g, V, lt) {
        chandelier(g, 160, 10, 30, lt);
        // Chloe on her phone (Chester's photos), Ronnie stuffing his face
        const ch = F_(g, LOOK.chloe, 76, 216, { la: 0.6, le: -1.9, ra: 0.6, re: -1.9 + sn(lt, 3, 0.1), look: -1, mouth: 'smile', bob: sn(lt, 1.5, 0.6) }); g.fillStyle = '#222'; rr(g, (ch.l[0] + ch.r[0]) / 2 - 7, ch.l[1] - 16, 14, 22, 2); g.fill(); g.fillStyle = '#9ec8e8'; g.fillRect((ch.l[0] + ch.r[0]) / 2 - 5.5, ch.l[1] - 14, 11, 17);
        const c = Math.sin(lt * 11) > 0, rh = F_(g, LOOK.ronnie, 236, 222, { la: 0.6, le: c ? -2.4 : -0.8, ra: 0.6, re: c ? -0.8 : -2.4, mouth: c ? 'open' : 'roar', look: 0, bob: sn(lt, 11, 1.5) });
        burger(g, (c ? rh.l : rh.r)[0], (c ? rh.l : rh.r)[1] - 2, 22, 0.2);
        candleTable(g, 160, 182, 150, lt); plate(g, 214, 178, 40); chips(g, 214, 176, 20); plate(g, 104, 178, 40); g.fillStyle = '#7ad06a'; for (let i = 0; i < 5; i++) { g.beginPath(); g.arc(96 + i * 4, 174, 3, 0, TAU); g.fill(); }
        // the eye: she's not looking
        g.save(); g.translate(160, 22); rr(g, -46, -11, 92, 22, 11); g.fillStyle = 'rgba(20,90,30,0.92)'; g.fill(); g.fillStyle = '#fff'; g.font = `900 10px ${F}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('NOT LOOKING', 6, 1);
        g.strokeStyle = '#fff'; g.lineWidth = 1.4; g.beginPath(); g.ellipse(-36, 0, 6, 3, 0, 0, TAU); g.stroke(); g.beginPath(); g.moveTo(-42, 0); g.lineTo(-30, 0); g.stroke(); g.restore();
        note(g, "CHESTER'S PHOTOS", 60, 64, (ch.l[0] + ch.r[0]) / 2, ch.l[1] - 18); shout(g, 'CRAM!', 266, 62, 16, '#ffd400');
      } },
    { n: 'ACT NATURAL', say: "She's turning back. Swallow. Smile. Salad.", d: 3.8, sc: { gy: 196, ppm: 62 },
      bg(g, V) { dining(g, V, 150); },
      draw(g, V, lt) {
        chandelier(g, 160, 10, 30, lt);
        const turn = seg(lt, 0.2, 0.9), ch = F_(g, LOOK.chloe, 76, 216, { la: 0.5, ra: 0.5, look: -1 + turn * 2, mouth: lt > 1.4 ? 'flat' : 'smile', brows: lt > 1.4 ? -0.6 : 0 }); void ch;
        const rh = F_(g, LOOK.ronnie, 236, 222, { la: 0.4, ra: 0.7, re: -1.9, mouth: 'flat', look: -0.6, bob: sn(lt, 2, 0.5) });
        g.strokeStyle = '#c0c4ca'; g.lineWidth = 2; g.beginPath(); g.moveTo(rh.r[0], rh.r[1]); g.lineTo(rh.r[0] - 4, rh.r[1] - 16); g.stroke(); g.fillStyle = '#7ad06a'; g.beginPath(); g.arc(rh.r[0] - 4, rh.r[1] - 17, 3, 0, TAU); g.fill();
        g.fillStyle = SKN.fair; for (const dx of [-1, 1]) { g.beginPath(); g.arc(rh.head[0] + dx * rh.hr * 0.75, rh.head[1] + rh.hr * 0.35, rh.hr * 0.32, 0, TAU); g.fill(); }      // (the cheeks, full)
        g.fillStyle = '#9ed8ff'; g.beginPath(); g.ellipse(rh.head[0] + rh.hr * 0.9, rh.head[1] - rh.hr * 0.5 + fr(lt) * 6, 2.4, 3.4, 0, 0, TAU); g.fill();      // (a bead of sweat)
        candleTable(g, 160, 182, 150, lt); plate(g, 214, 178, 40); plate(g, 104, 178, 40); g.fillStyle = '#7ad06a'; for (let i = 0; i < 5; i++) { g.beginPath(); g.arc(96 + i * 4, 174, 3, 0, TAU); g.fill(); }
        g.save(); g.translate(160, 22); rr(g, -46, -11, 92, 22, 11); g.fillStyle = turn > 0.5 ? 'rgba(160,20,20,0.92)' : 'rgba(20,90,30,0.92)'; g.fill(); g.fillStyle = '#fff'; g.font = `900 10px ${F}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(turn > 0.5 ? 'LOOKING!' : 'NOT LOOKING', 6, 1);
        g.strokeStyle = '#fff'; g.lineWidth = 1.4; g.beginPath(); g.ellipse(-36, 0, 6, 4, 0, 0, TAU); g.stroke(); if (turn > 0.5) { g.fillStyle = '#fff'; g.beginPath(); g.arc(-36, 0, 2, 0, TAU); g.fill(); } g.restore();
        if (lt > 1.4) shout(g, 'ACT NATURAL', 236, 70, 14, '#ffd400');
        if (lt > 2.4) speech(g, 'IS THAT A CHIP?', 96, 74, 9, 86, 96);
      } },
  ],

  // ---------------- FREE ROAM: a walk round every place (their own pictures), nobody attacking
  roam: [
    { n: 'THE OYSTERFLEET', say: 'Have a look round. Nobody attacks. No timer.', d: 3.8, raw: (g, W, H, st) => PLACE_ART.pub(g, W, H, st) },
    { n: "LEWIS'S HOUSE", say: 'Every map is open: the garden, the cabin...', d: 3.8, raw: (g, W, H, st) => PLACE_ART.garden(g, W, H, st) },
    { n: 'LIDL', say: 'The aisles, the middle aisle, the bakery.', d: 3.8, raw: (g, W, H, st) => PLACE_ART.shop(g, W, H, st) },
    { n: 'LA GRANDE PORTION', say: 'Sit down. Eat. Chat to whoever is in.', d: 3.8, raw: (g, W, H, st) => PLACE_ART.restaurant(g, W, H, st) },
  ],
};
const OLD = { ...NEW_MODE_ART };
for (const id of Object.keys(FILMS)) NEW_MODE_ART[id] = film(id, FILMS[id]);
return NEW_MODE_ART;
})();
// the places, from outside (or the bedroom, from in it)
function windowLit(g, x, y, w, h, on = 1, frame = '#f2efe6') { g.fillStyle = frame; g.fillRect(x - 2, y - 2, w + 4, h + 4); const gr = g.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, `rgba(255,${200 + 30 * on | 0},110,1)`); gr.addColorStop(1, `rgba(255,${150 + 30 * on | 0},70,1)`); g.fillStyle = gr; g.fillRect(x, y, w, h); g.fillStyle = frame; g.fillRect(x + w / 2 - 1, y, 2, h); g.fillRect(x, y + h / 2 - 1, w, 2); }
// a car side on, facing right, in real proportions: at s = 1 it's 68 long (4.5 m) and 22 tall (1.45 m), (x, y) the middle
// of where its tyres meet the ground. o.bmw: a BMW-ish saloon (twin kidney grille on the nose, the kink in the back window,
// ring headlights, multi-spoke wheels; no badges). o.banged: dents, a primer-grey door, rust, the bumper hanging off, a
// missing hubcap. o.rods: roof bars with fishing rods (hanging out past the back, o.bend wobbles them) and a landing net.
// o.lit: headlights on (0..1)
function car(g, x, y, col, s = 1, o = {}) {
  g.save(); g.translate(x, y); g.scale(s, s); g.lineJoin = 'round';
  const body = () => { g.beginPath(); g.moveTo(-34, -4); g.lineTo(-34.2, -10.5); g.quadraticCurveTo(-33.6, -13.6, -29, -13.8); g.lineTo(-22.5, -14.2); g.lineTo(-13.5, -21);
    g.quadraticCurveTo(-11.5, -22.2, -7, -22.2); g.lineTo(2, -22.2); g.quadraticCurveTo(5, -22.1, 7.6, -19.6); g.lineTo(13.2, -14.4); g.lineTo(30, -12.8);
    g.quadraticCurveTo(34, -12.2, 34.3, -8.4); g.lineTo(34.3, -4.2); g.quadraticCurveTo(34.1, -2.6, 32, -2.6); g.lineTo(-32, -2.6); g.quadraticCurveTo(-34, -2.6, -34, -4); g.closePath(); };
  g.fillStyle = 'rgba(0,0,0,0.28)'; g.beginPath(); g.ellipse(0, 0.3, 35, 2, 0, 0, 7); g.fill();      // (its shadow)
  g.fillStyle = col; body(); g.fill();
  g.save(); body(); g.clip();
  const sh = g.createLinearGradient(0, -22, 0, -2); sh.addColorStop(0, 'rgba(255,255,255,0.22)'); sh.addColorStop(0.45, 'rgba(255,255,255,0.05)'); sh.addColorStop(0.5, 'rgba(0,0,0,0.12)'); sh.addColorStop(1, 'rgba(0,0,0,0.3)'); g.fillStyle = sh; g.fillRect(-36, -24, 72, 24);
  if (o.banged) { g.fillStyle = '#9a9890'; g.fillRect(-4.2, -14.5, 15.6, 12); g.fillStyle = 'rgba(120,60,20,0.75)'; for (const [rx, ry, r2] of [[-30, -5, 2.2], [-26, -4, 1.3], [24, -4.5, 1.6], [-9, -4, 1.2]]) { g.beginPath(); g.arc(rx, ry, r2, 0, 7); g.fill(); }
    g.strokeStyle = 'rgba(0,0,0,0.35)'; g.lineWidth = 0.6; g.beginPath(); g.moveTo(-20, -9); g.quadraticCurveTo(-16, -6.5, -12, -9.5); g.moveTo(20, -11); g.quadraticCurveTo(23, -8, 26, -10.5); g.stroke(); }
  g.restore();
  // the windows (the glass, the pillars)
  g.fillStyle = '#26323e'; g.beginPath(); g.moveTo(-21, -14.4); g.lineTo(-13, -20.6); g.quadraticCurveTo(-11.5, -21.1, -8, -21.1); g.lineTo(1.6, -21.1); g.quadraticCurveTo(3.6, -21, 5.6, -19.2); g.lineTo(11, -14.4); g.closePath(); g.fill();
  g.fillStyle = 'rgba(190,220,245,0.35)'; g.beginPath(); g.moveTo(-17, -15); g.lineTo(-11, -20); g.lineTo(-7, -20); g.lineTo(-13, -15); g.fill(); g.beginPath(); g.moveTo(3, -15); g.lineTo(6, -18.6); g.lineTo(8, -18.6); g.lineTo(5, -15); g.fill();
  g.fillStyle = col; g.fillRect(-4.6, -21.2, 1.8, 7); if (o.bmw) { g.beginPath(); g.moveTo(-15.5, -14.4); g.lineTo(-13.2, -18.6); g.lineTo(-12.6, -14.4); g.fill(); }      // (the B pillar; the kink)
  g.fillStyle = '#1a1a1a'; g.fillRect(-21, -14.6, 32, 0.7);
  // door lines, handles, the mirror
  g.strokeStyle = 'rgba(0,0,0,0.35)'; g.lineWidth = 0.5; g.beginPath(); g.moveTo(-4, -14.4); g.lineTo(-4.2, -3); g.moveTo(11.6, -14.2); g.quadraticCurveTo(13, -8, 12, -3); g.moveTo(-20.5, -14.2); g.quadraticCurveTo(-19, -8, -20, -3); g.stroke();
  g.fillStyle = 'rgba(20,20,20,0.6)'; g.fillRect(-9, -11.6, 2.6, 0.8); g.fillRect(6, -11.6, 2.6, 0.8);
  g.fillStyle = col; g.beginPath(); g.ellipse(10.5, -14.6, 1.8, 1.1, 0, 0, 7); g.fill();
  // lights, bumpers
  g.fillStyle = '#b01818'; g.beginPath(); g.moveTo(-34, -11.5); g.lineTo(-30.5, -12.6); g.lineTo(-30.5, -10); g.lineTo(-34.1, -9.6); g.fill();
  g.fillStyle = '#e8eef2'; g.beginPath(); g.moveTo(34, -10.8); g.lineTo(29.5, -11.6); g.lineTo(30, -9.6); g.lineTo(34.2, -9.2); g.fill();
  if (o.bmw) { g.strokeStyle = '#ffffff'; g.lineWidth = 0.5; g.beginPath(); g.arc(31.4, -10.4, 0.9, 0, 7); g.stroke();
    // the twin kidneys on the nose (seen just round the front), chrome-edged
    for (const ky of [-10.6, -7.6]) { g.fillStyle = '#c8ccd0'; rr(g, 33.1, ky - 0.2, 1.9, 3, 0.8); g.fill(); g.fillStyle = '#121418'; rr(g, 33.5, ky + 0.2, 1.1, 2.2, 0.5); g.fill(); } }
  g.fillStyle = o.banged ? '#3a3a3a' : 'rgba(0,0,0,0.35)'; g.fillRect(-34.2, -5.2, 6, 1.6);
  if (o.banged) { g.save(); g.translate(34, -5); g.rotate(0.22); g.fillStyle = '#3a3a3a'; g.fillRect(-6, -0.8, 6.4, 1.8); g.restore(); } else g.fillRect(28.4, -5.2, 6, 1.6);
  // wheels: arches, tyres, rims
  for (const d of [-21, 21]) { g.fillStyle = '#121212'; g.beginPath(); g.arc(d, -4.6, 5.6, Math.PI, 0); g.fill();
    g.fillStyle = '#1a1a1a'; g.beginPath(); g.arc(d, -4.6, 4.6, 0, 7); g.fill();
    const bare = o.banged && d < 0, n = o.bmw ? 10 : 5; g.fillStyle = bare ? '#55504a' : '#c8ccd2'; g.beginPath(); g.arc(d, -4.6, bare ? 2.2 : 3, 0, 7); g.fill();
    if (!bare) { g.strokeStyle = '#6a7078'; g.lineWidth = 0.45; g.beginPath(); for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2 + (o.spin || 0); g.moveTo(d + Math.cos(a) * 0.8, -4.6 + Math.sin(a) * 0.8); g.lineTo(d + Math.cos(a) * 2.8, -4.6 + Math.sin(a) * 2.8); } g.stroke(); }
    g.fillStyle = '#555'; g.beginPath(); g.arc(d, -4.6, 0.7, 0, 7); g.fill(); }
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
     g.fillStyle = '#c8202a'; g.fillRect(222, 96, 2.5, 58); g.fillStyle = '#222'; g.fillRect(219, 92, 9, 5);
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
     g.fillStyle = '#7a8088'; g.fillRect(14, 60, 2.5, 120); g.fillRect(10, 58, 12, 3);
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
    const ch = Math.max(0, Math.sin(t * 1.6)); const a = fig(g, 161, 153, 21, { shirt: '#2e7d32', hair: '#c8a050', ra: 1.6 + ch * 1.1, la: 0.3, dir: 1 }); pint(g, a.r[0], a.r[1] + 1, 5);
    const b = fig(g, 174, 153, 21, { shirt: '#ff9800', hair: '#1a1a1a', skin: SK[1], ra: 1.6 + ch * 1.1, la: 0.3, dir: -1, mouth: ch > 0.6 ? 'open' : 'smile' }); pint(g, b.r[0], b.r[1] + 1, 5, '#3a1a0a');
    const u = (t * 0.07) % 1, rx = 250 - u * 150, rh = fig(g, rx, 153, 22, { ...RONNIE, walk: t * 9, la: 0.3, ra: 2.5, dir: -1, mouth: Math.sin(t * 6) > 0 ? 'open' : 'smile' });
    burger(g, rh.r[0] - 1, rh.r[1], 5); steam(g, rh.r[0], rh.r[1] - 3, t, 2, 0.3, 0.5);
    drive(g, t, 182, '#c62828', 26, -1, 0.86, 0); drive(g, t, 182, '#f2f2f2', 26, -1, 0.86, 300); car(g, 46, 198, '#1c1f26', 1.12);      // (cars going by, one parked: 4.5 m long)
  },
  garden(g, W, H, { t, k, p }) {
    birds(g, 44, t * 0.9, 4);
    // a football on the lawn (it's kicked when you tap)
    const bh = k > 0.05 ? Math.abs(Math.sin(p * Math.PI * 3)) * 36 * (1 - p) : Math.abs(Math.sin(t * 2.5)) * 3, bx = 96 + (k > 0.05 ? p * 40 : 0), by = 166 - bh;
    g.fillStyle = '#fff'; g.beginPath(); g.arc(bx, by, 2.6, 0, 7); g.fill(); g.fillStyle = '#111'; g.beginPath(); g.arc(bx, by, 0.9, 0, 7); g.fill();
    const { front } = SQ;
    // Lewis's BMW on the drive (nose to the house), and Lewis at it with a cloth, as ever
    g.save(); g.translate(262, 186); g.scale(-1, 1); car(g, 0, 0, '#1d3f7a', 1.2, { bmw: 1 }); g.restore();
    const pol = t * 5, lh = front(g, SQ.LOOK.lewis, 210, 191, 34, { la: 0.22 + Math.sin(t * 1.3) * 0.05, ra: 1.15 + Math.sin(pol) * 0.22, re: -0.5 + Math.cos(pol) * 0.25, look: 1, bob: Math.abs(Math.sin(pol)) * -0.5, mouth: Math.sin(t * 0.9) > 0.6 ? 'open' : 'smile' });
    g.fillStyle = '#ffd84a'; rr(g, lh.r[0] - 2, lh.r[1] - 2, 5, 3.5, 1); g.fill();
    // Ian, back from fishing, showing Lewis the one that got away ("it was THIS big"), hands going wider
    const wide = 0.5 + 0.5 * Math.sin(t * 1.4), talk = Math.sin(t * 7) > 0 && Math.sin(t * 0.7) > -0.3;
    front(g, SQ.LOOK.ian, 150, 195, 31, { la: 1.05 + wide * 0.35, ra: 1.05 + wide * 0.35, le: -0.55 + wide * 0.4, re: -0.55 + wide * 0.4, look: 1, mouth: talk ? 'open' : 'smile', bob: Math.sin(t * 1.4) * 0.4 });
    // his tackle box by his feet, and his old banger at the kerb: the rods on the roof (nodding in the breeze), the net out the back window
    g.fillStyle = '#2e6b3a'; rr(g, 117, 193, 13, 6.5, 1); g.fill(); g.fillStyle = '#245a2e'; g.fillRect(117, 193, 13, 2); g.strokeStyle = '#1a1a1a'; g.lineWidth = 0.8; g.beginPath(); g.moveTo(121, 193); g.lineTo(121.5, 191); g.lineTo(125.5, 191); g.lineTo(126, 193); g.stroke();
    g.fillStyle = '#e0c040'; g.fillRect(122.5, 195, 2, 1.4);
    car(g, 64, 199, '#7a3a34', 1.32, { banged: 1, rods: 1, bend: Math.sin(t * 2.3) * 0.8 + Math.sin(t * 5.1) * 0.3 });
    // the dogs: the poodle after the little black one, up and down the pavement
    const run = (sp, off) => { const u = ((t * sp + off) % 2 + 2) % 2, tri = u < 1 ? u : 2 - u; return { x: 132 + tri * 176, dir: u < 1 ? 1 : -1 }; };
    const d1 = run(0.11, 0), d2 = run(0.11, 0.07);
    dog(g, d2.x, 199.5, 6.5, t * 16, d2.dir, 'black');
    dog(g, d1.x, 199.5, 10.5, t * 13, d1.dir, 'poodle');
  },
  shop(g, W, H, { t, k, p }) {
    birds(g, 24, t, 3);
    // a shopper coming out with the bags
    const u = (t * 0.08) % 1, x = 228 - u * 120, sh = fig(g, x, 156, 29, { shirt: '#8e24aa', hair: '#e0b060', style: 'long', walk: t * 7, dir: -1, la: 0.25, ra: 0.25 });
    g.fillStyle = '#ffd400'; for (const k2 of ['l', 'r']) { rr(g, sh[k2][0] - 2.5, sh[k2][1], 5, 6, 1); g.fill(); }
    g.fillStyle = '#ffd400'; rr(g, 160, 98, 40, 9, 2); g.fill(); g.fillStyle = flick(t, 4) > 0.5 ? '#e53935' : '#7a2020'; g.font = `900 6.5px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('MIDDLE AISLE', 180, 102.8);
    // Aidan O and Ollie out the front in their Lidl tops (navy, the yellow and red band, name badges): Ollie waving folk in,
    // Aidan bringing the trolleys back in a long line
    { const { side, front, pace } = SQ;
      const ol = front(g, lidlLook('oliver'), 260, 160, 30, { lidl: 1, la: 0.2 + Math.sin(t * 1.1) * 0.05, ra: 2.35 + Math.sin(t * 6) * 0.35, re: -0.25, look: -1, bob: Math.sin(t * 2) * 0.3, mouth: Math.sin(t * 3) > 0 ? 'open' : 'smile' }); void ol;
      const pc = pace(t, 92, 150, 9, 30), ax = pc.x;
      for (let i = 0; i < 3; i++) trolley(g, ax + pc.dir * (12 + i * 5), 163, 11, pc.dir);
      side(g, lidlLook('aidan'), ax, 163, 30, { lidl: 1, dir: pc.dir, w: pc.w, arms: 'push' }); }
    drive(g, t, 177, '#1e4ea8', 22, 1, 1.1, 120);      // (a car going round the car park: 4.5 m)
    // a trolley rolling off (further when you tap)
    const tx = 214 + (k > 0.05 ? p * 60 : wob(t, 1, 3)); fig(g, tx - 14, 192, 36, { ...RONNIE, la: 1.35, ra: 1.25, dir: 1, step: wob(t, 5, 0.5), mouth: Math.sin(t * 5) > 0 ? 'open' : 'smile' }); g.strokeStyle = '#8a929c'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(tx, 172); g.lineTo(tx + 22, 172); g.lineTo(tx + 18, 184); g.lineTo(tx + 4, 184); g.closePath(); g.stroke(); g.beginPath(); g.moveTo(tx, 172); g.lineTo(tx - 6, 166); g.stroke();
    g.fillStyle = '#222'; for (const d of [6, 18]) { g.beginPath(); g.arc(tx + d, 188, 2.2, 0, 7); g.fill(); } g.fillStyle = '#39ff14'; rr(g, tx + 4, 164, 6, 9, 1); g.fill(); g.fillStyle = '#d9a35a'; g.beginPath(); g.ellipse(tx + 15, 169, 6, 3, 0, 0, 7); g.fill();
    car(g, 30, 199, '#b8bcc4', 1.26); car(g, 292, 197, '#f2f2f2', 1.22);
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
        if (v < 0.56) { const x = -20 + (v / 0.56) * 180, w = (t * (180 / (0.56 * P))) / (h * 0.32) * Math.PI; side(g, L, x, 180, h, { dir: 1, w }); }
        else { const q = (v - 0.56) / 0.22; g.save(); g.beginPath(); g.rect(142, 0, 36, 180); g.clip(); g.globalAlpha = Math.max(0, 1 - Math.max(0, q - 0.55) / 0.45);
          front(g, L, 160, 180 - q * 14, h * (1 - q * 0.12), { back: true, bob: Math.abs(Math.sin(q * 12)) * -1, la: 0.2, ra: 0.2 }); g.restore(); } } }
  },
  bedroom(g, W, H, { t }) {
    // Ronnie sat up in bed, gaming (raging a bit)
    { const rage = Math.sin(t * 1.3) > 0.6, bo = rage ? Math.abs(Math.sin(t * 14)) * 3 : Math.abs(Math.sin(t * 2.4)) * 0.8, rh = fig(g, 118, 158 - bo, 76, { ...RONNIE, la: -0.9 + Math.sin(t * 9) * 0.04, ra: -0.9 - Math.sin(t * 9) * 0.04, dir: 1, mouth: rage ? 'open' : 'flat', brows: rage ? 1 : 0 });
      g.fillStyle = '#1a1a1a'; rr(g, (rh.l[0] + rh.r[0]) / 2 - 9, rh.l[1] - 4, 18, 8, 3); g.fill(); g.fillStyle = '#e53935'; g.fillRect((rh.l[0] + rh.r[0]) / 2 + 3, rh.l[1] - 2, 2, 2);
      if (rage) shout(g, 'LAG!', 84, 96, 12, '#fff'); }
    g.fillStyle = '#5a3a22'; g.fillRect(16, 104, 12, 66); g.fillStyle = '#f2f2f2'; rr(g, 26, 108, 44, 20, 8); g.fill(); g.fillStyle = '#1e4ea8'; rr(g, 26, 122, 150, 40, 10); g.fill(); g.fillStyle = 'rgba(255,255,255,0.15)'; for (let x = 40; x < 170; x += 22) g.fillRect(x, 122, 8, 40); g.fillStyle = '#3a2214'; g.fillRect(170, 128, 10, 42);
    g.fillStyle = '#8a5a2e'; g.fillRect(100, 160, 50, 4);
    g.save(); g.beginPath(); g.rect(26, 22, 62, 48); g.clip(); g.strokeStyle = 'rgba(170,200,255,0.55)'; g.lineWidth = 1; for (let i = 0; i < 14; i++) { const x = 26 + (i * 23 % 62), y = 22 + ((t * 70 + i * 37) % 60); g.beginPath(); g.moveTo(x, y); g.lineTo(x - 2, y + 6); g.stroke(); } g.restore();
    g.fillStyle = '#f2f2f2'; rr(g, 150, 170, 12, 13, 2); g.fill(); g.fillStyle = '#034694'; g.fillRect(150, 174, 12, 3); steam(g, 156, 168, t, 3, 0.7, 0.5);      // (a brew going cold)
  },
  grid(g, W, H, { t }) {
    fig(g, 248, 176, 74, { ...RONNIE, la: Math.PI / 2 + Math.sin(t * 1.3) * 0.06, ra: Math.PI / 2 - Math.sin(t * 1.3) * 0.06, mouth: 'flat', eyes: 0.9 });      // (Ronnie, T-posing, as you do on a test map)
    g.lineWidth = 2.5; for (const [dx, dy, c] of [[22, 0, '#e53935'], [0, -22, '#43a047'], [-12, 9, '#1e88e5']]) { g.strokeStyle = c; g.beginPath(); g.moveTo(60, 180); g.lineTo(60 + dx, 180 + dy); g.stroke(); }
    g.fillStyle = '#111'; g.font = '900 9px ui-monospace, Menlo, monospace'; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText(`fps ${58 + Math.round(Math.sin(t * 3) * 2)}`, 8, 192);
  },
};
const MODE_LIFE = {};      // (the game-mode pictures move by themselves now: MODE_ART)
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

window.__howto = { drawHowPic, drawArt, life: (g, kind, id, st) => { const lf = (kind === 'place' ? PLACE_LIFE : MODE_LIFE)[id]; if (lf) { g.save(); lf(g, 320, 200, { t: 0, k: 0, p: 0, v: id, ...st }); g.restore(); } }, parts: { fig, burger, pint, car, RONNIE, SK }, MODE_IDS: Object.keys(MODE_ART), films: () => Object.fromEntries(Object.entries(MODE_ART).filter(([, f]) => f.shots).map(([k, f]) => [k, { shots: f.shots, T: f.T }])), PLACE_IDS: Object.keys(PLACE_ART) };
})();
