// NOBODY'S A BLACK SHAPE (the owner's iPad, 2026-12-22: Ronnie at Date Night solid black, head to foot, everyone else right). Every
// person's own pixels read (tests/lib/lit.js), in the game and in the lobby, after each order the 3D pictures can come and go in.
// Upright phone. BB= picks the parts:
//   date    Date Night, out to the menus, Date Night again: Ronnie's model only comes once the evening's started, and his skin was let go of
//           as it ended (memory.js freeGame), so from the second evening on he was black. This is the one that caught the owner out
//   who     a game as each of BB_WHO, out, and straight back in (PLAY pressed the moment the menus are up, their lobby body still
//           coming, or half put away), then the menus again: them and everybody else, both games and the lobby
//   lost    the lobby's graphics taken away by the phone and given back, then a game
//   net     the safety net on its own: a skin let go of behind the game's back is read again, never left black
// Default: date,who,lost,net with BB_WHO=ronnie,chloe,dylan (BB_WHO=all: all fifteen). As a host and a guest: lobbyroute.test.mjs
import fs from 'fs'; import path from 'path';
import { launch, sleep, checker, ROOT } from './lib/game.mjs';
import { phonePage, soloMenus } from './lib/memsweep.mjs';
const PARTS = (process.env.BB || 'date,who,lost,net').split(','), ALL = ['ronnie', 'tommy', 'aidan', 'aidanw', 'alfie', 'ben', 'chloe', 'connor', 'dylan', 'ethan', 'harry', 'ian', 'lewis', 'noah', 'oliver'];
const WHO = process.env.BB_WHO === 'all' ? ALL : (process.env.BB_WHO || 'ronnie,chloe,dylan').split(','), LIT = fs.readFileSync(path.join(path.dirname(new URL(import.meta.url).pathname), 'lib/lit.js'), 'utf8');
const NEW = fs.existsSync(path.join(ROOT, 'js/lobbyui.js'));      // (the menus before the lobby, too: the same test on the live game)
const started = (p) => p.waitForFunction(() => window.RS && document.body.classList.contains('ready') && !document.querySelector('#loadscreen.on'), null, { timeout: 240000 });
const EASY = NEW ? 'grid' : 'pub';      // (the old menus' map list has no test grid to click: the pub there)
async function open(b) { const p = await phonePage(b, { dsf: 1 }); await p.addInitScript(() => { sessionStorage.setItem('rs_dev', '1'); localStorage.setItem('rs_uname', 'big_ron'); }); await p.addInitScript({ content: LIT }); await p.goto('http://game.local/index.html'); await sleep(1500); if (NEW) { await p.evaluate(() => document.querySelector('.playbtn').click()); await sleep(1200); } return p; }
async function play(p, place, mode, ch) {
  if (NEW) await p.evaluate(([pl, md, ch]) => { if (ch) MenuCore.setChar(ch); MenuCore.setPick(pl, md); LobbyUI.act.start(); }, [place, mode, ch]); else { await soloMenus(p, place, mode); if (ch && ch !== 'ronnie') await p.evaluate(async (c) => { const a = RS.net.makeAvatar({ id: 'bb_' + c, char: c, name: '' }); window.__asWho = a; for (let i = 0; i < 200 && !(a && ((a.rag && a.rag.mesh) || (a.c && a.c.rag && a.c.rag.mesh))); i++) { RS.sim(1 / 30); await new Promise(r => setTimeout(r, 50)); } }, ch);      // (on your own the menus have no character to pick: one of them stood in the game instead, made the way a room's players are)
    }
  await started(p); await p.evaluate(() => { const b = document.getElementById('play-flat'); if (b) b.click(); }); await sleep(2500);
}
const out = async (p) => { await p.evaluate(() => { try { if (window.__asWho) window.__asWho.dispose(); } catch (e) { /* gone with the game */ } window.__gameExit(window.LobbyUI ? 'lobby' : 'title'); }); await p.waitForFunction(() => !window.RS && document.querySelector('#start .screen.on'), null, { timeout: 60000 }); };
const settle = (p, n = 30) => p.evaluate((n) => { for (let i = 0; i < n; i++) RS.sim(1 / 30); }, n).catch(() => {});
async function look(C, p, what, want) {
  await settle(p); let L = await p.evaluate(() => { const L = __lit(); return { L, bad: __black() }; }); C.ok(L.L.length, `${what}: nobody there to look at`); C.ok(!L.bad.length, `${what}: BLACK: ${L.bad.map(o => `${o.who} (skin ${o.skin}, seen ${o.mean}, on the chip ${o.up})`).join(', ')}`);
  if (want) C.ok(L.L.some(o => o.who === want), `${what}: ${want} isn't there (${L.L.map(o => o.who).join()})`); console.log(`  blackbody ${what}: ${L.L.map(o => `${o.who} ${o.skin}/${o.mean}`).join(', ')}`); return L;
}
async function lobby(C, p, what) { if (!NEW) return; const ok = await p.waitForFunction(() => { const T = LobbyUI.three(); return T && T.men.size && [...T.men.values()].every(m => m.up); }, null, { timeout: 60000 }).then(() => true, () => false); C.ok(ok, `${what}: nobody ever stood up in the lobby in 3D`); if (!ok) return; await sleep(400); const v = await p.evaluate(() => { const T = LobbyUI.three(); return [...T.men.keys()].map(id => [id, T.lit(id)]); }); C.ok(v.every(x => x[1] >= 10), `${what}: BLACK in the lobby: ${JSON.stringify(v)}`); }

const DO = {
  async date(C, b) { const p = await open(b); for (let n = 1; n <= 2; n++) { await play(p, 'restaurant', 'date'); await p.waitForFunction(() => { RS.sim(1 / 30); const d = RS.director.date; return d && d.ron && d.ron.rag && d.ron.rag.mesh; }, null, { timeout: 90000, polling: 200 }).catch(() => {}); await look(C, p, `Date Night, evening ${n}`, 'date ron'); if (process.env.SHOT_DIR) await p.screenshot({ path: `${process.env.SHOT_DIR}/date${n}.png` }); if (n < 2) { await out(p); await sleep(5000); } } C.ok(!p.errors.length, 'date: ' + [...new Set(p.errors)].slice(0, 3).join(' | ')); await p.close(); },
  async who(C, b) { for (const ch of WHO) { const p = await open(b); await play(p, EASY, 'roam', ch); await look(C, p, `as ${ch}, first game`); await out(p); await play(p, EASY, 'roam', ch); await look(C, p, `as ${ch}, straight back in`); await out(p); await lobby(C, p, `as ${ch}, after two games`); await play(p, EASY, 'roam', ch); await look(C, p, `as ${ch}, third game, from the lobby`); C.ok(!p.errors.length, ch + ': ' + [...new Set(p.errors)].slice(0, 3).join(' | ')); await p.close(); } },
  async lost(C, b) { if (!NEW) return; const p = await open(b); await lobby(C, p, 'first thing'); await p.evaluate(() => { const c = document.getElementById('lob3'), x = c.getContext('webgl2').getExtension('WEBGL_lose_context'); x.loseContext(); setTimeout(() => { try { x.restoreContext(); } catch (e) { /* made again instead */ } }, 400); }); await sleep(2500); await lobby(C, p, 'after the graphics came back'); await play(p, EASY, 'roam', 'ronnie'); await look(C, p, 'a game after the graphics came back'); await p.close(); },
  async net(C, b) { const p = await open(b); await play(p, EASY, 'roam', 'ronnie'); await settle(p);
    // (off: nobody on camera from the moment it goes until they're looked at, so the look is the first time they're drawn. Tommy happened to be off to one
    // side on GitHub, and his first frame was solid black: left to luck, this only failed now and then)
    const drop = (off) => p.evaluate((off) => { const S = new Set(); RS.scene.traverse(o => { for (const m of [].concat(o.material || [])) if (m.map && m.map.userData.lum) { S.add(m.map); if (m.normalMap && m.normalMap.isDataTexture) S.add(m.normalMap); if (off && o.__was === undefined) { o.__was = o.layers.mask; o.layers.set(20); } } }); for (const t of S) { t.dispose(); t.needsUpdate = true; } return S.size; }, off);
    C.ok(await drop(false) > 0, 'net: no skins to let go of'); await settle(p, 3); await sleep(4000); await look(C, p, 'every skin let go of behind its back');
    await drop(true); await settle(p, 3); await sleep(1500); await look(C, p, 'every skin let go of with nobody on camera');
    await p.evaluate(() => RS.scene.traverse(o => { if (o.__was !== undefined) { o.layers.mask = o.__was; delete o.__was; } }));
    const soft = await p.waitForFunction(() => { let n = 0; RS.scene.traverse(o => { for (const m of [].concat(o.material || [])) if (m.map && m.map.userData.lum && m.map.userData.stand === 1) n++; }); return !n; }, null, { timeout: 90000, polling: 500 }).then(() => true, () => false); C.ok(soft, 'net: somebody was left with only the little copy of their skin'); await look(C, p, 'and their real skins back'); await p.close(); },
};
export default async () => { const C = checker('blackbody'), b = await launch(); try { for (const k of PARTS) await DO[k](C, b); } finally { await b.close(); } return C.fails; };
