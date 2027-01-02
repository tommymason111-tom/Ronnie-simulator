// THE HANDS OF A DETAILED RIG, worked out from the scan (docs/characters/grips.md): which part of each hand's skin is the
// thumb and which each finger, where their joints are, and skin weights that move every digit on bones of its own.
//
// tools/rig/detail.py laid a hand's finger bones in four fixed strips across the hand and left the thumb's skin on the
// palm, so a scan whose fingers are spread, joined up or held at an angle got fingers that bent in the wrong places (one
// strip over two fingers, a thumb that never moved). Here each hand is looked at again, once per model when it loads:
//   - the THUMB is the lobe on the thumb side of the hand: the highest point of a geodesic merge tree from the wrist
//     that's off on its own (a digit is a branch of the hand's surface: its tip the far end, its web where it joins);
//   - the four FINGERS share out the rest beyond the knuckles by the angle they fan out at (split where the skin has a
//     gap between two fingers, in the hand's own proportions where they're joined up in the scan);
//   - each digit gets three joints along its own axis (anatomical proportions: Buryanov & Kotiuk 2010) and each of its
//     three segments one of the hand's existing skin bones (the same bones, a new job: the bone count never changes),
//     the skin across each joint blended over a few millimetres, into the palm at the knuckles.
// No three.js in here (plain arrays): tools and tests run it in Node too. The game's frame: metres, y up, facing +z.
export const DIGITS = ['thumb', 'index', 'middle', 'ring', 'little'];

const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
const len = (a) => Math.hypot(a[0], a[1], a[2]), nrm = (a) => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const clamp = (x, a, b) => (x < a ? a : x > b ? b : x), smooth = (x) => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
const mean = (L) => { const m = [0, 0, 0]; for (const p of L) { m[0] += p[0]; m[1] += p[1]; m[2] += p[2]; } return mul(m, 1 / Math.max(1, L.length)); };
// (a point turned about an axis through a pivot: Rodrigues)
export function turn(p, piv, ax, th) { const v = sub(p, piv), c = Math.cos(th), s = Math.sin(th), k = dot(ax, v), x = cross(ax, v);
  return [piv[0] + v[0] * c + x[0] * s + ax[0] * k * (1 - c), piv[1] + v[1] * c + x[1] * s + ax[1] * k * (1 - c), piv[2] + v[2] * c + x[2] * s + ax[2] * k * (1 - c)]; }
// the main axis of a cloud of points (power iteration on its spread)
function axisOf(P, seed) {
  const c = mean(P), C = [0, 0, 0, 0, 0, 0, 0, 0, 0];
  for (const p of P) { const d = sub(p, c); for (let r = 0; r < 3; r++) for (let q = 0; q < 3; q++) C[r * 3 + q] += d[r] * d[q]; }
  let x = nrm(seed); for (let i = 0; i < 40; i++) x = nrm([C[0] * x[0] + C[1] * x[1] + C[2] * x[2], C[3] * x[0] + C[4] * x[1] + C[5] * x[2], C[6] * x[0] + C[7] * x[1] + C[8] * x[2]]);
  if (dot(x, seed) < 0) x = mul(x, -1); return { c, d: x };
}
// (a small binary heap for Dijkstra)
function heapPush(H, d, v) { H.push([d, v]); let i = H.length - 1; while (i > 0) { const p = (i - 1) >> 1; if (H[p][0] <= H[i][0]) break; const t = H[p]; H[p] = H[i]; H[i] = t; i = p; } }
function heapPop(H) { const top = H[0], last = H.pop(); if (H.length) { H[0] = last; let i = 0; for (;;) { const l = 2 * i + 1, r = l + 1; let m = i; if (l < H.length && H[l][0] < H[m][0]) m = l; if (r < H.length && H[r][0] < H[m][0]) m = r; if (m === i) break; const t = H[m]; H[m] = H[i]; H[i] = t; i = m; } } return top; }

// The anatomy, as fractions (hand length HL = wrist crease to the middle fingertip). Each finger's length from its
// knuckle (MCP) joint to the tip, where its PIP and DIP joints fall along it, how wide it is across the knuckles, and the
// little turn of its bending axis that makes bent fingers point in towards the base of the thumb (the "cascade"):
// Buryanov & Kotiuk 2010 (phalanx lengths), Alexander & Viktor 2010, Kapandji's Physiology of the Joints vol. 1.
export const FINGER = {
  index: { L: 0.43, pip: 0.485, dip: 0.76, wide: 0.28, tilt: 0.07 },
  middle: { L: 0.49, pip: 0.48, dip: 0.77, wide: 0.27, tilt: 0.0 },
  ring: { L: 0.455, pip: 0.47, dip: 0.76, wide: 0.24, tilt: -0.07 },
  little: { L: 0.36, pip: 0.46, dip: 0.735, wide: 0.21, tilt: -0.15 },
};
// (the thumb: metacarpal from the CMC joint at the wrist, then the proximal and distal phalanges)
export const THUMB = { meta: 0.24, p1: 0.17, p2: 0.14 };
// (where a finger laid out again ends, along the hand from the wrist, when the scan's own tip isn't a real finger's)
const TIP = { index: 0.935, middle: 1, ring: 0.955, little: 0.8 };

// Work out one model's hands. M: { pos (Float32Array, bind, x3), idx (triangles), si / sw (4 per vertex), names (bone
// names), heads (bone heads, [x,y,z] each), joints (the rig's, left side), nd (how many drivers) }.
// Returns { L: hand, R: hand } (null for a hand it couldn't make sense of: that hand keeps its old fingers).
// (how many times the skin where the digits meet the palm and each other is evened out with its neighbours (below):
// sessionStorage rs_handsmooth, 0 for none)
const TB = (() => { try { const v = sessionStorage.getItem('rs_thumbband'); return v == null ? 0.16 : +v || 0.16; } catch (e) { return 0.16; } })();      // (the thumb's knuckle: its skin eased from the base bone onto the next over this share of the thumb's length)
const THUMB_AX = (() => { try { const v = sessionStorage.getItem('rs_thax'); return v == null ? 0 : +v; } catch (e) { return 0; } })();
// (the joints' half-turn bones (the head-swap session's, 2.31.378): off, js/rig.js doesn't drive them (driven, Alfie's palm
// sat 5mm off what he held); sessionStorage rs_jointband=1.2 was theirs)
const JOINT_BAND = (() => { try { const v = sessionStorage.getItem('rs_jointband'); return v == null ? 0 : +v; } catch (e) { return 0; } })();
// (FAR_CUT and PALM_FACE: the head-swap session's (2.31.378) checks, made for its own hands; on the remade hands they
// took two of Lewis's fingers for each other (his right hand's palm turned over, his left's fingers cut apart wrongly),
// so off unless asked for: sessionStorage rs_farcut (0.14 was theirs), rs_palmface=1)
const FAR_CUT = (() => { try { const v = sessionStorage.getItem('rs_farcut'); return v == null ? 9 : +v; } catch (e) { return 9; } })();
const PALM_FACE = (() => { try { return sessionStorage.getItem('rs_palmface') === '1'; } catch (e) { return false; } })();
const THENAR = (() => { try { const v = sessionStorage.getItem('rs_thenar'); return v == null ? 0.13 : +v || 0.13; } catch (e) { return 0.13; } })();
const OWN_ON = (() => { try { return sessionStorage.getItem('rs_own') !== '0' && sessionStorage.getItem('rs_ownrig') !== '0'; } catch (e) { return true; } })();
const SMOOTH = (() => { try { const v = sessionStorage.getItem('rs_handsmooth'); return v == null ? 6 : +v || 0; } catch (e) { return 6; } })();
export function analyseHands(M, over = {}) {
  const out = {}, one = (S, o) => { try { return analyseHand(M, S, o); } catch (e) { if (typeof console !== 'undefined') console.warn('handrig', M.who || '', S, e && e.message); try { (globalThis.RS_HANDERR = globalThis.RS_HANDERR || []).push((M.who || '') + ' ' + S + ': ' + (e && e.message) + (globalThis.HR_DBG2 ? ' ' + (e.stack || '').split('\n').slice(1, 3).join(' | ') : '')); } catch (e2) {} return null; } };
  for (const S of ['L', 'R']) out[S] = one(S, over[S] || {});
  // (both hands one person's: a finger laid out again (below) whose tip the scan has further along on one hand than the
  // other by more than a twentieth of the hand takes, on both, the one nearer a real hand's (Connor's right first finger
  // a fifth shorter than his left: its scan's tip taken as its end))
  if (out.L && out.R) { const fix = { L: {}, R: {} };
    for (const f of ['index', 'middle', 'ring', 'little']) { const a = out.L.fingers[f], b = out.R.fingers[f]; if (!a || !b || a.tipA == null || b.tipA == null || Math.abs(a.tipA - b.tipA) < 0.05) continue;
      const t = Math.abs(a.tipA - TIP[f]) <= Math.abs(b.tipA - TIP[f]) ? a.tipA : b.tipA; if (a.tipA !== t) fix.L[f] = t; if (b.tipA !== t) fix.R[f] = t; }
    for (const S of ['L', 'R']) if (Object.keys(fix[S]).length) { const h = one(S, { ...(over[S] || {}), tipFix: fix[S] }); if (h) out[S] = h; } }
  return out;
}

export function analyseHand(M, S, over = {}) {
  const s = S.toLowerCase(), mir = (p) => (S === 'R' ? [-p[0], p[1], p[2]] : [p[0], p[1], p[2]]);
  const { pos, idx, si, sw, names, heads, joints: J } = M, nv = pos.length / 3;
  const P = (i) => [pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]];
  const isHandBone = (n) => new RegExp(`^(hand|fingers|middle)_${s}$|^(palm|hand)_\\d\\d_\\d\\d_${s}$|^(little|ring|middle|index)_\\d\\d(_pad)?_${s}$|^thumb_\\d\\d_${s}$`).test(n);
  const inG = names.map(isHandBone), handDrv = names.indexOf('hand_' + s);
  if (handDrv < 0) throw new Error('no hand bone');
  // ---- the hand's skin: points mostly on the hand's bones
  const H = []; for (let i = 0; i < nv; i++) { let w = 0; for (let k = 0; k < 4; k++) if (inG[si[i * 4 + k]]) w += sw[i * 4 + k]; if (w >= 0.35) H.push(i); }
  if (H.length < 60) throw new Error('hand too small ' + H.length);
  // (welded: a scan's points are split along its texture's seams)
  const key = new Map(), wid = new Int32Array(nv).fill(-1), wp = [], members = [];
  for (const i of H) { const p = P(i), k = Math.round(p[0] * 2e4) + ',' + Math.round(p[1] * 2e4) + ',' + Math.round(p[2] * 2e4); let id = key.get(k); if (id === undefined) { id = wp.length; key.set(k, id); wp.push(p); members.push([]); } wid[i] = id; members[id].push(i); }
  const NW = wp.length, adj = Array.from({ length: NW }, () => []);
  const link = (a, b) => { if (a !== b && !adj[a].includes(b)) { adj[a].push(b); adj[b].push(a); } };
  for (let f = 0; f < idx.length; f += 3) { const a = wid[idx[f]], b = wid[idx[f + 1]], c = wid[idx[f + 2]]; if (a < 0 || b < 0 || c < 0) continue; link(a, b); link(b, c); link(a, c); }
  // ---- the hand's own frame: along (wrist to knuckles), the palm's facing (from the palm and back-of-hand bones), across (towards the thumb)
  const Wr = mir(J.wrist), Kn = mir(J.knuckle), Tp = mir(J.tip), HL = len(sub(Tp, Wr));
  const a = nrm(sub(Kn, Wr)), hb = (re) => names.map((n, i) => (re.test(n) ? heads[i] : null)).filter(Boolean);
  const palmB = hb(new RegExp(`^palm_\\d\\d_\\d\\d_${s}$`)), backB = hb(new RegExp(`^hand_\\d\\d_\\d\\d_${s}$`)), thB = hb(new RegExp(`^thumb_\\d\\d_${s}$`));
  let n = palmB.length && backB.length ? sub(mean(palmB), mean(backB)) : [0, -1, 0]; n = nrm(sub(n, mul(a, dot(n, a))));
  let w = nrm(cross(n, a)); if (thB.length && dot(sub(mean(thB), mean(wp)), w) < 0) w = mul(w, -1);
  if (over.flipW) w = mul(w, -1);
  const tuv = (p) => { const d = sub(p, Wr); return [dot(d, a) / HL, dot(d, w) / HL, dot(d, n) / HL]; };
  const C = wp.map((p) => tuv(p));
  // (only the piece that reaches out to the fingers: a cuff or a stray bit of the scan stays as it was)
  const comp = new Int32Array(NW).fill(-1); let nc = 0, best = -1, bestT = -Infinity;
  for (let v = 0; v < NW; v++) { if (comp[v] >= 0) continue; const st = [v]; comp[v] = nc; let mt = -Infinity; let sz = 0; while (st.length) { const x = st.pop(); sz++; mt = Math.max(mt, C[x][0]); for (const y of adj[x]) if (comp[y] < 0) { comp[y] = nc; st.push(y); } }
    // (the biggest piece that reaches out past the palm: the new models (2.31.378) carry the odd loose crumb of skin, a nail's
    // edge, further out than the hand itself (Aidan's right hand, Oliver's left: the hand taken for one point))
    const sc = (mt > 0.6 ? 1e9 : 0) + (mt > 0.6 ? sz : mt); if (sc > bestT) { bestT = sc; best = nc; } nc++; }
  const live = (v) => comp[v] === best;
  // ---- how far along the skin each point is from the wrist
  const g = new Float64Array(NW).fill(Infinity), heap = [];
  let t0 = Infinity; for (let v = 0; v < NW; v++) if (live(v)) t0 = Math.min(t0, C[v][0]);
  for (let v = 0; v < NW; v++) if (live(v) && C[v][0] < Math.max(0.08, t0 + 0.04)) { g[v] = 0; heapPush(heap, 0, v); }
  while (heap.length) { const [d, v] = heapPop(heap); if (d > g[v]) continue; for (const u of adj[v]) { const nd = d + len(sub(wp[u], wp[v])); if (nd < g[u]) { g[u] = nd; heapPush(heap, nd, u); } } }
  // ---- the merge tree of the far ends: each branch's tip, where it joins (its saddle), and the points on it
  const order = []; for (let v = 0; v < NW; v++) if (live(v) && isFinite(g[v])) order.push(v); order.sort((x, y) => g[y] - g[x]);
  const par = new Int32Array(NW).fill(-1), birth = new Float64Array(NW), find = (x) => { while (par[x] !== x) { par[x] = par[par[x]]; x = par[x]; } return x; };
  const label = new Int32Array(NW).fill(-1), tips = [];
  for (const v of order) { par[v] = v; birth[v] = g[v]; const roots = []; for (const u of adj[v]) if (par[u] >= 0) { const r = find(u); if (!roots.includes(r)) roots.push(r); }
    if (!roots.length) { label[v] = v; continue; }
    roots.sort((x, y) => birth[y] - birth[x]); const keep = roots[0]; par[v] = keep; label[v] = label[keep] >= 0 ? label[keep] : keep;
    for (const r of roots.slice(1)) { tips.push({ tip: r, pers: (birth[r] - g[v]) / HL, sad: v }); par[r] = keep; } }
  { const rs = new Set(order.map(find)); for (const r of rs) tips.push({ tip: r, pers: Infinity, sad: -1 }); }
  // (which branch each point came in on: its label is the tip of the branch it joined first)
  const branchOf = (v) => label[v];
  // ---- the palm's facing checked against the hand's own shape (the owner, 2026-12-12: Lewis's hands "completely
  // incorrect"): the palm and back-of-hand bones are laid on the scan as if its arms were out with the palms down, so a
  // hand held otherwise (Lewis's reach forward, turned) had its palm taken for its back, and every finger bent the wrong
  // way. A hand is a left hand (a right one here is mirrored into one): with its fingers along a and its thumb out to
  // the side w, its palm faces a x w, whichever way it's held. The thumb: the branch that leaves the hand soonest and
  // furthest out to the side (no facing needed to find it)
  { let bt = -1, bs = -Infinity;
    for (const T of tips) { if (!(T.pers >= 0.09) || !live(T.tip)) continue; const d = sub(wp[T.tip], Wr), t = dot(d, a) / HL, lat = len(sub(d, mul(a, dot(d, a)))) / HL;
      if (t < 0.12 || t > 0.86) continue; const sc = lat - 0.6 * t; if (sc > bs) { bs = sc; bt = T.tip; } }
    if (bt >= 0 && !over.flipW && PALM_FACE) { const d = sub(wp[bt], Wr), wt = nrm(sub(d, mul(a, dot(d, a)))), nc = mul(nrm(cross(a, wt)), S === 'R' ? -1 : 1);      /* (the points are where they are: a right hand is a left one mirrored) */
      if (typeof globalThis !== 'undefined' && globalThis.HR_DBG) console.log('handrig', S, 'thumb tip', wp[bt].map(x => +x.toFixed(3)), 'palm bones say', n.map(x => +x.toFixed(2)), 'hand says', nc.map(x => +x.toFixed(2)));
      // (and the thumb's side taken from the thumb itself, not the bones laid on it: Harry's right hand had its index
      // finger's name on his little finger)
      if (dot(nc, n) < 0 || dot(wt, w) < 0) { n = nc; w = nrm(cross(n, a)); if (dot(w, wt) < 0) w = mul(w, -1); for (let v = 0; v < NW; v++) C[v] = tuv(wp[v]); } } }
  // (the thumb's side checked on the skin itself: the thumb is the branch that leaves the hand nearest the wrist. A rig
  // whose thumb and palm bones sit the other way round from its skin (Harry's left hand: its thumb bones on the little
  // finger's side) gave a hand turned over, its fingers bent sideways and backwards; the frame is turned over to match)
  { const br = tips.filter(T => T.pers >= 0.09 && T.sad >= 0 && isFinite(T.pers)).sort((x, y) => C[x.sad][0] - C[y.sad][0]); if (br.length) {
    const ac = (T) => C[T.tip][1], lo = br[0], lft = br.reduce((m, T) => (ac(T) < ac(m) ? T : m), lo), rgt = br.reduce((m, T) => (ac(T) > ac(m) ? T : m), lo);
    if (br.length >= 4 && lo === lft && ac(lo) < -0.1 && C[rgt.sad][0] - C[lo.sad][0] > 0.04 && !over.thumbAt && !over.flipW) {
      n = mul(n, -1); w = mul(w, -1); for (const c of C) { c[1] = -c[1]; c[2] = -c[2]; } } } }
  // ---- THE THUMB: the branch off on the thumb side, short of the fingertips
  let thumbTip = -1, thumbSad = -1;
  if (over.thumbAt) { let bd = Infinity; for (const v of order) { const d = Math.hypot(C[v][0] - over.thumbAt[0], C[v][1] - over.thumbAt[1]); if (d < bd) { bd = d; thumbTip = v; } } }
  else { let bs = -Infinity;
    for (const T of tips) { const c = C[T.tip]; if (T.pers < 0.09 || c[0] > 0.86 || c[1] < 0.12 || c[0] < 0.12) continue; const sc = c[1] - 0.6 * c[0] + 0.4 * Math.min(T.pers, 0.4); if (sc > bs) { bs = sc; thumbTip = T.tip; thumbSad = T.sad; } }
    if (thumbTip < 0) { let bv = -Infinity; for (const v of order) { const c = C[v]; if (c[0] < 0.15 || c[0] > 0.85) continue; const sc = c[1] - 0.6 * c[0]; if (sc > bv) { bv = sc; thumbTip = v; } } } }
  // (its points: the branch, or near its tip along the skin when it isn't a branch of its own)
  const dTip = new Float64Array(NW).fill(Infinity); { const hp = []; dTip[thumbTip] = 0; heapPush(hp, 0, thumbTip);
    while (hp.length) { const [d, v] = heapPop(hp); if (d > dTip[v]) continue; for (const u of adj[v]) { const nd = d + len(sub(wp[u], wp[v])); if (nd < dTip[u]) { dTip[u] = nd; heapPush(hp, nd, u); } } } }
  const thumbLab = label[thumbTip] >= 0 ? label[thumbTip] : thumbTip;
  let freeLen = thumbSad >= 0 ? (g[thumbTip] - g[thumbSad]) : 0.3 * HL; freeLen = clamp(freeLen, 0.2 * HL, 0.42 * HL);
  const inThumb = new Uint8Array(NW); for (const v of order) if ((thumbSad >= 0 && branchOf(v) === thumbLab && g[v] >= g[thumbSad] - 0.01 * HL) || dTip[v] < freeLen * 0.92) inThumb[v] = 1;
  // its axis (proximal end to the tip), and the joints: MCP a little below the web, IP about halfway to the tip
  const thPts = []; for (const v of order) if (inThumb[v]) thPts.push(wp[v]);
  // (over.thumbLine: its knuckle and its tip given, in the hand's own lengths along, across and out of the palm, where the skin's too short a stump to
  // say which way it runs: Aidan's left, whose joints came out 3cm off his thumb, towards the fingers)
  const TL = over.thumbLine, inHand = (p) => add(Wr, add(mul(a, p[0] * HL), add(mul(w, p[1] * HL), mul(n, p[2] * HL)))), tipP = TL ? inHand(TL[1]) : wp[thumbTip], thAx = axisOf(thPts.length > 4 ? thPts : [tipP, Wr], sub(tipP, Wr));
  let dth = TL ? nrm(sub(tipP, inHand(TL[0]))) : thAx.d; if (!TL) { const toTip = nrm(sub(tipP, thAx.c)); if (dot(dth, toTip) < 0) dth = mul(dth, -1); }
  let lo = Infinity; for (const p of thPts) lo = Math.min(lo, dot(sub(p, tipP), dth));
  // (the MCP joint: about a third of the hand's length back from the tip (P1 + P2 + the pad), a little past the web)
  const thMCP = TL ? inHand(TL[0]) : add(tipP, mul(dth, -clamp(-lo + 0.03 * HL, 0.27 * HL, 0.36 * HL))), thLen = len(sub(tipP, thMCP));
  // (the CMC joint deep in the base of the thumb, near the wrist on the thumb side)
  let thCMC = add(thMCP, mul(dth, -THUMB.meta * HL)); { const c = tuv(thCMC); const cc = [clamp(c[0], 0.04, 0.3), clamp(c[1], -0.05, 0.3), clamp(c[2], -0.1, 0.12)]; thCMC = add(Wr, add(mul(a, cc[0] * HL), add(mul(w, cc[1] * HL), mul(n, cc[2] * HL)))); }
  const thIP = add(thMCP, mul(nrm(sub(tipP, thMCP)), thLen * 0.53));
  // ---- THE FINGERS: past the knuckles, everything but the thumb, shared out by the angle it fans out at
  const tK = tuv(Kn)[0], kline = (u) => tK + 0.12 * u;      // (the knuckle line: the index's further out than the little finger's)
  const D = [], Fv = []; for (const v of order) { if (inThumb[v]) continue; const c = C[v]; if (c[0] < kline(c[1]) - 0.1) continue; Fv.push(v); if (c[0] >= kline(c[1]) + 0.12) D.push(v); }
  if (D.length < 20) throw new Error('no fingers');
  let uO = 0; for (const v of D) uO += C[v][1]; uO /= D.length; const tO = -0.6;
  const phi = (c) => Math.atan2(c[1] - uO, c[0] - tO);
  const ph = D.map(v => phi(C[v])).sort((x, y) => x - y), q = (f) => ph[clamp(Math.round(f * (ph.length - 1)), 0, ph.length - 1)];
  // (boundaries from the little finger's side: the hand's proportions, then moved to a gap in the skin if there's one near)
  const fr = ['little', 'ring', 'middle', 'index'].map(f => FINGER[f].wide), tot = fr.reduce((x, y) => x + y, 0);
  const lo0 = q(0.01), hi0 = q(0.99), span = hi0 - lo0, NB = 48, hist = new Float64Array(NB);
  for (const x of ph) hist[clamp(Math.floor((x - lo0) / span * NB), 0, NB - 1)]++;
  const sm = hist.map((_, i) => (hist[Math.max(0, i - 1)] + 2 * hist[i] + hist[Math.min(NB - 1, i + 1)]) / 4);
  const bounds = []; let acc = 0;
  for (let k = 0; k < 3; k++) { acc += fr[k] / tot; let b = q(acc); if (over.bounds) b = lo0 + over.bounds[k] * span;
    else { const bi = (b - lo0) / span * NB, win = fr[k] / tot * NB * 0.3; let mi = -1, mv = Infinity, av = 0, an = 0;
      for (let i = Math.max(1, Math.floor(bi - win)); i <= Math.min(NB - 2, Math.ceil(bi + win)); i++) { av += sm[i]; an++; if (sm[i] < mv) { mv = sm[i]; mi = i; } }
      // (a real gap: skin on both sides of it, not just the thin edge of the hand)
      let pl = 0, pr = 0; for (let i = Math.max(0, mi - 6); i < mi; i++) pl = Math.max(pl, sm[i]); for (let i = mi + 1; i <= Math.min(NB - 1, mi + 6); i++) pr = Math.max(pr, sm[i]);
      if (mi >= 0 && an && mv < 0.45 * (av / an) && pl > 2 * mv && pr > 2 * mv) b = lo0 + (mi + 0.5) / NB * span; }
    // (never a finger squeezed to nothing: each at least half its share of the hand's width)
    const prev = k ? bounds[k - 1] : lo0; let rest = 0; for (let o = k + 1; o < 4; o++) rest += fr[o];
    b = clamp(b, prev + 0.5 * fr[k] / tot * span, hi0 - 0.5 * rest / tot * span);
    bounds.push(b); }
  const bandW = (k) => (k === 0 ? bounds[0] - lo0 : k === 3 ? hi0 - bounds[2] : bounds[k] - bounds[k - 1]);
  // (how much of each finger a point belongs to: blended a little across each boundary)
  const share = (x) => { const m = [0, 0, 0, 0]; let k = 0; while (k < 3 && x > bounds[k]) k++; m[k] = 1;
    for (let b = 0; b < 3; b++) { const h = 0.16 * Math.min(bandW(b), bandW(b + 1)), d = x - bounds[b]; if (Math.abs(d) < h) { const t = smooth((d + h) / (2 * h)); m[b] = (m[b] ? m[b] : 0) * 0 + (1 - t); m[b + 1] = t; for (let o = 0; o < 4; o++) if (o !== b && o !== b + 1) m[o] = 0; } }
    return m; };
  // (and where the scan's fingers each have a tip of their own (four far ends of the merge tree past the knuckles, spread
  // across the hand), each point goes with the tip it's nearest along the skin, blended over a few millimetres where two
  // are as near: the line between two fingers then follows the scan's own groove between them, wherever the fingers
  // point. By angle alone a hand whose fingers were curled or splayed in the scan (Dylan, Connor, Noah) had its middle
  // finger's skin given half to the next finger and back, and a straight middle finger came out in two prongs)
  let G = null;
  if (!over.bounds && over.geo !== false) {
    // (a split fingertip's two ends, or a nail's edge and the pad under it: one finger, near in space or straight across
    // the hand from each other)
    const cand = tips.filter(T => T.tip !== thumbTip && label[T.tip] !== thumbLab && !inThumb[T.tip] && live(T.tip) && C[T.tip][0] > kline(C[T.tip][1]) + 0.08 && T.pers > 0.01)
      .sort((x, y) => y.pers - x.pers).reduce((A, T) => { if (A.length < 4 && A.every(t => len(sub(wp[t], wp[T.tip])) > 0.07 * HL && Math.abs(C[t][1] - C[T.tip][1]) > 0.055)) A.push(T.tip); return A; }, []);
    // (a hand whose fingers were scanned joined (Lewis, Oliver, Aidan) has fewer tips of its own: each finger with none
    // is given the furthest point out of its own band of the hand, by angle, to grow from)
    if (cand.length >= 1 && cand.length < 4) { const lane = (v) => { const m = share(phi(C[v])); let k = 0; for (let i = 1; i < 4; i++) if (m[i] > m[k]) k = i; return k; };
      const have = new Set(cand.map(lane));
      for (let k = 0; k < 4; k++) { if (have.has(k)) continue; let best = -1, bv = -Infinity; for (const v of D) { if (!live(v) || share(phi(C[v]))[k] < 0.99) continue; const c = C[v][0] - kline(C[v][1]); if (c > bv) { bv = c; best = v; } }
        if (best >= 0) { cand.push(best); have.add(k); } } }
    // (the fingers as the scan has them apart: cut across the hand past the knuckles, each separate piece of skin out there
    // is a finger, its tip its furthest point. Where the scan's four are apart, that's the four, whatever the merge tree
    // made of nail edges and pads (Lewis's: two fingers taken for one and one for two))
    { const far2 = new Uint8Array(NW); let nf = 0; for (const v of order) if (live(v) && !inThumb[v] && C[v][0] > tK + FAR_CUT) { far2[v] = 1; nf++; }
      const lab2 = new Int32Array(NW).fill(-1), comps = []; for (let v = 0; v < NW; v++) { if (!far2[v] || lab2[v] >= 0) continue; const st = [v], mem2 = []; lab2[v] = comps.length;
        while (st.length) { const x = st.pop(); mem2.push(x); for (const y of adj[x]) if (far2[y] && lab2[y] < 0) { lab2[y] = comps.length; st.push(y); } } comps.push(mem2); }
      // (pieces a finger's width or less apart across the hand are one finger (a scan's finger split along its length))
      const inf2 = comps.filter(c => c.length >= 5).map(c => { let mt = -9, su = 0; for (const v of c) { mt = Math.max(mt, C[v][0]); su += C[v][1]; } return { c, mt, u: su / c.length }; }).sort((x, y) => x.u - y.u);
      const grp = []; for (const p2 of inf2) { const g2 = grp[grp.length - 1]; if (g2 && p2.u - g2.u1 < 0.07) { g2.c = g2.c.concat(p2.c); g2.u1 = p2.u; g2.mt = Math.max(g2.mt, p2.mt); } else grp.push({ c: p2.c.slice(), u1: p2.u, mt: p2.mt }); }
      const big0 = grp.map(g2 => g2.c).filter(c => c.length >= Math.max(8, 0.04 * nf)).sort((x, y) => y.length - x.length);
      const big = big0.length > 4 ? big0.slice(0, 4) : big0;
      if (typeof globalThis !== 'undefined' && globalThis.HR_DBG) console.log('handrig', S, 'pieces past the knuckles:', comps.filter(c => c.length > 5).map(c => { let mt = -9, su = 0; for (const v of c) { mt = Math.max(mt, C[v][0]); su += C[v][1]; } return c.length + '@t' + mt.toFixed(2) + ',u' + (su / c.length).toFixed(2); }).join(' '), 'far points', nf);
      if (big.length === 4) { const tipsC = big.map(c => { let bt2 = c[0]; for (const v of c) if (C[v][0] > C[bt2][0]) bt2 = v; return bt2; });
        if (typeof globalThis !== 'undefined' && globalThis.HR_DBG) console.log('handrig', S, 'fingers apart in the scan: tips from its four pieces');
        cand.length = 0; cand.push(...tipsC); } }
    cand.sort((x, y) => C[x][1] - C[y][1]);
    let ok = cand.length === 4 && C[cand[3]][1] - C[cand[0]][1] > 0.12;
    if (ok) {
      const dist = cand.map(t0 => { const dd = new Float64Array(NW).fill(Infinity), hp = []; dd[t0] = 0; heapPush(hp, 0, t0);
        while (hp.length) { const [d, v] = heapPop(hp); if (d > dd[v]) continue; for (const u of adj[v]) { const nd = d + len(sub(wp[u], wp[v])); if (nd < dd[u]) { dd[u] = nd; heapPush(hp, nd, u); } } } return dd; });
      const hB = 0.035 * HL;
      G = (v) => { const d = dist.map(D2 => D2[v]); let i1 = 0; for (let i = 1; i < 4; i++) if (d[i] < d[i1]) i1 = i; let i2 = i1 ? 0 : 1; for (let i = 0; i < 4; i++) if (i !== i1 && d[i] < d[i2]) i2 = i;
        if (!isFinite(d[i1])) return share(phi(C[v])); const m = [0, 0, 0, 0], t = isFinite(d[i2]) ? smooth(0.5 + 0.5 * Math.min(1, (d[i2] - d[i1]) / hB)) : 1; m[i1] = t; m[i2] = 1 - t; return m; };
    }
  }
  const shareV = (v) => (G ? G(v) : share(phi(C[v])));
  const fingers = {};
  ['little', 'ring', 'middle', 'index'].forEach((name, k) => {
    const mem = Fv.filter(v => shareV(v)[k] > 0.5), far = mem.filter(v => C[v][0] >= kline(C[v][1]));
    if (far.length < 6) throw new Error('finger ' + name + ' has no skin');
    const ax = axisOf(far.map(v => wp[v]), a), d = ax.d;
    // (its tip: the furthest of its own skin, not the next finger's at the edge of its share (Chloe's right little
    // finger was taken to end where her ring finger's tip leans over it, 20mm past its own, and shut on the air))
    const core = far.filter(v => shareV(v)[k] > 0.95);
    let tipT = -Infinity; for (const v of (core.length >= 6 ? core : far)) tipT = Math.max(tipT, dot(sub(wp[v], ax.c), d));
    // (the knuckle: the middle of the finger's skin where it meets the knuckle line, on its axis)
    const ring = mem.filter(v => Math.abs(C[v][0] - kline(C[v][1])) < 0.05); const kc = ring.length ? mean(ring.map(v => wp[v])) : add(ax.c, mul(d, -0.25 * HL));
    const mcpT = dot(sub(kc, ax.c), d), mcp = add(ax.c, mul(d, mcpT)), L = Math.max(0.2 * HL, tipT - mcpT), A = FINGER[name];
    // its bending axis: square to the finger and the palm's facing, turned a little (the cascade); +angle bends it into the palm
    // (turned the same way on both hands as seen from the palm: the right hand's turned the left's way fanned its fist out)
    let fx = nrm(cross(d, n)); { const tl = A.tilt * (dot(cross(a, w), n) > 0 ? 1 : -1), c = Math.cos(tl), sn = Math.sin(tl); fx = nrm(add(mul(fx, c), mul(cross(n, fx), sn))); }
    if (dot(cross(fx, d), n) < 0) fx = mul(fx, -1);
    // (spreading the fingers: about the palm's facing, at the knuckle)
    fingers[name] = { k, d, L, mcp, pip: add(mcp, mul(d, A.pip * L)), dip: add(mcp, mul(d, A.dip * L)), fx, tip: add(mcp, mul(d, L)), n: far.length };
  });
  // ---- a hand whose fingers are made again (js/handmesh.js rebuildFingers; over.regular), and whose scan's finger lines
  // make no hand (2.31.395: Oliver's left little finger's knuckle between his middle and ring fingers', his fingers fanned
  // out 59 degrees and curled 20-50 degrees in the scan, Noah's middle and ring knuckles 2mm apart): the four lines laid
  // out again from his own hand: its breadth at the knuckles (split in the fingers' own widths, index to little), its
  // knuckle line and thickness there, and each finger's tip where the scan has it when that's a real finger's
  if (over.regular) {
    const bad = []; const order = ['index', 'middle', 'ring', 'little'], u = order.map(f => tuv(fingers[f].mcp)[1]);
    for (let k = 0; k < 3; k++) if (u[k] - u[k + 1] < 0.04) bad.push('order ' + order[k]);
    for (const f of order) { const F = fingers[f], fan = Math.atan2(dot(F.d, w), dot(F.d, a)) * 57.3, el = Math.asin(clamp(dot(F.d, n), -1, 1)) * 57.3;
      if (fan > 20 || fan < -28 || Math.abs(el) > 22) bad.push(f + ' ' + Math.round(fan) + '/' + Math.round(el)); }
    if (bad.length || over.regular === 'always') {
      const near = []; for (let v = 0; v < NW; v++) { if (!live(v) || inThumb[v]) continue; const c = C[v]; if (Math.abs(c[0] - kline(c[1])) < 0.035) near.push(c); }
      const us = near.map(c => c[1]).sort((x, y) => x - y), qu = (t) => us[clamp(Math.round(t * (us.length - 1)), 0, us.length - 1)];
      const uMin = qu(0.03), B = clamp(qu(0.97) - uMin, 0.33, 0.40), uMax = uMin + B, wide = order.map(f => FINGER[f].wide), tw = wide.reduce((x, y) => x + y, 0);
      const ARC = { index: -0.012, middle: 0, ring: -0.014, little: -0.05 }, FAN = { index: 3, middle: -1, ring: -6, little: -12 }, EL = 5;
      let cum = 0; const uc = order.map((f, k) => { const x = uMax - B * (cum + wide[k] / 2) / tw; cum += wide[k]; return x; });
      // (breadth measured from the little finger's edge (the thumb's web is no knuckle), held to a real hand's 0.33-0.40 of its
      // length; each knuckle half way through the hand's thickness there, the four on one smooth line across)
      const a0 = kline(uc[1]), zc0 = order.map((f, k) => { const bw = B * wide[k] / tw, zs = near.filter(c => Math.abs(c[1] - uc[k]) < 0.3 * bw).map(c => c[2]).sort((x, y) => x - y);
        return zs.length > 4 ? (zs[Math.floor(zs.length * 0.05)] + zs[Math.floor(zs.length * 0.95)]) / 2 : tuv(fingers[f].mcp)[2]; });
      const um = uc.reduce((x, y) => x + y, 0) / 4, zm = zc0.reduce((x, y) => x + y, 0) / 4; let suz = 0, suu = 0; uc.forEach((x, k) => { suz += (x - um) * (zc0[k] - zm); suu += (x - um) ** 2; });
      const zk = clamp(suu > 1e-9 ? suz / suu : 0, -0.6, 0.6);
      order.forEach((f, k) => { const F = fingers[f], A = FINGER[f], zc = zm + zk * (uc[k] - um);
        const al = a0 + ARC[f], mcp = add(Wr, add(mul(a, al * HL), add(mul(w, uc[k] * HL), mul(n, zc * HL))));
        const fr = FAN[f] / 57.3 * (k === 0 || k === 3 ? 1 : 1), er = EL / 57.3, d = nrm(add(add(mul(a, Math.cos(fr) * Math.cos(er)), mul(w, Math.sin(fr) * Math.cos(er))), mul(n, Math.sin(er))));
        const scanTip = tuv(F.tip)[0], tipA = over.tipFix && over.tipFix[f] != null ? over.tipFix[f] : Math.abs(scanTip / TIP[f] - 1) < 0.08 ? scanTip : TIP[f], L = Math.max(0.2, tipA - al) * HL / (Math.cos(fr) * Math.cos(er));
        let fx = nrm(cross(d, n)); { const tl = A.tilt * (dot(cross(a, w), n) > 0 ? 1 : -1), c = Math.cos(tl), sn = Math.sin(tl); fx = nrm(add(mul(fx, c), mul(cross(n, fx), sn))); }
        if (dot(cross(fx, d), n) < 0) fx = mul(fx, -1);
        fingers[f] = { ...F, scan: { d: F.d, mcp: F.mcp, L: F.L }, d, L, mcp, pip: add(mcp, mul(d, A.pip * L)), dip: add(mcp, mul(d, A.dip * L)), fx, tip: add(mcp, mul(d, L)), tipA, regular: bad.join(', ') || 'always' }; });
    }
  }
  // ---- the thumb's axes: CMC (out of the palm, across it, turning the pad to face the fingers), MCP and IP bend
  const thD = nrm(sub(tipP, thMCP));
  let thFx = nrm(cross(thD, n)); if (dot(cross(thFx, thD), n) < 0) thFx = mul(thFx, -1);
  // (a thumb's nail faces out to the side, not up like a finger's: it bends across the palm towards the fingers as much as
  // into it. Its joints' axis turned that way (THUMB_AX of the way from the palm's facing): bent straight into the palm, a
  // thumb shut into a fist folded its own skin through the web beside it)
  { const fc = mean(['index', 'middle', 'ring', 'little'].map(f => fingers[f].mcp)), to = nrm(sub(fc, thMCP)); let ax2 = nrm(cross(thD, to));
    if (dot(cross(ax2, thD), to) < 0) ax2 = mul(ax2, -1);
    const m = THUMB_AX; thFx = nrm(add(mul(thFx, 1 - m), mul(ax2, m))); }
  const thumb = { cmc: thCMC, mcp: thMCP, ip: thIP, tip: tipP, d: thD, fx: thFx, L: thLen + THUMB.meta * HL };
  // ---- which bone does each segment's job: a finger's own bones first, then any spare digit bone, then the back of the hand's
  const want = []; for (const dn of DIGITS) for (let sg = 0; sg < 3; sg++) want.push([dn, sg]);
  const free = new Set(), byName = new Map();
  names.forEach((nm, i) => { if (!inG[i]) return; const m = nm.match(new RegExp(`^(little|ring|middle|index)_0(\\d)(_pad)?_${s}$`)) || nm.match(new RegExp(`^(thumb)_0(\\d)_${s}$`)); if (m) { const k2 = m[1] + (+m[2] - 1); if (!byName.has(k2)) byName.set(k2, i); else free.add(i); } });
  const roles = {}, used = new Set();
  for (const [dn, sg] of want) { const i = byName.get(dn + sg); if (i != null) { roles[dn + sg] = i; used.add(i); } }
  for (const i of byName.values()) if (!used.has(i)) free.add(i);
  // (a hand the rig gave no finger bones (Ethan's right on the 2.31.378 model): a missing finger's three joints' half-turn
  // bones do its segments' jobs, before the back of the hand's)
  const jSpare = []; for (const dn of DIGITS) for (let sg = 0; sg < 3; sg++) if (!byName.has(dn + sg)) { const i = names.indexOf(`${dn}_j${sg + 1}_${s}`); if (i >= 0) jSpare.push(i); }
  const spare = [...free].filter(i => !used.has(i)).concat(jSpare, names.map((nm, i) => (new RegExp(`^hand_02_\\d\\d_${s}$`).test(nm) ? i : -1)).filter(i => i >= 0), names.map((nm, i) => (new RegExp(`^hand_01_\\d\\d_${s}$`).test(nm) ? i : -1)).filter(i => i >= 0));
  for (const [dn, sg] of want) if (roles[dn + sg] == null) { const i = spare.shift(); if (i == null) throw new Error('not enough bones'); roles[dn + sg] = i; used.add(i); }
  const isRole = new Uint8Array(names.length); for (const k in roles) isRole[roles[k]] = 1;
  // every finger and thumb skin bone that isn't one of these now: a spare. Whatever pointed at one goes to the hand instead
  const retire = new Uint8Array(names.length); names.forEach((nm, i) => { if (inG[i] && !isRole[i] && new RegExp(`^(little|ring|middle|index)_\\d\\d(_pad)?_${s}$|^thumb_\\d\\d_${s}$`).test(nm)) retire[i] = 1; });
  // ---- the new weights, for every point of the hand
  const fixV = [], fixI = [], fixW = [];
  const palmPart = (i) => { const out = []; let t = 0; for (let k = 0; k < 4; k++) { const b = si[i * 4 + k], ww = sw[i * 4 + k]; if (!(ww > 0) || isRole[b] || retire[b]) continue; out.push([b, ww]); t += ww; }
    if (t < 0.25) return [[handDrv, 1]]; return out.map(([b, ww]) => [b, ww / t]); };
  const segW = (sv, pip, dip, bl) => { const w3 = [0, 0, 0]; if (sv < pip - bl) w3[0] = 1; else if (sv < pip + bl) { const t = smooth((sv - pip + bl) / (2 * bl)); w3[0] = 1 - t; w3[1] = t; }
    else if (sv < dip - bl) w3[1] = 1; else if (sv < dip + bl) { const t = smooth((sv - dip + bl) / (2 * bl)); w3[1] = 1 - t; w3[2] = t; } else w3[2] = 1; return w3; };
  const thMetaLen = len(sub(thMCP, thCMC)) || 0.05;
  for (const i of H) {
    const v = wid[i]; if (v < 0) continue;
    const p = P(i), inf = new Map(), put = (b, ww) => { if (ww > 1e-4) inf.set(b, (inf.get(b) || 0) + ww); };
    let digit = 0;
    if (live(v) && inThumb[v]) {      // the free thumb: P1 and P2, into the metacarpal at its web
      const sv = dot(sub(p, thMCP), thD) / Math.max(1e-4, thLen), w3 = segW(sv, 0.53, 9, 0.06), base = smooth((sv + TB / 2) / TB);
      put(roles.thumb1, w3[0] * base); put(roles.thumb2, w3[1] * base + w3[2] * base); put(roles.thumb0, 1 - base); digit = 1;
    } else if (live(v)) {
      // the thenar: the fleshy base of the thumb goes partly with its metacarpal
      const seg = sub(thMCP, thCMC), tt = clamp(dot(sub(p, thCMC), seg) / (thMetaLen * thMetaLen), 0, 1), cl = add(thCMC, mul(seg, tt)), dd = len(sub(p, cl));
      const rad = THENAR * HL, th = dot(sub(p, cl), n) > -0.04 * HL ? smooth(1 - dd / rad) * smooth(tt * 1.6) * 0.85 : 0;
      const c = C[v];
      if (!inThumb[v] && c[0] >= kline(c[1]) - 0.1) {      // a finger
        const m = shareV(v);
        ['little', 'ring', 'middle', 'index'].forEach((name, k) => { if (!m[k]) return; const F = fingers[name], A = FINGER[name], sv = dot(sub(p, (F.scan || F).mcp), (F.scan || F).d) / (F.scan || F).L;
          const w3 = segW(sv, A.pip, A.dip, 0.045), into = smooth((sv + 0.1) / 0.17);      // (into the palm below the knuckle)
          for (let sg = 0; sg < 3; sg++) put(roles[name + sg], m[k] * w3[sg] * into); });
        let tf = 0; for (const x of inf.values()) tf += x; if (tf > 0.02) digit = 1;
        if (th > 0 && tf < 0.5) { for (const [b, x] of inf) inf.set(b, x * (1 - th)); put(roles.thumb0, th * (1 - tf)); digit = 1; }
      } else if (th > 0.01) { put(roles.thumb0, th); digit = 1; }
    }
    // (the rest from the palm's own weights, without any digit bone)
    let tot = 0; for (const x of inf.values()) tot += x;
    let touched = digit; if (!touched) for (let k = 0; k < 4; k++) if (sw[i * 4 + k] > 0 && (isRole[si[i * 4 + k]] || retire[si[i * 4 + k]])) touched = 1;
    if (!touched) continue;
    if (tot < 1) for (const [b, ww] of palmPart(i)) put(b, ww * (1 - Math.min(1, tot)));
    const L4 = [...inf.entries()].sort((x, y) => y[1] - x[1]).slice(0, 4); let t4 = 0; for (const [, x] of L4) t4 += x;
    fixV.push(i); for (let k = 0; k < 4; k++) { fixI.push(L4[k] ? L4[k][0] : 0); fixW.push(L4[k] ? L4[k][1] / t4 : 0); }
  }
  // ---- the seams evened out: where a digit's skin meets the palm's or the next digit's (a thumb's middle bone straight
  // onto the web of the palm, half of that its base bone's; a scan's fingers joined up), a thumb swung across the palm
  // pulled a row of triangles to fifty times their length, and fingers bent apart pulled slivers between them. Each
  // point there takes a share of its neighbours' weights, a few times over, so a bend is spread over a band of skin
  // (Ronnie holding an apple: skin pulled past 2.5 times its size over 15000 square mm before, 5000 after, the worst
  // triangle 55 times its length before, 13 after). (Welded: both sides of a texture seam the same)
  if (SMOOTH) {
    const TH = new Set(Object.values(roles)), J = new Map(); fixV.forEach((v, j) => { const id = wid[v]; if (id >= 0) { let L = J.get(id); if (!L) J.set(id, L = []); L.push(j); } });
    const W = new Map(); for (const [id, L] of J) { const m = new Map(), j = L[0]; for (let c = 0; c < 4; c++) if (fixW[j * 4 + c] > 0) m.set(fixI[j * 4 + c], fixW[j * 4 + c]); W.set(id, m); }
    const hasT = (m) => { for (const b of m.keys()) if (TH.has(b)) return true; return false; };
    // (only the shares in the hand's and the digits' own bones are evened out, each point keeping as much of itself on
    // them as it had: a share in anything else (the forearm's, by the wrist) stays as it was, or the palm's skin by the
    // heel of the hand would take up a little of the forearm's and swing away from the hand as the wrist bends)
    const mov = (b) => TH.has(b) || inG[b], onH = (m) => { let t = 0; for (const [b, w] of m) if (mov(b)) t += w; return t; };
    // (and the palm's own skin (a point mostly on the hand) takes up a digit's share only as its base bone's: the palm
    // goes with a thumb swung across it, never with its end bones bending (a thumb shut round a glass pulled the web of
    // skin by it into the glass))
    const base = new Map(); for (const dn of DIGITS) for (let sg = 1; sg < 3; sg++) base.set(roles[dn + sg], roles[dn + '0']);
    const palmy = new Set(); for (const [id, m] of W) { let bb = -1, bw = 0; for (const [b, w] of m) if (w > bw) { bw = w; bb = b; } if (!TH.has(bb)) palmy.add(id); }
    let zone = new Set(); for (const [id, m] of W) if (hasT(m)) { zone.add(id); for (const u of adj[id]) if (W.has(u)) zone.add(u); }
    for (let it = 0; it < SMOOTH; it++) {
      const next = new Map();
      for (const id of zone) { const m = W.get(id), t0 = onH(m), acc = new Map(); let n = 0; if (!(t0 > 0)) continue;
        for (const u of adj[id]) { const mu = W.get(u); if (!mu) continue; const tu = onH(mu); if (!(tu > 0)) continue; n++; for (const [b, w] of mu) if (mov(b)) { const b1 = palmy.has(id) && base.has(b) ? base.get(b) : b; acc.set(b1, (acc.get(b1) || 0) + w / tu); } }
        if (!n) continue; const out = new Map(); for (const [b, w] of m) out.set(b, mov(b) ? w * 0.5 : w); for (const [b, w] of acc) out.set(b, (out.get(b) || 0) + 0.5 * t0 * w / n);
        const L4 = [...out.entries()].sort((x, y) => y[1] - x[1]).slice(0, 4); let s = 0; for (const [, w] of L4) s += w; next.set(id, new Map(L4.map(([b2, w]) => [b2, w / s]))); }
      for (const [id, m] of next) W.set(id, m);
    }
    // (then each point's share in a digit put back on that digit's own three bones by where the point is along it.
    // Evened out over a coarse finger (a few rings of triangles to a bone), a finger's end bone's share crept down to the
    // knuckle and its base bone's out to the tip: skin by a joint went with bones nowhere near it, and folded inside out
    // as the hand rested (Aidan W's middle finger: a fifth of the knuckle's skin on its end bone). What's shared out
    // between two digits, or a digit and the palm, stays as evened out; a finger's joints bend over the first weights'
    // bands, the thumb's over ones a little wider, so its knuckle, between two rings of the coarsest digit, bends over
    // both. The palm's own skin keeps its digits' shares on their base bones (but a fingertip the scan has curled in over
    // the palm, taken for palm, goes with its finger))
    const rep = new Map(); fixV.forEach((v, j) => { const id = wid[v]; if (id >= 0 && !rep.has(id)) rep.set(id, v); });
    // (and past a digit's base joint its skin is the digit's alone: the hand's share the evening-out carried up it handed
    // to the digit's own bones, eased in over a short band past the joint. Left on the hand, a third of the thumb's end
    // stayed with the palm as the thumb shut, and its tip pulled out to eight times its size (Tommy, Connor, 2026-12-13))
    const along = (dn, p) => dn === 'thumb' ? dot(sub(p, thMCP), thD) / Math.max(1e-4, thLen) : dot(sub(p, fingers[dn].mcp), fingers[dn].d) / fingers[dn].L;
    const OWN0 = { thumb: 0.05, finger: 0.06 }, OWNB = { thumb: 0.3, finger: 0.16 };
    for (const id of zone) { const m = W.get(id), p = P(rep.get(id)), out = new Map(), add2 = new Map();
      let dd = null, dt = 0; if (!palmy.has(id)) for (const dn of DIGITS) { let t = 0; for (let sg = 0; sg < 3; sg++) t += m.get(roles[dn + sg]) || 0; if (t > dt) { dt = t; dd = dn; } }
      const kOwn = OWN_ON && dd && dt >= 0.3 ? smooth((along(dd, p) - OWN0[dd === 'thumb' ? 'thumb' : 'finger']) / OWNB[dd === 'thumb' ? 'thumb' : 'finger']) : 0;
      for (const [b, w] of m) if (!TH.has(b)) { if (kOwn > 0 && inG[b]) { out.set(b, w * (1 - kOwn)); add2.set(dd, (add2.get(dd) || 0) + w * kOwn); } else out.set(b, w); }
      for (const dn of DIGITS) { let tot = add2.get(dn) || 0; for (let sg = 0; sg < 3; sg++) tot += m.get(roles[dn + sg]) || 0; if (!(tot > 0)) continue;
        let w3;
        if (dn === 'thumb') { if (palmy.has(id)) w3 = [1, 0, 0]; else { const sv = dot(sub(p, thMCP), thD) / Math.max(1e-4, thLen), s3 = segW(sv, 0.53, 9, 0.1), bs = smooth((sv + TB / 2) / TB); w3 = [1 - bs, s3[0] * bs, (s3[1] + s3[2]) * bs]; } }
        else { const F = fingers[dn], A = FINGER[dn], sv = dot(sub(p, (F.scan || F).mcp), (F.scan || F).d) / (F.scan || F).L; w3 = palmy.has(id) && sv < 0.3 ? [1, 0, 0] : segW(sv, A.pip, A.dip, 0.045); }
        for (let sg = 0; sg < 3; sg++) if (w3[sg] > 1e-4) out.set(roles[dn + sg], (out.get(roles[dn + sg]) || 0) + tot * w3[sg]); }
      const L4 = [...out.entries()].sort((x, y) => y[1] - x[1]).slice(0, 4); let t4 = 0; for (const [, w] of L4) t4 += w; W.set(id, new Map(L4.map(([b2, w]) => [b2, w / t4]))); }
    for (const id of zone) { const m = [...W.get(id).entries()]; for (const j of J.get(id) || []) for (let c = 0; c < 4; c++) { fixI[j * 4 + c] = m[c] ? m[c][0] : 0; fixW[j * 4 + c] = m[c] ? m[c][1] : 0; } }
  }
  // ---- THE JOINTS' HALF-TURN BONES (the owner, 2026-12-12: "appropriate weight painting around each joint ... no
  // collapsing geometry"): the skin across each finger joint (and the thumb's two) shared three ways, by where it is
  // across the joint: the bone before it, the joint's own bone (turned half as far: js/rig.js), the bone after. Bent, the
  // skin follows an arc round the joint, instead of the straight blend of two bones that pulls the back of a knuckle thin
  // and folds the inside of a bent finger into itself. Over a band a little wider than the finger is thick
  { const jb = {}; for (const dn of DIGITS) for (let sg = 0; sg < 3; sg++) { const i = names.indexOf(`${dn}_j${sg + 1}_${s}`); if (i >= 0 && !isRole[i]) jb[dn + sg] = i; }
    if (Object.keys(jb).length && JOINT_BAND > 0) {
      const at = new Map(); fixV.forEach((v, j) => at.set(v, j));
      const geom = (dn) => dn === 'thumb' ? { o: thMCP, d: thD, L: Math.max(1e-3, thLen), js: [[1, 0], [2, 0.53]], r: 0.05 * HL } : { o: fingers[dn].mcp, d: fingers[dn].d, L: fingers[dn].L, js: [[0, 0], [1, FINGER[dn].pip], [2, FINGER[dn].dip]], r: 0.042 * HL };
      let nj = 0;
      for (const dn of DIGITS) { const G2 = geom(dn), bone = (sg) => roles[dn + sg];
        for (const [sg, f] of G2.js) { const hb2 = jb[dn + sg]; if (hb2 == null) continue;
          const band = Math.max(0.05, JOINT_BAND * G2.r / G2.L);      // (a share of the digit's length)
          for (const [v, j] of at) { const p = P(v), sv = dot(sub(p, G2.o), G2.d) / G2.L, x = (sv - f) / band; if (!(Math.abs(x) < 1)) continue;
            // (only this digit's own skin: near its line, and already partly on its bones)
            const off = sub(sub(p, G2.o), mul(G2.d, sv * G2.L)); if (len(off) > 1.7 * G2.r) continue;
            let mine = 0; for (let c = 0; c < 4; c++) { const b = fixI[j * 4 + c]; if (fixW[j * 4 + c] > 0 && (b === bone(0) || b === bone(1) || b === bone(2))) mine += fixW[j * 4 + c]; } if (mine < 0.05) continue;
            // (only skin already on this digit's bones either side of the joint (or the hand's, at the knuckle))
            const m = new Map(); for (let c = 0; c < 4; c++) { const ww = fixW[j * 4 + c]; if (ww > 0) m.set(fixI[j * 4 + c], (m.get(fixI[j * 4 + c]) || 0) + ww); }
            const next = bone(sg), prevs = sg ? [bone(sg - 1)] : null; let wn = m.get(next) || 0, wp2 = 0;
            if (prevs) wp2 = m.get(prevs[0]) || 0; else for (const [b, ww] of m) if (b !== next && !isRole[b]) wp2 += ww;      // (at the knuckle: the hand's)
            const T2 = wn + wp2; if (T2 < 0.5) continue;
            // (piecewise: before the joint the bone before and the half-turn, after it the half-turn and the bone after)
            const wh = T2 * (1 - Math.abs(x)), wN = x > 0 ? T2 * x : 0, wP = x < 0 ? T2 * -x : 0;
            if (prevs) m.set(prevs[0], wP); else { const k0 = wp2 > 0 ? wP / wp2 : 0; for (const [b, ww] of m) if (b !== next && !isRole[b]) m.set(b, ww * k0); }
            m.set(next, wN); m.set(hb2, (m.get(hb2) || 0) + wh);
            const L4 = [...m.entries()].filter(e => e[1] > 1e-4).sort((p1, p2) => p2[1] - p1[1]).slice(0, 4); let t4 = 0; for (const [, ww] of L4) t4 += ww;
            for (let c = 0; c < 4; c++) { fixI[j * 4 + c] = L4[c] ? L4[c][0] : 0; fixW[j * 4 + c] = L4[c] ? L4[c][1] / t4 : 0; } nj++; } } }
      if (typeof globalThis !== 'undefined' && globalThis.HR_DBG) console.log('handrig', S, 'joint skin shared with half-turn bones:', nj); } }
  // ---- anything else on the body pointing at a bone that's changed job (a stray weight round the wrist): the hand's
  for (let i = 0; i < nv; i++) { if (wid[i] >= 0) continue; let hit = false; for (let k = 0; k < 4; k++) if (sw[i * 4 + k] > 0 && (isRole[si[i * 4 + k]] || retire[si[i * 4 + k]])) hit = true; if (!hit) continue;
    const L4 = []; let t = 0; for (let k = 0; k < 4; k++) { let b = si[i * 4 + k]; const ww = sw[i * 4 + k]; if (!(ww > 0)) continue; if (isRole[b] || retire[b]) b = handDrv; const e = L4.find(x => x[0] === b); if (e) e[1] += ww; else L4.push([b, ww]); t += ww; }
    fixV.push(i); for (let k = 0; k < 4; k++) { fixI.push(L4[k] ? L4[k][0] : 0); fixW.push(L4[k] ? L4[k][1] / (t || 1) : 0); } }
  return { S, frame: { wrist: Wr, along: a, palm: n, across: w, HL, knuckle: Kn, thumbSign: dot(cross(a, w), n) > 0 ? 1 : -1 }, fingers, thumb, roles, hand: handDrv,
    fix: { v: Int32Array.from(fixV), i: Uint16Array.from(fixI), w: Float32Array.from(fixW) }, skin: Int32Array.from(H.filter(i => wid[i] >= 0 && live(wid[i]))),
    stats: { geoShare: !!G, verts: H.length, thumbVerts: thPts.length, tips: tips.filter(t => t.pers > 0.08).length, bounds: bounds.map(b => +((b - lo0) / span).toFixed(2)), thumbAt: C[thumbTip].map(x => +x.toFixed(2)) } };
}
