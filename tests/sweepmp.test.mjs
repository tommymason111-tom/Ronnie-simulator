// SUPERMARKET SWEEP in a room (two real games): everyone sees everyone else's trolley rolling along in front of them,
// with what they've got in it; and a Lidl bag grabbed in the sweep opens and then goes, for everyone (there's no throwing in it)
import { launch, newPage, sleep, checker } from './lib/game.mjs';
import { startRoomHost } from './lib/roomhost.mjs';
const WHO = [['HOSTY', 'lewis'], ['BETH', 'chloe']];
export default async function () {
  const C = checker('sweepmp'), host = await startRoomHost(), b = await launch();
  try {
    const pages = [];
    for (const [name, ch] of WHO) { const p = await newPage(b, { width: 390, height: 844, mobile: true }); p.pname = name; p.ch = ch; pages.push(p); await p.goto('http://game.local/index.html?relay=' + encodeURIComponent(host.url)); await p.waitForTimeout(1200); }
    const ev = (p, f, a) => p.evaluate(f, a), cl = (p, s) => ev(p, (s) => document.querySelector(s).click(), s);
    const join = async (p, code) => { await cl(p, '.playbtn'); await sleep(400); await cl(p, '#pick-multi'); await sleep(400);
      await ev(p, ([n, c]) => { localStorage.setItem('rs_uname', n); document.querySelector(`#char-grid .mate[data-id="${c}"]`).click(); }, [p.pname, p.ch]); await cl(p, '#char-next'); await sleep(400);
      if (!code) { await cl(p, '#mp-host2'); await p.waitForFunction(() => window.ronnieMP && ronnieMP.net && ronnieMP.net.code && ronnieMP.net.status === 'on', null, { timeout: 60000 }); return ev(p, () => ronnieMP.net.code); }
      await ev(p, (c) => { document.querySelector('#mp-code2').value = c; document.querySelector('#mp-join2').click(); }, code); await p.waitForFunction(() => window.ronnieMP && ronnieMP.net && ronnieMP.net.status === 'on', null, { timeout: 60000 }); };
    const H = pages[0], code = await join(H); for (const p of pages.slice(1)) await join(p, code);
    await cl(H, '#room-go'); await sleep(400); await ev(H, () => document.querySelector('.scene[data-id="shop"]').click()); await sleep(300);
    await ev(H, () => document.querySelector('.screen[data-s="place"] .bigbtn').click()); await sleep(500);
    await ev(H, () => { const f = () => document.querySelector('.flip[data-id="sweep"]'); f() && f().click(); }); await sleep(300);
    await ev(H, () => document.querySelector('.screen[data-s="mode"] .bigbtn').click()); await sleep(500);
    for (const q of pages) await ev(q, () => { const m = window.ronnieMP; if (m && m.net && m.role === 'join' && !m.ready) document.querySelector('#room-ready').click(); }).catch(() => {}); await sleep(1500);
    await cl(H, '#go');
    for (const p of pages) await p.waitForFunction(() => { const st = document.getElementById('start'); const inG = window.RS && document.body.classList.contains('ready') && st && st.classList.contains('gone'); if (inG) { const b = document.querySelector('#play-flat'); if (b && b.offsetParent) b.click(); } return inG && RS.director.mode; }, null, { timeout: 300000, polling: 700 });
    const G = pages[1];
    // each grabs some food: it goes in their trolley, and the other player sees that trolley in front of them, filling up
    const grab = (p) => ev(p, () => { const D = RS.director, out = { remote: !!D.remote, running: D.running, mode: D.mode, sweep: !!D.sweep, trolley: !!(D.trolley && D.trolley.parent) };
      const P = RS.player, f = RS.items.items.filter(it => !it.dead && !it.def.prop && !it.def.veg && !it.heldBy).slice(0, 3); for (const it of f) { RS.player.onGrab ? RS.player.onGrab(it) : D.sweepGrab(it); }
      out.mine = D.sweep ? D.sweep.items : null; return out; });
    const gh = await grab(H), gg = await grab(G); await sleep(4000);
    const seen = async (p) => ev(p, () => { const D = RS.director, o = D.otherTrolleys ? [...D.otherTrolleys.values()] : []; return o.map(t => ({ n: t.g.children.length, vis: !!t.g.parent })); });
    const sh = await seen(H), sg = await seen(G);
    console.log('  ' + JSON.stringify({ gh, gg, sh, sg }));
    C.ok(gh.mine >= 3 && gg.mine >= 3, `grabbing food didn't fill both trolleys: ${JSON.stringify({ gh, gg })}`);
    C.ok(sh.length === 1 && sh[0].vis && sh[0].n > 12, `the host can't see BETH's trolley with her food in it: ${JSON.stringify(sh)}`);
    C.ok(sg.length === 1 && sg[0].vis && sg[0].n > 12, `BETH can't see the host's trolley with their food in it: ${JSON.stringify(sg)}`);
    // a Lidl bag: grabbed in the sweep, it comes up, opens and then goes (you can't throw it anywhere); BETH sees it
    // open (bagopen.js) and it's gone for her too
    const nid = await ev(H, () => { const P = RS.player; const it = RS.items.spawn('lidlbag', P.head.clone().addScaledVector(P.fwd, 0.6)); window.__bag = it; return it.nid; });
    await sleep(1500);      // (BETH's game has it by now)
    const watch = ev(G, async (nid) => { let saw = false; for (let i = 0; i < 250; i++) { if (RS.bagOpen.others.has(nid)) saw = true; const there = RS.items.items.some(x => x.nid === nid && !x.dead); if (saw && !there) return { saw, gone: true }; await new Promise(r => setTimeout(r, 80)); } return { saw, gone: !RS.items.items.some(x => x.nid === nid && !x.dead) }; }, nid);
    const bag = await ev(H, async () => { const P = RS.player, it = window.__bag; P.flatGrab ? P.flatGrab(it) : RS.player.onGrab(it); for (let i = 0; i < 200 && !it.dead; i++) await new Promise(r => setTimeout(r, 80)); return { opened: !!it.opened, dead: !!it.dead, empty: !P.flatHolder.held }; });
    const sawG = await watch;
    C.ok(bag.opened && bag.dead && bag.empty, `the Lidl bag didn't open and go in the sweep: ${JSON.stringify(bag)}`);
    C.ok(sawG.saw && sawG.gone, `BETH didn't see the host's Lidl bag open, or it's still there for her: ${JSON.stringify(sawG)}`);
    // ...and one BETH opens: the host sees it open, puts out what was in it (everyone's food) and it's gone there too
    const nid2 = await ev(H, () => { const P = RS.player; const it = RS.items.spawn('lidlbag', P.head.clone().addScaledVector(P.fwd, 0.9)); return it.nid; });
    await sleep(1500);
    const watchH = ev(H, async (nid) => { const before = new Set(RS.items.items); let saw = null; for (let i = 0; i < 250; i++) { const r = RS.bagOpen.others.get(nid); if (r) saw = r.kinds.slice(); const there = RS.items.items.some(x => x.nid === nid && !x.dead); if (saw && !there) break; await new Promise(r => setTimeout(r, 80)); }
      const out = saw ? RS.items.items.filter(x => !before.has(x) && !x.dead && saw.includes(x.type)).length : 0; return { saw, out, gone: !RS.items.items.some(x => x.nid === nid && !x.dead) }; }, nid2);
    const bagG = await ev(G, async (nid) => { const P = RS.player, it = RS.items.items.find(x => x.nid === nid && !x.dead); if (!it) return { found: false }; P.flatGrab(it); const kinds = RS.bagOpen.mine && RS.bagOpen.mine.kinds.slice();
      for (let i = 0; i < 200 && !it.dead; i++) await new Promise(r => setTimeout(r, 80)); return { found: true, kinds, dead: !!it.dead, empty: !P.flatHolder.held && !RS.bagOpen.busy }; }, nid2);
    const sawH = await watchH;
    C.ok(bagG.found && bagG.kinds && bagG.dead && bagG.empty, `BETH's Lidl bag didn't open and go: ${JSON.stringify(bagG)}`);
    C.ok(sawH.saw && sawH.gone && sawH.out === sawH.saw.length && JSON.stringify(sawH.saw) === JSON.stringify(bagG.kinds), `the host didn't see BETH's bag open, put out what was in it, or lose it: ${JSON.stringify({ sawH, bagG })}`);
    for (const p of pages) C.ok(!p.errors.length, `${p.pname}: ` + p.errors.slice(0, 3).join(' | '));
  } finally { await b.close(); await host.close(); }
  return C.fails;
}
