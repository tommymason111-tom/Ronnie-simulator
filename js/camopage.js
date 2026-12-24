// THE GUN CAMOS PAGE: the locker's GUN CAMOS button (js/lobbyui.js fetches this file when it's pressed, and not before).
// ALL THE GUNS (it opens on this): one camo on all thirteen, each with its numbers, as the shop at the start of a Search &
// Destroy round lays a gun out (js/gunsheet.js: the same five bars). An arrow, a swipe or one of the little pictures changes the
// camo; a tap on a gun is ONE GUN: it turns in front of you (a finger turns it); under it, its eight camos (js/progress.js
// LADDER): the six mates' ones, GOLD and DARK MATTER. Tap one to see it on the gun, how it's earned and how far along you
// are; one you've earned goes straight on, and comes off with another tap. ALL GUNS (or BACK) goes back to the lot.
//   show(box, kit)   the page is drawn into `box`; asked again (the lobby redraws its pages) it's the same page, moved in
// The 3D is a little renderer of its own: made when the page opens, gone when it's left (it looks for itself), along with
// every camo's picture that isn't on one of your guns. The guns on the first view are drawn with it once each, one a frame, and
// kept as pictures: nothing's drawn after that till the camo's changed. Looks: css/trophies.css. Tests: tests/trophies.test.mjs
import { GUN_IDS, GUN_SAY, camosOf, camoState, camoGot, camoWorn, gunCount, putOn, news, seen, sync } from './progress.js';
import { CAMO, CAMOS, camoAhead, camoKey, camoPicture, camosTidy, wearCamo } from './camos.js';
import { pageCss } from './trophypage.js';

const calm = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches, $ = (q, e) => e.querySelector(q), $$ = (q, e) => [...e.querySelectorAll(q)];
const TW = 236, TH = 128, tiles = new Map(), ALL = CAMOS.map(c => c.id);      // (a tile's own small picture of each camo: the big ones are half a MB apiece, so they aren't kept)
const breath = (ms = 0) => new Promise(r => setTimeout(r, ms)), frame = () => new Promise(r => requestAnimationFrame(() => r()));
let root = null, kit = null, view = 'all', gun = '', sel = '', T = null, making = null, fresh = [], sheets = null;

export async function show(box, k) {
  kit = k; await pageCss(); if (!box.isConnected) return;
  if (!root) { root = document.createElement('div'); root.className = 'gc'; root.addEventListener('click', tap); root.addEventListener('gcback', () => all()); root.addEventListener('scroll', (e) => { if (view === 'all' && e.target.classList.contains('gc-in')) was = e.target.scrollTop; }, true); fresh = news(); gun = firstGun(); sel = firstCamo(); view = 'all'; was = 0; sync(); draw(); }
  root.classList.toggle('wd', k.wide); box.append(root); const c = $('.gc-guns .on', root); if (c) c.scrollIntoView({ block: 'nearest', inline: 'center' }); if (view === 'all') { $('.gc-in', root).scrollTop = was; strip(); } watch();
}
// (the one you've something new on, else the one you use, else the pistol everyone has)
function firstGun() { const n = fresh.find(x => x.includes(':')); if (n && GUN_IDS.includes(n.split(':')[0])) return n.split(':')[0]; let s = ''; try { s = localStorage.getItem('rs_sd_gun') || ''; } catch (e) {} return GUN_IDS.includes(s) ? s : GUN_IDS[0]; }
// (the camo it opens on: what's new on that gun, else the one it's wearing, else the next one to get)
const firstCamo = () => { const n = fresh.find(x => x.startsWith(gun + ':')); return (n && CAMO[n.split(':')[1]] && n.split(':')[1]) || oneCamo(); }, oneCamo = () => camoWorn(gun) || camosOf(gun).find(id => !camoGot(gun, id)) || camosOf(gun)[0];

// ---------------------------------------------------------------- the page
const bar = (h, n) => `<i class="pb"><u style="width:${Math.round(100 * h / n)}%"></u></i>`, many = (n) => n.toLocaleString('en-GB'), has = (g, id) => camosOf(g).includes(id);
const heads = (id) => { const C = CAMO[id], w = C.who && kit.people[C.who]; return `${w ? `<img src="${kit.face(C.who)}" alt="">` : `<span class="gc-ml ${id}"></span>`}<span><h2>${C.name}</h2><p>${w ? w.n + '. ' : ''}${C.line}</p></span>`; };
function info() {
  if (!has(gun, sel)) return `<div class="gc-hd">${heads(sel)}</div><p class="gc-ok">Not one of this gun's. It's on the ${GUN_IDS.filter(g => has(g, sel)).slice(0, 2).map(g => GUN_SAY[g]).join(' and the ')}.</p>`;
  const S = camoState(gun, sel), got = camoGot(gun, sel), on = camoWorn(gun) === sel, L = S.list;
  return `<div class="gc-hd">${heads(sel)}</div>` +
    (S.got || got ? `<p class="gc-ok">${kit.ic('tick')}${on ? 'On your gun. Tap it again to take it off.' : 'Yours. Tap it to put it on.'}</p>` : `<div class="gc-l ${L.length > 1 ? 'two' : ''}">${L.map(t => `<div class="${t.have >= t.need ? 'did' : ''}"><span>${t.say}</span><em>${many(t.have)}/${many(t.need)}</em>${bar(t.have, t.need)}</div>`).join('')}</div>`);
}
const far = (S) => { const full = S.list.filter(q => q.have >= q.need).length, t = S.list[0]; return S.list.length > 1 ? [full, S.list.length] : [t.have, t.need]; };
function tile(id) {
  const C = CAMO[id], S = camoState(gun, id), got = camoGot(gun, id), on = camoWorn(gun) === id, neu = fresh.includes(gun + ':' + id), say = got ? '' : far(S);
  return `<button type="button" class="gc-t ${got ? 'got' : 'no'} ${on ? 'on' : ''} ${id === sel ? 'sel' : ''}" data-c="${id}" aria-pressed="${on}" aria-label="${C.name}. ${got ? (on ? 'On your gun' : 'Yours') : S.list.map(q => `${q.say}: ${q.have} of ${q.need}`).join('. ')}"><span class="gc-sw"><canvas width="${TW}" height="${TH}"></canvas>${C.who ? `<img src="${kit.face(C.who)}" alt="">` : ''}${got ? (on ? `<i class="ok">${kit.ic('tick')}</i>` : neu ? '<i class="new">NEW</i>' : '') : `<i class="lk">${kit.ic('lock')}</i>`}</span><b>${C.name}</b>${say ? `<span class="gc-p">${bar(...say)}<em>${many(say[0])}/${many(say[1])}</em></span>` : `<span class="gc-p on">${on ? 'WEARING IT' : 'YOURS'}</span>`}</button>`;
}
function draw() {
  root.classList.toggle('all', view === 'all'); if (view === 'all') return drawAll(); painting++;
  root.innerHTML = `<div class="chips sl gc-guns" role="group" aria-label="Guns"><button type="button" class="cp" data-v="all">${kit.ic('left')}ALL GUNS</button>${GUN_IDS.map(g => `<button type="button" class="cp ${g === gun ? 'on' : ''}" data-g="${g}" aria-pressed="${g === gun}">${GUN_SAY[g]}${fresh.some(x => x.startsWith(g + ':')) ? '<i class="dot"></i>' : ''}</button>`).join('')}</div>
    <div class="gc-in"><div class="gc-a"><div class="gc-st"><canvas aria-hidden="true"></canvas><div class="gc-nm"><b></b><span></span></div>${[['left', -1, 'The gun before'], ['right', 1, 'The next gun']].map(([i, n, t]) => `<button type="button" class="rb" data-n="${n}" aria-label="${t}">${kit.ic(i)}</button>`).join('')}</div><div class="pan gc-d" aria-live="polite"></div></div><div class="gc-g"></div></div>`;
  if (T) $('.gc-st canvas', root).replaceWith(T.cv); grid(); turn($('.gc-st', root));
}
function grid() {
  $('.gc-g', root).innerHTML = camosOf(gun).map(tile).join(''); $('.gc-d', root).innerHTML = info(); const n = gunCount(gun), all = camosOf(gun).length;
  $('.gc-nm b', root).textContent = GUN_SAY[gun]; $('.gc-nm span', root).textContent = `${n} of ${all} camos`; paint();
}
// (the camos' pictures, one a breath: some take a few hundredths of a second to draw)
let painting = 0;
async function paint() {
  const me = ++painting; for (const b of $$('.gc-t, .gc-s', root)) { const id = b.dataset.c || b.dataset.a, cv = $('canvas', b), on = b.dataset.a ? GUN_IDS[0] : gun, k = camoKey(id, on); let p = tiles.get(k);
    if (!p) { await breath(16); const big = me === painting && await camoPicture(id, on); if (me !== painting || !root) return; if (!big) continue; p = document.createElement('canvas'); p.width = TW; p.height = TH; const g = p.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(big, 0, 0, big.width * 0.92, big.width * 0.92 * TH / TW, 0, 0, TW, TH); tiles.set(k, p); }
    cv.getContext('2d').drawImage(p, 0, 0, cv.width, cv.height); }
}
function tap(ev) {
  if (ev.target.closest('[data-v]')) return all(); const a = ev.target.closest('[data-a]'), m = ev.target.closest('[data-m]'), o = ev.target.closest('[data-o]');
  if (m) return pick(ALL[(ALL.indexOf(sel) + +m.dataset.m + ALL.length) % ALL.length], +m.dataset.m); if (a) return pick(a.dataset.a, 0); if (o) { if (swiped) return; gun = o.dataset.o; return one(); }
  const c = ev.target.closest('[data-c]'), g = ev.target.closest('[data-g]'), n = ev.target.closest('[data-n]');
  if (g || n) { const L = GUN_IDS, id = g ? g.dataset.g : L[(L.indexOf(gun) + +n.dataset.n + L.length) % L.length]; if (id === gun) return; looked(); gun = id; sel = oneCamo();
    $$('.gc-guns [data-g]', root).forEach(b => { const on = b.dataset.g === gun; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); if (on) b.scrollIntoView({ block: 'nearest', inline: 'center', behavior: calm ? 'auto' : 'smooth' }); }); grid(); if (T) T.gun(); return; }
  if (!c) return; const id = c.dataset.c, was = sel; sel = id; if (camoGot(gun, id)) { const off = camoWorn(gun) === id; if (!off || was === id) putOn(gun, off ? null : id); }
  grid(); const b = $(`[data-c="${id}"]`, root); if (b) b.focus({ preventScroll: true }); if (T) T.camo(calm ? 0 : 1);
}
// (seen: what was new on this gun isn't now)
const looked = () => { if (view === 'all') return; const mine = (x) => x.startsWith(gun + ':'); if (fresh.some(mine)) { seen(mine); fresh = fresh.filter(x => !mine(x)); const d = $(`[data-g="${gun}"] .dot`, root); if (d) d.remove(); } };
addEventListener('rs-rec', () => { if (root && root.isConnected) { if (view === 'all') marks(); else grid(); } });      // (the server's sent back what you did on another phone)

// ---------------------------------------------------------------- one camo on all the guns
let was = 0;      // (how far down the list you were)
function one() { view = 'one'; draw(); const c = $('.gc-guns .on', root); if (c) c.scrollIntoView({ block: 'nearest', inline: 'center' }); if (T) T.gun(); }
function all() { if (!root || view === 'all') return; looked(); if (T) T.rest(); view = 'all'; draw(); $('.gc-in', root).scrollTop = was; strip(); }
const mark = (g) => { if (!has(g, sel)) return ''; const got = camoGot(g, sel), on = camoWorn(g) === sel; return got ? (on ? `<i class="on">${kit.ic('tick')}ON IT</i>` : fresh.includes(g + ':' + sel) ? '<i class="new">NEW</i>' : '<i>YOURS</i>') : `<i class="lk">${kit.ic('lock')}${far(camoState(g, sel)).map(many).join('/')}</i>`; };
const STAT = ['DAMAGE', 'FIRE RATE', 'RANGE', 'MOBILITY', 'MAGAZINE'];
function drawAll() {
  root.innerHTML = `<div class="gc-top"><div class="pan gc-pk">${[['left', -1, 'The camo before'], ['right', 1, 'The next camo']].map(([i, n, t]) => `<button type="button" class="rb" data-m="${n}" aria-label="${t}">${kit.ic(i)}</button>`).join('<div class="gc-hd" aria-live="polite"></div>')}</div>
    <div class="sl gc-ss" role="group" aria-label="Camos">${ALL.map(id => `<button type="button" class="gc-s" data-a="${id}" aria-label="${CAMO[id].name}"><canvas width="104" height="80"></canvas></button>`).join('')}</div></div>
    <div class="gc-in"><div class="gc-al">${GUN_IDS.map(g => `<button type="button" class="gc-o" data-o="${g}"><span class="gc-oh"><b>${GUN_SAY[g]}</b><span></span></span><span class="gc-ob"><canvas></canvas><span class="gc-nu">${STAT.map(n => `<span>${n}</span><em></em><s><u></u></s>`).join('')}</span></span></button>`).join('')}</div></div>`;
  swipe($('.gc-in', root)); marks(); numbers(); paint(); if (T) T.lot();
}
function marks() {
  $('.gc-pk .gc-hd', root).innerHTML = heads(sel); for (const b of $$('.gc-s', root)) { const on = b.dataset.a === sel; b.classList.toggle('sel', on); b.setAttribute('aria-pressed', on); }
  for (const b of $$('.gc-o', root)) { const g = b.dataset.o, on = has(g, sel); $('.gc-oh > span', b).innerHTML = mark(g); b.classList.toggle('on', on && camoWorn(g) === sel); b.setAttribute('aria-label', `${GUN_SAY[g]} in ${CAMO[sel].name}. ${!on ? 'Not one of this gun\'s' : camoGot(g, sel) ? 'Yours' : 'Not got yet'}`); }
}
const strip = () => { const b = $('.gc-s.sel', root), s = b && b.parentNode; if (s) s.scrollLeft = b.offsetLeft - (s.clientWidth - b.offsetWidth) / 2; };
async function numbers() {
  if (!sheets) { const [{ GUN }, { gunSheet }] = await Promise.all([import('./sndkit.js'), import('./gunsheet.js')]).catch(() => [{}, {}]); if (!GUN) return; sheets = Object.fromEntries(GUN_IDS.map(g => [g, gunSheet(GUN[g])])); await frame(); }
  if (root && view === 'all') for (const b of $$('.gc-o', root)) { const U = $$('u', b), E = $$('.gc-nu em', b); sheets[b.dataset.o].forEach((s, i) => { U[i].style.transform = `scaleX(${s.v.toFixed(3)})`; E[i].textContent = s.t; }); }
}
function pick(id, way) {
  if (id === sel || !CAMO[id]) return; sel = id; marks(); if (T) T.lot(); strip(); const L = $('.gc-al', root); if (way && !calm && L.animate) L.animate([{ transform: `translateX(${way * 26}px)`, opacity: 0.35 }, { transform: 'none', opacity: 1 }], { duration: 200, easing: 'ease-out' });
}
let swiped = false;
function swipe(el) {
  let d = null; el.addEventListener('pointerdown', (e) => { swiped = false; d = { x: e.clientX, y: e.clientY }; });
  el.addEventListener('pointermove', (e) => { if (!d) return; const x = e.clientX - d.x, y = e.clientY - d.y; if (Math.abs(y) > 24 && Math.abs(y) > Math.abs(x)) { d = null; return; } if (Math.abs(x) < 56 || Math.abs(x) < 1.6 * Math.abs(y)) return; d = null; swiped = true; const way = x < 0 ? 1 : -1; pick(ALL[(ALL.indexOf(sel) + way + ALL.length) % ALL.length], way); });
  for (const n of ['pointerup', 'pointercancel']) el.addEventListener(n, () => { d = null; });
}

// ---------------------------------------------------------------- open, and shut: nobody has to say it's been left
let raf = 0, gone = 0;
const here = () => !!root && root.isConnected && root.offsetWidth > 0;
function watch() { gone = 0; if (!raf) raf = requestAnimationFrame(tick); if (!T && !making) make(); }
function tick(t) { raf = 0; if (!root) return; if (!here()) { if (++gone > 10) { shut(); return; } } else { gone = 0; if (T && view === 'one') T.frame(t); } raf = requestAnimationFrame(tick); }
function shut() { looked(); if (T) { const t = T; T = null; t.off(); } root.remove(); root = null; painting++; tiles.clear(); camosTidy(); }
export const state = () => ({ open: !!root, view, gun, sel, live: !!(T && T.ok), lot: T ? T.drawn : 0, tiles: tiles.size });      // (tests)

// ---------------------------------------------------------------- the gun, turning
const HOME = -Math.PI / 2 + 0.42; let yaw = HOME, vel = 0, drag = null, rest = 0;
function turn(st) {
  st.addEventListener('pointerdown', (e) => { if (e.target.closest('button')) return; drag = { x: e.clientX, y0: yaw, t: e.timeStamp, lx: e.clientX }; vel = 0; try { st.setPointerCapture(e.pointerId); } catch (er) {} });
  st.addEventListener('pointermove', (e) => { if (!drag) return; const dt = Math.max(1, e.timeStamp - drag.t) / 1000; yaw = drag.y0 + (e.clientX - drag.x) * 0.012; vel = 0.6 * vel + 0.4 * (e.clientX - drag.lx) * 0.012 / dt; drag.lx = e.clientX; drag.t = e.timeStamp; });
  const up = (e) => { if (drag && e.timeStamp - drag.t > 90) vel = 0; vel = Math.max(-8, Math.min(8, vel)); drag = null; rest = 1.6; }; st.addEventListener('pointerup', up); st.addEventListener('pointercancel', up);
}
function make() {
  making = (async () => {
    // (a bit at a time, a frame between: the page opens at once and never stops for long)
    const [THREE, { RoomEnvironment }] = await Promise.all([import('three'), import('three/addons/environments/RoomEnvironment.js')]); await frame();
    const [{ newGun }, { gunReady }, { lendWeapons }] = await Promise.all([import('./sndkit.js'), import('./gunsahead.js'), import('./weapons/mat.js')]); await frame(); if (!here()) return;
    const t = await stage(THREE, RoomEnvironment, newGun, gunReady, lendWeapons); if (!t) return; if (!here()) { t.off(); return; }
    T = t; if (view === 'all') T.lot(); else { $('.gc-st canvas', root).replaceWith(T.cv); T.gun(); }
  })().catch((e) => console.warn('camos: no 3D', e)).then(() => { making = null; });
}
async function stage(THREE, RoomEnvironment, newGun, gunReady, lendWeapons) {
  const cv = document.createElement('canvas'); cv.setAttribute('aria-hidden', 'true'); const R = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true, powerPreference: 'high-performance' });
  R.toneMappingExposure = 1.12; R.setClearColor(0, 0); R.setSize(8, 8, false); await frame();
  // (shaders are built off to the side where the browser can, and waited for a frame at a time: nothing's drawn with one till it's
  // there. Not three.js's own compileAsync, which throws where nobody can catch it if the page is left meanwhile)
  const gl = R.getContext(), settle = async () => { const f = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); if (!f) return; gl.flush(); for (let i = 0; i < 240 && here() && gl.getSyncParameter(f, gl.SYNC_STATUS) !== gl.SIGNALED; i++) await frame(); gl.deleteSync(f); };      // (the chip's done all it's been asked)
  const build = async (s, c) => { R.compile(s, c); for (let i = 0; i < 240 && here() && R.info.programs.some(q => !q.isReady()); i++) await frame(); for (const q of [...R.info.programs]) { if (!here()) return; q.getUniforms(); await frame(); } };      // (one at a time: where it can't be built off to the side, asking for its inputs is what waits for it)
  const room = new RoomEnvironment(), rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType }), wall = new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshBasicMaterial({ side: THREE.BackSide })); room.add(wall); R.toneMapping = THREE.NoToneMapping; R.setRenderTarget(rt); const c0 = build(room, new THREE.PerspectiveCamera()); R.setRenderTarget(null); await c0; room.remove(wall);
  const pm = new THREE.PMREMGenerator(R), env = pm.fromScene(room, 0.04); R.toneMapping = THREE.ACESFilmicToneMapping; pm.dispose(); rt.dispose(); wall.geometry.dispose(); wall.material.dispose(); room.dispose(); await frame();
  const sc = new THREE.Scene(), cam = new THREE.PerspectiveCamera(24, 1, 0.05, 20), flat = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.01, 20), stand = new THREE.Group(), lamp = (c, i, x, y, z) => { const l = new THREE.DirectionalLight(c, i); l.position.set(x, y, z); sc.add(l); };
  lamp(0xfff1dc, 2.6, -1.4, 2.4, 2.6); lamp(0xdfe8ff, 1, 2.6, 0.3, 1.6); lamp(0xffd08a, 1.5, 1.4, 1.8, -2.6); sc.add(new THREE.HemisphereLight(0xe8eef6, 0x2c2a52, 0.7), stand);
  // (this renderer's own handlers for things thrown away, found from a triangle of its own: js/weapons/mat.js lendWeapons)
  const tx = new THREE.DataTexture(new Uint8Array(4), 1, 1), pg = new THREE.BufferGeometry(), pm0 = new THREE.MeshBasicMaterial({ map: tx }); tx.needsUpdate = true; pg.setAttribute('position', new THREE.Float32BufferAttribute(9, 3)); const pr = new THREE.Mesh(pg, pm0); pr.frustumCulled = false; sc.add(pr); R.render(sc, cam); sc.remove(pr);
  const own = (o) => ((o._listeners || {}).dispose || [])[0], [onG, onM, onT] = [own(pg), own(pm0), own(tx)], geos = new Set(), keep = (o) => o.traverse(m => { if (m.geometry) geos.add(m.geometry); }); pg.dispose(); pm0.dispose(); tx.dispose();
  const back = lendWeapons(env.texture, 1); let g = null, size = null, w = 0, h = 0, last = 0, pop = 0, turnN = 0, built = false; yaw = HOME; rest = 1.2;
  const lost = (e) => { e.preventDefault(); if (T === me) { T = null; me.off(); } }; cv.addEventListener('webglcontextlost', lost);
  const fit = () => { if (!size) return; const a = w / h, th = Math.tan(cam.fov * Math.PI / 360), L = size.z * 0.5, d = Math.max(L * 1.26 / (th * a), size.y * 0.5 * 1.25 / th) + L * 0.42; cam.position.set(0, d * 0.13, d); cam.lookAt(0, -size.y * 0.04, 0); };
  const live = (n) => T === me && n === turnN && !!root, V = new THREE.Vector3(), DPR = () => Math.min(2, (window.devicePixelRatio || 1) * Math.max(1, kit.z || 1));
  // (drawn with once, tiny, and the chip left to finish: taking a picture off it before it has stops the page, a second of it here)
  const ready = async (c) => { if (built) return; built = true; await build(sc, c); if (T !== me) return; R.render(sc, c); await settle(); };
  // one gun for its card: from the side and a little above, turned a touch, and just big enough to fill it, whatever hangs off it included
  const snap = (o, b) => {
    const p = $('canvas', b), W = p.clientWidth, H = p.clientHeight; if (!W || !H) return false; const k = DPR(); if (w !== W || h !== H || R.getPixelRatio() !== k) { w = W; h = H; R.setPixelRatio(k); R.setSize(W, H, false); }
    stand.rotation.y = -Math.PI / 2 + 0.36; stand.scale.setScalar(1); stand.updateMatrixWorld(true); flat.position.set(0, 0.6, 4); flat.lookAt(0, 0, 0); flat.updateMatrixWorld(true); let x0 = 9, x1 = -9, y0 = 9, y1 = -9;
    o.traverse(m => { if (!m.isMesh || !m.visible) return; if (!m.geometry.boundingBox) m.geometry.computeBoundingBox(); const q = m.geometry.boundingBox; for (let i = 0; i < 8; i++) { V.set(i & 1 ? q.max.x : q.min.x, i & 2 ? q.max.y : q.min.y, i & 4 ? q.max.z : q.min.z).applyMatrix4(m.matrixWorld).applyMatrix4(flat.matrixWorldInverse); x0 = Math.min(x0, V.x); x1 = Math.max(x1, V.x); y0 = Math.min(y0, V.y); y1 = Math.max(y1, V.y); } });
    const half = Math.max((x1 - x0) / 2 / (W / H), (y1 - y0) / 2) * 1.04, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2; flat.left = cx - half * W / H; flat.right = cx + half * W / H; flat.top = cy + half; flat.bottom = cy - half; flat.updateProjectionMatrix();
    R.render(sc, flat); if (p.width !== cv.width || p.height !== cv.height) { p.width = cv.width; p.height = cv.height; } const q = p.getContext('2d'); q.clearRect(0, 0, p.width, p.height); q.drawImage(cv, 0, 0); b.classList.add('in'); return true;
  };
  const me = { ok: false, cv, drawn: 0,
    rest() { turnN++; stand.clear(); if (g) wearCamo(g, null); g = null; },
    // all of them in this camo, one a frame, the ones you're looking at first; each is let go of as its picture's taken
    async lot() {
      const n = ++turnN, id = sel; me.drawn = 0; stand.clear(); g = null; const box = $('.gc-in', root).getBoundingClientRect(), L = $$('.gc-o', root), seenNow = (b) => { const r = b.getBoundingClientRect(); return r.bottom > box.top && r.top < box.bottom; };
      for (const b of [...L.filter(seenNow), ...L.filter(b => !seenNow(b))]) { const q = b.dataset.o; await gunReady(q); await camoAhead(id, q); await frame(); if (!live(n)) return; const o = newGun(q); o.userData.lodLock = 0; wearCamo(o, id); await o.userData.dressed; if (!live(n)) { wearCamo(o, null); return; } keep(o);
        stand.add(o); await ready(flat); if (live(n) && snap(o, b)) me.drawn++; stand.remove(o); wearCamo(o, null); if (id === 'cheese') camosTidy(); if (!live(n)) return; me.ok = true; }
      camosTidy([camoKey(id)]); },
    async gun() { const id = gun, n = ++turnN; await gunReady(id); if (!live(n)) return; const o = newGun(id); o.userData.lodLock = 0; const b = new THREE.Box3().setFromObject(o), c = b.getCenter(new THREE.Vector3()); size = b.getSize(new THREE.Vector3()); o.position.sub(c); keep(o);
      const first = sel; await camoAhead(first, id); if (!live(n)) return; if (g) wearCamo(g, null); stand.clear(); stand.add(o); g = o; wearCamo(g, sel); await ready(cam); if (!live(n)) return; if (sel !== first) me.camo(); yaw = HOME; vel = 0; rest = 1.2; pop = calm ? 0 : 1; w = 0; me.ok = true; },
    async camo(p = 0) { const o = g, id = sel; await camoAhead(id, gun); if (T !== me || g !== o || !g || sel !== id) return; wearCamo(g, id); camosTidy([camoKey(id, gun)]); pop = p * 0.5; },
    frame(t) { const dt = Math.min(0.05, (t - last) / 1000 || 0); last = t; if (!g) return; const W = cv.clientWidth, H = cv.clientHeight; if (!W || !H) return;
      if (W !== w || H !== h) { w = W; h = H; R.setPixelRatio(DPR()); R.setSize(W, H, false); cam.aspect = W / H; fit(); cam.updateProjectionMatrix(); }
      if (!drag) { if (Math.abs(vel) > 0.05) { yaw += vel * dt; vel *= Math.exp(-dt * 2.6); } else if ((rest -= dt) < 0 && !calm) yaw += dt * 0.55; }
      pop = Math.max(0, pop - dt * 3.2); const s = 1 - 0.14 * pop * pop; stand.rotation.y = yaw; stand.scale.setScalar(s); R.render(sc, cam); },
    off() { turnN++; back(onM, onT); if (g) { if (g.userData.addon) geos.add(g.userData.addon.geometry); stand.clear(); wearCamo(g, null); } for (const q of geos) if (onG) q.removeEventListener('dispose', onG); stand.clear(); g = null; cv.removeEventListener('webglcontextlost', lost); env.dispose(); R.dispose(); R.forceContextLoss(); },
    info: () => ({ frame: R.info.render.frame, draws: R.info.render.calls, tris: R.info.render.triangles, tex: R.info.memory.textures, geos: R.info.memory.geometries, programs: R.info.programs.length }) };
  return me;
}
export const look = () => (T ? T.info() : null);      // (tests)
