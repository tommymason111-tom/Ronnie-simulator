// AUTOPILOT for a real game in a multiplayer test (evaluated in the page): plays like a person on a phone, through the
// game's own controls (the same ones the touch stick and buttons drive): walks to places on the level's own walking
// grid (so not through walls), stops, looks about, sets off again; picks food up, eats it, throws some; emotes and
// chats now and then; in a room, now and then gives another player a shove. Seeded, so a run can be replayed.
// window.__ap = { on, log, n: { walks, eats, throws, emotes, chats, punches } }; window.__apStart(seed, opts), __apStop()
(() => {
  if (window.__apStart) return;
  window.__apStart = (seed = 1, o = {}) => {
    const opt = { eat: true, throwFood: true, emote: true, chat: true, punch: true, sprint: true, ...o };
    let s = seed >>> 0; const rnd = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    const A = window.__ap = { on: true, log: [], n: { walks: 0, eats: 0, throws: 0, emotes: 0, chats: 0, punches: 0, grabs: 0 }, path: [], wait: rnd() * 2, act: 2 + rnd() * 3, stuckT: 0, last: null };
    const note = (k) => { A.log.push([Math.round(performance.now()), k]); if (A.log.length > 200) A.log.shift(); };
    const EM = ['griddy', 'sixseven', 'backflip', 'fifa', 'siu', 'legday'];
    const LINES = ['oi oi', 'who ate the last pie', 'come here', 'GG', 'run!', 'lol', 'behind you', 'nice'];
    const tick = (dt) => {
      if (!A.on || !window.RS || !RS.player || !RS.player.flatMode) return;
      const P = RS.player, nav = RS.room && RS.room.nav; if (!P.flatMove) return;
      if (P.menuLock || P.stunned) { P.flatMove = { x: 0, z: 0 }; return; }
      // where to next: a free spot on the walking grid, joined up to where you are
      if (!A.path.length) {
        P.flatMove = { x: 0, z: 0 }; P.sprint = false;
        if ((A.wait -= dt) > 0) { P.flatYaw += Math.sin(performance.now() / 700) * dt * 0.6; }
        else if (nav) { let tries = 0, path = null;
          while (!path && tries++ < 12) { const k = Math.floor(rnd() * nav.free.length); if (!nav.free[k]) continue; const c = nav.center(k); if (Math.hypot(c.x - P.head.x, c.y - P.head.z) < 2) continue; path = nav.path(P.head.x, P.head.z, c.x, c.y); }
          if (path && path.length) { A.path = path.map(v => ({ x: v.x, z: v.y })); A.n.walks++; A.sprint = opt.sprint && rnd() < 0.3; note('walk ' + A.path.length); } else A.wait = 0.5 + rnd(); }
      } else {
        const w = A.path[0], dx = w.x - P.head.x, dz = w.z - P.head.z, d = Math.hypot(dx, dz);
        if (d < 0.35) { A.path.shift(); if (!A.path.length) A.wait = 0.4 + rnd() * 2.5; }
        else { const want = Math.atan2(-dx, -dz) - (P.rig.rotation.y || 0); let dy = want - P.flatYaw; while (dy > Math.PI) dy -= 2 * Math.PI; while (dy < -Math.PI) dy += 2 * Math.PI;
          P.flatYaw += dy * Math.min(1, dt * 8); P.flatMove = { x: 0, z: Math.abs(dy) > 1.2 ? -0.3 : -1 }; P.sprint = !!A.sprint;
          // (not getting anywhere: something in the way, a new plan)
          if (A.last && Math.hypot(P.head.x - A.last.x, P.head.z - A.last.z) < 0.02 * dt * 60) { if ((A.stuckT += dt) > 1.5) { A.path = []; A.stuckT = 0; A.wait = 0.2; note('stuck'); } } else A.stuckT = 0; }
      }
      A.last = { x: P.head.x, z: P.head.z };
      // things to do now and then
      if ((A.act -= dt) > 0) return; A.act = 1.5 + rnd() * 4;
      const r = rnd(), held = P.flatHolder && P.flatHolder.held;
      try {
        if (held && opt.eat && r < 0.55) { P.flatEat && P.flatEat(); A.n.eats++; note('eat'); }
        else if (held && opt.throwFood && r < 0.8) { P.flatThrow && P.flatThrow(4 + rnd() * 8); A.n.throws++; note('throw'); }
        else if (!held && (opt.eat || opt.throwFood) && r < 0.6 && P.flatGrab) { const it = (RS.items.items || []).filter(x => !x.dead && !x.heldBy && !x.def.prop && x.pos.distanceTo(P.head) < 2.2).sort((a, b) => a.pos.distanceTo(P.head) - b.pos.distanceTo(P.head))[0]; if (it) { P.flatGrab(it); A.n.grabs++; note('grab ' + it.type); } }
        else if (opt.emote && r < 0.7 && RS.mp && RS.mp.emote) { RS.mp.emote(EM[Math.floor(rnd() * EM.length)]); A.n.emotes++; note('emote'); }
        else if (opt.chat && r < 0.78 && RS.mp && RS.mp.chat) { if (RS.mp.chat(LINES[Math.floor(rnd() * LINES.length)])) { A.n.chats++; note('chat'); } }
        else if (opt.punch && r < 0.9 && RS.mp && RS.net && RS.net.players.size) { const ps = [...RS.net.players.values()].filter(p => p.avatar && p.avatar.headPos().distanceTo(P.head) < 1.6); const p = ps[0];
          if (p) { const h = p.avatar.headPos(), v = h.clone().sub(P.head).setY(0).normalize().multiplyScalar(3); v.side = 'R'; RS.mp.punch(p, v, h); A.n.punches++; note('punch'); } }
      } catch (e) { note('err ' + e.message); }
    };
    const hook = () => { if (window.RS && RS.onFrame) { if (!RS.onFrame.includes(tick)) RS.onFrame.push(tick); A.tick = tick; return true; } return false; };
    if (!hook()) { const h = setInterval(() => { if (hook()) clearInterval(h); }, 200); }
    return true;
  };
  window.__apStop = () => { const A = window.__ap; if (!A) return; A.on = false; try { RS.player.flatMove = { x: 0, z: 0 }; RS.player.sprint = false; const i = RS.onFrame.indexOf(A.tick); if (i >= 0) RS.onFrame.splice(i, 1); } catch (e) {} };
})();
