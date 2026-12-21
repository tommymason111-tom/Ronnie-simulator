import { ROOT } from './lib/game.mjs';
import fs from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { createHash } from 'node:crypto';
import { PACKED } from '../js/packed.js';

export default function () {
  const failures = [];
  for (const name of fs.readdirSync(ROOT+'/assets/squad').filter(f=>f.endsWith('_rig.glb'))) {
    const key = './assets/squad/'+name;
    const src = fs.readFileSync(ROOT+'/'+key);
    const packed = fs.readFileSync(ROOT+'/'+key.replace('.glb','.pack'));
    if (!gunzipSync(packed).equals(src) || PACKED[key] !== createHash('sha256').update(src).digest('hex').slice(0,16))
      failures.push('Stale transport copy for '+name+'. Run python3 tools/pack_squad.py');
  }
  return failures;
}
