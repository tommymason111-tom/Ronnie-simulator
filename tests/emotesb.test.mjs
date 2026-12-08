// SQUAD EMOTES, GROUP B (2.31.312 on): Ethan's, Ben's, Lewis's, Chloe's, Aidan W's and Aidan O's emotes, each played
// through on a body in the pub (a phone held upright) as everyone else sees it:
//  - every prop held in a hand stays in that hand the whole way: where it sits in the jointed hand's own frame never
//    moves by more than a centimetre or two, frame to frame (a prop placed before the hand moves trails behind it)
//  - a glass stays round the hand holding it (the game's pint: emotes.js holdGlass)
//  - nothing goes under the floor
//  - when it ends, and when it's cut off part-way (stopped; knocked flying), nothing it made is left in the scene and the
//    body is back as it was: its face, hands, paint, size, and its own pint / phone / rod out again
// EMOTESB=aidan,ethan (default: everyone)
import { launch, newPage, startGame, checker } from './lib/game.mjs';

const CH = { aidan: ['guinness', 'splitg', 'drunk', 'kebab'], ethan: ['fifa', 'pepsi', 'kfc', 'hala'], ben: ['hairline', 'oldman', 'turkey', 'windy'],
  lewis: ['siu', 'tall', 'legday', 'palace'], chloe: ['ears', 'wagamama', 'calories', 'chester'], aidanw: ['knee', 'beard', 'spurs', 'year'] };
const ONLY = (process.env.EMOTESB || Object.keys(CH).join(',')).split(',').filter(c => CH[c]);

export default async function () {
  const C = checker('emotesb'), b = await launch();
  try {
    const p = await newPage(b, { width: 390, height: 844, mobile: true });
    await startGame(p, { place: 'pub', mode: 'roam', dev: true });
    const res = await p.evaluate(async ({ CH, ONLY }) => {
      RS.renderer.setAnimationLoop(null); const T = RS.THREE, { FLOOR } = await import('./js/ragdoll.js'), out = {};
      const P = RS.player, f = new T.Vector3(P.fwd.x, 0, P.fwd.z).normalize(), at = P.head.clone().addScaledVector(f, 2.0);
      const q = new T.Quaternion().setFromEuler(new T.Euler(0, Math.atan2(at.x - P.head.x, at.z - P.head.z), 0)), fy = FLOOR.at ? FLOOR.at(at.x, at.z) || 0 : 0;
      const count = () => { let n = 0; RS.scene.traverse(() => n++); return n; };
      const box = new T.Box3(), v = new T.Vector3(), M = new T.Matrix4(), HF = (await import('./js/emotekit/kitc.js')).handFrame;
      for (const ch of ONLY) {
        const av = RS.net.makeAvatar({ id: 'eb_' + ch, name: ch, char: ch }), r0 = {}; out[ch] = r0;
        const pose = { t: 'p', c: ch, h: [at.x, fy + 1.62, at.z], q: [q.x, q.y, q.z, q.w], l: [at.x, fy + 1, at.z], rh: [at.x, fy + 1.05, at.z], s: 1, st: 0, flat: 1 };
        const step = (n) => { for (let i = 0; i < n; i++) av.update(1 / 30, pose); };
        for (let i = 0; i < 150 && !(av.c && av.c.rag && av.c.rag.mesh && av.c.rag.handPose); i++) { step(3); await new Promise(r => setTimeout(r, 50)); }
        const E = av.emote;      // (his own hands make the gestures: js/anatomy.js; nothing to load)
        step(20);
        const rag = av.c.rag, kH = rag.height / 1.68;
        const look = () => JSON.stringify({ face: rag.emoteFace || null, hide: rag.handHide, paint: rag.paint ? ['uOrange', 'uHair', 'uCoat'].map(k => +rag.paint[k].value.toFixed(3)) : null,
          stretch: rag.stretchS || null, scale: rag.group ? rag.group.scale.toArray().map(x => +x.toFixed(3)) : null, prop: av.c.prop ? av.c.prop.visible : null, hands: ['L', 'R'].map(S => { const hp = rag.handPose['lArm' + S]; return [!!hp.fc, !!hp.thumbAt, +Math.abs(hp.q.w).toFixed(4)]; }), handsPre: !!rag.handsPre, glasses: !!E.glasses });
        const base = look(), n0 = count();
        const clean = (how) => { const bad = []; if (Object.keys(E.props).length) bad.push('props kept: ' + Object.keys(E.props).join(','));
          const now = look(); if (now !== base) bad.push('body not restored: ' + now + ' (was ' + base + ')'); const n = count(); if (n !== n0) bad.push(`scene has ${n - n0} more things`); return bad.length ? how + ': ' + bad.join('; ') : ''; };
        for (const id of CH[ch]) {
          const e = { n: 0, drift: 0, driftAt: '', glass: 0, under: 0, underAt: '', bad: [] }; r0[id] = e;
          // 1. all the way through
          av.doEmote(id); const ref = new Map(); let t = 0;
          while (E.active && t < 30) { step(1); t += 1 / 30;
            for (const k in E.props) { const pr = E.props[k], h = pr.userData.hold; if (!pr.visible || !pr.parent) continue;
              if (h) { const Fh = HF(E, h.S); if (!Fh) { ref.delete(pr); continue; }
                // his own hand's frame as the props use it (js/anatomy.js handFrame: the wrist, the turn, the size), in it per 1.68m body
                M.compose(Fh.wr, Fh.q, v.setScalar(Fh.s)).invert(); const lp = pr.getWorldPosition(v).applyMatrix4(M), was = ref.get(pr); e.n++;
                if (was) { const d = lp.distanceTo(was); if (d > e.drift) { e.drift = d; e.driftAt = k + '@' + t.toFixed(2); } } ref.set(pr, lp.clone()); }
              if (pr.isMesh && !pr.isSprite && (Math.round(t * 30) % 5 === 0)) { box.setFromObject(pr, true); if (!box.isEmpty()) { const fl = FLOOR.at ? FLOOR.at(pr.position.x, pr.position.z) || 0 : 0, u = fl - box.min.y; if (u > e.under) { e.under = u; e.underAt = k + '@' + t.toFixed(2); } } } }
            if (E.glasses) for (const [S, gl] of E.glasses) if (gl.p.visible && gl.wr) e.glass = Math.max(e.glass, gl.wr.distanceTo(gl.p.position) / kH); }
          e.t = +t.toFixed(2); step(10); const c1 = clean('at the end'); if (c1) e.bad.push(c1);
          // 2. stopped part-way (walked off, a new emote, the map changing, leaving: emotes.js stop())
          av.doEmote(id); step(Math.round(E.dur * 0.45 * 30)); E.stop(); step(10); const c2 = clean('stopped part-way'); if (c2) e.bad.push(c2);
          // 3. knocked flying part-way
          av.doEmote(id); step(Math.round(E.dur * 0.6 * 30)); av.knock(new T.Vector3(1, 0, 0.3), 6); for (let i = 0; i < 160; i++) step(1); const c3 = clean('knocked down'); if (c3) e.bad.push(c3);
          for (const k of ['drift', 'glass', 'under']) e[k] = +e[k].toFixed(3);
        }
        av.dispose && av.dispose();
      }
      return out;
    }, { CH, ONLY });
    for (const ch of ONLY) for (const id of CH[ch]) { const e = res[ch] && res[ch][id]; if (!e) { C.ok(false, `${ch} ${id}: didn't run`); continue; }
      console.log(`  ${ch} ${id}: ${e.t}s, held-prop frames ${e.n}, worst slip ${(e.drift * 100).toFixed(1)}cm (${e.driftAt}), glass ${e.glass}, under floor ${(e.under * 100).toFixed(1)}cm ${e.underAt}`);
      C.ok(e.drift < 0.025, `${ch} ${id}: a prop slips in the hand by ${(e.drift * 100).toFixed(1)}cm in one frame (${e.driftAt})`);
      C.ok(e.glass < 0.11, `${ch} ${id}: a glass is ${e.glass}m from the hand holding it`);
      C.ok(e.under < 0.02, `${ch} ${id}: a prop goes ${(e.under * 100).toFixed(1)}cm under the floor (${e.underAt})`);
      for (const m of e.bad) C.ok(false, `${ch} ${id}: ${m}`); }
    C.ok(!p.errors.length, 'page errors: ' + [...new Set(p.errors)].slice(0, 4).join(' | '));
  } finally { await b.close(); }
  return C.fails;
}
