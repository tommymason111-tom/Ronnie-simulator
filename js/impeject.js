// IMPOSTER: THROWN OUT OF THE PUB. After the vote, everyone in the room watches the same film (it starts from the host's
// imRes, so it runs in step everywhere): the Oysterfleet's front doors at night, the doors burst open, the bouncer
// (Tommy's on the door; Ronnie if it's Tommy getting it) frog-marches them out and launches them across the car park,
// a real ragdoll tumble, their pint flying and smashing, the onlookers in the doorway, the doors SLAM, the sign swings.
// Then the verdict, typed out letter by letter on the pub's chalkboard under a neon sign, with how many imposters are
// left and a line from the landlord. Skipped or tied: the landlord comes out, looks up and down the street, shrugs.
// Phone/computer: the main view becomes the film's camera, letterboxed. VR: the film plays on a big screen in front of
// you (the headset's camera is never moved). Built while the vote result shows (2.6s before), drawn with the level's own
// materials (no new shader kinds; a VR screen renders with the same programs as the headset: see filmVR)
import * as THREE from 'three';
import { sfx } from './audio.js';
import { part, merge, vcLambert } from './geo.js';
import { pintGeo, pintMat } from './pint.js';
import { rr, txt } from './impgames.js';
import { FONT } from './textures.js';

export const FILM_T = 7.6, FILM_LIFT = 1.7;
// the front doors (pub.js: X(775), Z(385) to X(835), Z(425)): along the doorway (U), out to the car park (N)
const D0 = [4.2, -14.16], D1 = [5.64, -13.2], DL = Math.hypot(D1[0] - D0[0], D1[1] - D0[1]);
const U = new THREE.Vector3((D1[0] - D0[0]) / DL, 0, (D1[1] - D0[1]) / DL), N = new THREE.Vector3(U.z, 0, -U.x), MID = new THREE.Vector3((D0[0] + D1[0]) / 2, 0, (D0[1] + D1[1]) / 2);
const DP = 1.95, PW = 1.12;      // (the porch out the front, oysterExterior.js: its depth, half its width; its front doorway 1m wide)
const RY = Math.atan2(-(D1[1] - D0[1]), D1[0] - D0[0]), OUT_YAW = Math.atan2(N.x, N.z);
const at = (s, d, y = 0) => MID.clone().addScaledVector(U, s).addScaledVector(N, d).setY(y);      // (s across from the doorway's middle, d out from the door; the porch's front is at d = DP)
const ease = (k) => { k = Math.max(0, Math.min(1, k)); return k * k * (3 - 2 * k); };
const _q = new THREE.Quaternion(), _e = new THREE.Euler(), _v = new THREE.Vector3();

// what the landlord says (picked from the result, so every screen shows the same one)
const QUIPS = {
  imp: ['BARRED FOR LIFE. THEIR PHOTO\'S GOING BEHIND THE BAR.', 'GOOD RIDDANCE. AND THEY STILL OWE FOR THAT PINT.', 'THE KNIFE WAS IN THEIR SCAMPI BASKET THE WHOLE TIME.', 'TOMMY SAYS DON\'T COME BACK. NOT EVEN FOR QUIZ NIGHT.'],
  not: ['WRONG ONE. THEY ONLY CAME IN FOR A SCAMPI.', 'INNOCENT. STILL BARRED, MIND.', 'NICE ONE. YOU\'VE BINNED A REGULAR.', 'THEY WERE DOING THE GLASSES. NOW NOBODY IS.'],
  secret: ['NOBODY KNOWS IF THEY WERE... THE LANDLORD WON\'T SAY.', 'WERE THEY? WEREN\'T THEY? FINISH YOUR PINTS.'],
  skip: ['THE LANDLORD SHRUGS. ANOTHER ROUND, THEN.', 'NOBODY GOT THROWN OUT. THE IMPOSTER\'S STILL IN HERE...'],
  tie: ['IT\'S A TIE. THE LANDLORD SHRUGS AND WIPES A GLASS.', 'TOO CLOSE TO CALL. NOBODY\'S GOING ANYWHERE.'],
};

export class EjectFilm {
  // imp: the Imposter game; m: the host's imRes ({ ej, wasImp, tie, impsLeft, votes })
  constructor(imp, m, { reveal = true } = {}) {
    this.imp = imp; this.g = imp.g; this.m = m; this.t = -1; this.reveal = reveal;
    const p = m.ej && imp.players.get(m.ej); this.p = p || null; this.name = p ? p.name.toUpperCase() : '';
    const kind = !p ? (m.tie ? 'tie' : 'skip') : !reveal ? 'secret' : m.wasImp ? 'imp' : 'not', list = QUIPS[kind];
    this.kind = kind; this.quip = list[(this.name.length + (m.impsLeft || 0) + (m.votes ? m.votes.length : 0)) % list.length];
    this.lines = p ? [`${this.name} WAS THROWN OUT OF THE OYSTERFLEET.`, kind === 'secret' ? `${this.name} WAS EJECTED.` : `${this.name} WAS ${m.wasImp ? '' : 'NOT '}${(imp.nImpsNow || 1) > 1 ? 'AN' : 'THE'} IMPOSTER.`]
      : [kind === 'tie' ? 'IT\'S A TIE.' : 'THE VOTE WAS SKIPPED.', 'NOBODY GOT THROWN OUT...'];
    this.left = reveal ? `${m.impsLeft} IMPOSTER${m.impsLeft === 1 ? '' : 'S'} REMAIN${m.impsLeft === 1 ? 'S' : ''}` : '';
    // timings: [doors open, the throw (or the shrug), doors slam, the card]
    this.T = p ? { open: 0.8, throw: 2.3, slam: 3.65, card: 3.3 } : { open: 0.8, throw: 3.2, slam: 5.2, card: 2.1 };
    this.build();
  }
  // ---------------------------------------------------------------- the set and the cast (made now, shown at start())
  build() {
    const imp = this.imp, set = this.set = imp.filmSet || (imp.filmSet = makeSet(imp.grp)); set.grp.visible = false; set.pint.visible = false;
    const mk = (id, char, name) => { const av = imp.net.makeAvatar && imp.net.makeAvatar({ id, name, char }); if (!av) return null; av.noTag = true; if (av.emote) av.emote.never = true; av.impVis(false); return av; };      // (never: no emote props made for a body that's here for 8 seconds, emotes.js)
    // THE CAST IS THE BODIES ALREADY IN THE MATCH, borrowed for the film (from start() to stop()). Four new ones made at the
    // vote was the biggest jump in memory in the game, on phones already near their limit. New only for you (your own body
    // has no head) and for a bouncer nobody's playing
    this.lent = new Map(); const borrow = (pid) => { const np = pid !== imp.me && imp.net.players.get(pid), av = np && np.avatar;
      if (!av || !av.fresh || !av.c || !av.c.rag || !av.c.rag.mesh || av.film || [...this.lent.values()].includes(np)) return null; this.lent.set(av, np); return av; };
    const vChar = this.p ? this.p.char : null;
    this.victim = this.p ? borrow(this.p.id) || mk('film-victim', vChar || 'ronnie', this.p.name) : null;
    if (this.victim) { const np = imp.net.players.get(this.p.id), sz = np && np.pose; this.vSize = sz ? { s: sz.s || 1, st: sz.st || 0 } : { s: 1, st: 0 }; }
    // the onlookers: two of the others still in, gawping in the doorway
    this.look = [...imp.players.values()].filter(q => q.alive && !q.left && q.id !== (this.p && this.p.id)).slice(0, this.p ? 2 : 0).map((q, i) => borrow(q.id) || mk('film-look' + i, q.char || 'ronnie', q.name)).filter(Boolean);
    { const bc = vChar === 'tommy' ? 'ronnie' : 'tommy'; let b = null; for (const q of imp.players.values()) if (!b && !q.left && (q.char || 'ronnie') === bc && !(this.p && q.id === this.p.id)) b = borrow(q.id); this.bouncer = b || mk('film-bouncer', bc, 'TOMMY'); }
    this.cam = null; this.cam0 = new THREE.PerspectiveCamera(50, 16 / 9, 0.05, 120);
    // their programs built now, while the votes show (shaderwarm.js's way: renderer.compile on each), not mid-film
    const r = this.g.renderer, sc = this.g.scene, cast = this.actors().filter(av => !this.lent.has(av)); set.grp.visible = set.pint.visible = true; for (const av of cast) av.impVis(true);
    const vr = r.xr.isPresenting, xr = r.xr.enabled, prev = r.getRenderTarget();      // (in VR they're only ever drawn into the screen's target: built for that)
    try { if (vr) { r.xr.enabled = false; r.setRenderTarget(this.target()); } for (const o of [set.grp, set.pint, ...cast.map(av => av.c.rag.group)]) if (o) r.compile(o, vr ? this.cam0 : this.g.camera, sc); } catch (e) { console.warn('eject film warm', e); }
    finally { if (vr) { r.setRenderTarget(prev); r.xr.enabled = xr; } set.grp.visible = set.pint.visible = false; for (const av of cast) av.impVis(false); }
  }
  start() {
    const g = this.g; this.t = 0; this.set.grp.visible = true; this.shake = 0; this.typed = 0;
    for (const [av, np] of this.lent) if (np.avatar !== av) this.lose(av); else { av.fresh(); av.film = this; av.noTag = true; av.first = true; if (av.emote.active) av.emote.stop(); }      // (theirs again at stop())
    for (const av of this.actors()) av.impVis(true);
    this.set.doors(0); this.set.pint.visible = !!this.victim; this.pintV = null; this.pintDone = false;
    if (g.weather && g.weather.hold) g.weather.hold(0.84);      // (closing time: always night out the front)
    this.vr = g.renderer.xr.isPresenting;
    if (this.vr) { this.ui = null; this.imp.panel.show({ draw: (c) => this.drawVR(c) }, { canClose: false }); }
    else { this.imp.panel.close(true); this.ui = makeOverlay(); this.cam = this.cam0; }
    document.body.classList.add('imp-film'); g.player.menuLock = true;
    { const r = g.renderer; this.expo0 = r.toneMappingExposure; r.toneMappingExposure = this.expo0 * FILM_LIFT; }      // (the car park at night is too dark to see the body: a stop and a bit more light, no new shader)
    sfx('rumble', null, 0.5);
  }
  // someone in it left the room (or changed character) and their body went with them
  lose(av) { this.lent.delete(av); if (av === this.bouncer) this.bouncer = null; if (av === this.victim) this.victim = null; this.look = this.look.filter(a => a !== av); }
  actors() { return [this.bouncer, this.victim, ...this.look].filter(Boolean); }
  // every frame (imposter.js update)
  update(dt) {
    if (this.t < 0) return; for (const [av, np] of [...this.lent]) if (np.avatar !== av) { const v = av === this.victim; this.lose(av); if (v) return this.stop(); }
    const T = this.T, t = (this.t += dt), g = this.g, sc = g.scene;
    if (sc.fog) { sc.fog.near = 40; sc.fog.far = 90; }      // (Imposter's close fog is for the game, not the film)
    // the doors: shut, then BURST open (just before the throw), then SLAM
    const dOpen = t < T.open ? 0 : t < T.slam ? Math.min(1, (t - T.open) / 0.18) * (1 + 0.12 * Math.sin((t - T.open) * 22) * Math.exp(-(t - T.open) * 5)) : Math.max(0, 1 - (t - T.slam) / 0.16);
    this.set.doors(dOpen);
    if (!this.cue) this.cue = {}; const once = (k, f) => { if (t >= k[0] && !this.cue[k[1]]) { this.cue[k[1]] = 1; f(); } };
    once([T.open, 'open'], () => { sfx('slam', null, 0.9); this.shake = 0.06; sfx('crowd_ooh', null, 0.5); });
    once([T.slam, 'slam'], () => { sfx('slam', null, 1); this.shake = 0.1; this.set.swing = 1; });
    this.set.update(dt);
    const yb = this.victim ? this.stageThrow(t, dt) : this.stageShrug(t, dt);
    for (const [i, av] of this.look.entries()) { const gasp = t > T.throw; this.drive(av, at(i ? 0.72 : -0.72, DP - 0.45), OUT_YAW + (i ? -0.3 : 0.3), dt, (P, R, F) => gasp ? [P(0.1 * R, 0.12, 1.55), P(-0.1 * R, 0.12, 1.55)] : [P(0.22, 0.05, 0.85), P(-0.22, 0.05, 0.85)]); }
    this.camera(t, dt, yb);
    if (this.ui) this.ui.draw((c, W, H) => this.drawCard(c, 0, 0, W, H, t), t, T);
    if (t >= FILM_T) this.stop();
  }
  // a character stood at pos facing yaw, its hands where hands(P, side, fwd) says (P: a spot relative to them)
  drive(av, pos, yaw, dt, hands, size) {
    const hy = (av.c.rag.height || 1.7) * 0.93, fw = new THREE.Vector3(Math.sin(yaw), 0, Math.cos(yaw)), rt = new THREE.Vector3(-fw.z, 0, fw.x);
    const P = (side, fwd, y) => pos.clone().addScaledVector(rt, -side).addScaledVector(fw, fwd).setY(y * hy / 1.58);
    const [rh, lh] = hands(P, 1, fw); _q.setFromEuler(_e.set(0, yaw - Math.PI, 0));
    av.update(dt, av.filmPose = { h: [pos.x, hy, pos.z], q: [_q.x, _q.y, _q.z, _q.w], rh: rh.toArray(), l: lh.toArray(), s: size ? size.s : 1, st: size ? size.st : 0, flat: false });
  }
  // the throw: marched out, launched, tumbling over the car park; the bouncer dusts his hands off and goes back in
  stageThrow(t, dt) {
    const T = this.T, V = this.victim, B = this.bouncer, s = 0;
    const k = ease(t / T.throw), d = -1.5 + k * (DP + 1.75), vPos = at(s, d), wob = Math.sin(t * 13);
    if (t < T.throw) {
      this.drive(V, vPos, OUT_YAW + wob * 0.12, dt, (P) => [P(0.32 + 0.1 * wob, 0.3, 1.35 + 0.25 * Math.sin(t * 17)), P(-0.34, 0.25 + 0.1 * Math.sin(t * 15), 1.2 + 0.3 * Math.sin(t * 11 + 1))], this.vSize);      // (arms going everywhere)
      const hold = vPos.clone().addScaledVector(N, 0.0);      // (hands on their collar and their arm)
      if (B) this.drive(B, at(s + 0.06, d - 0.55), OUT_YAW, dt, (P) => [hold.clone().addScaledVector(U, -0.16).setY(1.32), hold.clone().addScaledVector(U, 0.18).setY(1.25)]);
      const hp = this.handOf(V); if (hp) this.set.pint.position.copy(hp).add({ x: 0, y: -0.06, z: 0 });
      return vPos;
    }
    if (!this.cue.throw) { this.cue.throw = 1; sfx('whoosh', null, 1); sfx('eject', null, 0.7); this.shake = 0.16;
      V.knock(N.clone().addScaledVector(U, 0.18), 6.5); this.pintV = N.clone().multiplyScalar(4.2).addScaledVector(U, -0.8).setY(3.4); this.pintSpin = new THREE.Vector3(9, 3, 6); }
    V.down = Math.max(V.down, 1); V.update(dt, V.filmPose);      // (stays down: no getting up from that)
    if (!this.cue.land && t > T.throw + 0.55) { this.cue.land = 1; sfx('body_fall', this.pelvis(), 1); this.shake = Math.max(this.shake, 0.09); }
    // the pint: off on its own arc, spinning, and in pieces when it lands
    const pt = this.set.pint; if (this.pintV && !this.pintDone) { this.pintV.y -= 9.8 * dt; pt.position.addScaledVector(this.pintV, dt); pt.rotation.x += this.pintSpin.x * dt; pt.rotation.z += this.pintSpin.z * dt;
      if (pt.position.y < 0.1) { this.pintDone = true; pt.visible = false; sfx('shatter', pt.position, 1); this.imp.burst(pt.position.clone().setY(0.12), [0xd9e8ef, 0x2a1208, 0xf3e3c3, 0xffffff], 26, 1.8); } }
    // the bouncer: shoves, dusts his hands, goes back in
    if (B) { const u = t - T.throw, back = ease((u - 0.8) / 0.5);
      const bp = at(s + 0.06, DP - 0.3 + (u < 0.25 ? u * 1.2 : 0.3) * (1 - back) - back * 1.3);
      this.drive(B, bp, OUT_YAW + Math.PI * ease((u - 0.65) / 0.35), dt, u < 0.5 ? (P) => [P(0.2, 0.75, 1.3), P(-0.2, 0.75, 1.3)] : (P) => { const c = Math.sin(u * 30) * 0.06; return [P(0.05 + c, 0.35, 1.1), P(-0.05 + c, 0.35, 1.12)]; }); }
    return this.pelvis();
  }
  // nobody's going: the landlord comes out, looks up and down the street, shrugs, goes back in
  stageShrug(t, dt) {
    const T = this.T, B = this.bouncer; if (!B) return at(0, DP + 0.5);
    const out = ease((t - T.open) / 1.0), back = ease((t - T.throw - 1.1) / 0.7), d = -1.2 + out * (DP + 1.6) - back * 1.9, pos = at(0, d);
    const look = t < T.open + 1 ? 0 : t < T.open + 1.6 ? -0.9 : t < T.throw ? 0.9 : 0, turn = back > 0.05 ? Math.PI * ease(back * 2) : 0;
    const shrug = t > T.throw && t < T.throw + 1.1 ? ease((t - T.throw) / 0.25) : 0;
    if (!this.cue.shrug && shrug > 0) { this.cue.shrug = 1; sfx('aww', null, 0.6); }
    this.yawB = (this.yawB ?? OUT_YAW) + (OUT_YAW + look + turn - (this.yawB ?? OUT_YAW)) * Math.min(1, dt * 6);
    this.drive(B, pos, this.yawB, dt, (P) => shrug ? [P(0.5, 0.25, 1.1 + 0.12 * shrug), P(-0.5, 0.25, 1.1 + 0.12 * shrug)] : [P(0.24, 0.05, 0.86), P(-0.24, 0.05, 0.86)]);
    return pos.setY(1);
  }
  handOf(av) { const r = av && av.c && av.c.rag; if (!r || !r.parts || !r.parts.lArmR) return null; return r.pos('lArmR', new THREE.Vector3()).lerp(av.hT && av.hT.R ? av.hT.R : r.pos('lArmR', _v), 0.7); }
  pelvis() { const r = this.victim && this.victim.c && this.victim.c.rag, b = r && r.parts && r.parts.pelvis; return b ? new THREE.Vector3(b.body.position.x, b.body.position.y, b.body.position.z) : at(0, DP + 3, 0.3); }
  // the film's camera: a slow push on the doors, then onto them as they fly (with a shake), then the long look back
  camera(t, dt, focus) {
    const T = this.T, c = this.cam0, a = this.vr ? 16 / 9 : (this.g.camera.aspect || 1.6);
    if (c.aspect !== a) { c.aspect = a; const v = 52; c.fov = a >= 1 ? v : Math.min(80, 2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(v * 0.55)) / a) * 180 / Math.PI); c.updateProjectionMatrix(); }
    const door = at(0, DP, 1.25); let pos, look;
    if (t < T.throw) { const k = ease(t / T.throw); pos = MID.clone().addScaledVector(N, 8.6 - 2.4 * k).addScaledVector(U, 0.5 - 0.3 * k).setY(2.6 - 0.6 * k); look = door; }
    else if (this.victim && t < T.slam + 0.4) { const k = ease((t - T.throw) / 0.8); pos = MID.clone().addScaledVector(N, 7.4 + 0.4 * k).addScaledVector(U, 0.3 - 2.0 * k).setY(2.6 + 0.5 * k); look = door.clone().lerp(focus.clone().setY(0.6), Math.min(1, (t - T.throw) * 2.5)); }
    else { const k = ease((t - T.slam) / 3.5), f = this.victim ? (this.rest || (this.rest = focus.clone())) : door; const vw = this.victim ? (this.view || (this.view = this.pickView(f, door))) : null; pos = (this.victim ? f.clone().addScaledVector(N, vw[0]).addScaledVector(U, vw[1]) : MID.clone().addScaledVector(N, 6.4).addScaledVector(U, 0.4)).setY(this.victim ? vw[2] - 0.4 * k : 2.3 - 0.3 * k).addScaledVector(N, -0.4 * k);
      look = (this.victim ? f.clone().lerp(door, 0.45).setY(0.6) : door.clone().setY(0.9)); }
    this.shake *= Math.exp(-dt * 6); const s = this.shake;
    c.position.copy(pos).add({ x: Math.sin(t * 61) * s, y: Math.sin(t * 47 + 1) * s, z: Math.cos(t * 53) * s }); c.lookAt(look);
  }
  // where the long look back is filmed from: the first spot (the car park's cars are right there) where nothing of the
  // level's (a parked car, a wall) stands between the lens and the body
  pickView(f, door) {
    const bl = (this.g.room && this.g.room.blockers) || [], aim = f.clone().lerp(door, 0.45).setY(0.6);
    const hit = (x, y, z) => bl.some(b => (b.y1 ?? 2) + 0.15 > y && x > b.x0 - 0.25 && x < b.x1 + 0.25 && z > b.z0 - 0.25 && z < b.z1 + 0.25);
    const clear = (p) => { for (let i = 0; i <= 20; i++) { const k = i / 20; if (hit(p.x + (aim.x - p.x) * k, p.y + (aim.y - p.y) * k, p.z + (aim.z - p.z) * k)) return false; } return true; };
    for (const v of [[1.4, -2.3, 2.6], [0.4, 3.2, 2.4], [-1.2, 3.0, 2.2], [1.0, 4.5, 2.8], [-0.5, -3.4, 2.4], [-2.0, 0.5, 2.3], [0.5, 0, 5.0]]) {
      const p = f.clone().addScaledVector(N, v[0]).addScaledVector(U, v[1]).setY(v[2]); if (clear(p) && clear(p.addScaledVector(N, -0.4).setY(v[2] - 0.4))) return v; }
    return [0.5, 0, 5.0];
  }
  // ---------------------------------------------------------------- the verdict: the pub's chalkboard under a neon sign
  drawCard(g, x0, y0, W, H, t) {
    const T = this.T, k = Math.max(0, Math.min(1, (t - T.card + 0.4) / 0.4)); if (k <= 0) return;
    g.save(); g.translate(x0, y0 + (1 - ease(k)) * H * 0.4); g.globalAlpha = ease(k);
    // the board: a wooden frame, smudged chalk on black-green
    const wood = g.createLinearGradient(0, 0, 0, H); wood.addColorStop(0, '#7a4a24'); wood.addColorStop(1, '#4a2a12'); g.fillStyle = wood; rr(g, 0, 0, W, H, 16); g.fill();
    g.fillStyle = '#17241d'; rr(g, 12, 12, W - 24, H - 24, 8); g.fill();
    g.fillStyle = 'rgba(255,255,255,0.045)'; for (let i = 0; i < 9; i++) { g.beginPath(); g.ellipse(40 + (i * 97) % (W - 80), 40 + (i * 53) % (H - 80), 70, 18, i, 0, 7); g.fill(); }
    g.fillStyle = '#c9a24a'; for (const [nx, ny] of [[22, 22], [W - 22, 22], [22, H - 22], [W - 22, H - 22]]) { g.beginPath(); g.arc(nx, ny, 4, 0, 7); g.fill(); }
    // the neon: THE OYSTERFLEET, with a flicker
    const fl = Math.sin(t * 37) > 0.93 || (t > T.card + 0.3 && t < T.card + 0.42) ? 0.35 : 1, neon = this.kind === 'imp' ? '#ff3b6b' : this.kind === 'not' ? '#3bd8ff' : '#ffcf3b';
    g.shadowColor = neon; g.shadowBlur = 18 * fl; g.globalAlpha = ease(k) * fl; txt(g, '\uE02D THE OYSTERFLEET \uE02D', W / 2, 38, 26, neon, 'center', W - 80); g.shadowBlur = 0; g.globalAlpha = ease(k);
    // the words, chalked up a letter at a time
    const cps = 30, on = (t - T.card) * cps; let used = 0; const typed = (s) => { const n = Math.max(0, Math.min(s.length, Math.floor(on - used))); used += s.length + 6; return s.slice(0, n); };
    const big = this.kind === 'imp' ? '#ff5a5a' : this.kind === 'not' ? '#7fd8ff' : '#ffffff';
    const l1 = typed(this.lines[0]), l2 = typed(this.lines[1]), l3 = typed(this.left), l4 = typed(this.quip), mw = this.left ? W - 150 : W - 50;
    txt(g, l1, 28, 84, 20, '#f4f1e6', 'left', mw); txt(g, l2, 28, 120, 25, big, 'left', mw);
    if (this.left) txt(g, l3, 28, 156, 18, '#ffd400', 'left', mw);
    g.font = `italic 700 15px ${FONT}`; g.fillStyle = '#d8d2bf'; g.textAlign = 'left'; g.textBaseline = 'middle';
    if (l4) { const ws = ('“' + l4 + (l4.length === this.quip.length ? '”' : '')).split(' '), rows = ['']; for (const w of ws) { const tr = rows[rows.length - 1] ? rows[rows.length - 1] + ' ' + w : w; if (g.measureText(tr).width > W - 60 && rows[rows.length - 1]) rows.push(w); else rows[rows.length - 1] = tr; }      // (the landlord's line: two lines at most)
      rows.slice(0, 2).forEach((r, i) => g.fillText(r, 28, H - 52 + i * 19 + (rows.length < 2 ? 10 : 0))); }
    if (on < used && Math.floor(t * 3) % 2 === 0) { g.fillStyle = '#f4f1e6'; g.fillRect(W - 40, H - 46, 10, 20); }      // (the chalk's still going)
    this.typedNow = l1.length + l2.length + l3.length + l4.length;
    // the beer mat: imposters left, stamped down when the count's chalked up
    if (this.left && l3.length === this.left.length) { const mk = Math.min(1, (t - (this.mat || (this.mat = t))) / 0.18), r = 50 * (1.6 - 0.6 * mk);
      if (!this.matSnd) { this.matSnd = 1; sfx('stamp', null, 0.7); }
      g.save(); g.translate(W - 72, 118); g.rotate(-0.18); g.globalAlpha = ease(k) * mk; g.fillStyle = '#f3e3c3'; g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill(); g.lineWidth = 5; g.strokeStyle = '#b3261e'; g.beginPath(); g.arc(0, 0, r - 6, 0, 7); g.stroke();
      g.scale(r / 50, r / 50); txt(g, 'IMPOSTERS', 0, -22, 11, '#b3261e', 'center', 80); txt(g, String(this.m.impsLeft), 0, 4, 34, '#2a1a0a', 'center', 60); txt(g, 'LEFT', 0, 30, 11, '#b3261e', 'center', 80); g.restore(); }
    g.restore();
    if ((this.typedNow || 0) > (this.typedSnd || 0) + 2) { this.typedSnd = this.typedNow; sfx('tick', null, 0.15); }
  }
  // VR: the panel (made bigger and further away for the film) shows the film and the card under it
  drawVR(g) {
    const P = this.imp.panel, S = 512; if (P.placed && !this.vrPlaced) { this.vrPlaced = true; const h = this.g.player.head; P.mesh.position.sub(h).multiplyScalar(1.25 / 0.62).add(h); P.mesh.scale.setScalar(1.7); }
    g.fillStyle = '#000'; rr(g, 4, 4, S - 8, S - 8, 24); g.fill();
    const fw = 496, fh = 279, fy = 14; this.filmVR(); if (this.fcv) { g.save(); g.translate(8, fy + fh); g.scale(1, -1); g.drawImage(this.fcv, 0, 0, fw, fh); g.restore(); }      // (the GPU's picture is upside down)
    if (this.t >= 0) this.drawCard(g, 8, fy + fh + 6, fw, S - fy - fh - 14, this.t);
  }
  // the film's picture for VR: drawn from the film's camera into a small target (marked as an XR target with the
  // screen's colour space, so it uses exactly the programs already built for the headset: no new shaders) and copied out
  target() {
    if (!this.rt) { const W = 480, H = 270; this.rt = new THREE.WebGLRenderTarget(W, H); this.rt.texture.colorSpace = this.g.renderer.outputColorSpace; this.rt.texture.internalFormat = 'RGBA8'; this.rt.isXRRenderTarget = true;
      this.fcv = document.createElement('canvas'); this.fcv.width = W; this.fcv.height = H; this.fimg = this.fcv.getContext('2d').createImageData(W, H); }
    return this.rt;
  }
  filmVR() {
    const r = this.g.renderer, W = 480, H = 270; if ((this.fT = (this.fT || 0) + 1) % 3 !== 1 && this.fcv) return;      // (a picture every third frame is plenty)
    this.target();
    const xr = r.xr.enabled, prev = r.getRenderTarget();
    try { r.xr.enabled = false; r.setRenderTarget(this.rt); r.clear(); r.render(this.g.scene, this.cam0); r.readRenderTargetPixels(this.rt, 0, 0, W, H, this.fimg.data); }
    finally { r.setRenderTarget(prev); r.xr.enabled = xr; }
    this.fcv.getContext('2d').putImageData(this.fimg, 0, 0);
  }
  stop() {
    if (this.t === -2) return; this.t = -2; const g = this.g, imp = this.imp;
    for (const av of this.actors()) { const np = this.lent.get(av); try { if (!np) av.dispose(); else if (av.film === this) { av.film = null; if (np.avatar === av) av.fresh(); } } catch (e) { console.warn('eject film', e); } }
    if (this.lent.size) { this.lent.clear(); imp.syncPuppets(); for (const np of imp.net.players.values()) { const av = np.avatar; if (av && av.impHidden && !av.impOff && av.impVis) { av.impOff = true; av.impVis(false); } } }      // (back where they are in the pub; whoever went is hidden at once)
    this.set.grp.visible = false; this.set.swing = 0;
    if (g.weather && g.weather.hold) g.weather.hold(null);
    if (this.expo0 !== undefined) { g.renderer.toneMappingExposure = this.expo0; this.expo0 = undefined; }
    if (this.ui) this.ui.remove(); document.body.classList.remove('imp-film');
    if (this.vr || imp.panel.mesh.scale.x !== 1) { imp.panel.mesh.scale.setScalar(1); if (imp.panel.cur && imp.panel.cur.draw && this.vr) imp.panel.close(true); }
    if (this.rt) this.rt.dispose(); this.cam = null; g.player.menuLock = !!imp.panel.open;
    if (imp.film === this) imp.film = null; imp.setFog();
    const f = this.onEnd; this.onEnd = null; if (f) f();
  }
}

// the doors that open and slam (a pair of oak leaves hung on the outside of the frame), the sign that swings and the pint
function makeSet(parent) {
  const grp = new THREE.Group(); grp.position.copy(MID); grp.rotation.y = RY; parent.add(grp);      // (porch space: x across, z = -out)
  const OAK = 0x6a3d1c, OAK2 = 0x4e2a12, BR = 0xc9a24a, GL = 0x9fc3d6, lw = 0.46;
  const leaf = (dir) => { const B = (w, h, d, x, y, z, c) => part(new THREE.BoxGeometry(w, h, d), c, [dir * x, y, z]);
    const g = merge([B(lw, 0.2, 0.05, lw / 2, 0.12, 0, OAK2), B(lw, 0.6, 0.05, lw / 2, 0.52, 0, OAK), B(0.09, 2.2, 0.06, 0.045, 1.1, 0, OAK2), B(0.09, 2.2, 0.06, lw - 0.045, 1.1, 0, OAK2), B(lw, 0.1, 0.06, lw / 2, 0.86, 0, OAK2), B(lw, 0.1, 0.06, lw / 2, 2.15, 0, OAK2),
      B(lw - 0.18, 1.19, 0.02, lw / 2, 1.5, 0, GL), B(lw - 0.18, 0.03, 0.04, lw / 2, 1.55, 0, OAK2), B(0.1, 0.4, 0.012, lw - 0.16, 1.25, -0.035, BR), B(lw - 0.04, 0.17, 0.012, lw / 2, 0.11, -0.035, BR)]);
    const m = new THREE.Mesh(g, vcLambert), piv = new THREE.Group(); piv.add(m); return piv; };
  const L = leaf(1), R = leaf(-1); L.position.set(-0.47, 0, -DP - 0.04); R.position.set(0.47, 0, -DP - 0.04); grp.add(L, R);      // (hung on the front of the porch's doorway, opening out)
  // the hanging sign: a bracket off the porch's front corner post, the board swinging under it
  const sb = new THREE.Group(); sb.position.set(PW + 0.07, 2.42, -DP); sb.rotation.y = -Math.PI / 2; grp.add(sb);
  sb.add(new THREE.Mesh(merge([part(new THREE.BoxGeometry(0.05, 0.05, 1.0), 0x1a1a1a, [0, 0, -0.5]), part(new THREE.BoxGeometry(0.04, 0.5, 0.04), 0x1a1a1a, [0, -0.25, -0.05], [0.9, 0, 0])]), vcLambert));
  const board = new THREE.Group(); board.position.set(0, 0, -0.62); sb.add(board);
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = 200; const x = cv.getContext('2d');
  x.fillStyle = '#123a2a'; x.fillRect(0, 0, 256, 200); x.strokeStyle = '#c9a24a'; x.lineWidth = 8; x.strokeRect(8, 8, 240, 184);
  x.font = `italic 700 36px Georgia, serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#e8c45a'; x.fillText('The', 128, 50); x.font = `italic 700 40px Georgia, serif`; x.fillText('Oysterfleet', 128, 100);
  x.font = `700 18px ${FONT}`; x.fillText('FREE HOUSE · EST. 1790', 128, 156);
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
  const face = new THREE.Mesh(new THREE.PlaneGeometry(0.64, 0.5), new THREE.MeshBasicMaterial({ map: tex }));
  for (const sd of [1, -1]) { const f = face.clone(); f.rotation.y = sd * Math.PI / 2; f.position.set(sd * 0.026, -0.36, 0); board.add(f); }      // (both faces: to the street and to the porch)
  board.add(new THREE.Mesh(part(new THREE.BoxGeometry(0.05, 0.56, 0.7), 0x2a1a0a, [0, -0.36, 0]), vcLambert));
  for (const z of [-0.28, 0.28]) board.add(new THREE.Mesh(part(new THREE.CylinderGeometry(0.006, 0.006, 0.08, 4), 0x1a1a1a, [0, -0.04, z]), vcLambert));
  const pint = new THREE.Mesh(pintGeo(), pintMat()); pint.visible = false; parent.add(pint);
  const S = { grp, pint, swing: 0, st: 0,
    doors(k) { const a = Math.max(0, k) * 1.75; L.rotation.y = a; R.rotation.y = -a; },
    update(dt) { S.st += dt; S.swing *= Math.exp(-dt * 0.45); board.rotation.z = Math.sin(S.st * 4.2) * 0.5 * S.swing + Math.sin(S.st * 1.3) * 0.03; } };
  return S;
}

// the phone / computer screen: letterbox, a title, the card at the bottom; drawn into a canvas (the same card VR shows)
function makeOverlay() {
  const el = document.createElement('div'); el.id = 'imp-film';
  el.innerHTML = `<style>
#imp-film { position: fixed; inset: 0; z-index: 66; pointer-events: none; font-family: ${FONT}; }
#imp-film .bar { position: absolute; left: 0; right: 0; height: 11vh; background: #000; animation: ifbar .45s ease-out both; } #imp-film .bar.t { top: 0; transform-origin: top; } #imp-film .bar.b { bottom: 0; transform-origin: bottom; }
@keyframes ifbar { from { transform: scaleY(0); } to { transform: scaleY(1); } }
#imp-film .ttl { position: absolute; top: max(2.2vh, env(safe-area-inset-top)); left: 50%; transform: translateX(-50%); color: #ffcf3b; font-size: clamp(16px, 4.4vw, 28px); letter-spacing: 3px; white-space: nowrap; text-shadow: 0 0 10px #ff9a1f, 0 0 2px #fff; animation: ifneon 2.2s steps(1) infinite; }
@keyframes ifneon { 0%, 46%, 50%, 100% { opacity: 1; } 47%, 49% { opacity: 0.35; } }
#imp-film .fade { position: absolute; inset: 0; background: #000; animation: iffade .7s ease-out both; } @keyframes iffade { from { opacity: 1; } to { opacity: 0; } }
#imp-film canvas { position: absolute; left: 50%; bottom: max(1.5vh, env(safe-area-inset-bottom)); transform: translateX(-50%); width: min(96vw, 620px); aspect-ratio: 512 / 250; filter: drop-shadow(0 6px 14px rgba(0,0,0,0.7)); }
body.imp-film #imp-ui, body.imp-film #imp-tasks, body.imp-film #imp-map, body.imp-film #imp-alert { display: none !important; }
</style><div class="fade"></div><div class="bar t"></div><div class="bar b"></div><div class="ttl">\uE081 CLOSING TIME \uE081</div><canvas width="512" height="250"></canvas>`;
  document.body.appendChild(el); const cv = el.querySelector('canvas'), g = cv.getContext('2d');
  return { el, draw: (f) => { g.clearRect(0, 0, 512, 250); f(g, 512, 250); }, remove: () => el.remove() };
}
