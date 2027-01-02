// 5 NIGHTS's place (docs/modes/nights.md): nothing. What's seen is js/nights/view.js's own picture, put over the whole screen; this is only the floor a game has to have, out of the way in the dark
import * as THREE from 'three';
import { Kit, canvasTex } from './kit.js';
import { SAMPLERS } from '../sunlight.js';
export function buildDen(scene) {
  for (const k of ['wxSun', 'wxDyn']) { const t = SAMPLERS[k]; if (t && !t.version) t.needsUpdate = true; }      // (the sun's two shadow pictures are never drawn in here, and a browser won't draw with one that's got nothing in it: as levels/bowl.js)
  const k = new Kit(scene, { x0: -5, x1: 5, z0: -5, z1: 5, y1: 3 }); scene.background = new THREE.Color(0x000000);
  k.floor(-5, -5, 5, 5, canvasTex(8, 8, (g) => { g.fillStyle = '#111'; g.fillRect(0, 0, 8, 8); }), 0.002, 2); for (let i = 0; i < 8; i++) k.spawns.push(new THREE.Vector3(Math.cos(i) * 3, 0.1, Math.sin(i) * 3));
  return k.finish({ name: 'The Oysterfleet, after closing', sky: 0x202020, ground: 0x101010, hemiI: 0.2, sun: 0xffffff, sunI: 0, sunPos: [0, 5, 0], ambient: 0.1, start: { x: 0, z: 0, yaw: 0 }, board: { x: 0, y: 1.4, z: 4.8, ry: Math.PI }, startFood: [], spotCount: 8 });
}
