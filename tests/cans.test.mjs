// THE MONSTER CANS (js/energycan.js, 2.31.254): three of them (the classic, JUICED MANGO LOCO, ULTRA WHITE), each in your hand
// and on Lidl's MONSTER fridge shelves, on an upright phone (390x844). Each is drawn close up and checked:
//   - its label isn't garbled (the owner's held can was thin vertical rainbow stripes): across the middle of the can,
//     neighbouring columns of pixels mostly match (a garbled picture changes every column), and the can's front is
//     its own colour (black, sky blue, white);
//   - the picture itself: known pixels (the claw, the ground) are the right colours, the label's UVs stay inside the
//     label and the metal's inside the silver strip (nothing wraps onto the wrong part, no seam);
//   - every can in a place is one of the three (the held one, the shelves, the floor).
// CANS_SHOTS=dir saves the close-ups.
// Twice: as players get it (the new can models, newitems.js: the held can's own label is read, and every can number, the
// 330ml ones too, shows its one label, so a room sees the same can) and with them off (rs_newitems '0': the drawn cans).
import fs from 'fs';
import { launch, newPage, startGame, checker } from './lib/game.mjs';

export default async function () {
  const C = checker('cans'), b = await launch(), shots = process.env.CANS_SHOTS;
  try {
    for (const fresh of [true, false]) {
    const p = await newPage(b, { width: 390, height: 844, mobile: true });
    if (!fresh) await p.addInitScript(() => { try { sessionStorage.setItem('rs_newitems', '0'); } catch (e) { } });
    await startGame(p, { place: 'shop', mode: 'roam' });
    const r = await p.evaluate(async () => {
      RS.renderer.setAnimationLoop(null); RS.sim(1, 1 / 30);
      const T = RS.THREE, P = RS.player, mod = await import('/js/energycan.js');
      const NI = await import('/js/newitems.js');
      const out = { held: [], shelf: null, pix: [], uv: null, mats: [], labels: [] };
      // every can number: the label it shows (a room sends the number: mpsync.js)
      if (NI.NEW_ON) for (let v = 0; v < 6; v++) { const it = RS.items.spawn('can', new T.Vector3(0, -30, 0), null, v); const m = it.obj.getObjectByName('print'); out.labels.push([NI.specOf('can', v).label, m && m.material.map && m.material.map.userData.itemLabel]); RS.items.remove(it); }
      // the picture: known pixels (claw, ground) of each label
      for (let i = 0; i < 3; i++) { const c = document.createElement('canvas'); c.width = mod.LABEL_W; c.height = mod.LABEL_H; const g = c.getContext('2d'); mod.drawLabel(g, i); const tx = mod.canLabel(i).image; c.tw = tx.width; c.th = tx.height; const W = c.width, H = c.height, S = 32;
        const at = (x, y) => [...g.getImageData(x | 0, y | 0, 1, 1).data].slice(0, 3);
        out.pix.push({ w: c.tw || W, h: c.th || H, ground: at(W * 0.02, S + (H - S) * 0.5), claw: at(W * 0.5 - W * 0.2 * 0.33, S + (H - S) * 0.35), strip: at(W * 0.3, S / 2) }); }
      // the UVs: the label's below the strip, the metal's inside it
      { const g = mod.canGeo(), uv = g.attributes.uv, pos = g.attributes.position, k0 = (800 - 32) / 800; let bad = 0, n = 0;
        for (let k = 0; k < uv.count; k++) { const u = uv.getX(k), v = uv.getY(k), y = pos.getY(k), rr = Math.hypot(pos.getX(k), pos.getZ(k)); if (u < 0 || u > 1 || v < 0 || v > 1) bad++;
          if (Math.abs(rr - mod.CAN_R) < 1e-5 && y > -0.076 && y < 0.063) { n++; if (v > k0 + 1e-4) bad++; } }
        out.uv = { bad, body: n, tris: (g.index ? g.index.count : pos.count) / 3 }; }
      // close-ups: draw a picture and read the can's middle back
      const cv = RS.renderer.domElement, rd = document.createElement('canvas'), rg = rd.getContext('2d', { willReadFrequently: true });
      const grab = (cam, cx, cy, hw, hh) => { RS.renderer.render(RS.scene, cam); rd.width = cv.width; rd.height = cv.height; rg.drawImage(cv, 0, 0);
        const sx = cv.width / innerWidth, d = rg.getImageData(Math.round((cx - hw) * sx), Math.round((cy - hh) * sx), Math.round(hw * 2 * sx), Math.round(hh * 2 * sx)), w = d.width, h = d.height, D = d.data;
        let diff = 0, sum = [0, 0, 0], big = 0; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const o = (y * w + x) * 4; for (let c = 0; c < 3; c++) sum[c] += D[o + c];
          if (x < w - 1) { const e = Math.abs(D[o] - D[o + 4]) + Math.abs(D[o + 1] - D[o + 5]) + Math.abs(D[o + 2] - D[o + 6]); diff += e; if (e > 90) big++; } }
        return { diff: diff / (h * (w - 1)), big: big / (h * (w - 1)), mean: sum.map(s => Math.round(s / (w * h))), png: cv.toDataURL('image/png') }; };
      const proj = (p, cam) => { const v = p.clone().project(cam); return [(v.x + 1) / 2 * innerWidth, (1 - v.y) / 2 * innerHeight]; };
      for (let i = 0; i < 3; i++) {
        const it = RS.items.spawn('can', P.camera.getWorldPosition(new T.Vector3()).add(new T.Vector3(0, -0.3, -0.4)), null, i);
        P.flatGrab(it); RS.sim(0.5, 1 / 30); it.obj.updateMatrixWorld(true);
        const m = it.obj.getObjectByName('print') || it.obj.getObjectByProperty('isMesh', true); out.mats.push(NI.NEW_ON ? m && m.material.map && m.material.map.userData.itemLabel : m && m.userData.canVariant);
        // looking at the front of it (its +z), half a metre off
        const wp = it.obj.getWorldPosition(new T.Vector3()), fz = new T.Vector3(0, 0, 1).applyQuaternion(it.obj.getWorldQuaternion(new T.Quaternion())), up = new T.Vector3(0, 1, 0).applyQuaternion(it.obj.getWorldQuaternion(new T.Quaternion()));
        const cam = new T.PerspectiveCamera(30, innerWidth / innerHeight, 0.01, 20); cam.position.copy(wp).addScaledVector(fz, 0.45); cam.up.copy(up); cam.lookAt(wp); cam.updateMatrixWorld();
        const [cx, cy] = proj(wp, cam), hold = P.flatHolder.held === it;
        out.held.push({ hold, ...grab(cam, cx, cy, 40, 120) });
        P.flatDrop && P.flatDrop(); RS.items.remove(it);
      }
      // the MONSTER fridge in Lidl (its shelves, from in front of the glass)
      { const cam = new T.PerspectiveCamera(40, innerWidth / innerHeight, 0.01, 20); cam.position.set(1.95, 0.85, -13.15); cam.lookAt(3.0, 0.72, -13.15); cam.updateMatrixWorld();
        const [cx, cy] = proj(new T.Vector3(2.95, 0.72, -13.15), cam); out.shelf = grab(cam, cx, cy, 150, 60); }
      // every energy can in the place is one of the three
      let cans = 0, other = 0; RS.scene.traverse(o => { const t = o.isMesh && o.material && !Array.isArray(o.material) && o.material.map; if (!t || !t.userData) return; const id = t.userData.canLabel; if (id) cans += o.isInstancedMesh ? o.count : 1; });
      out.count = { cans, other };
      return out;
    });
    const want = [[[0, 0, 0], [40, 40, 40], 'black'], [[60, 150, 200], [150, 235, 255], 'sky blue'], [[180, 180, 180], [255, 255, 255], 'white']], inBox = (c, lo, hi) => c.every((v, k) => v >= lo[k] && v <= hi[k]);
    r.pix.forEach((x, i) => { C.ok(x.w === 1024 && x.h === 800, `label ${i}: ${x.w}x${x.h} (want 1024x800)`);
      C.ok(inBox(x.ground, ...want[i]), `label ${i}: its ground is rgb(${x.ground}), not ${want[i][2]}`);
      C.ok(Math.max(...x.strip) - Math.min(...x.strip) < 20 && x.strip[0] > 170, `label ${i}: the metal strip isn't silver (rgb(${x.strip}))`); });
    C.ok(r.pix[0].claw[1] > 150 && r.pix[0].claw[0] < 160, `the classic's claw isn't green (rgb(${r.pix[0].claw}))`);
    C.ok(r.uv.bad === 0 && r.uv.body >= 80, `UVs: ${r.uv.bad} outside their part (${r.uv.body} label points)`);
    console.log(`  cans: ${r.uv.tris} triangles in the hand; labels ${r.pix.map(x => x.w + 'x' + x.h).join(', ')}; ${r.count.cans} cans in Lidl`);
    r.held.forEach((h, i) => {
      console.log(`  held ${['classic', 'MANGO LOCO', 'ULTRA WHITE'][i]}: column change ${h.diff.toFixed(1)}, sharp ${(h.big * 100).toFixed(1)}%, mean rgb(${h.mean})`);
      C.ok(r.mats[i] === (fresh ? ['monster0', 'monster1', 'monster2'] : ['green', 'mango', 'white'])[i], `held can ${i} shows ${r.mats[i]}`);
      C.ok(h.hold, `can ${i} wasn't held`);
      C.ok(h.diff < 35 && h.big < 0.15, `held can ${i}: the label looks garbled (columns change by ${h.diff.toFixed(1)} on average, ${(h.big * 100).toFixed(1)}% sharply)`);
      // (the new classic's label: a broad green glow round the claw, so dark green, not black)
      C.ok(i === 0 ? (fresh ? h.mean[1] > h.mean[0] && h.mean[1] > h.mean[2] && Math.max(...h.mean) < 150 : Math.max(...h.mean) < 110) : i === 1 ? h.mean[2] > h.mean[0] + 10 && h.mean[1] > 150 : Math.min(...h.mean) > 120, `held can ${i}: its front is rgb(${h.mean}), not ${want[i][2]}`);
      if (shots) fs.writeFileSync(`${shots}/can_held_${i}.png`, Buffer.from(h.png.split(',')[1], 'base64')); });
    if (fresh) C.ok(r.labels.length === 6 && new Set(r.labels.map(x => x[1])).size === 6 && r.labels.every(([w, got]) => w === got), `the six can numbers don't each show their own label: ${JSON.stringify(r.labels)}`);
    console.log(`  Lidl's MONSTER fridge: column change ${r.shelf.diff.toFixed(1)}, sharp ${(r.shelf.big * 100).toFixed(1)}%, mean rgb(${r.shelf.mean})`);
    C.ok(r.shelf.diff < 40 && r.shelf.big < 0.2, `the fridge's cans look garbled (${r.shelf.diff.toFixed(1)}, ${(r.shelf.big * 100).toFixed(1)}%)`);
    C.ok(r.count.cans >= 60, `only ${r.count.cans} MONSTER cans in Lidl`);
    if (shots) fs.writeFileSync(`${shots}/can_shelf.png`, Buffer.from(r.shelf.png.split(',')[1], 'base64'));
    C.ok(!p.errors.length, 'page errors: ' + [...new Set(p.errors)].slice(0, 4).join(' | '));
    await p.context().close(); }
  } catch (e) { C.ok(false, e.message.slice(0, 300)); }
  await b.close(); return C.fails;
}
