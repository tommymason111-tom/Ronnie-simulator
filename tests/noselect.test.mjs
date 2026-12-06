// NO TEXT SELECTION IN GAME (owner 2026-12-06): on an iPhone, holding the joystick brought up text selection / the loupe /
// zoom. The game's surfaces (canvas, stick, buttons, HUD text) can't be selected; selectstart, contextmenu, dblclick and
// gestures are cancelled; a selection that slips through is cleared; typing fields (room chat) still work.
// BROWSER=webkit runs it in Safari's engine (skipped if not installed).
import { launch, newPage, startGame, sleep, checker } from './lib/game.mjs';
export default async function () {
  const C = checker('noselect'); let b;
  try { b = await launch(); } catch (e) { console.log('skip noselect: browser not available'); return []; }
  try {
    const p = await newPage(b, { width: 390, height: 844, mobile: true });
    await startGame(p, { place: 'grid', mode: 'roam', dev: true });
    const st = await p.evaluate(() => {
      const cs = (e) => e && getComputedStyle(e), q = (s) => document.querySelector(s);
      const us = (e) => { const c = cs(e); return c ? (c.userSelect || c.webkitUserSelect) : 'missing'; };
      const co = (e) => { const c = cs(e); return c ? c.webkitTouchCallout : 'missing'; };
      const mk = document.createElement('p'); mk.id = 'cap-test'; mk.textContent = 'caption text here'; document.body.appendChild(mk);
      const stick = q('#stick'), cv = q('#app canvas'), btn = q('#btn-eat');
      return { stickUs: us(stick), stickTa: cs(stick).touchAction, cvUs: us(cv), cvTa: cs(cv).touchAction, btnUs: us(btn), btnTa: cs(btn) && cs(btn).touchAction, btnCo: co(btn), capUs: us(mk), capCo: co(mk) };
    });
    C.ok(st.stickUs === 'none' && st.stickTa === 'none', 'stick: ' + JSON.stringify([st.stickUs, st.stickTa]));
    C.ok(st.cvUs === 'none' && st.cvTa === 'none', 'canvas: ' + JSON.stringify([st.cvUs, st.cvTa]));
    C.ok(st.btnUs === 'none' && (st.btnTa === 'none' || st.btnTa === 'manipulation'), 'button: ' + JSON.stringify([st.btnUs, st.btnTa]));
    C.ok(st.capUs === 'none', 'ordinary HUD text user-select: ' + st.capUs);
    C.ok(st.capCo === 'none' || st.capCo === undefined, 'callout on HUD text: ' + st.capCo);
    // events prevented
    const ev = await p.evaluate(() => { const r = {}; for (const k of ['selectstart', 'contextmenu', 'dblclick']) { const e = new Event(k, { bubbles: true, cancelable: true }); (document.querySelector('#app canvas') || document.body).dispatchEvent(e); r[k] = e.defaultPrevented; } return r; });
    for (const k in ev) C.ok(ev[k], k + ' not prevented on the canvas');
    // long-press and drag on the stick: nothing selected
    const box = await p.evaluate(() => { const r = document.querySelector('#stick').getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; });
    const cdp = await p.context().newCDPSession(p).catch(() => null);
    if (cdp) {
      const tp = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
      await p.evaluate(() => { const s = document.createElement('div'); s.id = 'seltext'; s.textContent = 'select me please'; s.style.cssText = 'position:fixed;left:0;top:0;'; document.body.appendChild(s); const r = document.createRange(); r.selectNodeContents(s); getSelection().removeAllRanges(); getSelection().addRange(r); });
      await tp('touchStart', box[0], box[1]); await sleep(900);
      for (let i = 0; i < 8; i++) { await tp('touchMove', box[0] + i * 4, box[1] - i * 4); await sleep(60); }
      const mid = await p.evaluate(() => getSelection().toString());
      await tp('touchEnd'); await sleep(200);
      C.ok(mid === '', 'something got selected while holding the stick: "' + mid + '"');
    }
    // typing still works (room chat input)
    const typed = await p.evaluate(() => { const i = document.createElement('input'); i.id = 'tin'; document.body.appendChild(i); i.focus(); i.value = 'hello'; return [i.value, getComputedStyle(i).userSelect || getComputedStyle(i).webkitUserSelect]; });
    C.ok(typed[0] === 'hello' && typed[1] === 'text', 'input not typeable/selectable: ' + typed);
    await p.keyboard.type('xy'); const v = await p.evaluate(() => document.getElementById('tin').value);
    C.ok(v === 'helloxy', 'typing into input: ' + v);
    const sel = await p.evaluate(() => { const i = document.getElementById('tin'); i.select(); const e = new Event('selectstart', { bubbles: true, cancelable: true }); i.dispatchEvent(e); return e.defaultPrevented; });
    C.ok(!sel, 'selectstart was blocked on a text input');
    C.ok(!p.errors.length, 'page errors: ' + p.errors.slice(0, 2).join(' | '));
  } finally { await b.close(); }
  return C.fails;
}
