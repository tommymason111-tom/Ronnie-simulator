// EVERYONE'S EMOTES (js/emotekit/shared.js: MIDDLE FINGER, THE GRIDDY, BACKFLIP, SIX SEVEN) on two builds, Tommy (his own
// body) and Ronnie (a stand-in: another player's view of him), each played to its end, stopped, swapped and knocked down
// part way (tests/lib/emotekit.mjs): nothing left on him or in the scene, him back as he was; and while they play his
// lower foot stays on the floor (the dip and the landing too, each build's own leg lengths), only leaving it for the
// backflip's time in the air. EMOTES=backflip: only those; WHO=ronnie: only him.
import { kitTest } from './lib/emotekit.mjs';

const SPECS = {
  finger: { mid: 1.5, feet: [{ from: 0.3, to: 3.0, max: 0.02 }] },
  griddy: { mid: 2.2 },      // (it hops right off the floor: its feet are measured in tests/griddy.test.mjs)
  backflip: { mid: 0.9, feet: [{ from: 0.1, to: 0.64, max: 0.02, ball: true }, { from: 1.29, to: 2.4, max: 0.02, ball: true }] },
  sixseven: { mid: 2.0, feet: [{ from: 0.3, to: 3.6, max: 0.02 }] },
};
const tommy = kitTest('tommy', SPECS), ronnie = kitTest('ronnie', SPECS, { avatar: true });
const W = process.env.WHO; export default async () => [...(W && W !== 'tommy' ? [] : await tommy()), ...(W && W !== 'ronnie' ? [] : await ronnie())];
