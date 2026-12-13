// THE LOOK (2.31.388): one consistent look on the menus' boxes, from index.html's tokens (the Settings card's). On an
// upright phone: the leaderboards' and FRIENDS' headings are SETTINGS' (same size, weight and colour), their one main
// button (CLOSE) is SETTINGS' DONE (brass, same type and corners), their tabs are chips, nothing in them is in the
// brighter blue or the green they had, and over the title they hide the page behind as SETTINGS does. The tokens exist
// and the shared classes use them; a button that can't be used is dimmed, not see-through.
import { launch, newPage, sleep, checker } from './lib/game.mjs';

export default async function () {
  const C = checker('look'), b = await launch();
  try {
    const p = await newPage(b, { width: 390, height: 844, mobile: true });
    await p.goto('http://game.local/index.html?x=1', { timeout: 120000, waitUntil: 'domcontentloaded' });
    await p.waitForFunction(() => window.__menuShow, null, { timeout: 60000 }); await sleep(1500);
    const look = (q) => p.evaluate((q) => { const e = document.querySelector(q); if (!e || !e.checkVisibility()) return null; const s = getComputedStyle(e);
      return { fs: s.fontSize, fw: s.fontWeight, ff: s.fontFamily.split(',')[0].replace(/"/g, ''), c: s.color, bg: s.backgroundImage === 'none' ? s.backgroundColor : s.backgroundImage.slice(0, 60), r: s.borderTopLeftRadius, op: s.opacity }; }, q);
    // (the old off-palette colours: friends' and the leaderboards' bright blue, the green)
    const OFF = ['rgb(91, 124, 255)', 'rgb(28, 42, 122)', 'rgb(42, 61, 176)', 'rgb(168, 208, 141)'];
    const offs = (scope) => p.evaluate(([scope, OFF]) => [...document.querySelectorAll(`${scope} :is(button, input, h2, h3, b)`)].filter(e => e.checkVisibility()).flatMap(e => {
      const s = getComputedStyle(e); return [s.color, s.backgroundColor, s.borderTopColor].filter(c => OFF.includes(c)).map(c => `${e.tagName.toLowerCase()} "${(e.textContent || '').trim().slice(0, 16)}" ${c}`); }), [scope, OFF]);
    const behind = () => p.evaluate(() => ['.playbtn', '#cog', '#lb-open'].filter(q => { const e = document.querySelector(q); return e && e.checkVisibility({ visibilityProperty: true }); }));

    // the tokens and the shared pieces
    const tok = await p.evaluate(() => { const s = getComputedStyle(document.documentElement); return ['--m-fs-head', '--m-fs-main', '--m-r-box', '--m-r-card', '--m-r-chip', '--m-edge-box', '--m-off', '--m-t-press'].map(k => [k, s.getPropertyValue(k).trim()]); });
    for (const [k, v] of tok) C.ok(v, `the token ${k} is missing`);
    const cls = await p.evaluate(() => { const out = {}; for (const c of ['m-main', 'm-head', 'm-chip']) { const e = document.createElement(c === 'm-head' ? 'h3' : 'button'); e.className = c; e.textContent = 'X'; document.body.append(e); const s = getComputedStyle(e); out[c] = { fs: s.fontSize, r: s.borderTopLeftRadius }; e.remove(); } return out; });
    C.ok(cls['m-main'].fs === '18px' && cls['m-main'].r === '16px' && cls['m-head'].fs === '22px' && cls['m-chip'].r === '12px', `the shared classes aren't on the tokens: ${JSON.stringify(cls)}`);

    // SETTINGS: the reference
    await p.evaluate(() => document.getElementById('cog').click()); await sleep(900);
    const sh = await look('#settings .set-head h3'), sd = await look('#set-close');
    C.ok(sh && sd, 'SETTINGS didn\'t open');
    await p.evaluate(() => document.getElementById('set-close').click()); await sleep(900);

    // the leaderboards
    await p.evaluate(() => document.getElementById('lb-open').click());
    await p.waitForFunction(() => document.querySelector('#lb-modal .close'), null, { timeout: 20000 }).catch(() => {}); await sleep(900);
    const lh = await look('#lb-modal h2'), lc = await look('#lb-modal .close'), lt = await look('#lb-modal .tabs button:not(.on)');
    if (sh && lh) C.ok(lh.fs === sh.fs && lh.fw === sh.fw && lh.c === sh.c && lh.ff === sh.ff, `the leaderboards' heading isn't SETTINGS': ${JSON.stringify(lh)} vs ${JSON.stringify(sh)}`);
    if (sd && lc) C.ok(lc.fs === sd.fs && lc.ff === sd.ff && lc.c === sd.c && lc.r === sd.r && /gradient/.test(lc.bg), `the leaderboards' CLOSE isn't the brass main button (DONE): ${JSON.stringify(lc)} vs ${JSON.stringify(sd)}`);
    C.ok(lt && lt.r === '12px', `the leaderboards' tabs aren't chips: ${JSON.stringify(lt)}`);
    for (const o of await offs('#lb-modal')) C.ok(false, `the leaderboards: ${o}`);
    const lb = await behind(); C.ok(!lb.length, `the leaderboards: the title shows through behind them (${lb.join(', ')})`);
    await p.evaluate(() => { const c = document.querySelector('#lb-modal .close'); if (c) c.click(); }); await sleep(900);

    // FRIENDS
    const fr = await p.evaluate(() => { const f = document.getElementById('fr-open'); if (f && f.checkVisibility()) { f.click(); return true; } if (window.RSFriends && window.RSFriends.open) { window.RSFriends.open(); return true; } return false; });
    if (fr) { await p.waitForFunction(() => document.querySelector('#fr-modal h2'), null, { timeout: 20000 }).catch(() => {}); await sleep(900);
      const fh = await look('#fr-modal h2'), fc = await look('#fr-modal .foot button.go'), ft = await look('#fr-modal .tabs button:not(.on)');
      if (sh && fh) C.ok(fh.fs === sh.fs && fh.fw === sh.fw && fh.c === sh.c, `FRIENDS' heading isn't SETTINGS': ${JSON.stringify(fh)} vs ${JSON.stringify(sh)}`);
      if (sd && fc) C.ok(fc.fs === sd.fs && fc.ff === sd.ff && fc.r === sd.r && /gradient/.test(fc.bg), `FRIENDS' CLOSE isn't the brass main button (DONE): ${JSON.stringify(fc)} vs ${JSON.stringify(sd)}`);
      C.ok(ft && ft.r === '12px', `FRIENDS' tabs aren't chips: ${JSON.stringify(ft)}`);
      for (const o of await offs('#fr-modal')) C.ok(false, `FRIENDS: ${o}`);
      const fb = await behind(); C.ok(!fb.length, `FRIENDS: the title shows through behind it (${fb.join(', ')})`);
      // (a button that can't be used: dimmed, not see-through)
      const dis = await p.evaluate(() => { const e = document.createElement('button'); e.disabled = true; e.textContent = 'X'; const box = document.querySelector('#fr-modal .foot') || document.querySelector('#fr-modal .box'); box.append(e); const s = getComputedStyle(e); const r = { op: s.opacity, f: s.filter }; e.remove(); return r; });
      C.ok(dis.op === '1' && /saturate|brightness/.test(dis.f), `a button that can't be used in FRIENDS is see-through or not dimmed: ${JSON.stringify(dis)}`);
      await p.evaluate(() => window.RSFriends && window.RSFriends.close()); await sleep(600); }
    else console.log('  friends: no way to open FRIENDS here');
    C.ok(!p.errors.length, `errors: ${p.errors.slice(0, 2).join(' | ')}`);
  } finally { await b.close(); }
  return C.fails;
}
