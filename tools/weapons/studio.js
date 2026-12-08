// THE WEAPON STUDIO (tools/weapons, not part of the game): renders each gun's reference sheets from the game's own
// models (js/weapons: the same code the game draws): every view, close-ups, first person, the exploded asset
// hierarchy with its nodes, animation frames and effect origins. Driven by tools/weapons/sheet.mjs (Playwright).
// Lighting: a neutral key, a soft fill and a rim, all fixed to the camera (every view lit the same way), a
// room-light environment for reflections. Nothing here changes the game.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { GUN, newGun, gunModel, flashGeo, flashTexture, casingGeo, handGeos } from '../../js/sndkit.js';
import { setWeaponEnv } from '../../js/weapons/mat.js';
import { poseGun } from '../../js/weapons/anim.js';
import { WPN, wpnGeos } from '../../js/weapons/asset.js';
import { ITEM, itemGeo, addItemNodes } from '../../js/weapons/items.js';
import { wpnMaterial } from '../../js/weapons/mat.js';

const W = 1800, H = 1500, H0 = 1200;      // (H: the views sheet with its row of in-game shots; the others are H0 tall)
const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H); renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0;
renderer.setClearColor(0x000000, 0); document.body.appendChild(renderer.domElement);
const pm = new THREE.PMREMGenerator(renderer), env = pm.fromScene(new RoomEnvironment(), 0.04).texture; setWeaponEnv(env, 1);
const scene = new THREE.Scene(); scene.environment = env; scene.environmentIntensity = 0.5;
const key = new THREE.DirectionalLight(0xfff2e2, 2.6), fill = new THREE.DirectionalLight(0xdfe8ff, 0.9), rim = new THREE.DirectionalLight(0xffffff, 1.8), hemi = new THREE.HemisphereLight(0xe8eef6, 0x403830, 0.45);
for (const l of [key, fill, rim]) { scene.add(l); scene.add(l.target); } scene.add(hemi);
const out = document.createElement('canvas'); out.width = W; out.height = H; const g2 = out.getContext('2d');
const _v = new THREE.Vector3(), _r = new THREE.Vector3(), _u = new THREE.Vector3();

// lights fixed to the camera: key up-left-front, fill right, rim behind
function lightFor(cam, target) {
  cam.updateMatrixWorld(); const r = _r.setFromMatrixColumn(cam.matrixWorld, 0), u = _u.setFromMatrixColumn(cam.matrixWorld, 1), f = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 2);      // (f: back towards the camera)
  const at = (l, a, b, c) => { l.position.copy(target).addScaledVector(r, a).addScaledVector(u, b).addScaledVector(f, c); l.target.position.copy(target); l.target.updateMatrixWorld(); };
  at(key, -1.2, 1.5, 1.1); at(fill, 1.6, 0.3, 0.9); at(rim, 0.4, 0.9, -1.8);
}
// a camera looking along -dir at the object, fitted to the tile (orthographic, or perspective if fov)
function camFor(obj, dir, up, tw, th, o = {}) {
  obj.updateMatrixWorld(true); const box = o.box || new THREE.Box3().setFromObject(obj), c = o.center || box.getCenter(new THREE.Vector3()), d = new THREE.Vector3(...dir).normalize(), U = new THREE.Vector3(...(up || [0, 1, 0]));
  const R = new THREE.Vector3().crossVectors(U, d).normalize(), U2 = new THREE.Vector3().crossVectors(d, R).normalize(); let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
  for (let i = 0; i < 8; i++) { _v.set(i & 1 ? box.max.x : box.min.x, i & 2 ? box.max.y : box.min.y, i & 4 ? box.max.z : box.min.z).sub(c); const x = _v.dot(R), y = _v.dot(U2); x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  const m = o.margin ?? 1.12, cw = (x1 - x0) * m, ch = (y1 - y0) * m, asp = tw / th, sw = Math.max(cw, ch * asp), sh = sw / asp, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, ctr = c.clone().addScaledVector(R, cx).addScaledVector(U2, cy);
  let cam; if (o.fov) { const dist = sh / 2 / Math.tan(THREE.MathUtils.degToRad(o.fov) / 2) * (o.zoom ?? 1) + box.getSize(_v).length() * (o.pad ?? 0.3); cam = new THREE.PerspectiveCamera(o.fov, asp, 0.005, 50); cam.position.copy(ctr).addScaledVector(d, dist); }
  else { cam = new THREE.OrthographicCamera(-sw / 2, sw / 2, sh / 2, -sh / 2, -10, 10); cam.position.copy(ctr).addScaledVector(d, 2); }
  cam.up.copy(U2); cam.lookAt(ctr); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); return cam;
}
function shot(obj, cam, x, y, w, h, target) {
  scene.add(obj); lightFor(cam, target || new THREE.Box3().setFromObject(obj).getCenter(new THREE.Vector3()));
  renderer.setViewport(x, H - y - h, w, h); renderer.setScissor(x, H - y - h, w, h); renderer.setScissorTest(true); renderer.render(scene, cam); scene.remove(obj);
}
const label = (t, x, y, o = {}) => { gl2.font = `${o.b ? 'bold ' : ''}${o.s || 13}px Arial`; gl2.fillStyle = o.c || '#e8ecf2'; gl2.textAlign = o.a || 'left'; gl2.fillText(t, x, y); gl2.textAlign = 'left'; };
const frame = (x, y, w, h, t) => { gl2.strokeStyle = 'rgba(255,255,255,0.18)'; gl2.lineWidth = 1; gl2.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1); if (t) { gl2.fillStyle = 'rgba(0,0,0,0.45)'; gl2.fillRect(x + 1, y + 1, Math.min(w - 2, t.length * 7.4 + 12), 18); label(t, x + 6, y + 14, { s: 11, b: true, c: '#f0b440' }); } };
const bg = () => { const gr = g2.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#3a414c'); gr.addColorStop(1, '#1d2026'); g2.fillStyle = gr; g2.fillRect(0, 0, W, H); };
// where a point in the world lands in a tile
const toTile = (p, cam, x, y, w, h) => { const v = p.clone().project(cam); return [x + (v.x * 0.5 + 0.5) * w, y + (0.5 - v.y * 0.5) * h]; };
const mm = (v) => Math.round(v * 1000);
const fresh = (id) => { const g = newGun(id); g.userData.lodLock = 0; return g; };
const flashMat = new THREE.MeshBasicMaterial({ map: flashTexture(), transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, color: 0xffd890 });

// ---- sheet 1: the views
function viewsSheet(id, im) {
  const G = GUN[id], m = gunModel(id), gun = fresh(id), box = new THREE.Box3().setFromObject(gun), size = box.getSize(new THREE.Vector3()), Wd = WPN[id];
  renderer.setScissorTest(false); renderer.clear(); bg();
  const T = (dir, up, x, y, w, h, t, o) => { const cam = camFor(gun, dir, up, w, h, { box, ...o }); shot(gun, cam, x, y, w, h); frame(x, y, w, h, t); return cam; };
  T([-1, 0, 0], null, 0, 60, 900, 420, 'LEFT'); T([1, 0, 0], null, 900, 60, 900, 420, 'RIGHT');
  T([0, 0, -1], null, 0, 480, 300, 300, 'FRONT'); T([0, 0, 1], null, 300, 480, 300, 300, 'BACK'); T([0, 1, 0], [0, 0, -1], 600, 480, 450, 300, 'TOP'); T([0, -1, 0], [0, 0, -1], 1050, 480, 450, 300, 'BOTTOM');
  T([-1, 0.45, -0.9], null, 0, 780, 450, 300, '3/4 FRONT LEFT', { fov: 28 }); T([1, 0.45, 0.9], null, 450, 780, 450, 300, '3/4 REAR RIGHT', { fov: 28 });
  // close-ups at the muzzle, the action and the grip, from the gun's own nodes
  const N = gun.userData.nodes, near = (node, dir, x, y, t, r = 0.05) => { if (!node) return; gun.updateMatrixWorld(true); const c = node.getWorldPosition(new THREE.Vector3()), bx = new THREE.Box3(c.clone().subScalar(r), c.clone().addScalar(r)); T(dir, null, x, y, 300, 300, t, { box: bx, center: c, fov: 30 }); };
  near(N.muzzle, [-0.6, 0.35, -1], 900, 780, 'CLOSE: MUZZLE', Math.max(0.035, size.y * 0.35)); near(N.eject, [1, 0.5, 0.2], 1200, 780, 'CLOSE: ACTION', Math.max(0.04, size.y * 0.4)); near(N.grip_R, [-1, 0.2, 0.25], 1500, 780, 'CLOSE: GRIP', Math.max(0.035, Math.min(0.075, size.z * 0.085)));
  // first person (the view model's place on an upright phone, sndguns.js poseVM's hip spot, with the hands as they are now)
  if (im && im.fp) imgTile(im.fp, 1500, 480, 300, 300, 'FIRST PERSON (IN THE GAME, PHONE)'); else fpTile(id, 1500, 480, 300, 300);
  // in the game (sheet.mjs takes them there): another player holding it (js/tphold.js), and the shop's showcase
  if (im) { imgTile(im.held, 0, 1080, 600, 420, 'THIRD PERSON: HELD BY ANOTHER PLAYER (FRONT RIGHT)'); imgTile(im.held2, 600, 1080, 600, 420, 'THIRD PERSON: HELD (FRONT LEFT)');
    imgTile(im.shop, 1200, 1080, 600, 420, 'IN THE SHOP (ITS SHOWCASE, STUDIO LIGHT)'); }
  // the header
  gl2.fillStyle = 'rgba(0,0,0,0.5)'; gl2.fillRect(0, 0, W, 58); label(`${G.name}  (${id})`, 14, 26, { s: 22, b: true, c: '#f0b440' });
  const geos = [0, 1, 2].map(q => wpnGeos(id, q)), dc = ['body', 'mag', 'act', 'spin'].filter(k => geos[0] && geos[0][k]).length;
  label(`${G.kind} · ${G.slot === 'P' ? 'PRIMARY' : 'SIDEARM'} · hold: ${m.hold}   size ${mm(size.z)} x ${mm(size.y)} x ${mm(size.x)} mm (L x H x W)   triangles LOD0 ${geos[0] ? geos[0].tris : '?'} / LOD1 ${geos[1] ? geos[1].tris : '?'} / LOD2 ${geos[2] ? geos[2].tris : '?'}   draws: ${dc}`, 14, 48, { s: 13 });
  label(`materials: ${geos[0] ? geos[0].mats.join(', ') : ''}   wear ${Wd ? Wd.wear : ''}`, W - 14, 26, { s: 12, a: 'right', c: '#c3cad6' });
  label('Ronnie Simulator · weapon reference (rendered from the game\'s own model, js/weapons)', W - 14, 48, { s: 11, a: 'right', c: '#8a93a3' });
  return compose(im ? H : H0);
}
// the first-person framing: camera at the eye, the gun at the hip spot (portrait), with the current hands
function fpTile(id, x, y, w, h) {
  const m = gunModel(id), gun = fresh(id), cam = new THREE.PerspectiveCamera(100, 390 / 844, 0.02, 20), sc = 0.62;
  const hg = handGeos(0xf1c3a5, 0xff5a3d), lam = new THREE.MeshLambertMaterial({ vertexColors: true }), rH = new THREE.Mesh(hg.r, lam), lH = new THREE.Mesh(hg.l, lam); gun.add(rH); lH.position.copy(m.fore); gun.add(lH);
  const rig = new THREE.Group(); rig.add(gun); gun.position.set(0.07, -0.15, -0.2 - Math.max(0, m.rear) * sc); gun.rotation.set(0, 0.1, 0); gun.scale.setScalar(sc);
  // (the bottom-right 300 x 300 px of a 390 x 844 phone screen, at its own size: where the gun is)
  cam.setViewOffset(390, 844, 90, 544, 300, 300); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
  g2.fillStyle = '#56606e'; g2.fillRect(x, y, w, h); shot(rig, cam, x, y, w, h, gun.getWorldPosition(new THREE.Vector3())); frame(x, y, w, h, 'FIRST PERSON (PHONE, BOTTOM RIGHT)');
}
// (an image from the game in a tile: cropped to fill it)
function imgTile(img, x, y, w, h, t) { if (img) { const k = Math.max(w / img.width, h / img.height), sw = w / k, sh = h / k; g2.drawImage(img, (img.width - sw) / 2, (img.height - sh) / 2, sw, sh, x, y, w, h); } else { g2.fillStyle = '#2a2f37'; g2.fillRect(x, y, w, h); } frame(x, y, w, h, t); }
function compose(h = H0) { const c = document.createElement('canvas'); c.width = W; c.height = h; const g = c.getContext('2d'); g.drawImage(out, 0, 0); g.drawImage(renderer.domElement, 0, 0); g.drawImage(lab, 0, 0); return c.toDataURL('image/png'); }
// (labels drawn after the 3D: their own layer)
const lab = document.createElement('canvas'); lab.width = W; lab.height = H; const gl2 = lab.getContext('2d');

// ---- sheet 2: the asset hierarchy (exploded), animation frames, effect origins
function partsSheet(id) {
  const G = GUN[id], m = gunModel(id); renderer.setScissorTest(false); renderer.clear(); bg(); gl2.clearRect(0, 0, W, H);
  const gun = fresh(id), U = gun.userData, P = U.parts, box0 = new THREE.Box3().setFromObject(gun), L = box0.getSize(new THREE.Vector3()).length();
  // exploded: the magazine out along its way, the action back (or the cylinder out), the barrels forward
  const ex = L * 0.18; if (P.mag) { P.mag.visible = true; P.mag.position.addScaledVector(m.magDir, ex * 0.9); }
  if (P.act) { if (m.act === 'cyl') P.act.position.x -= ex * 0.5; else P.act.position.z += ex * 0.55; P.act.position.y += ex * 0.25; }
  if (P.spin) P.spin.position.z -= ex * 0.5;
  const box = new THREE.Box3().setFromObject(gun), cam = camFor(gun, [-1, 0.12, 0.05], null, 1180, 700, { box, margin: 1.25 }); shot(gun, cam, 0, 60, 1180, 700); frame(0, 60, 1180, 700, 'EXPLODED ASSET HIERARCHY (digital parts, nodes)');
  // the nodes: a dot, a short axis, the name
  gun.updateMatrixWorld(true); const cols = { grip_R: '#ff6b6b', grip_L: '#4fc3ff', hand_L: '#7fd4ff', muzzle: '#ffd54f', eject: '#a8d08d', sight: '#ff9ff3', mag: '#ffa94d', stock: '#c3cad6' };
  const said = [];
  for (const [nm, o] of Object.entries(U.nodes)) { if (!o || nm === 'hand_L') continue; const p = o.getWorldPosition(new THREE.Vector3()), [sx, sy] = toTile(p, cam, 0, 60, 1180, 700), ax = new THREE.Vector3(0, 0, -1).applyQuaternion(o.getWorldQuaternion(new THREE.Quaternion())).multiplyScalar(L * 0.06).add(p), [tx, ty] = toTile(ax, cam, 0, 60, 1180, 700);
    let ly = sy - 14; for (const q of said) if (Math.abs(q[0] - sx) < 90 && Math.abs(q[1] - ly) < 14) ly -= 15; said.push([sx, ly]);
    gl2.strokeStyle = cols[nm]; gl2.lineWidth = 2; gl2.beginPath(); gl2.moveTo(sx, sy); gl2.lineTo(tx, ty); gl2.stroke(); gl2.fillStyle = cols[nm]; gl2.beginPath(); gl2.arc(sx, sy, 4, 0, 7); gl2.fill();
    gl2.font = 'bold 12px Arial'; gl2.fillText(nm, sx + 6, ly); }
  // the parts' labels
  // (each part's name just past its own back end, half-way up it)
  for (const k of ['body', 'mag', 'act', 'spin']) { const ms = P[k]; if (!ms) continue; const b = new THREE.Box3().setFromObject(ms); let x1 = -1e9, y0 = 1e9, y1 = -1e9;
    for (let i = 0; i < 8; i++) { const [sx, sy] = toTile(new THREE.Vector3(i & 1 ? b.max.x : b.min.x, i & 2 ? b.max.y : b.min.y, i & 4 ? b.max.z : b.min.z), cam, 0, 60, 1180, 700); x1 = Math.max(x1, sx); y0 = Math.min(y0, sy); y1 = Math.max(y1, sy); }
    const ly = k === 'body' ? y0 + (y1 - y0) * 0.62 : (y0 + y1) / 2; gl2.strokeStyle = 'rgba(255,255,255,0.5)'; gl2.lineWidth = 1; gl2.beginPath(); gl2.moveTo(x1 - 14, ly); gl2.lineTo(x1 + 8, ly); gl2.stroke(); label('part_' + k, x1 + 12, ly + 5, { s: 14, b: true, c: '#ffffff' }); }
  // the hierarchy as text
  let ty = 90; const line = (t, c = '#e8ecf2', b = false) => { label(t, 1200, ty, { s: 13, c, b }); ty += 18; };
  line(`gun ${id}  (THREE.Group, origin = the grip; -z = barrel, +y = up)`, '#f0b440', true);
  const anim = { body: 'static', mag: `animated: out along magDir (${m.magDir.toArray().map(v => v.toFixed(2)).join(', ')}), ${G.rtype} reload`, act: `animated: ${m.act} (${mm(m.actLen)} mm)${m.cylAt ? ' about the cylinder axis' : m.actAt ? ' about its pivot' : ' along z'}`, spin: 'animated: spins about the barrel axis' };
  for (const k of ['body', 'act', 'mag', 'spin']) if (P[k]) { const geo = P[k].geometry; line(`  part_${k}  ${geo.index ? geo.index.count / 3 : 0} tris  ${anim[k]}`); }
  line('nodes (Object3D, userData.nodes):', '#f0b440', true);
  for (const [nm, o] of Object.entries(U.nodes)) { if (!o) { line(`  ${nm}: none`, '#8a93a3'); continue; } const p = o.position; line(`  ${nm}  (${mm(p.x)}, ${mm(p.y)}, ${mm(p.z)}) mm  ${Object.entries(o.userData).filter(([, v]) => v != null).map(([k2, v]) => k2 + '=' + (typeof v === 'number' ? v.toFixed(3) : v)).join(' ')}`, cols[nm]); }
  line('material: one shared PBR material (js/weapons/mat.js)', '#f0b440', true);
  line(`  ${wpnGeos(id, 0).mats.join(', ')}`);
  line(`effects: flash ${m.fx.flash ?? '-'} ${m.fx.kind ?? ''}, casing ${m.fx.casing ?? '-'}, from muzzle / eject`, '#c3cad6');
  // animation frames along the bottom: rest, fire, reload phases
  const rl = (f) => ({ rl: { k: G.rtype === 'bolt' ? 'mag' : G.rtype, t0: 0, T: 1, pre: 0.3, n: 2, per: 0.25 }, t: f });
  const frames = [['IDLE', { t: 5 }], ['FIRE', { lastShot: 5, t: 5.01 }], ['EMPTY', { mag: 0, t: 5 }], ['RELOAD 30%', rl(0.3)], ['RELOAD 49%', rl(0.49)], ['RELOAD 70%', rl(0.7)], ['RELOAD 87%', rl(0.87)], ['FX ORIGINS', { t: 5, fx: true }]];
  frames.forEach(([nm, st], i) => { const fg = fresh(id), x = i * 225, y = 770, w = 225, h = 200; const pp = poseGun(fg, G, { rl: st.rl || null, cyc: null, lastShot: st.lastShot ?? -9, mag: st.mag ?? 5, spinK: 0 }, st.t);
    const grp = new THREE.Group(); grp.add(fg); fg.updateMatrixWorld(true);
    const hl = fg.userData.nodes.hand_L; if (hl && pp.hand) { const s = new THREE.Mesh(new THREE.SphereGeometry(0.012, 10, 8), new THREE.MeshBasicMaterial({ color: 0x4fc3ff })); s.position.copy(hl.position); fg.add(s); }
    if (st.fx) { const fl = new THREE.Mesh(flashGeo(), flashMat); fl.position.copy(m.muzzle); fl.scale.setScalar((m.fx.flash || 0.1) * 1.4); fg.add(fl);
      const cm = new THREE.Mesh(casingGeo(), new THREE.MeshStandardMaterial({ color: 0xc8a050, metalness: 1, roughness: 0.3 })); for (let j = 0; j < 3; j++) { const c = cm.clone(); c.position.copy(m.eject).add(new THREE.Vector3(0.03 + j * 0.05, 0.02 + j * 0.03 - j * j * 0.012, 0.01 * j)); c.rotation.set(j, j * 2, 0); fg.add(c); } }
    const c2 = camFor(grp, [-1, 0.15, 0.05], null, w, h, { box: box0.clone().expandByPoint(new THREE.Vector3(0, box0.min.y - L * 0.22, box0.max.z)), margin: 1.2 }); shot(grp, c2, x, y, w, h); frame(x, y, w, h, nm); });
  label('animation reference frames (the game\'s own part animation, js/weapons/anim.js); blue dot = hand_L (support hand)', 10, 990, { s: 12, c: '#c3cad6' });
  // the header
  gl2.fillStyle = 'rgba(0,0,0,0.5)'; gl2.fillRect(0, 0, W, 58); label(`${G.name}  (${id}) · asset structure`, 14, 26, { s: 22, b: true, c: '#f0b440' }); label('parts and nodes as built in the game (js/weapons/asset.js); this is the digital asset, not the real gun\'s internals', 14, 48, { s: 13 });
  return compose();
}
// ---- sheet 3: round it (the check for gaps and floating parts): eight turns at eye height, above, below, both ends,
// in perspective like the shop's showcase, then the three levels of detail side by side
function turnSheet(id) {
  const G = GUN[id]; renderer.setScissorTest(false); renderer.clear(); bg(); gl2.clearRect(0, 0, W, H);
  const gun = fresh(id), box = new THREE.Box3().setFromObject(gun), c = box.getCenter(new THREE.Vector3());
  const T = (yaw, el, x, y, w, h, t) => { const d = [Math.sin(yaw) * Math.cos(el), Math.sin(el), Math.cos(yaw) * Math.cos(el)], cam = camFor(gun, d, null, w, h, { box, fov: 26, margin: 1.04, pad: 0.06 }); shot(gun, cam, x, y, w, h, c); frame(x, y, w, h, t); };
  const deg = Math.PI / 180, tw = 900, th = 470;
  [[-40, 18, 'FRONT LEFT, ABOVE'], [140, 22, 'BACK RIGHT, ABOVE'], [-130, -28, 'BACK LEFT, BELOW'], [50, -24, 'FRONT RIGHT, BELOW']].forEach(([a, e, t], i) => T((a - 90) * deg, e * deg, (i % 2) * tw, 60 + Math.floor(i / 2) * th, tw, th, t));
  // the levels of detail, each as it'd be seen: the same view, full size
  [0, 1, 2].forEach(q => { const g = fresh(id); g.userData.lodLock = q; setLodNow(g, q); const cam = camFor(g, [-Math.cos(30 * deg), 0.25, -Math.sin(30 * deg)], null, 600, 200, { box, fov: 26, margin: 1.04, pad: 0.06 }); shot(g, cam, q * 600, 60 + 2 * th, 600, 200, c); frame(q * 600, 60 + 2 * th, 600, 200, `LOD${q} · ${wpnGeos(id, q) ? wpnGeos(id, q).tris : '?'} triangles`); });
  gl2.fillStyle = 'rgba(0,0,0,0.5)'; gl2.fillRect(0, 0, W, 58); label(`${G.name}  (${id}) · all round`, 14, 26, { s: 22, b: true, c: '#f0b440' });
  label('perspective, studio light: every part should meet its neighbour from every side (no gaps, nothing floating)', 14, 48, { s: 13 });
  return compose();
}
// ---- an item's sheet (js/weapons/items.js: THE VINDALOO, the laptop): every view, its nodes named, close-ups at them,
// its levels of detail, and the game's own shots of it (sheet.mjs takes them there)
function itemSheet(id, im) {
  const I = ITEM[id], mk = (q) => { const g = new THREE.Group(); g.add(new THREE.Mesh(itemGeo(id, q), wpnMaterial())); addItemNodes(g, id); return g; };
  const it = mk(0), box = new THREE.Box3().setFromObject(it), size = box.getSize(new THREE.Vector3()), geos = [0, 1, 2].map(q => itemGeo(id, q));
  renderer.setScissorTest(false); renderer.clear(); bg();
  const T = (obj, dir, up, x, y, w, h, t, o = {}) => { const cam = camFor(obj, dir, up, w, h, { box: new THREE.Box3().setFromObject(obj), ...o }); shot(obj, cam, x, y, w, h); frame(x, y, w, h, t); return cam; };
  T(it, [0, 0, 1], null, 0, 60, 300, 300, 'FRONT'); T(it, [0, 0, -1], null, 300, 60, 300, 300, 'BACK'); T(it, [-1, 0, 0], null, 600, 60, 300, 300, 'LEFT'); T(it, [1, 0, 0], null, 900, 60, 300, 300, 'RIGHT');
  T(it, [0, 1, 0], [0, 0, -1], 1200, 60, 300, 300, 'TOP'); T(it, [0, -1, 0], [0, 0, 1], 1500, 60, 300, 300, 'BOTTOM');
  const cam = T(it, [0.75, 0.6, 1], null, 0, 360, 600, 480, '3/4 FRONT RIGHT · ITS NODES', { fov: 30 }); T(it, [-0.9, 0.55, -0.8], null, 600, 360, 600, 480, '3/4 REAR LEFT', { fov: 30 });
  // the nodes: a dot and the name
  it.updateMatrixWorld(true); const said = [], cols = ['#ff6b6b', '#4fc3ff', '#ffd54f', '#a8d08d', '#ff9ff3', '#ffa94d', '#c3cad6', '#7fd4ff'];
  Object.entries(it.userData.nodes).forEach(([nm, o], i) => { const [sx, sy] = toTile(o.getWorldPosition(new THREE.Vector3()), cam, 0, 360, 600, 480); let ly = sy - 8; for (const q of said) if (Math.abs(q[0] - sx) < 80 && Math.abs(q[1] - ly) < 14) ly -= 15; said.push([sx, ly]);
    gl2.fillStyle = cols[i % cols.length]; gl2.beginPath(); gl2.arc(sx, sy, 4, 0, 7); gl2.fill(); gl2.font = 'bold 12px Arial'; gl2.fillText(nm, sx + 6, ly); });
  // close-ups at two of its nodes, and the far levels of detail
  const N = it.userData.nodes, near = (node, dir, x, y, t, r) => { if (!node) return; const c = node.getWorldPosition(new THREE.Vector3()); T(it, dir, null, x, y, 300, 240, t, { box: new THREE.Box3(c.clone().subScalar(r), c.clone().addScalar(r)), center: c, fov: 30 }); };
  (I.close || []).slice(0, 2).forEach(([nm, dir, r], i) => near(N[nm], dir, 1200 + i * 300, 360, 'CLOSE: ' + nm.toUpperCase(), r));
  T(mk(1), [0.75, 0.6, 1], null, 1200, 600, 300, 240, `LOD 1 (${geos[1].userData.tris} tris)`, { fov: 30 }); T(mk(2), [0.75, 0.6, 1], null, 1500, 600, 300, 240, `LOD 2 (${geos[2].userData.tris} tris)`, { fov: 30 });
  // in the game (sheet.mjs): its own shots, each with its title
  if (im) (I.shots || []).forEach(([k, t], i) => imgTile(im[k], i * 450, 840, 450, 420, t));
  gl2.fillStyle = 'rgba(0,0,0,0.5)'; gl2.fillRect(0, 0, W, 58); label(`${I.name}  (${id})`, 14, 26, { s: 22, b: true, c: '#f0b440' });
  label(`size ${mm(size.x)} x ${mm(size.y)} x ${mm(size.z)} mm (W x H x D)   triangles LOD0 ${geos[0].userData.tris} / LOD1 ${geos[1].userData.tris} / LOD2 ${geos[2].userData.tris}   one draw   nodes: ${Object.keys(N).join(', ')}`, 14, 48, { s: 13 });
  label(`materials: ${geos[0].userData.mats.join(', ')}`, W - 14, 26, { s: 12, a: 'right', c: '#c3cad6' });
  label('Ronnie Simulator · item reference (rendered from the game\'s own model, js/weapons/items.js)', W - 14, 48, { s: 11, a: 'right', c: '#8a93a3' });
  return compose(im ? 1260 : 840);
}
const setLodNow = (g, q) => { const P = g.userData.parts, gs = wpnGeos(g.userData.gun, q); if (!gs) return; for (const k of ['body', 'mag', 'act', 'spin']) if (P[k] && gs[k]) P[k].geometry = gs[k]; };
window.sheet = async (id, which = 'views,parts', shots = null) => { let im = null;
  if (shots) { im = {}; for (const [k, u] of Object.entries(shots)) { if (!u) continue; const i = new Image(); i.src = u; await i.decode(); im[k] = i; } }
  const r = {}; for (const w of ITEM[id] ? ['views'] : which.split(',')) {      // (an item has the one sheet)
 gl2.clearRect(0, 0, W, H); g2.clearRect(0, 0, W, H); r[w] = ITEM[id] ? itemSheet(id, im) : w === 'views' ? viewsSheet(id, im) : w === 'parts' ? partsSheet(id) : turnSheet(id); } return r; };
window.studioReady = true;
