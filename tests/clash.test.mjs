// NO TWO THINGS IN A SHADER WITH THE SAME NAME. The shared light (js/sunlight.js, js/weather.js) is written into every material's shader, next to whatever that
// material adds of its own: two of them naming a thing alike is an error, and the thing simply isn't drawn (1 January 2027: every gun gone, and Lidl).
//   - every name the light adds to a shader's own space starts wx, vWx or WX_, and nothing else in the game declares one that does;
//   - with the light on, every shader of every kind of material builds: pub (people, food, glass, grass), its guns, Lidl, La Grande Portion, Lewis's garden, the cars, the pitch, RACE A MATE.
// KINDS=names,guns,shop,... for some of them.
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
import { launch, newPage, startGame, checker } from './lib/game.mjs';
import { soloMenus } from './lib/memsweep.mjs';
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'js'), TYPE = '(?:(?:lowp|mediump|highp)\\s+)?(?:float|int|uint|bool|[biu]?vec[234]|mat[234](?:x[234])?|[iu]?sampler\\w+)';
// (kind: where it's found, and what's in its shaders that says it was really there)
const KINDS = { guns: ['pub', 'snd', { guns: 'wCamF', people: '#define USE_SKINNING', surfaces: 'rsSky' }], shop: ['shop', 'roam', { 'Lidl\'s light': 'rlIn(' }], restaurant: ['restaurant', 'roam', { 'the restaurant\'s light': 'rlIn(' }],
  garden: ['garden', 'roam', { 'the lawn': 'uLawn', 'the rooms\' light': 'uRmBox' }], salad: ['bowl', 'salad', {}], fives: ['cage', 'fives', {}], trolley: ['shop', 'trolley', {}],
  after: ['shop', 'roam', { 'the restaurant\'s light': 'rlIn(' }, 'restaurant'] };
const want = (process.env.KINDS || 'names,' + Object.keys(KINDS).join()).split(',');

// the names declared in some shader code, outside any function of its own (top): or everywhere
const names = (t) => { const out = new Set(); for (const m of t.replace(/\/\/[^\n]*/g, '').matchAll(new RegExp(`\\b${TYPE}\\s+([^;(){}]*(?:\\([^;{}]*)?)`, 'g'))) { let d = 0, s = ''; for (const c of m[1]) { if ('(['.includes(c)) d++; if (')]'.includes(c)) d--; if (d < 0) break; s += d > 0 ? ' ' : c; } for (const q of s.split(',')) { const n = q.trim().match(/^[A-Za-z_]\w*/); if (n) out.add(n[0]); } } return out; };

export default async function () {
  const C = checker('clash'), b = await launch();
  try {
    if (want.includes('names')) {
      const p = await newPage(b, { width: 390, height: 844, mobile: true }); await p.goto('http://game.local/index.html');
      const added = await p.evaluate(async () => { const T = await import('three'), was = { ...T.ShaderChunk }; await import('./js/weather.js'); const out = {}; for (const k in T.ShaderChunk) if (typeof was[k] === 'string' && T.ShaderChunk[k] !== was[k]) out[k] = [was[k], T.ShaderChunk[k]]; return { out, done: !!was.__wx }; });
      C.ok(!added.done && Object.keys(added.out).length >= 4, `the light's pieces weren't found (${Object.keys(added.out)})`);
      for (const [k, [a, z]] of Object.entries(added.out)) { const old = names(a);      // (only what's in a shader's own space, not in a { } of its own)
        let d = 0, top = ''; for (const c of z.replace(/\/\/[^\n]*/g, '')) { if (c === '{') d++; if (!d) top += c; if (c === '}') { d--; top += ';'; } }
        for (const n of names(top)) if (!old.has(n)) C.ok(/^(wx|vWx)/.test(n), `${k}: the light calls something "${n}": its names all start wx, so nobody else's can be the same`); }
      const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? e.name === 'vendor' ? [] : walk(path.join(d, e.name)) : e.name.endsWith('.js') ? [path.join(d, e.name)] : []);
      for (const f of walk(ROOT)) { if (/[\\/](sunlight|weather|updates|readylist)\.js$/.test(f)) continue; const t = fs.readFileSync(f, 'utf8').replace(/'bool wxqReal = '/g, '');      /* (Lidl's light looks for that line in ours: it isn't one of its own) */ if (!/gl_|#include/.test(t)) continue; for (const n of names(t)) C.ok(!/^(wx|vWx)[A-Z]|^wxq/.test(n), `${path.relative(ROOT, f)} calls something "${n}" in a shader: wx is the light's own`); }
      await p.context().close(); }
    for (const kind of want) { if (!KINDS[kind]) continue; const [place, mode, must, then] = KINDS[kind];
      const p = await newPage(b, { width: 390, height: 844, mobile: true });
      await p.addInitScript(() => { const G = WebGL2RenderingContext.prototype, src = new WeakMap(), of = new WeakMap(), all = window.__progs = new Map(); const { shaderSource, attachShader, linkProgram, deleteProgram } = G;
        const look = window.__look = (gl, q) => { const L = of.get(q) || [], text = L.map(s => src.get(s)).join('\n'); let bad = null;
          if (!gl.isContextLost() && !gl.getProgramParameter(q, gl.LINK_STATUS)) { bad = gl.getProgramInfoLog(q) || ''; for (const s of L) { const t = src.get(s), v = gl.createShader(t.includes('gl_Position') ? gl.VERTEX_SHADER : gl.FRAGMENT_SHADER); shaderSource.call(gl, v, t); gl.compileShader(v); if (!gl.getShaderParameter(v, gl.COMPILE_STATUS)) bad += gl.getShaderInfoLog(v); gl.deleteShader(v); } }
          return { text, bad, name: (text.match(/#define SHADER_NAME (.*)/) || [])[1] || '' }; };
        G.shaderSource = function (s, t) { src.set(s, t); return shaderSource.call(this, s, t); };
        G.attachShader = function (q, s) { of.set(q, [...(of.get(q) || []), s]); return attachShader.call(this, q, s); };
        G.linkProgram = function (q) { all.set(q, this); return linkProgram.call(this, q); };
        G.deleteProgram = function (q) { if (q && all.has(q)) { const r = look(this, q); all.set(q, r); } return deleteProgram.call(this, q); }; });
      await startGame(p, { place, mode });
      // (then another place on the same page, as people play: what they share was the first one's a minute ago. Lidl's light was written into the restaurant's things twice)
      if (then) { await p.evaluate(() => window.__gameExit('title')); await p.waitForFunction(() => document.querySelector('.playbtn') && window.ronnieMenu && !document.body.classList.contains('ready'), null, { timeout: 60000 }).catch(() => {}); await p.waitForTimeout(1500); await soloMenus(p, then, mode); C.ok(await p.evaluate(() => RS.room.placeId) === then, `after ${place}: never got to ${then}`); }
      const r = await p.evaluate(async ([kind, must]) => { const T = RS.THREE, scene = RS.scene, cam = RS.camera || new T.PerspectiveCamera();
        if (kind === 'guns') { const M = await import('./js/weapons/mat.js'); const g = M.weaponWarmProbe ? M.weaponWarmProbe() : null, L = [g].flat().filter(o => o && o.isObject3D); for (const m of [M.wpnMaterial(), M.camoMaterial('clash')]) { const q = new T.Mesh(L[0] && L[0].geometry || new T.BoxGeometry(), m); L.push(q); } for (const o of L) scene.add(o); }
        RS.renderer.compile(scene, cam); let lit = 0, n = 0; const bad = [], texts = []; for (const [q, v] of window.__progs) { const x = v.text !== undefined ? v : window.__look(v, q); n++; if (x.text.includes('wxqReal')) lit++; texts.push(x.text); if (x.bad !== null) bad.push(`${x.name}: ${x.bad.replace(/\s+/g, ' ').slice(0, 260)}`); }
        return { n, lit, bad, missing: Object.keys(must).filter(k => !texts.some(t => t.includes(must[k]) && t.includes('wxqReal'))) }; }, [kind, must]);
      console.log(`  ${place}${then ? ' then ' + then : ''}/${mode}: ${r.n} shaders, ${r.lit} with the light in them, ${r.bad.length} that won't build`);
      for (const x of [...new Set(r.bad)].slice(0, 6)) C.ok(false, `${place}/${mode}: a shader doesn't build: ${x}`); C.ok(r.n > 10, `${place}/${mode}: only ${r.n} shaders were looked at`);
      for (const m of r.missing) C.ok(false, `${place}/${mode}: ${m} never came up with the light on, so it wasn't checked`); C.ok(!p.errors.length, `${place}/${mode}: page errors: ${p.errors.slice(0, 2)}`); await p.context().close(); }
  } finally { await b.close(); }
  return C.fails;
}
