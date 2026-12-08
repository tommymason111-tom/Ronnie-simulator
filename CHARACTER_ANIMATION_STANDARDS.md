# Character animation standards (the owner's 14 rules, 2026-12-08)

Load this whenever you touch a character, an emote, a hold, a grip, a gesture, clothing or the rig. The per-character
facts (each hand's wrist, axes, size, girth, sleeves) are in `js/anatomy.js`; `docs/WHERE.md` says where the rest is.

1. **Character ownership.** Every character uses their OWN body, skin, hands, arms and proportions in every animation
   and interaction, in first and third person, in every mode.
2. **No arbitrary hand replacement.** A gesture is made by posing the character's own finger bones (`anatomy.js`
   `poseHand` with a `HAND_SHAPES` shape). Separate hand geometry is allowed only if it is made from or matched to that
   character (size, rig, material, a seamless wrist) and can't be told apart from their own.
3. **Skin consistency.** Face, neck, ears, arms, wrists, hands, fingers and legs read as one person under every map's
   light and the first-person light (slightly lighter palms are fine). Fix the material/texture/colour-space cause; never
   hand-pick a recolour, and never change a base skin colour to fix lighting.
4. **Anatomical continuity.** Hand, wrist and forearm are one structure from every angle: no seams, tone jumps, gaps,
   wrist narrowing, oversized hands, thin forearms or visible joins. Don't hide a join under a sleeve or a prop.
   A posed hand's skin bends smoothly: no shards, spikes or faces turned inside out round the knuckles from any angle
   (`js/handmesh.js`; `tests/anatomy.test.mjs` measures it).
5. **Proportion preservation.** Bone lengths and scales stay constant (a deliberate gag such as TOO TALL excepted). An
   emote never rescales a hand or a wrist.
6. **Anatomical volume preservation.** Forearms keep their volume through bends and twists: a wrist turn beyond its
   range goes to the forearm's roll (pronation/supination), not a candy-wrapper twist at the wrist.
7. **Real-world references.** Every significant action (middle finger, phone, crossed arms, mic, drinking, walk and
   run) is checked against how a real person does it: shoulders, elbows, forearm roll, wrist, fingers, posture,
   weight, head and timing, from more than one camera angle.
8. **Object interaction.** Every held thing has its own grip (`js/grips.js`, emote `hold`s): fingers in contact, a
   natural palm, thumb (`thumbOn`), wrist, elbow and shoulder; the object follows the hand; nothing floats or passes
   through. Adjust the object and the pose together.
9. **Clothing compatibility.** Sleeves, cuffs, hoodies, shoulders and costumes follow the body: no stretching, collapse,
   holes or skin poking through. A hand fix must not create a clothing fault.
10. **Complete animation validation.** Check the start, the end and every transition (attach/detach, prop removal, the
    return to neutral, interruptions, knockdowns), frame by frame, not only the held middle.
11. **Character identity preservation.** Keep each character's mesh, textures, outfit, face and likeness. A general
    model rework needs the owner's say-so.
12. **Multiplayer performance.** Everything works with 20 players doing different things at once: no needless meshes,
    materials or per-frame allocations; check fps, skinning cost and sync (`tests/crowd20.test.mjs`).
13. **Shared system corrections.** Fix the shared system, not one emote. One owner per bone per stage: no two systems
    drive the same bone (walking never pulls a hand off a hold; a finger gesture never changes forearm thickness).
14. **Future development compliance.** New characters, emotes and interactions follow these rules and pass
    `tests/anatomy.test.mjs`. Look at the result (front, side, back, hand close-up) before calling it done.
