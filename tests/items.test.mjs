// THE NEW ITEM MODELS, BATCH 1 (js/newitems.js, js/labels.js, assets/items/, tools/items/build.mjs; behind the switch
// sessionStorage rs_newitems = '1', or developer mode's MULTIPLAYER page). On an upright phone (390x844) in the pub:
//   - every base model downloads and unpacks (its close-up parts and its lighter level; nothing failed);
//   - every item and variant they cover (the drinks, cans, bottles, mats, pints and three foods) gets its new model,
//     and every one has a hold (js/grips.js GRIPS);
//   - every label is drawn and isn't blank (its picture has detail, not one flat colour) on the shape it's used on;
//   - a new burger can be bitten (its shape changes, a bite is used up) and a new can drunk from your hand;
//   - the new items' GPU memory (their pictures, labels and shapes, all loaded at once) stays under BUDGET_MB;
//   - with the switch off, nothing changes: no new model, no new item types.
import { launch, newPage, startGame, checker } from './lib/game.mjs';

const BUDGET_MB = 64;      // (2026-12-21: 58MB, all loaded at once: the three foods' 1024 pictures 17MB (close up as you eat them), the drinks' 512s 14MB, 26 labels 26MB)

export default async function () {
  const C = checker('items'), b = await launch();
  try {
    const p = await newPage(b, { width: 390, height: 844, mobile: true });
    await p.addInitScript(() => { try { sessionStorage.setItem('rs_newitems', '1'); } catch (e) { } });
    await startGame(p, { place: 'pub', mode: 'roam' });
    const r = await p.evaluate(async () => {
      RS.renderer.setAnimationLoop(null); RS.sim(0.5, 1 / 30);
      const T = RS.THREE, I = RS.items, NI = await import('/js/newitems.js'), LB = await import('/js/labels.js'), G = await import('/js/grips.js');
      const step = (n) => { for (let i = 0; i < n; i++) RS.sim(1 / 30, 1 / 30); };
      const out = { on: NI.NEW_ON, loads: [], items: [], labels: [], mem: 0 };
      // every base model
      const names = new Set(); for (const t of Object.keys(NI.ITEMS)) for (const m of NI.modelsOf(t)) names.add(m);
      for (const n of names) { const m = await NI.load(n); out.loads.push([n, !!m, m ? m.hi.length : 0, m ? m.lod1.length : 0, Object.values(NI.ITEMS).some(x => x.food === n)]); }
      out.stats = { ...NI.stats };
      // every item and variant: its new model, a hold
      for (const [type, spec] of Object.entries(NI.ITEMS)) { if (type === 'sodacup') continue;
        for (let v = 0; v < (spec.n || 1) + (type === 'spirit' ? 1 : type === 'condiment' ? 1 : 0); v++) { if (!NI.specOf(type, v)) continue;
          const it = I.spawn(type, new T.Vector3(0, -30, 0), null, v); step(1);
          out.items.push([type, v, it.obj.userData.nk || '', !!G.GRIPS[type]]); I.remove(it); } }
      // every label on the shape it's used on: not blank
      const used = new Map(); for (const [type, spec] of Object.entries(NI.ITEMS)) if (spec.at) for (let v = 0; v < (spec.n || 6); v++) { const s = spec.at(v); if (s && s.label) used.set(s.label + '@' + s.model, [s.label, s.model]); }
      const cv = document.createElement('canvas'); cv.width = cv.height = 64; const g = cv.getContext('2d', { willReadFrequently: true });
      for (const [key, model] of used.values()) { const tex = LB.labelTexture(key, NI.ready(model)), im = tex.image; g.clearRect(0, 0, 64, 64); g.drawImage(im, 0, 0, 64, 64);
        const d = g.getImageData(0, 0, 64, 64).data; let n = 0, s = 0, s2 = 0, ink = 0; for (let i = 0; i < d.length; i += 4) { if (d[i + 3] < 20) continue; const l = d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11; n++; s += l; s2 += l * l; ink++; }
        const sd = n ? Math.sqrt(Math.max(0, s2 / n - (s / n) ** 2)) : 0; out.labels.push([key, model, im.width, im.height, +sd.toFixed(1), ink]); }
      out.labelCount = Object.keys(LB.LABELS).length; out.labelsUsed = used.size;
      // GPU memory of everything new, loaded at once: shapes (each attribute and index once), pictures and labels (RGBA + mips)
      const seenB = new Set(), seenT = new Set(); let bytes = 0;
      const geo = (gg) => { for (const a of [...Object.values(gg.attributes), gg.index]) if (a && !seenB.has(a)) { seenB.add(a); bytes += a.array.byteLength; } };
      const tex = (t) => { if (t && !seenT.has(t)) { seenT.add(t); const im = t.image; if (im && im.width) bytes += im.width * im.height * 4 * 1.33; } };
      for (const m of NI.allModels()) { for (const pt of [...m.hi, ...m.lod1]) geo(pt.geo); tex(m.map); }
      const before = bytes; for (const [key, model] of used.values()) tex(LB.labelTexture(key, NI.ready(model))); out.labelMem = +((bytes - before) / 1048576).toFixed(2);
      out.mem = +(bytes / 1048576).toFixed(2);
      // a new burger bitten, a new can drunk from your hand
      { const it = I.spawn('burger', new T.Vector3(0, -30, 0)); step(2); const g0 = it.shapes.map(s => s[0].geometry), left = it.bitesLeft; RS.bite(it); step(40);
        out.bite = { nk: it.obj.userData.nk, used: left - it.bitesLeft, changed: it.shapes.some((s, k) => s[0].geometry !== g0[k]) }; I.remove(it); }
      { const P = RS.player, it = I.spawn('can', P.head.clone().add(new T.Vector3(0, -0.3, -0.3)), null, 4); P.flatGrab(it); step(10); const held = P.flatHolder.held === it; P.flatEat(); step(90);
        out.drink = { held, nk: it.obj.userData.nk, chug: +(it.chug || 0).toFixed(2), gone: !!it.dead || it.bitesLeft < 1 }; if (P.flatHolder.held) P.flatDrop(); if (!it.dead) I.remove(it); }
      return out;
    });
    console.log(`  ${r.loads.length} models (${(r.stats.bytes / 1048576).toFixed(2)} MB downloaded, ${r.stats.failed} failed), ${r.items.length} items/variants, ${r.labelsUsed} labels, ${r.mem} MB GPU (labels ${r.labelMem}; budget ${BUDGET_MB})`);
    C.ok(r.on, 'the switch (sessionStorage rs_newitems) did not turn the new models on');
    for (const [n, ok, hi, lo, food] of r.loads) C.ok(ok && hi > 0 && (food || lo > 0), `model ${n}: loaded ${ok}, ${hi} close-up parts, ${lo} lighter-level parts`);      // (a food's far shape: foods.js farSteps)
    C.ok(r.stats.failed === 0, `${r.stats.failed} model downloads failed`);
    for (const [t, v, nk, grip] of r.items) { C.ok(nk === '~new', `${t} ${v}: still the old model`); C.ok(grip, `${t} ${v}: no hold (js/grips.js GRIPS)`); }
    C.ok(r.items.length >= 28, `only ${r.items.length} items/variants checked`);
    for (const [key, model, w, h, sd, ink] of r.labels) C.ok(w >= 64 && h >= 64 && sd > 12 && ink > 200, `label ${key} on ${model}: ${w}x${h}, detail ${sd}, ${ink} drawn pixels (blank?)`);
    C.ok(r.labelsUsed >= 26, `only ${r.labelsUsed} labels on shapes used (11 cans with the crushed ones, 6 bottles, 5 mats, 4 pints)`);
    C.ok(r.mem > 0 && r.mem < BUDGET_MB, `the new items take ${r.mem} MB of GPU memory (budget ${BUDGET_MB})`);
    C.ok(r.bite.nk === '~new' && r.bite.used >= 1 && r.bite.changed, `the new burger wasn't bitten: ${JSON.stringify(r.bite)}`);
    C.ok(r.drink.held && r.drink.nk === '~new' && (r.drink.chug > 0 || r.drink.gone), `the new can wasn't drunk from the hand: ${JSON.stringify(r.drink)}`);
    C.ok(!p.errors.length, 'page errors (on): ' + [...new Set(p.errors)].slice(0, 4).join(' | '));
    // ---- the switch off: as before
    const q = await newPage(b, { width: 390, height: 844, mobile: true });
    await q.addInitScript(() => { try { sessionStorage.removeItem('rs_newitems'); } catch (e) { } });
    await startGame(q, { place: 'pub', mode: 'roam' });
    const s = await q.evaluate(async () => { RS.renderer.setAnimationLoop(null); RS.sim(0.3, 1 / 30); const NI = await import('/js/newitems.js'), CF = await import('/js/config.js');
      const it = RS.items.spawn('can', new RS.THREE.Vector3(0, -30, 0)); const nk = it.obj.userData.nk || '', nm = !!(it.obj.children[0] && it.obj.children[0].userData.newModel);
      return { on: NI.NEW_ON, nk, nm, lager: !!CF.FOODS.lager, crushed: !!CF.FOODS.crushed, loads: NI.stats.loads }; });
    C.ok(!s.on && !s.nk && !s.nm && !s.lager && !s.crushed && !s.loads, `with the switch off something changed: ${JSON.stringify(s)}`);
    C.ok(!q.errors.length, 'page errors (off): ' + [...new Set(q.errors)].slice(0, 4).join(' | '));
  } catch (e) { C.ok(false, e.message.slice(0, 300)); }
  await b.close(); return C.fails;
}
