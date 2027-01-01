// HOW MUCH AN EMOTE MOVES (the owner, 31 December 2026: every emote "the same amount of animation" as the four everybody has): node moved.mjs <folder made by body.py> <emote[,emote...]>
// Each picture's turn of his hips, chest, head, arms and legs, added up. Prints for each: degrees a second, the body on its own (hips, chest, head, legs), how much of the time he's as good as
// still, how many times a foot's lifted and put down, how far his weight travels (cm), and the longest he's still for (s).
import { emoteRoom } from './room.mjs';
const [dir, ids] = process.argv.slice(2), { b, p } = await emoteRoom(dir, { W: 200, H: 240 });
for (const id of ids.split(',')) { const m = await p.evaluate(async (id) => { const r = EM.r, T = RS.THREE, BODY = ['pelvis', 'chest', 'head', 'uLegL', 'uLegR', 'lLegL', 'lLegR'], ARMS = ['uArmL', 'uArmR', 'lArmL', 'lArmR'], ALL = [...BODY, ...ARMS], was = {}; EM.still(60); const dur = EM.start(id), n = Math.round(dur * 30), ft = { L: null, R: null };
  let all = 0, body = 0, quiet = 0, run = 0, long = 0, steps = 0, way = 0, px = null; const G = new T.Vector3(), H = new T.Vector3();
  for (const k of ALL) was[k] = r.pose[k].clone();
  for (let i = 0; i < n; i++) { EM.up(); EM.up(); let a = 0, c = 0; for (const k of ALL) { const d = 2 * Math.acos(Math.min(1, Math.abs(was[k].dot(r.pose[k])))) * 180 / Math.PI; was[k].copy(r.pose[k]); a += d; if (BODY.includes(k)) c += d; } all += a; body += c; if (a * 30 < 60) { quiet++; run++; long = Math.max(long, run); } else run = 0;
    EM.bones(); const J = window.__J.J, B = EM.B; r.mesh.updateMatrixWorld(true); for (const S of ['L', 'R']) { const j = J['foot_' + S.toLowerCase()]; if (!j) continue; H.set(...j).applyMatrix4(B.M[B.nm.indexOf('foot_' + S.toLowerCase())]); const up = H.y - j[1]; if (ft[S] == null) ft[S] = false; if (!ft[S] && up > .035) ft[S] = true; else if (ft[S] && up < .024) { ft[S] = false; steps++; } }
    G.set(...J.hips).applyMatrix4(B.M[B.nm.indexOf('hips')]); if (px) way += Math.hypot(G.x - px[0], G.y - px[1], G.z - px[2]); px = [G.x, G.y, G.z]; }
  EM.still(20); return { dur, all: all / dur, body: body / dur, quiet: quiet / n, long: long / 30, steps, way: way * 100 }; }, id);
  console.log(`${id.padEnd(12)} ${m.dur.toFixed(1)} s  ${m.all.toFixed(0).padStart(5)} deg/s  body ${m.body.toFixed(0).padStart(4)}  still ${(m.quiet * 100).toFixed(0).padStart(3)}% (longest ${m.long.toFixed(1)} s)  steps ${m.steps}  weight travels ${m.way.toFixed(0)} cm`); }
await b.close(); process.exit(0);
