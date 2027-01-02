// TOMMY'S OWN SKIN AS THE GAME FINISHES IT (his scan with the hands made again as one skin, tools/hands/gen2.js; his bones,
// standing with relaxed fingers) and the comparison figure, written out for build.py: node tools/rig/body/export.mjs <folder>
// The hands are made here, fresh, from the game's own maker: assets/squad/tommy_rig.hands2 was made before his last rig and the game turns it down.
import fs from 'fs'; import { room } from '../../studio/lib.mjs';
const OUT = process.argv[2], ROOT = new URL('../../../', import.meta.url); fs.mkdirSync(OUT, { recursive: true });
const spec = JSON.parse(fs.readFileSync(new URL('tools/hands/spec/tommy.json', ROOT), 'utf8'));
const { b, p } = await room({ W: 1000, H: 1300, hands2: true }); await p.evaluate(fs.readFileSync(new URL('tools/studio/man.js', ROOT), 'utf8'));
const r = await p.evaluate(async (spec) => { const T = RS.THREE, gen = await import('./tools/hands/gen2.js'); globalThis.__HANDS2_BUILD = { make: gen.makeHands2, spec: () => spec, out: [] };
  const pup = RS.net.makeAvatar({ id: 'body_t', name: '', char: 'tommy' }); pup.noTag = true; for (let i = 0; i < 1500 && !(pup.c.rag && pup.c.rag.mesh); i++) await new Promise(q => setTimeout(q, 20)); const r = pup.c.rag, made = globalThis.__HANDS2_BUILD.out.map(e => [e.url, e.same, e.stats]); globalThis.__HANDS2_BUILD = null;
  const b64 = (a) => { const u = new Uint8Array(a.buffer, a.byteOffset, a.byteLength); let s = ''; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode.apply(null, u.subarray(i, i + 8192)); return btoa(s); };
  const m = r.mesh, g = m.geometry, o = { attrs: {}, bones: [], made, joints: {}, keys: Object.keys(g.attributes) };
  for (const k in g.attributes) { const a = g.attributes[k]; o.attrs[k] = { t: a.array.constructor.name, n: a.itemSize, norm: a.normalized, d: b64(a.array) }; }
  o.index = { t: g.index.array.constructor.name, d: b64(g.index.array) }; const B = m.skeleton.bones; B.forEach((q, i) => o.bones.push({ name: q.name, parent: B.indexOf(q.parent), inv: m.skeleton.boneInverses[i].toArray(), w: q.matrixWorld.toArray() }));
  const D = r.digits; o.digits = Object.fromEntries(Object.keys(D).map(s => { const h = D[s].h, q = {}; for (const k in h) { const v = h[k]; try { const t = JSON.stringify(v); if (t && t.length < 6000) q[k] = JSON.parse(t); } catch (e) {} } return [s, q]; }));
  MAN.pose(MAN.stand()); let mm = null; MAN.g.traverse(q => { if (q.isMesh) mm = q; }); const mg = mm.geometry; o.man = { p: b64(new Float32Array(mg.attributes.position.array)), i: b64(new Uint32Array(mg.index.array)), j: MAN.stand() };
  return o; }, spec);
fs.writeFileSync(`${OUT}/skin.json`, JSON.stringify(r)); console.log(JSON.stringify({ made: r.made, keys: r.keys, bones: r.bones.length })); await b.close(); process.exit(0);
