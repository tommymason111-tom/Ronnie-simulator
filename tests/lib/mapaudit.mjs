// MAP AUDIT helpers (tests/mapaudit.test.mjs): a game page whose three.js remembers where every piece of geometry
// was made (the stack of the line that made it) and which pieces went into every merged mesh, so the audit can look
// at each piece of a level (a chair leg, a wall panel) rather than one merged lump. Test-only: the game's own files
// are untouched; three.module.js and BufferGeometryUtils.js are patched as they're served.
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { newPage, ROOT } from './game.mjs';
const HERE = path.dirname(fileURLToPath(import.meta.url)), NM = path.resolve(HERE, '../node_modules');

function patched(file, edits) {
  let s = fs.readFileSync(file, 'utf8');
  for (const [a, b] of edits) { if (!s.includes(a)) throw new Error('mapaudit: three.js patch anchor not found: ' + a.slice(0, 60)); s = s.replace(a, b); }
  return s;
}
// every new geometry: its stack; a copy or a non-indexed copy keeps the original's; a merge keeps its inputs' ranges
const THREE_SRC = () => patched(path.join(NM, 'three/build/three.module.js'), [
  ['this.drawRange = { start: 0, count: Infinity };\n\n\t\tthis.userData = {};',
    'this.drawRange = { start: 0, count: Infinity };\n\n\t\tthis.userData = {};\n\t\tif (globalThis.__rsAudit) globalThis.__rsAudit.src.set(this, new Error().stack);'],
  // (every light: the stack that made it, so a light leak names the level code that put the lamp there)
  ['\t\tsuper();\n\n\t\tthis.isLight = true;', '\t\tsuper();\n\t\tif (globalThis.__rsAudit) globalThis.__rsAudit.src.set(this, new Error().stack);\n\n\t\tthis.isLight = true;'],
  ['\t\tthis.userData = source.userData;',
    '\t\tthis.userData = source.userData;\n\t\tif (globalThis.__rsAudit) { const A = globalThis.__rsAudit; if (A.src.has(source)) A.src.set(this, A.src.get(source)); if (A.ranges.has(source)) A.ranges.set(this, A.ranges.get(source)); }'],
  ['\t\treturn geometry2;',
    '\t\tif (globalThis.__rsAudit) { const A = globalThis.__rsAudit; if (A.src.has(this)) A.src.set(geometry2, A.src.get(this)); if (A.ranges.has(this)) A.ranges.set(geometry2, A.ranges.get(this)); }\n\t\treturn geometry2;'],
]);
const UTILS_SRC = () => patched(path.join(NM, 'three/examples/jsm/utils/BufferGeometryUtils.js'), [
  ['\treturn mergedGeometry;\n',
    '\tif (globalThis.__rsAudit) { const A = globalThis.__rsAudit, R = []; let off = 0;\n' +
    '\t\tfor (const g of geometries) { const n = g.index ? g.index.count : g.attributes.position.count, sub = A.ranges.get(g);\n' +
    '\t\t\tif (sub) for (const r of sub) R.push({ s: off + r.s, n: r.n, src: r.src }); else R.push({ s: off, n, src: A.src.get(g) }); off += n; }\n' +
    '\t\tA.ranges.set(mergedGeometry, R); }\n\treturn mergedGeometry;\n'],
]);

// a page ready for the audit: the patched three.js, the audit's own code (lib/mapaudit_page.js) on the page
export async function auditPage(browser, size) {
  const p = await newPage(browser, size);
  const three = THREE_SRC(), utils = UTILS_SRC();
  await p.route(/three@0\.170\.0\/build\/three\.module\.js/, r => r.fulfill({ body: three, contentType: 'application/javascript' }));
  // (and the level's shapes kept in memory: memory.js throws them away once they're on the graphics chip)
  const mem = patched(path.join(ROOT, 'js/memory.js'), [['a.onUpload(function () { this.array = null; });', '']]);
  await p.route(/^http:\/\/game\.local\/js\/memory\.js/, r => r.fulfill({ body: mem, contentType: 'application/javascript' }));
  // (and a piece that's put away, crate.js, keeps the stack that made it; the patch it ends up in keeps its pieces' ranges)
  const crate = patched(path.join(ROOT, 'js/levels/crate.js'), [
    ['  return q;\n', '  if (globalThis.__rsAudit) { const A = globalThis.__rsAudit; A.src.set(q, A.src.get(g)); if (A.ranges.has(g)) A.ranges.set(q, A.ranges.get(g)); }\n  return q;\n'],
    ['  return { g, surf, m:', '  if (globalThis.__rsAudit) { const A = globalThis.__rsAudit, R = []; let off = 0; for (const q of list) { const sub = A.ranges.get(q); if (sub) for (const r of sub) R.push({ s: off + r.s, n: r.n, src: r.src }); else R.push({ s: off, n: q.nc, src: A.src.get(q) }); off += q.nc; } A.ranges.set(g, R); }\n  return { g, surf, m:']]);
  await p.route(/^http:\/\/game\.local\/js\/levels\/crate\.js/, r => r.fulfill({ body: crate, contentType: 'application/javascript' }));
  // (and a shape perf.js redraws with its faces regrouped by material, a product box, keeps the stack that made it:
  // it was left out of the audit as not the level's)
  const perf = patched(path.join(ROOT, 'js/perf.js'), [['ng.userData = g.userData; ng.name = g.name;', 'ng.userData = g.userData; ng.name = g.name; { const A = globalThis.__rsAudit; if (A && A.src.has(g) && !A.ranges.has(g)) A.src.set(ng, A.src.get(g)); }']]);
  await p.route(/^http:\/\/game\.local\/js\/perf\.js/, r => r.fulfill({ body: perf, contentType: 'application/javascript' }));
  await p.route(/three@0\.170\.0\/examples\/jsm\/utils\/BufferGeometryUtils\.js/, r => r.fulfill({ body: utils, contentType: 'application/javascript' }));
  // (the same food, people and clutter every run: Math.random seeded, so a run after a fix is compared like for like)
  await p.addInitScript(() => { let s = 20261205; Math.random = () => (s = (s * 16807) % 2147483647) / 2147483647; });
  await p.addInitScript(() => { Error.stackTraceLimit = 24; globalThis.__rsAudit = { src: new WeakMap(), ranges: new WeakMap() }; try { sessionStorage.setItem('rs_dev', '1'); } catch (e) {} });
  await p.addInitScript({ path: path.join(HERE, 'mapaudit_page.js') });
  await p.addInitScript({ path: path.join(HERE, 'mapaudit_probe_page.js') });
  return p;
}
