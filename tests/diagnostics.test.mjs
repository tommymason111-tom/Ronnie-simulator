// Exercise the opt-in UI and export without a game or a production connection.
import { launch, newPage, checker } from './lib/game.mjs';
export default async function () {
  const c = checker('diagnostics'), b = await launch();
  try {
    const p = await newPage(b, { mobile:true,width:390,height:844 });
    await p.route('http://game.local/check', r=>r.fulfill({ contentType:'text/html', body:'<body></body>' }));
    await p.goto('http://game.local/check');
    await p.addScriptTag({url:'http://game.local/js/diagnostics.js'});
    await p.evaluate(async()=>{
      const d = window.rsPerf;
      d.begin('pub','everyone'); d.join(); d.welcome(); d.models(14,14);
      d.bytes('abc'); d.frame(true);
      await new Promise(r=>setTimeout(r,75)); d.frame(true);
      for (let i=0;i<80;i++) d.error('test '+i);
    });
    await p.waitForTimeout(1100);
    await p.locator('summary').click();
    const [download] = await Promise.all([p.waitForEvent('download'), p.locator('button').click()]);
    const fs = await import('node:fs');
    const data = JSON.parse(fs.readFileSync(await download.path()));
    c.ok(data.progress==='14/14' && data.low1>0 && data.spikes.length===1 && data.bytesPerSec>0,'missing metrics');
    c.ok(data.errors.length===32 && data.errors.at(-1).message==='test 79','error history not bounded');
    const next = await p.evaluate(()=>{ rsPerf.begin('garden','bbq'); return rsPerf.report(); });
    c.ok(next.history.length===1 && next.frames===0 && next.play===null,'game reset');
    c.ok(!p.errors.length,p.errors.join(' | '));
  } finally { await b.close(); }
  return c.fails;
}
