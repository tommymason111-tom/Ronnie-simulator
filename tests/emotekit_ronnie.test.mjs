// RONNIE'S EMOTES (js/emotekit/ronnie.js), each played to its end, stopped, swapped and knocked down part way (tests/lib/emotekit.mjs):
// nothing left on him or in the scene, him back as he was (his belly's wobble too), nothing built on the spot; and while they play:
// MANGO LOCO's can in his right hand without drifting, its rim at his lips while he necks it; FRIDGE RAID's drumstick, cake and
// milk in his right hand without drifting, the milk's spout at his lips, the fridge beside him; FOOD COMA's pillow under his head.
// EMOTES=drum: only those.
import { kitTest } from './lib/emotekit.mjs';

export default kitTest('ronnie', {
  drum: { mid: 2 },
  loco: { mid: 1.8, hand: [{ prop: 'mango', side: 'R', from: 0.4, to: 3.3 }], mouth: [{ prop: 'mango', at: [0, 0.091, 0.022], from: 1.5, to: 2.4, max: 0.06 }] },
  fridge: { mid: 2.5, hand: [{ prop: 'drumstick', side: 'R', from: 1.2, to: 1.7 }, { prop: 'cake', side: 'R', from: 2.2, to: 2.75 }, { prop: 'milk', side: 'R', from: 3.85, to: 4.4 }],
    mouth: [{ prop: 'milk', at: [0, 0.214, 0], from: 4.1, to: 4.3, max: 0.06 }], near: [{ prop: 'fridge', part: 'pelvis', max: 1.3 }] },
  nap: { mid: 3.5, near: [{ prop: 'pillow', part: 'head', max: 0.35, from: 2.9, to: 4.8 }] },
}, { avatar: true });
