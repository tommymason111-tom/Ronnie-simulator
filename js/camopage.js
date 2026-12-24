// THE GUN CAMOS PAGE: the locker's GUN CAMOS button (js/lobbyui.js fetches this file when it's pressed, and not before).
// Pick a gun and it turns in front of you (a finger turns it); under it, its nine camos (js/progress.js LADDER): the six mates'
// ones, SILVER, GOLD and DARK MATTER. Tap one to see it on the gun, how it's earned and how far along you are; one you've
// earned goes straight on, and comes off with another tap.
//   show(box, kit)   the page is drawn into `box`; asked again (the lobby redraws its pages) it's the same page, moved in
// The 3D is a little renderer of its own: made when the page opens, gone when it's left (it looks for itself), along with
// every camo's picture that isn't on one of your guns. Looks: css/trophies.css. Tests: tests/trophies.test.mjs
import { GUN_IDS, GUN_SAY, camosOf, camoState, camoGot, camoWorn, gunCount, putOn, news, seen, sync } from './progress.js';
import { CAMO, camoAhead, camoPicture, camosTidy, wearCamo } from './camos.js';
import { pageCss } from './trophypage.js';

const calm = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches, $ = (q, e) => e.querySelector(q), $$ = (q, e) => [...e.querySelectorAll(q)];
const TW = 236, TH = 128, tiles = new Map();      // (a tile's own small picture of each camo: the big ones are half a MB apiece, so they aren't kept)
let root = null, kit = null, gun = '', sel = '', T = null, making = false, fresh = [];

export async function show(box, k) {
  kit = k; await pageCss(); if (!box.isConnected) return;
  if (!root) { root = document.createElement('div'); root.className = 'gc'; root.addEventListener('click', tap); fresh = news(); if (!gun) gun = firstGun(); sel = firstCamo(); sync(); draw(); }
  root.classList.toggle('wd', k.wide); box.append(root); const c = $('.gc-guns .on', root); if (c) c.scrollIntoView({ block: 'nearest', inline: 'center' }); watch();
}
// (the one you've something new on, else the one you use, else the pistol everyone has)
function firstGun() { const n = fresh.find(x => x.includes(':')); if (n && GUN_IDS.includes(n.split(':')[0])) return n.split(':')[0]; let s = ''; try { s = localStorage.getItem('rs_sd_gun') || ''; } catch (e) {} return GUN_IDS.includes(s) ? s : GUN_IDS[0]; }
const firstCamo = () => camoWorn(gun) || camosOf(gun).find(id => !camoGot(gun, id)) || camosOf(gun)[0];

// ---------------------------------------------------------------- the page
const bar = (h, n) => `<i class="pb"><u style="width:${Math.round(100 * h / n)}%"></u></i>`, many = (n) => n.toLocaleString('en-GB');
function info() {
  const C = CAMO[sel], S = camoState(gun, sel), got = camoGot(gun, sel), on = camoWorn(gun) === sel, w = C.who && kit.people[C.who], L = S.list;
  return `<div class="gc-hd">${w ? `<img src="${kit.face(C.who)}" alt="">` : `<span class="gc-ml ${sel}"></span>`}<span><h2>${C.name}</h2><p>${w ? w.n + '. ' : ''}${C.line}</p></span></div>` +
    (S.got || got ? `<p class="gc-ok">${kit.ic('tick')}${on ? 'On your gun. Tap it again to take it off.' : 'Yours. Tap it to put it on.'}</p>` : `<div class="gc-l ${L.length > 1 ? 'two' : ''}">${L.map(t => `<div class="${t.have >= t.need ? 'did' : ''}"><span>${t.say}</span><em>${many(t.have)}/${many(t.need)}</em>${bar(t.have, t.need)}</div>`).join('')}</div>`);
}
function tile(id) {
  const C = CAMO[id], S = camoState(gun, id), got = camoGot(gun, id), on = camoWorn(gun) === id, t = S.list[S.list.length > 1 ? S.list.findIndex(q => q.have < q.need) : 0] || S.list[0], neu = fresh.includes(gun + ':' + id), full = S.list.filter(q => q.have >= q.need).length;
  const say = got ? '' : S.list.length > 1 ? [full, S.list.length] : [t.have, t.need];
  return `<button type="button" class="gc-t ${got ? 'got' : 'no'} ${on ? 'on' : ''} ${id === sel ? 'sel' : ''}" data-c="${id}" aria-pressed="${on}" aria-label="${C.name}. ${got ? (on ? 'On your gun' : 'Yours') : S.list.map(q => `${q.say}: ${q.have} of ${q.need}`).join('. ')}"><span class="gc-sw"><canvas width="${TW}" height="${TH}"></canvas>${C.who ? `<img src="${kit.face(C.who)}" alt="">` : ''}${got ? (on ? `<i class="ok">${kit.ic('tick')}</i>` : neu ? '<i class="new">NEW</i>' : '') : `<i class="lk">${kit.ic('lock')}</i>`}</span><b>${C.name}</b>${say ? `<span class="gc-p">${bar(...say)}<em>${many(say[0])}/${many(say[1])}</em></span>` : `<span class="gc-p on">${on ? 'WEARING IT' : 'YOURS'}</span>`}</button>`;
}
function draw() {
  root.innerHTML = `<div class="chips sl gc-guns" role="group" aria-label="Guns">${GUN_IDS.map(g => `<button type="button" class="cp ${g === gun ? 'on' : ''}" data-g="${g}" aria-pressed="${g === gun}">${GUN_SAY[g]}${fresh.some(x => x.startsWith(g + ':')) ? '<i class="dot"></i>' : ''}</button>`).join('')}</div>
    <div class="gc-in"><div class="gc-a"><div class="gc-st"><canvas aria-hidden="true"></canvas><div class="gc-nm"><b></b><span></span></div>${[['left', -1, 'The gun before'], ['right', 1, 'The next gun']].map(([i, n, t]) => `<button type="button" class="rb" data-n="${n}" aria-label="${t}">${kit.ic(i)}</button>`).join('')}</div><div class="pan gc-d" aria-live="polite"></div></div><div class="gc-g"></div></div>`;
  grid(); turn($('.gc-st', root));
}
function grid() {
  $('.gc-g', root).innerHTML = camosOf(gun).map(tile).join(''); $('.gc-d', root).innerHTML = info(); const n = gunCount(gun), all = camosOf(gun).length;
  $('.gc-nm b', root).textContent = GUN_SAY[gun]; $('.gc-nm span', root).textContent = `${n} of ${all} camos`; paint();
}
// (the camos' pictures, one a breath: some take a few hundredths of a second to draw)
let painting = 0;
async function paint() {
  const me = ++painting; for (const b of $$('.gc-t', root)) { const id = b.dataset.c, cv = $('canvas', b); let p = tiles.get(id);
    if (!p) { await new Promise(r => setTimeout(r, 16)); const big = me === painting && await camoPicture(id); if (me !== painting || !root) return; if (!big) continue; p = document.createElement('canvas'); p.width = TW; p.height = TH; const g = p.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(big, 0, 0, big.width * 0.92, big.width * 0.92 * TH / TW, 0, 0, TW, TH); tiles.set(id, p); }
    cv.getContext('2d').drawImage(p, 0, 0); }
}
function tap(ev) {
  const c = ev.target.closest('[data-c]'), g = ev.target.closest('[data-g]'), n = ev.target.closest('[data-n]');
  if (g || n) { const L = GUN_IDS, id = g ? g.dataset.g : L[(L.indexOf(gun) + +n.dataset.n + L.length) % L.length]; if (id === gun) return; looked(); gun = id; sel = firstCamo();
    $$('.gc-guns .cp', root).forEach(b => { const on = b.dataset.g === gun; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); if (on) b.scrollIntoView({ block: 'nearest', inline: 'center', behavior: calm ? 'auto' : 'smooth' }); }); grid(); if (T) T.gun(); return; }
  if (!c) return; const id = c.dataset.c, was = sel; sel = id; if (camoGot(gun, id)) { const off = camoWorn(gun) === id; if (!off || was === id) putOn(gun, off ? null : id); }
  grid(); const b = $(`[data-c="${id}"]`, root); if (b) b.focus({ preventScroll: true }); if (T) T.camo(calm ? 0 : 1);
}
// (seen: what was new on this gun isn't now)
const looked = () => { const mine = (x) => x.startsWith(gun + ':'); if (fresh.some(mine)) { seen(mine); fresh = fresh.filter(x => !mine(x)); const d = $(`[data-g="${gun}"] .dot`, root); if (d) d.remove(); } };
addEventListener('rs-rec', () => { if (root && root.isConnected) grid(); });      // (the server's sent back what you did on another phone)

// ---------------------------------------------------------------- open, and shut: nobody has to say it's been left
let raf = 0, gone = 0;
const here = () => !!root && root.isConnected && root.offsetWidth > 0;
function watch() { gone = 0; if (!raf) raf = requestAnimationFrame(tick); if (!T && !making) make(); }
function tick(t) { raf = 0; if (!root) return; if (!here()) { if (++gone > 10) { shut(); return; } } else { gone = 0; if (T) T.frame(t); } raf = requestAnimationFrame(tick); }
function shut() { looked(); if (T) { const t = T; T = null; t.off(); } root.remove(); root = null; painting++; tiles.clear(); camosTidy(); }
export const state = () => ({ open: !!root, gun, sel, live: !!(T && T.ok), tiles: tiles.size });      // (tests)

// ---------------------------------------------------------------- the gun, turning
const HOME = -Math.PI / 2 + 0.42; let yaw = HOME, vel = 0, drag = null, rest = 0;
function turn(st) {
  st.addEventListener('pointerdown', (e) => { if (e.target.closest('button')) return; drag = { x: e.clientX, y0: yaw, t: e.timeStamp, lx: e.clientX }; vel = 0; try { st.setPointerCapture(e.pointerId); } catch (er) {} });
  st.addEventListener('pointermove', (e) => { if (!drag) return; const dt = Math.max(1, e.timeStamp - drag.t) / 1000; yaw = drag.y0 + (e.clientX - drag.x) * 0.012; vel = 0.6 * vel + 0.4 * (e.clientX - drag.lx) * 0.012 / dt; drag.lx = e.clientX; drag.t = e.timeStamp; });
  const up = (e) => { if (drag && e.timeStamp - drag.t > 90) vel = 0; vel = Math.max(-8, Math.min(8, vel)); drag = null; rest = 1.6; }; st.addEventListener('pointerup', up); st.addEventListener('pointercancel', up);
}
async function make() {
  making = true;
  try {
    const [THREE, { RoomEnvironment }, { newGun }, { gunReady }, { lendWeapons }] = await Promise.all([import('three'), import('three/addons/environments/RoomEnvironment.js'), import('./sndkit.js'), import('./gunsahead.js'), import('./weapons/mat.js')]);
    if (here()) T = stage(THREE, RoomEnvironment, newGun, gunReady, lendWeapons);
  } catch (e) { console.warn('camos: no 3D', e); } making = false; if (T) T.gun();
}
function stage(THREE, RoomEnvironment, newGun, gunReady, lendWeapons) {
  const cv = $('.gc-st canvas', root).cloneNode(); $('.gc-st canvas', root).replaceWith(cv); const R = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true, powerPreference: 'high-performance' });
  R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 1.12; R.setClearColor(0, 0);
  const pm = new THREE.PMREMGenerator(R), env = pm.fromScene(new RoomEnvironment(), 0.04); pm.dispose();
  const sc = new THREE.Scene(), cam = new THREE.PerspectiveCamera(24, 1, 0.05, 20), stand = new THREE.Group(), lamp = (c, i, x, y, z) => { const l = new THREE.DirectionalLight(c, i); l.position.set(x, y, z); sc.add(l); };
  lamp(0xfff1dc, 2.6, -1.4, 2.4, 2.6); lamp(0xdfe8ff, 1, 2.6, 0.3, 1.6); lamp(0xffd08a, 1.5, 1.4, 1.8, -2.6); sc.add(new THREE.HemisphereLight(0xe8eef6, 0x2c2a52, 0.7), stand);
  // (this renderer's own handlers for things thrown away, found from a triangle of its own: js/weapons/mat.js lendWeapons)
  const tx = new THREE.DataTexture(new Uint8Array(4), 1, 1), pg = new THREE.BufferGeometry(), pm0 = new THREE.MeshBasicMaterial({ map: tx }); tx.needsUpdate = true; pg.setAttribute('position', new THREE.Float32BufferAttribute(9, 3)); const pr = new THREE.Mesh(pg, pm0); pr.frustumCulled = false; sc.add(pr); R.render(sc, cam); sc.remove(pr);
  const own = (o) => ((o._listeners || {}).dispose || [])[0], [onG, onM, onT] = [own(pg), own(pm0), own(tx)], geos = new Set(); pg.dispose(); pm0.dispose(); tx.dispose();
  const back = lendWeapons(env.texture, 1); let g = null, size = null, w = 0, h = 0, last = 0, pop = 0, turnN = 0; yaw = HOME; rest = 1.2;
  const lost = (e) => { e.preventDefault(); if (T === me) { T = null; me.off(); } }; cv.addEventListener('webglcontextlost', lost);
  const fit = () => { if (!size) return; const a = w / h, th = Math.tan(cam.fov * Math.PI / 360), L = size.z * 0.5, d = Math.max(L * 1.26 / (th * a), size.y * 0.5 * 1.25 / th) + L * 0.42; cam.position.set(0, d * 0.13, d); cam.lookAt(0, -size.y * 0.04, 0); };
  const me = { ok: false,
    async gun() { const id = gun, n = ++turnN; await gunReady(id); if (T !== me || n !== turnN) return; const o = newGun(id); o.userData.lodLock = 0; const b = new THREE.Box3().setFromObject(o), c = b.getCenter(new THREE.Vector3()); size = b.getSize(new THREE.Vector3()); o.position.sub(c); o.traverse(m => { if (m.geometry) geos.add(m.geometry); });
      const first = sel; await camoAhead(first); if (T !== me || n !== turnN) return; stand.clear(); stand.add(o); g = o; wearCamo(g, sel); if (sel !== first) me.camo(); yaw = HOME; vel = 0; rest = 1.2; pop = calm ? 0 : 1; w = 0; me.ok = true; },
    async camo(p = 0) { const o = g, id = sel; await camoAhead(id); if (T !== me || g !== o || !g || sel !== id) return; wearCamo(g, id); pop = p * 0.5; },
    frame(t) { const dt = Math.min(0.05, (t - last) / 1000 || 0); last = t; if (!g) return; const W = cv.clientWidth, H = cv.clientHeight; if (!W || !H) return;
      if (W !== w || H !== h) { w = W; h = H; R.setPixelRatio(Math.min(2, (window.devicePixelRatio || 1) * Math.max(1, kit.z || 1))); R.setSize(W, H, false); cam.aspect = W / H; fit(); cam.updateProjectionMatrix(); }
      if (!drag) { if (Math.abs(vel) > 0.05) { yaw += vel * dt; vel *= Math.exp(-dt * 2.6); } else if ((rest -= dt) < 0 && !calm) yaw += dt * 0.55; }
      pop = Math.max(0, pop - dt * 3.2); const s = 1 - 0.14 * pop * pop; stand.rotation.y = yaw; stand.scale.setScalar(s); R.render(sc, cam); },
    off() { turnN++; back(onM, onT); for (const q of geos) if (onG) q.removeEventListener('dispose', onG); stand.clear(); g = null; cv.removeEventListener('webglcontextlost', lost); env.dispose(); R.dispose(); R.forceContextLoss(); },
    info: () => ({ draws: R.info.render.calls, tris: R.info.render.triangles, tex: R.info.memory.textures, programs: R.info.programs.length }) };
  return me;
}
export const look = () => (T ? T.info() : null);      // (tests)
