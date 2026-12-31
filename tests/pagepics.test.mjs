// EVERY PAGE OPENS WITH ITS PICTURES ON IT (the owner, 2026-12-25: "I want this to be instant for any page and should already be there when clicking on the page"). At 390x844, on the first
// frame painted after the tap, every <img>, every background and every 2D canvas in view is really there: got, unpacked, or drawn. PARTS= (all of them, unless said):
//   menus   a first visit on a phone's 4G, 6 s on the title, then the lobby, GAMES, a game's card, the LOCKER, MATES, PROFILE, CHARACTER, the emotes, who's here, the MAP
//   camos   the same, then the GUN LOCKER, another kind of gun, its CAMOS, one tapped, TROPHIES, HOW TO PLAY, FRIENDS
//   sides   KICK ABOUT's sides, the first thing on show in the game: everybody's face
//   letgo   a game starting lets go of them all (everybody's face stays), and they're got again back in the lobby
//   made    the GUN LOCKER's pictures are files (js/camopics.js, tools/weapons/camopics.mjs): drawn live they're still the same, every gun as it comes and in every camo, and every pattern. (made: half of them a run, HALF=1 or 2)
// A picture somebody adds to a page belongs in js/lobbyui.js picList(), or its own module's ahead(). ROOT_DIR= another copy of the game; WAIT= ms on the title
import { launch, sleep, checker } from './lib/game.mjs';
import { realServer, slow4g } from './lib/realserver.mjs';
const PARTS = (process.env.PARTS || 'menus,camos,sides,letgo,made').split(','), WAIT = +(process.env.WAIT || (process.env.CI ? 12000 : 6000));      // (GitHub's machines take twice as long over everything)
const act = (a) => `{ const b = document.querySelector('#lob [data-a="${a}"]'); if (b) b.click(); else { const [k, ...v] = '${a}'.split(':'); LobbyUI.act[k](...v); } }`, tap = (q, i = 0) => `document.querySelectorAll('${q}')[${i}].click()`;
// name ('': only on the way there), the tap, something the page can't be without, how many pictures at least
const MENUS = [['the lobby', tap('.playbtn'), '#lob .pg.home', 12], ['GAMES', act('tab:games'), '#lob .g2 img', 8], ['SEARCH & DESTROY\'s card', act('mode:snd'), '#lob .whr img', 10], ['', act('close')], ['LOCKER', act('tab:squad'), '#lob .ln .heads img', 11], ['the locker, somebody else', act('who:joe'), '#lob .spin', 11],
  ['the locker\'s EMOTES', act('emo'), '#lob .mv i', 6], ['MATES', act('tab:room'), '#lob .mt3 img', 1], ['PROFILE', act('go:pro'), '#lob .pro img', 1], ['CHANGE CHARACTER', act('ov:chr'), '#lob .bst img', 17], ['', act('close')], ['the lobby again', act('tab:home'), '#lob .pg.home', 12],
  ['the lobby\'s EMOTE', act('dance'), '#lob .mv i', 12], ['', act('dance')], ['who\'s here', act('ov:lobby'), '#lob .hg img', 12], ['', act('close')], ['the MAP', act('town'), '#lob .town', 12],
  // (last: its pictures are 0.9 MB, got after everything else's)
  ['', act('town')], ['', act('tab:squad')], ['ROCKET LEAGUE\'s cars', act('go:cars'), '#lob-cars .lkt img', 4]];
const CAMOS = [['', tap('.playbtn')], ['', act('tab:squad')], ['the GUN LOCKER', act('go:camo'), '#lob-camo .gc-still, #lob-camo .gc-cv canvas', 7], ['another kind', tap('#lob-camo [data-y]', 3), '#lob-camo .gc-still, #lob-camo .gc-cv canvas', 7], ['its CAMOS', tap('#lob-camo .gc-ft [data-v]'), '#lob-camo .gc-t canvas', 8], ['one tapped', tap('#lob-camo .gc-t', 2), '#lob-camo .gc-t.sel canvas', 8],
  ['SCORES', act('go:scores'), '#lob .sct img', 6], ['a game\'s list', act('board:salad'), '#lob .bhd img', 1], ['your numbers', act('pstats'), '#lob-per .bhd img', 1], ['TROPHIES', act('board:trophies'), '#lob-lb .tr-c canvas', 5], ['HOW TO PLAY', 'LobbyUI.act.how()', '#start .screen.on[data-s="how"]', 0], ['', "MenuCore.show('title', -1)"], ['FRIENDS', "RSFriends.open('friends')", 'body > .frm, #lob', 1]];

// in the page: what's in view and whether it's there; then a page opened, and looked at after its first frame
const inPage = () => {
  const probe = new Map(), full = new WeakSet(), dec = new WeakMap(), tiny = document.createElement('canvas'); tiny.width = tiny.height = 12; const tg = tiny.getContext('2d', { willReadFrequently: true });
  const inView = (e) => { const r = e.getBoundingClientRect(); return r.width > 1 && r.height > 1 && r.right > 1 && r.bottom > 1 && r.left < innerWidth - 1 && r.top < innerHeight - 1 && e.checkVisibility({ visibilityProperty: true }); };
  // (decoding="sync": unpacked in the same frame it's painted. One that isn't may be left out of its first frame, so it has to have been unpacked by then)
  const there = (im) => { if (!im.complete || !im.naturalWidth) return false; if (im.decoding === 'sync') return true; let d = dec.get(im); if (!d) { d = { ok: false }; dec.set(im, d); const ok = () => { d.ok = true; }; im.decode().then(ok, ok); } return d.ok; };
  const drawn = (c) => { if (full.has(c)) return true; tg.clearRect(0, 0, 12, 12); try { tg.drawImage(c, 0, 0, 12, 12); } catch (e) { return false; } if (tg.getImageData(0, 0, 12, 12).data.some((v, i) => i % 4 === 3 && v)) { full.add(c); return true; } return false; };
  const real = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (k, ...a) { const g = real.call(this, k, ...a); if (g && !this.__kind) this.__kind = k; return g; };
  const pics = () => { const out = []; for (const R of document.querySelectorAll('#lob, #start .screen.on, body > .frm, #fv')) if (R.checkVisibility()) for (const e of R.querySelectorAll('*')) {
    if (e.tagName === 'IMG') { if (inView(e)) out.push([e.src.split('/').slice(-2).join('/').split('?')[0], there(e)]); }
    else if (e.tagName === 'CANVAS') { if (!/webgl/.test(e.__kind || '') && !e.dataset.gl && inView(e)) { const o = e.closest('[data-o], [data-a], [data-c]'); out.push(['the canvas on ' + (e.dataset.pl || (o && (o.dataset.o || o.dataset.a || o.dataset.c)) || e.className), drawn(e)]); } }
    else { const bg = getComputedStyle(e).backgroundImage; if (bg.includes('url("http') && inView(e)) for (const [, u] of bg.matchAll(/url\("(http[^"]+)"\)/g)) { let q = probe.get(u); if (!q) { q = new Image(); q.decoding = 'sync'; q.src = u; probe.set(u, q); } out.push(['the background ' + u.split('/').pop().split('?')[0], there(q)]); } }
  } return out; };
  window.__pagePics = async (go, want) => {
    if (go) (0, eval)(go); await new Promise(r => requestAnimationFrame(() => { const c = new MessageChannel(); c.port1.onmessage = r; c.port2.postMessage(0); }));
    let P = pics(); const miss = new Set(P.filter(p => !p[1]).map(p => p[0]));
    // (one that hadn't said it was unpacked gets the next frame to say so: asking takes a moment)
    if (miss.size) { await new Promise(r => requestAnimationFrame(() => setTimeout(r))); const now = pics(), soft = new Set([...document.images].filter(i => i.complete && i.naturalWidth && i.decoding !== 'sync').map(i => i.src.split('/').slice(-2).join('/').split('?')[0])); for (const [k, ok] of now) if (ok && soft.has(k)) miss.delete(k); if (now.length > P.length) P = now; }
    return { n: P.length, miss: [...miss], up: !want || !!document.querySelector(want) };
  };
};
export default async function () {
  const C = checker('pagepics'), s = await realServer(process.env.ROOT_DIR || undefined), b = await launch();
  const open = async (q = '', slow = true, before = null, first = null) => { const x = await b.newContext({ ignoreHTTPSErrors: true, viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 }); await x.addInitScript(() => { for (const k of ['rs_nouname', 'rs_nowarm']) sessionStorage.setItem(k, '1'); }); await x.addInitScript(inPage); if (before) await x.addInitScript(before);
    const p = await x.newPage(); p.errs = []; p.on('pageerror', e => p.errs.push(e.message.slice(0, 160))); if (slow) await slow4g(p); if (first) await first(p); await p.goto(s.url + q, { waitUntil: 'commit' }); return p; };
  const titled = (p) => p.waitForFunction(() => { const b = document.getElementById('boot'); return document.querySelector('.playbtn') && window.LobbyUI && (!b || b.classList.contains('done')); }, null, { timeout: 45000, polling: 50 });
  try {
    for (const [part, L] of [['menus', MENUS], ['camos', CAMOS]]) if (PARTS.includes(part)) {
      const p = await open(); await titled(p); await sleep(WAIT); const said = [];
      for (const [name, go, want, least] of L) { const r = await p.evaluate(([g, w]) => window.__pagePics(g, w), [go, want]).catch(e => ({ n: 0, miss: ['it threw: ' + String(e.message).slice(0, 140)], up: false }));
        if (name) { said.push(`${name} ${r.n}`); C.ok(r.up && !r.miss.length && r.n >= least, `${name}: ${r.up ? '' : 'the page itself isn\'t up, '}${r.miss.length} of ${r.n} pictures (${least} at least) not there in its first frame: ${r.miss.slice(0, 6).join(', ')}`); } await sleep(name ? 900 : 500); }
      C.ok(!p.errs.length, `${part}: errors on the page: ${p.errs.slice(0, 2).join(' | ')}`); console.log(`   pagepics ${part}: ${said.join(', ')}`); await p.context().close();
    }
    if (PARTS.includes('sides')) {
      const p = await open('?go=1&place=cage&mode=fives', false, null, (p) => p.route('**/portraits/**', async (q) => { await sleep(400); await q.continue().catch(() => {}); }));      // (the faces as slow to come as on a phone; the rest of the game at once)
      await p.waitForFunction(() => document.body && document.body.classList.contains('ready') && window.RS, null, { timeout: 60000, polling: 50 }); await p.evaluate(() => { const b = document.querySelector('#play-flat'); if (b) b.click(); }); await p.waitForFunction(() => [...document.querySelectorAll('#fv .fv-c img')].some(e => e.checkVisibility() && e.getClientRects().length), null, { timeout: 60000, polling: 'raf' });
      const r = await p.evaluate(() => window.__pagePics('', '#fv .fv-c')); C.ok(r.up && r.n >= 16 && !r.miss.length, `KICK ABOUT's sides: ${r.miss.length} of ${r.n} pictures not there in its first frame: ${r.miss.slice(0, 6).join(', ')}`); await p.context().close();
    }
    if (PARTS.includes('letgo')) {
      const p = await open('', false); await titled(p); const held = () => p.evaluate(async () => { const f = (await import('/js/camopics.js')).held(); return [LobbyUI.held, f.files, f.big]; }), till = async (f, most = 30000) => { const t0 = Date.now(); let h; do { h = await held(); if (f(h)) break; await sleep(200); } while (Date.now() - t0 < most); return h; }, full = (h) => h[0] > 70 && h[1] === 2 && h[2] === 2;
      const a = await till(full); C.ok(full(a), `on the title: not everything's been got: ${a.join(', ')} (the menus' pictures, the camos' files, those unpacked)`);
      await p.evaluate(tap('.playbtn')); await sleep(900); await p.evaluate(() => { MenuCore.setPick('cage', 'fives'); LobbyUI.act.start(); }); await p.waitForFunction(() => window.RS && RS.director && !document.documentElement.classList.contains('lob-on'), null, { timeout: 60000, polling: 100 });
      const g = await till(h => h[0] <= 16 && !h[1], 4000); C.ok(g[0] <= 16 && !g[1] && !g[2], `a game's on and the menus' pictures are still held: ${g.join(', ')}`);
      await p.waitForFunction(() => document.body.classList.contains('playing') || (window.LoadInk && !window.LoadInk.on), null, { timeout: 60000, polling: 200 }); await sleep(1500); await p.evaluate(() => window.__gameExit('lobby')); await p.waitForFunction(() => document.documentElement.classList.contains('lob-on'), null, { timeout: 30000, polling: 100 });
      const c = await till(full); C.ok(full(c), `back in the lobby: they weren't got again: ${c.join(', ')}`); console.log(`   pagepics letgo: ${a.join(', ')} on the title; ${g.join(', ')} in a game; ${c.join(', ')} back in the lobby`); await p.context().close();
    }
    if (PARTS.includes('made')) {
      const p = await open('', false, () => { window.__camoLive = 1; }); await titled(p); await sleep(1500); await p.evaluate(() => { document.querySelector('.playbtn').click(); LobbyUI.act.go('camo'); });
      const far = await p.evaluate(async (half) => {
        const PIC = await import('/js/camopics.js'), PG = await import('/js/camopage.js'), K = await import('/js/camos.js'), { GUN_IDS } = await import('/js/progress.js'), out = [], w = 68, h = 44, mk = () => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d', { willReadFrequently: true }); g.imageSmoothingQuality = 'high'; return g; }, A = mk(), B = mk(), wait = (ms) => new Promise(r => setTimeout(r, ms));
        // (how far apart two small copies are, 0 to 255: over the whole of it, colours dimmed by how see-through they are)
        const apart = () => { const a = A.getImageData(0, 0, w, h).data, b = B.getImageData(0, 0, w, h).data; let t = 0; for (let i = 0; i < a.length; i += 4) { const p = a[i + 3] / 255, q = b[i + 3] / 255; t += Math.abs(a[i + 3] - b[i + 3]); for (let k = 0; k < 3; k++) t += Math.abs(a[i + k] * p - b[i + k] * q); } return t / a.length; };
        const clear = () => { for (const g of [A, B]) g.clearRect(0, 0, w, h); }; let n = 0, most = 0, who = '', all_ = 0; const say = (k, d) => { n++; all_ += d; if (d > most) { most = d; who = k; } if (d > 6) out.push(`${k} (${d.toFixed(1)})`); };
        for (let k = 0; k < 200 && !PG.state().live; k++) await wait(100);
        const all = ['plain', ...K.CAMOS.map(c => c.id)], at = Math.ceil(all.length / 2); for (const id of !half ? all : half === 1 ? all.slice(0, at) : all.slice(at)) { await PIC.load(id); const L = await PG.shoot(id); if (!L) { out.push(id + ': the page wouldn\'t draw it'); continue; } GUN_IDS.forEach((g, i) => { clear(); A.drawImage(L[i], 0, 0, w, h); if (PIC.gunPic(B, id, g, w, h)) say(`${id} on ${g}`, apart()); else out.push(`${id} on ${g}: no picture`); }); }
        if (half === 1) return { out, n, most: `${most.toFixed(2)} of 255 (${who}), ${(all_ / n).toFixed(2)} on average` };
        await PIC.load('patterns'); for (const key of new Set(K.CAMOS.flatMap(c => GUN_IDS.map(g => K.camoKey(c.id, g))))) { const [id, on] = key.split(':'), big = await K.camoPicture(id, on || 'silenced'); clear(); A.drawImage(big, 0, 0, big.width * 0.92, big.width * 0.92 * 128 / 236, 0, 0, w, h); if (PIC.patPic(B, key, w, h)) say(`the pattern ${key}`, apart()); else out.push(`the pattern ${key}: no picture`); }
        return { out, n, most: `${most.toFixed(2)} of 255 (${who}), ${(all_ / n).toFixed(2)} on average` };
      }, +process.env.HALF || 0);
      C.ok(far.n > (process.env.HALF ? 120 : 250) && !far.out.length, `${far.out.length} of the GUN LOCKER's pictures aren't what's drawn live any more (${far.n} looked at). Run: node tools/weapons/camopics.mjs. ${far.out.slice(0, 6).join(', ')}`); console.log(`   pagepics made: ${far.n} compared, the furthest apart ${far.most}`); await p.context().close();
    }
  } finally { await b.close(); await s.close(); }
  return C.fails;
}
