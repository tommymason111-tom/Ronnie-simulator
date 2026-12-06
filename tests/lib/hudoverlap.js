// (runs in the page) NOTHING ON THE HUD OVERLAPS ANYTHING ELSE (the owner's rule, 2026-12-03): every visible box of the
// HUD, the page's own (a fixed panel, button, pill, chip: grouped by the fixed panel they're in) and the game's 3D ones
// (RS.notes(): the banner, the attack card, the eat meter; the floating words are left out, they slide about on their own
// and last a second, and so are the speech bubbles since 2.31.262 (the owner's call): each stays at its spot over its
// speaker and the HUD's drawn over it), tested against each other. window.__hudOverlap() -> [{ a, b, w, h }] (empty = clean)
window.__hudOverlap = function () {
  const W = innerWidth, H = innerHeight, boxes = [], M = 3;      // M: overlaps thinner than this (borders, shadows touching) don't count
  const root = (el) => { let r = null; for (let e = el; e && e !== document.body; e = e.parentElement) { const p = getComputedStyle(e).position; if (p === 'fixed' || p === 'sticky') r = e; } return r; };
  const name = (e) => e.id ? '#' + e.id : e.tagName.toLowerCase() + '.' + String(e.className && e.className.baseVal !== undefined ? e.className.baseVal : e.className).split(' ')[0];
  const skip = '#sd-pick, #sd-teams, #dn .dn-bar, #dn .dn-dim, #dn .dn-fade, #dn .dn-flash, #__shotimg, canvas, #sd-vig, #sd-flash, #sd-dead, #sd-scope, #sd-cross, #sd-marks, #sd-dir, #sd-adot, #ph-cross, #loadscreen, #start';
  for (const el of document.body.querySelectorAll('*')) {
    if (el.closest(skip) || !el.checkVisibility || !el.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue;
    const rt = root(el); if (!rt || rt.closest(skip)) continue;
    const cs = getComputedStyle(el); if (cs.pointerEvents === 'none' && !/\S/.test(el.textContent || '') && !/IMG|SVG/i.test(el.tagName)) continue;
    const r = el.getBoundingClientRect(); if (r.width < 4 || r.height < 4 || r.width * r.height > 0.45 * W * H) continue;
    if (+getComputedStyle(rt).opacity < 0.2) continue;
    const text = [...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim()), paint = text || /IMG|BUTTON|SVG|INPUT|VIDEO/i.test(el.tagName) || cs.backgroundImage !== 'none' || !/rgba\(0, 0, 0, 0\)|transparent/.test(cs.backgroundColor) || parseFloat(cs.borderTopWidth) > 0;
    if (paint && r.right > 0 && r.left < W && r.bottom > 0 && r.top < H) boxes.push({ k: name(el), rt, x0: r.left, y0: r.top, x1: r.right, y1: r.bottom });
  }
  for (const n of (window.RS && RS.notes ? RS.notes() : [])) if (/^(banner|attack card|eat meter|countdown|receipt)/.test(n.k)) boxes.push({ k: n.k, rt: null, x0: n.x0, y0: n.y0, x1: n.x1, y1: n.y1 });
  const out = [], seen = new Set();
  for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) { const a = boxes[i], b = boxes[j];
    if (a.rt && a.rt === b.rt) continue; if (a.rt && b.rt && (a.rt.contains(b.rt) || b.rt.contains(a.rt))) continue;
    const w = Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0), h = Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0);
    if (w > M && h > M) { const key = (a.rt ? name(a.rt) : a.k) + '|' + (b.rt ? name(b.rt) : b.k); if (seen.has(key)) continue; seen.add(key);
      out.push({ a: (a.rt ? name(a.rt) + '>' : '') + a.k, b: (b.rt ? name(b.rt) + '>' : '') + b.k, w: Math.round(w), h: Math.round(h), at: [a.x0, a.y0, a.x1, a.y1].map(Math.round).join(',') + ' / ' + [b.x0, b.y0, b.x1, b.y1].map(Math.round).join(',') }); } }
  return out;
};
