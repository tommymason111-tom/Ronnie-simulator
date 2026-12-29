// YOUR CAR, IN A GARAGE (the owner, 2026-12-28: "i want it to be in an actual garage so you can move the car around"): the locker's CARS page (js/salad/locker.js) and
// ROCKET LEAGUE's own garage (js/salad/index.js) both show it. It's handed an empty box and fills it, whatever its size or shape, so the pages can be redrawn round it.
//   show(box, w, kit)   w: { car, pic, trail, ball }: which car (garage.js), the address of its picture, the trail and the ball picked. Asked again (the pages redraw themselves) it's the same garage,
//                       moved in, with only what's changed changed. kit: { lend, match, keep, chip }: lend(taken, now) is a renderer to draw with (js/roomlight.js onLoan; now: this moment or not at all),
//                       match: the match's cars are up too, so they stay. keep: it's the lobby's: it's kept when the page is left, for next time. chip(): the lobby's people's renderer, to get it ready on
//                       alive(): the page's still up though the box isn't (another of its tabs), so it's kept
//   ahead(w, kit)       THE LOBBY'S: made before anybody's asked for it (the owner, 2026-12-29: "it's currently laggy loading in"), while they're in the locker: a piece a frame, its shaders and pictures
//                       sent to the chip and a dot of it drawn where nobody sees. So the page opens with the car stood in it: it's drawn in the very same breath as CARS is tapped
//   off()               everything of it off the chip and let go of, this moment: a game's starting, or the renderer it's on is going. (A page that's left looks for itself, a sixth of a second out of
//                       sight: the lobby's puts it away, room, car and all, and only their other cars go; the match's goes)
//   ofGame(renderer)    a lend() for the page that's over a game: the game's own renderer and canvas, while the page covers it
//   state(), info()     the tests'
// The room's js/garageroom.js, the fingers are js/turner.js. The car's drawn with whichever renderer's there already (the lobby's people's, or the game's), never another. Not made
// yet (straight to CARS, or ROCKET LEAGUE's own page): the car's PICTURE is up from the first, stood exactly where the 3D one's going to be; that's got ready behind it a bit at a time, drawn once
// where nobody sees, and only then does the picture go. While they're waiting for it nothing else of the menus' is begun (breath.js 'their car'), the chip's waited for as few times as can be (a slow one's a
// second behind, every time), and it's asked for again for as long as the page is open. The page up, this person's other three are got ready behind it, one at a time: a tap on one is that one, there and then.
import * as THREE from 'three';
import { onChip, onLoan, offPage, dotIn } from './roomlight.js';
import { settled } from './drawturns.js';
import { turns, goFirst } from './breath.js';
import { turner } from './turner.js';
import { prefetch, make, looked, spare, leave as carsLeft, trail as TRAIL } from './salad/cars.js';
import { ball as newBall } from './salad/balls.js';
import { CAR, BOWL } from './salad/sim.js';
import { garageOf, whose } from './salad/garage.js';
import { MADE } from './salad/made.js';
import { buildRoom, indoor, BALL_AT } from './garageroom.js';

// how the pictures were taken (tools/salad/peek.mjs `menu`): from here to there, 39 degrees over 384 dots, 384 by 320 of it kept, 8 below the middle. The car's stood so it's the same from straight in front
const EYE = [-1.36, 0.84, 1.90], TO = [0.035, 0.265, 0.135], F0 = 192 / Math.tan(19.5 * Math.PI / 180), HOME = -Math.atan2(EYE[0] - TO[0], EYE[2] - TO[2]), FAR = Math.hypot(...EYE.map((v, i) => v - TO[i])), UP = Math.asin((EYE[1] - TO[1]) / FAR);
const MID = CAR.FWD, TY = TO[1] + CAR.RIDE, TX = TO[0] * Math.cos(HOME) + (TO[2] - MID) * Math.sin(HOME), TZ = -TO[0] * Math.sin(HOME) + (TO[2] - MID) * Math.cos(HOME), LIGHT = 1.08;      // (the car turns about the middle of its box, not of its axles; and its own nought is as high off the floor as it rides)
const calm = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches), { sin, cos, min, max, exp, round, atan, PI } = Math, frame = () => new Promise(r => requestAnimationFrame(() => r())), nap = (ms) => new Promise(r => setTimeout(r, ms));
// how big its picture is in a box this size, and how far below the middle it stands: room for the sign over it
const fit = (W, H) => { const p = min(W * 0.84, H * 1.02); return { p, f: F0 * p / 384, up: min(H, W) * 0.09 - max(0, H - W) * 0.12 }; };      // (a tall window: the car up towards the middle of it, not under all that roof)

const CSS = `.g3{position:absolute;inset:0;overflow:hidden;border-radius:inherit;cursor:grab;touch-action:none;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none;background:linear-gradient(#5d5a55,#44464f 34%,#20283f 46%,#2a2d38 52%,#1b2140)}.g3:active{cursor:grabbing}.g3 canvas{pointer-events:none}.g3 img{position:absolute;max-width:none;pointer-events:none;-webkit-user-drag:none;transition:opacity .28s}.g3.up img{opacity:0}.g3 .g3c{position:absolute;inset:0;overflow:hidden;pointer-events:none;opacity:0}.g3.up .g3c{opacity:1}`;
function css() { if (document.getElementById('g3-css')) return; const s = document.createElement('style'); s.id = 'g3-css'; s.textContent = CSS; document.head.appendChild(s); }

let root = null, img = null, hold = null, T = null, kit = null, want = null, S = null, making = null, run = 0, fails = 0, again = 0, raf = 0, gone = 0, last = 0, left = null, inLine = null;
const here = () => !!root && root.isConnected && root.offsetWidth > 0;
export function show(box, w, k) {
  const neu = !root; if (neu) { css(); root = document.createElement('div'); root.className = 'g3'; root.setAttribute('role', 'img'); img = new Image(); img.alt = ''; img.draggable = false; img.decoding = 'sync'; hold = document.createElement('div'); hold.className = 'g3c'; root.append(hold, img); T = turner(root, { yaw: HOME, pitch: UP, lo: 0.03, hi: 0.60, far: 0.6, near: 4.5, turn: 0.0105, tilt: 0.0055 }); fails = again = 0; }
  kit = k; if (root.parentNode !== box) box.append(root); const car = neu || want.car !== w.car; want = { ...w }; if (w.say) root.setAttribute('aria-label', w.say); gone = 0;
  if (S && !S.up) S.wake(); if (car && !(S && S.up)) { if (img.src !== w.pic) img.src = w.pic; } place(); if (!raf) { last = 0; raf = requestAnimationFrame(tick); } if (S && S.up) S.dress(); else { if (!inLine) inLine = goFirst('their car', 30000); if (!making) make3(); }
}
// (whoever's stood in the locker, their car: the one before's room, if there is one, and only the car changed)
export function ahead(w, k) { if (root || !k.keep) return; kit = k; want = { ...w }; fails = 0; if (!making && !(S && S.warm && S.car === w.car && S.ball === w.ball)) make3(); }
// (the picture, where the car's about to be)
function place() { const W = root.clientWidth, H = root.clientHeight; if (!W || !H || (S && S.up)) return; const q = fit(W, H), h = q.p * 320 / 384; img.style.cssText = `width:${q.p}px;height:${h}px;left:${(W - q.p) / 2}px;top:${H / 2 + q.up + q.p * 8 / 384 - h / 2}px`; }
function tick(t) {
  raf = 0; if (!root) return; const dt = last ? max(0, t - last) / 1000 : 0; last = t;
  if (!here()) { if (!(kit.alive && kit.alive())) { gone = gone || t; if (t - gone > 160) { if (kit.keep) leave(); else off(); return; } } } else { gone = 0; if (S && S.up) { T.step(dt); S.frame(min(0.05, dt)); } else { place(); if (!making && performance.now() > again) make3(); } }
  raf = requestAnimationFrame(tick);
}
const isUp = () => { if (inLine) inLine(); inLine = null; fails = 0; };
const shut = () => { isUp(); cancelAnimationFrame(raf); raf = 0; if (T) T.off(); if (root) root.remove(); root = img = hold = T = null; };
// (the page left: put away, and there for next time)
function leave() { if (S) { S.rest(); S.tidy(); } shut(); }
export function off() { if (!root && !S && !making) return; run++; if (S) { const s = S; S = null; s.off(); } else if (kit && !kit.match) carsLeft(); shut(); want = null; }
export const state = () => ({ open: !!root, up: !!(S && S.up), made: !!S, warm: !!(S && S.warm), car: S ? S.car : '', cars: S ? S.cars() : [], busy: !!(making || (S && S.busy)), yaw: T ? T.yaw : 0, pitch: T ? T.pitch : 0, k: T ? T.k : 0, x: T ? T.x : 0, y: T ? T.y : 0, home: HOME, tilt: UP, still: !!T && T.still && !!S && S.up && !S.busy }), info = () => (S ? S.info() : left);

function make3() {
  const my = ++run, bye = () => my !== run || !(root || kit.keep); making = (async () => {
    const quick = turns(); let at = 0, most = 4; const turn = async (now) => { const t = performance.now(); if (root) return quick(now); if (!now && t - at < most) return; await frame(); at = performance.now(); most = min(20, max(4, (at - t) * 0.12)); };      // (nobody waiting for it: a few ms a frame, or a tenth of one)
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
  const car = (id) => { const q = make(id, 0); looked(id); for (const m of q.obj.children) indoor(m.material); const U = q.obj.children[0].material.uniforms, u = U.uSide; if (U.uWho.value) U.uWho.value.userData.keep = true; if (u) { const s = q.obj.children[1].material; u.value.set(1, 0.72, 0.30); s.uniforms = { ...s.uniforms, uSide: { value: new THREE.Vector3(0.42, 0.27, 0.10) } }; } return q; };      // (nobody's side in here: brass)
  const toss = (q) => { if (q) q.dispose(true); }, aim = (W, H) => { const q = fit(W, H), p = T ? T.pitch : UP; cam.position.set(TX, TY + FAR * sin(p), TZ + FAR * cos(p)); cam.lookAt(TX, TY, TZ); cam.fov = 2 * atan(H / 2 / q.f) * 180 / PI; cam.aspect = W / H; if (T) T.view(cam, W, H, q.up); else { cam.clearViewOffset(); cam.updateProjectionMatrix(); } };
  const pose = (dt) => { const a = yaw(); R.yaw(a); const s = sin(a), k = cos(a); C.q = yawQ(a); C.x = -MID * s; C.z = -MID * k; C.steer += (max(-1, min(1, T && (T.held || T.vel) ? -T.vel * 0.5 : 0)) - C.steer) * (1 - exp(-dt * 7)); if (fall > 0 || fv) { fv -= 7 * dt; fall += fv * dt; if (fall <= 0) { fall = 0; C.vy = fv; fv = 0; } } C.on = fall <= 0; C.y = CAR.RIDE + fall; if (c) c.set(C, dt); C.vy = 0; };
  // your ball, a third of its size, on a tyre by the bench; and what comes out of the back of your car, a cough of it now and then
  const ballIn = (id) => { if (b && b.kind === id) return; const n = newBall(id); for (const m of n.obj.children) indoor(m.material); n.set(B); n.obj.scale.setScalar(BALL_AT[3] / BOWL.BR); if (b) { sc.remove(b.obj); b.dispose(); } b = n; sc.add(b.obj); };
  const cough = (dt) => { if (calm || !puffs) return; pT -= dt; if (puffs.parent !== sc) { if (pT > 0.6 || TRAIL.obj !== puffs) return; pFrom = puffs.parent; sc.add(puffs); } if (pT < 0.55 && pT > 0 && round(pT * 60) % 3 === 0) { const s = sin(T.yaw), k = cos(T.yaw), z = 0.60 + MID; for (const e of [-0.11, 0.11]) TRAIL.puff(me.trail || me.car, 0, -s * z + k * e, 0.17, -k * z - s * e, -s * 1.1, 0.35, -k * 1.1); } if (pT < 0) pT = 5.5; TRAIL.update(dt); };
  const sized = (W, H) => { let k = min(2, (window.devicePixelRatio || 1) * max(1, (kit && kit.z) || 1)); if (!L.fits(W * k, H * k)) { const q = min(cv.width / W, cv.height / H); if (q > k * 0.85) k = q; } return [Math.floor(W * k), Math.floor(H * k), k]; };
  // ANOTHER OF THEIRS, stood in the same spot and out of sight till it's wanted: its pictures sent, and one dot of it drawn where nobody sees, which is what gets its shapes onto the chip
  const lost = () => dead || !L || L.over, unseen = async (scene, no) => { dot = dot || offPage(); await dotIn(r, scene, cam, dot, no); };
  const get = (id) => coming.get(id) || (cars.has(id) ? Promise.resolve() : (() => { const p = (async () => { await prefetch([id]); if (lost()) return; const n = car(id); n.set(C, 0); sc.add(n.obj); n.obj.visible = false; cars.set(id, n); const U = n.obj.children[0].material.uniforms; await nap(0); if (cars.get(id) !== n || lost()) return;
    for (const k of ['uWho', 'uPics']) { const t = U[k].value; if (t && t.image) { r.initTexture(t); await frame(); if (cars.get(id) !== n || lost()) return; } } n.obj.visible = true; const q = unseen(sc, lost); n.obj.visible = n === c; await q; })().finally(() => coming.delete(id)); coming.set(id, p); return p; })());
  const pics = () => { const X = new Set(); sc.traverse(o => { for (const u of Object.values((o.material && o.material.uniforms) || {})) if (u.value && u.value.isTexture && u.value.image) X.add(u.value); }); return X; };
  const swap = (id) => { const old = c; c = cars.get(id); if (old && old !== c) { old.obj.visible = false; if (!kit.keep) { cars.delete(me.car); toss(old); } } c.obj.visible = true; me.car = id; };
  const taken = () => { again = performance.now() + 900; if (kit && kit.keep && S === me) { me.rest(); if (root) { root.classList.remove('up'); if (want) img.src = want.pic; place(); } } else { if (S === me) S = null; if (root) root.classList.remove('up'); me.off(); } };
  const stood = () => { T.home(true); last = 0; me.up = true; if (!me.draw()) { me.up = false; return false; } root.classList.add('up'); isUp(); me.dress(); next(); return true; };
  // (a first draw makes the chip put its shader together and take the shapes in, and the people have to wait behind it: one dot of one thing at a time, three points of a big one first. All at once was 0.6 s stood still)
  const inBits = async (dotOf, turn, no) => { const M = []; sc.traverse(o => { if (o.isMesh || o.isPoints || o.isSprite) M.push(o); }); const see = M.map(o => o.layers.mask), only = async (o) => { await turn(true); if (no()) return; M.forEach(e => { if (e !== o) e.layers.mask = 0; }); let p; try { p = dotOf(sc, cam, no); } finally { M.forEach((e, i) => { e.layers.mask = see[i]; }); } await p; };
    for (const o of M) { if (no()) return; const G = o.geometry, n = G.drawRange.count; if (n > 3000) { G.setDrawRange(0, 3); try { await only(o); } finally { G.setDrawRange(0, n); } } if (!no()) await only(o); } };
  const me = { up: false, warm: false, car: '', busy: false, trail: '', get ball() { return b ? b.kind : ''; }, cars: () => [...cars.keys()],
    draw(quiet) { const W = hold.clientWidth, H = hold.clientHeight; if (!W || !H || L.over) return false; let [pw, ph, k] = sized(W, H); if (!L.fits(pw, ph)) { if (!grow) { grow = true; L.room(pw, ph).then(() => { grow = false; }); } if (quiet) return false; k = min(cv.width / W, cv.height / H); pw = Math.floor(W * k); ph = Math.floor(H * k); }      // (turned round: a bigger canvas has to wait for the chip to catch up, and till it's there this one fills the box as well as it can)
     
      if (!quiet && cv.parentNode !== hold) hold.append(cv); if (W !== w || H !== h || k !== dpr || cv.width !== cw || cv.style.position !== 'absolute' || cv.style.width !== me.css) { w = W; h = H; dpr = k; cw = cv.width; Object.assign(cv.style, { position: 'absolute', left: '0', top: '0', width: cv.width / k + 'px', height: cv.height / k + 'px' }); me.css = cv.style.width; }
      aim(W, H); L.draw(sc, cam, pw, ph, LIGHT); N++; me.calls = r.info.render.calls; me.tri = r.info.render.triangles; return true; },
    frame(dt) { if (dead || !L) return; if (!calm && !T.held && T.idle > 3.5 && T.k < 1.02 && !T.vel) spin = min(1, spin + dt * 0.5); else spin = 0; T.yaw += spin * 0.32 * dt; pose(dt); cough(dt); if (b && b.kind === 'plasma') b.set(B); me.draw(); if ((tidyT -= dt) < 0) { tidyT = 3; spare(kit && kit.match ? 6000 : 20000); } },
    // the car that's wanted, in the room, and all of it on the chip: with the people's renderer while they're still up, or, the page open, once it's been lent
    async first(turn, bye) {
      const out = () => bye() || dead, opened = () => !!root; let id; do { id = want.car; await prefetch([id]); if (out()) return; } while (id !== want.car);
      if (me.car !== id) { if (c) { for (const q of cars.values()) toss(q); cars.clear(); c = null; me.car = ''; spare(0, id); } await turn(); if (out()) return; c = car(id); cars.set(id, c); me.car = id; me.warm = false; sc.add(c.obj); } if (me.ball !== want.ball) { ballIn(want.ball); me.warm = false; } me.trail = want.trail;
      if (!puffs) { puffs = TRAIL.obj; pFrom = puffs.parent; } sc.add(puffs); puffs.visible = true; pose(0); aim(64, 64);
      while (!me.warm && !opened()) { const q = kit.chip && kit.chip(); if (!q || q.busy()) { await nap(100); if (out()) return; continue; }
        if (r && r !== q.r) { S = null; me.off(); return; } at(q.r); const no = () => out() || !kit.chip(); for (const t of pics()) { await turn(true); if (no()) break; r.initTexture(t); } if (!no()) await onChip(r, sc, cam, no); const now = () => no() || opened(); if (!now()) await inBits(q.dot, turn, now); if (out()) return; me.warm = !now(); }      // (they've gone in before it's done: the rest of it all at once, below)
      if (me.car !== want.car) return me.first(turn, bye); if (opened()) await me.open(out); },
    // the page is up, and so's all this: in the same breath
    wake() { if (me.up || !me.warm || !root || me.car !== want.car || !kit.lend) return false; const q = kit.lend(taken, true); if (!q || !q.r) return false; if (q.r !== r) { q.back(); return false; } L = q; cv = L.cv; ballIn(want.ball); me.trail = want.trail; if (puffs) { sc.add(puffs); puffs.visible = true; } if (stood()) return true; me.rest(); return false; },
    async open(out) {
      if (me.wake()) return; const q = kit.lend && await kit.lend(taken); if (!q) return; if (out() || q.over || !root) { q.back(); return; } if (r && r !== q.r) { q.back(); S = null; me.off(); return; } L = q; cv = L.cv; at(q.r); const no = () => out() || lost() || !root;
      if (!me.warm) await onChip(r, sc, cam, no); if (no()) return;
      for (let i = 0; i < 40 && !me.draw(true); i++) { if (!i && !me.warm) L.draw(sc, cam, 64, 64, LIGHT, true); await frame(); if (no()) return; } await settled(r, 8000); if (no()) return; me.warm = true; if (img.decode) await Promise.race([img.decode().catch(() => {}), nap(600)]); if (no()) return;      // (the whole of it, once, where the page isn't waiting to show it. The canvas too small for now: a dot of it, while it's made bigger)
      stood(); },
    // what's wanted now, in what's there: the car's swapped as it's asked for if it's been got ready, and if it hasn't the one before's there till it has
    async dress() { if (!me.up || dead || !want) return; if (want.ball !== me.ball) ballIn(want.ball); if (want.trail !== me.trail) { me.trail = want.trail; pT = 0.6; } if (want.car === me.car) { ask = null; return; } if (ask === want.car) return; const id = ask = want.car;
      try { if (!cars.has(id) || coming.has(id)) { me.busy = true; await get(id); if (lost() || ask !== id || !cars.has(id)) return; } swap(id); pose(0); if (!calm) { fall = 0.13; fv = 0; } if (T.k > 1.05) T.home(); pT = 0.9; if (kit.match) spare(6000); next(); } catch (e) { console.warn('garage: ' + id, e); } finally { if (ask === id) { ask = null; me.busy = false; if (!dead && me.up && want && want.car !== me.car && want.car !== id) me.dress(); } } },
    // put away, everything still on the chip: the renderer's given back. tidy(): and only the one car kept
    rest() { ask = null; me.up = me.busy = false; w = 0; fall = fv = 0; if (puffs) puffs.visible = false; if (L) { const q = L; L = null; q.back(); } }, tidy() { for (const [id, q] of cars) if (q !== c) { cars.delete(id); toss(q); } spare(0); if (dot) { dot.dispose(); dot = null; } },
    info() { const G = new Set(), X = new Set(); let g = 0, t = 0; sc.traverse(o => { if (o.geometry) G.add(o.geometry); for (const u of Object.values((o.material && o.material.uniforms) || {})) if (u.value && u.value.isTexture) X.add(u.value); }); for (const q of G) if (q !== R.mesh.geometry) { for (const a of Object.values(q.attributes)) g += a.count * a.itemSize * (a.array.BYTES_PER_ELEMENT || 4); if (q.index) g += q.index.count * q.index.array.BYTES_PER_ELEMENT; } for (const q of X) { const i = q.image || {}; if (!i.width || q.name === 'garage picture') continue; /* (the room's own is in R.bytes) */ t += i.width * i.height * 4 * (q.generateMipmaps ? 4 / 3 : 1); }
      return { draws: me.calls, tris: me.tri, frames: N, mb: +((R.bytes + g + t) / 1048576).toFixed(2), room: +(R.bytes / 1048576).toFixed(2), geos: r ? r.info.memory.geometries - had[0] : 0, tex: r ? r.info.memory.textures - had[1] : 0, programs: r ? r.info.programs.length - had[2] : 0, box: [w, h], dots: [Math.floor(w * dpr), Math.floor(h * dpr)], canvas: cv ? [cv.width, cv.height] : [0, 0] }; },
    off() { if (dead) return; dead = true; me.up = false; const I = r && r.info; if (dot) { dot.dispose(); dot = null; } if (puffs && puffs.parent === sc) { sc.remove(puffs); puffs.visible = false; if (!kit || !kit.match) TRAIL.dispose(); else if (pFrom) pFrom.add(puffs); } for (const q of cars.values()) toss(q); cars.clear(); if (b) b.dispose(); R.dispose(); sc.clear(); c = b = null; if (kit && kit.match) spare(0); else carsLeft(); left = { draws: 0, tris: 0, mb: 0, geos: I ? I.memory.geometries - had[0] : 0, tex: I ? I.memory.textures - had[1] : 0, programs: I ? I.programs.length - had[2] : 0 }; if (L && !L.over) L.back(); L = null; } };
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
