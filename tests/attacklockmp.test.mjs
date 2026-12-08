// AN ATTACK IN A ROOM, AND A PLAYER'S GRACE AFTER A HIT (the owner, 2.31.335). Two real games (upright phones) through the
// local room server, the host's squad going for the guest:
//   - the guest's own game holds them still (the stick does nothing) facing the attacker as soon as it starts, and lets
//     them go when the host's attack is over; the attacker pops up in front of them on the guest's game (no slide over)
//   - the host sees the card aimed at the guest small, under its eat meter, on nothing else
//   - an older host's "coming" (no lk) holds nobody
//   - punched by the host, the guest can't be punched again for GUARD_T seconds once back up (the host's game blinks them
//     grey for exactly that long), and after it a punch lands again
// SHOTS=dir saves the host's and guest's screens mid-attack and the grey blink.
import fs from 'fs';
import { launch, newPage, sleep, checker } from './lib/game.mjs';
import { startRoomHost } from './lib/roomhost.mjs';
const SHOTS = process.env.SHOTS || '';
const WHO = [['HOSTY', 'lewis'], ['BETH', 'chloe']];
export default async function () {
  const C = checker('attacklockmp'), host = await startRoomHost(), b = await launch();
  try {
    const pages = [];
    for (const [name, ch] of WHO) { const p = await newPage(b, { width: 390, height: 844, mobile: true }); p.pname = name; p.ch = ch; pages.push(p); await p.goto('http://game.local/index.html?relay=' + encodeURIComponent(host.url)); await p.waitForTimeout(1200); }
    const ev = (p, f, a) => p.evaluate(f, a), cl = (p, s) => ev(p, (s) => document.querySelector(s).click(), s);
    const join = async (p, code) => { await cl(p, '.playbtn'); await sleep(400); await cl(p, '#pick-multi'); await sleep(400);
      await ev(p, ([n, c]) => { localStorage.setItem('rs_uname', n); document.querySelector(`#char-grid .mate[data-id="${c}"]`).click(); }, [p.pname, p.ch]); await cl(p, '#char-next'); await sleep(400);
      if (!code) { await cl(p, '#mp-host2'); await p.waitForFunction(() => window.ronnieMP && ronnieMP.net && ronnieMP.net.code && ronnieMP.net.status === 'on', null, { timeout: 60000 }); return ev(p, () => ronnieMP.net.code); }
      await ev(p, (c) => { document.querySelector('#mp-code2').value = c; document.querySelector('#mp-join2').click(); }, code); await p.waitForFunction(() => window.ronnieMP && ronnieMP.net && ronnieMP.net.status === 'on', null, { timeout: 60000 }); };
    const H = pages[0], code = await join(H); for (const p of pages.slice(1)) await join(p, code);
    await cl(H, '#room-go'); await sleep(400); await ev(H, () => document.querySelector('.scene[data-id="pub"]').click()); await sleep(300);
    await ev(H, () => document.querySelector('.screen[data-s="place"] .bigbtn').click()); await sleep(500);
    await ev(H, () => { const f = () => document.querySelector('.flip[data-id="everyone"]'); f() && f().click(); }); await sleep(300);
    await ev(H, () => document.querySelector('.screen[data-s="mode"] .bigbtn').click()); await sleep(500);
    for (const q of pages) await ev(q, () => { const m = window.ronnieMP; if (m && m.net && m.role === 'join' && !m.ready) document.querySelector('#room-ready').click(); }).catch(() => {}); await sleep(1500);
    await cl(H, '#go');
    for (const p of pages) await p.waitForFunction(() => { const st = document.getElementById('start'); const inG = window.RS && document.body.classList.contains('ready') && st && st.classList.contains('gone'); if (inG) { const b = document.querySelector('#play-flat'); if (b && b.offsetParent) b.click(); } return inG && RS.director.mode; }, null, { timeout: 300000, polling: 700 });
    const G = pages[1], gid = await ev(G, () => RS.net.id);
    await ev(H, () => { RS.director.nextAttackT = 1e9; }); await sleep(3000);
    await H.waitForFunction((gid) => { const p = RS.net.players.get(gid); return !!(p && p.avatar); }, gid, { timeout: 60000, polling: 200 }).catch(() => {});
    // Oliver well away from the guest, on the host's game (and so, a moment later, on the guest's)
    const far = await ev(H, (gid) => { const d = RS.director, nav = RS.room.nav, c = d.cast.find(x => x.id === 'oliver'), gp = RS.net.players.get(gid), gh = gp.avatar.headPos();
      for (const o of d.cast) if (o.state === 'act') { o.cancelAction && o.cancelAction(); o.state = 'idle'; o.approach = 0; o.announceT = 0; o.signT = 0; }
      let best = null, bd = 0; for (let k = 0; k < nav.free.length; k += 7) if (nav.free[k]) { const q = nav.center(k), dd = Math.hypot(q.x - gh.x, q.y - gh.z); if (dd > bd && dd < 14) { bd = dd; best = q; } }
      if (best) c.rag.placeAt(best.x, best.y, 0); return +bd.toFixed(1); }, gid);
    await sleep(1500);
    // the guest's game, every 30ms: Oliver's distance, held or not, where they are
    await ev(G, () => { const P = RS.player; window.__rec = []; window.__recT = setInterval(() => { const c = RS.cast.find(x => x.id === 'oliver'); if (!c) return;
      __rec.push({ t: Date.now(), d: Math.hypot(c.pos.x - P.head.x, c.pos.z - P.head.z), L: P.locked, x: P.head.x, z: P.head.z }); }, 30); });
    // (both lines up first: on a starved machine a game that hears nothing for 7s reconnects (net.js), and an attack launched
    // in that moment goes for the host itself, as it should with nobody else in the room: the test's, not the game's, problem)
    await G.waitForFunction(() => RS.net.status === 'on' && RS.net.connected, null, { timeout: 120000, polling: 100 }).catch(() => {});
    await H.waitForFunction((gid) => RS.director.mp.on && RS.director.mp.host && RS.net.status === 'on' && !!RS.net.players.get(gid), gid, { timeout: 120000, polling: 50 }).catch(() => {});
    const pre = await ev(H, (gid) => { const d = RS.director, o = d.mp.targets; d.mp.targets = function () { return o.call(this).filter(t => t.id === gid); };
      window.__end = 0; const c = d.cast.find(x => x.id === 'oliver'), on = d.mp.on && d.mp.host, drops = RS.net.drops || 0;
      d.launch({ c, attack: { key: 'flash' } });
      window.__endT = setInterval(() => { if (!c.busyAttacking && !__end) __end = Date.now(); }, 30); return { on, drops, aimed: c.mpTarget && c.mpTarget.id === gid }; }, gid);
    C.ok(pre.on && pre.aimed, `the host's attack wasn't aimed at the guest (room line up ${pre.on}, the host's drops ${pre.drops})`);
    await G.waitForFunction(() => RS.player.locked, null, { timeout: 60000, polling: 50 }).catch(() => {});
    // the stick held forward for 1.5s: nowhere
    const h0 = await ev(G, () => { const P = RS.player; window.__push = setInterval(() => { P.flatMove = { x: 0, z: -1 }; }, 16); return [P.head.x, P.head.z]; });
    await sleep(700);
    const mid = await ev(H, () => { const n = RS.notes(); return { small: RS.attackFx.cardSmall, c: n.find(r => r.k === 'attack card'), m: n.find(r => r.k === 'eat meter') }; });
    if (SHOTS) { fs.mkdirSync(SHOTS, { recursive: true }); await H.screenshot({ path: `${SHOTS}/mp-host.png` }); await G.screenshot({ path: `${SHOTS}/mp-guest.png` }); }
    await sleep(800);
    const moved = await ev(G, (h0) => { clearInterval(__push); RS.player.flatMove = { x: 0, z: 0 }; return Math.hypot(RS.player.head.x - h0[0], RS.player.head.z - h0[1]); }, h0);
    // (two software-drawn games on one machine run well under full speed: waits are long, times are the games' own)
    await G.waitForFunction(() => !RS.player.locked, null, { timeout: 120000, polling: 50 }).catch(() => {});
    const gFree = await ev(G, () => { clearInterval(__recT); return !RS.player.locked; }), hBusy = await ev(H, () => { clearInterval(__endT); const c = RS.cast.find(x => x.id === 'oliver'); return !!c.busyAttacking; });
    const rec = await ev(G, () => __rec);
    const i0 = rec.findIndex(s => s.L), lockedN = rec.filter(s => s.L).length;
    const near = rec.filter(s => s.L).map(s => s.d), dNear = near.length ? Math.min(...near.slice(0, 10)) : 99;
    const between = rec.filter(s => s.d > 3.2 && s.d < far - 1.5).length;
    console.log(`  far ${far} first-held ${i0} held ${lockedN} near ${dNear.toFixed(2)} between ${between} moved ${moved.toFixed(3)} let go ${gFree} (host still attacking: ${hBusy}); host card ${JSON.stringify(mid)}`);
    C.ok(far > 5, `couldn't put Oliver far enough away to test (${far}m)`);
    C.ok(i0 >= 0, 'the guest was never held still for the attack on them');
    C.ok(dNear < 3.2, `Oliver never appeared in front of the guest on their own game (nearest ${dNear.toFixed(2)}m)`);
    C.ok(between <= 2, `Oliver slid over on the guest's game (${between} samples on the way)`);
    C.ok(moved < 0.1, `the guest moved ${moved.toFixed(3)}m with the stick held forward while held`);
    C.ok(gFree && !hBusy, `the guest wasn't let go when the host's attack ended (let go ${gFree}, host still attacking ${hBusy})`);
    C.ok(mid.small && mid.c && (!mid.m || (mid.c.y0 >= mid.m.y1 && !(mid.c.x0 < mid.m.x1 && mid.c.x1 > mid.m.x0 && mid.c.y0 < mid.m.y1 && mid.c.y1 > mid.m.y0))), `the host's card for the guest's attack isn't small under the meter: ${JSON.stringify(mid)}`);
    // an older host's "coming": nobody held
    const old = await ev(G, (gid) => { RS.player.unlockAll(); RS.mp.on_coming({ t: 'coming', who: 'connor', target: gid, name: 'BETH' }); return RS.player.locked; }, gid);
    C.ok(!old, 'an older host\'s attack (no lk) held the guest');
    // mid-emote when an attack holds you: the emote stops (on everyone's game: the 'emote' x message)
    const emo = await ev(G, () => { RS.mp.emoteCool = 0; RS.mp.emote('griddy'); const sb = RS.selfBody(), on = !!(sb && sb.emote && sb.emote.active);
      const h = RS.player.head; RS.player.lockOn('test', () => ({ x: h.x + 1, y: h.y, z: h.z }), 0.4); return { on, after: !!(sb && sb.emote && sb.emote.active) }; });
    const emoFree = await G.waitForFunction(() => !RS.player.locked, null, { timeout: 30000, polling: 50 }).then(() => true, () => false);
    C.ok(emo.on && !emo.after && emoFree, `an attack holding you mid-emote: ${JSON.stringify({ emo, emoFree })}`);
    // A PLAYER'S GRACE AFTER A HIT: the host punches the guest; while they're down and GUARD_T after they're up, punches miss
    await ev(G, () => { RS.player.clearEffects(); });
    await sleep(500);
    const punch = (p) => ev(p, (gid) => { const pl = RS.net.players.get(gid), V = RS.THREE.Vector3; RS.mp.punchCool = 0; RS.mp.punch(pl, new V(4.5, 0, 0), pl.avatar.headPos()); }, gid);
    await ev(H, (gid) => { window.__grey = []; window.__greyT = setInterval(() => { const pl = RS.net.players.get(gid), pt = pl && pl.avatar && pl.avatar.c.rag.paint; __grey.push({ t: Date.now(), g: pt && pt.uGrey ? pt.uGrey.value : -1, gd: pl && pl.pose ? pl.pose.gd || 0 : 0 }); }, 25); }, gid);
    await ev(G, () => { window.__gmax = 0; window.__gT = setInterval(() => { __gmax = Math.max(__gmax, RS.player.guardT || 0); }, 10); });
    await punch(H);
    await G.waitForFunction(() => !!RS.player.knock, null, { timeout: 30000, polling: 30 }).catch(() => {});
    const down1 = await ev(G, () => ({ knock: !!RS.player.knock, wait: !!RS.player.guardWait }));
    const up = await G.waitForFunction(() => RS.player.guardT > 0, null, { timeout: 300000, polling: 30 }).then(() => true, () => false);
    await sleep(300);
    if (SHOTS) await H.screenshot({ path: `${SHOTS}/mp-grace-grey.png` });
    await punch(H); await sleep(400);
    const second = await ev(G, (up) => ({ up, knock: !!RS.player.knock, guardT: RS.player.guardT }), up);
    await G.waitForFunction(() => !RS.player.guarded, null, { timeout: 300000, polling: 30 }).catch(() => {});
    const gmax = await ev(G, () => { clearInterval(__gT); return __gmax; });
    await H.waitForFunction((gid) => { const pl = RS.net.players.get(gid); return pl && pl.pose && !pl.pose.gd; }, gid, { timeout: 30000, polling: 30 }).catch(() => {});
    await sleep(3000);
    const grey = await ev(H, () => { clearInterval(__greyT); return __grey; });
    await punch(H);
    await G.waitForFunction(() => !!RS.player.knock, null, { timeout: 30000, polling: 30 }).catch(() => {});
    const third = await ev(G, () => !!RS.player.knock);
    // (the grey on the host's game: only while the guest's pose says they're in their window, and blinking in it)
    const last1 = grey.map(s => s.gd).lastIndexOf(1), inWin = grey.filter(s => s.gd === 1), before = grey.slice(0, Math.max(0, grey.findIndex(s => s.gd === 1) - 2)), after = last1 >= 0 ? grey.slice(last1 + 3) : [];
    const winMax = Math.max(0, ...inWin.map(s => s.g)), winMin = Math.min(1, ...inWin.map(s => s.g)), afterMax = Math.max(0, ...after.map(s => s.g)), beforeMax = Math.max(0, ...before.map(s => s.g));
    console.log(`  grace: first ${JSON.stringify(down1)} second ${JSON.stringify(second)} after-window ${third} longest window ${gmax.toFixed(2)}s grey in it ${winMin.toFixed(2)}..${winMax.toFixed(2)} (${inWin.length}) before ${beforeMax} after ${afterMax.toFixed(2)} (${after.length})`);
    C.ok(down1.knock && down1.wait, `the first punch didn't land on the guest: ${JSON.stringify(down1)}`);
    C.ok(second.up, `the guest never got up from the first punch (in 300s)`);
    C.ok(!second.up || !second.knock && second.guardT > 0, `a second punch inside the grace landed: ${JSON.stringify(second)}`);
    C.ok(third, 'a punch after the grace didn\'t land');
    C.ok(gmax > 1.7 && gmax <= 2.01, `the grace after getting up was ${gmax}s (want 2s)`);
    C.ok(winMax > 0.3 && winMin < winMax - 0.2, `the guest didn't blink grey on the host's game in their grace (${winMin}..${winMax})`);
    C.ok(afterMax === 0 && after.length >= 2 && beforeMax === 0, `the guest grey outside their grace (before ${beforeMax}, after ${afterMax})`);
    for (const p of pages) C.ok(!p.errors.length, `${p.pname}: ` + [...new Set(p.errors)].slice(0, 3).join(' | '));
  } finally { await b.close(); await host.close(); }
  return C.fails;
}
