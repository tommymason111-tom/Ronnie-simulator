// THE FALLING FOOD'S SHADOW LOOKS AS IT DID (index.html #rain, menu.js foodShade; 2026-12-22). It was a live `filter` on every piece, which now and then killed WebKit's drawing on Linux; now it's a
// picture behind each one. The title's own background, everything else out of sight, one of each kind of food held still part way through its fall and its spin, with the old shadow and with the new:
// what's left between them has to be a small part of what the shadow itself changes. In every browser: a still page with only the food on it is one the old shadow lives on (a crash there is tried again).
// SHOT_DIR= the two close up, side by side (old left, new right).
import { writeFileSync } from 'node:fs';
import { launch, newPage, checker, sleep } from './lib/game.mjs';
import { OLDFOOD } from './lib/foodshade.mjs';

// (on the old menu pages, oldmenu: the new title has no falling food)
const NONE = '#rain span, #rain i.rsi > svg{filter:none!important} #rain i.rsi::before{display:none!important}', AT = [0.3, 0.62];      // (how far down they're held)

// (in the page: how different two pictures are, over the food only, and old and new side by side, 3 times the size)
const compare = async ([a, b, R, show]) => { const im = async (s) => { const i = new Image(); i.src = 'data:image/png;base64,' + s; await i.decode(); return i; }, A = await im(a), B = await im(b), k = A.width / innerWidth;
  const px = (i, r) => { const c = document.createElement('canvas'); c.width = Math.round(r.w * k); c.height = Math.round(r.h * k); const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(i, -Math.round(r.x * k), -Math.round(r.y * k)); return g.getImageData(0, 0, c.width, c.height).data; };
  let sum = 0, n = 0, worst = 0, off = 0; for (const r of R) { const p = px(A, r), q = px(B, r); for (let i = 0; i < p.length; i += 4) { const d = Math.max(Math.abs(p[i] - q[i]), Math.abs(p[i + 1] - q[i + 1]), Math.abs(p[i + 2] - q[i + 2])); sum += d; n++; if (d > worst) worst = d; if (d > 8) off++; } }
  const out = { mean: sum / n, worst, off: off / n }; if (!show) return out;
  const z = 3 / k, c = document.createElement('canvas'), W = Math.max(...R.map(r => r.w)) * 3; c.width = W * 4 + 36; c.height = Math.ceil(R.length / 2) * (W + 8); const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height);
  R.forEach((r, i) => { const x = (i % 2) * (W * 2 + 24), y = Math.floor(i / 2) * (W + 8); [A, B].forEach((m, j) => g.drawImage(m, r.x * k, r.y * k, r.w * k, r.h * k, x + j * (W + 4), y, r.w * k * z, r.h * k * z)); }); return { ...out, pic: c.toDataURL('image/png').split(',')[1] }; };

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
  const now = await take(''), none = await take(NONE), old = await take(OLDFOOD), full = await go(p.evaluate(compare, [none, old, R, 0])), d = await go(p.evaluate(compare, [old, now, R, 1]));
  console.log(`  ${tag}: the old shadow changes the picture round the food by ${full.mean.toFixed(2)} (of 255, on average); old and new differ by ${d.mean.toFixed(3)} (${(d.mean / full.mean * 100).toFixed(1)}% of that), ${(d.off * 100).toFixed(2)}% of it by more than 8, at worst ${d.worst}`);
  C.ok(full.mean > 1, `${tag}: the old shadow changes nothing (${full.mean.toFixed(2)}), so this looks at nothing`); C.ok(d.mean <= 0.12 * full.mean && d.off < 0.02, `${tag}: the new shadow isn't the old one's look (differs by ${d.mean.toFixed(2)}, ${(d.off * 100).toFixed(2)}% by more than 8, at worst ${d.worst})`);
  if (process.env.SHOT_DIR) writeFileSync(`${process.env.SHOT_DIR}/foodshade_${tag}.png`, Buffer.from(d.pic, 'base64')); await p.context().close();
}

export default async function () {
  const C = checker('foodshade');
  for (const s of [[390, 844, true], [1280, 720, false]]) for (let n = 1; n <= 3; n++) { const b = await launch(); let again = false; try { await size(b, C, s); } catch (e) { const m = String(e.message || e).slice(0, 300); again = /crashed|closed/i.test(m) && n < 3; if (again) console.log(`  ${s[0]}x${s[1]}: the page died (${m.split('\n')[0]}); again`); else C.ok(false, `${s[0]}x${s[1]}: ${m}`); } finally { await Promise.race([b.close().catch(() => {}), sleep(10000)]); } if (!again) break; }
  return C.fails;
}
