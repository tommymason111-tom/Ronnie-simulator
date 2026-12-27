// NOBODY VANISHES FROM A LOADING SCREEN (js/loadart.js; the owner, 2026-12-07, on his iPhone, 2.31.282: "the people on
// every loading screen still disappear: they walk, then vanish"). On an upright 2x phone, every place, the 1st, 2nd and
// 3rd load on one page (the game stays on one page since 2.31.278: LoadArt.stop between loads, as MAIN MENU does), the
// squad's pictures arriving late (so the scene is made again part way through), the page's thread held now and then (the
// level being built), and three iPhones:
//   - none:  as a desktop browser behaves
//   - purge: the iPhone drops a graphics-chip canvas's picture under memory pressure (the level being built): every
//            canvas of 256x256 or more drawn without willReadFrequently is wiped, again and again
//   - limit: Safari's canvas memory is used up by the level (from just after the first scene, for the rest of the page):
//            a new 2D canvas of 64x64 or more is refused (getContext gives null; crash.js's blank stand-in)
// At every look, everyone on screen (each .who) is really drawn where they are (the frame showing has ink in it, at an
// opacity you can see), every one of their animations is running, and between looks they've moved (place or frame).
// LOADWALK=none,purge,limit picks the iPhones. BROWSER=webkit runs it in Safari's engine when that's installed.
import { launch, newPage, checker, sleep } from './lib/game.mjs';

const PLACES = (process.env.PLACES || 'pub,garden,shop,restaurant,cage,bedroom').split(',');
const SIMS = (process.env.LOADWALK || 'none,purge,limit').split(',');
const LOADS = 3;

// (installed before the page's own scripts, so crash.js wraps it the way it wraps Safari's own refusal)
function iphone() {
  const gc = HTMLCanvasElement.prototype.getContext; window.__gc0 = gc; window.__refused = 0;
  HTMLCanvasElement.prototype.getContext = function (t, o, ...a) {
    if (t === '2d' && !this.__has2d && !this.__test) {
      if (window.__full && this.width * this.height >= 64 * 64) { window.__refused++; return null; }      // (limit)
      this.__has2d = 1; this.__cpu = !!(o && o.willReadFrequently);
    }
    return gc.call(this, t, o, ...a);
  };
  window.__purge = () => { let n = 0;      // (purge: graphics-chip canvases lose their pictures)
    for (const c of document.querySelectorAll('canvas')) if (c.__has2d && !c.__cpu && c.width * c.height >= 256 * 256) { gc.call(c, '2d').clearRect(0, 0, c.width, c.height); n++; }
    return n; };
}

// what's really on screen of each person: the frame showing (a canvas or a picture), the part of it inside its clip and
// the screen, its opacity all the way up, and how much ink is in that part
function look() {
  const vw = innerWidth, vh = innerHeight, out = [];
  let A = window.__lookCv; if (!A) { A = window.__lookCv = document.createElement('canvas'); A.__test = 1; A.width = A.height = 64; }
  const g = window.__gc0.call(A, '2d', { willReadFrequently: true });
  for (const e of document.querySelectorAll('#loadscreen .lsact .who')) {
    const eo = +getComputedStyle(e).opacity, b = e.getBoundingClientRect();
    const r = { who: e.dataset.who || '?', x: Math.round(b.left), at: b.left.toFixed(1) + ',' + b.width.toFixed(1) + ',' + (e.firstElementChild ? e.firstElementChild.getBoundingClientRect().height.toFixed(1) : ''), shown: false, inView: false, anims: [], fr: '' };
    for (const a of e.getAnimations({ subtree: true })) if (a.playState !== 'running') r.anims.push(a.playState);
    // (on screen: most of them inside it, and not walking in through La Grande Portion's door, which fades them on purpose)
    const inX = Math.min(b.right, vw) - Math.max(b.left, 0), inY = Math.min(b.bottom, vh) - Math.max(b.top, 0);
    r.inView = eo > 0.5 && inX > b.width * 0.6 && inY > b.height * 0.6;
    let best = 0;
    for (const L of e.querySelectorAll('canvas, img')) {
      let op = 1; for (let q = L; q && q !== e.parentElement; q = q.parentElement) { const cs = getComputedStyle(q); op *= +cs.opacity; if (cs.visibility === 'hidden' || cs.display === 'none') op = 0; }
      if (op < 0.5) continue;
      const lb = L.getBoundingClientRect(); let cl = { left: 0, top: 0, right: vw, bottom: vh };
      for (let q = L.parentElement; q && q !== document.body; q = q.parentElement) if (getComputedStyle(q).overflow !== 'visible') { const k = q.getBoundingClientRect(); cl = { left: Math.max(cl.left, k.left), top: Math.max(cl.top, k.top), right: Math.min(cl.right, k.right), bottom: Math.min(cl.bottom, k.bottom) }; }
      const x0 = Math.max(lb.left, cl.left), y0 = Math.max(lb.top, cl.top), x1 = Math.min(lb.right, cl.right), y1 = Math.min(lb.bottom, cl.bottom);
      if (x1 - x0 < 2 || y1 - y0 < 2) continue;
      const nw = L.naturalWidth || L.width, nh = L.naturalHeight || L.height; if (!nw || !nh || (L.tagName === 'IMG' && !L.complete)) continue;
      const sx = (x0 - lb.left) * nw / lb.width, sy = (y0 - lb.top) * nh / lb.height, sw = (x1 - x0) * nw / lb.width, sh = (y1 - y0) * nh / lb.height;
      g.clearRect(0, 0, 64, 64); try { g.drawImage(L, sx, sy, sw, sh, 0, 0, 64, 64); } catch (err) { continue; }
      const d = g.getImageData(0, 0, 64, 64).data; let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 100) n++;
      if (n > best) { best = n; r.fr = `${L.tagName}${L.style.left},${L.style.top}:${Math.round(sx)},${Math.round(sy)}`;  }      // (fr: which frame: a picture's place on its sheet, or the part of a canvas)
    }
    r.ink = best; r.shown = best >= 40;      // (of 4096 samples: a person fills a good part of their frame)
    out.push(r);
  }
  return out;
}

export default async function () {
  const C = checker('loadwalk'), b = await launch();
  try {
    for (const sim of SIMS) {
      const p = await newPage(b, { width: 390, height: 844, mobile: true, dsf: 2 });
      try {
        await p.addInitScript(iphone); await p.addInitScript(`window.__look = ${look.toString()}`);
        await p.route(/js\/main\.js/, r => r.fulfill({ body: '', contentType: 'application/javascript' }));
        let n = 0; await p.route(/assets\/ink\/(folk|loading)\//, async r => { await sleep(300 + (n++ % 4) * 500); r.fallback(); });      // (the pictures arrive late: the bedroom made again, the places' people laid over their picture part way through)
        await p.goto('http://game.local/index.html', { waitUntil: 'commit', timeout: 0 });
        await p.waitForFunction(() => window.__howto && window.__lsShow && window.LoadArt && window.InkFolk, null, { timeout: 120000 });
        for (let load = 1; load <= LOADS; load++) {
          for (const place of PLACES) {
            await p.evaluate(({ place, sim }) => { window.__lsShow(place, 'everyone'); window.__ls('place'); LoadArt.bar.step(0.05, 0.1, 90); if (sim === 'limit') window.__full = true; }, { place, sim });
            const tag = `${sim} load ${load} ${place}`, seen = {}, was = new Set();
            if (load === 2) { await sleep(1500); await p.evaluate(() => { window.__ls('go'); LoadArt.stop(); document.getElementById('loadscreen').classList.remove('on'); }); continue; }      // (the 2nd: only shown)
            let bad = [], looks = 0;
            for (let i = 0; i < 11; i++) {
              // (the page's thread held, as the level's build does: the compositor carries on)
              await p.evaluate((i) => { if (i % 3 === 2) { const t = performance.now() + 350; while (performance.now() < t); } }, i);
              await sleep(220);
              const r = await p.evaluate((sim) => { if (sim === 'purge') window.__purge(); return new Promise(res => requestAnimationFrame(() => requestAnimationFrame(() => res(window.__look())))); }, sim);
              looks++;
              for (const w of r) {
                if (w.anims.length) bad.push(`${w.who}'s animation ${w.anims[0]}`);
                // (gone after being seen; or, once their picture's had time to arrive, never there at all)
                if (w.inView && !w.shown && (was.has(w.who) || i >= 7)) bad.push(`${w.who} ${was.has(w.who) ? 'vanished' : 'never drawn'} (look ${i}, x ${w.x}, ink ${w.ink})`);
                if (w.shown) was.add(w.who);
                const s = seen[w.who] || (seen[w.who] = new Set()); s.add(w.at + '|' + w.fr);
              }
              if (!r.length && i >= 7) bad.push('nobody there');      // (the drawn places' people come up once they're made, off the page's thread)
            }
            for (const [who, s] of Object.entries(seen)) if (s.size < 3) bad.push(`${who} hardly moved (${s.size} different looks of ${looks})`);
            bad = [...new Set(bad)];
            C.ok(!bad.length, `${tag}: ${bad.slice(0, 4).join('; ')}`);
            console.log(`  ${tag}: ${Object.keys(seen).length} people, ${bad.length ? 'PROBLEMS: ' + bad.slice(0, 3).join('; ') : 'everyone seen and moving'}`);
            await p.evaluate(() => { window.__ls('go'); LoadArt.stop(); document.getElementById('loadscreen').classList.remove('on'); });      // (into the game and back out: MAIN MENU's own LoadArt.stop)
          }
        }
        const ref = await p.evaluate(() => window.__refused);
        if (sim === 'limit') C.ok(ref > 0, `limit: no canvas was refused (the test isn't testing anything)`);
        console.log(`  ${sim}: ${ref} canvases refused`);
      } catch (e) { C.ok(false, `${sim}: ${e.message.slice(0, 300)}`); }
      await p.context().close();
    }
  } finally { await b.close(); }
  return C.fails;
}
