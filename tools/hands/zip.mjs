// EACH PERSON'S MODEL ZIPPED UP for the download (assets/squad/<name>_rig.glbz: gzip, the same to the last byte unzipped, 40% smaller):
// node tools/hands/zip.mjs. js/downloads.js fetches it instead of the .glb. tools/hands/prep.mjs runs this at its end (so build.mjs does too), and it
// stamps their addresses into index.html (tools/stamp.py). tests/lint.test.mjs says if one's out of date.
import fs from 'fs'; import path from 'path'; import zlib from 'zlib'; import { spawnSync } from 'child_process'; import { fileURLToPath } from 'url';
import { everyone } from './people.mjs';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..'); let was = 0, now = 0, made = 0;
for (const n of everyone()) { const f = path.join(ROOT, 'assets/squad', n + '_rig.glb'), z = f.replace(/\.glb$/, '.glbz'), b = fs.readFileSync(f); let ok = false; try { ok = fs.existsSync(z) && zlib.gunzipSync(fs.readFileSync(z)).equals(b); } catch (e) {}
  if (!ok) { fs.writeFileSync(z, zlib.gzipSync(b, { level: 9 })); made++; } was += b.length; now += fs.statSync(z).size; }
console.log(`${made} models zipped again: ${(was / 1e6).toFixed(1)}MB of models, ${(now / 1e6).toFixed(1)}MB to download`);
const s = spawnSync('python3', [path.join(ROOT, 'tools/stamp.py')], { stdio: 'inherit' }); if (s.status) process.exit(s.status || 1);
