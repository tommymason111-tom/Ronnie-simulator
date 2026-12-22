// THE LOADING SCENES, ALIVE AND TIDY (js/loadart.js; the owner, 2026-12-06, on the Oysterfleet's: "a random cat", "the one
// character on the right doesn't move at all, arm up in the air, then moves right at the end quickly", "random beers and
// burgers flying across the screen", "wheels should move in the cars, legs and arms... they're just gliding", "the houses
// in the distance covering the top of the Oysterfleet"). On an upright phone, every place:
// - no animals but the two dogs at Lewis's (no cat, no pigeons, no birds);
// - no food or drink but in someone's hands: with the squad's pictures still on their way nothing is held up by nobody,
//   and every pint or burger drawn is drawn on a person just drawn;
// - everyone keeps moving on the compositor, whatever the loading does (fast, slow, stalled with the page's thread held):
//   no steps() timing (Safari can't run it off the page's thread: legs froze), only transform and opacity, and their place
//   and their limbs change from one look to the next; standers breathe; car wheels turn at the car's speed;
// - the skyline behind sits behind the main building and below its roof, and the roof isn't cut off at the picture's top;
// - LOADING and the place's name sit down in the sky, a line clear of the building's roof, the sun not behind them;
// - NOBODY BLINKS OUT (the owner, 2026-12-06, on his iPhone: "the person ... keeps disappearing"): on a 2x phone, the
//   squad's pictures arriving one by one over a long slow load and the address bar coming and going, every person, car and
//   dog once there stays there (the same element, never swapped out), every sprite sheet fits an iPhone's biggest
//   picture (4096 a side: past it Safari draws nothing), the frame showing is inside its sheet, and everyone standing
//   about is on screen and seen at every look. Also in WebKit (Safari's engine) when it's installed.
import { launch, newPage, checker, sleep } from './lib/game.mjs';
import { webkit } from 'playwright';

const PLACES = ['bedroom'];      // (the four drawn places have their own: loadink.test.mjs)
const show = (p, place, mode = 'snd') => p.evaluate(async ({ place, mode }) => {
  window.__lsShow(place, mode); window.__ls('place');
  await new Promise(r => setTimeout(r, 250)); for (let i = 0; i < 40 && InkFolk.pending(); i++) await new Promise(r => setTimeout(r, 100)); await new Promise(r => setTimeout(r, 300));
  await LoadArt.ready(); await new Promise(r => setTimeout(r, 100));      // (the scene made again with everyone in: swapped in once its pictures are ready)
}, { place, mode });
const open = async (b, block) => {
  const p = await newPage(b, { width: 390, height: 844, mobile: true });
  await p.route(/js\/main\.js/, r => r.fulfill({ body: '', contentType: 'application/javascript' }));
  if (block) await p.route(/assets\/ink\/folk\//, r => r.abort());      // (the squad's sprite sheets never arrive)
  await p.goto('http://game.local/index.html', { waitUntil: 'commit', timeout: 0 });
  await p.waitForFunction(() => window.__howto && window.__lsShow && window.LoadArt && window.InkFolk, null, { timeout: 120000 });
  // (log every pint and burger drawn, and whether the last person drawn before it was really drawn)
  await p.evaluate(() => { const P = window.__howto.parts, I = window.InkFolk; window.__food = []; let last = null;
    for (const f of ['walk', 'stand']) { const o = I[f]; I[f] = function (g, who, ...a) { const r = o.call(this, g, who, ...a); last = { who, drawn: I.ready(who), g }; return r; }; }
    for (const f of ['burger', 'pint']) { const o = P[f]; P[f] = function (g, ...a) { window.__food.push({ f, on: last && last.g === g && last.drawn ? last.who : null }); return o.call(this, g, ...a); }; }
    window.__lsDogs = 0; const od = P.dog; P.dog = function (...a) { window.__lsDogs++; return od.apply(this, a); }; });
  return p;
};


// ---- nobody blinks out: one place, a fresh 2x phone, the squad's pictures arriving one by one through a long slow load
async function blink(b, C, tag) {
  const p = await newPage(b, { width: 390, height: 844, mobile: true, dsf: 2 });
  try {
    await p.route(/js\/main\.js/, r => r.fulfill({ body: '', contentType: 'application/javascript' }));
    let n = 0; await p.route(/assets\/ink\/folk\//, async r => { await sleep(400 + (n++ % 5) * 700); r.fallback(); });
    await p.goto('http://game.local/index.html', { waitUntil: 'commit', timeout: 0 });
    await p.waitForFunction(() => window.__howto && window.__lsShow && window.LoadArt && window.InkFolk, null, { timeout: 120000 });
    for (const place of PLACES) {      // (one page: each place's cast is new people, so their pictures arrive one by one again)
    await p.evaluate((place) => { window.__lsShow(place, 'everyone'); window.__ls('place'); LoadArt.bar.step(0.05, 0.1, 90); window.__seen = []; window.__bad = []; window.__ids = 0; }, place);
    const looks = (k) => p.evaluate(async (k) => {
      const bad = window.__bad, seen = window.__seen, ok = (e) => e.isConnected;
      for (let i = 0; i < k; i++) {
        await new Promise(r => setTimeout(r, 180)); await new Promise(r => requestAnimationFrame(r));
        for (const e of seen) if (!ok(e)) { bad.push(`${e.dataset.who || e.className} was taken away (made again)`); e.__gone = 1; }
        window.__seen = seen.filter(e => !e.__gone);
        for (const e of document.querySelectorAll('#loadscreen .lsact .who, #loadscreen .lsact .car, #loadscreen .lsact .pet')) {
          if (!e.__id) { e.__id = ++window.__ids; window.__seen.push(e); }
          const name = e.dataset.who || e.className;
          for (const c of e.querySelectorAll('canvas, img, .shf')) { const pw = c.tagName === 'IMG' ? c.naturalWidth : c.width || 0, ph = c.tagName === 'IMG' ? c.naturalHeight : c.height || 0; if (pw > 4096 || ph > 4096) bad.push(`${name}: a ${pw}x${ph} picture (iPhones draw nothing past 4096)`);
            const m = new DOMMatrixReadOnly(getComputedStyle(c).transform === 'none' ? undefined : getComputedStyle(c).transform), box = { width: c.parentElement.offsetWidth, height: c.parentElement.offsetHeight }, cw = parseFloat(c.style.width), ch = parseFloat(c.style.height);      // (the frame's own size, not as breathing scales it)
            if (c.parentElement.classList.contains('sh') && (-m.m41 + box.width > cw + 1 || -m.m42 + box.height > ch + 1)) bad.push(`${name}: showing a frame off the end of its sheet`); }
          if (e.classList.contains('stand')) { let a = 1, hid = false; for (let q = e; q && q.id !== 'loadscreen'; q = q.parentElement) { const cs = getComputedStyle(q); a *= +cs.opacity; if (cs.display === 'none' || cs.visibility === 'hidden') hid = true; }
            const r = e.getBoundingClientRect(); if (hid || a < 0.5 || r.right < 0 || r.left > innerWidth || r.bottom < 0 || r.top > innerHeight) bad.push(`${name} (standing about) not to be seen`); }
        }
      }
      return { bad: [...new Set(bad)], n: window.__ids, who: document.querySelectorAll('#loadscreen .lsact .who').length };
    }, k);
    await looks(20); await p.setViewportSize({ width: 390, height: 770 }); await looks(10); await p.setViewportSize({ width: 390, height: 844 });
    const r = await looks(15);
    C.ok(!r.bad.length, `${tag} ${place}: people or things blink out: ${r.bad.slice(0, 4).join('; ')}`);
    C.ok(r.who >= 1, `${tag} ${place}: nobody there after the load`);
    console.log(`  ${tag} ${place}: ${r.n} people and things, ${r.who} people, none blinking out`);
    }
  } finally { await p.context().close(); }
}

// ---- LOADING and the place's name: down from under the notch, into the sky, a line of the name clear of the roof (the
// owner, 2026-12-06), the sun or moon not behind them; phones of three sizes upright, a phone on its side, a computer
async function titles(p, C) {
  for (const [w, h] of [[390, 844], [375, 667], [430, 932], [844, 390], [1280, 720]]) {
    await p.setViewportSize({ width: w, height: h });
    for (const place of PLACES) {
      await show(p, place);
      const r = await p.evaluate(() => {
        const $ = (s) => document.querySelector('#loadscreen ' + s), card = $('.lscard'), t = $('.lst').getBoundingClientRect(), sub = $('.lsp'), q = sub.getBoundingClientRect();
        const gap = parseFloat(getComputedStyle(sub).lineHeight) || q.height;
        const was = (() => { const v = card.style.top; card.style.top = ''; const y = $('.lst').getBoundingClientRect().top; card.style.top = v; return y; })();
        const art = $('.lsart').getBoundingClientRect(), cv = $('#ls-art'), d = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data, W = cv.width;
        let row = 0; for (let y = 0; y < cv.height; y++) { let n = 0; for (let x = Math.round(W * 0.05); x < W * 0.95; x += 2) { const o = (y * W + x) * 4; if (d[o + 3] > 128 && !(d[o + 2] > d[o] + 15 && d[o] < 60)) n++; } if (n > W * 0.9 * 0.03 / 2) { row = y; break; } }
        const roof = art.top + row / cv.height * art.height, sun = $('.lssun'), sr = getComputedStyle(sun).display !== 'none' ? sun.getBoundingClientRect() : null;
        const over = sr && sr.left < q.right && sr.right > Math.min(q.left, t.left) && sr.top < q.bottom && sr.bottom > t.top;
        return { sr: sr ? [sr.left, sr.top, sr.right, sr.bottom].map(Math.round).join(',') : '', q: [q.left, t.top, q.right, q.bottom].map(Math.round).join(','), top: t.top, was, sub: q.bottom, gap, roof, over: !!over, up: innerHeight >= innerWidth, vh: innerHeight };
      });
      const tag = `${w}x${h} ${place}`;
      C.ok(r.sub + r.gap <= r.roof + 0.5, `${tag}: the place's name (bottom ${r.sub.toFixed(0)}) isn't a line (${r.gap.toFixed(0)}px) clear of the roof (${r.roof.toFixed(0)})`);
      if (r.up) C.ok(r.top > r.was + 8, `${tag}: LOADING is still up under the notch (${r.top.toFixed(0)}, was ${r.was.toFixed(0)})`);
      if (r.up) C.ok(r.sub <= r.vh * 0.3 + 0.5, `${tag}: the title's over the middle of the screen (bottom ${r.sub.toFixed(0)})`);
      C.ok(!r.over, `${tag}: the sun or moon is behind the title (${r.sr}; the name ${r.q})`);
      if (w === 390) console.log(`  ${tag}: LOADING at ${r.top.toFixed(0)} (was ${r.was.toFixed(0)}), the name's bottom ${r.sub.toFixed(0)}, the roof ${r.roof.toFixed(0)}`);
    }
  }
  await p.setViewportSize({ width: 390, height: 844 });
}

export default async function () {
  const C = checker('loadlife'), b = await launch();
  try {
    // (LOADLIFE=blink: only the blinking-out checks)
    if (process.env.LOADLIFE === 'titles') { const p = await open(b, false); await titles(p, C); return C.fails; }
    if (process.env.LOADLIFE === 'blink') { await blink(b, C, 'chromium'); return C.fails; }
    // ---- the squad's pictures never arriving: nobody drawn, so nothing held up in the air either
    { const p = await open(b, true);
      for (const place of PLACES) { await p.evaluate(() => { window.__food = []; }); await show(p, place);
        const f = await p.evaluate(() => window.__food.length); C.ok(!f, `${place}: ${f} pints/burgers drawn with nobody to hold them (the squad's pictures not in yet)`); }
      await p.close(); }
    const p = await open(b, false);
    for (const place of PLACES) {
      await p.evaluate(() => { window.__food = []; window.__lsDogs = 0; });
      await show(p, place);
      const r = await p.evaluate(async (place) => {
        const $ = (s) => document.querySelector('#loadscreen ' + s), $$ = (s) => [...document.querySelectorAll('#loadscreen ' + s)];
        const food = window.__food.slice(), pets = $$('.lsact .pet').length, birds = $$('.lsbirds').filter(e => getComputedStyle(e).display !== 'none').length;
        // (what moves people: their animations)
        const who = $$('.lsact .who'), bad = [];
        for (const e of who) for (const a of e.getAnimations({ subtree: true })) { const t = a.effect.getTiming(), kf = a.effect.getKeyframes();
          if (/steps|step-/.test(t.easing) || kf.some(k => /steps|step-/.test(k.easing || ''))) bad.push(e.dataset.who + ': steps()');
          if (kf.some(k => Object.keys(k).some(q => !['offset', 'computedOffset', 'easing', 'composite', 'transform', 'opacity'].includes(q)))) bad.push(e.dataset.who + ': not transform/opacity');
          if (a.playState !== 'running') bad.push(e.dataset.who + ': ' + a.playState); }
        // (each look: where they are and which frame of their sheet shows)
        const look = () => who.map(e => { const c = e.querySelector('canvas'), m = new DOMMatrixReadOnly(getComputedStyle(e).transform === 'none' ? undefined : getComputedStyle(e).transform), q = e.getBoundingClientRect();
          const f = [...e.querySelectorAll('canvas, .shf')].map(k => getComputedStyle(k).transform).join('|');
          return { pos: [m.m41, m.m42, m.a, m.d, q.left, q.top].map(v => v.toFixed(2)).join(','), f, who: e.dataset.who || '?' }; });
        const runs = {};
        for (const kind of ['fast', 'slow', 'stalled']) {
          const B = LoadArt.bar; B.reset();
          if (kind === 'fast') B.step(0.9, 0.99, 0.3); else if (kind === 'slow') B.step(0.05, 0.1, 90);
          const seen = [look()];
          for (let i = 0; i < 6; i++) {
            if (kind === 'stalled') { const t = performance.now(); while (performance.now() - t < 420) {} await new Promise(res => requestAnimationFrame(res)); }      // (the level build holding the page)
            else { await new Promise(res => setTimeout(res, 330 + i * 7)); await new Promise(res => requestAnimationFrame(res)); }
            seen.push(look()); }
          runs[kind] = who.map((e, j) => { let still = 0; const fr = new Set();
            for (let i = 1; i < seen.length; i++) if (seen[i][j].pos === seen[i - 1][j].pos) still++;
            for (const s of seen) fr.add(s[j].f);
            return { who: seen[0][j].who, still, frames: fr.size }; });
        }
        // (the wheels: one turn for every 2 pi r the car goes)
        const wheels = $$('.lsact .car').map(c => { const w = [...c.querySelectorAll('.wheel')], a = c.getAnimations().find(x => x.effect.getKeyframes().length >= 2), wa = w[0] && w[0].getAnimations()[0];
          if (!a || !wa) return { n: w.length };
          const k = a.effect.getKeyframes(), d = a.effect.getTiming().duration, x0 = new DOMMatrixReadOnly(k[0].transform).m41, x1 = new DOMMatrixReadOnly(k[1].transform).m41, off = k[1].offset ?? 1;
          const v = Math.abs(x1 - x0) / (d * off / 1000), r = +w[0].dataset.r, spin = 2 * Math.PI * r / v * 1000;
          return { n: w.length, ratio: wa.effect.getTiming().duration / spin, dir: Math.sign(x1 - x0), turn: Math.sign(parseFloat(/rotate\((-?[\d.]+)deg/.exec(wa.effect.getKeyframes().at(-1).transform)[1])) }; });
        // (the skyline behind the building: below its roof, behind it in the page, and the roof not cut off at the picture's top)
        const art = $('.lsart'), cv = $('#ls-art'), far = $('#ls-far'), ar = art.getBoundingClientRect(), g = cv.getContext('2d'), d = g.getImageData(0, 0, cv.width, cv.height).data, W = cv.width;
        let row = -1; for (let y = 0; y < cv.height && row < 0; y++) { let n = 0; for (let x = Math.round(W * 0.05); x < W * 0.95; x += 2) { const o = (y * W + x) * 4; if (d[o + 3] > 128 && !(d[o + 2] > d[o] + 15 && d[o] < 60)) n++; } if (n > W * 0.9 * 0.03 / 2) row = y; }
        const btop = ar.top + row / cv.height * ar.height, fr = far.getBoundingClientRect(), farOn = getComputedStyle(far).display !== 'none' && fr.height > 0;
        const order = far.compareDocumentPosition(art) & Node.DOCUMENT_POSITION_FOLLOWING, z = [far, art].map(e => getComputedStyle(e).zIndex);
        return { food, pets, dogs: window.__lsDogs, birds, bad, runs, wheels, n: who.length, row, btop, farTop: farOn ? fr.top : null, order: !!order, z };
      }, place);
      // animals
      if (place === 'garden') C.ok(r.pets === 2 && r.dogs > 0, `garden: should have Lewis's two dogs and nothing else (${r.pets} animals)`);
      else C.ok(!r.pets && !r.dogs, `${place}: animals on the loading screen (${r.pets}): only Lewis's two dogs allowed`);
      C.ok(!r.birds, `${place}: birds in the sky (${r.birds})`);
      // food only in hands
      const loose = r.food.filter(f => !f.on); C.ok(!loose.length, `${place}: ${loose.length} of ${r.food.length} pints/burgers drawn on nobody (${loose.map(f => f.f).join(',')})`);
      // everyone moving, all the time
      C.ok(r.n >= 1, `${place}: nobody in the scene`);
      C.ok(!r.bad.length, `${place}: people's animations that freeze while the level builds: ${[...new Set(r.bad)].slice(0, 4).join('; ')}`);
      for (const [kind, list] of Object.entries(r.runs)) for (const q of list) {
        C.ok(q.still === 0, `${place} (${kind} load): ${q.who} stood stock still in ${q.still} of 6 looks`);
        C.ok(q.frames >= 3, `${place} (${kind} load): ${q.who}'s arms and legs barely move (${q.frames} poses in 7 looks)`); }
      for (const w of r.wheels) { C.ok(w.n === 2, `${place}: a car with ${w.n} turning wheels`); if (w.ratio != null) { C.ok(Math.abs(w.ratio - 1) < 0.05, `${place}: wheels turning ${w.ratio.toFixed(2)}x too slow for the car's speed`); C.ok(w.dir === w.turn, `${place}: wheels turning the wrong way`); } }
      // the skyline behind
      if (place !== 'bedroom') {
        C.ok(r.row > 1, `${place}: the building's top is cut off at the top of the picture (first solid row ${r.row})`);
        C.ok(r.order && r.z.every(v => v === 'auto'), `${place}: the skyline isn't behind the picture (${r.z})`);
        C.ok(r.farTop == null || r.farTop >= r.btop - 0.5, `${place}: the skyline (top ${r.farTop && r.farTop.toFixed(0)}) rises over the building's roof (${r.btop.toFixed(0)})`);
      }
      console.log(`  ${place}: ${r.n} people moving, ${r.pets} animals, ${r.food.length} held, ${r.wheels.length} cars, roof at ${r.btop.toFixed(0)}, skyline ${r.farTop == null ? 'none' : r.farTop.toFixed(0)}`);
    }
    await titles(p, C);
    C.ok(!p.errors.length, 'page errors: ' + [...new Set(p.errors)].slice(0, 3).join(' | '));
    await blink(b, C, 'chromium');
    let wk = null; try { wk = await webkit.launch(); } catch (e) { console.log('  skip WebKit (not installed): ' + String(e.message).split('\n')[0].slice(0, 80)); }
    if (wk) try { await blink(wk, C, 'webkit'); } finally { await wk.close(); }
  } finally { await b.close(); }
  return C.fails;
}
