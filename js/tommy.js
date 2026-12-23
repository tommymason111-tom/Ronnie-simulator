// TOMMY — Ronnie's best mate, one day older. A physics ragdoll built from his
// own 3D model (assets/tommy.glb), eyes baked into it (tools/tommy_eyes.py). Roasts you,
// throws broccoli "just trying to help", and always gets back up.
import * as THREE from 'three';
import { Character } from './character.js';
import { canvasTex, beamTex } from './textures.js';
import { sfx } from './audio.js';
import { TUNING, pickVeg } from './config.js';
import { EmotePlayer, hairyBall } from './emotes.js';
import { modelFor } from './rig.js';
import { take as takeBody, rest } from './bodies.js';
import { torsoProfile } from './tommyanim.js';

const _v = new THREE.Vector3(), _q = new THREE.Quaternion();
export const MODEL_URL = './assets/tommy.glb';
// his model, and the detailed rig made from it (tools/rig: chars.json tommy; js/rig.js), its bind = the rig's joints. As a
// squad member's def: sessionStorage rs_rig = '0' gives him the old body (the model cut into pieces at load);
// rs_tommylayers = '1' his model in layers (slim body, T-shirt and overshirt on one skeleton: tools/rig/layers.py, js/layers.js)
export const TOMMY_DEF = { model: MODEL_URL, modelBody: { h: 1.68, remakeFingers: true, anim2: true },
  rig: { on: true, model: './assets/squad/tommy_rig.glb', layers: './assets/squad/tommy_layers.glb', bind: { sh: [0.18, 1.34, -0.005], el: [0.37, 1.316, -0.03], ha: [0.728, 1.335, -0.01], hipX: 0.1, hipY: 0.8, kneeY: 0.42, kneeX: 0.115, ankX: 0.134, neckY: 1.45, topY: 1.66, headZ: 0.025, zOff: 0.009, chestW: 0.17, chestD: 0.11, pelvisW: 0.16, arm: 0.052, leg: 0.078 } } };
const ANNOY_LINES = ['Ronnie. Ronnie. Ronnie. Ronnie. Ronnie. RONNIE.', 'Ron, quick question. Come here. No, closer.', 'Ronnie, your shoelace is undone. Look down. LOOK DOWN.', 'Hey Ron, what\'s that behind you? Don\'t turn round. Do turn round.'];
const BALL_LINES = ['THE FINAL BALL, RONNIE!', 'Catch, Ron! ...you didn\'t catch it.', 'Have a lie down, Ron! It\'s for your health!', 'BALLED. Absolutely balled.'];
const TRIP_LINES = ['Have a lie down, Ron! It\'s for your health!', 'TIMBERRRR!', 'Whoops! My foot was just... there.', 'Floor time! The floor\'s got no calories, Ronnie!'];

export class Tommy extends Character {
  constructor(scene, room, physics) {
    const ready = takeBody(modelFor(TOMMY_DEF).url);      // (made ahead: js/bodies.js)
    super(scene, room, physics, {
      rag: ready, id: 'tommy', name: 'Tommy', color: '#c9a227', globalBanks: true,
      body: modelFor(TOMMY_DEF).body,
      spawn: [room.tommySpots[0].x, room.tommySpots[0].y, Math.PI / 2],
      chatterEvery: 14,
      banks: {
        grabbed: ['Ronnie, put me down. Ronnie. RONNIE. I am a grown man and I am older than you!'],
        launched: ['WORTH IIIIIIT!'],
      },
    });
    // personal spotlight that follows him everywhere (section 2.2)
    this.spot = new THREE.SpotLight(0xfff0d0, 9, 5, 0.42, 0.7, 1.2);
    this.spot.visible = false;        // (no spotlight on him any more)
    const cone = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.75, 2.5, 20, 1, true),
      new THREE.MeshBasicMaterial({ map: beamTex(), color: 0xfff2d0, transparent: true, opacity: 0.1, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
    cone.position.y = 1.3; cone.visible = false;      // (the light beam over him: gone)
    const sparkTex = canvasTex(64, 64, (g) => { const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.2, 'rgba(255,255,255,0.8)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); g.fillStyle = '#fff'; g.fillRect(30, 0, 4, 64); g.fillRect(0, 30, 64, 4); });
    this.sparkle = new THREE.Sprite(new THREE.SpriteMaterial({ map: sparkTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    this.sparkle.scale.setScalar(0.12); this.sparkle.visible = false; scene.add(this.sparkle);
    this.sparkT = 0;
    this.attackTimer = TUNING.firstAttackDelay;
    this.attacks = true;            // classic broccoli attacks (modes can switch them off)
  }

  async load() {
    if (this.rag.modelLoaded) { this.ready = true; return; }
    try { await this.rag.loadModel(modelFor(TOMMY_DEF).url); if (this.rag.anim2) rest().then(() => { try { torsoProfile(this.rag); } catch (e) {} }); }      // (where his arms rest on him, measured now and not in the first frame he moves)
    catch (e) { console.warn('Tommy model failed to load, using blocks', e); this.buildFallback(); }
    this.ready = true;
  }

  // simple block body if the model can't load (keeps the game playable)
  buildFallback() {
    const mat = new THREE.MeshLambertMaterial({ color: 0xe8b896 });
    this.fallback = this.rag.list.map(p => {
      const d = p.def;
      const m = new THREE.Mesh(d.sphere ? new THREE.SphereGeometry(d.sphere, 12, 8) : new THREE.BoxGeometry(d.half[0] * 2, d.half[1] * 2, d.half[2] * 2), mat);
      this.scene.add(m); return m;
    });
  }

  // classic mode: every ~20s he lobs a broccoli at your face
  // ...and every so often he wanders over, winds you up and trips you over instead
  idleTick(dt, ctx) {
    if (!this.attacks) return;
    this._dt = dt;
    if (this.tripping) {
      this.tripping -= dt;
      // his attack: the FINAL BALL. Close enough (a few metres), he stops, pulls it out of the front of his trousers
      // and lobs it at you (see ballThrow / updateBall)
      if (!this.balling && this.distToPlayer < 3.0 && this.t - this.tripStart > 2.4 && !(this.cardUp && this.cardUp())) { this.balling = true; this.ballThrown = false; this.faceYaw = Math.atan2(ctx.head.x - this.pos.x, ctx.head.z - this.pos.z); this.ballEm().start('ballthrow'); this.say(BALL_LINES[0], 4); }
      if (this.balling) { this.faceYaw = Math.atan2(ctx.head.x - this.pos.x, ctx.head.z - this.pos.z); if (!this.ballEm().active) { this.balling = false; this.tripping = 0; this.faceYaw = null; this.attackTimer = 14; } return; }
      if (this.tripping <= 0) { this.tripping = 0; return; }
      if (!this.blinked) { this.blinked = true; this.blinkTo(ctx.head, ctx.fwd, 2.4); }      // (he appears in front of you: no long walk over)
      _v.set(this.pos.x - ctx.head.x, 0, this.pos.z - ctx.head.z).setLength(2.4);
      this.goTo(ctx.head.x + _v.x, ctx.head.z + _v.z, 1.5, 'idle');
      return;
    }
    this.attackTimer -= dt;
    if (this.attackTimer <= 0) {
      const [a, b] = TUNING.attackInterval;
      this.attackTimer = a + Math.random() * (b - a);
      // on his own (classic) he decides when to trip you; with the squad there, the
      // director gives him his turn in the order like everyone else (startTrip)
      if (!this.directed && (Math.random() < 0.35 || this.distToPlayer <= 1.2)) { this.startTrip(); return; }
      this.startThrow({ item: pickVeg('broccoli'), speed: TUNING.broccoliSpeed, line: 'vegThrow' });
    }
  }

  // Tommy's own attack: the pop-up, then he walks over and trips you
  startTrip() {
    if (this.tripping || this.down) return false;
    this.tripping = 12; this.tripStart = this.t; this.blinked = false;
    this.onTripAnnounce && this.onTripAnnounce(this);
    this.say(ANNOY_LINES[Math.floor(Math.random() * ANNOY_LINES.length)], 3);
    return true;
  }
  // (a Tommy played by someone in multiplayer goes when they switch character or leave)
  dispose() { this.disposed = true; Character.ALL && Character.ALL.delete(this); this.rag.dispose(); for (const o of [this.fx, this.bubble, this.spot, this.spot && this.spot.target, this.cone, this.sparkle, this.ballMesh, ...(this.stars || []), ...(this.fallback || [])]) if (o) this.scene.remove(o); if (this._ballEm) this._ballEm.dispose(); }
  get busyAttacking() { return this.tripping > 0 || !!this.balling || !!this.ball; }
  ballEm() { return this._ballEm || (this._ballEm = new EmotePlayer(this, this.scene, () => {})); }
  talkPose(t) { if (!this.balling) super.talkPose(t); }      // (no waving his arms about mid-throw)
  personalityPose(t) { if (this._ballEm && this._ballEm.active) this._ballEm.update(this._dt || 1 / 60, false); }
  // the ball in flight: beige, pulsing, straight at your head; it knocks you flat
  updateBall(dt, ctx) {
    const em = this._ballEm;
    if (em && em.active && em.id === 'ballthrow' && em.t >= 1.25 && !this.ballThrown) {
      this.ballThrown = true; const from = new THREE.Vector3(); this.rag.grip('lArmR', from);
      if (!this.ballMesh) { this.ballMesh = hairyBall(0.05); this.scene.add(this.ballMesh); }
      this.ball = { from, t: 0, dur: Math.max(0.35, Math.min(0.8, from.distanceTo(ctx.head) / 7)) }; this.ballMesh.visible = true; sfx('whoosh', from, 0.9);
    }
    if (!this.ball) return;
    const b = this.ball; b.t += dt; const k = Math.min(1, b.t / b.dur);
    this.ballMesh.position.copy(b.from).lerp(ctx.head, k); this.ballMesh.position.y += Math.sin(Math.PI * k) * 0.5;
    this.ballMesh.scale.setScalar(1 + Math.sin(this.t * 14) * 0.15); this.ballMesh.rotation.x += dt * 9;
    if (k >= 1) { this.ball = null; this.ballMesh.visible = false; sfx('bonk', ctx.head, 1); this.say(BALL_LINES[1 + Math.floor(Math.random() * 3)], 4); this.onTrip && this.onTrip(this); }
  }

  onSpeechEnd() { if (this.speakPri >= 2 && !this.down && Math.random() < 0.5) this.flashTeeth(); }
  flashTeeth() { sfx('ting', this.headPos(_v), 0.8); }      // (no sparkle on his mouth any more, just the ting)

  afterUpdate(dt, ctx) {
    if (this._ballEm) this._ballEm.place(); this.updateBall(dt, ctx);
    if (this.fallback) this.fallback.forEach((m, i) => { const b = this.rag.list[i].body; m.position.copy(b.position); m.quaternion.copy(b.quaternion); });
    const pos = this.pos;
    this.spot.position.set(pos.x, 2.55, pos.z + 0.01);
    this.spot.target.position.set(pos.x, 0, pos.z);
    if (this.sparkT > 0) {
      this.sparkT = 0; this.sparkle.visible = false; this.sparkle.material.rotation += dt * 6;
      const head = this.headPos(_v);
      const q = this.rag.parts.head.body.quaternion; _q.set(q.x, q.y, q.z, q.w);
      this.sparkle.position.set(0, -0.06, 0.12).applyQuaternion(_q).add(head);
    }
  }
}
