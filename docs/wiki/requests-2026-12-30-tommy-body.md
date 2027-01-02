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

- **APPROVED, don't change without asking: upper arm 27 cm, forearm 24, the hand of `tools/studio/photo/arm.py` at 0.93 (curved, knuckles, veins), calves 10 to 12% thinner, hips 87.6 cm up, head and neck as they are, skin as in the picture, shorts 4 cm lower and wide, boxy overshirt with sleeves to the elbow, check 13.4 mm.**
- [x] The body with those arms and hands, his clothes at the photo's width, the walking video: sent, and TURNED DOWN (below).

## 31 December: back to the original's proportions (this overrules the photo's sizes above)
The walking video in his clothes: "No I said his proportions should be like his original body, this is wrong completely. Arms too long too"
- **The ORIGINAL model (assets/tommy.glb) is the only judge of size, his and everybody's.** The photo is not. Every sheet of anybody has the original's outline drawn over the new one, same scale.
- Shoulder to elbow 19.3 cm, elbow to wrist 21.1, wrist to fingertip 14.3, arms as thick as the original's; calves not thinned; shoulders as wide and as high; the original's shirt (its length, short sleeves, big check) and shorts.
- Kept: the hand's curved shape and curl, the skin, the walk.
- [ ] The body at those sizes (`claude/tommy-hands`), his clothes to the original's outline within 1 cm (`claude/tommy-body`), a standing picture to the owner FIRST, and only then the walking video. (Both made and the video sent 31 December 12:32 UTC: waiting for the owner's word.)

"Make video now" (Tommy) and "Also work on Ronnie and Chloe too, and then videos too for them" (31 December, midday)
- The standing picture isn't waited for any more: straight to Tommy's walking video.
- [x] Ronnie: body at his original's sizes, his own clothes, walking video (sent 31 December 13:41 UTC; the owner, 14:00: "Ronnie looks good").
- [x] Chloe: the same (a sports vest and cycling shorts on her in every working picture). Body, clothes and walking video sent (31 December, about 15:45 UTC): waiting for the word.
- Tommy's video again with his shirt mended, sent 13:52 UTC.
- The other 13: `tools/rig/body/README.md` (on `claude/tommy-hands`) has the steps and checks; not started until the owner has said yes to Tommy and Ronnie.

"Make the hands look naturally coming out from the wrist, they looked a bit big otherwise, and show me all fingers bending and their bend limits too, they shouldn't cross over weirdly or go into eachother" (31 December)
- [x] The wrist runs into the hand as one smooth line, the whole hand 15.3 cm long as the original's (it was 15.9), the knuckle hinges under the knuckles (they were about 1 cm too far forward): `tools/rig/body/hands.py`, for everybody.
- [x] (sent 31 December, `tools/studio/fingers/`) A film of each finger bending to its limit with the angles shown, then side to side, then a fist; every picture measured, nothing going into anything by more than about half a millimetre.

## "Ronnie looks good but Tommys cloths should be bigger, his body is slim but clothes still the exact same size as original body and like picture" (31 December, afternoon)
- **Ronnie is approved** (body, clothes, walk).
- **Tommy's body stays as it is; his clothes get bigger and looser**: never smaller than the original model's, cut like the ones in the owner's photo. So the photo judges the CLOTHES' cut again, and the original model still judges the BODY's sizes.
- [x] Wide sleeves to just above the elbow, front panels as wide as the original's, a boxy shirt sewn new (`tools/studio/dressed/loose.py`), a loose T-shirt, wide shorts, a flat open collar (`claude/tommy-clothes`): walking video sent 14:42 UTC. The owner: "Sure".

## "Sure do all the other models too but more like Ronnie's as that seems better" (31 December, 14:50 UTC)
- **Tommy, Ronnie approved. The other 13 to be made RONNIE's way**: a natural body at the original's sizes, the original's own clothes cut off it, smooth over the shoulders (not sewn new like Tommy's shirt). Body, clothes, walking video, each checked against the original.
- [x] Connor, Noah, Dylan, Ethan, Alfie (`claude/bodies-a`): all walking films sent by 31 December 21:55 UTC
- [x] Lewis, Aidan W, Harry, Oliver (`claude/bodies-b`): all walking films sent
- [x] Ian, Aidan, Ben, Joe (`claude/bodies-c`): all walking films sent by 31 December 21:53 UTC. **All 16 have now been made and shown.**
- The joined tools are on `claude/bodies`. Not in the game until the owner says so.

## 31 December, 16:00 UTC: shoulders (about Connor's, Lewis's and Ian's first pictures)
"Good but I think should sort of keep some broadness in the shoulders because it looks like Lewis and Ian are now not as broad as before now, but make it look natural like the new version"
- Measured over the sleeves, front view, three quarters of the way up: Lewis 65.3 cm on the original, 54.5 new; Ian 68.7, 57; Connor 66.8, 60.8; Ronnie (approved) 64.4, 57.
- The rule from now on, for all 13: about HALF of that given back (Lewis 60 to 61, Ian 62 to 63, Connor 63 to 64), from a broader frame and fuller shoulders, never puffed cloth. Arm length, neck, head, waist unchanged. Ronnie, Tommy and Chloe stay as approved (Tommy and Chloe since changed, below) or sent unless the owner says.

## 31 December, about 16:15 UTC: "Yes Ian looks good do same for other and also Tommy and Lewis / Chloe is a tiny bit slimmer"
- **Ian's shoulders are approved**; the same rule for all the others, Lewis and Tommy.
- Tommy: 3 cm more across the shoulders (47 to 50), his neck, waist and arms unchanged (he said earlier "not this broad, neck is also way too wide").
- Chloe: read as "make her a tiny bit slimmer" (3 to 4%). Ronnie wasn't mentioned: stays as approved.
- [x] Lewis broader: picture and walking video sent (16:20, 16:34 UTC). [x] Tommy broader: picture sent (16:31 UTC), walking video sent (about 17:00). [x] Chloe slimmer: picture sent, film being made. [x] Ian's film sent; [x] Connor's film sent (about 16:58).

## "I also need you to re animate the main 4 emotes like back back so they look better and more human like, understanding arms should move normally and not distort at all" (31 December)
- The four everybody has: MIDDLE FINGER, THE GRIDDY, BACKFLIP ("back back" read as backflip), SIX SEVEN. For everybody.
- On `claude/emotes` (`js/emotekit/shared.js`, `moves.js`, `flipdata.js`; `docs/WHERE.md` there). A before-and-after video to the owner first; not live until they say so.
- [x] The four made again, before-and-after video on the old bodies sent (16:51 UTC).

## 31 December, 16:53 UTC, about that video: fingers, hands, idle arms
"Fingers need to bend properly too and be together when needed, like for the middle fingers the other fingers should bend back properly and tuck in more but not overlap." / "Some of the hands seem to be random sausage/stick like fingers hanging out of the hand so this should be improved to not be like this and more natural like normal hands" / "In the new animations it looks like the idle hands still hang to the sides which is wrong"
- The hands in the game today are tubes hinged at the web (torn on Tommy, Lewis, Ian), so no pose of them looks right. The new bodies' hands (approved the same day) are the answer, not a repair of the old ones: the four emotes are now shown on the new bodies.
- A proper fist for that hand (`tools/studio/emotes/fist.py`, `claude/emotes`): knuckles 83 to 85 degrees, middle joints 95 to 103, fingertips in the palm, fingers side by side, thumb across. Close-ups of Ronnie, Tommy, Lewis before and now sent about 17:20 UTC.
- Idle: arms by the sides, slight elbow bend, palms to the thighs, fingers loosely curled, wrists straight.
- [x] The film of five people (Ronnie, Lewis, Ian, Connor, Chloe) doing the four emotes sent about 18:03 UTC, the fist coiled tighter first (no daylight through it: `daylight.py`). Not in the game until the owner says so.
- [ ] Tommy's four, once his original clothes are on.
- [x] Noah's walking video sent about 18:04 UTC (6 of 16).

## 31 December, about 17:43 UTC: "Tommys new clothes look unrealistic, it needs to be exactly as it was before, update this until perfect too"
- **Overrules** the sewn-new overshirt (`loose.py`) and the photo as the judge of his clothes. The ORIGINAL model's own clothes, surface and picture, at their original size, on the new (broader) body: small dark check, creases, rolled sleeves, soft collar, the T-shirt's longer hem, the denim shorts. Only what's torn in the original is mended.
- Still in force: clothes stay the original's size on the slimmer body ("clothes still the exact same size as original body").
- [ ] Picture (original next to new, close-ups), then the walking video: `claude/bodies-b`.

- [x] First picture sent about 18:17 UTC (`tommy_original_clothes.jpg`): turned down, see next.

## 31 December, 18:12 to 18:24 UTC: fingers, Tommy's clothes again
"The fingers seem quite long, I need these adjusted by the height of the character."
- Measured: middle finger, knuckle to tip, was 5.6 to 6.5% of their height (a real one about 5.2%). Now 5.1% for everybody, palm 5.5% at most (`tools/rig/body/fingers.py`, `claude/emotes`; on a finished model, in seconds). Tommy: `.047 .046`. Not longer for anybody.
- [ ] Before and now to the owner; the emotes' and later walking videos with these.
"No I mean Tommys old old original body, if you don't have this then use the previous one with the shirt you made because this current one with the ruffeled sleeves look bad", then a picture of today's model (`assets/tommy.glb`) with its arms straight out: "This model clothes seem the best", "So use this".
- **What holds:** the clothes of today's model AS THEY LOOK ARMS OUT: straight flat short sleeves, collar, open check shirt, white T-shirt, light denim shorts. The ruffled, rolled sleeves were never his clothes, only what the bones do to that sleeve when the arm comes down. The sleeve must hang flat with his arms by his sides.
- The older model (10 November to 13 December: navy shorts, `git show 257571daf:assets/squad/tommy_rig.glb`) was shown to him at 18:22; he picked today's.
- [ ] Picture, then the walking video.
- "This model clothes seem the best", "So use this" (that picture's clothes): the picture with them on the new body, sleeves flat, sent about 18:55 UTC. [x] Walking film sent about 19:58 UTC. [x] Second film sent about 20:35 (the shorts came through the T-shirt's hem as a leg lifted: put right). [ ] The owner's word on it.
- Aidan's walking film sent about 19:03 UTC (7 of 16 filmed). Aidan W's and Dylan's about 19:58 Oliver's and Harry's about 20:20 (12 of 16). Pictures right and films coming: Ben, Ethan. Still to make: Alfie, Joe. `tools/rig/body/under.py` (`claude/emotes`): last step on every finished model, skin under the clothes left out so nothing comes through.

## Fingers by height, everybody (31 December, about 21:00 UTC)
- [x] Everybody finished so far has a middle finger of 5.10% of their height and a palm of 5.5% at most (Tommy 4.7% / 4.1%, from his own original). Before-and-now picture of eight people's hands sent about 21:00.
- The first `fingers.py` left the LEFT palm behind when a palm was shortened: a crack across the left knuckles (Connor, Noah, Aidan W badly; Aidan, Harry, Lewis slightly), so it can be seen in films sent before 21:00. Mended on `claude/bodies-b` 2fc148052 and `claude/emotes` ce728b8b4: it now stops if the two hands don't match.
- The finished model of each person is `<who>_dressed_f.glb` (Tommy, Ben: `<who>_dressed.glb`), then `under.py`. The walking films of the first eight show the older, longer fingers.
- [x] Alfie, Joe (31 December 21:55 UTC: walking films sent, all 16 done). [x] The four emotes filmed again on these hands, all 16 side by side in one film: sent 31 December 22:01 UTC. [ ] The owner's word on the emotes, and on putting the new bodies in the game.
- The emotes' film page: an open mouth's inside has to be drawn from both sides, or the white room shows through it as odd teeth (the models and the game are fine). What's worn under a white T-shirt is white (`tools/rig/body/lining.py`, Chloe: use `chloe_dressed_g.glb`; Ronnie's sleeves had the same dark plug, `ronnie_dressed_g.glb`, made with `164,186,202 plug`). The neck's root is drawn in under a collar too (`under.py`). All on `claude/emotes` 629e111c0.
- 2027-01-02, on the sheet of all sixteen base bodies: "Most look good but joes neck looks too long, bring his shoulders up or head down": BODIES 4, claude/joe-neck, his base body and his body in the game. (The rule that head and neck never change gives way for Joe.)
- 2027-01-02, in BODIES 4's chat: Ian, Connor, Oliver, Aidan W, Aidan and Ethan heavier, Noah heaviest, Harry skinny, on the base bodies; shoulders with the arms up left broad. Whether the bodies in the game get those builds too: asked, not answered.
