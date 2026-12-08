// CHARACTER ANIMATION VIEWER (developer mode -> MODELS -> ANIMATION VIEWER; the owner's anatomy brief §20): one character
// doing one animation in front of you, to check hands, wrists, forearms, sleeves and held things frame by frame.
//   - pick anyone (the squad, Ronnie, Tommy) and any animation: stand, walk, run, or any emote they have
//   - play / pause, scrub through it (an emote is re-run from its start to the time picked, on a fixed step, so the same
//     time always looks the same), slow motion (x0.1, x0.25, x0.5, x1)
//   - orbit (drag), zoom (pinch or the wheel), the camera on the body or close on either hand
//   - BONES (the skeleton's main bones as lines), WIRE (the mesh's wireframe), POINTS (each hand's own frame from
//     js/anatomy.js handFrame and every held prop's origin, as axes), NEUTRAL (the same character standing still beside
//     them, to compare the anatomy against)
// It's the same body other players see (net.makeAvatar), so what's checked here is what's in the game. Nothing in the
// game changes: it all goes when it's closed.
import * as THREE from 'three';
import { EMOTES, CHAR_EMOTES, emoteInfo } from './emotes.js';
import { handFrame } from './anatomy.js';

const SPEEDS = [1, 0.5, 0.25, 0.1];
const STEP = 1 / 30;

export function openViewer(RS, o = {}) {
  if (window.__animViewer) window.__animViewer.close();
  const P = RS.player, chars = o.chars || ['ronnie', 'tommy'], NAME = o.name || ((c) => c.toUpperCase());
  const V = { ch: chars.includes(o.ch) ? o.ch : chars[0], anim: 'idle', t: 0, play: true, speed: 0, view: 'body', bones: false, wire: false, points: false, neutral: false,
    yaw: 0.35, pitch: 0.12, dist: 2.6, av: null, twin: null, a: 0, at: null, fw: null };
  const anims = () => ['idle', 'walk', 'run', ...EMOTES.map(e => e.id), ...(CHAR_EMOTES[V.ch] || []).map(e => e.id)];
  const animName = (a) => a === 'idle' ? 'STANDING' : a === 'walk' ? 'WALKING' : a === 'run' ? 'RUNNING' : ((emoteInfo(a) || {}).name || a).toUpperCase();
  const dur = () => { const e = emoteInfo(V.anim); return e ? e.dur : 4; };

  // ---- where they stand: in front of you, facing you
  { const fw = new THREE.Vector3(P.fwd.x, 0, P.fwd.z); if (fw.lengthSq() < 1e-6) fw.set(0, 0, -1); fw.normalize(); V.fw = fw; V.at = P.head.clone().addScaledVector(fw, 2.4); V.at.y = 0; }
  const floor = (x, z) => (RS.floorAt ? RS.floorAt(x, z) || 0 : 0);
  const pose = (ch, x, z, yaw) => { const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, yaw, 0)), fy = floor(x, z);
    const side = new THREE.Vector3(Math.cos(yaw), 0, -Math.sin(yaw)), fw = new THREE.Vector3(-Math.sin(yaw), 0, -Math.cos(yaw));
    const l = new THREE.Vector3(x, 0, z).addScaledVector(side, -0.25).addScaledVector(fw, 0.1), rh = new THREE.Vector3(x, 0, z).addScaledVector(side, 0.25).addScaledVector(fw, 0.15);
    return { t: 'p', c: ch, h: [x, fy + 1.62, z], q: [q.x, q.y, q.z, q.w], l: [l.x, fy + 1.0, l.z], rh: [rh.x, fy + 1.05, rh.z], s: 1, st: 0, flat: 1 }; };
  const face = () => Math.atan2(V.fw.x, V.fw.z);      // (facing back at you)
  // the body's place at time t of the animation (walking and running: round a circle, so it never leaves the room)
  const placeAt = (t) => { if (V.anim !== 'walk' && V.anim !== 'run') return { x: V.at.x, z: V.at.z, yaw: face() };
    const v = V.anim === 'run' ? 3.1 : 1.25, R = 1.1, a = t * v / R; return { x: V.at.x + Math.cos(a) * R, z: V.at.z + Math.sin(a) * R, yaw: Math.atan2(-Math.sin(a), Math.cos(a)) + Math.PI }; };
  const spawn = () => {
    for (const k of ['av', 'twin']) if (V[k]) { try { V[k].dispose(); } catch (e) {} V[k] = null; }
    V.av = RS.net.makeAvatar({ id: 'viewer_' + V.ch, name: NAME(V.ch), char: V.ch }); if (V.av) V.av.noTag = true;
    if (V.neutral) { V.twin = RS.net.makeAvatar({ id: 'viewer_n_' + V.ch, name: 'NEUTRAL', char: V.ch }); if (V.twin) V.twin.noTag = true; }
    V.t = 0; V.started = false; V.wireOn = null; };
  const twinAt = () => { const s = new THREE.Vector3(-V.fw.z, 0, V.fw.x); return V.at.clone().addScaledVector(s, 1.0); };
  // one step of the body (and the twin) by dt of the animation's time
  const tick = (dt) => {
    const av = V.av; if (!av) return; const p = placeAt(V.t);
    const em = emoteInfo(V.anim);
    if (em && !V.started && av.c && av.c.rag && av.c.rag.mesh) { V.started = true; if (av.emote && av.emote.active) av.emote.stop(); av.doEmote(V.anim); }
    av.update(dt, pose(V.ch, p.x, p.z, p.yaw));
    if (V.twin) { const q = twinAt(); V.twin.update(dt, pose(V.ch, q.x, q.z, face())); }
    V.t += dt;
    if (em && V.started && V.t > dur() + 0.6) { V.t = 0; V.started = false; }      // (round again)
  };
  // to time T from the start: re-run the animation on a fixed step (the same time looks the same every time)
  const seek = (T) => { const av = V.av; if (!av) return; if (av.emote && av.emote.active) av.emote.stop(); V.t = 0; V.started = false;
    const n = Math.round(Math.max(0, T) / STEP); for (let i = 0; i < n; i++) tick(STEP); tick(1e-4); };

  // ---- the look
  const st = document.createElement('style'); st.textContent = `
  /* (the game's own HUD goes while it's open: nothing on screen but the viewer's bars) */
  body.av-open > *:not(#app):not(#av-root), body.av-open #app > *:not(canvas) { visibility: hidden !important; }
  #av-root { position: fixed; inset: 0; z-index: 80; pointer-events: none; font: 900 12px system-ui, sans-serif; color: #fff; }
  #av-touch { position: absolute; inset: 0; pointer-events: auto; touch-action: none; }
  .av-bar { position: absolute; left: 0; right: 0; display: flex; flex-wrap: wrap; gap: 5px; justify-content: center; padding: 6px 8px; pointer-events: auto;
    background: linear-gradient(rgba(0,0,0,.72), rgba(0,0,0,.55)); }
  .av-top { top: 0; padding-top: max(6px, env(safe-area-inset-top)); }
  .av-bot { bottom: 0; padding-bottom: max(8px, env(safe-area-inset-bottom)); }
  .av-row { display: flex; gap: 5px; align-items: center; justify-content: center; width: 100%; }
  .av-root button { pointer-events: auto; }
  #av-root button { background: #1d1d1d; color: #fff; border: 1px solid #39ff14; border-radius: 7px; font: 900 12px system-ui, sans-serif; padding: 7px 8px; min-width: 38px; }
  #av-root button.on { background: #39ff14; color: #000; }
  #av-root .av-name { flex: 1; text-align: center; font-size: 13px; letter-spacing: .5px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  #av-root input[type=range] { flex: 1; accent-color: #39ff14; }
  #av-root .av-t { min-width: 72px; text-align: right; font-variant-numeric: tabular-nums; }`;
  document.head.appendChild(st);
  const root = document.createElement('div'); root.id = 'av-root';
  root.innerHTML = `<div id="av-touch"></div>
    <div class="av-bar av-top"><div class="av-row"><button data-k="ch-">◀</button><div class="av-name" id="av-ch"></div><button data-k="ch+">▶</button></div>
      <div class="av-row"><button data-k="an-">◀</button><div class="av-name" id="av-an"></div><button data-k="an+">▶</button></div></div>
    <div class="av-bar av-bot"><div class="av-row"><button data-k="play" id="av-play"></button><input type="range" id="av-scrub" min="0" max="1000" value="0"><div class="av-t" id="av-t"></div></div>
      <div class="av-row"><button data-k="speed" id="av-speed"></button><button data-k="view" id="av-view"></button><button data-k="bones">BONES</button><button data-k="wire">WIRE</button><button data-k="points">POINTS</button><button data-k="neutral">NEUTRAL</button><button data-k="close">✕</button></div></div>`;
  document.body.appendChild(root); document.body.classList.add('av-open');
  const $ = (id) => root.querySelector('#' + id);
  const draw = () => { $('av-ch').textContent = NAME(V.ch); $('av-an').textContent = animName(V.anim); $('av-play').textContent = V.play ? '❚❚' : '▶';
    $('av-speed').textContent = 'x' + SPEEDS[V.speed]; $('av-view').textContent = V.view === 'body' ? 'BODY' : V.view === 'L' ? 'L HAND' : 'R HAND';
    for (const k of ['bones', 'wire', 'points', 'neutral']) root.querySelector(`[data-k="${k}"]`).classList.toggle('on', V[k]); };
  const scrub = $('av-scrub');
  scrub.addEventListener('input', () => { V.play = false; seek(scrub.value / 1000 * (emoteInfo(V.anim) ? dur() + 0.6 : 4)); draw(); });
  root.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; const k = b.dataset.k, A = anims();
    if (k === 'ch-' || k === 'ch+') { V.ch = chars[(chars.indexOf(V.ch) + (k === 'ch+' ? 1 : -1) + chars.length) % chars.length]; if (!anims().includes(V.anim)) V.anim = 'idle'; spawn(); }
    else if (k === 'an-' || k === 'an+') { V.anim = A[(A.indexOf(V.anim) + (k === 'an+' ? 1 : -1) + A.length) % A.length]; if (V.av && V.av.emote && V.av.emote.active) V.av.emote.stop(); V.t = 0; V.started = false; V.play = true; }
    else if (k === 'play') V.play = !V.play;
    else if (k === 'speed') V.speed = (V.speed + 1) % SPEEDS.length;
    else if (k === 'view') V.view = V.view === 'body' ? 'R' : V.view === 'R' ? 'L' : 'body';
    else if (k === 'neutral') { V.neutral = !V.neutral; if (V.twin) { try { V.twin.dispose(); } catch (er) {} V.twin = null; }      // (the body itself stays as it is)
      if (V.neutral) { V.twin = RS.net.makeAvatar({ id: 'viewer_n_' + V.ch, name: 'NEUTRAL', char: V.ch }); if (V.twin) V.twin.noTag = true; } }
    else if (k === 'close') return close();
    else V[k] = !V[k];
    draw(); });

  // ---- the camera: round the body (or a hand), drag to turn it, pinch or the wheel to come in
  const cam = new THREE.PerspectiveCamera(40, innerWidth / innerHeight, 0.02, 100), prevCam = window.__devCam;
  window.__devCam = () => cam;
  const touch = $('av-touch'), ptrs = new Map(); let pinch0 = 0, dist0 = 0;
  touch.addEventListener('pointerdown', (e) => { touch.setPointerCapture(e.pointerId); ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (ptrs.size === 2) { const [a, b] = [...ptrs.values()]; pinch0 = Math.hypot(a.x - b.x, a.y - b.y); dist0 = V.dist; } });
  touch.addEventListener('pointermove', (e) => { const p = ptrs.get(e.pointerId); if (!p) return;
    if (ptrs.size === 1) { V.yaw -= (e.clientX - p.x) * 0.008; V.pitch = THREE.MathUtils.clamp(V.pitch + (e.clientY - p.y) * 0.006, -1.2, 1.3); }
    p.x = e.clientX; p.y = e.clientY;
    if (ptrs.size === 2 && pinch0 > 0) { const [a, b] = [...ptrs.values()]; V.dist = THREE.MathUtils.clamp(dist0 * pinch0 / Math.max(10, Math.hypot(a.x - b.x, a.y - b.y)), 0.15, 8); } });
  const up = (e) => { ptrs.delete(e.pointerId); if (ptrs.size < 2) pinch0 = 0; };
  touch.addEventListener('pointerup', up); touch.addEventListener('pointercancel', up);
  touch.addEventListener('wheel', (e) => { e.preventDefault(); V.dist = THREE.MathUtils.clamp(V.dist * Math.exp(e.deltaY * 0.001), 0.15, 8); }, { passive: false });
  const look = new THREE.Vector3(), _w = new THREE.Vector3(), _d = new THREE.Vector3();
  const camStep = () => { const r = V.av && V.av.c && V.av.c.rag; cam.aspect = innerWidth / innerHeight;
    if (V.view !== 'body' && r && r.wrist) { r.wrist('lArm' + V.view, _w, _d); look.lerp(_w.addScaledVector(_d, 0.06), 0.35); }
    else if (r && r.group) { const p = placeAt(V.t); look.lerp(_w.set(p.x, floor(p.x, p.z) + 1.0 * (r.height || 1.7) / 1.7, p.z), 0.35); }
    const d = V.view === 'body' ? V.dist : Math.min(V.dist, 0.6) * 0.75, base = face() + Math.PI;
    cam.position.set(look.x + Math.sin(base + V.yaw) * Math.cos(V.pitch) * d, look.y + Math.sin(V.pitch) * d, look.z + Math.cos(base + V.yaw) * Math.cos(V.pitch) * d);
    cam.lookAt(look); cam.updateProjectionMatrix(); };

  // ---- the overlays: bones, the hands' frames and the props' origins
  const ovl = new THREE.Group(); ovl.renderOrder = 999; RS.scene.add(ovl);
  const lineMat = new THREE.LineBasicMaterial({ color: 0x39ff14, depthTest: false, transparent: true });
  const boneGeo = new THREE.BufferGeometry(); boneGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(64 * 6), 3));
  const boneLines = new THREE.LineSegments(boneGeo, lineMat); boneLines.frustumCulled = false; boneLines.renderOrder = 999; ovl.add(boneLines);
  const axes = []; const axis = (i) => { if (!axes[i]) { const a = new THREE.AxesHelper(1); a.material.depthTest = false; a.renderOrder = 999; ovl.add(a); axes[i] = a; } return axes[i]; };
  const F = {}, _p = new THREE.Vector3(), _q = new THREE.Quaternion(), frameOf = (S) => F[S] || (F[S] = { wr: new THREE.Vector3(), along: new THREE.Vector3(), back: new THREE.Vector3(), x: new THREE.Vector3(), q: new THREE.Quaternion() });
  // (the skeleton's main chain by name: a rig's bones all hang off its root, so their parents don't draw it)
  const CHAIN = [['hips', 'spine_01'], ['spine_01', 'spine_02'], ['spine_02', 'chest'], ['chest', 'neck'], ['neck', 'head'],
    ...['l', 'r'].flatMap(s => [['chest', 'clavicle_' + s], ['clavicle_' + s, 'upperarm_' + s], ['upperarm_' + s, 'forearm_' + s], ['forearm_' + s, 'hand_' + s], ['hand_' + s, 'fingers_' + s], ['hand_' + s, 'middle_' + s],
      ['hips', 'thigh_' + s], ['thigh_' + s, 'shin_' + s], ['shin_' + s, 'foot_' + s], ['foot_' + s, 'toe_' + s]])];
  const byName = new WeakMap(), bonesOf = (sk) => { let m = byName.get(sk); if (!m) { m = new Map(); for (const b of sk.bones) if (!m.has(b.name)) m.set(b.name, b); byName.set(sk, m); } return m; };
  const overlays = () => {
    const r = V.av && V.av.c && V.av.c.rag, sk = r && r.mesh && r.mesh.skeleton;
    boneLines.visible = !!(V.bones && sk);
    if (boneLines.visible) { const a = boneGeo.attributes.position; let n = 0;
      const m = bonesOf(sk), alt = (nm) => m.get(nm) || m.get(nm.replace('forearm_', 'forearm_twist_'));
      for (const [x, y] of CHAIN) { const b0 = alt(x), b1 = alt(y); if (!b0 || !b1 || n >= 64) continue;
        b0.getWorldPosition(_p); a.setXYZ(n * 2, _p.x, _p.y, _p.z); b1.getWorldPosition(_p); a.setXYZ(n * 2 + 1, _p.x, _p.y, _p.z); n++; }
      boneGeo.setDrawRange(0, n * 2); a.needsUpdate = true; }
    let k = 0;
    if (V.points && r) {
      for (const S of ['L', 'R']) if (handFrame(r, 'lArm' + S, frameOf(S))) { const x = axis(k++); x.visible = true; x.position.copy(F[S].wr); x.quaternion.copy(F[S].q); x.scale.setScalar(0.07); }
      const props = V.av.emote && V.av.emote.props; if (props) for (const key in props) { const o2 = props[key]; if (!o2 || !o2.isObject3D || !o2.visible || !o2.parent) continue;
        const x = axis(k++); x.visible = true; o2.getWorldPosition(x.position); o2.getWorldQuaternion(_q); x.quaternion.copy(_q); x.scale.setScalar(0.05); }
    }
    for (let i = k; i < axes.length; i++) axes[i].visible = false;
    if (r && r.mesh && V.wireOn !== V.wire) { V.wireOn = V.wire; r.mesh.material.wireframe = V.wire; }
  };

  // ---- every frame
  const frame = (dt) => {
    const step = V.play ? Math.min(dt, 0.1) * SPEEDS[V.speed] : 1e-4;
    tick(step);
    if (V.play) scrub.value = String(Math.round(1000 * V.t / (emoteInfo(V.anim) ? dur() + 0.6 : 4)) % 1001);
    $('av-t').textContent = V.t.toFixed(2) + 's';
    camStep(); overlays(); };
  RS.onFrame.push(frame);
  function close() {
    const i = RS.onFrame.indexOf(frame); if (i >= 0) RS.onFrame.splice(i, 1);
    const r = V.av && V.av.c && V.av.c.rag; if (r && r.mesh) r.mesh.material.wireframe = false;
    for (const k of ['av', 'twin']) if (V[k]) { try { V[k].dispose(); } catch (e) {} V[k] = null; }
    RS.scene.remove(ovl); boneGeo.dispose(); lineMat.dispose(); for (const a of axes) { a.geometry.dispose(); a.material.dispose(); }
    root.remove(); st.remove(); document.body.classList.remove('av-open'); window.__devCam = prevCam || null; window.__animViewer = null; if (o.onClose) o.onClose(); }
  spawn(); draw();
  return (window.__animViewer = { V, close, seek, tick, draw, cam });
}
