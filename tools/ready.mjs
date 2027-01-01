// MAKES THE READY-MADE PLACES (js/readymade.js): builds each place once, for real, in a browser that isn't on show, and writes its shapes to assets/ready/<place>.bin and what they were made from to
// js/readylist.js (which models each was dressed with: tools/ready_uses.json). After any change to a level's code, the shared level kit or those models, run it for the places it says are out of date, and commit both:
//   node tools/ready.mjs              every place whose file is out of date (or missing)
//   node tools/ready.mjs pub garden   these, whatever they are
//   node tools/ready.mjs --check      says which are out of date, and makes nothing
//   node tools/ready.mjs --drop       takes the ones out of date off the list (tools/stamp.py does it at every release: they're built on the phone, as ever, until this is run again)
// It needs the tests' packages (cd tests && npm ci). About 40 s a place. The files are checked against a place built the old way by tests/readymade.test.mjs.
import fs from 'fs'; import path from 'path'; import zlib from 'zlib'; import { createHash } from 'crypto'; import { fileURLToPath } from 'url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), LIST = path.join(ROOT, 'js/readylist.js'), at = (f) => path.join(ROOT, f);
export const PLACES = { pub: ['pub', 'buildPub'], garden: ['garden', 'buildGarden'], shop: ['supermarket', 'buildSupermarket'], restaurant: ['restaurant', 'buildRestaurant'] };
// what a place's shapes are made by: its level, every file in js/levels it leans on, the few outside that make shapes for one, and the models it's dressed with (noted as it was made)
export function stampOf(place, uses = usesOf()[place] || []) {
  const seen = new Set(), look = (f) => { if (seen.has(f)) return; seen.add(f); for (const [, m] of fs.readFileSync(at(f), 'utf8').matchAll(/from '(\.[^']+)'/g)) { const g = path.posix.normalize(path.posix.join(path.posix.dirname(f), m)); if (g.startsWith('js/levels/') || ['js/geo.js', 'js/energycan.js', 'js/newitems.js'].includes(g)) look(g); } };
  look('js/levels/' + PLACES[place][0] + '.js'); look('js/levels/bakecore.js'); look('js/levels/readycodec.js'); const h = createHash('sha256'); for (const f of [...seen].sort()) h.update(f + '\n').update(fs.readFileSync(at(f), 'utf8').replace(/\r/g, '')); for (const f of uses) h.update(f + '\n').update(fs.existsSync(at(f)) ? fs.readFileSync(at(f)) : 'gone'); return h.digest('hex').slice(0, 12);
}
const USES = path.join(ROOT, 'tools/ready_uses.json'), usesOf = () => { try { return JSON.parse(fs.readFileSync(USES, 'utf8')); } catch (e) { return {}; } };
export function listed() { try { return JSON.parse(fs.readFileSync(LIST, 'utf8').match(/READY_FILES = ({.*?});/s)[1]); } catch (e) { return {}; } }
export function writeList(L) { fs.writeFileSync(LIST, `// THE PLACES SAVED READY MADE (js/readymade.js): written by tools/ready.mjs, never by hand. stamp: the level code each file in assets/ready was made from (another, and the file isn't used); file: which one it is; bytes: its size\nexport const READY_FILES = ${JSON.stringify(L)};\n`); }
export const outOfDate = () => { const L = listed(); return Object.keys(PLACES).filter(p => !L[p] || L[p].stamp !== stampOf(p) || !fs.existsSync(at('assets/ready/' + p + '.bin'))); };

async function make(browser, newPage, place) {
  const p = await newPage(browser, { width: 390, height: 844, mobile: true }), errs = [], used = new Set(); p.on('pageerror', e => errs.push(String(e.stack || e))); p.on('request', r => { const m = /\/(assets\/items\/[^?]+)/.exec(r.url()); if (m) used.add(decodeURIComponent(m[1])); });
  await p.addInitScript(() => { window.__keepPlace = false; });      // (the menus don't put one up of their own meanwhile: main.js upAhead)
  await p.goto('http://game.local/index.html'); await p.waitForFunction(() => window.MenuCore, null, { timeout: 30000 }).catch(() => {});
  // the place, built for real, every shape numbered (js/levels/standin.js)
  const made = await p.evaluate(async ([place, [file, fn]]) => {
    const T = await import('three'), S = await import('./js/levels/standin.js'), M = S.MODE, I = await import('./js/newitems.js'); await I.preload(place); if (!I.inAlready(place)) return { err: 'the new models didn\'t all come' };
    const build = (await import('./js/levels/' + file + '.js'))[fn]; Object.assign(M, { n: 0, a: 0, s: 0, all: [], asked: [], cells: [], sides: [] }); S.reseed(); M.on = 1; const scene = new T.Scene(); try { window.__room = await build(scene); } finally { M.on = 0; S.reseed(); }
    window.__scene = scene; window.__all = M.all; const out = { n: M.n, asked: JSON.parse(JSON.stringify(M.asked)), cells: M.cells, sides: M.sides, start: window.__room.start }; Object.assign(M, { all: null, asked: null, cells: null, sides: null }); return out; }, [place, PLACES[place]]);
  if (made.err || errs.length) throw new Error(place + ': ' + (made.err || errs[0]));
  // which of them are still about: what's in the scene, and whatever else something holds on to
  const cdp = await p.context().newCDPSession(p); await cdp.send('HeapProfiler.enable'); await p.waitForTimeout(300); for (let i = 0; i < 3; i++) await cdp.send('HeapProfiler.collectGarbage');
  const shapes = await p.evaluate(async (start) => {
    const { readyCodec } = await import('./js/levels/readycodec.js'), { CORE, PACKED } = await import('./js/crew.js'), C = readyCodec(), T = await import('three'), G = new Map(), seen = new Set(); __scene.updateMatrixWorld(true);
    const near = new Map(), _v = new T.Vector3(); __scene.traverse(o => { const g = o.geometry; if (!g || !(g.n > 0)) return; seen.add(g); g.computeBoundingSphere; const s = g.boundingSphere || (() => { const q = g.clone(); q.computeBoundingSphere(); return q.boundingSphere; })(), d = _v.copy(s.center).applyMatrix4(o.matrixWorld).setY(0).distanceTo(new T.Vector3(start.x, 0, start.z)) - s.radius; near.set(g, Math.min(near.has(g) ? near.get(g) : 1e9, d)); });
    for (const w of __all) { const g = w.deref(); if (g) G.set(g, 1); } for (const g of seen) G.set(g, 1); window.__all = null;
    const list = [...G.keys()].sort((a, b) => (near.has(a) ? near.get(a) : 1e9) - (near.has(b) ? near.get(b) : 1e9) || a.n - b.n), blocks = [], out = []; let cur = [], n = 0; window.__blocks = blocks;
    const shut = () => { if (!cur.length) return; const { u, m } = C.write(cur); blocks.push(u); out.push({ m, k: cur.length }); cur = []; n = 0; }, info = [];
    for (const g of list) { if (Object.keys(g.morphAttributes).length || Object.values(g.attributes).some(a => a.isInterleavedBufferAttribute || (a.gpuType || 1015) !== 1015)) throw new Error('a shape of a kind that can\'t be saved');
      const had = (g.boundingBox ? 1 : 0) | (g.boundingSphere ? 2 : 0), box = g.boundingBox || (g.computeBoundingBox(), g.boundingBox), sph = g.boundingSphere || (g.computeBoundingSphere(), g.boundingSphere), ud = { ...g.userData }, gr = g.groups.map(q => [q.start, q.count, q.materialIndex]);
      // (made ready for the chip now, as memory.js packLevel would: all but the little ones, which the signs' sheets may yet be made of, and any the game wants to read)
      let A = Object.entries(g.attributes).map(([k, a]) => ({ k, v: a.array, s: a.itemSize, norm: a.normalized })), ix = g.index ? g.index.array : null, packed = PACKED.has(g); const np = g.attributes.position.count;
      if (!packed && np > 64 && !ud.keepCPU) { const share = !ix && Object.keys(g.attributes).every(k => ['position', 'normal', 'color', 'uv', 'uv1', 'surf'].includes(k)), some = A.filter(a => share || ['normal', 'color', 'surf'].includes(a.k)), i2 = CORE.pack(some, share); if (i2) ix = i2; packed = true; }
      const ext = Math.max(box.max.x - box.min.x, box.max.y - box.min.y, box.max.z - box.min.z), far = Math.max(...[...box.min, ...box.max].map(Math.abs)); cur.push({ a: A, ix, step: ext > 1.5 || far > 60 ? 16384 : 131072 }); n += A.reduce((q, a) => q + a.v.length, 0);
      info.push({ n: g.n, b: [...box.min, ...box.max], c: [...sph.center, sph.radius], has: had, p: packed ? 1 : 0, ...(Object.values(g.attributes).some(a => a.isInstancedBufferAttribute) ? { per: Object.fromEntries(Object.entries(g.attributes).filter(([, a]) => a.isInstancedBufferAttribute).map(([k, a]) => [k, a.meshPerAttribute])) } : {}), ...(gr.length ? { gr } : {}), ...(Object.keys(ud).length ? { u: JSON.parse(JSON.stringify(ud)) } : {}) }); if (n > 1.4e6) shut(); }
    shut(); return { info, blocks: out, sizes: blocks.map(b => b.length), loose: list.filter(g => !seen.has(g)).length }; }, made.start || { x: 0, z: 0 });
  const zs = []; for (let i = 0; i < shapes.sizes.length; i++) { const parts = []; for (let o = 0; o < shapes.sizes[i]; o += 6e6) parts.push(Buffer.from(await p.evaluate(([i, o]) => { const u = __blocks[i].subarray(o, o + 6e6); let s = ''; for (let k = 0; k < u.length; k += 32768) s += String.fromCharCode.apply(null, u.subarray(k, k + 32768)); return btoa(s); }, [i, o]), 'base64')); zs.push(zlib.gzipSync(Buffer.concat(parts), { level: 9, memLevel: 9 })); }
  await p.context().close(); const uses = [...used].sort(), stamp = stampOf(place, uses); let f = 0; const blocks = shapes.blocks.map((b, i) => { const q = { z: zs[i].length, f, m: b.m }; f += b.k; return q; });
  const body = { place, n: made.n, asked: made.asked, cells: made.cells, sides: made.sides, shapes: shapes.info, blocks }, h = createHash('sha256').update(JSON.stringify(body)); for (const z of zs) h.update(z);
  // (which file it is goes by what's in it, not by the code: made again after a change that moved nothing, it's the same file)
  const file = h.digest('hex').slice(0, 10), head = zlib.gzipSync(Buffer.from(JSON.stringify({ file, ...body })), { level: 9 }), top = Buffer.alloc(8); top.writeUInt32LE(0x31595352, 0); top.writeUInt32LE(head.length, 4);
  fs.mkdirSync(at('assets/ready'), { recursive: true }); const all = Buffer.concat([top, head, ...zs]); fs.writeFileSync(at('assets/ready/' + place + '.bin'), all); const L = listed(); L[place] = { stamp, file, bytes: all.length }; writeList(L); fs.writeFileSync(USES, JSON.stringify({ ...usesOf(), [place]: uses }, null, 1) + '\n');
  console.log(`${place}: ${shapes.info.length} shapes (${shapes.loose} not in the scene) out of ${made.n}, ${blocks.length} blocks, ${(all.length / 1e6).toFixed(2)} MB (${(head.length / 1e3).toFixed(0)} kB of it what's where), from ${(shapes.sizes.reduce((a, b) => a + b, 0) / 1e6).toFixed(0)} MB`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2), old = outOfDate();
  if (args.includes('--check')) { console.log(old.length ? 'out of date: ' + old.join(', ') : 'every ready-made place is up to date'); process.exit(old.length ? 1 : 0); }
  if (args.includes('--drop')) { const L = listed(), gone = old.filter(p => L[p]); for (const p of gone) delete L[p]; writeList(L); if (gone.length) console.log('out of date, so not used till node tools/ready.mjs is run: ' + gone.join(', ')); process.exit(0); }
  const want = args.length ? args : old; if (!want.length) { console.log('every ready-made place is up to date'); process.exit(0); }
  const { launch, newPage } = await import('../tests/lib/game.mjs'), b = await launch(); try { for (const p of want) await make(b, newPage, p); } finally { await b.close(); }
}
