// ROCKET LEAGUE's LOCKER, the pages (docs/salad.md), which is DYLAN'S DINGERS (the owner, 2026-12-30: his workshop, "like a mod shop in gta"): a person's four cars, the trails, the balls, and the shop's
// menu. The facts and what's been earned are garage.js's, the menu's own list js/dingers/menu.js's, what he says js/dingers/lines.js's. No three.js in here. The same page twice:
//   show(box, kit)    the lobby's (js/lobbyui.js: LOCKER, CARS), drawn into `box`; ahead(), stand(), fresh(), off3(), letGo(): got ready before it's opened, and let go of
//   locker(S)         ROCKET LEAGUE's own garage (index.js, hud.js garage), and a match's side of it: who's in what, telling a room, and what a match has unlocked
import { getJs } from '../getjs.js';
import { CARS } from './data.js';
import { MADE } from './made.js';
import { WHO, NO_CAR, bodiesOf, carOf, whose, garageOf, carNo, nm, TRAILS, BALLS, how, got, myCar, myTrail, myBall, put, finish, tidyLook, tidyBall, myLook, anyLook, trailOf } from './garage.js';
import { packIn, packed, names } from './pics.js';
import { count, flush, news, rec, sync } from '../progress.js';
import { TROPHIES } from '../trophies.js';
import { TABS, STD, linesOf, tabOf, lineOf, homeOf, partsOf, fitted, fit, kitOf, tidyKit, can, says, plateOf, stats, level } from '../dingers/menu.js';
import { kitted, tidyPlate, plateFor, READY, finishOf } from '../dingers/parts.js';
import { SHEET, cellOf } from '../dingers/stickers.js';
import { icon } from '../dingers/icons.js';
import { soon } from '../dingers/lines.js';
import * as talk from '../dingers/talk.js';
import { padMenu } from '../fives/pad.js';
const ic = (k) => (window.Icons ? window.Icons.svg(k) : ''), esc = (t) => String(t == null ? '' : t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
let css = null; export function lockCss() { return css || (css = new Promise((r) => { const l = document.createElement('link'); l.rel = 'stylesheet'; l.id = 'lk-css'; l.href = './css/saladlocker.css?v=' + (window.GAME_BUILD || ''); l.onload = l.onerror = r; document.head.appendChild(l); setTimeout(r, 3000); })); }
export const carPic = (id) => packed(id) || `./assets/salad/${MADE['p_' + whose(id)] ? whose(id) : 'spare'}.webp?v=${MADE['p_' + whose(id)] || 0}`;
const im = (src) => `<span class="pc"><img src="${src}" alt="" decoding="sync" draggable="false"></span>`, LK = () => `<i class="lkk">${ic('lock')}</i>`;
const pics = { car: carPic, trail: (id) => packed('t_' + id), ball: (id) => packed('b_' + id) }, far = (n) => (n.of > 1 ? `${n.have} of ${n.of}` : ''), told = (kind, id) => { const n = how(kind, id); return n.line + (n.of > 1 ? `. ${n.have} of ${n.of} so far` : ''); };
const nameIt = (kind, id) => (kind === 'car' ? carOf(id).name : ((kind === 'ball' ? BALLS : TRAILS).find(x => x.id === id) || {}).name || '');

// what's stood in the 3D garage (js/garage3d.js), and the words with it: whose it is and what it's called; one that's locked, how it's got
const stood = (who, see) => { const id = see || myCar(who); return { car: id, pic: carPic(id), trail: myTrail() || id, ball: myBall(), kit: kitOf(id), say: `${carOf(id).name}. Turn it with a finger, zoom in with two` }; };
const words = (who, id, see, swap) => `<div class="wd">${see ? LK() : ''}<h2>${esc(carOf(id).name)}</h2>${swap ? `<button type="button" class="ws" ${swap} aria-label="${esc(nm(who))}'s car. Have somebody else's">${esc(nm(who))}'S${ic('swap')}</button>` : `<small>${see ? 'LOCKED' : `${esc(nm(who))}'S`}</small>`}<p>${see && swap ? '<b>LOCKED</b> ' : ''}${esc(see ? told('car', id) : carOf(id).joke)}</p></div>`;
// a tile. a: what a button's told by (data-a in a game, data-lk in the lobby)
const tile = (a, kind, id, on, name, sub) => { const n = id ? how(kind, id) : { ok: true }; return `<button type="button" class="lkt${on ? ' sel' : ''}${n.ok ? '' : ' lk'}" ${a}="${kind === 'trail' ? 'tr' : 'bl'}:${id}" aria-pressed="${on}">${im(sub ? sub[0] : pics[kind](id))}${n.ok ? '' : LK()}<b>${esc(name)}</b>${n.ok ? sub ? `<small>${esc(sub[1])}</small>` : '' : `<small>${esc(n.line)}</small>${far(n) ? `<em>${far(n)}</em>` : ''}`}</button>`; };
// (the four of them in ONE line: their pictures, whose turn it is, and how far off a locked one is. What it's called, and how it's got, is over them)
const four = (a, who, eye) => garageOf(who).map(id => { const c = carOf(id), n = how('car', id), on = (eye || myCar(who)) === id; return `<button type="button" class="lkt${on ? ' sel' : ''}${n.ok ? '' : ' lk'}" ${a}="drive:${id}" aria-pressed="${on}" aria-label="${esc(c.name + (n.ok ? '' : ', locked. ' + told('car', id)))}">${im(carPic(id))}${n.ok ? '' : LK()}<em>${n.ok ? (myCar(who) === id ? 'DRIVING' : 'YOURS') : far(n) || 'LOCKED'}</em></button>`; }).join('');
const trails = (a, who) => { const own = carOf(myCar(who)).trail; return tile(a, 'trail', '', !myTrail(), 'THE CAR\'S OWN', [pics.trail(own), nameIt('trail', own)]) + TRAILS.map(t => tile(a, 'trail', t.id, myTrail() === t.id, t.name)).join(''); }, balls = (a) => BALLS.map(b => tile(a, 'ball', b.id, myBall() === b.id, b.name)).join('');
const many = (kind) => { const L = kind === 'trail' ? TRAILS : BALLS; return `${L.filter(x => got(kind, x.id)).length} of ${L.length} unlocked. `; }, HINT = { trail: 'It comes out of the back when you boost', ball: 'It\'s the ball in your own games, and in a room when you\'re the host' };
const trailNow = (who) => myTrail() || carOf(myCar(who)).trail, now_ = (l, who) => (l.kind === 'trail' ? nameIt('trail', trailNow(who)) : says(myCar(who), l));
// a number plate, as it reads; a sticker, off the sheet
const plate = (t) => `<span class="pc"><i class="dpl${t.length > 7 ? ' lg' : ''}">${esc(t)}</i></span>`, stick = (id) => { const [x, y] = cellOf(id); return `<span class="pc"><i class="dst-k" style="background-image:url(${SHEET.src});background-size:${SHEET.w * 100}% ${SHEET.h * 100}%;background-position:${x / (SHEET.w - 1) * 100}% ${y / (SHEET.h - 1) * 100}%"></i></span>`; }, face = (l, p) => (p.plate ? plate(p.plate) : p.stick ? stick(p.stick) : p.pic ? im(p.pic) : `<span class="pc">${p.c ? splash(p.c) : icon(l.icon)}</span>`);

// ---- THE STATS, as the mod shop's: five bars and a rating. see: a part being looked at that isn't on it, { line: part }: what it'd change in blue or red
const bars = (car, see) => { const s = stats(car, see), pc = (v) => (v * 100).toFixed(1) + '%', dir = (v, n) => (n > v + 0.001 ? ' up' : n < v - 0.001 ? ' dn' : '');
  return `<div class="dst" role="group" aria-label="How it drives"><div class="sbs">${s.S.map(q => `<div class="dba${dir(q.v, q.n)}" role="img" aria-label="${q.name}: ${Math.round(q.v * 100)} out of 100${dir(q.v, q.n) ? ', ' + Math.round(q.n * 100) + ' with this' : level() ? ', ' + q.say : ''}"><span>${q.name}</span><i><b style="width:${pc(Math.min(q.v, q.n))}"></b><u style="left:${pc(Math.min(q.v, q.n))};width:${pc(Math.abs(q.n - q.v))}"></u></i></div>`).join('')}</div><div class="rt${dir(s.v, s.n)}"><small>RATING</small><b>${s.n}</b></div>${level() ? '<p>THEY ALL DRIVE THE SAME</p>' : ''}</div>`; };
// a splash of paint, for a part that's a colour
const splash = (c) => { const [p, q = p] = String(c).split(',').map(x => (/^#[0-9a-f]{3,8}$/i.test(x.trim()) ? x.trim() : '#8fa0c8')); return `<svg class="spl" viewBox="0 0 48 40" aria-hidden="true"><path fill="${p}" d="M9 14C8 7 15 3 21 6c4-5 14-5 16 1 6 0 9 6 6 11 3 6-2 12-8 11-3 6-11 8-15 3-7 3-14-1-12-8-5-2-5-9 1-10z"/><path fill="${q}" d="M24 7c4-5 12-4 13 0 6 0 9 6 6 11 3 6-2 12-8 11-2 4-7 6-11 5z"/><path fill="#fff" opacity=".5" d="M14 12c2-3 5-3 7-2-3 1-5 2-6 5-1 1-2-1-1-3z"/></svg>`; };

// ---- THE PAGE, the same one in both places. Its first page is THEIR CARS: what the one that's up is called, their four in a line, and the way in to the shop, the trails and the balls. Over that, one at a time: the shop's six
// tabs with a list under the one that's open, the page behind each line of it, the trails, the balls, and in ROCKET LEAGUE whose you're having.
//   o: { a: the attribute its buttons are told by, who: () => whose cars, g3: () => the garage or null, swap: whose can be changed here, done: there's a DONE, draw(moved): draw it again, on(kind, id, ok): something's been tapped }
let shown = '';      // (where the camera's been sent, and which corner's lit: it's one garage, whoever's asking)
function desk(o) {
  const A = o.a, P = { at: '', tab: TABS[0].id, line: '', from: '', eye: '', say: '', typed: '', seat: false }, g3 = () => o.g3() || {}, car = () => myCar(o.who()), fit1 = () => garageOf(o.who()).find(id => READY.includes(id) && got('car', id)), btn = (d, c, h, x = '') => `<button type="button" class="${c}" ${A}="${d}"${x}>${h}</button>`;
  const top = (back, h, sub = '', more = '') => `<div class="ck-h">${btn(back, 'bb', ic('back'), ` aria-label="Back${sub ? ' to ' + esc(sub) : ''}"`)}${h ? `<h2>${sub ? `<small>${esc(sub)}</small>` : ''}${esc(h)}</h2>` : ''}${more}</div>`;
  const PAGE = {
    shop() { const t = tabOf(P.tab), who = o.who(), Q = linesOf(t, car()), n = Q.length; return ['The mod shop', `${top('up:', t.full || t.name, '', SEAT())}<div class="tbs" role="tablist" aria-label="The mod shop">${TABS.map(q => btn('tb:' + q.id, 'tb' + (q === t ? ' on' : ''), icon(q.id), ` role="tab" aria-selected="${q === t}" aria-label="${esc(q.full || q.name)}"`)).join('')}</div>
<div class="dls of${n}" role="group" aria-label="${esc(t.name)}">${Q.map(l => { const v = now_(l, who); return btn('ln:' + l.id, 'dln' + (l.kind ? ' live' : ''), `${l.kind === 'trail' ? im(pics.trail(trailNow(who))) : icon(l.icon)}<span><b>${esc(l.name)}</b>${l.sub ? `<small>${esc(l.sub)}</small>` : ''}<em>${esc(v)}</em></span>`, ` aria-label="${esc(l.name)}: ${esc(v)}"`); }).join('')}</div>`]; },
    // (a car that hasn't been made to have it on: it says so, and the way to one that has)
    line() { if (lineOf(P.line).kind === 'body') return body(); const l = lineOf(P.line), key = P.line, t = homeOf(key), ok = can(car(), l), on = fitted(car(), key), L = partsOf(l), i = TABS.flatMap(q => q.lines).indexOf(l), head = top('up:', l.name, t.full || t.name, SEAT()); void i;
      if (!ok) return [l.name, `${head}<div class="soon"><b>NOT THIS ONE</b><p>Nothing to bolt on here. Try another of their cars.</p>${fit1() ? btn('fits:', 'bgo', 'GET ' + carOf(fit1()).name) : ''}</div>`];
      const own = plateOf(car()), mine = on[0] === '=', places = l.places ? `<div class="dpp" role="group" aria-label="Where it goes">${l.places.map(([k, n]) => btn('ln:' + k, 'dsw' + (k === key ? ' on' : ''), n, ` aria-pressed="${k === key}"`)).join('')}</div>` : '';
      const fin = l.also ? `<div class="dpp" role="group" aria-label="Shiny or matte">${l.also[1].map(q => { const o = finishOf(kitOf(car())) === q.id; return btn(`fn:${l.also[0]}/${q.id}`, 'dsw' + (o ? ' on' : ''), q.name, ` aria-pressed="${o}"`); }).join('')}</div>` : '', ask = l.kind === 'plate' ? `<div class="dpt"><label><span>TYPE YOUR OWN</span><input type="text" maxlength="10" autocomplete="off" autocapitalize="characters" spellcheck="false" enterkeyhint="done" value="${esc(P.typed || (mine ? own : ''))}" placeholder="UP TO 10" aria-label="Your own number plate, up to 10 letters and numbers"></label>${btn('own:', 'bgo', 'FIT IT')}<p role="status">${esc(P.say)}</p></div>` : '';
      if (l.parts.some(p => p.who)) { const w = whose(car()), M = L.splice(2), mine = M.filter(p => p.who === w); L.push(...mine, ...M.filter(p => p.who !== w)); }      // (theirs first)
      if (l.kind === 'plate') L.splice(1 + l.parts.findIndex(p => p.id === whose(car())), on === whose(car()) ? 0 : 1);      // (theirs is the car's own: said once)
      return [l.name, `${head}${places}${fin}${ask}<div class="lkg pts${l.kind === 'plate' ? ' dplg' : ''}">${L.map(p => { const sel = p.id === on, std = p.id === STD && l.kind === 'plate'; return btn(`pt:${key}/${p.id}`, 'lkt' + (sel ? ' sel' : ''), `${std ? plate(plateFor(car(), whose(car()))) : face(l, p)}<b>${esc(std ? 'THIS CAR\'S' : p.name)}</b>${sel ? '<em>FITTED</em>' : ''}`, ` aria-pressed="${sel}"${p.plate || std ? ` aria-label="${esc(std ? 'This car\'s own' : p.name + '\'s')}: ${esc(p.plate || plateFor(car(), whose(car())))}"` : ''}`); }).join('')}</div>${L.some(p => p.stats) ? bars(car()) : ''}`]; },
    trail() { return ['Boost trails', `${P.from ? top('up:', 'BOOST TRAIL', tabOf(P.from).name, SEAT()) : top('tab:car', '', '', TWO())}<div class="lkg">${trails(A, o.who())}</div>${told_('trail')}`]; },
    ball() { return ['Balls', `${top('tab:car', '', '', TWO())}<div class="lkg b2">${balls(A)}</div>${told_('ball')}`]; } };
  // (one car with two bodies: a picture of each, and which he's in)
  const body = () => { const l = lineOf(P.line), L = bodiesOf(car()); return [l.name, `${top('up:', l.name, homeOf(l.id).name)}<div class="lkg pts">${L.map(id => btn('bd:' + id, 'lkt' + (id === car() ? ' sel' : ''), `${im(carPic(id))}<b>${esc(carOf(id).name)}</b>${id === car() ? '<em>FITTED</em>' : ''}`, ` aria-pressed="${id === car()}"`)).join('')}</div>`]; };
  const SEAT = () => NO_CAR.has(car()) ? '' : btn('seat:', 'dsw st' + (P.seat ? ' on' : ''), `${icon('steering')}<span>${P.seat ? 'GET OUT' : 'SIT IN IT'}</span>`, ` aria-pressed="${P.seat}" aria-label="See it from the driver's seat"`), TWO = () => [['trail', 'TRAILS'], ['ball', 'BALLS']].map(([k, t]) => btn('tab:' + k, 'dsw' + (k === P.at ? ' on' : ''), t, ` aria-pressed="${k === P.at}"`)).join(''), told_ = (k) => `<p class="lky" role="status">${esc(P.say || many(k) + HINT[k])}</p>`;
  const M = { P, get open() { return !!P.at; }, get see() { const e = P.eye; return e && whose(e) === o.who() && !got('car', e) ? e : ''; },
    reset() { P.at = P.line = P.from = P.eye = P.say = P.typed = ''; P.seat = false; },
    // (their cars are always there under whatever's open, so going back to them is only a matter of it going)
    html() { const who = o.who(), see = M.see, t = trailNow(who), pg = PAGE[P.at] ? PAGE[P.at]() : null, off = P.at ? ' inert' : ''; return `<div class="dd-f"${off}>${words(who, see || myCar(who), see, o.swap && o.swap() ? `${A}="whose:"` : '')}<div class="lkg big" role="group" aria-label="${esc(nm(who))}'s cars">${four(A, who, see)}</div>
<div class="ck-f">${btn('shop:', 'go', `${icon('bodywork')}<span>MOD SHOP</span>`)}${[['trail', 'TRAIL', t], ['ball', 'BALL', myBall()]].map(([k, n, v]) => btn('tab:' + k, 'lkb', `${im(pics[k](v))}<b>${n}</b>`, ` aria-label="${n}: ${esc(nameIt(k, v))}"`)).join('')}</div>${o.done ? `<div class="ft">${btn('back', 'dfin', 'DONE')}</div>` : ''}</div>
${o.swap && o.swap() ? `<div class="ck-p at-whose" role="region" aria-label="Whose car"${P.at === 'whose' ? '' : ' hidden'}>${top('up:', 'WHOSE CAR?')}<div class="cg">${WHO.map(id => btn('car:' + id, 'cc' + (id === who ? ' sel' : ''), `${im(carPic(myCar(id)))}<b>${esc(nm(id))}</b>`, ` aria-label="${esc(nm(id))}, ${esc(carOf(myCar(id)).name)}" aria-pressed="${id === who}"`)).join('')}</div></div>` : ''}${pg ? `<div class="ck-p at-${P.at}${P.at === 'line' && can(car(), lineOf(P.line)) && lineOf(P.line).parts.length > 5 ? ' long' : ''}" role="region" aria-label="${esc(pg[0])}">${pg[1]}</div>` : ''}`; },
    // the camera to what's open, and its corner of the workshop lit
    aim() { const l = P.at === 'line' ? lineOf(P.line) : null, v = P.at === 'trail' ? 'boost' : l ? l.id === 'smoke' ? 'smoke' : l.places ? l.places.find(p => p[0] === P.line)[2] : l.view : P.at === 'shop' ? tabOf(P.tab).view : 'whole', inn = P.seat && P.at && P.at !== 'whose' && P.at !== 'ball', c = l ? homeOf(l.id).id : P.at === 'shop' ? P.tab : P.at === 'trail' && P.from ? P.from : '', G = g3(), w = inn ? 'eyes' : v; if (w + c === shown) return; shown = w + c; if (G.view) G.view(w); if (G.corner) G.corner(c); },
    // one page back. False: this was the first
    back() { if (!P.at) return false; const at = P.at; P.say = P.eye = P.typed = ''; if (at === 'shop') P.seat = false; if (at === 'line' || (at === 'trail' && P.from)) { P.at = 'shop'; P.from = ''; } else { P.at = ''; if (at === 'shop') talk.say('bye'); } M.aim(); o.draw(at === 'line' || (at === 'trail' && P.at) ? `ln:${at === 'trail' ? 'trail' : P.line}` : at === 'shop' ? 'shop:' : at === 'whose' ? 'whose:' : 'tab:' + at); return true; },
    // the tab before, or after
    step(d) { if (P.at !== 'shop') return false; const n = TABS.length, i = TABS.findIndex(t => t.id === P.tab); return M.act('tb', TABS[(i + d + n) % n].id); },
    // a button that's to do with this: true, and that's it dealt with
    act(n, v) {
      const go = (at, more, sel) => { Object.assign(P, { at, eye: '', say: '' }, more); M.aim(); o.draw(sel || true); return true; };
      if (n === 'up') return M.back() || true; if (n === 'shop') { if (bodiesOf(car()).length) P.tab = 'bodywork'; talk.say('tab', P.tab); return go('shop', { from: '' }, 'tb:' + P.tab); } if (n === 'tb' && tabOf(v)) { talk.say('tab', v); return go('shop', { tab: v, from: '' }, 'tb:' + v); }
      if (n === 'bd') { if (!bodiesOf(car()).includes(v)) return true; if (v !== car() && put('car', v)) { talk.say('fit'); if (g3().bubbles) g3().bubbles(); if (o.on) o.on('car', v, true); } o.draw('bd:' + v); return true; } if (n === 'seat') { P.seat = !P.seat; M.aim(); o.draw('seat:'); return true; } if (n === 'fits') { const c = fit1(); if (c && put('car', c) && o.on) o.on('car', c, true); M.aim(); o.draw('up:'); return true; }
      if (n === 'own') { const t = tidyPlate(P.typed || (fitted(car(), 'plate')[0] === '=' ? plateOf(car()) : '')); P.say = t ? '' : t === null ? 'NOT HAVING THAT ONE. TRY ANOTHER' : 'TYPE SOMETHING FIRST'; if (t && fit(car(), 'plate', '=' + t)) { P.typed = t; talk.say('fit'); if (o.on) o.on('part', '=' + t, true); } o.draw('own:'); return true; }
      if (n === 'ln') { const l = lineOf(v); if (!l) return true; if (!(l.places && P.at === 'line' && lineOf(P.line) === l)) talk.say('item', l.id); return l.kind === 'trail' ? go('trail', { from: homeOf(v).id }, 'up:') : go('line', { line: v }, l.kind === 'body' ? 'bd:' + car() : `pt:${v}/${fitted(car(), v)}`); }
      if (n === 'tab' && (v === 'trail' || v === 'ball')) { talk.say('item', v); return go(v, { from: '' }, 'tab:' + v); } if (n === 'tab') { const was = P.at; M.reset(); M.aim(); if (was && v === 'car') { o.draw(was === 'ball' || was === 'trail' ? 'tab:' + was : true); return true; } return false; } if (n === 'whose') { talk.say('whose'); return go('whose', {}, 'car:' + o.who()); }
      if (n === 'fn') { const [k, v2] = String(v).split('/'), c = kitOf(car()), { [k]: was, ...rest } = c; void was; fit(car(), k, finishOf(rest) === v2 ? STD : v2); talk.say('fit'); if (o.on) o.on('part', v2, true); o.draw('fn:' + v); return true; }
      if (n === 'pt') { const [l, p] = String(v).split('/'), was = fitted(car(), l); if (!fit(car(), l, p)) return true; if (l === 'paint' && finishOf({ paint: p }) === 'matt') fit(car(), 'finish', STD); if (l === 'plate') P.typed = P.say = ''; if (l === 'horn' && o.horn) o.horn((kitOf(car()).horn) || carOf(car()).horn); talk.say(p === STD || p === was ? 'std' : 'fit'); if (p !== was) { if (g3().bubbles && p !== STD && !P.seat) g3().bubbles(); if (o.on) o.on('part', p, true); } o.draw('pt:' + v); return true; }
      const kind = { drive: 'car', tr: 'trail', bl: 'ball' }[n]; if (!kind) return false; const r = tap(kind, v), ok = r === true; P.say = ok || kind === 'car' ? '' : r; if (kind === 'car') P.eye = ok ? '' : v;
      talk.say(!ok ? 'locked' : kind === 'car' ? 'car' : kind + 'On', ok && kind === 'car' ? v : ''); if (ok && g3().bubbles) g3().bubbles(); if (o.on) o.on(kind, v, ok); o.draw(); return true; },
    // (a part looked at, with the keys, a controller or a mouse, before it's fitted: what it'd do to the bars)
    peek(e) { const b = e && e.closest && e.closest(`[${A}^="pt:"]`), root = b && b.closest('.ck-p'), st = root && root.querySelector('.dst'); if (!st) return; const [l, p] = b.getAttribute(A).slice(3).split('/'); st.outerHTML = bars(car(), { [l]: p }); } };
  return M; }
// the page drawn in what's there: `root` is .dd with the garage's window in it, which stays, and .dd-p, which is written again. sel: a button to be on afterwards (true: whichever comes first), when it's been moved to another page
function paint(root, M, A, sel) {
  const p = root.querySelector('.dd-p'), f = p.contains(document.activeElement) ? document.activeElement.getAttribute(A) : '', old = p.querySelector('.ck-p:not([hidden]) .lkg'), y = old && !sel ? old.scrollTop : 0, h0 = p.offsetHeight, calm = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches; root.classList.toggle('open', M.open);
  p.innerHTML = M.html(); if (y) { const g = p.querySelector('.ck-p:not([hidden]) .lkg'); if (g) g.scrollTop = y; } const want = typeof sel === 'string' ? sel : f, e = (want && p.querySelector(`[${A}="${CSS.escape(want)}"]`)) || (sel && p.querySelector('.ck-p:not([hidden]) button')); if (e && (sel || f)) e.focus({ preventScroll: true });
  if (!sel || calm || !p.animate || !h0 || root.classList.contains('coming')) return; const h1 = p.offsetHeight, k = p.querySelector('.ck-p:not([hidden])') || p.querySelector('.dd-f'), ease = 'cubic-bezier(.2,.9,.3,1)'; if (Math.abs(h1 - h0) > 2) p.animate([{ height: h0 + 'px' }, { height: h1 + 'px' }], { duration: 240, easing: ease }); if (k) k.animate([{ opacity: 0.2, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], { duration: 200, easing: ease }); }
// the menu's kept back while the car drives in, and slides in as it stops (or it's skipped). The page's heading and its way back are there from the first
const wait = (root) => { const p = root.querySelector('.dd-p'); root.style.setProperty('--ph', p.offsetHeight + 'px'); root.style.setProperty('--pw', p.offsetWidth + 'px'); root.classList.add('coming'); p.inert = true; }, arrive = (root) => { if (!root || !root.classList.contains('coming')) return; root.classList.add('came'); root.classList.remove('coming'); root.querySelector('.dd-p').inert = false; setTimeout(() => root.classList.remove('came'), 470); };
const skip = () => { if (G3 && talk.opening() && G3.opening && G3.opening() && G3.skip) G3.skip(); };
// a tap on one: put on if it's yours (true), or what to say about it
const tap = (kind, id) => (kind === 'trail' && !id ? put('trail', '') : got(kind, id) ? put(kind, id) : `${nameIt(kind, id)}: ${told(kind, id)}`);
// ---- what a match has unlocked, across full time
// (and any trophies with it: js/progress.js says nothing itself over this game's own screen)
const strip = (L, T) => { const pc = [...L.slice(0, T.length ? 2 : 3).map(x => im(pics[x.kind](x.id))), ...(T.length ? [`<i class="tro">${ic('trophy')}</i>`] : [])], own = L.length > 0; L = [...T, ...L]; const n = L.slice(0, L.length > 3 ? 2 : 3).map(x => x.name), more = L.length - n.length, all = [...n, ...(more ? [more + ' more'] : [])]; return `<div class="lkn"><span class="ps">${pc.join('')}</span><div><small>${!T.length ? 'NEW IN YOUR LOCKER' : own ? 'A TROPHY, AND NEW IN YOUR LOCKER' : T.length > 1 ? 'NEW TROPHIES' : 'NEW TROPHY'}</small><b>${esc(all.length > 1 ? all.slice(0, -1).join(', ') + ' and ' + all[all.length - 1] : all[0])}</b></div></div>`; };

// what goes round a room for each of them: which car, which trail, and what's been done to it ({ paint: 'claret', ... }: js/dingers/menu.js), if anything has. One from a version before that has no third
const full_ = (who) => { const l = myLook(who), k = kitOf(myCar(who)); return Object.keys(k).length ? [...l, k] : l; }, look_ = (x) => { const l = tidyLook(x), k = l && x[2] ? tidyKit(x[2], READY[0]) : null; return k && Object.keys(k).length ? [...l, k] : l; };

export function locker(S) {
  let up = '', due = 0, over = null; const H = new Map(), bots = new Map(), net = S.g.net, charOf = (p) => (p === net.id ? net.char : (net.players.get(p) || {}).char), mine = () => (CARS[net.char] ? full_(net.char) : [1, 0]), sig = () => (S.info ? JSON.stringify([S.info.lk, S.info.bl]) : ''), root = () => document.querySelector('#fv .s-gar .dd');
  const D = desk({ a: 'data-a', who: () => S.char, g3: () => G3, swap: () => !S.room, done: true, draw: (sel) => L.page(null, sel), horn: (h) => { if (S.snd) { S.snd.horns([h]); S.snd.horn(h, null, 0.5); } }, on(kind, id, ok) { if (!ok) return; if (kind === 'part') { if (S.guest) L.tell(); return; } if (kind === 'car' && S.snd) S.snd.horn(carOf(id).horn, null, 0.5); if (kind !== 'trail') S.get([id]); if (S.guest) L.tell(); } });
  // (every picture's held while they're choosing, as the lobby's are: Safari starts a new <img> from nothing unless another has it, and the trails came up empty for a moment. Let go of as a match is made)
  let pix = null; const hold = () => { if (pix || !names().length) return; pix = [...WHO.map(carPic), ...names().map(packed)].map(src => { const i = new Image(); i.src = src; return i; }); };
  const L = { news: '', flips: 0,
    // a button that's to do with this: true, and that's it dealt with
    act(n, v) {
      if (S.state !== 'garage') return false; if (n === 'back') return S.tab === 'cars' && D.back(); if (n === 'car' || (n === 'tab' && v === 'cars')) { D.reset(); D.aim(); return false; }
      if (n === 'tab' && (v === 'trail' || v === 'ball') && S.tab !== 'cars') { S.from = S.tab; S.tab = 'cars'; } return S.tab === 'cars' && D.act(n, v); },
    // your car's page, drawn: true if that's the one that's up. M: js/garage3d.js. sel: the button to be on
    page(M, sel) {
      if (M) G3 = M; if (S.tab !== 'cars') return false; hold(); let r = root(); if (!r) { S.hud.garage(`<div class="dd">${SHELL}</div>`); r = root(); wire(r, D, 'data-a'); } paint(r, D, 'data-a', sel); const w = r.querySelector('.g3b'); if (G3) G3.show(w, stood(S.char, D.see), S.g3); D.aim();
      if (talk.into(w, { who: S.char, G: () => G3, alive: () => S.state === 'garage' && S.tab === 'cars' && !!root(), came: () => arrive(root()) })) wait(r); return true; },
    pad(k) { if (S.tab !== 'cars' || S.state !== 'garage') return false; if (talk.opening() && k !== 'b') { skip(); return true; } return k === 'l1' ? D.step(-1) : k === 'r1' ? D.step(1) : false; },
    roll() { bots.clear(); },      // (the others are in one of theirs, whichever; the same one behind the garage as in the match)
    // everybody in this match: which of their cars it is (c.car) and what comes out of it (c.tr). Nothing sim.js looks at. Back comes which ball
    dress(m) { up = sig(); const i = S.room ? S.info : null; m.cars.forEach((c, s) => { if (!c) return; let l = i ? (i.lk && i.lk[s]) || [1, 0] : s === 0 ? full_(c.id) : bots.get(c.id); if (!l) bots.set(c.id, l = anyLook(c.id)); c.car = carNo(c.id, l[0]); c.tr = trailOf(c.id, l); c.kit = l[2] ? kitted(tidyKit(l[2], c.car)) : null; }); return i ? BALLS[tidyBall(i.bl)].id : myBall(); },
    // ---- in a room: `lk`, ten looks (0: they haven't said yet), and `bl`, the ball, go round with who's sat where (info, net.js); a joiner tells the host theirs (sbR: l. w: that's all it's saying, they aren't ready yet)
    deal(seats, ids) { return { lk: seats.map((p, s) => { const who = ids[s < 5 ? 0 : 1][s % 5]; return !who ? 0 : p ? L.of(p) : anyLook(who); }), bl: Math.max(0, BALLS.findIndex(b => b.id === myBall())) }; },
    of(p) { if (p === net.id) return mine(); const h = H.get(p); return h && h.c === charOf(p) ? h.l : 0; },
    tidy(i) { return { lk: Array.isArray(i.lk) && i.lk.length === 10 ? i.lk.map(look_) : null, bl: tidyBall(i.bl) }; },
    tell(ready) { const l = mine(); if (S.info && S.info.lk && S.me >= 0) S.info.lk[S.me] = l; net.send({ t: 'sbR', to: net.hostId, l, w: ready ? 0 : 1 }); },
    heard(p, q) { const l = look_(q.l) || (q.w ? 0 : [1, 0]); if (!l || !WHO.includes(charOf(p))) return; H.set(p, { c: charOf(p), l }); const s = S.host && S.N && S.info && S.info.lk ? S.N.seats.indexOf(p) : -1; if (s >= 0 && JSON.stringify(S.info.lk[s]) !== JSON.stringify(l)) { S.info.lk[s] = l; due = due || performance.now() + 250; } },
    // before a match is made: everybody's asked what they're in, and given a moment to say, so only what's wanted is got
    async wait(info) { up = ''; pix = null; L.flips = 0; L.news = ''; if (!S.room) return; if (!S.host) L.tell(); const t = performance.now(); while (S.info === info && info.lk && S.N && S.N.seats.some((p, s) => p && !info.lk[s]) && performance.now() - t < 900) await new Promise(r => setTimeout(r, 40)); },
    // (every frame: the host passes on what it's heard; anybody whose match isn't in what it should be makes it again)
    tick() { if (due && performance.now() > due) { due = 0; if (S.host && S.N) S.N.tellAll(); } if (S.room && up && S.info && S.match && sig() !== up) S.again(); },
    full(won, best) { const m = S.match, c = m.cars[S.me]; if (!c || over === m) return; over = m;      // (a match counts once, however often its scoreboard's drawn)
      const B = S.room && !S.host && S.N ? S.N.book : null, t = (B && B[c.slot]) || c.st; rec(); const had = new Set(news());
      // (your numbers, for good: with your username, whoever else was there. js/progress.js; before finish, so what's in the locker from before all this is there without this match in it)
      count('sbp'); if (won) count('sbw'); if (best) count('sbv'); for (const [k, v] of [['sbg', t.goals], ['sba', t.assists], ['sbs', t.saves], ['sbd', t.demos], ['sbb', t.points]]) count(k, v); flush(true); sync();
      const T = news().filter(x => !had.has(x)).map(x => TROPHIES.find(q => q.id === x)).filter(Boolean), r = finish({ who: c.id, won, best, goals: t.goals, saves: t.saves, demos: t.demos, assists: t.assists, flips: L.flips, mode: S.info.opts.mode }); L.news = r.length || T.length ? strip(r, T) : ''; } };
  return L; }

// ---- the box it's drawn in: the garage's window (js/garage3d.js fills it, whatever its size), and the menu
const SHELL = '<div class="g3b"></div><div class="dd-p"></div>'; let on_ = null;
function wire(r, M, A) {
  on_ = { r, M, A }; const up = () => r.style.setProperty('--up', r.offsetTop + 'px'); up(); if (window.ResizeObserver) new ResizeObserver(up).observe(r); r.addEventListener('pointerdown', skip, true); r.addEventListener('input', (e) => { if (e.target.closest && e.target.closest('.dpt')) M.P.typed = e.target.value; }); r.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.closest('.dpt') && e.target.tagName === 'INPUT') { e.preventDefault(); M.act('own', ''); } }); for (const n of ['focusin', 'pointerover']) r.addEventListener(n, (e) => { if (n === 'focusin' || e.pointerType === 'mouse') M.peek(e.target); });
  if (wire.on) return; wire.on = true;
  // (the keys: the arrows go to the nearest button that way, Q and E are the tab before and after, Escape's one page back, and any of them brings the car in at once)
  document.addEventListener('keydown', (e) => { const q = on_; if (!q || !q.r.isConnected) { on_ = null; return; } if (!q.r.offsetWidth || e.ctrlKey || e.metaKey || e.altKey || /INPUT|TEXTAREA|SELECT/.test((e.target && e.target.tagName) || '') || document.body.classList.contains('paused') || document.querySelector('body > .frm, #lb-modal')) return;
    const stop = () => { e.preventDefault(); e.stopImmediatePropagation(); }, way = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right' }[e.key]; if (talk.opening() && e.key !== 'Escape' && e.key !== 'Tab') { skip(); if (way) stop(); return; }
    if (e.key === 'Escape' && q.M.back()) stop(); else if (way) { padMenu(q.r.closest('.pg, .fv-scr') || q.r, way, null, '.dd-p button.sel, .dd-p .go'); stop(); } else if ((e.key === 'q' || e.key === 'e') && q.M.step(e.key === 'q' ? -1 : 1)) stop(); }, true); }

// ---- THE LOBBY'S PAGE of it: whoever you're looking at in the LOCKER
let HOLD = null, of = '', lob = null, G3 = null, anew = 0;
// (every picture's held by an <img> nobody sees: not unpacked, but it's there in the page's first frame when it's wanted)
const hold = (src) => { const i = new Image(); i.src = src; return i.decode ? new Promise(r => { i.onload = i.onerror = () => r(); HOLD.push(i); }) : 0; }; let here = false;
const garage = () => (G3 ? Promise.resolve(G3) : getJs('garage3d.js').then(M => (G3 = M)));
const LOBBY = desk({ a: 'data-lk', who: () => of, g3: () => G3, draw: (sel) => { if (lob && lob.box.isConnected) draw(sel); } });
export function ahead() { if (!HOLD) { HOLD = []; WHO.forEach(id => hold(carPic(id))); } return Promise.all([packIn(), lockCss(), garage().catch(() => {})]).then(async ([ok]) => { if (ok && !here) { here = true; await Promise.all(names().map(k => hold(packed(k)))); } }); }
// (everything the workshop will want off the internet, once nobody else is waiting for anything: js/garage3d.js quiet)
// (the game's own code first, which says what's wanted for the game that's picked: 'this game'. The first go of this began before that had come, on 4G, and Dylan's 3 MB were in front of the pub's food and Tommy: tests/firstgame.test.mjs, the 'menus' part)
export async function quiet(who, off = () => false) { const { after } = await getJs('breath.js'); await new Promise(r => setTimeout(r, 1200)); await after('the title', 'the pages', 'ronnie', 'his food'); await getJs('ahead.js').then(A => A.theGame()).catch(() => {}); await after('this game', 'the people'); if (!off()) (await garage()).quiet(stood(CARS[who] ? who : 'ronnie', '').car); }
export const stand = (who, kit) => (HOLD ? garage().then(M => M.ahead(stood(CARS[who] ? who : 'ronnie', ''), kit)).catch(() => {}) : 0);      // (whoever's stood in the locker: their garage got ready behind them)
export function fresh() { LOBBY.reset(); LOBBY.aim(); talk.out(); }      // (left: it opens on their cars next time)
export function off3(back = false) { if (G3) G3.off(back); }      // (the renderer it's on is going. back: the phone took it, and the page is still up: it's made again)
export function letGo() { HOLD = null; here = false; talk.out(); off3(); }      // (a game's starting: the pictures' <img>s go, the file they came in stays)
export function show(box, kit) { if (here) { put_(box, kit); return; } let did = false; const up = () => { if (!did && box.isConnected) { did = true; put_(box, kit); } }; ahead().then(up, up); setTimeout(up, 3000); }      // (a file of pictures that never comes: the page is there without them)
function put_(box, kit) {
  const who = CARS[kit.who] ? kit.who : 'ronnie'; if (of !== who) { of = who; LOBBY.reset(); } lob = { box, kit }; if (!box.querySelector('.g3b')) { box.className = 'dd'; box.innerHTML = SHELL; wire(box, LOBBY, 'data-lk'); box.addEventListener('gcback', () => LOBBY.back()); box.onclick = (e) => { const b = e.target.closest('[data-lk]'); if (!b) return; const a = b.dataset.lk, i = a.indexOf(':'); LOBBY.act(a.slice(0, i), a.slice(i + 1)); }; }
  draw(); }
function draw(sel) {
  const { box, kit } = lob, e = box.querySelector('.g3b'), alive = () => box.isConnected && box.offsetWidth > 0, k = { lend: kit.stage, chip: kit.chip, keep: true, z: kit.z, alive }; paint(box, LOBBY, 'data-lk', sel); const w = stood(of, LOBBY.see);
  if (G3) G3.show(e, w, k); else { e.insertAdjacentHTML('beforeend', im(w.pic)); const go = () => garage().then(M => { if (e.isConnected) { const q = e.querySelector(':scope > .pc'); if (q) q.remove(); M.show(e, w, k); } }).catch(() => { clearTimeout(anew); anew = setTimeout(() => { if (alive()) go(); }, 4000); }); go(); }      // (it couldn't be had: asked for again for as long as they're looking at the picture)
  LOBBY.aim(); if (talk.into(e, { who: of, G: () => G3, alive, came: () => arrive(lob && lob.box) })) wait(box); }
