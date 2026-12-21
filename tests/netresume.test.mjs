// Actual browser Net and local worker, without rendering. A quiet connection
// must survive a foreground event, then recover from a simulated network switch.
import { launch, newPage, checker, sleep } from './lib/game.mjs';
import { startRoomHost } from './lib/roomhost.mjs';
export default async function () {
  const host = await startRoomHost(), browser = await launch(), c=checker('netresume');
  try {
    const p = await newPage(browser);
    await p.route('http://game.local/check', r=>r.fulfill({contentType:'text/html',body:
      '<script type="importmap">{"imports":{"three":"https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js","three/addons/":"https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/"}}</script>'}));
    await p.goto('http://game.local/check');
    host.links.set('phone','lan');
    await p.evaluate(async relay=>{
      const {Net}=await import('/js/net.js');
      window.client=new Net();
      await client.connect('ROOM','TESTER',relay);
      document.dispatchEvent(new Event('visibilitychange'));
    },host.lab('phone'));
    await sleep(1800);
    c.ok(await p.evaluate(()=>client.connected && !client.drops),'healthy room disconnected on resume');
    host.links.set('phone','g4weak');
    host.links.outage('phone',800);
    host.links.cut('phone');
    await p.waitForFunction(()=>client.connected && client.drops>=1 && client.status==='on',null,{timeout:30000});
    host.links.set('phone','lan');
    await p.evaluate(()=>client.pingNow());
    await p.waitForFunction(()=>client.rtt>0);
    await p.evaluate(()=>client.leave());
    c.ok(await p.evaluate(()=>!client.wanted && !client.onVisible && client.status==='off'),'room retained');
  } finally { await browser.close(); await host.close(); }
  return c.fails;
}
