// THE PLACE AS IT WAS MADE: everything about a level a game could change, noted the moment the level's finished and nobody's in it yet, so it can be told what's different
// afterwards (differs: tests/putback.test.mjs) and put back exactly (putBack: a place kept from one game to the next, main.js). What's noted:
//   its pieces       where each is, what it hangs from, whether it shows, its shape and its material, every copy of a thing drawn many times over, every light
//   its materials    colours, how see-through, which pictures, a shader's own numbers; and its pictures: where on the picture, and how many times it's been drawn again
//   the room         the plain data the game goes by (what's solid, where food goes, the chairs that can be picked up, the seats, the map people walk by), all the way down
// Not noted, since nothing can see it from here: what a level's own code keeps to itself (a lamp's flicker, how far round the sun is). What of that a game changes is put back by the
// thing itself: GAME MODE needs it too (main.js tidyPlace). And a piece that may still be on its way when the place is done (userData.comesLate on the piece, comesLate on its data:
// the table tennis player's hand): left alone altogether
import * as THREE from 'three';

// a value of three.js's own that's numbers inside (a colour, a position...): the numbers; anything else that isn't data: itself
const nums = (v) => v && typeof v === 'object' && (v.isColor || v.isVector2 || v.isVector3 || v.isVector4 || v.isQuaternion || v.isEuler || v.isMatrix3 || v.isMatrix4) ? v.toArray() : null;
const boxed = (v) => v && v.isBox3 ? [...v.min.toArray(), ...v.max.toArray()] : v && v.isSphere ? [...v.center.toArray(), v.radius] : v && v.isPlane ? [...v.normal.toArray(), v.constant] : null;
const flat = (v) => nums(v) || boxed(v);
const setFlat = (v, a) => { if (v.isBox3) { v.min.fromArray(a, 0); v.max.fromArray(a, 3); } else if (v.isSphere) { v.center.fromArray(a, 0); v.radius = a[3]; } else if (v.isPlane) { v.normal.fromArray(a, 0); v.constant = a[3]; } else v.fromArray(a); };
const near = (a, b) => { if (a.length !== b.length) return false; for (let i = 0; i < a.length; i++) if (a[i] !== b[i] && !(typeof a[i] === 'number' && Math.abs(a[i] - b[i]) < 1e-5)) return false; return true; };
const same = (a, b) => a === b || (a !== a && b !== b) || (typeof a === 'number' && typeof b === 'number' && Math.abs(a - b) < 1e-6);
const plain = (v) => v === null || (typeof v !== 'object' && typeof v !== 'function');

const NODE = ['name', 'visible', 'matrixAutoUpdate', 'renderOrder', 'castShadow', 'receiveShadow', 'frustumCulled', 'material', 'geometry', 'count', 'onBeforeRender', 'onAfterRender', 'customDepthMaterial', 'fog', 'background', 'environment', 'overrideMaterial', 'intensity', 'distance', 'angle', 'penumbra', 'decay', 'autoUpdate', 'skeleton', 'raycast'];
// a light's shadow: how much of the place its picture takes in (fitted to the view as each frame's drawn, quality.js), and how it's drawn. (Not how big the picture is: that goes by the quality
// setting, and quality.js sees to it as each game starts)
const SHADOW = ['bias', 'normalBias', 'radius', 'blurSamples', 'intensity', 'autoUpdate'], SHADOW_CAM = ['left', 'right', 'top', 'bottom', 'near', 'far', 'fov', 'zoom'];
const noteShadow = (s) => { const r = { v: {}, cam: {} }; for (const k of SHADOW) if (k in s) r.v[k] = s[k]; for (const k of SHADOW_CAM) if (k in s.camera) r.cam[k] = s.camera[k]; return r; };
const SKIP_MAT = new Set(['uuid', 'id', 'version', '_listeners', 'defines', 'userData', 'uniformsGroups', '_alphaTest']);

function noteNode(o) {
  const r = { o, up: o.parent, kids: o.children.slice(), v: {}, at: [...o.position.toArray(), ...o.quaternion.toArray(), ...o.scale.toArray()], m: o.matrixAutoUpdate ? null : o.matrix.toArray(), layers: o.layers.mask, ud: shallow(o.userData) };
  for (const k of NODE) if (k in o) r.v[k] = Array.isArray(o[k]) ? o[k].slice() : o[k];
  if (o.isLight && o.shadow && o.shadow.camera) r.sh = noteShadow(o.shadow);
  for (const k of ['color', 'groundColor']) if (o[k] && o[k].isColor) (r.c || (r.c = {}))[k] = o[k].toArray();
  for (const k of ['instanceMatrix', 'instanceColor']) if (o[k]) (r.inst || (r.inst = {}))[k] = { a: o[k], n: o[k].version, arr: o[k].array ? o[k].array.slice() : null };
  return r;
}
class Nums { constructor(v, flat) { this.v = v; this.flat = flat; } }      // (a value with numbers inside, among somebody's odds and ends)
const shallow = (u) => { const out = {}; for (const k in u) if (plain(u[k])) out[k] = u[k]; else { const a = flat(u[k]); out[k] = a ? new Nums(u[k], a) : u[k]; } return out; };
function noteMat(m) {
  const r = { m, v: {}, flat: {}, uni: null, ud: shallow(m.userData) };
  for (const k of Object.keys(m)) { if (SKIP_MAT.has(k) || k === 'uniforms') continue; const a = flat(m[k]); if (a) r.flat[k] = a; else r.v[k] = m[k]; }
  if (m.uniforms) { r.uni = {}; for (const k in m.uniforms) { const u = m.uniforms[k], v = u && u.value; r.uni[k] = { u, v, flat: flat(v) }; } }
  return r;
}
const noteTex = (t) => ({ t, n: t.version, src: t.source, im: t.image, at: [...t.offset.toArray(), ...t.repeat.toArray(), t.rotation, ...t.center.toArray()] });
const noteGeo = (g) => ({ g, idx: g.index, idxN: g.index ? g.index.version : 0, at: Object.entries(g.attributes).map(([k, a]) => [k, a, a.version ?? 0]), from: g.drawRange.start, many: g.drawRange.count, groups: g.groups.length });

// ---- the room's plain data, all the way down. Every list and object in it once; what isn't data (a piece of the level, a picture, an element, a function) is only 'the same one, or not'
const notData = (v) => typeof v === 'function' || v.isObject3D || v.isMaterial || v.isTexture || v.isBufferGeometry || v.isBufferAttribute || (typeof Node !== 'undefined' && v instanceof Node) || v instanceof WeakMap || v instanceof WeakSet || v instanceof Promise || (typeof WeakRef !== 'undefined' && v instanceof WeakRef) || (typeof AudioNode !== 'undefined' && v instanceof AudioNode);
function noteData(root, name) {
  const recs = new Map(), todo = [[root, name]];
  while (todo.length) { const [x, path] = todo.pop(); if (plain(x) || notData(x) || x.comesLate || recs.has(x)) continue;
    const a = flat(x); if (a) { recs.set(x, { path, flat: a }); continue; }
    if (ArrayBuffer.isView(x)) { recs.set(x, { path, arr: x.slice ? x.slice() : null }); continue; }
    if (x instanceof Map) { const e = [...x]; recs.set(x, { path, map: e }); for (const [k, v] of e) { todo.push([k, path + '(key)'], [v, path + '(' + String(plain(k) ? k : '').slice(0, 20) + ')']); } continue; }
    if (x instanceof Set) { const e = [...x]; recs.set(x, { path, set: e }); for (const v of e) todo.push([v, path + '(*)']); continue; }
    if (Array.isArray(x)) { recs.set(x, { path, list: x.slice() }); for (let i = 0; i < x.length; i++) if (!plain(x[i])) todo.push([x[i], path + '[' + i + ']']); continue; }
    const v = {}; for (const k of Object.keys(x)) { const d = Object.getOwnPropertyDescriptor(x, k); if (!d || d.get) continue; v[k] = x[k]; if (!plain(x[k])) todo.push([x[k], path + '.' + k]); } recs.set(x, { path, v }); }
  return recs;
}

const walk = (o, f) => { f(o); for (const c of o.children) if (!c.userData.comesLate) walk(c, f); };
// everything the level's made of, noted
export function noteMade(scene, room, more = {}) {
  const P = { scene, room, nodes: new Map(), mats: new Map(), texs: new Map(), geos: new Map(), data: null, t: 0, top: new THREE.Object3D().id }, t0 = performance.now();      // (top: everything made till now has a lower number)
  const tex = (t) => { if (t && t.isTexture && !P.texs.has(t)) P.texs.set(t, noteTex(t)); };
  walk(scene, o => { P.nodes.set(o, noteNode(o)); if (o.geometry && !P.geos.has(o.geometry)) P.geos.set(o.geometry, noteGeo(o.geometry));
    for (const m of [].concat(o.material || [])) if (m && !P.mats.has(m)) { const r = noteMat(m); P.mats.set(m, r); for (const k in r.v) tex(r.v[k]); if (r.uni) for (const k in r.uni) tex(r.uni[k].v); } });
  P.data = noteData({ room, ...more }, ''); P.t = performance.now() - t0; return P;
}

// ---- what's different now. -> [{ kind, at, what, was, now }]
const say = (v) => { if (v === undefined) return 'nothing'; if (plain(v)) return typeof v === 'number' ? String(+v.toFixed(4)) : String(v).slice(0, 60); const a = flat(v); if (a) return a.map(x => typeof x === 'number' ? +x.toFixed(3) : x).join(','); return (v.type || v.constructor && v.constructor.name || 'object') + (v.name ? ' ' + v.name : '') + (v.id != null ? ' #' + v.id : '') + (v.length != null ? ' of ' + v.length : ''); };
const pathOf = (o, top) => { const L = []; for (let x = o; x && x !== top; x = x.parent) L.unshift((x.name || x.type) + (x.parent ? '[' + x.parent.children.indexOf(x) + ']' : '')); return L.join(' > ').slice(-170) || 'the scene'; };
export function differs(P) {
  const out = [], put = (kind, at, what, was, now) => out.push({ kind, at, what, was: say(was), now: say(now) });
  const ud = (kind, at, was, now) => { for (const k of new Set([...Object.keys(was), ...Object.keys(now)])) { const w = was[k], n = now[k]; if (w instanceof Nums) { if (n !== w.v || !near(w.flat, flat(n) || [])) put(kind, at, 'userData.' + k, w.flat.join(','), n); } else if (!same(w, n)) put(kind, at, 'userData.' + k, w, n); } };
  for (const r of P.nodes.values()) { const o = r.o, at = pathOf(o, P.scene);
    if (o.parent !== r.up) put('node', at, 'hangs from', r.up, o.parent || undefined);
    const gone = r.kids.filter(k => !o.children.includes(k)), more = o.children.filter(k => !P.nodes.has(k) && !k.userData.comesLate); for (const k of gone) if (!k.parent) put('node', at, 'taken out', k, undefined); for (const k of more) put('added', at, 'added', undefined, k);
    for (const k in r.v) { const w = r.v[k], n = o[k]; if (Array.isArray(w) ? !(Array.isArray(n) && n.length === w.length && w.every((x, i) => x === n[i])) : !same(w, n)) put('node', at, k, w, n); }
    const p = [...o.position.toArray(), ...o.quaternion.toArray(), ...o.scale.toArray()]; if (!near(r.at, p)) put('node', at, 'moved', r.at.map(x => +x.toFixed(3)).join(','), p.map(x => +x.toFixed(3)).join(','));
    if (r.m && !o.matrixAutoUpdate && !near(r.m, o.matrix.toArray())) put('node', at, 'matrix', '', '');
    if (o.layers.mask !== r.layers) put('node', at, 'layers', r.layers, o.layers.mask);
    if (r.sh) { for (const k in r.sh.v) if (!same(r.sh.v[k], o.shadow[k])) put('node', at, 'its shadow: ' + k, r.sh.v[k], o.shadow[k]); for (const k in r.sh.cam) if (!same(r.sh.cam[k], o.shadow.camera[k])) put('node', at, 'its shadow takes in: ' + k, r.sh.cam[k], o.shadow.camera[k]); }
    for (const k in r.c || {}) if (!near(r.c[k], o[k].toArray())) put('node', at, k, r.c[k].join(','), o[k]);
    for (const k in r.inst || {}) { const w = r.inst[k], n = o[k]; if (n !== w.a) put('node', at, k, w.a, n); else if (w.arr && n.array && !near(w.arr, n.array)) { let c = 0; const s = n.itemSize; for (let i = 0; i < w.arr.length; i += s) for (let j = 0; j < s; j++) if (Math.abs(w.arr[i + j] - n.array[i + j]) > 1e-5) { c++; break; } put('node', at, k, w.arr.length / s + ' copies', c + ' of them moved'); } }
    ud('node', at, r.ud, o.userData); }
  const matAt = new Map(); P.scene.traverse(o => { for (const m of [].concat(o.material || [])) if (m && !matAt.has(m)) matAt.set(m, o); }); const mname = (m) => (m.name || m.type) + (matAt.has(m) ? ' on ' + pathOf(matAt.get(m), P.scene) : '');
  for (const r of P.mats.values()) { const m = r.m, at = mname(m); for (const k in r.v) if (!same(r.v[k], m[k]) && !(Array.isArray(r.v[k]) && Array.isArray(m[k]) && near(r.v[k], m[k]))) put('material', at, k, r.v[k], m[k]);
    for (const k in r.flat) if (!near(r.flat[k], flat(m[k]) || [])) put('material', at, k, r.flat[k].join(','), m[k]); for (const k in r.uni || {}) { const w = r.uni[k], n = m.uniforms[k]; if (n !== w.u) put('material', at, 'uniform ' + k, w.u, n); else if (w.flat ? !near(w.flat, flat(n.value) || []) : !same(w.v, n.value)) put('material', at, 'uniform ' + k, w.flat ? w.flat.join(',') : w.v, n.value); }
    ud('material', at, r.ud, m.userData); }
  for (const r of P.texs.values()) { const t = r.t, at = (t.name || t.type || 'picture') + ' #' + t.id; if (t.source !== r.src) put('picture', at, 'another picture', r.src, t.source); else if (t.version !== r.n) put('picture', at, 'drawn again', r.n, t.version); const p = noteTex(t).at; if (!near(p, r.at)) put('picture', at, 'moved on it', r.at.join(','), p.join(',')); }
  for (const r of P.geos.values()) { const g = r.g, at = (g.name || g.type) + ' #' + g.id; if (g.index !== r.idx || (g.index && g.index.version !== r.idxN)) put('shape', at, 'its corners list', r.idxN, g.index && g.index.version); for (const [k, a, n] of r.at) if (g.attributes[k] !== a || (a.version ?? 0) !== n) put('shape', at, k, n, (g.attributes[k] || {}).version);
    if (g.drawRange.start !== r.from || g.drawRange.count !== r.many) put('shape', at, 'how much is drawn', r.many, g.drawRange.count); }
  for (const [x, r] of P.data) { const at = r.path; if (r.flat) { if (!near(r.flat, flat(x))) put('data', at, 'value', r.flat.map(v => +(+v).toFixed(3)).join(','), x); } else if (r.arr) { if (!near(r.arr, x)) put('data', at, 'numbers', r.arr.length, 'changed'); }
    else if (r.map) { if (x.size !== r.map.length || r.map.some(([k, v]) => !same(x.get(k), v))) put('data', at, 'map', r.map.length, x.size); } else if (r.set) { if (x.size !== r.set.length || r.set.some(v => !x.has(v))) put('data', at, 'set', r.set.length, x.size); }
    else if (r.list) { if (x.length !== r.list.length) put('data', at, 'how many', r.list.length, x.length); else { const i = r.list.findIndex((v, i) => !same(v, x[i])); if (i >= 0) put('data', at, 'from ' + i, r.list[i], x[i]); } }
    else for (const k of new Set([...Object.keys(r.v), ...Object.keys(x)])) { const d = Object.getOwnPropertyDescriptor(x, k); if (d && d.get) continue; if (!same(r.v[k], x[k])) put('data', at, k, r.v[k], x[k]); } }
  return out;
}

// ---- and put back. What the game added to the place comes out of it (returned: main.js lets go of it), everything noted is as it was. from: the place's own pieces are numbered from here
// (three.js numbers everything as it's made): one of those that wasn't in the scene then and is now (a sign drawn on again, perf.js unpackSign) stays
const REBUILD = new Set(['transparent', 'side', 'alphaTest', 'vertexColors', 'flatShading', 'fog', 'toneMapped', 'onBeforeCompile', 'customProgramCacheKey', 'combine']);
export function putBack(P, from = P.top) {
  const out = [], own = (c) => c.id >= from && c.id < P.top, tries = (f) => { try { f(); } catch (e) {} };      // (tries: something that can only be read)
  for (const r of P.nodes.values()) for (const c of r.o.children.slice()) if (!P.nodes.has(c) && !own(c) && !c.userData.comesLate) { c.removeFromParent(); out.push(c); }
  for (const r of P.nodes.values()) { const o = r.o; if (r.kids.length > o.children.length || r.kids.some((k, i) => o.children[i] !== k)) { const more = o.children.filter(k => !r.kids.includes(k) && !P.nodes.has(k)); for (const k of r.kids) { if (k.parent && k.parent !== o) { const i = k.parent.children.indexOf(k); if (i >= 0) k.parent.children.splice(i, 1); } k.parent = o; } o.children = [...r.kids, ...more]; }
    for (const k in r.v) { const w = r.v[k]; if (Array.isArray(w)) { if (!Array.isArray(o[k]) || o[k].length !== w.length || w.some((x, i) => x !== o[k][i])) o[k] = w.slice(); } else if (o[k] !== w) tries(() => { o[k] = w; }); }
    o.position.fromArray(r.at, 0); o.quaternion.fromArray(r.at, 3); o.scale.fromArray(r.at, 7); o.layers.mask = r.layers; for (const k in r.c || {}) o[k].fromArray(r.c[k]);
    if (r.m) { o.matrix.fromArray(r.m); o.matrixWorldNeedsUpdate = true; }
    for (const k in r.inst || {}) { const w = r.inst[k]; if (o[k] !== w.a) o[k] = w.a; if (w.arr && w.a.array && w.a.array.length === w.arr.length && !near(w.arr, w.a.array)) { w.a.array.set(w.arr); w.a.needsUpdate = true; } }
    if (r.sh) { Object.assign(o.shadow, r.sh.v); Object.assign(o.shadow.camera, r.sh.cam); o.shadow.camera.updateProjectionMatrix(); }
    odds(o.userData, r.ud); }
  for (const r of P.mats.values()) { const m = r.m; let again = false; for (const k in r.v) if (!same(r.v[k], m[k])) { if (REBUILD.has(k) || (m[k] && m[k].isTexture ? 1 : 0) !== (r.v[k] && r.v[k].isTexture ? 1 : 0)) again = true; tries(() => { m[k] = r.v[k]; }); }
    for (const k in r.flat) if (m[k] && !near(r.flat[k], flat(m[k]) || [])) tries(() => setFlat(m[k], r.flat[k])); for (const k in r.uni || {}) { const w = r.uni[k]; if (m.uniforms[k] !== w.u) m.uniforms[k] = w.u; if (w.u) { w.u.value = w.v; if (w.flat) setFlat(w.v, w.flat); } } odds(m.userData, r.ud); if (again) m.needsUpdate = true; }
  for (const { t, at } of P.texs.values()) { t.offset.fromArray(at, 0); t.repeat.fromArray(at, 2); t.rotation = at[4]; t.center.fromArray(at, 5); }
  for (const r of P.geos.values()) { r.g.drawRange.start = r.from; r.g.drawRange.count = r.many; }
  for (const [x, r] of P.data) tries(() => { if (r.flat) setFlat(x, r.flat); else if (r.arr) { if (x.length === r.arr.length) x.set(r.arr); } else if (r.map) { x.clear(); for (const [k, v] of r.map) x.set(k, v); } else if (r.set) { x.clear(); for (const v of r.set) x.add(v); }
    else if (r.list) { x.length = r.list.length; for (let i = 0; i < r.list.length; i++) x[i] = r.list[i]; }
    else { for (const k of Object.keys(x)) if (!(k in r.v)) { const d = Object.getOwnPropertyDescriptor(x, k); if (d && !d.get && d.configurable) delete x[k]; } for (const k in r.v) if (x[k] !== r.v[k]) tries(() => { x[k] = r.v[k]; }); } });
  return out;
}
const odds = (u, was) => { for (const k of Object.keys(u)) if (!(k in was)) delete u[k]; for (const k in was) { const w = was[k]; if (w instanceof Nums) { u[k] = w.v; setFlat(w.v, w.flat); } else if (u[k] !== w) u[k] = w; } };
