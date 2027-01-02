// A SHAPE LAID IN LAYERS KEEPS ITS ORDER (js/levels/walls.js cutBlocks): the Astro's land writes no depth, so whatever's listed last is on top. Put in order block by block like
// everything else, its grass came out over every path, the car park and the skatepark. No browser.
import { registerHooks } from 'node:module'; import { checker } from './lib/game.mjs';
export default async function () {
  const lib = new URL('./node_modules/three/build/three.module.js', import.meta.url).href, H = registerHooks({ resolve: (s, c, next) => (s === 'three' ? { url: lib, shortCircuit: true } : next(s, c)) });
  const THREE = await import(lib), C = checker('laid'), { cutBlocks } = await import('../js/levels/walls.js');
  const make = (o) => { const n = 800, P = new Float32Array(n * 9), I = new Uint16Array(n * 3); for (let i = 0; i < n; i++) { const x = (i * 37) % 60, z = (i * 53) % 60; P.set([x, 0, z, x + 1, 0, z, x, 0, z + 1], i * 9); I.set([i * 3, i * 3 + 1, i * 3 + 2], i * 3); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setIndex(new THREE.BufferAttribute(I, 1)); return new THREE.Mesh(g, new THREE.MeshBasicMaterial(o)); };
  const moved = (m) => m.geometry.index.array.reduce((a, v, i) => a + (v !== i), 0), laid = make({ depthWrite: false }), solid = make({}); await cutBlocks([laid, solid]);
  C.ok(moved(laid) === 0, `the land's order changed: ${moved(laid)} corners`); C.ok(moved(solid) > 0, 'a solid shape is not put in blocks any more'); H.deregister(); return C.fails;
}
