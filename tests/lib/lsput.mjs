// WHICH PUTTING-AWAY KILLS WEBKIT (CI only, for a day: 2026-12-22): show the loading screen, put it away, several ways, each in a browser of its own.
// ROOT_LIB=<tests/lib of the tree to serve>, WHICH=control|bisect|spread, ROUNDS=3
const LIB = process.env.ROOT_LIB || import.meta.dirname, { launch, newPage, sleep } = await import(LIB + '/game.mjs'); import fs from 'fs'; import path from 'path';
const ROUNDS = +(process.env.ROUNDS || 3), INK = fs.readFileSync(path.join(LIB, '../../js/loadink.js'), 'utf8'), swap = (a, b) => (s) => { if (!s.includes(a)) throw new Error('not there: ' + a); return s.split(a).join(b); };
const ALL = {
  'as it is': {}, 'as it is, straight after the picture (no looking at it)': { plain: 1 }, 'no moving layers': { nobin: 1 },
  'no clouds': { ink: swap("of('cloud').forEach(", "[].forEach(") }, 'no fades': { ink: swap("{ try { e.animate([{ opacity: 0 }, { opacity: 1 }]", "{ try { if (0) e.animate([{ opacity: 0 }, { opacity: 1 }]") },
  'no blur': { css: '.lsblur,.lsrows{filter:none!important;transform:none!important}' }, 'nothing animated': { ink: swap("const { go, puffs, glow } = K()", "const go = () => null, puffs = go, glow = go") },
  'never put away': { keep: 1 }, 'an empty overlay': { empty: 1 },
};
const names = { control: ['as it is', 'as it is, straight after the picture (no looking at it)', 'never put away', 'an empty overlay'], bisect: Object.keys(ALL), spread: ['as it is', 'as it is, straight after the picture (no looking at it)'] }[process.env.WHICH || 'control'];
for (const name of names) { const o = ALL[name], out = []; for (let i = 0; i < ROUNDS; i++) { let b = null, at = 'start', why = ''; try {
  b = await launch(); const p = await newPage(b, { width: 390, height: 844, mobile: true, dsf: 2 }); p.on('crash', () => { why = 'page crashed'; }); b.on('disconnected', () => { why = why || 'browser gone'; });
  await p.route(/js\/main\.js/, r => r.fulfill({ body: '', contentType: 'application/javascript' })); if (o.nobin) await p.route('**/*.bin*', r => r.abort()); if (o.ink) { const body = o.ink(INK); await p.route('**/js/loadink.js*', r => r.fulfill({ body, contentType: 'text/javascript' })); }
  await p.goto('http://game.local/index.html', { waitUntil: 'commit', timeout: 0 }); await p.waitForFunction(() => window.__lsShow && window.LoadArt && window.LoadInk, null, { timeout: 120000 }); if (o.css) await p.addStyleTag({ content: o.css });
  for (const place of ['pub', 'garden']) { at = place + ' shown'; await p.evaluate(({ place, empty }) => { const bt = document.getElementById('boot'); if (bt) bt.style.display = 'none'; if (empty) { document.getElementById('loadscreen').classList.add('on'); return; } window.__lsShow(place, 'snd'); window.__ls('place'); LoadArt.bar.step(0.45, 0.45, 0.1); }, { place, empty: !!o.empty });
    if (!o.empty) await p.evaluate(() => Promise.race([LoadArt.ready(), new Promise(r => setTimeout(r, 15000))])); if (!o.plain) { at = place + ' photographed'; await p.screenshot(); at = place + ' held'; await p.evaluate(() => { const t = performance.now() + 1500; while (performance.now() < t); }); } await sleep(700);
    if (!o.keep) { at = place + ' put away'; await p.evaluate((empty) => { if (!empty) LoadArt.stop(); document.getElementById('loadscreen').classList.remove('on'); }, !!o.empty); } await sleep(1200); at = place + ' after'; await p.evaluate(() => 1); } out.push('ok');
  } catch (e) { out.push(`DIED (${at}; ${why || String(e.message).slice(0, 80)})`); } if (b) await b.close().catch(() => {}); } console.log(`LSPUT ${process.env.TREE || ''} | ${name}: ${out.join(', ')}`); }
