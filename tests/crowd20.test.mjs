// TWENTY IN A ROOM, on the host's phone (2.31.295): developer mode's test room (?devmp=N fake players, js/fakeplayers.js)
// on an upright phone through the local room server. CROWD=spawn,knock,emote,carry picks parts; FAKES=19 (1 to 19).
//  spawn: THE WHOLE SQUAD at the pub with everyone in: after a few seconds every body's up (animated, its head at a
//         standing height), nobody's lying on the floor. A picture of the crowd from above and behind the host goes to
//         tests/results/crowd20.png (the phone's own shape)
//  knock: everyone knocked flat at once (scenario C), three times: all up again within 4s each time, nobody through the
//         floor, nobody left down
//  emote: everyone emoting at once, each something different, in a crowd round the host (scenario A), twice: a third
//         stopped part-way, a third walking off straight after: nobody left emoting, no props left in the world, all up
//  carry: the host changes the game while some are shot dead in Search & Destroy (a ragdoll for the rest of the round)
//         with red enemy tags: in THE WHOLE SQUAD after it everyone's up, no red IMPOSTER tag, nobody hidden (the
//         owner's room, 2.31.294: people lying on the floor from the start, a red IMPOSTER tag over a bot)
import fs from 'fs';
import path from 'path';
import { launch, newPage, sleep, checker, ROOT } from './lib/game.mjs';
import { startRoomHost } from './lib/roomhost.mjs';
import { pickGame } from './lib/room.mjs';
const ONLY = (process.env.CROWD || 'spawn,knock,emote,carry').split(',');

// every other player's body: its mode, how long it's down for, its head's height over the floor, its tag
const bodies = (p) => p.evaluate(() => [...RS.net.players.values()].map(q => { const a = q.avatar; if (!a || !a.c || !a.c.rag || !a.c.rag.parts) return null; const r = a.c.rag, h = r.parts.head.body.position, fl = (RS.floorAt && RS.floorAt(h.x, h.z)) || 0;
  let low = 9; for (const pt of r.list) { const y = pt.body.position.y - ((RS.floorAt && RS.floorAt(pt.body.position.x, pt.body.position.z)) || 0); if (y < low) low = y; }
  return { n: q.name, m: r.mode, d: +(a.down || 0).toFixed(1), hy: +(h.y - fl).toFixed(2), low: +low.toFixed(2), red: !!a.tagRed, hid: !!(a.impHidden || a.impOff || (r.group && !r.group.visible)) }; }).filter(Boolean));
const up = (x) => x.m === 'anim' && !(x.d > 0) && x.hy > 1.1;
async function room(b, host, n) {
  const p = await newPage(b, { width: 390, height: 844, mobile: true });
  await p.addInitScript(() => { try { sessionStorage.setItem('rs_devmp_ok', '1'); } catch (e) {} });
  await p.goto(`http://game.local/index.html?devmp=${n}&relay=${encodeURIComponent(host.url)}`, { timeout: 240000 });
  await p.waitForFunction((n) => { const m = window.ronnieMP; return m && m.net && m.net.status === 'on' && m.net.players.size === n && [...m.net.players.values()].every(q => q.ready && q.char); }, n, { timeout: 150000, polling: 500 });
  return p;
}
const inGame = (p) => p.waitForFunction(() => { const st = document.getElementById('start'), g = window.RS && document.body.classList.contains('ready') && st && st.classList.contains('gone');
  if (g) { const bt = document.querySelector('#play-flat'); if (bt && bt.offsetParent) bt.click(); } return g && !RS.player.menuLock; }, null, { timeout: 240000, polling: 400 });

export default async function () {
  const C = checker('crowd20'), N = Math.max(1, Math.min(19, Number(process.env.FAKES) || 19)), host = await startRoomHost(), b = await launch();
  try {
    if (ONLY.includes('spawn') || ONLY.includes('knock') || ONLY.includes('emote')) {
      const p = await room(b, host, N); await pickGame(p, 'pub', 'everyone', true); await inGame(p);
      await p.waitForFunction((n) => [...RS.net.players.values()].filter(q => q.avatar && q.avatar.c && q.avatar.c.rag && q.avatar.c.rag.parts).length >= n, N, { timeout: 60000, polling: 500 }).catch(() => {});
      await sleep(6000);
      if (ONLY.includes('spawn')) {
        const B = await bodies(p), downs = B.filter(x => !up(x));
        console.log(`  spawn: ${B.length} bodies, ${B.length - downs.length} stood up`);
        C.ok(B.length === N && !downs.length, `spawn: ${downs.length} of ${B.length} bodies not stood up (${N} fakes): ${JSON.stringify(downs.slice(0, 4))}`);
        // the picture: the fakes stood in a crowd in front of the host (on free floor, rows of four), the host facing them
        await p.evaluate(() => { const nav = RS.room.nav, me = RS.player.head, bots = (window.__fakes && window.__fakes.bots) || []; let k = 0;
          const yaw = RS.player.rig.rotation.y + RS.player.flatYaw, fx = -Math.sin(yaw), fz = -Math.cos(yaw), rx = Math.cos(yaw), rz = -Math.sin(yaw);
          for (const bt of bots) { const row = Math.floor(k / 4), col = k % 4 - 1.5; k++; const x = me.x + fx * (2.2 + row * 0.9) + rx * col * 0.8, z = me.z + fz * (2.2 + row * 0.9) + rz * col * 0.8;
            const i = nav.idx(x, z), j = i >= 0 && nav.free[i] ? i : nav.nearestFree(x, z), c = j >= 0 ? nav.center(j) : null;
            if (c && bt.pos) { bt.pos.x = c.x; bt.pos.z = c.y; bt.path = []; bt.waitT = 60; bt.yaw = Math.atan2(-(me.x - c.x), -(me.z - c.y)); } }
          RS.player.flatPitch = -0.18; });
        await sleep(2500);
        const dir = path.join(ROOT, 'tests/results'); fs.mkdirSync(dir, { recursive: true }); await p.screenshot({ path: path.join(dir, 'crowd20.png') });
      }
      if (ONLY.includes('knock')) {
        await p.evaluate(() => { RS.renderer.render = () => {}; });      // (no pictures: the test machine draws twenty people at a frame or two a second, and the clock's in frames)
        for (let round = 0; round < 3; round++) {
          const k = await p.evaluate(() => { let k = 0; for (const q of RS.net.players.values()) { const a = q.avatar; if (!a || !a.knock) continue; const ang = Math.random() * 6.28, s = 3.6 + Math.random() * 3; a.knock({ x: Math.sin(ang) * s, y: 0, z: Math.cos(ang) * s }, s, null); k++; } return k; });
          let lowest = 9; for (let i = 0; i < 4; i++) { await sleep(500); for (const x of await bodies(p)) lowest = Math.min(lowest, x.low); }
          let B = await bodies(p); for (let i = 0; i < 16 && B.some(x => !up(x)); i++) { await sleep(500); B = await bodies(p); }
          const downs = B.filter(x => !up(x));
          console.log(`  knock ${round + 1}: ${k} knocked, ${B.length - downs.length} of ${B.length} up again, lowest part ${lowest}m`);
          C.ok(k === N && !downs.length, `knock ${round + 1}: ${downs.length} of ${B.length} still down 10s after everyone was knocked flat: ${JSON.stringify(downs.slice(0, 4))}`);
          C.ok(lowest > -0.25, `knock ${round + 1}: a body went through the floor (a part ${lowest}m under it)`);
        }
      }
      if (ONLY.includes('emote')) {
        await p.evaluate(() => { RS.renderer.render = () => {}; });
        // everything an emote puts in the world (emotes.js adding to the scene), to find what's left behind
        await p.evaluate(() => { const sc = RS.scene, add = sc.add; window.__emAdds = []; sc.add = function (...o) { if (/emotes\.js/.test(new Error().stack || '')) window.__emAdds.push(...o); return add.apply(this, o); }; });
        for (let round = 0; round < 2; round++) {
          // everyone at once, in a crowd round the host, each doing something different (their own character's or a default
          // one), with its sounds: a third stop part-way (they walk off: everyone's told, mpsync on_emote x), a third walk
          // off straight after the stop, the rest play it out
          const plan = await p.evaluate(async (round) => { const m = await import('./js/emotes.js'), me = RS.player.head, nav = RS.room.nav, bots = window.__fakes.bots, out = [];
            bots.forEach((bt, k) => { const own = (m.CHAR_EMOTES[bt.char] || []).concat(m.EMOTES), e = own[(k + round * 3) % own.length], a = (k * 2.4) % 6.28, rr = 1.2 + (k % 3) * 0.7;
              const i = nav.nearestFree(me.x + Math.sin(a) * rr, me.z + Math.cos(a) * rr), c = i >= 0 ? nav.center(i) : null;
              if (c && bt.pos) { bt.pos.x = c.x; bt.pos.z = c.y; } bt.path = []; bt.waitT = 60; bt.send({ t: 'emote', e: e.id }); out.push([bt.id, e.id, e.dur, k % 3]); });
            return out; }, round);
          await sleep(1200);
          const kinds = await p.evaluate(() => [...RS.net.players.values()].filter(q => q.avatar && q.avatar.emote && q.avatar.emote.active).length);
          await p.evaluate((plan) => { const bots = window.__fakes.bots; for (const [id, , , g] of plan) { const bt = bots.find(b => b.id === id); if (!bt || g === 2) continue; bt.send({ t: 'emote', x: 1 }); if (g === 1) { bt.waitT = 0; bt.path = []; } } }, plan);
          const longest = Math.max(...plan.map(x => x[2]));
          await sleep(Math.min(14, longest + 1.5) * 1000);
          // (an emote runs on the game's own clock, which crawls with twenty bodies drawn on a slow machine (a frame's step is capped at 0.05s): so wait for the clock to get there, up to 40s more, not just a fixed time on the wall clock)
          for (let k = 0; k < 40 && await p.evaluate(() => [...RS.net.players.values()].some(q => q.avatar && q.avatar.emote && q.avatar.emote.active )); k++) await sleep(1000);
          await p.evaluate(() => { for (const bt of window.__fakes.bots) bt.waitT = Math.min(bt.waitT, 1); });
          const left = await p.evaluate(() => ({ on: [...RS.net.players.values()].filter(q => q.avatar && q.avatar.emote && q.avatar.emote.active).map(q => q.name + ' ' + q.avatar.emote.id),
            props: [...RS.net.players.values()].reduce((n, q) => n + (q.avatar && q.avatar.emote ? Object.keys(q.avatar.emote.props || {}).length : 0), 0),
            inWorld: (() => { const keep = new Set(), sb = RS.mp.selfBody && RS.mp.selfBody(); for (const e of [...[...RS.net.players.values()].map(q => q.avatar && q.avatar.emote), sb && sb.emote, RS.tommy && RS.tommy._ballEm]) { const m = e && e.mh; if (m) { keep.add(m.L.root); keep.add(m.R.root); } }      // (each body's pair of model hands: made once, kept for its next emote, hidden. The game's own Tommy has a pair too, for his FINAL BALL: a random attack landing mid-test made it look like 2 left, 2.31.330)
              return window.__emAdds.filter(o => o.parent && !keep.has(o)).map(o => (o.name || o.type) + (o.visible ? '' : ' (hidden)') + ' ' + o.children.length); })(), made: window.__emAdds.length }));
          const B = await bodies(p), downs = B.filter(x => !up(x)), ids = new Set(plan.map(x => x[1]));
          console.log(`  emote ${round + 1}: ${plan.length} at once (${ids.size} different, ${kinds} playing), ${left.made} things put in the world, ${left.inWorld.length} left; ${B.length - downs.length} of ${B.length} up after`);
          C.ok(kinds >= plan.length - 1, `emote ${round + 1}: only ${kinds} of ${plan.length} bodies started their emote`);
          C.ok(!left.on.length, `emote ${round + 1}: still emoting after the longest one's end (or a stop): ${left.on.slice(0, 4).join(', ')}`);
          C.ok(!left.props && !left.inWorld.length, `emote ${round + 1}: props left behind: ${left.props} held, ${left.inWorld.length} in the world: ${left.inWorld.slice(0, 6).join(', ')}`);
          C.ok(!downs.length, `emote ${round + 1}: ${downs.length} bodies not stood up after: ${JSON.stringify(downs.slice(0, 4))}`);
        }
      }
      C.ok(!p.errors.length, 'spawn/knock/emote: page errors: ' + [...new Set(p.errors)].slice(0, 3).join(' | '));
      await p.context().close();
    }
    if (ONLY.includes('carry')) {
      const n = Math.min(N, 4), p = await room(b, host, n); await pickGame(p, 'pub', 'roam', true); await inGame(p); await sleep(2500);
      await p.evaluate(() => RS.newGame('snd')); await p.waitForFunction(() => RS.director.snd, null, { timeout: 60000 }); await sleep(3000);
      await p.waitForFunction((n) => [...RS.net.players.values()].filter(q => q.avatar && q.avatar.c && q.avatar.c.rag && q.avatar.c.rag.parts).length >= n, n, { timeout: 60000, polling: 500 }).catch(() => {});
      // two shot dead (S&D's own fall: a ragdoll down for the rest of the round), their tags red as enemies' are
      const fell = await p.evaluate(() => [...RS.net.players.keys()].slice(0, 2).map(id => { const ok = RS.director.snd.fall(id, null, 0), a = RS.net.players.get(id).avatar; if (a) a.impRed = true; return ok; }));
      await sleep(2000);
      const mid = await bodies(p); C.ok(fell.every(Boolean) && mid.filter(x => x.m === 'ragdoll').length >= 2, `carry: the two weren't shot down in S&D (${fell}): ${JSON.stringify(mid)}`);
      await p.evaluate(() => RS.newGame('everyone')); await sleep(5000);
      const B = await bodies(p), bad = B.filter(x => !up(x) || x.red || x.hid);
      console.log(`  carry: S&D -> THE WHOLE SQUAD, ${B.length - bad.length} of ${B.length} up with their own tags`);
      C.ok(B.length === n && !bad.length, `carry: after S&D the next game still has ${bad.length} lying down, hidden or red-tagged: ${JSON.stringify(bad)}`);
      C.ok(!p.errors.length, 'carry: page errors: ' + [...new Set(p.errors)].slice(0, 3).join(' | '));
      await p.context().close();
    }
  } finally { await b.close(); await host.close(); }
  return C.fails;
}
