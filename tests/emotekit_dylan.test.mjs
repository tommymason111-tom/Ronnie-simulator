// DYLAN'S EMOTES (js/emotekit/dylan.js) on a phone held upright: each played to its end, cancelled, swapped and knocked
// down part way, and nothing of it left on him after (tests/lib/emotekit.mjs: his leg shown again, his paint washed off).
// DON'T LOOK BACK: the wireless mic in his right fist (no drift), its grille 5.5-9 cm off his lips all through the song, his
// shades on his face, the parka on him. BLOWING BUBBLES: the wand and the tub fast in his hands, the ring 4-11 cm off his
// lips as he blows, his scarf on. OOMPA LOOMPA: his dungarees on. ACL EXPLOSION: the stump on his knee.
import { kitTest } from './lib/emotekit.mjs';
export default kitTest('dylan', {
  airguitar: { mid: 3, hand: [{ prop: 'mic', side: 'R', from: 1.0, to: 12.2 }], mouth: [{ prop: 'mic', at: [0, 0, 0], from: 0.6, to: 12.3, max: 0.09, min: 0.055 }],
    near: [{ prop: 'shades', part: 'head', max: 0.16 }], worn: ['parka'] },
  bubbles: { mid: 2, hand: [{ prop: 'wand', side: 'R', from: 0.4, to: 5.2 }, { prop: 'tub', side: 'L', from: 0.4, to: 5.2 }],
    mouth: [{ prop: 'wand', at: [0, 0, 0.146], from: 1.45, to: 2.8, max: 0.11, min: 0.04 }], worn: ['scarf'] },
  oompa: { mid: 2, worn: ['dungarees'] },
  acl: { mid: 1.6, near: [{ prop: 'stump', part: 'uLegR', max: 0.32 }] },
});
