#!/usr/bin/env node
// Writes tools/voice_lines/dylan.json: everything Dylan says in his workshop, DYLAN'S DINGERS (js/dingers/lines.js), for tools/voices.py to make his clips, the ones that matter most first.
//   node tools/dingers_lines.mjs            (then: python3 tools/voices.py dylan "<the voice>" --emphasis   what's not made yet, in this order: --only 20 is the first twenty)
// Only those: what he says in the rest of the game has no voice. The ids are the game's own lineHash (js/voices.js), and each line has its own tag ('' for none, so voices.py doesn't make one up).
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
import { every } from '../js/dingers/lines.js'; import { gameHashers } from './ronnie_lines.mjs';
export function dingersLines() { const { lineHash, cleanLine } = gameHashers(), seen = new Set(), out = []; for (const { t, tag } of every()) { const c = cleanLine(t), h = lineHash(c); if (seen.has(h)) continue; seen.add(h); out.push({ h, t: c, tag }); } return out; }
export const letters = (L) => L.reduce((n, l) => n + l.t.length + (l.tag ? l.tag.length + 1 : 0), 0);      // (what it costs: voices.py sends the tag, a space and the words)
if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) { const L = dingersLines(); fs.writeFileSync(path.resolve(path.dirname(fileURLToPath(import.meta.url)), 'voice_lines/dylan.json'), JSON.stringify(L, null, 1) + '\n'); console.log(`dylan: ${L.length} lines, ${letters(L)} letters with their tags -> tools/voice_lines/dylan.json`); }
