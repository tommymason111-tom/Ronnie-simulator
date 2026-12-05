// EXPLODED SHEETS: each squad character's body split into its parts (head, neck, chest, belly, pelvis, upper arms,
// forearms, hands, fingers, thighs, shins, feet, and the clothing over them), drawn pulled apart like an exploded diagram
// on an upright phone (390x844), plus where today's body stretches or turns inside out at each join in a few poses.
//
//   node tools/rig/exploded.mjs <out folder> [who,who,...] [--rig] [--light]     (tests/node_modules must exist: cd tests && npm ci)
// (--light: a light grey ground, for dark clothes that vanish on the usual dark one; --worn: the clothes left on their
// parts, for someone dressed head to foot, whose parts would otherwise be all clothes)
//
// The parts come from the body as the game skins it (ragdoll.js for everyone, or the rig with --rig), the clothing from
// the colour of the scan under each point (not skin-coloured = clothes). Writes <who>.png and joins.json.
import fs from 'node:fs';
import path from 'node:path';
import { launch, newPage, startGame } from '../../tests/lib/game.mjs';

const out = process.argv[2] || 'exploded';
const only = (process.argv[3] && !process.argv[3].startsWith('--')) ? process.argv[3].split(',') : null;
const RIG = process.argv.includes('--rig'), LIGHT = process.argv.includes('--light'), WORN = process.argv.includes('--worn'), BG = LIGHT ? '#8d9aab' : '#1d2733';
fs.mkdirSync(out, { recursive: true });
const b = await launch();
const p = await newPage(b, { width: 390, height: 844, mobile: true });
await startGame(p, { place: 'grid', mode: 'roam', dev: true });
const who = only || await p.evaluate(async () => Object.keys((await import('./js/squad.js')).SQUAD));
const joins = {};
for (const w of who) {
  const r = await p.evaluate(async ([w, RIG, BG, WORN, SC]) => {
    RS.renderer.setAnimationLoop(null);
    const T = RS.THREE;
    sessionStorage.setItem('rs_rig', RIG ? '1' : '0');
    const av = RS.net.makeAvatar({ id: 'ex_' + w, name: w.toUpperCase(), char: w }); sessionStorage.removeItem('rs_rig');
    for (let i = 0; i < 600 && !av.c.rag.mesh; i++) await new Promise(res => setTimeout(res, 50));
    const rag = av.c.rag, m = rag.mesh; if (!m) return { err: 'no mesh' };
    const g = rag.qlod ? rag.qlod.base : m.geometry, P = g.attributes.position, n = P.count, si = g.attributes.skinIndex, sw = g.attributes.skinWeight, uv = g.attributes.uv, ix = g.index.array;
    const D = rag.defs, C = rag.rig && rag.rig.coarse, names = rag.bones.map((bn, k) => k < D.length ? D[k].name : (bn.name || (rag.extraBones && rag.extraBones[k - D.length] ? rag.extraBones[k - D.length].kind + rag.extraBones[k - D.length].name.slice(-1) : '#' + k)));
    const main = (v) => { let bk = 0, bw = -1; for (let k = 0; k < 4; k++) { const x = sw.getComponent(v, k); if (x > bw) { bw = x; bk = si.getComponent(v, k); } } return C ? C[bk] : bk; };
    const part = new Array(n); for (let v = 0; v < n; v++) part[v] = main(v);
    const nameOf = (k) => { const nm = names[k] || ''; const map = { pelvis: 'pelvis', chest: 'chest', head: 'head', uArmL: 'upper arm L', uArmR: 'upper arm R', lArmL: 'forearm L', lArmR: 'forearm R', uLegL: 'thigh L', uLegR: 'thigh R', lLegL: 'shin L', lLegR: 'shin R', hips: 'pelvis', upperarm_l: 'upper arm L', upperarm_r: 'upper arm R', forearm_l: 'forearm L', forearm_r: 'forearm R', thigh_l: 'thigh L', thigh_r: 'thigh R', shin_l: 'shin L', shin_r: 'shin R', hand_l: 'hand L', hand_r: 'hand R', fingers_l: 'fingers L', fingers_r: 'fingers R', middle_l: 'fingers L', middle_r: 'fingers R', foot_l: 'foot L', foot_r: 'foot R', toe_l: 'foot L', toe_r: 'foot R', handL: 'hand L', handR: 'hand R', fingersL: 'fingers L', fingersR: 'fingers R', middleL: 'fingers L', middleR: 'fingers R', footL: 'foot L', footR: 'foot R', spine_01: 'belly', spine_02: 'chest', neck: 'neck', clavicle_l: 'chest', clavicle_r: 'chest', upperarm_twist_l: 'upper arm L', upperarm_twist_r: 'upper arm R', forearm_twist_l: 'forearm L', forearm_twist_r: 'forearm R', thigh_twist_l: 'thigh L', thigh_twist_r: 'thigh R' }; return map[nm] || nm; };
    // the parts, with the trunk cut into neck / chest / belly by height and depth
    const sh = D.find(d => d.name === 'uArmL').a, hd = D.find(d => d.name === 'head').a, pel = D.find(d => d.name === 'pelvis'), ch = D.find(d => d.name === 'chest');
    const bellyY = (pel.center.y + ch.center.y) / 2 + 0.04, cz = ch.center.z;
    const label = new Array(n), OWN = rag.rig && rag.rig.tpart;
    for (let v = 0; v < n && !OWN; v++) { let L = nameOf(part[v]); const y = P.getY(v), z = P.getZ(v), x = P.getX(v);
      if (L === 'chest' || L === 'belly' || L === 'neck') L = y > sh.y + 0.03 && Math.abs(x) < 0.11 ? 'neck' : (y < bellyY && z > cz - 0.02 ? 'belly' : 'chest');
      if (L === 'head' && y < hd.y - 0.01) L = 'neck';
      label[v] = L; }
    // clothing: what isn't skin-coloured on the trunk, arms and legs (the scan's own colour under the point)
    const img = m.material.map && (m.material.map.userData.thumb || m.material.map.image); let px = null, W = 0, H = 0;
    if (img && img.data && img.width) { W = img.width; H = img.height; px = img.data; if (px.length !== W * H * 4) px = null; }
    else if (img) { try { W = Math.min(1024, img.width); H = Math.min(1024, img.height); const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const cx = cv.getContext('2d'); cx.drawImage(img, 0, 0, W, H); px = cx.getImageData(0, 0, W, H).data; } catch (e) { px = null; } }
    const flipY = m.material.map ? m.material.map.flipY : false;
    const col = (v) => { if (!px || !uv) return [200, 160, 140]; let u = uv.getX(v) % 1, t = uv.getY(v) % 1; if (u < 0) u += 1; if (t < 0) t += 1; const X = Math.min(W - 1, Math.floor(u * W)), Y = Math.min(H - 1, Math.floor((flipY ? 1 - t : t) * H)), o = (Y * W + X) * 4; return [px[o], px[o + 1], px[o + 2]]; };
    const isSkin = (c) => { const [r, g2, b2] = c, lum = (0.3 * r + 0.59 * g2 + 0.11 * b2) / 255; return r - b2 > 20 && r >= g2 && lum > 0.25 && r - b2 < 140; };
    const cloth = { chest: 'top (chest)', belly: 'top (belly)', neck: 'collar', 'upper arm L': 'sleeve L', 'upper arm R': 'sleeve R', pelvis: 'shorts (seat)', 'thigh L': 'shorts leg L', 'thigh R': 'shorts leg R', 'shin L': 'trouser/sock L', 'shin R': 'trouser/sock R', 'foot L': 'shoe L', 'foot R': 'shoe R', 'forearm L': 'cuff L', 'forearm R': 'cuff R' };
    // (a point's clothes-or-skin is smoothed over its neighbours: speckles of colour don't make pieces)
    const sk = new Float32Array(n); for (let v = 0; v < n; v++) sk[v] = isSkin(col(v)) ? 1 : 0;
    const nb = Array.from({ length: n }, () => []); for (let t = 0; t < ix.length; t += 3) { const a = ix[t], b2 = ix[t + 1], c = ix[t + 2]; nb[a].push(b2, c); nb[b2].push(a, c); nb[c].push(a, b2); }
    let s2 = sk; for (let it = 0; it < 6; it++) { const s3 = new Float32Array(n); for (let v = 0; v < n; v++) { let s = s2[v], k = 1; for (const q of nb[v]) { s += s2[q]; k++; } s3[v] = s / k; } s2 = s3; }
    // (a rebuilt body names its own parts, one a triangle, cut along smooth joins: rig_character.smooth_cuts)
    const TP = OWN ? Uint8Array.from(atob(OWN), ch => ch.charCodeAt(0)) : null, PN = OWN ? rag.rig.parts : null;
    if (TP && TP.length !== ix.length / 3) return { err: 'parts ' + TP.length + ' vs ' + ix.length / 3 + ' triangles' };
    if (TP) for (let t = 0; t < ix.length; t += 3) for (let k = 0; k < 3; k++) label[ix[t + k]] = label[ix[t + k]] || PN[TP[t / 3]];
    if (!WORN && !TP) for (let v = 0; v < n; v++) if (s2[v] < 0.4 && cloth[label[v]]) label[v] = cloth[label[v]];
    // pieces: each triangle to the label most of its corners have
    const pieces = new Map();
    for (let t = 0; t < ix.length; t += 3) { const L = [label[ix[t]], label[ix[t + 1]], label[ix[t + 2]]]; let k = L[1] === L[2] ? L[1] : L[0];
      if (TP) { k = PN[TP[t / 3]]; if (!WORN) { const cl = (s2[ix[t]] + s2[ix[t + 1]] + s2[ix[t + 2]]) / 3 < 0.4; if (cl && cloth[k]) k = cloth[k]; } } if (!pieces.has(k)) pieces.set(k, []); pieces.get(k).push(ix[t], ix[t + 1], ix[t + 2]); }
    // (a rebuilt body: its skin bones, each drawn as a dot on the piece of skin it sits on, coloured by its kind)
    const dots = [];
    if (rag.rig && rag.rig.skin) { const k = rag.rig.skin, inv = m.skeleton.boneInverses, Mx = new T.Matrix4(), hp = new T.Vector3();
      for (let j = 0; j < k.K; j++) { const bi = rag.rig.nd + j; if (!inv[bi]) continue; Mx.copy(inv[bi]).invert(); hp.setFromMatrixPosition(Mx);
        let bv = 0, bd = Infinity; for (let v = 0; v < n; v += 2) { const d = (P.getX(v) - hp.x) ** 2 + (P.getY(v) - hp.y) ** 2 + (P.getZ(v) - hp.z) ** 2; if (d < bd) { bd = d; bv = v; } }
        dots.push({ p: hp.clone(), k: label[bv], kind: k.kind[j] }); } }
    const DOT = [0xffffff, 0xff8c1a, 0x22d3ee, 0xfacc15, 0x4ade80];
    // pulled apart: each piece away from the middle of the body by where it sits. Two panels: the body's parts, and the
    // clothes over them (pulled off the same way)
    const mid = new T.Vector3(0, ch.center.y - 0.15, 0);
    const mat = new T.MeshLambertMaterial({ map: m.material.map, side: T.DoubleSide });
    const dotGeo = new T.SphereGeometry(0.006, 6, 4), dotMat = DOT.map(c => new T.MeshBasicMaterial({ color: c }));
    // (a scan with its arms down already hangs them: swung out a little instead, clear of the sides; told by where the
    // forearm hangs from the shoulder: further down than out)
    const fa = [...(pieces.get('forearm L') || pieces.get('hand L') || [])], fc = new T.Vector3();
    for (const v of fa) fc.add(new T.Vector3(P.getX(v), P.getY(v), 0)); if (fa.length) fc.divideScalar(fa.length);
    const hang = fa.length > 0 && (sh.y - fc.y) > Math.abs(fc.x - Math.abs(sh.x));
    const panel = (wantCloth, PW, PH, spread) => {
      const root = new T.Group(), labels = [];
      for (const [k, tri] of pieces) { const isCloth = Object.values(cloth).includes(k); if (tri.length < 30 || isCloth !== wantCloth) continue;
        const used = [...new Set(tri)], remap = new Map(used.map((v, i) => [v, i])), pos = new Float32Array(used.length * 3), uvs = new Float32Array(used.length * 2), c = new T.Vector3();
        // (the arms lowered to hang beside the body: an upright phone has no room for a T-pose)
        const arm = /^(upper arm|forearm|hand|fingers|sleeve|cuff)/.test(k), sx = k.endsWith(' L') ? 1 : -1, ang = arm ? (hang ? sx * 0.45 : -sx * 1.2) : 0, ca = Math.cos(ang), sa = Math.sin(ang), shx = sx * Math.abs(sh.x), shy = sh.y;
        const put = (v, i) => { let x = P.getX(v), y = P.getY(v); if (arm) { const dx = x - shx, dy = y - shy; x = shx + dx * ca - dy * sa; y = shy + dx * sa + dy * ca; } pos[i * 3] = x; pos[i * 3 + 1] = y; pos[i * 3 + 2] = P.getZ(v); c.x += x; c.y += y; c.z += P.getZ(v); };
        used.forEach((v, i) => { put(v, i); if (uv) { uvs[i * 2] = uv.getX(v); uvs[i * 2 + 1] = uv.getY(v); } });
        c.divideScalar(used.length);
        const gg = new T.BufferGeometry(); gg.setAttribute('position', new T.BufferAttribute(pos, 3)); if (uv) gg.setAttribute('uv', new T.BufferAttribute(uvs, 2)); gg.setIndex(tri.map(v => remap.get(v))); gg.computeVertexNormals();
        const mesh = new T.Mesh(gg, mat), off = c.clone().sub(mid); off.x *= spread[0]; off.y *= spread[1]; off.z = 0;
        mesh.position.copy(off); root.add(mesh);
        for (const d of dots) if (d.k === k) { let x = d.p.x, y = d.p.y; if (arm) { const dx = x - shx, dy = y - shy; x = shx + dx * ca - dy * sa; y = shy + dx * sa + dy * ca; }
          const s3 = new T.Mesh(dotGeo, dotMat[d.kind] || dotMat[0]); s3.position.set(x + off.x, y + off.y, d.p.z + 0.3); root.add(s3); } gg.computeBoundingBox(); const lo = gg.boundingBox.min.y; labels.push({ k, at: new T.Vector3(c.x + off.x, lo + off.y, c.z), cloth: isCloth }); }
      const sc = new T.Scene(); sc.background = new T.Color(BG); sc.add(root); sc.add(new T.HemisphereLight(0xffffff, 0x445566, 2.6)); const dl = new T.DirectionalLight(0xffffff, 1.6); dl.position.set(1, 2, 3); sc.add(dl);
      const bb = new T.Box3().setFromObject(root), cen = bb.getCenter(new T.Vector3()), size = bb.getSize(new T.Vector3());
      const aspect = PW / PH, hh = Math.max(size.y / 2, size.x / 2 / aspect) * 1.06;
      const cam = new T.OrthographicCamera(-hh * aspect, hh * aspect, hh, -hh, 0.01, 20); cam.position.set(cen.x, cen.y, 6); cam.lookAt(cen.x, cen.y, 0);
      const R = RS.renderer, W2 = PW * SC, H2 = PH * SC, rt = new T.WebGLRenderTarget(W2, H2), buf = new Uint8Array(W2 * H2 * 4); rt.texture.colorSpace = T.SRGBColorSpace;
      R.setRenderTarget(rt); R.render(sc, cam); R.readRenderTargetPixels(rt, 0, 0, W2, H2, buf); R.setRenderTarget(null);
      const cv = document.createElement('canvas'); cv.width = W2; cv.height = H2; const cx = cv.getContext('2d'), id = cx.createImageData(W2, H2);
      for (let y = 0; y < H2; y++) id.data.set(buf.subarray((H2 - 1 - y) * W2 * 4, (H2 - y) * W2 * 4), y * W2 * 4);
      cx.putImageData(id, 0, 0);
      for (const o of root.children) if (o.geometry !== dotGeo) o.geometry.dispose(); rt.dispose();
      return { png: cv.toDataURL('image/png'), lab: labels.map(l => { const s = l.at.clone().project(cam); return { k: l.k, x: (s.x + 1) / 2 * PW, y: (1 - s.y) / 2 * PH, cloth: l.cloth }; }) };
    };
    const bodyP = panel(false, 390, 500, [1.22, 1.13]), clothP = panel(true, 390, 190, [1.3, 1.15]);
    const labels = [...bodyP.lab, ...clothP.lab];
    // the joins today, in a few poses: triangles pulled past 2.5x their size (torn) and turned inside out (see-through)
    const T3 = new T.Vector3(), fw = new T.Vector3(0, 0, -1), side = new T.Vector3(1, 0, 0), base0 = RS.player.head.clone().addScaledVector(new T.Vector3(RS.player.fwd.x, 0, RS.player.fwd.z).normalize(), 4); base0.y = 0;
    let tt = 0; const step = (k, o = {}) => { for (let f = 0; f < k; f++) { RS.sim(1 / 60, 1 / 60); tt += 1 / 60; if (o.v) base0.addScaledVector(fw, -o.v / 60);
      const yaw = 0, q = new T.Quaternion().setFromEuler(new T.Euler(0, yaw - Math.PI, 0, 'YXZ')), hh2 = base0.clone(); hh2.y = 1.62;
      const rh = o.eat ? hh2.clone().add(new T.Vector3(0, -0.08, 0.12)) : hh2.clone().add(new T.Vector3(0.2, -0.55, 0.1));
      av.update(1 / 60, { t: 'p', c: w, h: hh2.toArray(), q: q.toArray(), l: hh2.clone().add(new T.Vector3(-0.2, -0.55, 0.1)).toArray(), rh: rh.toArray(), s: 1, st: 0, flat: 1 }); } };
    const tally = {}; let total = 0;
    const measure = (pose) => { let top = m; while (top.parent) top = top.parent; top.updateMatrixWorld(true); m.skeleton.update();
      const G = m.geometry, Pn = G.attributes.position, I2 = G.index.array, X = new Float32Array(Pn.count * 3); for (let v = 0; v < Pn.count; v++) { m.getVertexPosition(v, T3); X[v * 3] = T3.x; X[v * 3 + 1] = T3.y; X[v * 3 + 2] = T3.z; }
      const S2 = G.attributes.skinIndex, W2 = G.attributes.skinWeight, mn = (v) => { let bk = 0, bw = -1; for (let k = 0; k < 4; k++) { const x = W2.getComponent(v, k); if (x > bw) { bw = x; bk = S2.getComponent(v, k); } } return C ? C[bk] : bk; };
      const e = (i, j, A) => Math.hypot(A[i * 3] - A[j * 3], A[i * 3 + 1] - A[j * 3 + 1], A[i * 3 + 2] - A[j * 3 + 2]), BA = Pn.array, ks = [];
      for (let t = 0; t < I2.length; t += 3) { let hi = 0; for (const [i, j] of [[I2[t], I2[t + 1]], [I2[t + 1], I2[t + 2]], [I2[t + 2], I2[t]]]) { const l0 = e(i, j, BA); if (l0 > 2e-4) hi = Math.max(hi, e(i, j, X) / l0); } ks.push(hi); }
      const med = [...ks].sort((a, c) => a - c)[ks.length >> 1] || 1;
      for (let t = 0, k = 0; t < I2.length; t += 3, k++) { total++; const s = ks[k] / med; if (s <= 2.5) continue;
        const L = [...new Set([mn(I2[t]), mn(I2[t + 1]), mn(I2[t + 2])].map(nameOf))].sort().join(' + '); const key = L + ' (' + pose + ')'; tally[key] = (tally[key] || 0) + 1; } };
    step(40); measure('stand'); step(60, { v: 1.3 }); measure('walk'); step(40, { v: 3.4 }); measure('run'); step(40); for (let f = 0; f < 30; f++) step(1, { eat: 1 }); measure('eat');
    step(30); rag.setMode('ragdoll'); rag.parts.chest.body.velocity.set(0, 1, -3); step(45); measure('fall');
    av.remove && av.remove(); if (rag.group.parent) rag.group.parent.remove(rag.group);
    const top = Object.entries(tally).sort((a, c) => c[1] - a[1]).slice(0, 12);
    return { pc: [...pieces].map(([k, t]) => { let lo = 9, hi = -9; for (const v of t) { lo = Math.min(lo, P.getY(v)); hi = Math.max(hi, P.getY(v)); } return k + ":" + t.length / 3 + " y " + lo.toFixed(3) + "-" + hi.toFixed(3); }).join(", ") + " tris " + ix.length / 3 + " own " + !!TP + " geo " + (g === m.geometry), body: bodyP, cloth: clothP, parts: labels.map(l => l.k), joins: top, tris: ix.length / 3, bones: rag.bones.length };
  }, [w, RIG, BG, WORN, Math.max(2, +process.env.SHEET_SCALE || 2)]);
  if (r.err) { console.log(w, r.err); continue; }
  if (process.env.PIECES) console.log('pieces', r.pc);
  // the sheet: the picture, the labels and a title, as an upright phone screen
  const tags = (lab, y0) => { const placed = []; return lab.sort((a, c) => a.y - c.y).map(l => { const w = l.k.length * 5.4 + 8; const H0 = y0 + (y0 > 100 ? 190 : 500) - 12, hit = (x, y) => placed.some(q => x < q.x + q.w + 2 && q.x < x + w + 2 && y < q.y + 14 && q.y < y + 14);
    let x = Math.max(2, Math.min(388 - w, l.x - w / 2)), y = Math.min(H0, y0 + l.y + 1);
    found: for (const dx of [0, -(w / 2 + 4), w / 2 + 4, -(w + 6), w + 6]) for (const dy of [0, 8, -8, 16, -16, 24, -24, 32]) { const x2 = Math.max(2, Math.min(388 - w, x + dx)), y2 = Math.max(y0, Math.min(H0, y + dy)); if (!hit(x2, y2)) { x = x2; y = y2; break found; } }
    placed.push({ x, y, w });
    return `<div style="position:absolute;left:${x}px;top:${y}px;padding:1px 4px;border-radius:4px;background:${l.cloth ? '#2b6cb0' : '#c05621'}b0;font-size:9px;white-space:nowrap">${l.k}</div>`; }).join(''); };
  const html = `<html><body style="margin:0;background:${BG};font:600 11px system-ui;color:#fff">
<div style="position:absolute;left:0;top:0;width:390px;height:56px;padding:10px 14px;box-sizing:border-box"><div style="font-size:18px;letter-spacing:1px">${w.toUpperCase()}</div><div style="opacity:.75;font-weight:500">${RIG ? 'rebuilt' : 'today\'s body'}: ${r.parts.length} pieces, ${r.bones} bones, ${r.tris} triangles</div></div>
<img src="${r.body.png}" style="position:absolute;left:0;top:56px;width:390px;height:500px">
<div style="position:absolute;left:14px;top:560px;font-size:10px;opacity:.7">CLOTHING, PULLED OFF</div>
${RIG ? `<div style="position:absolute;right:10px;top:560px;font-size:8.5px;opacity:.9">dots: skin bones <span style="color:#fff">blend</span> <span style="color:#ff8c1a">spring</span> <span style="color:#22d3ee">corrective</span> <span style="color:#facc15">face</span> <span style="color:#4ade80">finger</span></div>` : ''}
<img src="${r.cloth.png}" style="position:absolute;left:0;top:574px;width:390px;height:190px">
${tags(r.body.lab, 56)}${tags(r.cloth.lab, 574)}
<div style="position:absolute;left:0;bottom:0;width:390px;height:58px;padding:6px 14px;box-sizing:border-box;font-weight:500;font-size:9.5px;opacity:.85">worst joins (triangles pulled past 2.5x): ${r.joins.slice(0, 3).map(([k, v]) => k + ' ' + v).join(', ') || 'none'}</div></body></html>`;
  const pg = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: +process.env.SHEET_SCALE || 1 }); await pg.setContent(html); await pg.screenshot({ path: path.join(out, w + (RIG ? '_rig' : '') + '.png') }); await pg.close();
  joins[w + (RIG ? '_rig' : '')] = { parts: r.parts, bones: r.bones, tris: r.tris, joins: r.joins };
  console.log(w, r.parts.length, 'parts', r.bones, 'bones;', r.joins.slice(0, 4).map(([k, v]) => k + ' ' + v).join(', '));
}
const jf = path.join(out, 'joins.json'); const prev = fs.existsSync(jf) ? JSON.parse(fs.readFileSync(jf)) : {};
fs.writeFileSync(jf, JSON.stringify(Object.assign(prev, joins), null, 1));
if (p.errors.length) console.log('errors', p.errors.slice(0, 3));
await b.close();
