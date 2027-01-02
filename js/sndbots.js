// SEARCH AND DESTROY and GUN GAME: HOW THE BOTS THINK AND MOVE (mixed into the game in snd.js; only the host runs it).
//   - A BODY WITH WEIGHT: everything below only ever says how fast a bot would like to be going (b.wx, b.wz). botBody gets
//     it there the way a person gets there, sets off, slows down for the end of its walk, keeps an arm's length from
//     everybody else, and slides along what it can't walk through. It turns on a spring, never in one go.
//   - A FIGHT: stood with its feet set for a second or two, sometimes down on one knee, then a few quick steps somewhere
//     else. Hurt, or its gun empty: behind something, down, reload, and back out. It shoots in bursts, longer close up; the
//     first of them are wide and walk on to you (the chance of a hit is worked out as it always was: botFire).
//   - WORKING AS A SIDE: the attackers go in two lots, one the long way round; the bomb goes in behind them. The defenders
//     split the two sites, each with a spot of its own that sees the way in, and go across when the other one's hit. One
//     of them defuses, the rest look outwards. What one sees, its side knows.
// Everything dear (rays for a spot to stand, paths) is done a few at a time, so a phone that's hosting never stops for it.
import * as THREE from 'three';
import { sfx } from './audio.js';
import { GUN, FREE_GUN, PICKS, effRange, blastKind, falloff } from './sndkit.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), r2 = (v) => Math.round(v * 100) / 100, rnd = (a, b) => a + Math.random() * (b - a);
const turn = (d) => { while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; return d; };
const yawTo = (x, z, b) => Math.atan2(-(x - b.x), -(z - b.z));
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3(), _q = new THREE.Vector3(), _h = new THREE.Vector3(), _ray = new THREE.Ray();
export const PACE = { RUN: 3.3, WALK: 2.35, EASY: 1.35, SHIFT: 2.1, UP: 8.5, DOWN: 11, APART: 0.8, LOW: 0.45 };      // (metres a second; getting up to speed and stopping, metres a second a second; how far apart people keep; how much lower a crouch is)
const EYE = 1.62;

export const BOTS = {
  botSpawn(id, at) {
    const f = this.F.get(id), list = this.roundMsg ? this.roundMsg.list : []; if (!f) return; const sp = at || (this.roundMsg && this.roundMsg.sp && this.roundMsg.sp[id]) || this.spawnFor(id, list, this.att) || [this.M.def[0], this.M.def[1], 0];
    const L = this.H ? this.load(id) : f.load || {}, gun = GUN[L.P] ? L.P : GUN[L.S] ? L.S : GUN[f.gun] ? f.gun : FREE_GUN, G = GUN[gun];
    const b = { id, x: sp[0], z: sp[1], yaw: sp[2] || 0, pitch: 0, path: [], alive: true, gun, mag: G.mag, reserve: G.reserve, reloadT: 0, nextShot: 0, target: null, seeT: 0, think: Math.random() * 0.3, skill: 0.7 + Math.random() * 0.3, actT: 0, fl: 0, lastHurt: null,
      vx: 0, vz: 0, wx: 0, wz: 0, yv: 0, ck: 0, low: false, side: Math.random() < 0.5 ? 1 : -1, st: '', stT: 0, mem: null, cov: null, post: null, postT: 0, goAt: 0, via: null, site: null, bn: 0, still: 0 };
    if (!this.bots) this.bots = new Map(); this.bots.set(id, b); f.gun = gun; f.cr = false;
  },
  // (how far one looks for somebody to shoot)
  botSight(G) { return Math.min(32, effRange(G) * 1.1) * this.botLvl().range; },
  // (GUN GAME: one with the bat runs at whoever it's after, js/gungame.js. True if it's moved)
  botCharge() { return false; },
  // where a bot's eyes are (lower, down on one knee), here or as a guest's been told
  botHead(f, out) { const b = this.host && this.bots ? this.bots.get(f.id) : null, p = b || this.botPose.get(f.id); return p ? out.set(p.x, this.floor(p.x, p.z) + EYE - PACE.LOW * (p.ck || 0), p.z) : null; },

  // ------------------------------------------------------------------ a body: speed, turning, room for each other
  botTurn(b, want, dt, w = 7) { const d = turn(want - b.yaw), st = Math.min(dt, 0.05); b.yv = clamp(b.yv + (w * w * d - 2 * w * b.yv) * st, -7, 7); b.yaw += b.yv * st; return d; },
  botBody(b, f, dt, nav) {
    let wx = b.wx, wz = b.wz, px = 0, pz = 0; const want = Math.hypot(wx, wz);
    // (an arm's length from everybody: eased off anybody nearer, and round whoever's in the way, each to their own right)
    for (const [id] of this.F) { if (id === b.id) continue; const o = this.crowd.get(id); if (!o) continue; const dx = b.x - o[0], dz = b.z - o[1], d = Math.hypot(dx, dz); if (d > PACE.APART + 0.45) continue;
      if (d < 0.02) { const a = (b.side > 0 ? 1 : 2) + b.skill * 6; px += Math.cos(a) * 1.5; pz += Math.sin(a) * 1.5; continue; }
      const k = clamp((PACE.APART - d) / PACE.APART, 0, 1) * 4.2; px += dx / d * k; pz += dz / d * k;
      if (want > 0.3 && (dx * wx + dz * wz) < -0.5 * d * want) { const s = clamp((PACE.APART + 0.45 - d) / 0.6, 0, 1) * want * 0.7; px += -wz / want * s; pz += wx / want * s; } }
    const pl = Math.hypot(px, pz); if (pl > 2) { px *= 2 / pl; pz *= 2 / pl; } if (b.actT) px = pz = 0; else if (!want && pl < 0.35) px = pz = 0;
    wx += px; wz += pz; { const m = Math.hypot(wx, wz), top = Math.max(want, 1.3); if (m > top) { wx *= top / m; wz *= top / m; } }
    const dx = wx - b.vx, dz = wz - b.vz, d = Math.hypot(dx, dz), a = (Math.hypot(wx, wz) > Math.hypot(b.vx, b.vz) ? PACE.UP : PACE.DOWN) * dt; if (d <= a) { b.vx = wx; b.vz = wz; } else { b.vx += dx / d * a; b.vz += dz / d * a; }
    const was = nav.idx(b.x, b.z), out = was < 0 || !nav.free[was], ok = (x, z) => { const k = nav.idx(x, z); return out || (k >= 0 && !!nav.free[k]); }, nx = b.x + b.vx * dt, nz = b.z + b.vz * dt;
    if (ok(nx, nz)) { b.x = nx; b.z = nz; } else if (ok(nx, b.z)) { b.x = nx; b.vz *= 0.5; } else if (ok(b.x, nz)) { b.z = nz; b.vx *= 0.5; } else b.vx = b.vz = 0;
    // (getting nowhere: a fresh way there)
    if (want > 0.5 && Math.hypot(b.vx, b.vz) < want * 0.25) { if ((b.still += dt) > 0.6) { b.still = 0; b.path = []; b.side *= -1; if (b.st === 'step') b.stT = 0; } } else b.still = 0;
    const low = b.low && !b.actT && Math.hypot(b.wx, b.wz) < 0.3; if (low !== !!f.cr) f.cr = low; b.ck += ((low ? 1 : 0) - b.ck) * Math.min(1, dt * 7);
    b.wx = b.wz = 0;
  },
  // off along the map's paths to somewhere. True while it's still on its way
  botGo(b, G, dt, nav, x, z, pace = PACE.WALK, near = 0.25) {
    if (Math.hypot(x - b.x, z - b.z) < near) { b.path = []; return false; }
    if (!b.path.length || !b.goal || Math.hypot(b.goal[0] - x, b.goal[1] - z) > 1.2 || ((b.repath = (b.repath || 0) - dt) <= 0 && !nav.busy)) { b.repath = 2 + Math.random(); b.goal = [x, z]; const pa = nav.path(b.x, b.z, x, z); b.path = pa ? pa.map(v => ({ x: v.x, z: v.y })) : []; }
    while (b.path.length > 1 && Math.hypot(b.path[0].x - b.x, b.path[0].z - b.z) < 0.34) b.path.shift();
    if (!b.path.length) return false; const w = b.path[0], dx = w.x - b.x, dz = w.z - b.z, d = Math.hypot(dx, dz), last = b.path.length === 1; if (last && d < 0.12) { b.path = []; return false; }
    const sp = pace * G.move * (last ? clamp(d / 0.6, 0.25, 1) : 1); b.wx = dx / Math.max(d, 1e-3) * sp; b.wz = dz / Math.max(d, 1e-3) * sp;
    if (!b.target) { const n = d < 0.9 && b.path[1] ? b.path[1] : w; if (Math.hypot(n.x - b.x, n.z - b.z) > 0.25) this.botTurn(b, yawTo(n.x, n.z, b), dt, 6); b.pitch += -b.pitch * Math.min(1, dt * 5); } return true;
  },

  // ------------------------------------------------------------------ every frame
  botsUpdate(dt) {
    if (!this.bots || !this.bots.size) return; const nav = this.g.room.nav; if (!nav) return; const t = this.clock;
    if (this.round !== this.planRound) { this.planRound = this.round; this.botPlan(nav); }
    const live = this.phase === 'live' && !this.botsFrozen, C = this.crowd || (this.crowd = new Map()); C.clear();
    if (live) for (const [id, o] of this.F) if (o.alive && this.headOf(id, _h)) C.set(id, [_h.x, _h.z]);
    for (const [id, b] of this.bots) { const f = this.F.get(id); if (!f) continue; b.alive = f.alive; b.fl = 0; if (!b.alive || !live) { b.vx = b.vz = b.wx = b.wz = 0; if (!b.alive) f.cr = false; continue; }      // (botsFrozen: the tests hold them still)
      const G = GUN[b.gun] || GUN.monstor; if (b.reloadT && t >= b.reloadT) { const n = Math.min(G.mag - b.mag, b.reserve); b.mag += n; b.reserve -= n; b.reloadT = 0; }
      if ((b.think -= dt) <= 0) { b.think = 0.18 + Math.random() * 0.1; this.botLook(b, f, G); }
      const T = b.target ? this.F.get(b.target) : null, q = T && T.alive ? this.headOf(b.target, _q) : null; if (b.target && !q) { b.target = null; b.mem = null; b.st = ''; }
      if (q) this.botFight(b, f, G, T, q, dt, nav); else { if (b.mag < G.mag * 0.35) this.botReload(b, f, G); if (!this.botWary(b, f, G, dt, nav)) { b.low = false; this.botMove(b, f, G, dt, nav); } }
      this.botBody(b, f, dt, nav); C.set(id, [b.x, b.z]);
      f.up = !!(b.target || b.careful || b.low); b.fl = (b.actT ? 2 : 0) | (b.reloadT ? 4 : 0) | (t - (b.shotAt || -9) < 0.15 ? 1 : 0) | (f.cr ? 8 : 0) | (f.up ? 16 : 0);      // (8: down on one knee; 16: its gun's up, not carried)
    }
    // the bots' moves out to everyone else (10 a second)
    if (this.online && (this.H.botT -= dt) <= 0) { this.H.botT = 0.1; const out = []; for (const [id, b] of this.bots) out.push([id, r2(b.x), r2(b.z), r2(b.yaw), r2(b.pitch), b.fl]); this.net.send({ t: 'sdBots', b: out, ts: Math.round(performance.now()) }); }      // (ts: when, on our clock, for their playback: main.js smoothPose)
  },
  // someone to shoot: the closest enemy it can see, in front of it (or whoever's just shot it). What it sees, its side knows
  botLook(b, f, G) {
    const t = this.clock, head = _a.set(b.x, this.floor(b.x, b.z) + EYE - PACE.LOW * b.ck, b.z); let best = null, bd = this.botSight(G);
    for (const [oid, o] of this.F) { if (!o.alive || o.team === f.team || this.blind(oid) || !this.headOf(oid, _b)) continue; const d = head.distanceTo(_b); if (d > bd) continue;
      if (Math.abs(turn(yawTo(_b.x, _b.z, b) - b.yaw)) > 1.25 && b.lastHurt !== oid) continue; if (!this.canSee(head, _b)) continue; best = oid; bd = d; }
    if (best && this.headOf(best, _b)) { b.mem = { x: _b.x, z: _b.z, t, id: best }; (this.intel || (this.intel = {}))[f.team] = { x: _b.x, z: _b.z, t }; }
    if (best !== b.target) { if (best && !(b.mem && b.was === best && t - (b.lostT || -9) < 1.2)) b.seeT = t + (0.35 + Math.random() * 0.45) * this.botLvl().react / b.skill; if (!best) { b.lostT = t; b.was = b.target; } b.target = best; b.bn = 0; if (best && b.st !== 'cover') b.st = ''; }
  },
  botReload(b, f, G) { if (b.reloadT || b.reserve <= 0 || b.mag >= G.mag) return; const t = this.clock; b.reloadT = t + G.reload * (G.rtype === 'shell' ? (G.mag - b.mag) * 0.6 : 1); f.rlT = t; this.net.send({ t: 'sdAct', k: 'reload', on: 1, id: b.id }); },

  // ------------------------------------------------------------------ a fight
  botFight(b, f, G, T, q, dt, nav) {
    const t = this.clock, head = _a.set(b.x, this.floor(b.x, b.z) + EYE - PACE.LOW * b.ck, b.z), dist = head.distanceTo(q), dy = this.botTurn(b, yawTo(q.x, q.z, b), dt, 9);
    b.pitch += (Math.atan2(q.y - 0.3 - head.y, Math.max(0.1, Math.hypot(q.x - b.x, q.z - b.z))) - b.pitch) * Math.min(1, dt * 9); b.careful = false;
    if (b.mag <= 0) this.botReload(b, f, G);
    if (!this.botCharge(b, f, G, q, dist, dt, nav)) {
      // (empty or hurt, and somewhere near to get behind: go)
      if (!b.cov && (b.reloadT || f.hp < 55) && t > (b.covAt || 0) && dist > 3) { b.covAt = t + 5 + Math.random() * 3; const c = this.botCover(b, q, nav); if (c) { b.cov = { x: c[0], z: c[1], t: t + 3.5 }; b.st = 'cover'; } }
      // (the bomb's going in: with somebody still up to cover it, its carrier keeps going, shooting as it walks)
      const S = this.M && this.M[this.attSite], car = !this.gg && S && this.bomb.st === 'carried' && this.bomb.id === b.id && dist > 5 && f.hp > 45 && Math.hypot(S[0] - b.x, S[1] - b.z) > S[2] * 0.5 && [...this.bots.values()].some(o => o !== b && o.alive && (this.F.get(o.id) || {}).team === f.team);
      if (car && this.botGo(b, G, dt, nav, S[0], S[1], PACE.WALK * 0.85)) { b.st = 'step'; b.low = false; b.cov = null; }
      else if (b.cov && t < b.cov.t && this.botGo(b, G, dt, nav, b.cov.x, b.cov.z, PACE.RUN)) b.low = false;
      else { b.cov = null;
        if (!b.st || b.st === 'cover' || t > b.stT) { const was = b.st; b.st = was === 'set' ? 'step' : 'set'; if (b.st === 'set') { b.stT = t + rnd(1, 2.3); b.low = dist > 6 && Math.random() < 0.4 && this.canSee(_c.set(b.x, this.floor(b.x, b.z) + EYE - PACE.LOW, b.z), q); } else { b.stT = t + rnd(0.45, 0.95); b.low = false; if (Math.random() < 0.35) b.side *= -1; } }
        if (b.st === 'step' && dist > 2.2) { const a = b.yaw, fw = dist > 13 ? 0.6 : dist < 4.5 ? -0.5 : 0, sp = PACE.SHIFT * G.move; b.wx = (Math.cos(a) * b.side - Math.sin(a) * fw) * sp; b.wz = (-Math.sin(a) * b.side - Math.cos(a) * fw) * sp; const k = nav.idx(b.x + b.wx * 0.3, b.z + b.wz * 0.3); if (k < 0 || !nav.free[k]) { b.side *= -1; b.wx = b.wz = 0; b.st = 'set'; b.stT = t + rnd(0.7, 1.4); } } } }
    if (b.mag > 0 && t >= b.seeT && t >= b.nextShot && !b.reloadT && Math.abs(dy) < 0.25 && dist < Math.min(G.range + 4, effRange(G) * 1.15)) { if (this.mateIn(b, f, head, q)) { b.nextShot = t + 0.2; if (b.st === 'set') b.stT = 0; } else this.botFire(b, f, G, q, dist); }
  },
  // (one of its own in the way)
  mateIn(b, f, from, to) { const dx = to.x - from.x, dz = to.z - from.z, L = dx * dx + dz * dz; for (const [id, o] of this.F) { if (id === b.id || !o.alive || o.team !== f.team) continue; const p = this.crowd.get(id); if (!p) continue; const k = ((p[0] - from.x) * dx + (p[1] - from.z) * dz) / L; if (k > 0 && k < 1 && Math.hypot(from.x + dx * k - p[0], from.z + dz * k - p[1]) < 0.35) return true; } return false; },
  // the nearest place a few steps off that they can't see it, down on one knee
  botCover(b, q, nav) {
    let best = null, bs = 1e9; for (let i = 0; i < 12; i++) { const a = Math.random() * Math.PI * 2, r = rnd(1.2, 5.5), k = nav.idx(b.x + Math.cos(a) * r, b.z + Math.sin(a) * r); if (k < 0 || !nav.free[k]) continue; const c = nav.center(k), x = c.x, z = c.y, sc = Math.hypot(x - b.x, z - b.z) - Math.hypot(x - q.x, z - q.z) * 0.15; if (sc >= bs) continue;
      if ([...this.crowd].some(([id, p]) => id !== b.id && Math.hypot(p[0] - x, p[1] - z) < 0.9)) continue; if (!this.canSee(_c.set(x, this.floor(x, z) + EYE - PACE.LOW - 0.1, z), q)) { best = [x, z]; bs = sc; } } return best; },
  // just been in one, or just been shot: behind something till it's ready, its eye on where they were; then after them. True: it's busy
  botWary(b, f, G, dt, nav) {
    const t = this.clock, urgent = b.actT || (this.bomb && this.bomb.st === 'planted' && f.team !== this.att && !this.gg); b.careful = false;
    if (b.cov) { if (t < b.cov.t + (b.reloadT ? 1.5 : 0)) { if (this.botGo(b, G, dt, nav, b.cov.x, b.cov.z, PACE.RUN)) { b.low = false; return true; } b.low = true; if (b.mag < G.mag) this.botReload(b, f, G); if (b.mem) this.botTurn(b, yawTo(b.mem.x, b.mem.z, b), dt, 6); if (b.cov.in == null) b.cov.in = t; if (b.reloadT || t - b.cov.in < 0.9) return true; } b.cov = null; }
    if (b.lastHurt && t - (b.hurtT || -9) < 1.4 && this.headOf(b.lastHurt, _b)) { b.careful = true; b.low = false; this.botTurn(b, yawTo(_b.x, _b.z, b), dt, 9); if (!urgent) return true; }
    if (b.lastHurt && t - (b.hurtT || -9) > 3) b.lastHurt = null;
    const m = b.mem; if (!m || urgent || this.gg) return false; if (t - m.t > 7) { b.mem = null; return false; }
    if (t - m.t < 0.7 + b.skill * 1.2) { b.careful = true; this.botTurn(b, yawTo(m.x, m.z, b), dt, 6); return true; }      // (stood with its gun on the corner they went round)
    if (b.skill > 0.82 && !(this.bomb.st === 'carried' && this.bomb.id === b.id)) { b.careful = true; b.low = false; if (this.botGo(b, G, dt, nav, m.x, m.z, PACE.WALK * 0.8, 1)) return true; } b.mem = null; return false;
  },
  botFire(b, f, G, q, dist) {
    const t = this.clock, auto = G.modes[0] === 'auto' || G.modes[0] === 'burst'; b.mag--; b.shotAt = t; f.shotT = t;
    // (an automatic's fired in bursts, long ones close up, a couple of rounds a long way off, and a breath between)
    if (b.bn <= 0) { b.bn = b.b0 = dist < 6 ? 7 + Math.floor(Math.random() * 5) : dist < 14 ? 4 + Math.floor(Math.random() * 4) : 3 + Math.floor(Math.random() * 2); } b.bn--;
    b.nextShot = t + G.rate * (auto ? 1.05 : 1.6 + Math.random() * 0.6) + (G.cycle || 0) * 0.4 + (auto && b.bn <= 0 ? rnd(0.22, 0.5) : 0);
    const T = this.F.get(b.target), TB = this.bots.get(b.target), moving = T && T.id === this.me ? (this.g.player.flatMove && Math.hypot(this.g.player.flatMove.x, this.g.player.flatMove.z) > 0.2) : TB ? Math.hypot(TB.vx, TB.vz) > 0.6 : true;
    // (a rocket or a grenade: what it does is where it lands (sndblast.js), so no hit's counted here; it's aimed at them, or
    // lands a few metres off. Slow enough to see coming, and it kills: a bot lands fewer)
    // (on: how long it's been on them. The first second's wide, then it's on; its own feet moving, or a long burst, and it wanders)
    const bk = blastKind(G), on = clamp((t - b.seeT) / 1.2, 0, 1), steady = (0.66 + 0.5 * on) * (1 - 0.16 * clamp(Math.hypot(b.vx, b.vz) / 2, 0, 1)) * (auto ? 1 - 0.03 * Math.max(0, b.b0 - b.bn - 4) : 1) * (b.ck > 0.5 ? 1.05 : 1);
    let dmg = 0, z = -1; const pHit = clamp((0.82 - (dist / Math.min(G.range, effRange(G) * 1.2)) * 0.5 - G.spread * 3 * this.botLvl().spread - (moving ? 0.12 : 0)) * b.skill * this.botLvl().aim * (bk ? 0.65 : 1) * steady, 0.05, 0.85);
    for (let n = 0; n < G.pellets; n++) if (Math.random() < pHit) { const r = Math.random(), zz = r < 0.12 ? 1 : r < 0.32 ? 2 : 0; dmg += G.dmg * Math.max(0.25, falloff(G, dist)) * (zz === 1 ? G.hs : zz === 2 ? G.limb : 1); if (z < 0 || zz === 1) z = zz; }
    const from = new THREE.Vector3(b.x - Math.sin(b.yaw) * 0.45 + Math.cos(b.yaw) * 0.18, this.floor(b.x, b.z) + 1.35 - PACE.LOW * b.ck, b.z - Math.cos(b.yaw) * 0.45 - Math.sin(b.yaw) * 0.18);
    const aim = q.clone().add({ x: 0, y: z === 1 ? 0 : z === 2 ? -1.1 : -0.35, z: 0 }); if (!dmg && bk) { const a = Math.random() * Math.PI * 2, r = 2.8 + Math.random() * 2.6; aim.set(q.x + Math.cos(a) * r, 0, q.z + Math.sin(a) * r); aim.y = this.floor(aim.x, aim.z) + 0.1; }
    else if (!dmg) { const s = b.miss = Math.random() < 0.75 ? b.miss || b.side : -(b.miss || b.side), w = rnd(0.34, 0.6) + (1 - on) * rnd(0.1, 0.7), c = Math.cos(b.yaw) * s * w, n = -Math.sin(b.yaw) * s * w; aim.add({ x: c, y: rnd(-0.35, 0.45), z: n }); }      // (past one side of them, closer as it settles)
    if (dmg && !this.canSee(from, aim)) dmg = 0;      // (a wall in the way: it stops the shot)
    { const dd = aim.clone().sub(from), L = dd.length(), gi = this.glassOn(from, dd.divideScalar(L), L); if (gi >= 0) { dmg = 0; this.send('sdGlass', { i: gi }); } }      // (a window in the way: the glass takes it, and breaks)
    _ray.origin.copy(from); _ray.direction.copy(aim).sub(from).normalize(); const end = dmg || (bk && this.canSee(from, aim)) ? aim : from.clone().addScaledVector(_ray.direction, this.wallT(_ray, G.range)), fa = [r2(from.x), r2(from.y), r2(from.z)];
    if (G.proj) { const v = end.clone().sub(from), L = Math.max(0.1, v.length()), tt = L / G.proj.speed; v.divideScalar(tt); v.y += 0.5 * G.proj.grav * tt;      // (aimed so it arrives where it was going)
      this.net.send({ t: 'sdProj', id: b.id, a: fa, v: [r2(v.x), r2(v.y), r2(v.z)], g: G.i }); this.remoteProj(b.id, { a: [from.x, from.y, from.z], v: [v.x, v.y, v.z], g: G.i }); }
    else { this.net.send({ t: 'sdShot', id: b.id, a: fa, b: [r2(end.x), r2(end.y), r2(end.z)], g: G.i, n: Math.min(5, G.pellets) });
      this.remoteShot(b.id, { a: [from.x, from.y, from.z], b: [end.x, end.y, end.z], g: G.i, n: Math.min(5, G.pellets) }); }
    if (dmg > 0 && !bk) this.hostDamage(b.target, b.id, Math.round(dmg), z, from, G, false);
  },

  // ------------------------------------------------------------------ the plan
  // a new round: which site, who goes which way and when, who looks after what, and the ways in that want watching
  botPlan(nav) {
    const M = this.M, t = this.clock; this.attSite = Math.random() < 0.5 ? 'A' : 'B'; this.intel = {}; this.ways = {}; this.defuser = null; if (this.gg || !M || !M.A) return;
    const sp = M[this.attSpot()]; for (const L of ['A', 'B']) { const way = (a) => { const p = nav.path(a[0], a[1], M[L][0], M[L][1]); return p ? p.map(v => [v.x, v.y]) : []; }; this.ways[L] = { att: way(sp), def: way(M.def) }; }
    const o = this.attSite === 'A' ? 'B' : 'A'; let i = 0, j = 0; const at = [...this.bots.values()].filter(b => (this.F.get(b.id) || {}).team === this.att), n = at.length;
    for (const b of at) { const car = this.bomb.id === b.id; b.via = !car && n > 2 && i % 2 === 1 ? [M[o][0], M[o][1]] : null; b.goAt = car ? 2.2 + Math.random() : i * 0.5 + Math.random() * 0.5; i++; b.post = null; }
    for (const b of this.bots.values()) if (!at.includes(b)) { b.site = j++ % 2 ? 'B' : 'A'; b.goAt = Math.random() * 0.8; b.post = null; }
  },
  // A SPOT TO HOLD round a place: it sees it, something at its back or side, apart from everybody else's, and looking down the
  // way they'll come. A few tried each frame till there've been enough, then the best of them
  botPost(b, x, z, way, lo = 1.6, hi = 6.5) {
    const nav = this.g.room.nav, key = `${Math.round(x)},${Math.round(z)}`; if (b.post && b.post.key === key) return b.post.done ? b.post : null; const S = b.scan && b.scan.key === key ? b.scan : (b.scan = { key, n: 0, sc: -1e9, at: null });
    for (let i = 0; i < 2; i++) { S.n++; const a = Math.random() * Math.PI * 2, r = rnd(lo, hi), k = nav.idx(x + Math.cos(a) * r, z + Math.sin(a) * r); if (k < 0 || !nav.free[k]) continue; const c = nav.center(k), cx = c.x, cz = c.y; let sc = Math.random() * 0.5;
      const e = _a.set(cx, this.floor(cx, cz) + 1.5, cz); if (Math.abs(this.floor(cx, cz) - this.floor(x, z)) > 1 || !this.canSee(e, _b.set(x, this.floor(x, z) + 0.6, z))) continue;
      for (const [q, w] of [[1, 0.5], [-1, 0.5], [nav.nx, 0.5], [-nav.nx, 0.5]]) if (nav.free[k + q * 2] === 0) sc += w; for (const [, o] of this.bots) if (o !== b && o.post && Math.hypot(o.post.x - cx, o.post.z - cz) < 2) sc -= 2;
      let far = null, fd = 0; for (let n = way.length - 1, s = 0; n >= 0 && s < 5; n -= Math.max(1, way.length / 6 | 0), s++) { const p = way[n], d = Math.hypot(p[0] - cx, p[1] - cz); if (d > 2 && d > fd && this.canSee(e, _b.set(p[0], this.floor(p[0], p[1]) + 1.4, p[1]))) { fd = d; far = p; } } if (far) sc += Math.min(1.5, fd * 0.12);
      if (sc > S.sc) { S.sc = sc; S.at = [cx, cz, far]; } }
    if (S.n < 24) return null; b.scan = null; if (!S.at) { const k = nav.nearestFree(x, z), c = k >= 0 ? nav.center(k) : { x, y: z }; S.at = [c.x, c.y, null]; }
    const P = { key, x: S.at[0], z: S.at[1], done: true, low: Math.random() < 0.4, yaws: [] }; P.yaws.push(S.at[2] ? yawTo(S.at[2][0], S.at[2][1], P) : yawTo(x, z, P)); P.yaws.push(P.yaws[0] + rnd(0.5, 0.9) * (Math.random() < 0.5 ? -1 : 1)); return (b.post = P);
  },
  // stood at its spot: mostly watching the way in, a look to one side now and then, and a real pause at each
  botHold(b, P, G, dt, nav, pace) {
    if (this.botGo(b, G, dt, nav, P.x, P.z, pace)) { b.lookI = 0; b.lookAt = this.clock + 2; return true; }
    if (this.clock > (b.lookAt || 0)) { b.lookI = b.lookI ? 0 : 1; b.lookAt = this.clock + (b.lookI ? rnd(0.9, 1.6) : rnd(2.5, 5)); } this.botTurn(b, P.yaws[b.lookI ? 1 : 0], dt, 4.5); b.pitch += -b.pitch * Math.min(1, dt * 4); b.low = P.low; b.careful = true; return false;
  },
  // where a bot's going when it isn't fighting
  botMove(b, f, G, dt, nav) {
    const t = this.clock, att = f.team === this.att, B = this.bomb, carrier = B.st === 'carried' && B.id === b.id, M = this.M, since = t - (this.goAt ?? t), quiet = t - ((this.intel || {})[f.team] || { t: -99 }).t > 4;
    if (b.actT) {      // planting or defusing: stood still till it's done
      if (t >= b.actT) { b.actT = 0; f.acting = null; this.net.send({ t: 'sdAct', k: '', on: 0, id: b.id }); if (carrier) this.plantNow(b.id, new THREE.Vector3(b.x, 0, b.z));
        else if (!att && B.st === 'planted' && B.p && Math.hypot(b.x - B.p[0], b.z - B.p[1]) < 1.9) this.defuseNow(b.id); }
      return false; }
    const startAct = (k, T) => { b.actT = t + T; f.acting = k; f.actT = t; this.net.send({ t: 'sdAct', k, on: 1, id: b.id }); sfx(k === 'plant' ? 'sd_planting' : 'sd_defusing', new THREE.Vector3(b.x, 1, b.z), 0.8); }, SDT = this.constructor.T;
    if (since < b.goAt && B.st === 'carried' && !this.hurry) return false;      // (they don't all set off on the same foot)
    // a detour for a pick-up close by when it's hurt or low on ammo, or for a better gun lying on the floor
    if (b.pickGoal == null && (f.hp < 60 || b.reserve < G.mag) && (b.pickT = (b.pickT || 0) - dt) <= 0) { b.pickT = 2; const want = f.hp < 60 ? 'burger' : 'ammo'; let bi = -1, bd = 9;
      this.pk.forEach((p, k) => { if (p.on && p.k === want) { const d = Math.hypot(p.x - b.x, p.z - b.z); if (d < bd) { bd = d; bi = k; } } }); if (bi >= 0) b.pickGoal = bi; }
    if (b.pickGoal != null) { const p = this.pk[b.pickGoal]; if (!p || !p.on) b.pickGoal = null; else { if (Math.hypot(p.x - b.x, p.z - b.z) < SDT.PICK_R) { this.botTake(b, f, b.pickGoal); b.pickGoal = null; } else return this.botGo(b, G, dt, nav, p.x, p.z, PACE.WALK); } }
    if (!carrier && this.H && (b.gunT = (b.gunT || 0) - dt) <= 0) { b.gunT = 1.5; let bd = 7, best = null; for (const [, D] of this.H.drops) { const DG = GUN[D.g], d = Math.hypot(D.x - b.x, D.z - b.z); if (d < bd && DG && DG.cost > G.cost && (DG.slot === 'P' || !this.load(b.id).P)) { bd = d; best = D; } } b.gunGoal = best ? best.d : null; }
    if (b.gunGoal != null && this.H) { const D = this.H.drops.get(b.gunGoal); if (!D) b.gunGoal = null; else if (Math.hypot(D.x - b.x, D.z - b.z) < SDT.GRAB_R) { this.hostGrab(b.id, D.d); b.gunGoal = null; } else return this.botGo(b, G, dt, nav, D.x, D.z, PACE.WALK); }
    const S = M[this.attSite], W = this.ways || {}, pace = (x, z) => quiet && Math.hypot(x - b.x, z - b.z) > 7 ? PACE.RUN : PACE.WALK;
    const hold = (x, z, way) => { const P = this.botPost(b, x, z, way || []); return P ? this.botHold(b, P, G, dt, nav, pace(P.x, P.z)) : this.botGo(b, G, dt, nav, x, z, pace(x, z), 2.5); };
    if (att) {
      if (B.st === 'planted' && B.p) return hold(B.p[0], B.p[1], (W[B.s] || {}).def);      // (it's down: round it, looking the way they'll come)
      if (B.st === 'dropped' && B.p) { if (Math.hypot(b.x - B.p[0], b.z - B.p[1]) < SDT.BOMB_R) { this.hostBomb({ st: 'carried', id: b.id }); return false; } if (this.nearestTo(B.p, f.team) === b.id) return this.botGo(b, G, dt, nav, B.p[0], B.p[1], PACE.RUN); return hold(B.p[0], B.p[1], (W[this.attSite] || {}).def); }
      if (carrier) { if (Math.hypot(b.x - S[0], b.z - S[1]) < S[2] * 0.6) { startAct('plant', SDT.PLANT_T); return false; } return this.botGo(b, G, dt, nav, S[0], S[1], pace(S[0], S[1])); }
      if (b.via) { if (Math.hypot(b.via[0] - b.x, b.via[1] - b.z) < 3.2) b.via = null; else return this.botGo(b, G, dt, nav, b.via[0], b.via[1], pace(b.via[0], b.via[1])); }
      return hold(S[0], S[1], (W[this.attSite] || {}).def);
    }
    if (B.st === 'planted' && B.p) { if (t > (this.defT || 0)) { this.defT = t + 0.8; this.defuser = this.nearestTo(B.p, f.team); }      // (one on the bomb, the rest looking outwards: nobody spare, and it's whoever's left)
      if (this.defuser === b.id) { if (Math.hypot(b.x - B.p[0], b.z - B.p[1]) < SDT.BOMB_R * 0.7) { startAct('defuse', SDT.DEFUSE_T); return false; } return this.botGo(b, G, dt, nav, B.p[0], B.p[1], PACE.RUN); } return hold(B.p[0], B.p[1], (W[B.s] || {}).att); }
    // (somebody's seen them at the other one: every other one of its lot goes across)
    { const I = (this.intel || {})[f.team]; if (I && t - I.t < 3 && t > (b.swapT || 0)) for (const L of ['A', 'B']) if (L !== b.site && Math.hypot(I.x - M[L][0], I.z - M[L][1]) < 8) { b.swapT = t + 12; if (b.skill > 0.8) { b.site = L; b.post = null; b.scan = null; } } }
    if (b.post && t > b.postT) { b.postT = t + rnd(13, 24); if (b.held) { b.post = null; b.scan = null; } b.held = true; }
    const H = M[b.site || 'A']; return hold(H[0], H[1], (W[b.site || 'A'] || {}).att);
  },
  nearestTo(p, team) { let id = null, bd = 1e9; for (const b of this.bots.values()) { const f = this.F.get(b.id); if (!f || !f.alive || f.team !== team) continue; const d = Math.hypot(b.x - p[0], b.z - p[1]) - (b.actT ? 50 : 0); if (d < bd) { bd = d; id = b.id; } } return id; },
  botTake(b, f, i) { const p = this.pk[i], K = p && PICKS[p.k]; if (!K || !p.on) return; p.on = false; p.back = K.respawn ? this.clock + K.respawn : 0; this.stat(b.id).pk++;
    if (K.heal) f.hp = Math.min(150, f.hp + K.heal); if (p.k === 'ammo') b.reserve = GUN[b.gun].reserve;
    this.send('sdGot', { i, by: b.id, k: p.k, hp: Math.ceil(f.hp) }); },
};
