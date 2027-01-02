// 5 NIGHTS: THE CARD AND THE HOW-TO PICTURES (assets/nights/card, cams, door, dark .webp; js/howto.js nightsPic), taken from the mode itself. look.mjs has to be up (serve 7733).
//   node tools/nights/cards.mjs [card,cams,door,dark] [out dir]
import fs from 'fs'; import { execFileSync } from 'child_process';
const want = (process.argv[2] || 'card,cams,door,dark').split(','), out = process.argv[3] || 'assets/nights';
const HEAD = `await mods(); await Promise.all(['ronnie', 'lewis', 'aidan', 'ben'].map(folk)); size(960, 600); const e = PL.DEN.eye, eye = new THREE.Vector3(...e), A = new PROPS.Props(), mid = (w) => (F[w].at.eyes[0][1] + F[w].at.mouth[1]) / 2; await V.need('den');
  const at = (w, view) => { const s = view ? PL.VIEWS[view].stand[w] : PL.ATDOOR[w], P = { ...FK.POSES[s[3]](w) }; P.at = [s[0], (P.at || [0, 0, 0])[1], s[1]]; P.yaw = s[2]; P.look = view ? new THREE.Vector3(...PL.VIEWS[view].eye) : eye; P.eyes = 1; return F[w].pose(P); };`;
const JS = {
  // his face, much too near, and the room behind him
  card: `A.set({ dt: 0.03, power: 1, telly: 1 }); const f = F.ronnie.pose({ ...FK.POSES.stand('ronnie'), at: [e[0], e[1] - mid('ronnie') - 0.01, e[2] + 0.62], yaw: 184, hea: [0.13, 0, 0.16], look: eye, eyes: 1, jaw: 0, lid: -1.15, lip: [0.62, 0.72, 0, 0.5] }); await show({ name: 'den', yaw: 0, pitch: 0, fov: 34, folk: [f], props: A, main: 0.16, rest: 0.6, expo: 1.7, add: { at: [e[0] + 0.10, e[1] - 0.34, e[2] + 0.16], c: [0.34, 0.29, 0.23] } }, { cctv: 0, bow: 0.05, snow: 0.02 });`,
  door: `A.set({ dt: 0.03, power: 1, telly: 1, light: [1, 0], tube: [1, 0] }); const s = PL.ATDOOR.lewis, yaw = Math.atan2(-(s[0] - e[0]), s[1] - e[2]) * 180 / Math.PI; await show({ name: 'den', yaw: yaw + 11, pitch: 1, fov: 52, folk: [at('lewis')], props: A, left: 1, expo: 1.7 }, { cctv: 0, bow: 0.05, snow: 0.01 });`,
  cams: `await show({ name: 'garden', yaw: 0, pitch: 0, fov: 46, folk: [at('ronnie', 'garden')], expo: 1.7 }, { cctv: 1, snow: 0.06, bow: 0.1 });`,
  // down the pub with the torch on him
  dark: `A.set({ dt: 0.03, power: 1, telly: 1 }); F.ben.u.old.value = 1; const s = PL.HALLAT.oldben, P = { ...FK.POSES[s[3]]('ben'), at: [s[0], 0, s[1]], yaw: s[2], look: eye, eyes: 1 }; await show({ name: 'den', yaw: 4, pitch: 0, fov: 34, folk: [F.ben.pose(P)], props: A, torch: 1, expo: 1.7 }, { cctv: 0, bow: 0.05, snow: 0.01 });`,
};
for (const k of want) { const r = await fetch('http://localhost:7733/js', { method: 'POST', headers: { connection: 'close' }, body: HEAD + JS[k] + " return R.domElement.toDataURL('image/png');" }), t = await r.text(); if (!t.startsWith('data:')) throw new Error(t.slice(0, 800)); const tmp = `${out}/${k}.png`; fs.writeFileSync(tmp, Buffer.from(t.split(',')[1].split('\n')[0], 'base64')); execFileSync('python3', ['-c', `from PIL import Image; Image.open('${tmp}').convert('RGB').save('${out}/${k}.webp', quality=80, method=6)`]); fs.unlinkSync(tmp); console.log(k, (fs.statSync(`${out}/${k}.webp`).size / 1024).toFixed(0), 'KB'); }
