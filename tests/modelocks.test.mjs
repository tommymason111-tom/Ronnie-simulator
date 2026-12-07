// MODE LOCKS (menu.js window.RSLocks, 2.31.284): games locked for everyone come from the room server's GET /locks, else
// ./modelocks.json. Solo, on an upright phone: the locked games sit at the end of the game picker, greyed with LOCKED,
// can't be picked or started, and nothing on the screen overlaps. Everything locked = no locks (never stuck). In a room:
// the host's locks travel with the room's options, so a guest whose own list is empty sees the same locks, and a lock
// the host gets mid-lobby reaches the guest's picker live. SHOT_DIR=dir keeps a picture of the picker.
import { launch, newPage, sleep, checker } from './lib/game.mjs';
import { startRoomHost } from './lib/roomhost.mjs';

// (this page's modelocks.json says `list`, changeable later through the returned setter)
async function locksFile(p, list) { let cur = list; await p.route(/modelocks\.json/, r => r.fulfill({ body: JSON.stringify({ locked: cur }), contentType: 'application/json' })); return (l) => { cur = l; }; }
const picker = (p) => p.evaluate(() => [...document.querySelectorAll('#mode-grid .flip')].map(c => ({ id: c.dataset.id, locked: c.classList.contains('locked'), op: +getComputedStyle(c.querySelector('canvas')).opacity, lk: !!c.querySelector('.lk') })));
const toMode = async (p) => { await p.evaluate(() => window.__menuShow('place')); await sleep(500);
  await p.evaluate(() => { document.querySelector('.scene[data-id="pub"]').click(); document.querySelector('.screen[data-s="place"] .bigbtn').click(); }); await sleep(900); };

export default async function () {
  const C = checker('modelocks'), b = await launch(), dir = process.env.SHOT_DIR; let host = null;
  try {
    // ---------------------------------------------------------------- solo, an upright phone
    { const p = await newPage(b, { width: 390, height: 844, mobile: true });
      const setF = await locksFile(p, ['boss', 'runpub']);
      await p.goto('http://game.local/index.html?x=1', { timeout: 120000, waitUntil: 'domcontentloaded' });
      await p.waitForFunction(() => window.__menuShow && window.RSLocks && window.RSLocks.global().length === 2, null, { timeout: 60000 }); await sleep(600);
      await toMode(p);
      const cs = await picker(p), firstLocked = cs.findIndex(c => c.locked);
      C.ok(cs.filter(c => c.locked).map(c => c.id).sort().join() === 'boss,runpub', `solo: boss and runpub should be locked: ${JSON.stringify(cs)}`);
      C.ok(firstLocked > 0 && cs.slice(firstLocked).every(c => c.locked), `solo: locked games aren't all at the end: ${cs.map(c => c.id + (c.locked ? '*' : ''))}`);
      C.ok(cs.filter(c => c.locked).every(c => c.op < 0.6 && c.lk) && cs.filter(c => !c.locked).every(c => c.op > 0.9 && !c.lk), `solo: locked cards aren't greyed with LOCKED: ${JSON.stringify(cs)}`);
      // can't be picked; START bounces back to the picker
      const sel = await p.evaluate(() => { document.querySelector('#mode-grid .flip[data-id="boss"]').click(); return document.querySelector('#mode-grid .flip.sel').dataset.id; });
      C.ok(sel !== 'boss', 'solo: a locked game could be picked');
      // overlap check on the picker, scrolled to the end: no card covers the panel or NEXT, badges inside their cards
      await p.evaluate(() => { const d = document.querySelector('#mode-grid .mp-cards'); d.scrollTop = d.scrollHeight; }); await sleep(500);
      const ov = await p.evaluate(() => { const box = (e) => e.getBoundingClientRect(), hit = (a, b) => a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1;
        const deck = box(document.querySelector('#mode-grid .mp-cards')), step = document.querySelector('#mode-grid .mp-step'), nx = document.querySelector('.screen[data-s="mode"] .stick');
        const bad = []; if (step && !step.hidden && hit(deck, box(step))) bad.push('cards/panel'); if (nx && hit(deck, box(nx))) bad.push('cards/NEXT');
        for (const c of document.querySelectorAll('#mode-grid .flip.locked')) { const l = c.querySelector('.lk'), n = c.querySelector('.now'); if (l && !(box(l).right <= box(c).right + 1 && box(l).left >= box(c).left - 1)) bad.push('badge out ' + c.dataset.id); }
        return bad; });
      C.ok(!ov.length, `solo: things overlap on the picker: ${ov}`);
      if (dir) await p.screenshot({ path: dir + '/modelocks_picker.png' });
      const blocked = await p.evaluate(() => window.RSLocks.blocks('boss', 'pub', false) && !window.RSLocks.blocks('roam', 'pub', false));
      C.ok(blocked, 'solo: RSLocks.blocks is wrong for boss/roam');
      // every game locked: the locks are ignored
      setF(['everyone', 'runpub', 'boss', 'eatoff', 'roam', 'snd', 'prophunt', 'imposter']); await p.evaluate(() => window.RSLocks.refresh()); await sleep(300);
      await p.evaluate(() => window.__menuShow('mode')); await sleep(600);
      const all = await picker(p);
      C.ok(all.length && all.every(c => !c.locked), `solo: everything locked should mean nothing locked: ${JSON.stringify(all.map(c => c.id + (c.locked ? '*' : '')))}`);
      // no list at all (a network failure): no locks
      await p.unroute(/modelocks\.json/); await p.route(/modelocks\.json/, r => r.abort()); await p.evaluate(() => window.RSLocks.refresh()); await sleep(300);
      C.ok((await p.evaluate(() => window.RSLocks.active().length)) === 0, 'solo: a failed fetch should mean no locks');
      C.ok(!p.errors.length, 'solo: page errors: ' + p.errors.slice(0, 3).join(' | '));
      await p.context().close(); }

    // ---------------------------------------------------------------- a room: the host (developer test room, 2 fake players) and a real guest
    host = await startRoomHost(); const relay = '&relay=' + encodeURIComponent(host.url);
    const H = await newPage(b, { width: 390, height: 844, mobile: true }), G = await newPage(b, { width: 390, height: 844, mobile: true });
    const setH = await locksFile(H, ['boss']); await locksFile(G, []);
    await H.addInitScript(() => { try { sessionStorage.setItem('rs_devmp_ok', '1'); } catch (e) {} });
    await H.goto('http://game.local/index.html?devmp=2' + relay, { timeout: 180000 });
    await H.waitForFunction(() => { const m = window.ronnieMP; return m && m.net && m.net.status === 'on' && m.net.host && m.net.players.size === 2; }, null, { timeout: 90000, polling: 500 });
    const code = await H.evaluate(() => ronnieMP.net.code);
    await G.goto(`http://game.local/index.html?join=${code}${relay}`, { timeout: 120000, waitUntil: 'domcontentloaded' });
    await G.waitForFunction(() => document.querySelector('.screen.on[data-s="mpchar"]'), null, { timeout: 30000 });
    await G.evaluate(() => { localStorage.setItem('rs_uname', 'GUESTY'); document.querySelector('#char-grid .mate[data-id="chloe"]').click(); document.querySelector('#char-next').click(); });
    await G.waitForFunction(() => window.ronnieMP && ronnieMP.net && ronnieMP.net.status === 'on' && document.querySelector('.screen.on[data-s="room"]'), null, { timeout: 30000 });
    await G.waitForFunction(() => window.__roomOpts && window.__roomOpts.locks === 'boss', null, { timeout: 15000 }).catch(() => {});
    const gl = await G.evaluate(() => ({ glob: window.RSLocks.global(), room: window.__roomOpts && window.__roomOpts.locks, act: window.RSLocks.active() }));
    C.ok(!gl.glob.length && gl.act.join() === 'boss', `room: the guest didn't get the host's lock: ${JSON.stringify(gl)}`);
    await toMode(G); await toMode(H);
    const gc = await picker(G), hc = await picker(H);
    const lockedIds = (cs) => cs.filter(c => c.locked).map(c => c.id).join();
    C.ok(lockedIds(gc) === 'boss' && gc[gc.length - 1].id === 'boss', `room: the guest's picker should show boss locked at the end: ${gc.map(c => c.id + (c.locked ? '*' : ''))}`);
    C.ok(lockedIds(hc) === 'boss' && hc[hc.length - 1].id === 'boss', `room: the host's picker should show boss locked at the end: ${hc.map(c => c.id + (c.locked ? '*' : ''))}`);
    C.ok(await H.evaluate(() => window.RSLocks.blocks('boss', 'pub', true)), 'room: the host would start a locked game');
    // a lock the host gets mid-lobby: the guest's open picker updates
    setH(['boss', 'snd']); await H.evaluate(() => window.RSLocks.refresh());
    const live = await G.waitForFunction(() => [...document.querySelectorAll('#mode-grid .flip.locked')].map(c => c.dataset.id).sort().join() === 'boss,snd', null, { timeout: 15000 }).then(() => true, () => false);
    C.ok(live, `room: a lock flipped mid-lobby didn't reach the guest's picker: ${lockedIds(await picker(G))}`);
    // the guest can't pick it either
    C.ok(await G.evaluate(() => { document.querySelector('#mode-grid .flip[data-id="snd"]').click(); return !document.querySelector('#mode-grid .flip[data-id="snd"]').classList.contains('sel'); }), 'room: the guest could pick a locked game');
    C.ok(!H.errors.length && !G.errors.length, 'room: page errors: ' + H.errors.concat(G.errors).slice(0, 3).join(' | '));
  } finally { await b.close(); if (host) await host.close(); }
  return C.fails;
}
