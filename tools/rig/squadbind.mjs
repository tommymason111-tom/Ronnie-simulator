// Gives a squad member their detailed rig in js/squad.js: def.rig = { on, model, bind }, the bind from their joints in
// tools/rig/chars.json (the ragdoll's parts hinge where the rig's bones do), the rest of the bind (widths) as before.
//   node tools/rig/squadbind.mjs <who>[,<who>...]
import fs from 'node:fs';
const ROOT = new URL('../../', import.meta.url), f = new URL('js/squad.js', ROOT);
const CH = JSON.parse(fs.readFileSync(new URL('tools/rig/chars.json', ROOT), 'utf8'));
let S = fs.readFileSync(f, 'utf8');
const r3 = (v) => Math.round(v * 1000) / 1000, P = (p) => `[${p.map(r3).join(', ')}]`;
for (const who of process.argv[2].split(',')) {
  const J = CH[who].joints, at = S.indexOf(`model: './assets/squad/${who}.glb', modelBody:`);
  if (at < 0) throw new Error('no def for ' + who);
  const eol = S.indexOf('\n', at), line = S.slice(at, eol);
  if (S.slice(eol + 1, eol + 200).includes(`${who}_rig.glb`)) {
    if (!process.argv.includes('--replace')) { console.log(who, 'already has a rig'); continue; }
    // (--replace: drop the old rig line and its comment, then add the new one)
    const re = new RegExp('\\n    // the detailed rig[^\\n]*\\n    rig: \\{ on: true, model: \'\\./assets/squad/' + who + '_rig\\.glb\'[^\\n]*');
    const before = S.length; S = S.slice(0, eol) + S.slice(eol).replace(re, ''); if (S.length === before) throw new Error('could not replace rig line for ' + who);
  }
  const mb = line.match(/bind: \{([^}]*)\}/)[1], keep = {};
  for (const k of ['chestW', 'chestD', 'pelvisW', 'arm', 'leg']) { const m = mb.match(new RegExp(k + ': ([0-9.]+)')); if (m) keep[k] = m[1]; }
  const bind = `sh: ${P(J.shoulder)}, el: ${P(J.elbow)}, ha: ${P(J.tip)}, wr: ${P(J.wrist)}, hipX: ${r3(J.hip[0])}, hipY: ${r3(J.hip[1])}, kneeY: ${r3(J.knee[1])}, kneeZ: ${r3(J.knee[2])}, kneeX: ${r3(J.knee[0])}, ankX: ${r3(J.ankle[0])}, neckY: ${r3(J.head[1])}, topY: ${r3(J.top[1])}, headZ: ${r3(J.head[2])}, zOff: ${r3(J.pelvis[2])}, ` +
    Object.entries(keep).map(([k, v]) => `${k}: ${v}`).join(', ');
  const add = `\n    // the detailed rig (tools/rig: autojoints.py, detail.py; js/rig.js), its bind = the rig's joints (tools/rig/chars.json)\n    rig: { on: true, model: './assets/squad/${who}_rig.glb', bind: { ${bind} } },`;
  S = S.slice(0, eol) + add + S.slice(eol);
  console.log(who, 'rigged');
}
fs.writeFileSync(f, S);
