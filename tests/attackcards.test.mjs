// ATTACK CARDS (owner, 2026-12-29: "I want each one to have an animation too it so it's interactive like Ben having the plane
// fly in from the side"): on a phone or a computer each of the squad's sixteen is the page's own, made of pieces that each
// move by themselves (js/attackcards.js, js/attackcardmoves.js). Checked here, the clock turned by hand:
//  - all sixteen come up, with pieces in different places at 0.1, 0.3 and 0.6 s, sit in the middle, keep doing something,
//    and are gone (every element, animation and picture) 0.35 s after they're told to go
//  - only transform and opacity are ever animated (and a chalk line's dash), nothing filters or blurs, and the game's own
//    picture has none of it (the drawn card and its bits were 1 to 20 draws a frame)
//  - nothing of a card is on a button, the meter or a pill, at every size
//  - in a real round the next attack's card is put together before it's announced: it's up on the very frame it's asked for
//  - somebody else's is the small one, in that card's colours, its one thing moving; a boss's card, and one whose pieces
//    can't be had, are the drawn one, as before; the line names whoever's getting it
// SIZE=390x844 (or 320x568, 430x932, 844x390, 1280x720), PART=look | round, KEYS=a,b, SHOT_DIR=dir for a picture of each.
import { launch, newPage, startGame, checker } from './lib/game.mjs';
import fs from 'fs';
const WHO = { trip: 'tommy', tackle: 'noah', beer: 'aidan', dating: 'harry', pepsi: 'ethan', jig: 'connor', siu: 'lewis', bbq: 'ian', rod: 'ian', diet: 'chloe', knee: 'aidanw', flash: 'oliver', oasis: 'dylan', nutmeg: 'alfie', turkey: 'ben', worm: 'joe' };
const KEYS = process.env.KEYS ? process.env.KEYS.split(',') : Object.keys(WHO), PART = process.env.PART || '', [W, H] = (process.env.SIZE || '390x844').split('x').map(Number);
const HUD = ['menu-btn', 'chat-btn', 'mm-mini', 'btn-sprint', 'btn-emote', 'btn-eat', 'btn-throw', 'knob', 'vc-bar', 'net-stats', 'pause-voice', 'bagbox', 'tl-hud', 'eo-hud', 'nextAttack', 'hint', 'pu', 'pu-hud', 'warm-bar', 'mp-chip', 'chat-log', 'ron-cap', 'rs-notes'];

// one card, start to finish
const one = async ([k, who, HUD]) => {
  const fx = RS.attackFx, D = RS.director, P = fx.page, step = (n) => { for (let i = 0; i < n; i++) { D.nextAttackT = 500; D.pending = null; RS.sim(1 / 30, 1 / 30); } };
  RS.renderer.setAnimationLoop(null); P.hand = true; fx.removeAll(); step(2); fx.warmCard(k); const n = P.next; if (!n) return { bad: 'nothing to warm' }; await n.p;
  const T0 = performance.now(); D.showAnnounce({ id: who, name: who }, k, null); const r = { ms: performance.now() - T0, asked: fx.cardT === 0 && !!P.cur }, el = document.getElementById('atk-card');
  const all = () => [...el.querySelectorAll('canvas,svg')], see = () => all().map(c => { const q = c.getBoundingClientRect(); let o = 1; for (let e = c; e && e !== el; e = e.parentNode) o *= +getComputedStyle(e).opacity; return [q.left, q.top, q.width, q.height, o]; });
  const moved = (a, b) => a.filter((q, i) => b[i] && [0, 1, 2, 3].some(j => Math.abs(q[j] - b[i][j]) > 3)).length, at = {};
  step(3); at[1] = see(); step(6); at[3] = see(); step(9); at[6] = see(); step(24); at[14] = see(); const box = P.box(); step(9); at[17] = see(); r.drawn = fx.card.visible || !!(fx.cardParts && fx.cardParts.length);
  r.n = at[1].length; r.moved = [moved(at[1], at[3]), moved(at[3], at[6]), moved(at[14], at[17])]; r.shown = at[14].filter(q => q[4] > 0.5 && q[2] > 2).length; r.fix = P.fix && [P.fix.f, Math.round(P.fix.up)];
  // (what's big and solid once it's settled is inside the box it says it fills, give or take its shadow and the empty corners of a tilted picture)
  r.box = [box.x0, box.y0, box.x1, box.y1].map(Math.round); const over = []; for (const id of HUD) { const e = document.getElementById(id); if (!e || !e.getClientRects().length) continue; const c = getComputedStyle(e); if (c.visibility === 'hidden' || +c.opacity < 0.2) continue; const q = e.getBoundingClientRect(); if (q.width < 3) continue; if (box.x0 < q.right && box.x1 > q.left && box.y0 < q.bottom && box.y1 > q.top) over.push(id); }
  const m = RS.notes().find(q => q.k === 'eat meter'); if (m && box.x0 < m.x1 && box.x1 > m.x0 && box.y0 < m.y1 && box.y1 > m.y0) over.push('eat meter'); r.over = over; r.note = !!RS.notes().find(q => q.k === 'attack card' && q.dom === 'atk-card');
  const big = at[14].filter(q => q[4] > 0.5 && q[2] * q[3] > innerWidth * innerHeight * 0.012), out = big.filter(q => q[0] + q[2] > 0 && q[0] < innerWidth && (q[1] < box.y0 - 46 * P.size() || q[1] + q[3] > box.y1 + 46 * P.size())); r.outside = out.map(q => q.map(Math.round));
  const props = new Set(); for (const a of document.getAnimations()) { const t = a.effect && a.effect.target; if (t && el.contains(t)) for (const f of a.effect.getKeyframes()) for (const p in f) if (!/^(offset|computedOffset|easing|composite)$/.test(p)) props.add(p); } r.props = [...props];
  r.filters = [...el.querySelectorAll('*')].filter(e => { const c = getComputedStyle(e); return c.filter !== 'none' || (c.backdropFilter && c.backdropFilter !== 'none'); }).length; r.under = (() => { const t = document.getElementById('touch'); return !t || !!(el.compareDocumentPosition(t) & 4); })(); r.takes = getComputedStyle(el).pointerEvents;
  fx.hideCard(); r.showing = fx.cardShowing; let i = 0; while (fx.cardT >= 0 && i < 40) { step(1); i++; } r.gone = i / 30; r.left = [el.children.length, document.getAnimations().filter(a => a.effect && a.effect.target && el.contains(a.effect.target)).length, P.cur ? 1 : 0, P.next ? 1 : 0, getComputedStyle(el).display === 'none' ? 0 : 1];
  return r; };

export default async function () {
  const C = checker('attackcards'), b = await launch(), dir = process.env.SHOT_DIR;
  try {
    const p = await newPage(b, { width: W, height: H, mobile: H > W || H < 500, dsf: Number(process.env.DSF || 1) });
    await startGame(p, { place: 'pub', mode: 'everyone', dev: false }); await p.click('#play-flat').catch(() => {});
    if (PART !== 'round') {
      for (const k of KEYS) {
        const r = await p.evaluate(one, [k, WHO[k], HUD]); if (process.env.SAY) console.log('  ' + k, JSON.stringify(r)); const t = k + ': ';
        C.ok(!r.bad && r.asked, `${t}its card wasn't up the moment it was asked for: ${JSON.stringify(r)}`); if (r.bad) continue;
        C.ok(r.moved[0] >= 1 && r.moved[1] >= 1, `${t}nothing moved between 0.1, 0.3 and 0.6 s: ${r.moved}`); C.ok(r.moved[2] >= 1, `${t}it only sits there once it's up`);
        C.ok(r.shown >= 3, `${t}hardly any of it is showing: ${r.shown} of ${r.n}`); C.ok(!r.outside.length, `${t}part of it is outside the box it says it fills ${r.box}: ${JSON.stringify(r.outside)}`);
        C.ok(!r.over.length, `${t}it's on ${r.over} (box ${r.box}, ${r.fix})`); C.ok(r.box[1] >= 0 && r.box[3] <= H, `${t}it's off the screen: ${r.box}`); C.ok(r.note, `${t}main.js doesn't know where it is`);
        C.ok(!r.drawn, `${t}the game still draws a card of its own under it`); C.ok(r.props.every(q => /^(transform|opacity|strokeDashoffset)$/.test(q)) && !r.filters, `${t}something other than transform and opacity moves: ${r.props}, ${r.filters} filters`);
        C.ok(r.under && r.takes === 'none', `${t}it's over the buttons, or takes a tap`); C.ok(!r.showing && r.gone > 0.2 && r.gone <= 0.42, `${t}it took ${r.gone} s to go`); C.ok(r.left.every(q => !q), `${t}it left something behind: ${r.left}`);
      }
      if (dir) { fs.mkdirSync(dir, { recursive: true }); for (const k of KEYS) { await p.evaluate(async ([k, w]) => { const fx = RS.attackFx, D = RS.director; fx.removeAll(); fx.warmCard(k); await fx.page.next.p; D.showAnnounce({ id: w, name: w }, k, null); for (let i = 0; i < 42; i++) { D.nextAttackT = 500; RS.sim(1 / 30, 1 / 30); } RS.renderer.render(RS.scene, RS.player.camera); }, [k, WHO[k]]); fs.writeFileSync(`${dir}/${k}_${W}.png`, await p.screenshot()); } }
    }
    if (PART !== 'look') {
      const q = await p.evaluate(async (WHO) => { const fx = RS.attackFx, D = RS.director, P = fx.page, out = {}, nap = (ms) => new Promise(r => setTimeout(r, ms)); RS.renderer.setAnimationLoop(null); fx.removeAll(); P.hand = true; const step = (n) => { for (let i = 0; i < n; i++) RS.sim(1 / 30, 1 / 30); };
        // somebody else's: the small one, all sixteen
        out.small = {}; for (const k in WHO) { fx.removeAll(); fx.cardT = -1; D.showAnnounce({ id: WHO[k], name: WHO[k] }, k, 'Beth'); D.nextAttackT = 500; step(8); const e = document.getElementById('atk-mini'), i = e.firstElementChild, s = i.querySelector('svg');
          out.small[k] = { small: fx.cardSmall, page: !!P.cur, bg: e.style.background, go: getComputedStyle(i).animationName, idle: s && getComputedStyle(s).animationName, name: (e.querySelector('.am-nm') || {}).textContent, over: e.scrollHeight > e.clientHeight + 1 }; }
        // asked for out of the blue: a moment, then up
        fx.removeAll(); fx.cardT = -1; P.ready(['worm']); await P.fetch('worm'); D.showAnnounce({ id: 'joe', name: 'Joe' }, 'worm', null); out.cold0 = [fx.cardT, !!P.cur]; for (let i = 0; i < 16 && !P.cur; i++) { D.nextAttackT = 500; D.pending = null; await nap(33); RS.sim(1 / 60, 1 / 60); } out.cold = [!!P.cur, fx.card.visible];
        // its pieces can't be had: the drawn one
        fx.removeAll(); fx.cardT = -1; const f = P.fetch; P.fetch = () => Promise.reject(new Error('test')); D.showAnnounce({ id: 'joe', name: 'Joe' }, 'worm', null); await nap(20); step(2); out.none = [!!P.cur, fx.card.visible, fx.cardT >= 0]; P.fetch = f;
        // a boss's card, and rubbish from another player's game
        fx.removeAll(); fx.cardT = -1; fx.showCard({ name: 'Boss', top: 'BOSS FIGHT', title: 'PHASE 2', sub: 'x', icon: '!', key: 'pepsi' }); step(3); out.boss = [!!P.cur, fx.card.visible]; fx.hideCard(); step(20); for (const key of ['__proto__', 'constructor', 'toString', '', '<b>', 'x'.repeat(5000)]) RS.mp.on_atknext({ t: 'atknext', key }); out.junk = !P.next;
        // the real thing: the next attack comes round, and its card's there on the frame it's announced
        fx.removeAll(); fx.cardT = -1; out.round = []; for (let g = 0; g < 2; g++) { D.pending = null; for (const c of D.cast) if (c.state === 'act') { c.cancelAction && c.cancelAction(); c.state = 'idle'; } RS.player.unlockAll && RS.player.unlockAll(); D.nextAttackT = 3; let n = 0, chosen = null, big = 0; while (fx.cardT < 0 && n++ < 220) { const t = performance.now(); RS.sim(1 / 30, 1 / 30); big = Math.max(big, performance.now() - t); chosen = (D.nextUp && D.nextUp.attack.key) || chosen; await nap(12); }
          const pd = D.pending; out.round.push({ n, chosen, got: pd && pd.key, up: !!P.cur && P.cur.key }); fx.hideCard(); for (let i = 0; i < 20; i++) RS.sim(1 / 30, 1 / 30); }
        return out; }, WHO);
      if (process.env.SAY) console.log('  ' + JSON.stringify(q));
      for (const k in q.small) { const s = q.small[k]; C.ok(s.small && !s.page && /^am-/.test(s.go) && /^am-/.test(s.idle) && s.name === 'BETH' && !s.over, `${k}: somebody else's small card isn't right: ${JSON.stringify(s)}`); }
      C.ok(new Set(Object.values(q.small).map(s => s.bg)).size === 16, 'some small cards are the same colours');
      C.ok(q.cold0[0] === 0 && q.cold[0] && !q.cold[1], `asked for out of the blue, it didn't come up: ${JSON.stringify([q.cold0, q.cold])}`); C.ok(!q.none[0] && q.none[1] && q.none[2], `with its pieces missing there's no card at all: ${q.none}`); C.ok(!q.boss[0] && q.boss[1], `the boss's card changed: ${q.boss}`); C.ok(q.junk, 'a made-up attack from another game was put together');
      for (const r of q.round) C.ok(r.got && r.up === r.got && r.chosen === r.got, `the next attack's card wasn't ready when it was announced: ${JSON.stringify(r)}`);
      const aim = await p.evaluate(async () => { const { aimAt } = await import('./js/attackfx.js'); return [aimAt('ETHAN HITS YOU WITH A PEPSI MAX ATTACK!', 'Beth'), aimAt('YOU HAVE TO HEAR ALL ABOUT IT', 'Beth'), aimAt('TO GET YOUR HAIRLINE DONE', 'Beth')]; });
      C.ok(aim[0] === 'ETHAN HITS BETH WITH A PEPSI MAX ATTACK!' && aim[1] === 'BETH HAS TO HEAR ALL ABOUT IT' && aim[2] === "TO GET BETH'S HAIRLINE DONE", 'the lines don\'t name the target: ' + JSON.stringify(aim));
    }
    C.ok(!p.errors.length, 'errors: ' + p.errors.slice(0, 3).join(' | '));
  } finally { await b.close(); }
  return C.fails;
}
