// 5-A-SIDE: everybody's name over their head, and your legs left under yours. One shape, one small picture, one draw; nothing's made
// or written to the page as they run about. (js/fives/index.js moves them)
import * as THREE from 'three';
const W = 512, H = 256, CW = 256, CH = 48;
export function makeTags(scene) {
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const c = cv.getContext('2d'), tex = new THREE.CanvasTexture(cv); tex.generateMipmaps = false; tex.minFilter = THREE.LinearFilter;
  const pos = [], uv = [], k = [], ix = []; const quad = (i, w, h, u0, v0, u1, v1) => { const n = pos.length / 3; pos.push(-w, -h, 0, w, -h, 0, w, h, 0, -w, h, 0); uv.push(u0, v0, u1, v0, u1, v1, u0, v1); k.push(i, i, i, i); ix.push(n, n + 1, n + 2, n, n + 2, n + 3); };
  for (let i = 0; i < 10; i++) { const x = (i % 2) * CW, y = Math.floor(i / 2) * CH; quad(i, 0.62, 0.62 * CH / CW, x / W, 1 - (y + CH) / H, (x + CW) / W, 1 - y / H); }
  quad(10, 0.34, 0.036, 0, 0, 1, 1);
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setAttribute('k', new THREE.Float32BufferAttribute(k, 1)); geo.setIndex(ix);
  const at = Array.from({ length: 11 }, () => new THREE.Vector4()), mat = new THREE.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, uniforms: { t: { value: tex }, at: { value: at }, s: { value: 1 } },
    vertexShader: 'attribute float k; uniform vec4 at[11]; varying vec2 u; varying float n; void main() { u = uv; n = k; vec4 q = at[int(k + 0.5)], p = viewMatrix * vec4(q.xyz, 1.0); p.xy += position.xy * q.w * mix(1.0, -p.z / 11.0, 0.6); gl_Position = projectionMatrix * p; }',
    fragmentShader: 'uniform sampler2D t; uniform float s; varying vec2 u; varying float n; void main() { if (n > 9.5) { float in_ = step(0.03, u.x) * step(u.x, 0.97) * step(0.2, u.y) * step(u.y, 0.8); vec3 f = mix(vec3(1.0, 0.32, 0.22), vec3(0.55, 0.9, 0.35), smoothstep(0.15, 0.5, s)); gl_FragColor = vec4(mix(vec3(0.03, 0.04, 0.1), f, in_ * step(u.x, 0.03 + 0.94 * s)), 0.85); } else { gl_FragColor = texture2D(t, u); if (gl_FragColor.a < 0.02) discard; } }' });
  const mesh = new THREE.Mesh(geo, mat); mesh.frustumCulled = false; mesh.renderOrder = 30; mesh.name = 'fives-tags'; scene.add(mesh); let key = '';
  return { mesh,
    // names: ten strings; cols: each side's colour; me: which is you (gold)
    names(names, cols, me) { const n = names.join('|') + cols.join() + me; if (n === key) return; key = n; c.clearRect(0, 0, W, H); c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
      names.forEach((t, i) => { const x = (i % 2) * CW + CW / 2, y = Math.floor(i / 2) * CH + CH / 2; let z = 27; c.font = `900 ${z}px "Arial Black", Arial, sans-serif`; const w = c.measureText(t).width; if (w > CW - 24) { z *= (CW - 24) / w; c.font = `900 ${z}px "Arial Black", Arial, sans-serif`; } c.lineWidth = 8; c.strokeStyle = 'rgba(6,8,28,0.9)'; c.strokeText(t, x, y); c.fillStyle = i === me ? '#ffd45a' : cols[i < 5 ? 0 : 1]; c.fillText(t, x, y); }); tex.needsUpdate = true; },
    // m: the match, me: your slot, show: 0 hides them all; tall(slot): how high the top of a head is
    move(m, me, show, tall) { mesh.visible = !!show; if (!show) return; for (let i = 0; i < 10; i++) { const q = m.men[i], a = at[i]; a.set(q.x + (q.ox || 0), tall(i) + 0.3, q.z + (q.oz || 0), 1); if (i === me) { at[10].set(a.x, a.y - 0.17, a.z, 1); a.w = 1.12; mat.uniforms.s.value = q.stam; } } if (me < 0) at[10].w = 0; },
    dispose() { scene.remove(mesh); geo.dispose(); mat.dispose(); tex.dispose(); } };
}
