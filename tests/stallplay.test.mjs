// OTHER PLAYERS AFTER A SIGNAL DROP (the owner's demo, 2026-12-23: "a half-second signal drop doesn't make people jump").
// The game's own playback (js/main.js smoothPose, js/net.js pushPose) run in Node on a made-up clock: someone running
// round a circle at 4.5m/s on SIMULATED 4G, nothing through for 0.5s or 1.2s, then all of it at once. They're never drawn
// racing or jumping to catch up, and they're back to as far behind as before soon after.
// (Why net.js sends every pose, even the late ones: with those made during the stall left out, the playback takes the
// hole for someone stood still and throws them across it: 64m/s after half a second, measured the same way)
import { checker } from './lib/game.mjs';
import { player, pushPose } from './lib/netnode.mjs';

const V = 4.5, R = 6, AT = 8000, FPS = 60, ROUND = 2 * Math.PI * R;
const pose = (t) => { const a = V * t / 1000 / R, x = R * Math.cos(a), z = R * Math.sin(a); return { t: 'p', h: [x, 1.62, z], q: [0, 0, 0, 1], l: [x, 1.62, z], rh: [x + 0.2, 1.4, z], s: 1, st: 0, flat: 1, ts: Math.round(t) }; };
function run({ rtt, jit, stall, seed }) {
  const rnd = () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const q = [], end = AT + stall + 6000; let last = 0, now = 0, prev = null, top = 0; const lag = [];
  for (let t = 0; t < end; t += 50) { const held = t >= AT && t < AT + stall; last = Math.max(last, (held ? AT + stall : t) + rtt + jit * (rnd() + rnd())); q.push([last, pose(t)]); }
  const P = player(() => now + 5e5);
  for (; now < end; now += 1000 / FPS) { while (q.length && q[0][0] <= now) pushPose(P.p, q.shift()[1], now + 5e5); if (!P.p.pose) continue;
    const h = P.smooth().h; if (prev && now > AT) top = Math.max(top, Math.hypot(h[0] - prev[0], h[2] - prev[2]) * FPS); prev = h;
    let d = ((V * now / 1000 - Math.atan2(h[2], h[0]) * R) % ROUND + ROUND) % ROUND; if (d > ROUND / 2) d -= ROUND; lag.push([now, d / V * 1000]); }
  const pre = lag.filter(([t]) => t > 4000 && t < AT).map(x => x[1]).sort((a, b) => a - b), base = pre[pre.length >> 1], late = lag.filter(([t, x]) => t >= AT && x > base + 60);
  return { top, back: late.length ? late[late.length - 1][0] - AT - stall : 0 };
}
export default async function () {
  const C = checker('stallplay');
  // (the times: a little over what the game does today, 1.7s at worst after 0.5s on weak 4G)
  for (const [nm, net] of [['4G', { rtt: 60, jit: 30 }], ['weak 4G', { rtt: 130, jit: 90 }]]) for (const [stall, most] of [[500, 2000], [1200, 3000]]) {
    const rs = [1, 2, 3, 4, 5].map(seed => run({ ...net, stall, seed })), top = Math.max(...rs.map(r => r.top)), back = Math.max(...rs.map(r => r.back));
    C.ok(top < V * 1.8, `${nm}, ${stall}ms with no signal: drawn at up to ${top.toFixed(1)}m/s afterwards (really ${V})`);
    C.ok(back < most, `${nm}, ${stall}ms with no signal: still late ${Math.round(back)}ms after it came back`);
  }
  return C.fails;
}
