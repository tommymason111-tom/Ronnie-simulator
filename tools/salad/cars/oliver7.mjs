// WALKING (the owner, 2027-01-01: "one where it's called 'walking' and there's no car it's just him walking (using his model)"): Oliver, on foot. The game's own walk and run, off his own model (people.mjs),
// quicker the quicker he goes (js/salad/people.js). The boost's where you'd think
import { start } from '../bodies.mjs'; import { GROUND } from '../garage.mjs'; import { person } from '../person.mjs';
const drawn = (hi) => { const { C } = start('oliver7'), K = 0.53; person(C, 'oliver_walk', { k: K, y: GROUND, z: 0.08, head: 1.14, lo: !hi, show: ['walk', 0], gloss: 0.26, move: 'walk' });
  const b = [0, GROUND + 0.86 * K, 0.08 - 0.20 * K]; C.flame(...b, 0.050, 0xffb040); Object.assign(C.info, { boost: b, shade: [0.02, 0.03] }); return C; };
export default function () { const C = drawn(false); C.close = drawn(true); return C; }
