// THE GUN CAMOS PAGE: the locker's GUN CAMOS button (js/lobbyui.js fetches this file while you're on the title, and asks for ahead()).
// ALL THE GUNS (it opens on this): one camo on all thirteen, each with its numbers, as the shop at the start of a Search &
// Destroy round lays a gun out (js/gunsheet.js: the same five bars). An arrow, a swipe or one of the little pictures changes the
// camo; a tap on a gun is ONE GUN: it turns in front of you (a finger turns it); under it, its eight camos (js/progress.js
// LADDER): the six mates' ones, GOLD and DARK MATTER. Tap one to see it on the gun, how it's earned and how far along you
// are; one you've earned goes straight on, and comes off with another tap. ALL GUNS (or BACK) goes back to the lot.
//   ahead(), near(n), files()   its looks and numbers, the pictures it opens on, and every other: got before it's opened (js/lobbyui.js fetchPages), so it's all there as it opens. letGo(): a game's starting
//   show(box, kit)   the page is drawn into `box`; asked again (the lobby redraws its pages) it's the same page, moved in
// The 3D is drawn with the lobby's people's renderer, lent while the page is up (kit.stage: js/lobby3d.js lend) and given back as
// it was found when it's left (it looks for itself) or it's wanted (gone, below): a second graphics context stopped the page for as long
// as the chip took to finish the people. One of its own only if there's none to be had. Every camo's picture that isn't on one of
// your guns goes with it. The guns on the first view are pictures made beforehand (js/camopics.js); one that hasn't got one, or
// is shown bigger than it, is drawn in a corner of that canvas, one a frame, and kept. The gun that turns has its picture up till it's made. Looks: css/trophies.css. Tests: tests/trophies.test.mjs
import { GUN_IDS, GUN_SAY, camosOf, camoState, camoGot, camoWorn, gunCount, putOn, news, seen, sync } from './progress.js';
import { CAMO, CAMOS, camoAhead, camoKey, camoPicture, camosTidy, wearCamo } from './camos.js';
import { cssIn, pageCss } from './trophypage.js';
import * as PIC from './camopics.js';

const calm = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches, $ = (q, e) => e.querySelector(q), $$ = (q, e) => [...e.querySelectorAll(q)];
const TW = 236, TH = 128, tiles = new Map(), live0 = () => !!window.__camoLive, ALL = CAMOS.map(c => c.id);      // (a tile's own small picture of each camo: the big ones are half a MB apiece, so they aren't kept)
const breath = (ms = 0) => new Promise(r => setTimeout(r, ms)), frame = () => new Promise(r => requestAnimationFrame(() => r()));
let root = null, kit = null, lotN = 0, view = 'all', gun = '', sel = '', T = null, making = null, fresh = [], sheets = null;

// (__camoLive: nothing made beforehand, for tools/weapons/camopics.mjs and the tests)
let getting = null; const numbersIn = () => getting || (getting = Promise.all([import('./sndkit.js'), import('./gunsheet.js')]).then(([{ GUN }, { gunSheet }]) => { sheets = Object.fromEntries(GUN_IDS.map(g => [g, gunSheet(GUN[g])])); }).catch(() => { getting = null; }));
export async function ahead() { gun = root ? gun : firstGun(news()); await Promise.all([pageCss(), numbersIn()]); }
export const near = (n) => { if (!root) gun = firstGun(news()); return PIC.near(root ? sel : firstCamo(news()), n); };      // (the camo it opens on, unpacked; n: 1, it alone; 3, and the ones an arrow away)
export const letGo = () => PIC.letGo(), files = () => PIC.order(root ? sel : firstCamo(news())).map(id => () => PIC.load(id));      // (files: what to fetch, the likeliest first)
export async function show(box, k) {
  kit = k; if (!cssIn()) { await pageCss(); if (!box.isConnected) return; }
  if (!root) { root = document.createElement('div'); root.className = 'gc'; root.addEventListener('click', tap); root.addEventListener('gcback', () => all()); root.addEventListener('scroll', (e) => { if (view === 'all' && e.target.classList.contains('gc-in')) was = e.target.scrollTop; }, true); fresh = news(); gun = firstGun(fresh); sel = firstCamo(fresh); view = 'all'; was = 0; sync(); root.classList.toggle('wd', k.wide); box.append(root); draw(); }
  root.classList.toggle('wd', k.wide); if (root.parentNode !== box) box.append(root); const c = $('.gc-guns .on', root); if (c) c.scrollIntoView({ block: 'nearest', inline: 'center' }); if (view === 'all') { $('.gc-in', root).scrollTop = was; strip(); } mount(); watch();
}
// (the one you've something new on, else the one you use, else the pistol everyone has)
function firstGun(fresh) { const n = fresh.find(x => x.includes(':')); if (n && GUN_IDS.includes(n.split(':')[0])) return n.split(':')[0]; let s = ''; try { s = localStorage.getItem('rs_sd_gun') || ''; } catch (e) {} return GUN_IDS.includes(s) ? s : GUN_IDS[0]; }
// (the camo it opens on: what's new on that gun, else the one it's wearing, else the next one to get)
const firstCamo = (fresh) => { const n = fresh.find(x => x.startsWith(gun + ':')); return (n && CAMO[n.split(':')[1]] && n.split(':')[1]) || oneCamo(); }, oneCamo = () => camoWorn(gun) || camosOf(gun).find(id => !camoGot(gun, id)) || camosOf(gun)[0];

// ---------------------------------------------------------------- the page
const bar = (h, n) => `<i class="pb"><u style="width:${Math.round(100 * h / n)}%"></u></i>`, many = (n) => n.toLocaleString('en-GB'), has = (g, id) => camosOf(g).includes(id);
const heads = (id) => { const C = CAMO[id], w = C.who && kit.people[C.who]; return `${w ? `<img src="${kit.face(C.who)}" alt="" decoding="sync">` : `<span class="gc-ml ${id}"></span>`}<span><h2>${C.name}</h2><p>${w ? w.n + '. ' : ''}${C.line}</p></span>`; };
function info() {
  if (!has(gun, sel)) return `<div class="gc-hd">${heads(sel)}</div><p class="gc-ok">Not one of this gun's. It's on the ${GUN_IDS.filter(g => has(g, sel)).slice(0, 2).map(g => GUN_SAY[g]).join(' and the ')}.</p>`;
  const S = camoState(gun, sel), got = camoGot(gun, sel), on = camoWorn(gun) === sel, L = S.list;
  return `<div class="gc-hd">${heads(sel)}</div>` +
    (S.got || got ? `<p class="gc-ok">${kit.ic('tick')}${on ? 'On your gun. Tap it again to take it off.' : 'Yours. Tap it to put it on.'}</p>` : `<div class="gc-l ${L.length > 1 ? 'two' : ''}">${L.map(t => `<div class="${t.have >= t.need ? 'did' : ''}"><span>${t.say}</span><em>${many(t.have)}/${many(t.need)}</em>${bar(t.have, t.need)}</div>`).join('')}</div>`);
}
const far = (S) => { const full = S.list.filter(q => q.have >= q.need).length, t = S.list[0]; return S.list.length > 1 ? [full, S.list.length] : [t.have, t.need]; };
function tile(id) {
  const C = CAMO[id], S = camoState(gun, id), got = camoGot(gun, id), on = camoWorn(gun) === id, neu = fresh.includes(gun + ':' + id), say = got ? '' : far(S);
  return `<button type="button" class="gc-t ${got ? 'got' : 'no'} ${on ? 'on' : ''} ${id === sel ? 'sel' : ''}" data-c="${id}" aria-pressed="${on}" aria-label="${C.name}. ${got ? (on ? 'On your gun' : 'Yours') : S.list.map(q => `${q.say}: ${q.have} of ${q.need}`).join('. ')}"><span class="gc-sw"><canvas width="${TW}" height="${TH}"></canvas>${C.who ? `<img src="${kit.face(C.who)}" alt="" decoding="sync">` : ''}${got ? (on ? `<i class="ok">${kit.ic('tick')}</i>` : neu ? '<i class="new">NEW</i>' : '') : `<i class="lk">${kit.ic('lock')}</i>`}</span><b>${C.name}</b>${say ? `<span class="gc-p">${bar(...say)}<em>${many(say[0])}/${many(say[1])}</em></span>` : `<span class="gc-p on">${on ? 'WEARING IT' : 'YOURS'}</span>`}</button>`;
}
function draw() {
  root.classList.toggle('all', view === 'all'); if (view === 'all') return drawAll(); painting++;
  root.innerHTML = `<div class="chips sl gc-guns" role="group" aria-label="Guns"><button type="button" class="cp" data-v="all">${kit.ic('left')}ALL GUNS</button>${GUN_IDS.map(g => `<button type="button" class="cp ${g === gun ? 'on' : ''}" data-g="${g}" aria-pressed="${g === gun}">${GUN_SAY[g]}${fresh.some(x => x.startsWith(g + ':')) ? '<i class="dot"></i>' : ''}</button>`).join('')}</div>
    <div class="gc-in"><div class="gc-a"><div class="gc-st"><div class="gc-cv" aria-hidden="true"></div><div class="gc-nm"><b></b><span></span></div>${[['left', -1, 'The gun before'], ['right', 1, 'The next gun']].map(([i, n, t]) => `<button type="button" class="rb" data-n="${n}" aria-label="${t}">${kit.ic(i)}</button>`).join('')}</div><div class="pan gc-d" aria-live="polite"></div></div><div class="gc-g"></div></div>`;
  mount(); grid(); turn($('.gc-st', root));
}
function grid() {
  $('.gc-g', root).innerHTML = camosOf(gun).map(tile).join(''); $('.gc-d', root).innerHTML = info(); const n = gunCount(gun), all = camosOf(gun).length;
  $('.gc-nm b', root).textContent = GUN_SAY[gun]; $('.gc-nm span', root).textContent = `${n} of ${all} camos`; paint();
}
// (the camos' pictures: all at once from the file; any that isn't in it, one a breath: some take a few hundredths of a second to draw)
let painting = 0, patsN = 0;
async function paint() {
  const me = ++painting, todo = []; for (const b of $$('.gc-t, .gc-s', root)) { const id = b.dataset.c || b.dataset.a, cv = $('canvas', b), on = b.dataset.a ? GUN_IDS[0] : gun, k = camoKey(id, on); if (live0() || !PIC.patPic(cv.getContext('2d'), k, cv.width, cv.height)) todo.push([cv, id, on, k]); }
  patsN = $$('.gc-t, .gc-s', root).length - todo.length; for (const [cv, id, on, k] of todo) { let p = tiles.get(k);
    if (!p) { await breath(16); const big = me === painting && await camoPicture(id, on); if (me !== painting || !root) return; if (!big) continue; p = document.createElement('canvas'); p.width = TW; p.height = TH; const g = p.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(big, 0, 0, big.width * 0.92, big.width * 0.92 * TH / TW, 0, 0, TW, TH); tiles.set(k, p); }
    cv.getContext('2d').drawImage(p, 0, 0, cv.width, cv.height); }
}
function tap(ev) {
  if (ev.target.closest('[data-v]')) return all(); const a = ev.target.closest('[data-a]'), m = ev.target.closest('[data-m]'), o = ev.target.closest('[data-o]');
  if (m) return pick(ALL[(ALL.indexOf(sel) + +m.dataset.m + ALL.length) % ALL.length], +m.dataset.m); if (a) return pick(a.dataset.a, 0); if (o) { if (swiped) return; gun = o.dataset.o; return one(); }
  const c = ev.target.closest('[data-c]'), g = ev.target.closest('[data-g]'), n = ev.target.closest('[data-n]');
  if (g || n) { const L = GUN_IDS, id = g ? g.dataset.g : L[(L.indexOf(gun) + +n.dataset.n + L.length) % L.length]; if (id === gun) return; looked(); gun = id; sel = oneCamo();
    $$('.gc-guns [data-g]', root).forEach(b => { const on = b.dataset.g === gun; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); if (on) b.scrollIntoView({ block: 'nearest', inline: 'center', behavior: calm ? 'auto' : 'smooth' }); }); grid(); still(1); if (T) T.gun(); return; }
  if (!c) return; const id = c.dataset.c, was = sel; sel = id; if (camoGot(gun, id)) { const off = camoWorn(gun) === id; if (!off || was === id) putOn(gun, off ? null : id); }
  grid(); const b = $(`[data-c="${id}"]`, root); if (b) b.focus({ preventScroll: true }); if ($('.gc-still', root)) still(1); if (T) T.camo(calm ? 0 : 1);
}
// (seen: what was new on this gun isn't now)
const looked = () => { if (view === 'all') return; const mine = (x) => x.startsWith(gun + ':'); if (fresh.some(mine)) { seen(mine); fresh = fresh.filter(x => !mine(x)); const d = $(`[data-g="${gun}"] .dot`, root); if (d) d.remove(); } };
addEventListener('rs-rec', () => { if (root && root.isConnected) { if (view === 'all') marks(); else grid(); } });      // (the server's sent back what you did on another phone)

// ---------------------------------------------------------------- one camo on all the guns
let was = 0;      // (how far down the list you were)
function one() { view = 'one'; draw(); still(1); const c = $('.gc-guns .on', root); if (c) c.scrollIntoView({ block: 'nearest', inline: 'center' }); if (T) T.gun(); }
function all() { if (!root || view === 'all') return; looked(); if (T) T.rest(); view = 'all'; draw(); $('.gc-in', root).scrollTop = was; strip(); }
const mark = (g) => { if (!has(g, sel)) return ''; const got = camoGot(g, sel), on = camoWorn(g) === sel; return got ? (on ? `<i class="on">${kit.ic('tick')}ON IT</i>` : fresh.includes(g + ':' + sel) ? '<i class="new">NEW</i>' : '<i>YOURS</i>') : `<i class="lk">${kit.ic('lock')}${far(camoState(g, sel)).map(many).join('/')}</i>`; };
const STAT = ['DAMAGE', 'FIRE RATE', 'RANGE', 'MOBILITY', 'MAGAZINE'];
function drawAll() {
  root.innerHTML = `<div class="gc-top"><div class="pan gc-pk">${[['left', -1, 'The camo before'], ['right', 1, 'The next camo']].map(([i, n, t]) => `<button type="button" class="rb" data-m="${n}" aria-label="${t}">${kit.ic(i)}</button>`).join('<div class="gc-hd" aria-live="polite"></div>')}</div>
    <div class="sl gc-ss" role="group" aria-label="Camos">${ALL.map(id => `<button type="button" class="gc-s" data-a="${id}" aria-label="${CAMO[id].name}"><canvas width="104" height="80"></canvas></button>`).join('')}</div></div>
    <div class="gc-in"><div class="gc-al">${GUN_IDS.map(g => `<button type="button" class="gc-o" data-o="${g}"><span class="gc-oh"><b>${GUN_SAY[g]}</b><span></span></span><span class="gc-ob"><canvas></canvas><span class="gc-nu">${STAT.map(n => `<span>${n}</span><em></em><s><u></u></s>`).join('')}</span></span></button>`).join('')}</div></div>`;
  swipe($('.gc-in', root)); marks(); numbers(); paint(); lot();
}
// THE CARDS' PICTURES, there and then from this camo's sheet: the ones you're looking at first, whatever's under them a frame later. True: all of them, and as big as they're shown.
// Not here yet (a bad line), or a bigger card than its picture: the 3D draws them, one a frame, over whatever's there
const DPR = () => Math.min(2, (window.devicePixelRatio || 1) * Math.max(1, kit.z || 1)), dots = (W, H) => { const k = DPR(); return [Math.floor(W * k), Math.floor(H * k)]; }, card = (b) => { const p = $('canvas', b); return dots(p.clientWidth, p.clientHeight); };
let filling = 0;
function lot() {
  const me = ++filling, id = sel, all = $$('.gc-o', root); lotN = 0; const [pw, ph] = card(all[0]), put = (b) => { const c = $('canvas', b); if (c.width !== pw || c.height !== ph) { c.width = pw; c.height = ph; } const g = c.getContext('2d'); g.clearRect(0, 0, pw, ph); if (!PIC.gunPic(g, id, b.dataset.o, pw, ph)) return false; b.classList.add('in', 'now'); lotN++; return true; };
  if (!pw || live0() || !PIC.here(id)) { if (!live0() && PIC.knows(id)) PIC.load(id).then(ok => { if (ok && me === filling && root && view === 'all' && sel === id && !lotN) lot(); }); if (T) T.lot(); return false; }
  const H = innerHeight, seen = all.filter(b => b.getBoundingClientRect().top < H), rest = all.filter(b => !seen.includes(b)), big = pw > PIC.CELL[0] * 1.02; for (const b of seen) put(b);
  frame().then(() => { if (me !== filling || !root || view !== 'all') return; for (const b of rest) put(b); if (big && T) T.lot(); PIC.near(id); }); return true;
}
// this gun in this camo, still, where the 3D one's about to be and as big as it'll be (its camera's sums, below): till that's made, or if it never is
function still(on) {
  const st = $('.gc-st', root); if (!st) return; let c = $('.gc-still', st); if (!on) { if (c) c.remove(); return; } const box = $('.gc-cv', st), W = box.clientWidth, H = box.clientHeight, z = PIC.sizeOf(gun), half = PIC.halfOf(sel, gun); if (!z || !half || !W || live0() || !PIC.here(sel)) { if (c) c.remove(); return; }
  if (!c) { c = document.createElement('canvas'); c.className = 'gc-still'; box.before(c); } const [w, h] = PIC.CELL, k = (H / 2 / (far3(z, W / H) * TAN)) * half * 2 / w; c.width = Math.round(w * k * DPR()); c.height = Math.round(h * k * DPR()); c.style.cssText = `left:${W / 2 - w * k / 2}px;top:${H / 2 - h * k / 2 - z[1] * 0.04 * (H / 2 / (far3(z, W / H) * TAN))}px;width:${w * k}px;height:${h * k}px`; PIC.gunPic(c.getContext('2d'), sel, gun, c.width, c.height);
}
// how far back the camera stands from a gun this big (x, y, z, m) in a window this shape (across / down)
const FOV = 24, TAN = Math.tan(FOV * Math.PI / 360), far3 = (z, a) => { const L = z[2] * 0.5; return Math.max(L * 1.26 / (TAN * a), z[1] * 0.5 * 1.25 / TAN) + L * 0.42; };
function marks() {
  $('.gc-pk .gc-hd', root).innerHTML = heads(sel); for (const b of $$('.gc-s', root)) { const on = b.dataset.a === sel; b.classList.toggle('sel', on); b.setAttribute('aria-pressed', on); }
  for (const b of $$('.gc-o', root)) { const g = b.dataset.o, on = has(g, sel); $('.gc-oh > span', b).innerHTML = mark(g); b.classList.toggle('on', on && camoWorn(g) === sel); b.setAttribute('aria-label', `${GUN_SAY[g]} in ${CAMO[sel].name}. ${!on ? 'Not one of this gun\'s' : camoGot(g, sel) ? 'Yours' : 'Not got yet'}`); }
}
const strip = () => { const b = $('.gc-s.sel', root), s = b && b.parentNode; if (s) s.scrollLeft = b.offsetLeft - (s.clientWidth - b.offsetWidth) / 2; };
async function numbers() {
  if (!sheets) { await numbersIn(); if (!sheets) return; await frame(); }
  if (root && view === 'all') for (const b of $$('.gc-o', root)) { const U = $$('u', b), E = $$('.gc-nu em', b); sheets[b.dataset.o].forEach((s, i) => { U[i].style.transform = `scaleX(${s.v.toFixed(3)})`; E[i].textContent = s.t; }); }
}
function pick(id, way) {
  if (id === sel || !CAMO[id]) return; sel = id; marks(); lot(); strip(); const L = $('.gc-al', root); if (way && !calm && L.animate) L.animate([{ transform: `translateX(${way * 26}px)`, opacity: 0.35 }, { transform: 'none', opacity: 1 }], { duration: 200, easing: 'ease-out' });
}
let swiped = false;
function swipe(el) {
  let d = null; el.addEventListener('pointerdown', (e) => { swiped = false; d = { x: e.clientX, y: e.clientY }; });
  el.addEventListener('pointermove', (e) => { if (!d) return; const x = e.clientX - d.x, y = e.clientY - d.y; if (Math.abs(y) > 24 && Math.abs(y) > Math.abs(x)) { d = null; return; } if (Math.abs(x) < 56 || Math.abs(x) < 1.6 * Math.abs(y)) return; d = null; swiped = true; const way = x < 0 ? 1 : -1; pick(ALL[(ALL.indexOf(sel) + way + ALL.length) % ALL.length], way); });
  for (const n of ['pointerup', 'pointercancel']) el.addEventListener(n, () => { d = null; });
}

// ---------------------------------------------------------------- open, and shut: nobody has to say it's been left
let raf = 0, gone = 0, tries = 0, again = 0;
const here = () => !!root && root.isConnected && root.offsetWidth > 0;
function watch() { gone = tries = 0; if (view === 'all' && lotN) again = Math.max(again, performance.now() + 600);      // (its guns are all there: the 3D's only for when one's tapped, and gets ready behind them)
  if (!raf) raf = requestAnimationFrame(tick); if (!T && !making && performance.now() >= again) make(); }
// (the gun that turns is on the canvas itself, in this page's window on it)
function mount() { const b = T && view === 'one' && $('.gc-cv', root); if (b && T.cv.parentNode !== b) b.append(T.cv); }
function tick(t) { raf = 0; if (!root) return; if (!here()) { if (++gone > 10) { shut(); return; } } else { gone = 0; if (T && view === 'one') T.frame(t); else if (!T && !making && tries < 4 && performance.now() > again) make(); } raf = requestAnimationFrame(tick); }
function shut() { filling++; lotN = 0; looked(); if (T) { const t = T; T = null; t.off(); } root.remove(); root = null; painting++; patsN = 0; tiles.clear(); camosTidy(); }
export const state = () => ({ open: !!root, view, gun, sel, live: !!(T && T.ok), lot: lotN, tiles: tiles.size + patsN, still: !!(root && $('.gc-still', root)), three: T ? T.drawn : 0 });      // (tests)

// ---------------------------------------------------------------- the gun, turning
const HOME = -Math.PI / 2 + 0.42; let yaw = HOME, vel = 0, drag = null, rest = 0;
function turn(st) {
  st.addEventListener('pointerdown', (e) => { if (e.target.closest('button')) return; drag = { x: e.clientX, y0: yaw, t: e.timeStamp, lx: e.clientX }; vel = 0; try { st.setPointerCapture(e.pointerId); } catch (er) {} });
  st.addEventListener('pointermove', (e) => { if (!drag) return; const dt = Math.max(1, e.timeStamp - drag.t) / 1000; yaw = drag.y0 + (e.clientX - drag.x) * 0.012; vel = 0.6 * vel + 0.4 * (e.clientX - drag.lx) * 0.012 / dt; drag.lx = e.clientX; drag.t = e.timeStamp; });
  const up = (e) => { if (drag && e.timeStamp - drag.t > 90) vel = 0; vel = Math.max(-8, Math.min(8, vel)); drag = null; rest = 1.6; }; st.addEventListener('pointerup', up); st.addEventListener('pointercancel', up);
}
function make() {
  tries++; making = (async () => {
    // (a bit at a time, a frame between: the page opens at once and never stops for long)
    const [THREE, RL, { settled }] = await Promise.all([import('three'), import('./roomlight.js'), import('./drawturns.js')]); await frame();
    const [{ newGun }, { gunReady }, { lendWeapons }] = await Promise.all([import('./sndkit.js'), import('./gunsahead.js'), import('./weapons/mat.js')]); await frame(); if (!here()) return;
    // (wanted back: the people are on show again, a game's starting, or the phone took the graphics away and there'll be another in a moment)
    let t = null; const taken = () => { again = performance.now() + 900; if (T === t) T = null; if (t) t.off(); }, L = (kit.stage && await kit.stage(taken)) || await ours(THREE, RL, settled, taken); if (!L) return; if (!here() || L.over) { L.back(); return; }
    t = stage(THREE, RL, L, settled, newGun, gunReady, lendWeapons); T = t; if (view === 'all') { if (!lotN || card($('.gc-o', root))[0] > PIC.CELL[0] * 1.02) T.lot(); else T.ok = true; } else { mount(); T.gun(); }
  })().catch((e) => console.warn('camos: no 3D', e)).then(() => { making = null; again = Math.max(again, performance.now() + 900); });
}
// a renderer of the page's own, the lobby not having one: nothing else left for the chip to do first
async function ours(THREE, { roomLight, onLoan }, settled, taken) {
  const busy = globalThis.RS && globalThis.RS.renderer; await breath(400); if (busy) await settled(busy, 8000); if (!here()) return null;      // (the lobby's going away, maybe, and this page with it)
  const cv = document.createElement('canvas'); cv.setAttribute('aria-hidden', 'true'); const R = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true, powerPreference: 'high-performance' });
  R.toneMapping = THREE.ACESFilmicToneMapping; R.setClearColor(0, 0); await frame(); const end = () => { R.dispose(); R.forceContextLoss(); }, env = await roomLight(R, () => !here()); if (!env) { end(); return null; }
  const lost = (e) => { e.preventDefault(); taken(); }; cv.addEventListener('webglcontextlost', lost); return onLoan(R, env.texture, () => { cv.removeEventListener('webglcontextlost', lost); env.dispose(); end(); });
}
function stage(THREE, { shadersIn }, L, settled, newGun, gunReady, lendWeapons) {
  const R = L.r, cv = L.cv, LIGHT = 1.12;
  const sc = new THREE.Scene(), cam = new THREE.PerspectiveCamera(FOV, 1, 0.05, 20), flat = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.01, 20), stand = new THREE.Group(), lamp = (c, i, x, y, z) => { const l = new THREE.DirectionalLight(c, i); l.position.set(x, y, z); sc.add(l); };
  lamp(0xfff1dc, 2.6, -1.4, 2.4, 2.6); lamp(0xdfe8ff, 1, 2.6, 0.3, 1.6); lamp(0xffd08a, 1.5, 1.4, 1.8, -2.6); sc.add(new THREE.HemisphereLight(0xe8eef6, 0x2c2a52, 0.7), stand);
  const back = lendWeapons(L.env, 1), geos = new Set(), keep = (o) => o.traverse(m => { if (m.geometry) geos.add(m.geometry); }); let g = null, size = null, w = 0, h = 0, dpr = 0, grow = null, last = 0, pop = 0, turnN = 0, built = false, off = false, hold = false; yaw = HOME; rest = 1.2;
  const fit = () => { if (!size) return; const d = far3([size.x, size.y, size.z], w / h); cam.position.set(0, d * 0.13, d); cam.lookAt(0, -size.y * 0.04, 0); };
  const live = (n) => T === me && n === turnN && !!root, V = new THREE.Vector3();
  // (each gun's drawn once into a single dot, its shapes and its camo sent, and the chip left to finish: taking a picture off it
  // before it has stops the page, a second of it the first time)
  const ready = async (c) => { if (!built) { built = true; await shadersIn(R, sc, c, () => T !== me); } if (T !== me) return; L.draw(sc, c, 64, 64, LIGHT, true); await settled(R, 8000); };
  // one gun for its card: from the side and a little above, turned a touch, and just big enough to fill it, whatever hangs off it included
  const snap = async (o, b, n) => {
    const p = $('canvas', b), W = p.clientWidth, H = p.clientHeight, [pw, ph] = card(b); if (!pw || !ph || !L.fits(pw, ph)) return false;
    stand.rotation.y = -Math.PI / 2 + 0.36; stand.scale.setScalar(1); stand.updateMatrixWorld(true); flat.position.set(0, 0.6, 4); flat.lookAt(0, 0, 0); flat.updateMatrixWorld(true); let x0 = 9, x1 = -9, y0 = 9, y1 = -9;
    o.traverse(m => { if (!m.isMesh || !m.visible) return; if (!m.geometry.boundingBox) m.geometry.computeBoundingBox(); const q = m.geometry.boundingBox; for (let i = 0; i < 8; i++) { V.set(i & 1 ? q.max.x : q.min.x, i & 2 ? q.max.y : q.min.y, i & 4 ? q.max.z : q.min.z).applyMatrix4(m.matrixWorld).applyMatrix4(flat.matrixWorldInverse); x0 = Math.min(x0, V.x); x1 = Math.max(x1, V.x); y0 = Math.min(y0, V.y); y1 = Math.max(y1, V.y); } });
    const half = Math.max((x1 - x0) / 2 / (W / H), (y1 - y0) / 2) * 1.04, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2; me.half = half * W / H; flat.left = cx - half * W / H; flat.right = cx + half * W / H; flat.top = cy + half; flat.bottom = cy - half; flat.updateProjectionMatrix();
    L.draw(sc, flat, pw, ph, LIGHT); const im = await L.pixels(pw, ph).catch(() => null); if (!live(n)) return false; if (p.width !== pw || p.height !== ph) { p.width = pw; p.height = ph; }
    const q = p.getContext('2d'); if (im) q.putImageData(im, 0, 0); else { L.draw(sc, flat, pw, ph, LIGHT); q.clearRect(0, 0, pw, ph); q.drawImage(cv, 0, 0, pw, ph, 0, 0, pw, ph); } b.classList.add('in'); return true;
  };
  const me = { ok: false, cv, drawn: 0,
    rest() { turnN++; hold = false; stand.clear(); if (g) wearCamo(g, null); g = null; },
    // all of them in this camo, one a frame, the ones you're looking at first; each is let go of as its picture's taken
    async lot() {
      const n = ++turnN, id = sel; me.drawn = 0; me.halves = {}; stand.clear(); g = null; const box = $('.gc-in', root).getBoundingClientRect(), all = $$('.gc-o', root), seenNow = (b) => { const r = b.getBoundingClientRect(); return r.bottom > box.top && r.top < box.bottom; };
      for (const b of [...all.filter(seenNow), ...all.filter(b => !seenNow(b))]) { const q = b.dataset.o; await gunReady(q); await camoAhead(id, q); await frame(); if (!live(n)) return; const o = newGun(q); o.userData.lodLock = 0; wearCamo(o, id); await o.userData.dressed; if (!live(n)) { wearCamo(o, null); return; } keep(o);
        stand.add(o); await ready(flat); if (live(n)) await L.room(...card(b)); if (live(n) && await snap(o, b, n)) { me.drawn++; lotN = Math.max(lotN, me.drawn); (me.halves = me.halves || {})[q] = me.half; } stand.remove(o); wearCamo(o, null); if (id === 'cheese') camosTidy(); if (!live(n)) return; me.ok = true; }
      camosTidy([camoKey(id)]); },
    // (behind its picture nothing's drawn till it's ready, then the whole of it once, out of sight, and the chip left to finish: shown any sooner, the page stops for all that's still being drawn)
    async gun() { const id = gun, n = ++turnN; hold = !!$('.gc-still', root); if (hold) cv.style.visibility = 'hidden'; await gunReady(id); if (!live(n)) return; const o = newGun(id); o.userData.lodLock = 0; const b = new THREE.Box3().setFromObject(o), c = b.getCenter(new THREE.Vector3()); size = b.getSize(new THREE.Vector3()); o.position.sub(c); keep(o);
      const first = sel; await camoAhead(first, id); if (!live(n)) return; if (g) wearCamo(g, null); stand.clear(); stand.add(o); g = o; wearCamo(g, sel); await ready(cam); if (hold && live(n) && cv.parentNode) { await L.room(...dots(cv.parentNode.clientWidth, cv.parentNode.clientHeight)); if (live(n)) { me.frame(performance.now(), true); await settled(R, 8000); } } if (!live(n)) return; hold = false; if (sel !== first) me.camo(); yaw = HOME; vel = 0; rest = 1.2; pop = calm || $('.gc-still', root) ? 0 : 1; w = 0; me.ok = true; me.fresh = true; },
    async camo(p = 0) { const o = g, id = sel; await camoAhead(id, gun); if (T !== me || g !== o || !g || sel !== id) return; wearCamo(g, id); camosTidy([camoKey(id, gun)]); pop = p * 0.5; },
    frame(t, now) { const dt = Math.min(0.05, (t - last) / 1000 || 0), b = cv.parentNode; last = t; if (!g || !b || grow || (hold && !now)) return; const W = b.clientWidth, H = b.clientHeight, [pw, ph] = dots(W, H); if (!pw || !ph) return;
      if (!L.fits(pw, ph)) { grow = L.room(pw, ph).then(() => { grow = null; w = 0; }); return; }
      if (W !== w || H !== h || dpr !== DPR()) { w = W; h = H; dpr = DPR(); cv.style.cssText = `position:absolute;left:0;top:0;pointer-events:none;width:${cv.width / dpr}px;height:${cv.height / dpr}px`; cam.aspect = W / H; fit(); cam.updateProjectionMatrix(); }
      if (!drag) { if (Math.abs(vel) > 0.05) { yaw += vel * dt; vel *= Math.exp(-dt * 2.6); } else if ((rest -= dt) < 0 && !calm) yaw += dt * 0.55; }
      pop = Math.max(0, pop - dt * 3.2); const s = 1 - 0.14 * pop * pop; stand.rotation.y = yaw; stand.scale.setScalar(s); L.draw(sc, cam, pw, ph, LIGHT); if (me.fresh) { me.fresh = false; cv.style.visibility = ''; still(0); } },
    // (everything of ours off the renderer, and off nobody else's, and it goes back)
    off() { if (off) return; off = true; turnN++; back(L.letGo.mat, L.letGo.tex); if (g) { if (g.userData.addon) geos.add(g.userData.addon.geometry); stand.clear(); wearCamo(g, null); } for (const q of geos) if (q.hasEventListener('dispose', L.letGo.geo)) L.letGo.geo({ target: q }); stand.clear(); g = null; L.back(); },
    info: L.info };
  return me;
}
export const look = () => (T ? T.info() : null), halves = () => (T && T.halves) || {};      // (tests; the tool)
