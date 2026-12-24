// THE SHOP'S SHOWCASE (Search & Destroy's buy screen, 2.31.358 on): the gun you're looking at, big, in a little studio
// of its own. Its own lights (a warm key from the front left, a cool fill from the right, a rim from behind that draws
// its outline, a soft sky-and-floor ambient), its own reflections (the game's small studio room, quality.js), its own
// backdrop (a gradient with a soft glow behind the gun and a pool of light on the floor) and a soft shadow under it: a
// gun looks the same in Lidl, the pub or Lewis's garden, whatever the map's light. Drawn by the game's own renderer:
// straight after the world while the shop fades in or out, and INSTEAD of the world while it's up (the shop covers the
// whole screen, so the map would only be drawn to be hidden). One gun and a handful of draws. Nothing is drawn once
// it's shut; the little studio is made once and kept (a model per gun, made the first time it's shown), so opening it
// again makes nothing new. Drag to turn it (the turning stops while you do and comes back gently after), pinch or the
// mouse wheel to zoom, RESET to put it back.
import * as THREE from 'three';
import { gunPreview, falloff, GUNS, HP, BLAST, blastKind } from './sndkit.js';
import { envMaps } from './quality.js';
import { gunReady, firstGuns } from './gunsahead.js';
import { wearCamo, myCamo } from './camos.js';

// THE ONE PREVIEW HOOK: the model the shop shows for a gun: the weapons' own asset system's preview (sndkit.js gunPreview:
// the gun's full-detail model, its level of detail held at the best). Whatever this returns is measured, framed, lit and
// turned the same way, so nothing below knows one gun from another
export function shopModel(id) { return gunPreview(id).object; }

const HERO = -Math.PI / 2 + 0.5;          // (a gun's best side to start on: its right, the muzzle off to the right and a little towards you)
const PITCH = 0.2, PMIN = -0.3, PMAX = 1.1;      // (the camera a little above it; dragged, from just under to nearly overhead)
const ZMIN = 0.8, ZMAX = 2.6;             // (pinched or the wheel: a little further off to well in close)
const SPIN = 0.42, HOLD = 1.5;            // (radians a second: round once in about 13s, lingering side on; a new gun held still for a second first)
const FOV = 22, DIST = 6;                 // (a longish lens, like a product shot: hardly any distortion; across the box's longer side)
const LEVEL = 0.14;                      // (the camera comes down this much as the gun turns to point at you: no tall end-on view)
const tanV = (aspect) => Math.tan(FOV * Math.PI / 360) / Math.max(1, aspect);      // (half the box's height, as an angle's tan)
const pitchAt = (p, yaw) => p - LEVEL * Math.cos(yaw) ** 2;
const FILL_X = 0.94, FILL_Y = 0.86;       // (the most of its box a gun covers, turned any way round)
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const _p = new THREE.Vector3(), _b = new THREE.Box3(), _sz = new THREE.Vector2(), _fitCam = new THREE.PerspectiveCamera(FOV, 1, 0.1, 50);

// ------------------------------------------------------------------ the studio (made once, kept for the page)
const BG_V = 'void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }';
// (in screen pixels: a gradient from the top down, a soft glow behind the gun with a touch of its own colour, a pool
// of light on the floor under it, darker towards the corners, and a speck of noise so the dark gradient never bands)
const BG_F = `uniform vec2 uRes, uC, uF, uFr; uniform float uR, uA; uniform vec3 uTop, uBot, uGlow, uAcc;
void main() {
  vec2 p = gl_FragCoord.xy, q = p / uRes;
  vec3 c = mix(uBot, uTop, smoothstep(0.0, 1.0, q.y));
  float d = length((p - uC) / uR), g = exp(-d * d * 1.7);
  c += uGlow * g + uAcc * g * 0.16;
  float f = length((p - uF) / uFr); c += vec3(0.055, 0.05, 0.07) * exp(-f * f * 2.2);
  vec2 v = q - 0.5; c *= 1.0 - dot(v, v) * 0.7;
  c += (fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) / 255.0;
  gl_FragColor = vec4(c, uA);
}`;
let S = null;
function studio() {
  if (S) return S;
  const scene = new THREE.Scene(); scene.name = 'shop showcase';
  const cam = new THREE.PerspectiveCamera(FOV, 1, 0.1, 60);
  // (the lights stay put with the camera: the gun turns, the lighting doesn't. Each shines from where it is towards the middle)
  const key = new THREE.DirectionalLight(0xfff0dc, 2.7); key.position.set(-2.4, 3.3, 3.2);
  const fill = new THREE.DirectionalLight(0xd6e2ff, 0.85); fill.position.set(3.2, 0.5, 2.2);
  const rim = new THREE.DirectionalLight(0xf4f0ff, 2.4); rim.position.set(1.2, 2.4, -3.8);
  const amb = new THREE.HemisphereLight(0xc9ccff, 0x3b2c46, 1.35);
  scene.add(key, fill, rim, amb);
  const env = envMaps(); if (env) { scene.environment = env.pmrem; scene.environmentIntensity = 0.9; }      // (for any gun made of the game's standard materials)
  // the gun on a turntable (yaw), the turntable tipped over (roll) when a tall box has more room corner to corner than
  // across; the floor under it (its shadow) turns with it but never tips
  const tilt = new THREE.Group(); tilt.name = 'tilt'; scene.add(tilt); const spin = new THREE.Group(); spin.name = 'turntable'; tilt.add(spin);
  const floor = new THREE.Group(); floor.name = 'floor'; scene.add(floor);
  // the soft shadow under it: a dark blur the length and width of the gun, and a fainter wide one round that
  const cv = document.createElement('canvas'); cv.width = cv.height = 64; const g = cv.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(0.45, 'rgba(0,0,0,0.55)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  const blob = new THREE.CanvasTexture(cv); blob.colorSpace = THREE.SRGBColorSpace;
  const shMat = (o) => new THREE.MeshBasicMaterial({ color: 0x05030a, map: blob, transparent: true, opacity: o, depthWrite: false, toneMapped: false });
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), shMat(0.62)), halo = new THREE.Mesh(shadow.geometry, shMat(0.3));
  for (const m of [shadow, halo]) { m.rotation.x = -Math.PI / 2; m.renderOrder = -1; m.frustumCulled = false; floor.add(m); }
  // the backdrop: one triangle pair over the whole screen, drawn first (its own little scene: never cut to the gun's box)
  const bgMat = new THREE.ShaderMaterial({ vertexShader: BG_V, fragmentShader: BG_F, transparent: true, depthTest: false, depthWrite: false, toneMapped: false,
    uniforms: { uRes: { value: new THREE.Vector2(1, 1) }, uC: { value: new THREE.Vector2() }, uF: { value: new THREE.Vector2() }, uFr: { value: new THREE.Vector2(1, 1) }, uR: { value: 1 }, uA: { value: 0 },
      uTop: { value: new THREE.Color(0x1f1638) }, uBot: { value: new THREE.Color(0x0a0714) }, uGlow: { value: new THREE.Color(0x2e2846) }, uAcc: { value: new THREE.Color(0) } } });
  for (const k of ['uTop', 'uBot', 'uGlow']) { const c = bgMat.uniforms[k].value; c.setRGB(...c.toArray().map(v => Math.pow(v, 1 / 2.2)));      /* (the shader writes straight to the screen: the colours as they're seen) */ }
  const bg = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), bgMat); bg.frustumCulled = false; const bgScene = new THREE.Scene(); bgScene.add(bg);
  S = { scene, cam, tilt, spin, floor, shadow, halo, bgScene, bgMat, models: new Map(), mats: new Map(), cur: null, id: null,
    want: false, vis: 0, pop: 1, dir: 0, yaw: HERO, pitch: PITCH, zoom: 1, tZoom: 1, roll: 0, vel: 0, drag: false, idle: 9, home: false, moves: [],
    rect: null, fit: null, W: 1, H: 1, acc: new THREE.Color(0), tAcc: new THREE.Color(0), frames: 0, made: 0 };
  return S;
}
// (the shop's own copy of a shiny material: the studio's reflections in it. Kept, one per material, so no new shader each time)
function shopMat(m) {
  if (!m || !m.isMeshPhongMaterial || m.envMap) return m; const env = envMaps(); if (!env || !env.cube) return m;
  let c = S.mats.get(m.uuid); if (c) return c;
  c = m.clone(); c.envMap = env.cube; c.combine = THREE.MixOperation; c.reflectivity = 0.14; c.name = (m.name || 'gun') + ' (shop)'; S.mats.set(m.uuid, c); return c;
}
// a gun's model for the shop: made once (per gun and per look: FOOD WEAPONS or not), measured round its middle
// (what the shop holds: its studio and every gun it's made, each geometry and texture counted once: tests, nothing made twice)
function held() {
  const g = new Set(), t = new Set(), see = (o) => o.traverse((n) => { if (n.geometry) g.add(n.geometry); for (const m of [].concat(n.material || [])) for (const v of Object.values(m)) if (v && v.isTexture) t.add(v); });
  see(S.scene); see(S.bgScene); for (const M of S.models.values()) see(M.wrap); return { geos: g.size, texs: t.size };
}
function prep(id) {
  const k = id; let M = S.models.get(k); if (M) { wearCamo(M.gun, myCamo(id)); return M; }
  const g = shopModel(id), gun = g.children[0]; g.position.set(0, 0, 0); g.rotation.set(0, 0, 0); g.scale.set(1, 1, 1); g.updateMatrixWorld(true);
  const box = new THREE.Box3(), shown = (o) => { for (let q = o; q; q = q.parent) if (!q.visible) return false; return true; };
  g.traverse(o => { if (!o.isMesh || !o.geometry || o.name === 'addon' || !shown(o)) return; if (!o.geometry.boundingBox) o.geometry.computeBoundingBox(); _b.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld); box.union(_b);
    o.material = Array.isArray(o.material) ? o.material.map(shopMat) : shopMat(o.material); o.castShadow = o.receiveShadow = false; });
  if (box.isEmpty()) box.set(new THREE.Vector3(-0.1, -0.1, -0.1), new THREE.Vector3(0.1, 0.1, 0.1));
  const ctr = box.getCenter(new THREE.Vector3()), size = box.getSize(new THREE.Vector3()), h = size.clone().multiplyScalar(0.5);
  g.position.copy(ctr).negate(); const wrap = new THREE.Group(); wrap.name = 'shop ' + id; wrap.add(g);
  const corners = []; for (let i = 0; i < 8; i++) corners.push(new THREE.Vector3(i & 1 ? h.x : -h.x, i & 2 ? h.y : -h.y, i & 4 ? h.z : -h.z));
  M = { k, id, wrap, gun, size, corners, fits: new Map(), best: new Map() }; S.models.set(k, M); S.made++; return M;
}
// how big a gun can be drawn in a box of this shape, tipped over by roll: every corner of it, turned all the way round,
// inside the box (with the camera a little above, through its real perspective: the near end of a long gun turned
// towards you included). And how far below its middle its lowest corner can get (for the floor), per unit of size
function fitAt(M, aspect, roll) {
  const key = Math.round(aspect * 50) * 1000 + Math.round(roll * 180 / Math.PI); let f = M.fits.get(key); if (f) return f; if (M.fits.size > 400) M.fits.clear();
  _fitCam.aspect = aspect; _fitCam.fov = 2 * Math.atan(tanV(aspect)) * 180 / Math.PI; _fitCam.zoom = 1; _fitCam.clearViewOffset(); _fitCam.updateProjectionMatrix();
  const cr = Math.cos(roll), sr = Math.sin(roll); let s = 1.6 / Math.max(M.size.x, M.size.y, M.size.z, 0.05), low = 0;
  for (let it = 0; it < 3; it++) { let mx = 1e-4, my = 1e-4;
    for (let a = 0; a < 24; a++) { const yw = a / 24 * Math.PI * 2, cy = Math.cos(yw), sy = Math.sin(yw), pe = pitchAt(PITCH, yw);
      _fitCam.position.set(0, Math.sin(pe) * DIST, Math.cos(pe) * DIST); _fitCam.lookAt(0, 0, 0); _fitCam.updateMatrixWorld(true);
      for (const c of M.corners) { const x = c.x * cy + c.z * sy, z = -c.x * sy + c.z * cy, X = x * cr - c.y * sr, Y = x * sr + c.y * cr; if (it === 0) low = Math.min(low, Y);
        _p.set(X * s, Y * s, z * s).project(_fitCam); mx = Math.max(mx, Math.abs(_p.x)); my = Math.max(my, Math.abs(_p.y)); } }
    s *= Math.min(FILL_X / mx, FILL_Y / my); }
  f = { s, low }; M.fits.set(key, f); return f;
}
// the best tip for a box of this shape: none, unless laying the gun corner to corner makes it at least an eighth bigger
// (a long gun in a tall box: INSPECT on an upright phone)
function bestRoll(M, aspect) {
  const key = Math.round(aspect * 50); let r = M.best.get(key); if (r !== undefined) return r;
  const s0 = fitAt(M, aspect, 0).s; let bs = s0 * 1.12; r = 0;
  for (let d = 10; d <= 60; d += 10) { const f = fitAt(M, aspect, d * Math.PI / 180); if (f.s > bs) { bs = f.s; r = d * Math.PI / 180; } }
  M.best.set(key, r); return r;
}
const ease = (t) => 1 - Math.pow(1 - t, 3), back = (t) => { const c = 1.6; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };

export const SHOP = {
  // up (or going), and which gun. dir: -1 / 1 when it's browsed to (it swings in from that side)
  open() { studio(); S.want = true; S.pop = 0; S.dir = 0; S.yaw = HERO; S.pitch = S.pitchT = PITCH; S.zoom = S.tZoom = 1; S.vel = 0; S.home = false; S.idle = HOLD; S.drag = false; },      // (each time: the gun on its best side, popping in)
  close() { if (S) { S.want = false; S.drag = false; } },
  show(id, dir = 0) {
    studio(); if (!id) return; const M = prep(id); if (S.cur === M) return;
    if (S.cur) S.spin.remove(S.cur.wrap); S.cur = M; S.id = id; S.spin.add(M.wrap); S.pop = 0; S.dir = dir;
    S.yaw = HERO; S.home = false; S.vel = 0; S.idle = HOLD; S.tZoom = 1; S.pitchT = PITCH;      // (each gun starts on its best side, framed to fit, held there a moment)
  },
  accent(col) { studio(); try { S.tAcc.set(col || 0); } catch (e) { S.tAcc.set(0); } },
  // the box on the screen it's drawn in (scissored to it) and the part of that the gun is fitted into (CSS pixels, from
  // the canvas's top left), and the canvas's own size. A new box (INSPECT, the screen turned) is eased to, not jumped to,
  // unless snap is set (the shop opening)
  place(rect, fit, W, H, snap) {
    studio(); S.rectT = { ...rect }; S.fitT = { ...fit }; S.W = Math.max(1, W); S.H = Math.max(1, H);
    if (snap || !S.rect || !S.fit) { S.rect = { ...rect }; S.fit = { ...fit }; S.rollSnap = true; }
  },
  // ---- the hands on it: a drag turns it (and tips it up or down), a pinch or the wheel zooms, RESET puts it back
  grab() { if (!S) return; S.drag = true; S.home = false; S.vel = 0; S.idle = 0; S.moves.length = 0; },
  drag(dx, dy, t = performance.now()) {
    if (!S) return; S.drag = true; S.idle = 0; const a = dx * 0.0105; S.yaw += a; S.pitch = clamp(S.pitch + dy * 0.0062, PMIN, PMAX); S.pitchT = S.pitch;
    S.moves.push([t, a]); while (S.moves.length && t - S.moves[0][0] > 90) S.moves.shift();
  },
  release(t = performance.now()) {
    if (!S) return; S.drag = false; S.idle = 0; const m = S.moves.filter(q => t - q[0] < 90), span = m.length > 1 ? (m[m.length - 1][0] - m[0][0]) / 1000 : 0;
    S.vel = span > 0.012 ? clamp(m.slice(1).reduce((s, q) => s + q[1], 0) / span, -9, 9) : 0; S.moves.length = 0; S.pitchT = PITCH;      // (let go moving, it carries on turning a moment: a flick)
  },
  zoomBy(f) { if (!S || !(f > 0)) return; S.tZoom = clamp(S.tZoom * f, ZMIN, ZMAX); S.idle = Math.min(S.idle, 0.5); },
  zoomTo(z) { if (!S) return; S.tZoom = clamp(z, ZMIN, ZMAX); S.idle = Math.min(S.idle, 0.5); },
  get zoomNow() { return S ? S.tZoom : 1; },
  reset() { if (!S) return; const t = HERO + Math.round((S.yaw - HERO) / (Math.PI * 2)) * Math.PI * 2; S.homeTo = t; S.home = true; S.vel = 0; S.tZoom = 1; S.pitchT = PITCH; S.idle = 1.2; },
  // ---- every frame (the game's clock): the fade, the turning, the zoom, a new gun swinging in
  tick(dt) {
    if (!S) return; dt = Math.min(Math.max(dt || 0, 0), 0.1);
    S.vis = clamp(S.vis + (S.want ? dt / 0.16 : -dt / 0.13), 0, 1); if (!S.want && S.vis <= 0) return;
    if (S.pop < 1) S.pop = Math.min(1, S.pop + dt / 0.28);
    if (!S.drag) { S.idle += dt; S.vel *= Math.exp(-dt * 3.2); if (Math.abs(S.vel) < 0.01) S.vel = 0;
      if (S.home) { const k = 1 - Math.exp(-dt * 9); S.yaw += (S.homeTo - S.yaw) * k; if (Math.abs(S.homeTo - S.yaw) < 0.004) { S.yaw = S.homeTo; S.home = false; } }
      else S.yaw += (S.vel + SPIN * (0.4 + 1.5 * Math.cos(S.yaw) ** 2) * smooth(2.4, 3.6, S.idle)) * dt;      // (the turning comes back gently a few seconds after you let go; slow past its sides, quicker end on)
      if (S.idle > 2.4 || S.home) S.pitch += ((S.pitchT ?? PITCH) - S.pitch) * (1 - Math.exp(-dt * (S.home ? 9 : 2.5))); }
    S.zoom += (S.tZoom - S.zoom) * (1 - Math.exp(-dt * 12));
    S.acc.lerp(S.tAcc, 1 - Math.exp(-dt * 8));
    if (S.cur && S.fitT) { const rT = bestRoll(S.cur, S.fitT.w / Math.max(S.fitT.h, 1)); if (S.rollSnap) { S.roll = rT; S.rollSnap = false; } else { S.roll += (rT - S.roll) * (1 - Math.exp(-dt * 9)); if (Math.abs(rT - S.roll) < 0.002) S.roll = rT; } }
    if (S.rect && S.rectT) { const k = 1 - Math.exp(-dt * 16);
      for (const [c, t] of [[S.rect, S.rectT], [S.fit, S.fitT]]) for (const q of ['x', 'y', 'w', 'h']) { c[q] += (t[q] - c[q]) * k; if (Math.abs(t[q] - c[q]) < 0.5) c[q] = t[q]; } }
  },
  // 0: nothing of it on the screen; 1: it covers the screen (the world isn't drawn); in between: fading in or out
  level() { return S && S.cur ? (S.want || S.vis > 0 ? (S.want && S.vis >= 1 ? 1 : Math.max(S.vis, 0.001)) : 0) : 0; },
  // draw it: the backdrop over the whole screen (faded over the world if over is set), then the gun in its box
  draw(r, over) {
    if (!S || !S.cur || !S.rect || !S.fit || S.vis <= 0) return false;
    r.getSize(_sz); S.W = Math.max(1, _sz.x); S.H = Math.max(1, _sz.y);      // (the canvas as it is now)
    const R = S.rect, F = S.fit, W = S.W, H = S.H, a = ease(S.vis), M = S.cur, pr = r.getPixelRatio();
    // the camera: its middle on the middle of the gun's box, that box's longer side its field of view (setViewOffset: the
    // whole canvas is the picture, only the box's centre and size count), turned round the gun at the angle dragged (and a
    // little lower as it points at you)
    const cx = F.x + F.w / 2, cy = F.y + F.h / 2, FW = 2 * Math.max(cx, W - cx, 1), FH = 2 * Math.max(cy, H - cy, 1), cam = S.cam;
    const asp = F.w / Math.max(F.h, 1), yaw = S.yaw - (S.pop < 1 ? S.dir * 0.55 * (1 - ease(S.pop)) : 0), pe = pitchAt(S.pitch, yaw);
    cam.fov = clamp(2 * Math.atan(tanV(asp) * FH / Math.max(F.h, 8)) * 180 / Math.PI, 1, 175); cam.aspect = FW / FH; cam.zoom = S.zoom;
    cam.setViewOffset(FW, FH, FW / 2 - cx, FH / 2 - cy, W, H); cam.position.set(0, Math.sin(pe) * DIST, Math.cos(pe) * DIST); cam.lookAt(0, 0, 0); cam.updateMatrixWorld(true);
    const f = fitAt(M, asp, S.roll), s = f.s, p = S.pop < 1 ? back(S.pop) : 1, sc = s * (0.84 + 0.16 * p);
    M.wrap.scale.setScalar(sc); M.wrap.position.set(0, 0, 0); S.tilt.rotation.set(0, 0, S.roll); S.spin.rotation.set(0, yaw, 0); S.floor.rotation.set(0, yaw, 0);
    // the shadow: on the floor just under its lowest point, its shape following the gun's (shorter, the gun tipped over)
    const cr = Math.cos(S.roll), fy = f.low * s - Math.max(M.size.x, M.size.y, M.size.z) * s * 0.06, ln = M.size.z * sc * (0.3 + 0.7 * cr);
    S.shadow.material.opacity = 0.62 * (0.5 + 0.5 * cr);         // (tipped up off the floor: a softer, shorter one)
    S.shadow.position.set(0, fy, 0); S.shadow.scale.set(M.size.x * sc * 1.5 + 0.08, ln * 1.06 + 0.08, 1); S.halo.position.set(0, fy - 0.001, 0); S.halo.scale.set(M.size.x * sc * 3.4 + 0.5, ln * 1.5 + 0.5, 1);
    // the backdrop's glow behind the gun's box, and the light on the floor under it
    const U = S.bgMat.uniforms, bw = Math.round(W * pr), bh = Math.round(H * pr); U.uRes.value.set(bw, bh); U.uA.value = a;
    U.uC.value.set(cx * pr, (H - cy) * pr); U.uR.value = Math.max(F.w, F.h) * 0.62 * pr;
    _p.set(0, fy, 0).project(cam); U.uF.value.set((_p.x + 1) / 2 * bw, (_p.y + 1) / 2 * bh); U.uFr.value.set(F.w * 0.52 * pr, Math.max(F.h * 0.1, 18) * pr);
    U.uAcc.value.copy(S.acc);
    const ac = r.autoClear, ex = r.toneMappingExposure, rt = r.getRenderTarget(); r.setRenderTarget(null); r.autoClear = false;
    try {
      if (over) r.clearDepth(); else r.clear(true, true, true);
      r.render(S.bgScene, cam);
      if (S.want) { const x = Math.round(R.x), y = Math.round(R.y), w = Math.round(R.w), h = Math.round(R.h); r.toneMappingExposure = 1; r.setScissorTest(true); r.setScissor(x, H - y - h, w, h); r.clearDepth(); r.render(S.scene, cam); }      // (going away: just the backdrop fading)
    } finally { r.setScissorTest(false); r.autoClear = ac; r.toneMappingExposure = ex; r.setRenderTarget(rt); }
    S.frames++; return true;
  },
  // build its shaders before the shop's ever opened (the mode's start), off the main thread where the browser can: no
  // stutter the first time it comes up
  // Every gun's model is made here too (each kind of material it has gets its shader, in the studio's light: the
  // remodelled guns' own material and the others' shop copy), so browsing never waits on one either
  warm(r) {
    studio(); if (!r || S.warmed) return; S.warmed = true;
    const build = (W) => { const done = () => { for (const o of [...W.children]) W.remove(o); };      // (one the shop shows meanwhile has moved to the turntable already)
      try { (r.compileAsync ? r.compileAsync(W, S.cam, S.scene) : (r.compile(W, S.cam, S.scene), Promise.resolve())).then(done, done); } catch (e) { done(); } };
    try { if (r.compileAsync) { r.compileAsync(S.scene, S.cam).catch(() => {}); r.compileAsync(S.bgScene, S.cam).catch(() => {}); } else { r.compile(S.scene, S.cam); r.compile(S.bgScene, S.cam); } } catch (e) {}
    // (a gun at a time, each once it's been made (gunsahead.js), in a scene of its own lit by the studio's: never drawn)
    (async () => { for (const id of [...new Set([...firstGuns(), ...GUNS.map(G => G.id)])]) { await gunReady(id); await new Promise(f => setTimeout(f, 30)); const M = prep(id); if (!M.wrap.parent) { const W = new THREE.Scene(); W.add(M.wrap); build(W); } } })().catch((e) => console.warn('shop warm', e));
  },
  // (the tests and the developer's numbers)
  stats() { return S ? { vis: +S.vis.toFixed(3), want: S.want, id: S.id, frames: S.frames, models: S.models.size, made: S.made, mats: S.mats.size, ...held(), yaw: +S.yaw.toFixed(3), pitch: +S.pitch.toFixed(3), zoom: +S.zoom.toFixed(3), tZoom: S.tZoom, idle: +S.idle.toFixed(2), drag: S.drag, vel: +S.vel.toFixed(3), roll: +S.roll.toFixed(3), pop: S.pop, rect: S.rect, fit: S.fit } : null; },
  // where the gun's box corners land on the screen now (CSS pixels): the tests check it's inside its box
  screenBox() {
    if (!S || !S.cur || !S.fit) return null; const M = S.cur; M.wrap.updateMatrixWorld(true); S.cam.updateMatrixWorld(true); let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    for (const c of M.corners) { _p.copy(c).applyMatrix4(M.wrap.matrixWorld).project(S.cam); const x = (_p.x + 1) / 2 * S.W, y = (1 - _p.y) / 2 * S.H; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    return [x0, y0, x1, y1].map(v => Math.round(v));
  },
  HERO, PITCH,
};

// ------------------------------------------------------------------ a gun's numbers, for the shop
// Straight from its stats (sndkit.js GUNS) and the game's own damage-over-distance (falloff): nothing made up, nothing
// copied. Every bar is on the same scale for every gun (full = the best of any gun at it).
//   DAMAGE: one shot close up (a shotgun's pellets together; a launcher's blast)
//   FIRE RATE: rounds a minute
//   RANGE: how far it still does at least half its damage (a launcher or a bow: as far as it reaches; nothing drops off)
//   MOBILITY: how fast you walk with it out, against walking with nothing
//   MAGAZINE: rounds in it, and spare
export function gunRange(G) {
  if (G.proj) return G.range; let r = 0; for (let d = 0; d <= G.range; d += 0.5) { if (falloff(G, d) >= 0.5) r = d; else break; } return Math.round(r);
}
const dmgOf = (G) => blastKind(G) ? HP : G.dmg * G.pellets;      // (a rocket or a grenade on you: a kill, sndkit BLAST)
let TOP = null;
const tops = () => TOP || (TOP = { dmg: Math.max(...GUNS.map(dmgOf)), rpm: Math.max(...GUNS.map(G => 60 / G.rate)), rng: Math.max(...GUNS.map(gunRange)), mag: Math.max(...GUNS.map(G => G.mag)), mv0: Math.min(...GUNS.map(G => G.move)), mv1: Math.max(...GUNS.map(G => G.move)) });
export function gunSheet(G) {
  const T = tops(), rpm = Math.round(60 / G.rate), rng = gunRange(G), d = dmgOf(G);
  return [
    { k: 'dmg', n: 'DAMAGE', v: d / T.dmg, t: G.pellets > 1 ? `${G.dmg}×${G.pellets}` : String(d) },
    { k: 'rate', n: 'FIRE RATE', v: rpm / T.rpm, t: `${rpm} RPM` },
    { k: 'range', n: 'RANGE', v: rng / T.rng, t: `${rng} m` },
    { k: 'move', n: 'MOBILITY', v: 0.12 + 0.88 * (G.move - T.mv0) / Math.max(0.01, T.mv1 - T.mv0), t: `${Math.round(G.move * 100)}%` },
    { k: 'mag', n: 'MAGAZINE', v: Math.max(0.03, G.mag / T.mag), t: `${G.mag} / ${G.reserve}` },
  ];
}
// what sets it apart, in a few words: only what its stats say AND the game does with them (its kind if that's more than
// its type, its fire modes, a blast, a bolt on an arc, a flame, a scope, its reload: a shell at a time, EACH). (Not its
// pen: nothing goes through walls in the game, whatever GUNS says)
export function gunTraits(G) {
  const t = [];
  if (G.kind && G.kind !== G.type) t.push(G.kind);
  if (G.modes && G.modes.length) t.push(G.modes.map(m => m.toUpperCase()).join(' / '));
  const B = BLAST[blastKind(G)]; if (B) t.push(`KILLS WITHIN ${B.kill} m`, `BLAST ${B.r} m`); if (G.proj && G.proj.bolt) t.push('BOLT ON AN ARC');
  if (G.flame) t.push('FLAME SPRAY'); if (G.scope) t.push('SCOPE');
  t.push(`RELOAD ${G.reload}s${G.rtype === 'shell' && G.mag > 1 ? ' EACH' : ''}`);
  return t;
}
