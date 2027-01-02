// KICK ABOUT: THE VIEW (docs/fives.md). Draws a match's state (js/fives/sim.js) and never changes it: everybody's bodies (js/fives/anim.js), the
// ball, the cameras, the replays (js/fives/replay.js), the crowd at the fence and the daft bits.
//   const view = makeView({ scene, camera, renderer, people, crowd, place });      people[slot]: ten of the squad's avatars (RS.net.makeAvatar);
//                                            prize: the cup, for view.lift(slot) once a final's won
//                                            crowd: who's watching, by name, ref: who's reffing (js/fives/crowd.js: six of them at most, the ref included)
//   await view.warm();                       // everything made ahead, a piece at a time, behind the line-up (nobody's drawn till then, or the first update)
//   view.update(dt, match, meSlot);          // every frame. meSlot -1: just watching (as side 0)
//   view.events(match.step(...));            // after every tick
//   view.dispose();
// Online: people are drawn at x + (ox || 0), z + (oz || 0), the ball at its own ox, oy, oz, and an act is picked up wherever its clock (t) is.
// Also: view.screen(slot, out, up) where a head is on the screen (0..1, z < 0: behind), view.look('play' | 'line' | null) a camera held,
// view.up { x, z }: which way on the pitch is up the screen (right is -up.z, up.x): the stick goes by it. view.tv = false: from BEHIND on a wide screen too (js/fives/chase.js),
// view.replaying / view.skipReplay(), view.stats (draws' worth, the longest warm-up step), view.camera = false to leave the camera alone.
import { Real } from './real.js';
import * as THREE from 'three';
import { PITCH } from './sim.js';
import { cardOf, GOAL, SIDE, MEN } from './data.js';
import { Warm } from './warm.js';
import { cutSteps, Kit, fetchLod } from './kit.js';
import { Bits } from './bits.js';
import { Crowd, MOST } from './crowd.js';
import { Tape, speed, lasts, eye } from './replay.js';
import { warmOne } from '../emotes.js';
import { loadSfx } from '../audio.js';
import { holdsFile } from '../grips.js';
import { Body, clamp, sm, ramp, wrap, forget, points } from './anim.js';
import { Chase } from './chase.js';
import { Turf } from './turf.js';
import { loadMoves } from './moves.js';

const { W, L, GW, GH, R } = PITCH, { sin, cos, abs, min, max, hypot, atan2, PI, exp, tan, sqrt } = Math, TAU = PI * 2, FY = 0.02;      // (FY: how high the floor's drawn: everybody's feet are on it)
const BALL = 1.2;      // (drawn a touch bigger than it is: it has to be seen across the pitch on a phone)
const _v = new THREE.Vector3(), _v2 = new THREE.Vector3(), _v3 = new THREE.Vector3(), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _m = new THREE.Matrix4(), _s = new THREE.Vector3(), _c = new THREE.Color(), UP = new THREE.Vector3(0, 1, 0), FLAT = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -PI / 2);

// a real ball: twelve black pentagons, twenty white hexagons, each blown out to the sphere, the seams a little darker
export function ballGeo() {
  const g0 = new THREE.IcosahedronGeometry(1, 0), p = g0.attributes.position, V = [], F = []; for (let i = 0; i < p.count; i++) { const v = new THREE.Vector3().fromBufferAttribute(p, i); let k = V.findIndex(o => o.distanceTo(v) < 0.01); if (k < 0) { k = V.length; V.push(v); } if (i % 3 === 0) F.push([]); F[F.length - 1].push(k); }
  const pos = [], col = [], tri = (a, b, c, ka, kb, kc, d) => { if (d) { const ab = a.clone().add(b).multiplyScalar(0.5), bc = b.clone().add(c).multiplyScalar(0.5), ca = c.clone().add(a).multiplyScalar(0.5), kab = (ka + kb) / 2, kbc = kb, kca = (kc + ka) / 2; tri(a, ab, ca, ka, kab, kca, d - 1); tri(ab, b, bc, kab, kb, kbc, d - 1); tri(ca, bc, c, kca, kbc, kc, d - 1); tri(ab, bc, ca, kab, kbc, kca, d - 1); return; } for (const [v, k] of [[a, ka], [b, kb], [c, kc]]) { const n = v.clone().normalize().multiplyScalar(R * BALL); pos.push(n.x, n.y, n.z); col.push(k, k, k * 1.02); } };
  const panel = (ring, dark) => { const c = ring.reduce((s, v) => s.add(v), new THREE.Vector3()).multiplyScalar(1 / ring.length), n = ring.length, up = c.clone().normalize(); ring = [...ring]; const w = _v.crossVectors(ring[0].clone().sub(c), ring[1].clone().sub(c)).dot(up); if (w < 0) ring.reverse(); for (let i = 0; i < n; i++) tri(c, ring[i], ring[(i + 1) % n], dark ? 0.035 : 0.95, dark ? 0.02 : 0.62, dark ? 0.02 : 0.62, dark ? 1 : 2); };
  const cut = (a, b) => V[a].clone().lerp(V[b], 1 / 3);
  for (let i = 0; i < 12; i++) { const near = []; for (let j = 0; j < 12; j++) if (j !== i && V[j].distanceTo(V[i]) < 1.1) near.push(j); const ax = V[i].clone().normalize(), t1 = new THREE.Vector3(0, 1, 0.3).cross(ax).normalize(), t2 = ax.clone().cross(t1); near.sort((a, b) => atan2(V[a].dot(t2), V[a].dot(t1)) - atan2(V[b].dot(t2), V[b].dot(t1))); panel(near.map(j => cut(i, j)), true); }
  for (const [a, b, c] of F) panel([cut(a, b), cut(b, a), cut(b, c), cut(c, b), cut(c, a), cut(a, c)], false);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(pos.map(v => v / (R * BALL)), 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g0.dispose(); return g;
}
// a floodlit shadow: a soft patch under them, four faint ones going off from it (a light in each corner: only where the place doesn't draw those). 64 pixels
function shadowTex(arms) {
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); g.clearRect(0, 0, 64, 64);
  if (arms) for (let i = 0; i < 4; i++) { g.save(); g.translate(32, 32); g.rotate(PI / 4 + i * PI / 2); const l = g.createLinearGradient(0, 0, 30, 0); l.addColorStop(0, 'rgba(0,0,0,0.3)'); l.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = l; g.beginPath(); g.ellipse(14, 0, 16, 4.6, 0, 0, 7); g.fill(); g.restore(); }
  const r = g.createRadialGradient(32, 32, 0, 32, 32, 15); r.addColorStop(0, 'rgba(0,0,0,0.62)'); r.addColorStop(0.55, 'rgba(0,0,0,0.36)'); r.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
const chevron = () => { const s = new THREE.Shape(); s.moveTo(-0.17, 0.16); s.lineTo(0, -0.04); s.lineTo(0.17, 0.16); s.lineTo(0.17, 0.3); s.lineTo(0, 0.1); s.lineTo(-0.17, 0.3); return new THREE.ShapeGeometry(s); };
const whoIs = (p) => (p.p && p.p.char) || p.char || 'ronnie';      // (which of the squad an avatar is)
const TR = 18;      // (the streak's points)

// how each of them celebrates: one of their own emotes (js/emotes.js)
const CHEER = { ronnie: 'drum', tommy: 'ball', chloe: 'ears', lewis: 'siu', harry: 'spike', aidan: 'drunk', noah: 'bellybounce', oliver: 'live', dylan: 'airguitar', connor: 'jig', ethan: 'hala', ian: 'abuse', alfie: 'topbins', aidanw: 'year', ben: 'windy', joe: 'worm' }, ROOM = { worm: 2.1, bellybounce: 2, ball: 1.7, topbins: 1.7, spike: 1.6 };      // (ROOM: how far off everybody stands for it)

export const ON = { party: true, crowd: true, held: true };      // (what's finished: each goes on as it's been looked at)

export function makeView({ scene, camera, renderer, people, crowd = [], ref = null, prize = null, place = null, cols = ['#ffa133', '#5cc8ff'], kits = undefined, names = null }) {
  const root = new THREE.Group(); root.name = 'fives'; scene.add(root); const mine = [];      // (mine: everything to let go of)
  const keep = (o) => { mine.push(o); return o; }, mesh = (g, m, o = 0) => { const x = new THREE.Mesh(keep(g), keep(m)); x.frustumCulled = false; x.renderOrder = o; root.add(x); return x; };
  const bodies = people.map((p, i) => (p ? new Body(p, i) : null)), ids = people.map(p => (p ? whoIs(p) : '')); people = [...people]; const fxWas = people.map(p => (p && p.c.fx ? p.c.fx.visible : null));
  for (const p of people) if (p) { if (p.c.fx) p.c.fx.visible = false; if (p.tag) p.tag.visible = false; p.noTag = true; p.c.active = false; }

  const seen = people.map(p => (p ? p.c.rag.group.visible : true)); let on = false, gone = false, warming = null; const show = (v) => { on = v; root.visible = v; people.forEach((p, i) => { if (p) p.c.rag.group.visible = v && seen[i] !== false; }); }; show(false);      // (made early, while the last match is still up: nothing of it's seen till it's the one being played)

  // ---- shirts, and a lighter body each for across the pitch (js/fives/kit.js). kits, names: what they're wearing, changed at any time by kitted()
  const kit = new Kit(kits, names), all = [...bodies], dress = all.map(() => null), lods = people.map(p => (p ? fetchLod(whoIs(p)) : null)), NEAR = 6.2;
  const wear = (i, lod) => { const b = all[i]; if (!b || dress[i] || !b.ready || gone) return; dress[i] = kit.dress(b.r, lod, i >= SIDE ? 1 : 0, i % SIDE); };
  lods.forEach((l, i) => l && l.then(d => { lods[i] = d; if (on) wear(i, d); }));      // (not waited for by anything: whoever starts without theirs gets it when it comes)

  // ---- the ball, its streak, everybody's shadows, my ring, the arrow over whoever I'd pass to
  const vc = new THREE.MeshLambertMaterial({ vertexColors: true }), ball = mesh(ballGeo(), vc), B = { x: 0, y: R, z: 0, ex: 0, ey: 0, ez: 0, vx: 0, vy: 0, vz: 0, owner: -1, hold: 0, th: 0, dph: 0, first: true, px: 0, py: 0, pz: 0 };
  ball.name = 'fives ball';
  // (soft ones, each as dark as it's asked for: aA. One under everybody, one right under each boot and the ball, going as they come up off the grass)
  const shTex = keep(shadowTex(!(place && place.follow))), shA = new THREE.InstancedBufferAttribute(new Float32Array(84), 1).setUsage(THREE.DynamicDrawUsage), shGeo = keep(new THREE.PlaneGeometry(1, 1)), shMat = keep(new THREE.MeshBasicMaterial({ map: shTex, transparent: true, depthWrite: false, fog: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })), shN = 84, shadows = new THREE.InstancedMesh(shGeo, shMat, shN); shGeo.setAttribute('aA', shA); shMat.onBeforeCompile = (q) => { q.vertexShader = 'attribute float aA; varying float vA;\n' + q.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvA = aA;'); q.fragmentShader = 'varying float vA;\n' + q.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.a = min(0.92, diffuseColor.a * vA);'); }; shMat.customProgramCacheKey = () => 'fives-shade'; shadows.frustumCulled = false; shadows.renderOrder = 1; shadows.instanceMatrix.setUsage(THREE.DynamicDrawUsage); root.add(shadows);
  // (rings on the floor, all of them in one drawing: under anybody whose signature move's on and round the food, thin; under me, thick with a dark edge either side, or it's lost on the pitch's own white lines; and under who I'd be next,
  // the very same one, only just there. How thick, how wide its edge and how much of it there is go with each one: aK. Drawn by how far out each pixel is, so the thin ones aren't jagged on a phone. Feet stand on it, never under it)
  const rK = new THREE.InstancedBufferAttribute(new Float32Array(12 * 3), 3).setUsage(THREE.DynamicDrawUsage), rGeo = keep(new THREE.RingGeometry(0.62, 1.12, 40)), rMat = keep(new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, fog: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 })); rGeo.setAttribute('aK', rK);
  rMat.onBeforeCompile = (s) => { s.vertexShader = 'attribute vec3 aK; varying vec3 vK; varying vec2 vR;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvK = aK; vR = position.xy;'); s.fragmentShader = 'varying vec3 vK; varying vec2 vR;\n' + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\nfloat rr = length(vR), rw = fwidth(rr) * 0.75, rb = smoothstep(vK.x - rw, vK.x + rw, rr) * (1.0 - smoothstep(1.0 - rw, 1.0 + rw, rr)), re = vK.y > 0.0 ? smoothstep(vK.x - vK.y - rw, vK.x - vK.y + rw, rr) * (1.0 - smoothstep(1.0 + vK.y - rw, 1.0 + vK.y + rw, rr)) : 0.0; diffuseColor.rgb = mix(vec3(0.006, 0.008, 0.03), diffuseColor.rgb, rb); diffuseColor.a = vK.z * max(rb, re * 0.8);'); }; rMat.customProgramCacheKey = () => 'fives-rings';
  const rings = new THREE.InstancedMesh(rGeo, rMat, 12); rings.name = 'fives-rings'; rings.frustumCulled = false; rings.renderOrder = 2; rings.instanceMatrix.setUsage(THREE.DynamicDrawUsage); for (let i = 0; i < 12; i++) rings.setColorAt(i, _c.set(0xffffff)); rings.instanceColor.setUsage(THREE.DynamicDrawUsage); root.add(rings); let rgI = 0; const ME = 0xffe14a, on2 = rings.userData; on2.me = on2.next = -1;      // (who's got mine, who's got the faint one: for the tests)
  const ring = (x, z, r, col, thin = 0.8, edge = 0, a = 0.9) => { if (rgI > 11) return; _m.compose(_v.set(x, FY + 0.012 + rgI * 0.0004, z), FLAT, _s.set(r, r, 1)); rK.setXYZ(rgI, thin, edge, a); rings.setMatrixAt(rgI, _m); rings.setColorAt(rgI++, _c.set(col)); };
  const mark = (o, w, a) => ring(o.x, o.z, 0.6 + max(0, w.rad - 0.36) * 0.6, ME, 0.76, 0.055, a);
  // (who a held pass is going to: a filled spot with a ring round it. A shape of its own, so it's not taken for your ring. There from the start, so warm() readies it with the rest)
  const spot = () => { const g = keep(new THREE.BufferGeometry()), P = [], arc = (r0, r1, a, b, n) => { for (let i = 0; i < n; i++) { const p = a + (b - a) * i / n, q = a + (b - a) * (i + 1) / n, V = (r, t) => [cos(t) * r, 0, -sin(t) * r]; P.push(...V(r0, p), ...V(r1, p), ...V(r1, q)); if (r0) P.push(...V(r0, p), ...V(r1, q), ...V(r0, q)); } }; return { arc, done: () => { g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); return g; } }; };
  const flat = (col, o, geo, n) => { const q = mesh(geo, new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: o, depthWrite: false, fog: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }), 2); q.name = n; q.visible = false; return q; };
  const S1 = spot(); S1.arc(0, 0.56, 0, 2 * PI, 32); S1.arc(0.7, 0.88, 0, 2 * PI, 40);
  const lit = flat(0xffffff, 0.78, S1.done(), 'fives-lit');
  const arrow = mesh(chevron(), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.95, depthTest: false, depthWrite: false, fog: false, side: THREE.DoubleSide }), 9);
  const tp = new Float32Array(TR * 2 * 3), tc = new Float32Array(TR * 2 * 4), th = new Float32Array(TR * 4), ti = []; for (let i = 0; i < TR - 1; i++) ti.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
  const tg = new THREE.BufferGeometry(); tg.setAttribute('position', new THREE.BufferAttribute(tp, 3).setUsage(THREE.DynamicDrawUsage)); tg.setAttribute('color', new THREE.BufferAttribute(tc, 4).setUsage(THREE.DynamicDrawUsage)); tg.setIndex(ti);
  const trail = mesh(tg, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false }), 3); trail.visible = false; let trailT = 0, trailN = 0, hot = false;

  // what comes up off the pitch: a slide along it, a ball won (js/fives/turf.js: one drawing, only while there's any)
  const turf = new Turf({ root, keep, floor: FY });
  // what everybody's posing looks at: one, reused
  const ctx = { play: false, owner: -1, bx: 0, by: R, bz: 0, bvy: 0, crate: false, cx: 0, cz: 0, lookAt: -1, bodies, phase: '', goalBy: -1, scorer: -1, pt: 0, has: false, men: null }, V = { t: 0, on: 0, me: -1, side: 0, match: null, prize: -1 };
  const st = { warm: 0, warmWhat: '', piece: 0, pieceWhat: '' }, tape = new Tape(bodies.length); let bits = null, rp = null, back = null;
  // (what's thrown, held and dropped: made once play's on, out of sight, and only there once all of it's ready)
  let made = null; const things = async (Q) => {
    // (the pies, burgers and cans too, SCRAN or not: the sin bin and some people's own moves eat them)
    if (!(ON.party || ON.held)) return; while (!gone && !(V.on > 6)) await Q.frame(); await Q.do('bits', () => { made = new Bits({ on: ON, root, keep, bodies, ids, mat: vc, floor: FY, place, cols }); }); if (gone) return; await Q.list('things', made.make(true)); await Promise.race([made.settled(), new Promise(r => setTimeout(r, 3000))]); if (gone) return;
    const L = made.list(), M = []; for (const o of L) M.push(...Q.meshes(o)); await Q.shaders('', M); await Q.pictures('', M); await lull(); await Q.send(M); if (gone) return; for (const o of L) o.visible = false; bits = made;
  };
  // (the place's own long shadows go under where people are drawn, js/levels/cage.js)
  const drawn = { men: bodies.map(() => ({ x: 0, z: 0, act: 'run', rad: 0.3, out: 0 })) };
  for (const b of bodies) if (b) b.before = (o, m) => { if (bits) bits.hold(o, m); };
  // the crowd: where they stand (the place's own spots, behind the goals first: that's where the camera looks)
  const spots = ((place && place.spots && place.spots.crowd) || [-6.8, -3.8, 3.8, 6.8].flatMap(x => [[x, -L - 0.9, 0], [x, L + 0.9, PI]])), by = (f, k) => spots.filter(f).sort((a, b) => k(a) - k(b)), A = by(q => q[1] < -L, q => abs(q[0])), Z = by(q => q[1] > L, q => abs(q[0])), seat = []; for (let i = 0; i < 4; i++) for (const q of [A[i], Z[i]]) if (q) seat.push(q); const ENDS = seat.splice(0, MOST - 1); seat.push(...ENDS.filter(q => q[1] < 0), ...ENDS.filter(q => q[1] >= 0));      // (one end and then the other: crowd.js only draws from the first to the last that's in the picture)
  const real = ON.folk !== false && place && place.see ? new Real({ scene, renderer }) : null;      // (who's come to watch, in place of the light ones on the walkway and outside: real.js)
  const fans = (crowd.length || ref) && ON.crowd ? new Crowd(crowd, seat, FY, ref) : null;

  // ---------------------------------------------------------------------------------------- the ball, as it's drawn
  // On somebody's foot it's rolled on by it: pushed out as their foot comes through (their gait's own step), caught up with by the next; further out flat out.
  // Kicked, it waits the few hundredths the leg takes to get to it, then it's off and catches up with where the match has it
  function drawBall(dt, m) {
    const b = m.ball, bx = b.x + (b.ox || 0), by = b.y + (b.oy || 0), bz = b.z + (b.oz || 0), o = b.owner, P = o >= 0 ? bodies[o] : null, M = o >= 0 ? m.men[o] : null; let x = bx, y = by, z = bz, foot = false;
    if (P && P.ready && !P.first) {
      if (M.keeper || M.act === 'hold') { const a = P.palm.L, c = P.palm.R; if (P.inHands) { x = (a.x + c.x) / 2; y = (a.y + c.y) / 2; z = (a.z + c.z) / 2; } }
      else if (M.act === 'skill' && P.kick.on && P.kick.drag && P.kick.t > 0.03) { const d = (P.kick.z + 0.02) * P.kH, e = -0.04 * (P.kick.i ? 1 : -1) * P.kH, s = sin(P.yaw), c = cos(P.yaw); x = P.x + s * d + c * e; z = P.z + c * d - s * e; y = R; }      // (under their sole)
      else if (M.act !== 'skill' && !(M.sig > 0 && M.sk === 'charge')) { const g = P.g, ph = g.ph - 0.5 + (1 - g.duty) * 0.3, u = ph - Math.floor(ph), v = P.sp, push = clamp(0.03 + v * 0.05, 0, 0.32) * ramp(v, 0.4, 1.4) + 0.16 * ramp(v, 4, 5.4), d = (0.36 + 4 * u * (1 - u) * push) * P.kH + 0.05, s = sin(P.yaw), c = cos(P.yaw), sd = 0.07 * P.kH; x = P.x + s * d - c * sd; z = P.z + c * d + s * sd; y = R; foot = true; }
      else if (M.sig > 0 && M.sk === 'charge' && P.palm) { x = (P.palm.L.x + P.palm.R.x) / 2; y = P.palm.R.y; z = (P.palm.L.z + P.palm.R.z) / 2; const s = sin(P.yaw), c = cos(P.yaw); x = P.palm.R.x + s * 0.01 + c * 0.09; y += 0.05; z = P.palm.R.z + c * 0.01 - s * 0.09; }
    }
    if (B.first || hypot(x - B.x, z - B.z) > 9) { B.first = false; B.ex = B.ey = B.ez = 0; B.owner = o; } else if (o !== B.owner || (o >= 0 && (M.act === 'skill') !== B.skill)) { if (B.owner >= 0 && o < 0) { const w = m.men[B.owner]; if (w && (w.act === 'kick' || w.act === 'pass' || w.act === 'throw') && w.t < 0.05) B.hold = 0.05 - w.t; } B.ex = B.x - x; B.ey = B.y - y; B.ez = B.z - z; B.owner = o; B.fast = o < 0; } B.skill = o >= 0 && M.act === 'skill';
    if (B.hold > 0) { B.hold -= dt; B.ex = B.x - x + (B.vx || 0) * dt * 0.4; B.ey = B.y - y; B.ez = B.z - z + (B.vz || 0) * dt * 0.4; } else { const k = exp(-dt * (o >= 0 ? 13 : 20)); B.ex *= k; B.ey *= k; B.ez *= k; }
    let nx = x + B.ex, ny = max(R, y + B.ey), nz = z + B.ez; if (abs(nz) > L + 0.3 && abs(nx) < GW && ny < GH) nz += (nz > 0 ? 1 : -1) * 0.5 * ramp(abs(nz) - L, 0.3, 1.05);      // (in the goal: right back into the net, which gives, js/levels/net.js)
    if (dt > 1e-4) { B.vx = (nx - B.x) / dt; B.vy = (ny - B.y) / dt; B.vz = (nz - B.z) / dt; if (foot) { B.vx = M.vx; B.vz = M.vz; } }      // (at somebody's feet: his own speed, not every touch, or the camera, which goes by it, rocks back and forth with them)
    const dx = nx - B.x, dz = nz - B.z, l = hypot(dx, dz); B.x = nx; B.y = ny; B.z = nz; { const e = camera.position, k = 1 + 0.3 * clamp((hypot(e.x - nx, e.y - ny, e.z - nz) - 9) / 13, 0, 1); ball.scale.setScalar(k); ball.position.set(nx, ny + FY + R * (BALL * k - 1), nz); }      // (and a bit bigger again the further off it's seen from, up to a third at 22 m: the pitch is 68 m long)
    // (it turns as it's really spinning, where the match says so; at somebody's feet, and where it doesn't, it rolls as far as it goes)
    const w = o < 0 && b.wx !== undefined ? hypot(b.wx, b.wy, b.wz) : -1; if (w >= 0) { if (w * dt > 1e-5) { _v.set(b.wx / w, b.wy / w, b.wz / w); ball.quaternion.premultiply(_q.setFromAxisAngle(_v, w * dt)).normalize(); } }
    else if (l > 1e-5 && l < 2 && !(M && M.keeper)) { _v.set(dz / l, 0, -dx / l); ball.quaternion.premultiply(_q.setFromAxisAngle(_v, l / R * (ny > R + 0.05 ? 0.4 : 1))).normalize(); }
    drawTrail(dt, m, l / max(dt, 1e-3));
  }
  function drawTrail(dt, m, v) {
    if (dt <= 0) return; const free = m.ball.owner < 0, on = free && v > 17 && v < 80; if (on) trailT = 0.22; else trailT -= dt; if (trailT <= 0) { if (trail.visible) { trail.visible = false; trailN = 0; } return; }
    if (!trail.visible) { trail.visible = true; trailN = 0; } if (trailN < TR) trailN++; th.copyWithin(4, 0, (TR - 1) * 4); th[0] = B.x; th[1] = B.y + FY; th[2] = B.z; th[3] = on ? 1 : 0; for (let i = trailN; i < TR; i++) th.copyWithin(i * 4, (trailN - 1) * 4, trailN * 4);
    camera.getWorldPosition(_v3); const fade = min(1, trailT / 0.16);
    for (let i = 0; i < TR; i++) { const o = i * 4, a = max(0, i - 1) * 4, b = min(TR - 1, i + 1) * 4; _v.set(th[a] - th[b], th[a + 1] - th[b + 1], th[a + 2] - th[b + 2]); _v2.set(_v3.x - th[o], _v3.y - th[o + 1], _v3.z - th[o + 2]); _v.cross(_v2); if (_v.lengthSq() > 1e-9) _v.normalize(); const u = 1 - i / (TR - 1), w = R * (0.35 + 0.65 * u);
      for (let j = 0; j < 2; j++) { const s = j ? -w : w, p = (i * 2 + j) * 3, q = (i * 2 + j) * 4; tp[p] = th[o] + _v.x * s; tp[p + 1] = th[o + 1] + _v.y * s; tp[p + 2] = th[o + 2] + _v.z * s; tc[q] = 1; tc[q + 1] = hot ? 0.45 + 0.4 * u : 1; tc[q + 2] = hot ? 0.12 : 1; tc[q + 3] = (hot ? 0.85 : 0.5) * u * u * th[o + 3] * fade; } }
    tg.attributes.position.needsUpdate = true; tg.attributes.color.needsUpdate = true;
  }
  const idle = [];      // (the rest of the game's own soft spots under everybody, js/quality.js, or there'd be two; and its food crumbs, which nothing moves in here: off)
  let shI = 0; const shade = (x, z, s, h = 0, a = 1) => { if (shI >= shN) return; const k = s * (1 - 0.45 * clamp(h / 2.5, 0, 1)); shA.setX(shI, a); _m.compose(_v.set(x, FY + 0.004 + shI * 0.0001, z), FLAT, _s.set(k, k, 1)); shadows.setMatrixAt(shI++, _m); };
  // right under a boot: long and thin, dark while it's down, softer and gone by the time it's a foot off the grass. (under: at, how high, which way it points)
  const under = (x, z, h, yaw, l, w) => { const u = clamp(h / 0.34, 0, 1); if (shI >= shN || u >= 1) return; const k = 1 + 0.7 * u; shA.setX(shI, 1.75 * (1 - u) * (1 - u)); _m.compose(_v.set(x, FY + 0.006 + shI * 0.0001, z), _q2.setFromAxisAngle(UP, yaw).multiply(FLAT), _s.set(w * k, l * k, 1)); shadows.setMatrixAt(shI++, _m); };
  // where everybody's boots are (from their shins, js/fives/anim.js points): BT: x, z, how high its sole is. And the nearest few to what's being looked at part the grass
  const BT = new Float32Array(MEN * 2 * 3).fill(99), SHIN = ['lLegL', 'lLegR'], GR = new Float32Array(MEN);
  function boots(o, i) {
    const K = points(o.r).ank; for (let f = 0; f < 2; f++) { const q = (i * 2 + f) * 3, A = K[f], p = o.r.parts[SHIN[f]]; if (!p) continue; const b = p.body, Q = b.quaternion; if (A) _v.set(A[0], A[1], A[2]); else _v.copy(p.def.b).sub(p.def.center); _v.applyQuaternion(_q.set(Q.x, Q.y, Q.z, Q.w)); const h = max(0, b.position.y + _v.y - FY - 0.085 * o.kH), s = sin(o.yaw) * 0.075, c = cos(o.yaw) * 0.075; BT[q] = b.position.x + _v.x + s; BT[q + 1] = b.position.z + _v.z + c; BT[q + 2] = h; under(BT[q], BT[q + 1], h, o.yaw, 0.50 * o.kH, 0.29 * o.kH); }
  }
  function part() {
    const F = place && place.feet; if (!F) return; let n = 0; F[n++].set(B.x, B.z, max(0, B.y - R), 0.15); for (let i = 0; i < MEN; i++) { const q = i * 6; GR[i] = BT[q] > 90 ? 1e9 : hypot(BT[q] - cam.l.x, BT[q + 1] - cam.l.z); }
    while (n + 1 < F.length) { let k = -1, d = 1e8; for (let i = 0; i < MEN; i++) if (GR[i] < d) { d = GR[i]; k = i; } if (k < 0) break; GR[k] = 1e9; for (let f = 0; f < 2; f++) { const q = (k * 2 + f) * 3; F[n++].set(BT[q], BT[q + 1], BT[q + 2], 0.15); } } for (; n < F.length; n++) F[n].set(0, 0, 9, 0.1);
  }

  // ---------------------------------------------------------------------------------------- the cameras
  // In play it's js/fives/chase.js's: out behind their own goal when play's down there, that end of the cage see-through (js/levels/cage.js eye)
  const cam = { p: new THREE.Vector3(), l: new THREE.Vector3(), fov: 53, first: true, kind: '', t: 0, force: null, want: new THREE.Vector3(), wl: new THREE.Vector3(), wf: 50 }, fovWas = camera.fov, chase = new Chase();
  function playCam(dt) { const me = V.me >= 0 ? bodies[V.me] : null; if (cam.first) chase.first = true; chase.step(dt, B, me && !me.first ? me : null, V.side ? 1 : -1, ramp(camera.aspect, 0.8, 1.5), api.tv && camera.aspect > 1.05, V.match ? V.match.men : null); cam.want.copy(chase.p); cam.wl.copy(chase.l); cam.wf = chase.fov; }
  function aimCam(dt, m) {
    const k = cam.force || (corner(m) ? 'corner' : m.phase === 'walk' || (m.phase === 'set' && m.set && m.set.kind === 'kickoff' && V.on < 4 && m.half === 1 && !m.clock) ? 'walk' : m.phase === 'pens' ? 'pens' : m.phase === 'full' ? 'line' : m.phase === 'goal' ? 'goal' : 'play'); let cut = false; if (k !== cam.kind) { cut = cam.kind === 'corner'; cam.t = 0; cam.kind = k; } cam.t += dt; let rate = k === 'play' ? 9 + 60 * ramp(cam.t, 0.1, 0.9) : 9;      // (back from a goal or a penalty it eases over; then it's chase.js that's gentle, not twice over)
    playCam(dt); api.up.x = chase.up.x; api.up.z = chase.up.z; if (k !== 'play') { const c = (SHOT[k] || SHOT.play)(dt, m); cut = cut || c.cut; rate = c.rate; }
    if (cam.first || cut) { cam.p.copy(cam.want); cam.l.copy(cam.wl); cam.fov = cam.wf; cam.first = false; cam.cut = true; } else { const e = 1 - exp(-dt * rate); cam.p.lerp(cam.want, e); cam.l.lerp(cam.wl, e); cam.fov += (cam.wf - cam.fov) * e; }
    putCam();
  }
  const SH = { cut: false, rate: 9 }, shot = (cut, rate) => { SH.cut = cut; SH.rate = rate; return SH; };
  // a corner: from behind whoever's taking it till it's struck, then straight back
  const corner = (m) => { const q = m.set; return !!q && q.kind === 'corner' && (m.phase === 'set' || (m.phase === 'play' && cam.kind === 'corner' && m.ball.owner === q.tk && !(m.calm <= 0))); };
  const SHOT = {
    play: () => shot(false, 9),
    // out they come: down off the top of the stand to where it's played from
    walk: (dt) => { const u = 1 - sm(cam.t / 1.5), x = cam.want.x - cam.wl.x, z = cam.want.z - cam.wl.z; cam.want.x += x * 0.55 * u; cam.want.z += z * 0.55 * u; cam.want.y += 7 * u; return shot(cam.t <= dt * 1.5, 14); },
    corner: (dt, m) => { const q = m.set, sx = q.x > 0 ? 1 : -1, sz = q.z > 0 ? 1 : -1, tall = camera.aspect < 0.8, tx = sx * (tall ? -0.4 : 1.4), tz = sz * (L - (tall ? 3.2 : 5)), dx = q.x - tx, dz = q.z - tz, l = hypot(dx, dz) || 1; cam.want.set(q.x + dx / l * (tall ? 7.2 : 9), 4.7, q.z + dz / l * (tall ? 7.2 : 9)); cam.wl.set(tx, 0.3, tz); cam.wf = tall ? 56 : 38; api.up.x = -dx / l; api.up.z = -dz / l; return shot(cam.t <= dt * 1.5, 6); },
    // a goal: held on the ball going in, then round to whoever scored it
    goal: (dt, m) => { const s = m.scorer >= 0 ? bodies[m.scorer] : null, t = cam.t; if (t < GOAL.turn || !s) { const sz = B.z > 0 ? 1 : -1; cam.wl.set(B.x * 0.7, 0.8, sz * L); cam.want.set(cam.want.x, 5.6, sz * (L - 7.5)); return shot(false, 3.2); }
      const a = orbit(s), d = s.party ? 4.7 : 4.2; cam.want.set(clamp(s.x + sin(a) * d, -W + 0.4, W - 0.4), 1.75, clamp(s.z + cos(a) * d, -L + 0.4, L - 0.4)); cam.wl.set(s.x, 1.05 * s.kH, s.z); cam.wf = 46; return shot(t < GOAL.turn + dt * 1.5, 5); },
    pens: (dt, m) => { const p = m.pen; if (!p) return shot(false, 6); const A = p.at ? 1 : -1, kp = (1 - p.at) * SIDE, tk = bodies[p.tk]; if (V.me === kp) { cam.want.set(0.25, 2.9, A * (L - 0.25)); cam.wl.set(0, 0.7, A * (L - PITCH.PEN)); cam.wf = 62; } else { const z = A * (L - PITCH.PEN); const up = camera.aspect < 0.8; cam.want.set((up ? 0.8 : 0.95) * -A, up ? 2.45 : 2.15, z - A * (up ? 6.3 : 4.6)); cam.wl.set(0, 0.95, A * L); cam.wf = 50; } return shot(cam.t <= dt * 1.5 || p.state === 'walk' && p.t <= dt * 1.5, 7); },
    // full time: the winners across the picture, the others behind them
    line: (dt, m) => { const s = m.won === 1 ? -1 : 1, z = s * 3.2, d = (camera.aspect < 0.8 ? 10.3 : 6.4) - min(0.9, cam.t * 0.22); cam.want.set(sin(cam.t * 0.2) * 0.7 * s, 1.5, z + s * d); cam.wl.set(0, camera.aspect < 0.8 ? 1.25 : 1.05, z); cam.wf = camera.aspect < 0.8 ? 47 : 42; return shot(cam.t <= dt * 1.5, 5); },
  };
  function putCam() {
    if (!api.camera) return; _m.lookAt(cam.p, cam.l, UP); _q.setFromRotationMatrix(_m); const pa = camera.parent; if (pa) { pa.updateWorldMatrix(true, false); _v.copy(cam.p); pa.worldToLocal(_v); camera.position.copy(_v); pa.getWorldQuaternion(_q2).invert(); camera.quaternion.copy(_q2).multiply(_q); } else { camera.position.copy(cam.p); camera.quaternion.copy(_q); }
    if (abs(camera.fov - cam.fov) > 0.01) { camera.fov = cam.fov; camera.updateProjectionMatrix(); } camera.updateMatrixWorld(); if (place && place.see) place.see(camera, cam.cut); if (place && place.face && V.match && !rp && (V.match.phase === 'goal' || V.match.phase === 'full')) place.face(camera, cam.l.x, cam.l.z); cam.cut = false; if (place && place.eye) { const k = place.eye(cam.p.z); if (fans) fans.out.set(cam.p.z > 0 ? k : 0, cam.p.z < 0 ? k : 0); }
  }

  // ---------------------------------------------------------------------------------------- a frame
  function drawFrom(dt, m) {
    ctx.dt = dt; ctx.men = m.men; if (ON.party) pile(m);
    const b = m.ball; ctx.play = m.phase === 'play'; ctx.owner = b.owner; ctx.phase = m.phase; ctx.goalBy = m.phase === 'full' ? m.won : m.goalBy === undefined ? -1 : m.goalBy; ctx.scorer = m.scorer === undefined ? -1 : m.scorer; ctx.pt = m.pt || 0; ctx.bvy = b.vy; ctx.bvx = b.vx; ctx.bvz = b.vz; ctx.bx = b.x + (b.ox || 0); ctx.by = b.y + (b.oy || 0); ctx.bz = b.z + (b.oz || 0); ctx.crate = !!bits; ctx.cx = cam.p.x; ctx.cz = cam.p.z; ctx.lookAt = m.phase === 'goal' && ctx.pt > 0.8 ? ctx.scorer : -1; shI = 0; rgI = 0;
    for (let i = 0; i < bodies.length; i++) { const o = bodies[i], w = m.men[i]; if (!o || !w || !o.ready) { BT[i * 6] = BT[i * 6 + 3] = 99; continue; } if (w.out > 0) { let n = 0; for (let k = i < SIDE ? 0 : SIDE; k < i; k++) if (m.men[k].out > 0) n++; o.seat = n * 0.95 * (w.z < 0 ? -1 : 1); } o.step(dt, w, ctx); hands(o, w, b.owner === i); shade(o.x, o.z, o.clip && !o.sat ? 1.6 : 1.35, o.jump, 0.62); boots(o, i); const D = drawn.men[i]; D.x = o.x; D.z = o.z; D.act = w.act; D.rad = w.rad; D.out = w.out; D.who = o.r; if (w.act === 'slide' && o.at > 0.1 && o.sp > 0.9) { const s = sin(o.yaw), c = cos(o.yaw); turf.scrape(dt, o.x + s * 0.1, o.z + c * 0.1, o.vx, o.vz); }
      if (rp && o.hit.by >= 0 && o.hit.at <= dt && o.hit.how !== 'barge') turf.won(ctx.bx, ctx.bz, atan2(b.vx, b.vz), o.hit.how === 'slide' ? 1 : 0);      // (a replay hears nothing: it goes by who's just been had)
      if (w.sig > 0) ring(o.x, o.z, 0.62 + 0.07 * sin(V.t * 9), 0xffb300); }
    drawBall(dt, m); { const h = max(0, B.y - R); shade(B.x, B.z, 0.44 + 0.3 * min(1, h / 3), 0, 1.5 / (1 + 2.6 * h) + 0.12); } if (place && place.ball) place.ball(B.x, B.y, B.z);
    if (bits) { bits.update(dt, m, shade); if (m.scr && m.scr.t > 0.7) ring(m.scr.x, m.scr.z, 0.42 + 0.05 * sin(V.t * 6), 0xffffff); }
    if (api.also) api.also(dt, shade); if (fans) fans.update(dt, ctx, shade, m, !!rp); turf.wet = !!(V.match && V.match.o && V.match.o.rain); turf.update(dt, camera);
    shadows.count = shI; shadows.instanceMatrix.needsUpdate = true; shA.needsUpdate = true; part();
  }
  const ringsOn = () => { rings.visible = rgI > 0; if (rgI) { rings.count = rgI; rings.instanceMatrix.needsUpdate = true; rings.instanceColor.needsUpdate = true; rK.needsUpdate = true; } };
  // where a keeper's (or a rugby man's) palms are, for the ball to go in
  function hands(o, w, has) { o.inHands = has && (w.keeper || w.act === 'hold'); if (!o.inHands && !(w.sig > 0 && w.sk === 'charge')) return; const s = sin(o.yaw), c = cos(o.yaw); for (const S of ['L', 'R']) { const p = o.palm[S], n = 'lArm' + S; o.r.parts[n] && o.r.grip(n, p); p.x += s * 0.05; p.z += c * 0.05; } }

  // ---------------------------------------------------------------------------------------- got ready, a piece at a time (warm.js)
  async function warm() {
    const Q = new Warm(renderer, scene, camera, () => gone), cx = { ...ctx, play: true, bodies: all, bz: -3 }; st.steps = Q.steps; await loadMoves();
    // what's ours first: small, and the same for everybody
    const like = prize ? new THREE.Mesh(prize.geometry, prize.material) : null; if (like) { like.name = 'cup'; root.add(like); } const ours = Q.meshes(root); arrow.visible = false; if (like) like.visible = false;      // (a stand-in for the cup, with its points and its paint)
    await Q.shaders('', ours); await Q.pictures('', ours); await Q.send(ours); if (like) root.remove(like);
    // then the people, one at a time: measured, their moves gone through, their pictures and shaders, their body itself
    for (const [i, b] of all.entries()) { if (!b) continue; for (const t0 = performance.now(); !b.ready && !gone && performance.now() - t0 < 20000;) await Q.frame(); if (gone || !b.ready) continue; const id = whoIs(b.p);
      await Q.list('moves ' + id, b.prepare()); const l = await lods[i]; if (gone) return; for (const f of l ? cutSteps(b.r, l) : []) { await Q.do('cut ' + id, f); if (gone) return; } await Q.do('bib ' + id, () => { wear(i, l); kit.level(dress[i], 1); }); const L = Q.meshes(b.r.group).filter(m => m.visible); await Q.pictures(id, L); await Q.shaders(id, L); await Q.list('body ' + id, b.rehearse(cx, cardOf(id).sig)); await Q.send(L); }
    if (bits) bits.clear(); for (const b of all) if (b) b.fresh();
    { CL.Q = new Warm(renderer, scene, camera, () => gone, true); st.steps2 = CL.Q.steps; for (const b of bodies) if (b && b.p.emote && b.p.emote.learnt === CHEER[whoIs(b.p)]) b.learnt = b.p.emote.learnt; const go = () => { CL.on = true; }; if (ON.party) holdsFile().then(go, go); (real ? real.load(quiet(CL.Q)).catch(e => console.warn('fives folk', e)) : Promise.resolve()).then(() => company(CL.Q)).catch(e => console.warn('fives crowd', e)).then(() => things(CL.Q)).catch(e => console.warn('fives things', e)); }
    st.warm = Math.round(Q.longest * 10) / 10; st.warmWhat = Q.what;
  }

  // whoever's at the fence, and the ref: got ready behind the line-up too, but it never waits for them. Kicked off already: nothing in the first six seconds, then they're
  // there from the next time the ball's out of play
  const holdOff = async (Q) => { while (!gone && V.on > 0 && V.on < 6) await Q.frame(); };
  // (the same manners for the real people at the side, real.js)
  const quiet = (Q) => ({ do: async (k, f) => { await holdOff(Q); return Q.do(k, f); }, shaders: async (k, L) => { await holdOff(Q); return Q.shaders(k, L); }, send: async (L) => { for (const m of L) { await holdOff(Q); if (V.on > 0) await lull(); await Q.send([m]); } } });
  async function company(Q) {
    if (!fans) return; const hold = () => holdOff(Q), c = await fans.load(async (k, f) => { await hold(); return Q.do(k, f); }); if (gone || !c) return; root.add(c); c.visible = false; const L = [c]; if (fans.card) { root.add(fans.card); L.push(fans.card); }
    await hold(); await Q.do('crowd map', () => renderer.initTexture(fans.map)); await hold(); await Q.do('crowd poses', () => renderer.initTexture(fans.vat)); await hold(); await Q.shaders('crowd', L); await hold(); if (V.on > 0) await lull(); await Q.send(L); if (gone) return; c.visible = fans.in = true;
  }

  // ---- everybody's own celebration, got ready while the match is on: a piece a frame, as the lobby does it (js/emotes.js warmOne). The two big pieces
  // (their hands measured, the first moment of it) wait for the ball to be out of play. Whoever's just scored goes first. The line-up waits for none of it
  const CL = { on: false, busy: false, big: false, o: null, g: null, wait: 0, half: new Map(), begun: new Set(), Q: null };
  const calm = () => !!rp || (!!V.match && V.on > 6 && V.match.phase !== 'play'), lull = async () => { for (const t = V.on || 0; !gone && !calm() && (V.on || 0) < max(6, t + 10);) await CL.Q.frame(); };      // (calm: the ball's out of play, and it isn't the kick-off they came in on)
  function *learn(o) { const id = ids[o.slot]; let n = 0; for (const _ of warmOne(o.p.emote, CHEER[id])) { CL.big = ++n < 2; yield; } CL.big = false; loadSfx('em_' + CHEER[id]); }
  function ahead(dt, m) {
    if (!CL.on || CL.busy || gone || (V.on < 6 && m.phase !== 'goal')) return; if (!CL.o) { let best = null, bs = -1; for (const o of bodies) { if (!o || !o.ready || o.learnt || !o.p.emote || !CHEER[ids[o.slot]]) continue; const w = m.men[o.slot], k = (m.phase === 'goal' && m.scorer === o.slot ? 20 : 0) + (o.slot === V.me ? 5 : 0) + (w.keeper ? 0 : 1 + o.slot % SIDE); if (k > bs) { bs = k; best = o; } } if (!best) { CL.on = false; return; } CL.o = best; CL.g = CL.half.get(best) || learn(best); CL.half.set(best, CL.g); CL.big = !CL.begun.has(best); CL.begun.add(best); CL.wait = 0; }
    const o = CL.o; if (m.phase === 'goal' && m.scorer >= 0 && m.scorer !== o.slot && bodies[m.scorer] && !bodies[m.scorer].learnt) { CL.o = null; return; } CL.wait += dt; if (CL.big && !calm() && CL.wait < 8) return;
    const t = performance.now(); let end = true; try { do { end = CL.g.next().done; } while (!end && !CL.big && performance.now() - t < 3); } catch (e) { console.warn('fives emote', e); o.learnt = 'no'; CL.o = null; return; } const ms = performance.now() - t; CL.Q.note(CHEER[ids[o.slot]], ms); if (ms > st.piece) { st.piece = ms; st.pieceWhat = CHEER[ids[o.slot]]; } if (!end) return;
    // (then its things' pictures and shaders, one a frame, out of sight)
    CL.busy = true; const G = new THREE.Group(), id = CHEER[ids[o.slot]], P = []; for (const [k, p] of o.p.emote.spare || []) if (k.startsWith(id + ':') && !p.parent) { P.push(p); G.add(p); } G.visible = false; root.add(G); const M = CL.Q.meshes(G); const done = () => { for (const p of P) if (p.parent === G) p.removeFromParent(); G.removeFromParent(); o.learnt = o.p.emote.learnt = id; CL.o = null; CL.busy = false; };
    (async () => { await CL.Q.shaders(id, M); await CL.Q.pictures(id, M); await lull(); await CL.Q.send(M); })().then(done, done);
  }

  // ---- replays: the tape's cuts one after another, then back to the match
  function rewind() { turf.clear(); for (const b of all) if (b) { if (b.emoting) b.still(); b.fresh(); } B.first = true; trailT = 0; if (bits) bits.clear(); }
  function playBack(dt, m) {
    let c = rp.cuts[rp.i]; const t0 = rp.t; rp.t += dt * speed(c, rp.t); if (t0 < c.g && rp.t >= c.g && place && place.net) place.net(m.goalBy, m.ball.x, m.ball.y, 13); if (rp.t >= c.to) { if (++rp.i >= rp.cuts.length) { endBack(); return false; } c = rp.cuts[rp.i]; rp.t = c.from; rp.cut = true; rewind(); }
    const G = tape.see(rp.t, m), v = speed(c, rp.t), P = rp.at; if (rp.cut) { const w = G.men[P.slot]; if (w) { P.x = w.x; P.z = w.z; } P.side = P.x > 0 ? -1 : 1; for (let i = 0; i < 3; i++) drawFrom(1 / 60, G); } drawFrom(dt * v, G); rgI = 0; on2.me = on2.next = -1; ringsOn(); arrow.visible = lit.visible = false;
    cam.wf = eye(c, cam.want, cam.wl, B, null, P); if (rp.cut) { cam.p.copy(cam.want); cam.l.copy(cam.wl); cam.fov = cam.wf; cam.cut = true; } else { const e = 1 - exp(-dt * 7); cam.p.lerp(cam.want, e); cam.l.lerp(cam.wl, e); cam.fov += (cam.wf - cam.fov) * e; } rp.cut = false; putCam(); levels(); return true;
  }
  function endBack() { rp = null; rewind(); cam.first = true; cam.kind = V.match ? V.match.phase : ''; cam.t = 2; V.did = -1; if (V.match && V.match.phase === 'goal') { drawFrom(0.016, V.match); pile(V.match); for (const o of bodies) if (o && (o.hx || o.hz)) { o.first = true; o.k = 1; } } }
  // who's drawn in full: whoever's near, but no more than the two nearest at once (a goal's huddle is six of them on top of each other, 80k triangles each: the ones behind get the body they'd have at six metres). A long way off, sixty dots tall, the lightest one. At full time only the star out in front: the row behind him are all as far off as each other
  const DN = new Float32Array(all.length);
  const _fw = new THREE.Vector3();
  function levels() { camera.getWorldPosition(_v3); const z = tan(camera.fov * PI / 360) / 0.5; for (let i = 0; i < all.length; i++) { const K = dress[i], b = all[i]; DN[i] = 99; if (!K) { if (b && lods[i] && !lods[i].then) wear(i, lods[i]); if (b && b.ready !== false) DN[i] = hypot(_v3.x - b.x, _v3.y - 1, _v3.z - b.z) * z; continue; } DN[i] = hypot(_v3.x - b.x, _v3.y - 1, _v3.z - b.z) * z * (K.lv ? 1.06 : 0.94); }
    // (who's behind it doesn't count: at the warm-up's close-ups the two nearest had their backs to the lens, and whoever it was of had the far-off body's rough hands)
    camera.getWorldDirection(_fw); for (let i = 0; i < all.length; i++) { const b = all[i]; if (b && DN[i] < NEAR && (b.x - _v3.x) * _fw.x + (1 - _v3.y) * _fw.y + (b.z - _v3.z) * _fw.z < -0.6) DN[i] = NEAR; }
    // (a goal: it's whoever scored that it's of, so they're the one in full, even with a mate's shoulder nearer; the others, round them, get the body they'd have a few metres off. The same when it's shown again. Two in full as well as everybody else in the picture was 597k triangles on a wide screen)
    const G = V.match && V.match.phase === 'goal' ? V.match.scorer : -1, one = V.line || !!rp || (G >= 0 && DN[G] < NEAR); if (one && G >= 0 && DN[G] < NEAR) DN[G] = 0;
    for (let i = 0; i < all.length; i++) { const K = dress[i]; if (!K) continue; let n = 0; if (DN[i] < NEAR) for (let k = 0; k < all.length; k++) if (k !== i && (DN[k] < DN[i] || (DN[k] === DN[i] && k < i))) n++; kit.level(K, DN[i] < NEAR && n < (one ? 1 : 2) ? 0 : DN[i] > (K.lv === 3 ? 36 : 38) ? 3 : DN[i] > (K.lv === 2 ? 27 : 25) ? 2 : 1); } }
  // a goal: their mates pile in on whoever scored, arms round them, all jumping; then they stand back and it's the scorer's own one
  const PHI = new Float32Array(MEN), orbit = (s) => s.yaw + 0.5 + max(0, cam.t - GOAL.turn) * 0.16;
  function pile(m) {
    if (m.phase === 'full') { lineUp(m); return; } if (V.line) { V.line = false; V.prize = -1; for (const o of bodies) if (o) { o.fresh(); } }
    const s = m.phase === 'goal' && m.scorer >= 0 ? bodies[m.scorer] : null, S = s ? m.men[m.scorer] : null, there = !!s && s.ready && !s.first && s.sp < 1.2 && m.pt > 0.7, own = !!s && (!!s.emoting || (V.did === m.scorer && s.party === 'knees')), sx = S ? S.x + (S.ox || 0) : 0, sz = S ? S.z + (S.oz || 0) : 0, orb = s ? orbit(s) : 0; let near = 0, N = 0;
    // (round them evenly, in the order they came, but not between them and the camera)
    if (there) for (let i = 0; i < MEN; i++) { const o = bodies[i], w = m.men[i]; PHI[i] = -1; if (!o || o === s || w.side !== S.side || w.keeper || w.out > 0) continue; const x = w.x + (w.ox || 0) - sx, z = w.z + (w.oz || 0) - sz; if (hypot(x, z) > 2.3) continue; PHI[i] = ((atan2(x, z) - orb) % TAU + TAU) % TAU; N++; }
    for (let i = 0; i < bodies.length; i++) { const o = bodies[i], w = m.men[i]; if (!o || o === s) continue; o.hx = o.hz = 0; o.turnTo = null; o.party = ''; if (!there || PHI[i] < 0) continue; let k = 0; for (let q = 0; q < MEN; q++) if (PHI[q] >= 0 && PHI[q] < PHI[i]) k++; const a = orb + (N > 1 ? 1.2 + (TAU - 2.4) * k / (N - 1) : clamp(PHI[i], 1.2, TAU - 1.2)); const r = own ? ROOM[s.emoting] || 1.45 : 0.6 * (s.kH + o.kH) / 2 + 0.06; o.hx = clamp(sx + sin(a) * r, -W + 0.35, W - 0.35) - w.x - (w.ox || 0); o.hz = clamp(sz + cos(a) * r, -L + 0.35, L - 0.35) - w.z - (w.oz || 0); o.turnTo = atan2(s.x - o.x, s.z - o.z); const at = hypot(o.x - s.x, o.z - s.z); if (own ? i % 3 === 0 : at < r + 0.4) o.party = own ? 'hop' : 'hug'; if (at < 1.2) near++; }
    if (s && s.party !== 'knees') s.party = there && !own && near ? 'hop' : '';
  }
  // full time: there they are in a row, whoever won, jumping about, the best of them out in front; the others behind, not
  function lineUp(m) {
    const w1 = m.won === 1 ? 1 : 0, s = w1 ? -1 : 1, up = camera.aspect < 0.8, first = !V.line; if (first) { V.line = true; V.fullT = 0; V.did = -1; const D = m.done, b = D && D.motm >= 0 && (D.motm >= SIDE ? 1 : 0) === w1 ? D.motm % SIDE : 2; V.star = V.prize >= 0 && (V.prize >= SIDE ? 1 : 0) === w1 ? V.prize % SIDE : b; }
    let n = 0; for (let k = 0; k < SIDE; k++) { const i = w1 * SIDE + k, o = bodies[i], j = k === V.star ? 2 : [0, 1, 3, 4, 5][n++]; if (o) { if (first) { o.still(); o.fresh(); } const out = k === V.star && m.won >= 0 ? 0.75 : 0; (o.spot || (o.spot = new THREE.Vector3())).set((j - (SIDE - 1) / 2) * (up ? 0.6 : 0.78) * s, 0, s * (3.2 - (j % 2 ? up ? 0.5 : 0.14 : 0) + out)); o.turnTo = (w1 ? PI : 0) - (j - 2.5) * 0.07; o.party = m.won < 0 || o.emoting || i === V.prize ? '' : k === V.star || V.fullT < 1.4 || k % 2 ? 'hop' : ''; }
      const q = bodies[(1 - w1) * SIDE + k]; if (q) { if (first) { q.still(); q.fresh(); } (q.spot || (q.spot = new THREE.Vector3())).set((k - 2.5) * 1.5 * s + 0.3, 0, s * (-1.4 - (k * 2 % 3) * 0.9)); q.turnTo = (w1 ? PI : 0) + ((k * 7) % 5 - 2) * 0.5; } }
  }
  // whoever scored, once they've stopped running: one of their own. At the end, the winners, one after another
  const cheer = (o) => o.learnt === CHEER[ids[o.slot]] && o.emote(o.learnt);      // (not ready yet: down on their knees, arms out)
  function emotes(m) {
    if (m.phase === 'goal') { const o = m.scorer >= 0 ? bodies[m.scorer] : null; if (o && m.pt > GOAL.own && o.sp < 0.9 && !o.emoting && V.did !== m.scorer && m.men[m.scorer].side === m.goalBy) { V.did = m.scorer; if (!cheer(o)) { o.party = 'knees'; } } }
    else if (m.phase === 'full') { V.fullT = (V.fullT || 0) + V.dt; const i = (m.won === 1 ? SIDE : 0) + (V.star || 0), o = bodies[i]; if (V.prize === i && o) o.lift = max(0, V.fullT - 0.25); else if (m.won >= 0 && V.fullT > 1 && V.did !== i && o && !o.emoting) { V.did = i; cheer(o); } }
    else { if (V.did !== -1) { V.did = -1; V.fullT = 0; for (const o of bodies) if (o) { if (o.emoting) o.still(); o.party = ''; } } }
  }

  // the cup, resting in the hands that have it (the bottom of its handles, 0.25 m up from its base and 0.14 out)
  function carry(m) { const o = m.phase === 'full' && V.prize >= 0 ? bodies[V.prize] : null; if (!(prize.visible = !!o && o.lift >= 0 && !!o.r.parts.lArmL)) return; o.r.grip('lArmL', o.palm.L); o.r.grip('lArmR', o.palm.R); const a = o.palm.L, b = o.palm.R; o.wide = clamp(o.wide + (0.145 - a.distanceTo(b) / 2) * min(1, V.dt * 10), -0.16, 0.08); prize.position.set((a.x + b.x) / 2, (a.y + b.y) / 2 - 0.235, (a.z + b.z) / 2); prize.rotation.set(0, o.yaw, 0); }

  // (the crowd's scarves and hats: in both sides' colours)
  const paint = () => { if (place && place.colours) place.colours(cols[0], cols[1]); };
  const loud = (e) => { if (!place || !place.roar) return; if (e.k === 'goal') place.roar(e.side); else if (e.k === 'full') { if (e.won >= 0) place.roar(e.won); } else if (e.k === 'save') place.ooh(e.v > 14 || e.how === 'tip' ? 1 : 0.6); else if (e.k === 'post' || e.k === 'miss') place.ooh(1); else if (e.k === 'whistle' && e.why === 'kickoff') place.hush(); };
  const api = {
    camera: true, also: null, tv: true, level: (i) => (dress[i] ? dress[i].lv : -1), up: { x: 0, z: -1 }, crowd: fans, stats: st, bodies, root, ball: B, cam,
    get replaying() { return !!rp; }, skipReplay() { if (rp) endBack(); },
    kitted(kits, names) { kit.look(kits, names); if (on) paint(); }, get kit() { return kit; },
    // the last goal again: -> how many seconds it takes (0: nothing worth showing). Keep calling update; view.replaying goes false when it's over
    replay(o = {}) { const cuts = on && !rp ? tape.cuts() : null; if (!cuts) return 0; if (o.cuts) cuts.length = min(cuts.length, o.cuts); const by = tape.by >= 0 ? tape.by : 0, e = B.z > 0 ? 1 : -1; rp = { cuts, i: 0, t: cuts[0].from, cut: true, at: { slot: by, x: 0, z: 0, gx: clamp(B.x, -GW, GW), gz: e, side: 1 } }; rewind(); return lasts(cuts); },
    headY(slot) { const b = bodies[slot]; return b && b.ready && !b.first ? b.headY : 1.75; },
    get ready() { return all.every(b => !b || b.ready); }, get bits() { return bits; },
    update(dt, match, meSlot = -1, look = null) {
      if (!match) return; dt = clamp(dt || 0, 0, 0.1); if (!on) { show(true); if (place && place.follow) place.follow(drawn); paint(); scene.traverse(o => { if (o.visible && o.isInstancedMesh && (o.name === 'contact shadows' || o.name === 'crumbs')) { o.visible = false; idle.push(o); } }); } V.t += dt; V.on = (V.on || 0) + dt; V.dt = dt; V.match = match; V.me = meSlot; V.side = meSlot >= 0 ? (meSlot >= SIDE ? 1 : 0) : 0;
      if (!bits && !match.ghost) { match.scrT = max(match.scrT, 1.5); }      // (nothing comes over the fence till it can be drawn)
      ahead(dt, match); if (rp && playBack(dt, match)) return;
      { const ko = match.phase === 'set' && !!match.set && match.set.kind === 'kickoff'; if (ko && !V.ko) { rewind(); cam.first = true; } V.ko = ko; }      // (a kick-off: they're all put back in their places at once, sim.js toSet, so it's a cut, not a slide)
      drawFrom(dt, match); tape.rec(dt, match); emotes(match); if (prize) carry(match);
      const me = meSlot >= 0 ? bodies[meSlot] : null;
      // (who a pass would go to, whether it's a held one, and who you'd be next: js/fives/index.js marks)
      const T = me && look && look.to >= 0 ? bodies[look.to] : null, N = me && look && look.next >= 0 && !T ? bodies[look.next] : null; arrow.visible = !!T && match.phase === 'play' && match.ball.owner === meSlot; lit.visible = arrow.visible && look.held;
      on2.me = me && me.ready && match.phase !== 'full' && !(match.phase === 'goal' && match.pt > GOAL.turn) && !(match.men[meSlot].out > 0) ? meSlot : -1; on2.next = N && N.ready && match.phase === 'play' ? look.next : -1; if (on2.next >= 0) mark(N, match.men[on2.next], 0.2); if (on2.me >= 0) mark(me, match.men[meSlot], 1); ringsOn();
      if (lit.visible) { const k = 1 + 0.07 * sin(V.t * 9); lit.position.set(T.x, FY + 0.018, T.z); lit.scale.set(k, 1, k); }
      aimCam(dt, match); levels(); if (arrow.visible) { arrow.position.set(T.x, T.r.height + 0.34 + 0.05 * sin(V.t * 7), T.z); camera.getWorldQuaternion(arrow.quaternion); }
      if (arrow.visible) arrow.scale.setScalar(look.held ? 1.45 : 1);
    },
    events(list) { for (const e of list) { loud(e); if (fans && V.match) fans.on(e, V.match, bodies); const b = e.slot >= 0 ? bodies[e.slot] : null; if (e.k === 'shot') { hot = !!e.rocket || e.v > 27; tape.shot(e.slot); } else if (e.k === 'goal') { tape.goal(e.own ? -1 : e.slot); if (bits) bits.goal(e.side, 0, B.z); } else if (e.k === 'full' && bits && e.won >= 0) for (const s of [-2, 0, 2]) bits.burst(s, 0.4, (e.won ? -1 : 1) * 2.4, 40, [cols[e.won], '#ffffff', '#ffe14a'], 8, 1.6); else if (e.k === 'tackle') { const o = V.match.ball; if (!rp) turf.won(o.x + (o.ox || 0), o.z + (o.oz || 0), b ? b.yaw : 0, e.how === 'slide' || (!e.how && b && b.act === 'slide') ? 1 : 0); } else if (e.k === 'sig' && e.kind === 'flop' && b) b.flop = true; else if (e.k === 'barge' && b && bodies[e.on]) { const o = bodies[e.on]; b.bargeS = sin(atan2(o.x - b.x, o.z - b.z) - b.yaw) >= 0 ? 1 : -1; } } },
    // (the final's won: this one's out in front with the cup, not the star with their celebration. prize: a mesh, its base in the middle and two handles. It's only in the place once it's lifted, so the next match's view, made early, can't take it)
    lift(slot) { if (!prize || !bodies[slot]) return; V.prize = slot; V.line = false; prize.visible = false; root.add(prize); },
    look(kind) { cam.force = kind || null; cam.first = !kind; },
    screen(slot, out, up = 0.28) { const o = bodies[slot]; if (!o) return null; out.set(o.x, o.headY + up, o.z).project(camera); out.x = out.x * 0.5 + 0.5; out.y = 0.5 - out.y * 0.5; return out; },
    warm() { return warming || (warming = warm().catch(e => console.warn('fives warm', e))); },
    dispose() {
      gone = true; show(true); for (const o of idle) o.visible = true; idle.length = 0; people.forEach((p, i) => { if (p) p.c.rag.group.visible = seen[i]; });
      rp = null; if (place && place.follow && on) place.follow(null); if (made) made.dispose(); if (fans) fans.dispose(); if (real) real.dispose(); for (const b of all) if (b) b.dispose(); kit.dispose(); people.forEach((p, i) => { if (!p) return; if (p.c.fx && fxWas[i] !== null) p.c.fx.visible = fxWas[i]; p.noTag = false; }); if (camera.fov !== fovWas) { camera.fov = fovWas; camera.updateProjectionMatrix(); }
      scene.remove(root); shadows.dispose(); rings.dispose(); for (const o of mine) o.dispose(); mine.length = 0; root.clear(); forget();
    },
  };
  return api;
}
