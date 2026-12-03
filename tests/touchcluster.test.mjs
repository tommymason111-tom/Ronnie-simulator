// THE JOYSTICK'S BUTTONS (2.31.119, the owner): SPRINT and EMOTE sit in a tight arc round the joystick's upper right,
// close to it and to the left edge, not touching it or each other; nothing in the touch buttons or the corner's buttons
// (pause, chat, voice) overlaps anything else; each in-game button's icon and word are readable (a solid button, not
// see-through, even when it can't be used yet). A phone upright, then on its side.
import { launch, newPage, startGame, checker } from './lib/game.mjs';

export default async function () {
  const C = checker('touchcluster'), b = await launch();
  try {
    for (const [W, H] of [[390, 844], [844, 390]]) {
      const p = await newPage(b, { width: W, height: H, mobile: true });
      try {
        await startGame(p, { place: 'pub', mode: 'everyone' });
        const r = await p.evaluate(async () => {
          RS.renderer.setAnimationLoop(null); RS.sim(1, 1 / 30);
          document.getElementById('btn-emote').classList.add('show');      // (as when the emotes are there to use)
          document.body.classList.add('mpon'); window.__vcDraw && window.__vcDraw(); dispatchEvent(new Event('resize'));
          await new Promise(r => setTimeout(r, 300)); document.body.classList.add('mpon');
          const R = (id) => { const e = document.getElementById(id); if (!e) return null; const c = getComputedStyle(e); const q = e.getBoundingClientRect(); return q.width && c.display !== 'none' && c.visibility !== 'hidden' ? { id, x0: q.left, y0: q.top, x1: q.right, y1: q.bottom, op: +c.opacity } : null; };
          const st = R('stick'), out = { st, btn: {}, hits: [], ops: {} };
          const ids = ['btn-sprint', 'btn-emote', 'btn-eat', 'btn-throw', 'stick', 'menu-btn', 'chat-btn', 'vc-btn'];
          const rs = ids.map(R).filter(Boolean);
          for (let i = 0; i < rs.length; i++) for (let j = i + 1; j < rs.length; j++) { const a = rs[i], c = rs[j];
            // (the stick is round: a button off its corner isn't on it unless it reaches into the circle)
            const round = (s, q) => { const cx = (s.x0 + s.x1) / 2, cy = (s.y0 + s.y1) / 2, rr = (s.x1 - s.x0) / 2, nx = Math.max(q.x0, Math.min(cx, q.x1)), ny = Math.max(q.y0, Math.min(cy, q.y1)); return Math.hypot(nx - cx, ny - cy) < rr; };
            const hit = a.id === 'stick' ? round(a, c) : c.id === 'stick' ? round(c, a) : a.x0 < c.x1 && c.x0 < a.x1 && a.y0 < c.y1 && c.y0 < a.y1;
            if (hit) out.hits.push(a.id + ' x ' + c.id); }
          for (const id of ['btn-sprint', 'btn-emote']) { const q = R(id); if (!q) continue; const cx = (st.x0 + st.x1) / 2, cy = (st.y0 + st.y1) / 2, rr = (st.x1 - st.x0) / 2;
            const nx = Math.max(q.x0, Math.min(cx, q.x1)), ny = Math.max(q.y0, Math.min(cy, q.y1)), e = document.getElementById(id), round = parseFloat(getComputedStyle(e).borderTopLeftRadius) >= (q.x1 - q.x0) / 2 - 1;
            out.btn[id] = { gap: round ? Math.hypot((q.x0 + q.x1) / 2 - cx, (q.y0 + q.y1) / 2 - cy) - rr - (q.x1 - q.x0) / 2 : Math.hypot(nx - cx, ny - cy) - rr, left: q.x0, w: q.x1 - q.x0, h: q.y1 - q.y0, up: cy - (q.y0 + q.y1) / 2, right: (q.x0 + q.x1) / 2 - cx }; }
          for (const id of ['btn-eat', 'btn-throw', 'btn-sprint', 'btn-emote', 'vc-btn', 'chat-btn']) { const e = document.getElementById(id); if (e) out.ops[id] = { op: +getComputedStyle(e).opacity, icon: !!e.querySelector('i.rsi svg') || id === 'btn-eat' || id === 'btn-throw' }; }
          return out; });
        const tag = `${W}x${H}`;
        C.ok(r.st, `${tag}: no joystick`);
        for (const id of ['btn-sprint', 'btn-emote']) { const q = r.btn[id];
          C.ok(q, `${tag}: ${id} isn't showing`); if (!q) continue;
          C.ok(q.gap >= 2 && q.gap <= 22, `${tag}: ${id} isn't hugging the joystick (gap ${q.gap.toFixed(1)}px)`);
          C.ok(q.up > 0 && q.right > -10, `${tag}: ${id} isn't on the joystick's upper right (${q.up.toFixed(0)} up, ${q.right.toFixed(0)} right)`);
          C.ok(q.h >= 40, `${tag}: ${id} is small (${q.w.toFixed(0)}x${q.h.toFixed(0)})`); }
        if (r.btn['btn-sprint']) C.ok(r.btn['btn-sprint'].left <= 50, `${tag}: SPRINT is far from the left edge (${r.btn['btn-sprint'].left.toFixed(0)}px)`);
        C.ok(!r.hits.length, `${tag}: overlapping: ${r.hits.join(', ')}`);
        for (const [id, o] of Object.entries(r.ops)) { C.ok(o.op >= 0.95, `${tag}: ${id} is see-through (${o.op})`); C.ok(o.icon, `${tag}: ${id} has no drawn icon`); }
        console.log(`  ${tag}: sprint ${JSON.stringify(r.btn['btn-sprint'] && { gap: +r.btn['btn-sprint'].gap.toFixed(1), left: r.btn['btn-sprint'].left })} emote gap ${r.btn['btn-emote'] && r.btn['btn-emote'].gap.toFixed(1)}; overlaps ${r.hits.length}`);
        C.ok(!p.errors.length, `${tag}: page errors ${p.errors.slice(0, 2).join(' | ')}`);
      } finally { await p.close(); }
    }
  } finally { await b.close(); }
  return C.fails;
}
