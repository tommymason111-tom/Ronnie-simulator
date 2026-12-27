// TOMMY OR JOE ON THE OYSTERFLEET'S LOADING SCREEN (js/loadink.js WHO, whoFor; the owner, 2026-12-23: "Joe can be in the loading screen, this should be random"). Upright phone first:
// - turns: 20 loads by day: both turn up, each load shows exactly one of them, the same one from its first frame to its last, and only that one's picture is fetched;
// - the evening has its own people, neither of them;
// - kept: what's picked (and fetched ahead) for next time is what comes up on the next visit; a page that starts again behind the screen (a newer version) keeps who's up,
//   whatever's picked for next time; if the picked one's picture isn't here yet and the other's is, it's the other, there and then;
// - sizes: Joe's version at every shape of screen: he's the only one that's different, he's all on the screen and clear of the words and the pint, and he's Tommy's size.
// - arena: ROCKET LEAGUE's pictures: in a room with an arena set, only that arena's, named in the heading; on your own they take turns, and the heading names a place only when it's the one you're going to.
// PART=turns,kept,sizes,arena runs some of it, SIZE=844x390 one size. SHOT_DIR= pictures of each size with Joe there.
import fs from 'fs';
import { launch, newPage, checker } from './lib/game.mjs';

const PART = process.env.PART || '', on = (p) => !PART || PART.split(',').includes(p), TWO = /pub_day(_joe)?_[a-z]\.(webp|bin)/;
const SIZES = [[390, 844, 1], [360, 640, 1], [844, 390, 1], [820, 1180, 1], [1180, 820, 1], [720, 780, 1], [1280, 720, 0], [1920, 950, 0], [2560, 970, 0]].filter(s => !process.env.SIZE || process.env.SIZE.split(',').includes(s[0] + 'x' + s[1]));
const up = async (p) => { await p.waitForFunction(() => window.__lsShow && window.LoadArt && window.LoadInk, null, { timeout: 120000 }); await p.evaluate(() => { try { window.bootDone(); } catch (e) {} }); await p.waitForFunction(() => !document.getElementById('boot'), null, { timeout: 20000, polling: 30 }); };
// (every picture of the place that's put on the screen is noted, whenever and by whomever: `up`; and what's asked for: `got`)
async function open(b, [w, h, m], store = {}) {
  const p = await newPage(b, { width: w, height: h, mobile: !!m, dsf: m ? 2 : 1 }); p.got = []; p.on('request', r => { const f = TWO.exec(r.url()); if (f) p.got.push(f[0]); });
  await p.addInitScript(() => { window.__up = []; new MutationObserver((l) => { for (const q of l) for (const n of q.addedNodes) if (n.classList && n.classList.contains('lspic')) __up.push(n.dataset.n || n.src.replace(/^.*\/|\.webp.*$/g, '')); }).observe(document, { childList: true, subtree: true }); });
  await p.route(/js\/main\.js/, r => r.fulfill({ body: '', contentType: 'application/javascript' })); await p.route('**/__plain.html', r => r.fulfill({ body: '<!doctype html>', contentType: 'text/html' }));
  await p.goto('http://game.local/__plain.html'); await p.evaluate((s) => { for (const k in s) (k === 'rs_loadwho' ? sessionStorage : localStorage).setItem(k, s[k]); }, store); p.got.length = 0;
  await p.goto('http://game.local/index.html', { waitUntil: 'commit', timeout: 0 }); await up(p); return p;
}
const PUB = fs.readFileSync(new URL('../js/loadink.js', import.meta.url), 'utf8').match(/pub: \[([^\]]*)\]/)[1].replace(/'/g, '').split(', ').slice(1), BEFORE = (l) => PUB[(PUB.indexOf(l) + PUB.length - 1) % PUB.length];
const DAY = { rs_lsmood: JSON.stringify({ pub: BEFORE('day') }) };      // (what comes before it last time, so it's the day's turn)
const show = (p, day = true) => p.evaluate(async (was) => { localStorage.setItem('rs_lsmood', JSON.stringify({ pub: was })); __up.length = 0; window.__lsShow('pub', 'everyone'); const first = LoadInk.who(), n = LoadInk.on.J.n; await LoadArt.ready(); await new Promise(r => setTimeout(r, 60));
  const who = [...document.querySelectorAll('.lsink .who')].map(e => e.dataset.who); return { first, last: LoadInk.who(), n, mood: LoadInk.mood(), who, up: [...new Set(__up)] }; }, BEFORE(day ? 'day' : 'dusk'));
const away = (p) => p.evaluate(async () => { LoadArt.stop(); document.getElementById('loadscreen').classList.remove('on'); for (let i = 0; i < 100 && LoadInk.leaving; i++) await new Promise(r => setTimeout(r, 50)); });
const both = (who) => who.filter(w => w === 'tommy' || w === 'joe');

async function turns(b, C) {
  const p = await open(b, [390, 844, 1]), n = { tommy: 0, joe: 0 };
  for (let i = 1; i <= 20; i++) {
    p.got.length = 0; const r = await show(p), w = both(r.who); if (w.length === 1) n[w[0]]++; const pic = w[0] === 'joe' ? 'pub_day_joe_a' : 'pub_day_a';
    C.ok(r.mood === 'day' && w.length === 1 && r.who.length === 3 && r.first === w[0] && r.last === w[0], `load ${i}: exactly one of them, the same one all through: ${JSON.stringify(r)}`); C.ok(r.up.join() === pic && r.n === pic, `load ${i}: ${w} there, but the picture's ${r.up}`);
    C.ok(p.got.every(f => f.startsWith(pic + '.')), `load ${i}: fetched ${p.got}, with only ${w} wanted`); await away(p); }
  C.ok(n.tommy && n.joe, `both should turn up over 20 loads: ${JSON.stringify(n)}`); const r = await show(p, false); C.ok(r.mood === 'dusk' && !both(r.who).length && r.n === 'pub_dusk_a', `the evening's its own: ${JSON.stringify(r)}`); await away(p);
  for (const who of ['joe', 'tommy', 'joe']) { await p.evaluate((w) => sessionStorage.setItem('rs_loadwho', w), who); const q = await show(p); C.ok(both(q.who).join() === who, `asked for ${who}: ${q.who}`); await away(p); }
  console.log(`  20 loads: Tommy ${n.tommy}, Joe ${n.joe}`); C.ok(!p.errors.length, 'page errors: ' + [...new Set(p.errors)].slice(0, 3).join(' | ')); await p.context().close();
}

async function kept(b, C) {
  for (const who of ['joe', 'tommy']) { const other = who === 'joe' ? 'tommy' : 'joe', pic = (w) => w === 'joe' ? 'pub_day_joe_a' : 'pub_day_a';
    // picked last time: fetched ahead, and it's what comes up
    let p = await open(b, [390, 844, 1], { ...DAY, rs_lswho: who }); await p.evaluate(() => LoadInk.ahead(0)); await p.waitForFunction(() => LoadInk.kept.some(n => /^pub_day/.test(n)), null, { timeout: 20000 }); await p.waitForTimeout(1500); C.ok(p.got.length && p.got.every(f => f.startsWith(pic(who) + '.')), `${who} picked for next time, fetched ahead: ${p.got}`);
    // (picked again behind its back: the other one now, but it's this one that's here)
    await p.evaluate((w) => localStorage.setItem('rs_lswho', w), other); let r = await show(p); C.ok(both(r.who).join() === who && r.up.join() === pic(who), `${other} picked, only ${who} here: ${JSON.stringify(r)}`); C.ok(await p.evaluate(() => !localStorage.getItem('rs_lswho')), 'the pick is used up once it has been shown');
    // the page starts again behind it, with the other one picked for next time, and even asked for
    p.got.length = 0; await p.evaluate((o) => { localStorage.setItem('rs_lswho', o); sessionStorage.setItem('rs_loadwho', o); sessionStorage.setItem('rs_seamless', JSON.stringify({ place: 'pub', mode: 'everyone', t: Date.now(), label: 'x', hint: 'y', ...LoadInk.now() })); }, other); await p.reload({ waitUntil: 'commit' }); await p.waitForFunction(() => window.__lsShow && window.LoadInk && LoadInk.job, null, { timeout: 60000 });
    r = await p.evaluate(async () => { const a = LoadInk.job.n; if (!LoadInk.on) window.__lsShow('pub', 'everyone'); await LoadArt.ready(); await new Promise(r => setTimeout(r, 60)); return { a, n: LoadInk.on.J.n, up: [...new Set(__up)], who: [...document.querySelectorAll('.lsink .who')].map(e => e.dataset.who) }; });
    C.ok(r.a === pic(who) && r.n === r.a && r.up.join() === r.a && both(r.who).join() === who, `started again behind ${who}: ${JSON.stringify(r)}`); C.ok(p.got.every(f => f.startsWith(pic(who) + '.')), `started again behind ${who}: fetched ${p.got}`);
    C.ok(!p.errors.length, 'page errors: ' + [...new Set(p.errors)].slice(0, 3).join(' | ')); await p.context().close(); }
  console.log('  kept over a visit and a page that starts again');
}

async function arena(b, C) {
  const p = await open(b, [390, 844, 1]), NAME = { dusk: 'THE SALAD BOWL', night: 'THE SALAD BOWL', oyster: 'THE OYSTERFLEET', waterside: 'WATERSIDE' }, AT = { salad: ['dusk', 'night'], oyster: ['oyster'], waterside: ['waterside'] };
  // (room: the room's own setting, 0 to 2 an arena, 3 any of them; mine: the arena you had on last, on your own)
  const load = (room, mine) => p.evaluate(async ([room, mine]) => { const mp = window.ronnieMP, was = [mp.net, mp.RO]; if (room !== null) { mp.net = { connected: true, players: new Map() }; mp.RO = { optNum: () => room }; } if (mine) localStorage.setItem('rs_salad', JSON.stringify({ o: { arena: mine } })); else localStorage.removeItem('rs_salad');
    const next = LoadInk.coming('bowl'); window.__lsShow('bowl', 'salad'); const r = { next, look: LoadInk.mood(), says: document.getElementById('ls-place').textContent.replace(/\u00a0/g, ' ') }; [mp.net, mp.RO] = was; await LoadArt.ready(); return r; }, [room, mine]);
  const all = new Set();
  for (const [room, mine] of [...[0, 1, 2].flatMap(n => [[n, 'waterside'], [n, null]]), ...Array.from({ length: 4 }, () => [3, null]), ...Array.from({ length: 4 }, () => [null, null]), ...Array.from({ length: 4 }, () => [null, 'oyster'])]) {
    const r = await load(room, mine), tag = room === null ? `on your own (${mine || 'nothing picked yet'})` : `in a room set to ${['the Salad Bowl', 'the Oysterfleet', 'Waterside', 'any'][room]}`, set = room === null ? mine || 'salad' : Object.keys(AT)[room]; await away(p);
    C.ok(r.next === r.look, `${tag}: ${r.next} was got ready, ${r.look} came up`); if (room !== null && room < 3) C.ok(AT[set].includes(r.look), `${tag}: the picture's ${r.look}`); else all.add((room === null ? 'own ' : 'any ') + r.look);
    const want = set && AT[set].includes(r.look) ? `${NAME[r.look]} · ROCKET LEAGUE` : 'ROCKET LEAGUE'; C.ok(r.says === want, `${tag}, the ${r.look} picture: the heading says ${r.says} (${want} wanted)`); }
  C.ok(all.size === 8, `all four pictures should take turns, on your own and in a room set to any of them: ${[...all].join(', ')}`); console.log('  the arenas: the room\'s own when it\'s set, taking turns otherwise'); C.ok(!p.errors.length, 'page errors: ' + [...new Set(p.errors)].slice(0, 3).join(' | ')); await p.context().close();
}

async function sizes(b, C) {
  for (const sz of SIZES) { const [w, h] = sz, tag = `${w}x${h}`, p = await open(b, sz, DAY), R = {};
    for (const who of ['tommy', 'joe']) { await p.evaluate((w) => sessionStorage.setItem('rs_loadwho', w), who); await show(p); await p.waitForTimeout(250);
      R[who] = await p.evaluate((who) => { const box = (e) => { const r = e.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom].map(Math.round); }, ls = document.getElementById('loadscreen'), q = {}; for (const c of ['lst', 'lsp', 'lsbar', 'lsh']) { const e = ls.querySelector('.' + c), g = document.createRange(); g.selectNodeContents(e); q[c] = box(c === 'lsbar' ? e : g); }
        return { q, shape: LoadInk.on.J.shape, me: box(ls.querySelector(`.who[data-who="${who}"]`)), rest: LoadInk.on.J.parts.filter(p => p.k === 'who' && !p.n.startsWith(who)).map(p => [p.n, p.x, p.y, p.w, p.h].join()).join(' ') }; }, who);
      if (who === 'joe' && process.env.SHOT_DIR) await p.screenshot({ path: `${process.env.SHOT_DIR}/joe_${tag}.png` }); await away(p); }
    const { tommy: T, joe: J } = R, [l, t, r, bt] = J.me; C.ok(J.rest === T.rest && J.shape === T.shape, `${tag}: somebody else moved: ${J.rest} (with Tommy: ${T.rest})`);
    C.ok(l >= 0 && t >= 0 && r <= w && bt <= h, `${tag}: Joe's cut off (${J.me})`); for (const c in J.q) { const q = J.q[c], e = c === 'lsbar' ? (q[3] - q[1]) * 0.3 : 2; C.ok(!(l < q[2] - e && r > q[0] + e && t < q[3] - 1 && bt > q[1] + 1), `${tag}: Joe's in the way of .${c} (${J.me}, ${q})`); }
    const k = (bt - t) / (T.me[3] - T.me[1]); C.ok(Math.abs(bt - T.me[3]) <= 3 && Math.abs((l + r - T.me[0] - T.me[2]) / 2) < (T.me[2] - T.me[0]) * 0.2 && k > 0.93 && k < 1.07, `${tag}: Joe isn't on Tommy's spot at Tommy's size (${J.me}, Tommy ${T.me})`);
    console.log(`  ${tag} (${J.shape}): Joe ${J.me}, Tommy ${T.me}`); C.ok(!p.errors.length, `${tag}: page errors ` + p.errors.slice(0, 2).join(' | ')); await p.context().close(); }
}

export default async function () {
  const C = checker('loadwho'), b = await launch();
  try { if (on('turns')) await turns(b, C); if (on('kept')) await kept(b, C); if (on('sizes')) await sizes(b, C); if (on('arena')) await arena(b, C); } finally { await b.close(); }
  return C.fails;
}
