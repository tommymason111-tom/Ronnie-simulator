// SOMEONE ELSE'S ATTACK CARD (the owner, 2.31.335: "On multiplayer, if the attacker is not attacking your player then the
// notification of the attack should come up slightly smaller underneath the eat o meter on the top left. Make sure it
// doesn't overlap the meter at all"). On an upright phone, a computer and a phone on its side: the card aimed at someone
// else ("OLIVER -> BETH") sits under the eat meter, smaller than your own, on the left; it overlaps nothing on the HUD
// (the meter, the buttons, the pills, the timers, the chat), keeps out of the clear middle of the screen, and is all on
// screen. Your own card (YOU) is the same as before: the big one in the middle. SHOTS=dir saves each.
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
  return { c, m, hud, W, H, small: fx.cardSmall };
};
const hit = (a, b) => a.x0 < b.x1 && a.x1 > b.x0 && a.y0 < b.y1 && a.y1 > b.y0;

export default async function () {
  const C = checker('atkcardsmall'), b = await launch();
  try {
    for (const [tag, vp] of [['phone', { width: 390, height: 844, mobile: true }], ['pc', { width: 1280, height: 720 }], ['side', { width: 844, height: 390, mobile: true }]]) {
      const p = await newPage(b, vp);
      await startGame(p, { place: 'pub', mode: 'everyone' });
      const r = await p.evaluate(`(() => { const HUD_IDS = ${JSON.stringify(HUD)}; return (${card})('BETH'); })()`);
      if (SHOTS) { fs.mkdirSync(SHOTS, { recursive: true }); await p.evaluate(() => RS.renderer.render(RS.scene, RS.player.camera)); await p.screenshot({ path: `${SHOTS}/card-small-${tag}.png` }); }
      const c = r.c, m = r.m;
      console.log(`  ${tag} card ${JSON.stringify(c && [c.x0, c.y0, c.x1, c.y1].map(Math.round))} meter ${JSON.stringify(m && [m.x0, m.y0, m.x1, m.y1].map(Math.round))} hud ${r.hud.map(h => h.k).join(',')}`);
      C.ok(r.small && c, `${tag}: someone else's card isn't the small one`);
      if (c) {
        C.ok(c.x0 >= 0 && c.y0 >= 0 && c.x1 <= r.W && c.y1 <= r.H, `${tag}: the card is off the screen ${JSON.stringify(c)}`);
        C.ok(!m || (!hit(c, m) && c.y0 >= m.y1), `${tag}: the card isn't under the eat meter (or overlaps it) ${JSON.stringify({ c, m })}`);
        C.ok(c.x0 < r.W * 0.3, `${tag}: the card isn't on the left ${JSON.stringify(c)}`);
        const mid = { x0: r.W * 0.3, x1: r.W * 0.7, y0: r.H * 0.3, y1: r.H * 0.7 };
        C.ok(!hit(c, mid), `${tag}: the card is in the clear middle of the screen ${JSON.stringify(c)}`);
        for (const h of r.hud) C.ok(!hit(c, h), `${tag}: the card overlaps ${h.k} ${JSON.stringify({ c, h })}`);
      }
      // your own card: the big one, as before
      const y = await p.evaluate(`(() => { const HUD_IDS = []; return (${card})('YOU'); })()`);
      C.ok(!y.small && y.c && (y.c.x1 - y.c.x0) > (c ? (c.x1 - c.x0) * 1.2 : 0), `${tag}: your own card changed ${JSON.stringify(y.c)}`);
      if (SHOTS && tag === 'phone') { await p.evaluate(() => RS.renderer.render(RS.scene, RS.player.camera)); await p.screenshot({ path: `${SHOTS}/card-you-${tag}.png` }); }
      C.ok(!p.errors.length, `${tag}: page errors: ` + p.errors.slice(0, 3).join(' | '));
      await p.context().close();
    }
  } finally { await b.close(); }
  return C.fails;
}
