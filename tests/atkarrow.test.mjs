// THE ATTACKER ARROW (main.js attackArrow): while someone's attacking you, a small arrow under the middle of the screen
// points at them relative to where you're looking (ahead = up, to your right = right, behind = down) and follows them
// as you turn; it goes when the attack's over. On an upright phone it overlaps nothing on the HUD.
import { launch, newPage, startGame, checker } from './lib/game.mjs';

const angDiff = (a, b) => { let d = (a - b) % 360; if (d > 180) d -= 360; if (d < -180) d += 360; return d; };
export default async function () {
  const C = checker('atkarrow'), b = await launch();
  try {
    const p = await newPage(b, { width: 390, height: 844, mobile: true });
    await startGame(p, { place: 'pub', mode: 'roam' });
    const step = (n = 3) => p.evaluate((n) => { RS.renderer.setAnimationLoop(null); for (let i = 0; i < n; i++) RS.sim(1 / 30); }, n);
    // nobody attacking: no arrow
    await step(); let s = await p.evaluate(() => ({ on: RS.atkArrow.on, el: !!document.querySelector('#atk-arrow.on') }));
    C.ok(!s.on && !s.el, 'an arrow with nobody attacking');
    // someone (a squad member) starts an attack on you; stand them off to one side, turn the view, read the arrow
    const read = () => p.evaluate(() => { const el = document.querySelector('#atk-arrow'), m = el && /rotate\(([-\d.]+)deg\)/.exec(el.style.transform);
      const d = RS.director, who = d.attackerOnMe(), cam = RS.player.camera, v = new RS.THREE_V(), f = new RS.THREE_V(); cam.getWorldPosition(v); const h = who.headPos(f.clone());
      cam.getWorldDirection(f); const vx = h.x - v.x, vz = h.z - v.z, fl = Math.hypot(f.x, f.z); const want = Math.atan2(vx * (-f.z / fl) + vz * (f.x / fl), vx * (f.x / fl) + vz * (f.z / fl)) * 180 / Math.PI;
      return { on: !!(el && el.classList.contains('on')), deg: m ? +m[1] : null, want, state: RS.atkArrow.deg }; });
    const ok = await p.evaluate(() => { const d = RS.director, c = d.cast.find(x => x.headPos && !x.disposed); if (!c) return false;
      RS.THREE_V = RS.player.camera.position.constructor; d.pending = { who: c, key: 'pepsi', t: 999, wait: 0 }; return true; });
    C.ok(ok, 'no squad member to attack');
    if (ok) {
      const seen = [];
      for (const turn of [0, Math.PI / 2, Math.PI / 2, Math.PI / 2]) {
        await p.evaluate((t) => { RS.player.flatYaw = (RS.player.flatYaw || 0) + t; }, turn); await step(2);
        const r = await read(); seen.push(r);
        C.ok(r.on, 'the arrow isn\'t showing during an attack');
        C.ok(r.deg !== null && Math.abs(angDiff(r.deg, r.want)) < 6, `the arrow points at ${r.deg}°, the attacker is at ${r.want.toFixed(1)}°`);
      }
      // turning a quarter each time: the arrow turned with it (a quarter the other way)
      for (let i = 1; i < seen.length; i++) C.ok(Math.abs(Math.abs(angDiff(seen[i].deg, seen[i - 1].deg)) - 90) < 20, `turning 90° moved the arrow ${angDiff(seen[i].deg, seen[i - 1].deg).toFixed(0)}°`);
      // it sits clear of the HUD's other parts (buttons, the top-left box, speech)
      const hit = await p.evaluate(() => { const a = document.querySelector('#atk-arrow').getBoundingClientRect(), out = [];
        for (const el of document.querySelectorAll('#touch .tbtn, #stick, #menu-btn, #chat-btn, #ron-cap.on, #nextAttack')) { const r = el.getBoundingClientRect(); if (!r.width || getComputedStyle(el).display === 'none') continue;
          if (a.left < r.right && r.left < a.right && a.top < r.bottom && r.top < a.bottom) out.push(el.id || el.className); } return out; });
      C.ok(!hit.length, 'the arrow overlaps ' + hit.join(', '));
      // the attack ends: the arrow goes
      await p.evaluate(() => { RS.director.pending = null; RS.director.cast.forEach(c => { c.busyAttacking = false; }); }); await step(2);
      s = await p.evaluate(() => ({ on: RS.atkArrow.on, el: !!document.querySelector('#atk-arrow.on') }));
      C.ok(!s.on && !s.el, 'the arrow stays after the attack');
    }
    for (const e of p.errors.slice(0, 3)) C.ok(false, e);
  } finally { await b.close(); }
  return C.fails;
}
