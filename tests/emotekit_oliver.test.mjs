// OLIVER'S EMOTES (js/emotekit/oliver.js), each played to its end, stopped, swapped and knocked down part way (tests/lib/emotekit.mjs):
// nothing left on him or in the scene, him back as he was, and while they play: LIDL SECURITY's hi-vis and armband on him, the
// radio's mic in his left hand without drifting, its grille at his lips, the radio on his hip; GOING LIVE's phone in his right
// hand and UNBOXING's spatula in it (no drifting), the parcel in front of him once it's landed. EMOTES=security: only those.
import { kitTest } from './lib/emotekit.mjs';

export default kitTest('oliver', {
  security: { hand: [{ prop: 'spkmic', side: 'L', from: 2.0, to: 3.9 }], mouth: [{ prop: 'spkmic', at: [0, 0, 0.0122], from: 2.1, to: 3.7, max: 0.12 }],
    near: [{ prop: 'radio', part: 'pelvis', max: 0.35 }], worn: ['vest', 'band'] },
  honest: { mid: 2 },
  live: { mid: 2, hand: [{ prop: 'phone', side: 'R', from: 0.7, to: 3.4 }], near: [{ prop: 'phone', part: 'chest', max: 0.85 }] },
  unbox: { mid: 2.5, hand: [{ prop: 'spatula', side: 'R', from: 2.5, to: 4.0 }], near: [{ prop: 'box', part: 'pelvis', max: 1.25, from: 0.5 }] },
});
