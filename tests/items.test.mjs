// THE NEW ITEM MODELS, (js/newitems.js, assets/items/, tools/items/build.mjs and labels.mjs; behind the switch
// sessionStorage rs_newitems = '1', or developer mode's MULTIPLAYER page). On an upright phone (390x844) in the pub:
//   - every base model downloads and unpacks (its close-up parts and its lighter level; nothing failed);
//   - every item and variant they cover (the drinks, cans, bottles, mats, pints and three foods) gets its new model,
//     and every one has a hold (js/grips.js GRIPS);
//   - every label (a picture made from the owner's reference pictures: assets/items/labels/) downloads and isn't blank
//     (its picture has detail, not one flat colour) on the shape it's used on;
//   - a new burger can be bitten (its shape changes, a bite is used up) and a new can drunk from your hand;
//   - the new items' GPU memory (their pictures, labels and shapes, all loaded at once) stays under BUDGET_MB;
//   - a beer mat lands flat on a table top or the floor (its underside within 2mm) and a drink set down on it stands on it
//     (its base within 2mm of the mat's top, not through it), the pub's own mats too (foods.js seat(), dormant.js);
//   - with the switch off, nothing changes: no new model, no new item types.
import { launch, newPage, startGame, checker } from './lib/game.mjs';

const BUDGET_MB = 245;     // (2026-12-23, all batches, measured with everything loaded at once: 228MB for 63 models, 64MB of it labels; a worst case, no place loads them all)
                           // (2026-12-21, round 2: 93MB, everything loaded and shown at once (a worst case: the GPU only gets what's drawn): the three foods'
                           //  1024 pictures 17MB (close up as you eat them), the drinks' 512s 14MB, 24 labels from the reference pictures 60MB (~4 px/mm all round)
                           // (2026-12-23, the things and drinks: +15MB, 108MB: eleven more models' pictures and shapes; the far level now has its own points)

export default async function () {
  const C = checker('items'), b = await launch();
  try {
    const p = await newPage(b, { width: 390, height: 844, mobile: true });
    await p.addInitScript(() => { try { sessionStorage.setItem('rs_newitems', '1'); } catch (e) { } });
    await startGame(p, { place: 'pub', mode: 'roam' });
    const r = await p.evaluate(async () => {
      RS.renderer.setAnimationLoop(null); RS.sim(0.5, 1 / 30);
      const T = RS.THREE, I = RS.items, NI = await import('/js/newitems.js'), G = await import('/js/grips.js');
      const step = (n) => { for (let i = 0; i < n; i++) RS.sim(1 / 30, 1 / 30); };
      const out = { on: NI.NEW_ON, loads: [], items: [], labels: [], mem: 0 };
      // every base model
      const names = new Set(); for (const t of Object.keys(NI.ITEMS)) for (const m of NI.modelsOf(t)) names.add(m);
      for (const n of names) { const m = await NI.load(n); out.loads.push([n, !!m, m ? m.hi.length : 0, m ? m.lod1.length : 0, Object.values(NI.ITEMS).some(x => x.food === n)]); }
      out.stats = { ...NI.stats };
      // every item and variant: its new model, a hold
      for (const [type, spec] of Object.entries(NI.ITEMS)) {
        for (let v = 0; v < (spec.n || 1) + (type === 'spirit' ? 1 : type === 'condiment' ? 1 : 0); v++) { if (!NI.specOf(type, v)) continue;
          const it = I.spawn(type, new T.Vector3(0, -30, 0), null, v); step(1);
          out.items.push([type, v, it.obj.userData.nk || '', !!G.GRIPS[type]]); I.remove(it); } }
      // every label on the shape it's used on: not blank
      const used = new Map(); for (const [type, spec] of Object.entries(NI.ITEMS)) if (spec.at) for (let v = 0; v < (spec.n || 6); v++) { const s = spec.at(v); if (s && s.label) used.set(s.label + '@' + s.model, [s.label, s.model]); }
      const cv = document.createElement('canvas'); cv.width = cv.height = 64; const g = cv.getContext('2d', { willReadFrequently: true });
      for (const [key, model] of used.values()) { const tex = (NI.ready(model).labels || {})[key], im = tex && tex.image; if (!im) { out.labels.push([key, model, 0, 0, 0, 0]); continue; } g.clearRect(0, 0, 64, 64); g.drawImage(im, 0, 0, 64, 64);
        const d = g.getImageData(0, 0, 64, 64).data; let n = 0, s = 0, s2 = 0, ink = 0; for (let i = 0; i < d.length; i += 4) { if (d[i + 3] < 20) continue; const l = d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11; n++; s += l; s2 += l * l; ink++; }
        const sd = n ? Math.sqrt(Math.max(0, s2 / n - (s / n) ** 2)) : 0; out.labels.push([key, model, im.width, im.height, +sd.toFixed(1), ink]); }
      out.labelsUsed = used.size;
      // GPU memory of everything new, loaded at once: shapes (each attribute and index once), pictures and labels (RGBA + mips)
      const seenB = new Set(), seenT = new Set(); let bytes = 0;
      const geo = (gg) => { for (const a of [...Object.values(gg.attributes), gg.index]) if (a && !seenB.has(a)) { seenB.add(a); bytes += a.array.byteLength; } };
      const tex = (t) => { if (t && !seenT.has(t)) { seenT.add(t); const im = t.image; if (im && im.width) bytes += im.width * im.height * 4 * 1.33; } };
      for (const m of NI.allModels()) { for (const pt of [...m.hi, ...m.lod1]) geo(pt.geo); tex(m.map); }
      const before = bytes; for (const [key, model] of used.values()) tex((NI.ready(model).labels || {})[key]); out.labelMem = +((bytes - before) / 1048576).toFixed(2);
      out.mem = +(bytes / 1048576).toFixed(2);
      // a new burger bitten, a new can drunk from your hand
      { const it = I.spawn('burger', new T.Vector3(0, -30, 0)); step(2); const g0 = it.shapes.map(s => s[0].geometry), left = it.bitesLeft; RS.bite(it); step(40);
        out.bite = { nk: it.obj.userData.nk, used: left - it.bitesLeft, changed: it.shapes.some((s, k) => s[0].geometry !== g0[k]) }; I.remove(it); }
      { const P = RS.player, it = I.spawn('can', P.head.clone().add(new T.Vector3(0, -0.3, -0.3)), null, 4); P.flatGrab(it); step(10); const held = P.flatHolder.held === it; P.flatEat(); step(90);
        out.drink = { held, nk: it.obj.userData.nk, chug: +(it.chug || 0).toFixed(2), gone: !!it.dead || it.bitesLeft < 1 }; if (P.flatHolder.held) P.flatDrop(); if (!it.dead) I.remove(it); }
      // beer mats flat on what they land on and drinks standing on the mats (foods.js seat()): a table top (a collider put
      // in the open, 1.3m up), the floor, and the pub's own mats (dormant.js); each measured by the shapes drawn
      { const P = RS.player, f = P.camera.getWorldDirection(new T.Vector3()); f.y = 0; f.normalize(); const at = P.head.clone().addScaledVector(f, 1.2), top = 1.3;
        const tab = new T.Box3(new T.Vector3(at.x - 0.6, top - 0.05, at.z - 0.3), new T.Vector3(at.x + 0.6, top, at.z + 0.3)); RS.room.colliders.push(tab);
        const box = (it) => { it.obj.updateMatrixWorld(true); return new T.Box3().setFromObject(it.obj); }, mm = (x) => +(x * 1000).toFixed(1);
        const pairs = [['can', 3], ['can', 0], ['crushed', 1], ['lager', 0], ['lager', 2], ['pint', 0], ['beer', 0], ['cider', 0]];
        out.mats = []; let dx = -0.5;
        const drop = (t, v, x, y, z) => { const it = I.spawn(t, new T.Vector3(x, y, z), null, v); it.vel.set(0, 0, 0); return it; };
        for (const [k, [t, v]] of pairs.entries()) { const x = at.x + dx; dx += 0.14;
          const mat = drop('beermat', k % 5, x, top + 0.2, at.z); step(60); const d = drop(t, v, x, top + 0.3, at.z); step(90);
          const mb = box(mat), db = box(d); out.mats.push(['table', t, v, mm(mb.min.y - top), mm(db.min.y - mb.max.y), mat.resting && d.resting]); I.remove(mat); I.remove(d); }
        RS.room.colliders.splice(RS.room.colliders.indexOf(tab), 1);
        { const fl = P.head.clone().addScaledVector(f, 0.9), mat = drop('beermat', 2, fl.x, 0.2, fl.z); step(60); const d = drop('lager', 1, fl.x, 0.3, fl.z); step(90);
          const mb = box(mat), db = box(d); out.mats.push(['floor', 'lager', 1, mm(mb.min.y), mm(db.min.y - mb.max.y), mat.resting && d.resting]); I.remove(mat); I.remove(d); }
        const D = RS.room.dormant, e = D && D.entries.find(e => e.type === 'beermat' && !e.woken && e.surf !== undefined);
        if (e) { const d = drop('pint', 0, e.pos.x, e.surf + 0.3, e.pos.z); step(90); const m = D.wake(I, e); step(2);
          const mb = box(m), db = box(d); out.mats.push(['pub table', 'pint', 0, mm(mb.min.y - e.surf), mm(db.min.y - mb.max.y), d.resting]); I.remove(d); }
        else out.mats.push(['pub table', 'none', 0, 99, 99, false]); }
      return out;
    });
    console.log(`  ${r.loads.length} models (${(r.stats.bytes / 1048576).toFixed(2)} MB downloaded, ${r.stats.failed} failed), ${r.items.length} items/variants, ${r.labelsUsed} labels, ${r.mem} MB GPU (labels ${r.labelMem}; budget ${BUDGET_MB})`);
    C.ok(r.on, 'the switch (sessionStorage rs_newitems) did not turn the new models on');
    for (const [n, ok, hi, lo, food] of r.loads) C.ok(ok && hi > 0 && (food || lo > 0), `model ${n}: loaded ${ok}, ${hi} close-up parts, ${lo} lighter-level parts`);      // (a food's far shape: foods.js farSteps)
    C.ok(r.stats.failed === 0, `${r.stats.failed} model downloads failed`);
    for (const [t, v, nk, grip] of r.items) { C.ok(nk === '~new', `${t} ${v}: still the old model`); C.ok(grip, `${t} ${v}: no hold (js/grips.js GRIPS)`); }
    C.ok(r.items.length >= 26, `only ${r.items.length} items/variants checked`);
    for (const [key, model, w, h, sd, ink] of r.labels) C.ok(w >= 64 && h >= 64 && sd > 12 && ink > 200, `label ${key} on ${model}: ${w}x${h}, detail ${sd}, ${ink} drawn pixels (blank?)`);
    C.ok(r.labelsUsed >= 24, `only ${r.labelsUsed} labels on shapes used (9 cans with the crushed ones, 6 bottles, 5 mats, 4 pints)`);
    C.ok(r.mem > 0 && r.mem < BUDGET_MB, `the new items take ${r.mem} MB of GPU memory (budget ${BUDGET_MB})`);
    C.ok(r.bite.nk === '~new' && r.bite.used >= 1 && r.bite.changed, `the new burger wasn't bitten: ${JSON.stringify(r.bite)}`);
    C.ok(r.drink.held && r.drink.nk === '~new' && (r.drink.chug > 0 || r.drink.gone), `the new can wasn't drunk from the hand: ${JSON.stringify(r.drink)}`);
    for (const [where, t, v, matGap, drinkGap, rest] of r.mats) C.ok(rest && Math.abs(matGap) <= 2 && Math.abs(drinkGap) <= 2, `${t} ${v} on a beer mat on the ${where}: the mat ${matGap}mm off the surface, the drink ${drinkGap}mm off the mat (within 2mm: touching, not through it)${rest ? '' : ', not settled'}`);
    console.log('  mats (mat gap, drink gap, mm): ' + r.mats.map(m => m[0] + ' ' + m[1] + m[2] + ' ' + m[3] + '/' + m[4]).join(', '));
    // sweet food, fruit and veg: each is bitten through, and Lidl's displays use the model's own lighter levels
    const sw = await p.evaluate(async () => { const NI = await import('/js/newitems.js'), F = await import('/js/foods.js'), I = RS.items, T = RS.THREE, out = { bites: [], show: [] };
      for (const [type, spec] of Object.entries(NI.ITEMS)) { if (spec.inside === undefined) continue;
        const it = I.spawn(type, new T.Vector3(0, -30, 0)); RS.sim(1 / 30, 1 / 30); const g = it.obj.children[0].levels[0].object.geometry, b = it.def.bites > 1 ? (F.flushCuts(), F.biteGeo(type, g, 1, it.def.bites), F.flushCuts(), F.biteGeo(type, g, 1, it.def.bites)) : g;
        out.bites.push([type, it.def.bites, !!b && (it.def.bites < 2 || b.userData.bitten > 0)]); I.remove(it);
        if (spec.show) { const d = F.itemParts(type); out.show.push([type, d.length === 1 && !!d[0][1].userData.newFood && d[0][0].index.count / 3 < 1500 && !!d[0][0].userData.distant]); } }
      // every lighter level is the same shape as its close-up (its surface area within a third: indices on the wrong points
      // draw long random triangles)
      const area = (g) => { const P = g.attributes.position, ix = g.index.array, a = new T.Vector3(), b2 = new T.Vector3(), c = new T.Vector3(); let s = 0; for (let i = 0; i < ix.length; i += 3) { a.fromBufferAttribute(P, ix[i]); b2.fromBufferAttribute(P, ix[i + 1]).sub(a); c.fromBufferAttribute(P, ix[i + 2]).sub(a); s += b2.cross(c).length(); } return s; };
      out.lods = []; for (const m of NI.allModels()) for (const lv of [m.lod1, m.lod2]) lv.forEach((p2, i) => { const k = area(p2.geo) / area(m.hi[i].geo); if (!(k > 0.6 && k < 1.34)) out.lods.push(m.name + ' ' + p2.part + ' ' + k.toFixed(2)); });
      return out; });
    C.ok(!sw.lods.length, 'lighter levels of another shape: ' + sw.lods.slice(0, 6).join(', '));
    for (const [t, n, ok] of sw.bites) C.ok(ok, `${t}: the new model wasn't bitten through (${n} bites)`);
    for (const [t, ok] of sw.show) C.ok(ok, `${t}: its shop display isn't the new model's lighter level`);
    C.ok(sw.bites.length >= 22 && sw.show.length >= 19, `only ${sw.bites.length} foods, ${sw.show.length} displays checked`);
    C.ok(!p.errors.length, 'page errors (on): ' + [...new Set(p.errors)].slice(0, 4).join(' | '));
    // ---- the savoury food: every one bitten through to the last bite (its shape changes each time), a garden's pizza
    // boxes and crisp packets the new ones, and a box still wakes into a slice
    const v = await p.evaluate(async () => {
      const T = RS.THREE, I = RS.items, F = await import('/js/foods.js'), out = [];
      for (const t of ['baguette', 'burrito', 'nuggets', 'kebab', 'fries', 'chicken', 'pasty', 'hotdog', 'onionrings', 'pancakes', 'pretzel', 'waffle', 'taco', 'crisps']) {
        const it = I.spawn(t, new T.Vector3(0, -30, 0)); const seen = new Set(); let ok = it.obj.userData.nk === '~new';
        for (let k = it.def.bites; k > 0; k--) { it.setBites(k); F.flushCuts(); it.setBites(k); const g = it.shapes[0][0].geometry; ok = ok && !seen.has(g) && g.attributes.position.count > 100; seen.add(g); }
        out.push([t, ok]); I.remove(it); }
      return out;
    });
    for (const [t, ok] of v) C.ok(ok, `the new ${t} isn't the new model, or a bite didn't change its shape`);
    const g = await newPage(b, { width: 390, height: 844, mobile: true });
    await g.addInitScript(() => { try { sessionStorage.setItem('rs_newitems', '1'); } catch (e) { } });
    await startGame(g, { place: 'garden', mode: 'roam' });
    const w = await g.evaluate(() => { RS.renderer.setAnimationLoop(null); const C2 = RS.room.clutter, keys = Object.keys(C2.kinds), e = C2.entries.find(e => e.kind === 'pizza');
      const it = e && C2.wake(RS.items, e); return { box: keys.includes('npizza_0'), open: keys.includes('npizzaOpen_0'), bag: keys.includes('ncrisps_0'), old: keys.filter(k => /^(pbox|ptray|plid|crisp)/.test(k)), woke: it ? it.type : null }; });
    C.ok(w.box && w.open && w.bag && !w.old.length && w.woke === 'pizza', `the garden's pizza boxes and crisp packets: ${JSON.stringify(w)}`);
    C.ok(!g.errors.length, 'page errors (garden): ' + [...new Set(g.errors)].slice(0, 4).join(' | '));
    await g.context().close();
    // ---- the switch off: as before
    const q = await newPage(b, { width: 390, height: 844, mobile: true });
    await q.addInitScript(() => { try { sessionStorage.setItem('rs_newitems', '0'); } catch (e) { } });
    await startGame(q, { place: 'pub', mode: 'roam' });
    const s = await q.evaluate(async () => { RS.renderer.setAnimationLoop(null); RS.sim(0.3, 1 / 30); const NI = await import('/js/newitems.js'), CF = await import('/js/config.js');
      const it = RS.items.spawn('can', new RS.THREE.Vector3(0, -30, 0)); const nk = it.obj.userData.nk || '', nm = !!(it.obj.children[0] && it.obj.children[0].userData.newModel);
      return { on: NI.NEW_ON, nk, nm, lager: !!CF.FOODS.lager, crushed: !!CF.FOODS.crushed, loads: NI.stats.loads }; });
    C.ok(!s.on && !s.nk && !s.nm && !s.lager && !s.crushed && !s.loads, `with the switch off something changed: ${JSON.stringify(s)}`);
    C.ok(!q.errors.length, 'page errors (off): ' + [...new Set(q.errors)].slice(0, 4).join(' | '));
  } catch (e) { C.ok(false, e.message.slice(0, 300)); }
  // the title's food (the owner, 2026-12-24: "massive", and "it flickers the old version first"): with the models slow to
  // come there's never an old one to see, and it's its own size, not the game's 1.6 times
  if (!C.fails.length) { const p = await newPage(b, { width: 390, height: 844, mobile: true }); await p.addInitScript(() => sessionStorage.setItem('rs_newitems', '1'));
    await p.route('**/assets/items/**', async r => { await new Promise(f => setTimeout(f, 1200)); await r.fallback().catch(() => {}); });
    await p.goto('http://game.local/index.html', { waitUntil: 'domcontentloaded', timeout: 150000 }); await p.waitForFunction(() => window.ronnieHero && ronnieHero._debug && ronnieHero.trayScreen().length, null, { timeout: 150000, polling: 50 });
    const r = await p.evaluate(async () => { let top = ronnieHero._debug.head; while (top.parent) top = top.parent; const old = new Set(), big = new Set(), seen = new Set(), t0 = performance.now(); let n = 0;
      while (performance.now() - t0 < 40000 && !(seen.size && seen.size >= n)) { n = 0; top.traverse(o => { const c = o.children[0]; if (!o.userData.type || !o.userData.home) return; n++; if (!c || !o.visible || !c.visible) return; if (!o.userData.nk) old.add(o.userData.type); else seen.add(o.userData.type); if (c.scale.x !== 1) big.add(o.userData.type + ' x' + c.scale.x); }); await new Promise(f => setTimeout(f, 50)); }
      return { old: [...old], big: [...big], seen: seen.size, n }; });
    if (r.old.length) C.fail('the title showed the old model first: ' + r.old.join(', ')); if (r.big.length) C.fail('the title\'s food is too big: ' + r.big.join(', ')); if (!r.n || r.seen < r.n) C.fail('the title\'s new food never came: ' + r.seen + ' of ' + r.n); await p.close(); }
  await b.close(); return C.fails;
}
