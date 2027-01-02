// how many triangles each line of a car's file puts in its close-up: node tools/salad/count.mjs ben6
Error.stackTraceLimit = 40; import fs from 'fs'; import { Pile } from './solid.mjs';
const id = process.argv[2], m = await import('./fancy.mjs'); void m;
const W = Pile.prototype.with, n = {}; let deep = 0;
const size = (p) => { const i = p.i || p.t || p.idx; return Array.isArray(i) ? (Array.isArray(i[0]) ? i.length : i.length / 3) : 0; };
Pile.prototype.with = function (...a) { const b = size(this); deep++; const r = W.apply(this, a); deep--; const g = typeof a[0] === 'object' && a[0].g || String(a[0]); if (!deep && !/^(?!.*_hi)/.test(g) || !deep && typeof a[0] === 'function') { const l = (new Error().stack.match(new RegExp(id + '\\.mjs:(\\d+)')) || [])[1]; const k = l + ' ' + g.slice(0, 40); n[k] = (n[k] || 0) + size(this) - b; } return r; };
const c = await import('./cars/' + id + '.mjs'); c.default();
for (const [k, v] of Object.entries(n).sort((a, b) => b[1] - a[1])) console.log(k, Math.round(v));
