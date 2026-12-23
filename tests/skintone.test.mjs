// A PERSON'S SKIN TONE IS WORKED OUT ONCE, not once a body (anatomy.js skinTone): Imposter's thrown-out film makes up to four
// people at every vote, and each had their picture read back off the graphics chip and every point of their skin gone over
// again (half a second to two of freeze a vote, all together, on a slowed phone).
//   - a second body of the same person reads no picture back for it (it fails without the fix), and comes out exactly the
//     same as the first: the arms', legs' and palms' tone, and every point's share of it
//   - what's remembered is exactly what working it out afresh gives, for people of every kind (evened arms, bare legs, a palm
//     brought up)
//   - a body that's any different is worked out itself, and letting a body go doesn't spoil the next one's
import { launch, newPage, startGame, checker } from './lib/game.mjs';

export default async function () {
  const C = checker('skintone'), b = await launch();
  try {
    const p = await newPage(b, { width: 390, height: 844, mobile: true }), errs = []; p.on('pageerror', e => errs.push(e.message));
    await startGame(p, { place: 'pub', mode: 'roam' });
    const r = await p.evaluate(async () => {
      RS.renderer.setAnimationLoop(null); const { skinTone } = await import('./js/anatomy.js'), out = [];
      const P = CanvasRenderingContext2D.prototype, was = P.getImageData; draw = P.drawImage, reads = new Map(), got = new WeakMap(), R = t => reads.get(t) || 0;
      // (whose picture it is: the pub's own people may still be arriving)
      P.drawImage = function (im, ...a) { got.set(this, im); return draw.call(this, im, ...a); }; P.getImageData = function (...a) { const im = got.get(this); if (/skinTone/.test(new Error().stack)) reads.set(im, R(im) + 1); return was.apply(this, a); };
      const wait = ms => new Promise(f => setTimeout(f, ms));
      const make = async (char, i) => { const av = RS.net.makeAvatar({ id: 'tone-' + char + i, name: char, char }), g = av.c.rag; for (let k = 0; k < 600 && !(g.modelLoaded && g.mesh); k++) await wait(50); await wait(50); return av; };
      const seen = (g) => ({ gain: ['uToneGain', 'uToneGainL', 'uToneGainP'].map(k => g.paint[k].value.toArray()), w: g.mesh.geometry.attributes.aTone && g.mesh.geometry.attributes.aTone.array.slice(), raw: g.mesh.geometry.attributes.aTone.array });
      const same = (a, c) => !!a === !!c && (!a || (a.length === c.length && a.every((x, i) => x === c[i])));
      // the same body again, as if new: a shape of its own; its picture as it is, or a copy nobody's seen before (so it's worked out afresh)
      const again = (g, fresh, change) => { const geo = g.mesh.geometry.clone(), map = g.mesh.material.map; geo.deleteAttribute('aTone'); if (change) change(geo); let thumb = map.userData.thumb; if (fresh) { const c = document.createElement('canvas'); c.width = thumb.width; c.height = thumb.height; c.getContext('2d').drawImage(thumb, 0, 0); thumb = c; }
        const o = Object.create(g); o.mesh = { geometry: geo, skeleton: g.mesh.skeleton, material: { map: { flipY: map.flipY, userData: { thumb } } } }; const n = R(thumb), t = performance.now(), T = skinTone(o); return { T: JSON.stringify(T), w: geo.attributes.aTone && geo.attributes.aTone.array, ms: +(performance.now() - t).toFixed(1), reads: R(thumb) - n }; };
      for (const char of ['tommy', 'ronnie', 'chloe', 'ben', 'ethan', 'lewis']) {
        const A = await make(char, 1), a = seen(A.c.rag), keep = a.w, th = A.c.rag.mesh.material.map.userData.thumb, n1 = R(th), B = await make(char, 2), bb = seen(B.c.rag), g = B.c.rag, n2 = R(th);
        const fresh = again(g, true), kept = again(g, false), other = again(g, false, geo => geo.scale(1.001, 1.001, 1.001)), n4 = R(th);
        const own = a.raw !== bb.raw && a.raw.buffer !== bb.raw.buffer && a.raw.length === bb.raw.length;
        A.dispose(); B.dispose(); const gone = bb.raw.length === 0; if (!gone) bb.raw.fill(7);
        const D = await make(char, 3), d = seen(D.c.rag); D.dispose();
        out.push({ char, points: keep ? keep.length : 0, first: n1, second: n2 - n1, third: R(th) - n4, sameGain: JSON.stringify(a.gain) === JSON.stringify(bb.gain), sameW: same(keep, bb.w), own, gone,
          fresh: fresh.reads, kept: kept.reads, other: other.reads, sameT: fresh.T === kept.T && fresh.T !== 'null', freshW: same(fresh.w, kept.w) && same(fresh.w, keep), after: same(keep, d.w) && JSON.stringify(d.gain) === JSON.stringify(a.gain), ms: [fresh.ms, kept.ms], legs: /"gainL":\[/.test(fresh.T), palms: /"gainP":\[/.test(fresh.T), toned: !!g.armsToned });
      }
      P.getImageData = was; P.drawImage = draw; return out; });
    for (const o of r) { console.log('  skintone:', JSON.stringify(o));
      C.ok(o.points > 0 && o.sameT, `${o.char}: no skin tone at all, or remembered differently from afresh: ${JSON.stringify(o)}`);
      C.ok(o.first <= 1 && o.second === 0 && o.third === 0, `${o.char}: another body of the same person had its picture read back again (anatomy.js ONCE): ${JSON.stringify(o)}`);
      C.ok(o.sameGain && o.sameW, `${o.char}: the second body's skin isn't the first's: ${JSON.stringify(o)}`);
      C.ok(o.fresh === 1 && o.kept === 0 && o.freshW, `${o.char}: what's remembered isn't what working it out gives: ${JSON.stringify(o)}`);
      C.ok(o.other === 1, `${o.char}: a body with a different shape was given someone else's: ${JSON.stringify(o)}`);
      C.ok(o.own && o.after, `${o.char}: bodies share one list of points, so letting one go spoiled the next: ${JSON.stringify(o)}`); }
    C.ok(!errs.length, `page errors: ${errs.slice(0, 3).join(' | ')}`);
  } catch (e) { C.ok(false, 'crashed: ' + (e.stack || e).toString().slice(0, 400)); }
  finally { await b.close(); }
  return C.fails;
}
