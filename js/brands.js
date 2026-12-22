// REAL BRANDS (the owner, 2026-12-06: anything that should be a proper brand is the real one, drawn by the game).
// Every logo is drawn here with the canvas (no logo files): the clutter's cans, bottles and crisp packets
// (levels/clutter.js), the Walkers bag and the Cadbury bar you eat (foodmodels.js: printed into their vertex
// colours with brandPrint), and the Guinness harp and wordmark on the pint (pint.js: from the print atlas below).
//   label(g, x, y, w, h, brand): one side of a can or bottle's label, drawn in a w x h box
//   walkersBag(g, w, h, flavour): a Walkers packet's front; cadburyWrapper(g, w, h): Dairy Milk's printed top
//   guinnessHarp(g, w, h, part) / guinnessWord(g, w, h): the gold harp, the cream GUINNESS
// THE PRINT ATLAS (brandAtlas, brandLambert, overlayPatch): what has to be sharp up close (the Guinness print on the
// glass, the Walkers bag's front) is one small shared picture, laid OVER the vertex colours where it's drawn (its
// alpha: the colours show through everywhere else). Everything else on those shapes points at a clear corner (NULL_UV)
// so the same material draws the whole thing: no extra draws, and the far shapes keep it too.
//   tinderFlame(g, x, y, s) / tiktokNote(g, x, y, s): the two apps' marks
//   lidlLogo(g, cx, cy, s): Lidl's square logo (the shop's signs, posters and bags)
import * as THREE from 'three';

const SCRIPT = '"Brush Script MT", "Segoe Script", "Lucida Handwriting", "Apple Chancery", cursive';
const SERIF = 'Georgia, "Times New Roman", "Liberation Serif", serif';
const SANS = '"Arial Black", Impact, "Helvetica Neue", Arial, sans-serif';
function text(g, s, x, y, size, col, { font = SANS, weight = 900, style = '', max = 0, stroke = null, lw = 0, align = 'center' } = {}) {
  g.font = `${style} ${weight} ${size}px ${font}`.trim(); g.textAlign = align; g.textBaseline = 'middle';
  if (stroke) { g.lineJoin = 'round'; g.lineWidth = lw; g.strokeStyle = stroke; max ? g.strokeText(s, x, y, max) : g.strokeText(s, x, y); }
  g.fillStyle = col; max ? g.fillText(s, x, y, max) : g.fillText(s, x, y);
}
function star(g, x, y, r, col, pts = 5, inner = 0.42) {
  g.fillStyle = col; g.beginPath();
  for (let i = 0; i < pts * 2; i++) { const a = -Math.PI / 2 + i * Math.PI / pts, k = i % 2 ? r * inner : r; g.lineTo(x + Math.cos(a) * k, y + Math.sin(a) * k); }
  g.closePath(); g.fill();
}

// ---- Lidl's logo: the blue square, the yellow disc in its red ring, LiDL across it in blue, leaning forward, the i's dot
// red; s is the square's side, centred on (cx, cy) (the shop's signs, posters and bakery bags, levels/supermarket.js; the
// bag for life, foods.js)
export function lidlLogo(g, cx, cy, s, bg = '#1e4ea8') {
  g.save(); g.translate(cx, cy);
  g.fillStyle = bg; g.beginPath(); if (g.roundRect) g.roundRect(-s / 2, -s / 2, s, s, s * 0.04); else g.rect(-s / 2, -s / 2, s, s); g.fill();
  g.fillStyle = '#ffd400'; g.beginPath(); g.arc(0, 0, s * 0.43, 0, 7); g.fill();
  g.strokeStyle = '#e53935'; g.lineWidth = s * 0.035; g.beginPath(); g.arc(0, 0, s * 0.43, 0, 7); g.stroke();
  const f = Math.round(s * 0.34); g.font = `900 ${f}px ${SANS}`; g.textBaseline = 'alphabetic'; g.textAlign = 'left';
  const wL = g.measureText('L').width, wD = g.measureText('D').width, st = f * 0.2, gap = f * 0.03, base = f * 0.36;
  g.transform(1, 0, -0.12, 1, 0, 0);      // (leaning forward a little)
  let x = -(wL * 2 + wD + st + gap * 3) / 2;
  g.fillStyle = bg; g.fillText('L', x, base); x += wL + gap;
  g.fillRect(x, base - f * 0.54, st, f * 0.54); g.fillStyle = '#e53935'; g.beginPath(); g.arc(x + st / 2, base - f * 0.72, st * 0.6, 0, 7); g.fill(); x += st + gap;
  g.fillStyle = bg; g.fillText('D', x, base); x += wD + gap; g.fillText('L', x, base);
  g.restore();
}

// ---- the Pepsi globe: red over a white wave over blue
export function pepsiGlobe(g, x, y, r) {
  g.save(); g.beginPath(); g.arc(x, y, r, 0, 7); g.clip();
  g.fillStyle = '#fff'; g.fillRect(x - r, y - r, r * 2, r * 2);
  g.fillStyle = '#e32934'; g.beginPath(); g.moveTo(x - r, y - r); g.lineTo(x + r, y - r); g.lineTo(x + r, y - r * 0.35); g.bezierCurveTo(x + r * 0.2, y - r * 0.05, x - r * 0.3, y - r * 0.6, x - r, y - r * 0.1); g.closePath(); g.fill();
  g.fillStyle = '#004b93'; g.beginPath(); g.moveTo(x - r, y + r); g.lineTo(x + r, y + r); g.lineTo(x + r, y + r * 0.05); g.bezierCurveTo(x + r * 0.3, y + r * 0.6, x - r * 0.2, y + r * 0.05, x - r, y + r * 0.35); g.closePath(); g.fill();
  g.restore();
}
// ---- Walkers: the yellow sun (a heart, rays round it) behind the red ribbon with the name on it
export function walkersLogo(g, x, y, s) {
  g.save(); g.translate(x, y); g.scale(s, s);
  g.fillStyle = '#ffd200';
  for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; g.save(); g.rotate(a); g.beginPath(); g.moveTo(-5, -30); g.lineTo(0, -44); g.lineTo(5, -30); g.fill(); g.restore(); }
  g.beginPath(); g.moveTo(0, 34); g.bezierCurveTo(-30, 14, -44, -4, -36, -22); g.bezierCurveTo(-28, -38, -6, -36, 0, -20); g.bezierCurveTo(6, -36, 28, -38, 36, -22); g.bezierCurveTo(44, -4, 30, 14, 0, 34); g.fill();
  // the ribbon: a red band, its folded ends tucked behind
  g.fillStyle = '#9a0c14'; for (const sx of [-1, 1]) { g.beginPath(); g.moveTo(sx * 42, -6); g.lineTo(sx * 58, -4); g.lineTo(sx * 52, 6); g.lineTo(sx * 58, 16); g.lineTo(sx * 42, 14); g.fill(); }
  g.fillStyle = '#e4002b'; g.beginPath(); g.moveTo(-48, -12); g.quadraticCurveTo(0, -20, 48, -12); g.lineTo(48, 10); g.quadraticCurveTo(0, 2, -48, 10); g.closePath(); g.fill();
  text(g, 'Walkers', 0, -3, 22, '#fff', { max: 90 });
  g.restore();
}
// ---- the Tinder flame (pink to orange)
export function tinderFlame(g, x, y, s, col = null) {      // (col: one colour, e.g. white on the app's pink)
  if (col) g.fillStyle = col; else { const gr = g.createLinearGradient(x, y - s, x, y + s); gr.addColorStop(0, '#ff7854'); gr.addColorStop(1, '#fd267d'); g.fillStyle = gr; }
  g.beginPath(); g.moveTo(x, y + s);
  g.bezierCurveTo(x - s * 0.85, y + s, x - s * 0.95, y + s * 0.1, x - s * 0.55, y - s * 0.35);
  g.bezierCurveTo(x - s * 0.5, y - s * 0.05, x - s * 0.3, y + s * 0.05, x - s * 0.22, y + s * 0.02);
  g.bezierCurveTo(x - s * 0.4, y - s * 0.55, x - s * 0.05, y - s * 0.95, x + s * 0.15, y - s);
  g.bezierCurveTo(x + s * 0.1, y - s * 0.6, x + s * 0.85, y - s * 0.35, x + s * 0.7, y + s * 0.35);
  g.bezierCurveTo(x + s * 0.6, y + s * 0.8, x + s * 0.3, y + s, x, y + s); g.fill();
}
// ---- the TikTok note: a cyan copy and a red copy just off it, the white note on top
export function tiktokNote(g, x, y, s) {
  const note = (dx, dy, col) => { g.save(); g.translate(x + dx, y + dy); g.strokeStyle = col; g.lineCap = 'round'; g.lineWidth = s * 0.22;
    g.beginPath(); g.moveTo(s * 0.12, -s * 0.85); g.lineTo(s * 0.12, s * 0.35); g.stroke();
    g.beginPath(); g.arc(-s * 0.18, s * 0.35, s * 0.3, -0.2, Math.PI * 1.85); g.stroke();
    g.beginPath(); g.moveTo(s * 0.12, -s * 0.85); g.quadraticCurveTo(s * 0.2, -s * 0.45, s * 0.62, -s * 0.42); g.stroke(); g.restore(); };
  note(-s * 0.07, -s * 0.05, '#25f4ee'); note(s * 0.07, s * 0.05, '#fe2c55'); note(0, 0, '#fff');
}

// ---- a can or bottle's label, one side of it: a w x h box (the drawing's own proportions: the caller squashes it to fit the wrap)
export const LABELS = {
  coke: { bg: '#e41e2b', draw(g, w, h) {
    g.strokeStyle = '#fff'; g.lineWidth = h * 0.06; g.beginPath(); g.moveTo(-w * 0.55, h * 0.3); g.bezierCurveTo(-w * 0.1, h * 0.05, w * 0.1, h * 0.45, w * 0.55, h * 0.2); g.stroke();      // the dynamic ribbon
    text(g, 'Coca-Cola', 0, -h * 0.08, h * 0.3, '#fff', { font: SCRIPT, weight: 700, style: 'italic', max: w * 0.92 }); } },
  stella: { bg: '#f4eedc', band: '#c9a227', draw(g, w, h) {
    g.fillStyle = '#c9a227'; g.beginPath(); g.arc(0, -h * 0.18, h * 0.16, Math.PI, 0); g.fill(); g.fillStyle = '#b8102e'; g.beginPath(); g.arc(0, -h * 0.18, h * 0.09, Math.PI, 0); g.fill();     // the horn crest's arch
    g.fillStyle = '#b8102e'; g.beginPath(); g.moveTo(-w * 0.46, -h * 0.12); g.quadraticCurveTo(0, -h * 0.2, w * 0.46, -h * 0.12); g.lineTo(w * 0.46, h * 0.12); g.quadraticCurveTo(0, h * 0.04, -w * 0.46, h * 0.12); g.closePath(); g.fill();
    text(g, 'Stella Artois', 0, -h * 0.02, h * 0.16, '#fff', { font: SERIF, weight: 700, style: 'italic', max: w * 0.84 });
    text(g, 'ANNO 1366', 0, h * 0.25, h * 0.09, '#c9a227', { font: SERIF, weight: 700, max: w * 0.6 }); } },
  pepsimax: { bg: '#05070c', draw(g, w, h) {
    const gr = g.createLinearGradient(0, h * 0.1, 0, h * 0.5); gr.addColorStop(0, 'rgba(26,63,168,0)'); gr.addColorStop(1, '#1a3fa8'); g.fillStyle = gr; g.fillRect(-w / 2, h * 0.1, w, h * 0.4);
    pepsiGlobe(g, -w * 0.26, -h * 0.18, h * 0.17);
    text(g, 'pepsi', w * 0.12, -h * 0.18, h * 0.2, '#fff', { font: 'Arial, sans-serif', weight: 700, max: w * 0.5 });
    text(g, 'MAX', 0, h * 0.18, h * 0.3, '#fff', { max: w * 0.8 }); } },
  fosters: { bg: '#1d4f9f', band: '#0d2f6a', draw(g, w, h) {
    g.fillStyle = '#c8102e'; g.beginPath(); g.arc(0, -h * 0.26, h * 0.12, 0, 7); g.fill(); text(g, 'F', 0, -h * 0.26, h * 0.16, '#f2b705', { font: SERIF, weight: 700 });
    text(g, "FOSTER'S", 0, h * 0.02, h * 0.24, '#f2b705', { style: 'italic', max: w * 0.92, stroke: '#c8102e', lw: h * 0.05 });
    text(g, 'LAGER', 0, h * 0.27, h * 0.1, '#fff', { max: w * 0.5 }); } },
  heineken: { bg: '#0b6b33', draw(g, w, h) {
    g.fillStyle = '#d8d8d0'; g.beginPath(); g.ellipse(0, 0, w * 0.47, h * 0.44, 0, 0, 7); g.fill();
    g.fillStyle = '#0b6b33'; g.beginPath(); g.ellipse(0, 0, w * 0.43, h * 0.4, 0, 0, 7); g.fill();
    star(g, 0, -h * 0.2, h * 0.12, '#e2001a');
    g.fillStyle = '#fff'; g.fillRect(-w * 0.42, -h * 0.04, w * 0.84, h * 0.2);
    text(g, 'Heineken', 0, h * 0.06, h * 0.16, '#111', { font: 'Arial, sans-serif', weight: 700, max: w * 0.8 }); } },
  newcastle: { bg: '#f2d98a', draw(g, w, h) {
    star(g, 0, h * 0.04, h * 0.34, '#1f4fa8', 5, 0.45); star(g, 0, h * 0.04, h * 0.2, '#ffd400', 5, 0.45);
    text(g, 'NEWCASTLE', 0, -h * 0.38, h * 0.12, '#b8102e', { max: w * 0.9 });
    text(g, 'BROWN ALE', 0, h * 0.4, h * 0.11, '#b8102e', { max: w * 0.9 }); } },
};
// draw one side of a label at (x, y) (its centre), w x h on the canvas; sx: how much the wrap squashes it across
export function label(g, x, y, w, h, key, sx = 1) {
  const L = LABELS[key]; g.save(); g.translate(x, y); g.scale(sx, 1); L.draw(g, w / sx, h); g.restore();
}

// ---- a Walkers packet's front (w x h, the bag's colour for the flavour, the logo, a pile of crisps, the flavour)
export const WALKERS = [['#d7141a', 'READY SALTED'], ['#0a9a4a', 'SALT & VINEGAR'], ['#1e5aa8', 'CHEESE & ONION'], ['#e8559a', 'PRAWN COCKTAIL']];
export function walkersBag(g, w, h, f = 0, { bg = true, pile = true } = {}) {
  const [col, name] = WALKERS[f % WALKERS.length];
  if (bg) { g.fillStyle = col; g.fillRect(0, 0, w, h); const sh = g.createLinearGradient(0, 0, 0, h); sh.addColorStop(0, 'rgba(255,255,255,0.18)'); sh.addColorStop(1, 'rgba(0,0,0,0.22)'); g.fillStyle = sh; g.fillRect(0, 0, w, h); }
  walkersLogo(g, w / 2, h * 0.3, w / 140);
  if (pile) {      // a heap of crisps: golden, curled (lighter on top), browner blisters
    const C = [[0.3, 0.7, 0.1], [0.5, 0.72, 0.13], [0.7, 0.7, 0.11], [0.4, 0.62, 0.12], [0.6, 0.62, 0.12], [0.5, 0.58, 0.1], [0.24, 0.62, 0.09], [0.76, 0.61, 0.09]];
    C.forEach(([x, y, r], i) => { const cx = w * x, cy = h * y, rx = w * r, ry = rx * 0.62;
      g.fillStyle = '#c8901e'; g.beginPath(); g.ellipse(cx, cy + ry * 0.12, rx, ry, i * 0.7, 0, 7); g.fill();
      const gr = g.createRadialGradient(cx - rx * 0.3, cy - ry * 0.4, 1, cx, cy, rx); gr.addColorStop(0, '#ffe58a'); gr.addColorStop(1, '#eab23a'); g.fillStyle = gr; g.beginPath(); g.ellipse(cx, cy, rx * 0.94, ry * 0.88, i * 0.7, 0, 7); g.fill();
      g.fillStyle = 'rgba(170,100,20,0.45)'; for (let k = 0; k < 4; k++) { g.beginPath(); g.arc(cx + Math.sin(i * 3 + k * 2.1) * rx * 0.5, cy + Math.cos(i * 5 + k * 1.3) * ry * 0.45, rx * 0.07, 0, 7); g.fill(); } }); }
  g.fillStyle = 'rgba(255,255,255,0.92)'; g.fillRect(w * 0.12, h * 0.8, w * 0.76, h * 0.11);
  text(g, name, w / 2, h * 0.855, h * 0.07, col, { max: w * 0.72 });
}
// ---- Cadbury Dairy Milk's printed top: the purple, the script name, the glass and a half pouring
export const CADBURY = '#3d1a6e';
export function cadburyWrapper(g, w, h) {
  g.fillStyle = CADBURY; g.fillRect(0, 0, w, h);
  g.fillStyle = '#fff'; g.beginPath(); g.moveTo(w * 0.02, h * 0.05); g.quadraticCurveTo(w * 0.1, h * 0.3, w * 0.04, h * 0.95); g.lineTo(w * 0.1, h * 0.95); g.quadraticCurveTo(w * 0.16, h * 0.4, w * 0.12, h * 0.05); g.closePath(); g.fill();      // the milk pouring in
  text(g, 'Cadbury', w * 0.56, h * 0.36, h * 0.42, '#fff', { font: SCRIPT, weight: 700, style: 'italic', max: w * 0.78 });
  text(g, 'Dairy Milk', w * 0.56, h * 0.78, h * 0.24, '#fff', { font: 'Arial, sans-serif', weight: 700, max: w * 0.6 });
}
// ---- Guinness: the harp (gold) and the wordmark (cream). The harp faces right: the curved forepillar at the left,
// the neck sweeping over the top in an S, the sound box slanting down from the top right to the foot, the strings
// between them shorter towards the back. part: 'frame' (the wood, gold), 'strings' (lighter gold), or both
export function guinnessHarp(g, w, h, part = 'both', frameCol = '#fff', stringCol = '#fff') {
  g.save(); g.scale(w / 120, h / 160); g.lineCap = 'round'; g.lineJoin = 'round';
  const neck = (x) => { const k = (x - 22) / 80; return 24 + Math.sin(k * Math.PI) * 14 - Math.sin(k * Math.PI * 2) * 7 - k * 6; };
  const box = (x) => 146 - (x - 34) * (124 / 68);
  if (part !== 'strings') {
    g.fillStyle = g.strokeStyle = frameCol;
    g.lineWidth = 11; g.beginPath(); g.moveTo(30, 150); g.bezierCurveTo(8, 112, 8, 64, 22, 24); g.stroke();                       // the forepillar, bowed
    g.beginPath(); g.ellipse(14, 88, 7, 14, 0.1, 0, 7); g.fill();                                                                // its carved swell
    g.lineWidth = 9; g.beginPath(); g.moveTo(22, neck(22)); for (let x = 26; x <= 102; x += 4) g.lineTo(x, neck(x)); g.stroke();  // the neck
    g.lineWidth = 6; g.beginPath(); g.arc(18, 16, 8, 0.3, Math.PI * 1.9); g.stroke();                                              // the scroll at the top of the pillar
    g.beginPath(); g.moveTo(32, 154); g.lineTo(42, 154); g.lineTo(102, 22); g.lineTo(96, 18); g.closePath(); g.fill();                 // the sound box, wide at the foot
    g.lineWidth = 14; g.beginPath(); g.moveTo(38, 148); g.lineTo(98, 24); g.stroke();
    g.fillRect(24, 148, 26, 10);                                                                                                 // the foot
  }
  if (part !== 'frame') {
    g.strokeStyle = stringCol; g.lineWidth = 3.2;
    for (let i = 0; i < 8; i++) { const x = 30 + i * 8.5, top = neck(x) + 4, bot = box(x) - 6; if (bot - top > 6) { g.beginPath(); g.moveTo(x, top); g.lineTo(x, bot); g.stroke(); } }
  }
  g.restore();
}
export function guinnessWord(g, w, h, col = '#fff') { text(g, 'GUINNESS', w / 2, h * 0.54, h * 0.92, col, { font: SERIF, weight: 700, max: w }); }

// ---- print a drawing into something: a w x h canvas drawn once, read back; sample(u, v) (0..1, v down) -> [r, g, b, a] (0..1)
const _prints = new Map();
export function brandPrint(key, w, h, draw) {
  if (_prints.has(key)) return _prints.get(key);
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d', { willReadFrequently: true });
  draw(g, w, h); return keepPrint(key, w, h, g.getImageData(0, 0, w, h).data);
}
// (its pixels as they are: the back room (js/backwork.js) has no page to draw on, so it's given them)
export const giveBrandPrint = (key, w, h, d) => _prints.get(key) || keepPrint(key, w, h, d);
function keepPrint(key, w, h, d) {
  const sample = (u, v) => { const x = Math.min(w - 1, Math.max(0, Math.floor(u * w))), y = Math.min(h - 1, Math.max(0, Math.floor(v * h))), i = (y * w + x) * 4;
    return [d[i] / 255, d[i + 1] / 255, d[i + 2] / 255, d[i + 3] / 255]; };
  const p = { w, h, d, sample }; _prints.set(key, p); return p;
}
// set a vertex colour from a print (the canvas's sRGB to the vertex colours' linear)
export function printColor(col, s) { return col.setRGB(s[0], s[1], s[2], THREE.SRGBColorSpace); }

// ---- the atlas: 1024 x 512, laid out (in canvas pixels, x, y, w, h) with clear space round every picture
export const ATLAS = { W: 1024, H: 512, bag: [24, 24, 300, 367], harp: [360, 24, 180, 240], word: [560, 24, 440, 81] };
export const NULL_UV = [4 / 1024, 1 - 4 / 512];      // (a clear corner: nothing printed)
export const WHITE_UV = [1006 / 1024, 1 - 494 / 512];      // (a white patch: for brandCutout, the vertex colours as they are)
// a point in a picture (s across, t down, 0..1) -> its uv in the atlas
export function atlasUV(name, s, t) { const [x, y, w, h] = ATLAS[name]; return [(x + s * w) / ATLAS.W, 1 - (y + t * h) / ATLAS.H]; }
let _atlas = null;
export function brandAtlas() {
  if (_atlas) return _atlas;
  const c = document.createElement('canvas'); c.width = ATLAS.W; c.height = ATLAS.H; const g = c.getContext('2d');
  const at = (name, fn) => { const [x, y, w, h] = ATLAS[name]; g.save(); g.translate(x, y); fn(w, h); g.restore(); };
  at('bag', (w, h) => walkersBag(g, w, h, 2, { bg: false }));
  at('harp', (w, h) => guinnessHarp(g, w, h, 'both', '#d4a937', '#f2cf5c'));
  at('word', (w, h) => guinnessWord(g, w, h, '#f3ead2'));
  g.fillStyle = '#fff'; g.fillRect(990, 478, 32, 32);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.userData = { keep: true, keepCPU: true };      // (keepCPU: the title's Ronnie draws it too, on his own graphics context: memory.js never lets go of its canvas)
  return (_atlas = t);
}
// the overlay: after the vertex colours, the atlas laid over them by its alpha
export function overlayPatch(sh) {
  sh.fragmentShader = sh.fragmentShader.replace('#include <map_fragment>', '')
    .replace('#include <color_fragment>', '#include <color_fragment>\n#ifdef USE_MAP\n{ vec4 bt = texture2D(map, vMapUv); diffuseColor.rgb = mix(diffuseColor.rgb, bt.rgb, bt.a); }\n#endif');
}
// the flat lit material with the print (the pint, the far crisps): vcLambert plus the atlas
let _bl = null;
export function brandLambert() {
  if (_bl) return _bl;
  _bl = new THREE.MeshLambertMaterial({ vertexColors: true, map: brandAtlas() }); _bl.onBeforeCompile = overlayPatch; _bl.userData.keep = true; _bl.name = 'brand print';
  return _bl;
}
// the print with nothing behind it (on a glass you can drain: pint.js pintModel): the atlas times the vertex colours,
// its clear parts not drawn; the rest of that shape points at the white patch (WHITE_UV)
let _bc = null;
export function brandCutout() {
  if (_bc) return _bc;
  _bc = new THREE.MeshLambertMaterial({ vertexColors: true, map: brandAtlas(), alphaTest: 0.5 }); _bc.userData.keep = true; _bc.name = 'brand print (cut out)';
  return _bc;
}
// a uv for every point of a shape: fn(position, normal) -> [u, v], or NULL_UV where it returns nothing
export function setPrintUV(g, fn = null, none = NULL_UV) {
  const p = g.attributes.position, n = g.attributes.normal, a = new Float32Array(p.count * 2), v = new THREE.Vector3(), nn = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); if (n) nn.fromBufferAttribute(n, i); const uv = (fn && fn(v, nn)) || none; a[i * 2] = uv[0]; a[i * 2 + 1] = uv[1]; }
  g.setAttribute('uv', new THREE.BufferAttribute(a, 2)); return g;
}
export const isNullUV = (u, v) => Math.abs(u - NULL_UV[0]) < 1e-5 && Math.abs(v - NULL_UV[1]) < 1e-5;
