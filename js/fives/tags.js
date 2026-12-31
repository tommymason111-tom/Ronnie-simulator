// KICK ABOUT: everybody's name over their head, and your legs left under yours; what they're shouting, where their name was. One shape, one small picture, one draw; nothing's made
// or written to the page as they run about. (js/fives/index.js moves them)
import * as THREE from 'three';
import { WORDS } from './shout.js';
import { SIDE, MEN } from './data.js';
const W = 512, H = 384, CW = 256, CH = 48;
export function makeTags(scene) {
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const c = cv.getContext('2d'), tex = new THREE.CanvasTexture(cv); tex.generateMipmaps = false; tex.minFilter = THREE.LinearFilter;
  const pos = [], uv = [], k = [], ix = []; const quad = (i, w, h, u0, v0, u1, v1) => { const n = pos.length / 3; pos.push(-w, -h, 0, w, -h, 0, w, h, 0, -w, h, 0); uv.push(u0, v0, u1, v0, u1, v1, u0, v1); k.push(i, i, i, i); ix.push(n, n + 1, n + 2, n, n + 2, n + 3); };
  for (let i = 0; i < MEN; i++) { const x = (i % 2) * CW, y = Math.floor(i / 2) * CH; quad(i, 0.62, 0.62 * CH / CW, x / W, 1 - (y + CH) / H, (x + CW) / W, 1 - y / H); }
  quad(MEN, 0.34, 0.036, 0, 0, 1, 1);
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setAttribute('k', new THREE.Float32BufferAttribute(k, 1)); geo.setIndex(ix);
  const at = Array.from({ length: MEN + 1 }, () => new THREE.Vector4()), to = Array.from({ length: MEN + 1 }, () => new THREE.Vector2()), mat = new THREE.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, uniforms: { t: { value: tex }, at: { value: at }, to: { value: to }, s: { value: 1 } },
    vertexShader: `attribute float k; uniform vec4 at[${MEN + 1}]; uniform vec2 to[${MEN + 1}]; varying vec2 u; varying float n; void main() { u = uv + to[int(k + 0.5)]; n = k; vec4 q = at[int(k + 0.5)], p = viewMatrix * vec4(q.xyz, 1.0); p.xy += position.xy * q.w * mix(1.0, -p.z / 11.0, 0.6); gl_Position = projectionMatrix * p; }`,
    fragmentShader: `uniform sampler2D t; uniform float s; varying vec2 u; varying float n; void main() { if (n > ${MEN - 0.5}) { float in_ = step(0.03, u.x) * step(u.x, 0.97) * step(0.2, u.y) * step(u.y, 0.8); vec3 f = mix(vec3(1.0, 0.32, 0.22), vec3(0.55, 0.9, 0.35), smoothstep(0.15, 0.5, s)); gl_FragColor = vec4(mix(vec3(0.03, 0.04, 0.1), f, in_ * step(u.x, 0.03 + 0.94 * s)), 0.85); } else { gl_FragColor = texture2D(t, u); if (gl_FragColor.a < 0.02) discard; } }` });
  const mesh = new THREE.Mesh(geo, mat); mesh.frustumCulled = false; mesh.renderOrder = 30; mesh.name = 'fives-tags'; scene.add(mesh); let key = '';
  const R = Array.from({ length: MEN }, (_, i) => ({ i, on: false, was: false, x: 0, y: 0, z: 0, d: 0, o: 0, cx: 0, cy: 0, hw: 0, hh: 0, lo: 0, up: 0, w: 0 })), L = R.slice(), wide = new Array(MEN + WORDS.length).fill(1), before = (a, b) => a.o < b.o; let who = -1, what = 0;
  return { mesh,
    // names: ten strings; cols: each side's colour; me: which is you (gold)
    names(names, cols, me) { const n = names.join('|') + cols.join() + me; if (n === key) return; key = n; c.clearRect(0, 0, W, H); c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
      names.concat(WORDS).forEach((t, i) => { const x = (i % 2) * CW + CW / 2, y = Math.floor(i / 2) * CH + CH / 2; let z = 27; c.font = `900 ${z}px "Arial Black", Arial, sans-serif`; const w = c.measureText(t).width; wide[i] = Math.min(1, (Math.min(w, CW - 24) + 10) / CW); if (w > CW - 24) { z *= (CW - 24) / w; c.font = `900 ${z}px "Arial Black", Arial, sans-serif`; } c.lineWidth = 8; c.strokeStyle = 'rgba(6,8,28,0.9)'; c.strokeText(t, x, y); c.fillStyle = i >= MEN ? '#ffffff' : i === me ? '#ffd45a' : cols[i < SIDE ? 0 : 1]; c.fillText(t, x, y); }); tex.needsUpdate = true; },
    // m: the match, me: your slot, show: 0 hides them all; tall(slot): how high the top of a head is; cam: what it's seen through; only: just this
    // one's name, nobody's legs (a goal's scorer); top: how far down the screen the score (and any words up) come, 0..1. No two names touch: yours
    // first, then the nearest; one that would land on another goes up over it, or away if that's too far. None goes over the score,
    // or under what's in `keep` (a room's buttons, the faces of who's talking and what they've typed: js/fives/hud.js corner)
    move(m, me, show, tall, cam, dt = 0.016, only = -1, top = 0, keep = null) { mesh.visible = !!show; if (!show) { for (const r of R) r.on = false; return; } cam.updateMatrixWorld(); const V = cam.matrixWorldInverse.elements, P0 = cam.projectionMatrix.elements[0], P5 = cam.projectionMatrix.elements[5], up = V[5], k = Math.min(1, dt * 12), roof = 1 - top * 2;
      for (let i = 0; i < MEN; i++) { const q = m.men[i], r = R[i], x = r.x = q.x + (q.ox || 0), y = r.y = tall(i) + 0.3, z = r.z = q.z + (q.oz || 0), d = r.d = -(V[2] * x + V[6] * y + V[10] * z + V[14]), s = (i === me && only < 0 ? 1.12 : i === who ? 1.35 : 1) * (1 + (d / 11 - 1) * 0.6); r.i = i; r.on = d > 0.5 && !(only >= 0 && i !== only); if (!r.on) continue; r.cx = (V[0] * x + V[4] * y + V[8] * z + V[12]) * P0 / d; r.cy = (V[1] * x + V[5] * y + V[9] * z + V[13]) * P5 / d; r.o = i === me ? -1 : i === who ? 0 : d; r.hw = 0.62 * wide[i === who ? MEN + what : i] * s * P0 / d; r.hh = 0.62 * CH / CW * 0.72 * s * P5 / d; r.lo = i === me && only < 0 ? 0.21 * up * P5 / d : r.hh; r.up = 0; if (Math.abs(r.cx) - r.hw > 1 || Math.abs(r.cy) > 1.1) r.on = false; }
      for (let a = 1; a < MEN; a++) { const r = L[a]; let b = a - 1; while (b >= 0 && before(r, L[b])) { L[b + 1] = L[b]; b--; } L[b + 1] = r; }
      for (let a = 0; a < MEN; a++) { const r = L[a]; if (!r.on) continue; for (let go = 0; go < 4; go++) { let hit = null; for (let b = 0; b < a && !hit; b++) { const o = L[b]; if (o.on && Math.abs(r.cx - o.cx) < r.hw + o.hw && r.cy + r.up - r.lo < o.cy + o.up + o.hh && r.cy + r.up + r.hh > o.cy + o.up - o.lo) hit = o; } if (!hit) break; if (go === 3) r.on = false; else r.up = hit.cy + hit.up + hit.hh - r.cy + r.lo + 0.002; } if (r.up > r.hh * 4.5 || r.cy + r.up + r.hh > roof) r.on = false; if (keep && r.on) for (let b = 0; b < keep.length; b++) { const q = keep[b]; if (q.on && r.cx + r.hw > q.l && r.cx - r.hw < q.r && r.cy + r.up + r.hh > q.b && r.cy + r.up - r.lo < q.t) { r.on = false; break; } } }
      for (let i = 0; i < MEN; i++) { const r = R[i], w = r.on ? r.up * r.d / (P5 * up) : r.w; r.w = r.on && !r.was ? w : r.w + (w - r.w) * k; r.was = r.on; at[i].set(r.x, r.y + r.w, r.z, r.on ? (i === me && only < 0 ? 1.12 : i === who ? 1.35 : 1) : 0); }
      const b = at[MEN]; if (me >= 0 && only < 0 && R[me].on) { b.set(R[me].x, R[me].y - 0.17, R[me].z, 1); mat.uniforms.s.value = m.men[me].stam; } else b.w = 0; },
    // somebody's shouting: which of the words (js/fives/shout.js), in place of their name, till say(-1)
    say(slot, w = 0) { if (who >= 0) to[who].set(0, 0); who = slot; what = w; if (slot >= 0) to[slot].set(((MEN + w) % 2 - slot % 2) * CW / W, -(Math.floor((MEN + w) / 2) - Math.floor(slot / 2)) * CH / H); },
    get saying() { return who < 0 ? '' : WORDS[what]; },
    // (where each one is on the screen, -1..1: tests/fivesui.test.mjs)
    get boxes() { return R; },
    dispose() { scene.remove(mesh); geo.dispose(); mat.dispose(); tex.dispose(); } };
}
