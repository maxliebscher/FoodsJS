// Every surface is a row of numbers read by one shader. Adding a food means
// adding a row, never a program. Colours are sRGB hex.
//   alt/altAmt     second colour that drifts through the first
//   speck/speckAmt pores, seeds or bubbles. pit > 0 sinks them, pit < 0 raises them
//   raw/rawAmt     look before cooking
//   airy           irregular pores of many sizes, open where heat is low and tight towards the crust
//   scale          noise tiles per metre, dots = the same for specks
//   trans          light that travels through the surface
//   mould, wilt, char, rot   how strongly time and heat act on it
const base = {
  alt: 0xffffff, altAmt: 0, speck: 0x000000, speckAmt: 0, raw: 0xffffff, rawAmt: 0, rot: 0x4a3418,
  rough: .6, metal: 0, bump: .25, scale: 45, dots: 90, trans: 0, pit: 0, airy: 0,
  mould: 1, wilt: 1, char: 1, powder: 0
}
const ware = { mould: 0, wilt: 0, char: 0 }
const rows = {
  // Baking
  crust:   { alt: 0x7a3f16, altAmt: .62, speck: 0xe9c790, speckAmt: .12, raw: 0xeeddb9, rawAmt: .92, rough: .62, bump: .42, scale: 26, dots: 70, wilt: .12 },
  darkcrust:{ alt: 0x2c170b, altAmt: .6, speck: 0xb99263, speckAmt: .16, raw: 0xb79b74, rawAmt: .9, rough: .74, bump: .6, scale: 30, dots: 60, wilt: .1 },
  crumb:   { alt: 0xffffff, altAmt: .1, speck: 0xc2904e, speckAmt: .46, raw: 0xf0dfbd, rawAmt: .5, rough: .93, bump: .3, scale: 47, dots: 83, pit: 1.1, airy: 1, trans: .16, wilt: .15 },
  ryecrumb:{ alt: 0x5b3a20, altAmt: .3, speck: 0x5e3c20, speckAmt: .4, raw: 0xa98a63, rawAmt: .4, rough: .95, bump: .4, scale: 71, dots: 97, pit: .9, airy: .55, trans: .05, wilt: .15 },
  // Even bubbles and grains: injera, morels, ship's biscuit, falafel.
  eyed:    { alt: 0xffffff, altAmt: .1, speck: 0x9c7443, speckAmt: .5, raw: 0xf0dfbd, rawAmt: .5, rough: .93, bump: .22, scale: 60, dots: 62, pit: 1.1, trans: .16, wilt: .15 },
  sponge:  { alt: 0xffffff, altAmt: .08, speck: 0x8a5a22, speckAmt: .4, raw: 0xf5e2b2, rawAmt: .5, rough: .93, bump: .2, scale: 80, dots: 130, pit: .7, trans: .16, wilt: .2 },
  lye:     { alt: 0x54321a, altAmt: .3, raw: 0xeeddb9, rawAmt: .92, rough: .36, bump: .16, scale: 24, wilt: .12 },
  glazed:  { alt: 0x8e4c18, altAmt: .4, raw: 0xf3e0b4, rawAmt: .92, rough: .32, bump: .16, scale: 28, wilt: .14 },
  pastry:  { alt: 0xb8752c, altAmt: .55, raw: 0xf3e3bf, rawAmt: .9, rough: .5, bump: .3, scale: 34, wilt: .1 },
  flaky:   { alt: 0x8f4c17, altAmt: .7, speck: 0xf5d79c, speckAmt: .15, raw: 0xf4e4c1, rawAmt: .9, rough: .48, bump: .75, scale: 60, wilt: .1 },
  fried:   { alt: 0x9c5417, altAmt: .55, speck: 0xf4cd7c, speckAmt: .25, raw: 0xefd9a6, rawAmt: .85, rough: .5, bump: .7, scale: 75, dots: 120, pit: -.6, wilt: .3 },
  // Meat and fish
  roast:   { alt: 0x3b1508, altAmt: .66, speck: 0xc98142, speckAmt: .1, raw: 0xd58d83, rawAmt: .95, rough: .33, bump: .55, scale: 34, dots: 60, trans: .06, rot: 0x46502f, wilt: .5 },
  meat:    { alt: 0xd9a888, altAmt: .38, raw: 0xb9393a, rawAmt: .9, rough: .5, bump: .5, scale: 85, trans: .16, rot: 0x4d5a3c, wilt: .5 },
  skin:    { alt: 0x84481a, altAmt: .55, speck: 0x6d2c08, speckAmt: .22, raw: 0xeec6a4, rawAmt: .94, rough: .27, bump: .4, scale: 26, dots: 110, pit: -.45, trans: .12, rot: 0x54583a, wilt: .7 },
  sausage: { alt: 0x5a1d0b, altAmt: .45, raw: 0xdd9d93, rawAmt: .8, rough: .27, bump: .12, scale: 28, trans: .14, rot: 0x545940, wilt: .7 },
  salami:  { alt: 0x5f1712, altAmt: .4, speck: 0xf0d3c1, speckAmt: .52, raw: 0xb9393a, rawAmt: .2, rough: .38, bump: .2, scale: 60, dots: 48, trans: .14, wilt: .5, mould: .6 },
  mince:   { alt: 0x52240f, altAmt: .6, speck: 0xb97a4b, speckAmt: .3, raw: 0xc2544d, rawAmt: .92, rough: .52, bump: 1.05, scale: 70, dots: 90, pit: -.8, rot: 0x4a4f30, wilt: .5 },
  fat:     { alt: 0xfff6e4, altAmt: .4, raw: 0xf5dcd0, rawAmt: .7, rough: .3, bump: .12, scale: 40, trans: .4, rot: 0xa99542, wilt: .4 },
  fish:    { alt: 0x55666c, altAmt: .45, speck: 0xdfe5e0, speckAmt: .58, raw: 0x8d9ea6, rawAmt: .5, rough: .26, metal: .22, bump: .15, dots: 60, pit: -.75, scale: 22, rot: 0x5e5c40, wilt: .8 },
  fillet:  { alt: 0xffffff, altAmt: .45, raw: 0xe8a28a, rawAmt: .4, rough: .36, bump: .55, scale: 60, trans: .3, rot: 0x8f8a52, wilt: .6 },
  bone:    { alt: 0xc7ae84, altAmt: .4, rough: .55, bump: .15, mould: .3, wilt: 0, char: .8 },
  // Dairy and egg
  cheese:  { alt: 0xffe59a, altAmt: .25, rough: .42, bump: .1, scale: 25, trans: .34, wilt: .25, rot: 0xa8812c },
  rind:    { alt: 0x7b5a2a, altAmt: .5, speck: 0xd8bf88, speckAmt: .2, rough: .8, bump: .5, scale: 30, dots: 45, wilt: .1, mould: .8 },
  cream:   { alt: 0xffffff, altAmt: .3, rough: .42, bump: .1, scale: 30, trans: .36, wilt: .6, rot: 0xc6ad55, char: .7 },
  curd:    { alt: 0xffffff, altAmt: .35, speck: 0xffffff, speckAmt: .3, rough: .55, bump: .55, scale: 60, dots: 95, pit: -.7, trans: .3, wilt: .5, rot: 0xc6ad55 },
  yolk:    { alt: 0xffd35c, altAmt: .3, raw: 0xff9d0a, rawAmt: .5, rough: .52, bump: .12, scale: 70, trans: .3, rot: 0x6d7142, wilt: .5 },
  white:   { alt: 0xffffff, altAmt: .3, raw: 0xe9e2c4, rawAmt: .4, rough: .3, bump: .06, scale: 30, trans: .4, rot: 0xa49c69, wilt: .5 },
  shell:   { alt: 0xf4dfc4, altAmt: .3, speck: 0xb98c63, speckAmt: .12, rough: .52, bump: .06, dots: 200, mould: 0, wilt: 0, trans: .08 },
  // Fruit and vegetables
  peel:    { alt: 0xf3cf62, altAmt: .28, speck: 0xf5e5ae, speckAmt: .13, rough: .29, bump: .05, scale: 14, dots: 110, trans: .13, rot: 0x4b2a12 },
  berry:   { alt: 0x220912, altAmt: .22, rough: .2, bump: .06, scale: 40, trans: .32, rot: 0x3a2017 },
  bloom:   { alt: 0xaeb4c9, altAmt: .42, rough: .5, bump: .04, scale: 30, trans: .24, rot: 0x3a2017 },
  citrus:  { alt: 0xffb030, altAmt: .2, speck: 0xb85a00, speckAmt: .3, rough: .38, bump: .08, dots: 210, pit: .5, trans: .15, rot: 0x7b6229 },
  pulp:    { alt: 0xffffff, altAmt: .28, rough: .22, bump: .25, scale: 60, trans: .48, rot: 0x54331a },
  root:    { alt: 0x5a3c1d, altAmt: .35, speck: 0x3b2512, speckAmt: .12, raw: 0xb08a5a, rawAmt: .1, rough: .72, bump: .3, scale: 28, dots: 50, rot: 0x3a2a17, wilt: .8 },
  boiled:  { alt: 0xfff1bd, altAmt: .35, raw: 0xeeddb0, rawAmt: .5, rough: .5, bump: .22, scale: 48, trans: .26, rot: 0x584a2d, wilt: .5 },
  leaf:    { alt: 0xc6d77d, altAmt: .3, raw: 0x6aa53c, rawAmt: .25, rough: .46, bump: .4, scale: 30, trans: .6, rot: 0x3d3518, wilt: 1 },
  kraut:   { alt: 0xfff5c9, altAmt: .45, raw: 0xdbe8b4, rawAmt: .6, rough: .28, bump: .2, scale: 50, trans: .45, rot: 0x6a5930, wilt: .4 },
  herb:    { alt: 0x7ea13a, altAmt: .35, rough: .55, bump: .2, trans: .4, rot: 0x453b17, wilt: 1 },
  mushroom:{ alt: 0x8a6440, altAmt: .4, raw: 0xeadbc4, rawAmt: .7, rough: .45, bump: .2, scale: 35, trans: .16, rot: 0x2c1d10, wilt: 1 },
  nut:     { alt: 0x5b3315, altAmt: .55, rough: .5, bump: .5, scale: 45, mould: .4, wilt: .05 },
  seed:    { alt: 0xffffff, altAmt: .25, rough: .48, bump: .12, scale: 90, mould: .5, wilt: .2, trans: .1 },
  // Sweet, wet and loose
  sugar:   { alt: 0xffffff, altAmt: .5, rough: .82, bump: .35, scale: 160, trans: .28, mould: .05, wilt: .05 },
  icing:   { alt: 0xffffff, altAmt: .3, rough: .24, bump: .07, scale: 24, trans: .26, mould: .15, wilt: .05 },
  choco:   { alt: 0x2a1108, altAmt: .28, rough: .3, bump: .07, scale: 30, mould: .15, wilt: .05, rot: 0x9c8575 },
  honey:   { alt: 0xffb42e, altAmt: .35, rough: .1, bump: .06, scale: 30, trans: .8, mould: 0, wilt: 0 },
  jelly:   { alt: 0xffffff, altAmt: .1, rough: .07, bump: .03, scale: 20, trans: .85, mould: .7, wilt: .7, rot: 0x4b3524 },
  sauce:   { alt: 0x2d1206, altAmt: .28, speck: 0xf2b26a, speckAmt: .16, rough: .13, bump: .1, scale: 22, dots: 34, trans: .22, mould: .9, wilt: .1, rot: 0x40361f },
  broth:   { alt: 0xffffff, altAmt: .25, speck: 0xf0b848, speckAmt: .24, rough: .07, bump: .03, scale: 12, dots: 15, trans: .35, mould: .9, wilt: .1, rot: 0x5b5a35 },
  porridge:{ alt: 0xffffff, altAmt: .22, speck: 0x8c683c, speckAmt: .3, rough: .42, bump: .7, scale: 48, dots: 75, pit: -.8, trans: .2, wilt: .2, rot: 0x6c6234 },
  drink:   { alt: 0xffffff, altAmt: 0, rough: .05, bump: .012, scale: 8, trans: .5, mould: .4, wilt: 0, char: 0 },
  foam:    { alt: 0xffffff, altAmt: .3, speck: 0xb79c6d, speckAmt: .4, rough: .7, bump: .4, scale: 50, dots: 120, pit: .8, trans: .3, wilt: 0, char: 0 },
  // Ware and table
  wood:    { ...ware, alt: 0x4e2c14, altAmt: .62, speck: 0x2b170a, speckAmt: .08, rough: .68, bump: .3, scale: 14, dots: 20, pit: .7 },
  glaze:   { ...ware, rough: .14, bump: 0, scale: 16 },
  salt:    { ...ware, alt: 0x6d6f74, altAmt: .25, speck: 0x5a4a3a, speckAmt: .16, rough: .3, bump: .16, scale: 40, dots: 150, pit: .3 },
  clay:    { ...ware, alt: 0x7e3f22, altAmt: .35, speck: 0xe6c39c, speckAmt: .12, rough: .86, bump: .22, scale: 40, dots: 130 },
  sigillata:{ ...ware, alt: 0x7c2411, altAmt: .28, rough: .3, bump: .1, scale: 24 },
  pewter:  { ...ware, alt: 0x4a4a48, altAmt: .4, rough: .4, metal: .85, bump: .1, scale: 20 },
  silver:  { ...ware, alt: 0x8d8a82, altAmt: .22, rough: .2, metal: 1, bump: .03, scale: 14 },
  gold:    { ...ware, alt: 0x8c5b1c, altAmt: .3, rough: .24, metal: 1, bump: .06, scale: 18 },
  iron:    { ...ware, alt: 0x5a2f1a, altAmt: .28, rough: .58, metal: .6, bump: .38, scale: 38 },
  copper:  { ...ware, alt: 0x5a2b17, altAmt: .4, rough: .3, metal: 1, bump: .12, scale: 18 },
  linen:   { ...ware, alt: 0xffffff, altAmt: .12, rough: .94, bump: .1, scale: 5, trans: .1 },
  stone:   { ...ware, alt: 0x4d453c, altAmt: .55, speck: 0x26211c, speckAmt: .2, rough: .85, bump: .8, scale: 7, dots: 12, pit: .8 },
  marble:  { ...ware, alt: 0x6d7076, altAmt: .5, rough: .2, bump: .02, scale: 3 },
  laminate:{ ...ware, alt: 0xffffff, altAmt: .1, rough: .27, bump: .01, scale: 12 },
  paper:   { ...ware, alt: 0xb99b6c, altAmt: .06, rough: .9, bump: .05, scale: 9, trans: .1 },
  plaster: { ...ware, alt: 0x8d8069, altAmt: .16, rough: .95, bump: .2, scale: 2.4, dots: 10 },
  // Worn silver plate: softer than solid silver, so it stays bright in a dark room.
  plated:  { ...ware, alt: 0xa8a49a, altAmt: .16, rough: .27, metal: .72, bump: .03, scale: 14 }
}
export const skins = Object.freeze(Object.fromEntries(Object.entries(rows).map(([k, v]) => [k, Object.freeze({ ...base, ...v })])))
export const skinNames = Object.freeze(Object.keys(skins))
export const skinIndex = Object.freeze(Object.fromEntries(skinNames.map((k, i) => [k, i])))
export const isWare = name => skins[name].char === 0 && skins[name].mould === 0
