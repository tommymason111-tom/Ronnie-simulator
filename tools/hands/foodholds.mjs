// EVERYTHING THERE IS TO EAT AND DRINK, IN EVERYBODY'S HAND, WORKED OUT BEFOREHAND: node tools/hands/foodholds.mjs
// Runs the game in a browser, has everybody hold every food and drink there is (each shape it comes in) as somebody else sees them hold it while they
// play (js/mpsync.js: food first, js/grips.js EATEN), and keeps the holds, a file a person: assets/squad/foods/<who>_holds.prep (js/bodyprep.js's
// format, gzipped; a hand's turns to the nearest thirty-thousandth), and foods.json (what they were made from). Fitted as they were wanted, each new
// thing in each new person's hand was a tenth of a second or more of everybody else's game. Run it again when tools/hands/allholds.mjs has to be, and
// when there's a new food. A hold that's out of date is never used: the game fits it itself. PEOPLE=a,b: only them. SECS=80: stops itself after so
// long, and goes on from there the next time (it says who's left)
import fs from 'fs'; import path from 'path'; import zlib from 'zlib'; import crypto from 'crypto'; import { fileURLToPath } from 'url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..'), SQ = path.join(ROOT, 'assets/squad'), DIR = path.join(SQ, 'foods'), { launch, newPage, startGame } = await import(path.join(ROOT, 'tests/lib/game.mjs')), { fitCode } = await import(path.join(ROOT, 'tests/lib/fitcode.mjs'));
const all = fs.readdirSync(SQ).filter(f => /_rig\.glb$/.test(f)).map(f => f.replace(/_rig\.glb$/, '')).sort(), fit = crypto.createHash('sha1').update(fitCode(ROOT)).digest('hex').slice(0, 12), MAN = path.join(DIR, 'foods.json'), T0 = Date.now(), SECS = +(process.env.SECS || 0);
fs.mkdirSync(DIR, { recursive: true }); const man = fs.existsSync(MAN) ? JSON.parse(fs.readFileSync(MAN, 'utf8')) : { note: 'tools/hands/foodholds.mjs: how everybody holds everything there is to eat and drink, as js/grips.js fits it. Run it again when the fit changes', who: {} };
const left = () => all.filter(w => process.env.PEOPLE ? process.env.PEOPLE.split(',').includes(w) && !done.has(w) : !man.who[w] || man.who[w].fit !== fit), done = new Set();
if (!left().length) { console.log('all in date'); process.exit(0); }
const b = await launch(); let bad = 0; try {
  const p = await newPage(b, { width: 390, height: 844, mobile: true }); p.setDefaultTimeout(600000); await p.addInitScript(() => { sessionStorage.setItem('rs_holdfile', '0'); sessionStorage.setItem('rs_holdsmade', '1'); }); await startGame(p, { place: 'grid', mode: 'roam', dev: true }); await p.evaluate(async () => { RS.renderer.setAnimationLoop(null); });
  const n = await p.evaluate(async () => { const { FOODS } = await import('./js/config.js'), N = await import('./js/newitems.js'), wait = (ms) => new Promise(r => setTimeout(r, ms)), L = window.__items = [];
    for (const type in FOODS) for (let v = 0; v < N.variants(type); v++) { const it = RS.items.spawn(type, new RS.THREE.Vector3(0, -30, 0), null, v); it.obj.scale.setScalar(1); it.obj.updateMatrixWorld(true); L.push(it); }
    for (let i = 0; i < 1200 && L.some(it => it.waiting); i++) await wait(20); return { n: L.length, waiting: L.filter(it => it.waiting).map(it => it.type), ms: 0 }; }); if (n.waiting.length) { console.log('models that never came:', n.waiting.join(' ')); bad++; }
  for (const who of left()) { if (SECS && (Date.now() - T0) / 1000 > SECS) break;
    const r = await p.evaluate(async (ch) => { const G = await import('./js/grips.js'), { packPrep, readPrep, same } = await import('./js/bodyprep.js'), wait = (ms) => new Promise(q => setTimeout(q, ms)), M = G.gripStats.made; M.length = 0;
      const av = RS.net.makeAvatar({ id: 'fh-' + ch, name: '', char: ch }), g = av.c.rag; for (let i = 0; i < 1500 && !(g.digits && g.digits.lArmR); i++) await wait(20); if (!g.digits) return { bad: 'no hands' };
      const pose = { t: 'p', c: ch, h: [0, 1.62, 0], q: [0, 0, 0, 1], l: [-0.25, 1, 0], rh: [0.25, 1, 0], s: 1, st: 0, flat: 1 }; for (let i = 0; i < 6; i++) av.update(1 / 15, pose); const none = [];
      for (const it of __items) { const was = M.length; if (!G.holdItem(g, 'lArmR', it.obj, it.type, { level: true })) none.push(it.type); G.releaseItem(g, 'lArmR'); if (M.length === was && !M.some(m => m.type.replace('~', '') === it.type)) none.push(it.type + '?'); if (it === __items[20]) await wait(0); }
      const D = { hand: M[0].hand, spec: {}, at: {} }; for (const m of M) { if (!m.key.startsWith(ch + '|lArmR|')) continue; D.spec[m.type] = m.spec; D.at[m.key] = { type: m.type, looks: m.looks, box: m.box, q: Int16Array.from(m.b.q, v => Math.round(Math.max(-1, Math.min(1, v)) * 32767)), T: Float32Array.from(m.b.T.elements) }; }
      const y = packPrep(D); let s = ''; for (let i = 0; i < y.length; i += 8192) s += String.fromCharCode(...y.subarray(i, i + 8192)); av.dispose(); return { n: Object.keys(D.at).length, none, ms: Math.round(M.reduce((a, m) => a + m.b.ms, 0)), same: same(readPrep(y), D), b64: btoa(s) }; }, who);
    if (r.bad || !r.n || !r.same || r.none.length) { console.log(who, r.bad || '', r.same ? '' : 'NOT THE SAME READ BACK', (r.none || []).join(' ')); bad++; if (r.bad || !r.n || !r.same) { done.add(who); if (!process.env.PEOPLE) break; continue; } }
    const gz = zlib.gzipSync(Buffer.from(r.b64, 'base64'), { level: 9 }); fs.writeFileSync(path.join(DIR, who + '_holds.prep'), gz); man.who[who] = { fit, holds: r.n }; done.add(who); fs.writeFileSync(MAN, JSON.stringify(man, null, 1) + '\n'); console.log(who, r.n, 'holds,', (gz.length / 1024).toFixed(1) + ' KB, were', r.ms, 'ms to fit;', Math.round((Date.now() - T0) / 1000) + ' s'); }
} finally { await b.close(); }
console.log(left().length ? 'still to do: ' + left().join(' ') : 'everybody done'); process.exit(bad ? 1 : 0);
