// EVERYONE'S EMOTES (js/emotekit/shared.js: MIDDLE FINGER, THE GRIDDY, BACKFLIP, SIX SEVEN) on two builds, Tommy (his own
// body) and Ronnie (a stand-in: another player's view of him), each played to its end, stopped, swapped and knocked down
// part way (tests/lib/emotekit.mjs): nothing left on him or in the scene, him back as he was; and while they play his
// lower foot stays on the floor (bent knees, the squat into the dip and the landing, each build's own leg lengths; the
// griddy's little hops off it), only leaving it for the backflip's time in the air. EMOTES=backflip: only those.
import { kitTest } from './lib/emotekit.mjs';

const SPECS = {
  finger: { mid: 1.5, feet: [{ from: 0.3, to: 3.0, max: 0.02 }] },
  griddy: { mid: 2.2, feet: [{ from: 0.3, to: 6.1, max: 0.035 }] },
  backflip: { mid: 0.9, feet: [{ from: 0.3, to: 0.54, max: 0.02 }, { from: 1.22, to: 2.2, max: 0.02 }] },
  sixseven: { mid: 2.0, feet: [{ from: 0.3, to: 3.6, max: 0.02 }] },
};
// (Tommy's griddy is the dance made again, js/emotekit/griddy.js: it hops right off the floor, and its feet are
// measured in tests/griddy.test.mjs; everyone else's, Ronnie's here, is the old one and keeps its feet down)
const tommy = kitTest('tommy', { ...SPECS, griddy: { mid: 2.2 } }), ronnie = kitTest('ronnie', SPECS, { avatar: true });
export default async () => [...await tommy(), ...await ronnie()];
