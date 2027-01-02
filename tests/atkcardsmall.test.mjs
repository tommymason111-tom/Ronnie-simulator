// SOMEONE ELSE'S ATTACK CARD (the owner, 2.31.335: "On multiplayer, if the attacker is not attacking your player then the
// notification of the attack should come up slightly smaller underneath the eat o meter on the top left. Make sure it
// doesn't overlap the meter at all"; then, 2.31.340: no tagline, no name chip, the one getting it in red with a dark edge,
// crisp, a bit smaller). On an upright iPhone (3x), a computer and a phone on its side: the card aimed at someone else is
// the page's own (#atk-mini: words and icon drawn sharp, not a picture scaled down), under the eat meter on the left; just
// the attack's line, with no "GONE VIRAL!" and no "OLIVER -> BETH" chip; their name in red, outlined; a long name wraps
// or shrinks inside the card; it overlaps nothing on the HUD (the meter, the buttons, the pills, the timers, the chat),
// keeps out of the clear middle of the screen, and is all on screen. Your own card (YOU) is the big one
// (the page's own too: tests/attackcards).
// SHOTS=dir saves each. AT=phone,pc,side for some of the sizes.
import fs from 'fs';
import { launch, newPage, startGame, checker } from './lib/game.mjs';
const SHOTS = process.env.SHOTS || '';
const HUD = ['menu-btn', 'chat-btn', 'mm-mini', 'btn-sprint', 'btn-emote', 'btn-eat', 'btn-throw', 'knob', 'stick', 'vc-bar', 'net-stats', 'pause-voice',
  'bagbox', 'tl-hud', 'eo-hud', 'nextAttack', 'hint', 'pu', 'pu-hud', 'warm-bar', 'mp-chip', 'chat-log', 'ron-cap', 'atk-arrow'];

const card = (vs) => {
  RS.renderer.setAnimationLoop(null); const fx = RS.attackFx, D = RS.director; D.nextAttackT = 1e9;
  fx.hideCard(); for (let i = 0; i < 20; i++) RS.sim(1 / 30, 1 / 30);
  fx.showCard({ key: 'flash', vs, name: 'Oliver', title: 'OLIVER BLINDS YOU WITH HIS CAMERA FLASH!', sub: 'GONE VIRAL!', icon: '', color: '#1f4fbf' });
  for (let i = 0; i < 20; i++) RS.sim(1 / 30, 1 / 30);
  const n = RS.notes(), c = n.find(r => r.k === 'attack card'), m = n.find(r => r.k === 'eat meter'), W = innerWidth, H = innerHeight, hud = [];
  for (const id of HUD_IDS) { const e = document.getElementById(id); if (!e || !e.getClientRects().length) continue; const st = getComputedStyle(e); if (st.visibility === 'hidden' || st.display === 'none' || +st.opacity < 0.2) continue;
    const q = e.getBoundingClientRect(); if (q.width > 2 && q.height > 2) hud.push({ k: id, x0: q.left, y0: q.top, x1: q.right, y1: q.bottom }); }
  for (const r of n) if (r.k !== 'attack card' && r.k !== 'eat meter' && !/^speech|^sign|^word/.test(r.k)) hud.push(r);
  const el = document.getElementById('atk-mini'), on = !!(el && el.style.display !== 'none' && fx.cardSmall), nm = on && el.querySelector('.am-nm'), tx = on && el.querySelector('.am-tx');
  const mini = on ? { text: el.textContent, name: nm && nm.textContent, red: nm && getComputedStyle(nm).color, outline: nm && getComputedStyle(nm).textShadow !== 'none', imgs: el.querySelectorAll('img,canvas').length,
    kids: el.children.length, fits: tx.scrollWidth <= tx.clientWidth + 1 && el.scrollHeight <= el.clientHeight + 1, font: parseFloat(tx.style.fontSize), svg: !!el.querySelector('svg') } : null;
  return { c, m, hud, W, H, small: fx.cardSmall, mini, meshOn: fx.card.visible };
};
const hit = (a, b) => a.x0 < b.x1 && a.x1 > b.x0 && a.y0 < b.y1 && a.y1 > b.y0;

export default async function () {
  const C = checker('atkcardsmall'), b = await launch();
  try {
    for (const [tag, vp] of [['phone', { width: 390, height: 844, mobile: true, dsf: 3 }], ['pc', { width: 1280, height: 720 }], ['side', { width: 844, height: 390, mobile: true }]].filter(([t]) => !process.env.AT || process.env.AT.split(',').includes(t))) {
      const p = await newPage(b, vp);
      await startGame(p, { place: 'pub', mode: 'everyone' });
      for (const vs of ['BETH', 'Bartholomew-Fitzgerald-Smythe']) {
        const r = await p.evaluate(`(() => { const HUD_IDS = ${JSON.stringify(HUD)}; return (${card})(${JSON.stringify(vs)}); })()`);
        const t = `${tag}/${vs.length > 4 ? 'long' : 'short'}`;
        if (SHOTS) { fs.mkdirSync(SHOTS, { recursive: true }); await p.evaluate(() => RS.renderer.render(RS.scene, RS.player.camera)); await p.screenshot({ path: `${SHOTS}/card-small-${tag}${vs.length > 4 ? '-long' : ''}.png` }); }
        const c = r.c, m = r.m, mi = r.mini;
        console.log(`  ${t} card ${JSON.stringify(c && [c.x0, c.y0, c.x1, c.y1].map(Math.round))} meter ${JSON.stringify(m && [m.x0, m.y0, m.x1, m.y1].map(Math.round))} ${JSON.stringify(mi)}`);
        C.ok(r.small && c && mi && !r.meshOn, `${t}: someone else's card isn't the small page card`);
        if (mi) {
          C.ok(!/GONE VIRAL/i.test(mi.text), `${t}: the tagline is still on it: ${mi.text}`);
          C.ok(!//.test(mi.text) && !/^\s*OLIVER\s+OLIVER/i.test(mi.text) && mi.kids === 2, `${t}: there's still a name chip: ${mi.text}`);
          C.ok(mi.name === vs.toUpperCase() && /^rgb\(2[0-9]{2}, [0-9]{1,2}, [0-9]{1,2}\)$/.test(mi.red) && mi.outline, `${t}: their name isn't in red with an edge: ${JSON.stringify(mi)}`);
          C.ok(mi.fits && mi.font >= 10, `${t}: the words don't fit the card: ${JSON.stringify(mi)}`);
          C.ok(mi.imgs === 0 && mi.svg, `${t}: the card's drawn from a picture, or its icon isn't sharp art: ${JSON.stringify(mi)}`);
        }
        if (c) {
          C.ok(c.x0 >= 0 && c.y0 >= 0 && c.x1 <= r.W && c.y1 <= r.H, `${t}: the card is off the screen ${JSON.stringify(c)}`);
          C.ok(!m || (!hit(c, m) && c.y0 >= m.y1), `${t}: the card isn't under the eat meter (or overlaps it) ${JSON.stringify({ c, m })}`);
          C.ok(c.x0 < r.W * 0.3 && c.x1 - c.x0 <= Math.min(r.W * 0.52, 290) + 1, `${t}: the card isn't small, on the left ${JSON.stringify(c)}`);
          const mid = { x0: r.W * 0.3, x1: r.W * 0.7, y0: r.H * 0.3, y1: r.H * 0.7 };
          C.ok(!hit(c, mid), `${t}: the card is in the clear middle of the screen ${JSON.stringify(c)}`);
          for (const h of r.hud) C.ok(!hit(c, h), `${t}: the card overlaps ${h.k} ${JSON.stringify({ c, h })}`);
        }
      }
      // your own card: the big one, as before
      await p.evaluate(() => RS.attackFx.page.warm('flash')); const y = await p.evaluate(`(() => { const HUD_IDS = []; return (${card})('YOU'); })()`);
      C.ok(!y.small && !y.meshOn && !y.mini && y.c && y.c.dom === 'atk-card' && (y.c.x1 - y.c.x0) > 300, `${tag}: your own card changed ${JSON.stringify(y.c)}`);
      if (SHOTS && tag === 'phone') { await p.evaluate(() => RS.renderer.render(RS.scene, RS.player.camera)); await p.screenshot({ path: `${SHOTS}/card-you-${tag}.png` }); }
      C.ok(!p.errors.length, `${tag}: page errors: ` + p.errors.slice(0, 3).join(' | '));
      await p.context().close();
    }
  } finally { await b.close(); }
  return C.fails;
}
