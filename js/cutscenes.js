// Hand-drawn (canvas) cut scenes and full-screen overlays for the squad's attacks.
//   drawTurkey(g, t)  — Ben takes Ronnie to Turkey for a new hairline (TURKEY_LEN seconds, 4 scenes)
//   drawPepsi(g, t, dur) — the screen fills up with Pepsi Max, fizzes, then drains
//   drawSiu(g, t, dur)   — Lewis's Portugal "SIUUU" overlay
// Everything is drawn on a 1024x576 canvas each frame.
import { FONT } from './textures.js';
import { SAFE, noteText, textGroup } from './attackscene.js';

// canvas size: the Turkey film is always 16:9; overlays match the screen's shape
// (tall on a phone held upright) so nothing gets squashed thin
let W = 1024, H = 576;
export function setCanvas(w, h) { W = w; H = h; }
const FILM_LEN = 6.0;              // (the film's own timeline: the scenes below are laid out over this)
export const TURKEY_LEN = 6.0;    // how long it actually plays for (it was 20s, then 12: four big, quick beats now)

// ------------------------------------------------------------------ helpers
const ease = (t) => t < 0 ? 0 : t > 1 ? 1 : t * t * (3 - 2 * t);
const lerp = (a, b, t) => a + (b - a) * t;
const rnd = (i) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };   // stable pseudo-random
function rr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
function grad(g, y0, y1, stops) { const gr = g.createLinearGradient(0, y0, 0, y1); stops.forEach(([o, c]) => gr.addColorStop(o, c)); return gr; }
// DECO: the words are part of a picture (the little labels on Harry's phone's screen): drawn as they are, not laid out
let DECO = false;
function text(g, s, x, y, size, color, { weight = 900, align = 'center', stroke = '#111', lw = 0, maxW = 0 } = {}) {
  g.textAlign = align; g.textBaseline = 'alphabetic';
  // on an attack scene's page (a phone or a computer, js/attackscene.js) the words always fit: inside the screen, clear of
  // PAUSE / CHAT / MIC and the phone's notch and home bar (SAFE), shrunk to fit, then onto two lines rather than tiny
  const on = globalThis.RS_ATKSCENE && SAFE.base && !DECO, m = on ? g.getTransform() : null, ks = on ? Math.hypot(m.a, m.b) / SAFE.base : 1;
  let fitW = maxW, ay = 0;
  if (on) { const ax = (m.a * x + m.c * y + m.e) / SAFE.base, L = SAFE.l, R = W - SAFE.r; ay = (m.b * x + m.d * y + m.f) / SAFE.base;
    const room = align === 'center' ? 2 * Math.min(ax - L, R - ax) : align === 'right' ? ax - L : R - ax, lim = Math.max(60, room) / ks; fitW = fitW ? Math.min(fitW, lim) : lim; }
  const least = on ? Math.max(14 / ks, size * 0.6) : 12, floor = on ? 14 / ks : 12;      // (how small it goes before it wraps; never below readable on a phone)
  let lines = [String(s)], sz = size;
  const fits = (ls, z) => { g.font = `${weight} ${z}px ${FONT}`; return !fitW || ls.every(l => g.measureText(l).width <= fitW); };
  while (!fits(lines, sz) && sz > least) sz -= 2;
  if (on && !fits(lines, sz) && lines[0].includes(' ')) {      // (onto two lines, or three: split evenly at spaces)
    const words = lines[0].split(' ');
    for (let n = 2; n <= 3; n++) { const per = lines[0].length / n, ls = []; let cur = '';
      for (const w of words) { if (cur && (cur + ' ' + w).length > per * 1.15 && ls.length < n - 1) { ls.push(cur); cur = w; } else cur = cur ? cur + ' ' + w : w; } ls.push(cur);
      let z = size; while (!fits(ls, z) && z > floor) z -= 2; lines = ls; sz = z; if (z >= least) break; } }
  while (!fits(lines, sz) && sz > floor) sz -= 2;
  g.font = `${weight} ${sz}px ${FONT}`;
  const lh = sz * 1.08, down = on && ay < H / 2, y0 = down ? y : y - (lines.length - 1) * lh;      // (an extra line goes below a word up top, above one low down)
  let dy = 0, dx = 0;
  if (on) { const top = ay + (y0 - y - sz * 0.8) * ks, bot = ay + (y0 - y + (lines.length - 1) * lh + sz * 0.22) * ks;
    if (top < SAFE.t) dy = (SAFE.t - top) / ks; else if (bot > H - SAFE.b) dy = (H - SAFE.b - bot) / ks;
    const ax = (m.a * x + m.c * y + m.e) / SAFE.base, wd = Math.max(...lines.map(l => g.measureText(l).width)) * ks, x0 = align === 'center' ? ax - wd / 2 : align === 'right' ? ax - wd : ax;
    if (x0 < SAFE.l) dx = (SAFE.l - x0) / ks; else if (x0 + wd > W - SAFE.r) dx = (W - SAFE.r - x0 - wd) / ks; }      // (and slid back onto the screen if it's off a side)
  x += dx;
  const gid = on ? textGroup() : 0;
  lines.forEach((l, i) => { const ly = y0 + i * lh + dy;
    if (lw) { g.lineJoin = 'round'; g.lineWidth = lw; g.strokeStyle = stroke; g.strokeText(l, x, ly); }
    g.fillStyle = color; g.fillText(l, x, ly);
    if (on) noteText(g, l, x, ly, g.measureText(l).width, sz, align, 'alphabetic', gid); });
}
function caption(g, big, small, t0, t) {
  const a = ease((t - t0) / 0.25);
  g.save(); g.globalAlpha = a;
  g.fillStyle = 'rgba(0,0,0,0.62)'; g.fillRect(0, H - 104, W, 104);
  text(g, big, W / 2, small ? H - 56 : H - 28, small ? 46 : 72, '#ffd400', { lw: 8, maxW: W - 60 });      // (no second line: one big one)
  if (small) text(g, small, W / 2, H - 18, 26, '#fff', { weight: 700, maxW: W - 60 });
  g.restore();
}
function bubble(g, x, y, s, { w = 300, tail = 'left' } = {}) {
  g.font = `900 26px ${FONT}`;
  const tw = Math.min(w, g.measureText(s).width + 40), h = 56;
  g.fillStyle = '#fff'; g.strokeStyle = '#111'; g.lineWidth = 4;
  rr(g, x, y, tw, h, 18); g.fill(); g.stroke();
  g.beginPath(); const tx = tail === 'left' ? x + 30 : x + tw - 30; g.moveTo(tx - 12, y + h - 2); g.lineTo(tx + (tail === 'left' ? -18 : 18), y + h + 26); g.lineTo(tx + 12, y + h - 2); g.closePath(); g.fill(); g.stroke();
  g.fillStyle = '#fff'; g.fillRect(tx - 10, y + h - 6, 20, 6);
  text(g, s, x + tw / 2, y + 37, 26, '#111', { maxW: tw - 20 });
}
function cloud(g, x, y, s, a = 1) {
  g.save(); g.globalAlpha = a; g.fillStyle = '#fff';
  for (const [dx, dy, r] of [[0, 0, 30], [28, -14, 34], [60, 0, 28], [30, 10, 30], [-26, 8, 22], [86, 8, 20]]) { g.beginPath(); g.arc(x + dx * s, y + dy * s, r * s, 0, 7); g.fill(); }
  g.restore();
}
function sparkle(g, x, y, s, rot) {
  g.save(); g.translate(x, y); g.rotate(rot); g.fillStyle = '#fff6a8';
  g.beginPath(); for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2, r = i % 2 ? s * 0.3 : s; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.closePath(); g.fill(); g.restore();
}

// ------------------------------------------------------------------ the two stars
// Ronnie: big round face, a few chins, Chelsea-blue shirt. hair: 'bald' | 'marked' | 'bandage' | 'new'
function ronnie(g, x, y, s, { hair = 'bald', mouth = 0, eyes = 'open', shirt = true, food = null, newHair = 1, blush = false } = {}) {
  g.save(); g.translate(x, y); g.scale(s, s);
  if (shirt) {               // body
    g.fillStyle = '#034694'; g.beginPath(); g.ellipse(0, 175, 165, 120, 0, Math.PI, 0); g.lineTo(165, 260); g.lineTo(-165, 260); g.fill();
    g.fillStyle = '#ffffff'; g.beginPath(); g.moveTo(-30, 70); g.lineTo(0, 110); g.lineTo(30, 70); g.fill();
    g.fillStyle = '#d4af37'; g.beginPath(); g.arc(-80, 150, 14, 0, 7); g.fill();
  }
  g.fillStyle = '#f0c49a'; g.beginPath(); g.ellipse(0, 0, 112, 122, 0, 0, 7); g.fill();          // head
  g.fillStyle = '#e6b088'; for (const [yy, ww] of [[102, 92], [124, 78], [142, 60]]) { g.beginPath(); g.ellipse(0, yy, ww, 22, 0, 0, Math.PI); g.fill(); }   // chins
  g.fillStyle = '#e6b088'; g.beginPath(); g.ellipse(-112, 8, 16, 26, 0, 0, 7); g.ellipse(112, 8, 16, 26, 0, 0, 7); g.fill();   // ears
  if (blush) { g.fillStyle = 'rgba(255,90,90,0.35)'; g.beginPath(); g.ellipse(-60, 40, 22, 12, 0, 0, 7); g.ellipse(60, 40, 22, 12, 0, 0, 7); g.fill(); }
  // eyes
  g.fillStyle = '#111';
  if (eyes === 'closed') { g.lineWidth = 6; g.strokeStyle = '#111'; g.beginPath(); g.arc(-40, 8, 14, 0.2, Math.PI - 0.2); g.stroke(); g.beginPath(); g.arc(40, 8, 14, 0.2, Math.PI - 0.2); g.stroke(); }
  else if (eyes === 'wide') { g.fillStyle = '#fff'; g.beginPath(); g.arc(-40, 4, 20, 0, 7); g.arc(40, 4, 20, 0, 7); g.fill(); g.fillStyle = '#111'; g.beginPath(); g.arc(-40, 6, 9, 0, 7); g.arc(40, 6, 9, 0, 7); g.fill(); }
  else { g.beginPath(); g.arc(-40, 6, 10, 0, 7); g.arc(40, 6, 10, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(-36, 2, 3, 0, 7); g.arc(44, 2, 3, 0, 7); g.fill(); }
  g.strokeStyle = '#5a3a22'; g.lineWidth = 6; g.beginPath(); g.moveTo(-58, -22); g.lineTo(-24, -26); g.moveTo(24, -26); g.lineTo(58, -22); g.stroke();   // brows
  g.fillStyle = '#d99a78'; g.beginPath(); g.ellipse(0, 32, 14, 10, 0, 0, 7); g.fill();                                   // nose
  // mouth: 0 smile, 1 open (eating)
  if (mouth > 0.1) { g.fillStyle = '#5a1a1a'; g.beginPath(); g.ellipse(0, 70, 34, 10 + mouth * 22, 0, 0, 7); g.fill(); g.fillStyle = '#ff7a7a'; g.beginPath(); g.ellipse(0, 78 + mouth * 10, 20, 8, 0, 0, 7); g.fill(); }
  else { g.strokeStyle = '#111'; g.lineWidth = 6; g.beginPath(); g.arc(0, 52, 34, 0.3, Math.PI - 0.3); g.stroke(); }
  // hair
  g.fillStyle = '#4a2a16';
  if (hair === 'bald' || hair === 'marked') {
    g.beginPath(); g.ellipse(-104, -40, 16, 46, 0.25, 0, 7); g.fill(); g.beginPath(); g.ellipse(104, -40, 16, 46, -0.25, 0, 7); g.fill();
    g.beginPath(); g.ellipse(0, -118, 34, 8, 0, 0, 7); g.fill();
    g.fillStyle = 'rgba(255,255,255,0.65)'; g.beginPath(); g.ellipse(-34, -76, 30, 11, -0.4, 0, 7); g.fill();               // shine
    if (hair === 'marked') {                                                                                              // surgeon's pen line
      g.strokeStyle = '#7a3aa8'; g.lineWidth = 5; g.setLineDash([10, 7]); g.beginPath(); g.moveTo(-96, -62); g.quadraticCurveTo(0, -84, 96, -62); g.stroke(); g.setLineDash([]);
    }
  } else if (hair === 'bandage') {
    g.fillStyle = '#ffffff'; g.beginPath(); g.ellipse(0, -66, 116, 62, 0, Math.PI, 0); g.lineTo(116, -50); g.lineTo(-116, -50); g.fill();
    g.strokeStyle = '#ddd'; g.lineWidth = 3; for (let i = -100; i < 110; i += 26) { g.beginPath(); g.moveTo(i, -60); g.lineTo(i + 10, -120); g.stroke(); }
    g.fillStyle = 'rgba(200,40,40,0.4)'; g.beginPath(); g.arc(-30, -84, 6, 0, 7); g.arc(20, -90, 5, 0, 7); g.fill();
  } else if (hair === 'new') {
    const line = lerp(-104, -64, newHair);                       // grows down to a perfect, dead-straight line
    g.beginPath(); g.ellipse(0, -84, 118, 64, 0, Math.PI, 0); g.lineTo(116, line); g.lineTo(-116, line); g.closePath(); g.fill();
    g.fillStyle = '#5a3420'; for (let i = 0; i < 16; i++) { g.beginPath(); g.ellipse(-100 + i * 13, line - 8, 5, 14, 0.2, 0, 7); g.fill(); }
    g.fillStyle = '#6a4028'; g.beginPath(); g.ellipse(-20, -140, 80, 18, -0.2, 0, 7); g.fill();                         // quiff
  }
  if (food) drawFood(g, food, 0, 74, 0.9);
  g.restore();
}
// Ben: slimmer face, side-parted quiff (the famous Turkish hairline), beige overshirt
function ben(g, x, y, s, { mouth = 0, wave = 0, passports = false, thumbs = false, eyes = 'open' } = {}) {
  g.save(); g.translate(x, y); g.scale(s, s);
  g.fillStyle = '#a8957a'; g.beginPath(); g.ellipse(0, 165, 120, 100, 0, Math.PI, 0); g.lineTo(120, 260); g.lineTo(-120, 260); g.fill();
  g.fillStyle = '#f2f2f2'; g.beginPath(); g.moveTo(-34, 66); g.lineTo(0, 140); g.lineTo(34, 66); g.fill();
  g.fillStyle = '#8a7a62'; g.fillRect(-90, 120, 40, 34); g.fillRect(50, 120, 40, 34);       // chest pockets
  // waving arm
  g.save(); g.translate(110, 110); g.rotate(-0.9 + Math.sin(wave) * 0.35);
  g.fillStyle = '#a8957a'; g.fillRect(-18, -130, 36, 130); g.fillStyle = '#e8b896'; g.beginPath(); g.arc(0, -138, 24, 0, 7); g.fill();
  if (thumbs) { g.fillRect(-6, -176, 12, 34); }
  if (passports) { g.fillStyle = '#7a1f3d'; g.fillRect(-30, -190, 34, 46); g.fillRect(-4, -184, 34, 46); g.fillStyle = '#d4af37'; g.fillRect(-20, -176, 14, 4); g.fillRect(6, -170, 14, 4); }
  g.restore();
  g.fillStyle = '#e8b896'; g.beginPath(); g.ellipse(0, 0, 82, 100, 0, 0, 7); g.fill();
  g.fillStyle = '#e0a888'; g.beginPath(); g.ellipse(-82, 6, 12, 20, 0, 0, 7); g.ellipse(82, 6, 12, 20, 0, 0, 7); g.fill();
  g.fillStyle = '#111';
  if (eyes === 'closed') { g.lineWidth = 5; g.strokeStyle = '#111'; g.beginPath(); g.arc(-30, 6, 11, 0.2, Math.PI - 0.2); g.arc(30, 6, 11, 0.2, Math.PI - 0.2); g.stroke(); }
  else { g.beginPath(); g.arc(-30, 4, 8, 0, 7); g.arc(30, 4, 8, 0, 7); g.fill(); }
  g.strokeStyle = '#3a2416'; g.lineWidth = 6; g.beginPath(); g.moveTo(-46, -22); g.lineTo(-16, -20); g.moveTo(16, -20); g.lineTo(46, -22); g.stroke();
  g.fillStyle = '#d99a78'; g.beginPath(); g.moveTo(0, 6); g.lineTo(-10, 36); g.lineTo(8, 36); g.fill();
  g.fillStyle = 'rgba(60,40,30,0.25)'; g.beginPath(); g.ellipse(0, 62, 60, 34, 0, 0, Math.PI); g.fill();   // stubble
  if (mouth > 0.1) { g.fillStyle = '#5a1a1a'; g.beginPath(); g.ellipse(0, 56, 24, 6 + mouth * 14, 0, 0, 7); g.fill(); }
  else { g.strokeStyle = '#111'; g.lineWidth = 5; g.beginPath(); g.arc(0, 40, 26, 0.35, Math.PI - 0.35); g.stroke(); }
  // THE hairline: low, dead straight, very proud of it
  g.fillStyle = '#3a2416'; g.beginPath(); g.ellipse(0, -62, 86, 50, 0, Math.PI, 0); g.lineTo(84, -56); g.lineTo(-84, -56); g.closePath(); g.fill();
  g.beginPath(); g.ellipse(18, -104, 70, 26, -0.25, 0, 7); g.fill();
  g.restore();
}
function drawFood(g, kind, x, y, s) {
  g.save(); g.translate(x, y); g.scale(s, s);
  if (kind === 'burger') { g.fillStyle = '#d9933f'; g.beginPath(); g.ellipse(0, -10, 34, 18, 0, Math.PI, 0); g.fill(); g.fillStyle = '#4caf3c'; g.fillRect(-36, -12, 72, 6); g.fillStyle = '#5a2e14'; g.fillRect(-34, -6, 68, 10); g.fillStyle = '#d9933f'; g.fillRect(-32, 4, 64, 10); }
  else if (kind === 'chicken') { g.fillStyle = '#c7782a'; g.beginPath(); g.ellipse(0, 0, 26, 18, 0.3, 0, 7); g.fill(); g.fillStyle = '#f3ead8'; g.fillRect(18, -4, 20, 7); g.beginPath(); g.arc(40, 0, 6, 0, 7); g.fill(); }
  else if (kind === 'can') { g.fillStyle = '#ff9a1f'; g.fillRect(-12, -26, 24, 46); g.fillStyle = '#ccc'; g.fillRect(-12, -30, 24, 5); }
  else if (kind === 'kebab') { g.fillStyle = '#f1d9a8'; g.beginPath(); g.moveTo(-20, -20); g.lineTo(20, -20); g.lineTo(6, 30); g.lineTo(-6, 30); g.fill(); g.fillStyle = '#8b4a2b'; g.beginPath(); g.ellipse(0, -22, 22, 10, 0, 0, 7); g.fill(); g.fillStyle = '#6fbf3f'; g.beginPath(); g.arc(-8, -28, 6, 0, 7); g.fill(); }
  g.restore();
}

// ------------------------------------------------------------------ the scenes
const SCENES = [
  [0.0, 1.4, sceneInvite],
  [1.4, 2.8, sceneFlight],
  [2.8, 4.4, sceneClinic],
  [4.4, FILM_LEN, sceneReveal],
];
export function drawTurkey(g, t) {
  t *= FILM_LEN / TURKEY_LEN;
  const last = SCENES[SCENES.length - 1][2];
  for (const [a, b, fn] of SCENES) if (t < b || fn === last) {
    fn(g, t - a, b - a, t);
    // a quick white wipe between scenes
    const into = t - a; if (into < 0.1 && a > 0) { g.fillStyle = `rgba(255,255,255,${1 - into / 0.1})`; g.fillRect(0, 0, W, H); }
    // letterbox bar + progress dots
    g.fillStyle = '#000'; g.fillRect(0, 0, W, 18);
    for (let i = 0; i < SCENES.length; i++) { g.fillStyle = i <= SCENES.findIndex(s => s[2] === fn) ? '#ffd400' : '#555'; g.beginPath(); g.arc(W / 2 - 30 + i * 20, 9, 5, 0, 7); g.fill(); }
    return;
  }
}
// a passport (burgundy, gold crest and lettering), held up
function passport(g, x, y, rot) {
  g.save(); g.translate(x, y); g.rotate(rot);
  g.fillStyle = '#5a1028'; rr(g, -40, -56, 84, 112, 8); g.fill(); g.fillStyle = '#7a1f3d'; rr(g, -44, -56, 84, 112, 8); g.fill();
  g.strokeStyle = '#d4af37'; g.lineWidth = 3; g.beginPath(); g.arc(-2, -4, 18, 0, 7); g.stroke(); g.beginPath(); g.moveTo(-14, -4); g.lineTo(10, -4); g.moveTo(-2, -16); g.lineTo(-2, 8); g.stroke();
  text(g, 'PASSPORT', -2, -32, 12, '#d4af37', { weight: 800 }); text(g, 'UNITED KINGDOM', -2, 38, 8, '#d4af37', { weight: 700 });
  g.fillStyle = 'rgba(255,255,255,0.12)'; rr(g, -40, -52, 10, 104, 4); g.fill();
  g.restore();
}
// a little Turkish flag (red, white crescent and star), waving
function flagTR(g, x, y, w, wave = 0) {
  const h = w * 2 / 3;
  g.save(); g.translate(x, y); g.fillStyle = '#e30a17';
  g.beginPath(); g.moveTo(0, 0); for (let i = 0; i <= 8; i++) g.lineTo(i / 8 * w, Math.sin(wave + i * 0.8) * w * 0.03); for (let i = 8; i >= 0; i--) g.lineTo(i / 8 * w, h + Math.sin(wave + i * 0.8) * w * 0.03); g.fill();
  g.fillStyle = '#fff'; g.beginPath(); g.arc(w * 0.38, h / 2, h * 0.25, 0, 7); g.fill(); g.fillStyle = '#e30a17'; g.beginPath(); g.arc(w * 0.43, h / 2, h * 0.2, 0, 7); g.fill();
  g.fillStyle = '#fff'; g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? h * 0.05 : h * 0.12; g.lineTo(w * 0.62 + Math.cos(a) * r, h / 2 + Math.sin(a) * r); } g.fill();
  g.restore();
}

// 1. In the Oysterfleet: Ronnie mid-burger, Ben barges in with two passports and a flag. One idea: BEN WANTS YOU IN TURKEY
function sceneInvite(g, t, d) {
  g.fillStyle = grad(g, 0, H, [[0, '#f3ead6'], [1, '#e8d8b8']]); g.fillRect(0, 0, W, H);
  // the back bar: bottles on two shelves (with a shine down each), warm lamps
  g.fillStyle = '#3a2416'; g.fillRect(0, 40, W, 190);
  for (let s = 0; s < 2; s++) for (let i = 0; i < 40; i++) { g.fillStyle = ['#2e7d32', '#c0392b', '#d4a017', '#6d4c41', '#1565c0'][(i + s * 2) % 5]; const bx = 14 + i * 25, by = 130 + s * 80, bh = 34 + rnd(i + s * 40) * 26; g.fillRect(bx, by - bh, 14, bh); g.fillRect(bx + 4, by - bh - 12, 6, 12); g.fillStyle = 'rgba(255,255,255,0.25)'; g.fillRect(bx + 2, by - bh + 4, 3, bh - 8); }
  g.fillStyle = '#c8a060'; g.fillRect(0, 130, W, 7); g.fillRect(0, 210, W, 7);
  for (let i = 0; i < 5; i++) { const lx = 100 + i * 200; g.fillStyle = 'rgba(255,190,90,0.3)'; g.beginPath(); g.arc(lx, 30, 60, 0, 7); g.fill(); }
  g.fillStyle = '#7a4e2a'; g.fillRect(0, 400, W, 200); g.fillStyle = '#4a2a14'; g.fillRect(0, 392, W, 14);
  // Ronnie, mid-burger, freezing as Ben barges in
  const munch = t < 0.35 ? Math.abs(Math.sin(t * 14)) : 0.8;
  ronnie(g, 280, 280, 1.0, { mouth: munch, food: t < 0.35 ? 'burger' : null, eyes: t < 0.35 ? 'open' : 'wide' });
  // Ben slides in, two passports held right up, a Turkish flag on a stick
  const bx = lerp(1180, 740, ease(t / 0.3)), bob = Math.sin(t * 16) * 4;
  g.fillStyle = '#6d4c41'; g.fillRect(bx + 94, 90 + bob, 6, 170); flagTR(g, bx + 100, 90 + bob, 100, t * 8);
  ben(g, bx, 300 + bob, 1.0, { mouth: 0.6 });
  passport(g, bx - 230, 270 + bob, -0.2); passport(g, bx - 170, 262 + bob, 0.12);
  if (t > 0.25) { const k = ease((t - 0.25) / 0.15); g.save(); g.translate(500, 110); g.scale(k * 1.35, k * 1.35); bubble(g, -130, -40, 'RON. TURKEY. NOW.', { tail: 'right' }); g.restore(); }
  caption(g, 'BEN HAS A PLAN', '', 0, t);
}
// 2. Off to Istanbul: the plane, big, Ronnie and Ben at the windows, over the domes and minarets at sunset
function sceneFlight(g, t, d) {
  g.fillStyle = grad(g, 0, 420, [[0, '#2a1a4a'], [0.5, '#d8507a'], [1, '#ffb070']]); g.fillRect(0, 0, W, 420);
  g.fillStyle = 'rgba(255,220,140,0.95)'; g.beginPath(); g.arc(800, 360, 80, 0, 7); g.fill();
  for (let i = 0; i < 30; i++) { g.fillStyle = `rgba(255,255,255,${0.3 + rnd(i) * 0.6})`; g.fillRect(rnd(i + 3) * W, 20 + rnd(i + 7) * 110, 2, 2); }
  cloud(g, 900 - t * 200, 150, 0.9, 0.5); cloud(g, 300 - t * 260, 110, 0.7, 0.45);
  // the skyline: the big mosque with its domes and four minarets, a tower on the hill, lit windows
  g.fillStyle = '#3a1e3a';
  const dome = (x, y, r) => { g.beginPath(); g.arc(x, y, r, Math.PI, 0); g.fill(); g.fillRect(x - 2, y - r - 22, 4, 22); g.beginPath(); g.arc(x, y - r - 24, 4, 0, 7); g.fill(); };
  g.fillRect(170, 340, 340, 80); dome(340, 340, 90); dome(230, 352, 46); dome(450, 352, 46); dome(190, 370, 26); dome(490, 370, 26);
  for (const x of [130, 200, 480, 550]) { g.fillRect(x - 7, 190, 14, 230); g.beginPath(); g.moveTo(x - 10, 190); g.lineTo(x, 140); g.lineTo(x + 10, 190); g.fill(); g.fillRect(x - 12, 240, 24, 6); g.fillRect(x - 12, 290, 24, 6); }
  g.fillRect(640, 370, 384, 50); g.fillRect(860, 230, 50, 150); g.beginPath(); g.moveTo(850, 230); g.lineTo(885, 170); g.lineTo(920, 230); g.fill();
  for (let i = 0; i < 14; i++) { g.fillStyle = rnd(i) > 0.4 ? '#ffd27a' : '#3a1e3a'; g.fillRect(660 + i * 26, 385, 8, 10); }
  g.fillStyle = grad(g, 420, H, [[0, '#a83a6a'], [1, '#1a2a4a']]); g.fillRect(0, 420, W, H - 420);
  for (let i = 0; i < 20; i++) { g.fillStyle = `rgba(255,210,150,${0.25 + 0.25 * Math.sin(t * 6 + i)})`; g.fillRect(740 + Math.sin(i * 3.1) * 90, 428 + i * 6, 40 + rnd(i) * 40, 2); }
  // the plane: big, across the middle, a contrail behind
  const u = t / d, px = lerp(160, 900, u), py = 250 - Math.sin(u * Math.PI) * 30;
  g.strokeStyle = 'rgba(255,255,255,0.55)'; g.lineWidth = 10; g.lineCap = 'round'; g.beginPath(); g.moveTo(px - 280, py + 10); g.lineTo(-40, py + 30); g.stroke(); g.lineCap = 'butt';
  bigPlane(g, px, py, -0.04, 1.5, true);
  text(g, 'İSTANBUL', W / 2, 92, 74, '#ffd400', { lw: 10 });
  caption(g, 'OFF TO TURKEY', '', 0, t);
}
function bigPlane(g, x, y, rot, s, faces = false) {
  g.save(); g.translate(x, y); g.rotate(rot); g.scale(s, s);
  g.fillStyle = 'rgba(0,0,0,0.12)'; g.beginPath(); g.ellipse(0, 40, 170, 10, 0, 0, 7); g.fill();
  g.fillStyle = '#9aa4ae'; g.beginPath(); g.moveTo(10, -6); g.lineTo(-40, -60); g.lineTo(-14, -60); g.lineTo(50, -8); g.fill();                  // far wing
  g.fillStyle = '#ffffff'; g.beginPath(); g.ellipse(0, 0, 180, 34, 0, 0, 7); g.fill();
  g.fillStyle = '#e8eef2'; g.beginPath(); g.ellipse(0, 14, 176, 18, 0, 0, Math.PI); g.fill();                                               // belly shade
  g.fillStyle = '#e53935'; g.beginPath(); g.moveTo(-140, -10); g.lineTo(-190, -95); g.lineTo(-120, -95); g.lineTo(-90, -14); g.fill();      // tail, with the crescent and star on it
  g.fillStyle = '#fff'; g.beginPath(); g.arc(-150, -60, 14, 0, 7); g.fill(); g.fillStyle = '#e53935'; g.beginPath(); g.arc(-146, -60, 11, 0, 7); g.fill();
  g.fillStyle = '#fff'; g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 2.5 : 6; g.lineTo(-131 + Math.cos(a) * r, -60 + Math.sin(a) * r); } g.fill();
  g.fillStyle = '#1e5aa8'; g.fillRect(-160, 6, 330, 8);
  g.fillStyle = '#cfd8dc'; g.beginPath(); g.moveTo(-20, 6); g.lineTo(-90, 80); g.lineTo(-50, 80); g.lineTo(40, 10); g.fill();                // wing
  g.fillStyle = '#9aa4ae'; g.beginPath(); g.ellipse(-40, 46, 26, 12, 0, 0, 7); g.fill(); g.fillStyle = '#555'; g.beginPath(); g.ellipse(-16, 46, 5, 11, 0, 0, 7); g.fill();   // engine
  g.fillStyle = '#26323a'; g.beginPath(); g.ellipse(160, -6, 18, 12, 0.3, 0, 7); g.fill();                                                  // cockpit
  g.strokeStyle = '#cfd8dc'; g.lineWidth = 1.5; g.strokeRect(118, -20, 18, 30);                                                            // the door
  for (let i = 0; i < 7; i++) { g.fillStyle = '#7ab8e8'; g.beginPath(); g.arc(-110 + i * 18, -8, 6, 0, 7); g.fill(); }
  if (faces) {     // Ronnie (round, bald, beaming) and Ben (that hairline) in two big windows
    for (const [wx, sk] of [[40, '#f0c49a'], [86, '#e8b896']]) { g.fillStyle = '#7ab8e8'; g.beginPath(); g.ellipse(wx, -6, 17, 19, 0, 0, 7); g.fill(); g.strokeStyle = '#cfd8dc'; g.lineWidth = 3; g.stroke();
      g.fillStyle = sk; g.beginPath(); g.arc(wx, -4, sk === '#f0c49a' ? 13 : 11, 0, 7); g.fill(); g.fillStyle = '#111'; g.beginPath(); g.arc(wx - 4, -6, 1.6, 0, 7); g.arc(wx + 4, -6, 1.6, 0, 7); g.fill();
      g.strokeStyle = '#111'; g.lineWidth = 1.5; g.beginPath(); g.arc(wx, -2, 5, 0.3, Math.PI - 0.3); g.stroke(); }
    g.fillStyle = '#3a2416'; g.beginPath(); g.ellipse(86, -14, 11, 5, 0, Math.PI, 0); g.fill();
    g.fillStyle = 'rgba(255,255,255,0.7)'; g.beginPath(); g.ellipse(37, -14, 5, 2, -0.4, 0, 7); g.fill();
  }
  text(g, 'BEN AIR', 60, 30, 18, '#1e5aa8');
  g.restore();
}
// 3. The clinic, close up: Ronnie's huge forehead, the hairline drawn on, the grafts going in, the counter racing
function sceneClinic(g, t, d) {
  g.fillStyle = grad(g, 0, H, [[0, '#eaf6fb'], [1, '#cfe6ef']]); g.fillRect(0, 0, W, H);
  for (let i = 0; i < 3; i++) { g.fillStyle = '#d4af37'; g.fillRect(40 + i * 110, 40, 86, 60); g.fillStyle = '#fffdf2'; g.fillRect(46 + i * 110, 46, 74, 48); g.fillStyle = '#999'; for (let k = 0; k < 4; k++) g.fillRect(54 + i * 110, 54 + k * 10, 58, 3); }
  g.fillStyle = '#4a5a6a'; rr(g, 200, 230, 440, 360, 40); g.fill();                                       // the chair's headrest
  // Ronnie, close up, eyes wide, the surgeon's purple line across his forehead
  const k = ease(t / (d * 0.85)), n = Math.floor(k * 40), hx = 420, hy = 330, s = 1.35;
  ronnie(g, hx, hy, s, { hair: 'marked', eyes: 'wide' });
  g.fillStyle = 'rgba(140,200,255,0.8)'; g.beginPath(); g.ellipse(hx + 120, hy - 60, 8, 14, 0, 0, 7); g.fill();   // a bead of sweat
  g.save(); g.translate(hx, hy); g.scale(s, s);
  const on = (u) => [lerp(lerp(-96, 0, u), lerp(0, 96, u), u), lerp(lerp(-62, -84, u), lerp(-84, -62, u), u)];   // along the drawn line
  for (let i = 0; i < n; i++) { const [x, y] = on(i / 40); g.strokeStyle = i % 2 ? '#4a2a16' : '#5a3420'; g.lineWidth = 3; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 2, y - 12 - (i % 3) * 3); g.stroke(); }
  // the implanter pen in a blue-gloved hand, at the next graft
  const [px, py] = on(Math.min(1, n / 40)), jab = Math.abs(Math.sin(t * 30)) * 6;
  g.save(); g.translate(px + 4, py - 6 - jab); g.rotate(-0.7);
  g.fillStyle = '#ccc'; g.fillRect(-2, -4, 4, 18); g.fillStyle = '#e8f0f8'; rr(g, -9, -70, 18, 66, 6); g.fill(); g.fillStyle = '#2a8a8a'; g.fillRect(-9, -40, 18, 8);
  g.fillStyle = '#5aa8e8'; g.beginPath(); g.ellipse(0, -84, 26, 22, 0, 0, 7); g.fill(); g.fillRect(-18, -150, 36, 70);
  g.fillStyle = '#4a98d8'; for (let f = 0; f < 3; f++) { rr(g, -22 + f * 14, -70, 12, 26, 6); g.fill(); }
  g.restore();
  g.restore();
  // the graft counter: big, racing up to 4,000
  g.fillStyle = '#111'; rr(g, 690, 60, 300, 150, 18); g.fill(); g.strokeStyle = '#7cff6a'; g.lineWidth = 3; rr(g, 690, 60, 300, 150, 18); g.stroke();
  text(g, 'GRAFTS', 840, 100, 26, '#7cff6a', { weight: 800 }); text(g, `${Math.round(k * 4000).toLocaleString('en-GB')}`, 840, 182, 76, '#7cff6a');
  // Ben, in the corner, thumbs up
  ben(g, 880, 400, 0.6, { thumbs: true, wave: 0.6, mouth: 0.4 });
  caption(g, '4,000 GRAFTS', '', 0, t);
}
// 4. The reveal: before / after, the new hair grows in, sparkles, and the bill
function sceneReveal(g, t, d) {
  g.fillStyle = grad(g, 0, H, [[0, '#fff3c4'], [1, '#ffd36a']]); g.fillRect(0, 0, W, H);
  for (let i = 0; i < 16; i++) { g.save(); g.translate(W / 2, H / 2); g.rotate(i / 16 * Math.PI * 2 + t * 0.6); g.fillStyle = 'rgba(255,255,255,0.35)'; g.beginPath(); g.moveTo(0, 0); g.lineTo(700, -40); g.lineTo(700, 40); g.fill(); g.restore(); }
  // the mirror, the new him in it
  g.fillStyle = '#d4af37'; rr(g, 480, 30, 470, 440, 40); g.fill(); g.fillStyle = '#cfe8f0'; rr(g, 500, 50, 430, 400, 30); g.fill();
  g.fillStyle = 'rgba(255,255,255,0.5)'; g.beginPath(); g.moveTo(520, 430); g.lineTo(630, 60); g.lineTo(670, 60); g.lineTo(560, 430); g.fill();
  const grow = ease((t - 0.15) / 0.7);
  g.save(); rr(g, 500, 50, 430, 400, 30); g.clip(); ronnie(g, 715, 260, 1.05, { hair: 'new', newHair: grow, blush: true }); g.restore();
  // the old photo, pinned up
  g.save(); g.translate(230, 190); g.rotate(-0.12); g.fillStyle = '#fff'; g.fillRect(-130, -140, 260, 290); g.fillStyle = '#c62828'; g.beginPath(); g.arc(0, -130, 8, 0, 7); g.fill();
  g.save(); g.beginPath(); g.rect(-115, -122, 230, 222); g.clip(); g.fillStyle = '#bcd'; g.fillRect(-115, -122, 230, 222); ronnie(g, 0, 10, 0.6, { hair: 'bald' }); g.restore();
  text(g, 'BEFORE', 0, 136, 34, '#c62828'); g.restore();
  text(g, 'AFTER', 715, 455, 48, '#2e7d32', { lw: 8, stroke: '#fff' });
  for (let i = 0; i < 12; i++) { const a = t * 2.5 + i * 0.52; sparkle(g, 715 + Math.cos(a) * (220 + (i % 3) * 20), 250 + Math.sin(a * 1.2) * 190, 16 + (i % 3) * 6, a); }
  if (t > 0.8) bubble(g, 40, 370, 'BEN: THAT\'S FOUR GRAND, RON', { w: 440, tail: 'left' });
  caption(g, 'NEW HAIRLINE!', '', 0, t);
}

// ------------------------------------------------------------------ Pepsi Max fills the screen
// the cola rises from the bottom, fizzes with bubbles and a foamy top, then drains
export function drawPepsi(g, t, dur) {
  g.clearRect(0, 0, W, H);
  const rise = ease(t / 0.9), drain = ease((t - (dur - 1.0)) / 1.0);
  const level = H - (H + 40) * rise + (H + 40) * drain;          // y of the surface
  if (level >= H) return;
  // the drink
  g.fillStyle = grad(g, level, H, [[0, 'rgba(60,22,8,0.92)'], [1, 'rgba(18,6,2,0.97)']]); g.fillRect(0, level, W, H - level);
  // wobbly foam on top
  g.fillStyle = 'rgba(210,185,150,0.95)'; g.beginPath(); g.moveTo(0, level + 10);
  for (let x = 0; x <= W; x += 16) g.lineTo(x, level - 6 + Math.sin(x * 0.04 + t * 8) * 7 + Math.sin(x * 0.11 - t * 5) * 4);
  g.lineTo(W, level + 18); g.lineTo(0, level + 18); g.fill();
  // bubbles streaming up
  for (let i = 0; i < 140; i++) {
    const bx = rnd(i) * W + Math.sin(t * 3 + i) * 6, sp = 120 + rnd(i + 9) * 260, by = H - ((t * sp + rnd(i + 3) * H) % (H + 40));
    if (by < level + 8) continue;
    const r = 2 + rnd(i + 5) * 7; g.strokeStyle = 'rgba(255,255,255,0.55)'; g.lineWidth = 2; g.beginPath(); g.arc(bx, by, r, 0, 7); g.stroke();
    g.fillStyle = 'rgba(255,255,255,0.35)'; g.beginPath(); g.arc(bx - r * 0.3, by - r * 0.3, r * 0.3, 0, 7); g.fill();
  }
  // floating ice cubes
  for (let i = 0; i < 5; i++) { const ix = 120 + i * 190 + Math.sin(t * 2 + i) * 20, iy = level + 30 + Math.sin(t * 3 + i * 2) * 6; if (iy > H) continue; g.save(); g.translate(ix, iy); g.rotate(Math.sin(t + i) * 0.4); g.fillStyle = 'rgba(220,240,255,0.55)'; rr(g, -26, -26, 52, 52, 8); g.fill(); g.strokeStyle = 'rgba(255,255,255,0.8)'; g.lineWidth = 3; rr(g, -26, -26, 52, 52, 8); g.stroke(); g.restore(); }
  // the label floating in it
  if (rise > 0.8 && drain < 0.6) {
    g.save(); g.globalAlpha = Math.min(1, (rise - 0.8) * 5) * (1 - drain); g.translate(W / 2, H / 2 + Math.sin(t * 2) * 10); g.rotate(Math.sin(t * 1.3) * 0.05); { const ls = Math.min(1, (W - 40) / 540); g.scale(ls, ls); }      // (the label fits a phone held upright)
    g.fillStyle = '#0b2fa8'; rr(g, -260, -70, 520, 140, 30); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 6; rr(g, -260, -70, 520, 140, 30); g.stroke();
    text(g, 'PEPSI MAX', 0, 18, 76, '#fff', { lw: 6, stroke: '#0b1a6a' }); text(g, 'NO SUGAR. NO MERCY.', 0, 56, 22, '#9ad4ff', { weight: 700 });
    g.restore();
  }
}

// ------------------------------------------------------------------ Lewis's Portugal SIUUU
// red and green flag sweeps in from the sides, gold shield in the middle, "SIUUUUU!"
export function drawSiu(g, t, dur) {
  g.clearRect(0, 0, W, H);
  const inn = ease(t / 0.3), out = ease((t - (dur - 0.5)) / 0.5), a = inn * (1 - out);
  if (a <= 0) return;
  g.save(); g.globalAlpha = a * 0.92;
  // flag borders: green down the left, red down the right, swept in
  const gw = 260 * inn, rw = 360 * inn;
  g.fillStyle = '#046a38'; g.fillRect(0, 0, gw, H); g.fillStyle = '#da291c'; g.fillRect(W - rw, 0, rw, H);
  g.fillStyle = 'rgba(4,106,56,0.35)'; g.fillRect(0, 0, W, 60); g.fillStyle = 'rgba(218,41,28,0.35)'; g.fillRect(0, H - 60, W, 60);
  g.restore();
  // gold armillary-style emblem spinning in, behind the word
  g.save(); g.globalAlpha = a; g.translate(W / 2, H / 2 - 10); g.rotate((1 - inn) * 3);
  g.strokeStyle = '#ffcc29'; g.lineWidth = 10; g.beginPath(); g.arc(0, 0, 110, 0, 7); g.stroke();
  g.lineWidth = 6; g.beginPath(); g.ellipse(0, 0, 110, 40, 0.5, 0, 7); g.stroke(); g.beginPath(); g.ellipse(0, 0, 110, 40, -0.5, 0, 7); g.stroke();
  g.fillStyle = '#da291c'; rr(g, -40, -50, 80, 100, 16); g.fill(); g.fillStyle = '#fff'; rr(g, -28, -38, 56, 76, 10); g.fill();
  g.fillStyle = '#0b2fa8'; for (const [x, y] of [[0, -18], [-14, 0], [14, 0], [0, 18], [0, 0]]) { g.beginPath(); g.arc(x, y, 6, 0, 7); g.fill(); }
  g.restore();
  // SIUUUUU!
  const s = 1 + Math.max(0, 0.6 - t) * 1.2 + Math.sin(t * 20) * 0.02, u = 'SIU' + 'U'.repeat(Math.min(8, 2 + Math.floor(t * 6))) + '!';
  g.save(); g.globalAlpha = a; g.translate(W / 2, H / 2 + 40); g.scale(s, s);
  text(g, u, 0, 0, 120, '#ffcc29', { lw: 16, stroke: '#7a0e0e', maxW: W - 120 });
  g.restore();
  g.save(); g.globalAlpha = a; text(g, 'LEWIS IS RONALDO. YOU ARE RONALDO. EVERYONE IS RONALDO.', W / 2, H - 22, 26, '#fff', { lw: 6, maxW: W - 60 }); g.restore();
}

// ------------------------------------------------------------------ overlays for the rest of the squad
// Each is drawn over the game view (transparent where it should be), t = seconds in, dur = length.
// the room an overlay's words have on an attack scene's page: below PAUSE / CHAT / MIC, above the phone's home bar
const top = () => (globalThis.RS_ATKSCENE ? SAFE.t : 0), bottom = () => H - (globalThis.RS_ATKSCENE ? SAFE.b : 0);
const fadeIO = (t, dur, a = 0.25, b = 0.4) => Math.max(0, Math.min(1, t / a, (dur - t) / b));
function vignette(g, color, strength) {
  const gr = g.createRadialGradient(W / 2, H / 2, H * 0.25, W / 2, H / 2, W * 0.62);
  gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, color.replace('ALPHA', strength)); g.fillStyle = gr; g.fillRect(0, 0, W, H);
}
function bigWord(g, s, x, y, size, fill, stroke, rot = 0, scale = 1) { g.save(); g.translate(x, y); g.rotate(rot); g.scale(scale, scale); text(g, s, 0, 0, size, fill, { lw: Math.max(8, size / 7), stroke, maxW: W - 80 }); g.restore(); }

// Aidan: one more beer. Double vision, swaying amber haze, rising bubbles, HIC!
export function drawBeer(g, t, dur) {
  g.clearRect(0, 0, W, H); const a = fadeIO(t, dur, 0.4, 0.8);
  g.save(); g.globalAlpha = a;
  vignette(g, 'rgba(120,70,10,ALPHA)', 0.75);
  // ghost "double vision" rings drifting apart and together
  const off = Math.sin(t * 2.2) * 26;
  for (const s of [-1, 1]) { g.strokeStyle = 'rgba(255,220,140,0.25)'; g.lineWidth = 30; g.beginPath(); g.ellipse(W / 2 + s * off, H / 2, W * 0.42, H * 0.46, 0, 0, 7); g.stroke(); }
  for (let i = 0; i < 40; i++) { const bx = rnd(i) * W, by = H - ((t * (60 + rnd(i + 2) * 80) + rnd(i + 5) * H) % H), r = 3 + rnd(i + 7) * 8; g.fillStyle = 'rgba(255,230,160,0.35)'; g.beginPath(); g.arc(bx + Math.sin(t * 3 + i) * 10, by, r, 0, 7); g.fill(); }
  const hic = Math.floor(t / 1.1);
  for (let i = 0; i <= hic; i++) { const k = t - i * 1.1; if (k > 1) continue; bigWord(g, 'HIC!', 200 + (i * 331) % 620, 180 + (i * 97) % 200, 60, '#ffd400', '#5a3a10', -0.2 + (i % 3) * 0.2, 0.8 + k * 0.5); }
  text(g, 'ONE MORE. JUST THE ONE. (IT\'S NEVER JUST THE ONE)', W / 2, H - 26, 28, '#fff', { lw: 6, maxW: W - 60 });
  g.restore();
}
// Harry: his phone shoved in front of you (not the whole screen: you can still see round it), his dating app on it,
// swiping YES on every single profile with his thumb, faster and faster, then his chat: five messages, all "Seen", no replies, unmatched
const MATCHR = [
  { name: 'STACEY', age: 27, miles: 2, bio: 'No time-wasters. Gym 6 days a week \uE010', tags: ['Gym', 'Brunch', 'Ibiza'], skin: '#e8b48a', hair: '#5a3a22', top: '#e84a7a', bg: ['#ffb36b', '#ff6f91'], long: 1, ear: '#ffd400' },
  { name: 'JADE', age: 25, miles: 4, bio: '6ft only. (Harry: 5\'11 and a half)', tags: ['Tall men', 'Wine', 'Travel'], skin: '#f2c9a0', hair: '#e8c070', top: '#2e86de', bg: ['#7ee0ff', '#3a7bd5'], long: 1, ear: '#fff' },
  { name: 'KELLY', age: 29, miles: 1, bio: 'Must love dogs. Must REALLY love dogs.', tags: ['Dogs', 'Dogs', 'More dogs'], skin: '#c98a5a', hair: '#1a1210', top: '#27ae60', bg: ['#b8f0a0', '#4caf50'], long: 0, ear: '#ffd400', dog: 1 },
  { name: 'AMBER', age: 26, miles: 7, bio: 'If you know Harry, swipe left.', tags: ['Not Harry', 'Cocktails', 'Spurs'], skin: '#ffd9b8', hair: '#a0522d', top: '#8e44ad', bg: ['#d6a4ff', '#6a3093'], long: 1, ear: '#c0c0c0' },
];
function matchrFace(g, p, s) {      // a profile photo: background, her, (a dog), all inside the card
  const bg = g.createLinearGradient(0, -190, 0, 190); bg.addColorStop(0, p.bg[0]); bg.addColorStop(1, p.bg[1]); g.fillStyle = bg; g.fillRect(-128, -195, 256, 390);
  g.fillStyle = 'rgba(255,255,255,0.18)'; for (let i = 0; i < 6; i++) { g.beginPath(); g.arc(-100 + i * 45, -150 + (i % 2) * 40, 14 + (i % 3) * 6, 0, 7); g.fill(); }     // bokeh lights
  // shoulders and top
  g.fillStyle = p.top; g.beginPath(); g.moveTo(-110, 195); g.quadraticCurveTo(-100, 40, 0, 30); g.quadraticCurveTo(100, 40, 110, 195); g.fill();
  g.fillStyle = 'rgba(0,0,0,0.12)'; g.beginPath(); g.moveTo(-30, 40); g.quadraticCurveTo(0, 80, 30, 40); g.fill();
  // hair behind
  g.fillStyle = p.hair; g.beginPath(); g.ellipse(0, -70, 70, 78, 0, 0, 7); g.fill(); if (p.long) { rr(g, -72, -70, 144, 150, 40); g.fill(); }
  // neck and face
  g.fillStyle = p.skin; rr(g, -18, -10, 36, 50, 10); g.fill();
  g.fillStyle = 'rgba(0,0,0,0.13)'; g.fillRect(-18, -8, 36, 10);
  g.fillStyle = p.skin; g.beginPath(); g.ellipse(0, -60, 50, 60, 0, 0, 7); g.fill();
  g.beginPath(); g.ellipse(-50, -56, 8, 13, 0, 0, 7); g.ellipse(50, -56, 8, 13, 0, 0, 7); g.fill();       // ears
  g.fillStyle = p.ear; g.beginPath(); g.arc(-51, -40, 4, 0, 7); g.arc(51, -40, 4, 0, 7); g.fill();          // earrings
  g.fillStyle = 'rgba(255,90,90,0.22)'; g.beginPath(); g.ellipse(-27, -42, 12, 7, 0, 0, 7); g.ellipse(27, -42, 12, 7, 0, 0, 7); g.fill();       // blush
  for (const sx of [-1, 1]) {      // eyes: white, iris, pupil, shine, lashes, brow
    const ex = sx * 19, ey = -64;
    g.fillStyle = '#fff'; g.beginPath(); g.ellipse(ex, ey, 11, 7, 0, 0, 7); g.fill();
    g.fillStyle = ['#5a3a1a', '#3a7bd5', '#4a2a10', '#2e8b57'][MATCHR.indexOf(p)]; g.beginPath(); g.arc(ex, ey, 5.5, 0, 7); g.fill();
    g.fillStyle = '#111'; g.beginPath(); g.arc(ex, ey, 2.6, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(ex + 2, ey - 2, 1.5, 0, 7); g.fill();
    g.strokeStyle = '#111'; g.lineWidth = 2.5; g.beginPath(); g.ellipse(ex, ey, 11, 7, 0, Math.PI * 1.05, Math.PI * 1.95); g.stroke();
    g.strokeStyle = p.hair; g.lineWidth = 4; g.beginPath(); g.moveTo(ex - 11, ey - 15 - sx * 0); g.quadraticCurveTo(ex, ey - 21, ex + 11, ey - 15); g.stroke();
  }
  g.strokeStyle = 'rgba(0,0,0,0.3)'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(0, -58); g.lineTo(-5, -40); g.lineTo(3, -38); g.stroke();      // nose
  g.fillStyle = '#c2405a'; g.beginPath(); g.moveTo(-15, -24); g.quadraticCurveTo(0, -30, 15, -24); g.quadraticCurveTo(0, -10, -15, -24); g.fill();   // lips
  g.fillStyle = 'rgba(255,255,255,0.5)'; g.beginPath(); g.ellipse(-4, -22, 4, 1.5, 0, 0, 7); g.fill();
  // fringe on top
  g.fillStyle = p.hair; g.beginPath(); g.moveTo(-52, -70); g.quadraticCurveTo(-40, -132, 10, -124); g.quadraticCurveTo(50, -118, 54, -70); g.quadraticCurveTo(30, -100, -10, -96); g.quadraticCurveTo(-35, -94, -52, -70); g.fill();
  g.strokeStyle = 'rgba(255,255,255,0.18)'; g.lineWidth = 3; g.beginPath(); g.moveTo(-30, -112); g.quadraticCurveTo(-10, -122, 20, -116); g.stroke();
  if (p.dog) {     // and her dog, photobombing
    g.save(); g.translate(68, 120);
    g.fillStyle = '#c8954f'; g.beginPath(); g.ellipse(0, 0, 40, 34, 0, 0, 7); g.fill();
    g.fillStyle = '#8a5a2a'; g.beginPath(); g.ellipse(-34, -6, 12, 24, 0.4, 0, 7); g.ellipse(34, -6, 12, 24, -0.4, 0, 7); g.fill();
    g.fillStyle = '#f3dcb5'; g.beginPath(); g.ellipse(0, 14, 20, 15, 0, 0, 7); g.fill();
    g.fillStyle = '#111'; g.beginPath(); g.arc(-13, -6, 4.5, 0, 7); g.arc(13, -6, 4.5, 0, 7); g.fill(); g.beginPath(); g.ellipse(0, 6, 7, 5, 0, 0, 7); g.fill();
    g.fillStyle = '#e8607a'; g.beginPath(); g.ellipse(4, 26, 6, 9, 0, 0, 7); g.fill();
    g.restore();
  }
}
// which profile his thumb is on at time k, and how far through it (f, 0..1): each swipe quicker than the last
function swipeAt(k) { let i = 0, per = 0.5; while (k >= per && i < 60) { k -= per; i++; per = Math.max(0.13, per * 0.8); } return { i, f: k / per }; }
function matchrCard(g, p, yes) {
  g.save(); g.beginPath(); rr(g, -128, -195, 256, 390, 18); g.clip();
  matchrFace(g, p);
  g.fillStyle = 'rgba(255,255,255,0.85)'; for (let i = 0; i < 4; i++) { g.globalAlpha = i ? 0.45 : 1; rr(g, -118 + i * 60, -188, 54, 4, 2); g.fill(); } g.globalAlpha = 1;   // photo dots
  const sh = g.createLinearGradient(0, 40, 0, 195); sh.addColorStop(0, 'rgba(0,0,0,0)'); sh.addColorStop(1, 'rgba(0,0,0,0.85)'); g.fillStyle = sh; g.fillRect(-128, 40, 256, 155);
  text(g, `${p.name}`, -112, 104, 28, '#fff', { align: 'left' }); g.font = `900 28px ${FONT}`; const nw = g.measureText(p.name).width;
  text(g, `${p.age}`, -104 + nw, 104, 24, '#fff', { align: 'left', weight: 400 });
  g.fillStyle = '#3ddc84'; g.beginPath(); g.arc(-100 + nw + 40, 96, 5, 0, 7); g.fill();                // online now
  text(g, `${p.miles} miles away`, -112, 128, 14, '#eee', { align: 'left', weight: 700 });
  text(g, p.bio, -112, 150, 13, '#fff', { align: 'left', weight: 700, maxW: 228 });
  let cx = -112; g.font = `700 12px ${FONT}`;
  for (const t of p.tags) { const w = g.measureText(t).width + 16; g.fillStyle = 'rgba(255,255,255,0.22)'; rr(g, cx, 162, w, 22, 11); g.fill(); text(g, t, cx + w / 2, 178, 12, '#fff', { weight: 700 }); cx += w + 6; }
  if (yes > 0) {     // the YES stamp, slammed on (top left, the way a swipe right reads)
    g.save(); g.globalAlpha = Math.min(1, yes * 2); g.translate(-58, -120); g.rotate(-0.35); g.scale(1.5 - 0.5 * Math.min(1, yes * 2), 1.5 - 0.5 * Math.min(1, yes * 2));
    g.strokeStyle = '#2ed47a'; g.lineWidth = 7; rr(g, -66, -28, 132, 56, 8); g.stroke(); text(g, 'YES!', 0, 16, 42, '#2ed47a', { lw: 3 }); g.restore();
  }
  g.restore();
  g.strokeStyle = 'rgba(0,0,0,0.12)'; g.lineWidth = 1; rr(g, -128, -195, 256, 390, 18); g.stroke();
}
function matchrBtn(g, x, y, r, col, glyph, push) { g.save(); g.translate(x, y); g.scale(1 + push * 0.25, 1 + push * 0.25);
  g.fillStyle = push ? col : '#fff'; g.shadowColor = 'rgba(0,0,0,0.18)'; g.shadowBlur = 8; g.shadowOffsetY = 3; g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill(); g.shadowColor = 'rgba(0,0,0,0)';
  g.strokeStyle = col; g.lineWidth = 2; g.stroke(); text(g, glyph, 0, r * 0.38, r * 1.05, push ? '#fff' : col); g.restore(); }
export function drawDating(g, t, dur) {
  g.clearRect(0, 0, W, H); const a = fadeIO(t, dur);
  g.save(); g.globalAlpha = a;
  vignette(g, 'rgba(90,0,40,ALPHA)', 0.55);      // a pink-dark edge, but the middle and sides of the game still show
  for (let n = 0; n < 10; n++) { const hx = n % 2 ? rnd(n) * W * 0.22 + 20 : W - rnd(n) * W * 0.22 - 20, hy = H + 30 - ((t * 70 + n * 80) % (H + 60)); g.globalAlpha = a * 0.8; text(g, n % 3 ? '\uE067' : '\uE028', hx + Math.sin(t * 2 + n) * 12, hy, 26, '#ff6b8b'); }
  g.globalAlpha = a;
  // the phone: about two-thirds of the screen's height, in the middle
  const port = H > W, k = Math.min((H * (port ? 0.76 : 0.7)) / 600, (W * (port ? 0.9 : 0.44)) / 300), inn = ease(t / 0.35), out = ease((t - (dur - 0.35)) / 0.35);
  g.save(); g.translate(W / 2 + Math.sin(t * 1.7) * 6, (H - 600 * k) / 2 - 10 + (1 - inn) * H * 0.8 + out * H * 0.8); g.rotate(Math.sin(t * 1.3) * 0.025 - 0.02); g.scale(k, k); DECO = true;      // (its screen's labels: part of the picture)
  // body: frame, side buttons, glass
  g.shadowColor = 'rgba(0,0,0,0.5)'; g.shadowBlur = 30; g.shadowOffsetY = 12;
  const fr = g.createLinearGradient(-150, 0, 150, 0); fr.addColorStop(0, '#3a3a40'); fr.addColorStop(0.5, '#1a1a1e'); fr.addColorStop(1, '#3a3a40'); g.fillStyle = fr; rr(g, -150, 0, 300, 600, 44); g.fill();
  g.shadowColor = 'rgba(0,0,0,0)'; g.fillStyle = '#2a2a30'; rr(g, -154, 110, 6, 40, 3); g.fill(); rr(g, -154, 160, 6, 60, 3); g.fill(); rr(g, 148, 140, 6, 80, 3); g.fill();
  g.fillStyle = '#000'; rr(g, -142, 8, 284, 584, 38); g.fill();
  g.save(); g.beginPath(); rr(g, -136, 14, 272, 572, 34); g.clip();
  const chat = t > 3.75;
  g.fillStyle = chat ? '#fff' : '#f4f4f6'; g.fillRect(-136, 14, 272, 572);
  // status bar + dynamic island
  text(g, '21:47', -96, 40, 15, '#111', { weight: 700 });
  g.fillStyle = '#111'; for (let i = 0; i < 4; i++) g.fillRect(60 + i * 5, 36 - i * 3, 3, 4 + i * 3);
  g.strokeStyle = '#111'; g.lineWidth = 1.5; rr(g, 86, 27, 26, 13, 4); g.stroke(); g.fillStyle = '#e53935'; g.fillRect(88, 29, 4, 9); g.fillStyle = '#111'; g.fillRect(113, 31, 2, 5);   // battery: 3%
  g.fillStyle = '#000'; rr(g, -44, 22, 88, 26, 13); g.fill();
  if (!chat) {
    // header: the flame logo, the app's name, settings and messages
    const fl = g.createLinearGradient(0, 60, 0, 90); fl.addColorStop(0, '#ff7a59'); fl.addColorStop(1, '#ff2e63'); g.fillStyle = fl;
    g.beginPath(); g.moveTo(-58, 90); g.bezierCurveTo(-80, 82, -74, 62, -62, 56); g.bezierCurveTo(-62, 66, -56, 70, -54, 70); g.bezierCurveTo(-56, 60, -50, 54, -44, 52); g.bezierCurveTo(-44, 66, -32, 70, -38, 84); g.closePath(); g.fill();
    text(g, 'matchr', 8, 84, 28, '#ff2e63', { weight: 900 });
    g.fillStyle = '#b0b0b8'; g.beginPath(); g.arc(-108, 76, 9, 0, 7); g.fill(); g.beginPath(); g.arc(108, 76, 9, 0, 7); g.fill();
    // the stack: the next card behind, the current one swiped RIGHT by Harry's thumb, YES, YES, YES, quicker every time
    const { i, f } = swipeAt(Math.max(0, t - 0.35)), sw = f > 0.45 ? (f - 0.45) / 0.55 : 0;
    g.save(); g.translate(0, 300); g.scale(0.95, 0.95); matchrCard(g, MATCHR[(i + 1) % MATCHR.length], 0); g.restore();
    g.save(); g.translate(sw * sw * 380, 300 + sw * 30); g.rotate(sw * 0.45); matchrCard(g, MATCHR[i % MATCHR.length], f > 0.15 ? (f - 0.15) / 0.3 : 0); g.restore();
    // how many he's said yes to (top of the stack: going up with every swipe)
    g.save(); g.translate(0, 112); g.fillStyle = '#2ed47a'; rr(g, -62, -2, 124, 30, 15); g.fill(); text(g, `\uE028 ${i} YES`, 0, 21, 20, '#fff'); g.restore();
    // the buttons: rewind, nope, super like, like (pressed as he swipes), boost
    matchrBtn(g, -104, 528, 18, '#f5b700', '\uE006', 0); matchrBtn(g, -52, 528, 25, '#ff3b5c', '\uE04C', 0); matchrBtn(g, 0, 528, 18, '#2fa8ff', '\uE02D', 0);
    matchrBtn(g, 52, 528, 25, '#2ed47a', '\uE028', sw > 0 ? 1 - sw : 0); matchrBtn(g, 104, 528, 18, '#a259ff', '\uE063', 0);
    g.fillStyle = '#ddd'; g.fillRect(-136, 556, 272, 1); for (let j = 0; j < 4; j++) { g.fillStyle = j ? '#c0c0c8' : '#ff2e63'; g.beginPath(); g.arc(-96 + j * 64, 572, 7, 0, 7); g.fill(); }
    // the bad news drops in from the top
    const nb = Math.max(0, Math.min(1, (t - 2.2) / 0.25, (3.4 - t) / 0.25));
    if (nb > 0) { g.save(); g.translate(0, -70 + nb * 120); g.fillStyle = 'rgba(250,250,252,0.97)'; g.shadowColor = 'rgba(0,0,0,0.25)'; g.shadowBlur = 12; rr(g, -126, 0, 252, 56, 16); g.fill(); g.shadowColor = 'rgba(0,0,0,0)';
      g.fillStyle = '#ff2e63'; rr(g, -116, 12, 32, 32, 8); g.fill(); text(g, '\uE062', -100, 35, 18, '#fff');
      text(g, 'MATCHR · now', -76, 24, 11, '#888', { align: 'left', weight: 700 }); text(g, 'Jade has unmatched you \uE067', -76, 44, 14, '#111', { align: 'left', weight: 700, maxW: 196 }); g.restore(); }
  } else {
    // the chat with Chantelle: five messages from Harry, Seen, and then she's gone
    const c = t - 3.75;
    g.fillStyle = '#f7f7f9'; g.fillRect(-136, 50, 272, 64); g.fillStyle = '#ddd'; g.fillRect(-136, 114, 272, 1);
    text(g, '‹', -116, 92, 30, '#ff2e63'); g.fillStyle = '#ffd9b8'; g.beginPath(); g.arc(-74, 82, 20, 0, 7); g.fill(); g.fillStyle = '#3a2416'; g.beginPath(); g.arc(-74, 76, 20, Math.PI, 0); g.fill();
    text(g, 'Chantelle, 28', -46, 80, 17, '#111', { align: 'left' }); text(g, 'Active 2h ago', -46, 99, 12, '#888', { align: 'left', weight: 700 });
    text(g, 'You matched on 03/02', 0, 140, 11, '#aaa', { weight: 700 });
    const msgs = ['hey', 'hey \uE0A0', 'u there?', 'hellooo??', 'ok then \uE07B', 'was only being friendly'];
    msgs.forEach((m, j) => { const show = Math.max(0, Math.min(1, (c - j * 0.16) / 0.15)); if (!show) return; g.save(); g.globalAlpha = a * show;
      g.font = `700 15px ${FONT}`; const w = g.measureText(m).width + 26, y = 158 + j * 44; g.fillStyle = '#2f80ff'; rr(g, 120 - w, y, w, 34, 17); g.fill(); text(g, m, 120 - w / 2, y + 23, 15, '#fff', { weight: 700 }); g.restore(); });
    if (c > 1.0) text(g, 'Seen 21:48', 120, 158 + msgs.length * 44 + 8, 11, '#999', { align: 'right', weight: 700 });
    if (c > 1.15) { g.fillStyle = 'rgba(255,46,99,0.1)'; rr(g, -120, 470, 240, 48, 12); g.fill(); text(g, 'Chantelle has unmatched you', 0, 500, 15, '#ff2e63'); }
    g.fillStyle = '#f0f0f3'; rr(g, -120, 532, 200, 36, 18); g.fill(); text(g, 'Type a message...', -104, 556, 13, '#aaa', { align: 'left', weight: 700 });
    g.fillStyle = '#ccc'; g.beginPath(); g.arc(106, 550, 16, 0, 7); g.fill(); text(g, '\uE054', 106, 556, 16, '#fff');
  }
  g.restore();
  // glass shine
  const gl = g.createLinearGradient(-140, 0, 140, 600); gl.addColorStop(0, 'rgba(255,255,255,0.10)'); gl.addColorStop(0.35, 'rgba(255,255,255,0)'); g.fillStyle = gl; rr(g, -136, 14, 272, 572, 34); g.fill();
  // Harry's thumb, swiping
  if (!chat) { const { f } = swipeAt(Math.max(0, t - 0.35)), sw = f > 0.45 ? (f - 0.45) / 0.55 : 0, tx = -60 + sw * 200, ty = 470 - Math.sin(sw * Math.PI) * 30;
    g.save(); g.translate(tx + 60, ty + 140); g.rotate(-0.55);
    g.fillStyle = '#e9b48e'; rr(g, -34, -150, 68, 220, 34); g.fill(); g.fillStyle = 'rgba(0,0,0,0.08)'; rr(g, -34, -40, 68, 6, 3); g.fill();
    g.fillStyle = '#f6d6c4'; rr(g, -22, -142, 44, 50, 18); g.fill(); g.strokeStyle = 'rgba(160,100,80,0.5)'; g.lineWidth = 2; rr(g, -22, -142, 44, 50, 18); g.stroke(); g.restore(); }
  g.restore();
  // the caption under it
  DECO = false;
  g.font = `900 22px ${FONT}`; const cap = chat ? 'HARRY\'S DATING HISTORY: 47 MATCHES · 0 REPLIES' : 'HARRY SAYS YES TO EVERYONE', cw = Math.min(W - 40, g.measureText(cap).width + 40);
  g.fillStyle = 'rgba(30,0,15,0.7)'; rr(g, W / 2 - cw / 2, H - 46, cw, 36, 18); g.fill(); text(g, cap, W / 2, H - 20, 20, '#fff', { lw: 4, maxW: W - 60 });
  g.restore();
}
// Chloe: the diet plan clipboard slides in, junk food gets crossed off, lettuce rains down
export function drawDiet(g, t, dur) {
  g.clearRect(0, 0, W, H); const a = fadeIO(t, dur);
  g.save(); g.globalAlpha = a;
  vignette(g, 'rgba(40,120,40,ALPHA)', 0.6);
  for (let i = 0; i < 26; i++) { const lx = rnd(i) * W, ly = ((t * (120 + rnd(i + 1) * 120) + rnd(i + 2) * H) % (H + 80)) - 40; g.save(); g.translate(lx, ly); g.rotate(t * 2 + i); g.fillStyle = i % 4 ? '#6abf3a' : '#e53935'; g.beginPath(); g.ellipse(0, 0, 18, 9, 0, 0, 7); g.fill(); g.restore(); }
  const cx = W - 300 + (1 - ease(t / 0.4)) * 400;
  g.save(); g.translate(cx, 70); g.rotate(0.06);
  g.fillStyle = '#8a5a2a'; rr(g, 0, 0, 260, 380, 14); g.fill(); g.fillStyle = '#fffdf2'; rr(g, 14, 30, 232, 336, 6); g.fill();
  g.fillStyle = '#9aa0a8'; rr(g, 90, -12, 80, 34, 8); g.fill();
  text(g, "RONNIE'S NEW DIET", 130, 70, 22, '#c2185b'); text(g, 'by Chloe x', 130, 94, 16, '#555', { weight: 700 });
  const foods = ['Burgers', 'Pizza', 'Doughnuts', 'Kebabs', 'MONSTER', 'Salad \uE04A'];
  foods.forEach((f, i) => { const y = 140 + i * 40; text(g, f, 40, y, 24, i === 5 ? '#2e7d32' : '#111', { align: 'left', weight: 700 }); if (i < 5 && t > 0.4 + i * 0.25) { g.strokeStyle = '#c62828'; g.lineWidth = 5; g.beginPath(); g.moveTo(34, y - 8); g.lineTo(40 + g.measureText(f).width + 8, y - 8); g.stroke(); } });
  g.restore();
  bigWord(g, 'NO EATING!', 300, H / 2, 72, '#7cff6a', '#1b4a1b', -0.08, 1 + Math.sin(t * 6) * 0.03);
  g.restore();
}
// Oliver: you're in his viewfinder, LIVE, the views shoot up, then the FLASH
export function drawFlash(g, t, dur) {
  g.clearRect(0, 0, W, H); const a = fadeIO(t, dur, 0.15, 0.5);
  g.save(); g.globalAlpha = a;
  // viewfinder corners and grid
  g.strokeStyle = '#fff'; g.lineWidth = 6;
  for (const [x, y, sx, sy] of [[40, 40, 1, 1], [W - 40, 40, -1, 1], [40, H - 40, 1, -1], [W - 40, H - 40, -1, -1]]) { g.beginPath(); g.moveTo(x, y + sy * 60); g.lineTo(x, y); g.lineTo(x + sx * 60, y); g.stroke(); }
  g.strokeStyle = 'rgba(255,255,255,0.3)'; g.lineWidth = 2; for (const k of [1, 2]) { g.beginPath(); g.moveTo(W * k / 3, 40); g.lineTo(W * k / 3, H - 40); g.moveTo(40, H * k / 3); g.lineTo(W - 40, H * k / 3); g.stroke(); }
  g.fillStyle = Math.floor(t * 3) % 2 ? '#ff1744' : '#7a0010'; g.beginPath(); g.arc(80, 82, 12, 0, 7); g.fill(); text(g, 'LIVE', 100, 92, 28, '#fff', { align: 'left' });
  const views = Math.floor(Math.pow(10, 2 + Math.min(1, t / (dur * 0.8)) * 4.5));
  text(g, `\uE011 ${views.toLocaleString()}`, W - 80, 92, 28, '#fff', { align: 'right', lw: 5 });
  for (let i = 0; i < 16; i++) { const hx = W - 120 + Math.sin(t * 3 + i) * 30, hy = H - 60 - ((t * 160 + i * 40) % 380); text(g, ['\uE028', '\uE0A1', '\uE062', '\uE0A3'][i % 4], hx, hy, 34, '#ff4f7b'); }
  text(g, '"guys he\'s eating AGAIN"  "LMAO"  "is that a whole cake"  "RONNIE 4 PM"', W / 2, H - 60, 22, '#fff', { weight: 700, lw: 5, maxW: W - 120 });
  // the flash itself
  const f = t > 0.5 && t < 1.2 ? 1 - (t - 0.5) / 0.7 : 0;
  if (f > 0) { g.fillStyle = `rgba(255,255,255,${f})`; g.fillRect(0, 0, W, H); }
  if (t > 1.0) bigWord(g, 'GONE VIRAL!', W / 2, H / 2, 96, '#fff', '#ff1744', -0.05, 1 + Math.max(0, 1.4 - t) * 0.6);
  g.restore();
}
// Dylan: a gig in your face. Stage lights, notes, and karaoke lyrics with a bouncing ball
export function drawOasis(g, t, dur) {
  g.clearRect(0, 0, W, H); const a = fadeIO(t, dur), k = t / dur * 6.5;      // (k: the same beats as Dylan's moves, x_oasis)
  const big = (k > 3.4 && k < 4.6) || k > 5.8, port = H > W;
  g.save(); g.globalAlpha = a;
  g.fillStyle = 'rgba(10,0,30,0.45)'; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 5; i++) {     // sweeping stage lights (swinging harder on the big notes)
    const x = 100 + i * ((W - 200) / 4), ang = Math.sin(t * (big ? 3.2 : 1.5) + i) * (big ? 0.6 : 0.4);
    g.save(); g.translate(x, 0); g.rotate(ang); g.globalCompositeOperation = 'lighter';
    const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, ['rgba(255,80,80,0.5)', 'rgba(80,160,255,0.5)', 'rgba(255,220,80,0.5)', 'rgba(160,80,255,0.5)', 'rgba(80,255,160,0.5)'][i]); gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr; g.beginPath(); g.moveTo(-10, 0); g.lineTo(10, 0); g.lineTo(120, H); g.lineTo(-120, H); g.fill(); g.restore();
  }
  for (let i = 0; i < (big ? 22 : 14); i++) { const nx = (rnd(i) * W + t * 40 * (i % 2 ? 1 : -1)) % W, ny = H - ((t * (big ? 170 : 110) + i * 60) % H); text(g, i % 2 ? '\uE06E' : '\uE06E', nx, ny, 40 + (i % 3) * 10, ['#ffd400', '#7cff6a', '#ff6bd5'][i % 3], { lw: 5 }); }
  text(g, 'DYLAN — LIVE AT THE OYSTERFLEET', W / 2, top() + 32, 34, '#fff', { lw: 7, maxW: W - 80 });      // (up top, under PAUSE / CHAT / MIC; two lines on a phone held upright)
  // a little cartoon Liam in the corner, doing what Dylan's doing out there
  liam(g, port ? W * 0.17 : W * 0.1, H - 128, port ? W * 0.36 : H * 0.42, k, t);      // (down in the corner: Dylan himself, out there, is the show)
  // PASSION, all the way past the top
  { const px = W / 2 - 150, py = top() + (port ? 86 : 48), pk = Math.min(1.1, k / 5.8);
    g.fillStyle = 'rgba(0,0,0,0.55)'; rr(g, px, py, 300, 40, 12); g.fill();
    g.fillStyle = pk > 1 ? (Math.sin(t * 20) > 0 ? '#ff4f7b' : '#ffd400') : '#ff4f7b'; rr(g, px + 6, py + 6, 288 * Math.min(1, pk), 28, 9); g.fill();
    text(g, `PASSION ${Math.round(pk * 100)}%`, px + 150, py + 29, 22, '#fff', { lw: 5 }); }
  // the words, a line per move
  const LY = [[0, 'Today is gonna be the day'], [1.2, 'that you put down the pie'], [2.3, 'because maybeeee...'], [3.4, 'YOU\'RE GONNA BE THE ONE'], [4.8, 'that eats ALL of me'], [5.8, 'AND AFTER ALL... YOU\'RE MY WONDERWAAALL']];
  let li = 0; for (let i = 0; i < LY.length; i++) if (k >= LY[i][0]) li = i;
  const l0 = LY[li][0], l1 = li + 1 < LY.length ? LY[li + 1][0] : 6.5, lk = Math.min(1, (k - l0) / (l1 - l0)), line = LY[li][1];
  const by = bottom() - (port ? 152 : 120), ly = by + 56;      // (the lyrics box, with room under it for the last line)
  g.fillStyle = 'rgba(0,0,0,0.6)'; rr(g, 40, by, W - 80, 86, 20); g.fill();
  let fs = 34; g.font = `900 ${fs}px ${FONT}`; while (g.measureText(line).width > W - 140 && fs > 16) { fs -= 2; g.font = `900 ${fs}px ${FONT}`; }
  const lw = g.measureText(line).width, lx = W / 2 - lw / 2;
  text(g, line, W / 2, ly, fs, '#fff');
  g.save(); g.beginPath(); g.rect(lx, by + 10, lw * lk, 70); g.clip(); text(g, line, W / 2, ly, fs, '#ffd400'); g.restore();
  g.fillStyle = '#ff4f7b'; g.beginPath(); g.arc(lx + lw * lk, by + 12 - Math.abs(Math.sin(lk * Math.PI * 6)) * 24, 10, 0, 7); g.fill();
  // the big note (on his haunches), the point, the finish
  if (k > 3.7 && k < 4.7) bigWord(g, 'THE BIG NOTE!', W / 2, port ? H * 0.3 : Math.max(H * 0.36, top() + 150), port ? 56 : 72, '#ffd400', '#5a0a3a', Math.sin(t * 30) * 0.04, 1 + Math.sin(t * 24) * 0.05);
  if (k > 4.85 && k < 5.5) bigWord(g, 'HE\'S POINTING AT YOU', W / 2, port ? H * 0.3 : H * 0.36, port ? 40 : 54, '#fff', '#3a0a5a', -0.05, 1);
  if (k > 5.85) { const f = Math.max(0, 1 - (k - 5.85) / 0.25); if (f > 0) { g.fillStyle = `rgba(255,255,255,${f * 0.5})`; g.fillRect(0, 0, W, H); }
    for (let i = 0; i < 40; i++) { const cx = rnd(i + 50) * W, cy = ((k - 5.85) * 420 + rnd(i + 90) * H * 0.6) % H; g.fillStyle = ['#ffd400', '#ff6bd5', '#7cff6a', '#6ad5ff'][i % 4]; g.save(); g.translate(cx, cy); g.rotate(t * 6 + i); g.fillRect(-6, -3, 12, 6); g.restore(); } }
  text(g, 'YOU CAN\'T LEAVE UNTIL THE B-SIDES ARE DONE', W / 2, bottom() - 12, 20, '#ccc', { weight: 700, maxW: W - 40 });
  g.restore();
}
// Liam (Dylan doing Liam): parka, mop top, round shades; at the mic stand with his hands behind his back, then the mic
// in one hand and the tambourine in the other, down on his haunches for the big note, pointing, arms up at the end
function liam(g, x, y, h, k, t) {
  const s = h / 300, crouch = k > 3.9 && k < 4.7 ? 0.22 : 0, sway = Math.sin(t * 4.4) * (k < 2.1 ? 0.06 : 0.03), lean = k < 2.1 ? 0.25 : k > 5.8 ? -0.12 : 0.05;
  g.save(); g.translate(x, y); g.scale(s, s);
  // the stand (until he takes the mic off it)
  g.strokeStyle = '#cfd3d8'; g.lineWidth = 6; g.beginPath(); g.moveTo(70, 0); g.lineTo(70, -200); g.stroke(); g.fillStyle = '#222'; g.beginPath(); g.ellipse(70, 0, 40, 8, 0, 0, 7); g.fill();
  if (k < 2.15) { g.fillStyle = '#333'; g.beginPath(); g.ellipse(64, -204, 10, 14, -0.6, 0, 7); g.fill(); }
  g.translate(0, crouch * 140); g.rotate(sway);
  const hip = { x: 0, y: -120 }, neck = { x: lean * 120, y: -235 };
  // legs (bent right down on the big note)
  g.strokeStyle = '#1d2b5a'; g.lineCap = 'round'; g.lineWidth = 26;
  for (const sx of [-1, 1]) { g.beginPath(); g.moveTo(hip.x + sx * 14, hip.y); g.lineTo(hip.x + sx * (crouch ? 46 : 22), hip.y + (crouch ? 40 : 60)); g.lineTo(hip.x + sx * 26, -crouch * 140); g.stroke(); }
  // the parka
  g.fillStyle = '#2f3a2a'; g.beginPath(); g.moveTo(neck.x - 44, neck.y + 8); g.lineTo(neck.x + 44, neck.y + 8); g.lineTo(hip.x + 50, hip.y + 30); g.lineTo(hip.x - 50, hip.y + 30); g.closePath(); g.fill();
  g.fillStyle = '#c8b48a'; g.beginPath(); g.ellipse(neck.x, neck.y + 6, 40, 12, 0, 0, 7); g.fill();      // the fur trim
  // the arms
  const sh = (sx) => ({ x: neck.x + sx * 40, y: neck.y + 20 });
  const arm = (sx, e, hnd, col = '#2f3a2a') => { const a0 = sh(sx); g.strokeStyle = col; g.lineWidth = 20; g.beginPath(); g.moveTo(a0.x, a0.y); g.lineTo(e.x, e.y); g.lineTo(hnd.x, hnd.y); g.stroke(); g.fillStyle = '#e8b896'; g.beginPath(); g.arc(hnd.x, hnd.y, 10, 0, 7); g.fill(); };
  const shake = Math.sin(t * 28) * 8;
  if (k < 2.15) { arm(-1, { x: -50, y: -170 }, { x: -18, y: -135 }); arm(1, { x: 50, y: -170 }, { x: 18, y: -135 }); }      // hands behind his back
  else {
    const mic = { x: neck.x + 26, y: neck.y - 40 }; arm(1, { x: neck.x + 60, y: neck.y + 40 }, mic); g.fillStyle = '#222'; g.beginPath(); g.ellipse(mic.x + 6, mic.y - 6, 9, 13, -0.6, 0, 7); g.fill();
    let hnd, el;
    if (k > 5.8) { el = { x: neck.x - 80, y: neck.y - 50 }; hnd = { x: neck.x - 110, y: neck.y - 120 + shake }; }
    else if (k > 4.85 && k < 5.45) { el = { x: neck.x - 70, y: neck.y + 10 }; hnd = { x: neck.x - 150, y: neck.y + 5 }; }
    else if (k > 3.9 && k < 4.7) { el = { x: neck.x - 30, y: neck.y + 55 }; hnd = { x: neck.x + 2, y: neck.y + 30 }; }
    else if (k > 3.4) { el = { x: neck.x - 90, y: neck.y + 10 }; hnd = { x: neck.x - 150, y: neck.y - 20 + shake * 0.5 }; }
    else { el = { x: neck.x - 60, y: neck.y + 60 }; hnd = { x: neck.x - 50, y: neck.y + 100 + shake }; }
    arm(-1, el, hnd);
    if (k > 2.35 && !(k > 3.9 && k < 4.7) && !(k > 4.85 && k < 5.45)) { g.strokeStyle = '#8a1a1a'; g.lineWidth = 7; g.beginPath(); g.arc(hnd.x - 14, hnd.y, 22, 0, 7); g.stroke(); g.fillStyle = '#cfd3d8'; for (let i = 0; i < 6; i++) { const aa = i / 6 * 6.28 + t * 2; g.beginPath(); g.arc(hnd.x - 14 + Math.cos(aa) * 22, hnd.y + Math.sin(aa) * 22, 5, 0, 7); g.fill(); } }
  }
  // the head: tipped right back up into the mic, mop top, the round shades
  g.save(); g.translate(neck.x, neck.y - 32); g.rotate(k < 2.1 || k > 5.8 ? -0.35 : big3(k) ? -0.25 : 0.05);
  g.fillStyle = '#e8b896'; g.beginPath(); g.arc(0, 0, 30, 0, 7); g.fill();
  g.fillStyle = '#3a2414'; g.beginPath(); g.arc(0, -6, 33, Math.PI * 0.95, Math.PI * 2.05); g.fill(); g.fillRect(-33, -8, 12, 22); g.fillRect(21, -8, 12, 22);
  g.fillStyle = '#1a1030'; for (const sx of [-1, 1]) { g.beginPath(); g.arc(sx * 12, 2, 9, 0, 7); g.fill(); } g.strokeStyle = '#111'; g.lineWidth = 2; g.beginPath(); g.moveTo(-3, 2); g.lineTo(3, 2); g.stroke();
  g.fillStyle = '#5a1010'; g.beginPath(); g.ellipse(0, 18, 7, 4 + Math.abs(Math.sin(t * 9)) * 5, 0, 0, 7); g.fill();      // singing
  g.restore();
  g.restore();
}
const big3 = (k) => (k > 3.4 && k < 4.6) || k > 5.8;
// Ian: hooked! Water ripples, the line, and a "catch of the day" weigh-in
export function drawRod(g, t, dur) {
  g.clearRect(0, 0, W, H); const a = fadeIO(t, dur);
  g.save(); g.globalAlpha = a;
  vignette(g, 'rgba(10,60,90,ALPHA)', 0.7);
  g.fillStyle = 'rgba(30,120,160,0.45)'; g.fillRect(0, H - 120, W, 120);
  for (let i = 0; i < 6; i++) { const r = ((t * 120 + i * 60) % 360); g.strokeStyle = `rgba(255,255,255,${0.5 * (1 - r / 360)})`; g.lineWidth = 4; g.beginPath(); g.ellipse(W / 2, H - 60, r, r * 0.18, 0, 0, 7); g.stroke(); }
  g.strokeStyle = '#fff'; g.lineWidth = 3; g.beginPath(); g.moveTo(W / 2 + Math.sin(t * 8) * 20, 0); g.quadraticCurveTo(W / 2 + 60, H * 0.4, W / 2, H * 0.62); g.stroke();
  g.save(); g.translate(W / 2, H * 0.62); g.rotate(Math.sin(t * 10) * 0.2); g.strokeStyle = '#ccc'; g.lineWidth = 6; g.beginPath(); g.arc(0, 18, 18, -Math.PI, Math.PI * 0.6); g.stroke(); g.restore();
  // the weigh-in card
  const cx = 60 + (1 - ease((t - 0.3) / 0.4)) * -420;
  const port = H > W, cy = Math.max(90, top() + 14);
  g.save(); g.translate(cx, cy); g.rotate(-0.05);
  g.fillStyle = '#f5f0dc'; rr(g, 0, 0, 340, 230, 16); g.fill(); g.strokeStyle = '#5a3a1a'; g.lineWidth = 6; rr(g, 0, 0, 340, 230, 16); g.stroke();
  text(g, 'CATCH OF THE DAY', 170, 44, 28, '#1e5a7a'); text(g, 'SPECIES: RONNIE', 24, 92, 22, '#111', { align: 'left', weight: 700 });
  text(g, `WEIGHT: ${Math.round(lerp(40, 140, ease(t / 2)))} KG`, 24, 128, 22, '#111', { align: 'left', weight: 700 }); text(g, 'LOCATION: CANVEY LAKE', 24, 164, 22, '#111', { align: 'left', weight: 700 }); text(g, '(the lake is a disgrace)', 24, 196, 18, '#777', { align: 'left', weight: 700 });
  g.restore();
  bigWord(g, 'HOOKED!', port ? W / 2 : W - 260, port ? cy + 330 : Math.max(160, top() + 100), 84, '#ffd400', '#0d3a5a', 0.1, 1 + Math.sin(t * 8) * 0.04);
  g.restore();
}
// Noah: the tackle. Impact burst, grass rushing up, rugby scoreboard
export function drawTackle(g, t, dur) {
  g.clearRect(0, 0, W, H); const a = fadeIO(t, dur, 0.05, 0.5);
  g.save(); g.globalAlpha = a;
  if (t < 0.25) { g.fillStyle = `rgba(255,255,255,${1 - t / 0.25})`; g.fillRect(0, 0, W, H); }
  g.save(); g.translate(W / 2, H / 2); const s = 0.6 + ease(t / 0.3) * 0.6; g.scale(s, s); g.rotate(t * 0.4);
  g.fillStyle = '#ffd400'; g.beginPath(); for (let i = 0; i < 28; i++) { const ang = i / 28 * Math.PI * 2, r = i % 2 ? 140 : 260; g.lineTo(Math.cos(ang) * r, Math.sin(ang) * r); } g.closePath(); g.fill();
  g.fillStyle = '#e53935'; g.beginPath(); for (let i = 0; i < 28; i++) { const ang = i / 28 * Math.PI * 2 + 0.1, r = i % 2 ? 100 : 190; g.lineTo(Math.cos(ang) * r, Math.sin(ang) * r); } g.closePath(); g.fill();
  g.restore();
  bigWord(g, 'THWACK!', W / 2, H / 2 + 26, 110, '#fff', '#7a0e0e', -0.1, 1);
  { const top = H > W ? 110 : 26, bw = Math.min(460, W - 24);      // (a phone held upright: below the PAUSE button, and no wider than the screen)
    g.fillStyle = 'rgba(0,0,0,0.7)'; rr(g, W / 2 - bw / 2, top, bw, 70, 12); g.fill();
    text(g, 'NOAH 7 — 0 RONNIE', W / 2, top + 48, 40, '#fff', { maxW: bw - 24 }); }
  text(g, 'TRY! (Ronnie is the ball)', W / 2, H - 24, 28, '#ffd400', { lw: 6 });
  g.restore();
}
// Tommy: tripped. The world tips, stars spin, Tommy's grinning face pops up
export function drawTrip(g, t, dur) {
  g.clearRect(0, 0, W, H); const a = fadeIO(t, dur, 0.1, 0.6);
  g.save(); g.globalAlpha = a;
  vignette(g, 'rgba(0,0,0,ALPHA)', 0.6);
  for (let i = 0; i < 8; i++) { const ang = t * 3 + i / 8 * Math.PI * 2; sparkle(g, W / 2 + Math.cos(ang) * 260, 200 + Math.sin(ang) * 70, 22, ang); }
  bigWord(g, 'TIMBERRRR!', W / 2, 140, 90, '#ffd400', '#5a2a0a', -0.15 + Math.sin(t * 4) * 0.05, 1);
  // Tommy popping up from the corner, laughing
  const py = H - ease(t / 0.4) * 200;
  g.save(); g.translate(W - 170, py + 120);
  g.fillStyle = '#e8b896'; g.beginPath(); g.ellipse(0, 0, 90, 110, 0, 0, 7); g.fill();
  g.fillStyle = '#3a2416'; g.beginPath(); g.ellipse(0, -70, 94, 56, 0, Math.PI, 0); g.fill();
  g.lineWidth = 6; g.strokeStyle = '#111'; g.beginPath(); g.arc(-32, -6, 12, Math.PI + 0.3, -0.3); g.arc(32, -6, 12, Math.PI + 0.3, -0.3); g.stroke();
  g.fillStyle = '#5a1a1a'; g.beginPath(); g.ellipse(0, 46, 40, 20 + Math.abs(Math.sin(t * 14)) * 10, 0, 0, 7); g.fill(); g.fillStyle = '#fff'; g.fillRect(-30, 30, 60, 10);
  g.restore();
  if (t > 0.4) bubble(g, W - 520, H - 250, 'HAHAHA! Have a lie down, Ron!', { tail: 'right', w: 360 });
  text(g, 'DOWN FOR 5 SECONDS', 240, H - 30, 34, '#fff', { lw: 7 });
  g.restore();
}
// Connor: the jig. Shamrocks rain, green-white-orange bands, RIVERDANCE lights
export function drawJig(g, t, dur) {
  g.clearRect(0, 0, W, H); const a = fadeIO(t, dur);
  g.save(); g.globalAlpha = a * 0.9;
  const fw = H > W ? 34 : 70, fwh = H > W ? 10 : 20;      // (the flag down each side: narrower on a phone held upright)
  g.fillStyle = '#169b62'; g.fillRect(0, 0, fw, H); g.fillStyle = '#ffffff'; g.fillRect(fw, 0, fwh, H); g.fillStyle = '#ff883e'; g.fillRect(W - fw, 0, fw, H); g.fillStyle = '#ffffff'; g.fillRect(W - fw - fwh, 0, fwh, H);
  for (let i = 0; i < 24; i++) { const sx = rnd(i) * W, sy = ((t * (140 + rnd(i + 3) * 80) + rnd(i + 1) * H) % (H + 60)) - 30; text(g, '\uE089', sx, sy, 34 + (i % 3) * 12, '#2ecc40', { lw: 4, stroke: '#0a4a1a' }); }
  bigWord(g, 'JIG, RONNIE, JIG!', W / 2, top() + 84 + Math.abs(Math.sin(t * 11)) * -20, 80, '#ffd400', '#0a4a1a', Math.sin(t * 5.5) * 0.06, 1);
  text(g, '\uE06E THE IRISH WASHERWOMAN \uE06E  (Connor insists you know the steps)', W / 2, bottom() - 20, 26, '#fff', { lw: 6, maxW: W - 2 * (fw + fwh) - 20 });
  g.restore();
}
// Alfie: nutmegged. A spinning spiral and the ball rolling away
export function drawNutmeg(g, t, dur) {
  g.clearRect(0, 0, W, H); const a = fadeIO(t, dur, 0.1, 1.2);
  g.save(); g.globalAlpha = a * 0.55;
  g.translate(W / 2, H / 2); g.rotate(t * 6);
  for (let i = 0; i < 12; i++) { g.fillStyle = i % 2 ? 'rgba(3,70,148,0.6)' : 'rgba(255,255,255,0.4)'; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, W, i / 12 * Math.PI * 2, (i + 1) / 12 * Math.PI * 2); g.closePath(); g.fill(); }
  g.restore();
  g.save(); g.globalAlpha = a;
  bigWord(g, 'NUTMEGGED!', W / 2, H / 2, 100, '#ffd400', '#034694', Math.sin(t * 9) * 0.15, 1 + Math.sin(t * 7) * 0.05);
  text(g, '"Olé!" — Alfie (Sunday League legend, 1 tattoo short of a back piece)', W / 2, H - 26, 24, '#fff', { lw: 6, maxW: W - 80 });
  g.restore();
}
// Aidan W: the knee. A physio-style chart of his knee, the pain scale going off the top
export function drawKnee(g, t, dur) {
  g.clearRect(0, 0, W, H); const a = fadeIO(t, dur);
  g.save(); g.globalAlpha = a;
  vignette(g, 'rgba(19,34,87,ALPHA)', 0.6);
  const cx = W - 300 + (1 - ease(t / 0.4)) * 400;
  const port = H > W, ky = Math.max(60, top() + 12);
  g.save(); g.translate(cx, ky); g.rotate(-0.04);
  g.fillStyle = '#fffdf2'; rr(g, 0, 0, 270, 400, 14); g.fill();
  text(g, 'KNEE UPDATE', 135, 40, 28, '#132257'); text(g, 'by Aidan W (patient)', 135, 66, 15, '#555', { weight: 700 });
  // the pain scale
  for (let i = 0; i < 10; i++) { const y = 340 - i * 24; g.fillStyle = `hsl(${120 - i * 12},80%,50%)`; rr(g, 30, y, 40, 20, 4); g.fill(); text(g, String(i + 1), 50, y + 15, 14, '#111'); }
  const lvl = Math.min(13, 1 + t * 4), y = 360 - lvl * 24;
  g.fillStyle = '#c62828'; g.beginPath(); g.moveTo(80, y); g.lineTo(100, y - 10); g.lineTo(100, y + 10); g.fill();
  if (lvl > 10) text(g, Math.round(lvl) + '/10', 140, Math.max(y + 6, 104), 30, '#c62828');      // (under the card's title)
  const notes = ['Can\'t walk \uE04B', 'Can sit \uE04A', 'Can hold cards \uE04A', 'Can watch Spurs \uE04B (emotional)'];
  notes.forEach((n, i) => { if (t > 0.6 + i * 0.6) text(g, n, 112, 130 + i * 34, 16, '#111', { align: 'left', weight: 700 }); });
  g.restore();
  bigWord(g, 'MY KNEE!', port ? W / 2 : 290, port ? ky + 500 : H / 2, 80, '#ffffff', '#132257', -0.08, 1 + Math.sin(t * 8) * 0.04);
  g.restore();
}
export const OVERLAYS = { knee: drawKnee, beer: drawBeer, dating: drawDating, diet: drawDiet, flash: drawFlash, oasis: drawOasis, rod: drawRod, tackle: drawTackle, trip: drawTrip, jig: drawJig, nutmeg: drawNutmeg, pepsi: drawPepsi, siu: drawSiu };
