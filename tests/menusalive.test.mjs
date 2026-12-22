// THE NEW MENUS DON'T KILL THE BROWSER'S DRAWING (css/lobby.css, js/lobbyui.js; 2026-12-22). WebKit's Linux build died on live's title (docs/wiki/problems.md, THE TITLE KILLS WEBKIT'S DRAWING ON LINUX): a
// filter on something that moves. Here every page of the new menus is opened on a page of its own and left up, WATCH ms: alive (it draws frames and answers) or dead. The pages as they are have to
// live, every round. To find what does it, a group with one thing at a time switched off, before it's ever drawn; those are said, not judged.
// A page that answers but stands still isn't dead yet: a new browser's first pages do it and carry on. It gets SLOW ms (45000) to draw again, and is said to have been slow; only one that never does is dead.
//   GROUP= title   the title as it is; its rays, glow, logo, 3D Ronnie and PLAY, each without one thing          (title1 and title2: half each)
//          pages   every page and pop-up as it is                                                                 (pages1 and pages2: half each)
//          lobby   the lobby with ten in as it is, and without one thing at a time
//          (default: title and pages, only as they are)      ROUNDS=1      ONLY=words in a case's name, split by |      WATCH=12000
import { launch, newPage, checker, sleep } from './lib/game.mjs';
import { OLD } from './lib/shine.mjs';

const ROUNDS = +process.env.ROUNDS || 1, WATCH = +process.env.WATCH || 12000, SLOW = +process.env.SLOW || 45000, T = 'html.lob .screen[data-s="title"]';
const off = (sel, what = 'display:none') => ({ css: `${sel}{${what.split(';').map(x => x + '!important').join(';')}}` }), all = (s) => `${s}, ${s} *, ${s}::before, ${s}::after, ${s} *::before, ${s} *::after`;
const NOFILTER = 'filter:none;-webkit-backdrop-filter:none;backdrop-filter:none', NOMASK = '-webkit-mask-image:none;mask-image:none', STILL = 'animation:none;transition:none';

// (what each page is, run in the page once the title's up. ten: ten people in the lobby, as newlobby.test.mjs has them)
const GO = {
  home: () => { document.querySelector('.playbtn').click(); },
  ten: async () => { document.querySelector('.playbtn').click(); await new Promise(r => setTimeout(r, 1200)); const who = ['ian', 'chloe', 'harry', 'ben', 'noah', 'lewis', 'alfie', 'tommy', 'dylan'], P = new Map(); who.forEach((c, i) => P.set('t' + (i + 1), { id: 't' + (i + 1), name: 'Mate ' + (i + 1), char: c, ready: true })); window.ronnieMP.net = { connected: true, host: true, code: 'TEST', id: 'x', players: P, send() {} }; dispatchEvent(new Event('rs-lobby')); },
  act: async (l) => { document.querySelector('.playbtn').click(); for (const [a, ...x] of l) { await new Promise(r => setTimeout(r, 1200)); window.LobbyUI.act[a](...x); } },
  drive: async () => { document.querySelector('.playbtn').click(); await new Promise(r => setTimeout(r, 1500)); const go = async () => { window.LobbyUI.act.town(); await new Promise(r => setTimeout(r, 900)); const at = window.MenuCore.pick().place, to = window.MenuCore.places().map(q => q.id).filter(q => q !== at); window.LobbyUI.act.town(to[Math.floor(Math.random() * to.length)]); }; go(); setInterval(go, 5000); },
  under: async () => { document.querySelector('.playbtn').click(); await new Promise(r => setTimeout(r, 2500)); window.LobbyUI.away(); window.__lsShow('pub', 'everyone'); },
};
const page = (...l) => ({ go: 'act', arg: l, must: 1 }), ten = (o = {}) => ({ go: 'ten', ...o });
const G = {
  title1: { 'the title as it is': { must: 1 }, "CONTROL: the title with the logo's old shine, an animated filter": { css: OLD }, 'without the turning rays': off(T + '::before'), 'the turning rays still': off(T + '::before', 'animation:none'), 'the turning rays with no mask': off(T + '::before', NOMASK), 'without the old rays under them': off('#start::before'), 'without the glow behind Ronnie': off(T + '::after'), 'without 3D Ronnie': { ...off('.herobox'), no: /ronnieHero\.js/ } },
  title2: { "without the logo's glow, a filter": off('#logo', 'filter:none'), "without the bite's mask": off('#logo .l1 span:nth-child(2)', NOMASK + ';transition:none'), "PLAY's picture not blended": off('.playbtn', 'background-blend-mode:normal'), 'without PLAY': off('.playbtn', 'visibility:hidden'), 'without any filter': off(all('#start'), NOFILTER), 'without any mask': off(all('#start'), NOMASK), 'without any will-change': off(all('#start'), 'will-change:auto'), 'nothing animated': off(all('#start'), STILL) },
  pages1: { 'the lobby': { go: 'home', must: 1 }, 'the lobby, ten in': ten({ must: 1 }), 'the lobby, an emote': page(['dance'], ['jig', 1]), 'the town map': page(['town']), 'driving from place to place': { go: 'drive', must: 1 }, 'your character': page(['ov', 'chr']), 'the locker': page(['tab', 'squad']), "the locker's emotes": page(['tab', 'squad'], ['emo']) },
  pages2: { 'games': page(['tab', 'games']), "a game's card": page(['tab', 'games'], ['mode', 'everyone']), 'mates': page(['tab', 'room']), 'scores': page(['tab', 'scores']), 'profile': page(['go', 'pro']), 'settings over the lobby': page(['settings']), 'the pub sign asking your name': { sign: 1, must: 1 }, 'the loading screen over the lobby': { go: 'under', must: 1 } },
  lobby: { 'the lobby, ten in': ten({ must: 1 }), "ten in, the people's shadows off (a filter)": ten(off('#lob .d3', 'filter:none')), 'ten in, without the 3D people': ten({ no: /lobby3d\.js/ }), 'ten in, without any filter': ten(off(all('#lob'), NOFILTER)), 'ten in, without any mask': ten(off(all('#lob'), NOMASK)), 'ten in, nothing blended': ten(off(all('#lob'), 'mix-blend-mode:normal;background-blend-mode:normal')), 'ten in, nothing animated': ten(off(all('#lob'), STILL)) },
};
const only = (g) => Object.fromEntries(Object.entries(G[g]).filter(([, o]) => o.must)), pick = (g) => (g === 'title' ? { ...G.title1, ...G.title2 } : g === 'pages' ? { ...G.pages1, ...G.pages2 } : G[g]);

async function look(b, o) {
  let p, died; const crash = new Promise(ok => { died = ok; }), left = (ms, q) => Promise.race([q, crash, sleep(ms).then(() => 'no answer')]), t0 = Date.now(), s = () => ((Date.now() - t0) / 1000).toFixed(1) + ' s in'; let at = 'opening';
  try {
    const up = await left(90000, (async () => {
      p = await newPage(b, { width: 430, height: 775, mobile: true, dsf: 2, uname: !!o.sign }); p.on('crash', () => died('crashed')); p.on('close', () => died('closed')); await p.route(/js\/main\.js/, r => r.fulfill({ body: '', contentType: 'application/javascript' })); if (o.no) await p.route(o.no, r => r.abort());
      if (!o.sign) await p.addInitScript(() => { try { localStorage.setItem('rs_uname', 'big_ron_99'); } catch (e) {} });
      if (o.css) await p.addInitScript((css) => { const m = new MutationObserver(() => { if (!document.head) return; m.disconnect(); const e = document.createElement('style'); e.id = '__off'; e.textContent = css; document.head.appendChild(e); }); m.observe(document, { childList: true, subtree: true }); }, o.css);      // (ahead of the page's own rules: every one of these has to be !important, or it does nothing)
      await p.goto('http://game.local/index.html', { waitUntil: 'commit', timeout: 0 }); await p.waitForFunction(() => window.LobbyUI && window.MenuCore && window.__lsShow, null, { timeout: 80000 }); await p.evaluate(() => { try { window.bootDone(); } catch (e) {} }); await p.waitForFunction(() => !document.getElementById('boot'), null, { timeout: 30000 }); return { ok: 1 }; })());
    if (typeof up === 'string') return { r: 'DEAD', say: `${up} opening the title` };
    if (o.go || o.sign) { at = 'going to it'; await left(2500, sleep(2500)); const w = await left(30000, o.sign ? p.click('.playbtn', { timeout: 20000 }).then(() => ({ ok: 1 })) : p.evaluate(([f, arg]) => Promise.resolve((0, eval)('(' + f + ')')(arg)).then(() => ({ ok: 1 })), [GO[o.go].toString(), o.arg])); if (typeof w === 'string') return { r: 'DEAD', say: `${w} going to it, ${s()}` }; }
    at = 'up'; let t1 = Date.now(), last = {}, still = 0, slow = 0;
    while (still || Date.now() - t1 < WATCH) { const a = await left(10000, p.evaluate(() => new Promise(ok => { setTimeout(() => ok({ none: 1 }), 5000); let n = 0; const f = () => { if (++n > 3) ok({ n: document.getAnimations().length, on: window.LobbyUI.state.on ? `the lobby's ${window.LobbyUI.state.pg}${window.LobbyUI.state.ov ? ' + ' + window.LobbyUI.state.ov.t : ''}${document.querySelector('#lob .town') ? ' + town' : ''}` : document.getElementById('fr-uname') ? 'the sign' : 'the title', ten: document.querySelectorAll('#lob .pl').length, off: !!document.getElementById('__off') }); else requestAnimationFrame(f); }; requestAnimationFrame(f); })));
      if (typeof a === 'string') return { r: 'DEAD', say: `${a}, ${((Date.now() - t1) / 1000).toFixed(1)} s after it came up` };
      // (it answers but draws nothing: slow, or its drawing's dead? Given SLOW ms to draw again; if it does it's alive, and watched from the start again)
      if (a.none) { still = still || Date.now() - 5000; if (Date.now() - still > SLOW) return { r: 'DEAD', say: `answers, but never drew again in ${Math.round((Date.now() - still) / 1000)} s` }; continue; }
      if (still) { slow = Math.max(slow, Date.now() - still); still = 0; t1 = Date.now(); } last = a; await sleep(200); }
    return { r: 'alive', slow, say: `${last.on}, ${last.ten} people, ${last.n} animations${slow ? `, SLOW: stood still for ${Math.round(slow / 1000)} s, then carried on` : ''}${o.css && !last.off ? ', ITS CSS NEVER WENT IN' : ''}`, wrong: (o.css && !last.off) || (o.sign ? last.on !== 'the sign' : !!o.go !== /lobby/.test(last.on)) };
  } catch (e) { const m = String(e.message || e).split('\n')[0].slice(0, 160); return { r: /closed|crashed/i.test(m) || !b.isConnected() ? 'DEAD' : 'ERROR', say: `${m} (${at})` }; }
  finally { died('over'); if (p) await Promise.race([p.context().close().catch(() => {}), sleep(5000)]); }
}

export default async function () {
  const C = checker('menusalive'), want = process.env.ONLY && process.env.ONLY.split('|'), cases = Object.entries(process.env.GROUP ? Object.assign({}, ...process.env.GROUP.split(',').map(pick)) : { ...only('title1'), ...only('pages1'), ...only('pages2') }).filter(([n]) => !want || want.some(w => n.includes(w))), got = new Map(cases.map(([n]) => [n, []])); let b = null;
  C.ok(cases.length, `no such GROUP or ONLY (${Object.keys(G).join()}, title, pages)`);
  for (let n = 1; n <= ROUNDS; n++) for (const [name, o] of cases) {      // (round by round, so a bad minute doesn't fall on one case; a new browser after each death)
    if (!b || !b.isConnected()) b = await launch(); const r = await look(b, o); got.get(name).push(r); console.log(`  ${new Date().toISOString().slice(11, 19)} ${n}/${ROUNDS} ${r.r} ${name}: ${r.say}${r.wrong ? ' WRONG PAGE OR NOTHING SWITCHED OFF' : ''}`); if (r.r !== 'alive') { await Promise.race([b.close().catch(() => {}), sleep(10000)]); b = null; } }
  if (b) await b.close().catch(() => {}); console.log('\n  ALL OF IT (alive / rounds):');
  for (const [name, l] of got) { const k = l.filter(x => x.r === 'alive').length; console.log(`  ${k}/${l.length}  ${name}${l.some(x => x.slow) ? ` (${l.filter(x => x.slow).length} of them SLOW, up to ${Math.round(Math.max(...l.map(x => x.slow || 0)) / 1000)} s without a frame)` : ''}`); C.ok(!l.some(x => x.r === 'ERROR' || x.wrong), `${name}: not looked at properly: ${(l.find(x => x.r === 'ERROR' || x.wrong) || {}).say}`); const o = cases.find(([q]) => q === name)[1]; C.ok(!o.must || k === l.length, `${name}: died ${l.length - k} of ${l.length} times`); }
  return C.fails;
}
