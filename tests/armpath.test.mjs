// NOBODY'S ARM GOES THROUGH THEMSELVES, AND NOBODY'S ARM FLAILS (the owner, 31 December 2026: "The arms still go through the body and flail around,
// this should not happen when drinking or at all"). js/armpath.js has the last word on where an arm's drawn. All sixteen, through every movement the game
// has, with where both arms and what's held are written down at every step (tests/lib/armpath.page.js) and worked out in plain numbers by sums that share
// nothing with the game's (tests/lib/armpath.mjs):
//   - ARM, THING: no elbow, forearm, wrist, palm, knuckles or anything held inside their own chest, stomach, hips or head (their own skin and clothes, measured), at any step.
//     Half a centimetre for an arm, one for what's held (a box round it), three for an arm in mid-fall, thrown about by the physics
//   - FAST: how many steps in a hundred a joint may turn faster than an arm does, and WILD: be more than 15 degrees past what one does, at any step
//   - a sip: nothing spilt on the way (the glass within TILT degrees of upright till it's nearly there), the rim at the lips, the elbow never up over the shoulder (RISE cm: Alfie's short forearms leave his about level),
//     four tenths of a second or more on the way up (the rim's the middle of a box round it: a mug's has its handle in it, 3 cm off)
//   - somebody who's been here before is measured and moves like the first time
//   - with the last word switched off, the same movements have plenty inside: the check can see
// Everything for everybody is about four minutes. One part, or some of them: PART=people (every emote, idle, hold, walk, squad pose and five-a-side move), moves
// (sips, eating, taking, putting down, throwing, punching, carrying, hits and falls, hands sent anywhere, into and out of emotes), guns (out, away, changed,
// reloaded, fired, emotes with one); WHO=ronnie,chloe; CLIPS=sip,eat. NEWBODY=1: the new bodies (rs_newbody)
import fs from 'node:fs';
import { launch, newPage, startGame, checker } from './lib/game.mjs';
import { frames, speeds, past, made, TOOLS } from './lib/armpath.mjs';
const ROOT = new URL('../', import.meta.url), LIMITS = JSON.parse(fs.readFileSync(new URL('tools/rig/limits.json', ROOT), 'utf8')), ALL = 'aidan,aidanw,alfie,ben,chloe,connor,dylan,ethan,harry,ian,joe,lewis,noah,oliver,ronnie,tommy';
const WHO = (process.env.WHO || ALL).split(','), PARTS = (process.env.PART || 'people,moves,guns').split(','), CLIPS = process.env.CLIPS || '', ARM = 0.005, THING = 0.01, FAST = { people: 1, moves: 1, guns: 1 }, WILD = { people: 0.3, moves: 0.3, guns: 0.5 }, TILT = 30, RISE = 6, RATE = { shoulder: 920, elbow: 1150, swing: 1150, wrist: 1035, fore: 1150 };      // (ARM, THING metres; FAST, WILD steps in a hundred; RATE degrees a second)

// one person's numbers: how many steps, and what's wrong in them
export function judge(who, r, part, T) { const b = r.data, D = new Float32Array(b.buffer, b.byteOffset, b.length / 4), Z0 = made(r.geo), worst = (k, v, at) => { const w = T.worst[k]; if (!w || v > w[0]) T.worst[k] = [v, at]; };
  for (const c in r.clips) { const L = frames(D, r.clips[c], r.shape), V = speeds(L, r.fps || 60), own = !/^(reach|hit)/.test(c);      // (a hand sent anywhere, or being knocked about, isn't an arm moving itself: only whether it's inside)
    L.forEach((F, i) => { T.n++; const at = `${who} ${c} ${i}`, d = Math.max(F.L.deep, F.R.deep), h = F.held ? F.held.deep : -9; if (d > (/^hit:(down|over)/.test(c) ? 0.03 : ARM)) { T.arm++; worst('arm', d * 100, `${at}: ${F.L.deep > F.R.deep ? 'left ' + F.L.where : 'right ' + F.R.where}`); } if (h > THING) { T.held++; worst('held', h * 100, `${at}: ${F.held.where}`); }
      if (own) for (const S of ['L', 'R']) { const [m, w] = past(F, S, Z0, LIMITS); if (m > 15) { T.wild++; worst('wild', m, `${at} ${S} ${w}`); } } });
    if (own) { T.own += L.length; for (const S of ['L', 'R']) for (const v of V[S]) { let o = 0, k = ''; for (const j in RATE) if (v[j] / RATE[j] > o) { o = v[j] / RATE[j]; k = j; } if (o > 1) { T.fast++; worst('fast', o, `${who} ${c} ${v.i} ${S} ${k}`); } } }
    if (/^sip:/.test(c) && L.some(F => F.held)) { const near = L.map(F => (F.held ? F.held.lips : 9)), best = Math.min(...near), to = near.findIndex(x => x < best + 0.01), rest = L[0].R.p, from = Math.max(0, L.findIndex(F => TOOLS.len(TOOLS.sub(F.R.p, rest)) > 0.01)); T.sips.push({ at: who + ' ' + c, best: best * 100, up: (to - from) / (r.fps || 60), tilt: Math.max(...L.slice(from, to).filter(F => F.held && F.held.lips > 0.12).map(F => F.held.tilt), 0), elbow: Math.max(...L.map(F => F.R.e[1])) * 100 }); } }
  return T; }
export const tally = () => ({ n: 0, own: 0, arm: 0, held: 0, fast: 0, wild: 0, worst: {}, sips: [] });

async function page(b, part) { const p = await newPage(b, { width: 390, height: 844, mobile: true }); p.setDefaultTimeout(120000); await p.addInitScript((nb) => { try { sessionStorage.setItem('rs_rigall', '1'); if (nb) sessionStorage.setItem('rs_newbody', '1'); } catch (e) {} }, process.env.NEWBODY || '');
  await startGame(p, part === 'guns' ? { place: 'garden', mode: 'snd' } : { place: 'grid', mode: 'roam', dev: true });
  await p.evaluate(async () => { RS.renderer.setAnimationLoop(null); window.JLIB = {}; for (const [k, f] of Object.entries({ emotes: 'emotes', idles: 'idles', grips: 'grips', fives: 'fives/anim', fdata: 'fives/data', kit: 'sndkit', ahead: 'gunsahead', joints: 'joints' })) JLIB[k] = await import(`./js/${f}.js`); });
  if (part === 'guns') await p.evaluate(() => { const s = RS.director.snd; s.startT = 0; for (let i = 0; i < 200 && s.phase !== 'live'; i++) { RS.sim(1 / 30); if (s.phase === 'buy') { if (s.closePicker) s.closePicker(); s.H.ends = s.clock; } } s.botsFrozen = true; });
  for (const f of ['tools/studio/everybody.page.js', 'tools/studio/everybody.clips.js', 'tests/lib/armpath.page.js']) await p.evaluate(fs.readFileSync(new URL(f, ROOT), 'utf8') + '\n;JJ.lib = JLIB;');
  if (part !== 'guns') await p.evaluate(() => JJ.things()); return p; }
// (off: these again with the last word switched off, on the same body)
const take = (p, who, part, only, off) => p.evaluate(async ([w, part, only, off]) => { const A = JLIB.joints.ARMS, av = await JJ.make(w); await JLIB.grips.holdsFile('foods/' + w); await JJ.measured(av); try { const Z = { shape: JJ.shape(av), geo: JJ.geo(av) }, o = part === 'people' ? await JJ.everything(av, only) : await JJ.moves(av, only || (part === 'guns' ? 'gun' : '')); let x = null; if (off) { A.out = false; x = { ...Z, ...await JJ.moves(av, off) }; } return { ...Z, ...o, off: x }; } finally { A.out = true; av.dispose(); } }, [who, part, only, off]).then(o => { o.data = Buffer.from(o.data, 'base64'); if (o.off) o.off.data = Buffer.from(o.off.data, 'base64'); return o; });

export default async function () {
  const C = checker('armpath'), b = await launch();
  try { for (const part of PARTS) { const p = await page(b, part), T = tally(), X = tally();
    for (const who of WHO) { const r = await take(p, who, part, CLIPS, part === 'moves' && who === WHO[0] ? 'sip:low,eat:low,carry:walk,hit:held' : ''); if (r.off) judge(who, r.off, part, X); for (const e of r.errs) C.ok(false, `${who} ${e}`); judge(who, r, part, T); }
    const W = (k, u) => (T.worst[k] ? `, worst ${T.worst[k][0].toFixed(1)}${u} (${T.worst[k][1]})` : ''), per = (n) => 100 * n / Math.max(1, T.own); console.log(`  ${part}: ${T.n} steps, ${WHO.length} of them. Inside their own body: an arm in ${T.arm}${W('arm', ' cm')}, what's held in ${T.held}${W('held', ' cm')}`); console.log(`  ${part}: faster than an arm goes ${per(T.fast).toFixed(2)} in a hundred${W('fast', 'x')}; more than 15 degrees past what one does ${per(T.wild).toFixed(2)}${W('wild', '')}`);
    C.ok(T.n > WHO.length * (CLIPS ? 30 : 500), `${part}: only ${T.n} steps were seen`); C.ok(!T.arm, `${part}: an arm was inside its own body at ${T.arm} of ${T.n} steps${W('arm', ' cm')}: js/armpath.js keepOut`); C.ok(!T.held, `${part}: what they held was inside them at ${T.held} of ${T.n} steps${W('held', ' cm')}: js/armpath.js keepOut, js/grips.js heldEnds`);
    C.ok(per(T.fast) <= FAST[part], `${part}: a joint turned faster than an arm does at ${per(T.fast).toFixed(2)} steps in a hundred (${FAST[part]} at most)${W('fast', 'x')}: js/armpath.js follow`); C.ok(per(T.wild) <= WILD[part], `${part}: a joint was more than 15 degrees past what it does at ${per(T.wild).toFixed(2)} steps in a hundred (${WILD[part]} at most)${W('wild', '')}: js/armpath.js, js/joints.js`);
    if (T.sips.length) { const most = (k, s = 1) => T.sips.reduce((a, x) => (s * x[k] > s * a[k] ? x : a)), far = most('best'), tilt = most('tilt'), el = most('elbow'), quick = most('up', -1); console.log(`  sips: ${T.sips.length}; the rim ${far.best.toFixed(1)} cm from the face at the most (${far.at}); ${tilt.tilt.toFixed(0)} degrees off upright on the way (${tilt.at}); the elbow ${el.elbow.toFixed(1)} cm over the shoulder at the highest (${el.at}); up in ${quick.up.toFixed(2)} s at the quickest (${quick.at})`);
      C.ok(far.best < 3.5, `${far.at}: the rim stopped ${far.best.toFixed(1)} cm from the lips: js/armpath.js toMouth`); C.ok(tilt.tilt < TILT, `${tilt.at}: the drink was ${tilt.tilt.toFixed(0)} degrees off upright on its way up (${TILT} at most)`); C.ok(el.elbow < RISE, `${el.at}: the elbow was ${el.elbow.toFixed(1)} cm over the shoulder (${RISE} at most)`); C.ok(quick.up > 0.4, `${quick.at}: up to the mouth in ${quick.up.toFixed(2)} s`); }
    { const again = await p.evaluate(async (w) => { const av = await JJ.make(w), r = av.c.rag; try { await JJ.measured(av); return [r.bones.length, r.rig.names.length, !!(r.bodyB && r.bodyB.left < 0)]; } catch (e) { return [r.bones.length, r.rig && r.rig.names.length, e.message]; } finally { av.dispose(); } }, WHO[0]); C.ok(again[0] === again[1] && again[2] === true, `${WHO[0]} come back a second time: ${again.join(', ')} (bones, the model's, measured): js/armpath.js bodyOf`); }
    if (part === 'moves') { console.log(`  with the last word off, ${WHO[0]}: ${X.arm + X.held} of ${X.n} steps inside`); C.ok(X.arm + X.held > 15, `with js/armpath.js's last word off only ${X.arm + X.held} of ${X.n} steps were inside ${WHO[0]}: this can't see one`); }
    C.ok(!p.errors || !p.errors.length, `page errors: ${(p.errors || []).slice(0, 3).join(' | ')}`); await p.close(); } } finally { await b.close(); }
  return C.fails; }
