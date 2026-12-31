// KICK ABOUT: THE WARM-UP (docs/kickabout-opening.md). What all twelve are doing out there before the match, for js/fives/opening.js's cameras. It's a match of its own
// that's never played: the same people, in the same slots, told where to be and what to do, so js/fives/view.js draws them just as it does in play.
import { Match } from './sim.js';

// where they each are: a side each half [x, z, which way they're facing]
const SPOTS = [[0, 20, 3.14], [-5.6, 3.2, 2.4], [-2.2, 0.6, -0.8], [-3.4, -5, 0.5], [2.6, -3.6, -1.2], [4.6, -8.4, -1.8], [0, -20.8, 0], [-3.4, -11.5, 3.0], [1.4, -13, 3.3], [-0.4, -7.6, 1.2], [7.6, -5.5, -2.0], [-7.6, -2.2, 1.9]];
export class Warmup {
  constructor(F) { const i = F.info_; this.m = new Match({ seed: i.seed, sides: i.sides, opts: { ...i.opts } }); this.m.phase = 'warm'; this.m.set = null; this.m.ball.owner = -1; this.m.men.forEach((q, k) => { const s = SPOTS[k]; q.x = s[0]; q.z = s[1]; q.face = s[2]; q.vx = q.vz = 0; q.act = 'run'; q.t = 1; }); Object.assign(this.m.ball, { x: 0.8, y: 0.11, z: -8.4, vx: 0, vy: 0, vz: 0 }); }
  restart() {}
  step() {}
  stop() {}
  dispose() {}
}
