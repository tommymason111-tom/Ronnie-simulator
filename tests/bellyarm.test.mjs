// A belly and your own arms (2.31.548): at the biggest size, hanging arms went down into it (js/armpath.js kept them out of the body as it was made, thin). Somebody standing in the
// pub with a whole belly on: their elbow, forearm and wrist against the skin that's drawn, swelled, at the same height and the same way round
import { launch, newPage, startGame, checker } from './lib/game.mjs';

export default async function () {
  const C = checker('bellyarm'), b = await launch();
  try {
    const p = await newPage(b, { width: 320, height: 200 });
    await startGame(p, { place: 'pub', mode: 'roam' });
    const r = await p.evaluate(() => { RS.renderer.setAnimationLoop(null); 
      const all = RS.cast.map(c => c.rag).filter((g, i, a) => g && g.mesh && g.rig && g.rig.coarse && a.indexOf(g) === i).slice(0, 4), out = [], V = RS.THREE.Vector3;
      const deep = (g) => { const m = g.mesh, P = m.geometry.attributes.position, I = m.geometry.attributes.skinIndex, W = new V(), pel = g.bones[g.list.indexOf(g.parts.pelvis)], J = {}; m.updateMatrixWorld(true); m.skeleton.update();
        const torso = [], name = (i) => g.rig.names[g.rig.coarse[I.getX(i)]] || ''; for (let i = 0; i < P.count; i += 2) { const n = name(i); if (!/^(hips|pelvis|spine|chest)/.test(n)) continue; W.fromBufferAttribute(P, i); if (m.geometry.morphAttributes.position && m.geometry.morphAttributes.position[0]) { const D = m.geometry.morphAttributes.position[0]; W.x += D.getX(i) * g.fat; W.y += D.getY(i) * g.fat; W.z += D.getZ(i) * g.fat; } m.applyBoneTransform(i, W); torso.push(W.x, W.y, W.z); }
        const c = pel.position; let worst = -9; for (const s of ['L', 'R']) { const q = g.bones[g.list.indexOf(g.parts['lArm' + s])], d = g.parts['lArm' + s].def, a = d.a.clone().sub(d.center).applyQuaternion(q.quaternion).add(q.position), e = d.b.clone().sub(d.center).applyQuaternion(q.quaternion).add(q.position);
          for (const t of [0, 0.4, 0.8]) { const x = a.x + (e.x - a.x) * t, y = a.y + (e.y - a.y) * t, z = a.z + (e.z - a.z) * t, an = Math.atan2(z - c.z, x - c.x), R = Math.hypot(x - c.x, z - c.z); let far = 0; for (let i = 0; i < torso.length; i += 3) { if (Math.abs(torso[i + 1] - y) > 0.03) continue; let k = Math.abs(Math.atan2(torso[i + 2] - c.z, torso[i] - c.x) - an); if (k > Math.PI) k = 2 * Math.PI - k; if (k < 0.12) far = Math.max(far, Math.hypot(torso[i] - c.x, torso[i + 2] - c.z)); } if (far) worst = Math.max(worst, far - R); } }
        return +(worst * 100).toFixed(1); };
      for (const g of all) Object.defineProperty(g, 'fat', { configurable: true, get: () => 1, set() {} }); for (let i = 0; i < 90; i++) RS.sim(1, 1 / 30);
      for (const g of all) out.push(deep(g)); return out; });
    console.log('  bellyarm: deepest in, cm: ' + r.join(' '));
    C.ok(r.length >= 2, `only ${r.length} people to look at`); C.ok(r.every(v => v < 2), `an arm's in its own belly, cm: ${r.join(' ')}`);
    C.ok(!p.errors.length, 'page errors: ' + [...new Set(p.errors)].slice(0, 2).join(' | '));
  } finally { await b.close(); }
  return C.fails;
}
