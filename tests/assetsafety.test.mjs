// Test the actual parser, independent of shader warmup. The first transport
// response is damaged. The uncompressed source must still yield a skinned mesh.
import { launch, newPage, checker, ROOT } from './lib/game.mjs';
import fs from 'node:fs';
export default async function () {
  const c = checker('assetsafety'), b = await launch();
  try {
    const p = await newPage(b, {width:390,height:844,mobile:true});
    const html = fs.readFileSync(ROOT+'/index.html','utf8').split('</script>')[0]+'</script><body></body>';
    await p.route('http://game.local/check', r=>r.fulfill({contentType:'text/html',body:html}));
    let broken = 0, original = 0;
    await p.route('**/tommy_rig.pack*', r=>{ broken++; return r.fulfill({body:'truncated'}); });
    p.on('request', r=>{ if (r.url().endsWith('tommy_rig.glb')) original++; });
    await p.goto('http://game.local/check');
    const data = await p.evaluate(async()=>{
      const {fetchModel,preloadModels} = await import('./js/ragdoll.js');
      const u='./assets/squad/tommy_rig.glb';
      const model=fetchModel(u);
      const shared=model===fetchModel(u);
      let progress=0;
      const result=await preloadModels([u,u], k=>{ progress=k; });
      const g=await model;
      return {shared,progress,mesh:!!g.scene.getObjectByProperty('isMesh',true),
        ok:result.every(x=>x.status==='fulfilled' && x.value===g)};
    });
    c.ok(broken===1 && original===1 && data.shared && data.ok && data.mesh && data.progress===2,
      JSON.stringify({broken,original,data}));
  } finally {await b.close();}
  return c.fails;
}
