// A BODY IN LAYERS (2026-12-16, the owner: "Tommy is skinnier than his model looks. He wears a baggy shirt with an
// overshirt on top ... the clothing and body can't move independently"). A model made by tools/rig/layers.py has three
// meshes on one skeleton: the BODY (ragdoll.js makes it the body's own mesh, so everything measured from the body (the
// hands, anatomy, tommyanim's arm clearance, first-person arms, portraits) is measured from his real, slim build) and
// the SHIRT and OVERSHIRT, added here as skinned meshes on the body's own skeleton (the same bone picture, worked out
// once a frame), in the body's own material (the same texture, paint and skin tone).
// Kept off the body as he moves, on the graphics chip (nothing per point on the phone's processor):
//   - cloth hanging off his TORSO is pushed out of his arms (a capsule per upper arm and forearm, from halfway down the
//     upper arm: the shoulder's own cloth is its own);
//   - cloth hanging off an ARM (the sleeves) is pushed out of his torso (two capsules side by side at the chest, two at
//     the belly: an outline as wide as he is and as deep), each layer by its own margin, so the order body < shirt <
//     overshirt holds where an arm presses the clothes against him.
// How much of a point hangs off which: its skin weights' drivers (aHome: torso, left arm, right arm), so the armpit's
// cloth eases between the two. The capsules are sized from the BODY's own skin at load. Tests: tests/tommylayers.test.mjs.
import * as THREE from 'three';

const TORSO = /^(hips|chest|spine_0\d|neck|clavicle_[lr])$/, ARM_L = /^(upperarm|forearm|hand)(_twist)?_l$/, ARM_R = /^(upperarm|forearm|hand)(_twist)?_r$/;
// each layer's margins (m): out of the arms (on top of the arm's own thickness), and the sleeves out of the torso
// (the same for both layers: they're pushed together, keeping their order; the sleeves aren't pushed out of the torso:
// tommyanim.js keeps the arms that far off it (CLOTH_ROOM), and pushing each layer's sleeve out by its own margin
// crossed them over)
const PAD = { shirt: { arm: 0.004, torso: -1 }, overshirt: { arm: 0.010, torso: -1 } }, SOFT = 0.012;
const NCAP = 4;

// the capsules, in the body's bind (metres): [bone, a, b, radius]; filled per body from its skin (fit)
function capsDef(rag, J) {
  const m = (p, s) => [s * p[0], p[1], p[2]], mid = (a, b, t) => a.map((x, i) => x + (b[i] - x) * t);
  const arms = [], torso = [];
  for (const [S, s] of [['l', 1], ['r', -1]]) {
    const sh = m(J.shoulder, s), el = m(J.elbow, s), wr = m(J.wrist, s);
    arms.push(['upperarm_' + S, mid(sh, el, 0.55), el], ['forearm_' + S, el, mid(el, wr, 0.92)]);
  }
  const cz = J.spine2[2], cx = J.spine2[0];
  for (const s of [1, -1]) { torso.push(['chest', [cx + s * 0.05, J.neck[1] - 0.06, cz], [cx + s * 0.05, J.spine2[1] - 0.04, cz]]); torso.push(['spine_01', [cx + s * 0.045, J.spine1[1] + 0.02, cz], [cx + s * 0.045, J.waist[1] - 0.12, cz]]); }
  return { arms, torso };
}
// each capsule's radius: its own skin round its line (the 80th centile of the body mesh's points that hang off that
// bone's side, near the line), for the torso the outline's depth
function fitCaps(rag, C) {
  const g = rag.mesh.geometry, P = g.attributes.position, names = rag.mesh.skeleton.bones.map(b => b.name), coarse = rag.rig.coarse, SI = g.attributes.skinIndex, SW = g.attributes.skinWeight;
  const drvOf = (v) => { let bk = 0, bw = -1; for (let k = 0; k < 4; k++) { const w = SW.getComponent(v, k); if (w > bw) { bw = w; bk = SI.getComponent(v, k); } } return names[coarse[bk]] || ''; };
  const near = (cap, sel) => { const a = new THREE.Vector3(...cap[1]), b = new THREE.Vector3(...cap[2]), ab = b.clone().sub(a), L2 = ab.lengthSq(), d = [], p = new THREE.Vector3();
    for (let v = 0; v < P.count; v += 2) { p.fromBufferAttribute(P, v); const t = (p.clone().sub(a)).dot(ab) / L2; if (t < 0.05 || t > 0.95) continue; const r = p.distanceTo(a.clone().addScaledVector(ab, t)); if (r > 0.2 || !sel(drvOf(v))) continue; d.push(r); }
    d.sort((x, y) => x - y); return d.length > 20 ? d[Math.floor(d.length * 0.8)] : null; };
  for (const c of C.arms) c[3] = near(c, (n) => n.endsWith(c[0].slice(-2)) && /^(upperarm|forearm)/.test(n)) || (c[0].startsWith('upper') ? 0.045 : 0.035);
  // (the torso: two capsules side by side, each as deep as the body there; their radius from the points within their
  // half, measured front to back)
  for (const c of C.torso) c[3] = Math.min(0.12, Math.max(0.07, (near(c, (n) => TORSO.test(n)) || 0.1) * 0.82));
  return C;
}

// how much of each cloth point hangs off his torso, his left arm, his right arm
function homes(geo, names, coarse) {
  const SI = geo.attributes.skinIndex, SW = geo.attributes.skinWeight, n = SI.count, H = new Float32Array(n * 3);
  const kind = names.map((nm, i) => { const d = names[coarse[i]] || nm; return TORSO.test(d) ? 0 : ARM_L.test(d) ? 1 : ARM_R.test(d) ? 2 : -1; });
  for (let v = 0; v < n; v++) for (let k = 0; k < 4; k++) { const w = SW.getComponent(v, k), c = kind[SI.getComponent(v, k)] ?? -1; if (w > 0 && c >= 0) H[v * 3 + c] += w; }
  geo.setAttribute('aHome', new THREE.BufferAttribute(H, 3)); return H;
}

// how far each cloth point hangs off the torso's capsules at rest (less SLACK), or -1 where that means nothing
const SLACK = 0.003;
function restGap(geo, torso) {
  const P = geo.attributes.position, n = P.count, out = new Float32Array(n).fill(-1), p = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3();
  for (let v = 0; v < n; v++) { p.fromBufferAttribute(P, v); let best = 1e3;
    for (const c of torso) { a.fromArray(c[1]); b.fromArray(c[2]); const ab = b.clone().sub(a), t = Math.min(1, Math.max(0, p.clone().sub(a).dot(ab) / ab.lengthSq())); best = Math.min(best, p.distanceTo(a.addScaledVector(ab, t)) - c[3]); }
    if (best > -0.08 && best < 0.15) out[v] = best - SLACK; }
  geo.setAttribute('aMin', new THREE.BufferAttribute(out, 1));
}
const VERT_HEAD = `
attribute vec3 aHome; attribute float aMin;
uniform vec4 uArmA[${NCAP}]; uniform vec4 uArmB[${NCAP}]; uniform vec4 uTorA[${NCAP}]; uniform vec4 uTorB[${NCAP}]; uniform vec2 uPad;
// (out of a capsule, softly: a point inside at depth l comes out to between r - S and r, deeper ones less far out, so
// two layers that were in order stay in order (pushed to the same surface they swapped places: the shirt through the
// overshirt))
vec3 rsCapOut(vec3 p, vec3 a, vec3 b, float r) { vec3 ab = b - a; float t = clamp(dot(p - a, ab) / max(dot(ab, ab), 1e-8), 0.0, 1.0); vec3 d = p - (a + ab * t); float l = length(d);
  return (l < r && l > 1e-5) ? (a + ab * t) + d * ((r - ${SOFT.toFixed(4)} * (1.0 - l / r)) / l) : p; }
// (cloth on his torso never closer in to it than it hangs at rest (mn, less a few mm): a spring's lag or a bend can
// swing it out, never in through the layer under it)
vec3 rsMinOut(vec3 p, float mn, float hx) { if (mn <= -0.2 || hx <= 0.3) return p; float best = 1e3; vec3 bd = vec3(0.0);
  for (int i = 0; i < ${NCAP}; i++) { vec3 a = uTorA[i].xyz, ab = uTorB[i].xyz - a; float t = clamp(dot(p - a, ab) / max(dot(ab, ab), 1e-8), 0.0, 1.0); vec3 d = p - (a + ab * t); float l = length(d) - uTorA[i].w;
    if (l < best) { best = l; bd = d; } }
  float l0 = length(bd); return (best < mn && l0 > 1e-5) ? p + bd / l0 * (mn - best) * smoothstep(0.3, 0.8, hx) : p; }
#ifdef RS_UNDER
// (the overshirt over the T-shirt: each overshirt point knows the T-shirt point under it (its rest place and skin), works
// out where that is now (its skin, its own pushes, not its pair's), and stays at least its rest gap outside it, outwards
// from the nearest capsule's line (RS_SIGN 1); each T-shirt point under the overshirt the same, inside the overshirt
// point over it (RS_SIGN -1): between them a point of either can't poke through the other between its pair's points)
attribute vec4 aUnder; attribute vec4 aUIdx; attribute vec4 aUW; attribute vec2 aUClamp;
vec3 rsOutDir(vec3 u, float hx) { float best = 1e3; vec3 bd = vec3(0.0, 0.0, 1.0);
  for (int i = 0; i < ${NCAP}; i++) { vec3 a = uTorA[i].xyz, ab = uTorB[i].xyz - a; float t = clamp(dot(u - a, ab) / max(dot(ab, ab), 1e-8), 0.0, 1.0); vec3 d = u - (a + ab * t); float l = length(d) - uTorA[i].w; if (l < best) { best = l; bd = d; } }
  if (hx < 0.5) for (int i = 0; i < ${NCAP}; i++) { vec3 a = uArmA[i].xyz, ab = uArmB[i].xyz - a; float t = clamp(dot(u - a, ab) / max(dot(ab, ab), 1e-8), 0.0, 1.0); vec3 d = u - (a + ab * t); float l = length(d) - uArmA[i].w; if (l < best) { best = l; bd = d; } }
  float l0 = length(bd); return l0 > 1e-5 ? bd / l0 : vec3(0.0, 0.0, 1.0); }
#endif`;
const VERT_PUSH = `
  { vec3 p0 = transformed, p = p0;
    // (torso cloth out of the arms)
    if (aHome.x > 0.01 && uPad.x >= 0.0) { vec3 q = p0; for (int i = 0; i < ${NCAP}; i++) q = rsCapOut(q, uArmA[i].xyz, uArmB[i].xyz, uArmA[i].w + uPad.x); p += (q - p0) * smoothstep(0.5, 0.9, aHome.x); }
    // (the sleeves out of the torso)
    float s = aHome.y + aHome.z; if (s > 0.01 && uPad.y >= 0.0) { vec3 q = p; for (int i = 0; i < ${NCAP}; i++) q = rsCapOut(q, uTorA[i].xyz, uTorB[i].xyz, uTorA[i].w + uPad.y); p += (q - p) * min(1.0, s); }
    p = rsMinOut(p, aMin, aHome.x);
#ifdef RS_UNDER
    if (aUnder.w > -0.5) { vec4 ub = bindMatrix * vec4(aUnder.xyz, 1.0);
      vec4 us = getBoneMatrix(aUIdx.x) * ub * aUW.x + getBoneMatrix(aUIdx.y) * ub * aUW.y + getBoneMatrix(aUIdx.z) * ub * aUW.z + getBoneMatrix(aUIdx.w) * ub * aUW.w;
      vec3 u = (bindMatrixInverse * us).xyz;
      if (aUClamp.y > 0.01 && RS_UPAD >= 0.0) { vec3 q = u; for (int i = 0; i < ${NCAP}; i++) q = rsCapOut(q, uArmA[i].xyz, uArmB[i].xyz, uArmA[i].w + RS_UPAD); u += (q - u) * smoothstep(0.5, 0.9, aUClamp.y); }
      u = rsMinOut(u, aUClamp.x, aUClamp.y); vec3 n = rsOutDir(u, aUClamp.y); float d = RS_SIGN * dot(p - u, n);
      if (d < aUnder.w) p += RS_SIGN * n * (aUnder.w - d); }
#endif
    transformed = p; }`;

const _m = new THREE.Matrix4(), _v = new THREE.Vector3();
// the capsules this frame, in the mesh's own space (as its skinning works them out)
function placeCaps(rag, st) {
  const sk = rag.mesh.skeleton, BM = sk.boneMatrices, mesh = rag.mesh;
  if (!BM) return;
  const put = (list, A, B) => list.forEach((c, i) => { const bi = st.idx[c[0]]; if (bi == null || bi < 0) return; _m.fromArray(BM, bi * 16).premultiply(mesh.bindMatrixInverse).multiply(mesh.bindMatrix);
    _v.fromArray(c[1]).applyMatrix4(_m); A[i].set(_v.x, _v.y, _v.z, c[3]); _v.fromArray(c[2]).applyMatrix4(_m); B[i].set(_v.x, _v.y, _v.z, c[3]); });
  put(st.C.arms, st.U.uArmA.value, st.U.uArmB.value); put(st.C.torso, st.U.uTorA.value, st.U.uTorB.value);
  st.frame = rag.frameNo;
}

// (each point's partner on the other layer: the one nearest the line out through it from the nearest capsule, within
// 3cm, and the gap the two keep (their gap at rest, 4-10mm); sign 1: the point stays outside its partner (the overshirt),
// -1: inside it (the T-shirt); aUnder.w -1 for a point with no partner)
const UNDER_MIN = 0.004, UNDER_MAX = 0.010;
function outDir(C, u, n, hx) { let best = 1e3; const a = new THREE.Vector3(), b = new THREE.Vector3(), d = new THREE.Vector3();
  for (const c of hx < 0.5 ? [...C.torso, ...C.arms] : C.torso) { a.fromArray(c[1]); b.fromArray(c[2]).sub(a); const t = Math.min(1, Math.max(0, d.copy(u).sub(a).dot(b) / Math.max(b.lengthSq(), 1e-8))); d.copy(u).sub(a.addScaledVector(b, t)); const l = d.length() - c[3]; if (l < best) { best = l; n.copy(d); } }
  return n.lengthSq() > 1e-10 ? n.normalize() : n.set(0, 0, 1); }
function underOf(go, gs, C, sign) {
  const PO = go.attributes.position, PS = gs.attributes.position, nO = PO.count, CELL = 0.03, grid = new Map(), key = (x, y, z) => x + ',' + y + ',' + z;
  for (let v = 0; v < PS.count; v++) { const k = key(Math.floor(PS.getX(v) / CELL), Math.floor(PS.getY(v) / CELL), Math.floor(PS.getZ(v) / CELL)); (grid.get(k) || grid.set(k, []).get(k)).push(v); }
  const U = new Float32Array(nO * 4), UI = new Float32Array(nO * 4), UW = new Float32Array(nO * 4), UC = new Float32Array(nO * 2), idx = new Int32Array(nO).fill(-1);
  const p = new THREE.Vector3(), u = new THREE.Vector3(), n = new THREE.Vector3(), d = new THREE.Vector3(), SI = gs.attributes.skinIndex, SW = gs.attributes.skinWeight, MN = gs.attributes.aMin, HM = gs.attributes.aHome;
  for (let v = 0; v < nO; v++) { p.fromBufferAttribute(PO, v); U[v * 4 + 3] = -1; const cx = Math.floor(p.x / CELL), cy = Math.floor(p.y / CELL), cz = Math.floor(p.z / CELL); let best = 0.012, bi = -1, bg = 0;
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (let k = -1; k <= 1; k++) for (const w of grid.get(key(cx + i, cy + j, cz + k)) || []) {
      u.fromBufferAttribute(PS, w); if (u.distanceToSquared(p) > 0.0009) continue; outDir(C, u, n, HM.getX(w)); const g = sign * d.copy(p).sub(u).dot(n); if (g < -0.008 || g > 0.04) continue;
      const lat = d.addScaledVector(n, -sign * g).length(); if (lat < best) { best = lat; bi = w; bg = g; } }
    if (bi < 0) continue; idx[v] = bi; U[v * 4] = PS.getX(bi); U[v * 4 + 1] = PS.getY(bi); U[v * 4 + 2] = PS.getZ(bi); U[v * 4 + 3] = Math.min(UNDER_MAX, Math.max(UNDER_MIN, bg));
    for (let k = 0; k < 4; k++) { UI[v * 4 + k] = SI.getComponent(bi, k); UW[v * 4 + k] = SW.getComponent(bi, k); } UC[v * 2] = MN.getX(bi); UC[v * 2 + 1] = HM.getX(bi); }
  go.setAttribute('aUnder', new THREE.BufferAttribute(U, 4)); go.setAttribute('aUIdx', new THREE.BufferAttribute(UI, 4)); go.setAttribute('aUW', new THREE.BufferAttribute(UW, 4)); go.setAttribute('aUClamp', new THREE.BufferAttribute(UC, 2));
  go.userData.under = idx;
}

// the cloth's level by its size on the screen (its distance, the camera's zoom): near within FAR_D (m at a 60 degree
// view), a little either way of the line so it doesn't flick
const FAR_D = 7, TAN30 = Math.tan(Math.PI / 6), _cw = new THREE.Vector3();      // (the body's own levels: quality.js updateLods)
function farCloth(m, cam, rag) {
  const k = cam.isPerspectiveCamera ? Math.min(1, Math.tan(cam.fov * Math.PI / 360) / TAN30) / (cam.zoom || 1) : 1, pb = rag.parts.pelvis && rag.parts.pelvis.body; if (!pb) return; const d = k * _cw.setFromMatrixPosition(cam.matrixWorld).distanceTo(pb.position);
  const far = m.userData.isFar ? d > FAR_D * 0.92 : d > FAR_D * 1.08; if (far === !!m.userData.isFar && m.userData.lvSet) return; m.userData.isFar = far; m.userData.lvSet = true;
  const L = far ? m.userData.far : m.userData.near; m.material = L.mat; m.geometry = L.geo;      // (from the next picture on)
}
// a geometry sharing another's points, with only its first n triangles
function subGeo(geo, n) { const g = new THREE.BufferGeometry(); for (const k in geo.attributes) g.setAttribute(k, geo.attributes[k]); g.setIndex(new THREE.BufferAttribute(geo.index.array.slice(0, n * 3), 1)); g.boundingSphere = geo.boundingSphere; g.userData = geo.userData; return g; }

// called by ragdoll.js loadModel for a rigged model with layers, after the body's mesh is made
export function addLayers(rag, gltf, src, mat, rig, toFloat) {
  const names = rag.mesh.skeleton.bones.map(b => b.name), coarse = rag.rig.coarse, sk = rag.mesh.skeleton;
  const st = { C: fitCaps(rag, capsDef(rag, rig.joints)), idx: {}, frame: -1,
    U: { uArmA: { value: [...Array(NCAP)].map(() => new THREE.Vector4()) }, uArmB: { value: [...Array(NCAP)].map(() => new THREE.Vector4()) },
      uTorA: { value: [...Array(NCAP)].map(() => new THREE.Vector4()) }, uTorB: { value: [...Array(NCAP)].map(() => new THREE.Vector4()) } } };
  for (const c of [...st.C.arms, ...st.C.torso]) st.idx[c[0]] = names.indexOf(c[0]);
  const out = [], geos = {};
  gltf.scene.traverse(o => { const lay = o.userData && o.userData.layer; if (!o.isMesh || !lay || !PAD[lay]) return;
    const geo = toFloat(o.geometry.clone()); geo.applyMatrix4(src.matrixWorld); homes(geo, names, coarse); restGap(geo, st.C.torso); geos[lay] = geo; });
  const partner = { overshirt: 'shirt', shirt: 'overshirt' }, sign = { overshirt: 1, shirt: -1 };
  if (geos.overshirt && geos.shirt) { const pre = { overshirt: geos.overshirt.clone(), shirt: geos.shirt.clone() };      // (paired with each other's points as they are at rest)
    for (const lay of ['overshirt', 'shirt']) { underOf(geos[lay], pre[partner[lay]], st.C, sign[lay]); geos[lay].userData.partner = partner[lay]; geos[lay].userData.sign = sign[lay]; } }
  for (const lay of Object.keys(geos)) { const geo = geos[lay], under = !!geo.attributes.aUnder;
    // (the body drawn in its points' own colours (new hands, js/hands2.js): the clothes share its material, so they carry plain white ones)
    if (mat.vertexColors && !geo.attributes.color) geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(geo.attributes.position.count * 3).fill(1), 3));
    const cm = mat.clone(), base = mat.onBeforeCompile, pad = { value: new THREE.Vector2(PAD[lay].arm, PAD[lay].torso) };
    cm.onBeforeCompile = function (sh, r) { base.call(this, sh, r); Object.assign(sh.uniforms, st.U, { uPad: pad });
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>' + (under ? `\n#define RS_UNDER\n#define RS_SIGN ${sign[lay].toFixed(1)}\n#define RS_UPAD ${PAD[partner[lay]].arm.toFixed(4)}` : '') + VERT_HEAD).replace('#include <skinning_vertex>', '#include <skinning_vertex>' + VERT_PUSH); };
    cm.customProgramCacheKey = () => (mat.customProgramCacheKey ? mat.customProgramCacheKey() : '') + '|rs-cloth' + (under ? '-u' + lay : '');
    const m = new THREE.SkinnedMesh(geo, cm); m.name = lay; m.frustumCulled = false; m.userData.layer = lay;
    rag.group.add(m); m.bind(sk, rag.mesh.bindMatrix); m.castShadow = rag.mesh.castShadow; m.receiveShadow = rag.mesh.receiveShadow;
    const ob = m.onBeforeRender; m.onBeforeRender = function (r, sc, cam, ...a) { if (st.frame !== rag.frameNo || !st.ok) { placeCaps(rag, st); st.ok = true; } if (cam && !rag.fp) farCloth(this, cam, rag); return ob.call(this, r, sc, cam, ...a); };
    // (far off: the body's own plain material (no cloth work in the shader: at that size the millimetres it keeps
    // don't show) and, for the T-shirt, only what the scan saw of it (the copy under the overshirt can't be seen))
    m.userData.near = { mat: cm, geo }; m.userData.far = { mat, geo: lay === 'shirt' && rig.layers && rig.layers.shirt && rig.layers.shirt.scan ? subGeo(geo, rig.layers.shirt.scan) : geo };
    out.push(m); }
  rag.layers = { meshes: out, caps: st, info: rig.layers };
  rag.__rigHooked = null;      // (rig.js hookSkin: the clothes drawn first in a frame work the skin out too)
  return out;
}
export const layerCaps = (rag) => rag.layers && rag.layers.caps;
// a cloth point where the graphics chip draws it (its skin, then the same pushes as the shader), mesh space: tests
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3(), _d = new THREE.Vector3(), _e = new THREE.Vector3(), _f = new THREE.Vector3(), _g = new THREE.Vector3();
// (rsCapOut, on the CPU)
function capOut(p, A, B, r) { _f.set(A.x, A.y, A.z); _g.set(B.x, B.y, B.z).sub(_f); const t = Math.min(1, Math.max(0, p.clone().sub(_f).dot(_g) / Math.max(_g.lengthSq(), 1e-8))); _f.addScaledVector(_g, t); const d = p.clone().sub(_f), l = d.length();
  if (l < r && l > 1e-5) p.copy(_f).addScaledVector(d, (r - SOFT * (1 - l / r)) / l); }
export function clothAt(rag, mesh, v, out, raw = false) {
  const st = rag.layers.caps; if (st.frame !== rag.frameNo || !st.ok) { placeCaps(rag, st); st.ok = true; }
  mesh.getVertexPosition(v, out); const g = mesh.geometry, aMin = g.attributes.aMin.getX(v), hx = g.attributes.aHome.getX(v);
  const pad = PAD[mesh.userData.layer].arm; if (hx > 0.01 && pad >= 0) { const AA = st.U.uArmA.value, AB = st.U.uArmB.value; _e.copy(out);
    for (let i = 0; i < NCAP; i++) capOut(_e, AA[i], AB[i], AA[i].w + pad); const k = Math.min(1, Math.max(0, (hx - 0.5) / 0.4)); out.lerp(_e, k * k * (3 - 2 * k)); }
  if (aMin > -0.2 && hx > 0.3) { let best = 1e3; const A = st.U.uTorA.value, B = st.U.uTorB.value;
    for (let i = 0; i < NCAP; i++) { _a.set(A[i].x, A[i].y, A[i].z); _b.set(B[i].x, B[i].y, B[i].z).sub(_a); const t = Math.min(1, Math.max(0, _c.copy(out).sub(_a).dot(_b) / Math.max(_b.lengthSq(), 1e-8))); _c.copy(_a).addScaledVector(_b, t); const l = out.distanceTo(_c) - A[i].w; if (l < best) { best = l; _d.copy(out).sub(_c); } }
    const l0 = _d.length(), k = Math.min(1, Math.max(0, (hx - 0.3) / 0.5)), sk = k * k * (3 - 2 * k); if (best < aMin && l0 > 1e-5) out.addScaledVector(_d, (aMin - best) / l0 * sk); }
  const U = g.userData.under; if (!raw && U && U[v] >= 0) { const pm = rag.layers.meshes.find(m => m.userData.layer === g.userData.partner), sg = g.userData.sign, u = clothAt(rag, pm, U[v], new THREE.Vector3(), true), n = new THREE.Vector3(), w = g.attributes.aUnder.getW(v);
    const caps = { torso: [], arms: [] }, A = st.U.uTorA.value, B = st.U.uTorB.value, AA = st.U.uArmA.value, AB = st.U.uArmB.value;
    for (let i = 0; i < NCAP; i++) { caps.torso.push([0, [A[i].x, A[i].y, A[i].z], [B[i].x, B[i].y, B[i].z], A[i].w]); caps.arms.push([0, [AA[i].x, AA[i].y, AA[i].z], [AB[i].x, AB[i].y, AB[i].z], AA[i].w]); }
    outDir(caps, u, n, pm.geometry.attributes.aHome.getX(U[v])); const dd = sg * _d.copy(out).sub(u).dot(n); if (dd < w) out.addScaledVector(n, sg * (w - dd)); }
  return out;
}
