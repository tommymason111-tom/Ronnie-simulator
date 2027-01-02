// A FIRST GAME ON A PHONE'S 4G: into the pub in half the time (it was 70 s here: everybody's model, 50 MB, asked for at once with the 4 MB the place itself needs, and the place
// not begun till they were in). At 390x844. js/latecomers.js, js/ragdoll.js preloadModels, main.js runGame. PARTS= (all of them, unless said):
//   order   a first visit at 9 Mbit/s, PLAY as soon as it's there, FREE ROAM at the pub: the place is begun as soon as its own things are here, next to nobody's
//           model asked for till then, and nothing ever asked for twice. (Only as far as that: the rest is the build, tests/loadstops)
//   menus   a first visit at 9 Mbit/s, nobody pressing anything in the lobby: the picked place's own things are fetched first of all, then who's in its first picture
//   late    everybody in already but two: only who you'd see as it begins is put together there and then, the rest a few ms a frame, out of sight, each in their own place; the two people's files held up: the game begins without them, nobody's ever in it and not drawn, and when they do come they come in from somewhere you can't see
//   host    a room of two, and the host leaves while their squad's still coming in: the rest come in on the new host's
// ROOT_DIR= another copy of the game
import { launch, newPage, startGame, sleep, checker } from './lib/game.mjs';
import { realServer, slow4g } from './lib/realserver.mjs';
import { startRoomHost } from './lib/roomhost.mjs';
import { openMenu, hostRoom, joinRoom, readyUp, pickGame, tapIn, freeRun } from './lib/room.mjs';
const PARTS = (process.env.PARTS || 'order,menus,late,host').split(','), PHONE = { width: 390, height: 844, mobile: true };

async function order(C, menus) {
  const s = await realServer(process.env.ROOT_DIR), b = await launch(); try {
    const x = await b.newContext({ ignoreHTTPSErrors: true, viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }); await x.addInitScript(() => { for (const k of ['rs_nouname', 'rs_nowarm']) sessionStorage.setItem(k, '1'); });
    const p = await x.newPage(); await slow4g(p); await p.goto(s.url, { waitUntil: 'commit' });
    await p.waitForFunction(() => { const b = document.querySelector('.playbtn'); return b && b.checkVisibility() && window.LobbyUI && window.MenuCore && MenuCore.setPick; }, null, { timeout: 60000, polling: 100 });
    await p.evaluate(() => document.querySelector('.playbtn').click()); await p.waitForFunction(() => document.querySelector('#lob .pg.home'), null, { timeout: 30000, polling: 100 }); await sleep(500);
    if (menus) { const first = () => s.log.map(l => l[1]).filter(u => /assets\/items\/.*\.glb|_(rig|body)\.glb/.test(u) && !/ronnie_(rig|body)/.test(u)), t = Date.now(); while (Date.now() - t < 50000 && first().filter(u => /_(rig|body)\.glb/.test(u)).length < 3) await sleep(300);
      const L = first(), i = L.findIndex(u => /_(rig|body)\.glb/.test(u)), late = L.slice(i).filter(u => /items/.test(u)); console.log(`  in the lobby: ${i} of the place's models, then ${L.filter(u => /_(rig|body)\.glb/.test(u)).map(u => u.split('/').pop().replace(/_(rig|body)\.glb/, '')).join(', ')}`);
      C.ok(i > 25, `somebody's model asked for before the place's own things: ${L.slice(0, i + 1).length} files in`); C.ok(!late.length, `the place's own things asked for behind people's models: ${late.length}`); C.ok(L.slice(i, i + 2).some(u => /tommy_(rig|body)/.test(u)), 'Tommy, who is in the first picture, is not one of the first two people asked for'); return; }
    await p.evaluate(() => { MenuCore.setPick('pub', 'roam'); LobbyUI.act.start(); }); const t0 = Date.now(); await p.waitForFunction(() => window.__crashStep === 'loading: place', null, { timeout: 60000, polling: 50 }).catch(() => {});
    const secs = (Date.now() - t0) / 1000, n = new Map(); for (const [, u] of s.log) n.set(u, (n.get(u) || 0) + 1); const people = [...n.keys()].filter(u => /_(rig|body)\.glb$/.test(u)), twice = [...n].filter(([u, k]) => k > 1 && /assets\//.test(u) && !/manifest\.json$/.test(u)).map(([u, k]) => u.split('/').pop() + ' x' + k);
    console.log(`  the pub begun ${secs.toFixed(1)} s after PLAY, ${people.length} people's models asked for by then, ${(s.log.reduce((a, l) => a + l[2], 0) / 1e6).toFixed(1)} MB in all`);
    C.ok(secs < 25, `the pub wasn't begun till ${secs.toFixed(1)} s after PLAY: what's it waiting for?`); C.ok(people.length <= 4, `${people.length} people's models asked for before the pub's own things were in: they share the line`);
    C.ok(!twice.length, 'asked for more than once: ' + twice.slice(0, 5).join(', '));
  } finally { await b.close(); await s.close(); } }

// somebody's file held up till go()
const holdUp = async (p, who) => { let go; const till = new Promise(r => { go = r; }); await p.route(new RegExp(`/(${who.join('|')})_(rig|body)\\.glb`), async (r) => { await till; await r.fallback().catch(() => {}); }); return go; };
async function late(C, b) {
  const HELD = ['joe', 'harry'], p = await newPage(b, { ...PHONE, late: true }), go = await holdUp(p, HELD); await startGame(p, { place: 'pub', mode: 'roam' });
  await p.evaluate(() => { const D = RS.director; RS.renderer.setSize(98, 211, false); window.__ghosts = new Set(); window.__in = [];
    // (looked at every frame's worth: in the cast and not drawn; and whoever's new in it, whether they could be seen there: inside the picture and nothing solid in between)
    const seen = (c) => { const cam = D.g.player.camera; cam.updateMatrixWorld(); const v = c.rag.root.clone(), e = cam.position.clone().setFromMatrixPosition(cam.matrixWorld); const at = (y) => { const q = v.clone().setY(y), n = q.clone().project(cam); if (Math.abs(n.x) > 1.05 || Math.abs(n.y) > 1.05 || n.z > 1) return false;
      const d = q.clone().sub(e); for (const k of D.g.room.colliders) { let t0 = 0, t1 = 1; for (const a of ['x', 'y', 'z']) { if (Math.abs(d[a]) < 1e-9) { if (e[a] < k.min[a] || e[a] > k.max[a]) { t0 = 2; } continue; } let p0 = (k.min[a] - e[a]) / d[a], p1 = (k.max[a] - e[a]) / d[a]; if (p0 > p1) [p0, p1] = [p1, p0]; t0 = Math.max(t0, p0); t1 = Math.min(t1, p1); } if (t0 <= t1 && t0 > 0.001) return false; } return true; }; return [0.35, 1, 1.7].some(at); };
    const L = D.late; if (L) { const a = L.arrive; L.arrive = function (c, ...q) { a.call(this, c, ...q); __in.push([c.id, seen(c)]); }; }
    setInterval(() => { for (const c of D.cast) if (!(c.rag.mesh && c.rag.group.visible)) __ghosts.add(c.id); }, 30); });
  const first = await p.evaluate(() => RS.director.cast.filter(c => !c.rag.turns).map(c => c.id)); let had; const t1 = Date.now(); do { await sleep(500); had = await p.evaluate(() => ({ cast: RS.director.cast.map(c => c.id), ghosts: [...__ghosts], left: RS.director.late ? RS.director.late.left.concat(RS.director.late.c ? [RS.director.late.c.id] : []) : [] })); } while (Date.now() - t1 < 60000 && had.left.some(id => !HELD.includes(id)));
  console.log(`  everybody in but two: ${first.length} put together before it began (${first.join(' ')}), the rest of ${had.cast.length} ${((Date.now() - t1) / 1000).toFixed(0)} s after`); C.ok(first.length <= 8, `${first.length} people put together in one go as it began`); go(); const t0 = Date.now();
  let r; do { await sleep(400); r = await p.evaluate(() => ({ cast: RS.director.cast.map(c => c.id), ghosts: [...__ghosts], in: __in, left: RS.director.late ? RS.director.late.left.length : 0, act: RS.director.cast.filter(c => c.id !== 'tommy' && !c.roamAct).map(c => c.id) })); } while (Date.now() - t0 < 110000 && !HELD.every(h => r.cast.includes(h)));
  console.log(`  FREE ROAM begun with ${had.cast.length}, then ${r.in.map(([id, s]) => id + (s ? ' (IN VIEW)' : '')).join(', ')} in ${((Date.now() - t0) / 1000).toFixed(0)} s`);
  C.ok(had.cast.length >= 10, `the game began with only ${had.cast.join(' ')}`); C.ok(!had.ghosts.length && !r.ghosts.length, `there but not drawn: ${[...had.ghosts, ...r.ghosts].join(' ')}`);
  C.ok(HELD.every(h => r.cast.includes(h)), `never came in: ${HELD.filter(h => !r.cast.includes(h)).join(' ')}`); C.ok(!r.in.some(e => e[1]), `popped up in view: ${r.in.filter(e => e[1]).map(e => e[0]).join(' ')}`);
  C.ok(!r.act.length, `with nothing to do: ${r.act.join(' ')}`); C.ok(!p.errors.length, 'page errors: ' + p.errors.slice(0, 3).join(' | ')); await p.context().close(); }

async function host(C, b) {
  const S = await startRoomHost(), mk = async () => { const p = await newPage(b, { ...PHONE, late: true }); await p.addInitScript(() => sessionStorage.setItem('rs_noup', '1')); return p; }, H = await mk(), G = await mk(); try {
    await openMenu(H, S.url); await openMenu(G, S.url); const code = await hostRoom(H, 'Hosty', 'tommy'); await joinRoom(G, code, 'Guesty', 'ronnie'); await sleep(800); await readyUp(G); await sleep(300); await pickGame(H, 'pub', 'roam');
    for (const p of [H, G]) { await tapIn(p, 240000); await p.evaluate(() => RS.renderer.setAnimationLoop(null)); } await freeRun(G); await H.evaluate(async () => { for (let k = 0; k < 6; k++) { RS.sim(0.1, 1 / 30); await new Promise(r => setTimeout(r, 100)); } }); await sleep(600);
    const had = await G.evaluate(() => RS.director.cast.length), left = await H.evaluate(() => RS.director.late ? RS.director.late.left.length : 0); await H.close(); await G.waitForFunction(() => ronnieMP.net.host, null, { timeout: 90000 });
    let n = 0; const t0 = Date.now(); while (Date.now() - t0 < 120000 && n < 14) { await sleep(500); n = await G.evaluate(() => RS.director.cast.filter(c => c.rag.mesh && c.rag.group.visible).length); }
    console.log(`  the host left with ${left} still to come in and ${had} about on the guest's: ${n} about in the end`); C.ok(left > 3, `the host's squad was in already (${left} to come): nothing tried here`); C.ok(n >= 14, `${n} about after the host left`); const idle = await G.evaluate(() => RS.director.cast.filter(c => c.id !== 'tommy' && !c.roamAct && !c.tillJob).map(c => c.id)); C.ok(!idle.length, `the host left, and with nothing to do: ${idle.join(' ')}`); C.ok(!G.errors.length, 'page errors: ' + G.errors.slice(0, 3).join(' | '));
  } finally { await G.close(); if (S.close) await S.close(); } }

export default async function () {
  const C = checker('firstgame'); if (PARTS.includes('order')) await order(C); if (PARTS.includes('menus')) await order(C, true);
  if (PARTS.includes('late')) { const b = await launch(); try { await late(C, b); } finally { await b.close(); } }
  if (PARTS.includes('host')) { const b = await launch(); try { await host(C, b); } finally { await b.close(); } }
  return C.fails;
}
