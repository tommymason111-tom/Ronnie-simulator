// THE FALLING FOOD'S SHADOW as it was till 2.31.460: a live filter on each piece (and on the icon in it), and no picture behind it. For foodshade.test.mjs (do they look the same?) and
// loadinstant.test.mjs PART=bisect WHICH=food (does WebKit live through it?)
export const OLDFOOD = `#rain span{filter:drop-shadow(0 4px 4px rgba(0,0,0,0.35))!important} #rain i.rsi > svg{filter:drop-shadow(0 1px 0 rgba(0,0,0,0.35))!important} #rain i.rsi::before{display:none!important}`;
