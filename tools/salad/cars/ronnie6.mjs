// THE INVISIBLE CAR (the owner, 2027-01-01: "An invisible car (because Ronnie doesn't have one yet)", with a photo of somebody sat in mid air behind a steering wheel): there isn't one. All of Ronnie, sat back in
// nothing, and the car's shadow on the road. 2027-01-02: "I need the better Ronnie model on invisible car and hands on wheel": he's the Ronnie who drives all his others now (js/salad/men.js, head to foot), both hands on it, and it
// turns with them. Where he's sat: tools/salad/seats.json, and the wheel's put where his hands are for that. The flame comes out of where its exhaust would be
import { start } from '../bodies.mjs'; import { su, metalpaint } from '../wheelkit.mjs'; import { STEERING } from '../fitout.mjs'; import { paint } from '../garage.mjs'; import { OWN } from '../reseat.mjs';
const { at, k } = OWN.ronnie6, WH = [at[0], at[1] + 0.3214 * k, at[2] + 0.4286 * k, 0.1607 * k, 0.42];      // (the wheel his hands are round: ronnie.man's own)
const wheel = () => { const p = STEERING.stock({ hub: su(paint('#d40d12', 0.8), 'paint'), boss: metalpaint('#c9ced6') }), I = []; for (let i = 0; i < p.i.length; i += 3) if (![0, 1, 2].some(k => p.v[p.i[i + k]].p[2] > 0.22)) I.push(p.i[i], p.i[i + 1], p.i[i + 2]); return { v: p.v, i: I }; };      // (no column to it: there's nothing for one to go into)
export default function () { const Q = start('ronnie6'), { C } = Q; Q.in({ id: 'ronnie_lo', y: at[1], z: at[2], wheel: false });      // (somebody to be taken out again: reseat.mjs)
  C.add(wheel(), WH[0], WH[1], WH[2], WH[4], 0, 0, WH[3], { part: 13 }); const now = WH.map(v => +v.toFixed(4));
  const b = [0.17, 0.005, -0.56]; C.flame(...b, 0.050, 0xff7a20); C.flame(-b[0], b[1], b[2], 0.050, 0xff7a20); Object.assign(C.info, { boost: [0, 0.02, -0.56], shade: [0.12, 0.28], str: now, bare: 1 });      // (bare: no neon under it, and its shadow's a car's: js/salad/kit.js, js/levels/bowlsky.js)
  return C; }
