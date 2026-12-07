// EMOTES BUILD NOTHING WHEN THEY START (2.31.310): every body's jointed hands and the props of every emote it can do are
// made beforehand, a millisecond a frame (emotes.js warmEmotes), so a room of twenty starting emotes together doesn't
// stop the host's phone while they're all built (a ~33ms hitch, SIMULATED, in crowd20's emote part). EMOTEWARM=look,crowd
//  look:  a prop made beforehand looks exactly like one made on the spot: a squad member in the pub does each emote with
//         props twice, once with nothing made beforehand and once from the spares, the same moment of it drawn from the
//         same camera: the two pictures match (390x844 phone)
//  crowd: developer mode's test room with FAKES (19) fake players: once everyone's things are made, all of them start
//         an emote at the same moment: no prop and no pair of hands is built then (all from the spares)
import { launch, newPage, startGame, sleep, checker } from './lib/game.mjs';
import { startRoomHost } from './lib/roomhost.mjs';
import { pickGame } from './lib/room.mjs';
const ONLY = (process.env.EMOTEWARM || 'look,crowd').split(',');
const LOOK = ['van', 'guinness', 'wagamama', 'turkey', 'ears', 'slip', 'palace', 'kfc', 'ynwa', 'flip', 'spurs', 'beard'];

export default async function () {
  const C = checker('emotewarm'), b = await launch();
  try {
    if (ONLY.includes('look')) {
      const p = await newPage(b, { width: 390, height: 844, mobile: true });
      await startGame(p, { place: 'pub', mode: 'roam' });
      const r = await p.evaluate(async (LOOK) => {
        RS.renderer.setAnimationLoop(null); const m = await import('./js/emotes.js'), { Character } = await import('./js/character.js'), T = RS.THREE;
        const c = [...Character.ALL].find(x => x.rag && x.rag.mesh && x.rag.handPose && x.rag.pose); if (!c) return { err: 'no squad member' };
        const ep = new m.EmotePlayer(c, RS.scene); ep.char = null;
        const W = 195, H = 422, rt = new T.WebGLRenderTarget(W, H), cam = new T.PerspectiveCamera(50, W / H, 0.05, 50), buf = new Uint8Array(W * H * 4);
        const shot = () => { const h = c.headPos(new T.Vector3()), y = c.rag.yaw; cam.position.set(h.x + Math.sin(y) * 2.6, h.y - 0.2, h.z + Math.cos(y) * 2.6); cam.lookAt(h.x, h.y - 0.6, h.z);
          const top = (o) => { while (o && o.parent && o.parent !== RS.scene) o = o.parent; return o; }, keep = new Set([top(c.rag.mesh), ...Object.values(ep.props)]), off = RS.scene.children.filter(o => o.visible && !o.isLight && !keep.has(o));      // (the body and its props alone: no wall in the way)
          for (const o of off) o.visible = false; RS.renderer.setRenderTarget(rt); RS.renderer.render(RS.scene, cam); for (const o of off) o.visible = true; RS.renderer.readRenderTargetPixels(rt, 0, 0, W, H, buf); RS.renderer.setRenderTarget(null); return buf.slice(); };
        const play = (id) => { ep.start(id); const s = m.emoteStats.built; for (let i = 0; i < 48; i++) { ep.update(1 / 30, false); ep.place(); } const px = shot(), built = m.emoteStats.built - s; for (const k in ep.props) ep.props[k].visible = false; const bare = shot(); ep.stop(); return { px, built, bare }; };
        const out = [];
        for (const id of LOOK) { if (typeof ep[id] !== 'function') { out.push({ id, err: 'no such emote' }); continue; }
          ep.spare = null; ep.warmed = new Set([id]); const cold = play(id);
          ep.warmed = new Set(); ep.char = null; ep.warming = null;
          // (this emote alone made beforehand: as warmEmotes does it)
          { const list = [id]; ep.char = '__test'; m.CHAR_EMOTES.__test = list.map(x => m.emoteInfo(x)); const em = m.EMOTES.splice(0); let n = 0; while (m.warmEmotes(50) && n++ < 400); m.EMOTES.push(...em); delete m.CHAR_EMOTES.__test; ep.char = null; }
          const spares = ep.spare ? ep.spare.size : 0, warm = play(id);
          let diff = 0, lit = 0, seen = 0; for (let i = 0; i < cold.px.length; i += 4) { const d = Math.abs(cold.px[i] - warm.px[i]) + Math.abs(cold.px[i + 1] - warm.px[i + 1]) + Math.abs(cold.px[i + 2] - warm.px[i + 2]); if (d > 24) diff++; if (Math.abs(cold.px[i] - cold.bare[i]) + Math.abs(cold.px[i + 1] - cold.bare[i + 1]) + Math.abs(cold.px[i + 2] - cold.bare[i + 2]) > 24) seen++; if (cold.px[i] + cold.px[i + 1] + cold.px[i + 2] > 0) lit++; }
          out.push({ id, coldBuilt: cold.built, warmBuilt: warm.built, spares, diff, lit, seen }); }
        ep.dispose(); return { out };
      }, LOOK);
      if (r.err) C.ok(false, 'look: ' + r.err);
      else for (const x of r.out) {
        if (x.err) { C.ok(false, `look ${x.id}: ${x.err}`); continue; }
        console.log(`  look ${x.id}: ${x.coldBuilt} props made on the spot, ${x.spares} spares made beforehand, then ${x.warmBuilt} made; the props cover ${x.seen} pixels, ${x.diff} differ`);
        C.ok(!x.coldBuilt || x.seen > 20, `look ${x.id}: its props aren't in the picture (${x.seen} pixels): the check can't see them`);
        C.ok(x.coldBuilt === 0 || x.spares > 0, `look ${x.id}: none of its ${x.coldBuilt} props were made beforehand`);
        C.ok(x.warmBuilt === 0, `look ${x.id}: ${x.warmBuilt} props still made when it started (of ${x.coldBuilt})`);
        C.ok(x.diff <= x.lit * 0.002 + 4, `look ${x.id}: the props made beforehand look different (${x.diff} pixels of ${x.lit})`);
      }
      C.ok(!p.errors.length, 'look: page errors: ' + [...new Set(p.errors)].slice(0, 3).join(' | '));
      await p.context().close();
    }
    if (ONLY.includes('crowd')) {
      const N = Math.max(1, Math.min(19, Number(process.env.FAKES) || 19)), host = await startRoomHost();
      try {
        const p = await newPage(b, { width: 390, height: 844, mobile: true });
        await p.addInitScript(() => { try { sessionStorage.setItem('rs_devmp_ok', '1'); } catch (e) {} });
        await p.goto(`http://game.local/index.html?devmp=${N}&relay=${encodeURIComponent(host.url)}`, { timeout: 240000 });
        await p.waitForFunction((n) => { const m = window.ronnieMP; return m && m.net && m.net.status === 'on' && m.net.players.size === n && [...m.net.players.values()].every(q => q.ready && q.char); }, N, { timeout: 150000, polling: 500 });
        await pickGame(p, 'pub', 'everyone', true);
        await p.waitForFunction(() => { const st = document.getElementById('start'), g = window.RS && document.body.classList.contains('ready') && st && st.classList.contains('gone'); if (g) { const bt = document.querySelector('#play-flat'); if (bt && bt.offsetParent) bt.click(); } return g && !RS.player.menuLock; }, null, { timeout: 240000, polling: 400 });
        await p.waitForFunction((n) => [...RS.net.players.values()].filter(q => q.avatar && q.avatar.c && q.avatar.c.rag && q.avatar.c.rag.mesh).length >= n, N, { timeout: 60000, polling: 500 }).catch(() => {});
        await p.evaluate(() => { RS.renderer.render = () => {}; });      // (no pictures: the test machine draws twenty people at a frame or two a second)
        const ready = await p.waitForFunction(() => RS.emoteStats.ready, null, { timeout: 180000, polling: 500 }).then(() => true, () => false);
        const r = await p.evaluate(async () => { const m = await import('./js/emotes.js'), T = RS.THREE, bots = window.__fakes.bots, S = RS.emoteStats;
          const ids = () => ({ g: new T.BufferGeometry().id, m: new T.MeshBasicMaterial().id });
          let gb = 0, tb = 0, np = 0; const seenT = new Set(), seenG = new Set();      // (what the spares hold: shapes and pictures, MB)
          for (const q of RS.net.players.values()) { const e = q.avatar && q.avatar.emote; if (!e || !e.spare) continue; for (const o of e.spare.values()) { np++; o.traverse(x => { const g = x.geometry; if (g && !seenG.has(g)) { seenG.add(g); for (const a of Object.values(g.attributes)) gb += a.array.byteLength; }
            for (const mt of [].concat(x.material || [])) for (const k of ['map', 'alphaMap', 'emissiveMap']) { const t = mt[k], im = t && t.image; if (im && !seenT.has(t)) { seenT.add(t); tb += (im.width || 0) * (im.height || 0) * 4; } } }); } }
          const mem = { np, geoMB: +(gb / 1048576).toFixed(1), texMB: +(tb / 1048576).toFixed(1) };
          const b0 = ids(); await new Promise(r => setTimeout(r, 2500)); const b1 = ids();      // (what the rest of the game makes in the same time, nobody emoting)
          const s0 = { ...S }, i0 = ids(), plan = [];
          bots.forEach((bt, k) => { const own = (m.CHAR_EMOTES[bt.char] || []).concat(m.EMOTES), e = own[k % own.length]; bt.path = []; bt.waitT = 60; bt.send({ t: 'emote', e: e.id }); plan.push(e.id); });
          await new Promise(r => setTimeout(r, 2500)); const i1 = ids();
          const playing = [...RS.net.players.values()].filter(q => q.avatar && q.avatar.emote && q.avatar.emote.active).length;
          for (const bt of bots) bt.send({ t: 'emote', x: 1 });
          return { mem, plan: new Set(plan).size, playing, built: S.built - s0.built, spare: S.spare - s0.spare, hands: S.hands - s0.hands, geo: i1.g - i0.g - 1, mat: i1.m - i0.m - 1, geoB: b1.g - b0.g - 1, matB: b1.m - b0.m - 1, warmMs: Math.round(S.warmMs) }; });
        console.log(`  crowd: ${N} fakes, everyone's things made beforehand in ${r.warmMs}ms of frames (SIMULATED: ${r.mem.np} spare props, ${r.mem.geoMB}MB of shapes, ${r.mem.texMB}MB of pictures); ${r.playing} start ${r.plan} different emotes together: ${r.spare} props from the spares, ${r.built} props and ${r.hands} pairs of hands built then (the whole game meanwhile made ${r.geo} shapes and ${r.mat} materials; ${r.geoB} and ${r.matB} in the same time before, nobody emoting)`);
        C.ok(ready, 'crowd: the emotes\' hands and props were never all made beforehand (emoteStats.ready)');
        C.ok(r.playing >= N - 1, `crowd: only ${r.playing} of ${N} started their emote`);
        C.ok(r.built === 0 && r.hands === 0, `crowd: ${r.built} props and ${r.hands} pairs of hands were built as ${N} emotes started together`);
        C.ok(!p.errors.length, 'crowd: page errors: ' + [...new Set(p.errors)].slice(0, 3).join(' | '));
        await p.context().close();
      } finally { await host.close(); }
    }
  } finally { await b.close(); }
  return C.fails;
}
