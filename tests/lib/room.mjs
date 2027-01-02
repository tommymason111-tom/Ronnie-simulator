// Getting several real games into one room through the real menus: openMenu(page, relayUrl), hostRoom(page, name, char)
// -> code, joinRoom(page, code, name, char), readyUp(page), pickGame(hostPage, place, mode), tapIn(page) (through the
// intro and PLAY into the game). Used by the many-player tests (lobby20, churn).
import { sleep } from './game.mjs';

export const ev = (p, f, a) => p.evaluate(f, a);
export async function openMenu(p, relay, extra = '') {
  await p.goto('http://game.local/index.html?relay=' + encodeURIComponent(relay) + extra, { timeout: 240000, waitUntil: 'domcontentloaded' });
  await p.waitForFunction(() => !!(document.querySelector('.playbtn') && window.ronnieMenu), null, { timeout: 120000, polling: 300 }); await sleep(600);
}
// title -> MULTIPLAYER -> name -> character (left on the HOST / JOIN screen)
export async function namePick(p, name, char) {
  await ev(p, () => document.querySelector('.playbtn').click()); await sleep(300); await ev(p, () => document.querySelector('#pick-multi').click()); await sleep(300);
  await ev(p, ([n, c]) => { localStorage.setItem('rs_uname', n); const m = document.querySelector(`#char-grid .mate[data-id="${c}"]`); if (m) m.click(); }, [name, char]);
  await ev(p, () => document.querySelector('#char-next').click()); await sleep(300);
}
export async function hostRoom(p, name, char) {
  await namePick(p, name, char);
  await ev(p, () => document.querySelector('#mp-host2').click());
  await p.waitForFunction(() => window.ronnieMP && ronnieMP.net && ronnieMP.net.status === 'on' && document.querySelector('.screen.on[data-s="room"]'), null, { timeout: 120000, polling: 300 });
  return ev(p, () => ronnieMP.net.code);
}
export async function joinRoom(p, code, name, char) {
  await namePick(p, name, char);
  await ev(p, (c) => { document.querySelector('#mp-code2').value = c; document.querySelector('#mp-join2').click(); }, code);
  // (turned away, as anybody can be on a machine too busy to answer in time: it says why on the page, and it's asked again, as they would)
  const inRoom = () => window.ronnieMP && ronnieMP.net && ronnieMP.net.status === 'on' && document.querySelector('.screen.on[data-s="room"]');
  for (let i = 0; i < 4; i++) { if (await p.waitForFunction(inRoom, null, { timeout: 40000, polling: 300 }).then(() => true, () => false)) return;
    console.log(`  (${name} isn't in the room yet, asking again: ${JSON.stringify(await ev(p, () => ({ says: (document.querySelector('#mp-status2') || {}).textContent, on: (document.querySelector('.screen.on') || { dataset: {} }).dataset.s, net: window.ronnieMP && ronnieMP.net && ronnieMP.net.status })))})`);
    await ev(p, (c) => { if (window.ronnieMP && ronnieMP.net && ronnieMP.net.status === 'on') return; document.querySelector('#mp-code2').value = c; document.querySelector('#mp-join2').click(); }, code); }
  throw new Error(`${name} never got into room ${code}`);
}
// (the host's page has heard everybody's READY: what they'd see, WAITING FOR 1 gone from PLAY, before they tap it. A slow one can take seconds over it)
export const allReady = (H, timeout = 60000) => H.waitForFunction(() => !MenuCore.waiting().length, null, { timeout, polling: 100 }).then(() => true, () => false);
export const readyUp = (p, on = true) => ev(p, (on) => { if (!!ronnieMP.ready !== on) document.querySelector('#room-ready').click(); }, on);
const SUB = { bulkoff: 'eatoff', bulkoffr: 'eatoff', imposter: 'imposter', imposter2: 'imposter', runpub1: 'runpub', runpub: 'runpub', runpub3: 'runpub', roam: 'roam', roam0: 'roam', snd: 'snd', gungame: 'snd' };      // (a game's variant: a choice in its STEP 2)
// the host: CHOOSE THE GAME -> place -> mode -> (the ready screen); press START with go = true
export async function pickGame(H, place, mode, go = true) {
  await ev(H, () => document.querySelector('#room-go').click()); await sleep(300);
  await ev(H, (pl) => { document.querySelector(`.scene[data-id="${pl}"]`).click(); document.querySelector('.screen[data-s="place"] .bigbtn').click(); }, place); await sleep(400);
  if (await ev(H, () => !!document.querySelector('.screen.on[data-s="ready"]'))) { if (go) await ev(H, () => document.getElementById('go').click()); return; }      // (a place with the one game: no choosing)
  const card = SUB[mode] || mode;
  for (let k = 0; k < 4 && !(await ev(H, (m) => { const f = document.querySelector(`.flip[data-id="${m}"]`); return f && f.classList.contains('sel'); }, card)); k++) { await ev(H, (m) => document.querySelector(`.flip[data-id="${m}"]`).click(), card); await sleep(300); }
  if (SUB[mode]) await ev(H, (m) => document.querySelector(`#mode-grid .mp-step [data-v="${m}"]`).click(), mode);
  await sleep(300);
  await ev(H, () => document.querySelector('.screen[data-s="mode"] .bigbtn').click()); await sleep(400);
  if (go) await ev(H, () => document.getElementById('go').click());
}
// through the intro and PLAY into the running game
export const tapIn = (p, timeout = 240000) => p.waitForFunction(() => { const st = document.getElementById('start'), g = window.RS && document.body.classList.contains('ready') && st && st.classList.contains('gone');
  if (g) { const bt = document.querySelector('#play-flat'); if (bt && bt.offsetParent) bt.click(); } return g && RS.director && RS.director.running; }, null, { timeout, polling: 700 }).catch(async (e) => { throw new Error(String(e.message || e).split('\n')[0] + ' ' + await stuckAt(p)); });
// where a page that never got in had got to (the last things it marked, what it's waiting for, how busy it is)
export async function stuckAt(p) { const s = () => p.evaluate(async () => { const t0 = performance.now(); let n = 0; while (performance.now() - t0 < 2000) { await new Promise(r => setTimeout(r)); n++; } const st = document.getElementById('start');
  return JSON.stringify({ made: window.__readyNow && window.__readyNow(), breaths: window.__turns, up: window.__upStats && { ...window.__upStats, bad: [...(window.__upStats.bad || [])] }, ready: document.body.classList.contains('ready'), gone: !!st && st.classList.contains('gone'), rs: !!window.RS, run: !!(window.RS && RS.director && RS.director.running), step: window.__crashStep || null, going: !!(window.MenuCore && MenuCore.going()), waiting: window.MenuCore ? MenuCore.waiting().length : -1, screen: (document.querySelector('.screen.on') || { dataset: {} }).dataset.s, net: window.ronnieMP && ronnieMP.net && { open: !!(ronnieMP.net.ws && ronnieMP.net.ws.readyState === 1), host: ronnieMP.net.host, n: ronnieMP.net.players && ronnieMP.net.players.size }, marks: performance.getEntriesByType('mark').slice(-16).map(m => m.name + '@' + (m.startTime / 1000).toFixed(1)), now: +(performance.now() / 1000).toFixed(1), turns: n, vis: document.visibilityState, focus: document.hasFocus() }); });
  return Promise.race([s().catch(e => String(e).slice(0, 120)), new Promise(r => setTimeout(() => r('the page is too busy to say'), 20000))]); }
// a game that isn't on screen still runs (the test browser holds back a page's frames when it isn't the front one)
export const freeRun = (p) => ev(p, () => { if (window.__freeRun) return; window.__freeRun = setInterval(() => { try { if (!RS.__noFree) RS.sim(0.1, 1 / 30); } catch (e) {} }, 100); RS.renderer.setAnimationLoop(null); });
