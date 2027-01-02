// 5 NIGHTS: THE FOUR IN A ROW, CUT OUT, FOR THE POSTER (tools/nights/poster.webp, used by set.js: bake den again after). look.mjs has to be up. Two goes: one lit, one burnt white to cut them out by
import fs from 'fs'; import os from 'os'; import path from 'path'; import { execFileSync } from 'child_process'; const d = fs.mkdtempSync(path.join(os.tmpdir(), 'n5p-'));
const js = (K) => `const K=${K};await mods(); await Promise.all(['ronnie','lewis','aidan','ben'].map(folk)); size(1024,900); V.U.cctv.value=0;
const e=PL.DEN.eye, L=[['ben',0.30,2.0,'hook'],['lewis',0.80,1.5,'stand'],['aidan',-0.40,1.5,'tray'],['ronnie',0.09,1.0,'card']],on=[];
for(const [w,x,d,ps] of L){const P=FK.POSES[ps](w),f=F[w];P.at=[e[0]+x,w==='ben'?0.20:w==='ronnie'?-0.06:-0.02,e[2]+d+1.0];P.yaw=180+x*-6;P.look=new THREE.Vector3(...e);P.hea=[0,0,x*.06];P.jaw=w==='ronnie'?0.14:0.05;P.eyes=1;P.track=0;on.push(f.pose(P))}
await show({name:'den',yaw:0,pitch:1,fov:41,folk:on,bare:true,main:K>9?40:.5,rest:K>9?40:.5,shadow:false,expo:K>9?400:2,add:{at:[e[0]+.5,e[1]+.9,e[2]+.2],c:[K*1.9,K*1.75,K*1.5]}},{cctv:0,bow:0,snow:0}); return R.domElement.toDataURL('image/png');`;
for (const [n, K] of [['a', 3.2], ['b', 900]]) { const t = await (await fetch('http://localhost:7733/js', { method: 'POST', body: js(K), headers: { connection: 'close' } })).text(); if (!t.startsWith('data:')) throw new Error(t.slice(0, 600)); fs.writeFileSync(`${d}/${n}.png`, Buffer.from(t.split(',')[1].split('\n')[0], 'base64')); }
execFileSync('python3', ['-c', `from PIL import Image, ImageFilter, ImageEnhance
a=Image.open('${d}/a.png').convert('RGB'); b=Image.open('${d}/b.png').convert('L').point(lambda v:255 if v>70 else 0).filter(ImageFilter.MedianFilter(7)).filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(1))
a=ImageEnhance.Color(a).enhance(1.25); a.putalpha(b); a=a.crop(b.getbbox()); a.save('${process.argv[2] || 'tools/nights/poster.webp'}',quality=88)`]); fs.rmSync(d, { recursive: true });
