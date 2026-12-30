// YOUR CAR, IN DYLAN'S DINGERS (the owner, 2026-12-28: "i want it to be in an actual garage so you can move the car around"; 2026-12-30: it opens up, and it's his workshop): the locker's CARS page
// (js/salad/locker.js) and ROCKET LEAGUE's own garage (js/salad/index.js) both show it. It's handed an empty box and fills it, whatever its size or shape, so the pages can be redrawn round it.
//   show(box, w, kit)   w: { car, pic, trail, ball }: which car (garage.js), the address of its picture, the trail and the ball picked. Asked again (the pages redraw themselves) it's the same garage,
//                       moved in, with only what's changed changed. kit: { lend, match, keep, chip }: lend(taken, now) is a renderer to draw with (js/roomlight.js onLoan; now: this moment or not at all),
//                       match: the match's cars are up too, so they stay. keep: it's the lobby's: it's kept when the page is left, for next time. chip(): the lobby's people's renderer, to get it ready on
//                       alive(): the page's still up though the box isn't (another of its tabs), so it's kept
//   ahead(w, kit)       THE LOBBY'S: made before anybody's asked for it (the owner, 2026-12-29: "it's currently laggy loading in"), while they're in the locker: a piece a frame, its shaders and pictures
//                       sent to the chip and a dot of it drawn where nobody sees. So the page opens with it all there: the closed front's drawn in the very same breath as CARS is tapped, and goes up
//   off()               everything of it off the chip and let go of, this moment: a game's starting, or the renderer it's on is going. (A page that's left looks for itself, a sixth of a second out of
//                       sight: the lobby's puts it away, room, car, Dylan and all, and only their other cars go; the match's goes)
//   ofGame(renderer)    a lend() for the page that's over a game: the game's own renderer and canvas, while the page covers it
//   state(), info()     the tests'
// THE MENU'S (js/dingers/menu.js, js/salad/locker.js), each of them safe at any time, page up or not:
//   view(name)          whole front back side wheels bonnet roof inside under boost: the camera and the turntable go there, smoothly. Fingers turn and zoom from there, and a double tap comes back to it
//   corner(tab)         that tab's corner of the workshop is lit, and behind the car (js/dingers/roomviews.js TAB: its name or its short one; '': none)
//   opening()           true from the page opening till the car's in and it's all in place. skip(): there now. (A tap anywhere does the same)
//   dylan(act)          passed on to him (js/dingers/acts.js). headAt(): [x, y], the box's own pixels, just over his head, or null when he can't be seen. loud(v): how loud his voice is, 0 to 1
//   bubbles()           the bubble machine goes off
// HOW IT OPENS (js/dingers/roomfront.js has all of it, by the clock): the closed front from the street; the shutter goes up; the car they drive comes in past you, stops on the turntable and is swung round as the
// camera settles; Dylan waves it in. One shot, every time the page is opened, never between their cars or its tabs: another car's just swapped, there and then. With less motion asked for, it's just open.
// The shutter's down till everything behind it is ready, him and all: the front's PICTURE (assets/dingers/front.webp) is up from the very first frame, stood exactly where the 3D one's going to be, its neon
// flickering; the rest is got ready behind it a bit at a time, drawn once where nobody sees, and only then does the picture go.
// The room's js/garageroom.js, the fingers are js/turner.js. It's all drawn with whichever renderer's there already (the lobby's people's, or the game's), never another. While they're waiting for it nothing
// else of the menus' is begun (breath.js 'their car'), the chip's waited for as few times as can be (a slow one's a second behind, every time), and it's asked for again for as long as the page is open. The page
// up, this person's other three are got ready behind it, one at a time: a tap on one is that one, there and then.
import * as THREE from 'three';
import { onChip, onLoan, offPage, dotIn } from './roomlight.js';
import { settled } from './drawturns.js';
import { turns, goFirst } from './breath.js';
import { turner } from './turner.js';
import { prefetch, make, looked, spare, leave as carsLeft, trail as TRAIL } from './salad/cars.js';
import { ball as newBall } from './salad/balls.js';
import { CAR, BOWL } from './salad/sim.js';
import { garageOf, whose, carOf } from './salad/garage.js';
import { MADE } from './salad/made.js';
import { buildRoom, indoor, BALL_AT } from './garageroom.js';
import { DYLAN, SIGN } from './dingers/roomparts.js';
import { scene as SHOT, flick, shot, OPEN, STOP, EYE2, PIC, SIGN2 } from './dingers/roomfront.js';
import { goal, spotOf } from './dingers/roomviews.js';
import * as SND from './dingers/roomsound.js';

// how the pictures were taken (tools/salad/peek.mjs `menu`): from here to there, 39 degrees over 384 dots, 384 by 320 of it kept, 8 below the middle. The car's stood so it's the same from straight in front
const EYE = [-1.36, 0.84, 1.90], TO = [0.035, 0.265, 0.135], F0 = 192 / Math.tan(19.5 * Math.PI / 180), HOME = -Math.atan2(EYE[0] - TO[0], EYE[2] - TO[2]), FAR = Math.hypot(...EYE.map((v, i) => v - TO[i])), UP = Math.asin((EYE[1] - TO[1]) / FAR);
const STEPS = 8192, MID = CAR.FWD, TY = TO[1] + CAR.RIDE, TX = TO[0] * Math.cos(HOME) + (TO[2] - MID) * Math.sin(HOME), TZ = -TO[0] * Math.sin(HOME) + (TO[2] - MID) * Math.cos(HOME), LIGHT = 1.08;      // (STEPS: a car's box is in its shapes' own steps, that many a metre: js/salad/packed.js)
// (the car turns about the middle of its box, not of its axles; and its own nought is as high off the floor as it rides)
const calm = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches), { sin, cos, min, max, exp, round, atan, abs, PI } = Math, frame = () => new Promise(r => requestAnimationFrame(() => r())), nap = (ms) => new Promise(r => setTimeout(r, ms));
// how big its picture is in a box this size, and how far below the middle it stands: room for the sign over it
const fit = (W, H) => { const p = min(W * 0.84, H * 1.02); return { p, f: F0 * p / 384, up: min(H, W) * 0.09 - max(0, H - W) * 0.12 }; };      // (a tall window: the car up towards the middle of it, not under all that roof)

const CSS = `.g3{position:absolute;inset:0;overflow:hidden;border-radius:inherit;cursor:grab;touch-action:none;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none;background:linear-gradient(#2c2036 12%,#3a1c1f 13%,#33181b 41%,#4d1024 42%,#3a0c1c 80%,#1c1922 81%)}.g3:active{cursor:grabbing}.g3 canvas{pointer-events:none}.g3 .g3f{position:absolute;pointer-events:none;transition:opacity .16s}.g3 img{position:absolute;inset:0;width:100%;height:100%;max-width:none;-webkit-user-drag:none}.g3 .g3f i{position:absolute;border-radius:9px;background:#0a0712;opacity:0;filter:blur(3px)}.g3.up .g3f{opacity:0}.g3 .g3c{position:absolute;inset:0;overflow:hidden;pointer-events:none;opacity:0}.g3.up .g3c{opacity:1}`;
function css() { if (document.getElementById('g3-css')) return; const s = document.createElement('style'); s.id = 'g3-css'; s.textContent = CSS; document.head.appendChild(s); }

// (the front's picture: held from the moment this file's here, opened up, so it's in the page's first frame)
const FRONT = './assets/dingers/front.webp?v=1'; let held = null; const front = () => { if (held) return held; held = new Image(); held.alt = ''; held.draggable = false; held.decoding = 'sync'; held.src = FRONT; if (held.decode) held.decode().catch(() => {}); return held; }; front();
let root = null, img = null, hold = null, T = null, kit = null, want = null, S = null, making = null, run = 0, fails = 0, again = 0, raf = 0, gone = 0, last = 0, left = null, inLine = null, door = null, VIEW = 'whole', TABS = '', LOUD = 0;
const here = () => !!root && root.isConnected && root.offsetWidth > 0;
export function show(box, w, k) {
  const neu = !root; if (neu) { css(); root = document.createElement('div'); root.className = 'g3'; root.setAttribute('role', 'img'); img = document.createElement('div'); img.className = 'g3f'; img.append(front(), document.createElement('i'), document.createElement('i')); hold = document.createElement('div'); hold.className = 'g3c'; root.append(hold, img); T = turner(root, { yaw: HOME, pitch: UP, lo: 0.03, hi: 0.60, far: 0.6, near: 4.5, turn: 0.0105, tilt: 0.0055 }); fails = again = 0; VIEW = 'whole'; TABS = '';
    door = { t: 0, open: false, now: calm, z: performance.now() }; for (const n of ['pointerdown', 'keydown']) document.addEventListener(n, tapped, true); }
  kit = k; if (root.parentNode !== box) box.append(root); const car = neu || want.car !== w.car; want = { ...w }; if (w.say) root.setAttribute('aria-label', w.say); gone = 0; if (car && !neu && !door.open) door.now = true;
  if (S && !S.up) S.wake(); place(); if (!raf) { last = 0; raf = requestAnimationFrame(tick); } if (S && S.up) S.dress(); else { if (!inLine) inLine = goFirst('their car', 30000); if (!making) make3(); }
}
// THE OPENING, from outside: is it still going; and there now. (A tap anywhere, once it's going: whatever else it was a tap on is done as well)
const tapped = () => { if (S && S.up && door && !door.open && door.t > 0.05) skip(); };
export const opening = () => !!root && !!door && !door.open;
export function skip() { if (!root || !door || door.open) return; door.now = true; if (S && S.up) S.arrive(); }
export function view(name = 'whole') { VIEW = name; if (S) S.aim(); }
export function corner(tab = '') { TABS = tab || ''; if (S) S.aim(); }
export const dylan = (act) => (S && S.up ? S.act(act) : false), bubbles = () => { if (S && S.up) S.blow(); }, headAt = () => (S && S.up && root ? S.head() : null), loud = (v) => { LOUD = +v || 0; };
// (whoever's stood in the locker, their car: the one before's room, if there is one, and only the car changed)
export function ahead(w, k) { if (root || !k.keep) return; kit = k; front(); SND.ready(); want = { ...w }; fails = 0; if (!making && !(S && S.warm && S.car === w.car && S.ball === w.ball)) make3(); }
// (the front's picture, where the front's about to be; and its neon, as the real one's is that very moment: flick)
function place() { const W = root.clientWidth, H = root.clientHeight; if (!W || !H || (S && S.up)) return; const m = shot(W, H) / 3.5, w = PIC.w * m, h = (PIC.y1 - PIC.y0) * m; img.style.cssText = `width:${w}px;height:${h}px;left:${(W - w) / 2}px;top:${H / 2 - (PIC.y1 - EYE2[1]) * m}px`; const N = flick(calm ? 1 : (performance.now() - door.z) / 1000), [, sw, y0, y1] = SIGN2; [y0, y1].forEach((y, i) => { img.children[1 + i].style.cssText = `left:${w / 2 - (sw + 0.06) * m}px;width:${(sw + 0.06) * 2 * m}px;top:${(PIC.y1 - y - 0.21) * m}px;height:${0.42 * m}px;opacity:${(1 - N[i]) * 0.78}`; }); }
function tick(t) {
  raf = 0; if (!root) return; const dt = last ? max(0, t - last) / 1000 : 0; last = t;
  if (!here()) { if (!(kit.alive && kit.alive())) { gone = gone || t; if (t - gone > 160) { if (kit.keep) leave(); else off(); return; } } } else { gone = 0; if (S && S.up) { T.step(dt); S.frame(min(0.05, dt), min(0.4, dt)); } else { place(); if (!making && performance.now() > again) make3(); } }
  raf = requestAnimationFrame(tick);
}
const isUp = () => { if (inLine) inLine(); inLine = null; fails = 0; };
const shut = () => { isUp(); SND.quiet(); for (const n of ['pointerdown', 'keydown']) document.removeEventListener(n, tapped, true); cancelAnimationFrame(raf); raf = 0; if (T) T.off(); if (root) root.remove(); root = img = hold = T = door = null; };
// (the page left: put away, and there for next time)
function leave() { if (S) { S.rest(); S.tidy(); } shut(); }
export function off() { if (!root && !S && !making) return; run++; if (S) { const s = S; S = null; s.off(); } else if (kit && !kit.match) carsLeft(); shut(); SND.letGo(); held = null; want = null; }
export const state = () => ({ open: !!root, opening: opening(), at: door ? door.t : 0, view: VIEW, tab: TABS, dylan: !!(S && S.man), up: !!(S && S.up), made: !!S, warm: !!(S && S.warm), car: S ? S.car : '', cars: S ? S.cars() : [], busy: !!(making || (S && S.busy)), yaw: T ? T.yaw : 0, pitch: T ? T.pitch : 0, k: T ? T.k : 0, x: T ? T.x : 0, y: T ? T.y : 0, home: HOME, tilt: UP, still: !!T && T.still && !!S && S.up && !S.busy }), info = () => (S ? S.info() : left);

function make3() {
  const my = ++run, bye = () => my !== run || !(root || kit.keep); making = (async () => {
    const quick = turns(); let at = 0, most = 4; const turn = async (now) => { const t = performance.now(); if (root) return quick(now); if (!now && t - at < most) return; await frame(); await nap(0); at = performance.now(); most = min(20, max(4, (at - t) * 0.12)); };      // (nobody waiting for it: a few ms a frame, or a tenth of one. And once that frame's been handed over, not in the middle of it: whatever the chip's given before then, the page stands and waits for, 1.2 s of it on a slow one)
    if (root) { await frame(); await frame(); } if (bye()) return;      // (the page first)
    if (!S) { const got = prefetch([want.car]), R = await buildRoom(turn, bye); if (!R) return; await got; if (bye()) { R.dispose(); return; } S = stage(R); }
    await S.first(turn, bye);
  })().catch((e) => { fails++; console.warn('garage: no 3D', e); if (S && !S.up) { const s = S; S = null; s.off(); } }).then(() => { making = null; again = max(again, performance.now() + min(10000, 900 * 1.5 ** fails)); if (!root && !S && kit && !kit.match) carsLeft(); });      // (again and again while they're looking at it: nothing to be had just now is soon asked for again, what's broken less and less often. Let go of already, a file that was slow to come: there may be a match on by now, and its cars are its own)
}

const yawQ = (a) => [0, sin(a / 2), 0, cos(a / 2)];
function stage(R) {
  let L = null, r = null, cv = null, had = [0, 0, 0], dot = null; const cars = new Map(), coming = new Map(), sc = new THREE.Scene(), cam = new THREE.PerspectiveCamera(40, 1, 0.05, 14), C = { x: 0, y: CAR.RIDE, z: 0, q: yawQ(HOME), vx: 0, vy: 0, vz: 0, steer: 0, on: true, burn: 0, out: 0 }, B = { x: BALL_AT[0], y: BALL_AT[1] + BALL_AT[3], z: BALL_AT[2], q: [0.18, 0.31, -0.12, 0.925] };
  const at = (q) => { if (r === q) return; r = q; had = [r.info.memory.geometries, r.info.memory.textures, r.info.programs.length]; }, yaw = () => (T ? T.yaw : HOME);
  let c = null, b = null, w = 0, h = 0, dpr = 0, cw = 0, grow = false, dead = false, fall = 0, fv = 0, N = 0, spin = 0, puffs = null, pFrom = null, pT = 1.6, tidyT = 3, ask = null; sc.add(R.mesh);
  // DYLAN, and what he's lit by (everything else in here works its own light out: js/garageroom.js). D: him; none: he isn't to be had
  let D = null, none = false, ahead = 0, manning = null, clock = 0, blowT = 0, sent = '', facing = new THREE.Vector3(0, 0.4, 0); const spot = new THREE.Vector3(...[DYLAN[0], 0, DYLAN[1]]), eye = new THREE.Vector3(), head = new THREE.Vector3(), LAMPS = [new THREE.HemisphereLight(0xffeedd, 0x5a2a34, 1.5), new THREE.PointLight(0xffe9cc, 5.2, 0, 1.6), new THREE.PointLight(0xffe0bc, 6.5, 0, 1.6), new THREE.PointLight(0xff3f74, 0.75, 0, 2)]; LAMPS[1].position.set(1.35, 2.1, -0.35); LAMPS[2].position.set(0.2, 2.0, 1.1); LAMPS[3].position.set(SIGN[0] + 0.5, SIGN[3], -1.62); LAMPS.forEach(q => { q.userData.k = q.intensity; sc.add(q); });
  // where the camera is, going from one place to another: az round the room, dist, yaw and pit on top of the fingers' own, at: what's in the middle, lit: how much of a corner's light there is
  const V = { az: 0, dist: 1, yaw: 0, pit: 0, at: [TX, TY, TZ], lit: 0 }, home = { yaw: HOME, pitch: UP }; let from = null, to = null, gT = 1, lamp = null;
  const car = (id) => { const q = make(id, 0); looked(id); for (const m of q.obj.children) indoor(m.material); const U = q.obj.children[0].material.uniforms, u = U.uSide; if (U.uWho.value) U.uWho.value.userData.keep = true; if (u) { const s = q.obj.children[1].material; u.value.set(1, 0.72, 0.30); s.uniforms = { ...s.uniforms, uSide: { value: new THREE.Vector3(0.42, 0.27, 0.10) } }; } return q; };      // (nobody's side in here: brass)
  const toss = (q) => { if (q) q.dispose(true); };
  // (the way in's a straight line from the street to where it stands at home, looking less and less at the front and more and more at the car)
  const aim = (W, H) => { const q = fit(W, H), p = max(0.02, min(1.25, (T ? T.pitch : UP) + V.pit)), d = FAR * V.dist, A = V.at, s = sin(V.az), k = cos(V.az), tx = k * A[0] + s * A[2], tz = k * A[2] - s * A[0]; let f = q.f, up = q.up; cam.position.set(max(-2.5, min(2.5, tx + s * d * cos(p))), max(0.05, A[1] + d * sin(p)), min(3.2, tz + k * d * cos(p))); eye.set(tx, A[1], tz);
    if (door && !door.open) { const e = now.in; cam.position.set(EYE2[0] + (cam.position.x - EYE2[0]) * e, EYE2[1] + (cam.position.y - EYE2[1]) * e, EYE2[2] + (cam.position.z - EYE2[2]) * e); eye.set(tx * e, EYE2[1] + (A[1] - EYE2[1]) * e, tz * e - 1.5 * (1 - e)); f = shot(W, H) * (q.f / shot(W, H)) ** e; up *= e; }
    cam.lookAt(eye); cam.fov = 2 * atan(H / 2 / f) * 180 / PI; cam.aspect = W / H; if (T) T.view(cam, W, H, up); else { cam.clearViewOffset(); cam.updateProjectionMatrix(); } };
  const moved = (dt) => { if (gT >= 1) return; gT = min(1, gT + dt / 0.85); const e = gT * gT * (3 - 2 * gT); for (const n of ['az', 'dist', 'yaw', 'pit', 'lit']) V[n] = from[n] + (to[n] - from[n]) * e; V.at = from.at.map((v, i) => v + (to.at[i] - v) * e); };
  const lights = () => { const a = now.lit, k = 0.05 + 0.95 * (a[0] + a[1] + a[2]) / 3, n = flick(calm ? 1 : door ? (performance.now() - door.z) / 1000 : clock); R.neon(n[0], n[1]); R.lit(a); R.rise(now.rise, now.shake); for (const q of LAMPS) q.intensity = q.userData.k * (q === LAMPS[3] ? n[1] : k) * (1 - 0.18 * V.lit); if (lamp) R.spot(lamp[0], lamp[1], lamp[2], V.lit); };
  let now = { rise: 0, shake: 0, lit: [1, 1, 1], in: 1, car: null, turn: 1 };

  // the car on its way in: rolling at the speed it's going, its nose down as it stops (its own springs: js/salad/cars.js), and the plate under it turning it round
  const driveIn = (dt) => { const q = now.car; if (!q) { c.obj.visible = false; R.yaw(PI); return; } c.obj.visible = true; const a = q.v ? q.a : PI + (yaw() + V.az - PI) * now.turn, s = sin(a), k = cos(a); R.yaw(q.v ? PI : a); C.q = yawQ(a); C.x = q.x - MID * s; C.z = q.z - MID * k; C.vx = q.v * s; C.vz = q.v * k; C.steer = q.v ? max(-1, min(1, (PI - abs(a)) * 1.5)) : 0; C.on = true; C.y = CAR.RIDE; c.set(C, dt); C.vx = C.vz = 0; if (q.brake && puffs && !calm && (blowT += dt) > 0.11) { blowT = 0; if (puffs.parent !== sc) { pFrom = puffs.parent; sc.add(puffs); } for (const e of [-0.24, 0.24]) TRAIL.puff('smoke', 0, q.x + k * e - s * 0.30, 0.04, q.z - s * e - k * 0.30, 0, 0.10, -k * 0.5); } };
  const pose = (dt) => { if (door && !door.open) return driveIn(dt); const a = yaw() + V.yaw + V.az; R.yaw(a); const s = sin(a), k = cos(a); C.q = yawQ(a); C.x = -MID * s; C.z = -MID * k; C.steer += (max(-1, min(1, T && (T.held || T.vel) ? -T.vel * 0.5 : 0)) - C.steer) * (1 - exp(-dt * 7)); if (fall > 0 || fv) { fv -= 7 * dt; fall += fv * dt; if (fall <= 0) { fall = 0; C.vy = fv; fv = 0; } } C.on = fall <= 0; C.y = CAR.RIDE + fall; if (c) c.set(C, dt); C.vy = 0; };
  // your ball, a third of its size, on a tyre by the bench; and what comes out of the back of your car, a cough of it now and then
  const ballIn = (id) => { if (b && b.kind === id) return; const n = newBall(id); for (const m of n.obj.children) indoor(m.material); n.set(B); n.obj.scale.setScalar(BALL_AT[3] / BOWL.BR); if (b) { sc.remove(b.obj); b.dispose(); } b = n; sc.add(b.obj); };
  const cough = (dt) => { if (calm || !puffs) return; if (!door.open) { TRAIL.update(dt); return; } pT -= dt * (VIEW === 'boost' ? 3 : 1); if (puffs.parent !== sc) { if (pT > 0.6 || TRAIL.obj !== puffs) return; pFrom = puffs.parent; sc.add(puffs); } if (pT < 0.55 && pT > 0 && round(pT * 60) % 3 === 0) { const a = T.yaw + V.yaw + V.az, s = sin(a), k = cos(a), z = 0.60 + MID; for (const e of [-0.11, 0.11]) TRAIL.puff(me.trail || me.car, 0, -s * z + k * e, 0.17, -k * z - s * e, -s * 1.1, 0.35, -k * 1.1); } if (pT < 0) pT = 5.5; TRAIL.update(dt); };
  // (the bubble machine, going off: its mouth's in js/dingers/roomcorners.js)
  let bub = 0, bubT = 0; const blow = (dt) => { if (bub <= 0 || calm || !puffs) return; bub -= dt; bubT += dt; if (puffs.parent !== sc) { pFrom = puffs.parent; sc.add(puffs); } for (; bubT > 0.05; bubT -= 0.05) { const r = Math.random; TRAIL.puff('bubbles', 0, -1.29 + r() * 0.06, 1.27 + r() * 0.05, -1.62, 0.25 + r() * 1.3, 0.35 + r() * 0.9, 0.7 + r() * 1.7); } };
  // HIM: made once the renderer's known, stood behind the car on the right. There's no more to be had if his file or his model isn't
  const manIn = (turn, no) => manning || (manning = (async () => { if (D || none || dead) return; const [M, A] = await Promise.all(['dylan', 'acts'].map(f => import(`./dingers/${f}.js`).catch(() => null))); if (!M) { none = true; return; } ahead = max(0, ((A && A.STOP_AT) || STOP) - STOP); if (no()) return; const q = r, d = await M.make({ r: q, turn, gone: no }).catch(e => { console.warn('garage: no Dylan', e); none = true; return null; }); if (!d) return; if (dead || r !== q) { d.dispose(); return; } d.group.position.copy(spot); d.group.rotation.y = DYLAN[2]; sc.add(d.group); d.tick(0.016, facing, 0); D = d; })().finally(() => { manning = null; }));
  const sized = (W, H) => { let k = min(2, (window.devicePixelRatio || 1) * max(1, (kit && kit.z) || 1)); if (!L.fits(W * k, H * k)) { const q = min(cv.width / W, cv.height / H); if (q > k * 0.85) k = q; } return [Math.floor(W * k), Math.floor(H * k), k]; };
  // ANOTHER OF THEIRS, stood in the same spot and out of sight till it's wanted: its pictures sent, and one dot of it drawn where nobody sees, which is what gets its shapes onto the chip
  const lost = () => dead || !L || L.over, unseen = async (scene, no) => { dot = dot || offPage(); await dotIn(r, scene, cam, dot, no); };
  const get = (id) => coming.get(id) || (cars.has(id) ? Promise.resolve() : (() => { const p = (async () => { await prefetch([id]); if (lost()) return; const n = car(id); n.set(C, 0); sc.add(n.obj); n.obj.visible = false; cars.set(id, n); const U = n.obj.children[0].material.uniforms; await nap(0); if (cars.get(id) !== n || lost()) return;
    for (const k of ['uWho', 'uPics']) { const t = U[k].value; if (t && t.image) { r.initTexture(t); await frame(); if (cars.get(id) !== n || lost()) return; } } n.obj.visible = true; const q = unseen(sc, lost); n.obj.visible = n === c; await q; })().finally(() => coming.delete(id)); coming.set(id, p); return p; })());
  const swap = (id) => { const old = c; c = cars.get(id); if (old && old !== c) { old.obj.visible = false; if (!kit.keep) { cars.delete(me.car); toss(old); } } c.obj.visible = true; me.car = id; };
  const taken = () => { again = performance.now() + 900; if (kit && kit.keep && S === me) { me.rest(); if (root) { root.classList.remove('up'); place(); } } else { if (S === me) S = null; if (root) root.classList.remove('up'); me.off(); } };
  const stood = () => { T.home(true); last = 0; me.up = true; if (door.now) door.open = true; now = door.open ? { rise: 1.7, shake: 0, lit: [1, 1, 1], in: 1, car: null, turn: 1 } : SHOT(0); R.front(!door.open); me.aim(true); if (c) c.obj.visible = true; pose(0); lights(); if (!me.draw()) { me.up = false; return false; } root.classList.add('up'); isUp(); SND.ready(horn()); me.dress(); if (door.open) next(); return true; }, horn = () => carOf(me.car).horn;
  // (a thing at a time: its shader, its pictures, and a dot of it, which is what makes the chip really put the shader together and take the shape in. The people stand still for each and have a picture
  // between one and the next: none of theirs is ever behind it in the line, with the page behind that. A shader by itself was said to be done and wasn't: 1.2 s of the page stood still on a slow chip)
  const inBits = async (q, turn, no, only = sc) => { const M = [], mine = new Set(); sc.traverse(o => { if (o.isMesh || o.isPoints || o.isSprite) M.push(o); }); only.traverse(o => mine.add(o)); const see = M.map(o => o.layers.mask);
    for (const o of M) { if (!mine.has(o)) continue; await turn(true); if (no()) return; await q.still(async () => { await onChip(r, o, cam, no, sc, undefined, turn); if (no()) return; M.forEach(e => { if (e !== o) e.layers.mask = 0; }); let p; try { p = q.dot(sc, cam, no); } finally { M.forEach((e, i) => { e.layers.mask = see[i]; }); } await p; }); } };
  const me = { up: false, warm: false, get man() { return D; },
    // there now: the car stood on its plate, the lights on, the camera in (the end of the opening, or a tap)
    arrive() { if (!door || door.open) return; door.open = true; door.t = OPEN; now = { rise: 1.7, shake: 0, lit: [1, 1, 1], in: 1, car: null, turn: 1 }; if (door.now) SND.quiet(); R.front(false); c.obj.visible = true; T.home(true); next(); },
    act(a) { return D ? D.act(a) !== false : false; }, blow() { bub = 1.5; bubT = 0; },
    head() { if (!D || !D.group.visible || !w || (door && !door.open && now.in < 0.85)) return null; D.head(head); head.project(cam); const x = (head.x * 0.5 + 0.5) * w, y = (0.5 - head.y * 0.5) * h; return head.z > 1 || x < 0 || x > w || y < 0 || y > h ? null : [x, y]; },
    // where the camera's to be: the part they're on, the tab's corner behind it
    aim(at) { const G = c && c.obj.children[0].geometry.boundingBox, W = c ? c.obj.children[0].material.uniforms.uW.value.filter(q => abs(q.w) > 0.01 && abs(q.w) !== 1).map(q => [q.x, q.y + CAR.RIDE, q.z, abs(q.w)]) : [], g = goal(VIEW, TABS, G ? { lo: G.min.toArray().map(v => v / STEPS), hi: G.max.toArray().map((v, i) => v / STEPS + (i === 1 ? CAR.RIDE : 0)), wheels: W, mid: MID } : null, home), l = spotOf(TABS); if (l) lamp = l; const q = { az: g ? g.az : 0, dist: g ? g.dist : 1, yaw: g ? g.yaw : 0, pit: g ? g.pit : 0, at: g && g.at || [TX, TY, TZ], lit: l ? 1 : 0 }, key = JSON.stringify([VIEW, TABS, q.at]); if (key === sent && !at) return; if (key !== sent && T && !at) T.home(); sent = key;
      if (at || calm || !me.up) { Object.assign(V, q); gT = 1; return; } from = { ...V }; to = q; while (to.yaw - from.yaw > PI) to.yaw -= 2 * PI; while (to.yaw - from.yaw < -PI) to.yaw += 2 * PI; gT = 0; if (VIEW === 'boost') pT = 0.6; }, car: '', busy: false, trail: '', get ball() { return b ? b.kind : ''; }, cars: () => [...cars.keys()],
    draw(quiet) { const W = hold.clientWidth, H = hold.clientHeight; if (!W || !H || L.over) return false; let [pw, ph, k] = sized(W, H); if (!L.fits(pw, ph)) { if (!grow) { grow = true; L.room(pw, ph).then(() => { grow = false; }); } if (quiet) return false; k = min(cv.width / W, cv.height / H); pw = Math.floor(W * k); ph = Math.floor(H * k); }      // (turned round: a bigger canvas has to wait for the chip to catch up, and till it's there this one fills the box as well as it can)
     
      if (!quiet && cv.parentNode !== hold) hold.append(cv); if (W !== w || H !== h || k !== dpr || cv.width !== cw || cv.style.position !== 'absolute' || cv.style.width !== me.css) { w = W; h = H; dpr = k; cw = cv.width; Object.assign(cv.style, { position: 'absolute', left: '0', top: '0', width: cv.width / k + 'px', height: cv.height / k + 'px' }); me.css = cv.style.width; }
      aim(W, H); L.draw(sc, cam, pw, ph, LIGHT); N++; me.calls = r.info.render.calls; me.tri = r.info.render.triangles; return true; },
    frame(dt, real = dt) { if (dead || !L) return; clock += dt; if (!door.open) { if (door.now) me.arrive(); else { if (door.t === 0) { door.t = 1e-6; SND.play(); if (me.act('wavein')) D.tick(ahead, facing, 0); }      // (his palm's up STOP_AT after he's asked, js/dingers/acts.js, and the car stops at STOP: he's that much of the way into it already)
        else door.t += real; if (door.t >= OPEN) me.arrive(); else now = SHOT(door.t); } }
      if (!calm && VIEW === 'whole' && door.open && !T.held && T.idle > 3.5 && T.k < 1.02 && !T.vel) spin = min(1, spin + dt * 0.5); else spin = 0; T.yaw += spin * 0.32 * dt; moved(dt); pose(dt); cough(dt); blow(dt); lights(); if (D) D.tick(dt, now.car && !door.open ? facing.set(C.x, 0.35, C.z) : cam.position, LOUD); if (b && b.kind === 'plasma') b.set(B); me.draw(); if ((tidyT -= dt) < 0) { tidyT = 3; spare(kit && kit.match ? 6000 : 20000); } },
    // the car that's wanted, in the room, and all of it on the chip: with the people's renderer while they're still up, or, the page open, once it's been lent
    async first(turn, bye) {
      const out = () => bye() || dead, opened = () => !!root; let id; do { id = want.car; await prefetch([id]); if (out()) return; } while (id !== want.car);
      if (me.car !== id) { if (c) { for (const q of cars.values()) toss(q); cars.clear(); c = null; me.car = ''; spare(0, id); } await turn(); if (out()) return; c = car(id); cars.set(id, c); me.car = id; me.warm = false; sc.add(c.obj); } if (me.ball !== want.ball) { ballIn(want.ball); me.warm = false; } me.trail = want.trail;
      if (!puffs) { puffs = TRAIL.obj; pFrom = puffs.parent; } sc.add(puffs); puffs.visible = true; pose(0); aim(64, 64);
      while (!me.warm && !opened()) { const q = kit.chip && kit.chip(); if (!q || q.busy()) { await nap(100); if (out()) return; continue; }
        if (r && r !== q.r) { S = null; me.off(); return; } at(q.r); const no = () => out() || !kit.chip() || opened(); await inBits(q, turn, no); if (no()) continue; await manIn(turn, () => out()); if (out()) return; if (D && !no()) await inBits(q, turn, no, D.group); if (out()) return; me.warm = !no(); }      // (they've gone in before it's done: the rest of it all at once, below)
      if (me.car !== want.car) return me.first(turn, bye); if (opened()) await me.open(out); },
    // the page is up, and so's all this: in the same breath
    wake() { if (me.up || !me.warm || !root || me.car !== want.car || !kit.lend) return false; const q = kit.lend(taken, true); if (!q || !q.r) return false; if (q.r !== r) { q.back(); return false; } L = q; cv = L.cv; ballIn(want.ball); me.trail = want.trail; if (puffs) { sc.add(puffs); puffs.visible = true; } if (stood()) return true; me.rest(); return false; },
    async open(out) {
      if (me.wake()) return; const q = kit.lend && await kit.lend(taken); if (!q) return; if (out() || q.over || !root) { q.back(); return; } if (r && r !== q.r) { q.back(); S = null; me.off(); return; } L = q; cv = L.cv; at(q.r); const no = () => out() || lost() || !root;
      if (!me.warm) { const late = manIn(async (n) => { if (n) await frame(); await nap(0); }, () => out()); await onChip(r, sc, cam, no); await Promise.race([late, nap(15000)]); if (no()) return; if (D) await onChip(r, D.group, cam, no, sc); else if (!none) late.then(async () => { if (!D || dead || !me.up) return; D.group.visible = false; await onChip(r, D.group, cam, lost, sc); if (lost()) return; D.group.visible = true; me.blow(); }).catch(() => {}); } if (no()) return;      // (he's a while coming on a slow line: a quarter of a minute's as long as anybody's kept outside for him, and he turns up in a cloud of bubbles)
     
      for (let i = 0; i < 40 && !me.draw(true); i++) { if (!i && !me.warm) L.draw(sc, cam, 64, 64, LIGHT, true); await frame(); if (no()) return; } await settled(r, 8000); if (no()) return; me.warm = true;      // (the whole of it, once, where the page isn't waiting to show it. The canvas too small for now: a dot of it, while it's made bigger)
      stood(); },
    // what's wanted now, in what's there: the car's swapped as it's asked for if it's been got ready, and if it hasn't the one before's there till it has
    async dress() { if (!me.up || dead || !want) return; if (want.ball !== me.ball) ballIn(want.ball); if (want.trail !== me.trail) { me.trail = want.trail; pT = 0.6; } if (want.car === me.car) { ask = null; return; } if (ask === want.car) return; const id = ask = want.car;
      try { if (!cars.has(id) || coming.has(id)) { me.busy = true; await get(id); if (lost() || ask !== id || !cars.has(id)) return; } swap(id); me.aim(); SND.ready(horn()); pose(0); if (!calm) { fall = 0.13; fv = 0; } if (T.k > 1.05) T.home(); pT = 0.9; if (kit.match) spare(6000); next(); } catch (e) { console.warn('garage: ' + id, e); } finally { if (ask === id) { ask = null; me.busy = false; if (!dead && me.up && want && want.car !== me.car && want.car !== id) me.dress(); } } },
    // put away, everything still on the chip: the renderer's given back. tidy(): and only the one car kept
    rest() { ask = null; me.up = me.busy = false; w = 0; fall = fv = 0; if (puffs) puffs.visible = false; if (L) { const q = L; L = null; q.back(); } }, tidy() { for (const [id, q] of cars) if (q !== c) { cars.delete(id); toss(q); } spare(0); if (dot) { dot.dispose(); dot = null; } },
    info() { const G = new Set(), X = new Set(); let g = 0, t = 0; const pics = (v) => { if (v && v.isTexture) X.add(v); }; sc.traverse(o => { if (o.geometry) G.add(o.geometry); if (o.skeleton) pics(o.skeleton.boneTexture); for (const m of [].concat(o.material || [])) { for (const v of Object.values(m)) pics(v); for (const u of Object.values(m.uniforms || {})) pics(u && u.value); } }); for (const q of G) if (q !== R.mesh.geometry) { for (const a of Object.values(q.attributes)) g += a.count * a.itemSize * (a.array && a.array.BYTES_PER_ELEMENT || 4); if (q.index) g += q.index.count * (q.index.array && q.index.array.BYTES_PER_ELEMENT || 2); } for (const q of X) { const i = q.image || {}; if (!i.width || q.name === 'garage picture') continue; /* (the room's own is in R.bytes) */ t += q.isCompressedTexture ? q.mipmaps.reduce((n, e) => n + (e.data ? e.data.byteLength : e.width * e.height), 0) : i.width * i.height * 4 * (q.generateMipmaps ? 4 / 3 : 1); }
      return { draws: me.calls, tris: me.tri, roomTris: R.inside, frontTris: R.tris - R.inside, frames: N, mb: +((R.bytes + g + t) / 1048576).toFixed(2), room: +(R.bytes / 1048576).toFixed(2), geos: r ? r.info.memory.geometries - had[0] : 0, tex: r ? r.info.memory.textures - had[1] : 0, programs: r ? r.info.programs.length - had[2] : 0, box: [w, h], dots: [Math.floor(w * dpr), Math.floor(h * dpr)], canvas: cv ? [cv.width, cv.height] : [0, 0] }; },
    off() { if (dead) return; dead = true; me.up = false; const I = r && r.info; if (dot) { dot.dispose(); dot = null; } if (puffs && puffs.parent === sc) { sc.remove(puffs); puffs.visible = false; if (!kit || !kit.match) TRAIL.dispose(); else if (pFrom) pFrom.add(puffs); } for (const q of cars.values()) toss(q); cars.clear(); if (D) D.dispose(); D = null; if (b) b.dispose(); R.dispose(); sc.clear(); c = b = null; if (kit && kit.match) spare(0); else carsLeft(); left = { draws: 0, tris: 0, mb: 0, geos: I ? I.memory.geometries - had[0] : 0, tex: I ? I.memory.textures - had[1] : 0, programs: I ? I.programs.length - had[2] : 0 }; if (L && !L.over) L.back(); L = null; } };
  // the rest of this person's cars, one at a time behind the page: in the lobby made and on the chip; over a match (their memory's the match's) fetched and no more than that. A tap on one is that one there and then
  const near = new Set(); let going = false;
  async function next() { if (going) return; going = true; try { for (const id of garageOf(whose(me.car))) { if (id === me.car || near.has(id) || cars.has(id)) continue; await nap(near.size || cars.size > 1 ? 250 : kit.keep ? 700 : 1500); if (dead || !me.up || ask) return; if (kit.keep) await get(id).catch(() => {}); else { near.add(id); await fetch(`./assets/salad/${id}.car?v=${MADE[id] || 0}`).then(q => q.arrayBuffer()).catch(() => {}); } } } finally { going = false; } }
  return me;
}

// THE GAME'S OWN RENDERER, while a page of the game's covers it (main.js fivesFrame draws nothing meanwhile): its canvas comes out from under the page into the box, and goes back where it was
export const ofGame = (r) => async (taken) => {
  const cv = r.domElement; for (const t = performance.now(); (!document.body.classList.contains('ready') || cv.style.display === 'none') && performance.now() - t < 30000;) await new Promise(q => setTimeout(q, 60));      // (still loading: it's busy)
  if (r.getContext().isContextLost() || cv.style.display === 'none') return null; const at = cv.parentNode, by = cv.nextSibling, lost = () => { taken(); }; cv.addEventListener('webglcontextlost', lost);
  return onLoan(r, null, () => { cv.removeEventListener('webglcontextlost', lost); cv.style.position = cv.style.left = cv.style.top = ''; const k = r.getPixelRatio(); if (cv.width !== Math.floor(innerWidth * k) || cv.height !== Math.floor(innerHeight * k)) r.setSize(innerWidth, innerHeight); else { cv.style.width = innerWidth + 'px'; cv.style.height = innerHeight + 'px'; } if (at) at.insertBefore(cv, by && by.parentNode === at ? by : null); });
};
