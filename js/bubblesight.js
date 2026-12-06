// SPEECH BUBBLES ONLY FOR PEOPLE YOU CAN SEE (2.31.259; the owner, on an iPhone in Ian's garden: two bubbles floated
// over the back of the house with nobody there, their talkers on the far side of the wall). A bubble is drawn over
// everything (no depth test, so a ceiling or a lamp never cuts a piece out of it), so whether its speaker's in sight is
// worked out here, every frame, for the camera it was last drawn for (yours, a film shot's, each eye of a headset):
//  - their head on the screen (off the screen, or behind you: no bubble);
//  - a line from that eye to the top and to the middle of their head, a few times a second, against the level's solid
//    boxes (its colliders and its angled walls' boxes, filed in a 2m grid): both blocked, they're behind something;
//  - and their body drawn at all (a Prop Hunt hider, someone benched, an Imposter ghost: no bubble giving them away).
// HYSTERESIS: 0.1s in sight before it comes up, 0.35s out of sight before it goes (a head at a doorway's edge, or bobbing
// over a counter, doesn't flicker), and it fades in and out (BUBBLE_FADE), never pops.
// WHERE IT SITS (2.31.262, the owner's call, drawn on a shot): always at the same spot just over the speaker's head (over a
// player's name tag), its tail's tip about half its height over their hair. It never moves for anything: the HUD's
// buttons and panels are drawn over it (the page's HUD is over the game's canvas; the 3D notes, the banner, the attack
// card and the floating words, are drawn after it), and bubbles may overlap each other, the nearest speaker's on top.
// THE TAIL is two wedges of its own (its border colour, then its fill), from the bubble's bottom edge to that spot.
// Each bubble's wedges are drawn straight after it, nearer bubbles after further ones (renderOrder, set here), in an
// order that only changes when one's clearly nearer (SORT_SLACK): two about as far off never flicker over each other.
import * as THREE from 'three';

export const BUBBLE_FADE = 0.2;      // (seconds to fade in or out)
const SHOW_AFTER = 0.1, HIDE_AFTER = 0.35, LOOK_EVERY = 0.12, SORT_SLACK = 0.3;

// ---- its words: Arial Black, or plain Arial's bold where there's none (an iPhone). Never the game's sign font's next
// choices: an iPhone has neither Arial Black nor Impact, and asked for the heaviest Helvetica Neue it gives its Condensed
// Black, the squashed, smeared-looking letters in the owner's shot (2.31.259)
export const BUBBLE_FONT = '"Arial Black", Arial, sans-serif';
// ---- the bubble's picture (character.js drawBubble), in its own pixels: the box in the middle of a 1024 x 420 picture
export const BUB_W = 1024, BUB_H = 420;
export const BOX = { x: 20, y: 19, w: 984, h: 382 };      // (its middle is the picture's middle: the sprite's own spot)
export const BOX_FW = BOX.w / BUB_W, BOX_FH = BOX.h / BUB_H;      // (its share of the sprite's width and height: main.js's boxes on the screen)
export const TIP_GAP = 346;      // (the tail's tip, this many of its pixels below the bubble's middle: a short tail, as the owner drew it (2.31.262): the box about its own height over the head, the tip half way down)
const EDGE = BOX.h / 2, BORDER = 10;      // (the border's middle line, below the middle; its width)

// ---- the level's solid boxes, filed in a grid
const CELL = 2, PAD = 0.6;
let G = null;
export function sightReset() { G = null; }      // (at a game's end: the cache holds the level)
function grid(room) {
  const cols = room.colliders || [], sw = room.shotWalls || [], key = cols.length * 100003 + sw.length;
  if (G && G.room === room && G.key === key) return G;
  const all = [], B = [], cells = new Map(), big = [];
  for (const c of cols) all.push(c); for (const c of sw) all.push(c);
  for (const c of all) { if (!c || !c.min || !c.max || !(c.max.y > 0.5)) continue;      // (down at the floor: can't hide anyone's head)
    const i = B.length / 6; B.push(c.min.x, c.min.y, c.min.z, c.max.x, c.max.y, c.max.z);
    const x0 = Math.floor((c.min.x - PAD) / CELL), x1 = Math.floor((c.max.x + PAD) / CELL), z0 = Math.floor((c.min.z - PAD) / CELL), z1 = Math.floor((c.max.z + PAD) / CELL);
    if ((x1 - x0 + 1) * (z1 - z0 + 1) > 400) { big.push(i); continue; }      // (a huge one: looked at every time)
    for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) { const k = x * 65536 + z; let l = cells.get(k); if (!l) cells.set(k, l = []); l.push(i); } }
  G = { room, key, B: new Float32Array(B), n: B.length / 6, cells, big, mark: new Uint32Array(B.length / 6), q: 0 };
  return G;
}
// (one axis of a ray-box test: narrows the span S of the line that's inside the box; false once it's empty)
const S = new Float64Array(2);
function slab(o, d, mn, mx) {
  if (Math.abs(d) < 1e-9) return o >= mn && o <= mx;
  let ta = (mn - o) / d, tb = (mx - o) / d; if (ta > tb) { const t = ta; ta = tb; tb = t; }
  if (ta > S[0]) S[0] = ta; if (tb < S[1]) S[1] = tb; return S[0] <= S[1];
}
// is the line from a to b clear of the level's solid boxes? (the last `trim` metres before b don't count: a head
// against a wall isn't behind it; a box either end is inside doesn't count: a camera backed into a wall, a head in a shelf)
export function sightClear(room, a, b, trim = 0.15) {
  if (!room) return true; const g = grid(room); if (!g.n) return true;
  const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, L = Math.hypot(dx, dy, dz); if (!(L > trim + 0.05) || L > 500) return true;      // (NaN, or across the map: no walk)
  const ix = dx / L, iy = dy / L, iz = dz / L, tmax = L - trim, B = g.B;
  if (++g.q > 4e9) { g.q = 1; g.mark.fill(0); } const q = g.q;
  const hit = (i) => { if (g.mark[i] === q) return false; g.mark[i] = q; const o = i * 6;
    const mnx = B[o], mny = B[o + 1], mnz = B[o + 2], mxx = B[o + 3], mxy = B[o + 4], mxz = B[o + 5];
    if (a.x > mnx && a.x < mxx && a.y > mny && a.y < mxy && a.z > mnz && a.z < mxz) return false;
    if (b.x > mnx && b.x < mxx && b.y > mny && b.y < mxy && b.z > mnz && b.z < mxz) return false;
    S[0] = 0; S[1] = tmax;
    return slab(a.x, ix, mnx, mxx) && slab(a.y, iy, mny, mxy) && slab(a.z, iz, mnz, mxz); };
  for (const i of g.big) if (hit(i)) return false;
  let last = null;
  for (let t = 0; ; t += CELL * 0.5) { const tt = Math.min(t, tmax), k = Math.floor((a.x + ix * tt) / CELL) * 65536 + Math.floor((a.z + iz * tt) / CELL);
    if (k !== last) { last = k; const l = g.cells.get(k); if (l) for (const i of l) if (hit(i)) return false; }
    if (tt >= tmax) break; }
  return true;
}

// ---- the tail: two wedges, each a triangle drawn by stretching one shared triangle to fit (its matrix, set as the
// bubble's drawn, so it follows that camera exactly: each eye of a headset, a film shot)
const TRI = new THREE.BufferGeometry(); TRI.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 0, 1, 0], 3)); TRI.userData.keep = true; TRI.userData.keepCPU = true;
const _R = new THREE.Vector3(), _U = new THREE.Vector3(), _F = new THREE.Vector3(), _P = new THREE.Vector3(), _bc = new THREE.Vector3(), _o = new THREE.Vector3(), _y = new THREE.Vector3(), _ap = new THREE.Vector3(), _ob = new THREE.Vector3();
function wedge() {
  const m = new THREE.Mesh(TRI, new THREE.MeshBasicMaterial({ transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide }));
  m.matrixAutoUpdate = false; m.matrixWorldAutoUpdate = false; m.frustumCulled = false; m.raycast = () => {}; m.name = 'speech bubble tail';
  m.onBeforeRender = (r) => { const b = m.parent; m.material.opacity = b && b.userData.tailAt === r.info.render.frame ? b.material.opacity : 0; };      // (only once the bubble's placed it for this picture: a bubble off the screen isn't drawn, nor placed)
  return m;
}
export function addTail(bub) {
  const o = wedge(), i = wedge(); bub.add(o, i); bub.userData.tail = [o, i];
  const r = bub.renderOrder || 12; o.renderOrder = r + 0.001; i.renderOrder = r + 0.002;      // (straight after the bubble from the start, before bubbleSight sorts them)
  return bub.userData.tail;
}
// its colours: [border, fill]
export function tailColours(bub, border, fill) { const t = bub.userData.tail; if (!t) return; t[0].material.color.set(border); t[1].material.color.set(fill); }
const setTri = (m, O, X, Y) => { m.matrixWorld.set(X.x, Y.x, _F.x, O.x, X.y, Y.y, _F.y, O.y, X.z, Y.z, _F.z, O.z, 0, 0, 0, 1); };
// (called as the bubble's drawn, once it's placed for this camera: bub.userData.tip is where the tail points)
export function placeTail(bub, cam, r) {
  const u = bub.userData, t = u.tail; if (!t || !u.tip) return; u.tailAt = r.info.render.frame;
  _R.setFromMatrixColumn(cam.matrixWorld, 0).normalize(); _U.setFromMatrixColumn(cam.matrixWorld, 1).normalize(); _F.setFromMatrixColumn(cam.matrixWorld, 2).normalize();
  const px = bub.scale.x / BUB_W; _P.copy(bub.position);
  const half = (BOX.w / 2 - 74) * px, ax = _ap.copy(u.tip).sub(_P).dot(_R), bx = Math.max(-half, Math.min(half, ax));      // (along the bottom edge, as near over them as it goes; clear of the round corners)
  _bc.copy(_P).addScaledVector(_R, bx).addScaledVector(_U, -EDGE * px);
  const len = _y.copy(u.tip).sub(_bc).length(), down = -_y.dot(_U);
  if (len < 4 * px || down < 2 * px) { for (const m of t) m.matrixWorld.makeScale(0, 0, 0); return; }      // (the bubble's not above them: no tail)
  const hw = Math.min(40 * px, Math.max(18 * px, len * 0.35));
  _o.copy(_R).multiplyScalar(hw); setTri(t[0], _bc, _o, _y);
  // (the fill: from just inside the box, so the border's cut where the tail joins, to just short of the tip)
  _ap.copy(_bc).sub(u.tip).normalize().multiplyScalar(BORDER * 2.4 * px).add(u.tip);
  const ob = _ob.copy(_bc).addScaledVector(_U, (BORDER * 0.5 + 5) * px);
  _o.copy(_R).multiplyScalar(Math.max(2 * px, hw - BORDER * 1.3 * px)); _y.copy(_ap).sub(ob); setTri(t[1], ob, _o, _y);
}

// ---- every frame: who's in sight, the fades, the drawing order
let clock = 0;
const _e = new THREE.Vector3(), _h = new THREE.Vector3(), _m = new THREE.Vector3(), _n = new THREE.Vector3();
// (the bubble's being drawn to the screen or a headset for this camera: remembered, it's the one to check against)
export function drawnFor(bub, r, cam) {
  const rt = r.getRenderTarget(); if (rt !== null && rt.isXRRenderTarget !== true) return;      // (the minimap, a portrait: not someone looking)
  const u = bub.userData; u.cam = cam; u.camAt = clock;
}
const shown = (o) => { for (let e = o; e; e = e.parent) if (!e.visible) return false; return true; };
function onScreen(p, cam) { _n.copy(p).project(cam); return _n.z < 1 && _n.x > -1.06 && _n.x < 1.06 && _n.y > -1.1 && _n.y < 1.06; }
// chars: every character (Character.ALL); cam0: the camera to use for a bubble that hasn't been drawn lately (in a
// headset, always: its own camera, both eyes' view in one, not whichever eye drew it last)
export function bubbleSight(chars, dt, room, cam0, headset = false) {
  clock += dt; const list = [];
  for (const c of chars) {
    const s = c.bubble; if (!s) continue; const u = s.userData;
    if (!s.visible || !s.parent || c.disposed) { u.on = false; u.rank = undefined; continue; }
    const fresh = !u.on; u.on = true;
    const cam = !headset && u.cam && clock - u.camAt < 0.3 ? u.cam : cam0; if (!cam) continue;
    if (cam === cam0 && !headset) cam.updateMatrixWorld();
    const top = u.head; _h.copy(top); _m.copy(top); _m.y -= 0.15;      // (the top of their head, and its middle)
    const body = c.rag && c.rag.group;
    const inView = (!body || shown(body)) && (onScreen(_h, cam) || onScreen(_m, cam));
    const again = u.recheck; u.recheck = false;      // (a new line (character.js showLine, showChat): looked at now, and if they're out of sight it's not shown, no grace)
    if (fresh || again || clock >= (u.lookAt || 0)) {
      u.lookAt = clock + LOOK_EVERY + (String(c.id || "").length % 4) * 0.01;      // (staggered: not everyone's line on the same frame)
      _e.setFromMatrixPosition(cam.matrixWorld);
      u.clearLine = sightClear(room, _e, _h) || sightClear(room, _e, _m); }
    const raw = inView && u.clearLine;
    if (fresh) { u.seen = raw; u.rawWas = raw; u.rawSince = clock; u.seeK = 0; }
    else if (again && !raw) { u.seen = false; u.rawWas = false; u.rawSince = clock; }
    else { if (raw !== u.rawWas) { u.rawWas = raw; u.rawSince = clock; }
      if (raw !== u.seen && clock - u.rawSince >= (raw ? SHOW_AFTER : HIDE_AFTER) - 1e-6) u.seen = raw; }
    u.seeK = Math.max(0, Math.min(1, u.seeK + (u.seen ? 1 : -1) * dt / BUBBLE_FADE));
    list.push(s);
  }
  // (nearer bubbles over further ones, each one's tail straight after it: last frame's order, furthest first, and one
  // moves past another only when it's clearly nearer, so two about as far off keep their order)
  const eye = cam0 ? _e.setFromMatrixPosition(cam0.matrixWorld) : null;
  if (eye) { for (const s of list) s.userData.eyeD = s.userData.head.distanceTo(eye);
    list.sort((a, b) => (a.userData.rank ?? 1e9) - (b.userData.rank ?? 1e9) || b.userData.eyeD - a.userData.eyeD);
    for (let i = 1; i < list.length; i++) for (let j = i; j > 0 && list[j - 1].userData.eyeD < list[j].userData.eyeD - SORT_SLACK; j--) { const t = list[j]; list[j] = list[j - 1]; list[j - 1] = t; } }
  list.forEach((s, i) => { s.userData.rank = i; s.renderOrder = 12 + i * 0.003; const t = s.userData.tail; if (t) { t[0].renderOrder = s.renderOrder + 0.001; t[1].renderOrder = s.renderOrder + 0.002; } });
  return list;
}
// how see-through each is: faded in and out as its speaker comes into and goes out of sight (nothing else hides it)
export function bubbleFade(list) { for (const s of list) s.material.opacity = s.userData.seeK; }
