// WHAT YOU'VE DONE, FOR GOOD: what the gun camos (js/camos.js) and the trophies (js/trophies.js) are earned with. One small
// record per username. No pictures and no page in here.
//   the counting   only what the game itself saw happen: js/awards.js track (bites, tellies, fights...), and Search & Destroy's own
//                  news from the host of who killed who with what (js/snd.js: gunKill, gunBomb, gunRound), and how a game ended
//                  (gameDone, count). Never in developer mode or with fake players about (js/stats.js devLike). No number goes up by
//                  more in a game than a game can hold (KEYS, GUN_MAX)
//   the record     { n: { bites: 12, ... }, g: { ketchup: [kills, headshots, lives with two or more, rounds won with a kill in, bombs
//                  planted or defused, most in one life], ... }, w: { ketchup: 'stout' } (the camo on each gun), wt: { ketchup: when }, p, b }
//                  Nothing is saved about what's been unlocked: it's worked out from the numbers, so it can't be made up on its own,
//                  or lost. wt: when each gun's camo was put on
//   where it's kept  on the device at once (localStorage rs_rec, one for each account that's played on it, by its friends id; '':
//                  before there was a username, which goes to the first one signed in), and, once the server takes it (its heartbeat
//                  says rec: 1), with your USERNAME: server/worker.js REC, beside PLAYER STATS. What goes up is only what's been
//                  done since last time (p, waiting; b, sent and not answered yet, as batch q of this visit, d), and it's added to what's
//                  there: two phones on one name add up, a batch sent twice counts once, and nobody's numbers ever go down. What
//                  the server won't have yet goes back in p. A server that doesn't know about it is never asked, and nobody's
//                  told. At a game's end, or a camo's put on, 45 seconds apart; else every five minutes
//   what's new     RSUI.notify, the 'trophy' class: at the top, clear of everything, and never while an attack's scene is on
// Tests: tests/trophies.test.mjs
import { devLike } from './stats.js';
import { TROPHIES, TIERS, FIRST } from './trophies.js';

// each number: [the most it can ever be, the most in one game, 1: it's a best, not a total]. (server/worker.js REC has the same
// names and tops, and how fast each can go up: tests/trophies.test.mjs holds the two together)
export const KEYS = {
  bites: [1e6, 3000], combo: [500, 500, 1], size: [10, 10, 1], veg: [1e5, 500], drinks: [2e5, 800], tvs: [2e4, 100], tommy: [1e5, 500], walk: [5e7, 15000], squad: [1e5, 1],
  runpub: [1e5, 1], served: [5e5, 300], carded: [5e4, 60], fights: [5e4, 60], night: [5000, 5000, 1], sneak: [1e5, 400], raid: [1e5, 300], busted: [1e4, 10],
  ko: [5e4, 20], trolley: [200000, 200000, 1], score: [6000, 6000, 1], eatw: [1e5, 1], impw: [1e5, 1], impi: [1e5, 1], jobs: [1e5, 40],
  hid: [5e4, 12], finds: [1e5, 60], phw: [1e5, 1], bossw: [1e5, 1], pl: [5e4, 20], df: [5e4, 20],
  fvp: [1e5, 1], fvw: [1e5, 1], fvg: [1e5, 30], fva: [1e5, 30], fvm: [1e5, 40], fvs: [1e5, 60],      // (KICK ABOUT: matches, wins, goals, assists, megs, saves)
  ggp: [1e5, 1], ggw: [1e5, 1], ggs: [1e6, 120], ggb: [1e5, 40],      // (GUN GAME: games, wins, guns earned, batted)
  sbp: [1e5, 1], sbw: [1e5, 1], sbg: [1e5, 30], sba: [1e5, 30], sbs: [1e5, 40], sbd: [1e5, 40], sbv: [1e5, 1], sbb: [3000, 3000, 1], sbq: [7, 7, 1],      // (ROCKET LEAGUE: matches, wins, goals, assists, saves, write-offs, driver of the match; the most points in one; golds in practice)
  plat: [1, 1, 1] };      // (1: they've had the platinum, for good)
// (numbers that came after the server did, and which of its versions, its heartbeat's `rec`, first takes them. One that's older would say yes
// and drop them, so till then they stay here, waiting, and nobody's told)
const SINCE = { fvp: 2, fvw: 2, fvg: 2, fva: 2, fvm: 2, fvs: 2, plat: 2, sbp: 3, sbw: 3, sbg: 3, sba: 3, sbs: 3, sbd: 3, sbv: 3, sbb: 3, sbq: 3, ggp: 4, ggw: 4, ggs: 4, ggb: 4 }, serverRec = () => { const s = window.RSFriends && window.RSFriends.state; return (s && s.recV) || 1; }, takes = (k) => !(SINCE[k] > serverRec());
const goes = (x) => ({ n: Object.fromEntries(Object.entries(x.n).filter(([k]) => takes(k))), g: x.g }), stays = (x) => ({ n: Object.fromEntries(Object.entries(x.n).filter(([k]) => !takes(k))), g: {} });
export const GUN_MAX = [1e5, 1e5, 5e4, 5e4, 5e4, 20];
const TRACK = { bites: 'bites', combo: 'combo', size: 'size', veg: 'veg', drinks: 'drinks', tvs: 'tvs', tommy: 'tommy', walk: 'walk', served: 'served', carded: 'carded', fights: 'fights', ko: 'ko',
  dnSneak: 'sneak', dnRaid: 'raid', dnBusted: 'busted', sdPlants: 'pl', sdDefuses: 'df' };

// ---------------------------------------------------------------- THE GUNS. Six of the mates' camos on each, mixed so all sixteen
// are about, in the order they're earned; then GOLD (all six and a harder set) and DARK MATTER (GOLD on all thirteen)
export const LADDER = {
  ketchup: ['stout', 'tall', 'eleven', 'cheese', 'bubbles', 'worm'], brown: ['jig', 'unbox', 'scrum', 'tail', 'lake', 'turkey'], mustard: ['tail', 'cabinet', 'rage', 'greens', 'eleven', 'chester'],
  cheese: ['cheese', 'bubbles', 'jig', 'turkey', 'unbox', 'scrum'], beans: ['scrum', 'lake', 'stout', 'worm', 'tall', 'cabinet'], monstor: ['greens', 'rage', 'worm', 'cabinet', 'chester', 'jig'],
  baguette: ['tall', 'turkey', 'greens', 'lake', 'scrum', 'bubbles'], sausage: ['lake', 'eleven', 'unbox', 'stout', 'tail', 'cheese'], gravy: ['cheese', 'greens', 'chester', 'jig', 'rage', 'tall'],
  scotch: ['unbox', 'cabinet', 'stout', 'worm', 'eleven', 'turkey'], rpg: ['rage', 'bubbles', 'tail', 'chester', 'lake', 'greens'], flamer: ['worm', 'chester', 'turkey', 'rage', 'scrum', 'tail'],
  xbow: ['eleven', 'stout', 'cabinet', 'unbox', 'jig', 'bubbles'] };
export const GUN_IDS = Object.keys(LADDER);
const METAL = ['gold', 'darkmatter'];
export const camosOf = (gun) => [...(LADDER[gun] || []), ...METAL];
export const GUN_SAY = { ketchup: '9MM PISTOL', brown: 'MACHINE PISTOL', mustard: 'REVOLVER', cheese: 'SMG', beans: 'PUMP SHOTGUN', monstor: 'ASSAULT RIFLE', baguette: 'BATTLE RIFLE', sausage: 'SNIPER RIFLE',
  gravy: 'MINIGUN', scotch: 'GRENADE LAUNCHER', rpg: 'RPG-7', flamer: 'FLAMETHROWER', xbow: 'CROSSBOW' };      // (js/sndreal.js REAL's names, here so the menus needn't fetch the guns: the test holds them together)
// (the slow and the awkward ones ask for a bit less. The two that go bang can't hit anybody in the head)
const SOFT = { scotch: 0.6, rpg: 0.6, xbow: 0.7, flamer: 0.7, sausage: 0.8, gravy: 0.8, mustard: 0.8 }, BANG = { scotch: 1, rpg: 1 };
const K = 0, H = 1, D = 2, R = 3, B = 4, L = 5;
const SAY = [(n) => `Get ${n} kills`, (n) => `Get ${n} headshots`, (n) => `Two kills in one life, ${n} times`, (n) => `Win ${n} rounds you get a kill in`, (n) => `Plant or defuse ${n} times with it out`, (n) => `${n} kills in one life`];
// (the first one comes inside a game or two; the mates' six in an evening or two on one gun; GOLD on all thirteen takes weeks)
const tasksOf = (gun) => { const s = SOFT[gun] || 1, n = (x) => Math.max(1, Math.round(x * s)), bang = BANG[gun];
  return { six: [[K, 3], [K, n(15)], bang ? [R, 3] : [H, n(6)], [D, n(5)], [R, n(10)], [B, 3]], gold: [[K, n(100)], bang ? [R, 20] : [H, n(35)], [L, bang ? 3 : 4]] }; };
const TASKS = Object.fromEntries(GUN_IDS.map(g => [g, tasksOf(g)]));

const num = (v, top) => (Number.isFinite(v) && v > 0 ? Math.min(Math.floor(v), top) : 0);
const own = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
const blank = () => ({ n: {}, g: {}, w: {}, wt: {} });
// anything that says it's a record (off this device, or the server's) -> one that is
const nums = (r) => { const o = { n: {}, g: {} }; if (!r || typeof r !== 'object') return o;
  for (const k in KEYS) { const v = num(r.n && r.n[k], KEYS[k][0]); if (v) o.n[k] = v; }
  for (const g of GUN_IDS) { const a = r.g && r.g[g]; if (!Array.isArray(a)) continue; const b = GUN_MAX.map((m, i) => num(a[i], m)); if (b.some(Boolean)) o.g[g] = b; } return o; };
export function clean(r) {
  const o = { ...blank(), ...nums(r) }; if (!r || typeof r !== 'object') return o;
  for (const g of GUN_IDS) { const t = num(r.wt && r.wt[g], 9e15); if (t) o.wt[g] = t; if (r.w && typeof r.w === 'object' && own(r.w, g) && camosOf(g).includes(r.w[g])) o.w[g] = r.w[g]; }      // (one it hasn't got, or that's been taken out of the game since, SILVER: none on it)
  return o;
}
// b's numbers go on top of a's: added up; a best in one game (or one life), the higher
export function add(a, b) {
  for (const k in b.n) a.n[k] = KEYS[k][2] ? Math.max(a.n[k] || 0, b.n[k]) : Math.min(KEYS[k][0], (a.n[k] || 0) + b.n[k]);
  for (const g in b.g) { const x = a.g[g] || [0, 0, 0, 0, 0, 0]; a.g[g] = x.map((v, i) => (i === L ? Math.max(v, b.g[g][i]) : Math.min(GUN_MAX[i], v + b.g[g][i]))); } return a;
}
// the camo on each gun: the one put on last, whichever of the two that is
const wear = (a, b) => { for (const g in b.wt) if (b.wt[g] > (a.wt[g] || 0)) { a.wt[g] = b.wt[g]; if (b.w[g]) a.w[g] = b.w[g]; else delete a.w[g]; } return a; };
const some = (x) => !!x && (Object.keys(x.n).length > 0 || Object.keys(x.g).length > 0);
// one as it's kept on the device: with what the server's still to have (all of it, if it doesn't say)
const kept = (j) => { const r = clean(j); r.p = j && j.p ? nums(j.p) : nums(r); const b = j && j.b; if (b && /^[a-z0-9]{8}$/.test(b.d) && num(b.q, 1e9)) r.b = { ...nums(b), d: b.d, q: b.q }; r.ed = j && (j.ed & 3) || 0; return r; };

// ---------------------------------------------------------------- what a record has earned
const gunNums = (r, g) => r.g[g] || [0, 0, 0, 0, 0, 0], did = (a, [i, n]) => a[i] >= n;
const sixOf = (r, g) => TASKS[g].six.filter(t => did(gunNums(r, g), t)).length, goldOn = (r, g) => sixOf(r, g) === 6 && TASKS[g].gold.every(t => did(gunNums(r, g), t));
const golds = (r) => GUN_IDS.filter(g => goldOn(r, g)).length;
// a camo on a gun: { got, list: [{ say, have, need }] }, or null if that gun hasn't one
export function camoState(gun, id, r = rec()) {
  if (!own(LADDER, gun)) return null; const T = TASKS[gun], a = gunNums(r, gun), line = ([i, n]) => ({ say: SAY[i](n), have: Math.min(n, a[i]), need: n }), i = LADDER[gun].indexOf(id), six = sixOf(r, gun);
  if (i >= 0) return { got: did(a, T.six[i]), list: [line(T.six[i])] };
  if (id === 'gold') return { got: goldOn(r, gun), list: [...(six < 6 ? [{ say: "Get all six mates' camos first", have: six, need: 6 }] : []), ...T.gold.map(line)] };
  if (id === 'darkmatter') { const n = golds(r); return { got: n === GUN_IDS.length, list: [{ say: `GOLD on all ${GUN_IDS.length} guns`, have: n, need: GUN_IDS.length }] }; }
  return null;
}
export const gunCount = (gun, r = rec()) => camosOf(gun).filter(id => camoState(gun, id, r).got).length;
// a trophy: { got, have, need }
function sums(r) {
  const A = Object.values(r.g), s = (i) => A.reduce((t, a) => t + a[i], 0), g = golds(r);
  return { kills: s(K), heads: s(H), life: Math.max(0, ...A.map(a => a[L])), camos: GUN_IDS.reduce((t, x) => t + sixOf(r, x), 0), golds: g, dark: g === GUN_IDS.length ? 1 : 0 };
}
export function trophies(r = rec()) {
  const S = sums(r); let all = 0; return TROPHIES.map(t => { const v = t.key === 'all' ? all : own(S, t.key) ? S[t.key] : r.n[t.key] || 0, got = v >= t.n; if (got) all++; const kept = t.key === 'all' && !got && !!r.n.plat; return { ...t, got: got || kept, have: kept ? t.n : Math.min(v, t.n), need: t.n }; });
}
// the platinum, written down the moment it's got. A record from before it was (r.ed: 1 this device's own has been looked at, 2 the server's first word too)
// counts with the ones there were then: nobody loses it because there's more to get now
function platinum(r, bit) {
  const L = trophies(r), old = bit && !(r.ed & bit) && FIRST.every(id => L.some(t => t.id === id && t.got)); if (bit && !(r.ed & bit)) { r.ed |= bit; dirty = true; }
  if (!r.n.plat && (old || L.find(t => t.key === 'all').got)) { r.n.plat = 1; r.p.n.plat = 1; dirty = true; } }
// everything earned, as names: 'telly', 'ketchup:stout'
const earned = (r) => new Set([...trophies(r).filter(t => t.got).map(t => t.id), ...GUN_IDS.flatMap(g => camosOf(g).filter(id => camoState(g, id, r).got).map(id => g + ':' + id))]);

// ---------------------------------------------------------------- the record on this device
const KEY = 'rs_rec'; let store = null, me = null, has = null, ver = 0, dirty = false, savedAt = 0;
// (whose it is: the account that's signed in, once it has its name)
const idNow = () => { try { const c = localStorage.getItem('rs_uname') && !localStorage.getItem('rs_uname_want') ? localStorage.getItem('rs_fcode') || '' : ''; return /^[A-Z0-9]{6}$/.test(c) ? c : ''; } catch (e) { return ''; } };
// ROCKET LEAGUE was counted on the device alone at first, for its locker (js/salad/garage.js): what was in there before this goes in, once, and every match since is counted in both.
// The mark's its own key and it's made first, so if anything goes wrong in between they're lost, never counted twice, and an older version of the game can't rub it out
function before() { try { if (localStorage.getItem('rs_sbin')) return null; localStorage.setItem('rs_sbin', '1'); if (localStorage.getItem('rs_sbin') !== '1') return null; const t = (JSON.parse(localStorage.getItem('rs_salad_locker') || '{}') || {}).t || {}; return nums({ n: { sbp: t.m, sbw: t.w, sbg: t.g, sbs: t.s, sbd: t.d, sba: t.a, sbv: t.v } }); } catch (e) { return null; } }
function load() {
  if (!store) { store = { v: 1, by: {} }; try { const j = JSON.parse(localStorage.getItem(KEY) || 'null'); if (j && j.v === 1 && j.by && typeof j.by === 'object') for (const k of Object.keys(j.by).slice(0, 20)) if (/^([A-Z0-9]{6})?$/.test(k)) store.by[k] = kept(j.by[k]); } catch (e) {} }
  const id = idNow(); if (id === me && has) return;
  if (!store.by[id]) store.by[id] = kept(); { const x = before(); if (some(x)) { add(store.by[id], x); add(store.by[id].p, x); dirty = true; } }
  // (played before anybody had signed in here: what was done is added to the first one who does)
  if (id && store.by['']) { const r = store.by[id], x = store.by['']; platinum(x, 1); add(r, x); add(r.p, x.p); wear(r, x); delete store.by['']; dirty = true; }
  platinum(store.by[id], 1); me = id; has = earned(store.by[id]); ver++; ask = true; if (dirty) save();
}
export function rec() { load(); return store.by[me]; }
// (the best somebody's done in one game, on whatever device: 'score', 'trolley'...)
export const bestOf = (k) => { try { return rec().n[k] || 0; } catch (e) { return 0; } };
export const version = () => { load(); return ver; };
function save() { dirty = false; savedAt = performance.now(); try { localStorage.setItem(KEY, JSON.stringify(store)); } catch (e) {} }
// the numbers have changed: anything new earned? (quiet: they came from the server, already earned on another phone)
function changed(quiet) {
  platinum(store.by[me], 0); ver++; dirty = true; const now = earned(store.by[me]), fresh = [...now].filter(x => !has.has(x)); has = now;
  if (fresh.length && !quiet) { tell(fresh); try { const l = [...new Set([...news(), ...fresh])].slice(-80); localStorage.setItem('rs_recnew', JSON.stringify(l)); } catch (e) {} }
  if (quiet || fresh.length || performance.now() - savedAt > 5000) save(); dispatchEvent(new Event('rs-rec'));
}
// (what's been got and not looked at yet: the pages mark them NEW)
export function news() { try { const l = JSON.parse(localStorage.getItem('rs_recnew') || '[]'); return Array.isArray(l) ? l.filter(x => typeof x === 'string' && (!x.includes(':') || GUN_IDS.some(g => x.startsWith(g + ':') && camosOf(g).includes(x.slice(g.length + 1))))) : []; } catch (e) { return []; } }
export function seen(f) { const l = news(), k = l.filter(x => !f(x)); try { if (JSON.stringify(k) !== localStorage.getItem('rs_recnew') && localStorage.getItem('rs_recnew')) localStorage.setItem('rs_recnew', JSON.stringify(k)); } catch (e) {} }

// ---------------------------------------------------------------- the counting
let pend = {}, guns = {}, game = {}, last = 0, life = {};
export function newGame() { flush(); game = {}; life = {}; }      // (js/awards.js resetAwards: a game's starting)
export function count(k, n = 1) { if (!own(KEYS, k) || !(n > 0)) return; pend[k] = KEYS[k][2] ? Math.max(pend[k] || 0, n) : (pend[k] || 0) + n; if (k !== 'walk' && performance.now() - last > 1000) flush(); }
export const heard = (k, n) => { if (own(TRACK, k)) count(TRACK[k], n); };      // (from js/awards.js track)
const gun = (g) => (own(LADDER, g) ? guns[g] || (guns[g] = [0, 0, 0, 0, 0, 0]) : null);
// a kill of mine, by the host's word. rk: how many that is this round (there's one life in a round)
export function gunKill(g, hs, rk) { const a = gun(g); if (!a) return; if (!(rk > 1)) life = {}; const n = life[g] = (life[g] || 0) + 1; a[K]++; if (hs) a[H]++; if (n === 2) a[D]++; a[L] = Math.max(a[L], n); flush(); }
export function gunBomb(g) { const a = gun(g); if (a) { a[B]++; flush(); } }
export function gunRound(won) { if (won) for (const g in life) { const a = gun(g); if (a) a[R]++; } life = {}; flush(true); }
// a game that ends with the receipt (js/main.js gameOver), on every player's own device: d, the director
export function gameDone(d) {
  try {
    const m = String(d.fullMode || d.mode || ''), won = d.boss && d.boss.result && d.boss.result.won && !d.boss.be.mine;
    if (m === 'everyone') count('squad'); else if (/^runpub/.test(m)) { count('runpub'); if (d.runpub) count('night', d.runpub.money); } else if (m === 'boss') { if (won) count('bossw'); }
    else if (m === 'sweep') { if (d.sweep) count('trolley', d.sweep.total); } else if (/^bulkoff/.test(m)) count('score', d.stats && d.stats.bulk);
  } catch (e) { console.warn('progress', e); }
  flush(true); sync();
}
// what's waiting goes in the record, no more of anything than a game can hold
export function flush(now) {
  last = performance.now(); const P = pend, G = guns; pend = {}; guns = {}; let any = false;
  if ((Object.keys(P).length || Object.keys(G).length) && !devLike()) {
    const r = rec(), D = { n: {}, g: {} };
    for (const k in P) { const [top, most, best] = KEYS[k]; if (best) { const v = num(P[k], Math.min(top, most)); if (v > (r.n[k] || 0)) { D.n[k] = v; any = true; } continue; }
      const v = num(P[k], Math.max(0, most - (game[k] || 0))); if (P[k] > v && P[k] - v < 1) pend[k] = P[k] - v; if (!v) continue; game[k] = (game[k] || 0) + v; D.n[k] = v; any = true; }      // (part of a metre: kept for next time)
    for (const g in G) { D.g[g] = G[g]; any = true; }
    add(r, D); add(r.p, D);
  }
  if (any) changed(); if (now && dirty) save();
}
addEventListener('pagehide', () => flush(true)); document.addEventListener('visibilitychange', () => { if (document.hidden) flush(true); });

// ---------------------------------------------------------------- the camo on a gun
// (developer mode: every one of them's open, to look at)
export const camoGot = (gun, id) => { const s = camoState(gun, id); return !!s && (s.got || devLike()); };
let wornV = -1, worn = {};
export function camoWorn(gun) { load(); if (wornV !== ver) { wornV = ver; worn = {}; } if (!own(worn, gun)) { const id = rec().w[gun]; worn[gun] = id && camoGot(gun, id) ? id : null; } return worn[gun]; }
export function putOn(gun, id) { const r = rec(); if (!own(LADDER, gun) || (id && !camoGot(gun, id))) return false; if (id) r.w[gun] = id; else delete r.w[gun]; r.wt[gun] = Date.now(); ask = true; ver++; save(); sync(); return true; }

// ---------------------------------------------------------------- said on the screen
const NAMES = {}; export const nameCamos = (list) => { for (const c of list) NAMES[c.id] = c.name; };      // (js/camos.js has their names)
function tell(L) {
  if (document.body && document.body.classList.contains('fives')) return;      // (KICK ABOUT's own screen has the score where these come up: it says so at full time, js/fives/index.js)
  const U = window.RSUI; if (!U || !U.notify) return; const T = Object.fromEntries(TROPHIES.map(t => [t.id, t]));
  for (const x of L) { const [a, b] = x.split(':');
    if (b) U.notify(NAMES[b] || b.toUpperCase(), { cls: 'trophy', key: 'got:' + x, sub: `New camo: ${GUN_SAY[a]}. It's in the locker`, icon: 'target', tier: b === 'gold' ? 'g' : b === 'darkmatter' ? 'd' : 'c' });
    else U.notify(T[a].name, { cls: 'trophy', key: 'got:' + x, sub: `${TIERS[T[a].tier]} TROPHY: ${T[a].how}`, icon: 'trophy', tier: T[a].tier, pri: T[a].tier === 'p' ? 1 : 0 }); }
}

// ---------------------------------------------------------------- the server: what's been done since last time goes up, and the
// lot comes back. Only with a username, only once it's said it takes them, and not more than once every 45 seconds
// (ask: there's something to ask or say even with nothing waiting: just signed in, or a camo's put on)
const VISIT = Array.from(crypto.getRandomValues(new Uint8Array(8)), x => 'abcdefghijklmnopqrstuvwxyz234567'[x & 31]).join('');
let batch = 0, ask = true, busy = null, at = -1e9, againT = 0;
const ready = () => { const F = window.RSFriends; return !!(F && F.api && F.state && F.state.rec && F.state.me && F.state.me.u && F.state.id && F.state.id === idNow() && !devLike()); };
export async function sync(slow) {
  if (!ready()) return false; const r = rec(); if (!some(goes(r.p)) && !r.b && !ask) return true;
  const wait = (slow ? 300000 : 45000) - (performance.now() - at); if (slow && wait > 0) return false; if (busy || wait > 0) { if (!againT) againT = setTimeout(() => { againT = 0; sync(); }, Math.max(1000, wait)); return false; }
  return send(r);
}
// now, whatever the time (signing in, and before somebody else does: js/friends.js)
export async function push() { flush(true); if (busy) await busy; return ready() ? send(rec()) : false; }
function send(r) {
  busy = (async () => {
    at = performance.now(); ask = false; const same = () => store.by[me] === r;
    if (!r.b && some(goes(r.p))) { r.b = { ...goes(r.p), d: VISIT, q: ++batch }; r.p = stays(r.p); save(); }      // (kept, with its number, before it's sent: if the answer never comes it's the same batch again)
    const j = await window.RSFriends.api({ a: 'rec', ...(r.b || {}), w: r.w, wt: r.wt }); if (!j || !j.ok || !j.r) { if (same()) ask = true; return false; }
    const no = [...(Array.isArray(j.no) ? j.no : []), ...(r.b ? Object.keys(r.b.n).filter(k => !takes(k)) : [])], was = JSON.stringify([r.n, r.g, r.w]), T = clean(j.r);
    if (r.b) { if (no.includes('all')) add(r.p, r.b); else for (const o of ['n', 'g']) for (const k of no) if (own(r.b[o], k)) add(r.p, { n: {}, g: {}, [o]: { [k]: r.b[o][k] } }); delete r.b; }
    add(T, r.p); r.n = T.n; r.g = T.g; wear(r, T); platinum(r, 2); if (same() && JSON.stringify([r.n, r.g, r.w]) !== was) changed(true); else save(); return true;
  })().catch(() => false).finally(() => { busy = null; });
  return busy;
}
window.RSProgress = { push };
addEventListener('rs-friends', () => { if (me !== null && idNow() !== me) { load(); dispatchEvent(new Event('rs-rec')); } sync(true); });
