// JOE, the 16th character: Aidan O and Connor's little brother. He's in every list the others are in; his lines are about
// the worm, Liverpool, the Scouts, Morrisons and his brothers, with no song words in them; his attack (THE WORM) lands, holds
// you while he does his own emote, and lets you go; every picker fits sixteen on an upright phone with nothing overlapping
// or cut off; and a squad face the server doesn't know yet (before it's updated) is kept, not lost.
import { launch, newPage, startGame, sleep, checker, ROOT } from './lib/game.mjs';
import fs from 'fs';
import path from 'path';

const read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');
// (nothing cut off, off the side, or on top of another: the cards of a picker)
const FIT = (sel) => { const m = [...document.querySelectorAll(sel)], bad = [], R = m.map(e => e.getBoundingClientRect());
  m.forEach((e, i) => { const r = R[i], n = e.textContent.trim().slice(0, 14); if (r.width < 20) bad.push(n + ' not showing'); if (r.left < 0 || r.right > innerWidth) bad.push(n + ' off the side');
    for (const t of [e, ...e.querySelectorAll('b, .atk')]) if (t.scrollWidth > t.clientWidth + 2 && getComputedStyle(t).overflow !== 'visible') bad.push(n + ' cut off');
    for (const t of e.querySelectorAll('b, .atk')) { const q = t.getBoundingClientRect(); if (q.left < r.left - 1 || q.right > r.right + 1 || q.bottom > r.bottom + 1) bad.push(n + ' spills out'); }
    for (let j = i + 1; j < R.length; j++) { const q = R[j]; if (r.left < q.right - 1 && q.left < r.right - 1 && r.top < q.bottom - 1 && q.top < r.bottom - 1) bad.push(n + ' / ' + m[j].textContent.trim().slice(0, 14)); } });
  return { n: m.length, bad }; };

export default async function () {
  const C = checker('joe'), dir = process.env.SHOT_DIR;
  // 1. the words
  const sq = read('js/squad.js'), at = sq.indexOf('\n  joe: {'), block = sq.slice(at, sq.indexOf('\n  ben: {', at)), ml = read('js/modelines.js'), a2 = ml.indexOf('\n  joe: {'), mine = ml.slice(a2, ml.indexOf('\n  tommy: {', a2));
  C.ok(at > 0 && a2 > 0, 'Joe isn\'t in squad.js or modelines.js');
  const said = [...(block + mine).matchAll(/'((?:[^'\\]|\\.)+)'/g)].map(m => m[1]).filter(s => s.length > 20 && !/\.\/assets|^#/.test(s));
  C.ok(said.length >= 40, `Joe has only ${said.length} lines`);
  for (const [n, re] of [['the worm', /worm/i], ['Liverpool', /liverpool|reds/i], ['the Scouts', /scouts|badge/i], ['Morrisons', /morrisons|aisle|yellow sticker/i], ['his brothers', /aidan|connor/i]]) C.ok(said.filter(s => re.test(s)).length >= 2, `Joe hardly mentions ${n}`);
  for (const s of said) C.ok(!/walk alone|walk on, walk on|golden sky/i.test(s) && !/chonk/i.test(s), 'not allowed in his lines: ' + s);
  C.ok(/name: 'Joe'/.test(block) && /body: \{ h: 1\.68\b/.test(block), 'his name or height (1.68, the same as Tommy) is wrong');
  for (const id of ['aidan', 'connor']) { const i = sq.indexOf(`\n  ${id}: {`); C.ok(/\bJoe\b/.test(sq.slice(i, sq.indexOf('\n  },\n', i))), `${id} never mentions his little brother`); }
  // every colour in the squad is somebody's own
  const cols = [...sq.matchAll(/\n    name: '[^']+', color: '(#\w+)'/g)].map(m => m[1].toLowerCase()); C.ok(cols.length >= 15 && new Set(cols).size === cols.length, 'two of the squad share a colour: ' + cols.join(' '));
  // 2. the lists
  const faces = (f) => (read(f).match(/const FACES = \[([^\]]+)\]/) || ['', ''])[1];
  C.ok(faces('js/friends.js').includes("'joe'") && faces('js/friends.js') === faces('server/worker.js') && faces('js/friends.js').split(',').length === 16, 'the profile faces: not the same sixteen in the game and the server');
  C.ok(/joe: '/.test(read('js/snd.js')) && /'joe'/i.test(read('js/fakeplayers.js')) && /'visit:'|joeFilm\(present/.test(read('js/datenight.js')), 'missing from Search & Destroy, the fake players or Date Night');
  C.ok(/n: 'Joe'[^\n]*worm/i.test(read('js/menu.js')), 'no MEET THE SQUAD card for Joe');

  const b = await launch();
  try {
    // 3. the pickers, on a phone held upright
    const m = await newPage(b, { width: 390, height: 844, mobile: true }), ev = (f, a) => m.evaluate(f, a);
    // (a server from before Joe: it knows fifteen faces, and says 'bad' to his)
    let srvPic = 'ink:tommy', knows = false; const asked = [];
    await m.route(/\/fr$/, r => { const q = JSON.parse(r.request().postData() || '{}'), out = (o, st = 200) => r.fulfill({ status: st, body: JSON.stringify(o), contentType: 'application/json', headers: { 'Access-Control-Allow-Origin': '*' } });
      if (q.a === 'face') { asked.push(q.f); if (q.f === 'joe' && !knows) return out({ error: 'bad' }, 400); srvPic = 'ink:' + q.f; return out({ ok: 1, pic: srvPic }); }
      return out({ ok: 1, id: 'MMMMMM', now: Date.now(), me: { u: 'joe_fan', pic: srvPic, next: 0 }, friends: [], inq: [], out: [], bl: [], inv: [], nt: [] }); });
    await m.goto('http://game.local/index.html?x=1', { timeout: 120000, waitUntil: 'domcontentloaded' }); await sleep(3000);
    await ev(() => document.querySelector('[data-go="squad"]').click()); await sleep(900);
    let f = await m.evaluate(FIT, '#roster .mate'); C.ok(f.n === 16 && !f.bad.length, `MEET THE SQUAD: ${f.n} cards, ${f.bad.slice(0, 4).join(' | ')}`);
    await ev(() => { const c = [...document.querySelectorAll('#roster .mate')].find(x => x.querySelector('b').textContent === 'Joe'); c.scrollIntoView({ block: 'center' }); c.click(); }); await sleep(500);
    C.ok(/^Joe:.*worm/i.test(await ev(() => document.querySelector('#mate-quote').textContent)), 'tapping Joe doesn\'t bring up his line');
    const mq = await ev(async () => { let s = document.querySelector('#roster'); while (s && !(s.scrollHeight > s.clientHeight + 4 && /auto|scroll/.test(getComputedStyle(s).overflowY))) s = s.parentElement; if (s) s.scrollTop = 99999; await new Promise(r => setTimeout(r, 300)); return document.querySelector('#mate-quote').getBoundingClientRect().top - [...document.querySelectorAll('#roster .mate')].pop().getBoundingClientRect().bottom; });
    C.ok(mq >= 0, `MEET THE SQUAD: what he says covers his card by ${Math.round(-mq)}px, scrolled right down`);
    if (dir) await m.screenshot({ path: `${dir}/meet.png` });
    await ev(() => document.querySelector('#squad-back, [data-s="squad"] .backbtn').click()); await sleep(400);
    await ev(() => document.querySelector('.playbtn').click()); await sleep(400); await ev(() => document.querySelector('#pick-multi').click()); await sleep(900);
    f = await m.evaluate(FIT, '#char-grid .mate'); C.ok(f.n === 16 && !f.bad.length, `WHO ARE YOU?: ${f.n} cards, ${f.bad.slice(0, 4).join(' | ')}`);
    await ev(() => { document.querySelector('#char-grid .mate[data-id="joe"]').click(); document.querySelector('.screen.on').scrollTop = 99999; }); await sleep(500);
    C.ok(await ev(() => ronnieMP.char().id === 'joe' && localStorage.getItem('rs_mp_char') === 'joe'), 'Joe can\'t be picked');
    C.ok(await ev(() => { const a = document.querySelector('#char-grid .mate[data-id="joe"]').getBoundingClientRect(), n = document.querySelector('#char-next').getBoundingClientRect(); return a.bottom <= n.top + 1 || a.right <= n.left || a.left >= n.right; }), 'NEXT covers Joe\'s card with the page scrolled right down');
    if (dir) await m.screenshot({ path: `${dir}/who.png` });
    // the profile's faces, and picking his before the server knows him
    await ev(() => RSFriends.open('profile')); await sleep(700);
    f = await m.evaluate(FIT, '#fr-modal .faces button'); C.ok(f.n === 16 && !f.bad.length, `the profile's faces: ${f.n}, ${f.bad.slice(0, 4).join(' | ')}`);
    const pic = () => ev(() => ({ on: (document.querySelector('#fr-modal .faces .on') || { dataset: {} }).dataset.face, saved: localStorage.getItem('rs_mypic'), want: localStorage.getItem('rs_facewant') }));
    await ev(() => document.querySelector('#fr-modal [data-face="joe"]').click()); for (let i = 0; i < 40 && !(asked.length && (await pic()).want); i++) await sleep(250); /* (a slow machine takes its time to hear back) */ if (dir) await m.screenshot({ path: `${dir}/profile.png` });
    let q = await pic(); C.ok(q.on === 'joe' && q.saved === 'ink:joe' && q.want === 'joe' && asked.length === 1, 'an old server lost his face: ' + JSON.stringify({ q, asked }));
    await ev(() => RSFriends.hb()); await sleep(500); q = await pic(); C.ok(q.on === 'joe' && q.saved === 'ink:joe' && asked.length === 1, 'the next heartbeat put the old face back, or asked again: ' + JSON.stringify({ q, asked }));
    await ev(() => document.querySelector('#fr-modal [data-face="lewis"]').click()); await sleep(700); q = await pic(); C.ok(q.on === 'lewis' && !q.want, 'another face after his: ' + JSON.stringify(q));
    await ev(() => document.querySelector('#fr-modal [data-face="joe"]').click()); await sleep(500); knows = true;      // (the server's updated: the next visit asks once more)
    await m.reload({ waitUntil: 'domcontentloaded' }); await sleep(3500); await ev(() => RSFriends.hb()); await sleep(500);
    q = await pic(); C.ok(srvPic === 'ink:joe' && !q.want && q.saved === 'ink:joe', 'once the server knows him it was never told: ' + JSON.stringify({ q, srvPic, asked }));
    C.ok(!m.errors.length, 'menu errors: ' + m.errors.slice(0, 3).join(' | '));
    await m.context().close();

    // 4. his attack, in the pub
    const p = await newPage(b, { width: 390, height: 844, mobile: true });
    await startGame(p, { place: 'pub', mode: 'everyone', dev: true }); await p.click('#play-flat').catch(() => {});
    // (at several frame rates: at 60 a second he used to stand there for all of it, and at the 30 this ran at he didn't)
    for (const FPS of [60, 30, 72, 0]) { const r = await p.evaluate(async (FPS) => { let n = 0; const dt = () => FPS ? 1 / FPS : 0.012 + ((n = (n * 7 + 5) % 23) / 23) * 0.02, step = (T) => { for (let k = 0; k < T - 1e-6;) { const d = dt(); RS.sim(d, d); k += d; } }; const nap = (ms) => new Promise(r => setTimeout(r, ms)); RS.renderer.setAnimationLoop(null); step(1);
      const { emoteInfo } = await import('./js/emotes.js'), D = RS.director, fx = D.g.fx, P = RS.player, c = RS.cast.find(x => x.id === 'joe'); if (!c) return { none: true };
      const out = { emote: !!emoteInfo('worm'), max: 0, low: 9, frozen: 0, noEat: 0 }; D.launch({ c, attack: { key: 'worm' } });
      let t = 0; while (!(c.signT > 0) && t < 12) { step(0.1); t += 0.1; await nap(5); }
      out.started = c.signT > 0; out.dist = Math.hypot(c.pos.x - P.head.x, c.pos.z - P.head.z);
      while (c.signT > 0 && t < 30) { step(0.1); t += 0.1; await nap(5); if (c._wormEm && c._wormEm.active) out.max = Math.max(out.max, c._wormEm.t); out.low = Math.min(out.low, c.headPos(P.head.clone()).y); out.frozen = Math.max(out.frozen, P.fx.frozen || 0); out.noEat = Math.max(out.noEat, P.fx.noEat || 0); out.scene = out.scene || !!fx.inScene; }
      step(2); await nap(300); out.after = { state: c.state, frozen: P.fx.frozen > 0, worming: !!(c._wormEm && c._wormEm.active), locked: !!P.locked }; return out; }, FPS);
    C.ok(!r.none, 'Joe isn\'t in The Whole Squad in the pub');
    if (!r.none) { C.ok(r.started && r.dist > 1.2 && r.dist < 3, 'his attack never landed in front of you: ' + JSON.stringify(r)); C.ok(r.frozen > 2 && r.frozen < 9 && r.noEat > 2 && r.scene, 'you weren\'t held to watch it: ' + JSON.stringify(r));
      C.ok(r.emote && r.max > 2 && r.low < 0.9, `at ${FPS || 'changing'} frames a second he never got down and did the worm (js/emotekit/joe.js \`worm\`): ` + JSON.stringify(r)); C.ok(r.after.state !== 'act' && !r.after.frozen && !r.after.worming && !r.after.locked, 'it never let go: ' + JSON.stringify(r.after)); } }
    // the pause menu's CHANGE CHARACTER list
    await p.evaluate(() => { document.getElementById('menu-btn').click(); document.getElementById('pause-char').click(); }); await sleep(900);
    const g = await p.evaluate(FIT, '#pause-char-grid button'); C.ok(g.n === 16 && !g.bad.length, `CHANGE CHARACTER: ${g.n}, ${g.bad.slice(0, 4).join(' | ')}`);
    const bk = await p.evaluate(() => { const b = document.getElementById('pause-chars-back'), last = document.querySelector('#pause-char-grid button:last-child').getBoundingClientRect(); b.scrollIntoView({ block: 'nearest' }); const q = b.getBoundingClientRect(), l2 = document.querySelector('#pause-char-grid button:last-child').getBoundingClientRect(); return { top: q.top, bottom: q.bottom, h: innerHeight, gap: q.top - l2.bottom, last: last.bottom }; });
    C.ok(bk.bottom <= bk.h && bk.gap >= 0, 'CHANGE CHARACTER: BACK is off the screen or over the last face: ' + JSON.stringify(bk));
    if (dir) await p.screenshot({ path: `${dir}/pausechars.png` });
    C.ok(!p.errors.length, 'errors: ' + p.errors.slice(0, 3).join(' | '));
  } finally { await b.close(); }
  return C.fails;
}
