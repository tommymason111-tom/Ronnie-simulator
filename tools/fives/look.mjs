// KICK ABOUT, photographed: a match held still at set moments, seen as it's played and close to, with what's drawn counted (draws, triangles).
//   node tools/fives/look.mjs out-dir name [w=390] [h=844] [shots=play,goal,...]      DPR=2, SEED=7, RAIN=1, DUSK=1
// shots: play (30 s in) mid goalend own corner goal roar ball (close, low) boots net celeb behind side crowd up (from high over it) stands
import path from 'path'; import fs from 'fs'; import { fileURLToPath } from 'url';
import { launch, newPage, startGame } from '../../tests/lib/game.mjs';
const [out, name, W = '390', H = '844', list = 'play,far,own,ball,celeb,net'] = process.argv.slice(2), DPR = +process.env.DPR || 2; fs.mkdirSync(out, { recursive: true });
const b = await launch(), p = await newPage(b, { width: +W, height: +H, mobile: +W < 700, dsf: DPR }), F = (f, a) => p.evaluate(f, a), till = (f, t = 60000) => p.waitForFunction(f, null, { timeout: t, polling: 30 });
p.on('console', m => { const t = m.text(); if (/THREE|shader|fives|cage|rror/i.test(t) && !/Failed to load|net::/.test(t)) console.log('  [page]', t.slice(0, 1200)); });
process.env.RS_SEED = process.env.RS_SEED || '7'; const t0 = Date.now(), say = (...a) => console.log(((Date.now() - t0) / 1000).toFixed(1) + 's', ...a);
try {
  await startGame(p, { place: 'cage', mode: 'fives' }); await till(() => RS.director.fives && RS.director.fives.state === 'pick'); await F(() => RS.director.fives.act('kick')); await till(() => RS.director.fives.state === 'match'); say('kicked off');
  await F(async ([rain, dusk]) => { RS.renderer.setAnimationLoop(null); const f = RS.director.fives; window.T3 = await import('three'); window.go = async (n, dt = 1 / 30) => { for (let i = 0; i < n; i++) { RS.sim(dt, dt); if (i % 4 === 0) await new Promise(r => setTimeout(r, 2)); } };
    for (let i = 0; i < 900 && f.match.phase !== 'play'; i++) await go(1); await go(300); if (rain || dusk) f.cage.mood({ rain, dusk }); await new Promise(r => setTimeout(r, 2500));
    window.snap = (eye, at, fov) => { const c = f.cam, R = RS.renderer; if (eye) { c.position.set(...eye); c.lookAt(...at); c.fov = fov || 40; c.updateProjectionMatrix(); c.updateMatrixWorld(true); f.cage.see ? f.cage.see(c, true) : f.cage.eye && f.cage.eye(eye[2]); } R.info.autoReset = false; R.info.reset(); R.setRenderTarget(null); R.render(RS.scene, c); const i = R.info.render, o = { draws: i.calls, tris: i.triangles, tex: R.info.memory.textures, geo: R.info.memory.geometries }; R.info.autoReset = true; return o; };
    // the match put as we want it: the ball here, everybody near it
    window.put = (bx, bz, o = {}) => { const m = f.match, b = m.ball; m.phase = 'play'; b.owner = o.owner ?? -1; Object.assign(b, { x: bx, y: o.y ?? 0.11, z: bz, vx: 0, vy: 0, vz: 0 }); }; }, [!!process.env.RAIN, !!process.env.DUSK]); say('playing');
  const shot = async (n, f, a) => { const r = await F(f, a); const u = await p.evaluate(() => { const c = RS.renderer.domElement; return c.toDataURL('image/png'); }).catch(() => ''); void u; const buf = await F(() => { snapAgain(); return RS.renderer.domElement.toDataURL('image/jpeg', 0.92); }); fs.writeFileSync(path.join(out, `${name}_${n}.jpg`), Buffer.from(buf.split(',')[1], 'base64')); say(n, JSON.stringify(r)); };
  await F(() => { const s = window.snap; window.snap = (...a) => { window.snapAgain = () => s(...a); return s(...a); }; });
  const S = {
    play: () => shot('play', () => snap()),
    hud: async () => { await F(() => snap()); await p.screenshot({ path: path.join(out, name + '_hud.png') }); },
    far: () => shot('far', async () => { const f = RS.director.fives, L = (await import('./js/fives/sim.js')).PITCH.L; put(1.5, -L + 5); f.match.men.forEach(q => { q.z = Math.max(-L + 1, Math.min(L - 1, q.z * 0.5 - L * 0.55)); }); for (let i = 0; i < 60; i++) { f.view.update(1 / 30, f.match, 2); f.cage.room.update(1 / 30); } return snap(); }),
    own: () => shot('own', async () => { const f = RS.director.fives, L = (await import('./js/fives/sim.js')).PITCH.L; put(-2, L - 4); f.match.men.forEach(q => { q.z = Math.max(-L + 1, Math.min(L - 1, q.z * 0.5 + L * 0.6)); }); for (let i = 0; i < 60; i++) { f.view.update(1 / 30, f.match, 2); f.cage.room.update(1 / 30); } return snap(); }),
    ball: () => shot('ball', () => { const f = RS.director.fives, B = f.view.ball; return snap([B.x + 1.1, 0.42, B.z + 1.5], [B.x, 0.14, B.z], 38); }),
    boots: () => shot('boots', () => { const f = RS.director.fives, o = f.view.bodies[2]; return snap([o.x + 1.6, 0.6, o.z + 1.6], [o.x, 0.35, o.z], 36); }),
    celeb: () => shot('celeb', () => { const f = RS.director.fives, o = f.view.bodies[3]; return snap([o.x + 2.8, 1.75, o.z + 3.4], [o.x, 1.0, o.z], 46); }),
    net: () => shot('net', async () => { const L = (await import('./js/fives/sim.js')).PITCH.L; return snap([2.4, 1.6, -L + 5.5], [0, 0.9, -L], 48); }),
    corner: () => shot('corner', async () => { const f = RS.director.fives, { W, L } = (await import('./js/fives/sim.js')).PITCH; f.match.toSet('corner', 0, W, -L); for (let i = 0; i < 40; i++) { f.view.update(1 / 30, f.match, 2); f.match.step(); f.match.step(); f.cage.room.update(1 / 30); } return snap(); }),
    goal: () => shot('goal', async () => { const f = RS.director.fives, L = (await import('./js/fives/sim.js')).PITCH.L; put(0.6, -L + 5, { y: 0.4 }); f.match.men.forEach((q, i) => { if (!q.keeper) q.x = i < 6 ? -3 - i : 4 + i % 6; }); { const k = f.match.men.find(q => q.side === 1 && q.keeper); k.x = 5; k.z = -L + 6; } Object.assign(f.match.ball, { vx: 2, vz: -20, vy: 4 }); f.match.last = 2; for (let i = 0; i < 14; i++) { const e = f.match.step(); f.view.update(1 / 60, f.match, 2); f.view.events(e || []); f.cage.room.update(1 / 60); } return snap([2.6, 1.7, -L + 4.6], [0.3, 1.1, -L], 50); }),
    roar: () => shot('roar', async () => { const f = RS.director.fives, L = (await import('./js/fives/sim.js')).PITCH.L; f.cage.roar(0); for (let i = 0; i < 45; i++) f.cage.room.update(1 / 30); return snap([4, 2.2, L - 9], [0, 2.4, L + 3], 44); }),
    pens: () => shot('pens', async () => { RS.director.fives.match.toPens(); await go(45); return snap(); }),
    replay: async () => { await S.goal(); for (const [n, k] of [['replay1', 70], ['replay2', 45], ['replay3', 60]]) await shot(n, async (k) => { await go(k); return snap(); }, k); },
    full: async () => { await F(() => { const m = RS.director.fives.match; m.score[0] = 3; m.score[1] = 2; m.half = 2; m.over(0); }); for (const [n, k] of [['full1', 30], ['full2', 90]]) await shot(n, async (k) => { await go(k); return snap(); }, k); },
    side: () => shot('side', async () => { const { W, L } = (await import('./js/fives/sim.js')).PITCH; return snap([W + 11, 9, 0], [0, 0.5, 0], 40); }),
    end: () => shot('end', async () => { const { W, L } = (await import('./js/fives/sim.js')).PITCH; return snap([0, 5, L * 0.4], [0, 2.2, -L - 2], 55); }),
    up: () => shot('up', async () => { const { W, L } = (await import('./js/fives/sim.js')).PITCH; return snap([W + 22, 26, L + 20], [0, 0, 0], 52); }),
    stand: () => shot('stand', async () => { const { W, L } = (await import('./js/fives/sim.js')).PITCH; return snap([W - 7, 1.7, 3], [W + 4, 2.2, -5], 50); }),
    fans: () => shot('fans', async () => { const { W, L } = (await import('./js/fives/sim.js')).PITCH; return snap([W - 3, 2.6, -L - 0.5], [W - 9, 1.7, -L - 5], 42); }),
    seats: () => shot('seats', async () => { const { W } = (await import('./js/fives/sim.js')).PITCH; return snap([-W + 1, 3, 4], [-W - 5, 2.6, 7], 42); }),
    stand2: () => shot('stand2', async () => { const { W, L } = (await import('./js/fives/sim.js')).PITCH; return snap([-W + 7, 1.7, -3], [-W - 4, 2.2, 6], 50); }),
  };
  // TOP=1: what each picture's triangles go on
  const top = () => F(() => { const c = RS.director.fives.cam, f = new T3.Frustum().setFromProjectionMatrix(new T3.Matrix4().multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse)), L = []; RS.scene.traverseVisible(o => { if (!o.isMesh || !o.geometry || (o.frustumCulled && !o.isSkinnedMesh && !f.intersectsObject(o))) return; const g = o.geometry, n = Math.min(g.drawRange.count, g.index ? g.index.count : g.attributes.position.count) / 3 * (o.isInstancedMesh ? o.count : g.isInstancedBufferGeometry ? Math.min(g.instanceCount, 1e6) : 1); L.push([Math.round(n), o.name || (o.parent && o.parent.name) || o.type]); }); return L.sort((a, b) => b[0] - a[0]).slice(0, 26).map(x => x.join(' ')).join(', '); });
  for (const k of list.split(',')) if (S[k]) { await S[k](); if (process.env.TOP) say('   ' + await top()); } else say('no shot called ' + k);
} catch (e) { console.log('FAILED', e.message); process.exitCode = 1; } finally { for (const e of p.errors.slice(0, 6)) console.log('  ERROR', String(e).slice(0, 600)); await b.close(); }
