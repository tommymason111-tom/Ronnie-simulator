// WHO EVERYBODY AT THE FOOTBALL GROUND IS, AND WHICH MOVEMENT THEY'RE IN: the one list js/levels/outfolk.js draws from, for the people outside (outplay.js, arrive.js) and at the side (sideplay.js).
// Plain sums, no three.js. Where they stand, what they do and when they change is those files'; here it's turned into names and seconds, so a proper body with recorded movements can be put in
// for any of them by adding it to BODIES. The names, and what each needs to be: docs/kickabout-opening.md. Watched by tests/whosthere.test.mjs.
//   const L = cast(W)        one each, in W.P's order: { n, id, sex, age, build, job, team, top, legs, skin, hair, hat, long, bald, rate, v, body,   and, as of the last now():
//                              on, x, y, z, yaw, size, mv, at, top_ , topAt, step, head, nod, left, right }
//   now(W, L, A)             after fill() / fillSide(): A is their numbers (outplay.js N)
import { H, N } from './outplay.js';
const { min, floor, abs, sin, pow } = Math, fr = (x) => x - floor(x);

// THE PROPER BODIES, near ones. Everybody else is the light body outfolk.js has of its own, which is always what the far-off ones are.
//   { name, sex: 'm' | 'f', age: [from, to], jobs: ['fan', ...], moves: null (all of them) or [names it has] }
// drawn.by: whoever draws them puts a function here: by(where, list, count, camera), called for every picture, where 'out' (the opening) or 'side' (all match long), with who's in it, close to, and has one.
// (`body` is their number in here. The list's used again next time: don't keep it)
// drawn.can: asked first, (who, W, where, how far off, camera): will it be one of those? `more` at the end of `by`: { t: seconds, ball, kits: both sides' colours }
// Now: js/fives/real.js, with the people js/fives/folk.js has. A new one's a line here
// drawn.crowd(stands, from where, zoom, the camera's numbers, camera): the same for the crowd that only stands there (stands.js). true: somebody's changed over. drawn.cheer: a goal, a near thing
export const drawn = { by: null, can: null, crowd: null, cheer: null, hand: null };      // (drawn.hand(where, who, v): a real one's hand, for a lead. Left as it is if they aren't)
// jobs: what they're dressed for (a fan is anybody). own: their clothes stay the colours they were made in. any: whichever the list had them down as, the job's what matters
const ANY = ['fan', 'cafe'], YOUNG = ['fan', 'cafe', 'skater'];
export const BODIES = [{ name: 'gaz', sex: 'm', age: [28, 62], jobs: ['fan'] }, { name: 'deb', sex: 'f', age: [24, 56], jobs: ['fan'] }, { name: 'alf', sex: 'm', age: [56, 90], jobs: ['fan'] }, { name: 'mo', sex: 'f', age: [46, 90], jobs: ANY },
  { name: 'baz', sex: 'm', age: [38, 75], jobs: ['fan', 'manager', 'steward'], any: 1 }, { name: 'col', sex: 'm', age: [15, 48], jobs: ['fan', 'cafe', 'manager', 'skater'], any: 1 }, { name: 'ty', sex: 'm', age: [15, 34], jobs: ['sub'], own: 1, any: 1 }, { name: 'jin', sex: 'm', age: [15, 34], jobs: ['sub'], own: 1, any: 1 }, { name: 'pri', sex: 'f', age: [15, 90], jobs: ['steward'], own: 1, any: 1 },
  { name: 'dan', sex: 'm', age: [15, 50], jobs: YOUNG }, { name: 'kaz', sex: 'f', age: [13, 30], jobs: YOUNG }, { name: 'mick', sex: 'm', age: [40, 72], jobs: ANY }, { name: 'han', sex: 'f', age: [15, 44], jobs: YOUNG }, { name: 'sonny', sex: 'm', age: [3, 13], jobs: YOUNG }, { name: 'bea', sex: 'f', age: [3, 10], jobs: ['fan'] }];

// ---------------------------------------------------------------- the movements, by name. [kind, what it is]   kind: loop (goes round), once (from start to end, then back to whatever they were stood in)
// THE WHOLE BODY (mv)
export const MOVES = {
  walk: ['loop', 'an ordinary walk; `at` is 0 to 1 through two steps, 0 the left heel landing, `step` metres gone in that'], jog: ['loop', 'the same, at 2.3 to 2.5 m/s'], turn: ['once', 'round on the spot in small steps'],
  stand: ['loop', 'stood with their arms down'], 'stand pockets': ['loop', 'both hands in the coat'], 'stand pocket': ['loop', 'one hand in, one out'], 'stand fold': ['loop', 'arms folded'], 'stand hips': ['loop', 'hands on hips'], 'stand rail': ['loop', 'leant on the rail, hands on it'], 'stand wall': ['loop', 'back against a wall'], 'stand toes': ['loop', 'a child up on tiptoes at the rail'],
  sit: ['loop', 'on a bench'], 'sit knees': ['loop', 'on a bench, elbows on their knees'], 'sit edge': ['loop', 'on a ramp or a ledge, legs over'],
  bend: ['once', 'down to a bag, a car boot or a dog, and up'], stretch: ['once', 'a sub: round to each side, arms up, down to the toes'],
  'boot kit': ['once', 'leant in over a boot: a bag out to whoever\'s next to them, in again for the other (6.2 s)'],
  'lock bike': ['once', 'down by it at the stand, the lock done up, a tug, up again (7.6 s)'],
  'goal arms': ['once', 'theirs scored: both arms up and a couple of jumps, then clapping (5 s)'], 'goal fist': ['once', 'theirs scored: one fist, then clapping (5 s)'], 'gutted head': ['once', 'the other lot scored: hands on head'], 'gutted hips': ['once', 'hands on hips, a look at the floor'], 'gutted turn': ['once', 'turns half away'],
  'near head': ['once', 'just wide: hands to the head (2 s)'], 'near up': ['once', 'just wide: arms half up, and down again'], 'near lean': ['once', 'just wide: in over the rail after it'], 'sit goal': ['once', 'up off the bench, arms up, and sat down again'], 'sit gutted': ['once', 'head in hands'], 'sit near': ['once', 'forward on the bench'],
  own: ['mine', 'on a skateboard or a bike, coming off one, or up on somebody\'s shoulders: these stay the light body, worked out to fit'] };
// THE ARMS AND HEAD ON TOP OF IT (arms): over a walk, a stand or a sit. '' nothing
export const ARMS = {
  pockets: ['loop', 'walking, hands in the coat'], pocket: ['loop', 'walking, one hand in'], fold: ['loop', 'walking, arms folded'], hips: ['loop', 'walking, hands on hips'], bag: ['loop', 'a sports bag down by their side'], lead: ['loop', 'a dog on a lead'], carry: ['loop', 'a tea, a can or a pie held in front'], phone: ['loop', 'looking down at a phone'], call: ['loop', 'a phone at their ear'], film: ['loop', 'filming, the phone up in both hands'], smoke: ['loop', 'hand to the mouth and down, every 4.4 s'],
  talk: ['once', 'their turn: a hand going'], listen: ['loop', 'somebody else\'s turn: a nod now and then'], drink: ['once', 'up to the mouth and down'], blow: ['once', 'a cup held under their chin: too hot yet'], eat: ['once', 'a bite'], point: ['once', 'an arm out at something'], wave: ['once', 'an arm up'], clap: ['once', 'seven claps'], shout: ['once', 'hands round the mouth'], rub: ['once', 'hands rubbed, it\'s cold'], watch: ['once', 'a look at a watch'], chin: ['loop', 'a hand on the chin'], 'arms up': ['once', 'both up'], 'hands on head': ['once', 'not believing it'], open: ['once', 'both arms out: what was that?'],
  pay: ['once', 'money over a counter'], reach: ['once', 'an arm out to take or give something'], counter: ['loop', 'hands on a counter or at work on it'], beckon: ['loop', 'waving a car back'], stop: ['once', 'a flat hand up'], hug: ['once', 'two mates'], shoulder: ['loop', 'a hand on a mate\'s shoulder'], legs: ['loop', 'holding the legs of a child up on their shoulders'] };

// ---------------------------------------------------------------- who they are. Colours as the light comes off them (linear), 0 to 1
const TOPS = [[0.022, 0.026, 0.04], [0.05, 0.05, 0.05], [0.03, 0.06, 0.15], [0.2, 0.205, 0.21], [0.03, 0.09, 0.055], [0.3, 0.03, 0.035], [0.42, 0.37, 0.3], [0.11, 0.07, 0.042], [0.05, 0.17, 0.34], [0.5, 0.22, 0.03], [0.09, 0.105, 0.06], [0.58, 0.57, 0.54], [0.24, 0.08, 0.2], [0.03, 0.17, 0.19]],
  LEGS = [[0.03, 0.045, 0.1], [0.06, 0.09, 0.17], [0.018, 0.019, 0.024], [0.1, 0.1, 0.11], [0.17, 0.13, 0.085], [0.13, 0.17, 0.24]], SKIN = [[0.6, 0.35, 0.25], [0.64, 0.4, 0.29], [0.47, 0.26, 0.16], [0.24, 0.12, 0.07], [0.12, 0.06, 0.038]], HAIR = [[0.018, 0.013, 0.01], [0.05, 0.029, 0.016], [0.11, 0.063, 0.028], [0.2, 0.125, 0.045], [0.2, 0.2, 0.21], [0.24, 0.075, 0.02]];
const r1 = (x) => fr(sin(x * 91.17) * 4375.545), JOBS = ['fan', 'steward', 'cafe', 'skater', 'learner', 'sub', 'manager'];
export function cast(W) {
  const L = W.P.map((p, n) => { const r = [7.13, 31.7, 91.3, 211.9].map(q => fr(p.id * q + 0.37)), side = p.side === undefined ? -1 : p.side, K = p.kind, team = side >= 0 ? side : r[2] > 0.5 ? 0 : 1, kid = p.kid || p.k < 0.8, fan = r[3] < (side >= 0 ? 0.3 : 0.18) || K === 5, g = floor(r[3] * 5.99), q = { n, id: p.id, kid: !!kid, job: JOBS[K] || 'fan', team, build: 0.94 + 0.2 * r[0] * r[0], long: r[2] > 0.62, skin: SKIN[floor(pow(r[1], 1.7) * 4.99)], hair: HAIR[g] };
    q.hatted = K === 2 || r[1] > 0.72 && K < 4.5; q.bald = !q.hatted && !q.long && !kid && r[3] > 0.93; q.hat = !q.hatted ? null : fan || r[2] > 0.6 ? 'team' : TOPS[floor(r[3] * 13.99)];
    q.top = K === 2 ? [0.07, 0.075, 0.085] : K === 6 ? (side === 1 ? [0.1, 0.085, 0.07] : [0.045, 0.055, 0.1]) : fan ? 'team' : TOPS[floor(r1(p.id * 3.1) * 13.99)]; q.legs = K === 5 ? [0.02, 0.024, 0.04] : K === 6 ? [0.035, 0.035, 0.035] : LEGS[floor(r1(p.id * 5.7) * 5.99)];      // ('team': their side's shirt colour, whoever's playing)
    const a = r1(p.id * 17.3); q.sex = q.long ? 'f' : 'm'; q.age = kid ? Math.round(5 + 9 * (p.k - 0.58) / 0.2) : K === 5 ? 18 + floor(a * 14) : K === 6 ? 44 + floor(a * 18) : g === 4 ? 56 + floor(a * 20) : q.bald ? 42 + floor(a * 25) : 17 + floor(a * 42); q.rate = 0.94 + 0.12 * r1(p.id * 23.9); q.v = floor(r1(p.id * 41.3) * 997);      // (v: whichever of several of the same movement; rate: how fast they go through a loop)
    return Object.assign(q, { body: -1, on: false, x: p.x0, y: 0, z: p.z0, yaw: 0, size: p.k, mv: 'stand', at: 0, arms: '', armsAt: 0, step: 0, head: 0, nod: 0, left: 0, right: 0 }); });
  // (nobody's in the same coat as whoever they're stood with)
  const by = (q, o) => o !== q && Math.hypot(W.P[o.n].x0 - W.P[q.n].x0, W.P[o.n].z0 - W.P[q.n].z0) < 2.5; for (const q of L) if (q.job === 'fan') for (let i = 0; i < 14 && L.some(o => o.n < q.n && by(q, o) && o.top === q.top && (q.top !== 'team' || o.team === q.team)); i++) q.top = TOPS[(Math.max(0, TOPS.indexOf(q.top)) + 5) % 14];
  // whose body: the ones it'd suit, whichever's been used least close by, so nobody's stood next to themselves
  for (const q of L) { const p = W.P[q.n]; let best = 1e9; BODIES.forEach((b, i) => { if (!suits(b, q)) return; let s = fr(q.id * 53.1 + i * 0.37) * 0.5; for (const o of L) if (o.n < q.n && o.body === i) s += 0.2 + 12 / (1 + Math.hypot(W.P[o.n].x0 - p.x0, W.P[o.n].z0 - p.z0)); if (s < best) { best = s; q.body = i; } }); }
  return L;
}
export const suits = (b, q) => !(b.sex !== q.sex && !q.kid && !(b.any && q.job !== 'fan') || !!q.kid !== (b.age[1] < 14) || q.age < b.age[0] || q.age > b.age[1] || !(b.jobs || ['fan']).includes(q.job));
export const wears = (q, mv, arms) => { const b = BODIES[q.body]; return !!b && (mv !== 'own' || !b.moves) && (!b.moves || b.moves.includes(mv) && (!arms || b.moves.includes(arms))); };

// ---------------------------------------------------------------- what they're at. The scripts say where a hand goes by name (outplay.js H): that name's the movement
const NAME = new Map(Object.entries(H).map(([k, v]) => [v, k])), REST = { hang: 1, pocket: 1, belly: 1, lap: 1, knee: 1, rail: 1, carry: 1, sitcarry: 1, bag: 1, hip: 1, fold: 1, lead: 1, counter: 1 }, SAYS = { blow: 'blow', mouth: 'drink', sitmouth: 'drink', ear: 'call', wave0: 'wave', wave1: 'wave', up: 'arms up', talk: 'talk', sittalk: 'talk', open: 'talk', head: 'hands on head', mate: 'shoulder', come: 'beckon', take: 'reach', shelf: 'reach', lid: 'reach', in: 'reach', back: 'rub', carry: 'carry', sitcarry: 'carry', belly: 'carry', lead: 'lead', fold: 'fold', hip: 'hips', pocket: 'pocket' };
const own = (v) => (v[1] > 1.5 && v[0] > 0.12 ? 'wave' : v[2] > 0.37 && v[1] > 0.7 && v[1] < 1.5 ? 'reach' : ''), a_ = { k: '', t: 0 }, b_ = { k: '', t: 0 };
// one hand: what it's at, and since when
function hand(K, t, o) { let i = K.length - 1; while (i > 0 && K[i].t > t) i--; let k = NAME.get(K[i].v), j = i; if (!k) { while (j > 0 && !NAME.has(K[j].v)) j--; const b = NAME.get(K[j].v) || 'hang'; k = REST[b] ? own(K[i].v) || b : b; if (REST[b] && k !== b) { o.k = k; o.t = K[i].t; return o; } } const same = (q) => { const m = NAME.get(q); return !m || (SAYS[m] || m) === (SAYS[k] || k); }; while (j > 0 && same(K[j - 1].v)) j--; o.k = k; o.t = K[j].t; return o; }
const dur = { near: 1.8, goal: 4.4 };
export function now(W, L, A) {
  for (const q of L) { const p = W.P[q.n], a = q.n * N; q.on = A[a + 1] > -100; if (!q.on) continue; q.x = A[a]; q.y = A[a + 1]; q.z = A[a + 2]; q.yaw = A[a + 3]; q.head = A[a + 22]; q.nod = A[a + 23]; q.left = A[a + 32]; q.right = A[a + 33]; q.step = 0; q.arms = ''; q.armsAt = 0;
    const t = p.now; if (p.pose && !(p.posed && p.posed(t))) { q.mv = 'own'; q.at = t; continue; }
    if (p.does && t >= p.does[0] && t < p.does[1]) { q.mv = p.does[2]; q.at = t - p.does[0]; continue; }      // (one whole thing of their own)
    let m = null; for (let i = p.m.length - 1; i >= 0; i--) if (p.m[i].t0 <= t) { if (t < p.m[i].t1) m = p.m[i]; break; }
    const l = hand(p.ch.l, t, a_), r = hand(p.ch.r, t, b_), held = (w) => q.left === w || q.right === w, lr = REST[l.k] ? 1 : 0, rr = REST[r.k] ? 1 : 0, g = lr && !rr ? r : rr && !lr ? l : !lr && !rr ? (r.t >= l.t ? r : l) : null, both = l.k === r.k, loop = (t + 99 + q.v) * q.rate;
    if (m && m.k === 1) { q.mv = m.v > 1.9 ? 'jog' : 'walk'; q.step = 2 * m.h; q.at = fr((p.s - (m.first === 0 ? 1 : 0) + m.up) / 2); } else if (m) { q.mv = 'turn'; q.at = t - m.t0; }
    else { q.at = loop; q.mv = p.sat ? (p.sat < 0.45 ? 'sit edge' : l.k === 'knee' || r.k === 'knee' ? 'sit knees' : 'sit') : p.toes && p.toes.some(([b, e]) => t > b && t < e) ? 'stand toes' : l.k === 'rail' || r.k === 'rail' ? 'stand rail' : held(10) ? 'stand wall' : both && l.k === 'fold' ? 'stand fold' : both && l.k === 'pocket' ? 'stand pockets' : both && l.k === 'hip' ? 'stand hips' : l.k === 'pocket' || r.k === 'pocket' ? 'stand pocket' : 'stand'; if (!p.sat && A[a + 20] > 0.42) { q.mv = 'bend'; q.at = since(p.ch.b, t); } }
    // what they've got in their hands decides the rest
    if (g) { q.arms = g.k === 'mouth' && held(1) || g.k === 'sitmouth' && held(1) ? 'eat' : SAYS[g.k] || g.k; q.armsAt = t - g.t; if (!ARMS[q.arms]) q.arms = ''; if (both && g.k === 'open') q.arms = 'open'; if (q.arms === 'reach' && held(6)) q.arms = 'pay'; }
    if (!q.arms || q.arms === 'reach' && held(2)) { const moving = m || p.sat; q.arms = held(10) ? 'smoke' : held(2) ? 'phone' : held(4) ? 'lead' : held(1) || held(3) || held(5) ? 'carry' : held(8) || held(7) ? 'bag' : l.k === 'counter' || r.k === 'counter' ? 'counter' : moving && both && (l.k === 'pocket' || l.k === 'fold' || l.k === 'hip') ? (l.k === 'pocket' ? 'pockets' : SAYS[l.k]) : m && (l.k === 'pocket' || r.k === 'pocket') ? 'pocket' : ''; q.armsAt = loop; }
    if (q.mv === 'stand toes') q.arms = '';
    // and whatever's just happened on the pitch
    const e = W.ev; if (e && e.k) { const u = W.t - e.t - p.late, h = p.how, goal = e.k === 'goal', ours = goal && p.side === e.side; if (u > 0 && u < (goal ? dur.goal : dur.near) + h * (goal ? 1.2 : 0.5) && p.on < 0.5) { q.at = u; q.arms = ''; q.armsAt = 0; q.mv = p.sat ? (ours ? 'sit goal' : goal ? 'sit gutted' : 'sit near') : ours ? (h < 0.62 || p.type === 'boss' ? 'goal arms' : 'goal fist') : goal ? (h < 0.45 ? 'gutted head' : h < 0.75 ? 'gutted hips' : 'gutted turn') : h < 0.5 ? 'near head' : h < 0.75 ? 'near up' : 'near lean'; } } }
  // (whoever they're with has the floor)
  for (const q of L) if (q.on && !q.arms && q.mv !== 'own' && /^(stand|sit|walk)/.test(q.mv)) for (const j of W.P[q.n].with) { const o = L[j]; if (o && o.on && o.arms === 'talk' && abs(o.x - q.x) + abs(o.z - q.z) < 4) { q.arms = 'listen'; q.armsAt = o.armsAt; break; } }
  return L;
}
const since = (K, t) => { let i = K.length - 1; while (i > 0 && K[i].t > t) i--; while (i > 0 && (K[i - 1].v[0] || 0) > 0.42) i--; return min(t - K[i].t, 99); };
// how the light body's told: four colours and a hat's packed one to a number (-1 the team's, -2 none), then long hair 1 / bald 2, which team, how broad
const pack = (c) => (c === 'team' ? -1 : !c ? -2 : c.reduce((a, v) => a * 256 + Math.round(Math.sqrt(v) * 255), 0));
export function looks(L) { const B = new Float32Array(L.length * 8); L.forEach((q, i) => B.set([pack(q.top), pack(q.legs), pack(q.skin), pack(q.hair), pack(q.hat), (q.long ? 1 : 0) + (q.bald ? 2 : 0), q.team, q.build], i * 8)); return B; }
