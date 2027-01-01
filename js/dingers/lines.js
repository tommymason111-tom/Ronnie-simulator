// EVERYTHING DYLAN SAYS IN HIS WORKSHOP (the owner, 2026-12-30: "lots of different animations and phrases for this and people choosing diffferent things and different people coming in"). A bubble over his
// head (talk.js), and a clip of each in a young Essex lad's voice (js/voices.js shopSay): node tools/dingers_lines.mjs writes them out for tools/voices.py. Changed a line? Its old clip's no good: run both again.
//   line(kind, key) -> { t: what he says, act: what he does with it (js/dingers/acts.js) }, never the same one twice running; null: he's nothing to say about that
//   kind     key                  when
//   hello    who                  they've come in (dylan: it's his own shop)          again    ''     straight back in
//   car      a car (garage.js)    it's been picked, and the answer to its joke         locked   ''     anything that isn't theirs yet
//   tab      a tab (menu.js)      opened                                              item     a line of the menu, or 'ball'
//   trailOn, ballOn, fit, std ''  one's been put on; a part has; it's back to standard whose   ''     whose car is it
//   same     ''                   the car they're already in                          bye      ''     out of the shop, back to the cars
//   idle     ''                   nobody's touched anything for a bit
// [words, act, tag]. tag: how it's said, one of eleven_v3's, only where a line needs it: never shown. In the order they matter, which is the order they're made in.
// TO BE SAID OUT LOUD: no brackets, no signs, no capitals but the odd word he leans on. All of them with their tags are 11,000 letters at most (tests/dingersmenu.test.mjs counts), and one's two lines of a bubble.
// Song and record titles are fine, the words of songs never are. Nothing private, nobody's age, no real addresses. British
const CH = '[cheeky]', LA = '[laughs]', EX = '[excited]', SA = '[sarcastic]', SI = '[sighs]', WH = '[whispers]', PR = '[proud]', SH = '[shocked]';
const T = {
  hello: {
    ronnie: [['Oi oi, Ronnie! Wipe your hands, mate.', 'helloBig', EX], ['Ron, sit in the middle. It tips over.', 'hello'], ['Hide the sandwiches. Ronnie\'s here.', 'tut', WH]],
    tommy: [['Tommy! No, you can\'t borrow my good spanner.', 'hello'], ['Here he is. Come to tell me I\'m doing it wrong.', 'tut', SI], ['Tommy! You still owe me for that door, bruv.', 'clipboard']],
    chloe: [['Chloe! Does Ronnie know yours is nicer?', 'helloBig', CH], ['Alright, Chloe. Chester can sit up front.', 'hello'], ['Finally. Somebody with taste.', 'helloBig', SI]],
    lewis: [['Lewis! Put it down, mate. I\'ve got a jack for that.', 'helloBig', LA], ['Arms like that, and you can\'t change a tyre.', 'tut', SA], ['Big Lew! Skipped legs again, did we?', 'hello', CH]],
    harry: [['Harry! Up the Irons! Who is she this week?', 'helloBig', EX], ['You after a motor, mate, or a date with one?', 'think', CH], ['Proper club, terrible aftershave. Come in.', 'hello']],
    aidan: [['Aidan! Kettle\'s on. No, it\'s only tea.', 'tea'], ['Just the one car, is it? Course it is.', 'hello', SA], ['An Irons man! You can have the good seat.', 'helloBig', PR]],
    noah: [['Noah, don\'t lean on that. Too late.', 'tut', SI], ['The door was open, Noah. It was open!', 'tut', SH], ['You break it, I fix it. Lovely business.', 'helloBig', CH]],
    oliver: [['Ollie! No filming. None of this has passed.', 'hello'], ['Get my good side, Ollie. It\'s the front.', 'liam', PR], ['Is this live? Oi oi! No refunds!', 'helloBig', EX]],
    dylan: [['Look who it is. Me. My best customer.', 'himself', PR], ['Dylan, you handsome devil. Mates\' rates?', 'himself', CH], ['Me again. I never pay, that mug.', 'himself', SI]],
    connor: [['Connor! Leave the meter running, mate.', 'hello'], ['One quick look, he says. See you Sunday.', 'tut', SA], ['Connor! Aidan says you\'re the bad driver.', 'helloBig', CH]],
    ethan: [['Ethan\'s here. His nose got in a minute ago.', 'hello', CH], ['Oi! Not on the bonnet with that can.', 'tut'], ['Ethan! Mind your nose on the shutter.', 'helloBig']],
    ian: [['It\'s Lewis\'s dad. Say nothing about the wiring.', 'hello', WH], ['Ian, is that barbecue in the boot still lit?', 'think', SH], ['Go on, Ian. Tell me how it\'s done.', 'hello', SI]],
    alfie: [['Alfie! New tattoo, or is that an oil leak?', 'helloBig', CH], ['No, Alfie. It\'s got enough spoiler, bruv.', 'tut'], ['Chelsea\'s in. Somebody count the spanners.', 'hello', WH]],
    aidanw: [['How\'s the knee? Mine\'s worse. Sit down.', 'knee'], ['Other Aidan! Two good knees between us, mate.', 'knee', LA], ['A bad knee, and he\'s Spurs. Get him a chair.', 'hello', SI]],
    ben: [['Ben! New hair, old car. Sort it out, mate.', 'helloBig', CH], ['Lovely hairline. I could paint that on a bonnet.', 'hello'], ['Chef! Do not look in that kettle.', 'tea', SH]],
    joe: [['Joe! No worms in here. There\'s oil down.', 'helloBig'], ['The lads have gone, Joe. Fancy a cuppa?', 'tea'], ['Longer than a guitar solo, that. I love it.', 'love', PR]],
  },
  car: {
    ronnie: ['Yeah, he passed it. I gave him a napkin.', 'swap', CH], ronnie2: ['That\'s not oil, mate. That\'s mayo.', 'tut'], ronnie3: ['Took it for a test drive. Woke up Thursday.', 'swap'], ronnie4: ['I\'ve asked that van for one Oasis song. One.', 'tut', SI], ronnie5: ['No carpets. Less to hoover.', 'swap'], ronnie6: ['Lovely paint. Where is it?', 'tut'], ronnie7: ['Take me back to last Friday.', 'swap'], ronnie8: ['Had five cans, that.', 'swap'],
    tommy: ['Three wheels. I\'ve looked for the other one.', 'swap'], tommy2: ['Sprouts up the exhaust. That was me.', 'swap', LA], tommy3: ['Blow them candles out before I weld it.', 'think'], tommy4: ['Keys are in it. That\'s the problem, innit.', 'think', SI], tommy5: ['Roof bars. For what, Tommy?', 'swap'], tommy6: ['Don\'t head that one.', 'tut'], tommy7: ['That don\'t fit in my bottle bin.', 'swap'],
    chloe: ['There\'s a slug in the gearbox. He\'s staying.', 'swap'], chloe2: ['I\'ve rewired that. Or it\'s noodles.', 'think'], chloe3: ['Best driver out of all of you, that dog.', 'love', PR], chloe4: ['I sanded it. Orange all the way down.', 'swap'],
    lewis: ['Can\'t see in, can\'t see out. Can\'t pass it.', 'tut'], lewis2: ['Shake well before use. It does that itself.', 'swap'], lewis3: ['Bubbles! Sorry. West Ham thing.', 'bubble', EX], lewis4: ['Park it where you like. Who\'s gonna moan?', 'swap', CH], lewis5: ['Tell nobody who he is. Hide the vest.', 'swap'], lewis6: ['Roof\'s off. I\'m not finding it for him.', 'swap'], lewis7: ['Nobody sits on the protein\'s seat.', 'swap'], lewis8: ['Indicators work. Never been tried.', 'swap'],
    harry: ['Hoovered that. Eleven odd earrings, bruv.', 'swap', LA], harry2: ['I asked for a lolly. He cried.', 'think'], harry3: ['It hissed at me. I only wanted a look.', 'swap', SH], harry4: ['I took him some bread. He looked well sad.', 'swap'],
    aidan: ['Runs on stout. Stops for crisps.', 'love'], aidan2: ['Went in to fix the till. Two hours ago.', 'swap'], aidan3: ['One wheel does what it likes. Proper Liam.', 'liam', CH], aidan4: ['Found the remote, a pie, and Aidan in that.', 'swap'], aidan5: ['Sip it. Don\'t skid it.', 'swap'],
    noah: ['That was my wall, Noah. Good wall, that.', 'tut', SI], noah2: ['That\'s not a wheel, bruv. That\'s an egg.', 'think'], noah3: ['My best tray was under that. It\'s a poster now.', 'tut', SI], noah4: ['Clean top on, mate! Point it over there!', 'swap', SH], noah5: ['It grinned at me. I left.', 'swap'],
    oliver: ['It ran over a crisp. New floor, that needed.', 'tut'], oliver2: ['There was an engine in there. Was.', 'swap'], oliver3: ['Film this, Ollie. Me, not passing it.', 'liam', CH], oliver4: ['Flat out, that\'s a brisk walk with a siren.', 'swap', SA], oliver5: ['Checked under the bun, Ollie. It\'s all sausage.', 'swap'], oliver6: ['Oiled your chain. Done.', 'swap'], oliver7: ['No car? I\'ll do your laces.', 'swap'],
    dylan: ['My first motor. My first office, and all.', 'love', PR], dylan2: ['The volume is the handbrake.', 'guitar', PR], dylan3: ['Eighty eight keys. None of them start it.', 'swap'], dylan4: ['It\'s been out for years. Pass the duck.', 'bubble'], dylan5: ['One big bus. One niblet.', 'swap'], dylan6: ['Lamppost came out of nowhere.', 'think'],
    connor: ['Nobody\'s paid, nobody\'s got out. Lovely lads.', 'swap'], connor2: ['We\'ll need one of them. One day. One day.', 'love', SI], connor3: ['That\'s not rust, mate. It\'s just ripe.', 'swap'], connor4: ['Don\'t wash it! It\'s the mud holding it up.', 'tut', SH], connor5: ['It\'s been eyeing my chips.', 'think'],
    ethan: ['Opened the bonnet too quick. I\'m still sticky.', 'swap'], ethan2: ['It was fourteen. I missed my dinner.', 'swap', CH], ethan3: ['Turned it off and on. That\'s a full service.', 'clipboard', PR], ethan4: ['Hold on tight. The brakes are off a pram.', 'swap'],
    ian: ['It\'s got a leak. What\'s it leaking? We\'re indoors.', 'think'], ian2: ['It\'s overheating. No, leave it, sausages are on.', 'swap'], ian3: ['He says it fought him. It came in on a lorry.', 'think', WH], ian4: ['Kettle, bed, no brakes. I\'d move in tomorrow.', 'love'], ian5: ['Smells lovely. Needs an egg.', 'love'],
    alfie: ['That spoiler\'s got its own weather, bruv.', 'swap'], alfie2: ['Laces have gone. So\'s my knee. Same match.', 'knee', SI], alfie3: ['Lovely. Dragon\'s got three elbows, mind.', 'think'], alfie4: ['One seat. So who\'s pushing it?', 'swap', CH], alfie5: ['I wanted one in my tea.', 'swap'],
    aidanw: ['Same knee as me, that. Same parts and all.', 'knee'], aidanw2: ['Dusted that. There was nothing in the way.', 'rag', SA], aidanw3: ['Nee naw? Knee naw. You can have that.', 'knee', LA], aidanw4: ['Woke me up at five. I was in a bin!', 'tut'], aidanw5: ['Went in for milk. Came out with that.', 'swap'],
    ben: ['It doesn\'t need a service. It needs a trim.', 'swap'], ben2: ['Don\'t book it in for December. It panics.', 'clipboard'], ben3: ['Four rings, no brakes. Lovely egg, though.', 'love'], ben4: ['No wheels! You know how happy I am?', 'love', EX], ben5: ['He\'s got the window seat.', 'swap'], ben6: ['It overtook me once. Uphill.', 'swap'],
    joe: ['Parked the front. The back\'s coming Friday.', 'swap'], joe2: ['First clean that floor\'s had. Leave it on.', 'love'], joe3: ['Central locking\'s a zip. I respect that.', 'swap'], joe4: ['An apple a day keeps me in work.', 'swap', CH],
  },
  tab: {
    builds: [['I do the whole job. You stand there and cry.', 'builds', PR], ['It\'s like an album, a build. No fillers.', 'builds'], ['I\'ve done drawings. I\'m a professional.', 'builds']],
    cosmetics: [['Claret or blue? There\'s only two colours.', 'spray'], ['Sprayed an Oompa Loompa once. Came up lovely.', 'spray'], ['Make it pretty. Nobody asks about the brakes.', 'spray', CH]],
    bodywork: [['Bumpers, bonnets, all sorts. Some of it matches.', 'body'], ['That\'s not a dent, mate. That\'s character.', 'body', SA], ['Two hammers, crossed. That\'s how you know.', 'body', PR]],
    performance: [['They all drive the same. So it\'s you, then.', 'engine', CH], ['I\'ve put it through an amp. Louder is faster.', 'engine'], ['Same engine in all of them. I got a deal.', 'engine', WH]],
    wheels: [['Round ones. I learnt that early on.', 'wheel'], ['Four each. Tommy\'s got three. Don\'t start.', 'wheel'], ['Kick that. Not with that knee! Other leg.', 'wheel', SH]],
    interior: [['Sit in it. Go on. Do the noises.', 'inside', CH], ['One album in that stereo. You\'re welcome.', 'inside', PR], ['Mind that seat. I live in it.', 'inside']],
  },
  locked: { '': [['Not yet, mate. Rules. My rules.', 'locked'], ['Go and win something. I believe in you.', 'locked', SA], ['Look, don\'t touch. I tell Noah that.', 'locked'], ['Leave it out, bruv. That\'s not yours.', 'locked'], ['You\'ve not earned that. Nor have I.', 'locked', SI], ['Hands off. I\'d only have to tell myself off.', 'locked']] },
  item: {
    trail: [['This one works! Pick one! It actually works!', 'yes', EX], ['That\'s what comes out the back. Behave.', 'tut', CH]],
    ball: [['I\'ve got ten. One of them\'s an egg.', 'think'], ['Any you like. Not near my clocks.', 'tut']],
    kit: [['Nose to tail. I\'ve drawn it on a napkin.', 'builds', PR], ['The full works, while you have a cuppa.', 'tea']],
    paint: [['Any colour. I\'m only looking at the claret.', 'spray'], ['I\'ll cover the windows this time.', 'spray', SI]],
    stickers: [['Every sticker\'s five mile an hour. Fact.', 'yes'], ['The hammers one\'s mine. Jog on.', 'tut']],
    plate: [['I wanted Dinger. Some mug\'s got it.', 'tut', SI], ['No swearing on it. I\'ve tried.', 'think']],
    neon: [['Lights underneath. So you can find your knees.', 'knee'], ['Blue under, claret on top. Beautiful.', 'love', PR]],
    tint: [['So dark you\'ll hit the shutter. I did.', 'think'], ['Nobody can see you singing, mate.', 'liam', WH]],
    fbump: [['It\'s for bumping. Clue\'s in the name, innit.', 'body', SA], ['I\'ve got one off a bus. Nearly fits.', 'think']],
    rbump: [['That\'s for when Noah\'s behind you. He is.', 'body', WH], ['Same as the front. Worse life.', 'body', SI]],
    bonnet: [['Lift it, look sad, shut it. That\'s the trade.', 'engine'], ['Bit of a scoop on it. Or a bird box.', 'think']],
    skirts: [['Side skirts, Harry. On a car. Calm down.', 'tut', CH], ['Low as you like. Mind the drains.', 'body']],
    spoiler: [['Big as a bench. You can sit on it.', 'body'], ['Alfie\'s had four. He\'s barred.', 'tut']],
    roof: [['Sunroof, moonroof. It\'s all just a hole.', 'body'], ['I\'m small, me. I fit under anything.', 'lean', PR]],
    topper: [['A duck on a stick. That\'s engineering.', 'body'], ['So you can find it in a car park.', 'yes', CH]],
    engine: [['Don\'t touch the red wire. Or the other one.', 'engine', SH], ['Starts lovely. Stops when it likes.', 'engine']],
    gearbox: [['First, second, second. Second\'s the best.', 'liam', PR], ['There\'s a plectrum in there. Leave it.', 'think']],
    brakes: [['Never needed them. There\'s always a wall.', 'think'], ['They squeak in E. I play along.', 'guitar']],
    suspension: [['Ronnie sat in it once. It\'s a sledge now.', 'tut', SI], ['If it bounces, it\'s working.', 'yes']],
    turbo: [['It goes whee. I do that bit myself.', 'love', LA], ['Second hand, that. It was a hand dryer.', 'think', WH]],
    boost: [['Give it a shake. No! Don\'t shake it!', 'yes', SH], ['One tin and you\'ll see last Tuesday.', 'love']],
    rims: [['Shiny. You\'ll kerb them by the gate.', 'wheel', SI], ['I do my hair in them.', 'liam', PR]],
    tyres: [['Grip, no grip, or off a wheelbarrow.', 'wheel'], ['That one\'s flat at the bottom. They all are.', 'wheel']],
    smoke: [['Off the tyres, yeah? Not the engine.', 'wheel'], ['Claret smoke. I need a minute.', 'love', SI]],
    inside: [['Cream leather. And you eat in here, do you?', 'inside', SA], ['Claret inside. It\'s the law in this shop.', 'inside', PR]],
    seats: [['Stadium seats. They tip up when you score.', 'inside'], ['Mind the loose spring. Ask me how I know.', 'inside', SI]],
    steering: [['Turn left, it goes left. Mostly.', 'inside'], ['Fluffy cover? I\'m not judging. I am.', 'tut', SA]],
    dash: [['That light\'s always on. It\'s for the mood.', 'inside'], ['There\'s a sausage roll behind that. Vintage.', 'think']],
    stereo: [['One album, both sides. You know which.', 'liam', PR], ['Goes up to eleven. Then it goes in the skip.', 'guitar']],
    horn: [['Go on, press it. Everyone does.', 'horn', CH], ['It should play the second album. All of it.', 'horn']],
  },
  again: { '': [['Back already? I\'d just sat down.', 'lean', SI], ['That was quick. What fell off?', 'think', CH], ['Forget something? Is it a wheel?', 'hello'], ['You again! I\'ve not even washed the mug.', 'tea'], ['Knew it. They always come back.', 'yes', PR]] },
  bye: { '': [['Mind the step. There\'s no step.', 'bye'], ['Bring it back in one piece. Or a few.', 'bye'], ['Right. Kettle\'s going back on.', 'tea', SI], ['Drive safe or drive well. Pick one.', 'bye'], ['You know where I am. In the bin.', 'bye', CH], ['Laters. No refunds!', 'bye']] },
  trailOn: { '': [['Oh, that is lovely out the back.', 'love'], ['I\'d follow that. I\'d have to.', 'yes'], ['Turn it on and stand well back.', 'spray'], ['That\'ll clear the shop, that.', 'yes', LA], ['Beautiful. Don\'t ask where it goes.', 'think']] },
  ballOn: { '': [['Good bounce. I tested it on Ronnie.', 'love', CH], ['Not in here! Noah, I mean it!', 'tut'], ['Top corner, that. Or my window.', 'yes'], ['On my head! Not my knee!', 'knee', EX], ['Kick that at the away end.', 'love']] },
  idle: { '': [['Second album\'s the best. Don\'t even start.', 'guitar'], ['My knee says it\'s going to rain.', 'knee', SI], ['Cuppa? No? I\'ll have yours, then.', 'tea'], ['That bin\'s the staff room. Knock first.', 'lean'], ['Nobody\'s failed here. Nobody\'s passed, either.', 'clipboard'], ['Hear that engine? That\'s a B flat.', 'rag', PR],
    ['Bubbles are good for morale.', 'bubble'], ['I can play this and weld. Not both. Not again.', 'guitar'], ['I\'ve got a list of jobs. There\'s one on it.', 'clipboard'], ['Shades indoors. That\'s my qualification.', 'liam', PR], ['If it rattles, turn it up.', 'lean'], ['Two clocks, same time. One\'s for the music.', 'think'],
    ['Take your time. I get paid by the song.', 'guitar', SA], ['Who\'s moved my good hammer? The left one.', 'rag'], ['Days since the last knee? Nought.', 'knee', SI], ['That kettle\'s never boiled. Not once.', 'tea'], ['I\'d do a solo, but next door asked me not to.', 'guitar'], ['Quiet, innit? Like the away end.', 'lean']] },
  whose: { '': [['Whose is it today? They\'re on the board.', 'clipboard'], ['Pick a mate. I like most of them.', 'think'], ['Somebody else\'s motor? Cheeky. Go on.', 'yes', WH]] },
  std: { '': [['Nothing wrong with standard. I\'m standard.', 'yes'], ['As it left the factory. Or the skip.', 'think'], ['That\'s what\'s on it. Wasn\'t me.', 'rag'], ['Leave it like that and I\'ll get my tea.', 'tea']] },
  fit: { '': [['Done! Don\'t look underneath.', 'yes'], ['One screw left over. That\'s normal.', 'think'], ['Now that is a dinger!', 'love', EX], ['On it goes. That\'s never coming off.', 'yes'], ['I\'m a genius. Somebody write that down.', 'love', PR]] },
  same: { '': [['You\'re in it, mate. Look down.', 'tut', SI], ['That one. Yeah. The one you\'ve got.', 'think'], ['Same car, bruv. I\'ve not touched it.', 'yes']] },
};

// what's written on a page with nothing on it yet but STANDARD: it's read, never said. n: which line of the menu, so the one after says something else
const SOON = ['The rest\'s on order. Thursday, they said.', 'The good ones are on the van. The van\'s late.', 'I\'ve sent off for more. I put a stamp on it and everything.', 'There\'s more coming. I\'ve seen the catalogue.', 'I\'m still unpacking. Give me a minute. Give me a few.', 'I\'ve drawn some. I can\'t draw.', 'Watch this space. No, that space.'];
export const soon = (n) => SOON[n % SOON.length];

const last = new Map(), pick = (kind, key) => { const L = T[kind] && Object.hasOwn(T[kind], key) ? T[kind][key] : null; if (!L) return null; if (typeof L[0] === 'string') return L; const n = L.length, was = last.has(kind + key) ? last.get(kind + key) : -1; let i = Math.floor(Math.random() * (was < 0 ? n : n - 1)); if (was >= 0 && i >= was) i++; last.set(kind + key, i); return L[i]; };
let said = '';
export function line(kind, key = '') { let q = pick(kind, String(key)); if (q && q[0] === said) q = kind === 'car' ? pick('same', '') : pick(kind, String(key)); if (!q || q[0] === said) return null; said = q[0]; return { t: q[0], act: q[1] }; }
// all of it, in the order it matters: [{ kind, key, t, act, tag }], for its clips (tools/dingers_lines.mjs) and its test. And what's only ever read
export const every = () => Object.entries(T).flatMap(([kind, o]) => Object.entries(o).flatMap(([key, L]) => (typeof L[0] === 'string' ? [L] : L).map(([t, act, tag = '']) => ({ kind, key, t, act, tag })))), read = () => SOON;
