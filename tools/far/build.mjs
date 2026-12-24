// EACH CHARACTER'S SHORTER LISTS OF TRIANGLES, MADE BEFOREHAND (js/farpeople.js): node tools/far/build.mjs [chars]
// Runs the game in a browser, takes each character's finished body as the game has it (skin, hands, belly) in five real
// poses, and has tools/far/lists.py (python3, numpy, meshoptimizer) make the lists: assets/squad/<who>_rig.far, and
// assets/squad/far.json (what each was made from). Run it again whenever a model or its hands change: tests/lint.test.mjs
// says so, and until then the game draws that one in full.
import fs from 'fs'; import os from 'os'; import path from 'path'; import crypto from 'crypto'; import { execFileSync } from 'child_process'; import { fileURLToPath } from 'url';
const HERE = path.dirname(fileURLToPath(import.meta.url)), ROOT = path.resolve(HERE, '../..'), SQ = path.join(ROOT, 'assets/squad'), { launch, newPage, startGame } = await import(path.join(ROOT, 'tests/lib/game.mjs'));
const chars = (process.argv[2] || 'tommy,ronnie,ethan,ben,lewis,chloe,aidanw,aidan,dylan,ian,oliver,noah,harry,alfie,connor,joe').split(','), sha = (f) => { f = path.join(SQ, f); return fs.existsSync(f) ? crypto.createHash('sha1').update(fs.readFileSync(f)).digest('hex').slice(0, 12) : ''; };
const tmp = path.join(os.tmpdir(), 'far-body-' + process.pid), man = path.join(SQ, 'far.json'), made = {}, b = await launch();
try {
  const p = await newPage(b, { width: 390, height: 844, mobile: true }); await startGame(p, { place: 'grid', mode: 'roam', dev: true }); await p.evaluate(() => { RS.renderer.setAnimationLoop(null); sessionStorage.setItem('rs_rigall', '1'); });
  for (const ch of chars) {
    const r = await p.evaluate(async (ch) => {
      const T = RS.THREE, An = await import('./js/anatomy.js'), RG = await import('./js/rig.js'), { farPrint } = await import('./js/farpeople.js'), wait = (ms) => new Promise(r => setTimeout(r, ms));
      const pup = RS.net.makeAvatar({ id: 'far_' + ch, name: '', char: ch }); pup.noTag = true; for (let i = 0; i < 900 && !(pup.c.rag && pup.c.rag.mesh && pup.c.rag.modelLoaded); i++) await wait(20); const rag = pup.c.rag, g = rag.qlod.base, A = g.attributes, m = rag.mesh, n = A.position.count, arr = {};
      const b64 = (a) => { const u = new Uint8Array(a.buffer, a.byteOffset, a.byteLength); let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode.apply(null, u.subarray(i, i + 32768)); return btoa(s); };
      arr.P = b64(A.position.array); arr.N = b64(Float32Array.from(A.normal.array)); arr.U = b64(Float32Array.from(A.uv.array)); arr.I = b64(Uint32Array.from(g.index.array)); if (g.morphAttributes.position) arr.M = b64(Float32Array.from(g.morphAttributes.position[0].array));
      // the same corners in five real poses, as the chip puts them: a stride, the other foot, eating with the mouth open and the eyes shut, fists, knocked down
      const P0 = RS.player, fw = new T.Vector3(P0.fwd.x, 0, P0.fwd.z).normalize(), at = P0.head.clone().addScaledVector(fw, 3), q = new T.Quaternion().setFromEuler(new T.Euler(0, Math.atan2(-fw.x, -fw.z) - Math.PI, 0, 'YXZ')), side = new T.Vector3(-fw.z, 0, fw.x), v = new T.Vector3();
      const step = (k, o = {}) => { for (let i = 0; i < k; i++) { if (o.walk) at.addScaledVector(side, o.walk / 60); RS.sim(1 / 60, 1 / 60); const h = at.clone(); h.y = 1.62; const rh = o.eat ? h.clone().setY(1.62 * rag.height / 1.68 - 0.08).addScaledVector(fw, -0.12) : h.clone().add(new T.Vector3(0.2, -0.55, 0.1)); pup.update(1 / 60, { t: 'p', c: ch, h: h.toArray(), q: q.toArray(), l: h.clone().add(new T.Vector3(-0.2, -0.55, 0.1)).toArray(), rh: rh.toArray(), s: 1, st: 0, flat: 1 }); } };
      const snap = () => { let top = m; while (top.parent) top = top.parent; top.updateMatrixWorld(true); m.skeleton.update(); const o = new Float32Array(n * 3), c = [0, 0, 0]; for (let i = 0; i < n; i++) { m.getVertexPosition(i, v); v.applyMatrix4(m.matrixWorld).toArray(o, i * 3); for (let k = 0; k < 3; k++) c[k] += o[i * 3 + k] / n; } for (let i = 0; i < n * 3; i++) o[i] -= c[i % 3]; return b64(o); };
      for (let i = 0; i < 100 && !rag.clips; i++) await wait(20);
      step(40, { walk: 1.6 }); arr.Q0 = snap(); step(17, { walk: 1.6 }); arr.Q1 = snap(); RG.setFace(rag, { surprise: 1 }, 5); step(30, { eat: 1 }); const F = rag.rig.skin && rag.rig.skin.face; if (F) F.nextBlink = -1; step(4, { eat: 1 }); arr.Q2 = snap();
      for (let i = 0; i < 30; i++) { for (const S of ['lArmL', 'lArmR']) An.poseHand(rag, S, { thumb: 1, index: 1, middle: 1, ring: 1, pinky: 1 }, 1); step(1); } arr.Q3 = snap(); rag.setMode('ragdoll', 0.2); step(40); arr.Q4 = snap();
      const out = { ch, who: rag.modelKey, print: farPrint(g), parts: {} }; try { pup.dispose(); } catch (e) {} return { out, arr }; }, ch);
    const bufs = []; let o = 0; for (const k in r.arr) { const q = Buffer.from(r.arr[k], 'base64'); r.out.parts[k] = [o, q.length]; o += q.length; bufs.push(q); } fs.writeFileSync(tmp + '.bin', Buffer.concat(bufs)); fs.writeFileSync(tmp + '.json', JSON.stringify(r.out));
    const f = r.out.who + '_rig'; console.log(execFileSync('python3', [path.join(HERE, 'lists.py'), tmp + '.json', tmp + '.bin', path.join(SQ, f + '.far')], { encoding: 'utf8' }).trim()); made[f + '.far'] = { glb: sha(f + '.glb'), hands: sha(f + '.hands') };
  }
  if (p.errors.length) console.log('page errors:', p.errors.slice(0, 3));
} finally { await b.close(); for (const x of ['.bin', '.json']) try { fs.unlinkSync(tmp + x); } catch (e) {} }
const files = { ...(fs.existsSync(man) ? JSON.parse(fs.readFileSync(man, 'utf8')).files : {}), ...made }; fs.writeFileSync(man, JSON.stringify({ files: Object.fromEntries(Object.entries(files).sort(([a], [z]) => (a < z ? -1 : 1))) }, null, 1) + '\n');
