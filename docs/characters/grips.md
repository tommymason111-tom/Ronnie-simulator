# How the characters hold things

The owner's ask (2026-12-06): every finger goes properly round whatever's held, as people really hold a pint, a mug, a
doughnut or a hot dog. Nothing inside the thing, nothing floating beside the hand. The palm faces a drink and the
fingers curl round it (not a flat hand under it, palm to the floor). Each thing has its own hold and its own finger
placement.

Code: `js/grips.js` (the holds and the fit), `js/handrig.js` (each scanned hand's digits and skin weights),
`js/rig.js` (`bindDigits`, `digitPose`: the finger bones), `js/hold.js` (the held pose, the bitten side to the mouth).
Tests: `tests/grips.test.mjs`, `tests/heldpose.test.mjs`, `tests/pint.test.mjs` (the squad's pints),
`tests/rig.test.mjs` / `tests/rigdetail.test.mjs` (the hands' skin in every pose).

## The research

**Grasp taxonomies.** Napier (1956) split every hold into *power* (the thing clamped against the palm by the fingers,
the thumb pushing back) and *precision* (pinched between the pads of the fingers and the thumb). Cutkosky (1989)
watched machinists and built the tree of 16 grasps used in robotics (heavy wrap, medium wrap, adducted thumb, light
tool, disc, sphere, tripod, lateral pinch, hook...). Feix et al. (2016, the GRASP taxonomy) merged 14 earlier
taxonomies into 33 grasp types by opposition (palm, pad, side), virtual fingers (Iberall 1997: which digits act as
one), thumb position (abducted or adducted) and power / intermediate / precision. Bullock et al. (2013) counted which
of them people actually use through a day: medium wrap, lateral pinch, the tripod and the precision disc dominate
kitchens. Every hold in the game names its Feix type.

**What the fingers do.**
- Fingers close joint by joint at a fixed ratio, the end joint about two thirds of the middle one (Rijpkema & Girard
  1991), and they move together, not one at a time (Santello et al. 1998: two "synergies" cover most hand shapes).
  Whichever bone meets the surface stops; the joints beyond it keep going and wrap round (GraspIt!'s auto-grasp,
  Miller & Allen 2004).
- Everyday holds use about 61 degrees at the knuckle (MCP), 60 at the middle joint (PIP) and 39 at the end (DIP); the
  thumb 21 at its MCP and 18 at its IP (Hume et al. 1990, functional range of motion).
- The hand opens and shapes itself on the way (Jeannerod 1984): the widest opening comes about two thirds of the way
  through the reach, a little wider than the thing, then closes onto it.
- The palm takes the weight in a power grasp; in a precision grasp it stays off the thing.
- Finger proportions (Buryanov & Kotiuk 2010) and the joints' axes, the "cascade" that points bent fingers towards
  the base of the thumb (Kapandji): `js/handrig.js` FINGER / THUMB.

**Drinking and eating.** Drinking from a glass (Alt Murphy et al. 2006) is reach, grasp, carry to the mouth, drink,
carry back: the glass stays upright on the way and tips only at the lips, by the wrist and elbow, more as it empties.
Food is turned so its uneaten end (or its bitten side) faces the mouth, the hand rising to it.

## Each thing's hold

Hand axes: *a* wrist to fingertips, *w* across the hand to the thumb, *n* out of the palm. Every hold is fitted to
the thing's real mesh (below); this is what each one asks for. ("Close": the finger shuts until it touches; "loose":
it curls short of the thing; "tuck": it folds into the palm; "extend": it stays out.)

### Drinks (upright while held, tipped at the lips)

| Thing | Grasp | Palm | Fingers | Thumb | Drinking |
|---|---|---|---|---|---|
| Pint (85 mm) | large-diameter wrap (Feix 1) | flat on the glass, 42% up | all four round it, together | round the near side, opposing | tipped up to 62 degrees |
| Glass | medium wrap (2) | low on it (30%) | fanned (-5..10 degrees) | wrapped | 58 |
| Can (66 mm, 168 mm tall) | medium wrap (2) | middle of the can | together, round it | round it | 70: swigged |
| Cup | medium wrap | half way up | slightly fanned | wrapped | 50 |
| Soft drink (straw) | medium wrap, low (22%) | on the cup | together | wrapped | 12: sipped, hardly tipped |
| Milkshake | medium wrap, low | on the cup | fanned | wrapped | 12 |
| Lager bottle | small-diameter wrap (3) by the neck (76% up) | on the neck | tight together | wrapped | 85 |
| Cider bottle | medium wrap round the body | on the body | together | wrapped | 80 |
| Spirit glass | medium wrap | on it | three close, little finger loose | wrapped | 78 |
| Wine glass | by the stem (intermediate) | off it | first two round the stem, ring and little loose under the bowl | on the stem | 50 |
| Mug | by the handle | off the mug | first and middle through the handle, ring and little under it against the mug | on top of the handle | 55 |
| Coffee cup | by the handle | off it | first and middle through it, ring tucked, little finger out | on top | 50 |
| Soda gun | medium wrap | on the grip | all four round it | on its buttons | - |
| 2 litre bottle | large wrap | on it | round it | wrapped | 60 |
| Condiment bottle | medium wrap, upside down | on it | round it | wrapped | ready to squeeze |

### Food in a fist (power wraps)

| Thing | Where | Thumb | Eating |
|---|---|---|---|
| Kebab | round the paper, low | wrapped | bitten from the top |
| Ice cream | round the cone, its side flat in the palm (leant 10 degrees) | wrapped | the top to the mouth |
| Fries | round the carton | wrapped | the top |
| Churros | round the cup, the dip pot on the far side | wrapped | the top |
| Burrito, baguette, banana, chocolate bar, pain au chocolat | one end in the fist, along the hand's width | wrapped | the other end |
| Carrot, celery, cucumber | the thick end in the fist | wrapped | the tip |
| Chicken drumstick | by its bone | wrapped | the meat end |
| Broccoli | by the stalk, low, the head above the fist | wrapped | the head |
| Muffin | round its paper case, fingers fanned | wrapped | the top |

### Round things

| Thing | Grasp | Detail |
|---|---|---|
| Apple | power sphere (Feix 11) | palm on it, fingers spread round, thumb opposing |
| Cauliflower | power sphere on the upturned palm | fingers up round it, wide spread |
| Orange | precision sphere (28) | fingertips round it, the palm 12 mm off it |
| Tomato | tripod (14) | thumb, first and middle fingertips; ring and little loose; palm off |
| Pear | precision, from above | three pads round its narrow top |
| Pepper | precision, from above | three pads round its shoulders (its stalk is too small to pinch: the thumb missed it) |
| Brussels sprout | tip pinch | thumb and first finger |
| Cupcake | precision, three pads | fingertips round the case |
| Poop emoji | tip pinch, at arm's length | other fingers out, fanned wide |

### Flat things, pinched (the pads under it, the thumb on top)

| Thing | Grasp | Detail |
|---|---|---|
| Doughnut | palmar pinch, four fingers (Feix 9) | four pads under the ring, thumb on the icing; bitten from the far side |
| Cookie | two-finger pinch | by its edge |
| Waffle | three-finger pinch | by a corner |
| Cinnamon swirl | three-finger pinch | by its edge |
| Croissant | two-finger pinch | by one horn |
| Pizza slice | three-finger pinch | by the crust, the point to the mouth |
| Magazine | four-finger pinch | thumb on the cover, fingers behind |
| Beer mat | lateral (key) pinch (16) | thumb onto the side of the first finger |
| Pretzel | lateral pinch | the others loose |
| Crisps | four-finger pinch | the bag: thumb on the front, fingers behind |
| Dart | tripod, a pen's grip | first and middle pads, thumb |
| Sausage roll | three-finger pinch | by one end |
| Pasty | two-finger pinch | by its crimp (the miner's handle) |
| Banknote | two-finger pinch | by one end, waved |

### Cradled, on the flat of the hand, and the rest

| Thing | Grasp | Detail |
|---|---|---|
| Hot dog, taco, iced bun | cradled along the fingers (intermediate) | fingers up round the far side, thumb on the near side; the end to the mouth |
| Burger | platform (one-handed) | bottom bun on the flat of the fingers, thumb along its side |
| Nuggets, onion rings, pancakes, Chloe's salad bowl, paper plate | platform (Feix 32) | on the palm, fingers spread under it (a waiter's carry) |
| Bat | shakehand grip, slantwise across the palm | first finger along the handle |
| Lidl bag, chair | hook (15) | the handles (or top rail) over the fingers, hanging; thumb at rest |
| Phone | flat in the hand | back on the fingers, thumb free over the screen |
| Fishing rod, spatula, microphone | power wrap round the handle | the head out past the thumb (spatula: thumb along its top) |
| Jug | hook through the handle | four fingers through, thumb on top |
| Tambourine | wrap by the rim | fingers together |

## How it works in the game

- **The hands** (`js/handrig.js`, once per model): each scanned hand is looked at again. The thumb is the lobe on the
  thumb side (a geodesic merge tree from the wrist); the four fingers share out the rest beyond the knuckles by the
  angle they fan out at; each digit gets three joints along its own axis in anatomical proportion, and each segment one
  of the hand's existing skin bones (no new bones). Skin weights are geometric (where a point is along its digit),
  the seams between digits and the palm evened out with their neighbours, then each point's digit share put back on
  that digit's own bones by where it is along it (so a coarse scan's knuckle never goes with its fingertip).
- **The fit** (`fitGrip` in `js/grips.js`, once per character, hand, thing and size, cached): the thing's surface is
  sampled from its own mesh as a signed distance. A power grasp brings it in along the palm's facing until it touches
  (1.5 mm off); a precision grasp shapes the fingers first and brings it onto their pads. Each finger closes joint by
  joint until a bone meets the surface; the thumb is aimed where it can push back, swung from its base with its pad
  turned to it, then bent on until its pad touches. The palm is pulled in again once the fingers have shut (and the
  thumb aimed again if that put it inside). Every check is against the hand's own skin, so nothing ends up inside the
  thing. A try that leaves a finger off the thing or the skin in it is tried again: further along the hand, slid
  across it toward the thumb or the little finger, and from a fully open hand (the scans' own resting curl taken out
  first: some scans hold their fingers half bent); a precision grasp whose pads land far off opens its shape and
  comes in again. The try with the fewest misses wins, skin inside counted worst.
- **Awkward scans** (2.31.275): fingers the scan has bent back (Chloe's, a quarter of a right angle at the knuckle) are
  brought into line with the palm first, and bend that much further. With fewer than two fingers on it, the thing is
  laid on the palm as that hand's palm really lies (the plane most of it and the fingers' roots rest on), or tipped up
  off the wrist (a long thing held by its end otherwise lies back on a thick wrist, Oliver's). A hold kept off the
  palm (an orange in the fingertips) is brought to the touch and then out by that much (the surface's distance is only
  exact close to it, so the old way stopped at the edge of its box). A pinch kept off the pads by the fingers that
  aren't pinching shuts those into the palm; one on fingers curled at rest is shaped from straight fingers. The thumb
  is put on again when pulling the palm in left it off, and the ball of the thumb is never swung through a thin wall
  (a paper cup's) into the hollow behind it.
- **Picking it up**: the hand opens as it reaches (wider than the thing), then each digit closes in turn onto its
  fitted pose. Letting go opens it again.
- **Held**: one fixed pose per item in the hand (the same however it was picked up, never spinning as the camera
  turns, in first person, third person or a headset), drinks kept upright by the wrist and forearm. Carried (standing,
  walking or running) the way people carry a pint: the upper arm hung a touch forward, the elbow bent about square,
  the forearm level in front, hardly swinging (`carry` in `js/gait.js`), so the wrist stays nearly straight; with the
  arm left swinging, keeping the glass upright bent the wrist further sideways than a wrist goes.
- **Eating and drinking**: the hand lifts it to the mouth; a drink tips at the lips, food turns its bitten side to
  them (`biteSide` in `js/foods.js`). For everybody else, the bitten end or the glass's rim is put at the mouth itself, from the
  hand's own side, the elbow wherever an arm can have it (`freeTurn` in `js/grips.js`, then `js/joints.js`).
- **Made beforehand**: working a hold out takes 0.05 to 0.5 s, so nobody's is while people play: each person's holds on every food are in a file
  (`foodHolds`, `tools/hands/foodholds.mjs`; emotes' and idles' things in `all_holds.prep`, `tools/hands/allholds.mjs`). A thing's size goes in the
  file with its hold (`box`): without it the bitten end isn't known and it's held up beside the mouth (Ronnie's fridge, 32 cm off).
- **Food others see eaten is level** (`EATEN`, `level: true`): a hold of its own, fitted to have it level at the mouth, its spec leaned over (`lean`,
  a burger 40 degrees) or turned round (`about`, a hot dog 100) to suit where a real wrist gets to; a doughnut or a cookie held from under, icing up.
- **Everyone**: the squad, punters, remote players, Date Night's cameras, Run the Pub, the BBQ. Old bodies
  (`sessionStorage rs_rig = '0'`, no finger bones) get the simple version: palm turned to the thing, fingers curled by
  the hold's amount, the thing against the palm.

## Tests and numbers

- `tests/grips.test.mjs`: every item and prop in every rigged character's hand (1965 holds), held and at the mouth,
  measured on the character's own skin against the item's own mesh: no skin more than 3 mm inside it; each finger
  that grips, the thumb and a bearing palm within 3 mm of it (or, past its end or round a thin thing, shut against
  the palm or as far as the finger shuts: never left in the air); at least two fingers on it (one for a pinch); the
  palm never facing away from it. Then a walk and a run with a pint in each hand (the hand never off the forearm, the
  wrist's skin never pulled to 2.5 times its size, the glass never off its hold), a hold taken before the hand could
  be fitted (not held: the caller puts it at the hand till it can be), and the squad's pints in the pub. The 2.31.229
  flat hand round a pint fails it: 20.8 to 31.9 mm of hand inside the glass, the palm facing away or side on (Connor
  31.9 mm, Alfie 29.4 mm, Aidan 20.8 mm). Now: nothing inside, the palm 1.5 to 2 mm off it and facing it, every digit
  within 1.5 mm.
- Every hold (2.31.275): 1944 of 1965 right (1927 in 2.31.274); the deepest skin inside anything 4 mm (Ethan's thumb
  tip on a soft drink at his mouth), every other one 3.7 mm or less. Ronnie, Chloe, Connor, Dylan, Ian, Alfie, Aidan W,
  Ben and Tommy hold everything right.
  Walking with two pints the wrist's skin stretches 1.1 to 1.8 times at most (it was up to 2.6 with the arm left
  swinging).
- `tests/heldpose.test.mjs`: the same hold from three ways of picking it up, a full turn of the camera, the bitten
  side facing you.
- `tests/pint.test.mjs`: the squad's pints in their hands, upright, fingers round them; the hand's skin round the
  glass stretched no more than by the same hand's own fist.

## Known limits

The scans' hands are coarse (about 400 triangles a hand) and some have fingers or the thumb joined to the hand by the
skin between them (Alfie's thumb lies along his palm; Aidan's first and middle fingers touch). Wherever the scan
joins two digits, any hand that closes, a fist as much as a grip, stretches the skin between them. The hold never
stretches it more than the character's own fist does, and a resting hand leaves the thumb where the scan has it.

Still wrong (2.31.275, 21 of 1965, all on hands the scan made awkward: fingers half bent at rest, a thumb along the
first finger, knuckles well behind the palm):

- Aidan: a burger, an ice cream, a pain au chocolat at his mouth, a fishing rod, a mic and a spatula with the palm
  3 to 13 mm off them (the ball of his thumb, which lies along his first finger, meets them first); a pretzel with no
  finger on it.
- Lewis: a beer bottle's thumb 6 mm off, a mic's 5 mm.
- Harry: the palm side on to a fishing rod.
- Noah: a burger and a pain au chocolat at his mouth, pancakes: the palm 3.3 to 3.7 mm off.
- Oliver: a chocolate bar at his mouth 3.7 mm into his first finger; an ice cream with the palm side on.
- Ethan: a soft drink at his mouth 4 mm into his thumb.

## Sources

- Napier JR (1956). The prehensile movements of the human hand. *J Bone Joint Surg Br* 38-B(4):902-913.
- Cutkosky MR (1989). On grasp choice, grasp models, and the design of hands for manufacturing tasks. *IEEE Trans
  Robotics and Automation* 5(3):269-279.
- Feix T, Romero J, Schmiedmayer H-B, Dollar AM, Kragic D (2016). The GRASP taxonomy of human grasp types. *IEEE Trans
  Human-Machine Systems* 46(1):66-77.
- Iberall T (1997). Human prehension and dexterous robot hands. *Int J Robotics Research* 16(3):285-299.
- Bullock IM, Zheng JZ, De La Rosa S, Guertler C, Dollar AM (2013). Grasp frequency and usage in daily household and
  machine shop tasks. *IEEE Trans Haptics* 6(3):296-308.
- Rijpkema H, Girard M (1991). Computer animation of knowledge-based human grasping. *SIGGRAPH '91, Computer Graphics*
  25(4):339-348.
- Santello M, Flanders M, Soechting JF (1998). Postural hand synergies for tool use. *J Neurosci* 18(23):10105-10115.
- Miller AT, Allen PK (2004). GraspIt! A versatile simulator for robotic grasping. *IEEE Robotics & Automation
  Magazine* 11(4):110-122.
- Hume MC, Gellman H, McKellop H, Brumfield RH (1990). Functional range of motion of the joints of the hand. *J Hand
  Surg Am* 15(2):240-243.
- Jeannerod M (1984). The timing of natural prehension movements. *J Motor Behavior* 16(3):235-254.
- Alt Murphy M, Sunnerhagen KS, Johnels B, Willén C (2006). Three-dimensional kinematic motion analysis of a daily
  activity drinking from a glass: a pilot study. *J NeuroEng Rehabil* 3:18.
- Buryanov A, Kotiuk V (2010). Proportions of hand segments. *Int J Morphol* 28(3):755-758.
- Kapandji IA. *The Physiology of the Joints*, vol. 1: the upper limb.
