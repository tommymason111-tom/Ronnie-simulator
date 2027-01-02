// BEN'S ATTACK, IN INK (js/inkfilm.js): "Ben takes you to Turkey for a new hairline", redrawn in the comic-ink style
// of the loading and menu screens, with the ink characters (Ben's full-body sprites in assets/ink/, made by the art
// tool's inksprites.mjs; your own character's ink headshot from faces.js). On a phone or a computer it's a page of its
// own laid over the game (a DOM canvas at the screen's own pixels): upright on a phone (made for 390x844), wide on a
// computer. Only PAUSE, CHAT and MIC stay on the screen (body.atk-scene hides the rest: js/attackscene.js), and the top band, where they
// sit, only ever has sky or wall in it. In a headset it's still the old film on a screen (attackfx.js).
// The same four beats and lines as the old film (cutscenes.js drawTurkey): Ben barges in with two passports, the plane
// to Istanbul, the clinic (4,000 grafts), the before / after and the bill.
import { FONT } from './textures.js';
import { face } from './faces.js';
import { sceneOn, sceneOff } from './attackscene.js';

export const INK_TURKEY_LEN = 6.0;
const INK = '#1b1226', PAPER = '#fff6e0';
// Ben's sprites: size, and where his fingertips are (sprite pixels)
const BEN = {
  present: { w: 701, h: 1100, hands: { L: [552, 185], R: [149, 185] } },
  flag: { w: 701, h: 1100, hands: { L: [373, 402], R: [181, 127] } },
  point: { w: 701, h: 1100, hands: { L: [464, 724], R: [266, 148] } },
};
// Ronnie, full body (the signed-off lineup figure, at the same scale as Ben's sprites: both 1.80 m), and where his hands are
const RON = { w: 477, h: 1100, hands: { R: [44, 700], L: [434, 700] } };
const imgs = {};
// who: whose film it'll be (your character): their full body (the ink squad's sheet, js/inkfolk.js) and headshot load now,
// so the first panel has them standing there from its first frame
export function preloadInkTurkey(who) {
  for (const k of Object.keys(BEN)) if (!imgs[k]) { const im = new Image(); im.src = `./assets/ink/ben_${k}.webp`; imgs[k] = im; }
  if (!imgs.ron) { const im = new Image(); im.src = './assets/ink/ronnie_stand.webp'; imgs.ron = im; }
  face('ben');
  if (who) { face(who); const F = window.InkFolk; if (F && F.load) F.load(who); }
}
// A MATCH OF SEARCH & DESTROY (snd.js, each round): no film's coming and nobody's looking at the menus, so Ben's pictures, the squad's sheets
// (inkfolk.js rest) and the place cards (howto.js) are let go of: ~95MB unpacked. Not while a film's on. Off again, they all come back
let filmAt = -1e9;
export function restPics(on, who) {
  const F = folk(), H = window.__howto; if (F && F.rest) { if (on) F.rest(); else F.back(); } if (H && H.restCards) { if (on) H.restCards(); else H.backCards(); }
  if (!on) preloadInkTurkey(who); else if (performance.now() - filmAt > 1000) for (const k of Object.keys(imgs)) { imgs[k].removeAttribute('src'); delete imgs[k]; }
}
const ready = (im) => im && im.complete && im.naturalWidth > 0;
const folk = () => window.InkFolk || null;
// is your full body ready to draw? (Ronnie: his lineup figure, or his ink sheet; anyone else: their ink sheet)
const bodyReady = (who) => (who === 'ronnie' && ready(imgs.ron)) || !!(folk() && folk().ready && folk().ready(who));

// ---- helpers (all in the film's own units: 390 x 844 upright, 960 x 540 wide)
const ease = (t) => t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t);
const back = (t) => { t = Math.max(0, Math.min(1, t)); const c = 1.7; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };      // (overshoots, then settles)
const rnd = (i) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
let g = null, LW = 390, LH = 844, tall = true, NAME = 'RON';
function shape(fill, f, lw = 4) { g.beginPath(); f(); if (fill) { g.fillStyle = fill; g.fill(); } if (lw) { g.lineWidth = lw; g.strokeStyle = INK; g.lineJoin = 'round'; g.lineCap = 'round'; g.stroke(); } }
const rect = (x, y, w, h, fill, lw) => shape(fill, () => g.rect(x, y, w, h), lw);
function rrp(x, y, w, h, r) { g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
const rr = (x, y, w, h, r, fill, lw) => shape(fill, () => rrp(x, y, w, h, r), lw);
const circ = (x, y, r, fill, lw) => shape(fill, () => g.arc(x, y, r, 0, Math.PI * 2), lw);
const ell = (x, y, rx, ry, fill, lw, rot = 0) => shape(fill, () => g.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2), lw);
const poly = (pts, fill, lw) => shape(fill, () => { g.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]); g.closePath(); }, lw);
function line(pts, lw = 3, col = INK) { g.beginPath(); g.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]); g.lineWidth = lw; g.strokeStyle = col; g.lineCap = 'round'; g.lineJoin = 'round'; g.stroke(); }
function words(s, x, y, size, fill, { align = 'center', lw = 0, maxW = 0, weight = 900 } = {}) {
  let sz = size; do { g.font = `${weight} ${sz}px ${FONT}`; sz -= 1; } while (maxW && g.measureText(s).width > maxW && sz > 10);
  g.textAlign = align; g.textBaseline = 'middle';
  if (lw) { g.lineJoin = 'round'; g.lineWidth = lw; g.strokeStyle = INK; g.strokeText(s, x, y); }
  g.fillStyle = fill; g.fillText(s, x, y);
}
// halftone dots over a block of colour (the comic print look)
function dots(x, y, w, h, col, step = 9, r = 1.6) { g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.fillStyle = col; for (let j = 0, yy = y; yy < y + h; yy += step, j++) for (let xx = x + (j % 2) * step / 2; xx < x + w; xx += step) { g.beginPath(); g.arc(xx, yy, r, 0, 7); g.fill(); } g.restore(); }
// a comic caption box (yellow, ink edge, tilted a touch) that pops in
function caption(s, x, y, t, maxW) {
  const k = back(t / 0.3); if (k <= 0) return;
  g.save(); g.translate(x, y); g.rotate(-0.03); g.scale(k, k);
  g.font = `900 ${tall ? 30 : 34}px ${FONT}`; const w = Math.min(maxW, g.measureText(s).width + 36), h = tall ? 50 : 56;
  rr(-w / 2 + 6, -h / 2 + 6, w, h, 6, INK, 0); rr(-w / 2, -h / 2, w, h, 6, '#ffd400', 4);
  words(s, 0, 2, tall ? 30 : 34, INK, { maxW: w - 24 });
  g.restore();
}
// a speech bubble (white, ink edge, a tail to whoever's talking)
function bubble(s, x, y, t, { maxW = 300, tx = null, ty = null, size = 24 } = {}) {
  const k = back(t / 0.25); if (k <= 0) return;
  if (window.__inkTexts) window.__inkTexts.add(s);      // (tests: what was said)
  g.save(); g.font = `900 ${size}px ${FONT}`; const w = Math.min(maxW, g.measureText(s).width + 34), h = size * 2;
  g.translate(x, y); g.scale(k, k);
  const tail = () => { if (tx == null) return; g.moveTo(-14, h / 2 - 3); g.lineTo(tx - x, ty - y); g.lineTo(14, h / 2 - 3); };
  shape('#fff', tail, 4); shape('#fff', () => { rrp(-w / 2, -h / 2, w, h, h / 2); }, 4); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(-12, h / 2 - 5); g.lineTo((tx ?? x) - x, (ty ?? y) - y); g.lineTo(12, h / 2 - 5); g.closePath(); if (tx != null) { g.save(); g.clip(); g.fillRect(-w, -h, w * 2, h * 3); g.restore(); }
  words(s, 0, 1, size, INK, { maxW: w - 24 });
  g.restore();
}
// your character's ink headshot (a square picture, the head filling its middle); null until it's loaded
function headshot(id, x, y, size, alpha = 1) {
  const f = face(id); if (!f.img || !f.img.complete || !f.img.naturalWidth) return false;
  g.save(); g.globalAlpha *= alpha; const [sx, sy, sw, sh] = f.crop || [0, 0, f.img.naturalWidth, f.img.naturalHeight];
  g.drawImage(f.img, sx, sy, sw, sh, x, y, size, size); g.restore(); return true;
}
// the new hairline, on a headshot drawn at (x, y, size): low, dead straight, very proud of it. k: how far it's grown in
function newHair(x, y, size, k) {
  if (k <= 0) return; const u = size / 512;
  g.save(); g.translate(x, y); g.scale(u, u);
  g.beginPath(); g.rect(0, 186 - 170 * k, 512, 200); g.clip();      // (it grows in from the hairline up)
  shape('#3a2416', () => { g.moveTo(146, 184); g.lineTo(366, 184); g.bezierCurveTo(372, 110, 330, 66, 256, 62); g.bezierCurveTo(182, 66, 140, 110, 146, 184); }, 7);
  for (let i = 0; i < 46; i++) { const a = rnd(i), b = rnd(i + 40), px = 160 + a * 192, py = 84 + b * 86; line([px, py, px + 4, py + 14], 3, i % 2 ? '#6b4a30' : '#1f120a'); }
  g.restore();
}
// a little Turkish flag on a stick (red, white crescent and star), waving
function flagTR(x, y, w, wave, pole = 1.4) {
  const h = w * 2 / 3; line([x, y + h * pole, x, y - 4], 5, INK); line([x, y + h * pole, x, y - 2], 2.5, '#d4af37');
  g.save(); g.translate(x, y);
  shape('#e30a17', () => { g.moveTo(0, 0); for (let i = 0; i <= 8; i++) g.lineTo(i / 8 * w, Math.sin(wave + i * 0.8) * w * 0.05); for (let i = 8; i >= 0; i--) g.lineTo(i / 8 * w, h + Math.sin(wave + i * 0.8) * w * 0.05); g.closePath(); }, 3.5);
  const cy = h / 2 + Math.sin(wave + 3) * w * 0.05;
  g.fillStyle = '#fff'; g.beginPath(); g.arc(w * 0.38, cy, h * 0.25, 0, 7); g.fill(); g.fillStyle = '#e30a17'; g.beginPath(); g.arc(w * 0.44, cy, h * 0.2, 0, 7); g.fill();
  g.fillStyle = '#fff'; g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? h * 0.05 : h * 0.12; g.lineTo(w * 0.64 + Math.cos(a) * r, cy + Math.sin(a) * r); } g.fill();
  g.restore();
}
// a passport (burgundy, gold crest), held up, tilted
function passport(x, y, rot, s = 1) {
  g.save(); g.translate(x, y); g.rotate(rot); g.scale(s, s);
  rr(-26, -36, 52, 72, 5, '#6a1530', 4); g.strokeStyle = '#d4af37'; g.lineWidth = 2.5; g.beginPath(); g.arc(0, -4, 11, 0, 7); g.stroke();
  line([-8, -4, 8, -4], 2, '#d4af37'); line([0, -14, 0, 6], 2, '#d4af37'); words('PASSPORT', 0, -24, 8, '#d4af37', { weight: 800 }); line([-18, 24, 18, 24], 2, '#d4af37');
  g.restore();
}
// Ben, full body (sprite), his feet at (x, footY), h tall; returns where his hands are
function ben(pose, x, footY, h, extra = {}) {
  const S = BEN[pose], im = imgs[pose], k = h / S.h, w = S.w * k, x0 = x - w / 2, y0 = footY - h;
  ell(x, footY - 2, w * 0.2, h * 0.02, 'rgba(27,18,38,0.35)', 0);
  if (ready(im)) g.drawImage(im, x0, y0, w, h);
  else { rr(x - w * 0.2, y0 + h * 0.2, w * 0.4, h * 0.8, 20, '#6e7062', 4); circ(x, y0 + h * 0.12, w * 0.16, '#f0bc9a', 4); }      // (until his picture's loaded)
  const hand = (s) => [x0 + S.hands[s][0] * k, y0 + S.hands[s][1] * k];
  return { L: hand('L'), R: hand('R'), w, top: y0 };
}
// speed lines (Ben barging in)
function speed(x, y, w, h, n, a) { g.save(); g.globalAlpha *= a; for (let i = 0; i < n; i++) { const yy = y + rnd(i * 3) * h, l = 30 + rnd(i * 7) * w; line([x, yy, x + l, yy], 3, INK); } g.restore(); }
// sparkles
function sparkle(x, y, r, t) { const s = r * (0.6 + 0.4 * Math.sin(t)); poly([x, y - s, x + s * 0.25, y - s * 0.25, x + s, y, x + s * 0.25, y + s * 0.25, x, y + s, x - s * 0.25, y + s * 0.25, x - s, y, x - s * 0.25, y - s * 0.25], '#fff7b0', 3); }

// ---- 1. In the pub: you, mid-burger, freeze as Ben barges in with two passports. "RON. TURKEY. NOW."
function sceneInvite(t, d, who) {
  // the back wall and bar (warm, with bottles on shelves and two lamps)
  rect(0, 0, LW, LH, '#8a4630', 0); dots(0, 0, LW, LH, 'rgba(0,0,0,0.12)', 10, 2);
  const shelfY = tall ? [250, 360] : [120, 220];
  for (const [j, sy] of shelfY.entries()) { rect(-10, sy, LW + 20, 12, '#5a2a18', 4);
    for (let i = 0; i < (tall ? 7 : 14); i++) { const bx = 24 + i * (tall ? 54 : 66) + j * 18, bh = 50 + rnd(i + j * 9) * 30, col = ['#2e7d32', '#6a3a1a', '#c9a227', '#7a1f3d'][(i + j) % 4];
      rr(bx, sy - bh, 22, bh, 6, col, 3); rect(bx + 7, sy - bh - 14, 8, 16, col, 3); line([bx + 6, sy - bh + 8, bx + 6, sy - 10], 3, 'rgba(255,255,255,0.45)'); } }
  for (const lx of tall ? [100, 290] : [200, 760]) { line([lx, 0, lx, tall ? 120 : 40], 3); shape('#ffd27a', () => { g.moveTo(lx - 30, tall ? 150 : 70); g.lineTo(lx + 30, tall ? 150 : 70); g.lineTo(lx + 14, tall ? 120 : 40); g.lineTo(lx - 14, tall ? 120 : 40); g.closePath(); }, 4); }
  // Ben slides in from the right, two passports up, speed lines behind him
  const u = ease(t / 0.45), H = tall ? 470 : 470, fx = tall ? LW - 114 : LW - 250, x = fx + (1 - u) * (tall ? 380 : 600), fy = tall ? LH - 80 : LH - 30;
  const full = who === 'ronnie' && ready(imgs.ron), F = folk();
  if (window.__inkTurkeyLog) window.__inkTurkeyLog.push({ t, body: full ? 'lineup' : F && F.ready && F.ready(who) ? 'folk' : 'head', ben: ready(imgs.present) });
  if (full) {
    // Ronnie, full body, standing at the bar beside him (the same size: they're both 1.80 m), burger in hand, frozen
    rect(-10, fy - 6, LW + 20, LH - fy + 16, '#5a3220', 5);
    const k = H / RON.h, w = RON.w * k, rx = tall ? 122 : fx - 300, x0 = rx - w / 2, y0 = fy - H;
    ell(rx, fy - 2, w * 0.4, H * 0.025, 'rgba(27,18,38,0.35)', 0);
    g.drawImage(imgs.ron, x0, y0, w, H);
    const [hx, hy] = [x0 + RON.hands.R[0] * k, y0 + RON.hands.R[1] * k];
    burger(hx + 6, hy + 4, tall ? 0.6 : 0.7);
  } else if (F && F.ready && F.ready(who)) {
    // anyone else: full body too, standing at the bar beside him at their own height (the ink squad's figure, js/inkfolk.js),
    // the burger in their screen-left hand, down by the hip (as Ronnie holds his)
    rect(-10, fy - 6, LW + 20, LH - fy + 16, '#5a3220', 5);
    const ppm = H / 1.8, rx = tall ? 128 : fx - 300;
    ell(rx, fy - 2, ppm * 0.3, H * 0.025, 'rgba(27,18,38,0.35)', 0);
    const o = F.stand(g, who, rx, fy, ppm, { la: 0.2, le: 0.35, ra: 0.12, re: 0.1 });
    if (o && o.l) burger(o.l[0], o.l[1] + 6, tall ? 0.6 : 0.7);
  } else {
    // (only if their picture never came: their headshot at the table, the burger in front of them)
    const hs = tall ? 230 : 250, hx = tall ? 6 : 90, hy = tall ? LH - 400 : LH - 330, tableY = tall ? LH - 210 : LH - 120;
    headshot(who, hx, hy, hs);
    rect(-10, tableY, LW + 20, LH - tableY + 10, '#5a3220', 5); rect(-10, tableY, LW + 20, 18, '#7a4a2c', 5);
    const bx = hx + hs * 0.5, by = tableY + 4; ell(bx, by, 70, 14, '#f4f1ea', 4); burger(bx, by - 2, 1);
  }
  if (u < 1) speed(x + 70, fy - H * 0.8, 160, H * 0.6, 9, 1 - u);
  const B = ben('present', x, fy, H);
  const bob = Math.sin(t * 14) * 3;
  passport(B.L[0] + 6, B.L[1] + 26 + bob, 0.18, tall ? 0.85 : 1); passport(B.R[0] - 6, B.R[1] + 26 - bob, -0.18, tall ? 0.85 : 1);
  // what he says: up top, at eye level (below PAUSE / CHAT / MIC), a tail down to him
  if (t > 0.55) bubble(`${NAME}. TURKEY. NOW.`, tall ? LW / 2 : fx - 250, tall ? 150 : 70, t - 0.55, { maxW: LW - 30, tx: x - 10, ty: B.top + 20, size: tall ? 26 : 28 });
}
// a burger (bun, lettuce, patty), its bottom at (x, y)
function burger(x, y, s) {
  g.save(); g.translate(x, y); g.scale(s, s);
  shape('#d9933f', () => g.ellipse(0, -26, 46, 26, 0, Math.PI, 0), 4); rect(-48, -26, 96, 8, '#4caf3c', 3); rect(-46, -18, 92, 10, '#5a2e14', 3); rr(-46, -10, 92, 10, 4, '#d9933f', 3);
  g.restore();
}
// ---- 2. Off to Istanbul: the plane, big, you and Ben at the windows, over the domes and minarets at sunset
function sceneFlight(t, d, who) {
  const sky = g.createLinearGradient(0, 0, 0, LH); sky.addColorStop(0, '#3a2a7a'); sky.addColorStop(0.55, '#e0607a'); sky.addColorStop(1, '#ffb347'); g.fillStyle = sky; g.fillRect(0, 0, LW, LH);
  dots(0, LH * 0.35, LW, LH * 0.4, 'rgba(255,255,255,0.08)', 12, 2);
  circ(tall ? LW * 0.72 : LW * 0.8, tall ? LH * 0.62 : LH * 0.55, tall ? 70 : 80, '#ffd27a', 4);
  // the skyline: the big mosque (domes, four minarets), a tower on the hill, the sea
  const sy = tall ? LH - 170 : LH - 110, cx = tall ? LW * 0.42 : LW * 0.36;
  g.fillStyle = '#2a1a4a'; g.strokeStyle = INK;
  rect(-10, sy, LW + 20, LH - sy + 10, '#2a1a4a', 4);
  for (const [dx, r] of [[0, 62], [-78, 34], [78, 34], [-132, 22], [132, 22]]) shape('#2a1a4a', () => g.arc(cx + dx, sy, r, Math.PI, 0), 4);
  circ(cx, sy - 66, 5, '#ffd27a', 3);
  for (const dx of [-170, -104, 104, 170]) { rect(cx + dx - 6, sy - 150, 12, 150, '#2a1a4a', 4); poly([cx + dx - 8, sy - 150, cx + dx + 8, sy - 150, cx + dx, sy - 182], '#2a1a4a', 4); rect(cx + dx - 9, sy - 100, 18, 6, '#2a1a4a', 3); }
  const gx = tall ? LW - 60 : LW - 140; rect(gx - 14, sy - 110, 28, 110, '#2a1a4a', 4); poly([gx - 18, sy - 110, gx + 18, sy - 110, gx, sy - 150], '#2a1a4a', 4);
  for (let i = 0; i < 26; i++) { const wx = rnd(i) * LW, wy = sy + 14 + rnd(i + 50) * 60; rect(wx, wy, 5, 7, '#ffd27a', 0); }
  rect(-10, LH - (tall ? 70 : 40), LW + 20, 80, '#1d4f8a', 4); for (let i = 0; i < 8; i++) line([rnd(i) * LW, LH - (tall ? 50 : 26) + rnd(i + 3) * 30, rnd(i) * LW + 40, LH - (tall ? 50 : 26) + rnd(i + 3) * 30], 3, 'rgba(255,255,255,0.5)');
  words('İSTANBUL', cx, sy + (tall ? 50 : 34), tall ? 34 : 30, '#ffd27a', { lw: 6 });
  // the plane: big, climbing across, a contrail behind; you and Ben at two round windows
  const u = t / d, px = tall ? 120 + u * 150 : -200 + u * 700, py = tall ? 420 - u * 110 : 300 - u * 120, s = tall ? 0.72 : 1.0;
  g.save(); g.translate(px, py); g.rotate(tall ? -0.22 : -0.12); g.scale(s, s);
  g.globalAlpha = 0.8; line([-500, 30, -260, 20], 18, 'rgba(255,255,255,0.7)'); g.globalAlpha = 1;
  poly([60, 20, 170, 120, 220, 120, 160, 20], '#c9ccd6', 4);      // far wing
  shape('#f4f4f6', () => { g.moveTo(-250, -30); g.lineTo(240, -40); g.bezierCurveTo(330, -40, 350, 10, 330, 30); g.lineTo(-230, 50); g.bezierCurveTo(-270, 40, -275, -10, -250, -30); g.closePath(); }, 5);
  rect(-240, 22, 560, 10, '#e30a17', 0);
  poly([-250, -30, -300, -140, -240, -140, -180, -36], '#e30a17', 5);      // tail, with the crescent and star
  g.fillStyle = '#fff'; g.beginPath(); g.arc(-248, -100, 16, 0, 7); g.fill(); g.fillStyle = '#e30a17'; g.beginPath(); g.arc(-242, -100, 13, 0, 7); g.fill(); circ(-226, -100, 4, '#fff', 0);
  poly([40, 30, -60, 150, -10, 150, 110, 30], '#d7dae2', 5);      // near wing
  rr(-40, 70, 70, 34, 16, '#c9ccd6', 4);      // engine
  shape('#2a3a5a', () => { g.moveTo(290, -26); g.bezierCurveTo(318, -24, 330, -8, 332, 4); g.lineTo(300, 4); g.closePath(); }, 3);
  words('BEN AIR', -120, -4, 30, '#e30a17', { lw: 0 });
  for (const [wx, id] of [[60, who], [180, 'ben']]) { circ(wx, -2, 50, '#9fd3ff', 5); g.save(); g.beginPath(); g.arc(wx, -2, 46, 0, 7); g.clip(); headshot(id, wx - 70, -64, 140); g.restore(); circ(wx, -2, 50, null, 6); }
  g.restore();
  caption('OFF TO TURKEY', LW / 2, tall ? 140 : 110, t - 0.1, LW - 40);
}
// ---- 3. The clinic, close up: your forehead, the surgeon's line drawn on low, 4,000 grafts going in, Ben: thumbs up
function sceneClinic(t, d, who) {
  rect(0, 0, LW, LH, '#cfe8ee', 0); for (let x = 0; x < LW; x += 40) line([x, 0, x, LH], 2, 'rgba(27,18,38,0.12)'); for (let y = 0; y < LH; y += 40) line([0, y, LW, y], 2, 'rgba(27,18,38,0.12)');
  const size = tall ? 520 : 520, hx = (LW - size) / 2 + (tall ? 0 : -110), hy = tall ? 250 : -30;
  rr(hx + size * 0.2, hy + size * 0.74, size * 0.6, size * 0.4, 30, '#2f7d8a', 5);      // the chair's back
  headshot(who, hx, hy, size);
  const u = size / 512, lineY = hy + 178 * u, x0 = hx + 150 * u, x1 = hx + 362 * u;
  // the surgeon's purple line, drawn across (dashed), then the grafts going in along it, row by row
  const draw = ease(t / 0.45); g.save(); g.setLineDash([10, 7]); line([x0, lineY, x0 + (x1 - x0) * draw, lineY], 5, '#7b3fb5'); g.restore();
  const n = Math.floor(Math.max(0, (t - 0.35) / (d - 0.45)) * 60);
  for (let i = 0; i < Math.min(60, n); i++) { const gx = x0 + 8 + rnd(i) * (x1 - x0 - 16), gy = lineY - 6 - rnd(i + 99) * 34 * u; line([gx, gy, gx + 2, gy - 9], 3, '#3a2416'); }
  // the implanter pen in a blue-gloved hand, at the next graft
  if (t > 0.35) { const k = (t * 9) % 1, gx = x0 + (x1 - x0) * ((t - 0.35) / (d - 0.35)), gy = lineY - 30 - k * 10;
    g.save(); g.translate(gx, gy); g.rotate(-0.7); rr(-6, -110, 12, 110, 5, '#e8eef4', 4); poly([-6, 0, 6, 0, 0, 16], '#b0b8c4', 3); ell(0, -120, 34, 26, '#5aa0e6', 4); g.restore(); }
  // the graft counter, racing up to 4,000
  const cnt = Math.min(4000, Math.round(4000 * ease((t - 0.3) / (d - 0.4))));
  const bx = tall ? LW / 2 : LW - 330, byy = tall ? 186 : 170, bw2 = tall ? 100 : 120;
  rr(bx - bw2, byy - 46, bw2 * 2, 92, 14, '#111', 5); words('GRAFTS', bx, byy - 22, 20, '#7fffb0'); words(cnt.toLocaleString('en-GB'), bx, byy + 16, 44, '#7fffb0');
  // Ben in the corner: thumbs up (his headshot, popping up), "TRUST THE PROCESS"
  const bk = back((t - 0.5) / 0.3), bs = tall ? 150 : 170, bxx = tall ? LW - bs - 4 : LW - bs - 30, byh = tall ? LH - 210 : LH - bs - 50;
  if (bk > 0) { g.save(); g.translate(bxx + bs / 2, byh + bs); g.scale(bk, bk); headshot('ben', -bs / 2, -bs, bs); g.restore();
    g.save(); g.translate(bxx + 6, byh + bs * 0.75); g.scale(bk, bk); rr(-14, -16, 30, 34, 10, '#f0bc9a', 4); rr(-6, -44, 14, 32, 7, '#f0bc9a', 4); g.restore(); }
  caption('4,000 GRAFTS', tall ? LW / 2 : LW - 330, tall ? 96 : 66, t - 0.2, tall ? LW - 40 : 340);      // (up top, at eye level)
}
// ---- 4. The reveal: before / after, the new hair grows in, sparkles, Ben with the flag and the bill
function sceneReveal(t, d, who) {
  rect(0, 0, LW, LH, '#22358a', 0); dots(0, 0, LW, LH, 'rgba(255,255,255,0.06)', 14, 3);
  // two panels: BEFORE (a pinned-up photo) and AFTER (the mirror)
  const P = tall ? { b: [24, 226, 150, 180], a: [24, 446, 250, 290] } : { b: [40, 90, 240, 260], a: [300, 50, 360, 380] };
  const [bxp, byp, bw, bh] = P.b, [ax, ay, aw, ah] = P.a;
  g.save(); g.translate(bxp + bw / 2, byp + bh / 2); g.rotate(-0.06); rect(-bw / 2, -bh / 2, bw, bh, PAPER, 5); headshot(who, -bw / 2 + 8, -bh / 2 + 8, bw - 16); words('BEFORE', 0, bh / 2 - 22, tall ? 24 : 30, '#c62828', { lw: 5 }); circ(0, -bh / 2 + 4, 7, '#e53935', 3); g.restore();
  rr(ax - 12, ay - 12, aw + 24, ah + 24, 20, '#c9a227', 6); rr(ax, ay, aw, ah, 12, '#bfe3f2', 4);
  g.save(); g.beginPath(); rrp(ax, ay, aw, ah, 12); g.clip(); line([ax + 20, ay + ah - 30, ax + 90, ay + 30], 10, 'rgba(255,255,255,0.5)');
  const hs = aw * 1.05; headshot(who, ax + (aw - hs) / 2, ay + 4, hs); newHair(ax + (aw - hs) / 2, ay + 4, hs, ease((t - 0.25) / 0.6)); g.restore();
  words('AFTER', ax + aw / 2, ay + ah + (tall ? 36 : 40), tall ? 40 : 48, '#4caf3c', { lw: 7 });
  for (let i = 0; i < 6; i++) if (t > 0.6 + i * 0.08) sparkle(ax + rnd(i * 5) * aw, ay + rnd(i * 5 + 2) * ah * 0.6, 16 + rnd(i) * 10, t * 8 + i);
  // Ben, waving the flag, with the bill
  const H = tall ? 380 : 360, x = tall ? LW - 66 : LW - 130, fy = tall ? LH - 40 : LH - 20;
  const B = ben('flag', x, fy, H);
  flagTR(B.R[0] - 2, B.R[1] - 30, tall ? 70 : 84, t * 10);
  passport(B.L[0] + 4, B.L[1] + 18, 0.3, tall ? 0.75 : 0.9);
  // the words: up top, at eye level (below PAUSE / CHAT / MIC)
  caption('NEW HAIRLINE!', tall ? LW / 2 : LW / 2, tall ? 96 : 24 + 30, t - 0.5, LW - 40);
  if (t > 0.7) bubble(`THAT'S FOUR GRAND, ${NAME}`, tall ? 222 : 806, tall ? 172 : 112, t - 0.7, { maxW: tall ? 300 : 240, tx: x - 6, ty: B.top + 30, size: tall ? 20 : 22 });
}

const SCENES = [[0, 1.5, sceneInvite], [1.5, 3.0, sceneFlight], [3.0, 4.5, sceneClinic], [4.5, INK_TURKEY_LEN, sceneReveal]];

// the film's page over the game
export class InkTurkey {
  constructor(who, name = 'RON') {
    preloadInkTurkey(who);
    this.who = who; this.held = 0; this.born = performance.now(); this.name = String(name || 'RON').toUpperCase(); this.cv = document.createElement('canvas'); this.cv.id = 'ink-film';
    this.cv.style.cssText = 'position:fixed;left:0;top:0;width:100vw;height:100vh;width:100dvw;height:100dvh;z-index:19;pointer-events:none;background:#1b1226';
    document.body.appendChild(this.cv); sceneOn();      // (only PAUSE / CHAT / MIC with it: js/attackscene.js)
  }
  draw(t) {
    filmAt = performance.now(); const cv = this.cv, dpr = Math.min(3, window.devicePixelRatio || 1), W = Math.max(1, Math.round(cv.clientWidth * dpr)), H = Math.max(1, Math.round(cv.clientHeight * dpr));
    if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
    tall = cv.clientWidth < cv.clientHeight; LW = tall ? 390 : 960; LH = tall ? 844 : 540;
    g = cv.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = INK; g.fillRect(0, 0, W, H);
    // fit the film's page to the screen, covering it (a phone a bit taller than 390x844 shows more sky, never black bars)
    const s = Math.max(W / LW, H / LH); g.setTransform(s, 0, 0, s, (W - LW * s) / 2, (H - LH * s) / 2);
    g.imageSmoothingQuality = 'high';
    // the film waits on its dark first frame until both bodies are ready (preloaded with the attack's card, so normally
    // no wait at all), so it never opens on a stand-in; 6 s at most (a picture that never comes: the headshot after all)
    if (!this.go) { if ((bodyReady(this.who) && ready(imgs.present)) || performance.now() - this.born > 6000) this.go = true; else this.held = t; }
    t = Math.max(0, Math.min(INK_TURKEY_LEN, t - this.held)); NAME = this.name;
    for (const [a, b, fn] of SCENES) if (t < b || b === INK_TURKEY_LEN) {
      fn(t - a, b - a, this.who);
      const into = t - a; if (into < 0.12 && a > 0) { g.fillStyle = `rgba(255,255,255,${1 - into / 0.12})`; g.fillRect(-LW, -LH, LW * 3, LH * 3); }      // (a white flash between panels)
      const fade = Math.min(1, t / 0.2, (INK_TURKEY_LEN - t) / 0.25); if (fade < 1) { g.fillStyle = `rgba(27,18,38,${1 - Math.max(0, fade)})`; g.fillRect(-LW, -LH, LW * 3, LH * 3); }
      // which panel (four dots, low down, clear of the buttons up top)
      const n = SCENES.findIndex(sc => sc[2] === fn);
      for (let i = 0; i < 4; i++) circ(LW / 2 - 27 + i * 18, LH - 16, 5, i <= n ? '#ffd400' : 'rgba(255,255,255,0.35)', 2);
      break;
    }
  }
  stop() { this.cv.remove(); sceneOff(); }      // (and what waited for it shows: banners, cards, lines)
}
