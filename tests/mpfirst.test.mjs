// FIRST LAUNCH OF A MULTIPLAYER GAME (the owner: "it always seems to crash first time but work the second time", Prop
// Hunt and S&D). Fresh pages (nothing cached on the device) on upright phones, a host and a guest through the real
// menus and room server, warm-up on as in a real room: each mode started for the first time must come up on both with
// no page error, no crash report, no reload and no bounce back to the title or the lobby. MPFIRST_MODES=prophunt,snd
import { launch, newPage, sleep, checker } from './lib/game.mjs';
import { startRoomHost } from './lib/roomhost.mjs';
import { ev, openMenu, hostRoom, joinRoom, readyUp, pickGame, tapIn } from './lib/room.mjs';
const MODES = (process.env.MPFIRST_MODES || 'prophunt,snd,late:snd,late:prophunt,fakes:snd,slow:prophunt').split(',');
const SLOW_MS = +(process.env.SLOW_MS || 15000);
const PHONE = { width: 390, height: 844, mobile: true, warm: true };

const G_hold = (p) => p.waitForFunction(() => window.RS && RS.director && !document.querySelector('#loadscreen.on') && !!document.querySelector('#play-flat'), null, { timeout: 180000, polling: 300 }).catch(() => {});
export default async function () {
  const C = checker('mpfirst'), host = await startRoomHost(), b = await launch();
  try {
    for (let mode of MODES) {
      const ps = [], fakes = /^fakes:/.test(mode), late = /^late:/.test(mode), slow = /^slow:/.test(mode); mode = mode.replace(/^\w+:/, '');
      const page = async (n) => { const p = await newPage(b, PHONE); p.pname = n + (fakes ? ' (with 3 fake players)' : ''); p.loads = 0; p.on('framenavigated', f => { if (f === p.mainFrame()) p.loads++; }); ps.push(p);
        // slow: a first visit on a phone (nothing cached): the models and voices take a long time to arrive
        if (slow) await p.route(/\.(glb|mp3|webp)(\?|$)/, async r => { await sleep(SLOW_MS * (0.5 + Math.random())); return r.fallback(); });
        return p; };
      if (fakes) {      // (developer mode's test room: one real game hosting, fake players joining it)
        const H = await page('HOSTY'); await H.addInitScript(() => { try { sessionStorage.setItem('rs_devmp_ok', '1'); } catch (e) {} });
        await H.goto(`http://game.local/index.html?devmp=3&relay=${encodeURIComponent(host.url)}`, { timeout: 240000 });
        await H.waitForFunction(() => { const m = window.ronnieMP; return m && m.net && m.net.status === 'on' && m.net.players.size === 3 && [...m.net.players.values()].every(q => q.ready && q.char); }, null, { timeout: 90000, polling: 500 });
      } else {
        for (const n of ['HOSTY', 'BETH']) await openMenu(await page(n), host.url);
        const code = await hostRoom(ps[0], 'HOSTY', 'lewis'); await joinRoom(ps[1], code, 'BETH', 'chloe');
        await sleep(800); await readyUp(ps[1]); await sleep(1000);
      }
      const H = ps[0];
      for (const p of ps) p.loads = 0;
      await pickGame(H, 'pub', mode);
      const t0 = Date.now(), into = async (p) => { const ok = await tapIn(p, 180000).then(() => true, () => false); console.log(`  ${mode} ${p.pname}: ${ok ? 'in' : 'NOT in'} after ${((Date.now() - t0) / 1000).toFixed(0)} s`); C.ok(ok, `${mode} ${p.pname}: never got into the game (${await ev(p, () => location.search + ' ' + document.body.className).catch(e => e.message)})`); };
      // in a warm-up the host presses START (no warm-up in Prop Hunt / Imposter). late: a slow first load on the guest
      // (nothing cached yet): the host starts the game while the guest's is still loading / on its PLAY screen
      const go = async () => { if (await ev(H, () => !!(window.RS && RS.warm && RS.warm()))) await ev(H, () => { const bt = document.querySelector('#warm-bar button'); if (bt) bt.click(); }); };
      if (late) { await G_hold(ps[1]); await ev(ps[1], () => { window.__starts = []; const d = RS.director, f = d.start.bind(d); d.start = (m) => { window.__starts.push(m + '[' + window.__pendingWarm + ',' + window.__setupWarm + ',' + new Error().stack.split('\n').slice(2, 5).map(x => x.trim().split(' ')[1]).join('<') + ']'); return f(m); }; }); await into(H); await sleep(4000); await go(); await sleep(2500); await into(ps[1]); await sleep(3000);
        const n = await ev(ps[1], () => window.__starts); C.ok(n && n.length === 1, `${mode} BETH: a guest still on the PLAY screen when the host started built the game ${n && n.length} times (${n}): twice over at the heaviest moment of a first load`); }
      else { for (const p of ps) await into(p); await go(); }
      for (const p of ps) { const ok = await p.waitForFunction((m) => RS.director.running && !(RS.warm && RS.warm()) && RS.director.mode === m, mode, { timeout: 60000, polling: 500 }).then(() => true, () => false);
        C.ok(ok, `${mode} ${p.pname}: the mode didn't start: ${await ev(p, () => JSON.stringify({ mode: RS.director.mode, warm: RS.warm && RS.warm(), run: RS.director.running })).catch(e => e.message)}`); }
      await sleep(8000);
      for (const p of ps) {
        const s = await ev(p, () => ({ mode: RS.director.mode, run: RS.director.running, title: !document.getElementById('start').classList.contains('gone'), net: RS.net.connected, err: localStorage.getItem('rs_lasterr') })).catch(e => ({ gone: e.message }));
        C.ok(s.mode === mode && s.run && !s.title && s.net, `${mode} ${p.pname}: bounced out after starting: ${JSON.stringify(s)}`);
        C.ok(!s.err, `${mode} ${p.pname}: rs_lasterr ${s.err}`);
        C.ok(p.loads === 0, `${mode} ${p.pname}: the page loaded ${p.loads} times going in (a reload)`);
        for (const e of [...new Set(p.errors)].slice(0, 3)) C.ok(false, `${mode} ${p.pname}: ${e}`);
        const cr = p.crashes.filter(c => c.k !== 'start' && c.k !== 'hang'); C.ok(!cr.length, `${mode} ${p.pname}: crash reports ${JSON.stringify(cr).slice(0, 300)}`);
      }
      for (const p of ps) await p.context().close().catch(() => {});
    }
  } finally { await b.close(); await host.close(); }
  return C.fails;
}
