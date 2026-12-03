// VR IS PAUSED (js/config.js VR_ENABLED = false, owner 2026-12-03), on a browser that says it CAN do VR (a Quest's):
//   - nothing asks navigator.xr anything (no isSessionSupported, no requestSession), even pressing the hero's ENTER VR
//   - the title's devices row has no QUEST icon, no ENTER VR, no HEADSET how-to tab; in the game there's no PLAY IN VR
//   - it plays as the normal flat game, with no errors
//   - the dev toggle (sessionStorage rs_vr = '1') brings all of it back
import { launch, newPage, sleep, checker, startGame } from './lib/game.mjs';

const fakeXR = () => {      // a pretend Quest browser: VR supported, every call counted (a session never starts)
  window.__xr = { sup: 0, req: 0 };
  try { Object.defineProperty(navigator, 'xr', { configurable: true, value: { isSessionSupported: () => { window.__xr.sup++; return Promise.resolve(true); },
    requestSession: () => { window.__xr.req++; return Promise.reject(new Error('test: no headset')); }, addEventListener() {}, removeEventListener() {} } }); } catch (e) {}
};
const look = () => {
  const seen = (s) => { const e = document.querySelector(s); return !!e && getComputedStyle(e).display !== 'none' && !e.hidden && e.getClientRects().length > 0; };
  return { quest: seen('#devrow .dev[data-d="vr"]'), titleVR: seen('#title-vr'), headsetTab: seen('.tabs button[data-p="vr"]'),
    lit: [...document.querySelectorAll('#devrow .dev.on')].map(e => e.dataset.d), xr: { ...window.__xr } };
};

export default async function () {
  const C = checker('vroff'), b = await launch();
  try {
    for (const on of [false, true]) {
      const n = on ? 'rs_vr=1' : 'VR off', p = await newPage(b, { width: 390, height: 844, mobile: true });
      try {
        await p.addInitScript(fakeXR);
        if (on) await p.addInitScript(() => { try { sessionStorage.setItem('rs_vr', '1'); } catch (e) {} });
        await p.goto('http://game.local/index.html', { waitUntil: 'domcontentloaded' });
        await p.waitForFunction(() => !document.getElementById('boot'), null, { timeout: 30000 }).catch(() => {});
        await p.waitForFunction(() => window.ronnieHero, null, { timeout: 30000 }).catch(() => {});
        await sleep(1500);
        const t = await p.evaluate(look);
        if (!on) {
          C.ok(!t.quest && !t.titleVR && !t.headsetTab, `${n}: the title still offers VR ${JSON.stringify(t)}`);
          C.ok(!t.lit.includes('vr'), `${n}: the QUEST icon lit up ${JSON.stringify(t.lit)}`);
          await p.evaluate(() => { try { const r = window.ronnieHero && window.ronnieHero.enterVR && window.ronnieHero.enterVR(); if (r && r.catch) r.catch(() => {}); } catch (e) {} });
          await sleep(300);
          const x = await p.evaluate(() => ({ ...window.__xr }));
          C.ok(x.sup === 0 && x.req === 0, `${n}: navigator.xr was asked on the title ${JSON.stringify(x)}`);
        } else {
          C.ok(t.quest && t.titleVR && t.headsetTab, `${n}: the dev toggle didn't bring VR back on the title ${JSON.stringify(t)}`);
          C.ok(t.lit.includes('vr') && t.xr.sup > 0, `${n}: the headset wasn't recognised ${JSON.stringify(t)}`);
        }
        await startGame(p, { place: 'pub', mode: 'roam' });
        const g = await p.evaluate(() => ({ vrBtn: (() => { const e = document.getElementById('enter-vr'); return !!e && !e.hidden && getComputedStyle(e).display !== 'none'; })(),
          capable: document.body.classList.contains('vr-capable'), presenting: RS.renderer.xr.isPresenting, flat: !!RS.player.flatMode, xr: { ...window.__xr } }));
        if (!on) {
          C.ok(!g.vrBtn && !g.capable && !g.presenting, `${n}: the game offers VR ${JSON.stringify(g)}`);
          C.ok(g.flat, `${n}: not playing the flat game ${JSON.stringify(g)}`);
          C.ok(g.xr.sup === 0 && g.xr.req === 0, `${n}: navigator.xr was asked in the game ${JSON.stringify(g.xr)}`);
        } else C.ok(g.capable, `${n}: the game didn't offer PLAY IN VR with the dev toggle ${JSON.stringify(g)}`);
        C.ok(!p.errors.length, `${n}: page errors: ${p.errors.slice(0, 3).join(' | ')}`);
      } finally { await p.context().close(); }
    }
  } finally { await b.close(); }
  return C.fails;
}
