// MAP AUDIT: every map checked 30 ways for things that aren't right. For each place (PLACE=pub,shop,...; default all
// five; the bedroom is off the map picker, so it's a report only and never fails):
//   rooms     from the level's own walkable grid (room.nav, split at the doorways, named by room.ambZone)
//   pictures  in every room 8 at eye height (1.6m) turning through 360, and 2 from high corners looking down, on an
//             upright phone (390x844) and a computer (1280x720); and a grid of eye-height spots over the whole map
//             (plus high and low ones) each looking 6 ways on the phone, and spots in a Quest headset (IWER) looking 4
//             ways. The grid's pictures feed the picture checks (dark, perf, void, vr); a sample is saved to look at
//   the fit checks (lib/mapaudit_checks.mjs) on every piece of the built level: overlap, through / into walls and
//             floors, float, gap, zfight, buried (lying just on a pulled-forward floor), grass indoors, jitter (loose things that keep moving or rest inside something)
//   the probe checks (lib/mapaudit_probe.mjs CHECKS): rays from where people really stand through the level's
//             triangles, and what the level says about itself: hole, backface, walkthrough, ghostwall, surface, fall,
//             stuck, spawn, paths, reach, scale, camclip, shadow, lod, light, lid (a ceiling buried), dark, vr, perf, void, dupe, normals,
//             texel, text, brand
//   report    <out>/<place>/report.json + report.txt (each problem: what, the code that made it, where, how big, a
//             close-up crop_<n>.png), <out>/<place>_sheet.png (the rooms with problem spots circled, BEFORE | AFTER) and
//             <out>/<place>_worst.png (close-ups of the worst findings, BEFORE | AFTER; delete the *_before.png files to
//             start again)
// Fails on any problem not in mapaudit_allow.mjs (meant to be there, with a reason) or mapaudit_known.json (real, found
// and not fixed yet: KNOWN in the report). AUDIT_OUT=dir (default <tmp>/mapaudit), SHOTS=0 skips the room pictures and
// sheets, CROPS=n close-ups at most (default 80), CHECK=hole,dark,... runs only those checks (the fit checks are
// overlap,through,into,float,gap,zfight,buried,grass,jitter), VIEWS=0 skips the grid pictures, VRVIEWS=0 the headset's.
// About 3 to 12 minutes a place; not in CI.
import fs from 'fs';
import os from 'os';
import path from 'path';
import { launch, newPage, startGame, checker } from './lib/game.mjs';
import { auditPage } from './lib/mapaudit.mjs';
import { analyse } from './lib/mapaudit_checks.mjs';
import { context, CHECKS, pixelRay } from './lib/mapaudit_probe.mjs';
import { ALLOW } from './mapaudit_allow.mjs';
import { BUDGET } from './perf.test.mjs';

const PLACES = (process.env.PLACE || process.env.PLACES || 'pub,garden,shop,restaurant,bedroom').split(',').filter(Boolean);
const REPORT_ONLY = new Set(['bedroom']);      // (Ronnie's bedroom isn't on the map picker)
const OUT = process.env.AUDIT_OUT || path.join(os.tmpdir(), 'mapaudit'), SHOTS = process.env.SHOTS !== '0', CROPS = +(process.env.CROPS || 80);
const FIT = ['overlap', 'through', 'into', 'float', 'gap', 'zfight', 'buried', 'grass', 'jitter'];
const CHECK = (process.env.CHECK || '').split(',').filter(Boolean), want = (c) => !CHECK.length || CHECK.includes(c);
const VIEWS = process.env.VIEWS !== '0' && ['dark', 'perf', 'void'].some(want), VRVIEWS = process.env.VRVIEWS !== '0' && want('vr');
// (triangles in one phone view: a guard against a jump, set above the heaviest view each place has: the garden's lawn and
// trees 2.6M; the pub from the far end of the restaurant or the car park looking back over all of it, 3.4M of level
// (3.42M at 2.31.224, before the map check's fixes, 3.45M after) and 3.8M with the food on the tables; Lidl down an
// aisle of stock, 3.7M of level (4.0M before the stock was fitted to its shelves) and 4.8M with the food, 2026-12-06)
const TRI_BUDGET = { pub: 4.2e6, shop: 5.3e6 }, TRIS = (place) => TRI_BUDGET[place] || 3e6;
// (draw calls: perf.test.mjs's budget is the start spot's; the grid stands everywhere, so its busiest spot gets 10% more:
// the pub's is 502 from the restaurant's far wall looking back (507 at 2.31.224), against 444 from the start spot)
const DRAWS = (place) => Math.round((BUDGET[place] || 500) * 1.1);
const SIZES = [[390, 844], [1280, 720]];
const png = (f, url) => fs.writeFileSync(f, Buffer.from(url.split(',')[1], 'base64'));
const re = (s) => s instanceof RegExp ? s : new RegExp(s);
// known problems: matched by type, the code that made each side (function names and files, no line numbers) and place
const KNOWN_F = new URL('./mapaudit_known.json', import.meta.url), KNOWN = fs.existsSync(KNOWN_F) ? JSON.parse(fs.readFileSync(KNOWN_F)) : {};
const sig = (w) => (w || '').replace(/:\d+/g, '');
const keyOf = (q) => [q.type + (q.what ? '/' + q.what : ''), sig(q.a.where), sig(q.b && q.b.where), ...q.at.map(v => Math.round(v * 5) / 5)];
export function known(place, q) { const k = keyOf(q); return (KNOWN[place] || []).some(e => e[0] === k[0] && e[1] === k[1] && e[2] === k[2] && Math.hypot(e[3] - k[3], e[4] - k[4], e[5] - k[5]) < 0.35); }
export function allowed(place, p) {
  return ALLOW.find(a => (!a.place || a.place === place) && (!a.type || a.type === p.type || (Array.isArray(a.type) && a.type.includes(p.type))) && (!a.what || re(a.what).test(p.what || '')) && (!a.name || re(a.name).test(p.a.name || ''))
    && (!a.a || re(a.a).test(p.a.where) || (p.b && a.either && re(a.a).test(p.b.where))) && (!a.b || (p.b && (re(a.b).test(p.b.where) || (a.either && re(a.b).test(p.a.where)))))
    && (!a.near || Math.hypot(p.at[0] - a.near[0], p.at[1] - a.near[1], p.at[2] - a.near[2]) < (a.near[3] || 0.5)) && (!a.max || p.size <= a.max));
}
// a phone's view from a spot: yaw a (0 = looking down -z), a little below level
const look = (p, a, pitch = -0.12, d = 1) => [p[0] + Math.sin(a) * Math.cos(pitch) * d, p[1] + Math.sin(pitch) * d, p[2] - Math.cos(a) * Math.cos(pitch) * d];

// the dump's triangles, a slice at a time: one string of a big level's (the shop's 8M triangles, 400MB of base64) is
// more than a page and Node can hold at once on a shared test machine
async function trisOf(p, nf, step = 1 << 22) {
  const out = new Float32Array(nf);
  for (let i = 0; i < nf; i += step) { const b = Uint8Array.prototype.slice.call(Buffer.from(await p.evaluate(([i, n]) => MapAudit.trisPart(i, n), [i, step]), 'base64')); out.set(new Float32Array(b.buffer), i); }
  await p.evaluate(() => MapAudit.dropTris());
  return out;
}

export default async function () {
  const C = checker('mapaudit'), b = await launch();
  try {
    for (const place of PLACES) {
      const t0 = Date.now(), dir = path.join(OUT, place), soft = REPORT_ONLY.has(place), secs = {}, lap = (k, t) => { secs[k] = Math.round((Date.now() - t) / 1000); };
      fs.mkdirSync(path.join(dir, 'views'), { recursive: true });
      for (const d of [dir, path.join(dir, 'views')]) for (const f of fs.readdirSync(d)) if (/\.(png|json|txt)$/.test(f)) fs.unlinkSync(path.join(d, f));
      const p = await auditPage(b, { width: 390, height: 844, mobile: true });
      await startGame(p, { place, mode: 'roam' });
      let t = Date.now();
      const d = await p.evaluate((wf) => { RS.renderer.setAnimationLoop(null); RS.sim(0.5); const d = MapAudit.dump({ withFoliage: wf, parts: true }); d.rooms = MapAudit.rooms(); return d; }, true);
      d.tris = await trisOf(p, d.nf);
      const info = await p.evaluate(() => MapProbe.info()); lap('dump', t);
      const probs0 = [];
      let res = { problems: [], pieces: d.pieces.filter(q => !q.fol).length, objects: 0 }, jit = { n: 0, moving: [] };
      if (FIT.some(want)) { t = Date.now(); jit = await p.evaluate(() => MapAudit.jitter(3)); res = analyse(d, { jitter: jit }); probs0.push(...res.problems.filter(q => q.seen && want(q.type))); lap('fit', t); }
      // ---- what the probe checks need from the page
      t = Date.now(); const X = context(d, info, place); lap('tree', t);
      t = Date.now();
      if (want('texel') || want('text')) info.tex = await p.evaluate(() => MapProbe.tex());
      if (want('brand')) info.texts = await p.evaluate(() => MapProbe.texts());
      if (want('stuck')) {
        // every 0.9m, and every third spot hard up against a footprint
        const pts = X.points(0.9); for (const [x, z] of X.points(0.15)) { const k = X.fineIdx(x, z), nx = X.fine.nx; if ([k - 1, k + 1, k - nx, k + nx].some(q => q >= 0 && !X.ok[q]) && ((Math.round(x / 0.15) + Math.round(z / 0.15)) % 3 === 0)) pts.push([x, z]); }
        info.stuck = []; for (let i = 0; i < pts.length; i += 400) info.stuck.push(...await p.evaluate((q) => MapProbe.stuck(q), pts.slice(i, i + 400)));
      }
      if (want('camclip')) {
        info.emoteCams = await p.evaluate((q) => MapProbe.emoteCams(q), X.points(2.4));
        if (place === 'restaurant') {      // (Date Night's films: its own game)
          const q = await auditPage(b, { width: 390, height: 844, mobile: true }); await startGame(q, { place, mode: 'date' });
          await q.waitForFunction(() => RS.director && RS.director.date, null, { timeout: 30000 }).catch(() => {});
          info.dateCams = await q.evaluate(async () => { RS.renderer.setAnimationLoop(null); RS.sim(3); return MapProbe.dateCams(); }).catch(e => ({ err: e.message }));
          if (q.errors.length) C.ok(false, `${place} date page errors: ` + q.errors.slice(0, 3).join(' | ')); await q.context().close();
        }
      }
      lap('page', t);
      // ---- the grid's pictures: dark corners, phone hot spots, the void
      const views = [];
      // the void's pixels traced: sky through glass, a doorway or overhead is fine, and so is fogged distance; the sky
      // colour where the map has a surface (seen from behind, or not drawn) or below the horizon (past the world's edge) isn't
      const fogFar = info.fog && info.fog.far ? info.fog.far : Infinity;
      X.voidTrace = (v, px, fov = 100, aspect = 390 / 844) => { let bad = 0, und = 0, edge = 0, at = null;
        for (const [u, w] of px || []) { const dd = pixelRay(v.p, v.look, fov, aspect, u, w), h = X.T.ray(v.p[0], v.p[1], v.p[2], dd[0], dd[1], dd[2], 1e4, 1 | 2 | 4 | 8);
          if (h) { if (h.t > fogFar * 0.75 || h.t > info.camera.far * 0.97 || (X.T.pf[h.piece] & 4)) continue; und++; bad++; at = at || [h.x, h.y, h.z]; continue; }
          if (dd[1] < -0.03) { edge++; bad++; at = at || v.p.map((q, k) => q + dd[k] * 20); } }
        return { bad, und, edge, n: (px || []).length, at: at && at.map(q => +q.toFixed(3)) }; };
      if (VIEWS) {
        t = Date.now(); const area = X.reach.reduce((s, v) => s + v, 0) * X.fine.g * X.fine.g, step = Math.max(2.4, Math.sqrt(area / 110));
        for (const [x, z] of X.points(step)) { const e = [x, X.floorAt(x, z) + 1.6, z]; for (let k = 0; k < 6; k++) views.push({ p: e, look: look(e, k * Math.PI / 3 + (Math.round(x + z) % 2) * 0.5), kind: 'eye' }); }
        for (const r of d.rooms) { const f = X.floorAt(r.c[0], r.c[1]); for (const c of r.corners.slice(0, 2)) { const hi = [c[0], f + Math.min(2.9, (X.T.ray(c[0], f + 1.7, c[1], 0, 1, 0, 20) || { t: 9 }).t + 1.45), c[1]]; views.push({ p: hi, look: [r.c[0], f + 0.6, r.c[1]], kind: 'high' }); }
          for (const c of r.corners.slice(2, 4)) { const lo = [c[0], f + 0.5, c[1]]; views.push({ p: lo, look: [r.c[0], f + 0.7, r.c[1]], kind: 'low' }); } }
        const keep = views.map((v, i) => i).filter(i => i % 9 === 0 || views[i].kind !== 'eye'), vres = [];
        for (let i = 0; i < views.length; i += 24) { const part = await p.evaluate(([v, k]) => MapProbe.views(v, { fov: 100, keep: k }), [views.slice(i, i + 24), keep.filter(k => k >= i && k < i + 24).map(k => k - i)]); part.forEach(r => { r.i += i; vres.push(r); }); }
        for (const r of vres) { const v = views[r.i]; v.res = r; if (r.url) { png(path.join(dir, 'views', `${v.kind}_${r.i}.png`), r.url); delete r.url; } }
        const G = () => { const m = new Map(); return { add(k, q) { const o = m.get(k); if (!o) { m.set(k, q); return; } o.n++; if (q.size > o.size) Object.assign(o, { size: q.size, at: q.at, view: q.view, note: q.note }); }, list: () => [...m.values()] }; };
        const dk = G(), pf = G(), vd = G(), A = { name: 'view', where: 'view', piece: '' };
        const hitAt = (v, uv) => { const dd = pixelRay(v.p, v.look, 100, 390 / 844, uv[0], uv[1]), h = X.T.ray(v.p[0], v.p[1], v.p[2], dd[0], dd[1], dd[2], 60, 1 | 2 | 4 | 8); return (h ? [h.x, h.y, h.z] : v.p.map((q, k) => q + dd[k] * 3)).map(q => +q.toFixed(3)); };
        for (const v of views) { const r = v.res; if (!r) continue; const cell = Math.round(v.p[0] / 2) + ',' + Math.round(v.p[2] / 2), base = { n: 1, seen: true, b: null, a: A };
          if (r.darkOf > 0.3 && r.dark > 0.12) dk.add(cell, { ...base, type: 'dark', what: v.kind, at: hitAt(v, r.darkAt || [0.5, 0.5]), size: r.darkOf, view: { p: v.p, look: v.look, fov: 100 }, sev: 6, note: `${(r.darkOf * 100).toFixed(0)}% of the surfaces in view (${(r.dark * 100).toFixed(0)}% of the picture) get almost no light, though they aren't dark themselves` });
          if (r.calls > DRAWS(place) || r.tris > TRIS(place)) pf.add(cell, { ...base, type: 'perf', what: r.calls > DRAWS(place) ? 'draws' : 'triangles', at: v.p, size: +Math.max(r.calls / DRAWS(place), r.tris / TRIS(place)).toFixed(3), view: { p: v.p, look: v.look, fov: 100 }, sev: 5, note: `${r.calls} draw calls (budget ${DRAWS(place)}), ${(r.tris / 1e6).toFixed(2)}M triangles (budget ${(TRIS(place) / 1e6).toFixed(1)}M) from here on a phone` });
          const vt = r.voidFrac > 0.003 ? X.voidTrace(v, r.voidPx) : null; v.voidTrace = vt;
          if (vt && vt.bad >= Math.max(2, vt.n * 0.2)) vd.add(cell, { ...base, type: 'void', what: vt.und >= vt.edge ? 'undrawn' : 'edge', at: vt.at || hitAt(v, [0.5, 0.5]), size: +(r.voidFrac * vt.bad / vt.n).toFixed(4), view: { p: v.p, look: v.look, fov: 100 }, sev: 9, note: `${(r.voidFrac * vt.bad / vt.n * 100).toFixed(1)}% of the picture is the sky colour where the map has ${vt.und >= vt.edge ? 'a surface (seen from behind, or not drawn)' : 'nothing below the horizon (the edge of the world)'}` }); }
        X.darkFound = dk.list(); X.perfFound = pf.list(); X.voidFound = vd.list();
        const top = (k) => vres.reduce((m, r) => Math.max(m, r[k] || 0), 0);
        info.viewStats = { n: vres.length, maxCalls: top('calls'), maxTris: top('tris'), maxDark: top('darkOf'), maxVoid: top('voidFrac') };
        lap('views', t);
      }
      // ---- levels of detail: each drawn near and far from just inside its switch distance, from where you could stand
      if (want('lod')) {
        t = Date.now(); const list = [];
        const lods = (info.lods || []).filter(L => L.levels.length > 1 && L.levels[0].bb).sort((a, b) => (b.levels[0].tri - a.levels[0].tri)).slice(0, 80);
        for (const L of lods) { const ds = L.levels[1].d * (1 - (L.levels[1].h || 0)) - 0.05, c = [(L.levels[0].bb[0] + L.levels[0].bb[3]) / 2, (L.levels[0].bb[1] + L.levels[0].bb[4]) / 2, (L.levels[0].bb[2] + L.levels[0].bb[5]) / 2];
          let eye = null; for (let k = 0; k < 24 && !eye; k++) { const a = k / 24 * Math.PI * 2, B = L.box, sa = Math.sin(a), ca = Math.cos(a);
            // (one measured from a box: from its corner (or side) that way, so the nearest point of it is ds away)
            const x = B ? (sa >= 0 ? B[3] : B[0]) + sa * ds : L.p[0] + sa * ds, z = B ? (ca >= 0 ? B[5] : B[2]) + ca * ds : L.p[2] + ca * ds, i = X.fineIdx(x, z); if (i < 0 || !X.reach[i]) continue; const e = [x, X.floorAt(x, z) + 1.6, z], dd = Math.hypot(c[0] - e[0], c[1] - e[1], c[2] - e[2]); const h = X.T.ray(e[0], e[1], e[2], (c[0] - e[0]) / dd, (c[1] - e[1]) / dd, (c[2] - e[2]) / dd, dd - 0.6); if (!h) eye = e; }
          if (eye) list.push({ id: L.id, eye, at: c, lo: 1, L }); }
        const pops = list.length ? await p.evaluate((q) => MapProbe.lodPop(q), list.map(({ id, eye, at, lo }) => ({ id, eye, at, lo }))) : [];
        X.lodFound = [];
        for (const r of pops) { const q = list.find(x => x.id === r.id), px = r.diff * r.scale * r.scale; if (px > 900 && r.frac > 0.25) X.lodFound.push({ type: 'lod', what: 'pop', a: { name: 'level of detail', where: q.L.where || 'LOD', piece: '' }, b: null, at: q.at.map(v => +v.toFixed(3)), size: +r.frac.toFixed(3), n: 1, seen: true, box: q.L.levels[0].bb, view: { p: q.eye, look: q.at, fov: 100 }, sev: 5, note: `switching to its far shape at ${q.L.levels[1].d}m changes ${(r.frac * 100).toFixed(0)}% of its ${Math.round(r.own * r.scale * r.scale)} pixels on a phone` }); }
        info.lodStats = { lods: (info.lods || []).length, tested: pops.length, worst: pops.reduce((m, r) => Math.max(m, r.frac), 0), top: pops.map(r => ({ ...r, px: Math.round(r.diff * r.scale * r.scale), where: (list.find(x => x.id === r.id).L.where || '').slice(0, 60) })).sort((a, b) => b.px - a.px).slice(0, 4) };
        lap('lod', t);
      }
      // ---- the sun's shadow drawn on and off: lit ground darkened (acne), the ground right by a sun-blocker not (peter-panning)
      if (want('shadow') && info.roomShadows) {
        t = Date.now(); const sun = info.lights.find(L => L.type === 'DirectionalLight' && L.cs), sv = [], meta = [];
        if (sun) { const toSun = sun.dir.map(v => -v);
          for (const [x, z] of X.points(4.5).filter(([x, z]) => !X.indoors(x, z)).slice(0, 30)) { const e = [x, X.floorAt(x, z) + 1.6, z], lk = look(e, (x * 7 + z * 3) % 6, -0.6), px = [], cls = [];
            for (let k = 0; k < 160; k++) { const u = ((k * 37) % 160) / 160 * 0.9 + 0.05, v = 0.35 + ((k * 61) % 160) / 160 * 0.6, dd = pixelRay(e, lk, 70, 390 / 844, u, v), h = X.T.ray(e[0], e[1], e[2], dd[0], dd[1], dd[2], 15, 1 | 8); if (!h) continue;
              const s = X.T.ray(h.x + toSun[0] * 0.02, h.y + toSun[1] * 0.02 + 0.01, h.z + toSun[2] * 0.02, toSun[0], toSun[1], toSun[2], 80, 1 | 2 | 8); px.push([u, v]); cls.push(s ? (s.t < 0.25 ? 'contact' : 'shade') : 'lit'); }
            if (px.length) { sv.push({ p: e, look: lk, px }); meta.push(cls); } } }
        const sres = sv.length ? await p.evaluate((q) => MapProbe.sunTest(q), sv) : []; let lit = 0, litDark = 0, con = 0, conLit = 0;
        sres.forEach((r, i) => r.px.forEach(([on, off], k) => { const c = meta[i][k]; if (off < 0.05) return; if (c === 'lit') { lit++; if (on < off * 0.82) litDark++; } else if (c === 'contact') { con++; if (on > off * 0.95) conLit++; } }));
        X.sunFound = [];
        if (lit > 50 && litDark / lit > 0.1) X.sunFound.push({ type: 'shadow', what: 'acne', a: { name: 'sun', where: sun.where || 'sun', piece: '' }, b: null, at: sun.p, size: +(litDark / lit).toFixed(3), n: 1, seen: true, sev: 7, note: `${(litDark / lit * 100).toFixed(0)}% of the sunlit ground (nothing between it and the sun) is darkened by the shadow map` });
        if (con > 30 && conLit / con > 0.5) X.sunFound.push({ type: 'shadow', what: 'peter-pan', a: { name: 'sun', where: sun.where || 'sun', piece: '' }, b: null, at: sun.p, size: +(conLit / con).toFixed(3), n: 1, seen: true, sev: 7, note: `${(conLit / con * 100).toFixed(0)}% of the ground right next to whatever blocks the sun gets no shadow (it starts away from the object)` });
        info.sunStats = { views: sres.length, lit, litDark, contact: con, contactLit: conLit }; lap('shadow', t);
      }
      // ---- a Quest headset (IWER): its own pictures from spots round the map, 4 ways each
      if (VRVIEWS) {
        t = Date.now(); const q = await newPage(b, { width: 700, height: 500, xr: true }); X.vrFound = [];
        try {
          await q.addInitScript(() => { try { sessionStorage.setItem('rs_dev', '1'); } catch (e) {} });
          await q.goto(`http://game.local/index.html?go=1&place=${place}&mode=roam`, { timeout: 180000 });
          await q.waitForFunction(() => window.RS && document.body.classList.contains('ready'), null, { timeout: 180000 });
          await q.waitForFunction(() => !document.querySelector('#loadscreen.on'), null, { timeout: 120000 }).catch(() => {});
          await q.click('#enter-vr').catch(() => {});
          const inVR = await q.waitForFunction(() => RS.renderer.xr.isPresenting, null, { timeout: 40000 }).then(() => true).catch(() => false);
          C.ok(inVR, `${place}: never got into VR`);
          if (inVR) {
            const pts = X.points(Math.max(3, Math.sqrt(X.reach.reduce((s, v) => s + v, 0) * 0.0225 / 12))).slice(0, 14);
            let n = 0;
            for (const [x, z] of pts) for (let k = 0; k < 4; k++) {
              const a = k * Math.PI / 2 + 0.4;
              await q.evaluate(([x, z, a]) => { const P = RS.player, d = window.xrd; d.quaternion.set(0, Math.sin(a / 2), 0, Math.cos(a / 2)); P.rig.updateMatrixWorld(true); const c = P.camera.getWorldPosition(new RS.THREE.Vector3()); P.rig.position.x += x - c.x; P.rig.position.z += z - c.z; RS.scene.traverse(o => { if (o.isSkinnedMesh) o.visible = false; }); }, [x, z, a]);
              await q.waitForTimeout(350);
              const buf = await q.screenshot(); const url = 'data:image/png;base64,' + buf.toString('base64');
              if (n % 3 === 0) png(path.join(dir, 'views', `vr_${n}.png`), url);
              const st = await p.evaluate(([u, c]) => MapProbe.imgStats(u, c), [url, info.bg ?? info.clear]);
              const cp = await q.evaluate(() => { const c = RS.renderer.xr.getCamera(), T = RS.THREE; return [c.getWorldPosition(new T.Vector3()).toArray(), c.getWorldDirection(new T.Vector3()).toArray()]; });
              const e = cp[0].map(v => +v.toFixed(3)), lk = e.map((v, k) => v + cp[1][k]);
              // (the sky colour in the headset: the same view drawn flat and its void traced, as for the grid's views)
              let vt = null; if (st.voidFrac > 0.003 && X.voidTrace) { const [fr] = await p.evaluate((vw) => MapProbe.views([vw], { w: 350, h: 250, fov: 90, dark: false }), { p: e, look: lk }); vt = X.voidTrace({ p: e, look: lk }, fr.voidPx, 90, 350 / 250); }
              const vbad = vt ? vt.bad >= Math.max(2, vt.n * 0.2) : false;
              // (a black headset picture that's as black drawn flat from the same spot is the place itself, not the headset:
              // the pub's black weatherboarding, dark oak a step away. Only a headset much blacker than the game is its fault)
              let flatBlack = null; if (!vbad && st.black > 0.45) { const [fr] = await p.evaluate((vw) => MapProbe.views([vw], { w: 350, h: 250, fov: 90, dark: false, keep: [0] }), { p: e, look: lk }); if (fr.url) flatBlack = (await p.evaluate(([u, c]) => MapProbe.imgStats(u, c), [fr.url, info.bg ?? info.clear])).black; }
              const vblack = st.black > 0.45 && !(flatBlack !== null && flatBlack >= st.black - 0.15);
              if (vbad || vblack) X.vrFound.push({ type: 'vr', what: vbad ? 'void' : 'black', a: { name: 'headset view', where: 'headset', piece: '' }, b: null, at: e.map(v => +v.toFixed(3)), size: Math.max(st.voidFrac, st.black), n: 1, seen: true, view: { p: e, look: lk, fov: 90 }, sev: 7, note: `in the headset at ${x.toFixed(1)},${z.toFixed(1)}: ${(st.voidFrac * 100).toFixed(1)}% void, ${(st.black * 100).toFixed(0)}% black${flatBlack !== null ? ` (${(flatBlack * 100).toFixed(0)}% drawn flat)` : ''}` });
              n++;
            }
            info.vrStats = { shots: n };
          }
          if (q.errors.length) C.ok(false, `${place} VR page errors: ` + q.errors.slice(0, 3).join(' | '));
        } finally { await q.context().close(); }
        lap('vr', t);
      }
      // ---- the probe checks
      t = Date.now(); const ran = [];
      for (const [name, [, fn]] of Object.entries(CHECKS)) { if (!want(name)) continue; const t1 = Date.now(); const out = fn(X) || []; probs0.push(...out.filter(q => q.seen)); ran.push(name); secs['c_' + name] = Math.round((Date.now() - t1) / 100) / 10; }
      lap('checks', t);
      const probs = probs0.sort((x, y) => (x.type > y.type) - (x.type < y.type) || y.size - x.size);
      probs.forEach((q, i) => { q.id = i; const a = allowed(place, q); if (a) q.allowed = a.why; else if (known(place, q)) q.known = true; });
      const bad = probs.filter(q => !q.allowed && !q.known);
      // close-ups: every failing one first, then known, then allowed, up to CROPS
      const crop = [...bad, ...probs.filter(q => q.known), ...probs.filter(q => q.allowed)].slice(0, CROPS);
      for (let i = 0; i < crop.length; i += 10) { const urls = await p.evaluate((L) => MapAudit.crops(L, 320), crop.slice(i, i + 10)); urls.forEach((u, k) => { const q = crop[i + k]; q.crop = `crop_${q.id}.png`; png(path.join(dir, q.crop), u); }); }
      // the rooms
      if (SHOTS) {
        t = Date.now(); const cells = [];
        for (const r of d.rooms) {
          const fy = await p.evaluate(([x, z]) => (RS.room.floorAt && RS.room.floorAt(x, z)) || 0, r.c), eye = [r.c[0], fy + 1.6, r.c[1]];
          const vws = []; for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; vws.push({ p: eye, look: [eye[0] + Math.sin(a), eye[1] - 0.12, eye[2] - Math.cos(a)] }); }
          for (const c of r.corners.slice(0, 2)) { const top = await p.evaluate(([x, z]) => MapAudit.ceilAt(x, z), c); vws.push({ p: [c[0], Math.min(top - 0.25, fy + 2.9), c[1]], look: [r.c[0], fy + 0.6, r.c[1]] }); }
          const shots = await p.evaluate(([v, s]) => MapAudit.shoot(v, s), [vws, SIZES]);
          shots.forEach((row, n) => row.forEach((u, si) => png(path.join(dir, `${r.name}_${n}${si ? '_pc' : ''}.png`), u)));
          for (const n of [0, 4, 8]) {
            const vw = vws[n], uv = await p.evaluate(([vw, pts]) => MapAudit.project(vw, 390, 844, pts), [vw, probs.map(q => q.at)]);
            cells.push({ url: shots[n][0], label: `${r.name} ${n}`, circles: uv.map((t, i) => t && [t[0], t[1], probs[i].allowed ? '#ffd400' : probs[i].known ? '#ff8c00' : '#ff2bd6']).filter(Boolean) });
          }
        }
        const nk = probs.filter(q => q.known).length, title = `${place}: ${bad.length} failing, ${nk} known, ${probs.length - bad.length - nk} allowed (${new Date().toISOString().slice(0, 16)})`;
        const sheet = async (name, cellList, opt) => {
          const now = await p.evaluate(([c, o]) => MapAudit.sheet(c, o), [cellList, opt]), before = path.join(OUT, `${place}_${name}_before.png`);
          if (!fs.existsSync(before)) png(before, now);
          png(path.join(OUT, `${place}_${name}.png`), await p.evaluate(([a, c]) => MapAudit.pair(a, c), ['data:image/png;base64,' + fs.readFileSync(before).toString('base64'), now]));
        };
        if (cells.length) await sheet('sheet', cells, { cols: 6, cw: 130, ch: 281, title });
        // the worst findings: failing first, the most serious kinds first (at most 3 of a kind); allowed ones too, so the
        // sheet never runs dry
        const worst = [...bad, ...probs.filter(q => q.known), ...probs.filter(q => q.allowed)].sort((x, y) => ((!!x.allowed) - (!!y.allowed)) || ((y.sev || 5) - (x.sev || 5)) || (y.size - x.size));
        const pickW = [], seenT = new Map(); for (const q of worst) { const k = q.type + (q.what || ''); if ((seenT.get(k) || 0) >= 3) continue; seenT.set(k, (seenT.get(k) || 0) + 1); pickW.push(q); if (pickW.length >= 16) break; }
        if (pickW.length) {
          const urls = []; for (let i = 0; i < pickW.length; i += 8) urls.push(...await p.evaluate((L) => MapAudit.crops(L, 240), pickW.slice(i, i + 8)));
          await sheet('worst', pickW.map((q, i) => ({ url: urls[i], label: `${q.allowed ? 'ok ' : q.known ? 'KNOWN ' : 'FAIL '}${q.type}${q.what ? '/' + q.what : ''} ${(q.a.name || '').slice(0, 18)}` })), { cols: 4, cw: 240, ch: 240, title: `${place}: worst findings. ${bad.length} failing, ${probs.length - bad.length} allowed/known (${new Date().toISOString().slice(0, 16)})` });
        }
        lap('sheets', t);
      }
      // the report
      const counts = {}; for (const q of probs) { const k = q.type + (q.allowed ? ' (allowed)' : q.known ? ' (known)' : ''); counts[k] = (counts[k] || 0) + 1; }
      const rep = { place, secs: Math.round((Date.now() - t0) / 1000), timing: secs, checks: [...FIT.filter(want), ...ran], pieces: res.pieces, objects: res.objects, rooms: d.rooms.map(r => r.name), counts,
        jitter: { tracked: jit.n, moving: jit.moving.length }, rays: X.rayStats, reach: { cells: X.reach.reduce((s, v) => s + v, 0), m2: +(X.reach.reduce((s, v) => s + v, 0) * 0.0225).toFixed(1) },
        views: { grid: views.length, ...(info.viewStats || {}) }, vr: info.vrStats, lod: info.lodStats, sun: info.sunStats,
        cams: { emote: (info.emoteCams || []).length, date: (info.dateCams && info.dateCams.shots || []).length, dateErr: info.dateCams && info.dateCams.err }, stuck: (info.stuck || []).length, problems: probs };
      fs.writeFileSync(path.join(dir, 'report.json'), JSON.stringify(rep, null, 1));
      const unit = (q) => q.type === 'zfight' || q.type === 'buried' ? (q.size * 1e4).toFixed(1) + 'cm2' : ['overlap', 'through', 'into', 'float', 'gap', 'walkthrough', 'surface', 'camclip', 'scale'].includes(q.type) && q.size < 5 ? (q.size * 100).toFixed(1) + 'cm' : String(q.size);
      const line = (q) => `#${q.id} ${q.type}${q.what ? '/' + q.what : ''} ${unit(q)} at ${q.at.join(',')}${q.dist != null ? ` (${q.dist}m from eyes)` : ''}${q.n > 1 ? ` x${q.n}` : ''}\n    ${q.a.where}${q.b ? '\n    vs ' + q.b.where : ''}${q.note ? '\n    ' + q.note : ''}${q.crop ? '\n    ' + q.crop : ''}${q.allowed ? '\n    allowed: ' + q.allowed : ''}${q.known ? '\n    known (mapaudit_known.json)' : ''}`;
      const ck = rep.checks.map(c => { const f = probs.filter(q => q.type === c && !q.allowed && !q.known).length, o = probs.filter(q => q.type === c && (q.allowed || q.known)).length; return `${c}: ${f}${o ? '+' + o : ''}`; }).join(', ');
      fs.writeFileSync(path.join(dir, 'report.txt'), `MAP AUDIT ${place}${soft ? ' (report only: not on the picker)' : ''}: ${res.pieces} pieces, ${res.objects} objects, rooms ${rep.rooms.join(' ')}\nchecks (failing+allowed): ${ck}\n${JSON.stringify({ rays: rep.rays, reach: rep.reach, views: rep.views, vr: rep.vr, lod: rep.lod, sun: rep.sun, cams: rep.cams, stuck: rep.stuck, timing: secs })}\n\nFAILING\n${bad.map(line).join('\n')}\n\nKNOWN (not fixed yet)\n${probs.filter(q => q.known).map(line).join('\n')}\n\nALLOWED\n${probs.filter(q => q.allowed).map(line).join('\n')}\n`);
      console.log(`mapaudit ${place}${soft ? ' (report only)' : ''}: ${bad.length} failing, ${probs.filter(q => q.known).length} known, ${probs.filter(q => q.allowed).length} allowed, ${rep.secs}s (${Object.entries(secs).filter(([k, v]) => v >= 5 && !k.startsWith('c_')).map(([k, v]) => k + ' ' + v + 's').join(', ')}); ${dir}/report.txt`);
      console.log(`  ${ck}`);
      if (!soft) { for (const q of bad.slice(0, 25)) C.ok(false, `${place} ${line(q).split('\n').slice(0, 3).join(' ').replace(/\s+/g, ' ')}`); if (bad.length > 25) C.ok(false, `${place}: ...and ${bad.length - 25} more (${dir}/report.txt)`); }
      C.ok(p.errors.length === 0, `${place} page errors: ` + p.errors.slice(0, 3).join(' | '));
      await p.context().close();
    }
  } finally { await b.close(); }
  return C.fails;
}
