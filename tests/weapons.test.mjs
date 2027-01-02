// THE WEAPON ASSETS (js/weapons/, docs/WHERE.md "Weapon assets"): every remodelled S&D gun builds at each level of
// detail inside its triangle budget, has no piece floating free of the rest (at any level of detail), no flat face whose triangles miss or overfill its outline, every lathe faces out, carries every named node where the hands and effects expect it (the right hand's
// grip on the old grip spot, so other players' arms still reach it: sndguns.js othersGuns; the muzzle out in front, on the
// bore; the sight above it), keeps the old API (parts, rest, model fields), turns simpler further away (LOD by distance,
// both ways), and the shop's weaponInfo / gunPreview answer for every gun. Then in a real S&D round on an upright phone:
// switching to each remodelled gun builds no new shader (the weapon material is compiled at load: weaponWarmProbe).
import { launch, newPage, startGame, checker } from './lib/game.mjs';

const BUDGET = [16000, 4000, 800];      // (triangles a gun at LOD 0 / 1 / 2)
// THE REBUILT GUNS (js/weapons/baked.js, docs/guns.md): your own and the shop's; near in others' hands; far. Draws a gun; KB a gun's files, and all of theirs
const REBUILT = { tris: [45000, 7000, 900], draws: 5, kb: 800, all: 6144, mb: 9 };

export default async function () {
  const C = checker('weapons'), b = await launch();
  try {
    const p = await newPage(b, { width: 390, height: 844, mobile: true }); await p.addInitScript(() => Object.defineProperty(navigator, 'userAgent', { get: () => 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Mobile Safari/537.36' }));      // (a phone: its pictures are squeezed)
    const errs = []; p.on('pageerror', e => errs.push(e.message));
    await startGame(p, { place: 'pub', mode: 'snd' });
    const r = await p.evaluate(async (only) => {      // (GUNS=scotch,rpg: just those, in a minute or two rather than eight)
      const mine = (l) => l.filter(q => !only.length || only.includes(q)), K = await import('/js/sndkit.js'), A = await import('/js/weapons/asset.js'), T = RS.THREE, out = { guns: {}, info: [] }, BK = await import('/js/weapons/baked.js'), AN0 = await import('/js/weapons/anim.js');
      for (const id of mine(Object.keys(BK.BAKED).filter(i => i !== 'bat'))) await Promise.all([BK.packReady(id, 0), BK.packReady(id, 1)]);
      for (const id of mine(Object.keys(A.WPN))) { await Promise.all([BK.packReady(id, 0), BK.packReady(id, 1)]);      // (again: a big one nobody's holding is let go of after four seconds, baked.js tidyBig)
        const o = out.guns[id] = { tris: [0, 1, 2].map(q => A.wpnGeos(id, q).tris) };
        const g = K.newGun(id), U = g.userData, N = U.nodes; o.nodes = Object.keys(N).filter(k => N[k]); o.byName = o.nodes.every(k => g.getObjectByName(k) === N[k]);
        o.parts = ['body', 'mag', 'act'].filter(k => U.parts[k] && U.parts[k].name === 'part_' + k); o.rest = !!(U.rest && (U.rest.mag || !U.parts.mag)); o.shell = !!U.model.shell;
        // (the spot other players' right hands reach for, sndguns.js othersGuns: on the grip's own axis, within its length)
        { const ax = new T.Vector3(0, 1, 0).applyQuaternion(N.grip_R.quaternion), d = new T.Vector3(0, -0.03, 0.02).sub(N.grip_R.position), al = d.dot(ax); o.grip = Math.sqrt(Math.max(0, d.lengthSq() - al * al)); o.gripAl = Math.abs(al) / ((N.grip_R.userData.h || 0.1) / 2); } o.muzzle = N.muzzle.position.toArray(); o.sight = N.sight.position.toArray();
        o.fields = ['muzzle', 'eject', 'sight', 'fore', 'magAt', 'magDir'].filter(k => U.model[k] && U.model[k].isVector3).length;
        // (a launcher's rocket, a crossbow's bolt sit on the gun: gone once it's fired, back as the next goes in: anim.js)
        if (U.model.shell && U.parts.mag) { const AN = await import('/js/weapons/anim.js'), G = K.GUNS.find(x => x.id === id), st = (mag) => ({ rl: null, cyc: null, lastShot: -9, mag, spinK: 0 });
          AN.poseGun(g, G, st(0), 0); const gone = !U.parts.mag.visible; AN.poseGun(g, G, st(1), 0); o.spent = [gone, U.parts.mag.visible]; }
        // (the level of detail: a camera close, then far, then close again)
        const cam = new T.PerspectiveCamera(60, 390 / 844, 0.01, 100), sc = new T.Scene(); sc.add(g); const lod = [];
        for (const d of [0.5, 30, 0.5]) { cam.position.set(0, 0, d); cam.lookAt(0, 0, 0); cam.updateMatrixWorld(); RS.renderer.render(sc, cam); lod.push(U.lod); }
        o.lod = lod; sc.remove(g);
        // (a rebuilt one: how many draws, how big its files are, and its small parts: back on a shot and home again, held back on empty, the trigger under the finger, the port's cover shut till it's fired)
        if (A.isBaked(id)) { o.baked = true; o.draws = 0; g.traverse(m => { if (m.isMesh) o.draws += Array.isArray(m.material) ? m.material.length : 1; }); o.kb = 0; for (const t of [0, 1]) o.kb += (await (await fetch(`/assets/weapons/${id}_${t}.gun`)).arrayBuffer()).byteLength / 1024;
          g.userData.own = true; const c2 = new T.PerspectiveCamera(60, 1, 0.01, 100), s2 = new T.Scene(); s2.add(g); c2.position.set(0, 0, 0.4); c2.lookAt(0, 0, 0); c2.updateMatrixWorld(); RS.renderer.render(s2, c2); o.own = U.lod; s2.remove(g);
          const G = K.GUNS.find(x => x.id === id), B = U.bones, rb = B.bolt || (B.hammer && B.act), bz = () => rb ? rb.position.z - rb.userData.rest.z : 0, run = (t0, n, st) => { let m = 0; for (let i = 0; i < n; i++) { AN0.poseGun(g, G, { rl: null, cyc: null, spinK: 0, ...st }, t0 + i / 60); m = Math.max(m, bz()); } return m; };
          run(100, 40, { mag: 9, lastShot: -9 }); const shut = B.cover ? B.cover.rotation.z : 1; const back = run(101, 8, { mag: 9, lastShot: 101, trig: true }), tr = B.trigger ? B.trigger.rotation.x : 1; run(101.14, 60, { mag: 9, lastShot: 101 }); const home = bz(), open = B.cover ? B.cover.rotation.z : 0; run(103, 30, { mag: 0, lastShot: 103 }); o.moves = { shut, back, tr, home, open, held: bz() }; o.bolt = !!rb && !G.cycle && G.rtype !== 'cyl'; o.noAct = !U.parts.act;
          // (whatever it has of its own instead: a cylinder, a bow, a tap, barrels. Each part's followed through a shot, and then a whole reload: something has to move, everything comes home, and never a number that isn't one)
          { const L = Object.entries(B).filter(([k]) => k !== 'trigger' && !k.startsWith('loop')), at = () => L.map(([, x]) => [...x.position.toArray(), x.rotation.x, x.rotation.y, x.rotation.z, x.scale.x]), T0 = G.reload + (G.rtype === 'shell' ? 0.65 : 0), rl = (t0) => ({ k: G.rtype === 'bolt' ? 'mag' : G.rtype, t0, T: T0, pre: 0.35, per: G.reload, n: 1, done: 0 });
            const sweep = (t0, T, f) => { const a = at(), m = L.map(() => 0); let bad = null; for (let i = 0; i * 0.02 < T; i++) { const t = t0 + i * 0.02; AN0.poseGun(g, G, { rl: null, cyc: null, spinK: 0, ready: true, mode: G.modes[0], ...f(t) }, t); at().forEach((v, j) => v.forEach((x, k) => { if (!Number.isFinite(x)) bad = L[j][0]; m[j] = Math.max(m[j], Math.abs(x - a[j][k])); })); } return { bad, most: Object.fromEntries(L.map(([k], j) => [k, +m[j].toFixed(3)])) }; };
            sweep(200, 2, () => ({ mag: G.mag, lastShot: -9 })); const shot = sweep(202, 2.5, (t) => ({ mag: G.mag - 1, lastShot: 202, trig: t < 202.1, spinK: id === 'gravy' ? 1 : 0, cyc: G.cycle && t < 202 + G.cycle ? { k: G.rtype === 'bolt' ? 'bolt' : 'pump', t0: 202, T: G.cycle } : null })), load = sweep(205, T0 + 1.5, (t) => ({ mag: t < 205 + T0 * 0.8 ? 0 : G.mag, lastShot: 202, rl: t < 205 + T0 ? rl(205) : null })); o.all = { shot, load }; }
          o.cover = !!B.cover && id !== 'gravy'; o.far = g.userData.model.act === 'slide' ? g.userData.model.actLen * 0.9 : 0.04; } }
      // (nothing floating: every piece's box touches the rest of the gun, at every level of detail: js/weapons/kit.js floating)
      // (and every flat face's triangles fill its outline, no more, no less: a corner rounded tighter than its bevel folded
      // the face's outline over itself, and a hole came out half filled, part of a frame missing: kit.js unfold, Kit.faults)
      { const KT = await import('/js/weapons/kit.js'), GN = await import('/js/weapons/guns.js'); KT.Kit.debug = true; out.float = []; out.faces = [];
        for (const id of mine(Object.keys(A.WPN))) for (const q of [0, 1, 2]) { KT.Kit.faults = []; const k = new KT.Kit(q, 0.5); GN.WPN[id].build(k); for (const g of KT.floating(k.pieces)) out.float.push(`${id} LOD${q}: ${g.map(p => `${p.part} (guns.js:${p.line}, ${p.s})`).join(', ')}`);
          for (const f of KT.Kit.faults) out.faces.push(`${id} LOD${q}: ${f}`); }
        // (what the launchers and the crossbow fire, as it flies: the same checks, and it's there, nose at the origin, down -z)
        out.rounds = {}; for (const id of Object.keys(A.WPN)) { if (!GN.WPN[id].round) continue; KT.Kit.faults = []; const k = new KT.Kit(0, 0.5); GN.WPN[id].round(k);
          for (const g of KT.floating(k.pieces)) out.float.push(`${id} round: ${g.map(p => `${p.part} (guns.js:${p.line}, ${p.s})`).join(', ')}`); for (const f of KT.Kit.faults) out.faces.push(`${id} round: ${f}`);
          const rg = A.wpnRound(id); out.rounds[id] = rg ? [rg.index ? rg.index.count / 3 : 0, +rg.boundingBox.min.z.toFixed(4), +rg.userData.len.toFixed(3)] : null; }
        // (the S&D items made the same way, js/weapons/items.js: THE VINDALOO and the laptop, at every level of detail)
        const IT = await import('/js/weapons/items.js'); out.items = {};
        for (const id of Object.keys(IT.ITEM)) { out.items[id] = []; for (const q of [0, 1, 2]) { KT.Kit.faults = []; const k = new KT.Kit(q, 0.5); IT.ITEM[id].build(k); out.items[id].push(Math.round(k.tris));
          for (const g of KT.floating(k.pieces)) out.float.push(`${id} LOD${q}: ${g.map(p => `${p.part} (items.js:${p.line}, ${p.s})`).join(', ')}`); for (const f of KT.Kit.faults) out.faces.push(`${id} LOD${q}: ${f}`); } }
        KT.Kit.debug = false; }
      // (every lathe faces out whichever way its profile runs: drawn back to front, one came out inside out, lit from the
      // wrong side with its near side culled: the shotgun's pump, its magazine tube, the rifles' buffer tubes. 2.31.347)
      { const KT = await import('/js/weapons/kit.js'); out.lathe = [];
        for (const [name, prof] of [['front to back', [[0, -0.1], [0.01, -0.1], [0.01, 0], [0, 0]]], ['back to front', [[0, 0], [0.01, 0], [0.01, -0.1], [0, -0.1]]], ['a band, back to front', [[0.01, 0], [0.01, -0.1]]]]) {
          const g = KT.lathe(prof, { n: 12 }), P = g.attributes.position, N = g.attributes.normal; let n = 0, bad = 0;
          for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), r = Math.hypot(x, y), nr = (N.getX(i) * x + N.getY(i) * y) / Math.max(r, 1e-9); if (r < 0.0099 || Math.abs(nr) < 0.5) continue; n++; if (nr < 0) bad++; }      // (the side's normals, not the ends')
          out.lathe.push([name, n, bad]); } }
      for (const G of K.GUNS) { const i = K.weaponInfo(G.id), pv = K.gunPreview(G.id); out.info.push([G.id, i && i.stats.length, i && i.stats.every(s => isFinite(s.value) && s.bar >= 0 && s.bar <= 1), pv && pv.radius > 0.05]); pv.dispose(); }
      // in the round: get each one out
      RS.renderer.setAnimationLoop(null); const s = RS.director.snd; s.startT = 0;
      for (let i = 0; i < 200 && s.phase !== 'live'; i++) { RS.sim(1 / 30); if (s.phase === 'buy') { s.closePicker && s.closePicker(); s.H.ends = s.clock; } }
      for (let i = 0; i < 10; i++) RS.sim(1 / 30); RS.draw(); out.built = [];
      for (const id of mine(Object.keys(A.WPN))) { const p0 = RS.renderer.info.programs.length; s.loadGun(id); s.my.drawEnd = 0; for (let i = 0; i < 6; i++) RS.sim(1 / 30); RS.draw(); out.built.push([id, s.my.gun, RS.renderer.info.programs.length - p0]); }
      // (a rebuilt one's pictures on a phone: squeezed, the big ones only while it's yours)
      out.chip = {}; s.botsFrozen = true; s.H.ends = s.clock + 9999; for (const id of mine(Object.keys(BK.BAKED).filter(i => i !== 'bat'))) { s.mine().alive = true; s.mine().hp = 1e6; /* (shot by a bot while it waited, there was no gun in your hands to look at) */ s.loadGun(id); for (let i = 0; i < 400 && !(BK.pack(id, 0) && BK.pack(id, 0).skin.tex.every(t => t.userData.small !== undefined)); i++) { RS.sim(1 / 30); await new Promise(f => setTimeout(f, 100)); } RS.sim(1 / 30); RS.draw();
        const c = out.chip[id] = { mb: 0, pics: [], big: !!(s.vGun && s.vGun.userData.lod === 0 && BK.pack(id, 0)), why: [s.mine().alive, s.phase, s.my.gun, s.vGun && s.vGun.userData.lod, !!BK.pack(id, 0)] }; for (const t of [0, 1]) { const k = BK.pack(id, t); for (const x of k ? k.skin.tex : []) { const im = x.image, b = im.width * im.height * 4 / 3 * (x.userData.small !== undefined ? 1 : 4) / 1048576; c.mb += b; c.pics.push(`${im.width} ${x.userData.small !== undefined ? 'squeezed' : 'plain'}`); } }
        s.loadGun(id === 'mustard' ? 'ketchup' : 'mustard'); BK.BIG.hold.clear(); const k = BK.pack(id, 0); if (k) k.seen = -1e9; BK.tidyBig(0, 0); for (let i = 0; i < 4; i++) RS.sim(1 / 30); RS.draw(); c.after = BK.pack(id, 0) ? 'no' : 'yes'; }
      return out; }, (process.env.GUNS || '').split(',').filter(Boolean));
    let allKb = 0;
    for (const [id, o] of Object.entries(r.guns)) {
      console.log(`  ${id}: triangles ${o.tris.join(' / ')}, nodes ${o.nodes.join(' ')}, the hands' grip spot ${(o.grip * 1000).toFixed(0)}mm off the grip's axis, LOD ${o.lod.join('>')}`);
      o.tris.forEach((t, q) => C.ok(t > 0 && t <= (o.baked ? REBUILT.tris : BUDGET)[q], `${id}: LOD${q} has ${t} triangles (budget ${(o.baked ? REBUILT.tris : BUDGET)[q]})`));
      C.ok(o.tris[0] > o.tris[1] && o.tris[1] > o.tris[2], `${id}: the levels of detail don't get simpler (${o.tris.join(' / ')})`);
      for (const n of ['grip_R', 'grip_L', 'hand_L', 'muzzle', 'eject', 'sight', 'mag']) C.ok(o.nodes.includes(n), `${id}: no ${n} node`);
      C.ok(o.byName, `${id}: a node isn't findable by its name`);
      C.ok(o.parts.length === (o.shell || o.noAct ? 2 : 3) && o.rest, `${id}: the parts aren't part_body/part_mag/part_act (no magazine: a tube-fed gun) with their rest spots (${o.parts})`);
      C.ok(o.fields === 6, `${id}: gunModel lost some of its old fields (${o.fields} of 6)`);
      if (o.spent) C.ok(o.spent[0] && o.spent[1], `${id}: its round (on the gun) isn't gone once fired, or isn't back when loaded (gone ${o.spent[0]}, back ${o.spent[1]})`);
      C.ok(o.grip < 0.012 && o.gripAl < 1, `${id}: where other players' right hands reach (0,-30,20 mm) is ${(o.grip * 1000).toFixed(0)}mm off grip_R's axis (or past its end): sndguns.js othersGuns`);
      C.ok(o.muzzle[2] < -0.1 && Math.abs(o.muzzle[0]) < 0.005, `${id}: the muzzle isn't out in front on the bore (${o.muzzle})`);
      C.ok(o.sight[1] > o.muzzle[1], `${id}: the sight isn't above the bore`);
      if (o.baked) { const m = o.moves; console.log(`    rebuilt: ${o.draws} draws, ${Math.round(o.kb)} KB, its parts ${Object.entries(m).map(([k, v]) => k + ' ' + v.toFixed(3)).join(', ')}`); allKb += o.kb;
        C.ok(o.draws <= REBUILT.draws, `${id}: ${o.draws} draws (limit ${REBUILT.draws})`); C.ok(o.kb <= REBUILT.kb, `${id}: its files are ${Math.round(o.kb)} KB (limit ${REBUILT.kb})`); C.ok(o.own === 0, `${id}: in your own hands it's drawn at quality ${o.own}, not the best`);
        { const A = o.all, ms = Object.entries(A.shot.most).filter(([, v]) => v > 0.002), ml = Object.entries(A.load.most).filter(([, v]) => v > 0.002); console.log(`    with a shot: ${ms.map(([k, v]) => k + ' ' + v).join(', ')}; through a reload: ${ml.map(([k, v]) => k + ' ' + v).join(', ')}`); C.ok(!A.shot.bad && !A.load.bad, `${id}: ${A.shot.bad || A.load.bad} is put nowhere at all (not a number)`); C.ok(ms.length, `${id}: nothing but the trigger moves with a shot`); C.ok(ml.length || o.noAct, `${id}: nothing of its own moves through a reload`); }
        C.ok(!o.bolt || m.back > o.far && m.home < 0.001 && m.held > o.far, `${id}: the bolt (or the slide) doesn't go back with a shot, home after it and stay back on empty (${m.back.toFixed(3)}, ${m.home.toFixed(3)}, ${m.held.toFixed(3)})`); C.ok(Math.abs(m.tr) > 0.1, `${id}: the trigger doesn't move`); C.ok(!o.cover || Math.abs(m.shut) > 1 && Math.abs(m.open) < 0.3, `${id}: the port's cover isn't shut before the first shot and open after (${m.shut.toFixed(2)}, ${m.open.toFixed(2)})`);
        C.ok(o.lod[0] === 1 && o.lod[1] === 2 && o.lod[2] === 1, `${id}: in somebody else's hands the level of detail by distance went ${o.lod.join('>')} (want 1>2>1: the big picture's for your own)`); continue; }
      C.ok(o.lod[0] === 0 && o.lod[1] === 2 && o.lod[2] === 0, `${id}: the level of detail by distance went ${o.lod.join('>')} (want 0>2>0)`);
    }
    C.ok(allKb <= REBUILT.all, `the rebuilt guns' files come to ${Math.round(allKb)} KB (limit ${REBUILT.all})`);
    for (const f of r.float) C.ok(false, `a piece floats, touching nothing else: ${f}`);
    C.ok(r.items.bomb && r.items.bomb[0] < 14000 && r.items.bomb[1] < 6000 && r.items.bomb[2] < 3000 && r.items.laptop[0] < 5000 && r.items.laptop[2] < 1000, `the S&D items' triangles over budget (LOD 0/1/2): ${JSON.stringify(r.items)}`);
    for (const id of ['rpg', 'scotch', 'xbow']) { const o = r.rounds[id]; C.ok(o && o[0] > 50 && o[0] < 4000 && o[1] === 0 && o[2] > 0.04, `${id}: what it fires isn't its own round, nose at the origin (tris, nose z, length: ${JSON.stringify(o)})`); }
    C.ok(r.faces.length === 0, `${r.faces.length} flat face(s) whose triangles don't fill their outline: ${r.faces.slice(0, 4).join(' | ')}`);
    for (const [name, n, bad] of r.lathe) C.ok(n > 0 && bad === 0, `a lathe drawn ${name} doesn't face out (${bad} of ${n} side normals point in)`);
    for (const [id, n, ok, pv] of r.info) C.ok(n >= 10 && ok && pv, `${id}: weaponInfo/gunPreview incomplete (stats ${n}, values ok ${ok}, preview ${pv})`);
    for (const [id, m] of Object.entries(r.chip)) { console.log(`  ${id} in your hands: ${m.mb.toFixed(1)} MB of pictures (${m.pics.join(', ')}), its big ones gone ${m.after} once it's put away for good`); C.ok(m.mb <= REBUILT.mb, `${id}: ${m.mb.toFixed(1)} MB of pictures in your hands (limit ${REBUILT.mb})`); C.ok(m.big, `${id}: in your hands it hasn't got its big pictures (${m.why})`); C.ok(m.after === 'yes', `${id}: its big pictures stay when nobody's holding or looking at it`); }
    for (const [id, now, progs] of r.built) { console.log(`  in the round: ${id} out, ${progs} new shaders`); C.ok(now === id, `couldn't get the ${id} out`); C.ok(progs === 0, `getting the ${id} out built ${progs} shader(s) mid-game (weaponWarmProbe)`); }
    C.ok(!errs.length, 'page errors: ' + errs.slice(0, 3).join(' | '));
  } finally { await b.close(); }
  return C.fails;
}
