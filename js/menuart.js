// MENU ART: what every game mode's own screens (end cards, scoreboards, the vote, the receipt...) draw with.
//  - ICONS: one set of drawn shapes (24x24 paths) for the page (svg()) and canvas screens (icon()): screens use these,
//    not emoji (an iPhone draws no big emoji on a canvas, and the owner wanted fewer)
//  - each mode's look on a canvas: Imposter's case file (paper, stamps, crime-scene tape, polaroids, chalk tallies),
//    Prop Hunt's fairground (striped tent, marquee bulbs, tickets), and the shared chunky button
//  - theme(mode): which look a mode wears (the page's [data-mt] styles in index.html's MODE THEMES block)
export const ICONS = {
  play: 'M7 4.6v14.8a1.1 1.1 0 0 0 1.7.9l11.6-7.4a1.1 1.1 0 0 0 0-1.8L8.7 3.7A1.1 1.1 0 0 0 7 4.6z',
  home: 'M12 2.8 1.8 11.6l1.3 1.5L5 11.5V21h5.5v-6h3v6H19v-9.5l1.9 1.6 1.3-1.5z',
  back: 'M9.5 4.5 2.5 11l7 6.5V13h5a4.5 4.5 0 0 1 4.5 4.5V20h2.5v-2.5A7 7 0 0 0 14.5 10.5h-5z',
  crown: 'M2.5 7.5 7 11.5 12 4l5 7.5 4.5-4-2 11.5h-15zM4.8 20.5h14.4v2H4.8z',
  check: 'M9.2 15.6 4.9 11.3 2.8 13.4l6.4 6.4L21.2 7.8l-2.1-2.1z',
  cross: 'M6.3 4.2 12 9.9l5.7-5.7 2.1 2.1-5.7 5.7 5.7 5.7-2.1 2.1-5.7-5.7-5.7 5.7-2.1-2.1 5.7-5.7-5.7-5.7z',
  wait: 'M6 2h12v2.5h-1.2v2.2c0 1.9-1.1 3.7-2.9 5.3 1.8 1.6 2.9 3.4 2.9 5.3v2.2H18V22H6v-2.5h1.2v-2.2c0-1.9 1.1-3.7 2.9-5.3C8.3 10.4 7.2 8.6 7.2 6.7V4.5H6zm3.7 2.5v2.2c0 1 .8 2.3 2.3 3.5 1.5-1.2 2.3-2.5 2.3-3.5V4.5zM12 14c-1.5 1.2-2.3 2.4-2.3 3.4h4.6c0-1-.8-2.2-2.3-3.4z',
  hand: 'M8 11V4.5a1.5 1.5 0 0 1 3 0V10h.6V3a1.5 1.5 0 0 1 3 0v7h.6V4.5a1.5 1.5 0 0 1 3 0V14c0 4.4-3 8-7.2 8-3 0-4.9-1.6-6.4-4.2L2.6 13a1.5 1.5 0 0 1 2.5-1.6L7.4 14V11z',
  knife: 'M21.6 2.4c-5.4 1.4-9.7 5.2-12.3 10.3l2 2C16.4 12.1 20.2 7.8 21.6 2.4zM8.2 13.8l2 2-1.7 1.7.9.9-3.5 3.5a1.4 1.4 0 0 1-2-2L7.4 16.4l.9.9z',
  ghost: 'M12 2a8 8 0 0 0-8 8v12l2.7-2 2.6 2 2.7-2 2.7 2 2.6-2 2.7 2V10a8 8 0 0 0-8-8zM9 8.3a1.7 1.7 0 1 1 0 3.4 1.7 1.7 0 0 1 0-3.4zm6 0a1.7 1.7 0 1 1 0 3.4 1.7 1.7 0 0 1 0-3.4z',
  star: 'M12 1.8l3.1 6.6 7.2.8-5.4 4.9 1.5 7.1L12 17.6l-6.4 3.6 1.5-7.1L1.7 9.2l7.2-.8z',
  trophy: 'M6.5 2.5h11v2H21v3.2a5 5 0 0 1-4.7 5 5.2 5.2 0 0 1-3.1 3.1V18h3.3v3.5H7.5V18h3.3v-2.2a5.2 5.2 0 0 1-3.1-3.1A5 5 0 0 1 3 7.7V4.5h3.5zM5.2 6.7v1a2.8 2.8 0 0 0 1.4 2.4c-.1-.5-.1-1-.1-1.5V6.7zm13.6 0h-1.3v1.9c0 .5 0 1-.1 1.5a2.8 2.8 0 0 0 1.4-2.4z',
  target: 'M12 2a10 10 0 1 1 0 20 10 10 0 0 1 0-20zm0 3a7 7 0 1 0 0 14 7 7 0 0 0 0-14zm0 3a4 4 0 1 1 0 8 4 4 0 0 1 0-8zm0 2.5a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3z',
  eye: 'M12 5C6.5 5 2.7 9.2 1.3 12c1.4 2.8 5.2 7 10.7 7s9.3-4.2 10.7-7C21.3 9.2 17.5 5 12 5zm0 2.8a4.2 4.2 0 1 1 0 8.4 4.2 4.2 0 0 1 0-8.4zm0 2.4a1.8 1.8 0 1 0 0 3.6 1.8 1.8 0 0 0 0-3.6z',
  hide: 'M3 4.3 4.3 3l16.7 16.7-1.3 1.3-3.2-3.2A11.6 11.6 0 0 1 12 19C6.5 19 2.7 14.8 1.3 12a13.4 13.4 0 0 1 4.2-5.2zM12 5c5.5 0 9.3 4.2 10.7 7a13 13 0 0 1-2.9 3.9L8.4 4.5A11 11 0 0 1 12 5z',
  bell: 'M12 2a1.6 1.6 0 0 0-1.6 1.6v.7A6.2 6.2 0 0 0 5.8 10.3v4.9L3.6 17.6v1.2h16.8v-1.2l-2.2-2.4v-4.9a6.2 6.2 0 0 0-4.6-6v-.7A1.6 1.6 0 0 0 12 2zm-2.3 18a2.3 2.3 0 0 0 4.6 0z',
  horn: 'M2.5 9.5h4L15.5 4v16L6.5 14.5h-1L6.8 20H4.3L3 14.5h-.5zM17.5 8.2a5 5 0 0 1 0 7.6V8.2z',
  bolt: 'M13.5 1.5 3.8 13.6h6.4l-1.7 8.9 9.7-12.1h-6.4z',
  flame: 'M12.4 1.5c.6 3.7 4.6 5.6 4.6 11.1a5 5 0 0 1-10 0c0-2.5 1.1-4 2.4-5.1.1 1.9.9 3 2 3.6-.3-3.2-.4-6.3 1-9.6z',
  heart: 'M12 21.3S3.3 15.8 3.3 9.6A4.6 4.6 0 0 1 12 7.1a4.6 4.6 0 0 1 8.7 2.5c0 6.2-8.7 11.7-8.7 11.7z',
  skull: 'M12 2C7 2 3.5 5.4 3.5 10c0 2.6 1.2 4.6 3 5.8V19h2.3v-1.8h1.7V19h3v-1.8h1.7V19h2.3v-3.2c1.8-1.2 3-3.2 3-5.8C20.5 5.4 17 2 12 2zM8.5 9a2 2 0 1 1 0 4 2 2 0 0 1 0-4zm7 0a2 2 0 1 1 0 4 2 2 0 0 1 0-4zM12 13.5l1.2 2h-2.4z',
  bomb: 'M10 7.5a7 7 0 1 1 0 14 7 7 0 0 1 0-14zM15.2 7l1.6-1.6 1.8 1.8-1.6 1.6zM18 3.8l1-1 .9.9-1 1zm2 2.2h1.6v1.3H20zM17.8 1.4h1.3V3h-1.3zM7.5 11.5a3 3 0 0 0-2.3 2.3h1.6a1.6 1.6 0 0 1 .7-.7z',
  clock: 'M12 2a10 10 0 1 1 0 20 10 10 0 0 1 0-20zm0 2.4a7.6 7.6 0 1 0 0 15.2 7.6 7.6 0 0 0 0-15.2zM11 6.5h2v5l3.6 2.1-1 1.7L11 12.6z',
  medal: 'M7 2h4l1 3.5L13 2h4l-3.2 7.1A6.5 6.5 0 1 1 10.2 9.1zm5 9.2a4.3 4.3 0 1 0 0 8.6 4.3 4.3 0 0 0 0-8.6z',
  ballot: 'M3.5 12.5h17V21h-17zM7.5 3.5h9v8h-9zm2 3.5 1.6 1.6 3.3-3.3.9.9-4.2 4.2-2.5-2.5z',
  film: 'M2.5 5.5h19v13h-19zm1.7 1.7v1.6h1.6V7.2zm0 3.3v1.6h1.6v-1.6zm0 3.4V15.5h1.6v-1.6zm14 -6.7v1.6h1.6V7.2zm0 3.3v1.6h1.6v-1.6zm0 3.4V15.5h1.6v-1.6zM7.5 7.2v9.6h9V7.2z',
  grill: 'M3 9h18a9 9 0 0 1-18 0zm2 11.5 2.5-4h1.8l-2.5 4zm12 0-2.5-4h1.8l2.5 4zM8 2.5c1 1.2-.8 2.3 0 4H6.6c-.8-1.7 1-2.8 0-4zm4.7 0c1 1.2-.8 2.3 0 4h-1.4c-.8-1.7 1-2.8 0-4zm4.7 0c1 1.2-.8 2.3 0 4H16c-.8-1.7 1-2.8 0-4z',
  pint: 'M5 3h14l-1.6 17.2A2 2 0 0 1 15.4 22H8.6a2 2 0 0 1-2-1.8zm2.2 2.2.4 4h8.8l.4-4z',
  glove: 'M7 6.5A4.5 4.5 0 0 1 11.5 2h3A5.5 5.5 0 0 1 20 7.5v5a5.5 5.5 0 0 1-5.5 5.5H9l-.5 2h-4l-.3-3A6 6 0 0 1 3 13.2V10a3 3 0 0 1 4-2.8zM3 21.2h9V23H3z',
  cart: 'M1.5 3h3.2l.8 3h15l-2.4 8.5H8l.4 1.5h10.1v2H6.9L3.1 5H1.5zM8.5 19.5a1.6 1.6 0 1 1 0 3.2 1.6 1.6 0 0 1 0-3.2zm8.5 0a1.6 1.6 0 1 1 0 3.2 1.6 1.6 0 0 1 0-3.2z',
  map: 'M2.5 5.2 8.5 3l7 2.5 6-2.2v15.5l-6 2.2-7-2.5-6 2.2zm6.8.3v12.4l5.4 1.9V7.4z',
};
const esc = (s) => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
// an icon on the page: <svg> in the text's own colour, the size of the text
export const svg = (name, cls = '') => ICONS[name] ? `<svg class="ic${cls ? ' ' + esc(cls) : ''}" viewBox="0 0 24 24" aria-hidden="true"><path fill-rule="evenodd" d="${ICONS[name]}"/></svg>` : '';
// which look a mode's screens wear
export function theme(mode) {
  const m = String(mode || '');
  if (/^imposter/.test(m)) return 'imp'; if (m === 'prophunt') return 'ph'; if (m === 'snd' || m === 'gungame') return 'sd'; if (/^boss/.test(m)) return 'boss'; if (m === 'fives' || m === 'salad' || m === 'trolley') return 'sweep';
  if (/^runpub/.test(m)) return 'rp'; if (m === 'nights') return 'imp'; if (m === 'bbq') return 'bbq'; if (m === 'date') return 'dn'; if (/^bulkoff/.test(m)) return 'eat'; if (m === 'sweep') return 'sweep';
  return 'roam';
}

// ---------------------------------------------------------------- the canvas bits
const P2 = {};
export function icon(g, name, x, y, s, col) {
  if (!ICONS[name]) return; const p = P2[name] || (P2[name] = new Path2D(ICONS[name]));
  g.save(); g.translate(x - s / 2, y - s / 2); g.scale(s / 24, s / 24); g.fillStyle = col; g.fill(p, 'evenodd'); g.restore();
}
export function rr(g, x, y, w, h, r) { r = Math.max(0, Math.min(r, w / 2, h / 2)); g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
export const FONT = '"Arial Black", Arial, sans-serif', MONO = '"Courier New", Courier, monospace';
// writing that always fits (smaller until it does), with an optional dark edge
export function say(g, s, x, y, { size = 20, col = '#fff', align = 'center', maxW = 470, font = FONT, weight = 900, edge = 0, edgeCol = 'rgba(0,0,0,0.8)', base = 'middle' } = {}) {
  s = String(s); g.textAlign = align; g.textBaseline = base; let f = size; do { g.font = `${weight} ${f}px ${font}`; if (g.measureText(s).width <= maxW || f <= 8) break; f -= 1; } while (true);
  if (edge) { g.lineJoin = 'round'; g.lineWidth = edge; g.strokeStyle = edgeCol; g.strokeText(s, x, y); } g.fillStyle = col; g.fillText(s, x, y); return f;
}
// a small random speckle, made once, laid over paper, wood and chalk so they don't look flat
let NOISE = null;
function noise() { if (NOISE) return NOISE; const c = document.createElement('canvas'); c.width = c.height = 96; const x = c.getContext('2d'); let s = 7;
  const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 900; i++) { const v = rnd(); x.fillStyle = v < 0.5 ? `rgba(0,0,0,${0.05 + rnd() * 0.08})` : `rgba(255,255,255,${0.04 + rnd() * 0.07})`; x.fillRect(rnd() * 96, rnd() * 96, 1 + (rnd() < 0.2), 1 + (rnd() < 0.2)); }
  return (NOISE = c); }
export function grain(g, x, y, w, h, alpha = 1) { const p = g.createPattern(noise(), 'repeat'); g.save(); g.globalAlpha *= alpha; g.fillStyle = p; g.fillRect(x, y, w, h); g.restore(); }
// a static background drawn once and kept (the screens redraw every frame: only what moves is drawn each time)
const LAYERS = new Map();
export function layer(key, w, h, paint) { let c = LAYERS.get(key); if (!c) { c = document.createElement('canvas'); c.width = w; c.height = h; paint(c.getContext('2d'), w, h); LAYERS.set(key, c); if (LAYERS.size > 60) LAYERS.delete(LAYERS.keys().next().value); } return c; }
// ---- the case file (Imposter)
export function paper(g, x, y, w, h, { col = '#eadbb6', r = 6, shadow = true } = {}) {
  if (shadow) { g.save(); g.shadowColor = 'rgba(0,0,0,0.55)'; g.shadowBlur = 14; g.shadowOffsetY = 5; g.fillStyle = col; rr(g, x, y, w, h, r); g.fill(); g.restore(); }
  const gr = g.createLinearGradient(x, y, x + w, y + h); gr.addColorStop(0, col); gr.addColorStop(1, shade(col, -0.12)); g.fillStyle = gr; rr(g, x, y, w, h, r); g.fill();
  g.save(); rr(g, x, y, w, h, r); g.clip(); grain(g, x, y, w, h, 1.4);
  const v = g.createRadialGradient(x + w / 2, y + h / 2, Math.min(w, h) * 0.3, x + w / 2, y + h / 2, Math.max(w, h) * 0.75); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(60,30,0,0.22)'); g.fillStyle = v; g.fillRect(x, y, w, h); g.restore();
}
export function shade(hex, k) { const v = parseInt(String(hex).slice(1, 7), 16), f = (c) => Math.max(0, Math.min(255, Math.round(k < 0 ? c * (1 + k) : c + (255 - c) * k))); return '#' + [v >> 16, (v >> 8) & 255, v & 255].map(f).map(n => n.toString(16).padStart(2, '0')).join(''); }
// a rubber stamp: a double box, the word, a little ink missing; tilted. (Drawn once into a picture and kept: the
// screens redraw every frame, and the worn flecks are dozens of little circles)
let MEASURE = null;
export function stamp(g, s, x, y, { size = 40, col = '#c4161c', rot = -0.2, paperCol = '#eadbb6', alpha = 0.88 } = {}) {
  const m = MEASURE || (MEASURE = document.createElement('canvas').getContext('2d')); m.font = `900 ${size}px ${FONT}`;
  const w = m.measureText(s).width + size * 0.7, h = size * 1.35, pad = Math.ceil(size * 0.2), cw = Math.ceil(w + pad * 2), ch = Math.ceil(h + pad * 2);
  const pic = layer(`stamp|${s}|${size}|${col}|${paperCol}|${alpha}`, cw, ch, (q) => { q.translate(cw / 2, ch / 2); q.globalAlpha = alpha; q.font = `900 ${size}px ${FONT}`;
    q.strokeStyle = col; q.lineWidth = Math.max(3, size * 0.09); rr(q, -w / 2, -h / 2, w, h, size * 0.14); q.stroke(); q.lineWidth = Math.max(1.5, size * 0.035); rr(q, -w / 2 + size * 0.16, -h / 2 + size * 0.16, w - size * 0.32, h - size * 0.32, size * 0.08); q.stroke();
    q.fillStyle = col; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText(s, 0, size * 0.05);
    q.globalAlpha = 0.55; q.fillStyle = paperCol; let k = s.length * 13 + 3; const rnd = () => ((k = (k * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < 70; i++) { const px = (rnd() - 0.5) * w, py = (rnd() - 0.5) * h, r = 0.6 + rnd() * size * 0.045; q.beginPath(); q.arc(px, py, r, 0, 7); q.fill(); } });
  g.save(); g.translate(x, y); g.rotate(rot); g.drawImage(pic, -cw / 2, -ch / 2); g.restore(); return w;
}
// crime-scene tape across, from one point to another
export function tape(g, x1, y1, x2, y2, { w = 26, text = 'CRIME SCENE · DO NOT CROSS · ', col = '#ffd21a', ink = '#111' } = {}) {
  const len = Math.hypot(x2 - x1, y2 - y1); g.save(); g.translate(x1, y1); g.rotate(Math.atan2(y2 - y1, x2 - x1));
  g.shadowColor = 'rgba(0,0,0,0.45)'; g.shadowBlur = 6; g.shadowOffsetY = 3; g.fillStyle = col; g.fillRect(0, -w / 2, len, w); g.shadowColor = 'transparent';
  g.fillStyle = ink; g.fillRect(0, -w / 2, len, 2.5); g.fillRect(0, w / 2 - 2.5, len, 2.5);
  g.font = `900 ${Math.round(w * 0.5)}px ${FONT}`; g.textBaseline = 'middle'; g.textAlign = 'left'; const tw = g.measureText(text).width; for (let x = 6; x < len; x += tw) g.fillText(text, x, 1);
  g.restore();
}
// a polaroid of someone, tilted, with a caption written on it
export function polaroid(g, img, cx, cy, w, { rot = -0.06, caption = '', capCol = '#222', ring = null } = {}) {
  const h = w * 1.2; g.save(); g.translate(cx, cy); g.rotate(rot);
  g.shadowColor = 'rgba(0,0,0,0.5)'; g.shadowBlur = 10; g.shadowOffsetY = 4; g.fillStyle = '#f7f4ec'; g.fillRect(-w / 2, -h / 2, w, h); g.shadowColor = 'transparent';
  const p = w * 0.08, iw = w - p * 2; g.fillStyle = '#2a2a2a'; g.fillRect(-w / 2 + p, -h / 2 + p, iw, iw);
  if (img && img.complete && img.naturalWidth) g.drawImage(img, -w / 2 + p, -h / 2 + p, iw, iw);
  const sh = g.createLinearGradient(-w / 2, -h / 2, w / 2, h / 2); sh.addColorStop(0, 'rgba(255,255,255,0.18)'); sh.addColorStop(0.5, 'rgba(255,255,255,0)'); g.fillStyle = sh; g.fillRect(-w / 2 + p, -h / 2 + p, iw, iw);
  if (ring) { g.strokeStyle = ring; g.lineWidth = Math.max(3, w * 0.035); g.beginPath(); g.ellipse(0, -h / 2 + p + iw / 2, iw * 0.52, iw * 0.47, 0.2, 0, 7); g.stroke(); }
  if (caption) say(g, caption, 0, h / 2 - (h - iw - p) / 2 + 1, { size: Math.round(w * 0.13), col: capCol, maxW: w - 10, font: MONO, weight: 700 });
  g.restore();
}
// a paper clip over the top edge
export function clip(g, x, y, h = 46, col = '#b9bec6') { g.save(); g.translate(x, y); g.strokeStyle = 'rgba(0,0,0,0.35)'; g.lineWidth = 6; const path = () => { g.beginPath(); g.moveTo(0, h * 0.75); g.lineTo(0, 6); g.arc(6, 6, 6, Math.PI, 0); g.lineTo(12, h); g.arc(5, h, 7, 0, Math.PI); g.lineTo(-2, 12); }; g.translate(1.5, 2); path(); g.stroke(); g.translate(-1.5, -2); g.strokeStyle = col; g.lineWidth = 3.2; path(); g.stroke(); g.restore(); }
// chalk tally marks: gates of five
export function tally(g, n, x, y, h, col = '#fff', gap = null) {
  g.save(); g.strokeStyle = col; g.lineCap = 'round'; g.lineWidth = Math.max(2, h * 0.14); const s = gap || h * 0.28; let cx = x;
  for (let i = 0; i < n; i++) { const k = i % 5; if (k < 4) { const wob = ((i * 7) % 5 - 2) * 0.6; g.beginPath(); g.moveTo(cx + wob, y); g.lineTo(cx - wob, y + h); g.stroke(); cx += s; } else { g.beginPath(); g.moveTo(cx - s * 4.3, y + h * 0.8); g.lineTo(cx - s * 0.1, y + h * 0.15); g.stroke(); cx += s * 1.2; } }
  g.restore(); return cx - x;
}
// a hand-drawn marker ring round something
export function ring(g, x, y, w, h, col = '#e0161c', lw = 4) { g.save(); g.strokeStyle = col; g.lineWidth = lw; g.lineCap = 'round'; g.beginPath(); g.ellipse(x + w / 2, y + h / 2, w / 2 + 6, h / 2 + 5, -0.03, 0.25, Math.PI * 2 + 0.05); g.stroke(); g.restore(); }
// ---- the fairground (Prop Hunt)
// a striped tent top along the top edge, its scalloped hem
export function tent(g, x, y, w, h, cols = ['#d62828', '#fff3dc']) {
  const n = Math.max(6, Math.round(w / 40)), sw = w / n; g.save();
  for (let i = 0; i < n; i++) { g.fillStyle = cols[i % 2]; g.beginPath(); g.moveTo(x + i * sw, y); g.lineTo(x + (i + 1) * sw, y); g.lineTo(x + (i + 1) * sw, y + h); g.arc(x + i * sw + sw / 2, y + h, sw / 2, 0, Math.PI); g.closePath(); g.fill(); }
  const sh = g.createLinearGradient(0, y, 0, y + h + sw / 2); sh.addColorStop(0, 'rgba(0,0,0,0.35)'); sh.addColorStop(0.4, 'rgba(0,0,0,0)'); sh.addColorStop(1, 'rgba(0,0,0,0.25)'); g.fillStyle = sh; g.fillRect(x, y, w, h + sw / 2);
  g.restore();
}
// light bulbs round a rounded box: they chase round (t: seconds)
export function bulbs(g, x, y, w, h, r, t = 0, { gap = 24, size = 4.5, on = '#ffe9a8', off = '#7a5a20' } = {}) {
  const per = 2 * (w + h - 4 * r) + 2 * Math.PI * r, n = Math.max(8, Math.round(per / gap)), step = per / n, chase = Math.floor(t * 6), R = Math.ceil(size * 3);
  const glowOn = layer(`bulb|${on}|${size}`, R * 2, R * 2, (q) => { const gr = q.createRadialGradient(R, R, 0, R, R, R); gr.addColorStop(0, on); gr.addColorStop(size / R, on); gr.addColorStop(size / R + 0.05, 'rgba(255,220,140,0.45)'); gr.addColorStop(1, 'rgba(255,220,140,0)'); q.fillStyle = gr; q.fillRect(0, 0, R * 2, R * 2); });
  const glowOff = layer(`bulb|${off}|${size}|off`, R * 2, R * 2, (q) => { q.fillStyle = off; q.beginPath(); q.arc(R, R, size * 0.85, 0, 7); q.fill(); });
  for (let i = 0; i < n; i++) { let d = i * step, px, py; const L = [w - 2 * r, Math.PI * r / 2, h - 2 * r, Math.PI * r / 2, w - 2 * r, Math.PI * r / 2, h - 2 * r, Math.PI * r / 2];
    let seg = 0; while (seg < 7 && d > L[seg]) { d -= L[seg]; seg++; }
    const arc = (cx, cy, a0) => { const a = a0 + d / r; return [cx + Math.cos(a) * r, cy + Math.sin(a) * r]; };
    if (seg === 0) [px, py] = [x + r + d, y]; else if (seg === 1) [px, py] = arc(x + w - r, y + r, -Math.PI / 2); else if (seg === 2) [px, py] = [x + w, y + r + d]; else if (seg === 3) [px, py] = arc(x + w - r, y + h - r, 0);
    else if (seg === 4) [px, py] = [x + w - r - d, y + h]; else if (seg === 5) [px, py] = arc(x + r, y + h - r, Math.PI / 2); else if (seg === 6) [px, py] = [x, y + h - r - d]; else [px, py] = arc(x + r, y + r, Math.PI);
    const lit = (i + chase) % 3 !== 0, sp = lit ? glowOn : glowOff; g.drawImage(sp, px - sp.width / 2, py - sp.height / 2); }
}
// a ribbon banner with folded tails
export function ribbon(g, s, cx, cy, w, { h = 44, col = '#c8102e', ink = '#fff', size = 24 } = {}) {
  const dk = shade(col, -0.35), x = cx - w / 2, t = h * 0.7; g.save();
  g.fillStyle = dk; for (const sd of [-1, 1]) { const ex = sd < 0 ? x - t : x + w + t, ix = sd < 0 ? x + t * 0.6 : x + w - t * 0.6; g.beginPath(); g.moveTo(ix, cy - h / 2 + 8); g.lineTo(ex, cy - h / 2 + 8); g.lineTo(ex + sd * -t * 0.45, cy + 4); g.lineTo(ex, cy + h / 2 + 8); g.lineTo(ix, cy + h / 2 + 8); g.closePath(); g.fill(); }
  g.shadowColor = 'rgba(0,0,0,0.45)'; g.shadowBlur = 8; g.shadowOffsetY = 3; const gr = g.createLinearGradient(0, cy - h / 2, 0, cy + h / 2); gr.addColorStop(0, shade(col, 0.15)); gr.addColorStop(1, shade(col, -0.15)); g.fillStyle = gr; g.fillRect(x, cy - h / 2, w, h); g.shadowColor = 'transparent';
  g.fillStyle = 'rgba(255,255,255,0.25)'; g.fillRect(x, cy - h / 2 + 3, w, 2); g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(x, cy + h / 2 - 5, w, 2);
  say(g, s, cx, cy + 1, { size, col: ink, maxW: w - 24, edge: 0 }); g.restore();
}
// a ticket: notched ends, a dashed tear line near the left
export function ticket(g, x, y, w, h, { col = '#fff3dc', edge = '#c8102e' } = {}) {
  const n = Math.min(8, h * 0.28); g.save(); g.beginPath(); g.moveTo(x, y); g.lineTo(x + w, y); g.lineTo(x + w, y + h / 2 - n); g.arc(x + w, y + h / 2, n, -Math.PI / 2, Math.PI / 2, true); g.lineTo(x + w, y + h); g.lineTo(x, y + h); g.lineTo(x, y + h / 2 + n); g.arc(x, y + h / 2, n, Math.PI / 2, -Math.PI / 2, true); g.closePath();
  g.shadowColor = 'rgba(0,0,0,0.4)'; g.shadowBlur = 5; g.shadowOffsetY = 2; g.fillStyle = col; g.fill(); g.shadowColor = 'transparent'; g.strokeStyle = edge; g.lineWidth = 1.5; g.stroke(); g.restore();
}
// a rosette (an award): ribbons under a pleated disc
export function rosette(g, x, y, r, col = '#c8102e', label = '') {
  g.save(); const dk = shade(col, -0.3);
  for (const sd of [-1, 1]) { g.fillStyle = sd < 0 ? col : dk; g.beginPath(); g.moveTo(x + sd * r * 0.15, y); g.lineTo(x + sd * r * 0.85, y + r * 1.7); g.lineTo(x + sd * r * 0.5, y + r * 1.45); g.lineTo(x + sd * r * 0.2, y + r * 1.8); g.closePath(); g.fill(); }
  g.fillStyle = dk; g.beginPath(); for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2, rr2 = i % 2 ? r : r * 0.86; g.lineTo(x + Math.cos(a) * rr2, y + Math.sin(a) * rr2); } g.closePath(); g.fill();
  g.fillStyle = col; g.beginPath(); g.arc(x, y, r * 0.72, 0, 7); g.fill(); g.fillStyle = '#fff8e0'; g.beginPath(); g.arc(x, y, r * 0.5, 0, 7); g.fill();
  if (label) say(g, label, x, y + 1, { size: Math.round(r * 0.55), col: dk, maxW: r }); else icon(g, 'star', x, y, r * 0.75, dk);
  g.restore();
}
// a chunky button with a lip under it, an icon and its words
export function button(g, b, label, { ic = null, bg = '#2e7d32', ink = '#fff', lip = null, edge = 'rgba(0,0,0,0.6)', size = 22, r = 14 } = {}) {
  const lp = lip || shade(bg, -0.4); g.save();
  g.fillStyle = lp; rr(g, b.x, b.y + 5, b.w, b.h, r); g.fill();
  const gr = g.createLinearGradient(0, b.y, 0, b.y + b.h); gr.addColorStop(0, shade(bg, 0.12)); gr.addColorStop(1, shade(bg, -0.08)); g.fillStyle = gr; rr(g, b.x, b.y, b.w, b.h, r); g.fill();
  g.fillStyle = 'rgba(255,255,255,0.18)'; rr(g, b.x + 4, b.y + 3, b.w - 8, b.h * 0.38, r * 0.7); g.fill();
  g.lineWidth = 3; g.strokeStyle = edge; rr(g, b.x, b.y, b.w, b.h, r); g.stroke();
  g.font = `900 ${size}px ${FONT}`; let f = size; const room = b.w - (ic ? size * 1.5 : 0) - 20; while (g.measureText(label).width > room && f > 11) { f--; g.font = `900 ${f}px ${FONT}`; }
  const tw = g.measureText(label).width, iw = ic ? f * 1.15 : 0, gap = ic ? f * 0.35 : 0, x0 = b.x + b.w / 2 - (tw + iw + gap) / 2, cy = b.y + b.h / 2 + 1;
  if (ic) icon(g, ic, x0 + iw / 2, cy, iw, ink);
  g.fillStyle = ink; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText(label, x0 + iw + gap, cy + 1); g.restore();
}
// a round face (a portrait), cropped to a circle, with a ring
export function face(g, img, x, y, r, { ring: rc = null, lw = 3, grey = false } = {}) {
  g.save(); g.beginPath(); g.arc(x, y, r, 0, 7); g.clip(); if (img && img.complete && img.naturalWidth) { if (grey) g.filter = 'grayscale(1) brightness(0.7)'; g.drawImage(img, x - r, y - r, r * 2, r * 2); g.filter = 'none'; } else { g.fillStyle = '#555'; g.fillRect(x - r, y - r, r * 2, r * 2); } g.restore();
  if (rc) { g.strokeStyle = rc; g.lineWidth = lw; g.beginPath(); g.arc(x, y, r, 0, 7); g.stroke(); }
}
