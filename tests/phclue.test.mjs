// PROP HUNT'S CLUES on an upright phone (one real host with bots, one light player listening as a guest would):
//  - nobody found for PH.CLUE_T: the seekers get a clue (the prop's noise), then the area in the feed, then a sparkle
//  - a hit puts the clues back to the start; the hiders get "⚠ THE SEEKERS GOT A CLUE"; the guest gets the phClue
//  - the bot seekers head for the clue's area
import { launch, newPage, sleep, checker } from './lib/game.mjs';
import { startRoomHost } from './lib/roomhost.mjs';
import { startBot } from './lib/bots.mjs';
import { ev, openMenu, hostRoom, pickGame, tapIn, freeRun } from './lib/room.mjs';

export default async function () {
  const C = checker('phclue'), host = await startRoomHost(), b = await launch();
  try {
    const H = await newPage(b, { width: 390, height: 844, mobile: true });
    await openMenu(H, host.url); const code = await hostRoom(H, 'HOSTY', 'lewis');
    const L = startBot(host.url, code, { name: 'MATE', char: 'harry', log: true }); await sleep(1200); L.send({ t: 'ready', r: 1 });
    await sleep(1500); await pickGame(H, 'pub', 'prophunt'); await tapIn(H); await freeRun(H); await sleep(2000);
    const S = (f, a) => ev(H, f, a);
    const nextRound = async () => { await S(() => { const ph = RS.director.prophunt; if (ph.H) { ph.H.ends = performance.now() / 1000; } }); await sleep(1200); await S(() => { const ph = RS.director.prophunt; if (ph.phase === 'seek') ph.H.ends = performance.now() / 1000; }); await sleep(1200); await S(() => { const ph = RS.director.prophunt; if (ph.H) ph.H.nextAt = performance.now() / 1000; }); await sleep(1500); };
    // into the seek as `role`, the bot seekers' guns put away (no finds by chance), our own clock
    const seekAs = async (role) => {
      for (let k = 0; k < 6 && (await S(() => RS.director.prophunt.mine().role)) !== role; k++) await nextRound();
      await S(() => { RS.director.prophunt.H.ends = performance.now() / 1000; }); await sleep(1500);
      return S(() => { const ph = RS.director.prophunt; for (const s of ph.bots.st.values()) s.nextShot = 1e12; ph.H.ends = 1e12; ph.H.quiet = ph.H.clueN = 0; ph.lastClue = null; return { role: ph.mine().role, phase: ph.phase }; });
    };
    await S(() => RS.director.prophunt.doStart()); await sleep(1500);
    const st = await seekAs('seeker');
    C.ok(st.role === 'seeker' && st.phase === 'seek', `couldn't get to the seek as a seeker: ${JSON.stringify(st)}`);
    const step = (secs) => S((s) => { const ph = RS.director.prophunt; RS.sim(s, 0.25); const c = ph.lastClue; return { c, quiet: ph.H.quiet, n: ph.H.clueN, feed: ph.feedEl.textContent, clue: ph.H.clue || null }; }, secs);
    const a = await step(40); C.ok(!a.c, `a clue came before the quiet spell was up: ${JSON.stringify(a.c)}`);
    const c1 = await step(7); C.ok(c1.c && c1.c.lv === 1 && c1.c.sound && !c1.c.area, `no first clue (the noise) after the quiet spell: ${JSON.stringify(c1)}`);
    const bot = await S(() => { const ph = RS.director.prophunt, cl = ph.H.clue; RS.sim(0.5, 0.25); const bs = [...ph.bots.st.values()].filter(s => s.seeker); return { n: bs.length, went: bs.filter(s => s.clueT === cl.t).length, near: bs.map(s => Math.hypot(s.x - cl.x, s.z - cl.z) + (s.path.length ? Math.hypot(s.path[s.path.length - 1].x - cl.x, s.path[s.path.length - 1].y - cl.z) : 0)) }; });
    C.ok(bot.n === 0 || bot.went > 0, `the bot seekers didn't head for the clue: ${JSON.stringify(bot)}`);
    const c2 = await step(26); C.ok(c2.c && c2.c.lv === 2 && c2.c.area && c2.feed.includes(c2.c.area), `no second clue (the area in the feed): ${JSON.stringify(c2)}`);
    const c3 = await step(26); C.ok(c3.c && c3.c.lv === 3 && c3.c.glow, `no third clue (the sparkle): ${JSON.stringify(c3.c)}`);
    // a hit: back to the start
    const hit = await S(() => { const ph = RS.director.prophunt, T = RS.THREE, h = ph.left()[0], s = [...ph.bots.st.values()].find(x => x.seeker), q = ph.posOf(h.id, new T.Vector3());
      if (!s) return { skip: true }; s.x = q.x + 0.5; s.z = q.z; ph.H.chkAt[s.id] = 0; ph.hostIn('phChk', { v: 'h:' + h.id, p: [q.x, 0.5, q.z] }, s.id); const t0 = ph.lastClue.t; RS.sim(30, 0.25); return { quiet: ph.H.quiet, n: ph.H.clueN, again: ph.lastClue.t !== t0 }; });
    C.ok(hit.skip || (hit.n === 0 && !hit.again && hit.quiet < 31), `a hit didn't put the clue timer back: ${JSON.stringify(hit)}`);
    await H.screenshot({ path: '/tmp/claude-0/-home-user-Ronnie-simulator/9fc1b6a3-9c77-50a0-9dd9-c1b46e95e9c3/scratchpad/phclue-seeker.png' });
    const gotGuest = L.st.log.filter(m => m.t === 'phClue');
    C.ok(gotGuest.length >= 3 && gotGuest.some(m => m.a), `the guest didn't get the clues: ${JSON.stringify(gotGuest.slice(-2))}`);
    // as a hider: the note (their own clue fires with them as the nearest)
    const hs = await seekAs('hider'); const n1 = await step(47);
    C.ok(hs.role === 'hider' && n1.c && n1.c.hider && n1.feed.includes('THE SEEKERS GOT A CLUE'), `the hider wasn't told the seekers got a clue: ${JSON.stringify({ hs, c: n1.c, feed: n1.feed })}`);
    C.ok(!H.errors.length, 'page errors: ' + [...new Set(H.errors)].slice(0, 3).join(' | '));
    L.stop();
  } finally { await b.close(); await host.close(); }
  return C.fails;
}
