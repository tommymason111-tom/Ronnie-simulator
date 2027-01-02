// KICK ABOUT'S SCRAN AND PHONES IN EVERYBODY'S HAND, WORKED OUT BEFOREHAND: node tools/fives/holds.mjs   (as tools/hands/holds.mjs does S&D's bomb)
// Runs the game in a browser, has js/grips.js fit each thing (made just as js/fives/bits.js makes it) to each hand that ever holds it, and writes one file a
// thing: assets/squad/<thing>_holds.prep (js/bodyprep.js's format, gzipped), and fives_holds.json (what they were made from). Fitted as they were wanted,
// ten people's food was 0.7 s behind the line-up. Run it again when a model or its hands, js/grips.js's fit, a hold or one of these shapes changes
// (tests/fivesview.test.mjs says so). A file that's out of date is never used: the game fits it itself.
import fs from 'fs'; import path from 'path'; import zlib from 'zlib'; import crypto from 'crypto'; import { fileURLToPath } from 'url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..'), DIR = path.join(ROOT, 'assets/squad'), { launch, newPage, startGame } = await import(path.join(ROOT, 'tests/lib/game.mjs')), { fitCode } = await import(path.join(ROOT, 'tests/lib/fitcode.mjs'));
const people = fs.readdirSync(DIR).filter(f => /_rig\.glb$/.test(f)).map(f => f.replace(/_rig\.glb$/, '')).sort(), b = await launch(); let out;
try {
  const p = await newPage(b, { width: 390, height: 844, mobile: true }); await p.addInitScript(() => { sessionStorage.setItem('rs_holdfile', '0'); }); await startGame(p, { place: 'cage', mode: 'fives' });
  out = await p.evaluate(async (people) => {
    RS.renderer.setAnimationLoop(null); const G = await import('./js/grips.js'), { held } = await import('./js/fives/bits.js'), { packPrep, readPrep, same } = await import('./js/bodyprep.js'), fv = RS.director.fives, wait = (ms) => new Promise(r => setTimeout(r, ms));
    const T = { burger: { hands: ['lArmR'] }, can: { hands: ['lArmR'] }, phone: { hands: ['lArmR', 'lArmL'], who: ['chloe', 'oliver', 'harry'] } }; for (let i = 0; i < 200; i++) { const lt = []; held('burger', lt); held('can', lt); if (!lt.length) break; await wait(50); } for (const k in T) { const o = T[k].obj = held(k); RS.scene.add(o); T[k].d = { spec: JSON.stringify(G.GRIPS[k]), looks: G.thingLooks(o), who: {} }; } let ms = 0, n = 0;
    for (const ch of people) { const av = fv.mk({ id: 'fh-' + ch, name: '', char: ch }), g = av.c.rag; for (let i = 0; i < 1500 && !g.mesh; i++) await wait(20); if (!g.mesh || !g.digits) continue;
      for (const k in T) if (!T[k].who || T[k].who.includes(ch)) for (const side of T[k].hands) { const t0 = performance.now(), h = G.holdItem(g, side, T[k].obj, k), q = h && h.bake; ms += performance.now() - t0; if (!q || !q.q) continue; n++; T[k].d.who[g.modelKey + '|' + side] = { hand: G.handLooks(g.digits[side]), at: { [h.scale]: { q: q.q, T: Float64Array.from(q.T.elements), pen: q.pen, out: q.out, contact: q.contact, tuck: q.tuck, frame: q.frame } } }; } av.dispose(); }
    const f = {}; let ok = true; for (const k in T) { const y = packPrep(T[k].d); ok = ok && same(readPrep(y), T[k].d); f[k] = btoa(Array.from(y, x => String.fromCharCode(x)).join('')); } return { f, ok, n, ms: Math.round(ms) }; }, people);
  if (p.errors.length) console.log('page errors', p.errors.slice(0, 3));
} finally { await b.close(); }
const want = people.length * 2 + 6; if (out.n !== want || !out.ok) { console.log(out.n, 'of', want, out.ok ? '' : 'NOT THE SAME READ BACK', ': not written'); process.exit(1); }
for (const k in out.f) { const gz = zlib.gzipSync(Buffer.from(out.f[k], 'base64'), { level: 9 }); fs.writeFileSync(path.join(DIR, k + '_holds.prep'), gz); console.log('assets/squad/' + k + '_holds.prep', Math.round(gz.length / 1024) + ' KB'); }
fs.writeFileSync(path.join(DIR, 'fives_holds.json'), JSON.stringify({ note: 'tools/fives/holds.mjs: how everybody holds KICK ABOUT\'s food and phones, as js/grips.js fits it. Run it again when js/grips.js\'s fit changes', fit: crypto.createHash('sha1').update(fitCode(ROOT)).digest('hex').slice(0, 12), holds: out.n }, null, 1) + '\n'); console.log(out.n, 'holds, were', out.ms, 'ms to fit');
