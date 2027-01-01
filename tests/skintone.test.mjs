// A PERSON'S SKIN TONE IS WORKED OUT ONCE, not once a body (anatomy.js skinTone): Imposter's thrown-out film makes up to four
// people at every vote, and each had their picture read back off the graphics chip and every point of their skin gone over
// again (half a second to two of freeze a vote, all together, on a slowed phone).
//   - NOBODY's picture is read back as their body's made, the first one's neither (somebody back in a live round stood still for half a minute at it, waiting for the graphics): its
//     numbers are taken as the model comes (ragdoll.js skinOf, __px), and for all sixteen they're the picture's own to the last one
//   - a second body of the same person comes out exactly the
//     same as the first: the arms', legs' and palms' tone, and every point's share of it
//   - what's remembered is exactly what working it out afresh gives, for people of every kind (evened arms, bare legs, a palm
//     brought up)
//   - a body that's any different is worked out itself; the bodies of a person all read the one list (lent, js/letgo.js), and
//     letting any of them go leaves it whole for the next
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
      const copy = (thumb) => { const c = document.createElement('canvas'); c.width = thumb.width; c.height = thumb.height; c.getContext('2d').drawImage(thumb, 0, 0); return c; };
      const again = (g, thumb, change) => { const geo = g.mesh.geometry.clone(), map = g.mesh.material.map; geo.deleteAttribute('aTone'); if (change) change(geo); 
        const o = Object.create(g); o.mesh = { geometry: geo, skeleton: g.mesh.skeleton, material: { map: { flipY: map.flipY, userData: { thumb } } } }; const n = R(thumb), t = performance.now(), T = skinTone(o); return { T: JSON.stringify(T), w: geo.attributes.aTone && geo.attributes.aTone.array, ms: +(performance.now() - t).toFixed(1), reads: R(thumb) - n }; };
      for (const char of ['tommy', 'ronnie', 'chloe', 'ben', 'ethan', 'lewis', 'noah', 'harry', 'oliver', 'dylan', 'connor', 'ian', 'alfie', 'joe', 'aidan', 'aidanw']) {
        const A = await make(char, 1), a = seen(A.c.rag), keep = a.w, th = A.c.rag.mesh.material.map.userData.thumb, n1 = R(th), B = await make(char, 2), bb = seen(B.c.rag), g = B.c.rag, n2 = R(th);
        const cp = copy(th), fresh = again(g, cp), kept = again(g, th), other = again(g, cp, geo => geo.scale(1.001, 1.001, 1.001)), n4 = R(th), px = th.__px, now = was.call(cp.getContext('2d'), 0, 0, 128, 128).data; let far = px && px.length === now.length ? 0 : -1; if (!far) for (let i = 0; i < now.length; i++) if (px[i] !== now[i]) far++;
        const shared = a.raw === bb.raw && a.raw.length > 0;
        A.dispose(); B.dispose(); const whole = same(keep, bb.raw);
        const D = await make(char, 3), d = seen(D.c.rag); D.dispose();
        out.push({ char, far, points: keep ? keep.length : 0, first: n1, second: n2 - n1, third: R(th) - n4, sameGain: JSON.stringify(a.gain) === JSON.stringify(bb.gain), sameW: same(keep, bb.w), shared, whole,
          fresh: fresh.reads, kept: kept.reads, other: other.reads, sameT: fresh.T === kept.T && fresh.T !== 'null', freshW: same(fresh.w, kept.w) && same(fresh.w, keep), after: same(keep, d.w) && JSON.stringify(d.gain) === JSON.stringify(a.gain), ms: [fresh.ms, kept.ms], legs: /"gainL":\[/.test(fresh.T), palms: /"gainP":\[/.test(fresh.T), toned: !!g.armsToned });
      }
      P.getImageData = was; P.drawImage = draw; return out; });
    C.ok(r.length === 16, `only ${r.length} people`);
    for (const o of r) { console.log('  skintone:', JSON.stringify(o));
      C.ok(o.points > 0 && o.sameT, `${o.char}: no skin tone at all, or remembered differently from afresh: ${JSON.stringify(o)}`);
      C.ok(o.first === 0 && o.second === 0 && o.third === 0, `${o.char}: their picture was read back off the graphics as a body was made: ${JSON.stringify(o)}`); C.ok(o.far === 0, `${o.char}: ${o.far} of the picture's numbers taken as the model came aren't what's in it`);
      C.ok(o.sameGain && o.sameW, `${o.char}: the second body's skin isn't the first's: ${JSON.stringify(o)}`);
      C.ok(o.fresh === 1 && o.kept === 0 && o.freshW, `${o.char}: what's remembered isn't what working it out gives: ${JSON.stringify(o)}`);
      C.ok(o.other === 1, `${o.char}: a body with a different shape was given someone else's: ${JSON.stringify(o)}`);
      C.ok(o.shared, `${o.char}: each body has a list of points of its own: ${JSON.stringify(o)}`); C.ok(o.whole && o.after, `${o.char}: letting a body go spoiled the list for the next: ${JSON.stringify(o)}`); }
    C.ok(!errs.length, `page errors: ${errs.slice(0, 3).join(' | ')}`);
  } catch (e) { C.ok(false, 'crashed: ' + (e.stack || e).toString().slice(0, 400)); }
  finally { await b.close(); }
  return C.fails;
}
