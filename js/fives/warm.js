// 5-A-SIDE: everything the view needs, on the graphics chip and in the shaders' cache before the whistle, one small thing a turn (behind the line-up
// screen): no first time for anything once play's on. Used by view.js warm().
import { breath } from '../breath.js';
import { drawInTurns } from '../drawturns.js';

const MS = 5;      // (as much of our own work as goes in one turn)
export class Warm {
  constructor(renderer, scene, camera, gone) { this.r = renderer; this.scene = scene; this.cam = camera; this.gone = gone; this.steps = []; this.longest = 0; this.what = ''; this.pics = new WeakSet(); this.progs = new Set(); }
  note(k, ms) { this.steps.push([k, Math.round(ms * 10) / 10]); if (ms > this.longest) { this.longest = ms; this.what = k; } }
  // a frame goes by (or 40 ms, if the page is out of sight and there aren't any)
  frame() { return new Promise(r => { let d = false; const f = () => { if (!d) { d = true; r(); } }; requestAnimationFrame(f); setTimeout(f, 40); }); }
  async do(k, f) { if (this.gone()) return; await breath(); if (this.gone()) return; const t = performance.now(), v = f(); this.note(k, performance.now() - t); return v; }
  // a list of small jobs (a generator), as many a turn as fit
  async list(k, g) { for (let end = false; !end && !this.gone();) { await breath(); if (this.gone()) return; const t = performance.now(); do { end = !!g.next().done; } while (!end && performance.now() - t < MS); this.note(k, performance.now() - t); } }
  meshes(o) { const L = []; o.traverse(m => { if ((m.isMesh || m.isSprite) && m.geometry && m.material) L.push(m); }); return L; }
  // the shaders: asked for one at a time, then waited on (they're built on the browser's own threads, where it can)
  async shaders(k, L) {
    for (const m of L) { const mt = [].concat(m.material)[0], n = this.r.info.programs.length; await this.do('shader ' + k + ' ' + (m.name || mt.type), () => this.r.compile(m, this.cam, this.scene)); if (this.r.info.programs.length > n) await this.built([m]); }
    await this.built(L);
  }
  async built(L) { for (const t0 = performance.now(); performance.now() - t0 < 6000 && !this.gone();) { if (L.every(m => [].concat(m.material).every(q => { const p = this.r.properties.get(q).currentProgram; return !p || !p.isReady || p.isReady(); }))) return; await this.frame(); } }
  // their pictures, one a frame
  async pictures(k, L) {
    for (const m of L) for (const q of [].concat(m.material)) for (const n in q) { const t = q[n]; if (!t || !t.isTexture || t.isRenderTargetTexture || this.pics.has(t) || !t.image || t.image.complete === false) continue; this.pics.add(t); await this.frame(); await this.do('picture ' + k + ' ' + n, () => this.r.initTexture(t)); }
  }
  // their points and first drawing: one thing a frame, into a single pixel under the frame that's about to be drawn over it (js/drawturns.js)
  async send(L) { for (const m of L) { if (this.gone()) return; try { await drawInTurns(this.r, this.scene, this.cam, { only: new Set([m]), all: true, every: true, dot: true, meshes: 1, settle: true, gone: this.gone }); } catch (e) { console.warn('fives warm', m.name, e); } } }
}
