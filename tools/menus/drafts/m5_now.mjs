// each person's real card, in the pub: <id>.png as it is, and the same view with nothing on it (bg/)
const S = '/tmp/claude-0/-home-user-ronnie-simulator/f68db5ce-bb84-53a2-ab27-09aabf60dffa/scratchpad/'; const { launch, newPage, startGame, sleep } = await import(S + 'sal/tests/lib/game.mjs');
const t0 = Date.now(), el = () => ((Date.now() - t0) / 1000).toFixed(1), b = await launch(), p = await newPage(b, { width: 390, height: 844, mobile: true, dsf: 2 });
await startGame(p, { place: 'pub', mode: 'everyone' }); await sleep(1500); console.log('in', el());
await p.evaluate(() => { RS.renderer.setAnimationLoop(null); RS.director.nextAttackT = 1e9; const T = RS.THREE; window.K = {
  run(n) { for (let i = 0; i < n; i++) RS.sim(1 / 30, 1 / 30); },
  draw() { RS.renderer.render(RS.scene, RS.player.camera); } }; K.run(20); });
for (const j of process.argv[2].split(',')) { const [id, key, yaw = 0] = j.split(':');
  const r = await p.evaluate(async ([id, key, yaw]) => { const D = RS.director, P = RS.player, fx = D.g.fx; D.nextAttackT = 1e9; for (const e of document.querySelectorAll('[data-hid]')) { e.style.removeProperty('visibility'); delete e.dataset.hid; }
    for (const o of RS.cast) if (o.state === 'act') o.state = 'idle'; fx.endCutscene && fx.endCutscene(); fx.hideCard(); P.clearEffects && P.clearEffects(); D.pending = null; D.hold = null; K.run(4); for (const o of [...RS.cast, RS.tommy]) { if (!o || !o.rag) continue; if (o.rag.group) o.rag.group.visible = false; o.bubble.visible = false; o.bubble.layers.mask = 0; if (o.id !== id && o.rag.placeAt) o.rag.placeAt(P.head.x + 9, P.head.z + 6, 0); } K.run(3);
    const c = id === 'tommy' ? RS.tommy : RS.cast.find(x => x.id === id); if (!c) return 'no ' + id + ' ' + RS.cast.map(x => x.id).join();
    if (id === 'tommy') { c.attacks = true; c.devTrip = true; c.directed = true; } P.flatYaw = +yaw; P.flatPitch = 0; if (c.rag.group) c.rag.group.visible = true; c.bubble.layers.mask = 1;
    if (!D.launch({ c, attack: { key } })) return 'launch failed'; let n = 0; for (; n < 400 && !D.pending; n++) RS.sim(1 / 30, 1 / 30); K.run(48); for (const o of [...RS.cast, RS.tommy]) if (o && o !== c && o.rag && o.rag.group) o.rag.group.visible = false; for (const e of document.querySelectorAll('.rsb')) e.style.display = 'none'; for (const e of document.querySelectorAll('body *')) if (/in the building|Ronnie's in/.test(e.textContent) && e.children.length < 3 && !e.querySelector('canvas,button')) e.style.opacity = 0; K.run(1); K.draw(); await new Promise(r => setTimeout(r, 120)); K.draw();
    const h = c.headPos ? c.headPos(new RS.THREE.Vector3()) : c.pos, q = P.camera.getWorldPosition(new RS.THREE.Vector3()); return { n, pend: !!D.pending, card: fx.cardShowing, d: +h.distanceTo(q).toFixed(2), yaw: P.flatYaw }; }, [id, key, yaw]);
  await p.screenshot({ path: S + `ly2/now/${id}_${key}.png` });
  const k = await p.evaluate(async () => { const fx = RS.director.g.fx, cam = RS.player.camera, hid = []; for (const c of cam.children) if (c.visible && !c.isLight) { c.visible = false; hid.push(c); } RS.scene.traverse(o => { if (o.isSprite && o.visible) { o.visible = false; hid.push(o); } });
    const keep = new Set(); for (const c of document.querySelectorAll('canvas')) if (c.width > 300 && c === RS.renderer.domElement) for (let e = c; e; e = e.parentElement) keep.add(e); for (const e of document.querySelectorAll('body *')) if (!keep.has(e) && getComputedStyle(e).visibility !== 'hidden') { e.style.setProperty('visibility', 'hidden', 'important'); e.dataset.hid = 1; }
    K.draw(); await new Promise(r => setTimeout(r, 60)); K.draw(); window.__hid = hid; return hid.length; });
  await p.screenshot({ path: S + `ly2/bg/${id}_${key}.png` }); await p.evaluate(() => { for (const o of window.__hid) o.visible = true; });
  console.log(id, key, JSON.stringify(r), k, el()); }
console.log(p.errors.slice(0, 2).join('|')); await b.close(); process.exit(0);
