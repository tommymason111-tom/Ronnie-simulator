// WHAT DYLAN GETS UP TO IN HIS WORKSHOP (js/dingers/dylan.js does them): just their names, for whoever asks him for one (js/garage3d.js dylan(act), js/dingers/lines.js). No three.js in here.
//   IDLE     hanging about: he takes these himself, a different one each time, with quiet standing between
//   PEOPLE   somebody's come in, or is off. himself: it's Dylan who's come in
//   PICKS    a tab of the menu picked
//   ANSWERS  something said yes to, loved, tutted at, locked, thought about, or the horn tried
//   CARS     the car. wavein: it's driving in as the shutter goes up, and he waves it in (look: the car, moving). His palm's up for STOP at STOP_AT seconds after act('wavein'), exactly: the car's
//            stopped by that. hello, helloBig or himself can be asked for straight after, or at any moment of it. swap: another car's turned up where the first one was
export const STOP_AT = 2.1;
export const IDLE = ['rag', 'tea', 'guitar', 'liam', 'clipboard', 'knee', 'bubble', 'lean'];
export const PEOPLE = ['hello', 'helloBig', 'himself', 'bye'];
export const PICKS = ['builds', 'spray', 'body', 'engine', 'wheel', 'inside'];
export const ANSWERS = ['yes', 'love', 'tut', 'locked', 'think', 'horn'];
export const CARS = ['wavein', 'swap'];
export const ACTS = [...IDLE, ...PEOPLE, ...PICKS, ...ANSWERS, ...CARS];
