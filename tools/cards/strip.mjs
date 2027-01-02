// THE ATTACK CARDS, FRAME BY FRAME: one card's film strip, to see how it moves (no game: just the card on a picture of the pub).
//   node tools/cards/strip.mjs out/ trip,siu           a strip each: every 0.1 s, told to go at 2.0
//   STEP=0.05 FROM=0 TO=0.8 W=390 H=844 BG=pub.png ...
import { createRequire } from 'module'; import http from 'http'; import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url'; import { execFileSync } from 'child_process';
const { chromium } = createRequire('/')('playwright'), ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '../..'), [, , out, keys] = process.argv, E = process.env, STEP = +(E.STEP || 0.1), FROM = +(E.FROM || 0), TO = +(E.TO || 2.3), W = +(E.W || 390), H = +(E.H || 844), OUT = +(E.OUT || 2), COLS = +(E.COLS || 8), Y0 = +(E.Y0 ?? 0.2), Y1 = +(E.Y1 ?? 0.72), SC = +(E.SC || 0.62); fs.mkdirSync(out, { recursive: true });
const T = { '.js': 'text/javascript', '.webp': 'image/webp', '.png': 'image/png' }, srv = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]); if (u === '/') { r.setHeader('content-type', 'text/html'); r.end(`<!doctype html><meta charset="utf-8"><body style="margin:0;background:#4a4038 url(/bg) center/cover;width:100vw;height:100vh"><div id="touch"></div>`); return; } const f = u === '/bg' ? E.BG || '' : path.join(ROOT, u); if (!f || !fs.existsSync(f)) { r.statusCode = 404; r.end(); return; } r.setHeader('content-type', T[path.extname(f)] || 'application/octet-stream'); r.end(fs.readFileSync(f)); }).listen(0);
const b = await chromium.launch(), p = await b.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: +(E.DPR || 1) }); p.on('pageerror', e => console.log('ERR', e.message)); p.on('console', m => /warn|error/.test(m.type()) && !/404/.test(m.text()) && console.log(m.text()));
await p.goto(`http://localhost:${srv.address().port}/`); await p.evaluate(async () => { const m = await import('/js/attackcards.js'); window.C = new m.AttackCards(); C.hand = true; });
for (const k of keys.split(',')) { const st = await p.evaluate(async (k) => { const t = performance.now(), s = await C.warm(k); const r = { ms: Math.round(performance.now() - t), n: s && s.root.querySelectorAll('canvas').length, a: s && s.ins.length, o: s && s.outs.length, kf: s && s.ins.reduce((n, a) => n + a.effect.getKeyframes().length, 0), mb: s && +(s.cvs.reduce((n, c) => n + c.width * c.height * 4, 0) / 1e6).toFixed(1) }; C.show(k); return r; }, k); console.log(k, JSON.stringify(st));
  const L = []; for (let i = 0, t = FROM; t <= TO + 1e-6; i++, t = FROM + i * STEP) { await p.evaluate(([t, o]) => { C.at(t, t >= o ? t - o : -1); }, [t, OUT]); const f = `${out}/_${k}_${String(i).padStart(2, '0')}.png`; await p.screenshot({ path: f, clip: { x: 0, y: Math.round(H * Y0), width: W, height: Math.round(H * (Y1 - Y0)) } }); L.push([f, t.toFixed(2)]); }
  await p.evaluate(() => C.off());
  execFileSync('python3', ['-c', `import sys,json
from PIL import Image,ImageDraw
L=json.loads(sys.argv[1]);C=int(sys.argv[2]);S=float(sys.argv[3]);I=[Image.open(f).convert('RGB') for f,_ in L];w=round(${W}*S);h=round(I[0].height/I[0].width*w);R=-(-len(L)//C);o=Image.new('RGB',(C*(w+4),R*(h+4)),(255,255,255))
for i,(m,(f,t)) in enumerate(zip(I,L)):
    m=m.resize((w,h),Image.LANCZOS);ImageDraw.Draw(m).text((5,3),t,fill=(255,255,0));o.paste(m,((i%C)*(w+4),(i//C)*(h+4)))
o.save(sys.argv[4],quality=88)`, JSON.stringify(L), String(COLS), String(SC), `${out}/${k}.jpg`]); for (const [f] of L) fs.unlinkSync(f); }
await b.close(); srv.close();
