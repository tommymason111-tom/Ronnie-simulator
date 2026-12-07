// IMPOSTER'S SECURITY CAMERAS on an upright phone (390×844), in a dev test room in the pub:
//   - no feed shows its own camera's model: every wall camera (its lens and red light) is hidden while the feeds are
//     filmed (it sat right in front of the feed's lens: a big black disc with a red dot in the middle of every picture),
//     and no feed's middle is mostly dark; everyone still sees the cameras in the world
//   - opening the screen doesn't stall: the feeds' programs are built while the game starts, so opening builds (almost)
//     none, and the first round of pictures all comes in (read back without stopping the game to wait for
//     the graphics chip: a frame or two on a phone, longer in the software renderer)
// SHOT=file.png keeps a picture of the screen.
import { launch, newPage, sleep, checker } from './lib/game.mjs';
import { startRoomHost } from './lib/roomhost.mjs';

export default async function () {
  const C = checker('seccams'), host = await startRoomHost(), b = await launch();
  try {
    const p = await newPage(b, { width: 390, height: 844, mobile: true }), ev = (f, a) => p.evaluate(f, a);
    await p.addInitScript(() => { try { sessionStorage.setItem('rs_devmp_ok', '1'); } catch (e) {} });
    await p.goto(`http://game.local/index.html?devmp=2&relay=${encodeURIComponent(host.url)}`, { timeout: 240000 });
    await p.waitForFunction(() => { const m = window.ronnieMP; return m && m.net && m.net.players.size === 2 && [...m.net.players.values()].every(q => q.ready); }, null, { timeout: 120000 });
    await ev(() => document.getElementById('room-go').click()); await sleep(500);
    await ev(() => { document.querySelector('.scene[data-id="pub"]').click(); document.querySelector('.screen[data-s="place"] .bigbtn').click(); }); await sleep(600);
    for (let k = 0; k < 4 && !(await ev(() => { const f = document.querySelector('.flip[data-id="imposter"]'); return !f || f.classList.contains('sel'); })); k++) { await ev(() => document.querySelector('.flip[data-id="imposter"]').click()); await sleep(350); }
    await ev(() => { const n = document.querySelector('.screen.on[data-s="mode"] .bigbtn'); n && n.click(); }); await sleep(600);
    await ev(() => document.getElementById('go').click());
    await p.waitForFunction(() => { const st = document.getElementById('start'), g = window.RS && document.body.classList.contains('ready') && st && st.classList.contains('gone'); if (g) { const bt = document.querySelector('#play-flat'); if (bt && bt.offsetParent) bt.click(); } return g && !RS.player.menuLock && RS.director.imposter; }, null, { timeout: 300000, polling: 700 });
    await sleep(4000);
    // (the roles dealt, play on; then up to the security desk)
    await ev(() => RS.director.imposter.hostDeal());
    await p.waitForFunction(() => RS.director.imposter.phase === 'play', null, { timeout: 120000 });
    await ev(() => { const m = RS.director.imposter; m.teleport(7.15, -3.0); }); await sleep(1500);
    const r = await ev(async () => {
      const m = RS.director.imposter, R = RS.renderer, props = []; const w0 = performance.now(); await m.camWarm; await new Promise(r => setTimeout(r, 500)); const warm = Math.round(performance.now() - w0); RS.scene.traverse(o => { if (o.userData && o.userData.secCam) props.push(o); });
      const shown = (o) => { for (let x = o; x; x = x.parent) if (!x.visible) return false; return true; };
      // every draw from a feed's camera: was any wall camera showing?
      const feedCams = new Set(), seen = []; const r0 = R.render; R.render = function (sc, cam) { if (feedCams.has(cam)) seen.push(props.filter(shown).length); return r0.apply(this, arguments); };
      let frames = 0, live = true; const tick = () => { frames++; if (live) requestAnimationFrame(tick); }; requestAnimationFrame(tick);
      const p0 = R.info.programs.length, t0 = performance.now(); m.openCams(); const g = m.camsGame; for (const f of g.feeds) feedCams.add(f.cam); const open = Math.round(performance.now() - t0); frames = 0;
      const steps = []; for (let i = 0; i < 4; i++) { const a = performance.now(); g.update(0.1); steps.push(Math.round(performance.now() - a)); await new Promise(r => setTimeout(r, 30)); }
      for (let i = 0; i < 300 && !g.feeds.every(f => f.ready); i++) await new Promise(r => setTimeout(r, 50));
      const first = frames, built = R.info.programs.length - p0, pn = R.info.programs.slice(p0, p0 + 8).map(q => q.name + ":" + (q.cacheKey || "").slice(0, 60));
      for (let i = 0; i < 8; i++) { g.update(0.1); await new Promise(r => setTimeout(r, 40)); }
      R.render = r0;
      // the middle of each picture (the read-back, before the tint): the share of nearly black pixels
      const dark = g.feeds.map(f => { const W = f.cv.width, H = f.cv.height, buf = f.buf; let n = 0, d = 0;
        for (let y = Math.floor(H * 0.35); y < H * 0.65; y++) for (let x = Math.floor(W * 0.4); x < W * 0.6; x++) { const i = (y * W + x) * 4; n++; if (buf[i] + buf[i + 1] + buf[i + 2] < 60) d++; } return +(d / n).toFixed(2); });
      live = false; return { open, pn, warm, props: props.length, worldShown: props.filter(shown).length, seen, steps, first, built, dark, ready: g.feeds.every(f => f.ready) };
    });
    console.log(`  cameras ${r.props}, shown in the world ${r.worldShown}; feed draws ${r.seen.length} (cameras showing ${Math.max(0, ...r.seen)}); centre dark ${r.dark.join(' ')}; open ${r.open}ms, then each filming ${r.steps.join(' ')}ms, all four in ${r.first} frames, ${r.built} programs built (warm-up waited ${r.warm}ms)`);
    C.ok(r.props === 4, `${r.props} wall cameras, not 4`);
    C.ok(r.worldShown === r.props, `the wall cameras aren't shown in the world (${r.worldShown} of ${r.props})`);
    C.ok(r.seen.length >= 4 && r.seen.every(n => n === 0), `a feed was filmed with the wall cameras showing (${r.seen.join(' ')}): the lens and light sit over the picture`);
    C.ok(r.dark.every(d => d < 0.5), `a feed's middle is mostly dark (${r.dark.join(' ')})`);
    C.ok(r.ready, 'the four feeds never all came in');
    C.ok(r.built <= 6, `opening the cameras built ${r.built} programs (a stall: they're meant to be built while the game starts): ${r.pn.join(" | ")}`);
    const BUDGET = +(process.env.CAM_BUDGET || 3000);      // (ms, in the software renderer on a busy machine: it was 13 to 65 seconds before the warm-up)
    C.ok(r.open + Math.max(...r.steps) < BUDGET, `opening the cameras stalled the game: open ${r.open}ms, filming ${r.steps.join(' ')}ms (budget ${BUDGET}ms)`);
    await sleep(1500); C.ok(await ev(() => { const m = RS.director.imposter; return !!m.camsGame && m.panel.cur === m.camsGame; }), 'the cameras screen closed by itself');
    if (process.env.SHOT) await p.screenshot({ path: process.env.SHOT });
    for (const e of p.errors) C.ok(false, e);
  } finally { await b.close(); await host.close(); }
  return C.fails;
}
