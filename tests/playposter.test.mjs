// THE PLAY SCREEN (the fight poster, js/playposter.js): every game draws its poster with a still picture (not blank),
// its name and the "vs" strap; no emoji anywhere on it (hand-drawn icons only); nothing on it overlaps anything else,
// is cut off or needs scrolling on an upright phone, a phone on its side and a computer; the FPS box stays hidden;
// on a Quest (IWER) PLAY IN VR shows and every button is hit where it's drawn; PLAY still starts the game.
// SHOT_DIR: where the screenshots go (poster_phone.png, poster_vr.png, poster-<w>x<h>-<mode>.png).
import { launch, newPage, checker, sleep } from './lib/game.mjs';

const PLACE = { sweep: 'shop', bbq: 'garden', date: 'restaurant', chonkoff2: 'bedroom' };

// in the page: what's wrong with the poster as it stands
function inspect() {
  const ui = document.getElementById('ui'), bad = [], vw = innerWidth, vh = innerHeight, R = (el) => el.getBoundingClientRect();
  const shown = (el) => el && el.offsetParent !== null && R(el).width > 0;
  // no emoji: the words, and every attribute that could show (the HOW TO PLAY pages are their own screen)
  const EMO = /\p{Extended_Pictographic}|️/u;
  const walk = document.createTreeWalker(ui, NodeFilter.SHOW_TEXT);
  for (let n; (n = walk.nextNode());) { if (n.parentElement.closest('#ui-howto')) continue; if (EMO.test(n.nodeValue)) bad.push('emoji on the panel: ' + n.nodeValue.trim().slice(0, 40)); }
  for (const el of ui.querySelectorAll('[title], [aria-label]')) if (!el.closest('#ui-howto') && EMO.test((el.title || '') + (el.getAttribute('aria-label') || ''))) bad.push('emoji in a label');
  // the parts, each on screen, inside the panel, not cut off, not on top of each other
  const parts = ['#back-menu', '.ui-pres', '.ui-frame', '#ui-mode', '#ui-vs', '#ui-chips', '#enter-vr', '#play-flat', '#ui-howto-btn', '#sound', '#ui-change', '#status', '#ui-who']
    .map(s => [s, ui.querySelector(s)]).filter(([, el]) => shown(el) && (el.id !== 'ui-who' || el.innerHTML));
  const P = R(ui);
  if (P.left < -1 || P.right > vw + 1 || P.top < -1 || P.bottom > vh + 1) bad.push('the panel is off the screen');
  if (ui.scrollHeight > ui.clientHeight + 2) bad.push(`the panel needs scrolling (${ui.scrollHeight} > ${ui.clientHeight})`);
  for (const [s, el] of parts) { const q = R(el);
    if (q.left < P.left - 1 || q.right > P.right + 1 || q.top < P.top - 1 || q.bottom > P.bottom + 1) bad.push(s + ' sticks out of the panel');
    if (el.scrollWidth > el.clientWidth + 2) bad.push(s + ' is cut off');
    for (const t of el.querySelectorAll('i, small, span, b')) { const r = R(t); if (r.width && (r.left < q.left - 1 || r.right > q.right + 1)) bad.push(s + ' words stick out: ' + t.textContent.slice(0, 20)); } }
  const pad = (q, d) => ({ left: q.left + d, right: q.right - d, top: q.top + d, bottom: q.bottom - d });
  for (let i = 0; i < parts.length; i++) for (let j = i + 1; j < parts.length; j++) {
    const a = pad(R(parts[i][1]), 1), b = pad(R(parts[j][1]), 1);
    if (a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom) bad.push(`${parts[i][0]} overlaps ${parts[j][0]}`); }
  // the stamp sits on the first PLAY button
  const st = ui.querySelector('#ui-stamp'), first = [...ui.querySelectorAll('.ui-play button')].find(shown);
  if (st && first) { const a = R(st), b = R(first); if (a.left < b.left || a.right > b.right || a.top < b.top - 1 || a.bottom > b.bottom + 1) bad.push('the ADMIT stamp is off its PLAY button'); }
  // icons: three on the tape, three tools, the place
  if (ui.querySelectorAll('#ui-chips svg').length !== 3) bad.push('the tape has no icons');
  if (ui.querySelectorAll('.ui-tools svg').length !== 3) bad.push('the tools have no icons');
  if (!ui.querySelector('#ui-place svg')) bad.push('no place icon');
  // the picture: drawn, not blank
  const cv = document.getElementById('ui-art'), d = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data; let lo = 1e9, hi = -1, cols = new Set();
  for (let i = 0; i < d.length; i += 4 * 97) { const v = d[i] + d[i + 1] + d[i + 2]; lo = Math.min(lo, v); hi = Math.max(hi, v); cols.add(d[i] >> 4 << 8 | d[i + 1] >> 4 << 4 | d[i + 2] >> 4); }
  if (hi - lo < 120 || cols.size < 12) bad.push(`the picture looks blank (${hi - lo}, ${cols.size} colours)`);
  const fps = document.getElementById('net-stats'); if (fps && fps.offsetParent && getComputedStyle(fps).display !== 'none' && getComputedStyle(fps).visibility !== 'hidden') bad.push('the FPS box is showing');
  return { bad, name: document.getElementById('ui-mode').textContent, vs: document.getElementById('ui-vs').textContent };
}

async function ready(p, place, mode) {
  await p.goto(`http://game.local/index.html?go=1&place=${place}&mode=${mode}`);
  await p.waitForFunction(() => window.RS && document.body.classList.contains('ready') && !document.getElementById('play-flat').disabled, null, { timeout: 180000 });
  await p.waitForFunction(() => !document.querySelector('#loadscreen.on'), null, { timeout: 120000 }).catch(() => {});
  await p.evaluate(() => RS.renderer.setAnimationLoop(null));      // (the 3D behind, drawn in software, holds up screenshots)
  await sleep(500);
}

export default async function () {
  const C = checker('playposter'), b = await launch(), dir = process.env.SHOT_DIR || '/tmp';
  try {
    // ---- phone first, then on its side, then a computer: every game
    const p = await newPage(b, { width: 390, height: 844, mobile: true, dsf: 2 });
    await ready(p, 'pub', 'everyone');
    await p.screenshot({ path: `${dir}/poster_phone.png`, timeout: 120000, animations: 'disabled' });
    const ids = await p.evaluate(() => window.__gameIds);
    C.ok(ids && ids.length >= 13, 'no list of games: ' + ids);
    for (const [w, h] of [[390, 844], [844, 390], [1280, 720]]) {
      await p.setViewportSize({ width: w, height: h });
      for (const id of ids) {
        const r = await p.evaluate(async ({ id, place }) => { window.__playPoster(place, id); await new Promise(r => setTimeout(r, 60)); return null; }, { id, place: PLACE[id] || 'pub' });
        void r; const q = await p.evaluate(inspect);
        C.ok(!q.bad.length, `${w}x${h} ${id}: ${q.bad.join('; ')}`);
        C.ok(q.name.length > 3 && / vs /.test(q.vs), `${w}x${h} ${id}: no name or vs strap: ${JSON.stringify(q)}`);
        if (['everyone', 'imposter2', 'runpub3', 'date'].includes(id)) await p.screenshot({ path: `${dir}/poster-${w}x${h}-${id}.png`, timeout: 120000, animations: 'disabled' });
      }
    }
    // a room's poster: the room badge and the stamp
    await p.setViewportSize({ width: 390, height: 844 });
    const room = await p.evaluate(() => { window.__playPoster('pub', 'everyone', true); return { who: !!document.querySelector('#ui-who svg'), stamp: document.getElementById('ui-stamp').textContent }; });
    C.ok(room.who && /ROOM/.test(room.stamp), 'a room game shows no room badge / ROOM stamp: ' + JSON.stringify(room));
    const rq = await p.evaluate(inspect); C.ok(!rq.bad.length, 'room poster: ' + rq.bad.join('; '));
    // HOW TO PLAY opens and closes; PLAY starts the game
    const how = await p.evaluate(async () => { document.getElementById('ui-howto-btn').click(); await new Promise(r => setTimeout(r, 300)); const on = document.getElementById('ui').classList.contains('howto'); document.getElementById('uh-close').click(); await new Promise(r => setTimeout(r, 300)); return { on, off: !document.getElementById('ui').classList.contains('howto') }; });
    C.ok(how.on && how.off, 'HOW TO PLAY did not open and close: ' + JSON.stringify(how));
    await p.evaluate(() => window.__playPoster('pub', 'everyone'));
    await p.tap('#play-flat').catch(() => p.click('#play-flat'));
    await p.waitForFunction(() => document.body.classList.contains('flat'), null, { timeout: 20000 }).catch(() => {});
    const played = await p.evaluate(() => ({ flat: document.body.classList.contains('flat'), ui: getComputedStyle(document.getElementById('ui')).display }));
    C.ok(played.flat && played.ui === 'none', 'PLAY did not start the game: ' + JSON.stringify(played));
    C.ok(!p.errors.length, 'page errors: ' + p.errors.slice(0, 3).join(' | '));
    await p.context().close();

    // ---- the Quest (IWER): PLAY IN VR and PLAY ON SCREEN, every button hit where it's drawn
    const v = await newPage(b, { width: 1280, height: 720, xr: true });
    await ready(v, 'pub', 'everyone');
    await v.waitForFunction(() => document.body.classList.contains('vr-capable') && !document.getElementById('enter-vr').hidden, null, { timeout: 30000 }).catch(() => {});
    const vq = await v.evaluate(inspect);
    C.ok(!vq.bad.length, 'Quest panel: ' + vq.bad.join('; '));
    const hits = await v.evaluate(() => ['enter-vr', 'play-flat', 'back-menu', 'ui-howto-btn', 'sound', 'ui-change'].map(id => { const el = document.getElementById(id), r = el.getBoundingClientRect();
      const at = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return { id, shown: !el.hidden && r.width > 0, hit: !!at && el.contains(at), svg: !!el.querySelector('svg'), txt: el.textContent.trim() }; }));
    for (const h of hits) C.ok(h.shown && h.hit && h.svg, `Quest: ${h.id} isn't hit where it's drawn or has no icon: ${JSON.stringify(h)}`);
    C.ok(hits[0].txt === 'PLAY IN VR' && hits[1].txt === 'PLAY ON SCREEN', 'Quest play buttons say: ' + hits[0].txt + ' / ' + hits[1].txt);
    await v.screenshot({ path: `${dir}/poster_vr.png`, timeout: 120000, animations: 'disabled' });
    C.ok(!v.errors.length, 'Quest page errors: ' + v.errors.slice(0, 3).join(' | '));
  } finally { await b.close(); }
  return C.fails;
}
