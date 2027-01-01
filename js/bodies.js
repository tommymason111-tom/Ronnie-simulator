// THE NEW BODIES (the owner, 1 January 2027: everybody's natural body, in their own clothes). Each is one file made by tools/rig/newbody/make.py from the finished model (its README.md has the recipe):
// today's format and today's skeleton, so everything that reads a body reads these, with the hands' joints and shapes in the file itself (no .hands or .prep beside it).
// Behind a switch for now: sessionStorage rs_newbody = '1' on, '0' off; off by default. Somebody without a line here is as they were.
//   model: the file. bind: where his new arms' joints are, in place of js/squad.js's (everything else of his: height, head, eyes, hips, knees, sizes and so where he can be hit, is today's).
//   line: js/joints.js LINES, measured on him (tools/rig/newbody/line.mjs)
export const NEW_BODIES = {
  lewis: { model: './assets/squad/lewis_body.glb', bind: { sh: [0.22, 1.5004, -0.022], el: [0.5, 1.5004, -0.022], ha: [0.93, 1.4729, -0.039], wr: [0.737, 1.5004, -0.022] }, line: [8.3, -2, 0.22, 0.17] },
  ronnie: { model: './assets/squad/ronnie_body.glb', bind: { sh: [0.203, 1.4054, -0.012], el: [0.464, 1.4054, -0.012], ha: [0.8627, 1.3762, -0.0184], wr: [0.681, 1.4054, -0.012] }, line: [9.4, -2.4, 0.26, 0.17], far: 1 },
  chloe: { model: './assets/squad/chloe_body.glb', bind: { sh: [0.165, 1.338, -0.045], el: [0.4345, 1.338, -0.045], ha: [0.8273, 1.3131, -0.0601], wr: [0.659, 1.338, -0.045], girdle: 0 }, line: [6.5, -1.5, 0.2, 0.18], far: 1 },
};
const ON = false;      // (for everyone, when the owner says)
export const newBodies = () => { try { const s = sessionStorage.getItem('rs_newbody'); return s === '1' ? true : s === '0' ? false : ON; } catch (e) { return ON; } };
const whoOf = (def) => { const m = def && def.rig && /([^/]+)_rig\.glb/.exec(def.rig.model || ''); return m ? m[1] : null; };
// a person's new body, if they have one and it's on
export const newBody = (def) => (newBodies() && NEW_BODIES[whoOf(def)]) || null;
// what a person's holds are kept under (js/grips.js: assets/squad/*_holds.prep): their new hands' own, beside the old ones'
export const handsKey = (who) => (newBodies() && NEW_BODIES[who] ? who + '_body' : who);
// what's made ahead out of a whole body (across the football pitch and behind its fence, in a trolley, at the wheel of a car: assets/fives, trolley, salad): the new one's, once they've been made for it (far: 1).
// id: a person, or a car of theirs (ronnie, ronnie2...)
export const farKey = (id) => { const n = newBodies() && NEW_BODIES[String(id).replace(/\d$/, '')]; return n && n.far ? id + '_body' : id; };
