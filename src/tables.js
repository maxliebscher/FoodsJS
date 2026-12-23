import { worldTables } from './world/tables.js'
// Period tables. Positions are metres on the table top, [kind, x, z, turn, left, y].
const table = (id, year, de, en, room, items, more = {}) => ({ id, region: 'europe', year, de, en, room, items, ...more })
export const tables = Object.freeze([
  table('celts', -80, 'Keltischer Herd', 'Celtic hearth', { top: 'planks', wall: 'hearth', key: 0xffb066, fill: 0x54687e, power: 3.4 }, [
    ['saltham', .06, -.16, .15], ['beanpot', -.3, -.13, .5], ['millet', -.13, .11, .4], ['barleycakes', .22, .13, -.2], ['honeycomb', .02, .25, .5], ['hazelnuts', -.32, .2, 0], ['mead', -.02, .02, 0], ['mead', .38, -.05, 1]]),
  table('rome', 150, 'Cena in Trier', 'Cena in Roman Trier', { top: 'marble', wall: 'fresco', key: 0xfff0d2, fill: 0xa8c0dc, power: 3.8 }, [
    ['lucanica', -.03, -.02, .1], ['panis', .3, -.12, .3], ['figs', -.33, -.12, .3], ['moretum', -.27, .18, .2], ['romaneggs', .23, .16, 0], ['olives', -.08, .19, 0], ['globi', .04, -.24, 0], ['oysters', .02, .37, .3], ['mulsum', .11, .23, 0], ['winejug', -.17, -.29, -.6], ['mulsum', -.13, .08, 1]]),
  table('peasant', 1430, 'Bauerntisch im Mittelalter', 'A medieval farm table', { top: 'planks', wall: 'hearth', key: 0xffbe7c, fill: 0x54647a, power: 3.2 }, [
    ['peasepottage', -.02, .14, 0], ['barleycakes', -.27, -.08, .4], ['friedegg', .2, -.03, -.4], ['cheesewheel', -.02, -.23, .3], ['applebowl', .37, -.3, 0], ['beer', .16, .2, .4], ['hazelnuts', -.2, .19, 0]]),
  table('court', 1450, 'Königsmahl', 'A royal feast', { top: 'cloth', wall: 'tapestry', key: 0xffc684, fill: 0x51607c, power: 3.8 }, [
    ['sucklingpig', 0, -.05, .12], ['raisedpie', -.42, .16, .2, .8], ['capon', .43, .16, -.4], ['pike', -.03, .27, -.06], ['cheesewheel', .43, -.24, .5], ['applebowl', -.42, -.25, 0], ['gingerbread', -.1, .47, .3], ['trencher', .2, .43, .2], ['winecup', -.27, .37, 0], ['winecup', .4, .36, 0], ['winecup', -.24, -.27, 0], ['grapes', .1, -.33, .4]], { wide: true }),
  table('larder', 1780, 'Wintervorrat', 'Winter stores', { top: 'planks', wall: 'logs', key: 0xffe6c0, fill: 0x9aa8b8, power: 4 }, [
    ['wheatsheaf', -.47, -.17, 0], ['onionrope', -.03, -.27, .3, 1, .08], ['driedherbs', .19, -.27, 0, 1, .27], ['driedherbs', .39, -.27, 1.4, 1, .27], ['farmloaf', -.07, .03, -.55, .62], ['onionbraid', .33, -.03, .12], ['herbbunch', -.36, .29, -.25], ['wheatgrain', .08, .29, 0], ['wheatears', .41, .27, .2], ['cobnuts', -.12, .27, 0], ['hazelnutpile', .24, .14, 0]], { size: [1.44, .92], rise: .17 }),
  table('hunger', 1817, 'Jahr ohne Sommer', 'The year without a summer', { top: 'poor', wall: 'dark', key: 0xc4d4e6, fill: 0x46525e, power: 2.5 }, [
    ['watersoup', -.1, .07, 0], ['faminebread', .13, -.06, .4], ['jacketpotatoes', .16, .17, 0], ['waterjug', -.2, -.15, .6]], { lean: true }),
  table('belle', 1900, 'Sonntagstafel um 1900', 'Sunday dinner around 1900', { top: 'damask', wall: 'parlour', key: 0xffe4be, fill: 0x8893a4, power: 3.4 }, [
    ['roastgoose', 0, -.13, .2], ['sauerbraten', -.19, .22, .1], ['consomme', .19, .24, 0], ['gugelhupf', -.39, -.14, .3], ['winejelly', .38, -.13, 0], ['carp', .06, .5, .1], ['riesling', -.02, .13, 0], ['riesling', .35, .11, 0], ['redwine', -.36, .1, 0]], { wide: true }),
  table('swede', 1917, 'Steckrübenwinter', 'The turnip winter', { top: 'poor', wall: 'kitchen', key: 0xd5dde6, fill: 0x55606a, power: 2.6 }, [
    ['turnipstew', -.09, .11, 0], ['warbread', .1, -.11, .2, .5], ['turnipcutlet', .19, .13, .3], ['ersatzcoffee', -.24, -.06, .8]], { lean: true }),
  table('rubble', 1947, 'Hungerwinter 1947', 'Hunger winter 1947', { top: 'oilcloth', wall: 'kitchen', key: 0xe4e2d8, fill: 0x667080, power: 2.9 }, [
    ['nettlesoup', -.12, .1, 0], ['cornbread', .1, -.1, .3], ['lardbread', .17, .13, .1], ['ersatzcoffee', -.21, -.12, .5], ['jacketpotatoes', -.02, .33, .2]], { lean: true }),
  table('miracle', 1958, 'Wirtschaftswunder', 'Party buffet, 1958', { top: 'laminate', wall: 'fifties', key: 0xfff2da, fill: 0xb7c9d6, power: 3.6 }, [
    ['cheesehedgehog', -.03, -.09, 0], ['toasthawaii', -.27, .1, .2], ['russianeggs', .22, .13, 0], ['potatosalad', -.02, .21, .1], ['frankfurterkranz', .3, -.18, .2], ['beer', -.27, -.16, .5], ['berliner', -.02, -.37, .3], ['redwine', .13, -.03, 0]]),
  table('saxony', 1900, 'Sächsische Kaffeetafel', 'Saxon coffee table', { top: 'damask', wall: 'parlour', key: 0xffecd0, fill: 0x94a4b8, power: 3.6 }, [
    ['stollen', .02, -.16, .12], ['eierschecke', -.27, .02, .2], ['quarkkeulchen', .25, .1, .1], ['larks', -.02, .07, .4], ['allerlei', -.2, .28, .1], ['potatosoup', .11, .3, 0], ['coffee', .34, -.13, .6], ['coffee', -.38, -.14, -.5]]),
  table('pfalz', 1985, 'Pfälzer Weinlese', 'Palatinate harvest supper', { top: 'planks', wall: 'vineyard', key: 0xffd09a, fill: 0x8ca8cc, power: 4 }, [
    ['pfalzplate', -.05, .14, .1], ['onionpie', -.3, -.13, .3], ['dampfnudeln', .27, -.17, -2.5], ['winesauce', .09, -.24, 0], ['weckworscht', .28, .17, .1], ['schorle', -.09, -.07, 0], ['schorle', .12, .34, 0], ['chestnuts', -.33, .18, 2.6], ['grapes', -.1, -.33, .3]]),
  table('europe', 1995, 'Reise durch Europa', 'Across Europe', { top: 'light', wall: 'light', key: 0xfff3e0, fill: 0xb8c9da, power: 3.8 }, [
    ['paella', -.02, -.13, 1.8], ['pizza', -.33, .1, .4], ['smorrebrod', .02, .15, .05], ['baguette', .36, -.2, -.35], ['pierogi', .33, .1, 0], ['croissant', -.33, -.23, .2], ['redwine', .17, .02, 0], ['strudel', .13, .33, .3], ['coffee', -.12, .33, .5]]),
  table('street', 2024, 'Imbiss heute', 'Street food today', { top: 'light', wall: 'fifties', key: 0xfff1dd, fill: 0xa8bfd6, power: 3.8 }, [
    ['doener', -.19, -.03, .15], ['burger', .05, -.1, .2], ['currywurst', .05, .11, .1], ['schnitzel', .3, .04, .2], ['pretzels', -.08, -.28, 0], ['friedegg', .25, -.24, .7], ['beer', -.21, .16, 2.2]]),
  table('sweets', 1975, 'Nachtische', 'Dessert trolley', { top: 'marble', wall: 'parlour', key: 0xfff0dc, fill: 0xa4b2c4, power: 3.7 }, [
    ['blackforest', 0, -.1, .3], ['spaghettiice', .29, .05, 0], ['rotegruetze', -.09, .16, 0], ['waffles', -.31, .03, .2], ['strudel', .12, .2, .1], ['berliner', .3, -.21, .2], ['winejelly', -.28, -.22, 0], ['coffee', .33, .25, .4]]),
  ...worldTables
].sort((a, b) => a.year - b.year))
