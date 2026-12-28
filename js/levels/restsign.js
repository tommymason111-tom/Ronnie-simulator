// LA GRANDE PORTION'S SIGNS, made like the real thing (docs/maps/restaurant_overhaul.md). Every sign is an object: a
// gilt-framed board, a framed card, an engraved brass plaque, a chalk slate, a safety sign on the tiles, the gilt fascia
// over the pass, a lit panel, a tent card, the booking ledger, a brass sign stand. Each is fixed the way it would be
// (screws, brass mirror plates, cords from the picture rail, rods from the ceiling, a stand), and its lettering is laid
// out once, here, from the real font: whole words only (never split, never cut off), one size for every line, the
// biggest that fits down to a size you can still read, the lines balanced. The letters are painted later, straight into
// the level's sign sheets (textures.js drawLater, perf.js atlasSigns). Every sign goes in k.signBoards with how it fits
// and where it is; tests/restsigns.test.mjs checks each one fits, can be seen and is fixed to something.
import * as THREE from './three.js'; import { onReseed } from './standin.js';
import { sp, bev, turned, METAL, PAINT, WOOD, STONE, FABRIC } from './surface.js';
import { put, rodG, ring, shade } from './gardenfit.js';
import { rectSweep, keepOut } from './restfit.js';
import { canvasTex, roundRect } from '../textures.js';

const MC = document.createElement('canvas').getContext('2d');
export const SERIF = 'Georgia, "Times New Roman", "Liberation Serif", "Noto Serif", "DejaVu Serif", serif';
export const SANS = '"Helvetica Neue", Arial, "Liberation Sans", Roboto, "DejaVu Sans", sans-serif';
const ROUND = '"Trebuchet MS", "Avenir Next", "Segoe UI", "Liberation Sans", "DejaVu Sans", sans-serif';
const V3 = (x, y, z) => new THREE.Vector3(x, y, z), UP = V3(0, 1, 0), X1 = V3(1, 0, 0);

// ---------------------------------------------------------------------------------------------------- the lettering
// greedy lines of whole words no wider than maxW (MC.font already set)
function wrapW(words, maxW) {
  const out = []; let line = '';
  for (const w of words) { const t = line ? line + ' ' + w : w; if (line && MC.measureText(t).width > maxW) { out.push(line); line = w; } else line = t; }
  out.push(line); return out;
}
// the words in a box bw x bh (px), font(size) the CSS font: the biggest size from max down to min (px) where every word
// fits whole and the lines fit the height; then the narrowest measure that keeps that many lines (balanced, no lone last
// word). { ok, size, lines, width }
export function layText(text, bw, bh, font, maxPx, minPx, gap = 1.2) {
  const paras = String(text).split('\n').map(p => p.split(/\s+/).filter(Boolean));
  for (let s = Math.floor(maxPx); s >= Math.ceil(minPx); s--) {
    MC.font = font(s);
    const wide = Math.max(...paras.flatMap(ws => ws.map(w => MC.measureText(w).width)));
    if (wide > bw) continue;
    let lines = paras.flatMap(ws => wrapW(ws, bw));
    if (lines.length * s * gap > bh) continue;
    let lo = wide, hi = bw; const n = lines.length;
    for (let i = 0; i < 14; i++) { const mid = (lo + hi) / 2; if (paras.flatMap(ws => wrapW(ws, mid)).length <= n) hi = mid; else lo = mid; }
    lines = paras.flatMap(ws => wrapW(ws, hi));
    return { ok: true, size: s, lines, width: Math.max(...lines.map(l => MC.measureText(l).width)) };
  }
  const s = Math.ceil(minPx); MC.font = font(s);
  return { ok: false, size: s, lines: paras.flatMap(ws => wrapW(ws, bw)), width: bw };
}

// ---------------------------------------------------------------------------------------------------- the styles
// ppm: canvas pixels a metre; pad: margin (m) round the words; em: the letters' size (m), the biggest tried and the
// smallest allowed; font(px); ink and ground painted by paint()
const ST = {
  gilt:   { ppm: 420, pad: [0.07, 0.06], em: [0.11, 0.042], font: (s) => `bold ${s}px ${SERIF}`, gap: 1.16, case: 'upper' },
  card:   { ppm: 520, pad: [0.05, 0.045], em: [0.075, 0.03], font: (s) => `bold ${s}px ${SERIF}`, gap: 1.18 },
  plaque: { ppm: 700, pad: [0.045, 0.03], em: [0.06, 0.02], font: (s) => `bold ${s}px ${SERIF}`, gap: 1.16 },
  slate:  { ppm: 420, pad: [0.08, 0.07], em: [0.13, 0.045], font: (s) => `bold ${s}px ${ROUND}`, gap: 1.18 },
  safety: { ppm: 640, pad: [0.025, 0.02], em: [0.06, 0.018], font: (s) => `bold ${s}px ${SANS}`, gap: 1.12 },
  fascia: { ppm: 320, pad: [0.12, 0.08], em: [0.42, 0.12], font: (s) => `italic bold ${s}px ${SERIF}`, gap: 1.1 },
  lit:    { ppm: 400, pad: [0.06, 0.045], em: [0.1, 0.045], font: (s) => `bold ${s}px ${SANS}`, gap: 1.14 },
  tent:   { ppm: 1400, pad: [0.012, 0.012], em: [0.03, 0.011], font: (s) => `bold ${s}px ${SERIF}`, gap: 1.14 },
  book:   { ppm: 1000, pad: [0.03, 0.03], em: [0.03, 0.011], font: (s) => `italic ${s}px ${SERIF}`, gap: 1.35 },
  menu:   { ppm: 900, pad: [0.035, 0.04], em: [0.03, 0.0115], font: (s) => `${s}px ${SERIF}`, gap: 1.3 },
  badge:  { ppm: 1600, pad: [0.006, 0.01], em: [0.016, 0.0065], font: (s) => `bold ${s}px ${SANS}`, gap: 1.08, case: 'upper' },
};
export const SIGN_MIN = Object.fromEntries(Object.entries(ST).map(([k, s]) => [k, s.em[1]]));      // (the test reads these)

const gold = (g, y0, y1) => { const gr = g.createLinearGradient(0, y0, 0, y1); gr.addColorStop(0, '#fff2bd'); gr.addColorStop(0.42, '#e4bd57'); gr.addColorStop(0.58, '#a97f22'); gr.addColorStop(1, '#f1d27a'); return gr; };
let SEED = 1; onReseed(() => { SEED = 1; }); const rnd = () => (SEED = (SEED * 16807) % 2147483647) / 2147483647;

// the words drawn, line by line, centred in the box (x0, y0, bw, bh) at the fit's size; how: 'gold' | 'engrave' |
// 'chalk' | 'glow' | a colour
function letters(g, fit, font, x0, y0, bw, bh, gap, how, align = 'center') {
  const s = fit.size, L = fit.lines, tot = L.length * s * gap, xc = align === 'center' ? x0 + bw / 2 : x0;
  g.font = font(s); g.textAlign = align; g.textBaseline = 'middle';
  L.forEach((l, i) => {
    const y = y0 + (bh - tot) / 2 + s * gap * (i + 0.5);
    if (how === 'gold') {
      g.fillStyle = 'rgba(0,0,0,0.6)'; g.fillText(l, xc + s * 0.035, y + s * 0.045);
      g.fillStyle = gold(g, y - s * 0.5, y + s * 0.4); g.fillText(l, xc, y);
      g.lineWidth = Math.max(1, s * 0.018); g.strokeStyle = 'rgba(90,60,10,0.7)'; g.strokeText(l, xc, y);
    } else if (how === 'engrave') {
      g.fillStyle = 'rgba(255,246,206,0.75)'; g.fillText(l, xc + s * 0.03, y + s * 0.035);
      g.fillStyle = '#21160a'; g.fillText(l, xc, y);
    } else if (how === 'chalk') {
      g.fillStyle = '#f3f0e6'; g.fillText(l, xc, y);
      const w = g.measureText(l).width, x1 = align === 'center' ? xc - w / 2 : xc;
      for (let k = 0; k < w * s * 0.02; k++) { g.fillStyle = `rgba(38,43,44,${0.35 + rnd() * 0.5})`; g.fillRect(x1 + rnd() * w, y - s * 0.5 + rnd() * s, 1 + rnd() * 1.6, 1 + rnd() * 1.6); }
    } else if (how === 'glow') {
      g.shadowColor = 'rgba(255,170,40,0.9)'; g.shadowBlur = s * 0.35; g.fillStyle = '#ffc04a'; g.fillText(l, xc, y); g.shadowBlur = 0; g.fillStyle = '#fff0c0'; g.fillText(l, xc, y);
    } else { g.fillStyle = how; g.fillText(l, xc, y); }
  });
}
// a thin decorative rule with a lozenge in the middle (between a title and its words)
function rule(g, xc, y, len, col, t) {
  g.fillStyle = col; g.fillRect(xc - len / 2, y - t / 2, len / 2 - t * 4, t); g.fillRect(xc + t * 4, y - t / 2, len / 2 - t * 4, t);
  g.beginPath(); g.moveTo(xc - t * 3, y); g.lineTo(xc, y - t * 3); g.lineTo(xc + t * 3, y); g.lineTo(xc, y + t * 3); g.closePath(); g.fill();
}

// safety signs' pictures, in a square box (x, y, size) — the standard shapes, drawn plainly
function picto(g, kind, x, y, S) {
  const c = (cx, cy, r) => { g.beginPath(); g.arc(x + cx * S, y + cy * S, r * S, 0, Math.PI * 2); g.fill(); };
  const ln = (pts, w) => { g.lineWidth = w * S; g.lineCap = g.lineJoin = 'round'; g.beginPath(); pts.forEach(([px, py], i) => i ? g.lineTo(x + px * S, y + py * S) : g.moveTo(x + px * S, y + py * S)); g.stroke(); };
  if (kind === 'wash') {      // blue circle: a tap over a hand, drops
    g.fillStyle = '#1f5fae'; c(0.5, 0.5, 0.48); g.fillStyle = g.strokeStyle = '#fff';
    ln([[0.28, 0.22], [0.55, 0.22], [0.62, 0.3], [0.62, 0.36]], 0.07); c(0.4, 0.18, 0.05);
    for (const [dx, dy] of [[0.6, 0.45], [0.66, 0.52], [0.58, 0.55]]) c(dx, dy, 0.025);
    g.beginPath(); g.moveTo(x + 0.3 * S, y + 0.86 * S); g.lineTo(x + 0.3 * S, y + 0.66 * S); for (let i = 0; i < 4; i++) { const fx = 0.32 + i * 0.075; g.lineTo(x + fx * S, y + (0.52 - (i === 1 || i === 2 ? 0.05 : 0)) * S); g.lineTo(x + (fx + 0.05) * S, y + (0.52 - (i === 1 || i === 2 ? 0.05 : 0)) * S); g.lineTo(x + (fx + 0.06) * S, y + 0.62 * S); }
    g.lineTo(x + 0.66 * S, y + 0.86 * S); g.closePath(); g.fill();
  } else if (kind === 'exit') {      // a figure running to a door, an arrow
    g.fillStyle = g.strokeStyle = '#fff'; g.fillRect(x + 0.62 * S, y + 0.1 * S, 0.3 * S, 0.8 * S); g.fillStyle = '#108a3e'; g.fillRect(x + 0.67 * S, y + 0.16 * S, 0.2 * S, 0.74 * S);
    g.fillStyle = g.strokeStyle = '#fff'; c(0.42, 0.2, 0.07);
    ln([[0.38, 0.32], [0.32, 0.55]], 0.09); ln([[0.36, 0.36], [0.22, 0.44], [0.16, 0.38]], 0.07); ln([[0.37, 0.36], [0.5, 0.44], [0.58, 0.36]], 0.07);
    ln([[0.32, 0.55], [0.44, 0.68], [0.4, 0.86]], 0.08); ln([[0.32, 0.55], [0.22, 0.7], [0.1, 0.74]], 0.08);
  } else if (kind === 'hot') {      // a yellow triangle: heat rising off a surface
    g.fillStyle = '#111'; g.beginPath(); g.moveTo(x + 0.5 * S, y + 0.04 * S); g.lineTo(x + 0.98 * S, y + 0.92 * S); g.lineTo(x + 0.02 * S, y + 0.92 * S); g.closePath(); g.fill();
    g.fillStyle = '#ffcf1a'; g.beginPath(); g.moveTo(x + 0.5 * S, y + 0.17 * S); g.lineTo(x + 0.87 * S, y + 0.85 * S); g.lineTo(x + 0.13 * S, y + 0.85 * S); g.closePath(); g.fill();
    g.fillStyle = g.strokeStyle = '#111'; g.fillRect(x + 0.3 * S, y + 0.74 * S, 0.4 * S, 0.05 * S);
    for (const sx of [0.4, 0.5, 0.6]) ln([[sx, 0.7], [sx - 0.03, 0.62], [sx + 0.03, 0.54], [sx - 0.02, 0.45]], 0.035);
  } else if (kind === 'ext') {      // a red square: an extinguisher
    g.fillStyle = '#c8102e'; g.fillRect(x, y, S, S); g.fillStyle = g.strokeStyle = '#fff';
    roundRect(g, x + 0.38 * S, y + 0.3 * S, 0.24 * S, 0.58 * S, 0.06 * S); g.fill(); g.fillRect(x + 0.44 * S, y + 0.2 * S, 0.12 * S, 0.1 * S);
    ln([[0.5, 0.22], [0.66, 0.16], [0.72, 0.3]], 0.04);
  } else if (kind === 'blanket') {      // a red square: the blanket's pouch and its tapes
    g.fillStyle = '#c8102e'; g.fillRect(x, y, S, S); g.fillStyle = '#fff';
    roundRect(g, x + 0.24 * S, y + 0.34 * S, 0.52 * S, 0.5 * S, 0.05 * S); g.fill(); g.fillRect(x + 0.32 * S, y + 0.16 * S, 0.07 * S, 0.2 * S); g.fillRect(x + 0.61 * S, y + 0.16 * S, 0.07 * S, 0.2 * S);
  } else if (kind === 'staff') {      // a red ring and bar: no entry
    g.fillStyle = '#c8102e'; c(0.5, 0.5, 0.48); g.fillStyle = '#fff'; c(0.5, 0.5, 0.37); g.fillStyle = '#c8102e'; g.fillRect(x + 0.16 * S, y + 0.43 * S, 0.68 * S, 0.14 * S);
  } else if (kind === 'loo') {      // a man and a woman
    g.fillStyle = '#21160a';
    for (const [cx, dress] of [[0.3, false], [0.7, true]]) { c(cx, 0.17, 0.075);
      if (dress) { g.beginPath(); g.moveTo(x + (cx - 0.07) * S, y + 0.28 * S); g.lineTo(x + (cx + 0.07) * S, y + 0.28 * S); g.lineTo(x + (cx + 0.15) * S, y + 0.66 * S); g.lineTo(x + (cx - 0.15) * S, y + 0.66 * S); g.closePath(); g.fill(); g.fillRect(x + (cx - 0.07) * S, y + 0.66 * S, 0.05 * S, 0.26 * S); g.fillRect(x + (cx + 0.02) * S, y + 0.66 * S, 0.05 * S, 0.26 * S); }
      else { roundRect(g, x + (cx - 0.1) * S, y + 0.28 * S, 0.2 * S, 0.34 * S, 0.04 * S); g.fill(); g.fillRect(x + (cx - 0.09) * S, y + 0.6 * S, 0.075 * S, 0.32 * S); g.fillRect(x + (cx + 0.015) * S, y + 0.6 * S, 0.075 * S, 0.32 * S); } }
    g.fillRect(x + 0.49 * S, y + 0.08 * S, 0.02 * S, 0.84 * S);
  }
}

// the picture: ground, border and lettering for a style. o: { title, safety: picture kind, bg/fg overrides }
function paint(style, o, W, H, ppm, fitB, fitT, box) {
  const S = ST[style];
  return (g) => {
    SEED = 7 + (W * 31 + H) % 997;
    const p = (m) => m * ppm;
    if (style === 'gilt' || style === 'fascia') {
      const gr = g.createLinearGradient(0, 0, W, H); gr.addColorStop(0, o.bg || '#2c0b10'); gr.addColorStop(0.5, shadeCss(o.bg || '#2c0b10', 1.25)); gr.addColorStop(1, o.bg || '#2c0b10'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
      for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(255,220,200,${0.012 + rnd() * 0.02})`; g.fillRect(0, rnd() * H, W, 1 + rnd() * 2); }      // (the lacquer's brush marks)
      const k1 = p(style === 'fascia' ? 0.035 : 0.022); g.strokeStyle = gold(g, 0, H); g.lineWidth = Math.max(2, p(0.006)); g.strokeRect(k1, k1, W - 2 * k1, H - 2 * k1);
      if (style === 'gilt') { g.lineWidth = Math.max(1, p(0.002)); g.strokeRect(k1 + p(0.01), k1 + p(0.01), W - 2 * k1 - p(0.02), H - 2 * k1 - p(0.02)); }
    } else if (style === 'card' || style === 'menu' || style === 'tent') {
      g.fillStyle = o.bg || '#f7f1e2'; g.fillRect(0, 0, W, H);
      for (let i = 0; i < 90; i++) { g.fillStyle = `rgba(150,120,80,${0.02 + rnd() * 0.03})`; g.fillRect(rnd() * W, rnd() * H, 1 + rnd() * 3, 1); }      // (the card's fibres)
      const k1 = p(style === 'tent' ? 0.006 : 0.014); g.strokeStyle = '#b08a3a'; g.lineWidth = Math.max(2, p(0.003)); g.strokeRect(k1, k1, W - 2 * k1, H - 2 * k1);
      g.strokeStyle = o.fg || '#5a0f18'; g.lineWidth = Math.max(1, p(0.0012)); g.strokeRect(k1 + p(0.005), k1 + p(0.005), W - 2 * k1 - p(0.01), H - 2 * k1 - p(0.01));
    } else if (style === 'plaque') {
      const gr = g.createLinearGradient(0, 0, W * 0.3, H); gr.addColorStop(0, '#f0d98f'); gr.addColorStop(0.5, '#c39a45'); gr.addColorStop(1, '#e2c473'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
      for (let i = 0; i < H; i += 2) { g.fillStyle = `rgba(${rnd() > 0.5 ? '255,250,220' : '90,60,10'},${0.03 + rnd() * 0.05})`; g.fillRect(0, i, W, 1); }      // (brushed)
      g.strokeStyle = 'rgba(255,248,214,0.9)'; g.lineWidth = Math.max(2, p(0.003)); g.strokeRect(p(0.004), p(0.004), W - p(0.008), H - p(0.008));
      g.strokeStyle = 'rgba(80,52,8,0.85)'; g.lineWidth = Math.max(1, p(0.0015)); g.strokeRect(p(0.012), p(0.012), W - p(0.024), H - p(0.024));
    } else if (style === 'slate') {
      g.fillStyle = '#262b2c'; g.fillRect(0, 0, W, H);
      for (let i = 0; i < 26; i++) { g.fillStyle = `rgba(255,255,255,${0.015 + rnd() * 0.025})`; g.beginPath(); g.ellipse(rnd() * W, rnd() * H, 20 + rnd() * W * 0.2, 6 + rnd() * 20, rnd() * 3, 0, 7); g.fill(); }      // (old chalk, wiped)
    } else if (style === 'lit') {
      g.fillStyle = '#0c0b0b'; g.fillRect(0, 0, W, H); g.strokeStyle = 'rgba(255,170,60,0.35)'; g.lineWidth = 2; g.strokeRect(p(0.015), p(0.015), W - p(0.03), H - p(0.03));
    } else if (style === 'safety') {
      const exit = o.safety === 'exit', red = o.safety === 'ext' || o.safety === 'blanket';
      g.fillStyle = exit ? '#108a3e' : red ? '#c8102e' : '#ffffff'; roundRect(g, 0, 0, W, H, p(0.012)); g.fill();
    } else if (style === 'badge') {
      g.fillStyle = o.bg || '#5a0f18'; roundRect(g, 0, 0, W, H, p(0.008)); g.fill();
      g.strokeStyle = gold(g, 0, H); g.lineWidth = Math.max(2, p(0.0022)); roundRect(g, p(0.0025), p(0.0025), W - p(0.005), H - p(0.005), p(0.0065)); g.stroke();
    } else if (style === 'book') {
      g.fillStyle = '#f3ead3'; g.fillRect(0, 0, W, H);
      const sp2 = g.createLinearGradient(W / 2 - p(0.05), 0, W / 2 + p(0.05), 0); sp2.addColorStop(0, 'rgba(120,90,50,0)'); sp2.addColorStop(0.5, 'rgba(120,90,50,0.45)'); sp2.addColorStop(1, 'rgba(120,90,50,0)'); g.fillStyle = sp2; g.fillRect(W / 2 - p(0.05), 0, p(0.1), H);
      g.fillStyle = 'rgba(70,110,170,0.35)'; for (let y = p(0.05); y < H - p(0.02); y += p(0.022)) g.fillRect(p(0.02), y, W - p(0.04), 1);
      g.fillStyle = 'rgba(190,60,60,0.45)'; g.fillRect(p(0.06), 0, 1.5, H); g.fillRect(W / 2 + p(0.06), 0, 1.5, H);
    }
    // the picture (safety signs), the title and its rule, the words
    let [bx, by, bw, bh] = box;
    const ink = o.fg || { gilt: 'gold', fascia: 'gold', card: '#5a0f18', menu: '#3a1408', tent: '#5a0f18', plaque: 'engrave', slate: 'chalk', lit: 'glow', book: '#1d2a52', badge: '#f3e2b0' }[style] || '#111';
    if (style === 'safety' || o.picto) { const ps = Math.min(bh, p(0.2)); if (o.safety === 'exit' || o.safety === 'ext' || o.safety === 'blanket') { g.fillStyle = '#fff'; } picto(g, o.picto || o.safety, bx, by + (bh - ps) / 2, ps); bx += ps + p(0.025); bw -= ps + p(0.025); }
    if (fitT) {
      const th = box[3] * 0.4;
      letters(g, fitT, (s) => (o.titleFont || S.font)(s), bx, by, bw, th, S.gap, ink);
      rule(g, bx + bw / 2, by + th + p(0.008), Math.min(bw * 0.6, p(0.5)), ink === 'gold' ? gold(g, 0, H) : ink === 'chalk' ? '#e8e4da' : ink === 'engrave' ? '#21160a' : ink === 'glow' ? '#ffc04a' : ink, Math.max(1.5, p(0.003)));
      by += th + p(0.02); bh -= th + p(0.02);
    }
    const fg = style === 'safety' ? (o.safety === 'exit' || o.safety === 'ext' || o.safety === 'blanket' ? '#fff' : '#111') : ink;
    letters(g, fitB, S.font, bx, by, bw, bh, S.gap, fg, o.align || 'center');
  };
}
const shadeCss = (hex, f) => '#' + new THREE.Color(hex).multiplyScalar(f).getHexString();

// ---------------------------------------------------------------------------------------------------- the made thing
// sign(k, text, { style, at, ry, w, h, ... }): at the middle of its back (on the wall: the wall's face; on a stand or a
// rod: where it hangs), ry the way it faces (its front looks along (sin ry, 0, cos ry)); w x h its face. Options:
//   title     a heading over the words (bigger, a rule under it)
//   safety    the picture on a safety sign: 'wash' | 'exit' | 'hot' | 'ext' | 'blanket' | 'staff' | 'loo'
//   picto     the same pictures beside the words on any other sign (a brass plaque's 'loo')
//   mount     'plates' (brass mirror plates, the default for framed things), 'screws' (on its face), 'cord' (from a hook on the
//             picture rail at rail), 'rods' (hung from a ceiling at top), 'none' (it stands on something)
//   glow      lit (its own light)
// Returns { face: the middle of its lettering, n: its normal, top, bottom }
export function sign(k, text, o) {
  const { style = 'gilt', at, ry = 0, w, h, title = null, mount = { gilt: 'plates', card: 'cord', plaque: 'screws', slate: 'plates', safety: 'screws', fascia: 'screws', lit: 'rods', menu: 'screws' }[o.style || 'gilt'] || 'none', rail = 2.9, top = 3.4, glow = style === 'lit' } = o;
  const S = ST[style], ppm = Math.min(S.ppm, 1024 / w, 1024 / h), W = Math.max(32, Math.round(w * ppm)), H = Math.max(32, Math.round(h * ppm)), pp = W / w;
  const T = S.case === 'upper' ? (s) => s.toUpperCase() : (s) => s;
  const box = [S.pad[0] * pp, S.pad[1] * pp, W - 2 * S.pad[0] * pp, H - 2 * S.pad[1] * pp];
  let bw = box[2], bh = box[3];
  if (style === 'safety' || o.picto) { const ps = Math.min(bh, 0.2 * pp); bw -= ps + 0.025 * pp; }
  let fitT = null;
  if (title) { fitT = layText(T(title), bw, bh * 0.4, o.titleFont || S.font, Math.min(S.em[0] * 1.5 * pp, bh * 0.4 / S.gap), S.em[1] * 1.1 * pp, S.gap); bh -= bh * 0.4 + 0.02 * pp; }
  const fitB = layText(T(text), bw, bh, S.font, Math.min(S.em[0] * pp, bh / S.gap), S.em[1] * pp, S.gap);
  const tex = canvasTex(W, H, paint(style, o, W, H, pp, fitB, fitT, box), { later: true });
  // the object, in its own frame: x to its right, y up, z out of its face (its back at z = 0)
  const P = put(k, at[0], at[2], ry, 0), G = 0xd4af37, B = 0xc9a24a;
  let lz = 0.0015;      // (where the lettering sits, out from its back)
  const screws = (inset, r, col, z) => { for (const sx of [-1, 1]) for (const sy of [-1, 1]) P(turned([[0, 0], [r, 0], [r * 0.75, r * 0.6], [0, r * 0.85]], 8).rotateX(Math.PI / 2), col, METAL, sx * (w / 2 - inset), at[1] + sy * (h / 2 - inset), z, [0, 0, 0], { gloss: 0.85 }); };
  let ow = w, oh = h;      // (its outside size, the frame included)
  if (o.bare) lz = o.lz ?? 0.001;      // (lettering on a board something else made: the dessert trolley's)
  else if (style === 'gilt' || style === 'slate' || style === 'card' || style === 'menu') {
    const wood = style === 'slate', fw = style === 'card' || style === 'menu' ? 0.028 : 0.05, dep = style === 'card' || style === 'menu' ? 0.008 : 0.016;
    P(bev(w + 0.01, h + 0.01, dep, 0.002), style === 'slate' ? 0x262b2c : style === 'gilt' ? 0x2a0b10 : 0xf3ecd9, style === 'slate' ? STONE : PAINT, 0, at[1], dep / 2, [0, 0, 0], { gloss: 0.3 });
    lz = dep + 0.0015;
    const prof = style === 'card' || style === 'menu'
      ? [[0, 0], [0, 0], [0, 0.016], [0.004, 0.022], [0.012, 0.024], [0.02, 0.021], [0.024, 0.016], [0.028, 0.013], [0.028, 0.013], [0.028, 0.0]]
      : [[0, 0], [0, 0], [0, 0.026], [0.006, 0.032], [0.014, 0.034], [0.022, 0.03], [0.03, 0.024], [0.038, 0.026], [0.046, 0.022], [0.05, 0.02], [0.05, 0.02], [0.05, 0.0]];
    const fr = rectSweep(w + 2 * fw, h + 2 * fw, prof).rotateY(Math.PI);
    P(fr, wood ? 0x5a2e16 : style === 'card' ? 0x1a1310 : G, wood ? WOOD : style === 'card' ? PAINT : METAL, 0, at[1], 0, [0, 0, 0], { gloss: wood ? 0.45 : style === 'card' ? 0.6 : 0.75, grain: wood ? X1 : undefined });
    if (style === 'card' || style === 'menu') P(rectSweep(w + 0.008, h + 0.008, [[0, 0.0], [0, 0.0], [0, 0.012], [0.004, 0.012], [0.004, 0.0]]).rotateY(Math.PI), G, METAL, 0, at[1], 0, [0, 0, 0], { gloss: 0.8 });      // (a gilt slip inside the black frame)
    ow = w + 2 * fw; oh = h + 2 * fw;
  } else if (style === 'plaque') {
    P(bev(w, h, 0.005, 0.004, 2), B, METAL, 0, at[1], 0.0025, [0, 0, 0], { gloss: 0.8 }); lz = 0.0055; screws(0.018, 0.0055, 0xb08a3a, lz);
  } else if (style === 'safety') {
    P(bev(w, h, 0.003, 0.008, 2), o.safety === 'exit' ? 0x108a3e : (o.safety === 'ext' || o.safety === 'blanket') ? 0xc8102e : 0xf4f4f0, PAINT, 0, at[1], 0.0015, [0, 0, 0], { gloss: 0.6 }); lz = 0.0035; screws(0.012, 0.0045, 0xeeeeee, lz);
  } else if (style === 'badge') {      // (a pump clip: a thin enamelled plate on a tap's handle)
    P(bev(w, h, 0.003, 0.006, 2), o.bg ? new THREE.Color(o.bg).getHex() : 0x5a0f18, PAINT, 0, at[1], 0.0015, [0, 0, 0], { gloss: 0.7 }); lz = 0.0035;
  } else if (style === 'fascia') {
    P(bev(w + 0.05, h + 0.05, 0.03, 0.01, 2), 0x120608, PAINT, 0, at[1], 0.015, [0, 0, 0], { gloss: 0.75 }); lz = 0.0315;
    P(rectSweep(w + 0.06, h + 0.06, [[0, 0.0], [0, 0.0], [0, 0.036], [0.008, 0.042], [0.016, 0.036], [0.02, 0.032], [0.02, 0.0]]).rotateY(Math.PI), G, METAL, 0, at[1], 0, [0, 0, 0], { gloss: 0.75 });
    ow = w + 0.06; oh = h + 0.06;
  } else if (style === 'lit') {
    P(bev(w + 0.05, h + 0.05, 0.07, 0.01, 2), 0x2a2a2c, METAL, 0, at[1], 0.035, [0, 0, 0], { gloss: 0.6 }); lz = 0.0715;
    P(rectSweep(w + 0.05, h + 0.05, [[0, 0], [0, 0], [0, 0.074], [0.025, 0.074], [0.025, 0.07]]).rotateY(Math.PI), 0xb8bcc2, METAL, 0, at[1], 0, [0, 0, 0], { gloss: 0.85 });
    ow = w + 0.05; oh = h + 0.05;
  }
  // how it's fixed
  const y1 = at[1] + oh / 2, rods = [];
  if (o.bare) {}
  else if (mount === 'plates') for (const s of [-1, 1]) {      // brass mirror plates: fixed to the frame's back, the tab screwed to the wall beside it
    P(bev(0.03, 0.05, 0.0025, 0.004), B, METAL, s * (ow / 2 + 0.006), at[1], 0.00125, [0, 0, 0], { gloss: 0.85 });
    P(new THREE.SphereGeometry(0.0045, 8, 4, 0, Math.PI * 2, 0, Math.PI / 2).rotateX(Math.PI / 2), shade(B, 0.8), METAL, s * (ow / 2 + 0.012), at[1], 0.0025, [0, 0, 0], { gloss: 0.9 });
  } else if (mount === 'screws' && style !== 'plaque' && style !== 'safety') screws(0.02, 0.006, B, lz + 0.0005);
  else if (mount === 'cord' && y1 < rail - 0.04) {      // a brass hook on the picture rail, two cords to the frame's top corners
    P(new THREE.TorusGeometry(0.014, 0.003, 5, 10, Math.PI * 1.3), B, METAL, 0, rail + 0.03, 0.028, [0, Math.PI / 2, Math.PI * 0.35], { gloss: 0.85 });
    P(new THREE.CylinderGeometry(0.003, 0.003, 0.05, 5), B, METAL, 0, rail - 0.005, 0.032, [0, 0, 0], { gloss: 0.85 });
    const c = Math.cos(ry), s2 = Math.sin(ry), Wd = (lx, y, lz2) => [at[0] + lx * c + lz2 * s2, y, at[2] - lx * s2 + lz2 * c];
    for (const s of [-1, 1]) k.parts.push(sp(rodG(Wd(0, rail - 0.03, 0.032), Wd(s * (ow / 2 - 0.05), y1 - 0.01, 0.012), 0.0022, 5), 0xb8a070, PAINT, [0, 0, 0], [0, 0, 0], { gloss: 0.3 }));
  } else if (mount === 'rods') {      // two rods from the ceiling, a plate where each meets it
    for (const s of [-1, 1]) { const lx = s * (ow / 2 - 0.08), L = top - y1; rods.push([at[0] + lx * Math.cos(ry) + 0.035 * Math.sin(ry), top, at[2] - lx * Math.sin(ry) + 0.035 * Math.cos(ry)]);
      P(new THREE.CylinderGeometry(0.006, 0.006, L, 8), 0xb8bcc2, METAL, lx, y1 + L / 2, 0.035, [0, 0, 0], { gloss: 0.85 });
      P(turned([[0, 0], [0.03, 0], [0.03, -0.008], [0.012, -0.014], [0, -0.016]], 12), 0xb8bcc2, METAL, lx, top + 0.001, 0.035, [0, 0, 0], { gloss: 0.85 }); }
  }
  const c = Math.cos(ry), s = Math.sin(ry), face = [at[0] + lz * s, at[1], at[2] + lz * c], n = [s, 0, c];
  const m = k.label(text, w, h, face, [0, ry, 0], { tex, glow });
  (k.signBoards = k.signBoards || []).push({ text: title ? title + ' / ' + text : text, style, w, h, face, n, ry, mount, box: [box[2] / pp, box[3] / pp], lz, rods, bare: !!o.bare, fit: { ok: fitB.ok && (!fitT || fitT.ok), em: Math.min(fitB.size, fitT ? fitT.size : 1e9) / pp, min: S.em[1], lines: [...(fitT ? fitT.lines : []), ...fitB.lines] } });
  return { mesh: m, face, n, top: y1, bottom: at[1] - oh / 2, ow, oh };
}
// a wall sign: on the face of a wall (the face's axis is its normal: 'x' = a wall along z), dir the way the face looks, c
// the face's plane, a along it, y its middle; out: how far off the face its back sits (the wallpaper's thickness)
export function wallSign(k, text, axis, dir, c, a, y, o, out = 0.0045) {
  const at = axis === 'x' ? [c + dir * out, y, a] : [a, y, c + dir * out], ry = axis === 'x' ? (dir > 0 ? Math.PI / 2 : -Math.PI / 2) : (dir > 0 ? 0 : Math.PI);
  return sign(k, text, { ...o, at, ry });
}

// a tent card on a table (top at y): two leaves leaning together, the words on both
export function tentCard(k, text, x, y, z, ry, { w = 0.13, h = 0.075 } = {}) {
  const lean = 0.32, P = put(k, x, z, ry, y), d = Math.sin(lean) * h; keepOut(k, x, z, w / 2, y, y + h);
  for (const s of [-1, 1]) P(bev(w, h, 0.0012, 0.0004).rotateX(-s * lean), 0xf7f1e2, PAINT, 0, h * Math.cos(lean) / 2, s * d / 2, [0, 0, 0], { gloss: 0.2 });
  const S = ST.tent, ppm = S.ppm, W = Math.round(w * ppm), H = Math.round(h * ppm);
  const fit = layText(text, W - 2 * S.pad[0] * ppm, H - 2 * S.pad[1] * ppm, S.font, S.em[0] * ppm, S.em[1] * ppm, S.gap);
  const tex = canvasTex(W, H, paint('tent', {}, W, H, ppm, fit, null, [S.pad[0] * ppm, S.pad[1] * ppm, W - 2 * S.pad[0] * ppm, H - 2 * S.pad[1] * ppm]), { later: true });
  for (const s of [-1, 1]) {
    const yy = ry + (s > 0 ? 0 : Math.PI), c = Math.cos(yy), sn = Math.sin(yy), o2 = d / 2 + 0.0008, cy = y + h * Math.cos(lean) / 2;
    const m = k.label(text, w, h, [x + o2 * sn, cy, z + o2 * c], [0, 0, 0], { tex });
    m.rotation.set(-lean, yy, 0, 'YXZ');
    (k.signBoards = k.signBoards || []).push({ text, style: 'tent', w, h, face: [x + o2 * sn, cy, z + o2 * c], n: [sn * Math.cos(lean), Math.sin(lean), c * Math.cos(lean)], ry: yy, mount: 'stands', box: [w - 2 * S.pad[0], h - 2 * S.pad[1]], lz: 0.0008, fit: { ok: fit.ok, em: fit.size / ppm, min: S.em[1], lines: fit.lines } });
  }
}

// the booking ledger open on the lectern's slope: two page blocks and the leather cover under them, the entries on top.
// (x, y, z) the middle of the open pages' face, tilt its slope (radians, falling toward +z), w x h the open pages
export function ledger(k, text, x, y, z, tilt, { w = 0.56, h = 0.38 } = {}) {
  const P = put(k, x, z, 0, 0), c = Math.cos(tilt), s = Math.sin(tilt);
  const at = (ly, lz) => [y + lz * c + ly * s, lz * s - ly * c];      // (up the slope / out of its face -> y, z)
  { const [yy, zz] = at(0, -0.008); P(bev(w + 0.03, 0.006, h + 0.02, 0.003).rotateX(tilt), 0x4a1a12, WOOD, 0, yy, zz, [0, 0, 0], { gloss: 0.4 }); }      // the cover
  for (const sx of [-1, 1]) { const [yy, zz] = at(0, -0.0025); P(bev(w / 2 - 0.006, 0.009, h, 0.004, 2).rotateX(tilt), 0xf1e7cf, PAINT, sx * (w / 4), yy, zz, [0, 0, 0], { gloss: 0.15 }); }      // the page blocks
  { const [yy, zz] = at(0, -0.003); P(new THREE.CylinderGeometry(0.004, 0.004, h, 6).rotateX(Math.PI / 2 + tilt), 0x6a2a1a, FABRIC, 0, yy, zz, [0, 0, 0], { gloss: 0.2 }); }      // a ribbon down the gutter
  const S = ST.book, ppm = S.ppm, W = Math.round(w * ppm), H = Math.round(h * ppm), half = W / 2;
  const fitL = layText(text, half - 2 * S.pad[0] * ppm, H - 2 * S.pad[1] * ppm, S.font, S.em[0] * ppm, S.em[1] * ppm, S.gap);
  const tex = canvasTex(W, H, (g) => {
    paint('book', {}, W, H, ppm, { size: 1, lines: [] }, null, [0, 0, W, H])(g);
    letters(g, fitL, S.font, S.pad[0] * ppm, S.pad[1] * ppm, half - 2 * S.pad[0] * ppm, H - 2 * S.pad[1] * ppm, S.gap, '#1d2a52', 'left');
    g.font = `italic ${Math.round(0.016 * ppm)}px ${SERIF}`; g.fillStyle = 'rgba(29,42,82,0.55)'; g.textAlign = 'left'; g.textBaseline = 'middle';
    for (let i = 0; i < 4; i++) g.fillText(['Sat.', 'Sun.', 'Mon.', 'Tue.'][i], half + S.pad[0] * ppm, S.pad[1] * ppm + (i + 0.6) * 0.07 * ppm);      // (the next page: the days, nobody else booked)
  }, { later: true });
  const n = [0, c, s], face = [x, y + 0.0035 * c, z + 0.0035 * s];
  const m = k.label(text, w, h, face, [-Math.PI / 2 + tilt, 0, 0], { tex });
  (k.signBoards = k.signBoards || []).push({ text, style: 'book', w: w / 2, h, face: [x - w / 4, face[1], face[2]], n, ry: 0, mount: 'stands', box: [w / 2 - 2 * S.pad[0], h - 2 * S.pad[1]], lz: 0.0035, fit: { ok: fitL.ok, em: fitL.size / ppm, min: S.em[1], lines: fitL.lines } });
  return m;
}

// a brass sign stand on the floor at (x, z) facing ry: a weighted base, a column, a frame tilted back holding a card
export function signStand(k, text, x, z, ry, { w = 0.42, h = 0.3, y = 1.12 } = {}) {
  const P = put(k, x, z, ry), B = 0xc9a24a, tilt = 0.26;
  P(turned([[0, 0], [0.17, 0], [0.17, 0.012], [0.13, 0.026], [0.05, 0.04], [0.03, 0.05], [0, 0.05]], 24), B, METAL, 0, 0, 0, [0, 0, 0], { gloss: 0.85 });
  // the holder: a brass tray the card sits in, tilted back, and the card in a thin brass frame
  const cy = y, ct = Math.cos(tilt), st = Math.sin(tilt);      // (the card's normal, local: (0, st, ct))
  { const yc = cy - h * 0.36, zc = -0.0065 * ct - (yc - (cy - 0.0065 * st)) * st / ct;      // (where the plate's back is, that far down it)
    P(turned([[0.02, 0.04], [0.026, 0.08], [0.018, 0.1], [0.016, yc - 0.05], [0.02, yc - 0.035], [0.016, yc - 0.03], [0.016, yc], [0, yc]], 12), B, METAL, 0, 0, 0, [0, 0, 0], { gloss: 0.85 });
    P(bev(0.08, 0.07, 0.02, 0.005).rotateX(-tilt), B, METAL, 0, yc - 0.01 * st, zc - 0.01 * ct, [0, 0, 0], { gloss: 0.85 }); }      // (the cradle)
  P(bev(w + 0.03, 0.02, 0.032, 0.006).rotateX(-tilt), B, METAL, 0, cy - h / 2 * ct - 0.006, h / 2 * st + 0.01, [0, 0, 0], { gloss: 0.85 });      // the ledge it stands on
  P(bev(w + 0.02, h + 0.02, 0.006, 0.004).rotateX(-tilt), B, METAL, 0, cy - 0.0035 * st, -0.0035 * ct, [0, 0, 0], { gloss: 0.8 });                 // the plate behind it
  const S = ST.card, ppm = S.ppm, W = Math.round(w * ppm), H = Math.round(h * ppm);
  const fit = layText(text, W - 2 * S.pad[0] * ppm, H - 2 * S.pad[1] * ppm, S.font, S.em[0] * ppm, S.em[1] * ppm, S.gap);
  const tex = canvasTex(W, H, paint('card', {}, W, H, ppm, fit, null, [S.pad[0] * ppm, S.pad[1] * ppm, W - 2 * S.pad[0] * ppm, H - 2 * S.pad[1] * ppm]), { later: true });
  const c = Math.cos(ry), s = Math.sin(ry), off = 0.0005, face = [x + off * ct * s, cy + off * st, z + off * ct * c];
  const m = k.label(text, w, h, face, [0, 0, 0], { tex }); m.rotation.set(-tilt, ry, 0, 'YXZ');
  k.blockers.push({ x0: x - 0.18, x1: x + 0.18, z0: z - 0.18, z1: z + 0.18, y1: y + h / 2 });
  (k.signBoards = k.signBoards || []).push({ text, style: 'card', w, h, face, n: [s * ct, st, c * ct], ry, mount: 'stands', box: [w - 2 * S.pad[0], h - 2 * S.pad[1]], lz: 0.0005, fit: { ok: fit.ok, em: fit.size / ppm, min: S.em[1], lines: fit.lines } });
  return m;
}
