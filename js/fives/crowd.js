// 5-A-SIDE: THE CROWD. Whoever isn't playing, behind the fence: their own bodies at their lightest, in seven poses made beforehand
// (assets/fives/<id>.fan, tools/fives/crowd.mjs), and the chip goes from one to the next. The lot of them is one draw: no bones, no skin worked
// out, nothing made in play; a few numbers each a frame say where they are and which two poses they're between.
//   const c = new Crowd(ids, spots, floor);   await c.load(step);   c.update(dt, ctx, m);   c.dispose();
import * as THREE from 'three';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';

let VER = ''; try { VER = new URL(import.meta.url).search; } catch (e) {}
export const MOST = 6; const NP = 7, PIC = 512, TW = 2048, LOOKL = 0, LOOKR = 1, CLAP0 = 2, CLAP1 = 3, HOP0 = 4, HOP1 = 5, SULK = 6, { sin, cos, min, max, abs, atan2, exp, PI, random } = Math, clamp = (v, a, b) => (v < a ? a : v > b ? b : v), sm = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
// -> { n, at (NP places and ways out a point), uv, idx, pic }
export async function fetchFan(id) {
  const r = await fetch('./assets/fives/' + id + '.fan' + VER); if (!r.ok) throw new Error('fan ' + r.status); const b = await r.arrayBuffer(), h = new Uint32Array(b, 0, 8); if (h[0] !== 0x4e414635 || h[1] !== 1) throw new Error('fan file'); await MeshoptDecoder.ready;
  const [n, ni, vl, il, jl] = [h[2], h[3], h[4], h[5], h[6]], pad = (v) => (v + 3) & ~3, V = new Uint8Array(n * 60), I = new Uint8Array(ni * 4); MeshoptDecoder.decodeVertexBuffer(V, n, 60, new Uint8Array(b, 32, vl)); MeshoptDecoder.decodeIndexBuffer(I, ni, 4, new Uint8Array(b, 32 + pad(vl), il));
  const pic = await createImageBitmap(new Blob([new Uint8Array(b, 32 + pad(vl) + pad(il), jl)], { type: 'image/jpeg' })); return { id, n, v: new Int16Array(V.buffer), uv: new Uint16Array(V.buffer), idx: new Uint32Array(I.buffer), pic };
}
const VERT = `attribute vec2 aAt; attribute vec2 aPic; uniform highp isampler2D uVat; uniform vec4 uAt[${MOST}]; uniform vec4 uGo[${MOST}]; uniform float uN[${MOST}]; uniform float uTo[${MOST}]; uniform float uFl; varying vec2 vPic; flat varying float vWho;
ivec4 fanRow(float i) { int k = int(i); return texelFetch(uVat, ivec2(k % ${TW}, k / ${TW}), 0); }
vec3 fanOut(int w) { vec2 e = vec2(float((w << 24) >> 24), float(w >> 8)) / 31.0; vec3 n = vec3(e, 1.0 - abs(e.x) - abs(e.y)); if (n.z < 0.0) n.xy = (1.0 - abs(n.yx)) * vec2(n.x < 0.0 ? -1.0 : 1.0, n.y < 0.0 ? -1.0 : 1.0); return normalize(n); }\n`;
const NORM = `int who = int(aAt.x + 0.5); vec4 go = uGo[who], fat = uAt[who]; ivec4 fa = fanRow(aAt.y + go.x * uN[who]), fb = fanRow(aAt.y + go.y * uN[who]), fc = fanRow(aAt.y + go.w * uN[who]); vec3 fn = mix(mix(fanOut(fa.w), fanOut(fb.w), go.z), fanOut(fc.w), uTo[who]);
vec3 objectNormal = vec3(fn.x * fat.w + fn.z * fat.z, fn.y, -fn.x * fat.z + fn.z * fat.w); vPic = aPic; vWho = aAt.x;`;
const SPOT = `vec3 fp = mix(mix(vec3(fa.xyz), vec3(fb.xyz), go.z), vec3(fc.xyz), uTo[who]) * 0.002; vec3 transformed = vec3(fp.x * fat.w + fp.z * fat.z + fat.x, fp.y + uFl, -fp.x * fat.z + fp.z * fat.w + fat.y);`;

export class Crowd {
  constructor(ids, spots, floor) {
    this.ids = ids.slice(0, MOST); this.floor = floor; this.mesh = null; this.gone = false; this.t = 0; this.last = '';
    this.at = Array.from({ length: MOST }, () => new THREE.Vector4(0, 0, 0, 1)); this.go = Array.from({ length: MOST }, () => new THREE.Vector4()); this.n = new Float32Array(MOST).fill(1); this.to = new Float32Array(MOST);      // (go: between which two poses, how far, and the one it's going to; to: how far to that)
    // (side: whose lot they're with. a, b, k: the two poses and how far from one to the other; how: what they're at; e: how far into it)
    this.who = this.ids.map((id, i) => { const s = spots[i % spots.length], w = { id, x: s[0], z: s[1], yaw: s[2], side: i % 2, how: 'look', e: 1, lk: 0.5, p: random() * 9, last: 0 }; this.at[i].set(w.x, w.z, sin(w.yaw), cos(w.yaw)); return w; });
  }
  // fetched, unpacked and put together: step(name, f) runs each bit of it in a turn of its own (view.js warm)
  async load(step) {
    const F = []; for (const id of this.ids) { try { F.push(await fetchFan(id)); } catch (e) { console.warn('fives crowd', id, e); } if (this.gone) return null; } if (!F.length) return null; this.who = this.who.filter(w => F.some(f => f.id === w.id)); this.who.forEach((w, i) => this.at[i].set(w.x, w.z, sin(w.yaw), cos(w.yaw)));
    const np = F.reduce((a, f) => a + f.n, 0), ni = F.reduce((a, f) => a + f.idx.length, 0), H = Math.ceil(np * NP / TW), vat = new Int16Array(TW * H * 4), at = new Float32Array(np * 2), pic = new Uint16Array(np * 2), idx = new Uint32Array(ni), px = new Uint8Array(PIC * PIC * 4 * F.length); let o = 0, q = 0, row = 0;
    for (const [i, f] of F.entries()) {
      await step('crowd ' + f.id, () => { this.n[i] = f.n; for (let v = 0; v < f.n; v++) { for (let j = 0; j < NP; j++) { const a = v * 30 + j * 4, t = (row + j * f.n + v) * 4; vat[t] = f.v[a]; vat[t + 1] = f.v[a + 1]; vat[t + 2] = f.v[a + 2]; vat[t + 3] = f.v[a + 3]; } at[(o + v) * 2] = i; at[(o + v) * 2 + 1] = row + v; pic[(o + v) * 2] = f.uv[v * 30 + 28]; pic[(o + v) * 2 + 1] = f.uv[v * 30 + 29]; } for (let k = 0; k < f.idx.length; k++) idx[q + k] = o + f.idx[k]; o += f.n; q += f.idx.length; row += f.n * NP; });
      await step('crowd ' + f.id, () => { const c = document.createElement('canvas'); c.width = c.height = PIC; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(f.pic, 0, 0); f.pic.close(); px.set(x.getImageData(0, 0, PIC, PIC).data, i * PIC * PIC * 4); }); if (this.gone) return null;
    }
    const T = this.vat = new THREE.DataTexture(vat, TW, H, THREE.RGBAIntegerFormat, THREE.ShortType); T.internalFormat = 'RGBA16I'; T.minFilter = T.magFilter = THREE.NearestFilter; T.generateMipmaps = false; T.needsUpdate = true;
    const M = this.map = new THREE.DataArrayTexture(px, PIC, PIC, F.length); M.format = THREE.RGBAFormat; M.colorSpace = THREE.SRGBColorSpace; M.generateMipmaps = true; M.minFilter = THREE.LinearMipmapLinearFilter; M.magFilter = THREE.LinearFilter; M.needsUpdate = true; T.onUpdate = () => { T.image.data = null; }; M.onUpdate = () => { M.image.data = null; };
    const g = this.geo = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(at, 2)); g.setAttribute('aAt', g.attributes.position); g.setAttribute('aPic', new THREE.BufferAttribute(pic, 2, true)); g.setIndex(new THREE.BufferAttribute(idx, 1)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e6);
    const m = this.mat = new THREE.MeshLambertMaterial(); m.onBeforeCompile = (s) => { Object.assign(s.uniforms, { uVat: { value: T }, uPics: { value: M }, uAt: { value: this.at }, uGo: { value: this.go }, uN: { value: this.n }, uTo: { value: this.to }, uFl: { value: this.floor } });
      s.vertexShader = VERT + s.vertexShader.replace('#include <beginnormal_vertex>', NORM).replace('#include <begin_vertex>', SPOT); s.fragmentShader = 'uniform highp sampler2DArray uPics; varying vec2 vPic; flat varying float vWho;\n' + s.fragmentShader.replace('#include <color_fragment>', 'diffuseColor.rgb *= texture(uPics, vec3(vPic, vWho)).rgb;'); }; m.customProgramCacheKey = () => 'fivescrowd';
    const o_ = this.mesh = new THREE.Mesh(g, m); o_.frustumCulled = false; o_.raycast = () => {}; o_.name = 'fives crowd'; return o_;
  }
  turn(w, how) { if (w.how === how) return; w.how = how; w.e = 0; }
  update(dt, ctx, shade) {
    if (!this.mesh) return; this.t += dt; const over = ctx.phase === 'goal' || ctx.phase === 'full', near = abs(ctx.bz) > 8.5 && ctx.play;
    for (let i = 0; i < this.who.length; i++) {
      const w = this.who[i], g = this.go[i], t = this.t + w.p, ours = ctx.goalBy === w.side; this.turn(w, over && ctx.goalBy >= 0 && ctx.pt > 0.12 + i * 0.05 && ctx.pt < 5 + i * 0.3 ? (ours ? 'hop' : 'sulk') : near && i % 3 !== 2 ? 'clap' : 'look');
      // (looking: their heads go with the ball)
      let dy = atan2(ctx.bx - w.x, ctx.bz - w.z) - w.yaw; if (dy > PI) dy -= PI * 2; if (dy < -PI) dy += PI * 2; w.lk += (clamp(0.5 - dy * 0.66, 0, 1) - w.lk) * (1 - exp(-dt * 5)); w.e += dt; const to = w.how === 'look' ? LOOKL : w.how === 'clap' ? CLAP0 : w.how === 'hop' ? HOP0 : SULK;
      if (w.e < 0.24) { g.w = to; this.to[i] = sm(w.e / 0.24); } else { this.to[i] = 0; g.x = to; if (w.how === 'look') { g.y = LOOKR; g.z = w.lk; } else if (w.how === 'clap') { g.y = CLAP1; g.z = 0.5 - 0.5 * cos((w.e - 0.24) * (15 + i % 3)); } else if (w.how === 'hop') { const u = ((w.e - 0.24) * (1.7 + 0.1 * (i % 3))) % 1; g.y = HOP1; g.z = u < 0.5 ? sm(u * 3.2) : 1 - sm((u - 0.62) * 3); } else { g.y = SULK; g.z = 0; } }
      shade(w.x, w.z, 1.15, 0);
    }
  }
  dispose() { this.gone = true; if (this.mesh) { this.mesh.removeFromParent(); this.geo.dispose(); this.mat.dispose(); this.vat.dispose(); this.map.dispose(); this.mesh = null; } }
}
