// AN EMOTE IS NEVER REFUSED (the owner, 2027-01-02: "Tried to load emote and it said can't do this right now, remove this so it just posts emote
// no matter what"). On an upright phone:
//   lost    the 3D people's code doesn't come down the first time: tried again by itself, and the live model does the emote
//   never   it never comes down at all: their picture does the emote, with its name said, in the lobby and the locker. No message, no button left waiting
//   floor   knocked down: the emote's done as they get up; two quick taps: the second one's sent as soon as it can be
// ONLY=lost,never,floor
import { launch, newPage, startGame, sleep, checker } from './lib/game.mjs';
const ONLY = (process.env.ONLY || 'lost,never,floor').split(',');
const until = (p, f, a, timeout = 45000) => p.waitForFunction(f, a, { timeout }).then(() => true, () => false);

export default async function () {
  const C = checker('emoteplays'), b = await launch();
  const lobby = async (drop) => {
    const p = await newPage(b, { width: 390, height: 844, mobile: true }); let n = 0;
    await p.addInitScript(() => { localStorage.setItem('rs_uname', 'TEST'); });
    await p.route(/\/js\/lobby3d\.js/, (r) => (++n <= drop ? r.abort() : r.fallback())); p.asked = () => n;
    await p.goto('http://game.local/index.html'); await until(p, () => !document.getElementById('boot')); await p.evaluate(() => document.querySelector('.playbtn').click()); C.ok(await until(p, () => LobbyUI.state.pg === 'home'), 'the lobby never opened');
    await p.evaluate(() => { window.__toasts = []; window.__jigs = []; window.__bubs = []; const an = Element.prototype.animate; Element.prototype.animate = function (k, o) { if (o && o.duration === 1800) __jigs.push(this.className || this.tagName); return an.apply(this, arguments); };      // (written down as it happens: a slow machine's look at the page can miss two seconds of it)
      new MutationObserver((l) => { for (const m of l) for (const e of m.addedNodes) { if (e.className === 'toast') __toasts.push(e.textContent); if (e.className === 'bub') __bubs.push(e.textContent); } }).observe(document.querySelector('#lob'), { childList: true, subtree: true }); });
    return p;
  };
  const jigs = (n) => __jigs.length >= n;
  try {
    if (ONLY.includes('lost')) {
      const p = await lobby(1); C.ok(await until(p, () => LobbyUI.three() && LobbyUI.three().ready('me'), null, 60000), `lost: one dropped download and the 3D people never came (asked ${p.asked()} times; ${await p.evaluate(() => JSON.stringify({ s: Math.round(performance.now() / 1000), g: window.__getjs, three: !!LobbyUI.three(), l: performance.getEntriesByType('resource').filter(e => /lobby3d/.test(e.name)).map(e => [Math.round(e.startTime), Math.round(e.responseEnd), e.initiatorType, e.transferSize]) }))}; ${p.errors.slice(0, 2).join(' | ').slice(0, 200)})`);
      await p.evaluate(() => document.querySelector('[data-a="dance"]').click()); await sleep(300); await p.evaluate(() => document.querySelector('[data-a="jig:1"]').click());
      C.ok(await until(p, () => LobbyUI.three().playing('me'), null, 20000), 'lost: the emote didn\'t play'); C.ok(!(await p.evaluate(() => __toasts.length)), 'lost: a message came up'); await p.context().close();
    }
    if (ONLY.includes('never')) {
      const p = await lobby(99); await sleep(600); await p.evaluate(() => document.querySelector('[data-a="dance"]').click()); await sleep(300);
      // (every go it makes by itself used up first: five, then it's the taps that ask)
      await until(p, () => false, null, 17000);
      for (const k of [0, 1]) { await p.evaluate((k) => document.querySelector(`[data-a="jig:${k}"]`).click(), k); C.ok(await until(p, jigs, k + 1, 20000), `never: emote ${k} in the lobby: nothing happened`); C.ok(await p.evaluate((k) => __bubs.length > k, k), 'never: its name wasn\'t said'); await sleep(1700); C.ok(await until(p, () => !document.querySelector('.mv .on, .mv .wait'), null, 6000), 'never: the button was left waiting'); }
      await p.evaluate(() => document.querySelector('[data-a="dance"]').click()); await p.evaluate(() => document.querySelector('[data-a="tab:squad"]').click()); await until(p, () => LobbyUI.state.pg === 'squad'); await sleep(700); await p.evaluate(() => document.querySelector('#lob .bs [data-a="emo"]').click()); await sleep(400);
      await p.evaluate(() => document.querySelector('#lob .ln .mv button:not(.bk)').click()); C.ok(await until(p, jigs, 3, 20000), 'never: nothing happened in the locker'); if (process.env.PIC) await p.screenshot({ path: process.env.PIC }); await sleep(2100); C.ok(await p.evaluate(() => !document.querySelector('.pg.busy, .mv .on, .mv .wait')), 'never: the locker was left waiting');
      const t = await p.evaluate(() => __toasts); C.ok(!t.length, `never: a message came up: ${t}`); await p.context().close();
    }
    if (ONLY.includes('floor')) {
      const p = await newPage(b, { width: 390, height: 844, mobile: true }); await startGame(p, { place: 'pub', mode: 'roam' });
      const r = await p.evaluate(async () => {
        RS.renderer.setAnimationLoop(null); const P = RS.player, T = RS.THREE, nap = (t) => new Promise(q => setTimeout(q, t)), av = RS.net.makeAvatar({ id: 'dev_lewis', name: 'LEWIS', char: 'lewis' }), x = P.head.x, z = P.head.z - 2;
        const pose = { t: 'p', c: 'lewis', h: [x, 1.62, z], q: [0, 0, 0, 1], l: [x - 0.25, 1, z], rh: [x + 0.25, 1.05, z], s: 1, st: 0, flat: 1 }, step = (s) => { for (let t = 0; t < s; t += 1 / 30) { RS.sim(1 / 30, 1 / 30); av.update(1 / 30, pose); } };
        for (let i = 0; i < 400 && !(av.c.rag && av.c.rag.mesh); i++) { step(0.03); await nap(30); } step(0.5);
        av.knock(new T.Vector3(0, 0, 1), 5); const o = { down: av.down > 0 }; av.doEmote('griddy'); o.early = !!av.emote.active; step(av.down + 0.2); o.up = !(av.down > 0); o.after = av.emote.active && av.emote.id; av.emote.stop(); av.dispose();
        // (two taps a moment apart, sent by the real thing)
        const M = await import('./js/mpsync.js'), sent = [], me = { net: { connected: true, send: (m) => sent.push(m.e) }, player: P, words: { show() {} }, selfBody: () => null }; me.emote = M.MPSync.prototype.emote; me.emote('griddy'); await nap(150); me.emote('sixseven'); await nap(900); o.sent = sent; const E = await import('./js/emotes.js'); o.known = !!E.emoteInfo('sixseven'); o.ids = E.EMOTES.map(e => e.id); return o; });
      console.log('  ' + JSON.stringify(r)); C.ok(r.down && !r.early, 'floor: the knock didn\'t put them down'); C.ok(r.up && r.after === 'griddy', `floor: the emote asked for while down was lost (${r.after})`); C.ok(r.sent.length === 2, `floor: two quick taps sent ${r.sent.length}`); C.ok(!p.errors.length, 'page errors: ' + p.errors.slice(0, 2).join(' | '));
    }
  } finally { await b.close(); }
  return C.fails;
}
