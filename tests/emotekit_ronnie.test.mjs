// RONNIE'S EMOTES (js/emotekit/ronnie.js), each played to its end, stopped, swapped and knocked down part way (tests/lib/emotekit.mjs):
// nothing left on him or in the scene, him back as he was (his belly's wobble too), nothing built on the spot; and while they play:
// MANGO LOCO's can in his right hand without drifting, its rim at his lips while he necks it; FRIDGE RAID's drumstick, cake and
// milk in the hand nearer the fridge without drifting (it goes on whichever side there's room: both are played), the cheese and the milk's spout at his lips, the fridge beside him; STUTTERING ATTACK's feet on the floor.
// EMOTES=drum: only those.
import { kitTest } from './lib/emotekit.mjs';

export default kitTest('ronnie', {
  drum: { mid: 2 },
  loco: { mid: 1.8, hand: [{ prop: 'mango', side: 'R', from: 0.4, to: 3.3 }], mouth: [{ prop: 'mango', at: [0, 0.091, 0.022], from: 1.5, to: 2.4, max: 0.06 }] },
  fridge: { mid: 2.9, hand: [{ prop: 'drumstick', side: 'near', from: 1.6, to: 2.1 }, { prop: 'cake', side: 'near', from: 2.6, to: 3.15 }, { prop: 'milk', side: 'near', from: 4.25, to: 4.8 }],
    mouth: [{ prop: 'cheese', at: [0, 0, -0.06], from: 3.68, to: 3.8, max: 0.08 }, { prop: 'milk', at: [0, 0.214, 0], from: 4.5, to: 4.66, max: 0.06 }], near: [{ prop: 'fridge', part: 'pelvis', max: 1.45 }] },
  fridge_left: { as: 'fridge', wall: 'R', mid: 2.9, hand: [{ prop: 'drumstick', side: 'near', from: 1.6, to: 2.1 }, { prop: 'cake', side: 'near', from: 2.6, to: 3.15 }, { prop: 'milk', side: 'near', from: 4.25, to: 4.8 }],
    mouth: [{ prop: 'cheese', at: [0, 0, -0.06], from: 3.68, to: 3.8, max: 0.08 }, { prop: 'milk', at: [0, 0.214, 0], from: 4.5, to: 4.66, max: 0.06 }], near: [{ prop: 'fridge', part: 'pelvis', max: 1.45 }] },
  stutter: { mid: 6.4, feet: [{ from: 0.4, to: 9.2, max: 0.03 }] },
}, { avatar: true });
