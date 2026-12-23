// THE LOGO'S SHINE LOOKS AS IT DID (index.html, "THE SHINE"; 2026-12-22). It was an animated filter on the letters, which killed WebKit's drawing on Linux; now it's a brighter copy of each letter coming
// and going over it. The same page, held still, with the old one put back and with the new one, at a phone's size and a computer's: at rest the two are the same picture; through the shine they
// differ by a small part of what the shine itself changes. SHOT_DIR= the two side by side (old left, new right) at its brightest, half way and off, the whole screen and the logo close up.
// Firefox nudged each letter by up to half a pixel the moment the old filter came on (it draws a filtered letter on a layer of its own, set to whole pixels), and the new one doesn't: what that
// alone changes is measured (the old one with a filter that changes no colour) and allowed for. The new one mustn't move anything as it starts.
// The letters: the logo asks for Impact, then Arial Black, from the player's own device, and there's no file of either to load. Where the machine has one it's used; if not, Archivo Black (free; the new
// menus' own font) stands in, which is far nearer than what a bare Linux would draw.
// Not in WebKit: the old one doesn't live there (loadinstant.test.mjs PART=bisect WHICH=shine is WebKit's).
import { writeFileSync } from 'node:fs';
import { launch, newPage, checker, sleep, BROWSER } from './lib/game.mjs';
import { OLD, menusFile } from './lib/shine.mjs';

// (part of the 7 s: name, and how far from the old one it may be, as a share of the whole shine; off: no more than REST, which nobody could see)
const TIMES = [[0.5, 'off', 0], [0.846, 'just coming', 0.2], [0.855, 'half way', 0.2], [0.87, 'brightest', 0.2], [0.895, 'half gone', 0.2], [0.91, 'nearly gone', 0.2]], SHOW = ['brightest', 'half way', 'off'], REST = 0.2, START = 0.5;
const FONT = 'assets/home/fonts/archivo-black-latin-400-normal.woff2', NUDGE = '#logo.in span span{filter:brightness(1.001) saturate(1.001)!important}';

// (everything on the page held still, the shine at this part of its round, each letter in the middle of a hop of its own)
const hold = (t) => { for (const a of document.getAnimations()) { const n = a.animationName || ''; a.pause(); if (/^shine/.test(n)) a.currentTime = a.effect.getTiming().delay + 7000 * (1 + t); else if (n === 'hop') a.currentTime = 1600 * 2.2; else if (n === 'logoWobble') a.currentTime = 0; else if (n === 'logoDrop') a.currentTime = 2000; }
  return new Promise(ok => requestAnimationFrame(() => requestAnimationFrame(ok))).then(() => document.getAnimations().filter(a => /^shine/.test(a.animationName || '')).map(a => a.animationName).sort().join()); };
// (in the page: how different two pictures are, and them side by side)
const compare = async ([a, b, r, label]) => { const im = async (s) => { const i = new Image(); i.src = 'data:image/png;base64,' + s; await i.decode(); return i; }, A = await im(a), B = await im(b), k = A.width / innerWidth, w = Math.round(r.width * k), h = Math.round(r.height * k), px = (i) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(i, -Math.round(r.left * k), -Math.round(r.top * k)); return g.getImageData(0, 0, w, h).data; };
  const p = px(A), q = px(B); let sum = 0, worst = 0, off = 0; for (let i = 0; i < p.length; i += 4) { const d = Math.max(Math.abs(p[i] - q[i]), Math.abs(p[i + 1] - q[i + 1]), Math.abs(p[i + 2] - q[i + 2])); sum += d; if (d > worst) worst = d; if (d > 8) off++; }
  const out = { mean: sum / (p.length / 4), worst, off: off / (p.length / 4) }; if (!label) return out;
  const side = (sx, sy, sw, sh, z) => { const c = document.createElement('canvas'), H = 44; c.width = sw * z * 2 + 12; c.height = sh * z + H; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.fillStyle = '#111'; g.font = '700 26px Arial'; g.fillText('OLD: ' + label, 10, 31); g.fillText('NEW: ' + label, sw * z + 22, 31); g.drawImage(A, sx, sy, sw, sh, 0, H, sw * z, sh * z); g.drawImage(B, sx, sy, sw, sh, sw * z + 12, H, sw * z, sh * z); return c.toDataURL('image/png').split(',')[1]; };
  return { ...out, whole: side(0, 0, A.width, A.height, 1), close: side(Math.round(r.left * k), Math.round(r.top * k), w, h, 2) }; };

async function size(b, C, [w, h, m]) {
  const tag = `${w}x${h}`, p = await newPage(b, { width: w, height: h, mobile: m, dsf: m ? 2 : 1 }); await p.route(/js\/main\.js/, r => r.fulfill({ body: '', contentType: 'application/javascript' })); await p.goto('http://game.local/index.html', { waitUntil: 'commit', timeout: 0 });
  await p.waitForFunction(() => window.ronnieHero && !document.getElementById('boot') && document.querySelector('#logo.in.bit'), null, { timeout: 120000 }).catch(() => {}); await sleep(3500);
  // (the letters' font)
  const file = menusFile(FONT), font = await p.evaluate(async (d) => { const own = []; for (const n of ['Impact', 'Arial Black']) try { const f = new FontFace('x', `local("${n}")`); await f.load(); own.push(n); } catch (e) {} if (own.length) return own[0];
    if (!d) return ''; const f = new FontFace('Impact', `url(data:font/woff2;base64,${d})`, { weight: '900' }); await f.load(); document.fonts.add(f); await document.fonts.ready; return 'Archivo Black'; }, file ? file.toString('base64') : '');
  C.ok(font, `${tag}: no font for the logo's letters (${FONT} isn't to be had)`); console.log(`  ${tag}: the letters are in ${font}`); await sleep(500);
  C.ok(await p.evaluate(() => [...document.querySelectorAll('#logo span span')].every(e => e.dataset.c === e.textContent)), `${tag}: a letter hasn't been told which it is (data-c)`);
  // (what moves by script stops too: Ronnie as he stands, no food falling, no bubble)
  await p.evaluate(([OLD, NUDGE]) => { try { window.ronnieHero.pause(); } catch (e) {} const s = document.createElement('style'); s.textContent = '#rain, #ronnie-says, #feed-hint, .crumb, .popword { visibility: hidden !important; }'; document.head.appendChild(s); const o = document.createElement('style'); o.id = '__old'; o.media = 'not all'; o.textContent = OLD; document.head.appendChild(o); const n = document.createElement('style'); n.id = '__nudge'; n.media = 'not all'; n.textContent = NUDGE; document.head.appendChild(n); }, [OLD, NUDGE]);
  const r = await p.evaluate(() => { const q = document.getElementById('logo').getBoundingClientRect(), a = 26; return { left: Math.max(0, q.left - a), top: Math.max(0, q.top - a), width: Math.min(innerWidth, q.right + a) - Math.max(0, q.left - a), height: q.height + 2 * a }; });
  const take = async (old, t) => { await p.evaluate((old) => { document.getElementById('__old').media = old ? 'all' : 'not all'; }, old); const is = await p.evaluate(hold, t); C.ok(old ? /^shineOld/.test(is) : /^shine,/.test(is) && /shineFace,/.test(is) && /shineFace2/.test(is) && !/Old/.test(is), `${tag}: the ${old ? 'old' : 'new'} shine isn't the one on (${is.slice(0, 80)})`); return (await p.screenshot({ timeout: 60000 })).toString('base64'); };
  const rest = await take(true, 0.5), full = await p.evaluate(compare, [rest, await take(true, 0.87), r, '']); C.ok(full.mean > 2, `${tag}: the old shine changes nothing (${full.mean.toFixed(2)}), so this looks at nothing`); console.log(`  ${tag}: the old shine at its brightest changes the logo by ${full.mean.toFixed(2)} (of 255, on average)`);
  const layer = (on) => p.evaluate((on) => { document.getElementById('__nudge').media = on ? 'all' : 'not all'; }, on);
  await layer(true); const moved = await take(true, 0.5); await layer(false); const nudge = (await p.evaluate(compare, [rest, moved, r, ''])).mean; console.log(`  ${tag}: a filter that changes no colour changes the logo by ${nudge.toFixed(2)} (the old one's own nudge, which the new one hasn't)`);
  const start = await p.evaluate(compare, [await take(false, 0.5), await take(false, 0.8415), r, '']); console.log(`  ${tag}: as the new one starts, the logo changes by ${start.mean.toFixed(3)}, at worst ${start.worst}`);
  C.ok(start.mean < START, `${tag}: the logo jumps as the new shine starts (by ${start.mean.toFixed(2)}, at worst ${start.worst})`);
  for (const [t, name, may] of TIMES) { const a = await take(true, t), n = await take(false, t), d = await p.evaluate(compare, [a, n, r, SHOW.includes(name) ? `${tag}, ${name}` : '']); console.log(`  ${tag} ${name}: old and new differ by ${d.mean.toFixed(3)} on average (${(d.mean / full.mean * 100).toFixed(1)}% of the shine), ${(d.off * 100).toFixed(2)}% of the logo by more than 8, at worst ${d.worst}`);
    C.ok(may ? d.mean <= may * full.mean + nudge : d.mean <= REST, `${tag} ${name}: the new shine isn't the old one's look (differs by ${d.mean.toFixed(2)}, ${(d.off * 100).toFixed(2)}% of the logo by more than 8)`);
    if (process.env.SHOT_DIR && d.whole) for (const k of ['whole', 'close']) writeFileSync(`${process.env.SHOT_DIR}/shine_${tag}_${name.replace(' ', '_')}_${k}.png`, Buffer.from(d[k], 'base64')); }
  C.ok(!p.errors.length, `${tag}: page errors ${p.errors.slice(0, 3).join(' | ')}`); await p.context().close();
}

export default async function () {
  const C = checker('titleshine'); if (BROWSER === 'webkit') { console.log("skip titleshine: the old shine kills WebKit's Linux build (loadinstant PART=bisect WHICH=shine)"); return C.fails; }
  const b = await launch(); try { for (const s of [[390, 844, true], [1280, 720, false]]) try { await size(b, C, s); } catch (e) { C.ok(false, `${s[0]}x${s[1]}: ${String(e.message || e).slice(0, 300)}`); } } finally { await b.close().catch(() => {}); }
  return C.fails;
}
