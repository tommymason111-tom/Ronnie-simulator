#!/usr/bin/env node
// Writes tools/voice_lines/fives.json: 5-A-SIDE's commentary (js/fives/lines.js) in the form tools/voices.py reads (h: the game's own id for
// the line, voices.js lineHash). They're the narrator's: when his clips are made, add these to tools/voice_lines/narrator.json
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
import { gameHashers } from './ronnie_lines.mjs'; import { LINES } from '../js/fives/lines.js';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), { lineHash, cleanLine } = gameHashers(), seen = new Set(), out = [];
for (const l of Object.values(LINES)) for (const t of l) { const h = lineHash(cleanLine(t)); if (seen.has(h)) continue; seen.add(h); out.push({ h, t: /^[^a-z]+$/.test(t) ? t[0] + t.slice(1).toLowerCase() : t, tag: '[excited]' }); }
for (const o of out) if (!/!|GOAL/.test(o.t)) o.tag = '';
fs.writeFileSync(path.join(ROOT, 'tools/voice_lines/fives.json'), JSON.stringify(out, null, 1) + '\n'); console.log(out.length, 'lines');
