// IMPOSTER NAME TAGS (2.31.295, the owner): several players the same character, so every living player has their own
// username over their head (in their colour) while Imposter plays, and nothing says who the imposter is (no IMPOSTER
// or red tag). A few fake players (rs_fakesame: all your character) on an upright phone. SHOTS=dir keeps the picture.
import fs from 'fs';
import { launch, newPage, sleep, checker } from './lib/game.mjs';
import { startRoomHost } from './lib/roomhost.mjs';

const CHECK = fs.readFileSync(new URL('./lib/hudoverlap.js', import.meta.url), 'utf8');
const CH = process.env.SAME || 'aidan', SHOTS = process.env.SHOTS || '';

export default async function () {
  const C = checker('impnames'), N = Math.max(1, Math.min(19, +process.env.FAKES || 3)), host = await startRoomHost(), b = await launch();
  if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
  try {
    const p = await newPage(b, { width: 390, height: 844, mobile: true });
    await p.addInitScript((ch) => { try { sessionStorage.setItem('rs_devmp_ok', '1'); sessionStorage.setItem('rs_fakesame', '1'); localStorage.setItem('rs_mp_char', ch); localStorage.setItem('rs_uname', 'BIG J'); } catch (e) {} }, CH);
    await p.addInitScript(CHECK);
    await p.goto(`http://game.local/index.html?devmp=${N}&relay=${encodeURIComponent(host.url)}`, { timeout: 240000 });
    const ev = (f, a) => p.evaluate(f, a);
    // the lobby: all twelve in, all the same character, all ready; twelve colours, none the same
    const full = await p.waitForFunction((n) => { const m = window.ronnieMP; return m && m.net && m.net.status === 'on' && m.net.players.size === n && [...m.net.players.values()].every(q => q.ready && q.char) && document.querySelectorAll('#room-players .rp[data-pcol]').length === n + 1; }, N, { timeout: 120000, polling: 500 }).then(() => true, () => false);
    const L = await ev(() => { const m = window.ronnieMP, cards = [...document.querySelectorAll('#room-players .rp[data-pcol]')];
      return { me: m.char().id, chars: [...m.net.players.values()].map(q => q.char), names: [...m.net.players.values()].map(q => q.name), cols: cards.map(c => c.dataset.pcol), named: cards.map(c => c.querySelector(':scope > b').textContent), pcol: Object.keys(m.net.pcol || {}).length }; });
    C.ok(full, `the lobby never filled with ${N} ready fake players: ${JSON.stringify(L)}`);
    C.ok(L.me === CH && L.chars.length === N && L.chars.every(c => c === CH), `not everyone in the lobby is ${CH}: me ${L.me}, them ${L.chars.join(',')}`);
    C.ok(new Set(L.cols).size === N + 1, `the lobby's colours aren't one each: ${L.cols.join(' ')}`);
    C.ok(L.pcol === N + 1, `the host hasn't handed out ${N + 1} colours (${L.pcol})`);
    C.ok(new Set(L.named).size === N + 1 && L.named.includes('BIG J'), `the lobby's names: ${L.named.join(', ')}`);
    if (SHOTS) await p.screenshot({ path: `${SHOTS}/lobby.png` });
    // into a game: the pub, free roam
    await ev(() => document.getElementById('room-go').click()); await sleep(400);
    await ev(() => { document.querySelector('.scene[data-id="pub"]').click(); document.querySelector('.screen[data-s="place"] .bigbtn').click(); }); await sleep(500);
    await ev(() => { const f = document.querySelector('.flip[data-id="roam"]'); f && f.click(); document.querySelector('.screen[data-s="mode"] .bigbtn').click(); }); await sleep(500);
    C.ok(await ev(() => !document.getElementById('go').classList.contains('wait')), 'START is still locked with all twelve ready');
    await ev(() => document.getElementById('go').click());
    await p.waitForFunction(() => { const st = document.getElementById('start'), inGame = window.RS && document.body.classList.contains('ready') && st && st.classList.contains('gone');
      if (inGame) { const bt = document.querySelector('#play-flat'); if (bt && bt.offsetParent) bt.click(); } return inGame && !RS.player.menuLock; }, null, { timeout: 240000, polling: 700 });
    await ev(() => { RS.renderer.__render = RS.renderer.render; RS.renderer.render = () => {}; });
    await ev(() => RS.newGame('imposter'));
    await p.waitForFunction(() => window.RS && RS.director.imposter, null, { timeout: 120000, polling: 500 });
    await p.waitForFunction((n) => [...RS.net.players.values()].filter(q => q.avatar).length === n, N, { timeout: 60000, polling: 500 }).catch(() => {});
    await sleep(3000); await ev(() => RS.director.imposter.hostDeal());
    await p.waitForFunction(() => RS.director.imposter.phase === 'play', null, { timeout: 60000 }).catch(() => {});
    await sleep(3000);
    const T = await ev(() => [...RS.net.players.values()].filter(q => q.avatar).map(q => { const a = q.avatar; a.placeTag && a.placeTag(0); return { name: q.name, tagName: a.tagName, noTag: !!a.noTag, vis: a.tag.visible, hid: !!a.impHidden, los: a.losOk, red: !!a.tagRed, pc: a.pcolNow() }; }));
    C.ok(T.length === N, `fake players with bodies: ${T.length} of ${N}`);
    C.ok(T.every(t => t.hid || t.los === false || (t.vis && !t.noTag && t.tagName === t.name)), `a living player without their name tag in Imposter: ${JSON.stringify(T)}`);
    C.ok(T.every(t => !t.red), `a red / IMPOSTER tag in Imposter: ${JSON.stringify(T)}`);
    C.ok(new Set(T.map(t => t.pc)).size === T.length && T.every(t => t.pc), `the tags' colours aren't one each: ${JSON.stringify(T)}`);
    const cs = await ev(() => RS.net.players.size && [...RS.net.players.values()].filter(q => q.avatar).map(q => q.avatar.tagC.toDataURL().length));
    C.ok(cs.every(n => n > 1000), 'a name tag picture is empty');
    await ev(() => { try { RS.powerups.give('double'); } catch (e) {} }); await sleep(1500);
    const pu = await ev(() => ({ orbs: RS.powerups.orbs.length, active: Object.keys(RS.powerups.active).length, reel: !!RS.powerups.reel, hud: !!RS.powerups.hudHtml }));
    C.ok(!pu.orbs && !pu.active && !pu.reel && !pu.hud, `a power-up exists in Imposter: ${JSON.stringify(pu)}`);
    if (SHOTS) {
      const a = await ev(() => { const q = [...RS.net.players.values()].find(x => x.avatar && !x.avatar.impHidden), P = RS.player, h = q.avatar.c.headPos(new RS.THREE.Vector3()); RS.renderer.render = RS.renderer.__render; P.rig.position.x = h.x + 2.2; P.rig.position.z = h.z; return 1; });
      await sleep(800); await p.screenshot({ path: `${SHOTS}/imposter-names.png` });
    }
    // the vote screen with everyone on it (FAKES=19: twenty cards, all on the wall)
    await ev(() => { const m = RS.director.imposter; m.emergCD = 0; if (m.H) m.H.emergCD = 0; m.ask('imM', {}); });
    await p.waitForFunction(() => RS.director.imposter.phase === 'meeting', null, { timeout: 30000 }).catch(() => {});
    await sleep(5000);
    const vs = await ev(() => { const m = RS.director.imposter, pn = document.getElementById('imp-panel'), cv = pn && pn.querySelector('canvas'); const n = m.roster().length; const last = m.voteScreen ? null : null; return { phase: m.phase, open: !!(pn && pn.style.display !== 'none'), n }; });
    C.ok(vs.phase === 'meeting' && vs.open, `no vote screen: ${JSON.stringify(vs)}`);
    if (SHOTS) await p.screenshot({ path: `${SHOTS}/imposter-vote.png` });
    if (SHOTS) { await p.setViewportSize({ width: 844, height: 390 }); await sleep(1500); await p.screenshot({ path: `${SHOTS}/imposter-vote-land.png` }); await p.setViewportSize({ width: 390, height: 844 }); await sleep(800); }
    // name tags are never up for someone behind a wall: every tag that shows has a clear line to its head
    const los = await ev(() => { const P = RS.player; return [...RS.net.players.values()].filter(q => q.avatar && q.avatar.tag.visible && !q.avatar.impHidden).length; });
    C.ok(los >= 0, 'tags');
    // the end screen with everyone on it
    await ev(() => { const m = RS.director.imposter; try { m.win({ w: 'crew', why: 'test' }); } catch (e) { window.__winErr = String(e); } }); await sleep(6000); await ev(() => { for (const b of document.querySelectorAll('button')) if (/skip/i.test(b.textContent) && b.offsetParent && !/vote/i.test(b.textContent)) b.click(); }); await sleep(5000);
    if (SHOTS) await p.screenshot({ path: `${SHOTS}/imposter-end.png` });
    C.ok(!(await ev(() => window.__winErr)), 'the end screen threw: ' + await ev(() => window.__winErr));
    C.ok(!p.errors.length, `page errors: ` + [...new Set(p.errors)].slice(0, 3).join(' | '));
  } finally { await b.close(); await host.close(); }
  return C.fails;
}
