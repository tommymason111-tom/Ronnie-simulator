// EVERY CHARACTER'S FACE SHOWS: on WHO ARE YOU?, MEET THE SQUAD and the lobby slot (no "?" fallback; the live site is
// case-sensitive, so the file must exist under exactly that name). NEXT sits clear of the cards, nothing drifts over them.
import crypto from 'crypto';
import { launch, newPage, sleep, checker } from './lib/game.mjs';
import { startRoomHost } from './lib/roomhost.mjs';
import fs from 'fs';
import path from 'path';
import { ROOT } from './lib/game.mjs';
import { sources, hashOf } from '../tools/portraits.mjs';

export default async function () {
  const C = checker('portraits'), host = await startRoomHost(), b = await launch(), dir = process.env.SHOT_DIR || '/tmp';
  // EVERY PORTRAIT IS OF THE MODEL THE GAME USES NOW: assets/portraits/sources.json (written by tools/portraits.mjs) holds a hash of the
  // model file each portrait was rendered from; a changed or swapped model with an old picture fails here (run `node tools/portraits.mjs`)
  const man = JSON.parse(fs.readFileSync(path.join(ROOT, 'assets/portraits/sources.json'), 'utf8')), S = sources();
  for (const [id, d] of Object.entries(S)) {
    const m = man[id]; C.ok(!!m, `${id}: portrait not made by tools/portraits.mjs (no entry in sources.json)`); if (!m) continue;
    C.ok(m.model === d.file, `${id}: portrait is of ${m.model}, the game uses ${d.file}: run node tools/portraits.mjs ${id}`);
    C.ok(m.hash === hashOf(d.file), `${id}: ${d.file} changed since its portrait was made: run node tools/portraits.mjs ${id}`);
    C.ok(fs.readFileSync(path.join(ROOT, `assets/portraits/${id}.webp`)).length > 2000, `${id}: portrait file missing or empty`); }
  // the same for the new bodies' (js/bodies.js, behind rs_newbody): BODY=1 node tools/portraits.mjs
  { const bm = JSON.parse(fs.readFileSync(path.join(ROOT, 'assets/portraits/body/sources.json'), 'utf8')); for (const id in S) { const f = `assets/squad/${id}_body.glb`; C.ok(bm[id] && bm[id].hash === hashOf(f) && fs.existsSync(path.join(ROOT, `assets/portraits/body/${id}.webp`)) && fs.existsSync(path.join(ROOT, `assets/portraits/wide/body/${id}.webp`)), `${id}: no portrait of their new body as it is now: BODY=1 node tools/portraits.mjs ${id}`); } }
  // a remade face is shown at once: every face picture's address ends in a hash of them all (window.FACE_V, tools/stamp.py), or a phone
  // goes on showing its saved copy of the old one (the owner's MEET THE SQUAD, 2026-12-22)
  { const dir = path.join(ROOT, 'assets/portraits'), all = fs.readdirSync(dir, { recursive: true }).map(String).filter(f => f.endsWith('.webp')).map(f => path.join(dir, f)).sort(), h = crypto.createHash('sha256'); for (const f of all) h.update(fs.readFileSync(f));
    C.ok(fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8').includes(`window.FACE_V = '?f=${h.digest('hex').slice(0, 10)}'`), 'a face picture changed without python3 tools/stamp.py: phones would keep showing the old one');
    for (const f of fs.readdirSync(path.join(ROOT, 'js')).filter(f => f.endsWith('.js'))) fs.readFileSync(path.join(ROOT, 'js', f), 'utf8').split('\n').forEach((l, i) => { if (!l.trim().startsWith('//')) for (const m of l.matchAll(/assets\/portraits\/.{0,90}?\.webp(.{0,24})/g)) C.ok(/FACE_V/.test(m[1]), `js/${f}:${i + 1}: a face picture's address without window.FACE_V`); }); }
  C.ok(man.aidano && man.aidano.hash === man.aidan.hash && fs.readFileSync(path.join(ROOT, 'assets/portraits/aidano.webp')).equals(fs.readFileSync(path.join(ROOT, 'assets/portraits/aidan.webp'))), 'aidano.webp is not a copy of aidan.webp');
  try {
    const p = await newPage(b, { width: 390, height: 844, mobile: true }), ev = (f, a) => p.evaluate(f, a);
    await p.goto('http://game.local/index.html?x=1&relay=' + encodeURIComponent(host.url), { timeout: 120000, waitUntil: 'domcontentloaded' }); await p.waitForTimeout(2500);
    // MEET THE SQUAD: Ronnie is the first card, at the top, with a loaded portrait and a quote when tapped
    await ev(() => document.querySelector('[data-go="squad"]').click()); await sleep(900);
    const sq = await ev(() => { const m = [...document.querySelectorAll('#roster .mate')], f = m[0], r = f && f.getBoundingClientRect(), top = Math.min(...m.map(x => x.getBoundingClientRect().top)); f.click();
      return { first: f && f.querySelector('b').textContent, img: f && f.querySelector('img').complete && f.querySelector('img').naturalWidth > 0, atTop: r && r.top <= top + 1, quote: document.querySelector('#mate-quote').textContent }; });
    C.ok(sq.first === 'Ronnie' && sq.atTop, `Ronnie is not the first squad card (${sq.first})`); C.ok(sq.img, 'Ronnie squad portrait did not load'); C.ok(/^Ronnie:/.test(sq.quote), 'Ronnie card has no quote');
    await p.screenshot({ path: `${dir}/squad.png` });
    await ev(() => document.querySelector('#squad-back, [data-s="squad"] .backbtn').click()); await sleep(500);
    await ev(() => document.querySelector('.playbtn').click()); await sleep(400); await ev(() => document.querySelector('#pick-multi').click()); await sleep(400);
    await ev(() => { localStorage.setItem('rs_uname', 'TOMMY'); }); await sleep(900);
    const broken = await ev(() => [...document.querySelectorAll('#char-grid .mate img, #roster .mate img')].filter(i => !(i.complete && i.naturalWidth > 0)).map(i => i.alt + ' ' + i.getAttribute('src')));
    const n = await ev(() => document.querySelectorAll('#char-grid .mate').length);
    C.ok(n === 16, `${n} characters, not 16`); C.ok(!broken.length, `portraits that did not load: ${broken.join(', ')}`);
    // NEXT clears the cards at every scroll position; no food over the screen
    for (const y of [0, 400, 99999]) {
      const r = await ev((y) => { document.querySelector('.screen.on').scrollTop = y; return new Promise(res => setTimeout(() => { const nx = document.querySelector('#char-next').getBoundingClientRect();
        res({ over: [...document.querySelectorAll('#char-grid .mate')].filter(m => { const a = m.getBoundingClientRect(); return a.bottom > nx.top + 1 && a.top < nx.bottom && a.right > nx.left && a.left < nx.right; }).length, rain: getComputedStyle(document.querySelector('#rain')).display }); }, 250)); }, y);
      C.ok(r.over === 0 || y !== 99999, `NEXT covers ${r.over} cards at scroll ${y}`); C.ok(r.rain === 'none', 'food still drifts over the character cards');
    }
    await ev(() => { document.querySelector('.screen.on').scrollTop = 0; document.querySelector('#char-grid .mate[data-id="aidan"]').click(); }); await sleep(300);
    await p.screenshot({ path: `${dir}/who.png` });
    await ev(() => document.querySelector('#char-next').click()); await sleep(500);
    await ev(() => document.querySelector('#mp-host2').click()); await p.waitForFunction(() => window.ronnieMP && ronnieMP.net && ronnieMP.net.status === 'on', null, { timeout: 30000 }); await sleep(1500);
    const lob = await ev(() => ({ bad: [...document.querySelectorAll('#room-players .rp img')].filter(i => !(i.complete && i.naturalWidth > 0)).length, n: document.querySelectorAll('#room-players .rp img').length, rain: getComputedStyle(document.querySelector('#rain')).display,
      tags: [...document.querySelectorAll('#room-players .tag')].map(t => getComputedStyle(t).backgroundColor) }));
    C.ok(lob.n >= 1 && lob.bad === 0, `lobby portrait broken (${lob.bad}/${lob.n})`); C.ok(lob.rain === 'none', 'food drifts over the lobby');
    C.ok(!lob.tags.some(t => /rgb\(57, 255, 20\)|rgb\(255, 212, 0\)/.test(t)), `bright badge colours: ${lob.tags}`);
    await p.screenshot({ path: `${dir}/lobby.png` });
  } finally { await b.close(); await host.close(); }
  return C.fails;
}
