// ROCKET LEAGUE's LOCKER, the pages (docs/salad.md): a person's four cars, the trails and the balls, locked and not. The facts and what's been earned are garage.js's. No three.js in here
//   card(s), pageOf(kind, who, say)   what the garage shows (hud.js): your car with its four and TRAIL and BALL under it, and the page behind each of those two
//   locker(S)                         a match's side of it (index.js): what's tapped, who's in what, telling a room, and what a match has unlocked
//   ahead(), show(box, kit)           the lobby's own page of it (js/lobbyui.js: LOCKER, CARS): got before it's opened, drawn into `box`
import { CARS } from './data.js';
import { MADE } from './made.js';
import { WHO, carOf, whose, garageOf, carNo, nm, TRAILS, BALLS, how, got, myCar, myTrail, myBall, put, finish, tidyLook, tidyBall, myLook, anyLook, trailOf } from './garage.js';
import { packIn, packed, names } from './pics.js';
import { count, flush, news, rec, sync } from '../progress.js';
import { TROPHIES } from '../trophies.js';
const ic = (k) => (window.Icons ? window.Icons.svg(k) : ''), esc = (t) => String(t == null ? '' : t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
let css = null; export function lockCss() { return css || (css = new Promise((r) => { const l = document.createElement('link'); l.rel = 'stylesheet'; l.id = 'lk-css'; l.href = './css/saladlocker.css?v=' + (window.GAME_BUILD || ''); l.onload = l.onerror = r; document.head.appendChild(l); setTimeout(r, 3000); })); }
export const carPic = (id) => packed(id) || `./assets/salad/${MADE['p_' + whose(id)] ? whose(id) : 'spare'}.webp?v=${MADE['p_' + whose(id)] || 0}`;
const im = (src) => `<span class="pc"><img src="${src}" alt="" decoding="sync" draggable="false"></span>`, LK = () => `<i class="lkk">${ic('lock')}</i>`;
const pics = { car: carPic, trail: (id) => packed('t_' + id), ball: (id) => packed('b_' + id) }, far = (n) => (n.of > 1 ? `${n.have} of ${n.of}` : ''), told = (kind, id) => { const n = how(kind, id); return n.line + (n.of > 1 ? `. ${n.have} of ${n.of} so far` : ''); };
const nameIt = (kind, id) => (kind === 'car' ? carOf(id).name : ((kind === 'ball' ? BALLS : TRAILS).find(x => x.id === id) || {}).name || '');

// what's stood in the 3D garage (js/garage3d.js), and the words with it: whose it is and what it's called; one that's locked, how it's got
const stood = (who, see) => { const id = see || myCar(who); return { car: id, pic: carPic(id), trail: myTrail() || id, ball: myBall(), say: `${carOf(id).name}. Turn it with a finger, zoom in with two` }; };
const words = (who, id, see) => `<div class="wd">${see ? LK() : ''}<h2>${esc(carOf(id).name)}</h2><small>${see ? 'LOCKED' : esc(nm(who)) + '\'S'}</small><p>${esc(see ? told('car', id) : carOf(id).joke)}</p></div>`;
// ---- the garage's card: the car you've got (or a locked one you're looking at), and under it your four, your trail and your ball. s: { id: whose, see }
export function card(s) {
  const see = s.see && whose(s.see) === s.id && !got('car', s.see) ? s.see : '', id = see || myCar(s.id), c = carOf(id), L = garageOf(s.id), t = myTrail() || carOf(myCar(s.id)).trail;
  return `<div class="cbx"><div class="car${see ? ' lkd' : ''}" style="--p:${c.c[0]}"><div class="g3b"></div>${words(s.id, id, see)}</div>
<div class="lkr" style="--n:${L.length + 2}">${L.map(q => { const ok = got('car', q); return `<button type="button" class="lkb${q === id ? ' sel' : ''}${ok ? '' : ' lk'}" data-a="drive:${q}" aria-pressed="${q === id}" aria-label="${esc(carOf(q).name + (ok ? '' : ', locked. ' + told('car', q)))}">${im(carPic(q))}${ok ? '' : LK()}</button>`; }).join('')}${[['trail', 'TRAIL', t], ['ball', 'BALL', myBall()]].map(([k, n, v]) => `<button type="button" class="lkb t" data-a="tab:${k}" aria-label="${n}: ${esc(nameIt(k, v))}">${im(pics[k](v))}<b>${n}</b></button>`).join('')}</div></div>`; }
// ---- a page of them, all the tiles. a: what a button's told by (data-a in the garage)
let eye = '';      // (the lobby's page: a locked one you're looking at)
const tile = (a, kind, id, on, name, sub) => { const n = id ? how(kind, id) : { ok: true }; return `<button type="button" class="lkt${on ? ' sel' : ''}${n.ok ? '' : ' lk'}" ${a}="${kind === 'trail' ? 'tr' : kind === 'ball' ? 'bl' : 'drive'}:${id}" aria-pressed="${on}">${im(sub ? sub[0] : pics[kind](id))}${n.ok ? '' : LK()}<b>${esc(name)}</b>${n.ok ? sub ? `<small>${esc(sub[1])}</small>` : '' : `<small>${esc(n.line)}</small>${far(n) ? `<em>${far(n)}</em>` : ''}`}</button>`; };
function tiles(kind, who, a) {
  if (kind === 'trail') { const own = carOf(myCar(who)).trail; return tile(a, 'trail', '', !myTrail(), 'THE CAR\'S OWN', [pics.trail(own), nameIt('trail', own)]) + TRAILS.map(t => tile(a, 'trail', t.id, myTrail() === t.id, t.name)).join(''); }
  if (kind === 'ball') return BALLS.map(b => tile(a, 'ball', b.id, myBall() === b.id, b.name)).join('');
  // (the four of them in ONE line: their pictures, whose turn it is, and how far off a locked one is. What it's called, and how it's got, is under the garage)
  return garageOf(who).map(id => { const c = carOf(id), n = how('car', id), on = (eye || myCar(who)) === id; return `<button type="button" class="lkt${on ? ' sel' : ''}${n.ok ? '' : ' lk'}" ${a}="drive:${id}" aria-pressed="${on}" aria-label="${esc(c.name + (n.ok ? '' : ', locked. ' + told('car', id)))}">${im(carPic(id))}${n.ok ? '' : LK()}<em>${n.ok ? (myCar(who) === id ? 'DRIVING' : 'YOURS') : far(n) || 'LOCKED'}</em></button>`; }).join(''); }
const many = (kind, who) => { const L = kind === 'trail' ? TRAILS : kind === 'ball' ? BALLS : garageOf(who).map(id => ({ id })); return `${L.filter(x => got(kind, x.id)).length} of ${L.length} unlocked. `; }, HINT = { trail: 'It comes out of the back when you boost', ball: 'It\'s the ball in your own games, and in a room when you\'re the host', car: 'They all drive the same' };
export const pageOf = (kind, who, say) => `<div class="hd"><button type="button" class="bk" data-a="back" aria-label="Back">${ic('back')}</button><h1>${kind === 'trail' ? 'TRAILS' : 'BALLS'}</h1><span class="bk"></span></div><div class="lkg${kind === 'ball' ? ' b2' : ''}">${tiles(kind, who, 'data-a')}</div><p class="sy">${esc(say || many(kind, who) + HINT[kind])}</p><div class="ft"><button type="button" class="go" data-a="back">DONE</button></div>`;
// a tap on one: put on if it's yours (true), or what to say about it
const tap = (kind, id) => (kind === 'trail' && !id ? put('trail', '') : got(kind, id) ? put(kind, id) : `${nameIt(kind, id)}: ${told(kind, id)}`);
// ---- what a match has unlocked, across full time
// (and any trophies with it: js/progress.js says nothing itself over this game's own screen)
const strip = (L, T) => { const pc = [...L.slice(0, T.length ? 2 : 3).map(x => im(pics[x.kind](x.id))), ...(T.length ? [`<i class="tro">${ic('trophy')}</i>`] : [])], own = L.length > 0; L = [...T, ...L]; const n = L.slice(0, L.length > 3 ? 2 : 3).map(x => x.name), more = L.length - n.length, all = [...n, ...(more ? [more + ' more'] : [])]; return `<div class="lkn"><span class="ps">${pc.join('')}</span><div><small>${!T.length ? 'NEW IN YOUR LOCKER' : own ? 'A TROPHY, AND NEW IN YOUR LOCKER' : T.length > 1 ? 'NEW TROPHIES' : 'NEW TROPHY'}</small><b>${esc(all.length > 1 ? all.slice(0, -1).join(', ') + ' and ' + all[all.length - 1] : all[0])}</b></div></div>`; };

export function locker(S) {
  let say = '', up = '', due = 0, over = null; const H = new Map(), bots = new Map(), net = S.g.net, charOf = (p) => (p === net.id ? net.char : (net.players.get(p) || {}).char), mine = () => (CARS[net.char] ? myLook(net.char) : [1, 0]), sig = () => (S.info ? JSON.stringify([S.info.lk, S.info.bl]) : '');
  const L = { see: '', news: '', flips: 0, look: () => stood(S.char, L.see && whose(L.see) === S.char && !got('car', L.see) ? L.see : ''),
    // a button that's to do with this: true, and that's it dealt with
    act(n, v) {
      if (n === 'back' && S.state === 'garage' && (S.tab === 'trail' || S.tab === 'ball')) { S.tab = 'cars'; say = ''; S.shop(); return true; } if (n === 'tab' || n === 'car') { L.see = say = ''; return false; }
      const kind = { drive: 'car', tr: 'trail', bl: 'ball' }[n]; if (!kind || S.state !== 'garage') return false; const r = tap(kind, v); say = r === true ? '' : r; if (kind === 'car') { L.see = r === true ? '' : v; if (r === true && S.snd) S.snd.horn(carOf(v).horn, null, 0.5); } if (r === true && kind !== 'trail') S.get([v]); if (r === true && S.guest) L.tell(); S.shop(); return true; },
    page() { if (S.tab !== 'trail' && S.tab !== 'ball') return false; S.hud.page(S.tab === 'trail' ? 'lct' : 'lcb', pageOf(S.tab, S.char, say)); return true; },
    roll() { bots.clear(); },      // (the others are in one of theirs, whichever; the same one behind the garage as in the match)
    // everybody in this match: which of their cars it is (c.car) and what comes out of it (c.tr). Nothing sim.js looks at. Back comes which ball
    dress(m) { up = sig(); const i = S.room ? S.info : null; m.cars.forEach((c, s) => { if (!c) return; let l = i ? (i.lk && i.lk[s]) || [1, 0] : s === 0 ? myLook(c.id) : bots.get(c.id); if (!l) bots.set(c.id, l = anyLook(c.id)); c.car = carNo(c.id, l[0]); c.tr = trailOf(c.id, l); }); return i ? BALLS[tidyBall(i.bl)].id : myBall(); },
    // ---- in a room: `lk`, ten looks (0: they haven't said yet), and `bl`, the ball, go round with who's sat where (info, net.js); a joiner tells the host theirs (sbR: l. w: that's all it's saying, they aren't ready yet)
    deal(seats, ids) { return { lk: seats.map((p, s) => { const who = ids[s < 5 ? 0 : 1][s % 5]; return !who ? 0 : p ? L.of(p) : anyLook(who); }), bl: Math.max(0, BALLS.findIndex(b => b.id === myBall())) }; },
    of(p) { if (p === net.id) return mine(); const h = H.get(p); return h && h.c === charOf(p) ? h.l : 0; },
    tidy(i) { return { lk: Array.isArray(i.lk) && i.lk.length === 10 ? i.lk.map(tidyLook) : null, bl: tidyBall(i.bl) }; },
    tell(ready) { const l = mine(); if (S.info && S.info.lk && S.me >= 0) S.info.lk[S.me] = l; net.send({ t: 'sbR', to: net.hostId, l, w: ready ? 0 : 1 }); },
    heard(p, q) { const l = tidyLook(q.l) || (q.w ? 0 : [1, 0]); if (!l || !WHO.includes(charOf(p))) return; H.set(p, { c: charOf(p), l }); const s = S.host && S.N && S.info && S.info.lk ? S.N.seats.indexOf(p) : -1; if (s >= 0 && String(S.info.lk[s]) !== String(l)) { S.info.lk[s] = l; due = due || performance.now() + 250; } },
    // before a match is made: everybody's asked what they're in, and given a moment to say, so only what's wanted is got
    async wait(info) { up = ''; L.flips = 0; L.news = ''; if (!S.room) return; if (!S.host) L.tell(); const t = performance.now(); while (S.info === info && info.lk && S.N && S.N.seats.some((p, s) => p && !info.lk[s]) && performance.now() - t < 900) await new Promise(r => setTimeout(r, 40)); },
    // (every frame: the host passes on what it's heard; anybody whose match isn't in what it should be makes it again)
    tick() { if (due && performance.now() > due) { due = 0; if (S.host && S.N) S.N.tellAll(); } if (S.room && up && S.info && S.match && sig() !== up) S.again(); },
    full(won, best) { const m = S.match, c = m.cars[S.me]; if (!c || over === m) return; over = m;      // (a match counts once, however often its scoreboard's drawn)
      const B = S.room && !S.host && S.N ? S.N.book : null, t = (B && B[c.slot]) || c.st; rec(); const had = new Set(news());
      // (your numbers, for good: with your username, whoever else was there. js/progress.js; before finish, so what's in the locker from before all this is there without this match in it)
      count('sbp'); if (won) count('sbw'); if (best) count('sbv'); for (const [k, v] of [['sbg', t.goals], ['sba', t.assists], ['sbs', t.saves], ['sbd', t.demos], ['sbb', t.points]]) count(k, v); flush(true); sync();
      const T = news().filter(x => !had.has(x)).map(x => TROPHIES.find(q => q.id === x)).filter(Boolean), r = finish({ who: c.id, won, best, goals: t.goals, saves: t.saves, demos: t.demos, assists: t.assists, flips: L.flips, mode: S.info.opts.mode }); L.news = r.length || T.length ? strip(r, T) : ''; } };
  return L; }

// ---- THE LOBBY'S PAGE of it, laid out as the GUN LOCKER is (the owner, 2026-12-29: "original garage style but take into consideration the tips for the gun locker"): whoever you're looking at in the LOCKER,
// the car in its garage, the main thing; what it is under it; ONE line of their cars; and TRAILS & BALLS, bottom right, opens those over the bottom part with the garage still up, so you see them on it
let HOLD = null, tab = 'car', of = '', say = '', G3 = null; const TABS = [['trail', 'TRAILS'], ['ball', 'BALLS']];
// (every picture's held by an <img> nobody sees: not unpacked, but it's there in the page's first frame when it's wanted)
const hold = (src) => { const i = new Image(); i.src = src; return i.decode ? new Promise(r => { i.onload = i.onerror = () => r(); HOLD.push(i); }) : 0; }; let here = false;
const garage = () => (G3 ? Promise.resolve(G3) : import('../garage3d.js').then(M => (G3 = M)));
export function ahead() { if (!HOLD) { HOLD = []; WHO.forEach(id => hold(carPic(id))); } return Promise.all([packIn(), lockCss(), garage().catch(() => {})]).then(async ([ok]) => { if (ok && !here) { here = true; await Promise.all(names().map(k => hold(packed(k)))); } }); }
export const stand = (who, kit) => (HOLD ? garage().then(M => M.ahead(stood(CARS[who] ? who : 'ronnie', ''), kit)).catch(() => {}) : 0);      // (whoever's stood in the locker: their garage got ready behind them)
export function fresh() { tab = 'car'; say = eye = ''; }      // (left: it opens on their cars next time)
export function off3() { if (G3) G3.off(); }      // (the renderer it's on is going)
export function letGo() { HOLD = null; here = false; off3(); }      // (a game's starting: the pictures' <img>s go, the file they came in stays)
export function show(box, kit) { if (here) put_(box, kit); else ahead().then(() => { if (box.isConnected) put_(box, kit); }); }
function put_(box, kit) {
  const who = CARS[kit.who] ? kit.who : 'ronnie'; if (of !== who) { of = who; tab = 'car'; say = eye = ''; } box.className = 'lkp' + (kit.wide ? ' wide' : '') + (kit.low ? ' low' : '');
  const draw = (top) => {
    const g = box.querySelector('.ck-p .lkg'), y = g && !top ? g.scrollTop : 0, more = tab !== 'car'; box.classList.toggle('open', more);
    box.innerHTML = `<div class="g3b"></div>${words(who, eye || myCar(who), eye)}<div class="lkg big" role="group" aria-label="${esc(nm(who))}'s cars">${tiles('car', who, 'data-lk')}</div><div class="ck-f"><p>${esc(many('car', who) + HINT.car)}</p><button type="button" class="go" data-lk="tab:trail">TRAILS &amp; BALLS</button></div>
      ${more ? `<div class="ck-p" role="region" aria-label="Trails and balls"><div class="ck-h">${TABS.map(([k, t]) => `<button type="button" class="cp ${k === tab ? 'on' : ''}" aria-pressed="${k === tab}" data-lk="tab:${k}">${t}</button>`).join('')}<span></span><button type="button" class="cp" data-lk="tab:car">DONE</button></div><div class="lkg">${tiles(tab, who, 'data-lk')}</div><p class="lky" role="status">${esc(say || many(tab, who) + HINT[tab])}</p></div>` : ''}`;
    const l = box.querySelector('.ck-p .lkg'); if (l) l.scrollTop = y; const w = stood(who, eye), e = box.querySelector('.g3b'), k = { lend: kit.stage, chip: kit.chip, keep: true, z: kit.z, alive: () => box.isConnected && box.offsetWidth > 0 };
    if (G3) G3.show(e, w, k); else { e.innerHTML = im(w.pic); garage().then(M => { if (e.isConnected) { e.innerHTML = ''; M.show(e, w, k); } }).catch(() => {}); } };
  const to = (v) => { tab = v; say = eye = ''; draw(true); const b = box.querySelector(v === 'car' ? '.ck-f .go' : '.ck-h .on'); if (b) b.focus({ preventScroll: true }); };
  if (!box._back) { box._back = 1; box.addEventListener('gcback', () => box._to('car')); } box._to = to;      // (BACK, with the trails and balls open: them first)
  box.onclick = (e) => { const b = e.target.closest('[data-lk]'); if (!b) return; const [n, v] = b.dataset.lk.split(':'); if (n === 'tab') { to(v); return; } const r = tap({ drive: 'car', tr: 'trail', bl: 'ball' }[n], v); say = r === true || n === 'drive' ? '' : r; eye = n === 'drive' && r !== true ? v : ''; draw(); }; draw(true); }
