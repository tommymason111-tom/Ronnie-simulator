// DYLAN'S EMOTES (js/emotekit/dylan.js) on a phone held upright: each played to its end, cancelled, swapped and knocked
// down part way, and nothing of it left on him after (tests/lib/emotekit.mjs). DON'T LOOK BACK: the wireless mic in his
// right fist (no drift), its grille 5.5-9 cm off his lips all through the song, his shades on his face, the parka on him.
import { kitTest } from './lib/emotekit.mjs';
export default kitTest('dylan', {
  airguitar: { mid: 3, hand: [{ prop: 'mic', side: 'R', from: 1.0, to: 12.2 }], mouth: [{ prop: 'mic', at: [0, 0, 0], from: 0.6, to: 12.3, max: 0.09, min: 0.055 }],
    near: [{ prop: 'shades', part: 'head', max: 0.16 }], worn: ['parka'] },
});
