// WHO'S HOLDING IT: the shortest way from the page's roots to an object still in memory, by name. mark(p, 'expression') puts a mark on it; whoHolds(p, file) says the way there, strong links only.
import fs from 'fs';
export const mark = (p, expr) => p.evaluate((x) => { const o = (0, eval)(x); if (o) o.__whoholds = 1; return !!o; }, expr);
export async function whoHolds(p, n = 3) {
  const c = await p.context().newCDPSession(p), parts = [], files = new Map(); c.on('Debugger.scriptParsed', m => files.set(+m.scriptId, m.url.replace(/^.*?game\.local\//, '').replace(/\?.*/, ''))); await c.send('Debugger.enable'); await c.send('Debugger.disable');      // (which file each function's in)
  c.on('HeapProfiler.addHeapSnapshotChunk', m => parts.push(m.chunk)); await c.send('HeapProfiler.takeHeapSnapshot', { reportProgress: false }); await c.detach();
  const s = JSON.parse(parts.join('')), M = s.snapshot.meta, NF = M.node_fields, EF = M.edge_fields, N = s.nodes, E = s.edges, S = s.strings, nl = NF.length, el = EF.length, nName = NF.indexOf('name'), nEdge = NF.indexOf('edge_count'), nType = NF.indexOf('type'), eT = EF.indexOf('type'), eN = EF.indexOf('name_or_index'), eTo = EF.indexOf('to_node'), ET = M.edge_types[0], NT = M.node_types[0], count = N.length / nl;
  const first = new Uint32Array(count + 1); for (let i = 0, a = 0; i < count; i++) { first[i] = a; a += N[i * nl + nEdge]; } first[count] = E.length / el;
  const LF = M.location_fields || [], at = new Map(), lS = LF.indexOf('script_id'), lL = LF.indexOf('line'), lC = LF.indexOf('column'); for (let i = 0, L = s.locations || [], n = LF.length || 4; i < L.length; i += n) at.set(L[i] / nl, `${files.get(L[i + lS]) || '#' + L[i + lS]}:${L[i + lL] + 1}:${L[i + lC] + 1}`);
  const name = (i) => `${NT[N[i * nl + nType]]}:${S[N[i * nl + nName]].slice(0, 60)}${at.has(i) ? ' @ ' + at.get(i) : ''}`, edge = (e) => { const t = ET[E[e * el + eT]], v = E[e * el + eN]; return t === 'element' || t === 'hidden' ? `[${v}]` : S[v]; };
  const aims = new Set(); for (let i = 0; i < count; i++) for (let e = first[i]; e < first[i + 1]; e++) if (ET[E[e * el + eT]] === 'property' && S[E[e * el + eN]] === '__whoholds') aims.add(i);
  const out = [], cut = new Set();
  for (let k = 0; k < n; k++) { const from = new Int32Array(count).fill(-1), via = new Int32Array(count), q = [0]; from[0] = 0; let hit = -1;
    for (let h = 0; h < q.length && hit < 0; h++) { const i = q[h]; for (let e = first[i]; e < first[i + 1]; e++) { const t = ET[E[e * el + eT]]; if (t === 'weak' || cut.has(e)) continue; const nm = t === 'internal' ? S[E[e * el + eN]] : ''; if (/part of key .* in WeakMap/.test(nm)) continue; const j = E[e * el + eTo] / nl; if (from[j] >= 0) continue; from[j] = i; via[j] = e; if (aims.has(j)) { hit = j; break; } q.push(j); } }
    if (hit < 0) break; const way = []; for (let j = hit; j !== 0; j = from[j]) way.push(`${edge(via[j])} -> ${name(j)}`); way.reverse(); out.push(way); const mid = way.length; let j = hit; for (let z = 0; z < Math.min(3, mid - 1); z++) j = from[j]; cut.add(via[hit]); cut.add(via[j]); }
  return { aims: aims.size, out };
}
