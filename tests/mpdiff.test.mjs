// A ROOM'S DIFFICULTY (the owner, 2026-12-06: "it doesn't let you select difficulty on the game modes in multiplayer"):
// Run the Pub's night (QUIET NIGHT 'runpub1' / FRIDAY NIGHT 'runpub' / CUP FINAL 'runpub3') picked by the host from the pause
// menu's GAME MODE, or played again, reaches a guest as the room's 'restart' (or 'warm'). Guests only took a mode that was a
// key of modes.js MODES, so a night (and Free Roam's 'roam0') was dropped: the guest stayed on the old game. Now isMode.
// 1. one game as a guest of a pretend room (light): the host's 'restart' / 'warm' with each night start that night;
// 2. the same page as the host: the pause menu's nights, inside the screen and not overlapping (390x844, then 1280x720),
//    and its START sends the night picked;
// 3. two real games in a room (MPDIFF_FULL=1, heavy): the guest follows the host's nights, PLAY AGAIN keeps it.
import { launch, newPage, startGame, sleep, checker } from './lib/game.mjs';
import { startRoomHost } from './lib/roomhost.mjs';
import { openMenu, hostRoom, joinRoom, readyUp, pickGame, tapIn, ev, freeRun } from './lib/room.mjs';

const night = (p) => ev(p, () => RS.director.running ? RS.director.fullMode + '/' + RS.director.rpDiff : 'not running');
const layout = (p) => ev(p, () => { const els = [...document.querySelectorAll('#pause-mode-list .mp-step [data-v], #pause-mode-list .mp-step .mp-go, #pause-mode-list .mp-step .mp-q')].filter(e => e.getClientRects().length);
  const st = document.querySelector('#pause-mode-list .mp-step'); if (st) st.scrollIntoView({ block: 'end' });      // (the panel's under the cards: scrolled to, as a finger would)
  const R = els.map(e => e.getBoundingClientRect()), bad = [];
  R.forEach((a, i) => { const top = document.elementFromPoint((a.left + a.right) / 2, (a.top + a.bottom) / 2); if (!top || !(els[i] === top || els[i].contains(top))) bad.push('covered: ' + els[i].textContent.trim().slice(0, 16) + ' by ' + (top ? top.id || top.className || top.tagName : 'nothing')); });
  R.forEach((a, i) => { if (a.left < -1 || a.right > innerWidth + 1 || a.bottom > innerHeight + 1) bad.push('off screen: ' + els[i].textContent.trim().slice(0, 16));
    R.forEach((b, j) => { if (j > i && a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1 && !els[i].contains(els[j]) && !els[j].contains(els[i])) bad.push(els[i].textContent.trim().slice(0, 16) + ' x ' + els[j].textContent.trim().slice(0, 16)); }); });
  return { n: els.filter(e => e.dataset.v).length, bad }; });
async function pickNight(H, v) {
  await ev(H, () => { const m = document.getElementById('pause-mode'); if (!m.getClientRects().length) document.getElementById('menu-btn').click(); }); await sleep(600);
  await ev(H, () => document.getElementById('pause-mode').click()); await sleep(600);
  await ev(H, () => { const c = document.querySelector('#pause-mode-list .flip[data-id="runpub"]'); if (!c.classList.contains('sel')) c.click(); }); await sleep(400);
  await ev(H, (v) => document.querySelector(`#pause-mode-list [data-v="${v}"]`).click(), v); await sleep(300);
}
async function readyCard(H, G) {
  await G.waitForFunction(() => document.querySelector('#rc-card.on .rc-ready'), null, { timeout: 20000 }).catch(() => {});
  await ev(G, () => { const r = document.querySelector('#rc-card .rc-ready'); if (r && !r.classList.contains('on')) r.click(); });
  await H.waitForFunction(() => { const g = document.querySelector('#rc-card .rc-go'); return g && !g.disabled; }, null, { timeout: 20000 }).catch(() => {});
  await ev(H, () => { const g = document.querySelector('#rc-card .rc-go'); if (g) g.click(); }); await sleep(3000);
}

export default async function () {
  const C = checker('mpdiff'), b = await launch(); let host = null;
  try {
    // ---------------------------------------------------------------- 1. a guest takes the host's nights
    { const p = await newPage(b, { width: 390, height: 844, mobile: true });
      await startGame(p, { place: 'pub', mode: 'roam' });
      await ev(p, () => { const n = RS.net; RS.renderer.setAnimationLoop(null);
        n.ws = { readyState: 1, send() {}, close() {} }; n.status = 'on'; n.id = 'meeeeeee'; n.code = 'TEST'; n.host = false; n.hostId = 'hosttttt'; n.char = 'lewis';
        n.handle({ t: 'join', id: 'hosttttt', name: 'HOST', host: 1 }); });
      for (const [t, mode] of [['restart', 'runpub3'], ['restart', 'runpub1'], ['restart', 'runpub'], ['warm', 'runpub3'], ['restart', 'roam0']]) {
        const got = await ev(p, async ([t, mode]) => { const n = RS.net, pl = n.players.get('hosttttt'); if (pl) pl.host = true;
          if (t === 'warm') { RS.newGame('roam'); RS.sim(0.2, 1 / 30); }
          n.handle({ t, f: 'hosttttt', mode }); if (t === 'restart') for (let i = 0; i < 600 && RS.director.fullMode !== mode; i++) await new Promise(r => setTimeout(r, 100));      // (its people made first, playing on)
          for (let i = 0; i < 6; i++) RS.sim(1 / 30, 1 / 30);
          return t === 'warm' ? RS.warm() : RS.director.fullMode + '/' + RS.director.rpDiff + '/' + RS.director.noNpc; }, [t, mode]);
        const want = t === 'warm' ? mode : mode === 'roam0' ? 'roam0/' : mode + '/' + (mode === 'runpub' ? 2 : +mode.slice(6)) + '/false';
        C.ok(t === 'warm' ? got === want : got.startsWith(want), `a guest given the host's '${t}' of ${mode} plays ${got}`);
      }
      // ---------------------------------------------------------------- 2. the host's pause menu: the nights, then START sends the one picked
      await ev(p, () => { const n = RS.net; n.host = true; n.hostId = n.id; const pl = n.players.get('hosttttt'); if (pl) pl.host = false; window.__sent = []; const s0 = n.send.bind(n); n.send = (m) => { __sent.push(m); return s0(m); }; RS.newGame('runpub'); RS.sim(0.2, 1 / 30); });
      await pickNight(p, 'runpub3');
      for (const [width, height] of [[390, 844], [1280, 720]]) { await p.setViewportSize({ width, height }); await sleep(500);
        const l = await layout(p); if (process.env.SHOTS) await p.screenshot({ path: `${process.env.SHOTS}/pause-${width}.png` }); C.ok(l.n === 3 && !l.bad.length, `${width}x${height}: the pause menu's nights: ${JSON.stringify(l)}`); }
      await ev(p, () => document.querySelector('#pause-mode-list .mp-go').click()); await sleep(500);
      const sent = await ev(p, () => __sent.filter(m => m.t === 'rcheck' || m.t === 'restart').map(m => m.t + ':' + m.mode));
      C.ok(sent.some(s => /:runpub3$/.test(s)), `the host's START didn't send CUP FINAL: ${sent}`);
      C.ok(!p.errors.length, 'page errors: ' + [...new Set(p.errors)].slice(0, 3).join(' | '));
      await p.close(); }

    // ---------------------------------------------------------------- 3. two real games (heavy: MPDIFF_FULL=1)
    if (process.env.MPDIFF_FULL === '1') {
      host = await startRoomHost();
      const H = await newPage(b, { width: 900, height: 560 }), G = await newPage(b, { width: 390, height: 844, mobile: true });
      await openMenu(H, host.url); await openMenu(G, host.url);
      const code = await hostRoom(H, 'Hosty', 'tommy'); await joinRoom(G, code, 'Guesty', 'ronnie'); await sleep(1200);
      await readyUp(G); await sleep(400);
      await pickGame(H, 'pub', 'runpub3');
      await tapIn(H); await freeRun(H); await tapIn(G); await freeRun(G); await sleep(1500);
      C.ok(await night(G) === 'runpub3/3', `the guest didn't start the host's CUP FINAL: host ${await night(H)}, guest ${await night(G)}`);
      await pickNight(H, 'runpub1'); await ev(H, () => document.querySelector('#pause-mode-list .mp-go').click()); await readyCard(H, G);
      C.ok(await night(H) === 'runpub1/1' && await night(G) === 'runpub1/1', `QUIET NIGHT: host ${await night(H)}, guest ${await night(G)}`);
      await ev(H, () => document.getElementById('over-again').click()); await readyCard(H, G);
      C.ok(await night(G) === 'runpub1/1' && await night(H) === 'runpub1/1', `PLAY AGAIN lost the night: host ${await night(H)}, guest ${await night(G)}`);
      for (const p of [H, G]) C.ok(!p.errors.length, 'page errors: ' + [...new Set(p.errors)].slice(0, 3).join(' | '));
    }
  } finally { await b.close(); if (host) await host.close(); }
  return C.fails;
}
