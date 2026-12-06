// RONNIE'S RETCH (2.31.263): the gag when veg gets in is his real voice, one of three clips (assets/voices/ronnie/retch/), never the
// same one twice running, played on the voice bus. A phone, 390x844 with touch. Another character's game keeps the old sound.
import fs from 'node:fs';
import { launch, newPage, startGame, checker } from './lib/game.mjs';
export default async function () {
  const C = checker('retch'), b = await launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
  const man = JSON.parse(fs.readFileSync(new URL('../assets/voices/manifest.json', import.meta.url), 'utf8'));
  C.ok(JSON.stringify(man.ronnie.retch) === '["retch_1","retch_2","retch_3"]', `the manifest doesn't list his three retches: ${JSON.stringify(man.ronnie.retch)}`);
  for (const h of man.ronnie.retch || []) C.ok(fs.existsSync(new URL(`../assets/voices/ronnie/retch/${h}.mp3`, import.meta.url)) && fs.statSync(new URL(`../assets/voices/ronnie/retch/${h}.mp3`, import.meta.url)).size < 40000, `${h}.mp3 is missing or big`);
  try {
    const p = await newPage(b, { width: 390, height: 844, mobile: true });
    await p.addInitScript(() => { const c0 = AudioNode.prototype.connect, E = window.__edges = new Map(); AudioNode.prototype.connect = function (d, ...r) { (E.get(this) || E.set(this, []).get(this)).push(d); return c0.call(this, d, ...r); };
      const s0 = AudioBufferSourceNode.prototype.start; window.__srcs = []; AudioBufferSourceNode.prototype.start = function (...a) { window.__srcs.push(this); return s0.apply(this, a); }; });
    await startGame(p, { place: 'pub', mode: 'roam' });
    const r = await p.evaluate(async () => {
      const A = await import('./js/audio.js'); A.initAudio(); try { await A.audioCtx().resume(); } catch (e) {}
      const V = await import('./js/voices.js');
      for (let i = 0; i < 100; i++) { await new Promise(res => setTimeout(res, 100)); if (V.ronnieRetch && (window.__ready = window.__ready || 0, true)) { /* wait for the decode */ const n0 = V.PLAYED.length; if (V.ronnieRetch()) { V.PLAYED.pop(); window.__srcs.pop(); break; } } }
      const E = window.__edges, reach = (n, goal, seen = new Set()) => n === goal || (!seen.has(n) && seen.add(n) && (E.get(n) || []).some(d => reach(d, goal, seen)));
      const ids = [], buses = [];
      const n0 = V.PLAYED.length, s0 = window.__srcs.length, paths = [];
      for (let i = 0; i < 12; i++) { A.sfx('bleurgh', null, 1); const rec = V.PLAYED[V.PLAYED.length - 1]; ids.push(rec && rec.h); }
      const srcs = window.__srcs.slice(s0), gains = [...E.keys()].filter(n => n instanceof GainNode);
      // the voice bus: the second of the gains plugged into the master (music, voices, narrator, fx, ...)

      const master = gains.find(g => gains.filter(x => (E.get(x) || []).includes(g)).length >= 5), bus = gains.filter(g => (E.get(g) || []).includes(master));
      const voiceBus = bus[1];      // (initAudio's order: music, voices, narrator, fx, ambience, chat)
      return { ids, n: V.PLAYED.length - n0, srcs: srcs.length, onVoice: srcs.length && srcs.every(s => reach(s, voiceBus)), onFx: srcs.some(s => reach(s, bus[3])), nbus: bus.length };
    });
    const set = new Set(r.ids);
    C.ok(r.ids.length === 12 && r.ids.every(h => ['retch_1', 'retch_2', 'retch_3'].includes(h)), `a retch wasn't one of his three clips: ${JSON.stringify(r.ids)}`);
    C.ok(set.size === 3, `12 retches never used all three clips: ${JSON.stringify(r.ids)}`);
    C.ok(r.ids.every((h, i) => i === 0 || h !== r.ids[i - 1]), `the same retch twice running: ${JSON.stringify(r.ids)}`);
    C.ok(r.nbus === 6 && r.onVoice && !r.onFx, `the retch isn't on the voice bus: ${JSON.stringify(r)}`);
    // playing as someone else in a room: the old sound
    const o = await p.evaluate(async () => { const V = await import('./js/voices.js'); const n0 = V.PLAYED.length; window.RS.net = { connected: true, char: 'tommy' }; const ok = V.ronnieRetch(); return { ok, n: V.PLAYED.length - n0 }; });
    C.ok(!o.ok && !o.n, `someone else's game played Ronnie's retch: ${JSON.stringify(o)}`);
    C.ok(!p.errors.length, 'page errors: ' + p.errors.slice(0, 3).join(' | '));
    await p.context().close();
  } finally { await b.close(); }
  return C.fails;
}
