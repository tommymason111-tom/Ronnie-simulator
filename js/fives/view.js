// 5-A-SIDE: THE VIEW (docs/fives.md). Draws a match's state (js/fives/sim.js) and never changes it: everybody's bodies (js/fives/anim.js), the
// ball, the cameras, the replays (js/fives/replay.js), the crowd at the fence and the daft bits.
//   const view = makeView({ scene, camera, renderer, people, crowd, place });      people[slot]: ten of the squad's avatars (RS.net.makeAvatar)
//   await view.warm();                       // everything made ahead, a piece at a time, behind the line-up (nobody's drawn till then, or the first update)
//   view.update(dt, match, meSlot);          // every frame. meSlot -1: just watching (as side 0)
//   view.events(match.step(...));            // after every tick
//   view.dispose();
// Online: people are drawn at x + (ox || 0), z + (oz || 0), the ball at its own ox, oy, oz, and an act is picked up wherever its clock (t) is.
// Also: view.screen(slot, out, up) where a head is on the screen (0..1, z < 0: behind), view.look('play' | 'line' | null) a camera held,
// view.replaying / view.skipReplay(), view.stats (draws' worth, the longest warm-up step), view.camera = false to leave the camera alone.
import * as THREE from 'three';
import { PITCH } from './sim.js';
import { cardOf } from './data.js';
import { Warm } from './warm.js';
import { Kit, fetchLod } from './kit.js';
import { Body, clamp, sm, ramp, wrap, forget } from './anim.js';

const { W, L, GW, GH, R } = PITCH, { sin, cos, abs, min, max, hypot, atan2, PI, exp, tan, sqrt } = Math, FY = 0.02;      // (FY: how high the floor's drawn: everybody's feet are on it)
const BALL = 1.16;      // (drawn a touch bigger than it is: it has to be seen across the pitch on a phone)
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
// a floodlit shadow: a soft patch under them, four faint ones going off from it (a light in each corner). 64 pixels
function shadowTex() {
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); g.clearRect(0, 0, 64, 64);
  for (let i = 0; i < 4; i++) { g.save(); g.translate(32, 32); g.rotate(PI / 4 + i * PI / 2); const l = g.createLinearGradient(0, 0, 30, 0); l.addColorStop(0, 'rgba(0,0,0,0.3)'); l.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = l; g.beginPath(); g.ellipse(14, 0, 16, 4.6, 0, 0, 7); g.fill(); g.restore(); }
  const r = g.createRadialGradient(32, 32, 0, 32, 32, 15); r.addColorStop(0, 'rgba(0,0,0,0.62)'); r.addColorStop(0.55, 'rgba(0,0,0,0.36)'); r.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
const chevron = () => { const s = new THREE.Shape(); s.moveTo(-0.17, 0.16); s.lineTo(0, -0.04); s.lineTo(0.17, 0.16); s.lineTo(0.17, 0.3); s.lineTo(0, 0.1); s.lineTo(-0.17, 0.3); return new THREE.ShapeGeometry(s); };
const whoIs = (p) => (p.p && p.p.char) || p.char || 'ronnie';      // (which of the squad an avatar is)
const TR = 18;      // (the streak's points)

export function makeView({ scene, camera, renderer, people, crowd = [], place = null }) {
  const root = new THREE.Group(); root.name = 'fives'; scene.add(root); const mine = [];      // (mine: everything to let go of)
  const keep = (o) => { mine.push(o); return o; }, mesh = (g, m, o = 0) => { const x = new THREE.Mesh(keep(g), keep(m)); x.frustumCulled = false; x.renderOrder = o; root.add(x); return x; };
  const bodies = people.map((p, i) => (p ? new Body(p, i) : null)), fxWas = people.map(p => (p && p.c.fx ? p.c.fx.visible : null));
  for (const p of people) if (p) { if (p.c.fx) p.c.fx.visible = false; if (p.tag) p.tag.visible = false; p.noTag = true; p.c.active = false; }

  const seen = people.map(p => (p ? p.c.rag.group.visible : true)); let on = false, gone = false, warming = null; const show = (v) => { on = v; people.forEach((p, i) => { if (p) p.c.rag.group.visible = v && seen[i] !== false; }); }; show(false);

  // ---- bibs, and a lighter body each for across the pitch (js/fives/kit.js)
  const kit = new Kit(), dress = bodies.map(() => null), lods = people.map(p => (p ? fetchLod(whoIs(p)) : null)), NEAR = 6.2;
  const wear = (i, lod) => { const b = bodies[i]; if (!b || dress[i] || !b.ready || gone) return; dress[i] = kit.dress(b.r, lod, i > 4 ? 1 : 0, i % 5); };
  lods.forEach((l, i) => l && l.then(d => { lods[i] = d; if (on) wear(i, d); }));      // (not waited for by anything: whoever starts without theirs gets it when it comes)

  // ---- the ball, its streak, everybody's shadows, my ring, the arrow over whoever I'd pass to
  const ball = mesh(ballGeo(), new THREE.MeshLambertMaterial({ vertexColors: true })), B = { x: 0, y: R, z: 0, ex: 0, ey: 0, ez: 0, vx: 0, vy: 0, vz: 0, owner: -1, hold: 0, th: 0, dph: 0, first: true, px: 0, py: 0, pz: 0 };
  const shTex = keep(shadowTex()), shN = 24, shadows = new THREE.InstancedMesh(keep(new THREE.PlaneGeometry(1, 1)), keep(new THREE.MeshBasicMaterial({ map: shTex, transparent: true, depthWrite: false, fog: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })), shN); shadows.frustumCulled = false; shadows.renderOrder = 1; shadows.instanceMatrix.setUsage(THREE.DynamicDrawUsage); root.add(shadows);
  const ring = mesh(new THREE.RingGeometry(0.4, 0.5, 36), new THREE.MeshBasicMaterial({ color: 0xffe14a, transparent: true, opacity: 0.9, depthWrite: false, fog: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }), 2); ring.quaternion.copy(FLAT);
  const arrow = mesh(chevron(), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.95, depthTest: false, depthWrite: false, fog: false, side: THREE.DoubleSide }), 9);
  const tp = new Float32Array(TR * 2 * 3), tc = new Float32Array(TR * 2 * 4), th = new Float32Array(TR * 4), ti = []; for (let i = 0; i < TR - 1; i++) ti.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
  const tg = new THREE.BufferGeometry(); tg.setAttribute('position', new THREE.BufferAttribute(tp, 3).setUsage(THREE.DynamicDrawUsage)); tg.setAttribute('color', new THREE.BufferAttribute(tc, 4).setUsage(THREE.DynamicDrawUsage)); tg.setIndex(ti);
  const trail = mesh(tg, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false }), 3); trail.visible = false; let trailT = 0, trailN = 0, hot = false;

  // what everybody's posing looks at: one, reused
  const ctx = { play: false, owner: -1, bx: 0, by: R, bz: 0, bvy: 0, lookAt: -1, bodies, phase: '', goalBy: -1, scorer: -1, pt: 0, has: false }, V = { t: 0, me: -1, side: 0, match: null };
  const st = { warm: 0, warmWhat: '', ms: 0, frames: 0 };

  // ---------------------------------------------------------------------------------------- the ball, as it's drawn
  // On somebody's foot it's rolled on by it: pushed out as their foot comes through (their gait's own step), caught up with by the next.
  // Kicked, it waits the few hundredths the leg takes to get to it, then it's off and catches up with where the match has it
  function drawBall(dt, m) {
    const b = m.ball, bx = b.x + (b.ox || 0), by = b.y + (b.oy || 0), bz = b.z + (b.oz || 0), o = b.owner, P = o >= 0 ? bodies[o] : null, M = o >= 0 ? m.men[o] : null; let x = bx, y = by, z = bz;
    if (P && P.ready && !P.first) {
      if (M.keeper || M.act === 'hold') { const a = P.palm.L, c = P.palm.R; if (P.inHands) { x = (a.x + c.x) / 2; y = (a.y + c.y) / 2; z = (a.z + c.z) / 2; } }
      else if (M.act !== 'skill' && !(M.sig > 0 && M.sk === 'charge')) { const g = P.g, ph = g.ph - 0.5 + (1 - g.duty) * 0.3, u = ph - Math.floor(ph), v = P.sp, push = clamp(0.03 + v * 0.05, 0, 0.32) * ramp(v, 0.4, 1.4), d = (0.36 + 4 * u * (1 - u) * push) * P.kH + 0.05, s = sin(P.yaw), c = cos(P.yaw), sd = 0.07 * P.kH; x = P.x + s * d - c * sd; z = P.z + c * d + s * sd; y = R; }
      else if (M.sig > 0 && M.sk === 'charge' && P.palm) { x = (P.palm.L.x + P.palm.R.x) / 2; y = P.palm.R.y; z = (P.palm.L.z + P.palm.R.z) / 2; const s = sin(P.yaw), c = cos(P.yaw); x = P.palm.R.x + s * 0.02 + c * 0.05; z = P.palm.R.z + c * 0.02 - s * 0.05; }
    }
    if (B.first || hypot(x - B.x, z - B.z) > 9) { B.first = false; B.ex = B.ey = B.ez = 0; B.owner = o; } else if (o !== B.owner) { if (B.owner >= 0 && o < 0) { const w = m.men[B.owner]; if (w && (w.act === 'kick' || w.act === 'pass' || w.act === 'throw') && w.t < 0.05) B.hold = 0.05 - w.t; } B.ex = B.x - x; B.ey = B.y - y; B.ez = B.z - z; B.owner = o; B.fast = o < 0; }
    if (B.hold > 0) { B.hold -= dt; B.ex = B.x - x + (B.vx || 0) * dt * 0.4; B.ey = B.y - y; B.ez = B.z - z + (B.vz || 0) * dt * 0.4; } else { const k = exp(-dt * (o >= 0 ? 13 : 20)); B.ex *= k; B.ey *= k; B.ez *= k; }
    const nx = x + B.ex, ny = max(R, y + B.ey), nz = z + B.ez; if (dt > 1e-4) { B.vx = (nx - B.x) / dt; B.vy = (ny - B.y) / dt; B.vz = (nz - B.z) / dt; }
    const dx = nx - B.x, dz = nz - B.z, l = hypot(dx, dz); B.x = nx; B.y = ny; B.z = nz; ball.position.set(nx, ny + FY + R * (BALL - 1), nz);
    if (l > 1e-5 && l < 2 && !(M && M.keeper)) { _v.set(dz / l, 0, -dx / l); ball.quaternion.premultiply(_q.setFromAxisAngle(_v, l / R * (ny > R + 0.05 ? 0.4 : 1))).normalize(); }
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
  let shI = 0; const shade = (x, z, s, h = 0) => { if (shI >= shN) return; const k = s * (1 - 0.45 * clamp(h / 2.5, 0, 1)); _m.compose(_v.set(x, FY + 0.004 + shI * 0.0002, z), FLAT, _s.set(k, k, 1)); shadows.setMatrixAt(shI++, _m); };

  // ---------------------------------------------------------------------------------------- the cameras
  const cam = { p: new THREE.Vector3(), l: new THREE.Vector3(), fov: 53, first: true, out: 0, fx: 0, fz: 0, vx: 0, vz: 0, kind: '', t: 0, force: null, want: new THREE.Vector3(), wl: new THREE.Vector3(), wf: 50 }, fovWas = camera.fov;
  function playCam(dt, m) {
    const A = V.side ? 1 : -1, wide = ramp(camera.aspect, 0.8, 1.5), b = B, me = V.me >= 0 ? bodies[V.me] : null; let tx = b.x + clamp(b.vx, -14, 14) * 0.1, tz = b.z + clamp(b.vz, -14, 14) * 0.12, far = 0; if (me && !me.first) { far = hypot(me.x - b.x, me.z - b.z); tx += clamp(me.x - tx, -6, 6) * 0.36; tz += clamp(me.z - tz, -7, 7) * 0.2; }
    if (cam.first) { cam.fx = tx; cam.fz = tz; cam.vx = cam.vz = 0; cam.out = 0; } else { const K = 26, st_ = min(dt, 0.04); cam.vx += (K * (tx - cam.fx) - 2 * sqrt(K) * cam.vx) * st_; cam.vz += (K * (tz - cam.fz) - 2 * sqrt(K) * cam.vz) * st_; cam.fx += cam.vx * st_; cam.fz += cam.vz * st_; }
    cam.out += (clamp(far - 4, 0, 7) - cam.out) * (1 - exp(-dt * 1.8));      // (a long way from it: pulled back a bit, so both are in the picture)
    const back = 9.8 + 1.2 * wide + cam.out * 0.35, up = 9.3 - 2.2 * wide + cam.out * 0.5, z0 = cam.fz - A * back, z = clamp(z0, -L + 0.5, L - 0.5), over = abs(z0 - z);      // (up against the fence behind their own goal: over it, not through it)
    const x = clamp(cam.fx * 0.93, -W + 1, W - 1); cam.want.set(x, up + over * 0.4, z); cam.wl.set(x, 0.5, cam.fz + A * (1.9 + over * 0.25)); cam.wf = 53 - 9 * wide;      // (always square on to the pitch: up is up the pitch, and the lines stay straight)
  }
  function aimCam(dt, m) {
    const k = cam.force || (m.phase === 'pens' ? 'pens' : m.phase === 'full' ? 'line' : m.phase === 'goal' ? 'goal' : 'play'); if (k !== cam.kind) { cam.t = 0; cam.kind = k; } cam.t += dt; let cut = false, rate = 9;
    playCam(dt, m); if (k !== 'play') { const c = (SHOT[k] || SHOT.play)(dt, m); cut = c.cut; rate = c.rate; }
    if (cam.first || cut) { cam.p.copy(cam.want); cam.l.copy(cam.wl); cam.fov = cam.wf; cam.first = false; } else { const e = 1 - exp(-dt * rate); cam.p.lerp(cam.want, e); cam.l.lerp(cam.wl, e); cam.fov += (cam.wf - cam.fov) * e; }
    putCam();
  }
  const SH = { cut: false, rate: 9 }, shot = (cut, rate) => { SH.cut = cut; SH.rate = rate; return SH; };
  const SHOT = {
    play: () => shot(false, 9),
    // a goal: held on the ball going in, then round to whoever scored it
    goal: (dt, m) => { const s = m.scorer >= 0 ? bodies[m.scorer] : null, t = cam.t; if (t < 1.25 || !s) { const sz = B.z > 0 ? 1 : -1; cam.wl.set(B.x * 0.7, 0.8, sz * L); cam.want.set(cam.want.x, 5.6, sz * (L - 7.5)); return shot(false, 3.2); }
      const a = s.yaw + 0.5 + (t - 1.25) * 0.16, d = 3.9; cam.want.set(clamp(s.x + sin(a) * d, -W + 0.4, W - 0.4), 1.75, clamp(s.z + cos(a) * d, -L + 0.4, L - 0.4)); cam.wl.set(s.x, 1.05 * s.kH, s.z); cam.wf = 46; return shot(t < 1.25 + dt * 1.5, 5); },
    pens: (dt, m) => { const p = m.pen; if (!p) return shot(false, 6); const A = p.at ? 1 : -1, kp = (1 - p.at) * 5, tk = bodies[p.tk]; if (V.me === kp) { cam.want.set(0.25, 2.9, A * (L - 0.25)); cam.wl.set(0, 0.7, A * (L - 6)); cam.wf = 62; } else { const z = A * (L - 6); cam.want.set(0.95 * -A, 2.15, z - A * 4.6); cam.wl.set(0, 0.95, A * L); cam.wf = 50; } return shot(cam.t <= dt * 1.5 || p.state === 'walk' && p.t <= dt * 1.5, 7); },
    // full time: the winners across the picture, the others behind them
    line: (dt, m) => { const s = m.won === 1 ? -1 : 1, z = s * 3.2, d = (camera.aspect < 0.8 ? 12.4 : 8.2) - min(1.2, cam.t * 0.12); cam.want.set(sin(cam.t * 0.12) * 1.2, 2.7, z + s * d); cam.wl.set(0, 1.15, z - s * 1); cam.wf = 44; return shot(cam.t <= dt * 1.5, 5); },
  };
  function putCam() {
    if (!api.camera) return; _m.lookAt(cam.p, cam.l, UP); _q.setFromRotationMatrix(_m); const pa = camera.parent; if (pa) { pa.updateWorldMatrix(true, false); _v.copy(cam.p); pa.worldToLocal(_v); camera.position.copy(_v); pa.getWorldQuaternion(_q2).invert(); camera.quaternion.copy(_q2).multiply(_q); } else { camera.position.copy(cam.p); camera.quaternion.copy(_q); }
    if (abs(camera.fov - cam.fov) > 0.01) { camera.fov = cam.fov; camera.updateProjectionMatrix(); } camera.updateMatrixWorld();
  }

  // ---------------------------------------------------------------------------------------- a frame
  function drawFrom(dt, m) {
    const b = m.ball; ctx.play = m.phase === 'play'; ctx.owner = b.owner; ctx.phase = m.phase; ctx.goalBy = m.goalBy === undefined ? -1 : m.goalBy; ctx.scorer = m.scorer === undefined ? -1 : m.scorer; ctx.pt = m.pt || 0; ctx.bvy = b.vy; ctx.bx = b.x + (b.ox || 0); ctx.by = b.y + (b.oy || 0); ctx.bz = b.z + (b.oz || 0); ctx.lookAt = m.phase === 'goal' && ctx.pt > 0.8 ? ctx.scorer : -1; shI = 0;
    for (let i = 0; i < bodies.length; i++) { const o = bodies[i], w = m.men[i]; if (!o || !w || !o.ready) continue; o.step(dt, w, ctx); hands(o, w, b.owner === i); shade(o.x, o.z, o.clip && !o.sat ? 1.5 : 1.25, o.jump); }
    drawBall(dt, m); shade(B.x, B.z, 0.42, B.y - R);
    shadows.count = shI; shadows.instanceMatrix.needsUpdate = true;
  }
  // where a keeper's (or a rugby man's) palms are, for the ball to go in
  function hands(o, w, has) { o.inHands = has && (w.keeper || w.act === 'hold'); if (!o.inHands && !(w.sig > 0 && w.sk === 'charge')) return; const s = sin(o.yaw), c = cos(o.yaw); for (const S of ['L', 'R']) { const p = o.palm[S], n = 'lArm' + S; o.r.parts[n] && o.r.grip(n, p); p.x += s * 0.05; p.z += c * 0.05; } }

  // ---------------------------------------------------------------------------------------- got ready, a piece at a time (warm.js)
  async function warm() {
    const Q = new Warm(renderer, scene, camera, () => gone), cx = { ...ctx, play: true, bodies, bz: -3 }; st.steps = Q.steps;
    // what's ours first: small, and the same for everybody
    const ours = Q.meshes(root); ring.visible = arrow.visible = false; await Q.shaders('', ours); await Q.pictures('', [shadows]); await Q.send(ours);
    // then the people, one at a time: measured, their moves gone through, their pictures and shaders, their body itself
    for (const b of bodies) { if (!b) continue; for (const t0 = performance.now(); !b.ready && !gone && performance.now() - t0 < 20000;) await Q.frame(); if (gone || !b.ready) continue; const id = whoIs(b.p);
      await Q.list('moves ' + id, b.prepare()); const l = await lods[b.slot]; await Q.do('bib ' + id, () => { wear(b.slot, l); kit.level(dress[b.slot], 1); }); const L = Q.meshes(b.r.group).filter(m => m.visible); await Q.pictures(id, L); await Q.shaders(id, L); await Q.list('body ' + id, b.rehearse(cx, cardOf(id).sig[1])); await Q.send(L); }
    st.warm = Math.round(Q.longest * 10) / 10; st.warmWhat = Q.what;
  }

  const api = {
    camera: true, stats: st, bodies, root, ball: B, cam,
    get replaying() { return false; }, skipReplay() {}, replay() { return false; },
    get ready() { return bodies.every(b => !b || b.ready); },
    update(dt, match, meSlot = -1) {
      if (!match) return; dt = clamp(dt || 0, 0, 0.1); if (!on) show(true); V.t += dt; V.match = match; V.me = meSlot; V.side = meSlot >= 0 ? (meSlot >= 5 ? 1 : 0) : 0; drawFrom(dt, match);
      const me = meSlot >= 0 ? bodies[meSlot] : null; ring.visible = !!me && me.ready && match.phase !== 'full' && !(match.men[meSlot].out > 0); if (ring.visible) { ring.position.set(me.x, FY + 0.012, me.z); }
      // (who a pass would go to: asked ten times a second)
      if (me && (V.askT = (V.askT || 0) - dt) <= 0) { V.askT = 0.1; const w = match.men[meSlot], i = w.in, ok = match.ball.owner === meSlot && match.phase === 'play' && match.mate, q = ok ? match.mate(w, i ? i.mx : 0, i ? i.mz : 0) : null; V.to = q ? q.slot : -1; } const T = me && V.to >= 0 ? bodies[V.to] : null; arrow.visible = !!T && match.phase === 'play' && match.ball.owner === meSlot;
      aimCam(dt, match); camera.getWorldPosition(_v3); for (let i = 0; i < bodies.length; i++) { const K = dress[i], b = bodies[i]; if (!K) { if (b && lods[i] && !lods[i].then) wear(i, lods[i]); continue; } const d = hypot(_v3.x - b.x, _v3.y - 1, _v3.z - b.z) * tan(camera.fov * PI / 360) / 0.5; kit.level(K, d < NEAR * (K.lv ? 0.94 : 1.06) ? 0 : 1); }
      if (arrow.visible) { arrow.position.set(T.x, T.r.height + 0.34 + 0.05 * sin(V.t * 7), T.z); camera.getWorldQuaternion(arrow.quaternion); }
    },
    events(list) { for (const e of list) { const b = e.slot >= 0 ? bodies[e.slot] : null; if (e.k === 'shot') hot = !!e.rocket || e.v > 27; else if (e.k === 'sig' && e.kind === 'flop' && b) b.flop = true; else if (e.k === 'barge' && b && bodies[e.on]) { const o = bodies[e.on]; b.bargeS = sin(atan2(o.x - b.x, o.z - b.z) - b.yaw) >= 0 ? 1 : -1; } } },
    look(kind) { cam.force = kind || null; cam.first = !kind; },
    screen(slot, out, up = 0.28) { const o = bodies[slot]; if (!o) return null; out.set(o.x, (o.sat ? 1.25 : o.r.height) + up, o.z).project(camera); out.x = out.x * 0.5 + 0.5; out.y = 0.5 - out.y * 0.5; return out; },
    warm() { return warming || (warming = warm().catch(e => console.warn('fives warm', e))); },
    dispose() {
      gone = true; show(true); people.forEach((p, i) => { if (p) p.c.rag.group.visible = seen[i]; });
      for (const b of bodies) if (b) b.dispose(); kit.dispose(); people.forEach((p, i) => { if (!p) return; if (p.c.fx && fxWas[i] !== null) p.c.fx.visible = fxWas[i]; p.noTag = false; }); if (camera.fov !== fovWas) { camera.fov = fovWas; camera.updateProjectionMatrix(); }
      scene.remove(root); shadows.dispose(); for (const o of mine) o.dispose(); mine.length = 0; root.clear(); forget();
    },
  };
  return api;
}
