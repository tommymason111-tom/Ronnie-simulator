// THE PRINTS ON THE NEW ITEM MODELS (the owner, 2026-12-21: cans, bottles, beer mats and pint glasses have their labels
// DRAWN BY THE GAME, the way brands.js draws the clutter's cans; one base model per shape, many labels on it, so a pub
// table gets a mix). Real names and logos, drawn with the canvas (the owner's call 2026-12-06); no pictures pasted in.
//
// Every label is drawn in millimetres ON THE ITEM: the origin is the front of the item (its +z, where the wrap's u is
// 0.5) at the item's own height 0, x to the right, y DOWN the canvas (so a height h metres up the item is y = -h * 1000).
// The base model tells it where its print is (tools/items/build.mjs writes it in the model: `band` y range and radius,
// the colour behind the print at each height `prof`; `disc` for a mat's two faces), so one drawing fits any can it's on.
//   LABELS[key] = { kind: 'wrap' | 'disc' | 'glass', bg, back, fit, draw(g, L) }   (fit [k, from, to]: drawn k times the size, its
//     height `from` (mm) put at `to`: the print's size and place on this shape)
//     wrap: round a can or bottle (bg: a colour, or 'prof': the bottle's own colours behind it; back: drawn again on the
//           back, a can's other side); glass: printed on a glass (nothing behind it: the rest of the glass stays clear);
//     disc: a beer mat, draw(g, L) once per face (L.face 'top' | 'bottom'), the origin the face's middle
//   L: { mm (canvas px a millimetre), circ (mm once round), r (mm), top, bot (canvas y of the band's top and bottom, mm) }
// labelTexture(key, model) -> the CanvasTexture for that label on that base model (made once, kept).
import * as THREE from 'three';
import { text, star, SCRIPT, SERIF, SANS, pepsiGlobe, guinnessHarp, guinnessWord } from './brands.js';
import { drawLabel as monsterLabel, LABEL_W as MW, LABEL_H as MH } from './energycan.js';

const SANS2 = 'Arial, "Helvetica Neue", sans-serif';
const rr = (g, x, y, w, h, r) => { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); };
// words round a circle (a mat's rim): centred on angle a (0 = the top), outward-facing, or along the bottom read left to right
function arcText(g, s, r, a, size, col, { font = SANS, weight = 900, bottom = false, spread = 1 } = {}) {
  g.save(); g.font = `${weight} ${size}px ${font}`; g.fillStyle = col; g.textAlign = 'center'; g.textBaseline = 'middle';
  const ws = [...s].map(ch => g.measureText(ch).width * spread), tot = ws.reduce((x, y) => x + y, 0); let ang = a - (bottom ? -1 : 1) * tot / r / 2;
  for (let i = 0; i < ws.length; i++) { const da = ws[i] / r, at = ang + (bottom ? -1 : 1) * da / 2; g.save(); g.rotate(at); g.translate(0, bottom ? r : -r); if (bottom) g.rotate(Math.PI); g.rotate(bottom ? Math.PI : 0);
    g.fillText([...s][i], 0, 0); g.restore(); ang += (bottom ? -1 : 1) * da; }
  g.restore();
}
function crown(g, x, y, w, col) { g.save(); g.translate(x, y); g.fillStyle = col; g.beginPath(); g.moveTo(-w / 2, 0); g.lineTo(-w / 2, -w * 0.32); g.lineTo(-w * 0.28, -w * 0.14); g.lineTo(-w * 0.12, -w * 0.42); g.lineTo(0, -w * 0.18); g.lineTo(w * 0.12, -w * 0.42); g.lineTo(w * 0.28, -w * 0.14); g.lineTo(w / 2, -w * 0.32); g.lineTo(w / 2, 0); g.closePath(); g.fill();
  for (const k of [-0.5, -0.12, 0.12, 0.5]) { g.beginPath(); g.arc(w * k, k === -0.12 || k === 0.12 ? -w * 0.46 : -w * 0.36, w * 0.05, 0, 7); g.fill(); } g.fillRect(-w / 2, w * 0.04, w, w * 0.08); g.restore(); }
function cokeScript(g, x, y, s, col) { text(g, 'Coca-Cola', x, y, s, col, { font: SCRIPT, weight: 700, style: 'italic' }); }
function ribbon(g, x0, x1, y, amp, w, col) { g.strokeStyle = col; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.moveTo(x0, y); g.bezierCurveTo(x0 + (x1 - x0) * 0.35, y - amp, x0 + (x1 - x0) * 0.6, y + amp, x1, y - amp * 0.3); g.stroke(); }
function fosterF(g, x, y, r) {      // Foster's roundel: a red disc in a blue ring, the yellow F
  g.fillStyle = '#1d4f9f'; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.fillStyle = '#f2b705'; g.beginPath(); g.arc(x, y, r * 0.86, 0, 7); g.fill();
  g.fillStyle = '#c8102e'; g.beginPath(); g.arc(x, y, r * 0.74, 0, 7); g.fill(); text(g, 'F', x, y + r * 0.04, r * 1.1, '#f2b705', { font: SERIF, weight: 900, stroke: '#1d4f9f', lw: r * 0.08 });
}
function tomato(g, x, y, r) { g.fillStyle = '#d7261e'; g.beginPath(); g.ellipse(x, y, r, r * 0.88, 0, 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,0.35)'; g.beginPath(); g.ellipse(x - r * 0.35, y - r * 0.3, r * 0.25, r * 0.15, -0.6, 0, 7); g.fill();
  g.fillStyle = '#2f8a2f'; for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; g.beginPath(); g.ellipse(x + Math.cos(a) * r * 0.22, y - r * 0.82 + Math.sin(a) * r * 0.1, r * 0.25, r * 0.08, a, 0, 7); g.fill(); } }
function sharkMark(g, x, y, s, col) {      // Gymshark's mark: a shark's head in profile, mouth open (drawn as their angled outline)
  g.save(); g.translate(x, y); g.scale(s / 100, s / 100); g.fillStyle = col; g.beginPath();
  g.moveTo(-46, -30); g.lineTo(30, -40); g.lineTo(46, -6); g.lineTo(10, 2); g.lineTo(40, 22); g.lineTo(14, 40); g.lineTo(-10, 18); g.lineTo(-30, 30); g.lineTo(-46, -30); g.closePath(); g.fill();
  g.globalCompositeOperation = 'destination-out'; g.beginPath(); g.moveTo(-20, -14); g.lineTo(18, -20); g.lineTo(24, -8); g.lineTo(-4, -4); g.closePath(); g.fill(); g.restore();
}

export const LABELS = {
  // ---------------------------------------------------------------- 330ml cans (and the same on the crushed ones)
  coke: { kind: 'wrap', ends: true, bg: '#e41e2b', back: true, fit: [0.58, 4, 4], draw(g, L) {
    const W = L.circ * 0.46; ribbon(g, -W / 2, W / 2, 18, 12, 4.2, '#fff'); cokeScript(g, 0, -8, 27, '#fff');
    text(g, 'ORIGINAL TASTE', 0, 30, 5, '#fff', { font: SANS2, weight: 700 }); } },
  cokelight: { kind: 'wrap', ends: true, bg: 'silver', back: true, fit: [0.58, 4, 4], draw(g, L) {
    const W = L.circ * 0.46; ribbon(g, -W / 2, W / 2, 18, 12, 3.6, '#b7bcc2'); cokeScript(g, 0, -8, 27, '#d71920');
    text(g, 'light', 0, 26, 9, '#d71920', { font: SANS2, weight: 400, style: 'italic' }); } },
  pepsimax: { kind: 'wrap', ends: true, bg: '#07090f', back: true, draw(g, L) {
    const gr = g.createLinearGradient(0, -10, 0, 50); gr.addColorStop(0, 'rgba(26,63,168,0)'); gr.addColorStop(1, '#1a3fa8'); g.fillStyle = gr; g.fillRect(-L.circ / 2, -10, L.circ, 60);
    pepsiGlobe(g, 0, -20, 17); text(g, 'PEPSI', 0, -20, 8.5, '#0b0b0b', { font: SANS2, weight: 900 });
    text(g, 'pepsi', -6, 6, 8, '#fff', { font: SANS2, weight: 700 }); text(g, 'MAX', 4, 17, 15, '#fff', { style: 'italic' });
    text(g, 'MAXIMUM TASTE. ZERO SUGAR.', 0, 30, 3.6, '#fff', { font: SANS2, weight: 700 }); } },
  fanta: { kind: 'wrap', ends: true, bg: '#ff8a00', back: true, draw(g, L) {
    const gr = g.createRadialGradient(0, 0, 4, 0, 0, 60); gr.addColorStop(0, '#ffb12a'); gr.addColorStop(1, 'rgba(255,120,0,0)'); g.fillStyle = gr; g.fillRect(-60, -60, 120, 120);
    g.fillStyle = '#3aa935'; g.beginPath(); g.ellipse(-10, -26, 9, 4.5, -0.5, 0, 7); g.fill(); g.beginPath(); g.ellipse(2, -28, 8, 4, 0.4, 0, 7); g.fill();
    text(g, 'FANTA', 0, -10, 19, '#1a3c96', { stroke: '#fff', lw: 3.2 });
    g.fillStyle = '#3aa935'; rr(g, -14, 3, 28, 8, 3); g.fill(); text(g, 'Orange', 0, 7.2, 6, '#fff', { font: SANS2, weight: 700 });
    g.fillStyle = '#ffd23a'; g.beginPath(); g.arc(16, 24, 9, 0, 7); g.fill(); g.strokeStyle = '#ff9a1a'; g.lineWidth = 1; for (let i = 0; i < 8; i++) { g.beginPath(); g.moveTo(16, 24); g.lineTo(16 + Math.cos(i * 0.785) * 8, 24 + Math.sin(i * 0.785) * 8); g.stroke(); }
    } },
  // ---------------------------------------------------------------- 500ml MONSTER (energycan.js's own label, fitted to the new can)
  monster0: { kind: 'wrap', monster: 0 }, monster1: { kind: 'wrap', monster: 1 }, monster2: { kind: 'wrap', monster: 2 },
  // ---------------------------------------------------------------- bottles: printed on the glass, the drink showing round it
  corona: { kind: 'wrap', bg: 'prof', fit: [1.4, 33, 40], draw(g, L) {      // (painted straight on the glass, white with the blue and gold)
    g.fillStyle = '#f7f3e6'; rr(g, -19, 10, 38, 46, 4); g.fill();
    crown(g, 0, 22, 11, '#d4a017'); text(g, 'Corona', 0, 30, 11, '#1b3f8f', { font: SCRIPT, weight: 700, style: 'italic' }); text(g, 'Extra', 0, 39, 7, '#1b3f8f', { font: SCRIPT, weight: 700, style: 'italic' });
    g.fillStyle = '#1b3f8f'; g.fillRect(-19, 45, 38, 7); g.fillStyle = '#d4a017'; g.fillRect(-19, 44, 38, 1.2); text(g, 'LA CERVEZA MAS FINA', 0, 48.6, 3.2, '#f7f3e6', { font: SANS2, weight: 700 }); } },
  kopparberg: { kind: 'wrap', bg: 'prof', fit: [1.4, 30, 38], draw(g, L) {
    g.fillStyle = '#121212'; rr(g, -20, 6, 40, 48, 5); g.fill(); g.strokeStyle = '#c9a227'; g.lineWidth = 0.9; rr(g, -18, 8, 36, 44, 4); g.stroke();
    text(g, 'SWEDISH CIDER', 0, 13, 3.4, '#c9a227', { font: SANS2, weight: 700 });
    for (const [x, c] of [[-6, '#c8261e'], [6, '#e8952a'], [0, '#a51c1c']]) { g.fillStyle = c; g.beginPath(); g.arc(x, 24 + (x ? 0 : 3), 6, 0, 7); g.fill(); }
    g.fillStyle = '#3a8a2a'; g.beginPath(); g.ellipse(4, 16.5, 4, 1.6, -0.4, 0, 7); g.fill();
    text(g, 'KOPPARBERG', 0, 38, 6.6, '#e9c766', { font: SERIF, weight: 700, max: 36 }); text(g, 'Cider Bar', 0, 45.5, 4.6, '#e9c766', { font: SCRIPT, style: 'italic', weight: 700 }); } },
  jackdaniels: { kind: 'wrap', bg: 'prof', fit: [1.45, 29, 38], draw(g, L) {
    g.fillStyle = '#0c0c0c'; g.fillRect(-26, -2, 52, 62); g.strokeStyle = '#efefef'; g.lineWidth = 0.6; g.strokeRect(-23.5, 0.5, 47, 57); g.strokeRect(-22, 2, 44, 54);
    g.save(); g.beginPath(); g.moveTo(-22, 8); g.quadraticCurveTo(0, 0, 22, 8); g.strokeStyle = '#efefef'; g.lineWidth = 0.4; g.stroke(); g.restore();
    text(g, 'Jack Daniel’s', 0, 11, 7.6, '#f4f4f4', { font: SERIF, weight: 700, max: 40 });
    g.fillStyle = '#f4f4f4'; g.beginPath(); g.arc(0, 22, 5.6, 0, 7); g.fill(); text(g, 'No. 7', 0, 22.2, 3.6, '#0c0c0c', { font: SERIF, weight: 700 });
    text(g, 'OLD', -12, 22, 3.4, '#f4f4f4', { font: SERIF, weight: 700 }); text(g, 'BRAND', 12, 22, 3.4, '#f4f4f4', { font: SERIF, weight: 700 });
    text(g, 'Tennessee', 0, 33, 5.4, '#f4f4f4', { font: SCRIPT, weight: 700, style: 'italic' }); text(g, 'SOUR MASH', 0, 39.5, 3.2, '#f4f4f4', { font: SERIF, weight: 700 });
    text(g, 'WHISKEY', 0, 46.5, 6.4, '#f4f4f4', { font: SERIF, weight: 700 }); text(g, '40% vol', 0, 53, 2.8, '#d8d8d8', { font: SANS2, weight: 700 }); } },
  heinz: { kind: 'wrap', bg: '#b5121b', fit: [1.15, -11, -66], draw(g, L) {      // (the bottle red with ketchup, the keystone label on it)
    const k = (s) => { g.beginPath(); g.moveTo(-18 * s, -28 * s); g.lineTo(18 * s, -28 * s); g.lineTo(18 * s, -12 * s); g.quadraticCurveTo(16 * s, 8 * s, 0, 26 * s); g.quadraticCurveTo(-16 * s, 8 * s, -18 * s, -12 * s); g.closePath(); };
    g.save(); g.translate(0, -10); g.fillStyle = '#f2ead6'; k(1); g.fill(); g.strokeStyle = '#2a2a2a'; g.lineWidth = 0.8; k(0.94); g.stroke();
    g.fillStyle = '#1a1a1a'; g.save(); g.rotate(-0.04); g.fillRect(-14, -22, 28, 9); g.restore(); text(g, 'HEINZ', 0, -17.8, 7.4, '#f2ead6', { font: SERIF, weight: 900 });
    text(g, 'TOMATO', 0, -6, 4.6, '#c8102e', { font: SERIF, weight: 900 }); text(g, 'KETCHUP', 0, 0, 5.6, '#1a1a1a', { font: SERIF, weight: 900 });
    tomato(g, 0, 11, 5); g.restore(); } },
  hellmanns: { kind: 'wrap', bg: 'prof', fit: [1.4, -17, -66], draw(g, L) {
    g.fillStyle = '#1d5fb3'; rr(g, -22, -38, 44, 12, 2); g.fill(); g.fillStyle = '#e8c22a'; g.fillRect(-22, -27, 44, 1);
    text(g, 'HELLMANN’S', 0, -33, 6.4, '#fff', { max: 40 }); text(g, 'EST. 1913', 0, -28.8, 2.4, '#fff', { font: SANS2, weight: 700 });
    g.fillStyle = '#ffd21f'; rr(g, -16, -22, 32, 26, 3); g.fill(); text(g, 'REAL', 0, -13, 10, '#1d5fb3'); text(g, 'MAYONNAISE', 0, -4, 3.8, '#1d5fb3', { font: SANS2, weight: 900 });
    g.fillStyle = '#fffbea'; g.beginPath(); g.ellipse(5, 0, 3.6, 4.6, 0.3, 0, 7); g.fill(); g.fillStyle = '#f2b41c'; g.beginPath(); g.arc(-2, 1, 2.6, 0, 7); g.fill(); } },
  gymshark: { kind: 'wrap', bg: 'prof', fit: [1.6, 13, 12], draw(g, L) {
    g.fillStyle = 'rgba(238,240,242,0.95)'; rr(g, -15, -4, 30, 34, 2.5); g.fill(); sharkMark(g, 0, 7, 16, '#6b6f74'); text(g, 'GYMSHARK', 0, 23, 4.4, '#55595e', { font: SANS2, weight: 700 }); } },
  // ---------------------------------------------------------------- beer mats: both faces (draw is called for each)
  matcorona: { kind: 'disc', draw(g, L) { const r = L.r; mat(g, r, '#efe6cf', '#1b3f8f');
    if (L.face === 'bottom') { text(g, 'Corona', 0, 0, r * 0.4, '#1b3f8f', { font: SCRIPT, weight: 700, style: 'italic' }); return; }
    crown(g, 0, -r * 0.42, r * 0.34, '#d4a017'); text(g, 'Corona', 0, -r * 0.12, r * 0.42, '#1b3f8f', { font: SCRIPT, weight: 700, style: 'italic' }); text(g, 'Extra', r * 0.18, r * 0.2, r * 0.26, '#1b3f8f', { font: SCRIPT, weight: 700, style: 'italic' });
    g.save(); g.beginPath(); g.arc(0, 0, r * 0.9, 0, 7); g.clip(); g.fillStyle = '#1b3f8f'; g.fillRect(-r, r * 0.38, 2 * r, r); g.restore();
    text(g, 'CERVEZA MAS FINA', 0, r * 0.52, r * 0.1, '#efe6cf', { font: SANS2, weight: 900 }); text(g, 'IMPORTED', 0, r * 0.68, r * 0.08, '#efe6cf', { font: SANS2, weight: 700 }); } },
  matjubel: { kind: 'disc', draw(g, L) { const r = L.r; mat(g, r, '#f4f6f8', '#1f63b3'); g.strokeStyle = '#1f63b3'; g.lineWidth = r * 0.12; g.beginPath(); g.arc(0, 0, r * 0.84, 0, 7); g.stroke();
    g.save(); g.rotate(-0.2); text(g, 'JUBEL', 0, -r * 0.05, r * 0.42, '#1f63b3', { stroke: '#f4f6f8', lw: r * 0.03 }); g.fillStyle = '#1f63b3'; g.fillRect(-r * 0.42, r * 0.2, r * 0.84, r * 0.2); text(g, 'BEER', 0, r * 0.3, r * 0.15, '#f4f6f8'); g.restore();
    for (const a of [-0.9, -0.6, -0.3]) { g.fillStyle = '#1f63b3'; g.beginPath(); g.arc(Math.sin(a) * r * 0.55 - r * 0.1, -Math.cos(a) * r * 0.55, r * 0.05, 0, 7); g.fill(); } } },
  matguinness: { kind: 'disc', draw(g, L) { const r = L.r; mat(g, r, '#0d0d0d', '#c9a227');
    g.save(); g.translate(-r * 0.13, -r * 0.62); guinnessHarp(g, r * 0.26, r * 0.35, 'both', '#c9a227', '#e2c25c'); g.restore();
    g.save(); g.translate(-r * 0.62, -r * 0.15); guinnessWord(g, r * 1.24, r * 0.26, '#f1e7cc'); g.restore();
    text(g, 'EXTRA STOUT', 0, r * 0.22, r * 0.11, '#f1e7cc', { font: SERIF, weight: 700 }); text(g, 'A. Guinness', 0, r * 0.42, r * 0.11, '#c9a227', { font: SCRIPT, style: 'italic', weight: 700 });
    arcText(g, 'ST. JAMES’S GATE DUBLIN', r * 0.8, Math.PI, r * 0.09, '#c9a227', { bottom: true, weight: 700, font: SERIF }); } },
  matmadri: { kind: 'disc', draw(g, L) { const r = L.r; mat(g, r, '#f6f1e6', '#2a4f9a'); g.strokeStyle = '#c8202a'; g.lineWidth = r * 0.14; g.beginPath(); g.arc(0, 0, r * 0.82, 0.2, Math.PI - 0.2); g.stroke();
    arcText(g, 'MADRÍ EXCEPCIONAL', r * 0.82, 0, r * 0.1, '#2a4f9a', { weight: 900 }); arcText(g, 'MADRÍ EXCEPCIONAL', r * 0.82, Math.PI, r * 0.1, '#f6f1e6', { bottom: true, weight: 900 });
    text(g, 'M', 0, -r * 0.33, r * 0.26, '#2a4f9a', { font: SERIF }); text(g, 'MADRÍ', 0, -r * 0.02, r * 0.34, '#c8202a', { font: SERIF, weight: 900 }); text(g, 'EXCEPCIONAL', 0, r * 0.22, r * 0.1, '#2a4f9a', { font: SERIF, weight: 700 }); } },
  matfosters: { kind: 'disc', draw(g, L) { const r = L.r; mat(g, r, '#f1e8d2', '#1d4f9f'); fosterF(g, -r * 0.3, -r * 0.38, r * 0.22);
    g.save(); g.rotate(-0.18); text(g, 'Foster’s', r * 0.05, r * 0.02, r * 0.4, '#c8102e', { font: SCRIPT, weight: 700, style: 'italic', stroke: '#f1e8d2', lw: r * 0.02 }); g.restore();
    text(g, 'AUSTRALIAN FOR BEER', 0, r * 0.42, r * 0.1, '#1d4f9f', { font: SANS2, weight: 900 }); } },
  // ---------------------------------------------------------------- pint glasses: printed on the glass, nothing behind it
  pintguinness: { kind: 'glass', draw(g, L) { g.save(); g.translate(-10, -16); guinnessHarp(g, 20, 27, 'both', '#d4a937', '#f2cf5c'); g.restore(); g.save(); g.translate(-28, 17); guinnessWord(g, 56, 10.3, '#f3ead2'); g.restore(); } },
  pintfosters: { kind: 'glass', draw(g, L) { g.fillStyle = '#1d4f9f'; g.beginPath(); g.ellipse(0, -4, 17, 25, 0, 0, 7); g.fill(); g.strokeStyle = '#f2b705'; g.lineWidth = 1.2; g.beginPath(); g.ellipse(0, -4, 15.5, 23.5, 0, 0, 7); g.stroke();
    fosterF(g, 0, -12, 9); text(g, 'FOSTER’S', 0, 4, 7, '#fff', { max: 30 }); text(g, 'LAGER', 0, 11.5, 5, '#f2b705'); } },
  pintcorona: { kind: 'glass', draw(g, L) { crown(g, 0, -12, 13, '#d4a017'); text(g, 'Corona', 0, -2, 13, '#1b3f8f', { font: SCRIPT, weight: 700, style: 'italic', stroke: '#f7f3e6', lw: 1 }); text(g, 'Extra', 4, 8, 8, '#1b3f8f', { font: SCRIPT, weight: 700, style: 'italic', stroke: '#f7f3e6', lw: 0.8 }); } },
  pintmadri: { kind: 'glass', draw(g, L) { g.fillStyle = '#c8202a'; rr(g, -11, -16, 22, 30, 2); g.fill(); g.strokeStyle = '#f2d48a'; g.lineWidth = 0.6; rr(g, -10, -15, 20, 28, 1.5); g.stroke();
    g.fillStyle = '#f6f1e6'; g.beginPath(); g.arc(0, -8, 3.2, 0, 7); g.fill(); g.fillRect(-3, -5, 6, 8); text(g, 'MADRÍ', 0, 6.5, 5.2, '#f6f1e6', { font: SERIF, weight: 900 }); text(g, 'EXCEPCIÓN', 0, 11, 2.5, '#f2d48a', { font: SANS2, weight: 700 });
    text(g, 'CERVEZA DE MADRID', 0, 18, 2.6, '#c8202a', { font: SANS2, weight: 700 }); } },
};
// a beer mat's board: the face's colour, a printed ring in the brand's colour round the edge
function mat(g, r, bg, ring) { g.fillStyle = bg; g.beginPath(); g.arc(0, 0, r * 1.02, 0, 7); g.fill(); g.strokeStyle = ring; g.lineWidth = r * 0.05; g.beginPath(); g.arc(0, 0, r * 0.93, 0, 7); g.stroke(); }
// a 330ml can's shoulder and base: plain aluminium above and below the printed wall
function silverEnds(g, L) { const sv = (y0, y1) => { const gr = g.createLinearGradient(0, y0, 0, y1); gr.addColorStop(0, '#dfe3e6'); gr.addColorStop(0.5, '#b9bec4'); gr.addColorStop(1, '#d7dbdf'); g.fillStyle = gr; g.fillRect(-L.circ, y0, L.circ * 2, y1 - y0); };
  sv(L.top - 2, -L.wallTop); sv(-L.wallBot, L.bot + 2); }

// ---------------------------------------------------------------------------------------------------------------------
const CACHE = new Map();
export const labelKeys = () => Object.keys(LABELS);
// the label's picture for one base model (its extras: band / disc / rim, from the model file)
export function labelTexture(key, model) {
  const id = key + '@' + model.name; if (CACHE.has(id)) return CACHE.get(id);
  const D = LABELS[key]; if (!D) throw new Error('labels: no label ' + key);
  const ex = model.ext || {}; let c = document.createElement('canvas'); const g = c.getContext('2d', { willReadFrequently: D.kind === 'glass' });
  if (D.kind === 'disc') {
    const R = ex.disc ? ex.disc.r * 1000 : 52; c.width = 768; c.height = 384; const mm = 192 / R;      // (each face 384px: 3.7 a millimetre)
    for (const face of ['top', 'bottom']) { g.save(); g.translate(face === 'top' ? 192 : 576, 192); g.scale(mm, mm);
      D.draw(g, { mm, r: R, face }); g.restore(); }
  } else {
    const b = ex.band || { y: [-0.06, 0.06], r: 0.033 }, circ = 2 * Math.PI * b.r * 1000, top = -b.y[1] * 1000, bot = -b.y[0] * 1000;
    const W = circ > 250 || D.kind === 'glass' ? 1024 : 512, mm = W / circ, H = Math.max(64, Math.min(1024, Math.round((bot - top) * mm)));      // (about 3 pixels a millimetre: sharp in your hand on a phone, a quarter of the memory of 1024 all round)
    c.width = W; c.height = H; g.save(); g.scale(1, H / ((bot - top) * mm));      // (the band's height to the canvas's exactly)
    g.translate(W / 2, -top * mm); g.scale(mm, mm);
    const L = { mm, circ, r: b.r * 1000, top, bot, wallTop: ex.wall ? ex.wall[1] * 1000 : (b.y[1] - 0.008) * 1000, wallBot: ex.wall ? ex.wall[0] * 1000 : (b.y[0] + 0.006) * 1000 };
    if (D.monster !== undefined) monsterOn(g, L, D.monster);
    else {
      if (D.kind === 'wrap') { const bg = D.bg === 'prof' ? profGrad(g, b, top, bot) : D.bg === 'silver' ? silverGrad(g, L) : D.bg; g.fillStyle = bg || '#888'; g.fillRect(-circ, top - 1, circ * 2, bot - top + 2); }
      const [k, from, to] = D.fit || [1, 0, 0];      // (fit: the drawing scaled by k, its height `from` moved to `to`)
      for (const dx of D.back ? [0, -circ / 2, circ / 2] : [0]) { g.save(); g.translate(dx, to); g.scale(k, k); g.translate(0, -from); D.draw(g, L); g.restore(); }
      if (D.ends) silverEnds(g, L);
    }
    g.restore();
  }
  // a glass's print is a small patch on a clear glass: only the patch kept (a clear pixel round it), the uv mapped onto it
  let crop = null;
  if (D.kind === 'glass') { const d = g.getImageData(0, 0, c.width, c.height).data; let x0 = c.width, y0 = c.height, x1 = -1, y1 = -1;
    for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) if (d[(y * c.width + x) * 4 + 3] > 0) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    if (x1 >= 0) { x0 = Math.max(0, x0 - 2); y0 = Math.max(0, y0 - 2); x1 = Math.min(c.width - 1, x1 + 2); y1 = Math.min(c.height - 1, y1 + 2);
      const k = document.createElement('canvas'); k.width = x1 - x0 + 1; k.height = y1 - y0 + 1; k.getContext('2d').drawImage(c, -x0, -y0);
      crop = [x0 / c.width, y0 / c.height, k.width / c.width, k.height / c.height]; c = k; } }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.flipY = false; t.anisotropy = 8;
  t.wrapS = D.kind === 'disc' || crop ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping; t.wrapT = THREE.ClampToEdgeWrapping;
  if (crop) { t.repeat.set(1 / crop[2], 1 / crop[3]); t.offset.set(-crop[0] / crop[2], -crop[1] / crop[3]); }
  t.userData = { keep: true, keepCPU: true, itemLabel: key };      // (keepCPU: the title's Ronnie holds drinks too, on its own renderer)
  CACHE.set(id, t); return t;
}
// the colour behind a bottle's print, top to bottom: the bottle's own (the model's prof)
function profGrad(g, b, top, bot) { const p = (b.prof || []).filter(Boolean); if (!p.length) return '#c8a050'; const gr = g.createLinearGradient(0, top, 0, bot); p.forEach((c, i) => gr.addColorStop(p.length === 1 ? 0 : i / (p.length - 1), c)); return gr; }
function silverGrad(g, L) { const gr = g.createLinearGradient(-L.circ / 2, 0, L.circ / 2, 0); for (let i = 0; i <= 8; i++) gr.addColorStop(i / 8, i % 2 ? '#c7ccd1' : '#e6e9ec'); return gr; }
// MONSTER's own label (energycan.js: 1024 x 800, the top 32 rows plain metal, the rest the print from -77.5mm to +77.2mm
// on a 168mm can) laid onto the new can at the same heights
let _mc = null;
function monsterOn(g, L, i) {
  if (!_mc) { _mc = document.createElement('canvas'); _mc.width = MW; _mc.height = MH; }
  const m = _mc.getContext('2d'); m.clearRect(0, 0, MW, MH); monsterLabel(m, i);
  const STRIP = 32, LB0 = -77.5, LB1 = 77.2;
  g.drawImage(_mc, 0, 4, MW, 8, -L.circ, L.top - 1, L.circ * 2, -LB1 - L.top + 1);      // (the plain metal above the print)
  g.drawImage(_mc, 0, 4, MW, 8, -L.circ, -LB0, L.circ * 2, L.bot - -LB0 + 1);           // (...and below it)
  g.drawImage(_mc, 0, STRIP, MW, MH - STRIP, -L.circ / 2, -LB1, L.circ, LB1 - LB0);
}
