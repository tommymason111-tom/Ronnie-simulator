// Canvas-drawn textures: posters, labels, signs, wallpaper, the can label...
// Drawing them at load time means no image files and very little memory.
import * as THREE from 'three';

// (a material's copy() writes its userData out as text and reads it in again, and a picture kept in there was packed up whole as a PNG for it:
// 2.6 s with the page stopped for one patch of grass in Lewis's garden. Nothing here ever wants a picture as text: its name's enough)
THREE.Texture.prototype.toJSON = function () { return { uuid: this.uuid }; };

// SIGNS DRAWN WHEN THEY'RE NEEDED: while a level's made (main.js drawLater), a sign's picture waits to be drawn: the pub's
// ~85MB of signs were all held through the very peak of loading (what an iPhone closes a page for). The ones packed onto
// sheets (perf.js atlasSigns) are drawn one at a time into one spare canvas and copied on, so their own are never drawn;
// every other one is drawn the moment the level's made (or sooner, if anything asks for its canvas). Same pictures (2.31.225)
let LATER = null, SPARE = null;
export function drawLater(on) {
  if (on) { LATER = new Set(); return; }
  const l = LATER; LATER = null; if (SPARE) { SPARE.width = SPARE.height = 0; SPARE = null; }
  if (l) for (const c of l) drawNow(c);
}
function drawNow(c) {
  const f = c.__draw; if (!f) return;
  delete c.__draw; delete c.getContext; if (LATER) LATER.delete(c);
  if (c.width && c.height) f(c.getContext('2d'));      // (one freed already (packed: memory.js) stays empty)
}
// a picture to copy from: a sign still waiting, drawn into the spare canvas (a fresh canvas's state, sized to it)
export function drawnCanvas(c) {
  if (!c || !c.__draw) return c;
  if (!SPARE) SPARE = document.createElement('canvas');
  SPARE.width = c.width; SPARE.height = c.height; c.__draw(SPARE.getContext('2d')); return SPARE;
}
// (a picture whose canvas was let go of once it was on the chip (memory.js, perf.js's packed signs): a {width, height}
// left in its place. A cache that hands its pictures to every game on the page makes a new one instead: a later game
// may need it sent to the chip again (a copy with other wrapping, a sign that was packed), and there'd be nothing to send)
// (or its stand-in, memory.js goNow: __gone. A picture can share its canvas with the one that went (the cache's own, and the copies of it that
// were on the walls), and not have gone itself)
export const canvasGone = (t) => { const im = t && t.image; return !!(t && t.__gone) || !!(im && (im.__gone || (im.__once && !im.width))) || !!im && Object.getPrototypeOf(im) === Object.prototype && Object.keys(im).every(k => k === 'width' || k === 'height'); };
export function canvasTex(w, h, draw, { repeat = null, mips = true, later = false, read = false } = {}) {      // (read: its colours are read back by whoever asked for it, so it's drawn off the graphics chip: read from the chip, the whole page stops till that's caught up)
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  if (later && LATER) { c.__draw = (g) => draw(g, w, h); c.getContext = (...a) => { drawNow(c); return c.getContext(...a); }; LATER.add(c); }
  else draw(read ? c.getContext('2d', { willReadFrequently: true }) : c.getContext('2d'), w, h);
  c.__once = true;      // (drawn once, here: only its texture holds it, so once that's on the chip the canvas itself can go at once (memory.js), not whenever the browser cleans up)
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  if (!mips) { t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; }
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat[0], repeat[1]); }
  return t;
}

export const FONT = '"Arial Black", "Impact", "Helvetica Neue", Arial, sans-serif';

// Word-wrap text inside a box, shrinking the font until it fits.
export function fitText(g, text, x, y, maxW, maxH, startSize, { color = '#111', font = FONT, lineGap = 1.12, align = 'center', minSize = 10 } = {}) {
  let size = startSize, lines;
  for (; size > minSize; size -= 2) {
    g.font = `900 ${size}px ${font}`;
    lines = wrap(g, text, maxW);
    if (lines.length * size * lineGap <= maxH && lines.every(l => g.measureText(l).width <= maxW)) break;
  }
  g.fillStyle = color; g.textAlign = align; g.textBaseline = 'middle';
  const total = lines.length * size * lineGap;
  const ax = align === 'center' ? x + maxW / 2 : x;
  lines.forEach((l, i) => g.fillText(l, ax, y + (maxH - total) / 2 + size * lineGap * (i + 0.5)));
  if (globalThis.__rsMisfit && !(total <= maxH + 1 && lines.every(l => g.measureText(l).width <= maxW + 1))) globalThis.__rsMisfit.push({ text, w: Math.round(maxW), h: Math.round(maxH), size });      // (words that didn't fit their box: tests/signfit.test.mjs)
  return total <= maxH + 1 && lines.every(l => g.measureText(l).width <= maxW + 1);
}
// would this text fit a sign of this many pixels at a readable size? (no drawing)
const _mc = document.createElement('canvas').getContext('2d');
export function signFits(text, w, h, size, minSize) {
  const padX = w * 0.06, padY = Math.min(h * 0.14, w * 0.06), maxW = w - padX * 2, maxH = h - padY * 2;
  for (let s = size; s >= minSize; s -= 2) { _mc.font = `900 ${s}px ${FONT}`; const lines = wrap(_mc, text, maxW); if (lines.length * s * 1.12 <= maxH && lines.every(l => _mc.measureText(l).width <= maxW)) return true; }
  return false;
}

export function wrap(g, text, maxW) {
  const out = [];
  for (const para of text.split('\n')) {
    let line = '';
    for (const word of para.split(' ')) {
      const test = line ? line + ' ' + word : word;
      if (g.measureText(test).width > maxW && line) { out.push(line); line = word; }
      else line = test;
    }
    out.push(line);
  }
  return out;
}

export function roundRect(g, x, y, w, h, r) {
  g.beginPath();
  g.moveTo(x + r, y); g.lineTo(x + w - r, y); g.quadraticCurveTo(x + w, y, x + w, y + r);
  g.lineTo(x + w, y + h - r); g.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  g.lineTo(x + r, y + h); g.quadraticCurveTo(x, y + h, x, y + h - r);
  g.lineTo(x, y + r); g.quadraticCurveTo(x, y, x + r, y); g.closePath();
}

// A simple sign/poster: background, optional border, wrapped text.
export function signTex(text, { w = 512, h = 512, bg = '#fff8e7', fg = '#1a1a1a', border = '#c0392b', size = 72, title = null, titleColor = '#c0392b', minSize = 10 } = {}) {
  return canvasTex(w, h, (g) => {
    g.fillStyle = bg; g.fillRect(0, 0, w, h);
    if (border) { g.strokeStyle = border; g.lineWidth = Math.max(8, w * 0.03); g.strokeRect(g.lineWidth / 2, g.lineWidth / 2, w - g.lineWidth, h - g.lineWidth); }
    const pad = w * 0.08, padX = w * 0.06, padY = Math.min(h * 0.14, w * 0.06);
    if (title) {
      fitText(g, title, pad, pad, w - pad * 2, h * 0.28, size * 1.4, { color: titleColor });
      fitText(g, text, pad, h * 0.32, w - pad * 2, h * 0.6, size, { color: fg });
    } else fitText(g, text, padX, padY, w - padX * 2, h - padY * 2, size, { color: fg, minSize });
  }, { later: true });
}

// Wallpaper with a soft fake ambient-occlusion gradient at floor and ceiling.
export function wallTex() {
  return canvasTex(256, 512, (g, w, h) => {
    g.fillStyle = '#e9dcc6'; g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(160,130,95,0.12)';
    for (let x = 0; x < w; x += 32) g.fillRect(x, 0, 12, h);
    const ao = g.createLinearGradient(0, 0, 0, h);
    ao.addColorStop(0, 'rgba(60,40,20,0.35)'); ao.addColorStop(0.12, 'rgba(60,40,20,0)');
    ao.addColorStop(0.85, 'rgba(60,40,20,0)'); ao.addColorStop(1, 'rgba(60,40,20,0.45)');
    g.fillStyle = ao; g.fillRect(0, 0, w, h);
  });
}

export function floorTex() {
  return canvasTex(512, 512, (g, w, h) => {
    const plank = 64;
    for (let y = 0; y < h; y += plank) {
      for (let x = -((y / plank) % 2) * 128; x < w; x += 256) {
        const v = 150 + Math.floor(Math.random() * 30);
        g.fillStyle = `rgb(${v},${Math.floor(v * 0.68)},${Math.floor(v * 0.42)})`;
        g.fillRect(x, y, 256, plank);
        g.strokeStyle = 'rgba(60,35,15,0.6)'; g.lineWidth = 3; g.strokeRect(x, y, 256, plank);
        g.strokeStyle = 'rgba(90,55,25,0.18)'; g.lineWidth = 1;
        for (let k = 0; k < 5; k++) { g.beginPath(); g.moveTo(x, y + 10 + k * 10); g.bezierCurveTo(x + 80, y + 5 + k * 11, x + 160, y + 15 + k * 9, x + 256, y + 10 + k * 10); g.stroke(); }
      }
    }
  }, { repeat: [3, 3] });
}

// Soft round shadow blob (used under Tommy).
export function blobTex() {
  return canvasTex(128, 128, (g, w, h) => {
    const r = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
    r.addColorStop(0, 'rgba(0,0,0,0.55)'); r.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = r; g.fillRect(0, 0, w, h);
  });
}

// Blinds light stripes on the floor (fake projected "cookie" from section 39.1).
export function stripesTex() {
  return canvasTex(256, 256, (g, w, h) => {
    for (let y = 0; y < h; y += 32) {
      const grad = g.createLinearGradient(0, 0, w, 0);
      grad.addColorStop(0, 'rgba(255,217,160,0)'); grad.addColorStop(0.2, 'rgba(255,217,160,0.55)');
      grad.addColorStop(0.8, 'rgba(255,217,160,0.55)'); grad.addColorStop(1, 'rgba(255,217,160,0)');
      g.fillStyle = grad; g.fillRect(0, y + 4, w, 18);
    }
  }, { mips: true });
}

// Vertical fade used for the sunbeam volumes and Tommy's spotlight cone.
export function beamTex() {
  return canvasTex(64, 256, (g, w, h) => {
    const grad = g.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, 'rgba(255,255,255,0.9)'); grad.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = grad; g.fillRect(0, 0, w, h);
    const side = g.createLinearGradient(0, 0, w, 0);
    side.addColorStop(0, 'rgba(0,0,0,1)'); side.addColorStop(0.3, 'rgba(0,0,0,0)');
    side.addColorStop(0.7, 'rgba(0,0,0,0)'); side.addColorStop(1, 'rgba(0,0,0,1)');
    g.globalCompositeOperation = 'destination-out'; g.fillStyle = side; g.fillRect(0, 0, w, h);
  });
}
