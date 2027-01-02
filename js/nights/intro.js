// 5 NIGHTS: THE INTRO (docs/modes/nights.md): the advert from when they were new, in broad daylight, then what somebody filmed, then the same rooms now. Drawn live by the same hand as the nights, a minute and a half, skipped with one button.
//   makeIntro({ F, view, snd, hud, props, calm }) -> { need(), ready(), draw(dt) -> true when it's over, hush(), dispose() }      SAY: who says what, when, and the words under it
// The words are said by two voices made beforehand (tools/nights/intro_voice.py, assets/nights/intro/): without sound, or if they never come, the words on the screen carry it.
import { fxOut } from '../audio.js';
import { DEN, VIEWS, DAYS } from './plan.js';
import { POSES, ARMS, LIT } from './folk.js';
import { fovFor, toward } from './view.js';
import { near, smirk } from './near.js';
import { stride, STRIDE } from './walk.js';
import { loadGuest } from './guest.js';
const GUESTS = ['trev', 'lind', 'kev', 'yas', 'sid'];
const { min, max, sin, floor, atan2, abs, PI, hypot } = Math, sm = (a, b, t) => { const k = min(1, max(0, (t - a) / (b - a))); return k * k * (3 - 2 * k); }, mix = (a, b, k) => a + (b - a) * k;
// [the clip, when, how long, the words: [from (seconds into it), what's on the screen]]. cut: it stops dead there
export const SAY = [
  ['a1', 0.9, 5.96, [[0, 'The Oysterfleet, Canvey Island!'], [3.02, 'And behind the bar... the FUTURE!']]],
  ['a2', 7.1, 2.72, [[0, 'Say hello... to your new bar staff!']]],
  ['r1', 10.1, 3.58, [[0, 'Hello! I am Ronnie.'], [1.95, 'I already know what you are having.']]],
  ['r2', 13.9, 5.25, [[0, 'Alright? Lewis.'], [2.05, 'Glasses, tables, gossip.'], [3.5, 'I do not need a break.']]],
  ['r3', 19.35, 4.99, [[0, 'Aidan O, at your service!'], [2.3, 'Nine hundred pints.'], [4.0, 'None spilt.']]],
  ['r4', 24.55, 3.84, [[0, 'Ben. Kitchen.'], [1.2, 'The pie is good.'], [2.3, 'Do not ask about the pie.']]],
  ['a3', 28.7, 2.9, [[0, 'They pour!'], [1.0, 'They carry!'], [2.02, 'They sing!']]],
  ['a4', 32.4, 5.15, [[0, 'Never late!'], [1.12, 'Never poorly!'], [2.45, 'And they never, EVER stop smiling!']]],
  ['n1', 40.2, 0.94, [[0, 'That was the advert.']]],
  ['n2', 42.0, 9.12, [[0, 'And they were brilliant.'], [2.7, 'For one whole summer, people came from as far away as Basildon,'], [6.75, 'just to be handed a pint by a machine.']]],
  ['n3', 51.5, 1.31, [[0, 'Most of them were lovely.']]],
  ['p1', 53.6, 3.4, [[0, '"Oi. Robot. Robot! Oi! Robot!"'], [2.3, '"Do you know any jokes?"']]],
  ['q1', 57.2, 2.17, [[0, '"I am carrying pints, sir."']]],
  ['p2', 59.6, 3.84, [[0, '"Is that your real face?"'], [1.9, '"What is that, rubber? Is it rubber?"']]],
  ['q2', 63.6, 3.19, [[0, '"Please do not touch the face, sir."']]],
  ['p3', 66.9, 4.6, [[0, '"Beep boop! Beep boop!"'], [1.9, '"Look at me, I am Aidan! Beep boop!"']]],
  ['q3', 71.6, 3.21, [[0, '"Ha. Ha."'], [1.7, '"Very good, sir."']]],
  ['v3', 75.9, 1.31, [[0, '"Last orders, sir."']]],
  ['v2', 77.3, 4.95, [[0, '"No no no no! I\'ve PAID!"'], [2.1, '"I have PAID!"'], [2.9, '"Ask Sharon! SHARON!"'], [4.6, '"SHA-"']]],
  ['n4', 83.7, 6.24, [[0, 'The pub shut.'], [2.0, 'Everybody went home.'], [4.3, 'Nobody switched them off.']]],
  ['n5', 91.0, 6.19, [[0, 'They\'ve been in there ever since.'], [3.2, 'In the dark.'], [5.05, 'Still on shift.']]],
  ['n6', 98.3, 9.48, [[0, 'Now it\'s opening again.'], [1.8, 'And somebody has to sit where the DJ used to, and watch them.'], [7.0, 'Midnight till six. Five nights.']]],
  ['n7', 108.9, 4.6, [[0, 'It\'s easy money.'], [3.0, 'Just don\'t let them serve you.']]],
];
// (and whoever's filming, under his breath, over the top of it)
export const OVER = [['v1', 78.6, 2.45]], END = 115.1, AT = { shut: 83.6, ring: 90.8, seat: 98.0, dark: 110.6 }, DRAG = 75.5, TAG = [[10, 'RONNIE', 'Behind the bar'], [13.8, 'LEWIS', 'In the conservatory'], [19.25, 'AIDAN O', 'In the restaurant'], [24.45, 'BEN', 'In the kitchen'], [28.5]];
// when each place is wanted, and when it's done with
const WHEN = [['dcons', -9, 32], ['dbar', -9, 91], ['dfloor', -9, 75.6], ['kitchen', 8, 120], ['drest', 9, 29.9], ['stage', 31, 120], ['dback', 54, 82.4], ['rest', 82.5, 120], ['lounge', 82.5, 120]];
const FONT = [5.03, 4.65], GRIN = { lid: -1.0, lip: [0.10, 0.62, 0, 0.30] }, UPW = (k, n) => ({ u: [0.75, -0.25 + 0.2 * k, 0.3], f: [0.25 + 0.30 * sin(n), 0.95, 0.25], h: [0.25 + 0.35 * sin(n + 0.3), 0.95, 0.12], p: [0, 0.1, 1] });      // (an arm up, waving)
const urls = (k) => new URL('../../assets/nights/intro/' + k + '.mp3', import.meta.url);
export function makeIntro({ F, view, snd, hud, props, calm = false }) {
  let T = 0, cap = -1, tag = -1, rec = -1, gone = false; const fx = {}, clip = {}, on = {}, G = {}, VOX = [...SAY.map(q => [q[0], q[1], q[2]]), ...OVER], at = (n) => VIEWS[n] || DAYS[n];
  const got = VOX.map(([k]) => fetch(urls(k)).then(r => { if (!r.ok) throw 0; return r.arrayBuffer(); }).then(b => { clip[k] = b; }).catch(() => { clip[k] = null; }));
  // (the customers: they come when they come, and it goes on without them if they don't)
  for (const w of GUESTS) got.push(loadGuest(w).then(g => { if (gone) g.dispose(); else G[w] = g; }).catch(e => console.warn('nights guest', w, e && e.message)));
  // (a clip turned into sound when the page is allowed to make any: after the first tap)
  const sound = (k) => { const q = fxOut(), b = clip[k]; if (!q || !b) return null; if (b instanceof ArrayBuffer) { clip[k] = undefined; q.ctx.decodeAudioData(b).then(a => { clip[k] = gone ? null : a; }, () => { clip[k] = null; }); return null; } return b; };
  const shh = (k) => { const h = on[k]; if (h) { delete on[k]; try { h.stop(); } catch (e) {} } }, talk = (k, from) => { const b = sound(k), q = fxOut(); if (!b || from > b.duration - 0.05) return; const s = q.ctx.createBufferSource(), g = q.ctx.createGain(); s.buffer = b; g.gain.value = k === 'v1' ? 1.0 : 1.25; s.connect(g); g.connect(q.out); s.start(0, max(0, from)); on[k] = s; s.onended = () => { s.disconnect(); g.disconnect(); }; };
  const guest = (w, x, z, yaw, how = 'look', n = 0) => { const g = G[w]; if (!g) return null; const o = { at: [x, 0, z], yaw }; if (how === 'clap') { o.a = 'clap0'; o.b = 'clap1'; o.k = 0.5 + 0.5 * sin(T * 15 + n); } else if (how === 'hop') { o.a = 'hop0'; o.b = 'hop1'; o.k = 0.5 - 0.5 * sin(T * 8 + n); } else if (how === 'tell') { o.a = 'tell0'; o.b = 'tell1'; o.k = 0.5 + 0.5 * sin(T * 4.3 + n); } else { o.a = 'lookl'; o.b = 'lookr'; o.k = sm(-0.6, 0.6, sin(T * 0.8 + n)); } return g.put(o); };
  const once = (k, t, name, o) => { if (T >= t && !fx[k]) { fx[k] = 1; snd.play(name, o); } };
  // somebody, doing something: what a pose wants, with breath in it and somewhere to look
  const who = (w, x, z, yaw, P, to, n = 0) => { const f = F[w], b = sin(T * 1.9 + n); P.at = [x + (P.at ? P.at[0] : 0), P.at ? P.at[1] : 0, z]; P.yaw = yaw; P.che = P.che ? [P.che[0] + 0.012 * b, P.che[1], P.che[2]] : [0.012 * b, 0, 0]; if (to) { f._look = f._look || LIT.ld.value[0].clone().constructor && new LIT.up.value.constructor(); P.look = f._look.set(...to); } P.eyes = P.eyes ?? 1; f.pose(P); return f; };
  const beat = (t) => abs(sin(t * PI / 0.54)), walk = (w, x0, z0, x1, z1, t, n, P = {}) => { const d = hypot(x1 - x0, z1 - z0), k = min(1, t * 1.05 / d), on = k < 1 ? 1 : 0, S = stride(d * k / STRIDE + n, on ? 0.9 : 0.12), y = atan2(x1 - x0, z1 - z0) * 180 / PI; return [mix(x0, x1, k) + S.x, mix(z0, z1, k), y, { at: [0, S.y * on, 0], legs: S.legs, pel: S.pel, che: S.che, L: S.L, R: S.R, ...P }]; };
  const at3 = (w) => [VIEWS.stage.stand[w][0], VIEWS.stage.stand[w][1] + (w === 'aidan' ? 0.14 : 0), 270 + (w === 'ronnie' ? 0 : w === 'lewis' ? 14 : -8)];
  // the three behind the bar with something to do. g: how hard they're smiling at you; sing: mouths going
  const line3 = (o = {}) => { const e = o.look || DAYS.dbar.eye, g = o.grin ?? 1, b = beat(T), L = [], face = (k) => ({ lid: -1.02, lip: [0.10 * g + (o.sing ? 0.1 : 0), 0.62 * g, 0, 0.3], jaw: k === 0 && o.jaw !== undefined ? o.jaw : o.sing ? 0.05 + 0.5 * max(0, sin(T * 11.6 + k * 0.5)) * (0.6 + 0.4 * sin(T * 3.1 + k)) : 0.02, track: o.track ?? 0.75 }), mv = o.still ? 0 : 1;
    { const [x, z, y] = at3('ronnie'); L.push(who('ronnie', x, z, y, { ...POSES.mic('ronnie'), ...face(0), hea: [0.03 - 0.05 * b * mv, 0, 0.10 * sin(T * 5.8) * mv + (o.tilt || 0)], che: [0.02, 0.12 * sin(T * 2.9) * mv, 0.05 * sin(T * 5.8) * mv], ...(o.fontK ? { hold: [{ at: [FONT[0], 1.44 - 0.07 * o.fontK, FONT[1]], h: [0, 0.4, 1], p: [0, -1, 0], k: 1, out: 0.8 }, null], fing: [0.9, 0.9, 0.3] } : {}) }, e, 1)); }
    { const [x, z, y] = at3('lewis'); L.push(who('lewis', x, z, y, { ...POSES.stand('lewis'), ...face(1), hea: [0.02, 0, -0.08 * sin(T * 5.8) * mv - (o.tilt || 0)], che: [0, 0, 0.04 * sin(T * 5.8 + 1) * mv], ...(o.still ? {} : { R: UPW(b, T * 9) }) }, e, 2)); }
    { const [x, z, y] = at3('aidan'); L.push(who('aidan', x, z, y, { ...POSES.tray('aidan'), ...face(2), hea: [0.02 - 0.05 * b * mv, 0.05, 0.07 * sin(T * 5.8 + 2) * mv + (o.tilt || 0)], che: [0, 0.10 * sin(T * 2.9 + 1) * mv, 0] }, e, 3)); } return L; };
  const ben = (o = {}) => { const [x, z, y] = VIEWS.kitchen.stand.ben; return who('ben', x, z, y, { ...POSES.hook('ben'), ...GRIN, track: o.track ?? 0.8, che: [0.02, 0.08 * sin(T * 2.9) * (o.mv ?? 1), 0], hea: [o.down || 0, 0, 0.06 * sin(T * 5.8) * (o.mv ?? 1)], ...(o.P || {}) }, VIEWS.kitchen.eye, 4); };
  const head = (w) => (F[w].at.eyes[0][1] + F[w].at.mouth[1]) / 2;
  // what's in shot. wide: across, in degrees; on: a point to have in the middle (and up: how far above the middle of the picture it sits)
  const shot = (name, wide, folk, o = {}) => { const a = view.w / view.h, fov = fovFor(a > 1 ? min(80, wide * 1.55) : wide, a), q = o.on ? toward(at(name), o.on) : [o.yaw || 0, o.pitch || 0]; view.frame({ name, yaw: q[0] + (o.pan || 0), pitch: q[1] - (o.up || 0) * fov, fov, folk, ...o, yaw_: 0 }); };
  const close = (w, name, wide, folk, o = {}) => { const p = name === 'kitchen' ? VIEWS.kitchen.stand.ben : at3(w); shot(name, wide, folk, { on: [p[0], head(w) - 0.06, p[1]], ...o }); };
  const scr = (o = {}) => { const U = view.U; U.cctv.value = 0; U.bow.value = 0.05; U.snow.value = o.snow || 0; U.old.value = o.old || 0; U.dark.value = o.dark || 0; U.tear.value = 0; U.hot.value = o.hot || 0; U.wob.value = 0; };
  const AD = { expo: 1.75, main: 1, rest: 1.1 }, AB = { ...AD, expo: 1.25 }, K = { expo: 2.0 }, C = DAYS.dcons.eye, R = DAYS.drest.eye, FL = DAYS.dfloor.eye, all = (...L) => L.filter(Boolean);
  const regulars = (how) => [guest('sid', 3.8, 3.45, 78, how, 1), guest('trev', 3.8, 5.2, 102, how, 3)];
  const lew = (o = {}) => who('lewis', -4.35, 12.1, 299, { ...POSES.stand('lewis'), ...GRIN, hea: [0.02, 0, 0.07 * sin(T * 5.8)], che: [0, 0.10 * sin(T * 2.9), 0], track: 0.85, R: UPW(beat(T), T * 9), ...o }, C, 2);
  const aid = (o = {}) => who('aidan', -18.35, 2.1, 45, { ...POSES.tray('aidan'), ...GRIN, hea: [0.02 - 0.05 * beat(T), 0.05, 0.07 * sin(T * 5.8)], che: [0, 0.10 * sin(T * 2.9), 0], track: 0.85, ...o }, R, 3);
  const say = (k) => { const q = SAY.find(x => x[0] === k), t = T - q[1]; return t > 0 && t < q[2] ? { jaw: 0.04 + 0.26 * abs(sin(t * 9.5)) * (0.55 + 0.45 * sin(t * 4.3 + 1)) } : { jaw: 0.02 }; };      // (one of them talking: its jaw goes up and down, and not much else does)
  function picture() { let dark = 0, snow = 0, old = T < 39.1 ? 1 : 0;
    // ---- the advert: the sun out, and the lot of them at work, a different part of the pub each time
    if (T < 3.7) { shot('dcons', mix(50, 44, sm(0, 3.7, T)), all(lew(), guest('kev', -3.0, 12.3, 285, 'clap'), guest('yas', -4.5, 10.9, 330, 'look', 2)), { ...AD, pan: mix(-7, 1, sm(0, 3.7, T)), pitch: 2 }); snow = 1 - sm(0.1, 0.5, T); }
    else if (T < 6.95) shot('dbar', mix(44, 38, sm(3.7, 6.9, T)), all(...line3(), ...regulars('look')), { ...AB, pitch: -1 });
    else if (T < 10) { const t = T - 6.95, A = walk('aidan', 3.3, 2.6, 2.3, -1.2, t + 0.4, 0.3, { L: ARMS.TRAY, ...GRIN, track: 0.7 }), L = walk('lewis', 1.5, 3.8, 1.5, 0.0, t, 0.7, { ...GRIN, track: 0.5, R: UPW(0.5, T * 9) }); shot('dfloor', 46, all(who('aidan', ...A, FL), who('lewis', ...L, FL, 2), guest('kev', 0.75, -0.3, 50, 'clap'), guest('sid', 0.5, 1.1, 60, 'clap', 2)), AB); }
    else if (T < 13.8) close('ronnie', 'dbar', 17 - 3 * sm(10, 13.8, T), all(...line3({ jaw: say('r1').jaw }), ...regulars('look')), AB);
    else if (T < 19.25) shot('dcons', mix(25, 19, sm(13.8, 19.2, T)), all(lew({ ...say('r2'), R: T < 15.6 ? UPW(beat(T), T * 9) : undefined }), guest('kev', -3.0, 12.3, 285, T > 17.4 ? 'hop' : 'look'), guest('yas', -4.5, 10.9, 330, 'look', 2)), { ...AD, on: [-4.35, head('lewis') - 0.10, 12.1] });
    else if (T < 24.45) { const g = sm(23.2, 23.8, T); shot('drest', mix(30, 23, sm(19.2, 24.4, T)), all(aid(say('r3')), guest('lind', -19.35, 2.15, 88, g > 0.5 ? 'hop' : 'look'), guest('sid', -18.9, 0.5, 20, 'clap', 1)), { ...AD, on: [-18.45, head('aidan') - 0.14, 2.05] }); }
    else if (T < 28.6) close('ben', 'kitchen', mix(32, 19, sm(24.5, 27.4, T)), [ben({ P: say('r4') })], K);
    else if (T < 29.65) { const t = T - 28.6; shot('dbar', 24, all(...line3({ fontK: 0.05 + sm(0.1, 0.5, t) }), ...regulars('clap')), { ...AB, on: [5.35, 1.34, 4.5] }); }
    else if (T < 30.65) { const t = T - 29.65; shot('dfloor', 34, all(who('aidan', ...walk('aidan', 2.9, 0.9, 2.2, -1.2, t + 0.6, 0.3, { L: ARMS.TRAY, ...GRIN, track: 0.8 }), FL), guest('kev', 1.5, -0.7, 80, 'clap')), { ...AB, on: [2.35, 1.38, -0.7] }); }
    else if (T < 32.3) shot('dbar', mix(39, 35, sm(30.6, 32.3, T)), all(...line3({ sing: 1 }), ...regulars('clap')), { ...AB, pitch: 0 });
    else if (T < 33.5) { const t = T - 32.3; shot('dfloor', 34, [who('lewis', ...walk('lewis', 2.6, 0.5, 2.1, -1.5, t + 0.5, 0.2, { ...GRIN, track: 0.8 }), FL)], { ...AB, on: [2.3, 1.45, -0.7] }); }
    else if (T < 34.8) close('ben', 'kitchen', 22, [ben({ P: { hea: [0, 0.35 * sin(T * 7), 0] } })], K);
    // (never, ever: in, and in, on that smile; and it sticks)
    else if (T < 39.1) { const q = sm(37.9, 38.3, T), t0 = T; if (T > 38.1) T = 38.1; close('ronnie', 'dbar', mix(16, 8, sm(34.8, 37.9, T)), line3({ still: T > 37.2, grin: 1 + 0.15 * sm(35, 38, T), track: 1 }), { ...AB, rest: 1.1 - 0.3 * q }); T = t0; snow = 0.10 * q + 0.9 * sm(38.85, 39.05, T); }
    // ---- what it was really like, and the one somebody filmed
    else if (T < 41.8) { shot('stage', mix(54, 50, sm(39.1, 41.8, T)), [], { expo: 1.5, pitch: -2 }); dark = 1 - sm(39.4, 40.4, T); }
    else if (T < 53.2) { const t = T - 41.8, A = walk('aidan', 3.3, 2.6, 2.28, -1.15, max(0, t - 0.4), 0.3, { L: ARMS.TRAY, ...GRIN, track: 0.35 + 0.6 * sm(3.5, 5, t) }), g = sm(5.2, 6.4, t), h = sm(7.2, 7.6, t); A[2] = mix(A[2], 236, g);
      shot('dfloor', mix(46, 33, sm(2.5, 7.0, t)), all(who('aidan', ...A, FL), guest('lind', 1.45, -1.55, 62, h > 0.5 ? 'hop' : 'look', 1), guest('sid', 0.5, 0.9, 60, 'clap', 2), who('lewis', ...walk('lewis', 1.4, 0.6, 2.7, 3.6, max(0, t - 0.2) * 0.7, 0.6, { ...GRIN, track: 0 }), null, 2)), { expo: 1.15, on: [mix(2.3, 1.95, sm(2, 5, t)), mix(1.25, 1.36, sm(1, 5, t)), mix(0, -1.3, sm(2, 5, t))] }); dark = 1 - sm(41.8, 42.4, T); }
    // (and one who wouldn't leave him be: a finger in the arm, a finger in the face, a robot of his own. The smile goes by inches, and the pints start to rattle. Then, with no warning at all:)
    else if (T < DRAG) { const t = T - 53.2, tr = G.trev, f = 0.25 * sm(55.5, 57.5, T) + 0.35 * sm(61.5, 64, T) + 0.40 * sm(68, 71.5, T), turn = sm(73.0, 74.3, T), prod = (L) => { let k = 0; for (const a of L) k = max(k, sm(a - 0.12, a, T) * (1 - sm(a + 0.06, a + 0.34, T))); return k; }, arm = prod([53.72, 54.0, 55.05, 55.4, 55.95]), face = prod([61.5, 62.2, 62.75, 63.2]), rat = f > 0.5 ? (f - 0.5) * 0.012 * sin(T * 47) : 0, tic = prod([65.3, 68.3, 69.7, 70.9, 72.7, 73.6, 75.1]), x = 2.0, z = -1.05, S = say(T > 71 ? 'q3' : T > 63 ? 'q2' : 'q1');
      const P = { ...POSES.tray('aidan'), lid: -1.0 + 0.35 * tic, lip: [0.10 + 0.30 * f, 0.62 - 0.60 * f, 0, 0.30 + 0.5 * f], ...S, track: turn, hea: [0.03 + 0.05 * f, (1 - turn) * 0.42 * sm(56.9, 57.4, T) * (1 - 0.5 * sm(66.5, 67.5, T)), -0.10 * arm - 0.26 * face + 0.05 * tic], che: [rat, -0.10 * arm - 0.05 * face, -0.03 * arm] };
      let a = 'poke0', b = 'poke1', k = arm; if (T > 56.0) { a = 'tell0'; b = 'tell1'; k = 0.5 + 0.5 * sin(T * 5); } if (T > 57.1) { a = 'lookr'; b = 'tell1'; k = 0.25 + 0.25 * sin(T * 6); } if (T > 59.5) { a = 'cheek0'; b = 'cheek1'; k = face; } if (T > 63.5) { a = 'lookr'; b = 'tell0'; k = 0.3 * sm(63.5, 65, T); } if (T > 66.8) { const q = (T - 66.8) / 0.52, n = floor(q); a = n % 2 ? 'robo1' : 'robo0'; b = n % 2 ? 'robo0' : 'robo1'; k = sm(0, 0.32, q - n); } if (T > 71.5) { a = 'clap0'; b = 'clap1'; k = 0.5 + 0.5 * sin(T * 15); }
      shot('dfloor', mix(mix(37, 34, sm(53.2, 66, T)), 19, sm(71.6, 75.2, T)), all(who('aidan', x, z, 177, P, FL), tr && tr.put({ at: [x + 0.80, 0, z - 0.10], yaw: 276, a, b, k }), guest('lind', 0.75, 0.9, 30, 'look', 1), guest('kev', 0.2, 2.0, 70, 'look', 2)), { expo: 1.15, on: [x + mix(0.20, -0.09, sm(71.6, 74.6, T)), mix(1.17, 1.47, sm(71.6, 75, T)), z] }); }
    else if (T < 82.2) { // (held in one hand, by somebody trying not to be seen: it swings after them, it dips, it's never still. He's being ever so careful with him)
      const t = T - 75.5, go = min(t, 5.2) * 0.50, a0 = [5.05, 7.38], a1 = [8.3, 6.7], dx = a1[0] - a0[0], dz = a1[1] - a0[1], L = hypot(dx, dz), u = [dx / L, dz / L], x = a0[0] + u[0] * go, z = a0[1] + u[1] * go, y = atan2(u[0], u[1]) * 180 / PI, rt = [-u[1], u[0]], tug = 0.03 * sin(go * PI * 2 / 0.7), fx_ = x - u[0] * (0.34 + tug) + rt[0] * 0.17, fz_ = z - u[1] * (0.34 + tug) + rt[1] * 0.17, S = stride(go / 1.05 + 0.3, t < 5.2 ? 0.62 : 0.1), look = sm(5.0, 5.5, t), L_ = [], hg = G.trev;
      if (hg) L_.push(hg.put({ at: [fx_, 0.84, fz_], yaw: y, tip: PI / 2 + 0.43 + 0.30 * (0.3 - 0.3 * sin(T * 13)), roll: 0.10 * sin(T * 7), a: 'drag0', b: 'drag1', k: 0.5 + 0.5 * sin(T * 11) }));
      L_.push(who('aidan', x + S.x, z, y - 52 * look, { at: [0, S.y, 0], legs: S.legs, pel: S.pel, che: [0.10, S.che[1] - 0.45 * look, 0], hea: [-0.04, -0.2 * look, 0.10 * look], ...GRIN, ...(look > 0 ? smirk(look) : {}), track: look, L: ARMS.TRAY, hold: [null, hg ? { at: [fx_ + u[0] * 0.06 + rt[0] * 0.13, 0.90, fz_ + u[1] * 0.06 + rt[1] * 0.13], h: [-u[0], -0.9, -u[1]], p: [u[0] * 0.3, -0.2, u[1] * 0.3], k: 1, out: 0.3 } : null], fing: [1.1, 1.1, 0.5] }, DAYS.dback.eye, 3));
      const n = (f, p) => sin(t * f + p) + 0.6 * sin(t * f * 1.73 + p * 2.1) + 0.35 * sin(t * f * 3.1 + p), m = calm ? 0.25 : 1, jolt = sm(6.2, 6.6, t) * m, q = toward(DAYS.dback, [x - u[0] * 0.55 * (1 - look), mix(0.92, 1.30, look), z - u[1] * 0.55 * (1 - look)]), a = view.w / view.h, w = mix(38, 31, sm(1.0, 2.2, t)) - 9 * sm(5.3, 5.8, t), fv = fovFor(a > 1 ? w * 1.5 : w, a);
      view.frame({ name: 'dback', yaw: q[0] + m * (1.5 * n(2.1, 1) + 0.5 * n(7, 2)) - 18 * jolt, pitch: max(fv / 2 - 41, q[1] + 3 + m * (1.3 * n(2.6, 4) + 0.5 * n(8.3, 5)) - 26 * jolt), roll: m * (0.035 * n(1.7, 3)) + 0.25 * jolt, fov: fv, folk: L_, expo: 1.35 }); }
    else if (T < AT.shut - 0.1) dark = 1;
    // ---- shut: the lights, one lot and then the other. Then where you've just seen them, as it is now
    else if (T < AT.ring) { const t = T - AT.shut, r = sm(1.15, 1.3, t), m = sm(3.4, 3.55, t); shot('dbar', mix(39, 33, sm(0, 7, t)), line3({ still: 1, track: mix(0.2, 1, sm(4, 6, t)), tilt: 0.16 * sm(4.4, 6, t) }), { expo: mix(1.1, 1.2, r), rest: mix(1, 0.10, r) * mix(1, 0.3, m), main: mix(1, 0.62, r) * mix(1, 0.07, m) }); dark = max(1 - sm(-0.1, 0.4, t), 0.45 * sm(4.4, 6.8, t) + 0.55 * sm(6.8, 7.15, t)); }
    else if (T < 93.9) { const t = T - AT.ring, s = [-18.35, 2.1, 45]; shot('rest', mix(34, 27, sm(0, 3, t)), [who('aidan', ...s, { ...POSES.still('aidan'), ...GRIN, track: 0.1 }, null)], { expo: 1.5, on: [s[0], 1.3, s[1]] }); dark = 1 - sm(0, 0.5, t); }
    else if (T < 95.9) { const t = T - 93.9, s = VIEWS.lounge.stand.lewis; shot('lounge', mix(30, 24, sm(0, 2, t)), [who('lewis', s[0], s[1], s[2], { ...POSES.still('lewis'), ...GRIN, track: 0.1 }, null)], { expo: 1.45, on: [s[0], 1.3, s[1]] }); }
    else if (T < AT.seat) { const k = sm(96.00, 96.55, T); close('ben', 'kitchen', mix(28, 18, sm(95.90, 97.40, T)), [ben({ mv: 0, down: 0.42 * (1 - k), track: k, P: { ...smirk(0.7 * k) } })], { expo: 1.15, main: 0.55, rest: 0.6 }); dark = sm(97.40, 97.90, T); }
    // (your seat: the gap on the left, the gap on the right, and the pub)
    else if (T < AT.dark) { const t = T - AT.seat, a = view.w / view.h, y = -44 * (1 - sm(2.0, 4.0, t)) + 44 * sm(3.6, 5.6, t) * (1 - sm(6.2, 8.0, t)); view.frame({ name: 'den', yaw: y, pitch: -1, fov: fovFor(a > 1 ? 74 : 46, a), folk: [], props, left: t > 1.0 && t < 2.3 ? 1 : 0, right: t > 5.0 && t < 6.6 ? 1 : 0, torch: t > 8.2 && T < AT.dark - 0.15 ? 1 : 0, by: t > 8.2 ? 1 : 0, expo: 1.2, lean: calm ? null : [0.01 * sin(T * 0.6), 0.004 * sin(T * 1.3), 0] }); dark = (1 - sm(0.05, 0.7, t)) + sm(AT.dark - 0.25, AT.dark - 0.18, T); }
    else { const t = T - AT.dark, a = view.w / view.h, P = near('front', 'aidan', 1.15 + t * 0.9, { n: 3 }), f = F.aidan, e = DEN.eye; f._look = f._look || new LIT.up.value.constructor(); P.look = f._look.set(...e); Object.assign(P, smirk(sm(0.9, 2.2, t))); f.pose(P); view.frame({ name: 'den', yaw: 0, pitch: 4, fov: fovFor(a > 1 ? 74 : 46, a), folk: [f], props, torch: 1, by: 1, main: 0.25, expo: 0.9 }); dark = t < 1.1 ? 1 : t < 1.2 ? 1 - (t - 1.1) * 10 : t > 3.4 ? 1 : 0; }
    scr({ dark: min(1, dark), snow, old }); }
  function noise() {
    const q = sm(38.0, 38.9, T), ad = T < 38.95, talking = SAY.some(([k, a, l]) => T > a && T < a + l); snd.loop('jingle', ad ? 0.34 * (1 - sm(38.8, 38.95, T)) * (talking ? 0.55 : 1) : 0, max(0.25, 1 - 0.75 * q)); snd.loop('fuzz', T < 0.5 || (T > 38.85 && T < 39.1) ? 0.25 : 0);
    snd.loop('weasel', T > 42 && T < DRAG ? (T < 53 ? 0.16 : 0.10) : T > AT.shut && T < AT.shut + 3.5 ? 0.14 : 0, T < DRAG ? 0.92 - 0.12 * sm(66, 74, T) : max(0.5, 0.85 - 0.09 * (T - AT.shut))); snd.loop('hum', T > AT.shut + 3.5 ? 0.5 : 0); snd.loop('deep', T > AT.ring && T < END - 1 ? 0.35 : 0); snd.loop('tape', T > DRAG && T < DRAG + 6.7 ? 0.22 : 0);
    for (let i = 0; i < 5; i++) once('d' + i, DRAG + 0.4 + i * 1.02, 'step', { vol: 0.30, far: 0.1, pan: 0.1 * i - 0.2 }); once('pop', 29.9, 'cheer', { vol: 0.16 }); once('p2', 49.2, 'cheer', { vol: 0.2 }); once('cut', DRAG + 6.7, 'click', { vol: 1 });
    once('l1', AT.shut + 1.15, 'click', { vol: 1 }); once('l2', AT.shut + 3.4, 'click', { vol: 1 }); once('o', AT.shut + 3.45, 'off', { vol: 0.5 }); once('st', 96, 'step', { vol: 0.25, far: 0.5 }); once('t1', AT.seat + 8.2, 'click', { vol: 0.6 }); once('t2', AT.dark - 0.25, 'click', { vol: 0.6 }); once('s1', AT.dark + 0.2, 'step', { vol: 0.5, far: 0.4, pan: -0.3 }); once('s2', AT.dark + 0.7, 'step', { vol: 0.6, far: 0.15 }); once('t3', AT.dark + 1.1, 'click', { vol: 0.6 }); once('e', AT.dark + 3.4, 'click', { vol: 0.6 }); }
  function words() { let i = -1; for (let j = 0; j < SAY.length; j++) if (T >= SAY[j][1]) i = j; const s = SAY[i], t = s ? T - s[1] : 0, up = s && t < s[2] + (/[vrpq]/.test(s[0]) ? 0 : 0.7); let c = -1; if (up) s[3].forEach((q, j) => { if (t >= q[0]) c = j; }); const id = up ? i * 10 + c : -1; if (id !== cap) { cap = id; hud.film({ say: up ? s[3][c][1] : '', ad: T < 39 }); }
    for (const [k, a, l] of VOX) { const in_ = T >= a && T < a + l; if (in_ && !on[k]) talk(k, T - a); else if (!in_ && on[k]) shh(k); else if (T < a && T > a - 12) sound(k); }
    let g = -1; TAG.forEach((q, j) => { if (T >= q[0]) g = j; }); if (g !== tag) { tag = g; hud.film({ tag: g < 0 || !TAG[g][1] ? null : TAG[g] }); } const r = T > DRAG && T < DRAG + 6.7 ? floor(T - DRAG) + 3 : -1; if (r !== rec) { rec = r; hud.film({ rec: r < 0 ? '' : `REC 0:0${r}` }); } }
  const fetchAt = () => { for (const [n, a, b] of WHEN) if (T >= a && T < b) view.need(n).catch(() => {}); else if (T >= b && T < b + 1) view.drop(n); };
  return { get t() { return T; }, set t(v) { T = v; }, end: END, guests: G, need: fetchAt, ready: () => view.has('dcons') && view.has('dbar') && view.has('dfloor') && clip.a1 !== undefined, settled: () => Promise.all(got),
    draw(dt) { T += dt; fetchAt(); picture(); noise(); words(); return T >= END; },
    hush() { for (const k in on) shh(k); }, dispose() { gone = true; for (const k in on) shh(k); for (const k in clip) clip[k] = null; for (const k in G) { view.S.remove(G[k].mesh); G[k].dispose(); } for (const k in DAYS) view.drop(k); hud.film({ say: '', tag: null, rec: '' }); } };
}
