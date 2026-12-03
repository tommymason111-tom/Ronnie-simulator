// THE COACH: an in-play tutorial instead of pages of text. The first time you play a mode on this device (localStorage
// rs_tut_<mode>), a few short steps, one at a time: a hint of a few words at the screen edge (a small panel in view in
// a headset), a marker on the floor at the thing to go to, and each step waits for you to actually do it (read from
// the game's own state: the awards' counters, the director, the mode's object), then a tick, a little pop, the next.
// SKIP TUTORIAL ends it (its button beside the hint; in a headset, the pause menu). Settings' REPLAY TUTORIALS clears
// them. Your own coach only: nothing is sent, nothing waits for it. On your own, the first attack holds off until the
// coach gets to its step.
import * as THREE from 'three';
import { stats } from './awards.js';
import { sfx } from './audio.js';
import { TASKS } from './imposter.js';

const RS = () => window.RS;
const touchy = () => 'ontouchstart' in window || matchMedia('(pointer: coarse)').matches;
const dev = () => (RS().renderer.xr.isPresenting ? 2 : touchy() ? 0 : 1);      // (the words for: 0 a phone, 1 a computer, 2 a headset)
const got = (c, k, n = 1) => { const v = stats[k] || 0; if (v < (c.base[k] || 0)) c.base[k] = v; return v - (c.base[k] || 0) >= n; };      // (a restart zeroes the counters: count from there)
const held = () => { const P = RS().player; return [P.flatHolder && P.flatHolder.held, ...(P.hands || []).map(h => h.held)].find(Boolean) || null; };
const V = (x, z) => new THREE.Vector3(x, 0, z);
const nearestFood = () => { const P = RS().player; let best = null, bd = 1e9;
  for (const it of RS().items.items) { if (it.dead || it.heldBy || it.def.prop || it.def.veg || it.def.poop || !it.pos) continue;      /* (food you can eat: never point at the broccoli) */ const d = it.pos.distanceToSquared(P.head); if (d < bd) { bd = d; best = it; } }
  return best ? V(best.pos.x, best.pos.z) : null; };

// one step: say [phone, computer, headset], done(c) when it's been done; when(c): only now (Prop Hunt's roles, S&D's side)
const S = {
  move: { say: ['\uE074 Joystick to walk', '\uE075 W A S D to walk', '\uE074 Left stick to walk'],
    done: (c) => { const h = RS().player.head, d = h.distanceTo(c.p0); c.p0.copy(h); if (d < 0.6) c.walked = (c.walked || 0) + d; return c.walked > 2.5; } },      // (walked, step by step: a jump to the spawn spot doesn't count)
  grab: { say: ['\uE07C Tap food to grab it', '\uE07C Click food to grab it', '\uE07D Grip to grab some food'], done: () => !!held(), at: nearestFood },
  eat: { say: ['\uE0A1 Tap EAT for a bite', '\uE0A1 Press E to eat', '\uE0A1 Bring it to your mouth'], done: (c) => got(c, 'bites') },
  throw: { say: ['\uE06A Tap THROW to chuck it', '\uE06A Space to throw it', '\uE06A Swing and let go to throw'], done: (c) => got(c, 'throws') },
  dodge: { say: ['\uE064 Attack coming: dodge it!', '\uE064 Attack coming: dodge it!', '\uE064 Attack coming: dodge it!'], dodge: true,
    done: (c) => { const d = RS().director; if (d.attackInProgress && d.attackInProgress()) c.inAtk = true; else if (c.inAtk) return true; return d.lastHit !== c.hit0 || got(c, 'ouch'); } },
};
const mode = (m) => /^runpub/.test(m) ? 'runpub' : /^chonkoff/.test(m) ? 'chonkoff' : /^imposter/.test(m) ? 'imposter' : /^roam/.test(m) ? 'roam' : m;
const ph = () => RS().director.prophunt, phMe = () => ph() && ph().mine();
const sd = () => RS().director.snd;
const pub = () => RS().director.runpub;
const waiting = () => { const r = pub(); return r ? r.punters.filter(c => !c.disposed && c.rp && c.rp.phase === 'waiting') : []; };
const nearPunter = () => { const w = waiting(), P = RS().player; let best = null, bd = 1e9; for (const c of w) { const h = c.headPos(new THREE.Vector3()), d = h.distanceTo(P.head); if (d < bd) { bd = d; best = h; } } return best ? { at: V(best.x, best.z), d: bd } : null; };
const imp = () => RS().director.imposter, impMe = () => imp() && imp().mine();

export const STEPS = {
  everyone: [S.move, S.grab, S.eat, S.throw, S.dodge],
  roam: [S.move, S.grab, S.eat, S.throw],
  chonkoff: [S.move, S.grab, S.eat],
  sweep: [S.move,
    { say: ['\uE057 Tap anything glowing green', '\uE057 Click anything glowing green', '\uE057 Grab anything glowing green'], done: () => RS().director.sweep && RS().director.sweep.items > 0, at: nearestFood },
    { say: ['\uE00C Five things in the trolley', '\uE00C Five things in the trolley', '\uE00C Five things in the trolley'], done: () => RS().director.sweep && RS().director.sweep.items >= 5, at: nearestFood }],
  bbq: [S.grab, S.eat,
    { say: ['\uE06A Throw food at Ian', '\uE06A Throw food at Ian', '\uE06A Throw food at Ian'], done: (c) => { const b = RS().director.bbqm; return (b && b.hits > 0) || got(c, 'ko'); },
      at: () => { const b = RS().director.bbqm, i = b && b.ian; if (!i) return null; const h = i.headPos(new THREE.Vector3()); return V(h.x, h.z); } }],
  boss: [S.grab,
    { say: ['\uE06A Tap the boss to throw', '\uE06A Click the boss to throw', '\uE06A Throw it at the boss'], done: () => { const b = RS().director.boss; return !!(b && b.stats.hits > 0); } },
    { say: ['\uE0A1 Tap EAT to power up', '\uE0A1 Press E to power up', '\uE0A1 Eat to power up'], done: (c) => { const b = RS().director.boss; return !!(b && b.stats.ate > 0) || got(c, 'bites'); } }],
  date: [
    { say: ['\uE07E Drag to look round', '\uE07E Drag the mouse to look round', '\uE07E Turn your head to look round'], done: (c) => RS().player.fwd.angleTo(c.f0) > 0.5 },
    { say: ['\uE0AD Eat while Chloe looks away', '\uE0AD Eat while Chloe looks away', '\uE0AD Eat while Chloe looks away'], done: () => { const d = RS().director.date; return !!(d && d.sneaks > 0); } },
    { say: ['\uE071 Play a film\'s game', '\uE071 Play a film\'s game', '\uE071 Play a film\'s game'], done: () => { const d = RS().director.date; return !!(d && (d.films > 0 || d.wins > 0)); } }],
  runpub: [
    { say: ['\uE017 Go to a punter at the bar', '\uE017 Go to a punter at the bar', '\uE017 Go to a punter at the bar'], done: () => { const n = nearPunter(); return !!(n && n.d < 3); }, at: () => { const n = nearPunter(); return n && n.at; } },
    { say: ['\uE017 Pour their drink', '\uE017 Pour their drink', '\uE017 Pour their drink'], done: () => { const h = held(); return !!(h && h.def.drink); } },
    { say: ['\uE07B Look at them to serve it', '\uE07B Look at them to serve it', '\uE07B Hold it out to them'], done: () => (pub() && pub().served > 0), at: () => { const n = nearPunter(); return n && n.at; } }],
  imposter: [
    { say: ['\uE05A Do a job: tap USE', '\uE05A Do a job: press E', '\uE05A Do a job: press A'], done: () => { const m = impMe(); return !!(m && m.done.size > 0); },
      at: () => { const m = impMe(); const id = m && (m.tasks || []).find(t => !m.done.has(t)), t = id && TASKS.find(k => k.id === id); return t ? V(t.at[0], t.at[1]) : null; } },
    { say: ['\uE01B REPORT a body or ring the bell', '\uE01B REPORT a body or ring the bell', '\uE01B REPORT a body or ring the bell'], done: () => !!(imp() && imp().meeting) },
    { say: ['\uE076 Tap a face, then VOTE', '\uE076 Click a face, then VOTE', '\uE076 Point at a face, then VOTE'], when: () => !!(imp() && imp().meeting),
      done: () => { const i = imp(), M = i && i.meeting; return !!(M && (M.myVote != null || M.voted.has(i.me))); } }],
  prophunt: [
    { say: ['\uE095 Hide: turn into something', '\uE095 Hide: turn into something', '\uE095 Hide: turn into something'], when: () => { const m = phMe(); return !!(m && m.role === 'hider'); }, done: () => { const m = phMe(); return !!(m && m.kind); } },
    { say: ['\uE006 Tap SWAP for something else', '\uE006 Press Q to swap', '\uE006 Press A to swap'], when: () => { const m = phMe(); return !!(m && m.role === 'hider' && m.kind); }, done: () => (ph().swapsLeft ?? 2) < 2 },
    { say: ['\uE06B Tap things to shoot', '\uE06B Click to shoot', '\uE06B Pull the trigger to shoot'], when: () => { const m = phMe(); return !!(m && m.role === 'seeker' && ph().phase === 'seek'); }, done: (c) => (ph().chkCD || 0) !== c.ph0 }],
  snd: [
    { say: ['\uE00C Pick a gun in the SHOP', '\uE00C Pick a gun: press B', '\uE00C Pick a gun: press Y'], done: (c) => got(c, 'sdBuys') },
    { say: ['\uE06B Hold FIRE to shoot', '\uE06B Click to shoot', '\uE06B Pull the trigger to shoot'], done: (c) => got(c, 'sdShots') },
    { say: () => sd() && sd().myTeam() !== sd().att ? ['\uE01A Defuse it: hold DEFUSE', '\uE01A Defuse it: hold E', '\uE01A Defuse it: hold B'] : ['\uE026 Plant at A or B: hold PLANT', '\uE026 Plant at A or B: hold E', '\uE026 Plant at A or B: hold B'],
      done: (c) => got(c, 'sdPlants') || got(c, 'sdDefuses'),
      at: () => { const s = sd(), P = RS().player; if (!s) return null; const b = s.bomb; if (s.myTeam() !== s.att) return b && b.st === 'planted' && b.p ? V(b.p[0], b.p[1]) : null;
        const [a, c] = [s.M.A, s.M.B]; return Math.hypot(a[0] - P.head.x, a[1] - P.head.z) < Math.hypot(c[0] - P.head.x, c[1] - P.head.z) ? V(a[0], a[1]) : V(c[0], c[1]); } }],
};

const key = (m) => 'rs_tut_' + m;
const seen = (m) => { try { return sessionStorage.getItem('rs_notut') === '1' || localStorage.getItem(key(m)) === '1'; } catch (e) { return true; } };
const mark = (m) => { try { localStorage.setItem(key(m), '1'); } catch (e) {} };
export function resetTutorials() { try { for (const k of Object.keys(localStorage)) if (k.startsWith('rs_tut_')) localStorage.removeItem(k); } catch (e) {} }

// ---- the bits on screen
let el = null, vr = null, marker = null;
const css = `#tut{position:fixed;left:50%;bottom:150px;transform:translateX(-50%);z-index:40;display:none;align-items:center;gap:8px;width:min(370px,calc(100vw - 20px));box-sizing:border-box;padding:7px 8px 7px 12px;border-radius:16px;
background:rgba(14,18,60,.9);border:2px solid #f0b440;color:#fff;font:900 14px Arial,sans-serif;box-shadow:0 4px 0 rgba(0,0,0,.35);pointer-events:none}
#tut.on{display:flex} #tut .tut-n{font-style:normal;color:#f0b440;font-size:12px;flex:none} #tut .tut-t{flex:1;min-width:0;line-height:1.15}
#tut button{pointer-events:auto;flex:none;font:900 11px Arial,sans-serif;color:#111;background:#fff;border:0;border-radius:10px;padding:7px 8px;cursor:pointer}
#tut.tick{border-color:#a8d08d} #tut.tick .tut-t{color:#a8d08d} #tut .tut-pop{position:absolute;right:12px;top:-22px;color:#a8d08d;font-size:18px;text-shadow:0 2px 0 #000;animation:tutpop .9s ease-out forwards}
@keyframes tutpop{0%{transform:scale(.4);opacity:0}25%{transform:scale(1.25);opacity:1}100%{transform:translateY(-16px) scale(1);opacity:0}}`;
function ui() {
  if (el) return el;
  const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
  el = document.createElement('div'); el.id = 'tut'; el.innerHTML = '<i class="tut-n"></i><span class="tut-t"></span><button id="tut-skip" type="button">SKIP TUTORIAL</button>';
  document.body.appendChild(el); el.querySelector('#tut-skip').addEventListener('click', () => coach.skip());
  const pb = document.getElementById('pause-tut'); if (pb) pb.addEventListener('click', () => { coach.skip(); const r = document.getElementById('pause-resume'); if (r) r.click(); });
  return el;
}
function vrPanel() {
  if (vr) return vr;
  const cv = document.createElement('canvas'); cv.width = 640; cv.height = 150; const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
  vr = new THREE.Mesh(new THREE.PlaneGeometry(0.44, 0.103), new THREE.MeshBasicMaterial({ map: tex, transparent: true, fog: false, depthTest: false }));
  vr.renderOrder = 59; vr.name = 'coach panel'; vr.position.set(0, -0.24, -0.8); vr.userData = { cv, tex, txt: '' }; vr.visible = false;
  RS().player.camera.add(vr); return vr;
}
function drawVR(n, txt, tick) {
  const p = vrPanel(), s = n + '|' + txt + '|' + tick; if (p.userData.txt === s) return; p.userData.txt = s;
  const g = p.userData.cv.getContext('2d'); g.clearRect(0, 0, 640, 150); g.fillStyle = 'rgba(14,18,60,0.92)'; g.beginPath(); g.roundRect(4, 4, 632, 142, 26); g.fill();
  g.lineWidth = 6; g.strokeStyle = tick ? '#a8d08d' : '#f0b440'; g.stroke(); g.textBaseline = 'middle';
  g.fillStyle = '#f0b440'; g.font = '900 26px Arial'; g.fillText(n, 24, 44); g.fillStyle = tick ? '#a8d08d' : '#fff'; g.font = '900 40px Arial'; g.fillText(txt, 24, 92, 592);
  g.fillStyle = 'rgba(255,255,255,0.6)'; g.font = '900 20px Arial'; g.textAlign = 'right'; g.fillText('\uE0AB MENU › SKIP TUTORIAL', 616, 44); g.textAlign = 'left';
  p.userData.tex.needsUpdate = true;
}
function floorMark() {
  if (marker) return marker;
  const m = new THREE.MeshBasicMaterial({ color: 0xffd400, transparent: true, opacity: 0.85, fog: false, depthWrite: false });
  marker = new THREE.Group(); marker.name = 'coach marker';
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.38, 0.5, 32), m); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.03;
  const arrow = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.34, 4), m); arrow.rotation.x = Math.PI; arrow.position.y = 1.2; arrow.name = 'arrow';
  marker.add(ring, arrow); marker.visible = false; RS().scene.add(marker); return marker;
}

export const coach = {
  m: null, steps: null, i: 0, tick: 0, c: null, done: false,
  start(m) { this.m = m; this.steps = STEPS[m] && !seen(m) ? STEPS[m] : null; this.ok = new Set(); this.tick = 0; this.done = false;
    const R = RS(), d = R.director; this.c = { base: { ...stats }, p0: R.player.head.clone(), f0: R.player.fwd.clone(), hit0: d.lastHit, ph0: (d.prophunt && d.prophunt.chkCD) || 0 }; },
  get active() { return !!this.steps && !this.done; },
  get step() { return this.active ? this.ok.size : -1; },      // (tests: how many done)
  skip() { if (!this.m) return; mark(this.m); this.steps = null; this.hide(); },
  hide() { if (el) el.classList.remove('on', 'tick'); if (vr) vr.visible = false; if (marker) marker.visible = false; const pb = document.getElementById('pause-tut'); if (pb) pb.style.display = 'none'; },
  finish() { this.done = true; mark(this.m); this.hide(); },
  // the step showing now: the first one not done that can be done now (Prop Hunt's and S&D's depend on your side)
  cur() { return this.steps.findIndex((s, k) => !this.ok.has(k) && (!s.when || s.when(this.c))); },
  update(dt) {
    const R = RS(), d = R && R.director; if (!d) return;
    const m = mode(d.mode || ''); if (m !== this.m) this.start(m);
    if (!this.active) return this.hide();
    const dv = dev();
    // (not playing yet, or just into a headset: where you start from and which way you face count from when you can play)
    if (!d.running || R.player.menuLock || window.__devMode || (R.warm && R.warm()) || dv !== this.dv) { this.dv = dv; this.c.p0.copy(R.player.head); this.c.f0.copy(R.player.fwd); return this.hide(); }
    const steps = this.steps, n = steps.length;
    // on your own: the first attack waits for the coach's attack step
    const di = steps.findIndex(s => s.dodge); if (di >= 0 && !(R.net && R.net.connected) && steps.some((s, j) => j < di && !this.ok.has(j))) d.nextAttackT = Math.max(d.nextAttackT || 0, 6);
    let k;
    if (this.tick > 0) { k = this.tk; if ((this.tick -= dt) <= 0 && this.ok.size === n) return this.finish(); }
    if (!(this.tick > 0)) {
      k = this.cur(); if (k < 0) return this.hide();      // (nothing to do on this side yet: Prop Hunt's seeker steps while you hide)
      let ok = false; try { ok = !!steps[k].done(this.c); } catch (e) {}
      if (ok) { this.ok.add(k); this.tk = k; this.tick = 1.1; const fin = this.ok.size === n; sfx(fin ? 'award' : 'meterpop', null, 0.6);
        const e = ui(), p = document.createElement('b'); for (const o of e.querySelectorAll('.tut-pop')) o.remove(); p.className = 'tut-pop'; p.textContent = fin ? '\uE061 ALL DONE!' : '\uE04A NICE!'; e.appendChild(p); setTimeout(() => p.remove(), 950); }
    }
    const s = steps[k], say = (typeof s.say === 'function' ? s.say() : s.say)[dv], tk = this.tick > 0;
    const txt = tk ? '\uE04A ' + say.replace(/^\S+\s/, '') : say, num = `${Math.min(n, this.ok.size + (tk ? 0 : 1))}/${n}`;
    const e = ui(); e.classList.add('on'); e.classList.toggle('tick', tk); e.style.visibility = dv === 2 ? 'hidden' : '';
    const t = e.querySelector('.tut-t'); if (t.textContent !== txt) t.textContent = txt; e.querySelector('.tut-n').textContent = num;
    const pb = document.getElementById('pause-tut'); if (pb && pb.style.display !== '') pb.style.display = '';
    if (dv === 2) { const p = vrPanel(); p.visible = true; drawVR(num, txt, tk); } else if (vr) vr.visible = false;
    // the marker on the floor at the thing to go to
    let at = null; if (!tk && s.at) try { at = s.at(this.c); } catch (e2) {}
    const mk = floorMark(); mk.visible = !!at;
    if (at) { const y = R.floorAt ? R.floorAt(at.x, at.z) : 0; mk.position.set(at.x, isFinite(y) ? y : 0, at.z); const a = mk.getObjectByName('arrow'); a.position.y = 1.2 + Math.sin(R.time() * 4) * 0.12; a.rotation.y += dt * 2; }
  },
};
window.__coach = coach;
addEventListener('rs-tut-reset', () => { resetTutorials(); coach.m = null; });      // (Settings' REPLAY TUTORIALS: menu.js)
// in with the game loop (main.js sets window.RS up once the level's loaded)
const hook = setInterval(() => { const R = window.RS; if (!R || !R.onFrame) return; clearInterval(hook); R.onFrame.push((dt) => coach.update(dt)); }, 200);
