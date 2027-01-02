// THE SCREEN IN A ROOM, ON A PHONE: every busy mode with the multiplayer bits showing (the corner's buttons, the room
// chip, a chat line, the voice button), portrait and on its side: no bit of text may sit on another, or off the screen,
// and the Boss Fight has no top-left box (its own health bar says it all). VIEWS=390x844,844x390 MODES=garden/boss,...
// (lib/textcheck.js reads every bit of text on the screen)
import fs from 'fs';
import { launch, newPage, sleep, checker } from './lib/game.mjs';
import { startRoomHost } from './lib/roomhost.mjs';
const CHECK = fs.readFileSync(new URL('./lib/textcheck.js', import.meta.url), 'utf8'), SHOTS = process.env.SHOTS || '';
// THE MIDDLE OF AN UPRIGHT PHONE stays clear (the owner's rule): nothing of the HUD in the box 30-70% across and down.
// (Search & Destroy's PICKING TEAMS screen and its shop are whole screens, not HUD: the owner asked for them to be)
// World markers (A/B, the bomb, name tags), the crosshair and its hit marks, and whole-screen tints don't count
// (#sd-pick, the S&D buy picker, is a whole screen of its own, not a HUD on the game: exempt, like in lib/hudoverlap.js)
const CENTRE = () => { const W = innerWidth, H = innerHeight, bx = [W * 0.3, H * 0.3, W * 0.7, H * 0.7], out = [];
  const skip = '#sd-pick, #sd-teams, #sd-cross, #sd-dir, #sd-dn, #sd-adot, #sd-marks, #sd-scope, #sd-flash, #sd-vig, #sd-dead, #__shotimg, #ph-cross, canvas';
  for (const el of document.body.querySelectorAll('*')) { if (el.closest(skip) || !el.checkVisibility || !el.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue;
    const r = el.getBoundingClientRect(); if (r.width < 2 || r.height < 2 || r.width * r.height > 0.8 * W * H) continue;
    if (!(r.left < bx[2] && r.right > bx[0] && r.top < bx[3] && r.bottom > bx[1])) continue;
    const cs = getComputedStyle(el), text = [...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim()), paint = text || /IMG|BUTTON|SVG|INPUT/.test(el.tagName) || cs.backgroundImage !== 'none' || !/rgba\(0, 0, 0, 0\)|transparent/.test(cs.backgroundColor) || parseFloat(cs.borderTopWidth) > 0;
    if (paint) out.push((el.id ? '#' + el.id : el.tagName.toLowerCase() + '.' + String(el.className).split(' ')[0]) + ' ' + [r.left, r.top, r.right, r.bottom].map(Math.round).join(',')); }
  return out.slice(0, 6); };
const LIST = (process.env.MODES || 'garden/boss,pub/everyone,pub/runpub,pub/imposter,shop/snd,pub/bulkoffr').split(',');
const VIEWS = (process.env.VIEWS || '390x844,844x390').split(',').map(v => v.split('x').map(Number));
export default async function () {
  const C = checker('hudlayout'), host = await startRoomHost(), b = await launch();
  try {
    for (const [W, H] of VIEWS) for (const pm of LIST) { const [place, mode] = pm.split('/');
      const p = await newPage(b, { width: W, height: H, mobile: true, warm: !!process.env.WARM });
      try {
        await p.addInitScript(() => { try { sessionStorage.setItem('rs_devmp_ok', '1'); } catch (e) {} });
        await p.goto(`http://game.local/index.html?devmp=2&relay=${encodeURIComponent(host.url)}`, { timeout: 240000 });
        await p.waitForFunction(() => { const m = window.ronnieMP; return m && m.net && m.net.players.size === 2 && [...m.net.players.values()].every(q => q.ready); }, null, { timeout: 90000 });
        const ev = (f, a) => p.evaluate(f, a);
        await ev(() => document.getElementById('room-go').click()); await sleep(500);
        await ev((pl) => { document.querySelector(`.scene[data-id="${pl}"]`).click(); document.querySelector('.screen[data-s="place"] .bigbtn').click(); }, place); await sleep(600);
        for (let k = 0; k < 4 && !(await ev((m) => { const f = document.querySelector(`.flip[data-id="${m}"]`); return !f || f.classList.contains('sel'); }, mode)); k++) { await ev((m) => document.querySelector(`.flip[data-id="${m}"]`).click(), mode); await sleep(350); }
        await ev(() => { const n = document.querySelector('.screen.on[data-s="mode"] .bigbtn'); n && n.click(); }); await sleep(600);
        await ev(() => document.getElementById('go').click());
        await p.waitForFunction(() => { const st = document.getElementById('start'), g = window.RS && document.body.classList.contains('ready') && st && st.classList.contains('gone'); if (g) { const bt = document.querySelector('#play-flat'); if (bt && bt.offsetParent) bt.click(); } return g && !RS.player.menuLock; }, null, { timeout: 240000, polling: 700 });
        if (/^bulkoff/.test(mode)) await ev((m) => RS.newGame(m), mode);      // (the eat-off's variants are behind its card's STEP 2: straight into the ranked one)
        if (mode === 'boss') await p.waitForFunction(() => document.querySelector('#boss-hud.on') && !document.body.classList.contains('boss-cine'), null, { timeout: 120000 }).catch(() => {});
        await p.waitForFunction(() => { const l = document.getElementById('loadscreen'); return !l || !l.getBoundingClientRect().width || getComputedStyle(l).visibility === 'hidden'; }, null, { timeout: 60000 }).catch(() => C.ok(false, `${W}x${H} ${mode}: the loading screen never went`));      // (a slow machine: its pictures were taken for the match's)
        await sleep(+(process.env.WAITS || 6000));
        // a chat line or two, so the log shows
        await ev(() => { const c = window.__fakes && window.__fakes.bots[0]; if (c) c.send({ t: 'chat', s: 'come on lads' }); });
        await sleep(1500); await ev(() => window.__layoutHud && window.__layoutHud()); await sleep(400);
        if (SHOTS) await p.screenshot({ path: `${SHOTS}/hud_${mode}_${W}.png` }).catch(() => {});
        await ev(CHECK); const probs = (await ev(() => window.__textCheck())).filter(o => o.kind === 'text on text' || o.kind === 'off the side of the screen');
        const info = await ev(() => ({ meter: !!(RS.player.wrist && RS.player.wrist.visible), warm: RS.warm && RS.warm() }));
        console.log(`  ${W}x${H} ${mode}: top-left box ${info.meter} ${probs.length ? '\n    ' + probs.map(o => `${o.kind}: ${o.text} × ${o.by || ''} | ${o.where}`).join('\n    ') : 'no overlaps'}`);
        for (const o of probs) C.ok(false, `${W}x${H} ${mode}: ${o.kind}: ${o.text} × ${o.by || ''} (${o.where})`);
        // SPEECH BUBBLES: someone right in front of you says a long line: their bubble shows at its own spot just over their
        // head, as the owner drew it (2.31.262: its bottom about its own height over their hair), never moved or hidden for
        // the HUD or a banner (they're drawn over it). (It used to rise out of the middle of the screen, 200px up on a long tail)
        // (the opening words are the exception, 2026-12-29: a bubble that would be on the band waits, its time stopped, until the
        // band's shut (tests/ingame.test.mjs). The band goes by the game's clock, slow on a slow machine: so let it finish first)
        if (W < H) await p.waitForFunction(() => !window.RS.opening || !window.RS.opening.on, null, { timeout: 60000 }).catch(() => C.ok(false, `${W}x${H} ${mode}: the opening words never closed`));
        if (W < H) { const sb = await ev(async () => { const P = RS.player, c = RS.cast.find(c => c.bubble && c.rag && c.rag.mesh && c.rag.group.visible && !c.benched && !c.netDriven && !c.down && c.showLine); if (!c) return null;
          const e = P.head, f = P.fwd; c.rag.placeAt(e.x + f.x * 2.2, e.z + f.z * 2.2, Math.atan2(-f.x, -f.z)); c.showLine('Ronnie, put the pie down. PUT. IT. DOWN. I am not asking twice, big man.', 5, 0); const f0 = RS.renderer.info.render.frame;
          for (let i = 0; i < 30 && !(c.bubble.visible && c.bubble.material.opacity > 0.95); i++) await new Promise(r => setTimeout(r, 100));
          const H = innerHeight, me = RS.notes().find(n => n.k === 'speech ' + c.id), u = c.bubble.userData, t = c.headTop(new RS.THREE.Vector3()).project(RS.player.camera);
          return { id: c.id, op: +c.bubble.material.opacity.toFixed(2), cp: c.pos && [c.pos.x, c.pos.z].map(v => +v.toFixed(1)), eye: [e.x, e.z].map(v => +v.toFixed(1)), why: { seen: u.seen, seeK: +(u.seeK || 0).toFixed(2), clear: u.clearLine, frames: RS.renderer.info.render.frame - f0 },
            hug: me ? { gap: Math.round((1 - t.y) / 2 * H - me.y1), boxH: Math.round(me.y1 - me.y0) } : null }; });
          if (SHOTS) await p.screenshot({ path: `${SHOTS}/hud_speech_${mode}_${W}.png` }).catch(() => {});
          console.log(`  ${W}x${H} ${mode}: the speaker's bubble ${sb ? sb.op : '-'} shown, over their head by ${sb && sb.hug ? sb.hug.gap + 'px (box ' + sb.hug.boxH + 'px tall)' : '-'} ${sb ? JSON.stringify(sb.why) : ''}`);
          C.ok(!sb || (sb.op > 0.9 && sb.hug), `${W}x${H} ${mode}: someone right in front of you, their speech bubble didn't show: ${JSON.stringify(sb)}`);
          C.ok(!sb || !sb.hug || (sb.hug.gap >= 0.6 * sb.hug.boxH && sb.hug.gap <= 1.3 * sb.hug.boxH), `${W}x${H} ${mode}: the speech bubble isn't at its spot just over its speaker: ${JSON.stringify(sb && sb.hug)}`); }
        // nothing over the touch buttons (the chat lines used to land on SPRINT with a phone on its side), and the
        // Boss Fight shows no EMOTE button or room chip on a phone
        const onBtns = await ev(() => { const box = (id) => { const e = document.getElementById(id); if (!e || !e.offsetParent || getComputedStyle(e).visibility === 'hidden') return null; const r = e.getBoundingClientRect(); return r.width ? r : null; };
          const hit = (a, b) => a && b && a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
          return ['chat-log', 'mp-chip', 'boss-hud', 'imp-tasks', 'ph-feed', 'rp-events', 'rp-orders'].flatMap(i => ['btn-sprint', 'btn-emote', 'btn-eat', 'btn-throw', 'knob'].filter(j => hit(box(i), box(j))).map(j => `${i} on ${j}`)); });
        C.ok(!onBtns.length, `${W}x${H} ${mode}: panels over the touch buttons: ${onBtns.join(', ')}`);
        // THE MAP (minimap.js): the small one in the left column, clear of the corner's buttons and the touch buttons;
        // the big one opened from it: its title, key and CLOSE on the screen with nothing on top of each other
        if (W < H && (mode === 'snd' || mode === 'prophunt' || process.env.WARM)) { const c0 = await ev(CENTRE); C.ok(!c0.length, `${W}x${H} ${mode}${process.env.WARM ? ' (warm-up)' : ''}: the middle of the screen isn't clear: ${c0.join(' | ')}`); }
        if (mode === 'snd' && !process.env.WARM) {
          if (W < H) { const shopC = await ev(() => { const s = RS.director.snd; if (s.phase === 'buy' && !s.pickOpen) s.openPicker(); return s.pickOpen; }); await sleep(400); if (shopC) { const pz = await ev(() => { const b = document.getElementById('menu-btn'), r = b.getBoundingClientRect(), u = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return r.width > 10 && (u === b || b.contains(u)); }); C.ok(pz, `${W}x${H} snd: PAUSE isn't on top of the shop`); } }      // (the shop may fill the screen now: the owner's call)
          // (into the round: the shop shut and the clock run on to LIVE)
          await p.waitForFunction(() => { const s = RS.director.snd; return s && s.phase !== 'wait'; }, null, { timeout: 60000 }).catch(() => {});
          await ev(() => { const s = RS.director.snd; s.closePicker(); if (s.H && s.phase === 'buy') s.H.ends = s.clock; });
          await p.waitForFunction(() => RS.director.snd.phase === 'live', null, { timeout: 60000 }).catch(() => {}); await ev(() => RS.director.snd.closePicker());
          // (GO: the band's right under the scoreboard, not down in the middle, and the room's chat log isn't under it; then it's shut, and the notes and the map are back)
          { let g = null; for (let i = 0; i < 40 && !g; i++) { g = await ev(() => { const O = RS.opening, b = O.on && !O.wait && O.box(), l = document.getElementById('chat-log'), r = l && l.children.length && getComputedStyle(l).visibility !== 'hidden' && l.getBoundingClientRect(); return b && { said: O.said, y0: Math.round(b.y0), y1: Math.round(b.y1), log: !!r && r.left < b.x1 && r.right > b.x0 && r.top < b.y1 && r.bottom > b.y0 }; }); if (!g) await sleep(100); }
            C.ok(g && (W > H || g.y1 < H * 0.34) && !g.log, `${W}x${H} snd: the words as it goes live: ${JSON.stringify(g)}`); }
          await p.waitForFunction(() => !RS.opening.on, null, { timeout: 30000 }).catch(() => C.ok(false, `${W}x${H} snd: its words never closed`)); await sleep(1500); await ev(() => window.__layoutHud && window.__layoutHud()); await sleep(400);
          if (SHOTS) await p.screenshot({ path: `${SHOTS}/hud_live_${W}.png` }).catch(() => {});
          if (W < H) { const c2 = await ev(CENTRE); C.ok(!c2.length, `${W}x${H} snd live: the middle of the screen isn't clear: ${c2.join(' | ')}`); }
          { await ev(CHECK); const pr = (await ev(() => window.__textCheck())).filter(o => o.kind === 'text on text' || o.kind === 'off the side of the screen'); for (const o of pr) C.ok(false, `${W}x${H} snd live: ${o.kind}: ${o.text} × ${o.by || ''} (${o.where})`); }
          const mm = await ev(() => { const box = (q) => { const e = document.querySelector(q); if (!e || getComputedStyle(e).display === 'none' || getComputedStyle(e).visibility === 'hidden') return null; const r = e.getBoundingClientRect(); return r.width ? r : null; };
            const hit = (a, b) => a && b && a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top, m = box('#mm-mini');
            const sd = RS.director.snd, me = sd && sd.mine(); return { why: sd ? { alive: me && me.alive, ph: sd.phase, pick: sd.pickOpen, scoped: sd.my.scoped, inRound: sd.inRound() } : null, on: !!m, hits: ['#menu-btn', '#chat-btn', '#vc-bar', '#mp-chip', '#btn-sprint', '#btn-emote', '#btn-crouch', '#knob', '#sd-top', '#sd-ui .fire', '#sd-ui .aim', '#chat-log'].filter(q => hit(m, box(q))) }; });
          C.ok(mm.on && !mm.hits.length, `${W}x${H} snd: the small map isn't showing, or sits on: ${mm.hits.join(', ')} ${JSON.stringify(mm.why)}`);
          await ev(() => document.getElementById('mm-mini').click()); await sleep(600);
          await ev(CHECK); const mp2 = (await ev(() => window.__textCheck(document.getElementById('mm-full')))).filter(o => o.kind === 'text on text' || o.kind === 'off the side of the screen' || o.kind === 'cut off');
          await ev(fs.readFileSync(new URL('./lib/btncheck.js', import.meta.url), 'utf8')); const bt = await ev(() => window.__btnCheck('#mm-full'));
          const full = await ev(() => { const r = (q) => document.querySelector(q).getBoundingClientRect(), x = r('#mm-full .x'), t = r('#mm-full .ttl'), k = r('#mm-full .key'), c = r('#mm-full canvas'); return { on: document.getElementById('mm-full').classList.contains('on'), xOnTitle: x.left < t.right && x.right > t.left && x.top < t.bottom && x.bottom > t.top, keyIn: k.bottom <= innerHeight && k.top >= c.bottom - 1, canvasIn: c.top >= 0 && c.bottom <= innerHeight && c.right <= innerWidth }; });
          if (SHOTS) await p.screenshot({ path: `${SHOTS}/hud_map_${W}.png` }).catch(() => {});
          C.ok(full.on && !full.xOnTitle && full.keyIn && full.canvasIn && !mp2.length && !bt.length, `${W}x${H} snd: the big map: ${JSON.stringify({ full, text: mp2.slice(0, 3), btn: bt.slice(0, 3) })}`);
          await ev(() => document.querySelector('#mm-full .x').click()); }
        if (mode === 'runpub' && H > W) { const rp = await ev(() => ['rp-orders', 'rp-events'].map(id => { const r = document.getElementById(id).getBoundingClientRect(); return { t: r.top, b: r.bottom, l: r.left, r: r.right }; }));
          C.ok(Math.abs(rp[0].t - rp[1].t) < 2 && (rp[1].r <= rp[0].l || rp[0].r <= rp[1].l), `${W}x${H} runpub: ORDERS and TO DO aren't side by side: ${JSON.stringify(rp)}`);
          C.ok(rp.every(q => q.b <= H * 0.36 + 2), `${W}x${H} runpub: ORDERS / TO DO run down into the middle of the screen: ${JSON.stringify(rp)}`);
          // each folds away to its header with a tap there, and opens again (remembered)
          for (const id of ['rp-orders', 'rp-events']) {
            const hb = await ev((i) => { const r = document.querySelector(`#${i} [data-min]`).getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2, h: document.getElementById(i).getBoundingClientRect().height }; }, id);
            await p.touchscreen.tap(hb.x, hb.y); await sleep(700);
            const shut = await ev((i) => ({ h: document.getElementById(i).getBoundingClientRect().height, txt: document.querySelector(`#${i} [data-min]`).textContent, keep: localStorage.getItem(i === 'rp-orders' ? 'rs_rp_min_orders' : 'rs_rp_min_todo') }), id);
            C.ok(shut.h < 46 && /\(\d+\)/.test(shut.txt) && shut.keep === '1', `${W}x${H} runpub: tapping ${id}'s header didn't fold it away: ${JSON.stringify(shut)} (was ${Math.round(hb.h)}px)`);
            const hb2 = await ev((i) => { const r = document.querySelector(`#${i} [data-min]`).getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; }, id);
            await p.touchscreen.tap(hb2.x, hb2.y); await sleep(700);
            const open = await ev((i) => document.getElementById(i).getBoundingClientRect().height, id);
            C.ok(open > shut.h + 10, `${W}x${H} runpub: tapping ${id}'s header again didn't open it (${Math.round(open)}px)`); } }
        if (mode === 'boss' && (W < 760 || H < 500)) C.ok(await ev(() => { const v = (id) => { const e = document.getElementById(id); return !!e && !!e.offsetParent && getComputedStyle(e).visibility !== 'hidden' && e.classList.contains('show'); }; return !v('btn-emote') && getComputedStyle(document.getElementById('mp-chip')).display === 'none'; }), `${W}x${H} boss: the EMOTE button or the room chip is still on a phone's screen`);
        if (mode === 'boss') C.ok(!info.meter, `${W}x${H} boss: the top-left box is showing (the boss's bar says it all)`);
        if (W < 760 || H < 500) C.ok(await ev(() => document.body.classList.contains('compact-ui') && document.getElementById('menu-btn').textContent.trim() === '\uE04E'), `${W}x${H} ${mode}: the corner's buttons aren't the compact row`);
        C.ok(!p.errors.length, `${W}x${H} ${mode}: errors ${p.errors.slice(0, 2).join(' | ')}`);
      } catch (e) { C.ok(false, `${W}x${H} ${mode}: ${e.message.slice(0, 200)}`); }
      await p.close();
    }
  } finally { await b.close(); await host.close(); }
  return C.fails;
}
