// Count live callbacks, not garbage collector timing. No real room/network.
import { launch, newPage } from './lib/game.mjs';
export default async function () {
  const browser = await launch();
  try {
    const p = await newPage(browser);
    await p.route('http://game.local/check', r=>r.fulfill({contentType:'text/html',body:
      '<script type="importmap">{"imports":{"three":"https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js","three/addons/":"https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/"}}</script>'}));
    await p.goto('http://game.local/check');
    return await p.evaluate(async()=>{
      const { Net } = await import('/js/net.js');
      const hooks = new Set(), intervals = new Set(), timers = new Set();
      window.WebSocket = class { close() {} };
      const wrap = (target, method, set, add) => {
        const original = target[method].bind(target);
        target[method] = (...args) => {
          const id = original(...args);
          if (target === document) {
            if (args[0] === 'visibilitychange') set[add?'add':'delete'](args[1]);
          } else if (add) set.add(id);
          else set.delete(args[0]);
          return id;
        };
      };
      for (const [obj,a,b,set] of [[document,'addEventListener','removeEventListener',hooks],
        [window,'setInterval','clearInterval',intervals],[window,'setTimeout','clearTimeout',timers]]) {
        wrap(obj,a,set,true); wrap(obj,b,set,false);
      }
      for (let i=0;i<50;i++) {
        const n = new Net();
        n.connect('TEST','tester','ws://localhost').catch(()=>{});
        document.dispatchEvent(new Event('visibilitychange'));
        if (i%2) n.ws.onclose();
        else n.leave();
      }
      const counts = [hooks.size,intervals.size,timers.size];
      return counts.some(Boolean) ? ['Retained visibility hooks, intervals, timers: '+counts] : [];
    });
  } finally { await browser.close(); }
}
