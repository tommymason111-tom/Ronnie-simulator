// EMOTE KIT, SHARED (js/emotekit/common.js): what every emote's props, clothes and extras are made with, so they're made
// the same way everywhere. Group A keeps this file; the API below stays as it is (add to it, don't change it).
//
// MATERIALS AND PICTURES (made once, shared by every body: twenty people doing the same emote build nothing twice)
//   mat.std(color, o)   a MeshStandardMaterial (o: rough, metal, map, emissive, side, transparent, opacity...): one per look
//   mat.lam(color, o) / mat.phong(color, o) / mat.basic(color, o)   the same for the other kinds
//   shine(obj)          its metal and glossy parts reflect the room (the scene's own reflections, picked up on first draw)
//   geo(key, make)      a geometry made once and shared (never thrown away by an emote ending: userData.shared)
//   tex(key, w, h, draw) a canvas picture made once: draw(g, w, h)
// WORDS (never cut off, never wrapped, never stretched: the canvas is made as big as the words are)
//   textTex(text, o)    the words' picture; tex.userData.aspect = its width over its height (o: px, font, weight,
//                       color, bg, pad, stroke, strokeW, letter (spacing, in ems), italic, radius (rounded bg), border)
//   textPlane(text, h, o)  flat words h metres high, as wide as they come out (o.lit: lit like the room, else always bright)
//   arcText(text, h, r, o) the same round a curve (part of a cylinder of radius r, outside face out: a can, a cap, an arm)
// THE BODY
//   hold(em, S, obj, type, opts)  in hand S ('L'/'R') with the fingers fitted round it (js/grips.js), call every frame;
//                       true when it's held that way (leave out.hand[S] then: the body's own hand holds it); otherwise it's
//                       put in the hand the old way (em.inHand) and false. Let go when the emote ends.
//   defineGrip(name, fam, o)  a hold of your own for hold() (grips.js FAM: 'wrap', 'handle', 'pinch', 'slab'...)
//   reach(em, S, at, tip, k, hint, bob)  hand S to a world point (tip: metres back from the arm's end, the palm ~0.075),
//                       k of the way from where the emote had the arm; hint [out, down]: the elbow's way; bob: the
//                       hip bob the emote returns. Exact this frame (from the pose so far), steady however it moves
//   fk(em, part, bob)  this frame's pose worked out now: { p, q } (world) of a part (all parts with no part named), to
//                       aim at the head where it's about to be, not where it was last frame
//   face(em, { jaw, blink, brow })  the face this frame (eased in and out with the emote): jaw 0..2.2 (1 a bite, 2 wide
//                       open, singing), blink 0..1 (eyes narrowed), brow -1 (knitted) .. 1.5 (raised); gags: gape 0..1 (the
//                       mouth as wide as a burger), full 0..1 (cheeks stuffed)
//   pin(em, obj, part, at, q)  fixed to a body part (or a rig bone by name: 'spine_02', 'neck'...) so it moves with it,
//                       no lag; at: a point of the body in its bind pose (the model's own metres), q: its turn there
//   bindInfo(rag) -> { parts: { pelvis: { a, b, c }, ... }, kH, h }  the body's parts in its bind pose (ends, centre)
//   late(em, f)         f runs this frame once the body (and whatever its hands hold) has moved: a cord between two held
//                       things, something that follows a hand. (The emote itself runs before the body moves)
//   garment(em, key, spec)  REAL CLOTHES fitted to the body: a shell of its own skin, cut cleanly along a line, pushed out
//                       by the cloth's thickness, a bound edge (thickness) round every opening, its own picture laid round
//                       the body by real distance (words follow the body's curve, never stretched). See garment() below.
//   wear(em, g, k)      on (or coming off) with the reveal: k 0..1, how much of it is on
//   under(em, col, y0, y1, k, top)  his own clothes painted col between two heights (bind pose, metres; skin left): under a
//                       garment, so a slit in it shows cloth; top [colour, height]: another colour from there up
//   puff(em, key)       a little burst of dust (a costume change, something appearing or going): puffAt(p, at, scale, t)
//   cord(o)             a cable between two points (a radio's coiled lead, a lead, a hose): .userData.set(a, b, sag)
//                       each frame (world points; sag: metres it hangs); o: r (thickness), coil (coil radius, 0: a
//                       plain cable), turns, color, seg
//   warmKit(ms), kitBusy(), kitStats   clothes being made in spare moments (emotes.js warmEmotes runs it)
//
// Everything here is safe in the emote's warm-up (emotes.js harvest: em.warm): it builds, it doesn't touch the body.
import * as THREE from 'three';
import '../drysky.js';
import { holdItem, releaseItem, defineGrip as gripsDefine } from '../grips.js';
import { shellGeo } from '../quality.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { floorAt } from './space.js';

const keep = (x) => { if (x && x.userData) x.userData.keep = true; return x; };
// ================================================================ MATERIALS, SHARED
const MATS = new Map();
const mkey = (kind, color, o) => kind + '|' + color + '|' + Object.keys(o).sort().map(k => k + ':' + (o[k] && o[k].isTexture ? o[k].uuid : String(o[k]))).join(',');
function cached(kind, Ctor, color, o, defaults = {}) {
  const k = mkey(kind, color, o); let m = MATS.get(k);
  if (!m) { const { rough, metal, ...rest } = o; const args = { color, ...defaults, ...rest }; if (rough != null) args.roughness = rough; if (metal != null) args.metalness = metal; m = keep(new Ctor(args)); MATS.set(k, m); }
  return m;
}
export const mat = {
  std: (color, o = {}) => cached('std', THREE.MeshStandardMaterial, color, o, { roughness: 0.6, metalness: 0 }),
  lam: (color, o = {}) => cached('lam', THREE.MeshLambertMaterial, color, o),
  phong: (color, o = {}) => cached('phong', THREE.MeshPhongMaterial, color, o),
  basic: (color, o = {}) => cached('basic', THREE.MeshBasicMaterial, color, o),
};
// (a Standard material with no reflections of its own takes the scene's at a third of their strength: metal looked like
// grey plastic. The scene's own picture of the room (quality.js makeEnv) is put on it the first time it's drawn)
function shineOne(m, scene) { if (!m || m.envMap || !m.isMeshStandardMaterial || !(m.metalness > 0.3 || m.roughness < 0.35) || !scene.environment) return; m.envMap = scene.environment; m.envMapIntensity = m.metalness > 0.3 ? 1.1 : 0.8; m.needsUpdate = true; }
export function shine(obj) {
  obj.traverse(o => { if (!o.isMesh || o.userData.__shine) return; o.userData.__shine = true; const prev = o.onBeforeRender;
    o.onBeforeRender = function (r, scene, cam, g, m) { for (const x of [].concat(m)) shineOne(x, scene); if (prev) prev.apply(this, arguments); }; });
  return obj;
}
// ================================================================ SHARED SHAPES AND PICTURES
const GEOS = new Map(), TEXS = new Map();
export function geo(key, make) { let g = GEOS.get(key); if (!g) { g = make(); g.userData.shared = true; keep(g); GEOS.set(key, g); } return g; }
export function tex(key, w, h, draw, o = {}) {
  let t = TEXS.get(key); if (t) return t;
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  t = keep(new THREE.CanvasTexture(c)); if (o.color !== false) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = o.aniso || 4;
  if (o.repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; }
  TEXS.set(key, t); return t;
}
// ================================================================ WORDS
// The canvas is measured round the words first (their real ink, ascent to descent), then made that big: the words can't
// be cut off or squashed to fit, and nothing ever wraps them. The mesh is then made the same shape as the picture.
const _mc = typeof document !== 'undefined' ? document.createElement('canvas').getContext('2d') : null;
export function textTex(text, o = {}) {
  text = String(text);
  const { px = 96, font = '"Arial Black", "Arial Bold", Arial, sans-serif', weight = 900, color = '#ffffff', bg = null, pad = 0.22, stroke = null, strokeW = 0, letter = 0, italic = false, radius = 0, border = null, borderW = 0, maxW = 4096 } = o;
  const key = 'txt|' + JSON.stringify([text, px, font, weight, color, bg, pad, stroke, strokeW, letter, italic, radius, border, borderW]);
  let t = TEXS.get(key); if (t) return t;
  let size = px; const fontOf = (s) => `${italic ? 'italic ' : ''}${weight} ${s}px ${font}`;
  const measure = (s) => { _mc.font = fontOf(s); let w = 0; const chars = [...text]; for (const ch of chars) w += _mc.measureText(ch).width; w += Math.max(0, chars.length - 1) * letter * s; const m = _mc.measureText(text);
    return { w: letter ? w : m.width, asc: Math.max(m.actualBoundingBoxAscent || s * 0.75, s * 0.72), desc: Math.max(m.actualBoundingBoxDescent || s * 0.2, s * 0.06) }; };
  let M = measure(size); const p = Math.round(size * pad) + Math.ceil(strokeW) + Math.ceil(borderW);
  if (M.w + p * 2 > maxW) { size = Math.floor(size * (maxW - p * 2) / M.w); M = measure(size); }      // (too long for any picture: smaller letters, never cut)
  const W = Math.ceil(M.w + p * 2), H = Math.ceil(M.asc + M.desc + p * 2);
  const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
  if (bg) { g.fillStyle = bg; rrect(g, borderW / 2, borderW / 2, W - borderW, H - borderW, radius * H); g.fill(); }
  if (border && borderW) { g.strokeStyle = border; g.lineWidth = borderW; rrect(g, borderW / 2, borderW / 2, W - borderW, H - borderW, radius * H); g.stroke(); }
  g.font = fontOf(size); g.textBaseline = 'alphabetic'; g.textAlign = 'left'; const y = p + M.asc;
  const draw = (fn) => { if (!letter) { fn(text, p, y); return; } let x = p; for (const ch of text) { fn(ch, x, y); x += g.measureText(ch).width + letter * size; } };
  if (stroke && strokeW) { g.lineJoin = 'round'; g.strokeStyle = stroke; g.lineWidth = strokeW * 2; draw((s, x, yy) => g.strokeText(s, x, yy)); }
  g.fillStyle = color; draw((s, x, yy) => g.fillText(s, x, yy));
  t = keep(new THREE.CanvasTexture(c)); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.userData.aspect = W / H; t.userData.text = text;
  TEXS.set(key, t); return t;
}
export function rrect(g, x, y, w, h, r) { r = Math.max(0, Math.min(r, w / 2, h / 2)); g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
const textMat = (t, o) => o.lit ? mat.lam(0xffffff, { map: t, transparent: !o.bg, alphaTest: o.bg ? 0 : 0.02, side: o.side ?? THREE.FrontSide }) : mat.basic(0xffffff, { map: t, transparent: !o.bg, alphaTest: o.bg ? 0 : 0.02, side: o.side ?? THREE.FrontSide, toneMapped: false });
export function textPlane(text, h, o = {}) {
  const t = textTex(text, o), w = h * t.userData.aspect;
  const m = new THREE.Mesh(geo('plane|' + w.toFixed(4) + '|' + h.toFixed(4), () => new THREE.PlaneGeometry(w, h)), textMat(t, o)); m.userData.w = w; m.userData.h = h; return m;
}
// round a cylinder of radius r (centred on the cylinder's +z, reading left to right from outside); the arc as long as the
// words are wide, so they keep their shape on the curve
export function arcText(text, h, r, o = {}) {
  const t = textTex(text, o), w = h * t.userData.aspect, th = w / r, seg = Math.max(6, Math.ceil(th / 0.06));
  const g = geo('arc|' + w.toFixed(4) + '|' + h.toFixed(4) + '|' + r.toFixed(4), () => new THREE.CylinderGeometry(r, r, h, seg, 1, true, -th / 2, th));
  const m = new THREE.Mesh(g, textMat(t, o)); m.userData.w = w; m.userData.h = h; return m;
}
// ================================================================ HOLDING
// (let go of whatever that hand holds: its fingers open off it; it stays wherever it is put next)
export function letGo(em, S) { if (!em.warm) releaseItem(em.c.rag, 'lArm' + S); }
export function defineGrip(name, fam, o = {}) { return gripsDefine(name, fam, o); }
export function hold(em, S, obj, type, opts = {}) {
  if (em.warm || !obj) return false; const r = em.c.rag, side = 'lArm' + S;
  { const H = em._kitHeld || (em._kitHeld = new Set()); if (!H.has(side)) { H.add(side); em.onStop(() => { releaseItem(r, side); if (em._kitHeld) em._kitHeld.delete(side); }); } }
  let h = null; try { h = holdItem(r, side, obj, type, opts); } catch (e) { h = null; }
  if (h) return true;
  em.inHand(obj, S, opts.off || [0, 0, 0], opts.rot || null); return false;
}
// this frame's pose worked out now, before the body's moved to it (forward kinematics from the emote's pose so far): each
// part's place and turn (world), or one part's ({ p, q }). bob: the hip bob the emote returns (the body's lowered by it after)
const FKS = new WeakMap();
export function fk(em, part = null, bob = 0) {
  const r = em.c.rag; let buf = FKS.get(r); if (!buf || buf.length !== r.defs.length) FKS.set(r, buf = r.defs.map(() => ({ p: new THREE.Vector3(), q: new THREE.Quaternion() })));
  const b0 = r.bob; r.bob = (b0 || 0) + bob; try { r.computeFK(buf); } finally { r.bob = b0; }
  return part ? buf[r.defs.indexOf(r.parts[part].def)] : buf;
}
// a hand reaching for a point (world), k (0..1) of the way from where the emote had put that arm; tip: metres back from
// the arm's end to the point that's put there (the palm ~0.075); hint [out, down]: which way the elbow goes; bob: as fk
// (the shoulder from this frame's pose, never from the arm's body: the physics step carries a body on past its spot, and
// an arm reaching from where its shoulder had been carried to swung further each frame, 20cm either way (Dylan's mic))
const _ra = new THREE.Vector3(), _rb = new THREE.Vector3(), _rc = new THREE.Vector3(), _rd = new THREE.Vector3(), _re = new THREE.Vector3(), _rY = new THREE.Vector3(0, 1, 0);
export function reach(em, S, at, tip = 0, k = 1, hint = null, bob = 0, sh0 = null, n = 0) {
  const r = em.c.rag, Up = r.parts['uArm' + S], Lp = r.parts['lArm' + S], U = r.pose['uArm' + S], L = r.pose['lArm' + S]; if (!Up || !Lp || !U || !L || !at) return;
  const par = r.parts[Up.def.parent]; if (!par || !r.computeFK) return;
  const F = fk(em, null, bob)[r.defs.indexOf(par.def)], sh = sh0 || r.shoulderA(Up.def, r.pose.chest, U, _ra).sub(par.def.center).applyQuaternion(F.q).add(F.p);
  const L1 = Up.def.a.distanceTo(Up.def.b), L2 = Math.max(0.12, Lp.def.a.distanceTo(Lp.def.b) - tip);
  const dir = _rb.copy(at).sub(sh), D = THREE.MathUtils.clamp(dir.length(), Math.abs(L1 - L2) + 0.02, L1 + L2 - 0.005); dir.normalize();
  const a = (L1 * L1 - L2 * L2 + D * D) / (2 * D), h = Math.sqrt(Math.max(0, L1 * L1 - a * a)), outw = _rc.set(S === 'L' ? 1 : -1, 0, 0).applyAxisAngle(_rY, r.yaw);
  const perp = _rd.set(0, -(hint ? hint[1] : 1), 0).addScaledVector(outw, hint ? hint[0] : 0.7); perp.addScaledVector(dir, -perp.dot(dir)); if (perp.lengthSq() < 1e-6) perp.copy(outw); perp.normalize();
  const E = _re.copy(sh).addScaledVector(dir, a).addScaledVector(perp, h);
  // (the shoulder moves with the arm (ragdoll.js girdle): reached for again from where this arm would have it)
  if (n < 4 && r.girdle && r.shoulderMoved(S, F.p, F.q, sh, E)) return reach(em, S, at, tip, k, hint, bob, sh, n + 1);
  const du = outw.copy(E).sub(sh).applyAxisAngle(_rY, -r.yaw).normalize();
  const dl = perp.copy(sh).addScaledVector(dir, D).sub(E).applyAxisAngle(_rY, -r.yaw).normalize();
  const u0 = k < 0.999 ? U.clone() : null, l0 = k < 0.999 ? L.clone() : null; r.aim('uArm' + S, du.x, du.y, du.z); r.aim('lArm' + S, dl.x, dl.y, dl.z);
  if (u0) { U.copy(u0.slerp(U, k)); L.copy(l0.slerp(L, k)); }
}
// the body's own clothes painted over between two heights (bind pose, metres), skin left as it is (ragdoll.js paint
// uCoat): what's under a garment, so where the scan's folds leave a slit in the cloth you see cloth, not his shirt. Eased
// with the emote; put back when it ends
const _uc = new THREE.Color();
export function under(em, col, y0, y1, k = 1, top = null) {
  if (em.warm) return; const p = em.c.rag.paint; if (!p || !p.uCoat || !p.uCoatY) return;
  if (!em._kitUnder) { em._kitUnder = true; const oy = p.uCoatY.value.clone(), oc = p.uCoatCol.value.clone(); em.onStop(() => { p.uCoat.value = 0; p.uCoatY.value.copy(oy); p.uCoatCol.value.copy(oc); if (p.uCoatTop) p.uCoatTop.value.w = 1e3; em._kitUnder = false; }); }
  p.uCoat.value = Math.max(0, Math.min(1, k)) * (em.w ?? 1); p.uCoatCol.value.set(col); p.uCoatY.value.set(y0, y1);
  if (top && p.uCoatTop) { _uc.set(top[0]); p.uCoatTop.value.set(_uc.r, _uc.g, _uc.b, top[1]); }
}
// ================================================================ THE FACE
export function face(em, f) {
  if (em.warm) return; const r = em.c.rag, w = em.w ?? 1;
  if (!em._faced) { em._faced = true; em.onStop(() => { r.emoteFace = null; em._faced = false; }); }      // (rig.js emoteFace, shared with kitb.js face)
  const br = f.brow || 0;      // (no mood given: brows up reads as pleased, brows down as fierce; lightly)
  r.emoteFace = { jaw: (f.jaw || 0) * w, shut: (f.blink || 0) * w, brow: br * w, smile: (f.smile ?? (br > 0.2 ? 0.35 : 0)) * w, sad: (f.sad || 0) * w, angry: (f.angry ?? (br < -0.3 ? 0.35 : 0)) * w, surprise: (f.surprise || 0) * w, talk: (f.talk || 0) * w, gape: (f.gape || 0) * w, full: (f.full || 0) * w };
}
// ================================================================ ON THE BODY
// the body's bind pose: each part's two ends and centre (metres, the model's own frame: +x its left, +y up, +z ahead)
export function bindInfo(rag) {
  const D = {}; for (const d of rag.defs) D[d.name] = { a: d.a.clone(), b: d.b.clone(), c: d.center.clone() };
  return { parts: D, kH: rag.height / 1.68, h: rag.height };
}
function boneOf(rag, part) {
  if (!rag.bones) return null; let i = rag.parts[part] ? rag.list.indexOf(rag.parts[part]) : -1;
  if (i < 0 && rag.rig && rag.rig.names) i = rag.rig.names.indexOf(part);
  if (i < 0) return null; const c = rag.rig && rag.rig.centre ? rag.rig.centre[i] : rag.parts[part] && rag.parts[part].def.center;
  return rag.bones[i] && c ? { bone: rag.bones[i], c } : null;
}
export function pin(em, obj, part, at, q = null) {
  if (em.warm || !obj) return obj; const B = boneOf(em.c.rag, part); if (!B) return obj;
  if (obj.parent !== B.bone) { B.bone.add(obj); em.onStop(() => obj.removeFromParent()); }
  obj.position.set(at.x - B.c.x, at.y - B.c.y, at.z - B.c.z); if (q) obj.quaternion.copy(q);
  return obj;
}
export function late(em, f) { if (em.warm || !f) return; (em.post || (em.post = [])).push(f); }      // (emotes.js place() runs em.post: shared with kitb.js late)
// ================================================================ A PUFF
let _puffTex = null;
const puffTex = () => _puffTex || (_puffTex = tex('puff', 64, 64, (g, w, h) => { const gr = g.createRadialGradient(w / 2, h / 2, 2, w / 2, h / 2, w / 2); gr.addColorStop(0, 'rgba(255,255,255,0.95)'); gr.addColorStop(0.45, 'rgba(240,240,240,0.55)'); gr.addColorStop(1, 'rgba(230,230,230,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); }));
export function puff(em, key = 'puff', n = 10) {
  return em.prop(key, () => { const g = new THREE.Group(), m = new THREE.SpriteMaterial({ map: puffTex(), transparent: true, depthWrite: false, opacity: 0 }); g.userData.m = m;
    for (let i = 0; i < n; i++) { const s = new THREE.Sprite(m); s.userData.a = i / n * Math.PI * 2 + (i % 3) * 0.4; s.userData.k = 0.7 + (i % 4) * 0.12; g.add(s); } g.visible = false; return g; });
}
// t: 0..1 through the puff (0.45s is about right), scale: its size, round `at` (world)
export function puffAt(p, at, scale, t) {
  p.visible = t > 0 && t < 1; if (!p.visible) return; p.position.copy(at);
  for (const s of p.children) { const a = s.userData.a, k = s.userData.k, e = 1 - (1 - t) ** 3; s.position.set(Math.cos(a) * 0.35 * e * k * scale, (0.15 + Math.sin(a * 3) * 0.25) * e * scale, Math.sin(a) * 0.35 * e * k * scale);
    s.scale.setScalar(scale * (0.18 + 0.32 * e) * k); }
  if (p.userData.m) { p.userData.m.opacity = 0.85 * Math.sin(Math.PI * Math.min(1, t * 1.15)); p.userData.m.rotation = t * 0.8; }
}

// ================================================================ A CORD
// a tube along a sagging curve between two points, or round it in a coil (a coiled lead stretches: its coils spread);
// its points worked out again each frame it's moved (a few hundred: nothing)
const _ca = new THREE.Vector3(), _cb = new THREE.Vector3(), _cc = new THREE.Vector3(), _cn = new THREE.Vector3(), _cB = new THREE.Vector3(), _ct = new THREE.Vector3();
export function cord(o = {}) {
  const coil = o.coil ?? 0, turns = coil ? (o.turns ?? 16) : 0, N = o.seg || (coil ? Math.ceil(turns * 10) : 24), M = 6, r = o.r ?? 0.0022;
  const pos = new Float32Array((N + 1) * (M + 1) * 3), nrm = new Float32Array(pos.length), uv = new Float32Array((N + 1) * (M + 1) * 2), ix = [];
  for (let i = 0; i <= N; i++) for (let j = 0; j <= M; j++) { uv[(i * (M + 1) + j) * 2] = i / N; uv[(i * (M + 1) + j) * 2 + 1] = j / M; if (i < N && j < M) { const a = i * (M + 1) + j, b = a + M + 1; ix.push(a, b, a + 1, b, b + 1, a + 1); } }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(nrm, 3)); geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); geo.setIndex(ix);
  const m = new THREE.Mesh(geo, o.material || mat.std(o.color ?? 0x161616, { rough: 0.45, metal: 0.05 })); m.frustumCulled = false; m.matrixAutoUpdate = false;
  const C = new Float32Array((N + 1) * 3);
  m.userData.set = (a, b, sag = 0.05) => {
    // (the middle of it: a curve hanging between the two ends; then round it in the coils)
    const L = a.distanceTo(b); _cc.copy(a).add(b).multiplyScalar(0.5); _cc.y -= sag * 2;
    _cn.subVectors(b, a); if (_cn.lengthSq() < 1e-9) _cn.set(0, 1, 0); _cn.normalize(); _cB.set(0, 1, 0).cross(_cn); if (_cB.lengthSq() < 1e-6) _cB.set(1, 0, 0).cross(_cn); _cB.normalize(); _ct.crossVectors(_cn, _cB).normalize();
    for (let i = 0; i <= N; i++) { const t = i / N, u = 1 - t; let x = u * u * a.x + 2 * u * t * _cc.x + t * t * b.x, y = u * u * a.y + 2 * u * t * _cc.y + t * t * b.y, z = u * u * a.z + 2 * u * t * _cc.z + t * t * b.z;
      if (coil) { const th = t * turns * Math.PI * 2, ca = Math.cos(th) * coil, sa = Math.sin(th) * coil, k = Math.min(1, t * 8, (1 - t) * 8); x += (_cB.x * ca + _ct.x * sa) * k; y += (_cB.y * ca + _ct.y * sa) * k; z += (_cB.z * ca + _ct.z * sa) * k; }
      C[i * 3] = x; C[i * 3 + 1] = y; C[i * 3 + 2] = z; }
    // (round each point of it, at right angles to the way it's going there)
    let px = 0, py = 0, pz = 0;
    for (let i = 0; i <= N; i++) { const i0 = Math.max(0, i - 1), i1 = Math.min(N, i + 1); let tx = C[i1 * 3] - C[i0 * 3], ty = C[i1 * 3 + 1] - C[i0 * 3 + 1], tz = C[i1 * 3 + 2] - C[i0 * 3 + 2]; const tl = Math.hypot(tx, ty, tz) || 1; tx /= tl; ty /= tl; tz /= tl;
      if (i === 0) { px = _cB.x; py = _cB.y; pz = _cB.z; } const d = px * tx + py * ty + pz * tz; px -= tx * d; py -= ty * d; pz -= tz * d; const pl = Math.hypot(px, py, pz) || 1; px /= pl; py /= pl; pz /= pl;
      const qx = ty * pz - tz * py, qy = tz * px - tx * pz, qz = tx * py - ty * px;
      for (let j = 0; j <= M; j++) { const an = j / M * Math.PI * 2, ca = Math.cos(an), sa = Math.sin(an), nx = px * ca + qx * sa, ny = py * ca + qy * sa, nz = pz * ca + qz * sa, v = (i * (M + 1) + j) * 3;
        pos[v] = C[i * 3] + nx * r; pos[v + 1] = C[i * 3 + 1] + ny * r; pos[v + 2] = C[i * 3 + 2] + nz * r; nrm[v] = nx; nrm[v + 1] = ny; nrm[v + 2] = nz; } }
    geo.attributes.position.needsUpdate = true; geo.attributes.normal.needsUpdate = true; m.userData.len = L; return m; };
  return m;
}
// ================================================================ CLOTHES
// garment(em, key, spec): real clothes on the body, made from its own skin (so they fit that person exactly and move
// with every bone of them, the belly too), shared by every body of the same model:
//   cut(p, w, n) -> number + inside the garment, - outside; the edge is cut cleanly along 0 (each triangle crossing it is
//                         cut there: a clean line, not the scan's jagged triangles). p: the skin point (bind pose, metres, its creases smoothed out);
//                         w: how much of it each part moves (w.chest, w.pelvis, w.head, w.uArmL, w.lArmR ... sum 1);
//                         n: the skin's outward normal there
//   off                   how far it stands off the skin: a number (metres on a 1.68m body, scaled with the body: 0.012
//                         a shirt, 0.02 a padded jacket) or (p, w) -> metres. The cloth is smoothed (it bridges the skin's
//                         creases, it doesn't follow them) and never nearer the skin than 0.8 of that
//   seam: 'front'|'back'  where the picture's two ends meet: 'front' (the default: a vest, a coat, open down the front)
//                         or 'back' (a shirt with a print on its front)
//   paint(g, P)           its picture: P.y(y) metres up to pixels; P.frontX(d) / P.backX(d): d metres from the middle of
//                         the front / back as you look at it (+ to your right), to pixels (words read left to right from
//                         outside, front and back). Round the body it's measured along the surface, from the middle of the
//                         back for the back panel and of the front for the front (a line straight down either stays
//                         straight; the belly's give is taken up at the sides, under the arms). P.x(s): the raw distance
//                         round (s, from the middle of the back, + to the wearer's right; the front's middle at +-P.Href).
//                         P.Y0..P.Y1: what it covers; P.w, P.h: pixels; P.ppm: pixels a metre
//   bump(g, P)            its surface (white raised, black sunk; seams, weave, prints): optional
//   spec(g, P)            how shiny each part of it is (white shiny: reflective tape): optional
//   size                  pixels of the picture's longer side (1024)
//   rim: { r, w, color, stitch }  a bound edge (a binding tape round the edge: r its thickness, w how far it comes in
//                         over the cloth; metres) round every opening; false: none
//   inner: '#hex'         the inside of the cloth (seen through the openings)
//   press                 [x, y, rx, ry] an oval on his front (bind pose, metres) where the cloth lies straight across under
//                         whatever hangs on his own top there (sunglasses): that shows through, in front of it
//   smoothCut             passes smoothing the cut's line (2)
//   hole                  the scan's own holes the cloth closes over: openings shorter round than this (metres on a 1.68m
//                         body, 0.2), or (len, centre) -> true to close it
//   island                bits of cloth on their own smaller than this are dropped (m2 on a 1.68m body, 0.012), or
//                         (area, centre) -> true to keep one anyway
//   shininess, specular  (Phong: matte cloth by default)
// Returns the garment (a SkinnedMesh, bound to this body when it's worn: wear()). It's made a little at a time in spare
// moments (warmKit, each frame from emotes.js warmEmotes: nothing stops while it's made); worn before it's finished, it's
// finished there and then. userData.frame(s, y) -> { p, n } the bind-pose point and outward normal on it at (s, y)
// (picture metres, as paint's P.x): put badges, pockets and clips there (pin()). Only when worn (it finishes it).
const GARMENTS = new Map(), BUILDS = [];
export const kitStats = { garments: 0, forced: 0, ms: 0, worst: 0, at: '', slow: [] };      // (slow: the last steps over 6 ms, stage>stage:ms)
const EMPTY = keep(new THREE.BufferGeometry()); EMPTY.userData.shared = true;
const HIDDEN = keep(new THREE.MeshBasicMaterial({ visible: false }));
function finished(G) { G.ready = true; G.gen = null; const i = BUILDS.indexOf(G); if (i >= 0) BUILDS.splice(i, 1); kitStats.garments++; precompile(G); return G; }
function finish(G) { if (G.ready) return G; const t0 = performance.now(); while (!G.gen.next().done); const ms = performance.now() - t0; kitStats.forced++; kitStats.ms += ms; kitStats.worst = Math.max(kitStats.worst, ms); return finished(G); }
// clothes still being made: ms of them this frame. true while there's more to make
export function warmKit(ms = 1) {
  const t0 = performance.now();
  while (BUILDS.length && performance.now() - t0 < ms) { const G = BUILDS[0], s0 = _slice = performance.now(); const st0 = G.stage || '', done = G.gen.next().done, d = performance.now() - s0; if (d > kitStats.worst) { kitStats.worst = d; kitStats.at = st0 + '>' + (G.stage || ''); } if (d > 6) { const S = kitStats.slow; S.push(st0 + '>' + (G.stage || '') + ':' + Math.round(d)); if (S.length > 16) S.shift(); } if (done) finished(G); }
  kitStats.ms += performance.now() - t0; return BUILDS.length > 0;
}
export const kitBusy = () => BUILDS.length > 0;
export function kitDrop() { BUILDS.length = 0; for (const [k, G] of GARMENTS) if (!G.ready) GARMENTS.delete(k); }      // (the game's over: clothes half made for its people (they'd hold its whole world); made afresh when they're next wanted)
// (each worn copy its own reveal; all of them one program on the graphics chip, built before it's first needed)
function instMat(base, fs, key, reveal, glow) { const m = base.clone(); m.userData.reveal = reveal || { value: 1e3 }; m.userData.glow = glow || { value: 0 }; m.onBeforeCompile = (sh) => fs(sh, m); m.customProgramCacheKey = () => key; return m; }
let _pc = null;
function precompile(G) {
  const RS = typeof window !== 'undefined' && window.RS, R = RS && RS.renderer, sc = RS && RS.scene; if (!R || !sc || !R.compile) return;
  try { if (!_pc) { const bone = new THREE.Bone(); _pc = { sk: new THREE.Skeleton([bone]), cam: new THREE.PerspectiveCamera(), root: new THREE.Group() }; _pc.root.add(bone); }
    const add = (geo, base, fs, key) => { const m = new THREE.SkinnedMesh(geo, keep(instMat(base, fs, key))); m.bind(_pc.sk); m.frustumCulled = false; _pc.root.add(m); return m; };
    const ms = [add(G.geo, G.mat, G.fs, G.key)]; if (G.rim) ms.push(add(G.rim, G.rimMat, G.rimFs, 'garment-rim'));
    R.compile(_pc.root, _pc.cam, sc); for (const m of ms) m.removeFromParent();
    for (const t of [G.mat.map, G.mat.bumpMap, G.mat.specularMap]) if (t && R.initTexture) R.initTexture(t);
  } catch (e) { /* (not ready to draw yet: built the first time it's drawn instead) */ }
}
export function garment(em, key, spec) {
  const rag = em.c.rag, src = shellGeo(rag), mk = (rag.modelKey || 'body') + '|' + key + '|' + src.uuid;
  let G = GARMENTS.get(mk); if (!G) { G = { ready: false, key: 'garment|' + (spec.inner || '') }; G.gen = garmentSteps(rag, src, spec, G); BUILDS.push(G); GARMENTS.set(mk, G); }
  if (!em.warm) finish(G);
  const m = new THREE.SkinnedMesh(EMPTY, HIDDEN); m.userData.G = G; m.frustumCulled = false; m.name = 'garment:' + key;
  m.userData.frame = (s, y) => finish(G).frame(s, y); m.userData.near = (q) => finish(G).near(q);
  if (G.ready) dress(m);
  return m;
}
// (a garment made before its shape was: given it now)
function dress(m) {
  const G = m.userData.G; if (m.userData.dressed || !G.ready) return; m.userData.dressed = true;
  m.geometry = G.geo; m.material = instMat(G.mat, G.fs, G.key);
  if (G.rim) { const rm = new THREE.SkinnedMesh(G.rim, instMat(G.rimMat, G.rimFs, 'garment-rim', m.material.userData.reveal, m.material.userData.glow)); rm.frustumCulled = false; rm.name = m.name + ':rim'; m.userData.rim = rm; m.add(rm); }
}
// on the body (bound to its skeleton, in its group), k of it showing (0..1: wiped on from the hem up; 1 all of it)
export function wear(em, g, k = 1) {
  if (em.warm || !g) return g; const rag = em.c.rag, G = g.userData.G;
  if (!G.ready) finish(G); dress(g);
  if (g.parent !== rag.group || g.skeleton !== rag.mesh.skeleton) {
    rag.group.add(g); g.bind(rag.mesh.skeleton, rag.mesh.bindMatrix); if (g.userData.rim) g.userData.rim.bind(rag.mesh.skeleton, rag.mesh.bindMatrix);
    g.receiveShadow = !!rag.mesh.receiveShadow; if (G.geo.morphAttributes.position) g.updateMorphTargets(); if (g.userData.rim && G.rim.morphAttributes.position) g.userData.rim.updateMorphTargets();
    em.onStop(() => { g.removeFromParent(); });
    if (rag._skinN != null) rag._skinN = -1;      // (the body's culling ball goes round it too: ragdoll.js cullBounds)
  }
  const mi = rag.mesh.morphTargetInfluences; if (mi && g.morphTargetInfluences) { g.morphTargetInfluences[0] = mi[0]; if (g.userData.rim && g.userData.rim.morphTargetInfluences) g.userData.rim.morphTargetInfluences[0] = mi[0]; }
  // (wiped on from the bottom up, a bright line where it's arriving: a costume change that's meant, not a pop)
  const kk = THREE.MathUtils.clamp(k, 0, 1); g.visible = kk > 0.001;
  g.material.userData.reveal.value = kk >= 0.999 ? 1e3 : G.y0 + (G.y1 - G.y0 + 0.04) * kk - 0.02; g.material.userData.glow.value = kk >= 0.999 ? 0 : 1;
  return g;
}
const GARMENT_VS = (s) => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying float vBindY;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvBindY = position.y;'); };
const GARMENT_FS = (inner) => (s, m) => {
  s.uniforms.uReveal = m.userData.reveal; s.uniforms.uGlow = m.userData.glow; GARMENT_VS(s);
  s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vBindY; uniform float uReveal, uGlow;')
    .replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\n  if (vBindY > uReveal) discard;')
    .replace('#include <map_fragment>', `#include <map_fragment>
  ${inner ? `if (!gl_FrontFacing) diffuseColor.rgb = vec3(${inner.r.toFixed(3)}, ${inner.g.toFixed(3)}, ${inner.b.toFixed(3)}) * (0.7 + 0.3 * diffuseColor.r);` : ''}`)
    .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n  totalEmissiveRadiance += uGlow * vec3(1.0, 0.92, 0.55) * (1.0 - smoothstep(0.0, 0.025, uReveal - vBindY)) * 1.6;');
};
// (each skin bone's part: 0..10 the body's parts in rag.defs order, 11 a hand, 12 a foot; cached per body)
function partOfBone(rag, nb) {
  if (rag._kitPart && rag._kitPart.length >= nb) return rag._kitPart;
  const A = new Int8Array(nb).fill(-1), hb = rag.handBone || {}, fb = rag.footBone || {}, hands = new Set(Object.values(hb)), feet = new Set(Object.values(fb)), nd = rag.defs.length;
  for (let b = 0; b < nb; b++) { const c = rag.coarseOf ? rag.coarseOf(b) : b; A[b] = c >= 0 && c < nd ? c : hands.has(c) ? 11 : feet.has(c) ? 12 : -1; }
  try { rag._kitPart = A; } catch (e) {} return A;
}
// skin weights of a point between two vertices (each has up to four bones): the bones of both, by share, the four biggest
const _mi = new Int32Array(8), _mw = new Float32Array(8);
function mixSkin(si, sw, a, b, t, out, o) {
  let n = 0;
  for (let k = 0; k < 8; k++) { const v = k < 4 ? a : b, i = si[v * 4 + (k & 3)], w = sw[v * 4 + (k & 3)] * (k < 4 ? 1 - t : t); if (w <= 0) continue; let j = 0; while (j < n && _mi[j] !== i) j++; if (j === n) { _mi[n] = i; _mw[n] = w; n++; } else _mw[j] += w; }
  for (let k = 0; k < 4; k++) { let best = -1; for (let j = 0; j < n; j++) if (_mw[j] > 0 && (best < 0 || _mw[j] > _mw[best])) best = j; out.i[o + k] = best < 0 ? 0 : _mi[best]; out.w[o + k] = best < 0 ? 0 : _mw[best]; if (best >= 0) _mw[best] = -1; }
  const s = out.w[o] + out.w[o + 1] + out.w[o + 2] + out.w[o + 3] || 1; for (let k = 0; k < 4; k++) out.w[o + k] /= s;
}
const flat = (attr) => { if (!attr) return null; if (attr.isInterleavedBufferAttribute) { const a = new Float32Array(attr.count * attr.itemSize); for (let i = 0; i < attr.count; i++) for (let k = 0; k < attr.itemSize; k++) a[i * attr.itemSize + k] = attr.getComponent(i, k); return a; } return attr.array; };
// (a build gives way every couple of ms (warmKit starts each step's clock): nothing it does holds a frame up)
let _slice = 0; const slice = () => performance.now() - _slice > 2;
// (the body's skin as one piece: its points joined up where the scan split them for its picture, each one's neighbours)
const TOPO = new Map();
function* topoSteps(n, P, N, idx, nt) {
  // (points within a millimetre and a half of each other are one point: the scan's split points aren't always exactly
  // on top of each other, and a hair's gap left a slit in the cloth there, bound round in black)
  const fix = { zipped: 0, tees: 0 }, U = new Int32Array(n), rep = new Int32Array(n), K = new Map(), nxt = new Int32Array(n).fill(-1), CELL = 0.006, TOL = 0.0015; let nu = 0;
  const ck = (x, y, z) => ((x + 32768) * 65536 + (y + 32768)) * 65536 + (z + 32768);
  for (let i = 0; i < n; i++) { const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2], fx = x / CELL, fy = y / CELL, fz = z / CELL, ix = Math.floor(fx), iy = Math.floor(fy), iz = Math.floor(fz);
    const ox = fx - ix < TOL / CELL ? -1 : fx - ix > 1 - TOL / CELL ? 1 : 0, oy = fy - iy < TOL / CELL ? -1 : fy - iy > 1 - TOL / CELL ? 1 : 0, oz = fz - iz < TOL / CELL ? -1 : fz - iz > 1 - TOL / CELL ? 1 : 0;
    let found = -1;
    for (let a = 0; a <= (ox ? 1 : 0) && found < 0; a++) for (let b = 0; b <= (oy ? 1 : 0) && found < 0; b++) for (let c = 0; c <= (oz ? 1 : 0) && found < 0; c++) {
      let u = K.get(ck(ix + a * ox, iy + b * oy, iz + c * oz)); while (u !== undefined && u >= 0) { const j = rep[u] * 3; if ((P[j] - x) ** 2 + (P[j + 1] - y) ** 2 + (P[j + 2] - z) ** 2 < TOL * TOL) { found = u; break; } u = nxt[u]; } }
    if (found < 0) { found = nu++; rep[found] = i; const k = ck(ix, iy, iz), h = K.get(k); nxt[found] = h === undefined ? -1 : h; K.set(k, found); }
    U[i] = found; if ((i & 31) === 31 && slice()) yield; }
  // (then the scan's cracks zipped shut: a point on an open edge with another open edge's point within 4 mm, not joined
  // to it by an edge and not facing the other way, is the same point: the scan's patches don't quite meet, and each crack was a
  // black-bound slit in the cloth. (An arm against his side faces the other way, and stays apart)
  { const ZT = 0.004, ek = (a, b) => a < b ? a * nu + b : b * nu + a, E = new Map(), tri = (f, k) => U[idx ? idx[f * 3 + k] : f * 3 + k];
    for (let f = 0; f < nt; f++) { const a = tri(f, 0), b = tri(f, 1), c = tri(f, 2); if (a === b || b === c || a === c) continue; let k = ek(a, b); E.set(k, (E.get(k) || 0) + 1); k = ek(b, c); E.set(k, (E.get(k) || 0) + 1); k = ek(c, a); E.set(k, (E.get(k) || 0) + 1); if ((f & 31) === 31 && slice()) yield; }
    const onB = new Uint8Array(nu); let it = 0; for (const [k, c] of E) { if ((++it & 31) === 31 && slice()) yield; if (c !== 1) continue; onB[Math.floor(k / nu)] = 1; onB[k % nu] = 1; }
    const H = new Map(), hk = (x, y, z) => ((Math.floor(x / ZT) + 32768) * 65536 + (Math.floor(y / ZT) + 32768)) * 65536 + (Math.floor(z / ZT) + 32768);
    for (let u = 0; u < nu; u++) if (onB[u]) { const j = rep[u] * 3, k = hk(P[j], P[j + 1], P[j + 2]); (H.get(k) || H.set(k, []).get(k)).push(u); }
    const par = new Int32Array(nu); for (let u = 0; u < nu; u++) par[u] = u; const find = (u) => { while (par[u] !== u) u = par[u] = par[par[u]]; return u; };
    let zipped = 0;
    for (let u = 0; u < nu; u++) { if (!onB[u]) continue; const j = rep[u] * 3, x = P[j], y = P[j + 1], z = P[j + 2], ix = Math.floor(x / ZT), iy = Math.floor(y / ZT), iz = Math.floor(z / ZT);
      for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (let c = -1; c <= 1; c++) { const L = H.get(((ix + a + 32768) * 65536 + (iy + b + 32768)) * 65536 + (iz + c + 32768)); if (!L) continue;
        for (const v of L) { if (v <= u || E.has(ek(u, v))) continue; const q = rep[v] * 3; if ((P[q] - x) ** 2 + (P[q + 1] - y) ** 2 + (P[q + 2] - z) ** 2 >= ZT * ZT || N[j] * N[q] + N[j + 1] * N[q + 1] + N[j + 2] * N[q + 2] < -0.3) continue; const ru = find(u), rv = find(v); if (ru !== rv) { par[rv] = ru; zipped++; } } }
      if ((u & 31) === 31 && slice()) yield; }
    fix.zipped = zipped; if (zipped) { const id = new Int32Array(nu).fill(-1); let m = 0; const rep2 = new Int32Array(nu);
      for (let u = 0; u < nu; u++) { const r = find(u); if (id[r] < 0) { id[r] = m; rep2[m++] = rep[r]; } }
      for (let i = 0; i < n; i++) U[i] = id[find(U[i])]; rep.set(rep2.subarray(0, m)); nu = m; } }
  const Pu = new Float32Array(nu * 3), Nu = new Float32Array(nu * 3);
  for (let i = 0; i < n; i++) { const u = U[i] * 3; Nu[u] += N[i * 3]; Nu[u + 1] += N[i * 3 + 1]; Nu[u + 2] += N[i * 3 + 2]; }
  for (let u = 0; u < nu; u++) { const i = rep[u] * 3, o = u * 3; Pu[o] = P[i]; Pu[o + 1] = P[i + 1]; Pu[o + 2] = P[i + 2]; const l = Math.hypot(Nu[o], Nu[o + 1], Nu[o + 2]) || 1; Nu[o] /= l; Nu[o + 1] /= l; Nu[o + 2] /= l; }
  let TR = new Int32Array(nt * 3), ntr = 0;
  for (let f = 0; f < nt; f++) { const a = U[idx ? idx[f * 3] : f * 3], b = U[idx ? idx[f * 3 + 1] : f * 3 + 1], c = U[idx ? idx[f * 3 + 2] : f * 3 + 2]; if (a === b || b === c || a === c) continue; TR[ntr++] = a; TR[ntr++] = b; TR[ntr++] = c; }
  yield;
  // (and where one patch's open edge runs along another's with its points in between, a T, that edge is split at them: the
  // two sides become one seam (the cloth over it tore open along it, each side pushed out its own way))
  { const ek = (a, b) => a < b ? a * nu + b : b * nu + a, E = new Map();
    for (let j = 0; j < ntr; j++) { const a = TR[j], b = TR[j - j % 3 + (j % 3 + 1) % 3], k = ek(a, b); E.set(k, E.has(k) ? -1 : j); if ((j & 31) === 31 && slice()) yield; }
    const CS = 0.02, H = new Map(), hk = (x, y, z) => ((Math.floor(x / CS) + 32768) * 65536 + (Math.floor(y / CS) + 32768)) * 65536 + (Math.floor(z / CS) + 32768), bnd = [];
    for (const j of E.values()) { if (j < 0) continue; const a = TR[j], b = TR[j - j % 3 + (j % 3 + 1) % 3]; bnd.push(a, b);
      const ia = a * 3, ib = b * 3, m = 0.003, x0 = Math.min(Pu[ia], Pu[ib]) - m, x1 = Math.max(Pu[ia], Pu[ib]) + m, y0 = Math.min(Pu[ia + 1], Pu[ib + 1]) - m, y1 = Math.max(Pu[ia + 1], Pu[ib + 1]) + m, z0 = Math.min(Pu[ia + 2], Pu[ib + 2]) - m, z1 = Math.max(Pu[ia + 2], Pu[ib + 2]) + m;
      for (let x = Math.floor(x0 / CS); x <= Math.floor(x1 / CS); x++) for (let y = Math.floor(y0 / CS); y <= Math.floor(y1 / CS); y++) for (let z = Math.floor(z0 / CS); z <= Math.floor(z1 / CS); z++) {
        const k = ((x + 32768) * 65536 + (y + 32768)) * 65536 + (z + 32768); (H.get(k) || H.set(k, []).get(k)).push(j); } }
    const split = new Map(), done = new Set();      // (edge's triangle slot -> [t, point]...)
    for (let q = 0; q < bnd.length; q++) { if ((q & 31) === 31 && slice()) yield; const u = bnd[q]; if (done.has(u)) continue; done.add(u); const iu = u * 3, L = H.get(hk(Pu[iu], Pu[iu + 1], Pu[iu + 2])); if (!L) continue;
      let best = -1, bd = 0.003, bt = 0;
      for (const j of L) { const a = TR[j], b = TR[j - j % 3 + (j % 3 + 1) % 3]; if (a === u || b === u || E.has(ek(u, a)) || E.has(ek(u, b))) continue;
        const ia = a * 3, ib = b * 3, ex = Pu[ib] - Pu[ia], ey = Pu[ib + 1] - Pu[ia + 1], ez = Pu[ib + 2] - Pu[ia + 2], l2 = ex * ex + ey * ey + ez * ez; if (l2 < 1e-10) continue;
        const t = ((Pu[iu] - Pu[ia]) * ex + (Pu[iu + 1] - Pu[ia + 1]) * ey + (Pu[iu + 2] - Pu[ia + 2]) * ez) / l2; if (t < 0.05 || t > 0.95) continue;
        const d = Math.hypot(Pu[ia] + ex * t - Pu[iu], Pu[ia + 1] + ey * t - Pu[iu + 1], Pu[ia + 2] + ez * t - Pu[iu + 2]);
        if (d < bd && Nu[iu] * Nu[ia] + Nu[iu + 1] * Nu[ia + 1] + Nu[iu + 2] * Nu[ia + 2] > -0.3) { bd = d; best = j; bt = t; } }
      if (best >= 0) (split.get(best) || split.set(best, []).get(best)).push(bt, u); }
    if (split.size) { const T2 = new Int32Array(ntr + split.size * 3 + bnd.length * 3); let n2 = 0, cut = new Set();
      for (const [j, L] of split) { const f = j - j % 3; if (cut.has(f)) split.delete(j); else cut.add(f); }      // (one edge a triangle)
      for (let f = 0; f < ntr; f += 3) { if ((f & 31) === 31 && slice()) yield; let j = -1; for (let k = 0; k < 3; k++) if (split.has(f + k)) j = f + k;
        if (j < 0) { T2[n2++] = TR[f]; T2[n2++] = TR[f + 1]; T2[n2++] = TR[f + 2]; continue; }
        const k = j % 3, a = TR[f + k], b = TR[f + (k + 1) % 3], c = TR[f + (k + 2) % 3], L = split.get(j), o = [];
        for (let i = 0; i < L.length; i += 2) o.push([L[i], L[i + 1]]); o.sort((p, q) => p[0] - q[0]);
        let prev = a; for (const [, u] of o) { if (u === prev) continue; T2[n2++] = prev; T2[n2++] = u; T2[n2++] = c; prev = u; } T2[n2++] = prev; T2[n2++] = b; T2[n2++] = c; }
      fix.tees = split.size; TR = T2; ntr = n2; } }
  const ST =new Int32Array(nu + 1); for (let j = 0; j < ntr; j++) ST[TR[j] + 1] += 2; for (let u = 0; u < nu; u++) ST[u + 1] += ST[u];      // (each point's neighbours)
  const ADJ = new Int32Array(ST[nu]), cur = ST.slice(0, nu);
  for (let j = 0; j < ntr; j += 3) { const a = TR[j], b = TR[j + 1], c = TR[j + 2]; ADJ[cur[a]++] = b; ADJ[cur[a]++] = c; ADJ[cur[b]++] = c; ADJ[cur[b]++] = a; ADJ[cur[c]++] = a; ADJ[cur[c]++] = b; }
  // (and the body without its creases, for where a garment's edges go: along the scan's own wrinkles an edge wandered in and out)
  const Ps = Pu.slice(), Pt = new Float32Array(nu * 3);
  for (let it = 0; it < 20; it++) { const lam = it & 1 ? -0.53 : 0.5, A = it & 1 ? Pt : Ps, B = it & 1 ? Ps : Pt;
    for (let u = 0; u < nu; u++) { const a0 = ST[u], a1 = ST[u + 1], o = u * 3; if (a1 === a0) { B[o] = A[o]; B[o + 1] = A[o + 1]; B[o + 2] = A[o + 2]; continue; }
      let sx = 0, sy = 0, sz = 0; for (let j = a0; j < a1; j++) { const q = ADJ[j] * 3; sx += A[q]; sy += A[q + 1]; sz += A[q + 2]; } const m = 1 / (a1 - a0);
      B[o] = A[o] + lam * (sx * m - A[o]); B[o + 1] = A[o + 1] + lam * (sy * m - A[o + 1]); B[o + 2] = A[o + 2] + lam * (sz * m - A[o + 2]); if ((u & 31) === 31 && slice()) yield; } }
  return { U, rep, nu, Pu, Nu, TR, ntr, ST, ADJ, Ps, fix };
}
function* garmentSteps(rag, src, spec, G) {
  const T0 = performance.now(), tm = {}, lap = (k) => { tm[k] = Math.round((performance.now() - T0) * 10) / 10; G.stage = k; };
  const n = src.attributes.position.count, kH = rag.height / 1.68, P = flat(src.attributes.position), N = flat(src.attributes.normal), SI = flat(src.attributes.skinIndex), SW = flat(src.attributes.skinWeight);
  const MP = src.morphAttributes && src.morphAttributes.position && src.morphAttributes.position[0] ? flat(src.morphAttributes.position[0]) : null;
  const idx = src.index ? src.index.array : null, nt = (idx ? idx.length : n) / 3;
  // 0. one point per place (worked out once per body: every garment on it shares it)
  let TP = TOPO.get(src.uuid); if (!TP) { TP = yield* topoSteps(n, P, N, idx, nt); TOPO.set(src.uuid, TP); }
  const { U, rep, nu, Pu, Nu, TR, ntr, ST, ADJ, Ps } = TP;
  lap('weld'); yield;
  // 1. each point: inside or out (the cut), and how far the cloth stands off it
  let nb = 0; for (let i = 0; i < SI.length; i++) if (SI[i] > nb) nb = SI[i]; const PB = partOfBone(rag, nb + 1), names = rag.defs.map(d => d.name);
  const F = new Float32Array(nu), OFF = new Float32Array(nu), p = new THREE.Vector3(), nn = new THREE.Vector3(), acc = new Float32Array(13), W = {};
  names.forEach((nm, c) => Object.defineProperty(W, nm, { get: () => acc[c], enumerable: true })); Object.defineProperty(W, 'hand', { get: () => acc[11], enumerable: true }); Object.defineProperty(W, 'foot', { get: () => acc[12], enumerable: true });
  const offOf = typeof spec.off === 'function' ? spec.off : null, off0 = (spec.off ?? 0.012) * kH;
  for (let u = 0; u < nu; u++) { const i = rep[u];
    acc.fill(0); for (let k = 0; k < 4; k++) { const w = SW[i * 4 + k]; if (w > 0) { const c = PB[SI[i * 4 + k]]; if (c >= 0) acc[c] += w; } }
    p.set(Ps[u * 3], Ps[u * 3 + 1], Ps[u * 3 + 2]); nn.set(Nu[u * 3], Nu[u * 3 + 1], Nu[u * 3 + 2]); F[u] = spec.cut(p, W, nn); OFF[u] = offOf ? offOf(p, W) : off0; if ((u & 31) === 31 && slice()) yield; }
  // (the cut's line smoothed a little: the scan's skin weights are noisy, an edge along them came out ragged)
  const F2 = new Float32Array(nu);
  for (let it = 0; it < (spec.smoothCut ?? 2); it++) { for (let u = 0; u < nu; u++) { const f = F[u], a0 = ST[u], a1 = ST[u + 1]; if (f < -0.15 || f > 0.15 || a1 === a0) { F2[u] = f; continue; }
    let s = 0; for (let j = a0; j < a1; j++) s += F[ADJ[j]]; F2[u] = 0.5 * f + 0.5 * s / (a1 - a0); } F.set(F2); yield; }
  lap('cut');
  // 2. the cloth: pushed out along the skin's smoothed direction (along the scan's own creases it turned inside out),
  // then smoothed itself (cloth bridges a groove, it doesn't follow it), never nearer the skin than most of its thickness
  const act = new Uint8Array(nu); for (let u = 0; u < nu; u++) act[u] = F[u] > -0.12 ? 1 : 0;
  const Ns = Nu.slice(), Nt = new Float32Array(nu * 3);
  for (let it = 0; it < 3; it++) { for (let u = 0; u < nu; u++) { const o = u * 3; if (!act[u]) { Nt[o] = Ns[o]; Nt[o + 1] = Ns[o + 1]; Nt[o + 2] = Ns[o + 2]; continue; }
    let x = Ns[o], y = Ns[o + 1], z = Ns[o + 2]; for (let j = ST[u]; j < ST[u + 1]; j++) { const q = ADJ[j] * 3; x += Ns[q]; y += Ns[q + 1]; z += Ns[q + 2]; } const l = Math.hypot(x, y, z) || 1; Nt[o] = x / l; Nt[o + 1] = y / l; Nt[o + 2] = z / l; if ((u & 31) === 31 && slice()) yield; } Ns.set(Nt); yield; }
  const O = new Float32Array(nu * 3), Ot = new Float32Array(nu * 3);
  for (let u = 0; u < nu; u++) { const o = u * 3; O[o] = Pu[o] + Ns[o] * OFF[u]; O[o + 1] = Pu[o + 1] + Ns[o + 1] * OFF[u]; O[o + 2] = Pu[o + 2] + Ns[o + 2] * OFF[u]; }
  for (let it = 0; it < (spec.smooth ?? 4); it++) { const lam = it & 1 ? -0.53 : 0.5; Ot.set(O);
    for (let u = 0; u < nu; u++) { const a0 = ST[u], a1 = ST[u + 1]; if (!act[u] || a1 === a0) continue; let x = 0, y = 0, z = 0; for (let j = a0; j < a1; j++) { const q = ADJ[j] * 3; x += Ot[q]; y += Ot[q + 1]; z += Ot[q + 2]; }
      const k = 1 / (a1 - a0), o = u * 3; O[o] += lam * (x * k - Ot[o]); O[o + 1] += lam * (y * k - Ot[o + 1]); O[o + 2] += lam * (z * k - Ot[o + 2]); if ((u & 31) === 31 && slice()) yield; } yield; }
  for (let u = 0; u < nu; u++) { if (!act[u]) continue; const o = u * 3, d = (O[o] - Pu[o]) * Ns[o] + (O[o + 1] - Pu[o + 1]) * Ns[o + 1] + (O[o + 2] - Pu[o + 2]) * Ns[o + 2], m = 0.8 * OFF[u];
    if (d < m) { O[o] += Ns[o] * (m - d); O[o + 1] += Ns[o + 1] * (m - d); O[o + 2] += Ns[o + 2] * (m - d); } }
  // (something hung on his own top, sunglasses on his collar: the cloth goes straight across under it, and it shows)
  if (spec.press) { const [px, py, rx, ry] = spec.press, zm = Pu.reduce((a, v, i) => a + (i % 3 === 2 ? v : 0), 0) / nu, L = []; for (let u = 0; u < nu; u++) { const o = u * 3; if (act[u] && Pu[o + 2] > zm && ((Pu[o] - px) / rx) ** 2 + ((Pu[o + 1] - py) / ry) ** 2 < 1) L.push(u); }
    for (let it = 0; it < 260; it++) { for (const u of L) { const a0 = ST[u], a1 = ST[u + 1], o = u * 3; if (a1 === a0) continue; let x = 0, y = 0, z = 0; for (let j = a0; j < a1; j++) { const q = ADJ[j] * 3; x += O[q]; y += O[q + 1]; z += O[q + 2]; } const k = 1 / (a1 - a0); O[o] = x * k; O[o + 1] = y * k; O[o + 2] = z * k; } if ((it & 3) === 3 && slice()) yield; } }
  lap('cloth'); yield;
  // 3. the triangles: kept, dropped, or cut along the line (a new point where an edge crosses it, shared both sides)
  const map = new Int32Array(nu).fill(-1), edge = new Map(); let cap = 8192, nv = 0;
  let pos = new Float32Array(cap * 3), si = new Uint16Array(cap * 4), sw = new Float32Array(cap * 4), mor = MP ? new Float32Array(cap * 3) : null, bindY = new Float32Array(cap);
  const grow = () => { cap *= 2; const g = (a, k) => { const b = new a.constructor(cap * k); b.set(a); return b; }; pos = g(pos, 3); si = g(si, 4); sw = g(sw, 4); if (mor) mor = g(mor, 3); bindY = g(bindY, 1); };
  const addV = (u) => { if (map[u] >= 0) return map[u]; if (nv >= cap) grow(); const v = nv++, i = rep[u]; map[u] = v;
    for (let c = 0; c < 3; c++) { pos[v * 3 + c] = O[u * 3 + c]; if (mor) mor[v * 3 + c] = MP[i * 3 + c]; }
    for (let k = 0; k < 4; k++) { si[v * 4 + k] = SI[i * 4 + k]; sw[v * 4 + k] = SW[i * 4 + k]; } bindY[v] = Pu[u * 3 + 1]; return v; };
  const SK = { i: null, w: null };
  const cutV = (a, b) => { const kk = a < b ? a * nu + b : b * nu + a; let v = edge.get(kk); if (v !== undefined) return v; if (nv >= cap) grow(); v = nv++; edge.set(kk, v);
    const t = F[a] / (F[a] - F[b]), ia = rep[a], ib = rep[b];
    for (let c = 0; c < 3; c++) { pos[v * 3 + c] = O[a * 3 + c] + (O[b * 3 + c] - O[a * 3 + c]) * t; if (mor) mor[v * 3 + c] = MP[ia * 3 + c] + (MP[ib * 3 + c] - MP[ia * 3 + c]) * t; }
    SK.i = si; SK.w = sw; mixSkin(SI, SW, ia, ib, t, SK, v * 4); bindY[v] = Pu[a * 3 + 1] + (Pu[b * 3 + 1] - Pu[a * 3 + 1]) * t; return v; };
  const D0 = {}; for (const d of rag.defs) D0[d.name] = d; const sA = D0.pelvis.a, sB = D0.chest.b, sT = (y) => Math.min(1, Math.max(0, (y - sA.y) / (sB.y - sA.y))), spX0 = (y) => sA.x + (sB.x - sA.x) * sT(y), spZ0 = (y) => sA.z + (sB.z - sA.z) * sT(y);
  let tris = new Uint32Array(ntr * 2), ntri = 0; const vv = [0, 0, 0], ins = [false, false, false], poly = [];
  const tri = (a, b, c) => { tris[ntri++] = a; tris[ntri++] = b; tris[ntri++] = c; };
  for (let f = 0; f < ntr; f += 3) {
    vv[0] = TR[f]; vv[1] = TR[f + 1]; vv[2] = TR[f + 2];
    let c = 0; for (let k = 0; k < 3; k++) { ins[k] = F[vv[k]] > 0; if (ins[k]) c++; }
    if (c === 0) continue; if (c === 3) { tri(addV(vv[0]), addV(vv[1]), addV(vv[2])); continue; }
    poly.length = 0; for (let k = 0; k < 3; k++) { const a = vv[k], b = vv[(k + 1) % 3]; if (ins[k]) poly.push(addV(a)); if (ins[k] !== ins[(k + 1) % 3]) poly.push(cutV(a, b)); }
    for (let k = 1; k + 1 < poly.length; k++) tri(poly[0], poly[k], poly[k + 1]);
    if ((f & 31) === 31 && slice()) yield;
  }
  tris = tris.slice(0, ntri);
  // (bits cut off on their own (a scrap of it left on an arm where the skin's weights dip): dropped; and the scan's own
  // little holes in the skin (under an arm): closed up, no binding round them)
  { const par = new Int32Array(nv); for (let i = 0; i < nv; i++) par[i] = i; const find = (i) => { while (par[i] !== i) { par[i] = par[par[i]]; i = par[i]; } return i; };
    for (let f = 0; f < ntri; f += 3) { if (f % 96 === 0 && slice()) yield; const a = find(tris[f]), b = find(tris[f + 1]), c = find(tris[f + 2]); par[b] = a; par[find(c)] = a; }
    const area = new Map(), ta = (f) => { const a = tris[f] * 3, b = tris[f + 1] * 3, c = tris[f + 2] * 3, ux = pos[b] - pos[a], uy = pos[b + 1] - pos[a + 1], uz = pos[b + 2] - pos[a + 2], wx = pos[c] - pos[a], wy = pos[c + 1] - pos[a + 1], wz = pos[c + 2] - pos[a + 2]; return Math.hypot(uy * wz - uz * wy, uz * wx - ux * wz, ux * wy - uy * wx) / 2; };
    const cen = new Map(); for (let f = 0; f < ntri; f += 3) { if (f % 96 === 0 && slice()) yield; const k = find(tris[f]), a = ta(f); area.set(k, (area.get(k) || 0) + a); let c = cen.get(k); if (!c) cen.set(k, c = new THREE.Vector3()); const i = tris[f] * 3; c.x += pos[i] * a; c.y += pos[i + 1] * a; c.z += pos[i + 2] * a; }
    for (const [k, c] of cen) c.divideScalar(area.get(k) || 1);
    const big = Math.max(...area.values()), keepA = Math.min(big, (typeof spec.island === 'number' ? spec.island : 0.012) * kH * kH), keeps = new Map(); let n2 = 0;
    for (const [k, a] of area) keeps.set(k, a >= keepA || (typeof spec.island === 'function' && !!spec.island(a / (kH * kH), cen.get(k))));
    for (let f = 0; f < ntri; f += 3) if (keeps.get(find(tris[f]))) { tris[n2++] = tris[f]; tris[n2++] = tris[f + 1]; tris[n2++] = tris[f + 2]; }
    ntri = n2; tris = tris.slice(0, ntri); }
  yield;
  yield; { const EK = new Float64Array(ntri); for (let f = 0; f < ntri; f += 3) { if (f % 96 === 0 && slice()) yield; for (let k = 0; k < 3; k++) { const a = tris[f + k], b = tris[f + (k === 2 ? 0 : k + 1)]; EK[f + k] = a < b ? a * nv + b : b * nv + a; } }
    EK.sort(); const B1 = new Int32Array(nv).fill(-1), B2 = new Int32Array(nv).fill(-1), link = (a, b) => { if (B1[a] < 0) B1[a] = b; else if (B2[a] < 0) B2[a] = b; };
    for (let i = 0; i < EK.length;) { let j = i + 1; while (j < EK.length && EK[j] === EK[i]) j++; if (j - i === 1) { const kk = EK[i], a = Math.floor(kk / nv), b = kk - a * nv; link(a, b); link(b, a); } i = j; }
    // (cracks: where the scan's skin folds over itself the cloth's edge runs in and straight back out, a slit a few mm wide.
    // Each is sewn shut from its tip to its mouth, side to side, and only the edge's real line keeps its binding)
    const OPP = new Map(); for (let i = 0; i < EK.length;) { let j = i + 1; while (j < EK.length && EK[j] === EK[i]) j++; if (j - i === 1) OPP.set(EK[i], -1); i = j; }
    for (let f = 0; f < ntri; f += 3) { if (f % 96 === 0 && slice()) yield; for (let k = 0; k < 3; k++) { const a = tris[f + k], b = tris[f + (k + 1) % 3], kk = a < b ? a * nv + b : b * nv + a; if (OPP.has(kk)) OPP.set(kk, a * 4194304 + tris[f + (k + 2) % 3]); } }
    const zt = [], ZW = 0.0105 * kH, d2 = (a, b) => (pos[a * 3] - pos[b * 3]) ** 2 + (pos[a * 3 + 1] - pos[b * 3 + 1]) ** 2 + (pos[a * 3 + 2] - pos[b * 3 + 2]) ** 2;
    const sew = (p, q, x) => { const kk = p < q ? p * nv + q : q * nv + p, o = OPP.get(kk); if (o !== undefined && o >= 0 && Math.floor(o / 4194304) === p) zt.push(q, p, x); else zt.push(p, q, x); };
    const zip = (L) => { const N = L.length; if (N < 12) return L; const cutOut = new Uint8Array(N); let any = false;
      for (let i = 0; i < N; i++) { if (cutOut[i]) continue; let jb = -1; for (let s = 4; s <= Math.min(60, N / 2 - 1); s++) { const j = (i + s) % N; if (cutOut[j]) break; if (d2(L[i], L[j]) < ZW * ZW) jb = j; }
        if (jb < 0) continue;
        // (only a gap: the chord across must leave the cloth, not cross it (a sharp corner of the cloth looks the same))
        const a = L[i], b = L[(i + 1) % N], kk = a < b ? a * nv + b : b * nv + a, o = OPP.get(kk); if (o === undefined || o < 0) continue; const c = o % 4194304;
        const mx = (pos[a * 3] + pos[b * 3]) / 2, my = (pos[a * 3 + 1] + pos[b * 3 + 1]) / 2, mz = (pos[a * 3 + 2] + pos[b * 3 + 2]) / 2, J = L[jb];
        if ((pos[J * 3] - pos[a * 3]) * (pos[c * 3] - mx) + (pos[J * 3 + 1] - pos[a * 3 + 1]) * (pos[c * 3 + 1] - my) + (pos[J * 3 + 2] - pos[a * 3 + 2]) * (pos[c * 3 + 2] - mz) > 0) continue;
        let x = i, y = jb; while (((y - x + N) % N) > 1) { const xn = (x + 1) % N, yp = (y - 1 + N) % N;
          if (xn === yp) { sew(L[x], L[xn], L[y]); x = xn; break; }
          if (d2(L[xn], L[y]) < d2(L[x], L[yp])) { sew(L[x], L[xn], L[y]); x = xn; } else { sew(L[yp], L[y], L[x]); y = yp; } }
        for (let s = (i + 1) % N; s !== jb; s = (s + 1) % N) cutOut[s] = 1; any = true; }
      return any ? L.filter((v, k) => !cutOut[k]) : L; };
    const seen = new Uint8Array(nv), add = [], hole = typeof spec.hole === 'function' ? spec.hole : (len) => len < (spec.hole ?? 0.2) * kH, _hc = new THREE.Vector3();
    for (let st = 0; st < nv; st++) { if (B1[st] < 0 || seen[st]) continue; const L = [st]; seen[st] = 1; let prev = -1, cu = st;
      for (;;) { let nx = B1[cu]; if (nx < 0 || nx === prev || seen[nx]) { nx = B2[cu]; if (nx < 0 || nx === prev || seen[nx]) break; } L.push(nx); seen[nx] = 1; prev = cu; cu = nx; }
      const L2 = zip(L); if (L2 !== L) { L.length = 0; L.push(...L2); }
      let len = 0; for (let j = 0; j < L.length; j++) { const a = L[j] * 3, b = L[(j + 1) % L.length] * 3; len += Math.hypot(pos[b] - pos[a], pos[b + 1] - pos[a + 1], pos[b + 2] - pos[a + 2]); }
      if (L.length >= 3) { _hc.set(0, 0, 0); for (const v of L) _hc.x += pos[v * 3], _hc.y += pos[v * 3 + 1], _hc.z += pos[v * 3 + 2]; _hc.divideScalar(L.length); if (hole(len, _hc)) add.push(L); } }
    yield;
    if (zt.length) { const T2 = new Uint32Array(tris.length + zt.length); T2.set(tris); T2.set(zt, tris.length); tris = T2; ntri = tris.length; } G.sewn = zt.length / 3;
    for (const L of add) { if (nv >= cap) grow(); const c = nv++, m = L.length; let cx = 0, cy = 0, cz = 0, by = 0;
      for (const v of L) { cx += pos[v * 3]; cy += pos[v * 3 + 1]; cz += pos[v * 3 + 2]; by += bindY[v]; }
      pos[c * 3] = cx / m; pos[c * 3 + 1] = cy / m; pos[c * 3 + 2] = cz / m; bindY[c] = by / m; let bv = L[0], ba = 9; for (const v of L) { let aw = 0; for (let k = 0; k < 4; k++) { const pp = PB[si[v * 4 + k]]; if (pp === 11 || (pp >= 0 && /Arm/.test(names[pp]))) aw += sw[v * 4 + k]; } if (aw < ba) { ba = aw; bv = v; } }      // (moving as its least arm-moved edge does: a hole under an arm)
      for (let k = 0; k < 4; k++) { si[c * 4 + k] = si[bv * 4 + k]; sw[c * 4 + k] = sw[bv * 4 + k]; }
      if (mor) for (let k = 0; k < 3; k++) { let s2 = 0; for (const v of L) s2 += mor[v * 3 + k]; mor[c * 3 + k] = s2 / m; }
      // (facing out: away from the spine)
      const ox = pos[c * 3] - spX0(pos[c * 3 + 1]), oz = pos[c * 3 + 2] - spZ0(pos[c * 3 + 1]); const T2 = new Uint32Array(tris.length + m * 3); T2.set(tris); let q = tris.length;
      for (let j = 0; j < m; j++) { let a = L[j], b = L[(j + 1) % m]; const ux = pos[a * 3] - pos[c * 3], uz = pos[a * 3 + 2] - pos[c * 3 + 2], wx = pos[b * 3] - pos[c * 3], wz = pos[b * 3 + 2] - pos[c * 3 + 2], uy = pos[a * 3 + 1] - pos[c * 3 + 1], wy = pos[b * 3 + 1] - pos[c * 3 + 1];
        const nx = uy * wz - uz * wy, nz = ux * wy - uy * wx; if (nx * ox + nz * oz < 0) { const t2 = a; a = b; b = t2; } T2[q++] = c; T2[q++] = a; T2[q++] = b; }
      tris = T2; ntri = tris.length; }
    G.holes = add.length; }
  yield;
  { const used = new Int32Array(nv).fill(-1); let n2 = 0; for (let f = 0; f < ntri; f++) { const v = tris[f]; if (used[v] < 0) used[v] = n2++; }      // (only the points still in it)
    if (n2 < nv) { const pk = (A, k) => { const B = new A.constructor(Math.max(n2, 1) * k); for (let v = 0; v < nv; v++) if (used[v] >= 0) for (let c = 0; c < k; c++) B[used[v] * k + c] = A[v * k + c]; return B; };
      pos = pk(pos, 3); si = pk(si, 4); sw = pk(sw, 4); if (mor) mor = pk(mor, 3); bindY = pk(bindY, 1); for (let f = 0; f < ntri; f++) tris[f] = used[tris[f]]; nv = cap = n2; } }
  yield;
  // (its own normals, from its own shape: area-weighted round each point)
  const nrm = new Float32Array(nv * 3);
  for (let f = 0; f < ntri; f += 3) { const a = tris[f] * 3, b = tris[f + 1] * 3, c = tris[f + 2] * 3, ux = pos[b] - pos[a], uy = pos[b + 1] - pos[a + 1], uz = pos[b + 2] - pos[a + 2], wx = pos[c] - pos[a], wy = pos[c + 1] - pos[a + 1], wz = pos[c + 2] - pos[a + 2];
    const nx = uy * wz - uz * wy, ny = uz * wx - ux * wz, nz = ux * wy - uy * wx; for (const q of [a, b, c]) { nrm[q] += nx; nrm[q + 1] += ny; nrm[q + 2] += nz; } }
  for (let v = 0; v < nv; v++) { const o = v * 3, l = Math.hypot(nrm[o], nrm[o + 1], nrm[o + 2]) || 1; nrm[o] /= l; nrm[o + 1] /= l; nrm[o + 2] /= l; }
  lap('clip'); yield;
  // 4. its picture, laid round the body by real distance: round each height the body's outline (its farthest points from
  // the spine, by angle, smoothed round and up and down), measured along it from the middle of the back for the back and
  // from the middle of the front for the front (as a garment's two panels are: a line down either stays straight, the
  // belly's give is taken up at the sides, under the arms); v: metres up. Words keep their size round the curve.
  const D = {}; for (const d of rag.defs) D[d.name] = d;
  const SA = D.pelvis.a, SB = D.chest.b, spT = (y) => Math.min(1, Math.max(0, (y - SA.y) / (SB.y - SA.y))), spX = (y) => SA.x + (SB.x - SA.x) * spT(y), spZ = (y) => SA.z + (SB.z - SA.z) * spT(y);
  let y0 = Infinity, y1 = -Infinity; for (let i = 0; i < nv; i++) { const y = pos[i * 3 + 1]; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  const BAND = 0.02 * kH, BINS = 96, NB = Math.max(2, Math.ceil((y1 - y0) / BAND) + 2), R = new Float32Array(NB * BINS), dph = 2 * Math.PI / BINS, PI = Math.PI;
  const phiOf = (x, z, y) => Math.atan2(-(x - spX(y)), -(z - spZ(y)));      // (0 the middle of the back, + round to their right)
  for (let i = 0; i < nv; i++) { if ((i & 31) === 31 && slice()) yield; const x = pos[i * 3], y = pos[i * 3 + 1], z = pos[i * 3 + 2], sx = spX(y), sz = spZ(y), b = Math.min(NB - 1, Math.floor((y - y0) / BAND)), k = Math.min(BINS - 1, Math.floor((Math.atan2(-(x - sx), -(z - sz)) + PI) / dph));
    const rr = Math.hypot(x - sx, z - sz); if (rr > R[b * BINS + k]) R[b * BINS + k] = rr; }
  for (let b = 0; b < NB; b++) { const o = b * BINS; let any = false; for (let k = 0; k < BINS; k++) if (R[o + k]) { any = true; break; } if (!any) continue;
    for (let k = 0; k < BINS; k++) if (!R[o + k]) { let a = 1; while (a < BINS / 2 && !R[o + (k + a) % BINS] && !R[o + (k - a + BINS) % BINS]) a++; const u = R[o + (k + a) % BINS], d = R[o + (k - a + BINS) % BINS]; R[o + k] = u && d ? (u + d) / 2 : u || d; } }
  for (let b = 0; b < NB; b++) { const o = b * BINS; if (R[o]) continue; let j = 1; while (j < NB && !((b + j < NB && R[(b + j) * BINS]) || (b - j >= 0 && R[(b - j) * BINS]))) j++; const s2 = b + j < NB && R[(b + j) * BINS] ? b + j : b - j; if (s2 >= 0 && s2 < NB) R.copyWithin(o, s2 * BINS, s2 * BINS + BINS); }
  yield; const Rs = new Float32Array(R.length);
  for (let pass = 0; pass < 3; pass++) { if (slice()) yield; for (let b = 0; b < NB; b++) for (let k = 0; k < BINS; k++) { let s = 0, w = 0; for (let d = -3; d <= 3; d++) { const ww = 4 - Math.abs(d); s += R[b * BINS + (k + d + BINS) % BINS] * ww; w += ww; } Rs[b * BINS + k] = s / w; }
    if (slice()) yield; for (let b = 0; b < NB; b++) for (let k = 0; k < BINS; k++) { let s = 0, w = 0; for (let d = -2; d <= 2; d++) { const bb = Math.min(NB - 1, Math.max(0, b + d)), ww = 3 - Math.abs(d); s += Rs[bb * BINS + k] * ww; w += ww; } R[b * BINS + k] = s / w; } }
  // (A: the distance round each outline from the middle of the front on their left, at each of BINS + 1 angles -pi..pi)
  const A = new Float32Array(NB * (BINS + 1)), C = new Float32Array(NB);
  for (let b = 0; b < NB; b++) { const o = b * (BINS + 1), r = b * BINS; A[o] = 0;
    for (let k = 0; k < BINS; k++) { const re0 = (R[r + (k + BINS - 1) % BINS] + R[r + k]) / 2, re1 = (R[r + k] + R[r + (k + 1) % BINS]) / 2; A[o + k + 1] = A[o + k] + Math.sqrt((R[r + k] * dph) ** 2 + (re1 - re0) ** 2); } C[b] = A[o + BINS]; }
  const Hs = Array.from(C).filter(x => x > 0).sort((a, b) => a - b), Href = (Hs[Hs.length >> 1] || 1) / 2;      // (half the way round, the same at every height)
  const PA = 0.36 * PI, PB2 = 0.64 * PI, seamBack = spec.seam === 'back';
  const Aat = (b, ph) => { const x = Math.min(BINS, Math.max(0, (ph + PI) / dph)), k = Math.min(BINS - 1, Math.floor(x)), o = b * (BINS + 1); return A[o + k] + (A[o + k + 1] - A[o + k]) * (x - k); };
  // (each height, each side: the back panel's width out to the side, where the front panel starts, and the give between)
  const SD = new Float32Array(NB * 7); let kMin = Infinity;
  for (let b = 0; b < NB; b++) { const A0 = Aat(b, 0), Cb = C[b], o = b * 7; SD[o] = A0;
    const laR = Aat(b, PA) - A0, lbR = Aat(b, PB2) - A0, mbR = Href - (Cb - Aat(b, PB2)), laL = A0 - Aat(b, -PA), lbL = A0 - Aat(b, -PB2), mbL = Href - Aat(b, -PB2);
    SD[o + 1] = laR; SD[o + 2] = (mbR - laR) / ((lbR - laR) || 1); SD[o + 3] = laL; SD[o + 4] = (mbL - laL) / ((lbL - laL) || 1); SD[o + 5] = Cb;
    if (C[b] > 0) kMin = Math.min(kMin, SD[o + 2], SD[o + 4]); }
  const sOf = (b, ph) => { const sg = ph < 0 ? -1 : 1, a = sg * ph, o = b * 7, A0 = SD[o]; let m;
    if (a >= PB2) m = Href - (sg > 0 ? SD[o + 5] - Aat(b, a) : Aat(b, -a));
    else { const L = sg > 0 ? Aat(b, a) - A0 : A0 - Aat(b, -a); if (a <= PA) m = L; else { const la = SD[o + (sg > 0 ? 1 : 3)]; m = la + (L - la) * SD[o + (sg > 0 ? 2 : 4)]; } }
    return sg * (seamBack ? m - Href : m); };
  const uv = new Float32Array(nv * 2); let S0 = Infinity, S1 = -Infinity;
  for (let i = 0; i < nv; i++) { if ((i & 31) === 31 && slice()) yield; const x = pos[i * 3], y = pos[i * 3 + 1], z = pos[i * 3 + 2], bf = (y - y0) / BAND - 0.5, b = Math.max(0, Math.min(NB - 1, Math.floor(bf))), b2 = Math.min(NB - 1, b + 1), f = Math.max(0, Math.min(1, bf - b)), ph = phiOf(x, z, y);
    const s = sOf(b, ph) * (1 - f) + sOf(b2, ph) * f; uv[i * 2] = s; uv[i * 2 + 1] = y; if (s < S0) S0 = s; if (s > S1) S1 = s; if ((i & 31) === 31 && slice()) yield; }
  // (a triangle across the picture's own join (the middle of the front, or of the back): its points on the far side
  // copied, carried on past the end of the picture: the picture's start is drawn again past its end)
  const extra = [], dupOf = new Map(); let wrapped = 0;
  for (let f = 0; f < ntri; f += 3) { if (f % 96 === 0 && slice()) yield; const sa = uv[tris[f] * 2], sb = uv[tris[f + 1] * 2], sc = uv[tris[f + 2] * 2];
    if (Math.max(sa, sb, sc) - Math.min(sa, sb, sc) < Href) continue; wrapped++;
    for (let k = 0; k < 3; k++) { const v = tris[f + k]; if (uv[v * 2] >= 0) continue; let d = dupOf.get(v); if (d === undefined) { d = nv + extra.length; extra.push(v); dupOf.set(v, d); } tris[f + k] = d; } }
  const nv2 = nv + extra.length;
  let S1w = S1; for (const v of extra) { const s = uv[v * 2] + 2 * Href; if (s > S1w) S1w = s; }
  // (the picture covers the garment: a metre is as many pixels both ways; its longer side `size` pixels)
  const size = spec.size || 1024, Sw = S1w - S0 + 0.02, Yh = y1 - y0 + 0.02, ppm = size / Math.max(Sw, Yh), PW = Math.ceil(Sw * ppm / 4) * 4, PH = Math.ceil(Yh * ppm / 4) * 4;
  const PP = { S0: S0 - 0.01, S1: S1 + 0.01, Y0: y0 - 0.01, Y1: y1 + 0.01, w: PW, h: PH, ppm, kH, Href, seam: seamBack ? 'back' : 'front',
    x: (s) => (s - (S0 - 0.01)) * ppm, y: (y) => ((y1 + 0.01) - y) * ppm };
  // (where a print goes, in metres from the middle line, as you look at it: + to your right, front or back)
  PP.frontX = (d) => PP.x(seamBack ? d : d > 0 ? -Href + d : Href + d);
  PP.backX = (d) => PP.x(seamBack ? (d > 0 ? -Href + d : Href + d) : d);
  const UV = new Float32Array(nv2 * 2);
  for (let i = 0; i < nv2; i++) { if ((i & 31) === 31 && slice()) yield; const v = i < nv ? i : extra[i - nv], s = uv[v * 2] + (i < nv ? 0 : 2 * Href); UV[i * 2] = PP.x(s) / PW; UV[i * 2 + 1] = 1 - PP.y(uv[v * 2 + 1]) / PH; }
  PP.at = (s, y) => frame(s, y);
  lap('uv'); yield;
  const dup = (a, k) => { const b = new a.constructor(nv2 * k); b.set(a.subarray(0, nv * k)); for (let i = nv; i < nv2; i++) { const v = extra[i - nv]; for (let c = 0; c < k; c++) b[i * k + c] = a[v * k + c]; } return b; };
  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.BufferAttribute(dup(pos, 3), 3)); geom.setAttribute('normal', new THREE.BufferAttribute(dup(nrm, 3), 3)); geom.setAttribute('uv', new THREE.BufferAttribute(UV, 2));
  geom.setAttribute('skinIndex', new THREE.BufferAttribute(dup(si, 4), 4)); geom.setAttribute('skinWeight', new THREE.BufferAttribute(dup(sw, 4), 4));
  if (mor) { geom.morphAttributes.position = [new THREE.BufferAttribute(dup(mor, 3), 3)]; geom.morphTargetsRelative = src.morphTargetsRelative; }
  geom.setIndex(new THREE.BufferAttribute(nv2 > 65535 ? tris : new Uint16Array(tris), 1)); geom.userData.shared = true; keep(geom);
  // 5. the picture, its surface and its shine (what's drawn at the picture's start drawn again past its end: the join)
  const cv = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); draw(g, c); return c; };
  const wrapCopy = (g, c, k) => { if (!wrapped) return; const xs = Math.floor(PP.x(-Href) / k), xd = Math.floor(PP.x(Href) / k), w = Math.min(c.width - xd, Math.ceil((S1w - Href + 0.01) * ppm / k) + 1); if (w > 0 && xs >= 0) g.drawImage(c, xs, 0, w, c.height, xd, 0, w, c.height); };
  const mapT = keep(new THREE.CanvasTexture(cv(PW, PH, (g, c) => { g.fillStyle = spec.color || '#888'; g.fillRect(0, 0, PW, PH); spec.paint && spec.paint(g, PP); wrapCopy(g, c, 1); }))); mapT.colorSpace = THREE.SRGBColorSpace; mapT.anisotropy = 4; yield;
  const half = { ...PP, w: PW / 2, h: PH / 2, ppm: ppm / 2, x: (s) => PP.x(s) / 2, y: (y) => PP.y(y) / 2, frontX: (d) => PP.frontX(d) / 2, backX: (d) => PP.backX(d) / 2 };
  const bumpT = spec.bump ? keep(new THREE.CanvasTexture(cv(PW / 2, PH / 2, (g, c) => { g.fillStyle = '#808080'; g.fillRect(0, 0, PW / 2, PH / 2); spec.bump(g, half); wrapCopy(g, c, 2); }))) : null;
  const specT = spec.spec ? keep(new THREE.CanvasTexture(cv(PW / 2, PH / 2, (g, c) => { g.fillStyle = '#000'; g.fillRect(0, 0, PW / 2, PH / 2); spec.spec(g, half); wrapCopy(g, c, 2); }))) : null;
  const inner = spec.inner ? new THREE.Color(spec.inner) : null;
  const M = keep(new THREE.MeshPhongMaterial({ map: mapT, color: 0xe6e6e6, emissive: new THREE.Color(spec.emissive ?? 0x3a3a3a), emissiveMap: mapT, side: THREE.DoubleSide, shininess: spec.shininess ?? 18, specular: new THREE.Color(spec.specular ?? 0x2a2a2a), bumpMap: bumpT, bumpScale: spec.bumpScale ?? 1.2, specularMap: specT }));
  lap('paint'); yield;
  // 6. the bound edges: each opening's outline (the edges only one triangle has), smoothed, with a tape round it
  let rimGeo = null, rimMat = null, nLoops = 0;
  if (spec.rim !== false) { const rr = spec.rim || {}, R2 = (rr.r ?? 0.0032) * kH, Wd = (rr.w ?? 0.007) * kH, SEG = 8;
    const EK = new Float64Array(ntri); for (let f = 0; f < ntri; f += 3) for (let k = 0; k < 3; k++) { let a = tris[f + k], b = tris[f + (k === 2 ? 0 : k + 1)]; if (a >= nv) a = extra[a - nv]; if (b >= nv) b = extra[b - nv]; EK[f + k] = a < b ? a * nv + b : b * nv + a; }
    yield; EK.sort(); yield; const B1 = new Int32Array(nv).fill(-1), B2 = new Int32Array(nv).fill(-1), link = (a, b) => { if (B1[a] < 0) B1[a] = b; else if (B2[a] < 0) B2[a] = b; };
    for (let i = 0; i < EK.length;) { let j = i + 1; while (j < EK.length && EK[j] === EK[i]) j++; if (j - i === 1) { const kk = EK[i], a = Math.floor(kk / nv), b = kk - a * nv; link(a, b); link(b, a); } i = j; }
    const seen = new Uint8Array(nv), loops = []; let np = 0;
    for (let st = 0; st < nv; st++) { if (B1[st] < 0 || seen[st]) continue; const L = [st]; seen[st] = 1; let prev = -1, cu = st;
      for (;;) { let nx = B1[cu]; if (nx < 0 || nx === prev || seen[nx]) { nx = B2[cu]; if (nx < 0 || nx === prev || seen[nx]) break; } L.push(nx); seen[nx] = 1; prev = cu; cu = nx; }
      if (L.length > 8) { loops.push(L); np += L.length + 1; } }
    nLoops = loops.length; yield;
    if (np) { const nvr = np * (SEG + 1), rp = new Float32Array(nvr * 3), rn = new Float32Array(nvr * 3), ruv = new Float32Array(nvr * 2), rsi = new Uint16Array(nvr * 4), rsw = new Float32Array(nvr * 4), rmor = mor ? new Float32Array(nvr * 3) : null, rix = [];
      let q = 0;
      for (const L of loops) { const m = L.length; let L3 = new Float32Array(m * 3), Q3 = new Float32Array(m * 3);
        for (let j = 0; j < m; j++) { const i = L[j] * 3; L3[j * 3] = pos[i]; L3[j * 3 + 1] = pos[i + 1]; L3[j * 3 + 2] = pos[i + 2]; }
        for (let it = 0; it < 4; it++) { for (let j = 0; j < m; j++) { const a = ((j + m - 1) % m) * 3, b = ((j + 1) % m) * 3, o = j * 3; for (let c = 0; c < 3; c++) Q3[o + c] = L3[o + c] * 0.5 + (L3[a + c] + L3[b + c]) * 0.25; } const t = L3; L3 = Q3; Q3 = t; }
        let along = 0; const base = q;
        for (let j = 0; j <= m; j++) { const jj = j % m, i = L[jj], o = jj * 3, a = ((jj + m - 1) % m) * 3, b = ((jj + 1) % m) * 3;
          let tx = L3[b] - L3[a], ty = L3[b + 1] - L3[a + 1], tz = L3[b + 2] - L3[a + 2]; const tl = Math.hypot(tx, ty, tz) || 1; tx /= tl; ty /= tl; tz /= tl;
          let nx = nrm[i * 3], ny = nrm[i * 3 + 1], nz = nrm[i * 3 + 2]; const dt = nx * tx + ny * ty + nz * tz; nx -= tx * dt; ny -= ty * dt; nz -= tz * dt; const nl = Math.hypot(nx, ny, nz) || 1; nx /= nl; ny /= nl; nz /= nl;
          const bx = ty * nz - tz * ny, by = tz * nx - tx * nz, bz = tx * ny - ty * nx;
          if (j > 0) along += Math.hypot(L3[o] - L3[a], L3[o + 1] - L3[a + 1], L3[o + 2] - L3[a + 2]);
          for (let k = 0; k <= SEG; k++, q++) { const an = k / SEG * PI * 2, ca = Math.cos(an), sa = Math.sin(an);
            rp[q * 3] = L3[o] + nx * ca * R2 + bx * sa * Wd; rp[q * 3 + 1] = L3[o + 1] + ny * ca * R2 + by * sa * Wd; rp[q * 3 + 2] = L3[o + 2] + nz * ca * R2 + bz * sa * Wd;
            let dx = nx * ca / R2 + bx * sa / Wd, dy = ny * ca / R2 + by * sa / Wd, dz = nz * ca / R2 + bz * sa / Wd; const dl = Math.hypot(dx, dy, dz) || 1; rn[q * 3] = dx / dl; rn[q * 3 + 1] = dy / dl; rn[q * 3 + 2] = dz / dl;
            ruv[q * 2] = along / (0.05 * kH); ruv[q * 2 + 1] = k / SEG;
            for (let c = 0; c < 4; c++) { rsi[q * 4 + c] = si[i * 4 + c]; rsw[q * 4 + c] = sw[i * 4 + c]; } if (rmor) { rmor[q * 3] = mor[i * 3]; rmor[q * 3 + 1] = mor[i * 3 + 1]; rmor[q * 3 + 2] = mor[i * 3 + 2]; } }
          if (j > 0) for (let k = 0; k < SEG; k++) { const a0 = base + (j - 1) * (SEG + 1) + k, b0 = base + j * (SEG + 1) + k; rix.push(a0, b0, a0 + 1, b0, b0 + 1, a0 + 1); } } yield; }
      rimGeo = new THREE.BufferGeometry(); rimGeo.setAttribute('position', new THREE.BufferAttribute(rp, 3)); rimGeo.setAttribute('normal', new THREE.BufferAttribute(rn, 3)); rimGeo.setAttribute('uv', new THREE.BufferAttribute(ruv, 2));
      rimGeo.setAttribute('skinIndex', new THREE.BufferAttribute(rsi, 4)); rimGeo.setAttribute('skinWeight', new THREE.BufferAttribute(rsw, 4)); if (rmor) { rimGeo.morphAttributes.position = [new THREE.BufferAttribute(rmor, 3)]; rimGeo.morphTargetsRelative = src.morphTargetsRelative; }
      rimGeo.setIndex(nvr > 65535 ? new THREE.Uint32BufferAttribute(rix, 1) : new THREE.Uint16BufferAttribute(rix, 1)); rimGeo.userData.shared = true; keep(rimGeo);
      const st = tex('rimstitch|' + (rr.color || '#222') + '|' + (rr.stitch || '#555'), 128, 32, (g, w, h) => { g.fillStyle = rr.color || '#222'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(255,255,255,0.06)'; for (let x = 0; x < w; x += 4) g.fillRect(x, 0, 2, h);
        g.fillStyle = rr.stitch || '#555'; for (let x = 2; x < w; x += 16) { g.fillRect(x, h * 0.18, 9, 2); g.fillRect(x, h * 0.78, 9, 2); } }, { repeat: true });
      rimMat = keep(new THREE.MeshPhongMaterial({ map: st, color: 0xe6e6e6, emissive: 0x3a3a3a, emissiveMap: st, shininess: 12, specular: 0x1a1a1a })); }
  }
  lap('rim');
  // 7. a point on it, for what's fixed to it: the nearest of its points to (s, y) on the picture
  function frame(s, y) { const u = PP.x(s) / PW, v = 1 - PP.y(y) / PH; let best = -1, bd = Infinity; for (let i = 0; i < nv; i++) { const d = (UV[i * 2] - u) ** 2 * PW * PW + (UV[i * 2 + 1] - v) ** 2 * PH * PH; if (d < bd) { bd = d; best = i; } }
    return best < 0 ? null : { p: new THREE.Vector3(pos[best * 3], pos[best * 3 + 1], pos[best * 3 + 2]), n: new THREE.Vector3(nrm[best * 3], nrm[best * 3 + 1], nrm[best * 3 + 2]), i: best, err: Math.sqrt(bd) / ppm }; }
  let by0 = Infinity, by1 = -Infinity; for (let i = 0; i < nv; i++) { if (bindY[i] < by0) by0 = bindY[i]; if (bindY[i] > by1) by1 = bindY[i]; }
  // (its point nearest a point of the body in its bind pose: where a clip or an epaulette goes)
  const near = (q) => { let best = 0, bd = Infinity; for (let i = 0; i < nv; i++) { const d = (pos[i * 3] - q.x) ** 2 + (pos[i * 3 + 1] - q.y) ** 2 + (pos[i * 3 + 2] - q.z) ** 2; if (d < bd) { bd = d; best = i; } }
    return { p: new THREE.Vector3(pos[best * 3], pos[best * 3 + 1], pos[best * 3 + 2]), n: new THREE.Vector3(nrm[best * 3], nrm[best * 3 + 1], nrm[best * 3 + 2]), i: best }; };
  Object.assign(G, { geo: geom, mat: M, fs: GARMENT_FS(inner), rim: rimGeo, rimMat, rimFs: GARMENT_FS(null), frame, near, P: PP, y0: by0, y1: by1, tm, verts: nv2, src: { n, nu, ...TP.fix }, loops: nLoops, wrapped, kMin });
}
// ================================================================ MORE HELPERS (group A, 2.31.328: Ronnie's and on)
// onFloor(em, x, y, z)  a point in his own frame (x to his left, y up from the floor under him, z ahead; metres for a
//                       1.68m man) in the world. fwdOf(r) / leftOf(r): his flat forward and left
// endAt(em, part, end, bob)  where a part's end ('a', 'b') or middle is this frame, from the pose so far (hips lowered by bob)
// tipNow(r, S, back)    after the body's moved (late): `back` m in from his fingertips (~0.03 between finger and thumb, ~0.075 palm)
// squat(r, a, o)        thighs tipped forward a (radians) and out by o, the feet kept where they stood: returns the bob
// chain(t, keys, out)   keyframes for a point: keys[0]() then each [from, to, f] it moves on to
// bake(key, make)       parts merged into one shape with a group per material (one draw each), once for everyone:
//                       make() gives [[geometry, material no.], ...]
// slab(w, h, d, r, bv)  a slab with rounded corners and eased edges; lump(r, detail): a dented ball; rnd(i): 0..1
// keepMat(m)            a material shared at module level (never disposed with a prop)
// surface(rag, x, y, r) the front of his body (bind pose, the model's frame) at (x, y): the furthest-forward point of his
//                       skin within r of it, and its normal ({ p, n }, worked out once per body); nose(rag): the tip of his nose
export const onFloor = (em, x, y, z, out = new THREE.Vector3()) => { const r = em.c.rag; em.L(x, y, z, out); out.y += floorAt(r.root.x, r.root.z); return out; };
export const fwdOf = (r, out = new THREE.Vector3()) => out.set(Math.sin(r.yaw), 0, Math.cos(r.yaw));
export const leftOf = (r, out = new THREE.Vector3()) => out.set(Math.cos(r.yaw), 0, -Math.sin(r.yaw));
export function endAt(em, part, end, bob = 0, out = new THREE.Vector3()) {
  const r = em.c.rag, P = r.parts[part]; if (em.warm || !P) return out.set(r.root.x, r.root.y, r.root.z);
  const f = fk(em, part, bob), d = P.def; return out.copy(end === 'a' ? d.a : end === 'b' ? d.b : d.center).sub(d.center).applyQuaternion(f.q).add(f.p);
}
// (a point fixed to a part in the bind pose (the model's frame), where it is this frame: the pose so far, hips lowered by bob)
export function onPart(em, part, p, bob = 0, out = new THREE.Vector3()) {
  const r = em.c.rag, P = r.parts[part]; if (em.warm || !P) return out.set(r.root.x, r.root.y, r.root.z);
  const f = fk(em, part, bob); return out.copy(p).sub(P.def.center).applyQuaternion(f.q).add(f.p);
}
const _hq = new THREE.Quaternion(), _hv = new THREE.Vector3(), _hs = new THREE.Vector3(), _hu = new THREE.Vector3();
export function tipNow(r, S, back, out = new THREE.Vector3()) { const p = r.parts['lArm' + S], d = p.def, b = p.body; out.copy(d.b).sub(d.center); const L = out.length();
  return out.multiplyScalar((L - back) / L).applyQuaternion(_hq.set(b.quaternion.x, b.quaternion.y, b.quaternion.z, b.quaternion.w)).add(_hv.set(b.position.x, b.position.y, b.position.z)); }
export function squat(r, a, o) {
  let bob = 0;
  for (const [S, sx] of [['L', 1], ['R', -1]]) {
    const U = r.parts['uLeg' + S].def, Lo = r.parts['lLeg' + S].def, L1 = U.a.distanceTo(U.b), L2 = Lo.a.distanceTo(Lo.b);
    const u = _hs.set(sx * o * Math.sin(a), -Math.cos(a), Math.sin(a)).normalize(), an = _hu.copy(Lo.b).sub(U.a);
    const dx = an.x - u.x * L1, dz = an.z - u.z * L1, dy = -Math.sqrt(Math.max(0.0004, L2 * L2 - dx * dx - dz * dz));
    r.aim('uLeg' + S, u.x, u.y, u.z); r.aim('lLeg' + S, dx, dy, dz); bob = Math.min(bob, an.y - (u.y * L1 + dy));
  }
  return bob;
}
const _ss = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));
export function chain(t, keys, out) { out.copy(keys[0]()); for (let i = 1; i < keys.length; i++) { const [a, b, f] = keys[i]; if (t <= a) break; out.lerp(f(), _ss((t - a) / (b - a))); } return out; }
export function bake(key, make) {
  return geo(key, () => { const by = [];
    for (const [g0, i] of make()) { const g = g0.index ? g0.toNonIndexed() : g0; for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal' && k !== 'uv') g.deleteAttribute(k); g.clearGroups(); (by[i] || (by[i] = [])).push(g); }
    for (let i = 0; i < by.length; i++) if (!by[i]) { const e = new THREE.BufferGeometry(); for (const k of ['position', 'normal']) e.setAttribute(k, new THREE.Float32BufferAttribute([], 3)); e.setAttribute('uv', new THREE.Float32BufferAttribute([], 2)); by[i] = [e]; }      // (a material no. nothing uses: an empty group)
    const out = mergeGeometries(by.map(gs => mergeGeometries(gs, false)), true); out.computeBoundingSphere(); return out; });
}
export function slab(w, h, d, r, bv) {
  const s = new THREE.Shape(), x = w / 2 - bv, y = h / 2 - bv, q = Math.max(0.0004, r - bv);
  s.moveTo(-x + q, -y); s.lineTo(x - q, -y); s.quadraticCurveTo(x, -y, x, -y + q); s.lineTo(x, y - q); s.quadraticCurveTo(x, y, x - q, y); s.lineTo(-x + q, y); s.quadraticCurveTo(-x, y, -x, y - q); s.lineTo(-x, -y + q); s.quadraticCurveTo(-x, -y, -x + q, -y);
  const dd = Math.max(0.0001, d - 2 * bv), g = new THREE.ExtrudeGeometry(s, { depth: dd, bevelEnabled: bv > 0, bevelThickness: bv, bevelSize: bv, bevelSegments: 2, curveSegments: 6 }); return g.translate(0, 0, -dd / 2);
}
export function lump(r, detail, seed = 0) { const g = new THREE.IcosahedronGeometry(r, detail), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), h = Math.sin(x * 1271.1 + y * 3117.7 + z * 747.3 + seed * 17.3) * 43758.5453, k = 0.76 + 0.44 * (h - Math.floor(h)); p.setXYZ(i, x * k, y * k, z * k); }
  g.computeVertexNormals(); return g; }
export const rnd = (i) => { const x = Math.sin(i * 91.7 + 13.1) * 43758.5453; return x - Math.floor(x); };
export const keepMat = (m) => { m.userData.keep = true; return m; };
const SURF = new Map();
function skinPoints(rag) {
  const g = rag.mesh && rag.mesh.geometry; if (!g || !g.attributes.position) return null;
  const P = g.attributes.position, N = g.attributes.normal, mp = g.morphAttributes && g.morphAttributes.position && g.morphAttributes.position[0], mi = rag.mesh.morphTargetInfluences ? rag.mesh.morphTargetInfluences[0] || 0 : 0;
  // (read straight from the arrays: Joe's neckerchief asks 370 times, every point of him each time, and while it's made ahead of time he's
  // behind a read-only stand-in (emotes.js readOnly), where each getX goes the long way round: 18 seconds of everybody's game standing
  // still in the middle of a round. The same numbers either way)
  const raw = (a) => a && !a.isInterleavedBufferAttribute && !a.normalized && a.itemSize === 3 && a.array instanceof Float32Array ? a.array : null, A = raw(P), B = mp ? raw(mp) : null;
  if (A && !mp) return { n: P.count, x: (i) => A[i * 3], y: (i) => A[i * 3 + 1], z: (i) => A[i * 3 + 2], N };
  if (A && B) return { n: P.count, x: (i) => A[i * 3] + B[i * 3] * mi, y: (i) => A[i * 3 + 1] + B[i * 3 + 1] * mi, z: (i) => A[i * 3 + 2] + B[i * 3 + 2] * mi, N };
  return { n: P.count, x: (i) => P.getX(i) + (mp ? mp.getX(i) * mi : 0), y: (i) => P.getY(i) + (mp ? mp.getY(i) * mi : 0), z: (i) => P.getZ(i) + (mp ? mp.getZ(i) * mi : 0), N };
}
export function surface(rag, x, y, rad = 0.03) {
  const key = (rag.mesh && rag.mesh.geometry ? rag.mesh.geometry.uuid : 'x') + '|' + x.toFixed(3) + '|' + y.toFixed(3) + '|' + rad; let s = SURF.get(key); if (s) return s;
  const S = skinPoints(rag); let best = -1, bz = -Infinity;
  if (S) for (let i = 0; i < S.n; i++) { const dx = S.x(i) - x, dy = S.y(i) - y; if (dx * dx + dy * dy > rad * rad) continue; const z = S.z(i); if (z > bz) { bz = z; best = i; } }
  if (best < 0) { const c = rag.parts.chest ? rag.parts.chest.def.center : new THREE.Vector3(); s = { p: new THREE.Vector3(x, y, c.z + 0.15), n: new THREE.Vector3(0, 0, 1) }; }
  else s = { p: new THREE.Vector3(S.x(best), S.y(best), bz), n: S.N ? new THREE.Vector3(S.N.getX(best), S.N.getY(best), S.N.getZ(best)).normalize() : new THREE.Vector3(0, 0, 1) };
  SURF.set(key, s); return s;
}
export function nose(rag) {
  const key = (rag.mesh && rag.mesh.geometry ? rag.mesh.geometry.uuid : 'x') + '|nose'; let s = SURF.get(key); if (s) return s;
  const h = rag.parts.head ? rag.parts.head.def : null, y0 = h ? Math.min(h.a.y, h.b.y) : 1.5, y1 = h ? Math.max(h.a.y, h.b.y) : 1.75, S = skinPoints(rag); let best = -1, bz = -Infinity;
  if (S) for (let i = 0; i < S.n; i++) { const vy = S.y(i); if (Math.abs(S.x(i)) > 0.02 || vy < y0 + 0.25 * (y1 - y0) || vy > y0 + 0.62 * (y1 - y0)) continue; const z = S.z(i); if (z > bz) { bz = z; best = i; } }
  s = best < 0 ? { p: new THREE.Vector3(0, (y0 + y1) / 2, (h ? h.center.z : 0) + 0.1) } : { p: new THREE.Vector3(S.x(best), S.y(best), bz) };
  SURF.set(key, s); return s;
}
// ================================================================ FALLING (group A, Ronnie's)
// a thing let go of (dropped, tossed), tau s on: from F.p (world) at F.v (m/s) under gravity to the floor where it lands
// (F.lie: its rest height off it), one small bounce, then still; tumbling (F.w rad/s about F.ax, its own frame) from its
// turn when let go (F.q) to its turn lying there (F.qL). F is the caller's (filled in on the first call: F.t1, when it
// lands). Worked out from tau alone (the same on every screen, joined late or not). True once it's landed
const _fq = new THREE.Quaternion(), _fX = new THREE.Vector3(1, 0, 0);
export function fall(obj, F, tau) {
  if (F.t1 == null) { F.y = floorAt(F.p.x + F.v.x * 0.5, F.p.z + F.v.z * 0.5) + (F.lie || 0); const h = Math.max(0, F.p.y - F.y);
    F.t1 = (F.v.y + Math.sqrt(F.v.y * F.v.y + 19.6 * h)) / 9.8; F.vb = 0.25 * (9.8 * F.t1 - F.v.y); F.t2 = 2 * F.vb / 9.8; }
  const a = Math.max(0, Math.min(tau, F.t1)), b = Math.max(0, Math.min(tau - F.t1, F.t2)), hz = a + 0.4 * b, k = _ss(a / F.t1);
  obj.position.set(F.p.x + F.v.x * hz, tau < F.t1 ? F.p.y + F.v.y * a - 4.9 * a * a : F.y + F.vb * b - 4.9 * b * b, F.p.z + F.v.z * hz);
  obj.quaternion.slerpQuaternions(F.q, F.qL, k).multiply(_fq.setFromAxisAngle(F.ax || _fX, (F.w || 0) * a * (1 - k)));
  return tau >= F.t1;
}
// ================================================================ HIS LIPS (group A, Tommy's and on)
// lips(rag)            his lips (bind pose, the model's frame): just under the tip of his nose (worked out once per body)
// lipsFK(em, bob)      where they are this frame (the pose so far); lipsNow(rag): where they are after the body's moved
// toLips(em, c, obj, end, k)  a held thing's end (its own frame) brought to his lips: the arm aims for them, then it's put
//                      right each frame by how far it landed from them (c: that go's correction, a Vector3 kept in
//                      em.marks; it settles in a few frames); k: how much (0..1)
export function lips(rag) { return rag._kitLips || (rag._kitLips = nose(rag).p.clone().add(new THREE.Vector3(0, -0.042 * rag.height / 1.8, -0.012))); }
export const lipsFK = (em, bob = 0, out = new THREE.Vector3()) => onPart(em, 'head', lips(em.c.rag), bob, out);
const _lq = new THREE.Quaternion(), _lv = new THREE.Vector3(), _la = new THREE.Vector3(), _lb = new THREE.Vector3(), LIPEND = new WeakMap();
export function lipsNow(rag, out = new THREE.Vector3()) { const h = rag.parts.head, b = h.body;
  return out.copy(lips(rag)).sub(h.def.center).applyQuaternion(_lq.set(b.quaternion.x, b.quaternion.y, b.quaternion.z, b.quaternion.w)).add(_lv.set(b.position.x, b.position.y, b.position.z)); }
export function toLips(em, c, obj, end, k) {
  if (em.warm || !(k > 0.001) || !obj) return; const r = em.c.rag, e = LIPEND.get(c) || new THREE.Vector3(); LIPEND.set(c, e.copy(end));
  late(em, () => { obj.updateWorldMatrix(true, false); const p = obj.localToWorld(_la.copy(e)), m = lipsNow(r, _lb); c.addScaledVector(m.sub(p), 0.7 * k); if (c.length() > 0.32) c.setLength(0.32); });
}
// ================================================================ PUT ON SOMETHING ELSE (2.31.330)
// a prop put on something other than the scene (another prop, an anchor on him): taken off it when the emote ends. The
// emote player only takes its props out of the scene, so one left on another thing stayed in the world (tests/crowd20:
// Oliver's radio and mic on their clips, his spatula in the parcel). Once a go for each; call it every frame if easier
export function offAtEnd(em, ...objs) {
  if (em.warm) return; const S = em._kitOff || (em._kitOff = new Set());
  for (const o of objs) if (o && !S.has(o)) { S.add(o); em.onStop(() => { o.removeFromParent(); S.delete(o); }); }
}
