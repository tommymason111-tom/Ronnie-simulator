// PEOPLE'S BODIES, MADE BEFORE THEY'RE WANTED (2026-12-22, the owner: "when you get into the game and click on play it freezes for almost 10
// seconds sometimes, but it should be instant"). Putting a downloaded model on a ragdoll is about half a second of work each on a phone (its
// bones, its hands, its shoulders, its levels of detail), and a game made everybody it starts with the moment you tapped PLAY. Now each
// one's made behind the loading screen, a slice at a time, stood nowhere: no scene, no physics. When a game wants that person the finished
// body is handed over and put in its world (Ragdoll.home), which takes no time at all.
//   ahead(url, def) -> resolves once there's a finished body of that model waiting (the same one asked for twice is made once)
//   some(urls, n) -> the same for whichever n of these are in first
//   take(url): it, or null (none made: whoever asked makes their own, as ever)
//   up(url): is there one? (yes too if one couldn't be made: nobody's kept waiting for it)
//   none(): they all go (the game's over, or its people are in)
// One at a time, in the order they're asked for. tests/bodies.test.mjs
import * as THREE from 'three';
import { Ragdoll, fetchModel, bringModel, modelIn } from './ragdoll.js';
import { anim2Wanted, torsoProfile } from './tommyanim.js';

// (somewhere for a body to be while it's nowhere: a world that takes no notice)
const NOWHERE = { world: { addBody() {}, removeBody() {}, addConstraint() {}, removeConstraint() {}, addEventListener() {}, removeEventListener() {} }, STEP: 1 / 90, alpha: 1, walls: null };
const WAITING = new Map(), MAKING = new Map(); let line = Promise.resolve(), age = 0;
export const bodyStats = { made: 0, taken: 0, missed: 0, ms: 0 };
const off = () => { try { return sessionStorage.getItem('rs_bodies') === '0'; } catch (e) { return false; } };
// (in play there's a frame drawn between one slice and the next; behind the loading screen, only a breath)
export const rest = () => new Promise((go) => { if (window.__gameOn && !document.hidden) { let d = false; const f = () => { if (!d) { d = true; go(); } }; requestAnimationFrame(() => setTimeout(f, 0)); setTimeout(f, 250); return; }
  const c = new MessageChannel(); c.port1.onmessage = () => { c.port1.close(); go(); }; c.port2.postMessage(0); });
const CANT = new Set();
export const up = (url) => WAITING.has(url) || CANT.has(url) || off();
export function take(url) { const r = WAITING.get(url); if (r) { WAITING.delete(url); bodyStats.taken++; } else bodyStats.missed++; return r || null; }
export function ahead(url, body, shoes) {
  if (off() || !url || WAITING.has(url)) return Promise.resolve(); if (MAKING.has(url)) return MAKING.get(url);
  const mine = age, p = fetchModel(url).then(() => (line = line.then(() => make(url, body, shoes, mine)))).catch((e) => { CANT.add(url); console.warn('body ahead', url, e); }).finally(() => { if (MAKING.get(url) === p) MAKING.delete(url); });
  MAKING.set(url, p); return p;
}
export function some(list, n) {
  n = Math.min(n, list.length); let k = 0, on = 0; if (!(n > 0)) return Promise.resolve();
  return new Promise((ok) => { const go = (x) => { if (on >= n) return; on++; ahead(...x).then(() => { if (++k >= n) ok(); }); };
    for (const x of list) if (up(x[0])) go(x); for (const x of list) if (!up(x[0])) (modelIn(x[0]) ? Promise.resolve() : bringModel(x[0])).then(() => go(x), () => go(x)); });
}
async function make(url, body, shoes, mine) {
  if (mine !== age || WAITING.has(url)) return; const t0 = performance.now(), rag = new Ragdoll(new THREE.Group(), NOWHERE, body || {}); rag.rest_ = rest;
  if (anim2Wanted(body)) rag.anim2 = true;
  try { await rag.loadModel(url); if (shoes) { await rest(); rag.wearShoes(shoes); } if (rag.anim2) { await rest(); torsoProfile(rag); } } catch (e) { CANT.add(url); letGo(rag); throw e; }
  rag.rest_ = null; bodyStats.made++; bodyStats.ms += performance.now() - t0;
  if (mine !== age) return letGo(rag); WAITING.set(url, rag);
}
function letGo(rag) { try { rag.dispose(); rag.group.traverse(o => { if (o.geometry) o.geometry.dispose(); }); const q = rag.qlod; if (q) for (const g of [q.base, q.sub, ...q.dec.values()]) if (g) g.dispose(); } catch (e) { console.warn('body let go', e); } }
// (the ones made and not taken yet: main.js dressRehearsal)
export const here = () => [...WAITING.values()];
export const waiting = () => WAITING.size + MAKING.size;
export function none() { age++; CANT.clear(); MAKING.clear(); for (const r of WAITING.values()) letGo(r); WAITING.clear(); }
