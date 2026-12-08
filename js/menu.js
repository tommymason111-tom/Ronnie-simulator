// the game's version (bump this with each release)
var GAME_VERSION = '2.31.323';
// when each update came out (UK time)
var GAME_WHEN = {'2.31.86': '2026-12-05T02:00', '2.31.85': '2026-12-05T00:00', '2.31.84': '2026-12-04T22:00', '2.31.83': '2026-12-04T20:00', '2.31.82': '2026-12-04T18:00', '2.31.81': '2026-12-04T16:00', '2.31.80': '2026-12-04T14:00', '2.31.79': '2026-12-04T12:00', '2.31.78': '2026-12-03T23:00', '2.31.77': '2026-12-03T21:00', '2.31.76': '2026-12-03T19:00', '2.31.75': '2026-12-03T17:00', '2.31.74': '2026-12-03T15:00', '2.31.73': '2026-12-03T13:00', '2.31.72': '2026-12-03T11:00', '2.31.71': '2026-12-03T09:00', '2.31.70': '2026-12-03T07:00', '2.31.69': '2026-12-03T05:00', '2.31.68': '2026-12-03T04:00', '2.31.67': '2026-12-03T02:00', '2.31.66': '2026-12-02T23:30', '2.31.65': '2026-12-02T22:00', '2.31.64': '2026-12-02T18:00', '2.31.63': '2026-12-02T16:00', '2.31.62': '2026-12-02T14:00', '2.31.61': '2026-12-02T10:00', '2.31.60': '2026-12-02T02:00', '2.31.59': '2026-12-01T20:00', '2.31.58': '2026-12-01T16:00', '2.31.57': '2026-12-01T13:00', '2.31.56': '2026-11-30T05:00', '2.31.55': '2026-11-30T03:00', '2.31.54': '2026-11-30T02:00', '2.31.53': '2026-11-30T01:00', '2.31.52': '2026-11-30T00:00', '2.31.51': '2026-11-29T23:00', '2.31.50': '2026-11-29T20:00', '2.31.49': '2026-11-29T18:00', '2.31.48': '2026-11-25T10:00', '2.31.47': '2026-11-25T08:00', '2.31.46': '2026-11-25T03:00', '2.31.45': '2026-11-25T02:00', '2.31.44': '2026-11-25T01:00', '2.31.43': '2026-11-25T00:30', '2.31.42': '2026-11-24T23:00', '2.31.41': '2026-11-24T21:30', '2.31.40': '2026-11-24T19:30', '2.31.39': '2026-11-24T11:30', '2.31.38': '2026-11-26T21:00', '2.31.37': '2026-11-26T11:00', '2.31.36': '2026-11-26T10:00', '2.31.35': '2026-11-26T07:00', '2.31.34': '2026-11-26T04:00', '2.31.33': '2026-11-26T01:00', '2.31.32': '2026-11-25T23:30', '2.31.31': '2026-11-25T22:00', '2.31.30': '2026-11-25T21:00', '2.31.29': '2026-11-25T19:00', '2.31.28': '2026-11-25T17:30', '2.31.27': '2026-11-25T16:30', '2.31.26': '2026-11-25T16:00', '2.31.25': '2026-11-25T10:00', '2.31.24': '2026-11-24T21:00', '2.31.23': '2026-11-24T18:00', '2.31.22': '2026-11-24T14:00', '2.31.21': '2026-11-24T10:00', '2.31.20': '2026-11-23T22:00', '2.31.19': '2026-11-23T19:00', '2.31.18': '2026-11-23T17:00', '2.31.17': '2026-11-23T15:00', '2.31.16': '2026-11-23T13:30', '2.31.15': '2026-11-23T12:00', '2.31.14': '2026-11-23T10:30', '2.31.13': '2026-11-23T09:00', '2.31.12': '2026-11-23T05:30', '2.31.11': '2026-11-23T04:30', '2.31.10': '2026-11-23T03:00', '2.31.9': '2026-11-23T01:30', '2.31.8': '2026-11-23T00:30', '2.31.7': '2026-11-22T22:30', '2.31.6': '2026-11-22T21:30', '2.31.5': '2026-11-22T20:30', '2.31.4': '2026-11-22T19:30', '2.31.3': '2026-11-22T18:30', '2.31.2': '2026-11-22T17:00', '2.31.1': '2026-11-22T15:00', '2.31.0': '2026-11-22T13:00', '2.30.1': '2026-11-22T10:00', '2.30.0': '2026-11-22T08:00', '2.29.2': '2026-11-22T05:00', '2.29.1': '2026-11-22T03:00', '2.29.0': '2026-11-22T01:00', '2.28.2': '2026-11-21T21:00', '2.28.1': '2026-11-21T20:00', '2.28.0': '2026-11-21T19:00', '2.27.11': '2026-11-21T17:00', '2.27.10': '2026-11-21T16:00', '2.27.9': '2026-11-21T14:30', '2.27.8': '2026-11-21T14:00', '2.27.7': '2026-11-21T12:00', '2.27.6': '2026-11-20T21:00', '2.27.5': '2026-11-20T17:30', '2.27.4': '2026-11-20T16:00', '2.27.3': '2026-11-20T12:00', '2.27.2': '2026-11-20T09:00', '2.27.1': '2026-11-20T03:00', '2.27.0': '2026-11-20T01:00', '2.26.2': '2026-11-19T23:00', '2.26.1': '2026-11-19T22:30', '2.26.0': '2026-11-19T22:00', '2.25.1': '2026-11-19T21:30', '2.25.0': '2026-11-19T21:00', '2.24.9': '2026-11-19T18:00', '2.24.8': '2026-11-19T17:00', '2.24.7': '2026-11-19T16:00', '2.24.6': '2026-11-19T14:00', '2.24.5': '2026-11-19T12:00', '2.24.4': '2026-11-19T04:00', '2.24.3': '2026-11-19T03:00', '2.24.2': '2026-11-19T02:00', '2.24.1': '2026-11-19T01:00', '2.24.0': '2026-11-19T00:00', '2.23.9': '2026-11-18T23:00', '2.23.8': '2026-11-18T22:00', '2.23.7': '2026-11-18T21:00', '2.23.6': '2026-11-18T20:00', '2.23.5': '2026-11-18T19:00', '2.23.4': '2026-11-18T17:00', '2.23.3': '2026-11-18T16:00', '2.23.2': '2026-11-18T15:00', '2.23.1': '2026-11-18T14:00', '2.23.0': '2026-11-18T10:00', '2.22.33': '2026-11-18T01:00', '2.22.32': '2026-11-18T00:00', '2.22.31': '2026-11-17T23:00', '2.22.30': '2026-11-17T22:00', '2.22.29': '2026-11-17T21:00', '2.22.28': '2026-11-17T20:00', '2.22.27': '2026-11-17T19:00', '2.22.26': '2026-11-17T18:00', '2.22.25': '2026-11-17T17:00', '2.22.24': '2026-11-17T16:00', '2.22.23': '2026-11-17T14:00', '2.22.17': '2026-11-17T02:30', '2.22.16': '2026-11-17T00:30', '2.22.15': '2026-11-16T22:00', '2.22.14': '2026-11-16T20:30', '2.22.13': '2026-11-16T19:30', '2.22.12': '2026-11-16T18:00', '2.22.11': '2026-11-16T16:20', '2.22.10': '2026-11-16T15:40', '2.22.9': '2026-11-16T15:00', '2.22.8': '2026-11-16T13:40', '2.22.7': '2026-11-16T12:30', '2.22.6': '2026-11-16T09:30', '2.22.5': '2026-11-16T07:15', '2.22.4': '2026-11-16T03:45', '2.22.3': '2026-11-16T03:00', '2.17.0': '2026-11-15T23:59', '2.16.1': '2026-11-15T23:55', '2.16.0': '2026-11-15T23:30', '2.15.0': '2026-11-15T21:30', '2.14.0': '2026-11-15T20:24', '2.13.0': '2026-11-15T19:42', '2.12.0': '2026-11-15T19:05', '2.11.0': '2026-11-15T17:55', '2.10.0': '2026-11-15T17:10', '1.4.0': '2026-11-14T18:10', '1.5.0': '2026-11-14T19:04', '1.5.1': '2026-11-14T19:28', '1.5.2': '2026-11-14T19:32', '1.5.3': '2026-11-14T19:36', '1.5.4': '2026-11-14T19:46', '1.5.5': '2026-11-14T19:59', '1.5.6': '2026-11-14T21:33', '1.5.7': '2026-11-14T21:42', '1.5.8': '2026-11-14T22:20', '1.5.9': '2026-11-14T23:17', '1.6.0': '2026-11-15T08:50', '1.6.1': '2026-11-15T08:56', '1.6.2': '2026-11-15T08:57', '1.6.3': '2026-11-15T09:04', '1.6.4': '2026-11-15T09:06', '1.6.5': '2026-11-15T09:08', '1.6.6': '2026-11-15T09:10', '1.7.0': '2026-11-15T09:44', '1.7.1': '2026-11-15T09:50', '1.7.2': '2026-11-15T09:53', '1.7.3': '2026-11-15T10:00', '1.7.4': '2026-11-15T10:02', '1.8.0': '2026-11-15T11:15', '1.8.1': '2026-11-15T11:33', '1.8.2': '2026-11-15T11:39', '1.8.3': '2026-11-15T11:43', '1.8.4': '2026-11-15T11:47', '1.8.5': '2026-11-15T11:52', '1.8.6': '2026-11-15T11:53', '1.9.0': '2026-11-15T12:24', '1.9.1': '2026-11-15T12:25', '2.0.0': '2026-11-15T13:53', '2.0.1': '2026-11-15T14:11', '2.0.2': '2026-11-15T14:15', '2.1.0': '2026-11-15T14:21', '2.2.0': '2026-11-15T14:33', '2.9.0': '2026-11-15T16:54', '2.8.0': '2026-11-15T16:45', '2.7.0': '2026-11-15T16:34', '2.6.3': '2026-11-15T16:15', '2.6.2': '2026-11-15T16:15', '2.6.1': '2026-11-15T16:00', '2.6.0': '2026-11-15T15:54', '2.5.3': '2026-11-15T15:48', '2.5.2': '2026-11-15T15:46', '2.5.1': '2026-11-15T15:43', '2.5.0': '2026-11-15T15:42', '2.4.4': '2026-11-15T15:17', '2.4.3': '2026-11-15T15:15', '2.4.2': '2026-11-15T15:13', '2.4.1': '2026-11-15T15:10', '2.4.0': '2026-11-15T15:04', '2.3.0': '2026-11-15T14:44'};
// what's new (newest first) — shown under the settings cog
var GAME_UPDATES = [
  ['2.31.323', ["Dylan's other three emotes, redone. BLOWING BUBBLES: in his West Ham scarf (claret and sky-blue bars, WEST HAM down both ends, fringes), a tub of bubble mix in one hand and the wand in the other: he dips the ring in the mix, lifts it to his lips and blows a stream of real-looking soap bubbles (clear, rainbow round the rim, the light on them) that drift up and away, then they all pop and the ground's LED scoreboard flickers on over his head: WEST HAM 0-3, FULL TIME. OOMPA LOOMPA: orange all over (his hands too now) and green-haired, in baggy white dungarees gathered under the knee (bib, pocket, buttons, straps over his shoulders) over a brown top, stamping on the beat. ACL EXPLOSION: his knee swells up shiny and tight, then BANG: his own lower leg flies off, tumbles and bounces across the floor (the same throw on every screen), and the stump stays on his knee as he hops and goes over."]],
  ['2.31.322', ["Connor's emotes, redone. YNWA SCARF: a knitted red-and-white bar scarf (the words knitted in, white-and-red fringes) held up between his fists, pulled taut, the ends swinging as he sways with the Kop. MY ROUND: two pints, each with the whole hand round it (fingers and thumb on the glass, nothing through it); they clink glass on glass, he has a long pull with the rim on his lip and the pint going down, AAAH, and holds the other one out to you. IRISH JIG: arms dead straight, hop-steps, high kicks, a leap with a split, a heel click and a rally of taps, a thud on every landing, his feet on the floor. THE SLIP: the real 2014 kit over his clothes (Standard Chartered, the crest, GERRARD and the 8 on the back, the armband, red socks), a proper ball, and Demba Ba in Chelsea blue taking it on and slotting it into a full goal with a net, set up behind him where there's room (never in a wall)."]],
  ['2.31.321', ["Dylan's DON'T LOOK BACK, remade: a real handheld wireless mic (a woven ball grille with the foam showing through, a ring, a matte handle with its badge, the on/off switch and its little green light) held in a proper fist, its grille 6-8 cm off his lips and pointed at them all the way through the song, wherever his head goes. He pulls on Liam's olive parka (zip, flap pockets, a mod target on the back) and round gold shades that sit on his nose with the arms over his ears; the mic comes up from his chest at the start and goes back down at the end. The same mic and shades in his Oasis attack, where he no longer leans into the stand's mic."]],
  ['2.31.320', ["Ian's emotes, redone. GONE FISHING: a proper spinning rod (cork handle, a Shimano reel that winds, guides, a bending blank) that he draws out like a telescope, casts over his shoulder with both hands and holds at his hip; the float flies out, plops and is wound back in, a wake behind it. Under a low ceiling he casts sidearm instead of through it", "THE BIG CATCH: he fights it with the butt in his belly, winding as the rod comes down, heaves, and a soggy old boot with weed on it flies over his head and lands at his feet. A hand over his face", "BURGER FLIP: a Weber kettle barbecue with glowing coals, burgers and sausages; he slides the spatula under, flips them in the air and presses them down, smoke and all", "SHOUTING ABUSE: a rolled-up Canvey Island matchday programme shaken at the ref, finger jabbing, steam out of his ears at the end", "Every held thing now sits right in his closed hand, and nothing lands in a wall or the furniture"]],
  ['2.31.319', ["Aidan W's emotes, redone. THE KNEE: proper underarm crutches (padded tops in his armpits, his hands on the grips) and a blue hinged brace on his bad knee; one crutch slips out from under him, he lets go and goes over backwards, the crutches clatter down either side, and he lies there curled up with both hands round the knee.", "BEARD GROWTH: his own gingery beard grows out of his face (round his jaw and chin, the moustache, up to his sideburns, never over his lips), then a long bushy one off his chin, down over his chest and belly (however big the belly's got) as he strokes it; then fists on hips to admire it.", "TROPHY CABINET: a tall glass cabinet (THFC TROPHIES on top) that fits on the screen; he opens it to a puff of dust, cobwebs and one little cup from 2008; a tumbleweed rolls out past him, and he shrugs.", "OUR YEAR: a real knitted bar scarf, held up over his head and sagging between his hands with the ends hanging down; then the arms drop, one hand lets go and it trails on the floor."]],
  ['2.31.318', ["Chloe's emotes, redone: UCL EARS has her cupping her ears as they grow into giant proper ears (her own skin colour, every fold), standing out like the trophy's handles, then hands on hips as they flap.", "WAGAMAMA SPECIAL: a real ramen bowl (noodles, katsu, soft egg, spring onion, nori, the red wagamama label) and chopsticks: four mouthfuls, the noodles slurped up off the sticks.", "COUNTING CALORIES: a little spiral notebook and a pink pen; each line appears as she writes it, Ronnie's is a line going up off the page, then she turns it round to show you.", "CHESTER! runs in (from whichever side has room: never through a wall), leaps up into her arms and gets held up by her face, then licks it. Every Chloe in the room shares the same props."]],
  ['2.31.317', ["Harry's emotes, redone: HARRY'S VAN finds a proper spot near him to park (never in a wall or the furniture; behind or beside him, where you can see it), drives in along whatever road there is or turns up in a puff of smoke, and his five kids run round the tables to it, climb in and wave from the bench. Somewhere with no room at all, you hear it outside and the kids vanish off to it", "SWIPE RIGHT: the phone lies flat on his palm with the screen to his face, his finger swipes each card, and at the match he turns it round to show you", "TOUCHDOWN: the ball sits in his hand properly, then lands, bounces and rolls along the floor (never through it)", "ON A DATE and the van's kids keep their feet on the floor, raised floors too"]],
  ['2.31.316', ["Oliver's LIDL SECURITY emote, remade: he pulls on a proper fitted hi-vis vest (SECURITY across the back and on the chest, reflective bands, a Lidl patch), with his made-up door licence in an armband, a radio on his hip and its speaker-mic on a coiled lead. He unclips the mic, talks into it, scans the room and points at you. It all comes off cleanly when the emote ends, is cancelled or he gets knocked down"]],
  ['2.31.315', ["Ethan's emotes, redone: FIFA RAGE has a proper white games controller (sticks, buttons, the touch pad) in both hands, thumbs going, until it goes up over his head and gets slammed down on the floor, bounces and skids, and he stands there with his hands on his head.", "PEPSI MAX PILE: a proper Pepsi Max can down in one (his head going back as it tips), crushed in his fist, then lobbed onto a pyramid of empties by his foot.", "BARGAIN BUCKET: a striped KFC bucket on his palm, piled with fried chicken; he eats them one by one (you can see the bites), flicks the bones onto the floor and licks his fingers at the end.", "HALA MADRID: the scarf over his head, then the big-eared cup lifted as high as he can reach, with confetti.", "Every Ethan in the room shares the same props now, so a room full of them uses no more memory than one."]],
  ['2.31.314', ["Ben's emotes, redone: TO TURKEY! brings a proper Turkish Airlines plane (TURKISH AIRLINES down both sides, the red tail with the bird, engines, wheels and a huge Turkish flag down the back) with the steps down to the door; he turns, heads for the steps and vanishes in a puff, then comes back two weeks later with his new hairline", "NEW HAIRLINE: he holds up a pink hand mirror, runs a finger along his brand new hairline (fresh grafts and all) and runs his hand back through his hair", "MY BACK: a tweed flat cap that fits his head, a proper walking stick that goes down on the floor with every step, and his hand on the small of his back", "HAIR IN THE WIND: a gust takes his grafts one by one and his hair goes with them (bald on top), hands on his head, then he's off chasing them", "A room full of Bens costs no more memory than one: every prop in his emotes is shared"]],
  ['2.31.313', ["Aidan O's emotes, redone: in 3AM KEBAB his arm brings a proper doner (toasted pitta, meat, salad, chilli and garlic sauce, in KEBAB HOUSE paper) right up to his mouth for each bite, with chips on a tray in his other hand, a drip of chilli sauce on his top and the kebab held up like a trophy at the end", "Every pint Aidan drinks (GUINNESS DREAM, SPLIT THE G, JUST THE ONE) now meets his lips properly whatever his head is doing, the Guinness moustache sits on his top lip where you can see it, and the big golden pint in SPLIT THE G floats beside him (he points at it) instead of in front of him", "JUST THE ONE: his free arm swings loose and goes out for balance on each stagger instead of sticking out like a wing", "Pints use less memory: every pint's foam shares one shape"]],
  ['2.31.312', ["Loading screens: on tablets, phones on their side and computers the street now carries on either side of the place (more houses, shops and pavement) instead of fading out at the edges", "The drawn people's arms have the same thin ink line as the rest of them (no more chunky black outlines)", "The people standing about on the loading screens (waving, chatting, Lewis polishing the car) move as smoothly as the ones walking past: no more stuttering"]],
  ['2.31.311', ["Behind the scenes: the emote test now waits for the camera to finish swinging back before checking your own head is hidden again (the game was already right)"]],
  ['2.31.310', ["Smoother in big rooms: when lots of people start emotes at the same moment the game no longer stutters (everyone's props and hands are got ready beforehand)", "Smoother for the first minute after loading: far-away food is worked out about three times faster, so it stops taking a slice of every frame much sooner"]],
  ['2.31.309', ["Prop Hunt and Imposter: a phone whose connection drops for a moment mid-round catches up once it is back: who has been found, who is dead, bodies, a meeting and its votes (it used to show the found still hiding and the dead still walking about until the next round)"]],
  ['2.31.308', ["Rooms of 20: every screen that lists the players fits all twenty, phone upright or on its side", "Search & Destroy: the scoreboard shows both teams of ten without running off the screen (on its side it sits under the corner buttons, clear of the controls), and the end screen puts the teams side by side", "Prop Hunt: with more than ten players the round scores go into two columns, and the final card into three columns of tickets", "Boss Fight: the team row shows everyone (a face each with their hearts), and the receipt's team damage lists all twenty", "Ranked eat-off: the ladder shows the top five and you; the receipt puts a long list into two columns", "Search & Destroy in a room: the READY card for a new game no longer sits under the gun shop (on an upright phone the shop covered START and CANCEL)"]],
  ['2.31.307', ["Search & Destroy: a phone back online on the final scoreboard keeps it (it no longer asks the host to catch up once the match is over)"]],
  ['2.31.306', ["Search & Destroy: when the host's connection drops mid-round, the match carries on with the next host, and the old host's phone catches up once it is back (it used to keep the round as it last saw it)"]],
  ['2.31.305', ["Search & Destroy: a phone whose connection drops for a moment mid-round catches up once it is back: who is out, the score, the bomb (it used to show the dead still standing and a wrong scoreboard for the rest of the match, and let you play on when the room had you out for the round)"]],
  ['2.31.304', ["Search & Destroy with more than 16 players: everyone is dealt in now (in a room of 20 the last four to join used to sit the whole match out)"]],
  ['2.31.303', ["Search & Destroy: a new heavy gun, the RPG (ROCKET PROPELLED GRAVY): one rocket in the tube, two spare, a big splash that fades with distance and a slow reload"]],
  ['2.31.302', ["Search & Destroy: name tags are clear now: your team-mates are always blue and the enemy always red, whichever team you're on"]],
  ['2.31.301', ["Developer mode's test room: the fake players take less of the host phone's time (each reads only the messages it acts on, and where the others are a few times a second, not every message of a 20-player room)", "Developer mode: an update found while the test room is opening is put on with the next game (on a slow phone the room used to open empty, or land on the title screen)"]],
  ['2.31.300', ["Rooms of up to 20: a phone whose connection drops for a moment just as Search & Destroy starts now joins the room's game once it's back (it used to play the whole match on its own against bots).", "Less for every phone to take in with a big room: Search & Destroy hits go to the host alone (a room of 20 shooting sent every one to everyone), a room of more than ten sends where everyone is 15 times a second instead of 20, and the host no longer sends updates with nothing in them.", "Developer mode: the fake players stay in the test room while you sit in the lobby (they all left after a minute), and one that drops out comes straight back."]],
  ['2.31.299', ["Multiplayer: changing the game no longer leaves people lying on the floor. Anyone shot dead in Search & Destroy stayed a ragdoll on the floor in the next game (THE WHOLE SQUAD), with a red IMPOSTER tag over them: everyone stands up in the new game, with their own tag", "Imposter: starting another game while the kill replay was playing no longer leaves everyone in it hidden"]],
  ['2.31.298', ["Dylan's mic is fixed: it's on its stand with the head right at his lips (it was leaning away from his face) in his DON'T LOOK BACK emote, and joined to its pole in his Oasis attack", "Tommy's final ball and Noah's tackle: you stand still and face them from the moment they're announced until they land and you're up (you could walk about with your back to them)"]],
  ['2.31.297', ["No more WHIFF! when you swing at someone who's attacking you: no word, no whoosh (they still can't be hit while they're at it)"]],
  ['2.31.296', ["Imposter: a name is never shown through a wall (it would give away where everyone is), and the end card's suspects list fits 20 players."]],
  ['2.31.295', ["Imposter: every living player's username is over their head again, in their own colour (never the role), no power-ups in Imposter at all, and the vote screen and the end card fit up to 20 players."]],
  ['2.31.294', ["Search & Destroy: everyone else's hands stay on their gun while they walk, run and turn (running, a bot's hand was a few centimetres off it, and up to half a metre as it went into a sprint). The gun swings into and out of the sprint carry smoothly instead of jumping, a hit no longer knocks the hands off it, and a gun no longer hangs in the air while its owner gets up at the start of a round.", "Falls look smoother: a body falling or knocked over no longer judders, and its belly and chest no longer shake with it.", "A throwing hand opens as it lets go (Connor's fingers no longer fold inside out), and Tommy's sleeve no longer folds when he lifts food to his mouth."]],
  ['2.31.293', ["Rooms hold 20 players now (was 12). The host can set MAX PLAYERS to 16 or 20 in the room options", "Twenty colours, one per player, so everyone's still told apart", "A room of more than 12: the lobby shows four smaller cards a row so all twenty fit on a phone; the voice chat list shows faces only, two a row; the room list scrolls", "Search & Destroy is 10 v 10; Prop Hunt has up to 5 seekers; Imposter with TWO IMPOSTERS has three in a room of 14 or more", "Everyone gets their own spot at the start of every game (behind the bar in Run the Pub, round the bell in Imposter, at the Boss Fight and Prop Hunt): nobody starts inside anyone else", "Ranked Eat-Off: 2 to 20 players", "Developer mode: up to 19 fake players"]],
  ['2.31.292', ["Multiplayer: if your phone closes the game while it loads into a room's game (an iPhone running out of memory), or the level breaks as it's built, you go straight back into the room and its game, behind the loading screen. You used to be put out of the room just as the loading bar finished", "A phone that stops for a while as it loads stays in the room, and if the room does drop it, it's straight back in. A host who's dropped as it loads gets hosting back from whoever's waiting in the lobby, so they come into the game"]],
  ['2.31.291', ["Two players can be the same character: a whole room of Aidans works. Nothing's greyed out on the character picker any more (in the menu or the pause menu)", "Everyone in a room now has their own colour (twelve, nobody sharing): on their lobby card, name tag, speech bubble's name, the room list, the ready card, the eat-off ladder and the scoreboards", "Search & Destroy: name tags keep the team's colour, with each player's own colour as a dot by their name (on the scoreboard and kill feed too)", "S&D on a phone: the kill feed no longer runs down into the middle of the screen", "Developer mode: the test room's fake players can all be the same character as you"]],
  ['2.31.290', ["Nights are lighter: a brighter moon and moonlight, a deep blue sky, so the ground, paths, people and props read clearly. The moon is a big bright disc with a soft glow, riding low enough to see"]],
  ['2.31.289', ["Imposter: the security cameras show a clean picture. Every feed had a big black disc with a red dot in the middle (the camera's own lens and light, sat right in front of it); the cameras are still on the walls for everyone to see.", "Imposter: opening the security cameras no longer freezes the game. The pictures are got ready while the game starts, and they're read back without making the game wait."]],
  ['2.31.288', ["Nobody vanishes from the loading screens any more: on iPhones the people (and the cars) walking past could walk a few steps and then disappear while the game loaded, or not show up at all on your second or third game. Everyone stays there and keeps moving the whole time, on every place's loading screen."]],
  ['2.31.287', ["Dylan's Oasis attack now shows the real song's words (Her soul slides away... Don't look back in anger) on its gig scene, and he says a new line before it"]],
  ['2.31.286', ["No more changing weather: every place is a clear sunny day or a clear night with the moon out (no rain, wind, fog or storms), and the wind and weather sounds are gone", "The outdoor background sounds (birds, traffic, car parks, the garden) are 10 dB quieter, and all background sound ducks harder under voices"]],
  ['2.31.285', ["Dylan sings for real: his own recording of Don't Look Back in Anger plays in his emote (now DON'T LOOK BACK, the whole 13 seconds) and in his Oasis attack, with the words in his speech bubbles"]],
  ['2.31.284', ["Games can be locked for everyone for a while (developer mode's MODE LOCKS), so the lads try the other games: a locked game sits at the end of the game picker, greyed with a LOCKED badge, and can't be started, on your own or in a room"]],
  ['2.31.283', ["Search & Destroy: the buy time before each round is now 12 seconds (was 22), so you're back in the action sooner"]],
  ['2.31.282', ["Other players' arms no longer jerk when they eat: as a phone player walking along took food to their mouth, everyone else saw their arm drop half a metre for a frame and come back up. The arm now hands over smoothly to the eating move.", "Lewis's arm no longer flips round for a frame when he reaches for something.", "Checked: phones, food and the barbecue spatula stay in the hand while walking and running."]],
  ['2.31.281', ["Legs that move like legs: the knee now bends in the middle of the knee for everyone (for Lewis, Noah, Ethan, Alfie, Aidan W and Ben it was up to 4.5cm out, on the front of the kneecap), so shins stay dead straight from knee to ankle.", "Thighs and upper arms stay straight between their joints too (no more thighs bowing as the hips move, or upper arms stretching): only the tops, where they meet the hips and shoulders, give a little, so a fall doesn't tear them.", "Dylan's fall no longer shows the inside of his body."]],
  ['2.31.280', ["Rooms are harder to mess with: another player's game can no longer pass itself off as the room or the host (it could move everyone's food, end the game or make it look like someone had left).", "Hosting a new room never puts you in someone else's room that happened to get the same code.", "If your connection drops, getting back into the room is quicker, and if it can't get back in after 3 minutes it tells you.", "The friends bell shows on the home screen straight away.", "On a phone on its side, the names under BACK on WHO ARE YOU NOW? no longer show through it."]],
  ['2.31.279', ["Arms that move like arms: everyone's forearms stay straight from the elbow to the wrist (no more rubber-tube sag when they bend an elbow or hold a pint level), and they keep their length walking, running and turning.", "The elbow and wrist joints sit in the middle of the arm for Connor, Ben, Ian, Ethan, Alfie, Aidan W and Ronnie (they were on its front edge, so the forearm bent across itself), and the skin by a bent elbow no longer tears (Lewis, Aidan, Oliver).", "No spare hand: watching from developer mode's MODELS camera (or any replay or film shot), your own first-person hand no longer floats in the picture over whoever's in front of you."]],
  ['2.31.278', ["The game now stays on one page, like an app: MAIN MENU, RETURN TO LOBBY, PLAY AGAIN and CHANGE no longer reload the page, so you're back in the menus or the next game straight away, and in a room you stay connected the whole time.", "Your phone's BACK gesture goes back a screen in the menus (and opens the pause menu in a game) instead of leaving the game.", "Add the game to your home screen and it opens full screen with Ronnie on its icon, like an app.", "A new version waits for the next loading screen instead of reloading in the middle of the menus or a game.", "Memory's looked after between games: if a long session would ever run a phone short (lots of games, or a fourth different place), the game quietly starts afresh behind the loading screen and carries straight on into your game or your room."]],
  ['2.31.277', ["Search & Destroy bots only aim for floor they can actually walk to: Lidl's shut-in nooks are out of the walking grid, and bomb site A in Lewis's garden moved out of the sealed garage store to the patio beside it (it had no way in)."]],
  ['2.31.276', ["The pub, lived in: every table in its own state (just wiped, set, just left with empty glasses and a receipt, or still going), real glasses with the drink showing through, rings, a dried spill, scratches and sun-faded patches on the wood", "Every fridge stocked its own way: just restocked, half empty after a busy night or nearly out, rows taken from the front, labels turned every way, fingerprints on the glass by the handle; the MONSTER fridge's cans in flavour rows with gaps", "Real beers on the bar: Guinness, Carling, Stella, Peroni, Madrí, Coors, Strongbow, Thatchers, Moretti, Heineken, Amstel, San Miguel and John Smith's on the fonts, Doom Bar, Greene King IPA, London Pride and Ghost Ship on the pumps, branded runners on the bar top, real spirits on the optics, Walkers behind the bar and Thatchers parasols in the garden", "Stools along the bar (never in a neat row), the bar top rubbed pale where elbows go, worn paths in the carpet", "Posters for the quiz, karaoke, live music, the Sunday roast, the meat raffle and darts night; a fire action notice, an extinguisher and a call point by the kitchen door; sockets, light switches and radiators; Ronnie's and Tommy's framed shirts; a real dartboard in its cabinet in the gambling room, Tommy v Ronnie chalked up", "Chairs pulled out only where they leave the way through clear, the stools off the spots where the squad gets served; the glass washer's label, the radio's dial and the crisp boxes' lids fit their pictures", "About 30MB less graphics memory on phones at the pub: its signs packed tighter onto their sheets, two-sided signs sharing one picture"]],
  ['2.31.275', ["Hands on the awkward scans close round what they hold too: Chloe's croissant, orange and pain au chocolat (her thumb was nowhere near the croissant), Harry's dart, Tommy's banknote, Dylan's broccoli, Oliver's pain au chocolat, Alfie's churros cup and Lewis's fishing rod. Fingers the scan left bent back are straightened first, a hand with nothing on the item lays it on the palm as that palm really lies, and the thumb never swings through a paper cup's wall (1944 of 1965 holds right, from 1927)"]],
  ['2.31.274', ["Everyone holds things properly now: the palm on the pint and the fingers curled round the glass (not a flat hand under it, palm down), and every food, drink and prop has its own grip, worked out from how people really hold them: a mug by its handle, a hot dog cradled in the bun, a doughnut pinched with the fingers under the ring and the thumb on the icing, a can wrapped round the middle, an apple cupped, a burger on the flat of the fingers with the thumb along its side. No finger goes through anything and none floats beside it", "Whatever you pick up sits in your hand the same way every time and stays put as you turn round, and a food's bitten side faces you", "People carry a pint (or whatever they're holding) the way you would: elbow bent, the glass out in front of them, not swinging about at their side", "Fixed: walking with a pint could pull the hand off the arm, and a relaxed hand's fingers and thumb stretched the skin between them"]],
  ['2.31.273', ["Lidl's bags: pick one up and it comes up in front of you, the handles part, you peek in and what's inside comes out. Then the bag's gone (no empty bag, nothing to throw). In a room everyone sees you open it", "Lidl is restocked: every product is a pack of its own (138 of them: cereal, crisps, drinks, sweets, milk, cheese, meat, frozen, toiletries and the Middle of Lidl's special buys) in cardboard trays, its price on an electronic label on the shelf edge. Lidl's own brands (Crownfield, Snaktastic, Fin Carré, Freeway, Milbona, Silvercrest and the rest) sit next to Heinz, Cadbury, Haribo and McVitie's, and the signs, posters and bags have Lidl's real logo (the two on the roof show the whole square logo)", "The MONSTER fridge is full of the new MONSTER cans (the classic, MANGO LOCO and ULTRA WHITE), the same ones you hold", "Real stock levels: some shelves just filled, most half sold, the odd one nearly empty, the last tall pack tipped back, the odd one left on the wrong shelf; each fridge and freezer stocked its own way", "Lidl draws much faster: all those products in a few hundred goes, simpler far away where you can't see the difference", "Packs look right from every side: the back of a box shows its front again (not its side stretched across it), tins and jars have clean lids, and the cardboard trays' printed edges aren't smeared any more", "The bakery has tongs, paper bags, crumbs and what's left by the afternoon; the fridge doors have finger marks; someone's left a basket on the floor, a trolley by the wine and their receipts by the tills", "Lidl's bakery tags have their price in a blue box and the name next to it in proper letters (CINNAMON SWIRL and SAUSAGE ROLL were squashed thin), the sharing bag's name no longer runs into its weight, and long magazine titles are printed smaller instead of squashed"]],
  ['2.31.272', ["Lewis's kitchen: a glass alcove next to the fridge, let into the wall, with Lewy's pub glasses on oak shelves lit by LED strips (Guinness pints and halves, Carling, Heineken and Peroni pints, Newcastle Brown and Foster's halves, Stella chalices, Jack Daniel's tumblers, dimpled tankards)", "Lewis's house: the walls have a real plaster finish now; the kitchen has a calendar you can actually read (bins on Thursdays, the gym crossed out every Monday), THE FULL ENGLISH and Live Laugh LARD on the walls, more sockets and a bit more tiled splashback", "Lewis's summer house: windows either side of the doors, the doors stand open square (glass all the way through), two full black bin bags, and less rubbish on the floor", "Lewis's shed is walk-in: a proper shiplap shed with its frame inside, a potting bench, tools on the walls, shelves, the hose and a light; the door is propped open with a brick", "Lewis's garden: stepping stones you step up onto, fallen leaves, a softer lawn, a new plastic chair, towels lying properly on the loungers; the summer house's walls are pine boards inside and log-lap outside; concrete floors in the garage and the loo", "Words on signs always fit now (a new test checks every sign); PLAY PING PONG fits its button"]],
  ['2.31.271', ["The pub runs smoother: from inside you no longer draw the garden, the car park and the road you can't see through the walls (and from outside, the rooms), only what shows through a door, a window or the glass roof; the bulbs, bottles and rows of chairs are drawn only where they're in view (a quarter fewer triangles on average, up to half in places, and no more draw calls)", "The road out the front is built in short lengths, so you no longer glimpse a line of it through the walls"]],
  ['2.31.270', ["Fixed on iPhones: in the sun, the squad's faces no longer split down the nose into a light half and a dark half, and white T-shirts no longer break up into sharp light and dark triangles (Lewis's garden). Their skin's fine detail now stays put on iPhones, so they look as good outside as they do indoors", "Fixed: on an iPhone that's short of memory, the squad could turn see-through; they now keep their full-size skin instead"]],
  ['2.31.269', ["Fixed: Ronnie's gulps when he drinks the can were silent on the home screen (only the ahh played); they sound again"]],
  ['2.31.268', ["Run the Pub on a phone: folding the ORDERS and TO DO panels away leaves just their one-line header again (with the buttons down the side, ORDERS ran onto two lines)"]],
  ['2.31.267', ["Sharp speech bubbles on phones and computers: the words are now proper crisp text at your screen's full sharpness (no more grainy letters on iPhones)", "Whoever's talking is easy to spot: their name sits in a bold tab in their own colour at the top of the bubble"]],
  ['2.31.266', ["Fixed: OUR YEAR's crowd roar reuses the stadium roar recording instead of a copy of it, and the home-screen can gulp is wired through the game's own sound names"]],
  ['2.31.265', ["Phone HUD: the pause, chat and voice buttons no longer sit on a mode's top panel (Ian's Barbecue in a room on an iPhone). When there isn't room along the top, the buttons stack down the right-hand side, the room's code chip tucks under them and the panel shrinks to fit", "Nothing on the HUD covers anything else, at every phone size, on a computer and on a phone on its side: the NEXT ATTACK pill, the attacker arrow and Ronnie's captions make way for the attack card, a banner shrinks when the screen's too busy for it, and Run the Pub's lists and the dev panel keep to their own space", "The pause menu's WEATHER & TIME and GAME MODE pages fit a phone on its side (their BACK buttons were off the screen)"]],
  ['2.31.264', ["La Grande Portion done up properly: a herringbone parquet floor, a marble foyer behind glazed mahogany doors, a working kitchen behind the pass (the hot line under its canopy, the wash-up, fridges, a dry store, a hand basin, the fire exit) and a proper bar (glass-fronted fridges, an espresso machine, the till, Kronenbourg 1664 on tap next to Ronnie's Reserve)", "Every sign in the restaurant is now the real thing it is (gilt boards, brass plaques, chalk slates, a lit sign over the pass, safety signs), and its words always fit whole", "The tables are mid-evening: some laid, some half cleared, some finished with the bill on them, and the food never lands in a wine glass or a candle", "The light over the bar and the private table lies on the counter and the table: nobody at the bar glows up to the waist any more"]],
  ['2.31.263', ["Ronnie's retches are his real voice now: when veg gets in he gags with his own voice, one of three, never the same one twice running."]],
  ['2.31.262', ["Speech bubbles sit right on top of whoever's talking, always in the same spot just over their head with a short tail pointing at them: no more floating way up the screen on a long thin tail", "Bubbles never jump about to dodge the buttons and panels any more: the buttons simply sit over them", "When two people talk at once their bubbles can overlap, and the one nearest you is always on top"]],
  ['2.31.261', ["The game never asks for motion & orientation access on an iPhone any more (shake-the-phone rain is gone), and iPhones now get the buzz too (a light tick, iOS 18 and up)"]],
  ['2.31.260', ["Dylan stands still now too: no more constant twisting when he's standing about"]],
  ['2.31.259', ["Speech bubbles only show for people you can actually see: no more bubbles through walls or for someone off the screen, and they fade in and out instead of popping", "Each bubble sits just over whoever's talking (over a player's name tag, never on it) with its tail pointing at them, and bubbles never land on top of each other", "Sharper, easier to read words in speech bubbles, especially on iPhones", "A room's chat shows in the same bubbles"]],
  ['2.31.258', ["Sound in game fixed: on an iPhone the game's sound (effects, voices, the narrator) could go silent once you were in a game. Every tap now gets the sound going again, and it comes back by itself after a call, switching apps or locking the phone (and is rebuilt if the phone's sound system was lost)", "The menu song keeps playing through all the menus, the lobby and the loading screen, and fades out as the game starts (it used to stop the moment you pressed PLAY)", "The menu's clicks use the game's own sound (and the effects slider): only one sound system on the page"]],
  ['2.31.257', ["The claw on the MONSTER cans is one torn M again: the outer marks hook over at the top into two peaks that join the middle one, the outer ones bow out a little, ragged teeth down both sides and drips off the points"]],
  ['2.31.256', ["The MONSTER cans redrawn: the blue one is now JUICED MANGO LOCO (sky blue, a big orange claw, Day of the Dead skeletons and marigolds down the sides, ENERGY + JUICE with a little heart); the classic and the ULTRA have a new torn claw with drips and the MONSTER lettering with its forked O; the ULTRA is matte white"]],
  ['2.31.255', ["Sharper brands: the Guinness harp and wordmark are crisp on every pint, near and far, and the Walkers bag's logo, crisps and flavour are sharp close up and still there from across the room"]],
  ['2.31.254', ["Fixed: the can in your hand was covered in thin rainbow stripes. MONSTER cans are now proper 500ml MONSTER ENERGY cans (the black and green classic, ULTRA BLUE and ULTRA WHITE): claw logo, small print, a necked top with a rolled rim, a silver lid with a real ring-pull. In your hand, on the home screen, in Lidl's and the pub's fridges, round the garden and all over Ronnie's bedroom"]],
  ['2.31.253', ["Prop Hunt's practice range: no more big yellow numbered discs in the lanes, and the signs are flat on the walls: never cut off by a wall or anything else, readable from anywhere you stand"]],
  ['2.31.252', ["Everyone's chin moves with their head again: turning, nodding or tilting their head (talking, eating, looking round), the chin and jaw go with it instead of being left behind, and the mouth still opens to eat"]],
  ['2.31.251', ["Loading screens: nobody blinks out any more. On iPhones the person standing about (with the pint at the Oysterfleet) kept vanishing: everyone stays put from start to finish, even when the address bar comes and goes", "LOADING and the place's name sit lower, down in the sky above the building, clear of its roof, with the sun or moon never behind them"]],
  ['2.31.250', ["Multiplayer no longer asks for a name: your username is your name in rooms (lobby, name tags, chat, scoreboards), and a new one in settings carries into your next room."]],
  ['2.31.249', ["Fixed: Ronnie could vanish from the home screen on an iPhone (only the inside of his mouth and the food left). When the phone takes the graphics away and gives them back, his face is now rebuilt, and if they never come back he's made again"]],
  ['2.31.248', ["Real brands, drawn by the game: the pint is a proper Guinness (the real harp and wordmark on the glass), cans of Coca-Cola, Stella Artois, Pepsi Max and Foster's, bottles of Heineken and Newcastle Brown, Walkers crisps in their real flavour colours, a Cadbury Dairy Milk, and Harry's on Tinder, Oliver's live on TikTok"]],
  ['2.31.247', ["Search & Destroy: no more coloured rings round everyone's arms or round the bomb on the floor. Teams show by the red name tags on enemies, the arrows over your team-mates, the scoreboard and the map", "THE MAP (every map and mode): the yellow and pink rings over the picnic tables are gone (they were the parasols, sliced at head height); a spawn is a small diamond in its team's colour, a bomb site a soft patch with no ring round it", "Search & Destroy on a phone: the score bar sits just under the mic, chat and pause buttons instead of on them, PICK YOUR GUNS shows in full, the SEARCH & DESTROY banner keeps off the notes, kill feed and map, and on a narrow phone the SHOP button no longer touches the stick"]],
  ['2.31.246', ["Standing still, everyone is calm now: no more bobbing, swaying, weight shifting or fidgeting. Just a barely-there breath"]],
  ['2.31.245', ["Watching your own emote: drag the screen (or the mouse) to swing the camera all the way round yourself and up high, pinch or use the mouse wheel to zoom in and out. It never goes through walls, drifts gently back if you leave it, and glides back to your eyes when the emote ends. Walking still ends the emote", "No first-person gun, hand or plate floating in view while you emote (Search & Destroy, Prop Hunt, Run the Pub, your food hand): they're back exactly as they were after"]],
  ['2.31.244', ["Tommy's voice remade: the new cloned Tommy voice, in every line and emote"]],
  ['2.31.243', ["Multiplayer: the host's pick of Run the Pub's night (Quiet Night, Friday Night, Cup Final) now reaches everyone, from GAME MODE and PLAY AGAIN too (guests used to stay on the old game)"]],
  ['2.31.242', ["Aidan W is all about the knee and Spurs now: new lines (the knee brace, the ice pack, the physio, 'this is our year'), and a new emote, OUR YEAR: the scarf up high, singing... then it's the hope that kills you. His knee attack has new lines too"]],
  ['2.31.241', ["Drinking on the home screen has a real gulp now: give Ronnie the can and you hear him gulp it down, then a satisfied ahh"]],
  ['2.31.239', ["The eating stat has a new name everywhere: the BULK METER, DOUBLE BITE, BULK-OFF and the Bulkosaurus (same game, new words)"]],
  ['2.31.240', ["Removed: the cartoon sauce stains on the floor. Sauce drops just vanish where they land now"]],
  ['2.31.238', ["Fixed: the notifications bell could show over the first loading screen. It only shows on the title page"]],
  ['2.31.237', ["Loading screens: no cat, pigeons or birds (only Lewis's two dogs at his house), and no pints or burgers going by on their own: food and drink only in someone's hand", "Everyone on the loading screens keeps moving while the game loads, on iPhones too: legs and arms swinging as they walk, the ones standing about breathing and shifting their weight (no more standing frozen with an arm up and then rushing at the end)", "Car wheels turn as they drive, the hedges stir in the breeze, and the buildings' roofs are whole with the houses in the distance behind them, never on top"]],
  ['2.31.236', ["Your own character at full detail whenever you see it: in an emote's camera (its head there from the first frame), watched from out front in a headset, or in any shot, and watching your own emote never drops the game's quality", "Ben's trip to Turkey: you're full body beside him from the first frame, whoever you're playing as, and he calls you by your name (as Tommy it said RON)", "Playing as someone else, the squad's lines, attack cards and the narrator call you by your character's name, not Ron"]],
  ['2.31.235', ["The pub's chairs work again: you can sit in them and they're solid (a comment had swallowed the line that set them up, so picking one up also threw an error)"]],
  ['2.31.234', ["A power-up's card at the top (×2 DOUBLE BITE! and the rest) goes when its reel stops, and never stays up after the power-up's over", "Opening the pause menu in a room no longer switches your power-up off: it runs on with the game behind the menu"]],
  ['2.31.233', ["MEET THE SQUAD and WHO ARE YOU?: the character you tap now gets a white outline and glow and grows a little, the others dim slightly, and the highlight always follows your last tap (it used to stick on Ronnie)"]],
  ['2.31.232', ["No more selecting text or zooming in on an iPhone while you hold the joystick: nothing in the game can be selected, copied or magnified by a long press (typing boxes and the room code still work)"]],
  ['2.31.231', ["No more crumbs or wrappers: eating throws no crumbs (on a phone, in the headset, hoovering, Date Night, the title screen) and finishing a food leaves no wrapper, crust, bone or chip box"]],
  ['2.31.230', ["Every place checked 34 ways, from more angles, on a phone and in the headset, and what it found fixed", "The pub has its ceiling back: the floor above hung just under it, so you saw a plain board with the lamps half buried (and a black one in the ladies' toilets)", "Lidl: the checkouts no longer come apart (a till's pole stood in the queue, the self-checkouts' doors and card readers stood off them); the price tickets show on the shelf edges; products stay on their shelves and in their bins; food lands on the products, not inside them", "Pub and car park: floor markings, signs and door strips no longer vanish a few metres off; the disabled bays' symbols are back; no grass through the gents' floor", "Pub, garden and restaurant: seats, jobs and doorways you couldn't reach or get through fixed, and stretched pictures"]],
  ['2.31.229', ["Ronnie, Connor, Ethan, Chloe, Alfie, Ben, Ian, Aidan W, Harry, Dylan, Oliver and Noah rebuilt: the smeared patches of clothes on their bodies are gone (the strip across Harry's chest, streaks down his back and sleeves)", "Less torn skin at the shoulders: Lewis falling (3.6% to 0.7%), Harry eating (1.4% to 0.2%), Connor, Ethan and Ben falling", "Behind the scenes: the body test plays out the same every run, so a failed check means the body, not the dice"]],
  ['2.31.228', ["Fixed: in a full 12-player Run the Pub, the last player could start the shift standing on top of the first, behind the bar (since the pub's new back counter). Everyone gets their own spot again"]],
  ['2.31.227', ["12-player rooms: the Cup Final starts with much less memory (a punter who leaves takes their body with them at once, and the new crowd's spare parts are cleared as each punter's made)", "Behind the scenes: the TV and eating-speed tests count frames, so a slow test machine no longer fails them"]],
  ['2.31.226', ["Lewis, Aidan and Tommy rebuilt with the detailed body: far less torn skin walking, running, eating, throwing and falling (Tommy running: 7% to 0.15%), and Tommy's open shirt no longer shows its inside when he falls", "Eating aims your hand at your own mouth, however tall you are (Lewis reaches his now)", "Lighter on the phone: the detailed bodies' bones are worked out in one pass"]],
  ['2.31.225', ["Phones: loading the pub (and every other place) takes much less memory at its busiest moment, so iPhones stop closing the game while it loads", "12-player rooms and long sessions use less memory: speech bubbles, sounds and bitten food let go of what nobody's using, and punters who leave take their bodies with them", "Fixed: a Run the Pub punter could stop the game when they changed what they were doing"]],
  ['2.31.224', ["Fixed: biting a doughnut, cookie or sausage roll at Lidl did nothing (every bite went wrong)", "Phones low on memory: the game no longer stops loading when Safari runs out of picture memory, or when a sound or picture won't open", "Loading uses less memory on phones (the squad's models unpacked two at a time, the place's signs handed to the graphics chip as they're made)", "Developer mode: the test room's fake players give hosting back if your connection drops for a moment", "Behind the scenes: new memory and crash tests for every place and game, solo, with the whole squad and in a 12-player room"]],
  ['2.31.223', ["Noah rebuilt with the detailed body (828 bones): his skin tears far less walking, running, eating, throwing and falling (running: 8% to under 1.5%), and his shins no longer wobble with his thighs"]],
  ['2.31.222', ["Dylan and Oliver rebuilt with the detailed body (860 and 861 bones): their arms come away from their sides without tearing, and their skin tears far less walking, running, eating and falling (Dylan's in a fall: 11% to under 1.5%)"]],
  ['2.31.221', ["Behind the scenes: the friends test checks fewer game modes so it finishes in time"]],
  ['2.31.220', ["Multiplayer: when someone walks off mid-emote, it stops on everyone else's screen too (the message saying so was being thrown away)"]],
  ['2.31.219', ["Whoever's attacking you can't be hit while they're at it: slaps, punches, thrown food and grabs go straight past them with a WHIFF (from the walk-up to just after they're done, for everyone in a room)"]],
  ['2.31.218', ["The notifications bell now shows only on the home screen: not on the other menu pages, the loading screen or in a game (new notifications still count on the home bell)"]],
  ['2.31.217', ["The rebuilt bodies (Ronnie, Connor, Ethan, Chloe, Alfie, Ben, Ian, Aidan W, Harry) have their parts cut along smooth clean lines: no more jagged, spiky edges where the chest, belly, legs and arms meet, and they bend exactly as before"]],
  ['2.31.216', ["The notifications bell moves off the BACK button (and anything else in the corner) on every menu page, as soon as the page opens; Ronnie's squad card says what he does (plays you) instead of an attack"]],
  ['2.31.215', ["MEET THE SQUAD now starts with Ronnie: his card is the first one at the top"]],
  ['2.31.214', ["Everyone's picture on WHO ARE YOU?, the lobby and the name tags is now drawn from the 3D model the game uses today (Tommy's was still his old model); tools/portraits.mjs remakes them"]],
  ['2.31.213', ["Loading a place uses far less memory (an iPhone could close the game while the pub was being built): working out which room each corner of the pub is in no longer makes throwaway memory for every point (34GB of it at the pub, now 5GB), and the signs' pictures are freed the moment they're on the graphics chip instead of whenever the browser tidies up (~230MB less held)"]],
  ['2.31.212', ["Loading THE WHOLE SQUAD on an iPhone no longer runs it out of memory: each squad member's pictures are packed the moment their model arrives, not after the level's built (~160MB less held while the place builds)", "A crash report from a phone that closed the game before it got going now says where it was (no more \"while: unknown\")"]],
  ['2.31.211', ["Harry rebuilt with the detailed body (841 bones), the first of the squad scanned with his arms down: his arms come away from his sides without tearing or showing the inside of his hoodie"]],
  ['2.31.210', ["Ian's detailed body rebuilt from the current rig tools (812 bones): he looks and moves the same, and his file now matches the tools"]],
  ['2.31.209', ["Ian and Aidan W rebuilt with the detailed body (813 and 829 bones)", "Walking is much steadier for everyone: the hips ease up and down instead of stopping dead, and a lifting foot no longer jumps"]],
  ['2.31.208', ["Ben rebuilt with the detailed body (810 bones)", "A long stride's back foot no longer jumps up as it lifts off (everyone's)"]],
  ['2.31.207', ["Speech bubbles keep off the map and the touch buttons (Tommy's sat on the map)", "Date Night: a face shot swings round if Ronnie or Chloe ends up in the way, and anyone stood right in front of the face is left out of the shot", "Boss Fight: the intro's name plate and countdown keep clear of an attack card, and Ronnie's captions keep off the attack card"]],
  ['2.31.206', ["Chloe and Alfie rebuilt with the detailed body (840 bones each): no more tearing at the joints, soft bits that wobble, a face that blinks and chews, fingers that bend", "Feet no longer jump up as they leave the floor (everyone's, not just the squad's)"]],
  ['2.31.205', ["Every floor in every map has its fine detail: tiles each their own shade with bevelled edges, grimy grout, the odd chip and a hairline crack; floorboards with knots, nailed joints and scratches; carpets with a proper woven pile", "Floors gather dust along the walls and are walked lighter or darker in patches, and every bulb, candle and chandelier glows like real glass, white-hot in the middle", "Lidl's shelves: tins with ribs, cans with ring-pulls, milk with handles, ridged caps and lids, barcodes and small print on everything", "Hedges and bushes show the twigs inside, leaves with veins and the odd brown one; the pub loads a little lighter (it stopped making copies of the same floor pictures)"]],
  ['2.31.204', ["The Oysterfleet is finished, inside and out: nothing in the pub, the restaurant or the car park sits in anything else any more, or floats", "The bar's top sits on its carcass, the back counter clears the angled wall, the conservatory's booth meets its neighbour, and the back door's step and lamp are on the brick", "In the restaurant the beams run wall to wall, the wine wall leaves room over the coffee machine and the toilet doors open properly", "Across the road the houses no longer have kitchens, sheds and trampolines sticking out on to the pavement"]],
  ['2.31.203', ["Squad members out of view cost almost nothing now: their detailed skin is only worked out when something is about to draw them (a shadow alone skips the face and the wobble), and every body is a little quicker to work out"]],
  ['2.31.202', ["The Oysterfleet from outside in relief: bricks with raked mortar and worn edges, black weatherboards that lap, clay tiles that curve and overlap", "Its roofs have proper half-round gutters on brackets with stop-ends, white soffits, ridge tiles, beaded bargeboards with finials and black corner boards", "The entrance porch rebuilt: an oak frame with knee braces and rafters you can see from under it, panelled doors with glass, a lantern on a rod, its window boxes and hanging baskets properly hung", "Lots of bits of the Oysterfleet's outside that ran into each other are fixed"]],
  ['2.31.201', ["Lewis's walls are properly painted inside: roller marks, scuffs from the sofa, grubby hands round the light switches, and a clean patch where a picture used to hang", "His floors: every board and tile its own shade, nailed joints, a cracked kitchen tile, worn paths where everyone walks, a tea stain by the sofa, and strips where the floors meet", "The front door from the hall: panels, the half-moon window, the letterbox brush, the handle and the door chain"]],
  ['2.31.200', ["Knocked over next to a table or a chair, people get up beside it now, not inside it (they used to be shoved out of the furniture in a jump)", "Getting up out of a seat, people slide out of the chair instead of popping out of it"]],
  ['2.31.199', ["Connor and Ethan rebuilt like Ronnie: about 800 bones each (was 19), so their shoulders, crotch and knees bend without tearing (torn skin walking down from 6% to 1% for Connor, 4% to 0.6% for Ethan), with wobbling bellies and cheeks, breathing, blinking, a chewing jaw and fingers that curl joint by joint"]],
  ['2.31.198', ["The shopping trolley in the Oysterfleet's car park is a proper wire trolley now, on swivel wheels", "The Oysterfleet's windows have handles, vents and drip sills; its drainpipes have brackets, sockets and hopper heads (and two no longer run into the walls)"]],
  ['2.31.197', ["Ronnie rebuilt with 913 bones (was 32): skin bones all over him, so his joints bend without tearing or showing the inside (about 3 times less stretched skin than before), a belly, chins, cheeks and shorts that wobble and settle, breathing, blinking, a jaw that opens as the food comes up and chews after, and fingers that curl joint by joint"]],
  ['2.31.196', ["Lewis's patio and side path are old poured concrete now: bays with tamp lines, damp by the walls, algae by the lawn, the barbecue's grease, a rust ring, cracks and weeds in the joints.", "The flower beds have proper flowers (daisies, tulips, geraniums) in crumbly soil with bark chips and an edging board, and the butterflies are real butterflies: cabbage whites, brimstones, commas and common blues.", "The neighbours' houses got tiled roofs, chimney pots, gutters, proper windows with curtains and blinds, and the odd aerial; the conifers beyond the fences have tiers of drooping branches."]],
  ['2.31.195', ["The Oysterfleet's beer garden: the footbridges rebuilt (boards on stringers, piles in the water, proper railings), a real diamond trellis under the hedges, a timber smoking shelter with a corrugated roof, gutter, stools and an ashtray table, and a proper step up to the river deck", "Parasols have ribs and stretchers under them now, and you can see the canopy from underneath", "The car park: new lamp posts, wheelie bins and the bottle bank, the barrier and ticket machine, the pub sign's posts and hanging boards, the planters and the low walls", "Potted plants and the fig tree have glazed pots on saucers"]],
  ['2.31.194', ["Lewis's fences rebuilt board by board: feather-edge closeboard panels (every board its own shade, a few gone silver, green at the foot), rails with rusty nails, capping, concrete gravel boards, weathered posts with caps.", "Slotted concrete posts by the houses with a proper trellis dropped in on top, and the halfway trellis rebuilt the same way.", "The scroll bracket is real wrought iron now, with S-hooks; the solar lantern has its solar cell, and the hanging basket a wire frame on linked chains."]],
  ['2.31.193', ["The Oysterfleet's kitchen rebuilt as a real working pub kitchen: steel units, a six-burner range, griddle and chargrill, twin fryers with their baskets, a canopy with filters, the pass with heat lamps and a ticket rail, a dishwasher, stocked racking, a pan rack, a salamander and a combi oven", "The toilet and kitchen doors have proper doors now, standing open on their hinges", "Fixed a rare crash when a phone's graphics were lost in the middle of drawing"]],
  ['2.31.192', ["Lewis's garage and outside loo rebuilt in fine detail: pebbledash with rain streaks, algae and a crack, a brick plinth with its damp course and a bellcast bead, a felted roof with lap beads, drip trims, a patch, moss and a lost tennis ball, moulded fascias, a ledged and braced garage door with T-hinges and a thumb latch in a proper frame, and a little store window (it used to be hidden behind the shed) you can see junk through.", "Fixed a little stutter in sunny places: a kind of shadow wasn't being got ready while the level loaded.", "In the loo: damp walls with a tide mark, blooms, mould and flaking paint, an open joisted ceiling, a painted window with a top opener and frosted glass, and the cistern's flush pipe, lever and a real pull chain."]],
  ['2.31.191', ["No buttons on the loading screens any more: the notifications bell (and every other button) stays hidden under them"]],
  ['2.31.190', ["The old flat cartoon Ronnie is gone from the home screen: if the 3D Ronnie is slow to load, the game tries again by itself instead of showing the drawing"]],
  ['2.31.189', ["The front of Lewis's house and the street, rebuilt in fine detail: proper uPVC windows with nets and openers, a panelled front door with its fanlight, a felted porch canopy on brackets, wire hanging baskets, a real diamond-lattice fence and a wrought-iron gate, a ledged side gate, a prefab garage with an up-and-over door, slabbed pavement, kerbs, chimney pots and a swan-neck lamp post"]],
  ['2.31.188', ["La Grande Portion's walls and ceiling rebuilt in detail: fielded wainscot panels under a gilt dado rail, a moulded skirting, a picture rail and a dentilled cornice; brass wall lights with pleated silk shades (two-armed ones over the booths); gilt picture frames with shells, pearls and a crest, hung on cords; a real coffered ceiling with gilt rosettes; proper sash windows with velvet curtains"]],
  ['2.31.187', ["The Oysterfleet's beer garden: the octagonal outdoor bar rebuilt in detail (posts with capitals and knee braces under a solid ring beam, balustrades, panelled counters, shutter boxes, beer fonts), new railings with proper posts and corners, timber planters full of flowers, trees with real trunks and boughs"]],
  ['2.31.186', ["Ronnie's bedroom is off the map list for now (it's still there, just not playable)"]],
  ['2.31.185', ["Lewis's cabin, rebuilt in fine detail: proper double doors with beaded glass and a drop bolt, pleated floral curtains on tie-backs, a felt roof with scalloped bargeboards, a security light, a framed lattice, the dartboard cabinet, a TV wall with a fuse box, crates of empties, knotted bin bags, ring-pull cans and pizza boxes with flaps"]],
  ['2.31.184', ["Fix: the home screen's logo bite no longer starts the game's sound before you've tapped (a browser only allows sound from a tap)"]],
  ['2.31.183', ["La Grande Portion's kitchen, private room, bar and foyer rebuilt in detail: a stainless pass with a chrome gantry, heat lamps and the order tickets; a real kitchen range with ovens, burners, stock pots and an extraction canopy; a prep table, porthole swing doors; the private room's panelled glass screen with a fluted gilt door post, a silk pendant, a proper sideboard and a three-tier birthday cake; a panelled oak bar (now facing the room) with a brass foot rail, a wine wall of real bottles, amber pendants, buttoned club chairs and marble tables; and in the foyer a gilt archway, an oak lectern with the book open on it and a bell, brass rope posts, a buttoned bench and an open wardrobe of coats."]],
  ['2.31.182', ["The Oysterfleet's DJ booth, entrance (sign, mat, waiting bench, coat rack, brollies), dresser and telly, cellar racking and gas board, mirrors, kitchen clock, restaurant chairs, beer mats and condiments rebuilt in detail"]],
  ['2.31.181', ["La Grande Portion's dining room rebuilt in detail: every table has a proper linen cloth falling in folds over a real table, with places laid (gilt chargers, plates, napkins, cutlery, wine glasses; Ronnie's napkin is missing), brass candlesticks with dripping candles, a rose in a bud vase on the date table, brass chandeliers with crystal drops, oak planters with clipped box hedges, a brass dessert trolley on spoked wheels, a real grand piano with its lid propped open, a proper lobster tank, and the booths' buttoned velvet banquette and panelled dividers."]],
  ['2.31.180', ["Lewis's house rebuilt in detail, part 5: proper uPVC windows (rounded frames, top openers with handles, beads, trickle vents, sloped sills with drips, window boards inside), a real back door hung open in its frame with a threshold and a concrete step, half-round gutters with brackets and outlets, moulded fascias with soffit vents, half-round ridge and hip tiles, proper TV aerials, downpipes with swan necks and gullies, a brass outside tap, rain streaks and a plinth band. Next door's back has real windows and a back door too.", "Inside: an Artex ceiling with a loft hatch and smoke alarms, oak stairs with nosings, a closed string and a panelled spandrel, moulded dado rails, a properly built fridge (glass shelves, salad drawers, door bins, milk with handles, a cake with a slice gone), a table runner, a fruit bowl, brass candlesticks, a standing photo frame, a wall clock, the sofa's corner piece and the games console with its pad on the coffee table.", "In the garden: the wheelbarrow, lawnmower, watering can, loungers, bird bath, gnome, football, garden tools, hose reel, bistro chair and wheelie bins have their fine details (treads, rivets, seams, moss, mud, hubcaps), and the incinerator is rusty steel with bead rings, handles and a bail.", "The hi-fi speakers everywhere have moulded surrounds, bolted baskets, a bass port and terminals; the bedroom's moved off the monitor to the far end of the desk."]],
  ['2.31.179', ["Search & Destroy: every shot is its own sound now, real gunshots recorded for free use, one for each gun, so fast fire is a run of separate bangs instead of a blur, and other players' shots sound further off (and duller the further away they are).", "Hitting someone is clear: a little hit marker flicks up at your crosshair with a tick (gold for a headshot, red for a kill), and their body jerks where you hit them: the head snaps back, the shoulder twists, they rock on their feet.", "Search & Destroy runs much smoother on phones: the screen's layout was being worked out again several times a frame; now it isn't.", "At Lidl the defenders now start in the far corner opposite the entrance, by the freezers, not in the stock room."]],
  ['2.31.178', ["The Oysterfleet's bar rebuilt in detail: the back bar (fridges, fielded cupboard doors, sinks, glass washer, ice well, optics, arched shelves), the spirit bottles, the MONSTER fridge, the coffee counter, the crisp boxes and radio, the ale board, the canopy and the brass foot rail round the corners."]],
  ['2.31.177', ["Ronnie has a real skeleton: his scan is properly rigged (a spine, neck, collarbones and twisting arms and legs), so his shorts no longer tear at the crotch, his sleeves don't fan out into spikes and his shoulders, elbows and knees bend smoothly, even when he goes flying", "Ronnie moves like a person: motion-captured walking, jogging and sprinting, a real hand-to-mouth when he eats and a proper overhand throw (other players see it too)", "Look down a scope at someone far away and you see them in full detail"]],
  ['2.31.176', ["Lewis's garden tidied: the flowers on the potted shrubs sit on their leaves, and the render round the front windows meets the frames and sills properly."]],
  ['2.31.175', ["On an iPhone, leaving the game (another app, the home screen, locking the phone) now silences all its sound and music, and it all carries on by itself as soon as you come back."]],
  ['2.31.174', ["Lewis's garden rebuilt in detail, part 4: the outside of the garage (a half-round gutter with brackets, round downpipes with collars and shoes, a caged bulkhead light, a proper meter box, terracotta air bricks, a brass outside tap you can actually see, and hanging baskets on scrolled brackets spilling with flowers)."]],
  ['2.31.173', ["Loading screens have clear blue skies: no clouds, and the sky no longer fades over the tops of the buildings."]],
  ['2.31.172', ["Lewis's garden rebuilt in detail, part 3: the garage inside (boltless shelving off the wall, labelled boxes, protein tubs, a proper punch bag on chains, a spoked bike, the fishing gear, the vice and pegboard tools), the outside loo (aluminium ladder, loo rolls, a mop bucket, a broom, a cobweb, a bare bulb on its flex) and the shed (corner boards, bargeboards, a white window, a ledged door with a padlock)."]],
  ['2.31.171', ["New top-left boxes for every game, the ones you picked: a price tag in Supermarket Sweep, a grill clock at Ian's barbecue, Chloe's suspicion bar on Date Night (the whole box goes green when it's time to eat), a tug of war and a big clock in the eat-offs (a ladder in ranked), the bar tab in Run the Pub, the crew roster in Imposter, three phase bars in the Boss Fight, a disguise card in Prop Hunt, a cleaner score bar in Search & Destroy and just your face in free roam."]],
  ['2.31.170', ["Every loading screen comes alive all over: people walking, waving and chatting, cars going by, chimney smoke and kitchen steam, buzzing signs and lamps, doors opening, swinging baskets, a cat, dogs, pigeons, and Ronnie raging at the telly. It all keeps moving while the level loads", "Everyone on the loading screens is the same size, like Ronnie and Chloe at La Grande Portion", "No more burger flying across the loading screen"]],
  ['2.31.169', ["Lewis's garden rebuilt in detail, part 2: a proper folding table tennis table (aluminium trim, wheels, a real net with clamps), stepping stones set into the turf, solar lights, terracotta pots with rolled rims, timber edging with its stakes, daisies and clover in the grass, concrete gravel boards and post caps on the fences, and a loo with its lid actually up."]],
  ['2.31.168', ["The grass isn't a snooker table any more: every lawn, verge and field has gentle rises and dips of a few centimetres, mowing stripes, dry and worn patches and proper blades with their own relief. You walk over the bumps (your feet stay on the ground), and it all stays flat where it meets paths, paving, walls and furniture."]],
  ['2.31.167', ["The pub: no more grass growing up through the tiled corridor to the restaurant (long grass stays outside every building now)", "The Oysterfleet rebuilt in detail, part 5: the walls, doorways and ceilings. Oak door linings with moulded architraves on plinth blocks and brass threshold strips; moulded skirting, dado and picture rails and a coved cornice that stop at the doorways; stippled plaster ceilings with roses, smoke alarms, air-con cassettes and a loft hatch", "Brick pillars with moulded capitals, stone plinths and brass drum lights; panelled half walls with brass stanchions and a tube rail; tongue-and-groove bulkheads over oak beams; leaded windows into the conservatory with fielded panels; the back door's frame, glazed panelled leaf and push bar; the front doors open outwards; gilt-framed pictures hung on chains with brass picture lights", "The potted plant by the bar no longer blocks the way round it"]],
  ['2.31.166', ["No more golden food: the sparkly gold burger round Ronnie and the gold pieces in the falling food on the home screen are gone, and so is the golden grab in Date Night."]],
  ['2.31.165', ["Lidl rebuilt in detail, part 7: the foyer now opens onto the real sliding doors (you can see out, and in), the ceiling has a proper tile grid, the LED panels sit in aluminium frames."]],
  ['2.31.164', ["Lidl rebuilt in detail, part 6: the outside. The cladding gets its coping, plinth, flashings and downpipes; proper shopfront frames and sliding doors; the canopy's fascia, downlights and steel columns; the logo pylons up on posts; stainless bollards; a full trolley bay; paving with kerbs, lamp posts with curved arms, staked trees and a fence."]],
  ['2.31.163', ["Lewis's house rebuilt in detail, part 1: the kitchen (shaker units with bar handles, a proper sink and mixer tap, a gas cooker with a chimney hood, microwave, toaster, kettle, kitchen roll, wall cupboards, rounded worktop edges), the dining room (moulded tables on turned legs, a panelled sideboard, chest of drawers and tall cupboard, framed pictures, radiators, pleated curtains on poles, switches and sockets, skirting and coving, pendant lights), the living room and hall (piped and buttoned sofas, the TV and soundbar, rug, coffee table with remotes and a mug, floor lamp, plant, shelves, a banister with turned spindles, the stair carpet with brass rods, coats, shoe rack, mirror, key rack), and the patio (barbecue details, plastic chair, pallets, cone, buckets, cool box, bistro table, lantern, hose reel, side gate). Every small edge is eased and every part says what it's made of"]],
  ['2.31.162', ["Lidl rebuilt in detail, part 5: the walls (a proper kick strip, the bumper rail with its blue insert and end caps, steel corner guards), the front windows (real frames, caps and seals), posters in snap frames, a full fire point in the stock room and the CCTV domes."]],
  ['2.31.161', ["Lidl rebuilt in detail, part 4: the STAFF ONLY doorway (steel jambs, buffers, the strip curtain on its clips, the sign box, a proper keypad) and the stock room behind it (real pallets stacked with taped boxes or shrink-wrapped packs, pallet racking with braced uprights and mesh decks, roll cages, a pallet truck, the canteen table with a mug of tea, the lockers)"]],
  ['2.31.160', ["Lidl rebuilt in detail, part 3: the bakery (oak bins with trays and perspex lips, wicker baguette baskets, the glazing and its fascia) and the bake-off room behind it (deck ovens on stands, the rack oven and proving cabinet, rack trolleys of trays, the steel bench with dough and a rolling pin, flour sacks)"]],
  ['2.31.159', ["Lidl rebuilt in detail, part 2: the self-checkouts (scanner, screen, card terminal, bagging plate, status light), the tills (conveyor belt, scanner, packing well, till screen, a proper swivel chair for the cashier), the till number lightboxes, the sweets by the queue, the magazine racks, the glass screen, the chrome queue rails, the doorways, the flower stand with real bunches, and proper trolleys and baskets in the foyer"]],
  ['2.31.158', ["Lidl rebuilt in detail, part 1: the shelving (slotted uprights, shelves on brackets, price channels, end panels, lit headers), the open chillers, the glass-door fridges and freezers and the MONSTER fridge (framed doors, handles, hinges, LED bars, wire shelves), the middle-aisle wire bins and their price cards, the pallets under the aisle-end stacks, the veg crates on their steel table and wall stand, the hanging signs on wires, the roll cage and the bin"]],
  ['2.31.157', ["More detail on the veg and the baguette: root hairs and soil on the carrot, stringy ribs on the celery, a pale ground patch and waxy bloom on the cucumber, knobbly curd and leaf ribs on the cauliflower, marks on the sprout's outer leaves, and blisters and flour on the baguette"]],
  ['2.31.156', ["More of the pub rebuilt in detail: the bar's underbar (panelled doors, a steel top, proper kegs, a sink with a swan-neck tap, pint glasses draining), the glass washer, towers of pint glasses, cast-iron lamp posts with lanterns in the garden, barrels made of staves and hoops, and the dark posts. Cars no longer poke into walls, the parasols' cranks are clear of the tables, and the reeds stay out of the stream."]],
  ['2.31.155', ["More detail on six more: drips down the ice cream cone and crushed nuts on top, black pepper on the onion rings, sugar crystals and cinnamon on the churros, the muffin's cracked top, raisins in the cinnamon swirl and more salt and blisters on the pretzel"]],
  ['2.31.154', ["More detail on six favourites: the pasty's egg wash and blisters, the burrito's toasted tortilla, crinkled foil and filling, the cookie's melted chocolate and sugar, the doughnut's pores, the hot dog's grill marks and onions (now on top), and chilli flakes on the kebab"]],
  ['2.31.153', ["The pub and the shop put straight in places: the beer garden's benches and round table are whole again (their far ends had been moved a metre away from the rest), the antler chandeliers' candles are on arms and the chandeliers hang from their rods, the Oyster's outside windows sit on the wall instead of standing off it, the cellar's crates and cases sit on their shelves, the trolleys in the bay outside Lidl have handles joined on and legs that reach the basket, and the TROLLEYS sign is on a board on the rail."]],
  ['2.31.152', ["More detail on the orange (its peel's pits and a leaf on the stalk), the pepper (a proper green star round its stalk) and the iced bun (a scatter of coconut)"]],
  ['2.31.151', ["More detailed fruit and pastries: the banana has its ridges, sugar spots and a sticker, the tomato a proper star of curled leaves, the apple and pear their pores and freckles, the sprout's leaves are drawn both sides with a loose one peeling off, and the croissant and pain au chocolat show every layer of pastry", "What's left after you eat is detailed too: a crumpled greasy wrapper, a blistered pizza crust, a gnawed chicken bone and a soggy chip box with a stray chip"]],
  ['2.31.150', ["More of the pub rebuilt in detail: the toilets (proper toilets with seats and lids, basins with mixer taps, hand dryers, cubicle locks and loo rolls), the staff room (lockers, kettle and mugs, a saggy sofa), real kegs and gas bottles in the cellar, wood grain on the garden benches, scalloped parasols, and the cars in the car park (raked windscreens, alloy wheels, proper lights)."]],
  ['2.31.149', ["Lewis's house and garden put straight: the radiators are whole (joined top and bottom, on brackets, with a pipe to the floor) instead of loose fins floating off the wall, the cabin's festoon lights hang on a cable, the neighbours' houses aren't split in two by the lawn (half a roof and the windows were left in mid air), the fridge food sits on its shelves, the garage tools hang on the pegboard, the dumbbells sit on their rack, the bins and buckets aren't inside the garage wall, the pots aren't inside each other, the curtain rails are on brackets, the side gates' rails and latches are on the gates, the hanging baskets have chains, the next-door windows and porch roof are on the wall, and the cars' wing mirrors are on stalks."]],
  ['2.31.148', ["Food looks the same from across the room as it does in your hand: every food's far-away shape is now made from its detailed one (the taco, chips, crisps, nuggets and chocolate were plain blocks from a distance). Food that's out of view isn't drawn at all, and shop displays far across the room use a lighter shape, so it costs little."]],
  ['2.31.147', ["The restaurant put straight: the last booth's table and chairs no longer go through the foyer wall, the dessert trolley isn't half inside a planter, the lobster tank is a real tank clear of the booth chairs, the wall lamps' shades sit on their sockets, the cake, candles, hob rings and wine glass sit on things instead of hovering, the street windows and their curtain rails are on the wall, the PRIVATE DINING ROOM sign is on the glass, and the wine list sign doesn't flicker. Everywhere: wall trims stop at corners instead of running on inside the next wall."]],
  ['2.31.146', ["Fixes the game not starting on 2.31.145."]],
  ['2.31.145', ["The pub's bar, lights and fittings rebuilt in detail: panelled bar front with a brass foot rail, proper beer taps and hand pumps, labelled bottles on optics, an espresso machine, copper globe lamps, green enamel shades, antler chandeliers with candle cups, candles in glass holders, TVs on brackets, fruit machines and the DJ decks."]],
  ['2.31.144', ["More foods rebuilt in detail: broccoli is a head of hundreds of tiny florets, celery has real leaves, the cucumber's skin is warty, and the Lidl muffin, cinnamon swirl, iced finger and pretzel have chunkier chips, more icing, crumbs and big salt flakes."]],
  ['2.31.143', ["Thirteen foods rebuilt in far more detail: the doughnut (thick icing, chocolate zig-zag), hot dog, kebab, fried chicken, cookie, ice cream, sausage roll (flaky layers), nuggets in a printed box, Cornish pasty, burrito in crinkled foil, Belgian waffle with deep pockets and syrup, a stack of pancakes with melting butter, and a cupcake with a piped star swirl."]],
  ['2.31.142', ["The pub is being remodelled, piece by piece. First the seats and tables: the wheelback chairs now have a dished seat, splayed turned legs with a stretcher, a pierced wheel in the back and turned spindles; the bar chairs a welted cushion and a deep button-tufted back; the booths a channelled back, welted cushions and an oak base; the stools a buttoned seat and a foot ring; the oak tables rounded tops, apron rails and tapered legs. And everything in the pub now looks like what it is made of: wood grain, leather, brushed metal, shiny glaze, painted walls, and real relief on the brick, tiles and carpet."]],
  ['2.31.141', ["Eating never stutters on phones: each bite's shape is cut a little at a time between frames instead of all at once, so big detailed foods like the burger and pizza don't freeze the game for a moment when you bite them."]],
  ['2.31.140', ["Ronnie's bedroom put straight: the window blinds hang level instead of slanting through the desk, the mouse is back on the desk, the headphones and wardrobe knobs aren't floating, Tommy's photo is clear of the lamp, the pizza boxes don't cut into the bed, nothing flickers on the duvet or the snack station sign, and the empty cans keep off the furniture, the shelves and each other."]],
  ['2.31.139', ["The home screen is plainer: the fullness bar, Ronnie's growing belly and the cracking and shattering are gone (shake rain, golden food, knock-back and sleep stay). The tutorial is gone. Every mode's start ticket now looks alike with no picture, like RUN THE PUB's, and fits on a phone on its side. Splash cards and pop-up words are navy, brass and cream, and the Search and Destroy kill feed stays clear of the ammo box."]],
  ['2.31.138', ["The bacon bap is off the menu. Crisps, churros, onion rings, chocolate, the burger and pizza are rebuilt in far more detail. No food is see-through any more (no seeds showing through the bottom of the bun), and a bite now shows a filled inside instead of a hollow shell."]],
  ['2.31.137', ["THE WHOLE SQUAD's top-left meter is the new ring and stack: the mode name small on top, your face in its ring with the size badge, the burger count, your size name, a thin progress bar, a COMBO line with how far to the next size, and an x3 COMBO chip underneath."]],
  ['2.31.136', ["Settings fits every phone again: its buttons sit two to a row, so DEVELOPER MODE is never off the bottom of a small screen or under CLOSE."]],
  ['2.31.135', ["VR is paused for now (not gone): the game no longer offers the headset, so a Quest's browser plays the normal on-screen game. It'll be back."]],
  ['2.31.134', ["Attacks have far less writing on them: one short line up top, under PAUSE / CHAT / MIC, says what's happening, and nothing at the bottom, so you can see the attack itself (the cards, big words and bottom strips are gone; the bursts and flags are smaller and stay out of the middle)."]],
  ['2.31.133', ["Home screen extras: shake your phone (or press R) and the food rains harder. Tap Ronnie and he gets knocked back from where you hit him. A rare golden, sparkly food turns up now and then. Leave him alone and he falls asleep (tap him to wake him). There's a little fullness bar: feed him and his belly grows, your buttons start to crack, and when he's full the whole screen shatters and starts again. A buzz when he eats."]],
  ['2.31.132', ["Every attack has the screen to itself: while its scene plays only PAUSE, CHAT and MIC stay up, nothing pops up over it (banners, cards and speech wait until the end), and everything comes back after. Every attacker's words now fit a phone held upright (Dylan's and Connor's were off the bottom), on its side and on a computer."]],
  ['2.31.131', ["Proper chips and a proper taco up close: crinkle-cut chips of all lengths fanning out of the tub, crispy brown tips, salt and a dab of ketchup; a crunchy folded shell packed with mince, shredded lettuce, diced tomato, grated cheese and soured cream, some of it spilling over. Bites still come out of both."]],
  ['2.31.130', ["MONSTOR is spelt MONSTER now, everywhere: the can, the Lidl and pub fridges, the menus, and Ronnie and Tommy's lines"]],
  ['2.31.129', ["The warm-up bar, the READY card, the end-of-game buttons and the big middle banners (WARM-UP, STAGE...) wear the game's navy, brass and cream in every mode, not the old green and yellow", "RUN THE PUB's start ticket has no picture: a shorter ticket with a bigger name"]],
  ['2.31.128', ["The loading screen: everyone in it is a different person (no more two of the same mate), and the camera stays still with the whole place in view; only the people, the car, the clouds and the lights move."]],
  ['2.31.127', ["Realer food up close: new detailed fruit, veg and Lidl bakery (an apple with its leaf, a four-lobed pepper, a ridged banana, a rolled croissant, a slashed baguette, a salted pretzel and more; the broccoli is still cross), and all the close-up food now catches the light like real food: crust pores and crumb, shiny sauce, icing and apples. Still takes a proper bite out of everything with more than one bite."]],
  ['2.31.126', ["The little yellow warning circle on the home screen (it shows after the game closed or hit an error) sits left of the corner buttons now, not on top of FRIENDS; tap it to see what happened"]],
  ['2.31.125', ["Joining a mate (a friend's JOIN, an invite, a link) asks WHO ARE YOU? first, every time, before you're in the room", "Aidan O shows up as Aidan O for everyone, not a white blob with Ronnie's head on it", "Nobody is ever drawn as that stand-in body again"]],
  ['2.31.124', ["Lidl's trolley is a proper trolley: a wire basket you can see through with the shopping down inside it (poking out over the top), the child seat, the handle, the frame and four castors.", "The loading screen is one living scene: the squad walk past in front of the place, not in a strip under it, and the camera drifts slowly across and pushes in, the rooftops behind moving less than the kerb in front."]],
  ['2.31.123', ["Home screen: the flat food falling down the sides is just decoration now. You can't grab it and it never gets in the way of a button; only the 3D food round Ronnie can be dragged or flicked into his mouth (a bad one still gets spat out)."]],
  ['2.31.122', ["The squad is bigger in the pictures: about 1.5x in the map and loading pictures, standing in front of the whole building, and 1.4x in the game pictures. Lewis's BMW is out front on the drive at full size, not tiny next to Ian."]],
  ['2.31.121', ["FRIENDS: pick a username (your mates search for it) and a picture (a squad face, or your own photo); add mates by username, from the room (ADD FRIEND on their card) or from RECENT PLAYERS; see who's online, in a room or playing what and where; JOIN their room or INVITE them; requests, remove and block; back up your account in SETTINGS", "The bell (top left on the menus, by the pause button in a game) holds friend requests, invites and accepted requests: no pop-ups in the middle of the screen", "Friends switch on when the server's updated: until then the button says SOON"]],
  ['2.31.119', ["Clearer buttons on phones: SPRINT and EMOTE are bigger, with their own drawn icons, and sit snug round the joystick; SPRINTING fits in its button", "EAT no longer shows a second gold circle under it, and a button you can't use yet is dimmed but still readable", "Pause, chat and the mic are bigger, navy and gold with clear icons; the mic shows a red line when it's off", "Pause menu: RESTART ROUND has one icon, VOICE CHAT just says ON or OFF, and the GAME MODE list scrolls above BACK so nothing hides under it", "Speech bubbles keep clear of the attack card and the corner buttons"]],
  ['2.31.118', ["The map picker's picture is much bigger on phones held upright, with the games list tucked in small underneath", "The map and game pictures and the loading screen now star the squad, hand-drawn in the new comic style (Ronnie and Chloe at La Grande Portion, Lewis and Ian at Lewis's, a random few of the lads everywhere else), walking properly", "Real-looking cars (Lewis's black BMW, Ian's battered old estate) and more detail on Lewis's house and La Grande Portion", "Lidl's picture has Aidan O and Ollie on shift out the front, and the Oysterfleet and Lidl are drawn in proper detail (brick, tiles, gutters, cladding, glass)", "Arms in the pictures bend the right way: no more arms crossed over faces"]],
  ['2.31.117', ["Home screen: Ronnie talks in his real voice when you tap him (and finishes his line first), gets angrier the more you poke him and cools off again, and gets hangry if nobody feeds him", "Feed him yourself: drag or flick the falling food onto his mouth (a proper single chomp, a happy word now and then; broccoli gets spat out). Leave it alone and a glowing food and a FEED RONNIE tag show you how", "The falling food has the game's bold ink outline, and the devices row is smaller"]],
  ['2.31.116', ["Ben's attack is redrawn in the new comic-ink style: Ben and Ronnie full body, the words up top where you can read them"]],
  ['2.31.115', ["The eat meter shows your own character's face from the moment you start, not a smiley until your first bite", "The eat meter is as sharp as the rest of the screen on phones and computers (drawn at your screen's own pixels, with sharper faces), and crisper on your wrist in VR", "No more glow round the faces on the eat meter"]],
  ['2.31.114', ["The eat meter's ring shows everyone's new hand-drawn comic faces instead of the 3D portraits"]],
  ['2.31.113', ["A new eat meter in the top corner: your face in a gold ring that fills up to your next size, with the size on the ring, what you've eaten, your size's name and a thin bar for your combo. The same on the wrist in VR"]],
  ['2.31.112', ["The Oysterfleet's wallpaper no longer shows on the outside of the building round the gambling room's corner: it's brick out there now, like the rest"]],
  ['2.31.110', ["No more slab of ceiling hanging out over the brick walls outside the Oysterfleet (beside the gambling room and the conservatory): the ceiling covers the rooms only, inside looks just the same", "Speech bubbles sit right over people's heads: the tail points at the top of the head, near or far, sat down or grown to a bigger stage, and on everyone's phone in multiplayer, not just the host's"]],
  ['2.31.111', ["The home screen's eating is real now: the logo's bite, tapping Ronnie, the food he munches and the snacks you catch all play recorded bites (four of them, a slightly different pitch each time) instead of beeps, the bad snack is a real BLEURGH and his swallow a real gulp"]],
  ['2.31.109', ["No more emojis anywhere: every symbol in the game is now one of its own hand-drawn icons, the same on phones, computers and the Quest", "The in-game HUD is restyled in the game's navy, brass and cream: EAT and THROW, the timers, pills, banners, combo, score and the wrist HUD", "The eat meter in the top corner is sharp now and more detailed: a stage pip for every size, a proper progress bar and clear numbers", "When someone attacks you, a small arrow under the card points to where they are and turns as you do (on the wrist in VR)", "The food on the menus falls properly again instead of sticking along the top"]],
  ['2.31.108', ["Every game's picture is back to one picture from its own angle, no more cuts between camera shots, but much more detailed: windows, lamps, a dartboard and darts in the lounge, moonlight and chairs up on the tables for Imposter, the beer garden behind the fence for Prop Hunt, the back of the pub for Search & Destroy, the Oysterfleet behind Giant Lewis, the dogs and the washing line at Lewis's, the real Oysterfleet front for Free Roam, and Date Night's table with Ben waiting on the couple behind"]],
  ['2.31.107', ["The map and game pickers hold still: swiping through maps or tapping games no longer moves the picture, the sign, the strip, the cards or NEXT up and down"]],
  ['2.31.106', ["Real background sound everywhere: every area has its own quiet recorded ambience (the bar, the conservatory, the beer garden, the car park, the restaurant, Lidl and its car park, Lewis's house, garage, front and back garden, the bedroom). Walk from room to room and it fades smoothly from one to the next, and near a doorway you faintly hear the room next door. Much quieter than before."]],
  ['2.31.105', ["Tommy's back in his old model, with much better eyes: proper whites, blue-grey irises with a darker ring, pupils, a shine in each eye and a lash line. They're part of his model now, so they move with his head and never drift, and he doesn't blink any more."]],
  ['2.31.104', ["Every game's picture is now a little film when you pick it: three or four shots of the real place from different angles (the map from above, a wide shot, a close-up, your point of view), with a card saying where you are and what you do there, and labels pointing things out. Run the Pub goes from the bar to the tables to a scrap in the conservatory, Search & Destroy shows both bomb sites and the car park, Date Night has its own now, and everyone is their real height."]],
  ['2.31.103', ["A new PLAY screen for every game, on phones, computers and the Quest: a fight poster with the game's picture in a ring frame, its name in big letters, a red 'RONNIE vs ...' strap, the three things to know and an ADMIT stamp on PLAY. Hand-drawn icons, no emojis."]],
  ['2.31.102', ["The map pictures and loading screens are in real proportions now: cars are a real car's length next to the people, doors and windows, and the plane is bigger than a person. Lewis's house: Lewis polishing his BMW, Ian back from fishing in his banged-up old car (rods on the roof, the net out the back, his tackle box) telling Lewis about the one that got away, and the two dogs, a poodle and a little black one, running up and down. Lidl: Aidan O and Ollie out the front in their Lidl tops, Ollie waving folk in and Aidan bringing the trolleys back. La Grande Portion: Ronnie and Chloe walking in through the front door (Ronnie first, naturally). And everyone in every picture moves now."]],
  ['2.31.101', ["MEET THE SQUAD and WHO ARE YOU? are much more colourful: every card is a stronger, deep tint of that character's own colour with a coloured band across the top, a glow and a coloured ring round the face.", "The next and last map peek in behind the picture before you swipe", "The game you start on is moving straight away", "Menu clicks sound a little different each time", "The FPS box is hidden for everyone (the pause menu's FPS / PING button brings it back; tap it to hide it again)"]],
  ['2.31.100', ["New map and game pickers (the ones you picked): the map is a big framed picture with its name on a pub sign, a strip of every map and a menu of its games with how many each is for (in a room the solo-only maps aren't on it). The games are picture cards two across, still until you tap one; the picked game's choices (how busy, how many players, bots) come up underneath. Every game's picture redrawn to fit its card, nothing cut off"]],
  ['2.31.99', ["No more bomb on the loading screens: Search & Destroy's loading picture is just the town, and the plane's banner is on about a stray bag."]],
  ['2.31.98', ["The card pickers: no little sparkles on the pictures, the cards either side show just their pictures (nothing overlaps), a room's map list hides the solo-only maps, and the pause menu's GAME MODE uses the same fan"]],
  ['2.31.97', ["Search & Destroy's bomb is just THE BOMB now, a proper round cartoon bomb with a fizzing fuse and a timer", "The loading screen holds still (no more swaying picture) and Ronnie and his mate walk properly: two legs, arms swinging"]],
  ['2.31.96', ["Everyone's face shows (Aidan O's was a ? in WHO ARE YOU? and the lobby), each character card has its own muted colour again, NEXT stays clear of the cards, no food drifting over the cards or the lobby, calmer HOST and YOU badges, and the first loading screen is the menus' navy"]],
  ['2.31.95', ["New map and game pickers: a 3D fan of cards (swipe, drag, arrows or tap the strip), 1 · MAP then 2 · GAME, and under the cards just the game at the place, what it is and how many can play"]],
  ['2.31.94', ["The loading screen is now a whole scene of the place you're going to: sky to the top, a plane towing a banner, a car going by, Ronnie and a mate walking past with a burger and the pints", "The map and game-mode pictures have more going on: the lads outside the Oysterfleet, Lewis polishing his car, Ronnie gaming in bed, steam, flickering signs, birds and cars", "No more random flying sparkles on the pictures"]],
  ['2.31.93', ["The thrown-out film is brighter and never films through a parked car", "Lidl's car park lamps light the tarmac at night", "Recorded reloads end with the reload, and the sound cache can't grow forever", "Search & Destroy's site markers no longer sit on top of each other on a phone on its side"]],
  ['2.31.92', ["Lidl's car park and front now get the night and the rain, seen from the windows too", "The end receipt starts below the pause button; the Imposter case file's paperclip is off its heading; speech bubbles stay off the bar's GUINNESS TAP sign; Hoover and Harry's catch throw the big phone crumbs"]],
  ['2.31.91', ["La Grande Portion is candlelit, not pitch black: cream panelling, damask walls, brass wall lights and a gold coffered ceiling", "Oysterfleet conservatory gets a real glass roof (you can see the sky), hanging baskets and wicker chairs", "Beer garden: a warm cedar gazebo roof with a lit boarded ceiling, rippling stream, softer hedges", "Lewis's front: deeper windows with reflections, a plinth, wheelie bins, a gate and paving slabs", "Ronnie's bedroom: a pendant light, a daylight pool, panelled wardrobe, picture rail and coving", "The pub's antler chandeliers glow warm instead of black blobs"]],
  ['2.31.90', ["Bites you can see on a phone: big crumbs fly up from the bottom of the screen, a white bite-mark flash and the food squishes with the chomp", "A +KCAL sticker flies from your food to the calorie counter and lands next to it", "Combos give the view a little jolt and a kick", "The boss flexes then roars at you when it lands", "The lads talk with their hands by their sides, not arms out like a scarecrow"]],
  ['2.31.89', ["Nothing on the screen sits on anything else any more: the attack card is back in the middle of a phone (sliding clear of the panels and buttons), the countdown, banners, Date Night's film title and the eat meter keep apart", "Speech bubbles grow with distance so the words stay readable on a phone, the title screen's falling food stays off the RONNIE logo, and the combo tag sits clear of the KCAL bar"]],
  ['2.31.88', ["On a phone held upright the attack card comes up at the top, not over the middle of the screen", "The receipt has a YOUR GAME row: your bites, best combo, hits and time", "In the headset the wrist box sits in a proper watch housing", "Bigger words in the speech bubbles", "You can't walk inside the boss any more", "Everyone breathes, shifts their weight and turns a little while they stand about", "CHOMP! and the combo words stay out of the middle and out from behind the eat-off clock"]],
  ['2.31.87', ["Lidl: LED ceiling panels, a shiny floor that reflects them, and fuller shelves", "Sun pours through the Oysterfleet conservatory's windows", "Festoon lights round the beer garden bar, thicker hedges, and real oil paintings on the pub's walls", "Ronnie's bedroom: a proper rug, a beanbag, a bedside lamp, pizza boxes and laundry"]],
  ['2.31.86', ["Lights, candles and sparks glow (phones and computers)", "Bites throw rounded crumbs of the food and flick sauce that splats on the floor", "The +points after each bite pop up like a sticker"]],
  ['2.31.85', ["The Oysterfleet from the car park is one real building now, like the photos: the gold name left of the porch, the long glazed walkway on the right leading to the new hotel block"]],
  ['2.31.84', ["Cleaner loading screen: just LOADING, the map, the mode and the pint, with one funny line from the squad"]],
  ['2.31.83', ["Ronnie has a new voice: all his lines remade (the one the owner picked)"]],
  ['2.31.82', ["Bigger picture cards in the pickers, no food drifting over the titles", "Run the Pub: you start looking at the crowd", "Settings fit a phone on its side (CLOSE always reachable)", "Search & Destroy's kill feed lines no longer run off the screen"]],
  ['2.31.81', ["Every mode's screens have their own look: Imposter's case file and mugshot line-up, Prop Hunt's shooting gallery, a header on each mode's receipt; no more odd yellow outline"]],
  ['2.31.80', ["A new loading screen: the place you're going to, lights coming on and punters walking in, with a pint that fills up as it loads"]],
  ['2.31.79', ["Imposter: no name tags over anyone during the game", "Getting voted out now gets you thrown out of the Oysterfleet: a bouncer, a flying pint, the doors slamming, and the verdict chalked up under the neon sign"]],
  ['2.31.78', ["Getting bigger makes you much WIDER, not much taller: no more head through the door frames at size 10"]],
  ['2.31.77', ["The tellies work: 50 programmes (football, the news, game shows, adverts) flicking between channels on their own"]],
  ['2.31.76', ["Tommy is his real 3D scan now, the same one as the Boxing Day quiz"]],
  ['2.31.75', ["The Oysterfleet's front rebuilt from real photos: the glass link, dormers, flower barrels, the red lamp and the big maroon sign by the road", "Lidl has a proper outside now: glass front, canopy, logo signs and a car park", "Lewis's house front, from the real thing"]],
  ['2.31.74', ["Every menu in the new navy, brass and cream with sleek icons", "Pick your place and game by swiping big picture cards, with the choices (night, players, difficulty) just above NEXT: no more scrolling", "The Oysterfleet, Lidl and Lewis's house pictures redrawn from the real places"]],
  ['2.31.73', ["Run the Pub: you start behind the bar every night, and the pub's already busy when you open (rammed at the cup final)", "You can pick a glass up from under the Guinness tap (or a mug from the coffee machine) on a phone again"]],
  ['2.31.72', ["The eat-off: a big 60-second countdown at the top, food and calorie counters that roll up as you eat, and your score against theirs", "The end-of-game receipt stays on screen now in every mode (it used to flash and vanish), and Supermarket Sweep has one too", "Recorded sounds for every emote, mini-game, attack, power-up, punch and throw"]],
  ['2.31.71', ["Real recorded sounds: every food has its own bite, every drink its own glug, every gun its own shot and reload (the shotgun loads shell by shell, the sniper works its bolt), footsteps on every floor"]],
  ['2.31.70', ["Proper eating sounds: crunching, chewing, glugging, slurping, a can cracking open, a gulp and an ahh, matched to what you're eating or drinking"]],
  ['2.31.69', ["The home screen keeps its blue, now a deeper navy (with brass and cream)"]],
  ['2.31.68', ["A new home screen: Saloon Bar colours (oxblood, brass and cream), the logo drops in and gets a bite taken out of it, a juicy PLAY button, sleek new icons, your device lit up (and ENTER VR when you can), a jingle, and the whole screen used"]],
  ['2.31.67', ["Nobody talks over anybody any more: one voice at a time, and an attack always gets the first word", "Tommy says his emote lines out loud (and dozens more of his lines now have his real voice)", "When someone attacks you, you turn to look at them, and they sprint over if they're far away", "Harry swipes YES on everyone, faster and faster, and doesn't start feeding you after", "Ben's Turkey trip is half as long and much easier to follow", "Lewis's garden: a proper wheelbarrow, mower, tools, gnome, bird bath and more", "No more glitching off the sunbeds and chairs at Lewis's"]],
  ['2.31.66', ["No more bushes growing through the gents' wall (or anywhere else indoors)", "Alfie's TOP BINS goes in the goal in front of him, not behind", "Aidan is now Aidan O, so you can tell him from Aidan W"]],
  ['2.31.65', ["Prop Hunt: crosshair, a big new practice range with moving targets, fewer random objects, jump up onto tables", "Emotes stop when you start moving", "Search & Destroy on iPad: proper layout, round end stays up with a countdown to the next round, no more pick-up rings", "Better looking pub, garden and Lidl, and the back of the Oysterfleet finished properly", "Better colour on phones, speech bubbles kept out of the middle", "A wrong developer code never locks you out"]],
  ['2.31.64', ["Game picker: cleaner cards, just the picture and name (the choices are in STEP 2), bigger pictures, fits iPads"]],
  ['2.31.63', ["Search & Destroy: the FPS / PING box no longer sits on your health bar"]],
  ['2.31.62', ["Better looks: real reflections on metal and glass, soft shadows in corners and under everyone, moodier lighting indoors", "Leafy trees and hedges, a proper Lidl ceiling and boxes, real ceiling lights", "Detailed guns, relaxed arms, warmer skies, a colour grade on PC and Quest", "Lighter on phone memory"]],
  ['2.31.61', ["New in-play coach teaches each mode as you play (SKIP any time, REPLAY in Settings)", "Juicier: combo colours, big stage-ups, a power-up reel, hit-stop, stars, rolling counters, a frantic last 30 seconds", "Real bites out of your food, crumbs, leftovers, steam and cold drips", "Every hit, pick-up and power-up now shows on screen too, so you can play muted"]],
  ['2.31.60', ["Brand new game picker: drawn scenes for every mode and place, one card per game, choices (players, difficulty, bots) pop up under it", "Search & Destroy: no more spawning in before teams are picked, a full-screen gun shop, spin the camera round who you're watching, plain red bomb sites, a proper explosion"]],
  ['2.31.59', ["No more freeze between rounds in Search & Destroy and Prop Hunt"]],
  ['2.31.58', ["Gentler first load: graphics are prepared a few at a time, so phones don't choke the first time you play a mode"]],
  ['2.31.57', ["Hits, footsteps and pick-ups vary their pitch more, so the same sound never gets samey"]],
  ['2.31.56', ["Search & Destroy: attackers can also start at the back of the restaurant", "Real gear with real guns: HEALTH KIT, THE BOMB, red v blue teams (FOOD WEAPONS brings the food back)", "Defusing: you lie on the floor typing on a laptop, bots too"]],
  ['2.31.55', ["New look for the game-mode cards, the pause menu and the game-mode changer", "Prop Hunt: seekers get clues when nobody's been found for a while (a squeak, the area, a sparkle)", "Search & Destroy shop: slimmer top bar, the gun spins in its own box, TAKE IT closes the shop", "Search & Destroy: attackers start in the car park, no more pub-door spawn", "SPRINT no longer sticks on from the last game", "Characters keep full detail when the game lowers its graphics to keep up", "Lighter loading at the pub, for fewer phone crashes"]],
  ['2.31.54', ["Search & Destroy's commentator talks guns and bombs, not food (no more 'sausaged' or 'dinner money')", "Pausing hides the Search & Destroy shop and HUD behind the menu"]],
  ['2.31.53', ["Sound always comes on: the first tap anywhere starts it, every time you load the game", "The 'game closed' note is a yellow warning circle with a red number in its corner"]],
  ['2.31.52', ["The 'game closed' note is now a little red circle with a number: tap it for the details, to fold it away, CLEAR to get rid of it"]],
  ['2.31.51', ["Search & Destroy: every gun is free, two of each type, pick any you like", "Guns have a range now: only snipers hit from across the map", "No more shots through the pillars by the fruit machine or the TV wall", "Bot difficulty for Search & Destroy (NORMAL is easier than before)", "Faster sprint; straight to the spawns with no GO screen; kill feed under the map; team label top left", "Smaller joystick with SPRINT and EMOTE tucked round it", "Fixed multiplayer games starting twice on a first launch", "MAIN MENU asks you once", "Posts gone from the garden bridge, and a second bridge on the left", "The 'game closed' note is a small notice in the top right"]],
  ['2.31.50', ["Prop Hunt seekers warm up on a practice range away from the map while the hiders hide", "Hiders get one flashbang a round, and a JUMP button: lock in mid-air to float there", "Seekers get an AIM button", "SWAP is instant and tells you what you are now", "Bot difficulty: EASY, NORMAL or HARD", "A won round ends at once, no waiting out the clock"]],
  ['2.31.49', ["Search & Destroy and Prop Hunt screens decluttered: score top middle, map top right, room code and notes top left, health bar at the bottom, smaller buttons, nothing in the middle of the screen", "Real guns by default (FOOD WEAPONS in settings brings the food guns back); aiming shows a clear red-dot sight", "Gun shop: pick a type first, then the gun", "Prop Hunt seekers get a SHOOT button", "START sits in a corner, and the warm-up is quieter (only the narrator)"]],
  ['2.31.48', ["Ronnie's first line in Date Night is heard now (voices wait a little longer for their clip the first time)"]],
  ['2.31.47', ["QUALITY setting (AUTO, ULTRA, HIGH, MEDIUM, LOW): PC gets Ultra (smoother, more detailed characters and sharper shadows), phones stay as they were, Quest gets Medium; AUTO steps down if the game slows", "Search & Destroy: the A/B and bomb markers never sit on your buttons, the score bar or the feed"]],
  ['2.31.46', ["Search & Destroy: other players and bots crouch for real and lower their gun when they sprint"]],
  ['2.31.45', ["Search & Destroy: three new guns: the SCOTCH EGG LAUNCHER (splash damage that walls stop), the HOT SAUCE FLAMER and the CHIP FORK CROSSBOW", "Getting shot: flinch, a red arrow to where it came from, red edges and muffled sound when you're low; bodies fall the way the shot pushed them", "Headset players' tracked fingers no longer snap for others; no more shirt tearing at the hips when a big character sprints"]],
  ['2.31.44', ["Test fixes behind the scenes"]],
  ['2.31.43', ["Ronnie rebuilt from his original scans: the most detailed character in the game, with a sharp face", "Search & Destroy: everyone holds each gun properly (rifles at the shoulder, pistols two-handed, gatling at the hip), and heavier guns slow you down"]],
  ['2.31.42', ["Date Night is a STORY MODE: proper film camera shots at eye level (no more low shot from behind), and no power-ups", "Search & Destroy: a real bomb with clear A/B sites, new team spawns, a close spectate camera, a sound for every gun, and a new gun picker with 22 seconds to buy"]],
  ['2.31.41', ["A proper detailed pint of Guinness everywhere, held round the glass; Aidan's pint attack drains into your mouth", "Boss Fight at the pub: the car park or the beer garden, picked at random", "Ronnie speaks in his own voice in every mode, and a narrator reads Date Night, the attack cards and the banners", "Tommy's Run the Pub lines are about your bar work now (and he's Chelsea through and through)", "Developer mode: a MODELS page with every character at sizes 1 to 10"]],
  ['2.31.40', ["Prop Hunt: squad bots fill the room to 6 players, hiding and seeking like people", "A map in every place: a small one in the corner and a full one to tap open (Search & Destroy, Prop Hunt, free roam)", "Search & Destroy: no shooting through walls; windows stop the first shot and smash, then you can shoot through", "Search & Destroy: 150 health, a new gun shop with details, crouch and sprint, team badge, markers to the bomb sites"]],
  ['2.31.39', ["Everyone walks, jogs and sprints properly: feet planted where they land, knees driving and arms pumping at a sprint, heavier bodies waddling and bouncing, leaning into turns, real steps when starting and stopping"]],
  ['2.31.38', ["Multiplayer fixes: the new host gets CHOOSE THE GAME when the host leaves, no more two hosts after a reload, nobody spawns in walls with 5+ players, Sweep food right for guests, no ghost players holding up READY, locked rooms stay locked, hosts keep hosting through updates, ROOM FULL message", "Settings, CHAT and the mic stay in the top-right corner in every mode"]],
  ['2.31.37', ["Search & Destroy is now multiplayer only (host a room on your own and bots fill both teams)"]],
  ['2.31.36', ["Search & Destroy: a proper end-of-match scoreboard (winner, both teams, kills and deaths) with PLAY AGAIN and RETURN TO LOBBY, and the live HUD and bomb prompt cleared away", "No more stray pint standing in the middle of the pub floor"]],
  ['2.31.35', ["Search & Destroy: bots fill every empty slot so teams are always full, nine food guns with recoil, reloads, aiming and sidearms, a dinner money shop, a scoreboard, a death recap, and much more detail on the sites, the bomb and the effects"]],
  ['2.31.34', ["Checked every way a game loads (solo, rooms, the test room, VR, every mode after every mode) for crashes; characters are built with less wasted memory while a level loads"]],
  ['2.31.33', ["If your phone closes the game, the title screen now says what it was doing (and the last error), so it can be passed on", "Search & Destroy: the READY card shows the & again, and in developer mode the >_ DEV button no longer covers GUNS"]],
  ['2.31.32', ["NEW MODE: Search & Destroy on the pub, Lidl and Lewis's. THE GREASY SPOONS v THE SALAD DODGERS: plant or defuse THE BOMB, no respawns, first to 4", "Pick a gun every round: Ketchup Blaster, Baked Bean Shotgun, Sausage Sniper, Squirty Cheese SMG, MONSTOR AR or the Gravy Gatling. Health, armour, reloads and headshots", "Ammo, burgers, kebabs, stab vests and perks hidden round the map. Solo with squad bots or up to 12 in a room"]],
  ['2.31.31', ["Date Night: no more Tommy (or the lads at the other tables) chatting in the background. Only Chloe and whoever's in the film talk", "La Grande Portion is single player only now"]],
  ['2.31.30', ["Run the Pub punters are far more detailed (clothes, hair, bellies, red noses, hen parties) with about ten times the moves: proper fights, arguments you can calm down, and sing-songs that spread round the tables", "Everyone sits properly on every chair, sofa and bench, feet on the floor and arms on the table", "Dylan's attack is now full-passion Oasis: mic stand, tambourine, down on his haunches for the big note, pointing right at you"]],
  ['2.31.29', ["Date Night rebuilt: 31 films, twice as many, with more acting and camera moves. The story starts straight away and you can't skip it", "You stay sat at the table at Chloe's eye level (look around, no walking); the game takes you to the loo or outside when it needs to", "Every Date Night game has a GET READY card, simpler buttons and rounds that get harder (new: wine tasting, chef's spoons, fire alarm, power cut, Darren the ex, Mum rings, Noah's scrum and more)"]],
  ['2.31.28', ["Ian's Barbecue: Ian's a big lad now. Hit him 10 to 15 times (slaps, punches, thrown food) to knock him over. Pushing him off or barging him counts as 3 hits"]],
  ['2.31.27', ["Fixed the dev test room's test players"]],
  ['2.31.26', ["Imposter kills are a knife now: two quick stabs", "Ian's Barbecue: Ian comes for you faster and sooner; knock him over FIVE times to win; force-fed three times and it's game over", "The end of a game: the receipt stays put, and the FPS / PING readout's moved off the buttons", "Lidl plays quiet supermarket radio; the pub, the garden and the house have their own quiet background", "Run the Pub's TO DO and ORDERS don't flicker", "You don't see your own character's hand while you eat", "Multiplayer: Lewis's jug (and everyone's props) stay in their hands, not on the pub floor", "Dev test room: the test players vote and ready up straight away"]],
  ['2.31.25', ["Imposter: in a meeting, PAUSE, CHAT and VOICE work over the vote screen, so you can talk it over"]],
  ['2.31.24', ["Date Night is now a night of little films with Chloe: she looks away (cram it in before she turns back), the waiter (Ben's secret order, the dessert trolley, the napkin trick), Chloe goes to the loo (raid the restaurant and get back in time), and the lads come over (Harry's dating disasters, Oliver's camera, Aidan and Connor's shell game, Dylan's Wonderwall, Ethan's free kick). Get caught and she has words"]],
  ['2.31.23', ["Ian's Barbecue is a new game: Ian cooks, then comes after you with a 'healthy' burger or hot dog. He asks, then insists, then FORCES it: TAP TAP TAP to fight him off. Eat junk to get big enough to knock him over (STAGE 3), or walk straight through him (STAGE 5). Three knock-downs and he gives up"]],
  ['2.31.22', ["Going off the game for a moment and coming back works properly: hosting comes back to you, the food's still there, and the sound comes back", "Multiplayer: your own body no longer trails behind you (walking backwards you could see it)", "Boss Fight: punch the boss up close (a little damage; thrown food's still the big hitter)", "GAME MODE and RESTART are on everyone's pause menu (a guest's asks the host), and RESTART's in SETTINGS too", "LAST RECEIPT in the pause menu: look at the last game's receipt again", "Sweep: see everyone's trolleys in multiplayer; an opened Lidl bag disappears", "Dylan's attack always lands, even straight after his last one"]],
  ['2.31.21', ["The room chip (players · code) sits at the top in the middle, level with PAUSE, CHAT and VOICE (on an upright phone, just under them)"]],
  ['2.31.20', ["New attack cards: every squad member's attack has its own card, look and entrance (Dylan's gig ticket, Ben's boarding pass, Oliver's Polaroid with a real flash, Aidan's pint...)", "Multiplayer: the card says who's getting it (OLIVER BETH), and a target floats over their head", "Imposter: WATCH locks on to them and you swing the camera round them", "RESTART ROUND is in SETTINGS too; guests can ASK FOR A RESTART", "Run the Pub: one number per table"]],
  ['2.31.19', ["Imposter: a body is now the character that got killed, laid out on the floor (your own too, and Ronnie: it was a blue blob). The white outline stays on top of the blood as you walk up to it"]],
  ['2.31.18', ["Prop Hunt: no more picking what you hide as. When the host presses START, a fruit machine reel spins through the map's things and deals you one. Don't fancy it? SWAP spins again: two swaps a round, the red number on the button shows how many you've got left"]],
  ['2.31.17', ["Developer mode's test room: if your phone closed the game last time (\"A problem repeatedly occurred\"), the room now says what the game was doing when it happened (which menu, which loading step, or playing, and how many fake players), and so does the crash report"]],
  ['2.31.16', ["Run the Pub: tap the ORDERS or TO DO heading to fold that list away (it shows how many are in it), and again to open it. Your phone remembers", "Boss Fight: little YOUR HEALTH and YOUR POWER labels over your hearts and your power", "Developer mode no longer turns into a normal free roam when the page reloads itself for an update on the way in"]],
  ['2.31.15', ["Run the Pub on an upright phone: TO DO and ORDERS sit side by side under your box, in short form (ORDERS shows three drinks and how many more are waiting; TO DO shows each problem and just the step you're on), and they never come further down than about a third of the screen, so the middle and its banners stay clear. Speech bubbles keep out of their way too"]],
  ['2.31.14', ["Boss Fight food is twice the size: ammo for a giant, easy to spot, grab and hit with. In your hand on a phone it's its usual size (so it doesn't cover the screen), and big again the moment you throw it"]],
  ['2.31.13', ["The Boss Fight's big entrance: when you're playing as one of the squad, your own body (and anyone stood right by the camera) is left out of the shot. It used to fill the screen with the back of your own character"]],
  ['2.31.12', ["A small fix to the last update: someone moved to a new spot straight away (sat down, put at a till) doesn't remember which side of the furniture they were last on"]],
  ['2.31.11', ["Upright phones, every game checked: Run the Pub's TO DO list no longer covers the bottom of its box; the little labels in the corner box are big enough to read (if they don't all fit, the least important are left off); the fps number only shows in a headset or developer mode; Free Roam's box just counts what you've eaten; speech bubbles at the edge of the screen slide in so none of their words are cut off"]],
  ['2.31.10', ["Pop-ups don't pile up any more: the eating words, the +numbers and the combos replace each other instead of stacking, and slide clear of the eat meter and the banner. The attack card comes first (the banner and the hint step aside for it), and speech bubbles rise over anything in the way or wait until there's room. The attack card now shrinks away where it is instead of flying up through the eat meter"]],
  ['2.31.9', ["You have to be stood by something to press it now: ping pong and darts (about 2m), the fruit machines, the lightbox sign, the music buttons and Run the Pub's bar stations. From further away it tells you to walk up to it"]],
  ['2.31.8', ["Developer mode's test room: it no longer drops you on the title screen. The update check could reload the page part-way through setting it up; now the room still opens (and an update while you're in a room takes you straight back into it)", "Knocked someone over? They get up and WALK back to their seat, till or job (they used to vanish straight back into it, metres away). They step into their seat smoothly, don't pop through benches any more, and don't attack you the second they're up"]],
  ['2.31.7', ["Settings always fits the screen with every button showing: the update notes scroll in their own box, so DEVELOPER MODE isn't hidden under CLOSE any more. On a phone on its side it's two columns (notes on the left, buttons on the right)"]],
  ['2.31.6', ["A menu open (pause, settings): nothing else shows. Prop Hunt's START, the touch controls, chat and voice used to show through the pause menu, and PLAY round the title screen's settings", "Boss Fight on a phone: the boss's card is one tidy row (face, name, hearts, power, phase) over the health bar; the danger warning and the boss's quotes take turns instead of stacking; no EMOTE button or room details in the fight; the chat lines never sit on SPRINT"]],
  ['2.31.5', ["Lidl: the chocolate and sweets by every till were floating in mid-air in front of their stand. They sit on proper shelves now (a ledge, brackets, and the coloured price rail along the front)"]],
  ['2.31.4', ["HOW TO PLAY pictures: Prop Hunt, Boss Fight, Imposter and Free Roam pages were blank boxes on an iPhone (it won't draw a really big emoji). They all show now, and Prop Hunt and the Boss Fight have proper pictures of their own (the toy gun, the taunts, the boss's slams and charges, your hearts)", "Prop Hunt's SEEKING page explains the toy gun: 4 hits and a hider's found"]],
  ['2.31.3', ["Phone fixes: the lobby's WHO'S READY list no longer runs off the left of the screen; the leaderboards' tabs all show (on a phone on its side the last row was cut off); settings' CLOSE sits on a solid bar; in a room, the chat box opens under the round icons instead of on top of them"]],
  ['2.31.2', ["A game ending while you were in a menu (like WEATHER & TIME) left PLAY AGAIN and RETURN TO LOBBY over the menu's buttons: the menu now closes for the receipt, and can't open over a finished game. A new test presses every button on every screen on a phone, both ways up"]],
  ['2.31.1', ["A tidier phone screen: PAUSE, CHAT and VOICE are one row of round icons in the corner (with the room chip, on its side), the Boss Fight has no top-left box (its big health bar says it all), and nothing sits on anything else in any mode", "Supermarket Sweep and The Whole Squad don't say the same thing twice (the trolley box / the NEXT ATTACK bar)"]],
  ['2.31.0', ["MULTIPLAYER WARM-UP: everyone goes into the map first and can walk about (no clock, no attacks, no boss yet). The host gets a big START button (and one in the pause menu, for headsets); everyone else waits for it. Anyone who joins late lands in the warm-up too", "Chat counts: a red number on the CHAT button shows how many messages you haven't read, in the lobby (even while the host's choosing the game) and in the game"]],
  ['2.30.1', ["Developer mode's test room opens every time: it no longer drops you on the title screen if the page reloads on the way, it says what it's doing while it sets up, and if it can't connect it tells you why with a TRY AGAIN button"]],
  ['2.30.0', ["DEVELOPER MODE: a new MULTIPLAYER page. Pick how many fake players (1 to 11) and open a test room: they join a real room with you, ready up, walk about and play along in every mode (hide and seek in Prop Hunt, jobs, kills and votes in Imposter, chipping at the boss). Add or take them away from the lobby's green bar"]],
  ['2.29.2', ["A phone on its side: the place cards fit (the picture was cut off at the top and the little floating props sat on the place's name)", "The Boss Fight's health bar hides while the pause menu's open (it showed on top of it)"]],
  ['2.29.1', ["No more cut-off text: the big banner at the start of a game goes onto two lines when it's long (Lidl's 'DODGE OLIVER & AIDAN W' ran off the sides) and always fits the screen", "A phone on its side: the READY screen's two cards sit side by side so LET'S EAT doesn't cover the game mode; the page dots don't sit on text", "The NEXT ATTACK bar and other notices hide while the pause menu's open (they showed on top of it); in the Boss Fight, hints go under the boss's health bar"]],
  ['2.29.0', ["Every mode only shows the buttons it uses: no EAT or THROW in Supermarket Sweep (you grab into the trolley), no EAT in Run the Pub unless there's a drink or the soda gun in your hand, and THROW is the big button in the Boss Fight", "The box in the top left fits the mode: the clock, Chloe's BUSTED hearts and LOOKING!, food off the grill, the next attack; Supermarket Sweep shows your trolley and Boss Fight the boss's health, your hearts and power", "Every popup looks better and moves better: a glassy card with a glow, a blurred backdrop, a smooth rise in and fade out (pause menu, settings, ready card, room sheets, chat, leaderboards, job screens, Imposter and Prop Hunt splashes...)"]],
  ['2.28.2', ["PROP HUNT: a new, much more detailed gun in proper dark gunmetal and black: red-dot sight, rail, slotted handguard, foregrip, curved mag, adjustable stock, flash hider, and just the orange toy safety tip for colour", "Hiders have HEALTH now: each shot takes 25. Get hit and you're unlocked with a burst of speed: RUN! Lose them for 6 seconds and you heal back up"]],
  ['2.28.1', ["The Prop Hunt gun got a proper going-over: a pressure gauge and red filler cap on the tank, a hose, cooling vents and screws on the sides, a vented barrel shroud, a three-prong muzzle, a ridged pump, grippy handle, sights and a little 'armed' light"]],
  ['2.28.0', ["PROP HUNT: the seekers have GUNS now. Shoot anything that looks off from right across the room; three hits finds a hider. Everyone sees and hears every shot, and you can see the gun in the seekers' hands", "Shoot the real thing (a keg that's just a keg) and it still costs you 10 . Hiders: you've been shot? MOVE!"]],
  ['2.27.11', ["CHOOSE THE GAME sits on its own bar along the bottom of the room, and the players scroll up clear of it (the bottom row was hidden behind it)"]],
  ['2.27.10', ["'Link copied!' in the room shows in its own little box and the players move down for it (it was hidden behind them)"]],
  ['2.27.9', ["FIXED: in multiplayer, other players' characters could stop showing (an error from the last update)"]],
  ['2.27.8', ["FIXED: Tommy's final ball (and Noah's tackle) could knock you down twice, the second time right after you got up. One attack, one fall"]],
  ['2.27.7', ["Your emote's camera swings round to IN FRONT of you every time (looking down at food or up used to send it round the side or behind you). You face where you were looking and stay that way till it's done"]],
  ['2.27.6', ["Boss Fight: the boss uses every one of its moves before repeating any (a quick fight could finish without you ever seeing the giant food throw)"]],
  ['2.27.5', ["The room's top bar (LEAVE, CHAT, INVITE, LINK, OPTIONS) goes right across the screen and stays at the top while you scroll the players"]],
  ['2.27.4', ["Multiplayer: the host can't start a game until everyone's READY. START tells you who you're waiting for", "Changing the game, restarting or playing again in a room: everyone gets a READY card first, and the host starts it when everyone's in", "Tap the players/ready count at the top of the room to see who hasn't readied up", "New room screen: the code and READY at the top, CHAT / INVITE / LINK / OPTIONS in the top-right corner, chat and options open with their own CLOSE", "Nothing overlaps at the screen's edges any more (the room chip, chat, voice, orders, scores, the attack countdown all stack neatly)", "The settings box scrolls and its CLOSE is always on screen (SOUND & FEEL used to push it off an iPhone)", "Imposter map: fits every phone screen, and much more detail (floors, room icons, furniture)", "The loading screen no longer swallows your first taps as it fades"]],
  ['2.27.3', ["FIXED: closing the pause menu (RESTART ROUND, RESUME...) could freeze the whole game so nothing could be pressed", "Buttons on phones work the moment your finger lifts (they used to wait, or miss the tap altogether). LET'S EAT always starts the game, and stays on screen on a landscape phone", "New pause menu: RESUME, then two columns of tiles (game mode, restart, character, voice chat, weather, settings) instead of a long list. Sound, sound & feel, controls and FPS are in SETTINGS. Every page's BACK stays on screen", "The developer button steps aside while the pause menu's open (it was covering BACK)"]],
  ['2.27.2', ["Picking who you are: a tap selects them straight away (it used to wait, or miss the tap if the list was still scrolling)"]],
  ['2.27.1', ["FIXED: mates joining (or coming back to) a room where a game's already going got stuck on 'waiting for the host'. They're now pulled straight into the game", "Only the host sees the ROOM OPTIONS, behind a button", "Lobby chat is a button too, with a red count of new messages"]],
  ['2.27.0', ["NEW: PROP HUNT (multiplayer, 2-12) at the pub, Lidl or Lewis's. Seekers count to 40 with their eyes shut while the hiders turn into a keg, a bin, a gnome, a trolley... and LOCK in. Check the wrong thing and it costs you health. Taunt for points (quack, kazoo, airhorn). Four rounds, teams swap, podium and awards", "NEW: WEATHER & DAY AND NIGHT (pause menu → WEATHER & TIME). Sun, cloud, drizzle, rain, downpours, thunderstorms with lightning, fog, snow that settles, hail, gales and heatwaves; AUTO changes it every few minutes. The sun crosses the sky with the shadows following, golden sunsets, stars and moonlight, lamps lighting the ground and the pub windows glowing at night. Puddles, rain on the windows, thunder you hear after the flash. In multiplayer the host picks", "The belly's looks are made while the game loads, so growing never waits on a slow phone"]],
  ['2.26.2', ["On a browser that can't do 3D, the loading screen says so clearly again (NO 3D ON THIS BROWSER, and what to try) instead of showing tips for ever"]],
  ['2.26.1', ["Imposter map: every job's name sits on its own tag, kept clear of the other jobs and the room names (no more names written over each other), and your jobs count isn't hidden under CLOSE any more"]],
  ['2.26.0', ["NEW: BOSS FIGHT (the pub's car park or Lewis's garden). A GIANT Noah, Lewis, Chloe or Tommy drops out of the sky. Three phases, every move marked on the floor first (get out of the red, get in the green), throw food at their head or the glowing weak spot, five hearts. On your own or everyone together", "The online leaderboards and RANKED EAT-OFF ratings are switched on", "The boss has a sound of its own for every move"]],
  ['2.25.1', ["Online leaderboards (the trophy on the title screen): your best eat-off, supermarket sweep and each Run the Pub night, with the name and character you play as online. Your rank goes on the receipt", "RANKED EAT-OFF in multiplayer (on the eat-off card): everyone in the room at once for 60 seconds, then placings and your online rating going up or down", "Voice chat: VOICE (under CHAT, and in the pause menu for VR) joins it; off until you press it. Who's talking glows on their name tag and down the side; the squad goes quiet while anyone's on it; a dropped line fixes itself", "Imposter: room options (kill cooldown, jobs each, meeting time, emergency meetings each, whether it says who was the imposter), a far more detailed map (every table and counter, your jobs named and numbered, a pulsing line to the nearest, a legend and how the team's doing), and a BEST MOMENT replay at the end (the double kill, the crowd, slowed down for the kill)", "Sounds: a sound of its own for nearly everything (about 90 new): every Imposter job, things landing by what they're made of, a full drink sloshing, glass shattering, the tip jar, the awards drumroll and stamps, people joining and leaving the room"]],
  ['2.25.0', ["Physics feel: everything behaves like what it is. Fruit bounces and rolls off across the floor, burgers land with a squish and wobble back into shape, glasses and cans clunk down and stand up, magazines flutter, chairs thud. Heavy things don't throw as far, and thrown things tumble end over end. Hard landings kick up a puff of dust", "A punch, a smash or getting hit shakes the view a little (phone and computer only, never in VR; turn it off in SOUND & FEEL)", "New loading screen: the place's colours, the game's card, food going into a chomping mouth, the steps ticking off (THE SQUAD, THE PLACE, THE FOOD, GO!) and a new funny tip every few seconds. It fits landscape phones too", "End of a game: up to three funny AWARDS stamped onto your receipt one by one (HOOVER OF THE YEAR, COMBO KING, TOMMY'S NEMESIS, CLEAN SHEET, TV LICENCE REVOKED, HUMAN PUNCHBAG, COUCH POTATO, TIP MAGNET, THE BOUNCER... 25 in all). Do nothing and you get the participation medal", "Run the Pub: pick your night: QUIET NIGHT (patient regulars), FRIDAY NIGHT, or CUP FINAL (rammed, impatient, kicking off, but big tips)", "Run the Pub: a TIP JAR on the bar next to the Guinness tap. Tips drop in as coins you can watch pile up, the label shows the total, the bar cheers every £10, and Lewis comes past 'borrowing' some for his car unless you're stood by it", "Name tags: their character's face, for the host, pips for how big they've got, connection bars, a green glow and a mic when they're talking (ready for voice chat), and bigger far away so you can still read them", "The multiplayer lobby: INVITE MATES (a link straight into your room: share it or copy it), I'M READY ticks, chat while you wait, and the host can remove someone or lock the room", "Room options for the host: game length (short, normal, long), squad attacks (off, chill, normal, chaos), power-ups on or off, how much food, punching each other on or off, and max players"]],
  ['2.24.9', ["The eat meter fights back: every bite punches it, the bar slides up instead of jumping, and quick bites build a COMBO (NICE, GREEDY, UNSTOPPABLE, BOTTOMLESS, LEGENDARY) with a badge and a timer. Growing a size flashes the meter gold"]],
  ['2.24.8', ["Your phone buzzes when you do things (eating, grabbing, throwing, punching, getting hit, winning), each with its own feel; Quest controllers rumble too. Turn it off in SOUND & FEEL", "SOUND & FEEL (Settings and the pause menu): a volume for everything, the music, the squad talking, sound effects, the background and voice chat"]],
  ['2.24.7', ["Imposter: dead, you're a ghost like in Among Us. Float through walls and furniture anywhere in the pub, a bit quicker, and watch everyone. Other ghosts look see-through and pale blue; the living can't see any of you. You can still finish your jobs"]],
  ['2.24.6', ["The multiplayer room shows all 12 places (it showed 6 until more joined), with how many are in: 3 / 12 PLAYERS"]],
  ['2.24.5', ["Smoother with a full room: other players (and the squad) behind you or out of view aren't drawn any more. Before, every phone drew all eleven other players every frame, wherever it was looking. Everything you can see looks exactly the same"]],
  ['2.24.4', ["Multiplayer is less laggy: other players are drawn about 70ms behind on a good connection (was over 100ms), 150ms on 4G (was 190ms), and someone who stood still then set off is no longer half a second late", "Smooth through 4G hiccups: no more jumps when a phone's connection stalls for a moment and catches up", "Players turn round smoothly, and a phone player's hand stays with them as they turn"]],
  ['2.24.3', ["Multiplayer: other players' arms and bodies move smoothly. A body could be thrown metres for a frame after a hitch in someone's connection", "Phone players' arms come up to eat smoothly with the elbow bent (it swung straight up in a frame), and blend between walking and standing", "Hand-tracked fingers move smoothly between updates"]],
  ['2.24.2', ["Fixed: starting a new game while the graphics were still being prepared could throw an error"]],
  ['2.24.1', ["All the food of the same kind is drawn in one go (pub: ~120 draws down to ~30, Lidl ~160 to ~35), same picture", "Shadows and the squad's bodies are also warmed up before play (sunny places, and each character as their model loads): no first-time stutters there either"]],
  ['2.24.0', ["No more first-time stutters: every graphics program the game needs is built while the level loads (in the background), not the first time a power-up, an attack or an effect appears mid-game", "Programs stay built for the whole game (they were thrown away and built again when an effect came back)", "Checked in Chrome, Safari's engine and Firefox"]],
  ['2.23.9', ["A browser that can't show 3D now says so (and what to try) instead of sitting on LOADING for ever"]],
  ['2.23.8', ["Safari: if the 3D picture is lost (memory pressure), the game no longer tries to tidy up the old picture's pieces before it restarts"]],
  ['2.23.7', ["Fixed: a game that doesn't belong in a place (e.g. Run the Pub started from a multiplayer restart while you're in the bedroom) crashed its job board; it now starts that place's own game"]],
  ['2.23.6', ["Fixed: every Supermarket Sweep added ~100 more food to the shop, so playing again and again got slower and slower", "Fixed: after Run the Pub the pub had almost no food for minutes (it came back one a second); it's back in a couple of seconds", "Fixed: Lewis's waiter plate was left floating in the pub after every Run the Pub"]],
  ['2.23.5', ["Smoother on phones and headsets, same look: up to half as many draws per frame (shelf products, signs and food glows drawn together)", "Game logic about 3x quicker per frame (physics no longer checks things that can't move each other)", "No more freeze when Ronnie grows a size, or the first time a food turns up: they're made in quiet moments beforehand", "Fewer stutters when lots of people set off somewhere at once"]],
  ['2.23.4', ["Ben's trip to Turkey is quicker (12 seconds, was 20)", "On your own, the world stops while it plays: nobody walks about or talks behind it, the clock waits (in multiplayer everyone else carries on)"]],
  ['2.23.3', ["The squad only chats when you're near them, two at a time at most, so the whole pub isn't talking at once", "Voices are where people are again: they get quieter as you walk away and you can't hear anyone across the map (in multiplayer too)", "Tommy's bulge comment is gone"]],
  ['2.23.2', ["Fixed: if your phone or headset briefly lost its graphics (a dropped call, memory pressure), the game errored every frame before restarting; it now pauses drawing and restarts cleanly"]],
  ['2.23.1', ["Fixed: the game could get stuck on LOADING for ever on some loads (the page set up its 3D library in the wrong order)", "Multiplayer can't be knocked over by a bad message any more (from an old version, a bug, or someone messing about): it's checked and dropped", "Anything that ends up at an impossible position is put back, so it can't break the room", "The game now sends a short anonymous report when something goes wrong (no names or chat), so problems can be found and fixed"]],
  ['2.23.0', ["Up to 12 players in a room now (was 6)", "Drop out and come back to the same room and you're still you: same name, how big you got, what you'd eaten", "If the host leaves, the next player takes over; the original host can be handed it back", "Whoever grabs something owns it: throws and catches feel right for everyone", "FPS and ping in the pause menu; finger tracking shows for hand-tracked Quests", "Everyone needs this version to play together: the game updates itself when you open it"]],
  ['2.22.33', ["Developer mode straight into VR: the dev menu really does start closed now (B opens it)"]],
  ['2.22.32', ["VR menus: a button you point at is the one that gets pressed, even in developer mode (the DEV button no longer steals taps from the pause menu)"]],
  ['2.22.31', ["Developer mode in VR: the dev menu starts closed so you can walk about straight away; press B to bring it up"]],
  ['2.22.30', ["VR menus: no more dropped frame (and graphics error) when a menu page changes size mid-switch"]],
  ['2.22.29', ["VR menus: pressing a button always presses that button, even with the 3D Ronnie behind it"]],
  ['2.22.28', ["Same version as the 6-player game (this one already reconnects you after a dropout)"]],
  ['2.22.27', ["Removed the GAME MODES board from the walls: change the game from GAME MODE in the pause menu", "Eat-Off 2 players: after player 1, pause and pick EAT-OFF 2 PLAYERS for player 2"]],
  ['2.22.26', ["Watching your own emote: if a wall is in the way the camera goes round the other side (no more nose-to-nose with yourself by a wall), in VR and on phones"]],
  ['2.22.25', ["Menu buttons only buzz once you have touched the screen (no more browser warnings in VR)"]],
  ['2.22.24', ["Fixed the VR arm flailing for good: a physics bug sent VR arms swinging metres either side of the body (worst at 72/90fps), on your own body and everyone else's", "Other players' arms and bodies now move smoothly and in time, even on bad Wi-Fi or 4G: no shaking, no stutter, waves and punches come through at full size", "Players no longer jump about when they walk past tables and chairs"]],
  ['2.22.23', ["VR main menu is now the same as on phones and computers: RONNIE SIMULATOR, PLAY, Meet the Squad and How to Play, then Solo or Multiplayer, and you swipe through the places and modes", "Tommy's back to his original voice", "VR pause shows what every controller button does", "Developer mode in VR: press B for the dev menu", "In VR you no longer see your own arms jittering about (everyone else still sees them, smoother than before)", "Do an emote in VR and you watch yourself do it from out front, then you're put back"]],
  ['2.22.22', ["Tommy's new voice, with proper emphasis (sarcastic, excited, shouting where it fits)", "Speech bubbles and voices now start at exactly the same moment, every time, and never come out of order", "His lines are ready as the game loads, so he talks straight away when you join", "Only a couple of people talk at once, so joining a game isn't a wall of bubbles and voices"]],
  ['2.22.21', ["Tommy talks! Every line he says is spoken out loud in his real voice, from where he's standing, in single player and for everyone in a lobby", "Playing as Tommy in multiplayer? Type in chat and it's read out in his voice for the whole lobby"]],
  ['2.22.19', ["The Griddy, redone move for move from the Fortnite emote: heel taps out in front (toes up) while hopping on the other foot every step, both arms flaring out wide and tucking back in together, a quick hunch, then the goggles: an OK sign round each eye with the other fingers fanned up. The hands find each character's own eyes, whatever their build"]],
  ['2.22.17', ["Imposter: SECURITY CAMERAS. Sit at the new security desk in the staff room to watch four live cameras (the bar, the car park, the beer garden, the kitchen), each only part of the area, with a security-camera look. While anyone's watching, every camera's red light blinks for everyone. Also: the fruit machine job works properly (two cherries a reel, tap anywhere to stop, a miss only re-spins that reel, tapping the real machine opens your job), the loo roll job is harder (faster, narrower basket, two drops and you restart, soggy rolls to avoid), the kitchen is tidied with a clear walkway round a smaller island, the hoover power-up is toned down, and power-ups can be tested from the developer menu"]],
  ['2.22.16', ["Developer mode: the code is FATTY now, then you choose a map, including the new TEST GRID (an empty white and grey room). Fixed developer mode crashing on phones when you press play (it could restart the game over and over, and the squad's pictures are lighter on phones now). Attacks: the attack card is up for 2 seconds, then it goes and THEN they do their move, so the card never hides it"]],
  ['2.22.15', ["Developer mode has its own hacker look: a green terminal start card with code rain, a glitching DEVELOPER MODE title, a boot-up readout, a terminal-style dev panel and HUD. Attacks: whoever's attacking now appears right in front of you in a puff (no more running over and getting stuck on the furniture)"]],
  ['2.22.14', ["Imposter: the barrel, the parasol and the valve are all different now. Change the barrel: gas off, lift the coupler handle, carry the coupler to the new keg, handle down, gas back on. Put the parasol up: push the runner up the pole and watch it open (it slides back if you stop). The valve keeps its wheel. The slot machine code is 8 digits, and wiping the tables and unblocking the toilet both take longer"]],
  ['2.22.13', ["Imposter jobs look like the real thing now: watch the parasol open as you wind it, the Guinness pour and settle, chips brown in the fryer, the toilet water clear, the barrier arm lift, candles light up a dark restaurant (and blow out in the draught), coins pour out of the fruit machine, the bookings diary get ticked off, glasses stack up at the garden bar"]],
  ['2.22.12', ["Imposter jobs rehauled: every job has its own game now. Fruit machine reels, catch the loo rolls, keep the fryer in the green, sort the pots into racks, grab the empties (not the full pints), copy the clock-in pattern, lay forks and knives, light the candles in the wind, stack the garden glasses, sweep the glass into the dustpan, connect the barrier's power. Harder: two card swipes, six DJ wires, memorise the slot code, four keg hits, the parasol unwinds if you stop, the lights are a proper puzzle"]],
  ['2.22.11', ["Developer mode is always free roam: nobody attacks you (Tommy included) unless you set it off from the dev menu"]],
  ['2.22.10', ["Developer mode is now behind a code. Get the code wrong and it locks on that device"]],
  ['2.22.9', ["DEVELOPER MODE (in the settings cog): test any character's emotes (one at a time, or all of them in turn), set off any attack on yourself, and play every Imposter job and sabotage fix"]],
  ['2.22.8', ["Imposter map: a big CLOSE button, and every room's name fits (smaller, or on two lines)", "Imposter jobs: the wiring job uses the real DJ booth (no extra jukebox), the bookings ledger is on the worktop behind the reception desk, the fuse box's name sign hangs where you can see it, the keg pressure job is in the keg room against the side wall"]],
  ['2.22.7', ["iPhone crash fix: the game now uses far less memory as you walk round and do emotes (signs and posters no longer keep a second copy, the whole level is sent to the graphics chip once at the start, sounds tidy up after themselves). Loading peak halved", "Brand new sound effects: 90 different sounds instead of 25. The till goes ka-ching, darts thunk, the ping pong bat tocks, the dog barks, the clippers buzz, Harry's van screeches off, Imposter has a klaxon, a vote stamp and a metal vent, and every food has its own bite"]],
  ['2.22.6', ["Oysterfleet back bar: the plain coloured boxes hanging off the counter are gone. Proper open boxes of crisps and peanuts, a stack of round trays and a little radio now sit on the counter top"]],
  ['2.22.5', ["Oysterfleet restaurant: chairs sit square to their tables, facing in", "The restaurant from outside: brick walls, white windows and a roof all round (you could see straight in from the road and the lawn)", "Fixed: walking into the restaurant's entrance hall or toilets made the walls and floor vanish", "Daytime views from the restaurant windows; leaded glass in the conservatory; printed crisp boxes behind the bar", "Fixed: Aidan W's knee attack never happened", "Phones: the attack counter no longer covers the Eat Meter, speech bubbles stay on screen up close, cut-scene headlines clear of PAUSE", "Emotes: the camera never ends up behind furniture, name tags and words don't overlap, long lines are bigger"]],
  ['2.22.4', ["A brand new start panel for every game: its own colour and icon, the three things to know at a glance, and one big PLAY button", "HOW TO PLAY is a button on the panel now (the pages open right there), instead of being in the way before every game", "The VR button only shows on a headset (or a computer with one): on a headset it's the main button", "CHANGE takes you straight back to picking a place and game"]],
  ['2.22.3', ["Fixed: iPhones closing the game ('A problem repeatedly occurred') or going back to the home page when loading into the pub: the game now uses about half the memory, and looks exactly the same", "Playing one game after another no longer builds up memory", "Multiplayer: drop out (Wi-Fi to 4G, a tunnel) and the game gets you straight back in as the same player; a REJOIN ROOM button on the home screen if the page closes", "Multiplayer: Quest players using hand tracking were invisible to everyone else: fixed", "Multiplayer: the host locking their phone hands hosting on instead of freezing everyone"]],
  ['2.22.2', ["The Oysterfleet from outside, rebuilt from a photo of the real one: brick, black weatherboarding, orange tiled roofs, the gabled entrance porch with the Hotel & Pub sign, all the way round"]],
  ['2.22.1', ["Fixed: going out into the Oysterfleet car park could make phones reload the game (it was suddenly loading the whole restaurant, inside and all, which you can't see from out there)"]],
  ['2.22.0', ["MULTIPLAYER: up to 12 players a room (phones, computers and Quests together)", "Smoother: everyone's moves 20 times a second, only what's changed; whoever grabs something runs it (no lag on your own throws)", "Drop out and come back to the same room: you're the same player, with your progress", "If the host leaves, the next player in takes over the game where it was (everyone's told who); the old host comes back as a player and can be handed it back", "FPS / PING display: switch it on in the pause menu", "Hand tracking on Quest: your real fingers show to everyone (only sent when you're using it)"]],
  ['2.21.0', ["The Griddy: slower steps, both arms moving together, and the OK sign over your eyes (the goggles), not peace signs", "Watching your own emote: the camera holds still (no swaying), and your floating first-person hand is hidden", "Pop-up words (emotes, notifications) are white with a thick black outline and a soft shadow: readable on every wall, floor and sky (the old yellow with a white edge was 1.4:1, this is 18.9:1)", "Imposter map: always upright (north at the top), and fills a phone held upright"]],
  ['2.20.2', ["Behind the bar: the staff room's corner is set back, so the passage runs full width to the staff room door"]],
  ['2.20.1', ["The bar: no more gaps where the counter turns its corners (the oak, the top, the cupboards and the steel worktop behind it all carry round)"]],
  ['2.20.0', ["THE OYSTERFLEET CAR PARK, out the front: walk straight out of the wide-open front doors", "Bays along the top and down the side, a disabled bay, KEEP CLEAR in front of the doors, two STAFF bays, an exit with a barrier and a ticket post, lamp posts, bins, a bottle bank, the pub's big sign by the road", "Lewis's car is in his reserved bay: the window's been put through, glass everywhere, and a note taped on: 'Sorry, some drunk guy smashed and broke this.'", "Over the road: houses, a corner shop, a bus stop, street lamps, parked cars. The pub's front is old brick now, with the name over the door", "Imposter: two car park jobs (sweep up the glass by Lewis's car, fix the barrier) and the car park on the map"]],
  ['2.19.0', ["IMPOSTER: a body now lies flat on its back inside a white tape outline, in a pool of blood (cleaned up for the next round)", "Imposter: the MAP comes up big in the middle of the screen and now shows the restaurant and the beer garden too", "Imposter: LIGHTS OUT really goes dark now until someone fixes the fuse box", "Imposter: the emergency bell tells you why if it can't ring yet, and the host can no longer get sent back to the lobby after the roles are dealt", "Imposter jobs moved: the Guinness tap and card machine are on the bar, the fuse box on the staff room's right wall, clock-in on the back cupboard, bookings behind reception; the fruit and slot machine jobs use the pub's own (more detailed) machines", "New Imposter jobs: wash the pots (kitchen), lay the tables and light the candles (restaurant), put up the parasols and clear the glasses (beer garden)", "Imposter: the pan swings with a burst of stars, the bell swings when a meeting's called, sparkles when you finish a job", "THE GERRARD SLIP: remade from the real thing (Sakho's pass, the slip, Demba Ba through to score)", "Lidl Security: Ollie's hi-vis fits him properly. Ben's plane is smaller and closer. Ronnie's fridge is beside him so you can see in. The sad noise is a proper womp womp trombone", "Free Roam JUST YOU: people joining get the empty pub too", "The gambling room's missing back wall is back"]],
  ['2.18.0', ["Your own emotes: the camera swings round in front so you can watch yourself do them (they also play at the right speed on phones now)", "Multiplayer: if a mate's game is a newer version, yours updates itself so everyone sees the same emotes", "New emotes: CHESTER! (Chloe and her cockapoo), HALA MADRID (Ethan), GLAD ALL OVER (Lewis, Palace), TRY TIME (Noah), HAIR IN THE WIND (Ben), TOP BINS and HERE WE GO, signing for Chelsea (Alfie)", "Remade: Ben's Turkish Airlines plane (Turkish flags everywhere), Alfie's back piece (shirtless on the tattoo bed: OWWW, NOPE), Connor's slip in the full Liverpool kit with Demba Ba, Split the G (the pint comes up huge), Guinness Dream (six pints, both hands)", "Everyone has new lines about whatever game mode you're playing"]],
  ['2.17.0', ["Everyone has 4 emotes now (21 new ones, taking the mick): Wolves 0-5, KFC Bargain Bucket, Turkey Teeth, a real Turkish Airlines plane for Ben, United 14th, Wagamama, Gym Selfie, Spurs' empty trophy cabinet, Split the G, 3am Kebab, Blowing Bubbles, The Big Catch (a boot), Lidl Security, Unboxing, Scrum Down, Protein Shake, The Chelsea Project, The Back Piece, The Slip, Fridge Raid, Food Coma and more", "Emote fixes: a new Griddy (arms down then peace signs, tiptoeing), Alfie's line goes the right way, Harry's date holds his hand, Harry really swipes right, Harry's Candy van (SEE YOU LATER KIDS), Lewis has a 7 on his back, Aidan W on crutches, Ethan's cans in detail", "VR: the pause menu opens right in front of you; other players' VR arms are smooth and only move when theirs do; VR players' emotes play properly", "Phone: bigger Eat Meter; Ben's Turkey trip shows upright", "End of a game: the receipt fits every screen, nothing covers it, and there's PLAY AGAIN (in multiplayer the host restarts everyone)", "Multiplayer: back in the lobby, the host stays the host and everyone follows when they start", "Imposter: a lobby to walk round first; the host rings the LAST ORDERS bell to start (3+ players); you start by the bell; no picking things up; a cartoon map in the corner that doesn't stop you moving; every job has its own station and sign", "The Oysterfleet bar: rebuilt behind the counter (no floating bottles): fridges full of real bottles, kegs, a sink, an ice well, the speed rail, racks of glasses; a proper glass washer in the back room", "Run the Pub: MONSTOR from the MONSTOR fridge, lager and cider in ice buckets on the back counter, pints stay under the tap until you pick them up, tap a person to give them their drink (or throw it: they'll still pay, less happily), the soft-drink gun in one tap (and tap the holder to put it back), every station anyone's waiting on has its logo over it, make drinks in any order", "Run the Pub: numbered restaurant tables with TAKE ORDER / SERVE buttons when you get there, Ben's food on the hot pass, new jobs (ice, crisps, the football) and new trouble (spills, blocked toilets, the fuse going, a hen party), colour-coded markers in the pub matching the TO DO list (which now sits under the orders), busier with more players", "Free Roam: WITH THE SQUAD or JUST YOU (no NPCs at all)"]],
  ['2.16.1', ["Imposter: your jobs list is big and readable top left (role, task bar, jobs ticked off), the MAP shows the pub from above with your jobs on it, limited vision works properly, and a game that starts a bit late still gets its role"]],
  ['2.16.0', ["NEW GAME: IMPOSTER (multiplayer, the Oysterfleet). Among Us at the pub: the host picks 1 or 2 imposters, everyone else is THE FAITHFUL", "Imposter: the faithful have 5 jobs each round the pub (pour a Guinness, change the barrel, take a card payment, fix the jukebox wiring, empty the fruit machine, unblock the toilet, restock the loo roll, sort the bookings, clean the fryer, collect the empties, wipe the tables, reset the slot machine, check the keg pressure, clock in). Every job fills the TASK BAR: fill it and the faithful win", "Imposter: the imposter has a KILL button (30 seconds between kills, counting down on the button), fake jobs, SABOTAGE (lights out / the KEG PRESSURE: fix both valves in 45 seconds or the imposters win) and TRAPDOORS to sneak between", "Imposter: kills are a frying pan to the head, and the body stays on the floor, cartoon style. The one killed is told who did it, then becomes a ghost: they can still do jobs and watch others, and only ghosts can hear them", "Imposter: REPORT a body, or ring the LAST ORDERS bell in the middle of the pub (one emergency meeting each). Everyone's brought to the middle: 90 seconds (or until everyone's voted) to vote someone out or skip. Most votes (and more than skip, no tie) is thrown out of the pub, and everyone sees if they were the imposter", "Imposter: the faithful win when every imposter is out or the task bar is full; the imposters win when there are as many of them as faithful left, or the keg goes up. Limited vision, a map, chat only in meetings", "Ten size stages now (the top one takes the same eating as the old stage 6), and everyone gets much WIDER as well as taller as they grow", "POWER-UPS turn up round the place: HOOVER MODE (food flies into your mouth), DOUBLE BITE, FOOD RAIN and SUPER SPEED", "Multiplayer: when the host changes the game (or restarts it), it changes for everyone in the room and you all start again from the start of the map", "Harry's Van: it now pulls up facing him so you can see the kids climb in the back (with the inside of the van), and the sign on the doors is gone"]],
  ['2.15.0', ["Dylan: ACL is now graphic: the knee swells, goes BANG and the bottom of his leg falls off (cartoon style)", "Dylan: Wonderwall is now Liam style: leaning right forward into a mic stand, hands behind his back, in a long navy trench coat", "Dylan: new Oompa Loompa dance: he turns properly orange and his own hair goes bright green", "Dylan: no more black trainers", "Chat bubbles sit closer to the player's name tag", "Fixed: some instruction pictures not showing", "Alfie: his face goes right down onto the line of sugar", "Ronnie: the belly drum actually hits his belly", "Ian: a proper BBQ with the burger flipping over; the fishing cast goes back over his shoulder and whips out", "Ethan: holds the controller properly (no stretched arms)", "Lewis: leg day has a loaded barbell across his shoulders, held in his hands", "Ollie: My Honest Reaction nods up and down", "Harry: SWIPE RIGHT: yes to everyone", "Harry: the kid on his date has a little ponytail", "Harry: new emote HARRY'S VAN: a detailed white van pulls up, the back doors fly open, his 5 kids hop in and it drives off", "Aidan W: Miles Morales is gone; new BEARD GROWTH emote: it grows down to his belly"]],
  ['2.14.0', ["The game you're in is always shown above the box in the top left", "Run the Pub: the box shows time left, takings, how many you've served and the star rating (no Eat Meter)", "Run the Pub: the other staff don't serve for you now. They give you jobs (Ben: food's up; Lewis: take an order; the bar staff: empties, change the barrel), each with its own card, notepad and JOB DONE! stamp", "Run the Pub: a TO DO list next to the orders shows fights, singers, runaway kids, fuming punters and your current job", "Run the Pub: glasses and wine show up behind the bar now; GUINNESS (with its own black pint logo); the glass or mug stands under the tap or coffee machine while it fills", "Run the Pub: punters never walk out. They wait at the bar getting angrier, with a meter (they're FUMING when it runs out)", "End of a game: you're held looking at the receipt with nothing else on screen, then MAIN MENU (multiplayer: RETURN TO LOBBY, back into the same room)", "Multiplayer: change character from the pause menu without leaving; tap the room chip at the top to see who's in the room and who they're playing", "Multiplayer: the squad take turns attacking every player (never Tommy or each other)", "Elbows and knees bend smoothly now (no jagged spikes); Chloe's ears grow from normal size out of the sides of her head", "Emotes: Tommy's ball (smaller, hairy, pulsing, a struggle to get out), Ben points at his hairline and runs a hand through it, drinks go to their mouths with a bent arm and the glass doesn't lag behind", "New emotes: Pasty Sniffer, To Turkey!, One Day Older, Leg Day, Salad Toss, Miles Morales, Let It Settle, Burger Flip, Swipe Left, The Nutmeg, Irish Jig", "Text everywhere fits (long floating words wrap onto two lines, nothing cut off)"]],
  ['2.13.0', ["Fixed: character emotes (FIFA rage, my ball...) now work in multiplayer", "Emote wheel: pick DEFAULT EMOTES or your character's emotes in the middle of the screen first, then the wheel (VR too)", "The middle finger (and every hand gesture) is now a proper jointed hand in the character's own skin colour: a clean middle finger, no stretched skin", "Fixed: stretched strips of skin between some characters' hands and legs", "Chloe's UCL ears are proper ears now", "Fixed: finished food stayed in your hand and you could keep eating it", "Multiplayer chat: CHAT button under PAUSE; messages show in a black speech bubble over your character and in a little chat under the Eat Meter", "Every bit of food is one solid piece (nothing floating)", "Phones: the character list scrolls all the way on every phone", "How-to pictures can't come out blank any more", "The DJ booth and the TVs are switched off for now"]],
  ['2.12.0', ["Fixed: the game freezing when eating some foods (the new ones had no CHOMP! word and it crashed the game)", "Fixed: the pause button sometimes doing nothing", "Fixed: Lidl staff had a second person inside them; they're back to one body in uniform", "Food no longer spawns on top of other food: twice as many places for it to appear. The black outline is gone (the glow stays)", "Run the Pub is drinks only now: glasses, mugs, cups and drinks for the punters, no food", "Characters' bodies no longer open up holes at the armpits and sides when they move", "VR: point at something (even on the floor) and pull the trigger: it flies into your hand", "VR: the pause menu always sits in front of you, the dark sphere is gone, and the hands are there the moment the game starts", "VR: when someone's coming to attack you, a small note says who and an arrow points at them", "Emotes use the characters' own hands now (real fingers), the Griddy is redone properly, and SIX SEVEN is the right way round", "Emote wheel: DEFAULT EMOTES and each character's own (e.g. CHLOE'S EMOTES): FIFA rage, Pepsi Max pile, new hairline, my back, the final ball, SIUUU, too tall, UCL ears, knee pain, Guinness dream, ACL explosion, Wonderwall, shouting abuse, gone fishing, my honest reaction, going live, belly bounce, conversion kick, on a date, touchdown, special stuff, YNWA, my round, belly drum, Mango Loco", "VR emote wheel: press B once to open it, stick + A/trigger to pick, B to close", "Tommy's new attack: THE FINAL BALL. Out of his trousers, at your head, down for 2.5 seconds", "How-to-play pages redone with pictures: a map of the bar showing every station, the squad's faces and attacks, the controls for your device", "Food: no more brownie; the taco, burrito and sausage roll are each one solid piece"]],
  ['2.11.0', ["How to play pages before every game: a few pages on how that mode works and its controls (phone, computer or headset), with arrows between them, then I'M READY. Multiplayer guests see them too", "Run the Pub: tested a full shift: orders, the guide arrow, kids and the throwing penalty all working"]],
  ['2.10.0', ["Run the Pub: real drinks stations behind the bar. Guinness/lager tap (hold a glass under it), fridges of lager, cider and MONSTOR, wine, a coffee machine, and a soft-drink gun (A/X or EAT switches COKE and FANTA)", "Run the Pub: an orders list shows what everyone wants, an arrow guides you to the next station, kids order too (serve them booze and you're fined \u00a310), and throwing a drink at someone halves the tip", "The pub's background noise is gone", "Food outline only goes round the outside of the food now, never over toppings, buns or inside tacos", "Fixed: the game freezing when eating some of the new foods", "Fixed: the buttons vanishing during attacks and leaving you stuck", "Harry's dating attack is redone: a detailed phone with real profiles, his thumb swiping NOPE, an unmatch notification and his unanswered chat. It only takes up the middle of the screen now"]],
  ['2.9.0', ['Ronnie\'s belly is a real belly now: navel, a fold underneath, love handles, hanging further forward every stage. His T-shirt rides up as he grows, then splits and rips until it\'s in tatters', 'Multiplayer: the characters get fatter every stage, a big round belly hanging over the waistband, wider hips and thicker thighs (everyone sees it)', 'Multiplayer: playing as one of the squad (or Tommy), look down and you see your own character\'s body (and your emotes play on it)']],
  ['2.8.0', ['Every bit of fast food is rebuilt in far more detail (sesame seeds, melted cheese, grill marks, sauces, sprinkles, crumbs): burger, pizza, doughnut, hot dog, chips, a proper doner kebab in pitta, fried chicken, taco, crisps, chocolate bar, cookie, ice cream, sausage roll', '10 new fast foods: chicken nuggets, Cornish pasty, onion rings, burrito, waffle, pancake stack, churros, cupcake, brownie and a bacon bap', 'The detail shows up close; further away the simpler versions are drawn, so it stays smooth on the Quest']],
  ['2.7.0', ['VR: the home screen is the same menu as the phone (every page: solo / multiplayer, places, games, your name with a keyboard, who you are, host or join) on a panel next to Ronnie; point and pull the trigger', 'VR: Ronnie and the menu are at the right height (they were under the floor)', 'VR: when a menu is open (pause, music, TV) you stay where you are until you close it or pick something', 'VR: hold a thing in each hand again', 'VR multiplayer: grab and throw the squad and punters even when you\'ve joined someone else\'s game', 'Multiplayer: someone playing in VR moves smoothly to everyone else (no more jumpy hands and arms flicking about)', 'Eating doesn\'t make food pop up in front of you: new food turns up away from everyone', 'Food has a black outline so it stands out on any floor or table']],
  ['2.6.3', ['The title screen\'s food is back to normal (no glow box round Ronnie)']],
  ['2.6.2', ['New emote: BACKFLIP (crouch, jump, a tucked flip all the way round, land and celebrate)', 'Ronnie\'s full-body model is much more detailed, and the white triangles all over him are gone', 'Ronnie has his own face picture on the WHO ARE YOU? screen and in the room', 'Multiplayer: the host\'s music and TV now reach everyone reliably (the host keeps telling everyone what\'s on, a song or video that stalls gets asked for again, and it plays even if the phone can\'t save it)', 'If your phone holds the music back, a TAP TO HEAR THE MUSIC button pops up', 'Opening the music or a TV can\'t press a button by accident any more (that was what sent people back to the menu); in multiplayer MAIN MENU asks before you leave the room']],
  ['2.6.1', ['Multiplayer: playing as Ronnie, everyone else sees his real full-body 3D model (not the big head), moving, emoting and punching like the squad', 'Songs and videos you add are kept on your device for good (the game asks the browser not to clear them; on an iPhone, add the game to your Home Screen too)']],
  ['2.6.0', ['TVs: tap a telly (poke it in VR) to put a video on it: pick one from your device and it plays on that TV, sound and all; pause, turn it up or down, or switch it OFF', 'Add videos with ADD VIDEOS (on a Quest, in the normal browser before you go into VR); they\'re kept on your device', 'Multiplayer: only the host picks; everyone sees it on the same TV (it\'s sent round to them if it\'s not too big)', 'Pausing the music cuts it straight off (no more stuck, repeating note) and PLAY carries on from the same place']],
  ['2.5.3', ['Food is 60% bigger than real life, and there\'s loads more: about 150 bits in every big place, on every table, counter and bench, and it tops up quicker', 'Food you can pick up glows softly (a warm pulsing halo) so you can spot it across the room']],
  ['2.5.2', ['Phones always run the newest version: if the page is an old saved copy it reloads itself once, and every part of the game is loaded together (an old part mixed with new ones was why emotes showed as an emoji and arms didn\'t move for some players)']],
  ['2.5.1', ['Phones: the EMOTE button always sits just above SPRINT (it could end up in the top corner, unstyled)']],
  ['2.5.0', ['MUSIC: speakers in every place (the DJ booth at the Oysterfleet, a hi-fi either side of Lewis\'s telly, a speaker in the restaurant and the bedroom, the Lidl tannoy). Tap the glowing MUSIC button (or poke it in VR) to pick a song, play / pause and turn it up or down. A song keeps repeating until you pick another', 'The library: Supersonic, Wonderwall, Miss Alissa, You Really Got Me, London Calling, You Don\'t Know Me, Chelsea Dagger, My Type, Jerk It Out, Busy Earnin\', Freed From Desire, Horny \'98, The Hampsterdance Song, Did You See, Options. Add the songs once with ADD SONGS (they\'re kept on your device)', 'Multiplayer: everyone hears the host\'s music (it\'s sent to anyone who hasn\'t got the song) in time with the host; only the host can change it', 'Multiplayer: you hear other players\' hits, slaps and punches, from where they happen (louder when they\'re near you)', 'You can only hold one thing at a time: try to pick up another and it tells you what you\'re already holding', 'Multiplayer: the stages are named after your character (Snacky Lewis, Chunky Chloe...)', 'The bedroom is single player only']],
  ['2.4.4', ['Behind the bar: the floor no longer flickers grey through the red tiles (an old concrete floor was underneath them)']],
  ['2.4.3', ['The brick pillar by the way into the conservatory has moved over against the wall, so there\'s no gap beside it']],
  ['2.4.2', ['Multiplayer: someone playing in VR now shows their arms the way they\'re really holding them (they were swapped over, so they looked crossed), with the elbows bending like real arms', 'The buttons on the high bar chairs sit in the leather instead of floating off the back']],
  ['2.4.1', ['Food is 30% bigger (drinks stay their real size)', 'Loads more food everywhere: about 80 bits in each big place (was 45) and it keeps topping up; the bedroom has more too', 'The Oysterfleet: food on every restaurant table, more on the pub tables and on the beer garden benches and round tables, spread right round instead of in clumps']],
  ['2.4.0', ['EMOTES in multiplayer: press EMOTE (or hold B in VR and push the right stick) for the emote wheel: MIDDLE FINGER, THE GRIDDY and SIX SEVEN, done by your whole character for everyone to see (in VR your arms stay your own real arms)', 'Tommy can be picked in multiplayer (the real Tommy sits that game out)', 'Your arm swings for everyone when you slap, punch or throw', 'Multiplayer starts with its own WHAT\'S YOUR NAME? screen', 'Only the host can change the game: the GAME MODE and RESTART buttons in the pause menu and the GAME MODES board are just for the host', 'In multiplayer the game keeps going behind the pause menu (your mates are still playing)']],
  ['2.3.0', ['Multiplayer: punch another player hard and they go flying as a ragdoll, just like the NPCs, then get back up (everyone sees it)', 'Multiplayer: hitting or slapping the squad works for players who joined too: they fall over and ragdoll for everyone', 'Multiplayer: players\' arms hang down normally and only come up to hit something or eat', 'Multiplayer: every player has their name over their head (and who they\'re playing as), so you can tell them from the squad', 'Multiplayer: you have to type your name before you go on', 'The WHO ARE YOU? screen fits on a phone: smaller cards in neat columns, scroll down to see everyone', 'The updates list shows the date and time of each update']],
  ['2.2.0', ['MULTIPLAYER: everyone shares the same food and the same squad: grab, throw and bite and your mates see it', 'Your mates see you as the squad member you picked (and that person isn\'t in the game as well)', 'Punch other players: swing at them in VR, tap them on a phone (no picking them up)', 'Attacks go for one player at a time, picked at random, and everyone sees who: "HARRY H IS ATTACKING TOM"']],
  ['2.1.0', ['PLAY now asks SOLO or MULTIPLAYER. Multiplayer: type your name and pick who you are from the squad, then HOST (you choose the place and game for everyone) or JOIN with a code', 'A room screen shows everyone in the room, their name and who they are playing as', 'Meet the Squad: picking someone else no longer makes the last one vanish for a moment', 'VR: holding the controllers, your hands point forward instead of down']],
  ['2.0.2', ['VR: PLAY on the headset menu now actually starts the game', 'VR: the menu button (or Y) pauses, with the same pause menu as the phone floating in front of you: point and pull the trigger', 'VR: attack pop-ups, banners and the attack animations are smaller and in the middle of your view, and pop in smoothly', 'When an attacker sets off, a tag says who is coming for you, with an arrow pointing to them']],
  ['2.0.1', ['Smoother, especially in VR: only the lights near you are worked out (same look), and the sky and water effects only work on what you can actually see', 'The screen behind PLAY ON THIS SCREEN is just a slow look round the place, cutting between different areas, with nothing else running']],
  ['2.0.0', ['MULTIPLAYER (first step): press PLAY WITH FRIENDS, HOST A GAME and share the 4-letter code. Your mates type it in and land in the same place and game as you. You can see each other walking round as Ronnies (with name tags, arms following your hands, getting fatter as you eat). Up to 6 per room, on phones, computers and Quest']],
  ['1.9.1', ['Removed the stray brick across the way into the conservatory (the brick pillar stays)']],
  ['1.9.0', ['NEW GAME: RUN THE PUB at the Oysterfleet. You\'re behind the bar with Aidan, Connor and Chloe; Lewis waits tables in the restaurant and Ben runs the kitchen. Locals (lots of drunk old boys), families and lads come in and order at the bar: hand them the right drink for tips. Fights, singing drunks and runaway kids to sort out. Takings and a star rating at the end', 'Everyone moves far more naturally: weight shifts, fidgets, proper walk and run cycles, stepping round on the spot, talking with their hands, wind-ups and follow-throughs', 'Free roam: everyone gets on with their own night (sitting at tables, propping up the bar, wandering, stopping to chat to each other)', 'Attackers sprint over on a proper route round the furniture, square up to you and turn you to face them', 'People steer round each other and furniture instead of getting stuck', 'Pick up the pub chairs, bottles off the back bar, sauces, salt and pepper, and beer mats', 'Throw something at a telly and the screen smashes', 'The river out the back is now a lake, with a jetty, a rowing boat, lily pads, ducks and swans']],
  ['1.8.6', ['Fixed the river bank, a big tree and bushes poking up inside the restaurant: they now stop behind the building']],
  ['1.8.5', ['A corridor down the left of the conservatory to a new back door out on to the beer garden deck (EXIT and BEER GARDEN signs, a door hooked open, a lantern and a step outside)', 'The way into the conservatory and the table by the pillar have moved over to make room; the conservatory windows moved along with them']],
  ['1.8.4', ['The Please Wait To Be Seated sign has moved aside by the wall, out of the way in', 'The plant by the fruit machine is now a full fig tree: braided trunks, arching branches and hundreds of glossy leaves']],
  ['1.8.3', ['Oysterfleet entrance: the bare walls by the way in are papered and panelled like the rest, with a framed print and wall lamps', 'A proper coat rack: oak board, brass hooks, a hat shelf, four real coats with sleeves, collars, hoods and buttons, a scarf, a flat cap, a bobble hat and a brolly', 'You now start on the entrance mat, facing into the pub']],
  ['1.8.2', ['The conservatory has a normal ceiling again (with spotlights), and the upstairs of the pub runs straight over it; the windows still look out on the garden']],
  ['1.8.1', ['The distance outside looks real: a painted 360° view of the town, wooded hills, the estuary with ships and the oil terminal, all fading into a summer haze', 'Real terraced houses round the beer garden: brick and render, uPVC windows with curtains, back doors, kitchen extensions, tiled roofs with chimney pots and satellite dishes, and long back gardens with fences, sheds, trampolines and washing out', 'Grass and fields all round instead of nothing', 'Picnic benches and round tables rebuilt: separate weathered boards with gaps, bolted A-frames, braces, curved seats; pints, ashtrays and sauce caddies on some', 'The deck outside the garden door is wider, with a clear walkway, and its tables now run out from the building']],
  ['1.8.0', ['A real sky over the beer garden: blue overhead, soft drifting clouds, the sun', 'The stream and the river ripple, reflect the sky and sparkle in the sun; a wide river with bushes and trees on the far bank', 'Hedges, bushes, trees and planters are full of leaves', 'Indoor plants are full leafy palms', 'The conservatory has real windows: look out at the beer garden (and in from it), and real sky through the glass roof', 'The garden doors fold right back and the first bench is gone, so the deck is easy to walk out on; no gap beside the garden door', 'Walking and sprinting are faster']],
  ['1.7.4', ['Reception desk: the end return is gone and the desk is slimmer, further from the front doors; the red armchair now sits in the corner by the doors']],
  ['1.7.3', ['The restaurant dining room has a much higher ceiling (4.2m): deep cream beams wall to wall, bigger plaster roses, chandeliers on long drops, taller curtained windows']],
  ['1.7.2', ['Floors no longer draw over the bar foot rail or show through under the walls']],
  ['1.7.1', ['Oysterfleet reception moved to where it really is: an L-shaped oak desk down the left side, staff behind it in front of the red wall with the office door and Reception sign', 'Proper front doors: glazed oak double doors with brass push plates and pull handles, kick plates, a gilt-lettered fanlight, door closers and a stone threshold', 'More detail in reception: framed awards and an Est. 1931 plaque, a brass lantern, a key cabinet, the premises licence']],
  ['1.7.0', ['The Oysterfleet restaurant: through the old restaurant entrance, a big eight-sided dining room laid out from your plan — white tablecloths, honey-wood chairs, places laid with glasses and napkins, amber candles, brass chandeliers with yellow shades, sconces, paintings and tall curtained windows', 'A long mahogany bar with brass beer founts, a rack of hanging glasses and a lit wall of wine bottles', 'A side room through a wide opening: three long banqueting tables, green damask and sage panelling, a big gilt mirror, yellow floor lamps', 'A hall to new Ladies and Gents, and the kitchen extended up so the restaurant has its own kitchen door next to the bar (walk-in cold room, pastry bench, dry stores)', 'Smoother: far-away parts of the pub are no longer drawn when out of view']],
  ['1.6.6', ['Two tall tables in the middle of the Oysterfleet floor', 'You now start the Oysterfleet in reception, facing the desk']],
  ['1.6.5', ['A tall table with three bar chairs in the middle of the Oysterfleet floor, between the pillars and the bar']],
  ['1.6.4', ['Men\'s toilets redone: urinals with privacy screens on three walls (no cubicles), the sinks, mirror, soap and a hand dryer on the right-hand wall, a frosted window up high', 'The unflushed surprise has moved to the accessible toilet']],
  ['1.6.3', ['Oysterfleet reception rebuilt like the real one: an oak panelled desk with a cream top facing into the room, staff behind it, a red wall with the office door and a Reception sign, tulips, leaflets, and a red buttoned leather tub chair']],
  ['1.6.2', ['Removed the specials board standing on the floor by the pub entrance']],
  ['1.6.1', ['Change game mode from the pause menu (GAME MODE shows the games for the place you\'re in)']],
  ['1.6.0', ['Ben\'s Turkey attack fills the whole phone screen, top to bottom (turn your phone sideways to watch)', 'On-screen buttons hide while an attack is happening']],
  ['1.5.9', ['Smoother at full quality: no lag knocking people over, off-screen stock not drawn, walls and panelling merged into far fewer draw calls, no per-frame work for anything that doesn\'t move']],
  ['1.5.8', ['Oysterfleet beer garden out the back door: a deck, the green stream and its little footbridge, block paving, the octagonal outdoor bar, picnic benches and yellow parasols, a raised deck by the river, a smoking shelter', 'The pub\'s MONSTOR fridge, back bar and cellar fitted out']],
  ['1.5.7', ['Lewis\'s house: family photos of Lewis and Ian made from their own 3D models (over the sofa, in the dining room, the hall and up the stairs)', 'Feature wallpaper and panelling, Ian\'s prize carp on a plaque, a HOME sign, a key rack']],
  ['1.5.6', ['Oysterfleet walls: burgundy anaglypta, a dark dado rail, cream damask paper, cornices and old framed pictures with picture lights', 'Lidl walls: kick strips, bumper rails, corner guards, posters, fire points and CCTV', 'Lewis\'s dining room: drawers and a tall cupboard']],
  ['1.5.5', ['Lidl: every aisle is twice as wide', 'Lidl: tall glass-door freezers and fridges (freezers, meat, dairy), a real MONSTOR fridge, a proper staff-only doorway', 'Lidl: magazines face the right way', 'Oysterfleet: a detailed kitchen']],
  ['1.5.4', ['Oysterfleet reception: a proper counter running to the wall, a waiting bench with old photos, coats, plants, a chalkboard, a mat at the door', 'Low wall beside the DJ booth', 'A two-seater by the raised area\'s half wall']],
  ['1.5.3', ['Oysterfleet kitchen rebuilt: range with pots on, griddle, chargrill, twin fryers, bain-marie, a big canopy, the pass with heat lamps and tickets, sinks, dishwasher, fridges, stores, a prep island under a pan rack', 'No rail across the restaurant doorway any more']],
  ['1.5.2', ['Oysterfleet: the brick cubby is now a brick corner like the real pub (an L-shaped booth, TV and mirror on the brick, nothing poking into the conservatory)', 'A table moved into the middle of the room with space round it']],
  ['1.5.1', ['Oysterfleet: the corridor behind the bar is gone, so behind the bar is one big space you can walk straight into', 'Behind the bar: a double sink, glass washer, ice well, bottle fridges, mixers, glasses, a bottle bin and the till', 'Smooth flowing slate floor along the front of the bar, quarry tiles behind it', 'Every chair faces its table, the tall bar chairs too']],
  ['1.5.0', ['Lidl: self checkouts rebuilt (screens facing you, a shelf for your shopping, a bagging area)', 'Lidl: staff sit on the cashier side of the tills', 'Lidl: slimmer stacks at the aisle ends, a clear walkway round them', 'Lidl: bakery corners joined up, bag stands removed', 'Lidl: you start in the foyer by the flowers, facing the way in', 'Oysterfleet: a fig plant by the fruit machine', 'Dylan has black trainers on']],
  ['1.4.2', ['Oysterfleet: windows through to the conservatory, a brick cubby with a booth and TV', 'Tall tables with cream leather bar chairs, one at the fruit machine', 'Bar food menus on every table', 'Fixed walls that had gone missing at the conservatory and beer garden door']],
  ['1.4.1', ['Oysterfleet bar rebuilt from the real one: open behind, walk in from the end, into the staff room', 'No more flickering walls, floors or signs', 'Every sign fits its words and sits on a wall (nothing floating)', 'Beer mats on every table']],
  ['1.4.0', ['Settings cog with the version', 'Oysterfleet: panelled half walls, brick pillars, farmhouse chairs, antler chandeliers', 'Lidl: bakery with a bake-off room and real bakery food, middle aisle baskets, Lidl bags with surprises inside, magazines, staff in uniforms', 'Supermarket Sweep counts calories']],
];

// LOADING STEPS: main.js ticks these off as it gets there (the squad's models, the place, the food, then GO)
window.__ls = (k) => {
  window.__crashStep = 'loading: ' + k; window.__crashBeat && window.__crashBeat();      // (for a crash report: where it got to)
  const ls = document.getElementById('loadscreen'); if (!ls) return;
  const order = ['squad', 'place', 'food', 'go'], i = order.indexOf(k); if (i < 0) return;
  ls.dataset.step = k; const A = window.LoadArt; if (!A) return;
  // (the pint: THE PLACE is built in one go, as long as it took last time on this device; GO is the game ready, full)
  if (k === 'place') { let s = 6; try { s = +localStorage.getItem('rs_lsbuild') || 6; } catch (e) {} A.bar.step(0.4, 0.88, s * 1.15); window.__lsPlaceAt = performance.now(); }
  else if (k === 'go') { A.bar.done(); setTimeout(() => { if (!ls.classList.contains('on') || ls.dataset.step === 'go') A.stop(); }, 700); }
  else if (k === 'squad') A.bar.step(0.04, 0.12, 5);
};

// RONNIE SIMULATOR — the start screen: a few animated screens you tap through.
//   TITLE   bouncing logo, tap Ronnie (he chomps and talks), catch the falling food
//   PLACE   swipe through the places, each with its own little animated scene
//   MODE    mode cards that flip over for the details (locked ones say why)
//   READY   your picks, then a 3-2-1 chomp countdown and LET'S EAT
//   SQUAD   meet everyone: their colour, their attack, tap for a line
//   HOW     how to play, headset or phone
// Hands the choice to the game as window.ronnieMenu (a Promise of { place, mode }),
// exactly like before; ?place=&mode=&go=1 still skips straight in.
// older phone browsers have no roundRect on a canvas (name tags, signs, how-to pictures all use it): add it
if (typeof CanvasRenderingContext2D !== 'undefined' && !CanvasRenderingContext2D.prototype.roundRect) CanvasRenderingContext2D.prototype.roundRect = function (x, y, w, h, r) {
  r = Math.min(typeof r === 'number' ? r : (r && r[0]) || 0, w / 2, h / 2); this.moveTo(x + r, y); this.arcTo(x + w, y, x + w, y + h, r); this.arcTo(x + w, y + h, x, y + h, r); this.arcTo(x, y + h, x, y, r); this.arcTo(x, y, x + w, y, r); this.closePath(); };
(function () {
  const PLACES = [
    { id: 'pub', ico: '\uE017', name: 'THE OYSTERFLEET', desc: "Ronnie's local and his work. The whole squad fits in.", bg: 'linear-gradient(160deg,#5a1a24,#2a1208)', props: ['\uE017', '\uE06A', '\uE073', '\uE014', '\uE095'] },
    { id: 'garden', ico: '\uE029', name: "LEWIS'S HOUSE", desc: 'A sunny back garden. Ian is on the barbecue. Lewy is fetching plates.', bg: 'linear-gradient(160deg,#4aa8f0,#5a9a36)', props: ['\uE000', '\uE034', '\uE035', '\uE08E', '\uE08B'] },
    { id: 'shop', ico: '\uE00C', name: 'LIDL', desc: 'Aisles, the middle aisle, the bakery and a wall of MONSTER.', bg: 'linear-gradient(160deg,#1e4ea8,#ffd400)', props: ['\uE00C', '\uE03A', '\uE03F', '\uE036', '\uE0A9'] },
    { id: 'restaurant', ico: '\uE02A', name: 'LA GRANDE PORTION', desc: 'Fancy dinner. Date night with Chloe (and the lads at the other tables).', bg: 'linear-gradient(160deg,#5a0f18,#1a0508)', props: ['\uE02A', '\uE013', '\uE091', '\uE037', '\uE06E'] },
    { id: 'bedroom', ico: '\uE02B', name: "RONNIE'S BEDROOM", desc: 'Where it all begins. Small, cosy, full of cans.', bg: 'linear-gradient(160deg,#3a2a6a,#1f4fbf)', props: ['\uE02B', '\uE03F', '\uE074', '\uE033', '\uE03F'] },
  ];
  // (developer mode's own map: never on the normal place picker)
  const ALLPLACES = PLACES.concat([{ id: 'grid', ico: '\uE055', name: 'THE TEST GRID', desc: 'Developer mode: an empty white and grey room.', bg: 'linear-gradient(160deg,#e9ebee,#a9aeb6)', props: [] }]);
  const MODES = [
    { id: 'everyone', ico: '\uE009', name: 'THE WHOLE SQUAD', line: 'Eat while the lads attack', desc: 'The main game. Everyone is here, taking turns to attack you while you eat. A countdown shows the next one.', stars: 3, who: 'Everyone' },
    { id: 'sweep', ico: '\uE00C', name: 'SUPERMARKET SWEEP', line: '90 seconds, one trolley', desc: '90 seconds and a trolley in Lidl. Grab the most calories you can. Oliver and Aidan W are on security (Aidan W is slow: knee).', stars: 2, who: 'Oliver, Aidan W', place: 'shop' },
    { id: 'bbq', ico: '\uE035', name: "IAN'S BARBECUE", line: "Dodge Ian's healthy burgers", desc: "Round Lewis's house. Ian WILL make you eat a healthy burger. Pinch his proper ones, get big, fight back.", stars: 2, who: 'Ian, Lewis + the lads', place: 'garden' },
    { id: 'date', ico: '\uE069', name: 'DATE NIGHT', tag: '\uE007 STORY MODE', line: "Eat when she's not looking", desc: "\uE007 STORY MODE. One night, one table, one girlfriend watching every bite. Ronnie's on a diet at La Grande Portion: get through the night film by film, eating only when Chloe looks away. Three catches and it's salad.", stars: 2, who: 'Chloe + the lads', place: 'restaurant' },
    { id: 'eatoff', ico: '\uE00B', name: 'EAT-OFF', line: '60 seconds. Eat everything', desc: '60 seconds. Eat everything. On your own, or pass-and-play: who eats more?', stars: 1, who: '1 or 2 players' },
    { id: 'runpub', ico: '\uE017', name: 'RUN THE PUB', line: 'Serve the punters, stop the fights', desc: 'Work behind the bar at the Oysterfleet with Aidan, Connor and Chloe (Lewis is on the restaurant, Ben\'s in the kitchen). Serve the punters the right drinks, break up fights, catch runaway kids. Six-minute shift.', stars: 3, who: 'The staff, the locals, whoever turns up', place: 'pub' },
    { id: 'imposter', ico: '\uE019', name: 'IMPOSTER', line: 'Do your jobs. Trust nobody', n: '3-20', desc: 'Multiplayer only. Among Us at the Oysterfleet: the faithful do jobs round the pub while the imposter picks them off one by one. Find a body? REPORT it. Ring the LAST ORDERS bell for a meeting, then vote them out of the pub.', stars: 3, who: '3+ players', mp: true },
    { id: 'boss', ico: '\uE022', name: 'BOSS FIGHT', line: 'Bring down a giant mate', desc: 'A GIANT one of the lads drops out of the sky. Eat to power up, throw food to bring them down. Three phases, a new boss every time. On your own or everyone together.', stars: 3, who: 'Noah, Lewis, Chloe, Tommy (in turn)' },      // (BOSS FIGHT: boss.js)
    { id: 'prophunt', ico: '\uE01C', name: 'PROP HUNT', line: 'Hide as a keg, a bin, a gnome', n: '2-20', desc: 'Multiplayer only. Hide and seek where the hiders turn into things: a keg, a bin, a gnome. Seekers check anything that looks off, but the wrong thing costs them health. Taunt for points. Teams swap every round.', stars: 3, who: '2-12 players', mp: true },      // (PROP HUNT)
    { id: 'snd', ico: '\uE026', name: 'SEARCH & DESTROY', line: 'Plant or defuse THE BOMB', n: '1-20', desc: 'Multiplayer only. Two teams, one bomb, no respawns. Pick any gun you like every round (two of each type, free), find ammo and perks round the map, and plant or defuse THE BOMB. Full teams every time: the squad fill any empty seats as bots.', stars: 3, who: '1-12 players, the squad fill empty seats as bots', mp: true },      // (SEARCH AND DESTROY: snd.js)
    { id: 'roam', ico: '\uE07A', name: 'FREE ROAM', line: 'Look round. Nobody attacks', desc: 'Have a look round and explore. Everyone is here, but nobody attacks you. No timer.', stars: 0, who: 'Everyone (no attacks)' },
  ];
  // each place has its own games: Lidl is Supermarket Sweep, Lewis's is Ian's barbecue,
  // La Grande Portion is date night; the pub and the bedroom have the squad and the eat-off
  const PLACE_MODES = { pub: ['everyone', 'runpub', 'imposter', 'boss', 'prophunt', 'snd', 'eatoff', 'roam'], bedroom: ['everyone', 'eatoff', 'roam'], shop: ['sweep', 'prophunt', 'snd', 'roam'], garden: ['bbq', 'boss', 'prophunt', 'snd', 'roam'], restaurant: ['date', 'roam'], grid: ['roam'] };
  // Run the Pub's three nights: how busy, how patient, how big the tips
  const RP_DIFF = { runpub1: ['\uE084', 'QUIET NIGHT'], runpub: ['\uE017', 'FRIDAY NIGHT'], runpub3: ['\uE062', 'CUP FINAL'] };
  const GAME_IDS = ['everyone', 'runpub', 'runpub1', 'runpub3', 'sweep', 'bbq', 'date', 'bulkoff', 'bulkoff2', 'bulkoffr', 'imposter', 'imposter2', 'boss', 'prophunt', 'snd', 'roam', 'roam0'];
  const cardOf = (id) => id === 'runpub1' || id === 'runpub3' ? 'runpub' : id === 'bulkoff' || id === 'bulkoff2' || id === 'bulkoffr' ? 'eatoff' : id === 'imposter2' ? 'imposter' : id === 'roam0' ? 'roam' : id;      // the eat-off card covers 1P and 2P
  const modeInfo = (id) => { const m = MODES.find(x => x.id === cardOf(id)); return cardOf(id) === 'runpub' ? { ...m, name: 'RUN THE PUB · ' + RP_DIFF[id][1] } : id === 'bulkoff' ? { ...m, ico: '\uE00B', name: 'EAT-OFF · 1 PLAYER' } : id === 'bulkoff2' ? { ...m, ico: '\uE02C', name: 'EAT-OFF · 2 PLAYERS' } : id === 'bulkoffr' ? { ...m, ico: '\uE015', name: 'RANKED EAT-OFF', desc: 'Everyone in the room at once: 60 seconds, most eaten wins, and your online rating goes up or down.' } : id === 'imposter' ? { ...m, name: 'IMPOSTER · 1 IMPOSTER' } : id === 'imposter2' ? { ...m, name: 'IMPOSTER · 2 IMPOSTERS' } : id === 'roam' ? { ...m, name: 'FREE ROAM · WITH THE SQUAD' } : id === 'roam0' ? { ...m, ico: '\uE079', name: 'FREE ROAM · JUST YOU', desc: 'The place to yourself: no NPCs at all. Have a proper look round.' } : m; };
  const mpOn = () => !!(window.ronnieMP && window.ronnieMP.role);
  const gameChoices = (p) => PLACE_MODES[p].flatMap(c => c === 'runpub' ? ['runpub1', 'runpub', 'runpub3'] : c === 'eatoff' ? (mpOn() ? ['bulkoff', 'bulkoffr'] : ['bulkoff', 'bulkoff2']) : c === 'imposter' ? (mpOn() ? ['imposter', 'imposter2'] : []) : c === 'prophunt' ? (mpOn() ? ['prophunt'] : []) : c === 'roam' ? ['roam', 'roam0'] : [c]);
  const SQUAD = [
    { n: 'Tommy', c: '#f0c040', a: '\uE059', t: 'The final ball', l: "I've been alive a WHOLE day longer than you, Ronnie." },
    { n: 'Chloe', c: '#c2185b', a: '\uE00F', t: 'Puts you on a diet', l: 'I made you a salad. You looked at it like it owed you money.' },
    { n: 'Lewis', c: '#d32f2f', a: '\uE08E', t: 'SIUUU like Ronaldo', l: 'Leg day, Ron? Every day\'s leg day for you, bro.' },
    { n: 'Harry', c: '#7a1f3d', a: '\uE028', t: 'His dating history', l: 'My longest relationship was eleven days. Twelve if you count the day she was telling everyone.' },
    { n: 'Aidan O', id: 'aidan', img: 'aidano', c: '#2e7d32', a: '\uE017', t: 'One more beer', l: 'Just the one, Ronnie. That\'s what I said in 2016 and I\'m still out.' },
    { n: 'Noah', c: '#1565c0', a: '\uE08F', t: 'The tackle', l: "I've tackled props, I've tackled locks, I've never tackled a man with his own moon." },
    { n: 'Oliver', c: '#ff9800', a: '\uE06F', t: 'Camera flash', l: 'Like, comment and subscribe, and pray for the bakery section.' },
    { n: 'Dylan', c: '#6a1b9a', a: '\uE06C', t: 'Sings you Oasis', l: 'Second album\'s the best, Ronnie, don\'t even start. DON\'T. START.' },
    { n: 'Connor', c: '#c8102e', a: '\uE089', t: 'Irish jig attack', l: "You'll never walk alone, Ronnie. Mostly because you can't fit through doors on your own." },
    { n: 'Ethan', c: '#febe10', a: '\uE03F', t: 'Pepsi Max attack', l: 'My nose can smell a pasty from three postcodes away, Ron.' },
    { n: 'Ian', c: '#6b8e23', a: '\uE09F', t: 'Healthy BBQ / fishing rod', l: 'Canvey Lake, Ronnie. Disgrace. I pulled out a whole sofa once. Nice sofa, actually.' },
    { n: 'Alfie', c: '#034694', a: '\uE088', t: 'The nutmeg', l: 'I started a back piece once. It\'s just a dragon\'s tail now. On its own.' },
    { n: 'Aidan W', img: 'aidanw', c: '#132257', a: '\uE01F', t: 'Tells you about his knee', l: 'The knee and Spurs. Both rebuilding. Neither finished. Mostly the knee.' },
    { n: 'Ben', c: '#2f6fd6', a: '\uE08C', t: 'Takes you to Turkey', l: 'Got my hairline done in Turkey, Ron. Let me take you.' },
  ];
  const RONNIE_LINES = ['Pass us that burger.', 'Mmm. MMMM.', 'Is there any more?', 'Go on then. One more.', 'Is that a burger?', 'One more. Just one.', "I'm not hungry. I'm BORED.", 'UNLEASH THE MONSTER!', 'Who ate my pie? ...oh. Me.', 'Five a day? FIVE A DAY.', 'Chelsea, pies and MONSTER.'];
  const ok = (m, p) => PLACE_MODES[p].includes(m.id) && (!m.mp || mpOn());
  const PLACE_NAME = { restaurant: 'La Grande Portion', shop: 'Lidl', garden: "Lewis's House", pub: 'the Oysterfleet', bedroom: "Ronnie's bedroom" };

  const q = new URLSearchParams(location.search);
  // (developer mode lasts while you're in the game it started, through any reload of it (an update): it ends back here)
  if (!q.get('go')) { try { sessionStorage.removeItem('rs_dev'); } catch (e) {} }
  // (a test's own room server: the leaderboards use it too. Kept for this tab, so the game's own reloads (back to the lobby,
  // an update, REJOIN) stay on it and never reach the real server)
  try { if (q.get('relay')) sessionStorage.setItem('rs_relay', q.get('relay')); else if (sessionStorage.getItem('rs_relay')) window.__relay = sessionStorage.getItem('rs_relay'); } catch (e) {}
  if (q.get('relay')) window.__relay = q.get('relay');
  let saved = {}; try { saved = JSON.parse(localStorage.getItem('rs_menu') || '{}'); } catch (e) {}
  // always start at the Oysterfleet; only ?go=1 quick-starts use the address's place/mode
  const quick = !!q.get('go');
  let place = (quick && q.get('place')) || 'pub', mode = (quick && q.get('mode')) || 'everyone';
  if (!ALLPLACES.some(p => p.id === place)) place = 'pub';
  if (!GAME_IDS.includes(mode)) mode = 'everyone';      // old links to Classic / Squad Intervention / Catch
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  // settings cog (top corner of the title screen): shows the version you're playing
  const when = (v) => { const w = GAME_WHEN[v]; if (!w) return ''; const d = new Date(w + ':00Z');
    return d.toLocaleString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit', hour12: true, timeZone: 'Europe/London' }).replace(/ (am|pm)$/, '$1'); };
  $('#set-version').textContent = 'v' + GAME_VERSION; $('#set-date').textContent = when(GAME_VERSION);
  $('#set-updates').innerHTML = GAME_UPDATES.map(([v, list]) => `<div class="upd"><b>v${v}${when(v) ? ` <i>${when(v)}</i>` : ''}</b><ul>${list.map(t => `<li>${t}</li>`).join('')}</ul></div>`).join('');
  $('#cog').addEventListener('click', () => { $('#settings').hidden = false; });
  $('#lb-open').addEventListener('click', () => { import('./leaderboard.js').then(m => m.openBoards()).catch(() => {}); });
  $('#set-close').addEventListener('click', () => { $('#settings').hidden = true; });
  $('#set-x').addEventListener('click', () => { $('#settings').hidden = true; });
  $('#settings').addEventListener('click', (e) => { if (e.target.id === 'settings') $('#settings').hidden = true; });      // (a tap outside the box closes it too)
  // developer mode is behind a code. A wrong guess just says so: never locked out (devices locked by the old rule are freed)
  { try { localStorage.removeItem('rs_dev_locked'); } catch (e) {}
    // SOUND & FEEL: the mix and the buzz (mixui.js)
    // FOOD WEAPONS: Search & Destroy's guns as food (off: real-looking guns). Just how they look on this device
    { const fb = $('#set-food'), on = () => { try { return localStorage.getItem('rs_foodguns') === '1'; } catch (e) { return false; } }, lab = () => { fb.textContent = `FOOD WEAPONS: ${on() ? 'ON' : 'OFF'}`; fb.classList.toggle('on', on()); };
      if (fb) { lab(); fb.addEventListener('click', () => { const v = !on(); import('./sndkit.js').then(K => { K.setFoodGuns(v); lab(); }).catch(() => { try { localStorage.setItem('rs_foodguns', v ? '1' : '0'); } catch (e) {} lab(); }); }); } }
    $('#set-mixbtn').addEventListener('click', async () => { const el = $('#set-mix'); el.hidden = !el.hidden; if (el.hidden) return;
      const m = await import('./mixui.js'); if (!document.getElementById('mixcss')) { const st = document.createElement('style'); st.id = 'mixcss'; st.textContent = m.MIX_CSS; document.head.appendChild(st); } m.buildMix(el); });
    $('#set-dev').addEventListener('click', () => { $('#dev-code').hidden = false; $('#dev-msg').textContent = ''; const i = $('#dev-pin'); i.value = ''; setTimeout(() => i.focus(), 50); });
    const tryCode = () => { const v = $('#dev-pin').value.trim(); if (!v) return;
      if (v.toUpperCase() === 'FATTY') { $('#dev-code').hidden = true; $('#dev-maps').hidden = false; $('#dev-msg').textContent = ''; blip(880, 0.06); try { $('#dev-pin').blur(); setTimeout(() => $('#dev-maps').scrollIntoView({ behavior: 'smooth', block: 'center' }), 60); } catch (e) {} return; }
      $('#dev-msg').textContent = 'WRONG CODE. TRY AGAIN.'; $('#dev-pin').value = ''; };
    // ...then which map to test on (the Oysterfleet, any of the others, or the empty test grid)
    $('#dev-maps').innerHTML = '<div class="dv-maps-h">&gt;_ CHOOSE A MAP</div>' + [['grid', '\uE055', 'TEST GRID'], ['pub', '\uE017', 'OYSTERFLEET'], ['garden', '\uE029', "LEWIS'S HOUSE"], ['shop', '\uE00C', 'LIDL'], ['restaurant', '\uE02A', 'LA GRANDE PORTION'], ['bedroom', '\uE02B', 'BEDROOM']]
      .map(([id, ic, nm]) => `<button data-map="${id}"><b>${ic}</b>${nm}</button>`).join('');
    $('#dev-maps').addEventListener('click', (e) => { const b = e.target.closest('[data-map]'); if (!b) return; try { sessionStorage.setItem('rs_dev', '1'); } catch (er) {} location.href = location.pathname + '?go=1&place=' + b.dataset.map + '&mode=roam'; });
    $('#dev-go').addEventListener('click', tryCode); $('#dev-pin').addEventListener('keydown', (e) => { if (e.key === 'Enter') tryCode(); }); }
  $('#settings').addEventListener('click', (e) => { if (e.target.id === 'settings') $('#settings').hidden = true; });
  const start = $('#start');

  // ---------------------------------------------------------------- little sounds + buzz
  let AUD = null; import('./audio.js').then(m => { AUD = m; }).catch(() => {});
  // (menu clicks never sound the same twice running: the pitch moves a few percent either way and the waveform changes)
  const BLIPS = [['square', 1], ['triangle', 1.6], ['sine', 1.8], ['sawtooth', 0.7]]; let lastBlip = { w: '', k: 1 }; window.__blipLog = [];
  function blip(f = 660, d = 0.08, type = 'square', vol = 0.06) {
    if (type === 'square') { const w = BLIPS.filter(b => b[0] !== lastBlip.w), pick = w[Math.floor(Math.random() * w.length)]; let k; do { k = 0.92 + Math.random() * 0.16; } while (Math.abs(k - lastBlip.k) < 0.02);
      lastBlip = { w: pick[0], k }; type = pick[0]; f *= k; vol *= pick[0] === 'sawtooth' ? 0.7 : 1; window.__blipLog.push([type, Math.round(f * 100) / 100]); if (window.__blipLog.length > 50) window.__blipLog.shift(); }
    // ONE SOUND SYSTEM (2.31.258): the clicks go through the game's own sound (audio.js, on the effects slider). They used to
    // have a sound context of their own, made as the page loaded and kept alive into the game: an iPhone with two at once
    // could leave the game's silent. Nothing before the first tap (a browser won't play it)
    try {
      const untapped = navigator.userActivation && !navigator.userActivation.hasBeenActive;
      if (AUD && !untapped) { AUD.initAudio(); const main = AUD.fxOut(), c = main && main.ctx;
        if (c) { if (c.state !== 'running') c.resume().catch(() => {});
          const o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(f, c.currentTime); o.frequency.exponentialRampToValueAtTime(f * 1.5, c.currentTime + d);
          g.gain.setValueAtTime(vol, c.currentTime); g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + d + 0.05);
          o.connect(g); g.connect(main.out); o.start(); o.stop(c.currentTime + d + 0.06);
          o.onended = () => { try { o.disconnect(); g.disconnect(); } catch (e) {} }; } }
    } catch (e) {}
    try { if (navigator.vibrate && (!navigator.userActivation || navigator.userActivation.hasBeenActive)) navigator.vibrate(8); } catch (e) {}      // (only once they've touched the page: before that the browser refuses, and says so)
  }
  // the home screen's eating sounds are the game's own recordings (the recording set bite_home is 4 real bites, a different one each time with a
  // slight pitch change; 'bleurgh' for the bad snack (no gulp: the owner took the swallow sound out)), through the sound mix. The old beeps are only the fallback
  // for a browser that can't play them.
  const homeSfx = (name, rec, vol, fall) => (navigator.userActivation && !navigator.userActivation.hasBeenActive ? Promise.reject() : import('./audio.js')).then(A => { A.initAudio(); const c = A.audioCtx(); if (!c || c.state !== 'running') { try { fall(); } catch (e) {} if (c) c.resume().catch(() => {}); return; } A.sfx(name, null, vol, rec); try { if (navigator.vibrate && (!navigator.userActivation || navigator.userActivation.hasBeenActive)) navigator.vibrate(8); } catch (e) {} }).catch(() => { try { fall(); } catch (e) {} });
  const chompSfx = () => { window.__homeSfx = (window.__homeSfx || []).concat('bite_home'); homeSfx('chomp', 'bite_home', 0.8, () => { blip(180, 0.07, 'sawtooth', 0.08); setTimeout(() => blip(140, 0.06, 'sawtooth', 0.07), 90); }); };
  // a drink (the can): a gulp each swallow as the can tips back, then an "ahh" (the game's own synthesised gulp and ahh in audio.js; food's swallow stays silent)
  const drinkSfx = (n) => { window.__homeSfx = (window.__homeSfx || []).concat(n); homeSfx(n, null, n === 'ahh' ? 0.6 : 0.85, () => blip(n === 'ahh' ? 300 : 120, 0.1, 'sine', 0.07)); };
  const bleurghSfx = () => { window.__homeSfx = (window.__homeSfx || []).concat('bleurgh'); homeSfx('bleurgh', null, 0.8, () => blip(110, 0.2, 'sawtooth', 0.06)); };

  // ---------------------------------------------------------------- scrolling on phones
  // Some phones don't scroll a menu page (the character list) when you drag it. If a drag doesn't move the page by
  // itself, move it ourselves.
  { let last = null, y0 = 0, sy0 = 0, scr = null, manual = false;
    start.addEventListener('touchstart', (e) => { if (e.touches.length !== 1) { last = null; return; } scr = e.target.closest('.screen'); last = y0 = e.touches[0].clientY; sy0 = scr ? scr.scrollTop : 0; manual = false; }, { passive: true });
    start.addEventListener('touchmove', (e) => { if (last === null || !scr || e.touches.length !== 1) return; const y = e.touches[0].clientY, dy = last - y; last = y;
      if (!manual && Math.abs(y - y0) > 24 && scr.scrollTop === sy0 && scr.scrollHeight > scr.clientHeight + 4) manual = true;      // (it's not scrolling by itself)
      if (manual) scr.scrollTop += dy; }, { passive: true });
    start.addEventListener('touchend', () => { last = null; }, { passive: true }); }

  // ---------------------------------------------------------------- screens
  let current = 'title'; if (/^starting/.test(window.__crashStep || '')) window.__crashStep = 'menu: title';
  function heroAgain() { if (!window.ronnieHero && window.__heroStart && !start.classList.contains('gone')) { try { window.__heroStart(); } catch (e) { console.warn('hero', e); } } }
  function show(id, dir = 1) {
    window.__crashStep = 'menu: ' + id; window.__crashBeat && window.__crashBeat();
    if (id === 'mode' && PLACE_MODES[place].length === 1) { mode = gameChoices(place)[0]; id = dir > 0 ? 'ready' : 'place'; }   // only one game here
    const from = $(`.screen[data-s="${current}"]`), to = $(`.screen[data-s="${id}"]`);
    if (!to || id === current) return;
    from.classList.remove('on'); from.classList.add(dir > 0 ? 'out-left' : 'out-right');
    to.classList.remove('out-left', 'out-right'); to.classList.add(dir > 0 ? 'in-right' : 'in-left');
    void to.offsetWidth; to.classList.add('on'); to.classList.remove('in-right', 'in-left');
    setTimeout(() => from.classList.remove('out-left', 'out-right'), 450);
    current = id; start.scrollTop = 0;
    window.dispatchEvent(new Event('rs-screen'));      // (the notifications bell shows on the title page only: friends.js)
    if (window.ronnieHero) { if (id === 'title') window.ronnieHero.resume(); else window.ronnieHero.pause(); }   // only draw him when he's on screen
    if (id === 'title') heroAgain();      // (back on the title after a game: he's made again, index.html __heroStart)
    $$('.dots i').forEach((d, i) => d.classList.toggle('on', ['place', 'mode', 'ready'].indexOf(id) === i));
    $('.dots').classList.toggle('hide', id !== 'ready');   // (not on the pickers: the map picker has its own counter)
    if (id === 'mode') { drawModes(); window.RSLocks.refresh(); }
    if (id === 'ready') { drawReady(); goGate(); }
    if (id === 'place' || id === 'mode') artKick();      // (the picked card's picture moves again)
    blip(520, 0.06);
    start.classList.toggle('t-title', id === 'title'); titleTune();
  }
  // THE TITLE'S TUNE (audio.js titleMusic): from the first tap (a browser only lets sound start from one), through every
  // menu after the title (the pickers, the lobby, the loading screen and the poster) until the game itself starts, when it
  // fades into the game's own sound (main.js startOnce; the owner, 2026-12-06: it used to stop the moment you pressed
  // PLAY). Never in a headset. Back to the menu (a new page), it starts again with the first tap
  let tuneOK = false;
  const titleTune = () => { if (!tuneOK) return; const on = !window.__gameOn && !document.body.classList.contains('hero-vr');
    import('./audio.js').then(A => { if (on) A.initAudio(); A.titleMusic(on); }).catch(() => {}); };
  for (const ev of ['pointerup', 'touchend', 'click', 'keydown']) addEventListener(ev, (e) => { if (!tuneOK && e.isTrusted) { tuneOK = true; titleTune(); } }, { capture: true, passive: true });      // (capture: a tap that something on the page keeps to itself still counts)
  window.__titleTune = titleTune;
  // PLAY: squashes under your thumb, with a crunch and a buzz (the game's own sound and haptics: audio.js sfx)
  { const pb = $('.playbtn'), up = () => setTimeout(() => pb.classList.remove('press'), 90);
    pb.addEventListener('pointerdown', () => { pb.classList.add('press');
      import('./audio.js').then(A => { A.initAudio(); const c = A.audioCtx(); if (c && c.state !== 'running') c.resume().then(() => A.sfx('crunch', null, 0.9)).catch(() => {}); else A.sfx('crunch', null, 0.9); }).catch(() => {}); });
    for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) pb.addEventListener(ev, up); }
  start.addEventListener('click', (e) => {
    const b = e.target.closest('[data-go]'); if (!b) return;
    show(b.dataset.go, b.dataset.back ? -1 : 1);
  });

  // ---------------------------------------------------------------- TITLE: bouncing letters, Ronnie, catch-the-food
  $$('.bounce').forEach(el => { el.innerHTML = [...el.textContent].map((ch, i) => ch === ' ' ? ' ' : `<span style="--d:${i * 0.07}s">${ch}</span>`).join(''); });
  const say = $('#ronnie-says');      // (the old flat drawing of Ronnie is gone, the owner 2026-12-04: only the 3D one)
  let sayT = 0;
  // ---- RONNIE'S MOOD (the home screen). Tapping him gets him to talk, in his real voice (pre-made clips: ronnielines.js 'home.*',
  // voices.js voiceLine). He finishes a line before a tap can start another (a tap while he's talking only nudges him). Every tap,
  // talking or not, winds him up: stage 0 cheerful, 1 miffed, 2 annoyed, 3 furious (his face goes red and shakes, the bubble and the
  // lines get angrier), and he calms down again as the taps stop. Not fed for a while: hangry. Fed: happy; bad food: spat out.
  const HM = window.__homeRonnie = { score: 0, stage: 0, talkUntil: 0, lastTouch: performance.now(), lastFeed: performance.now(), lastHangry: 0, hangry: false, hint: null, log: [], fed: 0 };
  const FALLBACK = { 'home.tap0': ['Pass us that burger.', 'Mmm. MMMM.', 'Is there any more?'], 'home.tap1': ['Oi. Hands off the face, mate.'], 'home.tap2': ['Right, that\'s enough of that now.'], 'home.tap3': ['OI! WHAT DID I JUST SAY?!'], 'home.calm': ['Fine. I\'m calm.'], 'home.hangry': ['Oi. Is anyone going to feed me, or what?'], 'home.happy': ['Lovely. Now THAT\'S service.'], 'home.spit': ['BLEURGH! Is that broccoli?!'] };
  let LINES = null, VOICES = null;
  Promise.all([import('./ronnielines.js'), import('./voices.js')]).then(([L, V]) => { LINES = L.RONNIE_LINES; VOICES = V; }).catch(() => {});
  const titleOn = () => current === 'title' && !start.classList.contains('gone') && !document.hidden;
  const talking = () => performance.now() < HM.talkUntil;
  const stageOf = (sc) => sc < 3 ? 0 : sc < 5 ? 1 : sc < 7 ? 2 : 3;
  const setStage = () => { const st = stageOf(HM.score); if (st !== HM.stage) { HM.stage = st; say.dataset.stage = st; } if (window.ronnieHero && window.ronnieHero.mood) window.ronnieHero.mood(HM.stage, HM.hangry ? 1 : 0); return HM.stage; };
  const lastOf = {};
  function speak(key) {
    const list = (LINES && LINES[key]) || FALLBACK[key]; if (!list || !list.length) return;
    let text; do { text = list[Math.floor(Math.random() * list.length)]; } while (list.length > 1 && text === lastOf[key]); lastOf[key] = text;
    HM.talkUntil = performance.now() + 6000;      // (provisional: until the clip says how long it is)
    const show = (secs) => { const ms = Math.max(1700, (secs ? secs * 1000 + 350 : 1100 + text.length * 55)); HM.talkUntil = performance.now() + ms;
      say.textContent = text; say.dataset.stage = HM.stage; say.classList.add('on'); clearTimeout(sayT); sayT = setTimeout(() => say.classList.remove('on'), ms);
      if (window.ronnieHero) window.ronnieHero.talk(ms / 1000); HM.log.push({ key, text, stage: HM.stage, t: Math.round(performance.now()) }); if (HM.log.length > 60) HM.log.shift(); };
    const tapped = !navigator.userActivation || navigator.userActivation.hasBeenActive;      // (before the first tap there's no sound to start: he's shown, silently)
    import('./audio.js').then(A => { if (!tapped) return null; A.initAudio(); const c = A.audioCtx(); return c && c.state !== 'running' ? c.resume().catch(() => {}) : null; }).catch(() => {}).then(() => {
      let spoke = false; try { spoke = !!(VOICES && VOICES.voiceLine('ronnie', text, null, { key: 'ronnie-home', pri: 3, vol: 1, onStart: show, onCut: () => { HM.talkUntil = 0; say.classList.remove('on'); } })); } catch (e) {}
      if (!spoke) show(0); });
  }
  const nudge = () => { const hb = $('.herobox'); if (!hb) return; hb.classList.remove('nudge'); void hb.offsetWidth; hb.classList.add('nudge'); };
  const ronnieSay = () => {
    if (window.homeFun) window.homeFun.wake();      // (a tap wakes him up)
    HM.lastTouch = performance.now(); HM.score = Math.min(12, HM.score + 1); setStage();
    if (talking()) { nudge(); return say.textContent; }      // (he finishes his line first)
    speak('home.tap' + HM.stage);
    return say.textContent;
  };
  window.ronnieSay = ronnieSay;
  // the ticks: the temper cools, hangry after a while unfed, the calm-down line
  setInterval(() => {
    if (!titleOn()) return; const now = performance.now(), was = HM.stage;
    if (HM.score > 0) HM.score = Math.max(0, HM.score - 0.1); setStage();
    if (was >= 2 && HM.stage === 0 && !talking()) speak('home.calm');
    if (now - HM.lastFeed > 25000 && now - HM.lastHangry > 22000 && !talking() && !HM.asleep) { HM.lastHangry = now; HM.hangry = true; setStage(); speak('home.hangry'); }
    if (!HM.hint && !HM.asleep && now - HM.lastTouch > 8000) showHint();
  }, 250);
  // FEEDING: food comes in by being dragged or flicked onto his mouth (nothing flies in by itself)
  // (the 3D food round him is what he's fed with: ronnieHero.js turns a dragged or flicked piece into his bite and calls these)
  window.__homeFeed = (type, bad) => fed(type, bad);
  window.menuFed = (type) => fed(type, false); window.menuSpit = () => fed('broccoli', true); window.menuTouch = () => { HM.lastTouch = performance.now(); window.homeFun && window.homeFun.wake(); };
  function fed(type, bad) {
    const now = performance.now(); HM.lastTouch = now; HM.lastFeed = now; HM.hangry = false;
    if (bad) { HM.score = Math.min(12, HM.score + 1); setStage(); bleurghSfx(); window.homeFun && window.homeFun.spat(); const r = $('.herobox').getBoundingClientRect(); pop(r.left + r.width / 2, r.top + r.height * 0.7, 'BLEURGH!', '#7cff6a'); if (!talking()) speak('home.spit'); return 'spit'; }
    HM.fed++; HM.score = Math.max(0, HM.score - 2); setStage(); window.homeFun && window.homeFun.fed(type);
    if (!talking() && (HM.fed % 3 === 1 || Math.random() < 0.25)) setTimeout(() => { if (!talking()) speak('home.happy'); }, 900);
    return 'ate';
  }
  // the hint: nothing touched for ~8s: one falling food glows, with a small FEED RONNIE tag that goes after a few seconds
  const avoid = () => [$('.herobox') && (() => { const r = $('.herobox').getBoundingClientRect(); return { left: r.left + r.width * 0.3, right: r.left + r.width * 0.7, top: r.top, bottom: r.top + r.height * 0.9 }; })(), ...['#logo', '#cog', '#lb-open', '.playbtn', '#start .tagline', '#devrow', '.smallrow', '#ronnie-says.on'].map(q => { const e = document.querySelector(q); return e && e.offsetParent !== null ? e.getBoundingClientRect() : null; })].filter(Boolean);
  const hit = (a, b, pad = 3) => a.left < b.right + pad && b.left < a.right + pad && a.top < b.bottom + pad && b.top < a.bottom + pad;
  function showHint() {
    const H = window.ronnieHero; if (!titleOn() || HM.hint || !H || !H.hintFood || !H.hintFood(true)) return; HM.lastTouch = performance.now();
    const tag = document.createElement('div'); tag.id = 'feed-hint'; tag.textContent = 'FEED RONNIE'; tag.setAttribute('aria-hidden', 'true'); document.body.appendChild(tag);
    HM.hint = { tag, t0: performance.now(), shown: 0 }; HM.hintCount = (HM.hintCount || 0) + 1;
    const end = () => { tag.remove(); if (HM.hint && HM.hint.tag === tag) HM.hint = null; H.hintFood(false); };
    const step = () => { const h = HM.hint; if (!h || h.tag !== tag) return tag.remove();
      if (performance.now() - h.t0 > 3600 || !titleOn() || H.busy) return end();
      const p = H.hintScreen(); if (!p) return end(); const tw = tag.offsetWidth, th = tag.offsetHeight, av = avoid();
      let ok = false; for (const [cx, cy] of [[p.x - tw / 2, p.y + p.r + 4], [p.x - tw / 2, p.y - p.r - th - 4]]) { const x = Math.max(4, Math.min(innerWidth - tw - 4, cx)), box = { left: x, right: x + tw, top: cy, bottom: cy + th };
        if (cy > 4 && cy + th < innerHeight - 4 && !av.some(a => hit(a, box))) { tag.style.left = x + 'px'; tag.style.top = cy + 'px'; ok = true; break; } }
      tag.classList.toggle('on', ok); if (ok) h.shown = performance.now(); HM.hintVisible = ok;
      requestAnimationFrame(step); };
    requestAnimationFrame(step); setTimeout(() => { if (HM.hint && HM.hint.tag === tag) end(); }, 4000);
  }
  // the loading screen goes once 3D Ronnie is ready (or after 12s, or straight away when skipping the menu)
  const boot = $('#boot');
  window.bootDone = () => { if (boot && !boot.classList.contains('done')) { boot.classList.add('done'); setTimeout(() => boot.remove(), 400); logoIn(); window.dispatchEvent(new Event('rs-screen')); } };      // (the bell may show now: not over the first load)
  // the logo drops in with a bounce, then a bite comes out of the O (crumbs and a chomp); then a wobble and a shine now and then (CSS)
  const logoIn = () => { const lg = $('#logo'); if (!lg || lg.classList.contains('in')) return; lg.classList.add('in');
    setTimeout(() => { lg.classList.add('bit'); if (current !== 'title' || start.classList.contains('gone')) return; chompSfx();
      if (!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches)) crumbs(lg.querySelector('.l1 span:nth-child(2)'), 0.8, 0.25); }, 1150); };
  setTimeout(window.bootDone, 12000);
  // the 3D Ronnie never turned up (no WebGL, three.js didn't load)? show the drawing instead
  setTimeout(() => { const hb = $('.herobox'); if (hb && !hb.classList.contains('three')) hb.classList.add('nothree'); }, 15000);
  window.menuSfx = (n, k) => { if (n === 'chomp') chompSfx(); else if (n === 'gulp' && k === 'can') drinkSfx('gulp');      // (a food's swallow stays silent; only the can's glugs sound)
  else if (n === 'ahh') drinkSfx('ahh'); else if (n === 'pop') blip(620, 0.06); };
  window.menuNom = () => { const r = $('.herobox').getBoundingClientRect(); pop(r.left + r.width / 2, r.top + r.height * 0.55, ['NOM!', 'MUNCH!', 'GULP!', 'YUM!'][Math.floor(Math.random() * 4)], '#ffd400'); };
  function crumbs(el, fx = 0.55, fy = 0.62) {
    const r = el.getBoundingClientRect();
    for (let i = 0; i < 10; i++) {
      const c = document.createElement('i'); c.className = 'crumb';
      c.style.left = (r.left + r.width * fx) + 'px'; c.style.top = (r.top + r.height * fy) + 'px';
      c.style.setProperty('--dx', (Math.random() * 160 - 80) + 'px'); c.style.setProperty('--dy', (Math.random() * -120 - 20) + 'px');
      c.style.background = ['#e0a04a', '#5a2e14', '#4caf3c', '#ffc21a'][i % 4];
      document.body.appendChild(c); setTimeout(() => c.remove(), 700);
    }
  }
  // raining food you can catch (tap it): a little score in the corner
  const rain = $('#rain'), FOOD = ['\uE000', '\uE033', '\uE036', '\uE034', '\uE014', '\uE03F', '\uE035', '\uE03E', '\uE037', '\uE03C'];
  let caught = 0, best = 0; try { best = +localStorage.getItem('rs_snackbest') || 0; } catch (e) {}
  const drawScore = () => {};
  // the words on the title (the tagline, the devices line) have no card behind them: the falling food fades out as it
  // passes over them, so it never sits on the text
  let maskKey = '';
  const maskRain = () => { const bands = [...document.querySelectorAll('#logo, #start .tagline, #devrow, #start .screen.on :is(h2, .sub)')].filter(e => e.offsetParent).map(e => e.getBoundingClientRect()).filter(r => r.height > 2).map(r => [Math.round(r.top - 10), Math.round(r.bottom + 10)]).sort((a, b) => a[0] - b[0]);
    const key = bands.join(';'); if (key === maskKey) return; maskKey = key;
    const st = ['#000 0px']; for (const [a, b] of bands) st.push(`#000 ${a - 14}px`, `transparent ${a}px`, `transparent ${b}px`, `#000 ${b + 14}px`);
    const m = bands.length ? `linear-gradient(to bottom, ${st.join(', ')})` : 'none'; rain.style.maskImage = m; rain.style.webkitMaskImage = m; };
  addEventListener('resize', () => { maskKey = ''; maskRain(); });
  // THE FALLING FOOD IS DECORATION (the owner): flat pictures that rain down behind everything. They take no touches at all
  // (pointer-events none in the CSS), so they never block a tap or a grab meant for something else. Only the 3D food round Ronnie is
  // grabbable (ronnieHero.js).
  function drop() {
    if (start.classList.contains('gone') || document.hidden || getComputedStyle(rain).display === 'none') return null;      // (nothing piles up while it can't fall)
    maskRain();
    const s = document.createElement('span'), f = FOOD[Math.floor(Math.random() * FOOD.length)];
    s.textContent = f; s.style.left = (4 + Math.random() * 88) + '%';
    const dur = 5 + Math.random() * 5;
    // (each piece falls by the Web Animations API, in pixels from above the top to below the bottom, and goes when it lands:
    // a CSS animation in vh could stall or be cut to nothing by a reduce-motion rule, leaving the food bunched along the top)
    rain.appendChild(s); const H = innerHeight + 140, spin = (Math.random() < 0.5 ? -1 : 1) * (360 + Math.random() * 360);
    const an = s.animate([{ transform: 'translateY(0) rotate(0deg)' }, { transform: `translateY(${H}px) rotate(${spin}deg)` }], { duration: dur * 1000, easing: 'linear', fill: 'forwards' });
    an.onfinish = () => s.remove(); setTimeout(() => s.remove(), dur * 1000 + 500);
    return s;
  }
  window.__homeDrop = () => drop();      // (the tests)
  for (let i = 0; i < 6; i++) setTimeout(() => drop(), i * 400);
  setInterval(() => drop(), 900);
  setInterval(() => { if (performance.now() < (HM.rainUntil || 0) && rain.children.length < 90) { drop(); drop(); } }, 120);      // (shaken: it rains harder for a few seconds)
  window.__homeRain = (ms) => { HM.rainUntil = performance.now() + ms; };
  function pop(x, y, txt, color) { const p = document.createElement('b'); p.className = 'popword'; p.textContent = txt; p.style.left = x + 'px'; p.style.top = y + 'px'; p.style.color = color; document.body.appendChild(p); setTimeout(() => p.remove(), 900); }

  // ---------------------------------------------------------------- the pictures on the place and game cards (howto.js draws them)
  // A picked card's picture moves gently; a tapped one plays its burst. One loop for them all, only while they're on screen
  // (a picture that's finished its burst bumps data-v, so the headset's panel takes a fresh picture of the page)
  const ARTS = new Set(); let artRaf = 0, artLast = 0;
  const artDraw = (a, now) => { let p = 0; if (a.tap) { p = (now - a.tap) / 1100; if (p >= 1) { a.tap = 0; p = 0; a.cv.dataset.v = (+a.cv.dataset.v || 0) + 1; } }
    const sel = a.sel(); if (sel && !a.on) a.t0 = now; a.on = sel;      // (a game's picture is still until picked, then moves on from that same still)
    if (window.__howto && window.__howto.drawArt) window.__howto.drawArt(a.cv, a.kind, a.id, { t: a.kind === 'mode' ? (sel ? 1 + (now - a.t0) / 1000 : 1) : now / 1000 + a.seed, k: a.tap ? Math.sin(p * Math.PI) : 0, p, sel, v: a.v && a.v() }); };
  function artLoop(now) { artRaf = 0; if (now - artLast < 32) { artRaf = requestAnimationFrame(artLoop); return; } artLast = now; let live = false;
    for (const a of ARTS) { if (!a.cv.isConnected) { ARTS.delete(a); continue; } if (!(a.tap || a.sel()) || !a.cv.getClientRects().length || a.cv.closest('.screen:not(.on), #start.gone')) continue; live = true; artDraw(a, now); }
    if (live) artRaf = requestAnimationFrame(artLoop); }
  const artKick = () => { if (!artRaf) artRaf = requestAnimationFrame(artLoop); };
  const artAdd = (cv, kind, id, sel, v) => { const a = cv.__art = { cv, kind, id, sel, v, tap: 0, seed: (ARTS.size * 2.3) % 9 }; ARTS.add(a); artDraw(a, performance.now()); };
  const artTap = (cv) => { const a = cv && cv.__art; if (a) { a.tap = performance.now(); artKick(); } };
  window.addEventListener('inkfolk', () => { const now = performance.now(); for (const a of ARTS) if (a.cv.isConnected) artDraw(a, now); });      // (a squad member's sprite sheet arrived: draw them in)
  const artRedraw = (cv) => { const a = cv && cv.__art; if (a) artDraw(a, performance.now()); };

  // ---------------------------------------------------------------- shared by the two pickers
  // swipe or mouse-drag sideways on el: onMove(dx) while the finger drags, onEnd(step) when it lets go (step -1, 0 or 1: a drag
  // past 50px or a quick flick); the click that ends a drag is swallowed, so it doesn't also tap what's under it
  function swiper(el, onMove, onEnd) {
    let st = null, swallow = 0;
    el.addEventListener('pointerdown', (e) => { if (e.button > 0) return; st = { id: e.pointerId, x: e.clientX, y: e.clientY, t: performance.now(), moved: false }; });
    el.addEventListener('pointermove', (e) => { if (!st || st.id !== e.pointerId) return; const dx = e.clientX - st.x, dy = e.clientY - st.y;
      if (!st.moved && Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(dy)) { st.moved = true; el.classList.add('drag'); try { el.setPointerCapture(e.pointerId); } catch (x) {} }
      if (st.moved) onMove(dx); });
    const end = (e) => { if (!st || st.id !== e.pointerId) return; const s = st; st = null; el.classList.remove('drag'); if (!s.moved) return;
      swallow = performance.now(); const dx = e.type === 'pointercancel' ? 0 : e.clientX - s.x, quick = performance.now() - s.t < 350 && Math.abs(dx) > 24;
      onEnd(Math.abs(dx) > 50 || quick ? (dx < 0 ? 1 : -1) : 0); };
    el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end);
    el.addEventListener('click', (e) => { if (performance.now() - swallow < 300) { e.stopPropagation(); e.preventDefault(); } }, true);
  }
  // the keyboard's left / right arrows while el is on screen (not while typing)
  const onArrows = (el, f) => addEventListener('keydown', (e) => { if ((e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') || !el.getClientRects().length || el.closest('.screen:not(.on), #start.gone, #pause:not(.on)') || /INPUT|TEXTAREA/.test(e.target.tagName || '')) return;
    e.preventDefault(); f(e.key === 'ArrowLeft' ? -1 : 1); });
  // the pickers' words without the decorative emoji (the owner: fewer emojis)
  const plain = (s) => String(s || '').replace(/\p{Extended_Pictographic}|\p{Co}|\u{FE0F}|\u{200D}|\u{20E3}/gu, '').replace(/\s{2,}/g, ' ').trim();

  // ---------------------------------------------------------------- THE GAME PICKER (the owner's pick, 2.31.100: G1 V2): a 4:3
  // picture card a game (its variants grouped under it), two across (more on a wide screen), each with its one-liner; the
  // pictures are still until a card's tapped, and then only the picked game's moves. Under the cards, a panel: "<game> at
  // <place>", what it is, how many it's for, and that game's own choices (how busy, how many players, the bots...), just above
  // NEXT. The title menu and the pause menu's GAME MODE both use it, the headset's panel too (it's the same page). Picking only
  // changes classes and the panel's words in place: the cards are built once for a place and never rebuilt by a pick
  const VARIANTS = {
    runpub: () => ({ q: 'HOW BUSY IS IT?', o: [['runpub1', 'moon', 'QUIET NIGHT', 'Easy: a few regulars'], ['runpub', 'pint', 'FRIDAY NIGHT', 'The normal shift'], ['runpub3', 'flame', 'CUP FINAL', 'Hard: rammed, big tips']] }),
    eatoff: (room) => room ? { q: 'FOR FUN OR RANKED?', o: [['bulkoff', 'multi', 'EVERYONE', 'Just for fun'], ['bulkoffr', 'medal', 'RANKED', 'Your rating goes up or down']] }
      : { q: 'HOW MANY PLAYERS?', o: [['bulkoff', 'solo', '1 PLAYER', 'Beat your best'], ['bulkoff2', 'multi', '2 PLAYERS', 'Pass the phone']] },
    imposter: () => ({ q: 'HOW MANY IMPOSTERS?', o: [['imposter', 'knife', '1 IMPOSTER', '3+ players'], ['imposter2', 'knife', '2 IMPOSTERS', '5+ players']] }),
    roam: () => ({ q: "WHO'S ABOUT?", o: [['roam', 'multi', 'WITH THE SQUAD', 'Nobody attacks'], ['roam0', 'solo', 'JUST YOU', 'No NPCs at all']] }),
  };
  const BOT_MODES = ['prophunt', 'snd'], BOT_LV = [['easy', 'easy', 'EASY', 'They miss a lot'], ['normal', 'normal', 'NORMAL', 'A fair fight'], ['hard', 'hard', 'HARD', 'Proper sweaty']];
  const defVar = (cid) => ({ eatoff: 'bulkoff' })[cid] || cid;
  const cardsFor = (pl, room) => (PLACE_MODES[pl] || PLACE_MODES.pub).map(id => MODES.find(m => m.id === id)).filter(m => m && (!m.mp || room));
  // how many it's for (real counts: the room holds 12; Imposter 3+, Prop Hunt 2+; the eat-off is 1 or 2 on a phone passed round)
  const pcount = (cid, room) => { const m = MODES.find(x => x.id === cid) || {}; return m.n ? m.n.replace('-', '–') : cid === 'eatoff' && !room ? '1–2' : '1–20'; };
  const playersOf = (cid, room) => pcount(cid, room) + ' players';
  // MODE LOCKS (2.31.284, the owner: some games locked for everyone, so the lads play the others): the list of locked game
  // cards comes from the room server's GET /locks (set from developer mode's MODE LOCKS page), else ./modelocks.json in the
  // repo, fetched fresh at load and each time the game picker opens. In a room the host's list travels with the room's
  // options (roomopts.js `locks`), so a guest on an older list sees the same. Locked games go to the end of the picker,
  // greyed, and can't be started. A place where every game is locked ignores the locks (never stuck); no list = no locks
  window.RSLocks = (() => {
    let glob = [], seq = 0;
    const clean = (a) => (Array.isArray(a) ? a : String(a || '').split(',')).filter(x => typeof x === 'string' && /^[a-z0-9]{1,16}$/.test(x)).slice(0, 40);
    const inRoom = () => { const m = window.ronnieMP; return !!(m && m.net && m.net.connected); };
    const active = () => [...new Set(glob.concat(inRoom() ? clean((window.__roomOpts || {}).locks) : []))];
    const get = (u) => { const ac = window.AbortController ? new AbortController() : null; const t = setTimeout(() => ac && ac.abort(), 5000);
      return fetch(u + (u.includes('?') ? '&' : '?') + 't=' + Date.now(), { cache: 'no-store', ...(ac ? { signal: ac.signal } : {}) }).then(r => { if (!r.ok) throw new Error('locks ' + r.status); return r.json(); })
        .then(j => { clearTimeout(t); if (!j || !Array.isArray(j.locked)) throw new Error('no locks list'); return clean(j.locked); }, e => { clearTimeout(t); throw e; }); };
    const SERVER = 'https://ronnie-mp12.ronnie-sim.workers.dev/locks';
    function refresh() { const my = ++seq;
      return get(window.__locksURL || SERVER).catch(() => get('./modelocks.json')).catch(() => []).then(l => { if (my !== seq) return active();
        const was = glob.join(','); glob = l; if (was !== glob.join(',')) changed(); return active(); }); }
    // (a change: the pickers redraw, and a host tells the room)
    function changed() { window.dispatchEvent(new Event('rs-locks')); const m = window.ronnieMP;
      try { if (m && m.net && m.net.connected && m.net.host && window.__roomOpts) m.net.send({ t: 'ropts', o: { ...window.__roomOpts }, lock: m.locked ? 1 : 0 }); } catch (e) {} }
    // the cards locked among a place's cards (none if that would be all of them)
    const lockedOf = (ids) => { const A = active(), L = ids.filter(i => A.includes(i)); return L.length >= ids.length ? [] : L; };
    return { refresh, active, global: () => glob.slice(), lockedOf, changed, clean, SERVER, set: (l) => { const was = glob.join(','); glob = clean(l); if (was !== glob.join(',')) changed(); } };
  })();
  window.RSLocks.refresh();
  const lockedCard = (cid, pl, room) => window.RSLocks.lockedOf(cardsFor(pl, room).map(m => m.id)).includes(cid);
  window.RSLocks.cards = MODES.map(m => [m.id, plain(m.name)]);      // (developer mode's MODE LOCKS page)
  window.RSLocks.blocks = (mid, pl, room) => lockedCard(cardOf(mid), pl, room);      // (main.js: a host's new game)
  // cfg: room(), place(), playing() (the game on now, or null), getMode(), setMode(id), canBots(), bots(), setBots(v),
  // and for the pause menu go(id) and goLabel(id) (the panel's START button)
  function makePicker(root, cfg) {
    let key = '', open = null, woke = false; const last = {};
    root.classList.add('mpick'); root.innerHTML = '<div class="mp-cards"></div>';
    const deck = root.firstElementChild;
    const step = document.createElement('div'); step.className = 'mp-step'; step.hidden = true; root.append(step);
    const cards = () => [...deck.querySelectorAll('.flip')], card = (cid) => deck.querySelector(`.flip[data-id="${cid}"]`);
    const varOf = (cid) => cardOf(cfg.getMode()) === cid ? cfg.getMode() : last[cid] || defVar(cid);
    const optRow = (q, opts, cur, attr, dis) => `<div class="mp-row"><div class="mp-q">${q}</div><div class="mp-opts n${opts.length}">${opts.map(([v, , nm, hint]) => `<button type="button" ${attr}="${v}" class="${v === cur ? 'on' : ''}" title="${hint}"${dis ? ' disabled' : ''}><span>${nm}</span></button>`).join('')}</div></div>`;
    const more = () => deck.classList.toggle('more', deck.scrollTop + deck.clientHeight < deck.scrollHeight - 2);
    deck.addEventListener('scroll', more, { passive: true });
    // (each picture drawn at its card's own 4:3 size on this screen, so the whole scene's in it: nothing cropped)
    function fit() { const c = cards()[0], w = c ? c.firstElementChild.clientWidth : 0; if (!w) return;
      const pw = Math.round(Math.min(800, w * Math.min(window.devicePixelRatio || 1, 2))), ph = Math.round(pw * 0.75);
      for (const v of deck.querySelectorAll('canvas')) if (Math.abs(v.width - pw) > 4) { v.width = pw; v.height = ph; artRedraw(v); }
      more(); holdStep(); }
    if (window.ResizeObserver) new ResizeObserver(fit).observe(deck); else addEventListener('resize', fit);
    function build() {
      const all = cardsFor(cfg.place(), cfg.room()), L = window.RSLocks.lockedOf(all.map(m => m.id)), ms = all.filter(m => !L.includes(m.id)).concat(all.filter(m => L.includes(m.id)));      // (locked games at the end, greyed)
      deck.innerHTML = ms.map(m => `<div class="flip${L.includes(m.id) ? ' locked' : ''}" role="button" tabindex="0" data-id="${m.id}"${L.includes(m.id) ? ' aria-disabled="true"' : ''}><canvas width="320" height="240" aria-hidden="true"></canvas><em class="now" data-ic="play">PLAYING</em>${L.includes(m.id) ? '<em class="lk" data-ic="lock">LOCKED</em>' : ''}<b>${plain(m.name)}</b><small>${plain(m.line)}</small></div>`).join('');
      for (const c of cards()) artAdd(c.firstElementChild, 'mode', c.dataset.id, () => c.classList.contains('sel'), () => varOf(c.dataset.id));
      open = null; step.hidden = true; woke = false; deck.scrollTop = 0;
    }
    const reveal = (c) => { if (!c || deck.scrollHeight <= deck.clientHeight + 2) return; const top = c.offsetTop - 6, bot = c.offsetTop + c.offsetHeight + 6;
      if (top < deck.scrollTop) deck.scrollTo({ top, behavior: 'smooth' }); else if (bot > deck.scrollTop + deck.clientHeight) deck.scrollTo({ top: bot - deck.clientHeight, behavior: 'smooth' }); };
    function sync() {
      { const c0 = card(cardOf(cfg.getMode())), u = cards().find(c => !c.classList.contains('locked')); if (c0 && c0.classList.contains('locked') && u) cfg.setMode(varOf(u.dataset.id)); }      // (a locked game picked: the first open one instead)
      const cur = cardOf(cfg.getMode()), now = cardOf(cfg.playing() || '');
      for (const c of cards()) { const id = c.dataset.id, on = id === cur, was = c.classList.contains('sel'); c.classList.toggle('sel', on); c.setAttribute('aria-pressed', on ? 'true' : 'false'); c.classList.toggle('now', id === now); if (was !== on) artRedraw(c.firstElementChild); }
      if (open !== cur && card(cur)) openStep(cur);
      if (open) { for (const b of step.querySelectorAll('[data-v]')) b.classList.toggle('on', b.dataset.v === cfg.getMode()); for (const b of step.querySelectorAll('[data-bot]')) b.classList.toggle('on', b.dataset.bot === cfg.bots());
        const g = step.querySelector('.mp-go'); if (g && cfg.goLabel) { g.textContent = cfg.goLabel(cfg.getMode()); g.dataset.ic = cfg.getMode() === cfg.playing() ? 'restart' : 'play'; }
        fillInfo(); }
      artKick();
    }
    // the panel's words: "<game> at <place>", what it is, and how many it's for
    const infoHTML = (mid) => { const m = modeInfo(mid), pl = ALLPLACES.find(x => x.id === cfg.place());
      return `<b>${plain(m.name)} <i>at</i> ${pl ? pl.name : ''}</b><p class="mp-desc">${plain(m.desc)}</p><span class="mp-who">${playersOf(cardOf(mid), cfg.room())}</span>`; };
    function fillInfo() { const el = step.querySelector('.mp-info'); if (!el) return; const html = infoHTML(cfg.getMode()); if (el.innerHTML !== html) el.innerHTML = html; }
    // the panel is always as tall as the tallest game's panel here (measured off screen), so picking another game never moves the cards or NEXT
    function holdStep() {
      const col = getComputedStyle(root).flexDirection === 'column', w = step.hidden ? Math.min(640, root.clientWidth) : step.offsetWidth; if (!w) return;
      const room = cfg.room(), ghost = document.createElement('div'); ghost.className = 'mp-step'; ghost.style.cssText = `position:absolute;visibility:hidden;pointer-events:none;left:0;top:0;width:${w}px`; root.append(ghost);
      let tall = 0, info = 0; for (const c of cards()) { const cid = c.dataset.id, V = VARIANTS[cid] && VARIANTS[cid](room);
        for (const mid of V ? V.o.map(o => o[0]) : [cid]) { ghost.innerHTML = '<div class="mp-info">' + infoHTML(mid) + '</div>' + (V ? optRow(V.q, V.o, mid, 'data-v') : '')
          + (BOT_MODES.includes(cid) && room ? optRow('BOT DIFFICULTY', BOT_LV, cfg.bots(), 'data-bot', !cfg.canBots()) : '') + (cfg.goLabel ? `<button type="button" class="mp-go ink" data-ic="play">${cfg.goLabel(mid)}</button>` : '');
          tall = Math.max(tall, ghost.offsetHeight); info = Math.max(info, ghost.firstElementChild.offsetHeight); } }
      ghost.remove(); if (info) step.style.setProperty('--infoh', info + 'px'); step.style.minHeight = col && tall ? tall + 'px' : ''; }
    // the panel: the words, then the game's choices as buttons (only its words change when another card's picked)
    function openStep(cid) {
      open = cid; const room = cfg.room(), V = VARIANTS[cid] && VARIANTS[cid](room);
      step.innerHTML = '<div class="mp-info"></div>'
        + (V ? optRow(V.q, V.o, cfg.getMode(), 'data-v') : '')
        + (BOT_MODES.includes(cid) && room ? optRow('BOT DIFFICULTY', BOT_LV, cfg.bots(), 'data-bot', !cfg.canBots()) : '')
        + (cfg.goLabel ? `<button type="button" class="mp-go ink" data-ic="play">${cfg.goLabel(cfg.getMode())}</button>` : '');
      step.hidden = false; holdStep();
    }
    function pick(cid, c) {
      if (c.classList.contains('locked')) { blip(200, 0.1, 'square', 0.05); return; }      // (locked: developer mode's MODE LOCKS)
      const v = varOf(cid); last[cid] = v; woke = true; cfg.setMode(v); sync(); blip(780, 0.07);
      artTap(c.firstElementChild); reveal(c);
    }
    root.addEventListener('click', (e) => {
      if (step.contains(e.target)) {
        if (e.target.closest('.mp-go')) { if (lockedCard(cardOf(cfg.getMode()), cfg.place(), cfg.room())) { blip(200, 0.1, 'square', 0.05); return; } cfg.go && cfg.go(cfg.getMode()); return; }
        const b = e.target.closest('button'); if (!b || b.disabled) return;
        if (b.dataset.v) { last[open] = b.dataset.v; cfg.setMode(b.dataset.v); blip(700 + 120 * [...b.parentNode.children].indexOf(b), 0.07); const c = card(open); if (c) { woke = true; artTap(c.firstElementChild); } }
        else if (b.dataset.bot) { cfg.setBots(b.dataset.bot); blip(640 + 110 * BOT_LV.findIndex(x => x[0] === b.dataset.bot), 0.07); }
        sync(); return;
      }
      const c = e.target.closest('.flip'); if (c && deck.contains(c)) pick(c.dataset.id, c);
    });
    root.addEventListener('keydown', (e) => { const c = e.target.closest('.flip'); if (c && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); pick(c.dataset.id, c); } });
    onArrows(deck, (d) => { const cs = cards(), i = cs.findIndex(c => c.classList.contains('sel')), c = cs[Math.max(0, Math.min(cs.length - 1, i + d))]; if (c && c !== cs[i]) pick(c.dataset.id, c); });
    return {
      render() { const k = [cfg.place(), cfg.room(), cfg.playing() || '', window.RSLocks.active().join(',')].join('|'); if (k !== key) { key = k; build(); } sync(); fit(); },
      close() {}, get open() { return open; }, root,
    };
  }
  window.__modePick = { make: makePicker, cardOf, cardsFor, VARIANTS };

  // ---------------------------------------------------------------- THE MAP PICKER (the owner's pick, 2.31.100: M1 V3 "pub sign"
  // with V4's games list): a big framed picture of the map, swiped, dragged, wheeled, the arrows or the keyboard's arrows; its
  // name on a hanging pub sign between the arrows; a filmstrip of every map (tap one); then what the map is and a two-column menu
  // of its games with how many each is for. In a room the maps that are just for one player aren't on it at all
  const track = $('#place-track'), mapick = $('#mapick'), mhero = mapick.querySelector('.mp-hero'), mframe = mapick.querySelector('.mp-frame'),
    mstrip = mapick.querySelector('.mp-strip'), msign = mapick.querySelector('.mp-sign'), mars = mapick.querySelectorAll('.mp-ar');
  track.innerHTML = PLACES.map(p => `<div class="scene" role="button" tabindex="0" data-id="${p.id}" aria-label="${p.name}"><canvas width="480" height="300" aria-hidden="true"></canvas></div>`).join('');
  mstrip.innerHTML = PLACES.map(p => `<button type="button" class="mp-th" data-id="${p.id}" aria-label="${p.name}"><canvas width="160" height="100" aria-hidden="true"></canvas><span>${p.name}</span></button>`).join('');
  const OFF = ['bedroom'];      // (maps taken off the picker for now, the owner 2026-12-04: still built, reachable by a ?go=1 link)
  let pi = Math.max(0, PLACES.findIndex(p => p.id === place)); const devGrid = place === 'grid' || (quick && OFF.includes(place));      // (developer mode's test grid: not on the list, so it's kept as it is)
  for (const el of track.children) artAdd(el.firstElementChild, 'place', el.dataset.id, () => el.classList.contains('cur'));
  const SOLO_ONLY = ['bedroom', 'restaurant'], isMulti = () => !!(window.ronnieMP && window.ronnieMP.role);
  const okPlace = (i) => i >= 0 && !OFF.includes(PLACES[i].id) && !(isMulti() && SOLO_ONLY.includes(PLACES[i].id));
  const shownPl = () => PLACES.map((p, i) => i).filter(okPlace);
  const SHORT = { everyone: 'THE SQUAD', sweep: 'SUPERMARKET SWEEP', bbq: 'BARBECUE', date: 'DATE NIGHT', eatoff: 'EAT-OFF', runpub: 'RUN THE PUB', imposter: 'IMPOSTER', boss: 'BOSS FIGHT', prophunt: 'PROP HUNT', snd: 'SEARCH & DESTROY', roam: 'FREE ROAM' };
  let mdrag = 0;
  function layMap() {
    const vis = shownPl(), k = Math.max(0, vis.indexOf(pi)), n = vis.length, edge = (k === 0 && mdrag > 0) || (k === n - 1 && mdrag < 0);
    track.style.transform = `translateX(calc(${-k * 100}% + ${Math.round(edge ? mdrag / 3 : mdrag)}px))`;
    mars[0].disabled = devGrid || k <= 0; mars[1].disabled = devGrid || k >= n - 1;
  }
  // (the filmstrip's little pictures are copies of the big ones)
  // (the next and the previous map peek in behind the frame, small and faded; hidden at the ends and for the maps a room hasn't got)
  const ghosts = [-1, 1].map(d => { const g = document.createElement('div'); g.className = 'mp-ghost ' + (d < 0 ? 'l' : 'r'); g.setAttribute('aria-hidden', 'true'); g.innerHTML = '<canvas width="384" height="240"></canvas>'; mhero.prepend(g); g.step = d; return g; });
  const layGhosts = () => { const vis = shownPl(), k = vis.indexOf(pi);
    for (const g of ghosts) { const j = vis[k + g.step], src = j === undefined || devGrid ? null : track.children[j] && track.children[j].firstElementChild; g.hidden = !src; g.dataset.id = src ? PLACES[j].id : '';
      if (src && src.width) { const c = g.firstElementChild, x = c.getContext('2d'); x.clearRect(0, 0, c.width, c.height); x.drawImage(src, 0, 0, c.width, c.height); } } };
  const thumbs = () => { layGhosts(); for (const b of mstrip.children) { const src = track.querySelector(`.scene[data-id="${b.dataset.id}"] canvas`), dst = b.firstElementChild;
    if (src && src.width) { const g = dst.getContext('2d'); g.clearRect(0, 0, dst.width, dst.height); g.drawImage(src, 0, 0, dst.width, dst.height); } } };
  function drawPlace() {
    if (!okPlace(pi)) pi = PLACES.findIndex((p, i) => okPlace(i));
    place = devGrid ? place : PLACES[pi].id;
    [...track.children].forEach((el, i) => { const on = i === pi && !devGrid, was = el.classList.contains('cur'); el.hidden = !okPlace(i); el.classList.toggle('cur', on); el.setAttribute('aria-pressed', on ? 'true' : 'false'); if (was !== on) artRedraw(el.firstElementChild); });
    [...mstrip.children].forEach((b, i) => { b.hidden = !okPlace(i); b.classList.toggle('on', i === pi && !devGrid); });
    const p = ALLPLACES.find(x => x.id === place), vis = shownPl(), ms = cardsFor(place, isMulti());
    $('#place-info').style.setProperty('--grows', Math.ceil(Math.max(...PLACES.flatMap(q => [cardsFor(q.id, false).length, cardsFor(q.id, true).length])) / 4));      // (the games list is always as tall as the map with the most games: the page never moves)
    msign.innerHTML = `<b>${p.name}</b><small>${devGrid ? 'DEVELOPER MODE' : `MAP ${vis.indexOf(pi) + 1} OF ${vis.length}`}</small>`;
    $('#place-info').innerHTML = `<p class="mp-pdesc">${plain(p.desc)}</p><div class="mp-games"><span class="glab">${ms.length} GAME${ms.length === 1 ? '' : 'S'} AT ${p.name}</span>`
      + `<ul>${ms.map(m => `<li data-id="${m.id}">${SHORT[m.id] || plain(m.name)}<small>${pcount(m.id, isMulti())}</small></li>`).join('')}</ul></div>`;
    if (!gameChoices(place).includes(mode)) mode = gameChoices(place)[0];
    mdrag = 0; layMap(); thumbs(); clearTimeout(drawPlace.t); drawPlace.t = setTimeout(thumbs, 700); artKick();
  }
  const setPlace = (i) => { if (devGrid || !okPlace(i)) return; if (i !== pi) { pi = i; drawPlace(); blip(500 + i * 60, 0.06); } else { mdrag = 0; layMap(); } };
  // (wrap: the headset's old floating menu goes round and round)
  const stepPlace = (d, wrap) => { const vis = shownPl(), k = vis.indexOf(pi), n = vis.length; setPlace(vis[wrap ? (k + d + n) % n : Math.max(0, Math.min(n - 1, k + d))]); };
  mapick.addEventListener('click', (e) => { const a = e.target.closest('.mp-ar'), t = e.target.closest('.mp-th'), s = e.target.closest('.scene');
    if (a) { if (!a.disabled) stepPlace(+a.dataset.d); }
    else if (t) setPlace(PLACES.findIndex(p => p.id === t.dataset.id));
    else if (s) { const i = PLACES.findIndex(p => p.id === s.dataset.id); if (i === pi) { blip(700, 0.06); artTap(s.firstElementChild); } else setPlace(i); } });
  track.addEventListener('keydown', (e) => { if ((e.key === 'Enter' || e.key === ' ') && e.target.closest('.scene')) { e.preventDefault(); e.target.closest('.scene').click(); } });
  swiper(mframe, (dx) => { mdrag = dx; layMap(); }, (d) => { mdrag = 0; if (d) stepPlace(d); layMap(); });
  let mwt = 0; mframe.addEventListener('wheel', (e) => { const d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : 0; if (!d) return; e.preventDefault(); const t = performance.now(); if (t - mwt < 260) return; mwt = t; stepPlace(Math.sign(d)); }, { passive: false });
  onArrows(mapick, (d) => stepPlace(d));
  // the framed picture: as big as the room left allows at 16:10, drawn at its real size on this screen
  function fitMap() { const W = mhero.clientWidth, H = mhero.clientHeight; if (!W || !H) return;
    // (a phone held upright: the picture is the page, nearly full width and as tall as the room allows, up to a little taller than square; the
    // scene is cropped at its sides to fit, see drawArt's cover. Anything wider keeps 16:10)
    const up = innerHeight > innerWidth * 1.15;
    const w = Math.floor(up ? Math.min(W * 0.9, 760) : Math.min(W * 0.78, (H - 16) * 1.6, 760)); if (w < 40) return;
    const h = up ? Math.max(Math.min(Math.round(w / 1.6), H - 12), Math.min(H - 12, Math.round(w * 1.15))) : Math.round(w / 1.6);
    mhero.style.setProperty('--fw', w + 'px'); mhero.style.setProperty('--fh', h + 'px');
    mframe.style.width = w + 'px'; mframe.style.height = h + 'px';
    const dpr = Math.min(window.devicePixelRatio || 1, 2), pw = Math.round(Math.min(1280, w * dpr)), ph = Math.round(pw * h / w);
    for (const v of track.querySelectorAll('canvas')) if (Math.abs(v.width - pw) > 8 || Math.abs(v.height - ph) > 8) { v.__cover = true; v.width = pw; v.height = ph; artRedraw(v); }
    thumbs(); }
  if (window.ResizeObserver) new ResizeObserver(fitMap).observe(mhero); else addEventListener('resize', fitMap);
  drawPlace();

  // ---------------------------------------------------------------- MODE: the title menu's game picker
  const menuPick = makePicker($('#mode-grid'), { room: mpOn, place: () => place, playing: () => null, getMode: () => mode, setMode: (id) => { mode = id; },
    canBots: () => !!(mp.net && mp.net.host), bots: () => (mp.RO ? mp.RO.roomOpts.botDiff : 'normal'),
    setBots: (v) => { if (!mp.RO || !mp.net || !mp.net.host) return; mp.RO.setOpts({ botDiff: v }); mp.net.send({ t: 'ropts', o: { ...mp.RO.roomOpts }, lock: mp.locked ? 1 : 0 }); } });
  function drawModes() {
    const ids = cardsFor(place, mpOn()).map(m => m.id), L = window.RSLocks.lockedOf(ids), open = ids.filter(i => !L.includes(i)); if (!open.includes(cardOf(mode))) mode = defVar(open[0]);
    menuPick.render();
  }
  window.addEventListener('rs-locks', () => { if (current === 'mode') drawModes(); });      // (the locks changed: a fresh list, or the host's came in)

  // ---------------------------------------------------------------- READY: summary and the countdown
  function drawReady() {
    const p = ALLPLACES.find(x => x.id === place), m = modeInfo(mode);
    $('#ready-place').innerHTML = `<canvas width="480" height="300" aria-hidden="true"></canvas><span class="lbl" data-ic="pin">PLACE</span><b>${p.name}</b>`;
    $('#ready-mode').innerHTML = `<canvas width="480" height="300" aria-hidden="true"></canvas><span class="lbl" data-ic="game">GAME MODE</span><b>${m.name}</b>`;
    if (window.__howto && window.__howto.drawArt) { window.__howto.drawArt($('#ready-place canvas'), 'place', place, { t: 1 }); window.__howto.drawArt($('#ready-mode canvas'), 'mode', cardOf(mode), { t: 1, v: mode }); }
    $('#ready-desc').textContent = m.desc;
  }

  // ---------------------------------------------------------------- SQUAD: meet everyone
  const roster = $('#roster');
  const MEET = [{ n: 'Ronnie', c: '#ffd400', a: '', t: 'The man himself', l: "I'm not fat, I'm just aerodynamically loaded. Pass the chips.", me: 'Plays: you, obviously' }].concat(SQUAD);   // (Ronnie first, at the top)
  roster.innerHTML = MEET.map((s, i) => `
    <div class="mate" data-i="${i}" style="--c:${s.c};animation-delay:${i * 0.04}s">
      <div class="face-badge"><img src="./assets/portraits/${s.img || s.n.toLowerCase()}.webp" alt="${s.n}" loading="lazy" draggable="false"></div><b>${s.n}</b>
      <div class="atk">${s.a} ${s.t}</div>
    </div>`).join('');
  const quote = $('#mate-quote');
  roster.addEventListener('click', (e) => {
    const c = e.target.closest('.mate'); if (!c) return;
    const s = MEET[+c.dataset.i];
    $$('.mate', roster).forEach(m => { m.classList.add('settled'); m.classList.toggle('talk', m === c); m.classList.toggle('sel', m === c); }); roster.classList.add('has-sel');   // (settled: don't replay the pop-in when the highlight goes)
    quote.innerHTML = `<b style="color:${s.c}">${s.n}:</b> "${s.l}"<br><span>${s.a} ${s.me || 'Attack: ' + s.t}</span>`;
    quote.classList.remove('on'); void quote.offsetWidth; quote.classList.add('on');
    blip(300 + (+c.dataset.i) * 40, 0.07, 'triangle', 0.08);
  });

  // ---------------------------------------------------------------- SOLO OR MULTIPLAYER
  // Multiplayer: pick who you are, then host (you choose the place and game for everyone) or join with a code
  // (you wait for the host, and go wherever they've picked).
  const CHARS = [{ id: 'ronnie', n: 'Ronnie', c: '#ffd400', a: '\uE000', t: 'The man himself', img: 'ronnie' }].concat(SQUAD.map(s => ({ id: s.id || (s.img || s.n.toLowerCase()).replace(/ /g, ''), n: s.n, c: s.c, a: s.a, t: s.t, img: s.img || s.n.toLowerCase() })));
  // (the id squad.js knows: Aidan O was saved as 'aidano' from 2.31.105, which nobody else could draw)
  let mpChar = 'ronnie'; try { mpChar = localStorage.getItem('rs_mp_char') || 'ronnie'; } catch (e) {}
  if (mpChar === 'aidano') mpChar = 'aidan'; if (!CHARS.some(c => c.id === mpChar)) mpChar = 'ronnie';
  const mp = window.ronnieMP = { role: null, net: null, picked: false, char: () => CHARS.find(c => c.id === mpChar) || CHARS[0] };
  $('#pick-solo').addEventListener('click', () => { mp.role = null; if (mp.net) { mp.net.leave(); mp.net = null; } $('#mp-code-chip').textContent = ''; drawPlace(); show('place'); });
  $('#pick-multi').addEventListener('click', () => pickFirst());      // (no name prompt: your username is your name; friends.js asks for one first if it's missing)
  const cgrid = $('#char-grid');
  cgrid.classList.add('has-sel');
  cgrid.innerHTML = CHARS.map((s, i) => `<div class="mate${s.id === mpChar ? ' sel' : ''}" data-id="${s.id}" style="--c:${s.c};animation-delay:${i * 0.03}s">
      <div class="face-badge">${s.img ? `<img src="./assets/portraits/${s.img}.webp" alt="${s.n}" draggable="false">` : '<span style="font-size:44px">\uE000</span>'}</div><b>${s.n}</b><div class="atk">${s.a} ${s.t}</div></div>`).join('');
  // picking who you are: chosen the moment your finger lifts (not on the browser's later "click", which a phone holds
  // back, and drops altogether if the page was still gliding from a scroll), the highlight first, the sound and saving after
  const pickChar = (c) => { if (!c || c.dataset.id === mpChar && c.classList.contains('sel')) return; mpChar = c.dataset.id;
    for (const m of cgrid.children) { m.classList.add('settled'); m.classList.toggle('sel', m === c); } cgrid.classList.add('has-sel');
    requestAnimationFrame(() => { try { localStorage.setItem('rs_mp_char', mpChar); } catch (er) {} blip(400, 0.07, 'triangle', 0.08); }); };
  let cDown = null;
  const unpress = () => { for (const m of cgrid.querySelectorAll('.press')) m.classList.toggle('press', false); };
  cgrid.addEventListener('pointerdown', (e) => { const c = e.target.closest('.mate'); cDown = c ? { c, x: e.clientX, y: e.clientY, id: e.pointerId } : null; if (c) c.classList.add('press'); });
  const cEnd = (e) => { const d = cDown; cDown = null; unpress(); if (!d || e.pointerId !== d.id || e.type !== 'pointerup') return;
    if (Math.hypot(e.clientX - d.x, e.clientY - d.y) < 14 && d.c.contains(document.elementFromPoint(e.clientX, e.clientY))) pickChar(d.c); };      // (a tap, not a scroll)
  cgrid.addEventListener('pointerup', cEnd); cgrid.addEventListener('pointercancel', cEnd);
  cgrid.addEventListener('click', (e) => pickChar(e.target.closest('.mate')));      // (keyboard, and anything without pointer events: a second go is ignored)
  $('#char-next').addEventListener('click', () => {
    mp.picked = true;      // (into a room only through here: who you are, picked every time)
    $('#mp-who').textContent = `You're playing as ${mp.char().n}`; show('mp');
    if (mp.pendingJoin) { mpStatus(`Joining room <b>${mp.pendingJoin}</b>…`); mp.pendingJoin = null; $('#mp-join2').click(); } });
  const mpStatus = (h) => { $('#mp-status2').innerHTML = h; };
  // your name in rooms is your USERNAME (picked once, js/friends.js; read fresh each time, so a change in settings carries into the next room).
  // Without one (friends off, no connection) it's your character's name; there's no name prompt here
  const nameOf = () => { let n = ''; try { n = (localStorage.getItem('rs_uname') || '').trim().slice(0, 16); } catch (e) {} return n || mp.char().n; };
  // into a room from outside the menus (a link, a friend's JOIN, an invite): WHO ARE YOU?
  const pickFirst = () => { $('#char-hello').textContent = `Hi ${nameOf().toUpperCase()}! Who are you playing as? (They won't be in the game as well)`; show('mpchar'); };
  const esc = (t) => String(t).replace(/[<>&"]/g, '');
  // who's the host is the room's word (net.host), nothing else: it moves when the host leaves or hands it over, and the
  // lobby's buttons, START and the game that loads follow it (a guest left holding it once couldn't start anything)
  const amHost = () => !!(mp.net && mp.net.host);
  // MULTIPLAYER: the host can't start until everyone's pressed READY. Returns true while it's locked
  function goGate() {
    const g = $('#go'), w = $('#go-wait'); if (!g) return false;
    const host = amHost();
    const waiting = host ? [...mp.net.players.values()].filter(p => !p.ready) : [];
    g.classList.toggle('wait', waiting.length > 0);
    g.textContent = !host ? "LET'S EAT \uE051" : waiting.length ? `WAITING FOR ${waiting.length} TO READY UP` : 'START FOR EVERYONE \uE051';
    if (w) w.textContent = waiting.length ? 'Not ready yet: ' + waiting.map(p => p.name || 'someone').join(', ') + '. They tap I\'M READY in the room.' : '';
    return waiting.length > 0;
  }
  // the room: everyone in it, their name and who they're playing as; a free slot for each space left
  const lobby = () => {
    if (!mp.net) return;
    const boss0 = amHost();
    const me = { name: nameOf(), char: mpChar, host: mp.net.host, me: true, ready: mp.ready };
    const ps = [me, ...mp.net.players.values()];
    $('#room-code').textContent = mp.net.code; $('#room-url').textContent = inviteURL();
    const seen = mp.seenCards || (mp.seenCards = new Set()), key = (p) => p.me ? 'me' : String(p.id);
    // (each player's own colour (js/pcolors.js), not their character's: a room can be twelve Aidans, 2.31.283)
    const PC = window.RSPcol, colOf = (p) => (PC && PC.pcolOf(mp.net, p.me ? 'me' : p.id)) || (CHARS.find(x => x.id === p.char) || CHARS[0]).c;
    const html = ps.map(p => { const c = CHARS.find(x => x.id === p.char) || CHARS[0], pc = colOf(p);
      return `<div class="rp${p.ready ? ' isready' : ''}${seen.has(key(p)) ? ' seen' : ''}" style="--c:${pc}" data-pcol="${pc}" data-pid="${p.me ? '' : esc(p.id || '')}">${p.ready ? '<span class="rdy">\uE04A</span>' : ''}${!p.me && boss0 ? `<button class="kick" data-kick="${esc(p.id || '')}" aria-label="Remove ${esc(p.name || 'player')}">\uE04C</button>` : ''}${c.img ? `<img src="./assets/portraits/${c.img}.webp" alt="">` : '<div class="em">\uE000</div>'}<b style="color:${pc}">${esc(p.name || '...')}</b><small>as ${c.n}</small>${p.host ? '<span class="tag">HOST</span>' : ''}${p.me ? '<span class="tag me">YOU</span>' : ''}</div>`; }).join('')
      + Array.from({ length: Math.max(0, Math.min(mp.net.max || 20, mp.RO ? mp.RO.optNum('max') : 20) - ps.length) }, () => '<div class="rp empty"><div class="em" data-ic="plus"></div><small>free space</small></div>').join('');      // (all twelve places shown, not six then more as people came in)
    // (only redrawn when something's changed, and only someone new pops in: redrawing restarted every card's pop-in, so they flickered out on each message)
    $('#room-players').classList.toggle('many', Math.max(ps.length, Math.min(mp.net.max || 20, mp.RO ? mp.RO.optNum('max') : 20)) > 12);      // (more than twelve places: smaller cards, four a row on a phone)
    const pe = $('#room-players'); if (pe._html !== html) { pe._html = html; pe.innerHTML = html; }
    ps.forEach(p => seen.add(key(p)));
    try { if (window.__fakes) drawFakes(); } catch (e) {}      // (the dev room's count of fake players, kept right)
    const RO = mp.RO, max = RO ? Math.min(mp.net.max || 20, RO.optNum('max')) : (mp.net.max || 20), nReady = ps.filter(p => p.ready || p.host).length;      // (the host starts the game, so they count as ready)
    $('#room-count').textContent = `${ps.length} / ${max} PLAYERS · ${nReady} READY${mp.locked ? ' · LOCKED' : ''}`;
    $('#room-count').classList.toggle('notall', nReady < ps.length);
    // who's ready and who isn't (the button at the top opens it): the ones holding everyone up first
    const isR = (p) => !!(p.ready || p.host), order = [...ps].sort((a, b) => (isR(a) ? 1 : 0) - (isR(b) ? 1 : 0));
    $('#room-who-list').innerHTML = order.map(p => { const c = CHARS.find(x => x.id === p.char) || CHARS[0]; return `<div class="rw ${isR(p) ? 'ok' : 'no'}"><img src="./assets/portraits/${c.img || 'ronnie'}.webp" alt="">${PC ? PC.pcolDot(mp.net, p.me ? 'me' : p.id) : ''}${esc(p.name || 'Someone')}${p.me ? ' (YOU)' : ''}${p.host ? ' \uE066' : ''}<span class="st">${p.host ? '\uE066 STARTS IT' : p.ready ? '\uE04A READY' : '\uE00B NOT READY'}</span></div>`; }).join('');
    goGate();
    drawRoomOpts(boss0);
    const rb = $('#room-ready'); rb.style.display = boss0 ? 'none' : ''; rb.classList.toggle('on', !!mp.ready); rb.textContent = mp.ready ? 'READY! (TAP TO UNDO)' : 'I\'M READY'; rb.dataset.ic = mp.ready ? 'ready' : 'hand';      // (the host doesn't ready up: they press START)
    const boss = boss0;
    $('#room-go').style.display = boss ? '' : 'none';
    $('#room-msg').textContent = boss ? (ps.length > 1 ? (nReady >= ps.length ? 'Everyone\'s ready! Choose the game, then START.' : `Waiting for ${ps.length - nReady} to ready up. You can choose the game now: START unlocks when everyone's ready.`) : 'Invite your mates (or tell them the code). Start when everyone\'s in.') : 'Waiting for the host to choose the game…';
  };
  // THIS TAB IS IN A ROOM (2.31.292, the owner's iPhone put out of a room as its game finished loading): kept up to date in
  // the tab's own storage (rs_inroom), so a page that's closed on us and loaded again (an iPhone out of memory: Safari loads
  // it again at its plain address, on the title) goes straight back into the room, and behind the loading screen into its
  // game (index.html, then the boot below). Gone when you leave the room on purpose
  const markRoom = (o) => { try { const n = mp.net; if (n && n.code && n.wanted) sessionStorage.setItem('rs_inroom', JSON.stringify({ code: n.code, host: !!n.host, t: Date.now(), ...o })); } catch (e) {} };
  const unmarkRoom = () => { try { sessionStorage.removeItem('rs_inroom'); } catch (e) {} };
  // (the loading screen as it is now: to put it straight back up as a new page opens)
  const lsLook = () => { const cs = document.getElementById('loadscreen').style; return { label: $('#ls-place').textContent, hint: $('#ls-hint').textContent, ac: cs.getPropertyValue('--ac'), ac2: cs.getPropertyValue('--ac2'), bg: cs.getPropertyValue('--lsbg') }; };
  async function mpConnect(code) {
    const { Net, RELAY } = await import('./net.js');
    if (mp.net) mp.net.leave();
    const net = mp.net = new Net(); net.char = mpChar;
    { const leave0 = net.leave.bind(net); net.leave = () => { unmarkRoom(); return leave0(); }; }      // (out of the room on purpose)
    const relay = window.__relay || RELAY;
    mp.RO = mp.RO || await import('./roomopts.js');      // (fetched BEFORE connecting: while it loaded, the host's "we're playing X" could arrive with nobody listening, and a guest sat on "waiting for the host" for ever)
    // a guest hears which game to load (the host starting one, or one already going when you join or come back): one
    // handler from the moment the line's open, so it can't be missed
    net.on.setup = (m, p) => { if (net.host || !p || !(p.host || String(p.id) === String(net.hostId)) || window.__setupSeen || !m || typeof m.place !== 'string' || typeof m.mode !== 'string' || !ALLPLACES.some(x => x.id === m.place) || !modeInfo(m.mode)) return; window.__setupSeen = true; window.__setupWarm = m.warm === undefined ? null : !!m.warm; /* (from a game already going: whether it is still the warm-up) */ place = m.place; mode = m.mode; const rm = $('#room-msg'); if (rm) rm.textContent = 'Off we go!'; window.__menuIntro(() => window.__menuGo(true)); };
    const w = await net.connect(code, nameOf(), relay);
    // everyone says who they're playing as; a new arrival gets told by everyone already in
    const hi = (to) => net.send({ t: 'hi', to, name: nameOf(), char: mpChar, v: window.GAME_BUILD, ...(window.RSFriends ? window.RSFriends.hiInfo() : {}) });      // (fc/fu/fp: your friends id, username and picture, for the lobby's ADD FRIEND: js/friends.js)
    const vNum = (v) => String(v || '0').split('.').map(Number).reduce((a, n) => a * 1000 + (n || 0), 0);
    net.on.hi = (m, p) => { if (p) { p.char = m.char; p.name = m.name; if (window.RSFriends) window.RSFriends.fromHi(p, m); } lobby();
      // a mate on a newer version: this copy updates too, so you both see the same things. Behind the loading screen when
      // the next game starts (menu.js updateNow), straight back into this room: never in the middle of the lobby (2.31.261)
      if (m.v && vNum(m.v) > vNum(window.GAME_BUILD) && !window.__updateReady) { window.__updateReady = String(m.v); mpStatus('Your mate has a newer version: yours updates when the game starts.'); } };
    mp.RO.resetOpts(); mp.ready = false; mp.locked = false; mp.seenCards = new Set(); roomChat.length = 0; drawChat(); roomUnread = 0; drawBadge();
    const isBoss = () => !!net.host;
    const sendOpts = (to) => net.send(to ? { t: 'ropts', to, o: { ...mp.RO.roomOpts }, lock: mp.locked ? 1 : 0 } : { t: 'ropts', o: { ...mp.RO.roomOpts }, lock: mp.locked ? 1 : 0 });      // (the room only reads "to" near the start)
    net.on.join = (m) => { hi(m.id); if (isBoss()) { const n = net.players.size + 1, max = Math.min(net.max || 20, mp.RO.optNum('max'));
        if (mp.locked || n > max) { net.send({ t: 'kick', to: m.id, why: mp.locked ? 'locked' : 'full' }); } else { sendOpts(m.id); if (mp.ready) net.send({ t: 'ready', r: 1, to: m.id }); } }
      else if (mp.ready) net.send({ t: 'ready', r: 1, to: m.id });
      sysChat(`${(m.name || 'Someone')} joined`); sndUI('join'); lobby(); };
    net.on.leave = (m) => { sysChat('Someone left'); sndUI('leave'); lobby(); }; net.on.host = (m) => { if (mp.role) mp.role = net.host ? 'host' : 'join'; if (net.host && m && m.from && m.why === 'left') mp.gotHostFrom = { id: m.from, at: Date.now() }; lobby(); if (isBoss()) sendOpts(); };
    // (the host back from a game: their page reloads into the lobby, and while it does the room hands hosting on. If whoever it
    // went to is in the lobby too, they hand it straight back, so the host is still the host)
    net.on.hostBack = (m, p) => { const g = mp.gotHostFrom; if (!net.host || !p || !g || String(g.id) !== String(p.id) || Date.now() - g.at > 120000) return; mp.gotHostFrom = null; net.send({ t: 'giveHost', to: p.id }); };
    // the lobby: ready ticks, the host's room options, chat, the host removing someone (only the host's word counts)
    net.on.pcol = () => lobby();      // (the host's colours for everyone)
    net.on.ready = (m, p) => { if (p) { p.ready = !!m.r; if (m.r) sndUI('ready'); lobby(); } };
    net.on.ropts = (m, p) => { if (!p || !p.host) return; mp.RO.setOpts(m.o); mp.locked = !!m.lock; lobby(); };
    net.on.kick = (m, p) => { if (!p || !p.host || (m.to && m.to !== net.id)) return; const why = m.why === 'locked' ? 'The host has locked the room.' : m.why === 'full' ? 'The room is full.' : 'The host removed you from the room.';
      try { localStorage.removeItem('rs_mp_last'); } catch (e) {} net.leave(); mp.net = null; mp.role = null; $('#mp-code-chip').textContent = ''; show('mp', -1); mpStatus(why); sndUI('kick'); };
    // (the line's gone for good: this room's open on another tab or device, or getting back in failed for three minutes)
    net.on.gone = (why) => { if (mp.net !== net) return; unmarkRoom(); mp.net = null; mp.role = null; $('#mp-code-chip').textContent = ''; show('mp', -1);
      mpStatus(why === 'replaced' ? "You're in this room on another tab or device, so you've left it here." : "Lost the connection to the room. Check your internet, then join again."); sndUI('leave'); };
    net.on.chat = (m, p) => { const st = document.getElementById('start'); if (!st || st.classList.contains('gone')) return; addChat(p ? p.name : 'Someone', String(m.s || '').slice(0, 90)); };      // (in the menus: on the room screen or choosing the game; in the game it's the game's own chat)
    clearInterval(mp.askT); mp.askT = setInterval(() => { if (mp.net !== net) { clearInterval(mp.askT); return; } markRoom(going ? { g: 1, ...(mp.gameInfo || {}) } : { g: 0 }); if (!net.connected) return; if (!isBoss() && !window.__setupSeen && document.querySelector('.screen.on[data-s="room"]')) net.send({ t: 'whatgame' }); }, 3000);      // (a guest waiting in the room keeps asking: a host already playing answers with the game, so nobody's left on "waiting" by a lost message)
    hi(); try { localStorage.setItem('rs_mp_last', JSON.stringify({ code, t: Date.now() })); } catch (e) {}      // (for the REJOIN button, if this page gets closed)
    markRoom({ g: 0 });
    return w;
  }
  $('#mp-host2').addEventListener('click', async () => {
    const { newCode } = await import('./net.js'); let code = newCode();
    mpStatus('Setting up your room…');
    // (a new code that turns out to be someone else's room, with people in it: another code. It used to go in as its "host"
    // with the host's buttons, while the room's real host ran the game)
    try { let w = await mpConnect(code); for (let k = 0; k < 4 && !w.host; k++) { code = newCode(); w = await mpConnect(code); } if (!w.host) throw new Error('no free room');
      mp.role = 'host'; $('#mp-code-chip').textContent = `ROOM ${code}`; mpStatus(''); show('room'); lobby();
    } catch (e) { mpStatus("Couldn't connect. Check your internet and try again."); }
  });
  $('#room-go').addEventListener('click', () => { drawPlace(); show('place'); });
  // ---- the lobby extras
  const roomChat = [];
  const drawChat = () => { const el = $('#room-chat-log'); if (!el) return; el.innerHTML = roomChat.map(c => c.sys ? `<p class="sys">${esc(c.s)}</p>` : `<p><b>${esc(c.who)}:</b> ${esc(c.s)}</p>`).join('') || '<p class="sys">Chat to the room while you wait…</p>'; el.scrollTop = el.scrollHeight; };
  const addChat = (who, s2, mine) => { if (!s2) return; roomChat.push({ who, s: s2 }); if (roomChat.length > 40) roomChat.shift(); drawChat(); if (!mine && !$('#room-chat').classList.contains('open')) { roomUnread++; drawBadge(); } blip(700, 0.04, 'triangle', 0.05); };
  const sysChat = (s2) => { roomChat.push({ sys: 1, s: s2 }); if (roomChat.length > 40) roomChat.shift(); drawChat(); };
  const sendChat = () => { const i = $('#room-chat-in'), t = (i.value || '').trim().slice(0, 90); if (!t || !mp.net) return; mp.net.send({ t: 'chat', s: t }); addChat(nameOf(), t, true); i.value = ''; };
  $('#room-chat-send').addEventListener('click', sendChat); $('#room-chat-in').addEventListener('keydown', (e) => { if (e.key === 'Enter') sendChat(); });
  $('#room-ready').addEventListener('click', () => { if (!mp.net) return; mp.ready = !mp.ready; mp.net.send({ t: 'ready', r: mp.ready ? 1 : 0 }); if (mp.ready) sndUI('ready'); else blip(500, 0.08); lobby(); });
  // the lobby's own sounds (audio.js: joining, leaving, ready, being removed)
  const sndUI = (n) => { import('./audio.js').then(A => { try { A.initAudio(); A.sfx(n, null, 0.7); } catch (e) {} }).catch(() => {}); };
  $('#room-players').addEventListener('click', (e) => { const k = e.target.closest('[data-kick]'); if (!k || !mp.net) return; const p = mp.net.players.get(k.dataset.kick) || [...mp.net.players.values()].find(x => String(x.id) === k.dataset.kick);
    if (!p || !confirm(`Remove ${p.name || 'this player'} from the room?`)) return; mp.net.send({ t: 'kick', to: p.id, why: 'kick' }); sysChat(`${p.name || 'A player'} was removed`); });
  // the host's room options (everyone else sees them, greyed)
  const drawRoomOpts = (boss) => { const el = $('#room-opts'), RO = mp.RO, ob = $('#room-opts-btn'); if (!el || !RO) return;
    ob.hidden = !boss; if (!boss) { if (el.classList.contains('open')) closeSheets(); el.innerHTML = ''; return; }      // (only the host sees the room's options)
    el.innerHTML = `<div class="sh-head"><b data-ic="gear">ROOM OPTIONS</b><button type="button" class="sh-close" data-close="opts" data-ic="close">CLOSE</button></div>` + RO.OPT_DEFS.map(d => `${d.imp && d.k === RO.OPT_DEFS.find(x => x.imp).k ? '<h5>\uE019 FOR IMPOSTER</h5>' : ''}<div class="ro"><span>${d.ico} ${d.imp ? d.name.replace('IMPOSTER: ', '') : d.name}</span><div class="seg">${d.vals.map(v => `<button type="button" data-ok="${d.k}" data-ov="${v[0]}" class="${RO.roomOpts[d.k] === v[0] ? 'on' : ''}"${boss ? '' : ' disabled'}>${v[1]}</button>`).join('')}</div></div>`).join('')
      + (boss ? `<button type="button" class="lock${mp.locked ? ' on' : ''}" data-lock="1">${mp.locked ? 'ROOM LOCKED: NOBODY ELSE CAN JOIN' : 'ROOM OPEN: TAP TO LOCK IT'}</button>` : '') + `<p class="note">Options count in this room's games. Playing on your own is always the normal game.</p>`; };
  const sheets = () => [[$('#room-opts-btn'), $('#room-opts')], [$('#room-chat-btn'), $('#room-chat')], [$('#room-count'), $('#room-who')]];
  const toggle = (btn, el, on) => { on = on === undefined ? !el.classList.contains('open') : on;
    for (const [b2, e2] of sheets()) if (e2 !== el && e2.classList.contains('open')) { e2.classList.remove('open'); b2.setAttribute('aria-expanded', 'false'); }      // (one at a time)
    el.classList.toggle('open', on); btn.setAttribute('aria-expanded', on ? 'true' : 'false'); $('#room-sheet-bg').classList.toggle('on', sheets().some(([, e2]) => e2.classList.contains('open'))); return on; };
  const closeSheets = () => { for (const [b2, e2] of sheets()) { e2.classList.remove('open'); b2.setAttribute('aria-expanded', 'false'); } $('#room-sheet-bg').classList.remove('on'); };
  $('#room-sheet-bg').addEventListener('click', closeSheets);
  $('#room-chat').addEventListener('click', (e) => { if (e.target.closest('[data-close]')) closeSheets(); });
  $('#room-who').addEventListener('click', (e) => { if (e.target.closest('[data-close]')) closeSheets(); });
  $('#room-count').addEventListener('click', () => { toggle($('#room-count'), $('#room-who')); blip(600, 0.05); });
  $('#room-opts-btn').addEventListener('click', () => { toggle($('#room-opts-btn'), $('#room-opts')); blip(600, 0.05); });
  $('#room-chat-btn').addEventListener('click', () => { if (toggle($('#room-chat-btn'), $('#room-chat'))) { roomUnread = 0; drawBadge(); const l = $('#room-chat-log'); l.scrollTop = l.scrollHeight; } blip(600, 0.05); });
  let roomUnread = 0; const drawBadge = () => { const b = $('#room-chat-badge'); b.hidden = !roomUnread; b.textContent = roomUnread > 9 ? '9+' : String(roomUnread); };
  $('#room-opts').addEventListener('click', (e) => { if (e.target.closest('[data-close]')) { closeSheets(); return; } const b = e.target.closest('button'); if (!b || b.disabled || !mp.net || !mp.RO) return;
    if (b.dataset.lock) mp.locked = !mp.locked; else mp.RO.setOpts({ [b.dataset.ok]: b.dataset.ov });
    mp.net.send({ t: 'ropts', o: { ...mp.RO.roomOpts }, lock: mp.locked ? 1 : 0 }); blip(820, 0.05); lobby(); });
  // INVITE: a link straight into this room (the phone's share sheet, or copied)
  const inviteURL = () => `${location.origin}${location.pathname}?join=${encodeURIComponent(mp.net ? mp.net.code : '')}`;
  const linkMsg = (t) => { const m = $('#room-link-msg'); m.textContent = t; clearTimeout(m._t); m._t = setTimeout(() => { m.textContent = ''; }, 4000); };
  const copyLink = async () => { const u = inviteURL(); try { await navigator.clipboard.writeText(u); linkMsg('Link copied! Paste it to your mates.'); } catch (e) { const t = document.createElement('textarea'); t.value = u; document.body.appendChild(t); t.select(); let ok = false; try { ok = document.execCommand('copy'); } catch (er) {} t.remove(); linkMsg(ok ? 'Link copied! Paste it to your mates.' : u); } };
  $('#room-copy').addEventListener('click', copyLink);
  $('#room-share').addEventListener('click', async () => { if (!mp.net) return; const u = inviteURL();
    if (navigator.share) { try { await navigator.share({ title: 'Ronnie Simulator', text: `Come and eat with me! Room ${mp.net.code}`, url: u }); linkMsg('Invite sent!'); return; } catch (e) { if (e && e.name === 'AbortError') return; } }
    copyLink(); });
  $('#room-leave').addEventListener('click', () => { closeSheets(); try { localStorage.removeItem('rs_mp_last'); sessionStorage.removeItem('rs_fakes'); } catch (e) {} if (window.__fakes) { window.__fakes.stop(); window.__fakes = null; drawFakes(); } if (mp.net) mp.net.leave(); mp.net = null; mp.role = null; $('#mp-code-chip').textContent = ''; show('mp', -1); });
  $('#mp-code2').addEventListener('input', (e) => { e.target.value = e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''); });
  $('#mp-join2').addEventListener('click', async () => {
    const code = ($('#mp-code2').value || '').toUpperCase().trim();
    if (!/^[A-Z0-9]{4}$/.test(code)) { mpStatus('Type the 4-letter code your mate gave you.'); return; }
    if (!mp.picked) { mp.pendingJoin = code; pickFirst(); return; }      // (never into a room without picking who you are)
    mpStatus('Connecting…');
    try { const w = await mpConnect(code); mp.role = 'join';
      if (w.host) { mpStatus(`Nobody's in room <b>${code}</b> yet. Check the code with your mate.`); mp.net.leave(); mp.net = null; mp.role = null; lobby(); return; }
      mpStatus(''); show('room'); lobby();
    } catch (e) { mpStatus(e && e.why === 'full' ? `Room <b>${code}</b> is full: ${(mp.net && mp.net.max) || 20} players are already in it.` : e && /full/.test(e.message) ? `Couldn't get into room <b>${code}</b>: it's full (${(mp.net && mp.net.max) || 20} players), or it couldn't be reached.` : "Couldn't connect. Check your internet and try again."); }      // (the 13th: told the room's full, not to check their internet)
  });

  // back to the lobby after a game (?lobby=CODE): straight back into the same room, as the same name and character
  // straight back into a room: after an update (?lobby=CODE), or the REJOIN button (a phone that closed the page, or
  // dropped out of the game). The room knows this device: name, score and progress come back
  const rejoin = async (code) => {
    // (whoever was the host is still the host: the room hands "host" on to someone else while their page reloads)
    let was = false; try { was = sessionStorage.getItem('rs_was_host') === '1'; } catch (e) {}
    // (back in behind the loading screen (menu.js updateNow): it stays up until the game starts; if it never does, the room)
    const sm = window.__seamless, lsOff = () => { if (!going) { const ls = document.getElementById('loadscreen'); if (ls) ls.classList.remove('on'); window.__seamless = null; } };
    if (sm) setTimeout(lsOff, 45000);
    try { const w = await mpConnect(code), net = mp.net; mp.role = w.host ? 'host' : 'join'; $('#mp-code-chip').textContent = `ROOM ${code}`; show('room'); lobby();
      // (hosting went to someone else while this page reloaded: ask for it back, for a little while, until whoever has it is
      // in the lobby to hand it over. Never just acting as the host: two hosts in one room each started their own game)
      if (was && !w.host) { let n = 0; const ask = () => { if (mp.net !== net || net.host || window.__setupSeen || ++n > 40) return; net.send({ t: 'hostBack' }); setTimeout(ask, 3000); }; ask(); }
      // (the host's page updated as it started a game (updateNow): once it's the host again, that game starts, for everyone)
      let ag = null; try { ag = JSON.parse(sessionStorage.getItem('rs_autogo') || 'null'); sessionStorage.removeItem('rs_autogo'); } catch (e) {}
      if (ag && was && Date.now() - ag.t < 120000 && typeof ag.place === 'string' && typeof ag.mode === 'string') { let n = 0; const tryGo = () => { if (mp.net !== net || window.__setupSeen || window.__gameOn || ++n > 120) return;
        if (!net.host) { setTimeout(tryGo, 500); return; } place = ag.place; mode = ag.mode; window.__menuGo && window.__menuGo(true); }; setTimeout(tryGo, 600); }
      const ft = fakesSaved(); if (ft && ft.code === code && ft.n > 0) startFakes(code, ft.n);      // (a developer's test room: its fake players come back too)
    } catch (e) { unmarkRoom(); lsOff(); show('mp'); mpStatus("Couldn't get back into the room. Check your internet and try again."); }
  };
  // ---- DEVELOPER MODE'S TEST ROOM: fake players (fakeplayers.js) in a real room, so every mode can be tried with a
  // crowd on your own. Opened from the dev panel (?devmp=N); kept for this tab's session, so they come back after each game
  const fakesSaved = () => { try { return JSON.parse(sessionStorage.getItem('rs_fakes') || 'null'); } catch (e) { return null; } };
  const saveFakes = () => { try { const f = window.__fakes; if (f && f.code) sessionStorage.setItem('rs_fakes', JSON.stringify({ code: f.code, n: f.bots.length, pids: f.pids() })); else sessionStorage.removeItem('rs_fakes'); } catch (e) {} };
  async function startFakes(code, n) {
    const m = await import('./fakeplayers.js'), ft = fakesSaved();
    if (window.__fakes) window.__fakes.stop();
    window.__fakes = m.startFakePlayers(code, n, window.__relay || undefined, ft && ft.code === code ? ft.pids || [] : []);
    saveFakes(); drawFakes();
  }
  const drawFakes = () => { const el = $('#room-fakes'); if (!el) return; const f = window.__fakes; el.hidden = !f;
    // (the phone closed the game last time? what it was doing then, for whoever's testing: it's in the crash report too)
    { const lk = $('#room-lastkill'); let k = null; try { k = JSON.parse(localStorage.getItem('rs_lastkill') || 'null'); } catch (e) {}
      if (lk) { const fresh = k && Date.now() - k.at < 6 * 3600 * 1000; lk.hidden = !f || !fresh;
        if (f && fresh) lk.innerHTML = `<b>\uE05A LAST TIME YOUR PHONE CLOSED THE GAME</b><br>while: ${String(k.st || 'unknown').replace(/</g, '')}${k.p ? ' · ' + k.p : ''}${k.md ? ' · ' + k.md : ''}${k.fk ? ' · ' + k.fk + ' fake players' : ''}${k.mem ? ' · ' + k.mem + 'MB' : ''} · v${String(k.v || '?').replace(/</g, '')}`; } }
    if (f) el.querySelector(':scope > b').textContent = f.bots.length; };
  $('#room-fakes').addEventListener('click', (e) => { const b = e.target.closest('button'); const f = window.__fakes; if (!b || !f) return;
    if (b.dataset.f === 'x') { f.stop(); window.__fakes = null; try { sessionStorage.removeItem('rs_fakes'); } catch (er) {} drawFakes(); return; }
    f.set(f.bots.length + (+b.dataset.f)); saveFakes(); drawFakes(); blip(700, 0.04); });
  // (the dev panel's MULTIPLAYER TEST: host a new room and fill it)
  { let req = null, ok = false; try { req = JSON.parse(sessionStorage.getItem('rs_devmp_req') || 'null'); ok = sessionStorage.getItem('rs_devmp_ok') === '1'; } catch (e) {}
    // (asked for in the address, or in this tab's storage in the last two minutes: the address can be lost on the way,
    // by an update reload or an old copy of the page, and you'd just have landed on the title screen)
    const n = Math.min(19, +(q.get('devmp') || 0) || (req && Date.now() - req.t < 120000 ? +req.n || 0 : 0));
    // (the request stays in the tab, and the address keeps ?devmp, until the room's really open: the update check can reload
    // the page into a newer version part-way through setting up, and that reload used to land on the title screen)
    const open = async () => {
      show('mp'); mpStatus(`\uE027 Setting up a test room with ${n} fake player${n === 1 ? '' : 's'}…`);
      try { const { newCode } = await import('./net.js'); const code = newCode();
        await mpConnect(code); mp.role = 'host'; $('#mp-code-chip').textContent = `ROOM ${code}`; mpStatus(''); show('room'); lobby();
        try { sessionStorage.removeItem('rs_devmp_req'); history.replaceState(null, '', location.pathname); } catch (e) {}
        try { sessionStorage.removeItem('rs_fakes'); } catch (e) {} await startFakes(code, n);
      } catch (e) { console.warn('test room', e); try { window.__crash && window.__crash('caught', e, { where: 'dev test room' }); } catch (er) {}
        show('mp'); mpStatus(`Couldn't set up the test room (${String(e && e.message || e).slice(0, 80)}). <button type="button" id="devmp-retry" class="midbtn">\uE006 TRY AGAIN</button>`);
        const rb = document.getElementById('devmp-retry'); if (rb) rb.addEventListener('click', () => open()); } };
    if (n > 0 && ok) { window.__devmpOpening = true; setTimeout(open, 0); } }
  // ---- THE PHONE'S BACK (2.31.261: the game stays on its page, like an app). One spare step in the page's history (put
  // there with your first tap, and again after each use): in a game, the pause menu (main.js __gameBack); in the menus, an
  // open panel closes, or the screen's own BACK; on the title it's the browser's back, as normal (out of the game)
  {
    let armed = false;
    const arm = () => { if (armed) return; armed = true; try { history.pushState({ rs: 1 }, ''); } catch (e) {} };
    addEventListener('pointerdown', arm, { capture: true }); addEventListener('keydown', arm, { capture: true });
    addEventListener('popstate', (e) => {
      if (e.state && e.state.rs) { armed = true; return; }      // (forward onto it again)
      armed = false;
      if (going && !start.classList.contains('gone')) { arm(); return; }      // (loading: nothing)
      if (start.classList.contains('gone')) { try { if (window.__gameBack) window.__gameBack(); } catch (er) { console.warn('back', er); } arm(); return; }
      const fr = document.getElementById('fr-modal') || document.getElementById('fr-notes');
      if (fr && window.RSFriends) { try { window.RSFriends.close(); const n = document.getElementById('fr-notes'); if (n) n.remove(); } catch (er) {} arm(); return; }
      if (sheets().some(([, el]) => el && el.classList.contains('open'))) { closeSheets(); arm(); return; }
      if (current === 'title') { try { history.back(); } catch (er) {} return; }
      if (current !== 'room') { const b = $(`.screen[data-s="${current}"] .backbtn[data-back]`); if (b) b.click(); }
      arm();
    });
  }
  // FRIENDS' JOIN (friends.js): into a mate's room on this page, out of any game or room you're in first (2.31.261: it
  // loaded the page again with ?join=)
  window.__menuJoin = (code) => {
    if (!/^[A-Z0-9]{4}$/.test(code || '')) return;
    if (start.classList.contains('gone') && window.__gameExit) window.__gameExit('title', { leaveRoom: true });
    else if (mp.net) { try { sessionStorage.removeItem('rs_fakes'); } catch (e) {} if (window.__fakes) { window.__fakes.stop(); window.__fakes = null; drawFakes(); } mp.net.leave(); mp.net = null; mp.role = null; $('#mp-code-chip').textContent = ''; }
    closeSheets(); $('#mp-code2').value = code; mp.pendingJoin = code; pickFirst();
  };
  // an invite link (?join=CODE): straight into that room (after your name and who you're playing as, if it's your first time)
  const joinCode = (q.get('join') || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4);
  if (joinCode.length === 4 && !q.get('lobby') && !q.get('go')) setTimeout(() => { try { history.replaceState(null, '', location.pathname); } catch (e) {}
    $('#mp-code2').value = joinCode; mp.pendingJoin = joinCode;
    pickFirst(); }, 700);      // (a friend's JOIN, an invite, a link: who you're playing as first, every time)
  if (q.get('lobby')) setTimeout(() => { const code = q.get('lobby').toUpperCase().slice(0, 6); try { history.replaceState(null, '', location.pathname); } catch (e) {} rejoin(code); }, 600);
  // (this tab was in a room when its page closed on it (index.html __autoRejoin): straight back in, as the REJOIN button
  // would. The host's page asks for hosting back, and starts the game it was in again for everyone, as after an update)
  else if (window.__autoRejoin && window.__autoRejoin.code) setTimeout(() => { const r = window.__autoRejoin, code = String(r.code).toUpperCase().slice(0, 6);
      try { sessionStorage.setItem('rs_was_host', r.host ? '1' : ''); if (r.host && r.g && r.place && r.mode) sessionStorage.setItem('rs_autogo', JSON.stringify({ place: r.place, mode: r.mode, t: Date.now() })); } catch (e) {}
      if (!window.__seamless) { mpStatus('Getting you back in…'); show('mp'); } rejoin(code); }, 600);
  else { let last = null; try { last = JSON.parse(localStorage.getItem('rs_mp_last') || 'null'); } catch (e) {}
    if (last && last.code && Date.now() - last.t < 30 * 60000) { const b = $('#rejoin-btn'); b.hidden = false; b.querySelector('b').textContent = last.code;
      b.addEventListener('click', () => { b.hidden = true; mpStatus('Getting you back in…'); show('mp'); rejoin(last.code); }); } }
  // ---- THE GAME CLOSED ON YOU: if the phone shut the game (or it hit an error) in the last 15 minutes, the title screen
  // says what it was doing, so it can be told to whoever's fixing it (crash.js keeps rs_lastkill and rs_lasterr)
  if (!quick && !q.get('lobby')) { const get = (k) => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } };
    const fresh = (o) => o && o.at && Date.now() - o.at < 15 * 60000, kill = get('rs_lastkill'), err = get('rs_lasterr'), clean = (t) => String(t || '').replace(/[<>&]/g, '').slice(0, 160);
    if (fresh(kill) || fresh(err)) { const box = document.createElement('div'); box.id = 'last-close';
      // a small yellow circle (a red count in its corner) in the corner row, left of the last button there (cog, trophy,
      // FRIENDS: it sat right on FRIENDS once that came in); tap it for the details, or the circle again folds them away, CLEAR gets rid of it
      box.style.cssText = 'position:absolute;top:calc(max(12px, env(safe-area-inset-top)) + 5px);right:calc(max(12px, env(safe-area-inset-right)) + 160px);z-index:6;pointer-events:auto';
      const lines = [];
      if (fresh(kill)) lines.push(`<b>\uE05A YOUR PHONE CLOSED THE GAME</b><br>while: ${clean(kill.st) || 'unknown'}${kill.p ? ' · ' + clean(kill.p) : ''}${kill.md ? ' · ' + clean(kill.md) : ''}${kill.fk ? ' · ' + (+kill.fk) + ' fake players' : ''}${kill.mem ? ' · ' + (+kill.mem) + 'MB' : ''} · v${clean(kill.v)}`);
      if (fresh(err)) lines.push(`<b>\uE05A LAST ERROR</b> (${clean(err.k)}${err.md ? ' · ' + clean(err.md) : ''}): ${clean(err.m)}${err.s ? ' · ' + clean(err.s) : ''}`);
      box.innerHTML = `<button type="button" class="lc-dot" aria-label="${lines.length} problem${lines.length > 1 ? 's' : ''}: show details" style="position:relative;display:block;margin-left:auto;width:34px;height:34px;border:2px solid #111;border-radius:50%;background:#ffd400;font:16px/1 Arial;padding:0;box-shadow:0 2px 6px rgba(0,0,0,.45)">\uE05A<span class="lc-n" style="position:absolute;right:-6px;top:-6px;min-width:17px;height:17px;box-sizing:border-box;padding:0 4px;border-radius:9px;border:1.5px solid #fff;background:#e11;color:#fff;font:900 10px/14px Arial;text-align:center">${lines.length}</span></button>`
        + `<div class="lc-more" hidden style="position:fixed;top:calc(max(12px, env(safe-area-inset-top)) + 52px);right:max(12px, env(safe-area-inset-right));width:min(260px, calc(100vw - 24px));max-height:max(110px, calc(30vh - 66px));overflow:auto;box-sizing:border-box;padding:6px 28px 6px 8px;border-radius:10px;background:#ffd400;color:#111;font:700 11px/1.3 Arial,sans-serif;text-align:left;overflow-wrap:anywhere;box-shadow:0 2px 8px rgba(0,0,0,.4)">${lines.join('<br>')}`
        + '<br><button type="button" class="lc-clear" style="margin-top:6px;border:0;border-radius:6px;background:#111;color:#fff;font:900 11px Arial;padding:5px 10px">CLEAR</button>'
        + '<button type="button" class="lc-x" aria-label="Minimise" style="position:absolute;right:3px;top:3px;width:24px;height:24px;border:0;border-radius:50%;background:#111;color:#fff;font:900 11px Arial">\uE04C</button></div>';
      const more = box.querySelector('.lc-more');
      box.querySelector('.lc-dot').addEventListener('click', () => { more.hidden = !more.hidden; });
      box.querySelector('.lc-x').addEventListener('click', () => { more.hidden = true; });
      box.querySelector('.lc-clear').addEventListener('click', () => { box.remove(); try { localStorage.removeItem('rs_lastkill'); localStorage.removeItem('rs_lasterr'); } catch (e) {} });
      const ts = $('#cog'); if (ts && ts.parentNode) ts.parentNode.insertBefore(box, ts.nextSibling);
      // (just left of whichever corner button is furthest left, re-checked as they come and go: never on top of one)
      const place = () => { if (!box.isConnected) return; const row = ['#cog', '#lb-open', '#fr-open'].map(x => $(x)).filter(e => e && (e.checkVisibility ? e.checkVisibility() : e.getClientRects().length) && e.getBoundingClientRect().top < 120);
        const par = box.offsetParent || document.documentElement, R = par.getBoundingClientRect().right;
        if (row.length) box.style.right = Math.round(R - Math.min(...row.map(e => e.getBoundingClientRect().left)) + 8) + 'px'; setTimeout(place, 1000); };
      place(); } }

  // ---------------------------------------------------------------- HOW: tabs (opens on your device's tab)
  const pickTab = (id) => {
    $$('.tabs button').forEach(x => x.classList.toggle('on', x.dataset.p === id));
    $$('.howpane').forEach(p => p.classList.toggle('on', p.dataset.p === id));
  };
  $$('.tabs button').forEach(b => b.addEventListener('click', () => { pickTab(b.dataset.p); blip(560, 0.05); }));
  const touchy = (window.matchMedia && matchMedia('(pointer: coarse)').matches) || 'ontouchstart' in window;
  pickTab(touchy ? 'flat' : 'pc');
  // the title's devices row: the one you're on lights up (a headset's ENTER VR button is shown by index.html once Ronnie's loaded)
  const devOn = (d) => $$('#devrow .dev').forEach(x => x.classList.toggle('on', x.dataset.d === d));
  devOn(touchy ? 'touch' : 'pc');
  // (VR is paused, config.js VR_ENABLED: the QUEST icon, the HEADSET tab and ENTER VR stay hidden unless html.vr-on, and nothing asks for a headset)
  import('./config.js').then(C => { if (!C.vrOn()) return; document.documentElement.classList.add('vr-on');
    try { if (navigator.xr && navigator.xr.isSessionSupported) navigator.xr.isSessionSupported('immersive-vr').then(v => { if (v) { devOn('vr'); pickTab('vr'); } }).catch(() => {}); } catch (e) {}
  }).catch(() => {});

  // ---------------------------------------------------------------- start the game
  // (a Promise of the next game picked: made again each time a game ends and the menus come back, __menuBack below)
  let menuResolve = null, going = false;
  window.ronnieMenu = new Promise((r) => { menuResolve = r; });
  {
    const go = (instant) => {
      if (going) return; going = true; window.__crashSel = { place, mode };      // (a crash report while it loads says where and what: crash.js)
      // (an update waiting (a newer version found, or the graphics lost while in the menus): put on now, behind this
      // loading screen, straight into this game or back into this room. Never in the middle of a game or a menu)
      // (and the safety net: the page's memory crept up over games, main.js __memNet: it starts afresh the same way)
      try { const mem = window.__memNet && window.__memNet(!!(mp.net && mp.net.connected), place); window.__memLast = mem; if (mem && mem.why && !window.__needReload) window.__needReload = 'memory: ' + mem.why; } catch (e) {}
      if ((window.__updateReady || window.__needReload) && updateNow(place, mode)) return;
      if (window.ronnieHero && window.ronnieHero.inVR && window.ronnieHero.handOff) window.ronnieHero.handOff();   // (in the headset: the game carries on in the same VR session)
      try { if (place !== 'grid') localStorage.setItem('rs_menu', JSON.stringify({ place, mode })); } catch (e) {}
      if (window.ronnieMP && window.ronnieMP.role && window.ronnieMP.net && window.ronnieMP.net.host) window.ronnieMP.net.send({ t: 'setup', place, mode });   // everyone waiting in the lobby comes too
      let finished = false;
      const finish = () => { if (finished) return; finished = true;
        start.classList.add('gone');
        if (window.ronnieHero) window.ronnieHero.stop();
        document.body.classList.add('ready');
        const p = ALLPLACES.find(p => p.id === place), m = modeInfo(mode);
        const tag = document.getElementById('ready-tag'); if (tag) tag.textContent = `${p.name} · ${m.name}`;
        fillCard(p, m); window.__seamless = null;
        menuResolve({ place, mode });
      };
      try { if (instant !== true) chompSfx(); } catch (e) {}
      // straight away: the button squashes and a loading screen comes up (with its own animation), THEN the
      // heavy level-building starts, so the screen never just freezes on you. (Nothing on the way can stop it: a
      // loading-screen hiccup used to leave LET'S EAT doing nothing for ever, not even loading)
      const ls = document.getElementById('loadscreen');
      try { if (ls) showLoading(ls, place, mode); } catch (e) { console.warn('loading screen', e); try { ls.classList.add('on'); } catch (e2) {} }
      // (in a room: this tab's mark says it's in this game now, with the loading screen's look; the room's told it's loading)
      try { const n = mp.net; if (n && n.code) { mp.gameInfo = { place, mode, ...lsLook() }; markRoom({ g: 1, ...mp.gameInfo }); n.loadingNow(); } } catch (e) {}
      try { $('#go').classList.add('pressed'); } catch (e) {}
      // (in the headset the page's own animation frames are paused, so don't wait for one: that's why PLAY did nothing in
      // VR. On a phone a frame can be held back too (Low Power Mode, a page that's just come back), so there's a backstop)
      if (window.ronnieHero && window.ronnieHero.inVR) setTimeout(finish, 60);
      // (and the loading screen's people ready to show first, js/loadart.js: once the level's being built nothing new gets drawn)
      else { const shown = () => { let r = null; try { r = window.LoadArt && window.LoadArt.ready && window.LoadArt.ready(); } catch (e) {} return Promise.race([r || Promise.resolve(), new Promise((ok) => setTimeout(ok, 450))]); };
        requestAnimationFrame(() => requestAnimationFrame(() => shown().then(() => setTimeout(finish, 60)))); setTimeout(finish, 700); }
    };
    // ---- LOADING: LOADING, the place and mode, a drawing of the place, the pint filling, one funny line
    const showLoading = (ls, place, mode) => {
      const p = ALLPLACES.find(p => p.id === place) || ALLPLACES[0], m = modeInfo(mode), card = CARDS[mode] || CARDS[cardOf(mode)] || CARDS.everyone;
      ls.style.setProperty('--ac', card.ac); ls.style.setProperty('--ac2', card.ac2); if (p.bg) ls.style.setProperty('--lsbg', p.bg);
      $('#ls-place').textContent = `${p.ico} ${p.name} · ${m.name}`.split(' · ').map(x => x.replace(/ /g, '\u00a0')).join(' · ');      // (it only wraps between the parts, never mid-name: 'WITH / THE SQUAD')
      const sm = window.__seamless; $('#ls-hint').textContent = sm && sm.hint && sm.place === place ? sm.hint : pickSplash();      // (one funny line, a new one each load; the same one straight after the page started again behind it)
      ls.classList.remove('no3d', 'fade'); ls.classList.add('on');
      if (window.LoadArt) { try { window.LoadArt.start($('#ls-art'), place, mode); window.LoadArt.bar.reset(); } catch (e) { console.warn('loading picture', e); } }      // (the place you're going to, drawn: loadart.js)
      window.__ls('squad');
    };
    const SPLASH = ['Ronnie is warming up his jaw...', 'Tommy has still never caught anything thrown at him.', 'Lewis is out the front checking his car. Again.',
      'Harry is on the apps. Swiping right. On everyone.', 'Aidan is three Guinness deep and growing a beard.', 'Dylan\'s knee is fine. Probably.',
      'Ben is checking his hairline in the window.', 'Ethan is mid FIFA rage. Give him a minute.', 'Lewis made a protein shake. It makes you grow FASTER.',
      'Ronnie has not eaten for at least four minutes.', 'Ian says the burgers are "nearly done".', 'Tommy is asking if anyone has a charger.',
      'Fruit bounces. Burgers go splat.', 'Chew first, apologise later.', 'Ronnie has seen a kebab. There is no stopping him.',
      'Harry says she is "just a friend".', 'Aidan has opinions about the chips.', 'Ben has gone for one pint. One.',
      'Dylan is stretching before the buffet.', 'Ethan blames the controller.', 'Lewis has a mate who knows a guy.',
      'Ronnie\'s belt has been let out another notch.', 'Someone told Tommy to be quiet. He heard "louder".', 'Quick bites build a COMBO.',
      'Ian is guarding the grill with his life.', 'Ronnie was told "just a starter".', 'Harry is sending a voice note. It is four minutes long.',
      'Aidan forgot his wallet. Again.', 'Ben swears he is not hungry. Ben is lying.', 'Dylan has a plan. It involves gravy.',
      'Ethan says it is lag. It is not lag.', 'Lewis is parked across two spaces.', 'The squad is sharing a bag of chips. Ronnie is not sharing.',
      'Tommy fell over. Nobody saw. Everybody saw.', 'Ronnie is just resting his eyes between courses.', 'Mind the gap between the burger and the bun.',
      'Ronnie has already picked his second dinner.', 'Someone hide the dessert menu from Ronnie.'];
    const pickSplash = () => { let last = -1; try { last = +localStorage.getItem('rs_splash'); } catch (e) {}
      let i = Math.floor(Math.random() * SPLASH.length); if (i === last) i = (i + 1 + Math.floor(Math.random() * (SPLASH.length - 1))) % SPLASH.length;      // (never the same twice running)
      try { localStorage.setItem('rs_splash', String(i)); } catch (e) {} return SPLASH[i]; };
    window.__splash = SPLASH;      // (tests)
    window.__lsShow = (place, mode) => showLoading(document.getElementById('loadscreen'), place, mode);      // (tests)
    window.__playPoster = (place, md, room = false) => { const p = ALLPLACES.find(x => x.id === place) || ALLPLACES[0]; if (window.PlayPoster) window.PlayPoster.fill(document.getElementById('ui'), { p, m: modeInfo(md), mode: md, art: cardOf(md), room }); };      // (tests: the PLAY poster for any game)
    window.__gameIds = GAME_IDS;
    // ---- each game's colours and key facts (the loading screen; the PLAY screen's poster is js/playposter.js)
    const CARDS = {
      everyone: { ac: '#ffd400', ac2: '#ff8a00', chips: [['\uE000', 'Eat it all'], ['\uE0A8', 'Squad attacks'], ['\uE002', '10 sizes']] },
      sweep:    { ac: '#4fb3ff', ac2: '#1e4ea8', chips: [['\uE00B', '90 seconds'], ['\uE00C', 'Fill the trolley'], ['\uE00D', 'Dodge security']] },
      bbq:      { ac: '#ff9a3c', ac2: '#c2410c', chips: [['\uE035', 'Off the grill'], ['\uE00F', 'Fight off Ian'], ['\uE010', 'Get big']] },
      date:     { ac: '#e879f9', ac2: '#86198f', chips: [['\uE07E', 'When she looks away'], ['\uE04B', '3 strikes'], ['\uE013', 'Date night']] },
      bulkoff: { ac: '#facc15', ac2: '#ca8a04', chips: [['\uE00B', '60 seconds'], ['\uE014', 'Eat everything'], ['\uE002', 'Beat your best']] },
      bulkoffr:{ ac: '#ffb020', ac2: '#b45309', chips: [['\uE00B', '60 seconds'], ['\uE009', 'Everyone at once'], ['\uE015', 'Your rating']] },
      bulkoff2:{ ac: '#facc15', ac2: '#ca8a04', chips: [['\uE00B', '60s each'], ['\uE072', 'Pass and play'], ['\uE002', 'Most eaten wins']] },
      runpub:   { ac: '#39ff14', ac2: '#15803d', chips: [['\uE00B', '6 min shift'], ['\uE017', 'Pour the drinks'], ['\uE018', 'Earn tips']] },
      imposter: { ac: '#ff3b3b', ac2: '#7f1d1d', ink: '#fff', chips: [['\uE019', 'Find the imposter'], ['\uE01A', 'Do your jobs'], ['\uE01B', 'Call a meeting']] },
      prophunt: { ac: '#b388ff', ac2: '#4a148c', ink: '#fff', chips: [['\uE01C', 'Become anything'], ['\uE01D', 'Find the hiders'], ['\uE01E', 'Taunt for points']] },
      roam:     { ac: '#7dd3fc', ac2: '#0369a1', chips: [['\uE07A', 'Explore'], ['\uE020', 'No attacks'], ['\uE021', 'No timer']] },
      boss:     { ac: '#ff4d4d', ac2: '#7a0010', ink: '#fff', chips: [['\uE022', 'Giant boss'], ['\uE000', 'Throw food'], ['\uE07B', 'Solo or co-op']] },      // (BOSS FIGHT)
      snd:      { ac: '#ff9f1c', ac2: '#7a2e00', ink: '#fff', chips: [['\uE00C', 'Buy guns'], ['\uE026', 'Plant or defuse'], ['\uE027', 'Bots fill teams']] },      // (SEARCH AND DESTROY)
    };
    // developer mode (the code was right): its own start card, a hacker's terminal, instead of the game's
    const DEV = (() => { try { return sessionStorage.getItem('rs_dev') === '1'; } catch (e) { return false; } })();
    const devCard = () => { const ui = document.getElementById('ui'); if (!ui) return; document.body.classList.add('devmode');
      const PP = window.PlayPoster, pl = $('#ui-place span'); if (pl) pl.textContent = '>_ ' + pl.textContent.replace(/^>_ /, ''); const pi = $('#ui-place .pp-ic'); if (PP && pi) pi.outerHTML = PP.icon('term'); $('#ui-tagline').textContent = 'ACCESS GRANTED'; $('#ui-vs').textContent = 'NO RANDOM ATTACKS'; $('#ui-mode').innerHTML = '<span class="dv-glitch" data-t="DEVELOPER MODE">DEVELOPER MODE</span><span class="dv-cur">█</span>';
      $('#ui-chips').innerHTML = [['mask', 'EMOTES'], ['monster', 'ATTACKS'], ['knife', 'IMPOSTER JOBS']].map(([e, t]) => `<span>${window.PlayPoster ? window.PlayPoster.icon(e) : ''}<i>${t}</i></span>`).join('');
      if (!ui.querySelector('.dv-rain')) { const cv = document.createElement('canvas'); cv.className = 'dv-rain'; ui.prepend(cv); const g = cv.getContext('2d'); let cols = [];
        const tick = () => { if (!document.body.classList.contains('devmode') || !cv.isConnected || document.body.classList.contains('flat') || !ui.offsetParent) { if (document.body.classList.contains('flat')) cv.remove(); return; }      // (stops, and lets go of its canvas, once you're in the game) const r = ui.getBoundingClientRect(); if (cv.width !== Math.round(r.width) || cv.height !== Math.round(r.height)) { cv.width = Math.round(r.width); cv.height = Math.round(r.height); cols = Array.from({ length: Math.ceil(cv.width / 14) }, () => Math.random() * cv.height); }
          g.fillStyle = 'rgba(0,8,2,0.16)'; g.fillRect(0, 0, cv.width, cv.height); g.font = '13px monospace'; cols.forEach((y, i) => { g.fillStyle = Math.random() < 0.06 ? '#d8ffd8' : '#16c60c'; { const CH = '01アイウエオカキクケコサシスセソ<>/{}#$'; g.fillText(CH[Math.floor(Math.random() * CH.length)], i * 14, y); } cols[i] = y > cv.height + Math.random() * 400 ? 0 : y + 14; });
          setTimeout(() => requestAnimationFrame(tick), 55); };
        tick(); }
      const boot = $('#status'); if (boot && !boot.dataset.dv) { boot.dataset.dv = 1; const L = ['> ACCESS GRANTED', '> LOADING TEST BENCH...', '> RANDOM ATTACKS: DISABLED', '> READY.']; let i = 0; const nx = () => { if (i < L.length) { boot.textContent = L.slice(0, ++i).join('   '); setTimeout(nx, 450); } }; nx(); } };
    const fillCard = (p, m) => { const ui = document.getElementById('ui'); if (!ui) return;
      const mpr = !!(window.ronnieMP && window.ronnieMP.role);      // (the fight poster: playposter.js)
      if (window.PlayPoster) window.PlayPoster.fill(ui, { p, m, mode, art: cardOf(mode), room: mpr }); else $('#ui-mode').textContent = m.name;
      let seen = false; try { seen = !!localStorage.getItem('rs_seen_' + mode); } catch (e) {}
      $('#ui-howto-btn').classList.toggle('fresh', !seen);      // (a game you've never played: the HOW TO PLAY button stands out)
      if (DEV) devCard();
    };
    // ---- HOW TO PLAY: a few pages on how THIS game works, on the panel over the level (reference only)
    const intro = (then, inUi = true) => {
      const P = '#uh-';
      const vr = !!(window.ronnieHero && window.ronnieHero.inVR) || (inUi && document.body.classList.contains('vr-capable')), pc = !vr && !touchy;
      const C = vr ? { move: '\uE074 Left stick to walk (click it in to sprint), right stick to turn', grab: '\uE07D Grip or trigger to grab, with either hand (you can hold two things)', eat: '\uE0A1 Bring food up to your mouth to take a bite', throw: '\uE06A Swing and let go to throw', slap: '\uE07B Swing your hand into someone to slap them', pause: '\uE0AB Menu button to pause' }
        : pc ? { move: '\uE075 W A S D to walk, click and drag to look round', grab: '\uE07C Click food to pick it up', eat: '\uE0A1 E to eat (or drink)', throw: '\uE06A Space or F to throw', slap: '\uE07B Click anyone nearby to slap them', pause: '\uE04E Esc to pause' }
        : { move: '\uE074 Joystick to walk, drag the screen to look round', grab: '\uE07C Tap food to pick it up', eat: '\uE0A1 EAT button to take a bite', throw: '\uE06A THROW button to chuck it', slap: '\uE07B Tap anyone nearby to slap them', pause: '\uE04E PAUSE (top right) any time' };
      const controls = { pic: 'controls', title: 'THE CONTROLS', lines: [C.move, C.grab, C.eat, C.throw] };
      const PAGES = {
        everyone: [
          { pic: 'meter', title: 'THE WHOLE SQUAD', lines: ['Eat as much as you can. Every bite fills your EAT METER', 'Grab the glowing POWER-UPS: HOOVER MODE, DOUBLE BITE, FOOD RAIN, SUPER SPEED', 'Fill it to grow: ten stages, from Little Ronnie to the biggest Ronnie ever', 'The squad are all here, and they WILL try to stop you'] },
          controls,
          { pic: 'squad', who: null, title: 'THE ATTACKS', lines: ['The red bar counts down to the next attack', 'A banner tells you who\'s coming, and an arrow shows where they are', 'Each of the lads has his own attack. Throw food at them or slap them to fight back'] },
          { pic: 'emoji:\uE03C', title: 'WATCH OUT', lines: [vr ? '\uE03C Broccoli gets thrown at you: swat it with a fast swing' : '\uE03C Broccoli gets thrown at you: ' + (pc ? 'click' : 'tap') + ' it to swat it away', '\uE03F MONSTER cans count too: chug one for MANGO LOCO MODE', C.pause] } ],
        sweep: [
          { pic: 'lidl', title: 'SUPERMARKET SWEEP', lines: ['90 seconds in Lidl with a trolley', 'Everything you pick up goes straight in your trolley', 'Bigger, better food is worth more calories. Most calories wins'] },
          controls,
          { pic: 'lidl', title: 'GREEN GLOW = TROLLEY', lines: ['Grab anything that glows green', '\uE03C Fruit and veg COST you: things come back out of the trolley', 'You\'re faster than normal: leg it round the shop'] },
          { pic: 'squad', who: ['Oliver', 'Aidan W'], title: 'SECURITY', lines: ['Oliver and Aidan W are on security', 'If they catch you, things come out of your trolley', 'Aidan W is slow (it\'s the knee). Oliver isn\'t'] } ],
        bbq: [
          { pic: 'bbq', title: 'IAN\'S BARBECUE', lines: ['Round Lewis\'s house. Ian\'s on the grill, cooking proper burgers "for the lads"', 'Pinch them off the barbecue and eat them', 'Every bite fills your EAT METER and makes you BIGGER'] },
          controls,
          { pic: 'bbq:chase', title: 'HEALTHY SECONDS?', lines: ['Every so often Ian comes round with a HEALTHY one for you. It\'s tofu', 'First he asks. Then he insists. Then he CHASES you', 'The red bar at the top counts down to his next go'] },
          { pic: 'bbq:feed', title: 'FIGHT HIM OFF', lines: ['If he catches you, he shoves it in your face', vr ? '\uE074 Pull the triggers as fast as you can to push him off' : pc ? '\uE075 Click (or hammer any key) as fast as you can to push him off' : '\uE07C Tap the screen as fast as you can to push him off', 'Lose and you\'re FORCE-FED: BLEURGH, and your EAT METER drops'] },
          { pic: 'bbq:big', title: 'GET BIG, FIGHT BACK', lines: ['The bigger you are, the easier he is to push off', (vr ? 'Slap' : (pc ? 'Click' : 'Tap')) + ' him, throw food at him: 10 to 15 hits and over he goes (pushing him off or barging him counts 3)', 'Knock him over 5 times and he gives up: you win. Force-fed 3 times: you lose', C.pause] } ],
        date: [
          { pic: 'date', title: 'DATE NIGHT · STORY MODE', lines: ['Dinner with Chloe at La Grande Portion. You\'re on a diet', 'You\'re sat at the table all night: no walking. Look round all you like', 'Eat what\'s on the table... but ONLY when Chloe isn\'t looking. Three catches and it\'s salad'] },
          controls,
          { pic: 'date:films', title: 'THE FILMS', lines: ['All night, little films: her phone, the waiter, the loo, the lads coming over, a power cut...', 'Each one has its own game, with rounds that get harder: ' + (vr ? 'trigger, grip and A are its buttons' : pc ? 'click its buttons, or press 1, 2, 3' : 'tap the big buttons at the bottom'), 'Win for stars and food on your Eat Meter. Lose and you\'re BUSTED'] },
          { pic: 'date:busted', title: 'WATCH CHLOE', lines: ['When she starts to turn back: a "!", a beep and a red edge. Stop eating!', 'ACT NATURAL just as she turns for a bonus. Cheeks too full and she\'ll notice', 'BUSTED? Pick the right excuse and she goes easier: a salad, your plate, a call to your mum...', C.pause] } ],
        bulkoff: [
          { pic: 'clock', title: 'EAT-OFF', lines: ['60 seconds on the clock', 'Eat everything you can find', 'Beat your best score'] }, controls ],
        bulkoff2: [
          { pic: 'clock:2', title: 'EAT-OFF · 2 PLAYERS', lines: ['Pass and play: 60 seconds each', 'Player 1 goes first, then hand it over to Player 2', 'Whoever eats more wins'] }, controls ],
        runpub: [
          { pic: 'pub', title: 'RUN THE PUB', lines: ['A six-minute shift behind the bar at the Oysterfleet', 'Punters come up to the bar and order a drink', 'Serve them the right drink, fast, for money and tips'] },
          { pic: 'pub:make', title: 'ORDERS', lines: ['The ORDERS list ' + (vr ? 'on your left wrist' : 'top right') + ' shows who wants what, oldest first', 'A yellow arrow points you to the next thing to do', 'Then hand it over: ' + (vr ? 'hold it out to them' : 'look at them across the bar while holding it')] },
          { pic: 'pub', title: 'THE BAR', lines: ['\uE017 GUINNESS: a pint glass, held under the tap', '\uE043 Lager, cider and \uE063 MONSTER: from the fridges at the back', '\uE040 Coffee: a mug under the machine. \uE013 Wine: off the back counter', '\uE03F Coke or Fanta: a cup, then the soda gun (' + (vr ? 'A/X' : 'the EAT button') + ' switches flavour)'] },
          { pic: 'emoji:\uE079', title: 'THE RULES', lines: ['Kids are only allowed soft drinks: serve them booze and it\'s -£10', 'Give a kid asking for booze a Coke instead for a bonus', 'Throwing a drink at someone works, but they only pay half', 'Break up fights and catch runaway kids. It\'s a shift: only drinks behind the bar'] },
          controls ],
        imposter: [
          { pic: 'emoji:\uE019', title: 'IMPOSTER', lines: ['Among Us at the Oysterfleet. No food, no eating', 'Most of you are THE FAITHFUL. One of you is the IMPOSTER (or two: the host picks)', 'Nobody knows who. The imposter knows their partner'] },
          { pic: 'emoji:\uE017', title: 'THE FAITHFUL', lines: ['You have five jobs round the pub: pour a Guinness, change the barrel, unblock the toilet...', 'A yellow ! marks each one. Walk up and press ' + (vr ? 'A' : pc ? 'E (USE)' : 'USE'), 'Every job anyone does fills the TASK BAR. Fill it and the faithful win'] },
          { pic: 'emoji:\uE042', title: 'THE IMPOSTER', lines: ['Get close to someone and press KILL' + (vr ? ' (X)' : pc ? ' (Q)' : '') + ': 30 seconds between kills', 'SABOTAGE' + (vr ? ' (Y)' : pc ? ' (X)' : '') + ': lights out, or the KEG PRESSURE: fix both valves in time or the imposters win', 'Sneak about through the TRAPDOORS. Fake your jobs to look busy'] },
          { pic: 'emoji:\uE01B', title: 'MEETINGS', lines: ['Find a body? REPORT it. Or ring the LAST ORDERS bell in the middle of the pub (once each)', 'Everyone comes to the middle: 90 seconds to talk and vote (or skip)', 'Most votes is thrown out of the pub. Did you get the imposter?'] },
          { pic: 'emoji:\uE07F', title: 'GHOSTS', lines: ['Killed or thrown out: you\'re a ghost. You\'re told who got you', 'Ghosts can still do their jobs and watch everyone, but only talk to ghosts', 'Living players can only chat in meetings'] }, controls ],
        roam: [
          { pic: 'emoji:\uE07A', title: 'FREE ROAM', lines: ['Have a look round and explore', 'Everyone is here, but nobody attacks you', 'No timer: eat, throw, slap and play the machines'] }, controls ],
      };
      // BOSS FIGHT (boss.js)
      PAGES.boss = [
        { pic: 'boss:intro', title: 'BOSS FIGHT', lines: ['A GIANT one of the lads drops out of the sky', 'Bring their health bar (top of the ' + (vr ? 'boss' : 'screen') + ') down to nothing', 'A different boss every fight: Noah, Lewis, Chloe, then Tommy. On your own or everyone together'] },
        { pic: 'boss:food', title: 'FIGHT BACK WITH FOOD', lines: [vr ? '\uE06A Grab food and throw it at them: a swing in their direction goes where you mean' : pc ? '\uE06A Click food to pick it up, then click the boss (or Space) to throw it' : '\uE06A Tap food to pick it up, then TAP THE BOSS to throw it there', '\uE06A HEADSHOTS do double. Out of puff? Hit the glowing WEAK SPOT for triple', '\uE0A1 Eat to power up: the bigger you get, the harder you throw'] },
        { pic: 'boss:floor', title: 'WATCH THE FLOOR', lines: ['\uE056 Red circle: a SLAM is coming. Get out of it', '\uE057 Green middle, red all round: get IN CLOSE', '\uE056 Red lane: a CHARGE. Side-step it. \uE06A Targets: giant food landing there'] },
        { pic: 'boss:hearts', title: 'HEARTS', lines: ['You have five hearts. Every hit knocks you down and takes one', 'Finish a bit of food: a heart back', 'Three phases, each one harder. Lose all your hearts and the boss wins', C.pause] }, controls ];
      // PROP HUNT
      PAGES.prophunt = [
        { pic: 'ph:intro', title: 'PROP HUNT', lines: ['Hide and seek, but the hiders turn into things', 'Each round: a few SEEKERS, everyone else HIDES. Teams swap every round', 'Most points after four rounds wins'] },
        { pic: 'ph:hide', title: 'HIDING', lines: ['40 seconds to hide while the seekers count with their eyes shut', '\uE095 A fruit machine deals you something to turn into: a keg, a bin, a gnome...', 'Don\'t fancy it? SWAP' + (vr ? ' (A)' : pc ? ' (Q)' : '') + ': two a round. Then blend in: there are loads of the real ones about'] },
        { pic: 'ph:lock', title: 'LOCK IN, TAUNT', lines: ['LOCK' + (vr ? ' (B)' : pc ? ' (L)' : '') + ' so you stay put and stop turning with the camera', 'TAUNT' + (vr ? ' (X)' : pc ? ' (T)' : '') + ' for points: a quack, a kazoo, an airhorn. More if a seeker\'s close', 'Go quiet for 45 seconds and it taunts for you, and costs you'] },
        { pic: 'ph:seek', title: 'SEEKING', lines: ['\uE06B You have a toy gun: ' + (vr ? 'point and pull the trigger' : pc ? 'click (or F)' : 'tap') + ' to shoot anything that looks off', 'Hiders have 100 health: 25 a hit, so four hits and they\'re FOUND. A hit one gets a burst of speed, and heals if you leave them 6 seconds', 'Shoot the real thing and it costs you 10 health. None left: knackered for 10 seconds. A find gets health back'] },
        { pic: 'ph:found', title: 'FOUND?', lines: ['Found hiders are ghosts: float about and WATCH the rest', 'The round ends when everyone\'s found, or the clock runs out', 'Seekers score for finds. Hiders score for every second hidden and for surviving'] }, controls ];
      // SEARCH AND DESTROY (snd.js)
      const fw = (() => { try { return localStorage.getItem('rs_foodguns') === '1'; } catch (e) { return false; } })();      // (FOOD WEAPONS: off, nothing food in the mode)
      PAGES.snd = [
        { pic: 'sd:intro', title: 'SEARCH & DESTROY', lines: [fw ? 'Two teams: THE GREASY SPOONS \uE042 v THE SALAD DODGERS \uE00F, filled up with the squad as \uE027 bots' : 'Two teams: \uE056 RED v \uE058 BLUE, filled up with the squad as \uE027 bots', 'A multiplayer game (host a room on your own and it fills with bots). ATTACKERS plant ' + 'THE BOMB (a round black bomb with a fuse and a timer)' + ' at bomb site A or B', 'DEFENDERS stop them, or defuse it' + (fw ? '' : ' (lying down at it with a laptop)') + '. No respawns: out is out till the next round'] },
        { pic: 'sd:guns', title: 'THE SHOP', lines: ['Every round starts in the SHOP' + (vr ? ' (Y)' : pc ? ' (B, or 1-9)' : '') + ': pick a PRIMARY and a SIDEARM. Every gun is free, two of each type', 'Pick a type, then the gun. Live through a round and you keep your guns', 'Go down and your gun\'s dropped where you fell: anyone can TAKE it' + (vr ? ' (B)' : pc ? ' (E)' : '')] },
        { pic: 'sd:arsenal', title: 'THE GUNS', lines: fw ? ['\uE03C Ketchup Blaster · \uE059 Brown Sauce Burst (three a pull) · \uE034 Mustard Magnum', '\uE041 Cheese SMG · \uE03C Bean Shotgun · \uE03F MONSTER AR · \uE03B Baguette Rifle · \uE034 Sausage Sniper · \uE035 Gravy Gatling · \uE03D Hot Sauce Flamer · \uE042 Scotch Egg Launcher (lob it, it splashes) · \uE014 Chip Fork Crossbow', '\uE06A Heads hurt most, legs least. Heavy guns slow you down. Walls stop everything, but windows smash \uE0AF'] : ['\uE06B 9mm Pistol · Burst Pistol (three a pull) · Revolver', '\uE063 SMG · \uE064 Pump Shotgun · \uE06A Assault Rifle · Battle Rifle · \uE01D Sniper Rifle · \uE05C Minigun · \uE062 Flamethrower · \uE026 Grenade Launcher (lob it round corners) · Crossbow', '\uE06A Heads hurt most, legs least. Heavy guns slow you down. Walls stop everything, but windows smash \uE0AF. Food guns? Settings → FOOD WEAPONS'] },
        { pic: 'sd:shoot', title: 'SHOOTING', lines: [vr ? '\uE06B Point the gun in your right hand and pull the trigger. Hold the front with your left hand (grip) to aim with both' : pc ? '\uE06B Click (hold for the automatics) or F to fire. Right-click (held) to AIM down the sights' : '\uE06B Hold FIRE (drag your thumb on it to aim), or tap what you want to shoot. \uE06A AIM to zoom in and steady it', vr ? '\uE006 A (or flick the gun down) to reload · X swaps guns · Y changes the fire mode · bring the gun up to your eye to aim' : pc ? '\uE006 R reload · Q (or the wheel) swaps guns · X fire mode · T inspect' : '\uE006 RELOAD · \uE006 SWAP guns · tap the ammo box for the fire mode (hold it to inspect)', '\uE028 150 health. Recoil kicks your aim up: short bursts! The red arc shows where a hit came from. ' + (vr ? 'Duck for real to crouch' : pc ? 'C crouch · Shift sprint (no shooting)' : '\uE079 CROUCH steadies your aim · SPRINT can\'t shoot')] },
        { pic: 'sd:bomb', title: 'THE BOMB', lines: ['The carrier (\uE026 on the HUD) takes it to A or B and holds PLANT' + (vr ? ' (B)' : pc ? ' (E)' : '') + ' for 3 seconds', 'Then 40 seconds till it goes off: the beeping gets faster and faster', 'Defenders: stand on it and hold DEFUSE' + (vr ? ' (B)' : pc ? ' (E)' : '') + ' for 6 seconds. Carrier down? The bomb drops: any attacker can pick it up'] },
        { pic: 'sd:picks', title: 'PICK-UPS', lines: fw ? ['\uE076 Ammo boxes · \uE000\uE03E food (eating heals) · \uE00D stab vests (armour soaks up hits)', '\uE00B Fast hands · \uE063 MONSTER rush · \uE03D Extra hot sauce · \uE01A Bomb squad pliers · \uE098 Bottomless bag', 'Walk over one to grab it. Perk timers show in the box' + (vr ? ' on your wrist' : ' top left')] : ['\uE076 Ammo boxes · \uE096\uE00D health kits · \uE00D stab vests (armour soaks up hits)', '\uE00B Fast hands · \uE063 Adrenaline · \uE064 Hollow points · \uE01A Defuse kit · \uE098 Extended mags', 'Walk over one to grab it. Perk timers show in the box' + (vr ? ' on your wrist' : ' top left')] },
        { pic: 'sd:rounds', title: 'WINNING ROUNDS', lines: ['Win a round: wipe the other team out, blow the site up, defuse it, or (defenders) run the clock out', 'Sides swap at half time. First to 4 rounds wins the match (3 short, 6 long)', 'Out? A look at who got you, then you watch a team-mate over their shoulder' + (vr ? ' (A: next one)' : pc ? ' (V: next one, X: through their eyes)' : ' (WATCH: next one, VIEW: through their eyes)') + '. \uE077 Scoreboard: ' + (vr ? 'hold the left stick in' : pc ? 'hold TAB' : 'hold the score bar') + '. ' + C.pause] } ];
      PAGES.imposter2 = PAGES.imposter; PAGES.roam0 = PAGES.roam; PAGES.bulkoffr = PAGES.bulkoffr || PAGES.bulkoff; PAGES.runpub1 = PAGES.runpub3 = PAGES.runpub;
      const pages = PAGES[mode] || PAGES.everyone; let i = 0;
      const draw = () => { const pg = pages[i];
        $(P + 'title').textContent = pg.title; $(P + 'step').textContent = `HOW TO PLAY · PAGE ${i + 1} OF ${pages.length}`;
        const pic = $(P + 'pic'); pic.style.animation = 'none'; void pic.offsetWidth; pic.style.animation = '';
        const squad = pg.who ? SQUAD.filter(q => pg.who.includes(q.n)) : SQUAD;
        const paint = () => window.__howto && window.__howto.drawHowPic(pic, pg.pic, { squad, device: vr ? 'vr' : pc ? 'pc' : 'phone' });
        if (window.__howto) paint();
        else {      // (not loaded yet: a simple picture now, the real one the moment it's ready)
          try { const g = pic.getContext('2d'); g.fillStyle = '#1c2c8c'; g.fillRect(0, 0, pic.width, pic.height); g.fillStyle = '#ffd400'; g.font = '900 44px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(pg.title, pic.width / 2, pic.height / 2, pic.width - 40); } catch (e) {}
          window.addEventListener('howto-ready', () => { if (pages[i] === pg) paint(); }, { once: true });
          setTimeout(() => { if (pages[i] === pg) paint(); }, 300);
        }
        $(P + 'lines').innerHTML = pg.lines.map(l => `<p class="sub">${l.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</p>`).join('');
        $(P + 'dots').innerHTML = pages.map((_, j) => `<i class="${j === i ? 'on' : ''}"></i>`).join('');
        $(P + 'prev').hidden = i === 0; $(P + 'next').hidden = i === pages.length - 1; $(P + 'ready').classList.toggle('last', i === pages.length - 1); };
      $(P + 'prev').onclick = () => { if (i > 0) { i--; draw(); blip(520, 0.05); } };
      $(P + 'next').onclick = () => { if (i < pages.length - 1) { i++; draw(); blip(620, 0.05); } };
      $(P + 'ready').onclick = () => { $(P + 'ready').onclick = null; then(); };
      draw(); document.getElementById('ui').classList.add('howto');
    };
    // (the how-to-play pages aren't in the way any more: they're a button on the panel over the level)
    window.__menuIntro = (then) => then();
    $('#go').addEventListener('click', () => { if (lockedCard(cardOf(mode), place, mpOn())) { show('mode', -1); return; } if (goGate()) { blip(200, 0.1, 'square', 0.06); const w = $('#go-wait'); w.classList.remove('shake'); void w.offsetWidth; w.classList.add('shake'); return; } go(); });
    const uiEl = document.getElementById('ui'), closeHow = () => { uiEl.classList.remove('howto'); blip(520, 0.05); };
    $('#ui-howto-btn').addEventListener('click', () => { $('#ui-howto-btn').classList.remove('fresh'); try { localStorage.setItem('rs_seen_' + mode, '1'); } catch (e) {} blip(660, 0.06); intro(closeHow, true); });
    $('#uh-close').addEventListener('click', closeHow);
    window.__menuGo = go; window.__menuShow = (id) => show(id);      /* (tests: straight to a screen) */
    // the floating menu in VR (see ronnieHero.js) picks with these
    window.menuVR = {
      info: () => ({ place: ALLPLACES.find(p => p.id === place).name, mode: modeInfo(mode).name }),
      step(kind, d) {
        if (kind === 'place') { stepPlace(d, true); drawModes(); return; }
        const list = gameChoices(place); const i = list.indexOf(mode);
        mode = list[(i + d + list.length) % list.length]; blip(880, 0.08); drawModes();
      },
      play: () => { if (!lockedCard(cardOf(mode), place, mpOn())) go(); },   // (old floating panel; the VR menu now mirrors the real one)
    };
    // see him in VR before you play
    const tvr = $('#title-vr');
    if (tvr) {
      tvr.addEventListener('click', () => {
        const h = window.ronnieHero;
        if (!h || !h.enterVR) { tvr.textContent = 'LOADING RONNIE…'; return; }
        import('./audio.js').then(A => A.titleMusic(false)).catch(() => {});      // (no title tune in the headset)
        h.enterVR().catch(err => { tvr.textContent = 'VR FAILED: ' + err.message; });
      });
    }
    if (q.get('go')) { window.bootDone(); go(true); }
    // CHANGE on the panel over the level: back to picking, with what you were playing already chosen
    else if (q.get('pick')) { try { history.replaceState(null, '', location.pathname); } catch (e) {}
      if (saved.place && PLACES.some(p => p.id === saved.place)) place = saved.place; if (saved.mode && GAME_IDS.includes(saved.mode)) mode = saved.mode;
      setTimeout(() => { drawPlace(); show('place'); }, 0); }
    // coming back from a level ("Change place or mode"): jump straight to picking
    // otherwise always open on the title screen, and tidy the address bar
    else if (location.search) { try { history.replaceState(null, '', location.pathname); } catch (e) {} }

    // ---- BACK FROM A GAME (2.31.261, the owner: "it stays on the game the whole time, like an app"): the game's been
    // taken down (main.js exitGame) and the menus come back on this same page, nothing reloaded. to: 'title', 'pick'
    // (CHANGE: picking again, what you were playing still chosen) or 'lobby' (a room's game over: back in the room, still
    // connected). o.leaveRoom: out of the room as well (QUIT, or back to the title from the PLAY panel)
    window.__menuBack = (to = 'title', o = {}) => {
      going = false; window.ronnieMenu = new Promise((r) => { menuResolve = r; });
      window.__setupSeen = false; window.__setupWarm = undefined; window.__pendingWarm = null; window.__gameOn = false; document.body.classList.remove('ready', 'flat');
      window.__crashStep = 'menu: back from the game'; window.__crashBeat && window.__crashBeat();
      try { sessionStorage.removeItem('rs_dev'); } catch (e) {}      // (developer mode ends back here, as it did when this was a new page)
      const ls = document.getElementById('loadscreen'); if (ls) ls.classList.remove('on', 'fade', 'no3d');
      try { if (window.LoadArt && window.LoadArt.stop) window.LoadArt.stop(); } catch (e) {}
      try { $('#go').classList.remove('pressed'); document.getElementById('ui').classList.remove('howto'); } catch (e) {}
      try { if (q.get('go') || location.search) history.replaceState(history.state, '', location.pathname); } catch (e) {}
      if (o.leaveRoom && mp.net) { try { localStorage.removeItem('rs_mp_last'); sessionStorage.removeItem('rs_fakes'); } catch (e) {} if (window.__fakes) { window.__fakes.stop(); window.__fakes = null; drawFakes(); } mp.net.leave(); mp.net = null; mp.role = null; $('#mp-code-chip').textContent = ''; }
      if (mp.net) { mp.net.loading = 0; markRoom({ g: 0 }); }
      // (the title's 3D Ronnie was stopped when the game started: let go of now, made again when the title shows, heroAgain)
      if (window.ronnieHero) { try { window.ronnieHero.stop(); } catch (e) {} window.ronnieHero = null; }
      start.classList.remove('gone');
      if (to === 'lobby' && mp.net && mp.net.connected) { mp.ready = false; try { mp.net.send({ t: 'ready', r: 0 }); } catch (e) {} show('room', -1); lobby(); }
      else if (to === 'pick') { drawPlace(); show('place', -1); }
      else show('title', -1);
      if (current === 'title') heroAgain();      // (only made again for the title: his ~150MB isn't held through a lobby and the next load)
      titleTune(); window.__checkVersion && window.__checkVersion();
      window.dispatchEvent(new Event('rs-screen'));
    };

  }
  // ---- AN UPDATE, PUT ON BEHIND THE LOADING SCREEN (2.31.261): the page starts again into the newer version, straight
  // into the game just picked (on your own), or back into the room (where the host starts it again, and everyone
  // else comes in after: they ask what's on). Once per version: a copy of the page that's still old never loops
  function updateNow(pl, md) {
    const v = String(window.__updateReady || ''), net = mp.net;
    if (v && !window.__needReload) try { const key = 'rs_reload_' + v; if (sessionStorage.getItem(key)) { window.__updateReady = null; return false; } sessionStorage.setItem(key, '1'); } catch (e) {}      // (an update: once a version)
    const ls = document.getElementById('loadscreen'); try { if (ls) showLoadingNow(ls, pl, md); } catch (e) {}
    // (the loading screen as it is now, put straight back up as the new page opens (index.html), so it never goes away)
    try { const cs = ls.style; sessionStorage.setItem('rs_seamless', JSON.stringify({ place: pl, mode: md, t: Date.now(), room: !!(net && net.code && (net.connected || net.wanted)), why: String(window.__needReload || 'update ' + v),
      label: $('#ls-place').textContent, hint: $('#ls-hint').textContent, ac: cs.getPropertyValue('--ac'), ac2: cs.getPropertyValue('--ac2'), bg: cs.getPropertyValue('--lsbg') })); } catch (e) {}
    const u = new URL(location.pathname, location.href); if (v) u.searchParams.set('v', v);
    if (net && net.code && (net.connected || net.wanted)) { u.searchParams.set('lobby', net.code); try { sessionStorage.setItem('rs_was_host', net.host ? '1' : ''); if (net.host) sessionStorage.setItem('rs_autogo', JSON.stringify({ place: pl, mode: md, t: Date.now() })); } catch (e) {} }
    else { u.searchParams.set('go', '1'); u.searchParams.set('place', pl); u.searchParams.set('mode', md); }
    for (const k of ['relay', 'x']) if (q.get(k)) u.searchParams.set(k, q.get(k));      // (a test room's own server, kept)
    window.__noNavCount = (window.__noNavCount || 0) + 1;
    setTimeout(() => location.replace(u.toString()), 120); return true;
  }
  // (the page has to start again (the level broke while it was built, the graphics came back: main.js): behind the loading
  // screen, back into the room and its game if it's in one, or straight into this game on your own)
  window.__startAgain = (pl, md, why) => { window.__needReload = String(why || 'start again'); return updateNow(pl, md); };
  const showLoadingNow = (ls, pl, md) => { if (ls.classList.contains('on')) return; if (window.__lsShow) window.__lsShow(pl, md); else ls.classList.add('on'); };
  // MAIN MENU on the PLAY panel (the level's built behind it): back to the title, out of any room, as the reload did
  const back = () => { if (window.__gameExit) window.__gameExit('title', { leaveRoom: true }); };
  document.getElementById('back-menu').addEventListener('click', back);
  // CHANGE on the PLAY panel: back to picking the place and game, what you had still chosen
  document.getElementById('ui-change').addEventListener('click', () => { if (window.__gameExit) window.__gameExit('pick', { leaveRoom: true }); });
  // keyboard: Enter to go on (the arrows step the pickers: onArrows())
  document.addEventListener('keydown', (e) => {
    if (start.classList.contains('gone')) return;
    if (e.key === 'Enter') { const nxt = { title: 'place', place: 'mode', mode: 'ready' }[current]; if (nxt) show(nxt); else if (current === 'ready') $('#go').click(); }
  });
})();
