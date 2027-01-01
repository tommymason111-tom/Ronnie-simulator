// (tools/home/film.mjs for the attack cards: bigger, 14 frames of an emote, from any side. node m5_film.mjs out/ lewis:siu,joe:worm:0:28 emote   person:emote:angle:frames)
// THE LOBBY'S PICTURES OF PEOPLE (assets/home: s_ standing, t_ emote buttons), step 1: films them
// with the game's own body code, on the test grid. Do this whenever somebody's model, shoulders, hands or emotes change, or the
// lobby shows the old ones. Step 2, tools/home/pack.py, makes the pictures.
//   node tools/home/film.mjs /tmp/film chloe                                          standing
//   node tools/home/film.mjs /tmp/film chloe:ears,chloe:wagamama emote                emotes (pack.py EM has everyone's four)
//   python3 tools/home/pack.py /tmp/film chloe
import { launch, newPage, startGame } from '/tmp/claude-0/-home-user-ronnie-simulator/f68db5ce-bb84-53a2-ab27-09aabf60dffa/scratchpad/sal/tests/lib/game.mjs'; import fs from 'fs';
const [,, dir, jobs, mode='spin', arg='1'] = process.argv; const OUT=dir.replace(/\/?$/,'/'); fs.mkdirSync(OUT,{recursive:true});
const b = await launch(), p = await newPage(b, { width: 390, height: 500 }); const t0=Date.now();
await startGame(p, { place: 'grid', mode: 'roam', dev: true }); console.log('ready', ((Date.now()-t0)/1000).toFixed(1));
const [FW,FH] = mode==='emote' ? [900,900] : [470,900];
await p.evaluate(([W,H]) => { RS.renderer.setAnimationLoop(null); sessionStorage.setItem('rs_rigall','1');
  const T = RS.THREE, K = window.K = { W, H };
  K.hands0 = (at,f) => { const H = K.pup ? K.pup.c.rag.height/1.68 : 1; return { l: [at.x+.24*H, f+.7*H, at.z-.02], rh: [at.x-.24*H, f+.7*H, at.z-.02] }; };
  K.stand = async (ch) => { const sp = RS.player.rig.position.clone(), at = K.at = new T.Vector3(sp.x + 2, 0, sp.z), q = [0,0,0,1]; RS.player.rig.position.set(at.x, sp.y, at.z - 12);
    K.fy = () => (RS.floorAt ? RS.floorAt(at.x, at.z) || 0 : 0); const fy = K.fy;
    K.pose = () => ({ t:'p', c: ch, h: [at.x, fy()+1.62, at.z], q, ...(K.hands||K.hands0)(at,fy()), s: 1, st: 0, flat: 1 });
    if (K.pup) { K.pup.c.rag.group.visible = false; } K.pup = RS.net.makeAvatar({ id: 'kit_'+ch, name: '', char: ch }); K.pup.noTag = true;
    for (let i = 0; i < 600; i++) { if (K.pup.c.rag.mesh && K.pup.c.rag.ready !== false && K.pup.c.rag.rig) break; RS.sim(1/30,1/30); K.pup.update(1/30, K.pose()); await new Promise(r => setTimeout(r, 25)); }
    for (let i = 0; i < 200 && !K.pup.c.rag.clips; i++) await new Promise(r => setTimeout(r, 25)); K.step(70); return { rig: !!K.pup.c.rag.rig, h: K.pup.c.rag.height } };
  K.step = (n=1, dt=1/30) => { for (let i=0;i<n;i++) { RS.sim(dt,dt); K.pup.update(dt, K.pose()); } };
  const rt = K.rt = new T.WebGLRenderTarget(W*2, H*2, { samples: 0, type: T.UnsignedByteType }); rt.isXRRenderTarget = true; rt.texture.colorSpace = T.SRGBColorSpace;
  K.L = new T.Group(); const add = (l,x,y,z) => { l.position.set(x,y,z); K.L.add(l); if (l.target) K.L.add(l.target); };
  add(new T.HemisphereLight(0xfff4e8, 0x5a6ab0, 1.5),0,1,0); add(new T.DirectionalLight(0xfff1dc, 2.4), 1.2, 2, 2.6); add(new T.DirectionalLight(0xffc868, 2.4), -2.2, 1.6, -1.8); add(new T.DirectionalLight(0x7fa0ff, 1.8), 2.2, 1.3, -1.8);
  K.cam = new T.PerspectiveCamera(16, W/H, .05, 60);
  K.shot = (a, o={}) => { for (const k in (K.pup.emote && K.pup.emote.props) || {}) { const q = K.pup.emote.props[k]; if (/goal|net/i.test(k) && q) (q.isObject3D ? q : q.group || q.mesh || {}).visible = false; } const S = RS.scene, r = RS.renderer, rag = K.pup.c.rag, em = K.pup.emote, keep = new Set(); const up = (x) => { while (x && x.parent && x.parent !== S) x = x.parent; if (x) keep.add(x); };
    up(rag.group); for (const k in (em && em.props) || {}) up(em.props[k]); const hid = []; for (const c of S.children) if (!keep.has(c) && c.visible) { c.visible = false; hid.push(c); }
    const bg = S.background, fog = S.fog, env = S.environment; S.background = null; S.fog = null; const fy = K.fy();
    S.add(K.L); K.L.position.set(K.at.x, fy, K.at.z); K.L.rotation.y = a; const vh = o.vh || 2.06, dist = vh/2/Math.tan(8*Math.PI/180), cy = (o.cy ?? .985) ; a += Math.PI; K.L.rotation.y = a; K.cam.position.set(K.at.x + Math.sin(a)*dist, fy + cy + .135, K.at.z + Math.cos(a)*dist); K.cam.lookAt(K.at.x, fy + cy, K.at.z);
    const cc = r.getClearColor(new T.Color()), ca = r.getClearAlpha(), te = r.toneMappingExposure, tm = r.toneMapping, sh = r.shadowMap.enabled; r.setClearColor(0, 0); r.toneMapping = T.ACESFilmicToneMapping; r.toneMappingExposure = .98;
    r.setRenderTarget(rt); r.clear(); r.render(S, K.cam); const px = new Uint8Array(W*2*H*2*4); r.readRenderTargetPixels(rt, 0, 0, W*2, H*2, px); r.setRenderTarget(null); r.setClearColor(cc, ca); r.toneMapping = tm; r.toneMappingExposure = te;
    S.remove(K.L); S.background = bg; S.fog = fog; for (const c of hid) c.visible = true;
    const c = document.createElement('canvas'); c.width = W*2; c.height = H*2; const g = c.getContext('2d'), im = g.createImageData(W*2, H*2); for (let y=0;y<H*2;y++) im.data.set(px.subarray((H*2-1-y)*W*8, (H*2-y)*W*8), y*W*8); g.putImageData(im, 0, 0);
    const d = document.createElement('canvas'); d.width = W; d.height = H; const q = d.getContext('2d'); q.imageSmoothingQuality = 'high'; q.drawImage(c, 0, 0, W, H); return d.toDataURL('image/png'); };
}, [FW,FH]);
const save = (n, u) => fs.writeFileSync(OUT + n + '.png', Buffer.from(u.split(',')[1], 'base64'));
for (const j of jobs.split(',')) { const [w, em, ang = 0, NF = 14, zo = 1] = j.split(':'); const i = await p.evaluate((w) => K.stand(w), w); console.log(w, JSON.stringify(i), ((Date.now()-t0)/1000).toFixed(1));
  if (mode === 'spin') for (let k = 0; k < +arg; k++) save(`${w}_${String(k).padStart(2,'0')}`, await p.evaluate(a => K.shot(a), k / +arg * Math.PI * 2));
  if (mode === 'hands') { const V = [[.22,.55],[.24,.7],[.2,.74],[.17,.66]]; for (let v = 0; v < V.length; v++) { await p.evaluate((y) => { const H = K.pup.c.rag.height/1.68; K.hands = (at,f) => ({ l: [at.x+y[0]*H, f+y[1]*H, at.z-.02], rh: [at.x-y[0]*H, f+y[1]*H, at.z-.02] }); K.step(40); }, V[v]); save(`h_${w}_${v}`, await p.evaluate(() => K.shot(0))); } }
  if (mode === 'emote') { const inf = await p.evaluate(async (id) => { let n = 0; while (!RS.emoteStats.ready && n++ < 1500) K.step(); K.step(10); K.pup.emote.start(id); return { n, id: K.pup.emote.id }; }, em); console.log(' emote', JSON.stringify(inf), ((Date.now()-t0)/1000).toFixed(1)); const info = await p.evaluate(async (id) => { const v = (performance.getEntriesByType('resource').map(r=>r.name).find(n=>/emotes\.js/.test(n))||'').split('?')[1]; const E = await import('/js/emotes.js' + (v ? '?' + v : '')).catch(()=>null), e = E && E.emoteInfo(id); return { cam: e && e.cam || 1, dur: e && e.dur || 5 }; }, em);
    const st = Math.max(4, Math.ceil(Math.min(info.dur, 10) * 30 / NF)), vh = 2.5 * Math.max(1, Math.min(1.45, info.cam)); let k = 0;
    for (;;) { if (!(await p.evaluate(() => K.pup.emote.active)) || k >= NF) break; save(`e_${w}_${em}${ang == 0 ? '' : ang > 2.75 ? '_g' : ang > 2 ? '_f' : '_s'}_${String(k).padStart(2,'0')}`, await p.evaluate((a) => K.shot(a[1], { vh: a[0], cy: a[0]*.5-.14 }), [vh / zo, +ang])); k++; await p.evaluate((n) => K.step(n), st); }
    fs.writeFileSync(OUT + `e_${w}_${em}.json`, JSON.stringify({ n: k, st, vh })); console.log(' frames', k); }
  console.log(' done', ((Date.now()-t0)/1000).toFixed(1)); }
if (p.errors.length) console.log([...new Set(p.errors)].slice(0, 3).join('\n')); await b.close();
