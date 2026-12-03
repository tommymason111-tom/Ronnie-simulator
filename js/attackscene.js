// THE ATTACK SCENE (js/attackscene.js): while a squad attack's scene plays on a phone or a computer (Ben's ink film,
// Dylan's gig, Connor's jig, every overlay in cutscenes.js), it has the screen to itself:
//   - it's drawn on a page of its own over the game (a DOM canvas at the screen's own pixels, nothing cut off),
//   - only PAUSE, CHAT and MIC stay on the screen (body.atk-scene hides the buttons, the HUD, the eat meter...),
//   - nothing pops up over it: banners and important lines wait (whenClear / RS_ATKWAIT) and show when it ends,
//     speech bubbles step aside (main.js), the next attack's card waits (modes.js, inCutscene),
//   - and when it's over everything's back as it was.
// SAFE: where the scene can put its words (clear of PAUSE / CHAT / MIC and the phone's notch and home bar), in the
// scene's own units; text boxes drawn this frame are kept in TEXTS (tests/attackscene.test.mjs checks them).
export const SAFE = { t: 0, b: 0, l: 0, r: 0, k: 1, dpr: 1, base: 0 };
export const TEXTS = [];
export function sceneOn() { document.body.classList.add('atk-scene'); globalThis.RS_ATKSCENE = true; }
export function sceneOff() {
  document.body.classList.remove('atk-scene'); globalThis.RS_ATKSCENE = false;
  const q = globalThis.RS_ATKWAIT || []; globalThis.RS_ATKWAIT = []; for (const f of q) try { f(); } catch (e) { console.warn(e); }      // (what waited: banners, lines)
}
export function whenClear(f) { if (!globalThis.RS_ATKSCENE) return f(); (globalThis.RS_ATKWAIT || (globalThis.RS_ATKWAIT = [])).push(f); }
// the phone's own safe areas (notch, home bar), in CSS pixels
let ins = null;
function insets() {
  if (ins) return ins; const d = document.createElement('div');
  d.style.cssText = 'position:fixed;visibility:hidden;padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)';
  document.body.appendChild(d); const cs = getComputedStyle(d); ins = { t: parseFloat(cs.paddingTop) || 0, r: parseFloat(cs.paddingRight) || 0, b: parseFloat(cs.paddingBottom) || 0, l: parseFloat(cs.paddingLeft) || 0 }; d.remove();
  addEventListener('resize', () => { ins = null; }, { once: true }); return ins;
}
// where PAUSE / CHAT / MIC are: the top band they sit in (CSS pixels from the top), and how far in from the right
function buttonsBand() {
  let bottom = 0, left = innerWidth;
  for (const id of ['menu-btn', 'chat-btn', 'vc-bar']) { const e = document.getElementById(id); if (!e) continue; const q = e.getBoundingClientRect(); if (q.width < 2 || q.height < 2) continue; bottom = Math.max(bottom, q.bottom); left = Math.min(left, q.left); }
  return { bottom, left };
}
// a scene's canvas over the game: sized to the screen at its own pixels; draw in units where the long side is 1024
export class SceneCanvas {
  constructor(opaque = false) {
    this.cv = document.createElement('canvas'); this.cv.className = 'atk-scene-cv';
    this.cv.style.cssText = `position:fixed;left:0;top:0;width:100vw;height:100vh;width:100dvw;height:100dvh;z-index:19;pointer-events:none;${opaque ? 'background:#1b1226' : ''}`;
    document.body.appendChild(this.cv); sceneOn();
  }
  // a fresh frame: returns { g, W, H } with the transform set so the scene draws in its own units (W x H, the long side
  // 1024: an upright phone is about 473 x 1024), and SAFE worked out in those units
  begin() {
    const cv = this.cv, cw = cv.clientWidth || innerWidth, ch = cv.clientHeight || innerHeight, dpr = Math.min(3, window.devicePixelRatio || 1);
    const pw = Math.max(1, Math.round(cw * dpr)), ph = Math.max(1, Math.round(ch * dpr));
    if (cv.width !== pw || cv.height !== ph) { cv.width = pw; cv.height = ph; }
    const W = cw >= ch ? 1024 : Math.round(1024 * cw / ch), H = cw >= ch ? Math.round(1024 * ch / cw) : 1024, k = cw / W;      // (k: CSS pixels per unit)
    const g = cv.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, pw, ph); g.setTransform(k * dpr, 0, 0, k * dpr, 0, 0);
    const i = insets(), band = buttonsBand();
    SAFE.t = Math.max(i.t + 8, band.bottom + 8) / k; SAFE.b = (i.b + 10) / k; SAFE.l = (i.l + 8) / k; SAFE.r = (i.r + 8) / k;
    SAFE.k = k; SAFE.dpr = dpr; SAFE.base = k * dpr; TEXTS.length = 0;
    return { g, W, H };
  }
  stop() { this.cv.remove(); sceneOff(); }
}
// remember a line of text just drawn (for the tests): its box on the screen in CSS pixels, its size, how visible
let grp = 0;
export function textGroup() { return ++grp; }
export function noteText(g, s, x, y, w, size, align, base = 'alphabetic', gid = 0) {
  if (!globalThis.RS_ATKSCENE || String(s).length < 3) return;      // (a lone glyph: a note or a heart flying about, not words)
  const m = g.getTransform(), d = SAFE.dpr || 1, x0 = align === 'center' ? x - w / 2 : align === 'right' ? x - w : x;
  const y0 = base === 'middle' ? y - size * 0.5 : y - size * 0.8, y1 = base === 'middle' ? y + size * 0.5 : y + size * 0.2;
  const pts = [[x0, y0], [x0 + w, y0], [x0, y1], [x0 + w, y1]].map(([px, py]) => [(m.a * px + m.c * py + m.e) / d, (m.b * px + m.d * py + m.f) / d]);
  const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
  TEXTS.push({ grp: gid || ++grp, q: pts.map(p => [p[0], p[1]]), s: String(s), x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys), px: size * Math.hypot(m.c, m.d) / d, a: g.globalAlpha });
}
// body.atk-scene: everything on the screen but the scene, PAUSE, CHAT, MIC (and the chat box you type in) steps aside;
// paused, it's all back
const KEEP = ':not(#app):not(.atk-scene-cv):not(#ink-film):not(#menu-btn):not(#chat-btn):not(#vc-bar):not(#pause):not(#chat-box):not(script):not(style)';
const st = document.createElement('style');
st.textContent = `body.atk-scene:not(.paused) > ${KEEP}, body.atk-scene:not(.paused) > ${KEEP} *,
body.atk-scene:not(.paused) #app > :not(canvas:not(.eatmeter)), body.atk-scene:not(.paused) #app > .eatmeter { visibility: hidden !important; }`;
document.head.appendChild(st);
globalThis.__atkTexts = () => TEXTS.map(x => ({ ...x }));      // (tests/attackscene.test.mjs)
