// MAP AUDIT: every multiplayer map checked for things that don't fit together. For each place (PLACE=pub,shop,...;
// default all five):
//   rooms     from the level's own walkable grid (room.nav, split at the doorways, named by room.ambZone)
//   pictures  in every room 8 at eye height (1.6m) turning through 360, and 2 from high corners looking down, on an
//             upright phone (390x844) and a computer (1280x720), from our own cameras on a stepped clock
//   checks    on every piece of the built level (lib/mapaudit_checks.mjs): objects inside each other, poking through
//             walls / floors / ceilings, floating, gaps where pieces should meet, z-fighting faces, and loose things
//             that keep moving or come to rest inside something with physics running 3s
//   report    <out>/<place>/report.json + report.txt (each problem: what, the code that made it, where, how big, a
//             close-up crop_<n>.png), and <out>/<place>_sheet.png: the rooms with problem spots circled, the first
//             run's sheet (BEFORE) next to this one (AFTER; delete <place>_sheet_before.png to start again)
// Fails on any problem not in mapaudit_allow.mjs (meant to be there, with a reason) or mapaudit_known.json (real, found
// and not fixed yet: listed as KNOWN in the report; MAPAUDIT_BASELINE=1 rewrites a place's list from this run, so fix
// what you can first). AUDIT_OUT=dir (default <tmp>/mapaudit), SHOTS=0 skips the room pictures and sheets, CROPS=n
// close-ups at most (default 80).
import fs from 'fs';
import os from 'os';
import path from 'path';
import { launch, startGame, checker } from './lib/game.mjs';
import { auditPage } from './lib/mapaudit.mjs';
import { analyse } from './lib/mapaudit_checks.mjs';
import { ALLOW } from './mapaudit_allow.mjs';

const PLACES = (process.env.PLACE || process.env.PLACES || 'pub,garden,shop,restaurant,bedroom').split(',').filter(Boolean);
const OUT = process.env.AUDIT_OUT || path.join(os.tmpdir(), 'mapaudit'), SHOTS = process.env.SHOTS !== '0', CROPS = +(process.env.CROPS || 80);
const SIZES = [[390, 844], [1280, 720]];
const png = (f, url) => fs.writeFileSync(f, Buffer.from(url.split(',')[1], 'base64'));
const re = (s) => s instanceof RegExp ? s : new RegExp(s);
// known problems: matched by type, the code that made each side (function names and files, no line numbers) and place
const KNOWN_F = new URL('./mapaudit_known.json', import.meta.url), KNOWN = fs.existsSync(KNOWN_F) ? JSON.parse(fs.readFileSync(KNOWN_F)) : {};
const sig = (w) => (w || '').replace(/:\d+/g, '');
const keyOf = (q) => [q.type + (q.what ? '/' + q.what : ''), sig(q.a.where), sig(q.b && q.b.where), ...q.at.map(v => Math.round(v * 5) / 5)];
export function known(place, q) { const k = keyOf(q); return (KNOWN[place] || []).some(e => e[0] === k[0] && e[1] === k[1] && e[2] === k[2] && Math.hypot(e[3] - k[3], e[4] - k[4], e[5] - k[5]) < 0.35); }
export function allowed(place, p) {
  return ALLOW.find(a => (!a.place || a.place === place) && (!a.type || a.type === p.type || (Array.isArray(a.type) && a.type.includes(p.type)))
    && (!a.a || re(a.a).test(p.a.where) || (p.b && a.either && re(a.a).test(p.b.where))) && (!a.b || (p.b && (re(a.b).test(p.b.where) || (a.either && re(a.b).test(p.a.where)))))
    && (!a.near || Math.hypot(p.at[0] - a.near[0], p.at[1] - a.near[1], p.at[2] - a.near[2]) < (a.near[3] || 0.5)) && (!a.max || p.size <= a.max));
}

export default async function () {
  const C = checker('mapaudit'), b = await launch();
  try {
    for (const place of PLACES) {
      const t0 = Date.now(), dir = path.join(OUT, place); fs.mkdirSync(dir, { recursive: true });
      for (const f of fs.readdirSync(dir)) if (/\.(png|json|txt)$/.test(f)) fs.unlinkSync(path.join(dir, f));
      const p = await auditPage(b, { width: 390, height: 844, mobile: true });
      await startGame(p, { place, mode: 'roam' });
      const d = await p.evaluate(() => { RS.renderer.setAnimationLoop(null); RS.sim(0.5); const d = MapAudit.dump(); d.rooms = MapAudit.rooms(); return d; });
      const jit = await p.evaluate(() => MapAudit.jitter(3));
      const res = analyse(d, { jitter: jit });
      const probs = res.problems.filter(q => q.seen).sort((x, y) => (x.type > y.type) - (x.type < y.type) || y.size - x.size);
      probs.forEach((q, i) => { q.id = i; const a = allowed(place, q); if (a) q.allowed = a.why; else if (known(place, q)) q.known = true; });
      if (process.env.MAPAUDIT_BASELINE === '1') { KNOWN[place] = probs.filter(q => !q.allowed).map(keyOf); for (const q of probs) if (!q.allowed) q.known = true; fs.writeFileSync(KNOWN_F, '{\n' + Object.keys(KNOWN).sort().map(k => `${JSON.stringify(k)}: [\n${KNOWN[k].map(e => '  ' + JSON.stringify(e)).join(',\n')}\n]`).join(',\n') + '\n}\n'); }
      const bad = probs.filter(q => !q.allowed && !q.known);
      // close-ups: every failing one first, then allowed ones, up to CROPS
      const crop = [...bad, ...probs.filter(q => q.known), ...probs.filter(q => q.allowed)].slice(0, CROPS);
      for (let i = 0; i < crop.length; i += 10) { const urls = await p.evaluate((L) => MapAudit.crops(L, 320), crop.slice(i, i + 10)); urls.forEach((u, k) => { const q = crop[i + k]; q.crop = `crop_${q.id}.png`; png(path.join(dir, q.crop), u); }); }
      // the rooms
      if (SHOTS) {
        const cells = [];
        for (const r of d.rooms) {
          const fy = await p.evaluate(([x, z]) => (RS.room.floorAt && RS.room.floorAt(x, z)) || 0, r.c), eye = [r.c[0], fy + 1.6, r.c[1]];
          const views = []; for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; views.push({ p: eye, look: [eye[0] + Math.sin(a), eye[1] - 0.12, eye[2] - Math.cos(a)] }); }
          for (const c of r.corners.slice(0, 2)) { const top = await p.evaluate(([x, z]) => MapAudit.ceilAt(x, z), c); views.push({ p: [c[0], Math.min(top - 0.25, fy + 2.9), c[1]], look: [r.c[0], fy + 0.6, r.c[1]] }); }
          const shots = await p.evaluate(([v, s]) => MapAudit.shoot(v, s), [views, SIZES]);
          shots.forEach((row, n) => row.forEach((u, si) => png(path.join(dir, `${r.name}_${n}${si ? '_pc' : ''}.png`), u)));
          // the sheet: three per room (looking two ways, and a corner from above) with this place's problems circled
          for (const n of [0, 4, 8]) {
            const vw = views[n], uv = await p.evaluate(([vw, pts]) => MapAudit.project(vw, 390, 844, pts), [vw, probs.map(q => q.at)]);
            cells.push({ url: shots[n][0], label: `${r.name} ${n}`, circles: uv.map((t, i) => t && [t[0], t[1], probs[i].allowed ? '#ffd400' : probs[i].known ? '#ff8c00' : '#ff2bd6']).filter(Boolean) });
          }
        }
        if (cells.length) {
          const nk = probs.filter(q => q.known).length, title = `${place}: ${bad.length} failing, ${nk} known, ${probs.length - bad.length - nk} allowed (${new Date().toISOString().slice(0, 16)})`;
          const now = await p.evaluate(([c, t]) => MapAudit.sheet(c, { cols: 6, cw: 130, ch: 281, title: t }), [cells, title]);
          const before = path.join(OUT, `${place}_sheet_before.png`);
          if (!fs.existsSync(before)) png(before, now);
          const pair = await p.evaluate(([a, c]) => MapAudit.pair(a, c), ['data:image/png;base64,' + fs.readFileSync(before).toString('base64'), now]);
          png(path.join(OUT, `${place}_sheet.png`), pair);
        }
      }
      // the report
      const counts = {}; for (const q of probs) { const k = q.type + (q.allowed ? ' (allowed)' : q.known ? ' (known)' : ''); counts[k] = (counts[k] || 0) + 1; }
      const rep = { place, secs: Math.round((Date.now() - t0) / 1000), pieces: res.pieces, objects: res.objects, rooms: d.rooms.map(r => r.name), counts, jitter: { tracked: jit.n, moving: jit.moving.length }, problems: probs };
      fs.writeFileSync(path.join(dir, 'report.json'), JSON.stringify(rep, null, 1));
      const line = (q) => `#${q.id} ${q.type}${q.what ? '/' + q.what : ''} ${(q.size * (q.type === 'zfight' ? 1e4 : 100)).toFixed(1)}${q.type === 'zfight' ? 'cm2' : 'cm'} at ${q.at.join(',')} (${q.dist}m from eyes)\n    ${q.a.where}${q.b ? '\n    vs ' + q.b.where : ''}${q.crop ? '\n    ' + q.crop : ''}${q.allowed ? '\n    allowed: ' + q.allowed : ''}${q.known ? '\n    known (mapaudit_known.json)' : ''}`;
      fs.writeFileSync(path.join(dir, 'report.txt'), `MAP AUDIT ${place}: ${res.pieces} pieces, ${res.objects} objects, rooms ${rep.rooms.join(' ')}\n${JSON.stringify(counts)}\n\nFAILING\n${bad.map(line).join('\n')}\n\nKNOWN (not fixed yet)\n${probs.filter(q => q.known).map(line).join('\n')}\n\nALLOWED\n${probs.filter(q => q.allowed).map(line).join('\n')}\n`);
      console.log(`mapaudit ${place}: ${bad.length} failing, ${probs.filter(q => q.known).length} known, ${probs.filter(q => q.allowed).length} allowed, ${rep.secs}s; ${dir}/report.txt`);
      for (const q of bad.slice(0, 25)) C.ok(false, `${place} ${line(q).split('\n').slice(0, 3).join(' ').replace(/\s+/g, ' ')}`);
      if (bad.length > 25) C.ok(false, `${place}: ...and ${bad.length - 25} more (${dir}/report.txt)`);
      C.ok(p.errors.length === 0, `${place} page errors: ` + p.errors.slice(0, 3).join(' | '));
      await p.context().close();
    }
  } finally { await b.close(); }
  return C.fails;
}
