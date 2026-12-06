// A POWER-UP'S CARD NEVER OUTLIVES IT (owner, 2026-12-06: "the double chonk or any power up bit that stays there. Even
// after count down"). The reel card at the top (×2 DOUBLE CHONK!) and the countdown chips go when the power-up does: every
// power-up, a second one mid-reel or mid-effect (the same or another), the pause menu open (in a room the game runs on
// behind it), the tab hidden, sprinting, an attack card up, the round ending or a new game mid-power-up, and big skipped
// frames. A phone held upright, THE WHOLE SQUAD in the pub.
import { launch, newPage, startGame, checker } from './lib/game.mjs';
export default async function () {
  const C = checker('pustuck'), b = await launch();
  try {
    const p = await newPage(b, { width: 390, height: 844, mobile: true });
    await startGame(p, { place: 'pub', mode: 'everyone' });
    const r = await p.evaluate(async () => {
      const PU = RS.powerups, out = [], P = RS.player;
      RS.renderer.setAnimationLoop(null); RS.sim(0.3, 1 / 30);
      const shown = (id) => { const e = document.getElementById(id); return !!(e && e.getClientRects().length && getComputedStyle(e).display !== 'none' && getComputedStyle(e).visibility !== 'hidden'); };
      const chips = () => document.getElementById('pu-hud').children.length;
      const look = (what) => ({ what, reel: shown('pu-reel'), chips: chips(), active: Object.keys(PU.active).join(',') });
      const grab = (k) => { const o = PU.place(k, P.head.clone(), 'test' + Math.random()); o.y0 = P.head.y; RS.sim(1 / 30, 1 / 30); return o; };
      const bad = (s) => { if ((s.reel && !PU.reel) || (s.chips && !s.active)) out.push(s); };
      const fresh = () => { PU.reset(); RS.G.over = false; RS.sim(0.1, 1 / 30); };
      const kinds = Object.keys((await import('./js/powerups.js')).POWERUPS);
      for (const k of kinds) {
        fresh(); grab(k); RS.sim(3, 1 / 30); const s = look(k + ' after reel'); if (s.reel) out.push(s); bad(s);
        RS.sim(20, 1 / 30); const e = look(k + ' after its time'); if (e.reel || e.chips || e.active) out.push(e);
      }
      // a second orb mid-reel, then mid-effect: the same one and a different one
      for (const [a, c] of [['double', 'double'], ['double', 'speed']]) {
        fresh(); grab(a); RS.sim(0.4, 1 / 30); grab(c); RS.sim(3, 1 / 30); bad(look(a + '+' + c + ' mid-reel'));
        grab(c); RS.sim(3, 1 / 30); bad(look(a + '+' + c + ' mid-effect')); RS.sim(40, 1 / 30);
        const e = look(a + '+' + c + ' ended'); if (e.reel || e.chips || e.active) out.push(e);
      }
      // the pause menu (in a room the game carries on behind it): the power-up runs on and its card goes with it
      fresh(); grab('double'); RS.sim(0.5, 1 / 30); document.getElementById('menu-btn').click(); RS.sim(2, 1 / 30); bad(look('paused mid-reel'));
      RS.sim(20, 1 / 30); { const e = look('paused, its time up'); if (e.reel || e.chips) out.push(e); }
      document.querySelector('#pause .resume') && document.querySelector('#pause .resume').click(); RS.sim(0.5, 1 / 30);
      { const e = look('resumed'); if (e.reel || e.chips) out.push(e); }
      // the tab hidden during the countdown (switching apps pauses), sprinting, an attack card
      fresh(); grab('speed'); RS.sim(2.5, 1 / 30); Object.defineProperty(document, 'hidden', { value: true, configurable: true }); document.dispatchEvent(new Event('visibilitychange'));
      RS.sim(20, 1 / 30); delete document.hidden; { const e = look('tab hidden, its time up'); if (e.reel || e.chips) out.push(e); }
      document.querySelector('#pause .resume') && document.querySelector('#pause .resume').click();
      fresh(); const sp = document.getElementById('btn-sprint'); if (sp) sp.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
      grab('hoover'); try { RS.attackFx.show && RS.attackFx.show('tommy'); } catch (e) {} RS.sim(3, 1 / 30); bad(look('sprint + attack'));
      RS.sim(20, 1 / 30); if (sp) sp.dispatchEvent(new PointerEvent('pointerup', { bubbles: true })); { const e = look('sprint + attack, over'); if (e.reel || e.chips || e.active) out.push(e); }
      // the round ends mid-reel and mid-effect
      fresh(); grab('double'); RS.sim(0.4, 1 / 30); RS.G.over = true; RS.sim(3, 1 / 30); { const e = look('round over mid-reel'); if (e.reel || e.chips) out.push(e); }
      fresh(); grab('double'); RS.sim(3, 1 / 30); RS.G.over = true; RS.sim(1, 1 / 30); { const e = look('round over mid-effect'); if (e.reel || e.chips) out.push(e); }
      fresh(); grab('double'); RS.sim(3, 1 / 30); PU.reset(); { const e = look('new game mid-effect'); if (e.reel || e.chips) out.push(e); }
      // lag: big skipped frames
      fresh(); grab('double'); RS.sim(2, 1); bad(look('lag mid-effect')); RS.sim(30, 5); { const e = look('lag, over'); if (e.reel || e.chips || e.active) out.push(e); }
      // the safety: a card whose power-up isn't on any more goes (whatever left it there)
      fresh(); grab('double'); RS.sim(3, 1 / 30); PU.active = {}; PU.reel = null; PU.rEl.hidden = false; PU.rEl.style.display = 'flex'; RS.sim(0.5, 1 / 30);
      { const e = look('orphaned card'); if (e.reel || e.chips) out.push(e); }
      RS.G.over = false;
      return { kinds, out };
    });
    console.log('  kinds:', r.kinds.join(','), ' stuck:', JSON.stringify(r.out).slice(0, 600));
    C.ok(r.kinds.length >= 4, 'no power-ups found');
    C.ok(!r.out.length, 'a power-up card outlived its power-up: ' + JSON.stringify(r.out).slice(0, 400));
    C.ok(!p.errors.length, 'errors ' + p.errors.slice(0, 2).join(' | '));
  } finally { await b.close(); }
  return C.fails;
}
