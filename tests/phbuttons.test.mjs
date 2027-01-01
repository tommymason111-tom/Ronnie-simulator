// PROP HUNT'S BUTTONS AND BOXES in a real room (two fake players, the bots make it six), waiting, hiding, seeking and found, upright and on its side (five
// sizes): every button of its own all on the screen and what a tap on it presses, nothing of the HUD on anything else, the middle of an upright phone clear
// (lib/hudoverlap.js, lib/btncheck.js). `buttons` only looks at START, before a round. SIZES=844x390  ROLES=seeker | hider (two sizes at a go in 90 s)  SHOTS=dir
import fs from 'fs';
import { launch, newPage, sleep, checker } from './lib/game.mjs';
import { startRoomHost } from './lib/roomhost.mjs';
const LIB = ['hudoverlap', 'btncheck'].map(f => fs.readFileSync(new URL(`./lib/${f}.js`, import.meta.url), 'utf8')), SHOTS = process.env.SHOTS || '';
const ROLES = (process.env.ROLES || 'seeker,hider').split(',');
const SIZES = (process.env.SIZES || '390x844,320x568,844x390,667x375,568x320').split(',').map(s => s.split('x').map(Number));
export default async function () {
  const C = checker('phbuttons'), host = await startRoomHost(), b = await launch(), p = await newPage(b, { width: 390, height: 844, mobile: true }), ev = (f, a) => p.evaluate(f, a);
  try {
    await p.addInitScript(() => { try { sessionStorage.setItem('rs_devmp_ok', '1'); } catch (e) {} });
    await p.goto(`http://game.local/index.html?q=low&devmp=2&relay=${encodeURIComponent(host.url)}`, { timeout: 60000 });
    await p.waitForFunction(() => { const m = window.ronnieMP; return m && m.net && m.net.players.size === 2 && [...m.net.players.values()].every(q => q.ready); }, null, { timeout: 60000, polling: 200 });
    await ev(() => document.getElementById('room-go').click()); await sleep(400); await ev(() => { document.querySelector('.scene[data-id="pub"]').click(); document.querySelector('.screen[data-s="place"] .bigbtn').click(); }); await sleep(400);
    for (let k = 0; k < 4 && !(await ev(() => document.querySelector('.flip[data-id="prophunt"]').classList.contains('sel'))); k++) { await ev(() => document.querySelector('.flip[data-id="prophunt"]').click()); await sleep(350); }
    await ev(() => { const n = document.querySelector('.screen.on[data-s="mode"] .bigbtn'); n && n.click(); }); await sleep(400); await ev(() => document.getElementById('go').click());
    await p.waitForFunction(() => { const st = document.getElementById('start'), g = window.RS && document.body.classList.contains('ready') && st && st.classList.contains('gone'); if (g) { const bt = document.querySelector('#play-flat'); if (bt && bt.offsetParent) bt.click(); } return g && !RS.player.menuLock && RS.director.prophunt && !document.querySelector('#loadscreen.on'); }, null, { timeout: 80000, polling: 300 });
    for (const s of LIB) await p.addScriptTag({ content: s });
    const look = async (what) => { for (const [w, h] of SIZES) { await p.setViewportSize({ width: w, height: h }); await sleep(350); await ev(() => { dispatchEvent(new Event('resize')); window.__layoutHud && window.__layoutHud(); }); await sleep(250);
        const get = () => ev(async () => { await window.__hudSettle({}, 3000); const up = [...document.querySelectorAll('#ph-ui button')].filter(e => e.checkVisibility()).map(e => e.className.split(' ')[0]); return { up, ov: window.__hudOverlap({}).map(o => `${o.a} over ${o.b} by ${o.w}x${o.h} [${o.at}]`), bt: (await window.__btnCheck('#ph-ui')).map(o => `${o.what} ${o.why}`), mid: innerHeight > innerWidth ? window.__hudMiddle({}).map(o => 'middle: ' + o) : [] }; });
        let r = await get(), bad = [...r.ov, ...r.bt, ...r.mid]; if (bad.length) { await sleep(500); r = await get(); bad = [...r.ov, ...r.bt, ...r.mid]; }
        console.log(`  ${what} at ${w}x${h}: ${r.up.join(' ') || 'no buttons'}${bad.length ? ': ' + bad.join(' | ') : ': clear'}`); C.ok(!bad.length, `${what} at ${w}x${h}: ${bad.slice(0, 4).join(' | ')}`); C.ok(r.up.length, `${what} at ${w}x${h}: none of its buttons are up`);
        if (SHOTS) await p.screenshot({ path: `${SHOTS}/ph_${what.replace(/\W+/g, '_')}_${w}.png` }).catch(() => {}); } };
    const role = () => ev(() => { const m = RS.director.prophunt, me = m.mine() || {}; return [m.phase, me.role, me.found ? 'found' : ''].join(' ').trim(); });
    if (ROLES[0] !== 'hider') await look('waiting'); await ev(() => { const m = RS.director.prophunt; m.bots.hostUpdate = () => {}; m.hostIn = () => {}; m.doStart(); });      // (nobody else plays: found in the first second, there'd be no hider's buttons to look at)
    await sleep(1500);
    // (moved on by the host's own clock; the other job's the next round, or the one after)
    const on = (f) => ev((f) => { const m = RS.director.prophunt, t = performance.now() / 1000; if (!m.H) return; if (f === 'hold') m.H.ends = t + 600; else if (m.phase === 'roundend') m.H.nextAt = t; else m.H.ends = t; }, f), calm = () => ev(() => { const m = RS.director.prophunt; m.splashEl.classList.remove('on'); RS.opening && RS.opening.cut && RS.opening.cut(); });
    for (const want of ROLES) { let r = ''; for (let k = 0; k < 24 && !(r = await role()).startsWith('hide ' + want); k++) { await on(); await sleep(1100); } C.ok(r.startsWith('hide ' + want), `never got to be a ${want}: ${r}`);
      await on('hold'); await sleep(600); await calm(); await look(want + ' while they hide'); await on(); await sleep(1200); await on('hold'); await calm(); C.ok((await role()) === 'seek ' + want, `the seeking never began: ${await role()}`); await look(want + ' seeking');
      if (want === 'hider') { await ev(() => { RS.director.prophunt.mine().found = true; }); await sleep(500); await look('found'); await ev(() => { RS.director.prophunt.mine().found = false; }); } }
    C.ok(!p.errors.length, 'page errors: ' + p.errors.slice(0, 3).join(' | '));
  } finally { await b.close(); await host.close(); }
  return C.fails;
}
