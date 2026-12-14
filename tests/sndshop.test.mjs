// THE SEARCH & DESTROY SHOP (js/sndui.js openPicker .. closePicker; its showcase: js/sndshop.js), on a phone held upright,
// solo with bots:
//   - open: the whole screen, its own studio drawn over the game and the game's controls hidden under it, PAUSE on top;
//     drawn every frame while it's up and not at all once it's shut
//   - lit by its own lights, not the map's: the same gun at the same angle is the same picture in the pub and in Lidl's,
//     and never dark
//   - every gun: shown with its name, inside its box whichever way round it's turned; every one FREE
//   - the fingers: a drag turns it (the turning by itself stops, and comes back after), the wheel and a pinch zoom (within
//     limits), RESET, INSPECT (and a double tap), a drag that ends on a button never presses it
//   - EQUIP: that gun in your hands, the shop shut and the controls back; a second tap straight after doesn't open it again
//   - a hundred and fifty taps at once, the tabs flicked through, the countdown running out mid-INSPECT, the next rounds,
//     the screen turned on its side and back, the mode left while it's open: nobody stuck, nothing made twice
import fs from 'fs';
import { launch, newPage, startGame, sleep, checker } from './lib/game.mjs';

const TXT = fs.readFileSync(new URL('./lib/textcheck.js', import.meta.url), 'utf8'), BTN = fs.readFileSync(new URL('./lib/btncheck.js', import.meta.url), 'utf8');
const ev = (p, f, a) => p.evaluate(f, a);
const inside = (b, f, tol = 3) => !!b && !!f && b[0] >= f[0] - tol && b[1] >= f[1] - tol && b[2] <= f[2] + tol && b[3] <= f[3] + tol;
const textProblems = async (p, scope) => { await p.evaluate(TXT); return (await p.evaluate((s) => window.__textCheck(s ? document.querySelector(s) : null), scope)).filter(o => o.kind === 'text on text' || o.kind === 'off the side of the screen' || o.kind === 'cut off'); };
const btnProblems = async (p, scope) => { await p.evaluate(BTN); return p.evaluate((s) => window.__btnCheck(s), scope); };

// (in the page) the shop's helpers on window.T
const HELP = async () => {
  const M = await import('./js/sndshop.js'), K = await import('./js/sndkit.js');
  window.T = {
    SHOP: M.SHOP, GUN: K.GUN,
    s: () => RS.director.snd, el: () => document.getElementById('sd-pick'), q: (c) => document.querySelector('#sd-pick ' + c),
    step: (secs, dt = 1 / 30) => { for (let t = 0; t < secs; t += dt) RS.sim(dt); },
    press: (sel) => { const e = document.querySelector(sel); if (!e) return false; e.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerId: 7, isPrimary: true })); e.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, pointerId: 7, isPrimary: true })); return true; },
    // (fingers on the showcase: pointer events on it, as a phone sends them)
    pt: (type, id, x, y) => document.querySelector('#sd-pick .stg').dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, pointerId: id, isPrimary: id === 1, pointerType: 'touch', clientX: x, clientY: y })),
    mid: () => { const r = document.querySelector('#sd-pick .stg').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height * 0.4]; },
    shown: () => { const s = RS.director.snd, b = document.body.classList, t = document.getElementById('touch');
      return { open: !!s.pickOpen, on: document.getElementById('sd-pick').classList.contains('on'), picking: b.contains('sd-picking'), studio: b.contains('sd-shop3d'), lock: !!RS.player.menuLock,
        controls: !t || getComputedStyle(t).visibility !== 'hidden', lifted: getComputedStyle(RS.renderer.domElement).position === 'fixed' && b.contains('sd-shop3d'), level: s.shopLevel() }; },
    // one picture of the showcase, read straight back: the gun's pixels (those unlike the backdrop round its box's corners)
    look: () => { const r = RS.renderer, gl = r.getContext(), st = M.SHOP.stats(), F = st.fit, pr = r.getPixelRatio(); if (!RS.director.snd.shopDraw(r, false)) return null;
      const H = gl.drawingBufferHeight, x = Math.round(F.x * pr), y = Math.round(H - (F.y + F.h) * pr), w = Math.round(F.w * pr), h = Math.round(F.h * pr), px = new Uint8Array(w * h * 4);
      gl.readPixels(x, y, w, h, gl.RGBA, gl.UNSIGNED_BYTE, px); const at = (i, j) => (j * w + i) * 4, bg = [0, 0, 0]; let nb = 0;
      for (const [i0, j0] of [[0, 0], [w - 6, 0], [0, h - 6], [w - 6, h - 6]]) for (let i = i0; i < i0 + 6; i++) for (let j = j0; j < j0 + 6; j++) { const k = at(i, j); bg[0] += px[k]; bg[1] += px[k + 1]; bg[2] += px[k + 2]; nb++; }
      bg.forEach((v, i) => { bg[i] = v / nb; }); let n = 0, lum = 0;
      for (let k = 0; k < px.length; k += 4) if (Math.abs(px[k] - bg[0]) + Math.abs(px[k + 1] - bg[1]) + Math.abs(px[k + 2] - bg[2]) > 40) { n++; lum += 0.2126 * px[k] + 0.7152 * px[k + 1] + 0.0722 * px[k + 2]; }
      return { cover: +(n / (w * h)).toFixed(3), lum: n ? +(lum / n).toFixed(1) : 0, bg: bg.map(Math.round), box: M.SHOP.screenBox(), fit: [F.x, F.y, F.x + F.w, F.y + F.h].map(Math.round) }; },
    inside: (b, f, tol = 3) => !!b && b[0] >= f[0] - tol && b[1] >= f[1] - tol && b[2] <= f[2] + tol && b[3] <= f[3] + tol,
    // notes (RSUI.notify) while it's up: a setting's answer and RECONNECTING…; then where they went (and taken down)
    noteIn: () => { RSUI.notify('A note in the shop', { cls: 'system', key: 'shoptest' }); RSUI.status('net', 'RECONNECTING\u2026', { cls: 'connection' }); },
    noteOut: () => { const r = (e) => { const q = e.getBoundingClientRect(); return [q.left, q.top, q.right, q.bottom].map(Math.round); }, hit = (a, b) => a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1];
      const ns = [...document.querySelectorAll('#rs-notes .rs-note.in')].map(r), st = r(T.q('.stg')), parts = ['.rb', '.inf', '.dk', '.nav.l', '.nav.r', '.ins', '.hint'].map(c => T.q(c)).filter(e => e && e.offsetParent).map(r);
      const out = { n: ns.length, inStage: ns.every(n => n[0] >= st[0] - 2 && n[1] >= st[1] - 2 && n[2] <= st[2] + 2 && n[3] <= st[3] + 2), over: ns.filter(n => parts.some(q => hit(n, q))).length, ns, st };
      RSUI.clear('shoptest'); RSUI.status('net', null); return out; },
  };
};
// the same gun, the same angle (the shop just opened on it, held still): its picture
const STILL = async (p, id) => ev(p, (id) => { const s = T.s(); if (!s.pickOpen) s.openPicker(); T.SHOP.open(); s.shopShow(id, 0); s.layoutShop(true); T.SHOP.tick(0.05); T.SHOP.tick(0.05); for (let i = 0; i < 6; i++) T.SHOP.tick(0.08); return T.look(); }, id);

// into a solo game at the first round's shop, its clock held (the round never goes live by itself)
async function shopGame(b, place) {
  const p = await newPage(b, { width: 390, height: 844, mobile: true });
  await startGame(p, { place, mode: 'snd' }); await ev(p, HELP);
  await p.waitForFunction(() => RS.director.snd && RS.director.snd.phase === 'buy', null, { timeout: 120000 });
  await ev(p, () => { const s = T.s(); s.H.ends = s.clock + 999; s.endsAt = s.clock + 60; if (!s.pickOpen) s.openPicker(); });
  return p;
}

export default async function () {
  const C = checker('sndshop'), b = await launch(); let pub = null;
  try {
    const p = await shopGame(b, 'pub');
    try {
      // ---- open, drawn every frame (the game's own loop running); shut, nothing drawn and everything back
      await sleep(900);
      const a = await ev(p, () => ({ ...T.shown(), f: T.SHOP.stats().frames, tint: document.body.classList.contains('sd-menu') }));
      await sleep(700); const a2 = await ev(p, () => T.SHOP.stats().frames);
      C.ok(a.open && a.on && a.picking && a.studio && a.lifted && !a.controls && a.lock && a.level === 1 && !a.tint, `open: not the whole screen over the game, or the controls (or the old dark tint) still showing: ${JSON.stringify(a)}`);
      C.ok(a2 > a.f + 3, `open: the showcase isn't drawn every frame (${a.f} -> ${a2})`);
      { const pz = await ev(p, () => { const pb = document.getElementById('menu-btn'), r = pb.getBoundingClientRect(), u = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return r.width > 10 && (u === pb || pb.contains(u)); });
        const t = await textProblems(p, '#sd-pick'), bt = await btnProblems(p, '#sd-pick');
        C.ok(pz, 'open: PAUSE isn\'t on top of the shop'); C.ok(!t.length && !bt.length, `open: text or buttons over each other or off the screen: ${JSON.stringify([...t, ...bt].slice(0, 3))}`); }
      await ev(p, () => T.q('.acts .x').click());      // (its fade out is a few frames: on a slow machine those can take a while)
      await p.waitForFunction(() => T.shown().level === 0 && !T.shown().studio, null, { timeout: 8000 }).catch(() => {}); await sleep(300);
      const c = await ev(p, () => ({ ...T.shown(), f: T.SHOP.stats().frames, want: T.SHOP.stats().want })); await sleep(700); const c2 = await ev(p, () => T.SHOP.stats().frames);
      C.ok(!c.open && !c.on && !c.picking && !c.studio && !c.lifted && c.controls && !c.lock && c.level === 0 && !c.want, `close: the shop didn't let go of the screen (or the controls didn't come back): ${JSON.stringify(c)}`);
      C.ok(c2 === c.f, `close: the showcase is still being drawn after it shut (${c.f} -> ${c2})`);
      await ev(p, () => T.press('#sd-ui .guns')); await sleep(700); const o = await ev(p, () => ({ ...T.shown(), f: T.SHOP.stats().frames })); await sleep(500); const o2 = await ev(p, () => T.SHOP.stats().frames);
      C.ok(o.open && o.studio && o2 > o.f, `reopen: SHOP didn't bring it back, drawn: ${JSON.stringify([o, o2])}`);

      // ---- from here the clock's the test's: the game's loop off, each step by hand
      await ev(p, () => RS.renderer.setAnimationLoop(null));
      // ---- its own light: the rifle at the hero angle, lit, in its box (Lidl's below, to match)
      pub = await STILL(p, 'monstor');
      C.ok(pub && pub.lum > 55 && pub.cover > 0.12 && inside(pub.box, pub.fit), `light: the rifle in the shop is dark, small or out of its box: ${JSON.stringify(pub)}`);

      // ---- every gun, by its type's tab then its card: its name up, FREE, EQUIP, and inside its box all the way round
      const all = await ev(p, () => { const s = T.s(), out = [], cash0 = s.cash[s.me];
        for (const card of [...document.querySelectorAll('#sd-pick .card')]) { const id = card.dataset.g, G = T.GUN[id];
          T.q(`.tab[data-t="${G.type}"]`).click(); T.q(`.card[data-g="${id}"]`).click(); for (let i = 0; i < 8; i++) T.SHOP.tick(0.06);
          const r = { id, vis: !card.hidden, name: T.q('.inf h2').textContent.includes(G.name), shop: T.SHOP.stats().id === id, free: /FREE/.test(T.q('.inf .tg').textContent) && !/£/.test(T.q('.inf').textContent), eq: /EQUIP/.test(T.q('.acts .eq').textContent), out: [] };
          for (let k = 0; k < 12; k++) { T.SHOP.grab(); T.SHOP.drag(50, 0); T.SHOP.release(); T.SHOP.tick(0.02); const l = T.look(); if (!T.inside(l.box, l.fit)) r.out.push([k, l.box, l.fit]); }
          out.push(r); }
        return { out, cash: s.cash[s.me] === cash0, mats: T.SHOP.stats().mats, models: T.SHOP.stats().models }; });
      for (const r of all.out) C.ok(r.vis && r.name && r.shop && r.free && r.eq && !r.out.length, `${r.id}: not shown right in the shop (or out of its box turned round): ${JSON.stringify(r).slice(0, 400)}`);
      C.ok(all.out.length === 13 && all.cash && all.models === 13 && all.mats <= 2, `every gun: 13 cards, the money untouched, one model each and no new materials: ${JSON.stringify({ n: all.out.length, cash: all.cash, models: all.models, mats: all.mats })}`);

      // ---- the tabs flicked through fast: one tab on, its cards showing, the gun shown the one picked
      const tabs = await ev(p, () => { const ts = [...document.querySelectorAll('#sd-pick .tab')]; let r = 7; for (let i = 0; i < 40; i++) { r = (r * 31 + 11) % 97; ts[r % ts.length].click(); } T.step(0.3);
        const on = [...document.querySelectorAll('#sd-pick .tab.on')], t = on[0] && on[0].dataset.t, cards = [...document.querySelectorAll('#sd-pick .card')], s = T.s();
        return { on: on.length, t, shown: cards.filter(c => !c.hidden).every(c => c.dataset.t === t), others: cards.filter(c => c.hidden).every(c => c.dataset.t !== t), sel: (document.querySelector('#sd-pick .card.sel') || {}).dataset?.g, g: s.detailG, shop: T.SHOP.stats().id, name: T.q('.inf h2').textContent.includes(T.GUN[s.detailG].name) }; });
      C.ok(tabs.on === 1 && tabs.shown && tabs.others && tabs.sel === tabs.g && tabs.shop === tabs.g && tabs.name, `tabs flicked through: out of step: ${JSON.stringify(tabs)}`);

      // ---- turning it: a drag turns it and stops the turning by itself; let go, it comes back; RESET shows and puts it back
      const turn = await ev(p, () => { const [x, y] = T.mid(), y0 = T.SHOP.stats().yaw, out = {}; T.pt('pointerdown', 1, x, y); for (let i = 1; i <= 10; i++) T.pt('pointermove', 1, x + i * 12, y);
        out.dragging = T.SHOP.stats().drag; out.turned = +(T.SHOP.stats().yaw - y0).toFixed(2); const y1 = T.SHOP.stats().yaw; T.step(1); out.held = Math.abs(T.SHOP.stats().yaw - y1) < 1e-6;
        T.pt('pointerup', 1, x + 120, y); out.let = !T.SHOP.stats().drag; out.rs = !T.q('.rs').hidden; T.step(4); const y2 = T.SHOP.stats().yaw; T.step(1); out.spins = +(T.SHOP.stats().yaw - y2).toFixed(2);
        T.q('.rs').click(); T.step(1.2); const st = T.SHOP.stats(); out.reset = { zoom: st.tZoom, pitch: st.pitch, rsHidden: T.q('.rs').hidden }; return out; });
      C.ok(turn.dragging && Math.abs(turn.turned - 1.26) < 0.05 && turn.held && turn.let && turn.rs && Math.abs(turn.spins) > 0.1 && turn.reset.zoom === 1 && turn.reset.rsHidden, `turning: a drag, the turning by itself, RESET: ${JSON.stringify(turn)}`);

      // ---- zoom: the wheel (as far as it goes each way), a pinch; never past its limits
      const zm = await ev(p, () => { const stg = T.q('.stg'), w = (d) => stg.dispatchEvent(new WheelEvent('wheel', { deltaY: d, bubbles: true, cancelable: true })), out = {};
        for (let i = 0; i < 30; i++) w(-400); out.max = T.SHOP.stats().tZoom; for (let i = 0; i < 60; i++) w(400); out.min = T.SHOP.stats().tZoom;
        T.q('.rs').click(); T.step(1); const [x, y] = T.mid(); T.pt('pointerdown', 1, x - 30, y); T.pt('pointerdown', 2, x + 30, y); T.pt('pointermove', 1, x - 60, y); T.pt('pointermove', 2, x + 60, y); out.pinch = +T.SHOP.stats().tZoom.toFixed(2);
        T.pt('pointerup', 2, x + 60, y); T.pt('pointerup', 1, x - 60, y); out.free = !T.s().stageHeld; T.q('.rs').click(); T.step(1); out.back = T.SHOP.stats().tZoom; return out; });
      C.ok(zm.max <= 2.6 + 1e-6 && zm.max > 2 && zm.min >= 0.8 - 1e-6 && zm.min < 0.9 && Math.abs(zm.pinch - 2) < 0.15 && zm.free && zm.back === 1, `zoom: the wheel or a pinch past its limits, or stuck: ${JSON.stringify(zm)}`);

      // ---- a drag (a real mouse) from the gun onto EQUIP doesn't press it; INSPECT, and a double tap, and BACK
      const g0 = await ev(p, () => { T.q('.tab[data-t="SNIPER"]').click(); T.q('.card[data-g="sausage"]').click(); return T.s().my.gun; });
      { const [x, y] = await ev(p, () => T.mid()), e = await ev(p, () => { const r = T.q('.acts .eq').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; });
        await p.mouse.move(x, y); await p.mouse.down(); for (let i = 1; i <= 8; i++) await p.mouse.move(x + (e[0] - x) * i / 8, y + (e[1] - y) * i / 8); await p.mouse.up(); await sleep(450); }
      const ins = await ev(p, (g0) => { const s = T.s(), el = T.el(), out = { gun: s.my.gun === g0, open: s.pickOpen }; T.step(0.1);
        const h0 = T.q('.stg').getBoundingClientRect().height; T.q('.ins').click(); T.step(0.2); out.insp = el.classList.contains('insp') && getComputedStyle(T.q('.inf')).display === 'none' && /BACK/.test(T.q('.acts .x').textContent);
        out.bigger = T.q('.stg').getBoundingClientRect().height > h0 * 1.4; const l = T.look(); out.inside = T.inside(l.box, l.fit);
        T.q('.acts .x').click(); out.back = !el.classList.contains('insp') && s.pickOpen && /CLOSE/.test(T.q('.acts .x').textContent);
        const [x, y] = T.mid(); for (let i = 0; i < 2; i++) { T.pt('pointerdown', 1, x, y); T.pt('pointerup', 1, x, y); } out.dbl = el.classList.contains('insp'); T.q('.ins').click(); out.off = !el.classList.contains('insp'); return out; }, g0);
      C.ok(ins.gun && ins.open, `a drag ending on EQUIP pressed it: ${JSON.stringify(ins)}`);
      C.ok(ins.insp && ins.bigger && ins.inside && ins.back && ins.dbl && ins.off, `INSPECT (the gun alone, bigger), BACK, a double tap: ${JSON.stringify(ins)}`);

      // ---- EQUIP: the SMG in your hands, shut, everything back; SHOP straight after is the same tap (not opened), later it opens.
      // The second tap is made straight after EQUIP but handled late, as a busy phone does (0.6s on, past the 450ms): the
      // taps' own times are what count (it opened again under the finger when the time it was handled counted). The second
      // tap's made as EQUIP's arrives, before EQUIP's handled: made after, a stall in EQUIP (a busy machine: GC, another
      // test) made it a tap half a second later, and the shop rightly opened for it
      const eq = await ev(p, () => { const s = T.s(); T.q('.tab[data-t="SMG"]').click(); T.q('.card[data-g="cheese"]').click(); let dn, up;
        document.addEventListener('click', () => { dn = new PointerEvent('pointerdown', { bubbles: true, pointerId: 7, isPrimary: true }); up = new PointerEvent('pointerup', { bubbles: true, pointerId: 7, isPrimary: true }); }, { capture: true, once: true });
        T.q('.acts .eq').click(); const t0 = performance.now();
        T.step(0.2); while (performance.now() - t0 < 600);
        const out = { gun: s.my.gun, P: s.mine().load.P, ...T.shown() }, g = document.querySelector('#sd-ui .guns'); g.dispatchEvent(dn); g.dispatchEvent(up); out.again = s.pickOpen; return out; });
      C.ok(eq.gun === 'cheese' && eq.P === 'cheese' && !eq.open && !eq.picking && eq.controls && !eq.lock, `EQUIP: the wrong gun, or the shop / controls not back: ${JSON.stringify(eq)}`);
      C.ok(!eq.again, 'EQUIP then SHOP at once (a double tap): the shop opened again under the finger');
      await sleep(500); const re = await ev(p, () => { T.press('#sd-ui .guns'); return { open: T.s().pickOpen, shows: T.s().detailG }; });
      C.ok(re.open && re.shows === 'cheese', `SHOP after EQUIP: not open again, on the gun you took: ${JSON.stringify(re)}`);

      // ---- a hundred and fifty taps anywhere in it (it may shut: opened again), then all still in step
      const spam = await ev(p, () => { const s = T.s(); let r = 5; for (let i = 0; i < 150; i++) { if (!s.pickOpen) s.openPicker(); const bs = [...document.querySelectorAll('#sd-pick button')]; r = (r * 37 + 17) % 1009; bs[r % bs.length].click(); if (i % 10 === 0) T.step(0.05); }
        if (!s.pickOpen) s.openPicker(); T.step(0.4); return { open: s.pickOpen, on: document.querySelectorAll('#sd-pick .tab.on').length, shop: T.SHOP.stats().id === s.detailG, want: T.SHOP.stats().want, gun: s.my.gun, held: s.stageHeld }; });
      C.ok(spam.open && spam.on === 1 && spam.shop && spam.want && !spam.held && spam.gun, `150 taps: out of step: ${JSON.stringify(spam)}`);

      // ---- the screen turned on its side and back: laid out again, nothing over anything, the gun in its box
      await p.setViewportSize({ width: 844, height: 390 }); await sleep(400);
      const side = await ev(p, () => { T.step(0.6); T.SHOP.tick(0.5); const l = T.look(), st = T.q('.stg').getBoundingClientRect(); return { land: T.el().classList.contains('land'), inside: T.inside(l.box, l.fit), stage: [st.left, st.top, st.right, st.bottom].map(Math.round), fit: l.fit }; });
      { const t = await textProblems(p, '#sd-pick'), bt = await btnProblems(p, '#sd-pick'); C.ok(side.land && side.inside && !t.length && !bt.length, `on its side: ${JSON.stringify(side)} ${JSON.stringify([...t, ...bt].slice(0, 3))}`); }
      await ev(p, () => T.noteIn()); await sleep(700); const ns = await ev(p, () => T.noteOut());
      C.ok(ns.n >= 1 && ns.inStage && !ns.over, `a note on its side: not in the showcase's top, or over the shop: ${JSON.stringify(ns)}`);
      await p.setViewportSize({ width: 390, height: 844 }); await sleep(400);
      const up = await ev(p, () => { T.step(0.6); T.SHOP.tick(0.5); const l = T.look(); return { land: T.el().classList.contains('land'), inside: T.inside(l.box, l.fit) }; });
      C.ok(!up.land && up.inside, `upright again: ${JSON.stringify(up)}`);
      { await ev(p, () => T.noteIn()); await sleep(700); const nu = await ev(p, () => T.noteOut());
        C.ok(nu.n >= 1 && nu.inStage && !nu.over, `a note upright: not in the showcase's top, or over the shop: ${JSON.stringify(nu)}`); }

      // ---- the countdown running out in INSPECT: shut by itself, nothing stuck; the next rounds: open again, nothing made twice
      const mem0 = await ev(p, () => { const st = T.SHOP.stats(); return { ...RS.renderer.info.memory, made: st.made, mats: st.mats, geos: st.geos, texs: st.texs }; });
      const out = await ev(p, () => { const s = T.s(); if (!s.pickOpen) s.openPicker(); T.q('.ins').click(); const g = s.my.gun; s.H.ends = s.clock; T.step(0.5); return { phase: s.phase, gun: s.my.gun === g }; });
      await sleep(400); const out2 = await ev(p, () => { T.step(0.5); return { ...T.shown(), insp: T.el().classList.contains('insp'), want: T.SHOP.stats().want, vis: T.SHOP.stats().vis }; });
      C.ok(out.phase === 'live' && out.gun && !out2.open && !out2.on && !out2.picking && !out2.studio && out2.controls && !out2.lock && !out2.want && out2.vis === 0 && out2.level === 0, `the round went live mid-INSPECT: ${JSON.stringify([out, out2])}`);
      const rounds = [];
      for (let r = 0; r < 3; r++) {
        await ev(p, () => { const s = T.s(); s.hostEnd(s.att, 'wiped'); T.step(0.5); s.H.nextAt = s.clock; T.step(0.6); });
        const o = await ev(p, () => { const s = T.s(); T.step(0.3); T.SHOP.tick(0.5); const l = T.look(); return { round: s.round, phase: s.phase, open: s.pickOpen, bar: T.q('.rb .rn') && T.q('.rb .rn').textContent, inside: l && T.inside(l.box, l.fit) }; });
        rounds.push(o); await ev(p, () => { const s = T.s(); s.H.ends = s.clock; T.step(0.5); });
      }
      for (const o of rounds) C.ok(o.phase === 'buy' && o.open && o.bar === `ROUND ${o.round}` && o.inside, `round ${o.round}: the shop didn't open at its start (or its bar's wrong): ${JSON.stringify(o)}`);
      const mem1 = await ev(p, () => { const st = T.SHOP.stats(); return { ...RS.renderer.info.memory, made: st.made, mats: st.mats, geos: st.geos, texs: st.texs }; });
      // (the shop's own: nothing new at all; the whole game's: a few first-time uploads round to round (not the shop's), nothing per player per round)
      C.ok(mem1.made === mem0.made && mem1.mats === mem0.mats && mem1.geos === mem0.geos && mem1.texs === mem0.texs && mem1.geometries <= mem0.geometries + 2 && mem1.textures <= mem0.textures + 12, `round after round: the shop made things again: ${JSON.stringify([mem0, mem1])}`);

      // ---- the mode left with the shop up (back to free roam): all of it gone; S&D again: it works, nothing made twice
      const gone = await ev(p, () => { const s = T.s(); if (s.phase === 'buy' && !s.pickOpen) s.openPicker(); const was = s.pickOpen; RS.newGame('roam'); for (let i = 0; i < 10; i++) RS.sim(1 / 30);
        const b = document.body.classList, pk = document.getElementById('sd-pick'); return { was, picking: b.contains('sd-picking') || b.contains('sd-pick-on') || b.contains('sd-shop3d'), on: !!pk && pk.classList.contains('on'), want: T.SHOP.stats().want, fixed: getComputedStyle(RS.renderer.domElement).position === 'fixed' }; });
      C.ok(!gone.picking && !gone.on && !gone.want && !gone.fixed, `leaving the mode with the shop open left it behind: ${JSON.stringify(gone)}`);
      const again = await ev(p, async () => { RS.newGame('snd'); for (let i = 0; i < 400 && !(RS.director.snd && RS.director.snd.phase === 'buy'); i++) RS.sim(1 / 30); const s = RS.director.snd; if (!s) return null; s.startT = 0;
        for (let i = 0; i < 200 && s.phase !== 'buy'; i++) RS.sim(1 / 30); if (s.phase === 'buy' && !s.pickOpen) s.openPicker(); T.step(0.3); T.SHOP.tick(0.5); const l = T.look(); return { phase: s.phase, open: s.pickOpen, drawn: !!l, made: T.SHOP.stats().made }; });
      C.ok(again && again.open && again.drawn && again.made <= mem1.made, `S&D again: the shop didn't come back (or made its guns again): ${JSON.stringify(again)}`);
      C.ok(!p.errors.length, 'page errors: ' + [...new Set(p.errors)].slice(0, 3).join(' | '));
    } catch (e) { C.ok(false, `pub: ${(e.stack || e.message).slice(0, 400)}`); }
    await p.context().close();

    // ---- Lidl's: the same rifle, the same angle, the same picture (the shop's light is its own, not the map's)
    const q = await shopGame(b, 'shop');
    try {
      await ev(q, () => RS.renderer.setAnimationLoop(null)); const lidl = await STILL(q, 'monstor');
      C.ok(lidl && pub && Math.abs(lidl.lum - pub.lum) <= pub.lum * 0.05 && Math.abs(lidl.cover - pub.cover) <= 0.02 && lidl.bg.every((v, i) => Math.abs(v - pub.bg[i]) <= 3), `light: the shop looks different in Lidl's than in the pub: ${JSON.stringify({ pub, lidl })}`);
      C.ok(!q.errors.length, 'Lidl\'s: page errors: ' + [...new Set(q.errors)].slice(0, 3).join(' | '));
    } catch (e) { C.ok(false, `Lidl's: ${(e.stack || e.message).slice(0, 400)}`); }
    await q.context().close();
  } catch (e) { C.ok(false, 'crashed: ' + (e.stack || e).toString().slice(0, 400)); }
  finally { await b.close(); }
  return C.fails;
}
