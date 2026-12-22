// What is served where. tools/lay.mjs finds the places and writes src/world/tables.js.
const at = (id, region, year, de, en, room, menu) => ({ id, region, year, de, en, room, menu })
const look = (top, wall, key, fill, power) => ({ top, wall, key, fill, power })
export const menus = [
  at('iceage', 'europe', -32000, 'Lager der Eiszeit', 'Ice Age camp', look('slab', 'cave', 0xffa65a, 0x4f6078, 3.4), 'firehaunch marrowbones foragedberries wildroots firemussels driedmeat'),
  at('babylon', 'orient', -1750, 'Tafel in Babylon', 'A meal in Babylon', look('clay', 'mosaic', 0xffd9a0, 0x90a4bc, 3.6), 'babylonstew lentilsoup strawbeer pomegranate mersu pita'),
  at('egypt', 'africa', -1350, 'Festmahl am Nil', 'Feast on the Nile', look('mat', 'egypt', 0xffe2ae, 0x9db2c4, 3.8), 'roastduck nilefish emmerbread melon dates tigernutcakes nilebeer nilebeer'),
  at('athens', 'europe', -400, 'Symposion in Athen', 'Symposium in Athens', look('marble', 'aegean', 0xfff0d0, 0xa4c0dc, 3.8), 'octopus mullet sheepcheese tiganites olives figs kylix kylix'),
  at('hangzhou', 'asia', 1200, 'Garküche in Hangzhou', 'Hangzhou cookshop', look('lacquer', 'lattice', 0xffd8a2, 0x7f8ca0, 3.5), 'steamedfish baozi noodlesoup mooncakes tanghulu stirgreens congee whiskedtea'),
  at('tenochtitlan', 'americas', 1500, 'Tafel in Tenochtitlan', 'A table in Tenochtitlan', look('mat', 'stepfret', 0xffdba0, 0x92a6ba, 3.7), 'turkeychilli tamales corncobs tortillas blackbeans guacamole chocolatefoam chocolatefoam'),
  at('cuzco', 'americas', 1510, 'Erntefest in Cuzco', 'Harvest in Cuzco', look('aguayo', 'andes', 0xfff0d6, 0x9cbadc, 3.8), 'cuy andeanpotatoes quinoa chuno chicha chicha'),
  at('mughal', 'asia', 1640, 'Hof der Moguln', 'Mughal court', look('persian', 'jali', 0xffdca8, 0x8c98b0, 3.8), 'biryani naan seekhkebab dal mangoes jalebi lassi lassi'),
  at('polynesia', 'oceania', 1750, 'Erdofen in Polynesien', 'Earth oven in Polynesia', look('leafmat', 'lagoon', 0xfff0cc, 0x9cc4dc, 3.9), 'umupork breadfruit leaffish poi bananas coconuts'),
  at('ship', 'edge', 1760, 'Offiziersmesse auf See', 'Mess at sea', look('planks', 'cabin', 0xffd29a, 0x6f8aa0, 3.4), 'saltbeef hardtack lobscouse limes grog grog'),
  at('topkapi', 'orient', 1780, 'Topkapı-Palast', 'Topkapı Palace', look('ottoman', 'iznik', 0xffe6bc, 0x96a8c0, 3.8), 'jewelpilaf shishkebab baklava dolma lokum turkishcoffee turkishcoffee rosesherbet'),
  at('edo', 'asia', 1820, 'Abend in Edo', 'Evening in Edo', look('tatami', 'shoji', 0xffe6c2, 0x9aa8b8, 3.6), 'nigiri soba tempura onigiri dango misosoup greentea'),
  at('newengland', 'americas', 1870, 'Erntedank in Neuengland', 'Thanksgiving in New England', look('linen', 'parlour', 0xffe0b4, 0x8a96a6, 3.6), 'roastturkey pumpkinpie mashedpotatoes cranberrysauce applebowl redwine redwine'),
  at('russia', 'europe', 1890, 'Russischer Winter', 'Russian winter', look('linen', 'logs', 0xffdcb0, 0x8ea6c4, 3.5), 'samovar kulebyaka blini borscht picklebowl russiantea russiantea'),
  at('korea', 'asia', 1891, 'Hanok in Korea', 'Korean hanok', look('lacquer', 'hanok', 0xffe4bc, 0x94a2b2, 3.6), 'bibimbap galbi banchan songpyeon kimchi'),
  at('marrakesh', 'africa', 1899, 'Riad in Marrakesch', 'Riad in Marrakesh', look('zellige', 'riad', 0xffdca6, 0x94acc0, 3.8), 'couscous tagine orangesalad silverpot minttea minttea'),
  at('ethiopia', 'africa', 1901, 'Hochland von Äthiopien', 'Ethiopian highlands', look('mat', 'highland', 0xffe2b0, 0x9cb4c8, 3.8), 'injera jebena kolo tej tej'),
  at('arctic', 'edge', 1902, 'Küste der Arktis', 'Arctic coast', look('slab', 'ice', 0xffe8d4, 0xa4c0dc, 3.4), 'driedchar sealmeat bannock akutaq'),
  at('rio', 'americas', 1930, 'Samstag in Rio', 'Saturday in Rio', look('cement', 'bay', 0xffeac4, 0x9cc0d8, 3.9), 'feijoada riceorange paodequeijo coffee coffee'),
  at('pampas', 'americas', 1934, 'Asado in der Pampa', 'Asado on the pampas', look('planks', 'pampas', 0xffcf96, 0x86a2c0, 3.9), 'asado empanadas alfajores mate redwine'),
  at('australia', 'oceania', 1935, 'Weihnacht im Outback', 'Outback Christmas', look('light', 'outback', 0xffe4b8, 0x92b2d0, 3.9), 'pavlova meatpies lamingtons prawns damper'),
  at('kerala', 'asia', 1950, 'Mittag in Südindien', 'South Indian lunch', look('leafmat', 'grove', 0xfff0cc, 0xa0c0c4, 3.8), 'sadya dosa idli coconuts filtercoffee filtercoffee'),
  at('diner', 'americas', 1955, 'Diner an der Route 66', 'Route 66 diner', look('counter', 'diner', 0xfff2dc, 0xa8c4cc, 3.7), 'bbqribs hotdog pancakes applepie donuts milkshake milkshake'),
  at('beirut', 'orient', 1960, 'Mezze in Beirut', 'Mezze in Beirut', look('cement', 'corniche', 0xfff0d2, 0xa4c2dc, 3.9), 'hummus falafel tabbouleh pita olives turkishcoffee turkishcoffee'),
  at('westafrica', 'africa', 1965, 'Hoffest in Westafrika', 'West African courtyard', look('wax', 'painted', 0xffe8bc, 0x98b8c8, 3.9), 'thieboudienne jollof fufu suya akara plantains bissap bissap'),
  at('orbit', 'edge', 2001, 'Abendessen im Orbit', 'Dinner in orbit', look('white', 'station', 0xf4f8ff, 0xa4b8cc, 3.2), 'spacepouches spacetortilla spacefruit spacedrink'),
  at('nightmarket', 'asia', 2005, 'Nachtmarkt in Südostasien', 'Southeast Asian night market', look('steel', 'lanterns', 0xffc88a, 0x5f6c98, 3.7), 'pho padthai nasigoreng banhmi satay springrolls tropicalfruit')
]
