// PROP HUNT'S EXTRAS on an upright phone (one real game, one light player from lib/bots.mjs listening as a guest would):
//  - the seekers wait out the hide at the PRACTICE RANGE (under the map, closed in: the hiders are nowhere near it), its
//    clock top right, PAUSE / CHAT / VOICE on show, a target shot scores; at GO they're back at the start
//  - SWAP is instant (no reel); JUMP, LOCK in the air and stay up there (the lock carries the height to everyone), UNLOCK
//    and down you come
//  - a FLASHBANG through a wall does nothing; in the open it does
//  - a decided round ends there and then; the last one goes straight to the results
//  - BOT DIFFICULTY changes how the bot seekers shoot
import { launch, newPage, sleep, checker } from './lib/game.mjs';
import { startRoomHost } from './lib/roomhost.mjs';
import { startBot } from './lib/bots.mjs';
import { ev, openMenu, hostRoom, pickGame, tapIn, freeRun } from './lib/room.mjs';

export default async function () {
  const C = checker('phextras'), host = await startRoomHost(), b = await launch();
  try {
    const H = await newPage(b, { width: 390, height: 844, mobile: true }); await H.addInitScript(() => { window.__phNoBots = true; });
    await openMenu(H, host.url); const code = await hostRoom(H, 'HOSTY', 'lewis');
    const L = startBot(host.url, code, { name: 'MATE', char: 'harry', log: true }); await sleep(1200); L.send({ t: 'ready', r: 1 });
    await sleep(1500); await pickGame(H, 'pub', 'prophunt'); await tapIn(H); await freeRun(H); await sleep(2000);
    const S = (f, a) => ev(H, f, a), now = () => S(() => performance.now() / 1000);
    const nextRound = async () => { await S(() => { const ph = RS.director.prophunt; if (ph.H) { ph.H.ends = performance.now() / 1000; } }); await sleep(1200); await S(() => { const ph = RS.director.prophunt; if (ph.phase === 'seek') ph.H.ends = performance.now() / 1000; }); await sleep(1200); await S(() => { const ph = RS.director.prophunt; if (ph.H) ph.H.nextAt = performance.now() / 1000; }); await sleep(1500); };
    await S(() => RS.director.prophunt.doStart()); await sleep(1500);
    // ---- as a seeker: the range
    for (let k = 0; k < 4 && (await S(() => RS.director.prophunt.mine().role)) !== 'seeker'; k++) await nextRound();
    const r = await S(() => { const ph = RS.director.prophunt, P = RS.player, R = ph.rangeGrp, q = (id) => { const e = document.getElementById(id), rc = e && e.getBoundingClientRect(); if (!rc || !rc.width) return 'missing'; const u = document.elementFromPoint(rc.x + rc.width / 2, rc.y + rc.height / 2); return u && (u === e || e.contains(u)) ? 'ok' : 'covered by ' + (u && (u.id || u.className)); };
      const clk = document.getElementById('ph-top').getBoundingClientRect(), chip = document.getElementById('ph-top').textContent;
      return { phase: ph.phase, role: ph.mine().role, inRange: !!ph.inRange, y: P.head.y, vis: !!(R && R.visible), kids: R ? R.children.length : 0, props: [...ph.props.values()].map(p => p.pos.y), btns: ['menu-btn', 'chat-btn', 'vc-btn'].map(q), clock: [clk.left / innerWidth, clk.top / innerHeight, clk.width], chip, mid: clk.right > innerWidth * 0.3 && clk.left < innerWidth * 0.7 && clk.bottom > innerHeight * 0.3 && clk.top < innerHeight * 0.7 }; });
    C.ok(r.phase === 'hide' && r.role === 'seeker' && r.inRange && r.y < -50 && r.vis && r.kids > 6, `the seeker isn't at the practice range during the hide: ${JSON.stringify(r)}`);
    C.ok(r.props.every(y => y > -10), `a hider's prop is down at the range: ${r.props}`);
    C.ok(r.btns.every(x => x === 'ok'), `PAUSE / CHAT / VOICE not on show in the hide countdown: ${r.btns}`);
    C.ok(r.clock[2] > 20 && r.clock[1] < 0.3 && !r.mid && /PRACTICE/.test(r.chip), `the range's count isn't in the top chip, clear of the middle: ${JSON.stringify(r.clock)} ${r.chip}`);
    const hit = await S(() => { const ph = RS.director.prophunt, T = RS.THREE, P = RS.player, tg = ph.rangeGrp.userData.targets[0]; tg.userData.up = 1; tg.userData.down = false; ph.placeTarget(tg); const c = tg.userData.c.clone(), o = P.camera.getWorldPosition(new T.Vector3());
      return { hit: ph.rangeShot(new T.Ray(o, c.sub(o).normalize())), score: ph.rangeScore }; });
    C.ok(hit.hit && hit.score === 1, `shooting a range target didn't score: ${JSON.stringify(hit)}`);
    await S(() => { RS.director.prophunt.H.ends = performance.now() / 1000; }); await sleep(2000);
    const back = await S(() => { const ph = RS.director.prophunt, P = RS.player, s = RS.room.start; return { phase: ph.phase, inRange: !!ph.inRange, y: P.head.y, d: Math.hypot(P.head.x - s.x, P.head.z - s.z) }; });
    C.ok(back.phase === 'seek' && !back.inRange && back.y > 1 && back.d < 4, `at GO the seeker isn't back at the start: ${JSON.stringify(back)}`);
    // ---- a flashbang through a wall, and in the open
    const fl = await S(() => { const ph = RS.director.prophunt, T = RS.THREE, w = ph.walls.find(b => b.max.x - b.min.x < 0.6 && b.max.z - b.min.z > 2) || ph.walls[0], cz = (w.min.z + w.max.z) / 2, y = (w.min.y + Math.min(w.max.y, 1.8)) / 2;
      return { wall: ph.flashAt([w.min.x - 0.6, y, cz], new T.Vector3(w.max.x + 0.6, y, cz)), open: ph.flashAt([w.min.x - 0.6, y, cz], new T.Vector3(w.min.x - 2.6, y, cz)) }; });
    C.ok(fl.wall === 0 && fl.open > 0, `a flashbang should be stopped by a wall and work in the open: ${JSON.stringify(fl)}`);
    // ---- a decided round ends at once
    const t0 = await now(); const ended = await S(() => { const ph = RS.director.prophunt; for (const t of [...ph.players.values()].filter(q => q.role === 'hider' && !q.found)) { const at = ph.posOf(t.id, new RS.THREE.Vector3()) || new RS.THREE.Vector3(); if (t.locked && t.lp) at.set(t.lp[0], 0, t.lp[1]); for (let k = 0; k < 4; k++) { ph.H.chkAt[ph.me] = 0; ph.hostIn('phChk', { v: 'h:' + t.id, p: [at.x, at.y + 0.3, at.z] }, ph.me); } } return ph.phase; });
    C.ok(ended === 'roundend' || ended === 'over', `finding the last hider didn't end the round there and then: ${ended}`);
    await sleep(6500); const nx = await S(() => RS.director.prophunt.phase);
    C.ok(nx === 'hide' || nx === 'over', `the next round didn't start after the short round end (${((await now()) - t0).toFixed(1)}s): ${nx}`);
    // ---- as a hider: swap, jump, lock in the air
    for (let k = 0; k < 4 && (await S(() => RS.director.prophunt.mine().role)) !== 'hider'; k++) await nextRound();
    await S(() => { RS.director.prophunt.H.ends = performance.now() / 1000; }); await sleep(1500);
    const sw = await S(() => { const ph = RS.director.prophunt, k0 = ph.mine().kind; ph.swapAt = 0; ph.reelOn = false; ph.doSwap(); const reel = document.getElementById('ph-reel'); return { k0, k1: ph.mine().kind, reel: !!(reel && reel.classList.contains('on')), feed: document.getElementById('ph-feed').textContent.slice(0, 60) }; });
    C.ok(sw.k1 && sw.k1 !== sw.k0 && !sw.reel && /NOW/.test(sw.feed), `SWAP isn't instant with a note: ${JSON.stringify(sw)}`);
    await S(() => { const ph = RS.director.prophunt; RS.__noFree = true; ph.doJump(); RS.sim(0.22, 1 / 30); ph.toggleLock(); });
    const up = await S(() => { const ph = RS.director.prophunt, f = ph.floor(RS.player.head.x, RS.player.head.z); RS.sim(1.5, 1 / 30); const pr = ph.props.get(ph.me); return { jy: ph.jumpY, locked: ph.mine().locked, lh: ph.mine().lh, prop: pr ? pr.pos.y - f : null }; });
    await sleep(1500); const locks = L.st.log.filter(m => m.t === 'phLock'), got = locks.filter(m => m.on && m.h > 0.2);
    C.ok(up.locked && up.jy > 0.3 && up.prop > 0.3, `locking in the air didn't keep the hider up there: ${JSON.stringify(up)}`);
    C.ok(got.length > 0, `the lock in the air didn't go out with its height (a guest would see them on the floor): ${JSON.stringify(locks.slice(-2))}`);
    const down = await S(() => { const ph = RS.director.prophunt; ph.toggleLock(); RS.sim(1.5, 1 / 30); RS.__noFree = false; return { jy: ph.jumpY, locked: ph.mine().locked }; });
    C.ok(!down.locked && !down.jy, `unlocking in the air didn't drop the hider: ${JSON.stringify(down)}`);
    // ---- the last round: straight to the results
    await S(() => { const ph = RS.director.prophunt; ph.H.of = ph.H.r; ph.hostEnd('hiders', 'TEST'); }); await sleep(800);
    C.ok((await S(() => RS.director.prophunt.phase)) === 'over', 'the last round didn\'t go straight to the results');
    // ---- bot difficulty
    const sk = await S(() => { const o = window.__roomOpts, b = RS.director.prophunt.bots, w = o.botDiff; o.botDiff = 'easy'; const e = b.skill(); o.botDiff = 'hard'; const h = b.skill(); o.botDiff = w; return { e, h }; });
    C.ok(sk.e.miss > sk.h.miss * 2 && sk.e.gap > sk.h.gap && sk.e.waste > sk.h.waste, `BOT DIFFICULTY doesn't change the bot seekers' aim: ${JSON.stringify(sk)}`);
    C.ok(!H.errors.length, 'page errors: ' + [...new Set(H.errors)].slice(0, 3).join(' | '));
    L.stop();
  } finally { await b.close(); await host.close(); }
  return C.fails;
}
