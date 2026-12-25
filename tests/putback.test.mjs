// A NEW GAME IN THE SAME PLACE FINDS IT AS IT WAS MADE (GAME MODE, RESTART ROUND): what play changed is put back (main.js tidyPlace). The chairs, bottles and the shop's displays you
// picked up stayed gone for the rest of the visit, a smashed telly stayed smashed, and a chair thrown about never came back after Search & Destroy. The whole place (its pieces, materials,
// lights, what's solid, the paths people walk) is noted before anybody's in it (js/madeplace.js), played in, and looked at again after GAME MODE. What a place changes by itself with
// nobody doing anything (the sun, the lamps near you, the tellies) is found first, by walking round it, and left out. PLACE=pub|shop|garden|... STEPS=roam,snd,imposter,runpub,boss,prophunt SAY=1
import { launch, newPage, startGame, checker } from './lib/game.mjs';
const PLACE = process.env.PLACE || 'pub', STEPS = (process.env.STEPS || 'roam,snd,imposter').split(',');
export default async function () {
  const C = checker('putback'), b = await launch();
  try {
    const p = await newPage(b, { width: 390, height: 844, mobile: true });
    await p.addInitScript(() => { import('http://game.local/js/madeplace.js').then(m => { window.__mod = m; window.__onMade = (scene, room) => { window.__P = m.noteMade(scene, room); }; }); });
    await startGame(p, { place: PLACE, mode: 'roam' }); await p.evaluate(() => RS.renderer.setAnimationLoop(null));
    C.ok(await p.evaluate(() => !!window.__P), 'the place was never noted'); if (C.fails.length) return C.fails;
    await p.evaluate(() => { const norm = (s) => s.replace(/\[\d+\]/g, '').replace(/#\d+/g, '#'), kind = (d) => d.kind + ' | ' + norm(d.at) + ' | ' + d.what, one = (d) => kind(d) + '|' + d.at + '|' + d.now;
      const none = (v) => v === 'nothing' || v === 'null' || v === 'false', known = new Set(), itself = new Set();
      // (the walking map's own notes, made when they're first wanted; and the floor nobody can walk to, taken off it by the first round of Search & Destroy. A fruit machine keeps the screen it's been given)
      const FINE = /\.room\.nav |\.room\.nav$|\.room\.nav\.free|_joined|_spread|^data \| \.room\.machines|fogLock/;
      window.__look = (learn) => { const B = RS.director.g.room.blockers, was = __P.data.get(B).list, order = was.length === B.length && was.every(x => B.includes(x));      // (what's solid: the same things, in whatever order)
        const D = __mod.differs(__P).filter(d => d.kind !== 'added' && !(order && d.at === '.room.blockers') && !FINE.test(kind(d)) && !(none(d.was) && none(d.now))); if (learn) { for (const d of D) { itself.add(kind(d)); known.add(one(d)); } return []; }
        const G = new Map(); for (const d of D) if (!itself.has(kind(d)) && !known.has(one(d))) { const g = G.get(kind(d)) || { n: 0, d }; g.n++; G.set(kind(d), g); }
        return [...G].map(([k, g]) => `${g.n}x ${k}: ${g.d.was} -> ${g.d.now}`); }; });
    await p.evaluate(async () => { __look(true); const P = RS.player, q = RS.director.g.room.tommySpots; for (let i = 0; i < 14; i++) { const at = q[Math.floor(i * q.length / 14)]; P.rig.position.set(at.x, 0, at.y); P.flatYaw = i * 1.7; RS.sim(1, 1 / 30); RS.shot && RS.shot(); await new Promise(r => setTimeout(r, 0)); }
      const ms = (RS.director.g.room.machines || []).slice(0, 2); for (const m of ms) m.spin(); RS.sim(3, 1 / 30); __look(true); });
    for (const mode of STEPS) {
      const did = await p.evaluate(async (mode) => { const D = RS.director, R = D.g.room, P = RS.player, rest = () => new Promise(r => setTimeout(r, 0)), did = { woken: 0, tellies: 0 }; if (D.mode !== mode) RS.newGame(mode); RS.sim(2, 1 / 30); await rest();
        const some = (L, n) => { L = L.slice(); const o = []; while (L.length && o.length < n) o.push(L.splice(Math.floor(Math.random() * L.length), 1)[0]); return o; };
        if (mode === 'roam') { for (const k of ['dormant', 'clutter']) if (R[k]) for (const e of some(R[k].entries.filter(e => !e.woken), 6)) { R[k].wake(RS.items, e); if (e.woken) did.woken++; }
          for (const tv of (R.tvs || []).slice(0, 2)) if (!tv.broken) { tv.broken = true; RS.items.onTvSmash(tv, P.head.clone(), 0.5, 0.5); did.tellies++; } }
        for (let i = 0; i < 8; i++) { P.flatMove = { x: Math.random() * 2 - 1, z: Math.random() * 2 - 1 }; P.flatYaw = (P.flatYaw || 0) + (Math.random() - 0.5) * 3; const it = RS.items.items.filter(x => !x.dead && !x.heldBy).sort((a, c) => a.pos.distanceTo(P.head) - c.pos.distanceTo(P.head))[0];
          try { if (it && P.flatGrab && i % 2) P.flatGrab(it); else if (P.flatThrow) P.flatThrow(8); } catch (e) {} RS.sim(1.2, 1 / 30); await rest(); } P.flatMove = { x: 0, z: 0 };
        if (mode === 'imposter' && D.imposter) D.imposter.dim(true);      // (the lights out, and the game changed while they are)
        if (mode === 'snd' && D.snd && D.snd.windows) for (let i = 0; i < 4; i++) D.snd.breakGlass(i, true);
        did.mode = D.mode; return did; }, mode);
      if (mode === 'roam') C.ok(did.woken + did.tellies > 0, 'nothing in the place was picked up or broken: nothing tested');
      const left = await p.evaluate(async () => { RS.newGame('roam'); for (let i = 0; i < 4; i++) { RS.sim(0.5, 1 / 30); await new Promise(r => setTimeout(r, 0)); } return __look(); });
      if (process.env.SAY) console.log('  ' + mode, JSON.stringify(did), left.length ? '' : 'all put back');
      for (const l of left) C.ok(false, `after ${mode}, not put back: ` + l.slice(0, 260));
    }
    C.ok(p.errors.length === 0, 'page errors: ' + p.errors.slice(0, 3).join(' | '));
    await p.context().close();
  } finally { await b.close(); }
  return C.fails;
}
