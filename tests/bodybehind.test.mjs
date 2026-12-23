// A BODY MADE A PIECE AT A TIME (ragdoll.js BEHIND: Search & Destroy's, behind PICKING TEAMS and the shop) IS THE SAME BODY as one made in one go:
// its skin, whose bones move which point, its hands, feet and tone, for all sixteen. And nobody finds it half done: till it's whole it has no
// skeleton at all. Then a real match with bodies half made: one of them leaves, and the match is left for another mode. No error, none of them ever
// finished or left in the scene, and the next mode makes its bodies in one go as it always has. And GO with
// nobody's body in yet: nobody you can't see hurts you.
import { launch, newPage, startGame, checker } from './lib/game.mjs';

export default async function () {
  const C = checker('bodybehind'), b = await launch();
  try {
    const p = await newPage(b, { width: 390, height: 844, mobile: true }), errs = []; p.on('pageerror', e => errs.push(e.message));
    await startGame(p, { place: 'pub', mode: 'roam' });
    const r = await p.evaluate(async () => {
      RS.renderer.setAnimationLoop(null); const { BEHIND } = await import('./js/ragdoll.js'), out = [], wait = ms => new Promise(f => setTimeout(f, ms));
      const make = async (char, rest) => { let n = 0, half = 0, g = null; BEHIND.rest = rest ? () => { n++; if (g && !g.mesh && (g.rig || g.digits)) half++; return wait(4); } : null;
        const av = RS.net.makeAvatar({ id: 'bb-' + char + (rest ? 1 : 2), name: char, char }); g = av.c.rag; for (let k = 0; k < 800 && !(g.modelLoaded && g.mesh && g.clips); k++) await wait(50); await wait(200); BEHIND.rest = null; return { av, g, n, half }; };
      // (every number of it, in one line of text a kind)
      const say = (x, seen = new Set()) => { if (x == null || typeof x === 'number' || typeof x === 'string' || typeof x === 'boolean') return typeof x === 'number' ? (Math.round(x * 1e6) / 1e6) + '' : x + ''; if (typeof x === 'function' || seen.has(x)) return ''; seen.add(x);
        if (ArrayBuffer.isView(x)) { let h = 2166136261; for (let i = 0; i < x.length; i++) h = Math.imul(h ^ Math.round(x[i] * 1e5), 16777619); return x.length + '#' + h; }
        return Object.keys(x).filter(k => !/^(uuid|parent|children|face|breath0|t|simN|dq|dm|local|sp|jang|dirty|q|matrix.*)$/.test(k)).map(k => k + ':' + say(x[k], seen)).join(','); };
      const look = (g) => { const A = g.mesh.geometry.attributes, G = {}; for (const k in A) G[k] = say(A[k].array); return { geo: say(G), skin: say(g.rig.skin), rig: say({ ...g.rig, skin: 0, own: 0 }), digits: say(g.digits), axes: say(g.handAxes), feet: say(g.footAxes), bones: g.bones.length + '/' + g.mesh.skeleton.bones.length + '/' + g.group.children.length, tone: say(g.paint.uToneGain.value) + say(g.paint.uToneGainL.value) + say(g.paint.uToneGainP.value), clips: g.clips.rag === g }; };
      for (const char of ['tommy', 'ronnie', 'lewis', 'noah', 'chloe', 'harry', 'oliver', 'dylan', 'connor', 'ethan', 'ian', 'alfie', 'ben', 'joe', 'aidan', 'aidanw']) { const A = await make(char, true), a = look(A.g), B = await make(char, false), c = look(B.g); A.av.dispose(); B.av.dispose();
        out.push({ char, pieces: A.n, half: A.half, clips: a.clips && c.clips, other: Object.keys(a).filter(k => a[k] !== c[k]), n: a.geo.length }); }
      return out; });
    for (const o of r) { console.log('  bodybehind:', JSON.stringify(o)); C.ok(o.pieces >= 6, `${o.char}: made in one go behind the shop (${o.pieces} pieces)`); C.ok(!o.half, `${o.char}: found half done ${o.half} times`);
      C.ok(!o.other.length && o.clips, `${o.char}: not the body it is made in one go: ${JSON.stringify(o)}`); }
    C.ok(r.length === 16, `only ${r.length} people compared`);
    const mid = await p.evaluate(async () => {
      const { BEHIND } = await import('./js/ragdoll.js'), wait = ms => new Promise(f => setTimeout(f, ms)), meshes = (g) => { let n = 0; g.traverse(o => { if (o.isSkinnedMesh) n++; }); return n; }, out = {};
      const until = async (f, n = 600) => { for (let i = 0; i < n; i++) { const v = f(); if (v) return v; await wait(20); } return null; };
      let steps = 0; const start = async () => { RS.newGame('snd'); const s = await until(() => { RS.sim(1 / 30); return RS.director.snd && RS.director.snd.phase === 'buy' && RS.director.snd; }); if (!s) return null; s._rest = s.bodyRest; s.bodyRest = function (...a) { steps++; return this._rest(...a); }; return s; };
      const step = async () => { RS.sim(1 / 30); await wait(5); }, half = async (s) => { for (let i = 0; i < 900; i++) { await step(); const L = s.botLast && s.botLast.pu; if (L && steps > 4 && !L.c.rag.mesh) return L; if (L && L.c.rag.mesh) steps = 0; } return null; };
      // the round goes live with nobody's body in (GO held for them, and then not for ever): no bot looks at you or hurts you till they're all drawn (within a few seconds), then they do
      { const s = await start(); if (!s) return { none: 'no match' }; s.botsCome = () => {}; let w0 = 0, c1 = 0, said = ''; for (let i = 0; i < 1500 && s.phase !== 'live'; i++) { await step(); if (s.goWait && !w0) { w0 = performance.now(); c1 = s.clock; said = s.goWait; } } const heldT = w0 ? [+((performance.now() - w0) / 1000).toFixed(1), +(s.clock - c1).toFixed(1)] : null; const me = s.mine(), foe = [...s.F.values()].find(f => f.bot && f.team !== me.team).id, hp = me.hp; let eyed = 0;
        for (let i = 0; i < 180; i++) { await step(); if (s.bots) for (const b of s.bots.values()) if (b.target === s.me) eyed++; } s.hostDamage(s.me, foe, 30, 0, null, null); out.blind = { due: s.undrawn(), eyed, lost: hp - me.hp, said, heldT };
        const t0 = performance.now(), c0 = s.clock; delete s.botsCome; await until(() => { RS.sim(1 / 60); return !s.undrawn(); }, 1500); out.blind.left = s.undrawn(); out.blind.secs = +((performance.now() - t0) / 1000).toFixed(1); out.blind.clock = +(s.clock - c0).toFixed(1);
        s.phase = 'live'; me.alive = true; me.hp = 100; s.hostDamage(s.me, foe, 30, 0, null, null); out.blind.then = 100 - me.hp; RS.newGame('roam'); await wait(200); }
      // somebody leaves with their body half made
      let s = await start(); if (!s) return { none: 'no match' }; let L = await half(s); if (!L) return { none: 'nobody half made' };
      const g1 = L.c.rag, id = [...s.puppets].find(e => e[1] === L)[0]; L.dispose(); s.puppets.delete(id); for (let i = 0; i < 60; i++) await step(); out.left = { mesh: !!g1.mesh, inScene: !!g1.group.parent };
      // the match left for another mode with another one half made
      steps = 0; L = await half(s); if (!L) return { none: 'nobody else half made' }; const all = [...s.puppets.values()].map(u => u.c.rag), undone = all.filter(g => !g.mesh); RS.newGame('roam'); await wait(1500);
      out.exit = { undone: undone.length, finished: undone.filter(g => g.mesh).length, inScene: all.filter(g => g.group.parent).length, rest: BEHIND.rest === null, mode: RS.director.mode, snd: !!RS.director.snd };
      const av = RS.net.makeAvatar({ id: 'bb-next', name: 'n', char: 'ben' }), g2 = av.c.rag; await until(() => g2.mesh); out.next = { mesh: !!g2.mesh, skinned: meshes(g2.group) }; av.dispose();
      // and restarted, straight into another one
      steps = 0; s = await start(); L = s && await half(s); if (!L) return { ...out, none: 'the second match had nobody half made' }; const old = [...s.puppets.values()].map(u => u.c.rag), un = old.filter(g => !g.mesh); RS.newGame('snd'); const s2 = await until(() => { RS.sim(1 / 30); return RS.director.snd && RS.director.snd !== s && RS.director.snd.phase === 'buy' && RS.director.snd; }); await wait(800);
      out.again = { finished: un.filter(g => g.mesh).length, inScene: old.filter(g => g.group.parent).length, rest: !!s2 && BEHIND.rest === s2.restFn }; RS.newGame('roam'); await wait(300); out.end = BEHIND.rest === null; return out; });
    console.log('  bodybehind mid:', JSON.stringify(mid)); C.ok(!mid.none, `the match: ${mid.none}`);
    if (mid.blind) C.ok(mid.blind.due > 0 && !mid.blind.eyed && !mid.blind.lost && !mid.blind.left && mid.blind.then === 30, `bots you can't see: ${JSON.stringify(mid.blind)}`);
    if (mid.blind) C.ok(/^the enemies$/.test(mid.blind.said) && mid.blind.heldT && Math.max(...mid.blind.heldT) < 9, `GO with nobody's body in wasn't held for eight seconds at most: ${JSON.stringify(mid.blind)}`);
    if (!mid.none) { C.ok(!mid.left.mesh && !mid.left.inScene, `somebody who'd left was finished anyway: ${JSON.stringify(mid.left)}`);
      C.ok(mid.exit.undone > 0 && !mid.exit.finished && !mid.exit.inScene && mid.exit.rest && !mid.exit.snd, `half-made bodies went on into the next mode: ${JSON.stringify(mid.exit)}`); C.ok(mid.next.mesh, 'nobody could be made in the mode after');
      C.ok(!mid.again.finished && !mid.again.inScene && mid.again.rest && mid.end, `a match started again: ${JSON.stringify(mid.again)} ${mid.end}`); }
    C.ok(!errs.length, `page errors: ${errs.slice(0, 3).join(' | ')}`);
  } catch (e) { C.ok(false, 'crashed: ' + (e.stack || e).toString().slice(0, 400)); }
  finally { await b.close(); }
  return C.fails;
}
