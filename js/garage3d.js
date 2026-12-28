// YOUR CAR, IN A GARAGE (the owner, 2026-12-28: "i want it to be in an actual garage so you can move the car around"): the locker's CARS page (js/salad/locker.js) and
// ROCKET LEAGUE's own garage (js/salad/index.js) both show it. It's handed an empty box and fills it, whatever its size or shape, so the pages can be redrawn round it.
//   show(box, w, kit)   w: { car, pic, trail, ball }: which car (garage.js), the address of its picture, the trail and the ball picked. Asked again (the pages redraw themselves) it's the same garage,
//                       moved in, with only what's changed changed. kit: { lend, match }: lend(taken) is a renderer to draw with (js/roomlight.js onLoan), match: the match's cars are up too, so they stay
//                       alive(): the page's still up though the box isn't (another of its tabs), so it's kept
//   off()               left: everything of it off the chip and the renderer given back, this moment. (It looks for itself too: a sixth of a second out of sight)
//   ofGame(renderer)    a lend() for the page that's over a game: the game's own renderer and canvas, while the page covers it
//   state(), info()     the tests'
// The room's js/garageroom.js, the fingers are js/turner.js. The car's drawn with whichever renderer's there already (the lobby's people's, or the game's), never another. The car's PICTURE is up from
// the first, stood exactly where the 3D one's going to be; that's got ready behind it a bit at a time, drawn once where nobody sees, and only then does the picture go.
import * as THREE from 'three';
import { onChip, onLoan } from './roomlight.js';
import { settled } from './drawturns.js';
import { turns } from './breath.js';
import { turner } from './turner.js';
import { prefetch, make, looked, spare, drop, trail as TRAIL } from './salad/cars.js';
import { ball as newBall } from './salad/balls.js';
import { CAR, BOWL } from './salad/sim.js';
import { garageOf, whose } from './salad/garage.js';
import { MADE } from './salad/made.js';
import { buildRoom, indoor, BALL_AT } from './garageroom.js';

// how the pictures were taken (tools/salad/peek.mjs `menu`): from here to there, 39 degrees over 384 dots, 384 by 320 of it kept, 8 below the middle. The car's stood so it's the same from straight in front
const EYE = [-1.36, 0.84, 1.90], TO = [0.035, 0.265, 0.135], F0 = 192 / Math.tan(19.5 * Math.PI / 180), HOME = -Math.atan2(EYE[0] - TO[0], EYE[2] - TO[2]), FAR = Math.hypot(...EYE.map((v, i) => v - TO[i])), UP = Math.asin((EYE[1] - TO[1]) / FAR);
const MID = CAR.FWD, TY = TO[1] + CAR.RIDE, TX = TO[0] * Math.cos(HOME) + (TO[2] - MID) * Math.sin(HOME), TZ = -TO[0] * Math.sin(HOME) + (TO[2] - MID) * Math.cos(HOME), LIGHT = 1.08;      // (the car turns about the middle of its box, not of its axles; and its own nought is as high off the floor as it rides)
const calm = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches), { sin, cos, min, max, exp, round, atan, PI } = Math, frame = () => new Promise(r => requestAnimationFrame(() => r()));
// how big its picture is in a box this size, and how far below the middle it stands: room for the sign over it
const fit = (W, H) => { const p = min(W * 0.84, H * 1.02); return { p, f: F0 * p / 384, up: H * 0.09 }; };

const CSS = `.g3{position:absolute;inset:0;overflow:hidden;border-radius:inherit;cursor:grab;touch-action:none;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none;background:linear-gradient(#5d5a55,#44464f 34%,#20283f 46%,#2a2d38 52%,#1b2140)}.g3:active{cursor:grabbing}.g3 canvas{pointer-events:none}.g3 img{position:absolute;max-width:none;pointer-events:none;-webkit-user-drag:none;transition:opacity .28s}.g3.up img{opacity:0}.g3 .g3c{position:absolute;inset:0;overflow:hidden;pointer-events:none;opacity:0}.g3.up .g3c{opacity:1}`;
function css() { if (document.getElementById('g3-css')) return; const s = document.createElement('style'); s.id = 'g3-css'; s.textContent = CSS; document.head.appendChild(s); }

let root = null, img = null, hold = null, T = null, kit = null, want = null, S = null, making = null, run = 0, tries = 0, again = 0, raf = 0, gone = 0, last = 0, left = null;
const here = () => !!root && root.isConnected && root.offsetWidth > 0;
export function show(box, w, k) {
  if (!root) { css(); root = document.createElement('div'); root.className = 'g3'; root.setAttribute('role', 'img'); img = new Image(); img.alt = ''; img.draggable = false; img.decoding = 'sync'; hold = document.createElement('div'); hold.className = 'g3c'; root.append(hold, img); T = turner(root, { yaw: HOME, pitch: UP, lo: 0.03, hi: 0.60, far: 0.6, near: 4.5, turn: 0.0105, tilt: 0.0055 }); tries = 0; again = 0; want = null; }
  kit = k; if (root.parentNode !== box) box.append(root); const car = !want || want.car !== w.car; want = { ...w }; if (w.say) root.setAttribute('aria-label', w.say); gone = 0;
  if (car && !(S && S.up)) { if (img.src !== w.pic) img.src = w.pic; } place(); if (!raf) { last = 0; raf = requestAnimationFrame(tick); } if (S) S.dress(); else if (!making) make3();
}
// (the picture, where the car's about to be)
function place() { const W = root.clientWidth, H = root.clientHeight; if (!W || !H || (S && S.up)) return; const q = fit(W, H), h = q.p * 320 / 384; img.style.cssText = `width:${q.p}px;height:${h}px;left:${(W - q.p) / 2}px;top:${H / 2 + q.up + q.p * 8 / 384 - h / 2}px`; }
function tick(t) {
  raf = 0; if (!root) return; const dt = last ? max(0, t - last) / 1000 : 0; last = t;
  if (!here()) { if (!(kit.alive && kit.alive())) { gone = gone || t; if (t - gone > 160) { off(); return; } } } else { gone = 0; if (S && S.up) { T.step(dt); S.frame(min(0.05, dt)); } else { place(); if (!S && !making && tries < 4 && performance.now() > again) make3(); } }
  raf = requestAnimationFrame(tick);
}
export function off() { if (!root) return; cancelAnimationFrame(raf); raf = 0; run++; if (S) { const s = S; S = null; s.off(); } else if (kit && !kit.match) drop(); if (T) T.off(); root.remove(); root = img = hold = T = want = null; }
export const state = () => ({ open: !!root, up: !!(S && S.up), car: S ? S.car : '', busy: !!(making || (S && S.busy)), yaw: T ? T.yaw : 0, pitch: T ? T.pitch : 0, k: T ? T.k : 0, x: T ? T.x : 0, y: T ? T.y : 0, home: HOME, tilt: UP, still: !!T && T.still && !!S && S.up && !S.busy }), info = () => (S ? S.info() : left);

function make3() {
  tries++; const my = ++run, bye = () => my !== run || !root; making = (async () => {
    const turn = turns(); await frame(); await frame(); if (bye()) return;      // (the page first)
    let s = null; const taken = () => { again = performance.now() + 900; if (S === s) S = null; if (root) root.classList.remove('up'); if (s) s.off(); else if (my === run) run++; };
    const got = prefetch([want.car]), R = await buildRoom(turn, bye); if (!R) return; await got; if (bye()) { R.dispose(); return; } const L = kit.lend && await kit.lend(taken); if (!L) { R.dispose(); return; } if (bye() || L.over) { R.dispose(); L.back(); return; }
    s = stage(L, R, bye); S = s; await s.first();
  })().catch((e) => { console.warn('garage: no 3D', e); if (S && !S.up) { const s = S; S = null; s.off(); } }).then(() => { making = null; again = max(again, performance.now() + 900); if (!root && kit && !kit.match) drop(); });
}

const yawQ = (a) => [0, sin(a / 2), 0, cos(a / 2)];
function stage(L, R, bye) {
  const r = L.r, cv = L.cv, sc = new THREE.Scene(), cam = new THREE.PerspectiveCamera(40, 1, 0.05, 14), C = { x: 0, y: CAR.RIDE, z: 0, q: yawQ(HOME), vx: 0, vy: 0, vz: 0, steer: 0, on: true, burn: 0, out: 0 }, B = { x: BALL_AT[0], y: BALL_AT[1] + BALL_AT[3], z: BALL_AT[2], q: [0.18, 0.31, -0.12, 0.925] }, had = [r.info.memory.geometries, r.info.memory.textures, r.info.programs.length];
  let c = null, b = null, w = 0, h = 0, dpr = 0, cw = 0, grow = false, dead = false, fall = 0, fv = 0, N = 0, spin = 0, puffs = null, pFrom = null, pT = 1.6, tidyT = 3, ask = null; const near = new Set(); sc.add(R.mesh);
  const car = (id) => { const q = make(id, 0); looked(id); for (const m of q.obj.children) indoor(m.material); const U = q.obj.children[0].material.uniforms, u = U.uSide; if (U.uWho.value) U.uWho.value.userData.keep = true; if (u) { const s = q.obj.children[1].material; u.value.set(1, 0.72, 0.30); s.uniforms = { ...s.uniforms, uSide: { value: new THREE.Vector3(0.42, 0.27, 0.10) } }; } return q; };      // (nobody's side in here: brass)
  const toss = (q) => { if (q) q.dispose(true); }, aim = (W, H) => { const q = fit(W, H), p = T.pitch; cam.position.set(TX, TY + FAR * sin(p), TZ + FAR * cos(p)); cam.lookAt(TX, TY, TZ); cam.fov = 2 * atan(H / 2 / q.f) * 180 / PI; cam.aspect = W / H; T.view(cam, W, H, q.up); };
  const pose = (dt) => { R.yaw(T.yaw); const s = sin(T.yaw), k = cos(T.yaw); C.q = yawQ(T.yaw); C.x = -MID * s; C.z = -MID * k; C.steer += (max(-1, min(1, T.held || T.vel ? -T.vel * 0.5 : 0)) - C.steer) * (1 - exp(-dt * 7)); if (fall > 0 || fv) { fv -= 7 * dt; fall += fv * dt; if (fall <= 0) { fall = 0; C.vy = fv; fv = 0; } } C.on = fall <= 0; C.y = CAR.RIDE + fall; if (c) c.set(C, dt); C.vy = 0; };
  // your ball, a third of its size, on a tyre by the bench; and what comes out of the back of your car, a cough of it now and then
  const ballIn = (id) => { if (b && b.kind === id) return; const n = newBall(id); for (const m of n.obj.children) indoor(m.material); n.set(B); n.obj.scale.setScalar(BALL_AT[3] / BOWL.BR); if (b) { sc.remove(b.obj); b.dispose(); } b = n; sc.add(b.obj); };
  const cough = (dt) => { if (calm || !puffs) return; pT -= dt; if (puffs.parent !== sc) { if (pT > 0.6 || TRAIL.obj !== puffs) return; pFrom = puffs.parent; sc.add(puffs); } if (pT < 0.55 && pT > 0 && round(pT * 60) % 3 === 0) { const s = sin(T.yaw), k = cos(T.yaw), z = 0.60 + MID; for (const e of [-0.11, 0.11]) TRAIL.puff(me.trail || me.car, 0, -s * z + k * e, 0.17, -k * z - s * e, -s * 1.1, 0.35, -k * 1.1); } if (pT < 0) pT = 5.5; TRAIL.update(dt); };
  const sized = (W, H) => { let k = min(2, (window.devicePixelRatio || 1) * max(1, (kit && kit.z) || 1)); if (!L.fits(W * k, H * k)) { const q = min(cv.width / W, cv.height / H); if (q > k * 0.85) k = q; } return [Math.floor(W * k), Math.floor(H * k), k]; };
  const me = { up: false, car: '', busy: false, trail: '',
    draw(quiet) { const W = hold.clientWidth, H = hold.clientHeight; if (!W || !H || L.over) return false; let [pw, ph, k] = sized(W, H); if (!L.fits(pw, ph)) { if (!grow) { grow = true; L.room(pw, ph).then(() => { grow = false; }); } if (quiet) return false; k = min(cv.width / W, cv.height / H); pw = Math.floor(W * k); ph = Math.floor(H * k); }      // (turned round: a bigger canvas has to wait for the chip to catch up, and till it's there this one fills the box as well as it can)
     
      if (!quiet && cv.parentNode !== hold) hold.append(cv); if (W !== w || H !== h || k !== dpr || cv.width !== cw || cv.style.position !== 'absolute' || cv.style.width !== me.css) { w = W; h = H; dpr = k; cw = cv.width; Object.assign(cv.style, { position: 'absolute', left: '0', top: '0', width: cv.width / k + 'px', height: cv.height / k + 'px' }); me.css = cv.style.width; }
      aim(W, H); L.draw(sc, cam, pw, ph, LIGHT); N++; me.calls = r.info.render.calls; me.tri = r.info.render.triangles; return true; },
    frame(dt) { if (dead) return; if (!calm && !T.held && T.idle > 3.5 && T.k < 1.02 && !T.vel) spin = min(1, spin + dt * 0.5); else spin = 0; T.yaw += spin * 0.32 * dt; pose(dt); cough(dt); if (b && b.kind === 'plasma') b.set(B); me.draw(); if ((tidyT -= dt) < 0) { tidyT = 3; spare(kit && kit.match ? 6000 : 20000); } },
    async first() {
      let id; do { id = want.car; await prefetch([id]); if (bye() || dead) return; } while (id !== want.car); c = car(id); me.car = id; sc.add(c.obj); ballIn(want.ball); me.trail = want.trail; puffs = TRAIL.obj; pFrom = puffs.parent; sc.add(puffs); puffs.visible = true; pose(0); aim(64, 64); const no = () => bye() || dead;
      await onChip(r, sc, cam, no); if (no()) return; L.draw(sc, cam, 64, 64, LIGHT, true); await settled(r, 8000); if (no()) return;
      for (let i = 0; i < 40 && !me.draw(true); i++) { await frame(); if (no()) return; } await settled(r, 8000); if (no()) return; if (img.decode) await img.decode().catch(() => {}); if (no()) return;      // (the whole of it, once, where the page isn't waiting to show it)
      T.home(true); last = 0; me.up = true; me.draw(); root.classList.add('up'); me.dress(); if (kit.ahead !== false) next(); },
    // what's wanted now, in what's there: a car's got, made and drawn once into a dot, and it's in; the one before's there till then
    async dress() { if (!me.up || dead || !want) return; if (want.ball !== (b && b.kind)) ballIn(want.ball); if (want.trail !== me.trail) { me.trail = want.trail; pT = 0.6; } if (want.car === me.car || ask === want.car) return; const id = ask = want.car; me.busy = true;
      try { await prefetch([id]); if (dead || ask !== id) return; const n = car(id), old = c; try { if (n.obj.children[0].material.uniforms.uWho.value) for (const k of ['uWho', 'uPics']) { const t = n.obj.children[0].material.uniforms[k].value; if (t && t.image) r.initTexture(t); } n.set(C, 0); sc.add(n.obj); n.obj.visible = false; } catch (e) { toss(n); throw e; }
        await frame(); if (dead || ask !== id) { toss(n); return; } if (old) toss(old); n.obj.visible = true; c = n; me.car = id; if (!calm) { fall = 0.13; fv = 0; } if (T.k > 1.05) T.home(); pT = 0.9; if (kit.match) spare(6000); next(); } catch (e) { console.warn('garage: ' + id, e); } finally { if (ask === id) { ask = null; me.busy = false; if (!dead && want && want.car !== me.car && want.car !== id) me.dress(); } } },
    info() { const G = new Set(), X = new Set(); let g = 0, t = 0; sc.traverse(o => { if (o.geometry) G.add(o.geometry); for (const u of Object.values((o.material && o.material.uniforms) || {})) if (u.value && u.value.isTexture) X.add(u.value); }); for (const q of G) if (q !== R.mesh.geometry) { for (const a of Object.values(q.attributes)) g += a.count * a.itemSize * (a.array.BYTES_PER_ELEMENT || 4); if (q.index) g += q.index.count * q.index.array.BYTES_PER_ELEMENT; } for (const q of X) { const i = q.image || {}; if (!i.width || q.name === 'garage picture') continue; /* (the room's own is in R.bytes) */ t += i.width * i.height * 4 * (q.generateMipmaps ? 4 / 3 : 1); }
      return { draws: me.calls, tris: me.tri, frames: N, mb: +((R.bytes + g + t) / 1048576).toFixed(2), room: +(R.bytes / 1048576).toFixed(2), geos: r.info.memory.geometries - had[0], tex: r.info.memory.textures - had[1], programs: r.info.programs.length - had[2], box: [w, h], dots: [Math.floor(w * dpr), Math.floor(h * dpr)], canvas: [cv.width, cv.height] }; },
    off() { if (dead) return; dead = true; me.up = false; if (puffs && puffs.parent === sc) { sc.remove(puffs); puffs.visible = false; if (!kit || !kit.match) TRAIL.dispose(); else if (pFrom) pFrom.add(puffs); } toss(c); if (b) b.dispose(); R.dispose(); sc.clear(); c = b = null; if (kit && kit.match) spare(0); else drop(); left = { draws: 0, tris: 0, mb: 0, geos: r.info.memory.geometries - had[0], tex: r.info.memory.textures - had[1], programs: r.info.programs.length - had[2] }; if (!L.over) L.back(); } };
  // (the rest of this person's cars fetched, one at a time and no more than that, so a tap on one is that one there and then)
  async function next() { for (const id of garageOf(whose(me.car))) { if (id === me.car || near.has(id)) continue; await new Promise(q => setTimeout(q, near.size ? 300 : 1500)); if (dead || ask) return; near.add(id); await fetch(`./assets/salad/${id}.car?v=${MADE[id] || 0}`).then(q => q.arrayBuffer()).catch(() => {}); } }
  return me;
}

// THE GAME'S OWN RENDERER, while a page of the game's covers it (main.js fivesFrame draws nothing meanwhile): its canvas comes out from under the page into the box, and goes back where it was
export const ofGame = (r) => async (taken) => {
  const cv = r.domElement; for (const t = performance.now(); (!document.body.classList.contains('ready') || cv.style.display === 'none') && performance.now() - t < 30000;) await new Promise(q => setTimeout(q, 60));      // (still loading: it's busy)
  if (r.getContext().isContextLost() || cv.style.display === 'none') return null; const at = cv.parentNode, by = cv.nextSibling, lost = () => { taken(); }; cv.addEventListener('webglcontextlost', lost);
  return onLoan(r, null, () => { cv.removeEventListener('webglcontextlost', lost); cv.style.position = cv.style.left = cv.style.top = ''; const k = r.getPixelRatio(); if (cv.width !== Math.floor(innerWidth * k) || cv.height !== Math.floor(innerHeight * k)) r.setSize(innerWidth, innerHeight); else { cv.style.width = innerWidth + 'px'; cv.style.height = innerHeight + 'px'; } if (at) at.insertBefore(cv, by && by.parentNode === at ? by : null); });
};
