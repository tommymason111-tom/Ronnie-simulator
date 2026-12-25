// 5-A-SIDE: what the narrator says about it. Fixed words only (js/narrator.js plays a line from its clip; one with no clip yet is shown
// as a caption and not heard), nobody's name in them. No imports. The clips: `node tools/narrator_lines.mjs`, then `python3 tools/voices.py narrator
// nPczCjzI2devNBz1zQrb --emphasis` makes the new ones; fetched only when somebody goes into 5-a-side (js/voices.js fetchFives)
export const LINES = {
  start: ['Five a side. Ten people. One pie.', 'Under the lights. Over the hill.', 'Welcome to the cage. Mind the goalpost.', 'Boots on. Bellies in.'],
  kickoff: ['And they are off. Some of them slowly.', 'Off we go.', 'The whistle. The hope. The wheezing.'],
  goal: ['GOAL! Put that on a mug.', 'Top bins. Bottom bins. All the bins.', 'That is in. That is very in.', 'What a finish. What a tummy.', 'The net bulges. So do several shirts.', 'Somebody ring their mum.', 'Lovely stuff. Simply lovely stuff.', 'He will be telling people about that for eleven years.'],
  own: ['That is the wrong net. That is the wrong net!', 'An own goal. Lovely finish, mind.', 'He has scored. Against himself.'],
  winner: ['Next goal wins. Everybody panic.', 'Golden goal. Golden knees.'],
  late: ['One minute left. Two lungs left. Between ten of them.', 'Last minute. Everyone up!'],
  save: ['Saved! With the belly!', 'What a save. He was only tying his lace.', 'Denied. Absolutely denied.', 'Safe hands. Greasy, but safe.'],
  post: ['Off the woodwork!', 'The post! The poor post.', 'So close. So very clangy.'],
  miss: ['That one is in the car park.', 'Over the fence. Somebody fetch that.', 'That has gone out to sea.', 'He has cleared the tea hut.'],
  meg: ['MEGS!', 'Straight through his legs. Disgraceful. Do it again.', 'Nutmegged. In front of everyone.'],
  tackle: ['Clean as a whistle.', 'He has had his dinner money and his ball.'],
  foul: ['Oh, that is naughty.', 'The ref has seen that. The ref has seen everything.', 'That is a foul in any pub.'],
  pen: ['PENALTY!', 'He points to the spot. The other spot. That spot.'],
  card: ['Into the book. It is quite a long book.', 'Yellow card. He looks delighted.'],
  bin: ['Sin bin. There is a pie in there. He has done that on purpose.'],
  scran: ['There is scran on the pitch. I repeat, scran on the pitch.', 'Somebody has thrown a snack on. Focus, everybody.'],
  eat: ['He is eating. He is eating during the match.', 'Nutrition. Of a sort.'],
  sig: ['Oh, here we go.', 'He has been practising that. In the kitchen.'],
  half: ['Half time. Oranges. And by oranges, I mean pies.', 'Half time. Somebody check on them.'],
  pens: ['Penalties. Nobody look at the goalkeeper.', 'It is penalties. I cannot watch. I will watch.'],
  won: ['Full time. Glory. Then crisps.', 'They have done it. Limp home, heroes.'],
  lost: ['Full time. Nobody speak in the car.', 'Beaten. Blame the pitch.'],
  drew: ['Full time. Honours even. Knees less so.'],
  cup: ['They have won the cup! It holds four pints!'], cupout: ['Out of the cup. Straight to the kebab shop.'],
};
