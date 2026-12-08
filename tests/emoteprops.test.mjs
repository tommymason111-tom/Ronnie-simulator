// AN EMOTE'S PROPS ARE DETACHED WHEN IT ENDS (2.31.332): the player took its props out of the scene but left each on its
// parent, so a prop put on something else (a clip, a parcel) stayed hanging there. stop() must take every prop off
// whatever it's on.
import { launch, newPage, sleep, checker } from './lib/game.mjs';
import { startRoomHost } from './lib/roomhost.mjs';

export default async function () {
  const C = checker('emoteprops'), host = await startRoomHost(), b = await launch();
  try {
    const H = await newPage(b, { width: 390, height: 844, mobile: true });
    const ev = (f, a) => H.evaluate(f, a), cl = (s) => ev((s) => document.querySelector(s).click(), s);
    await H.goto('http://game.local/index.html?x=1&relay=' + encodeURIComponent(host.url), { timeout: 120000, waitUntil: 'domcontentloaded' }); await sleep(2000);
    await cl('.playbtn'); await sleep(300); await cl('#pick-multi'); await sleep(300);
    await ev(() => { localStorage.setItem('rs_uname', 'ORBY'); document.querySelector('#char-grid .mate[data-id="lewis"]').click(); }); await cl('#char-next'); await sleep(300);
    await cl('#mp-host2'); await H.waitForFunction(() => window.ronnieMP && ronnieMP.net && ronnieMP.net.status === 'on', null, { timeout: 30000 });
    await cl('#room-go'); await sleep(400); await ev(() => document.querySelector('.scene[data-id="garden"]').click()); await sleep(300);
    await ev(() => document.querySelector('.screen[data-s="place"] .bigbtn').click()); await sleep(500);
    await ev(() => { const f = document.querySelector('.flip[data-id="roam"]'); f && f.click(); const solo = document.querySelector('#mode-grid .mp-step [data-v="roam0"]'); solo && solo.click(); document.querySelector('.screen[data-s="mode"] .bigbtn').click(); }); await sleep(500); await cl('#go');
    await H.waitForFunction(() => window.RS && document.body.classList.contains('ready'), null, { timeout: 180000 });
    await ev(() => document.getElementById('play-flat').click()); await sleep(2000);
    const r = await ev(() => { const sb = RS.selfBody(), em = sb.emote, T = RS.THREE; RS.mp.emoteCool = 0; RS.mp.emote('griddy'); for (let i = 0; i < 10; i++) RS.sim(1 / 30, 1 / 30);
      const holder = new T.Group(); RS.scene.add(holder); const p = em.prop('probe', () => new T.Mesh(new T.BoxGeometry(0.1, 0.1, 0.1), new T.MeshBasicMaterial()));
      holder.add(p); const on = p.parent === holder; em.stop();
      return { on, parent: p.parent ? p.parent.type : null, left: Object.keys(em.props).length }; });
    C.ok(r.on, 'the probe prop was not put on its holder: ' + JSON.stringify(r));
    C.ok(r.parent === null && r.left === 0, 'a prop was left on its parent after the emote stopped: ' + JSON.stringify(r));
    C.ok(!H.errors.length, 'page errors: ' + [...new Set(H.errors)].slice(0, 3).join(' | '));
  } finally { await b.close(); await host.close(); }
  return C.fails;
}
