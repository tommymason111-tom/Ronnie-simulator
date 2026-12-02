// (runs in the page) the checks for a game mode's own screens (modemenus.test.mjs):
//   __canvasText(cv): every string drawn on a canvas since it was last cleared (fillText is watched from the start)
//   __frameCheck(el): the box and everything wrapping it may have ONE frame colour: its own border (a canvas: the edge it
//     draws itself). Another border, outline or hard ring (a box-shadow with a spread and no blur) of a different colour
//     round it is the "yellow outline that doesn't match" the owner saw round Imposter's end card. -> [problems]
//   __emoji(s): how many emoji in a string
(() => {
  const P = CanvasRenderingContext2D.prototype, fill = P.fillText, clear = P.clearRect;
  P.fillText = function (s, ...a) { const c = this.canvas; (c.__txt || (c.__txt = [])).push(String(s)); return fill.call(this, s, ...a); };
  P.clearRect = function (x, y, w, h) { const c = this.canvas; if (x <= 0 && y <= 0 && x + w >= c.width && y + h >= c.height) c.__txt = []; return clear.call(this, x, y, w, h); };
  window.__canvasText = (cv) => (cv && cv.__txt ? cv.__txt.slice() : []);
  window.__emoji = (s) => (String(s).match(/\p{Extended_Pictographic}/gu) || []).length;
  const rgb = (s) => { const m = String(s).match(/rgba?\(([^)]+)\)/); if (!m) return null; const v = m[1].split(/[ ,/]+/).filter(Boolean).map(Number); return { r: v[0], g: v[1], b: v[2], a: v.length > 3 ? v[3] : 1 }; };
  // (two colours that don't match: different hues (a gilt frame's gold and brown edges are one colour, a yellow ring round
  // a red box isn't), or a strong colour against a grey/black/white one of a different lightness)
  const hsl = (c) => { const r = c.r / 255, g = c.g / 255, b = c.b / 255, mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn;
    const s = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1)); let h = 0; if (d) h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; return { h: (h * 60 + 360) % 360, s, l }; };
  const far = (a, b) => { const A = hsl(a), B = hsl(b), sa = A.s > 0.3 && A.l > 0.12 && A.l < 0.9, sb = B.s > 0.3 && B.l > 0.12 && B.l < 0.9;
    if (sa && sb) { const dh = Math.abs(A.h - B.h); return Math.min(dh, 360 - dh) > 35; } if (!sa && !sb) return false; return Math.abs(A.l - B.l) > 0.35; };
  // every hard ring an element draws round itself: borders, an outline, box-shadows with a spread and (almost) no blur
  const rings = (e) => { const c = getComputedStyle(e), out = [];
    for (const s of ['Top', 'Right', 'Bottom', 'Left']) { const w = parseFloat(c[`border${s}Width`]), col = rgb(c[`border${s}Color`]); if (w >= 1 && c[`border${s}Style`] !== 'none' && col && col.a > 0.3) { out.push({ col, how: `border ${w}px` }); break; } }
    if (c.outlineStyle !== 'none' && parseFloat(c.outlineWidth) >= 1) { const col = rgb(c.outlineColor); if (col && col.a > 0.3) out.push({ col, how: 'outline' }); }
    if (c.boxShadow && c.boxShadow !== 'none') for (const part of c.boxShadow.split(/,(?![^(]*\))/)) { if (/inset/.test(part)) continue; const col = rgb(part), nums = part.replace(/rgba?\([^)]*\)/, '').match(/-?[\d.]+px/g) || [];
      const blur = parseFloat(nums[2] || 0), spread = parseFloat(nums[3] || 0); if (col && col.a > 0.3 && spread >= 1 && blur <= 3) out.push({ col, how: 'box-shadow ring' }); }
    return out; };
  window.__frameCheck = (el) => {
    if (typeof el === 'string') el = document.querySelector(el); if (!el) return ['not there'];
    let own = null;
    if (el.tagName === 'CANVAS') { try { const d = el.getContext('2d').getImageData(Math.round(el.width * 0.011), Math.round(el.height / 2), 1, 1).data; if (d[3] > 200) own = { r: d[0], g: d[1], b: d[2], a: 1 }; } catch (e) {} }
    else { const r = rings(el).find(x => /border/.test(x.how)); if (r) own = r.col; }
    const bad = [], all = [];
    for (let e = el; e && e !== document.body; e = e.parentElement) { const r = e.getBoundingClientRect(); if (e !== el && r.width >= innerWidth - 1 && r.height >= innerHeight - 1) continue;      // (a full-screen backdrop isn't a frame)
      for (const x of rings(e)) all.push({ ...x, who: (e.id ? '#' + e.id : e.tagName.toLowerCase()) }); }
    const base = own || (all[0] && all[0].col);
    for (const x of all) if (base && far(x.col, base)) bad.push(`${x.who} ${x.how} rgb(${x.col.r},${x.col.g},${x.col.b}) round a frame of rgb(${base.r},${base.g},${base.b})`);
    return bad;
  };
})();
