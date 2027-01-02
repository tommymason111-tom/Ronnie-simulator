// ROCKET LEAGUE: PRACTICE, what's on the screen for it and what each button does (docs/salad.md PRACTICE). The practice itself, and every challenge, is practice.js.
//   drills(S)   a match's side of it (index.js), as locker.js's is: S.act('practice') from the garage starts one. On the screen: a strip at the top where the score goes (what it's called, how it's
//               going, and one short line saying what to do), and a card down the left, as quick chat's is down the right, with a ball for the asking on it. Nothing in the middle, nothing that jolts
import { rollSky } from '../skyroll.js';
import { Practice, DRILLS, MEDALS, drill, medal, nudge, score, best, golds } from './practice.js';
import { glyph } from '../fives/pad.js';
import { bowl } from '../levels/bowl.js';
import { count, flush, news, sync } from '../progress.js';
import * as THREE from 'three';
const esc = (t) => String(t == null ? '' : t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]), ic = (k) => (window.Icons ? window.Icons.svg(k) : '');
// the card's buttons: what each does, what it says, its key, and a controller's
const BALLS = [['here', 'Ball here', 'F', 'up'], ['roll', 'Roll one', 'G', 'right'], ['air', 'In the air', 'H', 'down'], ['wall', 'Off the wall', 'V', 'left'], ['start', 'Start again', 'R', 'l1'], ['boost', '', 'B', ''], ['list', 'Challenges', 'TAB', 'back']], GOES = [['start', 'Try again', 'R', 'l1'], ['stop', 'Stop', 'B', ''], ['list', 'Challenges', 'TAB', 'back']];
const CODES = { KeyF: 'here', KeyG: 'roll', KeyH: 'air', KeyV: 'wall', KeyR: 'start', KeyB: 'boost', Tab: 'list' }, ARROW = { up: '↑', right: '→', down: '↓', left: '←' }, sign = (k) => (!k ? '' : ARROW[k] || (k === 'back' ? (glyph('l1') === 'L1' ? 'SHARE' : 'VIEW') : glyph(k)));
const disc = (m) => `<i class="mdl m${m}"><svg viewBox="0 0 24 30" aria-hidden="true"><path class="r" d="M5 0h6l3 9H8zM19 0h-6l-3 9h6z"/><circle cx="12" cy="19" r="10"/><path class="s" d="M12 12.6l2 4.2 4.6.6-3.4 3.2.9 4.6-4.1-2.3-4.1 2.3.9-4.6-3.4-3.2 4.6-.6z"/></svg></i>`;

export function drills(S) {
  let P = null, el = null, card = null, E = null, was = {}, kind = '', res = null; const set = (k, v, f) => { if (was[k] !== v) { was[k] = v; f(v); } }, how = () => (S.padB ? 'pad' : S.hud.touchy() ? 'tch' : 'key'), at = (e) => new THREE.Vector3(e.x, e.y, e.z);
  function make() {
    const fv = S.hud.el; S.hud.clear(); el = document.createElement('div'); el.className = 'sb-pt'; el.innerHTML = '<div><b></b><span></span><em></em></div><p aria-live="polite"></p>'; card = document.createElement('div'); card.className = 'sb-pr'; fv.insertBefore(el, fv.querySelector('.fv-scr')); fv.insertBefore(card, fv.querySelector('.fv-scr')); fv.classList.add('prac'); E = { t: el.querySelector('b'), p: el.querySelector('span'), c: el.querySelector('em'), l: el.querySelector('p') }; was = {};
    card.addEventListener('pointerdown', (e) => { const b = e.target.closest('[data-p]'); if (!b) return; e.preventDefault(); e.stopPropagation(); b.classList.remove('hit'); void b.offsetWidth; b.classList.add('hit'); D.press(b.dataset.p); }); S.hud.mum = (t, cls) => { if (P && !P.id && !(P.note && P.note.cls === 'yes')) P.note = { cls: cls || '', text: t, for: 1.6 }; }; }
  const D = {
    get P() { return P; },
    // ---- in and out. (m: the match, just made; index.js begin)
    begin(m) { if (!el) make(); P = new Practice(m); P.out.length = 0; res = null; D.page(); },
    end() { P = null; if (el) { el.remove(); card.remove(); el = card = null; S.hud.el.classList.remove('prac'); S.hud.mum = null; } },
    act(n, v) {
      if (n === 'practice' && S.state === 'garage') { S.begin({ id: 1, seed: 1 + Math.floor(Math.random() * 1e9), sides: [[S.char], []], opts: { mins: 5, level: 0, mode: 'normal', rules: {}, arena: S.place() }, names: null, sky: rollSky(), drill: true }); return true; } if (!P) return false;
      if (n === 'back' || n === 'free') { if (P.id || n === 'free') P.stop(); D.play(); return true; } if (n === 'drill') { if (P.begin(v)) D.play(); return true; } if (n === 'garage') { S.garage(); return true; } return n !== 'leave'; },
    // a button of the card's, a key or a controller's
    press(k) {
      if (!P || S.state !== 'match' || S.quiet) return false; if (P.id && (k === 'boost' || k === 'stop')) { P.stop(); res = null; } else if (P.id && k !== 'start' && k !== 'list') return false; else if (k === 'list') { D.list(null); return true; } else if (k === 'start') P.again(); else if (k === 'boost') P.endless(!P.full, true); else P.feed(k); S.snd.play('pad', null, 0.35); D.flush(); return true; },
    key(code) { const k = CODES[code]; if (!P || !k) return false; if (k) D.press(k); return true; },
    pad(k) { const q = BALLS.find(b => b[3] === k); if (!P || !q) return false; D.press(q[0]); return true; },
    // ---- the challenges' own page. r: the one that's just been finished
    // (how many golds goes with your username, js/progress.js: it's the one thing here that counts, and a trophy when it's the lot)
    list(r) { const g = golds(); if (g) { const had = news().includes('instructor'); count('sbq', g); flush(true); if (r) { r.tro = !had && news().includes('instructor'); sync(); } } res = r; S.letGo(); S.go('list'); S.covered = S.still = true; S.snd.car(false); S.snd.crowd(0.1); S.hud.mode(''); S.hud.screen('drl', D.html(r)); },
    play() { S.go('match'); S.covered = S.still = false; S.hud.hide(); S.hud.mode('play'); S.acc = 0; res = null; D.flush(); D.page(); },
    html(r) {
      const L = DRILLS.map(d => ({ d, m: medal(d.id, best(d.id)) })), i = r ? DRILLS.findIndex(d => d.id === r.id) : -1, next = r && !r.medal ? DRILLS[i] : (L.slice(i + 1).find(x => x.m < 3) || L.find(x => x.m < 3) || L[(i + 1) % L.length]).d, more = r ? (r.tro ? 'And a trophy: THE INSTRUCTOR CRIED' : nudge(r.id, r.n)) : '';
      const top = r ? `<div class="dn">${disc(r.medal)}<div><small>${esc(drill(r.id).name)}</small><b>${r.medal ? MEDALS[r.medal] : r.n ? 'SO CLOSE' : 'NOT TODAY'}</b><p>${r.n ? score(r.id, r.n) : 'None of 5'}${r.up && !r.first ? ', your best yet' : ''}${more ? `. ${more}` : ''}</p></div></div>` : `<p class="dg">${golds() === DRILLS.length ? 'All gold. Show-off' : 'Start at the top if you\'ve never played'}</p>`;
      return `<div class="hd"><button type="button" class="bk" data-a="back" aria-label="Back">${ic('back')}</button><h1>CHALLENGES</h1><span class="bk"></span></div>${top}<div class="dl">${L.map(({ d, m }) => `<button type="button" class="dr${d === next ? ' sel' : ''}" data-a="drill:${d.id}" aria-label="${esc(d.name)}. ${esc(d.line)}. ${m ? MEDALS[m] : 'No medal yet'}">${disc(m)}<span><b>${esc(d.name)}</b><small>${esc(d.line)}</small></span><em>${score(d.id, best(d.id))}</em></button>`).join('')}</div>
<div class="ft"><div class="gos"><button type="button" data-a="garage">MENU</button><button type="button" data-a="free">JUST DRIVE</button><button type="button" class="go" data-a="drill:${next.id}">${r && next.id === r.id ? 'AGAIN' : r ? 'NEXT' : 'START'}</button></div></div>`; },

    // ---- every step of the match, and what's come of it
    step(map, I) { P.before(I); const L = S.match.step(map); P.after(L, I); D.flush(); return L; },
    flush() { if (!P) return; const V = S.view, n = S.snd; for (const e of P.out.splice(0)) switch (e.k) {
      case 'cut': if (V) V.fresh = true; break; case 'glide': if (V) V.glide(); break; case 'tick': n.play('pad', null, 0.6); break; case 'yes': n.play('cheer', null, 0.35); n.play('pad', null, 0.6); break; case 'no': n.play('ooh', null, 0.25); break; case 'shot': n.play('smack', at(S.match.ball), 0.9); break;
      case 'done': D.list(e); n.play(e.medal ? 'cheer' : 'groan', null, e.medal ? 0.6 : 0.35); return; } },
    // (a goal's a flash in the net and a cheer. Nothing pushes the picture about, nobody's horn goes)
    on(e) { if (!P || e.k !== 'in') return false; S.snd.play('boom', null, 0.5); S.snd.play('net', null, 0.8); S.snd.play('cheer', null, 0.4); bowl.goal(e.side, e.x, e.y, e.z); S.burst(S.match.cars[0].tr, e.side, new THREE.Vector3(e.x, Math.max(0.5, e.y), e.z), 40, 11); return true; },
    // the strip and the card, only written when they've changed
    page() {
      if (!P || !el) return; const w = how(), g = (k) => glyph(k), L = P.look(w, g); set('t', L.t, (v) => { E.t.textContent = v; }); set('l', L.line, (v) => { E.l.textContent = v; }); set('c', L.cls, (v) => { el.className = 'sb-pt ' + v; }); set('p', L.pips.join(), () => { E.p.innerHTML = L.pips.map(p => `<i class="${p > 0 ? 'y' : p < 0 ? 'n' : ''}"></i>`).join(''); }); set('s', L.time, (v) => { E.c.textContent = v < 0 ? '' : v + 's'; });
      set('k', [!!P.id, P.full, w].join(), () => { const Q = P.id ? GOES : BALLS; card.className = 'sb-pr' + (P.id ? ' few' : ''); card.innerHTML = Q.map(([k, t, key, pad]) => `<button type="button" data-p="${k}"${k === 'list' ? ' class="gd"' : ''}>${k === 'boost' ? `Boost: ${P.full ? 'endless' : 'normal'}` : t}${w === 'tch' ? '' : `<u>${w === 'pad' ? sign(pad) : key}</u>`}</button>`).join(''); }); } };
  return D; }
