// A THING'S HOLD IN EVERYBODY'S HAND, WORKED OUT BEFOREHAND: node tools/hands/holds.mjs
// Runs the game in a browser, has js/grips.js fit S&D's bomb to every squad model's left hand as the game would (at the size it's carried, and the size it's
// planted), and writes the answers in one file (assets/squad/bomb_holds.prep: js/bodyprep.js's format, gzipped) plus bomb_holds.json (what it was made from).
// Run it again when a model or its hands, js/grips.js's fit, the bomb's hold (GRIPS) or its model changes (tests/lint.test.mjs, tests/bombhold.test.mjs say so).
// A file that's out of date is never used: the game fits it itself.
import fs from 'fs'; import path from 'path'; import zlib from 'zlib'; import crypto from 'crypto'; import { fileURLToPath } from 'url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..'), DIR = path.join(ROOT, 'assets/squad'), { launch, newPage, startGame } = await import(path.join(ROOT, 'tests/lib/game.mjs')), { fitCode } = await import(path.join(ROOT, 'tests/lib/fitcode.mjs'));
const people = fs.readdirSync(DIR).filter(f => /_rig\.glb$/.test(f)).map(f => f.replace(/_rig\.glb$/, '')).sort(), b = await launch(); let out;
try {
  const p = await newPage(b, { width: 390, height: 844, mobile: true }); await p.addInitScript(() => { sessionStorage.setItem('rs_holdfile', '0'); }); await startGame(p, { place: 'grid', mode: 'roam', dev: true });
  out = await p.evaluate(async (people) => {
    RS.renderer.setAnimationLoop(null); const G = await import('./js/grips.js'), { bombModel, BOMB_HELD } = await import('./js/snd.js'), { packPrep, readPrep, same } = await import('./js/bodyprep.js'), wait = (ms) => new Promise(r => setTimeout(r, ms));
    const m = bombModel().mesh, side = 'lArmL', data = { spec: JSON.stringify(G.GRIPS.bomb), looks: G.thingLooks(m), who: {} }, ms = {}; RS.scene.add(m);
    for (const ch of people) { const av = RS.net.makeAvatar({ id: 'hh-' + ch, name: '', char: ch }), g = av.c.rag; for (let i = 0; i < 1500 && !g.mesh; i++) await wait(20); if (!g.mesh || !g.digits) continue;
      const at = {}, t0 = performance.now(); for (const s of BOMB_HELD) { m.scale.setScalar(s); const h = G.holdItem(g, side, m, 'bomb'), k = h && h.bake; if (!k || !k.q) continue; at[h.scale] = { q: k.q, T: Float64Array.from(k.T.elements), pen: k.pen, out: k.out, contact: k.contact, tuck: k.tuck, frame: k.frame }; }
      ms[ch] = Math.round(performance.now() - t0); if (Object.keys(at).length === BOMB_HELD.length) data.who[g.modelKey + '|' + side] = { hand: G.handLooks(g.digits[side]), at }; av.dispose(); }
    const bytes = packPrep(data); return { b64: btoa(Array.from(bytes, x => String.fromCharCode(x)).join('')), same: same(readPrep(bytes), data), n: Object.keys(data.who).length, ms }; }, people);
  if (p.errors.length) console.log('page errors', p.errors.slice(0, 3));
} finally { await b.close(); }
if (out.n !== people.length || !out.same) { console.log(out.n, 'of', people.length, out.same ? '' : 'NOT THE SAME READ BACK', ': not written'); process.exit(1); }
const gz = zlib.gzipSync(Buffer.from(out.b64, 'base64'), { level: 9 }); fs.writeFileSync(path.join(DIR, 'bomb_holds.prep'), gz);
fs.writeFileSync(path.join(DIR, 'bomb_holds.json'), JSON.stringify({ note: 'tools/hands/holds.mjs: how everybody holds S&D\'s bomb, as js/grips.js fits it. Run it again when js/grips.js\'s fit changes', fit: crypto.createHash('sha1').update(fitCode(ROOT)).digest('hex').slice(0, 12), ms: out.ms }, null, 1) + '\n');
console.log('assets/squad/bomb_holds.prep', people.length, 'people,', Math.round(gz.length / 1024) + ' KB, was', Object.values(out.ms).reduce((a, x) => a + x, 0), 'ms');
