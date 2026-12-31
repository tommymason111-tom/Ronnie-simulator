// THE SCOREBOARD of KICK ABOUT and ROCKET LEAGUE (the owner, 2026-12-25: "click the score at the top to see the scoreboard"): a tap on the score opens it right underneath,
// another tap on either shuts it (Tab on a keyboard, BACK / SHARE on a controller). The match carries on. On an upright phone it's one list that stops short of the clear
// middle of the screen, however many are playing (four or more a side on a small phone, six on any but the tallest: the sides next to each other, .duo); on a wide one the two sides are next to each other. css/fives.css .scores
//   const bd = makeBoard(el, () => ({ cols: ['GOALS', ...], sides: [[{ name, me, n: [2, ...] }], [...]] }));  bd.flip();  bd.tick() each frame;  bd.shut()
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', '\'': '&#39;' })[c]);
export function makeBoard(el, get, blip = () => {}) {
  const top = el.querySelector('.fv-top'), P = document.createElement('div'); P.className = 'scores'; P.hidden = true; top.after(P); let up = false, html = '', at = 0, bot = 0;
  top.setAttribute('role', 'button'); top.setAttribute('aria-label', 'Scoreboard'); top.setAttribute('aria-expanded', 'false');
  const row = (q, s) => `<div class="r${q.me ? ' me' : ''}"><b style="--l:${Math.max(6, String(q.name).length)}">${esc(q.name)}</b>${q.n.map((v, i) => `<i${i ? '' : ' class="p"'}>${v | 0}</i>`).join('')}</div>`;
  const draw = () => { const d = get(); if (!d) { shut(); return; } const [a, b] = d.sides, h = d.sides.map((L, s) => `<div class="t ${s ? 'b' : 'a'}"><div class="r h"><b>${esc(d.names[s])}</b>${d.cols.map((c, i) => `<i><span>${c}</span><u>${d.short[i]}</u></i>`).join('')}</div>${L.map(q => row(q, s)).join('')}</div>`).join(''); P.classList.toggle('duo', innerHeight > innerWidth && innerHeight < (a.length + b.length > 10 ? 900 : 780) && a.length + b.length > 6); if (h === html) return; html = h; P.innerHTML = h; P.style.setProperty('--n', a.length + b.length); P.style.setProperty('--m', Math.max(a.length, b.length)); P.style.setProperty('--k', d.cols.length); low(); };
  // (where its bottom is: what else is up at the sides goes underneath it)
  const low = () => { const r = P.getBoundingClientRect(), v = Math.round(r.bottom); if (v && v !== bot) { bot = v; document.body.style.setProperty('--fvbd', v + 'px'); } };
  function shut() { if (!up) return; up = false; P.hidden = true; html = P.innerHTML = ''; bot = 0; el.classList.remove('bdup'); document.body.classList.remove('fvbd'); top.setAttribute('aria-expanded', 'false'); }
  const flip = () => { if (up) { shut(); return false; } up = true; P.hidden = false; el.classList.add('bdup'); document.body.classList.add('fvbd'); top.setAttribute('aria-expanded', 'true'); at = performance.now(); draw(); return up; };
  const tap = (e) => { e.preventDefault(); e.stopPropagation(); blip(); flip(); }; const turned = () => { if (up) { draw(); low(); } }; top.addEventListener('pointerdown', tap); P.addEventListener('pointerdown', tap); window.addEventListener('resize', turned);
  return { flip, shut, get on() { return up; }, tick() { if (!up) return; const t = performance.now(); if (t - at > 300) { at = t; draw(); if (up) low(); } }, dispose() { shut(); window.removeEventListener('resize', turned); document.body.style.removeProperty('--fvbd'); } };
}
