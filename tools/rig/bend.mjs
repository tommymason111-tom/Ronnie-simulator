// BEFORE / AFTER of a bend: the old body, the 32-bone trial and the detailed rig side by side, the hips and knees bent
// as if sitting, close up, on an upright phone (390x844). (The elbow pose is kept in the code for later: the hand targets
// of the 'anim' mode straighten the arm again, so it isn't drawn yet.)
//   node tools/rig/bend.mjs <out.png> [who]
import fs from 'node:fs';
import { launch, newPage, startGame } from '../../tests/lib/game.mjs';
const out = process.argv[2] || 'bend.png', who = process.argv[3] || 'ronnie';
const b = await launch();
const p = await newPage(b, { width: 390, height: 844, mobile: true });
await startGame(p, { place: 'grid', mode: 'roam', dev: true });
const shots = await p.evaluate(async (who) => {
  RS.renderer.setAnimationLoop(null);
  const T = RS.THREE, list = [];
  for (const [mode, label] of [['0', 'OLD BODY (19 bones)'], ['32', '32-BONE TRIAL'], ['1', 'REBUILT']]) { sessionStorage.setItem('rs_rig', mode); const av = RS.net.makeAvatar({ id: 'bend' + mode, name: ' ', char: who }); av.label = label; list.push(av); }
  sessionStorage.removeItem('rs_rig');
  for (let i = 0; i < 600 && !list.every(a => a.c.rag.mesh); i++) await new Promise(r => setTimeout(r, 50));
  const fw = new T.Vector3(RS.player.fwd.x, 0, RS.player.fwd.z).normalize(), base = RS.player.head.clone().addScaledVector(fw, 5); base.y = 0;
  for (let f = 0; f < 60; f++) { RS.sim(1 / 60, 1 / 60); list.forEach((av, i) => { const hh = base.clone().add(new T.Vector3((i - 1) * 3, 1.62, 0)), q = new T.Quaternion().setFromEuler(new T.Euler(0, Math.atan2(-fw.x, -fw.z) - Math.PI, 0, 'YXZ'));
    av.update(1 / 60, { t: 'p', c: who, h: hh.toArray(), q: q.toArray(), l: hh.clone().add(new T.Vector3(-0.2, -0.55, 0.1)).toArray(), rh: hh.clone().add(new T.Vector3(0.2, -0.55, 0.1)).toArray(), s: 1, st: 0, flat: 1 }); }); }
  const pose = (rag, kind) => { const P = rag.parts, Q = (b) => new T.Quaternion(b.quaternion.x, b.quaternion.y, b.quaternion.z, b.quaternion.w), set = (b, q) => b.quaternion.set(q.x, q.y, q.z, q.w);
    const yaw = new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), rag.yaw || 0), ax = (x, y, z) => new T.Vector3(x, y, z).applyQuaternion(yaw);
    const placeChild = (parent, child, q) => { // the child part turned by q about its joint with the parent, kept on that joint
      const a0 = child.def.a, cb = child.body, pb = parent.body, pq = Q(pb), pd = parent.def;
      const joint = a0.clone().sub(pd.center).applyQuaternion(pq).add(new T.Vector3(pb.position.x, pb.position.y, pb.position.z));
      const cq = q.clone().multiply(pq); set(cb, cq); const c = child.def.center.clone().sub(a0).applyQuaternion(cq).add(joint); cb.position.set(c.x, c.y, c.z); };
    if (kind === 'elbow') { placeChild(P.uArmL, P.lArmL, new T.Quaternion().setFromAxisAngle(ax(0, 1, 0), -1.9)); }
    else { const thigh = new T.Quaternion().setFromAxisAngle(ax(1, 0, 0), -1.5), shin = new T.Quaternion().setFromAxisAngle(ax(1, 0, 0), 1.6).multiply(thigh);
      for (const s of ['L', 'R']) { placeChild(P.pelvis, P['uLeg' + s], thigh); placeChild(P['uLeg' + s], P['lLeg' + s], shin); } } rag.sync(); };
  const out = [];
  for (const kind of ['sit']) {
    list.forEach(av => { av.c.rag.setMode('anim'); for (let f = 0; f < 3; f++) { RS.sim(1 / 60, 1 / 60); } pose(av.c.rag, kind); });
    for (const av of list) {
      for (const o of list) o.c.rag.group.visible = o === av;
      const rag = av.c.rag, P = rag.parts, tgt = kind === 'elbow' ? P.lArmL.body.position : P.uLegL.body.position, t = new T.Vector3(tgt.x, tgt.y, tgt.z);
      const yaw = (rag.yaw || 0) + (kind === 'elbow' ? -0.9 : 1.2), cam = new T.PerspectiveCamera(34, 390 / 260, 0.05, 20);
      cam.position.set(t.x + Math.sin(yaw) * 1.25, t.y + 0.25, t.z + Math.cos(yaw) * 1.25); cam.lookAt(t);
      const rt = new T.WebGLRenderTarget(780, 520); rt.texture.colorSpace = T.SRGBColorSpace; const px = new Uint8Array(780 * 520 * 4);
      RS.renderer.setRenderTarget(rt); RS.renderer.render(RS.scene, cam); RS.renderer.readRenderTargetPixels(rt, 0, 0, 780, 520, px); RS.renderer.setRenderTarget(null);
      const cv = document.createElement('canvas'); cv.width = 780; cv.height = 520; const cx = cv.getContext('2d'), id = cx.createImageData(780, 520);
      for (let y = 0; y < 520; y++) id.data.set(px.subarray((519 - y) * 780 * 4, (520 - y) * 780 * 4), y * 780 * 4); cx.putImageData(id, 0, 0);
      out.push({ kind, label: av.label, png: cv.toDataURL('image/png') }); rt.dispose();
    }
    for (const o of list) o.c.rag.group.visible = true;
  }
  return out;
}, who);
const col = (k) => shots.filter(s => s.kind === k);
const html = `<html><body style="margin:0;background:#101826;color:#fff;font:700 12px system-ui;width:390px;height:844px;overflow:hidden">
<div style="padding:8px 12px;font-size:15px">${who.toUpperCase()}: BENT, BEFORE AND AFTER</div>
${['sit'].map(k => `<div style="padding:0 6px 2px;font-size:10px;opacity:.7">${k === 'elbow' ? 'ELBOW BENT 110 DEGREES' : 'SITTING: HIPS AND KNEES BENT'}</div>
<div style="display:flex;flex-wrap:wrap;gap:4px;padding:0 4px 6px">${col(k).map(s => `<div style="width:189px"><img src="${s.png}" style="width:189px;height:126px;border-radius:6px;display:block"><div style="font-size:9px;padding:2px 2px 0">${s.label}</div></div>`).join('')}</div>`).join('')}
</body></html>`;
const pg = await b.newPage({ viewport: { width: 390, height: 844 } }); await pg.setContent(html); await pg.screenshot({ path: out }); await pg.close();
if (p.errors.length) console.log('errors', p.errors.slice(0, 3));
await b.close();
console.log('wrote', out);
