// TOMMY'S EMOTES (js/emotekit/tommy.js), each played to its end, stopped, swapped and knocked down part way (tests/lib/emotekit.mjs):
// nothing left on him or in the scene, him back as he was, and while they play: MY BALL's ball in his right hand without
// drifting (before the throws, and between them); ONE DAY OLDER's badge on his chest; JUST TRYING TO HELP's halo over his
// head (till it shorts out); EAT YOUR GREENS's fork in his right hand without drifting, the floret at his lips when he eats
// it himself. EMOTES=ball: only those.
import { kitTest } from './lib/emotekit.mjs';

export default kitTest('tommy', {
  ball: { mid: 2.8, hand: [{ prop: 'tball', side: 'R', from: 1.9, to: 2.3 }, { prop: 'tball', side: 'R', from: 3.3, to: 3.5 }] },
  older: { mid: 2.2, near: [{ prop: 'badge', part: 'chest', max: 0.2 }] },
  help: { mid: 1.8, near: [{ prop: 'halo', part: 'head', max: 0.35, to: 2.4 }] },
  broccoli: { mid: 2.0, hand: [{ prop: 'fork', side: 'R', from: 0.4, to: 4.3 }], mouth: [{ prop: 'fork', at: [0, 0.04, 0.075], from: 3.78, to: 3.86, max: 0.07 }] },
});
