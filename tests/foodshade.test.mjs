// THE FALLING FOOD'S SHADOW LOOKS AS IT DID (index.html #rain, menu.js foodShade; 2026-12-22). It was a live `filter` on every piece; now it's a picture behind each one. One of each kind of food held
// still part way through its fall and its spin, everything else out of sight, on plain white, where a shadow shows most:
// - the shadow, everywhere round the food but the two pixels at its edge: old and new differ by a small part of what the shadow itself does there, for the worst of the ten;
// - the food itself: in the same place and the same size. Compared a little out of focus, because it can't be the same to the pixel: a browser drew a filtered piece upright and then turned that picture,
//   which softened it (Firefox and WebKit by most; within 0.1 of a pixel of the same place, measured), and one with no filter is drawn turned, so it's sharper now. All of what differed was in the food,
//   none of it in the shadow.
// It has to be able to fail: each time, the same looks at a shadow that's missing, one a quarter lighter, one 1.5 pixels out of place, and food a pixel out of place must all say no.
// In every browser (a page that crashes is tried again). SHOT_DIR= the two close up on the title's own background, side by side (old left, new right).
import { writeFileSync } from 'node:fs';
import { launch, newPage, checker, sleep } from './lib/game.mjs';
import { OLDFOOD } from './lib/foodshade.mjs';

// (on the old menu pages, oldmenu: the new title has no falling food)
const NONE = '#rain span, #rain i.rsi > svg{filter:none!important} #rain i.rsi::before{display:none!important}', AT = [0.3, 0.62];      // (how far down they're held)
const WHITE = '#start{background:#fff!important} #start::before,#start::after{display:none!important}', SHADE = 0.15, FOOD = 6;      // (the limits: a share of the shadow; and of 255, on average over the food)
const BAD = [['a shadow that is missing', NONE, 'shade'], ['a shadow a quarter lighter', '#rain i.rsi::before{opacity:.75!important}', 'shade'], ['a shadow 1.5 pixels too low', '#rain i.rsi::before{transform:translateY(1.5px)!important}', 'shade'], ['a shadow 1.5 pixels to one side', '#rain i.rsi::before{transform:translateX(1.5px)!important}', 'shade'], ['food a pixel out of place', '#rain i.rsi > svg{transform:translateX(1px)!important}', 'food']];

// (in the page, on white: the pictures with no shadow, the old one and another, and each piece's box. Where the food is: whatever isn't white with no shadow, and two pixels more all round)
const judge = async ([none, old, now, R]) => { const im = async (s) => { const i = new Image(); i.src = 'data:image/png;base64,' + s; await i.decode(); return i; }, I = [await im(none), await im(old), await im(now)], k = I[0].width / innerWidth, w = Math.round(R[0].w * k), h = w;
  const px = (i, r) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(i, -Math.round(r.x * k), -Math.round(r.y * k)); return g.getImageData(0, 0, w, h).data; };
  const s = 1.5 * k, n = Math.ceil(3 * s), G = Array.from({ length: 2 * n + 1 }, (_, i) => Math.exp(-((i - n) ** 2) / (2 * s * s))), T = G.reduce((a, b) => a + b), at = (v, m) => Math.min(m - 1, Math.max(0, v));
  const soft = (d, c) => { const a = new Float32Array(w * h), b = new Float32Array(w * h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let t = 0; for (let i = -n; i <= n; i++) t += G[i + n] * d[(y * w + at(x + i, w)) * 4 + c]; a[y * w + x] = t / T; } for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let t = 0; for (let i = -n; i <= n; i++) t += G[i + n] * a[at(y + i, h) * w + x]; b[y * w + x] = t / T; } return b; };
  const out = { shade: 0, food: 0, has: 1e9, white: true }; for (const r of R) { const [N, O, W] = I.map(i => px(i, r)), e = Math.ceil(2 * k), ink = new Uint8Array(w * h), wide = new Uint8Array(w * h); let m = 0; for (let i = 0; i < w * h; i++) if (Math.min(N[i * 4], N[i * 4 + 1], N[i * 4 + 2]) < 253) { ink[i] = 1; m++; }
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (ink[y * w + x]) for (let b = -e; b <= e; b++) for (let a = -e; a <= e; a++) if (y + b >= 0 && y + b < h && x + a >= 0 && x + a < w) wide[(y + b) * w + x + a] = 1;
    let full = 0, d = 0, area = 0; for (let i = 0; i < w * h; i++) if (!wide[i]) { area++; for (let c = 0; c < 3; c++) { full += Math.abs(N[i * 4 + c] - O[i * 4 + c]); d += Math.abs(W[i * 4 + c] - O[i * 4 + c]); } }
    let f = 0; for (let c = 0; c < 3; c++) { const a = soft(O, c), b = soft(W, c); for (let i = 0; i < w * h; i++) if (ink[i]) f += Math.abs(a[i] - b[i]); }
    if (m < 200 || area < w * h / 4) out.white = false; out.shade = Math.max(out.shade, d / full); out.has = Math.min(out.has, full / area / 3); out.food = Math.max(out.food, f / m / 3); }
  return out; };
// (in the page: old and new side by side, 3 times the size)
const pair = async ([a, b, R]) => { const im = async (s) => { const i = new Image(); i.src = 'data:image/png;base64,' + s; await i.decode(); return i; }, A = await im(a), B = await im(b), k = A.width / innerWidth;
  const z = 3 / k, c = document.createElement('canvas'), W = Math.max(...R.map(r => r.w)) * 3; c.width = W * 4 + 36; c.height = Math.ceil(R.length / 2) * (W + 8); const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height);
  R.forEach((r, i) => { const x = (i % 2) * (W * 2 + 24), y = Math.floor(i / 2) * (W + 8); [A, B].forEach((m, j) => g.drawImage(m, r.x * k, r.y * k, r.w * k, r.h * k, x + j * (W + 4), y, r.w * k * z, r.h * k * z)); }); return c.toDataURL('image/png').split(',')[1]; };

async function size(b, C, [w, h, m]) {
  const tag = `${w}x${h}`, p = await newPage(b, { width: w, height: h, mobile: m, dsf: m ? 2 : 1, oldmenu: true }); let dead; const crash = new Promise((_, no) => { dead = no; }); crash.catch(() => {}); p.on('crash', () => dead(new Error('crashed')));
  const go = (q) => Promise.race([crash, q, sleep(60000).then(() => { throw new Error('no answer: crashed'); })]);
  // (put in before anything's drawn: only the food, and nothing moving behind it)
  await p.addInitScript(() => { const m = new MutationObserver(() => { if (!document.head) return; m.disconnect(); const s = document.createElement('style'); s.textContent = '#start *, body > :not(#start) { visibility: hidden !important; } #start::before { animation: none !important; } #logo, #logo *, .playbtn, .playbtn::after { animation: none !important; } #rain { mask-image: none !important; -webkit-mask-image: none !important; } #rain span[data-t], #rain span[data-t] * { visibility: visible !important; } #rain span:not([data-t]) { display: none !important; }'; document.head.appendChild(s); }); m.observe(document, { childList: true, subtree: true }); });
  await p.route(/js\/(main|ronnieHero)\.js/, r => r.fulfill({ body: /Hero/.test(r.request().url()) ? 'export const startHero = () => null;' : '', contentType: 'application/javascript' }));      // (no game, and no 3D Ronnie)
  await go(p.goto('http://game.local/index.html', { waitUntil: 'domcontentloaded' })); await go(p.waitForFunction(() => window.__homeDrop && window.Icons && window.__homeDrop(), null, { timeout: 60000 })); await go(p.evaluate(() => { const b = document.getElementById('boot'); if (b) b.remove(); }));
  // one of each kind, across the screen, each at its own angle (its place, kind, speed and spin all come from Math.random)
  const kinds = await go(p.evaluate(async (AT) => { const real = Math.random, L = []; for (let i = 0; i < 10; i++) { Math.random = () => (i + 0.5) / 10; const s = window.__homeDrop(); Math.random = real; const a = s.getAnimations()[0]; a.pause(); a.onfinish = null; a.currentTime = a.effect.getTiming().duration * (AT[i % 2] + i * 0.012); s.remove = () => {}; s.dataset.t = i; L.push(s); }
    await new Promise(ok => setTimeout(ok, 400)); return L.map(s => { const q = s.querySelector('i.rsi'); return { kind: q ? q.dataset.rsi : '', shade: q ? getComputedStyle(q, '::before').backgroundImage.slice(0, 24) : '', live: [s, q && q.querySelector('svg')].map(e => e ? getComputedStyle(e).filter : '?').join() }; }); }, AT));
  C.ok(new Set(kinds.map(k => k.kind)).size === 10 && kinds.every(k => k.kind), `${tag}: not all ten kinds of food are there (${kinds.map(k => k.kind).join()})`); C.ok(kinds.every(k => /^url\("data:image\/svg/.test(k.shade)), `${tag}: a piece has no shadow picture (${kinds.map(k => k.shade).join(' ')})`); C.ok(kinds.every(k => k.live === 'none,none'), `${tag}: a live filter on the falling food (${kinds.map(k => k.live).join(' ')})`);
  const R = await go(p.evaluate(() => [...document.querySelectorAll('#rain span[data-t] i.rsi > svg')].map(e => { const q = e.getBoundingClientRect(), a = 84, x = Math.min(innerWidth - a, Math.max(0, q.left + q.width / 2 - a / 2)), y = q.top + q.height / 2 - a / 2; return { x, y, w: a, h: a }; })));
  const take = async (css) => { await go(p.evaluate(async (css) => { let s = document.getElementById('__food'); if (!s) { s = document.createElement('style'); s.id = '__food'; document.head.appendChild(s); } s.textContent = css; await new Promise(ok => setTimeout(ok, 250)); await new Promise(ok => requestAnimationFrame(() => requestAnimationFrame(ok))); }, css)); return (await go(p.screenshot({ timeout: 40000 }))).toString('base64'); };
  const none = await take(WHITE + NONE), old = await take(WHITE + OLDFOOD), see = async (css) => go(p.evaluate(judge, [none, old, await take(WHITE + css), R])), d = await see('');
  console.log(`  ${tag}: the shadow round the food: ${(d.shade * 100).toFixed(1)}% off the old one at the worst piece (it may be ${SHADE * 100}%); the food itself, a little out of focus: ${d.food.toFixed(2)} of 255 (it may be ${FOOD})`);
  C.ok(d.white && d.has > 0.7, `${tag}: this looks at nothing (the old shadow is ${d.has.toFixed(2)} of 255 at the faintest piece, on plain white: ${d.white})`); C.ok(d.shade <= SHADE, `${tag}: the new shadow isn't the old one's look (${(d.shade * 100).toFixed(1)}% off)`); C.ok(d.food <= FOOD, `${tag}: the food isn't where or what it was (${d.food.toFixed(2)})`);
  for (const [what, css, k] of BAD) { const x = await see(css), lim = k === 'shade' ? SHADE : FOOD; console.log(`    ${what}: ${k === 'shade' ? (x.shade * 100).toFixed(1) + '%' : x.food.toFixed(2)}, ${x[k] > lim ? 'seen' : 'NOT SEEN'}`); C.ok(x[k] > lim, `${tag}: this can't tell ${what} (${x[k].toFixed(3)})`); }
  if (process.env.SHOT_DIR) writeFileSync(`${process.env.SHOT_DIR}/foodshade_${tag}.png`, Buffer.from(await go(p.evaluate(pair, [await take(OLDFOOD), await take(''), R])), 'base64')); await p.context().close();
}

export default async function () {
  const C = checker('foodshade');
  for (const s of [[390, 844, true], [1280, 720, false]]) for (let n = 1; n <= 3; n++) { const b = await launch(); let again = false; try { await size(b, C, s); } catch (e) { const m = String(e.message || e).slice(0, 300); again = /crashed|closed/i.test(m) && n < 3; if (again) console.log(`  ${s[0]}x${s[1]}: the page died (${m.split('\n')[0]}); again`); else C.ok(false, `${s[0]}x${s[1]}: ${m}`); } finally { await Promise.race([b.close().catch(() => {}), sleep(10000)]); } if (!again) break; }
  return C.fails;
}
