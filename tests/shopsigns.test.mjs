// EVERY WORD IN THE SHOP FITS (Lidl, a phone held upright): the packs' names, prices and small print, the shelf-edge
// tickets, the end-of-aisle price boards, the aisle signs and the posters. Each is drawn at a size you can read, or the
// test says which and where:
//   - packaging.js FITLOG: every bit of text on a pack or a ticket fits its space (only ever broken between words, never
//     cut off); a pack's name and a ticket's name and price at least a readable size
//   - the shop's text signs (supermarket.js signLog): the words fit with letters at least 3.5cm tall (kit.label's rule)
//   - the stock was built: thousands of products in a few dozen squares, a handful of draws each
import { launch, newPage, startGame, checker } from './lib/game.mjs';

export default async function () {
  const C = checker('shopsigns'), b = await launch();
  try {
    const p = await newPage(b, { width: 390, height: 844, mobile: true });
    await startGame(p, { place: 'shop', mode: 'roam', dev: true });
    const r = await p.evaluate(async () => {
      const P = await import(new URL('js/levels/packaging.js', location.href).href), T = await import(new URL('js/textures.js', location.href).href);
      if (!P.FITLOG.length) P.productAtlas();      // (a module of its own here: painted again, the same way)
      const L = P.FITLOG, bad = L.filter(f => !f.fits).map(f => `${f.where}: "${f.text}" (${f.px}px)`);
      // (sizes in the picture's pixels: a pack's front is 720 a metre, a ticket's face 1400 a metre)
      const MIN = [[/ ticket (name|price|multi|plus)$/, 7], [/ name$/, 9]], small = [];
      for (const f of L) { const r = MIN.find(([re]) => re.test(f.where)); if (r && f.px < r[1]) small.push(`${f.where}: "${f.text}" ${+f.px.toFixed(1)}px (under ${r[1]})`); }      // (the first rule that matches: a ticket's name is a ticket's)
      const signs = RS.room.signLog || [], unfit = [];
      for (const s of signs) {
        if (s.title) continue;
        const W = Math.max(512, Math.min(1024, Math.round(s.w * 420 / 64) * 64)), minPx = Math.max(12, W / s.w * 0.035), px = (hh) => Math.max(64, Math.min(2048, Math.round(W * hh / s.w / 16) * 16));
        if (!T.signFits(s.t, W, px(s.h * 1.3), Math.max(minPx, s.size * W / 512), minPx)) unfit.push(`"${s.t}" on ${s.w}x${s.h}m`);
      }
      return { n: L.length, bad, small, signs: signs.length, unfit, designs: P.DESIGNS.length, stock: RS.room.stock };
    });
    console.log(`  ${r.designs} designs, ${r.n} bits of text on packs and tickets, ${r.signs} signs; stock ${JSON.stringify(r.stock)}`);
    C.ok(r.n > 500, 'hardly any pack text was checked: ' + r.n);
    for (const x of r.bad.slice(0, 12)) C.ok(false, 'cut off: ' + x);
    for (const x of r.small.slice(0, 12)) C.ok(false, 'too small to read: ' + x);
    C.ok(r.signs > 30, 'hardly any shop signs were checked: ' + r.signs);
    for (const x of r.unfit) C.ok(false, 'sign words do not fit at a readable size: ' + x);
    C.ok(r.stock && r.stock.count > 4000 && r.stock.meshes < 900, 'the stock: ' + JSON.stringify(r.stock));
    C.ok(!p.errors.length, 'errors ' + p.errors.slice(0, 2).join(' | '));
  } finally { await b.close(); }
  return C.fails;
}
