// window.__lit(): everybody in the game's world, drawn on their own a moment and their pixels read: is anyone a black shape? Each is
// { who, mean (0-255, how light they are), lit (what share of them is lighter than near-black), up (their skin has something on the chip) }.
// Their own colours only (their self-lighting turned right up), so a dark room or a black jumper doesn't matter. Added with addInitScript
window.__lit = () => {
  const T = RS.THREE, r = RS.renderer, sc = RS.scene, D = RS.director, out = [], W = 48, H = 96, rt = new T.WebGLRenderTarget(W, H), px = new Uint8Array(W * H * 4);
  const names = new Map(), own = (c, n) => { if (c && c.rag && c.rag.mesh) names.set(c.rag.mesh, n || c.id || c.char || 'someone'); };
  for (const c of RS.cast || []) own(c); own(RS.tommy, 'tommy'); if (D && D.date) for (const k of ['ron', 'chloe', 'waiter']) own(D.date[k], 'date ' + k); try { for (const p of RS.net.players.values()) own(p.avatar, 'player ' + p.char); } catch (e) { /* on your own */ }
  const all = []; sc.traverse(o => { if (!o.isMesh || !o.geometry || !o.geometry.attributes.position) return; const m = [].concat(o.material)[0]; if (m && m.map && m.map.userData && m.map.userData.lum) all.push(o); });
  const was = { bg: sc.background, rt: r.getRenderTarget(), auto: r.shadowMap.autoUpdate, col: r.getClearColor(new T.Color()), a: r.getClearAlpha(), clip: r.clippingPlanes, ac: r.autoClear };
  sc.background = null; r.shadowMap.autoUpdate = false; r.setClearColor(0, 0); r.clippingPlanes = []; r.autoClear = true; const lights = []; sc.traverse(o => { if (o.isLight) { lights.push([o, o.layers.mask]); o.layers.enable(9); } });
  try { for (const o of all) { if (![].concat(o.material)[0].emissive) continue; const b = new T.Box3(); if (o.isSkinnedMesh && o.computeBoundingBox) { const g = o.boundingBox; o.computeBoundingBox(); b.copy(o.boundingBox).applyMatrix4(o.matrixWorld); o.boundingBox = g; } else b.setFromObject(o); if (b.isEmpty()) continue;
      const c = b.getCenter(new T.Vector3()), s = b.getSize(new T.Vector3()), h = Math.max(s.y, 0.2) * 0.55, cam = new T.OrthographicCamera(-h / 2, h / 2, h, -h, 0.01, 6); cam.position.set(c.x + 2, c.y, c.z + 2); cam.lookAt(c); cam.updateMatrixWorld(); cam.layers.set(9);
      const hid = []; for (let q = o; q; q = q.parent) if (!q.visible) { hid.push(q); q.visible = true; } const mask = o.layers.mask, cull = o.frustumCulled, M = [].concat(o.material), em = M.map(m => (m.emissive ? m.emissive.getHex() : 0)); o.layers.set(9); o.frustumCulled = false; for (const m of M) if (m.emissive) m.emissive.setHex(0xffffff);
      r.setRenderTarget(rt); r.clear(); r.render(sc, cam); r.readRenderTargetPixels(rt, 0, 0, W, H, px); o.layers.mask = mask; o.frustumCulled = cull; M.forEach((m, i) => { if (m.emissive) m.emissive.setHex(em[i]); }); for (const q of hid) q.visible = false;
      let n = 0, t = 0, l = 0; for (let i = 0; i < px.length; i += 4) if (px[i + 3] > 100) { n++; const v = (px[i] + px[i + 1] + px[i + 2]) / 3; t += v; if (v > 14) l++; }
      const p = r.properties.get(M[0].map); out.push({ who: names.get(o) || o.name || o.parent && o.parent.name || 'someone', n, mean: n ? +(t / n).toFixed(1) : -1, lit: n ? +(l / n).toFixed(2) : 0, up: !!(p && p.__webglTexture) }); }
  } finally { sc.background = was.bg; r.shadowMap.autoUpdate = was.auto; r.setClearColor(was.col, was.a); r.clippingPlanes = was.clip; r.autoClear = was.ac; r.setRenderTarget(was.rt); for (const [o, m] of lights) o.layers.mask = m; rt.dispose(); }
  return out;
};
window.__black = () => __lit().filter(o => o.n > 60 && (o.mean < 8 || o.lit < 0.12));
