// KICK ABOUT: everything the view needs, on the graphics chip and in the shaders' cache before the whistle, one small thing a turn (behind the line-up
// screen): no first time for anything once play's on. Used by view.js warm().
import { breath } from '../breath.js';
import { drawInTurns, settled } from '../drawturns.js';

const BATCH = 4, MS = 5;      // (as much of our own work as goes in one turn)
export class Warm {
  constructor(renderer, scene, camera, gone, slow = false) { this.slow = slow; this.r = renderer; this.scene = scene; this.cam = camera; this.gone = gone; this.steps = []; this.longest = 0; this.what = ''; this.pics = new WeakSet(); this.progs = new Set(); }
  note(k, ms) { this.steps.push([k, Math.round(ms * 10) / 10, Math.round(performance.now())]); if (ms > this.longest) { this.longest = ms; this.what = k; } }
  // a frame goes by (or 40 ms, if the page is out of sight and there aren't any)
  frame() { return new Promise(r => { let d = false; const f = () => { if (!d) { d = true; r(); } }; requestAnimationFrame(f); setTimeout(f, 40); }); }
  // (slow: play's on: a frame goes by between one thing and the next)
  turn() { return this.slow ? this.frame() : breath(); }
  async do(k, f) { if (this.gone()) return; await this.turn(); if (this.gone()) return; const t = performance.now(), v = f(); this.note(k, performance.now() - t); return v; }
  // a list of small jobs (a generator), as many a turn as fit
  async list(k, g) { for (let end = false; !end && !this.gone();) { await this.turn(); if (this.gone()) return; const t = performance.now(); do { end = !!g.next().done; } while (!end && performance.now() - t < MS); this.note(k, performance.now() - t); } }
  meshes(o) { const L = []; o.traverse(m => { if ((m.isMesh || m.isSprite) && m.geometry && m.material) L.push(m); }); return L; }
  // the shaders, as js/shaderwarm.js has them: asked for one at a time, never more than a few waiting, then waited on (they're built on the browser's own
  // threads, where it can: not every browser can say when, so the chip's asked to catch up too). Then each is asked what it's made of, alone in its turn
  // and with nothing else on the chip: left to the first drawing, that stood the page still until it was built, 567 ms
  async shaders(k, L) {
    const F = []; let made = 0;
    for (const m of L) { const mt = [].concat(m.material)[0]; await this.do('shader ' + k + ' ' + (m.name || mt.type), () => this.r.compile(m, this.cam, this.scene)); if (this.gone()) return; let n = 0;
      for (const q of [].concat(m.material)) for (const p of (this.r.properties.get(q).programs || new Map()).values()) if (!this.progs.has(p)) { this.progs.add(p); F.push(p); n++; } if (n && (made += n) >= BATCH) { made = 0; await this.built(L); await settled(this.r); } }
    if (!F.length) return; await this.built(L); await settled(this.r);
    for (const p of F) { await this.frame(); await settled(this.r); await this.do('first use ' + k + ' ' + p.name, () => { if (!p.program) return; const D = this.r.debug, was = D.checkShaderErrors; D.checkShaderErrors = false; try { p.getUniforms(); p.getAttributes(); } finally { D.checkShaderErrors = was; } }); }
  }
  async built(L) { for (const t0 = performance.now(); performance.now() - t0 < 6000 && !this.gone();) { if (L.every(m => [].concat(m.material).every(q => { const p = this.r.properties.get(q).currentProgram; return !p || !p.isReady || p.isReady(); }))) return; await this.frame(); } }
  // their pictures, one a frame
  async pictures(k, L) {
    for (const m of L) for (const q of [].concat(m.material)) for (const n in q) { const t = q[n]; if (!t || !t.isTexture || t.isRenderTargetTexture || this.pics.has(t) || !t.image || t.image.complete === false) continue; this.pics.add(t); await this.frame(); await this.do('picture ' + k + ' ' + n, () => this.r.initTexture(t)); }
  }
  // their points and first drawing: one thing a frame, into a single pixel under the frame that's about to be drawn over it (js/drawturns.js)
  async send(L) { for (const m of L) { if (this.gone()) return; this.steps.push(['draw ' + m.name, 0, Math.round(performance.now())]); try { await drawInTurns(this.r, this.scene, this.cam, { only: new Set([m]), all: true, every: true, dot: true, meshes: 1, settle: true, gone: this.gone }); } catch (e) { console.warn('fives warm', m.name, e); } } }
}
