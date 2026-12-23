// What everybody can hold, for tools/hands/prep.mjs and tests/bodyprep.test.mjs: run in the page. Every hold of js/grips.js on its thing, under the name
// and at the size the game holds it: [side, key, type (or its hold), scale, thing]. A thing the game makes some other way isn't used from the file, only fitted as it was.
export const holdList = async (height, under, only) => {
  const G = await import('./js/grips.js'), F = await import('./js/foods.js'), C = await import('./js/config.js'), SQ = await import('./js/squad.js'), PL = await import('./js/punterlife.js'), BB = await import('./js/bbqmode.js'), IT = await import('./js/weapons/items.js'), RP = await import('./js/runpub.js');
  const out = [], add = (side, key, type, make, k = 1) => { if ((only && !only.includes(key)) || !G.gripOf(type)) return; const obj = make(); obj.scale.setScalar(k); out.push([side, key, type, Math.round(k * 20) / 20 || 1, obj]); };
  for (const type in G.GRIPS) if (C.FOODS[type]) for (const side of ['pint', 'mug'].includes(type) ? ['lArmR', 'lArmL'] : ['lArmR']) add(side, type, type, () => new F.Item(type).obj);
  for (const type of ['phone', 'rod', 'jug']) for (const side of type === 'jug' ? ['lArmR', 'lArmL'] : ['lArmR']) add(side, type, type, () => SQ.makeProp(type, height / 1.68));
  for (const type of ['bottle2l', 'bowl', 'mic']) add('lArmR', type, type, () => SQ.attackProp(type)); add('lArmR', 'vocalmic', 'vocalmic', () => SQ.attackProp('mic')); add('lArmL', 'tamb', 'tamb', () => SQ.attackProp('tamb'));
  for (const key of ['phoneb#punter', 'phoneb#dn']) for (const side of ['lArmR', 'lArmL']) add(side, key, 'phoneb', () => PL.handProp('phone')); for (const side of ['lArmR', 'lArmL']) add(side, 'note', 'note', () => PL.handProp('note'));
  add('lArmR', 'spatula', 'spatula', BB.spatula); add('lArmR', 'plate#burger', 'plate', BB.healthyBurger, 1.15); add('lArmR', 'plate#hotdog', 'plate', BB.healthyHotdog, 1.15); add('lArmR', 'plate#waiter', 'plate', RP.waiterPlate); for (const k of [0.7, 0.85, 1]) add('lArmL', 'bomb', 'bomb', () => IT.itemMesh('bomb', 0), k);
  if (only) return out;
  // (and yours, from your own eyes: every gun, and THE BOMB as you plant it: js/sndguns.js)
  const SG = await import('./js/sndguns.js'), GA = await import('./js/gunsahead.js'), K = await import('./js/sndkit.js'), fp = (S, g) => g && out.push(['lArm' + S, 'fp|' + g.key, g.spec, 1, g.surf()]);
  for (const { id } of K.GUNS) { await GA.gunReady(id); const q = SG.fpGrips(id, under); fp('R', q.R); fp('L', q.L); } fp('L', SG.bombGrip());
  return out;
};
export const fitHolds = async (rag, list) => {      // -> js/holdfits.js keepHolds' list
  const G = await import('./js/grips.js'), T = await import('three'), out = [];
  for (const [side, key, type, s, obj] of list) { const D = rag.digits && rag.digits[side], spec = typeof type === 'string' ? G.gripOf(type) : type; if (!D) continue; const S = G.surfaceOf(key, obj, spec.abs ? new T.Vector3(...spec.abs) : null); if (!S) continue;
    const b = G.fitGrip(D, S, spec, s); if (b && b.T.elements.every(Number.isFinite)) out.push({ side, key, s, spec, parts: G.partsOf(obj), b, box: S.box }); }
  return out;
};
