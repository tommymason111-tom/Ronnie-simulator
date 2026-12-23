// A BODY MADE A PIECE AT A TIME (ragdoll.js BEHIND: Search & Destroy's, behind PICKING TEAMS and the shop) IS THE SAME BODY as one made in one go:
// its skin, whose bones move which point, its hands, feet and tone. And nobody finds it half done: till it's whole it has no skeleton at all.
import { launch, newPage, startGame, checker } from './lib/game.mjs';

export default async function () {
  const C = checker('bodybehind'), b = await launch();
  try {
    const p = await newPage(b, { width: 390, height: 844, mobile: true }), errs = []; p.on('pageerror', e => errs.push(e.message));
    await startGame(p, { place: 'grid', mode: 'roam', dev: true });
    const r = await p.evaluate(async () => {
      RS.renderer.setAnimationLoop(null); const { BEHIND } = await import('./js/ragdoll.js'), out = [], wait = ms => new Promise(f => setTimeout(f, ms));
      const make = async (char, rest) => { let n = 0, half = 0, g = null; BEHIND.rest = rest ? () => { n++; if (g && !g.mesh && (g.rig || g.digits)) half++; return wait(4); } : null;
        const av = RS.net.makeAvatar({ id: 'bb-' + char + (rest ? 1 : 2), name: char, char }); g = av.c.rag; for (let k = 0; k < 800 && !(g.modelLoaded && g.mesh && g.clips); k++) await wait(50); await wait(200); BEHIND.rest = null; return { av, g, n, half }; };
      // (every number of it, in one line of text a kind)
      const say = (x, seen = new Set()) => { if (x == null || typeof x === 'number' || typeof x === 'string' || typeof x === 'boolean') return typeof x === 'number' ? (Math.round(x * 1e6) / 1e6) + '' : x + ''; if (typeof x === 'function' || seen.has(x)) return ''; seen.add(x);
        if (ArrayBuffer.isView(x)) { let h = 2166136261; for (let i = 0; i < x.length; i++) h = Math.imul(h ^ Math.round(x[i] * 1e5), 16777619); return x.length + '#' + h; }
        return Object.keys(x).filter(k => !/^(uuid|parent|children|face|breath0|t|simN|dq|dm|local|sp|jang|dirty|q|matrix.*)$/.test(k)).map(k => k + ':' + say(x[k], seen)).join(','); };
      const look = (g) => { const A = g.mesh.geometry.attributes, G = {}; for (const k in A) G[k] = say(A[k].array); return { geo: say(G), skin: say(g.rig.skin), rig: say({ ...g.rig, skin: 0, own: 0 }), digits: say(g.digits), axes: say(g.handAxes), feet: say(g.footAxes), bones: g.bones.length + '/' + g.mesh.skeleton.bones.length + '/' + g.group.children.length, tone: say(g.paint.uToneGain.value) + say(g.paint.uToneGainL.value) + say(g.paint.uToneGainP.value), clips: g.clips.rag === g }; };
      for (const char of ['chloe', 'connor', 'tommy', 'ronnie']) { const A = await make(char, true), a = look(A.g), B = await make(char, false), c = look(B.g); A.av.dispose(); B.av.dispose();
        out.push({ char, pieces: A.n, half: A.half, clips: a.clips && c.clips, other: Object.keys(a).filter(k => a[k] !== c[k]), n: a.geo.length }); }
      return out; });
    for (const o of r) { console.log('  bodybehind:', JSON.stringify(o)); C.ok(o.pieces >= 6, `${o.char}: made in one go behind the shop (${o.pieces} pieces)`); C.ok(!o.half, `${o.char}: found half done ${o.half} times`);
      C.ok(!o.other.length && o.clips, `${o.char}: not the body it is made in one go: ${JSON.stringify(o)}`); }
    C.ok(!errs.length, `page errors: ${errs.slice(0, 3).join(' | ')}`);
  } catch (e) { C.ok(false, 'crashed: ' + (e.stack || e).toString().slice(0, 400)); }
  finally { await b.close(); }
  return C.fails;
}
