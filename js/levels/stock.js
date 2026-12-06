// Fully stocked shelves for Lidl: rows of real 3D products (printed cereal boxes, crisp bags,
// tins with labels, pasta bags, fizzy-drink bottles with caps, cans, biscuit tubes, loaves in
// bags, jars of spreads), packed along every shelf facing the aisle, a few gaps where things
// have sold out. All instanced: one draw call per product design.
import * as THREE from 'three';
import { canvasTex } from '../textures.js';
import { canGeo, canMat } from '../energycan.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const FONT = '"Arial Black", Impact, sans-serif';
const txt = (g, s, x, y, size, col, maxW, rot = 0) => { g.save(); g.translate(x, y); g.rotate(rot); g.fillStyle = col; let f = size; do { g.font = `900 ${f}px ${FONT}`; f -= 2; } while (g.measureText(s).width > maxW && f > 8); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s, 0, 0); g.restore(); };

// ---------- printed faces ----------
const CEREALS = [['CRUNCHO', '#e53935', '#ffd400'], ['CHOCO POPS', '#5d3a1a', '#ffb300'], ['OATY O\'S', '#f6e6b0', '#2e7d32'], ['FROSTED FLAKES', '#1e88e5', '#ffffff']];
function cerealFront([name, bg, fg]) {
  return canvasTex(128, 192, (g, w, h) => {
    g.fillStyle = bg; g.fillRect(0, 0, w, h);
    g.fillStyle = fg; g.beginPath(); g.ellipse(w / 2, 40, 54, 26, 0, 0, 7); g.fill();
    txt(g, name, w / 2, 40, 22, bg === '#f6e6b0' ? '#5d3a1a' : bg, 96);
    g.fillStyle = '#fff'; g.beginPath(); g.ellipse(w / 2, 128, 46, 30, 0, 0, 7); g.fill();                    // the bowl
    g.fillStyle = '#e0e0e0'; g.fillRect(w / 2 - 46, 128, 92, 30);
    for (let i = 0; i < 16; i++) { g.fillStyle = fg; g.beginPath(); g.arc(w / 2 - 34 + (i % 8) * 10, 118 + Math.floor(i / 8) * 8, 5, 0, 7); g.fill(); }
    txt(g, 'NEW! MORE CRUNCH', w / 2, 178, 11, fg, 120);
  });
}
const sideTex = (bg) => canvasTex(64, 64, (g, w, h) => { g.fillStyle = bg; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(255,255,255,0.25)'; g.fillRect(8, 10, w - 16, 4); g.fillRect(8, 22, w - 26, 3); g.fillRect(8, 30, w - 20, 3); });
const CRISPS = [['READY SALTED', '#c8102e'], ['SALT & VINEGAR', '#1e5aa8'], ['CHEESE & ONION', '#2e7d32'], ['PRAWN COCKTAIL', '#d81b60']];
function crispFront([flav, bg]) {
  return canvasTex(128, 192, (g, w, h) => {
    g.fillStyle = bg; g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(255,255,255,0.25)'; for (let x = 0; x < w; x += 5) { g.fillRect(x, 0, 2, 12); g.fillRect(x, h - 12, 2, 12); }
    g.fillStyle = '#ffd400'; g.beginPath(); g.ellipse(w / 2, 62, 52, 32, -0.2, 0, 7); g.fill();
    txt(g, 'CRISPS', w / 2, 62, 26, '#c8102e', 96, -0.2);
    for (let i = 0; i < 5; i++) { g.fillStyle = '#f2c14e'; g.beginPath(); g.ellipse(26 + i * 19, 120 + (i % 2) * 6, 13, 9, i, 0, 7); g.fill(); }
    txt(g, flav, w / 2, 160, 14, '#fff', 116); txt(g, '6 PACK', w / 2, 180, 11, '#ffd400', 116);
  });
}
const TINS = [['BEANS', '#1e88e5', '#ff7043'], ['TOMATO SOUP', '#c62828', '#fff3e0'], ['SWEETCORN', '#2e7d32', '#ffd54f'], ['SPAGHETTI HOOPS', '#ff8f00', '#e53935']];
function tinTex([name, bg, art]) {
  // tin lathe: 8 points, body (label) between points 2 and 3 (v 2/7..3/7)
  return canvasTex(256, 256, (g, w, h) => {
    const met = g.createLinearGradient(0, 0, w, 0); ['#8f959b', '#e3e7ea', '#8f959b'].forEach((c, i) => met.addColorStop(i / 2, c)); g.fillStyle = met; g.fillRect(0, 0, w, h);
    const y0 = h * (1 - 3 / 7), y1 = h * (1 - 2 / 7); g.fillStyle = bg; g.fillRect(0, y0, w, y1 - y0);
    for (const cx of [w * 0.25, w * 0.75]) { g.fillStyle = art; g.beginPath(); g.arc(cx, (y0 + y1) / 2 + 10, 16, 0, 7); g.fill(); txt(g, name, cx, y0 + 18, 16, '#fff', 120); }
  });
}
const PASTA = [['FUSILLI', '#1565c0'], ['PENNE', '#2e7d32'], ['SPAGHETTI', '#c62828']];
function pastaFront([name, bg]) {
  return canvasTex(128, 192, (g, w, h) => {
    g.fillStyle = '#f4ecd8'; g.fillRect(0, 0, w, h); g.fillStyle = bg; g.fillRect(0, 0, w, 52); g.fillRect(0, h - 30, w, 30);
    txt(g, name, w / 2, 28, 22, '#fff', 110);
    g.fillStyle = '#e7c46a'; for (let i = 0; i < 22; i++) { g.save(); g.translate(22 + (i % 5) * 21, 72 + Math.floor(i / 5) * 19); g.rotate(i); g.fillRect(-9, -3, 18, 6); g.restore(); }   // through the window
    txt(g, '500g', w / 2, h - 15, 14, '#fff', 100);
  });
}
const DRINKS = [['KOLA', '#3a1a0a', '#c8102e'], ['ORANJ', '#ff8f00', '#1e5aa8'], ['LEMONADE', '#e8f5c8', '#2e7d32'], ['WATER', '#d8eef8', '#1e88e5']];
function bottleTex([name, liquid, label]) {
  // bottle lathe: 10 points, body between points 2 and 3 (v 2/9..3/9); the label is the middle of it
  return canvasTex(128, 512, (g, w, h) => {
    g.fillStyle = liquid; g.fillRect(0, 0, w, h);
    const sh = g.createLinearGradient(0, 0, w, 0); sh.addColorStop(0, 'rgba(255,255,255,0)'); sh.addColorStop(0.12, 'rgba(255,255,255,0.45)'); sh.addColorStop(0.22, 'rgba(255,255,255,0)'); g.fillStyle = sh; g.fillRect(0, 0, w, h);
    const b0 = h * (1 - 3 / 9), b1 = h * (1 - 2 / 9), y0 = b0 + (b1 - b0) * 0.3, y1 = b0 + (b1 - b0) * 0.75; g.fillStyle = label; g.fillRect(0, y0, w, y1 - y0);
    g.fillStyle = '#fff'; g.fillRect(0, y0 + 4, w, 3); txt(g, name, w / 4, (y0 + y1) / 2, 16, '#fff', 60); txt(g, name, 3 * w / 4, (y0 + y1) / 2, 16, '#fff', 60);
  });
}
const CANS = [['KOLA', '#c8102e', '#fff'], ['FIZZ', '#1e5aa8', '#ffd400'], ['GINGER', '#f4f0e0', '#2e7d32']];      // (MONSTER: its own 500ml cans, energycan.js, cat 'energy')
function canTex([name, bg, fg]) {
  return canvasTex(256, 256, (g, w, h) => {
    const met = g.createLinearGradient(0, 0, w, 0); ['#9aa0a6', '#eef1f3', '#9aa0a6'].forEach((c, i) => met.addColorStop(i / 2, c)); g.fillStyle = met; g.fillRect(0, 0, w, h);
    const y0 = h * (1 - 3 / 6), y1 = h * (1 - 2 / 6); g.fillStyle = bg; g.fillRect(0, y0, w, y1 - y0);
    for (const cx of [w * 0.25, w * 0.75]) { g.save(); g.translate(cx, (y0 + y1) / 2); g.rotate(-Math.PI / 2); g.translate(-cx, -(y0 + y1) / 2); txt(g, name, cx, (y0 + y1) / 2, 22, fg, 90); g.restore(); }
  });
}
const BISCUITS = [['DIGESTIVES', '#1e5aa8'], ['CHOCOLATE HOBS', '#5d3a1a'], ['CUSTARD CREAMS', '#f9a825']];
const wrapTex = ([name, bg]) => canvasTex(256, 128, (g, w, h) => { g.fillStyle = bg; g.fillRect(0, 0, w, h); g.fillStyle = '#e0b070'; for (let i = 0; i < 4; i++) { g.beginPath(); g.arc(40 + i * 60, h / 2 + 14, 18, 0, 7); g.fill(); } txt(g, name, w / 2, 26, 22, '#fff', 230); });
const BREAD = [['WHITE', '#1e5aa8'], ['WHOLEMEAL', '#8d6e63']];
const breadTex = ([name, bg]) => canvasTex(256, 128, (g, w, h) => { g.fillStyle = '#e8d2a0'; g.fillRect(0, 0, w, h); for (let i = 0; i < 40; i++) { g.fillStyle = 'rgba(160,110,50,0.25)'; g.fillRect(Math.random() * w, Math.random() * h, 3, 3); } g.fillStyle = bg; g.fillRect(0, h * 0.35, w, h * 0.32); txt(g, name + ' BREAD', w / 2, h * 0.51, 24, '#fff', 230); g.fillStyle = 'rgba(255,255,255,0.35)'; g.fillRect(0, 0, w, 8); });
const JARS = [['#5d3a1a', 'CHOC SPREAD'], ['#c8892a', 'PEANUT'], ['#b71c1c', 'JAM']];
function jarTex([fill, name]) {
  // jar lathe: 8 points, body between points 2 and 3
  return canvasTex(128, 256, (g, w, h) => { g.fillStyle = fill; g.fillRect(0, 0, w, h); const y0 = h * (1 - 3 / 7) + 6, y1 = h * (1 - 2 / 7) - 6; g.fillStyle = '#fff8e1'; g.fillRect(0, y0, w, y1 - y0); txt(g, name, w / 4, (y0 + y1) / 2, 14, fill, 60); txt(g, name, 3 * w / 4, (y0 + y1) / 2, 14, fill, 60); });
}
const priceTex = () => canvasTex(512, 32, (g, w, h) => {
  g.fillStyle = '#1e4ea8'; g.fillRect(0, 0, w, h);                                                             // blue shelf-edge strip
  for (let x = 0; x < w; x += 128) { g.fillStyle = '#ffd400'; g.fillRect(x + 8, 3, 74, h - 6); txt(g, '£' + (0.49 + ((x / 128) * 0.37) % 2.5).toFixed(2), x + 45, h / 2 + 2, 16, '#1e4ea8', 66); g.fillStyle = '#fff'; g.fillRect(x + 88, 9, 30, h - 18); }
});

const WINES = [['#3a0a14', '#f4ecd8', 'ROUGE'], ['#2a3a10', '#fff8e0', 'BLANC'], ['#4a0a1a', '#ffd400', 'MERLOT'], ['#e8d8a8', '#1e4ea8', 'ROSÉ']];
function wineTex([glass, label, name]) {
  // wine lathe: 10 points, body between points 2 and 3
  return canvasTex(128, 512, (g, w, h) => { g.fillStyle = glass; g.fillRect(0, 0, w, h); const b0 = h * (1 - 3 / 9), b1 = h * (1 - 2 / 9); g.fillStyle = label; g.fillRect(0, b0 + 10, w, b1 - b0 - 20); txt(g, name, w / 4, (b0 + b1) / 2, 14, '#333', 58); txt(g, name, 3 * w / 4, (b0 + b1) / 2, 14, '#333', 58); });
}
const MILKS = [['#1e88e5', 'WHOLE'], ['#43a047', 'SEMI'], ['#e53935', 'SKIMMED']];
const milkTex = ([cap, name]) => canvasTex(128, 256, (g, w, h) => { g.fillStyle = '#fbfbf8'; g.fillRect(0, 0, w, h); const y0 = h * (1 - 3 / 7), y1 = h * (1 - 2 / 7); g.fillStyle = cap; g.fillRect(0, y0, w, y1 - y0); txt(g, name, w / 4, (y0 + y1) / 2, 15, '#fff', 58); txt(g, name, 3 * w / 4, (y0 + y1) / 2, 15, '#fff', 58); });
const MEATS = [['MINCE', '#b0303a'], ['CHICKEN', '#f0c8a8'], ['SAUSAGES', '#c86a5a'], ['BACON', '#d8686a'], ['STEAKS', '#8a1a22']];
const meatTex = ([name, meat]) => canvasTex(128, 128, (g, w, h) => { g.fillStyle = '#111'; g.fillRect(0, 0, w, h); g.fillStyle = meat; g.fillRect(8, 8, w - 16, h - 16); g.fillStyle = 'rgba(255,255,255,0.35)'; g.fillRect(10, 10, w - 20, 12); g.fillStyle = '#ffd400'; g.fillRect(14, h - 38, w - 28, 26); txt(g, name, w / 2, h - 25, 15, '#1e4ea8', w - 34); });
const CHOCS = [['MILK CHOC', '#5a2a8a'], ['CARAMEL', '#c8102e'], ['NUTTY', '#e8a020'], ['DARK 70%', '#1a1a1a'], ['WHITE', '#f0e8d0']];
const chocTex = ([name, bg]) => canvasTex(128, 192, (g, w, h) => { g.fillStyle = bg; g.fillRect(0, 0, w, h); g.fillStyle = '#5d3a1a'; g.fillRect(14, 90, w - 28, 60); g.strokeStyle = '#3a2410'; g.lineWidth = 3; for (let i = 1; i < 4; i++) { g.beginPath(); g.moveTo(14 + i * (w - 28) / 4, 90); g.lineTo(14 + i * (w - 28) / 4, 150); g.stroke(); } txt(g, name, w / 2, 40, 20, bg === '#f0e8d0' ? '#5d3a1a' : '#fff', 110); txt(g, '200g', w / 2, 172, 14, '#ffd400', 100); });
const SWEETS = [['FIZZY WORMS', '#e91e63'], ['JELLY BABIES', '#ff9800'], ['COLA BOTTLES', '#795548'], ['SOUR STARS', '#7cb342']];
const sweetTex = ([name, bg]) => canvasTex(128, 192, (g, w, h) => { g.fillStyle = bg; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(255,255,255,0.85)'; g.beginPath(); g.ellipse(w / 2, 110, 46, 40, 0, 0, 7); g.fill(); for (let i = 0; i < 9; i++) { g.fillStyle = ['#e53935', '#ffd400', '#43a047', '#8e24aa'][i % 4]; g.beginPath(); g.ellipse(w / 2 - 28 + (i % 3) * 28, 88 + Math.floor(i / 3) * 22, 10, 6, i, 0, 7); g.fill(); } txt(g, name, w / 2, 34, 18, '#fff', 116); });
const TOILS = [['SHAMPOO', '#26a6d9'], ['SHOWER GEL', '#7e57c2'], ['CONDITIONER', '#ec407a'], ['BODY SPRAY', '#212121']];
const toilTex = ([name, bg]) => canvasTex(128, 256, (g, w, h) => { g.fillStyle = bg; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(255,255,255,0.3)'; g.fillRect(0, 0, 14, h); const y0 = h * (1 - 3 / 7), y1 = h * (1 - 2 / 7); txt(g, name, w / 4, (y0 + y1) / 2, 12, '#fff', 58); txt(g, name, 3 * w / 4, (y0 + y1) / 2, 12, '#fff', 58); });
const ROLLS = [['TOILET ROLL 9', '#1e88e5'], ['KITCHEN ROLL 4', '#43a047']];
const rollTex = ([name, bg]) => canvasTex(256, 192, (g, w, h) => { g.fillStyle = '#f6f6f2'; g.fillRect(0, 0, w, h); for (let i = 0; i < 3; i++) { g.strokeStyle = '#ddd'; g.lineWidth = 3; g.strokeRect(6 + i * 82, 50, 78, 120); } g.fillStyle = bg; g.fillRect(0, 0, w, 44); txt(g, name, w / 2, 22, 24, '#fff', 230); g.fillStyle = '#ffd400'; g.fillRect(w - 70, h - 40, 60, 30); txt(g, 'VALUE', w - 40, h - 25, 13, '#1e4ea8', 56); });
const BUYS = [['AIR FRYER', '#263238'], ['PRESSURE WASHER', '#ffd400'], ['SNORKEL SET', '#00acc1'], ['WELDING MASK', '#424242'], ['HEATED BLANKET', '#8d6e63'], ['DRILL SET', '#2e7d32'], ['SLOW COOKER', '#c62828'], ['SKI GOGGLES', '#1e4ea8']];
const buyTex = ([name, bg]) => canvasTex(192, 160, (g, w, h) => { g.fillStyle = bg; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; g.fillRect(12, 40, w - 24, h - 70); g.fillStyle = '#9aa0a6'; g.fillRect(w / 2 - 34, 56, 68, h - 104); txt(g, name, w / 2, 22, 20, bg === '#ffd400' ? '#111' : '#fff', w - 16); g.fillStyle = '#ffd400'; g.fillRect(w - 66, h - 28, 58, 22); txt(g, 'NEW', w - 37, h - 17, 14, '#c8102e', 50); });
const YOGS = [['#f8bbd0', 'STRAWB'], ['#fff59d', 'VANILLA'], ['#c5e1a5', 'GOOSEB']];
const yogTex = ([bg, name]) => canvasTex(128, 128, (g, w, h) => { g.fillStyle = bg; g.fillRect(0, 0, w, h); txt(g, name, w / 4, h * 0.6, 14, '#1e4ea8', 58); txt(g, name, 3 * w / 4, h * 0.6, 14, '#1e4ea8', 58); });
const FROZE = [['CHIPS', '#ffd400'], ['FISH FINGERS', '#1e88e5'], ['PIZZA', '#c62828'], ['PEAS', '#2e7d32'], ['ICE CREAM', '#f8bbd0']];
const frozeTex = ([name, bg]) => canvasTex(192, 128, (g, w, h) => { g.fillStyle = bg; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(255,255,255,0.75)'; g.fillRect(10, 44, w - 20, 60); txt(g, name, w / 2, 24, 20, bg === '#ffd400' || bg === '#f8bbd0' ? '#1e4ea8' : '#fff', w - 16); txt(g, 'FROZEN', w / 2, 74, 16, '#1e4ea8', w - 30); });

// ---------- the fine print (shared pass, docs/remodel/shared.md): drawn over each picture once it's made, at its own
// size (no more memory). Round things (label: [v0, v1] of the lathe's picture) get a barcode and small print on the
// back of the label, the label's overlap seam, the shading of the tin's ribs (ribs: heights 0..1 up the label); bags
// (bag) crinkles catching the light and crimp teeth; boxes (box) a printed border, a weight and recycling marks,
// cereal (flap) the lid's fold and its tuck slot; sides (side) a barcode and the nutrition table.
function barcode(g, x, y, w, h) {
  g.fillStyle = '#fff'; g.fillRect(x - 2, y - 2, w + 4, h + 6);
  let s = (x * 31 + y * 17) | 0; const r = () => (s = (s * 16807 + 11) % 2147483647) / 2147483647;
  g.fillStyle = '#111'; for (let p = x; p < x + w - 1;) { const bw = r() < 0.6 ? 0.8 : 1.6; g.fillRect(p, y, bw, h); p += bw + (r() < 0.5 ? 0.8 : 1.6); }
  g.fillStyle = 'rgba(0,0,0,0.6)'; g.fillRect(x, y + h + 1, w, 1.2);
}
const smallPrint = (g, x, y, w, n, col = 'rgba(0,0,0,0.45)') => { g.fillStyle = col; for (let i = 0; i < n; i++) g.fillRect(x, y + i * 2.6, w * (0.55 + ((i * 7) % 5) * 0.1), 1.1); };
function fine(tex, o) {
  const c = tex.image, g = c.getContext('2d'), w = c.width, h = c.height;
  if (o.label) { const y0 = h * (1 - o.label[1]), y1 = h * (1 - o.label[0]), lh = y1 - y0, bw = Math.min(w * 0.16, 26);
    if (lh > 12) { barcode(g, w / 2 - bw / 2, y0 + lh * 0.22, bw, Math.max(5, lh * 0.32)); smallPrint(g, w / 2 - bw / 2, y0 + lh * 0.7, bw, Math.max(1, Math.min(4, (lh * 0.25 / 2.6) | 0))); }
    g.fillStyle = 'rgba(0,0,0,0.22)'; g.fillRect(w * 0.62, y0, 1, lh); g.fillStyle = 'rgba(255,255,255,0.3)'; g.fillRect(w * 0.62 + 1, y0, 1, lh);     // the label's overlap
    g.fillStyle = 'rgba(0,0,0,0.18)'; g.fillRect(0, y0, w, 1); g.fillRect(0, y1 - 1, w, 1);
    for (const f of o.ribs || []) { const y = y1 - f * lh; g.fillStyle = 'rgba(0,0,0,0.2)'; g.fillRect(0, y - 1.5, w, 1.5); g.fillStyle = 'rgba(255,255,255,0.22)'; g.fillRect(0, y, w, 1.5); } }
  if (o.bag) { for (let i = 0; i < 9; i++) { const x = Math.random() * w, y = 14 + Math.random() * (h - 28), L = 10 + Math.random() * 26, a = -0.6 + Math.random() * 1.2;
      g.save(); g.translate(x, y); g.rotate(a); const gr = g.createLinearGradient(0, -3, 0, 3); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.5, 'rgba(255,255,255,0.28)'); gr.addColorStop(1, 'rgba(0,0,0,0.1)'); g.fillStyle = gr; g.fillRect(-L / 2, -3, L, 6); g.restore(); }
    g.fillStyle = 'rgba(0,0,0,0.25)'; for (let x = 0; x < w; x += 4) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 2, 6); g.lineTo(x + 4, 0); g.fill(); g.beginPath(); g.moveTo(x, h); g.lineTo(x + 2, h - 6); g.lineTo(x + 4, h); g.fill(); }
    g.fillStyle = 'rgba(0,0,0,0.18)'; g.fillRect(0, 9, w, 1); g.fillRect(0, h - 10, w, 1); }       // (the heat seals' edges)
  if (o.box) { g.strokeStyle = 'rgba(0,0,0,0.25)'; g.lineWidth = 1; g.strokeRect(2.5, 2.5, w - 5, h - 5);
    g.fillStyle = 'rgba(255,255,255,0.85)'; g.fillRect(w - 26, h - 12, 22, 8); g.fillStyle = '#222'; g.font = '700 7px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(o.box, w - 15, h - 7.5);
    g.strokeStyle = 'rgba(255,255,255,0.8)'; g.lineWidth = 1; g.beginPath(); g.arc(9, h - 9, 4, 0.3, 5.6); g.stroke(); g.beginPath(); g.moveTo(12.6, h - 11); g.lineTo(13.4, h - 8); g.lineTo(10.6, h - 9); g.stroke(); }   // (weight, the recycling arrow)
  if (o.flap) { g.strokeStyle = 'rgba(0,0,0,0.35)'; g.lineWidth = 1; g.setLineDash([3, 2]); g.beginPath(); g.moveTo(4, 9); g.lineTo(w - 4, 9); g.stroke(); g.setLineDash([]);
    g.fillStyle = 'rgba(0,0,0,0.3)'; g.beginPath(); g.ellipse(w / 2, 9, 10, 2.5, 0, 0, Math.PI); g.fill(); g.fillStyle = 'rgba(255,255,255,0.35)'; g.fillRect(0, 0, w, 1.5); }
  if (o.side) { barcode(g, w * 0.18, h * 0.62, w * 0.5, h * 0.18); g.fillStyle = 'rgba(255,255,255,0.75)'; g.fillRect(w * 0.12, h * 0.08, w * 0.76, h * 0.4); smallPrint(g, w * 0.16, h * 0.12, w * 0.68, 6, 'rgba(0,0,0,0.55)'); }
  tex.needsUpdate = true; return tex;
}

// ---------- shapes (front faces +z, standing on y = 0) ----------
const lathe = (pts, seg = 14) => new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), seg);
// a lathe with extra profile points (adds: [after, [[r, y]...]] put in after point `after`) that keeps the picture where
// the plain profile had it: each point's v is the old one, the new points' v in between by height
function latheMore(pts, adds, seg = 14) {
  const n = pts.length, P = [], V = [];
  pts.forEach((p, i) => { P.push(p); V.push(i / (n - 1)); const a = adds.find(([k]) => k === i); if (!a) return;
    const [, y0] = p, [, y1] = pts[i + 1]; for (const q of a[1]) { P.push(q); V.push((i + (q[1] - y0) / (y1 - y0)) / (n - 1)); } });
  const g = lathe(P, seg), uv = g.attributes.uv;
  for (let i = 0; i <= seg; i++) for (let j = 0; j < P.length; j++) uv.setY(i * P.length + j, V[j]);
  return g;
}
// small parts merged into a product's own shape (one draw still), their picture taken from one spot (u, v) of it
const withParts = (g, parts, u, v) => mergeGeometries([g, ...parts.map(p => { const uv = p.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, u, v); return p; })]);
// a knurled cap: every other edge of the cylinder pushed out (the grip ridges; out, so the neck under it never shows), a tamper ring under it
function knurled(r, h, seg, y, ring = 0) {
  const g = new THREE.CylinderGeometry(r, r, h, seg, 1), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), rr = Math.hypot(x, z); if (rr < r * 0.99) continue; const a = Math.round(Math.atan2(z, x) / (Math.PI * 2) * seg); if (a % 2) { p.setX(i, x * 1.05); p.setZ(i, z * 1.05); } }
  g.computeVertexNormals(); g.translate(0, y, 0);
  if (!ring) return g;
  const t = new THREE.CylinderGeometry(ring, ring, h * 0.22, seg, 1, true); t.translate(0, y - h / 2 - h * 0.16, 0);
  return mergeGeometries([g, t]);
}
// lo: the same products for further away (beyond LO_FAR): the same size, outline and pictures with fewer, bigger facets
// on the rounding (a 6mm rounded corner or a pack's puff is under a pixel from there). Up close it's the full detail.
export const LO_FAR = 6.5;
const DEP = { milk: 0.12, cereal: 0.08, crisps: 0.1, pasta: 0.07, choc: 0.05, sweets: 0.075, toil: 0.075, bottle: 0.095, tube: 0.075 };      // (how far back the next row stands)
function shapes(lo = false) {
  // boxes with properly rounded edges and corners (no hard-edged blocks on the shelves)
  const box = (w, h, d, r = Math.min(w, h, d) * 0.12) => { const g = new RoundedBoxGeometry(w, h, d, lo ? 1 : 2, r); g.translate(0, h / 2, 0); return g; };
  // a pillow: a rounded box puffed out in the middle (packs in film, frozen bags, meat trays under film)
  const pillow = (w, h, d, puff = 0.25, r = Math.min(w, h, d) * 0.2) => { const g = lo ? new THREE.BoxGeometry(w, h, d, 4, 1, 4) : new RoundedBoxGeometry(w, h, d, 3, r), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i) / (w / 2), y = p.getY(i) / (h / 2), z = p.getZ(i) / (d / 2), k = 1 + puff * (1 - x * x) * (1 - z * z) * Math.sign(y) * Math.abs(y); p.setY(i, p.getY(i) * k); }
    g.computeVertexNormals(); g.translate(0, h / 2, 0); return g; };
  // a chocolate bar: thin and flat, crimped flat at both ends
  const bar = (w, h, d) => { const g = lo ? new THREE.BoxGeometry(w, h, d, 1, 12, 1) : new RoundedBoxGeometry(w, h, d, 3, Math.min(w, d) * 0.08), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const y = p.getY(i) / (h / 2), e = Math.abs(y); if (e > 0.82) p.setZ(i, p.getZ(i) * 0.25); }
    g.computeVertexNormals(); g.translate(0, h / 2, 0); return g; };
  const bag = (w, h, d) => {            // a puffed bag standing up, crimped top and bottom
    const g = new THREE.BoxGeometry(w, h, d, 2, 6, 1), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const y = p.getY(i), e = Math.abs(y) / (h / 2), k = 1 - Math.pow(e, 4); p.setZ(i, p.getZ(i) * (0.2 + 0.8 * k)); p.setX(i, p.getX(i) * (0.92 + 0.08 * k)); }
    g.computeVertexNormals(); g.translate(0, h / 2, 0); return g;
  };
  const tube = () => { const g = new THREE.CylinderGeometry(0.034, 0.034, 0.2, 14, 8), p = g.attributes.position;     // a biscuit tube, wrapper twisted shut at the ends
    for (let i = 0; i < p.count; i++) { const y = p.getY(i) / 0.1, e = Math.abs(y), k = e > 0.86 ? 0.25 + (1 - e) * 4 : 1 - 0.04 * Math.cos(y * 20); p.setX(i, p.getX(i) * Math.max(0.2, k)); p.setZ(i, p.getZ(i) * Math.max(0.2, k)); }
    g.computeVertexNormals(); g.rotateZ(Math.PI / 2); g.translate(0, 0.034, 0); return g; };
  const loaf = () => { const g = new THREE.BoxGeometry(0.12, 0.12, 0.26, 3, 2, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i); if (y > 0) { const x = p.getX(i) / 0.06; p.setY(i, y + 0.025 * (1 - x * x)); } } g.computeVertexNormals(); g.translate(0, 0.06, 0); return g; };
  return {
    cereal: box(0.19, 0.28, 0.07, 0.006), crisps: bag(0.17, 0.26, 0.09), pasta: bag(0.13, 0.22, 0.05), loaf: loaf(), tube: tube(),
    tin: latheMore([[0, 0.002], [0.033, 0], [0.037, 0.006], [0.037, 0.104], [0.035, 0.108], [0.036, 0.11], [0.03, 0.11], [0, 0.109]], [[2, [0.028, 0.055, 0.08].flatMap(y => [[0.037, y - 0.0035], [0.0356, y], [0.037, y + 0.0035]])]], 18),      // (the body's three rolled ribs)
    bottle: lathe([[0, 0.004], [0.032, 0], [0.044, 0.012], [0.044, 0.2], [0.044, 0.22], [0.03, 0.27], [0.015, 0.3], [0.014, 0.31], [0.016, 0.312], [0, 0.312]]),
    can: withParts(lathe([[0, 0.004], [0.026, 0], [0.033, 0.012], [0.033, 0.104], [0.028, 0.115], [0.0265, 0.122], [0, 0.12]], 18), [new THREE.BoxGeometry(0.012, 0.0014, 0.02).translate(0, 0.1212, 0.005), new THREE.CylinderGeometry(0.0028, 0.0028, 0.0016, 8).translate(0, 0.1214, -0.004)], 0.5, 0.97),      // (the ring-pull and its rivet)
    jar: lathe([[0, 0.003], [0.036, 0], [0.04, 0.01], [0.04, 0.1], [0.036, 0.11], [0.032, 0.112], [0.033, 0.12], [0, 0.12]]),
    wine: lathe([[0, 0.004], [0.036, 0], [0.038, 0.01], [0.038, 0.21], [0.036, 0.23], [0.016, 0.27], [0.013, 0.33], [0.015, 0.335], [0.015, 0.34], [0, 0.34]]),
    milk: withParts(lathe([[0, 0.003], [0.05, 0], [0.055, 0.02], [0.055, 0.17], [0.045, 0.2], [0.02, 0.23], [0.02, 0.245], [0, 0.245]]), [new THREE.TorusGeometry(0.025, 0.0055, 6, 10, Math.PI).rotateZ(-Math.PI / 2).translate(0.045, 0.16, 0)], 0.5, 0.9),      // (the handle)
    meat: pillow(0.2, 0.05, 0.15, 0.35), choc: bar(0.1, 0.16, 0.02), sweets: bag(0.13, 0.19, 0.06),
    toil: lathe([[0, 0.003], [0.03, 0], [0.034, 0.02], [0.034, 0.17], [0.03, 0.19], [0.014, 0.2], [0.014, 0.23], [0, 0.23]]),
    roll: pillow(0.3, 0.24, 0.2, 0.12), buy: box(0.38, 0.32, 0.3, 0.012), froze: pillow(0.22, 0.05, 0.16, 0.45),
    yog: lathe([[0, 0.002], [0.026, 0], [0.034, 0.075], [0.036, 0.078], [0, 0.079]]),
    cap: knurled(0.016, 0.018, 24, 0.32, 0.0165),
    lid: knurled(0.035, 0.02, 40, 0.128),
  };
}

export class Stock {
  constructor() { this.runs = []; }
  // a run of products along z at (x, y), z0..z1, facing +x (face = 1) or -x (face = -1)
  addRun(cat, x, y, z0, z1, face) { this.runs.push({ cat, x, y, z0, z1, face }); }
  // ...or along x at z, facing +z (face = 1) or -z (face = -1)
  // a stack: rows of runs along z, `layers` high (on a pallet, in a bin)
  addStack(cat, cx, cz, w, d, y, layers, layerH, face = 1, rowGap = 0.1) { for (let l = 0; l < layers; l++) for (let x = cx - w / 2 + rowGap / 2; x < cx + w / 2; x += rowGap) this.runs.push({ cat, x, y: y + l * layerH, z0: cz - d / 2, z1: cz + d / 2, face, full: true }); }
  addRunX(cat, z, y, x0, x1, face) { this.runs.push({ cat, x: z, y, z0: x0, z1: x1, face, alongX: true }); }
  build(scene) {
    const S = shapes(), SL = shapes(true), LO = new Map(), tris = (g) => (g.index ? g.index.count : g.attributes.position.count) / 3;
    for (const k in S) if (SL[k] && tris(SL[k]) < tris(S[k]) * 0.6) LO.set(S[k], SL[k]);      // (only where it's much simpler)
    const std = ({ roughness, metalness, ...o }) => new THREE.MeshLambertMaterial(o);   // (Lambert: much cheaper to draw thousands of)
    const boxMats = (front, side) => { const s = std({ map: side }); return [s, s, s, s, std({ map: front }), s]; };
    const D = {};   // design key -> { geo, mat, size (width along the shelf), extra parts }
    CEREALS.forEach((c, i) => D['cereal' + i] = { geo: S.cereal, mat: boxMats(fine(cerealFront(c), { box: '500g', flap: 1 }), fine(sideTex(c[1]), { side: 1 })), w: 0.2 });
    CRISPS.forEach((c, i) => D['crisps' + i] = { geo: S.crisps, mat: std({ map: fine(crispFront(c), { bag: 1 }), roughness: 0.35, metalness: 0.25 }), w: 0.18 });
    PASTA.forEach((c, i) => D['pasta' + i] = { geo: S.pasta, mat: std({ map: fine(pastaFront(c), { bag: 1 }), roughness: 0.4 }), w: 0.14 });
    TINS.forEach((c, i) => D['tin' + i] = { geo: S.tin, mat: std({ map: fine(tinTex(c), { label: [2 / 7, 3 / 7], ribs: [0.22, 0.5, 0.78] }), roughness: 0.35, metalness: 0.4 }), w: 0.078 });
    DRINKS.forEach((c, i) => D['bottle' + i] = { geo: S.bottle, mat: std({ map: fine(bottleTex(c), { label: [2 / 9 + 0.3 / 9, 2 / 9 + 0.7 / 9] }), roughness: 0.12, transparent: true, opacity: 0.93 }), w: 0.095, extra: 'cap' + i });
    CANS.forEach((c, i) => D['can' + i] = { geo: S.can, mat: std({ map: fine(canTex(c), { label: [2 / 6, 3 / 6] }), roughness: 0.3, metalness: 0.5 }), w: 0.07 });
    { const ng = canGeo(true, 16, 1); LO.set(ng, canGeo(true, 8, 2)); [0, 1, 2].forEach(i => D['nrg' + i] = { geo: ng, mat: canMat(i), w: 0.07 }); }      // (MONSTER ENERGY: the classic, JUICED MANGO LOCO, ULTRA WHITE)
    BISCUITS.forEach((c, i) => D['tube' + i] = { geo: S.tube, mat: std({ map: wrapTex(c), roughness: 0.4, metalness: 0.2 }), w: 0.075, stackY: 0.068 });
    BREAD.forEach((c, i) => D['loaf' + i] = { geo: S.loaf, mat: std({ map: breadTex(c), roughness: 0.5, transparent: true, opacity: 0.97 }), w: 0.13 });
    JARS.forEach((c, i) => D['jar' + i] = { geo: S.jar, mat: std({ map: fine(jarTex(c), { label: [2 / 7 + 0.03, 3 / 7 - 0.03] }), roughness: 0.15 }), w: 0.088, extra: 'lid' + i });
    WINES.forEach((c, i) => D['wine' + i] = { geo: S.wine, mat: std({ map: fine(wineTex(c), { label: [2 / 9 + 0.025, 3 / 9 - 0.025] }) }), w: 0.085 });
    MILKS.forEach((c, i) => D['milk' + i] = { geo: S.milk, mat: std({ map: fine(milkTex(c), { label: [2 / 7, 3 / 7] }) }), w: 0.12 });
    MEATS.forEach((c, i) => D['meat' + i] = { geo: S.meat, mat: boxMats(fine(meatTex(c), { box: '500g' }), fine(sideTex('#111'), { side: 1 })), w: 0.21, stackY: 0.052 });
    CHOCS.forEach((c, i) => D['choc' + i] = { geo: S.choc, mat: boxMats(fine(chocTex(c), { box: '100g' }), sideTex(c[1])), w: 0.11 });
    SWEETS.forEach((c, i) => D['sweets' + i] = { geo: S.sweets, mat: std({ map: fine(sweetTex(c), { bag: 1 }) }), w: 0.14 });
    TOILS.forEach((c, i) => D['toil' + i] = { geo: S.toil, mat: std({ map: fine(toilTex(c), { label: [2 / 7, 3 / 7] }) }), w: 0.075 });
    ROLLS.forEach((c, i) => D['roll' + i] = { geo: S.roll, mat: boxMats(rollTex(c), fine(sideTex(c[1]), { side: 1 })), w: 0.31 });
    BUYS.forEach((c, i) => D['buy' + i] = { geo: S.buy, mat: boxMats(fine(buyTex(c), { box: '1pc' }), fine(sideTex(c[1]), { side: 1 })), w: 0.4 });
    YOGS.forEach((c, i) => D['yog' + i] = { geo: S.yog, mat: std({ map: yogTex(c) }), w: 0.075 });
    FROZE.forEach((c, i) => D['froze' + i] = { geo: S.froze, mat: boxMats(fine(frozeTex(c), { box: '1kg' }), fine(sideTex(c[1]), { side: 1 })), w: 0.23, stackY: 0.052 });
    const capCols = [0xc8102e, 0x1e5aa8, 0x2e7d32, 0x1e88e5], lidCols = [0xd4af37, 0xc62828, 0xffffff];
    capCols.forEach((c, i) => D['cap' + i] = { geo: S.cap, mat: std({ color: c, roughness: 0.4 }) });
    lidCols.forEach((c, i) => D['lid' + i] = { geo: S.lid, mat: std({ color: c, roughness: 0.3, metalness: 0.3 }) });
    const CAT = { crisps: ['crisps', 4], cereal: ['cereal', 4], pasta: ['pasta', 3], tin: ['tin', 4], bottle: ['bottle', 4], can: ['can', 3], energy: ['nrg', 3], tube: ['tube', 3], loaf: ['loaf', 2], jar: ['jar', 3], wine: ['wine', 4], milk: ['milk', 3], meat: ['meat', 5], choc: ['choc', 5], sweets: ['sweets', 4], toil: ['toil', 4], roll: ['roll', 2], buy: ['buy', 8], yog: ['yog', 3], froze: ['froze', 5] };
    const list = {}; const push = (key, m) => (list[key] = list[key] || []).push(m);
    const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1), up = new THREE.Vector3(0, 1, 0);
    let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    // (each run's products as one box, kept as room.foodKeepOut: the products have no collision boxes, so the
    // extra food spots foods.js densify() spreads along a shelf would otherwise appear inside the milk or the loaves)
    const CORN = new Map(), T = new THREE.Vector3(), corners = (g) => { if (!CORN.has(g)) { if (!g.boundingBox) g.computeBoundingBox(); const b = g.boundingBox;
      CORN.set(g, [0, 1, 2, 3, 4, 5, 6, 7].map(i => new THREE.Vector3(i & 1 ? b.max.x : b.min.x, i & 2 ? b.max.y : b.min.y, i & 4 ? b.max.z : b.min.z))); } return CORN.get(g); };
    this.keepOut = [];
    for (const r of this.runs) {
      const box = new THREE.Box3(); this.keepOut.push(box);
      const [base, nv] = CAT[r.cat];
      let z = r.z0, v = Math.floor(rnd() * nv), block = 0, first = true;
      for (;;) {
        if (block <= 0) { v = (v + 1 + Math.floor(rnd() * (nv - 1))) % nv; block = 3 + Math.floor(rnd() * 6); }   // a few of each design together, like a real shelf
        const d = D[base + v], w = d.w, half = Math.max(0.06, w / 2);
        if (first) { z += half; first = false; }
        if (z + half > r.z1 + 1e-6) break;      // (a big box, a pack of rolls, kept within its shelf or bin: they used to hang off the end, through the next bin's wires)
        if (!r.full && rnd() < 0.03) { z += w * 2; block--; continue; }                                                          // sold out
        const rows = base === 'tube' || base === 'meat' || base === 'froze' ? (base === 'tube' ? 2 : 3) : 1, deep = r.full ? 1 : base === 'can' || base === 'nrg' || base === 'tin' || base === 'jar' || base === 'milk' || base === 'yog' || base === 'wine' ? 3 : base === 'meat' || base === 'froze' || base === 'buy' || base === 'roll' || base === 'loaf' ? 1 : 2;      // (faced up and full right to the back: no bare shelf behind the front row. A stack's rows fill it already: more deep off each stood its cans in each other and off the pallet's edge)
        for (let k = 0; k < deep; k++) for (let st = 0; st < rows; st++) {
          const dep = k * (base === 'milk' ? 0.12 : (DEP[base] || 0.085)), jit = (rnd() - 0.5) * 0.01;
          if (r.alongX) { Q.setFromAxisAngle(up, (r.face > 0 ? 0 : Math.PI) + (rnd() - 0.5) * 0.12); M.compose(V.set(z + jit, r.y + st * (d.stackY || 0), r.x - r.face * dep), Q, one); }
          else { Q.setFromAxisAngle(up, r.face * Math.PI / 2 + (rnd() - 0.5) * 0.12); M.compose(V.set(r.x - r.face * dep, r.y + st * (d.stackY || 0), z + jit), Q, one); }
          push(base + v, M.clone()); if (d.extra) push(d.extra, M.clone()); for (const c of corners(d.geo)) box.expandByPoint(T.copy(c).applyMatrix4(M));
        }
        z += w + 0.008; block--;
      }
    }
    let n = 0;
    // split each design into 5m patches of the shop, so the ones behind you or round the corner aren't drawn at all
    for (const key in list) {
      const d = D[key], cells = new Map();
      for (const m of list[key]) { const c = Math.floor(m.elements[12] / 5) + ',' + Math.floor(m.elements[14] / 5); (cells.get(c) || cells.set(c, []).get(c)).push(m); }
      const lo = LO.get(d.geo);
      for (const ms of cells.values()) {
        if (!lo) { const im = new THREE.InstancedMesh(d.geo, d.mat, ms.length);
          ms.forEach((m, i) => im.setMatrixAt(i, m)); im.instanceMatrix.needsUpdate = true; im.computeBoundingSphere();
          im.receiveShadow = true; scene.add(im); n += ms.length; continue; }
        // full detail near you, the simpler shape further off (a LOD per patch, placed at the patch's middle)
        const c = new THREE.Vector3(); for (const m of ms) { c.x += m.elements[12]; c.y += m.elements[13]; c.z += m.elements[14]; } c.multiplyScalar(1 / ms.length);
        const lod = new THREE.LOD(); lod.position.copy(c); const off = new THREE.Matrix4().makeTranslation(-c.x, -c.y, -c.z), T = new THREE.Matrix4();
        for (const [geo, dist] of [[d.geo, 0], [lo, LO_FAR]]) { const im = new THREE.InstancedMesh(geo, d.mat, ms.length);
          ms.forEach((m, i) => im.setMatrixAt(i, T.multiplyMatrices(off, m))); im.instanceMatrix.needsUpdate = true; im.computeBoundingSphere(); im.receiveShadow = true;
          lod.addLevel(im, dist, 0.08); }
        lod.updateMatrixWorld(true); scene.add(lod); n += ms.length; }
    }
    return n;
  }
}
export { priceTex };
