// ROCKET LEAGUE's locker pictures, all in one file: assets/salad/pics.bin (js/salad/pics.js opens it). A picture's a webp just as it was made: 'ronnie2' a car, 'b_beach' a ball, 't_snow' a trail
//   repack({ name: Buffer, ... })   these put in, or over what was there; the rest stays as it was. (null: taken out)
import fs from 'fs'; import crypto from 'crypto'; import path from 'path'; import { fileURLToPath } from 'url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..'), FILE = ROOT + '/assets/salad/pics.bin', JS = ROOT + '/js/salad/pics.js';
export function read() { if (!fs.existsSync(FILE)) return {}; const b = fs.readFileSync(FILE), n = b.readUInt32LE(0), h = JSON.parse(b.subarray(4, 4 + n)), o = {}; for (const [k, [a, l]] of Object.entries(h)) o[k] = Buffer.from(b.subarray(4 + n + a, 4 + n + a + l)); return o; }
export function repack(more) {
  const P = { ...read(), ...more }, h = {}, L = []; let at = 0; for (const k of Object.keys(P).sort()) { if (!P[k]) continue; h[k] = [at, P[k].length]; L.push(P[k]); at += P[k].length; } const j = Buffer.from(JSON.stringify(h)), n = Buffer.alloc(4); n.writeUInt32LE(j.length); const b = Buffer.concat([n, j, ...L]); fs.writeFileSync(FILE, b);
  const m = crypto.createHash('sha1').update(b).digest('hex').slice(0, 8), s = fs.readFileSync(JS, 'utf8'); fs.writeFileSync(JS, s.replace(/const MADE = '[^']*'/, `const MADE = '${m}'`)); console.log(L.length, 'pictures', Math.round(b.length / 1024) + ' KB', m); }
