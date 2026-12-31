// THE SHOOTING GAMES' SCOREBOARD AND POP-UPS (the owner's picks of 2026-12-29, docs/wiki/requests-2026-12-29-menus.md, sections 5
// and 8; js/sndhud.js, js/sndui.js, js/gungame.js), on the smallest phone:
//   board   ten a side fits a 320-wide phone; somebody down is a light out in that very frame; a round won turns that side's card
//   pops    you got someone: everybody's face is in the page before a shot's fired, so the first is as quick as the tenth and none of
//           them adds anything to the page; YOU'RE OUT in the middle, whoever got you over it, and gone again; the bomb's words red
//   end     YOU WON, YOU LOST or A DRAW, nothing else for a heading
//   gg      GUN GAME: you and whoever's in front on the cards, a light a gun
// PARTS=board,pops,end,gg  SIZE=320x568
import { launch, newPage, startGame, checker } from './lib/game.mjs';
import { HELP } from './gungame.test.mjs';
const PARTS = (process.env.PARTS || 'board,pops,end,gg').split(','), [W, H] = (process.env.SIZE || '320x568').split('x').map(Number), on = (k) => PARTS.includes(k);
const start = async (b, mode) => { const p = await newPage(b, { width: W, height: H, mobile: W < 1000 }); await startGame(p, { place: 'pub', mode, extra: '&q=low' }); await p.evaluate(HELP); await p.evaluate(() => { T.ready(); T.calm(); T.live(); RS.opening.cut();
  window.foe = () => { const s = T.s(), me = s.mine(); return [...s.F.values()].find(f => f.id !== s.me && f.alive && (s.gg || f.team !== me.team)); }; window.lit = () => [...document.querySelectorAll('#sd-top .lt')].map(r => [...r.children].filter(c => !c.hidden && c.firstChild.classList.contains('on')).length); }); return p; };

export default async function () {
  const C = checker('sndhud'), b = await launch();
  try {
    if (on('board') || on('pops') || on('end')) {
      const p = await start(b, 'snd');
      if (on('board')) {
        const r = await p.evaluate(async () => {
          const s = T.s(), o = {}; for (const t of ['R', 'B']) for (let i = 0; [...s.F.values()].filter(f => f.team === t).length < 10; i++) { const q = [...s.F.values()].find(f => f.bot && f.alive); s.F.set(t + i, { ...q, id: t + i, team: t }); }
          RS.sim(1 / 30); window.__layoutHud(); window.__layoutHud(); const R = (e) => e.getBoundingClientRect(), box = R(document.querySelector('#sd-top .bar')), L = [...document.querySelectorAll('#sd-top .lt > span')].filter(e => !e.hidden).map(R), pause = R(document.getElementById('menu-btn'));
          o.n = L.length; o.lit = lit(); o.small = Math.min(...L.map(q => q.width)); o.off = L.filter(q => q.left < box.left || q.right > box.right || q.bottom > box.bottom).length; o.on = L.slice().sort((a, c) => a.left - c.left).filter((q, i, A) => i && q.left < A[i - 1].right - 0.5).length;
          o.box = [box.left, box.right, box.bottom].map(Math.round); o.clear = box.right <= pause.left || box.top >= pause.bottom; o.wide = [...document.querySelectorAll('#sd-top .nm b, #sd-top .mid b, #sd-top .mid small')].filter(e => { const q = R(e); return q.left < box.left || q.right > box.right || e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).display !== 'inline'; }).map(e => e.textContent);
          // (a card's two halves each show half of its number: so is the whole of it, two figures too, inside the card?)
          s.sb.cl.set('10', true); s.sb.cr.set('8', true); o.fit = [...document.querySelectorAll('#sd-top .fc')].map(c => { const b = R(c), i = c.querySelector('.o1 i'), g = document.createRange(); g.selectNodeContents(i); const q = g.getBoundingClientRect(); return q.left >= b.left && q.right <= b.right && i.textContent.length; }); RS.sim(1 / 30);
          const z = foe(); s.hostKill(z.id, s.me, false, '', null, 0, null); RS.sim(1 / 30); o.down = lit();
          for (const f of [...s.F.keys()]) if (/^[RB]\d$/.test(f)) s.F.delete(f); s.noCheck = false; const c0 = [...document.querySelectorAll('#sd-top .fc')].map(e => e.textContent); s.hostEnd(s.mine().team, 'wiped'); o.film = s.rep.busy(); RS.sim(1 / 30); if (s.rep.busy()) { o.early = s.sb.cl.v; s.rep.stop(); } T.step(0.4); await new Promise(q => setTimeout(q, 700)); o.cards = [s.sb.cl.v, s.sb.cr.v]; o.word = RS.opening.on && RS.opening.said; o.c0 = c0.map(x => x.length); return o; });
        console.log('  board: ' + JSON.stringify(r)); C.ok(r.n === 20 && r.lit.join() === '10,10' && !r.off && !r.on && r.small >= 5, `ten a side, a light each, on the board: ${JSON.stringify(r)}`); C.ok(r.box[0] >= 0 && r.box[1] <= W && r.clear && !r.wide.length, `the board's on the screen, off PAUSE, its words whole: ${JSON.stringify(r)}`);
        C.ok(r.fit.join() === '2,1', `the numbers whole in their cards: ${JSON.stringify(r.fit)}`); C.ok(r.down.join() === '10,9', `somebody down is a light out at once: ${r.down}`); C.ok(String(r.cards) === '1,0' && (r.early === undefined || String(r.early) === '0'), `the round's won: our card turns, once its film's over: ${JSON.stringify([r.early, r.cards])}`); C.ok(/^ROUND WON/.test(r.word), `the round won: "${r.word}"`);
      }
      if (on('pops')) {
        const r = await p.evaluate(async () => {
          const s = T.s(), o = {}; for (let i = 0; i < 600 && s.phase !== 'buy' && s.phase !== 'live'; i++) RS.sim(1 / 30); T.live(); T.step(0.2); RS.opening.cut(); s.noCheck = true;
          const want = new Set([...s.F.values()].map(f => f.char)), imgs = () => [...document.querySelectorAll('#sd-kill .sdf')]; for (let i = 0; i < 100 && imgs().some(e => !e.complete); i++) await new Promise(q => setTimeout(q, 50)); o.faces = [imgs().length, want.size, imgs().filter(e => e.complete && e.naturalWidth).length];
          let added = 0; const mo = new MutationObserver(L => { for (const m of L) added += [...m.addedNodes].filter(n => n.nodeType === 1).length; }); mo.observe(document.getElementById('sd-kill'), { childList: true, subtree: true });
          o.ms = []; o.seen = []; const V = foe(), G = s.curG(); for (let i = 0; i < 10; i++) { s.kp.cut(); const t = performance.now(); s.gotOne(V, G, i % 2 === 0, 1, {}); o.ms.push(+(performance.now() - t).toFixed(2)); const e = document.getElementById('sd-kill'), q = e.getBoundingClientRect(); o.seen.push(getComputedStyle(e).display !== 'none' && q.width > 60 && !!e.querySelector('.sdf.on')); RS.sim(1 / 30); }
          await new Promise(q => setTimeout(q, 0)); mo.disconnect(); o.added = added; o.kill = document.getElementById('sd-kill').innerText.replace(/\s+/g, ' ').trim(); await new Promise(q => setTimeout(q, 1900)); T.step(0.1); void getComputedStyle(document.querySelector('#sd-kill .k')).opacity; for (const q of document.getElementById('sd-kill').getAnimations({ subtree: true })) try { q.finish(); } catch (e) { /* one that never ends */ } o.killGone = !s.kp.on && getComputedStyle(document.querySelector('#sd-kill .k')).opacity < 0.05;
          s.bombNews({ st: 'planted', s: 'A', p: [s.M.A[0], s.M.A[1]], id: V.id, left: 40 }); T.step(0.3); const wt = document.querySelector('#rs-words .wb-t'), c = getComputedStyle(wt.firstChild).color.match(/\d+/g).map(Number); o.bomb = [RS.opening.said, c, document.getElementById('rs-words').classList.contains('bare')];
          s.mine().safe = 0; s.hostKill(s.me, V.id, true, '', null, 0, null); T.step(0.3); const B = RS.opening.box(), f = document.querySelector('#rs-words .face img'), t = wt.getBoundingClientRect(), q = f && f.getBoundingClientRect(); o.out = [RS.opening.said, !!f && q.bottom <= t.top + 8, B.y0 < innerHeight / 2 && B.y1 > innerHeight / 2, Math.round((B.y0 + B.y1) / 2 - innerHeight / 2)];
          let n = 0; for (; n < 200 && RS.opening.on; n++) RS.sim(1 / 30); o.outFor = +(n / 30 + 0.3).toFixed(1); o.watch = T.vis('#sd-ui .watch'); return o; });
        console.log('  pops: ' + JSON.stringify(r)); C.ok(r.faces[0] === r.faces[1] && r.faces[2] === r.faces[1], `everybody's face in the page beforehand: ${r.faces}`); C.ok(r.seen.every(Boolean) && !r.added, `each one up at once, with nothing added to the page: ${JSON.stringify([r.seen, r.added])}`); C.ok(r.ms[0] < 12 && Math.max(...r.ms) < 25, `the first as quick as the tenth: ${r.ms} ms`); C.ok(/ is out/i.test(r.kill) && r.killGone, `who: "${r.kill}", and gone: ${r.killGone}`);
        C.ok(/^THE BOMB’S DOWN/.test(r.bomb[0]) && r.bomb[1][0] > 200 && r.bomb[1][1] < 110 && r.bomb[1][2] < 110 && r.bomb[2], `the bomb's words, red: ${JSON.stringify(r.bomb)}`); C.ok(/^YOU’RE OUT \| .+ got you in the head/.test(r.out[0]) && r.out[1] && r.out[2] && Math.abs(r.out[3]) < H * 0.12, `you're out, in the middle, their face over it: ${JSON.stringify(r.out)}`); C.ok(r.outFor > 1 && r.outFor < 4 && r.watch, `and gone, WATCH there: ${r.outFor}s ${r.watch}`);
      }
      if (on('end')) {
        const r = await p.evaluate(() => { const s = T.s(), t = s.mine().team, u = t === 'R' ? 'B' : 'R', o = []; for (const w of [t, u, '']) { s.gameOver({ win: w, sc: { R: 3, B: 3, [w || 'x']: 4 }, st: {}, aw: [] }); RS.sim(1 / 30); const e = document.querySelector('#sd-end'); o.push([...e.querySelectorAll('h1, h2')].map(x => x.textContent.trim()).filter(Boolean).join('/')); } o.push(['.again', '.leave', '.more'].filter(q => T.vis('#sd-end ' + q)).length); return o; });
        console.log('  end: ' + JSON.stringify(r)); C.ok(r[0] === 'YOU WON' && r[1] === 'YOU LOST' && r[2] === 'A DRAW', `the end says only that: ${JSON.stringify(r)}`); C.ok(r[3] === 3, `its buttons: ${r[3]} of 3`);
      }
      C.ok(!p.errors.length, 'snd: page errors: ' + [...new Set(p.errors)].slice(0, 3).join(' | ')); await p.context().close();
    }
    if (on('gg')) {
      const p = await start(b, 'gungame'), r = await p.evaluate(() => { const s = T.s(), o = {}, L = T.bots(); s.stepTo(L[0], 6); s.stepTo(s.mine(), 3); T.step(0.2); const seen = () => [s.sb.cl.v, s.sb.cr.v, document.querySelectorAll('#sd-top .lt.gg i').length, document.querySelectorAll('#sd-top .lt.gg i.on').length, document.querySelectorAll('#sd-top .lt.gg i.n').length, !!document.querySelector('#sd-top .nm.r .sdf.on'), document.querySelector('#sd-top .nm.l b').textContent]; o.a = seen();
        const z = foe(); s.hostKill(z.id, s.me, false, '', undefined, 0, null); T.step(0.1); o.b = seen(); o.kill = document.getElementById('sd-kill').innerText.replace(/\s+/g, ' ').trim(); s.hostWin(s.me, 'bat'); T.step(0.1); o.won = document.querySelector('#sd-end h2').textContent; return o; });
      console.log('  gg: ' + JSON.stringify(r)); C.ok(r.a.join() === '4,7,14,3,1,true,YOU', `GUN GAME: gun 4, the leader on 7, a light each of 14: ${JSON.stringify(r.a)}`); C.ok(String(r.b[0]) === '5' && r.b[3] === 4, `a kill's the next gun, at once: ${JSON.stringify(r.b)}`); C.ok(/ is out. Now the /.test(r.kill), `and which one: "${r.kill}"`); C.ok(r.won === 'YOU WON', `the end: "${r.won}"`);
      C.ok(!p.errors.length, 'gg: page errors: ' + [...new Set(p.errors)].slice(0, 3).join(' | ')); await p.context().close();
    }
  } finally { await b.close(); }
  return C.fails;
}
