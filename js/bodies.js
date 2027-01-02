// THE NEW BODIES (the owner, 1 January 2027: everybody's natural body, in their own clothes). Each is one file made by tools/rig/newbody/make.py from the finished model (its README.md has the recipe):
// today's format and today's skeleton, so everything that reads a body reads these, with the hands' joints and shapes in the file itself (no .hands or .prep beside it).
// Behind a switch for now: sessionStorage rs_newbody = '1' on, '0' off; off by default. Somebody without a line here is as they were.
//   model: the file. bind: where his new arms' joints are, in place of js/squad.js's (everything else of his: height, head, eyes, hips, knees, sizes and so where he can be hit, is today's).
//     rest: how their arms hang (js/rig.js restPose). Without it the game holds the arms of anybody broad out from their sides (today's bodies' clothes are part of them); these have room, and hang as in their films
//   skin: the colour emotes paint bare skin (his top off), as it comes out of today's body. Read off the new one's picture it came out pinker: that has the game's tint for his arms in it already (tools/rig/newbody/skin.mjs)
//   line: js/joints.js LINES, measured on him (tools/rig/newbody/line.mjs)
export const NEW_BODIES = {
  lewis: { model: './assets/squad/lewis_body.glb', bind: { sh: [0.22, 1.5004, -0.022], el: [0.5, 1.5004, -0.022], ha: [0.93, 1.5004, -0.022], wr: [0.737, 1.5004, -0.022], rest: { uArmOut: 9, uArmFwd: 2, elbow: 14, palmBack: 12 } }, line: [8.3, -1.5, 0.24, 0.17], skin: 0xb5816c, far: 1 },
  ronnie: { model: './assets/squad/ronnie_body.glb', bind: { sh: [0.203, 1.4054, -0.012], el: [0.464, 1.4054, -0.012], ha: [0.8627, 1.4054, -0.012], wr: [0.681, 1.4054, -0.012], rest: { uArmOut: 9, uArmFwd: 2, elbow: 14, palmBack: 12 } }, line: [9.7, -2.1, 0.26, 0.17], far: 1, skin: 0xd09988 },
  chloe: { model: './assets/squad/chloe_body.glb', bind: { sh: [0.165, 1.338, -0.045], el: [0.4345, 1.338, -0.045], ha: [0.8273, 1.338, -0.045], wr: [0.659, 1.338, -0.045], girdle: 0, rest: { uArmOut: 9, uArmFwd: 2, elbow: 14, palmBack: 12 } }, line: [6.5, -1.5, 0.2, 0.18], far: 1, skin: 0xeea396 },
  harry: { model: './assets/squad/harry_body.glb', bind: { sh: [0.222, 1.4232, 0.002], el: [0.486, 1.4232, 0.002], ha: [0.8948, 1.4232, 0.002], wr: [0.71, 1.4232, 0.002], rest: { uArmOut: 9, uArmFwd: 2, elbow: 14, palmBack: 12 } }, line: [6, -0.3, 0.28, 0.2], far: 1, skin: 0xc99894 },
  connor: { model: './assets/squad/connor_body.glb', bind: { sh: [0.215, 1.4035, -0.022], el: [0.481, 1.4035, -0.022], ha: [0.8897, 1.4035, -0.022], wr: [0.708, 1.4035, -0.022], rest: { uArmOut: 9, uArmFwd: 2, elbow: 14, palmBack: 12 } }, line: [13.6, -2.2, 0.26, 0.2], far: 1, skin: 0xca9792 },
  alfie: { model: './assets/squad/alfie_body.glb', bind: { sh: [0.212, 1.4045, -0.014], el: [0.459, 1.4045, -0.014], ha: [0.8508, 1.4045, -0.014], wr: [0.669, 1.4045, -0.014], rest: { uArmOut: 9, uArmFwd: 2, elbow: 14, palmBack: 12 } }, line: [10, -2.7, 0.27, 0.18], far: 1, skin: 0xe0a387 },
  ben: { model: './assets/squad/ben_body.glb', bind: { sh: [0.222, 1.3963, -0.012], el: [0.492, 1.3963, -0.012], ha: [0.897, 1.3963, -0.012], wr: [0.715, 1.3963, -0.012], rest: { uArmOut: 9, uArmFwd: 2, elbow: 14, palmBack: 12 } }, line: [0, -3.7, 0.27, 0.18], far: 1, skin: 0xcc8073 },
  dylan: { model: './assets/squad/dylan_body.glb', bind: { sh: [0.192, 1.2874, -0.01], el: [0.423, 1.2874, -0.01], ha: [0.7862, 1.2874, -0.01], wr: [0.62, 1.2874, -0.01], rest: { uArmOut: 9, uArmFwd: 2, elbow: 14, palmBack: 12 } }, line: [14.2, -2.5, 0.24, 0.15], far: 1, skin: 0xc88b7b },
  aidan: { model: './assets/squad/aidan_body.glb', bind: { sh: [0.222, 1.3903, 0.008], el: [0.479, 1.3903, 0.008], ha: [0.8778, 1.3903, 0.008], wr: [0.698, 1.3903, 0.008], rest: { uArmOut: 9, uArmFwd: 2, elbow: 14, palmBack: 12 } }, line: [9.2, -1.6, 0.28, 0.18], far: 1, skin: 0xbe988f },
  ethan: { model: './assets/squad/ethan_body.glb', bind: { sh: [0.212, 1.3885, -0.024], el: [0.48, 1.3885, -0.024], ha: [0.8875, 1.3885, -0.024], wr: [0.708, 1.3885, -0.024], rest: { uArmOut: 9, uArmFwd: 2, elbow: 14, palmBack: 12 } }, line: [11.2, -2.2, 0.25, 0.2], far: 1, skin: 0xbf8f85 },
  aidanw: { model: './assets/squad/aidanw_body.glb', bind: { sh: [0.216, 1.3073, -0.008], el: [0.464, 1.3073, -0.008], ha: [0.8428, 1.3073, -0.008], wr: [0.674, 1.3073, -0.008], rest: { uArmOut: 9, uArmFwd: 2, elbow: 14, palmBack: 12 } }, line: [16.7, -2.7, 0.27, 0.17], far: 1, skin: 0xe89e8a },
  joe: { model: './assets/squad/joe_body.glb', bind: { sh: [0.184, 1.3002, -0.022], el: [0.454, 1.3002, -0.022], ha: [0.8518, 1.3002, -0.022], wr: [0.682, 1.3002, -0.022], rest: { uArmOut: 9, uArmFwd: 2, elbow: 14, palmBack: 12 } }, line: [8.2, -0.9, 0.24, 0.2], far: 1, skin: 0xe49f81 },
  tommy: { model: './assets/squad/tommy_body.glb', bind: { sh: [0.1785, 1.3502, -0.01], el: [0.3715, 1.3502, -0.01], ha: [0.7222, 1.3502, -0.01], wr: [0.5823, 1.3502, -0.01], rest: { uArmOut: 9, uArmFwd: 2, elbow: 14, palmBack: 12 } }, line: [11.8, -2.5, 0.22, 0.17], far: 1, skin: 0xf88d81 },
  ian: { model: './assets/squad/ian_body.glb', bind: { sh: [0.224, 1.3913, -0.03], el: [0.489, 1.3913, -0.03], ha: [0.8935, 1.3913, -0.03], wr: [0.715, 1.3913, -0.03], rest: { uArmOut: 9, uArmFwd: 2, elbow: 14, palmBack: 12 } }, line: [8.8, -1.6, 0.25, 0.23], far: 1 },
  oliver: { model: './assets/squad/oliver_body.glb', bind: { sh: [0.222, 1.3616, -0.006], el: [0.482, 1.3616, -0.006], ha: [0.8798, 1.3616, -0.006], wr: [0.704, 1.3616, -0.006], rest: { uArmOut: 9, uArmFwd: 2, elbow: 14, palmBack: 12 } }, line: [5.9, -0.9, 0.28, 0.18], skin: 0xc79586, far: 1 },
  noah: { model: './assets/squad/noah_body.glb', bind: { sh: [0.213, 1.3506, -0.022], el: [0.467, 1.3506, -0.022], ha: [0.8576, 1.3506, -0.022], wr: [0.683, 1.3506, -0.022], rest: { uArmOut: 9, uArmFwd: 2, elbow: 14, palmBack: 12 } }, line: [6.5, -2.1, 0.3, 0.21], skin: 0xca9686, far: 1 },
};
const ON = false;      // (for everyone, when the owner says)
export const newBodies = () => { try { const s = sessionStorage.getItem('rs_newbody'); return s === '1' ? true : s === '0' ? false : ON; } catch (e) { return ON; } };
const whoOf = (def) => { const m = def && def.rig && /([^/]+)_rig\.glb/.exec(def.rig.model || ''); return m ? m[1] : null; };
// A TRY, off for everybody: shoulders that come down with the arms hanging, for the owner to choose (docs/newbodies/shoulders.jpg). sessionStorage rs_shoulders = '1', or a number of degrees for both. It's Chloe's way
// (js/ragdoll.js THE SHOULDER GIRDLE): the collarbone turns, none of it left by the time the arm's level. Nothing in their files is different
const SLOPE = { lewis: 10, ian: 10 }, made = {};
const sloped = (w) => { let d = 0; try { d = SLOPE[w] ? +(sessionStorage.getItem('rs_shoulders') || 0) : 0; } catch (e) {} if (!(d > 0)) return null; if (d === 1) d = SLOPE[w]; const n = NEW_BODIES[w]; return made[w] && made[w].bind.girdle === d ? made[w] : (made[w] = { ...n, bind: { ...n.bind, girdle: d } }); };
// a person's new body, if they have one and it's on
export const newBody = (def) => { const w = newBodies() ? whoOf(def) : null; return (w && (sloped(w) || NEW_BODIES[w])) || null; };
export const skinFor = (key) => { const n = /_body$/.test(key) && NEW_BODIES[key.slice(0, -5)]; return n && n.skin != null ? n.skin : null; };      // (js/emotes.js skinColour)
// what a person's holds are kept under (js/grips.js: assets/squad/*_holds.prep): their new hands' own, beside the old ones'
export const handsKey = (who) => (newBodies() && NEW_BODIES[who] ? who + '_body' : who);
// what's made ahead out of a whole body (across the football pitch and behind its fence, in a trolley, at the wheel of a car: assets/fives, trolley, salad): the new one's, once they've been made for it (far: 1).
// id: a person, or a car of theirs (ronnie, ronnie2...)
export const farKey = (id) => { const n = newBodies() && NEW_BODIES[String(id).replace(/\d$/, '')]; return n && n.far ? id + '_body' : id; };
// everybody's 3D portrait (assets/portraits/body, tools/portraits.mjs BODY=1) goes with the switch: put after assets/portraits/ wherever one's shown. The drawn faces (ink/) are drawings, the same for both
try { if (newBodies()) window.FACE_D = 'body/'; } catch (e) {}
