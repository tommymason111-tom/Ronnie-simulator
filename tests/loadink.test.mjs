// THE DRAWN PLACES' LOADING PICTURES (js/loadink.js, assets/ink/loading; the Oysterfleet, Lewis's house, Lidl, La Grande Portion, the cage, ROCKET LEAGUE's bowl). Upright phone first:
// - every place at both its times of day has its own picture (not blank, no two alike); the other time of day next load, the
//   same one all through a load, turned round or not;
// - it's alive: clouds drift, everyone and both dogs change frame, always whole frames, by transform and opacity only (no
//   steps(): Safari can't run it off the page's thread), on pictures no bigger than an iPhone keeps whole (2000 px a side);
// - the cage's ball goes from one of Tommy's feet to the other: it comes down to him, never through him or away from him;
// - nobody stands in anybody, everyone's on the screen, and nothing that moves crosses the pint or the bottom line;
// - every shape of screen: the words clear of each other, of the middle of an upright phone and of the bottom edge;
// - the files: every one listed in loadink.js is there, with the print it's listed under (a changed picture is never an old
//   saved one), and a load's download stays small;
// - a real load: the pint only goes up, isn't full before GO, is full at GO, and then everything's let go of.
// It being there from the first frame: loadinstant.test.mjs. PART=files|scenes|sizes|real runs one part, SIZE=844x390 one size, PLACES=cage one place.
// SHOT_DIR= pictures of each size.
import fs from 'fs'; import path from 'path'; import crypto from 'crypto'; import { crowd } from './lib/loadpics.mjs';
import vm from 'vm'; import { fileURLToPath } from 'url';
import { launch, newPage, startGame, checker, sleep } from './lib/game.mjs';

const ONLY = process.env.SIZE;      // (the last ones are browser windows: a tablet's bars, a folding phone opened, a computer's own bars)
const INK = fs.readFileSync(new URL('../js/loadink.js', import.meta.url), 'utf8'), PL = Object.fromEntries(Object.entries(vm.runInNewContext('(' + INK.match(/const PL = (\{.*?\});/)[1] + ')')).map(([p, l]) => [p, l.slice(1)])), OUTSIDE = ['day', 'dusk', 'night'], PART = process.env.PART || '', on = (p) => !PART || PART.split(',').includes(p);
if (process.env.PLACES) for (const p in PL) if (!process.env.PLACES.split(',').includes(p)) delete PL[p];
if (process.env.LOOKS) for (const p in PL) PL[p] = PL[p].filter(l => process.env.LOOKS.split(',').includes(l));
const SIZES = [[390, 844, 2, 1], [360, 640, 2, 1], [844, 390, 2, 1], [667, 375, 2, 1], [820, 1180, 2, 1], [1180, 820, 2, 1], [1133, 670, 2, 1], [744, 1050, 2, 1], [720, 780, 2, 1], [1280, 720, 1, 0], [1920, 1080, 1, 0], [1920, 950, 1, 0], [1366, 650, 1, 0], [2560, 1080, 1, 0], [2560, 970, 1, 0]];
// (__urls: the addresses made and not let go of; not the locker's pictures, js/salad/pics.js, which are got ahead in the lobby and kept on purpose)
async function open(b, o, init) {
  const p = await newPage(b, o); if (init) await p.addInitScript(init);
  await p.addInitScript(() => { const U = window.__urls = new Set(), c = URL.createObjectURL.bind(URL), r = URL.revokeObjectURL.bind(URL); URL.createObjectURL = (x) => { const u = c(x); if (!/salad\/pics/.test(new Error().stack)) U.add(u); return u; }; URL.revokeObjectURL = (u) => { U.delete(u); r(u); }; });
  await p.route(/js\/main\.js/, r => r.fulfill({ body: '', contentType: 'application/javascript' }));
  await p.goto('http://game.local/index.html', { waitUntil: 'commit', timeout: 0 });
  await p.waitForFunction(() => window.__lsShow && window.LoadArt && window.LoadInk, null, { timeout: 120000 }); await p.evaluate(() => { try { window.bootDone(); } catch (e) {} }); await p.waitForFunction(() => !document.getElementById('boot'), null, { timeout: 20000, polling: 30 }); return p;
}
const last = (p, place, mood) => p.evaluate(([place, mood]) => { const o = {}; o[place] = mood; localStorage.setItem('rs_lsmood', JSON.stringify(o)); }, [place, mood]);

async function scenes(b, C) {
  const p = await open(b, { width: 390, height: 844, mobile: true, dsf: 2 }), seen = {};
  for (const place of Object.keys(PL)) { const turns = PL[place].filter(m => m !== 'race'); await last(p, place, turns[turns.length - 1]);
    // (Lidl's with the cars is RACE A MATE's own: it comes up for that and for nothing else, so it isn't one of the ones that take turns)
    for (const mood of [...turns, turns[0], ...(turns.length < PL[place].length ? ['race'] : [])]) {
      await p.evaluate((race) => { const L = window.LoadInk; window.__only = window.__only || [L.only]; L.only = race ? () => ['race'] : window.__only[0]; }, mood === 'race');
      const r = await p.evaluate(async (place) => {
        const t0 = performance.now(); window.__lsShow(place, 'everyone'); window.__ls('place'); const ls = document.getElementById('loadscreen'), $$ = (s) => [...ls.querySelectorAll(s)], sky = getComputedStyle(ls.querySelector('.lsink')).backgroundImage, name = document.getElementById('ls-place').textContent, mood = LoadInk.mood(), sync = performance.now() - t0;
        await LoadArt.ready(); await new Promise(r => setTimeout(r, 60)); const J = LoadInk.job, im = ls.querySelector('.lspic'), c = document.createElement('canvas'); c.width = 64; c.height = 138; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0, 64, 138); const d = g.getImageData(0, 0, 64, 138).data; let s = 0, q = 0, hash = 0; for (let i = 0; i < d.length; i += 4) { const v = (d[i] + d[i + 1] + d[i + 2]) / 3; s += v; q += v * v; hash = (hash * 31 + (d[i] >> 4) * 256 + (d[i + 2] >> 4)) | 0; } const n = d.length / 4;
        const who = $$('.lsink .who'), rect = (e) => { const r = e.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom].map(Math.round); }, bar = ls.querySelector('.lsbar').getBoundingClientRect(), movers = [...who, ...$$('.lsink [data-ls="car"], .lsink [data-ls="move"]')], bad = [];
        const A = ls.querySelector('.lsink').getAnimations({ subtree: true }); for (const a of A) { const kf = a.effect.getKeyframes(), t = a.effect.getTiming(); if (/step/.test(t.easing) || kf.some(k => /step/.test(k.easing || ''))) bad.push('steps()'); if (kf.some(k => Object.keys(k).some(x => !['offset', 'computedOffset', 'easing', 'composite', 'transform', 'opacity'].includes(x)))) bad.push('moves more than transform and opacity'); if (a.playState !== 'running' && a.playState !== 'finished') bad.push(a.playState); }
        for (const i of $$('.lsact .who img, .lsink [data-ls]')) if (i.naturalWidth > 2000 || i.naturalHeight > 2000 || i.offsetWidth > 1024 || i.offsetHeight > 1024) bad.push(`a ${i.naturalWidth}x${i.naturalHeight} picture moving`);
        // whole frames only: at any moment each sheet sits exactly on one of its frames
        const an = who.map(e => e.getAnimations({ subtree: true }).filter(a => a.effect.target.tagName === 'IMG')[0]), D = J.W / J.w, P = J.parts.filter(x => x.k === 'who' || x.k === 'pet').sort((x, y) => y.d - x.d); let mid = 0; const fr = who.map(() => new Set());
        for (let t = 0; t < 9000; t += 37.3) an.forEach((a, i) => { a.currentTime = 20000 + t; const m = new DOMMatrixReadOnly(getComputedStyle(a.effect.target).transform), j = P[i].act.cells.findIndex(([x, y]) => Math.abs(-m.m41 * D - x) < 0.6 && Math.abs(-m.m42 * D - y) < 0.6); if (j < 0) mid++; else fr[i].add(j); });
        const cl = $$('.lsink [data-ls="cloud"]').map(e => e.getBoundingClientRect().left); const moved = () => $$('.lsink [data-ls="cloud"]').filter((e, i) => Math.abs(e.getBoundingClientRect().left - cl[i]) > 0.05).length; let drift = 0; for (let i = 0; i < 20 && drift < cl.length; i++) { await new Promise(r => setTimeout(r, 200)); drift = moved(); }      // (4 s at the most: GitHub's machines take a while over a first frame)
       
        // the ball: where its middle is, over Tommy's box (0 to 1 across and down it), all through one go of it
        const be = $$('.lsink [data-n="ball"]')[0], te = who.find(e => e.dataset.who === 'tommy'); let ball = null; if (be && te) { const a = be.getAnimations()[0], T = rect(te), M = a.effect.getTiming().duration; ball = []; for (let i = 0; i < 40; i++) { a.currentTime = M * (5 + i / 40); const q = be.getBoundingClientRect(); ball.push([(q.left + q.width / 2 - T[0]) / (T[2] - T[0]), (q.top + q.height / 2 - T[1]) / (T[3] - T[1])]); } }
        return { ball, mood, sync, sky, name, sd: Math.sqrt(q / n - (s / n) ** 2), hash, bad: [...new Set(bad)], mid, frames: fr.map(f => f.size), all: P.map(x => x.act.cells.length), who: who.map(e => e.dataset.who), rects: who.map(rect), feet: P.map(x => (x.x + x.foot) / D), low: movers.filter(e => e.getBoundingClientRect().bottom > bar.top + 1).length, clouds: cl.length, drift, inside: !!J.about.inside, moves: J.about.glows.length + J.about.smoke.length + J.parts.filter(x => x.k === 'move').length, kinds: [...new Set(J.parts.map(x => x.k))], cars: $$('.lsink [data-ls="car"]').length, W: J.W };
      }, place);
      const tag = `${place} ${mood}`; console.log(`  ${tag}: up in ${r.sync.toFixed(0)} ms, ${r.who.join(', ')}, ${r.clouds} clouds, ${r.cars} cars`);
      C.ok(r.mood === mood, `${tag}: it came up as ${r.mood} (they should take turns)`); C.ok(r.sd > 25, `${tag}: the picture's blank (${r.sd.toFixed(1)})`);
      if (seen[r.hash] && seen[r.hash] !== tag) C.ok(false, `${tag} is the same picture as ${seen[r.hash]}`); seen[r.hash] = tag;
      C.ok(/gradient/.test(r.sky) && r.name.length > 5, `${tag}: no sky or name at once: ${r.sky.slice(0, 40)} ${r.name}`); C.ok(!r.bad.length, `${tag}: ${r.bad.join(', ')}`);
      C.ok(r.mid === 0, `${tag}: between two frames ${r.mid} times`); C.ok(r.frames.every((n, i) => n >= r.all[i] - 1 && n > 1), `${tag}: somebody doesn't move: ${r.frames} of ${r.all}`);
      C.ok(r.drift === r.clouds && (r.inside ? !r.clouds : r.clouds >= 5), `${tag}: ${r.drift} of ${r.clouds} clouds drift`); if (r.inside) C.ok(r.moves >= 3, `${tag}: hardly anything moves but the people (${r.moves})`); C.ok(!r.low, `${tag}: ${r.low} things cross the pint`);
      const pets = r.who.filter(w => /curly|black/.test(w)).length; C.ok(pets === (place === 'garden' && !r.inside ? 2 : 0), `${tag}: ${pets} dogs`); C.ok(r.who.length - pets >= 2, `${tag}: only ${r.who}`);
      r.feet.forEach((x, i) => { const [l, t, rr, bt] = r.rects[i]; C.ok(t > 844 * 0.3 && bt < 844, `${tag}: ${r.who[i]} is off the screen (${r.rects[i]})`); for (let j = 0; j < i; j++) C.ok(Math.abs(x - r.feet[j]) > (/curly|black/.test(r.who[i] + r.who[j]) ? 26 : 30), `${tag}: ${r.who[i]} stands in ${r.who[j]}`); });
      if (place === 'cage' && OUTSIDE.includes(mood)) { const y = (r.ball || []).map(q => q[1]), x = (r.ball || []).map(q => q[0]), lo = y.filter((v, i) => v >= y[(i + 1) % 40] && v > y[(i + 39) % 40]).length; C.ok(r.ball && lo === 2 && Math.max(...y) < 0.9 && Math.max(...y) - Math.min(...y) > 0.2 && Math.min(...x) > 0.1 && Math.max(...x) < 0.95, `${tag}: Tommy isn't keeping the ball up: ${lo} touches, ${Math.min(...x).toFixed(2)}-${Math.max(...x).toFixed(2)} across him, ${Math.min(...y).toFixed(2)}-${Math.max(...y).toFixed(2)} down him`); }
      const z = await p.evaluate(async () => { LoadArt.stop(); document.getElementById('loadscreen').classList.remove('on'); for (let i = 0; i < 100 && LoadInk.leaving; i++) await new Promise(r => setTimeout(r, 50)); for (let i = 0; i < 100 && window.__urls.size; i++) await new Promise(r => setTimeout(r, 100));      // (the lobby's character model being unpacked holds a few of its own for a moment: js/lobby3d.js ahead)
        const k = document.querySelector('.lsink'); return { left: k.children.length, urls: window.__urls.size, an: document.getAnimations().filter(a => k.contains(a.effect.target)).length, ink: document.getElementById('loadscreen').classList.contains('ink'), job: !!LoadInk.job }; });
      C.ok(!z.left && !z.urls && !z.an && !z.ink && !z.job, `${tag}: not all let go of: ${JSON.stringify(z)}`);
    } }
  // got ready ahead, then shown: not fetched twice; and turned round part way through: the same time of day, the new shape
  const w = await p.evaluate(async () => { LoadInk.warm('garden', 0); await new Promise(r => setTimeout(r, 30)); const J = LoadInk.job; await J.all; const t = performance.now(); window.__lsShow('garden', 'bbq'); await LoadArt.ready(); return { same: LoadInk.job === J, ms: performance.now() - t, mood: LoadInk.mood() }; });
  C.ok(w.same, 'got ready ahead, then fetched again'); await p.setViewportSize({ width: 844, height: 390 }); await p.waitForFunction(() => LoadInk.job && LoadInk.job.shape === 'r', null, { timeout: 5000, polling: 50 }).catch(() => {});
  const t = await p.evaluate(async () => { await LoadArt.ready(); await new Promise(r => setTimeout(r, 50)); for (let i = 0; i < 100 && LoadInk.leaving; i++) await new Promise(r => setTimeout(r, 50)); const J = LoadInk.job, k = document.querySelector('.lsink'); return { n: J.n, mood: LoadInk.mood(), w: J.box[0], h: J.box[1], shape: J.shape, layers: [...k.children].map(e => e.className).join(' '), who: k.querySelectorAll('.who').length }; });
  console.log(`  got ready ahead: up in ${w.ms.toFixed(0)} ms; turned round: ${JSON.stringify(t)}`); C.ok(t.mood === w.mood && t.w === 844 && t.h === 390 && t.shape === 'r' && t.layers === 'lsrows lsblur lspic lsk' && t.who === crowd(t.n) && t.who > 2, `turned round: ${JSON.stringify(t)} (was ${w.mood}; ${crowd(t.n)} people and dogs drawn)`);
  C.ok(!p.errors.length, 'page errors: ' + [...new Set(p.errors)].slice(0, 3).join(' | ')); await p.context().close();
}

async function sizes(b, C) {
  for (const [w, h, dsf, mob] of SIZES) { if (ONLY && !ONLY.split(',').includes(w + 'x' + h)) continue; const p = await open(b, { width: w, height: h, mobile: !!mob, dsf });
    for (const place of Object.keys(PL)) {
      const r = await p.evaluate(async ([place, long]) => { window.__lsShow(place, place === 'shop' ? 'sweep' : 'everyone'); document.getElementById('ls-hint').textContent = long; document.getElementById('ls-hint').classList.add('long'); LoadArt.bar.step(0.6, 0.6, 0.1); await LoadArt.ready(); await new Promise(r => setTimeout(r, 250));
        const ls = document.getElementById('loadscreen'), R = (e) => { const g = document.createRange(); g.selectNodeContents(e); const r = (e.classList.contains('lsbar') ? e : g).getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom]; }, q = {}; for (const c of ['lst', 'lsp', 'lsbar', 'lsh']) q[c] = R(ls.querySelector('.' + c)); const solid = (img, x, y, cw, ch) => { const c = document.createElement('canvas'); c.width = Math.ceil(cw); c.height = Math.ceil(ch); const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(img, -x, -y); const d = g.getImageData(0, 0, c.width, c.height).data; let t = 1e9, bt = -1; for (let i = 3, j = 0; i < d.length; i += 4, j++) if (d[i] > 200) { const y = (j / c.width) | 0; if (y < t) t = y; bt = y; } return [t, bt]; };      // (the rows of a picture with something in them)
        const J = LoadInk.job, k = J.H / J.h, cars = [...ls.querySelectorAll('.lsink [data-ls="car"]')].map(e => { const i = e.tagName === 'IMG' ? e : e.querySelector('img'), r = i.getBoundingClientRect(); return Math.round(r.top + solid(i, 0, 0, i.naturalWidth, i.naturalHeight)[1] / k); }), P = J.parts.filter(x => x.k === 'who').sort((x, y) => y.d - x.d), els = [...ls.querySelectorAll('.lsink .who')].filter(e => !/curly|black/.test(e.dataset.who)), heads = P.map((x, i) => Math.round(els[i].getBoundingClientRect().top + solid(els[i].querySelector('img'), x.act.cells[0][0], x.act.cells[0][1], els[i].offsetWidth * k, els[i].offsetHeight * k)[0] / k));
        return { q, cars, heads, who: [...ls.querySelectorAll('.lsink .who')].map(e => { const r = e.getBoundingClientRect(); return [e.dataset.who, r.left, r.top, r.right, r.bottom]; }), px: [LoadInk.job.W, LoadInk.job.H], font: [...ls.querySelectorAll('.lst, .lsp, .lsh')].map(e => parseFloat(getComputedStyle(e).fontSize)) }; }, [place, 'The squad is sharing a bag of chips. Ronnie is not sharing.']);
      const tag = `${w}x${h} ${place}`, K = Object.entries(r.q); if (process.env.SHOT_DIR) await p.screenshot({ path: `${process.env.SHOT_DIR}/ink_${w}x${h}_${place}.png` });
      for (const [n, [l, t, rr, bt]] of K) { C.ok(l >= 0 && t >= 0 && rr <= w && bt <= h, `${tag}: .${n} off the screen (${[l, t, rr, bt].map(Math.round)})`); if (h > w) C.ok(bt <= h * 0.3 || t >= h * 0.7, `${tag}: .${n} over the middle of the screen (${Math.round(t)}-${Math.round(bt)})`); }
      for (let i = 0; i < K.length; i++) for (let j = 0; j < i; j++) { const a = K[i][1], c = K[j][1]; C.ok(a[1] >= c[3] - 1 || c[1] >= a[3] - 1 || a[0] >= c[2] || c[0] >= a[2], `${tag}: .${K[i][0]} overlaps .${K[j][0]}`); }
      C.ok(r.heads.length >= 2 && r.heads.every(t => t > 0 && t < h), `${tag}: where are the heads? ${r.heads}`); for (const c of r.cars) C.ok(r.heads.every(t => c <= t + 2), `${tag}: a car drives behind somebody (its wheels at ${c}, their heads at ${r.heads})`);
      if (mob && w > h && h < 540) C.ok(r.q.lsh[3] <= h - 20, `${tag}: the bottom line's in the home bar's place`);
      for (const [n, l, t, rr, bt0] of r.who) { const bt = bt0 - (/curly|black/.test(n) ? (bt0 - t) * 0.08 : 0); C.ok(l > -w * 0.02 && rr < w * 1.02 && t > r.q.lsp[3] && !['lsbar', 'lsh'].some(k => { const q = r.q[k], e = k === 'lsbar' ? (q[3] - q[1]) * 0.3 : 2; return l < q[2] - e && rr > q[0] + e && bt > q[1] + 1; }),      // (a dog's frame has room under its paws, and the pint's ends are round)
        `${tag}: ${n} is cut off or under the words (${[l, t, rr, bt].map(Math.round)}, the pint at ${Math.round(r.q.lsbar[1])})`); }
      C.ok(r.font[0] >= Math.min(w, h) * 0.08 && r.font[1] >= 12 && r.font[2] >= 11.5, `${tag}: small words: ${r.font}`); C.ok(r.px[0] * r.px[1] < 4.1e6, `${tag}: a ${r.px} picture`);
    }
    console.log(`  ${w}x${h}: ${Object.keys(PL).length} places looked at`); C.ok(!p.errors.length, `${w}x${h}: page errors ` + p.errors.slice(0, 2).join(' | ')); await p.context().close(); }
}

function files(C) {
  const R = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), D = path.join(R, 'assets/ink/loading'), m = fs.readFileSync(path.join(R, 'js/loadink.js'), 'utf8').match(/const PICS = (\{.*?\});/), P = JSON.parse(m[1]), md5 = (...f) => { const h = crypto.createHash('md5'); for (const x of f) h.update(fs.readFileSync(path.join(D, x))); return h.digest('hex').slice(0, 8); }; let most = 0, n = 0;
  for (const place in PL) for (const mood of place === 'pub' && PL.pub.includes('day') ? [...PL[place], 'day_joe'] : PL[place]) for (const sh of 'abcdefgsr') { const k = `${place}_${mood}_${sh}`; if (!P[k] || !fs.existsSync(path.join(D, k + '.webp')) || !fs.existsSync(path.join(D, k + '.bin'))) { C.ok(false, `${k}: no picture`); continue; } n++;
    C.ok(P[k][0] === md5(k + '.webp', k + '.bin'), `${k}: listed under an old print (run tools/loadcast/bake_load.mjs)`); const kb = (fs.statSync(path.join(D, k + '.webp')).size + fs.statSync(path.join(D, k + '.bin')).size) / 1024; most = Math.max(most, kb); C.ok(kb < (/^cage_(dusk|night)_[defgr]$/.test(k) ? 800 : 650), `${k}: ${Math.round(kb)} KB to fetch`); }
  for (const k in P) { const f = path.join(D, 'small', k + '.s.webp'), z = fs.existsSync(f) ? fs.statSync(f).size : 0; C.ok(z > 500 && z < 4600, `${k}: its small copy is ${z} bytes (run tools/loadcast/bake_load.mjs)`); C.ok(P[k][1].length > 100, `${k}: no colours`); }
  const all = fs.readdirSync(D).filter(f => f.endsWith('.webp')).map(f => f.slice(0, -5)); for (const k of all) C.ok(P[k], `${k}: a picture nobody's listed`);
  console.log(`  ${n} pictures, the biggest load ${Math.round(most)} KB`);
}

async function real(b, C) {
  const p = await newPage(b, { width: 390, height: 844, mobile: true }); await p.addInitScript(() => { window.__bar = []; window.__saw = 0; const iv = setInterval(() => { const ls = document.getElementById('loadscreen'); if (!ls || !ls.dataset.step || !window.LoadArt) return; if (ls.querySelector('.lsink .who')) window.__saw = 1; __bar.push([ls.dataset.step, LoadArt.bar.now()]); if (ls.dataset.step === 'go') clearInterval(iv); }, 8); });
  const place = (process.env.PLACES || 'garden').split(',')[0]; await startGame(p, { place, mode: { cage: 'fives', bowl: 'salad' }[place] || 'everyone' }); await sleep(2500);
  const r = await p.evaluate(() => ({ bar: window.__bar, saw: window.__saw, imgs: document.querySelectorAll('.lsink img').length, ink: document.getElementById('loadscreen').classList.contains('ink'), on: document.getElementById('loadscreen').classList.contains('on'), job: !!(LoadInk.job || LoadInk.on), scripts: !!(window.InkStreet || window.PLACES) }));
  let back = 0, prev = 0; for (const [, v] of r.bar) { back = Math.max(back, prev - v); prev = Math.max(prev, v); } const before = r.bar.filter(([s]) => s !== 'go').map(x => x[1]), go = r.bar.find(([s]) => s === 'go');
  console.log(`  a real load: ${r.bar.length} looks at the pint, up to ${Math.max(...before).toFixed(2)} before GO, ${go && go[1].toFixed(2)} at it; ${r.imgs} pictures left after`);
  C.ok(back < 0.003 && Math.max(...before) > 0.05 && Math.max(...before) < 0.999 && go && go[1] > 0.999, `the pint isn't real progress: back ${back.toFixed(3)}, before GO ${Math.max(...before)}, at GO ${go}`); C.ok(r.saw, 'the people never came up in a real load');
  C.ok(!r.imgs && !r.ink && !r.on && !r.job && !r.scripts, `not all let go of once the game's on: ${JSON.stringify({ ...r, bar: 0 })}`); C.ok(!p.errors.length, 'a real load: page errors ' + p.errors.slice(0, 3).join(' | ')); await p.context().close();
}

export default async function () {
  const C = checker('loadink'), b = await launch();
  try { if (on('files')) files(C); if (on('scenes')) await scenes(b, C); if (on('sizes')) await sizes(b, C); if (on('real')) await real(b, C); } finally { await b.close(); }
  return C.fails;
}
