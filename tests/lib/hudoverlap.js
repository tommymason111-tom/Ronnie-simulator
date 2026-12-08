// (runs in the page) NOTHING ON THE HUD OVERLAPS ANYTHING ELSE (the owner's rule, 2026-12-03): every visible box of the
// HUD, the page's own (a fixed panel, button, pill, chip: grouped by the fixed panel they're in) and the game's 3D ones
// (RS.notes(): the banner, the attack card, the eat meter; the floating words are left out, they slide about on their own
// and last a second; so are the speech bubbles (the owner, 2026-12-06): they're out in the world, behind the HUD, which
// draws over them, and may overlap each other: window.__hudOnTop() checks the HUD is over the game's picture), tested
// against each other. window.__hudOverlap() -> [{ a, b, w, h }] (empty = clean)
// { modal: '#pause' }: a box that's up over the game (the pause menu, the READY card, the dev panel) may cover the HUD's
// panels, but never the corner's buttons (PAUSE, CHAT, VOICE) or the touch buttons. { noDom }: only the game's 3D boxes (a headset). window.__hudMiddle() -> what's in the middle of the screen
// (x 30-70%, y 30-70%) other than an attack card, a notification or that box (the owner's rule for an upright phone)
window.__hudBoxes = function (opt = {}) {
  const W = innerWidth, H = innerHeight, boxes = [];
  const root = (el) => { let r = null; for (let e = el; e && e !== document.body; e = e.parentElement) { const p = getComputedStyle(e).position; if (p === 'fixed' || p === 'sticky') r = e; } return r; };
  const name = (e) => e.id ? '#' + e.id : e.tagName.toLowerCase() + '.' + String(e.className && e.className.baseVal !== undefined ? e.className.baseVal : e.className).split(' ')[0];
  const skip = '#rs-bubbles, #sd-pick, #sd-teams, #dn .dn-bar, #dn .dn-dim, #dn .dn-fade, #dn .dn-flash, #__shotimg, canvas, #sd-vig, #sd-flash, #sd-dead, #sd-scope, #sd-cross, #sd-marks, #sd-dir, #sd-adot, #ph-cross, #loadscreen, #start';
  // (what a box that hides its overflow shows of it: a list scrolled out of sight isn't on the screen)
  const clip = (el, rt, r) => { let x0 = r.left, y0 = r.top, x1 = r.right, y1 = r.bottom; for (let e = el.parentElement; e && e !== document.body; e = e.parentElement) { const c = getComputedStyle(e); if (c.overflowX !== 'visible' || c.overflowY !== 'visible') { const q = e.getBoundingClientRect(); x0 = Math.max(x0, q.left); y0 = Math.max(y0, q.top); x1 = Math.min(x1, q.right); y1 = Math.min(y1, q.bottom); } if (e === rt) break; } return { left: x0, top: y0, right: x1, bottom: y1, width: x1 - x0, height: y1 - y0 }; };
  for (const el of opt.noDom ? [] : document.body.querySelectorAll('*')) {
    if (el.closest(skip) || !el.checkVisibility || !el.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue;
    const rt = root(el); if (!rt || rt.closest(skip)) continue;
    const cs = getComputedStyle(el); if (cs.pointerEvents === 'none' && !/\S/.test(el.textContent || '') && !/IMG|SVG/i.test(el.tagName)) continue;
    const r = clip(el, rt, el.getBoundingClientRect()); if (r.width < 4 || r.height < 4 || r.width * r.height > 0.45 * W * H) continue;
    if (+getComputedStyle(rt).opacity < 0.2) continue;
    const text = [...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim()), paint = text || /IMG|BUTTON|SVG|INPUT|VIDEO/i.test(el.tagName) || cs.backgroundImage !== 'none' || !/rgba\(0, 0, 0, 0\)|transparent/.test(cs.backgroundColor) || parseFloat(cs.borderTopWidth) > 0;
    if (paint && r.right > 0 && r.left < W && r.bottom > 0 && r.top < H) boxes.push({ k: name(el), rt, el, x0: r.left, y0: r.top, x1: r.right, y1: r.bottom });
  }
  for (const n of (window.RS && RS.notes && !opt.noRS ? RS.notes() : [])) if (/^(banner|attack card|eat meter|countdown|receipt)/.test(n.k)) boxes.push({ k: n.k, rt: null, x0: n.x0, y0: n.y0, x1: n.x1, y1: n.y1 });
  return { boxes, name };
};
window.__hudOverlap = function (opt = {}) {
  const { boxes, name } = window.__hudBoxes(opt), M = 3, modal = opt.modal && document.querySelector(opt.modal);
  const out = [], seen = new Set();      // (M: overlaps thinner than this, borders and shadows touching, don't count)
  for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) { const a = boxes[i], b = boxes[j];
    if (a.rt && a.rt === b.rt) continue; if (a.rt && b.rt && (a.rt.contains(b.rt) || b.rt.contains(a.rt))) continue;
    if (modal) { const am = a.rt && modal.contains(a.rt), bm = b.rt && modal.contains(b.rt), btn = (x) => !!(x.rt && x.rt.matches('#menu-btn, #chat-btn, #vc-bar')) || !!(x.el && x.el.closest('#touch button, #touch .tbtn, #knob, #stick')); if ((am && !bm && !btn(b)) || (bm && !am && !btn(a))) continue; }
    const w = Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0), h = Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0);
    if (w > M && h > M) { const key = (a.rt ? name(a.rt) : a.k) + '|' + (b.rt ? name(b.rt) : b.k); if (seen.has(key)) continue; seen.add(key);
      out.push({ a: (a.rt ? name(a.rt) + '>' : '') + a.k, b: (b.rt ? name(b.rt) + '>' : '') + b.k, w: Math.round(w), h: Math.round(h), at: [a.x0, a.y0, a.x1, a.y1].map(Math.round).join(',') + ' / ' + [b.x0, b.y0, b.x1, b.y1].map(Math.round).join(',') }); } }
  return out;
};
// THE MIDDLE OF AN UPRIGHT PHONE: nothing but an attack card (its countdown, the arrow to who's coming), a notification
// (a banner, a pop-up that comes and goes) or the box that's up (opt.modal)
window.__hudMiddle = function (opt = {}) {
  const W = innerWidth, H = innerHeight, bx = [W * 0.3, H * 0.3, W * 0.7, H * 0.7], { boxes, name } = window.__hudBoxes(opt), modal = opt.modal && document.querySelector(opt.modal);
  const ok = /^(banner|attack card|countdown|receipt)/, okEl = '#atk-arrow, #nextAttack, #pu, #ph-pop, #rp-jobpop, #rp-note, #imp-alert, #vc-err, #hint, .rs-toast, #toast, #rs-notes, #dn .dn-title, #dn .dn-ready, #dn .dn-res';      // (Date Night's film title cards: its opening banner)
  const out = new Set();
  for (const o of boxes) { if (!(o.x0 < bx[2] && o.x1 > bx[0] && o.y0 < bx[3] && o.y1 > bx[1])) continue;
    if (!o.rt ? ok.test(o.k) : (o.el.closest(okEl) || (modal && modal.contains(o.rt)))) continue;
    out.add((o.rt ? name(o.rt) + '>' : '') + o.k + ' [' + [o.x0, o.y0, o.x1, o.y1].map(Math.round).join(',') + ']'); }
  return [...out].slice(0, 8);
};
// THE HUD IS OVER THE GAME'S PICTURE (the 3D world, the speech bubbles in it): at the middle of every box of the page's
// HUD, the box comes before the game's canvas in what's under that point (everything counted, pointer-events or not).
// -> ['#tl-hud', ...] the boxes the picture is drawn over
window.__hudOnTop = function (opt = {}) {
  const cv = window.RS && RS.renderer && RS.renderer.domElement; if (!cv) return [];
  const { boxes, name } = window.__hudBoxes({ ...opt, noRS: true }), st = document.createElement('style'); st.textContent = '* { pointer-events: auto !important; }'; document.head.appendChild(st);
  const out = new Set();
  try { for (const o of boxes) { if (!o.el) continue; const x = (o.x0 + o.x1) / 2, y = (o.y0 + o.y1) / 2; if (x < 0 || y < 0 || x >= innerWidth || y >= innerHeight) continue;
      const at = document.elementsFromPoint(x, y), c = at.indexOf(cv); if (c < 0) continue; const i = at.findIndex(e => e === o.el || o.el.contains(e));
      if (i < 0 || i > c) out.add(name(o.rt) + '>' + o.k); } }
  finally { st.remove(); }
  return [...out].slice(0, 8);
};
