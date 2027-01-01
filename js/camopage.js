// THE GUN LOCKER: the locker's CAMOS button (js/lobbyui.js fetches this file while you're on the title, and asks for ahead()).
// THE GUN IS THE MAIN THING (the owner, 2026-12-29: "gun as the main thing with all of the stats below it, at the bottom should be a single line with no scrolling for the gun types and then camos can be a
// button in the bottom right"): it turns in front of you, wearing what you've put on it (a finger turns it, two zoom into it, an arrow is the next one). Under it what it is and its numbers, as the shop at
// the start of a Search & Destroy round lays a gun out (js/gunsheet.js: the same five bars). Then ONE line of the six kinds of gun, all of them there at every size: a tap is that kind, another tap the next
// one of it (a pip each). CAMOS, bottom right, opens its eight over the bottom part (js/progress.js LADDER: the six mates' ones, GOLD and DARK MATTER) with the gun still up: tap one to see it on the
// gun, how it's earned and how far along you are; one you've earned goes straight on, and comes off with another tap. DONE, or BACK, shuts them.
//   ahead(), near(n), files()   its looks and numbers, the pictures it opens on, and what your other guns are wearing: got before it's opened (js/lobbyui.js fetchPages), so it's all there as it opens. letGo(): a game's starting
//   show(box, kit)   the page is drawn into `box`; asked again (the lobby redraws its pages) it's the same page, moved in
//   shoot(id)        every gun in this camo (plain: in none), drawn live, a canvas each: tools/weapons/camopics.mjs photographs them for js/camopics.js, and tests/pagepics.test.mjs compares
// The 3D is drawn with the lobby's people's renderer, lent while the page is up (kit.stage: js/lobby3d.js lend) and given back as
// it was found when it's left (it looks for itself) or it's wanted (gone, below): a second graphics context stopped the page for as long
// as the chip took to finish the people. One of its own only if there's none to be had. Every camo's picture that isn't on one of
// your guns goes with it. The gun has its picture up till it's made (js/camopics.js, made beforehand). Looks: css/trophies.css. Tests: tests/trophies.test.mjs (PART=locker), tests/garage3d.test.mjs (PART=gun)
import { GUN_IDS, GUN_SAY, camosOf, camoState, camoGot, camoWorn, gunCount, putOn, news, seen, sync } from './progress.js';
import { CAMO, camoAhead, camoKey, camoPicture, camosTidy, wearCamo } from './camos.js';
import { cssIn, pageCss } from './trophypage.js';
import * as PIC from './camopics.js';
import { turner } from './turner.js';

const calm = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches, $ = (q, e) => e.querySelector(q), $$ = (q, e) => [...e.querySelectorAll(q)];
const TW = 236, TH = 128, tiles = new Map(), live0 = () => !!window.__camoLive;      // (a tile's own small picture of each camo: the big ones are half a MB apiece, so they aren't kept)
const breath = (ms = 0) => new Promise(r => setTimeout(r, ms)), frame = () => new Promise(r => requestAnimationFrame(() => r()));
// THE KINDS, in the order they go along the line, and the guns in each (js/sndkit.js has them as types; the test holds every gun to one of them)
export const TYPES = [['PISTOL', ['ketchup', 'mustard']], ['SMG', ['brown', 'cheese']], ['SHOTGUN', ['beans']], ['RIFLE', ['monstor', 'baguette']], ['SNIPER', ['sausage', 'xbow']], ['HEAVY', ['gravy', 'flamer', 'scotch', 'rpg']]];
const LINE = TYPES.flatMap(t => t[1]), typeOf = (g) => TYPES.find(t => t[1].includes(g)), at = {};      // (at: the one of each kind you had up last)
let root = null, kit = null, open = false, gun = '', sel = '', T = null, making = null, fresh = [], sheets = null;

// (__camoLive: nothing made beforehand, for tools/weapons/camopics.mjs and the tests)
let getting = null; const numbersIn = () => getting || (getting = Promise.all([import('./sndkit.js'), import('./gunsheet.js')]).then(([{ GUN }, { gunSheet }]) => { sheets = Object.fromEntries(GUN_IDS.map(g => [g, { bars: gunSheet(GUN[g]), line: GUN[g].line || '' }])); }).catch(() => { getting = null; }));
const worn = (g) => camoWorn(g) || '', sheet = (id) => id || 'plain';
export async function ahead() { gun = root ? gun : firstGun(news()); await Promise.all([pageCss(), numbersIn()]); }
export const near = () => { if (!root) gun = firstGun(news()); return PIC.near([sheet(root ? sel : worn(gun))]); };      // (what it opens on, unpacked)
export const letGo = () => PIC.letGo(), files = () => ['patterns', 'plain', ...new Set(GUN_IDS.map(worn).filter(Boolean))].map(id => () => PIC.load(id));
export async function show(box, k) {
  kit = k; if (!cssIn() || !sheets) { await Promise.all([pageCss(), numbersIn()]); if (!box.isConnected) return; }
  if (!root) { root = document.createElement('div'); root.className = 'gc'; root.addEventListener('click', tap); root.addEventListener('gcback', () => camos(false)); fresh = news(); gun = firstGun(fresh); sel = worn(gun); open = false; sync(); root.classList.toggle('wd', k.wide); box.append(root); draw(); }
  root.classList.toggle('wd', k.wide); if (root.parentNode !== box) box.append(root); mount(); watch();
}
// (the one you've something new on, else the one you use, else the pistol everyone has)
function firstGun(fresh) { const n = fresh.find(x => x.includes(':')); if (n && GUN_IDS.includes(n.split(':')[0])) return n.split(':')[0]; let s = ''; try { s = localStorage.getItem('rs_sd_gun') || ''; } catch (e) {} return GUN_IDS.includes(s) ? s : GUN_IDS[0]; }
// (the camos opened: what's new on this gun is the one that's up, or what it's wearing)
const firstCamo = () => { const n = fresh.find(x => x.startsWith(gun + ':')), id = n && n.split(':')[1]; return (CAMO[id] && id) || worn(gun); };

// ---------------------------------------------------------------- the page
const bar = (h, n) => `<i class="pb"><u style="width:${Math.round(100 * h / n)}%"></u></i>`, many = (n) => n.toLocaleString('en-GB'), STAT = ['DAMAGE', 'FIRE RATE', 'RANGE', 'MOBILITY', 'MAGAZINE'];
const heads = (id) => { const C = CAMO[id], w = C.who && kit.people[C.who]; return `${w ? `<img src="${kit.face(C.who)}" alt="" decoding="sync">` : `<span class="gc-ml ${id}"></span>`}<span><h2>${C.name}</h2><p>${w ? w.n + '. ' : ''}${C.line}</p></span>`; };
function info() {
  if (!sel) return '<p class="gc-ok">Nothing on it. Tap one to see it on the gun.</p>';
  const S = camoState(gun, sel), got = camoGot(gun, sel), on = camoWorn(gun) === sel, L = S.list;
  return `<div class="gc-hd">${heads(sel)}</div>` +
    (S.got || got ? `<p class="gc-ok">${kit.ic('tick')}${on ? 'On your gun. Tap it again to take it off.' : 'Yours. Tap it to put it on.'}</p>` : `<div class="gc-l ${L.length > 1 ? 'pr' : ''}">${L.map(t => `<div class="${t.have >= t.need ? 'did' : ''}"><span>${t.say}</span><em>${many(t.have)}/${many(t.need)}</em>${bar(t.have, t.need)}</div>`).join('')}</div>`);
}
const far = (S) => { const full = S.list.filter(q => q.have >= q.need).length, t = S.list[0]; return S.list.length > 1 ? [full, S.list.length] : [t.have, t.need]; };
const isNew = (g, id) => fresh.some(x => (id ? x === g + ':' + id : x.startsWith(g + ':')));
function tile(id) {
  const C = CAMO[id], S = camoState(gun, id), got = camoGot(gun, id), on = camoWorn(gun) === id, say = got ? '' : far(S);
  return `<button type="button" class="gc-t ${got ? 'got' : 'no'} ${on ? 'on' : ''} ${id === sel ? 'sel' : ''}" data-c="${id}" aria-pressed="${on}" aria-label="${C.name}. ${got ? (on ? 'On your gun' : 'Yours') : S.list.map(q => `${q.say}: ${q.have} of ${q.need}`).join('. ')}"><span class="gc-sw"><canvas width="${TW}" height="${TH}" data-k="${id}"></canvas>${C.who ? `<img src="${kit.face(C.who)}" alt="" decoding="sync">` : ''}${got ? (on ? `<i class="ok">${kit.ic('tick')}</i>` : isNew(gun, id) ? '<i class="new">NEW</i>' : '') : `<i class="lk">${kit.ic('lock')}</i>`}${say ? bar(...say) : ''}</span><b>${C.name}</b></button>`;
}
function draw() {
  root.innerHTML = `<div class="gc-st"><div class="gc-cv" aria-hidden="true"></div>${[['left', -1, 'The gun before'], ['right', 1, 'The next gun']].map(([i, n, t]) => `<button type="button" class="rb" data-n="${n}" aria-label="${t}">${kit.ic(i)}</button>`).join('')}</div>
    <div class="gc-w"><div><h2></h2><p></p></div><div class="gc-nu">${STAT.map(n => `<span>${n}</span><s><u></u></s><em></em>`).join('')}</div></div>
    <div class="gc-ty" role="group" aria-label="Kinds of gun">${TYPES.map(([n, L]) => `<button type="button" data-y="${n}"><canvas width="204" height="132"></canvas><b>${n}</b><span>${L.length > 1 ? L.map(() => '<i></i>').join('') : ''}</span></button>`).join('')}</div>
    <div class="gc-ft"><div class="gc-ow"></div><button type="button" class="go" data-v="camos"><span>CAMOS<small></small></span></button></div>
    <div class="gc-pn" role="region" aria-label="Camos"><div class="gc-ph"><h2>CAMOS</h2><span></span><button type="button" class="cp on" data-v="done">DONE</button></div><div class="gc-d" aria-live="polite"></div><div class="gc-g"></div></div>`;
  fill(); mount(); turn($('.gc-st', root)); still(1);
}
// everything that goes by which gun's up, and what's on it
function fill() {
  const S = sheets && sheets[gun], n = gunCount(gun), all = camosOf(gun).length, w = worn(gun), on = typeOf(gun), neu = fresh.filter(x => x.startsWith(gun + ':')).length, name = GUN_SAY[gun]; at[on[0]] = gun; root.classList.toggle('open', open);
  $('.gc-w h2', root).textContent = name; $('.gc-w h2', root).classList.toggle('lg', name.length > 12); $('.gc-w p', root).textContent = S ? S.line : ''; if (S) { const U = $$('.gc-nu u', root), E = $$('.gc-nu em', root); S.bars.forEach((b, i) => { U[i].style.transform = `scaleX(${b.v.toFixed(3)})`; E[i].textContent = b.t; }); }
  for (const b of $$('[data-y]', root)) { const [k, L] = TYPES.find(t => t[0] === b.dataset.y), me = k === on[0]; b.classList.toggle('on', me); b.setAttribute('aria-pressed', me); b.setAttribute('aria-label', `${k}. ${L.map(g => GUN_SAY[g]).join(', ')}`); $$('span i', b).forEach((e, i) => { e.className = (L[i] === (me ? gun : at[k] || L[0]) ? 'on' : '') + (isNew(L[i]) ? ' fr' : ''); }); b.classList.toggle('fr', L.some(g => isNew(g))); }
  $('.gc-ow', root).innerHTML = w ? `<span class="gc-sw"><canvas width="${TW}" height="${TH}" data-k="${w}"></canvas></span><span><b>${CAMO[w].name}</b><small>On it now</small></span>` : '<span><b>NO CAMO ON</b><small>As it came</small></span>';
  $('[data-v="camos"] small', root).textContent = `${n} of ${all}`; $('[data-v="camos"]', root).classList.toggle('fr', neu > 0); $('.gc-ph span', root).textContent = `${n} of ${all}`; if (open) { $('.gc-g', root).innerHTML = camosOf(gun).map(tile).join(''); $('.gc-d', root).innerHTML = info(); } else $('.gc-g', root).innerHTML = ''; paint(); kinds();
}
// (the little pictures of the guns along the line: each kind's own, as it came. The file's got before the page is, bar on a bad line)
let kindsN = 0; function kinds() { kindsN = 0; for (const b of $$('[data-y]', root)) { const k = b.dataset.y, g = at[k] || TYPES.find(t => t[0] === k)[1][0], c = $('canvas', b); if (c.dataset.g === g) { kindsN++; continue; } const q = c.getContext('2d'); q.clearRect(0, 0, c.width, c.height); if (PIC.gunPic(q, 'plain', g, c.width, c.height)) { c.dataset.g = g; kindsN++; } } if (kindsN < TYPES.length) PIC.load('plain').then(ok => { if (ok && root && kindsN < TYPES.length) kinds(); }); }
// (the camos' pictures: all at once from the file; any that isn't in it, one a breath: some take a few hundredths of a second to draw)
let painting = 0, patsN = 0;
async function paint() {
  const me = ++painting, todo = []; for (const cv of $$('canvas[data-k]', root)) { const id = cv.dataset.k, on = gun, k = camoKey(id, on); if (live0() || !PIC.patPic(cv.getContext('2d'), k, cv.width, cv.height)) todo.push([cv, id, on, k]); }
  patsN = $$('canvas[data-k]', root).length - todo.length; for (const [cv, id, on, k] of todo) { let p = tiles.get(k);
    if (!p) { await breath(16); const big = me === painting && await camoPicture(id, on); if (me !== painting || !root) return; if (!big) continue; p = document.createElement('canvas'); p.width = TW; p.height = TH; const g = p.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(big, 0, 0, big.width * 0.92, big.width * 0.92 * TH / TW, 0, 0, TW, TH); tiles.set(k, p); }
    cv.getContext('2d').drawImage(p, 0, 0, cv.width, cv.height); }
}
function tap(ev) {
  const v = ev.target.closest('[data-v]'), y = ev.target.closest('[data-y]'), n = ev.target.closest('[data-n]'), c = ev.target.closest('[data-c]'); if (v) return camos(v.dataset.v === 'camos');
  if (y) { const [k, L] = TYPES.find(t => t[0] === y.dataset.y); return pick(L.includes(gun) ? L[(L.indexOf(gun) + 1) % L.length] : at[k] || L[0]); } if (n) return pick(LINE[(LINE.indexOf(gun) + +n.dataset.n + LINE.length) % LINE.length]);
  if (!c) return; const id = c.dataset.c, was = sel; sel = id; if (camoGot(gun, id)) { const off = camoWorn(gun) === id; if (!off || was === id) { putOn(gun, off ? null : id); if (off) sel = ''; } }
  fill(); const b = $(`[data-c="${id}"]`, root); if (b) b.focus({ preventScroll: true }); if ($('.gc-still', root)) still(1); if (T) T.camo(calm ? 0 : 1);
}
// another gun: whole, and in what it's wearing (with the camos open, what's new on it first)
function pick(id) { if (id === gun) return; looked(); gun = id; sel = open ? firstCamo() : worn(gun); fill(); still(1); if (T) T.gun(); }
// the camos, over the bottom part, and shut again: one you were only looking at comes off
function camos(on) { if (!root || open === on) return; if (!on) looked(); open = on; const was = sel; sel = on ? firstCamo() : worn(gun); fill(); if (sel !== was) { if ($('.gc-still', root)) still(1); if (T) T.camo(calm ? 0 : 1); } else if ($('.gc-still', root)) still(1); const b = $(on ? '[data-v="done"]' : '[data-v="camos"]', root); if (b) b.focus({ preventScroll: true }); }
// (seen: what was new on this gun isn't, once you've had its camos open)
const looked = () => { if (!open) return; const mine = (x) => x.startsWith(gun + ':'); if (fresh.some(mine)) { seen(mine); fresh = fresh.filter(x => !mine(x)); } };
addEventListener('rs-rec', () => { if (root && root.isConnected) { if (!open && sel !== worn(gun)) { sel = worn(gun); if (T) T.camo(); } fill(); } });      // (the server's sent back what you did on another phone)
const DPR = () => Math.min(2, (window.devicePixelRatio || 1) * Math.max(1, kit.z || 1)), dots = (W, H) => { const k = DPR(); return [Math.floor(W * k), Math.floor(H * k)]; };
// this gun in this camo, still, where the 3D one's about to be and as big as it'll be (its camera's sums, below): till that's made, or if it never is
function still(on) {
  const st = $('.gc-st', root); if (!st) return; let c = $('.gc-still', st); if (!on) { if (c) c.remove(); return; } const id = sheet(sel), box = $('.gc-cv', st), W = box.clientWidth, H = box.clientHeight, z = PIC.sizeOf(gun), half = PIC.halfOf(id, gun); if (!z || !half || !W || live0() || !PIC.here(id)) { if (c) c.remove(); if (z && half && W && !live0() && !(T && T.ok)) PIC.load(id).then(ok => { if (ok && root && sheet(sel) === id && !(T && T.ok)) still(1); }); return; }
  if (!c) { c = document.createElement('canvas'); c.className = 'gc-still'; box.before(c); } const [w, h] = PIC.CELL, k = (H / 2 / (far3(z, W / H) * TAN)) * half * 2 / w; c.width = Math.round(w * k * DPR()); c.height = Math.round(h * k * DPR()); c.style.cssText = `left:${W / 2 - w * k / 2}px;top:${H / 2 - h * k / 2 - z[1] * 0.04 * (H / 2 / (far3(z, W / H) * TAN))}px;width:${w * k}px;height:${h * k}px`; PIC.gunPic(c.getContext('2d'), id, gun, c.width, c.height);
}
// how far back the camera stands from a gun this big (x, y, z, m) in a window this shape (across / down)
const FOV = 24, TAN = Math.tan(FOV * Math.PI / 360), far3 = (z, a) => { const L = z[2] * 0.5; return Math.max(L / (TAN * a), z[1] * 0.5 * 1.3 / TAN) + L * 0.42; };      // (as it turns its near end comes to 93% of the way across, no further)
// ---------------------------------------------------------------- open, and shut: nobody has to say it's been left
let raf = 0, gone = 0, tries = 0, again = 0;
const here = () => !!root && root.isConnected && root.offsetWidth > 0;
function watch() { gone = tries = 0; if (!raf) raf = requestAnimationFrame(tick); if (!T && !making && performance.now() >= again) make(); }
// (the gun that turns is on the canvas itself, in this page's window on it)
function mount() { const b = T && $('.gc-cv', root); if (b && T.cv.parentNode !== b) b.append(T.cv); }
function tick(t) { raf = 0; if (!root) return; if (!here()) { if (++gone > 10) { shut(); return; } } else { gone = 0; if (T) T.frame(t); else if (!T && !making && tries < 4 && performance.now() > again) make(); } raf = requestAnimationFrame(tick); }
function shut() { looked(); open = false; if (T) { const t = T; T = null; t.off(); } letTurn(); root.remove(); root = null; painting++; patsN = kindsN = 0; tiles.clear(); camosTidy(); }
export const state = () => ({ open: !!root, camos: open, gun, sel, live: !!(T && T.ok), tiles: tiles.size + patsN, kinds: kindsN, still: !!(root && $('.gc-still', root)), turn: Z ? { yaw: Z.yaw, pitch: Z.pitch, k: Z.k, x: Z.x, y: Z.y, home: HOME, still: Z.still } : null });      // (tests)

// ---------------------------------------------------------------- the gun, turning
const HOME = -Math.PI / 2 + 0.42; let Z = null;
// (a finger turns and tilts it, two zoom into it, a double tap puts it back: js/turner.js, as the cars' garage)
const turn = (st) => { if (Z) Z.off(); Z = turner(st, { box: $('.gc-cv', st), yaw: HOME, pitch: 0, lo: -0.75, hi: 1.0, far: 0.75, near: 5, turn: 0.012, tilt: 0.009 }); }, letTurn = () => { if (Z) Z.off(); Z = null; };
function make() {
  tries++; making = (async () => {
    // (a bit at a time, a frame between: the page opens at once and never stops for long)
    const [THREE, RL, { settled }] = await Promise.all([import('three'), import('./roomlight.js'), import('./drawturns.js')]); await frame();
    const [{ newGun }, { gunReady }, { lendWeapons, holdCamos }] = await Promise.all([import('./sndkit.js'), import('./gunsahead.js'), import('./weapons/mat.js')]); await frame(); if (!here()) return;
    // (wanted back: the people are on show again, a game's starting, or the phone took the graphics away and there'll be another in a moment)
    let t = null; const taken = () => { again = performance.now() + 900; if (T === t) T = null; if (t) t.off(); }, L = (kit.stage && await kit.stage(taken)) || await ours(THREE, RL, settled, taken); if (!L) return; if (!here() || L.over) { L.back(); return; }
    const env = await RL.roomLight(L.r, () => !here() || L.over, RL.studio()); if (!env) { L.back(); return; } if (!here() || L.over) { env.dispose(); L.back(); return; }
    t = stage(THREE, RL, L, env, settled, newGun, gunReady, lendWeapons, holdCamos); T = t; mount(); T.gun();
  })().catch((e) => console.warn('camos: no 3D', e)).then(() => { making = null; again = Math.max(again, performance.now() + 900); });
}
// a renderer of the page's own, the lobby not having one: nothing else left for the chip to do first
async function ours(THREE, { roomLight, onLoan }, settled, taken) {
  const busy = globalThis.RS && globalThis.RS.renderer; await breath(400); if (busy) await settled(busy, 8000); if (!here()) return null;      // (the lobby's going away, maybe, and this page with it)
  const cv = document.createElement('canvas'); cv.setAttribute('aria-hidden', 'true'); const R = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true, powerPreference: 'high-performance' });
  R.toneMapping = THREE.ACESFilmicToneMapping; R.setClearColor(0, 0); R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFShadowMap; await frame(); const end = () => { R.dispose(); R.forceContextLoss(); }, env = await roomLight(R, () => !here()); if (!env) { end(); return null; }
  const lost = (e) => { e.preventDefault(); taken(); }; cv.addEventListener('webglcontextlost', lost); return onLoan(R, env.texture, () => { cv.removeEventListener('webglcontextlost', lost); env.dispose(); end(); });
}
function stage(THREE, { shadersIn }, L, env, settled, newGun, gunReady, lendWeapons, HOLD) {
  const R = L.r, cv = L.cv, LIGHT = 1.12;
  const sc = new THREE.Scene(), cam = new THREE.PerspectiveCamera(FOV, 1, 0.05, 20), stand = new THREE.Group(), lamp = (c, i, x, y, z) => { const l = new THREE.DirectionalLight(c, i); l.position.set(x, y, z); sc.add(l); return l; };
  // (the key casts, so the slide shades the grip, the sight the top, and a scope the barrel under it)
  const key = lamp(0xfff8ee, 1.5, -1.7, 3.1, 2.3), kc = key.shadow.camera; key.castShadow = true; key.shadow.mapSize.set(1024, 1024); key.shadow.radius = 2.4; key.shadow.intensity = 0.92;
  const casts = (o) => { o.updateMatrixWorld(true); o.traverse(m => { const q = m.isMesh && [].concat(m.material)[0]; if (q && !q.transparent) m.castShadow = m.receiveShadow = true; }); }, wide = (v) => { close(v.length()); const R0 = v.length() / 2 + 0.02, d = key.position.length(); Object.assign(kc, { left: -R0, right: R0, top: R0, bottom: -R0, near: Math.max(0.1, d - R0), far: d + R0 }); kc.updateProjectionMatrix(); key.shadow.bias = -0.0008; key.shadow.normalBias = R0 * 0.006; };
  lamp(0x9db4ff, 0.7, 2.6, 0.3, 1.6); lamp(0xffb45a, 11, 2.0, 1.3, -2.2); lamp(0x6a9cff, 7, -2.3, 0.9, -1.9); sc.add(new THREE.HemisphereLight(0xe8eef6, 0x2c2a52, 0.35), stand);
  // (two lamps close by, so there's a bright patch that slides along the slide as it turns: what's far off lights a flat side all over alike)
  const near = [[0xfffaf2, 1.5, -0.34, 0.40, 0.62], [0xffd09a, 0.8, 0.52, 0.22, 0.50]].map(([c, i, ...at]) => { const l = new THREE.PointLight(c, 1, 0, 2); l.userData = { i, at }; sc.add(l); return l; }), close = (n) => { for (const l of near) { const [x, y, z] = l.userData.at; l.position.set(x * n, y * n, z * n); l.intensity = l.userData.i * n * n; } };
  // what it stands over: a soft shadow with a warm glow round it, as wide as the gun looks from here
  const pool = new THREE.Mesh(new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, toneMapped: false, vertexShader: 'varying vec2 vP; void main() { vP = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, fragmentShader: 'varying vec2 vP; void main() { float d = length(vP), g = smoothstep(1.0, 0.1, d), s = smoothstep(0.8, 0.0, d) * 0.9; gl_FragColor = vec4(vec3(0.42, 0.27, 0.09) * g * g * (1.0 - s) + vec3(0.01, 0.012, 0.05) * s, s); }' })); pool.visible = false; pool.renderOrder = -1; sc.add(pool);
  const back = lendWeapons(env.texture, 0.62), geos = new Set(), keep = (o) => o.traverse(m => { if (m.geometry) geos.add(m.geometry); }); let g = null, size = null, w = 0, h = 0, dpr = 0, grow = null, last = 0, pop = 0, turnN = 0, built = false, off = false, hold = false;
  const fit = () => { if (!size) return; const d = far3([size.x, size.y, size.z], w / h); cam.position.set(0, d * 0.13, d); cam.lookAt(0, -size.y * 0.04, 0); pool.position.y = -size.y * 0.5 - size.z * 0.07; };
  const live = (n) => T === me && n === turnN && !!root, V = new THREE.Vector3();
  // (each gun's drawn once into a single dot, its shapes and its camo sent, and the chip left to finish: taking a picture off it
  // before it has stops the page, a second of it the first time)
  const ready = async (c) => { if (!built) { built = true; await shadersIn(R, sc, c, () => T !== me); } if (T !== me) return; L.draw(sc, c, 64, 64, LIGHT, true); await settled(R, 8000); };
  // one gun for its picture: from the side and a little above, turned a touch, and just big enough to fill it, whatever hangs off it included
  let flat = null; const snap = async (o, pw, ph, n) => {
    const W = pw, H = ph; flat = flat || new THREE.OrthographicCamera(-1, 1, 1, -1, 0.01, 20); await L.room(pw, ph); if (!L.fits(pw, ph)) return null;
    stand.rotation.set(0, -Math.PI / 2 + 0.36, 0); stand.scale.setScalar(1); stand.updateMatrixWorld(true); flat.position.set(0, 0.6, 4); flat.lookAt(0, 0, 0); flat.updateMatrixWorld(true); let x0 = 9, x1 = -9, y0 = 9, y1 = -9;
    o.traverse(m => { if (!m.isMesh || !m.visible) return; if (!m.geometry.boundingBox) m.geometry.computeBoundingBox(); const q = m.geometry.boundingBox; for (let i = 0; i < 8; i++) { V.set(i & 1 ? q.max.x : q.min.x, i & 2 ? q.max.y : q.min.y, i & 4 ? q.max.z : q.min.z).applyMatrix4(m.matrixWorld).applyMatrix4(flat.matrixWorldInverse); x0 = Math.min(x0, V.x); x1 = Math.max(x1, V.x); y0 = Math.min(y0, V.y); y1 = Math.max(y1, V.y); } });
    const half = Math.max((x1 - x0) / 2 / (W / H), (y1 - y0) / 2) * 1.04, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2; flat.left = cx - half * W / H; flat.right = cx + half * W / H; flat.top = cy + half; flat.bottom = cy - half; flat.updateProjectionMatrix(); await ready(flat);
    L.draw(sc, flat, pw, ph, LIGHT); const im = await L.pixels(pw, ph).catch(() => null); if (!live(n)) return null; const p = document.createElement('canvas'); p.width = pw; p.height = ph; const q = p.getContext('2d'); if (im) q.putImageData(im, 0, 0); else { L.draw(sc, flat, pw, ph, LIGHT); q.drawImage(cv, 0, 0, pw, ph, 0, 0, pw, ph); } p.half = half * W / H; return p;
  };
  const me = { ok: false, cv,
    rest() { turnN++; hold = false; stand.clear(); if (g) wearCamo(g, null); g = null; },
    // (the tool's, and the tests': every gun in this camo, one after another, each let go of as its picture's taken; then the page's own gun again)
    async shoot(id) { HOLD(4); pool.visible = false; try {
      me.rest(); const n = turnN, out = []; cv.style.visibility = 'hidden'; for (const q of GUN_IDS) { await gunReady(q); if (id !== 'plain') await camoAhead(id, q); if (!live(n)) return null; const o = newGun(q); o.userData.lodLock = 0; if (id !== 'plain') wearCamo(o, id); await o.userData.dressed; if (!live(n)) { wearCamo(o, null); return null; } keep(o); casts(o); wide(new THREE.Box3().setFromObject(o).getSize(new THREE.Vector3())); stand.add(o); const p = await snap(o, ...PIC.CELL, n); stand.remove(o); wearCamo(o, null); if (id === 'cheese') camosTidy(); if (!p) return null; out.push(p); }
      cv.style.visibility = ''; camosTidy([camoKey(id)]); me.gun(); return out; } finally { HOLD(); } },
    // (behind its picture nothing's drawn till it's ready, then the whole of it once, out of sight, and the chip left to finish: shown any sooner, the page stops for all that's still being drawn)
    async gun() { if (Z) Z.home(true); const id = gun, n = ++turnN; hold = !!$('.gc-still', root); if (hold) cv.style.visibility = 'hidden'; await gunReady(id); if (!live(n)) return; const o = newGun(id); o.userData.lodLock = 0; const b = new THREE.Box3().setFromObject(o), c = b.getCenter(new THREE.Vector3()); size = b.getSize(new THREE.Vector3()); o.position.sub(c); keep(o); casts(o); wide(size);
      const first = sel; if (first) await camoAhead(first, id); if (!live(n)) return; if (g) wearCamo(g, null); stand.clear(); stand.add(o); g = o; if (sel === first) wearCamo(g, sel || null); await ready(cam); if (hold && live(n) && cv.parentNode) { await L.room(...dots(cv.parentNode.clientWidth, cv.parentNode.clientHeight)); if (live(n)) { me.frame(performance.now(), true); await settled(R, 8000); } } if (!live(n)) return; hold = false; if (sel !== first) me.camo(); if (Z) Z.home(true); pop = calm || $('.gc-still', root) ? 0 : 1; w = 0; me.ok = true; me.fresh = true; },
    async camo(p = 0) { const o = g, id = sel; if (id) await camoAhead(id, gun); if (T !== me || g !== o || !g || sel !== id) return; wearCamo(g, id || null); camosTidy(id ? [camoKey(id, gun)] : []); pop = p * 0.5; },
    frame(t, now) { const gone = Math.max(0, (t - last) / 1000 || 0), dt = Math.min(0.05, gone), b = cv.parentNode; last = t; if (!g || !b || grow || (hold && !now)) return; const W = b.clientWidth, H = b.clientHeight, [pw, ph] = dots(W, H); if (!pw || !ph) return;
      if (!L.fits(pw, ph)) { grow = L.room(pw, ph).then(() => { grow = null; w = 0; }); return; }
      if (W !== w || H !== h || dpr !== DPR()) { w = W; h = H; dpr = DPR(); cv.style.cssText = `position:absolute;left:0;top:0;pointer-events:none;width:${cv.width / dpr}px;height:${cv.height / dpr}px`; cam.aspect = W / H; fit(); cam.updateProjectionMatrix(); }
      if (Z) { Z.step(gone); if (!calm && !Z.held && !Z.vel && Z.idle > 1.6 && Z.k < 1.03) Z.yaw += dt * 0.55; Z.view(cam, W, H); stand.rotation.set(Z.pitch, Z.yaw, 0); const z = Z.k > 1.03; if (z !== me.zm) { me.zm = z; b.parentNode.classList.toggle('zm', z); } }
      pop = Math.max(0, pop - dt * 3.2); const s = 1 - 0.14 * pop * pop; stand.scale.setScalar(s); { const a = stand.rotation.y, c = Math.abs(Math.cos(a)), n = Math.abs(Math.sin(a)); pool.visible = !(Z && Z.k > 1.03); pool.scale.set((size.x * c + size.z * n) * 0.62, 1, Math.max(0.09, (size.x * n + size.z * c) * 0.62)); } L.draw(sc, cam, pw, ph, LIGHT); if (me.fresh) { me.fresh = false; cv.style.visibility = ''; still(0); } },
    // (everything of ours off the renderer, and off nobody else's, and it goes back)
    off() { if (off) return; off = true; turnN++; key.dispose(); pool.geometry.dispose(); pool.material.dispose(); env.dispose(); back(L.letGo.mat, L.letGo.tex); if (g) { if (g.userData.addon) geos.add(g.userData.addon.geometry); stand.clear(); wearCamo(g, null); } for (const q of geos) if (q.hasEventListener('dispose', L.letGo.geo)) L.letGo.geo({ target: q }); stand.clear(); g = null; L.back(); },
    info: L.info };
  return me;
}
export const look = () => (T ? T.info() : null), shoot = (id) => (T ? T.shoot(id) : null);      // (tests; the tool)
