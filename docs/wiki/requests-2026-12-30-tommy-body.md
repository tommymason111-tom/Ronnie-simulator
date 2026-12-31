# Tommy's body and how he moves, made again (the owner, 30 December 2026)

"I want to revamp the way people move and are animated completely but first just starting with one person (Tommy) currently the animations for walking and moving in the animations look weird and I think because the body itself of the model is still not correct things stretch and there are gaps and hands still do not look correct on this. The body stands awkwardly and not naturally with the arms by its side and the walk looks like a puppet, I need you to compare a normal human standing side by side and even overlay over the top as well as the way a normal human moves. First show me Tommy walking in a completely blank room with nothing else, if needed I need you to create a testing zone so you see it on a completely white canvas. Not the dev room as there are other people here.

I need it so people are animated properly and so clothes are animated on top but smooth enough so it's not adding extra work for the game to load on top. Just so the game understands the proportions of the characters body and can work out the rest from there. Show me a picture of the model Tommy also without the clothes layered on top so we can work out the proportions of the body correctly, feel free to get normal human proportions overlayed over the top to work out what this would look like. So body picture and walking video too."

Then: "Yep then don't work on any changes after this yet until I see them."

- [x] The white room, the walking video, the body without the shirts, the overlays (`tools/studio/`). Sent 30 December.
- [ ] **Nothing on Tommy is changed until the owner has seen them and says go.**

## What was measured (2.31.541, against standard proportions for 1.68 m)

| | Tommy | Normal | |
| --- | --- | --- | --- |
| Shoulder to elbow | 19.3 cm | 31.2 | 38% short |
| Elbow to wrist | 21.3 | 24.5 | 13% short |
| Hand | 14.8 | 18.1 | 18% short |
| Whole arm | 55.4 | 73.9 | 25% short |
| Hip to knee | 38.2 | 41.2 | 7% short |
| Knee to ankle | 33.6 | 41.3 | 19% short |
| Hip above the floor | 80 | 89 | 10% short |
| Hip to shoulder | 54 | 45.9 | 18% long |

Walking: his arms are held 45 degrees out from his sides (a real person: 4), his elbows bent 35 to 46 (4 to 49), his longest step 50 cm (70), his hips go up and down 7 cm (5). The live model is one skin with the clothes painted on: there's no body under them. The trial in layers (`rs_tommylayers`) has a made-up trunk with holes at the shoulders and upper arms.

## After seeing them (30 December, with three circles on the body picture: both upper arms, and the gap by the neck)

"I think you need to take the shorts off to work this out from the leg proportion to the body. Also on the attached image it shows errors with Tommys body with gaps on the shoulder and top of the arms, these are not natural and currently squiggly for some reason, these should follow the shape naturally from the forearms and bottom half's of the legs for when you show the shorts off too as it does on the normal human body. Tommys body type is fairly natural so it follows the same width from waist up to chest. Show these changes on the body, the shirt should be not to ruffled too, more like the original body of Tommy with the normal shirt before you made the edits."

Then: "I don't think legs arms need longening or shortening. But maybe show what this could look like in a side by side comparison too."

- [ ] His arms and legs stay the lengths they are. A second version with standard lengths next to it, to compare
- [ ] A whole body, no gaps, in plain fitted boxers: the upper arms carry on from his own forearms, the thighs from his own lower legs, the trunk about one width from waist to chest
- [ ] His shirt on it, smooth, as it was on the original model (`assets/tommy.glb`)
- [ ] Shown as pictures first. Not in the game until the owner says so

## Seen, 30 December (evening): the owner's words

"Tommys shoulders are broader I need it closer to the original model. / Also show a model next to it with the suggestions of making arms shorter/longer and the other things too"

Measured, original (`assets/tommy.glb`) against the first new body, front, 1.68 m: shirt seam to seam 43 cm against a 28 cm chest; shorts at the waist 38 against 30; the original's shoulder line is higher and squarer. The clothes were being taken in to fit, which is what crumpled the shirt.

- [ ] Body broader, to fit inside the original clothes at their own size (chest and waist 35 to 37 cm, 49 to 51 across the shoulders)
- [x] Lengths compared: **HIS OWN LENGTHS, decided** (the line-up of six was dropped)
- [ ] Then the original clothes on it, not taken in, only the sleeves turned down

Then, 30 December: "Okay keep his own lengths the standard lengths are weird. But make his body look more natural like an actual body would not literally just straight up from the torso"

- [ ] A shaped trunk (chest, ribs, a slight waist, collarbones, back), not a tube. This replaces "the same width waist to chest" as a strict rule

## Chloe and Ronnie too (30 December)

"Do the same with Chloe and Ronnie's body showing the body on its own no clothes overlaying and clothes separate"

- [ ] Ronnie: body on its own, clothes on their own (`claude/bodies-two`)
- [ ] Chloe: body on its own (plain high-necked sports vest and cycling shorts, never less), clothes on their own

Then: "Tommys body looks too wide now, it was okay width wise at the torso not this broad, neck is also way too wide now, base it on original proportions" and "Don't want one with boxers on etc"

- The width came from his loose overshirt, which was wrong. **Measure bare skin only** (neck 11.2 cm on the original); under loose clothes, ordinary proportions for the height. Torso back to 29 to 31 cm, shoulders 44, with 43 / 45 / 47 to pick from

Then: "Use detail still" and "Natural detail everywhere no grey"

- Real skin with natural detail all over, no grey. **Nobody is shown naked** (real friends): Tommy and Ronnie keep one plain short pair of trunks, Chloe a plain sports vest and cycling shorts

Ronnie's first body (v1, 30 December): **"Ronnie's looks okay"**: his build and widths are settled. Left: joins at elbows, knees and ankles, his socks, his hands, then his clothes apart.

## Everybody, but Tommy first (30 December, night)

"Do the same for all bodies actually and normal ways a human would stand for example but still using same proportions of the current model for each person like arm length etc so it looks like them. Don't change neck or head size or anything. I want a new video for each animated correctly walking too. But only do Tommys first so we know it looks right before doing the others. Is Tommy animated better yet or not?"

- **Order: Tommy finished and approved first**, then the other fifteen the same way. Ronnie and Chloe paused where they were
- Everybody keeps their own proportions: arms, legs, body, **neck and head never changed**
- [x] Tommy standing the way a person stands: shown 30 Dec, waiting for the owner's word
- [x] Tommy walking like a person: a video in the white room (`claude/tommy-walk`): shown 30 Dec, waiting for the owner's word. Arms 12° out (were 52°, real 7°), step 59 cm (50, 72), hips up and down 3.7 cm (6.2, 4.8)
- [ ] Then a body, a natural stand and a walking video for each of the others

On Ronnie's finished body, with his hand circled: "Ronnie's model looks pretty good but the only thing is the hands still look a bit strange the thumb is sticking out a lot and not how a normal hand would not sit like this, compare this with a normal hand too at every angle."

- [x] A relaxed hand (palm to the thigh, thumb beside the first finger), shown against a normal hand from six angles: Ronnie and Tommy (`claude/bodies-two`; method in its docs/characters/hands.md). Waiting for the owner's word; then everybody

"The hands mainly but body parts and joints should only be able to move certain ways, for example they shouldn't be able to bend backwards in unnatural ways. But this should be calculated for body parts as a normal thing across all of the people in the game,"

- [x] One table of how far every real joint bends: `tools/rig/limits.json`, `docs/modes/joints.md`
- [x] Tommy's new stand, walk and hands inside it
- [ ] Every animation and emote checked against it for all sixteen people, and what breaks it mended
- [ ] The limits on for everybody in the game (needs the owner to see it first: it changes how everyone moves)

**Still to do on Tommy's body before the game (30 Dec):** the owner's pick of shoulders (43, 45 or 47 cm); body colour matched to his own skin, not the face's pink (the body came out more tanned); the knees' skin bends 3 cm below the joint (`tools/studio/walk/knees.py` puts it right in the film's copy only); 124,062 triangles, about twice what the game can use; the walk tried with his clothes on.

## 31 December 2026: the walk's right, the body was too long

"I think the reason Tommy looks strange is torso too long, I was wearing the shorts a bit above my waist like around belly button height maybe. Walking looks good though show me some poses Tommy does and different animations like his 8!emotes in new body rig"

- [x] **The walk is approved** (shown on the first body).
- [x] His hips 7.5 cm higher (80 to 87.6 cm off the floor; a man his height: about 89), belly button at 1.00 m, crotch 0.69 to 0.76. Height, head, shoulders, arms, knees, feet and every width as before (`tools/rig/body/hips.py`, claude/tommy-body). Picture sent, waiting for the owner's word.
- [x] His 8 emotes on that body, filmed, with a sheet of poses (`tools/studio/emotes/make.sh`, claude/tommy-emotes). MY BALL with shorts and a T-shirt on. Sent 31 December, waiting for the owner's word.
- Before this body goes in the game: its own `LINES` entry in js/joints.js, the back bending at three joints, the foot holds, the skin weights evened at the armpits (all in tools/studio/emotes/), emotes starting and ending in his new stand (they still use the old one, arms held out), ONE DAY OLDER's right hand onto his waist, the SIX SEVEN "7" clear of his shoulder, shoulder tops that dip with his arms right up, the backs of his knees.
- When his clothes go on: the shorts' waistband sits at his belly button (1.00 m), their hems where they were.
- The other people: their hips came from their clothes the same way. Check each one's hip height against a person of their height before making a body.


## The joints, everybody (31 December)

- [x] Legs, feet, backs, fingers, thumbs: `claude/joints-legs` (pushed). Ordinary moves 1,308 faults to 25 (the most by 7 degrees), other people's guns 267 to 0 on the four looked at. Pictures of kicks, crouching and pints sent. Simulated.
- [ ] Arms, wrists, guns: `claude/joints-arms`.
- [ ] Before it goes in a release, both together: Aidan's left hand (his thumb's in, but torn skin the old pose hid now shows at its base: that hand's skin needs making again); `grips` (25 holds worked out during play, 9 before: must come down); `floppy` (a fall 4.44 cm through the floor, limit 4, now and then on both); `ronniemodel` (fails, not compared with the live game yet). The only clash between the two branches was `flailPose` in js/character.js: arms from one, legs from the other (done on claude/tommy-emotes).

## 31 December: dressed

"Show Tommys walking animation with his normal original clothes on"

- [ ] The same walk in his own overshirt, T-shirt and shorts, on the shorter body (claude/tommy-body, `$S/studio/dressed/`). A film and one picture next to the original.

## 31 December: his arms

(on the older, longer body, from the side) "I think Tommys body proportions seem off, his arms look tiny compared to his body. Is his body too big? I need his arms the same size still as the original model"

- Measured: tip to tip 144.6 cm on both (most people: about their height, 168). But the new arms had come out thinner than the original's: up to a tenth at the elbow, 3% at the forearm. **Put back to the original's thickness** (forearm 25.5 cm round, elbow 25.2, upper arm 31): `arms.py` thicker().
- [ ] Which body beside them: 1 as it was (chest 89 cm round), 2 a bit slimmer (84), 3 slimmer (78). Picture sent; 2 suggested. (Overtaken by the photo, below.)
- "Need to see Tommy with his clothes on in each model, clarify which is the current model size of arms": all three have the game's own arm size; the three bodies dressed, next to the live model ($S/studio/dressed/three.jpg).

## 31 December: the photo to go by

(with a photo of himself standing with a drink; never commit it) "This is the picture to judge his body type and proportions from"

- The photo's camera worked out from what's seen of him (3.05 m away, 1.29 m up, looking 8 degrees down: the first try said 1.6 m and was wrong), then the body stood the same way in it. His height, shoulders, hips, knees and body width land where they are in the photo. **The arms don't: the model's upper arm is 19.3 cm, his at least 24, about 26.** Forearm about right (21.1, about 22.5), hand a little small (14.3, about 16).
- So the main body is now `photo`: body 1 (not slimmed) with arms 26 / 22.5 / 16 cm. This replaces "keep the original's arm size" if the owner says yes to the picture (photo, new arms, arms now). Sent, waiting.
- The original 3D model's arms are short because of how it was made; the other fifteen may be the same. Ask for a photo of each before making their bodies.

"I need the body posed in the exact same way as the photo, keeping proportions etc. keep going until it's perfect, and facing the correct way etc" / "Hand looks big compared to the photo"

- [x] Every joint fitted to the photo, drawn from the photo's own camera (`tools/studio/photo/`). Eyes, mouth, elbow, wrist, fingertips, shoes within about 1 cm. Sheet sent 31 December: photo, model, the model's edge on the photo, the hand close up.
- **The sizes now (they replace 26 / 22.5 / 16): upper arm 27 cm, forearm 24, hand 0.93 of the MakeHuman (CC0) one.** The hand was 15% too broad and like a mitten: it's a new one with knuckles, nails, faint veins.
- Calves 10 to 12% thinner; shorts sit 4 cm lower and wider; sleeves wider, to the elbow; the check woven at its real size (13.4 mm); skin less orange.
- His other arm is behind his mate in the photo: posed by the sleeve, a guess. Head not changed (the game's head is about 6% narrower at the ears). Necklace and sunglasses left off.
- Not done: these sizes in the walking body and the game's clothes. The picture's clothes are shaped for this one pose. Waiting for the owner's yes.

"Fingers and hands look flat they should be curved"

- [x] Cause: the fingers' hinges were the wrong way round in the fitting tool, so they bent slightly backwards (15 to 18 degrees at the middle joint, tips towards the camera). Now + curls towards the palm and can't go the other way: 22 to 39 degrees at the middle joints, three quarters of that at the end joints, tips going away round the cup.
- The hand's shape (`arm.py` shaped()): the back arched from side to side (first finger's knuckle 3.5 mm lower than the middle one's, little finger's 7.5), each finger turned with the arch, fingers 12% longer, the ring and middle ones a little thicker, knuckles 3 mm proud with dips between, veins where his are. **Use this hand in the walking body and the game, never the flat one.**
- A hand doing nothing hangs curled: 16/28/17 degrees at the first finger's three joints up to 27/36/22 at the little one's. For everybody.
- Light from the sky, darker from the grass: even light hid the roundness.
- Sent 31 December: hands (photo, before, now, from above, from the fingertips, the other hand) and the whole of him again.

"Yes and keep these sizes etc" (31 December, to "Shall I build Tommy's walking body with these hands and sizes?")

- **(The arm, hand and calf sizes in this line were turned down later the same day: see the end of the page. The hand's shape and curl, the skin and the hips stand.)** APPROVED: upper arm 27 cm, forearm 24, the hand of `tools/studio/photo/arm.py` at 0.93 (curved, knuckles, veins), calves 10 to 12% thinner, hips 87.6 cm up, head and neck as they are, skin as in the picture, shorts 4 cm lower and wide, boxy overshirt with sleeves to the elbow, check 13.4 mm.
- [x] The body with those arms and hands (`claude/tommy-hands`, `tools/rig/body/tommy.py`, 31 December): one closed skin, 4,900 triangles a hand, beside the approved picture its skin is within 3 to 4% and its shape is the same points. The resting angles 16/28/17 to 27/36/22 are from straight (`relaxed_tommy.json`): the approved picture's other hand had about 20 degrees more at each knuckle, which looks clawed on a man standing. Sheet: $S/studio/body/tommy_new.jpg.
- [ ] His clothes at the photo's width on it (`claude/tommy-body`), then the walking video. Nothing in the game until he's seen it.

"his proportions should be like his original body, this is wrong completely. Arms too long too" (31 December, about the body at the photo's sizes)

- **His sizes are the original model's (`assets/tommy.glb`), nothing else: shoulder to elbow 19.3 cm, elbow to wrist 21.1, wrist to fingertip 14.3, forearm 25/25/19/15.8 round at 15/40/70/95%, upper arm 31/28 at 60/80%, its own calves. The photo is not a judge of size.** The approved hand's shape and curl and his skin stay.
- [x] The body made again so (`tools/rig/body/tommy.py`, `tommy_check.py`): all within 0.7 cm of those round, 0.1 in length; lowest fingertip 82.4 off the floor, the original's 80.5. Bare shoulders lifted up to 2 cm: 40.6 across at 135 up against 42.6 in the original's shirt, whose cloth is about 1.3 all round. The hand is not an even shrink of the approved one (that measured 17.7 cm wrist to fingertip, so it would have gone a fifth thinner, like a doll's): palm 22% shorter, fingers 16%, thickness only 3 to 4%. He hasn't seen it yet. Picture: $S/studio/body/tommy_sizes.jpg. `tommy_new.jpg` still shows the sizes he turned down.

"Make the hands look naturally coming out from the wrist, they looked a bit big otherwise... all fingers... shouldn't cross over weirdly or go into each other." (31 December)

- [x] For everybody's hands (`tools/rig/body/hands.py`): wrist into hand one smooth line with a small bone on the outside; the hand 4% smaller (15.0 to 15.2 cm along its bones, the original 15.3); the knuckles' hinges 7 mm back, under the knuckles, so a fist closes at 80/95/50 with the tips just off the palm; at least 1.3 mm of air between every two fingers hanging, touching at most in a fist (`clearance.py`). Picture: $S/studio/body/tommy_wrist.jpg.

"Also work on Ronnie and Chloe too, and then videos too for them" (31 December)

- [x] Ronnie's walking body (`claude/tommy-hands`, `tools/rig/body/person.py ronnie`): his own head, neck, calves, socks and shoes, Tommy's approved arm and hand at his own size, one tone all over (his own hands' colour in his picture, .556/.268/.177). Whole arm 47.8 cm, the original's own from its shoulder joint to its wrist, with the elbow where a person's is: 26.1 and 21.7 (the game's joint makes the forearm 17.7, under the sleeve). **28.2 and 23.4 on narrower shoulders was made first and was wrong: with both sets of arms hung alike its fingertips were 5 cm lower than the original's.** Shoulder joints 20.2 cm from the middle (the original 22.1, some of it bunched sleeve; the approved look had 18.2). Beside the original: height 180.0 (179.3), forearm 30.5 round (28.8 to 30.6), calf 43.6 and 42.5 (43.3 and 42.7), knuckles 8.0 wide (8.3), wrist 18.7 round (18.8), neck 13.0 wide (13.0). 101,000 triangles, from 159,000. Sheet: $S/studio/body/ronnie_sizes.jpg. Not walked or dressed yet.
- [x] Chloe's (`person.py chloe`), always in a plain high-necked sports vest and cycling shorts, part of the body itself; the build stops if the vest isn't plain. Her close-fitting clothes gave her sizes: waist 31 cm wide where it shows bare, hips 40.4 across, whole arm 49.5 cm (her original 49.4), shoulder joints 16.4 from the middle (16.5), fingertips 69.8 up with arms hung alike (68.8 to 69.1). Hands slimmer than her original's on purpose (7.2 cm at the knuckles, its flat hands 8.6 to 9.1). Her own tattoos and shoes are on; the watch and bracelet aren't. Sheet: $S/studio/body/chloe_sizes.jpg. Not walked or dressed yet. Her skin was redone the same day (31 December): soft and even in the tone between her own face and arms, no hairs, a third of the men's mottling, clean ankles, sharp tattoos.
