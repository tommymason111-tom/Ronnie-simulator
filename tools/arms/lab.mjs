// THE ARMS WITHOUT THE GAME: a person's arms as the game posed them (tools/arms/shot.mjs with EVAL='window.__dump=1' writes <who>_<what>.json), put through
// js/armskin.js again and drawn in grey and in their own skin from four sides, in a few seconds. Inside-out skin and holes are magenta.
// From tests/: node ../tools/arms/lab.mjs <dump folder> <out.png> ronnie_ketchup [...]   RAW=1: as they were   HAND=R|L   GREY=1 only grey   FAR=metres
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
import { launch } from '../../tests/lib/game.mjs';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..'), [dir, out, ...who] = process.argv.slice(2), E = process.env;
const b = await launch(), p = await b.newPage({ viewport: { width: 1240, height: 320 * who.length } });
p.on('console', m => console.log('  ', m.text().slice(0, 400))); p.on('pageerror', e => console.log('ERR', e.message, (e.stack || '').split('\n').slice(0, 4).join(' ')));
await p.route('**/*', r => { const u = new URL(r.request().url()); let f = u.pathname === '/' ? null : u.pathname.startsWith('/three/') ? path.join(ROOT, 'tests/node_modules', u.pathname) : u.pathname.startsWith('/dump/') ? path.join(path.resolve(dir), u.pathname.slice(6)) : path.join(ROOT, u.pathname);
  if (!f) return r.fulfill({ contentType: 'text/html', body: '<script type="importmap">{"imports":{"three":"/three/build/three.module.js","three/addons/":"/three/examples/jsm/"}}</script><body style="margin:0"><canvas id=c></canvas>' });
  return fs.existsSync(f) ? r.fulfill({ body: fs.readFileSync(f), contentType: /\.m?js$/.test(f) ? 'application/javascript' : 'application/json' }) : r.abort(); });
await p.goto('http://game.local/');
const url = await p.evaluate(async ({ who, raw, hand, grey, far, el }) => {
  const T = await import('three'), { finishArms } = raw ? {} : await import('/js/armskin.js'), W = 1240, H = 320 * who.length, R = new T.WebGLRenderer({ canvas: document.getElementById('c'), antialias: true, preserveDrawingBuffer: true }); R.setSize(W, H); R.setScissorTest(true); R.setClearColor(0x30343a);
  for (let w = 0; w < who.length; w++) { const d = await (await fetch('/dump/' + who[w] + '.json')).json(); let A = { pos: Float32Array.from(d.pos), nrm: Float32Array.from(d.nrm), uv: Float32Array.from(d.uv), si: Uint16Array.from(d.si), sw: Float32Array.from(d.sw), ix: Uint32Array.from(d.ix), tone: d.tone && Float32Array.from(d.tone) };
    if (!raw) { const t0 = performance.now(); A = finishArms(A, { hands: d.hh, arm: d.arm, names: d.names }); console.log(who[w], 'finished in', Math.round(performance.now() - t0), 'ms', A.say || '', 'points', A.pos.length / 3, 'tris', A.ix.length / 3); }
    const n = A.pos.length / 3, Q = new Float32Array(n * 3), N = new Float32Array(n * 3), B = d.bm; let err = 0;
    for (let i = 0; i < n; i++) { const x = A.pos[i * 3], y = A.pos[i * 3 + 1], z = A.pos[i * 3 + 2], nx = A.nrm[i * 3], ny = A.nrm[i * 3 + 1], nz = A.nrm[i * 3 + 2];
      for (let c = 0; c < 4; c++) { const k = A.sw[i * 4 + c]; if (!k) continue; const o = A.si[i * 4 + c] * 16; for (let r = 0; r < 3; r++) { Q[i * 3 + r] += k * (B[o + r] * x + B[o + 4 + r] * y + B[o + 8 + r] * z + B[o + 12 + r]); N[i * 3 + r] += k * (B[o + r] * nx + B[o + 4 + r] * ny + B[o + 8 + r] * nz); } } }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(Q, 3)); g.setAttribute('normal', new T.BufferAttribute(N, 3)); g.setAttribute('uv', new T.BufferAttribute(A.uv, 2)); g.setIndex(new T.BufferAttribute(A.ix, 1)); g.applyMatrix4(new T.Matrix4().fromArray(d.view));
    const tex = d.pic ? await new T.TextureLoader().loadAsync(d.pic) : null; if (tex) { tex.flipY = false; tex.colorSpace = T.SRGBColorSpace; tex.generateMipmaps = true; }
    // (the picture was read off the chip bottom row first)
    const mk = (map) => { const m = new T.MeshLambertMaterial({ map, side: T.DoubleSide, color: map ? 0xffffff : 0xb9a89c }); m.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', 'if (!gl_FrontFacing) outgoingLight = vec3(1.0, 0.0, 0.8);\n#include <opaque_fragment>'); }; return m; };
    const sc = new T.Scene(); sc.add(new T.HemisphereLight(0xdfe8ff, 0x777066, 1.3)); const s1 = new T.DirectionalLight(0xffffff, 2.4); s1.position.set(-0.6, 1, 0.5); sc.add(s1); const mesh = new T.Mesh(g, mk(grey ? null : tex)); sc.add(mesh);
    // (round the hand's middle: the knuckles' mean as posed)
    const bb = new T.Vector3(), v = new T.Vector3(), F = d.hh['lArm' + hand].fingers; let c = 0; const wr = d.arm[hand].wr, at = el ? d.arm[hand].el : F.index.mcp.map((x, i) => (x * 1.4 + wr[i] * 0.6) / 2), G = g.attributes.position; for (let i = 0; i < n; i++) if (Math.hypot(A.pos[i * 3] - at[0], A.pos[i * 3 + 1] - at[1], A.pos[i * 3 + 2] - at[2]) < (el ? 0.09 : 0.05)) { bb.add(v.fromBufferAttribute(G, i)); c++; } bb.multiplyScalar(1 / Math.max(1, c));
    const dirs = [bb.clone().negate().normalize(), new T.Vector3(1, 0.3, 0.2), new T.Vector3(-1, 0.3, 0.2), new T.Vector3(0, 1, -0.5)];
    dirs.forEach((q, k) => { const cam = new T.PerspectiveCamera(24, 310 / 320, 0.01, 5); cam.position.copy(bb).addScaledVector(q.normalize(), far); cam.lookAt(bb); R.setViewport(k * 310, H - (w + 1) * 320, 310, 320); R.setScissor(k * 310, H - (w + 1) * 320, 310, 320); R.render(sc, cam); }); }
  return R.domElement.toDataURL('image/png');
}, { who, raw: !!E.RAW, hand: E.HAND || 'R', grey: !!E.GREY, far: +E.FAR || 0.42, el: !!E.ELBOW });
fs.writeFileSync(out, Buffer.from(url.split(',')[1], 'base64')); await b.close();
