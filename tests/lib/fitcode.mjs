// the part of js/grips.js that says how a thing's held (its surface and the fit: everything above HOLDING bar the list of holds itself, and what a hand's joints do: js/fingerrules.js), for tools/hands/holds.mjs and the lint check:
// a change to it, and the holds worked out beforehand are out of date
import fs from 'fs'; import path from 'path';
export function fitCode(root) { const s = fs.readFileSync(path.join(root, 'js/grips.js'), 'utf8'), a = s.indexOf('export const GRIPS = {'), b = s.indexOf('\n};', a), c = s.search(/\n\/\/ =+ HOLDING\n/); if (a < 0 || b < 0 || c < b) throw new Error('js/grips.js: its fit not found'); return s.slice(s.indexOf('const DEG'), a) + s.slice(b, c) + fs.readFileSync(path.join(root, 'js/fingerrules.js'), 'utf8'); }
