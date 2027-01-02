// Shared behaviour for every character (Tommy and the squad): a physics
// ragdoll body, a speech bubble in their colour, walking, poses, throwing
// things, getting hit / slapped / knocked out / grabbed, and getting back up.
// Tommy (tommy.js) and the squad (squad.js) build on this.
import * as THREE from 'three';
import { nearBlockers, NEAR_SAFE } from './perf.js';
import { Ragdoll } from './ragdoll.js';
import { fell, hardness, thrown } from './falls.js';      // (how they go down: by where they're hit, which way and how hard)
import { Loco, anim2Wanted } from './tommyanim.js';
import { Gait, netFeet } from './gait.js';
import { canvasTex, roundRect, blobTex } from './textures.js';
import { Dialogue, BANKS } from './dialogue.js';
import { sfx, babble } from './audio.js';
import { voiceLine, cancelLine } from './voices.js';
import { sayWithDirections, lineParts } from './narrator.js';
import { addTail, placeTail, drawnFor, tailColours, BUB_W, BUB_H, BOX, TIP_GAP, BUBBLE_FONT } from './bubblesight.js';
import { layoutBubble, nameInk, NAME } from './bubbledom.js';      // (a bubble's words, laid out the same in its picture and on the page)      // (speech bubbles: only for people you can see, and their tails)      // (a *stage direction* in a line: the narrator says it)
const MAX_TALKERS = 2;      // (how many people can be talking at once, around any one player)
export const TALK_RANGE = 12;      // (metres: further than this from every player, nobody chats. Voices fade out by audio.js HEAR_RANGE)
import { TUNING } from './config.js';
import { Item } from './foods.js';
import { holdItem, holding, foodHolds } from './grips.js';      // (the thing wound up to throw, held in the fingers)
import { MODE_LINES, modeGroup, modeBank, STRICT } from './modelines.js';
import { toYou } from './youname.js';
import { setFace } from './rig.js';      // (the face as they talk: the mouth moving, and the mood of the line)      // (lines to Ron, when you're playing as someone else: your name)
const PHONE_UI = typeof navigator !== 'undefined' && (/iPhone|iPad|iPod|Android/i.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && /Macintosh/.test(navigator.userAgent)));

const _v = new THREE.Vector3(), _v2 = new THREE.Vector3(), _vTop = new THREE.Vector3(), _WUP = new THREE.Vector3(0, 1, 0), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion();
export const KO_IMPULSE = 6;          // N·s — anything harder than this knocks someone out

let starTex = null;

// A squad member on a guest's game, played back a moment behind from the host's snapshots (mpsync.js on_snap keeps the
// last few in c.netBuf, each with when it was sent, on the host's clock, and when it came): the two either side of
// "now, a moment ago" and how far between them. How far behind grows on a jittery connection. A body that stood still
// isn't sent (a long gap): held until just before the next. Past the newest: held there. Fewer than two: null (chased).
function netPlay(c, now) {
  const buf = c.netBuf; if (!buf || buf.length < 2) return null;
  const J = c.netJ || (c.netJ = { off: null, dev: 20, D: 150, seen: null, at: 0, lt: [] }), last = buf[buf.length - 1];
  if (last !== J.seen) { J.seen = last;
    if (last.ts != null) { const o = last.t - last.ts, off0 = J.off; J.off = J.off == null ? o : Math.min(o, J.off + (now - (J.at || now)) * 0.002);
      if (off0 != null) J.D -= J.off - off0;      // (every snapshot moves on our clock with it: played back from the same moment of it, no hop)
      J.lt.push(o - J.off); if (J.lt.length > 40) J.lt.shift(); if (J.lt.length >= 6) { const so = J.lt.slice().sort((x, y) => x - y); J.dev = so[Math.floor(so.length * 0.85)]; } }
    J.at = now; }
  J.D += (Math.min(320, Math.max(120, 115 + J.dev)) - J.D) * 0.02;
  const T = (e) => e.ts != null && J.off != null ? e.ts + J.off : e.t, rt = now - J.D;
  let i = buf.length - 2; while (i > 0 && T(buf[i]) > rt) i--;
  const a = buf[i], b = buf[i + 1], tb = T(b), span = tb - T(a) > 250 ? 100 : Math.max(1, tb - T(a));
  return { A: a.p, B: b.p, k: Math.min(1, Math.max(0, (rt - (tb - span)) / span)) };
}

export class Character {
  static ALL = new Set();          // everyone currently in the level (for steering round each other)
  // cfg: { id, name, color, body: {h, sw, girth, limb}, banks: { bank: [lines] }, spawn: [x, z, yaw] }
  constructor(scene, room, physics, cfg) {
    this.scene = scene;
    this.room = room;
    this.physics = physics;
    this.cfg = cfg;
    this.id = cfg.id;
    this.name = cfg.name;
    this.color = cfg.color || '#1f4fbf';
    this.dialogue = new Dialogue();
    this.banks = cfg.banks || {};
    this.rag = new Ragdoll(scene, physics, cfg.body || {});
    if (anim2Wanted(cfg.body)) this.rag.anim2 = true;      // (Tommy's redone movement: js/tommyanim.js)
    Character.ALL.add(this);
    this.koMul = cfg.koMul || 1;

    this.fx = new THREE.Group(); scene.add(this.fx);
    const blob = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.8), new THREE.MeshBasicMaterial({ map: blobTex(), transparent: true, depthWrite: false }));
    blob.rotation.x = -Math.PI / 2; blob.position.y = 0.004; this.fx.add(blob);

    // speech bubble (its picture's sharp at any size: mipmapped, so it shrinks smoothly from far off instead of breaking
    // up into smeared, half-missing letters, the owner's iPhone 2.31.259; whether it shows: bubblesight.js)
    this.bubbleCanvas = document.createElement('canvas');
    this.bubbleK = PHONE_UI ? 0.75 : 1; this.bubbleCanvas.width = this.bubbleCanvas.height = 0;      // (nothing in it till their first line, as it is after each one (bubbleRest): ~1MB each for everyone who's never spoken. drawBubble gives it its size. bubbleK: a phone's is 3/4 size, still sharp at phone size)
    this.bubbleTex = new THREE.CanvasTexture(this.bubbleCanvas);
    this.bubbleTex.colorSpace = THREE.SRGBColorSpace; this.bubbleTex.version = 0;      // (nothing to send yet)
    this.bubbleTex.generateMipmaps = true; this.bubbleTex.minFilter = THREE.LinearMipmapLinearFilter;
    this.bubble = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.bubbleTex, transparent: true, depthTest: false, depthWrite: false }));
    this.bubble.renderOrder = 12;
    this.bubble.scale.set(1.2, 1.2 * BUB_H / BUB_W, 1);
    addTail(this.bubble);
    // up close (someone in your face for their attack), a full-size bubble filled the screen and ran off both edges: it's
    // sized for the distance it's seen from as it's drawn (full size from ~2m out). userData.head is the top of their head
    // as it's drawn (headTop: sitting, a bigger stage, an emote's stretch), and the tail's tip (userData.tip) sits just
    // over it, or just over a player's name tag (userData.tagTop, main.js SquadPuppet: the bubble never covers it)
    { const bub = this.bubble, cp = new THREE.Vector3(), anc = new THREE.Vector3(); bub.userData.head = new THREE.Vector3(); bub.userData.tip = new THREE.Vector3();
      // (sized for how far away it is, at the same spot over them always (2.31.262, the owner's call): never moved for the
      // HUD (it's drawn over the bubble) or another bubble (the nearest one's on top: bubblesight.js))
      bub.userData.place = (camPos) => { const u = bub.userData; anc.copy(u.head); if (u.tagTop != null && u.tagTop > anc.y) anc.y = u.tagTop; const dist = anc.distanceTo(camPos);
        // (a phone or computer screen: from far off it grows to keep about 9% of the screen's height, up to 2.5x, so the words stay readable: main.js sets fovT)
        let k = Math.min(1, Math.max(0.35, dist * 0.46)); if (u.fovT) k = Math.max(k, Math.min(2.5, 0.3 * u.fovT * dist));
        // (the bubble's middle is TIP_GAP of its pixels over the tip, along the camera's own up (a sprite is drawn square to
        // the camera), so it lines up looking down at someone too)
        bub.scale.set(1.2 * k, 1.2 * k * BUB_H / BUB_W, 1); u.tip.copy(anc).addScaledVector(_WUP, 0.205 * k);
        bub.position.copy(u.tip).addScaledVector(u.camUp || _WUP, TIP_GAP * bub.scale.x / BUB_W);
        bub.updateMatrixWorld(); };
      // (a headset too, someone close (Date Night's date across the table): over their head like everyone else's, full size,
      // so it reads (2.31.267: it was a smaller one off to the side, its words tiny and its tail running sideways))
      bub.onBeforeRender = (r, sc, cam) => { cam.getWorldPosition(cp); const u = bub.userData; (u.camUp || (u.camUp = new THREE.Vector3())).setFromMatrixColumn(cam.matrixWorld, 1).normalize(); 
        u.place(cp); placeTail(bub, cam, r); drawnFor(bub, r, cam); }; }
    this.bubble.visible = false;
    scene.add(this.bubble);

    // dizzy stars
    starTex = starTex || canvasTex(64, 64, (g) => { g.fillStyle = '#ffe14d'; g.font = '56px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('\uE02D', 32, 34); });
    this.stars = [];
    for (let i = 0; i < 3; i++) {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: starTex, transparent: true, depthWrite: false }));
      s.scale.setScalar(0.09); s.visible = false; scene.add(s); this.stars.push(s);
    }

    this.heldItem = null;      // mesh shown in the hand while winding up a throw
    this.state = 'enter';
    this.t = Math.random() * 10; this.stateT = 0;
    this.speakT = 0; this.speakPri = 0;
    this.moveTarget = null;
    this.nextMove = 8 + Math.random() * 6;
    this.quietT = Math.random() * 8;
    this.pendingLine = null;
    this.hits = 0;
    this.grabbedBy = 0;
    this.slapCool = 0;
    this.onThrow = null;        // (start, velocity, itemType, thrower) => item
    this.onEvent = null;        // (name, data) => void
    this.active = true;         // false = standing aside (doesn't wander or attack)
    this.setIdlePose(0);
    // keep animated characters inside the room and out of the furniture
    const prev = { x: 1e9, z: 1e9 };      // (where the root was last time: see below)
    const was = { x: 1e9, z: 1e9 };      // (where the root was last frame, seated or not: how far they've moved since)
    this.rag.constrainForget = () => { prev.x = 1e9; prev.z = 1e9; was.x = 1e9; was.z = 1e9; };      // (after a jump to somewhere new: no 'side they came in from')
    // (ease = the frame's own call (ragdoll.js animate): a deep push-out is spread over a few frames)
    // (stand = getting up off the floor (ragdoll.js getUp): the spot they stand on must be clear of all the furniture, even
    // if they were knocked out of their seat; they used to stand up inside the table and be shoved out of it a frame later)
    this.rag.constrain = (root, stand = false, ease = false) => {
      const b = this.room.bounds, m = 0.3;
      root.x = THREE.MathUtils.clamp(root.x, b.x0 + m, b.x1 - m);
      root.z = THREE.MathUtils.clamp(root.z, b.z0 + m, b.z1 - m);
      const mv = was.x < 1e8 ? Math.hypot(root.x - was.x, root.z - was.z) : 0; was.x = root.x; was.z = root.z;
      if ((this.seated || this.glide) && !stand) return;          // sat down in a chair / on a sofa (or gliding the last bit into one, or into their place at the bar): it's meant to be "in" the furniture
      // (only the furniture near them: perf.js. If being pushed out takes them further than that covers, the whole lot)
      const x0 = root.x, z0 = root.z, out = (list) => { for (const k of list) {
        const p = 0.22;
        if (root.x > k.x0 - p && root.x < k.x1 + p && root.z > k.z0 - p && root.z < k.z1 + p) {
          // back out the side they came in from (where they were last frame): the nearest side, for something thin like a
          // bench, was the far side once they were half-way in, and they popped straight through it
          const pv = prev && Math.hypot(prev.x - x0, prev.z - z0) < 1 ? prev : null, pin = pv && pv.x > k.x0 - p && pv.x < k.x1 + p && pv.z > k.z0 - p && pv.z < k.z1 + p;
          if (pv && !pin) { if (pv.x <= k.x0 - p) root.x = k.x0 - p; else if (pv.x >= k.x1 + p) root.x = k.x1 + p; else if (pv.z <= k.z0 - p) root.z = k.z0 - p; else root.z = k.z1 + p; }
          else { const dl = root.x - (k.x0 - p), dr = (k.x1 + p) - root.x, dn = root.z - (k.z0 - p), df = (k.z1 + p) - root.z;
            const mn = Math.min(dl, dr, dn, df);
            if (mn === dl) root.x = k.x0 - p; else if (mn === dr) root.x = k.x1 + p; else if (mn === dn) root.z = k.z0 - p; else root.z = k.z1 + p; }
          if (Math.abs(root.x - x0) > NEAR_SAFE || Math.abs(root.z - z0) > NEAR_SAFE) far = true;
        }
      } };
      let far = false; out(nearBlockers(this.room, x0, z0));
      if (far) { root.x = x0; root.z = z0; out(this.room.blockers); }
      // standing up: out of one thing can be into the next (a chair by the table): again until the spot is clear of them all
      if (stand) { const P = 0.22, B = this.room.blockers, clear = (x, z) => x >= b.x0 + m && x <= b.x1 - m && z >= b.z0 + m && z <= b.z1 - m && !B.some(k => x > k.x0 - P + 1e-6 && x < k.x1 + P - 1e-6 && z > k.z0 - P + 1e-6 && z < k.z1 + P - 1e-6);
        for (let i = 0; i < 6 && !clear(root.x, root.z); i++) { out(B); root.x = THREE.MathUtils.clamp(root.x, b.x0 + m, b.x1 - m); root.z = THREE.MathUtils.clamp(root.z, b.z0 + m, b.z1 - m); }
        // (squeezed between two things, a table and its bench: the nearest clear spot round where they lay)
        if (!clear(root.x, root.z)) search: for (let r = 0.1; r <= 2.5; r += 0.1) for (let j = 0; j < 24; j++) { const a = j / 24 * Math.PI * 2, x = x0 + Math.cos(a) * r, z = z0 + Math.sin(a) * r; if (clear(x, z)) { root.x = x; root.z = z; break search; } } }
      // deep in something (just up out of a seat they were sat 'in', or set down inside it): slide out over a few frames
      // at a quick step's pace, never in one jump (they used to pop 0.5-0.8m sideways in a frame)
      // (a push-out no bigger than how far they moved this frame is just walking into something: that's left whole)
      else if (ease) { const dx = root.x - x0, dz = root.z - z0, d = Math.hypot(dx, dz);
        const mx = Math.min(1, mv) * 1.2 + 0.01 + 2.5 * Math.min(0.05, this.rag.lastDt || 1 / 30);
        if (d > mx) { root.x = x0 + dx * mx / d; root.z = z0 + dz * mx / d; } }
      prev.x = root.x; prev.z = root.z; was.x = root.x; was.z = root.z;
    };
    const sp = cfg.spawn || [room.tommySpots[0].x, room.tommySpots[0].y, 0];
    this.rag.placeAt(sp[0], sp[1], sp[2] || 0);
  }

  // ---------------- convenience ----------------
  get pos() { return this.rag.pos('pelvis', this._pos || (this._pos = new THREE.Vector3())); }
  headPos(out) { return this.rag.pos('head', out); }
  // the top of the head where it's drawn: the head's middle, up by its reach to the crown, moved with the body when it's
  // drawn bigger (a player's stage, an emote's stretch, the boss): where a speech bubble's tail points
  headTop(out) { const r = this.rag; r.pos('head', out); out.y += r.tip('head', _v2).distanceTo(out); return r.drawn ? r.drawn(out) : out; }
  get down() { return this.state === 'ko' || this.state === 'recover' || this.state === 'grabbed' || this.state === 'clinging'; }
  // (the owner, 2.31.219: "If someone's attacking you you shouldn't be able to hit them". From the moment they appear in
  // front of you, through the card and the move, the one attacking you can't be slapped, punched, hit with food or
  // grabbed: it passes them by with a WHIFF. The moment the attack's over (you're let go: player.js lockOn) they can be:
  // no get-away (the owner, 2.31.335: "once the attack is finished you should be able to hit the attacker straight
  // away"). A joining player's game is told by the host's snapshot (netAtk). Dylan hanging off your hand is the
  // exception: shaking or slapping him off is how you get out of it)
  get attackImmune() { if (this.state === 'clinging' || this.disposed) return false; return this.netDriven ? !!this.netAtk : this.attackingNow; }
  get attackingNow() { return this.state === 'act' && (!this.attack || this.bossMinion) ? false : !!this.busyAttacking; }
  get busy() { return this.down || this.state === 'act' || this.state === 'windup' || this.state === 'throw'; }

  // ---------------- speech ----------------
  // the face that goes with a line (rig.js setFace: the mouth talks while the bubble's up, the face takes the line's mood).
  // Kept light: a look, not a pantomime
  static MOOD = { hit: ['angry', 0.55], slap: ['angry', 0.6], vegHit: ['angry', 0.5], vegSwat: ['angry', 0.4], hitYou: ['angry', 0.45], knocked: ['angry', 0.5], tackled: ['angry', 0.5], angry: ['angry', 0.6],
    grabbed: ['surprise', 0.6], caught: ['surprise', 0.5], boing: ['surprise', 0.5], cling: ['surprise', 0.4], launched: ['surprise', 0.7],
    greet: ['smile', 0.5], thanks: ['smile', 0.6], win: ['smile', 0.7], viral: ['smile', 0.6], combo: ['smile', 0.5], bigcombo: ['smile', 0.7], eat: ['smile', 0.4], drink: ['smile', 0.4], vegEaten: ['smile', 0.3],
    lose: ['sad', 0.6], tired: ['sad', 0.4], guilt: ['sad', 0.5] };
  talkFace(dur) { if (!this.rag) return; const m = this.lineMood; this.lineMood = null; setFace(this.rag, m ? { talk: 1, [m[0]]: m[1] } : { talk: 1 }, dur); }
  pickFrom(list) { const fresh = list.filter(l => !this.dialogue.recent.includes(l)), pool = fresh.length ? fresh : list, l = pool[Math.floor(Math.random() * pool.length)];
    this.dialogue.recent.push(l); if (this.dialogue.recent.length > 8) this.dialogue.recent.shift(); return l; }
  line(bank) {
    const g = modeGroup(globalThis.RS_MODE), strict = !!(g && STRICT.has(g) && MODE_LINES[this.cfg.id]);
    const mb = modeBank(this.cfg.id, globalThis.RS_MODE, bank);      // (a mode with its own bank for them: Tommy at the bar in Run the Pub)
    if (mb && mb.length) return this.pickFrom(mb);
    if (bank === 'chatter' && (strict || Math.random() < 0.5)) {      // half the time: something about the game mode we're in (in some modes, only that)
      const own = g && (MODE_LINES[this.cfg.id] || {})[g], m = strict ? [...(own || []), ...(MODE_LINES._[g] || [])] : g && (own || (Math.random() < 0.3 && MODE_LINES._[g]));
      if (m && m.length) { const fresh = m.filter(l => !this.dialogue.recent.includes(l)); if (fresh.length || strict) return this.pickFrom(m); }
      if (strict) return null;
    }
    const own = this.banks[bank];
    if (own && own.length) {
      const fresh = own.filter(l => !this.dialogue.recent.includes(l));
      const pool = fresh.length ? fresh : own;
      const l = pool[Math.floor(Math.random() * pool.length)];
      this.dialogue.recent.push(l); if (this.dialogue.recent.length > 8) this.dialogue.recent.shift();
      return l;
    }
    if (BANKS[bank] && this.cfg.globalBanks) return this.dialogue.pick(bank);
    return null;
  }

  say(bankOrText, priority = null) {
    if (globalThis.RS_HUSH) return false;      // (the warm-up before a game: nobody talks but the narrator)
    const isBank = !!(this.banks[bankOrText] || (this.cfg.globalBanks && BANKS[bankOrText]) || modeBank(this.cfg.id, globalThis.RS_MODE, bankOrText));
    const pri = priority ?? (isBank && BANKS[bankOrText] ? BANKS[bankOrText].pri : 3);
    if (Character.sayGate && !Character.sayGate(this)) return false;
    if (globalThis.RS_ATKSCENE) { if (pri >= 4) (globalThis.RS_ATKWAIT || (globalThis.RS_ATKWAIT = [])).push(() => this.say(bankOrText, priority)); return false; }      // (Ben's ink film on the screen: no bubbles over it; the important lines wait for it to end)      /* a mode can quiet the background (Date Night: only Chloe and whoever's in the film talk) */
    if (!this.rag.mesh) return false;          // not here yet (still loading): no floating speech bubbles
    if ((this.speakT > 0.6 || this.voicePending) && pri < this.speakPri) return false;
    // only a couple of people talk at once (no wall of bubbles and voices, e.g. everyone greeting you as you join);
    // the important lines (attacks, being hit, the game's own announcements: priority 4+) always get through
    // and only people NEAR someone talk: chatter from the far side of the map is just noise (and a wall of bubbles).
    // The important lines (attacks, being hit, the game's own announcements: priority 4+) always get through, and only a
    // couple of people talk at once around any one player (no wall of bubbles and voices, e.g. everyone greeting you
    // as you join). Players who could hear: Character.hearers() (you, plus everyone in the room when you're the host)
    if (pri < 4 && !this.mpPuppet && !this.canChat(this.headPos(_v))) return false;
    const raw = isBank ? this.line(bankOrText) : (BANKS[bankOrText] || this.banks[bankOrText] ? null : bankOrText);
    if (!raw) return false;
    this.lineMood = isBank ? Character.MOOD[bankOrText] || null : null;
    const text = this.mpPuppet ? raw : toYou(raw);      // (the squad's lines to Ron: to whoever you're playing as. A player's own body says what they said)
    this.lineRaw = raw;      // (what's sent to the room: each player puts their own name in, mpsync.js)
    this.speakPri = pri; this.quietT = 0;
    // a real voice (voices.js): the bubble comes up the moment the sound starts. Otherwise, the bubble and the babble now
    // (a line with a *stage direction*: they say their words, the narrator says what they did, one after the other)
    if (lineParts(text).has) { this.voicePending = true;
      sayWithDirections(text, (spoken, after) => { if (this.disposed) return; if (!voiceLine(this.id, spoken, this.headPos(_v), { key: 'npc_' + this.id, pri, onCut: () => { this.bubble.visible = false; this.speakT = 0; }, onStart: (dur) => { this.showLine(text, pri, dur); if (after) after(dur); } })) { this.showLine(text, pri, 0); babble(this.headPos(_v), Math.min(14, 4 + Math.floor(spoken.length / 8)), this.cfg.voicePitch || 1); if (after) after(0); } });
      return true; }
    if (voiceLine(this.id, text, this.headPos(_v), { key: 'npc_' + this.id, pri, onCut: () => { this.bubble.visible = false; this.speakT = 0; }, onStart: (dur) => this.showLine(text, pri, dur) })) { this.voicePending = true; return true; }
    this.showLine(text, pri, 0);
    babble(this.headPos(_v), Math.min(14, 4 + Math.floor(text.length / 8)), this.cfg.voicePitch || 1);
    return true;
  }
  // is someone near enough to hear me, who hasn't already got MAX_TALKERS people talking near them?
  canChat(at) {
    const hs = Character.hearers ? Character.hearers() : []; if (!hs.length) return true;
    for (const h of hs) {
      if (!h || h.distanceTo(at) > TALK_RANGE) continue;
      let n = 0; for (const c of (Character.ALL || [])) if (c !== this && !c.disposed && !c.mpPuppet && (c.speakT > 0 || c.voicePending) && c.rag && c.rag.mesh && c.headPos(_v2).distanceTo(h) <= TALK_RANGE) n++;
      if (n < MAX_TALKERS) return true;
    }
    return false;
  }
  // the bubble up, for as long as the line takes to say (or read)
  showLine(text, pri, dur = 0) {
    this.voicePending = false;
    if (globalThis.RS_ATKSCENE) { (globalThis.RS_ATKWAIT || (globalThis.RS_ATKWAIT = [])).push(() => this.showLine(text, pri, dur)); return; }      // (a line whose clip arrived during an attack's scene: after it)
    if (this.lineRaw != null && toYou(this.lineRaw) !== text) this.lineRaw = null;      // (a line that didn't come through say(): sent as it is)
    this.bubbleStyle = null; this.drawBubble(text);
    this.bubble.visible = true; this.bubble.userData.recheck = true;
    this.speakT = Math.max(2.2 + text.length * 0.055, dur + 0.6);
    this.speakPri = pri;
    this.quietT = 0;
    this.talkFace(dur > 0 ? dur : Math.min(this.speakT - 0.6, 0.9 + text.length * 0.05));      // (talking for as long as the voice, or about as long as the words would take)
  }

  // a player's typed chat (a room): a dark bubble over them, above their name tag (main.js SquadPuppet), shown, hidden
  // and moved like everyone's lines (bubblesight.js, main.js arbitrateNotes)
  showChat(text, dur = 0) {
    if (globalThis.RS_ATKSCENE) { (globalThis.RS_ATKWAIT || (globalThis.RS_ATKWAIT = [])).push(() => this.showChat(text, dur)); return; }
    this.bubbleStyle = 'chat'; this.drawBubble(text); this.bubble.visible = true; this.bubble.userData.recheck = true;
    this.speakT = Math.max(2.5 + text.length * 0.07, dur + 0.6); this.speakPri = 3; this.quietT = 0;
    this.lineMood = null; this.talkFace(dur > 0 ? dur : Math.min(this.speakT - 0.6, 0.9 + text.length * 0.05));
  }
  // the bubble's time running out, for a body nothing else runs (a player's, a host's character on a joining player's game)
  tickBubble(dt) {
    if (this.speakT > 0) { this.speakT -= dt; if (this.speakT <= 0) this.bubble.visible = false; }
    this.bubbleRest(dt);
    if (globalThis.RS_ATKSCENE && this.bubble && this.bubble.visible) { this.bubble.visible = false; this.inkHid = true; }      // (an attack's scene is on: no bubbles over it; main.js brings it back after)
  }

  // A BUBBLE NOBODY'S SPEAKING IN lets go of its picture (the canvas and its copy on the chip, ~2.4MB each): a full pub of
  // punters, the squad and a room of 12 each kept one from their first line on, ~120MB at the Cup Final. Made again the
  // next time they speak (2.31.225)
  bubbleRest(dt) {
    if (this.bubble.visible && !this.bubbleCanvas.width && this.bubbleText != null) this.drawBubble(this.bubbleText);      // (shown again by something that didn't draw it: drawn again)
    if (!this.bubbleUp || this.speakT > 0 || this.bubble.visible) { this.bubbleIdle = 0; return; }
    if ((this.bubbleIdle = (this.bubbleIdle || 0) + dt) < 2.5) return;      // (a couple of seconds after it's gone: drawing it again is only the next line's own drawing)
    this.bubbleUp = false; this.bubbleTex.dispose(); this.bubbleCanvas.width = this.bubbleCanvas.height = 0;
  }
  drawBubble(text) {
    const cv = this.bubbleCanvas, again = !cv.width, K = this.bubbleK || 1;
    if (again) { cv.width = BUB_W * K; cv.height = BUB_H * K; }
    const g = cv.getContext('2d'), w = BUB_W, B = BOX, chat = this.bubbleStyle === 'chat'; g.setTransform(K, 0, 0, K, 0, 0);
    this.bubbleUp = true; this.bubbleIdle = 0; this.bubbleText = text;
    g.clearRect(0, 0, w, BUB_H);
    // (a player's typed chat: dark, so you can tell it from the squad's white ones; its name's on their tag)
    const fill = chat ? '#0c0c10' : '#ffffff', edge = chat ? '#ffffff' : this.color;
    g.fillStyle = 'rgba(0,0,0,0.25)'; roundRect(g, B.x + 10, B.y + 10, B.w, B.h, 60); g.fill();
    g.fillStyle = fill; roundRect(g, B.x, B.y, B.w, B.h, 60); g.fill();
    g.lineWidth = 10; g.strokeStyle = edge; roundRect(g, B.x, B.y, B.w, B.h, 60); g.stroke();
    tailColours(this.bubble, edge, fill);      // (the tail's its own two wedges: bubblesight.js)
    // (the words: bubbledom.js layoutBubble, the same as the page's own bubbles on a screen. The name's a bold tab in
    // their colour along the top (2.31.267: a small coloured name was hard to read); a room's chat has none, it's on their tag)
    const L = layoutBubble(text, chat, chat ? null : String(this.name || '').toUpperCase());
    if (L.name) { g.font = `900 ${NAME.size}px ${BUBBLE_FONT}`; const dot = this.nameDot ? 56 : 0, nw = g.measureText(L.name).width + NAME.pad * 2 + dot;
      g.fillStyle = this.color; roundRect(g, B.x + NAME.x, B.y + NAME.y, nw, NAME.h, NAME.h / 2); g.fill();
      if (dot) { g.beginPath(); g.arc(B.x + NAME.x + NAME.pad + 20, B.y + NAME.y + NAME.h / 2, 20, 0, Math.PI * 2); g.fillStyle = this.nameDot; g.fill(); g.lineWidth = 5; g.strokeStyle = '#111'; g.stroke(); }      // (a player in a team mode: their own colour, pcolors.js)
      g.fillStyle = nameInk(this.color); g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText(L.name, B.x + NAME.x + NAME.pad + dot, B.y + NAME.y + NAME.h / 2 + 2); }
    const lines = (a, font, color) => { g.font = font; g.fillStyle = color; g.textAlign = 'center'; g.textBaseline = 'middle'; const lh = a.size * a.lineGap, top = B.y + a.y + (a.h - a.lines.length * lh) / 2;
      a.lines.forEach((l, i) => g.fillText(l, B.x + a.x + a.w / 2, top + lh * (i + 0.5))); };
    lines(L.say, `900 ${L.say.size}px ${BUBBLE_FONT}`, chat ? '#fff' : '#111');
    if (L.dir) lines(L.dir, `italic 700 ${L.dir.size}px Arial, sans-serif`, '#3a3a3a');      // (what the narrator says they did, in italics)
    this.bubbleTex.needsUpdate = true;
  }

  // ---------------- getting hit ----------------
  partAt(pos, r) { return this.rag.nearestPart(pos, r); }

  hitBy(part, point, impulse, isVeg = false) {
    if (this.attackImmune) return 'whiff';
    const mag = impulse.length();
    if (this.rag.mode === 'ragdoll') { this.rag.hit(part, point, impulse); return 'wobble'; }
    const ko = KO_IMPULSE * this.koMul;
    if (mag >= ko || part.name === 'head' && mag >= ko * 0.6) { this.floored(isVeg ? 'vegHit' : 'hit', { part: part.name, at: point, x: impulse.x, z: impulse.z, k: thrown(mag / ko) }); return 'ko'; }
    this.flinch(impulse, part.name === 'head' ? 1 : 0.6);
    if (!this.down && this.speakT <= 0.5 && Math.random() < 0.5) this.say(isVeg && this.banks.vegHit ? 'vegHit' : 'hit');
    return 'wobble';
  }

  slap(part, point, handVel) {
    if (this.slapCool > 0) return null;
    if (this.attackImmune) { this.slapCool = 0.35; return 'whiff'; }
    this.slapCool = 0.35;
    const speed = handVel.length();
    _v2.copy(handVel).multiplyScalar(2.2); _v2.y += speed * 0.4;
    if (this.state === 'clinging') { this.rag.hit(part, point, _v2); this.letGo(true); return 'ko'; }
    if (this.rag.mode === 'ragdoll') { this.rag.hit(part, point, _v2); return 'slap'; }
    if (speed > 3.2 * this.koMul && !this.down) { this.floored('slap', { part: part.name, at: point, x: handVel.x, z: handVel.z, k: hardness(speed, 3.1 * this.koMul, 7.5 * this.koMul) }); return 'ko'; }
    this.flinch(_v2, part.name === 'head' ? 1 : 0.7);
    if (!this.down && speed > 1.5 && this.speakT <= 0.5) this.say(this.banks.slap ? 'slap' : 'hit', 4);
    return 'slap';
  }

  // knocked out BY something: how they go down is by where it hit them, which way it pushed and how hard (js/falls.js, one place for every game)
  floored(line, hit) { this.knockOut(line); return fell(this.rag, hit); }
  knockOut(line = 'hit') {
    if (!this.banks[line] && !(this.cfg.globalBanks && BANKS[line])) line = 'hit';
    this.hits++;
    this.dropHeld();
    this.cancelAction && this.cancelAction();
    this.state = 'ko'; this.stateT = 0;
    this.rag.setMode('ragdoll', 0);
    this.rag.moveVel.set(0, 0, 0);
    this.pendingLine = line;
    this.bubble.visible = false; this.speakT = 0; if (this.voicePending) { this.voicePending = false; cancelLine('npc_' + this.id); }      // (a line still getting ready isn't said now)
    setFace(this.rag, { surprise: 0.7 }, 0.9);      // (the shock of it, a moment)
    sfx('ko', this.headPos(_v), 1);
    this.onEvent && this.onEvent('ko', this);
  }

  grabbed() {
    this.grabbedBy++;
    if (this.state !== 'grabbed') {
      if (this.state === 'clinging') this.letGo(false);
      this.dropHeld();
      this.cancelAction && this.cancelAction();
      this.state = 'grabbed'; this.stateT = 0;
      this.rag.setMode('ragdoll', 0.25);
      this.rag.moveVel.set(0, 0, 0);
      this.say('grabbed', 5);
    }
  }
  released() {
    this.grabbedBy = Math.max(0, this.grabbedBy - 1);
    if (this.grabbedBy > 0 || this.state !== 'grabbed') return;
    const sp = this.rag.speed();
    this.state = 'ko'; this.stateT = sp > 3 ? 0 : 1.2;
    this.rag.setMode('ragdoll', 0);
    this.pendingLine = 'hit';
    if (sp > 5) this.say(this.banks.launched ? 'launched' : 'WORTH IIIIIIT!', 6);
    this.hits++;
    this.onEvent && this.onEvent('flung', this);
  }

  dropHeld() { if (this.heldItem) this.heldItem.visible = false; }

  // A light hit: an animated recoil away from the hit (no ragdoll)
  // (extra: an optional (pose, f) => {} run after the lean each frame of it, f = { x, z, amount, t }: Search & Destroy's
  // hit reactions, where on the body the shot landed: snd.js hitReact)
  flinch(dir, amount = 0.7, extra = null) {
    _v.copy(dir); _v.y = 0;
    if (_v.lengthSq() < 1e-6) _v.set(0, 0, -1);
    const wx = _v.normalize().x, wz = _v.z;      // (the world's way, for the step back)
    _v.applyAxisAngle(_v2.set(0, 1, 0), -this.rag.yaw);     // into their own frame
    this.flinchDir = { x: _v.x, z: _v.z, wx, wz, amount, t: 0, extra };
    if (!(this.speakT > 0) && !this.voicePending) setFace(this.rag, { surprise: 0.35 + 0.25 * Math.min(1, amount), angry: 0.2 }, 0.6);      // (a wince)
  }
  applyFlinch(dt) {
    const f = this.flinchDir;
    if (!f) return;
    f.t += dt;
    // (slow in, slow out: smoothstep up over 0.12s, smoothstep back over 0.45s)
    const e = (x) => x * x * (3 - 2 * x), k = f.t < 0.12 ? e(f.t / 0.12) : e(Math.max(0, 1 - (f.t - 0.12) / 0.45));
    if (k <= 0 && f.t > 0.2) { this.flinchDir = null; return; }
    const a = 0.35 * f.amount * k;
    // lean away from the hit: rotate about the axis perpendicular to it
    _q.setFromAxisAngle(_v.set(f.z, 0, -f.x).normalize(), a);
    this.rag.pose.chest.premultiply(_q);
    this.rag.pose.head.premultiply(_q).premultiply(_q);
    this.rag.root.x += f.wx * 0.25 * dt * k * 6; this.rag.root.z += f.wz * 0.25 * dt * k * 6;   // step back a touch (along the shot, in the world)
    if (f.extra) try { f.extra(this.rag.pose, f); } catch (e) { f.extra = null; }
  }

  // ---------------- poses (target directions in their own frame, +Z = forward) ----------------
  // Standing about: breathing, the weight slowly shifting from one leg to the other (hip drops, the other knee
  // softens), arms hanging and swaying with it, and every so often a little fidget of their own.
  setIdlePose(t) {
    const r = this.rag, ph = this.idPhase ?? (this.idPhase = ((this.id || 'x').charCodeAt(0) * 0.37) % 6.28);
    // (owner, 2.31.246: "remove the weird idle bobbing": standing still they no longer rise and fall, sway, shift their
    // weight, swing their arms or fidget. Arms hang, the feet stay planted, and the only life left is a chest breath too
    // small to move the head or the body)
    const hv = this.gait ? this.gait.heavy : 0, out = 0.12 + 0.42 * hv, rate = 1.35 + (ph % 1) * 0.4, breathe = Math.sin(t * rate + ph) * 0.0002;
    // (a body with its arms' rest stored with its model (rig.js restPose: Tommy in layers): hung there, nothing added)
    if (r.rest) for (const p of ['uArmL', 'lArmL', 'uArmR', 'lArmR']) r.pose[p].copy(r.rest.q[p]);
    else { r.aim('uArmL', out, -1, 0.04); r.aim('lArmL', out * 0.6, -1, 0.26);
      r.aim('uArmR', -out, -1, 0.04); r.aim('lArmR', -out * 0.6, -1, 0.26); }
    r.pose.chest.setFromAxisAngle(_v.set(1, 0, 0), breathe);
    // the legs and hips (gait.js): feet planted where they stand, the hip dropping on the relaxed side and the weight over
    // the other foot; still moving (slowing to a stop, being shoved, turning round) they step, and the arms and trunk ease
    // out of the walk
    const g = this.gait || (this.gait = new Gait(this)); g.shift = 0; g.update(null, false);
    if (this.drunk) { const sw = Math.sin(t * 1.3 + ph) * 0.09 * this.drunk, sw2 = Math.sin(t * 0.83 + ph) * 0.07 * this.drunk;   // swaying where they stand
      r.pose.chest.premultiply(_q.setFromAxisAngle(_v.set(0, 0, 1), sw)).premultiply(_q.setFromAxisAngle(_v.set(1, 0, 0), sw2 + 0.06 * this.drunk)); r.pose.pelvis.premultiply(_q.setFromAxisAngle(_v.set(0, 0, 1), -sw * 0.5)); }
    if (this.state === 'idle' && !(this.speakT > 0)) {}      // (no fidgets any more, 2.31.246) (someone playing a move from punteranims.js has their own)
  }
  // Little things people do while they wait: look round the room, scratch their head, check the time, stretch,
  // rub their hands, put their hands on their hips, fold their arms. One at a time, eased in and out.
  fidget(t) {
    const r = this.rag;
    if (this.fidgetT == null) { this.fidgetT = 3 + Math.random() * 6; this.fidgetK = null; }
    if (!this.fidgetK) { if (t > (this.fidgetAt ?? (this.fidgetAt = t + this.fidgetT))) { this.fidgetK = ['look', 'scratch', 'watch', 'stretch', 'rub', 'hips', 'fold', 'look', 'nod'][Math.floor(Math.random() * 9)]; this.fidgetS = t; this.fidgetD = 1.8 + Math.random() * 2.2; this.fidgetSide = Math.random() < 0.5 ? -1 : 1; } return; }
    const u = (t - this.fidgetS) / this.fidgetD;
    if (u >= 1) { this.fidgetK = null; this.fidgetAt = t + 4 + Math.random() * 8; this.headExtra = null; return; }
    const e = Math.min(1, u / 0.18, (1 - u) / 0.18), s = this.fidgetSide;
    const mixAim = (n, x, y, z) => { const p = r.target ? null : null; r.aim(n, x, y, z); };
    switch (this.fidgetK) {
      case 'look': this.headExtra = { yaw: s * 0.9 * e * Math.sin(Math.min(1, u * 1.4) * Math.PI), pitch: -0.05 * e }; break;
      case 'nod': this.headExtra = { yaw: 0, pitch: Math.sin(u * 18) * 0.12 * e }; break;
      case 'scratch': if (e > 0.3) { mixAim('uArmR', -0.55, 0.55, 0.3); mixAim('lArmR', 0.6, 0.5 + Math.sin(t * 22) * 0.12, -0.3); this.headExtra = { yaw: 0.1, pitch: 0.12 }; } break;
      case 'watch': if (e > 0.3) { mixAim('uArmL', 0.25, -0.75, 0.55); mixAim('lArmL', -0.75, 0.35, 0.5); this.headExtra = { yaw: 0.35, pitch: 0.42 }; } break;
      case 'stretch': if (e > 0.3) { mixAim('uArmL', 0.35, 1, -0.1); mixAim('lArmL', -0.1, 1, 0); mixAim('uArmR', -0.35, 1, -0.1); mixAim('lArmR', 0.1, 1, 0); r.pose.chest.premultiply(_q.setFromAxisAngle(_v.set(1, 0, 0), -0.18 * e)); this.headExtra = { yaw: 0, pitch: -0.3 * e }; } break;
      case 'rub': if (e > 0.3) { const k = Math.sin(t * 16) * 0.08; mixAim('uArmL', 0.15, -0.75, 0.55); mixAim('lArmL', -0.9, 0.05 + k, 0.45); mixAim('uArmR', -0.15, -0.75, 0.55); mixAim('lArmR', 0.9, 0.05 - k, 0.45); } break;
      case 'hips': if (e > 0.3) { mixAim('uArmL', 0.8, -0.6, -0.1); mixAim('lArmL', -0.7, -0.6, 0.1); mixAim('uArmR', -0.8, -0.6, -0.1); mixAim('lArmR', 0.7, -0.6, 0.1); } break;
      case 'fold': if (e > 0.3) { mixAim('uArmL', 0.2, -1, 0.35); mixAim('lArmL', -1, 0.15, 0.3); mixAim('uArmR', -0.2, -1, 0.35); mixAim('lArmR', 1, 0.2, 0.3); } break;
    }
  }
  // stepping round on the spot when they turn a long way (not sliding round on their heels): the feet stay planted and
  // step round on their own as the body turns (gait.js)
  turnSteps(dt, dyaw) {}
  // each character can override this for their own idle (flexing, filming, holding a pint...)
  personalityPose(t) {}
  // talking with their hands, on top of the idle's breathing and weight shift (setIdlePose runs first): the elbows stay
  // in by the sides and the hands work in front of the belly, one hand leading at a time (it swaps every few seconds,
  // the other hanging easy or chipping in), palms opening out on the big words; the shoulders rise and fall with each
  // breath, a nod or a head tilt now and then. (It used to hold both arms out from the shoulders: an A-pose with hands)
  talkPose(t) {
    const r = this.rag, ph = this.idPhase || 0, hv = this.gait ? this.gait.heavy : 0;
    const g = Math.sin(t * 5), g2 = Math.sin(t * 3.7 + 1), beat = Math.max(0, Math.sin(t * 2.3)), br = Math.sin(t * 1.5 + ph) * 0.03;
    const lead = 0.5 + 0.5 * Math.sin(t * 1.15 + ph), wR = 0.25 + 0.75 * lead, wL = 0.15 + 0.6 * (1 - lead);      // (how much each hand's in it)
    const tuck = 0.1 + 0.32 * hv, M = (a, c, w) => a + (c - a) * w;
    const arm = (sd, w, gb, gg) => {      // sd: +1 left, -1 right
      const U = sd > 0 ? 'uArmL' : 'uArmR', Lo = sd > 0 ? 'lArmL' : 'lArmR';
      // (a body with its arms' rest stored: the hands work low, in front of the belly from arms that stay by his sides,
      // never raised to the chest: Tommy in layers)
      if (r.rest) { const d = r.rest.dir[U]; r.aim(U, d.x + sd * 0.02 * w, d.y, d.z + M(0, 0.22, w)); r.aim(Lo, sd * M(0.05, 0.02 + gb * 0.25, w), M(-0.9, -0.5 + gg * 0.12, w), M(0.35, 0.8, w)); return; }
      r.aim(U, sd * (tuck + 0.04 * w + gg * 0.04 * w), M(-1, -0.82, w) + br, M(0.1, 0.42, w));
      r.aim(Lo, sd * M(0.06, 0.02 + gb * 0.4, w), M(-0.8, 0.02 + gg * 0.22, w), M(0.5, 1, w));
    };
    arm(1, wL, beat * 0.7, g2); arm(-1, wR, beat, g);
    r.pose.chest.premultiply(_q.setFromAxisAngle(_v.set(0, 1, 0), g2 * 0.05 + (lead - 0.5) * 0.12)).premultiply(_q.setFromAxisAngle(_v.set(1, 0, 0), beat * 0.04));
    this.headExtra = { yaw: Math.sin(t * 1.3) * 0.12 - (lead - 0.5) * 0.1, pitch: Math.sin(t * 6.1) * 0.05 + beat * 0.05 };
  }
  // Walking, jogging or sprinting, whatever speed they're really going (gait.js): planted feet that never slide, the
  // swing leg on real hip and knee curves (a high knee and a kicked-up heel at a sprint), the hips bobbing, dropping and
  // twisting, the chest turning against them and leaning with speed, the arms pumping opposite to the legs with the
  // elbows bending to ~90 degrees at a sprint, leaning into speed-ups and corners, the head steady. `speed` is only a
  // hint: the stride is matched to how fast the feet really move over the floor.
  walkPose(dt, speed = 0.9, blend = 1) {
    const g = this.gait || (this.gait = new Gait(this)); g.hint = speed; g.update(dt, true, blend);
  }
  flailPose(t) {
    const r = this.rag;
    // (the arms go round out to their own side and in front, where a shoulder goes: never across the back or through the chest)
    r.aim('uArmL', 0.6 + 0.5 * Math.cos(t * 9), Math.sin(t * 9), 0.6); r.aim('lArmL', 0.35 + 0.55 * Math.cos(t * 9 + 0.5), Math.sin(t * 9 + 0.5), 1);
    r.aim('uArmR', -0.6 - 0.5 * Math.cos(t * 8), Math.sin(t * 8), 0.6); r.aim('lArmR', -0.35 - 0.55 * Math.cos(t * 8 + 0.5), Math.sin(t * 8 + 0.5), 1);
    // (the legs pedalling: up in front further than they go behind, as hips do, and the shin always somewhere behind the thigh)
    const s = Math.sin(t * 12), b = 0.55 + 0.45 * Math.sin(t * 12 + 1), c = 0.55 - 0.45 * Math.sin(t * 12 + 1), f = s * (s > 0 ? 0.9 : 0.5), g = -s * (s < 0 ? 0.9 : 0.5);
    r.aim('uLegL', 0.1, -1, f); r.aim('uLegR', -0.1, -1, g); r.aim('lLegL', 0.06, -1, f - b); r.aim('lLegR', -0.06, -1, g - c);
  }
  // winding up: weight back on the rear leg, the chest turned away, the throwing arm cocked back, the other arm out front aiming
  windupPose() {
    const r = this.rag, k = Math.min(1, this.stateT / 0.35);
    r.aim('uArmR', -0.3, 0.7, -0.7 * k); r.aim('lArmR', -0.1, 0.75, -0.85 * k);
    r.aim('uArmL', 0.25, 0.05, 1); r.aim('lArmL', 0.1, 0.1, 1);
    r.aim('uLegL', 0.05, -1, 0.3 * k); r.aim('lLegL', 0, -1, 0.25 * k); r.aim('uLegR', -0.03, -1, -0.15 * k); r.aim('lLegR', 0, -1, -0.32 * k);
    r.pose.chest.setFromAxisAngle(_v.set(0, 1, 0), 0.45 * k).premultiply(_q.setFromAxisAngle(_v.set(1, 0, 0), -0.18 * k));
    r.pose.pelvis.setFromAxisAngle(_v.set(0, 1, 0), 0.2 * k); r.bob = -0.03 * k;
  }
  // the throw: stepping into it, hips and chest whipping round, the arm coming through and following through low
  throwPose() {
    const r = this.rag, k = Math.min(1, this.stateT / 0.18);
    r.aim('uArmR', -0.15 + 0.3 * k, 0.1 - 0.5 * k, 1); r.aim('lArmR', -0.1 + 0.35 * k, -0.2 - 0.5 * k, 1);
    r.aim('uArmL', 0.4, -0.8, -0.2); r.aim('lArmL', 0.2, -0.6, 0.3);
    r.aim('uLegL', 0.05, -1, 0.45); r.aim('lLegL', 0, -1, 0.3); r.aim('uLegR', -0.03, -1, -0.35); r.aim('lLegR', 0, -1, -0.55);
    r.pose.chest.setFromAxisAngle(_v.set(0, 1, 0), -0.4 * k).premultiply(_q.setFromAxisAngle(_v.set(1, 0, 0), 0.32 * k));
    r.pose.pelvis.setFromAxisAngle(_v.set(0, 1, 0), -0.22 * k); r.bob = -0.04;
  }

  // ---------------- behaviour ----------------
  // ctx: { head, fwd, mouth, player }
  update(dt, ctx) {
    const r = this.rag;
    this.t += dt; this.stateT += dt;
    if (this.benched) { this.rag.setMode('anim', 0); this.rag.root.set(0, -50, -60); this.rag.animate(dt); this.rag.sync(); return; }    // (a player is being him in multiplayer)
    if (this.netDriven) { this.netUpdate(dt); return; }
    if (this.slapCool > 0) this.slapCool -= dt;
    if (this.speakT > 0) { this.speakT -= dt; if (this.speakT <= 0) { this.bubble.visible = false; this.onSpeechEnd && this.onSpeechEnd(); } }
    this.bubbleRest(dt);
    if (globalThis.RS_ATKSCENE && this.bubble && this.bubble.visible) { this.bubble.visible = false; this.inkHid = true; }      // (an attack's scene is on: no bubbles over it; main.js brings it back after)
    else this.quietT += dt;

    const pos = this.pos, playerHead = ctx.head; Gait.eye = playerHead;
    _v.set(playerHead.x - pos.x, 0, playerHead.z - pos.z);
    const toPlayerYaw = Math.atan2(_v.x, _v.z);
    this.distToPlayer = _v.length();
    r.moveVel.set(0, 0, 0);
    // gliding the last bit back into their seat / spot (backTo): smooth, never a jump
    if (this.glide) { const g = this.glide; if (this.down || this.state !== 'idle') this.glide = null; else { g.t += dt; const k = Math.min(1, g.t / g.dur), e = k * k * (3 - 2 * k);
      r.root.x = g.x0 + (g.x - g.x0) * e; r.root.z = g.z0 + (g.z - g.z0) * e; r.yaw = g.y0 + wrapAngle(g.yaw - g.y0) * e; if (k >= 1) this.glide = null; } }

    switch (this.state) {
      case 'enter':
        this.setIdlePose(this.t); this.personalityPose(this.t);
        this.turnTo(this.faceYaw ?? toPlayerYaw, dt, 2);
        if (this.stateT > 1.0 + (this.cfg.enterDelay || 0)) { this.say('greet'); this.state = 'idle'; this.stateT = 0; }
        break;
      case 'idle':
        if (this.headExtra && !this.fidgetK && !(this.speakT > 0)) this.headExtra = null;
        this.setIdlePose(this.t);
        this.personalityPose(this.t);
        if (this.speakT > 0 && !this.cfg.noTalkPose && !this.busyHands) this.talkPose(this.t);
        { const want = this.faceYaw ?? toPlayerYaw, dy = wrapAngle(want - r.yaw); if (Math.abs(dy) > 0.35 && !this.seated && !this.activity) this.turnSteps(dt, dy); this.turnTo(want, dt, 3); }
        if (!this.active) break;
        this.nextMove -= dt;
        this.idleTick && this.idleTick(dt, ctx);
        if (this.state !== 'idle') break;
        this.closeT = this.distToPlayer < 0.8 ? (this.closeT || 0) + dt : 0;
        if ((this.nextMove <= 0 || this.closeT > 3) && !this.stayPut) { this.closeT = 0; this.pickSpot(playerHead, ctx.fwd); }
        if (this.quietT > (this.cfg.chatterEvery || 16) && this.speakT <= 0) this.say('chatter', 1);
        break;
      case 'walk': {
        if (this.pathLater && this.walkGoal && this.room.nav && !this.room.nav.busy) { const g = this.walkGoal; this.pathLater = false;
          this.path = this.room.nav.path(pos.x, pos.z, g.x, g.z); if (this.path && this.path.length) { this.moveTarget = this.path.shift(); this.walkLimit = this.stateT + 8 + Math.hypot(g.x - pos.x, g.z - pos.z) * 1.6; } }
        _v2.set(this.moveTarget.x - pos.x, 0, this.moveTarget.y - pos.z);
        const d = _v2.length();
        if (d < 0.15 && this.path && this.path.length) { this.moveTarget = this.path.shift(); break; }   // next waypoint
        if (d < 0.15 || this.stateT > (this.walkLimit || 8)) { this.state = this.afterWalk || 'idle'; this.afterWalk = null; this.stateT = 0; this.nextMove = 8 + Math.random() * 8; break; }
        // not getting anywhere (caught on a corner, a shelf, someone else)? find a new way round, and if that fails too, stop
        this.walkT = (this.walkT || 0) + dt;                                              // (keeps counting even when someone keeps re-aiming the walk)
        if (!this.walkProbe) this.walkProbe = { t: this.walkT, x: pos.x, z: pos.z, tries: 0 };
        if (this.walkT - this.walkProbe.t > 1.2) {
          const moved = Math.hypot(pos.x - this.walkProbe.x, pos.z - this.walkProbe.z);
          if (moved < 0.12) {
            if (this.walkGoal && this.walkProbe.tries < 2) { const g = this.walkGoal, tries = this.walkProbe.tries + 1, after = this.afterWalk, sp0 = this.walkSpeed;
              const a = Math.random() * 6.28; pos.x += Math.cos(a) * 0.04; pos.z += Math.sin(a) * 0.04;          // a little wiggle free
              this.goTo(g.x, g.z, sp0, after); this.walkProbe = { t: this.walkT, x: pos.x, z: pos.z, tries }; break; }
            this.state = this.afterWalk || 'idle'; this.afterWalk = null; this.stateT = 0; this.nextMove = 2 + Math.random() * 3; this.walkProbe = null; this.walkT = 0; this.stallT = 3; break;
          }
          this.walkProbe = { t: this.walkT, x: pos.x, z: pos.z, tries: 0 };
        }
        _v2.normalize(); this.steer(_v2, pos);                                           // edge round anyone in the way
        if (this.drunk) { const w = Math.sin(this.t * 1.7) * 0.45 * this.drunk; const c2 = Math.cos(w), s2 = Math.sin(w), x = _v2.x; _v2.x = x * c2 + _v2.z * s2; _v2.z = -x * s2 + _v2.z * c2; }   // a stagger
        this.turnTo(Math.atan2(_v2.x, _v2.z), dt, 6);
        const sp = (this.walkSpeed || 0.9) * 1.15;   // a touch brisker than a stroll
        r.moveVel.copy(_v2).multiplyScalar(Math.min(sp, d * 2.5));
        this.walkPose(dt, r.moveVel.length());
        break;
      }
      case 'windup':
        this.setIdlePose(this.t);
        this.turnTo(toPlayerYaw, dt, 6);
        this.windupPose();
        // (in the hand, the fingers round it as it's held: js/grips.js. It's placed with the hand, after the body)
        if (this.heldItem && foodHolds(r.modelKey) && !(this.heldIt && this.heldIt.waiting)) { this.heldItem.visible = true; holdItem(r, 'lArmR', this.heldItem, this.heldItemType); }      // (how they hold it, off their file: working out a broccoli was a second's stop the first time each of them threw one)
        if (this.stateT >= (this.throwSpec?.windup ?? 0.9)) this.release(ctx);
        break;
      case 'throw':
        this.setIdlePose(this.t);
        this.turnTo(toPlayerYaw, dt, 6);
        this.throwPose();
        if (this.stateT > 0.6) { this.state = 'idle'; this.stateT = 0; this.onEvent && this.onEvent('thrown', this); }
        break;
      case 'act':                    // character-specific move (see squad.js)
        this.actUpdate && this.actUpdate(dt, ctx);
        break;
      case 'clinging':               // hanging off Ronnie (Dylan)
        r.setMode('ragdoll', 0.25);
        this.flailPose(this.t);
        this.clingUpdate && this.clingUpdate(dt, ctx);
        break;
      case 'ko':                     // a proper limp ragdoll
        if (this.stateT > (this.cfg.koTime || 2.2)) { this.state = 'recover'; this.stateT = 0; this.setIdlePose(this.t); r.pose.head.identity(); r.getUp(0.9); }
        break;
      case 'recover':                // blend from where they landed back to standing
        this.setIdlePose(this.t);
        if (r.mode === 'anim') {
          this.state = 'idle'; this.stateT = 0; this.upAt = this.t;
          if (this.pendingLine) { this.say(this.pendingLine, 4); this.pendingLine = null; }
          this.onEvent && this.onEvent('up', this);
        }
        break;
      case 'grabbed':
        this.flailPose(this.t);
        break;
    }

    this.afterPose && this.afterPose(dt);      // (sitting down / getting up out of a seat, eased over whatever they're doing)
    // head turns smoothly to look at the player (within reason)
    if (!this.down) {
      const rel = this.lookOverride != null ? this.lookOverride : THREE.MathUtils.clamp(wrapAngle(toPlayerYaw - r.yaw), -0.8, 0.8);
      const hx = this.headExtra || { yaw: 0, pitch: 0 };
      // (alive: up or down to your eyes when you're near (fading out by ~12m), and a slow wander of the gaze on top)
      const near = THREE.MathUtils.clamp(1 - (this.distToPlayer - 5) / 7, 0, 1), ph = this.idPhase || 0;
      const eyeP = this.lookOverride != null || !near ? 0 : THREE.MathUtils.clamp(Math.atan2(this.headPos(_v2).y - playerHead.y, Math.max(0.6, this.distToPlayer)), -0.35, 0.4) * near;
      const wanY = 0, wanP = 0;      // (the slow wander of the gaze is gone, 2.31.246: standing still, the head stays still)
      this.headYaw = (this.headYaw || 0) + (rel + hx.yaw + wanY - (this.headYaw || 0)) * Math.min(1, dt * 5);
      this.headPitch = (this.headPitch || 0) + ((hx.pitch || 0) + eyeP + wanP - (this.headPitch || 0)) * Math.min(1, dt * 6);
      r.pose.head.setFromAxisAngle(_v.set(0, 1, 0), this.headYaw).multiply(_q.setFromAxisAngle(_v.set(1, 0, 0), this.headPitch));
      this.headRoll = (this.headRoll || 0) + ((hx.roll || 0) - (this.headRoll || 0)) * Math.min(1, dt * 6);
      if (Math.abs(this.headRoll) > 1e-3) r.pose.head.multiply(_q.setFromAxisAngle(_v.set(0, 0, 1), this.headRoll));      // (a head tilt: singing, laughing, an argument)
      if (this.state !== 'idle' && this.state !== 'walk') this.headExtra = null;
      this.applyFlinch(dt);
    }
    // animated characters walk by moving their feet (root); ragdolls are left to physics
    if (r.mode !== 'ragdoll') {
      this.faceTheWay(dt);
      if (r.anim2) (this.loco || (this.loco = new Loco())).step(this, dt);      // (speed and turning at a person's rate: js/tommyanim.js)
      else { r.root.x += r.moveVel.x * dt; r.root.z += r.moveVel.z * dt; }
      if (this._lastRoot) { this._lastRoot.x = r.root.x - r.moveVel.x * dt; this._lastRoot.z = r.root.z - r.moveVel.z * dt; }
      this._yawLast = r.yaw; this._lastMv = { x: r.moveVel.x, z: r.moveVel.z };
      r.animate(dt);
    } else if (r.states) { r.states.tick(dt); r.frameNo = (r.frameNo || 0) + 1; }      // (Tommy in layers: his states know he's down)
    r.sync();
    this.afterUpdate && this.afterUpdate(dt, ctx);

    this.fx.position.set(pos.x, 0, pos.z);
    const head = this.headPos(_v);
    { const top = this.headTop(_vTop); top.y = Math.max(top.y, 0.3); this.bubble.userData.head.copy(top); this.bubble.position.copy(top); }
    this.updateStars(this.state === 'ko' || (this.state === 'recover' && this.stateT < 0.6), head);
    if (this.heldItem && this.heldItem.visible && !holding(r, 'lArmR')) r.grip('lArmR', this.heldItem.position);
  }

  // WALKING THE WAY THEY FACE. Whatever set where they're going (a path, a chase, avoiding someone) and whatever turned
  // them (often towards you as they came), a body walking along turns into its path, as people do, and its path never
  // runs more than ~20 degrees off the way it faces: no crabbing along at 45 degrees with the legs going one way and the
  // body another. A turn sharper than that slows them while they come round. Walking backwards on purpose (a step back,
  // the path behind them) is left alone, and so is a slow shuffle (a sidestep, edging round someone)
  faceTheWay(dt) {
    const r = this.rag, mv = r.moveVel, sp = Math.hypot(mv.x, mv.z);
    // (where they really went, smoothed over ~0.3s: walking into a table or a wall, or along it, they're pushed round it,
    // and slid along sideways while still facing into it. Going that way, they face that way)
    const lp = this._lastRoot || (this._lastRoot = { x: r.root.x, z: r.root.z }), av = this._actV || (this._actV = { x: 0, z: 0 });
    if (dt > 0) { const jx = (r.root.x - lp.x) / dt, jz = (r.root.z - lp.z) / dt, ok = Math.hypot(jx, jz) < 8, k = ok ? 1 - Math.exp(-dt / 0.3) : 1;
      av.x += ((ok ? jx : 0) - av.x) * k; av.z += ((ok ? jz : 0) - av.z) * k;
      const af = this._actF || (this._actF = { x: 0, z: 0 }), kf = ok ? 1 - Math.exp(-dt / 0.08) : 1; af.x += ((ok ? jx : 0) - af.x) * kf; af.z += ((ok ? jz : 0) - af.z) * kf;
      // (held up: last frame's step came out well short of what was asked, or off to one side of it; for how long)
      const im = this._lastMv, il = im ? Math.hypot(im.x, im.z) : 0, held = ok && il > 0.4 && (Math.hypot(jx, jz) < 0.7 * il || (jx * im.x + jz * im.z) / (il * Math.max(1e-3, Math.hypot(jx, jz))) < 0.85);
      this._blocked = held ? (this._blocked || 0) + dt : Math.max(0, (this._blocked || 0) - dt * 0.5); }
    // (a body on the move turns no faster than its feet can step round with it: ~200 degrees a second. Swung round faster
    // (a quick turn towards you, a new path behind them), the foot on the floor was left out to the side, the leg splayed
    // and its knee twisted. Stood still they can snap round (their feet are put under them: gait.js))
    { const yl = this._yawLast, as0 = Math.hypot(av.x, av.z);
      if (yl != null && !this.down && (sp > 0.45 || as0 > 0.45)) { const d = wrapAngle(r.yaw - yl), cap = 3.5 * dt; if (Math.abs(d) > cap) r.yaw = yl + Math.sign(d) * cap; } }
    if (sp < 0.45 || this.down || this.seated) return;
    let want = Math.atan2(mv.x, mv.z); const as = Math.hypot(av.x, av.z);
    const bl = this._blocked || 0, af = this._actF; if (bl > 0.1 && af && Math.hypot(af.x, af.z) > 0.3) { const aw = Math.atan2(af.x, af.z), off = wrapAngle(aw - want); if (Math.abs(off) > 0.3 && Math.abs(off) < 2.4) want = aw; }      // (held up and pushed off their line for a while, a wall or a table in the way: the way they're really going)
    let err = wrapAngle(want - r.yaw); if (r.anim2 && this.loco && Math.abs(err) > 2.4 && Math.abs(this.loco.yawV) > 0.3 && Math.sign(err) !== Math.sign(this.loco.yawV)) err += Math.sign(this.loco.yawV) * 2 * Math.PI;      // (Tommy turning round: the way he's already turning: tommyanim.js)
    if (globalThis.RS_FTWDBG) this._ftw = { want, err, sp, yaw: r.yaw }; if (Math.abs(wrapAngle(err)) > 2.6 && !(r.anim2 && sp > 1.2)) return;      // (backwards: ~150 degrees or more) (Tommy at a run turns round instead: tommyanim.js)
    const k = THREE.MathUtils.smoothstep(sp, 0.45, 0.9), rate = 3 + 4 * k;      // (up to ~400 degrees a second: a quick turn of the body, as you'd turn walking)
    if (r.anim2) this.yawWant = r.yaw + err;
    else r.yaw += THREE.MathUtils.clamp(err, -rate * dt, rate * dt);
    if (!r.anim2) { const yl = this._yawLast; if (yl != null) { const d = wrapAngle(r.yaw - yl), cap = 3.5 * dt; if (Math.abs(d) > cap) r.yaw = yl + Math.sign(d) * cap; } }
    let e2 = wrapAngle(want - r.yaw); const lim = 0.35 + (1 - k) * 0.2; if (r.anim2 && Math.abs(e2) > 2.4 && Math.sign(e2) !== Math.sign(err)) e2 += Math.sign(err) * 2 * Math.PI;
    if (Math.abs(e2) > lim) { const a = r.yaw + Math.sign(e2) * lim, s2 = sp * Math.max(0.4, Math.cos(Math.abs(e2) - lim)); mv.set(Math.sin(a) * s2, mv.y, Math.cos(a) * s2); }
  }

  // Local avoidance: people (and Ronnie) just ahead push the walking direction sideways, so two people meeting in a
  // gap pass each other instead of walking into one another. dir is a unit vector, changed in place.
  steer(dir, pos, extra = null) {
    let sx = 0, sz = 0;
    const consider = (ox, oz, rad) => { const dx = ox - pos.x, dz = oz - pos.z, d = Math.hypot(dx, dz); if (d < 0.05 || d > rad) return;
      const ahead = (dx * dir.x + dz * dir.z) / d; if (ahead < 0.2) return;
      const side = Math.sign(dx * dir.z - dz * dir.x) || 1, w = (1 - d / rad) * ahead;          // step to whichever side they're not on
      sx += -dir.z * side * w; sz += dir.x * side * w; };
    for (const o of Character.ALL) { if (o === this || o.down || !o.rag.mesh) continue; const p = o.pos; consider(p.x, p.z, 1.1); }
    if (extra) consider(extra.x, extra.z, 1.0);
    if (sx || sz) { dir.x -= sx * 0.9; dir.z -= sz * 0.9; const l = Math.hypot(dir.x, dir.z) || 1; dir.x /= l; dir.z /= l; }
    return dir;
  }
  // Appear right in front of someone (an attack starting): no walking over, so no time wasted and no getting stuck on the
  // furniture on the way (the owner, 2.31.335: "the attackers ... just teleport in front of the person they're attacking").
  // The spot is the nearest clear one in front of them (then off to the sides, then behind), in sight of them, `dist`
  // away: on the walkable grid (nav.js: walls, furniture and the level's edges, padded by a body width) and not on top
  // of anyone else. Failing all that, the nearest clear spot of all. Facing them. Returns false only with nowhere at all
  blinkTo(head, fwd, dist) {
    const nav = this.room.nav, d = Math.max(0.9, dist || 1), fl = fwd ? Math.hypot(fwd.x, fwd.z) : 0, fx = fl > 0.01 ? fwd.x / fl : 0, fz = fl > 0.01 ? fwd.z / fl : -1;
    const crowd = []; for (const o of Character.ALL || []) if (o !== this && !o.disposed && !o.benched && o.rag && o.rag.mesh) crowd.push(o.pos.clone());
    try { if (Character.crowd) for (const q of Character.crowd() || []) if (Math.hypot(q.x - head.x, q.z - head.z) > 0.3) crowd.push(q); } catch (e) {}      // (the other players: main.js)
    const roomy = (x, z) => crowd.every(q => Math.hypot(q.x - x, q.z - z) > 0.55);
    const cell = (x, z) => { const k = nav.idx(x, z); return k >= 0 && !!nav.free[k]; };
    const free = (x, z) => !nav || (cell(x, z) && cell(x + 0.15, z) && cell(x - 0.15, z) && cell(x, z + 0.15) && cell(x, z - 0.15));      // (a body's width clear all round, not just the point)
    const seen = (x, z) => !nav || nav.clear(new THREE.Vector2(head.x, head.z), new THREE.Vector2(x, z));
    const put = (x, z) => { const from = this.pos.clone(); this.rag.placeAt(x, z, Math.atan2(head.x - x, head.z - z)); this.chase = null; this.path = null; this.netPop = true;
      this.blinkHead = { x: head.x, z: head.z }; Character.onBlink && Character.onBlink(from, new THREE.Vector3(x, 0, z)); return true; };
    const ANG = [0, 0.35, -0.35, 0.7, -0.7, 1.05, -1.05, 1.4, -1.4, 1.8, -1.8, 2.2, -2.2, 2.7, -2.7, Math.PI];
    for (const pass of [0, 1, 2]) for (const dd of [d, d * 0.8, d * 1.25, d * 1.6, Math.max(0.75, d * 0.65)]) for (const a of ANG) {
      const c = Math.cos(a), sn = Math.sin(a), x = head.x + (fx * c - fz * sn) * dd, z = head.z + (fx * sn + fz * c) * dd;
      // (first: clear, in sight and nobody there; then let the crowd go; then not in sight, e.g. they're stood in a gap)
      if (!free(x, z) || (pass < 2 && !seen(x, z)) || (pass < 1 && !roomy(x, z))) continue;
      return put(x, z); }
    if (nav) { const k = nav.nearestFree(head.x + fx * d, head.z + fz * d); if (k >= 0) { const c = nav.center(k); return put(c.x, c.y); } }
    return false;
  }
  // Follow a nav path toward a moving goal (Ronnie), re-planning a few times a second; returns the distance left.
  chaseTo(gx, gz, dt, speed, stopAt) {
    const pos = this.pos, nav = this.room.nav, r = this.rag;
    const c = this.chase || (this.chase = { t: 0, path: null, probeT: 0, px: pos.x, pz: pos.z, stuck: 0 });
    const dist = Math.hypot(gx - pos.x, gz - pos.z);
    if (dist <= stopAt) { this.chase = null; return dist; }
    c.t -= dt;
    if (c.t <= 0 || !c.path || !c.path.length) { if (nav && nav.busy && c.path && c.path.length) c.t = 0.03;      // (path finding's had its time this frame: keep to the route we've got, look again in a moment)
      else { c.t = 0.45; c.path = nav ? nav.path(pos.x, pos.z, gx, gz) : null; if (!c.path || !c.path.length) c.path = [new THREE.Vector2(gx, gz)]; } }
    let wp = c.path[0]; while (c.path.length > 1 && Math.hypot(wp.x - pos.x, wp.y - pos.z) < 0.25) { c.path.shift(); wp = c.path[0]; }
    _v2.set(wp.x - pos.x, 0, wp.y - pos.z); if (_v2.lengthSq() < 1e-6) _v2.set(gx - pos.x, 0, gz - pos.z);
    _v2.normalize(); this.steer(_v2, pos);
    this.turnTo(Math.atan2(_v2.x, _v2.z), dt, 9);
    const sp = Math.min(speed, Math.max(1.0, (dist - stopAt) * 3));                       // slow up as they arrive
    r.moveVel.copy(_v2).multiplyScalar(sp);
    this.walkPose(dt, sp);
    // stuck on something? a sidestep and a fresh plan
    c.probeT += dt; if (c.probeT > 0.8) { const moved = Math.hypot(pos.x - c.px, pos.z - c.pz); if (moved < 0.15) { c.stuck++; c.t = 0; const a = Math.random() * 6.28; r.root.x += Math.cos(a) * 0.12; r.root.z += Math.sin(a) * 0.12; } else c.stuck = 0; c.probeT = 0; c.px = pos.x; c.pz = pos.z; }
    return dist;
  }
  // multiplayer (someone else is the host): every body part follows where the host says it is
  netUpdate(dt) {
    const r = this.rag, tg = this.netTarget;
    this.tickBubble(dt);
    if (tg && r.list) { const k = Math.min(1, dt * 14), pl = netPlay(this, performance.now());
      if (r.mode !== 'anim') r.setMode('anim', 0);
      r.list.forEach((p, i) => { const a = tg[i]; if (!a) return; const b = p.body;
        // (played back: every part at the same point between the same two snapshots, so the body's one pose, moving at an
        // even pace. Each part chasing the newest on its own, the body sped up and slowed down ten times a second and
        // its parts trailed by different amounts, 2.31.348)
        const A = pl && pl.A[i], B = pl && pl.B[i];
        if (A && B) { const u = pl.k; b.position.set(A[0] + (B[0] - A[0]) * u, A[1] + (B[1] - A[1]) * u, A[2] + (B[2] - A[2]) * u);
          _q.set(A[3], A[4], A[5], A[6]).normalize().slerp(_q2.set(B[3], B[4], B[5], B[6]).normalize(), u); b.quaternion.set(_q.x, _q.y, _q.z, _q.w);
          b.velocity.set(0, 0, 0); b.angularVelocity.set(0, 0, 0); p.netInit = true; return; }
        if (!p.netInit) { b.position.set(a[0], a[1], a[2]); b.quaternion.set(a[3], a[4], a[5], a[6]); p.netInit = true; }
        b.position.x += (a[0] - b.position.x) * k; b.position.y += (a[1] - b.position.y) * k; b.position.z += (a[2] - b.position.z) * k;
        _q.set(b.quaternion.x, b.quaternion.y, b.quaternion.z, b.quaternion.w).slerp(_q2.set(a[3], a[4], a[5], a[6]).normalize(), k);
        b.quaternion.set(_q.x, _q.y, _q.z, _q.w); b.velocity.set(0, 0, 0); b.angularVelocity.set(0, 0, 0); });
      const pv = r.parts.pelvis.body.position; r.root.x = pv.x; r.root.z = pv.z; netFeet(r); }
    r.sync();
    const pos = this.pos; this.fx.position.set(pos.x, 0, pos.z);
    this.placeProp && this.placeProp(dt, null);
    const head = this.headPos(_v); { const top = this.headTop(_vTop); top.y = Math.max(top.y, 0.3); this.bubble.userData.head.copy(top); this.bubble.position.copy(top); }      // (the bubble's anchor too: it used to stay wherever it was last set)
    this.updateStars(this.netRag === 1, head);
  }
  turnTo(yaw, dt, speed) { if (this.rag.anim2 && this.rag.mode === 'anim') { this.yawWant = yaw; return; }      // (Tommy: where he's turning to; his movement controller turns him there at a person's rate, tommyanim.js)
    this.rag.yaw += wrapAngle(yaw - this.rag.yaw) * Math.min(1, dt * speed); }

  yawFromBody() {
    const q = this.rag.parts.pelvis.body.quaternion; _q.set(q.x, q.y, q.z, q.w);
    _v.set(0, 0, 1).applyQuaternion(_q);
    if (Math.abs(_v.y) < 0.9) this.rag.yaw = Math.atan2(_v.x, _v.z);
  }

  updateStars(on, head) {
    this.stars.forEach((s, i) => {
      s.visible = on;
      if (!on) return;
      const a = this.t * 5 + i * Math.PI * 2 / 3;
      s.position.set(head.x + Math.cos(a) * 0.16, head.y + 0.16, head.z + Math.sin(a) * 0.16);
    });
  }

  // Walk somewhere (x, z); state goes back to idle (or `after`) on arrival.
  // Back to their own spot (a chair, a till, a job) after being knocked away from it: they WALK back. Only the last few
  // centimetres go in one step; true once they're there. (Every mode used to put them straight back the moment they were
  // up: a knocked-over squad member got up and vanished back into their chair, metres away.) Only if three walks there in
  // a row get nowhere is it the instant way, so nobody's stuck for ever
  backTo(x, z, yaw, sit = false) {
    if (this.glide) return false;
    const rt = this.rag.root, d = Math.hypot(rt.x - x, rt.z - z);
    if (d <= 0.12) { this.backTries = 0; this.rag.placeAt(x, z, yaw); return true; }
    // close (a chair is inside the furniture, so walking stops short of it), or the walks keep failing: a smooth glide in
    if (d <= 1.5 || (this.backTries || 0) >= 3) { if (this.state === 'idle' && this.rag.mode === 'anim') { this.backTries = 0; this.seated = !!sit; this.glide = { x0: rt.x, z0: rt.z, x, z, y0: this.rag.yaw, yaw, t: 0, dur: Math.max(0.35, d * 0.45) }; } return false; }
    if (this.state === 'idle' && this.rag.mode === 'anim') { this.backTries = (this.backTries || 0) + 1; this.seated = false; this.activity = null; this.goTo(x, z, 1.0); }
    return false;
  }
  goTo(x, z, speed = 0.9, after = null) {
    // big levels: follow a path round the furniture
    const nav = this.room.nav, pos = this.pos;
    this.pathLater = !!(nav && nav.busy);      // (path finding's had its time this frame: straight at it for now, the route next frame)
    this.path = nav && !this.pathLater ? nav.path(pos.x, pos.z, x, z) : null;
    if (this.path && this.path.length) { this.moveTarget = this.path.shift(); this.walkLimit = 8 + Math.hypot(x - pos.x, z - pos.z) * 1.6; }
    else { this.moveTarget = new THREE.Vector2(x, z); this.walkLimit = 8; }
    this.walkSpeed = speed;
    this.afterWalk = after;
    this.walkGoal = { x, z };
    if (this.state !== 'walk') { this.walkProbe = null; this.walkT = 0; }
    this.state = 'walk'; this.stateT = 0;
  }

  pickSpot(playerHead, playerFwd) {
    const pos = this.pos;
    let best = null, bestScore = -Infinity, fallback = null, fd = Infinity;
    for (const s of this.room.tommySpots) {
      const dx = s.x - playerHead.x, dz = s.y - playerHead.z;
      const d = Math.hypot(dx, dz);
      const self = Math.hypot(s.x - pos.x, s.y - pos.z);
      if (self < fd && self > 0.3) { fd = self; fallback = s; }
      if (d < 1.4 || self < 0.3) continue;
      if (this.othersNear && this.othersNear(s)) continue;
      if (!this.room.nav && !this.pathClear(pos.x, pos.z, s.x, s.y)) continue;
      if (this.room.nav && d > 9) continue;   // big levels: hang around within sight of Ronnie
      const facing = (dx * playerFwd.x + dz * playerFwd.z) / d;
      const score = facing * 2 + Math.random();
      if (score > bestScore) { bestScore = score; best = s; }
    }
    this.nextMove = 6 + Math.random() * 6;
    best = best || (Math.hypot(pos.x - playerHead.x, pos.z - playerHead.z) < 0.8 ? fallback : null);
    if (!best) return;
    this.goTo(best.x, best.y, 0.9);
  }

  pathClear(x0, z0, x1, z1) {
    const pad = 0.25;
    for (let i = 1; i <= 20; i++) {
      const t = i / 20, x = x0 + (x1 - x0) * t, z = z0 + (z1 - z0) * t;
      for (const b of this.room.blockers) if (x > b.x0 - pad && x < b.x1 + pad && z > b.z0 - pad && z < b.z1 + pad) return false;
    }
    return true;
  }

  // ---------------- throwing things at Ronnie ----------------
  // spec: { item: 'broccoli', speed: 3, windup: 0.9, line: 'vegThrow', target: 'mouth' | 'chest' }
  startThrow(spec) {
    if (this.down) return false;
    this.throwSpec = spec;
    if (!this.heldItem || this.heldItemType !== spec.item) {
      if (this.heldItem) this.scene.remove(this.heldItem);
      this.heldIt = new Item(spec.item); this.heldItem = this.heldIt.obj; this.heldItem.scale.setScalar(1); this.scene.add(this.heldItem);
      this.heldItemType = spec.item;
    }
    this.heldItem.visible = false;
    foodHolds(this.rag.modelKey);
    if (spec.line) this.say(spec.line, 3);
    this.state = 'windup'; this.stateT = 0;
    return true;
  }

  release(ctx) {
    const spec = this.throwSpec || { item: 'broccoli', speed: TUNING.broccoliSpeed };
    if (this.heldItem) this.heldItem.visible = false;
    this.state = 'throw'; this.stateT = 0;
    const start = this.rag.tip('lArmR', new THREE.Vector3());
    start.y = Math.max(start.y, 1.2);
    const target = _v.copy(spec.target === 'chest' ? ctx.head : ctx.mouth);
    if (spec.target === 'chest') target.y -= 0.35;
    if (spec.spread) { target.x += (Math.random() - 0.5) * spec.spread; target.z += (Math.random() - 0.5) * spec.spread; }
    const vel = ballistic(start, target, spec.speed || TUNING.broccoliSpeed, this.room.bounds.y1);
    sfx('throw', start, 0.8);
    this.onThrow && this.onThrow(start, vel, spec.item, this, spec);
  }
}

// Velocity for a lob from start to target at roughly `speed` m/s horizontally, under the ceiling.
export function ballistic(start, target, speed, ceiling) {
  const dist = Math.hypot(target.x - start.x, target.z - start.z);
  let T = THREE.MathUtils.clamp(dist / speed, 0.45, 1.3);
  for (let i = 0; i < 20; i++) {
    const vy = (target.y - start.y) / T - 0.5 * TUNING.gravity * T;
    if (vy <= 0 || start.y + (vy * vy) / (-2 * TUNING.gravity) < ceiling - 0.2) break;
    T *= 0.92;
  }
  return new THREE.Vector3((target.x - start.x) / T, (target.y - start.y) / T - 0.5 * TUNING.gravity * T, (target.z - start.z) / T);
}

export function wrapAngle(a) { while (a > Math.PI) a -= Math.PI * 2; while (a < -Math.PI) a += Math.PI * 2; return a; }
