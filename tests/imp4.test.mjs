// IMPOSTER'S CAP: TWO IMPOSTERS AT MOST (2.31.345, the owner: "make it so there is only 2 imposters max"; up to four
// in 2.31.338). Developer mode's test room on a phone held upright (390x844), on a local room server, filled with fake
// players (js/fakeplayers.js): a full room (FAKES=19, 20 players), the host asking for FOUR, and
//   - the cap: impsFor gives one imposter for every three players (at least one), never more than two; the picker
//     offers only 1 and 2; asking for 3 or 4 deals 2;
//   - the roles, each sealed for its own player (impseal.js): the fake imposter knows both imposters, every fake of the
//     faithful knows its role and NOT who the imposters are (the host is dealt in as one, so its own top-left box and
//     role card show the fellow imposter ringed);
//   - the top-left box and the buttons at 20 players: nothing on the HUD overlaps, the middle stays clear;
//   - the vote: an imposter thrown out says how many are left ("1 IMPOSTER REMAINS"), the eject film says AN imposter;
//   - the win checks: the imposters win at parity with the faithful (kills), the faithful once every imposter's out.
// IMP4='[[want, fakes], ...]' for other rooms. SHOTS=dir saves the HUD and the role card.
import fs from 'fs';
import { launch, newPage, sleep, checker } from './lib/game.mjs';
import { startRoomHost } from './lib/roomhost.mjs';
const CHECK = fs.readFileSync(new URL('./lib/hudoverlap.js', import.meta.url), 'utf8'), SHOTS = process.env.SHOTS || '';

export default async function () {
  const C = checker('imp4'), host = await startRoomHost(), b = await launch();
  try {
    for (const [want, N] of (process.env.IMP4 ? JSON.parse(process.env.IMP4) : [[4, 19]])) {
      const p = await newPage(b, { width: 390, height: 844, mobile: true }), ev = (f, a) => p.evaluate(f, a), tag = `asked for ${want} imposters, ${N + 1} players`, got = Math.min(2, want, Math.max(1, Math.floor(N / 3)));
      await p.addInitScript(() => { try { sessionStorage.setItem('rs_devmp_ok', '1'); } catch (e) {} });
      await p.goto(`http://game.local/index.html?devmp=${N}&relay=${encodeURIComponent(host.url)}`, { timeout: 240000 });
      const inRoom = await p.waitForFunction((n) => { const m = window.ronnieMP; return m && m.net && m.net.status === 'on' && m.net.players.size === n && [...m.net.players.values()].every(q => q.ready && q.char); }, N, { timeout: 120000, polling: 500 }).then(() => true, () => false);
      C.ok(inRoom, `${tag}: the test room didn't fill with ${N} ready fake players`); if (!inRoom) { await p.context().close(); continue; }
      // the picker offers 1 or 2 (a room): STEP 2 of the Imposter card
      await ev(() => document.getElementById('room-go').click()); await sleep(400);
      await ev(() => { document.querySelector('.scene[data-id="pub"]').click(); document.querySelector('.screen[data-s="place"] .bigbtn').click(); }); await sleep(500);
      // (the page slid in and still: it comes in from the right over 0.4 s, and on a slow machine the buttons were measured on the way, half off the screen)
      await p.waitForFunction(() => { const s = document.querySelector('.screen[data-s="mode"]'); return s && s.classList.contains('on') && Math.abs(s.getBoundingClientRect().left) < 0.5; }, null, { timeout: 20000, polling: 200 }).catch(() => {});
      const opts = await ev(() => { const f = document.querySelector('.flip[data-id="imposter"]'); f && f.click(); return [...document.querySelectorAll('.mp-step [data-v]')].map(x => x.dataset.v + ':' + x.textContent); });
      C.ok(opts.length === 2 && ['imposter', 'imposter2'].every(v => opts.some(o => o.startsWith(v + ':'))), `${tag}: the picker should offer 1 or 2 imposters, nothing more: ${JSON.stringify(opts)}`);
      const fit = await ev(() => { const row = document.querySelector('.mp-step .mp-opts'); if (!row) return 'no row'; const bs = [...row.children].map(x => x.getBoundingClientRect()); return bs.every((r, i) => r.right <= innerWidth && r.left >= 0 && (i === 0 || Math.abs(r.top - bs[0].top) < 2)) ? '' : JSON.stringify(bs.map(r => [r.left, r.top, r.right].map(Math.round))); });
      C.ok(!fit, `${tag}: the imposter buttons don't sit in one row on a phone: ${fit}`);
      if (SHOTS) { fs.mkdirSync(SHOTS, { recursive: true }); await ev(() => { const o = document.querySelector('.mp-step [data-v="imposter2"]'); o && o.click(); }); await sleep(300); await p.screenshot({ path: `${SHOTS}/imp4-picker.png` }); }
      // into the pub (free roam first, as the dev room does), then the Imposter game with `want` imposters
      await ev(() => { const f = document.querySelector('.flip[data-id="roam"]'); f && f.click(); document.querySelector('.screen[data-s="mode"] .bigbtn').click(); }); await sleep(500);
      await ev(() => document.getElementById('go').click());
      await p.waitForFunction(() => { const st = document.getElementById('start'), inGame = window.RS && document.body.classList.contains('ready') && st && st.classList.contains('gone') && !RS.G.firstHeld;      // (its first frame drawn: till then the loading screen's over PLAY, nobody can tap it, and nothing in the game moves: up to 30 s on a slow machine)
        if (inGame) { const bt = document.querySelector('#play-flat'); if (bt && bt.offsetParent) bt.click(); } return inGame && !RS.player.menuLock; }, null, { timeout: 240000, polling: 700 });
      await ev(() => RS.newGame('imposter2'));
      await p.waitForFunction(() => window.RS && RS.director.imposter, null, { timeout: 120000, polling: 500 }); await sleep(2500);
      const cap = await ev(async () => { const m = await import('./js/imposter.js'); return [[3, 4], [6, 2], [7, 2], [9, 3], [10, 3], [12, 4], [13, 4], [20, 4], [20, 9], [5, 1], [2, 3], [20, 2], [20, 1]].map(([n, w]) => m.impsFor(n, w)); });
      C.ok(JSON.stringify(cap) === JSON.stringify([1, 1, 2, 2, 2, 2, 2, 2, 2, 1, 1, 2, 1]) && cap.every(n => n <= 2), `impsFor (one imposter for every three players, two at most) is off: ${JSON.stringify(cap)}`);
      // the deal: the host asks for `want` (3 or 4: more than the cap), and is dealt in as an imposter (so its own screens show the fellow imposter)
      const deal = await ev((w) => { const I = RS.director.imposter, fk = window.__fakes ? window.__fakes.bots.map(x => x.id) : []; I.nImp = w; I.hostDeal({ imps: [I.me, ...fk] }); const d = I.dealMsg; if (!d) return null;
        return { n: d.n, imps: [...I.roles.imps], players: d.list.length, sealed: Object.keys(d).includes('imps') ? 'imps in the deal!' : '' }; }, want);
      C.ok(deal && deal.n === got && deal.imps.length === got && deal.players === N + 1 && !deal.sealed, `${tag}: the deal's wrong (want ${got} imposters): ${JSON.stringify(deal)}`);
      await p.waitForFunction(() => (window.__fakes ? window.__fakes.bots : []).every(x => x.im && x.im.role), null, { timeout: 20000, polling: 300 }).catch(() => {});
      const roles = await ev(() => { const I = RS.director.imposter, bots = window.__fakes ? window.__fakes.bots : [], list = [...I.roles.imps].map(String).sort().join(',');
        const fi = bots.filter(x => x.im && x.im.imp), crew = bots.filter(x => x.im && x.im.role && !x.im.imp);
        return { noRole: bots.filter(x => !x.im || !x.im.role).length, impsKnow: fi.every(x => [...x.im.imps].sort().join(',') === list), botImps: fi.length, crewKnow: crew.filter(x => x.im.imps.size).length, crew: crew.length,
          mine: [...I.players.values()].filter(q => q.imp).map(q => q.id).sort().join(','), list, splash: document.getElementById('imp-splash').textContent.replace(/(CRIME SCENE|POLICE LINE) · DO NOT CROSS · /g, '').slice(0, 200), imgs: document.querySelectorAll('#imp-splash .imgs img').length }; });
      C.ok(!roles.noRole && roles.impsKnow && roles.botImps === got - 1, `${tag}: the fake imposter wasn't told who the imposters are: ${JSON.stringify(roles)}`);
      C.ok(roles.crew === N - (got - 1) && roles.crewKnow === 0, `${tag}: the faithful fakes were told who the imposters are (or got no role): ${JSON.stringify(roles)}`);
      C.ok(roles.mine === roles.list && roles.imgs === got && (got < 2 || /fellow imposter/i.test(roles.splash)), `${tag}: the host imposter doesn't see its fellow imposter: ${JSON.stringify(roles)}`);
      if (SHOTS) { await ev(() => document.getElementById('imp-splash').classList.add('on')); await sleep(900); await p.screenshot({ path: `${SHOTS}/imp${got}-role.png`, animations: "disabled" }); await ev(() => document.getElementById('imp-splash').classList.remove('on')); }
      // the HUD in play: the top-left box (option 1) and the buttons, nothing over anything, the middle clear
      await ev(() => { const I = RS.director.imposter; I.introT = Math.min(I.introT, 0.05); });      // (the five-second intro: the test machine's frames are slow with a dozen fake players)
      await p.waitForFunction(() => { const I = RS.director.imposter; return I.phase === 'play' && !I.introOver && getComputedStyle(document.getElementById('imp-splash')).display === 'none'; }, null, { timeout: 20000, polling: 100 }).catch(() => {});      // (down, and its fade over: that goes by drawn frames, and with twenty people on a machine with no chip it was measured on its way out)
      await p.waitForFunction((n) => [...document.querySelectorAll('#imp-tasks .crew .m')].filter(m => /255, 82, 82|ff5252/i.test(m.innerHTML)).length === n, got - 1, { timeout: 15000, polling: 100 }).catch(() => {});      // (the box is drawn again once a second)
      await sleep(600); await p.evaluate(CHECK);
      const hud = await ev(() => ({ now: (I => `${I.phase}, dealt ${((performance.now() / 1000) - I.introAt).toFixed(0)}s ago, card ${document.getElementById('imp-splash').classList.contains('on') ? document.querySelector('#imp-splash .card, #imp-splash').textContent.replace(/(CRIME SCENE|POLICE LINE) · DO NOT CROSS · /g, '').slice(0, 90) : 'down'}`)(RS.director.imposter), ov: window.__hudOverlap(), mid: window.__hudMiddle(), title: (document.querySelector('#imp-tasks h5') || {}).textContent, box: (() => { const r = document.getElementById('imp-tasks').getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom].map(Math.round); })(), ringed: [...document.querySelectorAll('#imp-tasks .crew .m')].filter(m => /255, 82, 82|ff5252/i.test(m.innerHTML)).length }));
      C.ok(!hud.ov.length, `${tag}: things on the HUD overlap at 390x844 (${hud.now}): ${JSON.stringify(hud.ov.slice(0, 4))}`);
      C.ok(!hud.mid.length, `${tag}: something's in the middle of the screen: ${JSON.stringify(hud.mid)}`);
      C.ok(hud.ringed === got - 1, `${tag}: the top-left crew should ring ${got - 1} fellow imposter(s) red, rings ${hud.ringed}: "${hud.title}" (${hud.now})`);
      console.log(`  ${tag}: ${N + 1} players, top-left "${hud.title}" ${JSON.stringify(hud.box)}`);
      if (SHOTS) await p.screenshot({ path: `${SHOTS}/imp${got}-hud.png` });
      // the vote: throw out a fake imposter; the result counts the rest
      const vote = await ev(async () => { const I = RS.director.imposter, H = I.H, out = I.impList.find(id => id !== I.me);
        H.emergCD = 0; I.emergCD = 0; I.hostIn('imM', {}, I.me); if (I.phase !== 'meeting') return { err: 'no meeting: ' + I.phase };
        H.votes = new Map([...I.players.values()].filter(q => q.alive).map(q => [q.id, out])); I.hostEndMeeting();
        await new Promise(r => setTimeout(r, 400)); const f = I.film; return { left: f && f.left, line: f && f.lines[1], alive: I.players.get(out).alive }; });
      C.ok(vote.left === (got === 2 ? '1 IMPOSTER REMAINS' : '0 IMPOSTERS REMAIN') && / WAS AN IMPOSTER\.$/.test(vote.line || '') && vote.alive === false, `${tag}: the vote's result is wrong: ${JSON.stringify(vote)}`);
      // back to play; then the imposters kill until they're level with the faithful: they win
      await ev(() => { const I = RS.director.imposter; I.H.resumeT = 0.01; });
      await p.waitForFunction(() => RS.director.imposter.phase === 'play', null, { timeout: 30000 }).catch(() => {});
      const par = await ev(() => { const I = RS.director.imposter, live = () => [...I.players.values()].filter(q => q.alive && !q.left), crew = () => live().filter(q => !q.realImp);
        const before = { imps: live().length - crew().length, crew: crew().length }, steps = [];
        while (I.phase === 'play' && crew().length) { const v = crew()[0]; I.send('imDead', { v: v.id, k: I.me, p: [0, 0] }); I.hostCheck(); steps.push(`${live().length - crew().length}v${crew().length}:${I.phase}`); }
        return { before, steps, phase: I.phase, side: I.winMsg && I.winMsg.side, why: I.winMsg && I.winMsg.why }; });
      const impsLeft = got - 1, crewAtEnd = impsLeft;      // (they win the moment the faithful are down to as many as them)
      C.ok(par.side === 'imposter' && par.phase === 'over' && par.steps[par.steps.length - 1] === `${impsLeft}v${crewAtEnd}:over` && par.steps.slice(0, -1).every(s => /:play$/.test(s)), `${tag}: the imposters didn't win at parity: ${JSON.stringify(par)}`);
      // a fresh deal: every imposter thrown out (one at a time), the faithful win only when the last one goes
      const crewWin = await ev(async () => { const I = RS.director.imposter; I.phase = 'waiting'; I.hostDeal(); await new Promise(r => setTimeout(r, 300)); const steps = [];
        for (const id of [...I.roles.imps]) { const q = I.players.get(id); q.alive = false; I.hostCheck(); steps.push(I.phase); }
        return { steps, side: I.winMsg && I.winMsg.side, why: I.winMsg && I.winMsg.why }; });
      C.ok(crewWin.side === 'faithful' && crewWin.steps.filter(s => s === 'over').length === 1 && crewWin.steps[crewWin.steps.length - 1] === 'over', `${tag}: the faithful didn't win (only) when every imposter was out: ${JSON.stringify(crewWin)}`);
      await sleep(1500); if (SHOTS) await p.screenshot({ path: `${SHOTS}/imp${got}-end.png` });
      await p.waitForFunction((n) => (window.__fakes ? window.__fakes.bots : []).filter(x => x.im && x.im.phase === 'over').length === n, N, { timeout: 20000, polling: 500 }).catch(() => {});      // (19 of them on a slow test machine: a moment to hear it)
      const fo = await ev(() => (window.__fakes ? window.__fakes.bots : []).map(x => x.im ? x.im.phase : 'none')), fakeOver = fo.filter(x => x === 'over').length;
      C.ok(fakeOver === N, `${tag}: only ${fakeOver} of ${N} fake players heard the game end: ${fo.slice(0, 6).join(',')}`);
      C.ok(!p.errors.length, `${tag}: page errors: ` + [...new Set(p.errors)].slice(0, 3).join(' | '));
      await p.context().close();
    }
  } finally { await b.close(); await host.close(); }
  return C.fails;
}
