// ELBOWS THAT BEND ROUND (Dylan, Chloe, Alfie, Ronnie; 2026-12-30). Each of them on their own, arms out as they were scanned, both elbows then bent to 100 degrees: the skin from the middle of the upper
// arm to the wrist. No triangle of it pulled out into a long flat plate, no hard edge between two that lay flat, none stretched past what it's made to. (When their arms were thinned the forearms were
// left with a few long triangles and hardly any bones, and past 90 degrees the elbow folded into plates and a spike: cured in their files by tools/rig/armfill.mjs.) And as they were scanned: the file's
// finished hands are the ones used, not made again there and then (assets/squad/<who>_rig.hands and .prep go with the model).
// WHO=a,b only those (anybody in js/squad.js), DEG=100, OLD=<folder>: their <who>_rig.glb, .hands and .prep from there instead. SHOT=<file.png>: the bent arms from two sides, their own skin on
import fs from 'node:fs';
import path from 'node:path';
import { launch, newPage, checker, ROOT } from './lib/game.mjs';
const WHO = (process.env.WHO || 'dylan,chloe,alfie,ronnie').split(','), DEG = +(process.env.DEG || 100), OLD = process.env.OLD, SHOT = process.env.SHOT;
const LONG = 45, FOLD = 75, PULL = 4;      // (how much longer a triangle's side gets, mm; how much sharper two neighbours meet than at rest, degrees; how many times its own length a side is)

// (in the page: one of them made, and their arms measured)
const arms = async ([who, DEG]) => {
  const T = await import('three'), CANNON = await import('cannon-es'), { SquadMember } = await import('./js/squad.js'), st = new T.Scene(), world = new CANNON.World(); world.gravity.set(0, 0, 0);
  const c = new SquadMember(st, { bounds: { x0: -50, x1: 50, y0: 0, y1: 6, z0: -50, z1: 50 }, blockers: [], tables: [], seats: [], spawns: [[0, 0, 0]], tommySpots: [new T.Vector2(0, 0)] }, { world }, who, [0, 0, 0], null), rag = c.rag;
  for (let i = 0; i < 1600 && !(rag.mesh && rag.rig && rag.rig.skin && !rag.building); i++) await new Promise(q => setTimeout(q, 25)); if (!rag.mesh || !rag.rig) return null; await new Promise(q => setTimeout(q, 300));
  rag.setMode('anim'); rag.placeAt(0, 0, 0); rag.lastDt = 0;
  const M = rag.mesh, base = rag.qlod ? rag.qlod.base : M.geometry, P = base.attributes.position, X = base.index.array, v = new T.Vector3(), up = new T.Vector3(0, 1, 0), out = {};
  // (each forearm turned about its elbow the way an elbow goes; hang: the whole arm by their side, for the pictures)
  const put = (a, hang) => { for (const q of rag.list) { q.body.position.set(q.def.center.x, q.def.center.y, q.def.center.z); q.body.quaternion.set(0, 0, 0, 1); }
    for (const [S, sg] of [['L', 1], ['R', -1]]) { const u = rag.parts['uArm' + S], l = rag.parts['lArm' + S], d = rag.handAxes['lArm' + S].wrist.clone().sub(l.def.a).normalize(), now = u.def.dir.angleTo(d), q = new T.Quaternion().setFromAxisAngle(up.clone().addScaledVector(d, -d.y).normalize(), a ? -sg * (a - now) : 0), H = hang ? new T.Quaternion().setFromUnitVectors(u.def.dir, new T.Vector3(sg * 0.42, -0.9, 0.1).normalize()) : new T.Quaternion();
      const set = (p, r, at) => { p.body.position.set(at.x, at.y, at.z); p.body.quaternion.set(r.x, r.y, r.z, r.w); }, el = l.def.a.clone().sub(u.def.a).applyQuaternion(H).add(u.def.a); set(u, H, u.def.center.clone().sub(u.def.a).applyQuaternion(H).add(u.def.a)); q.premultiply(H); set(l, q, l.def.center.clone().sub(l.def.a).applyQuaternion(q).add(el)); if (S === 'L') rag._elbowAt = el; else rag._elbowAtR = el; }
    rag.yaw = 0; rag.sync(); rag.group.updateWorldMatrix(true, true); };
  for (const [S, sg] of [['L', 1], ['R', -1]]) { const el = rag.parts['lArm' + S].def.a, sh = rag.parts['uArm' + S].def.a, d = rag.handAxes['lArm' + S].wrist.clone().sub(el), len = d.length(); d.normalize();
    const on = new Map(), is = (i) => { let k = on.get(i); if (k === undefined) { v.fromBufferAttribute(P, i).sub(el); const t = v.dot(d); on.set(i, k = v.x * sg > -0.5 * Math.abs(el.x - sh.x) && t < len - 0.03 && v.addScaledVector(d, -t).length() < 0.12); } return k; };
    const tris = []; for (let t = 0; t < X.length; t += 3) if (is(X[t]) && is(X[t + 1]) && is(X[t + 2])) tris.push(t); const name = (i) => [P.getX(i), P.getY(i), P.getZ(i)].map(x => Math.round(x * 1e5)).join(), at = (a) => { put(a); const m = new Map(); for (const t of tris) for (let q = 0; q < 3; q++) { const i = X[t + q]; if (!m.has(i)) { v.fromBufferAttribute(P, i); M.applyBoneTransform(i, v); m.set(i, v.clone()); } } return m; };
    const A = at(0), B = at(DEG * Math.PI / 180), side = new Map(), nrm = (m, t) => new T.Vector3().crossVectors(m.get(X[t + 1]).clone().sub(m.get(X[t])), m.get(X[t + 2]).clone().sub(m.get(X[t]))), o = out[S] = { tris: tris.length, long: 0, pull: 0, fold: 0, crook: 0, at: '' }, front = new T.Vector3(0, 0, 1).addScaledVector(d, -d.z).normalize(), where = (i) => { v.fromBufferAttribute(P, i).sub(el); return (v.dot(d) * 1000).toFixed(0); };
    for (const t of tris) for (let q = 0; q < 3; q++) { const a = X[t + q], b = X[t + (q + 1) % 3], l0 = A.get(a).distanceTo(A.get(b)), l1 = B.get(a).distanceTo(B.get(b)); o.long = Math.max(o.long, (l1 - l0) * 1000); if (l0 > 0.003) o.pull = Math.max(o.pull, l1 / l0); const k = [name(a), name(b)].sort().join('|'); (side.get(k) || side.set(k, []).get(k)).push(t); }
    // (two neighbours, both big enough to see: at least 4 mm across at their narrowest. The crook, where the forearm's skin meets the upper arm's with a crease in it, is let off: everybody's has one)
    const wide = (m, t) => { const e = [0, 1, 2].map(q => m.get(X[t + q]).distanceTo(m.get(X[t + (q + 1) % 3]))); return nrm(m, t).length() / Math.max(...e); };
    for (const e of side.values()) { if (e.length !== 2 || Math.min(...e.map(t => wide(B, t))) < 0.004) continue; const [n0, n1] = e.map(t => nrm(A, t)), [m0, m1] = e.map(t => nrm(B, t)), f = (m0.angleTo(m1) - n0.angleTo(n1)) * 180 / Math.PI; if (n0.dot(front) > 0.35 * n0.length() && n1.dot(front) > 0.35 * n1.length()) { o.crook = Math.max(o.crook, f); continue; } if (f > o.fold) { o.fold = f; o.at = where(X[e[0]]); } } }
  window.ARMS = { T, st, rag, put, off() { st.remove(rag.group); c.dispose && c.dispose(); } }; return out;
};
// (their bent arm, from outside and behind, and from the front)
const picture = async ([DEG, W, H]) => {
  const { T, st, rag, put } = ARMS, cv = document.createElement('canvas'), r = new T.WebGLRenderer({ canvas: cv, antialias: true, preserveDrawingBuffer: true }); r.setSize(W, H, false); r.outputColorSpace = T.SRGBColorSpace; r.toneMapping = T.ACESFilmicToneMapping; st.background = new T.Color(0x6a7282);
  const add = (l, x, y, z) => { l.position.set(x, y, z); st.add(l); return l; }, lit = [add(new T.HemisphereLight(0xfff4e8, 0x8a8fa8, 2.2), 0, 1, 0), add(new T.DirectionalLight(0xfff1dc, 2.6), 1.6, 2.7, 3), add(new T.DirectionalLight(0xbfd0ff, 1.6), 1.5, 1.5, -3)];
  put(DEG * Math.PI / 180, true); const out = []; for (const [sg, x, y, z] of [[1, 1.5, 0.15, -1.1], [1, 1.1, 0.35, 1.5], [-1, -1.5, 0.15, -1.1], [-1, -1.1, 0.35, 1.5]]) { const e = sg > 0 ? rag._elbowAt : rag._elbowAtR, cam = new T.PerspectiveCamera(13, W / H, 0.05, 20); cam.position.set(e.x + x, e.y + y, e.z + z); cam.lookAt(e.x, e.y + 0.03, e.z + 0.05); r.render(st, cam); r.render(st, cam); out.push(cv.toDataURL('image/png')); }
  st.remove(...lit); r.dispose(); return out;
};

export default async function () {
  const C = checker('elbows'), b = await launch(), map = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8').match(/<script type="importmap">[\s\S]*?<\/script>/)[0], cells = [];
  try {
    const p = await newPage(b, { width: 390, height: 844, mobile: true }); p.setDefaultTimeout(85000); await p.addInitScript(() => { try { sessionStorage.setItem('rs_rigall', '1'); } catch (e) {} });
    await p.route('http://game.local/__lab.html', r => r.fulfill({ contentType: 'text/html', body: `<!doctype html><html><head>${map}</head><body></body></html>` }));
    if (OLD) await p.route(/assets\/squad\/\w+_rig\.(glb|hands|prep)/, r => { const f = path.join(OLD, r.request().url().match(/\w+_rig\.(glb|hands|prep)/)[0]); return fs.existsSync(f) ? r.fulfill({ body: fs.readFileSync(f), contentType: 'application/octet-stream' }) : r.fallback(); });
    await p.goto('http://game.local/__lab.html');
    for (const who of WHO) {
      const o = await p.evaluate(arms, [who, DEG]); if (!o) { C.ok(false, `${who} didn't come`); continue; }
      for (const S of ['L', 'R']) { const a = o[S], w = `${who}'s ${S === 'L' ? 'left' : 'right'} arm`; C.ok(a.tris > 100, `${w}: ${a.tris} triangles looked at`); C.ok(a.long < LONG, `${w} at ${DEG} degrees: a triangle's side pulled ${a.long.toFixed(0)} mm longer`); C.ok(a.fold < FOLD, `${w} at ${DEG} degrees: a hard edge ${a.at} mm down the forearm, ${a.fold.toFixed(0)} degrees sharper than at rest`); C.ok(a.pull < PULL, `${w} at ${DEG} degrees: a triangle's side pulled to ${a.pull.toFixed(1)} times its length`); }
      console.log(`  ${who} at ${DEG} degrees: ` + ['L', 'R'].map(S => `${S} pulled ${o[S].long.toFixed(0)} mm longer at most, hardest edge ${o[S].fold.toFixed(0)} (the crook's ${o[S].crook.toFixed(0)}), x${o[S].pull.toFixed(1)}`).join('; '));
      if (SHOT) cells.push(...(await p.evaluate(picture, [DEG, 330, 300])).map((u, i) => [`${who} ${['left', 'left', 'right', 'right'][i]}`, u])); await p.evaluate(() => ARMS.off());
    }
    C.ok(!p.errors.length, p.errors.slice(0, 3).join('; ')); await p.close();
    if (SHOT) { const q = await b.newPage(); await q.setViewportSize({ width: 1320, height: 300 * WHO.length }); await q.setContent(`<body style="margin:0;display:grid;grid-template-columns:repeat(4,330px)">${cells.map(([n, u]) => `<div style="position:relative;height:300px"><img src="${u}"><b style="position:absolute;left:4px;top:2px;font:12px Arial;color:#fff">${n}</b></div>`).join('')}</body>`); await q.screenshot({ path: SHOT }); }
  } finally { await b.close(); }
  return C.fails;
}
