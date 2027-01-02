// A belly and your own arms (2.31.548): at the biggest size, hanging arms went down into it (js/armpath.js kept them out of the body as it was made, thin). Somebody standing in the
// pub with a whole belly on: their elbow, forearm and wrist against the skin that's drawn, swelled, at the same height and the same way round
// (SIZES= how fat, 0 to 1. Everybody in the pub, each at every one of them)
import { launch, newPage, startGame, checker } from './lib/game.mjs';
const SIZES = (process.env.SIZES || '0,0.3,0.45,0.6,0.8,1').split(',').map(Number);

export default async function () {
  const C = checker('bellyarm'), b = await launch();
  try {
    const p = await newPage(b, { width: 320, height: 200 });
    await startGame(p, { place: 'pub', mode: 'roam' });
    const r = await p.evaluate((SIZES) => { RS.renderer.setAnimationLoop(null); 
      const all = RS.cast.map(c => c.rag).filter((g, i, a) => g && g.mesh && g.rig && g.rig.coarse && a.indexOf(g) === i), out = [], V = RS.THREE.Vector3;
      const deep = (g) => { const m = g.mesh, P = m.geometry.attributes.position, I = m.geometry.attributes.skinIndex, W = new V(), pel = g.bones[g.list.indexOf(g.parts.pelvis)], J = {}; (g.group || m).updateMatrixWorld(true); m.skeleton.update();
        const torso = [], name = (i) => g.rig.names[g.rig.coarse[I.getX(i)]] || ''; for (let i = 0; i < P.count; i += 2) { const n = name(i); if (!/^(hips|pelvis|spine|chest)/.test(n)) continue; W.fromBufferAttribute(P, i); if (m.geometry.morphAttributes.position && m.geometry.morphAttributes.position[0]) { const D = m.geometry.morphAttributes.position[0]; W.x += D.getX(i) * g.fat; W.y += D.getY(i) * g.fat; W.z += D.getZ(i) * g.fat; } m.applyBoneTransform(i, W).applyMatrix4(m.matrixWorld); torso.push(W.x, W.y, W.z); }
        const c = new V().setFromMatrixPosition(pel.matrixWorld), k0 = new V().setFromMatrixScale(pel.matrixWorld).y; let worst = -9; for (const s of ['L', 'R']) { const q = g.bones[g.list.indexOf(g.parts['lArm' + s])], d = g.parts['lArm' + s].def, a = d.a.clone().sub(d.center).applyMatrix4(q.matrixWorld), e = d.b.clone().sub(d.center).applyMatrix4(q.matrixWorld);
          for (const t of [0, 0.4, 0.8]) { const x = a.x + (e.x - a.x) * t, y = a.y + (e.y - a.y) * t, z = a.z + (e.z - a.z) * t, an = Math.atan2(z - c.z, x - c.x), R = Math.hypot(x - c.x, z - c.z); let far = 0; for (let i = 0; i < torso.length; i += 3) { if (Math.abs(torso[i + 1] - y) > 0.03 * k0) continue; let k = Math.abs(Math.atan2(torso[i + 2] - c.z, torso[i] - c.x) - an); if (k > Math.PI) k = 2 * Math.PI - k; if (k < 0.12) far = Math.max(far, Math.hypot(torso[i] - c.x, torso[i + 2] - c.z)); } if (far) worst = Math.max(worst, far - R); } }
        return +(worst / k0 * 100).toFixed(1); };
      let F = 0; for (const g of all) Object.defineProperty(g, 'fat', { configurable: true, get: () => F, set() {} });
      for (F of SIZES) { for (let i = 0; i < 60; i++) RS.sim(1, 1 / 30); all.forEach((g, i) => out.push([(RS.cast.find(c => c.rag === g).def || {}).id || RS.cast.find(c => c.rag === g).name || i, F, deep(g)])); } return out; }, SIZES);
    console.log('  bellyarm: deepest in, cm, at ' + SIZES.join(' ') + '\n' + [...new Set(r.map(q => q[0]))].map(w => '    ' + w + ' ' + r.filter(q => q[0] === w).map(q => q[2]).join(' ')).join('\n'));
    const bad = r.filter(q => q[2] >= 2); C.ok(r.length >= 2 * SIZES.length, `only ${r.length / SIZES.length} people to look at`); C.ok(!bad.length, `an arm's in its own belly (who, how fat, cm): ${bad.map(q => q.join(' ')).join(', ')}`);
    C.ok(!p.errors.length, 'page errors: ' + [...new Set(p.errors)].slice(0, 2).join(' | '));
  } finally { await b.close(); }
  return C.fails;
}
