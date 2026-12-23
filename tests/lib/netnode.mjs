// js/net.js, and the playback of other players' poses (js/main.js smoothPose), run in Node with no browser: the game's
// own code, not a copy. three comes from tests/node_modules; what net.js touches of a page is stood in for.
//   Net, pushPose         js/net.js
//   player(simClock)      -> { p, smooth(pose) }: someone else's body as main.js plays it back, on the clock you give it
import fs from 'fs';
import path from 'path';
import { registerHooks } from 'module';
import { pathToFileURL } from 'url';
import * as THREE from 'three';
import { ROOT } from './game.mjs';
const NM = path.join(ROOT, 'tests/node_modules');
registerHooks({ resolve(s, c, next) { if (s === 'three') return { url: pathToFileURL(path.join(NM, 'three/build/three.module.js')).href, shortCircuit: true }; if (s.startsWith('three/addons/')) return { url: pathToFileURL(path.join(NM, 'three/examples/jsm', s.slice(13))).href, shortCircuit: true };
    return next(s, c); },
  load(u, c, next) { return u.startsWith(pathToFileURL(path.join(ROOT, 'js')).href) ? { format: 'module', source: fs.readFileSync(new URL(u.split('?')[0]), 'utf8'), shortCircuit: true } : next(u, c); } });
const store = () => { const m = new Map(); return { getItem: (k) => m.has(k) ? m.get(k) : null, setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) }; };
globalThis.window ||= globalThis; globalThis.localStorage ||= store(); globalThis.sessionStorage ||= store();
globalThis.document ||= { hidden: false, addEventListener() {}, createElement: () => ({ style: {}, getContext: () => null }) };
export const { Net, pushPose } = await import(pathToFileURL(path.join(ROOT, 'js/net.js')).href);

const src = fs.readFileSync(path.join(ROOT, 'js/main.js'), 'utf8'), cut = (a, b) => { const i = src.indexOf(a), j = src.indexOf(b, i); if (i < 0 || j < 0) throw new Error('main.js: no ' + a); return src.slice(i, j); };
const make = new Function('THREE', 'performance', cut('const _Y = new THREE.Vector3(0, 1, 0), _tagTop', '// the squad\'s faces for the name tags') + ' return ({ ' + cut('  smoothPose(pose) {', '  // Imposter: a body (flat out') + ' });');
export function player(clock) { const o = make(THREE, { now: clock }); o.p = {}; return { p: o.p, body: o, smooth: () => o.smoothPose(o.p.pose) }; }
