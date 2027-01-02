// THE SQUAD PAGE'S WALK-UPS (js/walkups.js, docs/walkups.md), on an upright phone: with their back to you as they're picked, round, a thing of their own, and into how they stand.
//   1. played for a pick, the page opening and a tap on whoever's up; not for anything else on the page; not at all on a phone that asks for less movement
//   2. cut short by an emote or somebody else, there and then, with nothing jumping; a finger still turns them
//   3. measured, every picture: a foot that's down stays down and where it is, nobody's off what they stand on, hands and arms aren't in their body, and the end is how they stand
// WHO=ronnie,tommy or all: whose (two of them otherwise). OLD=1: the bodies before the new ones. ONLY=numbers: just 3
import { launch, checker, sleep } from './lib/game.mjs';
import { lockerPage, pick } from './lib/walkups.mjs';
const MOST = { slide: 1.5, sink: 1.2, dip: 12.5, end: 0.6, snap: 3, edge: 0.72 }, DEEP = 5;
export default async function () {
  const C = checker('walkups'), b = await launch(), E = process.env, nw = E.OLD !== '1';
  try {
    const p = await lockerPage(b, { nw }), ev = (f, a) => p.evaluate(f, a), all = await ev(async () => Object.keys((await import('./js/walkups/acts.js')).ACTS)), SQ = await ev(async () => [...document.querySelectorAll("[data-a^=\"who:\"]")].map(e => e.dataset.a.slice(4)));
    C.ok(all.length === 16 && SQ.every(id => all.includes(id)), 'not everybody has one: ' + SQ.filter(id => !all.includes(id)));
    const A = await ev(async () => Object.values((await import('./js/walkups/acts.js')).ACTS).map(a => [a.move, a.dur])); C.ok(new Set(A.map(a => a[0])).size === 16, 'two of them turn round the same way'); C.ok(A.every(a => a[1] >= 2.2 && a[1] <= 2.8), 'one is too long or too short: ' + A.map(a => a[1]));
    const now = () => ev(() => { const m = LobbyUI.three() && LobbyUI.three().men.get('lock'); return m ? { ch: m.ch, id: m.em && m.em.active ? m.em.id : '', due: !!m.due, up: !!m.up, yaw: m.c && m.c.rag ? Math.cos(m.c.rag.yaw) : 9 } : null; });
    if (E.ONLY !== 'numbers') {
      // ---- 1
      const src = await ev(() => document.querySelector('.spin img').getAttribute('src')); C.ok(/w_\w+\.webp/.test(src), 'the picture standing in till their model is isn\'t the back of them: ' + src);
      C.ok(await ev((s) => new Promise(r => { const i = new Image(); i.onload = () => r(i.width === 470 && i.height === 900); i.onerror = () => r(false); i.src = s; }), src), 'no such picture: ' + src);
      let q = await (await p.waitForFunction(() => { const T = LobbyUI.three(), m = T && T.ready('lock') && T.men.get('lock'); return m && { ch: m.ch, id: m.em.active ? m.em.id : '', due: !!m.due, up: m.up, yaw: Math.cos(m.c.rag.yaw), t: m.em.t }; }, null, { polling: 'raf' })).jsonValue(); C.ok(q.id === 'w_' + q.ch && q.yaw < 0.9, 'the page opened and they didn\'t have their back to us: ' + JSON.stringify(q));
      await pick(p, 'ronnie'); await ev(() => { const m = LobbyUI.three().men.get('lock'); WU.blind(1); __step(30); m.em.stop(); m.c.cut = null; WU.blind(0); });
      // (other things on the page)
      await ev(() => { LobbyUI.act.emo(); __step(3); LobbyUI.act.emo(); __step(3); }); q = await now(); C.ok(!q.id && !q.due, 'the emotes opened and shut, and they walked up again'); 
      await ev(() => { window.__hold = false; __free(); LobbyUI.act.go('camo'); }); await sleep(500); await ev(() => LobbyUI.act.back()); await sleep(300); q = await now(); C.ok(q && !/^w_/.test(q.id) && !q.due, 'back from the guns, and they walked up again: ' + JSON.stringify(q));
      // (a tap on them)
      await p.waitForFunction(() => LobbyUI.three().ready('lock')); await ev(() => { const e = document.querySelector('.spin'), r = e.getBoundingClientRect(), o = { bubbles: true, pointerId: 1, clientX: r.left + r.width / 2, clientY: r.top + r.height / 2 }; e.dispatchEvent(new PointerEvent('pointerdown', o)); e.dispatchEvent(new PointerEvent('pointerup', o)); }); await sleep(250); q = await now(); C.ok(q.due || /^w_/.test(q.id), 'a tap on them and they didn\'t walk up again');
      // ---- 2
      await pick(p, 'ronnie'); const cut = await ev(async () => { const T = LobbyUI.three(), m = T.men.get('lock'), c = m.c, on = (n) => { for (let i = 0; i < n; i++) __step(1); }; WU.blind(1); on(24); T.turn('lock', 0.6); on(1); const spun = m.em.active && m.yaw === 0.6; T.turn('lock', 0); on(8); const L = [], take = () => { const r = c.rag; L.push({ x: r.root.x, z: r.root.z, yaw: r.yaw, a: WU.at(c) }); }; take(); on(1); take(); const was = m.em.id; LobbyUI.act.act(0); for (let i = 0; i < 40; i++) { on(1); take(); } const ids = m.em.id; m.em.stop(); WU.blind(0);
        const step = (k, f) => f(L[k], L[k - 1]), d3 = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]), worst = (f) => Math.max(...L.slice(2).map((_, k) => step(k + 2, f))); return { spun, was, ids, hips: worst((a, b) => d3(a.a.hips, b.a.hips)), yaw: worst((a, b) => Math.abs(Math.atan2(Math.sin(a.yaw - b.yaw), Math.cos(a.yaw - b.yaw)))) * 57.3, foot: worst((a, b) => Math.max(...a.a.feet.map((f, i) => d3(f.ball, b.a.feet[i].ball)))), end: Math.hypot(L.at(-1).x, L.at(-1).z) }; });
      console.log('  cut short: ' + JSON.stringify(cut, (k, v) => (typeof v === 'number' ? +v.toFixed(3) : v))); C.ok(cut.spun, 'a finger stopped it, or couldn\'t turn them'); C.ok(cut.was === 'w_ronnie' && cut.ids && !/^w_/.test(cut.ids), 'an emote didn\'t take over from it: ' + cut.ids); C.ok(cut.hips < 0.05 && cut.yaw < 24 && cut.foot < 0.12 && cut.end < 0.02, 'cut short by an emote, they jumped: ' + JSON.stringify(cut));
      await ev(() => { window.__hold = false; __free(); LobbyUI.act.who('ben'); }); q = await now(); C.ok(q && q.ch === 'ben' && (q.due || q.id === 'w_ben'), 'somebody else picked in the middle of it, and they\'re not walking up: ' + JSON.stringify(q)); C.ok(/w_ben/.test(await ev(() => document.querySelector('.spin img').getAttribute('src'))), 'and not their back on the stage meanwhile');
    }
    // ---- 3
    for (const who of (E.WHO === 'all' ? all : (E.WHO || 'ronnie,noah').split(','))) { C.ok(await pick(p, who), who + ': no walk-up'); const r = await ev(async () => WU.sum(await WU.run())); console.log(`  ${who}: ${r.secs}s, a foot slides ${r.slide} cm and sinks ${r.sink}, hips dip ${r.dip}, ends ${r.end} cm off, ${r.snap} degrees a picture as it ends, arms in ${r.deep.L}/${r.deep.R} cm, ${r.edge} m from the middle, the longest pictures ${r.ms} ms, ${r.links} shaders built`);
      C.ok(r.ms[1] < 50, `${who}: pictures of ${r.ms} ms`);
      for (const k in MOST) C.ok(r[k] <= MOST[k], `${who}: ${k} ${r[k]}, most ${MOST[k]}`); C.ok(r.deep.L <= DEEP && r.deep.R <= DEEP, `${who}: an arm's ${Math.max(r.deep.L, r.deep.R)} cm inside them`); }
    C.ok(!p.errors.length, 'page errors: ' + [...new Set(p.errors)].slice(0, 3).join(' | ')); await p.close();
    // (a phone that asks for less movement: stood facing us)
    if (E.ONLY !== 'numbers') { const p2 = await lockerPage(b, { nw, calm: true }); await p2.waitForFunction(() => { const T = LobbyUI.three(); return T && T.ready('lock'); }); await sleep(300); const s = await p2.evaluate(() => { const m = LobbyUI.three().men.get('lock'); return { id: m.em.active ? m.em.id : '', yaw: Math.cos(m.c.rag.yaw), src: document.querySelector('.spin img').getAttribute('src') }; }); C.ok(!/^w_/.test(s.id) && s.yaw > 0.99 && /s_\w+/.test(s.src), 'less movement asked for, and they walked up: ' + JSON.stringify(s)); }
  } finally { await b.close(); }
  return C.fails;
}
