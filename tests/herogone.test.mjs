// RONNIE NEVER VANISHES FROM THE HOME SCREEN (owner, 2026-12-06, an iPhone: only the inside of his mouth and the food
// were left). On an upright phone, after each of these his face is checked in the picture (skin in the middle of his box,
// not the blue behind him or a black head) and his head mesh is still whole:
//   tab frozen and back, hidden and shown, MEET THE SQUAD and back, turned on its side and back, fed, a long idle,
//   the graphics lost and given back with his face picture gone blank (what Safari does to an ImageBitmap),
//   and the graphics lost for good (he's made again from scratch).
// Any problem the game kept locally (the title screen's yellow problem badge: rs_lasterr / rs_lastkill) is read and printed.
import { launch, newPage, sleep, checker } from './lib/game.mjs';

export default async function () {
  const C = checker('herogone'), b = await launch();
  const p = await newPage(b, { width: 390, height: 844, mobile: true });
  try {
    await p.goto('http://game.local/index.html', { waitUntil: 'domcontentloaded', timeout: 180000 });
    await p.waitForFunction(() => window.ronnieHero, null, { timeout: 300000 });
    await sleep(2500);
    const ev = (f, a) => p.evaluate(f, a);
    // the share of skin-coloured pixels in the middle of his box (his face), from a real screenshot
    const skin = async () => {
      const r = await ev(() => { const m = document.documentElement.classList.contains('lob') && window.ronnieHero && window.ronnieHero.mouthScreen(); if (m) { const w = innerWidth * 0.5; return { x: m.x - w / 2, y: m.y - w * 0.62, width: w, height: w }; }      // (the new title: his box is the whole screen, so just round his face)
        const q = document.querySelector('.herobox').getBoundingClientRect(); return { x: q.left, y: q.top, width: q.width, height: q.height }; });
      const buf = await p.screenshot({ clip: r, timeout: 120000 });
      return ev(async (b64) => { const im = new Image(); im.src = 'data:image/png;base64,' + b64; await im.decode(); const c = document.createElement('canvas'); c.width = im.width; c.height = im.height;
        const g = c.getContext('2d'); g.drawImage(im, 0, 0); const x0 = Math.round(im.width * 0.3), x1 = Math.round(im.width * 0.7), y0 = Math.round(im.height * 0.15), y1 = Math.round(im.height * 0.6);
        const d = g.getImageData(x0, y0, x1 - x0, y1 - y0).data; let n = 0; for (let i = 0; i < d.length; i += 4) if (d[i] > 90 && d[i] > d[i + 2] + 30) n++; return n / (d.length / 4); }, buf.toString('base64'));
    };
    const mesh = () => ev(() => { const h = window.ronnieHero; let hd = null; if (h && h._debug && h._debug.world) h._debug.world.traverse(o => { if (!hd && o.isSkinnedMesh) hd = o; }); if (!hd) return 'no hero';
      if (!h.canvas.isConnected) return 'his canvas is off the page'; const P = hd.geometry.attributes.position;
      if (!hd.visible || !P || !P.count || !P.array.length) return 'head mesh empty or hidden'; return ''; });
    const check = async (what) => {
      const f = await skin(), m = await mesh();
      C.ok(f > 0.3, `${what}: his face isn't drawn (${(f * 100).toFixed(0)}% skin in the middle of his box)`);
      C.ok(!m, `${what}: ${m}`);
    };
    await check('at the start');
    const cdp = await p.context().newCDPSession(p);
    await cdp.send('Page.setWebLifecycleState', { state: 'frozen' }); await sleep(800); await cdp.send('Page.setWebLifecycleState', { state: 'active' }); await sleep(1200);
    await check('tab frozen and back');
    const vis = (h) => ev((h) => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => h }); Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => h ? 'hidden' : 'visible' }); document.dispatchEvent(new Event('visibilitychange')); }, h);
    await vis(true); await sleep(1200); await vis(false); await sleep(1200);
    await check('hidden and shown');
    await ev(() => document.querySelector('#start [data-go="squad"]').click()); await sleep(1200);
    await ev(() => { const x = document.querySelector('#start .screen.on [data-back], #start .screen.on .back'); x && x.click(); window.__menuShow('title'); }); await sleep(1500);
    await check('MEET THE SQUAD and back');
    await p.setViewportSize({ width: 844, height: 390 }); await sleep(1200); await p.setViewportSize({ width: 390, height: 844 }); await sleep(1500);
    await check('on its side and back');
    // fed: drag a piece of food to his mouth
    { await ev(() => { const r = document.getElementById('rain'); if (r) { r.style.display = 'none'; r.innerHTML = ''; } });
      let f = null; for (let k = 0; k < 40 && !f; k++) { f = (await ev(() => window.ronnieHero.trayScreen())).find(x => x.free && x.type !== 'broccoli'); if (!f) await sleep(250); }
      const m = await ev(() => window.ronnieHero.mouthScreen());
      if (f) { await p.mouse.move(f.x, f.y); await p.mouse.down(); for (let i = 1; i <= 10; i++) { await p.mouse.move(f.x + (m.x - f.x) * i / 10, f.y + (m.y - f.y) * i / 10); await sleep(30); } await p.mouse.up(); }
      await p.waitForFunction(() => !window.ronnieHero.busy, null, { timeout: 15000 }).catch(() => {}); await sleep(800);
      C.ok(!!f, 'no food to feed him'); await check('fed'); }
    // the graphics lost; while they're away Safari empties his ImageBitmap face picture; then they come back
    await ev(() => { const gl = window.ronnieHero.canvas.getContext('webgl2') || window.ronnieHero.canvas.getContext('webgl'); window.__lc = gl.getExtension('WEBGL_lose_context'); window.__lc.loseContext(); });
    await sleep(600);
    await ev(() => { let hd = null; window.ronnieHero._debug.world.traverse(o => { if (!hd && o.isSkinnedMesh) hd = o; }); const t = hd.material.map; if (t.image && t.image.close) t.image.close(); window.__lc.restoreContext(); });
    await sleep(2500);
    await check('graphics lost and back, face picture emptied');
    // the graphics lost for good: he's made again
    await ev(() => { window.__oldHero = window.ronnieHero.canvas; });
    await ev(() => { const gl = window.ronnieHero.canvas.getContext('webgl2') || window.ronnieHero.canvas.getContext('webgl'); gl.getExtension('WEBGL_lose_context').loseContext(); });
    await p.waitForFunction(() => window.ronnieHero && window.ronnieHero.canvas !== window.__oldHero, null, { timeout: 180000 }).catch(() => {});
    await sleep(2500);
    C.ok(await ev(() => window.ronnieHero && window.ronnieHero.canvas !== window.__oldHero && document.querySelectorAll('.herobox canvas[data-hero]').length === 1), 'graphics lost for good: he was never made again (or two of him)');
    await check('graphics lost for good');
    // a long idle (he dozes off)
    await sleep(40000);
    await check('a long idle');
    // what the problem badge would say (kept on this device: no key needed)
    const probs = await ev(() => ({ err: localStorage.getItem('rs_lasterr'), kill: localStorage.getItem('rs_lastkill'), badge: (document.querySelector('#last-close .lc-more') || {}).textContent || '' }));
    if (probs.err || probs.kill || probs.badge) console.log('  herogone: problems kept on this device:', JSON.stringify(probs).slice(0, 600));
    C.ok(!probs.err || /"k":"context"/.test(probs.err), `an error was kept for the problem badge: ${String(probs.err).slice(0, 200)}`);      // (the graphics lost: this test's own doing, and what an iPhone's badge said)
    C.ok(!p.errors.length, `page errors: ${p.errors.slice(0, 3).join(' | ')}`);
  } finally { await b.close(); }
  return C.fails;
}
