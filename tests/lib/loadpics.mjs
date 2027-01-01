// what's drawn in a loading picture, read from its own file (assets/ink/loading/<name>.bin): how many people and dogs of theirs are alive in it
import fs from 'node:fs';
export function crowd(name) { const b = fs.readFileSync(new URL(`../../assets/ink/loading/${name}.bin`, import.meta.url)), A = JSON.parse(b.subarray(4, 4 + b.readUInt32LE(0)).toString()); return A.parts.filter(p => p.k === 'who' || p.k === 'pet').length; }
